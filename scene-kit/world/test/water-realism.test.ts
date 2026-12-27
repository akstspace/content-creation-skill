import * as THREE from 'three'
import { expect, it, vi } from 'vitest'
import { fx } from '../src/effects/controls'
import { IMPACT_GLSL } from '../src/effects/weather-surface'
import { layer } from '../src/textures/surfaces'
import { env } from '../src/world/materials'
import { buildShore, shoreStyle, waterEdge } from '../src/world/shore'
import { swellUniforms } from '../src/world/swell'
import { LEVEL, Mirror, lap, quay, setWaterPlace, water, waterLook } from '../src/world/water'

vi.mock('../src/textures/load', async importOriginal => ({
  ...await importOriginal<typeof import('../src/textures/load')>(), texture: () => new THREE.Texture(),
}))

function wallShader() {
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof quay.onBeforeCompile>[0]
  quay.onBeforeCompile(shader, {} as THREE.WebGLRenderer)
  return shader
}

it('continues the mapped masonry below the waterline on a change of country', () => {
  const edge = waterEdge(0, 0, 4, 0, 1)
  try {
    // The shore worker uses the granular asphalt-old surface for rough granite.
    for (const [iso, material] of [['IT', 'limestone'], ['us', 'concrete'], ['JP', 'asphalt-old'], ['nl', 'quay']] as const) {
      setWaterPlace(iso, 42)
      const { quay, lap: ribbon } = buildShore([edge], { ...shoreStyle(iso), natural: false, seed: 1, inWater: (_, z) => z > 0 })
      expect(ribbon.index.length).toBeGreaterThan(0)
      expect(lap.uniforms.uShoreLayer.value).toBe(layer(material))
      expect(quay.surf.some((v, i) => i % 4 === 0 && v === lap.uniforms.uShoreLayer.value)).toBe(true)
    }
    expect(lap.fragmentShader).toContain(`surfTone(bent, bank ? ${layer('earth')} : uShoreLayer)`)
  } finally { setWaterPlace('', 42) }
})

it('shares the refracted two-leg attenuation and the wind-aligned caustic field across receivers', () => {
  for (const { uniforms, fragmentShader } of [water, lap, wallShader()]) {
    expect(uniforms.uCaustics).toBe(fx.uCaustics)
    expect(uniforms.uWaveTurn).toBe(swellUniforms.uWaveTurn)
    expect(uniforms.uWaveTime).toBe(swellUniforms.uWaveTime)
    expect(fragmentShader).toContain('downwind(entry - uFlow * uWaveTime)')
    expect(fragmentShader).toContain('if (daylightFocus() <= 0.) return 0.')
    expect(fragmentShader.match(/\bfocusedSun\(/g)).toHaveLength(2) // definition and one evaluation
  }
  for (const { uniforms, fragmentShader } of [water, lap]) {
    expect(uniforms.uCloud).toBe(waterLook.cloud)
    expect(uniforms.uMurk.value).toBe(waterLook.murk)
    expect(fragmentShader).toContain('transmission(sunPath + exitPath)')
    expect(fragmentShader).toContain('exp(-extinction * max(path, 0.))')
  }
})

it('respects the separate waterRain override for rain and hail, even when the quay stays wet', () => {
  const wall = wallShader()
  expect(wall.uniforms.uWetness).toBe(env.uWetness)
  expect(wall.uniforms.uRain).toBe(waterLook.rain)
  expect(waterLook.rain).not.toBe(env.uRain)
  for (const { uniforms, fragmentShader } of [water, lap]) {
    expect(uniforms.uRain).toBe(waterLook.rain)
    expect(uniforms.uHail).toBe(env.uHail)
    expect(fragmentShader).toContain(IMPACT_GLSL)
    expect(fragmentShader).toContain('rainRipples(vW.xz, px)')
    const rain = fragmentShader.slice(fragmentShader.indexOf('vec3 rainRipples('), fragmentShader.indexOf('float slopeVariance('))
    expect(rain).toMatch(/if \(uRain <= 0\. \|\| px >= .*\) return vec3\(0\.\);/)
    expect(rain.match(/\bimpact\(/g)).toHaveLength(2)
    expect(rain).not.toMatch(/uWetness|uWaveTime|gl_FragCoord/)
  }
})

it('uses one filtered wave evaluation for sun and mirror, with the original sampler and tap budgets', () => {
  function samplers(shader: string) {
    return [...shader.matchAll(/uniform sampler\w+ ([^;]+);/g)].flatMap(([, names]) => names.split(/,\s*/)).sort()
  }
  const shared = ['uWaveA', 'uWaveB', 'uNoise', 'uFoam']
  const frag = water.fragmentShader
  expect(samplers(frag)).toEqual([...shared, 'uMirror', 'uMirrorZ'].sort())
  expect(samplers(lap.fragmentShader)).toEqual([...shared, 'uSurf', 'uSurfN'].sort())
  expect(frag.match(/\bwaves\(/g)).toHaveLength(2) // definition and call
  expect(frag).toContain('mirrored(vW, V, s, variance, dist)')
  expect(frag).toContain('sunGlitter(V, s, variance)')
  expect(frag).toContain('textureLod(uMirrorZ,')
  expect(frag).toContain('invRange = z >= .99999 ? 0.')
  expect(frag).toContain('for (int i = 0; i < 7; i++)')
  expect(frag.match(/textureLod\(uMirror,/g)).toHaveLength(1)
})

it('recovers near and distant reflection ranges from oblique depth with a shifted lens', () => {
  const mirror = new Mirror(320, 180, 0), camera = new THREE.PerspectiveCamera(54, 16 / 9, .1, 900)
  const gl = {
    getRenderTarget: () => null, shadowMap: {}, xr: {}, autoClear: true,
    getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    setRenderTarget() {}, clear() {}, state: { buffers: { depth: { setMask() {} } } }, render() {},
  } as unknown as THREE.WebGLRenderer
  const surface = new THREE.Vector3(4, LEVEL, -3)
  camera.setViewOffset(640, 360, 12, 4, 600, 340)
  try {
    for (const height of [.25, 3, 12]) {
      camera.position.set(1, LEVEL + height, 9); camera.lookAt(surface)
      mirror.update(gl, new THREE.Scene(), camera, [])
      expect(water.uniforms.uHasMirror.value).toBe(1)
      const m = water.uniforms.uMirrorM.value as THREE.Matrix4
      const v = camera.position.clone().sub(surface).normalize()
      const at = new THREE.Vector4(surface.x, surface.y, surface.z, 1).applyMatrix4(m)
      const to = new THREE.Vector4(-v.x, v.y, -v.z, 0).applyMatrix4(m)
      for (const distance of [.5, 6, 125]) {
        const hit = at.clone().addScaledVector(to, distance), z = hit.z / hit.w
        expect(z).toBeGreaterThan(0); expect(z).toBeLessThan(.99999)
        const inverse = (to.z - z * to.w) / Math.max(z * at.w - at.z, .00001)
        expect(inverse * distance).toBeCloseTo(1, 8)
      }
    }
  } finally { mirror.dispose() }
})
