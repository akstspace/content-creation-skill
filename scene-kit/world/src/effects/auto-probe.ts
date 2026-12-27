import * as THREE from 'three'
import { coat, town } from '../meshes/vehicles/coat'
import { ReflectionProbe } from './reflections'

/** One local cube for the most prominent vehicle. Time is in seconds. */
export class AutoProbe {
  private probe?: ReflectionProbe
  private readonly point = new THREE.Vector3()
  private readonly previous = new THREE.Vector3()
  private readonly candidate = new THREE.Vector3()
  private readonly view = new THREE.Vector3()
  private readonly instance = new THREE.Matrix4()
  private subject?: THREE.InstancedMesh
  private last = -Infinity
  private disposed = false

  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, time: number, strength: number, film: boolean, exterior = false, draw = true) {
    if (this.disposed) return
    if (!(strength > 0) || !Number.isFinite(strength) || !scene.environment || !Number.isFinite(time)) {
      this.last = -Infinity
      this.subject = undefined
      if (draw) this.probe?.update(renderer, scene, camera, this.point, 0)
      return
    }
    // Throttle discovery too, including on empty streets. A seek starts fresh.
    const elapsed = time - this.last
    if (!film && elapsed >= 0 && elapsed < .25) return
    if (elapsed < 0 || elapsed > .5) this.subject = undefined
    this.last = time
    this.previous.copy(this.point)
    camera.updateWorldMatrix(true, false)
    const range = film ? 24 : 12
    // At a long focal length a car can still fill the frame far beyond 24 m.
    // Keep the near selection unchanged; allow one extra distance band for
    // prominent subjects, with a smooth fade in both lens size and distance.
    const reach = film && exterior ? 100 : range
    const { candidate, instance, view } = this
    let best = Infinity, fade = 0, winner: THREE.InstancedMesh | undefined
    let budget = 4096
    scene.traverseVisible(object => {
      const mesh = object as THREE.InstancedMesh
      if (!mesh.isInstancedMesh || !mesh.count || !camera.layers.test(mesh.layers)) return
      // Traffic clones VehicleMaterial and replaces its program cache key.
      if (mesh.material.constructor !== coat.constructor || !(mesh.material as THREE.Material).visible || mesh.name.startsWith('boat-')) return
      const geometry = mesh.geometry
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      const box = geometry.boundingBox!
      // Skip separate spinning bicycle wheels and cranks.
      if (box.max.z - box.min.z < .8) return
      mesh.updateWorldMatrix(true, false)
      // Keep dedicated kit vehicles eligible even in a densely parked city.
      const count = mesh.count === 1 ? 1 : Math.min(mesh.count, budget)
      if (mesh.count > 1) budget -= count
      for (let i = 0; i < count; i++) {
        mesh.getMatrixAt(i, instance)
        box.getCenter(candidate).applyMatrix4(instance).applyMatrix4(mesh.matrixWorld)
        view.copy(candidate).applyMatrix4(camera.matrixWorldInverse)
        const depth = -view.z, d2 = view.lengthSq()
        if (depth < camera.near || depth > camera.far || d2 >= reach * reach) continue
        view.applyMatrix4(camera.projectionMatrix)
        // Allow a crop of the body at the frame edge in close-ups.
        const edge = Math.max(Math.abs(view.x), Math.abs(view.y))
        if (edge > 1 + Math.min(.5, 1 / depth)) continue
        // Copies and traffic repack slots. Track continuity in world space.
        const distance = Math.sqrt(d2)
        let weight = 1 - THREE.MathUtils.smoothstep(distance, range * .55, range)
        if (reach > range && weight < 1) {
          const length = (box.max.z - box.min.z) * instance.getMaxScaleOnAxis() * mesh.matrixWorld.getMaxScaleOnAxis()
          const span = length * camera.projectionMatrix.elements[5] / (2 * depth)
          const size = THREE.MathUtils.smoothstep(span, .045, .105)
          weight = Math.max(weight, size * (1 - THREE.MathUtils.smoothstep(distance, 72, reach)))
        }
        if (weight <= 0) continue
        const held = mesh === this.subject && candidate.distanceToSquared(this.previous) < (distance >= range && mesh.count === 1 ? 36 : 4)
        const score = d2 * (1 + 2 * edge * edge) * (held ? .65 : 1) / (reach > range ? Math.max(weight, .01) : 1)
        if (score < best) {
          best = score
          fade = weight
          winner = mesh
          this.point.copy(candidate)
        }
      }
    })
    this.subject = winner
    if (!draw) return
    // Leaf cards subtend only a few texels even at street distances. Spend
    // the extra samples on the same six faces, only for mapped film stages.
    if (winner) this.probe ??= new ReflectionProbe(film && town.value > 0 ? 256 : 128)
    // Exclude the whole authored vehicle, including any attached bodywork.
    const root = winner?.parent
    const exclude = root?.userData.vehicleRoot ? root : winner
    this.probe?.update(renderer, scene, camera, this.point, Math.min(1, strength) * fade, exclude)
  }

  dispose() {
    this.disposed = true
    this.subject = undefined
    this.probe?.dispose()
  }
}
