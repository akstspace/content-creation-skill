// Shoes built from the outlines of their own pictures: the plan view gives the
// width, the side view the heights, and the pictures then land on the shape exactly. Foot space: ankle at the origin, toes
// along -z, ground 0.1 below. Modelled for the right foot, in millimetres.
import * as THREE from 'three'
import { Curve, ramp } from './sdf'
import { merge, mirror } from './mesh'

interface Spec {
  /** first of the four pictures, size of one view in pixels */
  layer: number; cell: [number, number]
  /** side view: pixel of toe and heel, of the ground, and mm per pixel upwards */
  side: { toe: number; heel: number; ground: number; up: number; x0: number }
  /** plan: pixel of toe and heel tip and of the middle line; [row, left, right] */
  plan: { toe: number; heel: number; mid: number; rows: number[][] }
  rear: { mid: number; ground: number; x: number; up: number; x0: number; y0: number }
  inner: { y0: number; ground: number; toe: number; heel: number }
  /** side view, [x, y] in pixels: underside, line where the upper starts, top of the upper */
  low: number[][]; join: number[][]; top: number[][]
  /** where along the foot the collar opens and closes, how far the sole stands out */
  open: [number, number]; rim: number; end: number
}
const TOE = -210, HEEL = 72, LEN = HEEL - TOE
const RUN: Spec = {
  layer: 0, cell: [631.5, 622.5], side: { toe: 646, heel: 1238, ground: 452, up: 0.42, x0: 631.5 },
  plan: { toe: 26, heel: 583, mid: 314, rows: [[26, 303, 330], [49, 266, 368], [73, 246, 386], [96, 232, 397], [120, 222, 405], [143, 214, 410], [167, 209, 412], [190, 207, 411], [213, 208, 408], [237, 212, 402], [260, 219, 394], [283, 225, 390], [330, 231, 390], [380, 232, 392], [410, 231, 396], [440, 229, 399], [470, 229, 400], [494, 231, 397], [518, 237, 392], [541, 248, 381], [563, 269, 361], [583, 298, 331]] },
  rear: { mid: 946, ground: 1159, x: 0.29, up: 0.262, x0: 631.5, y0: 622.5 }, inner: { y0: 622.5, ground: 1077, toe: 615, heel: 24 },
  low: [[646, 378], [652, 392], [665, 406], [690, 423], [720, 437], [760, 447], [810, 452], [900, 452], [1000, 452], [1100, 451], [1150, 448], [1190, 440], [1215, 430], [1230, 415], [1238, 385]],
  join: [[646, 352], [660, 366], [690, 379], [730, 387], [780, 391], [830, 391], [890, 384], [950, 372], [1010, 361], [1060, 354], [1110, 352], [1160, 350], [1200, 342], [1238, 330]],
  top: [[646, 350], [655, 336], [670, 326], [700, 317], [740, 307], [780, 297], [820, 280], [860, 260], [900, 240], [940, 216], [970, 188], [998, 165], [1015, 172], [1040, 226], [1065, 246], [1090, 250], [1120, 243], [1148, 216], [1172, 194], [1190, 193], [1204, 204], [1238, 230]],
  open: [-45, 42], rim: 5.5, end: 60,
}
const RIDE: Spec = {
  layer: 4, cell: [646, 609], side: { toe: 665, heel: 1274, ground: 453, up: 0.44, x0: 646 },
  plan: { toe: 22, heel: 593, mid: 319, rows: [[22, 306, 337], [46, 273, 373], [70, 258, 388], [94, 247, 398], [118, 238, 406], [141, 231, 411], [165, 227, 413], [189, 224, 414], [213, 225, 412], [237, 228, 409], [260, 231, 405], [284, 234, 402], [330, 236, 398], [380, 239, 397], [410, 241, 396], [450, 242, 396], [490, 243, 395], [515, 246, 392], [541, 256, 382], [567, 271, 368], [593, 306, 335]] },
  rear: { mid: 962, ground: 1166, x: 0.262, up: 0.232, x0: 646, y0: 609 }, inner: { y0: 609, ground: 1049, toe: 627, heel: 17 },
  low: [[665, 392], [672, 404], [700, 420], [740, 432], [790, 445], [850, 452], [900, 450], [960, 444], [1020, 438], [1080, 434], [1130, 433], [1160, 436], [1172, 441], [1235, 441], [1245, 430], [1262, 412], [1274, 380]],
  join: [[665, 386], [690, 403], [740, 418], [800, 431], [860, 438], [930, 433], [1000, 426], [1060, 420], [1120, 418], [1180, 420], [1240, 420], [1274, 404]],
  top: [[665, 378], [672, 352], [688, 337], [720, 331], [760, 328], [800, 318], [840, 298], [880, 274], [920, 250], [960, 227], [1000, 205], [1038, 190], [1052, 202], [1070, 245], [1100, 275], [1140, 288], [1180, 280], [1205, 255], [1226, 226], [1240, 218], [1274, 228]],
  open: [-43, 46], rim: 1.5, end: 70,
}

/** Rows of points turned into a smooth skin. */
function sections(rows: number[][][], shut = false) {
  const n = rows[0].length, p: number[] = [], i: number[] = []
  for (const r of rows) for (const q of r) p.push(...q)
  for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < n - (shut ? 0 : 1); b++) { const c = (b + 1) % n, q = a * n; i.push(q + b, q + c, q + n + c, q + b, q + n + c, q + n + b) }
  const g = new THREE.BufferGeometry()
  g.setIndex(i); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals()
  return g
}

function shoe(s: Spec, flex: boolean) {
  const U = (z: number) => (z - TOE) / LEN, along = (z: number) => s.side.toe + U(z) * (s.side.heel - s.side.toe)
  const height = (rows: number[][]) => { const c = new Curve(rows.map(([x, y]) => [x, (s.side.ground - y) * s.side.up - 100]), 128); return (z: number) => c.soft(along(z), 0) }
  const low = height(s.low), join = height(s.join), top = height(s.top)
  const k = LEN / (s.plan.heel - s.plan.toe), plan = new Curve(s.plan.rows.map(([y, l, r]) => [TOE + (y - s.plan.toe) * k, (l - s.plan.mid) * k, (r - s.plan.mid) * k]), 128)
  /** Half width on either side; the last few millimetres round off to nothing. */
  const wide = (z: number, side: number, from: number, to: number) => { const e = Math.min(1, Math.max(0, z - from) / 9) , f = Math.min(1, Math.max(0, to - z) / 12); return plan.soft(z, side > 0 ? 1 : 0) * Math.sqrt(1 - (1 - e) ** 2) * Math.sqrt(1 - (1 - f) ** 2) }
  const stations = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return a + (b - a) * (t - Math.sin(t * Math.PI * 2) / (Math.PI * 2) * 0.72) })

  // Sole: flat underneath, sides that swell a little.
  const sole = sections(stations(TOE, HEEL, 30).map((z) => {
    const B = low(z), J = Math.max(join(z), B + 2), h = J - B, half = (d: number) => [[0.5, 0], [0.86, 0], [0.955, 0.1], [1, 0.36], [0.985, 0.72], [0.95, 1], [0.8, 1.05]].map(([x, y]) => [wide(z, d, TOE, HEEL) * x, B + y * h, z])
    return [...half(-1).reverse(), ...half(1)]
  }), true)

  // Upper: closed over the toes, and from the ankle back a wall with a padded, rolled-in rim.
  const inset = s.rim, first = TOE + 3, dome = (z: number) => 2.4 - 0.4 * ramp(-150, -80, z)
  /** The top curves down to nothing at toe and heel like the outline does. */
  const crown = (z: number) => { const a = Math.min(1, Math.max(0, (z - first) / 11)), b = Math.min(1, Math.max(0, (s.end - z) / 11)), J = join(z); return J + (top(z) - J) * Math.sqrt(1 - (1 - a) ** 2) * Math.sqrt(1 - (1 - b) ** 2) }
  const roof = (x: number, z: number) => { const w = Math.max(1, Math.abs(wide(z, x, first, s.end)) - inset), p = dome(z), J = join(z); return J + (crown(z) - J) * Math.max(0, 1 - Math.min(1, Math.abs(x) / w) ** p) ** (1 / p) }
  const upper = sections(stations(first, s.end, 38).map((z) => {
    const J = join(z) - 1, T = crown(z), o = ramp(s.open[0] - 8, s.open[0] + 7, z) * ramp(s.open[1] + 6, s.open[1] - 5, z), p = dome(z), K = 13
    const half = (d: number) => Array.from({ length: K }, (_, i) => {
      const w = Math.sign(d) * Math.max(0.4, Math.abs(wide(z, d, first, s.end)) - inset), f = i / (K - 1), a = (f * Math.PI) / 2
      const shut = [w * Math.cos(a) ** (2 / p), J + (T - J) * Math.sin(a) ** (2 / p)]
      const rim = w * 0.93, u = f / 0.62, v = (f - 0.62) / 0.38, r = Math.min(4.5, Math.abs(rim) * 0.2) * Math.sign(d)
      const open = f < 0.62 ? [w + (rim - w) * u ** 2, J + (T - 4 - J) * u] : v < 0.6 ? [rim - r + r * Math.cos((v / 0.6) * Math.PI), T - 4 + 4 * Math.sin((v / 0.6) * Math.PI)] : [(rim - 2 * r) * (1 - ((v - 0.6) / 0.4) ** 3), T - 4 - 34 * Math.min(1, (v - 0.6) / 0.28)]
      return [shut[0] + (open[0] - shut[0]) * o, shut[1] + (open[1] - shut[1]) * o, z]
    })
    return [...half(1), ...half(-1).reverse().slice(1)]
  }))

  const parts = [paint(sole), paint(upper)]
  if (flex) {
    const at = (px: number, py: number, lift: number) => { const x = (px - s.plan.mid) * k, z = TOE + (py - s.plan.toe) * k; return new THREE.Vector3(x, Math.max(roof(x, z), roof(0, z) - 24) + lift, z) }
    const lace = (pts: [number, number, number][], r = 2.3) => {
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => at(...q)), false, 'centripetal'), pts.length * 3, r, 5)
      return paint(g, 0xe4e0d4)
    }
    for (const y of [206, 244, 282]) { parts.push(lace([[264, y + 2, 0.5], [285, y, 1.6], [316, y - 4, 1.8], [345, y, 1.6], [367, y + 2, 0.5]])); for (const d of [-1, 1]) parts.push(lace([[316 - d * 47, y + 6, 0.8], [316, y + 19, d > 0 ? 3.4 : 1.6], [316 + d * 47, y + 33, 0.8]])) }
    for (const d of [-1, 1]) {
      const m = (x: number) => 316 + d * (x - 316)
      parts.push(lace([[m(316), 326, 5], [m(338), 317, 9], [m(366), 311, 11], [m(396), 314, 8], [m(408), 325, 5], [m(394), 337, 5], [m(364), 337, 6], [m(336), 331, 5], [m(318), 328, 4]]))
      parts.push(lace([[m(318), 330, 4], [m(338), 340, 4], [m(364), 352, 3.5], [m(384), 366, 3], [m(395), 382, 2.4]]))
    }
    parts.push(paint(new THREE.SphereGeometry(5, 10, 8).scale(1, 0.75, 0.9).translate(...at(316, 327, 4.5).toArray()), 0xe4e0d4))
  } else for (const [px, py] of [[917, 310], [1018, 267]]) {
    // Ratchet dials on the outer side.
    const z = TOE + ((px - s.side.toe) / (s.side.heel - s.side.toe)) * LEN, y = (s.side.ground - py) * s.side.up - 100, w = wide(z, 1, first, s.end) - inset, J = join(z), p = dome(z), x = w * Math.max(0, 1 - ((y - J) / (top(z) - J)) ** p) ** (1 / p)
    const m = new THREE.Matrix4().makeRotationZ(-1.02).setPosition(x + 1, y + 1, z)
    parts.push(paint(new THREE.LatheGeometry([[0, 9.5], [9, 9.5], [11, 8.8], [12.2, 7.2], [13.4, 7], [13.6, 1], [14.6, 0], [14.6, -4]].reverse().map(([a, b]) => new THREE.Vector2(a, b)), 28).applyMatrix4(m), 0x1a1b1d))
  }
  return merge(parts)

  function paint(g: THREE.BufferGeometry, color?: number) {
    g.deleteAttribute('uv')
    if (g.index!.array instanceof Uint16Array) g.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index!.array), 1))
    const pos = g.attributes.position.array as Float32Array, nor = g.attributes.normal.array, n = pos.length / 3, up = new Float32Array(n * 4), back = new Float32Array(n * 4), plain = new Float32Array(n * 4), bone = new Uint16Array(n * 4), wt = new Float32Array(n * 4), c = new THREE.Color(color ?? 0x1b1c1d)
    const [cw, ch] = s.cell, I = s.inner
    for (let i = 0; i < n; i++) {
      const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], h = (y + 100) / s.side.up, u = U(z), out = nor[i * 3] > 0
      const sx = out ? along(z) - s.side.x0 : I.toe + (I.heel - I.toe) * u, sy = out ? s.side.ground - h : I.ground - I.y0 - h
      up.set([(s.plan.mid + x / k) / cw, 1 - (s.plan.toe + (z - TOE) / k) / ch, sx / cw, 1 - sy / ch], i * 4)
      back.set([(s.rear.mid - s.rear.x0 + x / s.rear.x) / cw, 1 - (s.rear.ground - s.rear.y0 - (y + 100) / s.rear.up) / ch, s.layer, out ? 1 : -1], i * 4)
      plain.set([c.r, c.g, c.b, color !== undefined ? 1 : ramp(-0.55, -0.85, nor[i * 3 + 1])], i * 4)
      // The toes bend at the ball of the foot.
      const t = flex ? (-118 - z) / 26 : -1, q = ramp(1, 0, Math.abs(t))
      bone.set([0, 1, 2, 0], i * 4); wt.set([t < 0 ? 1 - q : 0, q, t > 0 ? 1 - q : 0, 0], i * 4)
      for (let e = 0; e < 3; e++) pos[i * 3 + e] /= 1000
    }
    for (const [name, a] of [['up2', up], ['back2', back], ['plain', plain], ['skinWeight', wt]] as const) g.setAttribute(name, new THREE.BufferAttribute(a, 4))
    g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4))
    return g
  }
}
const made = new Map<string, THREE.BufferGeometry>()
/** Bones: foot, half-way, toes. */
export function shoeGeometry(kind: 'run' | 'ride', side: 1 | -1): THREE.BufferGeometry {
  const key = kind + side
  let g = made.get(key)
  if (!g) { g = side > 0 ? shoe(kind === 'run' ? RUN : RIDE, kind === 'run') : mirror(shoeGeometry(kind, 1)); made.set(key, g) }
  return g
}
/** Where the toes hinge, in foot space. */
export const BALL = -0.118
