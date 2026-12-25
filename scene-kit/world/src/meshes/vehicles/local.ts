import * as THREE from 'three'
import { bend, range, steps } from './curves'
import { enamel, type CarSpec } from './car'
import { bar } from './classic'
import { decal } from './fittings'
import { move, type Look, type V3 } from './form'
import { build, lid, ring } from './modern'
import { word } from './prints'
import { pickup, van } from './work'
import { CHROME, TRIM } from './wheel'

/** Rounded saloon of the fifties that was built in India for as many years */
const hindustan = build({
  length: 4.33, width: 1.66, height: 1.6, axles: [-1.27, 1.2], wheel: { r: 0.318, w: 0.165, rim: 0.19, style: 'cover' }, archGap: 1.16,
  sill: 0.25,
  top: bend([[-2.165, 0.78], [-2.05, 0.92, 0.12], [-1.7, 1.02, 0.3], [-0.8, 1.075, 0.4], [-0.2, 1.0, 0.3], [1.0, 1.02, 0.3], [1.55, 0.99, 0.4], [2.0, 0.85, 0.3], [2.165, 0.7]]), crown: 0.17,
  plan: bend([[-2.165, 0.7], [-1.7, 0.775, 0.4], [0, 0.812, 0.8], [1.4, 0.8, 0.5], [2.165, 0.68]]),
  sec: bend([[0.22, -0.06], [0.4, -0.012, 0.1], [0.62, 0, 0.16], [0.86, -0.03, 0.14], [1.05, -0.1]]),
  nose: bend([[0.22, 0.14], [0.4, 0.05, 0.1], [0.7, 0.03, 0.16], [1.0, 0.14]]), tail: bend([[0.22, 0.14], [0.45, 0.03, 0.14], [0.7, 0.04, 0.16], [1.0, 0.2]]),
  bowF: [0.14, 0.4], bowR: [0.18, 0.5], kc: 0.24, kt: 0.16, flare: 0.03,
  bulges: [[[0.6, 0.72, -1.72], [0.17, 0.2, 0.46], 0.14]],
  crease: { y: bend([[-1.8, 0.84], [1.9, 0.8]]), slope: 0.05, r: 0.03, from: -2.0, to: 2.0 },
  cab: {
    ws: bend([[0.92, -0.98], [1.05, -0.86, 0.1], [1.44, -0.5, 0.12], [1.6, -0.2]]), bow: 0.2,
    back: bend([[0.92, 1.5], [1.05, 1.38, 0.14], [1.42, 0.98, 0.18], [1.6, 0.6]]), bowBack: 0.26,
    roof: bend([[-0.7, 1.48], [-0.05, 1.595, 0.6], [0.6, 1.585, 0.7], [1.5, 1.37]]), crown: 0.2,
    side: bend([[-1, 0.64], [-0.3, 0.69, 0.4], [0.8, 0.69, 0.4], [1.5, 0.6]]), lean: bend([[1.0, 0], [1.25, -0.055, 0.15], [1.6, -0.19]]), ks: 0.15, kr: 0.18,
  },
  frame: { cabF: -0.34, cabR: 0.82, cabTop: 1.32, belt: 1.01 },
  dlo: [[-0.7, 1.03, 0.04], [-0.42, 1.38, 0.09], [0.1, 1.455, 0.25], [0.62, 1.425, 0.15], [0.98, 1.05, 0.12]], pillars: [[-0.52, -0.42, 0.012], [0.12, 0.13, 0.035], [0.72, 0.62, 0.014]], chrome: true, frameLook: { color: 0xe8e8e4, rough: 0.4, enamel: true }, door: { a: -0.82, b: [0.12, 0.13], c: 0.92, up: 0.035 },
  ws: [[0.57, 1.06], [0.48, 1.42]], rw: [[0.47, 1.12], [0.4, 1.4]], bonnet: [[0.42, -1.96], [0.52, -0.96]], lip: bend([[0, 0.86], [0.5, 0.88]]), gaps: [lid(0.5, 1.42, 0.52)],
  lampF: ring(0.62, 0.74, 0.092, 18), lamp: 'round', lampR: [[0.62, 0.78], [0.6, 0.58], [0.7, 0.55], [0.72, 0.78]], tailLamp: 'old',
  grilles: [{ poly: [[0.3, 0.52], [0.4, 0.6], [0.38, 0.72], [0.26, 0.78]], bars: 7, frame: CHROME, deep: 0.04 }],
  flap: false, plateF: 0.42, plateOut: 0.082, plateR: 0.52, handles: [[0.0, 0.89], [0.72, 0.89]], handle: 'bar', handleLook: CHROME, mirror: [-0.62, 1.03], mirrorStyle: 'stalk', mirrorLook: CHROME, seats: [-0.16, 0.6], rhd: true, fin: false,
  seatLook: { color: 0xb6a27c, rough: 0.7, ao: 0.6 },
  extra(k, on, s) { bar(k, on, s, -1, { y: 0.42, h: 0.055, out: 0.075, look: CHROME, wrap: 0.35 }); bar(k, on, s, 1, { y: 0.42, h: 0.055, out: 0.075, look: CHROME, wrap: 0.35 }); k.both((f) => { for (const e of [-1, 1]) f.box(0.05, 0.16, 0.05, 0.02, CHROME, 0.34, 0.43, e * 2.2) }) },
})
/** Kolkata: all yellow with a blue line; elsewhere white, for officials */
export const ambassador: CarSpec[] = [
  { ...hindustan, paint: enamel(0xefac08), plates: 'trade', livery: [[[(p) => p.y - 0.981, (p) => 0.929 - p.y, (p) => (0.25 - p.nx) * 0.3], enamel(0x153a78)]], extra(k, on, s, near) { hindustan.extra!(k, on, s, near); k.box(0.26, 0.08, 0.09, 0.015, { color: 0xf4e9c8, rough: 0.4, glow: 0.17 }, 0, on.top(0, -0.15).y + 0.045, -0.15); decal(k, on, word('TAXI', '#14233f', { h: 48 }), -0.32, 0.7, 0.08) } },
  { ...hindustan, paint: enamel(0xe8e7e0) },
]

/** The small round car with its engine behind, in every colour the sun has left */
export const beetle: CarSpec = build({
  length: 4.03, width: 1.54, height: 1.5, axles: [-1.19, 1.21], wheel: { r: 0.316, w: 0.16, rim: 0.195, style: 'cover' }, archGap: 1.14,
  sill: 0.24,
  top: bend([[-2.0, 0.5], [-1.85, 0.68, 0.2], [-1.45, 0.86, 0.4], [-0.75, 0.975, 0.4], [0, 0.95, 0.3], [1.0, 0.96, 0.3], [1.55, 0.8, 0.5], [2.0, 0.46]]), crown: 0.34,
  plan: bend([[-2.0, 0.42], [-1.3, 0.56, 0.5], [-0.6, 0.655, 0.4], [0.4, 0.665, 0.5], [1.2, 0.58, 0.5], [2.0, 0.42]]),
  sec: bend([[0.2, -0.05], [0.36, 0, 0.1], [0.7, 0, 0.16], [0.95, -0.05]]),
  nose: bend([[0.2, 0.27], [0.45, 0.24, 0.15], [0.9, 0.4]]), tail: bend([[0.2, 0.24], [0.45, 0.2, 0.15], [0.9, 0.4]]),
  bowF: [0.35, 0.6], bowR: [0.35, 0.6], kc: 0.3, kt: 0.2, flare: 0.004,
  bulges: [[[0.6, 0.41, -1.24], [0.175, 0.39, 0.62], 0.05], [[0.6, 0.41, 1.26], [0.18, 0.4, 0.62], 0.05], [[0.55, 0.5, -1.5], [0.16, 0.26, 0.34], 0.12]],
  cab: {
    ws: bend([[0.88, -0.84], [1.0, -0.76, 0.08], [1.34, -0.5, 0.1], [1.5, -0.24]]), bow: 0.18,
    back: bend([[0.88, 1.5], [1.02, 1.3, 0.2], [1.32, 0.86, 0.25], [1.5, 0.35]]), bowBack: 0.3,
    roof: bend([[-0.6, 1.38], [0, 1.495, 0.7], [0.55, 1.455, 0.8], [1.3, 1.1]]), crown: 0.26,
    side: bend([[-0.9, 0.55], [-0.3, 0.612, 0.4], [0.6, 0.6, 0.6], [1.4, 0.47]]), lean: bend([[0.94, 0], [1.2, -0.05, 0.2], [1.5, -0.18]]), ks: 0.16, kr: 0.2,
  },
  frame: { cabF: -0.36, cabR: 0.62, cabTop: 1.24, belt: 0.945, foot: 0.62 }, cowl: false,
  dlo: [[-0.62, 0.965, 0.04], [-0.42, 1.27, 0.08], [0.1, 1.345, 0.25], [0.58, 1.3, 0.16], [0.8, 0.98, 0.1]], pillars: [[-0.46, -0.38, 0.011], [0.24, 0.22, 0.045]], frameLook: { paint: true, rough: 0.4 }, chrome: true,
  doors: [[[-0.72, 0.36, 0.05], [-0.78, 0.66, 0.2], [-0.7, 0.95, 0.03], [-0.47, 1.3, 0.1], [0.22, 1.385, 0.06], [0.27, 0.94, 0.05], [0.26, 0.36, 0.05]]],
  ws: [[0.5, 0.985], [0.43, 1.32]], rw: [[0.38, 1.06], [0.33, 1.29]], bonnet: [[0.26, -1.78], [0.46, -0.9]], lip: bend([[0, 0.6], [0.2, 0.63], [0.5, 0.8]]), gaps: [lid(0.36, 1.35, 0.44)],
  lampF: [[0.3, 9], [0.3, 8.9], [0.35, 8.9]], lampR: [[0.3, 9], [0.3, 8.9], [0.35, 8.9]], lamp: 'round', grilles: [],
  flap: false, plateF: 0.41, plateOut: 0.3, plateR: 0.62, handles: [[0.12, 0.86]], handleLook: CHROME, mirror: [-0.62, 0.98], mirrorStyle: 'stalk', mirrorLook: CHROME, seats: [-0.12, 0.42], fin: false, aerial: true, seatLook: { color: 0x3c3430, rough: 0.7, ao: 0.6 },
  extra(k, on, s, near) {
    for (const e of [-1, 1] as const) {
      bar(k, on, s, e, { y: 0.4, h: 0.045, out: 0.02, look: CHROME, path: steps(-1, 1, near ? 22 : 8).map((t) => { const u = -t * e * 0.74; return [u, 0.4, e * (2.05 - 0.2 * t * t - 0.22 * t ** 8)] as V3 }) })
      k.both((f) => { f.box(0.04, 0.15, 0.05, 0.016, CHROME, 0.3, 0.42, e * 2.045); f.box(0.03, 0.05, 0.3, 0.005, TRIM, 0.3, 0.4, e * 1.9) })
    }
    k.both((f) => {
      // Lamps stand upright in the wings
      const m = move(0.585, 0.65, -1.785, -0.2, Math.PI, 0)
      f.lathe([[0.096, -0.14], [0.1, 0.0], [0.098, 0.016], [0.086, 0.018]], CHROME, m.clone().multiply(move(0, 0, 0, Math.PI / 2)), 24).add(new THREE.SphereGeometry(0.2, near ? 20 : 8, 4, 0, Math.PI * 2, 0, 0.44).rotateX(Math.PI / 2).translate(0, 0, -0.166), { fx: 'flute', color: 0xc9d0d4, rough: 0.2, metal: 0.8 }, m)
      const t = move(0.6, 0.65, 1.72, -0.35, 0, 0)
      f.lathe([[0.062, -0.09], [0.064, 0.004], [0.056, 0.01]], CHROME, t.clone().multiply(move(0, 0, 0, Math.PI / 2)), 18).ball(0.056, { fx: 'lens', color: 0x8c0a0c, rough: 0.2 }, 0.6, 0.652, 1.724, 1, 1, 0.5, 14)
      // Running boards from wing to wing, trim line, two tail pipes
      f.skin(steps(-0.8, 0.82, near ? 8 : 3).map((z) => [[0.6, 0.315, z], [0.745, 0.31, z], [0.755, 0.29, z], [0.6, 0.27, z]] as V3[]), TRIM)
      f.sweep(steps(-1.0, 1.0, near ? 10 : 4).map((z) => { const p = on.side(z, 0.8); return [p.x + 0.003, 0.8, z] as V3 }), [[-0.004, -0.007], [0.004, -0.005], [0.004, 0.005], [-0.004, 0.007]], CHROME)
      f.rod([0.14, 0.28, 1.72], [0.14, 0.27, 1.99], 0.016, CHROME, 10, 0.016, false)
    })
    if (near) for (const i of range(9)) k.box(0.3, 0.007, 0.01, 0.002, { ...TRIM, ao: 0.4 }, 0, 0.93 + i * 0.016, on.back(0, 0.93 + i * 0.016).z + 0.001)
  },
})

const RAILING: Look = { color: 0xb9bdc0, rough: 0.3, metal: 0.8 }
/** Red pickup of northern Thailand with two benches under a roof */
export const songthaew: CarSpec = {
  ...pickup, paint: enamel(0xa3161a), handleLook: undefined, plates: 'trade', chrome: false, height: 2.18,
  extra(k, on, s, near) {
    const RED = enamel(0xa3161a), z0 = 0.9, z1 = 2.6, y1 = 2.08, x1 = 0.88
    k.box(1.56, 0.1, 0.36, 0.02, RAILING, 0, 0.5, on.back(0, 0.56).z + 0.18).box(1.5, 0.012, 0.34, 0.004, { ...TRIM, fx: 'mesh' }, 0, 0.556, on.back(0, 0.56).z + 0.18)
    // Roof with a turned-down edge
    k.skin(steps(-1, 1, near ? 12 : 4).map((u) => [z0 - 0.1, z1].map((z) => [u * x1, y1 - 0.09 * u ** 4, z] as V3)), RED, { flip: true }).skin(steps(-1, 1, near ? 12 : 4).map((u) => [z0 - 0.1, z1].map((z) => [u * x1, y1 - 0.03 - 0.09 * u ** 4, z] as V3)), { color: 0xcfc8b4, rough: 0.8, ao: 0.5 })
    k.both((f) => {
      f.box(0.03, 0.12, z1 - z0 + 0.1, 0.008, RED, x1, y1 - 0.12, (z0 + z1) / 2 - 0.05)
      for (const z of [z0 + 0.03, 1.72, z1 - 0.05]) f.rod([x1 - 0.03, 1.24, z], [x1 - 0.03, y1 - 0.07, z], 0.019, RAILING, 8)
      for (const y of [1.42, 1.56]) f.rod([x1 - 0.03, y, z0], [x1 - 0.03, y, z1 - 0.05], 0.012, RAILING, 6)
      f.box(0.36, 0.05, z1 - z0 - 0.15, 0.02, { color: 0x5b2a1c, rough: 0.55, ao: 0.7 }, 0.52, 1.1, (z0 + z1) / 2).box(0.03, 0.4, 0.03, 0.006, RAILING, 0.4, 0.92, 1.3).box(0.03, 0.4, 0.03, 0.006, RAILING, 0.4, 0.92, 2.2)
      f.rod([0.3, y1 - 0.12, z0 + 0.1], [0.3, y1 - 0.12, z1 - 0.1], 0.012, RAILING, 6).tube([[0.5, 0.6, z1 + 0.05], [0.52, 1.5, z1 + 0.02], [0.52, y1 - 0.08, z1 - 0.06]], 0.016, RAILING, 10, 6)
    })
    k.box(1.72, 0.14, 0.04, 0.01, RED, 0, y1 - 0.1, z1).box(1.72, 0.14, 0.04, 0.01, RED, 0, y1 - 0.1, z0 - 0.1)
    decal(k, on, word('เชียงใหม่  CHIANG MAI', '#f2eee0', { h: 44 }), -0.36, 0.86, 0.075); void s
  },
  farExtra(k) { k.box(1.76, 0.12, 1.75, 0, enamel(0xa3161a), 0, 2.09, 1.72); k.both((f) => { for (const z of [0.95, 2.55]) f.box(0.04, 0.8, 0.04, 0, RAILING, 0.85, 1.65, z) }) },
}

/** Large van with windows all along and four rows of seats */
const glazed = (more: Partial<CarSpec>): CarSpec => ({
  ...van, dlo: [[-1.75, 1.29, 0.04], [-1.18, 1.86, 0.08], [-0.72, 1.93, 0.1], [2.34, 1.94, 0.06], [2.38, 1.27, 0.05], [-0.7, 1.24, 0.1], [-1.3, 1.24, 0.1]], pillars: [[-0.57, -0.57, 0.055], [0.86, 0.86, 0.045], [1.62, 1.62, 0.04]],
  rw: [[0.74, 1.3], [0.72, 1.92]], seats: [-0.82, 0.22, 1.08, 1.92], sideGlass: 0.52, plates: 'trade', name: undefined, ...more,
})
export const sprinter: CarSpec[] = [glazed({ paint: enamel(0xe8e8e4), clad: 0.34, mirrorLook: enamel(0xe8e8e4) })]
export const dolmus: CarSpec[] = [glazed({ paint: enamel(0xf2ab0c), extra(k, on, s, near) {
  van.extra!(k, on, s, near)
  decal(k, on, word('DOLMUŞ', '#14161a', { h: 48 }), 0.1, 0.98, 0.13)
  k.box(0.62, 0.13, 0.04, 0.01, { color: 0xf3f1e6, rough: 0.4, glow: 0.12 }, 0, 2.17, on.front(0, 2.17).z - 0.03)
} }), glazed({ paint: enamel(0x1f8f9b) })]
