import * as THREE from 'three'
import { enableVehicleProbe, vehicleProbe } from '../meshes/vehicles/coat'

const { uVehicleCube: cube, uVehicleProbe: local } = vehicleProbe

/** One local reflection for the shared vehicle materials. Call before the main
 * render, once the scene has moved. Pass the hero car as exclude when inside it. */
export class ReflectionProbe {
  constructor(private readonly resolution: 128 | 256 = 128) {}

  private target?: THREE.WebGLCubeRenderTarget
  private capture?: THREE.CubeCamera
  private frame = -1
  private drawing = false
  private disposed = false

  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, position: THREE.Vector3, strength: number, exclude?: THREE.Object3D) {
    if (this.disposed || this.drawing) return
    if (!(strength > 0) || !Number.isFinite(strength) || !scene.environment) {
      this.disable()
      return
    }
    if (!this.target) {
      if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return
      this.target = new THREE.WebGLCubeRenderTarget(this.resolution, {
        type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
      })
    }
    const target = this.target
    const previous = renderer.getRenderTarget()
    if (previous === target) return
    const capture = this.capture ??= new THREE.CubeCamera(.15, Math.min(120, camera.far), target)
    if (this.frame !== renderer.info.render.frame) {
      const face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel()
      const xr = renderer.xr.enabled, exposure = renderer.toneMappingExposure
      const { autoClear, autoClearColor, autoClearDepth } = renderer
      const { autoUpdate, needsUpdate } = renderer.shadowMap
      const visible = exclude?.visible, mipmaps = target.texture.mipmapsAutoUpdate
      capture.position.copy(position)
      capture.layers.mask = camera.layers.mask
      this.drawing = true
      try {
        // Even a zero-weight sampler bound to the attachment is a feedback loop.
        cube.value = null
        local.value.w = 0
        if (exclude) exclude.visible = false
        renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false
        renderer.autoClear = renderer.autoClearColor = renderer.autoClearDepth = true
        capture.update(renderer, scene)
        // Three increments this counter for each of the six face renders.
        this.frame = renderer.info.render.frame
      } finally {
        this.drawing = false
        if (exclude) exclude.visible = visible!
        renderer.shadowMap.autoUpdate = autoUpdate
        renderer.shadowMap.needsUpdate = needsUpdate
        renderer.autoClear = autoClear
        renderer.autoClearColor = autoClearColor
        renderer.autoClearDepth = autoClearDepth
        renderer.toneMappingExposure = exposure
        renderer.xr.enabled = xr
        target.texture.mipmapsAutoUpdate = mipmaps
        if (renderer.getRenderTarget() !== previous) renderer.setRenderTarget(previous, face, mip)
      }
    }
    const at = capture.position
    local.value.set(at.x, at.y, at.z, Math.min(strength, 1))
    cube.value = target.texture
    enableVehicleProbe(true)
  }

  private disable() {
    if (!this.target || cube.value !== this.target.texture) return
    cube.value = null
    local.value.w = 0
    enableVehicleProbe(false)
  }

  dispose() {
    this.disable()
    this.target?.dispose()
    this.target = this.capture = undefined
    this.disposed = true
  }
}
