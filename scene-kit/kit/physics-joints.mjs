// Keep validation usable during setup, before the simulation loads its solver.
const driven = ['axis', 'limits', 'motor']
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
  const allowed = ['type', 'anchorA', 'anchorB', 'contacts', ...fields[type]]
  for (const key of Object.keys(options)) {
    if (!allowed.includes(key)) throw new TypeError(`Unknown ${type} joint option: ${key}`)
  }
  vector(anchorA, 'anchorA')
  vector(anchorB, 'anchorB')
  if (contacts !== undefined && typeof contacts !== 'boolean') throw new TypeError('Joint contacts must be a boolean')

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
