// The bicycle: every part you can make out when you look down between your arms. Metres, front along -z, right side +x.
import * as THREE from 'three'
import { ALLOY, BLACK, DARK, Gear, RUBBER, STEEL, place, type Finish, type P } from './gear'
import { gearMaterial } from './fabric'
import { dress } from './mesh'
import { cone, hypot, lines, melt, ramp, shell, type Field } from './sdf'

export const R = 0.34, CRANK = 0.17
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
export const AXLE = V(0, R, -0.73), BB = V(0, 0.275, -0.13), REAR = V(0, R, 0.28), CLAMP = V(0, 0.985, -0.585)
/** Steering axis: a point on it and its direction (73 degree head angle). */
export const PIVOT = V(0, R, -0.685), AXIS = V(0, Math.sin(1.274), Math.cos(1.274)).normalize()
const PAINT: Finish = { dye: 'paint', rough: 0.36, coat: 1, decal: true }, CARBON: Finish = { color: 0x15171a, rough: 0.34, coat: 0.8 }
const { abs, cos, sin, PI } = Math

/** Tubes melted together at the joints, the way a filed and painted weld looks. */
export function frame() {
  const HT: P = [0, 936, -504], HB: P = [0, 748, -561], T0: P = [0, 889, -514], T1: P = [0, 899, 38], D0: P = [0, 772, -552], B: P = [0, 275, -130], S1: P = [0, 952, 56]
  const oval = (x: number, y: number, z: number, a: P, b: P, r0: number, r1: number, w: number) => cone(x / w, y, z, a, b, r0, r1) * Math.min(1, w)
  const f: Field = (x, y, z) => {
    const X = abs(x), waist = 1.6 * ramp(60, 0, abs(y - 842))
    let k = cone(x, y, z, HB, HT, 25.5, 22.5) + waist
    k = melt(k, oval(x, y, z, T0, T1, 17.5, 14.5, 1.06), 15)
    k = melt(k, oval(x, y, z, D0, B, 24, 25, 0.94), 18)
    k = melt(k, melt(cone(x, y, z, B, S1, 17.5, 15.8), Math.max(hypot(y - 275, z + 130) - 24, X - 42) , 12), 14)
    // Only the roots of the stays: further out they are thin enough to be drawn as plain tubes.
    k = melt(k, cone(X, y, z, [15, 884, 42], [23.5, 787, 84.5], 8.2, 7), 12)
    return melt(k, cone(X, y, z, [26, 272, -112], [36, 290, -4], 11, 9), 12)
  }
  const s = shell(f, lines(-76, 76, 9.6), lines(240, 975, 10), lines(-595, 305, 10), { eps: 0.8 }), k = new Gear()
  // Graphics lie along the down tube (upper half of the sheet) and the top tube (lower half).
  const along = (x: number, y: number, z: number, a: P, b: P, row: number): [number, number] | null => {
    const d = [b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1]), t = ((y - a[1]) * d[0] + (z - a[2]) * d[1]) / l, o = ((y - a[1]) * d[1] - (z - a[2]) * d[0]) / l
    return t > 30 && t < l - 44 && abs(o) < 26 ? [t / l, row + 0.25 + 0.24 * Math.max(-1, Math.min(1, Math.atan2(o, abs(x)) / 1.5708))] : null
  }
  k.melted(s, PAINT, undefined, (x, y, z) => { x *= 1000; y *= 1000; z *= 1000; return along(x, y, z, D0, B, 0) ?? along(x, y, z, T0, T1, 0.5) ?? [z > -400 ? 1 : 0, 0.25] })
  for (const d of [-1, 1]) {
    k.pipe([[d * 0.0205, 0.823, 0.069], [d * 0.0605, 0.366, 0.27], [d * 0.0625, 0.34, 0.2795]], (t) => 0.0076 - 0.001 * t, { ...PAINT, decal: false }, { seg: 12, sides: 14 })
    k.pipe([[d * 0.033, 0.2845, -0.0385], [d * 0.0605, 0.335, 0.257], [d * 0.0625, 0.34, 0.2795]], (t) => [0.0088 - 0.002 * t, 0.0098 - 0.002 * t], { ...PAINT, decal: false }, { seg: 12, sides: 14 })
    k.lathe([[0.0165, -0.004], [0.0165, 0.004], [0.013, 0.0052], [0, 0.0052]].map(([a, b]) => [a, b] as [number, number]).reverse(), { ...PAINT, decal: false }, place(d * 0.0625, 0.34, 0.2795, 0, 0, -d * (PI / 2)), 24)
  }
  // Head badge, seat clamp, bottle bosses, cable port.
  k.box(0.022, 0.03, 0.003, 0.0014, STEEL, place(0, 0.862, -0.551, 0.3))
  k.lathe([[0.0168, 0], [0.0205, 0.001], [0.0205, 0.013], [0.0168, 0.014]], BLACK, place(0, 0.944, 0.0535, 0.267))
  k.bolt([0.019, 0.951, 0.072], 0.0032, 0.004, STEEL, PI / 2)
  // Seat post, rails and saddle.
  k.pipe([[0, 0.93, 0.05], [0, 0.994, 0.0675]], 0.0136, CARBON, { seg: 2, sides: 20 })
  k.box(0.036, 0.018, 0.05, 0.006, BLACK, place(0, 0.996, 0.072, 0.04))
  for (const d of [-1, 1]) k.pipe([[d * 0.012, 1.004, -0.022], [d * 0.021, 0.992, 0.01], [d * 0.022, 0.99, 0.12], [d * 0.03, 1.006, 0.178]], 0.0035, ALLOY, { seg: 18, sides: 7 })
  const seat: Field = (x, y, z) => {
    const X = abs(x), t = ramp(-40, 190, z), w = 19 + 50 * ramp(40, 185, z), top = 1019 + 5 * ramp(140, 215, z) - 4 * (X / w) ** 2 * 3 * t - 2.4 * Math.exp(-((x / 7) ** 2)) * ramp(-10, 40, z)
    const e = Math.max(0, -28 - z) / 14, g = Math.max(0, z - 196) / 20, u = Math.sqrt((X / w) ** 2 + e * e + g * g)
    return Math.max((u - 1) * 16, y - top, top - 20 - 9 * (1 - u) - y + 13 * ramp(0.2, 1, u)) - 3
  }
  k.melted(shell(seat, lines(-86, 86, 8), lines(980, 1036, 6), lines(-56, 232, 9), { eps: 1.6 }), { color: 0x1c1d20, rough: 0.6, cloth: 'grip' }, undefined, (x, _y, z) => [x, z])
  // Rear light on the seat tube: further up the rider would hide it.
  const at = place(0, 0.795, 0.0375, 0.267)
  k.box(0.024, 0.05, 0.016, 0.006, RUBBER, at)
  for (let i = 0; i < 4; i++) k.box(0.018, 0.008, 0.006, 0.0025, { color: 0xc01512, rough: 0.2, coat: 1, glow: 4.5 }, at.clone().multiply(place(0, -0.0165 + i * 0.011, 0.0085)))
  // Bottle in its cage, on the down tube.
  const lean = Math.atan2(-0.552 + 0.13, 0.772 - 0.275), m = place(0, 0.553, -0.3045, lean)
  k.add(new THREE.LatheGeometry(([[0, 0], [0.03, 0], [0.0355, 0.004], [0.0365, 0.012], [0.0365, 0.088], [0.0335, 0.094], [0.0335, 0.104], [0.0365, 0.11], [0.0365, 0.148], [0.034, 0.156], [0.031, 0.16]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y - 0.08)), 30), { dye: 'main', rough: 0.44, coat: 0.15 }, m)
  k.turned(([[0.0325, 0.079], [0.0325, 0.094], [0.028, 0.1], [0.012, 0.104], [0.012, 0.116], [0.0095, 0.119], [0, 0.119]] as [number, number][]).reverse(), BLACK, m, 26)
  for (const d of [-1, 1]) k.pipe([[d * 0.008, -0.085, 0.034], [d * 0.03, -0.07, 0.024], [d * 0.0392, -0.03, -0.004], [d * 0.036, 0.022, -0.016], [d * 0.0385, 0.032, 0.002], [d * 0.02, 0.0, 0.0365], [d * 0.008, -0.03, 0.039]].map((q) => V(...(q as P)).applyMatrix4(m).toArray() as P), 0.0026, DARK, { seg: 40, sides: 6 })
  // Brake at the back, gear hanger.
  k.box(0.02, 0.05, 0.03, 0.006, BLACK, place(-0.046, 0.39, 0.225, 0.35))
  k.box(0.012, 0.05, 0.022, 0.004, BLACK, place(0.067, 0.318, 0.283, 0.2))
  return k.bake()
}

/** One wheel round the x axis. The disc is on the left, the cassette is a part of its own. */
export function wheel(front: boolean) {
  const turn = new THREE.Matrix4().makeRotationZ(-PI / 2), g = new Gear()
  const arc = (from: number, to: number, n: number, w: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [R - 0.0132 + cos(a) * 0.0132, sin(a) * w] })
  // Tread in the middle, tan sidewalls below it.
  g.lathe(arc(-1.02, 1.02, 6, 0.0132), { color: 0x232425, rough: 0.88, cloth: 'tyre' }, turn, 64, [2 * PI * R, 0.028])
  for (const d of [-1, 1]) g.lathe(d > 0 ? arc(1.02, 2.25, 3, 0.0132) : arc(-2.25, -1.02, 3, 0.0132), { color: 0x8a6a42, rough: 0.8 }, turn, 64)
  const rim: [number, number][] = [[R - 0.021, 0.0088], [R - 0.0225, 0.0108], [R - 0.031, 0.0112], [R - 0.045, 0.0122], [R - 0.058, 0.0098], [R - 0.0665, 0.0048], [R - 0.0685, 0]]
  g.lathe([...rim, ...rim.slice(0, -1).reverse().map(([r, y]): [number, number] => [r, -y])].reverse(), CARBON, turn, 64)
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) for (const [o, w, dye] of [[0, 0.44, 'trim'], [0.49, 0.06, 'decal']] as const) {
    const a = new THREE.RingGeometry(R - 0.05, R - 0.0355, 10, 1, (i / 3) * PI * 2 + o, w)
    g.add(a.rotateY((d * PI) / 2).translate(d * 0.0126, 0, 0), { dye, rough: 0.4, coat: 0.6 })
  }
  g.pipe([[0, R - 0.066, 0], [0, R - 0.104, 0]], 0.0028, BLACK, { seg: 1, sides: 8 })
  const half = front ? 0.05 : 0.062, flange = front ? 0.034 : 0.03
  g.turned([[0.008, -half], [0.008, -flange - 0.01], [0.021, -flange - 0.002], [0.021, -flange + 0.002], [0.013, -flange + 0.008], [0.0125, flange - 0.008], [0.021, flange - 0.002], [0.021, flange + 0.002], [0.009, flange + 0.01], [0.008, half]], { color: 0x1b1d20, rough: 0.3, metal: 0.6 }, turn, 24)
  // Disc with slots, on a five-armed carrier.
  const disc = new THREE.Shape().absarc(0, 0, 0.07, 0, PI * 2, false)
  disc.holes.push(new THREE.Path().absarc(0, 0, 0.055, 0, PI * 2, true))
  for (let i = 0; i < 15; i++) { const a = (i / 15) * PI * 2, h = new THREE.Path(); for (let q = 0; q < 6; q++) { const w = (q / 6) * PI * 2, x = 0.0625 + cos(w) * 0.0042, y = sin(w) * 0.0024 + (x - 0.0625) * 0.8; h[q ? 'lineTo' : 'moveTo'](cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y) } disc.holes.push(h) }
  const slim = new THREE.ExtrudeGeometry(disc, { depth: 0.0018, bevelEnabled: false, curveSegments: 40 }).rotateY(PI / 2).translate(-0.044, 0, 0)
  g.add(slim, { color: 0xa9adb0, rough: 0.32, metal: 1 })
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; g.pipe([[-0.043, cos(a) * 0.016, sin(a) * 0.016], [-0.043, cos(a + 0.35) * 0.057, sin(a + 0.35) * 0.057]], (t) => [0.0015, 0.0065 - 0.003 * t], BLACK, { seg: 2, sides: 6 }) }
  const s = new Gear(), n = 20
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2, side = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? 1 : -1) * 0.62
    s.pipe([[side * flange, cos(b) * 0.018, sin(b) * 0.018], [side * 0.002, cos(a) * (R - 0.067), sin(a) * (R - 0.067)]], [0.0008, 0.0013], STEEL, { seg: 1, sides: 5, caps: false })
    s.pipe([[side * 0.0022, cos(a) * (R - 0.08), sin(a) * (R - 0.08)], [side * 0.002, cos(a) * (R - 0.066), sin(a) * (R - 0.066)]], 0.0021, ALLOY, { seg: 1, sides: 6 })
  }
  // Fast spokes smear into a haze; showing them sharp would make the wheel seem to turn backwards.
  const blur = new THREE.Mesh(new THREE.RingGeometry(0.03, R - 0.066, 48).rotateY(PI / 2), new THREE.MeshLambertMaterial({ color: 0x8a9096, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }))
  blur.renderOrder = 32
  blur.frustumCulled = false
  const spin = new THREE.Group(), group = new THREE.Group(), spokes = s.bake()
  spin.add(g.bake(), spokes); group.add(spin, blur)
  return { group, spin, spokes, blur }
}

/** Ring with teeth, lying in the plane of the wheels. */
function sprocket(teeth: number, hole: number, thick: number, f: Finish, x: number, g: Gear) {
  const r = 0.0127 / (2 * sin(PI / teeth)), s = new THREE.Shape()
  for (let i = 0; i < teeth; i++) for (const [o, d] of [[0, -0.0036], [0.26, -0.0022], [0.42, 0.0036], [0.58, 0.0036], [0.74, -0.0022]]) { const a = ((i + o) / teeth) * PI * 2; s[i || o ? 'lineTo' : 'moveTo'](cos(a) * (r + d), sin(a) * (r + d)) }
  s.holes.push(new THREE.Path().absarc(0, 0, hole, 0, PI * 2, true))
  g.add(new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 24 }).rotateY(PI / 2).translate(x - thick / 2, 0, 0), f)
  return r
}
const LINE = 0.0455, RING = 50, COG = 17

export function cranks() {
  const g = new Gear()
  sprocket(RING, 0.083, 0.0032, DARK, LINE, g); sprocket(34, 0.056, 0.003, BLACK, LINE - 0.0075, g)
  for (let i = 0; i < 4; i++) {
    const a = 0.45 + (i / 4) * PI * 2
    g.pipe([[LINE + 0.007, cos(a) * 0.012, sin(a) * 0.012], [LINE + 0.006, cos(a) * 0.05, sin(a) * 0.05], [LINE + 0.0035, cos(a) * 0.09, sin(a) * 0.09]], (t) => [0.0045 - 0.001 * t, 0.0125 - 0.004 * t], CARBON, { seg: 8, sides: 10 })
    g.bolt([LINE + 0.0055, cos(a) * 0.0865, sin(a) * 0.0865], 0.0045, 0.003, ALLOY, 0, -PI / 2)
  }
  for (const d of [1, -1]) {
    g.pipe([[d * 0.056, 0, 0], [d * 0.064, d * CRANK * 0.45, 0], [d * 0.0735, d * CRANK, 0]], (t) => [0.0074 - 0.0014 * t, 0.0165 - 0.0045 * sin(t * PI) - 0.002 * t], CARBON, { seg: 16, sides: 16 })
    g.lathe([[0, 0.009], [0.012, 0.009], [0.0165, 0.006], [0.017, -0.006]].map(([a, b]) => [a, b] as [number, number]).reverse(), CARBON, place(d * 0.0735, d * CRANK, 0, 0, 0, -d * (PI / 2)))
    g.lathe([[0, 0.0105], [0.01, 0.0105], [0.0165, 0.007], [0.0185, -0.004]].map(([a, b]) => [a, b] as [number, number]).reverse(), CARBON, place(d * 0.056, 0, 0, 0, 0, -d * (PI / 2)))
    g.bolt([d * 0.0655, 0, 0], 0.007, 0.0025, ALLOY, 0, -d * (PI / 2))
  }
  return g.bake()
}
export function pedal(side: number) {
  const g = new Gear()
  g.pipe([[-side * 0.042, 0, 0], [-side * 0.02, 0, 0]], 0.0068, STEEL, { seg: 1, sides: 14 })
  g.box(0.06, 0.013, 0.05, 0.005, BLACK, place(0, -0.0005, 0)); g.box(0.05, 0.008, 0.03, 0.004, BLACK, place(0, 0.001, -0.035, 0.24)); g.box(0.046, 0.012, 0.022, 0.004, BLACK, place(0, 0, 0.034, -0.2))
  g.box(0.046, 0.0022, 0.034, 0.001, STEEL, place(0, 0.0064, 0.002))
  return g.bake()
}

/** Closed path of the chain in the plane of the wheels, as [z, y]: ring, two jockey wheels, sprocket. */
const wheels = [
  { c: [BB.z, BB.y], r: 0.0127 / (2 * sin(PI / RING)), s: 1 }, { c: [0.268, 0.206], r: 0.0222, s: 1 },
  { c: [0.2905, 0.268], r: 0.0222, s: -1 }, { c: [REAR.z, REAR.y], r: 0.0127 / (2 * sin(PI / COG)), s: 1 },
]
function track() {
  const out: { from: number; len: number; at: (s: number) => [number, number] }[] = [], tan = wheels.map((a, i) => {
    const b = wheels[(i + 1) % wheels.length], dx = b.c[0] - a.c[0], dy = b.c[1] - a.c[1], u = Math.atan2(dy, dx) - Math.asin((b.s * b.r - a.s * a.r) / Math.hypot(dx, dy))
    const p = (w: typeof a) => [w.c[0] + w.s * w.r * sin(u), w.c[1] - w.s * w.r * cos(u)]
    return { a: p(a), b: p(b) }
  })
  let s = 0
  wheels.forEach((w, i) => {
    const into = tan[(i + 3) % 4].b, off = tan[i].a, a0 = Math.atan2(into[1] - w.c[1], into[0] - w.c[0])
    let d = Math.atan2(off[1] - w.c[1], off[0] - w.c[0]) - a0
    while (d * w.s < 0) d += w.s * 2 * PI
    const arc = abs(d) * w.r
    out.push({ from: s, len: arc, at: (q) => { const a = a0 + (w.s * q) / w.r; return [w.c[0] + cos(a) * w.r, w.c[1] + sin(a) * w.r] } }); s += arc
    const { a, b } = tan[i], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    out.push({ from: s, len: l, at: (q) => [a[0] + ((b[0] - a[0]) * q) / l, a[1] + ((b[1] - a[1]) * q) / l] }); s += l
  })
  return { len: s, at: (q: number) => { q -= Math.floor(q / s) * s; const e = out.find((o) => q < o.from + o.len) ?? out[0]; return e.at(q - e.from) } }
}
/** The drive that is not bolted to the cranks: chain, cassette and the arm that keeps the chain tight. */
export function drive() {
  const path = track(), n = 2 * Math.round(path.len / 0.0254), pitch = path.len / n, group = new THREE.Group(), g = new Gear(), plate = new THREE.Shape()
  const h = pitch / 2, rim: [number, number][] = [[-h, -0.0042], [0, -0.0029], [h, -0.0042], [h + 0.0036, -0.0021], [h + 0.0036, 0.0021], [h, 0.0042], [0, 0.0029], [-h, 0.0042], [-h - 0.0036, 0.0021], [-h - 0.0036, -0.0021]]
  rim.forEach(([a, b], i) => plate[i ? 'lineTo' : 'moveTo'](a, b))
  // Two waisted plates and a roller, as few triangles as will pass: there are a hundred of them.
  for (const d of [-1, 1]) g.add(new THREE.ShapeGeometry(plate).rotateY(d > 0 ? 0 : PI).translate(0, 0, d * 0.0029), { color: 0x9a9da0, rough: 0.3, metal: 1 })
  g.add(new THREE.ExtrudeGeometry(plate, { depth: 0.001, bevelEnabled: false }).translate(0, 0, -0.0005).scale(0.97, 0.97, 4.6), { color: 0x4c4e50, rough: 0.45, metal: 1 })
  const chain = dress(new THREE.InstancedMesh(g.geometry(), gearMaterial, n))
  // Cassette, smallest cog outside.
  const c = new Gear(), cogs = [11, 13, 15, 17, 19, 21, 24, 28]
  cogs.forEach((t, i) => sprocket(t, t > 17 ? 0.006 * (t - 15) ** 0.5 + 0.012 : 0.017, 0.0018, { color: i % 2 ? 0x7d8184 : 0x5c6063, rough: 0.3 + (i % 3) * 0.1, metal: 1 }, LINE + (3 - i) * 0.0039, c))
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; c.pipe([[LINE - 0.018, cos(a) * 0.016, sin(a) * 0.016], [LINE - 0.0165, cos(a + 0.5) * 0.05, sin(a + 0.5) * 0.05]], [0.0022, 0.006], DARK, { seg: 2, sides: 6 }) }
  c.turned([[0.0175, -0.02], [0.0175, 0.012], [0.013, 0.0145], [0, 0.0145]], DARK, place(LINE, 0, 0, 0, 0, -PI / 2), 20)
  const cassette = c.bake()
  cassette.position.copy(REAR)
  const m = new Gear(), jockeys = [1, 2].map((i) => {
    const w = wheels[i], j = new Gear()
    sprocket(11, 0.004, 0.0024, BLACK, 0, j); j.lathe([[0.012, -0.002], [0.012, 0.002]], RUBBER, place(0, 0, 0, 0, 0, PI / 2), 14)
    const o = j.bake()
    o.position.set(LINE, w.c[1], w.c[0])
    return o
  })
  for (const x of [LINE - 0.0065, LINE + 0.0065]) m.pipe([[x, wheels[2].c[1] + 0.006, wheels[2].c[0]], [x, 0.24, 0.284], [x, wheels[1].c[1] - 0.006, wheels[1].c[0]]], [0.0012, 0.0085], DARK, { seg: 8, sides: 8 })
  m.pipe([[LINE + 0.024, 0.325, 0.282], [LINE + 0.022, 0.3, 0.3], [LINE + 0.01, 0.272, 0.291]], (t) => 0.0115 - 0.003 * t, BLACK, { seg: 10, sides: 12 })
  m.pipe([[LINE + 0.02, 0.32, 0.292], [LINE + 0.016, 0.335, 0.33], [0.058, 0.338, 0.318], [0.055, 0.32, 0.23]], 0.0022, RUBBER, { seg: 18, sides: 6 })
  group.add(chain, cassette, ...jockeys, m.bake())
  const M = new THREE.Matrix4()
  let run = 0
  return {
    group,
    /** Move on by the angle the cranks have turned. */
    advance(angle: number) {
      run += angle * wheels[0].r
      cassette.rotation.x = -run / wheels[3].r; jockeys[0].rotation.x = -run / wheels[1].r; jockeys[1].rotation.x = run / wheels[2].r
      for (let i = 0; i < n; i++) {
        const s = run + i * pitch, [z0, y0] = path.at(s), [z1, y1] = path.at(s + pitch), a = Math.atan2(y1 - y0, z1 - z0), ca = cos(a), sa = sin(a)
        // Link space: x along the chain, z across the bicycle.
        M.set(0, 0, 1, LINE, sa, ca, 0, (y0 + y1) / 2, ca, -sa, 0, (z0 + z1) / 2, 0, 0, 0, 1)
        chain.setMatrixAt(i, M)
      }
      chain.instanceMatrix.needsUpdate = true
    },
  }
}

/** Fork, stem, bars, hoods and cables, about the steering pivot. The levers are separate because they move. */
export function cockpit() {
  const k = new Gear(), c = CLAMP, at = (x: number, y: number, z: number): P => [c.x + x, c.y + y, c.z + z]
  // Fork: one blade from hub to hub over the crown.
  const leg: P[] = [[0.05, 0.338, -0.7315], [0.0515, 0.45, -0.7], [0.0525, 0.6, -0.632], [0.046, 0.69, -0.592], [0.024, 0.728, -0.572], [0, 0.7355, -0.567]]
  k.pipe([...leg, ...leg.slice(0, -1).reverse().map(([x, y, z]): P => [-x, y, z])], (t) => { const u = 1 - abs(2 * t - 1); return [0.0075 + 0.009 * ramp(0, 0.75, u), 0.0095 + 0.0115 * ramp(0, 0.7, u)] }, { ...PAINT, decal: false }, { seg: 44, sides: 14, up: [1, 0, 0] })
  k.lathe([[0.02, 0], [0.0255, 0.001], [0.0255, 0.008], [0.02, 0.009]], BLACK, place(0, 0.7385, -0.5638, 0.297))
  for (const d of [-1, 1]) k.bolt([d * 0.0565, 0.34, -0.73], 0.0075, 0.004, BLACK, 0, -d * (PI / 2))
  k.box(0.018, 0.052, 0.03, 0.006, BLACK, place(-0.047, 0.395, -0.682, -0.45))
  k.pipe([[-0.048, 0.425, -0.68], [-0.056, 0.52, -0.655], [-0.05, 0.66, -0.6], [-0.028, 0.72, -0.575]], 0.0024, RUBBER, { seg: 20, sides: 7 })
  // Spacers and stem.
  const lean = 0.297
  for (let i = 0; i < 3; i++) k.lathe([[0.0165, 0], [0.0185, 0.0008], [0.0185, 0.0088], [0.0165, 0.0096]], i === 1 ? ALLOY : BLACK, place(0, 0.9405 + i * 0.0094, -0.5025 + i * 0.0029, lean))
  const S0: P = [0, 968, -495], S1: P = [0, 1006, -483.5], J: P = [0, 987, -490], K: P = [0, 985, -585]
  const stem: Field = (x, y, z) => {
    const tube = Math.max(cone(x, y, z, S0, S1, 18.6, 18.4), (y - 1005) - 0.3 * (z + 484), 967 - y + 0.3 * (z + 495))
    let d = melt(tube, cone(x, y / 1.02 + 19.3, z, J, K, 15.5, 16.5), 12)
    d = melt(d, Math.max(hypot(y - 985, z + 585) - 20.5, abs(x) - 21.5) - 1.2, 9)
    // Slot of the face plate and of the steerer clamp.
    return Math.max(d, 1.1 - abs(z + 589 + 0.05 * (y - 985)), 0.9 - Math.max(abs(x), -(z + 480)))
  }
  k.melted(shell(stem, lines(-29, 29, 4.6), lines(950, 1024, 4.6), lines(-616, -462, 4.6), { eps: 0.5 }), { color: 0x1a1b1d, rough: 0.48, metal: 0.35, coat: 0.2 })
  k.turned([[0.0186, 0], [0.0186, 0.003], [0.016, 0.0055], [0, 0.0055]], BLACK, place(0, 1.0065, -0.4835, lean))
  k.bolt([0, 1.0115, -0.4818], 0.0042, 0.0035, STEEL, lean)
  for (const x of [-0.0145, 0.0145]) { for (const y of [-0.0145, 0.0145]) k.bolt(at(x, y, -0.0195), 0.0034, 0.0045, STEEL, -PI / 2); k.bolt([x * 0.75, 0.975 + (x > 0 ? 0.017 : 0), -0.4755 + (x > 0 ? 0.004 : 0)], 0.003, 0.003, STEEL, PI / 2 + 0.3) }
  // Drop bar, bare in the middle, then wrapped in overlapping tape.
  const half: P[] = [at(0.215, -0.135, 0.012), at(0.215, -0.138, -0.045), at(0.2135, -0.104, -0.1), at(0.211, -0.045, -0.106), at(0.2085, -0.006, -0.078), at(0.199, 0.002, -0.03), at(0.172, 0.0015, -0.004), at(0.12, 0, 0), at(0.075, 0, 0)]
  for (const d of [-1, 1]) {
    const turn = 0.021
    k.pipe(half.map(([x, y, z]) => [x * d, y, z]), 0.0146, { dye: 'tape', rough: 0.78, cloth: 'grip' }, { seg: 108, sides: 12, bump: (s, a) => { const u = s / turn + (d * a) / (2 * PI), q = u - Math.floor(u); return 0.0013 * ramp(0, 0.1, q) * (1 - 0.75 * q) } })
    k.lathe([[0, 0.005], [0.009, 0.005], [0.0138, 0.003], [0.0152, -0.002]].map(([a, b]) => [a, b] as [number, number]).reverse(), BLACK, place(d * 0.215, 0.85, -0.571, PI / 2))
    k.lathe([[0.0152, -0.006], [0.0159, -0.005], [0.0159, 0.005], [0.0152, 0.006]], BLACK, place(d * 0.0735, c.y, c.z, 0, 0, PI / 2))
    // Hood: a rubber body with a horn at the front, over the clamp of the lever.
    const hood: Field = (x, y, z) => {
      const X = (x - 210.5) / 0.92, b = cone(X, y, z, [0, 984, -646], [0, 991, -704], 16.5, 18)
      const horn = cone(X, y, z, [0, 994, -706], [-1, 1026, -724], 16.5, 11.8)
      const body = melt(melt(b, horn, 15), cone(X, y, z, [0, 976, -712], [0, 970, -722], 11, 9), 12)
      // Moulded grip lines on the sides.
      return body * 0.95 - 0.35 * Math.max(0, sin((z + y * 0.4) * 1.1)) * ramp(10, 14, abs(X)) * ramp(1012, 1002, y)
    }
    k.melted(shell(hood, lines(186, 236, 4.8), lines(950, 1044, 4.8), lines(-744, -624, 5.2), { eps: 0.6 }), { color: 0x191a1c, rough: 0.72, cloth: 'grip' }, new THREE.Matrix4().makeScale(d, 1, 1), (x, y, z) => [(x + y) * 0.5, z * 0.5])
    k.pipe([at(d * 0.071, -0.012, 0), at(d * 0.058, -0.0165, -0.006), at(d * 0.04, -0.03, -0.008), at(d * 0.024, -0.05, 0.02), at(d * 0.016, -0.066, 0.052), [d * 0.012, 0.9, -0.514]], 0.0026, RUBBER, { seg: 26, sides: 7 })
  }
  k.pipe([at(-0.076, 0, 0), at(0.076, 0, 0)], 0.0146, { color: 0x1b1c1f, rough: 0.35, coat: 0.5 }, { seg: 2, sides: 20 })
  // Out-front arm for the computer, lamp hanging below it.
  k.pipe([at(0.031, 0, -0.012), at(0.03, 0.01, -0.045), at(0.012, 0.014, -0.078), at(0, 0.017, -0.085)], (t) => [0.0075 + 0.003 * t, 0.0035], BLACK, { seg: 16, sides: 10 })
  k.lathe([[0.0158, -0.0055], [0.0195, -0.0045], [0.0195, 0.0045], [0.0158, 0.0055]], BLACK, place(c.x + 0.031, c.y, c.z, 0, 0, PI / 2))
  const lamp = place(...at(0, -0.013, -0.085), -PI / 2)
  k.turned(([[0.0125, -0.028], [0.0145, -0.022], [0.0145, 0.02], [0.0158, 0.024], [0.0158, 0.031], [0.0135, 0.032]] as [number, number][]), BLACK, lamp, 26)
  k.lathe(([[0, 0.0315], [0.008, 0.031], [0.0136, 0.0285]] as [number, number][]).reverse(), { color: 0xfff1d8, rough: 0.12, coat: 1, glow: 4.5 }, lamp)
  k.move(-PIVOT.x, -PIVOT.y, -PIVOT.z)
  return k.bake()
}
/** Brake lever; its hinge is the origin. */
export const LEVER: P = [0.2115, -0.006, -0.139]
export function lever(side: number) {
  return new Gear().pipe([[0, 0.006, 0.004], [side * 0.001, -0.012, -0.011], [side * 0.0035, -0.045, -0.0165], [side * 0.008, -0.08, -0.008], [side * 0.012, -0.106, 0.0125], [side * 0.0135, -0.116, 0.024]], (t) => [0.0062 + 0.0022 * sin(t * PI * 1.25) + 0.001 * t, 0.0038 - 0.0008 * t], CARBON, { seg: 26, sides: 12, up: [1, 0, 0] }).bolt([side * 0.0085, 0, 0], 0.003, 0.0025, STEEL, 0, -side * (PI / 2)).bake()
}
/** Bike computer without its picture. */
export function computer() {
  const g = new Gear()
  g.box(0.057, 0.013, 0.087, 0.006, { color: 0x101113, rough: 0.35, coat: 0.6 })
  for (const d of [-1, 1]) g.box(0.003, 0.005, 0.012, 0.0014, RUBBER, place(d * 0.0286, 0, 0.02))
  g.box(0.02, 0.004, 0.006, 0.0015, RUBBER, place(0, 0.0055, 0.0385))
  return g.bake()
}

/** Invented graphics for the paintwork: bars, a disc and pinstripes. One sheet for all tubes, white where the second colour goes. */
export function decals() {
  const cv = document.createElement('canvas')
  cv.width = 1024; cv.height = 256
  const x = cv.getContext('2d')!
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#fff'
  // Down tube: slanted bars running out into a line, a disc cut in three.
  const slab = (a: number, w: number, y0: number, y1: number, k = 40) => { x.beginPath(); x.moveTo(a + k, y0); x.lineTo(a + w + k, y0); x.lineTo(a + w, y1); x.lineTo(a, y1); x.fill() }
  ;[0, 1, 2, 3, 4].forEach((i) => slab(250 + i * 52, 34 - i * 5, 24, 104))
  x.fillRect(540, 60, 330, 7)
  x.beginPath(); x.arc(190, 64, 34, 0, PI * 2); x.fill()
  x.fillStyle = '#000'; for (const y of [48, 64, 80]) x.fillRect(150, y - 2.5, 80, 5)
  x.fillStyle = '#fff'
  // Top tube.
  x.fillRect(120, 180, 620, 5); x.fillRect(120, 198, 620, 5)
  slab(760, 26, 158, 226, 24); slab(800, 14, 158, 226, 24)
  const t = new THREE.CanvasTexture(cv)
  t.anisotropy = 8
  return t
}
