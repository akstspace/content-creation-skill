// The body as one thing that can be posed: give it joints, it moves skin, clothes, hands and shoes along.
// Everything is worked out for the right side; the left is posed as seen in a mirror.
import * as THREE from 'three'
import { C, rideShirt, rideShorts, runShirt, runShorts, sock, yoke, type P3, type Stance } from './cloth'
import { clothMaterial, shoeMaterial } from './fabric'
import { FORE, HAND, HAND_BONES, WRIST, handGeometry, pose, type HandPose } from './hand'
import { ARM, LEG, armGeometry, legGeometry } from './limbs'
import { dress, matrices, merge, rigged } from './mesh'
import { shoeGeometry, BALL } from './shoes'
import { skinMaterial, skinShadow, sunken } from './skin'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4()
const X = V(), Y = V(), Z = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ONE = V(1, 1, 1), v0 = V(), v1 = V()
/** A limb's own axes: -z runs down it, +y is its front (the way an elbow folds, or a kneecap faces). */
export function frame(o: THREE.Matrix4, at: THREE.Vector3, down: THREE.Vector3, front: THREE.Vector3) {
  Z.copy(down).normalize().negate()
  X.crossVectors(front, Z).normalize()
  Y.crossVectors(Z, X)
  return o.makeBasis(X, Y, Z).setPosition(at)
}
/** Bone half-way between two others at a joint: turns by half and keeps the joint in place. */
function halfway(o: THREE.Matrix4, a: THREE.Matrix4, b: THREE.Matrix4, from: THREE.Vector3, to: THREE.Vector3) {
  qa.setFromRotationMatrix(a).slerp(qb.setFromRotationMatrix(b), 0.5)
  o.compose(to, qa, ONE)
  return o.setPosition(v0.copy(from).applyQuaternion(qa).negate().add(to))
}
const flip = (m: THREE.Matrix4) => { const e = m.elements; for (const i of [1, 2, 4, 8, 12]) e[i] = -e[i]; return m }
const p3 = (a: P3) => V(a[0] / 1000, a[1] / 1000, a[2] / 1000)

const TO_HAND = M4().makeRotationZ(-Math.PI / 2)
const clothShadow = sunken(0.002)

export class Body {
  readonly parts: THREE.Mesh[] = []
  /** Bones: arm right, arm left, leg right, leg left, chest */
  readonly bare = matrices(ARM.count * 2 + LEG.count * 2 + 1)
  private readonly hands = [matrices(HAND_BONES), matrices(HAND_BONES)]
  readonly cloth = matrices(C.count)
  private readonly feet = [matrices(3), matrices(3)]
  private readonly bindUpper = M4(); private readonly bindThigh = M4(); private readonly bindFoot = M4()
  private readonly s0: THREE.Vector3; private readonly h0: THREE.Vector3; private readonly ankle0: THREE.Vector3
  private readonly t = M4(); private readonly u = M4()

  constructor(kind: 'run' | 'ride', private readonly st: Stance, flex: THREE.Vector3, front: THREE.Vector3) {
    const run = kind === 'run', L = ARM.count * 2
    this.s0 = p3(st.shoulder); this.h0 = p3(st.hip); this.ankle0 = V(0, 0, -st.shank / 1000)
    frame(this.bindUpper, this.s0, p3(st.elbow).sub(this.s0), flex).invert()
    frame(this.bindThigh, this.h0, p3(st.knee).sub(this.h0), front).invert()
    this.bindFoot.makeRotationX(Math.PI / 2).setPosition(this.ankle0).invert()
    const sleeve = run ? 176 : st.upper * 0.56, shorts = run ? 232 : st.thigh - 158, cuff = run ? 108 : 132
    const skin = [1, -1].flatMap((s, i) => [
      armGeometry(s as 1, st.upper, st.fore, sleeve - st.upper - 60, i * ARM.count),
      legGeometry(s as 1, st.thigh, st.shank, shorts - st.thigh - (run ? 60 : 30), st.shank - cuff + 16, L + i * LEG.count),
    ])
    skin.push(yoke(kind, this.bare.length - 1))
    const cloth = [...(run ? [runShirt(st), runShorts(st)] : [rideShirt(st), rideShorts(st)]), ...([1, -1] as const).map((s) => sock(s, st, cuff))]
    this.add(merge(skin.map(plainIndex)), skinMaterial, this.bare).customDepthMaterial = skinShadow
    for (const [i, s] of ([1, -1] as const).entries()) {
      this.add(handGeometry(s), skinMaterial, this.hands[i]).customDepthMaterial = skinShadow
      this.add(shoeGeometry(kind, s), shoeMaterial, this.feet[i])
    }
    this.add(merge(cloth.map(plainIndex)), clothMaterial, this.cloth).customDepthMaterial = clothShadow
  }
  private add(g: THREE.BufferGeometry, m: THREE.Material, bones: THREE.Matrix4[]) { const o = rigged(g, m, bones); this.parts.push(o); return o }

  /** Torso bones from the shape as modelled to where it is now. */
  torso(pelvis: THREE.Matrix4, chest: THREE.Matrix4, waist: THREE.Vector3) {
    const c = this.cloth
    c[C.pelvis].copy(pelvis); c[C.chest].copy(chest); c[C.skirt].copy(pelvis)
    halfway(c[C.spine], pelvis, chest, waist, v1.copy(waist).applyMatrix4(pelvis).lerp(v0.copy(waist).applyMatrix4(chest), 0.5))
    this.bare[this.bare.length - 1].copy(chest)
  }

  /**
   * Joints of one arm in the space of the group. `flex` is the side the elbow folds towards, `hand` the way the hand lies
   * (fingers -z, back +y).
   */
  arm(side: 1 | -1, S: THREE.Vector3, E: THREE.Vector3, W: THREE.Vector3, flex: THREE.Vector3, hand: THREE.Quaternion, p: HandPose) {
    const i = side > 0 ? 0 : 1, b = i * ARM.count, m = this.bare, h = this.hands[i], c = this.cloth, F = this.st.fore / 1000
    const [s, e, w, f] = [S, E, W, flex].map((v) => v.clone().setX(v.x * side)), q = hand.clone()
    if (side < 0) { q.y = -q.y; q.z = -q.z }
    const up = m[b + ARM.upper], fore = m[b + ARM.fore]
    frame(up, e, v1.subVectors(e, s), f)
    // The forearm shares the hinge of the elbow.
    X.setFromMatrixColumn(up, 0); Z.subVectors(e, w).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z)
    fore.makeBasis(X, Y, Z).setPosition(e)
    halfway(m[b + ARM.elbow], up, fore, v1.set(0, 0, 0), e)
    // How far the hand is turned from the thumb-up grip, spread over the forearm.
    const back = v1.set(0, 1, 0).applyQuaternion(q), turn = Math.atan2(back.dot(Y), back.dot(X))
    for (let k = 1; k <= 3; k++) {
      m[b + ARM.fore + k].multiplyMatrices(fore, this.t.makeRotationZ((turn * k) / 3))
      h[FORE + k - 1].multiplyMatrices(m[b + ARM.fore + k], this.t.copy(TO_HAND).setPosition(0, 0, -F))
    }
    h[HAND].compose(w, q, ONE)
    halfway(h[WRIST], h[FORE + 2], h[HAND], v1.set(0, 0, 0), w)
    pose(h, p)
    // Sleeve.
    const sl = c[C.upper + i].multiplyMatrices(frame(this.t, s, v1.subVectors(e, s), f), this.bindUpper)
    const chest = this.u.copy(c[C.chest])
    if (side < 0) flip(chest)
    halfway(c[C.shoulder + i], chest, sl, this.s0, s)
    if (side < 0) { for (let k = 0; k < ARM.count; k++) flip(m[b + k]); h.forEach(flip); flip(sl); flip(c[C.shoulder + i]) }
  }

  /** Joints of one leg. `front` is where the kneecap faces, `toe` how far the toes are bent up, `lag` how far a loose hem trails. */
  leg(side: 1 | -1, H: THREE.Vector3, K: THREE.Vector3, A: THREE.Vector3, front: THREE.Vector3, foot: THREE.Quaternion, toe = 0, lag = 0) {
    const i = side > 0 ? 0 : 1, b = ARM.count * 2 + i * LEG.count, m = this.bare, c = this.cloth, s = this.feet[i]
    const [h, k, a, f] = [H, K, A, front].map((v) => v.clone().setX(v.x * side)), q = foot.clone()
    if (side < 0) { q.y = -q.y; q.z = -q.z }
    const thigh = m[b + LEG.thigh], shank = m[b + LEG.shank]
    frame(thigh, k, v1.subVectors(k, h), f)
    X.setFromMatrixColumn(thigh, 0); Z.subVectors(k, a).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z)
    shank.makeBasis(X, Y, Z).setPosition(k)
    halfway(m[b + LEG.knee], thigh, shank, v1.set(0, 0, 0), k)
    s[0].compose(a, q, ONE)
    for (const [n, t] of [[1, toe / 2], [2, toe]]) s[n].multiplyMatrices(s[0], this.t.makeRotationX(t).setPosition(v1.set(0, 0.085, -BALL).applyMatrix4(this.t).add(v0.set(0, -0.085, BALL))))
    // Shorts and sock.
    const cl = c[C.thigh + i].multiplyMatrices(frame(this.t, h, v1.subVectors(k, h), f), this.bindThigh), pelvis = this.u.copy(c[C.pelvis])
    if (side < 0) flip(pelvis)
    halfway(c[C.hip + i], pelvis, cl, this.h0, h)
    v1.subVectors(k, h).applyAxisAngle(X.setFromMatrixColumn(thigh, 0), lag)
    c[C.hem + i].multiplyMatrices(frame(this.t, h, v1, f), this.bindThigh)
    c[C.shank + i].copy(shank)
    c[C.foot + i].multiplyMatrices(s[0], this.bindFoot)
    halfway(c[C.ankle + i], shank, c[C.foot + i], this.ankle0, a)
    if (side < 0) { for (let n = 0; n < LEG.count; n++) flip(m[b + n]); s.forEach(flip); for (const n of [C.thigh, C.hip, C.hem, C.shank, C.foot, C.ankle]) flip(c[n + i]) }
  }
}
/** Merging needs one kind of index. */
function plainIndex(g: THREE.BufferGeometry) {
  if (!(g.index!.array instanceof Uint32Array)) g.setIndex(new THREE.BufferAttribute(Uint32Array.from(g.index!.array), 1))
  return g
}

/** Head and neck only exist as a shadow; their owner is looking out of them. */
export function headShadow() {
  const g = merge([new THREE.SphereGeometry(0.1, 18, 14).scale(0.78, 1.18, 1), new THREE.CylinderGeometry(0.055, 0.06, 0.2, 14).translate(0, -0.13, 0.01)])
  return dress(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })))
}
