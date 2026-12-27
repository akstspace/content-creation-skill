import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Set as Stage, Thing } from './director.mjs'
import entries from './library/index.json' with {type:'json'}
import { checkedSounds } from './sound-cues.mjs'

function set(t,film={studio:true}) {
  const stage = Object.assign(Object.create(Stage.prototype), { film, T, scene:new T.Scene(), floor:0,
    o:{x:0,z:0,h:0}, library:new Map(entries.map(q=>[q.id,q])), things:[], actors:new Map(), waiting:[] })
  t.after(()=>stage.simulation?.dispose())
  return stage
}
function place(s,id,x=0) {
  const group = new T.Group(); s.scene.add(group)
  const thing = Object.assign(Object.create(Thing.prototype),{ set:s,id,group,show:true,heading:0,ground:0,up:0,scale:1,x,z:0,size:s.library.get(id).size })
  s.things.push(thing)
  return thing
}
function mesh(s,x=0) {
  const m = new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial())
  m.position.x=x; s.scene.add(m); return m
}
const near = (a,b,tol=1e-4) => assert.ok(Math.abs(a-b) < tol,`${a} differs from ${b}`)

test('automatic catalog bodies are registered once after setup, honour exclusions and explicit bodies',async t=>{
  const s=set(t), crate=place(s,'crates'), car=place(s,'sedan',10), held=place(s,'pot-fern'), no=place(s,'postbox-us')
  await s.ready()
  assert.equal(s.simulation,undefined)
  held.held=true; no.physics=false
  const custom=s.body(car,{mode:'dynamic',mass:1600})
  const actor={actor:true,name:'extra',bodyHeight:1.75,heading:0,x:20,z:0,act:{}}
  s.actors.set('extra',actor)
  s.actors.set('omitted',{...actor,name:'omitted',physics:false})
  await s.finishSetup(); await s.ready()
  const sim=s.simulation
  assert.equal(sim.bodies.length,3); assert.equal(sim.targets.get(car),custom)
  assert.equal(sim.targets.has(held),false); assert.equal(sim.targets.has(no),false)
  assert.equal(sim.started,false); sim.advance(0)
  assert.equal(sim.targets.get(crate).mode,'dynamic'); assert.equal(sim.targets.get(actor).mode,'kinematic')
  assert.ok(custom.surfaces.some(s=>s.material==='rubber'))
  near(custom.surfaces.reduce((n,p)=>n+p.mass,0),1600)
  const off=set(t,{studio:true,physics:false}); place(off,'sedan'); await off.finishSetup()
  assert.equal(off.simulation,undefined)
  const on=set(t,{studio:true,physics:false}); place(on,'sedan'); on.shot={physics:true}
  await on.finishSetup(); assert.equal(on.simulation.bodies.length,1)
})

test('a set with only cast or mapped landmarks gets live bodies after setup',async t=>{
  const cast=set(t), actor={actor:true,name:'extra',bodyHeight:1.75,heading:0,x:0,z:0,act:{}}
  cast.actors.set('extra',actor)
  await cast.finishSetup(); cast.simulation.advance(0)
  assert.equal(cast.simulation.targets.get(actor).mode,'kinematic')
  const street=set(t,{}), landmark=place(street,'taj-mahal')
  street.sights=street.things.splice(0)
  await street.finishSetup(); street.simulation.advance(0)
  const body=street.simulation.targets.get(landmark)
  assert.equal(body.mode,'fixed'); assert.ok(body.colliders.length>1)
})

test('a parked car retains its ground shadow until its scheduled release',async t=>{
  const s=set(t), car=place(s,'sedan'), geometry=new T.BufferGeometry()
  geometry.setIndex([0,1,2,3,4,5])
  geometry.setAttribute('surf',new T.Float32BufferAttribute([-8,-8,-8,0,0,0],1))
  car.rig={geometry,step(){}}
  s.body(car).release(.1)
  await s.finishSetup(); s.simulation.advance(0)
  assert.equal(geometry.index.count,6)
  s.simulation.advance(.1)
  assert.deepEqual([...geometry.index.array],[3,4,5])
})

test('dynamic sideways motion seats a driver before frame zero without spinning the wheels',async t=>{
  const s=set(t), car=place(s,'sedan'), samples=[]
  car.rig={geometry:new T.BufferGeometry(),step:(...args)=>samples.push(args)}
  s.physics({floor:false,gravity:0})
  s.body(car,{mode:'dynamic',velocity:[4,0,0],linearDamping:0})
  await s.ready(); s.simulation.advance(0); s.simulation.advance(1/24)
  assert.equal(samples.length,2)
  for (const [travel,,,,speed] of samples) { near(travel,0); near(speed,4) }
})

test('a timed break without enough debris space reports the failure and preserves the prop',async t=>{
  const s=set(t), sim=s.physics({maxDebris:1})
  const body=s.body(mesh(s),{mode:'fixed'}).break()
  await s.finishSetup(); sim.advance(0)
  assert.deepEqual(sim.failures.map(e=>[e.body===body,e.type,e.time]),[[true,'budget',0]])
  assert.ok(!body.broken && body.rb.isValid() && body.root.visible)
})

test('scheduled force integrates a fractional tick, with independent spin and a moving weather boundary',async t=>{
  const s=set(t), sim=s.physics({floor:false,gravity:0})
  const b=s.body(mesh(s),{mass:2,linearDamping:0,angularDamping:0,friction:.5,material:'metal'})
  b.force([10,0,0],{at:.1,seconds:.102}).torqueImpulse([0,1,0],{at:.15})
  await s.ready(); sim.advance(0); near(b.colliders[0].friction(),.5)
  s.weather={wetness:1}; sim.advance(.1); near(b.colliders[0].friction(),.34); near(b.rb.linvel().x,0)
  s.weather={wetness:0}; sim.advance(.5); near(b.colliders[0].friction(),.5)
  // Rapier integrates the rotated inertia tensor in single precision.
  near(b.rb.linvel().x,.51); near(b.rb.angvel().y,3,.0003); assert.equal(sim.runtime.forces.size,0)
})

test('authored member mass, contact roles and material survive fracture and exact damage notifications',async t=>{
  const s=set(t), sim=s.physics({floor:false,gravity:0})
  const h=s.body(mesh(s),{mass:20,mode:'fixed',response:'fracture',pieces:8,shapes:[
    {type:'box',size:[.5,.5,.5],center:[-1,0,0],material:'glass',weight:1,role:'pane'},
    {type:'box',size:[.5,.5,.5],center:[1,0,0],material:'metal',weight:3,role:'frame'},
  ]})
  h.break({at:.1}); const timeline=[]; const off=sim.onDamage(e=>timeline.push(e))
  await s.ready(); sim.advance(0); near(h.colliders[0].mass(),5); near(h.colliders[1].mass(),15)
  sim.advance(.1); off(); assert.equal(timeline.length,1); assert.equal(timeline[0].type,'fracture')
  assert.equal(timeline[0].time,.1); assert.equal(timeline[0].body,h); assert.equal(sim.failures.length,1)
  const debris=[...sim.runtime.debris]
  for (const piece of debris) assert.equal(piece.surfaces[0].role,piece.spec.material==='glass' ? 'pane' : 'frame')
  for (const [material,mass] of [['glass',5],['metal',15]]) near(debris.filter(p=>p.spec.material===material).reduce((n,p)=>n+p.rb.mass(),0),mass,.01)
  sim.advance(.2); assert.equal(sim.failures.length,0)
})

test('a solver rejection during fracture rolls back all new bodies and keeps the original intact',async t=>{
  const s=set(t), sim=s.physics({floor:false,gravity:0})
  const h=s.body(mesh(s),{mode:'fixed',pieces:4}).break({at:.1})
  await s.finishSetup(); sim.advance(0)
  const rt=sim.runtime, world=rt.world, create=world.createCollider
  let created=0
  world.createCollider=function(...args){
    if (++created===3) throw new Error('test rejection')
    return create.apply(this,args)
  }
  assert.throws(()=>sim.advance(.1),/fragment-3: could not build collision geometry/)
  assert.ok(!h.broken && h.root.visible && h.rb.isValid())
  assert.equal(world.bodies.len(),1); assert.equal(world.colliders.len(),1)
  assert.equal(rt.owners.size,1); assert.equal(rt.contacts.size,1)
  assert.equal(rt.debris.size,0); assert.equal(s.scene.children.length,1)
})

test('a live strike reports its material pair and queues the fracture clip at that tick',async t=>{
  const s=set(t), sim=s.physics({floor:false,gravity:0,sfx:.55})
  const pane=s.body(mesh(s),{mass:2,mode:'fixed',material:'glass',response:'fracture',threshold:1,pieces:6})
  s.body(mesh(s,-2),{velocity:[10,0,0],mass:5,material:'metal'})
  await s.ready(); s.live=true; sim.advance(0); sim.advance(.16)
  const failure=sim.failures.find(e=>e.type==='fracture')
  assert.equal(failure?.body,pane)
  const hit = failure.impact
  assert.deepEqual([hit.materialA,hit.materialB].sort(),['glass','metal'])
  assert.ok(hit.roleA && hit.roleB && Number.isFinite(hit.slip))
  const cues=checkedSounds(s.actionSounds?.values())
  assert.ok(cues.some(([id,at])=>id==='glass-shatter' && Math.abs(at-hit.time)<1e-8))
})

test('malformed part, force, audio and wheel controls fail before loading a solver',t=>{
  const s=set(t)
  delete s.T
  assert.throws(()=>s.physics({sfx:1,sound:1}),/single/)
  for (const extra of [{weight:0},{material:'other'},{role:''}]) assert.throws(()=>s.body(mesh(s),{shapes:[{type:'ball',radius:1,...extra}]}))
  assert.throws(()=>s.body(mesh(s),{current:[1,0,0]}),/waterline/)
  const handle=s.body(mesh(s))
  assert.throws(()=>handle.force([0,0,0],{seconds:0}),/seconds/)
  assert.throws(()=>handle.wheelsAt({brake:.5}),/vehicle/)
})
