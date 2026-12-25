import * as THREE from 'three'
import type { Finish } from '../kit'
import { crate } from './cafe'
import type { Recipe } from './finishes'
import { at, type StreetKit } from './kit'

/** What people leave in the street. How much of it there is comes from world/upkeep.ts. */
const sheen = (color: number): Finish => ({ color, rough: 0.34 })
const CARTON: Finish = { color: 0xa5825a, rough: 0.93 }, CARTON_PALE: Finish = { color: 0xbb9d74, rough: 0.93 }
const BLACK_BAG = 0x17181b, THIN = [0x1b1c20, 0x20242a, 0xd9d8d2, 0x3a6a94, 0x2f6b4a, 0xb9b6ac, 0xc7a53a, 0x9a3b34]

/** A filled and knotted bag: it sags on the ground, creases run up to the knot. */
function bag(k: StreetKit, x: number, y: number, z: number, r: number, f: Finish, { tall = 1, lean = 0, tie = true } = {}) {
  const g = new THREE.SphereGeometry(r, k.fine ? 30 : k.mid ? 15 : 7, k.fine ? 20 : k.mid ? 10 : 5), p = g.attributes.position as THREE.BufferAttribute
  const a = k.rnd() * 6.28, b = k.rnd() * 6.28, folds = 7 + Math.floor(k.rnd() * 4), wide = 0.94 + k.rnd() * 0.16
  for (let i = 0; i < p.count; i++) {
    let X = p.getX(i) / r, Y = p.getY(i) / r, Z = p.getZ(i) / r
    const t = Math.atan2(Z, X), up = (Y + 1) / 2
    // Things inside push the skin out here and there; near the top it is gathered.
    let s = 1 + 0.09 * Math.sin(t * 2 + a) * Math.cos(Y * 2.6 + b) + 0.06 * Math.sin(t * 3 - b + Y * 4)
    if (!k.far) s += (0.035 + 0.075 * up * up) * Math.sin(t * folds + Math.sin(Y * 3 + a) * 1.2) + 0.02 * Math.sin(t * 17 + Y * 11 + b)
    s *= 1 - 0.36 * Math.max(0, Y - 0.25)
    X *= s * wide; Z *= s
    Y = Y < -0.45 ? -0.45 + (Y + 0.45) * 0.12 : Y
    // The neck above the knot
    if (Y > 0.93 && tie) Y += 0.13
    p.setXYZ(i, X * r + lean * r * up, (Y + 0.516) * r * 0.92 * tall, Z * r)
  }
  g.computeVertexNormals()
  k.add(g, f, at(x, y, z, 0, a))
  if (tie && k.fine) {
    // Two ears of the knot
    const top = y + (1.13 + 0.516) * r * 0.92 * tall
    for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(r * 0.13, r * 0.42, 7, 1, true).scale(1, 1, 0.4), f, at(x + lean * r + s * r * 0.13, top, z, 0, a, s * -0.75))
  }
}
/** Carton, open or flattened */
function carton(k: StreetKit, x: number, y: number, z: number, w: number, h: number, d: number, turn: number, tip = 0, f = CARTON) {
  const m = at(x, y, z, tip, turn), put = (a: number, b: number, c: number, px: number, py: number, pz: number, rx = 0, rz = 0, q = f) => k.add(new THREE.BoxGeometry(a, b, c), q, m.clone().multiply(at(px, py, pz, rx, 0, rz)))
  if (k.far) return void put(w, h, d, 0, h / 2, 0)
  const t = 0.006, dark = { ...f, color: 0x6e5438 }
  put(w, h, t, 0, h / 2, d / 2); put(w, h, t, 0, h / 2, -d / 2); put(t, h, d, w / 2, h / 2, 0); put(t, h, d, -w / 2, h / 2, 0); put(w, t, d, 0, t, 0, 0, 0, dark)
  // Flaps, no two bent alike
  for (const s of [-1, 1]) { const q = 0.35 + k.rnd() * 1.1, l = d * 0.46; put(w * 0.98, t, l, 0, h + Math.sin(q) * l * 0.5, s * (d / 2 + Math.cos(q) * l * 0.5), s * -q); const v = 0.3 + k.rnd() * 1.2, e = w * 0.42; put(e, t, d * 0.96, s * (w / 2 + Math.cos(v) * e * 0.5), h + Math.sin(v) * e * 0.5, 0, 0, s * v) }
  if (k.fine) put(0.05, h, 0.002, 0, h / 2, d / 2 + 0.0045, 0, 0, { color: 0xc2a271, rough: 0.3 })
}
const flatCarton = (k: StreetKit, x: number, y: number, z: number, w: number, d: number, turn: number, f = CARTON_PALE) => {
  const m = at(x, y, z, 0.02, turn, 0.03)
  k.add(new THREE.BoxGeometry(w, 0.009, d), f, m)
  if (!k.far) { k.add(new THREE.BoxGeometry(w * 0.55, 0.007, d * 0.7), { ...f, color: 0x96774f }, m.clone().multiply(at(w * 0.24, 0.011, d * 0.1, 0.05, 0.25))); if (k.fine) k.add(new THREE.BoxGeometry(0.05, 0.002, d), { color: 0xcdb083, rough: 0.35 }, m.clone().multiply(at(-w * 0.1, 0.0058, 0))) }
}
const BOTTLE: [number, number][] = [[0, 0], [0.029, 0], [0.033, 0.006], [0.033, 0.055], [0.031, 0.06], [0.033, 0.066], [0.033, 0.13], [0.03, 0.155], [0.014, 0.185], [0.0125, 0.188], [0.0125, 0.205], [0, 0.206]]
/** A plastic bottle on its side */
function bottle(k: StreetKit, x: number, z: number, turn: number, y = 0, cap = 0x2f6fb0) {
  const m = at(x, y + 0.033, z, Math.PI / 2, 0, turn)
  k.turn(BOTTLE, { color: 0xb9cbd0, rough: 0.12 }, { m, seg: k.fine ? 16 : 8 })
  if (!k.far) k.turn([[0.0335, 0.07], [0.034, 0.072], [0.034, 0.118], [0.0335, 0.12]], { color: cap, rough: 0.4 }, { m, seg: 14 }).turn([[0, 0.203], [0.0148, 0.203], [0.0148, 0.218], [0, 0.219]], { color: cap, rough: 0.45 }, { m, seg: 12 })
}
function cup(k: StreetKit, x: number, z: number, turn: number, stand = false, color = 0xe9e4d8) {
  const m = stand ? at(x, 0, z, 0, turn) : at(x, 0.04, z, Math.PI / 2 + 0.1, 0, turn)
  k.turn([[0, 0], [0.028, 0], [0.04, 0.1], [0.043, 0.102], [0.043, 0.107]], { color, rough: 0.62 }, { m, seg: k.fine ? 18 : 9 })
  if (!k.far) k.turn([[0.0325, 0.036], [0.0372, 0.072]], { color: 0x8f5a34, rough: 0.8 }, { m, seg: 16 }).turn([[0.038, 0.1], [0, 0.03]], { color: 0x3b2618, rough: 0.6 }, { m, seg: 12 })
}
const can = (k: StreetKit, x: number, z: number, turn: number, color: number) => k.turn([[0, 0.002], [0.026, 0], [0.033, 0.008], [0.0325, 0.05], [0.029, 0.062], [0.033, 0.075], [0.033, 0.108], [0.027, 0.118], [0, 0.115]], { color, rough: 0.32, metal: 0.5 }, { m: at(x, 0.033, z, Math.PI / 2, 0, turn), seg: k.fine ? 16 : 8 })
/** Something thin and crumpled: a bag without anything in it, a wrapper, a ball of paper */
function crumple(k: StreetKit, x: number, y: number, z: number, r: number, f: Finish, flat = 0.5) {
  const g = new THREE.IcosahedronGeometry(r, k.fine ? 3 : k.mid ? 2 : 1), p = g.attributes.position as THREE.BufferAttribute, a = k.rnd() * 9, b = k.rnd() * 9
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i) / r, Y = p.getY(i) / r, Z = p.getZ(i) / r, s = 0.72 + 0.26 * Math.abs(Math.sin(X * 5.1 + a) + Math.sin(Z * 6.3 + b) * Math.cos(Y * 5.7 + a)) * 0.8 + 0.08 * Math.sin(X * 14 + Z * 11 + b)
    p.setXYZ(i, X * r * s * 1.2, Math.max(0, Y * r * s * flat + r * flat * 0.62), Z * r * s)
  }
  g.computeVertexNormals(); k.add(g, f, at(x, y, z, 0, a))
}
/** Small stuff around a pile: peel, sachets, paper, leaves */
function crumbs(k: StreetKit, w: number, d: number, n: number) {
  if (k.far) return
  const inks = [0xe7e3d6, 0xc23a30, 0x2f6fa8, 0xd9a92f, 0x3f7a45, 0x7a5a34, 0x5d4a2c, 0x8f8a7c, 0xcfd3d2]
  for (let i = 0; i < (k.fine ? n : n >> 2); i++) {
    const a = k.rnd() * 6.283, q = 0.55 + k.rnd() * 0.6, s = 0.02 + k.rnd() * 0.05
    k.add(new THREE.PlaneGeometry(s, s * (0.5 + k.rnd() * 0.9), 2, 1).rotateX(-Math.PI / 2 + (k.rnd() - 0.5) * 0.5), { color: inks[Math.floor(k.rnd() * inks.length)], rough: 0.6 }, at(Math.cos(a) * w * q, 0.008 + k.rnd() * 0.012, Math.sin(a) * d * q, 0, k.rnd() * 6))
  }
}

/** Black bags put out in the evening, in a row along the kerb, with the cartons beside them */
const out: Recipe = { shapes: 3, swap: 26, cull: 170, make(k, _l, shape) {
  const n = [6, 8, 4][shape]
  for (let i = 0; i < n; i++) { const back = i % 2, r = 0.25 + k.rnd() * 0.07; k.rank = 6; bag(k, (i - (n - 1) / 2) * 0.27 + (k.rnd() - 0.5) * 0.08, 0, back ? 0.2 : -0.13, r, sheen(i === 3 && shape === 1 ? 0xd4d6d6 : BLACK_BAG), { tall: 1.05 + k.rnd() * 0.25, lean: (k.rnd() - 0.5) * 0.3 }) }
  k.rank = 4
  if (shape !== 2) { bag(k, -0.2, 0.4, 0.05, 0.25, sheen(BLACK_BAG), { lean: 0.2 }); bag(k, 0.36, 0.4, 0.08, 0.23, sheen(0x202226), { lean: -0.2 }) }
  if (shape === 1) { const m = 0.98; for (let i = 0; i < 4; i++) flatCarton(k, m + 0.24, 0.02 + i * 0.022, 0, 0.62 - i * 0.05, 0.5, 0.1 * (i - 1.5)) }
  else carton(k, (n / 2) * 0.27 + 0.24, 0, 0.05, 0.42, 0.3, 0.34, 0.2)
  crumbs(k, n * 0.15, 0.34, 10)
} }
/** Household rubbish in thin shopping bags, left at a corner */
const dumped: Recipe = { shapes: 3, swap: 24, cull: 140, make(k, _l, shape) {
  const n = [5, 7, 4][shape]
  for (let i = 0; i < n; i++) { const a = i * 2.4 + shape, d = 0.13 * Math.sqrt(i) * 1.6; k.rank = 6 - i * 0.3; bag(k, Math.cos(a) * d, i > 4 ? 0.13 : 0, Math.sin(a) * d * 0.75, 0.12 + k.rnd() * 0.07, sheen(THIN[Math.floor(k.rnd() * THIN.length)]), { tall: 0.85 + k.rnd() * 0.3, lean: (k.rnd() - 0.5) * 0.5 }) }
  k.rank = 1
  if (shape === 1) carton(k, 0.46, 0, 0.1, 0.3, 0.2, 0.24, 0.5, 0.05, CARTON_PALE)
  if (shape === 2) flatCarton(k, -0.42, 0.01, 0.05, 0.46, 0.36, 0.4)
  if (!k.far) { bottle(k, 0.34, -0.25, 1.1); crumple(k, -0.3, 0, -0.26, 0.07, { color: 0xdedbd0, rough: 0.5 }) }
  crumbs(k, 0.44, 0.36, 26)
} }
/** A corner where everybody leaves theirs: a low mound of torn bags, cartons, leaves and scraps */
const heap: Recipe = { shapes: 3, swap: 30, cull: 200, make(k, _l, shape) {
  const W = [1.15, 1.5, 0.95][shape], D = [0.62, 0.72, 0.6][shape], H = [0.34, 0.42, 0.3][shape]
  const g = new THREE.CircleGeometry(1, k.fine ? 48 : k.mid ? 22 : 9, 0, Math.PI * 2), rings = k.fine ? 13 : k.mid ? 6 : 3, seg = k.fine ? 48 : k.mid ? 22 : 9
  g.dispose()
  const pos: number[] = [], idx: number[] = [], a = k.rnd() * 9, height = (x: number, z: number) => { const q = Math.min(1, Math.hypot(x, z)); return H * (1 - q * q) * (0.72 + 0.28 * Math.sin(x * 5 + a) * Math.cos(z * 6 - a)) + (1 - q) * 0.05 * Math.sin(x * 19 + a) * Math.sin(z * 17) }
  for (let i = 0; i <= rings; i++) for (let j = 0; j < seg; j++) { const q = i / rings, t = (j / seg) * 6.2832, e = 1 + 0.12 * Math.sin(t * 3 + a) + 0.07 * Math.sin(t * 7), x = Math.cos(t) * q * e, z = Math.sin(t) * q * e; pos.push(x * W, Math.max(0.002, height(x, z)), z * D) }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const p = i * seg + j, q = i * seg + ((j + 1) % seg), r = p + seg, s = q + seg; idx.push(p, q, r, q, s, r) }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setIndex(idx); m.computeVertexNormals()
  k.rank = 9; k.add(m, { color: 0x5b4c39, rough: 0.97, surf: 'earth' }); k.rank = 5
  const top = (x: number, z: number) => Math.max(0, height(x / W, z / D))
  const n = [11, 16, 9][shape]
  for (let i = 0; i < n; i++) { const t = i * 2.4 + a, q = Math.sqrt((i + 0.5) / n) * 0.82, x = Math.cos(t) * q * W, z = Math.sin(t) * q * D; bag(k, x, top(x, z) - 0.06, z, 0.12 + k.rnd() * 0.1, sheen(THIN[Math.floor(k.rnd() * THIN.length)]), { tall: 0.65 + k.rnd() * 0.35, lean: (k.rnd() - 0.5) * 0.9, tie: i % 3 !== 0 }) }
  k.rank = 1
  carton(k, W * 0.5, top(W * 0.5, -D * 0.2) - 0.03, -D * 0.2, 0.34, 0.24, 0.28, 0.7, 0.35); flatCarton(k, -W * 0.45, top(-W * 0.45, D * 0.1) + 0.05, D * 0.1, 0.5, 0.4, 0.5); flatCarton(k, W * 0.1, 0.012, -D * 1.02, 0.44, 0.34, -0.3, CARTON)
  if (!k.far) {
    for (let i = 0; i < (k.fine ? 9 : 4); i++) { const t = k.rnd() * 6.28, q = 0.3 + k.rnd() * 0.8, x = Math.cos(t) * q * W, z = Math.sin(t) * q * D; crumple(k, x, top(x, z), z, 0.045 + k.rnd() * 0.05, { color: [0xe4e1d6, 0xc6cbd0, 0xb23c32, 0x3a7a94, 0xd6b13e][i % 5], rough: 0.5 }) }
    for (let i = 0; i < 4; i++) { const t = k.rnd() * 6.28, x = Math.cos(t) * W * 0.95, z = Math.sin(t) * D * 1.05; bottle(k, x, z, k.rnd() * 6, 0, [0x2f6fb0, 0x2f8a4a, 0xc23a30][i % 3]) }
    // Coconut shells and peel
    for (let i = 0; i < 5; i++) { const t = k.rnd() * 6.28, q = 0.6 + k.rnd() * 0.4, x = Math.cos(t) * q * W, z = Math.sin(t) * q * D; k.ball(0.05 + k.rnd() * 0.03, { color: [0x7d8a3c, 0x6b4f2c, 0xb79a3c][i % 3], rough: 0.9 }, x, top(x, z) + 0.03, z, 1.2, 0.8, 1, 9) }
  }
  crumbs(k, W, D, 90)
} }
/** One or two things somebody dropped */
const LOOSE: ((k: StreetKit) => void)[] = [
  (k) => { bottle(k, 0, 0, 0.7); crumple(k, 0.36, 0, 0.12, 0.035, { color: 0xc23a30, rough: 0.4 }, 0.6) },
  (k) => { cup(k, 0, 0, 0.4); if (!k.far) k.add(new THREE.CylinderGeometry(0.044, 0.044, 0.006, 16), { color: 0xf0eee8, rough: 0.4 }, at(0.17, 0.004, -0.08, 0.03)) },
  (k) => { can(k, 0, 0, 1.9, 0xb0282a); crumple(k, -0.3, 0, 0.2, 0.05, { color: 0xe4e1d6, rough: 0.75 }) },
  (k) => crumple(k, 0, 0, 0, 0.13, { color: 0xd3d6d6, rough: 0.35 }, 0.55),
  (k) => { flatCarton(k, 0, 0.006, 0, 0.36, 0.26, 0.5); bottle(k, 0.34, -0.1, 2.4, 0, 0x2f8a4a) },
  (k) => { crumple(k, 0, 0, 0, 0.1, { color: 0x3a6a94, rough: 0.35 }, 0.5); cup(k, 0.3, 0.1, 2, false, 0xd8d3c6) },
]
const loose: Recipe = { shapes: LOOSE.length, midAt: 5, swap: 14, cull: 45, make(k, _l, shape) { LOOSE[shape % LOOSE.length](k) } }
/** Sand and bricks for a house that is being built, tipped at the side of the road */
const sand: Recipe = { shapes: 2, swap: 34, cull: 220, make(k, _l, shape) {
  const W = shape ? 1.1 : 1.45, H = shape ? 0.6 : 0.78, seg = k.fine ? 44 : k.mid ? 22 : 10, a = k.rnd() * 9
  // Loose sand rests at about 34 degrees, with a foot that runs out.
  const rows: [number, number][] = [[0, H], [0.12, H * 0.97], [0.3, H * 0.83], [0.55, H * 0.56], [0.8, H * 0.29], [0.95, H * 0.13], [1.08, H * 0.04], [1.2, 0.002]].map(([r, y]) => [r * W * 0.86, y])
  const g = new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), seg), p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = Math.atan2(z, x), s = 1 + 0.08 * Math.sin(t * 2 + a) + 0.05 * Math.sin(t * 5 - a), y = p.getY(i); p.setXYZ(i, x * s, y * (1 + 0.05 * Math.sin(x * 6 + a) * Math.cos(z * 5)), z * s * 0.72) }
  g.computeVertexNormals(); k.rank = 9; k.add(g, { color: shape ? 0x8d8a83 : 0xb09468, rough: 0.98, surf: 'sand' }); k.rank = 1
  if (!k.far) for (let i = 0; i < (k.fine ? 30 : 12); i++) { const l = Math.floor(i / 10), x = W * 1.12 + (i % 5) * 0.115, z = -0.12 + (Math.floor(i / 5) % 2) * 0.24; k.box(0.105, 0.072, 0.225, 0.004, { color: [0x9a4f38, 0xa85a40, 0x8c452f][i % 3], rough: 0.95 }, x + (k.rnd() - 0.5) * 0.02, 0.037 + l * 0.075, z, 0, (k.rnd() - 0.5) * 0.1) }
  else k.box(0.56, 0.22, 0.46, 0, { color: 0x99503a, rough: 0.95 }, W * 1.12 + 0.23, 0.11, 0)
  if (k.fine) crate(k, at(-W * 1.05, 0, 0.2, 0, 0.4), 0.4, 0.3, 0.2, false, 0x2c5f9e)
} }

export const WASTE_RECIPES = { 'bags-kerb': out, 'bags-dumped': dumped, 'heap-corner': heap, 'litter-loose': loose, 'heap-sand': sand }
