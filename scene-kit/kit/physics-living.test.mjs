import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Simulation } from './physics.mjs'
import { collisionShapes } from './physics-shapes.mjs'
import { livingShapes, updateLiving } from './physics-living.mjs'

const library = new Map(JSON.parse(readFileSync(new URL('./library/index.json', import.meta.url))).map(e => [e.id,e]))
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-5, `${x} differs from ${y}`)
function ends(p) {
  const dir = new T.Vector3(0,(p.height ?? 0)/2,0)
  if (p.rotation) dir.applyQuaternion(new T.Quaternion(...p.rotation))
  return [-1,1].map(s => new T.Vector3(...p.center).addScaledVector(dir,s))
}
const bottom = p => Math.min(...ends(p).map(v => v.y))-p.radius
const top = p => Math.max(...ends(p).map(v => v.y))+p.radius
const actor = () => ({ actor:true, name:'Lee', bodyHeight:1.8, tall:1, x:0, z:0, heading:0, act:{} })
function fixture(target,scale = 1) {
  const entry = target.actor ? { kind:'person', size:[.46,target.bodyHeight,.34] } : library.get(target.id)
  const rest = collisionShapes(entry,scale), h = { entry,target,scale,parts:rest }
  return () => {
    h.parts = livingShapes(h,h.parts)
    assert.deepEqual(h.parts.map(p=>p.type),rest.map(p=>p.type))
    for (const p of h.parts) {
      assert.ok(p.center.every(Number.isFinite) && p.radius > 0)
      if (p.type === 'capsule') assert.ok(p.height > 0 && Number.isFinite(p.height))
      if (p.rotation) near(Math.hypot(...p.rotation),1)
    }
    return h.parts
  }
}

test('a scaled seat, a rise and a free sit track the hips in local metres', () => {
  const a = actor(), sample = fixture(a,1.25), [standing] = sample()
  near(top(standing),2.25)
  a.seat = { thing:{scale:1.5,up:.25}, q:[.1,0,.4,.4] }
  const [sat] = sample()
  near(bottom(sat),.6)
  assert.ok(top(sat)<1.8 && top(sat)>1.7)
  a.seat.rise = .5
  const [rising] = sample()
  near(bottom(rising),.3)
  assert.ok(top(sat)<top(rising) && top(rising)<top(standing))
  a.seat.rise = 1
  assert.deepEqual(sample(),[standing])
  a.seat = null; a.act = {sit:1,seat:.25}
  near(bottom(sample()[0]),.25)
  a.act = {}; a.ride = true
  const [rider] = sample()
  near(bottom(rider),.89)
  assert.ok(rider.center[2]>0 && ends(rider)[1].z<ends(rider)[0].z)
  a.ride = false
  assert.deepEqual(sample(),[standing])
})

test('gait and stoop alter contact without consuming a step or changing performance channels', () => {
  const a = actor(), sample = fixture(a), [standing] = sample()
  a.act.stoop = .6
  const [bent] = sample()
  assert.ok(bent.center[2]<0 && top(bent)<top(standing))
  near(bottom(bent),0)
  a.act.stoop = 0
  a.p = { speed:3, steps:{ going:1, phase:.25 }, act:{ sway:1 } }
  const before = structuredClone(a), [left] = sample()
  assert.deepEqual(a,before)
  a.p.steps.phase = .75
  const [right] = sample()
  assert.ok(left.center[0]>0 && right.center[0]<0 && top(right)<top(standing))
  near(bottom(right),0)
  a.p.steps.going = 0
  assert.deepEqual(sample(),[standing])
})

test('the procedural spine pivots at the haunches, then drops over folded legs without accumulating pose changes', () => {
  for (const id of ['cat','goat','squirrel']) {
    const target = {id,do:'stand'}, sample = fixture(target,1.4), standing = sample()
    target.do = 'sit'
    const sitting = sample()
    assert.ok(sitting[3].center[1]<standing[3].center[1] && sitting[2].center[1]>sitting[3].center[1],id)
    target.do = 'lie'
    const lying = sample()
    assert.ok(top(lying[0])<top(standing[0]) && top(lying[1])<top(standing[1]),id)
    assert.ok(lying[2].center[2]<standing[2].center[2] && lying[3].center[2]<standing[3].center[2],id)
    near(Math.min(...lying.map(bottom)),0)
    assert.deepEqual(sample(),lying)
    target.do = 'stand'
    assert.deepEqual(sample(),standing)
  }
})

test('fauna weights predict the upcoming frame during a sit-to-lie transition, with no writes to the renderer', () => {
  const act = {sit:.75,tuck:.2,neck:.25,side:.42,sink:.001,stride:.13}
  const target = {id:'cat',do:'lie',beast:{act},set:{fps:24}}, before = structuredClone(target)
  const sample = fixture(target), transition = sample()
  const next = { ...act,sit:.75*Math.exp(-2.2/24),tuck:1-.8*Math.exp(-1.6/24) }
  const expected = fixture({id:'cat',beast:{act:next}})()
  for (let i=0;i<4;i++) transition[i].center.forEach((v,j)=>near(v,expected[i].center[j]))
  assert.ok(transition[1].center[0]>0)
  assert.deepEqual(target,before)
  act.side = NaN
  assert.equal(sample(),transition)
  act.side = -.42
  assert.ok(sample()[1].center[0]<0)
})

test('flying birds draw up their feet, ground birds keep theirs, and swimmers have a submerged belly', () => {
  for (const id of ['pigeon','crow','sparrow','parakeet','gull','heron','chicken']) {
    const t = {id,do:'stand'}, sample = fixture(t), standing = sample()
    near(bottom(standing[2]),0)
    t.do = 'fly'
    const flying = sample()
    if (['heron','chicken'].includes(id)) near(bottom(flying[2]),0)
    else {
      assert.ok(bottom(flying[2])>0 && flying[2].center[2]>0,id)
      assert.ok(top(flying[1])<top(standing[1]),id)
    }
    t.do = 'stand'
    assert.deepEqual(sample(),standing)
  }
  for (const [id,draft] of Object.entries({swan:.1,duck:.035,cormorant:.088,pelican:.06})) {
    const act = {}, sample = fixture({id,beast:{act}},2), afloat = sample()
    near(bottom(afloat[2]),-2*draft)
    act.neck = 1; act.bank = .15
    const dipping = sample()
    assert.ok(top(dipping[1])<top(afloat[1]),id)
    assert.ok(dipping[0].center[0]<0,id)
  }
})

test('imported clips use the sampled skeleton through the model transform exactly once', async () => {
  const {file,tall} = library.get('dog'), bytes = readFileSync(new URL(`../models/${file}`,import.meta.url))
  const {scene,animations} = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'')
  const group = new T.Group(), turn = new T.Group(), mixer = new T.AnimationMixer(scene)
  const box = new T.Box3().setFromObject(scene), center = box.getCenter(new T.Vector3())
  scene.position.sub(center.setY(box.min.y))
  turn.add(scene); turn.rotation.y = Math.PI; turn.scale.setScalar(tall/(box.max.y-box.min.y))
  group.add(turn); group.position.set(12,4,0); group.rotation.y = .3; group.scale.setScalar(1.7)
  const sample = fixture({ id:'dog',group,mixer },1.7), head = scene.getObjectByName('Head')
  const clip = animations.find(a=>a.name==='Eating'), action = mixer.clipAction(clip).play()
  const rest = sample()
  mixer.update(.4*clip.duration)
  const time = mixer.time, pose = sample()
  assert.notDeepEqual(pose,rest)
  assert.equal(mixer.time,time); assert.ok(action.isRunning())
  const actual = group.worldToLocal(head.getWorldPosition(new T.Vector3())).multiplyScalar(1.7)
  near(Math.min(...ends(pose[1]).map(p=>p.distanceTo(actual))),0)
  assert.deepEqual(sample(),pose)
})

test('a load-time rig samples paired feet, leaving the automatic stride alone', () => {
  const group = new T.Group(), mesh = new T.Group()
  group.add(mesh); mesh.rotation.x = Math.PI/2
  for (const name of ['body','head','foot0','foot1','foot2','foot3']) mesh.add(Object.assign(new T.Bone(),{name}))
  const sample = fixture({id:'sheep',group,quadruped:{step:()=>assert.fail('advanced rig')}})
  const initial = sample()
  group.getObjectByName('foot2').position.set(0,.1,-.05)
  const moving = sample()
  near(bottom(moving[2]),0)
  near(moving[2].center[2]-initial[2].center[2],.025)
  assert.deepEqual(moving[3],initial[3])
})

async function world(t) {
  const sim = new Simulation({library,scene:new T.Scene(),o:{x:0,z:0,h:0}},{floor:false,gravity:0})
  t.after(()=>sim.dispose())
  await sim.ready()
  return sim
}

test('same-tick rays follow changed capsule extents and rotations; colliders and filters survive a rise',async t=>{
  const sim = await world(t), a = actor()
  a.seat = { thing:{scale:1,up:.2}, q:[0,0,0,.45] }
  a.heading = Math.PI/2; a.x = 2; a.z = 3
  const body = sim.body(a,{sensor:true,group:3,mask:7})
  sim.advance(0)
  const [c] = body.colliders, groups = c.collisionGroups(), mass = body.rb.mass()
  const ray = (height,x=2) => sim.ray([x,height,0],[0,0,1],5)
  assert.equal(ray(1.8),null); assert.equal(ray(1)?.body,body)
  sim.advance(.1)
  near(body.rb.mass(),mass)
  a.seat.rise = 1
  sim.advance(.1)
  assert.equal(ray(1.8)?.body,body)
  assert.equal(updateLiving(sim.runtime,body),false)
  near(c.shape.halfHeight,body.parts[0].height/2)
  near(c.mass(),mass); near(body.rb.mass(),mass)
  a.act.stoop = .85
  sim.advance(.1)
  assert.equal(ray(1.7),null)
  assert.equal(ray(1.7,2.32)?.body,body)
  sim.advance(.2)
  assert.equal(ray(1.7,2.32)?.body,body)
  near(c.mass(),mass); near(body.rb.mass(),mass)
  a.show = false; a.act.stoop = 0; a.seat.rise = 0
  sim.advance(.3)
  assert.equal(ray(1),null)
  a.show = true; sim.advance(.3)
  assert.equal(ray(1)?.body,body); assert.equal(ray(1.8),null)
  near(c.mass(),mass); near(body.rb.mass(),mass)
  sim.advance(.3+1/sim.hz)
  assert.equal(body.colliders[0],c); assert.equal(sim.runtime.owners.get(c.handle),body)
  assert.ok(c.isSensor()); assert.equal(c.collisionGroups(),groups); near(body.rb.mass(),mass)
})

test('an animal can lie down and stand up across ticks; explicit living shapes opt out',async t=>{
  const sim = await world(t)
  const cat = { id:'cat',group:new T.Group(),x:0,y:0,z:0,heading:0,do:'stand' }
  const body = sim.body(cat,{mass:4}), a = actor()
  a.x = 3
  const custom = sim.body(a,{ shapes:[{type:'ball',radius:.1,center:[0,1.7,0]}] })
  sim.advance(0)
  const handles = body.colliders.map(c=>c.handle), parts = structuredClone(custom.parts)
  const masses = body.colliders.map(c=>c.mass())
  const ray = () => sim.ray([-1,.26,-.194],[1,0,0],2)
  assert.equal(ray()?.body,body)
  cat.do = 'lie'; a.act.sit = 1; sim.advance(.1)
  body.colliders.forEach((c,i)=>near(c.mass(),masses[i]))
  near(body.rb.mass(),4)
  assert.equal(ray(),null)
  assert.deepEqual(custom.parts,parts)
  assert.equal(sim.ray([3,1.7,-1],[0,0,1],2)?.body,custom)
  cat.do = 'stand'; sim.advance(.2)
  assert.equal(ray()?.body,body)
  assert.deepEqual(body.colliders.map(c=>c.handle),handles)
  assert.equal(body.mode,'kinematic'); assert.equal(body.spec.response,'none')
})

test('a prop crosses the space above a seat, then contacts the risen actor without damage or handoff',async t=>{
  const sim = await world(t), a = actor()
  a.act.sit = 1
  const body = sim.body(a)
  const mesh = new T.Mesh(); mesh.position.set(-1,1.6,0)
  const prop = sim.body(mesh,{mode:'dynamic',mass:1,response:'none',velocity:[5,0,0],shapes:[{type:'ball',radius:.06}]})
  sim.advance(0); sim.advance(.4)
  assert.ok(prop.rb.translation().x>.8 && !sim.events.length)
  a.act.sit = 0; prop.rb.setLinvel({x:-5,y:0,z:0},true)
  sim.advance(.8)
  assert.ok(sim.events.some(e=>(e.a===body || e.b===body) && e.impulse>0))
  assert.ok(prop.rb.linvel().x>-1)
  assert.equal(body.damage,0); assert.ok(!body.broken && !body.detached)
  assert.equal(body.mode,'kinematic'); assert.equal(a.x,0); assert.equal(a.act.sit,0)
})
