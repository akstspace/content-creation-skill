import * as THREE from 'three'
import { V, clamp, colonise, dress, lerp, lumpy, radiusAt, smooth, type Bud, type Limb, type Parts, type Spec, type V3 } from './grow'
import { Leafage } from './leafage'
import { cell, paint, rng, tintOf } from './pictures'

/* ------------------------------------------ skeletons of their own kind */

/** Spruce: whorls of boughs, long ones low down, each a flat fan of twigs with a hanging fringe. */
export function layered(s: Spec, seed: number): Parts {
  const r = rng(seed), H = s.height, limbs: Limb[] = [], buds: Bud[] = [], trunk: Limb = { pts: [], r: [], phase: 0, sway: [], trunk: true }
  for (let y = 0; y <= H * 0.985; y += 0.5) { trunk.pts.push(V(Math.sin(y * 0.4) * 0.04, y, Math.cos(y * 0.33) * 0.04)); trunk.r.push(lerp(s.girth, 0.012, (y / H) ** 0.9)); trunk.sway.push(0) }
  limbs.push(trunk)
  const boughs: { y: number; a: number; len: number }[] = []
  for (let y = H * 0.07, w = 0; y < H * 0.97; y += lerp(0.66, 0.34, y / H), w++) {
    const len = radiusAt([[0, 3], ...s.crown.slice(1)] as [number, number][], y / H), n = y < H * 0.75 ? 6 : 5
    for (let i = 0; i < n; i++) if (r() > 0.07) boughs.push({ y: y + (r() - 0.5) * 0.3, a: w * 1.1 + (i / n) * 6.283 + (r() - 0.5) * 0.4, len: len * (0.68 + 0.46 * r()) })
  }
  // The leading shoot
  for (let i = 0; i < 9; i++) { const a = i * 2.4; buds.push({ p: V(0, H * (0.93 + 0.055 * r()), 0), dir: V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(), out: V(), size: 0.42 + 0.2 * r(), leaf: 0, ao: 1, phase: 0, branch: 0.02, held: true }) }
  const area = boughs.reduce((a, b) => a + b.len ** 1.35 + 0.12, 0)
  for (const b of boughs) {
    const o = V(Math.cos(b.a), 0, Math.sin(b.a)), side = V(-o.z, 0, o.x), t = b.y / H, droop = lerp(0.5, -0.35, t), n = 6, l: Limb = { pts: [], r: [], phase: r(), sway: [], from: lerp(s.girth, 0.012, t ** 0.9) }
    // Out and down, with the tip turning up again.
    const at = (k: number) => V(0, b.y, 0).addScaledVector(o, b.len * k).add(V(0, b.len * (-droop * Math.sin(k * 2.2) * 0.62 + 0.16 * k * k), 0))
    for (let i = 0; i <= n; i++) { l.pts.push(at(i / n)); l.r.push(lerp(0.014 + b.len * 0.011, 0.005, i / n)); l.sway.push(0.04 * (i / n) ** 2 * b.len) }
    limbs.push(l)
    const count = Math.max(4, Math.round(((b.len ** 1.35 + 0.12) / area) * s.sprays))
    for (let i = 0; i < count; i++) {
      const k = i === 0 ? 0.97 : 0.12 + 0.85 * ((i - r()) / count) ** 0.75, p = at(Math.min(1, k)), q = at(Math.min(1, k) + 0.02).sub(p).normalize(), hangs = r() < s.leaves[1].share && i > 1, lr = i % 2 ? 1 : -1
      const dir = i === 0 ? q.clone() : q.clone().multiplyScalar(0.85).addScaledVector(side, lr * (0.35 + 0.75 * r())).add(V(0, hangs ? -0.35 : 0.02, 0))
      buds.push({ p: p.addScaledVector(side, lr * r() * 0.12), dir: dir.normalize(), out: V(), size: (0.55 + 0.4 * r()) * clamp(0.5 + b.len * 0.3, 0.55, 1.15), leaf: hangs ? 1 : 0, ao: 1, phase: l.phase, branch: 0.035 * k * k * b.len, held: true, flat: hangs ? side.clone() : V((r() - 0.5) * 0.7, 1, (r() - 0.5) * 0.7) })
    }
  }
  return { limbs, buds }
}

/** Banyan: grown like the others, then roots come down from the limbs. Some have reached the ground and turned into trunks. */
export function rooted(s: Spec, seed: number): Parts {
  const nodes = colonise(s, seed), parts = dress(nodes, s, seed), r = rng(seed + 3), from = nodes.filter((n) => n.r > 0.055 && n.r < 0.26 && n.p.y < 6.5 && Math.hypot(n.p.x, n.p.z) > 1.1).sort(() => r() - 0.5)
  const drop = (p: V3, end: number, w: number, keep: number, wild: number, out = V()) => {
    const n = Math.max(3, Math.round((p.y - end) / 0.8)), l: Limb = { pts: [], r: [], phase: r(), sway: [], keep }, a = r() * 6.3
    for (let i = 0; i <= n; i++) {
      const k = i / n, y = lerp(p.y, end, k)
      l.pts.push(V(p.x + Math.sin(k * 3 + a) * wild * k + out.x * Math.sin(k * 1.57), y, p.z + Math.cos(k * 2.6 + a) * wild * k + out.z * Math.sin(k * 1.57)))
      l.r.push(w * (end <= 0 ? 1.3 - 0.35 * k + 0.35 * Math.max(0, k * 6 - 5) + 0.1 * Math.sin(k * 14 + a) : lerp(1, 0.55, k))); l.sway.push(end > 0 ? 0.07 * k * k : 0)
    }
    if (end <= 0) { l.pts.reverse(); l.r.reverse(); l.sway.reverse() }
    parts.limbs.push(l)
  }
  from.slice(0, 9).forEach((n, i) => { drop(n.p.clone().setY(n.p.y + n.r * 0.4), -0.1, Math.min(n.r * 0.72, 0.05 + 0.09 * r()), i < 4 ? 1 : 0, 0.22); for (let k = 0; k < 2; k++) drop(n.p.clone().add(V((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25)), -0.1, 0.012 + 0.03 * r(), 0, 0.3) })
  // Roots that ran down the trunk itself and grew together with it
  for (let i = 0; i < 11; i++) { const a = i * 0.57 + r() * 0.5, q = s.girth * (0.95 + 0.3 * r()); drop(V(Math.cos(a) * q * 0.35, 2.6 + 1.4 * r(), Math.sin(a) * q * 0.35), -0.1, 0.06 + 0.1 * r(), i < 4 ? 1 : 0, 0.05, V(Math.cos(a) * q * 0.75, 0, Math.sin(a) * q * 0.75)) }
  for (const n of from.slice(9, 40)) for (let k = 0; k < 3; k++) drop(n.p.clone().add(V((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4)), 1.5 + 1.9 * r(), 0.005 + 0.008 * r(), 0, 0.16)
  return parts
}

/** Cypress: a tight column of upright sprays round one stem. */
export function column(s: Spec, seed: number): Parts {
  const r = rng(seed), H = s.height, bump = lumpy(seed, 0.26), limbs: Limb[] = [], buds: Bud[] = [], pts: V3[] = []
  for (let y = 0; y <= H * 0.9; y += 0.6) pts.push(V(0, y, 0))
  limbs.push({ pts, r: pts.map((p) => lerp(s.girth, 0.02, p.y / H)), phase: 0, sway: pts.map(() => 0), trunk: true })
  while (buds.length < s.sprays) {
    const t = 0.02 + 0.95 * r(), R = radiusAt(s.crown, t)
    if (r() > R / 0.86) continue
    const a = r() * 6.283, y = t * H, q = R * bump(a, y) * (0.35 + 0.6 * Math.sqrt(r())) + (r() < 0.05 ? 0.08 : 0), o = V(Math.cos(a), 0, Math.sin(a))
    buds.push({ p: V(o.x * q, y - 0.25, o.z * q), dir: V(o.x * 0.34 + (r() - 0.5) * 0.25, 1, o.z * 0.34 + (r() - 0.5) * 0.25).normalize(), out: V(), size: (0.65 + 0.6 * r()) * lerp(1, 0.42, t ** 3), leaf: 0, ao: 1, phase: r(), branch: 0.012 + 0.02 * t, held: true })
  }
  return { limbs, buds }
}

/** A pine shaped by gardeners: a winding trunk, each limb carrying one flat cushion of needles. */
export function padded(s: Spec, seed: number): Parts {
  const r = rng(seed), H = s.height, limbs: Limb[] = [], buds: Bud[] = [], a0 = r() * 6.28, trunk: Limb = { pts: [], r: [], phase: 0, sway: [], trunk: true }
  const stem = (t: number) => V(Math.cos(a0) * 0.42 * Math.sin(t * 5.2) * (0.35 + t), t * H * 0.93, Math.sin(a0 + 0.6) * 0.42 * Math.sin(t * 4.4 + 0.5) * (0.2 + t))
  for (let i = 0; i <= 16; i++) { const t = i / 16; trunk.pts.push(stem(t).sub(stem(0).setY(0))); trunk.r.push(lerp(s.girth, 0.025, t ** 0.8)); trunk.sway.push(0) }
  limbs.push(trunk)
  const pads: { c: V3; R: number; at: number }[] = [], n = 11
  for (let i = 0; i < n; i++) { const t = 0.3 + 0.62 * (i / (n - 1)), a = i * 2.39996 + a0 + (r() - 0.5) * 0.5, out = lerp(1.75, 0.35, ((t - 0.3) / 0.62) ** 1.2) * (0.8 + 0.35 * r()), p = stem(t).sub(stem(0).setY(0)); pads.push({ c: p.clone().add(V(Math.cos(a) * out, 0.05 + 0.12 * r(), Math.sin(a) * out)), R: lerp(0.72, 0.42, t) * (0.85 + 0.35 * r()), at: t }) }
  pads.push({ c: trunk.pts.at(-1)!.clone().add(V(0, 0.12, 0)), R: 0.42, at: 1 })
  const area = pads.reduce((q, p) => q + p.R ** 2, 0)
  for (const { c, R, at } of pads) {
    const from = stem(at).sub(stem(0).setY(0)), w = 0.012 + 0.03 * R, phase = r(), l: Limb = { pts: [], r: [], phase, sway: [], from: lerp(s.girth, 0.025, at ** 0.8) }
    if (at < 1) { for (let i = 0; i <= 5; i++) { const t = i / 5; l.pts.push(from.clone().lerp(c, t).add(V(0, -0.14 * Math.sin(t * 3.14) - 0.05 * t, 0))); l.r.push(w * (1.5 - t)); l.sway.push(0.006 * t) } limbs.push(l) }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r(), e = c.clone().add(V(Math.cos(a) * R * 0.75, -0.02, Math.sin(a) * R * 0.75)); limbs.push({ pts: [c.clone().add(V(0, -0.06, 0)), c.clone().lerp(e, 0.5).add(V(0, -0.05, 0)), e], r: [w * 0.7, w * 0.45, 0.004], phase, sway: [0.006, 0.008, 0.01] }) }
    const count = Math.round((R ** 2 / area) * s.sprays)
    for (let i = 0; i < count; i++) {
      // Candles stand up on a shallow dome; the underside is plucked clean.
      const q = Math.sqrt((i + 0.5) / count), a = i * 2.39996, x = Math.cos(a) * q * R, z = Math.sin(a) * q * R
      buds.push({ p: c.clone().add(V(x, R * 0.36 * (1 - q * q) - 0.09 + 0.05 * r(), z)), dir: V(Math.cos(a) * q * 0.75 + (r() - 0.5) * 0.4, 1, Math.sin(a) * q * 0.75 + (r() - 0.5) * 0.4).normalize(), out: V(), size: 0.75 + 0.45 * r(), leaf: 0, ao: 1, phase, branch: 0.008, held: true })
    }
  }
  return { limbs, buds }
}

/** Live oak: limbs reach far out and low, and Spanish moss hangs from them. */
export function draped(s: Spec, seed: number): Parts {
  const nodes = colonise(s, seed), parts = dress(nodes, s, seed), r = rng(seed + 4), from = nodes.filter((n) => n.r > 0.007 && n.r < 0.09 && n.p.y < s.height * 0.8 && Math.hypot(n.p.x, n.p.z) > 1.5).sort(() => r() - 0.5).slice(0, 190)
  for (const n of from) for (let k = 0; k < 2; k++) buds_moss(parts.buds, n.p, r)
  return parts
}
const buds_moss = (buds: Bud[], p: V3, r: () => number) => buds.push({ p: p.clone().add(V((r() - 0.5) * 0.3, -0.02, (r() - 0.5) * 0.3)), dir: V((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize(), out: V(), size: 0.7 + 1 * r(), leaf: 1, ao: 1, phase: r(), branch: 0.05, held: true, flat: V(r() - 0.5, 0, r() - 0.5) })

/** Bamboo: a clump of canes that lean apart, with swollen joints; twigs and leaves on the upper half. */
export function bamboo(s: Spec, seed: number): Parts {
  const r = rng(seed), limbs: Limb[] = [], buds: Bud[] = [], canes = 24
  for (let i = 0; i < canes; i++) {
    const a = i * 2.39996, q = 0.13 * Math.sqrt(i + 0.3) * (0.8 + 0.4 * r()), H = s.height * (0.62 + 0.38 * r()), out = V(Math.cos(a), 0, Math.sin(a)), bow = (0.05 + 0.05 * q) * (0.6 + 0.9 * r()), w = s.girth * (0.7 + 0.45 * r()), phase = r()
    const at = (y: number) => out.clone().multiplyScalar(q + bow * Math.max(0, y) ** 1.9 * 0.42).setY(y * (1 - bow * y * 0.03)), l: Limb = { pts: [], r: [], phase, sway: [], exact: true, keep: i < 9 ? 1 : 0 }
    let y = -0.05, gap = 0.16
    while (y < H) {
      const t = Math.max(0, y / H), k = w * (1 - t) ** 0.55 + 0.004, soft = 0.1 * t * t
      for (const [d, f] of [[-0.014, 1], [0, 1.2], [0.014, 0.94]]) { l.pts.push(at(y + d)); l.r.push(k * f); l.sway.push(soft) }
      if (t > 0.32) for (let j = 0; j < (t > 0.75 ? 5 : 4); j++) {
        const b = r() * 6.28, d = V(Math.cos(b), 0.35 - 0.5 * r(), Math.sin(b)).addScaledVector(out, 0.35).normalize(), long = (0.2 + 0.75 * r()) * (1 - 0.85 * t), p = at(y)
        buds.push({ p: p.clone().addScaledVector(d, long * 0.8), dir: d.clone().add(V(0, -0.25, 0)).normalize(), out: V(), size: 0.7 + 0.55 * r(), leaf: 0, ao: 1, phase, branch: soft + 0.02, held: true })
        if (j < 2) limbs.push({ pts: [p, p.clone().addScaledVector(d, long)], r: [0.005, 0.002], phase, sway: [soft, soft + 0.02], keep: 0 })
      }
      y += gap; gap = Math.min(0.42, gap * 1.12)
    }
    limbs.push(l)
  }
  while (buds.length > s.sprays) buds.splice(Math.floor(r() * buds.length), 1)
  return { limbs, buds }
}

/* ----------------------------------------------- built leaf by leaf */

interface Frond { cell: string; color: number; len: number; /** Azimuth, elevation at the foot, how far it bends down */ a: number; rise: number; droop: number; twist: number; ao: number; phase: number; from: V3; /** Half width as a share of what the picture has */ wide?: number; /** V along the rib, and how much the edges hang */ vee: number; edge: number; seg: number[]; sway?: number; curl?: number }
/** One long leaf along a bending rib: palm fronds, bananas. */
function frond(g: Leafage, r: () => number, level: number, f: Frond) {
  const c = cell(f.cell), seg = f.seg[level], hw = ((f.len * c.h) / c.w / 2) * (f.wide ?? 1) * [1, 1.02, 1.06][level], color = paint(c, f.color, r, 1), cols = [[-1, -0.55, 0, 0.55, 1], [-1, 0, 1], [-1, 0, 1]][level], id: number[][] = []
  const o = V(Math.cos(f.a), 0, Math.sin(f.a)), across = V(-o.z, 0, o.x), p = f.from.clone()
  for (let k = 0; k <= seg; k++) {
    const q = k / seg, e = f.rise - f.droop * q ** 1.25, dir = o.clone().multiplyScalar(Math.cos(e)).add(V(0, Math.sin(e), 0)), over = V().crossVectors(across, dir).normalize()
    if (over.y < 0 && f.rise > -0.8) over.multiplyScalar(-1)
    const lat = across.clone().applyAxisAngle(dir, f.twist * q + (f.curl ?? 0) * Math.sin(q * 5 + f.phase * 6))
    id.push(cols.map((x) => {
      const v = Math.abs(x), pt = p.clone().addScaledVector(lat, x * hw * 0.93).addScaledVector(over, hw * (f.vee * v - f.vee * 1.2 * v * v)).add(V(0, -hw * f.edge * v * v, 0))
      const n = over.clone().addScaledVector(o, 0.35).addScaledVector(lat, x * 0.6).normalize()
      return g.vert(pt, n, color, f.ao * lerp(0.7, 1, q), lerp(c.x0, c.x1, q), lerp((c.y0 + c.y1) / 2, x < 0 ? c.y0 : c.y1, v), c.layer, f.phase, (f.sway ?? 0.13) * q * q, 0.02 * v)
    }))
    p.addScaledVector(dir, f.len / seg)
  }
  for (let k = 0; k < seg; k++) for (let j = 0; j < cols.length - 1; j++) g.tri(id[k][j], id[k][j + 1], id[k + 1][j], id[k][j + 1], id[k + 1][j + 1], id[k + 1][j])
}

type Lean = (y: number) => number
/** Date, Canary and royal palms */
const feather = (kind: 'canary' | 'date' | 'royal') => (s: Spec, seed0: number, lean: Lean) => [0, 1, 2].map((level) => {
  const royal = kind === 'royal', date = kind === 'date', seed = seed0 * 71 + (royal ? 5 : 0), H = s.height, r = rng(seed), g = new Leafage(lean), bend = royal ? 0.1 : date ? 0.3 + 0.4 * r() : 0.5 + 0.7 * r(), way = r() * 6.283
  const at = (t: number) => V(Math.cos(way) * bend * t * t, H * 0.86 * t, Math.sin(way) * bend * t * t), gap = [royal ? 0.4 : 0.075, 1.3, 5][level], N = Math.ceil((H * 0.86) / gap), pts: V3[] = [], rad: number[] = []
  for (let i = 0; i <= N; i++) {
    const t = i / N, foot = Math.exp((-t * H) / 0.35)
    pts.push(at(t)); if (!i) pts[0].y = -0.1
    // Royal palms swell in the middle; the others carry the stubs of old fronds.
    rad.push(royal ? s.girth * (0.82 + 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 2 + 0.35 * foot) * lerp(1, 0.72, t) : s.girth * (lerp(1, date ? 0.86 : 0.74, t) + 0.5 * foot + (level ? 0.04 : 0)) * (t > 0.93 ? 1.3 : 1))
  }
  if (royal && level === 2) { pts.push(at(1).add(V(0, 1.7, 0))); rad.push(s.girth * 0.4) }
  const ao = (p: V3) => lerp(1, 0.5, smooth(p.y, H * 0.7, H * 0.86)) * lerp(0.65, 1, smooth(p.y, 0, 0.4)), round = date ? 9 : 11, row = date ? 0.15 : 0.12
  // Stubs in a spiral: each a wedge that is thickest at its top edge
  const stub = royal || level ? undefined : (a: number, y: number) => {
    const k = y / row, n = Math.floor(k), u = (a / 6.283) * round + (n % 2) * 0.5, x = Math.abs(u - Math.floor(u) - 0.5) * 2, up = k - n, worn = smooth(y, H * 0.12, H * 0.5) * 0.6 + 0.4
    return 1 + (date ? 0.24 : 0.15) * worn * Math.max(0, 1 - x ** 3 * 1.2) * up ** 1.4 - 0.05
  }
  g.tube(pts, rad, [royal ? 24 : 27, 9, 5][level], s.bark, tintOf(s.bark, s.barkColor), { ao, shape: stub ?? (royal && !level ? (_a, y) => 1 + 0.012 * Math.sin(y * 21) : undefined), cap: true })
  const top = at(1)
  if (royal && level < 2) g.tube([0, 0.12, 0.6, 1.3, 1.7].map((y) => top.clone().add(V(0, y, 0))), [0.62, 0.76, 0.7, 0.48, 0.28].map((k) => k * s.girth), [18, 7][level], null, new THREE.Color(0x5d7f3a), { ao: () => 0.7 })
  const crown = top.clone().add(V(0, royal ? 1.6 : 0.25, 0)), live = royal ? 20 : date ? 46 : 42, dry = royal ? 1 : date ? 7 : 12, l = s.leaves[0]
  for (let i = 0; i < live + dry; i++) {
    const old = i >= live, t = old ? 1 : i / live, a = i * 2.39996 + r() * 0.3, long = r(), twist = (r() - 0.5) * 0.9, phase = r()
    if (level === 2 && (i % 3 === 1)) continue
    // Young fronds stand in the middle, older ones arch out and down, dry ones hang against the trunk.
    frond(g, r, level, {
      cell: old ? 'frond-dry' : l.id, color: old ? 0x8a7452 : t > 0.85 && !royal ? 0x77794a : l.color, len: l.size * (old ? 0.62 : 0.84 + 0.26 * long), a, rise: old ? -1.05 - 0.3 * long : royal ? lerp(1.2, -0.15, t) : lerp(1.4, date ? -0.35 : -0.6, t ** 0.85), droop: old ? 0.25 : royal ? 1.75 : date ? 0.8 : 1.1, twist: twist + (level === 2 ? (i % 2 ? 0.5 : -0.5) : 0),
      ao: old ? 0.45 : lerp(0.95, 0.55, t), phase, from: crown.clone().add(V(0, -0.35 * t, 0)).addScaledVector(V(Math.cos(a), 0, Math.sin(a)), 0.1 + 0.08 * t), vee: royal ? 0.5 : date ? 0.85 : 0.55, edge: royal ? 0.45 : 0.12, seg: [royal ? 11 : 9, 4, 3], wide: level === 2 && !royal ? 1.12 : 1,
    })
  }
  if (date && level < 2) for (let i = 0; i < 5; i++) { // bunches of dates on yellow stalks
    const a = i * 1.3 + r(), o = V(Math.cos(a), 0, Math.sin(a)), end = crown.clone().addScaledVector(o, 0.62).add(V(0, -0.42 - 0.2 * r(), 0)), k = cell('blossom'), n = level ? 4 : 11
    g.tube([crown.clone().add(V(0, -0.15, 0)), crown.clone().addScaledVector(o, 0.42).add(V(0, 0.02, 0)), end], [0.024, 0.02, 0.014], 4, null, new THREE.Color(0xb9852f), { ao: () => 0.7 })
    for (let j = 0; j < n; j++) { const b = j * 2.4, q = V(Math.cos(b), 0, Math.sin(b)), up = q.clone().multiplyScalar(0.28 + 0.3 * r()).add(V(0, -1, 0)).normalize(); g.card({ cell: k, at: end.clone().add(V(0, 0.08 - 0.2 * r(), 0)), up, side: V().crossVectors(up, q).normalize(), size: (level ? 0.5 : 0.36) * (0.8 + 0.4 * r()), n: q.clone().setY(0.4).normalize(), color: paint(k, [0xa0561c, 0xb9742a, 0x86401a][j % 3], r, 1), ao: 0.8, fold: 0.1, phase: i * 0.2, branch: 0.02, flutter: 0.002 }, level ? 0 : 0.1) }
  }
  return g.done()
})

/** Washingtonia: a very tall thin trunk, a round head of fans on long stalks, and a skirt of dead ones. */
const fans = (s: Spec, seed: number, lean: Lean) => [0, 1, 2].map((level) => {
  const r = rng(seed * 31), g = new Leafage(lean), H = s.height * (0.88 + 0.12 * r()), bend = 0.3 + 0.7 * r(), way = r() * 6.28, at = (t: number) => V(Math.cos(way) * bend * t ** 1.6, H * 0.9 * t, Math.sin(way) * bend * t ** 1.6), N = [Math.ceil(H / 0.16), 8, 3][level], pts: V3[] = [], rad: number[] = []
  for (let i = 0; i <= N; i++) { const t = i / N; pts.push(at(t)); if (!i) pts[0].y = -0.1; rad.push(s.girth * (lerp(1.05, 0.62, t ** 0.7) + 0.85 * Math.exp((-t * H) / 0.45)) * (level ? 1 : 1 + 0.03 * Math.sin(i * 2.6) + 0.02 * Math.sin(i * 1.1))) }
  g.tube(pts, rad, [18, 8, 4][level], s.bark, tintOf(s.bark, s.barkColor), { ao: (p) => lerp(1, 0.55, smooth(p.y, H * 0.75, H * 0.9)) * lerp(0.65, 1, smooth(p.y, 0, 0.4)), cap: true })
  const top = at(1), live = [46, 42, 34][level], dry = [54, 40, 16][level], c = cell('fan'), size = s.leaves[0].size
  for (let i = 0; i < live + dry; i++) {
    const old = i >= live, t = old ? (i - live) / dry : i / live, a = i * 2.39996 + r() * 0.3, e = old ? -1.05 - 0.35 * r() : lerp(1.35, -0.5, t ** 0.9), o = V(Math.cos(a), 0, Math.sin(a)), dir = o.clone().multiplyScalar(Math.cos(e)).add(V(0, Math.sin(e), 0)).normalize(), stalk = old ? 0.35 + 0.3 * r() : 0.6 + 0.55 * r(), phase = r()
    if (level === 2 && !old && i % 2) continue
    const from = top.clone().add(V(0, old ? -0.1 - 1.7 * t : 0.15 - 0.2 * t, 0)).addScaledVector(o, 0.08), end = from.clone().addScaledVector(dir, stalk).add(V(0, -0.1 * stalk, 0)), ao = old ? 0.5 : lerp(1, 0.6, t)
    if (level < 2 && !old) g.tube([from, from.clone().lerp(end, 0.5).add(V(0, 0.04, 0)), end], [0.022, 0.014, 0.01], level ? 3 : 5, null, new THREE.Color(0x8a9350), { ao: () => ao * 0.8, phase, branch: [0, 0.02, 0.05] })
    const up = dir.clone().add(V(0, old ? -0.4 : -0.35 - 0.3 * t, 0)).normalize(), side = V().crossVectors(up, V(0, 1, 0.01)).normalize().applyAxisAngle(up, (r() - 0.5) * 0.7), n = V().crossVectors(side, up); if (n.y < 0) n.negate()
    g.card({ cell: c, at: end, up, side, size: size * (old ? 0.75 : 0.85 + 0.3 * r()) * (level === 2 && !old ? 1.25 : 1), n: n.addScaledVector(o, 0.5).normalize(), color: paint(c, old ? 0x86714f : s.leaves[0].color, r, 1), ao, foot: 0.75, sink: 0.24, fold: 0.05 + 0.1 * r(), phase, branch: old ? 0.02 : 0.07, flutter: 0.012, mirror: r() < 0.5 }, level === 0 ? 0.12 : 0)
  }
  return g.done()
})

/** Saguaro: pleated columns with a cushion of spines every few centimetres along each fold. */
const cactus = (s: Spec, seed: number, lean: Lean) => [0, 1, 2].map((level) => {
  const r = rng(seed * 57), g = new Leafage((y) => lean(y) * 0.03), H = s.height * (0.85 + 0.15 * r()), skin = tintOf(null, s.barkColor), c = cell('spines'), ribs = 17, way = r() * 6.28
  const arm = (pts: V3[], w: number, n: number, base: boolean) => {
    // A round tip on the end
    const last = pts.at(-1)!, dir = last.clone().sub(pts.at(-2)!).normalize(), rad = pts.map((_, i) => w * (0.93 + 0.07 * Math.sin(i * 1.9 + w * 40)))
    if (base) rad[0] = w * 0.8; else rad[0] = w * 0.55
    if (level < 2) for (const [d, k] of [[0.5, 0.88], [0.8, 0.62], [0.96, 0.3], [1, 0.02]]) { pts.push(last.clone().addScaledVector(dir, w * d)); rad.push(w * k) } else { pts.push(last.clone().addScaledVector(dir, w)); rad.push(w * 0.3) }
    const pleat = level === 2 ? undefined : (a: number, _y: number, k: number) => 1 - (level ? 0.07 : 0.17) * Math.abs(Math.cos((a * n) / 2)) ** 0.6 * smooth(1 - k, 0, 0.03)
    g.tube(pts, rad, [n * 4, 12, 6][level], null, skin, {
      shape: pleat, phase: 0, ao: (p) => lerp(0.62, 1, smooth(p.y, 0, 0.5)),
      tone: level ? undefined : (q, p, a) => { const fold = Math.abs(Math.cos((a * n) / 2)), woody = smooth(1.1 - p.y, 0, 1) * (base ? 0.75 : 0); q.multiplyScalar(lerp(1.22, 0.5, fold ** 0.8) * (0.92 + 0.16 * Math.sin(p.y * 7 + a * 2))); q.r = lerp(q.r, 0.2, woody); q.g = lerp(q.g, 0.165, woody); q.b = lerp(q.b, 0.12, woody) },
    })
    if (level === 0) for (let i = 1; i < pts.length - 4; i++) { // spines, on the crests
      const a = pts[i - 1], b = pts[i], up = b.clone().sub(a), L = up.length(); up.normalize()
      const nx = V(1, 0, 0).addScaledVector(up, -up.x).normalize(), nz = V().crossVectors(up, nx)
      for (let y = 0; y < L; y += 0.075) for (let k = 0; k < n; k++) {
        const e = ((k * 2 + 1) * Math.PI) / n, o = nx.clone().multiplyScalar(Math.cos(e)).addScaledVector(nz, Math.sin(e)), p = a.clone().addScaledVector(up, y + 0.03 * (k % 2)).addScaledVector(o, w * 1.0)
        const side = V().crossVectors(up, o), size = s.leaves[0].size * (0.8 + 0.5 * r())
        g.card({ cell: c, at: p.addScaledVector(up, -size / 2), up, side, size, n: o, color: paint(c, s.leaves[0].color, r, 1), ao: 1, phase: 0, branch: 0, flutter: 0 })
      }
    }
  }
  const line = (from: V3, to: V3, n: number) => Array.from({ length: n + 1 }, (_, i) => from.clone().lerp(to, i / n))
  const gap = [0.3, 0.9, 3][level]
  arm(line(V(0, -0.05, 0), V(0.05, H, 0.04), Math.ceil(H / gap)), s.girth, ribs, true)
  for (let i = 0, n = 1 + (seed % 3) + (r() * 2 | 0); i < n; i++) {
    const a = way + i * 2.2 + r() * 0.6, y = H * (0.36 + 0.2 * r()), out = 0.42 + 0.2 * r(), long = H * (0.18 + 0.26 * r()), o = V(Math.cos(a), 0, Math.sin(a)), w = s.girth * (0.6 + 0.16 * r()), pts = [V(0, y, 0)], K = [7, 4, 2][level]
    for (let k = 0; k <= K; k++) { const e = (k / K) * 1.571; pts.push(V(0, y, 0).addScaledVector(o, 0.12 + out * Math.sin(e)).add(V(0, out * 0.9 * (1 - Math.cos(e)) - 0.05 * Math.sin(e * 2), 0))) }
    const end = pts.at(-1)!
    pts.push(...line(end, end.clone().add(V(0.03, long, 0.02)), Math.ceil(long / gap)).slice(1))
    arm(pts, w, 13, false)
  }
  return g.done()
})

/** Banana: a few stems wrapped in old leaf sheaths, each with a fountain of torn leaves. */
const bananas = (s: Spec, seed: number, lean: Lean) => [0, 1, 2].map((level) => {
  const r = rng(seed * 91), g = new Leafage((y) => lean(y) * 0.6), stems = 3 + (seed % 2), dark = new THREE.Color(0x5a4630)
  for (let i = 0; i < stems; i++) {
    const k = i ? 0.45 + 0.4 * r() : 1, a0 = i * 2.2 + r(), foot = i ? V(Math.cos(a0) * 0.55, 0, Math.sin(a0) * 0.55) : V(), H = 1.95 * k, tilt = V(Math.cos(a0) * 0.12, 0, Math.sin(a0) * 0.12), at = (t: number) => foot.clone().addScaledVector(tilt, t * t * H).add(V(0, t * H, 0)), n = [12, 4, 2][level]
    const pts = Array.from({ length: n + 1 }, (_, j) => at(j / n)); pts[0].y = -0.05
    g.tube(pts, pts.map((_, j) => s.girth * k * lerp(1.15, 0.55, j / n)), [14, 7, 4][level], null, tintOf(null, s.barkColor), { ao: (p) => lerp(0.6, 0.95, smooth(p.y, 0, 0.6)), shape: level ? undefined : (a, y) => 1 + 0.05 * Math.sin(a * 2 + y * 3) + 0.05 * Math.max(0, Math.sin(a + y * 5)) ** 3, tone: (c, p, a) => { const b = smooth(Math.sin(a * 2 + p.y * 4.7) * 0.5 + Math.sin(a * 5 - p.y * 9) * 0.35, 0.05, 0.6) * lerp(0.85, 0.35, p.y / H); c.lerp(dark, b) } })
    const top = at(1), leaves = i ? 6 : 9
    for (let j = 0; j < leaves; j++) {
      const t = j / leaves, a = j * 2.39996 + a0, old = j === leaves - 1
      frond(g, r, level, { cell: 'banana', color: old ? 0x8f7a48 : t < 0.2 ? 0x86a648 : s.leaves[0].color, len: s.leaves[0].size * k * (0.8 + 0.3 * r()), a, rise: old ? -0.9 : lerp(1.42, 0.55, t), droop: old ? 0.5 : lerp(0.7, 2.1, t), twist: (r() - 0.5) * 0.9, ao: lerp(1, 0.6, t), phase: r(), from: top.clone().add(V(0, -0.12 * t, 0)), vee: 0.5, edge: 0.25 + 0.3 * t, seg: [12, 6, 3], sway: 0.12, curl: 0.16 })
    }
  }
  return g.done()
})

/** Kinds that are put together leaf by leaf; each returns its near, middle and low level. */
export const BUILT: Partial<Record<string, (s: Spec, seed: number, lean: Lean) => THREE.BufferGeometry[]>> = { palm: feather('canary'), 'palm-royal': feather('royal'), 'palm-date': feather('date'), 'palm-fan': fans, saguaro: cactus, banana: bananas }
