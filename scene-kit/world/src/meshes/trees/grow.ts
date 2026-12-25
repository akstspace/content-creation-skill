import * as THREE from 'three'
import { rng, type Bark } from './pictures'

export type V3 = THREE.Vector3
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const UP = V(0, 1, 0)
export const clamp = THREE.MathUtils.clamp, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp

export interface Leaves {
  /** Picture, share of the sprays, width in metres of a spray, average colour in sRGB */
  id: string; share: number; size: number; color: number
  /** Stretched upwards by this much */ tall?: number
}
export interface Spec {
  /** Height in metres at scale 1 */ height: number
  /** Trunk radius at breast height */ girth: number
  /** Picture of the bark, none for a smooth green skin */ bark: Bark | null; barkColor?: number
  leaves: Leaves[]
  /** Single leaves among the sprays close by: pictures and length in metres */ single?: [ids: string[], length: number]
  /** Sprays on the nearest level */ sprays: number
  /** Shape of the crown: height as a share of the tree, radius in metres */ crown: [number, number][]
  /** How far up the crown one main stem runs: 0 splits at once, 1 runs to the tip */ leader: number
  /** Pull on growing branches: up when positive */ rise?: number
  /** How much sprays hang down, 0..1 */ hang?: number
  /** Branches wander: 0 straight .. 1 gnarled */ gnarl?: number
  /** Lumps of the outline */ lumps?: number
  /** Sky between the masses of leaves, 0..0.6 */ sky?: number
  /** Height in metres between layers of leaves; none by default */ layers?: number
  /** Clipped: nothing sticks out */ clipped?: boolean
  /** Root flare; flutes on the trunk; cracks of the bark in millimetres; how much the trunk leans and bends */ flare?: number; flute?: number; crack?: number; bend?: number
  /** Roots that show */ roots?: number
  /** Distance between branches: larger is more open */ open?: number
  /** Radius of the thinnest twigs */ tip?: number
  /** The trunk has holes, this deep (share of the radius) */ hollow?: number
  /** The bark is another one towards the foot: its colour relative to the rest, and up to which height */ aged?: [number, number]
  /** Upright flowers on the outside: which of the leaves, and how many of the outer sprays carry one */ crest?: [number, number]
  /** Which seeds look good for the variants */ seeds: number[]
  /** Anything that is not grown from a crown shape */ build?: (s: Spec, seed: number) => Parts
  /** Changes for single variants, such as other flowers */ forms?: Partial<Spec>[]
}

/** A place where a spray of leaves grows. */
export interface Bud { p: V3; dir: V3; out: V3; size: number; leaf: number; ao: number; phase: number; branch: number; flat?: V3; /** Has company or a drawn twig, whatever else is around */ held?: boolean }
export interface Limb { pts: V3[]; r: number[]; phase: number; sway: number[]; /** Drawn up to this level, whatever its size */ keep?: number; /** Radius of the limb it comes out of */ from?: number; /** The trunk itself */ trunk?: boolean; /** Keep the points as they are */ exact?: boolean }
export interface Parts { limbs: Limb[]; buds: Bud[] }

interface Node { p: V3; from: number; dir: V3; kids: number[]; r: number; far: number }

export function radiusAt(crown: [number, number][], t: number) {
  if (t <= crown[0][0] || t >= crown[crown.length - 1][0]) return 0
  let i = 0
  while (t > crown[i + 1][0]) i++
  const [a, ra] = crown[i], [b, rb] = crown[i + 1], k = (t - a) / (b - a)
  return lerp(ra, rb, k * k * (3 - 2 * k) * 0.5 + k * 0.5)
}

/** Slow bumps round the crown, the same for every call with one seed. */
export const lumpy = (seed: number, amount: number) => (a: number, y: number) =>
  1 + amount * (0.7 * Math.sin(a + seed * 3.1 + y * 0.25) + 0.5 * Math.sin(a * 2 + seed + y * 0.7) + 0.35 * Math.sin(a * 3 - seed * 1.7 - y * 1.3) + 0.3 * Math.sin(a * 5 + seed * 2.3 + y * 2.1))

const cube = (x: number, y: number, z: number, k: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/** Smooth noise in space, 0..1 */
export function cloud(x: number, y: number, z: number, k: number) {
  const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - l)
  const e = (q: number) => lerp(lerp(cube(i, j, l + q, k), cube(i + 1, j, l + q, k), a), lerp(cube(i, j + 1, l + q, k), cube(i + 1, j + 1, l + q, k), a), b)
  return lerp(e(0), e(1), c)
}

/**
 * Space colonisation: the crown is filled with points that ask for light, every branch tip grows towards the ones
 * nearest to it, and points that have been reached disappear. This gives forks, bends and gaps the way real crowns have them.
 */
export function colonise(spec: Spec, seed: number): Node[] {
  const r = rng(seed), s: Spec = { ...spec, crown: spec.clipped ? spec.crown : spec.crown.map(([t, q], i) => [t, q * (i ? 0.86 + 0.28 * r() : 1)]) }, H = s.height, bump = lumpy(seed, s.lumps ?? 0.26), open = s.open ?? 0.8, low = s.crown[0][0] * H, gnarl = s.gnarl ?? 0.35, sky = s.sky ?? 0.42
  const goals: V3[] = [], wide = Math.max(...s.crown.map((c) => c[1])) * 1.3, mass = open * 2.3
  let volume = 0
  for (let i = 0; i < s.crown.length - 1; i++) volume += Math.PI * ((s.crown[i][1] + s.crown[i + 1][1]) / 2) ** 2 * (s.crown[i + 1][0] - s.crown[i][0]) * H
  const want = clamp(Math.round((volume / open ** 3) * 0.85 * (1 - sky * 0.5)), 150, 850)
  for (let i = 0; i < want * 80 && goals.length < want; i++) {
    const x = (r() * 2 - 1) * wide, z = (r() * 2 - 1) * wide, y = lerp(low, H * 0.99, r()), q = Math.hypot(x, z), R = radiusAt(s.crown, y / H) * bump(Math.atan2(z, x), y)
    if (q > R || r() > 0.25 + 0.75 * (q / R) ** 1.5) continue // more light, so more growth, near the outside
    // Leaves gather in masses, with sky between them.
    if (cloud(x / mass + 9, (y / mass) * 1.35, z / mass + 5, seed) < sky) continue
    if (s.layers && Math.abs(((y + 0.35 * Math.sin(Math.atan2(z, x) * 2 + seed)) / s.layers) % 1 - 0.5) < 0.2) continue
    goals.push(V(x, y, z))
  }
  const nodes: Node[] = [], step = open * 0.42
  const grow = (p: V3, from: number, dir: V3) => { nodes.push({ p, from, dir, kids: [], r: 0, far: 0 }); if (from >= 0) nodes[from].kids.push(nodes.length - 1); return nodes.length - 1 }
  // Trunk first, then a leader into the crown.
  const top = lerp(low * 1.03, H * 0.97, s.leader), a0 = r() * 6.283, bend = s.bend ?? 0.5, tilt = (0.02 + 0.06 * r()) * bend * 2, dir = V(Math.cos(a0) * tilt, 1, Math.sin(a0) * tilt).normalize(), w1 = r() * 6, w2 = r() * 6
  let at = grow(V(), -1, dir)
  while (nodes[at].p.y < top) {
    const y = nodes[at].p.y, d = dir.clone().addScaledVector(V(Math.sin(y * 0.8 + w1), 0, Math.cos(y * 0.65 + w2)), 0.17 * gnarl + 0.09 * bend)
    // A leader steers back over the root, so that tall trees stand straight.
    if (s.leader > 0.3) d.addScaledVector(V(-nodes[at].p.x, 0, -nodes[at].p.z), 0.14)
    at = grow(nodes[at].p.clone().addScaledVector(d.normalize(), step), at, d)
  }
  const trunk = nodes.length
  const near = new Int32Array(goals.length).fill(-1), dist = new Float32Array(goals.length).fill(1e9), gone = new Uint8Array(goals.length)
  const reach = Math.max(open * 4.2, wide * 0.9) ** 2, kill = (open * 0.85) ** 2
  let fresh = 0
  const rise = s.rise ?? 0.1, d = V(), pull = new Map<number, V3>()
  for (let turn = 0; turn < 160; turn++) {
    const end = nodes.length
    for (let g = 0; g < goals.length; g++) {
      if (gone[g]) continue
      const q = goals[g]
      let best = dist[g]
      for (let n = fresh; n < end; n++) {
        const p = nodes[n].p
        if (p.y < low * 0.72) continue
        const x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, e = x * x + y * y + z * z
        if (e < best) { best = e; near[g] = n }
      }
      dist[g] = best
      if (best < kill) gone[g] = 1
    }
    fresh = end
    pull.clear()
    for (let g = 0; g < goals.length; g++) {
      if (gone[g] || near[g] < 0 || dist[g] > reach) continue
      d.copy(goals[g]).sub(nodes[near[g]].p).normalize()
      const v = pull.get(near[g])
      if (v) v.add(d); else pull.set(near[g], d.clone())
    }
    for (const [n, v] of pull) {
      const b = nodes[n]
      if (b.kids.length > 3) continue
      // Limbs leave the trunk at a steep angle and bend outwards later.
      v.normalize().addScaledVector(b.dir, 0.55).addScaledVector(UP, n < trunk ? rise + 0.35 : rise).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(gnarl * 0.9)).normalize()
      const p = b.p.clone().addScaledVector(v, step)
      if (b.kids.some((k) => nodes[k].p.distanceToSquared(p) < (step * 0.45) ** 2)) continue
      grow(p, n, v)
    }
    if (nodes.length === end) break
  }
  twigs(nodes, s, r, low)
  return nodes
}

/** Side shoots all along the younger wood, in two generations, so that leaves sit everywhere and not only at the ends. */
function twigs(nodes: Node[], s: Spec, r: () => number, low: number) {
  const open = s.open ?? 0.8, droop = (s.hang ?? 0.15) * 0.5
  const last = (from: number, dir: V3, len: number, parts: number) => {
    for (let i = 0; i < parts; i++) {
      dir = dir.clone().add(V((r() - 0.5) * 0.35, (r() - 0.5) * 0.35 + 0.1 - droop, (r() - 0.5) * 0.35)).normalize()
      nodes.push({ p: nodes[from].p.clone().addScaledVector(dir, len / parts), from, dir, kids: [], r: 0, far: 0 })
      nodes[from].kids.push(nodes.length - 1); from = nodes.length - 1
    }
  }
  const depth = new Int32Array(nodes.length), tips: number[] = []
  for (let i = nodes.length - 1; i >= 0; i--) { for (const k of nodes[i].kids) depth[i] = Math.max(depth[i], depth[k] + 1); if (!nodes[i].kids.length) tips.push(i) }
  // Here and there a shoot runs far out of the crown.
  if (!s.clipped) for (const i of tips) if (r() < 0.16) last(i, nodes[i].dir.clone().addScaledVector(UP, 0.25 - droop * 1.4), open * (0.7 + 0.9 * r()), 3)
  for (let gen = 0; gen < 2; gen++) {
    const end = gen ? nodes.length : depth.length
    for (let i = gen ? depth.length : 0; i < end; i++) {
      const n = nodes[i]
      if (n.from < 0 || n.p.y < low * 0.95 || (gen === 0 && depth[i] > 9) || (gen && r() < 0.5)) continue
      const side = V().crossVectors(n.dir, Math.abs(n.dir.y) > 0.85 ? V(r() - 0.5, 0, r() - 0.5) : UP).normalize(), over = V().crossVectors(side, n.dir)
      for (const q of gen === 0 && depth[i] < 7 ? [1, -1] : [i % 2 ? 1 : -1]) {
        if (r() < 0.14) continue
        const open1 = 0.75 + 0.45 * r(), roll = (r() - 0.35) * 1.3
        const d = n.dir.clone().multiplyScalar(Math.cos(open1)).addScaledVector(side, q * Math.sin(open1) * Math.cos(roll)).addScaledVector(over, Math.sin(open1) * Math.sin(roll))
        last(i, d.normalize(), open * (gen ? 0.42 : 0.62 + 0.09 * Math.min(6, depth[i])) * (0.6 + 0.6 * r()), gen ? 1 : 2)
      }
    }
  }
}

/** Thickness from the tips down (a fork carries what its branches carry), then limbs, then sprays on the thin wood. */
export function dress(nodes: Node[], s: Spec, seed: number): Parts {
  const r = rng(seed + 9), TIP = s.tip ?? 0.006, gnarl = s.gnarl ?? 0.35
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]
    n.r = n.kids.length ? n.kids.reduce((a, k) => a + nodes[k].r ** 2.35, 0) ** (1 / 2.35) : TIP
    n.far = n.kids.length ? Math.max(...n.kids.map((k) => nodes[k].far)) + 1 : 0
  }
  const pow = Math.log(s.girth / TIP) / Math.log(nodes[0].r / TIP)
  for (const n of nodes) n.r = TIP * (n.r / TIP) ** pow
  // Thin wood sags a little under its leaves and never runs quite straight.
  const mid = V()
  for (let pass = 0; pass < 2; pass++) for (const n of nodes) if (n.from >= 0 && n.kids.length === 1) n.p.lerp(mid.copy(nodes[n.from].p).add(nodes[n.kids[0]].p).multiplyScalar(0.5), 0.45)
  const limbs: Limb[] = [], todo = [0]
  const soft = (n: Node) => 0.055 * clamp(1 - n.r / 0.05, 0, 1) ** 1.5
  while (todo.length) {
    const start = todo.pop()!, l: Limb = { pts: [], r: [], phase: r(), sway: [], trunk: start === 0 }
    let i = start
    const from = nodes[start].from
    if (from >= 0) {
      const f = nodes[from], w = Math.min(f.r * 0.85, nodes[start].r * 1.12)
      // It starts a little further down inside the other limb, so that it comes out in a curve.
      l.pts.push(f.p.clone().addScaledVector(f.dir, -Math.min(f.r * 0.9, 0.12)), f.p.clone().lerp(nodes[start].p, 0.35).addScaledVector(f.dir, f.r * 0.15)); l.r.push(w, w); l.sway.push(soft(f), soft(f)); l.from = f.r
    }
    for (;;) {
      const n = nodes[i]
      l.pts.push(n.p); l.r.push(n.r); l.sway.push(soft(n))
      if (!n.kids.length) break
      let best = n.kids[0]
      for (const k of n.kids) if (nodes[k].r > nodes[best].r) best = k
      for (const k of n.kids) if (k !== best) todo.push(k)
      i = best
    }
    l.r[l.r.length - 1] *= 0.5
    limbs.push(l)
  }
  const spots: { n: Node; w: number }[] = nodes.filter((n) => n.from >= 0 && n.far < (s.tip ? 1 : 4) && n.r < 0.03 && n.p.y > s.crown[0][0] * s.height * 0.8).map((n) => ({ n, w: n.far === 0 ? 3 : n.far < 2 ? 1.6 : 1 }))
  const total = spots.reduce((a, q) => a + q.w, 0), buds: Bud[] = []
  let owed = 0, k = 0
  const hang = s.hang ?? 0.15, pick = (v: number) => { let i = 0; while (i < s.leaves.length - 1 && (v -= s.leaves[i].share) > 0) i++; return i }
  for (const { n, w } of spots) {
    owed += (w / total) * s.sprays
    const a = nodes[n.from].p, side = V().crossVectors(n.dir, Math.abs(n.dir.y) > 0.9 ? V(1, 0, 0) : UP).normalize(), over = V().crossVectors(side, n.dir), phase = r()
    for (let j = 0; owed >= 1; owed--, j++, k++) {
      const tip = n.far === 0 && j === 0, turn = k * 2.39996 + r() * 0.7, open = tip ? 0.12 : 0.62 + 0.5 * r()
      const dir = n.dir.clone().multiplyScalar(Math.cos(open)).addScaledVector(side, Math.sin(open) * Math.cos(turn)).addScaledVector(over, Math.sin(open) * Math.sin(turn))
      dir.y -= hang * (0.6 + 0.8 * r()); dir.y += (1 - hang) * 0.12
      const p = a.clone().lerp(n.p, tip ? 1 : r())
      if (!tip) p.add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.06 + gnarl * 0.08))
      buds.push({ p, dir: dir.normalize(), out: V(), size: 0.72 + 0.5 * r(), leaf: pick(r()), ao: 1, phase, branch: soft(n) })
    }
  }
  return { limbs, buds }
}

/** Sprays without company would float: their twig is too thin to be drawn. */
export function lonely(buds: Bud[]) {
  const C = 0.71, key = (p: V3, x = 0, y = 0, z = 0) => ((Math.floor(p.x / C) + x + 512) * 1024 + Math.floor(p.y / C) + y + 8) * 1024 + Math.floor(p.z / C) + z + 512, grid = new Map<number, Bud[]>()
  for (const b of buds) { const k = key(b.p), l = grid.get(k); if (l) l.push(b); else grid.set(k, [b]) }
  return buds.filter((b) => {
    if (b.held) return true
    let n = 0
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const o of grid.get(key(b.p, x, y, z)) ?? []) if (o.p.distanceToSquared(b.p) < 0.5 && ++n > 3) return true
    return false
  })
}

/** How much sky each spray sees: walk a few rays through a coarse grid of leaf density. Also the outward direction. */
export function shade(buds: Bud[], s: Spec) {
  const N = 20, box = new THREE.Box3().setFromPoints(buds.map((b) => b.p)), size = box.getSize(V()), step = Math.max(size.x, size.y, size.z) / N, grid = new Float32Array(N ** 3), mid = box.getCenter(V())
  const at = (p: V3, dx = 0, dy = 0, dz = 0) => {
    const x = Math.floor((p.x + dx - box.min.x) / step), y = Math.floor((p.y + dy - box.min.y) / step), z = Math.floor((p.z + dz - box.min.z) / step)
    return x < 0 || y < 0 || z < 0 || x >= N || y >= N || z >= N ? -1 : x + N * (y + N * z)
  }
  for (const b of buds) { const c = at(b.p); if (c >= 0) grid[c] += (s.leaves[b.leaf].size * b.size) ** 2 * 0.3 }
  const rays = [V(0, 1, 0), V(0.75, 0.65, 0), V(-0.75, 0.65, 0), V(0, 0.65, 0.75), V(0, 0.65, -0.75), V(0.98, 0.1, 0), V(-0.98, 0.1, 0), V(0, 0.1, 0.98), V(0, 0.1, -0.98), V(0.5, -0.7, 0.5), V(-0.5, -0.7, -0.5)]
  const weight = [1.3, 1, 1, 1, 1, 0.7, 0.7, 0.7, 0.7, 0.3, 0.3], all = weight.reduce((a, b) => a + b)
  const own = V()
  for (const b of buds) {
    let sky = 0
    own.set(0, 0, 0)
    rays.forEach((d, i) => {
      let depth = 0
      for (let q = 0.9; q < 7; q++) { const c = at(b.p, d.x * q * step, d.y * q * step, d.z * q * step); if (c < 0) break; depth += grid[c] }
      const seen = Math.exp((-depth / step ** 2) * 0.62)
      sky += weight[i] * seen
      own.addScaledVector(d, seen)
    })
    b.ao = clamp(0.2 + 0.95 * (sky / all), 0.22, 1)
    // The open direction gives every bough its own round light; the whole crown keeps it together.
    b.out.copy(b.p).sub(mid); b.out.y = b.out.y * 0.9 + size.y * 0.06
    b.out.normalize().multiplyScalar(0.6).addScaledVector(own.normalize(), 0.75).normalize()
  }
}

const tmpA = V(), tmpB = V()
/** Turn a direction and a wish for where the face looks into a frame for a card. */
export function frame(up: V3, face: V3, roll: number) {
  const side = tmpA.crossVectors(up, face)
  if (side.lengthSq() < 1e-4) side.crossVectors(up, tmpB.set(0.3, 0.2, 0.9))
  side.normalize()
  return side.clone().applyAxisAngle(up, roll)
}

