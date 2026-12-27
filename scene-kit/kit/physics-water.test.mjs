import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import RAPIER from '@dimforge/rapier3d-compat'
import { collisionShapes } from './physics-shapes.mjs'
import { physicsProfile } from './physics-profiles.mjs'
import { buoyancy, prepareFluid } from './physics-water.mjs'

await RAPIER.init()

const hull = { size: [2, .8, 5], center: [0, 0, 0], mass: 600, waterline: 0, draft: .25, gravity: 9.81 }
const roll = angle => ({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) })

function float(t, options = {}, dt = 1 / 120, canSleep = false) {
  const water = { ...hull, ...options }
  const { size, center, mass, waterline, draft, gravity } = water
  const world = new RAPIER.World({ x: 0, y: -gravity, z: 0 })
  t.after(() => world.free())
  world.timestep = dt
  const y = waterline - draft + size[1] / 2 - center[1]
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCanSleep(canSleep).setTranslation(0, y, 0))
  world.createCollider(RAPIER.ColliderDesc.cuboid(...size.map(n => n / 2)).setTranslation(...center).setMass(mass), body)
  function step(n = 1, waterHeight) {
    for (let i = 0; i < n; i++) {
      buoyancy(body, water, dt, waterHeight)
      world.step()
    }
  }
  return { world, body, water, y, step }
}

function near(actual, expected, tolerance) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} should be within ${tolerance} of ${expected}`)
}

test('upright displacement holds the calibrated draft at an offset origin and waterline', t => {
  for (const hz of [60, 120]) {
    const { body, step, y } = float(t, { center: [.3, .7, -.5], waterline: 2, gravity: 6 }, 1 / hz)
    step(4 * hz)
    near(body.translation().y, y, 1e-5)
    near(body.linvel().y, 0, 1e-5)
    near(body.rotation().w, 1, 1e-6)
  }
})

test('roll rights in either direction and damps without drift', t => {
  for (const side of [-1, 1]) {
    const { body, step, y } = float(t)
    body.setRotation(roll(.45 * side), true)
    step()
    assert.ok(body.angvel().z * side < 0)
    step(480)
    near(body.rotation().z, 0, .001)
    near(body.angvel().z, 0, .005)
    near(body.translation().x, 0, 1e-6)
    near(body.translation().y, y, .005)
  }
})

test('ballast increases immersion and heels the hull toward the loaded side', t => {
  const { world, body, y, step } = float(t)
  world.createCollider(RAPIER.ColliderDesc.ball(.12).setTranslation(.75, .52, 0).setMass(90), body)
  step(600)
  assert.ok(body.rotation().z < -.03 && body.rotation().z > -.12)
  near(body.angvel().z, 0, .005)
  near(body.translation().y, y - hull.draft * 90 / hull.mass, .005)
})

test('fast water entry has a dry free fall, bounded rebound and wet drag', t => {
  const { body, y, step } = float(t, {}, 1 / 60)
  body.setTranslation({ x: 0, y: 2, z: 0 }, true)
  body.setLinvel({ x: 4, y: -8, z: -3 }, true)
  step()
  near(body.linvel().x, 4, 1e-6)
  near(body.linvel().y, -8 - hull.gravity / 60, 1e-5)
  let low = Infinity, rise = 0
  for (let i = 0; i < 360; i++) {
    step()
    low = Math.min(low, body.translation().y)
    rise = Math.max(rise, body.linvel().y)
    assert.ok(body.linvel().x >= 0 && body.linvel().z <= 0)
  }
  assert.ok(low < y - .1 && low > -2)
  assert.ok(rise > 0 && rise < 4)
  near(body.translation().y, y, .005)
  near(body.linvel().y, 0, .005)
  assert.ok(body.linvel().x < .3)
})

test('a sideways, half-submerged box displaces half its volume', t => {
  const { body, step } = float(t, { drag: 0 }, 1 / 60)
  body.setRotation(roll(Math.PI / 2), true)
  body.setTranslation({ x: 0, y: 0, z: 0 }, true)
  step()
  near(body.linvel().y, hull.gravity * (hull.size[1] / (2 * hull.draft) - 1) / 60, 1e-6)
  near(body.angvel().z, 0, 1e-6)
})

test('tilting all three axes clips the submerged corner to a tetrahedron', t => {
  const { body, step } = float(t, { size: [1, 1, 1], draft: .25, drag: 0 })
  // The three local axes have vertical projections .5, .5 and sqrt(.5).
  const a = Math.sqrt(.5), depth = .4
  body.setRotation({ x: -.5, y: .5, z: 0, w: a }, true)
  body.setTranslation({ x: 0, y: (1 + a) / 2 - depth, z: 0 }, true)
  const fraction = depth ** 3 / (6 * .5 * .5 * a)
  step()
  near(body.linvel().y, hull.gravity * (fraction / .25 - 1) / 120, 1e-6)
})

test('very shallow floating fragments stay stable at 60 Hz', t => {
  const { body, step, y } = float(t, { size: [.1, .003, .2], draft: .0005, mass: .02 }, 1 / 60)
  body.setTranslation({ x: 0, y: .5, z: 0 }, true)
  body.setRotation(roll(.12), true)
  step(120)
  near(body.translation().y, y, .0001)
  near(body.linvel().y, 0, .001)
  near(body.angvel().z, 0, .001)
})

test('low-drag heave has bounded energy over repeated oscillations', t => {
  const { body, step, y } = float(t, { drag: .001 }, 1 / 60)
  body.setTranslation({ x: 0, y: y + .05, z: 0 }, true)
  const stiffness = hull.gravity / hull.draft
  for (let i = 0; i < 360; i++) {
    step()
    const energy = body.linvel().y ** 2 + stiffness * (body.translation().y - y) ** 2
    assert.ok(energy < 1.08 * stiffness * .05 ** 2, `energy per half mass ${energy}`)
  }
})

test('breaking the surface removes lift and preserves unrelated forces', t => {
  const { body, step } = float(t)
  body.addForce({ x: 100, y: 200, z: -30 }, true)
  step(30)
  body.setTranslation({ x: 0, y: 3, z: 0 }, true)
  step()
  const force = body.userForce()
  near(force.x, 100, .001)
  near(force.y, 200, .001)
  near(force.z, -30, .001)
})

test('a rotation-locked hull tolerates force resets and disabling water', t => {
  const { body, step, y, water } = float(t)
  body.lockRotations(true, true)
  for (let i = 0; i < 60; i++) {
    body.resetForces(false)
    step()
  }
  near(body.translation().y, y, 1e-5)
  water.gravity = 0
  step()
  near(body.userForce().y, 0, 1e-6)
  near(body.linvel().y, -hull.gravity / 120, 1e-5)
})

test('resetting and reapplying a vertical load leaves one support force', t => {
  const { body, step } = float(t)
  const weight = hull.mass * hull.gravity
  for (let i = 0; i < 10; i++) {
    body.resetForces(false)
    body.addForce({ x: 0, y: -250, z: 0 }, false)
    step()
    near(body.userForce().y, weight - 250, .001)
  }
})

test('strong drag slows submerged spinning debris without reversing its motion', t => {
  const { body, step } = float(t, { size: [.1, .05, .25], mass: .07, draft: .02, drag: 50 }, 1 / 30)
  body.setTranslation({ x: 0, y: -1, z: 0 }, true)
  body.setRotation({ x: .5, y: -.3, z: .1, w: Math.sqrt(.65) }, true)
  body.setLinvel({ x: 3, y: 0, z: 5 }, true)
  body.setAngvel({ x: 10, y: -20, z: 15 }, true)
  step()
  const v = body.linvel(), w = body.angvel()
  assert.ok(v.x >= 0 && v.x < 3 && v.z >= 0 && v.z < 5)
  assert.ok(w.x >= 0 && w.x < 10 && w.y <= 0 && w.y > -20 && w.z >= 0 && w.z < 15)
})

test('all 22 scaled hulls calibrate at draft and displace only the hull when swamped', t => {
  const library = JSON.parse(readFileSync(new URL('./library/index.json', import.meta.url)))
  const fleet = library.filter(e => e.kind === 'boat')
  assert.equal(fleet.length, 22)
  for (const [i, entry] of fleet.entries()) {
    const scale = i % 2 ? .5 : 1.5
    const parts = collisionShapes(entry, scale), spec = physicsProfile(entry, scale)
    const { center, size } = parts[0], draft = .45 * size[1]
    const water = prepareFluid({ entry, parts, spec }, { ...hull, size, center, mass: spec.mass, draft, drag: 0 })
    const sections = parts.slice(0, entry.id === 'boat-house' ? 1 : 3)
    assert.deepEqual(water.hull.sections, sections, entry.id)
    const volumeBelow = y => sections.reduce((sum, p) => {
      const [w, h, l] = p.size
      return sum + w * l * Math.max(0, Math.min(h, y + h/2 - p.center[1]))
    }, 0)
    const design = volumeBelow((entry.base ?? 0)*scale + draft)
    const { body, step } = float(t, water)
    step()
    near(body.linvel().y, 0, 1e-6)
    body.setTranslation({ x: 0, y: -30, z: 0 }, true)
    body.setLinvel({ x: 0, y: 0, z: 0 }, true)
    step()
    near(body.linvel().y, water.gravity * (volumeBelow(Infinity) / design - 1) / 120, 1e-6)
  }
})

test('a crest under a dry bow wakes a yawed boat and lifts it at the bow', t => {
  const bow = { size: [1, .5, 2], center: [0, .1, -3.5] }
  const water = prepareFluid({ entry: { kind: 'boat' }, parts: [hull, bow] }, { ...hull, waterline: 2, drag: 0 })
  const { body, y, step } = float(t, water, 1 / 120, true)
  body.setTranslation({ x: 10, y, z: -4 }, true)
  body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, true)
  body.recomputeMassPropertiesFromColliders()
  body.sleep()
  assert.ok(body.isSleeping())
  // The main hull ends at world X=7.5; the bow reaches X=5.5.
  step(1, (x, z) => x < 7.5 && Math.abs(z + 4) < 1 ? .12 : 0)
  assert.ok(!body.isSleeping())
  const dv = hull.gravity / 120 * (1 * 2 * .12) / (2 * 5 * hull.draft)
  near(body.linvel().y, dv, 1e-6)
  near(body.angvel().z, -3.5 * dv * 12 / (5**2 + .8**2), 1e-6)
  near(body.angvel().x, 0, 1e-6)
})

test('a sloping wave rolls and pitches a single box without net heave', t => {
  const { body, step } = float(t, { drag: 0 })
  step(1, (x, z) => .04*x - .015*z)
  const [w, h, l] = hull.size, rate = hull.gravity / (120 * hull.draft)
  near(body.linvel().y, 0, 1e-6)
  near(body.angvel().z, .04 * rate * w**2 / (w**2 + h**2), 1e-6)
  near(body.angvel().x, .015 * rate * l**2 / (l**2 + h**2), 1e-6)
})

test('splitting a tilted hull into unequal sections preserves displacement and moments', t => {
  const parts = [
    { size: [2, .8, 3], center: [0, 0, 1] },
    { size: [2, .8, 2], center: [0, 0, -1.5] },
  ]
  const water = prepareFluid({ entry: { kind: 'boat' }, parts }, { ...hull, drag: 0, waterline: -.2 })
  const a = float(t, { drag: 0 }), b = float(t, water)
  for (const { body } of [a, b]) {
    body.setRotation({ x: .1, y: .3, z: -.2, w: Math.sqrt(.86) }, true)
    body.setTranslation({ x: 0, y: .1, z: 0 }, true)
  }
  a.step(); b.step(1, () => .2)
  near(a.body.linvel().y, b.body.linvel().y, 1e-6)
  near(a.body.angvel().x, b.body.angvel().x, 1e-6)
  near(a.body.angvel().z, b.body.angvel().z, 1e-6)
})

test('world currents act on submerged props, with no drag at matching velocity', t => {
  const current = [2, .5, -1]
  const water = prepareFluid({ entry: { kind: 'street' }, spec: { current } }, hull)
  const { body, step, y } = float(t, water, 1 / 120, true)
  body.setTranslation({ x: 0, y: 3, z: 0 }, true)
  step()
  near(body.linvel().x, 0, 1e-6)
  near(body.linvel().y, -hull.gravity / 120, 1e-6)
  body.setTranslation({ x: 0, y, z: 0 }, true)
  body.setLinvel({ x: 2, y: .5, z: -1 }, true)
  step()
  const v = body.linvel()
  near(v.x, 2, 1e-6); near(v.y, .5, 1e-6); near(v.z, -1, 1e-6)
  body.sleep()
  step()
  const drift = body.linvel()
  assert.ok(drift.x > 0 && drift.x < 2 && drift.y > 0 && drift.y < .5 && drift.z < 0 && drift.z > -1)
})

test('broadside drag follows boat heading and angular drag grows with spin', t => {
  const water = prepareFluid({ entry: { kind: 'boat' }, parts: [hull], spec: { current: [2, 0, 2] } }, hull)
  const a = float(t, water), b = float(t, water)
  b.body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, true)
  a.body.setAngvel({ x: 0, y: 1, z: 0 }, true)
  b.body.setAngvel({ x: 0, y: 8, z: 0 }, true)
  a.step(); b.step()
  const va = a.body.linvel(), vb = b.body.linvel()
  assert.ok(0 < va.z && va.z < va.x && va.x < 2)
  near(va.x, vb.z, 1e-6); near(va.z, vb.x, 1e-6)
  const slow = a.body.angvel().y, fast = b.body.angvel().y / 8
  assert.ok(0 < fast && fast < slow && slow < 1)
})
