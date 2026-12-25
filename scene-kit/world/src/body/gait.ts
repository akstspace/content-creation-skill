/** Pure movement maths, kept free of Three.js so it can be tested. */
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const smooth = (t: number) => t * t * (3 - 2 * t)

/** 0 = walking, 1 = running */
export const runBlend = (v: number) => smooth(clamp((v - 1.7) / 0.7, 0, 1))

/** Steps per second at a given speed (about 115/min strolling, 165 to 190/min running). */
export function stepRate(v: number) {
  if (v < 0.2) return 0
  const walk = 1.05 + 0.6 * Math.min(v, 2.2), run = 2.5 + 0.11 * Math.min(v, 8)
  const k = runBlend(v)
  return walk + (run - walk) * k
}

export interface Foot { /** metres ahead of the hip */ fwd: number; up: number; /** toe-down pitch, radians */ pitch: number; planted: boolean }

/**
 * Foot path over one stride (two steps), phase 0..1 with touchdown at 0.
 * During stance the foot moves back at exactly ground speed, so it never slides.
 */
export function footAt(phase: number, v: number): Foot {
  phase -= Math.floor(phase)
  const f = stepRate(v)
  if (!f) return { fwd: 0, up: 0, pitch: 0, planted: true }
  const k = runBlend(v), stride = (2 * v) / f
  const stance = Math.min(0.62 - 0.24 * k, 0.8 / stride)
  const reach = (stance * stride) / 2, lead = reach * (1 - 0.1 * k), tail = -2 * reach + lead
  if (phase < stance) {
    const u = phase / stance
    return { fwd: lead - u * 2 * reach, up: 0, pitch: u < 0.2 ? -0.22 * (1 - u / 0.2) * (1 - 0.6 * k) : Math.max(0, (u - 0.62) / 0.38) * 0.55, planted: true }
  }
  const u = (phase - stance) / (1 - stance)
  // Hermite swing whose end velocities match the ground, so touchdown and lift-off are seamless.
  const vel = -v * ((1 - stance) * (2 / f))
  const u2 = u * u, u3 = u2 * u
  const fwd = (2 * u3 - 3 * u2 + 1) * tail + (u3 - 2 * u2 + u) * vel + (-2 * u3 + 3 * u2) * lead + (u3 - u2) * vel
  const lift = 0.11 + k * (0.17 + 0.035 * clamp(v - 2.5, 0, 4))
  const up = lift * Math.sin(Math.PI * Math.pow(u, 0.72)) ** 1.35
  const pitch = 0.55 * (1 - smooth(clamp(u / 0.3, 0, 1))) + k * 0.75 * Math.sin(Math.PI * clamp(u / 0.75, 0, 1)) - 0.22 * (1 - 0.6 * k) * smooth(clamp((u - 0.7) / 0.3, 0, 1))
  return { fwd, up, pitch, planted: false }
}

/** Pedalling rate in rpm for a speed: riders shift gear to stay in a comfortable band. */
export const cadenceFor = (v: number) => (v < 0.6 ? 0 : clamp(38 + v * 9, 45, 74 + Math.min(v, 14) * 1.5))
