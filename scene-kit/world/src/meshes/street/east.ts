import * as THREE from 'three'
import { crate } from './cafe'
import { BLACK, BRASS, GALV, GREY_WOOD, HOLE, STEEL, WHITE, enamel, plastic, type Recipe } from './finishes'
import { at, front, type P3, type StreetKit } from './kit'
import type { Finish } from '../kit'
import { awning, bananas, bulb, fruit, heap, wheel } from './stalls'
import { V, bend, round } from './west'

const wood = (color: number, rough = 0.8): Finish => ({ surf: 'wood', color, rough })
/** Sheet of cloth or tarpaulin over a height function of -1..1, -1..1; both faces */
export function sheet(k: StreetKit, w: number, d: number, f: Finish, y: (u: number, v: number) => number, m = new THREE.Matrix4(), n = 14) {
  const g = new THREE.PlaneGeometry(w, d, k.far ? 2 : k.mid ? 6 : n, k.far ? 1 : k.mid ? 4 : Math.ceil(n * 0.7)).rotateX(-Math.PI / 2), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, y((p.getX(i) / w) * 2, (p.getZ(i) / d) * 2))
  g.computeVertexNormals(); const u = g.clone(), ix = u.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a) } u.computeVertexNormals()
  const r = k.rank; k.rank = r * 6; k.add(g, f, m).add(u.translate(0, -0.005, 0), f, m); k.rank = r
}

/* ------------------------------------------------------------------ Turkey */

/** Red street cart with sesame rings behind glass, brass fittings and a striped roof */
const simitCart: Recipe = { swap: 32, cull: 220, make(k) {
  const red = enamel(0xa81c22, 0.34), w = 1.3, d = 0.66, y = 0.92
  k.box(w, 0.46, d, 0.02, red, 0, 0.66, 0).box(w + 0.06, 0.035, d + 0.06, 0.012, wood(0x7a4a2a, 0.45), 0, y - 0.018, 0).box(w - 0.02, 0.03, d - 0.02, 0.006, red, 0, 0.42, 0)
  for (const yy of [0.47, 0.86]) k.box(w + 0.012, 0.016, d + 0.012, 0.005, BRASS, 0, yy, 0)
  k.card('tr-simit', 1.16, 0.25, front(0, 0.665, -d / 2 - 0.0015), red); for (const s of [-1, 1]) k.card('tr-simit', 0.58, 0.125, at(s * (w / 2 + 0.0015), 0.68, 0, 0, (s * Math.PI) / 2), red)
  for (const s of [-1, 1]) wheel(k, at(0.28, 0.3, s * (d / 2 + 0.045), Math.PI / 2))
  k.tube([[0.28, 0.3, -d / 2 - 0.08], [0.28, 0.3, d / 2 + 0.08]], 0.012, GALV, 1, 10); for (const s of [-1, 1]) k.box(0.05, 0.14, 0.03, 0.004, GALV, 0.28, 0.35, s * (d / 2 - 0.05))
  for (const z of [-0.24, 0.24]) k.turn([[0, 0], [0.04, 0], [0.04, 0.014], [0.016, 0.026], [0.016, 0.42]], GALV, { x: -0.52, z, seg: 14 })
  k.pipe([[w / 2 - 0.02, 0.78, -0.27], [w / 2 + 0.3, 0.86, -0.27], [w / 2 + 0.3, 0.86, 0.27], [w / 2 - 0.02, 0.78, 0.27]], 0.015, BRASS, 0.07, 12)
  // Glass case on turned brass posts, two shelves of rings
  const H = 0.5
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.turn([[0.012, y], [0.012, y + H], [0.02, y + H + 0.01], [0.014, y + H + 0.03], [0.014, 1.96]], BRASS, { x: x * (w / 2 - 0.03), z: z * (d / 2 - 0.03), seg: 12 })
  k.pane(w - 0.08, H - 0.02, at(0, y + H / 2, -d / 2 + 0.03), 0xeaf5f2, 0.1); for (const s of [-1, 1]) k.pane(d - 0.08, H - 0.02, at(s * (w / 2 - 0.03), y + H / 2, 0, 0, Math.PI / 2), 0xeaf5f2, 0.1)
  k.box(w - 0.04, 0.018, d - 0.04, 0.004, wood(0x8a5a34, 0.5), 0, y + H, 0).box(w - 0.08, 0.012, 0.34, 0.003, wood(0xa9804e, 0.6), 0, y + 0.25, 0.1)
  const bread = [0x9c5c22, 0xad6e30, 0x8a4c1a]
  const ringAt = (m: THREE.Matrix4, i: number) => k.add(new THREE.TorusGeometry(0.054, 0.0145, k.fine ? 6 : 3, k.fine ? 13 : 6).rotateX(Math.PI / 2), { color: bread[i % 3], rough: 0.5, speckle: true } as Finish, m)
  if (k.far) for (const [yy, z] of [[y + 0.1, 0], [y + 0.32, 0.1]]) k.box(w - 0.2, 0.13, 0.3, 0, { color: bread[1], rough: 0.8 }, 0, yy, z)
  else for (const [yy, z, n] of [[y + 0.015, -0.17, 8], [y + 0.015, -0.02, 6], [y + 0.27, 0.06, 7]] as const) for (let i = 0; i < n; i++) { const top = 2 + Math.floor(k.rnd() * 3); for (let j = 0; j < top; j++) ringAt(at((i - (n - 1) / 2) * 0.138 + (k.rnd() - 0.5) * 0.012, yy + j * 0.0265, z + (k.rnd() - 0.5) * 0.014, (k.rnd() - 0.5) * 0.12, k.rnd() * 6, (k.rnd() - 0.5) * 0.12), i + j) }
  // On top: tongs, paper, a stick stacked with rings, cheese spread
  if (!k.far) { k.turn([[0, 0], [0.06, 0], [0.06, 0.012], [0.008, 0.016], [0.008, 0.34], [0, 0.345]], wood(0x7a4a2a), { m: at(-0.42, y + H + 0.01, 0), seg: 14 }); for (let j = 0; j < 9; j++) ringAt(at(-0.42 + (k.rnd() - 0.5) * 0.02, y + H + 0.036 + j * 0.027, (k.rnd() - 0.5) * 0.02, 0, j), j) }
  if (k.fine) { for (let i = 0; i < 8; i++) k.box(0.2, 0.002, 0.2, 0, { color: 0xe9e4d6, rough: 0.9 }, 0.36 + k.rnd() * 0.02, y + H + 0.012 + i * 0.003, 0.02 + k.rnd() * 0.02, 0, k.rnd() * 0.3); k.box(0.1, 0.07, 0.1, 0.01, { color: 0x2a5fa5, rough: 0.4 }, 0.1, y + H + 0.044, 0.05).strap([[0.1, y + H + 0.02, -0.12], [0.2, y + H + 0.03, -0.14], [0.3, y + H + 0.02, -0.12]], 0.014, 0.003, STEEL, [0, 1, 0], 10) }
  // Roof: two striped slopes with scallops, brass knob, small flag
  k.include(((q) => (awning(q, w + 0.24, 0.02, 2.2, -d / 2 - 0.12, 1.99, k.far ? 6 : 12, 0xb01c24), q))(k.sub())).include(((q) => (awning(q, w + 0.24, 0.02, 2.2, -d / 2 - 0.12, 1.99, k.far ? 6 : 12, 0xb01c24), q))(k.sub()), at(0, 0, 0, 0, Math.PI))
  k.tube([[-w / 2 - 0.12, 2.2, 0], [w / 2 + 0.12, 2.2, 0]], 0.014, BRASS, 1, 10); for (const s of [-1, 1]) k.ball(0.026, BRASS, s * (w / 2 + 0.13), 2.2, 0, 1, 1, 1, 12)
  bulb(k, 0, 1.78, 0, 0.36); if (k.fine) k.grit(1.7, 1.1)
} }

/** Low kilim stools round a brass tray with tulip glasses of tea */
const teaStools: Recipe = { shapes: 2, make(k, _l, shape) {
  const w = wood(0x6e4426, 0.55), stripes = shape ? [0x1f4f6f, 0xe0d2a8, 0xb0402a, 0x1f4f6f, 0xc98a2a, 0x1f4f6f] : [0x8e1f1c, 0xd8a83c, 0x23465a, 0xe3d6b4, 0x23465a, 0x8e1f1c]
  const seat = (m: THREE.Matrix4) => {
    const q = k.sub()
    for (const x of [-1, 1]) for (const z of [-1, 1]) q.turn([[0, 0], [0.016, 0], [0.022, 0.04], [0.017, 0.07], [0.022, 0.18], [0.022, 0.3], [0, 0.302]], w, { x: x * 0.13, z: z * 0.13, seg: 12 })
    for (const s of [-1, 1]) q.tube([[-0.13, 0.12, s * 0.13], [0.13, 0.12, s * 0.13]], 0.009, w, 1, 8).tube([[s * 0.13, 0.16, -0.13], [s * 0.13, 0.16, 0.13]], 0.009, w, 1, 8).box(0.31, 0.04, 0.03, 0.006, w, 0, 0.285, s * 0.145).box(0.03, 0.04, 0.31, 0.006, w, s * 0.145, 0.285, 0)
    const N = k.far ? 1 : k.mid ? 3 : 6; for (let i = 0; i < N; i++) q.box(0.31 / N + 0.004, 0.06, 0.31, 0.022, { color: stripes[i], rough: 0.95 }, (i - (N - 1) / 2) * (0.31 / N), 0.327, 0)
    k.include(q, m)
  }
  for (const [x, z, r] of [[-0.56, -0.05, 0.2], [0.55, 0.12, -0.3], [0.08, 0.6, 0.1], ...(shape ? [] : [[-0.12, -0.58, 0.5]])] as P3[]) seat(at(x, 0, z, 0, r))
  // Table: six-sided carved stand, beaten tray
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; k.sweep([V(Math.sin(a) * 0.2, 0.41, Math.cos(a) * 0.2), V(-Math.sin(a) * 0.2, 0.012, -Math.cos(a) * 0.2)], 0.015, w, 4).sweep([V(-Math.sin(a) * 0.2, 0.41, -Math.cos(a) * 0.2), V(Math.sin(a) * 0.2, 0.012, Math.cos(a) * 0.2)], 0.015, w, 4) } k.turn([[0.17, 0.395], [0.205, 0.395], [0.205, 0.42], [0.17, 0.42]], w, { seg: 24 }).turn([[0.028, 0.18], [0.034, 0.19], [0.034, 0.23], [0.028, 0.24]], BRASS, { seg: 14 })
  k.turn([[0, 0.42], [0.26, 0.425], [0.3, 0.44], [0.31, 0.452], [0.302, 0.455], [0.26, 0.437], [0, 0.434]], { ...BRASS, rough: 0.28 }, { seg: 40 })
  const T = 0.436, tea = (x: number, z: number, full: number) => {
    const m = at(x, T, z); k.turn([[0, 0], [0.03, 0.001], [0.046, 0.008], [0.044, 0.009], [0.028, 0.004], [0, 0.004]], { color: 0xf1efe8, rough: 0.12 }, { m, seg: 22 }).turn([[0.044, 0.0092], [0.0463, 0.0085], [0.046, 0.0075]], { color: 0xb01c24, rough: 0.2 }, { m, seg: 22 })
    const rows: [number, number][] = [[0, 0.006], [0.017, 0.007], [0.021, 0.02], [0.016, 0.036], [0.0175, 0.05], [0.023, 0.064], [0.0235, 0.067]]
    if (full) k.turn([...rows.slice(0, 2 + full).map(([r, y]): [number, number] => [r * 0.94, y]), [0, rows[1 + full][1]]], { color: 0x7a1f08, rough: 0.06 }, { m, seg: 18 })
    if (!k.far) k.clear(new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), 18), 0xffffff, 0.22, m)
    if (k.fine) k.tube([[x + 0.03, T + 0.012, z - 0.02], [x + 0.01, T + 0.012, z + 0.05]], 0.0018, STEEL, 1, 6).box(0.012, 0.01, 0.012, 0.002, WHITE, x - 0.03, T + 0.014, z + 0.012, 0, 0.4).box(0.012, 0.01, 0.012, 0.002, WHITE, x - 0.022, T + 0.014, z + 0.026, 0, 1.1)
  }
  if (!k.far) { tea(-0.17, 0.02, 5); tea(0.13, 0.12, 4); tea(0.07, -0.15, 3); if (!shape) tea(-0.04, 0.19, 1) }
  if (!k.far && shape) k.turn([[0, 0], [0.05, 0], [0.07, 0.03], [0.065, 0.08], [0.04, 0.1], [0.045, 0.105], [0.075, 0.14], [0.06, 0.18], [0.03, 0.2], [0.01, 0.21], [0, 0.22]], { ...STEEL, rough: 0.2 }, { m: at(0.02, T, 0.02), seg: 26 }).tube([[0.08, T + 0.05, 0.02], [0.13, T + 0.08, 0.02], [0.15, T + 0.13, 0.02]], 0.008, STEEL, 10, 8) // double teapot
  if (k.fine) k.grit(1.2, 1.2)
} }

/** Shelter for the street cats: insulated boxes under a felt roof, bowls in front */
const catHouse: Recipe = { shapes: 2, make(k, _l, shape) {
  const f: Finish = { surf: 'wood', color: shape ? 0x3f7f9a : 0xb07a44, rough: 0.72 }, roof: Finish = { surf: 'roof-flat', color: 0x4a4a4c, rough: 0.95 }, n = shape ? 3 : 2, w = 0.42, W = n * w + 0.04, d = 0.46, y0 = 0.12, h = 0.36
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.06, y0, 0.06, 0.004, GREY_WOOD, x * (W / 2 - 0.05), y0 / 2, z * (d / 2 - 0.05))
  k.box(W, 0.02, d, 0.003, f, 0, y0 + 0.01, 0).box(W, h, 0.018, 0.003, f, 0, y0 + h / 2, d / 2 - 0.009)
  for (let i = 0; i <= n; i++) k.box(0.018, h, d - 0.02, 0.003, f, (i - n / 2) * w, y0 + h / 2, 0)
  for (let i = 0; i < n; i++) { // front with a round-topped doorway
    const x = (i - (n - 1) / 2) * w, s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath()
    const o = new THREE.Path(); o.moveTo(-0.085, 0.03); o.lineTo(-0.085, 0.17); o.absarc(0, 0.17, 0.085, Math.PI, 0, true); o.lineTo(0.085, 0.03); o.closePath(); if (!k.far) s.holes.push(o)
    k.extrude(s, 0.016, 0.002, f, at(x, y0, -d / 2 - 0.008), 10)
    if (k.far) k.box(0.17, 0.24, 0.01, 0, HOLE, x, y0 + 0.15, -d / 2 - 0.012); else k.box(w - 0.05, 0.05, d - 0.08, 0.02, { color: [0x7a3f4a, 0x4a5a7a, 0x8a7a4a][i], rough: 1 }, x, y0 + 0.045, 0).box(w - 0.02, 0.01, d - 0.02, 0, { color: 0x1a1410, rough: 1 }, x, y0 + h - 0.01, 0) // blanket
  }
  const a = 0.3, L = (d / 2 + 0.07) / Math.cos(a); for (const s of [-1, 1]) k.box(W + 0.12, 0.018, L, 0.003, roof, 0, y0 + h + 0.085 - 0.012, (s * (d / 2 + 0.07)) / 2, s * a); for (const s of [-1, 1]) { const g = new THREE.Shape(); g.moveTo(-d / 2, 0); g.lineTo(d / 2, 0); g.lineTo(0, 0.082); g.closePath(); k.extrude(g, 0.016, 0, f, at(s * (W / 2 - 0.01) - 0.008, y0 + h, 0, 0, Math.PI / 2)) }
  k.box(0.5, 0.15, 0.012, 0.003, wood(0xc9ab78), 0, y0 + h + 0.03, -d / 2 - 0.105, 0.12).card('tr-cat', 0.48, 0.135, at(0, y0 + h + 0.03, -d / 2 - 0.105, 0.12).multiply(at(0, 0, -0.0066, 0, Math.PI)), wood(0xc9ab78))
  // Bowls, a cut water bottle, spilled biscuits
  for (const [x, z, c, inner] of [[-0.3, -0.42, 0xb0b4b6, 0x7a4a26], [-0.06, -0.46, 0x3a6fae, 0x9fc0cc], [0.3, -0.4, 0xb0b4b6, 0x7a4a26]]) k.turn([[0.05, 0], [0.085, 0.004], [0.07, 0.045], [0.076, 0.048], [0.066, 0.046], [0.05, 0.02], [0, 0.02]], { color: c, rough: 0.3, metal: c === 0x3a6fae ? 0 : 0.8 }, { x, z, seg: 22 }).turn([[0.063, 0.034], [0, 0.038]], { color: inner, rough: inner === 0x9fc0cc ? 0.05 : 0.95 }, { x, z, seg: 16 })
  if (k.fine) { for (let i = 0; i < 60; i++) { const p = i < 24 ? [-0.3, -0.42, 0.045] : i < 44 ? [0.3, -0.4, 0.045] : [-0.2, -0.46, 0.2], r = Math.sqrt(k.rnd()) * p[2], q = k.rnd() * 6.3; k.ball(0.0055, { color: [0x8a5228, 0x6e3e1c, 0xa06a34][i % 3], rough: 0.9 }, p[0] + Math.sin(q) * r, i < 44 ? 0.04 : 0.004, p[1] + Math.cos(q) * r, 1, 0.6, 1, 6) } k.grit(1.2, 0.9, 0, -0.1).card('scribble', 0.26, 0.18, at(W / 2 + 0.0005, y0 + 0.2, 0.02, 0, Math.PI / 2), f) }
} }

/* ------------------------------------------------------------------ India */

const TIN: Finish = { color: 0xb9bdbf, rough: 0.38, metal: 0.85 }, BAMBOO: Finish = { surf: 'wood', color: 0xb0905a, rough: 0.7 }
/** Tea stall: painted counter, kettle on the ring, biscuit jars, strings of sachets, tarpaulin on bamboo, plank bench */
const chai: Recipe = { swap: 32, cull: 220, shapes: 2, make(k, _l, shape) {
  const p: Finish = { surf: 'wood', color: shape ? 0x2f6f8f : 0x3f8a7a, rough: 0.72 }, w = 1.7, d = 0.72, y = 0.86
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.06, y - 0.03, 0.06, 0.004, p, x * (w / 2 - 0.03), (y - 0.03) / 2 + 0.03, z * (d / 2 - 0.03)).box(0.14, 0.045, 0.1, 0.006, { surf: 'brick-red', color: 0x9a5038, rough: 0.95 }, x * (w / 2 - 0.03), 0.022, z * (d / 2 - 0.03))
  for (let i = 0; i < (k.far ? 1 : 5); i++) k.box(w - 0.04, k.far ? 0.6 : 0.128, 0.018, 0.002, p, 0, k.far ? 0.48 : 0.2 + i * 0.136, -d / 2 + 0.01)
  for (const s of [-1, 1]) for (let i = 0; i < (k.far ? 1 : 5); i++) k.box(0.018, k.far ? 0.6 : 0.128, d - 0.08, 0.002, p, s * (w / 2 - 0.01), k.far ? 0.48 : 0.2 + i * 0.136, 0)
  k.box(w + 0.1, 0.03, d + 0.12, 0.004, wood(0x7a6248), 0, y - 0.025, 0).box(w + 0.11, 0.005, d + 0.13, 0.002, TIN, 0, y - 0.007, 0).box(w + 0.112, 0.035, 0.004, 0.001, TIN, 0, y - 0.024, -d / 2 - 0.066)
  k.box(1.52, 0.4, 0.012, 0.003, p, 0, 0.5, -d / 2 - 0.006).card(shape ? 'in-chai-2' : 'in-chai', 1.5, 0.375, front(0, 0.5, -d / 2 - 0.0125), p)
  // Stove, pan of tea, kettle, strainer, stack of steel tumblers
  const Y = y - 0.004
  k.box(0.62, 0.09, 0.36, 0.01, { color: 0x5a5f62, rough: 0.4, metal: 0.7 }, 0.42, Y + 0.05, 0.06); for (const x of [0.28, 0.56]) { k.turn([[0.085, 0], [0.095, 0], [0.095, 0.018], [0.085, 0.018]], BLACK, { m: at(x, Y + 0.095, 0.06), seg: 20 }); if (k.fine) round(6, (a) => k.box(0.004, 0.014, 0.01, 0, { color: 0x4a8fff, rough: 0.5, glow: 1.4 }, x + Math.sin(a) * 0.055, Y + 0.105, 0.06 + Math.cos(a) * 0.055)) }
  const S = Y + 0.115
  k.turn([[0, 0], [0.1, 0], [0.115, 0.02], [0.125, 0.11], [0.132, 0.114], [0.122, 0.112], [0.112, 0.03], [0, 0.02]], { ...TIN, color: 0x9a9c9a }, { m: at(0.28, S, 0.06), seg: 28 }).turn([[0.119, 0.088], [0, 0.09]], { color: 0xb07a4a, rough: 0.25 }, { m: at(0.28, S, 0.06), seg: 22 }).tube([[0.17, S + 0.1, 0.0], [0.02, S + 0.13, -0.07]], 0.009, TIN, 1, 8).tube([[0.3, S + 0.06, 0.08], [0.36, S + 0.26, 0.12]], 0.005, STEEL, 1, 7)
  k.turn([[0, 0], [0.1, 0], [0.125, 0.03], [0.128, 0.08], [0.1, 0.14], [0.06, 0.165], [0.055, 0.17], [0.06, 0.176], [0.03, 0.19], [0.012, 0.195], [0.016, 0.21], [0, 0.216]], { ...TIN, color: 0xa3a5a3 }, { m: at(0.56, S, 0.06), seg: 28 }).sweep([V(0.44, S + 0.05, 0.06), V(0.39, S + 0.09, 0.06), V(0.36, S + 0.15, 0.06)], (t) => 0.02 - t * 0.009, TIN, 10).strap([[0.49, S + 0.15, 0.06], [0.5, S + 0.27, 0.06], [0.62, S + 0.27, 0.06], [0.63, S + 0.15, 0.06]], 0.016, 0.005, TIN, [0, 0, 1], 16)
  // Jars: biscuits, rusks, sweets under red lids
  for (const [i, c] of [0xc98f4a, 0xa8602a, 0xe0b45a, 0xb8362a].entries()) {
    const x = -0.7 + i * 0.165, m = at(x, Y, -0.2), h = 0.2
    if (!k.far) k.clear(new THREE.LatheGeometry([[0.0, 0.002], [0.062, 0.004], [0.068, 0.02], [0.068, h - 0.03], [0.055, h - 0.005], [0.055, h]].map(([r, q]) => new THREE.Vector2(r, q)), 20), 0xe8f4ef, 0.2, m)
    k.turn([[0, h], [0.06, h], [0.062, h + 0.006], [0.062, h + 0.03], [0.056, h + 0.036], [0, h + 0.036]], plastic([0xc4281c, 0x1f7a3f, 0xc4281c, 0x1f4f9c][i], 0.4), { m, seg: 24 })
    if (k.far) k.turn([[0.06, 0], [0.06, h]], { color: c, rough: 0.7 }, { m, seg: 8 }); else for (let j = 0; j < (k.mid ? 5 : 11); j++) i === 3 ? k.ball(0.02, { color: [0xb8362a, 0xe0a02a, 0x3f8a4a][j % 3], rough: 0.3 }, x + (k.rnd() - 0.5) * 0.07, Y + 0.025 + j * 0.0125, -0.2 + (k.rnd() - 0.5) * 0.07, 1, 1, 1, 8) : k.turn([[0, 0], [0.026, 0], [0.028, 0.004], [0.026, 0.011], [0, 0.012]], { color: c, rough: 0.85 }, { m: at(x + (k.rnd() - 0.5) * 0.058, Y + 0.012 + j * 0.0145, -0.2 + (k.rnd() - 0.5) * 0.058, (k.rnd() - 0.5) * 0.9, 0, (k.rnd() - 0.5) * 0.9), seg: 12 })
  }
  // Glasses in a wire carrier, ginger, milk packets, clay cups
  if (!k.far) for (let i = 0; i < 6; i++) { const m = at(-0.08 + (i % 3) * 0.07, Y + 0.012, -0.24 + Math.floor(i / 3) * 0.07); k.clear(new THREE.LatheGeometry([[0, 0.004], [0.02, 0.004], [0.027, 0.085], [0.0255, 0.085], [0.019, 0.01]].map(([r, q]) => new THREE.Vector2(r, q)), 12), 0xf4fbf8, 0.28, m); if (i < 4) k.turn([[0.019, 0.006], [0.0245, 0.066], [0, 0.067]], { color: 0xa9713f, rough: 0.2 }, { m, seg: 12 }) }
  if (k.fine) { for (const q of [0.014, 0.05]) k.pipe([[-0.12, Y + q, -0.28], [0.1, Y + q, -0.28], [0.1, Y + q, -0.13], [-0.12, Y + q, -0.13]], 0.0025, STEEL, 0.02, 6, true); k.tube([[-0.01, Y + 0.05, -0.28], [-0.01, Y + 0.2, -0.205], [-0.01, Y + 0.05, -0.13]], 0.003, STEEL, 12, 6)
    for (let i = 0; i < 12; i++) k.turn([[0, 0], [0.018, 0], [0.028, 0.045], [0.026, 0.045], [0.016, 0.006], [0, 0.006]], { color: [0xa8593a, 0xb56645, 0x9a4e32][i % 3], rough: 0.95 }, { m: at(-0.6 + (i % 4) * 0.062, Y + Math.floor(i / 4) * 0.02, 0.2), seg: 14 }) }
  // Tarpaulin on four bamboo poles, tied down; strings of sachets along the front
  const P = [[-0.98, 2.0, -0.62], [0.98, 2.04, -0.62], [0.98, 2.34, 0.6], [-0.98, 2.3, 0.6]] as const; k.rank = 6; for (const [x, h, z] of P) k.turn([[0.02, 0], [0.021, 0.5], [0.0235, 0.51], [0.02, 0.52], [0.02, 1.1], [0.023, 1.11], [0.0195, 1.12], [0.019, h + 0.1], [0, h + 0.1]], BAMBOO, { x, z, seg: 12 }); k.rank = 1
  sheet(k, 2.35, 1.75, { color: shape ? 0xd8902a : 0x2f62a8, rough: 0.55 }, (u, v) => 2.17 + v * 0.17 - (1 - u * u) * (1 - v * v) * 0.12 + (Math.abs(u) > 0.84 ? -(Math.abs(u) - 0.84) * 0.7 : 0) + (v < -0.86 ? (v + 0.86) * 0.8 : 0) + Math.sin(u * 14 + v * 5) * 0.006)
  k.tube([[-0.98, 1.92, -0.6], [0.98, 1.95, -0.6]], 0.012, BAMBOO, 1, 8)
  if (!k.far) for (let s = 0; s < 7; s++) { const x = -0.82 + s * 0.12, c = [0xc4281c, 0x1f7a3f, 0xe0a81c, 0x6a2a8a, 0x1f5fa6, 0xd86a1c, 0xe8e4da][s], n = 6 + (s * 3) % 5; for (let i = 0; i < (k.mid ? 1 : n); i++) k.mid ? k.box(0.075, n * 0.08, 0.006, 0, { color: c, rough: 0.25, metal: 0.3 }, x, 1.9 - n * 0.04, -0.6) : k.box(0.075, 0.076, 0.007, 0.003, { color: c, rough: 0.22, metal: 0.3 }, x, 1.88 - i * 0.079, -0.6 + (k.rnd() - 0.5) * 0.008, (k.rnd() - 0.5) * 0.3, (k.rnd() - 0.5) * 0.4).box(0.04, 0.026, 0.0085, 0.002, { color: i % 2 ? 0xf3ead2 : 0xf6d23a, rough: 0.3 }, x, 1.884 - i * 0.079, -0.6) }
  bulb(k, 0.5, 1.72, -0.1, 0.36)
  // Bench: plank on two trestles; can of water, gas bottle, bucket of rinsed glasses
  k.box(1.5, 0.035, 0.24, 0.005, wood(0x8a7050), 0.05, 0.42, -1.05); for (const x of [-0.5, 0.6]) for (const s of [-1, 1]) k.box(0.05, 0.42, 0.045, 0.004, wood(0x7a6248), x, 0.2, -1.05 + s * 0.09, s * -0.16)
  k.turn([[0, 0], [0.15, 0], [0.155, 0.03], [0.155, 0.44], [0.12, 0.52], [0.05, 0.54]], enamel(0xb0281f, 0.5), { x: 1.1, z: 0.12, seg: 24 }).turn([[0.04, 0.54], [0.09, 0.545], [0.095, 0.62], [0.085, 0.62], [0.08, 0.55]], enamel(0xb0281f, 0.5), { x: 1.1, z: 0.12, seg: 20 }).turn([[0.1, 0], [0.135, 0.25], [0.142, 0.254], [0.13, 0.252], [0.1, 0.02], [0, 0.02]], plastic(0x2f6fae), { x: -1.12, z: -0.3, seg: 24 }).turn([[0.12, 0.19], [0, 0.192]], { color: 0x6f8a8c, rough: 0.05 }, { x: -1.12, z: -0.3, seg: 18 }).box(0.24, 0.36, 0.17, 0.04, plastic(0x2a6fb8, 0.35), -1.12, 0.18, 0.1)
  if (k.fine) k.tube([[1.1, 0.57, 0.12], [1.0, 0.75, 0.2], [0.86, 0.8, 0.2], [0.72, Y + 0.05, 0.16]], 0.008, { color: 0xc8641c, rough: 0.6 }, 20, 7).tube([[-0.98, 2.0, -0.62], [-1.2, 1.2, -0.75], [-1.32, 0, -0.85]], 0.004, { color: 0xc9b98a, rough: 0.95 }, 10, 5).grit(3, 2.2, 0, -0.3)
} }

/** Flat hand cart on four bicycle wheels, heaped with what is in season */
const thela: Recipe = { swap: 32, cull: 220, shapes: 2, make(k, _l, shape) {
  const w = 1.9, d = 1.05, y = 0.8, f = wood(0x8a6a48), g: Finish = { surf: 'metal-painted', color: shape ? 0x2f6f9f : 0x2f7a4a, rough: 0.5 }
  for (const x of [-0.6, 0.6]) { for (const s of [-1, 1]) { wheel(k, at(x, 0.3, s * (d / 2 - 0.08), Math.PI / 2)); k.strap([[x - 0.14, y - 0.08, s * (d / 2 - 0.08)], [x, 0.3, s * (d / 2 - 0.045)], [x + 0.14, y - 0.08, s * (d / 2 - 0.08)]], 0.03, 0.006, g, bend, 2) } k.tube([[x, 0.3, -d / 2 + 0.03], [x, 0.3, d / 2 - 0.03]], 0.012, GALV, 1, 9) }
  for (const s of [-1, 1]) k.box(w + 0.02, 0.08, 0.05, 0.004, g, 0, y - 0.065, s * (d / 2 - 0.08)).box(0.05, 0.08, d - 0.1, 0.004, g, s * (w / 2 - 0.1), y - 0.065, 0)
  for (let i = 0; i < (k.far ? 1 : 8); i++) k.box(w, 0.022, k.far ? d : d / 8 - 0.006, 0.003, f, 0, y - 0.012, k.far ? 0 : (i - 3.5) * (d / 8))
  for (const s of [-1, 1]) k.box(w, 0.06, 0.02, 0.003, f, 0, y + 0.03, s * (d / 2 - 0.01)).box(0.02, 0.06, d, 0.003, f, s * (w / 2 - 0.01), y + 0.03, 0)
  k.pipe([[w / 2 - 0.05, y - 0.05, -0.34], [w / 2 + 0.3, y + 0.05, -0.34], [w / 2 + 0.3, y + 0.05, 0.34], [w / 2 - 0.05, y - 0.05, 0.34]], 0.016, g, 0.05, 10)
  // Sacking under the goods; pyramids laid by hand
  sheet(k, w - 0.06, d - 0.06, { color: 0xa88a5a, rough: 1 }, (u, v) => y + 0.012 + Math.sin(u * 9) * Math.sin(v * 7) * 0.004)
  const pile = (x: number, z: number, nx: number, nz: number, r: number, colors: number[], sh: P3 = [1, 0.94, 1], stem = true) => {
    if (k.far) { k.rank = 14; k.add(new THREE.CylinderGeometry(r * nx * 0.3, r * nx * 1.35, r * nx * 1.0, 4, 1, true).rotateY(Math.PI / 4).scale(1, 1, nz / nx), { color: colors[0], rough: 0.6 }, at(x, y + r * nx * 0.45, z)); k.rank = 1; return }
    for (let l = 0; nx - l > 0 && nz - l > 0 && l < 5; l++) for (let i = 0; i < nx - l; i++) for (let j = 0; j < nz - l; j++) {
      if (l && i > 0 && j > 0 && i < nx - l - 1 && j < nz - l - 1 && l < Math.min(nx, nz) - 2) continue // hidden inside
      if (!l && i > 0 && j > 0 && i < nx - 1 && j < nz - 1) continue
      const t = at(x + (i - (nx - 1 - l) / 2) * r * 1.98 + (k.rnd() - 0.5) * r * 0.1, y + 0.02 + r * (0.9 + l * 1.42), z + (j - (nz - 1 - l) / 2) * r * 1.98 + (k.rnd() - 0.5) * r * 0.1, k.rnd() * 6, k.rnd() * 6, k.rnd() * 0.6, 0.94 + k.rnd() * 0.12)
      k.add(new THREE.SphereGeometry(r, k.mid ? 5 : 9, k.mid ? 3 : 5).scale(...sh), { color: colors[Math.floor(k.rnd() * colors.length)], rough: 0.4 }, t); if (k.fine && stem && k.rnd() < 0.5) k.add(new THREE.CircleGeometry(r * 0.16, 6).rotateX(-Math.PI / 2).translate(0, r * sh[1] * 1.004, 0), { color: 0x4c5a2a, rough: 0.8 }, t)
    }
  }
  if (shape) { // vegetables
    pile(-0.62, -0.22, 6, 5, 0.034, [0xcf2f1f, 0xd8452a, 0xb8281c], [1, 0.84, 1]); pile(-0.16, -0.24, 6, 5, 0.034, [0xa04a5a, 0x8f3f50, 0xb8626a], [1, 0.9, 1], false); pile(0.3, -0.24, 5, 5, 0.038, [0xb89a62, 0xa88a54, 0xc2a670], [1.25, 0.8, 1], false)
    heap(k, 'lettuce', 0.46, 0.4, at(0.68, y + 0.07, -0.24), { lump: 0.06, cells: 3, rise: 0.07 }); heap(k, 'peppers', 0.5, 0.36, at(-0.6, y + 0.05, 0.27), { lump: 0.035, cells: 4, rise: 0.06 })
    if (!k.far) for (let i = 0; i < 26; i++) k.ball(0.034, { color: [0x4a2342, 0x3a1a36, 0x5a2c50][i % 3], rough: 0.2 }, -0.16 + (i % 7) * 0.05, y + 0.045 + (i > 13 ? 0.05 : 0), 0.18 + Math.floor((i % 14) / 7) * 0.13, 0.8, 0.8, 1.7, k.mid ? 6 : 9)
  } else { pile(-0.56, -0.2, 6, 5, 0.04, [0xe8a52a, 0xe0b23c, 0xd88a2c], [0.86, 0.82, 1.2]); pile(0.0, -0.22, 5, 5, 0.044, [0xef8a1d, 0xf19423, 0xe97f18]); pile(0.52, -0.22, 5, 5, 0.042, [0xb4242a, 0xa51d26, 0xc0392f]); bananas(k, at(-0.45, y + 0.02, 0.26), 5, 0.6, 0.4); pile(0.62, 0.27, 4, 3, 0.07, [0x8fae4a, 0x7f9a3e], [1, 0.9, 1], false); fruit(k, at(0.18, y + 0.02, 0.28), 0.36, 0.32, 0.038, [0x5a7a2a, 0x6f8f35], [1, 1, 1], 'grapes') }
  // Beam scale, bags on a hook, umbrella on a stick
  k.box(0.24, 0.07, 0.22, 0.012, plastic(0xd8d4c8), 0.72, y + 0.05, 0.02).box(0.26, 0.012, 0.22, 0.004, STEEL, 0.72, y + 0.1, 0.02).box(0.12, 0.03, 0.004, 0.001, { color: 0x162018, rough: 0.2 }, 0.72, y + 0.055, -0.092)
  k.rank = 9; k.tube([[-0.9, y, 0.46], [-0.9, 2.35, 0.46]], 0.014, BAMBOO, 1, 9); k.rank = 1
  const col = shape ? [0x1f5fa6, 0xe8e4da] : [0xc4281c, 0xe8b82a], R = 1.0; for (let i = 0; i < 8; i++) { const a0 = (i / 8) * 6.2832, a1 = ((i + 1) / 8) * 6.2832, q = new THREE.BufferGeometry(), pt = (a: number, t: number): P3 => [-0.5 + Math.sin(a) * R * t, 2.36 - t * t * 0.3, 0.12 + Math.cos(a) * R * t * 0.95], pos: number[] = []; const T = k.fine ? [0, 0.35, 0.7, 1] : [0, 1]; for (let j = 0; j < T.length - 1; j++) for (const flip of [0, 1]) { const A = pt(a0, T[j]), B = pt(a1, T[j]), C = pt(a1, T[j + 1]), D = pt(a0, T[j + 1]); pos.push(...(flip ? [...A, ...C, ...D, ...A, ...B, ...C] : [...A, ...D, ...C, ...A, ...C, ...B])) } q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.computeVertexNormals(); k.rank = 5; k.add(q, { color: col[i % 2], rough: 0.7 }); k.rank = 1; if (!k.far) k.sweep([V(-0.5, 2.34, 0.12), V(...pt(a0, 0.55)).add(V(0, -0.012, 0)), V(...pt(a0, 1)).add(V(0, -0.008, 0))], 0.004, STEEL, 5) }
  k.tube([[-0.9, 2.1, 0.46], [-0.5, 2.36, 0.12]], 0.01, STEEL, 1, 7)
  if (k.fine) { for (let i = 0; i < 5; i++) sheet(k, 0.16, 0.24, { color: [0x8fc0d0, 0xe8e4da, 0xd89aa0][i % 3], rough: 0.4 }, (u, v) => Math.sin(u * 4 + i) * 0.014, at(w / 2 + 0.03 + i * 0.006, y - 0.18, 0.2 + i * 0.02, 0, 0, Math.PI / 2 - 0.1), 6); k.grit(2.3, 1.3); crate(k, at(0.1, 0, 0.05, 0, 0.12), 0.5, 0.36, 0.26, false, 0xb8862a) }
} }

/** Clay water pots under a painted board, kept full for whoever passes */
const pots: Recipe = { make(k) {
  const clay = [0xa8583a, 0xb2643f, 0x9a4e34], br: Finish = { surf: 'brick-red', color: 0xa05a42, rough: 0.95 }
  k.box(1.5, 0.42, 0.5, 0.01, br, 0, 0.21, 0.04).box(1.56, 0.06, 0.58, 0.01, { surf: 'concrete', color: 0xa39e94, rough: 0.92 }, 0, 0.45, 0.02)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.47, m = at(x, 0.48, 0.02), f: Finish = { surf: 'stucco', color: clay[i], rough: 0.85 }
    k.turn([[0.13, 0], [0.15, 0.02], [0.14, 0.05], [0.12, 0.055]], { color: 0x3a3632, rough: 0.8 }, { m, seg: 26 })
    k.turn([[0, 0.03], [0.1, 0.035], [0.17, 0.1], [0.2, 0.19], [0.19, 0.27], [0.14, 0.34], [0.09, 0.37], [0.085, 0.4], [0.105, 0.42], [0.112, 0.435], [0.1, 0.437], [0.08, 0.41]], f, { m, seg: 34 })
    k.turn([[0.202, 0.13], [0.2045, 0.16], [0.2055, 0.19], [0.203, 0.225]], { color: 0x6f2f1c, rough: 0.9 }, { m, seg: 34 })
    if (i !== 1) k.turn([[0.2, 0.09], [0.21, 0.14], [0.213, 0.2], [0.202, 0.28], [0.155, 0.345]], { color: 0xb32a22, rough: 1 }, { m, seg: 30, flutes: k.fine ? 13 : 0, depth: 0.0045 }) // wet cloth keeps it cool
    k.turn([[0, 0.45], [0.02, 0.45], [0.12, 0.435], [0.13, 0.44], [0.125, 0.445], [0.02, 0.462], [0.016, 0.48], [0, 0.484]], TIN, { m, seg: 26 })
  }
  // Ladle, steel tumblers on a chain, the board
  k.turn([[0, 0], [0.034, 0], [0.036, 0.07], [0.033, 0.07], [0.031, 0.006], [0, 0.006]], TIN, { m: at(-0.24, 0.48, -0.17), seg: 18 }).turn([[0, 0], [0.032, 0], [0.036, 0.09], [0.033, 0.09], [0.03, 0.006], [0, 0.006]], TIN, { m: at(0.25, 0.48, -0.18), seg: 18 }).tube([[0.48, 0.92, 0.02], [0.5, 1.2, -0.06], [0.53, 1.22, -0.08]], 0.005, TIN, 8, 7)
  if (k.fine) k.sweep([V(0.25, 0.52, -0.215), V(0.31, 0.485, -0.2), V(0.36, 0.49, -0.12), V(0.38, 0.6, 0.05)], 0.003, STEEL, 4).turn([[0.24, 0.0005], [0.2, 0.004], [0, 0.005]], { color: 0x3a3a38, rough: 0.05 }, { x: 0.15, z: -0.42, seg: 9, spin: 0.6 })
  for (const x of [-0.72, 0.72]) k.box(0.05, 1.5, 0.05, 0.004, wood(0x6e5a44), x, 0.75, 0.26); k.box(1.62, 0.02, 0.8, 0.003, { surf: 'metal-painted', color: 0x8f9597, rough: 0.6, metal: 0.4 }, 0, 1.56, 0.02, -0.12)
  k.box(1.06, 0.34, 0.016, 0.003, WHITE, 0, 1.3, 0.24).card('in-water', 1.04, 0.32, front(0, 1.3, 0.2315), WHITE)
  if (k.fine) k.grit(1.9, 1, 0, -0.1).card('drip', 0.12, 0.3, front(-0.47, 0.27, -0.2115), br)
} }

export const EAST_A = { 'cart-simit': simitCart, 'tea-stools': teaStools, 'cat-house': catHouse, 'stall-chai': chai, 'cart-thela': thela, 'pots-water': pots } as const

