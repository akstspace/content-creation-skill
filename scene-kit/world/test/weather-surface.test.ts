import * as THREE from 'three'
import { expect, it, vi } from 'vitest'
import { IMPACT_GLSL, SNOW_GLSL } from '../src/effects/weather-surface'
import { GrassField } from '../src/meshes/grass'
import { foliage, foliageDepth } from '../src/meshes/trees/material'
import { BREEZE } from '../src/meshes/trees/wind'
import { facade } from '../src/world/facade'
import { env, ground, groundLow, kerb } from '../src/world/materials'

// Construct all grass shader variants without decoding the plant atlas.
vi.mock('../src/meshes/trees/pictures', async importOriginal => ({
  ...await importOriginal<typeof import('../src/meshes/trees/pictures')>(),
  cell: () => ({ layer: 0, x0: 0, x1: 1, y0: 0, y1: 1, w: 1, h: 1, mean: new THREE.Color() }),
}))

function shader(m: THREE.Material) {
  const source = m === foliageDepth ? THREE.ShaderLib.depth : THREE.ShaderLib.standard
  const s = { ...source, uniforms: {} } as Parameters<typeof m.onBeforeCompile>[0]
  m.onBeforeCompile(s, {} as THREE.WebGLRenderer)
  return s
}

it('retains the original breeze unless direction or gusts are authored', () => {
  expect(env.uWindDirection.value).toBe(120)
  expect([env.uGusts, env.uRain, env.uSnowCover, env.uHail].map(u => u.value)).toEqual([0, 0, 0, 0])
  expect(BREEZE).toContain('if (uWindDirection == 120.) return vec2(.8660254, .5)')
  expect(BREEZE).toContain('vec2(sin(a), -cos(a))')
  expect(BREEZE).toMatch(/if \(uGusts > 0\.\)[\s\S]*return uWind \*/)
})

it('shares wind and absolute time between cloth, grass, foliage and its shadow pass', () => {
  const grass = new GrassField(.1)
  try {
    const rings = grass.mesh.children.map(c => (c as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material)
    for (const m of [facade, ...rings, foliage, foliageDepth]) {
      const { uniforms, vertexShader } = shader(m)
      for (const name of ['uTime', 'uWind', 'uWindDirection', 'uGusts'] as const) expect(uniforms[name]).toBe(env[name])
      expect(vertexShader).toContain(BREEZE)
      expect(vertexShader.match(/\bbreeze\(/g)).toHaveLength(2) // definition and call
    }
  } finally { grass.dispose() }
})

it('disturbs wet paving in world metres before lighting, even without the street mirror', () => {
  expect(IMPACT_GLSL).toContain('uTime * rate')
  expect(IMPACT_GLSL).not.toMatch(/gl_FragCoord|vGuv|cameraPosition/)
  for (const m of [ground, groundLow]) {
    const { uniforms, fragmentShader: frag } = shader(m)
    for (const name of ['uTime', 'uRain', 'uHail', 'uWetness'] as const) expect(uniforms[name]).toBe(env[name])
    expect(frag).toContain(IMPACT_GLSL)
    const active = frag.slice(frag.indexOf('vec2 ripple ='), frag.indexOf('if (damp > .001 && uHasMirror'))
    expect(active).toContain('damp > 0. && (uRain > 0. || uHail > 0.)')
    expect(active).toContain('pavementImpacts(wp, w)')
    expect(active).toMatch(/surfBend\(normal, -vViewPosition, wp, .*\+ ripple/)
    expect(frag).toMatch(/dot\(V.xz, ripple\)[\s\S]*textureLod\(uMirror,/)
  }
})

it('settles snow independently of time on both ground passes and kerb tops', () => {
  expect(SNOW_GLSL).not.toMatch(/uTime|uRain|uHail|gl_FragCoord/)
  for (const m of [ground, groundLow, kerb]) {
    const { uniforms, fragmentShader: frag } = shader(m)
    expect(uniforms.uSnowCover).toBe(env.uSnowCover)
    expect(frag).toContain(SNOW_GLSL)
    const snow = frag.slice(frag.indexOf('if (uSnowCover > 0.)'), frag.indexOf('float roughnessFactor ='))
    expect(snow).toContain('settledSnow(')
    if (m === kerb) expect(snow).toContain('vDeep')
    else {
      expect(snow).toContain('abs(vGuv.y) - .85')
      expect(snow).toContain('pool *= 1. - snow')
    }
  }
})
