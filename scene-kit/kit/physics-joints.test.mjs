import test from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
import { createJoint, stressJoints, validateJoint } from './physics-joints.mjs'

await R.init()

const anchors = { anchorA: [0, 0, 0], anchorB: [0, 0, 0] }
const hinge = { type: 'hinge', ...anchors, axis: [0, 0, 1] }
const spring = { type: 'spring', ...anchors, length: 1, stiffness: 100, damping: 20 }
const near = (value, target, tolerance = .002) => {
  assert.ok(Math.abs(value - target) <= tolerance, `expected ${target} ± ${tolerance}, got ${value}`)
}
function fixture(t) {
  const world = new R.World({ x: 0, y: 0, z: 0 })
  t.after(() => world.free())
  world.timestep = 1 / 120
  const a = world.createRigidBody(R.RigidBodyDesc.fixed())
  const b = world.createRigidBody(R.RigidBodyDesc.dynamic())
  world.createCollider(R.ColliderDesc.ball(.5).setMass(1), b)
  return {
    world, a, b,
    attach: options => createJoint(R, world, a, b, options),
    step(n) { for (let i = 0; i < n; i++) world.step() },
  }
}

test('validation rejects malformed values, missing fields and incompatible options before insertion', t => {
  const { world, attach } = fixture(t)
  for (const [options, error] of [
    [null, /options/], [{ ...anchors, type: 'constructor' }, /type/],
    [{ ...hinge, anchorA: [0, 0] }, /anchorA/], [{ ...hinge, anchorB: [0, , 0] }, /anchorB/],
    [{ ...hinge, anchorA: [0, 1e100, 0] }, /anchorA/], [{ ...hinge, contacts: 1 }, /contacts/],
    [{ ...hinge, axis: [0, 0, 0] }, /axis/], [{ ...hinge, axis: [0, 2, 0] }, /axis/],
    [{ type: 'slider', ...anchors }, /axis/], [{ ...hinge, limits: [0, NaN] }, /limits/],
    [{ ...hinge, limits: [2, 1] }, /limits/], [{ ...hinge, limits: [-90, 90] }, /radians/],
    [{ ...hinge, motor: null }, /motor/], [{ ...hinge, motor: { speed: Infinity, maxForce: 2 } }, /speed/],
    [{ ...hinge, motor: { speed: 0, maxForce: -1 } }, /maxForce/], [{ ...hinge, motor: { speed: 2 } }, /maxForce/],
    [{ ...hinge, motor: { speed: 1, maxForce: 2, force: 1 } }, /motor/],
    [{ type: 'fixed', ...anchors, limits: [0, 1] }, /limits/], [{ type: 'ball', ...anchors, motor: {} }, /motor/],
    [{ type: 'rope', ...anchors, length: 0 }, /length/], [{ ...spring, length: -1 }, /length/],
    [{ ...spring, stiffness: 0 }, /stiffness/], [{ ...spring, damping: -1 }, /damping/],
    [{ ...spring, damping: undefined }, /damping/], [{ ...spring, dampng: 9 }, /dampng/],
  ]) {
    assert.throws(() => validateJoint(options), error)
    assert.throws(() => attach(options), error)
  }
  assert.equal(world.impulseJoints.len(), 0)
})

test('the two bodies must be distinct, live and from this world', t => {
  const { world, a, b, attach } = fixture(t)
  const other = fixture(t)
  assert.throws(() => createJoint(R, world, a, a, hinge), /distinct/)
  assert.throws(() => createJoint(R, world, a, other.b, hinge), /world/)
  world.removeRigidBody(b)
  assert.throws(() => attach(hinge), /world/)
  assert.equal(world.impulseJoints.len(), 0)
})

test('all joint types accept positive impact limits and release at the threshold exactly once', t => {
  const { world, a, b, attach } = fixture(t)
  for (const key of ['breakImpulse', 'breakTorqueImpulse']) {
    for (const value of [0, -1, null, NaN, Infinity, '2', 1e100]) {
      assert.throws(() => attach({ ...hinge, [key]:value }), new RegExp(key))
    }
  }
  assert.equal(world.impulseJoints.len(), 0)
  const support = { rb:a }, target = { rb:b }
  const joints = [{ type:'fixed' }, { type:'ball' }, hinge, { ...hinge, type:'slider' }, { type:'rope', length:2 }, spring]
    .map(spec => {
      const options = { ...anchors, ...spec, breakImpulse:2, breakTorqueImpulse:5 }
      return { a:support, b:target, options, joint:attach(options) }
    })
  const rt = { T, world, sim:{ joints } }
  const hit = { a:target, b:{}, time:.125, impulse:2, moment:[0,0,0], netImpulse:[2,0,0] }
  stressJoints(rt, { ...hit, impulse:1.9 })
  stressJoints(rt, { ...hit, impulse:1.9 })
  assert.equal(world.impulseJoints.len(), 6)
  stressJoints(rt, hit)
  stressJoints(rt, { ...hit, time:.5 })
  assert.equal(world.impulseJoints.len(), 0)
  for (const link of joints) {
    assert.equal(link.joint, null)
    assert.equal(link.broken, true)
    assert.equal(link.brokenAt, hit.time)
    assert.equal(link.reason, 'impulse')
  }
})

test('torque uses perpendicular distance from the struck end’s rotated anchor at either end of a rope', t => {
  for (const first of [true, false]) {
    const { world, a, b, attach } = fixture(t)
    const options = { type:'rope', length:10, anchorA:[2,0,0], anchorB:[-2,0,0], breakTorqueImpulse:3 }
    const link = { a:{ rb:a }, b:{ rb:b }, options, joint:attach(options) }
    const rt = { T, world, sim:{ joints:[link] } }
    const target = first ? link.a : link.b
    target.rb.setTranslation({ x:1, y:3, z:0 }, true)
    target.rb.setRotation({ x:0, y:0, z:Math.SQRT1_2, w:Math.SQRT1_2 }, true)
    const y = first ? 5 : 1
    const hit = { a:{}, b:target, time:.25, impulse:2, netImpulse:[-2,0,0] }
    stressJoints(rt, { ...hit, moment:[0,0,2*y] }) // line of action through the anchor
    stressJoints(rt, { ...hit, moment:[0,-2,2*y] }) // 2 N·m·s
    assert.equal(world.impulseJoints.len(), 1)
    stressJoints(rt, { ...hit, moment:[0,-4,2*y] }) // 4 N·m·s
    assert.equal(world.impulseJoints.len(), 0)
    assert.equal(link.reason, 'torque')
    assert.equal(link.brokenAt, hit.time)
  }
})

test('sensors, prescribed motion, internal and unrelated hits leave the joint intact; stale handles stay inert', t => {
  const { world, a, b, attach } = fixture(t)
  const options = { ...hinge, contacts:true, breakImpulse:1 }
  const link = { a:{ rb:a }, b:{ rb:b }, options, joint:attach(options) }
  const rt = { T, world, sim:{ joints:[link] } }
  const hit = { a:link.a, b:{}, impulse:10, time:.25 }
  stressJoints(rt, { ...hit, sensor:true })
  stressJoints(rt, { ...hit, impulse:0, energy:100 })
  stressJoints(rt, { ...hit, b:link.b })
  stressJoints(rt, { ...hit, a:{} })
  b.setEnabled(false)
  stressJoints(rt, hit)
  b.setEnabled(true)
  assert.ok(link.joint.isValid())
  world.removeImpulseJoint(link.joint, true)
  const replacement = attach(hinge)
  stressJoints(rt, hit)
  assert.ok(replacement.isValid())
  assert.ok(!link.broken)
})

test('fixed joint holds coincident off-centre anchors and preserves different initial rotations', t => {
  const { a, b, attach, step } = fixture(t)
  const s = Math.SQRT1_2
  a.setRotation({ x: 0, y: 0, z: s, w: s }, true)
  b.setRotation({ x: 0, y: s, z: 0, w: s }, true)
  b.setTranslation({ x: 0, y: 1, z: .5 }, true)
  const joint = attach({ type: 'fixed', anchorA: [1, 0, 0], anchorB: [.5, 0, 0] })
  assert.equal(joint.type(), R.JointType.Fixed)
  assert.equal(joint.contactsEnabled(), false)
  b.setLinvel({ x: 2, y: -3, z: 1 }, true)
  b.setAngvel({ x: 4, y: 3, z: -2 }, true)
  step(60)
  const p = b.translation(), q = b.rotation()
  near(p.x, 0); near(p.y, 1); near(p.z, .5)
  near(q.x, 0); near(q.z, 0); near(Math.abs(q.y + q.w), 2 * s)
})

test('hinge motor is torque limited and reaches both angular stops in radians', t => {
  const { b, attach, step } = fixture(t)
  const joint = attach({ ...hinge, limits: [-.25, .6], motor: { speed: 2, maxForce: .4 } })
  assert.equal(joint.type(), R.JointType.Revolute)
  b.setLinvel({ x: 0, y: 5, z: -1 }, true)
  b.setAngvel({ x: 2, y: -1, z: 0 }, true)
  step(30)
  // Solid sphere: I = 2/5 m r² = 0.1 kg·m², so 0.4 N·m gives 4 rad/s².
  near(b.angvel().z, 1, .01)
  const angle = () => 2 * Math.atan2(b.rotation().z, b.rotation().w)
  step(90)
  near(angle(), .6, .01)
  joint.configureMotorVelocity(-2, 60)
  step(120)
  near(angle(), -.25, .01)
  near(b.rotation().x, 0); near(b.rotation().y, 0)
  near(b.translation().y, 0); near(b.translation().z, 0)
})

test('slider follows its local axis under a capped force and stops at metre limits', t => {
  const { a, b, attach, step } = fixture(t)
  const rotation = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }
  a.setRotation(rotation, true); b.setRotation(rotation, true)
  const joint = attach({ type: 'slider', ...anchors, axis: [0, 1, 0], limits: [-.3, .5], motor: { speed: -2, maxForce: 2 } })
  assert.equal(joint.type(), R.JointType.Prismatic)
  b.setLinvel({ x: 0, y: 2, z: 3 }, true)
  b.setAngvel({ x: 3, y: -1, z: 2 }, true)
  step(30)
  near(b.linvel().x, .5, .01) // 2 N on 1 kg for a quarter second, along local -Y.
  step(90)
  near(b.translation().x, .3, .01)
  joint.configureMotorVelocity(2, 60)
  step(180)
  near(b.translation().x, -.5, .01)
  near(b.translation().y, 0); near(b.translation().z, 0)
  near(Math.abs(b.rotation().z + b.rotation().w), Math.SQRT2)
})

test('ball holds its pivot and permits free rotation', t => {
  const { b, attach, step } = fixture(t)
  b.setTranslation({ x: 1, y: 0, z: 0 }, true)
  const joint = attach({ type: 'ball', anchorA: [1, 0, 0], anchorB: [0, 0, 0], contacts: true })
  assert.equal(joint.contactsEnabled(), true)
  b.setLinvel({ x: -1, y: -4, z: 2 }, true)
  b.setAngvel({ x: 1, y: 2, z: 3 }, true)
  step(60)
  near(b.translation().x, 1); near(b.translation().y, 0); near(b.translation().z, 0)
  near(b.angvel().x, 1); near(b.angvel().y, 2); near(b.angvel().z, 3)
})

test('rope lets the mass travel freely until taut', t => {
  const { b, attach, step } = fixture(t)
  b.setTranslation({ x: .5, y: 0, z: 0 }, true)
  attach({ type: 'rope', ...anchors, length: 1 })
  b.setLinvel({ x: 1, y: 0, z: 0 }, true)
  step(30)
  near(b.translation().x, .75); near(b.linvel().x, 1)
  step(90)
  near(b.translation().x, 1, .01); near(b.linvel().x, 0, .01)
})

test('damped spring returns to rest length from both compression and extension', t => {
  for (const x of [.5, 2]) {
    const { b, attach, step } = fixture(t)
    b.setTranslation({ x, y: 0, z: 0 }, true)
    attach(spring)
    step(12)
    assert.ok((1 - x) * b.linvel().x > 0)
    step(168)
    near(b.translation().x, 1); near(b.linvel().x, 0)
  }
})

test('contacts controls collision response between linked colliders', t => {
  for (const contacts of [false, true]) {
    const { world, a, b, attach, step } = fixture(t)
    world.createCollider(R.ColliderDesc.ball(.5), a)
    b.setTranslation({ x: 1.25, y: 0, z: 0 }, true)
    attach({ type: 'rope', ...anchors, length: 2, contacts })
    b.setLinvel({ x: -1, y: 0, z: 0 }, true)
    step(60)
    near(b.translation().x, contacts ? 1 : .75, .01)
  }
})
