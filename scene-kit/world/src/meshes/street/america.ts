import * as THREE from 'three'
import type { Finish } from '../kit'
import type { Picture } from './atlas'
import { canopy, crate } from './cafe'
import { ALU, ANTHRACITE, BLACK, GALV, GREY_WOOD, HOLE, STEEL, WHITE, enamel, plastic, type Recipe } from './finishes'
import { at, front, type P3, type StreetKit } from './kit'
import { V, bend, round } from './west'

/* ------------------------------------------------------------------ United States */

/** Row of newspaper boxes chained to each other */
const news: Recipe = { shapes: 2, make(k, _l, shape) {
  const list: [number, Picture][] = shape ? [[0xc8281f, 'us-free'], [0x1d4f9c, 'us-news'], [0xe0a81c, 'us-free']] : [[0x1f5a8a, 'us-news'], [0x2f7a4a, 'us-free'], [0x1b1c1e, 'us-news'], [0xd86a1c, 'us-free']]
  list.forEach(([color, name], i) => {
    const f = enamel(color, 0.36), x = (i - (list.length - 1) / 2) * 0.54, z = (k.rnd() - 0.5) * 0.06, m = at(x, 0, z, 0, (k.rnd() - 0.5) * 0.08), put = (w: number, h: number, d: number, r: number, g: Finish, px: number, y: number, pz: number, rx = 0) => { const q = k.sub(); q.box(w, h, d, r, g, px, y, pz, rx); k.include(q, m) }
    for (const s of [-1, 1]) { put(0.035, 0.42, 0.035, 0.004, f, s * 0.17, 0.21, -0.12); put(0.035, 0.42, 0.035, 0.004, f, s * 0.17, 0.21, 0.13); put(0.05, 0.03, 0.42, 0.006, f, s * 0.17, 0.015, 0) }
    put(0.46, 0.72, 0.4, 0.02, f, 0, 0.78, 0.01); put(0.47, 0.03, 0.42, 0.012, f, 0, 1.15, 0.01)
    put(0.39, 0.42, 0.012, 0.005, f, 0, 0.83, -0.196); put(0.33, 0.34, 0.008, 0.003, { color: 0x1a2024, rough: 0.08 }, 0, 0.84, -0.2)
    put(0.2, 0.025, 0.035, 0.008, STEEL, 0, 1.0, -0.215)
    k.card('newspaper', 0.27, 0.32, m.clone().multiply(front(0, 0.83, -0.2045)), { color: 0xe4dfd1, rough: 0.5 }).card(name, 0.4, 0.15, m.clone().multiply(front(0, 0.52, -0.1915)), f).card(name, 0.34, 0.1275, m.clone().multiply(at(-0.2315, 0.92, 0, 0, -Math.PI / 2)), f)
    if (name === 'us-news') { put(0.13, 0.2, 0.09, 0.012, f, 0.12, 1.24, -0.1); put(0.05, 0.06, 0.01, 0.003, STEEL, 0.12, 1.27, -0.148) }
    k.card('stickers', 0.24, 0.17, m.clone().multiply(at(0.2315, 0.75 + (i % 2) * 0.16, 0, 0, Math.PI / 2)), f).card('scribble', 0.26, 0.18, m.clone().multiply(front(-0.05, 0.62, -0.1918)), f)
    if (k.fine) k.grit(0.6, 0.56, x)
  })
} }
/** Orange and white chimney that carries steam from the mains above the traffic, with cones round it. The steam itself is not here. */
const steam: Recipe = { swap: 40, cull: 260, make(k) {
  const o = enamel(0xe0561c, 0.45), w = enamel(0xe9e6dc, 0.45), n = 6, h = 2.6
  k.turn([[0.42, 0], [0.42, 0.03], [0.34, 0.05], [0.3, 0.12], [0.27, 0.16]], enamel(0x3a3c3e, 0.6), { seg: 30 })
  for (let i = 0; i < n; i++) k.turn([[0.255, 0.14 + (i * h) / n], [0.255, 0.14 + ((i + 1) * h) / n]], i % 2 ? w : o, { seg: 34 })
  k.turn([[0.25, 2.74], [0.272, 2.745], [0.272, 2.79], [0.255, 2.8], [0.235, 2.79], [0.23, 2.5]], o, { seg: 34 }).turn([[0.232, 2.52], [0, 2.5]], HOLE, { seg: 20 })
  for (const y of [0.95, 1.85]) k.turn([[0.256, y - 0.02], [0.266, y - 0.016], [0.266, y + 0.016], [0.256, y + 0.02]], GALV, { seg: 34 })
  if (k.fine) for (const y of [0.95, 1.85]) round(4, (a) => k.bolt([Math.sin(a) * 0.266, y, Math.cos(a) * 0.266], [Math.sin(a), 0, Math.cos(a)], 0.009), 0.6)
  for (const [x, z] of [[-0.75, -0.45], [0.75, -0.3], [0.1, 0.85]]) k.box(0.36, 0.03, 0.36, 0.008, BLACK, x, 0.015, z).turn([[0.14, 0.028], [0.13, 0.045], [0.03, 0.7], [0, 0.705]], { color: 0xe8481c, rough: 0.5 }, { x, z, seg: 24 }).turn([[0.1, 0.27], [0.078, 0.41]], WHITE, { x, z, seg: 24 }).turn([[0.0665, 0.49], [0.052, 0.58]], WHITE, { x, z, seg: 24 })
  k.wrap('stickers', 0.2565, 1.2, 1.42, 0.4, 1.4, w).wrap('torn', 0.2565, 0.5, 0.9, -1.4, -0.4, o).grit(1.4)
} }
/** Rural letter box on a timber post, flag up when there is mail to take */
const mailbox: Recipe = { shapes: 2, make(k, _l, shape) {
  const f = shape ? enamel(0x1d1f21, 0.4) : { ...GALV, color: 0xa9adae }, wood: Finish = { ...GREY_WOOD, color: 0x9a8264 }, y = 1.06
  k.box(0.095, 1.16, 0.095, 0.006, wood, 0, 0.5, 0.06).box(0.09, 0.09, 0.72, 0.006, wood, 0, 0.97, -0.05).box(0.16, 0.02, 0.5, 0.004, wood, 0, 1.025, -0.08).strap([[0, 0.66, 0.02], [0, 0.94, -0.24]], 0.07, 0.07, wood, bend)
  const s = new THREE.Shape(); s.moveTo(-0.083, 0); s.lineTo(0.083, 0); s.lineTo(0.083, 0.13); s.absarc(0, 0.13, 0.083, 0, Math.PI, false); s.closePath()
  k.extrude(s, 0.46, 0.003, f, at(0, y - 0.02, -0.3), 18)
  const d = new THREE.Shape(); d.moveTo(-0.088, -0.004); d.lineTo(0.088, -0.004); d.lineTo(0.088, 0.13); d.absarc(0, 0.13, 0.088, 0, Math.PI, false); d.closePath()
  k.extrude(d, 0.018, 0.004, f, at(0, y - 0.02, -0.315), 18).box(0.03, 0.05, 0.014, 0.004, STEEL, 0, y + 0.17, -0.325).card('us-box', 0.13, 0.052, front(0, y + 0.075, -0.3192), f).card('us-box', 0.2, 0.08, at(-0.0868, y + 0.06, -0.06, 0, -Math.PI / 2), f)
  k.box(0.004, shape ? 0.17 : 0.05, shape ? 0.03 : 0.17, 0.001, enamel(0xc0221c, 0.4), 0.0885, y + (shape ? 0.14 : 0.06), -0.12).box(0.004, 0.07, shape ? 0.07 : 0.03, 0.001, enamel(0xc0221c, 0.4), 0.0885, y + (shape ? 0.22 : 0.06), shape ? -0.14 : -0.04)
  if (shape && k.fine) k.box(0.1, 0.14, 0.34, 0.004, { color: 0xc8322a, rough: 0.4 }, 0.17, 0.94, -0.12).card('us-news', 0.3, 0.11, at(0.2205, 0.95, -0.12, 0, Math.PI / 2), { color: 0xc8322a, rough: 0.4 }) // newspaper tube
  if (k.fine) { for (let i = 0; i < 220; i++) { const a = k.rnd() * 6.28, r = 0.05 + k.rnd() * k.rnd() * 0.2, h = 0.05 + k.rnd() * 0.17, g = new THREE.PlaneGeometry(0.007, h, 1, 3).translate(0, h / 2, 0), p = g.attributes.position, lean = 0.3 + k.rnd() * 1.6; for (let j = 0; j < p.count; j++) { const t = p.getY(j) / h; p.setX(j, p.getX(j) * (1.05 - t)); p.setZ(j, lean * h * t * t * 0.6) } g.computeVertexNormals(); k.add(g, { color: [0x4f6a2c, 0x647a38, 0x7a7a42][i % 3], rough: 0.95 }, at(Math.sin(a) * r, 0, 0.06 + Math.cos(a) * r, 0, k.rnd() * 6.28)) } k.grit(0.7, 0.7, 0, 0.05) }
} }
/** Bay of the steel and plywood sheds that stand over New York pavements for years. 3 m long along x, 2.6 m deep, rows of them join up. */
const shed: Recipe = { swap: 45, cull: 300, make(k) {
  const g = enamel(0x5a6a72, 0.5), ply: Finish = { surf: 'wood', color: 0x2f5f45, rough: 0.7 }, plank: Finish = { surf: 'wood', color: 0x9a7f58, rough: 0.85 }, L = 3, D = 2.4, H = 2.75
  for (const z of [-D / 2, D / 2]) {
    for (const x of [-L / 2 + 0.05, L / 2 - 0.05]) k.turn([[0.05, 0.09], [0.05, H]], g, { x, z, seg: 18 }).box(0.2, 0.012, 0.2, 0.003, g, x, 0.085, z).box(0.3, 0.075, 0.3, 0.004, plank, x, 0.04, z).turn([[0.055, 1.2], [0.062, 1.205], [0.062, 1.27], [0.055, 1.275]], g, { x, z, seg: 18 })
    k.box(L, 0.16, 0.012, 0.002, g, 0, H + 0.08, z).box(L, 0.012, 0.1, 0.002, g, 0, H + 0.16, z).box(L, 0.012, 0.1, 0.002, g, 0, H, z) // I-beam
    k.sweep([V(-L / 2, 1.0, z), V(L / 2, 1.0, z)], 0.02, g, 10).sweep([V(-L / 2 + 0.02, H - 0.55, z), V(-L / 2 + 0.6, H, z)], 0.018, g, 8).sweep([V(-L / 2 + 0.05, 0.4, z), V(L / 2, 2.3, z)], 0.017, g, 8)
  }
  k.sweep([V(-L / 2 + 0.02, 2.2, -D / 2), V(-L / 2 + 0.02, 2.2, D / 2)], 0.018, g, 8)
  for (let i = 0; i < (k.far ? 0 : 6); i++) k.box(0.05, 0.16, D + 0.3, 0.004, g, (i - 2.5) * 0.5, H + 0.25, 0)
  if (k.far) k.box(L, 0.18, D + 0.3, 0, g, 0, H + 0.25, 0)
  for (let i = 0; i < (k.far ? 1 : 10); i++) k.box(L, 0.045, k.far ? D + 0.3 : (D + 0.3) / 10 - 0.008, 0.004, plank, 0, H + 0.355, k.far ? 0 : (i - 4.5) * ((D + 0.3) / 10))
  // Parapet of green painted plywood, bills and permits, tube lights below
  for (const z of [-D / 2 - 0.14]) { for (let i = 0; i < 3; i++) k.box(L / 3 - 0.006, 1.05, 0.02, 0.002, ply, (i - 1) * (L / 3), H + 0.86, z); for (const x of [-1.2, 0, 1.2]) k.box(0.05, 1.05, 0.08, 0.004, plank, x, H + 0.86, z + 0.05); k.card('us-shed', 0.9, 0.375, front(-0.75, H + 0.95, z - 0.0108), WHITE).card('torn', 0.8, 0.5, front(0.7, H + 0.8, z - 0.0108), ply) }
  k.box(L, 0.05, 0.07, 0.006, { color: 0xd9dcda, rough: 0.5 }, 0, H - 0.03, 0.2).box(1.2, 0.03, 0.05, 0.01, { color: 0xeef4ff, rough: 0.3, glow: 1.4 }, 0, H - 0.07, 0.2)
  if (!k.far) k.tube([[-1.5, H - 0.02, 0.24], [-0.8, H - 0.12, 0.24], [0, H - 0.03, 0.24], [0.8, H - 0.12, 0.24], [1.5, H - 0.02, 0.24]], 0.007, { color: 0xe8a81c, rough: 0.5 }, 24, 6)
  if (k.fine) for (const x of [-L / 2 + 0.05, L / 2 - 0.05]) { for (const z of [-D / 2, D / 2]) { for (const [a, b] of [[-0.07, -0.07], [0.07, 0.07]]) k.bolt([x + a, 0.092, z + b], [0, 1, 0], 0.008); k.grit(0.6, 0.6, x, z); for (const y of [1.0, 2.2]) k.box(0.12, 0.07, 0.12, 0.012, GALV, x, y, z).bolt([x + 0.06, y, z - 0.03], [1, 0, 0], 0.01) } if (x < 0) k.wrap('stickers', 0.0512, 1.42, 1.56, -1.6, 1.2, g, x, -D / 2).wrap('torn', 0.0512, 1.6, 1.9, -1.6, 1.4, g, x, -D / 2) }
} }

/* ------------------------------------------------------------------ Mexico */

const bulbs: Finish = { color: 0xfff0d2, rough: 0.2, glow: 1.6 }
/** Taco stand: steel cart with a turning spit of pork, griddle, salsas in bowls, tarpaulin roof and stools */
const tacos: Recipe = { swap: 32, cull: 220, make(k) {
  const s = { ...STEEL, color: 0xb9bdbf, rough: 0.34 }, w = 2.0, d = 0.8, y = 0.92, red = enamel(0xc4181c, 0.4), yel = enamel(0xf0b81c, 0.45)
  k.box(w, 0.62, d, 0.015, red, 0, 0.55, 0).box(w + 0.06, 0.035, d + 0.1, 0.012, s, 0, y - 0.018, 0).box(w - 0.02, 0.06, 0.012, 0.003, yel, 0, 0.8, -d / 2 - 0.004).card('mx-tacos', 1.5, 0.375, front(0, 0.55, -d / 2 - 0.0015), red)
  for (const x of [-0.7, 0.7]) for (const z of [-0.42, 0.42]) { const m = at(x, 0.21, z, Math.PI / 2); k.turn([[0.12, -0.05], [0.2, -0.055], [0.21, -0.03], [0.21, 0.03], [0.2, 0.055], [0.12, 0.05]], { color: 0x16171a, rough: 0.88 }, { m, seg: 30 }).turn([[0, -0.04], [0.12, -0.05], [0.125, 0.05], [0, 0.04]], GALV, { m, seg: 20 }) }
  // Spit: cone of marinated meat in slices, pineapple on top, burner behind it
  const px = -0.62
  k.turn([[0.14, y], [0.15, y + 0.01], [0.14, y + 0.03], [0, y + 0.03]], s, { x: px, seg: 26 }).tube([[px, y, 0], [px, y + 0.86, 0]], 0.008, STEEL, 1, 8)
  if (k.far) k.turn([[0.06, y + 0.05], [0.13, y + 0.4], [0.1, y + 0.62]], { color: 0xb8431a, rough: 0.5 }, { x: px, seg: 8 })
  else for (let i = 0, n = k.mid ? 9 : 24; i < n; i++) { const t = i / (n - 1), r = 0.055 + Math.sin(Math.min(1, t * 1.25) * 1.5) * 0.085 - Math.max(0, t - 0.85) * 0.2, h = 0.58 / n; k.turn([[r * 0.8, 0], [r, h * 0.3], [r * 0.98, h * 0.8], [r * 0.75, h * 1.05], [0, h * 1.05]], { color: [0xb23c16, 0xc24e1e, 0x8f2c10, 0xcf6428][i % 4], rough: 0.34 }, { m: at(px + (k.rnd() - 0.5) * 0.012, y + 0.05 + t * 0.56, (k.rnd() - 0.5) * 0.012, (k.rnd() - 0.5) * 0.1, 0, (k.rnd() - 0.5) * 0.1), seg: 18, flutes: k.fine ? 5 : 0, depth: 0.01 }) }
  k.turn([[0.05, 0], [0.062, 0.03], [0.055, 0.12], [0.03, 0.13], [0, 0.13]], { color: 0xe0a92a, rough: 0.6 }, { m: at(px, y + 0.66, 0), seg: 16 })
  if (!k.far) for (let i = 0; i < 9; i++) { const a = i * 2.4; k.strap([[px + Math.sin(a) * 0.01, y + 0.78, Math.cos(a) * 0.01], [px + Math.sin(a) * 0.05, y + 0.86, Math.cos(a) * 0.05], [px + Math.sin(a) * 0.09, y + 0.87, Math.cos(a) * 0.09]], 0.018, 0.003, { color: 0x5f7a34, rough: 0.7 }, [Math.cos(a), 0, -Math.sin(a)], 6) }
  k.box(0.26, 0.52, 0.06, 0.008, ANTHRACITE, px, y + 0.32, 0.22); for (let i = 0; i < 4; i++) k.box(0.2, 0.08, 0.01, 0.002, { color: 0xff5a1c, rough: 0.6, glow: 1.5 }, px, y + 0.12 + i * 0.125, 0.186)
  // Griddle with meat and tortillas, salsa bowls, limes, cloth-wrapped tortillas
  k.box(0.72, 0.03, 0.5, 0.006, { color: 0x24211f, rough: 0.35, metal: 0.5 }, 0.0, y + 0.03, 0.05).pic('food-skewers', new THREE.CircleGeometry(0.17, k.far ? 6 : 22).rotateX(-Math.PI / 2).scale(1.2, 1, 1), { rough: 0.3 }, at(0.12, y + 0.05, 0.07), [0.2, 0.2, 0.6, 0.6])
  if (!k.far) for (let i = 0; i < 8; i++) k.turn([[0, 0], [0.062, 0], [0.064, 0.002], [0, 0.004]], { color: [0xe3c88c, 0xd8b873, 0xe9d49c][i % 3], rough: 0.8 }, { m: at(-0.25 + (i % 2) * 0.13 + k.rnd() * 0.01, y + 0.046 + (i > 3 ? 0.004 : 0), -0.08 + Math.floor((i % 4) / 2) * 0.14 + k.rnd() * 0.02, k.rnd() * 0.05), seg: 18 })
  for (const [x, c] of [[0.5, 0xa81c12], [0.64, 0x4f8a2a], [0.78, 0xd8481c], [0.92, 0xe9e2cc]] as const) k.turn([[0, 0], [0.03, 0], [0.058, 0.05], [0.062, 0.052], [0.056, 0.05], [0, 0.036]], { color: 0x4a3a32, rough: 0.3 }, { m: at(x, y, -0.24), seg: 20 }).turn([[0.052, 0.042], [0, 0.046]], { color: c, rough: 0.2 }, { m: at(x, y, -0.24), seg: 16 })
  if (k.fine) { for (let i = 0; i < 14; i++) k.ball(0.019, { color: i % 3 ? 0x7fae2f : 0x9cc24a, rough: 0.35 }, 0.62 + (i % 5) * 0.036, y + 0.018 + (i > 9 ? 0.03 : 0), -0.05 + Math.floor((i % 10) / 5) * 0.036, 1.1, 0.95, 1, 9); k.box(0.2, 0.1, 0.18, 0.04, { color: 0xd8d2c4, rough: 0.95 }, 0.72, y + 0.05, 0.16, 0, 0.2).box(0.19, 0.008, 0.05, 0.002, { color: 0x2a6fb0, rough: 0.95 }, 0.72, y + 0.103, 0.16, 0, 0.2).turn([[0.03, 0], [0.03, 0.09], [0, 0.09]], { color: 0xf1f1ec, rough: 0.4 }, { m: at(0.9, y, 0.2), seg: 14 }); for (let i = 0; i < 7; i++) k.turn([[0, 0], [0.09, 0], [0.105, 0.008], [0, 0.006]], { color: [0xc4381c, 0x2a7fb0, 0x3f9a4a][i % 3], rough: 0.4 }, { m: at(0.35, y + i * 0.007, -0.26), seg: 18 }) }
  // Tarpaulin roof on four poles with bulbs
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.tube([[x * (w / 2 + 0.05), z < 0 ? 0 : 0, z * 0.62], [x * (w / 2 + 0.05), z < 0 ? 2.05 : 2.35, z * 0.62]], 0.016, GALV, 1, 10)
  const N = k.far ? 2 : 16, g = new THREE.PlaneGeometry(w + 0.5, 1.75, N, k.far ? 1 : 10).rotateX(-Math.PI / 2), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / (w + 0.5), v = p.getZ(i) / 1.75; p.setY(i, 2.22 + v * 0.34 - (1 - 4 * u * u) * (1 - 4 * v * v) * 0.09 + Math.sin(u * 30 + v * 7) * 0.004) }
  g.computeVertexNormals(); const under = g.clone(), ix = under.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a) } under.computeVertexNormals()
  const cloth: Finish = { color: 0xd81e6a, rough: 0.5 }; k.rank = 6; k.add(g, cloth).add(under.translate(0, -0.004, 0), cloth); k.rank = 1
  k.box(w + 0.5, 0.2, 0.008, 0, cloth, 0, 1.96, -0.875)
  for (const x of [-0.5, 0.5]) { k.ball(0.034, bulbs, x, 1.86, -0.1, 1, 1.2, 1, 12); if (!k.far) k.tube([[x, 1.9, -0.1], [x, 2.14, -0.1]], 0.004, BLACK, 1, 5) }
  k.box(0.42, 0.56, 0.01, 0.003, WHITE, 1.02, 1.42, -0.64).card('mx-menu', 0.41, 0.55, front(1.02, 1.42, -0.6458), WHITE)
  for (const x of [-0.6, 0.05, 0.7]) k.turn([[0.15, 0.44], [0.16, 0.45], [0.16, 0.475], [0.14, 0.49], [0, 0.49]], red, { x, z: -0.95, seg: 26 }).turn([[0.17, 0], [0.17, 0.01], [0.03, 0.03], [0.02, 0.05], [0.02, 0.44]], GALV, { x, z: -0.95, seg: 20 })
  k.turn([[0, 0], [0.15, 0], [0.155, 0.03], [0.155, 0.44], [0.12, 0.52], [0.05, 0.54], [0.05, 0.6], [0, 0.6]], enamel(0x9aa3a6, 0.5), { x: 1.35, z: 0.2, seg: 24 })
  if (k.fine) crate(k, at(1.42, 0, -0.25, 0, 0.2), 0.42, 0.32, 0.26, false, 0xc4281c)
  if (k.fine) k.grit(3.2, 1.8)
} }
/** Shoe-shine chair with its canopy, foot rests and drawer of polish */
const bolero: Recipe = { make(k) {
  const f = enamel(0x1f5f8f, 0.4), pad: Finish = { color: 0x7a1c1c, rough: 0.45 }
  k.box(0.62, 0.5, 0.72, 0.012, f, 0, 0.31, 0.1).box(0.66, 0.03, 0.76, 0.01, STEEL, 0, 0.57, 0.1).box(0.56, 0.11, 0.5, 0.045, pad, 0, 0.64, 0.16).box(0.56, 0.62, 0.1, 0.045, pad, 0, 0.98, 0.43, 0.12)
  k.box(0.6, 0.3, 0.02, 0.006, f, 0, 0.36, -0.272).box(0.1, 0.02, 0.03, 0.004, STEEL, 0, 0.44, -0.29).box(0.66, 0.24, 0.42, 0.012, f, 0, 0.12, -0.5).box(0.64, 0.012, 0.4, 0.003, { ...GREY_WOOD, color: 0x8a6a48 }, 0, 0.246, -0.5)
  for (const s of [-1, 1]) { k.turn([[0.012, 0.25], [0.012, 0.44]], STEEL, { x: s * 0.13, z: -0.46, seg: 10 }).box(0.09, 0.02, 0.24, 0.008, { color: 0xb08a42, metal: 0.9, rough: 0.35 }, s * 0.13, 0.455, -0.48, 0.25); k.pipe([[s * 0.3, 0.58, -0.12], [s * 0.3, 0.82, -0.12], [s * 0.3, 0.84, 0.36]], 0.014, STEEL, 0.05, 10); k.rank = 8; k.tube([[s * 0.31, 0.02, 0.46], [s * 0.31, 2.05, 0.46]], 0.014, STEEL, 1, 10); k.rank = 1 }
  const N = k.far ? 2 : 14, g = new THREE.CylinderGeometry(0.62, 0.62, 0.84, N, 1, true, Math.PI - 0.95, 1.6).rotateZ(Math.PI / 2).rotateX(0), c: Finish = { color: 0x2f6f3f, rough: 0.8 }
  void g; for (const flip of [0, 1]) { const q = new THREE.PlaneGeometry(0.84, 1.2, 1, N).rotateX(flip ? Math.PI / 2 : -Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getZ(i) / 1.2 + 0.5; p.setY(i, 2.02 + Math.sin(t * Math.PI * 0.62 + 0.55) * 0.2 - 0.12 - flip * 0.004); p.setZ(i, -0.62 + t * 1.12) } q.computeVertexNormals(); k.rank = 5; k.add(q, c); k.rank = 1 }
  k.box(0.84, 0.13, 0.006, 0, c, 0, 1.93, -0.62)
  if (k.fine) { for (const [x, q] of [[0.36, 0x8a1c1c], [0.36, 0x2a2a2a]] as const) void [x, q]; for (let i = 0; i < 5; i++) k.turn([[0, 0], [0.034, 0], [0.034, 0.018], [0, 0.02]], { color: [0x2a2a2a, 0x7a3a1c, 0xb3281f, 0xe3dcc8, 0x3a2412][i], rough: 0.3, metal: 0.4 }, { m: at(-0.24 + i * 0.085, 0.253, -0.36), seg: 18 }); k.box(0.16, 0.03, 0.05, 0.01, { ...GREY_WOOD, color: 0x7a4a2a }, 0.2, 0.27, -0.6, 0, 0.5).box(0.15, 0.025, 0.045, 0.004, { color: 0x1a1512, rough: 0.95 }, 0.2, 0.295, -0.6, 0, 0.5).card('stickers', 0.3, 0.21, at(0.3115, 0.34, 0.1, 0, Math.PI / 2), f).pic('newspaper', new THREE.PlaneGeometry(0.24, 0.32).rotateX(-Math.PI / 2), WHITE, at(0.03, 0.698, 0.12, 0, 2.8)).grit(1, 1.5) }
} }

/* ------------------------------------------------------------------ Brazil */

/** The egg: fibreglass hood over a public telephone on a post */
const orelhao: Recipe = { shapes: 2, make(k, _l, shape) {
  const c: Finish = { color: shape ? 0xe8791c : 0x1f5fb0, rough: 0.3, surf: 'metal-painted' }, inner: Finish = { color: shape ? 0xe9d9b8 : 0xdfe6ea, rough: 0.45 }, y = 1.52
  k.turn([[0.045, 0], [0.045, 1.28]], enamel(0x4a5054, 0.5), { z: 0.18, seg: 22 }).collar(0.07, 0, 0.18).tube([[0, 1.25, 0.18], [0, 1.5, 0.28]], 0.03, enamel(0x4a5054, 0.5), 1, 12)
  // Egg cut open to the front and below: outside, inside and the rolled lip between them
  const A = k.far ? 8 : k.mid ? 16 : 30, B = k.far ? 5 : k.mid ? 9 : 18, cut = 0.98, at0 = (i: number, j: number, r: number): P3 => { const a = (i / A) * 6.2832, t = (j / B) * (Math.PI - cut); const s = Math.sin(t), q = Math.cos(t), u = V(Math.sin(a) * s * 0.44 * r, Math.cos(a) * s * 0.53 * r, q * 0.42 * r).applyAxisAngle(bendV, 0.42); return [u.x, y + u.y, u.z + 0.02] }
  for (const [r, f, flip] of [[1, c, 1], [0.955, inner, 0]] as const) {
    const pos: number[] = [], ix: number[] = []
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) pos.push(...at0(i, j, r))
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix.push(...(flip ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])) }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); k.add(g, f)
  }
  k.sweep(Array.from({ length: A + 1 }, (_, i) => V(...at0(i, B, 0.977))), 0.0145, c, 8)
  // The telephone
  k.box(0.22, 0.36, 0.11, 0.018, { color: 0x2f5f9c, rough: 0.35 }, 0, 1.46, 0.27).card('br-phone', 0.2, 0.33, front(0, 1.46, 0.2142), { color: 0x1b4ea0, rough: 0.35 }).box(0.055, 0.22, 0.05, 0.02, BLACK, 0.13, 1.47, 0.2).ball(0.032, BLACK, 0.13, 1.57, 0.185, 1, 0.8, 1, 12).ball(0.032, BLACK, 0.13, 1.37, 0.185, 1, 0.8, 1, 12)
  if (!k.far) k.tube([[0.13, 1.34, 0.19], [0.16, 1.2, 0.16], [0.09, 1.14, 0.18], [0.04, 1.24, 0.24], [0.03, 1.29, 0.27]], 0.008, STEEL, 20, 7)
  k.card('stickers', 0.24, 0.17, at(0.16, 1.68, 0.34, -0.5, -0.45).multiply(at(0, 0, 0, 0, Math.PI)), inner)
  if (k.fine) k.wrap('stickers', 0.0458, 0.7, 0.86, -1.2, 1.6, GALV, 0, 0.18).wrap('torn', 0.0458, 0.92, 1.18, -1.8, 1.2, GALV, 0, 0.18).grit(0.6, 0.6, 0, 0.18)
} }
const bendV = new THREE.Vector3(1, 0, 0)
/** Coconut stall: cooler box, green coconuts in a heap, a cut one with a straw, big parasol */
const coco: Recipe = { swap: 32, cull: 220, make(k) {
  const g = enamel(0x1f8a3f, 0.42), nut = [0x5f8f35, 0x6fa03e, 0x86a648, 0x527d2c]
  k.box(1.3, 0.74, 0.62, 0.02, g, 0, 0.47, 0).box(1.34, 0.05, 0.66, 0.015, STEEL, 0, 0.865, 0).card('br-coco', 1.2, 0.3, front(0, 0.5, -0.3115), g).box(0.6, 0.03, 0.5, 0.01, STEEL, -0.28, 0.9, 0).box(0.12, 0.03, 0.03, 0.008, BLACK, -0.28, 0.925, -0.12)
  for (const x of [-0.5, 0.5]) for (const z of [-0.2, 0.2]) k.turn([[0, 0], [0.05, 0], [0.05, 0.02], [0.02, 0.03], [0.02, 0.1]], BLACK, { x, z, seg: 14 })
  const cocoAt = (x: number, y: number, z: number, i: number) => { const m = at(x, y, z, k.rnd() * 2, k.rnd() * 6, k.rnd() * 2, 0.92 + k.rnd() * 0.16); k.turn([[0, -0.115], [0.05, -0.105], [0.09, -0.05], [0.098, 0.01], [0.085, 0.07], [0.045, 0.108], [0.02, 0.116], [0, 0.112]], { color: nut[i % 4], rough: 0.42 }, { m, seg: k.fine ? 9 : 5 }); if (k.fine) k.ball(0.02, { color: 0x6b5a3a, rough: 0.9 }, 0, 0, 0, 1, 1, 1, 6) }
  if (k.far) k.ball(0.4, { color: nut[1], rough: 0.7 }, 1.0, 0.05, -0.1, 1, 0.9, 0.8)
  else for (let i = 0, n = 0; i < 4; i++) { const r = 0.42 - i * 0.11, c = Math.max(1, Math.round((r * 6.28) / 0.19)); for (let ring = r; ring > 0.02; ring -= 0.19) { const m = Math.max(1, Math.round((ring * 6.28) / 0.2)); for (let j = 0; j < m; j++) { const a = (j / m) * 6.283 + i; cocoAt(1.05 + Math.cos(a) * ring, 0.1 + i * 0.15, -0.05 + Math.sin(a) * ring * 0.85, n++) } } void c }
  // On the counter: three ready to drink, knife, straws
  if (!k.far) for (const [x, z] of [[0.18, -0.12], [0.38, -0.06], [0.52, 0.14]]) k.turn([[0, 0], [0.06, 0], [0.09, 0.05], [0.085, 0.13], [0.045, 0.165], [0.042, 0.17], [0.03, 0.168]], { color: nut[1], rough: 0.45 }, { m: at(x, 0.89, z), seg: 16 }).turn([[0.044, 0.168], [0.02, 0.172], [0, 0.165]], { color: 0xf3efe2, rough: 0.5 }, { m: at(x, 0.89, z), seg: 14 }).tube([[x, 1.05, z], [x + 0.02, 1.17, z - 0.01], [x + 0.06, 1.2, z - 0.02]], 0.0035, { color: 0xd8322a, rough: 0.4 }, 8, 6)
  if (k.fine) k.box(0.3, 0.004, 0.05, 0.001, STEEL, 0.42, 0.895, -0.22, 0, 0.3).box(0.11, 0.022, 0.03, 0.008, { ...GREY_WOOD, color: 0x5a3a22 }, 0.22, 0.9, -0.16, 0, 0.3)
  k.rank = 10; k.turn([[0.02, 0.9], [0.02, 2.55], [0, 2.56]], WHITE, { x: 0, z: 0.24, seg: 14 }); k.rank = 1
  canopy(k, 0, 0.24, { R: 1.35, top: 2.55, low: 2.08, cloth: [{ color: 0x1f8a3f, rough: 0.8 }, { color: 0xf3d23a, rough: 0.8 }], wood: ALU })
  crate(k, at(-0.98, 0, 0.05, 0, 0.1), 0.46, 0.34, 0.3, false, 0x2a5fa5); k.box(0.34, 0.05, 0.34, 0.015, plastic(0xf1f1ec), -1.0, 0.45, -0.75).turn([[0.13, 0], [0.12, 0.42]], plastic(0xf1f1ec), { x: -1.0, z: -0.75, seg: 4, spin: 0.785 })
  if (k.fine) k.grit(3, 1.6)
} }

export const AMERICA = { 'news-boxes': news, 'steam-stack': steam, 'mailbox-villa': mailbox, 'shed-scaffold': shed, 'stall-tacos': tacos, 'chair-bolero': bolero, 'phone-orelhao': orelhao, 'stall-coco': coco } as const
export type { StreetKit }
