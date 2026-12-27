import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Simulation } from './physics.mjs'
import { traction } from './physics-tyres.mjs'

const library = new Map(JSON.parse(readFileSync(new URL('./library/index.json', import.meta.url))).map(e => [e.id,e]))
const vec = v => new T.Vector3().copy(v)
const near = (a,b,tol) => assert.ok(Math.abs(a-b) <= tol, `${a} differs from ${b}`)

async function setup(t, floor = 0) {
  const stage = { scene:new T.Scene(), o:{ x:0,z:0,h:0 }, library, rain:0,
    weatherAt() { return { wetness:this.rain } } }
  const sim = new Simulation(stage,{ floor })
  t.after(() => sim.dispose())
  await sim.ready()
  return sim
}

function vehicle(sim, options = {}, id = 'sedan') {
  const target = { id, group:new T.Group(), x:0, y:0, z:0, heading:0 }
  return sim.body(target,{ mode:'dynamic', response:'none', linearDamping:0, angularDamping:0, ...options })
}

function platform(sim, mode) {
  const mesh = new T.Mesh(new T.BoxGeometry(3,.2,6))
  mesh.position.y = -.1
  return sim.body(mesh,{ mode, mass:10, friction:1, response:'none' })
}

test('a free sedan coasts, brakes harder on dry pavement and stops without reversing', async t => {
  const sim = await setup(t)
  // Keep the tyre below the road friction even when the pavement gets wet.
  const h = vehicle(sim,{ velocity:[0,0,-6], friction:.5 })
  h.wheelsAt({ at:.25, brake:1 })
  sim.advance(.25)
  const coast = -h.rb.linvel().z
  assert.ok(coast > 5.8 && coast <= 6.02, `coast ${coast}`)
  sim.advance(.75)
  const drySpeed = -h.rb.linvel().z, dryLoss = coast - drySpeed
  sim.stage.rain = 1
  sim.advance(1.25)
  const wetLoss = drySpeed + h.rb.linvel().z
  assert.ok(dryLoss > 1.8 && dryLoss < 2.8, `dry loss ${dryLoss}`)
  assert.ok(wetLoss > .5*dryLoss && wetLoss < .85*dryLoss, `wet loss ${wetLoss}`)
  sim.advance(2.5)
  assert.ok(vec(h.rb.linvel()).length() < .08)
})

test('steer turns a rolling car toward local +X and has no effect in flight', async t => {
  for (const floor of [0,false]) {
    const sim = await setup(t,floor)
    const h = vehicle(sim,{ velocity:[0,0,-6], steer:.22 })
    sim.advance(.65)
    if (floor === false) {
      near(h.target.x,0,1e-5); near(h.target.heading,0,1e-5)
    } else {
      assert.ok(h.target.x > .15 && h.target.heading > .08)
      assert.ok(vec(h.rb.linvel()).length() <= 6.02)
    }
  }
})

test('a rotating deck transfers yaw through the contact patches', async t => {
  const sim = await setup(t,false), deck = platform(sim,'kinematic'), h = vehicle(sim)
  sim.advance(.1)
  deck.root.rotation.y = .1
  sim.advance(.35)
  assert.ok(h.rb.angvel().y > .15, `yaw rate ${h.rb.angvel().y}`)
})

// For exact impulse checks, specify the normal load (N·s) and centre of
// pressure at each tyre. Keep Rapier's actual bodies, COMs and inertia.
function load(sim, h, deck, impulse) {
  const world = {
    contactPairsWith(tyre, visit) { visit(deck.colliders[0]) },
    contactPair(tyre, road, visit) {
      const i = h.colliders.indexOf(tyre), { radius } = h.parts[i]
      visit({
        normal:() => ({ x:0,y:-1,z:0 }), numSolverContacts:() => 1, numContacts:() => 1,
        contactImpulse:() => impulse(i), localContactPoint1:() => ({ x:radius,y:0,z:0 }),
      },false)
    },
  }
  traction({ ...sim.runtime, world },h)
}

test('one loaded tyre shares one friction circle between braking and cornering', async t => {
  const sim = await setup(t,false), deck = platform(sim,'fixed')
  const h = vehicle(sim,{ brake:1, velocity:[3,0,-4], friction:.6 })
  sim.advance(0)
  const frontLeft = h.wheels.find(i => h.parts[i].center[2] < 0 && h.parts[i].center[0] < 0)
  const v = vec(h.rb.linvel())
  load(sim,h,deck,i => i === frontLeft ? 30 : 0)
  const j = vec(h.rb.linvel()).sub(v).multiplyScalar(h.rb.mass())
  near(j.length(), 30*(.6-h.colliders[frontLeft].friction()), .002)
  near(j.x/j.z, -.75, .001)
  assert.ok(h.rb.angvel().y > 0)
})

test('the zero-slip turning circle follows the actual axles on two, three and four wheels', async t => {
  for (const id of ['bike-cargo','tuktuk-in','sedan']) {
    const sim = await setup(t,false), deck = platform(sim,'fixed')
    const steer = .35, h = vehicle(sim,{ steer },id)
    sim.advance(0)
    const z = h.wheels.map(i => h.parts[i].center[2]), rear = Math.max(...z)
    const centre = new T.Vector3((rear-Math.min(...z))/Math.tan(steer),0,rear)
    const w = new T.Vector3(0,-.7,0), v = w.clone().cross(vec(h.rb.worldCom()).sub(centre))
    h.rb.setLinvel(v,true); h.rb.setAngvel(w,true)
    load(sim,h,deck,() => h.rb.mass()*.04)
    assert.ok(vec(h.rb.linvel()).distanceTo(v) < 1e-5,id)
    assert.ok(vec(h.rb.angvel()).distanceTo(w) < 1e-5,id)
    // At the same yaw rate, removing the translation makes both axles slip.
    h.rb.setLinvel(new T.Vector3(),true)
    load(sim,h,deck,() => h.rb.mass()*.04)
    assert.ok(Math.abs(h.rb.angvel().y) < .7,id)
  }
})

function energy({ rb }) {
  const w = vec(rb.angvel()), I = rb.effectiveAngularInertia()
  const inertia = new T.Matrix3().set(I.m11,I.m12,I.m13,I.m21,I.m22,I.m23,I.m31,I.m32,I.m33)
  return .5 * (rb.mass()*vec(rb.linvel()).lengthSq() + w.dot(w.clone().applyMatrix3(inertia)))
}

test('a light moving support receives the reaction without gaining net energy or overshooting', async t => {
  const sim = await setup(t,false), deck = platform(sim,'dynamic'), h = vehicle(sim,{ brake:1 })
  sim.advance(0)
  const v = new T.Vector3(.05,0,.03)
  deck.rb.setLinvel(v,true)
  const initial = energy(deck), wheel = h.wheels[0], [x,,z] = h.parts[wheel].center
  const p = new T.Vector3(x,0,z)
  load(sim,h,deck,i => i === wheel ? 100 : 0)
  const slip = vec(deck.rb.velocityAtPoint(p)).sub(h.rb.velocityAtPoint(p))
  near(slip.dot(v.clone().normalize()),0,1e-5)
  assert.ok(energy(h) + energy(deck) < initial)
  const reaction = vec(deck.rb.linvel()).sub(v).multiplyScalar(deck.rb.mass())
  assert.ok(reaction.addScaledVector(h.rb.linvel(),h.rb.mass()).length() < 1e-5)
})
