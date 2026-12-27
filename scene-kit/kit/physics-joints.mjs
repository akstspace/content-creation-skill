// Keep validation usable during setup, before the simulation loads its solver.
const driven = ['axis', 'limits', 'motor']
const breakLimits = ['breakImpulse', 'breakTorqueImpulse']
const fields = {
  fixed: [], ball: [], hinge: driven, slider: driven,
  rope: ['length'], spring: ['length', 'stiffness', 'damping'],
}

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
// Values cross a single-precision boundary when the joint is created.
const finite = n => Number.isFinite(n) && Number.isFinite(Math.fround(n))
function vector(value, name, size = 3) {
  if (!Array.isArray(value) || value.length !== size || !Array.from(value).every(finite)) {
    throw new TypeError(`Joint ${name} requires ${size} finite numbers`)
  }
}
function positive(value, name, allowZero = false) {
  if (!finite(value) || (allowZero ? value < 0 : Math.fround(value) <= 0)) {
    throw new RangeError(`Joint ${name} must be finite and ${allowZero ? 'nonnegative' : 'positive'}`)
  }
}

/**
 * Both anchors are [x,y,z] offsets in scaled body-local metres. By default
 * linked colliders ignore each other; pass contacts: true to enable contact.
 * Any type can fail on an external impact reaching breakImpulse (N·s) or
 * breakTorqueImpulse (N·m·s about the struck body's anchor). Both are optional.
 * - fixed: weld the anchors, preserving the initial relative orientation.
 * - ball: coincide the anchors and allow rotation about any axis.
 * - hinge and slider require a unit axis in both local frames. Optional
 *   limits: [min,max] bound travel; motor: { speed, maxForce } drives it.
 *   Hinge: radians in [-π,π], signed rad/s and positive torque cap (N·m).
 *   Slider: metres, signed m/s and positive force cap (N).
 * - rope: positive length is the maximum separation (m); slack is free.
 * - spring: supply rest length ≥ 0 (m), stiffness > 0 (N/m), damping ≥ 0 (N·s/m).
 */
export function validateJoint(options) {
  if (!object(options)) throw new TypeError('Joint options must be an object')
  const { type, anchorA, anchorB, axis, limits, motor, contacts } = options
  if (typeof type !== 'string' || !Object.hasOwn(fields, type)) throw new TypeError('Unknown joint type')
  const allowed = ['type', 'anchorA', 'anchorB', 'contacts', ...breakLimits, ...fields[type]]
  for (const key of Object.keys(options)) {
    if (!allowed.includes(key)) throw new TypeError(`Unknown ${type} joint option: ${key}`)
  }
  vector(anchorA, 'anchorA')
  vector(anchorB, 'anchorB')
  if (contacts !== undefined && typeof contacts !== 'boolean') throw new TypeError('Joint contacts must be a boolean')
  for (const key of breakLimits) if (options[key] !== undefined) positive(options[key], key)

  if (type === 'hinge' || type === 'slider') {
    vector(axis, 'axis')
    if (Math.abs(Math.hypot(...axis) - 1) > 1e-4) throw new RangeError('Joint axis must be a unit vector')
    if (limits !== undefined) {
      vector(limits, 'limits', 2)
      if (limits[0] > limits[1]) throw new RangeError('Joint limits require min <= max')
      if (type === 'hinge' && (limits[0] < -Math.PI || limits[1] > Math.PI)) {
        throw new RangeError('Hinge limits must be in [-π, π] radians')
      }
    }
    if (motor !== undefined) {
      if (!object(motor) || Object.keys(motor).some(k => k !== 'speed' && k !== 'maxForce')) {
        throw new TypeError('Joint motor requires { speed, maxForce }')
      }
      if (!finite(motor.speed)) throw new TypeError('Joint motor.speed must be finite')
      positive(motor.maxForce, 'motor.maxForce')
    }
  } else if (type === 'rope') {
    positive(options.length, 'length')
  } else if (type === 'spring') {
    positive(options.length, 'length', true)
    positive(options.stiffness, 'stiffness')
    positive(options.damping, 'damping', true)
  }
  return options
}

const xyz = ([x, y, z]) => ({ x, y, z })
// For each unit quaternion Q, Q * conjugate(Q) is the same world frame.
// The weld can then align its frames without twisting either body at startup.
const inverse = ({ x, y, z, w }) => ({ x: -x, y: -y, z: -z, w })

/** Create a live impulse joint in the supplied, initialized physics world.
 * Keep options.type for identification: the solver reports ball, rope and
 * spring as generic joints in 0.21. */
export function createJoint(R, world, bodyA, bodyB, options) {
  const { type, anchorA, anchorB, axis, limits, motor, contacts = false } = validateJoint(options)
  if (!bodyA || !bodyB || bodyA === bodyB || world.getRigidBody(bodyA.handle) !== bodyA || world.getRigidBody(bodyB.handle) !== bodyB) {
    throw new Error('A joint needs two distinct rigid bodies from this world')
  }
  const a = xyz(anchorA), b = xyz(anchorB), data = R.JointData
  let descriptor
  switch (type) {
    case 'fixed': descriptor = data.fixed(a, inverse(bodyA.rotation()), b, inverse(bodyB.rotation())); break
    case 'ball': descriptor = data.spherical(a, b); break
    case 'hinge': descriptor = data.revolute(a, b, xyz(axis)); break
    case 'slider': descriptor = data.prismatic(a, b, xyz(axis)); break
    case 'rope': descriptor = data.rope(options.length, a, b); break
    case 'spring': descriptor = data.spring(options.length, options.stiffness, options.damping, a, b); break
  }
  const joint = world.createImpulseJoint(descriptor, bodyA, bodyB, true)
  joint.setContactsEnabled(contacts)
  if (limits) joint.setLimits(...limits)
  if (motor) {
    // A 1/60 s velocity response, subject to a separate force/torque cap.
    joint.configureMotorModel(R.MotorModel.AccelerationBased)
    joint.configureMotorVelocity(motor.speed, 60)
    joint.setMotorMaxForce(motor.maxForce)
  }
  return joint
}

// Shift the summed world moment to the live pivot. Opposing torques from
// different parts of a compound must cancel before testing the threshold.
function failureReason(T, link, hitA, event) {
  const { breakImpulse, breakTorqueImpulse } = link.options
  if (breakImpulse !== undefined && event.impulse >= breakImpulse) return 'impulse'
  if (breakTorqueImpulse === undefined) return
  const { rb } = hitA ? link.a : link.b
  const local = hitA ? link.joint.anchor1() : link.joint.anchor2()
  const anchor = new T.Vector3().copy(local).applyQuaternion(rb.rotation()).add(rb.translation())
  const torqueImpulse = new T.Vector3(...event.moment).sub(anchor.cross(new T.Vector3(...event.netImpulse))).length()
  if (torqueImpulse >= breakTorqueImpulse) return 'torque'
}

/** After the live step, before damage: impacts() already groups compound
 * contacts by body pair. Test each blow once, with no accumulation or extra
 * kick. Prescribed motion and unsolved CCD contacts can have zero impulse. */
export function stressJoints(rt, event) {
  const { a, b, sensor, impulse } = event
  if (sensor || a.broken || b.broken || !Number.isFinite(impulse) || impulse <= 0) return
  for (const link of rt.sim.joints) {
    const { joint, options } = link
    if (link.broken || !joint || (options.breakImpulse === undefined && options.breakTorqueImpulse === undefined)) continue
    const hitA = link.a === a || link.a === b
    const hitB = link.b === a || link.b === b
    if (hitA === hitB) continue // unrelated, or contact between the two linked bodies
    if (link.a.broken || link.b.broken || rt.world.getImpulseJoint(joint.handle) !== joint || !joint.isValid()) continue
    if (!link.a.rb.isEnabled() || !link.b.rb.isEnabled()) continue
    const reason = failureReason(rt.T, link, hitA, event)
    if (!reason) continue
    rt.world.removeImpulseJoint(joint, true)
    link.joint = null
    link.broken = true
    link.brokenAt = event.time
    link.reason = reason
  }
}
