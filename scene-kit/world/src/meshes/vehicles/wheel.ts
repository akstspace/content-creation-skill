import * as THREE from 'three'
import { Form, move, type Look } from './form'
import { lerp, range } from './curves'

export const RUBBER: Look = { color: 0x1b1b1c, rough: 0.85 }
export const ALLOY: Look = { color: 0xc4c8cb, rough: 0.28, metal: 0.95 }
export const CHROME: Look = { color: 0xdfe2e4, rough: 0.08, metal: 1 }
export const GLOSS: Look = { color: 0x0b0c0d, rough: 0.12 }
export const TRIM: Look = { color: 0x1d1e20, rough: 0.62 }
export const DARK: Look = { color: 0x0a0a0b, rough: 0.95, ao: 0.4 }
const STEEL: Look = { color: 0x8d9193, rough: 0.35, metal: 0.9 }

/** Tyre round the x axis, outside towards +x. r is the rolling radius, rim the radius of the bead. */
export function tyre(k: Form, r: number, rim: number, w: number, seg = 40, round = false, car = false) {
  const h = r - rim, x = w / 2
  // [across 0..1, radius, x]; the shader draws tread between .3 and .7.
  const half: [number, number, number][] = round
    ? [[0.5, r + .042*h, 0], [0.6, r - h * 0.009, x * 0.45], [0.7, r - h * 0.25, x * 0.86], [0.8, r - h * 0.5, x], [0.92, r - h * 0.85, x * 0.8], [1, rim, x * 0.62]]
    : [[0.5, r, 0], [0.64, r - 0.001, x * 0.62], [0.7, r - 0.008, x * 0.82], [0.735, r - 0.02, x * 0.93], [0.83, r - h * 0.5, x], [0.92, r - h * 0.78, x * 0.95], [0.97, rim + 0.008, x * 0.85], [1, rim, x * 0.8]]
  if (car && k.q >= 1) {
    // Four drainage channels cut down through the crown at the same stations as the tread map.
    // Keep the bevel at the mouth and a narrower flat bottom, even when viewed edge-on.
    const tread: [number, number, number][] = []
    for (const m of [0.055, 0.135]) for (const [offset, depth] of [[-0.012, 0], [-0.008, 0.001], [-0.006, 0.006], [0.006, 0.006], [0.008, 0.001], [0.012, 0]]) {
      const t = m + offset
      tread.push([0.5 + t, r - depth - 0.05 * t * t, x * t * 4.3])
    }
    half.splice(1, 1, ...tread)
  }
  const pts = [...(k.q < 1 ? half.slice(-1) : half.slice(1).filter((_, i) => car || round || i % 2 || i > 5)).reverse().map(([a, q, d]) => [1 - a, q, -d]), ...half]
  const n = Math.max(10, Math.round(seg * Math.min(1, k.q))), g = new THREE.LatheGeometry(pts.map(([, q, d]) => new THREE.Vector2(q, d)), n), uv = g.attributes.uv
  for (let i = 0; i <= n; i++) pts.forEach(([a], j) => uv.setXY(i * pts.length + j, i / n, a))
  k.add(g, { ...RUBBER, fx: 'tyre' }, new THREE.Matrix4().makeRotationZ(-Math.PI / 2))
}

export type Rim = 'five' | 'twin' | 'ten' | 'mesh' | 'steel' | 'blade' | 'cover' | 'star' | 'turbine' | 'aero' | 'dish' | 'holes'
/** Number of spokes */
const SPOKES: Record<Rim, number> = { five: 5, twin: 5, ten: 10, mesh: 8, steel: 0, blade: 5, cover: 0, star: 5, turbine: 9, aero: 0, dish: 0, holes: 0 }
/** Faces turned bright on a lathe, everything behind them dark */
const CUT: Look = { color: 0xd3d6d8, rough: 0.2, metal: 0.95 }, POCKET: Look = { color: 0x1c1e20, rough: 0.35, metal: 0.4 }
/** A car wheel standing upright round the x axis with its outside towards +x; the outer sidewall is at x = w / 2. */
export function carWheel(q: number, r: number, w: number, rim: number, style: Rim, look: Look = ALLOY, brake = true) {
  const k = new Form(q), X = new THREE.Matrix4().makeRotationZ(-Math.PI / 2), o = w / 2, near = q >= 1
  const seg = near ? 32 : 30, m = near ? 5 : 2, two = style === 'star' || style === 'turbine', closed = SPOKES[style] === 0
  // The unloaded crown sits a little beyond the effective rolling radius.
  tyre(k, r * 1.026, rim, w, near ? 56 : 34, false, true)
  if (q < 0.3) { k.disc(rim, { ...look, ao: 0.7 }, [o * 0.55, 0, 0], [1, 0, 0], 12); return k.wheel() }
  const lip = o * 0.86, side: Look = two ? POCKET : look, front: Look = two ? CUT : look
  // Barrel: the outer lip, then inwards to a dark well. Profiles run from the rim to the hub, so that they face outwards.
  if (near || !closed) k.lathe([[rim - 0.022, lip - 0.05], [rim - 0.02, -o * 0.5]], { ...look, color: 0x4a4c4e, rough: 0.5, ao: 0.35 }, X, near ? 32 : 26)
  k.lathe(near ? [[rim + 0.004, lip - 0.004], [rim + 0.001, lip + 0.001], [rim - 0.006, lip], [rim - 0.014, lip - 0.012], [rim - 0.022, lip - 0.05]] : [[rim + 0.003, lip], [rim - 0.022, lip - 0.03]], front, X, seg)
  if (!closed) k.disc(rim - 0.018, { ...DARK, ao: 0.25 }, [-o * 0.4, 0, 0], [1, 0, 0], 16)
  if (near && brake && !closed) {
    // Disc with a rusty hub and a worn edge, caliper with its two bolts
    const d = rim * 0.76, IRON: Look = { fx: 'caliper', color: 0x33363a, rough: 0.5, metal: 0.4, ao: 0.6 }
    k.lathe([[d, -0.034], [d, -0.02], [d - 0.006, -0.0195]], { color: 0x5a4a3e, rough: 0.8, metal: 0.3 }, X, 26).lathe([[d - 0.006, -0.0195], [0.076, -0.02]], { ...STEEL, ao: 0.9 }, X, 26).lathe([[0.076, -0.02], [0.073, 0.004], [0.03, 0.006]], { color: 0x54463c, rough: 0.8, metal: 0.3 }, X, 18)
    k.copies((f) => f.box(0.05, 0.085, 0.055, 0.012, IRON, -0.005, 0, -d + 0.014).box(0.054, 0.15, 0.03, 0.012, IRON, -0.005, 0, -d - 0.004).box(0.012, 0.05, 0.03, 0.004, { ...STEEL, fx: 'caliper', ao: 0.6 }, 0.022, 0, -d + 0.012), move(0, 0, 0, 0.35, 0, 0))
  }
  const face = lip - 0.012, hub = lip - (style === 'turbine' ? 0.018 : 0.03)
  const spoke = (at: number, w0: number, w1: number, thick = 0.024, twist = 0, from = 0.03) => {
    const path = range(m).map((i) => { const t = i / (m - 1), rr = lerp(from, rim - 0.014, t), u = (rr - 0.03) / (rim - 0.044); return new THREE.Vector3(lerp(hub, face, u * u) + Math.sin(u * Math.PI) * 0.006, Math.cos(at + twist * t) * rr, Math.sin(at + twist * t) * rr) })
    const ws = range(m).map((i) => { const t = i / (m - 1); return lerp(w0, w1, t) + (t > 0.85 ? 0.004 : 0) })
    if (two) k.add(blade(path, ws, thick, 'sides'), side).add(blade(path, ws, thick, 'face'), front)
    else k.add(blade(path, ws, thick), look)
  }
  const n = SPOKES[style]
  for (const i of range(n)) {
    const a = (i / n) * Math.PI * 2
    if (style === 'twin') { spoke(a - 0.05, 0.012, 0.016, 0.024, -0.17); spoke(a + 0.05, 0.012, 0.016, 0.024, 0.17) }
    else if (style === 'mesh') { spoke(a, 0.009, 0.008, 0.02, 0.34); spoke(a, 0.009, 0.008, 0.02, -0.34) }
    else if (style === 'ten') spoke(a, 0.012, 0.009, 0.024)
    else if (style === 'blade') { spoke(a, 0.024, 0.034, 0.02, 0.22); spoke(a + 0.42, 0.009, 0.007, 0.018, 0.22) }
    else if (style === 'star') { spoke(a - 0.03, 0.014, 0.011, 0.03, -0.24); spoke(a + 0.03, 0.014, 0.011, 0.03, 0.24); spoke(a + Math.PI / 5, 0.012, 0.007, 0.024, 0, 0.06) }
    else if (style === 'turbine') spoke(a, 0.016, 0.028, 0.026, 0.42)
    else spoke(a, 0.026, 0.02, 0.028)
  }
  if (closed) {
    const COVER: Look = { color: 0xa9adb0, rough: 0.42, metal: 0.3 }, p: Look = style === 'cover' || style === 'aero' ? (style === 'aero' ? { ...COVER, color: 0x8f9498 } : COVER) : look
    const at = (i: number, all: number, R: number, x: number) => new THREE.Matrix4().makeRotationX(-(i / all) * Math.PI * 2).multiply(move(x, 0, 0)).multiply(move(0, 0, R).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)))
    if (style === 'aero') {
      // Smooth cover that leaves only narrow slots open
      k.lathe([[rim - 0.01, face + 0.004], [rim * 0.86, face + 0.002], [rim * 0.5, hub + 0.01], [0.06, hub + 0.012], [0.001, hub + 0.013]], p, X, seg)
      for (const i of range(5)) k.boxAt(0.008, 0.004, rim * 0.5, 0.001, GLOSS, new THREE.Matrix4().makeRotationX((i / 5) * Math.PI * 2).multiply(move(hub + 0.0135, 0.018, rim * 0.62, 0, -0.06, Math.PI / 2))).boxAt(rim * 0.16, 0.004, 0.02, 0.002, GLOSS, new THREE.Matrix4().makeRotationX((i / 5) * Math.PI * 2 + 0.3).multiply(move(face + 0.001, 0, rim * 0.84, 0, 0, Math.PI / 2)))
    } else if (style === 'dish') {
      // Painted disc with a chrome hub cap
      k.lathe([[rim - 0.014, face - 0.012], [rim * 0.86, hub - 0.012], [rim * 0.74, hub - 0.016], [rim * 0.66, hub - 0.004]], p, X, seg).lathe([[rim * 0.68, hub - 0.006], [rim * 0.66, hub + 0.004], [rim * 0.5, hub + 0.018], [rim * 0.2, hub + 0.026], [0.001, hub + 0.028]], CHROME, X, seg)
      if (near) for (const i of range(10)) k.add(new THREE.CylinderGeometry(0.009, 0.009, 0.004, 8).scale(2.2, 1, 0.7), { ...DARK, ao: 0.3 }, at(i, 10, rim * 0.8, hub - 0.0125))
      return k.wheel()
    } else {
      // Pressed steel disc with oval holes, or a plastic cover with slots
      const cover = style === 'cover', holes = style === 'holes' ? 8 : cover ? 14 : 12, R = rim * (style === 'holes' ? 0.7 : cover ? 0.74 : 0.72), b = style === 'holes' ? 0.022 : cover ? 0.011 : 0.014
      k.lathe([[rim - 0.014, face - 0.012], [rim * 0.8, hub - 0.006], [rim * 0.62, hub - 0.012], [0.095, hub - 0.03], [0.075, hub - 0.004], [0.001, hub - 0.004]], p, X, seg)
      for (const i of range(holes)) k.add(near ? new THREE.CylinderGeometry(b, b, 0.004, 10).scale(cover ? 2 : 1, 1, cover ? 0.7 : 1) : new THREE.CircleGeometry(b * 1.1, 5).rotateX(-Math.PI / 2).translate(0, 0.003, 0).scale(cover ? 2 : 1, 1, cover ? 0.7 : 1), { ...DARK, ao: 0.3 }, at(i, holes, R, hub - 0.0065))
    }
  }
  k.lathe(!near ? [[0.062, hub - 0.016], [0.001, hub + 0.012]] : [[0.066, hub - 0.04], [0.062, hub - 0.016], [0.031, hub - 0.012], [0.03, hub + 0.006], [0.026, hub + 0.011], [0.001, hub + 0.012]], side, X, near ? 15 : 20)
  if (near) {
    k.lathe([[0.022, hub + 0.0125], [0.001, hub + 0.0135]], GLOSS, X, 12)
    if (style !== 'aero') for (const i of range(5)) { const a = ((i + 0.5) / 5) * Math.PI * 2; k.rod([hub - 0.03, Math.cos(a) * 0.048, Math.sin(a) * 0.048], [hub - 0.008, Math.cos(a) * 0.048, Math.sin(a) * 0.048], 0.009, { ...STEEL, ao: 0.6 }, 6, 0.0085, false) }
    k.rod([lip - 0.03, -(rim - 0.03), 0.02], [lip + 0.004, -(rim - 0.034), 0.022], 0.0035, RUBBER, 5)
  }
  return k.wheel()
}

/** Spoke with a flat bevelled face towards +x and sides that run back. */
function blade(path: THREE.Vector3[], half: number[], thick: number, part: 'all' | 'face' | 'sides' = 'all') {
  const pos: number[] = [], idx: number[] = [], m = 6, X = new THREE.Vector3(1, 0, 0)
  path.forEach((p, i) => {
    const t = new THREE.Vector3().subVectors(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]).normalize(), s = new THREE.Vector3().crossVectors(t, X).normalize(), w = half[i]
    const sec = [[-w, -thick], [-w, -0.004], [-w * 0.62, 0], [w * 0.62, 0], [w, -0.004], [w, -thick]]
    for (const [a, b] of sec) { const v = p.clone().addScaledVector(s, a).addScaledVector(X, b); pos.push(v.x, v.y, v.z) }
  })
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < m - 1; j++) { if (part !== 'all' && (j > 0 && j < 4) !== (part === 'face')) continue; const a = i * m + j, b = a + 1, c = a + m, d = b + m; idx.push(a, b, c, b, d, c) }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  return flat
}
