import * as THREE from 'three'
import { carFar, carForm } from './car'
import { lorryCab } from './work'
import { plate } from './fittings'
import { Form, move, type Look, type V3 } from './form'
import { range, steps } from './curves'
import { ALLOY, CHROME, DARK, GLOSS, TRIM, carWheel } from './wheel'

const CAB = -2.27, REAR = 1.62, W = 2.08, Z0 = -1.2, Z1 = 3.18, Y0 = 1.0, Y1 = 3.12
const WHITE: Look = { color: 0xe4e5e1, rough: 0.42, enamel: true }, RED: Look = { color: 0x8c0a0c, rough: 0.2, fx: 'lens' }, AMBER: Look = { color: 0xb35608, rough: 0.2, fx: 'lens' }

/** Light lorry with a box body. Variant 1 has a wooden-sided open bed with goods under a tarpaulin. */
export function boxTruck(q: number, variant = 0): Form {
  const k = new Form(q), near = q >= 0.5, open = variant & 1
  k.include(carForm({ ...lorryCab, plates: 'trade' }, q), move(0, 0, CAB))
  // Wing guards behind the front wheels, chassis, cross members
  k.both((f) => {
    f.box(0.07, 0.2, 5.1, 0.01, { ...TRIM, ao: 0.7 }, 0.4, 0.78, 0.6)
    const w = lorryCab.wheel, wh = carWheel(q, w.r, w.w, w.rim, 'steel', w.look!)
    f.include(wh, move(0.86, w.r, REAR)); if (near) f.include(carWheel(0.45, w.r, w.w, w.rim, 'steel', w.look!), move(0.61, w.r, REAR))
    // Mudguard, flap, side guard rails
    f.skin(steps(-1.25, 1.45, near ? 12 : 5).map((a) => [0.5, 0.98, 1.0].map((x, i) => [x, w.r + Math.cos(a) * (0.46 - (i === 2 ? 0.05 : 0)), REAR + Math.sin(a) * 0.46] as V3)), TRIM, { double: true }).box(0.42, 0.36, 0.01, 0.002, TRIM, 0.76, 0.42, REAR + 0.5)
    for (const y of [0.52, 0.74]) f.box(0.03, 0.08, 1.75, 0.01, ALLOY, 0.99, y, 0.06)
    for (const z of [-0.7, 0.05, 0.8]) f.box(0.03, 0.4, 0.05, 0.006, ALLOY, 0.965, 0.74, z)
  })
  k.box(0.3, 0.28, 0.6, 0.03, DARK, 0, 0.42, REAR).rod([-0.8, 0.385, REAR], [0.8, 0.385, REAR], 0.055, DARK, 10)
  for (const z of [-0.8, 0.4, 1.0, 2.3, 3.0]) k.box(0.78, 0.14, 0.06, 0, { ...DARK, ao: 0.4 }, 0, 0.8, z)
  k.lathe([[0.01, -0.42], [0.2, -0.4], [0.21, -0.38], [0.21, 0.38], [0.2, 0.4], [0.01, 0.42]], { color: 0x9c9fa1, rough: 0.35, metal: 0.8 }, move(-0.68, 0.62, -0.35, Math.PI / 2), 20).box(0.42, 0.36, 0.5, 0.02, TRIM, 0.68, 0.64, -0.5).rod([-0.5, 0.42, 0.4], [-0.5, 0.42, 1.0], 0.07, { ...ALLOY, rough: 0.5 }, 12, 0.07, false)

  if (open) flatbed(k, near)
  else {
    // Box: panels, corner posts and rails of extruded alloy, rivets, corner caps
    k.box(W, Y1 - Y0, Z1 - Z0, 0.02, WHITE, 0, (Y0 + Y1) / 2, (Z0 + Z1) / 2)
    k.both((f) => {
      for (const z of [Z0 + 0.03, Z1 - 0.03]) f.box(0.07, Y1 - Y0 + 0.02, 0.075, 0.015, ALLOY, W / 2 - 0.02, (Y0 + Y1) / 2, z)
      for (const [y, h] of [[Y1 - 0.03, 0.08], [Y0 + 0.04, 0.12]]) f.box(0.05, h, Z1 - Z0 + 0.01, 0.012, ALLOY, W / 2 - 0.012, y, (Z0 + Z1) / 2)
      if (near) { for (const z of steps(Z0 + 0.62, Z1 - 0.62, 5)) f.box(0.006, Y1 - Y0 - 0.2, 0.045, 0.002, WHITE, W / 2 + 0.002, (Y0 + Y1) / 2, z); for (const z of steps(Z0 + 0.12, Z1 - 0.12, 24)) for (const y of [Y0 + 0.07, Y1 - 0.04]) f.ball(0.007, ALLOY, W / 2 + 0.014, y, z, 0.6, 1, 1, 6) }
      // Marker lamps and reflecting strip
      for (const z of [Z0 + 0.4, 0.6, Z1 - 0.5]) f.box(0.012, 0.03, 0.09, 0.004, AMBER, W / 2 + 0.014, Y0 + 0.03, z)
      f.box(0.05, 0.035, 0.03, 0.006, RED, W / 2 - 0.05, Y1 - 0.03, Z1 + 0.02)
    })
    k.box(W - 0.02, 0.09, 0.05, 0.012, ALLOY, 0, Y1 - 0.03, Z1).box(W - 0.02, 0.12, 0.05, 0.012, ALLOY, 0, Y0 + 0.04, Z1)
    // Livery: two plain slanted bands in the paint of the cab
    for (const s of [1, -1]) for (const [z, w] of [[0.55, 0.5], [1.25, 0.18]]) { const p = (y: number, d: number): V3 => [s * (W / 2 + 0.0035), y, z + d + (y - Y0) * 0.45]; k.skin([[p(Y0 + 0.12, 0), p(Y0 + 0.12, w)], [p(Y1 - 0.09, 0), p(Y1 - 0.09, w)]], { paint: true, rough: 0.4 }, { flip: s < 0 }) }
    // Doors at the back: gap, hinges, locking bars with cams and handles
    k.box(0.012, Y1 - Y0 - 0.2, 0.012, 0, DARK, 0, (Y0 + Y1) / 2, Z1 + 0.001)
    k.both((f) => {
      for (const x of [0.12, 0.62]) { f.rod([x, Y0 + 0.03, Z1 + 0.045], [x, Y1 - 0.02, Z1 + 0.045], 0.0135, CHROME, 8); if (near) { for (const y of [Y0 + 0.2, Y0 + 0.75, Y0 + 1.35, Y1 - 0.2]) f.box(0.06, 0.045, 0.045, 0.008, ALLOY, x, y, Z1 + 0.025); f.box(0.24, 0.022, 0.014, 0.004, CHROME, x + 0.11, Y0 + 0.48, Z1 + 0.06) } }
      if (near) for (const y of [Y0 + 0.24, Y0 + 0.8, Y0 + 1.36, Y1 - 0.28]) f.box(0.13, 0.05, 0.02, 0.006, ALLOY, W / 2 - 0.07, y, Z1 + 0.012).rod([W / 2 - 0.005, y - 0.04, Z1 + 0.015], [W / 2 - 0.005, y + 0.04, Z1 + 0.015], 0.012, ALLOY, 8, 0.012, false)
    })
    // Wind deflector on the cab
    k.skin(steps(0, 1, near ? 6 : 2).map((t) => steps(-1, 1, near ? 10 : 4).map((u) => [u * (0.8 + t * 0.14), 2.25 + t * 0.68, CAB - 0.35 + t * t * 0.95 + u * u * 0.22] as V3)), { paint: true, rough: 0.4 }, { double: true })
  }
  // Underrun bar with lamps and plate
  k.box(1.9, 0.12, 0.05, 0.012, TRIM, 0, 0.56, Z1 - 0.04).both((f) => { f.box(0.06, 0.32, 0.05, 0.006, TRIM, 0.42, 0.72, Z1 - 0.06).box(0.34, 0.1, 0.03, 0.01, GLOSS, 0.75, 0.72, Z1 - 0.01); [RED, AMBER, { ...RED, color: 0xc4c8c9 }].forEach((l, i) => f.box(0.095, 0.075, 0.02, 0.008, l as Look, 0.86 - i * 0.105, 0.72, Z1 + 0.006)) })
  plate(k, move(0, 0.72, Z1 - 0.02), 'trade', near)
  return k.ground(1.65, 4.0, 0.35, 0.8, 0, 0.9)
}

function flatbed(k: Form, near: boolean) {
  const wood: Look = { surf: 'wood', color: 0x8a6a45, rough: 0.7 }, paint: Look = { paint: true, rough: 0.4 }, c = (Z0 + Z1) / 2, L = Z1 - Z0
  k.box(W, 0.09, L, 0.01, wood, 0, Y0 + 0.02, c)
  for (const s of [1, -1]) {
    for (const i of range(3)) k.box(0.035, 0.17, L - 0.02, 0.008, paint, s * (W / 2 - 0.02), Y0 + 0.17 + i * 0.185, c)
    if (near) for (const z of steps(Z0 + 0.05, Z1 - 0.05, 6)) k.box(0.05, 0.58, 0.06, 0.008, TRIM, s * (W / 2 - 0.005), Y0 + 0.34, z)
    for (const i of range(3)) k.box(W - 0.05, 0.17, 0.035, 0.008, paint, 0, Y0 + 0.17 + i * 0.185, s > 0 ? Z1 - 0.02 : Z0 + 0.02)
  }
  // Load under a sheet: a soft lumpy cover tied down over the sides
  const n = near ? 26 : 9, m = near ? 16 : 6
  const rows = steps(0, 1, n).map((t) => steps(-1, 1, m).map((u) => {
    const z = Z0 + 0.12 + t * (L - 0.24), e = Math.min(1, Math.min(t, 1 - t) * 9), side = 1 - Math.abs(u) ** 5
    const lump = 0.09 * Math.sin(t * 9 + u * 2) + 0.05 * Math.sin(t * 21 - u * 5) + 0.02 * Math.sin(u * 17 + t * 31)
    return [u * (W / 2 - 0.06), Y0 + 0.6 + (0.5 + lump) * side * Math.sqrt(e) + 0.012 * Math.sin(t * 60) * (1 - side), z] as V3
  }))
  k.skin(rows, { color: 0x3f5b46, rough: 0.8, fx: 'cloth' }, { flip: true })
  if (near) for (const t of [0.15, 0.38, 0.62, 0.85]) { const r = rows[Math.round(t * n)]; k.tube(r.map(([x, y, z]) => [x * 1.015, y + 0.014, z] as V3), 0.009, { color: 0xd8c9a0, rough: 0.9, fx: 'rope' }, 34, 5) }
}

export function truckFar(variant = 0): Form {
  const k = new Form(0.25), b = (w: number, h: number, d: number, l: Look, x: number, y: number, z: number) => k.add(new THREE.BoxGeometry(w, h, d), l, move(x, y, z))
  k.include(carFar(lorryCab), move(0, 0, CAB))
  if (variant & 1) { b(W, 0.6, Z1 - Z0, { paint: true, rough: 0.4 }, 0, Y0 + 0.3, (Z0 + Z1) / 2); b(W - 0.2, 0.45, Z1 - Z0 - 0.4, { color: 0x3f5b46, rough: 0.8 }, 0, Y0 + 0.8, (Z0 + Z1) / 2) } else b(W, Y1 - Y0, Z1 - Z0, WHITE, 0, (Y0 + Y1) / 2, (Z0 + Z1) / 2)
  b(0.9, 0.2, 5, TRIM, 0, 0.82, 0.6)
  k.both((f) => f.add(new THREE.CylinderGeometry(0.385, 0.385, 0.45, 8).rotateZ(Math.PI / 2).translate(0.76, 0.385, REAR), { color: 0x1a1a1b, rough: 0.8 }))
  return k
}
