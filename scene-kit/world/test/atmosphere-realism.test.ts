import * as THREE from 'three'
import { expect, it, vi } from 'vitest'
import { gradeLinear } from '../src/effects/grade'
import { env } from '../src/world/materials'
import { ridges, RIDGES } from '../src/world/ridges'
import { Sky } from '../src/world/sky'

vi.mock('../src/textures/load', async importOriginal => ({
  ...await importOriginal<typeof import('../src/textures/load')>(), texture: () => new THREE.Texture(),
}))

function rig() {
  const scene = new THREE.Scene(), sky = new Sky(scene, 256)
  const dome = sky.dome.material as THREE.ShaderMaterial
  return { scene, sky, dome, u: dome.uniforms }
}

it.each([
  ['Kyoto clear', 35.003, 16.58], ['Paris gold', 48.8572, 16.85],
  ['Amsterdam canal', 52.3687, 9.55], ['Seville noon', 37.386, 12.7],
] as const)('retains a blue horizon through the warm exterior grade in %s', (_, lat, hour) => {
  const { sky, u } = rig()
  sky.set(lat, hour)
  const h = sky.fog.color, z = env.uZenith.value
  expect(h).toEqual(env.uHorizon.value)
  // Use the original mapped-03 camera grade, before location compensation.
  const [r, g, b] = gradeLinear([h.r, h.g, h.b], [.49, 0, 1.08], [1.17, -.03, .12])
  expect(g).toBeGreaterThan(1.16 * r)
  expect(b).toBeGreaterThan(1.35 * r)
  expect(z.b / z.r).toBeGreaterThan(h.b / h.r)
  expect(z.g).toBeLessThan(h.g)
  expect(u.uFillHorizon.value.r).toBeGreaterThan(1.5 * h.r)
  expect(u.uFillZenith.value.b).toBeLessThan(z.b)
})

it('releases the clear-air correction under a deck, in twilight and in the studio', () => {
  const { scene, sky, u } = rig()
  sky.set(35.003, 16.58)
  const clear = sky.fog.color.clone(), key = sky.sun.intensity, fill = scene.environmentIntensity
  sky.direct({ overcast: .5 })
  expect(u.uClearDay.value).toBeCloseTo(.5)
  expect(sky.sun.intensity).toBeCloseTo(key / 4)
  sky.direct({ overcast: 1 })
  expect(scene.environmentIntensity).toBeCloseTo(fill * 1.3)
  expect(env.uZenith.value.g).toBeCloseTo(sky.fog.color.g * 2.45)
  function uncorrected() {
    expect(u.uClearDay.value).toBe(0)
    expect(u.uFillHorizon.value).toEqual(sky.fog.color)
    expect(u.uFillZenith.value).toEqual(env.uZenith.value)
  }
  uncorrected()
  sky.direct({ overcast: 0 })
  sky.set(52.37, 19.18)
  uncorrected()
  expect(sky.fog.color.r).toBeGreaterThan(sky.fog.color.g)
  sky.set(35.003, 16.58, true)
  uncorrected()
  sky.set(35.003, 16.58, false)
  expect(sky.fog.color).toEqual(clear)
})

it('keeps parallax and cloud lighting on the two existing textures', () => {
  const { dome, u } = rig()
  expect(u.uTime).toBe(env.uTime)
  expect(u.uNoise).toBe(env.uNoise)
  expect(u.uRidges).toBe(ridges)
  expect(dome.fragmentShader).toContain(RIDGES)
  const samplers = [...dome.fragmentShader.matchAll(/uniform sampler\w+ ([^;]+);/g)].flatMap(([, names]) => names.split(/,\s*/))
  expect(samplers.sort()).toEqual(['uClouds', 'uNoise'])
  expect(dome.fragmentShader.match(/\bcloudDensity\(/g)).toHaveLength(3) // definition, view and sunlight
  expect(dome.fragmentShader.match(/texture2D\(uClouds,/g)).toHaveLength(2)
  expect(dome.fragmentShader).toContain('cameraPosition.xz - velocity * mix(uTime, uBakeTime, uForEnv)')
  expect(dome.fragmentShader).toContain('height - cameraPosition.y')
  expect(RIDGES).toContain('cameraPosition.xz / radius')
  expect(RIDGES).not.toContain('uTime')
})

it('holds the cloud phase from the lighting change when the next draw comes later', () => {
  const { sky, u } = rig()
  sky.set(35,12); sky.tick(0)
  sky.direct({ overcast:.45 }); sky.tick(1.25)
  sky.tick(3)
  expect(u.uBakeTime.value).toBe(1.25)
  sky.set(35,13); sky.tick(4); sky.tick(7)
  expect(u.uBakeTime.value).toBe(4)
})

it('advances clouds and honours zero power without rebaking or drawing randomness', () => {
  const { scene, sky, u } = rig(), time = env.uTime.value
  const gl = {} as THREE.WebGLRenderer, target = new THREE.WebGLCubeRenderTarget(1)
  const bake = vi.spyOn(THREE.PMREMGenerator.prototype, 'fromScene').mockImplementation(() => {
    expect(u.uForEnv.value).toBe(1)
    return target
  })
  try {
    sky.set(35.003, 16.58)
    sky.bake(gl)
    const random = vi.spyOn(Math, 'random')
    try {
      for (const t of [.125, 9, 0, .125]) {
        env.uTime.value = t
        sky.direct({ keyLight: 0, skyLight: 0 })
        sky.bake(gl)
      }
      expect(random).not.toHaveBeenCalled()
    } finally { random.mockRestore() }
    expect(bake).toHaveBeenCalledTimes(1)
    expect(u.uForEnv.value).toBe(0)
    expect(scene.environment).toBe(target.texture)
    expect(scene.environmentIntensity).toBe(0)
    expect(sky.sun.intensity).toBe(0)
  } finally {
    env.uTime.value = time
    bake.mockRestore()
    target.dispose()
  }
})
