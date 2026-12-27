import * as THREE from 'three'
import { expect, it } from 'vitest'
import { SNOW_GLSL } from '../src/effects/weather-surface'
import { STEEL, TEAK, enamel, plastic } from '../src/meshes/street/finishes'
import { StreetKit } from '../src/meshes/street/kit'
import { streetGlass, streetSolid } from '../src/meshes/street/material'
import { BREEZE } from '../src/meshes/trees/wind'
import { layer } from '../src/textures/surfaces'
import { env } from '../src/world/materials'

function patched(material: THREE.MeshStandardMaterial) {
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(shader, {} as THREE.WebGLRenderer)
  return shader
}

it('decodes the rounded rim on plain steel and plastic as well as layered enamel', () => {
  const { fragmentShader: frag } = patched(streetSolid)
  // int(-1 + .5) truncates to zero (asphalt). Plain finishes carry a rim too.
  expect(frag).toContain('int finish = vSurf.x > -.5 ? kl : -1;')
  expect(frag).toContain('vSurf.x - float(finish)')
  for (const f of [STEEL, plastic(0x456789), enamel(0x456789)]) {
    const geo = new StreetKit().box(.6, .3, .15, .02, f).done(false)
    const surf = geo.getAttribute('surf')
    const rim = Array.from({ length: surf.count }, (_, i) => {
      const x = surf.getX(i), base = x > -.5 ? Math.trunc(x + .5) : -1
      return { base, edge: x - base }
    })
    expect(new Set(rim.map(x => x.base))).toEqual(new Set([f.surf ? layer(f.surf) : -1]))
    expect(Math.max(...rim.map(x => x.edge))).toBeCloseTo(.4)
    expect(Math.min(...rim.map(x => x.edge))).toBeCloseTo(0)
    geo.dispose()
  }
})

it('runs timber checks along the local board at every LOD', () => {
  for (const kit of [new StreetKit(), new StreetKit(false, true), new StreetKit(true)]) {
    const geo = kit.box(1.4, .04, .1, 0, TEAK, 0, .45, .2, 0, Math.PI / 2).done(false)
    const { position, normal, extra } = geo.attributes
    const top = Array.from({ length: position.count }, (_, i) => i).filter(i => normal.getY(i) > .99)
    expect(top.length).toBeGreaterThanOrEqual(4)
    const origin = top.map(i => position.getZ(i) + extra.getX(i))
    expect(Math.max(...origin) - Math.min(...origin)).toBeCloseTo(0, 5)
    geo.dispose()
  }
  const { fragmentShader: frag } = patched(streetSolid)
  expect(frag).toContain('vec2 kp = vExtra.xy')
  expect(frag).toContain('timber ? kp * vec2(')
  expect(frag).toMatch(/float split = .*grain\.g[\s\S]*height = -.*split/)
})

it('settles snow on open ledges while keeping decals and lights visible through repaints', () => {
  const { uniforms, fragmentShader: frag } = patched(streetSolid)
  expect(uniforms.uSnowCover).toBe(env.uSnowCover)
  expect(frag).toContain(SNOW_GLSL)
  const snow = frag.slice(frag.indexOf('if (uSnowCover > 0.)'), frag.indexOf('#include <normal_fragment_begin>'))
  expect(snow).toMatch(/float ledge = .*vExposure\.x.*vExtra\.z/)
  expect(snow).toContain('ledge * settledSnow(')
  expect(snow).not.toMatch(/uTime|vExposure\.z|uRain|film/)
  expect(frag).toMatch(/kitCoatMask = weathered \? 1\. : 0\.;\s*\/\/ KIT_FINISH\s*if \(weathered\)/)
  expect(frag).toMatch(/\/\/ KIT_FINISH[\s\S]*powder\([\s\S]*metalnessFactor \*= 1\. - snow;[\s\S]*film \*= 1\. - snow;/)
})

it('uses the shared wind field for driven rain on solids and glazing', () => {
  for (const material of [streetSolid, streetGlass]) {
    const { vertexShader: vertex, uniforms } = patched(material)
    for (const name of ['uTime', 'uWind', 'uWindDirection', 'uGusts', 'uRain', 'uWetness'] as const) expect(uniforms[name]).toBe(env[name])
    expect(vertex).toContain(BREEZE)
    expect(vertex.match(/uniform float uTime\b/g)).toHaveLength(1)
    expect(vertex).toContain('breeze(own[3].xz)')
    expect(vertex).toContain('vExposure = streetExposure(transformedNormal, own)')
  }
})

it('filters relief in local metres before lighting with the existing noise and sampler budget', () => {
  const builtin = THREE.ShaderLib.standard.fragmentShader
  for (const material of [streetSolid, streetGlass]) {
    const { fragmentShader: frag, uniforms } = patched(material)
    expect(uniforms.uNoise).toBe(env.uNoise)
    const samplers = frag.match(/uniform sampler\w+ [^;]+;/g)?.filter(s => !builtin.includes(s))
    expect(samplers).toEqual(material === streetSolid
      ? ['uniform sampler2D uDecal, uNoise;', 'uniform sampler2DArray uSurf, uSurfN;']
      : ['uniform sampler2D uNoise;'])
    expect(frag.match(/texture2D\(uNoise,/g)).toHaveLength(material === streetSolid ? 4 : 2)
    expect(frag).toContain('dFdx(height)')
    expect(frag).toContain('dFdy(height)')
    expect(frag).toMatch(/fwidth\(v(Op|Pane)\)[\s\S]*normal = streetBump\(normal, -vViewPosition, height, detail\);[\s\S]*#include <lights_physical_fragment>/)
    expect(frag).toMatch(/#include <lights_physical_fragment>[\s\S]*material.specularColorBlended =[\s\S]*#include <lights_fragment_begin>/)
  }
})

it('retains the reflected light of a thin pane through straight alpha blending', () => {
  expect(streetGlass.transparent).toBe(true)
  expect(streetGlass.premultipliedAlpha).toBe(false)
  const { fragmentShader: frag } = patched(streetGlass)
  expect(frag).toContain('veil + (1. - veil) * reflection')
  expect(frag).toMatch(/outgoingLight = .*\+ glint\) \/ max\(.*diffuseColor\.a\) \+ totalEmissiveRadiance;/)
})
