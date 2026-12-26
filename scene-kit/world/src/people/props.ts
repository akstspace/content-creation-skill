import * as THREE from 'three'
import { LAMP_GLSL, env } from '../world/materials'
import { at, BONES, type Bone, type Body } from './shape'

/**
 * Things people wear and carry on top of their clothes. All of them share one material and one draw call, whatever the mix.
 * Hats are modelled on a round head (x, z: -1..1 its half width and depth, y: 0 the brow, 1 the crown) and stretched to
 * the head they sit on; the rest is in metres.
 */
export const PROPS = ['cap', 'beanie', 'kufi', 'songkok', 'turban', 'sunhat', 'nonla', 'ghutra', 'agal', 'glasses', 'shades', 'phones', 'pack', 'tote', 'paper', 'brief', 'sling', 'cup', 'studs'] as const
export type Prop = (typeof PROPS)[number]
export const HATS: Prop[] = ['cap', 'beanie', 'kufi', 'songkok', 'turban', 'sunhat', 'nonla', 'ghutra']
const TAU = Math.PI * 2
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const smooth = (v: number, lo: number, hi: number) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t) }
const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
type P3 = [number, number, number]

/** Surface: how much of the instance colour it takes, roughness, pattern (1 knit, 2 check, 3 straw, 4 canvas, 5 paper) */
interface Look { c?: number; tint?: number; rough?: number; pat?: number; /** the last column meets the first */ round?: boolean; /** metres per unit, for patterns */ m?: number }
/** Share of the points kept: 1 near, less from afar */
let fine = 1
class Build {
  p: number[] = []; n: number[] = []; c: number[] = []; k: number[] = []; uv: number[] = []; i: number[] = []
  /** A grid of rows x cols points; normal and winding agree, so both sides are lit rightly. */
  loft(rows: number, cols: number, f: (v: number, u: number) => P3, { c = 0xffffff, tint = 1, rough = 0.9, pat = 0, round = true, m = 1 }: Look = {}) {
    if (fine < 1) { rows = Math.max(2, Math.round((rows - 1) * fine) + 1); cols = Math.max(4, Math.round((cols - 1) * fine) + 1) }
    const from = this.p.length / 3, col = new THREE.Color(c), pts: P3[] = []
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) pts.push(f(r / (rows - 1), q / (cols - 1)))
    const g = (r: number, q: number) => pts[clamp(r, 0, rows - 1) * cols + (round ? (q + cols - 1) % (cols - 1) : clamp(q, 0, cols - 1))]
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const o = pts[r * cols + q]; let x = 0, y = 0, z = 0
      for (const e of [r, r ? r - 1 : 1]) {
        const a = g(e, q - 1), b = g(e, q + 1), d = g(r - 1, q), h = g(r + 1, q), ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = h[0] - d[0], by = h[1] - d[1], bz = h[2] - d[2]
        x = ay * bz - az * by; y = az * bx - ax * bz; z = ax * by - ay * bx
        if (x * x + y * y + z * z > 1e-16) break
      }
      const l = Math.hypot(x, y, z) || 1
      this.p.push(...o); this.n.push(x / l, y / l, z / l); this.c.push(col.r, col.g, col.b); this.k.push(tint, rough, pat); this.uv.push((q / (cols - 1)) * m, (r / (rows - 1)) * m)
    }
    for (let r = 0; r < rows - 1; r++) for (let q = 0; q < cols - 1; q++) { const a = from + r * cols + q, b = a + cols; this.i.push(a, a + 1, b, a + 1, b + 1, b) }
    return this
  }
  /** Tube through points */
  tube(path: P3[], r: number, look: Look = {}, sides = 5) {
    const n = path.length
    return this.loft(n, sides + 1, (v, u) => {
      const i = Math.round(v * (n - 1)), a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], o = path[i], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new THREE.Vector3(0, 1, 0)
      if (Math.abs(d.y) > 0.8) s.set(1, 0, 0)
      s.addScaledVector(d, -s.dot(d)).normalize(); const t = d.cross(s), q = u * TAU, k = Math.cos(q) * r, h = Math.sin(q) * r
      return [o[0] + s.x * k + t.x * h, o[1] + s.y * k + t.y * h, o[2] + s.z * k + t.z * h]
    }, look)
  }
  /** Box with rounded corners, standing: e towards 0 is sharper; `shape` changes width and depth on the way down */
  box(w: number, h: number, d: number, e: number, look: Look = {}, move: P3 = [0, 0, 0], shape: (v: number) => [number, number] = () => [1, 1]) {
    const V = [0, 0, 0.03, 0.1, 0.35, 0.65, 0.9, 0.97, 1, 1]
    return this.loft(10, 17, (v, u) => { const i = Math.round(v * 9), t = V[i], q = u * TAU, g = i === 0 || i === 9 ? 0 : i === 1 || i === 8 ? 0.9 : 1, [a, b] = shape(t); return [move[0] + pow(Math.sin(q), e) * w * 0.5 * a * g, move[1] + (0.5 - t) * h, move[2] - pow(Math.cos(q), e) * d * 0.5 * b * g] }, look)
  }
  done() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('paint', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('look', new THREE.Float32BufferAttribute(this.k, 3))
    return g.setIndex(this.i)
  }
}
/** Dome over the head: height and radius from the rim up. */
const dome = (low: number, high: number, r: number, flat = 1) => (v: number, u: number): P3 => { const q = u * TAU, a = v * Math.PI * 0.5, k = r * Math.cos(a) ** flat; return [Math.sin(q) * k, low + (high - low) * Math.sin(a), -Math.cos(q) * k] }
const ring = (y: (a: number) => number, r: number, thick: number) => (v: number, u: number): P3 => { const a = v * TAU, q = u * TAU, k = r + Math.cos(q) * thick; return [Math.sin(a) * k, y(a) + Math.sin(q) * thick, -Math.cos(a) * k] }

const MAKE: Record<Prop, () => Build> = {
  cap: () => new Build().loft(9, 25, dome(-0.02, 1.12, 1.06, 0.8), { rough: 0.95, pat: 4, m: 0.5 })
    .loft(5, 15, (v, u) => { const a = (u * 2 - 1) * 1.02, s = Math.sin(a), k = Math.cos(a); return [s * (1.05 + 0.02 * v), 0.06 - 0.16 * v - 0.3 * s * s * (0.3 + 0.7 * v), -k * 1.05 - v * 0.72 * Math.max(0, k) ** 0.45] }, { rough: 0.95, pat: 4, round: false, m: 0.2 })
    .loft(5, 15, (v, u) => { const a = (u * 2 - 1) * 1.02, s = Math.sin(a), k = Math.cos(a); return [s * (1.05 + 0.02 * v), 0.025 - 0.16 * v - 0.3 * s * s * (0.3 + 0.7 * v), -k * 1.05 - v * 0.71 * Math.max(0, k) ** 0.45] }, { c: 0x777777, round: false })
    .loft(4, 9, (v, u) => { const q = u * TAU, r = 0.07 * Math.cos(v * 1.5); return [Math.sin(q) * r, 1.11 + 0.06 * v, -Math.cos(q) * r] }, {}),
  beanie: () => new Build().loft(12, 25, (v, u) => { const q = u * TAU, a = v * Math.PI * 0.5, k = 1.08 * Math.cos(a) ** 0.7; return [Math.sin(q) * k, 0.1 + 1.12 * Math.sin(a), 0.04 * v - Math.cos(q) * k] }, { rough: 1, pat: 1, m: 0.55 })
    .loft(7, 25, (v, u) => { const q = u * TAU, k = [1.05, 1.12, 1.15, 1.15, 1.14, 1.1, 1.06][Math.round(v * 6)]; return [Math.sin(q) * k, -0.06 + [0, 0, 0.06, 0.22, 0.36, 0.41, 0.4][Math.round(v * 6)] + 0.05 * Math.cos(q * 2), -Math.cos(q) * k] }, { rough: 1, pat: 1, m: 0.55 }),
  kufi: () => new Build().loft(8, 25, (v, u) => { const q = u * TAU, k = [1.05, 1.06, 1.05, 1.02, 0.96, 0.8, 0.45, 0][Math.round(v * 7)], y = [0.2, 0.28, 0.55, 0.82, 1, 1.1, 1.14, 1.15][Math.round(v * 7)]; return [Math.sin(q) * k, y - 0.06 * Math.cos(q), -Math.cos(q) * k] }, { rough: 0.95, pat: 1, m: 0.35 }),
  songkok: () => new Build().loft(8, 25, (v, u) => { const q = u * TAU, k = [1.04, 1.05, 1.03, 1.01, 0.99, 0.96, 0.6, 0][Math.round(v * 7)], y = [0.16, 0.19, 0.5, 0.8, 1.08, 1.12, 1.1, 1.09][Math.round(v * 7)]; return [Math.sin(q) * k * 0.98, y + 0.05 * Math.cos(q * 2), -Math.cos(q) * k] }, { rough: 1 }),
  turban: () => new Build().loft(27, 41, (v, u) => {
    // Wraps cross over the forehead and lie on one another like tiles.
    const q = u * TAU, a = Math.cos(q), s = Math.abs(Math.sin(q)), rim = mix(0.3, -0.4, smooth(s, 0.05, 0.75)) - 0.25 * (a < 0 ? -a : 0), y = mix(rim, 1.3, v ** 0.85)
    const k = 1.05 + 0.2 * Math.sin(Math.min(1, v * 1.15) * Math.PI) ** 0.7 * (1 - 0.3 * v), w = (v * 5.2 + (Math.sin(q) > 0 ? 1 : -1) * a * 0.55 * (1 - v)) % 1, lap = 0.085 * w * (1 - v * 0.5), end = v > 0.86 ? Math.sqrt(1 - ((v - 0.86) / 0.14) ** 2) : 1
    return [Math.sin(q) * (k + lap) * end, y, -a * (k + lap) * end * 0.97]
  }, { rough: 0.95, pat: 4, m: 0.6 }),
  sunhat: () => new Build().loft(9, 25, dome(0.18, 1.3, 1.08, 0.55), { rough: 0.85, pat: 3, m: 0.4 })
    .loft(5, 33, (v, u) => { const q = u * TAU, k = 1.06 + v * 0.95; return [Math.sin(q) * k, 0.2 + 0.1 * v * Math.cos(q * 2 + 0.6) - 0.16 * v * v + 0.03 * Math.sin(q * 5) * v, -Math.cos(q) * k] }, { rough: 0.85, pat: 3, m: 0.8 })
    .loft(3, 25, (v, u) => { const q = u * TAU; return [Math.sin(q) * (1.1 - 0.01 * v), 0.21 + 0.2 * v, -Math.cos(q) * (1.1 - 0.01 * v)] }, { c: 0x3a2f28, tint: 0 }),
  nonla: () => new Build().loft(8, 33, (v, u) => { const q = u * TAU, k = 2.35 * (1 - v) + 0.02; return [Math.sin(q) * k, 0.08 + 1.75 * v + 0.05 * Math.sin(v * Math.PI), -Math.cos(q) * k] }, { rough: 0.6, pat: 3, m: 0.7 }),
  ghutra: () => new Build().loft(7, 29, dome(0.16, 1.17, 1.1, 0.75), { rough: 0.95, pat: 2, m: 0.55 })
    .loft(12, 33, (v, u) => {
      // From the band down over the ears; the front edges fall beside the face, the back lies on the shoulders.
      const a = (u * 2 - 1) * 2.35, e = Math.abs(u * 2 - 1), back = Math.cos(a) * 0.5 + 0.5, low = mix(-2.75, -3.5, back), y = mix(0.2, low, v), k = 1.1 + 0.62 * smooth(v, 0.15, 0.85) * mix(1, 0.75, back), fold = 0.055 * v ** 0.6 * Math.sin(a * 6.5 + v * 1.5) + 0.03 * v * Math.sin(a * 13)
      return [Math.sin(a) * (k + fold) * mix(1, 1.05, e), y, Math.cos(a) * (k + fold) * 0.98 + (1 - back) * 0.12 * v]
    }, { rough: 0.95, pat: 2, round: false, m: 1 }),
  agal: () => new Build().loft(29, 7, ring((a) => 0.66 + 0.09 * Math.cos(a), 1.09, 0.05), { c: 0x0c0c0d, tint: 0 }).loft(29, 7, ring((a) => 0.54 + 0.1 * Math.cos(a), 1.12, 0.05), { c: 0x0c0c0d, tint: 0 }),
  glasses: () => frame(false), shades: () => frame(true),
  phones: () => {
    const b = new Build().loft(41, 11, (v, u) => {
      const a = (v * 2 - 1) * 1.5, q = u * TAU, pad = 1 - smooth(Math.abs(a), .52, .87)
      const k = .034 + pad * .035
      return [Math.sin(a) * (1.145 + k * Math.cos(q)), -.25 + Math.cos(a) * (1.52 + k * Math.cos(q)), .02 + Math.sin(q) * (.108 + pad * .038)]
    }, { rough: 0.54 })
    for (const s of [-1, 1]) b.loft(6, 17, (v, u) => { const q = u * TAU, r = [0.34, 0.4, 0.42, 0.4, 0.3, 0][Math.round(v * 5)], x = [0.98, 1.0, 1.1, 1.22, 1.28, 1.29][Math.round(v * 5)]; return [s * x, -0.42 + Math.cos(q) * r * 1.05, 0.05 + Math.sin(q) * r * 0.75] }, { rough: 0.45 })
    return b
  },
  pack: () => {
    const b = new Build().box(0.29, 0.44, 0.17, 0.55, { rough: 0.85, pat: 4 }, [0, 0, 0], (v) => [mix(0.82, 1, smooth(v, 0, 0.3)), mix(0.7, 1.05, smooth(v, 0, 0.6))])
    b.box(0.235, 0.21, 0.055, 0.5, { rough: 0.85, pat: 4 }, [0, -0.09, 0.095])
    // Zips and a handle.
    b.tube(Array.from({ length: 17 }, (_, i): P3 => { const a = (i / 16) * Math.PI; return [Math.cos(a) * 0.132, 0.05 + Math.sin(a) * 0.155, 0.055 - 0.02 * Math.sin(a)] }), 0.004, { c: 0x151516, tint: 0, rough: 0.5 })
    b.tube([[-0.1, 0.012, 0.118], [0, 0.014, 0.125], [0.1, 0.012, 0.118]], 0.003, { c: 0x151516, tint: 0, rough: 0.5 })
    return b.tube([[-0.035, 0.205, -0.04], [-0.03, 0.245, -0.045], [0, 0.255, -0.047], [0.03, 0.245, -0.045], [0.035, 0.205, -0.04]], 0.006, { c: 0x1b1b1d, tint: 0.3 })
  },
  tote: () => bag(0.1, 0.37, 0.36, 0.17, { rough: 0.95, pat: 4 }, 0.006), paper: () => bag(0.12, 0.32, 0.27, 0.12, { rough: 0.8, pat: 5 }, 0.0028, 0.12),
  brief: () => new Build().box(0.075, 0.28, 0.39, 0.3, { rough: 0.55 }, [0, -0.2, 0]).box(0.082, 0.11, 0.385, 0.3, { c: 0xdddddd, rough: 0.5 }, [0, -0.12, 0])
    .tube([[0, -0.07, -0.07], [0, -0.012, -0.055], [0, -0.004, 0], [0, -0.012, 0.055], [0, -0.07, 0.07]], 0.008, { c: 0xbbbbbb, rough: 0.5 }, 7),
  sling: () => new Build().box(0.075, 0.18, 0.24, 0.45, { rough: 0.6 }).box(0.082, 0.1, 0.236, 0.42, { c: 0xe4e4e4, rough: 0.55 }, [0, 0.035, 0], (v) => [1, mix(1, 0.92, v)]).box(0.09, 0.022, 0.03, 0.4, { c: 0xb08a3c, tint: 0, rough: 0.35 }, [0, -0.012, 0]),
  // Lies across the palm: its axis is x, the lid at the thumb.
  cup: () => {
    const wall = (R: number[], X: number[], look: Look) => (b: Build) => b.loft(R.length, 17, (v, u) => { const i = Math.round(v * (R.length - 1)), q = u * TAU; return [X[i], Math.cos(q) * R[i], Math.sin(q) * R[i]] }, look)
    const b = new Build(); wall([0, 0.028, 0.0285, 0.039], [0.05, 0.05, 0.047, -0.055], { c: 0xf4f1ea, tint: 0, rough: 0.6 })(b); wall([0.0325, 0.0325, 0.0375, 0.0375], [0.022, 0.0215, -0.028, -0.0285], { rough: 0.95, pat: 5 })(b); wall([0.0405, 0.041, 0.0385, 0.0365, 0.034, 0], [-0.052, -0.058, -0.06, -0.069, -0.07, -0.068], { c: 0xf2f2f0, tint: 0, rough: 0.35 })(b)
    return b
  },
  studs: () => { const b = new Build(); for (const s of [-1, 1]) b.loft(5, 9, (v, u) => { const a = v * Math.PI, q = u * TAU, r = 0.0034 * Math.sin(a); return [s + Math.cos(a) * 0.0034, Math.sin(q) * r, Math.cos(q) * r] }, { rough: 0.22 }); return b },
}
function frame(dark: boolean) {
  const b = new Build(), look: Look = { rough: 0.35 }, W = dark ? 0.027 : 0.0245, H = dark ? 0.0215 : 0.0185, e = 0.72
  for (const s of [-1, 1]) {
    const edge = (q: number, k = 1): P3 => { const x = pow(Math.sin(q), e) * W * k, y = pow(Math.cos(q), e) * H * k * (1 - 0.12 * Math.sin(q) * s * -1); return [s * 0.0325 + x, y - 0.002, 0.13 * (s * 0.0325 + x) ** 2 * 18] }
    b.loft(fine === 1 ? 49 : 25, 8, (v, u) => { const o = edge(v * TAU), q = u * TAU, r = 1 + (Math.cos(q) * 0.0011) / W; return [s * 0.0325 + (o[0] - s * 0.0325) * r, o[1] * r, o[2] + Math.sin(q) * 0.0012] }, look)
    if (dark) b.loft(5, 17, (v, u) => { const o = edge(u * TAU, v); return [o[0], o[1], o[2] - 0.0006] }, { c: 0x0a0b0d, tint: 0, rough: 0.06 })
    // Fasten at the rim, clear the widest point of the temple, then hook
    // behind the ear. The fit matrix takes its length from the ear landmark.
    const hinge = edge(s * 1.21)
    b.tube([hinge, [s*.064,.007,.011], [s*.069,.007,.018], [s*.075,.006,.04], [s*.078,.005,.075], [s*.078,.004,.105], [s*.077,.003,.121], [s*.076,-.004,.13], [s*.075,-.021,.142]], .00155, look, 8)
    if (fine === 1) {
      b.box(.004, .0045, .006, .6, { tint: 0, c: 0x806f54, rough: .28 }, [s*.066,.007,.014])
      b.tube([[s*.009, .001, .001], [s*.009,-.003,.005], [s*.008,-.006,.007]], .001, { tint: 0, c: 0xb9a788, rough: .26 })
      b.box(.0016, .006, .004, .9, { tint: 0, c: 0x684d40, rough: .52 }, [s*.008,-.006,.007])
    }
  }
  return b.tube([[-0.0095, 0.003, 0.001], [-0.004, 0.006, -0.0015], [0.004, 0.006, -0.0015], [0.0095, 0.003, 0.001]], 0.0012, look, 5)
}
/** Open bag hanging from two loops held in the hand, which is the origin. */
function bag(d: number, h: number, w: number, drop: number, look: Look, cord: number, stiff = 0.35) {
  const b = new Build(), y0 = -drop
  const wall = (g: number) => (v: number, u: number): P3 => { const q = u * TAU, slack = stiff > 0.2 ? 0.02 * Math.sin(v * 5 + u * 19) * (1 - v) : 0, k = g * mix(stiff > 0.2 ? 0.55 : 0.92, 1, smooth(v, 0, 0.6)); return [pow(Math.sin(q), stiff + 0.1) * d * 0.5 * k + slack * 0.3, y0 - v * h, -pow(Math.cos(q), stiff) * w * 0.5 * g + slack * 0.2] }
  b.loft(8, 21, wall(1), look).loft(3, 21, (v, u) => { const o = wall(1)(1, u); return [o[0] * (1 - v), o[1], o[2] * (1 - v)] }, look).loft(3, 21, (v, u) => { const o = wall(0.97)(v * 0.5, u); return o }, { ...look, c: 0x555555 })
  for (const s of [-1, 1]) b.tube([[s * d * 0.27, y0 - 0.03, -w * 0.2], [s * d * 0.2, y0 * 0.45, -w * 0.15], [s * 0.008, -0.006, -w * 0.06], [s * 0.008, -0.004, w * 0.06], [s * d * 0.2, y0 * 0.45, w * 0.15], [s * d * 0.27, y0 - 0.03, w * 0.2]], cord, { ...look, c: 0xc8c0b4 }, 4)
  return b
}

/** Where a thing sits on a measured body: its bone, a 3x4 matrix row by row, and whether it keeps upright whatever the bone does. */
export interface Fit { kind: number; bone: number; m: Float64Array; hang: boolean }
export function fit(kind: Prop, b: Body): Fit {
  const id = PROPS.indexOf(kind), of = (n: Bone) => BONES.indexOf(n), [ex, top, brow, eye] = b.face, H = b.head, T = b.torso, J = b.joints
  const place = (bone: Bone, sx: number, sy: number, sz: number, x: number, y: number, z: number, hang = false): Fit => ({ kind: id, bone: of(bone), m: Float64Array.of(sx, 0, 0, x, 0, sy, 0, y, 0, 0, sz, z), hang })
  if (kind === 'phones') {
    // Fit the cups at ear height and compress the padding at the crown.
    const cy = b.ear?.[0] ?? eye - .022, sy = (top - cy + .003) / (1.27 + .42)
    const sx = clamp((b.ear?.[4] ?? at(H, eye, 1) + .008) - .005, .068, .093)
    return place('head', sx, sy, .105, 0, cy + .42 * sy, (b.ear?.[1] ?? 0) - .005)
  }
  if (HATS.includes(kind) || kind === 'agal') {
    const y = brow + 0.022, z0 = at(H, y, 2), z1 = at(H, y, 5)
    return place('head', at(H, y, 1) + 0.002, top - y, (z1 - z0) / 2 + 0.003, 0, y, (z0 + z1) / 2)
  }
  switch (kind) {
    case 'glasses': case 'shades': {
      const z = at(H, eye - .004, 3) - .007
      const sx = clamp(Math.max(ex / .0325, ((b.ear?.[4] ?? .085) - .007) / .078), .94, 1.11)
      const length = clamp((b.ear?.[1] ?? z + .119) - z, .093, .153)
      return place('head', sx, ex / .0325, length / .119, 0, eye + .001, z)
    }
    case 'studs': { const e = b.ear ?? [eye - 0.01, 0, 0.03, 0.02, 0.09], y = e[0] - e[2] * 0.84; return place('head', at(H, y, 1) + 0.009, 1, 1, 0, y, e[1] - 0.008) }
    case 'pack': { const y = J.pit[1] - 0.035; return place('chest', 0.95, 0.95, 0.95, 0, y, Math.max(at(T, y, 4), at(T, y + 0.15, 4)) + 0.082) }
    case 'sling': { const y = J.hipR[1] - 0.02; return place('pelvis', 1, 1, 1, at(T, y, 2) + 0.035, y, 0.03) }
    case 'cup': return place('gripR', 1, 1, 1, 0.004, -0.047, -0.078)
    default: return place('gripL', 1, 1, 1, 0, -0.03, -0.085, true)
  }
}

/** Near versions, then the coarse ones */
let shapes: THREE.BufferGeometry[] | undefined
/** Every thing near, then all of them again with fewer points */
export const geometries = () => (shapes ??= [1, 0.42].flatMap((q) => { fine = q; const l = PROPS.map((k) => MAKE[k]().done()); fine = 1; return l }))
export class Props {
  readonly mesh: THREE.BatchedMesh
  private n = 0; private was = 0; private ids: number[]
  constructor(readonly max: number) {
    const shapes = geometries()
    let v = 0, i = 0
    for (const g of shapes) { v += g.attributes.position.count; i += g.index!.count }
    const m = (this.mesh = new THREE.BatchedMesh(max, v, i, material()))
    this.ids = shapes.map((g) => m.addGeometry(g))
    m.name = 'people-things'; m.renderOrder = 20; m.castShadow = m.receiveShadow = true
    m.frustumCulled = m.perObjectFrustumCulled = m.sortObjects = false
    for (let k = 0; k < max; k++) { m.addInstance(this.ids[0]); m.setColorAt(k, WHITE); m.setVisibleAt(k, false) }
  }
  static triangles(kind: Prop, far = false) { return geometries()[PROPS.indexOf(kind) + (far ? PROPS.length : 0)].index!.count / 3 }
  begin() { this.n = 0 }
  /** bones: table of one person's bones from `o`; place: the person's own matrix, column by column, from `j` */
  add(f: Fit, bones: ArrayLike<number>, o: number, place: ArrayLike<number>, j: number, colour: THREE.Color, far = false) {
    if (this.n >= this.max) return
    const b = o + f.bone * 12, m = f.m, B = (r: number, c: number) => bones[b + r * 4 + c], e = M.elements
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) L[r * 4 + c] = c < 3 && f.hang ? m[r * 4 + c] : B(r, 0) * m[c] + B(r, 1) * m[4 + c] + B(r, 2) * m[8 + c] + (c === 3 ? B(r, 3) : 0)
    for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) e[c * 4 + r] = place[j + r] * L[c] + place[j + 4 + r] * L[4 + c] + place[j + 8 + r] * L[8 + c] + (c === 3 ? place[j + 12 + r] : 0)
    const k = this.n++
    this.mesh.setGeometryIdAt(k, this.ids[f.kind + (far ? PROPS.length : 0)]); this.mesh.setMatrixAt(k, M); this.mesh.setColorAt(k, colour); this.mesh.setVisibleAt(k, true)
  }
  end() { for (let k = this.n; k < this.was; k++) this.mesh.setVisibleAt(k, false); this.was = this.n; this.mesh.visible = this.n > 0 }
  dispose() { (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose() }
}
const M = new THREE.Matrix4(), L = new Float64Array(12), WHITE = new THREE.Color(1, 1, 1)

function material() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide })
  m.name = 'people-things'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 paint, look; varying vec3 vLook, vGround, vOut; varying vec2 vWeave;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor = vec4(paint * mix(vec3(1.), vColor.rgb, look.x), 1.); vLook = look; vWeave = uv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * batchingMatrix * vec4(transformed, 1.)).xyz; vOut = mat3(modelMatrix) * (mat3(batchingMatrix) * normal);')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vLook, vGround, vOut; varying vec2 vWeave;\n${LAMP_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { int k = int(vLook.z + .5); vec2 p = vWeave; float w = max(fwidth(p.x), fwidth(p.y)) + 1e-5;
          if (k == 1) diffuseColor.rgb *= 1. - .35 * (.5 + .5 * sin(p.x * 420.)) * (.6 + .4 * sin(p.y * 300. + abs(sin(p.x * 210.)) * 3.)) * (1. - smoothstep(.002, .01, w)) - .12 * smoothstep(.002, .01, w);
          else if (k == 2) { vec2 q = abs(fract(p * 46.) - .5); float a = smoothstep(.2, .3, q.x) * smoothstep(.2, .3, q.y) + (1. - smoothstep(.1, .16, q.x)) * (1. - smoothstep(.1, .16, q.y)); vec3 white = vec3(.86, .85, .82); diffuseColor.rgb = mix(mix(white, diffuseColor.rgb, a), mix(white, diffuseColor.rgb, .42), smoothstep(.004, .016, w)); }
          else if (k == 3) { vec2 q = p * 90.; float a = mod(floor(q.x) + floor(q.y), 2.); diffuseColor.rgb *= mix(.8 + .28 * mix(sin(fract(q.x) * 3.14), sin(fract(q.y) * 3.14), a), .97, smoothstep(.003, .012, w)); }
          else if (k == 4) diffuseColor.rgb *= 1. - .12 * (.5 + .5 * sin(p.x * 900.) * sin(p.y * 900.)) * (1. - smoothstep(.0008, .004, w));
          else if (k == 5) diffuseColor.rgb *= .96 + .06 * sin(p.x * 160.); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLook.y;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGround, normalize(vOut) * faceDirection) * BRDF_Lambert(material.diffuseColor);')
      .replace('#include <aomap_fragment>', 'if (vLook.y > .7) reflectedLight.indirectSpecular *= .4;')
  }
  m.customProgramCacheKey = () => 'people-things'
  return m
}
