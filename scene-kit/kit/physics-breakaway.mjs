// A pane that fails should transfer momentum as a finite mass. If we solve
// the tick against an immovable wall first, even a thin window stops a car.
import { assess, fragmentBudget } from './physics-damage.mjs'
import { impacts } from './physics-contact.mjs'

export function breakaway(h) {
  const s = h.spec
  return h.mode === 'fixed' && !s.sensor && (s.response === 'fracture' || s.response === 'topple' || s.releaseOnImpact)
}

function close(rt) {
  const {dt, T} = rt
  for (const a of rt.moving) {
    if (a.mode !== 'dynamic' || a.spec.sensor || !a.rb.isEnabled() || a.rb.isSleeping()) continue
    const speed = Math.hypot(a.v.x,a.v.y,a.v.z) + a.reach*Math.hypot(a.w.x,a.w.y,a.w.z)
    if (speed < .25) continue
    const travel = speed*dt + .004
    for (const b of rt.anchors) {
      if (!b.rb.isEnabled() || !((a.spec.group??1) & (b.spec.mask??65535)) || !((b.spec.group??1) & (a.spec.mask??65535))) continue
      if (.5*a.spec.mass*speed**2 < .12*b.spec.threshold) continue
      if (b.anchor.distanceToSquared(a.com) > (a.reach + b.reach + travel)**2) continue
      for (const i of a.colliders) for (const j of b.colliders) {
        const c = i.contactCollider(j,travel)
        if (!c) continue
        const normal = new T.Vector3().copy(c.normal1)
        if (normal.dot(a.rb.velocityAtPoint(c.point1)) >= .25) return true
      }
    }
  }
  return false
}

// Test potential contacts in isolation. Sweeps alone would break a pane behind
// another wall or across a disabled joint. The live world keeps its original
// references, solver warm starts, joint impulses and user event queue.
export function unfasten(rt) {
  if (!rt.anchors.size || !close(rt)) return
  const probe = rt.R.World.restoreSnapshot(rt.world.takeSnapshot())
  const queue = new rt.R.EventQueue(true)
  let candidates
  try {
    probe.step(queue)
    candidates = impacts(rt,probe,queue)
  } finally { queue.free(); probe.free() }
  let capacity = rt.sim.maxDebris - rt.debris.size
  const predicted = new Map()
  for (const event of candidates) {
    const {a,b} = event
    const h = rt.anchors.has(a) ? a : rt.anchors.has(b) ? b : null
    if (!h) continue
    const source = h===a ? b : a
    if (source.mode !== 'dynamic' || predicted.has(source)) continue
    const hit = assess(h,event)
    if (hit?.damage !== 1) continue
    if (h.spec.response === 'fracture') {
      const count = fragmentBudget(h,capacity)
      if (!count) continue
      capacity -= count
    }
    rt.release(h)
    h.v = h.rb.linvel(); h.w = h.rb.angvel(); h.com = h.rb.worldCom()
    // Snapping a mount is inelastic, even when the loose prop rebounds
    // elastically afterwards. A manifold with multiple contact points can
    // otherwise give each corner the full pre-release restitution velocity.
    for (const c of h.colliders) {
      c.setRestitution(0)
      c.setRestitutionCombineRule(rt.R.CoefficientCombineRule.Min)
    }
    predicted.set(h,{source,hit})
  }
  return predicted
}

export function restoreBounce(rt,predicted) {
  if (!predicted) return
  for (const h of predicted.keys()) for (const [i,c] of h.colliders.entries()) {
    c.setRestitution(h.surfaces[i].restitution)
    c.setRestitutionCombineRule(rt.R.CoefficientCombineRule.Average)
  }
}
