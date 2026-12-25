import * as THREE from 'three'
import { coat } from '../meshes/vehicles/coat'
import { CITY, cityBike, cityCranks, cityWheel } from '../meshes/vehicles/bike'

/** The bicycles people ride: the parked city bike in three pieces, so that wheels and cranks can turn. Origin on the ground between the wheels, front towards -z. */
const NEAR = 11
type Set3 = { frames: THREE.InstancedMesh; wheels: THREE.InstancedMesh; cranks: THREE.InstancedMesh }

/** All bicycles of the street: three draw calls near, three far. Made when the first one comes into view. */
export class Bikes {
  readonly group = new THREE.Group()
  private sets: Set3[] = []
  constructor(private max: number) {}
  private get(i: number): Set3 {
    return (this.sets[i] ??= (() => {
      const q = i ? 0.3 : 1
      const make = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, coat, n); m.renderOrder = 20; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let k = 0; k < n; k++) m.setColorAt(k, WHITE); this.group.add(m); return m }
      return { frames: make(cityBike(q, { step: true, steer: 0, ridden: true }).done(), this.max), wheels: make(cityWheel(q).done(), this.max * 2), cranks: make(cityCranks(q).done(), this.max) }
    })())
  }
  /** The far version can be there before the near one. */
  private made() { return this.sets.filter(Boolean) }
  begin() { for (const s of this.made()) s.frames.count = s.wheels.count = s.cranks.count = 0 }
  /** Add one: place, heading, sideways lean, way rolled in metres, crank angle, distance to the eye, whose it is, height of the ground. */
  add(x: number, z: number, heading: number, lean: number, rolled: number, crank: number, dist = 0, who = 0, y = 0) {
    const s = this.get(dist < NEAR ? 0 : 1), i = s.frames.count++
    base.makeRotationY(-heading).multiply(part.makeRotationZ(-lean)).setPosition(x, y, z)
    s.frames.setMatrixAt(i, base); s.frames.setColorAt(i, colour.set(PAINTS[who % PAINTS.length]))
    for (const at of [CITY.front, CITY.back]) s.wheels.setMatrixAt(s.wheels.count++, whole.copy(base).multiply(part.makeRotationX(-rolled / CITY.r).setPosition(0, CITY.r, at)))
    s.cranks.setMatrixAt(s.cranks.count++, whole.copy(base).multiply(part.makeRotationX(-crank).setPosition(0, CITY.crank[0], CITY.crank[1])))
  }
  end() { for (const s of this.made()) for (const m of [s.frames, s.wheels, s.cranks]) { m.instanceMatrix.needsUpdate = true; if (m === s.frames) m.instanceColor!.needsUpdate = true; m.visible = m.count > 0 } }
  dispose() { for (const s of this.made()) for (const m of [s.frames, s.wheels, s.cranks]) { m.geometry.dispose(); m.dispose() } this.sets = [] }
}
const PAINTS = [0x1a1c1e, 0x23352b, 0x26344f, 0x5a2222, 0x83888b, 0x47606b, 0x6d5a33, 0x101112]
const WHITE = new THREE.Color(1, 1, 1), colour = new THREE.Color()
const base = new THREE.Matrix4(), part = new THREE.Matrix4(), whole = new THREE.Matrix4()
