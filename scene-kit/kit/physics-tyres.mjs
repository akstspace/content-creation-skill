// Response of the contact speed along unit d to one N·s at p. A light
// platform or a long lever arm can matter much more than the chassis mass.
function inverseMass(rb, p, d) {
  const { x, y, z } = p.clone().sub(rb.worldCom()).cross(d)
  // Rapier 0.21's matrix can alias its scratch buffer. Consume it before
  // calling any other WASM getter (even worldCom).
  const m = rb.effectiveInvMass(), I = rb.effectiveWorldInvInertia()
  return m.x*d.x*d.x + m.y*d.y*d.y + m.z*d.z*d.z
    + x*(I.m11*x + I.m12*y + I.m13*z)
    + y*(I.m21*x + I.m22*y + I.m23*z)
    + z*(I.m31*x + I.m32*y + I.m33*z)
}

function grip(rt, h, { surface, point, normal, axle, limit }) {
  const { rb, spec: { brake = 0 } } = h, road = surface.rb
  // Read back after each patch so two tyres can't spend the same slip.
  const slip = new rt.T.Vector3().copy(rb.velocityAtPoint(point))
  if (surface.mode === 'kinematic' && surface.v) {
    // Position-driven surfaces have their prescribed motion in the runtime
    // before Rapier steps. Subtract v + omega × r at the same world point.
    slip.sub(surface.v).add(point.clone().sub(road.worldCom()).cross(surface.w))
  } else if (surface.mode !== 'fixed') slip.sub(road.velocityAtPoint(point))
  // Last tick's support is stale if the wheel has already bounced clear.
  if (slip.dot(normal) > 2 * rt.dt * rt.sim.gravity * (h.spec.gravityScale ?? 1) + .05) return

  // Free tyres build up lateral force with slip angle, reaching full grip
  // around 7 degrees. At full lock the entire sliding velocity is opposed.
  // Blend into linear drag below walking speed to avoid sign chatter at rest.
  const forward = normal.cross(axle).normalize(), speed = slip.dot(forward)
  const scale = Math.max(.1, (.12 + .88*brake) * Math.abs(speed))
  const braking = Math.max(-brake, Math.min(brake, speed/scale))
  const d = axle.multiplyScalar(slip.dot(axle)/scale).addScaledVector(forward, braking)
  const demand = d.length()
  if (!(demand > 1e-8)) return
  d.divideScalar(demand)

  // One friction circle for braking and cornering. Cap at zero relative
  // speed along d: for a pair of free bodies ΔKE = -J v·d + ½ J² k ≤ 0.
  const dynamic = surface.mode === 'dynamic'
  const k = inverseMass(rb, point, d) + (dynamic ? inverseMass(road, point, d) : 0)
  const impulse = Math.min(limit * Math.min(1, demand), slip.dot(d)/k)
  if (!(k > 0 && impulse > 0 && Number.isFinite(Math.fround(impulse)))) return
  rb.applyImpulseAtPoint(d.multiplyScalar(-impulse), point, false)
  if (dynamic) {
    road.applyImpulseAtPoint(d.negate(), point, road.isSleeping())
    // The surface may already have been sampled for impact detection.
    surface.v = road.linvel(); surface.w = road.angvel()
  }
}

/** Before world.step(), for an awake, free vehicle. The solver supplies
 * normal support and rolling resistance. No motor or upright constraint. */
export function traction(rt, h) {
  const { T, world } = rt, { rb, parts, wheels } = h
  const q = rb.rotation(), up = new T.Vector3(0,1,0).applyQuaternion(q)
  if (up.y <= 0 || h.spec.sensor) return

  // Ackermann geometry in Thing space (-Z forward; positive steer to +X).
  // All axles share a turn centre on the rear axle, including on a bike.
  // Use the entire layout even if some wheels are unloaded this tick.
  let front = Infinity, rear = -Infinity, left = Infinity, right = -Infinity
  for (const i of wheels) {
    const [x,,z] = parts[i].center
    front = Math.min(front,z); rear = Math.max(rear,z)
    left = Math.min(left,x); right = Math.max(right,x)
  }
  const curvature = rear > front ? Math.tan(h.spec.steer ?? 0)/(rear-front) : 0
  const patches = []
  for (const i of wheels) {
    const tyre = h.colliders[i], [x,,z] = parts[i].center
    const axis = new T.Vector3(1 - curvature*(x-(left+right)/2), 0, curvature*(rear-z)).applyQuaternion(q)
    const rubber = h.surfaces[i].friction * (1 - .32*rt.wetness)
    world.contactPairsWith(tyre, c => {
      const surface = rt.owners.get(c.handle)
      if (!surface || !surface.rb.isEnabled()) return
      // The road coefficient already includes weather. Reserve the small
      // isotropic portion of the budget spent by Rapier on rolling drag.
      const mu = Math.min(rubber, c.friction()) - tyre.friction()
      if (!(mu > 0)) return
      world.contactPair(tyre,c,(m,flip) => {
        if (!m.numSolverContacts()) return
        const normal = new T.Vector3().copy(m.normal()).multiplyScalar(flip ? 1 : -1)
        if (normal.y < .5 || normal.dot(up) < .5) return // no wall or sidewall grip
        const axle = axis.clone().projectOnPlane(normal).normalize()
        // The solver can prune contacts. Pair each normal impulse with its
        // own tyre-local anchor, then transform the centre of pressure once.
        const point = new T.Vector3()
        let load = 0
        for (let k=0, n=m.numContacts(); k<n; k++) {
          const j = m.contactImpulse(k)
          if (!(j > 0)) continue
          point.addScaledVector(flip ? m.localContactPoint2(k) : m.localContactPoint1(k), j)
          load += j
        }
        if (!(load > 0)) return
        point.divideScalar(load).applyQuaternion(tyre.rotation()).add(tyre.translation())
        // Use the same lever arm as Rapier's f32 impulse, even far from (0,0,0).
        point.set(Math.fround(point.x),Math.fround(point.y),Math.fround(point.z))
        patches.push({ surface, point, normal, axle, limit: mu*load })
      })
    })
  }
  for (const patch of patches) grip(rt,h,patch)
}
