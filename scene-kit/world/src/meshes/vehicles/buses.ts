import * as THREE from 'three'
import { bend, blob, range, smax, smin, smooth, steps } from './curves'
import { enamel } from './car'
import { arm, type CoachSpec, type Hits, type Pane } from './coach'
import { move, type Form, type Look, type Tri, type V3 } from './form'
import { onto } from './fittings'
import { country, printPlane, word } from './prints'
import { shell, sink, split, type Area, type Cut, type Field } from './shell'
import { CHROME, DARK, GLOSS, TRIM } from './wheel'

const RED = 0x8c0a0c, AMBER = 0xb0560f, CLEAR = 0xc4c8c9, FELGE: Look = { color: 0xa9acae, rough: 0.4, metal: 0.6 }
const below = (y: number): Cut => (p) => p.y - y
const band = (y0: number, y1: number, k = 0): Cut[] => [(p) => p.y - y1 - p.z * k, (p) => y0 + p.z * k - p.y]
/** Colour that sweeps up over the back */
const sweep = (z: number, k = 0.75): Cut => (p) => z + (p.y - 1) * k - p.z
const posts = (a: number, b: number, n: number) => steps(a, b, n).slice(1, -1)
const words = (k: Form, on: Hits, text: string, z: number, y: number, h: number, color: string) => { const p = word(text, color, { h: 56 }); for (const e of [1, -1]) { const q = on.side(z, y, e); k.add(printPlane(p, h), { fx: 'print', color: 0xffffff, rough: 0.4 }, onto({ ...q, ny: 0 }, 0.004)) } }

/* Colours and a destination for the town buses of each country. */
type Town = [body: number, second: number, text: string, cuts?: Area[]]
const TOWNS: Record<string, Town> = {
  ke: [0xe9e7df, 0x1f6b4a, '33 CITY CENTRE', [band(0.9, 0.99)]],
  nl: [0xe6e7e4, 0x1c4d96, '22 MUIDERPOORT', [sweep(3.3)]], de: [0xefb300, 0xefb300, '100 ALEXANDERPL.'], fr: [0xe7e9e4, 0x57a893, '69 CHAMP DE MARS', [below(0.98), sweep(4.2)]], it: [0x9c1a21, 0x54585c, '64 TERMINI', [below(0.62)]],
  es: [0xb3202a, 0xe7e6e1, 'V15 BARCELONETA', [(p) => 2.62 - p.y]], gr: [0xe6e8e8, 0x1c5fa8, '040 ΣΥΝΤΑΓΜΑ', [below(0.9), sweep(3.6)]], tr: [0xd8dbdb, 0x1a7f9c, '28 BEŞİKTAŞ', [below(0.95), sweep(2.9)]],
  jp: [0xe6e7da, 0x2f8f56, '都01 渋谷駅', [band(0.77, 0.95)]], in: [0x17733a, 0xe3b21b, '534 ANAND VIHAR', [band(0.9, 0.99)]], th: [0xe9e2cc, 0xb02029, '15 สีลม SILOM', [below(1.0)]],
  ae: [0xe8e8e3, 0xb9222c, '8 GOLD SOUQ', [below(0.72), sweep(4.4)]], mx: [0xa81d25, 0xe5e4df, '1 INSURGENTES', [(p) => 2.62 - p.y]], br: [0xe7e5dc, 0x1b4b97, '474 COPACABANA', [below(0.94), sweep(3.2)]], cn: [0xb8232b, 0xe9e7e0, '1 天安门', [band(0.77, 0.87)]],
}

/** Low-floor bus of twelve metres, as every European town has them */
export function busCity(): CoachSpec {
  const [body, second, text, cuts = []] = TOWNS[country()] ?? TOWNS.nl
  return {
    length: 12, width: 2.55, height: 2.98, axles: [-3.3, 2.62], wheel: { r: 0.48, w: 0.29, rim: 0.29, style: 'holes', look: FELGE }, dual: true, sill: 0.3,
    kc: 0.24, kr: 0.2, nose: bend([[0.3, 0.05], [0.55, 0, 0.1], [1.0, 0.015, 0.2], [2.5, 0.15, 0.4], [3.0, 0.27]]), bow: 0.04, tail: bend([[0.3, 0.06], [0.6, 0, 0.1], [2.2, 0.03, 0.3], [3.0, 0.1]]), bowR: 0.02, crown: 0.035, lean: bend([[0.3, -0.03], [0.6, 0, 0.1], [1.0, 0, 0.2], [3.0, -0.07]]),
    ws: [[1.09, 0.98], [1.06, 2.36]], mask: [[1.15, 0.9], [1.11, 2.82]], rw: [[0.98, 1.42], [0.98, 2.3]],
    panes: [
      { at: [-5.55, -4.4, 0.36, 2.4], side: 1, door: true }, { at: [-0.85, 0.45, 0.36, 2.4], side: 1, door: true },
      { at: [-4.22, -1.05, 1.02, 2.42], side: 1, posts: posts(-4.22, -1.05, 2) }, { at: [0.65, 5.5, 1.02, 2.42], side: 1, posts: posts(0.65, 5.5, 3) },
      { at: [-5.35, -4.45, 1.12, 2.42], side: -1 }, { at: [-4.3, 5.5, 1.02, 2.42], side: -1, posts: posts(-4.3, 5.5, 6) },
    ],
    paint: enamel(body), livery: cuts.map((c) => [c, enamel(second)] as [Area, Look]), clad: 0.36,
    lampF: [[0.8, 0.84], [0.82, 0.64], [1.14, 0.62], [1.34, 0.74], [1.3, 0.9]], guide: 'high', lampR: [[1.06, 1.16, RED], [1.06, 1.0, AMBER], [1.06, 0.84, RED]], seams: [-2.2, 1.6, 4.1],
    floors: [{ y: 0.38, from: -4.1, to: 1.6 }, { y: 0.62, from: 1.9, to: 5.3 }], sign: { text, y: 2.62, w: 1.6, h: 0.23 }, plateF: 0.5, plateR: 0.66, tint: 0.5,
    extra(k, on, near, kerb) {
      arm(k, on, 2.36, { out: 0.24, fwd: 0.3 })
      // Unit on the roof, vents, wiper, sign over the door, grilles at the back
      k.box(1.86, 0.26, 2.7, 0.08, { color: 0xd9dbd9, rough: 0.5 }, 0, 3.06, -1.4).box(1.7, 0.2, 1.6, 0.07, { color: 0xd9dbd9, rough: 0.5 }, 0, 3.04, 3.4)
      if (near) {
        for (const i of range(6)) k.box(1.4, 0.03, 0.03, 0.004, { ...TRIM, ao: 0.5 }, 0, 3.19, -2.4 + i * 0.12)
        for (const i of range(9)) k.box(1.5, 0.02, 0.02, 0.004, { ...TRIM, ao: 0.4 }, 0, 0.95 + i * 0.045, on.back(0, 0.95 + i * 0.045).z + 0.002)
      }
      wipers(k, on, 1.0, [[-0.1, 0.85], [-0.95, 0.0]])
      const p = on.side(-4.0, 2.2, kerb), t = word(text, '#ffb038', { bg: '#0b0a08', h: 40, weight: 700 }); k.add(printPlane(t, 0.14, 0.9), { fx: 'print', color: 0xffffff, rough: 0.2, glow: 0.4 }, onto({ ...p, z: -3.6, ny: 0 }, 0.004))
    },
  }
}
function wipers(k: Form, on: Hits, y: number, at: [number, number][]) {
  for (const [x0, x1] of at) { const path = steps(0, 1, 5).map((t) => { const x = x0 + (x1 - x0) * t, h = y + 0.06 + 0.03 * t, p = on.front(x, h); return [x, h, p.z - 0.014] as V3 }); k.sweep(path, [[-0.004, -0.012], [0.004, -0.012], [0.004, 0.012], [-0.004, 0.012]], TRIM); const p = on.front(x0, y - 0.03); k.sweep([[x0, y - 0.05, p.z - 0.012], [(x0 + x1) / 2, y + 0.09, p.z - 0.024]], [[-0.012, -0.005], [0.012, -0.005], [0.012, 0.005], [-0.012, 0.005]], TRIM) }
}

/** Red double-decker with round corners */
export const busGb = (): CoachSpec => ({
  length: 10.9, width: 2.52, height: 4.38, axles: [-2.9, 2.65], wheel: { r: 0.48, w: 0.29, rim: 0.29, style: 'dish', look: { color: 0x8c8f92, rough: 0.4, metal: 0.5 } }, dual: true, sill: 0.28,
  kc: 0.42, kr: 0.34, nose: bend([[0.3, 0.04], [0.5, 0, 0.1], [1.1, 0.01, 0.2], [2.4, 0.14, 0.4], [3.6, 0.27, 0.4], [4.4, 0.5]]), bow: 0.06, tail: bend([[0.3, 0.04], [0.6, 0, 0.1], [2.6, 0.04, 0.5], [4.4, 0.22]]), bowR: 0.05, crown: 0.05, lean: bend([[0.3, -0.03], [0.55, 0, 0.1], [2.4, -0.015, 0.4], [4.4, -0.1]]),
  ws: [[1.06, 1.02], [1.08, 2.26]], rw: [[0.6, 1.45], [0.6, 2.05]], upper: [[1.02, 2.9], [1.0, 3.72]], mask: [[1.12, 0.94], [1.14, 2.34]],
  panes: [
    { at: [-4.95, -3.85, 0.34, 2.28], side: 1, door: true }, { at: [-0.95, 0.3, 0.34, 2.28], side: 1, door: true }, { at: [-3.62, -1.15, 1.16, 2.16], side: 1, posts: posts(-3.62, -1.15, 2) }, { at: [0.52, 4.5, 1.16, 2.16], side: 1, posts: posts(0.52, 4.5, 3) },
    { at: [-4.8, -3.8, 1.12, 2.2], side: -1 }, { at: [-3.62, 3.9, 1.16, 2.16], side: -1, posts: posts(-3.62, 3.9, 5) },
    { at: [-4.75, 4.75, 2.84, 3.7], posts: posts(-4.75, 4.75, 7) },
  ],
  paint: enamel(0xa80f14), livery: [[below(0.5), enamel(0x4e0a0d)]], lampF: [[0.72, 0.8], [0.74, 0.62], [1.02, 0.6], [1.2, 0.7], [1.18, 0.86]], guide: 'hook', lampR: [[1.0, 1.2, RED], [1.0, 1.05, AMBER], [1.0, 0.9, RED]], seams: [-2.1, 1.7, 3.6],
  floors: [{ y: 0.36, from: -3.6, to: 1.6 }, { y: 0.55, from: 1.9, to: 4.6 }, { y: 2.32, from: -4.7, to: 4.6 }], seat: 0x6b1f2c, poles: 0xc9a21a, sign: { text: '38  VICTORIA', y: 2.55, w: 1.6, h: 0.27, color: '#f2f0e6' }, plateF: 0.44, plateR: 0.6, tint: 0.4,
  extra(k, on, near) {
    arm(k, on, 2.2, { out: 0.2, fwd: 0.26 }); wipers(k, on, 1.04, [[0.05, 0.85], [-0.8, 0.0]])
    k.both((f) => f.sweep(steps(-4.6, 4.7, near ? 14 : 4).map((z) => { const p = on.side(z, 2.5); return [p.x + 0.002, 2.5, z] as V3 }), [[-0.004, -0.016], [0.004, -0.014], [0.004, 0.014], [-0.004, 0.016]], enamel(0xd8d3c4)))
    words(k, on, 'CITY BUSES', 0.6, 2.4, 0.12, '#e9e5d8')
    const b = on.back(0, 2.48), t = word('38', '#f2f0e6', { bg: '#0b0a08', h: 56 }); k.add(printPlane(t, 0.22), { fx: 'print', color: 0xffffff, rough: 0.3, glow: 0.3 }, onto(b, 0.004))
  },
})

/** American city bus: square, high off the road, bicycle rack in front */
export const busUs = (): CoachSpec => ({
  length: 12.2, width: 2.59, height: 3.02, axles: [-3.55, 2.85], wheel: { r: 0.5, w: 0.3, rim: 0.29, style: 'holes', look: { color: 0xc3c5c7, rough: 0.3, metal: 0.85 } }, dual: true, sill: 0.34,
  kc: 0.16, kr: 0.2, nose: bend([[0.3, 0.02], [0.8, 0, 0.1], [1.15, 0.02, 0.1], [2.5, 0.2, 0.2], [3.0, 0.27]]), bow: 0.02, tail: bend([[0.3, 0.02], [3.0, 0.03]]), bowR: 0.006, crown: 0.035, lean: bend([[0.3, -0.01], [1.2, 0, 0.3], [3.0, -0.07]]),
  ws: [[1.14, 1.2], [1.12, 2.38]], mask: [[1.19, 1.14], [1.17, 2.82]],
  panes: [
    { at: [-5.8, -4.72, 0.42, 2.42], side: 1, door: true }, { at: [0.75, 1.95, 0.42, 2.42], side: 1, door: true }, { at: [-4.45, 0.55, 1.3, 2.34], side: 1, posts: posts(-4.45, 0.55, 4) }, { at: [2.15, 5.3, 1.3, 2.34], side: 1, posts: posts(2.15, 5.3, 3) },
    { at: [-5.6, -4.6, 1.3, 2.34], side: -1 }, { at: [-4.45, 5.3, 1.3, 2.34], side: -1, posts: posts(-4.45, 5.3, 8) },
  ],
  paint: enamel(0xe4e6e6), livery: [[band(0.95, 1.15), enamel(0x17428f)], [below(0.62), enamel(0x17428f)]],
  lampF: [[0.74, 0.92], [0.74, 0.74], [1.14, 0.74], [1.14, 0.92]], lamp: 'halogen', guide: 'none', lampR: [[1.1, 1.5, RED], [1.1, 1.34, AMBER], [1.1, 1.18, RED], [1.1, 1.02, CLEAR]], seams: [-2.4, -0.9, 3.9],
  floors: [{ y: 0.42, from: -4.3, to: 2.0 }, { y: 0.9, from: 2.2, to: 5.4 }], seat: 0x2c4d86, sign: { text: 'M42  CROSSTOWN', y: 2.62, w: 1.7, h: 0.23 }, plateF: undefined, plateR: 0.72, plates: 'trade', tint: 0.56,
  extra(k, on, near) {
    arm(k, on, 2.1, { out: 0.26, fwd: 0.28 }); wipers(k, on, 1.22, [[0.1, 0.9], [-0.1, -0.9]])
    const z = on.front(0, 0.55).z, b = on.back(0, 1).z
    k.box(2.5, 0.24, 0.12, 0.03, TRIM, 0, 0.5, z - 0.03).box(2.5, 0.22, 0.1, 0.03, TRIM, 0, 0.5, b + 0.03).box(1.9, 0.24, 3.0, 0.07, { color: 0xd5d8d9, rough: 0.5 }, 0, 3.08, 3.6).box(1.5, 0.2, 1.4, 0.06, { color: 0xd5d8d9, rough: 0.5 }, 0, 3.05, -2)
    const RACK: Look = { color: 0x2a2b2d, rough: 0.5, metal: 0.4 }
    for (const y of [0.62, 0.86]) k.tube([[-0.8, 0.6, z - 0.08], [-0.8, y, z - 0.16], [0.8, y, z - 0.16], [0.8, 0.6, z - 0.08]], 0.017, RACK, 16, 6)
    if (near) { for (const x of [-0.5, 0, 0.5]) k.rod([x, 0.62, z - 0.16], [x, 0.86, z - 0.16], 0.012, RACK, 6); for (const i of range(12)) k.box(1.7, 0.022, 0.02, 0.004, { ...TRIM, ao: 0.4 }, 0, 0.9 + i * 0.05, b + 0.002) }
    k.box(1.3, 0.3, 0.02, 0.008, GLOSS, 0, 2.3, b + 0.006); const t = word('M42', '#ffb038', { bg: '#0b0a08', h: 56 }); k.add(printPlane(t, 0.2), { fx: 'print', color: 0xffffff, rough: 0.3, glow: 0.4 }, move(0, 2.3, b + 0.02))
  },
})

/** Yellow school bus with a bonnet */
export const busSchool = (): CoachSpec => {
  const YELLOW = enamel(0xf0a000), zn = -5.35, W = 2.4
  // Bonnet with wings over the wheels
  const bonnet: Field = (x, y, z) => { const a = Math.abs(x), q = x * x, side = a - 0.8 - 0.1 * smooth(-5.2, -3.8, z), top = y - 1.54 + 0.16 * q + (-3.75 - z) * 0.1, front = zn + 0.16 * q + 0.05 * Math.max(0, y - 0.9) - z; const r = Math.hypot(y - 0.55, z + 4.3) - 0.66, wing = smax(r, a - 1.13, 0.1); return smin(smax(smax(side, front, 0.2), smax(top, z + 3.4, 0.05), 0.16), Math.max(wing, z + 3.4), 0.12) }
  const front = (k: Form, near: boolean) => k.both((f) => {
    let T: Tri[] = shell(bonnet, { w: 0.5, zf: zn + 0.55, zr: -3.8, top: 1.1, corner: near ? 8 : 3, rows: () => steps(0.58, 1.1, near ? 7 : 2), roll: () => steps(0, Math.PI / 2, near ? 9 : 4).slice(1, -1), xs: steps(0, 0.5, near ? 4 : 1), zs: steps(zn + 0.55, -3.8, near ? 12 : 4) }).filter((t) => t.some((p) => p.z < -3.72))
    T = split(T, (p) => Math.hypot(p.z + 4.3, Math.max(0, p.y - 0.49)) - 0.565, bonnet)[1]
    const d = blob([[-0.46, 0.92], [0.46, 0.92], [0.44, 1.32], [-0.44, 1.32]], 0.04), [g, rest] = split(T, (p) => (p.nz < -0.4 ? d(p.x, p.y) : 1), bonnet), { floor, walls } = sink(g, 0.05, [0, 0, 1])
    f.sheet(floor, { color: 0x101112, rough: 0.6, fx: 'mesh', ao: 0.5 }).sheet(walls.filter((w) => w.some((p) => p.x > 1e-4)), { ...TRIM, ao: 0.5 }).sheet(rest, YELLOW)
    const rim = steps(0, Math.PI, near ? 18 : 7).map((t) => [Math.cos(t) * 0.565, 0.49 + Math.sin(t) * 0.565]); f.skin([rim.map(([z, y]) => [1.1, y, z - 4.3] as V3), rim.map(([z, y]) => [0.62, y, z - 4.3] as V3)], { ...DARK, ao: 0.3 })
  })
  const windows: Pane[] = [{ at: [-2.62, 5.42, 1.7, 2.36], r: 0.05, posts: posts(-2.62, 5.42, 11), painted: 0.05, frame: { color: 0x26282a, rough: 0.5 } }]
  return {
    length: 10.7, width: W, height: 2.95, front: -3.75, axles: [-4.3, 2.3], wheel: { r: 0.48, w: 0.27, rim: 0.28, style: 'holes', look: { color: 0x1c1d1f, rough: 0.5 } }, dual: true, sill: 0.56,
    kc: 0.14, kr: 0.36, nose: bend([[0.5, 0], [1.5, 0, 0.1], [2.4, 0.1, 0.2], [2.95, 0.2]]), bow: 0.03, tail: bend([[0.5, 0], [2.95, 0.05]]), bowR: 0.02, crown: 0.09, lean: bend([[0.5, 0], [1.6, 0, 0.3], [2.95, -0.09]]),
    ws: [[1.0, 1.56], [0.98, 2.34]], rw: [[0.42, 1.65], [0.42, 2.3]],
    panes: [{ at: [-3.55, -2.78, 0.62, 2.4], side: 1, door: true, frame: { color: 0x17181a, rough: 0.4 } }, { at: [-3.45, -2.8, 1.62, 2.36], side: -1 }, ...windows],
    paint: YELLOW, lampR: [[0.98, 1.42, RED], [0.98, 1.22, AMBER], [0.8, 2.62, RED], [0.6, 2.62, AMBER]], floors: [{ y: 0.98, from: -2.6, to: 5.1, pitch: 0.7 }], seat: 0x3c4a35, plateR: 0.86, plates: 'trade', tint: 0.4,
    extra(k, on, near, kerb) {
      front(k, near); k.box(1.3, 0.3, 1.5, 0.02, DARK, 0, 0.62, -4.45).rod([-0.95, 0.48, -4.3], [0.95, 0.48, -4.3], 0.06, DARK, 8)
      const BLACK: Look = { color: 0x111214, rough: 0.4 }
      // Rub rails, bumpers, lamps, signs, warning lamps, stop sign, cones of the mirrors
      k.both((f) => {
        for (const y of [0.98, 1.24, 1.56]) f.sweep(steps(y > 1.3 ? -3.4 : -2.7, 5.25, near ? 12 : 4).map((z) => { const p = on.side(z, y); return [p.x + 0.002, y, z] as V3 }), [[-0.004, -0.035], [0.012, -0.02], [0.012, 0.02], [-0.004, 0.035]], BLACK)
        f.disc(0.1, { fx: 'flute', color: CLEAR, rough: 0.2, metal: 0.8 }, [0.66, 1.05, zn + 0.045], [0.05, 0, -1], 20).disc(0.055, { fx: 'lens', color: AMBER, rough: 0.2 }, [0.66, 1.24, zn + 0.05], [0.05, 0, -1], 14).disc(0.12, CHROME, [0.66, 1.05, zn + 0.05], [0.05, 0, -1], 20, 0.1)
        const p = on.front(0.78, 2.62); for (const [x, c] of [[0.86, 0x9a0d0f], [0.62, AMBER]] as const) f.box(0.2, 0.2, 0.03, 0.01, BLACK, x, 2.62, p.z + 0.01).disc(0.07, { fx: 'lens', color: c, rough: 0.2 }, [x, 2.62, p.z - 0.008], [0, 0, -1], 16)
        f.tube([[0.72, 1.45, -5.0], [1.02, 1.7, -5.15], [1.14, 1.98, -5.0]], 0.014, TRIM, 10, 6).ball(0.13, { ...CHROME, rough: 0.05 }, 1.12, 1.92, -5.02, 1, 1.25, 0.45, 14)
      })
      k.box(2.36, 0.26, 0.08, 0.02, BLACK, 0, 0.68, zn - 0.05).box(2.38, 0.28, 0.08, 0.02, BLACK, 0, 0.66, on.back(0, 0.7).z + 0.05)
      arm(k, on, 2.3, { out: 0.2, fwd: 0.22, h: 0.42 }); wipers(k, on, 1.6, [[0.1, 0.8], [-0.1, -0.8]])
      const t = word('SCHOOL BUS', '#141518', { h: 72, weight: 900, wide: 1 }), a = on.front(0, 2.66), b = on.back(0, 2.62)
      k.add(printPlane(t, 0.17, 0.95), { fx: 'print', color: 0xffffff, rough: 0.4 }, onto(a, 0.004)).add(printPlane(t, 0.17, 0.95), { fx: 'print', color: 0xffffff, rough: 0.4 }, onto(b, 0.004)); words(k, on, 'CITY SCHOOL DISTRICT 12', 1.4, 1.4, 0.13, '#141518')
      const s = on.side(-2.72, 1.42, -kerb); k.add(octagon(near), { color: 0xa31319, rough: 0.4 }, onto({ ...s, ny: 0 }, 0.03)).add(printPlane(word('STOP', '#f3f1ea', { h: 56 }), 0.12), { fx: 'print', color: 0xffffff }, onto({ ...s, ny: 0 }, 0.046))
      k.box(0.86, 1.62, 0.012, 0.004, { ...YELLOW, ao: 0.8 }, 0, 1.72, on.back(0, 1.6).z - 0.002)
    },
    farExtra(k) { k.box(1.66, 0.96, 1.6, 0.14, YELLOW, 0, 1.02, -4.52).box(2.3, 0.24, 0.08, 0, TRIM, 0, 0.68, zn - 0.05).both((f) => f.box(0.34, 0.55, 1.2, 0.12, YELLOW, 0.94, 0.95, -4.35)) },
  }
}
const octagon = (near: boolean) => new THREE.CylinderGeometry(0.23, 0.23, 0.02, near ? 8 : 6, 1).rotateY(Math.PI / 8).rotateX(Math.PI / 2)

/** Step van that brings parcels in American towns */
export const stepVan = (): CoachSpec => ({
  length: 7.1, width: 2.28, height: 2.95, axles: [-2.62, 1.75], wheel: { r: 0.39, w: 0.22, rim: 0.225, style: 'steel', look: { color: 0xc9cbcc, rough: 0.4, metal: 0.4 } }, dual: true, sill: 0.48,
  kc: 0.12, kr: 0.12, nose: bend([[0.45, 0.06], [0.7, 0, 0.06], [1.32, 0.01, 0.08], [1.42, 0.12, 0.08], [2.55, 0.52, 0.2], [2.95, 0.6]]), bow: 0.03, tail: bend([[0.45, 0], [2.95, 0.01]]), bowR: 0.004, crown: 0.03, lean: bend([[0.45, 0], [2.95, -0.03]]),
  ws: [[1.0, 1.48], [0.96, 2.34]], rw: [[0.74, 1.72], [0.74, 2.12]],
  panes: [{ at: [-2.1, -1.26, 0.62, 2.5], door: true, posts: [], frame: { color: 0xbfc2c4, rough: 0.35, metal: 0.8 } }, { at: [-2.96, -2.26, 1.52, 2.3] }],
  paint: enamel(0xe6e6e1), livery: [[band(1.41, 1.55, 0.06), enamel(0x1d6b4f)], [band(1.27, 1.33, 0.06), enamel(0xd98a1c)]],
  lampF: [[0.72, 1.12], [0.72, 0.92], [0.98, 0.92], [0.98, 1.12]], lamp: 'old', lampR: [[0.98, 1.2, RED], [0.98, 1.02, RED], [0.98, 0.84, CLEAR]], seams: [-0.9, 0.35, 2.7], floors: [{ y: 0.72, from: -2.9, to: -1.9, pitch: 9 }], plateF: 0.62, plateR: 0.7, plates: 'trade', tint: 0.5,
  extra(k, on, near) {
    const f = on.front(0, 1.02), b = on.back(0, 1)
    k.box(1.2, 0.24, 0.03, 0.008, { color: 0x15171a, rough: 0.5, fx: 'mesh' }, 0, 1.06, f.z - 0.004).box(2.2, 0.17, 0.12, 0.03, { color: 0x232427, rough: 0.5 }, 0, 0.6, on.front(0, 0.6).z - 0.06).box(2.1, 0.14, 0.34, 0.02, { color: 0x2a2b2d, rough: 0.6 }, 0, 0.52, b.z + 0.15)
    arm(k, on, 2.28, { out: 0.22, fwd: 0.16, h: 0.44 }); wipers(k, on, 1.52, [[0.1, 0.8], [-0.85, -0.12]]); words(k, on, 'PARCEL EXPRESS', 1.0, 1.98, 0.26, '#1d6b4f')
    if (near) { k.box(0.012, 1.9, 0.012, 0, DARK, 0, 1.62, b.z + 0.002).box(0.05, 0.3, 0.04, 0.01, CHROME, 0.1, 1.3, b.z + 0.02).both((g) => { for (const y of [0.9, 1.7, 2.45]) g.box(0.05, 0.12, 0.03, 0.008, CHROME, 1.05, y, b.z + 0.01); for (const x of [0.3, 0.62, 0.94]) g.disc(0.03, { fx: 'lens', color: AMBER, rough: 0.2 }, [x * 0.8, 2.78, on.front(x * 0.8, 2.78).z - 0.004], [0, 0.2, -1], 10) }) }
    k.box(2.02, 0.012, 3.9, 0, { color: 0xd9dcd9, rough: 0.6 }, 0, 2.94, 1.2)
  },
})
