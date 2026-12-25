import * as THREE from 'three'
import { Body, headShadow } from './body'
import { C, type Stance } from './cloth'
import { sway } from './fabric'
import { clamp, footAt, runBlend, stepRate } from './gait'
import { ARM } from './limbs'
import { HANG, LOOSE, blend } from './poses'
import { V, aim, solve } from './parts'
import { sweat } from './skin'
import { Watch } from './watch'

export interface View { x: number; y: number; z: number; roll: number; pitch: number }
export interface Readout { speed: number; distance: number; seconds: number; cadence: number; clock: string }
/** Moving another way than you look: `back` walks backwards, `strafe` -1..1 goes left or right. */
export interface Drift { back?: boolean; strafe?: number }

const THIGH = 0.45, SHANK = 0.43, UPPER = 0.29, FORE = 0.255
const EYE = 1.64
const STANCE: Stance = { hip: [88, 955, 60], knee: [92, 506, 44], shoulder: [185, 1400, 56], elbow: [364, 1172, 50], thigh: 450, shank: 430, upper: 290, fore: 255 }

const UP = V(0, 1, 0), HIPS = V(0, 0.955, 0.06), CHEST = V(0, 1.3, 0.08), WAIST = V(0, 1.12, 0.08), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1), t = V()
/** Move and turn about a point of the shape as modelled. */
export const about = (o: THREE.Matrix4, pivot: THREE.Vector3, move: THREE.Vector3, turn: THREE.Quaternion) => o.compose(t.copy(pivot).add(move), turn, one).multiply(shift.makeTranslation(-pivot.x, -pivot.y, -pivot.z))
const shift = new THREE.Matrix4()

/** Runner seen from inside. Origin on the ground below the eyes, facing -Z. */
export class Runner {
  readonly group = new THREE.Group()
  phase = 0
  cadence = 0
  private body?: Body
  private watch = new Watch()
  private head = headShadow()
  /** direction of travel against the direction of looking, eased */
  private course = 0
  private hem = [0, 0]; private swingWas = [0, 0]
  private bounce = 0; private bounceV = 0
  private a = V(); private b = V(); private j = V(); private pole = V(); private dir = V(); private off = V()
  private pelvis = new THREE.Matrix4(); private chest = new THREE.Matrix4(); private foot = new THREE.Quaternion(); private hips = new THREE.Quaternion(); private hand = new THREE.Object3D()

  /** Makes the shapes now instead of at the first update; takes a good part of a second. */
  prepare() { void this.flesh }
  private get flesh() {
    if (!this.body) {
      this.body = new Body('run', STANCE, V(0, 0.1, -1), V(0, 0, -1))
      this.group.add(...this.body.parts, this.head, this.watch.group)
    }
    return this.body
  }

  update(dt: number, v: number, time: number, bob: number, { back = false, strafe = 0 }: Drift = {}): View {
    const body = this.flesh, f = stepRate(v), k = runBlend(v), dir = back ? -1 : 1
    this.cadence = f * 60
    this.phase = (((this.phase + (dir * f * dt) / 2) % 1) + 1) % 1
    const step = this.phase * 4 * Math.PI // two rises per stride
    const move = Math.min(1, v / 0.8), rest = 1 - move
    // Legs follow the direction of travel, the hips go half-way, the chest keeps facing forward.
    const s1 = clamp(strafe, -1, 1), want = v < 0.2 ? 0 : Math.atan2(dir * s1, Math.sqrt(1 - s1 * s1))
    this.course += (want - this.course) * (1 - Math.exp(-dt * 7))
    const course = this.course, cs = Math.cos(course), sn = Math.sin(course), yaw = -course * 0.55
    // Lowest in mid-stance, highest mid-flight when running; walking vaults over the leg instead.
    const rise = (Math.cos(step - 2.2) * -0.034 * k + Math.cos(step - 0.76) * -0.016 * (1 - k)) * move
    // Standing still, the weight wanders from one leg to the other.
    const lean = (Math.sin(time * 0.43) + 0.45 * Math.sin(time * 0.97 + 1)) * rest, breath = Math.sin(time * (1.5 + 0.9 * move))
    const swayX = Math.sin(this.phase * 2 * Math.PI) * 0.016 * move + lean * 0.017
    const breathe = breath * 0.004 * rest, drop = 0.017 * rest - Math.abs(lean) * 0.004
    const swing = Math.cos(this.phase * 2 * Math.PI + 0.15)
    sweat.value = clamp(sweat.value + dt * (k > 0.5 ? 1 / 420 : -1 / 300), 0, 1)
    sway.value = this.phase

    this.off.set(swayX * 0.8, rise + drop, 0)
    this.hips.setFromEuler(e.set(-0.03 * k, yaw + swing * 0.07 * move, lean * 0.03 + Math.sin(this.phase * 2 * Math.PI) * 0.035 * move, 'YXZ'))
    about(this.pelvis, HIPS, this.off, this.hips)
    this.off.set(swayX * 0.5, rise + drop + breathe * 0.6, -0.006 * k)
    about(this.chest, CHEST, this.off, q.setFromEuler(e.set(-0.05 * k - breath * 0.006, -swing * 0.1 * move + yaw * 0.12, -lean * 0.02, 'YXZ')))
    body.torso(this.pelvis, this.chest, WAIST)
    // The loose bottom of the shirt lags behind every step.
    this.bounceV += (-this.bounce * 260 - this.bounceV * 16 - (rise - this.was) * 900) * Math.min(dt, 0.033)
    this.bounce = clamp(this.bounce + this.bounceV * Math.min(dt, 0.033), -0.012, 0.012); this.was = rise
    about(body.cloth[C.skirt], HIPS, this.off.set(swayX * 0.8 + Math.sin(this.phase * 2 * Math.PI - 0.9) * 0.006 * move, rise + drop + this.bounce, 0), q.copy(this.hips).multiply(shiver.setFromEuler(e.set(0, Math.sin(this.phase * 2 * Math.PI - 0.8) * -0.05 * move, 0))))

    for (const [i, side] of ([1, -1] as const).entries()) {
      const foot = v < 0.2 ? { fwd: 0, up: 0, pitch: 0, planted: true } : footAt(this.phase + (side > 0 ? 0 : 0.5), v)
      this.a.set(side * 0.088, 0, 0).applyQuaternion(this.hips)
      this.a.x += swayX * 0.6; this.a.y += 0.955 + rise + drop; this.a.z += 0.06
      const wide = side * (0.088 - 0.03 * k * move + 0.016 * rest), sink = Math.sin(Math.max(0, foot.pitch)) * 0.13
      // Turned hips carry the feet round with them; the path itself runs along the course.
      const ty = yaw * 0.9, bx = wide * Math.cos(ty), bz = -wide * Math.sin(ty)
      this.b.set(bx + sn * foot.fwd, 0.1 + foot.up + sink, 0.045 - foot.fwd * cs + bz - (side > 0 ? 0.02 : -0.02) * rest)
      this.pole.set(side * (0.06 + 0.1 * rest), 0, -1).applyAxisAngle(UP, ty)
      solve(this.a, this.b, THIGH, SHANK, this.pole, this.j)
      this.foot.setFromEuler(e.set(-foot.pitch, ty + side * (-0.07 - 0.12 * rest), 0, 'YXZ'))
      const angle = Math.atan2(this.a.z - this.j.z, this.a.y - this.j.y), rate = clamp((angle - this.swingWas[i]) / Math.max(dt, 1e-3), -8, 8)
      this.swingWas[i] = angle
      this.hem[i] += (clamp(rate * 0.014, -0.075, 0.075) - this.hem[i]) * (1 - Math.exp(-dt * 16))
      body.leg(side, this.a, this.j, this.b, this.pole, this.foot, foot.planted ? Math.max(0, foot.pitch) * 0.95 : Math.max(0, foot.pitch) * 0.25, this.hem[i])
    }

    for (const side of [1, -1] as const) {
      // Each arm swings against the leg on its own side.
      const s = -side * swing * (0.25 + 0.75 * k) * move
      const hx = 0.205 - 0.085 * s * (s > 0 ? 1 : 0.6), hy = 1.235 + 0.125 * s + 0.04 * s * s, hz = -0.33 - (s > 0 ? 0.13 : 0.19) * s
      // Relaxed by the hips when walking or standing.
      const lo = 1 - k
      this.a.set(side * 0.185, 1.4, 0.056 - s * 0.025).applyMatrix4(this.chest)
      this.a.y += breathe * 0.6
      this.b.set(side * (hx + 0.05 * lo) + lean * 0.008, hy + rise * 1.25 - 0.33 * lo + breathe, hz + 0.24 * lo)
      this.b.z += 0.055 * rest; this.b.y -= 0.016 * rest
      solve(this.a, this.b, UPPER, FORE, this.pole.set(side * 0.55, -0.9, 0.75), this.j)
      const d = this.dir.subVectors(this.b, this.j).normalize()
      // The wrist is held a little open and gives at every footfall.
      const give = Math.cos(step - 1.2 - side * 0.3) * 0.05 * move
      this.pole.set(side, 0.55 * k + 0.05, 0.1 - 0.5 * lo)
      aim(this.hand, d, this.pole)
      this.hand.quaternion.multiply(q.setFromEuler(e.set(0.13 * k + 0.05 - give, side * 0.05, 0)))
      body.arm(side, this.a, this.j, this.b, this.pole.set(side * -0.55, 0.9, -0.75), this.hand.quaternion, blend(HANG, LOOSE, k, Math.sin(time * 0.7 + side) * 0.03 + give * 0.3))
      if (side < 0) this.watch.wear(body.bare[ARM.count * 2 - 1], FORE)
    }
    this.head.position.set(swayX * 0.6, EYE + rise + 0.01, 0.075)

    return {
      x: swayX * bob, y: EYE + (rise + breathe + drop) * (0.35 + 0.65 * bob), z: 0,
      roll: Math.sin(this.phase * 2 * Math.PI + 0.5) * 0.0065 * k * bob * move,
      pitch: Math.cos(step - 0.4) * 0.0045 * k * bob * move,
    }
  }
  private was = 0

  show(r: Readout) { this.watch.show(r) }
}
const shiver = new THREE.Quaternion()
