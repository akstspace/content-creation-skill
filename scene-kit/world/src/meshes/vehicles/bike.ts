import * as THREE from 'three'
import { Form, move, type Look, type V3 } from './form'
import { lerp, range, steps } from './curves'
import { GLOSS, TRIM, tyre } from './wheel'
import { CITY } from './bike-fit'
import { rider } from './driver'

export const PAINT: Look = { paint: true, rough: 0.4 }
/** Metal of a bicycle that stands outside: the plating has gone dull and grey, or it would shine like a mirror. */
const CHROME: Look = { color: 0x86898b, rough: 0.3, metal: 0.96 }, ALLOY: Look = { color: 0x8a8d90, rough: 0.42, metal: 0.9 }, RIM: Look = { color: 0x787b7d, rough: 0.4, metal: 0.92 }, RUST: Look = { color: 0x5b3a26, rough: 0.85, metal: 0.25 }
const LEATHER: Look = { color: 0x3b2417, rough: 0.55 }, RUBBER: Look = { color: 0x141415, rough: 0.8 }
const CABLE: Look = { color: 0x0e0e0f, rough: 0.5 }, SPOKE: Look = { color: 0x8d9092, rough: 0.34, metal: 0.9 }
const CHAIN: Look = { color: 0x54463a, rough: 0.55, metal: 0.6, fx: 'rope' }
type Vec = V3

/** Spoked wheel round the x axis at the origin. */
export function spoked(k: Form, r: number, w: number, { rim = ALLOY as Look, spokes = 36, hub = 0.032, deep = 0.018, gauge = 0.0011, wall }: { rim?: Look; spokes?: number; hub?: number; deep?: number; gauge?: number; wall?: Look } = {}) {
  const far = k.q < 0.5, bead = r - w * 0.92, X = new THREE.Matrix4().makeRotationZ(-Math.PI / 2)
  tyre(k, r, bead, w, far ? 44 : 44, true)
  if (wall) for (const s of [1, -1]) k.add(new THREE.TorusGeometry(r - w * 0.55, 0.0035, 4, far ? 16 : 40).rotateY(Math.PI / 2).translate(s * w * 0.49, 0, 0), wall)
  const b = w * 0.36, seg = far ? 44 : 44
  k.lathe([[bead + 0.004, -b], [bead - deep * 0.5, -b], [bead - deep, -b * 0.35], [bead - deep, b * 0.35], [bead - deep * 0.5, b], [bead + 0.004, b]].reverse() as [number, number][], rim, X, seg)
  const f = hub, hr = 0.021
  k.lathe([[0.004, f + 0.02], [0.009, f + 0.018], [0.01, f + 0.004], [hr, f + 0.002], [hr, f - 0.002], [0.013, f - 0.008], [0.013, -f + 0.008], [hr, -f + 0.002], [hr, -f - 0.002], [0.01, -f - 0.004], [0.009, -f - 0.018], [0.004, -f - 0.02]].reverse() as [number, number][], { ...ALLOY, rough: 0.35 }, X, 14)
  const n = far ? 14 : spokes
  for (const i of range(n)) {
    // Tangent lacing: neighbours lean opposite ways and alternate between the flanges.
    const a = (i / n) * Math.PI * 2, s = i % 2 ? 1 : -1, t = a + (i % 4 < 2 ? 0.95 : -0.95)
    k.rod([s * f, Math.cos(t) * hr * 0.88, Math.sin(t) * hr * 0.88], [s * 0.003, Math.cos(a) * (bead - deep + 0.001), Math.sin(a) * (bead - deep + 0.001)], far ? gauge * 1.5 : gauge, SPOKE, far ? 3 : 4)
  }
  if (!far) k.rod([0, bead - deep, 0.03], [0, bead - deep - 0.032, 0.03], 0.003, RUBBER, 5)
}

/** Mudguard: a curved strip round the axle at (y, z) from angle a0 to a1 (0 = up, positive towards the back). */
function guard(k: Form, y: number, z: number, r: number, w: number, a0: number, a1: number, look: Look, flap = false) {
  const n = k.q < 0.5 ? 7 : 18, pts = steps(a0, a1, n), prof: [number, number][] = [[-w / 2, -0.012], [-w * 0.36, -0.001], [0, 0.004], [w * 0.36, -0.001], [w / 2, -0.012]]
  const rows = pts.map((a) => prof.map(([x, d]) => [x, y + Math.cos(a) * (r + d), z + Math.sin(a) * (r + d)] as Vec))
  k.skin(rows, look, { double: true, flip: false })
  if (flap) { const a = a1 - 0.02; k.box(0.035, 0.05, 0.004, 0.001, { color: 0x9c0d0d, rough: 0.2, fx: 'lens' }, 0, y + Math.cos(a - 0.12) * (r + 0.007), z + Math.sin(a - 0.12) * (r + 0.007), -(a - 0.12) + Math.PI / 2 + Math.PI) }
}

function saddle(k: Form, y: number, z: number, look: Look, wide = 0.21, long = 0.26, springs = true) {
  // Rows from nose to tail: half width, height, drop of the edge.
  const rows: [number, number, number, number][] = [[-0.5, 0.012, 0, 0.012], [-0.42, 0.022, 0.006, 0.026], [-0.15, 0.03, 0.004, 0.034], [0.12, 0.055, 0, 0.04], [0.32, wide * 0.44, 0.004, 0.046], [0.45, wide * 0.5, 0.01, 0.048], [0.5, wide * 0.42, 0.006, 0.046]]
  const ring = rows.map(([t, w, h, d]) => [[-w, -d], [-w * 1.02, -d * 0.45], [-w * 0.72, 0], [0, 0.004], [w * 0.72, 0], [w * 1.02, -d * 0.45], [w, -d]].map(([x, dy]) => [x, y + h + dy, z + t * long] as Vec))
  k.skin(ring, look, { flip: false })
  k.skin(ring.map((r) => [r[0], r[6]]), { ...TRIM, ao: 0.4 }, { flip: true })
  k.skin([ring[6].map((p) => p), ring[6].map((p) => [p[0], y - 0.042, p[2]] as Vec)], look, { flip: false })
  if (k.q < 0.5) return
  k.both((f) => {
    f.tube([[0.016, y - 0.02, z - 0.1], [0.022, y - 0.05, z - 0.02], [0.022, y - 0.05, z + 0.04], [0.05, y - 0.045, z + 0.1]], 0.004, CHROME, 8, 5)
    if (springs) f.tube(range(25).map((i) => [0.058 + Math.cos(i * 1.05) * 0.013, y - 0.1 + i * 0.0025, z + 0.09 + Math.sin(i * 1.05) * 0.013] as Vec), 0.0028, CHROME, 40, 4)
  })
}
export function cycling(k: Form, y: number, z: number, x: number, seat: [number, number], pitch: number, grip: Vec, pivot: number) {
  const bar = move(0, 0, pivot, Math.PI / 2)
  rider(k, { seat, pitch, grip, foot: [x, y + .011, z], bar, cycle: true })
  for (const side of [-1, 1]) {
    const p = z - .17 * side
    k.cycle([0, y, z], 'crank', () => k.rod([side * .065, y, z], [side * (x - .05), y, p], .01, CHROME, 8))
    k.cycle([side * Math.PI / 2, 0, 0], 'shoe', () => k.box(.098, .022, .064, .005, RUBBER, side * x, y, p))
  }
  return bar
}

function pedals(k: Form, y: number, z: number, crank: number, a: number, x: number, look: Look, reflect = true) {
  for (const s of [1, -1]) {
    const cy = y + Math.cos(a) * crank * s, cz = z - Math.sin(a) * crank * s, X = s * (x + 0.012)
    k.sweep([[s * x, y, z], [X, cy, cz]], [[-0.011, -0.006], [0.011, -0.006], [0.009, 0.006], [-0.009, 0.006]], look, { up: [s, 0, 0] })
    k.rod([X, cy, cz], [X + s * 0.1, cy, cz], 0.006, CHROME, 6)
    k.box(0.082, 0.022, 0.062, 0.006, RUBBER, X + s * 0.062, cy, cz)
    if (reflect && k.q >= 0.5) for (const e of [-1, 1]) k.box(0.06, 0.013, 0.003, 0.001, { color: 0xc06a10, rough: 0.2, fx: 'lens' }, X + s * 0.062, cy, cz + e * 0.032)
  }
}
/** Two flat runs of chain between a big and a small sprocket. */
function chain(k: Form, x: number, a: [number, number, number], b: [number, number, number]) {
  for (const s of [1, -1]) k.sweep([[x, a[0] + s * a[2], a[1]], [x, b[0] + s * b[2], b[1]]], [[-0.0035, -0.0045], [0.0035, -0.0045], [0.0035, 0.0045], [-0.0035, 0.0045]], CHAIN)
  for (const [y, z, r] of [a, b]) k.add(new THREE.TorusGeometry(r, 0.0042, 4, k.q < 0.5 ? 14 : 30, Math.PI).rotateZ(z > b[1] - 0.01 && r < 0.06 ? -Math.PI / 2 : Math.PI / 2).rotateY(Math.PI / 2).translate(x, y, z), CHAIN)
}
function sprocket(k: Form, x: number, y: number, z: number, r: number, look: Look) {
  k.add(new THREE.RingGeometry(r * 0.82, r, k.q < 0.5 ? 14 : 36).rotateY(Math.PI / 2).translate(x + 0.001, y, z), look).add(new THREE.RingGeometry(r * 0.82, r, k.q < 0.5 ? 14 : 36).rotateY(-Math.PI / 2).translate(x - 0.001, y, z), look)
  for (const i of range(5)) { const a = i * 1.2566 + 0.4; k.rod([x, y, z], [x, y + Math.cos(a) * r * 0.86, z + Math.sin(a) * r * 0.86], 0.006, look, 5) }
}
function lampFront(k: Form, y: number, z: number, look: Look) {
  const m = move(0, y, z, -Math.PI / 2)
  k.lathe([[0.012, -0.06], [0.03, -0.045], [0.038, -0.01], [0.039, 0.0], [0.035, 0.002]], look, m, 18)
  k.lathe([[0.035, 0.0], [0.025, -0.012], [0.008, -0.022], [0.001, -0.022]], CHROME, m, 14).lathe([[0.035, 0.001], [0.022, 0.006], [0.001, 0.008]], { fx: 'glass', color: 0x2a2f33, metal: 0.18 }, m, 14)
}
/** Turn round an axis through p; for front wheels and bars that are not straight. */
function about(p: Vec, d: THREE.Vector3, a: number) { const v = new THREE.Vector3(...p); return new THREE.Matrix4().makeTranslation(v).multiply(new THREE.Matrix4().makeRotationAxis(d.clone().normalize(), a)).multiply(new THREE.Matrix4().makeTranslation(v.negate())) }

export interface CityBike { step: boolean; basket?: 'wicker' | 'crate'; child?: boolean; bags?: boolean; frame?: Look; saddle?: Look; steer?: number; wall?: Look; /** without wheels, pedals and stand, upright: src/people/bike.ts turns those itself */ ridden?: boolean }
/** Where a rider touches a city bike, and where its wheels turn. */
export { CITY }
export const cityWheel = (q: number) => { const k = new Form(q); spoked(k, CITY.r, 0.044, { rim: RIM }); return k }
/** Cranks and pedals about their axle, the right one up. */
export const cityCranks = (q: number) => { const k = new Form(q); pedals(k, 0, 0, CITY.crank[2], 0, CITY.pedalX - .012 - .062, CHROME); return k }
/** Dutch city bike. Front towards -z, wheels on the ground, leaning on its stand. */
export function cityBike(q: number, o: CityBike, rolling = false): Form {
  const k = new Form(q), R = 0.352, zf = -0.57, zr = 0.56, bb: Vec = [0, 0.29, 0.13], F = o.frame ?? PAINT, near = q >= 0.5
  const head0: Vec = [0, 0.645, -0.395], head1: Vec = [0, 0.86, -0.318], axis = new THREE.Vector3(0, head1[1] - head0[1], head1[2] - head0[2])
  const place = (y: number, z: number, fn: (f: Form) => void) => k.copies(fn, move(0, y, z))
  const wheel = (f: Form) => { spoked(f, R, .044, { wall: o.wall, rim: RIM }); if (rolling) f.wheel() }
  if (!o.ridden) place(R, zr, wheel)

  // Frame
  k.rod(head0, head1, 0.019, F, 12)
  if (near) for (const p of [head0, head1]) k.rod([0, p[1] - 0.012, p[2] - 0.004], [0, p[1] + 0.012, p[2] + 0.004], 0.023, CHROME, 12, 0.023, false)
  k.rod(bb, [0, 0.845, 0.369], 0.015, F, 10)
  if (o.step) {
    k.tube([[0, 0.66, -0.385], [0, 0.52, -0.27], [0, 0.36, -0.08], [0, 0.3, 0.1]], 0.0175, F, 22, 10).tube([[0, 0.76, -0.352], [0, 0.64, -0.24], [0, 0.49, -0.02], [0, 0.47, 0.19]], 0.015, F, 22, 10)
  } else k.rod([0, 0.835, -0.326], [0, 0.815, 0.355], 0.015, F, 10).rod([0, 0.68, -0.38], bb, 0.0165, F, 10)
  k.both((f) => {
    f.rod([0.02, 0.8, 0.36], [0.058, R, zr], 0.0085, F, 8).tube([[0.022, 0.29, 0.15], [0.045, 0.305, 0.25], [0.058, R, zr]], 0.0095, F, 10, 8)
    f.rod([0.05, R, zr], [0.078, R, zr], 0.008, CHROME, 8, 0.008, false)
    if (near) f.rod([0.064, R, zr], [0.07, R, zr], 0.0125, RUST, 6, 0.0125, false)
  })
  k.rod([-0.035, bb[1], bb[2]], [0.035, bb[1], bb[2]], 0.024, F, 12, 0.024, false)

  // Seat post, saddle, ring lock
  // Retract the post for the shared ridden frame so shorter riders can reach bottom dead centre.
  const [seatY, seatZ] = o.ridden || rolling ? CITY.riddenSeat : CITY.saddle
  if (!o.ridden && !rolling) k.rod([0, 0.84, 0.367], [0, 0.955, 0.412], 0.0125, CHROME, 10)
  saddle(k, seatY, seatZ, o.saddle ?? { color: 0x111112, rough: 0.6 }, 0.22, .26, !o.ridden && !rolling)
  if (near) k.add(new THREE.TorusGeometry(0.058, 0.0115, 6, 18, Math.PI * 1.35).rotateZ(-Math.PI * 0.175).rotateX(-0.42), GLOSS, move(0, 0.62, 0.45))

  // Chain case, cranks, rear guard with coat panels
  const case_ = (x: number, w: number) => {
    const pts: [number, number][] = [], n = near ? 10 : 5
    for (const i of range(n + 1)) { const a = Math.PI * 0.5 + (i / n) * Math.PI; pts.push([bb[2] + Math.cos(a) * 0.112, bb[1] + Math.sin(a) * 0.105]) }
    for (const i of range(n + 1)) { const a = -Math.PI * 0.5 + (i / n) * Math.PI; pts.push([zr + 0.012 + Math.cos(a) * 0.06, R + Math.sin(a) * 0.058]) }
    k.add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), { depth: w, bevelEnabled: near, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 2 }).rotateY(-Math.PI / 2).scale(-1, 1, 1).translate(x, 0, 0).scale(-1, 1, 1).rotateY(0), GLOSS, new THREE.Matrix4().makeScale(-1, 1, 1))
  }
  case_(0.032, 0.022)
  k.rod([0.05, bb[1], bb[2]], [0.07, bb[1], bb[2]], 0.022, CHROME, 12, 0.02, false)
  if (!o.ridden && !rolling) pedals(k, bb[1], bb[2], 0.17, 1.9, 0.074, CHROME)
  guard(k, R, zr, R + 0.022, 0.058, -1.35, 1.9, GLOSS, true)
  // White tail of the guard, as the law wants it
  guard(k, R, zr, R + 0.0235, 0.0585, 1.5, 1.9, { color: 0xe6e6e0, rough: 0.35 })
  k.both((f) => {
    f.rod([0.058, R, zr], [0.031, R + Math.cos(1.2) * (R + 0.012), zr + Math.sin(1.2) * (R + 0.012)], 0.0028, CHROME, 5).rod([0.058, R, zr], [0.031, R + Math.cos(1.7) * (R + 0.012), zr + Math.sin(1.7) * (R + 0.012)], 0.0028, CHROME, 5)
    // Coat guard: a fan from the axle to the guard
    const as = steps(-1.0, 0.85, near ? 9 : 4), hub = as.map((a) => [0.05, R + Math.cos(a) * 0.075, zr + Math.sin(a) * 0.075] as Vec), rimRow = as.map((a) => [0.0325, R + Math.cos(a) * (R + 0.016), zr + Math.sin(a) * (R + 0.016)] as Vec)
    f.skin([hub, rimRow], { color: 0x101011, rough: 0.35 }, { double: true })
  })

  // Rack
  const ry = R * 2 + 0.055
  k.both((f) => {
    f.tube([[0.03, ry - 0.02, 0.34], [0.07, ry, 0.42], [0.07, ry, 0.88], [0.045, ry, 0.93], [0, ry, 0.94]], 0.006, GLOSS, near ? 20 : 8, 6)
    f.rod([0.07, ry, 0.72], [0.062, R + 0.01, zr + 0.012], 0.0055, GLOSS, 6).rod([0.07, ry, 0.5], [0.062, R + 0.01, zr + 0.008], 0.0055, GLOSS, 6)
  })
  if (near) { k.rod([0.024, ry, 0.38], [0.024, ry, 0.93], 0.0045, GLOSS, 5).rod([-0.024, ry, 0.38], [-0.024, ry, 0.93], 0.0045, GLOSS, 5); for (const z of [0.5, 0.66, 0.82]) k.rod([-0.07, ry, z], [0.07, ry, z], 0.0045, GLOSS, 5); for (const x of [-0.012, 0.012]) k.tube([[x, ry + 0.006, 0.46], [x * 1.5, ry + 0.012, 0.6], [x, ry + 0.008, 0.92]], 0.006, RUBBER, 6, 5) }
  // Tail lamp
  k.box(0.085, 0.036, 0.03, 0.01, GLOSS, 0, ry - 0.022, 0.945).box(0.075, 0.03, 0.012, 0.004, { color: 0x8c0a0c, rough: 0.2, fx: 'lens' }, 0, ry - 0.022, 0.962)
  // Stand
  if (o.ridden || rolling) k.rod([-0.05, 0.31, 0.42], [-0.075, 0.33, 0.7], 0.009, CHROME, 7); else k.tube([[-0.045, 0.31, 0.4], [-0.1, 0.16, 0.44], [-0.155, 0.012, 0.46]], 0.009, CHROME, 8, 7).box(0.03, 0.012, 0.06, 0.004, RUBBER, -0.16, 0.008, 0.465)

  // Everything that turns with the bars
  const s = new Form(q)
  if (!o.ridden) s.copies(wheel, move(0, R, zf))
  s.both((f) => { f.tube([[0.022, 0.64, -0.398], [0.036, 0.6, -0.413], [0.045, 0.5, -0.452], [0.05, R, zf]], 0.0105, F, 14, 8).rod([0.045, R, zf], [0.07, R, zf], 0.008, CHROME, 8, 0.008, false) })
  s.box(0.075, 0.03, 0.045, 0.01, F, 0, 0.632, -0.4, 0.35)
  guard(s, R, zf, R + 0.022, 0.058, -0.75, 1.75, GLOSS)
  s.both((f) => f.rod([0.058, R, zf], [0.03, R + Math.cos(1.4) * (R + 0.012), zf + Math.sin(1.4) * (R + 0.012)], 0.0028, CHROME, 5))
  s.rod([0, 0.86, -0.318], [0, 1.02, -0.261], 0.0115, CHROME, 10).rod([0, 1.0, -0.268], [0, 1.03, -0.33], 0.0125, CHROME, 8)
  // Swept-back bar with grips
  const bar = (f: number): Vec[] => [[0, 1.03, -0.335], [f * 0.1, 1.045, -0.36], [f * 0.22, 1.085, -0.33], [f * 0.285, 1.09, -0.2], [f * 0.3, 1.075, -0.06]]
  for (const f of [1, -1]) {
    s.tube(bar(f), 0.0104, CHROME, near ? 24 : 9, 8).tube([[f * 0.292, 1.083, -0.15], [f * 0.3, 1.075, -0.06], [f * 0.301, 1.073, -0.028]], 0.0165, o.step ? LEATHER : RUBBER, 8, 10)
    if (near) {
      s.disc(0.0165, RUBBER, [f * 0.301, 1.073, -0.028], [0, 0, 1], 10)
      // Brake lever and its cable
      s.tube([[f * 0.262, 1.075, -0.27], [f * 0.285, 1.06, -0.2], [f * 0.312, 1.045, -0.09]], 0.0045, CHROME, 8, 5).box(0.02, 0.03, 0.026, 0.006, CHROME, f * 0.268, 1.082, -0.262)
      s.tube([[f * 0.262, 1.07, -0.28], [f * 0.2, 1.05, -0.42], [f * 0.06, 0.95, -0.42], [f * 0.02, 0.8, -0.38], [f * 0.02, 0.66, -0.42]], 0.0026, CABLE, 20, 5)
    }
  }
  if (near) s.ball(0.024, CHROME, 0.13, 1.085, -0.345, 1, 0.8, 1, 12).post(0.024, 0.024, 1.07, 1.08, CHROME, 0.13, -0.345, 12)
  lampFront(s, 0.83, -0.42, o.step ? CHROME : GLOSS)
  s.rod([0, 0.82, -0.4], [0, 0.8, -0.335], 0.006, CHROME, 6)
  // Bottle dynamo against the tyre
  if (near) s.lathe([[0.001, -0.03], [0.014, -0.028], [0.0145, 0.02], [0.008, 0.026], [0.009, 0.045], [0.001, 0.046]], CHROME, move(0.043, 0.6, -0.475, -0.25, 0, 0.12), 10)
  if (o.basket) carrier(s, o.basket, near)
  if (rolling) k.joint(cycling(k, bb[1], bb[2], CITY.pedalX, [seatY, seatZ], .23, [...CITY.grip], zf), () => k.include(s))
  else k.include(s, about(head0, axis, o.steer ?? 0.3))

  if (o.child) childSeat(k, ry, near)
  if (o.bags) k.both((f) => { f.box(0.13, 0.3, 0.36, 0.03, { color: 0x243a4a, rough: 0.85, fx: 'cloth' }, 0.145, ry - 0.16, 0.68); f.box(0.138, 0.12, 0.37, 0.03, { color: 0x1c2f3d, rough: 0.85, fx: 'cloth' }, 0.146, ry - 0.05, 0.68); if (near) for (const z of [0.58, 0.78]) f.box(0.006, 0.12, 0.022, 0.002, LEATHER, 0.217, ry - 0.12, z) })
  return o.ridden || rolling ? k : stand(k, o.child ? 0.05 : 0.075)
}
/** Lean on the stand and add a thin contact shadow. */
function stand(k: Form, lean: number, w = 0.03, d = 1.1, z = 0) { const g = new Form(k.q); g.include(k, new THREE.Matrix4().makeRotationZ(lean)); g.ground(w, d, 0.16, 0.55, 0, z); return g }

/** Front carrier with a wicker basket or a plastic crate. */
function carrier(s: Form, kind: 'wicker' | 'crate', near: boolean) {
  const y = 0.83, z = -0.62
  s.both((f) => { f.tube([[0.055, 0.352, -0.57], [0.08, 0.6, -0.62], [0.12, y - 0.012, z - 0.05]], 0.0055, GLOSS, 10, 6).rod([0.13, y - 0.008, z - 0.17], [0.13, y - 0.008, z + 0.17], 0.006, GLOSS, 6); for (const e of [-0.17, 0.17]) f.rod([0, y - 0.008, z + e], [0.13, y - 0.008, z + e], 0.006, GLOSS, 6); f.rod([0.05, y - 0.008, z + 0.17], [0.02, 0.8, -0.36], 0.005, GLOSS, 6) })
  if (kind === 'crate') {
    // Bottle crate: slotted sides with a frame round every slot.
    const c: Look = { color: 0x1d5c39, rough: 0.5 }, W = 0.2, D = 0.15, H = 0.27
    s.box(W * 2, 0.012, D * 2, 0.004, c, 0, y + 0.006, z)
    for (const e of [-1, 1]) {
      for (const [h, t] of [[0.02, 0.04], [0.135, 0.03], [H - 0.018, 0.036]]) { s.box(W * 2, t, 0.012, 0.003, c, 0, y + h, z + e * D).box(0.012, t, D * 2, 0.003, c, e * W, y + h, z) }
      for (const x of steps(-W + 0.01, W - 0.01, near ? 5 : 2)) s.box(0.022, H, 0.01, 0.003, c, x, y + H / 2, z + e * D)
      for (const d of steps(-D + 0.01, D - 0.01, near ? 4 : 1)) s.box(0.01, H, 0.022, 0.003, c, e * W, y + H / 2, z + d)
    }
    if (near) s.box(0.24, 0.1, 0.13, 0.05, { color: 0x8a8d86, rough: 0.95, fx: 'cloth' }, -0.04, y + 0.06, z + 0.03, 0.1, 0.4).rod([0.12, y + 0.02, z - 0.06], [0.15, y + 0.3, z - 0.1], 0.036, { color: 0x24452b, rough: 0.08 }, 12, 0.036).rod([0.15, y + 0.3, z - 0.1], [0.155, y + 0.36, z - 0.108], 0.03, { color: 0x24452b, rough: 0.08 }, 12, 0.013, false)
    return
  }
  // Basket: woven bands round upright canes, rim plaited.
  const cane: Look = { color: 0x8d6a41, rough: 0.8, fx: 'rope' }, H = 0.25, loop = (t: number, r: number, n = near ? 26 : 12) => range(n).map((i) => { const a = (i / n) * Math.PI * 2, f = (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** -0.25; return [Math.cos(a) * f * lerp(0.155, 0.2, t) * r, y + 0.005 + t * H, z + Math.sin(a) * f * lerp(0.11, 0.15, t) * r] as Vec })
  s.tube(loop(1, 1.0), 0.0095, cane, near ? 52 : 14, 6, true).tube(loop(0.97, 1.03), 0.007, cane, near ? 52 : 14, 5, true)
  if (near) {
    for (const i of range(11)) { const r = loop(i / 11, 1, 36).map((p, j) => { const w = (j + i) % 2 ? 1.018 : 0.984; return [p[0] * w, p[1], z + (p[2] - z) * w] as Vec }); s.sweep(r, [[-0.0035, -0.0105], [0.0035, -0.0105], [0.0035, 0.0105], [-0.0035, 0.0105]], { ...cane, rough: 0.85 }, { closed: true }) }
    for (const i of range(18)) { const a = loop(0, 1, 18)[i], b = loop(1, 1, 18)[i]; s.rod(a, b, 0.0045, cane, 5) }
  } else s.skin([[...loop(0, 1)], [...loop(1, 1)]], cane, { double: true, closed: true })
  s.box(0.3, 0.01, 0.21, 0.002, { ...cane, ao: 0.5 }, 0, y + 0.01, z)
}
function childSeat(k: Form, y: number, near: boolean) {
  const shell: Look = { color: 0x30343a, rough: 0.5 }, pad: Look = { color: 0x5f7886, rough: 0.92, fx: 'cloth' }, z = 0.68, h = y + 0.09
  k.box(0.13, 0.05, 0.3, 0.012, TRIM, 0, y + 0.03, z)
  // Seat, back with side wings, leg guards with foot rests.
  const back = (o: number) => steps(0, 1, near ? 7 : 3).map((t) => { const w = lerp(0.15, 0.175, t) - 0.03 * Math.max(0, t - 0.7), e = 0.115 - 0.05 * t; return [[-w, -e], [-w, 0.01], [-w * 0.6, 0.03], [0, 0.035], [w * 0.6, 0.03], [w, 0.01], [w, -e]].map(([x, d]) => [x * (1 - o * 0.12), h + t * 0.46 - o * 0.004, z + 0.13 + t * 0.1 + d - o * 0.022] as Vec) })
  k.skin(back(0), shell, { flip: true }).skin(back(1), pad)
  k.box(0.3, 0.07, 0.27, 0.025, shell, 0, h, z).box(0.25, 0.03, 0.24, 0.012, pad, 0, h + 0.045, z - 0.01)
  k.both((f) => { f.box(0.03, 0.34, 0.13, 0.012, shell, 0.2, h - 0.14, z - 0.13, -0.12).box(0.09, 0.02, 0.13, 0.006, shell, 0.165, h - 0.3, z - 0.15).box(0.02, 0.05, 0.12, 0.008, shell, 0.155, h - 0.01, z - 0.13); if (near) f.tube([[0.07, h + 0.36, z + 0.17], [0.06, h + 0.2, z + 0.115], [0.03, h + 0.09, z + 0.05]], 0.008, TRIM, 8, 5) })
}

/** Racing bike. */
export function roadBike(q: number, rolling = false): Form {
  const k = new Form(q), R = 0.336, zf = -0.585, zr = 0.41, bb: Vec = [0, 0.268, 0], near = q >= 0.5, X: Look = { color: 0x17181a, rough: 0.3 }
  const head0: Vec = [0, 0.7, -0.452], head1: Vec = [0, 0.835, -0.41], axis = new THREE.Vector3(0, head1[1] - head0[1], head1[2] - head0[2])
  const wheel = (n: number) => (f: Form) => { spoked(f, R, .027, { rim: X, spokes: n, deep: .03, gauge: .001 }); if (rolling) f.wheel() }
  k.copies(wheel(24), move(0, R, zr))
  k.rod(head0, head1, 0.0215, PAINT, 12).rod([0, 0.822, -0.414], [0, 0.795, 0.168], 0.0155, PAINT, 12, 0.0145).rod([0, 0.725, -0.444], bb, 0.021, PAINT, 12, 0.023).rod(bb, [0, 0.815, 0.175], 0.0165, PAINT, 12)
  k.rod([0, 0.6, -0.33], [0, 0.42, -0.153], 0.0216, { color: 0xe9e9e4, rough: 0.35, enamel: true }, 12, 0.0222)
  k.both((f) => f.rod([0.014, 0.76, 0.16], [0.056, R, zr], 0.0065, PAINT, 8).rod([0.02, 0.266, 0.02], [0.056, R, zr], 0.008, PAINT, 8).box(0.008, 0.035, 0.035, 0.003, X, 0.06, R, zr))
  k.rod([-0.036, 0.268, 0], [0.036, 0.268, 0], 0.024, PAINT, 12, 0.024, false)
  k.rod([0, 0.81, 0.173], [0, 0.955, 0.223], 0.0135, X, 10).box(0.03, 0.03, 0.05, 0.008, X, 0, 0.965, 0.226)
  saddle(k, 1.0, 0.215, { color: 0x101112, rough: 0.5 }, 0.145, 0.27, false)
  // Drive train on the right
  sprocket(k, 0.046, 0.268, 0, 0.1, X); sprocket(k, 0.039, 0.268, 0, 0.076, ALLOY)
  if (near) for (const i of range(9)) k.add(new THREE.CylinderGeometry(0.022 + i * 0.0038, 0.022 + i * 0.0038, 0.0018, 20).rotateZ(Math.PI / 2).translate(0.05 - i * 0.0036, R, zr), { ...ALLOY, rough: 0.4 })
  chain(k, 0.044, [0.268, 0, 0.099], [R, zr, 0.036])
  if (near) k.box(0.012, 0.075, 0.026, 0.005, X, 0.052, R - 0.075, zr + 0.01, 0.25).add(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 12).rotateZ(Math.PI / 2).translate(0.045, R - 0.062, zr + 0.02), X).add(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 12).rotateZ(Math.PI / 2).translate(0.045, R - 0.115, zr + 0.006), X).box(0.03, 0.03, 0.04, 0.008, X, 0.055, R - 0.02, zr + 0.022)
  if (!rolling) pedals(k, 0.268, 0, 0.1725, 2.3, 0.066, X, false)
  // Bottle and cage
  k.add(new THREE.CylinderGeometry(0.036, 0.036, 0.15, 16).translate(0, 0.075, 0), { color: 0xd9dcdc, rough: 0.35 }, move(0, 0.37, -0.165, -0.775)).add(new THREE.CylinderGeometry(0.018, 0.034, 0.04, 14).translate(0, 0.17, 0), X, move(0, 0.37, -0.165, -0.775))
  if (near) for (const h of [0.02, 0.1]) k.add(new THREE.TorusGeometry(0.038, 0.003, 5, 16).rotateX(Math.PI / 2).translate(0, h, 0), X, move(0, 0.37, -0.165, -0.775))
  // Rear brake
  k.box(0.055, 0.045, 0.02, 0.008, X, 0, 0.7, 0.21, -0.4).both((f) => f.box(0.008, 0.05, 0.012, 0.003, X, 0.024, 0.665, 0.21).box(0.008, 0.012, 0.045, 0.003, RUBBER, 0.017, 0.645, 0.215, -0.4))

  const s = new Form(q)
  s.copies(wheel(20), move(0, R, zf))
  s.both((f) => f.tube([[0.012, 0.7, -0.452], [0.034, 0.668, -0.465], [0.045, 0.55, -0.508], [0.05, R, zf]], 0.0115, PAINT, 14, 8))
  s.box(0.055, 0.04, 0.02, 0.008, X, 0, 0.7, -0.485, 0.2)
  s.rod([0, 0.835, -0.41], [0, 0.875, -0.397], 0.0185, X, 12, 0.018, false).rod([0, 0.858, -0.4], [0, 0.888, -0.5], 0.0145, X, 10)
  const C: Vec = [0, 0.888, -0.5], pts = [[0, 0, 0], [0.12, 0, 0], [0.185, 0.002, -0.006], [0.206, 0, -0.05], [0.21, -0.03, -0.09], [0.213, -0.085, -0.095], [0.215, -0.122, -0.05], [0.216, -0.126, 0.02]]
  for (const e of [1, -1]) {
    s.tube(pts.map(([x, y, z]) => [e * x, C[1] + y, C[2] + z] as Vec), 0.0135, { color: 0x1b1c1e, rough: 0.85, fx: 'cloth' }, near ? 30 : 12, 8)
    s.box(0.03, 0.036, 0.09, 0.013, RUBBER, e * 0.21, C[1] + 0.012, C[2] - 0.115, 0.25).ball(0.017, RUBBER, e * 0.21, C[1] + 0.04, C[2] - 0.15, 0.9, 1.4, 0.9, 10)
    s.tube([[e * 0.211, C[1] + 0.012, C[2] - 0.155], [e * 0.216, C[1] - 0.04, C[2] - 0.165], [e * 0.222, C[1] - 0.1, C[2] - 0.135]], 0.0055, X, 8, 6)
    if (near) s.tube([[e * 0.12, C[1] - 0.012, C[2] - 0.01], [e * 0.07, C[1] - 0.05, C[2] - 0.05], [e * 0.022, C[1] - 0.12, C[2] - 0.02], [e * 0.018, 0.71, -0.47]], 0.0024, CABLE, 14, 5)
  }
  if (rolling) {
    k.joint(cycling(k, bb[1], bb[2], .14, [1, .215], .98, [.17, .89, -.504], zf), () => k.include(s))
    return k
  }
  k.include(s, about(head0, axis, -0.2))
  return stand(k, 0.06, 0.02, 1.0, -0.08)
}

/** Public share bike: one thick step-through beam, closed guards, basket, lock on the back wheel. */
export function shareBike(q: number, rolling = false): Form {
  const k = new Form(q), R = 0.33, zf = -0.56, zr = 0.53, bb: Vec = [0, 0.285, 0.1], near = q >= 0.5, WHITE: Look = { color: 0xf1f1ec, rough: 0.35, enamel: true }
  const head0: Vec = [0, 0.64, -0.4], head1: Vec = [0, 0.84, -0.33], axis = new THREE.Vector3(0, head1[1] - head0[1], head1[2] - head0[2])
  const wheel = (f: Form) => { spoked(f, R, .05, { rim: GLOSS, spokes: 28, hub: .045 }); if (rolling) f.wheel() }
  k.copies(wheel, move(0, R, zr))
  const beam = new THREE.CatmullRomCurve3([[0, 0.74, -0.365], [0, 0.6, -0.27], [0, 0.42, -0.11], [0, 0.36, 0.04], [0, 0.42, 0.17], [0, 0.56, 0.25]].map((p) => new THREE.Vector3(...p as Vec)), false, 'centripetal').getPoints(near ? 22 : 8)
  const oval: [number, number][] = range(12).map((i) => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * 0.029, Math.sin(a) * 0.05] })
  k.sweep(beam, oval, PAINT, { round: true, up: [0, 1, 0.3] })
  k.sweep(beam.slice(near ? 5 : 2, near ? 12 : 5), oval.map(([x, y]) => [x * 1.02, y * 0.34 + 0.008]), WHITE, { round: true, up: [0, 1, 0.3], cap: false })
  k.rod([0, 0.625, -0.405], [0, 0.85, -0.327], 0.026, PAINT, 14).rod([0, 0.34, 0.12], [0, 0.8, 0.33], 0.021, PAINT, 12)
  k.both((f) => f.tube([[0.03, 0.3, 0.12], [0.055, 0.31, 0.25], [0.068, R, zr]], 0.012, PAINT, 10, 8).rod([0.02, 0.62, 0.25], [0.068, R, zr], 0.0095, PAINT, 8))
  k.rod([0, 0.8, 0.33], [0, 0.96, 0.403], 0.015, CHROME, 10).box(0.055, 0.035, 0.05, 0.01, GLOSS, 0, 0.8, 0.33, 0.43)
  saddle(k, 1.02, 0.41, { color: 0x141415, rough: 0.7 }, 0.22, 0.27, false)
  // Closed chain cover, lock housing with a solar lid, guards
  k.box(0.045, 0.15, 0.3, 0.02, GLOSS, 0.055, 0.29, 0.14).rod([0.045, 0.31, 0.26], [0.05, R, zr], 0.034, GLOSS, 10).rod([0.05, 0.3, 0.1], [0.082, 0.3, 0.1], 0.03, WHITE, 14, 0.028, false)
  if (!rolling) pedals(k, bb[1], bb[2], 0.165, 2.2, 0.082, GLOSS)
  guard(k, R, zr, R + 0.028, 0.075, -1.25, 1.75, PAINT, true)
  k.box(0.15, 0.17, 0.11, 0.03, GLOSS, 0, 0.72, 0.42, -0.45).box(0.1, 0.004, 0.07, 0.001, { color: 0x101a33, rough: 0.12 }, 0, 0.812, 0.455, -0.45).box(0.1, 0.07, 0.006, 0.002, WHITE, 0, 0.735, 0.49, -0.45)
  k.both((f) => { f.rod([0.068, R, zr], [0.036, R + Math.cos(1.45) * (R + 0.016), zr + Math.sin(1.45) * (R + 0.016)], 0.004, GLOSS, 5); const as = steps(-0.9, 0.7, near ? 8 : 3); f.skin([as.map((a) => [0.06, R + Math.cos(a) * 0.12, zr + Math.sin(a) * 0.12] as Vec), as.map((a) => [0.039, R + Math.cos(a) * (R + 0.02), zr + Math.sin(a) * (R + 0.02)] as Vec)], WHITE, { double: true }) })
  if (!rolling) k.tube([[-0.05, 0.31, 0.36], [-0.1, 0.17, 0.4], [-0.16, 0.012, 0.42]], 0.0105, GLOSS, 8, 7)

  const s = new Form(q)
  s.copies(wheel, move(0, R, zf))
  s.both((f) => f.tube([[0.03, 0.655, -0.4], [0.052, 0.61, -0.42], [0.058, 0.5, -0.47], [0.06, R, zf]], 0.0145, PAINT, 14, 8))
  s.box(0.11, 0.045, 0.06, 0.016, PAINT, 0, 0.655, -0.4, 0.35)
  guard(s, R, zf, R + 0.028, 0.075, -0.7, 1.55, PAINT)
  s.rod([0, 0.84, -0.33], [0, 1.03, -0.264], 0.017, GLOSS, 12).box(0.09, 0.05, 0.06, 0.018, GLOSS, 0, 1.035, -0.27, 0.35)
  for (const f of [1, -1]) {
    s.tube([[0, 1.035, -0.29], [f * 0.12, 1.045, -0.3], [f * 0.23, 1.06, -0.25], [f * 0.3, 1.055, -0.13]], 0.0125, GLOSS, near ? 18 : 8, 8).tube([[f * 0.27, 1.06, -0.19], [f * 0.3, 1.055, -0.13], [f * 0.318, 1.052, -0.085]], 0.017, RUBBER, 6, 10)
    if (near) s.tube([[f * 0.2, 1.045, -0.29], [f * 0.26, 1.025, -0.24], [f * 0.31, 1.02, -0.15]], 0.0055, GLOSS, 8, 5).tube([[f * 0.19, 1.04, -0.31], [f * 0.1, 0.96, -0.42], [f * 0.03, 0.8, -0.37]], 0.004, CABLE, 12, 5)
  }
  // Basket of bent sheet with an open mesh, and a panel for the livery
  const y = 0.8, z = -0.6, b = (t: number): Vec[] => [[-lerp(0.15, 0.19, t), 0, 0.13], [-lerp(0.15, 0.19, t), 0, -lerp(0.1, 0.15, t)], [lerp(0.15, 0.19, t), 0, -lerp(0.1, 0.15, t)], [lerp(0.15, 0.19, t), 0, 0.13]].map(([x, , d]) => [x, y + t * 0.24, z + d] as Vec)
  s.skin([b(0), b(1)], { color: 0x1c1d1f, rough: 0.55, fx: 'mesh' }, { double: true, closed: true }).tube([...b(1)], 0.008, GLOSS, near ? 40 : 14, 6, true).box(0.3, 0.012, 0.25, 0.003, TRIM, 0, y, z).box(0.27, 0.15, 0.006, 0.002, WHITE, 0, y + 0.13, z - 0.133, 0.2).box(0.17, 0.05, 0.008, 0.002, PAINT, 0, y + 0.13, z - 0.134, 0.2)
  s.box(0.05, 0.05, 0.05, 0.015, GLOSS, 0, 0.75, -0.44)
  lampFront(s, 0.75, -0.5, GLOSS)
  if (rolling) {
    k.joint(cycling(k, bb[1], bb[2], .156, [1.02, .41], .48, [.3, 1.055, -.13], zf), () => k.include(s))
    return k
  }
  k.include(s, about(head0, axis, 0.18))
  return stand(k, 0.07)
}

/** Two-wheeled cargo bike with a wooden box in front. */
export function cargoBike(q: number, rolling = false): Form {
  const k = new Form(q), R = 0.33, r = 0.25, zf = -1.32, zr = 0.62, bb: Vec = [0, 0.29, 0.2], near = q >= 0.5
  k.copies((f) => { spoked(f, R, .05, { rim: GLOSS }); if (rolling) f.wheel() }, move(0, R, zr))
  k.rod(bb, [0, 0.8, 0.41], 0.0185, PAINT, 12).rod([0, 0.62, -0.17], [0, 0.88, -0.09], 0.023, PAINT, 12)
  // Long low beam under the box, rising to the front fork
  k.tube([[0, 0.7, -0.15], [0, 0.5, -0.12], [0, 0.3, -0.2], [0, 0.25, -0.5], [0, 0.27, -0.95], [0, 0.42, -1.12], [0, 0.6, -1.2]], 0.024, PAINT, near ? 40 : 14, 10).tube([[0, 0.66, -0.14], [0, 0.52, 0.02], [0, 0.4, 0.16]], 0.017, PAINT, 12, 10).rod([0, 0.27, -0.25], bb, 0.02, PAINT, 10)
  k.both((f) => f.rod([0.022, 0.76, 0.4], [0.064, R, zr], 0.009, PAINT, 8).tube([[0.024, 0.29, 0.22], [0.052, 0.305, 0.34], [0.064, R, zr]], 0.011, PAINT, 10, 8))
  k.rod([0, 0.8, 0.41], [0, 0.96, 0.475], 0.014, CHROME, 10)
  saddle(k, 1.02, 0.48, { color: 0x151515, rough: 0.6 }, 0.22)
  sprocket(k, 0.045, 0.29, 0.2, 0.09, GLOSS); chain(k, 0.045, [0.29, 0.2, 0.089], [R, zr, 0.036])
  k.box(0.012, 0.03, 0.42, 0.005, GLOSS, 0.058, 0.4, 0.4, -0.1)
  if (!rolling) pedals(k, bb[1], bb[2], 0.17, 2.0, 0.07, GLOSS)
  guard(k, R, zr, R + 0.026, 0.068, -1.25, 1.85, GLOSS, true)
  const ry = 0.74
  k.both((f) => { f.tube([[0.03, ry - 0.02, 0.44], [0.075, ry, 0.5], [0.075, ry, 0.95], [0, ry, 1.0]], 0.0075, GLOSS, near ? 18 : 8, 6).rod([0.075, ry, 0.8], [0.066, R + 0.01, zr + 0.01], 0.0065, GLOSS, 6) })
  if (near) for (const z of [0.58, 0.74, 0.9]) k.rod([-0.075, ry, z], [0.075, ry, z], 0.005, GLOSS, 5)
  k.box(0.085, 0.034, 0.03, 0.01, { color: 0x8c0a0c, rough: 0.2, fx: 'lens' }, 0, ry - 0.03, 1.0)
  // Handlebar on its own column behind the box
  const handle = () => {
    k.rod([0, 0.88, -0.09], [0, 1.06, -0.035], 0.0135, CHROME, 10)
    for (const f of [1, -1]) {
      k.tube([[0, 1.06, -0.04], [f * 0.12, 1.08, -0.05], [f * 0.26, 1.1, 0.02], [f * 0.32, 1.09, 0.14]], 0.0115, GLOSS, near ? 18 : 8, 8).tube([[f * 0.29, 1.1, 0.07], [f * 0.32, 1.09, 0.14], [f * 0.33, 1.085, 0.18]], 0.0165, RUBBER, 6, 10)
      if (near) k.tube([[f * 0.23, 1.09, -0.04], [f * 0.12, 1.0, -0.12], [f * 0.02, 0.8, -0.13], [0.02 * f, 0.6, -0.13]], 0.003, CABLE, 14, 5).tube([[f * 0.24, 1.08, -0.03], [f * 0.29, 1.065, 0.05], [f * 0.335, 1.06, 0.13]], 0.005, GLOSS, 8, 5)
    }
    k.ball(0.026, CHROME, 0.14, 1.115, -0.05, 1, 0.8, 1, 12)
  }
  if (rolling) k.joint(cycling(k, bb[1], bb[2], .144, [1.02, .48], .28, [.32, 1.09, .14], -.09), handle)
  else handle()

  // Box: four plywood walls that widen to the top, with a painted band, rim, bench and rain sheet strap
  const ply: Look = { surf: 'wood', color: 0xb98a55, rough: 0.55 }, y0 = 0.36, y1 = 0.86, B: [number, number, number][] = [[0.21, -0.95, -0.25], [0.31, -1.1, -0.2]]
  const at = (x: number, z: number, t: number): Vec => [x * lerp(B[0][0], B[1][0], t), lerp(y0, y1, t), z < 0 ? lerp(B[0][1], B[1][1], t) : lerp(B[0][2], B[1][2], t)]
  const walls: [number, number, number, number][] = [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]
  for (const [x0, z0, x1, z1] of walls) {
    const a = at(x0, z0, 0), b = at(x1, z1, 0), c = at(x1, z1, 1), d = at(x0, z0, 1), n = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3(...d).sub(new THREE.Vector3(...a))).normalize()
    const push = (p: Vec, e: number): Vec => [p[0] + n.x * e, p[1] + n.y * e, p[2] + n.z * e], mid = (p: Vec, s: Vec, t: number): Vec => [lerp(p[0], s[0], t), lerp(p[1], s[1], t), lerp(p[2], s[2], t)]
    k.skin([[a, b], [d, c]], ply, { flip: true }).skin([[push(a, -0.012), push(b, -0.012)], [push(d, -0.012), push(c, -0.012)]], { ...ply, ao: 0.55 })
    k.skin([[push(mid(a, d, 0.62), 0.002), push(mid(b, c, 0.62), 0.002)], [push(mid(a, d, 0.86), 0.002), push(mid(b, c, 0.86), 0.002)]], PAINT, { flip: true })
    k.sweep([d, c], [[-0.018, -0.008], [0.01, -0.008], [0.01, 0.012], [-0.018, 0.012]], { ...ply, color: 0x8c6238 })
    if (near) k.rod(a, d, 0.011, ALLOY, 6)
  }
  k.box(0.41, 0.014, 0.69, 0.002, { ...ply, ao: 0.6 }, 0, y0 + 0.004, -0.6).box(0.5, 0.022, 0.2, 0.006, ply, 0, 0.61, -0.36).box(0.4, 0.03, 0.18, 0.012, { color: 0x3a4a5c, rough: 0.9, fx: 'cloth' }, 0, 0.635, -0.36)
  // Double stand under the box
  if (!rolling) k.both((f) => f.tube([[0.1, 0.27, -0.42], [0.17, 0.12, -0.4], [0.2, 0.012, -0.36]], 0.011, GLOSS, 8, 7).box(0.05, 0.01, 0.06, 0.003, RUBBER, 0.2, 0.006, -0.35))

  const s = new Form(q), h0: Vec = [0, 0.47, -1.16], h1: Vec = [0, 0.66, -1.1]
  s.copies((f) => { spoked(f, r, .05, { rim: GLOSS, spokes: 24 }); if (rolling) f.wheel() }, move(0, r, zf))
  s.both((f) => f.tube([[0.026, 0.5, -1.17], [0.052, 0.45, -1.2], [0.06, r, zf]], 0.0125, PAINT, 10, 8)).rod([0, 0.47, -1.165], [0, 0.64, -1.11], 0.026, PAINT, 12)
  guard(s, r, zf, r + 0.026, 0.068, -0.8, 1.35, GLOSS)
  if (rolling) k.joint(move(0, r, zf, Math.PI / 2), () => k.include(s))
  else k.include(s, about(h0, new THREE.Vector3(0, h1[1] - h0[1], h1[2] - h0[2]), 0.12))
  // Steering rod along the beam
  k.rod([0.045, 0.3, -0.2], [0.05, 0.3, -1.16], 0.0065, ALLOY, 6)
  lampFront(k, 0.76, -1.16, GLOSS)
  const g = new Form(q)
  g.include(k).ground(0.34, 0.8, 0.22, 0.6, 0, -0.6).ground(0.03, 0.5, 0.14, 0.45, 0, zr)
  return g
}

/** A few hundred triangles with the same outline, for all four. */
export function bikeFar(kind: 'city' | 'road' | 'share' | 'cargo', o?: CityBike): Form {
  const k = new Form(0.25), cargo = kind === 'cargo', R = cargo ? 0.33 : 0.345, zf = cargo ? -1.32 : -0.57, zr = cargo ? 0.62 : kind === 'road' ? 0.41 : 0.55, r = cargo ? 0.25 : R, F = o?.frame ?? PAINT
  for (const [z, a] of [[zf, r], [zr, R]]) {
    k.add(new THREE.TorusGeometry(a - 0.018, kind === 'road' ? 0.012 : 0.02, 3, 12).rotateY(Math.PI / 2), RUBBER, move(0, a, z))
    for (const i of range(4)) { const t = i * 0.785; k.rod([0, a + Math.cos(t) * a * 0.92, z + Math.sin(t) * a * 0.92], [0, a - Math.cos(t) * a * 0.92, z - Math.sin(t) * a * 0.92], 0.0025, SPOKE, 3) }
  }
  const bar = (a: Vec, b: Vec, w = 0.018, l = F) => k.rod(a, b, w, l, 3)
  const hz = cargo ? -0.13 : -0.36, top = 0.86, bz = cargo ? 0.2 : 0.12
  bar([0, 0.29, bz], [0, 0.98, bz + 0.27]); bar([0, 0.29, bz], [0, R, zr], 0.014); bar([0, 0.8, bz + 0.21], [0, R, zr], 0.014)
  if (cargo) { bar([0, 0.29, bz], [0, 0.27, -1]); bar([0, 0.27, -1], [0, 0.62, -1.18]); bar([0, 0.62, -1.18], [0, r, zf]); k.box(0.52, 0.48, 0.78, 0, { surf: 'wood', color: 0xb98a55, rough: 0.55 }, 0, 0.62, -0.62) } else { bar([0, 0.72, hz - 0.01], [0, 0.29, bz]); if (kind === 'road' || (o && !o.step)) bar([0, 0.83, hz], [0, 0.81, bz + 0.21]); bar([0, top, hz + 0.02], [0, R, zf], 0.02) }
  bar([0, 0.6, hz - 0.03], [0, 1.03, hz + 0.06], 0.012, GLOSS)
  bar([-0.27, 1.06, hz + (kind === 'road' ? -0.1 : 0.16)], [0, 1.03, hz + 0.03], 0.014, GLOSS); bar([0.27, 1.06, hz + (kind === 'road' ? -0.1 : 0.16)], [0, 1.03, hz + 0.03], 0.014, GLOSS)
  k.box(0.17, 0.05, 0.25, 0, GLOSS, 0, 1.0, bz + 0.29)
  if (kind !== 'road') k.box(0.14, 0.012, 0.5, 0, GLOSS, 0, 0.76, zr + 0.1)
  if (o?.basket) k.box(0.38, 0.25, 0.29, 0, { color: o.basket === 'crate' ? 0x1d5c39 : 0x8d6a41, rough: 0.8 }, 0, 0.96, -0.62)
  if (o?.child) k.box(0.34, 0.5, 0.2, 0, TRIM, 0, 1.06, 0.78)
  if (kind === 'share') k.box(0.36, 0.23, 0.27, 0, TRIM, 0, 0.92, -0.6)
  return cargo ? k : stand(k, 0.07)
}
