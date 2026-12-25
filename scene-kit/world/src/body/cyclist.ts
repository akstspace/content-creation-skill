import * as THREE from 'three'
import { AXIS, AXLE, BB, CLAMP, CRANK, LEVER, PIVOT, R, REAR, cockpit, computer, cranks, decals, drive, frame, lever, pedal, wheel } from './bike'
import { Body, headShadow } from './body'
import type { Stance } from './cloth'
import { decal, sway } from './fabric'
import { cadenceFor, clamp } from './gait'
import { V, aim, screen, solve } from './parts'
import { BRAKE, HOOD, blend } from './poses'
import { about, type Readout, type View } from './runner'
import { sweat } from './skin'

const THIGH = 0.44, SHANK = 0.44, UPPER = 0.325, FORE = 0.285
const EYE = V(0, 1.61, -0.05)
const STANCE: Stance = { hip: [85, 1030, 130], knee: [97, 738, -199], shoulder: [180, 1310, -110], elbow: [242, 1129, -373], thigh: 440, shank: 440, upper: 325, fore: 285 }
/** How far the bicycle leans when a foot is down, and where that foot stands. */
const TILT = 0.1, GROUND = V(-0.33, 0.13, -0.05)
const PELVIS = V(0, 1.02, 0.16), CHEST = V(0, 1.27, -0.04), WAIST = V(0, 1.16, 0.09)
const ease = (t: number) => t * t * (3 - 2 * t)

/** Road cyclist seen from inside. Origin on the ground below the eyes, facing -Z. */
export class Cyclist {
  readonly group = new THREE.Group()
  cadence = 0
  crank = 0
  private roll = 0
  /** 0 riding, 1 standing with the left foot on the ground */
  private stand = 0
  private brake = 0
  private steer = new THREE.Group()
  private made?: { body: Body; wheels: ReturnType<typeof wheel>[]; cranks: THREE.Mesh; pedals: THREE.Mesh[]; drive: ReturnType<typeof drive>; levers: THREE.Mesh[]; wrists: THREE.Object3D[] }
  private lcd = screen(0.049, 0.069, 256)
  private lamp = new THREE.SpotLight(0xfff0d2, 0, 42, 0.42, 0.75, 1.1)
  private head = headShadow()
  private a = V(); private b = V(); private j = V(); private pole = V(); private q = V(); private c = V()
  private foot = new THREE.Quaternion(); private turn = new THREE.Quaternion(); private e = new THREE.Euler()
  private pelvis = new THREE.Matrix4(); private chest = new THREE.Matrix4(); private hand = new THREE.Object3D()

  constructor() {
    // Lights must exist from the start: adding one later would make every material in the world compile again.
    this.steer.position.copy(PIVOT)
    this.lamp.position.copy(CLAMP).sub(PIVOT).add(V(0, -0.013, -0.12))
    this.lamp.target.position.copy(CLAMP).sub(PIVOT).add(V(0, -1.35, -11))
    this.steer.add(this.lamp, this.lamp.target)
    this.group.add(this.steer, this.head)
    this.head.position.copy(EYE)
  }

  /** Makes the shapes now instead of at the first update; takes a good part of a second. */
  prepare() { void this.parts }
  private get parts() {
    if (this.made) return this.made
    decal.value ??= decals()
    const body = new Body('ride', STANCE, V(-0.5, 1, -0.1), V(0, 0.7, -0.7)), wheels = [wheel(true), wheel(false)], crank = cranks(), pedals = [1, -1].map(pedal), chain = drive()
    wheels[0].group.position.copy(AXLE).sub(PIVOT)
    wheels[1].group.position.copy(REAR)
    crank.position.copy(BB)
    const unit = new THREE.Group(), levers = [1, -1].map((s) => { const l = lever(s); l.position.copy(CLAMP).sub(PIVOT).add(V(s * LEVER[0], LEVER[1], LEVER[2])); return l })
    unit.add(computer(), this.lcd.mesh)
    this.lcd.mesh.rotation.x = -Math.PI / 2
    this.lcd.mesh.position.set(0, 0.0068, -0.0045)
    unit.position.copy(CLAMP).sub(PIVOT).add(V(0, 0.027, -0.088))
    unit.rotation.x = 0.36
    const wrists = [1, -1].map((s) => { const o = new THREE.Object3D(); o.position.copy(CLAMP).sub(PIVOT).add(V(s * 0.235, 0.0245, -0.035)); return o })
    this.steer.add(wheels[0].group, cockpit(), unit, ...levers, ...wrists)
    this.group.add(frame(), wheels[1].group, crank, ...pedals, chain.group, ...body.parts)
    return (this.made = { body, wheels, cranks: crank, pedals, drive: chain, levers, wrists })
  }

  update(dt: number, v: number, time: number, bob: number, accel: number, yawRate: number, night: number): View {
    const m = this.parts
    // A foot comes down once the wheels have stopped and goes back to its pedal on moving off.
    this.stand = clamp(this.stand + (v < 0.25 ? 2.2 : -3) * dt, 0, 1)
    const st = ease(this.stand)
    // Freewheel when slowing; otherwise ease towards a natural cadence.
    const want = accel < -0.45 || v < 0.6 ? 0 : cadenceFor(v)
    this.cadence += (want - this.cadence) * (1 - Math.exp(-dt * 3.2))
    if (this.cadence < 1.5) this.cadence = 0
    let turned = (this.cadence / 60) * 2 * Math.PI * dt
    // At rest the free foot hooks its pedal round to where it can push off.
    if (!this.cadence && st > 0) { const off = 1.15 - this.crank; turned += (off - Math.round(off / (2 * Math.PI)) * 2 * Math.PI) * (1 - Math.exp(-dt * 4)) * st }
    this.crank += turned
    this.roll += (v / R) * dt
    m.drive.advance(turned)
    for (const w of m.wheels) {
      w.spin.rotation.x = -this.roll % (Math.PI * 2)
      const k = clamp((v - 2.2) / 3, 0, 1)
      w.spokes.visible = k < 0.95
      w.blur.material.opacity = k * 0.15
    }
    this.lamp.intensity = night * 42
    sweat.value = clamp(sweat.value + dt * (v > 4 ? 1 / 500 : -1 / 300), 0, 0.8)
    sway.value = (this.crank / (2 * Math.PI)) % 1

    // Lean into bends; below walking pace turn the bars instead.
    const lean = clamp(Math.atan((v * yawRate) / 9.81), -0.42, 0.42)
    const turn = clamp(Math.atan((1.0 * yawRate) / Math.max(v, 1.2)), -0.5, 0.5) + (v < 1.6 && v > 0.2 ? Math.sin(time * 3.1) * 0.03 : 0) + st * 0.1
    const push = Math.sin(this.crank) * (this.cadence / 90) * clamp(0.4 + accel, 0, 1.4)
    const tilt = -lean - push * 0.011 + st * TILT, breath = Math.sin(time * 1.9)
    this.group.rotation.z = tilt
    this.steer.quaternion.setFromAxisAngle(AXIS, -turn * 0.8 + push * 0.006)
    this.brake += (clamp((-accel - 0.9) / 2.2, 0, 1) - this.brake) * (1 - Math.exp(-dt * 10))
    for (const l of m.levers) l.rotation.x = -0.24 * this.brake

    // Hips rock a little over the pedals; at a stop they slide off to the side of the lowered foot.
    const rock = Math.sin(this.crank) * (this.cadence / 90)
    this.c.set(-0.05 * st, -0.035 * st, -0.05 * st)
    about(this.pelvis, PELVIS, this.c, this.turn.setFromEuler(this.e.set(0, rock * 0.02, rock * -0.016 - st * 0.05)))
    this.c.set(-0.012 * st + rock * 0.003, breath * 0.0018 - 0.008 * st, breath * 0.001)
    about(this.chest, CHEST, this.c, this.turn.setFromEuler(this.e.set(breath * 0.005 - this.brake * 0.02, rock * -0.012, rock * 0.008 - st * 0.02)))
    m.body.torso(this.pelvis, this.chest, WAIST)

    m.cranks.rotation.x = -this.crank
    this.group.updateMatrixWorld()
    for (const [i, side] of ([1, -1] as const).entries()) {
      const a = this.crank + (side > 0 ? 0 : Math.PI)
      const pz = BB.z - Math.sin(a) * CRANK, py = BB.y + Math.cos(a) * CRANK
      m.pedals[i].position.set(side * 0.118, py, pz)
      // Heel drops through the power stroke and lifts on the way back up.
      const ankle = 0.12 + 0.2 * Math.sin(a + 2.6), down = side < 0 ? st : 0
      m.pedals[i].rotation.x = -ankle * (1 - down)
      this.a.set(side * 0.085, 1.03, 0.13).applyMatrix4(this.pelvis)
      this.b.set(side * 0.115, py + 0.106 + Math.sin(ankle) * 0.09, pz + 0.095)
      this.foot.setFromEuler(this.e.set(-ankle, side * -0.05, 0))
      this.pole.set(side * 0.1, 0.35, -1)
      if (down > 0) {
        // The ground does not lean with the bicycle.
        const c = Math.cos(-tilt), s = Math.sin(-tilt)
        this.q.set(GROUND.x * c - GROUND.y * s, GROUND.x * s + GROUND.y * c, GROUND.z)
        this.b.lerp(this.q, down)
        this.b.x -= Math.sin(down * Math.PI) * 0.05; this.b.y += Math.sin(down * Math.PI) * 0.045
        this.foot.slerp(this.turn.setFromEuler(this.e.set(-0.22, 0.22, -tilt, 'ZYX')), down)
        this.e.order = 'XYZ'
        this.pole.x += side * 0.18 * down
      }
      solve(this.a, this.b, THIGH, SHANK, this.pole, this.j)
      m.body.leg(side, this.a, this.j, this.b, this.pole, this.foot)
      m.wrists[i].getWorldPosition(this.b)
      this.group.worldToLocal(this.b)
      this.a.set(side * 0.18, 1.31, -0.11).applyMatrix4(this.chest)
      solve(this.a, this.b, UPPER, FORE, this.pole.set(side * 0.5, -1, 0.1), this.j)
      // The hood runs across the palm from the heel to the fork of the thumb, and turns with the bars.
      this.q.set(side * 0.31, -0.15, -0.93).applyQuaternion(this.steer.quaternion)
      aim(this.hand, this.q, this.c.set(side * 0.523, 0.853, 0))
      m.body.arm(side, this.a, this.j, this.b, this.pole.negate(), this.hand.quaternion, blend(HOOD, BRAKE, this.brake, Math.sin(time * 0.31 + side * 2) ** 8 * 0.05))
    }
    const buzz = Math.sin(time * 41) * Math.sin(time * 27.3) * 0.0011 * clamp(v / 8, 0, 1)
    return {
      x: Math.sin(lean) * EYE.y * 0.8 - 0.11 * st, y: EYE.y * Math.cos(lean) + buzz * bob + Math.sin(this.crank * 2) * 0.0025 * bob * (this.cadence / 90) + breath * 0.001 * bob, z: EYE.z,
      roll: lean * 0.55 + push * 0.004 * bob, pitch: buzz * 0.6 * bob,
    }
  }

  show(r: Readout) {
    this.lcd.paint((c, w, h) => {
      c.fillStyle = '#e8ebe2'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#12161a'; c.textAlign = 'center'
      c.font = '800 148px Overpass, sans-serif'
      const v = r.speed * 3.6
      c.fillText(v.toFixed(v < 99.5 ? 1 : 0), w / 2, 142, w - 16)
      c.font = '700 28px Overpass, sans-serif'; c.fillText('km/h', w / 2, 180)
      c.fillRect(10, 196, w - 20, 4); c.fillRect(w / 2 - 2, 200, 4, h - 210)
      c.font = '700 27px Overpass, sans-serif'; c.fillStyle = '#4a5560'
      c.fillText('KM', w / 4, 234); c.fillText('RPM', (w * 3) / 4, 234)
      c.font = '800 66px Overpass, sans-serif'; c.fillStyle = '#12161a'
      c.fillText((r.distance / 1000).toFixed(r.distance < 9950 ? 1 : 0), w / 4, 306, w / 2 - 14)
      c.fillText(String(Math.round(r.cadence)), (w * 3) / 4, 306, w / 2 - 14)
    })
  }
}
