// One right hand, laid flat, built around the joints and outlines measured in the picture that colours it
// (src/textures/body). Hand space: wrist at the origin, fingers along -z, back of the hand +y, thumb at -x.
import * as THREE from 'three'
import { Curve, cone, ellipsoid, hypot, lines, melt, ramp, shell, type Field, type Shell } from './sdf'
import { FORE_SKIN } from './limbs'
import { mirror, pack } from './mesh'

/** Picture: pixels per millimetre and the pixel of the wrist joint. */
const PX = 5.2, WX = 640, WY = 985, SIZE = 1254
const X = (px: number) => (px - WX) / PX, Z = (py: number) => (py - WY) / PX
const { abs, exp, max, min, sqrt } = Math

/** Joints (knuckle, middle, end) and tip, then the outline: [x, y, width] in pixels, and half heights of back and pad in mm. */
interface Finger { joints: [number, number][]; tip: [number, number]; rows: number[][]; cap: number; low: number; nail: number[]; roll: number }
const rows = (scale: number, r: [number, number, number, number, number][]) => r.map(([x, y, w, up, down]) => [x, y, w / 2 / PX, up * scale, down * scale])
const FINGERS: Finger[] = [
  { joints: [[522, 562], [487, 332], [479, 200]], tip: [482, 79], cap: 8.4, low: -1.5, roll: 0, nail: [484, 116, 61, 70], rows: rows(1, [[528, 600, 112, 11, 11.5], [508, 470, 107, 9.6, 11], [496, 401, 104, 8.6, 10.6], [485, 332, 108, 9.6, 9.4], [480, 265, 97, 7.9, 9.4], [479, 200, 94, 7.5, 7.8], [481, 140, 88, 6.2, 8.2], [482, 122, 86, 5.7, 7.8]]) },
  { joints: [[642, 578], [627, 308], [624, 150]], tip: [628, 18], cap: 8.4, low: 0, roll: 0, nail: [629, 56, 62, 76], rows: rows(1.02, [[643, 610, 112, 11.4, 11.5], [631, 460, 104, 9.6, 11], [628, 380, 103, 8.6, 10.6], [626, 308, 106, 9.7, 9.4], [624, 230, 96, 7.9, 9.4], [624, 150, 92, 7.5, 7.8], [627, 85, 89, 6.2, 8.2], [628, 62, 86, 5.7, 7.8]]) },
  { joints: [[742, 602], [754, 368], [768, 215]], tip: [778, 87], cap: 8, low: -1.2, roll: 0, nail: [777, 126, 55, 72], rows: rows(0.95, [[738, 640, 108, 11.2, 11.5], [742, 475, 98, 9.6, 11], [748, 429, 94, 8.7, 10.6], [753, 368, 97, 9.7, 9.4], [761, 290, 85, 7.8, 9.4], [768, 215, 83, 7.5, 7.8], [773, 150, 82, 6.2, 8.2], [775, 130, 79, 5.7, 7.8]]) },
  { joints: [[836, 648], [872, 462], [895, 347]], tip: [908, 230], cap: 7, low: -3.8, roll: 0.06, nail: [909, 263, 46, 62], rows: rows(0.85, [[826, 690, 104, 11, 12], [853, 530, 91, 9.7, 11.4], [861, 504, 88, 9, 10.6], [871, 462, 86, 9.7, 9.4], [883, 404, 80, 7.8, 9.4], [894, 346, 78, 7.4, 7.8], [901, 290, 77, 6.2, 8.2], [904, 270, 73, 5.7, 7.8]]) },
]
const THUMB: Finger = { joints: [[478, 895], [352, 706], [289, 584]], tip: [211, 446], cap: 9.4, low: -9, roll: 0.42, nail: [226, 492, 60, 74], rows: rows(1, [[480, 900, 118, 11, 13], [415, 800, 116, 10.5, 14], [352, 706, 108, 10, 11.5], [331, 652, 103, 9, 10.4], [296, 580, 106, 9.4, 9.6], [258, 508, 98, 7.6, 9.8], [240, 482, 93, 6.6, 9.4]]) }

/** A finger as an oval sweep along its own axis: a = along, b = across, c = up. */
class Sweep {
  readonly ox: number; readonly oz: number; readonly dx: number; readonly dz: number; readonly len: number
  private readonly t: Curve
  constructor(readonly f: Finger) {
    const [a, b] = [f.rows[0], f.rows[f.rows.length - 1]]
    this.ox = X(a[0]); this.oz = Z(a[1])
    const x = X(b[0]) - this.ox, z = Z(b[1]) - this.oz
    this.len = hypot(x, z); this.dx = x / this.len; this.dz = z / this.len
    this.t = new Curve(f.rows.map(([px, py, w, up, down]) => { const [s, l] = this.on(X(px), Z(py)); return [s, l, w, up, down] }), 48)
  }
  /** Position along and across. Across grows towards the little finger. */
  on(x: number, z: number): [number, number] { x -= this.ox; z -= this.oz; return [x * this.dx + z * this.dz, -x * this.dz + z * this.dx] }
  dist(x: number, y: number, z: number) {
    x -= this.ox; z -= this.oz
    const s = x * this.dx + z * this.dz, l = z * this.dx - x * this.dz, T = this.t
    // Far away a rough distance will do.
    const rough = max(abs(l) - 18, -s - 16, s - this.len - 14)
    if (rough > 9) return rough
    const w = T.at(s, 1)
    let b = l - T.at(s, 0), c = y - this.f.low
    const r = this.f.roll
    if (r) { const q = b + c * r; c = (c - b * r) / sqrt(1 + r * r); b = q / sqrt(1 + r * r) }
    const h = T.at(s, c > 0 ? 2 : 3), e = s > this.len ? (s - this.len) / this.f.cap : s < 0 ? s / 12 : 0
    const u = b / w, v = c / h, k0 = sqrt(u * u + v * v + e * e)
    if (k0 < 1e-3) return -min(w, h)
    return (k0 * (k0 - 1)) / hypot(u / w, v / h, e / this.f.cap)
  }
  half(s: number) { return this.t.at(s, 1) }
  mid(s: number) { return this.t.at(s, 0) }
}
const fingers = FINGERS.map((f) => new Sweep(f)), thumb = new Sweep(THUMB)

/** Outline of the palm without the thumb: [y, left, right] in pixels with half heights of back and palm. */
const PALM = new Curve([[570, 452, 884, 11.5, 12.5], [620, 450, 883, 12.5, 13], [700, 452, 871, 13.2, 14], [780, 456, 860, 14, 14.5], [860, 462, 839, 15, 15], [940, 474, 803, 16.5, 16], [1010, 490, 795, 18, 17]].map(([y, l, r, u, d]) => [Z(y), X(l), X(r), u, d]), 64)
const TENDONS = [[[528, 585], [628, 900]], [[644, 600], [650, 905]], [[741, 620], [682, 900]], [[832, 665], [706, 900]]].map(([a, b]) => [X(a[0]), Z(a[1]), X(b[0]), Z(b[1])])
const toLine = (x: number, z: number, [ax, az, bx, bz]: number[]) => { const dx = bx - ax, dz = bz - az, t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return hypot(x - ax - dx * t, z - az - dz * t) }

function palm(x: number, y: number, z: number) {
  // The far edge follows the slanted row of knuckles.
  const zz = z - 0.17 * x, s = max(zz, PALM.from), l = PALM.at(s, 0), r = PALM.at(s, 1), c = (l + r) / 2, w = (r - l) / 2
  const u = (x - c) / w, yy = y + 4.5 * (u + 0.2) * (u + 0.2) - 0.4, h = PALM.at(s, yy > 0 ? 2 : 3), v = yy / h
  const e = zz < PALM.from ? (zz - PALM.from) / 17 : zz > PALM.to ? (zz - PALM.to) / 10 : 0
  // Slightly boxy section: powers of 2.5 instead of 2.
  const a = abs(u), b = abs(v), q = abs(e), a1 = a * sqrt(a), b1 = b * sqrt(b), q1 = q * sqrt(q), k = (a * a1 + b * b1 + q * q1) ** 0.4
  if (k < 1e-3) return -h
  return ((k - 1) * k * sqrt(k)) / hypot(a1 / w, b1 / h, q1 / 17)
}

const WEB_A = [X(405), -7, Z(720)], WEB_B = [X(462), -4, Z(640)]
export const hand: Field = (x, y, z) => {
  let web = 1e3
  for (const f of fingers) web = melt(web, f.dist(x, y, z), 2.6)
  let d = z < -112 ? web : melt(palm(x, y, z), web, 7)
  // Ball of the thumb, heel of the hand, and the skin between thumb and forefinger.
  const c = 0.53, s = 0.848, tx = x + 27, tz = z + 34
  let t = thumb.dist(x, y, z)
  if (z > -112) {
    t = melt(t, ellipsoid(tx * s - tz * c, y + 12, tx * c + tz * s, 14, 12.5, 27), 9)
    d = melt(d, ellipsoid(x - 26, y + 10.5, z + 35, 13, 12, 31), 8)
    d = melt(d, t, 9)
    d = melt(d, cone(x, y * 1.25, z, WEB_A, WEB_B, 5, 5.5), 8)
  } else d = min(d, t)
  // Tendons and knuckles only show on the back, the hollow only in the palm.
  const back = z > -90 && d < 6 ? ramp(2, 9, y) : 0
  if (back > 0) {
    let r = 0
    for (const q of TENDONS) { const l = toLine(x, z, q) / 2.7; if (l < 2.5) r += 0.95 * exp(-l * l) }
    for (const f of FINGERS) { const l = hypot(x - X(f.joints[0][0]), z - Z(f.joints[0][1])) / 7.5; if (l < 2.5) r += 1.7 * exp(-l * l) }
    d -= r * back
  }
  if (y < 0) d += 2.6 * exp(-((x + 1) ** 2) / 210 - ((z + 52) ** 2) / 420) * ramp(0, -8, y)
  // The forearm: neutral grip, so its own +x is the back of the hand and its +y the thumb side.
  if (z > -45) d = melt(d, FORE_SKIN.dist(y, -x, 255 - z) + max(0, 4 - z) * 0.22, 10)
  return d
}

/* ------------------------------------------------------------ skeleton */

/** Order of the bones a hand mesh is tied to. The last three are the forearm's twist bones, supplied by the arm. */
export const HAND = 0, WRIST = 1, META = 2, FIRST = 7, FORE = 31, HAND_BONES = 34
const at3 = ([px, py]: [number, number], y: number) => new THREE.Vector3(X(px), y, Z(py))
const joints = [THUMB, ...FINGERS].map((f) => f.joints.map((j, i) => at3(j, f.low + (i ? -0.5 : 0))))
const ends = [THUMB, ...FINGERS].map((f) => at3(f.tip, f.low))

/** Spread of a bend over the skin near a joint: parent, half-way bone, child. */
function bend(u: number): [number, number, number] {
  const h = ramp(1, 0, abs(u))
  return u < 0 ? [1 - h, h, 0] : [0, h, 1 - h]
}
function weigh(x: number, y: number, z: number) {
  const w = new Map<number, number>(), add = (b: number, v: number) => { if (v > 1e-3) w.set(b, (w.get(b) ?? 0) + v) }
  if (z > -16) {
    const [p, h, c] = bend(-z / 16)
    // Forearm twist is spread evenly from elbow to wrist.
    const k = min(2, max(0, 3 * (1 + z / -255) - 1))
    add(FORE + Math.floor(k), p * (1 - (k % 1))); add(FORE + min(2, Math.floor(k) + 1), p * (k % 1)); add(WRIST, h); add(HAND, c)
    return w
  }
  const near = fingers.map((f) => { const [s, l] = f.on(x, z); return exp(-max(0, abs(l - f.mid(s)) - f.half(s) * 0.8) / 2.2) }), sum = near.reduce((a, b) => a + b, 1e-9)
  // Everything around the thumb's root follows it a little.
  const pull = exp(-max(0, thumb.dist(x, y, z) - 1) / 6) * ramp(Z(620), Z(700), z + max(0, X(440) - x) * 4), [ts] = thumb.on(x, z)
  const chain = (f: Sweep, j: THREE.Vector3[], base: number, root: number, k: number, r: number[]) => {
    const s = f.on(x, z)[0]
    let left = k
    for (let i = 2; i >= 0; i--) {
      const u = (s - f.on(j[i].x, j[i].z)[0]) / r[i]
      if (u <= -1) continue
      const [p, h, c] = bend(min(1, u))
      add(base + i * 2 + 1, left * c); add(base + i * 2, left * h)
      left *= p
      if (u < 1) { add(i ? base + i * 2 - 1 : root, left); return }
      return
    }
    add(root, left)
  }
  const own = min(1, pull), m = joints[0], sm = thumb.on(m[0].x, m[0].z)[0]
  if (own > 0.01) {
    const [s1, s2] = [thumb.on(m[1].x, m[1].z)[0], thumb.on(m[2].x, m[2].z)[0]], a = (ts - s1) / 9, b = (ts - s2) / 7
    if (b > -1) { const [p, h, c] = bend(min(1, b)); add(META + 2, own * p); add(META + 3, own * h); add(META + 4, own * c) }
    else if (a > -1) { const [p, h, c] = bend(min(1, a)); add(META, own * p); add(META + 1, own * h); add(META + 2, own * c) }
    else { const c = ramp(sm - 10, sm + 26, ts); add(META, own * c); add(HAND, own * (1 - c)) }
  }
  fingers.forEach((f, i) => chain(f, joints[i + 1], FIRST + i * 6, HAND, (1 - own) * (near[i] / sum), [11, 7.5, 6]))
  return w
}
export interface Curl { /** knuckle, middle and end joint, radians */ bend: [number, number, number]; /** sideways, towards the little finger */ spread?: number }
export interface HandPose { thumb: { /** across the palm */ over: number; /** away from the palm, downwards */ down: number; roll: number; bend: [number, number] }; fingers: [Curl, Curl, Curl, Curl] }

const T0 = new THREE.Matrix4(), R0 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), E0 = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0)
const hinge = [THUMB, ...FINGERS].map((f, i) => { const d = ends[i].clone().sub(joints[i][0]).setY(0).normalize(); return new THREE.Vector3(-d.z, f.roll ? f.roll * 0.8 : 0, d.x).normalize() })
/** Turn about a point, on top of what the parent does. Millimetres in, metres out. */
function turn(out: THREE.Matrix4, parent: THREE.Matrix4, j: THREE.Vector3, q: THREE.Quaternion, push = 0) {
  R0.makeRotationFromQuaternion(q)
  T0.makeTranslation(j.x / 1000, j.y / 1000, j.z / 1000)
  out.multiplyMatrices(parent, T0).multiply(R0)
  T0.makeTranslation(-j.x / 1000, (push - j.y) / 1000, -j.z / 1000)
  return out.multiply(T0)
}
/** Fill the hand's part of a bone list. `m[HAND]` must hold the place of the hand. */
export function pose(m: THREE.Matrix4[], p: HandPose) {
  const t = p.thumb, j = joints[0]
  Q0.setFromEuler(E0.set(-t.down, -t.over, t.roll, 'YXZ'))
  turn(m[META], m[HAND], j[0], Q0)
  t.bend.forEach((a, i) => {
    turn(m[META + 1 + i * 2], m[META + i * 2], j[i + 1], Q0.setFromAxisAngle(hinge[0], -a / 2), Math.sin(a) * 0.9)
    turn(m[META + 2 + i * 2], m[META + i * 2], j[i + 1], Q0.setFromAxisAngle(hinge[0], -a))
  })
  p.fingers.forEach((f, k) => {
    let parent = m[HAND]
    f.bend.forEach((a, i) => {
      const b = FIRST + k * 6 + i * 2, J = joints[k + 1][i]
      Q1.setFromAxisAngle(UP, i ? 0 : -(f.spread ?? 0))
      // The knuckle rises out of the skin as the finger folds.
      turn(m[b], parent, J, Q0.setFromAxisAngle(hinge[k + 1], -a / 2).premultiply(Q1), Math.sin(min(a, 1.57)) * [2.4, 1.3, 0.6][i])
      turn(m[b + 1], parent, J, Q0.setFromAxisAngle(hinge[k + 1], -a).premultiply(Q1))
      parent = m[b + 1]
    })
  })
}

/* ------------------------------------------------------------ mesh */

/** The same points of the hand in both pictures (back, palm), in pixels. Carries the palm picture onto the shape. */
const MATCH = [
  [482, 79, 745, 80], [628, 18, 600, 18], [778, 87, 468, 67], [908, 230, 338, 211], [211, 446, 1010, 440],
  [487, 332, 731, 310], [627, 308, 599, 265], [754, 368, 479, 312], [872, 462, 369, 410], [289, 584, 912, 548],
  [479, 200, 741, 205], [624, 150, 601, 145], [768, 215, 470, 195], [895, 347, 348, 328],
  [503, 470, 712, 440], [630, 455, 595, 422], [742, 480, 490, 455], [852, 532, 388, 520],
  [434, 265, 782, 250], [527, 265, 690, 250], [577, 230, 648, 210], [672, 230, 553, 210], [718, 290, 518, 270], [804, 290, 434, 270], [843, 404, 403, 370], [922, 404, 322, 370],
  [451, 520, 765, 510], [884, 580, 346, 560], [871, 700, 354, 680], [852, 820, 392, 800], [803, 940, 440, 925],
  [350, 705, 858, 690], [314, 745, 880, 712], [388, 860, 790, 830], [455, 940, 735, 890], [425, 652, 800, 617], [380, 640, 832, 598],
  [485, 990, 722, 980], [795, 990, 449, 980], [504, 1120, 729, 1120], [784, 1120, 447, 1120], [504, 1240, 742, 1240], [785, 1240, 441, 1240],
]
/** Thin-plate spline: the smoothest map that sends every matched point where it belongs. */
function warp(pairs: number[][]) {
  const n = pairs.length, U = (r2: number) => (r2 < 1e-9 ? 0 : r2 * Math.log(r2)), S = 1 / 600
  const p = pairs.map(([a, b]) => [(a - WX) * S, (b - 600) * S]), A = Array.from({ length: n + 3 }, () => new Float64Array(n + 5))
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = U((p[i][0] - p[j][0]) ** 2 + (p[i][1] - p[j][1]) ** 2) + (i === j ? 2e-3 : 0)
    ;[1, p[i][0], p[i][1]].forEach((v, k) => { A[i][n + k] = v; A[n + k][i] = v })
    A[i][n + 3] = pairs[i][2]; A[i][n + 4] = pairs[i][3]
  }
  const N = n + 3
  for (let c = 0; c < N; c++) {
    let best = c
    for (let r = c + 1; r < N; r++) if (abs(A[r][c]) > abs(A[best][c])) best = r
    ;[A[c], A[best]] = [A[best], A[c]]
    for (let r = 0; r < N; r++) if (r !== c) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k < N + 2; k++) A[r][k] -= f * A[c][k] }
  }
  const sol = A.map((r, i) => [r[N] / r[i], r[N + 1] / r[i]])
  return (px: number, py: number): [number, number] => {
    const x = (px - WX) * S, y = (py - 600) * S
    let a = sol[n][0] + sol[n + 1][0] * x + sol[n + 2][0] * y, b = sol[n][1] + sol[n + 1][1] * x + sol[n + 2][1] * y
    for (let i = 0; i < n; i++) { const u = U((x - p[i][0]) ** 2 + (y - p[i][1]) ** 2); a += sol[i][0] * u; b += sol[i][1] * u }
    return [a, b]
  }
}

/** Nail plates: small curved shields laid on the fingertip, open edge towards the tip. */
function nails(): Shell {
  const P: number[] = [], M: number[] = [], I: number[] = []
  for (const f of [thumb, ...fingers]) {
    const [cx, cy, wide, long] = f.f.nail, U = 8, V = 9, base = P.length / 3
    const a = f === thumb ? 0.5 : 0, dx = f === thumb ? -Math.sin(a) : f.dx, dz = f === thumb ? -Math.cos(a) : f.dz
    const e = [0, 0, 0], g = (x: number, y: number, z: number) => { const s = f.dist(x, y, z), q = 0.3; e[0] = f.dist(x + q, y, z) - s; e[1] = f.dist(x, y + q, z) - s; e[2] = f.dist(x, y, z + q) - s; const l = hypot(e[0], e[1], e[2]); e[0] /= l; e[1] /= l; e[2] /= l; return s }
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const u = (i / U) * 2 - 1, v = (j / V) * 2 - 1
      // Rounded towards the cuticle, nearly straight at the tip.
      const w = (wide / 2 / PX) * sqrt(max(0, 1 - max(0, -v) ** 3.2 * 0.75)), l = (long / 2 / PX) * (v - (v > 0 ? 0.1 * u * u * v : 0))
      const x = X(cx) + dx * l - dz * u * w, z = Z(cy) + dz * l + dx * u * w
      // Down from above onto the fingertip.
      let y = f.f.low + 14
      for (let s = 0; s < 24; s++) { const d = f.dist(x, y, z); if (d < 0.02) break; y = max(f.f.low + 3, y - d * 0.8) }
      const rim = max(abs(u) ** 6, max(0, -v) ** 6), lift = 0.42 * (1 - rim) - 0.35 * rim
      g(x, y, z)
      P.push(x + e[0] * lift, y + e[1] * lift, z + e[2] * lift); M.push(e[0], e[1], e[2])
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = base + j * (U + 1) + i; I.push(q, q + 1, q + U + 2, q, q + U + 2, q + U + 1) }
  }
  return { position: Float32Array.from(P), normal: Float32Array.from(M), index: Uint32Array.from(I) }
}

/**
 * The same hand with a coarser skin, for the hands of other people: steps of the net across, through and along the hand in mm.
 * Metres; `photo` is where the back and the palm lie in the pictures, `bone` and `weight` belong to `pose`.
 */
export function plainHand(across: number, through: number, along: number, stub = 12) {
  const s = shell(hand, lines(-90, 62, across), lines(-32, 26, through), lines(-192, stub + along, along), { eps: 0.5, keep: (_x, _y, z) => stub - z }), n = s.position.length / 3
  const palmar = warp(MATCH), photo = new Float32Array(n * 4), bone = new Uint16Array(n * 4), weight = new Float32Array(n * 4), position = s.position.slice()
  for (let i = 0; i < n; i++) {
    const [x, y, z] = s.position.subarray(i * 3, i * 3 + 3), px = WX + x * PX, py = WY + z * PX, [qx, qy] = palmar(px, py)
    photo.set([px / SIZE, 1 - py / SIZE, qx / SIZE, 1 - qy / SIZE], i * 4)
    pack(weigh(x, y, z), bone, weight, i * 4)
    for (let c = 0; c < 3; c++) position[i * 3 + c] /= 1000
  }
  return { position, normal: s.normal, index: s.index, photo, bone, weight }
}

let made: THREE.BufferGeometry[] | undefined
/** Right and left hand, ready for skinning. Built once and shared by everybody. */
export function handGeometry(side: 1 | -1) {
  if (!made) {
    const fine = 2.6, tips = Z(480)
    const skin = shell(hand, lines(-90, 62, fine), lines(-32, 26, fine), lines(-192, 46, (z) => (z < tips - 58 ? 2.6 : z < tips ? 3.3 : z < -25 ? 4 : 6)), { eps: 0.35, keep: (_x, _y, z) => 44 - z }), plate = nails()
    const n = skin.position.length / 3, m = plate.position.length / 3, g = new THREE.BufferGeometry()
    const pos = new Float32Array((n + m) * 3), nor = new Float32Array((n + m) * 3), photo = new Float32Array((n + m) * 4), look = new Float32Array((n + m) * 4), bone = new Uint16Array((n + m) * 4), wt = new Float32Array((n + m) * 4)
    pos.set(skin.position); pos.set(plate.position, n * 3); nor.set(skin.normal); nor.set(plate.normal, n * 3)
    const palmar = warp(MATCH)
    for (let i = 0; i < n + m; i++) {
      const [x, y, z] = pos.subarray(i * 3, i * 3 + 3), px = WX + x * PX, py = WY + z * PX, [qx, qy] = palmar(px, py), ny = nor[i * 3 + 1]
      photo.set([px / SIZE, 1 - py / SIZE, qx / SIZE, 1 - qy / SIZE], i * 4)
      // How much picture, nail, how taut the skin is over a bent knuckle (creases pictured flat would look painted
      // on), and how deep inside a closed fist.
      const fist = ramp(0.35, -0.6, ny) * ramp(-28, -60, z)
      let taut = 0
      FINGERS.forEach((f) => f.joints.forEach(([jx, jy], q) => { taut = max(taut, [0.5, 1, 0.8][q] * exp(-(((x - X(jx)) ** 2 + (z - Z(jy)) ** 2) / [90, 95, 55][q]))) }))
      look.set([ramp(42, 12, z), i < n ? 0 : 1, -taut * ramp(-0.1, 0.4, ny), 1 - 0.62 * fist], i * 4)
      pack(weigh(x, y, z), bone, wt, i * 4)
      for (let c = 0; c < 3; c++) pos[i * 3 + c] /= 1000
    }
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from([...skin.index, ...plate.index.map((v) => v + n)]), 1))
    for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['photo', photo, 4], ['look', look, 4], ['skinWeight', wt, 4]] as const) g.setAttribute(k, new THREE.BufferAttribute(a, s))
    g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4))
    made = [g, mirror(g)]
  }
  return made[side > 0 ? 0 : 1]
}
