import * as THREE from 'three'
import { HAND_BONES, plainHand, pose, type Curl, type HandPose } from '../body/hand'

const curl = (a: number, b: number, c: number, spread = 0): Curl => ({ bend: [a, b, c], spread })
/** What the hands of other people do. Any two can be blended. */
export const HANDS = {
  hang: { thumb: { over: 0.14, down: 0.32, roll: 0.45, bend: [0.26, 0.22] }, fingers: [curl(0.24, 0.38, 0.2, 0.01), curl(0.33, 0.46, 0.24), curl(0.4, 0.54, 0.28, -0.02), curl(0.44, 0.54, 0.28, -0.06)] },
  half: { thumb: { over: 0.2, down: 0.42, roll: 0.5, bend: [0.45, 0.36] }, fingers: [curl(0.6, 0.95, 0.45, 0.02), curl(0.72, 1.05, 0.5), curl(0.8, 1.1, 0.52, -0.03), curl(0.84, 1.08, 0.52, -0.08)] },
  phone: { thumb: { over: 0.05, down: 0.75, roll: 0.55, bend: [0.35, 0.3] }, fingers: [curl(0.3, 0.75, 0.5, 0.02), curl(0.36, 0.85, 0.55), curl(0.4, 0.95, 0.6, -0.04), curl(0.45, 1, 0.6, -0.1)] },
  grip: { thumb: { over: 0.55, down: 0.46, roll: 0.82, bend: [0.6, 0.7] }, fingers: [curl(1.2, 1.45, 0.75, 0.02), curl(1.25, 1.5, 0.8), curl(1.28, 1.52, 0.8, -0.04), curl(1.3, 1.5, 0.8, -0.08)] },
  flat: { thumb: { over: -0.12, down: 0.12, roll: 0.3, bend: [0.12, 0.1] }, fingers: [curl(0.16, 0.24, 0.14, 0.05), curl(0.18, 0.26, 0.15), curl(0.2, 0.3, 0.16, -0.05), curl(0.22, 0.32, 0.18, -0.12)] },
  open: { thumb: { over: -0.12, down: 0.05, roll: 0.3, bend: [0.05, 0.05] }, fingers: [curl(0.12, 0.23, 0.14, -0.08), curl(0.16, 0.26, 0.16), curl(0.22, 0.32, 0.18, 0.045), curl(0.27, 0.38, 0.22, 0.13)] },
  cup: { thumb: { over: 0.12, down: 0.85, roll: 0.5, bend: [0.45, 0.35] }, fingers: [curl(0.6, 0.9, 0.5, 0.03), curl(0.68, 0.95, 0.52), curl(0.74, 1, 0.54, -0.05), curl(0.78, 1, 0.54, -0.11)] },
} as const satisfies Record<string, HandPose>
export type HandName = keyof typeof HANDS
const NAMES = Object.keys(HANDS) as HandName[]
export const POSES = NAMES.length
/** One number for "this much of b, the rest a". */
export const handCode = (a: HandName, z: HandName = a, k = 0) => NAMES.indexOf(a) * 16 + NAMES.indexOf(z) + Math.min(0.996, Math.max(0, k))

export interface HandSet {
  /** Points of all three versions, one after the other */ count: number
  /** RGBA half floats, WIDE wide: per pose a block of places (w: how open) and a block of directions (w: 1 back, -1 palm) */ data: Uint16Array; rows: number
  /** Where the back and the palm lie in the pictures of the hand */ photo: Float32Array
  /** Triangles for the right hand; the left one is a mirror image */ near: Uint32Array; mid: Uint32Array; far: Uint32Array
}
export const HAND_WIDE = 1024
let made: HandSet | undefined, making: Promise<HandSet> | undefined
/** Let the page draw and answer in between. */
export const breathe = () => new Promise<void>((go) => setTimeout(go))
/** The tables, once `prepareHands` is through. */
export const handSet = () => made!
/** The hand of the first-person body with a coarser skin, bent into every pose once and kept as tables for the shader. */
export const prepareHands = () => (making ??= make())
async function make(): Promise<HandSet> {
  const parts = [] as ReturnType<typeof plainHand>[]
  // Sample the little finger (14 mm across) and the short joints more finely up close.
  for (const [a, t, l] of [[4, 4, 5.5], [9, 8, 13], [24, 20, 36]]) { parts.push(plainHand(a, t, l, 24)); await breathe() }
  const count = parts.reduce((n, p) => n + p.position.length / 3, 0)
  const rows = Math.ceil(count / HAND_WIDE), data = new Uint16Array(HAND_WIDE * rows * 2 * POSES * 4), photo = new Float32Array(count * 4), h = THREE.DataUtils.toHalfFloat
  const bones = Array.from({ length: HAND_BONES }, () => new THREE.Matrix4()), v = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Matrix4(), t = new THREE.Vector3()
  for (const [k, name] of NAMES.entries()) {
    await breathe()
    pose(bones, HANDS[name])
    let at = 0
    for (const p of parts) for (let i = 0; i < p.position.length / 3; i++, at++) {
      a.set(0, 0, 0); b.set(0, 0, 0); v.fromArray(p.position, i * 3); n.fromArray(p.normal, i * 3)
      for (let j = 0; j < 4; j++) { const w = p.weight[i * 4 + j]; if (w) { m.copy(bones[p.bone[i * 4 + j]]); a.addScaledVector(t.copy(v).applyMatrix4(m), w); b.addScaledVector(t.copy(n).transformDirection(m), w) } }
      b.normalize()
      // Tuck the open edge inside the forearm, leaving room for wrist flexion.
      if (a.z > 0) {
        const u = Math.min(1, a.z / .024), taper = 1 - .38 * u * u * (3 - 2 * u)
        const slope = -.38 * 6 * u * (1 - u) / .024
        b.z = taper * b.z - slope * (b.x * a.x + b.y * a.y)
        b.normalize()
        a.x *= taper; a.y *= taper
      }
      // The inside of a closed hand sees little sky.
      const shut = Math.min(1, HANDS[name].fingers[1].bend[0] * 0.8), inner = Math.max(0, -p.normal[i * 3 + 1]) * (p.position[i * 3 + 2] < -0.03 ? 1 : 0.3)
      const o = (HAND_WIDE * rows * 2 * k + at) * 4, q = o + HAND_WIDE * rows * 4
      data[o] = h(a.x); data[o + 1] = h(a.y); data[o + 2] = h(a.z); data[o + 3] = h(1 - 0.6 * inner * shut)
      data[q] = h(b.x); data[q + 1] = h(b.y); data[q + 2] = h(b.z); data[q + 3] = h(p.normal[i * 3 + 1])
    }
  }
  let from = 0
  const index = parts.map((p) => { const o = p.index.map((i) => i + from); photo.set(p.photo, from * 4); from += p.position.length / 3; return o })
  return (made = { count, data, rows, photo, near: index[0], mid: index[1], far: index[2] })
}
