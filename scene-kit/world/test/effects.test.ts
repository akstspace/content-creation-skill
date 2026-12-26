import { afterEach, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { configureEffects, fx } from '../src/effects/controls'
import { PlanarSurface } from '../src/effects/planar'
import { ReflectionProbe } from '../src/effects/reflections'
import { coat, vehicleProbe } from '../src/meshes/vehicles/coat'
import { Sky } from '../src/world/sky'
import { env } from '../src/world/materials'
import { chamfer } from '../src/meshes/vehicles/form'

// The mirror shares the mapped water module; Node has no HTMLImageElement
// for the foam and algae maps. Keep the actual material and camera logic.
vi.mock('../src/textures/load', async importOriginal => ({
  ...await importOriginal<typeof import('../src/textures/load')>(), texture: () => new THREE.Texture(),
}))

afterEach(() => { configureEffects({}) })

it('keeps effect uniforms live and resets a shot without stale grading', () => {
  const saved = fx.uCurve.value, scatter = fx.uSkinScatter
  expect(configureEffects({ contrast: 1, shadows: .21, highlights: -.15, shadowSoftness: 0, skinScatter: 0, ao: 0, bloom: 0 })).toBe(0)
  expect(saved.toArray()).toEqual([1, .21, -.15])
  expect(scatter.value).toBe(0)
  expect(fx.uAoStrength.value).toBe(0)
  expect(fx.uBloomStrength.value).toBe(0)
  expect(configureEffects({ temperature: 10, grain: NaN })).toBe(1)
  expect(fx.uWhiteBalance.value.x).toBe(1)
  expect(fx.uGrain.value).toBe(.105)
  expect(saved.toArray()).toEqual([1.1, 0, 0])
  expect(scatter.value).toBe(1)
})

it('gives every scene a default grade, noise, reflections and atmosphere at the scale of its set', () => {
  configureEffects({}, true)
  const inside = fx.uFogDensity.value
  expect(inside).toBeGreaterThan(0)
  configureEffects({})
  const outside = fx.uFogDensity.value
  expect(outside).toBeGreaterThan(inside)
  expect(fx.uGrain.value).toBeGreaterThan(0)
  expect(fx.uReflections.value).toBeGreaterThan(0)
  configureEffects({}, false, .8)
  expect(fx.uFogDensity.value).toBeGreaterThan(outside)
  configureEffects({ fogDensity: 0, reflections: 0 }, false, .8)
  expect(fx.uFogDensity.value).toBe(0)
  expect(fx.uReflections.value).toBe(0)
})

it('releases the planar receiver even when disposed twice', () => {
  const scene = new THREE.Scene()
  const plane = new PlanarSurface(scene, 0, 0, 0, 10, 4, 0, 0xababab, .5, .15)
  expect(scene.children).toHaveLength(1)
  plane.dispose(); plane.dispose()
  expect(scene.children).toHaveLength(0)
})

it('does not capture or enable cube sampling without a ready sky', () => {
  const probe = new ReflectionProbe()
  probe.update({} as THREE.WebGLRenderer, new THREE.Scene(), new THREE.PerspectiveCamera(), new THREE.Vector3(), 1)
  expect(vehicleProbe.uVehicleCube.value).toBeNull()
  expect(coat.defines?.VEHICLE_PROBE).toBeUndefined()
  probe.dispose()
})

it('installs the deterministic PCF shadow kernel on this version of Three', () => {
  expect(THREE.ShaderChunk.shadowmap_pars_fragment).toContain('SHADOW_TAP(2., 1.)')
})

it('retains the studio rig across hour changes and restores the original outdoor lighting', () => {
  const scene = new THREE.Scene(), sky = new Sky(scene, 1024)
  const sample = () => [sky.sun.intensity, scene.environmentIntensity, ...sky.sun.position.toArray(), ...env.uHorizon.value.toArray()]
  sky.set(52.37, 10)
  const street = sample()
  sky.set(52.37, 10, true)
  const studio = sample()
  expect(sky.sun.intensity).toBeLessThan(street[0] * .6)
  expect(sky.sun.position.length()).toBeCloseTo(1)
  expect(env.uHorizon.value.b).toBeLessThan(street.at(-1)! / 2)
  sky.set(52.37, 15)
  expect(sky.sun.position.x).toBeLessThan(0)
  sky.set(52.37, 10)
  expect(sample()).toEqual(studio)
  sky.set(52.37, 10, false)
  expect(sample()).toEqual(street)
})

it('keeps the extent of fine set trim and winds every bevel towards the viewer', () => {
  for (const radius of [0, .0027]) {
    const g = chamfer(3, .015, .04, radius)
    g.computeBoundingBox()
    const size = g.boundingBox!.getSize(new THREE.Vector3())
    expect(size.toArray()).toEqual([3,Math.fround(.015),Math.fround(.04)])
    const ids = g.index!, at = (i: number) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, ids.getX(i))
    for (let i=0; i<ids.count; i+=3) {
      const a=at(i), b=at(i+1), c=at(i+2)
      expect(b.sub(a).cross(c.sub(a)).dot(a)).toBeGreaterThan(0)
    }
  }
})
