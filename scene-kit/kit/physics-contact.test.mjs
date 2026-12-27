import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Simulation } from './physics.mjs'
import { impacts } from './physics-contact.mjs'

async function setup(t, options = {}) {
  const sim = new Simulation({ scene:new T.Scene() }, { floor:false, gravity:0, sound:1, ...options })
  t.after(() => sim.dispose())
  await sim.ready()
  return sim
}

function box(sim, mode, x, width, options = {}) {
  const mesh = new T.Mesh(new T.BoxGeometry(width,.2,.2))
  mesh.position.x = x
  return sim.body(mesh, { mode, mass:2, response:'none', linearDamping:0, ...options })
}

for (const mode of ['fixed','dynamic','kinematic']) {
  test(`dynamic–${mode} contact without an impulse stays silent and cannot release a mount`, async t => {
    const sim = await setup(t)
    const target = box(sim,mode,0,.2,{ response:'topple', threshold:1 })
    const piece = box(sim,'dynamic',-.19,.2,{ velocity:[6,0,0] })
    sim.advance(0)
    // Keep collision detection active but disable solving in both the live
    // world and the snapshot used to predict failure of the fixed mount.
    piece.colliders[0].setSolverGroups(0)
    sim.advance(1/sim.hz)
    assert.equal(sim.events.length,1)
    const [hit] = sim.events
    assert.ok(!hit.sensor && hit.speed > 5)
    assert.equal(hit.impulse,0)
    assert.equal(hit.energy,0)
    assert.equal(hit.dissipated,0)
    assert.equal(sim.cues.length,0)
    assert.equal(target.damage,0)
    assert.equal(target.mode,mode)
  })
}

test('a fast CCD strike still releases a mount and sounds on the solved impact', async t => {
  const sim = await setup(t,{ ccdSteps:1 })
  const mount = box(sim,'fixed',0,.02,{ response:'topple', threshold:5 })
  const shot = box(sim,'dynamic',-.36,.1,{ mass:20, velocity:[72,0,0] })
  sim.advance(0)
  sim.advance(4/sim.hz)
  assert.ok(sim.events.some(e => e.impulse > 0 && e.energy > 5))
  assert.ok(sim.events.every(e => e.impulse > 0 || e.energy === 0))
  assert.equal(sim.cues.length,1)
  assert.ok(mount.detached && shot.rb.linvel().x > 36, 'the mount must give way before the shot stops')
})

test('prescribed motion retains relative-mass energy without a solver impulse', async t => {
  // At 6 m/s the effective mass is 2 kg against a wall or 1 kg against a peer.
  for (const [mode,energy] of [['fixed',36],['kinematic',18]]) {
    const sim = await setup(t)
    box(sim,mode,0,.2)
    const driver = box(sim,'kinematic',-.19,.2)
    sim.advance(0)
    driver.target.position.x += .05
    sim.advance(1/sim.hz)
    const [hit] = sim.events
    assert.equal(hit.impulse,0)
    assert.ok(Math.abs(hit.energy-energy) < .001,mode)
    assert.equal(hit.dissipated,hit.energy)
    assert.equal(sim.cues.length,1)
  }
})

test('a moving compound sensor reports both parts and tangential speed on entry only', async t => {
  const sim = await setup(t)
  const sensor = box(sim,'kinematic',-.19,.2,{ sensor:true,
    shapes:[-2,0].map(y=>({type:'ball',radius:.1,center:[0,y,0]})) })
  const target = box(sim,'fixed',0,.2,{ response:'topple',threshold:1,
    shapes:[4,2,0].map(y=>({type:'box',size:[.2,1,.5],center:[0,y,0]})) })
  sim.advance(0)
  sensor.target.position.add(new T.Vector3(.05,.025,0))
  sim.advance(1/sim.hz)
  assert.equal(sim.events.length,1)
  const [hit] = sim.events
  assert.equal(hit.a,sensor); assert.equal(hit.b,target)
  assert.deepEqual([hit.partA,hit.partB],[1,2])
  assert.ok(hit.sensor && hit.normal[0] > .99)
  assert.ok(Math.abs(hit.speed-6) < .001 && Math.abs(hit.slip-3) < .001)
  assert.deepEqual([hit.energy,hit.dissipated,hit.impulse,target.damage,sim.cues.length],[0,0,0,0,0])
  sim.advance(2/sim.hz)
  assert.equal(sim.events.length,0)
})

test('successive members crossing a sensor only retrigger after the whole body clears it', async t => {
  const sim = await setup(t)
  box(sim,'fixed',0,.8,{sensor:true})
  const mover = box(sim,'dynamic',-1,.4,{velocity:[4,0,0],
    shapes:[-.15,.15].map(x=>({type:'ball',radius:.05,center:[x,0,0]}))})
  mover.impulse([-16,0,0],{at:.5})
  sim.advance(0)
  for (const [t,part] of [[.5,1],[1,0]]) {
    sim.advance(t)
    assert.equal(sim.events.length,1)
    const [hit] = sim.events
    assert.ok(hit.sensor && hit.speed > 3.9)
    assert.equal(hit.partB,part)
  }
})

test('passing the far side of a thin trigger within a tick preserves the entry normal', async t => {
  const sim = await setup(t)
  box(sim,'fixed',0,.04,{sensor:true})
  box(sim,'dynamic',-.06,.1,{velocity:[12,0,0],ccd:false,shapes:[{type:'ball',radius:.05}]})
  sim.advance(0); sim.advance(1/sim.hz)
  const [hit] = sim.events
  assert.ok(hit.sensor && hit.normal[0] < -.99 && hit.speed > 11.9)
  assert.ok(hit.point[0] < 0 && hit.energy === 0)
})

test('sliding along a pair of solid rails does not add tangential energy to the blow', async t => {
  const sim = await setup(t)
  const shapes = [-.4,.4].map(y=>({type:'box',size:[.2,.2,.4],center:[0,y,0]}))
  box(sim,'fixed',0,.2,{shapes,friction:0})
  box(sim,'dynamic',-.19,.2,{shapes:[...shapes].reverse(),friction:0,velocity:[6,0,3],lockRotation:true})
  sim.advance(0); sim.advance(1/sim.hz)
  assert.equal(sim.events.length,1)
  const [hit] = sim.events
  assert.equal(hit.partB,1-hit.partA)
  assert.ok(Math.abs(hit.point[1]-shapes[hit.partA].center[1]) < .11)
  assert.ok(hit.normal[0] < -.99)
  assert.ok(Math.abs(hit.speed-6) < .001 && Math.abs(hit.slip-3) < .001)
  assert.ok(hit.impulse > 0 && hit.energy > 0 && hit.energy <= 36.001)
  assert.ok(hit.dissipated >= 0 && hit.dissipated <= hit.energy)
})

// Replay known normal loads independently of Rapier's iterative distribution
// between redundant supports. The live and snapshot wrappers differ, and force
// reports arrive in both orders (including repeats within a single CCD tick).
function replay(patches, { velocity=[6,0,0], spin=[0,0,0], locked=false, rebound=0 } = {}) {
  const vector = v => new T.Vector3(...v)
  const rb = {
    velocityAtPoint:()=>vector([-rebound,0,0]),
    effectiveWorldInvInertia:()=>({m11:.5,m22:.5,m33:.5,m12:0,m13:0,m21:0,m23:0,m31:0,m32:0}),
  }
  const wall = {velocityAtPoint:()=>new T.Vector3()}
  const a = {serial:3,mode:'dynamic',spec:{mass:2,lockRotation:locked},reach:2,v:vector(velocity),w:vector(spin),com:new T.Vector3()}
  const b = {serial:5,mode:'fixed',spec:{mass:20}}
  const owners = new Map(), dt = .01
  for (const body of [a,b]) body.colliders = patches.map((_,i)=>{
    const handle = body.serial*10+i
    owners.set(handle,body)
    return {handle}
  })
  const snapshot = {
    getCollider:handle=>({handle,parent:()=>owners.get(handle) === a ? rb : wall}),
    contactPair(c1,c2,visit) {
      const {normal=[1,0,0],points,loads} = patches[c1.handle-30]
      visit({
        normal:()=>vector(normal).negate(), numSolverContacts:()=>points.length, numContacts:()=>points.length,
        solverContactPoint:k=>vector(points[k]), contactImpulse:k=>loads[k],
      },true)
    },
  }
  const queue = {
    drainCollisionEvents(f) { patches.forEach((p,i)=>f(50+p.other,30+i,true)) },
    drainContactForceEvents(f) {
      patches.forEach(({other,loads},i)=>{
        const total = loads.reduce((a,b)=>a+b,0)/dt
        f({collider1:()=>30+i,collider2:()=>50+other,totalForceMagnitude:()=>total})
        f({collider1:()=>50+other,collider2:()=>30+i,totalForceMagnitude:()=>total})
      })
    },
  }
  const events = impacts({T,owners,dt,tick:7},snapshot,queue)
  assert.equal(events.length,1)
  return events[0]
}

test('simultaneous supports share one impact budget; repeated and resting reports add nothing', () => {
  const hit = replay([
    {other:1,points:[[0,-.5,0]],loads:[6]},
    {other:0,points:[[0,.5,0]],loads:[6]},
    {other:2,points:[[0,-1,0]],loads:[100],normal:[0,1,0]},
  ],{velocity:[6,0,3]})
  assert.deepEqual([hit.time,hit.speed,hit.slip,hit.impulse,hit.energy,hit.dissipated],[.08,6,3,12,36,36])
  assert.deepEqual([hit.partA,hit.partB],[0,1])
  assert.deepEqual(hit.point,[0,-.5,0]) // never in the gap between parts
  assert.deepEqual(hit.netImpulse,[12,0,0])
  assert.deepEqual(hit.moment,[0,0,0]) // both supports act equally around a central weld
  assert.equal(hit.normal[0],1)
})

test('the loaded edge of a rotating face reports spin, slip and elastic rebound', () => {
  const hit = replay([{other:0,points:[[.25,-1,0],[.25,1,0]],loads:[0,12]}],
    {velocity:[0,0,0],spin:[0,0,-6],rebound:6})
  assert.deepEqual(hit.point,[.25,1,0])
  assert.deepEqual([hit.speed,hit.slip,hit.energy,hit.dissipated],[6,1.5,18,0])
})

test('a face uses the centre of pressure and only free rotations reduce its effective mass', () => {
  const patches = [{other:0,points:[[0,0,0],[0,1,0]],loads:[3,9]}]
  const free = replay(patches), locked = replay(patches,{locked:true})
  assert.deepEqual(free.point,[0,.75,0])
  const inverse = 1/2 + .75**2/2
  assert.ok(Math.abs(free.energy - .5*6**2/inverse) < 1e-8)
  assert.equal(locked.energy,36)
})
