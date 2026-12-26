import * as THREE from 'three'
import { Form, move, type Look, type V3 } from './form'
import { driver, passenger, rider } from './driver'
import { lerp, range, steps } from './curves'
import { body, bow, coil, type Station } from './shapes'
import { plateLook, plateSize, type PlateKind } from './prints'
import { ALLOY, CHROME, DARK, GLOSS, TRIM, tyre } from './wheel'

const PAINT: Look = { paint: true, rough: 0.4 }, SEAT: Look = { color: 0x161617, rough: 0.72 }, RUBBER: Look = { color: 0x141415, rough: 0.85 }
const CAST: Look = { color: 0x777b7e, rough: 0.45, metal: 0.75 }, RED: Look = { color: 0x8c0a0c, rough: 0.2, fx: 'lens' }, AMBER: Look = { color: 0xb35608, rough: 0.2, fx: 'lens' }
const enamel = (color: number): Look => ({ color, rough: 0.4, enamel: true })
const X = () => new THREE.Matrix4().makeRotationZ(-Math.PI / 2)
const FRONT = (y: number, z: number, x = 0, pitch = 0) => move(x, y, z, -Math.PI / 2 + pitch)

/** Small wheel with a disc on both sides and cut-outs, or five cast spokes. */
function wheel(k: Form, r: number, w: number, rim: number, style: 'disc' | 'cast', look: Look, disc = true) {
  tyre(k, r, rim, w, 40, true)
  const near = k.q >= 0.5, o = w * 0.34
  k.lathe([[rim + 0.003, o], [rim - 0.012, o], [rim - 0.022, o * 0.4], [rim - 0.022, -o * 0.4], [rim - 0.012, -o], [rim + 0.003, -o]], look, X(), 36)
  if (style === 'disc') for (const s of [1, -1]) {
    const m = new THREE.Matrix4().makeScale(s, 1, 1).multiply(X())
    k.lathe([[rim - 0.016, o * 0.5], [rim * 0.78, o * 0.75], [rim * 0.45, o * 1.15], [0.04, o * 1.2], [0.036, o * 1.6], [0.001, o * 1.65]], look, m, 24)
    if (near) for (const i of range(6)) k.add(new THREE.CylinderGeometry(0.012, 0.012, 0.003, 8), DARK, new THREE.Matrix4().makeScale(s, 1, 1).multiply(new THREE.Matrix4().makeRotationX(i * 1.047)).multiply(move(o * 0.86, rim * 0.68, 0, 0, 0, -Math.PI / 2 + 0.35)))
  } else {
    k.lathe([[0.03, o * 1.5], [0.034, o], [0.034, -o], [0.03, -o * 1.5]].reverse().map(([a, b]) => [a, b] as [number, number]), look, X(), 14)
    for (const i of range(5)) { const a = i * 1.2566; for (const e of [-0.16, 0.16]) k.sweep([[0, Math.cos(a) * 0.03, Math.sin(a) * 0.03], [0, Math.cos(a + e) * (rim - 0.015), Math.sin(a + e) * (rim - 0.015)]], [[-0.008, -0.013], [0.008, -0.013], [0.008, 0.013], [-0.008, 0.013]], look, { up: [1, 0, 0], cap: false }) }
    if (disc) { k.add(new THREE.RingGeometry(rim * 0.42, rim * 0.72, near ? 30 : 12).rotateY(Math.PI / 2).translate(o + 0.02, 0, 0), { ...ALLOY, rough: 0.3 }).add(new THREE.RingGeometry(rim * 0.42, rim * 0.72, near ? 30 : 12).rotateY(-Math.PI / 2).translate(o + 0.016, 0, 0), { ...ALLOY, rough: 0.3 }); for (const i of range(near ? 5 : 0)) { const a = i * 1.2566 + 0.3; k.rod([o + 0.012, 0, 0], [o + 0.012, Math.cos(a) * rim * 0.46, Math.sin(a) * rim * 0.46], 0.007, GLOSS, 5) } }
  }
}
function roundLamp(k: Form, y: number, z: number, r: number, look: Look, x = 0, deep = 0.09) {
  const m = FRONT(y, z, x)
  k.lathe([[0.001, -deep], [r * 0.5, -deep * 0.92], [r * 0.9, -deep * 0.5], [r, 0], [r * 1.05, 0.004], [r * 1.04, 0.012], [r * 0.93, 0.012]], look, m, 24)
  k.lathe([[r * 0.93, 0.006], [r * 0.6, -0.02], [r * 0.2, -0.034], [0.001, -0.034]], { ...CHROME, ao: 0.8 }, m, 18).ball(r * 0.16, { color: 0xd8d8cc, rough: 0.1 }, x, y, z + 0.018, 1, 1, 1, 8)
  k.lathe([[r * 0.93, 0.01], [r * 0.6, 0.022], [r * 0.3, 0.028], [0.001, 0.03]], { fx: 'glass', color: 0x30363a, metal: 0.16 }, m, 18)
}
function plate(k: Form, y: number, z: number, tilt = 0.15, kind: PlateKind = 'square') {
  const m = move(0, y, z, tilt), [w, h] = plateSize(kind)
  k.boxAt(w + 0.01, h + 0.01, 0.006, 0.002, TRIM, m).add(new THREE.PlaneGeometry(w, h).translate(0, 0, 0.0036), plateLook(kind), m)
}
function mirrors(k: Form, x: number, y: number, z: number, h: number, look: Look) {
  k.both((f) => {
    f.tube([[x, y, z], [x + 0.03, y + h * 0.6, z + 0.005], [x + 0.07, y + h, z + 0.02]], 0.0045, look, 8, 6)
    f.ball(0.052, look, x + 0.09, y + h + 0.02, z + 0.02, 1.15, 0.8, 0.3, 14)
    f.add(new THREE.CircleGeometry(0.047, k.q < 0.5 ? 8 : 18).scale(1.15, 0.8, 1), { ...CHROME, rough: 0.04, color: 0xb8bec4 }, move(x + 0.09, y + h + 0.02, z + 0.0365))
  })
}
const turned = (k: Form, s: Form, pivot: V3, axis: V3, a: number) => k.include(s, move(...pivot).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...axis).normalize(), a)).multiply(move(-pivot[0], -pivot[1], -pivot[2])))
const leaning = (k: Form, lean: number, w: number, d: number) => { const g = new Form(k.q); g.include(k, new THREE.Matrix4().makeRotationZ(lean)).ground(w, d, 0.24, 0.65); return g }

/** Classic step-through scooter with a pressed steel body. Variant 1 carries a box, 2 a crate and a windscreen. */
export function scooter(q: number, variant = 0, rolling = false): Form {
  const k = new Form(q), near = q >= 0.5, zf = -0.66, zr = 0.6, R = 0.222
  k.copies((f) => { wheel(f, R, 0.095, 0.13, 'disc', ALLOY); if (rolling) f.wheel() }, move(0, R, zr))
  // Back body with bulging side covers, floor and tunnel
  body(k, [[0.06, 0.5, 0.1, 0.2, 3], [0.14, 0.56, 0.135, 0.21, 2.8], [0.4, 0.6, 0.155, 0.17, 2.6], [0.7, 0.6, 0.145, 0.15, 2.6], [0.94, 0.58, 0.09, 0.09, 2.4], [1.0, 0.57, 0.04, 0.04, 2.2]], PAINT, { sides: 24, fine: 5 })
  k.both((f) => {
    body(f, [[0.16, 0.5, 0.02, 0.05, 2], [0.24, 0.5, 0.07, 0.13, 2.3], [0.46, 0.51, 0.1, 0.165, 2.3], [0.7, 0.5, 0.09, 0.14, 2.3], [0.88, 0.5, 0.03, 0.06, 2]], PAINT, { x: 0.135, sides: 20, fine: 5 })
    if (near) for (const i of range(5)) f.box(0.006, 0.008, 0.075, 0.002, DARK, 0.232 - Math.abs(i - 2) * 0.002, 0.46 + i * 0.02, 0.4, 0, 0, 0)
    if (near) f.sweep(steps(0.2, 0.84, 8).map((z) => [0.225 - (z - 0.48) ** 2 * 0.42, 0.44, z] as V3), [[-0.003, -0.004], [0.004, -0.003], [0.004, 0.003], [-0.003, 0.004]], CHROME)
    f.box(0.028, 0.012, 0.42, 0.005, CHROME, 0.2, 0.272, -0.13)
  })
  k.box(0.4, 0.035, 0.52, 0.012, PAINT, 0, 0.25, -0.14).box(0.36, 0.01, 0.44, 0.004, RUBBER, 0, 0.27, -0.13)
  if (near) for (const x of steps(-0.15, 0.15, 6)) k.box(0.018, 0.01, 0.42, 0.004, RUBBER, x, 0.276, -0.13)
  // Leg shield: a curved sheet with a rolled chrome rim
  const row = (t: number, off = 0): V3[] => { const y = lerp(0.25, 0.93, t), w = 0.2 + 0.045 * Math.sin(Math.min(1, t * 1.15) * Math.PI) - 0.09 * Math.max(0, t - 0.72) * 3; return steps(-1, 1, near ? 12 : 6).map((u) => [u * w, y, -0.36 - 0.11 * t - 0.07 * (1 - u * u) * (1 - t * 0.4) + 0.08 * (1 - t) ** 3 + off] as V3) }
  const rows = steps(0, 1, near ? 12 : 5).map((t) => row(t)), back = steps(0, 1, near ? 12 : 5).map((t) => row(t, 0.012))
  k.skin(rows, PAINT, { flip: false }).skin(back, { ...PAINT, ao: 0.8 }, { flip: true })
  k.sweep([...rows.map((r) => r[0]), ...rows[rows.length - 1].slice(1, -1), ...[...rows].reverse().map((r) => r[r.length - 1])], range(6).map((i) => [Math.cos(i * 1.047) * 0.009, Math.sin(i * 1.047) * 0.009]), CHROME, { round: true, up: [0, 0, 1] })
  k.box(0.24, 0.26, 0.1, 0.03, { ...PAINT, ao: 0.9 }, 0, 0.6, -0.36, 0.14).box(0.17, 0.02, 0.012, 0.004, CHROME, 0, 0.7, -0.306)
  k.both((f) => f.ball(0.022, AMBER, 0.19, 0.78, -0.47, 1, 0.8, 0.7, 10))
  // Seat, rack, lamp
  body(k, [[0.12, 0.79, 0.1, 0.035, 2.6], [0.18, 0.8, 0.13, 0.05, 2.8], [0.42, 0.795, 0.145, 0.05, 3], [0.6, 0.805, 0.13, 0.055, 3], [0.8, 0.8, 0.1, 0.05, 2.8], [0.85, 0.795, 0.07, 0.03, 2.4]], SEAT, { sides: 18, fine: 4 })
  if (near) k.sweep(steps(0.14, 0.84, 10).map((z) => [0.146 - Math.abs(z - 0.42) ** 2.4 * 0.32, 0.774, z] as V3), [[-0.002, -0.004], [0.003, 0], [-0.002, 0.004]], { color: 0xd9d9d2, rough: 0.6 }).sweep(steps(0.14, 0.84, 10).map((z) => [-0.146 + Math.abs(z - 0.42) ** 2.4 * 0.32, 0.774, z] as V3), [[-0.003, 0], [0.002, -0.004], [0.002, 0.004]], { color: 0xd9d9d2, rough: 0.6 })
  k.both((f) => f.tube([[0.09, 0.73, 0.8], [0.1, 0.78, 0.9], [0.09, 0.79, 1.08], [0, 0.79, 1.12]], 0.008, CHROME, near ? 16 : 6, 6))
  k.rod([-0.09, 0.79, 0.96], [0.09, 0.79, 0.96], 0.006, CHROME, 6)
  k.box(0.1, 0.065, 0.05, 0.02, CHROME, 0, 0.62, 0.99, -0.2).box(0.086, 0.05, 0.03, 0.012, RED, 0, 0.62, 1.012, -0.2)
  k.both((f) => f.rod([0.05, 0.56, 0.98], [0.12, 0.55, 0.99], 0.006, CHROME, 6).ball(0.024, AMBER, 0.13, 0.55, 0.992, 1, 0.9, 0.8, 10))
  plate(k, 0.44, 1.0, 0.2)
  // Engine side, exhaust, stand
  k.box(0.13, 0.16, 0.3, 0.05, CAST, 0.05, 0.27, 0.5).tube([[0.1, 0.2, 0.35], [0.14, 0.17, 0.5], [0.15, 0.19, 0.66]], 0.016, CHROME, 10, 8).rod([0.15, 0.2, 0.62], [0.155, 0.25, 0.92], 0.045, { ...CHROME, rough: 0.25 }, 14, 0.04, false)
  if (!rolling) k.both((f) => f.tube([[0.06, 0.24, 0.2], [0.1, 0.12, 0.22], [0.13, 0.012, 0.18]], 0.01, TRIM, 6, 6)).rod([-0.13, 0.014, 0.18], [0.13, 0.014, 0.18], 0.01, TRIM, 6)
  if (variant % 3 === 1) k.box(0.36, 0.29, 0.34, 0.03, enamel(0x1b1c1f), 0, 0.95, 1.02).box(0.365, 0.012, 0.345, 0.004, TRIM, 0, 1.01, 1.02).box(0.1, 0.03, 0.006, 0.002, RED, 0, 0.93, 1.192)
  if (variant % 3 === 2) { for (const e of [-1, 1]) for (const h of [0.02, 0.12, 0.22]) k.box(0.36, 0.035, 0.01, 0.003, { color: 0x274f8a, rough: 0.55 }, 0, 0.8 + h, 1.0 + e * 0.14).box(0.01, 0.035, 0.28, 0.003, { color: 0x274f8a, rough: 0.55 }, e * 0.18, 0.8 + h, 1.0); k.box(0.36, 0.01, 0.28, 0.002, { color: 0x274f8a, rough: 0.55 }, 0, 0.8, 1.0); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.028, 0.25, 0.028, 0.004, { color: 0x274f8a, rough: 0.55 }, a * 0.172, 0.915, 1 + b * 0.132).box(0.02, 0.23, 0.012, 0.003, { color: 0x274f8a, rough: 0.55 }, a * 0.06, 0.91, 1 + b * 0.14) }

  // Front: fork, wheel, guard, headset
  const s = new Form(q)
  s.copies((f) => { wheel(f, R, 0.095, 0.13, 'disc', ALLOY); if (rolling) f.wheel() }, move(0, R, zf))
  const gr = (a: number): V3[] => [-0.075, -0.066, -0.035, 0, 0.035, 0.066, 0.075].map((x) => { const d = R + 0.035 - (Math.abs(x) / 0.075) ** 3 * 0.07; return [x, R + Math.cos(a) * d, zf + Math.sin(a) * d] })
  s.skin(steps(-1.5, 1.25, near ? 16 : 7).map(gr), PAINT, { double: true })
  if (near) s.sweep(steps(-1.4, 0.2, 9).map((a) => [0, R + Math.cos(a) * (R + 0.036), zf + Math.sin(a) * (R + 0.036)] as V3), [[-0.005, -0.004], [0.005, -0.004], [0.004, 0.005], [-0.004, 0.005]], CHROME, { up: [1, 0, 0] })
  s.tube([[0.07, R, zf], [0.075, 0.36, zf + 0.03], [0.03, 0.48, zf + 0.1], [0, 0.6, zf + 0.15]], 0.02, CAST, 12, 8).tube(coil([0.075, 0.24, zf + 0.045], [0.06, 0.42, zf + 0.1], 0.02, 6), 0.0035, CHROME, 44, 4)
  body(s, [[-0.62, 1.0, 0.035, 0.035, 2.2], [-0.585, 1.0, 0.075, 0.07, 2.2], [-0.5, 1.01, 0.09, 0.075, 2.4], [-0.42, 1.03, 0.07, 0.045, 2.6], [-0.38, 1.035, 0.03, 0.02, 2.2]], PAINT, { sides: 18, fine: 4 })
  s.rod([0, 0.9, -0.48], [0, 1.0, -0.47], 0.045, PAINT, 12)
  roundLamp(s, 1.0, -0.615, 0.068, CHROME, 0, 0.06)
  s.both((f) => {
    f.tube([[0.05, 1.03, -0.47], [0.16, 1.045, -0.46], [0.24, 1.04, -0.42]], 0.02, PAINT, 8, 10).rod([0.24, 1.04, -0.42], [0.36, 1.03, -0.385], 0.0175, RUBBER, 10, 0.017, false)
    if (near) f.tube([[0.2, 1.045, -0.48], [0.28, 1.03, -0.475], [0.37, 1.02, -0.44]], 0.0055, CHROME, 8, 6)
  })
  mirrors(s, 0.19, 1.06, -0.45, 0.17, CHROME)
  s.add(new THREE.CircleGeometry(0.034, 16).rotateX(-1.0), { color: 0xe6e4da, rough: 0.2 }, move(0, 1.078, -0.44)).add(new THREE.TorusGeometry(0.035, 0.004, 5, 18).rotateX(-1.0 + Math.PI / 2 - Math.PI / 2), CHROME, move(0, 1.078, -0.44))
  if (variant % 3 === 2) { const g = (t: number, o: number) => steps(-1, 1, 8).map((u) => [u * lerp(0.2, 0.17, t), 1.06 + t * 0.42, -0.6 + t * 0.17 + u * u * 0.05 + o] as V3); s.skin([g(0, 0), g(0.5, 0), g(1, 0)], { fx: 'glass', color: 0x1c2224, metal: 0.14 }).skin([g(0, 0), g(0.5, 0), g(1, 0)], { fx: 'glass', color: 0x1c2224, metal: 0.14 }, { flip: true }).tube(g(1, 0), 0.004, CHROME, 14, 5); for (const e of [-1, 1]) s.rod([e * 0.13, 1.02, -0.52], [e * 0.14, 1.16, -0.545], 0.006, CHROME, 6) }
  if (rolling) {
    const bar = move(0, R, zf, Math.PI / 2)
    k.joint(bar, () => k.include(s))
    rider(k, { seat: [.85, .23], pitch: .31, grip: [.3, 1.035, -.4025], foot: [.137, .28, -.16], knee: [.17, .831, -.145], bar })
    scooterPillion(k, .856, .625, .28)
    return k.ground(.28, 1.35, .24, .65)
  }
  turned(k, s, [0, 0.6, -0.5], [0, 1, 0.35], 0.28)
  return leaning(k, 0.02, 0.28, 1.35)
}

function scooterPillion(k: Form, y: number, z: number, waist: number) {
  const foot: V3 = [.278, .41, .26]
  k.both(f => {
    // Paired brackets carry the board outside the engine cover. Leave a bright
    // rim visible beyond the sole and a dark rubber layer directly under it.
    for (const dz of [-.058, .058]) f.rod([.139, .319, foot[2] + dz * 1.5], [.301, foot[1] - .027, foot[2] + dz], .013, ALLOY, 8)
    f.box(.16, .022, .19, .008, ALLOY, foot[0] - .008, foot[1] - .021, foot[2])
    f.box(.136, .01, .165, .004, RUBBER, foot[0], foot[1] - .005, foot[2])
  })
  rider(k, { seat: [y, z], pitch: .13, grip: [.177, 1.085, waist], foot, knee: [.275, .89, .31] })
}

/** Plastic scooter of today: sharp apron with slim lamps, long stepped seat, larger wheels. Variant 1 carries a delivery box. */
export function modernScooter(q: number, variant = 0, rolling = false): Form {
  const k = new Form(q), near = q >= 0.5, zf = -0.69, zr = 0.6, R = 0.265, BLACK: Look = { color: 0x17181a, rough: 0.55 }, RIM: Look = { color: 0x2a2c2f, rough: 0.35, metal: 0.5 }
  k.copies((f) => { wheel(f, R, 0.12, 0.168, 'cast', RIM, false); if (rolling) f.wheel() }, move(0, R, zr))
  // Side panels that rise to a sharp tail, black plastic below, floor with a step
  k.both((f) => {
    body(f, [[0.02, 0.52, 0.02, 0.07, 3], [0.1, 0.56, 0.06, 0.12, 3.2], [0.36, 0.64, 0.075, 0.115, 3], [0.68, 0.73, 0.06, 0.07, 2.8], [0.95, 0.82, 0.02, 0.022, 2.4]], PAINT, { x: 0.105, sides: 20, fine: 5 })
    body(f, [[0.0, 0.4, 0.04, 0.07, 3], [0.2, 0.42, 0.06, 0.09, 3], [0.44, 0.5, 0.05, 0.05, 2.6]], BLACK, { x: 0.12, sides: 14, fine: 3 })
    if (near) f.sweep([[0.176, 0.6, 0.12], [0.184, 0.66, 0.36], [0.166, 0.745, 0.66], [0.13, 0.815, 0.9]], [[-0.004, -0.007], [0.003, -0.005], [0.003, 0.005], [-0.004, 0.007]], { color: 0xb9bdc0, rough: 0.25, metal: 0.7 })
    f.box(0.12, 0.02, 0.4, 0.008, BLACK, 0.13, 0.315, -0.18, 0, 0.12, 0)
  })
  k.box(0.27, 0.13, 0.5, 0.05, BLACK, 0, 0.36, -0.14).box(0.12, 0.13, 0.42, 0.05, PAINT, 0, 0.45, -0.12)
  // Seat in two steps, grab rail, tail lamp in a band, mudguard with the plate
  body(k, [[-0.02, 0.73, 0.05, 0.025, 2.8], [0.08, 0.745, 0.12, 0.05, 3], [0.3, 0.755, 0.135, 0.05, 3.2], [0.42, 0.79, 0.13, 0.055, 3], [0.62, 0.835, 0.12, 0.05, 3], [0.84, 0.86, 0.075, 0.03, 2.6]], SEAT, { sides: 18, fine: 4 })
  k.tube([[0.1, 0.8, 0.62], [0.13, 0.86, 0.8], [0.09, 0.89, 0.98], [-0.09, 0.89, 0.98], [-0.13, 0.86, 0.8], [-0.1, 0.8, 0.62]], 0.011, BLACK, near ? 22 : 8, 7)
  k.box(0.2, 0.045, 0.07, 0.015, RED, 0, 0.8, 0.95, 0.35).both((f) => f.box(0.05, 0.03, 0.04, 0.01, AMBER, 0.12, 0.765, 0.93))
  k.skin(steps(0.35, 1.5, near ? 8 : 4).map((a) => [-0.075, 0, 0.075].map((x) => [x, R + Math.cos(a) * (R + 0.05), zr + Math.sin(a) * (R + 0.05)] as V3)), BLACK, { double: true }).sweep([[0, 0.72, 0.86], [0, 0.56, 0.98], [0, 0.4, 1.04]], [[-0.07, -0.004], [0.07, -0.004], [0.07, 0.004], [-0.07, 0.004]], BLACK, { up: [0, 0.5, 1] })
  plate(k, 0.53, 1.0, -0.55)
  // Engine with its belt case, silencer with a heat shield, shock absorber, stand
  k.box(0.11, 0.17, 0.44, 0.05, CAST, -0.12, 0.3, 0.46, 0.08).lathe([[0.001, -0.03], [0.085, -0.03], [0.1, 0], [0.09, 0.03], [0.001, 0.034]], { ...BLACK, rough: 0.4 }, move(-0.19, 0.31, 0.32, 0, 0, Math.PI / 2), 18)
  k.rod([0.16, 0.27, 0.44], [0.185, 0.36, 0.94], 0.052, BLACK, 14, 0.056, false).box(0.012, 0.075, 0.3, 0.004, { color: 0x9da1a4, rough: 0.35, metal: 0.8 }, 0.228, 0.34, 0.74, -0.17).disc(0.03, CHROME, [0.187, 0.365, 0.968], [0, 0.2, 1], 12)
  k.rod([-0.14, 0.36, 0.62], [-0.12, 0.66, 0.52], 0.016, CHROME, 8); if (near) k.tube(coil([-0.14, 0.38, 0.614], [-0.12, 0.64, 0.527], 0.03, 7), 0.005, { color: 0xb01c1c, rough: 0.4 }, 60, 5)
  if (!rolling) k.both((f) => f.tube([[0.07, 0.24, 0.24], [0.12, 0.12, 0.27], [0.15, 0.014, 0.24]], 0.011, TRIM, 6, 6)).rod([-0.15, 0.015, 0.24], [0.15, 0.015, 0.24], 0.011, TRIM, 6)
  // Apron: broad at the lamps, pointed below
  const row = (t: number, off = 0): V3[] => { const y = lerp(0.3, 0.95, t), w = lerp(0.13, 0.215, Math.min(1, t * 1.7)) * (1 - 0.32 * Math.max(0, t - 0.62) / 0.38), nose = -0.42 - 0.2 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.62) + 0.13 * Math.max(0, t - 0.6) * 2; return steps(-1, 1, near ? 14 : 6).map((u) => [u * w, y, nose + 0.16 * Math.abs(u) ** 1.6 + off] as V3) }
  const rows = steps(0, 1, near ? 14 : 6).map((t) => row(t))
  k.skin(rows, PAINT).skin(rows.map((r) => r.map(([x, y, z]) => [x * 0.97, y, z + 0.02] as V3)), { ...BLACK, ao: 0.6 }, { flip: true }).box(0.3, 0.4, 0.1, 0.04, BLACK, 0, 0.68, -0.4, 0.12)
  if (variant & 1) {
    const BAG = enamel(0xd8571c)
    k.box(0.42, 0.42, 0.42, 0.025, BAG, 0, 1.12, 0.86).box(0.43, 0.02, 0.43, 0.006, BLACK, 0, 1.24, 0.86).box(0.3, 0.05, 0.005, 0.002, { color: 0xe9e9e2, rough: 0.5 }, 0, 1.08, 1.072)
  }
  // Front wheel, guard, headset with a small screen
  const s = new Form(q)
  s.copies((f) => { wheel(f, R, 0.105, 0.172, 'cast', RIM); if (rolling) f.wheel() }, move(0, R, zf))
  s.skin(steps(-1.25, 1.2, near ? 14 : 6).map((a) => [-0.07, -0.05, 0, 0.05, 0.07].map((x) => { const d = R + 0.03 - (Math.abs(x) / 0.07) ** 3 * 0.05; return [x, R + Math.cos(a) * d, zf + Math.sin(a) * d] as V3 })), PAINT, { double: true })
  s.both((f) => { f.rod([0.075, R, zf], [0.065, 0.66, zf + 0.14], 0.017, CAST, 10); f.sweep([[0.02, 0.73, -0.612], [0.1, 0.765, -0.566], [0.178, 0.815, -0.478]], [[-0.004, -0.016], [0.006, -0.012], [0.006, 0.012], [-0.004, 0.018]], { color: 0xdfe5ea, rough: 0.15, fx: 'led' }, { up: [0, 1, 0.2] }); f.box(0.06, 0.016, 0.012, 0.005, AMBER, 0.15, 0.7, -0.555, 0, 0.6, 0.35) })
  body(s, [[-0.56, 0.99, 0.05, 0.03, 2.6], [-0.5, 1.0, 0.12, 0.05, 2.8], [-0.42, 1.03, 0.11, 0.045, 2.8], [-0.36, 1.045, 0.05, 0.02, 2.4]], PAINT, { sides: 18, fine: 4 })
  s.box(0.14, 0.07, 0.01, 0.004, { color: 0x0a1014, rough: 0.1, glow: 0.05 }, 0, 1.072, -0.4, -1.0)
  const g = (t: number): V3[] => steps(-1, 1, near ? 8 : 4).map((u) => [u * lerp(0.13, 0.09, t), 1.0 + t * 0.2, -0.56 + t * 0.09 + u * u * 0.05] as V3)
  for (const flip of [false, true]) s.skin([g(0), g(1)], { fx: 'glass', color: 0x0c1012, metal: 0.6 }, { flip })
  s.both((f) => { f.tube([[0.08, 1.03, -0.44], [0.2, 1.05, -0.43], [0.27, 1.045, -0.4]], 0.017, BLACK, 8, 8).rod([0.26, 1.045, -0.405], [0.37, 1.035, -0.365], 0.018, RUBBER, 10, 0.0175, false); if (near) f.tube([[0.2, 1.05, -0.46], [0.29, 1.035, -0.455], [0.38, 1.025, -0.42]], 0.0055, CHROME, 8, 6) })
  mirrors(s, 0.2, 1.06, -0.43, 0.17, BLACK)
  if (rolling) {
    const bar = move(0, R, zf, Math.PI / 2)
    k.joint(bar, () => k.include(s))
    rider(k, { seat: [.80, .185], pitch: .25, grip: [.315, 1.04, -.385], foot: [.166, .325, -.185], knee: [.18, .838, -.174], bar })
    if (!(variant & 1)) scooterPillion(k, .88, .605, .202)
    return k.ground(.28, 1.4, .24, .65)
  }
  turned(k, s, [0, 0.6, -0.5], [0, 1, 0.35], variant & 1 ? -0.24 : 0.2)
  return leaning(k, 0.02, 0.28, 1.4)
}

/** Small naked motorbike with an air-cooled engine. */
export function motorbike(q: number, variant = 0, rolling = false): Form {
  const k = new Form(q), near = q >= 0.5, zf = -0.68, zr = 0.62, R = 0.305, HUB: Look = { color: 0x1a1b1d, rough: 0.35, metal: 0.4 }
  k.copies((f) => { wheel(f, R, 0.12, 0.215, 'cast', HUB, false); if (rolling) f.wheel() }, move(0, R, zr))
  // Tank, side covers, seat, tail
  body(k, [[-0.42, 0.88, 0.06, 0.06, 2.4], [-0.36, 0.9, 0.12, 0.1, 2.5], [-0.18, 0.9, 0.148, 0.115, 2.4], [0.0, 0.87, 0.12, 0.09, 2.6], [0.08, 0.84, 0.07, 0.05, 2.6]], PAINT, { sides: 24, fine: 5, flat: 0.75 })
  k.both((f) => {
    if (near) f.sweep(steps(-0.36, -0.02, 8).map((z) => [0.1475 - (z + 0.18) ** 2 * 0.9, 0.905 + (z + 0.18) * -0.1, z] as V3), [[-0.004, -0.014], [0.0035, -0.012], [0.0035, 0.012], [-0.004, 0.014]], { color: 0xe8e8e2, rough: 0.35, enamel: true })
    body(f, [[-0.02, 0.68, 0.012, 0.03, 2.4], [0.06, 0.68, 0.028, 0.1, 2.8], [0.22, 0.69, 0.028, 0.085, 2.8], [0.34, 0.72, 0.01, 0.03, 2.4]], PAINT, { x: 0.105, sides: 14, fine: 3 })
  })
  k.rod([0, 1.0, -0.2], [0, 1.014, -0.2], 0.033, CHROME, 16, 0.031, false)
  body(k, [[0.0, 0.83, 0.08, 0.035, 2.6], [0.1, 0.835, 0.115, 0.045, 3], [0.3, 0.83, 0.135, 0.045, 3], [0.5, 0.86, 0.12, 0.05, 3], [0.72, 0.875, 0.1, 0.04, 2.8], [0.78, 0.875, 0.06, 0.02, 2.4]], SEAT, { sides: 18, fine: 4 })
  body(k, [[0.4, 0.78, 0.08, 0.05, 2.6], [0.6, 0.81, 0.09, 0.05, 2.6], [0.82, 0.85, 0.055, 0.035, 2.4], [0.88, 0.855, 0.03, 0.02, 2.2]], PAINT, { sides: 16, fine: 3 })
  k.both((f) => f.tube([[0.1, 0.84, 0.42], [0.125, 0.89, 0.56], [0.11, 0.91, 0.82], [0, 0.915, 0.88]], 0.01, CHROME, near ? 16 : 6, 7))
  // Frame
  k.tube([[0, 0.92, -0.44], [0, 0.8, -0.2], [0, 0.72, 0.1], [0, 0.6, 0.18], [0, 0.4, 0.16]], 0.018, GLOSS, 18, 8).tube([[0, 0.88, -0.46], [0, 0.62, -0.38], [0, 0.32, -0.26], [0, 0.26, -0.05], [0, 0.28, 0.14]], 0.017, GLOSS, 20, 8)
  k.both((f) => {
    f.tube([[0.02, 0.74, 0.08], [0.09, 0.77, 0.3], [0.1, 0.8, 0.7]], 0.012, GLOSS, 10, 7).rod([0.02, 0.38, 0.16], [0.105, R, zr], 0.018, GLOSS, 8).box(0.014, 0.05, 0.07, 0.004, ALLOY, 0.112, R, zr)
    // Twin shock absorbers
    f.rod([0.115, R + 0.05, zr - 0.02], [0.11, 0.78, 0.46], 0.011, CHROME, 8).rod([0.113, 0.52, 0.53], [0.11, 0.76, 0.467], 0.02, GLOSS, 10)
    if (near) f.tube(coil([0.1145, 0.38, 0.575], [0.111, 0.7, 0.485], 0.027, 9), 0.0045, CHROME, 80, 5)
    f.rod([0.05, 0.3, 0.12], [0.2, 0.3, 0.12], 0.01, CAST, 8).rod([0.13, 0.3, 0.12], [0.22, 0.3, 0.12], 0.016, RUBBER, 10, 0.016, false).rod([0.1, 0.42, 0.4], [0.2, 0.42, 0.4], 0.014, RUBBER, 8, 0.014, false)
  })
  // Engine: crankcase, covers, finned cylinder and head, carburettor
  body(k, [[-0.24, 0.38, 0.08, 0.06, 2.6], [-0.16, 0.38, 0.115, 0.1, 3], [0.04, 0.38, 0.12, 0.11, 3], [0.14, 0.38, 0.09, 0.08, 2.6]], CAST, { sides: 16, fine: 3 })
  k.both((f) => f.rod([0.1, 0.38, -0.12], [0.148, 0.38, -0.12], 0.088, { ...CAST, color: 0x9a9da0 }, 24, 0.074, false).rod([0.1, 0.38, 0.05], [0.135, 0.38, 0.05], 0.055, CAST, 16, 0.045, false))
  if (near) for (const i of range(5)) { const a = i * 1.2566; k.both((f) => f.rod([0.14, 0.38 + Math.cos(a) * 0.066, -0.12 + Math.sin(a) * 0.066], [0.151, 0.38 + Math.cos(a) * 0.066, -0.12 + Math.sin(a) * 0.066], 0.006, CHROME, 6, 0.006, false)) }
  const tilt = move(0, 0.46, -0.13, -0.28)
  k.boxAt(0.11, 0.24, 0.11, 0.02, { ...CAST, ao: 0.6 }, tilt.clone().multiply(move(0, 0.11, 0)))
  for (const i of range(near ? 11 : 3)) k.boxAt(0.165 - (i > 8 ? 0.03 : 0), near ? 0.006 : 0.03, 0.17 - (i > 8 ? 0.02 : 0), 0.002, CAST, tilt.clone().multiply(move(0, (near ? 0.03 : 0.05) + i * (near ? 0.0185 : 0.07), 0)))
  k.boxAt(0.12, 0.05, 0.13, 0.02, { ...CAST, color: 0x9a9da0 }, tilt.clone().multiply(move(0, 0.245, 0))).box(0.06, 0.08, 0.09, 0.015, CAST, 0, 0.6, 0.02).box(0.13, 0.14, 0.13, 0.03, TRIM, 0, 0.61, 0.14)
  if (near) k.tube([[0, 0.67, -0.27], [0.02, 0.73, -0.3], [0.03, 0.77, -0.2]], 0.004, RUBBER, 8, 5)
  // Exhaust: header with heat colours, long silencer, shield
  k.tube([[0.02, 0.6, -0.26], [0.05, 0.56, -0.35], [0.08, 0.38, -0.36], [0.1, 0.25, -0.24], [0.125, 0.22, 0.0], [0.14, 0.24, 0.2]], 0.0195, { color: 0xb29c80, rough: 0.16, metal: 1 }, near ? 30 : 12, 10)
  k.lathe([[0.02, 0], [0.042, 0.06], [0.05, 0.12], [0.05, 0.55], [0.042, 0.6], [0.022, 0.605], [0.02, 0.57]].reverse().map(([a, b]) => [a, -b] as [number, number]).reverse(), CHROME, move(0.145, 0.245, 0.18, -Math.PI / 2 - 0.09), 20)
  k.lathe([[0.053, 0.13], [0.053, 0.4]], GLOSS, move(0.145, 0.245, 0.18, Math.PI / 2 - 0.09), 20)
  // Chain on the left with its guard
  k.box(0.012, 0.022, 0.46, 0.004, TRIM, -0.1, 0.39, 0.38, -0.06).box(0.008, 0.014, 0.48, 0.002, { color: 0x5d5a55, rough: 0.45, metal: 0.8, fx: 'rope' }, -0.095, 0.27, 0.38, -0.03).add(new THREE.CylinderGeometry(0.095, 0.095, 0.006, near ? 30 : 10).rotateZ(Math.PI / 2).translate(-0.095, R, zr), { ...ALLOY, rough: 0.4 })
  // Back guard, lamp, plate
  const gr = (r: number, z: number, w: number) => (a: number): V3[] => [-w, -w * 0.85, -w * 0.4, 0, w * 0.4, w * 0.85, w].map((x) => { const d = r - (Math.abs(x) / w) ** 3 * 0.03; return [x, R + Math.cos(a) * d, z + Math.sin(a) * d] })
  k.skin(steps(-0.9, 1.15, near ? 12 : 5).map(gr(R + 0.045, zr, 0.072)), GLOSS, { double: true })
  k.box(0.1, 0.06, 0.05, 0.02, GLOSS, 0, 0.8, 0.88, 0.2).box(0.09, 0.052, 0.03, 0.014, RED, 0, 0.8, 0.9, 0.2)
  plate(k, 0.63, 0.955, -0.28)
  k.box(0.03, 0.2, 0.012, 0.004, TRIM, 0, 0.7, 0.925, -0.28)
  k.both((f) => f.rod([0.05, 0.75, 0.9], [0.13, 0.75, 0.905], 0.007, TRIM, 6).ball(0.024, AMBER, 0.145, 0.75, 0.905, 1.1, 0.8, 0.9, 10))
  if (!rolling) k.tube([[-0.06, 0.28, 0.08], [-0.14, 0.14, 0.02], [-0.2, 0.014, -0.02]], 0.011, GLOSS, 6, 7).box(0.045, 0.01, 0.045, 0.003, TRIM, -0.205, 0.008, -0.02)

  const s = new Form(q)
  s.copies((f) => { wheel(f, R, 0.1, 0.215, 'cast', HUB); if (rolling) f.wheel() }, move(0, R, zf))
  s.both((f) => { f.rod([0.095, R, zf], [0.095, 0.6, -0.575], 0.0235, CAST, 12).rod([0.095, 0.6, -0.575], [0.095, 0.98, -0.445], 0.0165, CHROME, 10); if (near) f.rod([0.095, 0.585, -0.58], [0.095, 0.62, -0.568], 0.0255, RUBBER, 12, 0.0255, false) })
  s.box(0.24, 0.035, 0.07, 0.015, GLOSS, 0, 0.78, -0.51, 0.34).box(0.24, 0.028, 0.07, 0.012, GLOSS, 0, 0.955, -0.452, 0.34)
  s.box(0.03, 0.07, 0.045, 0.01, CAST, 0.075, 0.42, zf + 0.09)
  s.skin(steps(-0.95, 1.05, near ? 12 : 5).map(gr(R + 0.035, zf, 0.062)), PAINT, { double: true })
  s.both((f) => f.rod([0.06, R + 0.27, zf + 0.03], [0.09, R + 0.24, zf + 0.055], 0.006, CHROME, 6))
  roundLamp(s, 0.86, -0.63, 0.082, GLOSS, 0, 0.12)
  s.both((f) => {
    f.tube([[0, 0.99, -0.43], [0.07, 1.0, -0.43], [0.16, 1.06, -0.41], [0.26, 1.065, -0.36]], 0.011, CHROME, 14, 8).rod([0.25, 1.065, -0.365], [0.375, 1.06, -0.31], 0.017, RUBBER, 10, 0.017, false)
    if (near) f.tube([[0.21, 1.07, -0.41], [0.3, 1.06, -0.4], [0.39, 1.05, -0.35]], 0.005, ALLOY, 8, 6).tube([[0.22, 1.06, -0.41], [0.15, 1.0, -0.55], [0.05, 0.88, -0.53]], 0.0035, RUBBER, 12, 5)
    f.rod([0.08, 0.86, -0.55], [0.17, 0.86, -0.55], 0.007, TRIM, 6).ball(0.024, AMBER, 0.185, 0.86, -0.555, 1.1, 0.8, 0.9, 10)
  })
  for (const x of [-0.05, 0.05]) s.rod([x, 0.985, -0.52], [x, 1.03, -0.485], 0.043, GLOSS, 16, 0.043, false).add(new THREE.CircleGeometry(0.037, 16).rotateX(-0.67), { color: 0xe7e6df, rough: 0.12 }, move(x, 1.0325, -0.4835))
  mirrors(s, 0.2, 1.07, -0.39, 0.18, GLOSS)
  if (variant & 1) { const g = (t: number) => steps(-1, 1, 8).map((u) => [u * lerp(0.17, 0.12, t), 0.94 + t * 0.26, -0.69 + t * 0.14 + u * u * 0.06] as V3); for (const flip of [false, true]) s.skin([g(0), g(0.5), g(1)], { fx: 'glass', color: 0x15181a, metal: 0.4 }, { flip }) }
  if (rolling) {
    const bar = move(0, R, zf, Math.PI / 2)
    k.joint(bar, () => k.include(s))
    rider(k, { seat: [.877, .208], pitch: .46, grip: [.3125, 1.0625, -.3375], foot: [.18, .316, .12], knee: [.218, .816, -.094], bar })
    rider(k, { seat: [.914, .62], pitch: .21, grip: [.165, 1.075, .196], foot: [.188, .434, .4], knee: [.237, .912, .265] })
    return k.ground(.26, 1.5, .24, .65)
  }
  turned(k, s, [0, 0.9, -0.47], [0, 1, 0.35], 0.35)
  return leaning(k, 0.13, 0.26, 1.5)
}

/** Coarse stand-ins for scooter and motorbike. */
export function motorFar(kind: 'scooter' | 'motorbike'): Form {
  const k = new Form(0.25), sc = kind === 'scooter', R = sc ? 0.222 : 0.305, w = sc ? 0.09 : 0.11
  for (const z of [sc ? -0.66 : -0.68, sc ? 0.6 : 0.62]) for (const s of [1, -1]) k.add(new THREE.CircleGeometry(R, 9).rotateY((Math.PI / 2) * s).translate((s * w) / 2, R, z), { color: 0x1c1c1d, rough: 0.8 }).add(new THREE.CylinderGeometry(R, R, w / 2, 9, 1, true).rotateZ(Math.PI / 2).translate((s * w) / 4, R, z), RUBBER)
  const b = (w: number, h: number, d: number, l: Look, x: number, y: number, z: number, rx = 0) => k.add(new THREE.BoxGeometry(w, h, d), l, move(x, y, z, rx))
  if (sc) { b(0.3, 0.32, 0.8, PAINT, 0, 0.56, 0.52); b(0.24, 0.09, 0.72, SEAT, 0, 0.79, 0.48); b(0.4, 0.04, 0.5, PAINT, 0, 0.26, -0.14); b(0.42, 0.7, 0.04, PAINT, 0, 0.6, -0.44, -0.15); b(0.15, 0.13, 0.2, PAINT, 0, 1.0, -0.5); b(0.68, 0.04, 0.05, GLOSS, 0, 1.03, -0.42); b(0.14, 0.12, 0.3, PAINT, 0, 0.44, -0.68); b(0.09, 0.09, 0.3, CHROME, 0.15, 0.23, 0.76) }
  else { b(0.27, 0.2, 0.46, PAINT, 0, 0.89, -0.17); b(0.24, 0.09, 0.78, SEAT, 0, 0.85, 0.4); b(0.2, 0.42, 0.4, CAST, 0, 0.47, -0.06); b(0.2, 0.18, 0.3, PAINT, 0, 0.69, 0.15); b(0.2, 0.7, 0.05, CAST, 0, 0.65, -0.56, 0.33); b(0.7, 0.04, 0.05, GLOSS, 0, 1.06, -0.37); b(0.16, 0.16, 0.14, GLOSS, 0, 0.87, -0.57); b(0.1, 0.1, 0.6, CHROME, 0.14, 0.27, 0.48); b(0.06, 0.03, 0.5, GLOSS, 0, 0.64, 0.66, 0.4) }
  return leaning(k, sc ? 0.02 : 0.13, 0.26, 1.4)
}

const CLOTH = (color: number): Look => ({ color, rough: 0.85, fx: 'cloth' })
const autoGreen = (variant: number) => enamel(variant & 1 ? 0x087044 : 0x158343)
/** Bengaluru autos: single round lamp and twin-lamp versions. */
export function autoIn(q: number, variant = 0): Form {
  const k = new Form(q), near = q >= 0.5, LOW = autoGreen(variant), HIGH = enamel(0xf5b510), HOOD = CLOTH(variant & 1 ? 0xe5a51b : 0xf1b51c), W = 0.64, R = 0.205, n = near ? 30 : 20
  const wh = (f: Form) => { wheel(f, R, 0.105, 0.112, 'disc', { color: 0xc9ccce, rough: 0.4, metal: 0.4 }); f.wheel() }
  k.copies(wh, move(0, R, -1.0), move(0.54, R, 0.62), move(-0.54, R, 0.62))
  // Nose: rows from the floor up to the windscreen
  const nose = (y: number, front: number, w: number) => bow(w, -0.62, front, y, 2.6, n)
  // Lift the rolled lower edge over the steering assembly while keeping long side skirts.
  const skirt = (y: number, front: number, w: number, lift: number) => nose(y, front, w).map(([x, h, z]): V3 => [x, h + lift / (1 + (x / 0.235) ** 4), z])
  const rows = [skirt(0.29, -1.09, 0.51, 0.2), skirt(0.317, -1.135, 0.526, 0.19), skirt(0.42, -1.18, 0.543, 0.13), nose(0.63, -1.196, 0.561), nose(0.78, -1.163, 0.577), nose(0.865, -1.121, 0.583), nose(0.94, -1.067, 0.586), nose(0.973, -1.036, 0.586)]
  const lining = rows.map(r => r.map(([x, y, z]): V3 => [x * 0.97, y, z + 0.02]))
  k.skin(rows.slice(0, 5), LOW, { flip: true }).skin(rows.slice(4), HIGH, { flip: true }).skin(lining, { ...TRIM, ao: 0.5 })
  k.skin([rows[0], lining[0]], RUBBER, { double: true }).tube(rows[0], 0.012, TRIM, 48, 7)
  k.sweep(rows[4], [[-0.008, -0.012], [0.008, -0.012], [0.008, 0.012], [-0.008, 0.012]], TRIM).tube(nose(0.78, -1.173, 0.587), 0.005, CHROME, 56, 6)
  // Crown, fork sliders, exposed dampers and pressed guard with a turned lip.
  const guard = steps(-1.28, 1.55, near ? 18 : 9).map(a => [-1, -0.94, -0.72, 0, 0.72, 0.94, 1].map((u): V3 => {
    const d = 0.254 - 0.016 * u * u - 0.022 * u ** 12
    return [u * 0.085, R + Math.cos(a) * d, -1 + Math.sin(a) * d]
  }))
  k.skin(guard, LOW, { double: true }).tube(guard[0], 0.005, CHROME, 12, 6)
  k.rod([-0.125, R, -1], [0.125, R, -1], 0.017, CAST, 10).box(0.25, 0.055, 0.09, 0.014, CAST, 0, 0.505, -0.926)
  k.rod([0, 0.5, -0.926], [0, 0.72, -0.794], 0.042, TRIM, 10)
  k.both(f => {
    const a: V3 = [0.105, 0.302, -0.976], b: V3 = [0.105, 0.47, -0.935]
    f.rod([0.105, R, -1], a, 0.025, CAST, 10).rod(a, b, 0.014, CHROME, 10).rod(b, [0.105, 0.51, -0.926], 0.028, TRIM, 10)
    if (near) f.tube(coil(a, b, 0.024, 7), 0.0045, GLOSS, 66, 5)
    f.rod([0.105, R, -1], [0.074, 0.39, -1.11], 0.008, CAST, 7).rod([0.123, R, -1], [0.135, R, -1], 0.02, ALLOY, 6)
    f.rod([0.54, R, 0.62], [0.38, 0.28, 0.78], 0.034, TRIM, 8)
  })
  const headlight = (x: number, z: number, r: number) => {
    // Open housing: positive axial distances point forward from the bezel seat.
    const m = FRONT(0.655, z, x)
    k.lathe([[r * 0.85, -0.1], [r * 1.11, -0.014], [r * 1.09, -0.004], [r * 1.04, 0]], TRIM, m, 36)
    k.lathe([[r * 1.04, 0], [r * 1.04, 0.009], [r, 0.014], [r * 0.93, 0.014], [r * 0.9, 0.01], [r * 0.9, 0.004]], CHROME, m, 36)
    k.lathe([[r * 0.9, 0.004], [r * 0.72, -0.004], [r * 0.46, -0.012], [r * 0.2, -0.016]], { fx: 'flute', color: 0xd5dadd, rough: 0.18 }, m, 36)
    k.lathe([[r * 0.2, -0.016], [r * 0.18, -0.004], [r * 0.14, 0], [0, 0.002]], ALLOY, m, 36)
    k.lathe([[r * 0.9, 0.01], [r * 0.64, 0.017], [r * 0.32, 0.021], [0, 0.022]], { fx: 'glass', color: 0x36434a, metal: 0.09 }, m, 36)
  }
  if (variant & 1) for (const x of [-0.257, 0.257]) headlight(x, -1.208, 0.079)
  else headlight(0, -1.231, 0.1)
  k.both(f => {
    f.box(0.11, 0.064, 0.052, 0.023, TRIM, 0.438, 0.721, -1.049, 0, -0.72)
    f.box(0.092, 0.047, 0.037, 0.016, { ...AMBER, color: 0xf08314 }, 0.455, 0.721, -1.07, 0, -0.72)
  })
  // Stand the plate more upright than the sloping apron to reduce sky glare.
  const reg = move(0, 0.876, -1.143, 0.26, Math.PI)
  k.box(0.22, 0.05, 0.048, 0.005, TRIM, 0, 0.876, -1.111)
  k.boxAt(0.374, 0.098, 0.022, 0.008, TRIM, reg).add(new THREE.PlaneGeometry(0.36, 0.0864).translate(0, 0, 0.012), plateLook('trade'), reg)
  if (near) for (const x of [-.16,.16]) k.add(new THREE.SphereGeometry(.005, 10, 6).scale(1,1,.6).translate(x,.032,.0125), CAST, reg)

  // One continuous wrap from the scuttle to the header. Inset the glass at
  // its four corners, filling the returns to the door edges with painted steel.
  const screen = (t: number) => bow(0.586 - 0.018 * t, -0.62 + 0.085 * t, -1.036 + 0.14 * t, 0.973 + 0.568 * t, 2.6, n)
  const levels = [0, 0.054, 0.085, 0.15, 0.84, 0.91, 0.944, 1]
  const frame = levels.map(screen)
  const pane = frame.slice(1, -1).map((row, i) => {
    const edge = [0.134, 0.103, 0.09, 0.09, 0.103, 0.134][i] * n
    return steps(edge, n - edge, n).map(j => row[Math.floor(j)].map((c, axis) => lerp(c, row[Math.ceil(j)][axis], j % 1)) as V3)
  })
  k.skin(pane, { fx: 'glass', color: 0x23474c, metal: 0.2 }, { double: true })
  k.skin([frame[0], pane[0]], HIGH, { double: true }).skin([pane[5], frame[7]], HIGH, { double: true })
  for (const edge of [0, 5]) k.tube(pane[edge], 0.015, RUBBER, 64, 8)
  k.both(f => {
    const side = pane.map((row, i) => [frame[i + 1][0], row[0]])
    for (const [end, j] of [[0, 0], [7, 5]]) {
      const corner = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([frame[end][0], ...side[j], ...side[j], frame[end][0]].flat(), 3))
      corner.setIndex([0, 1, 2, 3, 5, 4])
      corner.computeVertexNormals()
      f.add(corner, HIGH)
    }
    f.skin(side, HIGH, { double: true }).tube(side.map(r => r[1]), 0.016, RUBBER, 24, 8)
    f.rod(frame[0][0], frame[7][0], 0.026, HIGH, 10).tube(rows.map(r => r[0]), 0.017, TRIM, 20, 7)
    f.ball(0.031, TRIM, 0.582, 1.051, -0.661).tube([[0.582, 1.051, -0.661], [0.661, 1.109, -0.705], [0.676, 1.226, -0.735]], 0.009, GLOSS, 12, 7)
    f.box(0.112, 0.154, 0.054, 0.026, TRIM, 0.676, 1.243, -0.735, 0, -0.32)
    f.box(0.097, 0.138, 0.009, 0.004, { ...CHROME, color: 0xb5c9d2 }, 0.667, 1.243, -0.709, 0, -0.32)
  })
  k.rod([0, 1.518, -0.91], [0, 1.518, -0.941], 0.019, TRIM, 10).rod([0, 1.518, -0.94], [-0.215, 1.236, -0.994], 0.007, GLOSS, 6)
  k.tube([[-0.105, 1.388, -0.948], [-0.215, 1.236, -0.986], [-0.331, 1.067, -0.999]], 0.009, RUBBER, 12, 6)
  // Floor, back tub, bench and engine cover
  k.box(1.07, 0.068, 1.02, 0.014, LOW, 0, 0.29, -0.161).box(1.0, 0.014, 0.9, 0.003, RUBBER, 0, 0.325, -0.15)
  k.box(0.85, 0.21, 0.95, 0.034, TRIM, 0, 0.338, 0.715)
  const tub = (y: number, w: number, zb: number, zfr = 0.22): V3[] => [[w, y, zfr], [w, y, zb - 0.12], [w * 0.97, y, zb - 0.04], [w * 0.88, y, zb], [0, y, zb + 0.02], [-w * 0.88, y, zb], [-w * 0.97, y, zb - 0.04], [-w, y, zb - 0.12], [-w, y, zfr]]
  const arch = steps(-Math.PI / 2, Math.PI / 2, near ? 18 : 10).map((a): V3 => [W, 0.255 + Math.cos(a) * 0.218, 0.62 + Math.sin(a) * 0.256])
  const T = [tub(0.255, W, 1.26), tub(0.74, W, 1.26), tub(0.95, W - 0.01, 1.22)]
  const lower = [T[0][0], ...arch, ...T[0].slice(1, -1), ...arch.slice().reverse().map(([x,y,z]): V3 => [-x,y,z]), T[0][8]]
  k.skin([lower, lower.map(([x,,z]): V3 => [x,0.74,z])], LOW, { double: true }).skin(T.slice(1), HIGH, { double: true })
  k.sweep(tub(0.74, W + 0.004, 1.264), [[-0.004, -0.009], [0.006, 0], [-0.004, 0.009]].map(([a, b]) => [-a, b] as [number, number]), CHROME)
  k.both((f) => {
    f.skin([[[W, 0.3, 0.22], [W, 0.95, 0.22]], [[W * 0.96, 0.3, 0.2], [W * 0.96, 0.95, 0.2]]], TRIM, { double: true })
    f.skin([arch, arch.map(([,y,z]): V3 => [0.41,y,z])], RUBBER, { double: true }).tube(arch, 0.014, TRIM, 32, 7)
    f.box(0.16, 0.16, 0.012, 0.005, RUBBER, 0.553, 0.186, 0.889, -0.12)
    f.rod([0.614, 0.307, 0.219], [0.609, 1.56, 0.2], 0.017, TRIM, 8)
    f.box(0.167, 0.065, 0.88, 0.015, LOW, 0.593, 0.285, -0.171).box(0.145, 0.018, 0.802, 0.005, RUBBER, 0.597, 0.323, -0.181)
    f.rod([0.676, 0.292, -0.578], [0.676, 0.292, 0.226], 0.009, CHROME, 7)
    if (near) for (const x of [0.558, 0.593, 0.628]) f.box(0.012, 0.005, 0.76, 0, TRIM, x, 0.334, -0.18)
    f.tube([[0.612, 0.83, 0.22], [0.612, 0.89, 0.142], [0.612, 1.172, 0.142], [0.612, 1.22, 0.21]], 0.012, CHROME, 18, 8)
    f.tube([[0.57, 0.95, -0.6], [0.6, 0.72, -0.48], [0.6, 0.45, -0.44], [0.58, 0.32, -0.42]], 0.014, HIGH, 10, 7)
  })
  const vinyl: Look = { color: 0x61362a, rough: 0.54 }
  k.box(1.14, 0.14, 0.44, 0.05, vinyl, 0, 0.64, 0.56).box(1.14, 0.46, 0.12, 0.05, vinyl, 0, 0.93, 0.84, 0.16).box(1.12, 0.125, 0.44, 0.015, TRIM, 0, 0.544, 0.56)
  k.rod([-0.524, 0.658, 0.34], [0.524, 0.658, 0.34], 0.005, { color: 0xc49961 }, 6)
  if (near) for (const x of steps(-0.45, 0.45, 9)) k.box(0.094, 0.334, 0.045, 0.022, vinyl, x, 0.936, 0.791, 0.16)
  k.box(0.42, 0.1, 0.36, 0.04, SEAT, 0, 0.66, -0.3).box(0.36, 0.3, 0.3, 0.02, TRIM, 0, 0.46, -0.3).box(0.42, 0.3, 0.06, 0.025, SEAT, 0, 0.88, -0.1, 0.1)
  // Handlebar, meter
  const bar = move(0, 1.005, -0.635, Math.PI / 2)
  driver(k, 0, 0.71, -0.32, 1.69, bar, 0.27, Math.atan2(.07, .1))
  for (const x of [-0.26, 0.26]) passenger(k, x, 0.71, 0.54, 1.68, 'taxi', 0.33)
  k.rod([0, 0.5, -0.86], [0, 0.98, -0.72], 0.02, TRIM, 8)
  k.joint(bar, () => k.both((f) => f.tube([[0, 0.99, -0.72], [0.14, 1.02, -0.71], [0.3, 1.0, -0.62]], 0.0125, CHROME, 10, 7).rod([0.22, 1.012, -0.67], [0.32, 0.997, -0.6], 0.018, RUBBER, 8, 0.018, false)))
  k.box(0.12, 0.09, 0.05, 0.01, TRIM, -0.3, 1.02, -0.72).box(0.09, 0.03, 0.004, 0, { color: 0x3a0c08, rough: 0.1 }, -0.3, 1.03, -0.693)
  k.box(0.88, 0.095, 0.21, 0.036, TRIM, 0, 0.921, -0.804).box(0.137, 0.122, 0.11, 0.028, GLOSS, 0, 0.94, -0.774, -0.48)
  k.disc(0.043, ALLOY, [0, 0.968, -0.722], [0, 0.46, 0.89]).disc(0.036, SEAT, [0, 0.97, -0.719], [0, 0.46, 0.89])
  k.rod([-0.48, 1.045, -0.052], [0.48, 1.045, -0.052], 0.014, CHROME, 8)
  k.both(f => f.rod([0.467, 0.313, -0.052], [0.467, 1.045, -0.052], 0.015, TRIM, 8))
  // Hood: arched canvas on hoops, dropping behind the bench, with a small window
  const hoop = (z: number, y: number, w: number, side: number): V3[] => [[w, side, z], [w, y - 0.12, z], [w * 0.95, y - 0.05, z], [w * 0.8, y - 0.012, z], [w * 0.4, y, z], [0, y + 0.004, z], [-w * 0.4, y, z], [-w * 0.8, y - 0.012, z], [-w * 0.95, y - 0.05, z], [-w, y - 0.12, z], [-w, side, z]]
  const hem = frame[7].map(([x,y,z]): V3 => [x * 1.037, y - 0.018, z - 0.053])
  const cap = hem.map(([x,y,z]): V3 => [x * 1.015, y + 0.076 - 0.047 * (x / 0.59) ** 6, z + 0.023])
  const first = hoop(-0.455, 1.671, 0.623, 1.506)
  const crown = steps(0, 10, n).map(j => first[Math.floor(j)].map((c, axis) => lerp(c, first[Math.ceil(j)][axis], j % 1)) as V3)
  k.skin([frame[7], hem], TRIM, { double: true }).skin([hem, cap, crown], HOOD, { double: true })
  k.tube(hem, 0.011, RUBBER, 64, 7).tube(frame[7], 0.018, TRIM, 56, 8)
  const sag = [first, hoop(-0.173, 1.675, 0.626, 1.49), hoop(0.11, 1.71, 0.638, 1.512), hoop(0.236, 1.7, 0.641, 1.465), hoop(0.39, 1.685, 0.643, 1.072), hoop(0.495, 1.692, 0.643, 0.95), hoop(0.615, 1.706, 0.642, 0.95), hoop(0.82, 1.673, 0.637, 0.95), hoop(1.0, 1.675, 0.63, 0.95), hoop(1.12, 1.58, 0.617, 0.95), hoop(1.2, 1.4, 0.605, 0.95), hoop(1.23, 1.1, 0.6, 0.95)]
  k.skin(sag, HOOD, { flip: true }).skin(sag.map((r) => r.map(([x, y, z]) => [x * 0.98, y - 0.012, z - 0.004] as V3)), { ...CLOTH(0x2a2a28), ao: 0.55 })
  k.skin([[[-0.6, 0.94, 1.232], [0.6, 0.94, 1.232]], [[-0.6, 1.1, 1.232], [0.6, 1.1, 1.232]]], HOOD, { double: true })
  k.box(0.656, 0.228, 0.024, 0.011, RUBBER, 0, 1.277, 1.214, -0.1).box(0.62, 0.194, 0.012, 0.005, { color: 0x253134, rough: 0.12 }, 0, 1.279, 1.228, -0.1)
  for (const i of [0, 2, 6, 8]) k.sweep(sag[i].map(([x, y, z]) => [x * 1.003, y + 0.002, z] as V3), [[-0.007, -0.002], [0.007, -0.002], [0.006, 0.002], [-0.006, 0.002]], { ...HOOD, color: 0xda9f1e }, { up: [0, 0, 1] })
  k.both(f => {
    f.tube([hem[0], ...sag.map(r => r[0])], 0.009, CLOTH(0x98621a), 56, 7)
    if (near) for (const i of [5, 6, 7, 8, 9]) {
      const [x,y,z] = sag[i][0]
      f.rod([x - 0.006, y + 0.022, z], [x + 0.009, y + 0.022, z], 0.01, ALLOY, 8)
    }
  })
  // Back: lamps, louvres, bumper, plate
  k.both((f) => f.box(0.09, 0.16, 0.03, 0.01, TRIM, 0.5, 0.58, 1.262).box(0.075, 0.07, 0.02, 0.006, RED, 0.5, 0.615, 1.275).box(0.075, 0.055, 0.02, 0.006, AMBER, 0.5, 0.545, 1.275))
  if (near) for (const i of range(7)) k.box(0.5, 0.012, 0.012, 0.003, TRIM, 0, 0.5 + i * 0.03, 1.278, 0.5)
  k.box(1.16, 0.05, 0.04, 0.015, TRIM, 0, 0.36, 1.3)
  plate(k, 0.845, 1.274, -0.19, 'squareTrade')
  k.ground(0.9, 2.2, 0.28, 0.75)
  return k
}

/** Thai tuk-tuk: open body, chrome rails, high steel roof. */
export function tukThai(q: number, variant = 0): Form {
  const k = new Form(q), near = q >= 0.5, MAIN = enamel([0x14479c, 0xb3201e, 0x1c7a52][variant % 3]), SUN = enamel(0xf0b400), W = 0.68, n = near ? 18 : 8
  const wh = (f: Form) => { wheel(f, 0.245, 0.135, 0.15, 'cast', CHROME, false); f.wheel() }
  k.copies(wh, move(0, 0.245, -1.18), move(0.6, 0.245, 0.85), move(-0.6, 0.245, 0.85))
  // Nose cowl and guard
  const nose = (y: number, front: number, w: number) => bow(w, -0.8, front, y, 2.2, n)
  const rows = ([[0.5, -1.2, 0.24], [0.6, -1.34, 0.3], [0.78, -1.36, 0.38], [0.95, -1.24, 0.46], [1.04, -1.12, 0.5]] as [number, number, number][]).map(([y, f, w]) => nose(y, f, w))
  k.skin(rows, MAIN, { flip: true }).skin(rows.map((r) => r.map(([x, y, z]) => [x * 0.96, y, z + 0.025] as V3)), { ...TRIM, ao: 0.5 }).sweep(nose(0.86, -1.318, 0.425), [[-0.004, -0.012], [0.007, 0], [-0.004, 0.012]], CHROME)
  k.skin(steps(-1.25, 1.2, near ? 12 : 5).map((a) => [-0.11, -0.1, 0, 0.1, 0.11].map((x) => { const d = 0.31 - (Math.abs(x) > 0.105 ? 0.05 : 0); return [x, 0.245 + Math.cos(a) * d, -1.18 + Math.sin(a) * d] as V3 })), SUN, { double: true })
  k.both((f) => f.rod([0.095, 0.245, -1.18], [0.07, 0.62, -1.08], 0.022, CHROME, 8))
  roundLamp(k, 0.74, -1.375, 0.095, CHROME, 0, 0.06); for (const x of [-0.27, 0.27]) roundLamp(k, 0.72, -1.27, 0.055, CHROME, x, 0.05)
  k.both((f) => f.ball(0.03, AMBER, 0.36, 0.88, -1.14, 1, 1, 0.7, 10))
  k.tube([[-0.36, 0.5, -1.1], [-0.34, 0.5, -1.38], [0, 0.5, -1.5], [0.34, 0.5, -1.38], [0.36, 0.5, -1.1]], 0.018, CHROME, near ? 24 : 8, 8)
  // Windscreen
  const ws = (t: number) => steps(-1, 1, near ? 10 : 4).map((u) => [u * lerp(0.5, 0.56, t), 1.04 + t * 0.6, lerp(-1.1, -0.92, t) + u * u * 0.26] as V3)
  for (const flip of [false, true]) k.skin([ws(0), ws(1)], { fx: 'glass', color: 0x14191a, metal: 0.24 }, { flip })
  for (const t of [0, 1]) k.sweep(ws(t), [[-0.01, -0.012], [0.01, -0.012], [0.01, 0.012], [-0.01, 0.012]], CHROME)
  // Floor and side sills, rear body
  k.box(1.3, 0.05, 2.0, 0.012, MAIN, 0, 0.42, 0.18).box(1.2, 0.012, 1.0, 0.003, RUBBER, 0, 0.45, -0.25)
  k.both((f) => {
    f.box(0.06, 0.13, 1.96, 0.015, MAIN, W, 0.42, 0.18).box(0.012, 0.03, 1.94, 0.004, CHROME, W + 0.034, 0.42, 0.18)
    // Guards over the back wheels
    f.skin(steps(-1.5, 1.5, near ? 12 : 6).map((a) => [0.5, 0.7, 0.72].map((x, i) => [x, 0.245 + Math.cos(a) * (0.33 - (i === 2 ? 0.04 : 0)), 0.85 + Math.sin(a) * 0.33] as V3)), SUN, { double: true })
    // Chrome rails with bent ends beside the passengers, roof posts
    for (const h of [0.72, 0.86, 1.0]) f.tube([[W, h, 0.5], [W + 0.015, h + 0.01, 0.8], [W, h, 1.22], [0.5, h, 1.3]], 0.011, CHROME, near ? 16 : 6, 7)
    f.rod([W, 0.46, 0.46], [W - 0.02, 1.72, 0.42], 0.017, CHROME, 8).rod([W - 0.03, 0.5, 1.24], [W - 0.05, 1.72, 1.2], 0.017, CHROME, 8).tube([[0.5, 1.04, -0.84], [0.57, 1.3, -0.78], [0.6, 1.7, -0.66]], 0.017, CHROME, 8, 8)
  })
  k.box(1.24, 0.3, 0.5, 0.02, MAIN, 0, 0.6, 0.95).box(1.22, 0.13, 0.52, 0.05, { color: 0x8b1420, rough: 0.5 }, 0, 0.8, 0.94).box(1.22, 0.46, 0.13, 0.05, { color: 0x8b1420, rough: 0.5 }, 0, 1.1, 1.2, 0.14)
  if (near) for (const x of steps(-0.45, 0.45, 5)) for (const y of [1.0, 1.17]) k.ball(0.014, SUN, x, y, 1.132 + (y - 1.1) * 0.14, 1, 1, 0.5, 8)
  k.box(1.2, 0.5, 0.03, 0.01, MAIN, 0, 0.72, 1.3)
  k.box(0.44, 0.1, 0.36, 0.04, { color: 0x8b1420, rough: 0.5 }, 0, 0.76, -0.42).box(0.38, 0.28, 0.32, 0.02, TRIM, 0, 0.58, -0.42).box(0.42, 0.3, 0.06, 0.03, { color: 0x8b1420, rough: 0.5 }, 0, 0.98, -0.22, 0.1)
  const bar = move(0, 1.035, -0.76, Math.PI / 2)
  driver(k, 0, 0.81, -0.44, 1.74, bar, 0.3, Math.atan2(.08, .1))
  for (const x of [-0.28, 0.28]) passenger(k, x, 0.865, 0.92, 1.73, 'taxi', 0.46)
  k.rod([0, 0.6, -1.0], [0, 1.02, -0.88], 0.02, CHROME, 8)
  k.joint(bar, () => k.both((f) => f.tube([[0, 1.03, -0.88], [0.16, 1.06, -0.86], [0.33, 1.03, -0.74]], 0.013, CHROME, 10, 7).rod([0.25, 1.045, -0.8], [0.35, 1.025, -0.72], 0.018, RUBBER, 8, 0.018, false)))
  // Roof with raised signboard and frieze
  body(k, [[-1.06, 1.72, 0.6, 0.02, 5], [-0.9, 1.755, 0.68, 0.04, 6], [0.2, 1.79, 0.71, 0.05, 6], [1.2, 1.76, 0.7, 0.045, 6], [1.34, 1.72, 0.64, 0.02, 5]], MAIN, { sides: 24, fine: 3 })
  k.box(0.94, 0.15, 0.05, 0.015, { color: 0xf4eed8, rough: 0.35, glow: 0.3 }, 0, 1.9, -0.86).box(0.98, 0.02, 0.07, 0.006, CHROME, 0, 1.985, -0.86)
  if (near) { for (const x of steps(-0.36, 0.36, 8)) k.box(x % 0.18 < 0.05 ? 0.05 : 0.034, 0.07, 0.003, 0, { color: 0x9c1d1b, rough: 0.5 }, x, 1.9, -0.887); k.both((f) => { for (const z of steps(-0.8, 1.15, 13)) f.box(0.012, 0.05, 0.09, 0.004, z * 100 % 3 < 1.5 ? SUN : CHROME, 0.705, 1.725, z) }) }
  // Back lamps, plate, exhaust, mud flaps
  k.both((f) => f.box(0.1, 0.18, 0.035, 0.012, CHROME, 0.51, 0.72, 1.32).box(0.08, 0.08, 0.02, 0.006, RED, 0.51, 0.76, 1.34).box(0.08, 0.055, 0.02, 0.006, AMBER, 0.51, 0.685, 1.34).box(0.18, 0.2, 0.008, 0.002, RUBBER, 0.6, 0.3, 1.2))
  k.tube([[-0.42, 0.44, 1.38], [-0.4, 0.42, 1.44], [0.4, 0.42, 1.44], [0.42, 0.44, 1.38]], 0.02, CHROME, near ? 16 : 6, 8)
  plate(k, 0.66, 1.322, 0, 'squareTrade'); k.rod([0.28, 0.33, 0.7], [0.28, 0.33, 1.46], 0.035, { ...CHROME, rough: 0.25 }, 12, 0.035, false)
  mirrors(k, 0.52, 1.1, -0.86, 0.22, CHROME)
  k.ground(1.0, 2.3, 0.28, 0.75)
  return k
}
export function tukFar(kind: 'in' | 'th', variant = 0): Form {
  const k = new Form(0.25), th = kind === 'th', LOW = th ? enamel([0x14479c, 0xb3201e, 0x1c7a52][variant % 3]) : autoGreen(variant), TOP: Look = th ? LOW : CLOTH(0xd9a514)
  const b = (w: number, h: number, d: number, l: Look, x: number, y: number, z: number, rx = 0) => k.add(new THREE.BoxGeometry(w, h, d), l, move(x, y, z, rx))
  const r = th ? 0.245 : 0.205, xr = th ? 0.6 : 0.54, zr = th ? 0.85 : 0.62, zf = th ? -1.18 : -1.0
  for (const [x, z] of [[0, zf], [xr, zr], [-xr, zr]]) k.add(new THREE.CylinderGeometry(r, r, 0.12, 8).rotateZ(Math.PI / 2).translate(x, r, z), { color: 0x1b1b1c, rough: 0.8 })
  const rows = (th ? [[0.45, -1.3, 0.28], [0.8, -1.36, 0.4], [1.04, -1.12, 0.5]] : [[0.3, -1.1, 0.38], [0.65, -1.22, 0.5], [1.0, -0.98, 0.585]]).map(([y, f, w]) => bow(w, th ? -0.8 : -0.62, f, y, 2.4, 6))
  k.skin(rows, LOW, { flip: true })
  const top = th ? 1.72 : 1.6, wz = th ? -1.05 : -0.9
  // The sides are open at this distance. Keep silhouettes in the same seat order.
  for (const x of [0, th ? -0.28 : -0.26, th ? 0.28 : 0.26]) {
    const z = x ? (th ? 0.92 : 0.54) : (th ? -0.44 : -0.32), person = new Form(k.q)
    person.ball(1, { color: 0x445260, fx: 'cloth', rough: 0.86 }, x, top - 0.54, z, 0.19, 0.33, 0.14, 12)
    person.ball(1, { color: 0x694533 }, x, top - 0.17, z, 0.098, 0.13, 0.11, 12)
    k.occupant(person, x ? 'taxi' : 'driver')
  }
  k.skin([steps(-0.55, 0.55, 2).map((x) => [x, 1.02, wz + x * x * 0.7] as V3), steps(-0.55, 0.55, 2).map((x) => [x, top - 0.1, wz + 0.14 + x * x * 0.7] as V3)], { color: 0x11181b, rough: 0.06 }, { double: true })
  if (th) { b(1.36, 0.14, 1.96, LOW, 0, 0.42, 0.18); b(1.24, 0.55, 0.45, { color: 0x8b1420, rough: 0.6 }, 0, 0.83, 1.05); b(1.42, 0.09, 2.4, LOW, 0, 1.75, 0.14); b(0.94, 0.16, 0.05, { color: 0xf4eed8, rough: 0.35, glow: 0.3 }, 0, 1.9, -0.86); k.both((f) => { f.add(new THREE.BoxGeometry(0.03, 1.28, 0.03), CHROME, move(0.67, 1.08, 0.45)).add(new THREE.BoxGeometry(0.03, 1.28, 0.03), CHROME, move(0.64, 1.08, 1.22)).add(new THREE.BoxGeometry(0.03, 0.7, 0.03), CHROME, move(0.55, 1.4, -0.75)).add(new THREE.BoxGeometry(0.02, 0.34, 0.8), CHROME, move(0.69, 0.86, 0.86)) }) }
  else { b(1.14, 0.06, 1.75, LOW, 0, 0.3, 0.02); b(1.27, 0.65, 1.03, LOW, 0, 0.63, 0.74); b(1.26, 0.78, 0.82, TOP, 0, 1.32, 0.82); b(1.2, 0.14, 1.3, TOP, 0, 1.63, -0.2); k.both((f) => f.add(new THREE.BoxGeometry(0.03, 0.6, 0.03), TRIM, move(0.55, 1.26, -0.58))) ; b(0.4, 0.5, 0.4, SEAT, 0, 0.7, -0.25) }
  return k.ground(0.9, 2.2, 0.28, 0.75)
}

export { type Station }
