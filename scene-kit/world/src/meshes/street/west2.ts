import * as THREE from 'three'
import type { Finish } from '../kit'
import type { Picture } from './atlas'
import { ALU, BLACK, BRASS, GALV, GREY_WOOD, HOLE, RUBBER, STEEL, TEAK, WHITE, enamel, granite, plastic, type Recipe } from './finishes'
import { at, front, type P3, type StreetKit } from './kit'
import { leaves } from './cafe'
import { V, bend, round } from './west'

/* ------------------------------------------------------------------ Britain */

/** London post in the shape of an old cannon with a ball in its mouth */
const cannon: Recipe = { make(k) {
  const f = enamel(0x17191a, 0.3)
  k.turn([[0, 0], [0.125, 0], [0.125, 0.05], [0.112, 0.07], [0.108, 0.24], [0.12, 0.255], [0.124, 0.275], [0.116, 0.295], [0.102, 0.305], [0.088, 0.7], [0.097, 0.712], [0.1, 0.728], [0.094, 0.742], [0.084, 0.75], [0.08, 0.86], [0.094, 0.882], [0.1, 0.9], [0.096, 0.925], [0.075, 0.935], [0.07, 0.94]], f, { seg: 34 }).ball(0.076, f, 0, 0.95, 0, 1, 0.9, 1, 24)
  k.turn([[0.0835, 0.79], [0.0842, 0.792], [0.0835, 0.832], [0.082, 0.834]], { color: 0xf1efe8, rough: 0.4 }, { seg: 34 }).collar(0.1).grit(0.5)
} }
/** Yellow box of road salt */
const grit: Recipe = { make(k) {
  const y = plastic(0xe9b412, 0.5), s = new THREE.Shape(); s.moveTo(-0.32, 0); s.lineTo(0.3, 0); s.lineTo(0.36, 0.6); s.lineTo(-0.3, 0.74); s.lineTo(-0.36, 0.74); s.closePath()
  k.extrude(s, 1.06, 0.025, y, at(-0.53, 0.05, 0, 0, Math.PI / 2)).box(1.04, 0.06, 0.5, 0.01, { ...y, color: 0xc4940c }, 0, 0.03, 0)
  const t = Math.atan2(0.14, 0.66), lid = at(0, 0.745, -0.035, t)
  const put = (w: number, h: number, d: number, x: number, yy: number, z: number, f = y) => k.add(new THREE.BoxGeometry(w, h, d), f, lid.clone().multiply(at(x, yy, z)))
  k.box(1.2, 0.045, 0.8, 0.018, y, 0, 0.758, -0.03, -t).box(1.22, 0.05, 0.03, 0.01, y, 0, 0.69, -0.42, -t)
  if (!k.far) for (const x of [-0.42, 0, 0.42]) { k.box(0.06, 0.5, 0.012, 0.005, { ...y, color: 0xd6a40f }, x, 0.36, -0.355, 0.1).box(0.1, 0.05, 0.05, 0.01, y, x, 0.775, 0.355) }
  void put; k.card('gb-grit', 0.62, 0.24, front(0, 0.4, -0.3735, -0.1), y).card('scribble', 0.34, 0.2, at(0.5565, 0.42, 0, 0, Math.PI / 2), y)
  k.box(0.05, 0.07, 0.03, 0.006, BLACK, 0, 0.66, -0.44)
  if (k.fine) { for (let i = 0; i < 160; i++) { const a = k.rnd() * 6.3, r = 0.3 + k.rnd() * k.rnd() * 0.6; k.add(new THREE.TetrahedronGeometry(0.003 + k.rnd() * 0.005), { color: i % 3 ? 0xb9a183 : 0x8a7458, rough: 0.95 }, at(Math.cos(a) * r * 1.4, 0.004, -0.1 + Math.sin(a) * r * 0.9, a, a * 2, 0)) } k.grit(1.5, 1) }
} }
/** Cast litter bin of a British high street, octagonal with gold lettering */
const litter: Recipe = { make(k) {
  const f = enamel(0x16181a, 0.36), g: Finish = { color: 0xc99f45, rough: 0.35, metal: 0.7 }, e = Math.PI / 8, c = 1 / Math.cos(e)
  k.turn([[0, 0], [0.3 * c, 0], [0.3 * c, 0.05], [0.27 * c, 0.07], [0.27 * c, 0.78], [0.29 * c, 0.8], [0.29 * c, 0.83], [0.27 * c, 0.84]], f, { seg: 8, spin: e }).turn([[0.27 * c, 1.08], [0.3 * c, 1.09], [0.3 * c, 1.13], [0.24 * c, 1.2], [0.08, 1.26], [0.04, 1.27], [0.045, 1.3], [0, 1.33]], f, { seg: 8, spin: e })
  round(8, (a, i) => { const s = Math.sin(a), q = Math.cos(a); if (i % 2 || k.far) k.box(0.225, 0.26, 0.02, 0.004, f, s * 0.262, 0.96, q * 0.262, 0, a); if (k.far) return; k.box(0.175, 0.56, 0.01, 0.006, f, s * 0.274, 0.43, q * 0.274, 0, a); if (!(i % 2)) for (const y of [0.85, 1.075]) k.box(0.2, 0.022, 0.05, 0.008, STEEL, s * 0.262, y, q * 0.262, 0, a) })
  k.turn([[0.24, 0.86], [0.24, 0.84], [0, 0.6]], HOLE, { seg: 16 })
  for (let i = 0; i < 4; i++) k.card('gb-litter', 0.18, 0.05, at(0, 0, 0, 0, (i * Math.PI) / 2).multiply(at(0, 0.6, 0.2805)), f)
  for (const y of [0.07, 0.785]) k.turn([[0.272 * c, y], [0.276 * c, y + 0.004], [0.272 * c, y + 0.008]], g, { seg: 8, spin: e })
  k.wrap('stickers', 0.3, 0.2, 0.33, 1.3, 1.8, f).grit(0.8)
} }

/* ------------------------------------------------------------------ Germany */

/** Bottle banks: two ribbed domes for white and green glass, with rubber-lipped holes and a few bottles beside them */
const glass: Recipe = { swap: 36, cull: 260, make(k) {
  for (const [x, col, lid] of [[-0.82, 0xdfe2dc, 0xf1f1ec], [0.82, 0x2f7048, 0x2c6a43]] as const) {
    const f = plastic(col, 0.5)
    k.turn([[0, 0], [0.72, 0], [0.74, 0.05], [0.75, 0.5], [0.74, 0.95], [0.68, 1.28], [0.52, 1.52], [0.28, 1.65], [0.1, 1.69], [0, 1.69]], f, { x, seg: 40, flutes: k.fine ? 14 : 0, depth: 0.02, from: 0.06, to: 1.2 })
    k.turn([[0.745, 0.0], [0.77, 0.01], [0.77, 0.11], [0.745, 0.13]], BLACK, { x, seg: 34 }).turn([[0.1, 1.68], [0.13, 1.7], [0.1, 1.73], [0, 1.735]], GALV, { x, seg: 16 }).add(new THREE.TorusGeometry(0.085, 0.014, 8, 20).translate(x, 1.8, 0), GALV)
    round(3, (a) => { const m = at(x + Math.sin(a) * 0.665, 1.27, Math.cos(a) * 0.665, 0, a).multiply(at(0, 0, 0, Math.PI / 2 - 0.42)).multiply(at(0, 0.035, 0)); k.turn([[0.09, -0.02], [0.15, -0.01], [0.155, 0.02], [0.1, 0.03]], RUBBER, { m, seg: 26 }).turn([[0.1, 0.012], [0, 0.014]], HOLE, { m, seg: 18 }) }, Math.PI)
    k.wrap('de-glas', 0.7525, 0.62, 0.98, -0.5, 0.5, { color: lid, rough: 0.4 }, x).wrap('torn', 0.753, 0.4, 0.75, 0.75, 1.5, f, x).wrap('stickers', 0.753, 0.8, 1.0, -1.35, -0.95, f, x)
  }
  if (k.fine) { // left overs
    const wine: [number, number][] = [[0, 0], [0.037, 0], [0.038, 0.18], [0.03, 0.215], [0.014, 0.245], [0.0135, 0.3], [0.016, 0.302], [0.016, 0.312], [0, 0.312]]
    for (const [x, z, c, lie] of [[-0.05, -0.72, 0x1f3a22, 0], [0.05, -0.66, 0x5a2f14, 0], [0.16, -0.74, 0x20402a, 1], [-0.02, -0.58, 0x9fb8ac, 0]] as const) k.turn(wine, { color: c, rough: 0.07 }, { m: at(x, lie ? 0.038 : 0.002, z, lie ? Math.PI / 2 : 0, 0.7), seg: 16 })
    k.box(0.3, 0.2, 0.22, 0.004, { color: 0xa98457, rough: 0.92 }, 0.02, 0.1, 0.72, 0, 0.2).grit(1.7, 1.8, -0.82).grit(1.7, 1.8, 0.82)
  }
} }

/* ------------------------------------------------------------------ bins on posts: Germany, Spain, Italy, Brazil, Mexico and more */
const POST_BINS: Record<string, [color: number, pic: Picture, w: number, h: number, ink: number]> = { de: [0xd8481c, 'de-bin', 0.3, 0.128, 0], br: [0xe8701a, 'br-bin', 0.28, 0.14, 0], es: [0x3f5a4c, 'recycle', 0.14, 0.14, 0], it: [0x5a5f62, 'recycle', 0.14, 0.14, 0], mx: [0x2f7a50, 'recycle', 0.14, 0.14, 0], jp: [0x3a6ea8, 'jp-cans', 0.28, 0.07, 0] }
const binPost: Recipe = { local: Object.keys(POST_BINS), shapes: 2, make(k, land, shape) {
  const [color, pic, w, h] = POST_BINS[land || 'es'], f = plastic(color, 0.5), s = new THREE.Shape()
  k.turn([[0.03, 0], [0.03, 1.22]], GALV, { z: 0.02, seg: 20 }).turn([[0.031, 1.2], [0.031, 1.225], [0, 1.235]], BLACK, { z: 0.02, seg: 18 }).collar(0.05, 0, 0.02)
  // Bucket: a half drum, wider at the top, hooded; hangs in front of the post
  s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.lineTo(0.2, 0.08); s.quadraticCurveTo(0.17, 0.27, 0, 0.27); s.quadraticCurveTo(-0.17, 0.27, -0.2, 0.08)
  const y0 = 0.52, H = 0.5
  k.extrude(s, H, 0.016, f, at(0, y0, -0.02, -Math.PI / 2)).box(0.44, 0.05, 0.05, 0.012, f, 0, y0 + H, -0.03)
  k.extrude(s, 0.16, 0.016, { ...f, color: new THREE.Color(color).multiplyScalar(0.82).getHex() }, at(0, y0 + H + 0.055, -0.02, -Math.PI / 2).multiply(at(0, 0, 0, 0, 0, 0, 1)))
  k.box(0.32, 0.085, 0.03, 0.012, HOLE, 0, y0 + H + 0.12, -0.285).box(0.36, 0.02, 0.05, 0.008, f, 0, y0 + H + 0.175, -0.3, -0.3)
  k.card(pic, w, h, front(0, y0 + 0.28, -0.3075), f).box(0.05, 0.03, 0.02, 0.004, STEEL, 0, y0 + 0.05, -0.31)
  if (shape) k.card('stickers', 0.18, 0.126, front(0.03, y0 + 0.13, -0.3078), f).card('scribble', 0.26, 0.17, front(-0.02, y0 + 0.38, -0.3078), f)
  if (!k.far) for (const y of [0.62, 0.92]) k.box(0.1, 0.03, 0.05, 0.004, GALV, 0, y, 0).turn([[0.031, y - 0.014], [0.035, y - 0.012], [0.035, y + 0.012], [0.031, y + 0.014]], STEEL, { z: 0.02, seg: 18 })
  if (k.fine) { if (shape) k.turn([[0, 0], [0.028, 0], [0.036, 0.1], [0.038, 0.102], [0.036, 0.11], [0, 0.112]], { color: 0xe9e4d8, rough: 0.6 }, { m: at(0.08, y0 + H + 0.231, -0.12), seg: 18 }); k.grit(0.6, 0.6, 0, -0.1) }
} }

/* ------------------------------------------------------------------ Italy */

/** Red letter box with one slot for the city and one for everywhere else, on two legs */
const postIt: Recipe = { make(k) {
  const f = enamel(0xb3171c, 0.3), g = enamel(0x4a4f52, 0.5)
  for (const x of [-0.19, 0.19]) k.box(0.045, 0.82, 0.045, 0.004, g, x, 0.41, 0.06).box(0.12, 0.012, 0.14, 0.003, g, x, 0.006, 0.06)
  k.box(0.54, 0.6, 0.25, 0.022, f, 0, 1.12, 0).box(0.6, 0.04, 0.32, 0.016, f, 0, 1.445, -0.015).box(0.56, 0.02, 0.28, 0.006, f, 0, 0.81, 0)
  for (const [x, p] of [[-0.13, 'it-post-2'], [0.13, 'it-post']] as const) k.box(0.21, 0.05, 0.012, 0.004, STEEL, x, 1.3, -0.128).box(0.18, 0.026, 0.01, 0.002, HOLE, x, 1.296, -0.1315).box(0.2, 0.006, 0.03, 0.002, f, x, 1.33, -0.14, 0.4).card(p, 0.21, 0.0525, front(x, 1.243, -0.1265), f)
  k.box(0.46, 0.36, 0.01, 0.006, f, 0, 1.01, -0.127).card('it-lettere', 0.3, 0.084, front(0, 1.13, -0.1335), f).card('post-de-card', 0.11, 0.128, front(-0.11, 0.98, -0.1335), WHITE, [0, 0, 1, 0.8]).turn([[0, 0], [0.013, 0], [0.011, 0.006], [0, 0.008]], BRASS, { m: at(0.17, 0.98, -0.133, -Math.PI / 2), seg: 16 })
  k.card('scribble', 0.2, 0.3, at(0.2705, 1.1, 0, 0, Math.PI / 2, 0), f).card('stickers', 0.17, 0.12, at(-0.2705, 1.2, 0.01, 0, -Math.PI / 2), f).card('stickers', 0.1, 0.07, front(0.1, 0.92, -0.1338), f, [0, 0.3, 0.45, 0.6])
  if (k.fine) for (const x of [-0.19, 0.19]) k.bolt([x, 0.012, 0.0], [0, 1, 0], 0.007).grit(0.32, 0.34, x, 0.05)
} }
/** Rome's cast-iron drinking fountain with its bent spout, always running */
const nasone: Recipe = { make(k) {
  const f = enamel(0x3c4a42, 0.42)
  k.turn([[0.23, 0], [0.23, 0.05], [0.2, 0.08], [0.185, 0.12], [0.17, 0.88], [0.19, 0.9], [0.2, 0.925], [0.19, 0.95], [0.17, 0.965], [0.165, 0.98], [0.15, 1.05], [0.1, 1.13], [0.05, 1.17], [0.03, 1.18], [0.034, 1.2], [0, 1.23]], f, { seg: 34 })
  k.turn([[0, -0.02], [0.05, -0.02], [0.055, 0], [0.05, 0.02], [0.03, 0.03]], f, { m: at(0, 0.72, -0.18, -Math.PI / 2), seg: 20 }).sweep(new THREE.CatmullRomCurve3([V(0, 0.72, -0.17), V(0, 0.73, -0.27), V(0, 0.705, -0.34), V(0, 0.63, -0.362)]).getPoints(k.far ? 3 : 16), 0.019, STEEL, 14)
  // Water, kerb and drain
  k.sweep([V(0, 0.63, -0.362), V(0, 0.3, -0.372), V(0, 0.02, -0.376)], 0.0075, { color: 0xdfeaf0, rough: 0.04 }, 8)
  const kerb = granite(0xb9b2a5), s = new THREE.Shape(); s.absarc(0, 0, 0.29, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, 0, 0.21, 0, Math.PI * 2, true); s.holes.push(h)
  k.extrude(s, 0.07, 0.012, kerb, at(0, 0, -0.53, -Math.PI / 2), 22).turn([[0.22, 0.012], [0, 0.008]], { color: 0x4d4a43, rough: 0.12 }, { z: -0.53, seg: 24 })
  if (k.fine) { for (let i = 0; i < 7; i++) k.box(0.014, 0.004, 0.16, 0, HOLE, (i - 3) * 0.028, 0.012, -0.53); round(3, (a) => k.sweep(new THREE.CatmullRomCurve3([V(Math.sin(a) * 0.182, 0.3, Math.cos(a) * 0.182), V(Math.sin(a) * 0.185, 0.36, Math.cos(a) * 0.185), V(Math.sin(a) * 0.178, 0.42, Math.cos(a) * 0.178)]).getPoints(8), 0.006, f, 5)); k.card('ring', 0.4, 0.4, at(0, 0.004, -0.82, -Math.PI / 2), { color: 0x4a4843, rough: 0.1 }).wrap('cypher', 0.177, 0.45, 0.6, -0.42 + Math.PI, 0.42 + Math.PI, f).grit(1.1, 1.3, 0, -0.2) }
} }

/* ------------------------------------------------------------------ Spain */

/** Brick bench dressed in glazed tiles, with a rounded edge */
const benchTiled: Recipe = { make(k) {
  const W = 2.1, tile: Finish = { color: 0xf1ead6, rough: 0.12 }, brick: Finish = { surf: 'brick-red', color: 0xa85b3c, rough: 0.85 }, w = 0.53
  k.box(W, 0.36, 0.5, 0.006, brick, 0, 0.18, 0.02).box(W + 0.06, 0.05, 0.6, 0.02, { color: 0xb5603c, rough: 0.4 }, 0, 0.415, 0).box(W, 0.56, 0.1, 0.01, brick, 0, 0.7, 0.24, 0.08).box(W + 0.05, 0.045, 0.15, 0.02, { color: 0xb5603c, rough: 0.4 }, 0, 0.995, 0.262)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * (W / 4), cut = [0, 0, 1, 1] as [number, number, number, number]
    k.card('es-tiles', w - 0.008, 0.4, at(x, 0.4415, -0.06, -Math.PI / 2, 0, Math.PI), tile, cut).card('es-tiles', w - 0.008, 0.396, at(x, 0.72, 0.183, 0, Math.PI).multiply(at(0, 0, 0, 0.08)), tile, cut).card('es-tiles', w - 0.008, 0.3, front(x, 0.2, -0.2335), tile, [0, 0, 1, 0.75])
  }
  for (const s of [-1, 1]) { const p = new THREE.Shape(); p.moveTo(-0.3, 0); p.lineTo(0.3, 0); p.lineTo(0.3, 0.98); p.quadraticCurveTo(0.12, 0.96, 0.1, 0.72); p.quadraticCurveTo(0.06, 0.62, -0.3, 0.62); k.extrude(p, 0.12, 0.012, { surf: 'plaster-worn', color: 0xe9e1cf, rough: 0.85 }, at(s * (W / 2 + 0.07) + 0.06, 0, 0, 0, -Math.PI / 2)) }
  if (k.fine) k.grit(2.6, 0.9)
} }
/** Yellow Spanish letter box: a drum with a flat lid and a blue band */
const postEs: Recipe = { make(k) {
  const f = enamel(0xf2b90f, 0.32), b = enamel(0x1c3f86, 0.4)
  k.turn([[0, 0], [0.26, 0], [0.26, 0.06], [0.235, 0.08], [0.235, 0.12]], BLACK, { seg: 40 }).turn([[0.228, 0.1], [0.228, 1.2], [0.245, 1.21], [0.25, 1.23], [0.245, 1.25], [0.225, 1.26]], f, { seg: 44 }).turn([[0.225, 1.25], [0.262, 1.27], [0.266, 1.3], [0.25, 1.34], [0.19, 1.385], [0.1, 1.405], [0, 1.41]], f, { seg: 44 })
  k.sector(0.21, 0.2365, -0.85, 0.85, 0.22, 0.9, f, 0.004).turn([[0.2285, 0.96], [0.231, 0.962], [0.231, 1.04], [0.2285, 1.042]], b, { seg: 44 })
  k.sector(0.2, 0.236, -0.62, 0.62, 1.07, 1.19, f, 0.005).sector(0.21, 0.2375, -0.52, 0.52, 1.1, 1.135, HOLE, 0).sector(0.21, 0.265, -0.56, 0.56, 1.145, 1.158, f, 0.004)
  k.wrap('es-letters', 0.2376, 0.7, 0.84, -0.7, 0.7, f).wrap('post-de-card', 0.2376, 0.44, 0.63, -0.36, 0.36, WHITE, 0).wrap('stickers', 0.2285, 0.6, 0.8, 1.2, 2.1, f)
  if (!k.far) for (const y of [0.36, 0.76]) k.tube([[0.177, y - 0.04, -0.158], [0.177, y + 0.04, -0.158]], 0.009, f, 1, 10)
  k.grit(0.75)
} }
/** Lottery booth: green sheet-steel box the size of a cupboard, strips of tickets in the window */
const lottery: Recipe = { swap: 36, cull: 240, make(k) {
  const f = enamel(0x1d6b3f, 0.38), w = 1.25, d = 1.15, H = 2.2
  k.box(w + 0.08, 0.1, d + 0.08, 0.01, BLACK, 0, 0.05, 0).box(w, 0.98, d, 0.02, f, 0, 0.59, 0).box(w + 0.02, 0.05, d + 0.02, 0.008, ALU, 0, 1.08, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.07, H - 0.95, 0.07, 0.008, f, x * (w / 2 - 0.035), (H + 0.95) / 2, z * (d / 2 - 0.035))
  k.box(w, 1.2, 0.04, 0.006, f, 0, 1.6, d / 2 - 0.02).box(w - 0.1, 0.02, d - 0.1, 0, { color: 0xe6e2d4, rough: 0.8 }, 0, H - 0.08, 0).box(0.7, 0.02, 0.1, 0.004, { color: 0xfff0d6, rough: 0.4, glow: 1.2 }, 0, H - 0.1, -0.1)
  k.pane(w - 0.14, 0.94, at(0, 1.58, -d / 2 + 0.03), 0xe6f0ea, 0.12); for (const s of [-1, 1]) k.pane(d - 0.14, 0.94, at(s * (w / 2 - 0.03), 1.58, 0, 0, Math.PI / 2), 0xe6f0ea, 0.12)
  k.card('es-tickets', w - 0.18, 0.5, front(0, 1.76, -d / 2 + 0.045), { rough: 0.5 }).box(0.26, 0.1, 0.03, 0.006, HOLE, 0, 1.16, -d / 2 + 0.028).box(w - 0.1, 0.035, 0.24, 0.008, ALU, 0, 1.1, -d / 2 - 0.06)
  for (const s of [-1, 1]) k.card('es-tickets', 0.75, 0.42, at(s * (w / 2 - 0.045), 1.8, 0.05, 0, (s * Math.PI) / 2), { rough: 0.5 })
  if (!k.far) { // the seller
    const skin: Finish = { color: 0xb98a68, rough: 0.6 }, coat: Finish = { color: 0x39516b, rough: 0.9 }
    k.ball(0.1, skin, 0.02, 1.5, 0.02, 0.82, 1.1, 0.95, 18).ball(0.105, { color: 0x8c8880, rough: 0.9 }, 0.02, 1.53, 0.045, 0.86, 1, 0.9, 16).ball(0.2, coat, 0.02, 1.2, 0.06, 1.05, 0.95, 0.65, 18).tube([[0.02, 1.36, 0.03], [0.02, 1.44, 0.025]], 0.05, skin, 1, 12)
    for (const s of [-1, 1]) k.tube([[0.02 + s * 0.2, 1.28, 0.04], [0.02 + s * 0.24, 1.16, -0.1], [0.02 + s * 0.1, 1.135, -0.3]], 0.045, coat, 12, 10).ball(0.04, skin, 0.02 + s * 0.09, 1.135, -0.33, 1, 0.6, 1.2, 10)
  }
  k.box(w + 0.24, 0.07, d + 0.24, 0.02, f, 0, H + 0.03, 0).box(w + 0.12, 0.24, d + 0.12, 0.02, f, 0, H + 0.16, 0)
  for (const m of [front(0, H + 0.16, -d / 2 - 0.0615), at(0, H + 0.16, d / 2 + 0.0615)]) k.card('es-lottery', 1.15, 0.205, m, { ...f, glow: 0.25 })
  k.box(0.9, 0.7, 0.012, 0.004, f, 0, 0.58, -d / 2 - 0.004).card('scribble', 0.5, 0.34, front(0.2, 0.5, -d / 2 - 0.0115), f).card('stickers', 0.3, 0.21, at(w / 2 + 0.001, 0.7, 0.2, 0, Math.PI / 2), f).card('poster-5', 0.5, 0.75, at(0, 1.5, d / 2 + 0.0015), f).grit(1.7, 1.6)
} }

/* ------------------------------------------------------------------ Greece */

/** Pavement kiosk: a yellow cabin that has vanished behind fridges, crisps, papers and awnings on all sides */
const periptero: Recipe = { swap: 40, cull: 260, make(k) {
  const f = enamel(0xe3bf32, 0.45), w = 1.5, d = 1.3, H = 2.3
  k.box(w, H, d, 0.02, f, 0, H / 2, 0).box(w + 0.1, 0.1, d + 0.1, 0.01, BLACK, 0, 0.05, 0)
  // Hatch with the seller's shelf, lit cigarette wall behind
  k.box(0.72, 0.62, 0.02, 0.004, HOLE, 0, 1.52, -d / 2 - 0.002).card('vending', 0.68, 0.58, front(0, 1.52, -d / 2 - 0.0135), { rough: 0.4, glow: 1.3 }, [0.05, 0.34, 0.9, 0.62]).box(0.86, 0.04, 0.36, 0.008, ALU, 0, 1.18, -d / 2 - 0.16)
  for (const s of [-1, 1]) k.card('magazines', 0.36, 1.05, front(s * 0.56, 1.5, -d / 2 - 0.0125), { rough: 0.35, glow: 1.1 }, [s < 0 ? 0 : 0.6, 0.1, 0.36, 0.8])
  // Low racks: sweets, papers held by clips
  for (let r = 0; r < 3; r++) {
    const y = 0.42 + r * 0.24, dz = 0.52 - r * 0.14, z = -d / 2 - dz
    k.box(1.5, y, dz, 0.008, { color: 0xcfd0cb, rough: 0.55 }, 0, y / 2, -d / 2 - dz / 2).box(1.5, 0.04, 0.008, 0.002, STEEL, 0, y + 0.03, z)
    if (!k.far) for (let i = 0; i < (k.mid ? 10 : 15); i++) { const c = [0xc8281f, 0xf0b51c, 0x2a5fb0, 0x7a3d1c, 0xe8e2d2, 0x2f8a4a, 0xd8481c, 0x6a2f8a][(i * 5 + r * 3) % 8], w0 = 1.44 / (k.mid ? 10 : 15), h0 = 0.07 + ((i * 7 + r) % 4) * 0.018; k.box(w0 - 0.008, h0, 0.1, 0.008, { color: c, rough: 0.28 }, (i + 0.5) * w0 - 0.72, y + h0 / 2, z + 0.065, -0.12 + k.rnd() * 0.1); if (k.fine) k.box(w0 - 0.03, h0 * 0.35, 0.003, 0, { color: i % 2 ? 0xf6f2e4 : 0xf3d23a, rough: 0.3 }, (i + 0.5) * w0 - 0.72, y + h0 * 0.55, z + 0.0125, -0.08) }
  }
  k.tube([[-0.75, 1.96, -d / 2 - 0.5], [0.75, 1.96, -d / 2 - 0.5]], 0.007, STEEL, 1, 6)
  for (let i = 0; i < 6; i++) k.pic('newspaper', new THREE.PlaneGeometry(0.22, 0.3).rotateY(Math.PI), { color: 0xe4dfd1, rough: 0.9 }, at((i - 2.5) * 0.25, 1.8, -d / 2 - 0.5, 0.04 * (i % 3)))
  // Fridges on either side
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.36), c = s < 0 ? enamel(0x2a6fc0, 0.35) : enamel(0xb8231f, 0.35)
    k.box(0.64, 1.86, 0.62, 0.02, c, x, 0.98, -0.1).box(0.58, 1.44, 0.03, 0.006, { color: 0x14181a, rough: 0.2 }, x, 1.0, -0.42).box(0.03, 0.5, 0.03, 0.006, STEEL, x - s * 0.22, 1.05, -0.455)
    k.card('vending', 0.52, 1.36, front(x, 1.0, -0.4365), { rough: 0.2, glow: 1.35 }, [s < 0 ? 0.02 : 0.5, 0.02, 0.4, 0.94]).card('gr-water', 0.56, 0.155, front(x, 1.81, -0.4115), { ...c, glow: 0.3 })
    k.card('gr-ice', 0.5, 0.64, at(x + s * 0.321, 1.1, -0.1, 0, (s * Math.PI) / 2), c)
  }
  // Roof slab with canvas on every side and the name
  k.box(w + 1.5, 0.07, d + 1.1, 0.015, f, 0, H + 0.03, -0.1)
  const cloth: Finish = { color: 0x2a63ad, rough: 0.9 }
  for (const [x, z, l, ry] of [[0, -d / 2 - 0.65, w + 1.5, 0], [0, d / 2 + 0.45, w + 1.5, Math.PI], [-w / 2 - 0.75, -0.1, d + 1.1, Math.PI / 2], [w / 2 + 0.75, -0.1, d + 1.1, -Math.PI / 2]] as const) {
    const m = at(x, H + 0.03, z, 0, ry), n = k.far ? 1 : k.mid ? 12 : Math.round(l * 18), g = new THREE.PlaneGeometry(l, 0.42, n, 2), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / 0.42; p.setZ(i, t * 0.17 + Math.sin(p.getX(i) * 21) * 0.012 * t); p.setY(i, p.getY(i) - 0.19 + (t > 0.9 ? Math.abs(Math.sin(p.getX(i) * 9)) * -0.03 : 0)) }
    g.computeVertexNormals(); const u = g.clone().scale(1, 1, 1); const q = u.index!; for (let i = 0; i < q.count; i += 3) { const a = q.getX(i); q.setX(i, q.getX(i + 1)); q.setX(i + 1, a) } u.computeVertexNormals()
    k.add(g, cloth, m.clone().multiply(at(0, 0, 0, 0, Math.PI))).add(u, cloth, m.clone().multiply(at(0, 0, 0.002, 0, Math.PI)))
  }
  k.box(1.7, 0.28, 0.05, 0.01, f, 0, H + 0.22, -d / 2 - 0.5).card('gr-kiosk', 1.66, 0.26, front(0, H + 0.22, -d / 2 - 0.5265), { ...f, glow: 0.4 })
  if (k.fine) k.card('stickers', 0.4, 0.28, at(0.3, 1.2, d / 2 + 0.0015), f).card('poster-2', 0.5, 0.75, at(-0.35, 1.3, d / 2 + 0.0015), f).grit(3, 2.2)
} }
/** Whitewashed oil tins and clay pots with basil, geraniums and a small olive */
const potsOlive: Recipe = { shapes: 2, make(k, _l, shape) {
  const clay: Finish = { color: 0xb5663c, rough: 0.85 }, lime: Finish = { color: 0xeeeae0, rough: 0.85, surf: 'plaster-worn' }, tin = [0x2a5fa5, 0xd9b52a, 0xb3281f]
  const leaf = (x: number, y: number, z: number, r: number, h: number, n: number, colors: number[], size: number) => {
    const t = k.mid ? 0.22 : 1
    if (k.far) { k.ball(1, { color: colors[0], rough: 0.9 }, x, y, z, r, h, r, 8); return }
    k.ball(1, { color: 0x24361a, rough: 0.95 }, x, y, z, r * 0.62, h * 0.62, r * 0.62, 12)
    leaves(k, Math.round(n * t), size * (k.mid ? 1.7 : 1), colors, () => { const u = k.rnd() * 2 - 0.85, a = k.rnd() * 6.283, q = Math.sqrt(Math.max(0, 1 - u * u)), v = 0.62 + k.rnd() * 0.42, m = V(Math.cos(a) * q, u, Math.sin(a) * q); return { p: V(x + m.x * r * v, y + m.y * h * v, z + m.z * r * v), n: m } })
  }
  const pot = (x: number, z: number, r: number, h: number, f: Finish) => { k.turn([[0, 0], [r * 0.7, 0], [r * 0.95, h * 0.86], [r * 1.08, h * 0.87], [r * 1.1, h], [r * 0.98, h], [r * 0.95, h * 0.92], [0, h * 0.9]], f, { x, z, seg: 26 }).turn([[r * 0.95, h * 0.925], [0, h * 0.95]], { color: 0x3b2c20, rough: 0.95 }, { x, z, seg: 14 }) }
  const can = (x: number, z: number, i: number, white: boolean) => { k.box(0.24, 0.34, 0.24, 0.012, white ? lime : enamel(tin[i], 0.4), x, 0.17, z, 0, 0.1 * (i - 1)).box(0.22, 0.01, 0.22, 0, { color: 0x3b2c20, rough: 0.95 }, x, 0.343, z); if (!white && k.fine) for (const y of [0.06, 0.28]) k.box(0.244, 0.012, 0.244, 0.003, BRASS, x, y, z, 0, 0.1 * (i - 1)) }
  // Olive in the big pot, in its second shape bougainvillea
  pot(0.35, 0.05, 0.25, 0.42, shape ? lime : clay); k.sweep([V(0.35, 0.38, 0.05), V(0.38, 0.62, 0.03), V(0.33, 0.85, 0.06), V(0.36, 1.05, 0.05)], (t) => 0.03 - t * 0.014, { surf: 'bark', color: 0x7a6f60, rough: 0.95 }, 9)
  leaf(0.35, 1.2, 0.05, 0.34, 0.36, 900, shape ? [0xc2307a, 0xd6418c, 0x47702f] : [0x72805a, 0x8c9a72, 0x5f6f4a], shape ? 0.024 : 0.021)
  can(-0.05, -0.08, shape ? 2 : 0, false); leaf(-0.05, 0.5, -0.08, 0.17, 0.16, 520, [0x4f8a35, 0x3f7a2c, 0x62a046], 0.017)
  can(-0.33, 0.06, 1, !shape); leaf(-0.33, 0.49, 0.06, 0.17, 0.14, 340, [0x55803a, 0x476f33], 0.026)
  if (!k.far) for (let i = 0; i < 9; i++) { const a = k.rnd() * 6.3, x = -0.33 + Math.cos(a) * 0.12, z = 0.06 + Math.sin(a) * 0.12, y = 0.62 + k.rnd() * 0.08; k.tube([[x, y - 0.1, z], [x, y, z]], 0.002, { color: 0x5c7a3c }, 1, 4); for (let j = 0; j < (k.mid ? 3 : 9); j++) k.ball(k.mid ? 0.02 : 0.011, { color: i % 2 ? 0xd0242c : 0xe86a8a, rough: 0.6 }, x + (k.rnd() - 0.5) * 0.045, y + k.rnd() * 0.02, z + (k.rnd() - 0.5) * 0.045, 1, 0.7, 1, 6) }
  pot(-0.6, -0.04, 0.13, 0.22, clay); leaf(-0.6, 0.34, -0.04, 0.13, 0.15, 300, [0x6f9a4a, 0x86ad5c], 0.015)
  k.grit(1.7, 0.9)
} }
/** Roadside chapel the size of a letter box, with a lamp and an icon behind glass */
const proskynitari: Recipe = { make(k) {
  const lime: Finish = { surf: 'plaster-worn', color: 0xf2efe6, rough: 0.85 }, blue = enamel(0x2a62a8, 0.5), q = Math.SQRT2, e = Math.PI / 4
  k.turn([[0, 0], [0.26 * q, 0], [0.26 * q, 0.14], [0.2 * q, 0.17], [0.19 * q, 0.95], [0.25 * q, 0.99], [0.27 * q, 1.02], [0.27 * q, 1.06], [0, 1.06]], lime, { seg: 4, spin: e })
  k.box(0.46, 0.46, 0.03, 0.004, lime, 0, 1.29, 0.21); for (const s of [-1, 1]) { k.box(0.03, 0.46, 0.44, 0.004, lime, s * 0.215, 1.29, 0); k.box(0.06, 0.46, 0.03, 0.004, lime, s * 0.2, 1.29, -0.21) }
  k.box(0.46, 0.07, 0.03, 0.004, lime, 0, 1.485, -0.21).pane(0.34, 0.38, at(0, 1.26, -0.205), 0xe6f0ea, 0.1).box(0.36, 0.02, 0.018, 0.003, blue, 0, 1.45, -0.217).box(0.36, 0.02, 0.018, 0.003, blue, 0, 1.075, -0.217); for (const x of [-0.17, 0, 0.17]) k.box(0.016, 0.38, 0.016, 0.003, blue, x, 1.26, -0.217)
  k.box(0.17, 0.22, 0.012, 0.003, BRASS, -0.05, 1.27, 0.16).box(0.13, 0.18, 0.008, 0.002, { color: 0x6b2a1c, rough: 0.4 }, -0.05, 1.27, 0.152).ball(0.03, { color: 0xc99f6a, rough: 0.5 }, -0.05, 1.3, 0.15, 0.8, 1, 0.2, 12).ball(0.045, { color: 0xd8a63a, rough: 0.3, metal: 0.8 }, -0.05, 1.305, 0.153, 1, 1, 0.08, 16).ball(0.05, { color: 0x2a3f6b, rough: 0.6 }, -0.05, 1.23, 0.151, 0.9, 0.8, 0.12, 12)
  k.turn([[0, 0], [0.02, 0], [0.028, 0.03], [0.026, 0.05], [0, 0.045]], { color: 0xa81c1c, rough: 0.1, glow: 1.6 }, { m: at(0.09, 1.06, 0.02), seg: 16 }).turn([[0, 0], [0.03, 0], [0.03, 0.1], [0.012, 0.13], [0.012, 0.15], [0, 0.15]], { color: 0xc9b84a, rough: 0.08 }, { m: at(0.11, 1.06, 0.12), seg: 16 })
  // Cross vault roof with a tiled dome and cross
  k.box(0.54, 0.05, 0.54, 0.01, lime, 0, 1.535, 0).turn([[0.2, 1.56], [0.2, 1.62], [0.22, 1.63], [0.215, 1.65], [0.19, 1.73], [0.12, 1.81], [0.04, 1.845], [0, 1.85]], blue, { seg: 30 }).box(0.018, 0.17, 0.014, 0.003, WHITE, 0, 1.93, 0).box(0.09, 0.018, 0.014, 0.003, WHITE, 0, 1.95, 0)
  k.grit(1, 1)
} }
export const WEST_B = { 'bollard-cannon': cannon, 'bin-grit': grit, 'bin-litter': litter, 'container-glass': glass, 'bin-post': binPost, 'postbox-it': postIt, 'fountain-nasone': nasone, 'bench-tiled': benchTiled, 'postbox-es': postEs, 'booth-lottery': lottery, 'kiosk-periptero': periptero, 'pots-olive': potsOlive, 'shrine-gr': proskynitari } as const
void [GREY_WOOD, TEAK, bend]; export type { P3, StreetKit }
