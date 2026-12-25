import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Bone number to share of a vertex. */
export type Weights = Map<number, number>
/** Keep the four strongest bones, as skinning wants them. */
export function pack(w: Weights, bone: Uint16Array, weight: Float32Array, o: number) {
  const e = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), t = e.reduce((a, b) => a + b[1], 0)
  e.forEach(([b, v], i) => { bone[o + i] = b; weight[o + i] = v / t })
}

/** The other side of the body. */
export function mirror(g: THREE.BufferGeometry) {
  const o = g.clone(), i = o.index!.array
  for (const k of ['position', 'normal']) { const a = o.attributes[k].array; for (let q = 0; q < a.length; q += 3) a[q] = -a[q] }
  for (let q = 0; q < i.length; q += 3) { const t = i[q]; i[q] = i[q + 1]; i[q + 1] = t }
  return o
}
export const merge = (g: THREE.BufferGeometry[]) => mergeGeometries(g)!

/** The ground is painted without depth, so the body must always draw after it. */
export function dress<T extends THREE.Mesh>(m: T) {
  m.renderOrder = 30
  m.castShadow = true
  m.receiveShadow = true
  m.frustumCulled = false
  return m
}

/** Bones are plain matrices from the shape as modelled to where it is now, written directly by the pose code. */
class Frames extends THREE.Skeleton {
  constructor(readonly frames: THREE.Matrix4[]) { super(frames.map(() => new THREE.Bone())) }
  override update() {
    this.frames.forEach((m, i) => m.toArray(this.boneMatrices!, i * 16))
    if (this.boneTexture) this.boneTexture.needsUpdate = true
  }
}
/** A mesh that follows a list of matrices, all in the space of its parent. */
export function rigged(g: THREE.BufferGeometry, m: THREE.Material, frames: THREE.Matrix4[]) {
  const o = new THREE.SkinnedMesh(g, m)
  o.bindMode = THREE.DetachedBindMode
  o.bind(new Frames(frames), new THREE.Matrix4())
  // Only used for sorting; working it out from the bones would walk every vertex.
  o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2)
  return dress(o)
}
export const matrices = (n: number) => Array.from({ length: n }, () => new THREE.Matrix4())
