// Bare arms and legs. A limb runs along -z from its root joint and bends towards +y (arm) or -y (leg); +x is the outside
// of a right limb. Measured in millimetres from the elbow or knee, negative towards the body, on a 1.78 m adult.
import * as THREE from 'three'
import { Limb, ramp, type Bump } from './sdf'
import { mirror, pack, type Weights } from './mesh'

const B = (t: number, a: number, amp: number, st: number, sa: number): Bump => ({ t, a, amp, st, sa })
export const FORE_LEN = 255, UPPER_LEN = 290, THIGH_LEN = 450, SHANK_LEN = 430

const ARM_ROWS = [
  //  t    +x  -x  +y  -y   cx cy
  [-330, 50, 50, 50, 50, 0, 0], [-270, 49, 49, 50, 50, 0, 0], [-200, 45, 43, 49, 49, 0, 0], [-140, 42, 41, 49, 47, 0, 0], [-80, 38, 38, 43, 43, 0, 0], [-35, 38, 40, 37, 38, 0, 1], [0, 40, 42, 34, 35, 0, 3],
  [35, 43, 42, 37, 35, 0, 2], [70, 42, 41, 39, 36, 0, 1], [110, 37, 36, 37, 35, 0, 0], [155, 29, 28, 33, 32, 0, 0], [200, 22.5, 22, 29.5, 29, 0, 0], [232, 19.6, 19.4, 27, 27.6, 0, 0], [255, 19.2, 19, 28.6, 28.4, 0, 0], [275, 17, 17, 28, 27, 0, 0],
]
const ARM_BUMPS = [
  B(-150, 88, 5, 52, 34), B(-175, -72, 4.5, 60, 30), B(-190, -118, 4, 55, 26), // biceps, two heads of triceps
  B(-150, 10, -2, 60, 14), B(-150, 172, -2, 60, 14), // the grooves between them
  B(4, -90, 6.5, 17, 20), B(-6, 178, 3.5, 15, 16), B(-4, 0, 2.5, 15, 16), B(-22, -90, -3, 14, 22), // tip of the elbow, inner and outer knob
  B(48, 32, 5, 42, 24), B(70, 172, 3.5, 48, 26), B(95, -48, 2.5, 60, 16), B(24, 95, -3, 20, 26), // long outer muscle, flexors, crook of the arm
  B(222, 178, 1.1, 34, 7), B(225, 158, 0.9, 30, 6), B(215, 40, 0.8, 40, 10), // wrist tendons
  B(243, -38, 3.6, 9, 20), B(248, 74, 1.6, 9, 18), // the knob of the ulna and the end of the radius
]
/** Arm of any length: joints and wrist keep their size, only the shafts stretch. */
export const arm = (upper: number, fore: number) => new Limb(ARM_ROWS, ARM_BUMPS, (t) => (t < 0 ? (t * UPPER_LEN) / upper : fore - t < 60 ? FORE_LEN - (fore - t) : (t * (FORE_LEN - 60)) / (fore - 60)))
export const FORE_SKIN = arm(UPPER_LEN, FORE_LEN)

const LEG_ROWS = [
  [-480, 84, 74, 86, 84, 0, 0], [-400, 82, 76, 84, 82, 0, 0], [-300, 76, 75, 81, 74, 0, 0], [-200, 68, 68, 73, 64, 0, 0], [-110, 58, 60, 61, 53, 0, 0], [-50, 51, 54, 52, 46, 0, 0], [0, 50, 51, 50, 43, 0, 0],
  [35, 48, 49, 46, 45, 0, 0], [75, 50, 50, 43, 54, 0, 0], [120, 53, 54, 42, 63, 0, 0], [165, 50, 51, 41, 61, 0, 0], [220, 42, 43, 39, 51, 0, 0], [280, 33, 34, 35, 40, 0, 0], [340, 27, 28, 32, 34, 0, 0], [390, 28, 29, 34, 35, 0, 0], [430, 34, 35, 38, 38, 0, 0], [460, 34, 35, 40, 38, 0, 0],
]
const LEG_BUMPS = [
  B(-6, 90, 8, 22, 24), B(-34, 90, -2.5, 12, 26), B(28, 90, -2, 11, 20), B(48, 90, 4.5, 13, 16), // kneecap, dips above and below, bump of the shin
  B(-64, 136, 8, 34, 24), B(-105, 44, 5.5, 60, 24), B(-190, 90, 3, 90, 22), // the three visible heads of the quadriceps
  B(-15, -92, -5, 34, 18), B(-32, -55, 3, 40, 12), B(-32, -130, 3.5, 40, 12), // hollow of the knee between its two tendons
  B(112, -122, 6.5, 48, 26), B(98, -58, 4.5, 44, 24), B(125, -90, -2.5, 45, 12), // calf: two heads and the line between
  B(150, 104, 2.6, 80, 9), B(130, 66, 3, 70, 16), B(150, 128, -2, 80, 14), // edge of the shin
  B(330, -90, 4, 55, 14), B(415, 0, 6, 12, 18), B(405, 180, 6, 12, 18), B(400, -30, -3, 26, 14), B(400, -150, -3, 26, 14), // Achilles and ankle bones
]
export const leg = (thigh: number, shank: number) => new Limb(LEG_ROWS, LEG_BUMPS, (t) => (t < 0 ? (t * THIGH_LEN) / thigh : (t * SHANK_LEN) / shank))

export interface LoftOptions {
  from: number; to: number; rings: number; around: number
  /** extra thickness in mm at an angle (radians) and place */
  grow?: (a: number, t: number) => number
  weigh: (t: number, a: number) => Weights
  /** other vertex attributes: values at an angle and place */
  extra?: Record<string, (a: number, t: number) => number[]>
  /** ring positions, 0..1 to 0..1, to spend triangles where the shape needs them */
  ease?: (u: number) => number
}
/** Skin of a limb as a tube of rings. Millimetres in, metres out. The seam is on the inside of the limb. */
export function loft(l: Limb, o: LoftOptions) {
  const { rings, around } = o, W = around + 1, n = (rings + 1) * W, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), bone = new Uint16Array(n * 4), wt = new Float32Array(n * 4), idx: number[] = []
  const extra = Object.entries(o.extra ?? {}).map(([k, f]) => ({ k, f, a: new Float32Array(n * f(0, o.from).length) }))
  const at = (a: number, t: number) => { const r = l.radius(a, t) + (o.grow?.(a, t) ?? 0); return [l.cx(t) + Math.cos(a) * r, l.cy(t) + Math.sin(a) * r, -t] }
  for (let j = 0; j <= rings; j++) {
    const u = j / rings, t = o.from + (o.to - o.from) * (o.ease?.(u) ?? u)
    for (let i = 0; i <= around; i++) {
      const a = Math.PI + (i / around) * Math.PI * 2, q = j * W + i, p = at(a, t)
      const [a0, a1, t0, t1] = [at(a - 0.03, t), at(a + 0.03, t), at(a, t - 1.5), at(a, t + 1.5)]
      const [ux, uy, uz] = [t1[0] - t0[0], t1[1] - t0[1], t1[2] - t0[2]], [vx, vy, vz] = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]]
      const c = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], h = Math.hypot(...c)
      pos.set(p.map((v) => v / 1000), q * 3); nor.set(c.map((v) => v / h), q * 3)
      pack(o.weigh(t, a), bone, wt, q * 4)
      for (const e of extra) e.a.set(e.f(a, t), (q * e.a.length) / n)
      if (j < rings && i < around) idx.push(q, q + W, q + W + 1, q, q + W + 1, q + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wt, 4))
  for (const e of extra) g.setAttribute(e.k, new THREE.BufferAttribute(e.a, e.a.length / n))
  return g
}

/** Weights around one hinge at t = 0: above, half-way, below. `r` is how far the bend reaches along the limb. */
export function hingeWeights(t: number, r: number, above: number, half: number, below: number): Weights {
  const u = t / r, h = ramp(1, 0, Math.abs(u))
  return new Map([[t < 0 ? above : below, 1 - h], [half, h]])
}

/** Bones of an arm: upper, half-way at the elbow, then the forearm turning a third more at each step to the wrist. */
export const ARM = { upper: 0, elbow: 1, fore: 2, count: 6 }
export const LEG = { thigh: 0, knee: 1, shank: 2, count: 3 }

export function armGeometry(side: 1 | -1, upper: number, fore: number, from: number, first: number) {
  const l = arm(upper, fore), g = loft(l, {
    from, to: fore - 41, rings: 34, around: 34,
    weigh: (t) => {
      const w = hingeWeights(t, 52, first + ARM.upper, first + ARM.elbow, -1), low = w.get(-1) ?? 0, k = Math.min(3, Math.max(0, (3 * l.map(t)) / FORE_LEN)), i = Math.min(2, Math.floor(k))
      w.delete(-1)
      if (low) { w.set(first + ARM.fore + i, low * (1 - (k - i))); w.set(first + ARM.fore + i + 1, low * (k - i)) }
      return w
    },
    extra: {
      // Where on the unrolled arm, for the veins; they thin out towards the shoulder.
      photo: (a, t) => [a / (Math.PI * 2), (l.map(t) + 160) / 420, 2, 0.45 + 0.55 * ramp(-60, 60, t)],
      // red elbow, a little shade under the sleeve
      look: (a, t) => [0, 0, 0.8 * Math.exp(-((t - 4) ** 2) / 700) * Math.max(0, -Math.sin(a)), ramp(from + 5, from + 55, t) * 0.75 + 0.25],
    },
  })
  return side > 0 ? g : mirror(g)
}
export function legGeometry(side: 1 | -1, thigh: number, shank: number, from: number, to: number, first: number) {
  const g = loft(leg(thigh, shank), {
    from, to, rings: 40, around: 34,
    weigh: (t) => hingeWeights(t, 62, first + LEG.thigh, first + LEG.knee, first + LEG.shank),
    extra: {
      photo: () => [0, 0, 0, 0],
      look: (a, t) => [0, 0, 0.75 * Math.exp(-((t + 4) ** 2) / 1500) * Math.max(0, Math.sin(a)) + 0.25 * Math.exp(-((t - 150) ** 2) / 9000) * Math.max(0, Math.sin(a)), ramp(from + 5, from + 70, t) * 0.75 + 0.25],
    },
  })
  return side > 0 ? g : mirror(g)
}
