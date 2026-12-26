import { clamp, runBlend } from '../body/gait'
import { CITY } from '../meshes/vehicles/bike-fit'
import { handCode } from './hands'
import { BONES, handFrame, palm, type Body, type Bone } from './shape'
import type { Steps } from './steps'

/**
 * Turns "this person, these steps, this gesture" into bone matrices. Everything works on plain numbers in arrays made
 * once, so a street full of people costs no garbage. Local space: metres, front towards -z, right towards +x.
 */
const TAU = Math.PI * 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (v: number, lo: number, hi: number) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t) }
const B = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>

type V = Float64Array
type M = Float64Array // 3x3, row by row
const vec = () => new Float64Array(3)
const mat = () => new Float64Array(9)
// Bone vectors are bounded by the dimensions of the rig in metres. Avoid
// the general scaled norm in the inner loops of the four limb solvers.
const length3 = (x: number, y: number, z: number) => Math.sqrt(x*x + y*y + z*z)

function turn(o: M, yaw: number, pitch: number, roll: number) {
  // Ry(yaw) Rx(pitch) Rz(roll)
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll)
  o[0] = a * e + b * d * f; o[1] = -a * f + b * d * e; o[2] = b * c
  o[3] = c * f; o[4] = c * e; o[5] = -d
  o[6] = -b * e + a * d * f; o[7] = b * f + a * d * e; o[8] = a * c
}
function times(o: M, p: M, q: M) { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = p[r * 3] * q[c] + p[r * 3 + 1] * q[3 + c] + p[r * 3 + 2] * q[6 + c] }
function apply(o: V, m: M, x: number, y: number, z: number) { o[0] = m[0] * x + m[1] * y + m[2] * z; o[1] = m[3] * x + m[4] * y + m[5] * z; o[2] = m[6] * x + m[7] * y + m[8] * z }
/** Axes from a direction (y) and a sideways hint (x), as columns. */
function frame(o: M, dx: number, dy: number, dz: number, hx: number, hy: number, hz: number) {
  const l = length3(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l
  const k = hx * dx + hy * dy + hz * dz; hx -= dx * k; hy -= dy * k; hz -= dz * k
  const n = length3(hx, hy, hz) || 1; hx /= n; hy /= n; hz /= n
  o[0] = hx; o[3] = hy; o[6] = hz; o[1] = dx; o[4] = dy; o[7] = dz
  o[2] = hy * dz - hz * dy; o[5] = hz * dx - hx * dz; o[8] = hx * dy - hy * dx
}
/** o = now * transpose(bind) */
function from(o: M, now: M, bind: M) { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = now[r * 3] * bind[c * 3] + now[r * 3 + 1] * bind[c * 3 + 1] + now[r * 3 + 2] * bind[c * 3 + 2] }

interface Limb { a: V; b: V; c: V; upper: number; lower: number; fa: M; fb: M }
/** Measurements of one body, ready for posing. */
export class Rig {
  readonly pelvis = vec(); readonly spine: V; readonly neck: V; readonly head: V
  readonly legs: Limb[]; readonly arms: Limb[]
  readonly balls: V[]
  readonly seatedBalls: V[]
  readonly riseTravel: number
  readonly hem: { p: V; f: M; /** share of the shank the hem reaches down, 0 above the knee */ below: number; along: number }[]
  /** Sideways angle at which a hanging arm clears the hips */
  readonly spread: number
  readonly half: number; readonly ahead: number
  readonly phone: V
  readonly hairTie?: V
  /** Place of the modelled hand on the measured body, right and left */
  readonly grips: V[]
  readonly handBind: M[]
  constructor(readonly body: Body) {
    const J = body.joints, v = (n: string) => Float64Array.from(J[n])
    this.spine = v('spine'); this.neck = v('neck'); this.head = v('head')
    if (body.extra?.kind === 'tail') {
      const [y, x, , front, back] = body.extra.rows[0]
      this.hairTie = Float64Array.of(x, y, (front + back) / 2)
    }
    const limb = (a: V, b: V, c: V): Limb => {
      const fa = mat(), fb = mat(), side = Math.abs(b[1] - a[1]) > 0
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]
      frame(fa, d[0], d[1], d[2], side ? -d[1] : 1, d[0], 0); frame(fb, e[0], e[1], e[2], -e[1], e[0], 0)
      return { a, b, c, upper: Math.hypot(...d), lower: Math.hypot(...e), fa, fb }
    }
    this.legs = ['R', 'L'].map((s) => limb(v('hip' + s), v('knee' + s), v('ankle' + s)))
    this.arms = ['R', 'L'].map((s) => limb(v('shoulder' + s), v('elbow' + s), v('wrist' + s)))
    this.balls = ['R', 'L'].map((s) => v('ball' + s))
    // Keep the staggered sitting stance through the rise. The standing root
    // ends the usual distance behind the midpoint of the two balls.
    const reach = this.legs[0].upper * .94
    this.seatedBalls = this.balls.map(([x, y, z], i) => Float64Array.of(x * 1.15, y, z - reach + (i ? .05 : -.02)))
    for (let k = 0; k < 3; k++) this.pelvis[k] = (this.legs[0].a[k] + this.legs[1].a[k]) / 2
    const low = body.torso[body.torso.length - 1][0]
    this.hem = this.legs.map((l) => {
      const y = body.skirt ? low : l.b[1], below = clamp((l.b[1] - y) / (l.b[1] - l.c[1]), 0, 1), along = clamp((l.a[1] - y) / (l.a[1] - l.b[1]), 0, 1), p = vec(), f = mat()
      for (let k = 0; k < 3; k++) p[k] = below ? mix(l.b[k], l.c[k], below) : mix(l.a[k], l.b[k], along)
      frame(f, p[0] - l.a[0], p[1] - l.a[1], p[2] - l.a[2], 1, 0, 0)
      return { p, f, below, along }
    })
    const hand = this.arms[0].a[1] - this.arms[0].upper - this.arms[0].lower
    let wide = 0
    for (const r of body.torso) if (r[0] > hand - 0.12 && r[0] < hand + 0.25) wide = Math.max(wide, (r[2] - r[1]) / 2)
    this.spread = Math.asin(clamp((wide + 0.032 - this.arms[0].a[0]) / (this.arms[0].upper + this.arms[0].lower), 0.06, 0.45))
    this.half = (this.balls[0][0] - this.balls[1][0]) / 2
    this.ahead = -this.balls[0][2]
    this.riseTravel = -(this.seatedBalls[0][2] + this.seatedBalls[1][2]) / 2 - this.ahead
    const m = palm(body)
    this.phone = Float64Array.of(m.x, m.y, m.z)
    this.grips = [handFrame(body, 0), handFrame(body, 1)]
    this.handBind = this.grips.map(g => {
      const m = mat()
      frame(m, -g[2], -g[6], 0, g[6], -g[2], 0)
      return m
    })
  }
}

/** What somebody is doing besides walking; all 0..1 unless said otherwise. */
export interface Act {
  /** Raise the free right hand in greeting, 0..1. */ wave?: number
  /** Wrist oscillation in radians; zero holds the palm upright. */ wavePhase?: number
  phone: number; pockets: number; talk: number
  /** Use the reading grip for a separately supplied prop. */
  holdingProp?: boolean
  /** Speech aperture: 0 neutral, 1 fully open. Independent of talking gestures. */ mouth: number
  /** Lip shape independent of aperture: -1 spread, 0 neutral, +1 pursed. */ lipRound?: number
  /** -1 frown to 1 smile; -1 furrowed to 1 raised; 0 relaxed to 1 narrowed. */
  smile?: number; brow?: number; squint?: number
  /** Absolute overrides: 0 open to 1 closed; -1..1 positive right/up. Undefined restores automatic motion per channel. */
  blink?: number | undefined; eyeX?: number | undefined; eyeY?: number | undefined
  /** Near fixation: 0 parallel, 1 both pupils drawn in towards the nose. */
  converge?: number
  /** Something heavy in the left hand; a cup in the right one; the left hand on the strap of a bag */ carry: number; cup: number; strap: number
  /** Sitting: 1 on a seat of `seat` metres */ sit: number; seat: number
  /** Steps already contain the seated contacts in world space. */ seatPlanted?: boolean
  /** Riding: hands on the bar, feet on pedals; crank angle in radians */ ride: number; crank: number
  /** Head, radians: to the right, down */ look: number; nod: number
  /** Head roll and chest yaw in radians; shoulder lift, open hand gestures 0..1. */
  tilt?: number; turn?: number; shrug?: number; offer?: number; offerLeft?: number
  /** Personal habits: arm swing, how much the hips go from side to side, stoop */ swing: number; sway: number; stoop: number
  seed: number
}
export const newAct = (): Act => ({ phone: 0, pockets: 0, talk: 0, mouth: 0, lipRound: 0, smile: 0, brow: 0, squint: 0, blink: undefined, eyeX: undefined, eyeY: undefined, carry: 0, cup: 0, strap: 0, sit: 0, seat: 0.46, ride: 0, crank: 0, look: 0, nod: 0, swing: 1, sway: 1, stoop: 0, seed: 0 })

/** Where hands, seat and pedals are on the bicycle in src/people/bike.ts; origin on the ground between the wheels. */
export const BIKE = { grip: CITY.grip, saddle: [0, ...CITY.riddenSeat], crank: [CITY.pedalX, CITY.crank[0], CITY.crank[1]], arm: CITY.crank[2] } as const

const P = vec(), C = vec(), S = vec(), W = vec(), K = vec(), A = vec(), T = vec(), N = vec(), D = vec(), hold = vec()
const Rp = mat(), Rc = mat(), Rh = mat(), Rf = mat(), R1 = mat(), F1 = mat(), E1 = mat()

let out: Float32Array<ArrayBuffer> = new Float32Array(0), base = 0
function put(b: number, r: M, x: number, y: number, z: number, j: ArrayLike<number>) {
  const o = base + b * 12
  out[o] = r[0]; out[o + 1] = r[1]; out[o + 2] = r[2]; out[o + 3] = x - (r[0] * j[0] + r[1] * j[1] + r[2] * j[2])
  out[o + 4] = r[3]; out[o + 5] = r[4]; out[o + 6] = r[5]; out[o + 7] = y - (r[3] * j[0] + r[4] * j[1] + r[5] * j[2])
  out[o + 8] = r[6]; out[o + 9] = r[7]; out[o + 10] = r[8]; out[o + 11] = z - (r[6] * j[0] + r[7] * j[1] + r[8] * j[2])
}

/** Bone of the hand times the place of the modelled hand on the measured body. */
function fit(b: number, m: M, at: V, pivot: V, g: V) {
  const o = base + b * 12, x = g[3] - pivot[0], y = g[7] - pivot[1], z = g[11] - pivot[2]
  for (let i = 0; i < 3; i++) { const p = m[i * 3], q = m[i * 3 + 1], s = m[i * 3 + 2]; for (let c = 0; c < 3; c++) out[o + i * 4 + c] = p * g[c] + q * g[4 + c] + s * g[8 + c]; out[o + i * 4 + 3] = p * x + q * y + s * z + at[i] }
}

/** Middle joint of a two-bone limb from a to c bending towards the pole. Pulls c in if it is out of reach. Leaves the bend axis in N. */
function bend(a: V, c: V, up: number, low: number, px: number, py: number, pz: number, knee: boolean) {
  let dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], d = length3(dx, dy, dz) || 1e-6
  const most = (up + low) * 0.9995
  if (d > most) { const g = most / d; c[0] = a[0] + dx * g; c[1] = a[1] + dy * g; c[2] = a[2] + dz * g; dx *= g; dy *= g; dz *= g; d = most }
  dx /= d; dy /= d; dz /= d
  const k = px * dx + py * dy + pz * dz; px -= dx * k; py -= dy * k; pz -= dz * k
  const n = length3(px, py, pz) || 1; px /= n; py /= n; pz /= n
  const u = clamp((up * up - low * low + d * d) / (2 * d), -up, up), h = Math.sqrt(Math.max(0, up * up - u * u))
  K[0] = a[0] + dx * u + px * h; K[1] = a[1] + dy * u + py * h; K[2] = a[2] + dz * u + pz * h
  const s = knee ? 1 : -1
  N[0] = s * (dy * pz - dz * py); N[1] = s * (dz * px - dx * pz); N[2] = s * (dx * py - dy * px)
}
// Where the wrist goes, where the elbow points and how far the palm turns; gestures pull these from the plain swing.
let px = 0, py = 0, pz = 0, tw = 0
function aim(g: number, tx: number, ty: number, tz: number, qx: number, qy: number, qz: number, t: number) {
  W[0] = mix(W[0], tx, g); W[1] = mix(W[1], ty, g); W[2] = mix(W[2], tz, g); px = mix(px, qx, g); py = mix(py, qy, g); pz = mix(pz, qz, g); tw = mix(tw, t, g)
}
/** The same for a target fixed to the chest, given in the measured body's coordinates. */
function reach(rig: Rig, g: number, tx: number, ty: number, tz: number, qx: number, qy: number, qz: number, t: number) {
  apply(T, Rc, tx - rig.spine[0], ty - rig.spine[1], tz - rig.spine[2])
  aim(g, C[0] + T[0], C[1] + T[1], C[2] + T[2], qx, qy, qz, t)
}

/** Turn the bend axis by an angle about a direction (forearm twist). */
function twist(angle: number, dx: number, dy: number, dz: number) {
  const l = length3(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l
  const c = Math.cos(angle), s = Math.sin(angle), x = N[0], y = N[1], z = N[2]
  T[0] = x * c + (dy * z - dz * y) * s; T[1] = y * c + (dz * x - dx * z) * s; T[2] = z * c + (dx * y - dy * x) * s
}

/**
 * Write one person's bones. x, z, heading: where the body is (world); scale: size against the measured body.
 * ground: height the body stands at, eased, while each foot knows its own.
 * Feet come from `steps` in world coordinates unless the person sits or rides.
 */
export function pose(buffer: Float32Array<ArrayBuffer>, offset: number, rig: Rig, steps: Steps, act: Act, x: number, z: number, heading: number, speed: number, scale: number, time: number, ground = 0) {
  out = buffer; base = offset
  const sn = Math.sin(heading), cs = Math.cos(heading), q = speed / scale, k = runBlend(q), go = steps.going * Math.min(1, q / 0.9), a = steps.phase * TAU, idle = 1 - go
  const seated = Math.max(act.sit, act.ride)

  /* ------------------------------------------------------------------- hips */
  const shift = Math.sin(time * 0.23 + act.seed) // weight moves from one leg to the other while standing
  const sway = (0.02 * act.sway * Math.sin(a - 0.3) * (1 - 0.6 * k) * go + 0.024 * ease(Math.abs(shift), 0.2, 0.8) * Math.sign(shift) * idle) * (1 - seated)
  const drop = 0.035 * act.sway * Math.sin(a - 0.3) * go + 0.03 * ease(Math.abs(shift), 0.2, 0.8) * Math.sign(shift) * idle
  turn(Rp, (0.075 + 0.05 * k) * Math.cos(a) * go * (1 - seated), -0.02 - 0.05 * k * go + act.sit * 0.1 - act.ride * 0.28, -drop * (1 - seated))
  P[0] = sway; P[2] = rig.pelvis[2] - 0.02 * k * go

  // Feet, in the person's own space.
  // Start accepting the next leg's weight before heel strike. The lower
  // bound from reach alone would drop the hip abruptly just before contact.
  const support = .5 + .5 * Math.cos(2 * a - .18)
  let high = rig.pelvis[1] - .007 - (.004 + .034 * support + .045 * k) * go
  // Solve the interpolated pelvis against both planted ankles, including the
  // last few degrees of knee extension where the IK would pull a heel up.
  const rising = act.seatPlanted && act.sit > 0 && !act.ride
  if (rising) { high = mix(high, act.seat / scale + .085, act.sit); P[2] = mix(P[2], .02, act.sit) }
  for (let i = 0; i < 2; i++) {
    const l = rig.legs[i], bl = rig.balls[i], f = steps.feet[i], g = i * 5
    let bx = (cs * (f.x - x) + sn * (f.z - z)) / scale, bz = (-sn * (f.x - x) + cs * (f.z - z)) / scale, by = bl[1] + (f.up + f.y - ground) / scale, yaw = heading - f.yaw, pitch = f.pitch
    if (act.sit > 0 && !act.seatPlanted) {
      const target = rig.seatedBalls[i]
      bx = mix(bx, target[0], act.sit); bz = mix(bz, target[2], act.sit); by = mix(by, bl[1], act.sit); yaw *= 1 - act.sit; pitch *= 1 - act.sit
    }
    if (act.ride > 0) {
      // Only the bicycle is in world metres. Keep the sole thickness in body space.
      const c = act.crank + i * Math.PI
      bx = (i ? -1 : 1) * BIKE.crank[0] / scale
      by = (BIKE.crank[1] + .011 + Math.cos(c) * BIKE.arm) / scale + bl[1]
      bz = (BIKE.crank[2] - Math.sin(c) * BIKE.arm) / scale
      // Shorter legs lift the heel further through the bottom of the stroke.
      pitch = .23 + .17 * Math.sin(c - .8) + .21 * (1 - ease((l.upper + l.lower) * scale, .73, .78)) * (.5 - .5 * Math.cos(c))
    }
    feet[g] = bx; feet[g + 1] = by; feet[g + 2] = bz; feet[g + 3] = act.ride ? 0 : yaw - (i ? -1 : 1) * 0.1 * (1 - k); feet[g + 4] = pitch
    turn(Rf, feet[g + 3], -pitch, 0)
    apply(T, Rf, l.c[0] - bl[0], l.c[1] - bl[1], l.c[2] - bl[2])
    ankle[i * 3] = bx + T[0]; ankle[i * 3 + 1] = by + T[1]; ankle[i * 3 + 2] = bz + T[2]
    if (f.load > 0 && (!seated || rising)) {
      // Use the rotated socket, as in the actual leg solve below. Even a few
      // degrees of pelvis twist can pull a grounded heel along the street.
      apply(S, Rp, l.a[0] - rig.pelvis[0], l.a[1] - rig.pelvis[1], l.a[2] - rig.pelvis[2])
      const span = (l.upper + l.lower) * .997, dx = ankle[i * 3] - P[0] - S[0], dz = ankle[i * 3 + 2] - P[2] - S[2]
      // A leg that is about to lift off or land takes hold of the hips little by little.
      const top = ankle[i * 3 + 1] - S[1] + Math.sqrt(Math.max(0.04, span * span - dx * dx - dz * dz)) + (1 - f.load) * 0.12
      // Soft minimum, so the hips glide from one leg to the other.
      const h = clamp(0.5 + (top - high) / 0.05, 0, 1); high = mix(top, high, h) - 0.025 * h * (1 - h)
    }
  }
  // Down almost at once, or a foot would leave the ground; up again without a jolt.
  const since = time - steps.drawn
  if (!rising && steps.drawn >= 0 && since >= 0 && since < 0.3) high = Math.max(Math.min(high, steps.hip + since * 0.45), steps.hip - since * 2.6)
  steps.hip = high; steps.drawn = time
  P[1] = high
  if (act.sit > 0 && !rising) { P[1] = mix(high, act.seat / scale + 0.085, act.sit); P[2] = mix(P[2], 0.02, act.sit) }
  if (act.ride > 0) { P[1] = BIKE.saddle[1] / scale + 0.075; P[2] = BIKE.saddle[2] / scale - 0.02 }
  put(B.pelvis, Rp, P[0], P[1], P[2], rig.pelvis)

  /* ------------------------------------------------------------------- legs */
  for (let i = 0; i < 2; i++) {
    const l = rig.legs[i], bl = rig.balls[i], g = i * 5, b = B.thighR + i * 8, side = i ? -1 : 1
    apply(S, Rp, l.a[0] - rig.pelvis[0], l.a[1] - rig.pelvis[1], l.a[2] - rig.pelvis[2])
    S[0] += P[0]; S[1] += P[1]; S[2] += P[2]
    A[0] = ankle[i * 3]; A[1] = ankle[i * 3 + 1]; A[2] = ankle[i * 3 + 2]
    const yaw = feet[g + 3]
    bend(S, A, l.upper, l.lower, side * (0.07 + act.sit * 0.12) - Math.sin(yaw) * 0.6, 0.1, -1, true)
    frame(F1, K[0] - S[0], K[1] - S[1], K[2] - S[2], N[0], N[1], N[2]); from(R1, F1, l.fa); put(b, R1, S[0], S[1], S[2], l.a)
    frame(F1, A[0] - K[0], A[1] - K[1], A[2] - K[2], N[0], N[1], N[2]); from(R1, F1, l.fb); put(b + 1, R1, K[0], K[1], K[2], l.b)
    // A stretched leg takes a swinging foot along; one on the ground stays (the hips came down for it).
    const fx = feet[g] + A[0] - ankle[i * 3], fy = feet[g + 1] + A[1] - ankle[i * 3 + 1], fz = feet[g + 2] + A[2] - ankle[i * 3 + 2]
    // The foot turns about its ball; the toes stay flat while the heel comes up.
    turn(Rf, yaw, -feet[g + 4], 0); put(b + 2, Rf, fx, fy, fz, bl)
    if (!act.ride) turn(Rf, yaw, -Math.min(feet[g + 4], steps.feet[i].air ? feet[g + 4] * 0.6 : 0), 0)
    put(b + 3, Rf, fx, fy, fz, bl)
    // Cloth goes forward with the thigh in front of it and hangs behind the other way round.
    const h = rig.hem[i], still = Math.max(seated, 1 - go)
    for (let c = 0; c < 3; c++) D[c] = (h.below ? mix(K[c], A[c], h.below) : mix(S[c], K[c], h.along)) - S[c]
    const lean = Math.atan2(-D[2], -D[1])
    for (let q = 0; q < 2; q++) {
      const with0 = q ? lean < 0 : lean > 0, turnBy = lean * mix(with0 ? 0.92 : 0.3, 1, still), l0 = Math.sqrt(D[1]*D[1] + D[2]*D[2])
      frame(F1, D[0], -Math.cos(turnBy) * l0, -Math.sin(turnBy) * l0, 1, 0, 0); from(R1, F1, h.f); put(q ? B.backR + i : b + 4, R1, S[0], S[1], S[2], l.a)
    }
  }

  /* ----------------------------------------------------------- chest, head */
  const breath = time * (1.5 + .15 * Math.sin(act.seed)) + act.seed * 3
  const breathe = (Math.sin(breath) + .18 * Math.sin(2 * breath)) * .006
  const weight = go * (1 - seated)
  turn(E1, -(act.turn ?? 0) - (0.13 + 0.06 * k) * Math.cos(a - .11) * weight, -act.stoop - 0.05 * k * go + breathe - act.sit * 0.04 - act.ride * 0.1 - act.phone * 0.05, drop * 1.25 * (1 - seated))
  times(Rc, Rp, E1)
  apply(C, Rp, rig.spine[0] - rig.pelvis[0], rig.spine[1] - rig.pelvis[1], rig.spine[2] - rig.pelvis[2])
  C[0] += P[0]; C[1] += P[1]; C[2] += P[2]
  put(B.chest, Rc, C[0], C[1], C[2], rig.spine)
  apply(T, Rc, rig.head[0] - rig.spine[0], rig.head[1] - rig.spine[1], rig.head[2] - rig.spine[2])
  // Eyes stay on the horizon: the neck takes out most of what the trunk does.
  turn(Rh, -act.look * .9 + .011 * weight * Math.cos(a - .3),
    -act.nod - act.stoop * .25 + Math.sin(time * .7 + act.seed * 5) * .015 - .012 * weight * Math.sin(2 * a - .2),
    (act.tilt ?? 0) + Math.sin(time * .31 + act.seed) * .02 + .014 * weight * Math.sin(a - .45))
  put(B.head, Rh, C[0] + T[0], C[1] + T[1], C[2] + T[2], rig.head)
  if (rig.hairTie) {
    // Swing about the moving tie. Gravity cancels most head roll, and a
    // delayed stride harmonic lifts the ends after each impact. No frame
    // history: the same phase and pose give the same hair after a cut.
    const tie = rig.hairTie
    apply(D, Rh, tie[0] - rig.head[0], tie[1] - rig.head[1], tie[2] - rig.head[2])
    const lift = go * (.055 + .04*k) * (1 + Math.cos(2*a - .84))
    const swing = go * (.084 + .058*k) * Math.sin(a - .7) + .014*Math.sin(time*1.6 + act.seed)
    turn(R1, -act.look*.42, -.055 - .12*act.nod - lift, swing + .18*(act.tilt ?? 0))
    put(B.ponytail, R1, C[0]+T[0]+D[0], C[1]+T[1]+D[1], C[2]+T[2]+D[2], tie)
  }

  /* ------------------------------------------------------------------- arms */
  for (let i = 0; i < 2; i++) {
    const l = rig.arms[i], side = i ? -1 : 1, b = B.upperR + i * 8
    apply(S, Rc, l.a[0] - rig.spine[0], l.a[1] - rig.spine[1], l.a[2] - rig.spine[2])
    S[0] += C[0]; S[1] += C[1]; S[2] += C[2]
    S[1] += .034 * clamp(act.shrug ?? 0, 0, 1)
    // Hanging, swinging against the leg on the same side.
    // Upper arm leads the forearm. Small asymmetries belong to a person,
    // never to a frame, and the outside hand clears the advancing thigh.
    const swing = a + .13 + side * .045 * Math.sin(act.seed)
    const fwd = -side * Math.cos(swing) * go * act.swing * (1 + side * .065 * Math.cos(act.seed))
    const sw = fwd * (.285 + .155 * k) * Math.min(1.2, .3 + q * .6) - .045 - .175 * k
    const el = .215 + .185 * Math.max(0, .3 - side * Math.cos(swing - .33)) * go * (1 - k) + k * (1.395 + .2 * fwd)
    const ab = rig.spread + .02 * idle + .04 * Math.max(0, -fwd)
    const u = l.upper, w = l.lower
    W[0] = S[0] + side * Math.sin(ab) * (u + w * (1 - 0.5 * k)); W[1] = S[1] - Math.cos(ab) * (Math.cos(sw) * u + Math.cos(sw + el) * w); W[2] = S[2] - Math.sin(sw) * u - Math.sin(sw + el) * w
    px = side * 0.25; py = -0.1; pz = 1; tw = -.25 + .12 * Math.sin(swing - .34) * side * go // backs of the hands turned half to the front
    const busy = i ? Math.max(act.carry, act.strap) : Math.max(act.cup, act.phone) // this hand is taken
    if (act.pockets > 0 && busy < 0.5) aim(act.pockets, P[0] + side * (Math.abs(rig.legs[i].a[0]) + 0.075), P[1] + 0.085, P[2] - 0.035, side * 0.7, 0, 1, 0.2)
    let hand = handCode('hang', 'half', 0.25 + 0.5 * Math.abs(Math.sin(act.seed * 3 + i)) + 0.25 * k)
    let lap = 0, slope = 0
    if (act.sit && !act.ride && busy < 1 && act.pockets < 1) {
      // The front of a skirt rotates up with the hem; trousers follow the thigh.
      // Sample the measured cloth depth halfway to the knee, in bind space.
      const leg = rig.legs[i], skirt = rig.body.skirt
      const rows = skirt ? rig.body.torso : rig.body.legs[i]
      let r = 0
      while (r + 1 < rows.length && rows[r][0] > leg.a[1] - leg.upper * .5) r++
      const depth = leg.a[2] - rows[r][3]
      const m = base + (B.thighR + i * 8 + (skirt ? 4 : 0)) * 12
      const along = leg.upper * (.5 + side * .025)
      const height = depth + .72 * rig.body.hands[i][6]
      const incline = -out[m + 5]
      slope = incline + (skirt ? .045 : .095)
      lap = ease(act.sit, 0, 1) * (1 - Math.max(busy, act.pockets))
      // Release outwards before dropping alongside the hips.
      const arc = 4 * lap * (1 - lap)
      aim(lap, P[0] + leg.a[0] + side * .065, P[1] + incline * along - out[m + 6] * height,
        P[2] - out[m + 9] * along - out[m + 10] * height, side * .55, -.25, 1, -1.15)
      W[0] += side * .09 * arc; W[1] += .055 * arc
      // Two shapes per hand: pass through hang continuously on the way to flat.
      hand = lap < .35 ? handCode('hang', 'half', hand % 1 * (1 - ease(lap, 0, .35)))
        : handCode('hang', 'flat', .96 * ease(lap, .35, .95))
    }
    if (act.carry > 0 && i) { aim(act.carry * 0.8, S[0] + side * Math.sin(ab) * (u + w), S[1] - Math.cos(ab) * (u + w) * 0.995, S[2] - 0.02 - Math.sin(sw * 0.35) * 0.4, side * 0.3, -0.1, 1, 0); hand = handCode('half', 'grip', act.carry) }
    if (act.strap > 0 && i) { reach(rig, act.strap, side * 0.085, l.a[1] - 0.12, -0.13, side * 0.9, -1, 0.1, 1.3); hand = handCode('half', 'grip', act.strap) }
    if (act.cup > 0 && !i) { reach(rig, act.cup, 0.2, l.a[1] - 0.33 + breathe, -0.27, 0.7, -1, 0.4, 0.25); hand = handCode('hang', 'cup', act.cup) }
    if (act.pockets > 0.5 && busy < 0.5) hand = handCode('half', 'grip', 0.3)
    const reading = i || act.ride ? 0 : act.phone
    if (reading) reach(rig, reading, .104, l.a[1] - .12 + breathe, -.29, .95, -1, -.32, 1.1)
    if (act.talk > 0 && busy < 0.5) {
      const g = act.talk * ease(Math.sin(time * 0.9 + act.seed * 7 + i * 2.1), 0.1, 0.7)
      reach(rig, g, side * (0.2 + 0.05 * Math.sin(time * 3.1 + i)), l.a[1] - 0.3 + 0.05 * Math.sin(time * 4.3 + act.seed), -0.27, side * 0.6, -1, 0.3, 0.9)
      lap *= 1 - g
      if (g > 0.02) hand = handCode('hang', 'open', g)
    }
    if (reading) hand = handCode('hang', 'phone', ease(reading, 0, .15))
    if (act.ride > 0) {
      // Fingers wrap down over the swept bar. Solve for the wrist by backing
      // out the centre of the curled fingers in the modelled hand's frame.
      const h = rig.grips[i]
      frame(E1, side * .38, -1, -.12, 1, side * .38, -side * .08)
      from(R1, E1, rig.handBind[i])
      apply(T, R1, h[3] - l.c[0] - .034 * h[1] - .075 * h[2], h[7] - l.c[1] - .034 * h[5] - .075 * h[6], h[11] - l.c[2])
      aim(1, side * BIKE.grip[0] / scale - T[0], BIKE.grip[1] / scale - T[1], BIKE.grip[2] / scale - T[2], side * .65, -.65, .6, .1)
      hand = handCode('grip')
    }
    const offer = busy || act.pockets || act.ride ? 0 : clamp((i ? act.offerLeft : act.offer) ?? 0, 0, 1)
    if (offer) {
      // Open the arm to the listener. The elbow stays low; the wrist rolls
      // towards palm up after it passes the waist.
      reach(rig, offer, side * (Math.abs(l.a[0]) + .09), l.a[1] - .18, -.39, side * .32, -1, .14, 1.5)
      W[2] -= .26 * offer * (1 - offer)
      hand = offer < .24 ? Math.floor(hand) + (hand % 1) * (1 - ease(offer, 0, .24))
        : handCode('hang', 'open', .8 * ease(offer, .24, 1))
    }
    const wave = i || busy > 0 || act.pockets > 0 || act.ride > 0 ? 0 : ease(act.wave ?? 0, 0, 1)
    const sweep = wave ? Math.sin(act.wavePhase ?? 0) : 0
    if (wave) {
      // Lift in an arc in front of the chest, with the elbow out and below the wrist.
      aim(wave, S[0] + u * (.83 + .06 * sweep), S[1] + w * .48, S[2] - u * .72, .6, -1, .2, -.55)
      W[2] -= w * .65 * 4 * wave * (1 - wave)
      // The hand palette blends two shapes at a time. Relax to hang before opening.
      hand = wave < .3 ? Math.floor(hand) + (hand % 1) * (1 - ease(wave, 0, .3))
        : handCode('hang', 'open', ease(wave, .3, .85))
    }
    grasp[i] = hand
    bend(S, W, u, w, px, py, pz, false)
    hold.set(N)
    frame(F1, K[0] - S[0], K[1] - S[1], K[2] - S[2], N[0], N[1], N[2]); from(R1, F1, l.fa); put(b, R1, S[0], S[1], S[2], l.a)
    twist(tw * 0.5 * side, W[0] - K[0], W[1] - K[1], W[2] - K[2])
    frame(F1, W[0] - K[0], W[1] - K[1], W[2] - K[2], T[0], T[1], T[2]); from(R1, F1, l.fb); put(b + 1, R1, K[0], K[1], K[2], l.b)
    N.set(hold); twist(tw * side, W[0] - K[0], W[1] - K[1], W[2] - K[2])
    frame(F1, W[0] - K[0], W[1] - K[1], W[2] - K[2], T[0], T[1], T[2])
    if (wave) {
      // Roll about the wrist, palm facing forward. Rebuild orthogonal axes as the forearm rises.
      const g = ease(wave, .45, 1), angle = .32 * sweep
      frame(F1, mix(F1[1], Math.sin(angle), g), mix(F1[4], Math.cos(angle), g), F1[7] * (1 - g),
        F1[0] * (1 - g), F1[3] * (1 - g), mix(F1[6], 1, g))
    }
    from(R1, F1, l.fb)
    if (lap) {
      // In handBind the second axis follows the fingers, the first is the
      // back of the right hand (mirrored on the left). Allow for finger curl.
      const g = lap * (1 - wave) * (1 - offer)
      times(E1, R1, rig.handBind[i])
      frame(F1, mix(E1[1], -side * .26, g), mix(E1[4], slope + .065, g), mix(E1[7], -1, g),
        E1[0] * (1 - g), mix(E1[3], side, g), E1[6] * (1 - g))
      from(R1, F1, rig.handBind[i])
    }
    if (act.ride) from(R1, E1, rig.handBind[i])
    if (reading) {
      // The long edge is across the fingers. Roll the palm toward the eyes
      // while keeping the thumb uppermost and the fingers across the chest.
      const g = ease(reading, .22, .9)
      times(E1, R1, rig.handBind[i])
      frame(F1, mix(E1[1], -.96, g), mix(E1[4], .18, g), mix(E1[7], -.27, g),
        mix(E1[0], .16, g), mix(E1[3], -.42, g), mix(E1[6], -.9, g))
      from(R1, F1, rig.handBind[i])
    }
    put(b + 2, R1, W[0], W[1], W[2], l.c)
    fit(B.gripR + i, R1, W, l.c, rig.grips[i])
    if (!i) {
      // Crowd gestures decay exponentially, so close the final few percent smoothly.
      const m = rig.phone, size = act.holdingProp ? 0 : ease(reading, .005, .08)
      apply(T, R1, m[0] - l.c[0], m[1] - l.c[1], m[2] - l.c[2])
      for (let c = 0; c < 9; c++) R1[c] *= size
      put(B.phone, R1, W[0] + T[0], W[1] + T[1], W[2] + T[2], m)
    }
  }
}
/** What the hands of the person just posed look like, right and left; see handCode. */
export const grasp = new Float64Array(2)
const feet = new Float64Array(10), ankle = new Float64Array(6)
