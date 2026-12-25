import * as THREE from 'three'
import { LAMPS, env } from './materials'

export interface LampSpot { x: number; y: number; z: number; color: number; power: number }

/** Candela for a lamp of power 1 */
const GLOW = 52
interface Lit { light: THREE.PointLight; at: LampSpot | null; /** 0..1, how far it has faded in */ on: number }

/**
 * Street light after dark. A handful of real light sources hop to the lamps nearest to the viewer and light everything
 * there. The ground and the walls also know the next couple of dozen lamps (LAMP_GLSL), for the pools of light down the road.
 */
export class LampLights {
  readonly group = new THREE.Group()
  private lights: Lit[]
  private spots: LampSpot[] = []
  private next = 0
  constructor(count = 4) {
    this.lights = Array.from({ length: count }, () => { const light = new THREE.PointLight(0xffd9a0, 0, 30, 2); this.group.add(light); return { light, at: null, on: 0 } })
  }
  update(dt: number, time: number, night: number, x: number, z: number, near: (x: number, z: number, r: number) => LampSpot[]) {
    const dark = night > 0.12
    env.uLampN.value = 0
    if (!dark) { for (const l of this.lights) { l.light.intensity = l.on = 0; l.at = null } return }
    if (time > this.next || time < this.next - 1) {
      this.next = time + 0.4
      this.spots = near(x, z, 110).map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) })).sort((a, b) => a.d - b.d).slice(0, LAMPS).map((w) => w.s)
      const want = this.spots.slice(0, this.lights.length).filter((s) => Math.hypot(s.x - x, s.z - z) < 40)
      const fresh = want.filter((w) => !this.lights.some((l) => same(w, l.at)))
      for (const l of this.lights) {
        if (l.at && !want.some((w) => same(w, l.at))) l.at = null
        if (l.at || l.on > 0.02 || !fresh.length) continue
        l.at = fresh.shift()!
        l.light.position.set(l.at.x, l.at.y - 0.12, l.at.z); l.light.color.set(l.at.color)
      }
    }
    for (const l of this.lights) {
      l.on += ((l.at ? 1 : 0) - l.on) * (1 - Math.exp(-dt * 5))
      l.light.intensity = (l.at?.power ?? l.light.userData.power ?? 1) * GLOW * night * l.on
      if (l.at) l.light.userData.power = l.at.power
    }
    this.spots.forEach((s, i) => {
      // What a real light already covers is taken off here.
      const real = this.lights.find((l) => same(s, l.at))
      env.uLamp.value[i].set(s.x, s.y, s.z, s.power * GLOW * night * (1 - (real?.on ?? 0)))
      env.uLampCol.value[i].set(s.color)
    })
    env.uLampN.value = this.spots.length
  }
}
const same = (a: LampSpot, b: LampSpot | null) => !!b && Math.abs(a.x - b.x) < 0.1 && Math.abs(a.z - b.z) < 0.1
