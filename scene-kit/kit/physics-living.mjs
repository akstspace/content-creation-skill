// Contact follows the pose in model space. The director owns the clocks, feet,
// action weights and world pivot; sampling them must never advance a performance.
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
const mix = (a,b,t) => a + (b-a)*t
const mid = (a,b) => a.map((v,i) => (v+b[i])/2)
const identity = [0,0,0,1]

// End points are the centres of the round caps, in metres. A folded limb can
// become very short. Keep the same shape type, index, radius and mass throughout.
function span(p, a, b) {
  const center = mid(a,b)
  if (p.type === 'ball') return { ...p, center }
  const x = b[0]-a[0], y = b[1]-a[1], z = b[2]-a[2], d = Math.hypot(x,y,z)
  // Quaternion taking +Y to the segment. Opposite directions describe the
  // same capsule, including the case where an end folds directly downwards.
  const sign = y < 0 ? -1 : 1, w = d + Math.abs(y), n = Math.hypot(x,z,w)
  const rotation = n ? [sign*z/n, 0, -sign*x/n, w/n] : identity
  return { ...p, center, height:Math.max(p.radius*.001,d), rotation }
}

function person(h, parts, scale) {
  const a = h.target, act = a.act ?? {}, resolved = a.p?.act, seat = a.seat
  const sit = seat ? 1-clamp(seat.rise ?? 1-(act.sit ?? 1)) : clamp(act.sit ?? resolved?.sit ?? 0)
  const ride = act.ride ?? a.ride ?? resolved?.ride
  const stoop = act.stoop ?? resolved?.stoop ?? 0
  const steps = a.p?.steps, speed = (a.p?.speed ?? a.v ?? 0)/scale
  const go = ride || seat ? 0 : (steps?.going ?? 0)*clamp(speed/.9)*(1-sit)
  if (!sit && !ride && !stoop && !go) return parts

  // people/pose.ts: the seat and CITY saddle are in world metres, while the
  // hip offset, trunk and gait are measured on the unscaled cast member.
  const [p] = parts, height = p.height + 2*p.radius, base = p.center[1]-height/2
  const rig = globalThis.gt?.crowd?.cast?.[a.cast]?.rig
  const hip = rig?.pelvis ? rig.pelvis[1]*scale : .52*height
  const trunk = rig?.head && rig.spine ? (rig.head[1]-rig.spine[1])*scale : .26*height
  const chair = act.seat ?? (seat?.q ? seat.q[3]*(seat.thing?.scale ?? 1) : resolved?.seat ?? .46)
  const low = base + (ride ? .89 : sit*chair)
  const phase = (steps?.phase ?? 0)*2*Math.PI, k = clamp((speed-1.7)/.7)
  const run = k*k*(3-2*k), support = .5+.5*Math.cos(2*phase-.18)
  const dip = (.004+.034*support+.045*run)*go*scale
  const pelvis = low + (ride ? .075*scale : mix(hip,.085*scale,sit)) - dip
  const z = ride ? .37-.02*scale : (.02*sit-.02*run*go)*scale
  const lean = clamp(stoop + (ride ? .4 : -.04*sit+.1*run*go), -1.2, 1.4)
  const sway = .02*(act.sway ?? resolved?.sway ?? 1)*Math.sin(phase-.3)*(1-.6*run)*go*scale
  // One capsule follows the seated torso, leaving the space below the chair
  // clear. During a rise the director already moves the pivot over the feet.
  const top = pelvis + height-hip - trunk*(1-Math.cos(lean))
  return [span(p, [sway,low+p.radius,z], [sway,top-p.radius,z-trunk*Math.sin(lean)])]
}

// Model.step has already sampled the mixer or animalRig, but matrixWorld may
// still contain the last drawn frame. Read local transforms through the glTF
// centring/turn/height group, stopping before the director's heading and scale.
function joint(bone, root, scale, displacement = false) {
  const p = bone.position.clone()
  for (let o = bone.parent; o && o !== root; o = o.parent) {
    p.multiply(o.scale).applyQuaternion(o.quaternion)
    if (!displacement) p.add(o.position)
  }
  return p.multiplyScalar(scale).toArray()
}

function skinned(h, parts, scale) {
  const t = h.target, root = t.group, rigged = !!t.quadruped
  const names = rigged ? ['body','head','foot2','foot3','foot0','foot1']
    : ['Back','Neck1','Head','IKFrontLegL','IKFrontLegR','IKBackLegL','IKBackLegR']
  const bones = h.livingBones ??= names.map(name => root?.getObjectByName?.(name))
  if (!bones.every(b => b?.isBone)) return parts
  const [body,head,front,hind] = parts
  const points = bones.map((b,i) => joint(b,root,scale,rigged && !i))
  let [rear,shoulder,tip] = points
  if (rigged) {
    // animal-rig.mjs has a body displacement and a rotating neck pivot,
    // with +Y towards the muzzle and -Z up in the original Cylinder mesh.
    const [x,y,z] = rear, { rotation } = bones[1]
    const end = [head.center[0]+x,head.center[1]+head.height/2+y,head.center[2]+z]
    tip = turn(end,shoulder,-rotation.x,0,-rotation.z)
    rear = [x,body.center[1]+y,hind.center[2]+z]
    shoulder = [x,body.center[1]+y,front.center[2]+z]
  }
  // Keep the paired supports stable when a single foot lifts, and let them
  // leave the floor when both feet do (e.g. Gallop_Jump).
  function legs(part, hip, i) {
    const a = points[i], b = points[i+1], foot = mid(a,b)
    foot[1] = Math.max(part.radius, Math.min(a[1],b[1]) + (rigged ? part.radius : 0))
    return span(part,foot,hip)
  }
  return [span(body,shoulder,rear),span(head,shoulder,tip),
    legs(front,shoulder,points.length-4),legs(hind,rear,points.length-2)]
}

// Same local rotation order as meshes/animals/moves.ts (YXZ).
function turn([x,y,z], [i,j,k], pitch, bank = 0, yaw = 0) {
  const u = (x-i)*Math.cos(bank)-(y-j)*Math.sin(bank)
  const v = (x-i)*Math.sin(bank)+(y-j)*Math.cos(bank)
  const w = v*Math.sin(pitch)+(z-k)*Math.cos(pitch)
  return [i+u*Math.cos(yaw)+w*Math.sin(yaw),j+v*Math.cos(pitch)-(z-k)*Math.sin(pitch),k+w*Math.cos(yaw)-u*Math.sin(yaw)]
}

// Back height, hip height, rear and front leg Z, head centre Y/Z from beasts.ts.
// Catalogue heights include tall ears, horns and even the squirrel's tail.
const beasts = {
  cat: [.24,.18,.127,-.105,.244,-.194],
  goat: [.64,.55,.3,-.27,.735,-.56],
  squirrel: [.1,.06,.062,-.055,.0975,-.103],
}
const flyers = new Set(['pigeon','crow','sparrow','parakeet','gull'])
// Swimmer origins in birds.ts are on the waterline. These are the submerged
// depths of the bellies, already included in the catalogue's total height.
const draft = { swan:.1, duck:.035, cormorant:.088, pelican:.06 }

function procedural(h, parts, scale) {
  const t = h.target, id = t.id ?? h.entry.id, a = t.beast?.act ?? {}
  const [body,head,front,hind] = parts, bird = !hind, wet = draft[id] ?? 0
  // Set.step calls fauna.update *after* simulation.advance. Predict its one
  // easing step from the last rendered weights without writing back to them.
  const fps = t.set?.fps
  function eased(value, goal, rate) {
    if (value == null) return Number(goal)
    return fps > 0 && t.do ? mix(Number(goal),clamp(value),Math.exp(-rate/fps)) : clamp(value)
  }
  const sit = bird ? 0 : eased(a.sit,t.do === 'sit',2.2)
  const down = bird ? 0 : eased(a.tuck,t.do === 'lie',1.6)
  const fly = t.do === 'fly'
  const open = flyers.has(id) ? eased(a.open,fly,fly ? 16 : 11) : 0
  const tuck = open*(fly ? 1 : t.do && a.tuck > .9 ? 0 : a.tuck ?? 0)
  const cat = id === 'cat', rig = beasts[id]?.map(n => n*scale)
  const ground = (h.entry.base ?? 0)*scale, water = wet*scale
  const y = body.center[1]-ground-water, d = (body.height ?? 0)/2
  const [high,hip,rear,chest,headY,headZ] = rig ?? [y*1.35,y,body.center[2]+d,body.center[2]-d,
    head.center[1]+(head.height ?? 0)/2-ground-water,head.center[2]]
  const lean = (a.pitch ?? 0) + sit*(cat ? .51 : .62)
  const bank = (a.bank ?? 0) + down*.12
  const drop = (a.sink ?? 0)*scale + down*high*(cat ? .425 : .56) + sit*hip*.62
  const pivot = wet ? [0,0,0] : [0,hip,bird ? body.center[2] : rear]
  function trunk(p,r) {
    const q = turn(p,pivot,lean,bank)
    q[1] = ground+Math.max(r-water,q[1]-drop)
    return q
  }
  const fore = trunk([0,hip,chest],body.radius), back = trunk([0,hip,rear],body.radius)
  const root = [0,hip,chest], neck = trunk(root,head.radius)
  const bend = (a.neck ?? .75*open)*(bird ? .75 : 1) + .25*(a.head ?? 0)
  const looking = turn([0,headY,headZ],root,lean*(bird ? 1 : .55)-bend,bank,-.55*(a.side ?? 0))
  const tip = looking.map((v,i) => v+neck[i]-root[i])
  tip[1] = Math.max(ground+head.radius-water,tip[1])
  const result = [span(body,fore,back),span(head,neck,tip)]
  if (bird) {
    // Only the five extended-wing rigs trail their feet in flight. Herons
    // and chickens keep their feet down. The third swimmer part is a belly.
    const sole = [0,front.radius-water,0], top = [0,y-(wet ? 0 : front.radius),0]
    const foot = wet ? trunk(sole,front.radius) : [0,ground+mix(sole[1],y*.7,tuck),tuck*y*.8]
    result.push(span(front,foot,trunk(top,front.radius)))
  } else {
    const foreZ = chest + high*(sit*.2-down*(high < scale ? .36 : .08))
    const rearZ = rear - high*(cat ? .31*Math.min(1,sit+down) : .42*sit+.36*down)
    result.push(span(front,[0,ground+front.radius,foreZ],fore),span(hind,[0,ground+hind.radius,rearZ],back))
  }
  return result
}

/** Sample once before attaching the colliders, then always from the same
 * scaled rest dimensions. A pose is never applied on top of the last one. */
export function livingShapes(h, parts) {
  if (h.options?.shapes) return parts
  const t = h.target, scale = h.scale ?? (t.actor ? t.tall : t.scale) ?? 1
  const rest = h.livingRest ??= parts
  let next = rest
  if (t.actor && rest.length === 1) next = person(h,rest,scale)
  else if (h.entry.kind === 'animal') {
    if (t.mixer || t.quadruped) next = skinned(h,rest,scale)
    else if (t.beast || t.do) next = procedural(h,rest,scale)
  }
  // Invalid animation channels must never reach Rapier, even on frame zero.
  if (!next.every(p => p.center.every(Number.isFinite) && (p.rotation ?? identity).every(Number.isFinite)
      && (p.type === 'ball' || (Number.isFinite(p.height) && p.height > 0)))) return h.parts ?? rest
  return next
}

const different = (a,b) => a.some((x,i) => Math.abs(x-b[i]) > 1e-7)

/** Update in place to preserve sensors, groups, material, owner and joints.
 * Return true to route immediate ray queries around the stale broad phase. */
export function updateLiving({ R,T },h) {
  // The runtime applies visibility just after this hook. A pending shape
  // change on the frame we hide would recompute the mass with all colliders
  // disabled. Sample fresh on reveal instead, including same-tick reveals.
  if (h.target.show === false) return false
  const next = livingShapes(h,h.parts)
  if (next === h.parts) return false
  let changed = false
  for (const [i,p] of next.entries()) {
    const old = h.parts[i], c = h.colliders[i]
    if (p.type === 'capsule' && Math.abs(old.height-p.height) > 1e-7) {
      c.setShape(new R.Capsule(p.height/2,p.radius))
      changed = true
    }
    // WrtParent updates are consumed at the next world.step. Keep the world
    // transforms current as well for rays before a full tick has elapsed.
    if (different(p.center,old.center)) {
      const local = new T.Vector3(...p.center)
      c.setTranslation(local.clone().applyQuaternion(h.rb.rotation()).add(h.rb.translation()))
      c.setTranslationWrtParent(local)
      changed = true
    }
    if (different(p.rotation ?? identity,old.rotation ?? identity)) {
      const local = new T.Quaternion(...(p.rotation ?? identity))
      c.setRotation(new T.Quaternion().copy(h.rb.rotation()).multiply(local))
      c.setRotationWrtParent(local)
      changed = true
    }
  }
  if (changed) {
    h.parts = next
    // On reveal Rapier will include the re-enabled colliders at world.step.
    if (h.rb.isEnabled()) h.rb.recomputeMassPropertiesFromColliders()
  }
  return changed
}
