import * as THREE from 'three'
import type { Leg, Rig } from './birds'
import { B, BONES, WIDE } from './skin'

/** What an animal is doing with its body right now. Angles in radians, lengths in metres. */
export interface Act {
  /** Position of the feet (or of the water line) and heading, clockwise from north */ x: number; y: number; z: number; heading: number
  /** 0..1 how much it walks, and where in its stride it is, in turns */ walk: number; stride: number
  /** Length of one full stride */ step: number
  /** Neck and head: down is towards the ground, side to the right */ neck: number; head: number; side: number; roll: number
  /** Whole body: nose up, leaning, and lower than standing */ pitch: number; bank: number; sink: number
  /** 0 wings closed, 1 open; angle of the arm and of the hand, up */ open: number; flap: number; hand: number
  /** Tail: up and sideways */ tail: number; wag: number
  /** 0..1 legs drawn up against the body, or folded under a lying animal */ tuck: number
  /** Size and how much of it shows, 0..1 */ size: number; fade: number
  /** Sitting on the hind legs, 0..1 */ sit: number
}
export const newAct = (): Act => ({ x: 0, y: 0, z: 0, heading: 0, walk: 0, stride: 0, step: 0.2, neck: 0, head: 0, side: 0, roll: 0, pitch: 0, bank: 0, sink: 0, open: 0, flap: 0, hand: 0, tail: 0, wag: 0, tuck: 0, size: 1, fade: 1, sit: 0 })

const M = Array.from({ length: BONES }, () => new THREE.Matrix4()), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), L = new THREE.Matrix4(), root = new THREE.Matrix4(), s3 = new THREE.Vector3()
const ORIGIN: [number, number, number] = [0, 0, 0]

/** Bone turned about its own pivot, carried along by its parent. */
function turn(rig: Rig, bone: number, parent: THREE.Matrix4, rx = 0, ry = 0, rz = 0, size = 1, mirror = false) {
  const a = rig.at[bone] ?? ORIGIN, x = mirror ? -a[0] : a[0]
  if (!rx && !ry && !rz && size === 1) { M[bone].copy(parent); return M[bone] }
  q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); L.compose(p.set(x, a[1], a[2]), q, s3.copy(one).multiplyScalar(size))
  // T(pivot) R S T(-pivot)
  const m = L.elements
  m[12] -= m[0] * x + m[4] * a[1] + m[8] * a[2]; m[13] -= m[1] * x + m[5] * a[1] + m[9] * a[2]; m[14] -= m[2] * x + m[6] * a[1] + m[10] * a[2]
  return M[bone].multiplyMatrices(parent, L)
}

/** Part of a leg: turned by `a` in side view so that it starts at a place given as height and place along the body. */
function part(out: THREE.Matrix4, parent: THREE.Matrix4, from: [number, number], to: [number, number], a: number, dx = 0) {
  const c = Math.cos(a), s = Math.sin(a)
  L.set(1, 0, 0, dx, 0, c, -s, to[0] - (c * from[0] - s * from[1]), 0, s, c, to[1] - (s * from[0] + c * from[1]), 0, 0, 0, 1)
  out.multiplyMatrices(parent, L)
}
const ang = (a: [number, number], b: [number, number]) => Math.atan2(b[1] - a[1], b[0] - a[0])
const C: [number, number] = [0, 0], A: [number, number] = [0, 0], J: [number, number] = [0, 0], D: [number, number] = [0, 0]

/** Reach for a spot with the sole of the foot: the two upper joints follow from the lengths of the bones. */
function reach(leg: Leg, bone: number, parent: THREE.Matrix4, hipY: number, hipZ: number, soleY: number, soleZ: number, tilt: number) {
  const [a, b, c, d] = leg.at, lu = Math.hypot(b[0] - a[0], b[1] - a[1]), ll = Math.hypot(c[0] - b[0], c[1] - b[1])
  A[0] = a[0] + hipY; A[1] = a[1] + hipZ
  const ct = Math.cos(tilt), st = Math.sin(tilt), hy = c[0] - d[0], hz = c[1] - d[1]
  C[0] = soleY + ct * hy - st * hz; C[1] = soleZ + st * hy + ct * hz
  let dy = C[0] - A[0], dz = C[1] - A[1], g = Math.hypot(dy, dz)
  const most = (lu + ll) * 0.9995, least = Math.abs(lu - ll) * 1.02 + 1e-5
  if (g > most) { C[0] = A[0] + (dy / g) * most; C[1] = A[1] + (dz / g) * most; dy = C[0] - A[0]; dz = C[1] - A[1]; g = most }
  if (g < least) { const k = least / (g || 1e-6); C[0] = A[0] + dy * k; C[1] = A[1] + dz * k; dy = C[0] - A[0]; dz = C[1] - A[1]; g = least }
  // The joint stays on the side where it is when the animal stands.
  const side = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) || 1
  const k = Math.min(1, Math.max(-1, (lu * lu + g * g - ll * ll) / (2 * lu * g))), t = Math.atan2(dz, dy) - side * Math.acos(k)
  J[0] = A[0] + Math.cos(t) * lu; J[1] = A[1] + Math.sin(t) * lu
  part(M[bone], parent, a, A, t - ang(a, b)); part(M[bone + 1], parent, b, J, ang(J, C) - ang(b, c)); part(M[bone + 2], parent, c, C, tilt)
}

/** Foot over a stride: on the ground it goes back with the ground, then swings forward. Returns place, height and tilt. */
const F = [0, 0, 0]
function stride(t: number, duty: number, step: number, lift: number, roll: number) {
  t -= Math.floor(t)
  if (t < duty) { const u = t / duty; F[0] = (u - 0.5) * step * duty; F[1] = 0; F[2] = -roll * (0.35 - u) * (u > 0.7 ? 1 + (u - 0.7) * 4 : 1) * 0.6 } else {
    const u = (t - duty) / (1 - duty), k = u * u * (3 - 2 * u)
    F[0] = (0.5 - k) * step * duty; F[1] = Math.sin(Math.PI * Math.min(1, u * 1.05)) * lift; F[2] = roll * Math.sin(Math.PI * u) * 1.1
  }
  return F
}

/** Works out all bones of one animal and writes them into its row of the table. */
export function pose(out: Float32Array, row: number, rig: Rig, a: Act) {
  const S = a.size, wob = a.stride * Math.PI * 2
  q.setFromEuler(e.set(0, -a.heading, 0)); root.compose(p.set(a.x, a.y, a.z), q, s3.setScalar(S))
  if (rig.kind === 'beast') beastPose(rig, a, wob); else birdPose(rig, a, wob)
  const o = row * WIDE * 4
  for (let i = 0; i < BONES; i++) {
    const m = M[i].elements, k = o + i * 12
    out[k] = m[0]; out[k + 1] = m[4]; out[k + 2] = m[8]; out[k + 3] = m[12]
    out[k + 4] = m[1]; out[k + 5] = m[5]; out[k + 6] = m[9]; out[k + 7] = m[13]
    out[k + 8] = m[2]; out[k + 9] = m[6]; out[k + 10] = m[10]; out[k + 11] = m[14]
  }
  out[o + (WIDE - 1) * 4] = a.fade
}

const base = new THREE.Matrix4()
/** Body about a pivot: up or down, turned, and still in the frame of the feet. */
function trunk(parent: THREE.Matrix4, at: [number, number, number], y: number, z: number, rx: number, rz: number, ry = 0) {
  q.setFromEuler(e.set(rx, ry, rz, 'YXZ')); L.compose(p.set(at[0], at[1] + y, at[2] + z), q, one)
  const m = L.elements
  m[12] -= m[0] * at[0] + m[4] * at[1] + m[8] * at[2]; m[13] -= m[1] * at[0] + m[5] * at[1] + m[9] * at[2]; m[14] -= m[2] * at[0] + m[6] * at[1] + m[10] * at[2]
  return base.multiplyMatrices(parent, L)
}

function birdPose(rig: Rig, a: Act, wob: number) {
  const at = rig.at[B.body] ?? ORIGIN, w = a.walk, high = rig.legs[0]?.at[1][0] ?? 0
  const body = trunk(root, at, -a.sink + Math.abs(Math.sin(wob)) * w * rig.high * 0.018, 0, a.pitch, a.bank + Math.sin(wob) * w * 0.05, Math.sin(wob) * w * 0.04)
  M[B.body].copy(body)
  const chest = turn(rig, B.chest, body)
  // Three joints share the bending; the head keeps its own angle to the horizon.
  const long = !!rig.at[B.nape], n1 = turn(rig, B.neck, chest, -a.neck * (long ? 0.45 : 0.75), -a.side * 0.35, 0), n2 = long ? turn(rig, B.nape, n1, -a.neck * 0.35, -a.side * 0.2, 0) : M[B.nape].copy(n1)
  const n3 = rig.at[B.throat] ? turn(rig, B.throat, n2, -a.neck * 0.2, -a.side * 0.15, 0) : M[B.throat].copy(n2)
  turn(rig, B.head, n3, -a.head, -a.side * 0.45, a.roll)
  const t = turn(rig, B.tail, body, a.tail, a.wag, 0); M[B.tail2].copy(t); M[B.tail3].copy(t)
  for (const s of [0, 1]) {
    const k = s ? -1 : 1, o = Math.max(0.001, a.open), shut = Math.max(0.001, 1 - a.open * 1.35)
    turn(rig, B.foldR + s, body, 0, 0, k * a.open * 0.3, shut, !!s)
    const arm = turn(rig, B.armR + s, body, 0, 0, k * a.flap, o, !!s)
    turn(rig, B.handR + s, arm, 0, 0, k * a.hand, 1, !!s)
    const leg = rig.legs[0], b = B.legs + s * 3
    if (!leg) { M[b].copy(body); M[b + 1].copy(body); M[b + 2].copy(body); continue }
    if (a.tuck > 0.5) {
      // In flight they trail under the tail, folded.
      const h = leg.at[0]
      part(M[b], body, h, [h[0] + high * 0.42, h[1] + high * 0.2], 1.2); part(M[b + 1], body, leg.at[1], [h[0] - high * 0.1, h[1] + high * 0.55], 1.35); part(M[b + 2], body, leg.at[2], [h[0] - high * 0.2, h[1] + high * 1.4], 1.3)
      continue
    }
    const f = stride(a.stride + s * 0.5, 0.62, a.step, high * 0.42, 0.9), d = leg.at[3]
    reach(leg, b, root, -a.sink, 0, d[0] + f[1] * w, d[1] + f[0] * w, f[1] > 0 ? f[2] * w * 0.8 : 0)
  }
}

/** Order in which feet are set down at a walk: right hind, right front, left hind, left front. */
const BEAT = [0.25, 0.75, 0, 0.5]
function beastPose(rig: Rig, a: Act, wob: number) {
  const H = rig.legs[2].at[0], w = a.walk, h = rig.high, sit = a.sit, down = a.tuck
  // Sitting: the hindquarters sink and the breast stays up. Lying: everything goes down onto the folded legs.
  const drop = a.sink + down * h * 0.56, lean = a.pitch + sit * 0.62
  const body = trunk(root, [0, H[0], H[1]], -drop - sit * H[0] * 0.62 + Math.sin(wob * 2 + 0.6) * w * h * 0.012, 0, lean, a.bank + Math.sin(wob) * w * 0.025 + down * 0.12, Math.sin(wob) * w * 0.035)
  M[B.body].copy(body)
  const chest = turn(rig, B.chest, body, sit * 0.1, -Math.sin(wob) * w * 0.07 - a.side * 0.12, -Math.sin(wob) * w * 0.02)
  const neck = turn(rig, B.neck, chest, -a.neck - lean * 0.45 + Math.sin(wob * 2) * w * 0.03, -a.side * 0.5, 0); M[B.nape].copy(neck); M[B.throat].copy(neck)
  turn(rig, B.head, neck, -a.head - lean * 0.45 - Math.sin(wob * 2) * w * 0.03, -a.side * 0.5, a.roll)
  const t = turn(rig, B.tail, body, a.tail - lean, a.wag * 0.5, 0), t2 = turn(rig, B.tail2, t, a.tail * 0.5, a.wag * 0.7, 0); turn(rig, B.tail3, t2, 0, a.wag * 0.9, 0)
  for (const b of [B.foldR, B.foldL, B.armR, B.armL, B.handR, B.handL]) M[b].copy(body)
  const inv = L2.copy(root).invert()
  for (let i = 0; i < 4; i++) {
    const leg = rig.legs[i], hind = i > 1, f = stride(a.stride + BEAT[i], 0.64, a.step, h * (hind ? 0.09 : 0.11), hind ? 0.55 : 0.75), d = leg.at[3]
    // Where has the body carried the hip?
    p.set(0, leg.at[0][0], leg.at[0][1]).applyMatrix4(hind ? body : chest).applyMatrix4(inv)
    const hy = p.y - leg.at[0][0], hz = p.z - leg.at[0][1]
    D[0] = d[0] + f[1] * w; D[1] = d[1] + f[0] * w
    let tilt = f[2] * w
    if (sit) { if (hind) { D[1] += -sit * h * 0.42; tilt += -sit * 1.15 } else D[1] += sit * h * 0.2 }
    if (down) { D[1] += down * (hind ? -h * 0.36 : h < 1 ? -h * 0.36 : -h * 0.02 - (i ? 0 : h * 0.12)); tilt += down * (hind ? -1.25 : h < 1 ? 0.25 : 1.45); // cats and dogs stretch their forelegs, cattle fold them
      D[0] += down * h * (hind ? 0.02 : 0.05) }
    reach(leg, B.legs + i * 3, root, hy, hz, D[0], D[1], tilt)
    // Folded legs sink into the flank, or their upper ends would stick out of the skin that no longer bends with them.
    if (down) { IN.makeTranslation(-leg.x * down * (hind && h < 1 ? 0.25 : 0.62), 0, 0); for (const b of [0, 1]) M[B.legs + i * 3 + b].multiply(IN) }
  }
}
const L2 = new THREE.Matrix4(), IN = new THREE.Matrix4()
