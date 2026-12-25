import type * as THREE from 'three'
import { wrapPi } from './geo'

/** What the camera must not go through: how far a line gets, 0..1 */
export interface Obstacles {
  sightline(x: number, y: number, z: number, tx: number, ty: number, tz: number): number
  clearance(x: number, y: number, z: number, tx: number, ty: number, tz: number): number
}
interface Subject { x: number; z: number; heading: number; speed: number; /** height of the ground under them */ ground: number; ride: boolean }

const NEAREST = 1.6, FURTHEST = 9
/** The camera sits a little to the right, so that one can see past the shoulder. */
const ASIDE = 0.32, EYES = 1.58

/** Third-person camera: some steps behind, turned by hand. On a bicycle it swings back behind once left alone. */
export class Chase {
  /** Way it faces, radians clockwise from north */
  yaw = 0
  /** How far back it is now, and how far back one likes it to be */
  dist = 1
  constructor(public want = 3.4) {}

  zoom(by: number) { this.want = Math.max(NEAREST, Math.min(FURTHEST, this.want * by)); return this.want }
  /** Too close to show whoever stands in front of it */
  get inside() { return this.dist < 0.75 }

  /** Place the camera, which hangs from its subject. `pitch` is up or down by hand, `idle` how long the hand has been off, `jolt` 0..1 after a collision. */
  update(dt: number, camera: THREE.Object3D, s: Subject, pitch: number, idle: number, jolt: number, world: Obstacles) {
    if (s.ride && idle > 1.2 && s.speed > 0.8) this.yaw += wrapPi(s.heading - this.yaw) * (1 - Math.exp(-dt * 2.4))
    pitch = Math.max(-1.1, Math.min(0.55, pitch - 0.16))
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), flat = Math.cos(pitch), dx = sin * flat, dy = Math.sin(pitch), dz = -cos * flat
    const long = this.want * (s.ride ? 1.3 : 1), eye = s.ground + EYES, tx = s.x + cos * ASIDE - dx * long, ty = eye - dy * long, tz = s.z + sin * ASIDE - dz * long
    let k = Math.min(world.sightline(s.x, eye, s.z, tx - dx * 0.3, ty, tz - dz * 0.3), world.clearance(s.x, eye, s.z, tx, ty, tz))
    if (ty < s.ground + 0.25) k = Math.min(k, (EYES - 0.25) / (eye - ty))
    const room = Math.max(0, k * long - (k < 1 ? 0.3 : 0))
    // In at once, or it would be inside a wall; out again gently.
    this.dist = room < this.dist ? room : this.dist + Math.min(0.35, (room - this.dist) * (1 - Math.exp(-dt * 4)))
    const q = this.dist / long, wx = (tx - s.x) * q, wz = (tz - s.z) * q, ch = Math.cos(s.heading), sh = Math.sin(s.heading)
    camera.position.set(wx * ch + wz * sh, EYES - dy * this.dist + Math.sin(jolt * 9) * jolt * 0.03, -wx * sh + wz * ch)
    camera.rotation.set(pitch, s.heading - this.yaw, 0, 'YXZ')
  }
}
