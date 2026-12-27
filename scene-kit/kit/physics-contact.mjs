const minSpeed = .25
const finite = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)

function speedBound(h) {
  if (!h.v) return 0
  const spin = Math.hypot(h.w.x,h.w.y,h.w.z)
  return Math.hypot(h.v.x,h.v.y,h.v.z) + spin*(h.reach ?? 0)
}

// Pre-step velocity at the contact, including spin about the centre of mass.
function velocity(out,h,point) {
  if (!h.v) return out.set(0,0,0)
  out.subVectors(point,h.com)
  return out.crossVectors(h.w,out).add(h.v)
}

function measure(T,a,b,point,n,impulse) {
  const relative = velocity(new T.Vector3(),a,point).sub(velocity(new T.Vector3(),b,point))
  const closing = relative.dot(n)
  const slip = relative.addScaledVector(n,-closing).length()
  if (!Number.isFinite(closing) || !Number.isFinite(slip)) return
  return { point, n, speed:Math.max(0,closing), slip, impulse, partA:-1, partB:-1 }
}

function stronger(hit,old) {
  if (!old) return true
  return (hit.impulse*hit.speed - old.impulse*old.speed || hit.speed - old.speed ||
    old.partA - hit.partA || old.partB - hit.partB) > 0
}

// When Rapier prunes solver contacts the remaining solver indices no longer
// match contactImpulse(k). Transform the original shape-local anchors instead.
function anchors(T,m,c1,c2) {
  const q1 = c1.rotation(), q2 = c2.rotation(), p1 = c1.translation(), p2 = c2.translation()
  const point = new T.Vector3(), other = new T.Vector3()
  return k => {
    const u = m.localContactPoint1(k), v = m.localContactPoint2(k)
    if (!u || !v) return
    return point.copy(u).applyQuaternion(q1).add(p1).lerp(other.copy(v).applyQuaternion(q2).add(p2),.5)
  }
}

// Contact data only lives during Rapier's callback. Use the centre of
// pressure on a face; for an unsolved face weight by closing speed instead.
// A rotating face can have a stationary centre and a fast leading edge.
function face(T,contact,c1,c2,m,flip) {
  const {a,b,impulse:reported} = contact
  const n = new T.Vector3().copy(m.normal()).normalize()
  if (!finite(n) || !n.lengthSq()) return
  if (flip) n.negate()
  const solver = m.numSolverContacts(), geometric = m.numContacts(), count = geometric || solver
  const local = count !== solver && anchors(T,m,flip ? c2 : c1,flip ? c1 : c2)
  const pressure = new T.Vector3(), approach = new T.Vector3(), tmp = new T.Vector3()
  let total = 0, active = 0, weights = 0
  for (let k=0;k<count;k++) {
    const point = local ? local(k) : m.solverContactPoint(k)
    if (!finite(point)) continue
    // A valid but receding solver face rules out a second shape query at
    // the end of the tick, where the normal could already be different.
    if (solver) contact.manifold = true
    const load = reported && geometric ? m.contactImpulse(k) : 0
    const j = Number.isFinite(load) && load > 0 ? load : 0
    total += j
    const speed = n.dot(velocity(tmp,a,point)) - n.dot(velocity(tmp,b,point))
    if (!(speed >= minSpeed)) continue
    pressure.addScaledVector(point,j); active += j
    approach.addScaledVector(point,speed); weights += speed
  }
  if (!weights) return
  const point = active ? pressure.divideScalar(active) : approach.divideScalar(weights)
  // Use only the approaching points' share of the actual impulse. Force ×
  // tick duration can overstate it when CCD shortened the solve.
  return measure(T,a,b,point,n,total ? active : reported)
}

function fallback(T,a,b,c1,c2,dt,impulse) {
  // Sensors have no solver manifold. A CCD pair can already be separated
  // again, including a spinning tip whose centre hardly moved.
  const motion = dt*(speedBound(a)+speedBound(b)), distance = .01 + motion
  function read(contact) {
    if (!finite(contact?.point1) || !finite(contact.point2) || !finite(contact.normal1)) return
    const n = new T.Vector3().copy(contact.normal1).normalize()
    if (!n.lengthSq()) return
    return measure(T,a,b,new T.Vector3().lerpVectors(contact.point1,contact.point2,.5),n,impulse)
  }
  const hit = read(c1.contactCollider(c2,distance))
  if (hit?.speed > 0 || !motion) return hit
  // A thin trigger may have been crossed completely. Recover its entry side
  // from translation over this tick, retaining the actual collider rotations.
  const start = (h,c) => h.v ? new T.Vector3().subVectors(h.com,c.parent().worldCom()).add(c.translation()) : c.translation()
  const contact = c1.shape.contactShape(start(a,c1),c1.rotation(),c2.shape,start(b,c2),c2.rotation(),distance)
  const entry = read(contact)
  if (!entry?.speed) return hit ?? entry
  if (contact.distance > 0) {
    const t = Math.min(dt,contact.distance/entry.speed)
    const drift = velocity(new T.Vector3(),a,entry.point).add(velocity(new T.Vector3(),b,entry.point))
    entry.point.addScaledVector(drift,.5*t)
  }
  return measure(T,a,b,entry.point,entry.n,impulse)
}

// Breakaway mounts give way with their supported mass. Using infinite
// inertia for a brittle pane would assign it the car's entire kinetic
// energy, even if the script keeps the car moving through it.
function invMass(h) {
  const { response, releaseOnImpact, mass } = h.spec
  return h.mode !== 'fixed' || response === 'fracture' || response === 'topple' || releaseOnImpact ? 1/mass : 0
}

// Angular part of the inverse effective mass, scaled by the squared impulse.
// Use the step's world (possibly the breakaway snapshot) for all solver data.
function angular(h,rb,torque) {
  if (h.mode !== 'dynamic' || h.spec.lockRotation || !torque.lengthSq()) return 0
  const {x,y,z} = torque, I = rb.effectiveWorldInvInertia()
  return Math.max(0,x*(I.m11*x+I.m12*y+I.m13*z) + y*(I.m21*x+I.m22*y+I.m23*z) + z*(I.m31*x+I.m32*y+I.m33*z))
}

function addImpulse(T,pair,hit,c1,c2) {
  const {point,n,speed,impulse} = hit
  const {a,b} = pair
  if (!pair.net) {
    pair.rbA = c1.parent(); pair.rbB = c2.parent()
    pair.net = new T.Vector3(); pair.torqueA = new T.Vector3(); pair.torqueB = new T.Vector3()
    pair.moment = new T.Vector3()
  }
  const arm = new T.Vector3()
  // Sum each contact about the same world origin. Fixed and kinematic
  // members also transmit these moments to a breakable attachment.
  pair.moment.addScaledVector(arm.crossVectors(point,n),impulse)
  if (a.mode === 'dynamic') pair.torqueA.addScaledVector(arm.subVectors(point,a.com).cross(n),impulse)
  if (b.mode === 'dynamic') pair.torqueB.addScaledVector(arm.subVectors(point,b.com).cross(n),impulse)
  pair.net.addScaledVector(n,impulse)
  pair.impulse += impulse
  pair.work += impulse*speed
  const after = (h,rb) => n.dot(h.mode === 'kinematic' ? velocity(arm,h,point) : rb.velocityAtPoint(point))
  const leaving = after(b,pair.rbB) - after(a,pair.rbA)
  pair.lost += .5*impulse*(speed-leaving)
}

// Across ticks a second member can enter a sensor while the first is still
// inside. Check the intersection graph for an overlap without a start event.
// Cache the neighbours once per queried body and keep no state across steps.
function ongoing(world,owners,starts,cache,a,b) {
  if (a.colliders.length === 1 && b.colliders.length === 1) return false
  const [body,peer] = a.colliders.length <= b.colliders.length ? [a,b] : [b,a]
  let neighbours = cache.get(body)
  if (!neighbours) {
    neighbours = new Set()
    cache.set(body,neighbours)
    for (const {handle} of body.colliders) {
      const collider = world.getCollider(handle)
      world.intersectionPairsWith(collider,other => {
        const owner = owners.get(other.handle)
        if (!owner || neighbours.has(owner)) return
        const key = body.serial < owner.serial ? `${handle}:${other.handle}` : `${other.handle}:${handle}`
        if (!starts.has(key)) neighbours.add(owner)
      })
    }
  }
  return neighbours.has(peer)
}

function event(pair,time) {
  const {a,b,sensor,impulse,work,best} = pair
  const {partA,partB,speed,slip,point,n} = best
  const driven = a.mode === 'kinematic' || b.mode === 'kinematic'
  const inverse = invMass(a)+invMass(b)
  let energy = 0
  if (impulse) {
    // Scale all normal impulses together to the point of maximum compression.
    // For one central contact this caps ½ J v at ½ μ v². Combining impulses
    // and moments first lets symmetric hits cancel torque and share one budget.
    const response = inverse*pair.net.lengthSq() + angular(a,pair.rbA,pair.torqueA) + angular(b,pair.rbB,pair.torqueB)
    energy = .5*work*Math.min(1,work/response)
  } else if (!sensor && driven && a.mode !== 'dynamic' && b.mode !== 'dynamic') {
    // Only prescribed motion can fund a hit without a solver impulse. A CCD
    // entry preceding a dynamic solve must stay silent and leave mounts intact.
    energy = .5*speed*speed/inverse
  }
  // A solved rebound returns energy even against a scripted surface. Only a
  // wholly prescribed encounter lacks a solver from which to measure loss.
  const dissipated = impulse ? Math.min(energy,Math.max(0,pair.lost)) : energy
  if (!Number.isFinite(energy) || !Number.isFinite(dissipated)) return
  return { a,b,partA,partB,sensor,time,speed,slip,impulse,energy,dissipated,point:point.toArray(),normal:n.toArray(),
    netImpulse:pair.net?.toArray() ?? [0,0,0], moment:pair.moment?.toArray() ?? [0,0,0] }
}

// One query per reported collider pair; one event per body pair per tick.
// Keep the dominant patch for damage so the reported point cannot fall in
// the empty space between separate parts of an assembly.
export function impacts(rt, world = rt.world, queue = rt.queue) {
  const { owners, T, dt } = rt
  const contacts = new Map(), pairs = new Map(), indices = new Map(), overlaps = new Map()
  function collect(i,j,impulse) {
    let a = owners.get(i), b = owners.get(j)
    if (!a || !b || a === b) return
    // Loaded stacks can have many contact patches but no approaching points.
    if (!a.spec.sensor && !b.spec.sensor && speedBound(a)+speedBound(b) < minSpeed) return
    if (a.serial > b.serial) { [a,b] = [b,a]; [i,j] = [j,i] }
    const key = `${i}:${j}`, old = contacts.get(key)
    // CCD can report the same pair on several substeps. The queue supplies
    // force, without substep durations; never charge a full tick per report.
    if (!old) contacts.set(key,{i,j,a,b,impulse})
    else old.impulse = Math.max(old.impulse,impulse)
  }
  queue.drainCollisionEvents((i,j,started) => { if (started) collect(i,j,0) })
  queue.drainContactForceEvents(e => {
    const impulse = e.totalForceMagnitude()*dt
    if (impulse > 0 && Number.isFinite(impulse)) collect(e.collider1(),e.collider2(),impulse)
  })
  function part(h,handle) {
    // Snapshot collider wrappers differ from the live ones; handles agree.
    if (h.colliders.length === 1) return 0
    if (!indices.has(handle)) h.colliders.forEach((c,i) => indices.set(c.handle,i))
    return indices.get(handle) ?? -1
  }
  for (const contact of contacts.values()) {
    const {i,j,a,b,impulse} = contact
    const sensor = !!(a.spec.sensor || b.spec.sensor)
    if (sensor && ongoing(world,owners,contacts,overlaps,a,b)) continue
    const c1 = world.getCollider(i), c2 = world.getCollider(j)
    if (!c1 || !c2) continue
    let hit
    if (!sensor) world.contactPair(c1,c2,(m,flip) => {
      const patch = face(T,contact,c1,c2,m,flip)
      if (patch && stronger(patch,hit)) hit = patch
    })
    if (!contact.manifold && !hit) hit = fallback(T,a,b,c1,c2,dt,sensor ? 0 : impulse)
    if (!hit || (!sensor && hit.speed < minSpeed)) continue
    hit.partA = part(a,i); hit.partB = part(b,j)
    if (hit.partA < 0 || hit.partB < 0) continue
    const key = `${a.serial}:${b.serial}`
    let pair = pairs.get(key)
    if (!pair) {
      pair = {a,b,sensor,impulse:0,work:0,lost:0}
      pairs.set(key,pair)
    }
    if (stronger(hit,pair.best)) pair.best = hit
    if (hit.impulse) addImpulse(T,pair,hit,c1,c2)
  }
  const events = [], time = (rt.tick + (world === rt.world ? 0 : 1))*dt
  for (const pair of pairs.values()) {
    const hit = event(pair,time)
    if (hit) events.push(hit)
  }
  return events.sort((x,y)=>y.energy-x.energy || x.a.serial-y.a.serial || x.b.serial-y.b.serial)
}
