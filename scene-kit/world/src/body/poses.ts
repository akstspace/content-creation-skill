import type { Curl, HandPose } from './hand'

const curl = (a: number, b: number, c: number, spread = 0): Curl => ({ bend: [a, b, c], spread })
/** Closed as if holding a crisp without breaking it. */
export const LOOSE: HandPose = { thumb: { over: 0.1, down: 0.02, roll: 0.6, bend: [0.5, 0.14] }, fingers: [curl(0.92, 1.4, 0.62, 0.07), curl(1.02, 1.45, 0.66, 0.02), curl(1.1, 1.45, 0.7, -0.06), curl(1.14, 1.4, 0.7, -0.16)] }
/** Hanging open by the side. */
export const HANG: HandPose = { thumb: { over: 0.08, down: 0.16, roll: 0.45, bend: [0.28, 0.24] }, fingers: [curl(0.5, 0.72, 0.36, 0.03), curl(0.6, 0.84, 0.42, 0.0), curl(0.68, 0.92, 0.46, -0.05), curl(0.72, 0.9, 0.46, -0.12)] }

/** Palm on the brake hood, two fingers on the lever; and the same with the lever pulled. */
export const HOOD: HandPose = { thumb: { over: 0.32, down: 0.5, roll: 0.4, bend: [0.2, 0.28] }, fingers: [curl(0.62, 0.7, 0.35, 0.02), curl(0.75, 0.8, 0.4, 0.0), curl(0.95, 0.95, 0.5, -0.06), curl(1.05, 0.95, 0.5, -0.14)] }
export const BRAKE: HandPose = { thumb: { over: 0.33, down: 0.56, roll: 0.4, bend: [0.24, 0.36] }, fingers: [curl(0.7, 1.05, 0.55, 0.02), curl(0.82, 1.12, 0.58, 0.0), curl(0.98, 1.0, 0.55, -0.06), curl(1.08, 1.0, 0.55, -0.14)] }

export function blend(a: HandPose, b: HandPose, k: number, stir = 0): HandPose {
  const m = (x: number, y: number) => x + (y - x) * k, t = a.thumb, u = b.thumb
  return {
    thumb: { over: m(t.over, u.over), down: m(t.down, u.down), roll: m(t.roll, u.roll), bend: [m(t.bend[0], u.bend[0]), m(t.bend[1], u.bend[1]) + stir * 0.3] },
    fingers: a.fingers.map((f, i) => ({ bend: f.bend.map((v, j) => m(v, b.fingers[i].bend[j]) + stir * (0.4 + i * 0.25)), spread: m(f.spread ?? 0, b.fingers[i].spread ?? 0) })) as HandPose['fingers'],
  }
}
