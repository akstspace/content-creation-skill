import * as THREE from 'three'
import type { Finish } from '../kit'
import { ALU, BLACK, GALV, HOLE, STEEL, WHITE, enamel, granite, plastic, type Recipe } from './finishes'
import { at, front, type P3 } from './kit'

/** Cast iron parking post with three crosses, a collar and a rounded head. */
const amsterdam: Recipe = { make(k) {
  const f = enamel(0x6a2a24, 0.4)
  k.turn([[0, 0], [0.105, 0], [0.105, 0.05], [0.098, 0.065], [0.093, 0.075], [0.082, 0.84], [0.088, 0.848], [0.094, 0.862], [0.088, 0.876], [0.08, 0.884], [0.078, 0.97], [0.084, 0.978], [0.088, 0.99], [0.084, 1.002], [0.076, 1.01], [0.068, 1.05], [0.05, 1.085], [0.025, 1.1], [0, 1.104]], f, { seg: 34 })
  if (k.far) return
  for (const back of [0, Math.PI]) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const y = 0.76 - i * 0.082, r = 0.093 - (y - 0.075) * 0.0144; k.add(new THREE.BoxGeometry(0.062, 0.0135, 0.012).rotateZ(s * 0.785).translate(0, y, -r), { ...f, color: 0x8b4238 }, at(0, 0, 0, 0, back)) }
  k.wrap('stickers', 0.0885, 0.42, 0.53, 0.9, 2.1, f).collar(0.105).grit(0.55)
} }
/** Brushed stainless post with a reflective band. */
const steel: Recipe = { make(k) {
  k.turn([[0, 0], [0.105, 0], [0.105, 0.008], [0.062, 0.016], [0.0605, 0.02]], STEEL, { seg: 34 })
  k.turn([[0.057, 0.015], [0.057, 0.95], [0.055, 0.962], [0.044, 0.972], [0, 0.976]], { ...STEEL, color: 0xb8bcbe, rough: 0.34 }, { seg: 34 })
  k.turn([[0.0575, 0.78], [0.0582, 0.782], [0.0582, 0.848], [0.0575, 0.85]], { color: 0xf4f4ef, rough: 0.35 }, { seg: 34 }).turn([[0.0572, 0.9], [0.0545, 0.903], [0.0545, 0.911], [0.0572, 0.914]], HOLE, { seg: 34 })
  if (!k.far) for (let i = 0; i < 4; i++) k.bolt([Math.sin(i * 1.571 + 0.785) * 0.083, 0.01, Math.cos(i * 1.571 + 0.785) * 0.083], [0, 1, 0], 0.008)
  k.wrap('scribble', 0.0573, 0.44, 0.62, -0.9, 0.9, STEEL).grit(0.5)
} }
/** Turned granite post */
const stone: Recipe = { make(k) {
  const g = granite(0xaea89e, 0.68)
  k.box(0.3, 0.09, 0.3, 0.012, g, 0, 0.045, 0).turn([[0.13, 0.085], [0.135, 0.1], [0.128, 0.62], [0.118, 0.635], [0.112, 0.655], [0.118, 0.675], [0.134, 0.69], [0.14, 0.72], [0.136, 0.76], [0.115, 0.8], [0.08, 0.828], [0.04, 0.84], [0, 0.843]], g, { seg: 34 })
  k.wrap('rust', 0.1305, 0.3, 0.6, 0.5, 1.7, g).grit(0.65)
} }

/** Four stainless hoops on a flat rail, bicycles standing across it. */
const rack: Recipe = { make(k) {
  const f = { ...STEEL, color: 0xb9bdbf, rough: 0.33 }
  for (const z of [-0.36, 0.36]) k.box(3.1, 0.012, 0.08, 0.004, GALV, 0, 0.008, z)
  for (let i = 0; i < 4; i++) {
    const x = -1.35 + i * 0.9
    k.pipe([[x, 0.01, -0.36], [x, 0.78, -0.36], [x, 0.78, 0.36], [x, 0.01, 0.36]], 0.0242, f, 0.17, 16)
    for (const z of [-0.36, 0.36]) { k.turn([[0, 0.012], [0.06, 0.012], [0.06, 0.02], [0.03, 0.026], [0.025, 0.045]], f, { x, z, seg: 24 }); for (const q of [-0.09, 0.09]) k.bolt([x + q, 0.014, z], [0, 1, 0], 0.009) }
    if (i % 2) k.tube([[x, 0.42, -0.36], [x, 0.42, 0.36]], 0.012, f, 1, 10)
  }
  k.wrap('stickers', 0.0252, 0.46, 0.56, -1.4, 1.6, f, 0.45, -0.36)
  if (!k.fine) return
  for (const x of [-1.2, 0, 1.2]) for (const z of [-0.36, 0.36]) k.grit(1.2, 0.4, x, z)
  // What is left of a bicycle: the chain lock, and one front wheel nobody came back for
  k.sweep(Array.from({ length: 22 }, (_, i) => { const a = (i / 21) * 6.2832; return new THREE.Vector3(1.35 + Math.sin(a) * 0.05, 0.1 + Math.cos(a) * 0.07, 0.36 + Math.sin(a) * 0.05) }), 0.011, { color: 0x22405e, rough: 0.6 }, 8).box(0.05, 0.07, 0.028, 0.006, BLACK, 1.3, 0.05, 0.31)
} }

/** Roadside switch cabinet: two louvred doors on a concrete foot. The first is fairly clean, the second is a notice board. */
const cabinet: Recipe = { shapes: 2, local: ['gb', 'us', 'jp', 'in', 'th', 'br', 'mx'], make(k, land, shape) {
  const color = ({ gb: 0x24402f, us: 0xa9a48f, jp: 0xb9b3a0, in: 0x8f9896, th: 0x9aa39f, br: 0x9aa39f, mx: 0x9aa39f } as Record<string, number>)[land] ?? 0x8c9a8f
  const f = enamel(color, 0.5), w = land === 'gb' ? 1.05 : land === 'us' ? 0.95 : 1.24, h = land === 'us' ? 1.45 : land === 'gb' ? 1.05 : 1.2, d = land === 'us' ? 0.6 : 0.42
  k.box(w + 0.04, 0.12, d + 0.04, 0.012, { surf: 'concrete', color: 0xa09c93, rough: 0.92 }, 0, 0.06, 0).box(w, h, d, 0.012, f, 0, 0.12 + h / 2, 0)
  if (land === 'gb') k.box(w + 0.04, 0.05, d + 0.06, 0.02, f, 0, 0.14 + h, 0).turn([[0, 0], [0.024, 0], [0.024, 0.02], [0.034, 0.03], [0, 0.04]], f, { m: at(-w / 2 + 0.12, 0.165 + h, 0), seg: 12 })
  else k.box(w + 0.07, 0.03, d + 0.09, 0.012, f, 0, 0.135 + h, 0).box(w + 0.03, 0.03, d + 0.04, 0.01, f, 0, 0.16 + h, 0.006, 0.02)
  for (const s of [-1, 1]) {
    k.box(w / 2 - 0.022, h - 0.06, 0.022, 0.006, f, s * w * 0.25, 0.12 + h / 2, -d / 2 - 0.006)
    if (!k.fine) continue
    for (const y0 of [0.26, h - 0.15]) for (let i = 0; i < 7; i++) k.box(w * 0.3, 0.012, 0.018, 0.003, f, s * w * 0.25, y0 + i * 0.026, -d / 2 - 0.022, 0.55).box(w * 0.29, 0.007, 0.004, 0, HOLE, s * w * 0.25, y0 + i * 0.026 - 0.01, -d / 2 - 0.0165)
    for (const y of [0.32, 0.72, h - 0.08]) k.tube([[s * (w / 2 - 0.004), y - 0.04, -d / 2 - 0.012], [s * (w / 2 - 0.004), y + 0.04, -d / 2 - 0.012]], 0.009, f, 1, 10)
  }
  k.box(0.034, 0.16, 0.02, 0.006, BLACK, -0.05, 0.76, -d / 2 - 0.024).box(0.022, 0.1, 0.03, 0.006, STEEL, -0.05, 0.75, -d / 2 - 0.04)
  const y = -d / 2 - 0.0185
  k.card('danger', 0.13, 0.13, front(w * 0.24, 0.86, y), f).card('label', 0.13, 0.09, front(-w * 0.34, 0.93, y), WHITE).card('rust', 0.36, 0.3, at(-w / 2 - 0.0015, h - 0.07, 0, 0, -Math.PI / 2), f)
  if (k.fine) { k.box(0.0026, h - 0.06, 0.004, 0, HOLE, 0, 0.12 + h / 2, -d / 2 - 0.0172).grit(w + 0.4, d + 0.5); if (!shape) k.card('stickers', 0.24, 0.17, front(-w * 0.27, 0.62, y), f) }
  if (shape) k.card('stickers', 0.42, 0.29, front(-w * 0.26, 0.7, y), f).card('scribble', 0.44, 0.3, front(w * 0.26, 0.62, y), f).card('torn', 0.36, 0.26, at(w / 2 + 0.0015, 0.85, 0, 0, Math.PI / 2), f).card('poster-3', 0.34, 0.5, at(-0.25, 0.72, d / 2 + 0.0015), f).card('poster-1', 0.34, 0.5, at(0.14, 0.7, d / 2 + 0.0015, 0, 0, 0.03), f).card('notice', 0.17, 0.225, front(w * 0.1, 0.98, y - 0.0006, 0), WHITE)
} }

/** Yellow sheet-steel road barrier on castors, as Indian traffic police roll out. */
const barrier: Recipe = { make(k) {
  const f = enamel(0xefbf1a, 0.42), w = 1.5, x = w / 2
  k.pipe([[-x, 0.16, 0], [-x, 1.18, 0], [x, 1.18, 0], [x, 0.16, 0]], 0.021, f, 0.1, 14)
  for (const y of [0.3, 0.46, 1.0]) k.tube([[-x, y, 0], [x, y, 0]], 0.014, f, 1, 10)
  k.box(w - 0.07, 0.54, 0.012, 0.003, f, 0, 0.73, 0)
  for (const s of [-1, 1]) k.card('police', w - 0.08, 0.53, at(0, 0.73, s * 0.0075, 0, s < 0 ? Math.PI : 0), f)
  if (!k.far) for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box(w / 8 - 0.012, 0.07, 0.003, 0, { color: i % 2 ? 0xf2f0ea : 0xc4201a, rough: 0.3 }, (i - 3.5) * (w / 8), 1.09, s * 0.004)
  if (!k.far) k.box(w - 0.06, 0.085, 0.004, 0.001, f, 0, 1.09, 0)
  for (const s of [-1, 1]) {
    k.pipe([[s * x, 0.17, -0.27], [s * x, 0.28, -0.2], [s * x, 0.28, 0.2], [s * x, 0.17, 0.27]], 0.018, f, 0.05, 12)
    for (const z of [-0.27, 0.27]) {
      const m = at(s * x, 0.058, z, 0, 0, Math.PI / 2)
      k.turn([[0, -0.014], [0.055, -0.016], [0.058, -0.01], [0.058, 0.01], [0.055, 0.016], [0, 0.014]], plastic(0x1c1c1d, 0.7), { m, seg: 22 })
      for (const q of [-1, 1]) k.box(0.004, 0.1, 0.03, 0.001, GALV, s * x + q * 0.021, 0.095, z)
      k.box(0.046, 0.012, 0.046, 0.002, GALV, s * x, 0.15, z)
    }
  }
  k.card('rust', 0.3, 0.2, at(0.4, 0.38, 0.0148), f)
  if (k.fine) for (const s of [-1, 1]) k.grit(0.4, 0.8, s * x)
} }

/** Where overhead cables tie on to `pole-wires`; they run along x, the way the street goes. */
export const POLE_TIES: P3[] = [[-0.165, 9.18, 1.05], [-0.165, 9.18, 0.42], [-0.165, 9.18, -0.42], [-0.165, 9.18, -1.05], [-0.165, 8.18, 0.62], [-0.165, 8.18, -0.62], [0, 6.53, -0.17], [0, 6.22, -0.17]]
/**
 * Pole with crossarms, insulators, a pot transformer and the usual tangle. Tarred timber, but round concrete in Japan,
 * Mexico and Brazil, square concrete in Thailand and riveted steel in India; the last two carry a nest of loose cable.
 */
const wires: Recipe = { swap: 45, cull: 320, local: ['jp', 'th', 'in', 'br', 'mx'], make(all, land) {
  const k = all.sub(), nest = land === 'th' || land === 'in', square = land === 'th', timber = !land
  const wood: Finish = timber ? { surf: 'bark', color: 0x5f5143, rough: 0.9 } : land === 'in' ? enamel(0x8a8f8e, 0.6) : { surf: 'concrete', color: land === 'jp' ? 0xa5a49e : 0x9b978d, rough: 0.92 }, arm: Finish = timber ? { surf: 'wood', color: 0x7c6c5a, rough: 0.85 } : GALV, cap = { color: land === 'jp' ? 0xd9d8d0 : 0x7e7a72, rough: 0.35 }, wire = { color: 0x17181a, rough: 0.65 }
  if (square) k.turn([[0.2, 0], [0.13, 9.5], [0, 9.52]], wood, { seg: 4, spin: Math.PI / 4 }); else k.turn([[0.165, 0], [0.16, 0.6], [0.105, 9.5], [0.09, 9.55], [0, 9.6]], wood, { seg: 26 })
  if (land === 'jp') { // striped guard against bumpers, plates with numbers
    const n = k.far ? 1 : 9; for (let i = 0; i < n; i++) k.turn([[0.1655, 0.55 + i * 0.14], [0.1655, 0.55 + (k.far ? 1.26 : (i + 1) * 0.14)]], { color: i % 2 ? 0x1b1c1d : 0xe8b51c, rough: 0.55 }, { seg: 26 })
    k.wrap('jp-hours', 0.1595, 2.0, 2.07, -0.6, 0.6, WHITE).wrap('jp-name', 0.158, 2.2, 2.75, -0.45, 0.45, WHITE)
  }
  if (nest && !k.far) { // decades of telephone and television cable, never taken down
    const r = () => k.rnd(), dark = [0x17181a, 0x222326, 0x2b2a28, 0x101112]
    // Loose near the pole, gathered again where they join the two bundles that run along the street (POLE_TIES).
    for (let i = 0; i < (k.mid ? 9 : 30); i++) { const y = 5.3 + r() * 1.2, s = 0.13 + r() * 0.12, q = r() < 0.5 ? 1 : -1, end = (e: number): P3 => [0.17 + (r() - 0.5) * 0.05, (i % 2 ? 6.5 : 6.19) + (r() - 0.5) * 0.05, e * (1.15 + r() * 0.75)]; k.tube([end(-1), [q * s * 0.9 + 0.04, y + 0.1 + r() * 0.2, -0.62], [q * s, y - 0.05 - r() * 0.22, -0.3], [q * (s + 0.05), y - r() * 0.12, 0.25], [q * s * 0.9 + 0.04, y + 0.1 + r() * 0.2, 0.62], end(1)], 0.006 + r() * 0.009, { color: dark[i % 4], rough: 0.7 }, 18, k.mid ? 3 : 5) }
    for (let i = 0; i < (k.mid ? 2 : 5); i++) { const y = 5.3 + i * 0.26, R = 0.17 + r() * 0.13, z = (r() - 0.5) * 0.8, x = i % 2 ? 0.26 : -0.25; k.sweep(Array.from({ length: k.mid ? 14 : 44 }, (_, j) => { const a = (j / (k.mid ? 13 : 43)) * 6.2832 * (k.mid ? 1 : 3); return new THREE.Vector3(x + Math.sin(a * 0.37) * 0.035, y + Math.cos(a) * R * (1 + Math.sin(a * 0.3) * 0.12), z + Math.sin(a) * R) }), 0.011, { color: dark[i % 4], rough: 0.7 }, 5) }
    for (const [x, y, z, c] of [[0.24, 5.0, 0.1, 0xc9c8c0], [-0.24, 5.15, -0.16, 0x9aa09d], [0.23, 4.62, -0.12, 0xb9b6aa]] as const) k.box(0.14, 0.28, 0.22, 0.008, enamel(c, 0.5), x, y, z).tube([[x, y - 0.14, z], [x * 0.9, y - 0.5, z * 0.6], [x * 0.7, y - 1.1, 0.02]], 0.007, wire, 10, 5)
  }
  const insulator = (x: number, y: number, z = 0) => k.turn([[0, 0], [0.012, 0], [0.012, 0.05], [0.036, 0.055], [0.038, 0.07], [0.026, 0.078], [0.042, 0.086], [0.044, 0.1], [0.024, 0.11], [0.028, 0.124], [0.022, 0.136], [0, 0.138]], cap, { seg: 18, m: at(x, y, z) })
  for (const [y, w, xs] of [[9.0, 2.4, [-1.05, -0.42, 0.42, 1.05]], [8.0, 1.5, [-0.62, 0.62]]] as [number, number, number[]][]) {
    k.box(w, 0.115, 0.09, 0.008, arm, 0, y, -0.165)
    for (const s of [-1, 1]) k.strap([[s * w * 0.3, y - 0.02, -0.215], [s * 0.02, y - 0.5, -0.135]], 0.03, 0.006, GALV, [1, 1.6, 0])
    k.bolt([0, y, -0.21], [0, 0, -1], 0.014).bolt([0, y - 0.48, -0.14], [0, 0, -1], 0.012)
    for (const x of xs) insulator(x, y + 0.055, -0.165)
  }
  // Transformer can on brackets, with bushings, lid clamps and a dirty streak
  const t = enamel(0x9aa09d, 0.48), tx = 0.42, tz = 0.02
  k.turn([[0, 6.98], [0.2, 6.98], [0.225, 7.0], [0.225, 7.02], [0.215, 7.03], [0.215, 7.72], [0.232, 7.73], [0.232, 7.76], [0.215, 7.79], [0.1, 7.83], [0, 7.835]], t, { x: tx, z: tz, seg: 34 })
  for (const y of [7.12, 7.6]) k.box(0.12, 0.08, 0.1, 0.006, GALV, 0.17, y, tz)
  if (!k.far) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; k.box(0.012, 0.44, 0.05, 0.004, t, tx + Math.sin(a) * 0.235, 7.36, tz + Math.cos(a) * 0.235, 0, a + Math.PI / 2) }
  for (const [x, z] of [[tx - 0.07, tz - 0.06], [tx + 0.07, tz + 0.06]]) k.turn([[0, 0], [0.03, 0], [0.03, 0.03], [0.045, 0.036], [0.03, 0.05], [0.045, 0.066], [0.03, 0.08], [0.042, 0.096], [0.026, 0.112], [0.012, 0.13], [0.012, 0.16], [0, 0.162]], { color: 0x6b3a26, rough: 0.25 }, { m: at(x, 7.8, z), seg: 16 })
  k.wrap('danger', 0.217, 7.3, 7.46, -0.5, 0.25, t, tx, tz).wrap('rust', 0.2165, 7.05, 7.3, 0.4, 1.6, t, tx, tz).wrap('number', 0.217, 7.12, 7.2, -0.35, 0.1, WHITE, tx, tz)
  // Fuse cut-out and drops to the can
  k.box(0.05, 0.3, 0.05, 0.01, cap, 0.52, 8.62, -0.2, 0.3)
  const drop = (p: P3[], r = 0.007) => k.tube(p, r, wire, 20, 6)
  drop([[0.42, 9.17, -0.165], [0.5, 9.0, -0.24], [0.52, 8.77, -0.24]]); drop([[0.52, 8.47, -0.16], [0.56, 8.2, -0.08], [0.5, 7.98, -0.05], [tx + 0.07, 7.96, tz + 0.06]]); drop([[tx - 0.07, 7.96, tz - 0.06], [0.24, 8.05, -0.1], [0.14, 7.8, -0.12], [0.13, 7.2, -0.12]])
  // Telephone and cable bundle, splice cases, spare loop
  if (land === 'jp') { const q = k.sub(); q.turn([[0, 6.9], [0.19, 6.9], [0.21, 6.93], [0.21, 7.5], [0.225, 7.51], [0.225, 7.54], [0, 7.6]], t, { x: -0.4, z: 0.02, seg: 26 }).box(0.12, 0.08, 0.1, 0.006, GALV, -0.17, 7.05, 0.02); k.include(q) }
  if (!k.far) {
    for (const [y, r] of [[6.55, 0.02], [6.25, 0.015]] as const) { k.box(0.09, 0.05, 0.06, 0.006, GALV, 0.16, y, 0); drop([[0.17, y, -0.6], [0.18, y - 0.03, -0.2], [0.17, y - 0.035, 0.1], [0.17, y, 0.6]], r) }
    k.add(new THREE.CapsuleGeometry(0.06, 0.42, 5, 14).rotateX(Math.PI / 2), wire, at(0.2, 6.22, 0.42))
    drop(Array.from({ length: 14 }, (_, i) => { const a = (i / 13) * 6.6; return [0.16 + (i % 3) * 0.008, 5.75 + Math.cos(a) * 0.24, Math.sin(a) * 0.24] as P3 }), 0.009)
    for (const x of [-1.05, -0.42, 0.42, 1.05]) drop([[x, 9.17, -0.55], [x, 9.18, -0.165], [x, 9.17, 0.3]], 0.006)
    // Conduit and earth wire down the pole, steps, number plate, staples and torn notices
    k.tube([[0, 0.02, 0.19], [0, 3.1, 0.175]], 0.028, GALV, 1, 12); drop([[0, 3.1, 0.175], [0.02, 4.4, 0.165], [0.1, 5.4, 0.13], [0.16, 6.2, 0.05]], 0.014)
    for (const y of [0.5, 1.6, 2.7]) k.sector(0.15, 0.158, 2.7, 3.6, y, y + 0.03, GALV, 0.001)
    for (let i = 0; i < 9; i++) { const y = 2.4 + i * 0.42, s = i % 2 ? 1 : -1, r = 0.157 - (y / 9.5) * 0.055; k.pipe([[s * (r - 0.03), y, 0], [s * (r + 0.13), y, 0], [s * (r + 0.13), y + 0.035, 0]], 0.0085, GALV, 0.012, 8) }
    k.sector(0.15, 0.157, -0.3, 0.3, 1.72, 1.86, ALU, 0.001).wrap('number', 0.1575, 1.735, 1.845, -0.27, 0.27, ALU)
  }
  if (square) k.card('torn', 0.25, 0.36, front(0, 1.3, -0.1345), wood).card('stickers', 0.24, 0.17, at(0.1345, 1.55, 0, 0, Math.PI / 2), wood).card('notice', 0.21, 0.28, at(-0.1345, 1.45, 0, 0, -Math.PI / 2), wood)
  else if (land !== 'jp') k.wrap('torn', 0.1585, 1.05, 1.42, -0.9, 0.9, wood).wrap('stickers', 0.1575, 1.46, 1.64, 0.7, 1.8, wood).wrap('notice', 0.158, 1.22, 1.5, 1.9, 2.7, wood)
  k.grit(0.95)
 
  // Built with its crossarms along x, then turned so that they reach over the street.
  all.include(k, at(0, 0, 0, 0, Math.PI / 2))
} }

export const THING_RECIPES = { 'bollard-amsterdam': amsterdam, 'bollard-steel': steel, 'bollard-stone': stone, 'rack-bike': rack, 'cabinet': cabinet, 'barrier-police': barrier, 'pole-wires': wires }
