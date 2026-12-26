import * as THREE from 'three'
import { range, steps } from './curves'
import { cycling, spoked } from './bike'
import { passenger } from './driver'
import { Form, move, type Look, type V3 } from './form'
import { CHROME, TRIM } from './wheel'

const enamel = (color: number): Look => ({ color, rough: 0.4, enamel: true })
const STEEL: Look = { color: 0x8d9092, rough: 0.35, metal: 0.8 }, SEAT: Look = { color: 0x8c1a22, rough: 0.55 }, WOOD: Look = { surf: 'wood', color: 0x7a5534, rough: 0.7 }
/** Cycle rickshaw: the front half of a bicycle before a bench for two under a folding hood. */
export function rickshaw(q: number, variant = 0, rolling = false): Form {
  const k = new Form(q), near = q >= 0.5, R = 0.345, zf = -1.02, zr = 0.62, xr = 0.42, FRAME = enamel([0x17663a, 0x8c1c1c, 0x1c4d8c][variant % 3]), HOOD: Look = { fx: 'cloth', color: [0x1f5f9c, 0xc23a26, 0x2b7a45][variant % 3], rough: 0.75 }, TRIMMING = enamel(0xe0b020), n = near ? 14 : 6
  const wheel = (f: Form) => { spoked(f, R, .04, { spokes: 32 }); if (rolling) f.wheel() }
  k.copies(wheel, move(0, R, zf), move(xr, R, zr), move(-xr, R, zr)).rod([-xr, R, zr], [xr, R, zr], 0.016, STEEL, 8)
  const bar = (a: V3, b: V3, r = 0.016, l = FRAME) => k.rod(a, b, r, l, 10)
  // Frame, fork, bars with a bell and a lamp bracket, saddle, pedals, chain
  bar([0, 0.8, -0.8], [0, 0.78, -0.26]); bar([0, 0.72, -0.82], [0, 0.29, -0.4]); bar([0, 0.29, -0.4], [0, 0.88, -0.24]); bar([0, 0.29, -0.4], [0, 0.42, 0.3]); bar([0, 0.78, -0.26], [0, 0.62, 0.2])
  bar([0, 0.68, -0.83], [0, 0.98, -0.76], 0.018)
  const fork = () => k.both((f) => {
    f.tube([[0.02, 0.68, -0.83], [0.05, 0.62, -0.86], [0.05, R, zf]], 0.011, CHROME, 10, 8).tube([[0, 1.0, -0.755], [0.15, 1.04, -0.75], [0.27, 1.02, -0.6], [0.28, 1.0, -0.5]], 0.011, CHROME, 14, 7).rod([0.279, 1.004, -0.52], [0.28, 0.995, -0.41], 0.016, { color: 0x151516, rough: 0.8 }, 8, 0.016, false)
    f.rod([0.05, R + 0.01, zf], [0.03, 0.78, -0.82], 0.005, CHROME, 5)
  })
  k.box(0.2, 0.06, 0.26, 0.028, { color: 0x3a2416, rough: 0.55 }, 0, 0.93, -0.22, 0.05).ball(0.03, CHROME, 0.1, 1.06, -0.74, 1, 0.8, 1, 12)
  if (rolling) {
    k.joint(cycling(k, .29, -.4, .14, [.96, -.22], .17, [.2795, .9995, -.465], zf), fork)
    // Outer pedal rails with an amber reflector just below the shoe. Match the
    // tread height and phase of the rubber blocks made by cycling().
    for (const side of [-1, 1]) k.cycle([side * Math.PI / 2, 0, 0], 'shoe', () => {
      const z = -.4 - .17 * side
      k.box(.017, .024, .085, .004, STEEL, side * .196, .289, z)
      k.box(.004, .011, .055, .002, TRIMMING, side * .205, .289, z)
    })
    for (const x of [-.187, .187]) passenger(k, x, .82, .575, 1.69, 'taxi', .481)
  } else {
    fork()
    for (const s of [1, -1]) k.rod([s * 0.06, 0.29, -0.4], [s * 0.085, 0.29 + s * 0.15, -0.4 - s * 0.07], 0.009, STEEL, 6).box(0.09, 0.022, 0.06, 0.006, TRIM, s * 0.14, 0.29 + s * 0.15, -0.4 - s * 0.07)
  }
  k.add(new THREE.TorusGeometry(0.095, 0.005, 5, near ? 30 : 12).rotateY(Math.PI / 2).translate(0.045, 0.29, -0.4), STEEL).rod([0.045, 0.385, -0.4], [0.045, 0.4, zr], 0.004, TRIM, 4).rod([0.045, 0.195, -0.4], [0.045, 0.3, zr], 0.004, TRIM, 4)
  // Mudguards
  const guard = (x: number, z: number, a0: number, a1: number) => k.skin(steps(a0, a1, near ? 14 : 6).map((a) => [-0.035, 0, 0.035].map((e) => [x + e, R + Math.cos(a) * (R + (e ? 0.02 : 0.028)), z + Math.sin(a) * (R + (e ? 0.02 : 0.028))] as V3)), FRAME, { double: true })
  guard(0, zf, -0.5, 1.5); for (const x of [-xr, xr]) guard(x, zr, -1.35, 1.35)
  // Chassis, foot board, bench and back rest with quilted cover, side panels with painted sheets
  k.both((f) => {
    f.rod([0.3, 0.46, 0.06], [0.3, 0.46, 0.98], 0.014, FRAME, 8).rod([0.3, 0.46, zr], [0.34, R, zr], 0.014, FRAME, 8).rod([0.27, 0.46, 0.1], [0.27, 0.74, 0.3], 0.012, FRAME, 8)
    f.extrude(new THREE.Shape([[-0.24, 0], [0.3, 0], [0.34, 0.34], [0.28, 0.42], [0.02, 0.3], [-0.2, 0.24]].map(([x, y]) => new THREE.Vector2(x, y))), 0.016, 0.004, FRAME, move(0.38, 0.72, 0.6, 0, -Math.PI / 2, 0))
    f.tube([[0.4, 0.98, 0.36], [0.4, 1.02, 0.5], [0.4, 1.06, 0.86]], 0.013, CHROME, 8, 7)
  })
  k.box(0.72, 0.022, 0.36, 0.005, WOOD, 0, 0.47, 0.18).box(0.76, 0.26, 0.5, 0.01, FRAME, 0, 0.6, 0.62).box(0.76, 0.1, 0.48, 0.045, SEAT, 0, 0.77, 0.56).box(0.74, 0.4, 0.09, 0.04, SEAT, 0, 1.0, 0.86, 0.14)
  if (near) { for (const x of steps(-0.28, 0.28, 4)) for (const y of [0.93, 1.07]) k.ball(0.011, TRIMMING, x, y, 0.812 + (y - 1) * 0.14, 1, 1, 0.5, 8); for (const i of range(5)) k.box(0.1, 0.11, 0.003, 0.001, enamel([0xe0b020, 0xd8542a, 0x2f8f6b, 0xe8e2d0, 0xb0306a][i]), -0.28 + i * 0.14, 0.61, 0.873) }
  // Hood on four hoops that fold back
  const hoop = (a: number): V3[] => steps(0, Math.PI, n).map((t) => { const u = -Math.cos(t), h = Math.sin(t) ** 0.55 * 0.78; return [u * 0.43, 1.02 + Math.cos(a) * h, 0.72 + Math.sin(a) * h] as V3 }), H = steps(-0.72, 1.12, near ? 9 : 4).map((a, i) => hoop(a).map(([x, y, z]) => (i % 2 && near ? [x, 1.02 + (y - 1.02) * 0.965, 0.72 + (z - 0.72) * 0.965] : [x, y, z]) as V3))
  k.skin(H, HOOD).skin(H.map((r) => r.map(([x, y, z]) => [x * 0.985, y - 0.008, z] as V3)), { ...HOOD, color: 0x3a3a34, ao: 0.6 }, { flip: true })
  k.tube(H[0], 0.013, TRIMMING, near ? 26 : 8, 6); if (near) for (const i of [2, 4, 6]) k.tube(H[i].map(([x, y, z]) => [x * 0.97, y - 0.016, z] as V3), 0.007, STEEL, 20, 5)
  if (near) for (const i of range(n + 1)) { const p = H[0][i]; if (p[1] > 1.2) k.rod(p, [p[0], p[1] - 0.05, p[2] - 0.005], 0.006, i % 2 ? TRIMMING : enamel(0xd8542a), 5) }
  k.box(0.05, 0.05, 0.012, 0.004, { fx: 'lens', color: 0x8c0a0c, rough: 0.2 }, 0.3, 0.6, 0.888).box(0.05, 0.05, 0.012, 0.004, { fx: 'lens', color: 0x8c0a0c, rough: 0.2 }, -0.3, 0.6, 0.888)
  return k.ground(0.7, 1.9, 0.26, 0.6)
}
export function rickshawFar(variant = 0): Form {
  const k = new Form(0.25), FRAME = enamel([0x17663a, 0x8c1c1c, 0x1c4d8c][variant % 3]), HOOD: Look = { color: [0x1f5f9c, 0xc23a26, 0x2b7a45][variant % 3], rough: 0.75 }
  for (const [x, z] of [[0, -1.02], [0.42, 0.62], [-0.42, 0.62]]) k.add(new THREE.TorusGeometry(0.325, 0.02, 3, 12).rotateY(Math.PI / 2), { color: 0x151516, rough: 0.8 }, move(x, 0.345, z))
  k.rod([0, 0.345, -1.02], [0, 1, -0.76], 0.02, FRAME, 3).rod([0, 0.78, -0.8], [0, 0.6, 0.25], 0.02, FRAME, 3).rod([0, 0.29, -0.4], [0, 0.9, -0.24], 0.02, FRAME, 3).rod([-0.28, 1.0, -0.55], [0.28, 1.0, -0.55], 0.012, STEEL, 3)
  k.box(0.2, 0.06, 0.26, 0, TRIM, 0, 0.93, -0.22).box(0.76, 0.36, 0.5, 0, FRAME, 0, 0.64, 0.62).box(0.74, 0.42, 0.1, 0, SEAT, 0, 1.0, 0.86, 0.14).box(0.72, 0.02, 0.36, 0, WOOD, 0, 0.47, 0.18)
  const H = steps(-0.72, 1.12, 3).map((a) => steps(0, Math.PI, 5).map((t) => { const h = Math.sin(t) ** 0.55 * 0.78; return [-Math.cos(t) * 0.43, 1.02 + Math.cos(a) * h, 0.72 + Math.sin(a) * h] as V3 }))
  return k.skin(H, HOOD, { double: true }).ground(0.7, 1.9, 0.26, 0.6)
}
