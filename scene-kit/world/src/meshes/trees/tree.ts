import * as THREE from 'three'
import { bakeTree } from './bake'
import { UP, V, clamp, colonise, dress, frame, lerp, lonely, shade, smooth, type Bud, type Spec } from './grow'
import { Leafage } from './leafage'
import { cell, paint, rng, small, type Cell } from './pictures'
import { KINDS, SPECS, type Kind } from './species'
import { BUILT } from './special'
import { wood } from './wood'

export interface Tree { lods: THREE.BufferGeometry[]; swap: number[]; height: number }

/** Share of the sprays that is left on the low level; those are larger, so that as much is covered. */
const FEW = 0.34
/** Find a point with foliage behind it. An offset in empty space would leave
 * a single leaf detached from the twig when the camera moves past. */
function attachment(c: Cell, mirror: boolean, random: () => number) {
  const l = Math.max(0, Math.log2(small.size) - 8), n = small.size >> l, data = small.levels[l]
  for (let i = 0; i < 8; i++) {
    const x = .1 + random() * .8, y = .2 + random() * .72, u = mirror ? 1 - x : x
    const col = Math.floor(n * lerp(c.x0, c.x1, c.turned ? y : u))
    const row = Math.floor(n * lerp(c.y0, c.y1, c.turned ? u : 1 - y))
    if (data[((c.layer * n + row) * n + col) * 4 + 3] > 160) return { x, y }
  }
}
/** One card per spray. Close by it is bowed, and single leaves stand out from it. */
function sprays(g: Leafage, buds: Bud[], s: Spec, seed: number, level: number) {
  const r = rng(seed + 31), singleLeaf = rng(seed + 32), [ids, len] = s.single ?? [[], 0], single = ids.map((i) => cell(`leaf-${i}`))
  const close = level === 0, skip = level === 2
  let owed = 0
  for (const b of buds) {
    const l = s.leaves[b.leaf], c = cell(l.id), size = l.size * b.size * (skip ? 0.96 / Math.sqrt(FEW) : 1)
    if (skip) { if ((owed += FEW) < 1) continue; owed-- }
    // Keep the common sprays identical when detail levels change.
    // Leaves turn their faces up and out to the light.
    const face = b.flat ?? V(r() - 0.5, r() * 0.6 - 0.1, r() - 0.5).multiplyScalar(1.5).addScaledVector(b.out, 0.8)
    const n = b.out.clone().add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.55)).normalize(), side = frame(b.dir, face, (r() - 0.5) * 0.6), color = paint(c, l.color, r, b.ao)
    const fold = (r() - 0.5) * 0.16, mirror = r() < 0.5, bow = 0.05 + 0.1 * r()
    const first = g.card({ cell: c, at: b.p, up: b.dir, side, size: size * (l.tall ?? 1), wide: l.tall && 1 / l.tall, n, color, ao: b.ao, fold, mirror, phase: b.phase, branch: b.branch, flutter: 0.012, sink: skip ? 0.24 : 0.07 }, close ? bow : 0)
    const luck = r()
    if (!close || !single.length || b.leaf) continue
    // More of them where people come near
    const count = Math.floor(lerp(2.6, 0.7, smooth(b.p.y, 2.5, 9)) + luck)
    for (let i = 0; i < count; i++) {
      const r = singleLeaf, a = attachment(c, mirror, r)
      if (!a) continue
      const leaf = single[Math.floor(r() * single.length)], at = g.onSpray(first, a.x, a.y), q = a.x - .5
      const up = b.dir.clone().multiplyScalar(0.7).addScaledVector(side, Math.sign(q) * (0.4 + 0.7 * r())).add(V(r() - 0.5, -0.35 - 0.5 * (s.hang ?? 0.15) - 0.3 * r(), r() - 0.5)).normalize()
      const tone = paint(leaf, l.color, r, b.ao, 1.04 + 0.2 * r()), L = len * (0.6 + 0.65 * r())
      g.leaf(leaf, at, up, frame(up, V(r() - 0.5, 0.8, r() - 0.5).addScaledVector(b.out, 0.8), (r() - 0.5) * 0.9), L, n, tone, b.ao, 0.1 + 0.35 * r(), 0.1 + 0.5 * r(), b.phase, b.branch, Math.min(.014, L * .15), .012 * a.y)
    }
  }
}

/** The whole tree on one card that turns to the viewer, and a few flat ones that only throw shade when the sun is high. */
export function farther(kind: string, from: THREE.BufferGeometry, height: number, shade: string, lean: (y: number) => number, gain = 1): THREE.BufferGeometry {
  const pos = from.getAttribute('position').array as Float32Array
  let R = 0, foot = 0, tall = 0, low = height
  for (let i = 0; i < pos.length; i += 3) { const q = Math.hypot(pos[i], pos[i + 2]); if (q > R) R = q; if (pos[i + 1] < foot) foot = pos[i + 1]; if (pos[i + 1] > tall) tall = pos[i + 1]; if (q > R * 0.5 && pos[i + 1] < low) low = pos[i + 1] }
  R *= 1.02; foot = Math.max(-0.1, foot); tall = tall * 1.01 - foot
  return bakeTree(kind, from, R * 2, tall, foot, (slot) => {
    const g = new Leafage(lean), n = V(0, 0.6, 0.8), c = new THREE.Color(gain, gain, gain), id = [0, 1, 2, 3].map((i) => { const x = i === 1 || i === 2 ? 1 : 0, y = i > 1 ? 1 : 0; return g.vert(V((x * 2 - 1) * R, foot + y * tall, 0), n, c, 1, x, 1 - y, 256 + slot) })
    g.tri(id[0], id[1], id[2], id[0], id[2], id[3])
    if (shade) for (let q = 0; q < 6; q++) { const a = q * 1.047, k = cell(shade), up = V(Math.cos(a), 0, Math.sin(a)); g.card({ cell: { ...k, layer: k.layer + 0.25 }, at: V(0, low, 0).addScaledVector(up, R * 0.12), up, side: V(-up.z, 0, up.x), size: R * 0.95, n: UP, color: c, ao: 1, phase: 0, branch: 0, flutter: 0 }) }
    return g.done()
  })
}

/** Swap distances. Small trees fill less of the view, so they can change a little earlier. */
export const swaps = (h: number) => { const k = clamp(0.7 + h / 40, 0.75, 1.15); return [12 * k, 34 * k, 82 * k] }

export const timing: Record<string, number> = {}
const clock = (name: string, t: number) => { const now = performance.now(); timing[name] = (timing[name] ?? 0) + now - t; return now }
function assemble(id: Kind, kind: string, s: Spec, variant: number): Tree {
  const seed = s.seeds[variant] + KINDS.indexOf(id) * 131
  let t = performance.now()
  const parts = s.build ? s.build(s, seed) : dress(colonise(s, seed), s, seed)
  t = clock('grow', t)
  parts.buds = lonely(parts.buds)
  shade(parts.buds, s)
  if (s.crest) {
    const [leaf, share] = s.crest, r = rng(seed + 5)
    for (const b of parts.buds.slice()) if (b.ao > 0.62 && b.out.y > -0.1 && r() < share) parts.buds.push({ ...b, p: b.p.clone().addScaledVector(b.dir, s.leaves[b.leaf].size * 0.5), dir: V((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3).normalize(), leaf, size: 0.8 + 0.4 * r(), flat: V(r() - 0.5, 0, r() - 0.5) })
  }
  t = clock('shade', t)
  const lean = (y: number) => 0.1 * Math.max(0, y / s.height) ** 1.8 * (s.height / 12)
  const lods = [0, 1, 2].map((level) => {
    const g = new Leafage(lean)
    wood(g, parts.limbs, s, level, seed)
    sprays(g, parts.buds, s, seed, level)
    const q = g.done()
    t = clock(`level ${level}`, t)
    return q
  })
  lods.push(farther(kind, lods[1], s.height, s.leaves[0].id, lean))
  clock('far', t)
  return { lods, swap: swaps(s.height), height: s.height }
}
/** How many shapes a species has. Cherry 2 is in blossom. */
export const VARIANTS = Object.fromEntries(KINDS.map((id) => [id, SPECS[id].seeds.length])) as Record<Kind, number>

const built = new Map<string, Tree>()
/** Built on first use (some 30 to 100 ms), then kept. */
export function tree(id: Kind, variant = 0): Tree {
  const v = ((variant % VARIANTS[id]) + VARIANTS[id]) % VARIANTS[id], key = `${id}/${v}`
  let t = built.get(key)
  if (!t) {
    const own = SPECS[id].forms?.[v], other = own && Object.keys(own).length > 0, s = other ? { ...SPECS[id], ...own } : SPECS[id], by = BUILT[id]
    if (by) {
      const lean = (y: number) => 0.2 * Math.max(0, y / s.height) ** 1.8, lods = by(s, s.seeds[v], lean)
      t = { lods: [...lods, farther(id, lods[1], s.height, '', lean)], swap: swaps(s.height), height: s.height }
    } else t = assemble(id, other ? `${id}/${v}` : id, s, v)
    built.set(key, t)
  }
  return t
}
/** The first shape of every species, each built when it is first read. */
export const TREES_BUILT = Object.defineProperties({}, Object.fromEntries(KINDS.map((id) => [id, { enumerable: true, get: () => tree(id) }]))) as Record<Kind, Tree>

/** A natural difference in colour between trees of one kind, for InstancedMesh.setColorAt. Multiplies, so it stays near white. */
export function treeTint(random: number, out = new THREE.Color()) {
  const a = Math.sin(random * 91.7) * 0.5 + 0.5, b = Math.sin(random * 47.3 + 2) * 0.5 + 0.5
  return out.setRGB(0.88 + 0.2 * a, 0.9 + 0.16 * b, 0.86 + 0.16 * (1 - a))
}
