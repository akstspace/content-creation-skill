// Only send clip IDs to the director. The renderer owns the library and decoder.
const takes = new WeakMap()
const RELEASE = 1, DENT = 2, BREAK = 3
const fracture = {
  glass:'glass-shatter', ceramic:'plates-clatter', wood:'wood-break', stone:'stone-drop',
  metal:'metal-clang', plastic:'twig-snap', organic:'brush-crunch', cloth:'tape-rip', rubber:'lid-pop',
}
const priority = Object.keys(fracture)

// record() runs after damage. A dent count and a released mount persist through
// later collisions, so consume each change even if this contact is silenced.
function failure(body, marks) {
  if (body.broken) return BREAK
  if (!body.dents && !body.detached) return 0
  const previous = marks.get(body)
  const dents = body.dents ?? 0
  if (previous === dents) return 0
  marks.set(body,dents)
  if (dents) return DENT
  return body.damage === 1 && (body.spec.response === 'topple' || body.spec.releaseOnImpact) ? RELEASE : 0
}

function failureClip(level, material) {
  if (level === BREAK) return fracture[material]
  if (material === 'metal') return level === DENT ? 'hammer-hit' : 'bolt-snap'
  if (material === 'wood') return level === DENT ? 'hammer-hit' : 'wood-clacks'
  if (material === 'glass') return 'glass-tap'
  if (material === 'ceramic') return 'plates-clatter'
  if (material === 'organic') return 'brush-crunch'
  if (material === 'cloth' || material === 'rubber') return 'snow-thud'
  if (material === 'plastic') return 'lid-pop'
  return 'stone-drop'
}

function contactClip({a,b,partA,partB,materialA,materialB,energy,speed,slip}) {
  // The wheel collider belongs to the chassis: forward travel also appears as
  // slip. Only score a hard tyre landing, never a metal scrape while rolling.
  if (a.wheels?.includes(partA) || b.wheels?.includes(partB)) return speed >= 1.6 ? 'box-thump' : null
  const has = material => materialA === material || materialB === material
  if (has('cloth')) return 'snow-thud'
  if (has('organic')) return 'brush-crunch'
  if (has('rubber')) return 'ball-bounce'
  if (has('glass')) return 'glass-tap'
  const scraping = slip >= 3 && slip > 2*speed
  if (has('ceramic')) return scraping && has('metal') ? 'cutlery-scrape' : 'cup-set'
  if (has('plastic')) return energy < 10 ? 'lid-pop' : 'box-thump'
  if (has('wood')) return has('metal') ? 'hammer-hit' : 'box-thump'
  if (has('metal')) return scraping ? 'blade-scrape' : energy < 30 ? 'metal-clink' : 'metal-clang'
  return energy < 20 ? 'step-gravel' : 'stone-drop'
}

const muted = h => h.living || h.held || h.target?.held || h.spec.sensor

// Latch even contacts suppressed by the mix budget. Otherwise a resting
// pile could sound one new pair each time a slot becomes available.
function held(pairs,left,right,time,level) {
  let contacts = pairs.get(left)
  const prev = contacts?.get(right) ?? pairs.get(right)?.get(left)
  if (prev) {
    const ongoing = time-prev.time < .12
    prev.time = time
    if (ongoing && level <= prev.level) return true
    prev.level = level // a glancing blow can still lead to a break
  } else {
    if (!contacts) pairs.set(left,contacts = new WeakMap())
    contacts.set(right,{time,level})
  }
  return false
}

/** Record at most one local one-shot at the solver time. Returns true if queued. */
export function impactSfx(sim, event) {
  const {stage,sfx} = sim
  if (!Number.isFinite(sfx) || sfx <= 0 || sfx > 1 || typeof stage?.sfx !== 'function' || stage.live === false) return false
  const {a,b,time,energy,speed} = event
  if (event.sensor || event.held || !Number.isFinite(time) || time < 0 || !Number.isFinite(energy) || energy <= 0) return false
  let take = takes.get(sim)
  if (!take) takes.set(sim,take = {count:0, recent:[], marks:new WeakMap(), pairs:new WeakMap()})
  if (take.count >= 256 || stage.actionSounds?.size >= 4096) return false
  const fa = failure(a,take.marks), fb = failure(b,take.marks), level = Math.max(fa,fb)
  if (muted(a) || muted(b)) return false
  const chip = !level && (a.fragmentOf || b.fragmentOf)
  // Ignore settling and shard-on-shard chatter. A visible failure can be
  // audible below the ordinary 0.5 J / 0.6 m/s onset thresholds.
  if (!level && (energy < .5 || speed < .6 || (a.fragmentOf && b.fragmentOf))) return false

  // Prefer the actual failure over a tap, regardless of collider ordering.
  // For simultaneous failures give the most distinctive material priority.
  let name
  if (level) {
    const x = a.spec.material, y = b.spec.material
    const first = fa > fb || (fa === fb && priority.indexOf(x) <= priority.indexOf(y))
    name = failureClip(level,first ? x : y)
  } else name = contactClip(event)
  if (!name) return false

  // All shards of a prop share a contact history.
  const left = a.fragmentOf ?? a, right = b.fragmentOf ?? b
  if (held(take.pairs,left,right,time,level)) return false
  const {recent} = take
  while (recent.length && time-recent[0].time >= 1) recent.shift()
  let burst = 0
  for (const c of recent) {
    const age = time-c.time
    if (chip && age < .3 && (chip === c.left || chip === c.right)) return false
    if (age < .12 && name === c.name) return false
    if (age < .08) burst++
  }
  // Reserve space for breakage when several objects land together.
  if (burst >= (level ? 3 : 2) || recent.length >= (level ? 8 : 6)) return false
  const gain = sfx * Math.min(1, (level ? .32 : .12) + .21*Math.log10(1+energy)) * (chip ? .35 : 1)
  if (stage.sfx(name,{at:time,gain,key:`physics:${time}:${name}`}) === false) return false
  recent.push({left,right,name,time})
  take.count++
  return true
}
