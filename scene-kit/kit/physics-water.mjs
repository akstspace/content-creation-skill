// Two-point Gauss quadrature on [0, 1]. Each point represents half the interval.
const nodes = [.5 - 1 / Math.sqrt(12), .5 + 1 / Math.sqrt(12)]

function rotate({ x, y, z, w }, a, b, c) {
  const i = 2 * (y * c - z * b), j = 2 * (z * a - x * c), k = 2 * (x * b - y * a)
  return { x: a + w * i + y * k - z * j, y: b + w * j + z * i - x * k, z: c + w * k + x * j - y * i }
}

// Fraction of an upward edge below the plane, including horizontal edges.
function wet(depth, rise) {
  return depth <= 0 ? 0 : depth >= rise ? 1 : depth / rise
}

// Integrate columns parallel to the edge with the greatest vertical span.
// Split the other two intervals where columns switch between dry, partly
// immersed and full. On each patch the volume and its first moments are at
// most cubic, so the symmetric samples integrate them even on a capsized hull.
function displacement([a, b, c], depth, offset) {
  const x = offset.x - (a.x + b.x + c.x) / 2, z = offset.z - (a.z + b.z + c.z) / 2
  let volume = 0, momentX = 0, momentZ = 0, u0 = 0
  for (const cut of [depth - a.y - c.y, depth - a.y, depth - c.y, depth]) {
    const u1 = wet(cut, b.y)
    if (u1 <= u0) continue
    for (const s of nodes) {
      const u = u0 + (u1 - u0) * s, d = depth - b.y * u
      let v0 = 0
      for (const v1 of [wet(d - a.y, c.y), wet(d, c.y)]) {
        if (v1 <= v0) continue
        for (const t of nodes) {
          const v = v0 + (v1 - v0) * t, f = wet(d - c.y * v, a.y)
          const weight = (u1 - u0) * (v1 - v0) * f / 4
          // Lift acts at the centroid of the submerged part of this column.
          volume += weight
          momentX += weight * (x + b.x * u + c.x * v + a.x * f / 2)
          momentZ += weight * (z + b.z * u + c.z * v + a.z * f / 2)
        }
        v0 = v1
      }
    }
    u0 = u1
  }
  return { volume, momentX, momentZ }
}

// Balance the weight during every solver substep, then apply just the net
// restoring impulse at the start of the tick. Applying the whole lift as an
// impulse would cause upward drift at equilibrium. Forces persist across ticks.
const support = new WeakMap()

function setSupport(body, force) {
  const previous = support.get(body)
  if (!previous && !force) return
  // Allow either persistent external forces or a reset followed by the same
  // external load each tick. If resetting with changing loads, call buoyancy
  // immediately after resetForces, before applying those loads.
  const y = body.userForce().y
  const cleared = !previous || y === previous.external || (y === 0 && previous.external !== -previous.force)
  const active = cleared ? 0 : previous.force
  if (force !== active) body.addForce({ x: 0, y: force - active, z: 0 }, !force)
  if (force) support.set(body, { force, external: y - active })
  else support.delete(body)
}

/** Apply before each world step (dt in seconds), including when out of water.
 * Call after any resetForces and before adding fresh forces each tick.
 * Pass zero gravity once to remove support before disabling. The local box
 * displaces `mass` kg at `draft` metres upright. Extra loads affect the body's
 * real mass and centre of mass, leaving that calibration unchanged. Water is
 * still, +Y up; gravity is the effective downward acceleration of this body. */
export function buoyancy(body, { size, center, mass, waterline, draft, drag = 1, gravity }, dt) {
  if (body.isSleeping() && gravity > 0) return
  const [width, height, length] = size, [cx, cy, cz] = center
  if (![dt, mass, draft, gravity, width, height, length].every(n => Number.isFinite(n) && n > 0) ||
      ![cx, cy, cz, waterline, drag].every(Number.isFinite) || drag < 0) return setSupport(body, 0)

  const q = body.rotation(), com = body.localCom()
  const offset = rotate(q, cx - com.x, cy - com.y, cz - com.z)
  const edges = [rotate(q, width, 0, 0), rotate(q, 0, height, 0), rotate(q, 0, 0, length)]
  // Orient the edges from the lowest corner. Only their Y projections matter
  // for clipping; the X and Z components give the lever arms about the COM.
  for (const e of edges) if (e.y < 0) { e.x *= -1; e.y *= -1; e.z *= -1 }
  edges.sort((a, b) => b.y - a.y)
  const span = edges[0].y + edges[1].y + edges[2].y
  const depth = waterline - body.worldCom().y - offset.y + span / 2
  if (depth <= 0) return setSupport(body, 0)
  const { volume, momentX, momentZ } = depth >= span
    ? { volume: 1, momentX: offset.x, momentZ: offset.z }
    : displacement(edges, depth, offset)
  const m = body.mass()
  if (!(volume > 0 && m > 0)) return setSupport(body, 0)

  // Sum the column forces and r × force before changing any velocities.
  // The equivalent fluid density is mass / (width * length * draft).
  const full = mass * height / draft, lift = full * gravity, weight = m * gravity
  const v = body.linvel(), w = body.angvel(), I = body.effectiveAngularInertia()
  // Scale linear and angular momentum by 1/(1 + rate*dt) after lift and
  // gravity. Implicit drag stays dissipative even on a fast, deep entry.
  // Heave damping follows the natural bobbing frequency, with extra resistance
  // at high entry speeds. Horizontal motion encounters less resistance.
  const rate = Math.sqrt(gravity / draft), exposure = drag * dt * full * volume / m
  // For very thin debris use implicit spring damping when the restoring
  // timescale is shorter than a tick, even at zero drag.
  const stiffness = rate ** 2 * dt ** 2 * mass / m
  const implicit = Math.max(0, stiffness - 1)
  const heave = exposure * (rate + .25 * Math.abs(v.y) / draft) + implicit
  const glide = exposure * (.08 * rate + .15 * Math.hypot(v.x, v.z) / Math.max(width, length))
  const spin = exposure * .7 * rate + implicit
  const horizontal = -m * glide / (1 + glide)
  const vertical = ((lift * volume - weight) * dt - m * heave * v.y) / (1 + heave)
  const impulse = { x: horizontal * v.x, y: vertical, z: horizontal * v.z }
  const torque = {
    x: (-lift * dt * momentZ - spin * (I.m11 * w.x + I.m12 * w.y + I.m13 * w.z)) / (1 + spin),
    y: -spin * (I.m21 * w.x + I.m22 * w.y + I.m23 * w.z) / (1 + spin),
    z: (lift * dt * momentX - spin * (I.m31 * w.x + I.m32 * w.y + I.m33 * w.z)) / (1 + spin),
  }
  if (![weight, impulse.x, impulse.y, impulse.z, torque.x, torque.y, torque.z].every(n => Number.isFinite(Math.fround(n)))) {
    return setSupport(body, 0)
  }
  setSupport(body, Math.fround(weight))
  body.applyImpulse(impulse, false)
  body.applyTorqueImpulse(torque, false)
}
