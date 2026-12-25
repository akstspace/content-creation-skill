import * as THREE from 'three'
import type { Finish } from '../kit'
import type { Picture } from './atlas'
import { canopy, crate, leaves } from './cafe'
import { ALU, BLACK, BRASS, CREAM, GALV, GREY_WOOD, HOLE, RUBBER, STEEL, WHITE, enamel, plastic, type Recipe } from './finishes'
import { StreetKit, at, front, type P3 } from './kit'

const bulbGlow: Finish = { color: 0xffe0ae, rough: 0.2, glow: 1 }
/** Bare bulb on a wire */
export const bulb = (k: StreetKit, x: number, y: number, z: number, wire: number) => { k.ball(0.032, bulbGlow, x, y, z, 1, 1.25, 1, 12); if (!k.far) k.post(0.014, 0.012, y + 0.03, y + 0.075, BLACK, x, z, 12).tube([[x, y + 0.07, z], [x, y + 0.07 + wire, z]], 0.003, BLACK, 1, 5) }

/** Heaped goods: a picture over a lumpy surface, repeated `reps` times each way to get the size right */
export function heap(k: StreetKit, n: Picture, w: number, d: number, m: THREE.Matrix4, { lump = 0.02, cells = 5, rise = 0.03, reps = 1 } = {}) {
  const N = k.far ? 1 : Math.ceil((k.mid ? 7 : 16) / reps), R = k.far ? 1 : reps
  for (let a = 0; a < R; a++) for (let b = 0; b < R; b++) {
    const g = new THREE.PlaneGeometry(w / R, d / R, N, N).rotateX(-Math.PI / 2).translate(((a + 0.5) / R - 0.5) * w, 0, ((b + 0.5) / R - 0.5) * d), p = g.attributes.position
    if (!k.far) for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, v = p.getZ(i) / d; p.setY(i, Math.abs(Math.sin((u + 0.5) * Math.PI * cells) * Math.sin((v + 0.5) * Math.PI * cells * 0.8)) * lump + (1 - 4 * u * u) * (1 - 4 * v * v) * rise) }
    g.computeVertexNormals()
    k.pic(n, g, { rough: 0.5 }, m, [0.03, 0.03, 0.94, 0.94])
  }
}
/** Fruit laid by hand in a crate: staggered rows, a few on top. */
export function fruit(k: StreetKit, m: THREE.Matrix4, w: number, d: number, r: number, colors: number[], shape: P3 = [1, 0.94, 1], pic: Picture = 'oranges') {
  if (k.far) { k.add(new THREE.BoxGeometry(w, 0.05, d), { color: colors[0], rough: 0.5 }, m); return }
  if (k.mid) { heap(k, pic, w, d, m, { lump: r * 0.8, rise: r, cells: 4, reps: 1 }); return }
  heap(k, pic, w, d, m, { lump: 0, rise: 0 })
  const nx = Math.floor(w / (r * 2.02)), nz = Math.floor(d / (r * 2.02))
  for (const top of [0, 1]) for (let i = 0; i < nx - top; i++) for (let j = 0; j < nz - top; j++) {
    if (top && k.rnd() < 0.45) continue
    const x = (i - (nx - 1 - top) / 2) * r * 2.02 + (k.rnd() - 0.5) * 0.006, z = (j - (nz - 1 - top) / 2) * r * 2.02 + (k.rnd() - 0.5) * 0.006, s = 0.93 + k.rnd() * 0.12
    const t = m.clone().multiply(at(x, r * 0.35 + top * r * 1.35, z, k.rnd() * 6, k.rnd() * 6, k.rnd() * 0.9, s))
    k.add(new THREE.SphereGeometry(r, 8, 5).scale(...shape), { color: colors[Math.floor(k.rnd() * colors.length)], rough: 0.34 + k.rnd() * 0.12 }, t).add(new THREE.CircleGeometry(r * 0.13, 6).rotateX(-Math.PI / 2).translate(0, r * shape[1] * 1.004, 0), { color: 0x4c5a2a, rough: 0.8 }, t)
  }
}
export function bananas(k: StreetKit, m: THREE.Matrix4, n: number, w: number, d: number) {
  if (k.far) { k.add(new THREE.BoxGeometry(w, 0.06, d), { color: 0xe9c22e, rough: 0.5 }, m); return }
  if (k.mid) { heap(k, 'bananas', w, d, m, { lump: 0.03, rise: 0.05, cells: 4 }); return }
  for (let b = 0; b < n; b++) {
    const o = k.sub(), c = [0xeec52c, 0xe5bb2a, 0xd9b838][b % 3]
    for (let f = 0; f < 6; f++) {
      const a = (f - 2.5) * 0.2, pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8, q = t * 1.5; return new THREE.Vector3(Math.sin(a) * (0.02 + Math.sin(q) * 0.15), 0.02 + (1 - Math.cos(q)) * 0.03 + (f % 2) * 0.012, Math.cos(a) * (0.02 + Math.sin(q) * 0.15) - 0.07) })
      o.sweep(pts, (t) => 0.0175 * Math.pow(Math.sin(Math.min(1, t * 1.1 + 0.12) * Math.PI * 0.94), 0.42) + 0.001, { color: c, rough: 0.42 }, 7)
      const e = pts[8]; o.ball(0.0065, { color: 0x3a2c18, rough: 0.8 }, e.x, e.y, e.z, 1, 1, 1, 6)
    }
    o.ball(0.017, { color: 0x6b5a26, rough: 0.8 }, 0, 0.03, -0.06, 1, 1, 1.3, 8)
    k.include(o, m.clone().multiply(at(((b % 3) - 1) * w * 0.3 + (k.rnd() - 0.5) * 0.03, 0.02 + Math.floor(b / 3) * 0.028, (Math.floor(b / 3) - 0.4) * d * 0.32, 0, (k.rnd() - 0.5) * 0.7 + (b % 2) * 0.5)))
  }
}
const tag = (k: StreetKit, n: Picture, m: THREE.Matrix4) => { if (k.fine) k.add(new THREE.CylinderGeometry(0.002, 0.002, 0.14, 5).translate(0, -0.07, 0.003), GREY_WOOD, m).card(n, 0.11, 0.078, m.clone().multiply(at(0, 0.03, 0)), WHITE).card(n, 0.11, 0.078, m.clone().multiply(at(0, 0.03, -0.001, 0, Math.PI)), WHITE) }

/** Striped canvas sloping to the street from z0,y0 down to z1,y1, with a scalloped valance. Without `color` the stripes take the instance colour. */
export function awning(k: StreetKit, w: number, z0: number, y0: number, z1: number, y1: number, stripes = 12, color?: number) {
  const n = k.far ? Math.min(6, stripes) : stripes, a = Math.atan2(y0 - y1, z0 - z1), L = Math.hypot(y0 - y1, z0 - z1), s = w / n
  for (let i = 0; i < n; i++) {
    const f: Finish = i % 2 ? { color: 0xeee6d4, rough: 0.88 } : { color: color ?? 0xffffff, rough: 0.88, paint: color === undefined }, x = (i - (n - 1) / 2) * s
    if (k.far) { const m = at(x, (y0 + y1) / 2, (z0 + z1) / 2, -a); k.rank = 5; k.add(new THREE.PlaneGeometry(s, L).rotateX(-Math.PI / 2), f, m).add(new THREE.PlaneGeometry(s, L).rotateX(Math.PI / 2), f, m).add(new THREE.PlaneGeometry(s, 0.18).rotateY(Math.PI), f, at(x, y1 - 0.08, z1)); k.rank = 1; continue }
    const g = new THREE.PlaneGeometry(s, L, k.mid ? 1 : 2, k.mid ? 3 : 8).rotateX(-Math.PI / 2), p = g.attributes.position
    for (let j = 0; j < p.count; j++) { const t = p.getZ(j) / L + 0.5; p.setY(j, -Math.sin(t * Math.PI) * 0.035 + Math.cos((p.getX(j) / s) * Math.PI) * 0.004) }
    const under = g.clone(), ix = under.index!
    for (let j = 0; j < ix.count; j += 3) { const q = ix.getX(j); ix.setX(j, ix.getX(j + 2)); ix.setX(j + 2, q) }
    g.computeVertexNormals(); under.computeVertexNormals()
    const m = at(x, (y0 + y1) / 2, (z0 + z1) / 2, -a)
    k.add(g, f, m).add(under.translate(0, -0.004, 0), f, m)
    const v = new THREE.Shape(); v.moveTo(-s / 2, 0); v.lineTo(-s / 2, -0.13); v.absarc(0, -0.13, s / 2, Math.PI, 0, false); v.lineTo(s / 2, 0)
    k.extrude(v, 0.004, 0, f, at(x, y1 + 0.005, z1 - 0.002, 0.05), 8)
  }
}

/** Bicycle wheel, 0.6 m across, on an axle along y */
export function wheel(k: StreetKit, m: THREE.Matrix4) {
  k.rank = 8
  k.add(new THREE.TorusGeometry(0.275, 0.021, k.far ? 3 : k.mid ? 4 : 8, k.far ? 8 : k.mid ? 16 : 34).rotateX(Math.PI / 2), RUBBER, m)
  k.rank = 1
  if (!k.far) k.add(new THREE.TorusGeometry(0.252, 0.011, k.mid ? 3 : 5, k.mid ? 14 : 30).rotateX(Math.PI / 2), STEEL, m).turn([[0, -0.03], [0.02, -0.03], [0.02, 0.03], [0, 0.03]], STEEL, { m, seg: 14 })
  if (!k.far) for (let i = 0; i < (k.mid ? 8 : 20); i++) { const a = (i / (k.mid ? 8 : 20)) * 6.2832, b = a + (i % 2 ? 0.5 : -0.5); k.sweep([new THREE.Vector3(Math.sin(b) * 0.018, (i % 4 < 2 ? 1 : -1) * 0.024, Math.cos(b) * 0.018).applyMatrix4(m), new THREE.Vector3(Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25).applyMatrix4(m)], k.mid ? 0.002 : 0.0013, STEEL, 3) }
}
/** Moulded stool with a square seat, 44 cm high */
export function stool(k: StreetKit, m: THREE.Matrix4, color = 0x2f66b0) {
  const c = plastic(color, 0.4)
  if (k.far) { k.rank = 3; k.add(new THREE.BoxGeometry(0.28, 0.03, 0.28).translate(0, 0.43, 0), c, m); for (const s of [-1, 1]) k.add(new THREE.PlaneGeometry(0.3, 0.42).rotateY(s > 0 ? 0 : Math.PI).translate(0, 0.21, s * 0.14), c, m); k.rank = 1; return }
  k.add(new THREE.CylinderGeometry(0.196, 0.215, 0.02, 4, 1).rotateY(Math.PI / 4).translate(0, 0.44, 0), c, m).add(new THREE.CylinderGeometry(0.03, 0.03, 0.002, 12).translate(0, 0.4505, 0), HOLE, m)
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(new THREE.CylinderGeometry(0.022, 0.028, 0.45, 4).rotateY(Math.PI / 4).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, -sx * 0.09, -sz * 0.09, 0, 0)).translate(sx * 0.15, 0.22, sz * 0.15), c, m)
  for (let i = 0; i < 4; i++) k.add(new THREE.BoxGeometry(0.27, 0.05, 0.008).translate(0, 0.405, 0.139), c, m.clone().multiply(at(0, 0, 0, 0, i * 1.5708))).add(new THREE.BoxGeometry(0.3, 0.035, 0.008).translate(0, 0.16, 0.162), c, m.clone().multiply(at(0, 0, 0, 0, i * 1.5708)))
}

/** Buckets of cut flowers on three steps */
function flowers(k: StreetKit, w: number, P: Finish) {
  const kinds: [number[], number][] = [[[0xd8242c, 0xe23a3a, 0xb81c28], 0], [[0xf2c21c, 0xf7d44a, 0xe8ae14], 0], [[0xe88ab0, 0xf0a8c4, 0xd86a98], 1], [[0xf3efe4, 0xfaf7ee, 0xe6dfcc], 1], [[0x7a3f9a, 0x8f58ae, 0x64307f], 0], [[0xf07a1c, 0xf59436, 0xe0661a], 2]]
  for (const [y, z] of [[0.3, -0.42], [0.62, 0.02], [0.92, 0.42]] as const) { k.box(w, 0.025, 0.42, 0.004, GREY_WOOD, 0, y - 0.013, z); if (!k.far) for (const x of [-w / 2 + 0.06, 0, w / 2 - 0.06]) k.box(0.04, y - 0.025, 0.3, 0.003, GREY_WOOD, x, (y - 0.025) / 2, z) }
  for (let i = 0; i < 21; i++) {
    const row = Math.floor(i / 7), x = ((i % 7) - 3) * 0.32 + (row % 2) * 0.03, [y, z] = [[0.3, -0.42], [0.62, 0.02], [0.92, 0.42]][row], [cols, kind] = kinds[(i * 5 + row * 2) % 6], bucket = [0x2a2c2e, 0x7f8f86, 0x3f5a4a][(i + row) % 3], m = at(x, y, z)
    k.turn([[0, 0], [0.085, 0], [0.115, 0.23], [0.121, 0.236], [0.112, 0.238]], plastic(bucket, 0.5), { m, seg: 18 })
    if (k.far) { k.rank = 4; k.add(new THREE.SphereGeometry(0.15, 5, 3).scale(1, 0.8, 1).translate(0, 0.4, 0), { color: cols[0], rough: 0.8 }, m); k.rank = 1; continue }
    k.add(new THREE.CircleGeometry(0.11, 12).rotateX(-Math.PI / 2).translate(0, 0.21, 0), { color: 0x1f2c1a, rough: 0.9 }, m)
    leaves(k, k.mid ? 12 : 40, k.mid ? 0.07 : 0.045, [0x4f7a36, 0x3d6a2c], () => { const a = k.rnd() * 6.28, r = 0.05 + k.rnd() * 0.1; return { p: new THREE.Vector3(x + Math.sin(a) * r, y + 0.24 + k.rnd() * 0.14, z + Math.cos(a) * r), n: new THREE.Vector3(Math.sin(a), 0.5, Math.cos(a)).normalize() } })
    for (let j = 0, n = k.mid ? 5 : 13; j < n; j++) { // heads: tulip cups, daisies, dahlias
      const a = j * 2.4, r = 0.15 * Math.sqrt((j + 0.3) / n), h = y + 0.46 - r * r * 4 + k.rnd() * 0.04, c: Finish = { color: cols[j % 3], rough: 0.6 }, q = at(x + Math.sin(a) * r, h, z + Math.cos(a) * r, Math.cos(a) * r * 3, 0, -Math.sin(a) * r * 3)
      if (kind === 0) k.turn([[0.004, -0.004], [0.018, 0.006], [0.021, 0.022], [0.016, 0.04], [0.008, 0.05]], c, { m: q, seg: 7 })
      else k.add(new THREE.SphereGeometry(kind === 1 ? 0.024 : 0.03, 7, 4, 0, 6.3, 0, 1.8).scale(1, kind === 1 ? 0.5 : 0.8, 1), c, q)
      if (k.fine && kind === 1) k.add(new THREE.CircleGeometry(0.008, 6).rotateX(-Math.PI / 2).translate(0, 0.0125, 0), { color: 0xe8b41c, rough: 0.8 }, q)
      if (k.fine && j % 2) k.sweep([new THREE.Vector3(x + Math.sin(a) * r * 0.5, y + 0.22, z + Math.cos(a) * r * 0.5), new THREE.Vector3(x + Math.sin(a) * r, h, z + Math.cos(a) * r)], 0.0025, { color: 0x5a8038, rough: 0.7 }, 3)
    }
    if (k.fine && i % 4 === 1) tag(k, (['price-1', 'price-2', 'price-3'] as const)[i % 3], at(x, y + 0.27, z - 0.12, 0, Math.PI + 0.1))
  }
  void P
}

/** Market stall under a striped awning: fruit in two rows of tilted crates, or buckets of flowers. */
const stall: Recipe = { swap: 30, cull: 200, shapes: 2, make(k, _l, shape) {
  const w = 2.3, P = { ...GALV, color: 0x8f9597 }
  for (const x of [-1, 1]) {
    k.pipe([[x * (w / 2 + 0.03), 0, 0.55], [x * (w / 2 + 0.03), 2.5, 0.55], [x * (w / 2 + 0.03), 2.08, -0.85]], 0.018, P, 0.05, 12).pipe([[x * (w / 2 + 0.03), 0, -0.5], [x * (w / 2 + 0.03), 2.19, -0.5]], 0.018, P, 0.03, 12)
    k.tube([[x * (w / 2 + 0.03), 0.42, -0.5], [x * (w / 2 + 0.03), 0.42, 0.55]], 0.014, P, 1, 10)
    for (const z of [-0.5, 0.55]) k.turn([[0, 0], [0.045, 0], [0.045, 0.006], [0.022, 0.012], [0.022, 0.05]], P, { x: x * (w / 2 + 0.03), z, seg: 18 })
  }
  k.tube([[-w / 2, 2.5, 0.55], [w / 2, 2.5, 0.55]], 0.016, P, 1, 10).tube([[-w / 2, 2.08, -0.85], [w / 2, 2.08, -0.85]], 0.016, P, 1, 10).tube([[-w / 2, 2.19, -0.5], [w / 2, 2.19, -0.5]], 0.012, P, 1, 8)
  awning(k, w + 0.16, 0.6, 2.535, -0.92, 2.08)
  if (k.fine) k.grit(3, 1.2, 0, -0.5).grit(3, 1.2, 0, 0.5)
  if (shape) { flowers(k, w, P); bulb(k, -0.6, 1.92, -0.3, 0.27); bulb(k, 0.6, 1.92, -0.3, 0.27); return }
  // Boards the crates lean on
  const lo = 0.36, hi = 0.28
  k.box(w, 0.024, 0.44, 0.004, GREY_WOOD, 0, 0.56, -0.38, -lo).box(w, 0.024, 0.44, 0.004, GREY_WOOD, 0, 0.86, 0.05, -hi).box(w, 0.03, 0.36, 0.004, GREY_WOOD, 0, 0.98, 0.42)
  for (const [y, z] of [[0.5, -0.5], [0.72, -0.12], [0.94, 0.3]]) k.tube([[-w / 2, y, z], [w / 2, y, z]], 0.014, P, 1, 8)
  if (!k.far) { // Green cloth pinned along the front, in folds
    const g = new THREE.PlaneGeometry(w, 0.4, k.mid ? 30 : 90, k.mid ? 1 : 2), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / 0.4; p.setZ(i, Math.sin(p.getX(i) * 34 + Math.sin(p.getX(i) * 7) * 2) * 0.014 * (0.3 + t)) }
    g.computeVertexNormals(); k.add(g, { color: 0x2c5a3a, rough: 0.92 }, front(0, 0.29, -0.6))
  } else k.box(w, 0.4, 0.02, 0, { color: 0x2c5a3a, rough: 0.92 }, 0, 0.29, -0.6)
  const cw = 0.53, row = (y: number, z: number, tilt: number, fill: ((m: THREE.Matrix4) => void)[]) => fill.forEach((f, i) => { const m = at((1.5 - i) * (cw + 0.035), y, z, -tilt, (k.rnd() - 0.5) * 0.02); crate(k, m, cw, 0.38, 0.13); f(m.clone().multiply(at(0, 0.085, 0))); tag(k, (['price-1', 'price-2', 'price-3'] as const)[i % 3], m.clone().multiply(at(0.06, 0.24, 0.09)).multiply(at(0, 0, 0, tilt - 0.15, Math.PI + 0.1))) })
  row(0.59, -0.385, lo, [
    (m) => fruit(k, m, 0.49, 0.34, 0.039, [0xef8a1d, 0xf19423, 0xe97f18]), (m) => heap(k, 'strawberries', 0.5, 0.35, m, { lump: 0.012, cells: 9, reps: 2 }),
    (m) => fruit(k, m, 0.49, 0.34, 0.037, [0xb4242a, 0xa51d26, 0xc0392f, 0xb8452f], [1, 0.9, 1], 'apples'), (m) => heap(k, 'lettuce', 0.52, 0.37, m, { lump: 0.05, cells: 3, rise: 0.05 })])
  row(0.885, 0.05, hi, [
    (m) => bananas(k, m, 7, 0.5, 0.36), (m) => fruit(k, m, 0.49, 0.34, 0.034, [0xcf2f1f, 0xd63a24], [1, 0.82, 1], 'tomatoes'),
    (m) => heap(k, 'grapes', 0.5, 0.35, m, { lump: 0.03, cells: 4, rise: 0.04, reps: 2 }), (m) => fruit(k, m, 0.5, 0.36, 0.043, [0xeaa52a, 0xe8b33a, 0xdc8b2c], [0.86, 0.8, 1.25], 'mangoes')])
  // Behind: scale, paper bags, peppers in a box, lamps
  k.box(0.26, 0.09, 0.26, 0.014, plastic(0xe2e0d8), -0.7, 1.04, 0.43).box(0.3, 0.012, 0.24, 0.005, STEEL, -0.7, 1.105, 0.43).box(0.2, 0.05, 0.006, 0.002, { color: 0x162018, rough: 0.2 }, -0.7, 1.045, 0.298)
  crate(k, at(0.72, 0.995, 0.43), 0.46, 0.32, 0.16); heap(k, 'peppers', 0.43, 0.29, at(0.72, 1.12, 0.43), { lump: 0.035, cells: 4 })
  if (!k.far) for (let i = 0; i < 6; i++) k.box(0.18, 0.004, 0.26, 0, { color: 0xb59468, rough: 0.9 }, 0.05 + k.rnd() * 0.02, 1.0 + i * 0.006, 0.42 + k.rnd() * 0.02, 0, k.rnd() * 0.3)
  bulb(k, -0.6, 1.92, -0.3, 0.27); bulb(k, 0.6, 1.92, -0.3, 0.27)
  crate(k, at(1.52, 0, 0.18, 0, 0.1), 0.52, 0.36, 0.2); crate(k, at(1.53, 0.205, 0.17, 0, -0.04), 0.52, 0.36, 0.2); fruit(k, at(1.53, 0.35, 0.17, 0, -0.04), 0.48, 0.32, 0.039, [0xef8a1d, 0xf19423])
} }

/** Green city kiosk: open hatch over a counter, magazines on every surface, cornice and lantern roof. */
const kiosk: Recipe = { swap: 42, cull: 280, local: ['fr', 'it', 'es', 'gr', 'tr', 'cn', 'br'], make(k, land) {
  const f = enamel(land === 'br' ? 0xa9aeb0 : 0x1f4234, 0.4), g2 = enamel(land === 'br' ? 0xc3c7c8 : 0x2a5443, 0.42), gold = { color: 0xb79247, rough: 0.35, metal: 0.8 }, w = 2.7, d = 1.7, H = 2.45
  k.box(w + 0.06, 0.14, d + 0.06, 0.012, { ...f, color: 0x15291f }, 0, 0.07, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(0.12, H, 0.12, 0.01, f, x * (w / 2 - 0.05), H / 2, z * (d / 2 - 0.05)); if (!k.far) k.box(0.06, H - 0.5, 0.13, 0.006, g2, x * (w / 2 - 0.05), H / 2 + 0.05, z * (d / 2 - 0.05)) }
  k.box(w - 0.1, H - 0.1, 0.04, 0.004, f, 0, H / 2, d / 2 - 0.04)
  for (const s of [-1, 1]) {
    k.box(0.04, H - 0.1, d - 0.1, 0.004, f, s * (w / 2 - 0.04), H / 2, 0)
    // Side: framed posters above a panelled skirt
    for (const [z, p] of [[-0.36, s < 0 ? 'poster-1' : 'poster-5'], [0.36, s < 0 ? 'poster-3' : 'poster-2']] as [number, Picture][]) {
      k.box(0.03, 1.02, 0.7, 0.008, gold, s * (w / 2 - 0.017), 1.5, z).card(p, 0.64, 0.96, at(s * (w / 2 + 0.0), 1.5, z, 0, (s * Math.PI) / 2), { rough: 0.4 })
      if (!k.far) k.box(0.03, 0.56, 0.66, 0.012, g2, s * (w / 2 - 0.017), 0.52, z)
    }
  }
  k.box(1.1, 2.0, 0.03, 0.006, g2, 0.3, 1.16, d / 2 - 0.015).box(0.04, 0.14, 0.05, 0.008, BRASS, -0.17, 1.1, d / 2 + 0.01)
  k.card('scribble', 0.6, 0.42, at(0.42, 1.0, d / 2 + 0.0015), g2).card('stickers', 0.36, 0.25, at(-0.75, 1.35, d / 2 - 0.0185), f).card('torn', 0.5, 0.36, at(-0.85, 0.85, d / 2 - 0.0185), f)
  // Front: counter, skirt with a sloping rack, hatch
  const zf = -d / 2 + 0.06
  k.box(w - 0.2, 0.8, 0.04, 0.004, f, 0, 0.5, zf).box(w - 0.12, 0.045, 0.5, 0.01, { ...GREY_WOOD, color: 0x6d4a30, rough: 0.4 }, 0, 0.93, zf - 0.08)
  k.box(w - 0.1, 0.05, 0.05, 0.008, f, 0, 2.12, zf)
  const R = at(0, 0.54, zf - 0.13, 0.2)
  k.add(new THREE.BoxGeometry(w - 0.3, 0.68, 0.02), BLACK, R).pic('magazines', new THREE.PlaneGeometry(w - 0.34, 0.64).rotateY(Math.PI), { rough: 0.25 }, R.clone().multiply(at(0, 0, -0.0125)), [0, 0.602, 1, 0.398])
  if (!k.far) for (let i = 0; i < 4; i++) k.sweep([new THREE.Vector3(-w / 2 + 0.16, 0.24 + i * 0.2, zf - 0.215 + i * 0.041), new THREE.Vector3(w / 2 - 0.16, 0.24 + i * 0.2, zf - 0.215 + i * 0.041)], 0.005, STEEL, 6)
  // Inside: lit magazine wall, shelves at the sides, ceiling light, a till
  k.card('magazines', w - 0.24, 1.22, front(0, 1.55, 0.1), { rough: 0.35, glow: 1.3 }, [0, 0.18, 1, 0.62])
  for (const s of [-1, 1]) k.card('magazines', 0.8, 1.2, at(s * (w / 2 - 0.07), 1.55, -0.32, 0, (-s * Math.PI) / 2), { rough: 0.35, glow: 1.2 }, [0.1, 0.18, 0.42, 0.62])
  k.box(w - 0.2, 0.02, 0.95, 0, { color: 0xe8e2d2, rough: 0.8 }, 0, 2.2, -0.35).box(1.4, 0.03, 0.12, 0.006, { color: 0xfff0d6, rough: 0.4, glow: 0.8 }, 0, 2.18, -0.35)
  k.box(0.3, 0.16, 0.24, 0.02, plastic(0x2b2f33), 0.75, 1.035, -0.62).box(0.24, 0.02, 0.1, 0.004, { color: 0x9ff0c0, rough: 0.2, glow: 0.4 }, 0.75, 1.13, -0.66, -0.5)
  // Stacks of papers on the counter
  for (const [x, n, r] of [[-0.95, 14, 0.05], [-0.62, 9, -0.06], [-0.3, 17, 0.02], [0.08, 6, 0.08]] as const) {
    if (!k.far) for (let i = 0; i < n; i += 2) k.box(0.27, 0.011, 0.35, 0.002, { color: 0xe4dfd1, rough: 0.9 }, x + (k.rnd() - 0.5) * 0.008, 0.959 + i * 0.006, zf - 0.09 + (k.rnd() - 0.5) * 0.008, 0, r)
    k.pic('newspaper', new THREE.PlaneGeometry(0.26, 0.34).rotateX(-Math.PI / 2).rotateY(Math.PI), { color: 0xe4dfd1, rough: 0.9 }, at(x, 0.966 + n * 0.006, zf - 0.09, 0, r))
  }
  // Postcard spinner beside the hatch
  if (!k.far) for (let i = 0; i < 6; i++) k.card((['poster-4', 'poster-2', 'poster-6', 'poster-5', 'poster-1', 'poster-3'] as const)[i], 0.1, 0.145, front(1.06 + (i % 2) * 0.12, 1.12 + Math.floor(i / 2) * 0.17, zf - 0.2, 0.12), { rough: 0.2 })
  k.box(0.28, 0.56, 0.012, 0.003, STEEL, 1.12, 1.27, zf - 0.185, -0.12)
  // Awning, sign band, cornice, roof
  awning(k, w - 0.1, -d / 2 + 0.02, 2.2, -d / 2 - 0.72, 1.98, 14, 0x8e2320)
  for (const s of [-1, 1]) k.tube([[s * (w / 2 - 0.08), 1.75, -d / 2], [s * (w / 2 - 0.08), 1.96, -d / 2 - 0.7]], 0.008, STEEL, 1, 8)
  k.box(w + 0.02, 0.26, d + 0.02, 0.012, f, 0, H - 0.08, 0)
  for (const [m, L] of [[front(0, H - 0.08, -d / 2 - 0.0125), 2.3], [at(0, H - 0.08, d / 2 + 0.0125), 2.3]] as const) k.card(land === 'br' ? 'br-press' : land ? (`news-sign-${land}` as Picture) : 'news-sign', L, 0.2, m, { ...f, glow: 0.2 })
  if (k.fine) k.grit(3.3, 1).grit(3.3, 1, 0, 0.6)
  k.box(w + 0.16, 0.04, d + 0.16, 0.012, f, 0, H + 0.07, 0).box(w + 0.28, 0.05, d + 0.28, 0.02, f, 0, H + 0.115, 0).box(w + 0.22, 0.02, d + 0.22, 0.006, gold, 0, H + 0.15, 0)
  if (k.fine) for (const s of [-1, 1]) for (let i = 0; i < 26; i++) k.box(0.04, 0.036, 0.04, 0.004, g2, (i / 25 - 0.5) * (w + 0.02), H + 0.035, s * (d / 2 + 0.05))
  const roof = (c: number, r0: number, r1: number, y0: number, y1: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [(r0 + (r1 - r0) * Math.pow(t, 0.8)) * c, y0 + (y1 - y0) * Math.pow(t, 1.5)] })
  k.turn(roof(Math.SQRT2, 0.92, 0.2, H + 0.15, H + 0.62, 9), { ...f, color: 0x33564a, rough: 0.55 }, { seg: 4, spin: Math.PI / 4, m: new THREE.Matrix4().makeScale(1.52, 1, 0.94) })
  k.box(0.72, 0.05, 0.44, 0.012, f, 0, H + 0.64, 0).turn([[0.05, H + 0.66], [0.07, H + 0.7], [0.035, H + 0.74], [0.055, H + 0.8], [0.03, H + 0.86], [0.01, H + 0.92], [0.006, H + 1.05], [0, H + 1.06]], gold, { seg: 18 })
} }

/** Stainless street kitchen on two spoked wheels: noodle case, wok, skewers, parasol, two stools. */
const food: Recipe = { swap: 32, cull: 200, local: ['us', 'in', 'tr', 'th'], make(k, land) {
  const f = { ...STEEL, color: 0xb9bdbf, rough: 0.34 }, w = 1.6, d = 0.68, y = 0.86
  k.box(w, 0.3, d, 0.012, f, 0, y - 0.18, 0).box(w + 0.05, 0.03, d + 0.05, 0.01, f, 0, y - 0.015, 0).box(w - 0.02, 0.02, d - 0.02, 0.003, f, 0, 0.26, 0)
  if (!k.far) for (let i = 0; i < 3; i++) k.box(w / 3 - 0.03, 0.24, 0.006, 0.003, f, (i - 1) * (w / 3), y - 0.18, -d / 2 - 0.002)
  k.box(1.18, 0.2, 0.004, 0.001, WHITE, -0.05, y - 0.17, -d / 2 - 0.006).card(land === 'th' ? 'th-noodle' : land ? (`cart-sign-${land}` as Picture) : 'cart-sign', 1.17, 0.19, front(-0.05, y - 0.17, -d / 2 - 0.0095), { rough: 0.35 })
  for (const [x, z] of [[-w / 2 + 0.03, -d / 2 + 0.03], [-w / 2 + 0.03, d / 2 - 0.03], [w / 2 - 0.03, -d / 2 + 0.03], [w / 2 - 0.03, d / 2 - 0.03]]) k.box(0.035, y - 0.1 - (x > 0 ? 0.2 : 0.02), 0.035, 0.003, f, x, (y - 0.1) / 2 + (x > 0 ? 0.1 : 0.01), z)
  for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) k.turn([[0, 0], [0.03, 0], [0.03, 0.02], [0.018, 0.03]], RUBBER, { x: -w / 2 + 0.03, z, seg: 14 })
  // Bicycle wheels on an axle
  for (const s of [-1, 1]) wheel(k, at(0.42, 0.3, s * (d / 2 + 0.05), Math.PI / 2))
  k.tube([[0.42, 0.3, -d / 2 - 0.08], [0.42, 0.3, d / 2 + 0.08]], 0.011, GALV, 1, 10)
  k.pipe([[w / 2, y - 0.08, -0.26], [w / 2 + 0.28, y + 0.02, -0.26], [w / 2 + 0.28, y + 0.02, 0.26], [w / 2, y - 0.08, 0.26]], 0.015, f, 0.07, 12)
  // Glass case with trays
  const cx = -0.4, cw = 0.76
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.02, 0.44, 0.02, 0.002, f, cx + x * cw / 2, y + 0.22, z * 0.26)
  k.box(cw + 0.04, 0.02, 0.56, 0.004, f, cx, y + 0.45, 0).box(cw, 0.014, 0.5, 0.002, f, cx, y + 0.23, 0.02)
  k.pane(cw, 0.42, at(cx, y + 0.22, -0.262), 0xe9f4f1, 0.12)
  for (const s of [-1, 1]) k.pane(0.5, 0.42, at(cx + s * (cw / 2 + 0.002), y + 0.22, 0, 0, Math.PI / 2), 0xe9f4f1, 0.12)
  for (const [n, x, yy] of [['food-skewers', -0.19, 0.245], ['food-rolls', 0.19, 0.245], ['food-noodles', -0.19, 0.01], ['food-curry', 0.19, 0.01]] as [Picture, number, number][]) k.box(0.36, 0.03, 0.44, 0.006, STEEL, cx + x, y + yy + 0.015, 0.01).pic(n, new THREE.PlaneGeometry(0.34, 0.42).rotateX(-Math.PI / 2), { rough: 0.25 }, at(cx + x, y + yy + 0.0315, 0.01))
  if (k.fine) for (let i = 0; i < 7; i++) { const z = -0.17 + i * 0.05; k.tube([[cx - 0.36, y + 0.295, z], [cx - 0.02, y + 0.3, z + 0.01]], 0.0022, GREY_WOOD, 1, 5); for (let j = 0; j < 5; j++) k.ball(0.017, { color: [0x8a3e17, 0x9b4a1c, 0x7a3212][(i + j) % 3], rough: 0.28 }, cx - 0.3 + j * 0.036, y + 0.298, z, 1.2, 0.8, 1, 8) }
  // Wok on a ring burner, stock pot, ladle
  k.turn([[0.12, 0], [0.13, 0], [0.13, 0.06], [0.12, 0.06]], BLACK, { m: at(0.28, y, -0.02), seg: 24 })
  k.turn([[0.02, 0.035], [0.1, 0.05], [0.17, 0.09], [0.215, 0.145], [0.222, 0.146], [0.21, 0.14], [0.165, 0.095], [0.1, 0.06], [0, 0.045]], { color: 0x24211f, rough: 0.4, metal: 0.6 }, { m: at(0.28, y, -0.02), seg: 32 }).pic('food-noodles', new THREE.CircleGeometry(0.15, k.far ? 7 : 24).rotateX(-Math.PI / 2), { rough: 0.3 }, at(0.28, y + 0.095, -0.02), [0.12, 0.12, 0.76, 0.76])
  if (!k.far) for (const s of [-1, 1]) k.pipe([[0.28 + s * 0.2, y + 0.14, -0.06], [0.28 + s * 0.255, y + 0.16, -0.06], [0.28 + s * 0.255, y + 0.16, 0.02], [0.28 + s * 0.2, y + 0.14, 0.02]], 0.006, BLACK, 0.02, 7)
  k.turn([[0, 0], [0.12, 0], [0.12, 0.2], [0.126, 0.204], [0.116, 0.206], [0.116, 0.17], [0, 0.17]], STEEL, { m: at(0.63, y, 0.1), seg: 28 }).turn([[0.116, 0.169], [0, 0.17]], { color: 0xb5651d, rough: 0.12 }, { m: at(0.63, y + 0.001, 0.1), seg: 24 })
  if (!k.far) k.tube([[0.66, y + 0.12, 0.1], [0.74, y + 0.34, 0.06]], 0.006, STEEL, 1, 8)
  // Sauces, chopsticks, bowls
  for (const [x, c, i] of [[0.5, 0xb3201b, 0], [0.56, 0xc9801d, 1], [0.62, 0x3a1d12, 2], [0.68, 0x2f6b3c, 3]] as const) k.turn([[0, 0], [0.024, 0], [0.024, 0.1], [0.014, 0.125], [0.006, 0.16], [0, 0.162]], { color: c, rough: 0.25 }, { m: at(x, y, -0.27 + (i % 2) * 0.02), seg: 14 })
  if (k.fine) { k.turn([[0, 0], [0.034, 0], [0.036, 0.1], [0.032, 0.1], [0.03, 0.01], [0, 0.01]], STEEL, { m: at(0.02, y, -0.26), seg: 18 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.02; k.tube([[0.02 + Math.sin(a) * r * 0.5, y + 0.01, -0.26 + Math.cos(a) * r * 0.5], [0.02 + Math.sin(a) * r * 1.4, y + 0.21, -0.26 + Math.cos(a) * r * 1.4]], 0.0026, GREY_WOOD, 1, 4) } for (let i = 0; i < 6; i++) k.turn([[0.03, 0], [0.06, 0.03], [0.075, 0.055], [0.072, 0.055], [0.056, 0.03], [0, 0.01]], { color: 0xeae7dc, rough: 0.25 }, { m: at(0.42, y + i * 0.012, 0.24), seg: 20 }) }
  // Gas bottle, bucket, parasol, bulb, menu, stools
  k.turn([[0, 0.27], [0.14, 0.27], [0.15, 0.3], [0.15, 0.56], [0.12, 0.62], [0.05, 0.64], [0.05, 0.68], [0, 0.68]], enamel(0x2f7a4a, 0.4), { x: -0.45, z: 0.05, seg: 26 }).turn([[0.12, 0], [0.15, 0.26], [0.155, 0.262], [0.146, 0.262], [0.12, 0.02], [0, 0.02]], plastic(0x2a5fa5), { m: at(0.02, 0.27, 0), seg: 24 })
  k.rank = 20
  k.turn([[0.018, 0.27], [0.018, 2.5], [0, 2.51]], f, { x: 0.02, z: d / 2 - 0.06, seg: 14 })
  k.rank = 1
  canopy(k, 0.02, d / 2 - 0.06, { R: 1.25, top: 2.5, low: 2.06, cloth: [{ color: 0xffffff, rough: 0.8, paint: true }, { color: 0xefe6d2, rough: 0.8 }], wood: GALV })
  bulb(k, -0.35, 1.72, 0, 0.42); bulb(k, 0.35, 1.72, 0, 0.42)
  if (!land || land === 'th') k.box(0.34, 0.5, 0.012, 0.003, ALU, -0.98, y - 0.15, -0.2, 0, 0.5).card(land ? 'th-menu' : 'menu', 0.32, 0.47, at(-0.98, y - 0.15, -0.2, 0, 0.5).multiply(at(0, 0, -0.0075, 0, Math.PI)), WHITE)
  for (const [x, z, r] of [[-0.75, -0.75, 0.2], [-0.1, -0.85, -0.4]] as const) stool(k, at(x, 0, z, 0, r), land === 'th' ? 0xc4281c : land === 'cn' ? 0x2f8f5a : 0x2f66b0)
} }

/** Advertising column: round plinth, two rows of posters, bracketed canopy and a ribbed dome. */
const morris: Recipe = { swap: 45, cull: 300, shapes: 2, local: ['de'], make(k, land, shape) {
  const turn = shape * 0.9, deck: Picture[] = shape ? ['poster-2', 'poster-6', 'poster-3', 'poster-1'] : ['poster-1', 'poster-4', 'poster-5', 'poster-6']
  if (land) { // Berlin's: plain rendered drum, bills pasted edge to edge and over each other, a low zinc lid
    const r = 0.59, H = 2.75, f: Finish = { surf: 'stucco', color: 0xb9b5aa, rough: 0.9 }, zinc: Finish = { ...GALV, color: 0x7f8684 }
    k.turn([[0, 0], [0.66, 0], [0.66, 0.3], [0.64, 0.34], [r, 0.36], [r, H]], f, { seg: 56 }).turn([[r, H - 0.02], [0.66, H], [0.69, H + 0.03], [0.69, H + 0.09], [0.62, H + 0.12], [0.3, H + 0.27], [0.06, H + 0.33], [0.05, H + 0.36], [0, H + 0.37]], zinc, { seg: 48 })
    const rows: [Picture, number, number, number][] = [[deck[0], 0.42, 1.74, 0], [deck[1], 0.44, 1.76, 1.5], [deck[2], 0.41, 1.73, 3.0], [deck[3], 0.43, 1.75, 4.55], [deck[2], 1.78, 2.66, 0.4], ['es-tickets', 1.8, 2.3, 1.35], [deck[3], 1.77, 2.65, 2.25], [deck[0], 1.79, 2.67, 3.3], ['nl-fietspad', 1.8, 2.45, 4.2], [deck[1], 1.78, 2.66, 5.15]]
    rows.forEach(([p, y0, y1, a], i) => { if (p === 'es-tickets' || p === 'nl-fietspad') p = 'notice'; const w = ((y1 - y0) * (p === 'notice' ? 0.75 : 0.667)) / r / 2; k.wrap(p, r + 0.002 + i * 0.0004, y0, y1, a + turn - w, a + turn + w, { rough: 0.75 }) })
    if (k.fine) { for (let i = 0; i < 6; i++) k.wrap(i % 2 ? 'torn' : 'notice', r + 0.0066, 0.7 + k.rnd() * 1.3, 0.98 + k.rnd() * 1.3, i * 1.05, i * 1.05 + 0.5, f); k.wrap('scribble', 0.6625, 0.05, 0.28, -0.3, 0.3, f).grit(1.7) }
    return
  }
  const f = enamel(0x1f4132, 0.38), gold = { color: 0xb79247, rough: 0.35, metal: 0.8 }, r = 0.62, big = deck, small: Picture[] = shape ? ['poster-4', 'poster-5', 'poster-1', 'poster-3', 'poster-6', 'poster-2'] : ['poster-3', 'poster-2', 'poster-6', 'poster-4', 'poster-1', 'poster-5']
  k.turn([[0, 0], [0.74, 0], [0.74, 0.1], [0.7, 0.13], [0.7, 0.36], [0.68, 0.385], [0.66, 0.4], [0.655, 0.43], [0.635, 0.45]], f, { seg: 64 }).turn([[r, 0.44], [r, 3.0]], { ...CREAM, color: 0xcfc7b2 }, { seg: 64 })
  if (!k.far) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; k.sector(0.69, 0.7075, a - 0.2, a + 0.2, 0.165, 0.33, f, 0.004) }
  big.forEach((p, i) => { const a = (i / 4) * 6.2832 + turn; k.wrap(p, r + 0.003, 0.48, 1.9, a - 0.765, a + 0.765, { rough: 0.55 }) })
  small.forEach((p, i) => { const a = (i / 6) * 6.2832 + 0.3 + turn; k.wrap(p, r + 0.003, 1.95, 2.88, a - 0.5, a + 0.5, { rough: 0.55 }) })
  k.wrap('torn', r + 0.0045, 0.7, 1.15, 0.5, 1.4, { ...CREAM, color: 0xcfc7b2 }).wrap('stickers', r + 0.0045, 1.5, 1.72, -1.15, -0.65, CREAM)
  for (const y of [0.465, 1.925, 2.9]) k.turn([[r, y - 0.018], [r + 0.016, y - 0.014], [r + 0.016, y + 0.014], [r, y + 0.018]], f, { seg: 64 })
  // Capital and canopy
  k.turn([[r, 2.92], [0.66, 2.96], [0.665, 3.0], [0.69, 3.02], [0.69, 3.14], [0.72, 3.16], [0.8, 3.24], [0.86, 3.28], [0.87, 3.3], [0.87, 3.345], [0.85, 3.36]], f, { seg: 64 }).turn([[0.692, 3.05], [0.7, 3.055], [0.7, 3.105], [0.692, 3.11]], gold, { seg: 64 })
  if (k.fine) k.grit(1.9)
  if (k.fine) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; k.strap([[Math.sin(a) * 0.69, 3.13, Math.cos(a) * 0.69], [Math.sin(a) * 0.74, 3.15, Math.cos(a) * 0.74], [Math.sin(a) * 0.83, 3.265, Math.cos(a) * 0.83]], 0.03, 0.03, f, [Math.cos(a), 0, -Math.sin(a)], 8).add(new THREE.SphereGeometry(0.034, 10, 7).scale(1, 1.5, 0.5), f, at(Math.sin(a) * 0.872, 3.37, Math.cos(a) * 0.872, 0, a)) }
  k.turn([[0.84, 3.355], [0.82, 3.38], [0.72, 3.42], [0.6, 3.5], [0.5, 3.62], [0.42, 3.76], [0.3, 3.88], [0.16, 3.95], [0.13, 3.96], [0.13, 4.0], [0.16, 4.01], [0.16, 4.04], [0.1, 4.08], [0.05, 4.1]], { ...f, color: 0x2d5444 }, { seg: 48 })
  if (k.fine) for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, p = (q: number, y: number): P3 => [Math.sin(a) * q, y, Math.cos(a) * q]; k.sweep([[0.825, 3.385], [0.72, 3.425], [0.6, 3.505], [0.5, 3.625], [0.42, 3.765], [0.3, 3.885], [0.17, 3.953]].map(([q, y]) => new THREE.Vector3(...p(q, y))), 0.012, f, 6) }
  k.turn([[0.03, 4.08], [0.07, 4.12], [0.075, 4.16], [0.03, 4.2], [0.02, 4.23], [0.04, 4.26], [0.03, 4.3], [0.008, 4.36], [0, 4.44]], gold, { seg: 20 })
} }

/** Japanese drinks machine; everything in the window is invented. */
const vending: Recipe = { swap: 34, cull: 260, shapes: 2, make(k, _l, shape) {
  const f = enamel(shape ? 0x1f4f9a : 0xe9ebea, 0.28), red = enamel(shape ? 0xe6e8ea : 0xc4232b, 0.28), w = 1.16, d = 0.72, H = 1.83, z = -d / 2
  k.box(w, H - 0.09, d, 0.018, f, 0, 0.09 + (H - 0.09) / 2, 0).box(w - 0.06, 0.09, d - 0.08, 0.004, BLACK, 0, 0.045, 0)
  for (const [x, zz] of [[-0.5, -0.26], [0.5, -0.26]]) k.turn([[0, 0], [0.05, 0], [0.05, 0.01], [0.02, 0.02], [0.02, 0.09]], GALV, { x, z: zz - 0.06, seg: 16 })
  // Door, one step proud, with a coloured crown
  k.box(w - 0.02, H - 0.13, 0.05, 0.014, f, 0, 0.11 + (H - 0.13) / 2, z - 0.02).box(w - 0.03, 0.2, 0.012, 0.005, red, 0, H - 0.13, z - 0.047)
  shape ? k.card('jp-cans', 0.62, 0.155, front(0, H - 0.13, z - 0.0545), { ...red, glow: 0.5 }) : k.card('drinks', w - 0.05, 0.19, front(0, H - 0.13, z - 0.0545), { ...red, glow: 1.12 })
  k.card('jp-hot', 0.5, 0.034, front(0.24, 0.846, z - 0.0665), { rough: 0.3, glow: 0.5 })
  // Window: frame, lit shelves behind glass
  const wy = 1.24, wh = 0.74, ww = w - 0.12
  for (const s of [-1, 1]) k.box(ww + 0.05, 0.022, 0.03, 0.005, STEEL, 0, wy + s * (wh / 2 + 0.011), z - 0.05).box(0.022, wh + 0.04, 0.03, 0.005, STEEL, s * (ww / 2 + 0.011), wy, z - 0.05)
  k.card('vending', ww, wh, front(0, wy, z - 0.0465), { rough: 0.3, glow: 1.4 }, [0.012, 0.012, 0.976, 0.976])
  if (!k.far) k.clear(new THREE.PlaneGeometry(ww, wh).rotateY(Math.PI).translate(0, wy, z - 0.062), 0xffffff, 0.05)
  // Money panel on the right for the customer
  const mx = -0.36, my = 0.7
  k.box(0.3, 0.24, 0.016, 0.006, { color: 0x24272a, rough: 0.35 }, mx, my, z - 0.05).box(0.09, 0.035, 0.004, 0.001, { color: 0xff5a24, rough: 0.2, glow: 1.6 }, mx + 0.08, my + 0.08, z - 0.0595)
  k.box(0.085, 0.022, 0.02, 0.004, plastic(0x2f8f5a, 0.3), mx + 0.08, my + 0.02, z - 0.062).box(0.075, 0.005, 0.004, 0, HOLE, mx + 0.08, my + 0.02, z - 0.0735).box(0.03, 0.05, 0.014, 0.004, STEEL, mx - 0.09, my + 0.07, z - 0.062).box(0.004, 0.026, 0.004, 0, HOLE, mx - 0.09, my + 0.072, z - 0.0705)
  k.turn([[0, 0], [0.016, 0], [0.014, 0.01], [0, 0.011]], STEEL, { m: at(mx - 0.09, my - 0.0, z - 0.058, -Math.PI / 2), seg: 18 }).box(0.09, 0.05, 0.03, 0.008, STEEL, mx - 0.07, my - 0.075, z - 0.054).box(0.07, 0.034, 0.006, 0.002, HOLE, mx - 0.07, my - 0.075, z - 0.068)
  k.box(0.1, 0.07, 0.012, 0.004, { color: 0x1a4f8f, rough: 0.25, glow: 0.3 }, mx + 0.08, my - 0.06, z - 0.06)
  k.card('label', 0.13, 0.09, front(0.42, 0.72, z - 0.0465), WHITE).card('recycle', 0.09, 0.09, front(0.26, 0.72, z - 0.0475), enamel(0x2f7a4a)).box(0.09, 0.09, 0.002, 0, enamel(0x2f7a4a), 0.26, 0.72, z - 0.0455)
  // Delivery flap with a grip, waist line, vents, lock
  k.box(0.72, 0.21, 0.02, 0.008, { color: 0x2b2e31, rough: 0.4 }, 0.12, 0.42, z - 0.05).box(0.64, 0.14, 0.012, 0.005, { color: 0x101214, rough: 0.12 }, 0.12, 0.425, z - 0.061, 0.1).box(0.2, 0.02, 0.014, 0.004, STEEL, 0.12, 0.49, z - 0.068)
  k.box(w - 0.03, 0.05, 0.01, 0.003, red, 0, 0.56, z - 0.047).box(0.03, 0.12, 0.02, 0.006, STEEL, -w / 2 + 0.06, 0.42, z - 0.052)
  if (!k.far) for (let i = 0; i < 5; i++) k.box(w - 0.24, 0.008, 0.006, 0.002, HOLE, 0, 0.17 + i * 0.022, z - 0.0455)
  for (const s of [-1, 1]) k.box(0.004, 0.5, d - 0.2, 0.001, red, s * (w / 2 + 0.0005), 1.3, 0).card('post-jp-card', 0.2, 0.17, at(s * (w / 2 + 0.0015), 0.82, 0, 0, (s * Math.PI) / 2), WHITE, [0, 0.16, 1, 0.84])
  if (shape) k.card('stickers', 0.22, 0.15, at(w / 2 + 0.0015, 0.5, -0.12, 0, Math.PI / 2), f)
  // Bin for the cans beside it, with two round holes
  const bin = enamel(shape ? 0x8f9698 : 0x2f6f9f, 0.45), bx = -w / 2 - 0.23
  k.box(0.36, 0.82, 0.4, 0.02, bin, bx, 0.43, 0.06).box(0.34, 0.05, 0.38, 0.02, plastic(0xe6e8e6, 0.5), bx, 0.865, 0.06).card('recycle', 0.12, 0.12, front(bx, 0.34, -0.1415), bin)
  for (const s of [-1, 1]) k.turn([[0.05, 0], [0.062, 0.002], [0.06, 0.012], [0.05, 0.008]], plastic(0x3a3e40), { m: at(bx + s * 0.078, 0.66, -0.14, -Math.PI / 2), seg: 20 }).turn([[0.052, 0.002], [0, 0.002]], HOLE, { m: at(bx + s * 0.078, 0.66, -0.14, -Math.PI / 2), seg: 16 })
  if (k.fine) k.grit(1.5, 1).grit(0.7, 0.7, bx, 0)
} }

export const STALL_RECIPES = { 'fruit-stall': stall, 'news-kiosk': kiosk, 'street-food': food, 'morris-column': morris, 'vending-jp': vending }
