// Two-point Gauss quadrature on [0, 1]. Each point represents half the interval.
const gauss = 1 / Math.sqrt(12)
const nodes = [.5 - gauss, .5 + gauss]
const centered = [-gauss, gauss]
const still = [0, 0, 0]

function rotate({ x, y, z, w }, a, b, c) {
  const i = 2 * (y * c - z * b), j = 2 * (z * a - x * c), k = 2 * (x * b - y * a)
  return { x: a + w * i + y * k - z * j, y: b + w * j + z * i - x * k, z: c + w * k + x * j - y * i }
}

// Fraction of an upward edge below the plane, including horizontal edges.
function wet(depth, rise) {
  return depth <= 0 ? 0 : depth >= rise ? 1 : depth / rise
}

/** Prepare once per geometry and design draft, in body-local metres. The
 * first boat box sets keel and deck. Use disjoint, axis-aligned boxes below
 * deck for displacement; even a dry bow can provide lift later in a pitch.
 * The mass distribution (including engine, mast, etc.) determines the trim. */
export function prepareFluid(h, fluid) {
  const ready = h.spec?.current ? { ...fluid, current: h.spec.current } : fluid
  const main = h.parts?.[0]
  if (h.entry?.kind !== 'boat' || !main?.size || main.rotation) return ready

  const height = main.size[1], keel = main.center[1] - height / 2
  const sections = []
  let volume = 0, area = 0, bow = Infinity, stern = -Infinity
  for (const part of h.parts) {
    if (!part.size || part.rotation) continue
    const [w, depth, l] = part.size, [, y, z] = part.center
    const bottom = y - depth / 2 - keel
    if (bottom >= height * (1 - 1e-8)) continue // rails, cabin, roof etc.
    sections.push(part)
    bow = Math.min(bow, z - l / 2)
    stern = Math.max(stern, z + l / 2)
    const wetHeight = Math.min(depth, Math.max(0, fluid.draft - bottom))
    if (wetHeight > 0 && wetHeight < depth) area += w * l
    volume += w * l * wetHeight
  }
  if (!(area > 0 && volume > 0)) return ready
  return { ...ready, hull: { sections, volume, area, length: stern - bow } }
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

// Fit height = mean + du*u + dv*v + dw*w in a cell's centred coordinates.
// Subtracting these slopes from the edge rises lets the same clipper integrate
// a sloping water plane exactly, including when a boat rolls onto its side.
function wavePlane(waterHeight, x, z, [a, b, c]) {
  let sum = 0, du = 0, dv = 0, dw = 0
  for (const u of centered) for (const v of centered) for (const w of centered) {
    const h = waterHeight(x + u*a.x + v*b.x + w*c.x, z + u*a.z + v*b.z + w*c.z)
    if (!Number.isFinite(h)) return 0
    sum += h; du += u*h; dv += v*h; dw += w*h
  }
  // Sum of squares of each coordinate over the eight nodes is 8/12.
  a.y -= du * 1.5; b.y -= dv * 1.5; c.y -= dw * 1.5
  return sum / 8
}

// Accumulate cubic metres and first moments about the actual mass centre.
// Flat water needs just one clip per hull box. For swell, sample long spans
// in cells of about 3 m to resolve the main 9.8 m and 5.4 m wave trains.
function immersed(sections, q, com, world, waterline, waterHeight) {
  let volume = 0, momentX = 0, momentZ = 0
  for (const { size: [width, height, length], center: [x, y, z] } of sections) {
    const across = waterHeight ? Math.min(3, Math.ceil(width / 3)) : 1
    const along = waterHeight ? Math.min(8, Math.ceil(length / 3)) : 1
    const w = width / across, l = length / along, cell = w * height * l
    for (let i = 0; i < across; i++) for (let j = 0; j < along; j++) {
      const offset = rotate(q, x - com.x + (i + .5 - across/2)*w, y - com.y, z - com.z + (j + .5 - along/2)*l)
      const edges = [rotate(q, w, 0, 0), rotate(q, 0, height, 0), rotate(q, 0, 0, l)]
      const wave = waterHeight ? wavePlane(waterHeight, world.x + offset.x, world.z + offset.z, edges) : 0
      // Orient from the lowest corner relative to this piece of the surface.
      for (const e of edges) if (e.y < 0) { e.x *= -1; e.y *= -1; e.z *= -1 }
      edges.sort((a, b) => b.y - a.y)
      const span = edges[0].y + edges[1].y + edges[2].y
      const depth = waterline + wave - world.y - offset.y + span / 2
      if (depth <= 0) continue
      if (depth >= span) {
        volume += cell; momentX += cell * offset.x; momentZ += cell * offset.z
      } else {
        const d = displacement(edges, depth, offset)
        volume += cell * d.volume; momentX += cell * d.momentX; momentZ += cell * d.momentZ
      }
    }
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
 * or prepared hull displaces `mass` kg at `draft` metres upright. Extra loads
 * affect the body's real mass and centre of mass, leaving that calibration
 * unchanged. Current is world XYZ in m/s; waterHeight(x,z) is the surface's
 * offset from waterline at this tick, in world metres. +Y up. */
export function buoyancy(body, fluid, dt, waterHeight) {
  const { size, center, mass, waterline, draft, drag = 1, gravity, hull, current = still } = fluid
  const [flowX, flowY, flowZ] = current
  const moving = !!(waterHeight || (drag && (flowX || flowY || flowZ)))
  if (!moving && body.isSleeping() && gravity > 0) return
  const [width, height, length] = size, [cx, cy, cz] = center
  if (![dt, mass, draft, gravity, width, height, length].every(n => Number.isFinite(n) && n > 0) ||
      ![cx, cy, cz, waterline, drag, flowX, flowY, flowZ].every(Number.isFinite) || drag < 0) return setSupport(body, 0)

  const q = body.rotation(), m = body.mass()
  const { volume, momentX, momentZ } = immersed(hull?.sections ?? [fluid], q, body.localCom(), body.worldCom(), waterline, waterHeight)
  if (!(volume > 0 && m > 0)) return setSupport(body, 0)

  // Sum the column forces and r × force before changing any velocities.
  const density = mass / (hull?.volume ?? width * length * draft)
  const lift = density * gravity, weight = m * gravity
  const v = body.linvel(), w = body.angvel(), I = body.effectiveAngularInertia()
  const vx = v.x - flowX, vy = v.y - flowY, vz = v.z - flowZ
  // Scale linear and angular momentum by 1/(1 + rate*dt) after lift and
  // gravity. Implicit drag stays dissipative even on a fast, deep entry.
  // The waterplane area sets the heave spring's stiffness at design draft.
  const rate = Math.sqrt(gravity * (hull ? hull.area / hull.volume : 1 / draft))
  const exposure = drag * dt * density * volume / m
  // For very thin debris use implicit spring damping when the restoring
  // timescale is shorter than a tick, even at zero drag.
  const stiffness = rate ** 2 * dt ** 2 * mass / m
  const implicit = Math.max(0, stiffness - 1)
  const heave = exposure * (rate + .25 * Math.abs(vy) / draft)
  const glide = exposure * (.08 * rate + .15 * Math.hypot(vx, vz) / Math.max(width, hull?.length ?? length))
  let spin = exposure * .7 * rate + implicit
  const horizontal = -m * glide / (1 + glide)
  const vertical = ((lift * volume - weight) * dt - m * (heave * vy + implicit * v.y)) / (1 + heave + implicit)
  const impulse = { x: horizontal * vx, y: vertical, z: horizontal * vz }
  if (hull) {
    // Broadside slip meets more resistance than travel along the keel.
    const keel = rotate(q, 0, 0, 1), slip = vx * keel.z - vz * keel.x
    const sway = glide + exposure * (.17 * rate + .45 * Math.abs(slip) / width)
    const extra = m * (1 / (1 + sway) - 1 / (1 + glide)) * slip
    impulse.x += extra * keel.z; impulse.z -= extra * keel.x
    // Quadratic rotational drag from typical speed across the hull. Pitch
    // and roll sweep through the draft, yaw pushes water across the beam.
    const local = rotate({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, w.x, w.y, w.z)
    spin += exposure * .25 * gauss * Math.hypot(local.x*hull.length/draft, local.y*hull.length/width, local.z*width/draft)
  }
  const torque = {
    x: (-lift * dt * momentZ - spin * (I.m11 * w.x + I.m12 * w.y + I.m13 * w.z)) / (1 + spin),
    y: -spin * (I.m21 * w.x + I.m22 * w.y + I.m23 * w.z) / (1 + spin),
    z: (lift * dt * momentX - spin * (I.m31 * w.x + I.m32 * w.y + I.m33 * w.z)) / (1 + spin),
  }
  if (![weight, impulse.x, impulse.y, impulse.z, torque.x, torque.y, torque.z].every(n => Number.isFinite(Math.fround(n)))) {
    return setSupport(body, 0)
  }
  setSupport(body, Math.fround(weight))
  body.applyImpulse(impulse, moving)
  body.applyTorqueImpulse(torque, moving)
}
