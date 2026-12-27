import * as THREE from 'three'
import { expect, it } from 'vitest'
import { layer, surf } from '../src/textures/surfaces'
import { F, Pen, metal, wallOf } from '../src/world/details/pen'
import { facade, facadeGeometry, facadeParts } from '../src/world/facade'
import { env } from '../src/world/materials'
import { FacadeBuilder, NO_BAYS } from '../src/world/shapes'

function patched() {
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof facade.onBeforeCompile>[0]
  facade.onBeforeCompile(shader, {} as THREE.WebGLRenderer)
  return shader
}

it('encodes the true edges of a lattice and its rails in both UV directions without changing worker data', () => {
  const b = new FacadeBuilder(2), pen = new Pen(b, .35).frame(8, 2, 1, 0, 7)
  pen.box(wallOf(0x513627, layer('wood')), 1, 1.038, .35, 2.45, .05, .14, F.Front | F.Sides)
  b.at(.7, .7)
  pen.box(metal(0x755832), .1, 5.2, 2.45, 2.51, 0, .15, F.Front | F.Top)
  const data = b.facades(), original = data.e.slice()
  const parts = facadeParts(data), fe = parts[0].getAttribute('fe'), uv = parts[0].getAttribute('facade')
  expect(parts).toHaveLength(2)
  expect(fe).toBe(parts[1].getAttribute('fe'))
  expect(fe.count).toBe(5 * 4)
  expect(data.e).toEqual(original)
  expect(uv.array).toBe(data.facade)
  expect(parts[0].index!.array).toBe(data.index)
  for (let i = 0; i < fe.count; i += 4) {
    const w = uv.getX(i + 1) - uv.getX(i), h = uv.getY(i + 2) - uv.getY(i)
    const u = uv.getX(i) + w * .5, v = uv.getY(i) + h * .5
    for (let j = i; j < i + 4; j++) {
      // The centre computed from a corner must agree on both triangles.
      const du = ((fe.getX(j) % 128) * 256 + fe.getZ(j)) * (fe.getX(j) >= 128 ? .0005 : -.0005)
      const dv = ((fe.getY(j) % 128) * 256 + fe.getW(j)) * (fe.getY(j) >= 128 ? .0005 : -.0005)
      expect(uv.getX(j) - du).toBeCloseTo(u, 4)
      expect(uv.getY(j) - dv).toBeCloseTo(v, 4)
    }
  }
})

it('leaves bay metadata, oversized sections, irregular shapes and opening pictures alone', () => {
  const b = new FacadeBuilder(), pen = new Pen(b, .23), steel = metal(0x7d7a74)
  b.windows(0, 0, 14, 0, 0, 12, [.4, .45, .5], 2, .3, layer('stucco'), {
    ...NO_BAYS, bays: 5, floors: 3, ground: 3.2, doorAt: 2, reveal: .23,
  })
  pen.box(steel, 0, 35, 0, .12, 0, .15, F.Front)
  pen.plate(steel, [0, 0, 2, 0, 1.5, 1, .2, 1])
  pen.opening(4, 1, 2, 0, 1.6, .05, .1)
  const data = b.facades(), g = facadeGeometry(data)
  expect(g.getAttribute('fe').array).toBe(data.e)
  expect(Array.from(data.e.slice(0, 4))).toEqual([64, 3, 115, 0])
})

it('projects the opening mask onto room surfaces and lights it through the shadowed sun only', () => {
  const { fragmentShader: frag } = patched()
  expect(frag.match(/done = opening\(/g)).toHaveLength(1)
  expect(frag).toMatch(/windowAt = p \+ walk \* s;[\s\S]*beam \*= 1\. - sash\(layer, \.5 \+ windowAt \* toUV,/)
  const start = frag.indexOf('getSunLightInfo('), end = frag.indexOf('RE_Direct(', start)
  expect(start).toBeGreaterThan(-1)
  expect(end).toBeGreaterThan(start)
  expect(frag.slice(start, end)).toMatch(/getSunShadow\([\s\S]*reflectedLight\.directDiffuse \+= gSunPatch \* directLight\.color/)
  expect(frag).not.toMatch(/totalEmissiveRadiance[^;]*gSunPatch/)
})

it('keeps local colour and relief footprints matched and reuses the existing facade samplers', () => {
  const { fragmentShader: frag, uniforms } = patched()
  expect(uniforms.uSurf).toBe(surf.uSurf)
  expect(uniforms.uSurfN).toBe(surf.uSurfN)
  expect(uniforms.uNoise).toBe(env.uNoise)
  const samplers = Array.from(frag.matchAll(/uniform\s+sampler\w+\s+(u[A-Z][^;]*);/g), m => m[1].split(/,\s*/)).flat()
  expect(samplers.sort()).toEqual(['uNoise', 'uOpen', 'uOpenT', 'uRooms', 'uShops', 'uSurf', 'uSurfN'])
  expect(frag).toContain('textureGrad(uSurfN, uv, dx * scale, dy * scale)')
  expect(frag).toContain('textureGrad(uSurf, uv, dx * scale, dy * scale)')
  expect(frag).toContain('gSlope = upright ? slope.yx : slope')
  expect(frag).toContain('reflectedLight.indirectSpecular *= (1. - gGlass) * gOcclusion')
})
