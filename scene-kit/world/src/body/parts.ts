import * as THREE from 'three'
import { env } from '../world/materials'

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
/** Two-bone IK. Moves `end` in if it is out of reach and writes the joint position. */
const u = V(), p = V()
export function solve(root: THREE.Vector3, end: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, joint: THREE.Vector3) {
  u.subVectors(end, root)
  const L = Math.min(u.length(), (l1 + l2) * 0.998)
  u.normalize()
  end.copy(root).addScaledVector(u, L)
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
  p.copy(pole).addScaledVector(u, -pole.dot(u)).normalize()
  return joint.copy(root).addScaledVector(u, x).addScaledVector(p, h)
}

const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4()
/** Point local -Z along `dir` with local +Y as close to `up` as possible. */
export function aim(o: THREE.Object3D, dir: THREE.Vector3, up: THREE.Vector3) {
  Z.copy(dir).negate().normalize()
  X.crossVectors(up, Z).normalize()
  Y.crossVectors(Z, X)
  o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z))
}

/** Small live display; `paint` gets a 2D context to draw into. */
export function screen(w: number, h: number, px: number) {
  const cv = document.createElement('canvas')
  cv.width = px; cv.height = Math.round((px * h) / w)
  const map = new THREE.CanvasTexture(cv)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const mat = new THREE.MeshBasicMaterial({ map, toneMapped: false }), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.PlaneGeometry(w, h), mat)
  // It dims itself after dark, when the eye is wide open.
  mesh.onBeforeRender = () => { mat.color.setScalar(1 - 0.72 * env.uNight.value) }
  mesh.renderOrder = 31
  mesh.frustumCulled = false
  const x = cv.getContext('2d')!
  return { mesh, paint(fn: (c: CanvasRenderingContext2D, w: number, h: number) => void) { fn(x, cv.width, cv.height); map.needsUpdate = true } }
}
