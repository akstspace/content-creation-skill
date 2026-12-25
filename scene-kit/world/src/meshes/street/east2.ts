import * as THREE from 'three'
import type { Finish } from '../kit'
import type { Picture } from './atlas'
import { ALU, ANTHRACITE, BLACK, GALV, HOLE, STEEL, TEAK, WHITE, enamel, granite, plastic, type Recipe } from './finishes'
import { at, front, type P3, type StreetKit } from './kit'
import { stool } from './stalls'
import { V, round } from './west'

/* ------------------------------------------------------------------ China */

const CHROME: Finish = { ...STEEL, color: 0xb9bdbf, rough: 0.3 }
/** Two-wing notice case on steel legs with a small roof, sheets pinned behind glass */
const notice: Recipe = { swap: 36, make(k) {
  const W = 2.5, H = 1.2, y = 1.42, tile: Finish = { surf: 'tiles-clay', color: 0x5f6a66, rough: 0.6 }
  for (const s of [-1, 1]) { k.box(0.09, 2.15, 0.09, 0.008, CHROME, s * (W / 2 + 0.06), 1.075, 0).box(0.2, 0.012, 0.2, 0.004, CHROME, s * (W / 2 + 0.06), 0.006, 0); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.bolt([s * (W / 2 + 0.06) + a * 0.075, 0.012, b * 0.075], [0, 1, 0], 0.009) }
  k.box(W, H + 0.12, 0.06, 0.008, CHROME, 0, y, 0.035).box(W, 0.06, 0.1, 0.006, CHROME, 0, y - H / 2 - 0.03, 0).box(W, 0.06, 0.1, 0.006, CHROME, 0, y + H / 2 + 0.03, 0)
  for (const x of [-W / 2 + 0.02, 0, W / 2 - 0.02]) k.box(0.045, H, 0.1, 0.005, CHROME, x, y, 0)
  k.card('cn-board', W - 0.06, H, front(0, y, 0.003), { rough: 0.7 })
  for (const s of [-1, 1]) { k.pane(W / 2 - 0.06, H - 0.02, at((s * W) / 4, y, -0.034), 0xeaf4f2, 0.08); if (k.fine) k.box(0.02, 0.07, 0.014, 0.004, BLACK, s * 0.05, y - 0.1, -0.052).box(0.03, 0.03, 0.01, 0.003, STEEL, s * 0.05, y - 0.2, -0.05) }
  k.box(W - 0.1, 0.02, 0.03, 0.004, { color: 0xf4f8ff, rough: 0.3, glow: 1.1 }, 0, y + H / 2 - 0.015, -0.01)
  // Roof: small tiled saddle with a rolled ridge and upturned ends
  const a = 0.5; for (const s of [-1, 1]) k.box(W + 0.44, 0.03, 0.34, 0.004, tile, 0, 2.23, s * 0.145, s * a)
  k.sweep(Array.from({ length: k.far ? 3 : 13 }, (_, i, l = k.far ? 2 : 12) => { const u = (i / l) * 2 - 1; return V(u * (W / 2 + 0.24), 2.33 + u * u * u * u * 0.07, 0) }), 0.035, { color: 0x4a5450, rough: 0.55 }, 10)
  if (k.fine) for (const s of [-1, 1]) for (let i = 0; i < 22; i++) k.sweep([V((i - 10.5) * 0.132, 2.325, s * 0.02), V((i - 10.5) * 0.132, 2.158, s * 0.3)], 0.014, tile, 6)
  k.box(W + 0.1, 0.05, 0.16, 0.006, enamel(0x8e2a20, 0.45), 0, 2.135, 0)
  k.card('stickers', 0.24, 0.17, front(-0.9, y - 0.3, -0.0395), {}).card('scribble', 0.5, 0.34, at(0.5, y - 0.1, 0.0655), CHROME); if (k.fine) for (const s of [-1, 1]) k.collar(0.1, s * (W / 2 + 0.06)).grit(0.5, 0.5, s * (W / 2 + 0.06))
} }

/** Lean-to where electric scooters are charged: socket boxes with codes, kerb rail, sheet roof */
const charger: Recipe = { swap: 36, make(k) {
  const L = 3.6, f = enamel(0x2f7a52, 0.45), roof: Finish = { color: 0x9fc4cc, rough: 0.3 }
  for (const x of [-L / 2 + 0.1, L / 2 - 0.1]) { k.box(0.08, 2.3, 0.08, 0.006, f, x, 1.15, 0.55).box(0.2, 0.012, 0.2, 0.003, f, x, 0.006, 0.55); for (const s of [-1, 1]) k.bolt([x + s * 0.07, 0.012, 0.55 - 0.07], [0, 1, 0], 0.009); k.sweep([V(x, 2.0, 0.55), V(x, 2.3, 0.1), V(x, 2.42, -0.95)], 0.028, f, 4) }
  k.box(L, 0.07, 0.05, 0.005, f, 0, 2.27, 0.55).box(L, 0.06, 0.04, 0.004, f, 0, 2.43, -0.9).box(L, 0.05, 0.04, 0.004, f, 0, 2.38, -0.2)
  if (k.far) k.box(L + 0.3, 0.02, 1.7, 0, roof, 0, 2.4, -0.2, 0.1); else { const N = k.mid ? 60 : 150, g = new THREE.PlaneGeometry(L + 0.3, 1.72, N, 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin((p.getX(i) / 0.12) * 6.283) * 0.012); g.computeVertexNormals(); const u = g.clone(), ix = u.index!; for (let i = 0; i < ix.count; i += 3) { const q = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, q) } u.computeVertexNormals(); const m = at(0, 2.44, -0.2, 0.105); k.add(g, roof, m).add(u.translate(0, -0.003, 0), roof, m) }
  k.box(L - 0.02, 0.36, 0.03, 0.006, f, 0, 2.6, -1.1).card('cn-charge', 1.5, 0.328, front(0, 2.6, -1.1165), f)
  for (const x of [-L / 2 + 0.1, L / 2 - 0.1]) k.box(0.04, 0.04, 0.2, 0.004, f, x, 2.46, -1.0)
  // Rail with sockets
  k.box(L - 0.2, 0.06, 0.06, 0.005, f, 0, 1.15, 0.5).box(L - 0.2, 0.04, 0.04, 0.004, f, 0, 0.55, 0.52)
  for (const x of [-1.05, 0, 1.05]) {
    k.box(0.42, 0.56, 0.15, 0.014, enamel(0xe6e8e4, 0.4), x, 1.25, 0.42).box(0.4, 0.1, 0.01, 0.003, enamel(0x1f8a4a, 0.4), x, 1.46, 0.343).card('code', 0.13, 0.13, front(x + 0.1, 1.31, 0.3435), WHITE).box(0.14, 0.05, 0.006, 0.002, { color: 0x16241c, rough: 0.15 }, x - 0.09, 1.35, 0.344)
    for (let i = 0; i < 5; i++) { const sx = x - 0.15 + i * 0.075; k.box(0.055, 0.075, 0.012, 0.004, plastic(0xf4f4ef), sx, 1.13, 0.342).box(0.012, 0.012, 0.006, 0.001, { color: i % 3 ? 0x2fd06a : 0xff4a2a, rough: 0.3, glow: 1.3 }, sx, 1.195, 0.342); if (k.fine) for (const q of [-0.009, 0.009]) k.box(0.004, 0.016, 0.004, 0, HOLE, sx + q, 1.135, 0.3365, 0, 0, q > 0 ? 0.6 : -0.6).box(0.004, 0.014, 0.004, 0, HOLE, sx + q, 1.112, 0.3365) }
    k.tube([[x, 0.98, 0.5], [x, 0.0, 0.55]], 0.017, GALV, 1, 9)
    // Chargers left hanging on their leads
    if (!k.far && x < 0.5) { const q = x + 0.07; k.box(0.075, 0.05, 0.15, 0.01, plastic(0x1b1c1e), q, 0.03, 0.12, 0, 0.5).tube([[q - 0.02, 1.12, 0.33], [q - 0.03, 0.85, 0.3], [q + 0.01, 0.4, 0.26], [q + 0.02, 0.04, 0.2]], 0.004, BLACK, 18, 6).box(0.032, 0.045, 0.03, 0.006, BLACK, q - 0.02, 1.125, 0.325) }
  }
  if (k.fine) { for (let i = 0; i <= 5; i++) k.pic('drip', new THREE.PlaneGeometry(0.03, 1.4).rotateX(-Math.PI / 2), { color: 0xe6e4dc, rough: 0.9 }, at((i - 2.5) * 0.7, 0.003, -0.3)); k.grit(3.6, 0.8, 0, 0.4).card('notice', 0.24, 0.32, front(1.52, 1.4, 0.47), { color: 0xefece2 }) }
  k.box(0.26, 0.34, 0.01, 0.002, ALU, 1.52, 1.4, 0.48).turn([[0.055, 0], [0.09, 0.02], [0.09, 0.4], [0.06, 0.45], [0.03, 0.46], [0.03, 0.52], [0, 0.52]], enamel(0xc4231c, 0.3), { x: -1.55, z: 0.38, seg: 22 })
} }

/* ------------------------------------------------------------------ South-east Asia and the Gulf */

/** Two-part litter bin with the national waste labels. Fronts carry the words of `land`. */
const dual: Recipe = { local: ['cn', 'th', 'in', 'ae'], make(k, land) {
  const kinds: Record<string, [Picture, number, Picture, number]> = { cn: ['cn-recycle', 0x1c5fa8, 'cn-other', 0x4a4f52], th: ['th-general', 0x1c57a4, 'th-recycle', 0xc9971a], in: ['in-wet', 0x1f7a43, 'in-dry', 0x1c56a4], ae: ['ae-recycle', 0x1f7a43, 'ae-general', 0x3d4245], '': ['cn-recycle', 0x1c5fa8, 'cn-other', 0x4a4f52] }
  const [pa, ca, pb, cb] = kinds[land], frame = land === 'in' ? enamel(0x6a7074, 0.45) : land === 'th' ? GALV : CHROME, W = 0.5
  for (const s of [-1, 1]) {
    const x = s * W * 0.54, f = enamel(s < 0 ? cb : ca, 0.42), z0 = -0.19
    k.box(W, 0.74, 0.38, 0.018, f, x, 0.5, 0).box(W - 0.06, 0.5, 0.012, 0.006, f, x, 0.41, z0 - 0.004)
    // Slot with a steel rim and a flap that has gone dull from hands
    k.box(W - 0.12, 0.13, 0.02, 0.008, frame, x, 0.765, z0 - 0.004).box(W - 0.17, 0.085, 0.022, 0.004, HOLE, x, 0.765, z0 - 0.005).box(W - 0.18, 0.05, 0.008, 0.003, { ...STEEL, rough: 0.5 }, x, 0.782, z0 - 0.013, 0.5)
    k.card(s < 0 ? pb : pa, 0.38, 0.163, front(x, 0.46, z0 - 0.0105), f); if (k.fine) { k.turn([[0, 0], [0.011, 0], [0.01, 0.006], [0, 0.007]], STEEL, { m: at(x + 0.19, 0.6, z0 - 0.009, -Math.PI / 2), seg: 12 }).box(0.003, 0.014, 0.004, 0, HOLE, x + 0.19, 0.6, z0 - 0.0165); for (const y of [0.24, 0.56]) k.tube([[x - W / 2 + 0.02, y - 0.03, z0 - 0.008], [x - W / 2 + 0.02, y + 0.03, z0 - 0.008]], 0.006, f, 1, 8) }
  }
  for (const x of [-W * 1.08, 0, W * 1.08]) { k.box(0.045, 1.02, 0.05, 0.006, frame, x, 0.51, 0.05); if (x) k.box(0.13, 0.01, 0.14, 0.003, frame, x, 0.005, 0.05).bolt([x + 0.04, 0.01, 0.0], [0, 1, 0], 0.007).bolt([x - 0.04, 0.01, 0.1], [0, 1, 0], 0.007) }
  k.box(W * 2 + 0.2, 0.03, 0.5, 0.012, frame, 0, 1.04, -0.01, -0.05).box(0.2, 0.012, 0.14, 0.004, STEEL, 0, 1.06, -0.08, -0.05)
  if (k.fine) { for (let i = 0; i < 5; i++) k.add(new THREE.CapsuleGeometry(0.0038, 0.02, 2, 6).rotateZ(Math.PI / 2), { color: i % 2 ? 0xd8a060 : 0xe9e4d6, rough: 0.9 }, at(-0.05 + i * 0.025, 1.071, -0.09 + (i % 3) * 0.02, 0, i * 1.3)); k.card('scribble', 0.24, 0.165, at(W * 1.04 + 0.0015, 0.6, 0, 0, Math.PI / 2), enamel(ca)).card('stickers', 0.2, 0.14, front(-0.2, 0.62, -0.2005), enamel(cb)).grit(1.3, 0.8) }
} }

/** Folding steel table with moulded stools, condiments, water and a tissue box */
const table: Recipe = { shapes: 2, make(k, _l, shape) {
  const top: Finish = { ...STEEL, color: 0xc3c7c8, rough: 0.3 }, y = 0.73, c = shape ? 0x2f66b0 : 0xc4281c
  k.box(0.9, 0.022, 0.6, 0.008, top, 0, y - 0.011, 0).box(0.86, 0.03, 0.56, 0.004, GALV, 0, y - 0.034, 0)
  for (const s of [-1, 1]) { k.sweep([V(-0.36, y - 0.04, s * 0.24), V(0.36, 0.01, s * 0.24)], 0.011, GALV, 9).sweep([V(0.36, y - 0.04, s * 0.22), V(-0.36, 0.01, s * 0.22)], 0.011, GALV, 9).bolt([0, y / 2 - 0.01, s * 0.252], [0, 0, s], 0.008); for (const x of [-0.36, 0.36]) k.turn([[0, 0], [0.015, 0], [0.015, 0.03], [0.011, 0.034]], BLACK, { x, z: s * (x < 0 ? 0.22 : 0.24), seg: 10 }) }
  for (const x of [-0.36, 0.36]) k.tube([[x, 0.03, -0.24], [x, 0.03, 0.24]], 0.009, GALV, 1, 8)
  for (const [x, z, r] of [[-0.24, -0.6, 0.1], [0.28, -0.56, -0.25], [-0.2, 0.62, 0.3], [0.68, 0.1, 0.15]] as P3[]) stool(k, at(x, 0, z, 0, r), c)
  if (k.far) return
  // Four-jar caddy, chopsticks, tissues in a pink case, water bottle, empty bowls
  for (const [i, q] of [0x9c1f12, 0xe9e2cc, 0xb8862a, 0x5f7a34].entries()) { const m = at(0.22 + (i % 2) * 0.075, y, 0.02 + Math.floor(i / 2) * 0.075); k.turn([[0, 0], [0.03, 0], [0.033, 0.045], [0.031, 0.05], [0.028, 0.045], [0, 0.04]], { color: 0xf1efe8, rough: 0.15 }, { m, seg: 16 }).turn([[0.027, 0.044], [0, 0.047]], { color: q, rough: 0.4 }, { m, seg: 12 }).tube([[0.22 + (i % 2) * 0.075, y + 0.045, 0.02 + Math.floor(i / 2) * 0.075], [0.25 + (i % 2) * 0.075, y + 0.09, 0.05 + Math.floor(i / 2) * 0.075]], 0.0025, STEEL, 1, 5) }
  k.pipe([[0.175, y + 0.02, -0.025], [0.34, y + 0.02, -0.025], [0.34, y + 0.02, 0.14], [0.175, y + 0.02, 0.14]], 0.003, STEEL, 0.02, 6, true).tube([[0.2575, y + 0.02, -0.025], [0.2575, y + 0.14, 0.057], [0.2575, y + 0.02, 0.14]], 0.004, STEEL, 12, 6)
  k.box(0.11, 0.1, 0.11, 0.014, plastic(0xe58aa8, 0.35), -0.1, y + 0.05, 0.16).box(0.05, 0.05, 0.004, 0.001, { color: 0xffffff, rough: 1 }, -0.1, y + 0.115, 0.16, 0.2, 0.3, 0.1).turn([[0, 0], [0.032, 0], [0.034, 0.02], [0.03, 0.05], [0.034, 0.08], [0.034, 0.14], [0.012, 0.18], [0.012, 0.2], [0, 0.2]], { color: 0xd3e6ec, rough: 0.12 }, { m: at(0.04, y, 0.12), seg: 18 }).turn([[0, 0.196], [0.0135, 0.196], [0.0135, 0.213], [0, 0.215]], { color: 0x2a6fd0, rough: 0.4 }, { m: at(0.04, y, 0.12), seg: 12 })
  k.turn([[0, 0], [0.032, 0], [0.034, 0.1], [0.031, 0.1], [0.029, 0.01], [0, 0.01]], STEEL, { m: at(-0.24, y, 0.16), seg: 18 }); for (let i = 0; i < 10; i++) { const a = i * 2.4; k.sweep([V(-0.24 + Math.sin(a) * 0.01, y + 0.01, 0.16 + Math.cos(a) * 0.01), V(-0.24 + Math.sin(a) * 0.027, y + 0.2, 0.16 + Math.cos(a) * 0.027)], 0.0026, { color: i % 2 ? 0x8a2a1c : 0xc8a878, rough: 0.6 }, 5) }
  for (const [x, z, s] of [[-0.2, -0.14, 0], [0.14, -0.17, 1]]) { const m = at(x, y, z); k.turn([[0, 0], [0.035, 0], [0.035, 0.012], [0.07, 0.04], [0.085, 0.07], [0.082, 0.071], [0.066, 0.043], [0, 0.02]], { color: 0xf1efe8, rough: 0.18 }, { m, seg: 24 }).turn([[0.0836, 0.066], [0.0858, 0.069], [0.0836, 0.0715]], { color: 0x2a55a0, rough: 0.2 }, { m, seg: 24 }); if (s) k.pic('food-noodles', new THREE.CircleGeometry(0.075, 18).rotateX(-Math.PI / 2), { rough: 0.25 }, m.clone().multiply(at(0, 0.058, 0)), [0.15, 0.15, 0.7, 0.7]); else k.turn([[0.06, 0.036], [0, 0.038]], { color: 0x9a5a2a, rough: 0.1 }, { m, seg: 16 }) }
  if (k.fine) k.grit(1.9, 1.7)
} }

/** Lottery seller's folding case: rows of tickets under plastic on a light stand, stool behind */
const lottery: Recipe = { make(k) {
  const w: Finish = { surf: 'wood', color: 0xa87a48, rough: 0.6 }, y = 0.98, m = at(0, y, 0, -0.32)
  const q = k.sub(); for (const s of [-1, 1]) { const h = at(0, 0, s * 0.235); q.box(0.8, 0.055, 0.46, 0.006, w, 0, 0, s * 0.235).card('th-lottery', 0.75, 0.43, h.clone().multiply(at(0, 0.0285, 0, -Math.PI / 2)).multiply(at(0, 0, 0, 0, 0, Math.PI)), w, s < 0 ? [0, 0, 1, 1] : [0.01, 0, 0.98, 1]); if (k.fine) for (const x of [-0.25, 0, 0.25]) q.box(0.012, 0.006, 0.43, 0.001, { color: 0x1b1c1e, rough: 0.7 }, x, 0.031, s * 0.235) } k.include(q, m)
  for (const s of [-1, 1]) { k.sweep([V(s * 0.34, y - 0.13, -0.3), V(s * 0.34, 0.0, 0.3)], 0.014, w, 4).sweep([V(s * 0.31, y + 0.07, 0.32), V(s * 0.31, 0.0, -0.3)], 0.014, w, 4) } k.tube([[-0.34, 0.2, 0.18], [0.34, 0.2, 0.18]], 0.009, w, 1, 8)
  stool(k, at(0.1, 0, 0.78, 0, 0.2), 0x2f7a4a)
  k.turn([[0.012, 0.9], [0.012, 2.05], [0, 2.06]], ALU, { x: 0.36, z: 0.42, seg: 10 }); const c = [0xc4281c, 0xe8e0c8, 0x2a62b0, 0xe8b82a], R = 0.85
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, T = k.fine ? [0, 0.4, 0.75, 1] : [0, 1], pos: number[] = [], p = (g: number, t: number): P3 => [0.36 + Math.sin(g) * R * t, 2.07 - t * t * 0.26, 0.42 + Math.cos(g) * R * t]; for (let j = 0; j < T.length - 1; j++) { const A = p(a, T[j]), B = p(b, T[j]), C = p(b, T[j + 1]), D = p(a, T[j + 1]); pos.push(...A, ...D, ...C, ...A, ...C, ...B, ...A, ...C, ...D, ...A, ...B, ...C) } const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.rank = 4; k.add(g, { color: c[i % 4], rough: 0.7 }); k.rank = 1 }
  if (k.fine) k.grit(1.3, 1.5, 0, 0.3)
} }

/** Stone ring with gravel and three spotlights; the palm itself comes from elsewhere */
const uplight: Recipe = { swap: 40, make(k) {
  const g = granite(0xd2c8b4, 0.6), R = 0.95
  for (let i = 0; i < (k.far ? 1 : 10); i++) k.far ? k.turn([[R, 0], [R, 0.3], [R - 0.2, 0.3], [R - 0.2, 0.16]], g, { seg: 24 }) : k.sector(R - 0.2, R, (i / 10) * 6.2832 + 0.004, ((i + 1) / 10) * 6.2832 - 0.004, 0, 0.32, g, 0.008)
  k.add(new THREE.CircleGeometry(R - 0.19, k.far ? 8 : 28).rotateX(-Math.PI / 2).translate(0, 0.21, 0), { surf: 'ballast', color: 0xc9bda6, rough: 0.95 })
  round(3, (a) => { const x = Math.sin(a) * 0.52, z = Math.cos(a) * 0.52, m = at(x, 0.3, z, 0, a + Math.PI).multiply(at(0, 0, 0, 0.42)); k.tube([[x, 0.2, z], [x, 0.28, z]], 0.012, BLACK, 1, 8).turn([[0, -0.07], [0.045, -0.065], [0.06, -0.03], [0.062, 0.05], [0.058, 0.055], [0.054, 0.04]], ANTHRACITE, { m, seg: 22 }).turn([[0.055, 0.042], [0, 0.046]], { color: 0xffe2b0, rough: 0.15, glow: 2 }, { m, seg: 18 }); if (k.fine) k.strap([[x - Math.cos(a) * 0.07, 0.27, z + Math.sin(a) * 0.07], [x, 0.25, z], [x + Math.cos(a) * 0.07, 0.27, z - Math.sin(a) * 0.07]], 0.02, 0.004, ANTHRACITE, [Math.sin(a), 0, Math.cos(a)], 8).tube([[x, 0.24, z], [x * 0.7, 0.225, z * 0.7], [x * 0.3, 0.222, z * 0.4]], 0.006, BLACK, 8, 6) }, 0.5)
  if (k.fine) k.grit(2.1, 2.1)
} }

/** Chilled drinking water for passers-by under a small pointed arch with star tiles */
const water: Recipe = { make(k) {
  const s: Finish = { surf: 'stucco', color: 0xe2d6bd, rough: 0.85 }, w = 1.5, h = 2.35, d = 0.5
  k.box(w + 0.16, 0.12, 0.95, 0.012, granite(0xb9ae9a), 0, 0.06, -0.1)
  // Front wall with a pointed niche
  const f = new THREE.Shape(); f.moveTo(-w / 2, 0); f.lineTo(w / 2, 0); f.lineTo(w / 2, h); f.lineTo(-w / 2, h); f.closePath()
  const o = new THREE.Path(), a = 0.55; o.moveTo(-a, 0.03); o.lineTo(-a, 1.35); o.quadraticCurveTo(-a, 1.75, 0, 2.02); o.quadraticCurveTo(a, 1.75, a, 1.35); o.lineTo(a, 0.03); o.closePath(); f.holes.push(o)
  k.extrude(f, 0.3, 0.006, s, at(0, 0.12, -0.25), 16).box(w, h, 0.12, 0.004, s, 0, 0.12 + h / 2, 0.11).box(w + 0.1, 0.09, d + 0.12, 0.012, s, 0, 0.12 + h + 0.03, -0.04)
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.32, q = new THREE.Shape(); q.moveTo(-0.13, 0); q.lineTo(0.13, 0); q.lineTo(0.13, 0.1); q.lineTo(0.065, 0.1); q.lineTo(0.065, 0.18); q.lineTo(-0.065, 0.18); q.lineTo(-0.065, 0.1); q.lineTo(-0.13, 0.1); q.closePath(); k.extrude(q, 0.12, 0.006, s, at(x, 0.12 + h + 0.07, -0.29)) }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) if (!k.far || (j < 1 && i < 1)) k.card('ae-star', k.far ? 1.1 : 0.275, k.far ? 1.85 : 0.275, front(k.far ? 0 : (i - 1.5) * 0.275, k.far ? 1.05 : 0.26 + j * 0.275, 0.0465), { color: 0xe9dfc8, rough: 0.2 })
  // Steel cooler with three taps over a grated trough
  k.box(0.94, 0.86, 0.3, 0.012, CHROME, 0, 0.62, -0.1).box(0.94, 0.03, 0.34, 0.006, CHROME, 0, 1.06, -0.12).box(0.86, 0.05, 0.16, 0.008, { ...STEEL, rough: 0.4 }, 0, 0.7, -0.32).box(0.8, 0.006, 0.12, 0.002, HOLE, 0, 0.727, -0.32)
  if (k.fine) { for (let i = 0; i < 20; i++) k.box(0.012, 0.006, 0.12, 0.001, STEEL, -0.38 + i * 0.04, 0.73, -0.32); for (let i = 0; i < 6; i++) k.box(0.5, 0.012, 0.01, 0.002, HOLE, 0, 0.28 + i * 0.035, -0.2525) }
  for (const x of [-0.28, 0, 0.28]) k.pipe([[x, 0.92, -0.25], [x, 0.92, -0.33], [x, 0.85, -0.33]], 0.011, STEEL, 0.03, 10).box(0.014, 0.045, 0.014, 0.003, { color: x < 0 ? 0xc4281c : 0x2a6fd0, rough: 0.3 }, x, 0.955, -0.31).turn([[0.02, 0], [0.024, 0.01], [0.014, 0.014]], STEEL, { m: at(x, 0.92, -0.25, -Math.PI / 2), seg: 14 })
  if (!k.far) for (const x of [-0.14, 0.14]) k.turn([[0, 0], [0.028, 0], [0.033, 0.09], [0.03, 0.09], [0.026, 0.008], [0, 0.008]], STEEL, { m: at(x, 1.075, -0.18), seg: 18 })
  k.box(0.72, 0.4, 0.012, 0.004, enamel(0xeef2f0, 0.3), 0, 1.42, 0.03).card('ae-water', 0.58, 0.3625, front(0, 1.42, 0.0235), enamel(0xeef2f0, 0.3))
  if (k.fine) k.grit(1.9, 1.3, 0, -0.1).card('drip', 0.1, 0.28, front(0.3, 0.52, -0.2516), CHROME)
} }

/** Air-conditioned waiting room for the bus: glass cabin with sliding doors, cooler on the roof, seats inside */
const cabin: Recipe = { swap: 48, cull: 300, make(k) {
  const f = enamel(0xd9dcdb, 0.32), dark = enamel(0x4a5054, 0.4), L = 4.6, D = 1.9, H = 2.6, red = enamel(0xa8231f, 0.35)
  k.box(L + 0.1, 0.1, D + 0.1, 0.012, granite(0xa8a196), 0, 0.05, 0).box(L - 0.1, 0.012, D - 0.1, 0, { color: 0x8a8d8c, rough: 0.35 }, 0, 0.106, 0)
  // Rounded ends of curved glass between slim posts
  for (const x of [-L / 2 + 0.05, -0.62, 0.62, L / 2 - 0.05]) for (const z of [-1, 1]) if (Math.abs(x) > 1 || z < 0) k.box(0.08, H - 0.1, 0.08, 0.012, f, x, 0.1 + (H - 0.1) / 2, z * (D / 2 - 0.05))
  for (const z of [-1, 1]) k.box(L, 0.16, 0.09, 0.012, f, 0, H - 0.04, z * (D / 2 - 0.045)).box(L, 0.1, 0.07, 0.008, f, 0, 0.15, z * (D / 2 - 0.05)); for (const s of [-1, 1]) k.box(0.09, 0.16, D - 0.1, 0.012, f, s * (L / 2 - 0.045), H - 0.04, 0).box(0.07, 0.1, D - 0.1, 0.008, f, s * (L / 2 - 0.05), 0.15, 0)
  const h = 2.16, gy = 0.2 + h / 2 + 0.02, tint = 0xb9d8d2
  for (const x of [-1.48, 1.48]) k.pane(1.6, h, at(x, gy, -D / 2 + 0.05), tint, 0.2); k.pane(L - 0.2, h, at(0, gy, D / 2 - 0.05), tint, 0.2); for (const s of [-1, 1]) k.pane(D - 0.18, h, at(s * (L / 2 - 0.05), gy, 0, 0, Math.PI / 2), tint, 0.2)
  if (!k.far) for (const x of [-1.48, 1.48]) for (let i = 0; i < 18; i++) k.clear(new THREE.BoxGeometry(0.05, 0.05, 0.002), 0xffffff, 0.6, at(x - 0.72 + i * 0.085, 1.45, -D / 2 + 0.043))
  // Sliding door leaves with grips, line of light above
  for (const s of [-1, 1]) { k.pane(0.54, h - 0.06, at(s * 0.3, gy, -D / 2 + 0.03), tint, 0.18).box(0.03, h, 0.03, 0.004, dark, s * 0.02, gy, -D / 2 + 0.03).box(0.03, h, 0.03, 0.004, dark, s * 0.57, gy, -D / 2 + 0.03).tube([[s * 0.07, 0.95, -D / 2 - 0.02], [s * 0.07, 1.4, -D / 2 - 0.02]], 0.011, STEEL, 1, 9); if (k.fine) for (const y of [0.97, 1.38]) k.tube([[s * 0.07, y, -D / 2 - 0.02], [s * 0.07, y, -D / 2 + 0.03]], 0.007, STEEL, 1, 7) }
  // Roof: soft-cornered tray leaning to the road, red board, two coolers with grilles
  k.box(L + 0.5, 0.13, D + 0.6, 0.06, f, 0, H + 0.1, -0.1).box(L + 0.44, 0.02, D + 0.54, 0.004, { color: 0xb9bcba, rough: 0.8 }, 0, H + 0.175, -0.1)
  k.box(3.2, 0.4, 0.09, 0.02, red, 0, H + 0.4, -D / 2 - 0.2).card('ae-stop-sign', 2.3, 0.383, front(0, H + 0.4, -D / 2 - 0.2455), { ...red, glow: 0.14 }); for (const x of [-1.2, 1.2]) k.box(0.04, 0.1, 0.04, 0.004, dark, x, H + 0.19, -D / 2 - 0.18)
  for (const x of [-1.1, 1.1]) { k.box(0.95, 0.34, 0.72, 0.02, enamel(0xc9ccc8, 0.5), x, H + 0.36, 0.3).turn([[0.24, 0], [0.26, 0.01], [0.26, 0.03], [0.24, 0.03]], dark, { m: at(x, H + 0.53, 0.3), seg: 26 }).turn([[0.24, 0.012], [0, 0.012]], HOLE, { m: at(x, H + 0.53, 0.3), seg: 22 }); if (k.fine) for (let i = 0; i < 7; i++) k.box(0.48, 0.006, 0.006, 0, STEEL, x, H + 0.555, 0.3 + (i - 3) * 0.07).box(0.7, 0.01, 0.008, 0, HOLE, x, H + 0.26 + i * 0.03, -0.0615) }
  k.box(L - 0.6, 0.02, 0.12, 0.004, { color: 0xf4f8ff, rough: 0.4, glow: 1 }, 0, H - 0.01, 0)
  // Inside: row of moulded seats on a beam, map, vent; outside: bin and tactile strip
  k.box(3.3, 0.06, 0.08, 0.006, dark, 0, 0.42, 0.58); for (const x of [-1.3, 0, 1.3]) k.box(0.06, 0.32, 0.06, 0.004, dark, x, 0.26, 0.58)
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.54; k.box(0.46, 0.035, 0.42, 0.015, plastic(0x9a2a26, 0.4), x, 0.47, 0.5, -0.06).box(0.46, 0.36, 0.03, 0.015, plastic(0x9a2a26, 0.4), x, 0.66, 0.73, 0.18) }
  k.box(0.7, 0.66, 0.02, 0.006, ALU, -1.75, 1.55, D / 2 - 0.08).card('line-map', 0.64, 0.6, front(-1.75, 1.55, D / 2 - 0.0915), { rough: 0.3 }).card('timetable', 0.42, 0.6, front(-1.05, 1.55, D / 2 - 0.0565), { rough: 0.3 }).card('poster-4', 0.9, 1.35, at(L / 2 - 0.058, 1.35, 0, 0, Math.PI / 2), { rough: 0.35, glow: 0.12 }).card('poster-6', 0.9, 1.35, at(L / 2 - 0.066, 1.35, 0, 0, -Math.PI / 2), { rough: 0.35, glow: 0.12 })
  k.box(1.4, 0.006, 0.4, 0, { color: 0xd8a81c, rough: 0.7 }, 0, 0.104, -D / 2 - 0.02 + 0.2)
  if (k.fine) for (let i = 0; i < 2; i++) k.grit(2.4, 0.5, (i - 0.5) * 2.4, -D / 2 - 0.12)
  void TEAK
} }

export const EAST_B = { 'board-notice': notice, 'charger-ebike': charger, 'bin-dual': dual, 'table-stools': table, 'tray-lottery': lottery, 'uplight-palm': uplight, 'fountain-water': water, 'stop-cabin': cabin } as const
export type { StreetKit }
