import { bend, range } from './curves'
import { enamel, type CarSpec, type Rays } from './car'
import { boxSaloon } from './classic'
import { decal } from './fittings'
import { move, type Form, type Look, type V3 } from './form'
import { compact, crossover, estate, hatch, lid, ring, sedan } from './modern'
import { printPlane, stamp, word } from './prints'
import type { Cut } from './shell'
import { kei } from './work'
import { CHROME, TRIM } from './wheel'

/** Lit box on the roof with its word on both sides */
const roofSign = (k: Form, y: number, z: number, w: number, h: number, look: Look, text = 'TAXI', ink = '#16181a') => {
  k.box(w + 0.05, 0.02, 0.13, 0.008, TRIM, 0, y + 0.004, z).box(w, h, 0.1, 0.02, look, 0, y + h / 2 + 0.012, z)
  const p = word(text, ink, { h: 64 }), v = Math.min(h * 0.86, (w * 0.86) / p.aspect)
  for (const s of [0, 1]) k.add(printPlane(p, v), { fx: 'print', color: 0xffffff, rough: 0.4 }, move(0, y + h / 2 + 0.012, z + (s ? 0.0512 : -0.0512), 0, s ? 0 : Math.PI, 0))
}
const lit = (color: number): Look => ({ color, rough: 0.35, glow: 0.17 })
const farSign = (color: number, z = 0.02, w = 0.34) => (k: Form, s: CarSpec) => void k.box(w, 0.1, 0.1, 0, lit(color), 0, s.cab.roof(z) + 0.05, z)
type Sign = { w?: number; h?: number; z?: number; box?: number; text?: string; ink?: string; none?: boolean }
/** A car with a sign on its roof, in the colours of its town. */
const taxi = (s: CarSpec, more: Partial<CarSpec>, { w = 0.36, h = 0.1, z = 0.03, box = 0xf3efdf, text, ink }: Sign = {}): CarSpec => ({
  ...s, plates: 'trade', taxi: true, aerial: false, sunroof: undefined, ...more, fin: false,
  extra(k, on, t, near) { s.extra?.(k, on, t, near); roofSign(k, on.top(0, z).y, z, w, h, lit(box), text, ink); more.extra?.(k, on, t, near) },
  farExtra(k) { s.farExtra?.(k); farSign(box, z, w)(k, s) },
})
/** Row of squares along the doors */
const checks = (k: Form, on: Rays, y: number, z: number, w: number, h = 0.09, a = '#111214', b = '') => decal(k, on, stamp(`checks${a}${b}`, 512, 32, (g) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { const c = (i + j) % 2 ? a : b; if (c) { g.fillStyle = c; g.fillRect(i * 16, j * 16, 16, 16) } } }), z, y, h, w)
const doors = (z0: number, z1: number, belt: number): Cut[] => [(p) => z0 - p.z, (p) => p.z - z1, (p) => p.y - belt, (p) => (0.35 - p.nx) * 0.3]
const band = (y: number, h: number): Cut[] => [(p) => p.y - y - h, (p) => y - h - p.y, (p) => (0.3 - p.nx) * 0.3]
const below = (y: number): Cut => (p) => p.y - y

const YELLOW = enamel(0xf2a900), WHITE = enamel(0xe9e9e4), BLACK = enamel(0x0a0b0c)
const plain = { chrome: false, mirrorLook: undefined, paintTop: undefined, livery: undefined }
const nyc: Partial<CarSpec> = { ...plain, paint: YELLOW, extra(k, on) { decal(k, on, word('TAXI', '#101113', { h: 80, weight: 900 }), -0.36, 0.64, 0.2); decal(k, on, word('7N42', '#101113', { h: 40 }), 0.66, 0.68, 0.07); checks(k, on, 0.5, 0.05, 1.9, 0.07) } }
export const taxiUs = [taxi(sedan, { ...nyc, wheel: { ...sedan.wheel, style: 'cover' } }, { w: 0.42, h: 0.13, text: '7N42' }), taxi(crossover, { ...nyc, wheel: { ...crossover.wheel, style: 'cover' }, extra(k, on) { decal(k, on, word('TAXI', '#101113', { h: 80, weight: 900 }), -0.36, 0.76, 0.2); checks(k, on, 0.6, 0.05, 1.9, 0.07) } }, { w: 0.42, h: 0.13, text: '3K18' })]
/** Ivory by law, yellow sign */
export const taxiDe = [estate, sedan].map((s) => taxi(s, { ...plain, chrome: true, paint: enamel(0xe2d3b0) }, { box: 0xf5c518, w: 0.34 }))
export const taxiNl = [sedan, estate].map((s) => taxi(s, {}, { box: 0xf4f4ee, ink: '#1b4aa0', w: 0.4 }))
export const taxiFr = [sedan, crossover].map((s) => taxi(s, { paint: BLACK, paintTop: undefined }, { box: 0xf4f4ee, w: 0.3, text: 'TAXI PARISIEN' }))
export const taxiIt = [hatch, sedan, estate].map((s) => taxi(s, { ...plain, paint: WHITE, extra(k, on, t) { decal(k, on, word('ROMA CAPITALE', '#8c1d22', { h: 40, weight: 700 }), t.pillars[0][0] - 0.5, 0.7, 0.05) } }, { w: 0.34 }))
/** Barcelona: black with yellow doors. Madrid: white with a red slash over the front doors */
export const taxiEs = [
  taxi(sedan, { ...plain, paint: BLACK, livery: [[doors(-0.985, 1.1, 0.95), YELLOW], [(p) => (p.nz < 0.3 || p.z < 1.9 ? 1 : Math.max(p.x - 0.64, 0.66 - p.y)), YELLOW]] }, { box: 0xf4f4ee }),
  taxi(hatch, { ...plain, paint: BLACK, livery: [[doors(-0.85, 1.15, 0.94), YELLOW]] }, { box: 0xf4f4ee }),
  taxi(sedan, { ...plain, paint: WHITE, livery: [[[(p) => p.z + 0.305 + (p.y - 0.6) * 0.75, (p) => -0.455 - p.z - (p.y - 0.6) * 0.75, (p) => p.y - 0.95, (p) => (0.35 - p.nx) * 0.3], enamel(0xb3141c)]] }, { box: 0xf4f4ee }),
]
export const taxiGr = [sedan, compact].map((s) => taxi(s, { ...plain, paint: enamel(0xf0b800) }, { box: 0xf5c518 }))
export const taxiTr = [compact, sedan].map((s) => taxi(s, { ...plain, paint: enamel(0xf4ae00), extra(k, on) { checks(k, on, 0.6, 0.06, 1.95, 0.08, '#111214', '#efeeea'); decal(k, on, word('34 T 1907', '#111214', { h: 40 }), -0.4, 0.73, 0.06) } }, { box: 0xf5c518, text: 'TAKSİ' }))
/** Sand below, red roof */
export const taxiAe = [taxi(sedan, { ...plain, paint: enamel(0xd8c498), paintTop: enamel(0xa81c1f), extra(k, on) { decal(k, on, word('TAXI  تاكسي', '#7a1417', { h: 48 }), -0.38, 0.68, 0.085) } }, { box: 0xf3e6c0, w: 0.4 })]
/** Rio: yellow with a blue band */
export const taxiBr = [compact, sedan].map((s) => taxi(s, { ...plain, paint: enamel(0xf3b400), livery: [[band(0.7, 0.055), enamel(0x15397f)]] }, { box: 0xf3efdf, w: 0.32 }))
/** Mexico City: white below, pink above */
export const taxiMx = [compact, sedan].map((s) => taxi(s, { ...plain, paint: enamel(0xd6177c), livery: [[below(0.66), WHITE]], extra(k, on) { decal(k, on, word('TAXI  CDMX', '#d6177c', { h: 48 }), -0.42, 0.55, 0.075) } }, { box: 0xf4f0ea, w: 0.3 }))
/** Bangkok: owners drive green and yellow ones, companies pink, orange, blue... */
export const taxiTh = [taxi(compact, { ...plain, paint: enamel(0x0c7a3e), paintTop: enamel(0xf2c100), handleLook: undefined }, { w: 0.42, text: 'TAXI-METER', box: 0xf5d23c }), taxi(sedan, { ...plain, paint: enamel(0xe8508f), extra(k, on) { decal(k, on, word('TAXI-METER  1681', '#f4f2ee', { h: 48 }), 0.0, 0.62, 0.08) } }, { w: 0.42, text: 'TAXI-METER', box: 0xf5d23c })]
export const taxiCn = [compact, boxSaloon].map((s) => taxi(s, { ...plain, paint: enamel(0x1b4c93), livery: [[below(0.62), enamel(0xe3a81c)]], extra(k, on) { decal(k, on, word('北京 BEIJING', '#f1efe6', { h: 48 }), -0.4, 0.72, 0.07) } }, { text: 'TAXI 出租', w: 0.4 }))

export const taxiGb = [taxi({
  length: 4.58, width: 1.84, height: 1.83, axles: [-1.42, 1.42], wheel: { r: 0.345, w: 0.205, rim: 0.215, style: 'five' },
  sill: 0.21, clad: 0.24,
  top: bend([[-2.29, 0.9], [-2.16, 0.985, 0.1], [-1.1, 1.13, 0.3], [-0.3, 1.075, 0.3], [1.5, 1.08, 0.4], [2.29, 1.05]]), crown: 0.1,
  plan: bend([[-2.29, 0.78], [-1.5, 0.89, 0.5], [0, 0.91, 0.7], [1.5, 0.905, 0.5], [2.29, 0.8]]),
  sec: bend([[0.18, -0.045], [0.32, -0.012, 0.06], [0.6, 0, 0.12], [0.85, 0, 0.12], [1.15, -0.05]]),
  nose: bend([[0.16, 0.14], [0.3, 0.02, 0.06], [0.52, 0, 0.07], [0.6, 0.045, 0.05], [0.95, 0.075, 0.06], [1.05, 0.15]]), tail: bend([[0.16, 0.14], [0.32, 0.02, 0.06], [0.56, 0, 0.08], [0.66, 0.05, 0.05], [1.1, 0.1]]),
  bowF: [0.24, 0.42], bowR: [0.1, 0.22], kc: 0.2, kt: 0.1, hollow: [0.5, 0.012], ridge: [0.34, 0.045], flare: 0.028,
  crease: { y: bend([[-1.6, 0.92], [2, 0.96]]), slope: 0.22, r: 0.016, from: -2, to: 2.5 },
  cab: {
    ws: bend([[1.0, -1.18], [1.14, -1.03, 0.1], [1.68, -0.55, 0.12], [1.85, -0.25]]), bow: 0.2,
    back: bend([[1.0, 2.12], [1.14, 2.08, 0.1], [1.62, 1.88, 0.15], [1.85, 1.7]]), bowBack: 0.2,
    roof: bend([[-0.8, 1.73], [-0.1, 1.825, 0.5], [0.9, 1.825, 0.6], [2, 1.72]]), crown: 0.14,
    side: bend([[-1.2, 0.72], [-0.4, 0.785, 0.4], [1.1, 0.79, 0.5], [2.2, 0.68]]), lean: bend([[1.06, 0], [1.45, -0.05, 0.2], [1.82, -0.17]]), ks: 0.14, kr: 0.17,
  },
  frame: { cabF: -0.42, cabR: 1.6, cabTop: 1.55, belt: 1.09 },
  dlo: [[-0.88, 1.105, 0.03], [-0.44, 1.6, 0.08], [0.2, 1.68, 0.3], [1.0, 1.67, 0.2], [1.58, 1.58, 0.12], [1.72, 1.14, 0.06]], pillars: [[0.08, 0.1, 0.05], [1.05, 1.02, 0.05]],
  doors: [
    [[-0.92, 0.32], [-0.96, 0.8, 0.2], [-0.9, 1.09, 0.02], [-0.52, 1.64, 0.1], [0.1, 1.715, 0.05], [0.08, 0.32]],
    [[0.08, 0.32], [0.1, 1.715, 0.05], [0.96, 1.7, 0.1], [1.08, 1.1, 0.1], [1.04, 0.32]],
  ],
  ws: [[0.68, 1.125], [0.58, 1.66]], rw: [[0.52, 1.2], [0.47, 1.58]],
  bonnet: [[0.62, -2.05], [0.64, -1.15]], lip: bend([[0, 0.93], [0.6, 0.97]]), boot: [[0.6, 0.56], [0.62, 1.1, 0.1], [0.55, 1.67, 0.05]],
  lampF: ring(0.62, 0.79, 0.1, 16), lampR: [[0.74, 1.02], [0.74, 0.78], [0.93, 0.76], [0.98, 0.9], [0.95, 1.02]],
  grilles: [{ poly: [[0.27, 0.62], [0.31, 0.78], [0.29, 0.9]], bars: 6, frame: CHROME, deep: 0.05 }, { poly: [[0.5, 0.3], [0.54, 0.4]], bars: 1 }],
  bumper: [0.62, 0.72], skirt: [0.52, 0.34],
  plateF: 0.5, plateR: 0.7, handles: [[-0.06, 0.96], [0.2, 0.96]], mirror: [-0.8, 1.12], seats: [-0.32, 1.1], rhd: true, sideGlass: 0.5,
}, { paint: enamel(0x08090a) }, { z: -0.42, w: 0.34, h: 0.09, box: 0xf5a623 })]

const tallJp = taxi({
  ...kei, length: 4.4, width: 1.695, height: 1.75, axles: [-1.36, 1.39], wheel: { r: 0.312, w: 0.185, rim: 0.2, style: 'cover' },
  top: bend([[-2.2, 0.85], [-2.06, 0.93, 0.1], [-1.2, 1.06, 0.3], [-0.5, 1.0, 0.3], [2.2, 1.02]]), crown: 0.05,
  plan: bend([[-2.2, 0.76], [-1.5, 0.835, 0.45], [0, 0.846, 0.7], [1.6, 0.84, 0.5], [2.2, 0.79]]), nose: bend([[0.12, 0.11], [0.26, 0.02, 0.06], [0.5, 0, 0.1], [0.82, 0.045, 0.08], [1.0, 0.14]]),
  bowF: [0.13, 0.24], bowR: [0.06, 0.11], kc: 0.2, kt: 0.09, crease: { y: bend([[-1.5, 0.84], [2, 0.89]]), slope: 0.22, r: 0.012, from: -1.9, to: 2.5 }, flare: 0.012,
  cab: {
    ws: bend([[0.9, -1.38], [1.05, -1.2, 0.08], [1.6, -0.6, 0.12], [1.75, -0.3]]), bow: 0.22,
    back: bend([[0.9, 2.12], [1.1, 2.1, 0.1], [1.75, 1.88]]), bowBack: 0.12,
    roof: bend([[-0.8, 1.66], [-0.1, 1.745, 0.45], [1.1, 1.745, 0.6], [2, 1.69]]), crown: 0.09,
    side: bend([[-1.35, 0.7], [-0.6, 0.765, 0.4], [1.2, 0.77, 0.5], [2.2, 0.7]]), lean: bend([[1.0, 0], [1.4, -0.04, 0.2], [1.75, -0.13]]), ks: 0.12, kr: 0.13,
  },
  frame: { cabF: -0.46, cabR: 1.68, cabTop: 1.5, belt: 1.015 },
  dlo: [[-0.95, 1.035, 0.03], [-0.46, 1.54, 0.08], [0.2, 1.625, 0.2], [1.3, 1.62, 0.12], [1.76, 1.55, 0.1], [1.86, 1.07, 0.05]], pillars: [[-0.62, -0.42, 0.018], [0.12, 0.13, 0.05], [1.26, 1.24, 0.045]],
  doors: [
    [[-0.94, 0.27], [-0.98, 0.7, 0.2], [-0.96, 1.0, 0.03], [-0.52, 1.585, 0.1], [0.13, 1.66, 0.05], [0.12, 0.27]],
    [[0.12, 0.27], [0.13, 1.66, 0.05], [1.18, 1.655, 0.08], [1.24, 1.0, 0.1], [1.12, 0.68, 0.15], [1.02, 0.27]],
  ],
  ws: [[0.67, 1.055], [0.58, 1.6]], rw: [[0.6, 1.12], [0.54, 1.58]], bonnet: [[0.64, -1.95], [0.65, -1.26]], lip: bend([[0, 0.865], [0.7, 0.91]]), boot: [[0.64, 0.46], [0.66, 1.1, 0.1], [0.6, 1.65, 0.05]],
  lampF: [[0.46, 0.8], [0.46, 0.66], [0.8, 0.65], [1.04, 0.74], [1.12, 0.85], [0.8, 0.85]], lampR: [[0.72, 1.08], [0.72, 0.74], [0.9, 0.74], [0.94, 1.08]],
  grilles: [{ poly: [[0.38, 0.62], [0.42, 0.72], [0.4, 0.82]], bars: 4, frame: CHROME, deep: 0.04 }, { poly: [[0.5, 0.27], [0.56, 0.42]], bars: 1 }],
  plateF: 0.5, plateR: 0.76, handles: [[-0.03, 0.92], [0.27, 0.92]], mirror: [-0.84, 1.05], seats: [-0.26, 0.98], sideGlass: 0.45, chrome: true,
}, { paint: enamel(0x0f1326), extra(k, on) { decal(k, on, word('TAXI', '#e9e6d8', { h: 48 }), 0.62, 0.62, 0.07) } }, { z: -0.12, w: 0.3, h: 0.09 })
/** The tall new one and the square old one, in the colours of two of the many companies */
export const taxiJp = [tallJp, taxi(boxSaloon, { paint: enamel(0xe59a12), livery: [[band(0.66, 0.05), enamel(0xb5231c)]], rhd: true, chrome: true, mirror: [-1.55, 0.98], mirrorStyle: 'stalk', mirrorLook: CHROME, handleLook: CHROME, strip: undefined }, { z: 0.02, w: 0.3, h: 0.11, text: '個人' })]

export const taxiIn = [taxi({
  length: 3.95, width: 1.5, height: 1.47, axles: [-1.2, 1.14], wheel: { r: 0.292, w: 0.15, rim: 0.178, style: 'cover' },
  sill: 0.21,
  top: bend([[-1.98, 0.8], [-1.86, 0.86, 0.08], [-0.98, 0.975, 0.3], [-0.2, 0.915, 0.3], [1.1, 0.94, 0.3], [1.75, 0.93, 0.15], [1.98, 0.86]]), crown: 0.07,
  plan: bend([[-1.98, 0.68], [-1.4, 0.735, 0.35], [0, 0.75, 0.7], [1.3, 0.74, 0.4], [1.98, 0.66]]),
  sec: bend([[0.18, -0.05], [0.32, -0.012, 0.08], [0.55, 0, 0.12], [0.75, 0, 0.12], [1.0, -0.05]]),
  nose: bend([[0.18, 0.1], [0.36, 0.06, 0.05], [0.7, 0.04, 0.1], [0.95, 0.12]]), tail: bend([[0.18, 0.12], [0.36, 0.06, 0.05], [0.7, 0.03, 0.1], [0.95, 0.1]]),
  bowF: [0.1, 0.3], bowR: [0.12, 0.3], kc: 0.15, kt: 0.09, flare: 0.012, crease: { y: bend([[-1.6, 0.76], [1.8, 0.78]]), slope: 0.14, r: 0.01, from: -2.2, to: 2.2 },
  cab: {
    ws: bend([[0.84, -1.04], [0.97, -0.9, 0.1], [1.33, -0.52, 0.1], [1.47, -0.25]]), bow: 0.2,
    back: bend([[0.84, 1.42], [0.97, 1.33, 0.1], [1.33, 1.0, 0.12], [1.47, 0.75]]), bowBack: 0.22,
    roof: bend([[-0.7, 1.37], [-0.1, 1.462, 0.45], [0.5, 1.46, 0.5], [1.2, 1.36]]), crown: 0.16,
    side: bend([[-1, 0.62], [-0.3, 0.655, 0.4], [0.8, 0.655, 0.4], [1.4, 0.58]]), lean: bend([[0.9, 0], [1.2, -0.055, 0.15], [1.47, -0.16]]), ks: 0.12, kr: 0.14,
  },
  frame: { cabF: -0.38, cabR: 0.86, cabTop: 1.23, belt: 0.93 },
  dlo: [[-0.75, 0.945, 0.03], [-0.44, 1.3, 0.08], [0.1, 1.365, 0.25], [0.72, 1.335, 0.12], [0.96, 0.96, 0.08]], pillars: [[-0.58, -0.46, 0.012], [0.12, 0.13, 0.03], [0.76, 0.66, 0.02]],
  doors: [
    [[-0.78, 0.28], [-0.82, 0.7, 0.2], [-0.78, 0.94, 0.02], [-0.5, 1.335, 0.08], [0.13, 1.4, 0.04], [0.12, 0.28]],
    [[0.12, 0.28], [0.13, 1.4, 0.04], [0.74, 1.37, 0.1], [0.92, 0.94, 0.08], [0.86, 0.62, 0.12], [0.72, 0.42, 0.1], [0.7, 0.28]],
  ],
  ws: [[0.56, 0.965], [0.49, 1.325]], rw: [[0.5, 1.02], [0.43, 1.3]],
  bonnet: [[0.52, -1.75], [0.54, -1.02]], lip: bend([[0, 0.83], [0.6, 0.84]]), gaps: [lid(0.5, 1.4, 0.5)],
  lampF: ring(0.56, 0.68, 0.082, 16), lampR: [[0.62, 0.72], [0.62, 0.5], [0.72, 0.5], [0.72, 0.72]],
  grilles: [{ poly: [[0.36, 0.58], [0.4, 0.68], [0.36, 0.78]], bars: 5, frame: CHROME, deep: 0.03, fill: { color: 0x141414, rough: 0.6, fx: 'mesh', ao: 0.5 } }],
  flap: false, plateF: 0.42, plateOut: 0.095, plateR: 0.52, handles: [[0.0, 0.83], [0.66, 0.84]], mirror: [-0.62, 0.95], seats: [-0.2, 0.62], rhd: true, chrome: true, handleLook: CHROME, mirrorLook: CHROME,
  seatLook: { color: 0x7c4a2c, rough: 0.6, ao: 0.6 },
  extra(k, on) {
    // Chrome bumpers with overriders and a strip along the side.
    for (const s of [-1, 1]) {
      const z = (s < 0 ? on.front(0, 0.42).z : on.back(0, 0.42).z) + s * 0.07
      k.sweep(range(13).map((i) => { const x = -0.74 + (i / 12) * 1.48; return [x, 0.42, z - s * (x * x * 0.16 + Math.max(0, Math.abs(x) - 0.62) * 1.6)] as V3 }), [[-0.02, -0.05], [0.012, -0.045], [0.022, 0], [0.012, 0.045], [-0.02, 0.05]].map(([a, b]) => [s < 0 ? -a : a, b] as [number, number]), CHROME)
      k.both((f) => f.box(0.05, 0.17, 0.05, 0.02, CHROME, 0.3, 0.43, z + s * 0.012))
    }
    k.both((f) => f.sweep(range(16).map((i) => { const z = -1.5 + i * 0.2, p = on.side(z, 0.62); return [p.x + 0.004, 0.62, z] as V3 }), [[-0.004, -0.008], [0.003, -0.006], [0.003, 0.006], [-0.004, 0.008]], CHROME))
  },
}, { paint: enamel(0x0a0a0b), paintTop: enamel(0xf0a500), extra(k, on) {
  const y = on.top(0, 0).y
  // Roof rack for luggage
  k.both((f) => { f.rod([0.42, y + 0.06, -0.05], [0.42, y + 0.06, 0.82], 0.011, CHROME, 6); for (const z of [0, 0.78]) f.rod([0.42, y - 0.03, z], [0.42, y + 0.06, z], 0.009, CHROME, 6) })
  for (const i of range(6)) k.rod([-0.42, y + 0.05, 0 + i * 0.156], [0.42, y + 0.05, i * 0.156], 0.009, CHROME, 6)
  decal(k, on, word('MH-01', '#f0a500', { h: 40 }), -0.3, 0.72, 0.06)
} }, { z: -0.16, w: 0.24, h: 0.08, box: 0xf4e9c8 })]
