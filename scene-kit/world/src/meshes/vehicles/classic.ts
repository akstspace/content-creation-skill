import { bend, range, steps } from './curves'
import type { CarSpec, Rays } from './car'
import { move, type Form, type Look, type V3 } from './form'
import { build, lid, MESH, SHUT } from './modern'
import { hit } from './shell'
import { CHROME, GLOSS, TRIM } from './wheel'

const STEEL: Look = { color: 0x9da0a2, rough: 0.4, metal: 0.55 }
/** Plastic that has gone grey in the sun */
export const FADED: Look = { color: 0x2f3133, rough: 0.72 }

/** Bumper as a bar round the corners: height of its middle, half its height, how far it stands out, and how far it runs along the sides, at most up to the wheels. */
export function bar(k: Form, on: Rays, s: CarSpec, end: 1 | -1, { y, h = 0.06, out = 0.05, look = FADED, wrap = 9, line, path: own }: { y: number; h?: number; out?: number; look?: Look; wrap?: number; line?: Look; /** outline to follow instead of the body, left to right as seen from the car */ path?: V3[] }) {
  const z0 = (end * s.length) / 2 - end * 0.55, n = own ? own.length - 1 : k.q < 1 ? 10 : 26, side = s.width / 2, arch = Math.abs(s.axles[end < 0 ? 0 : 1] - (end * s.length) / 2) - s.wheel.r * (s.archGap ?? 1.12) - 0.035 - (s.archTrim ?? 0), far = Math.atan2(side, 0.55 - Math.min(wrap, arch))
  const path = own ?? steps(-far, far, n).map((a) => { const p = hit(on.F, [0, y, z0], [-Math.sin(a) * end, 0, Math.cos(a) * end]); return [p.x, y, p.z] as V3 })
  // Away from the body along the outline, seen from above
  const off = (d: number) => path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n, i + 1)], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z) || 1; return [p[0] + (z / l) * d, y, p[2] - (x / l) * d] as V3 })
  const sec: [number, number][] = [[0.03, -h], [-out * 0.75, -h], [-out, -h * 0.55], [-out, h * 0.55], [-out * 0.75, h], [0.03, h]]
  k.sweep(off(0), sec, look)
  if (line) k.sweep(off(out + 0.001), [[0.004, -h * 0.22], [-0.004, -h * 0.16], [-0.004, h * 0.16], [0.004, h * 0.22]], line)
}
/** Rubbing strip along the doors is `strip`; this one is the thin chrome line along a whole side. */
export const trimLine = (k: Form, on: Rays, y: number, z0: number, z1: number, look = CHROME, h = 0.008) =>
  k.both((f) => f.sweep(steps(z0, z1, k.q < 1 ? 5 : 16).map((z) => { const p = on.side(z, y); return [p.x + 0.003, y, z] as V3 }), [[-0.004, -h], [0.004, -h * 0.7], [0.004, h * 0.7], [-0.004, h]], look))

/** Small hatchback from the eighties: flat panels, black plastic, square lamps */
export const boxHatch = build({
  length: 3.95, width: 1.655, height: 1.405, axles: [-1.23, 1.22], wheel: { r: 0.284, w: 0.17, rim: 0.175, style: 'holes', look: STEEL },
  sill: 0.2,
  top: bend([[-1.975, 0.8], [-1.92, 0.835, 0.03], [-0.95, 0.93, 0.2], [-0.3, 0.885, 0.2], [1.975, 0.92]]), crown: 0.03,
  plan: bend([[-1.975, 0.775], [-1.5, 0.806, 0.3], [0, 0.827, 0.8], [1.4, 0.82, 0.4], [1.975, 0.765]]),
  sec: bend([[0.18, -0.06], [0.33, -0.014, 0.04], [0.5, 0, 0.05], [0.8, -0.01, 0.06], [0.95, -0.04]]),
  nose: bend([[0.18, 0.14], [0.34, 0.03, 0.04], [0.56, 0.01, 0.03], [0.84, 0.05]]), tail: bend([[0.18, 0.14], [0.36, 0.03, 0.04], [0.58, 0, 0.04], [0.95, 0.12]]),
  bowF: [0.03, 0.06], bowR: [0.03, 0.05], kc: 0.075, kt: 0.03,
  crease: { y: bend([[-1.8, 0.705], [1.9, 0.735]]), slope: 0.12, r: 0.004, from: -1.9, to: 2.2, under: 0.007 },
  cab: {
    ws: bend([[0.8, -1.0], [0.92, -0.85, 0.05], [1.34, -0.29, 0.06], [1.42, -0.1]]), bow: 0.14,
    back: bend([[0.8, 1.84], [0.93, 1.785, 0.05], [1.3, 1.49, 0.07], [1.42, 1.34]]), bowBack: 0.09,
    roof: bend([[-0.5, 1.355], [0, 1.398, 0.3], [0.9, 1.4, 0.5], [1.6, 1.355]]), crown: 0.06,
    side: bend([[-1, 0.725], [-0.3, 0.76, 0.3], [1, 0.76, 0.5], [1.85, 0.7]]), lean: bend([[0.9, 0], [1.1, -0.05, 0.08], [1.4, -0.16]]), ks: 0.055, kr: 0.06, join: 0.03,
  },
  frame: { cabF: -0.27, cabR: 1.33, cabTop: 1.21, belt: 0.895 },
  dlo: [[-0.75, 0.908, 0.02], [-0.23, 1.302, 0.035], [0.3, 1.33, 0.2], [1.1, 1.325, 0.1], [1.38, 1.27, 0.035], [1.5, 0.93, 0.03]], pillars: [[-0.53, -0.38, 0.011], [0.33, 0.33, 0.035], [1.05, 1.02, 0.012]], frameLook: TRIM, door: { a: -0.86, b: [0.33, 0.33], c: 1.1, up: 0.028 },
  ws: [[0.65, 0.915], [0.57, 1.325]], rw: [[0.6, 0.97], [0.55, 1.29]],
  bonnet: [[0.74, -1.9], [0.72, -0.95]], lip: () => 0.795,
  boot: [[0.58, 0.57], [0.64, 0.92, 0.04], [0.57, 1.335, 0.03]],
  lampF: [[0.44, 0.765], [0.44, 0.61], [0.725, 0.61], [0.725, 0.765]], lamp: 'old', lampR: [[0.5, 0.86], [0.5, 0.65], [0.82, 0.65], [0.82, 0.86]], tailLamp: 'old',
  grilles: [{ poly: [[0.425, 0.615], [0.425, 0.76]], bars: 5, fill: MESH, deep: 0.03 }],
  flap: true, plateF: 0.47, plateOut: 0.056, plateR: 0.76, handles: [[0.17, 0.795], [0.92, 0.795]], handle: 'flap', handleLook: TRIM, mirror: [-0.68, 0.92], mirrorStyle: 'box', mirrorLook: TRIM, seats: [-0.06, 0.78], fin: false, aerial: true, rearWiper: true, name: '1.3 L', strip: [0.52, 0.028], sideGlass: 0.24,
  extra(k, on, s) { bar(k, on, s, -1, { y: 0.47, h: 0.07, out: 0.055 }); bar(k, on, s, 1, { y: 0.47, h: 0.07, out: 0.05 }) },
})

/** Saloon of around 1990: long flat bonnet, upright glass, chrome only where it had to be */
export const boxSaloon = build({
  length: 4.6, width: 1.72, height: 1.41, axles: [-1.45, 1.3], wheel: { r: 0.312, w: 0.195, rim: 0.198, style: 'ten' },
  sill: 0.19, clad: 0.21,
  top: bend([[-2.3, 0.79], [-2.24, 0.83, 0.04], [-1.05, 0.935, 0.25], [-0.3, 0.9, 0.3], [1.3, 0.935, 0.3], [2.1, 0.93, 0.2], [2.3, 0.915]]), crown: 0.035,
  plan: bend([[-2.3, 0.79], [-1.6, 0.84, 0.35], [0, 0.86, 0.8], [1.5, 0.852, 0.4], [2.3, 0.79]]),
  sec: bend([[0.18, -0.05], [0.32, -0.012, 0.05], [0.5, 0, 0.08], [0.78, -0.006, 0.08], [0.95, -0.04]]),
  nose: bend([[0.18, 0.13], [0.32, 0.03, 0.04], [0.55, 0, 0.03], [0.585, 0.045, 0.02], [0.85, 0.085]]), tail: bend([[0.18, 0.13], [0.34, 0.03, 0.04], [0.55, 0, 0.03], [0.585, 0.04, 0.02], [0.95, 0.06]]),
  bowF: [0.05, 0.09], bowR: [0.04, 0.07], kc: 0.11, kt: 0.035,
  crease: { y: bend([[-1.9, 0.755], [2.1, 0.79]]), slope: 0.2, r: 0.004, from: -2.2, to: 2.6, under: 0.006 }, ridge: [0.3, 0.014],
  cab: {
    ws: bend([[0.82, -1.18], [0.94, -1.0, 0.07], [1.35, -0.4, 0.08], [1.43, -0.15]]), bow: 0.17,
    back: bend([[0.82, 1.6], [0.95, 1.5, 0.08], [1.33, 1.03, 0.08], [1.43, 0.8]]), bowBack: 0.14,
    roof: bend([[-0.6, 1.36], [-0.05, 1.404, 0.35], [0.7, 1.404, 0.5], [1.4, 1.34]]), crown: 0.075,
    side: bend([[-1.15, 0.715], [-0.3, 0.765, 0.4], [0.9, 0.762, 0.5], [1.7, 0.69]]), lean: bend([[0.9, 0], [1.12, -0.055, 0.1], [1.41, -0.17]]), ks: 0.07, kr: 0.08, join: 0.035,
  },
  frame: { cabF: -0.36, cabR: 0.94, cabTop: 1.2, belt: 0.915 },
  dlo: [[-0.88, 0.927, 0.02], [-0.36, 1.29, 0.05], [0.2, 1.33, 0.25], [0.72, 1.322, 0.1], [0.94, 1.27, 0.06], [1.24, 0.95, 0.04]], pillars: [[0.17, 0.18, 0.038], [0.88, 0.84, 0.014]], chrome: true, door: { a: -0.95, b: [0.17, 0.18], c: 1.0, up: 0.03 },
  ws: [[0.65, 0.935], [0.56, 1.325]], rw: [[0.59, 0.985], [0.53, 1.31]],
  bonnet: [[0.74, -2.18], [0.73, -1.1]], lip: () => 0.79, gaps: [lid(0.66, 1.52, 0.6)],
  lampF: [[0.4, 0.775], [0.4, 0.615], [0.86, 0.615], [0.9, 0.775]], lamp: 'halogen', guide: 'none', lampR: [[0.36, 0.84], [0.36, 0.665], [0.95, 0.665], [0.97, 0.84]], tailLamp: 'old',
  grilles: [{ poly: [[0.3, 0.62], [0.33, 0.775]], bars: 7, frame: CHROME, deep: 0.03 }, { poly: [[0.46, 0.27], [0.5, 0.37]], bars: 1 }],
  bumper: [0.6, 0.6], plateF: 0.48, plateOut: 0.026, plateR: 0.74, handles: [[0.01, 0.8], [0.78, 0.805]], handle: 'flap', handleLook: GLOSS, mirror: [-0.8, 0.935], seats: [-0.13, 0.72], fin: false, aerial: true, name: '2.0 i', strip: [0.55, 0.03], sideGlass: 0.26, exhaust: 0.5,
  extra(k, on, s) { bar(k, on, s, -1, { y: 0.5, h: 0.05, out: 0.022, line: CHROME }); bar(k, on, s, 1, { y: 0.51, h: 0.045, out: 0.022, line: CHROME }) },
})

/** Square estate that carried every family and its dog */
export const boxEstate = build({
  length: 4.78, width: 1.75, height: 1.46, axles: [-1.55, 1.2], wheel: { r: 0.316, w: 0.19, rim: 0.198, style: 'ten' },
  sill: 0.2, clad: undefined,
  top: bend([[-2.39, 0.84], [-2.34, 0.87, 0.03], [-1.1, 0.95, 0.2], [-0.3, 0.92, 0.3], [2.39, 0.94]]), crown: 0.03,
  plan: bend([[-2.39, 0.82], [-1.7, 0.86, 0.3], [0, 0.875, 0.8], [1.6, 0.87, 0.4], [2.39, 0.835]]),
  sec: bend([[0.18, -0.05], [0.34, -0.012, 0.04], [0.52, 0, 0.05], [0.8, -0.006, 0.06], [0.97, -0.035]]),
  nose: bend([[0.18, 0.16], [0.34, 0.05, 0.04], [0.56, 0.03, 0.03], [0.88, 0.05]]), tail: bend([[0.18, 0.16], [0.36, 0.05, 0.04], [0.58, 0.02, 0.04], [0.97, 0.05]]),
  bowF: [0.025, 0.04], bowR: [0.02, 0.025], kc: 0.06, kt: 0.028,
  crease: { y: bend([[-1.9, 0.79], [2.1, 0.8]]), slope: 0.14, r: 0.004, from: -2.3, to: 2.6, under: 0.005 },
  cab: {
    ws: bend([[0.84, -1.22], [0.96, -1.06, 0.06], [1.39, -0.44, 0.06], [1.47, -0.2]]), bow: 0.13,
    back: bend([[0.84, 2.33], [0.98, 2.3, 0.06], [1.38, 2.12, 0.08], [1.47, 2.0]]), bowBack: 0.05,
    roof: bend([[-0.7, 1.405], [-0.1, 1.448, 0.3], [1, 1.455, 0.5], [2.3, 1.425]]), crown: 0.055,
    side: bend([[-1.2, 0.745], [-0.3, 0.79, 0.3], [1, 0.79, 0.5], [2.35, 0.765]]), lean: bend([[0.94, 0], [1.14, -0.045, 0.1], [1.46, -0.15]]), ks: 0.055, kr: 0.065, join: 0.03,
  },
  frame: { cabF: -0.4, cabR: 1.9, cabTop: 1.25, belt: 0.93 },
  dlo: [[-0.92, 0.943, 0.02], [-0.39, 1.345, 0.04], [0.2, 1.378, 0.2], [1.6, 1.38, 0.1], [1.98, 1.355, 0.04], [2.1, 0.96, 0.03]], pillars: [[0.1, 0.11, 0.038], [0.98, 0.94, 0.036]], frameLook: TRIM, chrome: true, door: { a: -1.0, b: [0.1, 0.11], c: 1.02, up: 0.028 },
  ws: [[0.69, 0.95], [0.61, 1.375]], rw: [[0.66, 0.99], [0.61, 1.36]],
  bonnet: [[0.79, -2.3], [0.77, -1.15]], lip: () => 0.835, boot: [[0.62, 0.56], [0.7, 0.96, 0.03], [0.64, 1.395, 0.03]],
  lampF: [[0.42, 0.8], [0.42, 0.64], [0.9, 0.64], [0.9, 0.8]], lamp: 'old', lampR: [[0.74, 0.93], [0.74, 0.6], [0.95, 0.6], [0.95, 0.93]], tailLamp: 'old',
  grilles: [{ poly: [[0.4, 0.645], [0.4, 0.8]], slats: 13, frame: CHROME, deep: 0.03 }],
  plateF: 0.5, plateOut: 0.066, plateR: 0.76, handles: [[-0.06, 0.835], [0.82, 0.835]], handle: 'flap', handleLook: CHROME, mirror: [-0.84, 0.95], mirrorStyle: 'box', mirrorLook: TRIM, seats: [-0.2, 0.62], fin: false, aerial: true, rails: true, rearWiper: true, name: 'GL', sideGlass: 0.24, exhaust: 0.55, seatLook: { color: 0x6d5a44, rough: 0.95, fx: 'cloth', ao: 0.6 },
  extra(k, on, s) { bar(k, on, s, -1, { y: 0.51, h: 0.07, out: 0.06, line: CHROME }); bar(k, on, s, 1, { y: 0.49, h: 0.07, out: 0.065, line: CHROME }); trimLine(k, on, 0.56, -1.9, 2.0, FADED, 0.022) },
})

/** Upright four-wheel drive: flat glass, flat sides, a wheel on the back door */
export const offroader = build({
  length: 4.42, width: 1.8, height: 1.93, axles: [-1.42, 1.36], wheel: { r: 0.385, w: 0.245, rim: 0.215, style: 'five' }, arch: 3.4, archGap: 1.17, archTrim: 0.07,
  sill: 0.38, clad: 0.46,
  top: bend([[-2.21, 1.13], [-2.17, 1.155, 0.03], [-1.1, 1.2, 0.2], [-0.3, 1.17, 0.2], [2.21, 1.19]]), crown: 0.012,
  plan: bend([[-2.21, 0.8], [-1.7, 0.81, 0.3], [2.21, 0.81]]),
  sec: bend([[0.3, -0.03], [0.48, 0, 0.04], [0.9, 0, 0.1], [1.2, -0.012]]),
  nose: bend([[0.3, 0.06], [0.5, 0.03, 0.05], [0.7, 0.02, 0.05], [1.2, 0.04]]), tail: bend([[0.3, 0.05], [0.5, 0.02, 0.04], [1.2, 0.03]]),
  bowF: [0.02, 0.02], bowR: [0.01, 0.01], kc: 0.045, kt: 0.03, flare: 0.004,
  crease: { y: bend([[-1.9, 1.06], [2.1, 1.07]]), slope: 0.08, r: 0.004, from: -2.3, to: 2.6, under: 0.012 }, ridge: [0.55, 0.03],
  cab: {
    ws: bend([[1.05, -0.96], [1.2, -0.9, 0.06], [1.82, -0.6, 0.05], [1.94, -0.45]]), bow: 0.05,
    back: bend([[1.05, 2.18], [1.2, 2.17, 0.06], [1.82, 2.09, 0.06], [1.94, 2.02]]), bowBack: 0.015,
    roof: bend([[-0.8, 1.88], [-0.4, 1.915, 0.3], [1, 1.928, 0.5], [2.2, 1.9]]), crown: 0.045,
    side: bend([[-1.0, 0.765], [-0.4, 0.78, 0.2], [2.2, 0.778]]), lean: bend([[1.2, 0], [1.4, -0.018, 0.1], [1.93, -0.085]]), ks: 0.05, kr: 0.055, join: 0.02,
  },
  frame: { cabF: -0.62, cabR: 1.95, cabTop: 1.7, belt: 1.18 },
  dlo: [[-0.82, 1.215, 0.025], [-0.62, 1.8, 0.03], [0.2, 1.815, 0.2], [1.86, 1.805, 0.035], [1.92, 1.215, 0.03]], pillars: [[0.05, 0.05, 0.05], [0.98, 0.98, 0.055]], frameLook: TRIM, door: { a: -0.88, b: [0.05, 0.05], c: 0.98, up: 0.035, low: 0.5 },
  ws: [[0.71, 1.225], [0.66, 1.8]], rw: [[0.62, 1.28], [0.6, 1.76]],
  bonnet: [[0.7, -2.12], [0.7, -1.02]], lip: () => 1.125, boot: [[0.67, 0.66], [0.69, 1.2, 0.03], [0.64, 1.84, 0.03]],
  lampF: [[0.535, 1.0], [0.52, 0.96], [0.52, 0.86], [0.56, 0.81], [0.68, 0.81], [0.72, 0.86], [0.72, 0.96], [0.68, 1.01]], lamp: 'round', lampR: [[0.72, 0.86], [0.72, 0.6], [0.83, 0.6], [0.83, 0.86]], tailLamp: 'old',
  grilles: [{ poly: [[0.44, 0.8], [0.44, 1.02]], slats: 7, frame: GLOSS, deep: 0.05 }, { poly: [[0.36, 0.5], [0.36, 0.56]], fill: SHUT }],
  bumper: [0.66, 0.62], flap: false, plateF: 0.6, plateOut: 0.082, plateR: 0.57, handles: [[-0.1, 1.105], [0.83, 1.105]], handle: 'flap', handleLook: TRIM, mirror: [-0.74, 1.24], mirrorStyle: 'box', mirrorLook: TRIM, seats: [-0.2, 0.68], fin: false, aerial: true, sideGlass: 0.4,
  extra(k, on, s, near) {
    bar(k, on, s, -1, { y: 0.6, h: 0.09, out: 0.08, look: FADED }); bar(k, on, s, 1, { y: 0.57, h: 0.07, out: 0.06, look: FADED })
    // Spare wheel in a hard cover, steps, indicators on the wings, gutters, ladder
    const z = on.back(0, 1.1).z
    k.lathe([[0.35, 0], [0.375, 0.02], [0.37, 0.15], [0.33, 0.185], [0.2, 0.2], [0.02, 0.2]], { paint: true, rough: 0.4 }, turned(0.1, 1.06, z + 0.01), 36)
    k.lathe([[0.376, 0.01], [0.386, 0.03], [0.386, 0.13], [0.378, 0.15]], GLOSS, turned(0.1, 1.06, z + 0.01), 36)
    k.both((f) => {
      f.box(0.2, 0.045, 1.55, 0.012, FADED, 0.83, 0.4, -0.02)
      if (near) for (const i of range(9)) f.box(0.13, 0.006, 0.02, 0.002, TRIM, 0.85, 0.426, -0.66 + i * 0.16)
      const w = on.top(0.6, -1.9); f.box(0.09, 0.05, 0.16, 0.015, { color: 0xb0560f, rough: 0.2, fx: 'lens' }, 0.7, w.y + 0.02, -1.98)
      f.sweep(steps(-0.55, 2.0, near ? 12 : 4).map((z) => { const p = on.side(z, 1.835); return [p.x + 0.006, 1.835, z] as V3 }), [[-0.006, -0.01], [0.01, -0.008], [0.012, 0.006], [-0.006, 0.008]], FADED)
    })
    if (near) for (const y of steps(0.7, 1.75, 5)) k.rod([-0.76, y, z + 0.06], [-0.5, y, z + 0.06], 0.011, FADED, 6)
    if (near) for (const x of [-0.76, -0.5]) k.tube([[x, 0.62, z], [x, 0.66, z + 0.06], [x, 1.78, z + 0.05], [x, 1.86, z - 0.02]], 0.012, FADED, 14, 6)
  },
})
const turned = (x: number, y: number, z: number) => move(x, y, z, Math.PI / 2)
