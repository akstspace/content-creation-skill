import * as THREE from 'three'
import type { LampId } from '../ids'
import type { Finish } from '../kit'
import { ALU, ANTHRACITE, GALV, IRON, IRON_GREEN, STEEL, enamel, type Recipe } from './finishes'
import { at, front, type P3, type StreetKit } from './kit'

/** One source of light. `power` 1 is an old lantern, an LED road light has about 2.5. */
export interface LampLight { x: number; y: number; z: number; color: number; power: number }
const WARM = 0xffc27a, LED = 0xffdcae, SODIUM = 0xffa95a
const bulb: Finish = { color: 0xffd9a0, rough: 0.3, glow: 1 }

/**
 * Glazed lantern standing on y, `sides` panes, half as wide (flat to centre) `lo` below and `hi` above.
 * The mantle inside is lit; the panes catch a little of it.
 */
function lantern(k: StreetKit, x: number, y: number, z: number, f: Finish, { sides = 4, lo = 0.105, hi = 0.17, h = 0.4 } = {}) {
  const c = 1 / Math.cos(Math.PI / sides), spin = Math.PI / sides, L = new THREE.Matrix4().makeTranslation(x, y, z)
  const ring = (r: number, y0: number, t: number, w: number) => k.turn([[(r - w) * c, y0], [r * c, y0], [r * c, y0 + t], [(r - w) * c, y0 + t], [(r - w) * c, y0]], f, { seg: sides, spin, m: L })
  if (k.far) {
    k.turn([[0.03, 0], [lo * c, 0.09]], f, { seg: 4, spin, m: L }).turn([[lo * c, 0.09], [hi * c, 0.12 + h]], { color: 0xa3a6a0, rough: 0.3, glow: 0.45 }, { seg: sides, spin, m: L }).turn([[(hi + 0.022) * c, 0.12 + h], [hi * 0.45 * c, 0.29 + h], [0, 0.46 + h]], f, { seg: sides, spin, m: L })
    return
  }
  k.turn([[0, 0], [0.035, 0], [0.05, 0.02], [0.04, 0.045], [0.03, 0.06], [lo * 0.9 * c, 0.085], [0, 0.085]], f, { m: L, seg: 20 })
  ring(lo + 0.006, 0.08, 0.026, 0.024); ring(hi + 0.01, 0.1 + h, 0.03, 0.028)
  for (let i = 0; i < sides; i++) {
    const a = spin + (i / sides) * Math.PI * 2, s = Math.sin(a), q = Math.cos(a)
    k.strap([[x + s * lo * c, y + 0.09, z + q * lo * c], [x + s * hi * c, y + 0.12 + h, z + q * hi * c]], 0.017, 0.017, f, [q, 0, -s])
    // Cast crockets on the eaves
    if (k.fine) k.ball(0.013, f, x + s * (hi + 0.012) * c, y + 0.147 + h, z + q * (hi + 0.012) * c, 1, 1.5, 1, 8)
  }
  // Roof: a swept lid, a vented crown and a finial.
  const t = 0.13 + h
  k.turn([[hi * 0.6 * c, t - 0.004], [(hi + 0.022) * c, t - 0.002], [(hi + 0.022) * c, t + 0.012], [hi * 0.78 * c, t + 0.055], [hi * 0.55 * c, t + 0.115], [hi * 0.46 * c, t + 0.15], [0, t + 0.15]], f, { seg: sides, spin, m: L })
  k.turn([[hi * 0.36, t + 0.145], [hi * 0.36, t + 0.185], [hi * 0.52, t + 0.19], [hi * 0.5, t + 0.205], [hi * 0.2, t + 0.245], [0.016, t + 0.262], [0.012, t + 0.28], [0.024, t + 0.295], [0.022, t + 0.312], [0.008, t + 0.33], [0.005, t + 0.37], [0, t + 0.375]], f, { m: L, seg: 18 })
  if (k.fine) for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; k.box(0.012, 0.024, 0.006, 0, { color: 0x050505, rough: 0.9 }, x + Math.sin(a) * hi * 0.362, y + t + 0.168, z + Math.cos(a) * hi * 0.362, 0, a) }
  k.turn([[0, 0.09], [0.03, 0.09], [0.026, 0.13], [0.012, 0.135], [0.012, 0.18]], { color: 0xd8d2c2, rough: 0.35 }, { m: L, seg: 14 })
  k.turn([[0.012, 0.18], [0.034, 0.2], [0.041, 0.26], [0.036, 0.33], [0.016, 0.37], [0, 0.375]], bulb, { m: L, seg: 14 })
  k.clear(new THREE.CylinderGeometry(hi * c, lo * c, h, sides, 1, true, spin).translate(x, y + 0.106 + h / 2, z).toNonIndexed(), 0xf4ead2, 0.2, undefined, 0.3)
}

/** Turned iron column: the flutes run from y0 to y1. */
const shaft = (k: StreetKit, f: Finish, r0: number, r1: number, y0: number, y1: number, flutes: number) => k.turn([[r0, y0], [r0 - 0.001, y0 + 0.02], [r0 - 0.002, y0 + 0.05], [r1 + 0.002, y1 - 0.05], [r1 + 0.001, y1 - 0.02], [r1, y1]], f, { flutes, depth: r0 * 0.16, from: y0 + 0.03, to: y1 - 0.03, seg: 28 })
const torus = (r: number, y: number, t = 0.012): [number, number][] => [[r, y - t], [r + t * 0.8, y - t * 0.7], [r + t * 1.15, y], [r + t * 0.8, y + t * 0.7], [r, y + t]]

/** Little cast door with frame, hinges and lock on the -z side. */
function door(k: StreetKit, f: Finish, z: number, y: number, w: number, h: number) {
  if (k.far) return
  if (k.mid) { k.box(w, h, 0.02, 0, f, 0, y, z - 0.002); return }
  k.box(w + 0.02, h + 0.02, 0.012, 0.004, f, 0, y, z).box(w, h, 0.02, 0.005, f, 0, y, z - 0.002).box(w * 0.7, h * 0.76, 0.024, 0.003, f, 0, y, z - 0.003)
  k.bolt([w * 0.4, y, z - 0.012], [0, 0, -1], 0.007).bolt([0, y + h * 0.44, z - 0.012], [0, 0, -1], 0.005, f).bolt([0, y - h * 0.44, z - 0.012], [0, 0, -1], 0.005, f)
  for (const s of [-1, 1]) k.tube([[-w * 0.52, y + s * h * 0.3 - 0.02, z - 0.01], [-w * 0.52, y + s * h * 0.3 + 0.02, z - 0.01]], 0.006, f, 1, 8)
}
/** Row of small cast knobs or leaves round a column. */
const beads = (k: StreetKit, f: Finish, r: number, y: number, n: number, s: number, tall = 1, tip = 0) => { if (k.fine) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; k.ball(s, f, Math.sin(a) * r, y, Math.cos(a) * r, 1, tall, 1, 8); if (tip) k.ball(s * 0.6, f, Math.sin(a) * (r + tip), y + s * tall * 0.9, Math.cos(a) * (r + tip), 1, 1, 1, 6) } }

const classic: Recipe = { make(k) {
  const f = IRON, e = Math.PI / 8
  if (k.far) {
    k.turn([[0.21, 0], [0.17, 0.16], [0.165, 0.74], [0.09, 1.0], [0.068, 1.12], [0.052, 2.86], [0.08, 3.02], [0.036, 3.14], [0.03, 3.34]], f, { seg: 8 }).tube([[-0.31, 3.16, 0], [0.31, 3.16, 0]], 0.0125, f)
    return lantern(k, 0, 3.32, 0, f)
  }
  k.turn([[0, 0], [0.215, 0], [0.215, 0.1], [0.2, 0.115], [0.2, 0.135], [0.17, 0.165], [0.165, 0.72], [0.185, 0.75], [0.185, 0.775], [0.15, 0.81]], f, { seg: 8, spin: e })
  door(k, f, -0.156, 0.44, 0.085, 0.36)
  if (!k.far) for (const s of [1, 2, 3, 5, 6, 7]) { const a = Math.PI + s * e * 2; k.box(0.09, 0.38, 0.012, 0.005, f, Math.sin(a) * 0.1555, 0.44, Math.cos(a) * 0.1555, 0, a) }
  k.turn([[0.15, 0.8], [0.145, 0.83], [0.12, 0.86], [0.1, 0.92], [0.092, 1.0], ...torus(0.09, 1.03, 0.016), [0.08, 1.06], [0.074, 1.1]], f)
  beads(k, f, 0.112, 0.87, 12, 0.016, 2.2)
  shaft(k, f, 0.07, 0.052, 1.09, 2.86, 14)
  k.turn([[0.052, 2.85], ...torus(0.054, 2.88), [0.056, 2.91], [0.066, 2.96], [0.082, 3.02], ...torus(0.07, 3.04, 0.014), [0.05, 3.07], [0.042, 3.12], [0.038, 3.24], ...torus(0.038, 3.26), [0.03, 3.29], [0.028, 3.33]], f)
  beads(k, f, 0.069, 2.98, 10, 0.014, 2)
  // Bar for the lamplighter's ladder
  k.tube([[-0.31, 3.16, 0], [0.31, 3.16, 0]], 0.0125, f, 1, 12)
  for (const s of [-1, 1]) k.ball(0.024, f, s * 0.32, 3.16, 0, 1, 1, 1, 14).turn(torus(0.013, 0, 0.007), f, { m: at(s * 0.055, 3.16, 0, 0, 0, Math.PI / 2), seg: 14 })
  if (!k.far) for (const s of [-1, 1]) k.strap([[s * 0.05, 3.32, 0], [s * 0.1, 3.27, 0], [s * 0.13, 3.33, 0], [s * 0.115, 3.4, 0], [s * 0.1, 3.43, 0]], 0.014, 0.009, f, [0, 0, 1], 16)
  lantern(k, 0, 3.32, 0, f)
  k.card('number', 0.075, 0.05, front(0, 1.72, -0.071), { color: 0xf2f0e8 }).wrap('stickers', 0.0735, 1.28, 1.42, 0.6, 2.2, f).wrap('torn', 0.0725, 1.44, 1.68, -2.4, -1.1, f).grit(0.9)
} }

const paris: Recipe = { make(k) {
  const f = enamel(0x24352c, 0.36), e = Math.PI / 8
  if (k.far) { // one outline for the whole post
    k.turn([[0.26, 0], [0.24, 0.15], [0.2, 0.25], [0.15, 0.42], [0.175, 0.74], [0.09, 1.06], [0.062, 2.4], [0.1, 2.62], [0.04, 3.36]], f)
    for (const s of [-1, 1]) { k.sweep([[0.05, 2.6], [0.38, 2.52], [0.51, 2.75], [0.52, 2.98]].map(([x, y]) => new THREE.Vector3(s * x, y, 0)), 0.024, f); lantern(k, s * 0.52, 2.96, 0, f, { lo: 0.09, hi: 0.13, h: 0.34 }) }
    lantern(k, 0, 3.34, 0, f, { lo: 0.095, hi: 0.14, h: 0.38 })
    return
  }
  k.turn([[0, 0], [0.27, 0], [0.27, 0.07], [0.25, 0.09], [0.25, 0.15], [0.21, 0.19]], f, { seg: 8, spin: e })
  k.turn([[0.21, 0.18], [0.225, 0.2], [0.23, 0.23], [0.2, 0.26], [0.165, 0.3], [0.15, 0.42], [0.155, 0.56], [0.175, 0.68], [0.18, 0.74], ...torus(0.165, 0.77, 0.018), [0.15, 0.8], [0.125, 0.86], [0.11, 0.98], ...torus(0.105, 1.02, 0.016), [0.092, 1.06]], f, { flutes: 12, depth: 0.012, from: 0.31, to: 0.7 })
  beads(k, f, 0.215, 0.215, 24, 0.012); beads(k, f, 0.118, 0.92, 12, 0.02, 2.4, 0.004)
  door(k, f, -0.152, 0.47, 0.07, 0.2)
  shaft(k, f, 0.086, 0.06, 1.05, 2.4, 16)
  k.turn([[0.06, 2.39], ...torus(0.062, 2.42, 0.014), [0.066, 2.46], [0.088, 2.53], [0.1, 2.62], ...torus(0.088, 2.65, 0.016), [0.066, 2.7], [0.058, 2.78], [0.07, 2.86], [0.09, 2.92], ...torus(0.074, 2.95, 0.014), [0.05, 3.0], [0.044, 3.2], ...torus(0.044, 3.23), [0.036, 3.28], [0.034, 3.36]], f)
  beads(k, f, 0.09, 2.57, 12, 0.02, 2.2, 0.004); beads(k, f, 0.078, 2.9, 10, 0.014, 1.6)
  // Two S-shaped arms with leaves, each carrying a lantern; a third stands higher in the middle.
  for (const s of [-1, 1]) {
    const arm: P3[] = [[s * 0.06, 2.62, 0], [s * 0.2, 2.5, 0], [s * 0.38, 2.52, 0], [s * 0.5, 2.68, 0], [s * 0.5, 2.86, 0], [s * 0.52, 2.95, 0]]
    k.sweep(new THREE.CatmullRomCurve3(arm.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPoints(k.far ? 5 : 30), (t) => 0.027 - t * 0.011, f, 12)
    if (!k.far) {
      k.strap([[s * 0.08, 2.86, 0], [s * 0.2, 2.86, 0], [s * 0.33, 2.76, 0], [s * 0.34, 2.64, 0], [s * 0.25, 2.61, 0], [s * 0.215, 2.68, 0], [s * 0.265, 2.71, 0]], 0.02, 0.012, f, [0, 0, 1], 34)
      k.ball(0.022, f, s * 0.262, 2.705, 0, 1, 1, 1, 12).ball(0.03, f, s * 0.4, 2.545, 0, 1.6, 0.8, 0.8, 12).ball(0.024, f, s * 0.2, 2.495, 0, 1.7, 0.8, 0.8, 12)
    }
    k.turn([...torus(0.018, 2.93, 0.01), [0.03, 2.95], [0.045, 2.965], [0.02, 2.985]], f, { x: s * 0.52, seg: 18 })
    lantern(k, s * 0.52, 2.96, 0, f, { sides: 6, lo: 0.1, hi: 0.15, h: 0.34 })
  }
  k.wrap('stickers', 0.0875, 1.36, 1.5, -2.2, -0.9, f).grit(1.05)
  lantern(k, 0, 3.34, 0, f, { sides: 6, lo: 0.105, hi: 0.16, h: 0.38 })
} }

const globe: Recipe = { make(k) {
  const f = IRON_GREEN
  k.turn([[0, 0], [0.15, 0], [0.15, 0.03], [0.135, 0.05], [0.1, 0.09], [0.088, 0.16], [0.085, 0.62], ...torus(0.082, 0.66, 0.014), [0.07, 0.7], [0.058, 0.78]], f)
  door(k, f, -0.084, 0.38, 0.07, 0.3)
  k.turn([[0.056, 0.77], [0.045, 1.6], ...torus(0.044, 1.62, 0.01), [0.043, 1.64], [0.038, 3.02], ...torus(0.038, 3.05, 0.012), [0.045, 3.09], [0.075, 3.14], [0.105, 3.165], [0.115, 3.19], [0.11, 3.21], [0.09, 3.215]], f, { seg: 24 })
  for (let i = 0; i < 4; i++) k.bolt([Math.sin(i * 1.57 + 0.78) * 0.125, 0.048, Math.cos(i * 1.57 + 0.78) * 0.125], [0, 1, 0], 0.01)
  k.wrap('stickers', 0.0575, 1.2, 1.32, -1.8, 0.4, f).collar(0.15).grit(0.7)
  k.ball(0.235, { color: 0xf3ead6, rough: 0.16, glow: 0.55 }, 0, 3.41, 0, 1, 1, 1, k.far ? 8 : 40)
  k.turn([[0.1, 3.62], [0.095, 3.632], [0.05, 3.655], [0.02, 3.662], [0.014, 3.69], [0.006, 3.71], [0, 3.712]], f, { seg: 20 })
} }

const arm: Recipe = { swap: 40, cull: 260, make(k) {
  const f = ANTHRACITE, top = 6.6
  k.turn([[0, 0], [0.13, 0], [0.13, 0.012], [0.098, 0.03], [0.096, 0.05]], f, { seg: 32 })
  k.turn([[0.088, 0.02], [0.088, 1.35], [0.08, 1.4], [0.05, top - 0.35]], f, { seg: 28 })
  if (!k.far) {
    k.box(0.088, 0.4, 0.02, 0.008, f, 0, 0.75, -0.082).box(0.094, 0.406, 0.012, 0.004, { color: 0x101213, rough: 0.8 }, 0, 0.75, -0.0805)
    k.bolt([0, 0.9, -0.092], [0, 0, -1], 0.008, STEEL).bolt([0, 0.6, -0.092], [0, 0, -1], 0.008, STEEL)
    k.turn([[0.09, 1.385], [0.092, 1.39], [0.092, 1.402], [0.082, 1.41]], f, { seg: 28 })
  }
  if (k.fine) { for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; k.bolt([Math.sin(a) * 0.112, 0.022, Math.cos(a) * 0.112], [0, 1, 0], 0.009) } k.wrap('torn', 0.0805, 1.05, 1.3, 0.8, 2.4, f).collar(0.13).grit(0.7) }
  k.wrap('number', 0.0785, 1.7, 1.76, -0.6, 0.6, { color: 0xf2f0e8 })
  k.wrap('stickers', 0.0795, 1.44, 1.58, -1.9, -0.1, f)
  k.sweep(new THREE.CatmullRomCurve3([[0, top - 0.6, 0], [0, top - 0.3, 0], [0, top - 0.06, -0.12], [0, top + 0.02, -0.5], [0, top + 0.05, -0.95]].map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPoints(k.far ? 5 : 26), (t) => 0.049 - t * 0.014, f, 16)
  // Flat LED head: tapered die-cast body, cooling fins on top, lens plate below.
  const s = new THREE.Shape(); s.moveTo(-0.055, 0); s.lineTo(0.055, 0); s.quadraticCurveTo(0.15, 0.06, 0.155, 0.2); s.lineTo(0.15, 0.6); s.quadraticCurveTo(0.14, 0.68, 0, 0.69); s.quadraticCurveTo(-0.14, 0.68, -0.15, 0.6); s.lineTo(-0.155, 0.2); s.quadraticCurveTo(-0.15, 0.06, -0.055, 0)
  k.extrude(s, 0.05, 0.012, f, at(0, top + 0.065, -0.84, -Math.PI / 2 - 0.06))
  const head = at(0, top + 0.052, -0.84, -0.06)
  const put = (m: THREE.Matrix4) => head.clone().multiply(m)
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, g: Finish) => k.add(new THREE.BoxGeometry(w, h, d), g, put(at(x, y, z)))
  if (!k.far) for (let i = -4; i <= 4; i++) box(0.006, 0.026, 0.3, i * 0.026, 0.05, -0.42, f)
  box(0.25, 0.006, 0.4, 0, -0.031, -0.4, { color: 0x9c968a, rough: 0.35, glow: 0.12 })
  if (!k.far) for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) k.add(new THREE.SphereGeometry(0.0145, k.mid ? 5 : 9, k.mid ? 3 : 5), { color: LED, rough: 0.12, glow: 1 }, put(at((i - 1.5) * 0.058, -0.034, -0.24 - j * 0.054)))
  else box(0.2, 0.01, 0.34, 0, -0.034, -0.4, { color: LED, glow: 0.55 })
} }

const cobra: Recipe = { swap: 45, cull: 300, make(k) {
  const f = { ...GALV, color: 0x9b9f9e }, top = 8.6
  k.box(0.36, 0.028, 0.36, 0.006, f, 0, 0.05, 0).turn([[0, 0], [0.24, 0], [0.24, 0.035], [0, 0.035]], { surf: 'concrete', color: 0xa9a7a0, rough: 0.9 }, { seg: 24 })
  for (const x of [-0.14, 0.14]) for (const z of [-0.14, 0.14]) if (!k.far) k.post(0.012, 0.012, 0.05, 0.135, f, x, z, 10).bolt([x, 0.064, z], [0, 1, 0], 0.021, f)
  k.turn([[0.125, 0.06], [0.125, 0.085], [0.112, 0.1], [0.108, 0.4], [0.058, top]], f, { seg: 28 }).turn([[0.06, top - 0.01], [0.063, top], [0.06, top + 0.03], [0, top + 0.045]], f, { seg: 18 })
  if (!k.far) k.turn([[0, -0.012], [0.062, -0.012], [0.062, 0.006], [0.05, 0.014], [0, 0.014]], f, { seg: 24, m: at(0, 0.52, -0.105, -Math.PI / 2).multiply(new THREE.Matrix4().makeScale(0.8, 1, 1.35)) }).bolt([0, 0.52, -0.118], [0, 0, -1], 0.008)
  k.wrap('stickers', 0.1035, 1.3, 1.5, 0.2, 2.1, f).wrap('torn', 0.1045, 0.95, 1.2, -1.6, 0.4, f)
  k.grit(0.9)
  // Two-pipe arm with a clamp at the mast
  const y = top - 0.55
  k.sweep(new THREE.CatmullRomCurve3([[0, y, 0], [0, y + 0.35, -0.5], [0, y + 0.62, -1.3], [0, y + 0.72, -2.2]].map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPoints(k.far ? 4 : 24), 0.03, f, 12)
  k.sweep(new THREE.CatmullRomCurve3([[0, y - 0.55, 0], [0, y - 0.1, -0.42], [0, y + 0.3, -1.0], [0, y + 0.6, -1.7]].map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPoints(k.far ? 4 : 20), 0.021, f, 10)
  if (!k.far) for (const h of [y, y - 0.55]) k.turn([[0.066, h - 0.06], [0.078, h - 0.055], [0.078, h + 0.055], [0.066, h + 0.06]], f, { seg: 24 }).bolt([0.078, h + 0.03, 0], [1, 0, 0], 0.011).bolt([0.078, h - 0.03, 0], [1, 0, 0], 0.011)
  // The hooded head
  const hy = y + 0.735, hz = -2.5
  k.ball(0.19, f, 0, hy + 0.012, hz - 0.13, 0.86, 0.44, 1.75, 30).ball(0.1, f, 0, hy, hz + 0.2, 0.8, 0.62, 1.9, 22)
  k.turn([[0.148, 0], [0.158, 0.004], [0.158, 0.022], [0.148, 0.028]], { ...ALU, rough: 0.5 }, { seg: 30, m: at(0, hy - 0.028, hz - 0.17).multiply(new THREE.Matrix4().makeScale(0.96, 1, 1.45)) })
  k.ball(0.147, { color: 0xffe0b0, rough: 0.14, glow: 0.8 }, 0, hy - 0.024, hz - 0.17, 0.95, 0.52, 1.43, 26)
  k.post(0.042, 0.04, hy + 0.08, hy + 0.135, { color: 0x2f4a68, rough: 0.3 }, 0, hz - 0.06, 16)
} }

const wall: Recipe = { make(k) {
  const f = IRON, y = 3.05
  // Backplate on the wall (z = 0), scrolled bracket, lantern hanging from its tip.
  const s = new THREE.Shape(); s.moveTo(-0.05, 0); s.lineTo(0.05, 0); s.lineTo(0.05, 0.42); s.quadraticCurveTo(0.05, 0.5, 0, 0.53); s.quadraticCurveTo(-0.05, 0.5, -0.05, 0.42)
  k.extrude(s, 0.014, 0.004, f, front(0, y + 0.1, 0))
  for (const q of [0.16, 0.54]) k.bolt([0, y + q, -0.014], [0, 0, -1], 0.012, f)
  k.sweep([new THREE.Vector3(0, y + 0.52, 0), new THREE.Vector3(0, y + 0.52, -0.52)], 0.012, f, 12)
  k.strap([[0, y + 0.2, -0.01], [0, y + 0.22, -0.12], [0, y + 0.32, -0.26], [0, y + 0.45, -0.34], [0, y + 0.505, -0.4]], 0.022, 0.011, f, [1, 0, 0], 26)
  if (!k.far) k.strap([[0, y + 0.44, -0.03], [0, y + 0.47, -0.12], [0, y + 0.42, -0.2], [0, y + 0.35, -0.17], [0, y + 0.36, -0.12], [0, y + 0.395, -0.13]], 0.018, 0.008, f, [1, 0, 0], 26).ball(0.016, f, 0, y + 0.395, -0.135).ball(0.021, f, 0, y + 0.52, -0.525)
  k.tube([[0, y + 0.52, -0.45], [0, y + 0.35, -0.45]], 0.007, f, 1, 8)
  lantern(k, 0, y - 0.32, -0.45, f, { lo: 0.1, hi: 0.15, h: 0.32 })
} }

/** New York's crook: a heavy fluted base, a tall slim shaft and a scroll that carries the lamp over the street */
const bishop: Recipe = { swap: 40, cull: 260, make(k) {
  const f = enamel(0x1c1f1f, 0.4), top = 6.4, R = 0.62
  k.turn([[0, 0], [0.31, 0], [0.31, 0.06], [0.28, 0.08], [0.28, 0.13], [0.25, 0.17]], f, { seg: 8, spin: Math.PI / 8 })
  k.turn([[0.25, 0.16], [0.255, 0.19], [0.23, 0.23], [0.19, 0.29], [0.17, 0.5], [0.16, 0.86], [0.175, 0.92], ...torus(0.16, 0.96, 0.02), [0.135, 1.0], [0.11, 1.1], ...torus(0.1, 1.15, 0.016), [0.088, 1.2]], f, { flutes: 12, depth: 0.014, from: 0.3, to: 0.88, seg: 24 })
  beads(k, f, 0.236, 0.2, 18, 0.014); beads(k, f, 0.128, 1.05, 10, 0.02, 2.2, 0.004); door(k, f, -0.17, 0.56, 0.09, 0.3)
  shaft(k, f, 0.082, 0.048, 1.19, top - 0.9, 12)
  k.turn([[0.048, top - 0.92], ...torus(0.05, top - 0.88, 0.014), [0.056, top - 0.82], [0.066, top - 0.74], ...torus(0.05, top - 0.7, 0.012), [0.036, top - 0.66]], f)
  // Crook: up, over, and curling back on itself, with a leafy scroll inside
  const c = (a: number, r = R): P3 => [0, top - 0.2 + Math.sin(a) * r, -R + Math.cos(a) * r]
  k.sweep([new THREE.Vector3(0, top - 0.7, 0), ...Array.from({ length: k.far ? 7 : 30 }, (_, i) => new THREE.Vector3(...c((i / (k.far ? 6 : 29)) * 3.55)))], (t) => 0.034 - t * 0.014, f, 12)
  if (!k.far) { k.strap([[0, top - 0.62, -0.03], [0, top - 0.42, -0.16], [0, top - 0.16, -0.22], [0, top + 0.02, -0.14], [0, top - 0.06, -0.06], [0, top - 0.13, -0.11]], 0.02, 0.012, f, [1, 0, 0], 30).strap([[0, top + 0.22, -0.18], [0, top + 0.08, -0.36], [0, top + 0.12, -0.5], [0, top + 0.24, -0.47], [0, top + 0.21, -0.38]], 0.018, 0.01, f, [1, 0, 0], 26).ball(0.028, f, 0, top - 0.13, -0.1, 1, 1, 1, 10) }
  // Lamp: bell-shaped cap over a clear drop
  const lz = -2 * R + 0.03, ly = top - 0.5, m = at(0, ly, lz)
  k.tube([[0, top - 0.42, -2 * R + 0.05], [0, ly + 0.3, lz]], 0.012, f, 1, 8).turn([[0.19, 0], [0.2, 0.004], [0.2, 0.022], [0.17, 0.05], [0.12, 0.11], [0.09, 0.19], [0.05, 0.24], [0.03, 0.3], [0, 0.31]], f, { m, seg: 30 }).turn([[0, -0.2], [0.06, -0.19], [0.12, -0.13], [0.155, -0.05], [0.165, 0.004]], { color: 0xf6e9cf, rough: 0.12, glow: 0.85 }, { m, seg: 28 })
  k.wrap('stickers', 0.0835, 1.5, 1.66, -1.5, 0.7, f).wrap('torn', 0.0825, 1.75, 1.98, 0.6, 2.2, f).grit(1.1)
} }

/** Madrid's royal lamp: a fluted iron column on a panelled foot, gilded rings, a crowned square lantern */
const fernandina: Recipe = { make(k) {
  const f = enamel(0x23352c, 0.4), gold = { color: 0xb9913f, rough: 0.36, metal: 0.8 }
  k.box(0.44, 0.1, 0.44, 0.012, { surf: 'stucco', color: 0xb3aea5, rough: 0.7 }, 0, 0.05, 0).box(0.36, 0.08, 0.36, 0.012, f, 0, 0.14, 0).box(0.29, 0.5, 0.29, 0.012, f, 0, 0.43, 0).box(0.35, 0.05, 0.35, 0.014, f, 0, 0.7, 0)
  if (!k.far) for (let i = 0; i < 4; i++) { const q = k.sub(); q.box(0.2, 0.38, 0.014, 0.005, f, 0, 0.43, -0.147).box(0.15, 0.31, 0.012, 0.004, f, 0, 0.43, -0.154); if (k.fine) q.turn([[0, 0], [0.045, 0], [0.04, 0.008], [0.02, 0.014], [0, 0.016]], gold, { m: at(0, 0.45, -0.159, -Math.PI / 2), seg: 18 }); k.include(q, at(0, 0, 0, 0, i * 1.5708)) }
  k.turn([[0.15, 0.72], [0.155, 0.74], [0.12, 0.79], [0.1, 0.88]], f).turn(torus(0.1, 0.9, 0.018), gold); beads(k, f, 0.125, 0.82, 12, 0.017, 2)
  shaft(k, f, 0.086, 0.062, 0.92, 2.7, 12)
  k.turn([[0.062, 2.69], [0.066, 2.72], [0.085, 2.79], [0.1, 2.84], [0.06, 2.9], [0.045, 2.98], [0.05, 3.06], [0.035, 3.1], [0.034, 3.14]], f).turn(torus(0.066, 2.7, 0.012), gold).turn(torus(0.095, 2.85, 0.012), gold); beads(k, gold, 0.086, 2.77, 10, 0.012, 2)
  if (!k.far) for (const s of [-1, 1]) k.strap([[s * 0.04, 3.1, 0], [s * 0.12, 3.02, 0], [s * 0.17, 3.12, 0], [s * 0.14, 3.2, 0], [s * 0.1, 3.16, 0]], 0.016, 0.01, f, [0, 0, 1], 18)
  lantern(k, 0, 3.12, 0, f, { sides: 4, lo: 0.12, hi: 0.19, h: 0.44 })
  if (k.fine) for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; k.strap([[Math.sin(a) * 0.05, 3.98, Math.cos(a) * 0.05], [Math.sin(a) * 0.085, 4.03, Math.cos(a) * 0.085], [Math.sin(a) * 0.05, 4.09, Math.cos(a) * 0.05], [0, 4.1, 0]], 0.012, 0.006, gold, [Math.cos(a), 0, -Math.sin(a)], 12) } // crown
  k.wrap('stickers', 0.0865, 1.3, 1.42, -2, -0.5, f).grit(0.95)
} }

/** Chinese boulevard lamp: white mast with a crown of magnolia buds */
const magnolia: Recipe = { swap: 42, cull: 280, make(k) {
  const f = enamel(0xdcdcd4, 0.36), g: Finish = { color: 0xb08a42, rough: 0.35, metal: 0.8 }, glass: Finish = { color: 0xf7efdc, rough: 0.16, glow: 0.6 }
  k.turn([[0, 0], [0.36, 0], [0.36, 0.2], [0.33, 0.22]], { surf: 'stucco', color: 0xb9b4aa, rough: 0.65 }, { seg: 8, spin: Math.PI / 8 }).turn([[0.26, 0.21], [0.27, 0.24], [0.22, 0.3], [0.17, 0.42], [0.15, 0.95], [0.165, 1.0], [0.12, 1.08], [0.1, 1.2]], f, { flutes: 10, depth: 0.01, from: 0.44, to: 0.92, seg: 26 }).turn(torus(0.15, 1.02, 0.018), g); door(k, f, -0.158, 0.66, 0.1, 0.28)
  k.turn([[0.1, 1.18], [0.068, 5.3], [0.075, 5.34], [0.1, 5.42], [0.06, 5.52], [0.055, 5.9]], f, { seg: 24 }).turn(torus(0.074, 5.36, 0.014), g)
  const bud = (x: number, y: number, z: number, s: number) => {
    const m = at(x, y, z, 0, 0, 0, s)
    k.turn([[0.02, -0.06], [0.07, -0.02], [0.1, 0.02], [0.085, 0.03]], f, { m, seg: 16 }).turn([[0.07, 0.015], [0.13, 0.08], [0.155, 0.17], [0.13, 0.28], [0.07, 0.37], [0.02, 0.41], [0, 0.415]], glass, { m, seg: 20 })
    if (k.fine) for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832, p = (r: number, h: number): P3 => [x + Math.sin(a) * r * s, y + h * s, z + Math.cos(a) * r * s]; k.strap([p(0.08, 0.01), p(0.14, 0.07), p(0.163, 0.15), p(0.155, 0.21)], 0.05 * s, 0.006, f, [Math.cos(a), 0, -Math.sin(a)], 8) }
  }
  for (const [n, R, y, up, s] of [[6, 0.72, 5.62, 0.24, 1], [3, 0.36, 5.98, 0.24, 0.95]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + (n === 3 ? 0.5 : 0), q = (r: number, h: number): P3 => [Math.sin(a) * r, h, Math.cos(a) * r]; k.tube([q(0.04, y - 0.14), q(R * 0.5, y - 0.18), q(R * 0.92, y - 0.06), q(R, y + up - 0.05)], 0.016, f, 16, 8); bud(Math.sin(a) * R, y + up, Math.cos(a) * R, s) }
  k.turn([[0.055, 5.88], [0.05, 6.4]], f, { seg: 14 }); bud(0, 6.44, 0, 1.15)
  k.wrap('stickers', 0.1, 1.5, 1.68, -1.2, 0.5, f).grit(1.2)
} }

export const LAMP_RECIPES: Record<LampId, Recipe> = { 'lamp-bishop': bishop, 'lamp-fernandina': fernandina, 'lamp-magnolia': magnolia, 'lamp-classic': classic, 'lamp-paris': paris, 'lamp-globe': globe, 'lamp-arm': arm, 'lamp-cobra': cobra, 'lamp-wall': wall }
export const LAMP_LIGHTS: Record<LampId, LampLight[]> = {
  'lamp-bishop': [{ x: 0, y: 5.82, z: -1.21, color: SODIUM, power: 2 }],
  'lamp-fernandina': [{ x: 0, y: 3.44, z: 0, color: WARM, power: 1 }],
  'lamp-magnolia': [{ x: 0, y: 6.1, z: 0, color: 0xffdfae, power: 2.4 }],
  'lamp-classic': [{ x: 0, y: 3.6, z: 0, color: WARM, power: 1 }],
  'lamp-paris': [{ x: 0, y: 3.62, z: 0, color: WARM, power: 0.8 }, { x: -0.52, y: 3.23, z: 0, color: WARM, power: 0.6 }, { x: 0.52, y: 3.23, z: 0, color: WARM, power: 0.6 }],
  'lamp-globe': [{ x: 0, y: 3.41, z: 0, color: 0xffd6a0, power: 1 }],
  'lamp-arm': [{ x: 0, y: 6.58, z: -1.24, color: LED, power: 2.5 }],
  'lamp-cobra': [{ x: 0, y: 8.7, z: -2.67, color: SODIUM, power: 3 }],
  'lamp-wall': [{ x: 0, y: 3, z: -0.45, color: WARM, power: 0.7 }],
}
