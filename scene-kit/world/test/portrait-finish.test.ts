import * as THREE from 'three'
import { expect, it, vi } from 'vitest'
import { Figures } from '../src/people/figures'
import { FIBRE_LIGHT, LIPS, scalpFinish } from '../src/people/portrait-finish'
import { partOf, PICS } from '../src/people/shape'
import { compose, HEADS } from '../src/people/wardrobe'

// Assemble the actual material without building the pose library or loading photos.
vi.mock('../src/people/hands', () => ({
  HAND_WIDE: 1, POSES: 1,
  handSet: () => ({ count: 1, rows: 1, photo: new Float32Array(4), data: new Uint16Array(8), near: [], mid: [], far: [] }),
}))
vi.mock('../src/body/skin', () => ({ pics: { uHand: { value: null } } }))
vi.mock('../src/people/pictures', () => ({ Pics: class { uniforms = {}; bytes = 0; dispose() {} } }))

it('keeps the scalp response with the hairstyle through wardrobe and kin changes', () => {
  const alignment = new Map<string, number>()
  for (const [head, spec] of Object.entries(HEADS)) {
    const body = compose({ head, wear: 'man-shirt' })
    const packed = scalpFinish(body)
    expect(scalpFinish(compose({ head, wear: 'woman-dress', face: 3 })), head).toBe(packed)
    expect(new Uint16Array([packed])[0]).toBe(packed)
    expect(packed === 0, head).toBe(Boolean(spec.hat || body.bareScalp))
    alignment.set(head, packed & 255)
  }
  expect(alignment.size).toBeGreaterThanOrEqual(21)
  expect(alignment.get('woman-trench')!).toBeGreaterThan(alignment.get('woman-elder')!)
})

function shader() {
  const figures = new Figures(1, 1, 1, 1)
  try {
    const material = figures.near.material as THREE.Material
    const shared = figures.mid.material === material && figures.far.material === material
    const s = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0]
    material.onBeforeCompile(s, {} as THREE.WebGLRenderer)
    return { shared, vertexShader: s.vertexShader, fragmentShader: s.fragmentShader }
  } finally { figures.dispose() }
}
const { shared, vertexShader, fragmentShader: frag } = shader()

it('uses the spare position channel at every distance and keeps the existing texture budget', () => {
  expect(shared).toBe(true)
  expect(vertexShader).toContain('vec3(rest.xyz)')
  expect(vertexShader).toContain('vec2(rest.w >> 8u, rest.w & 255u)')
  const uniforms = (source: string) => Array.from(source.matchAll(/uniform\s+(?:highp\s+)?[ui]?sampler\w+\s+([^;]+);/g), m => m[1]).flatMap(names => names.split(/,\s*/))
  const builtIn = uniforms(THREE.ShaderLib.standard.fragmentShader)
  const added = uniforms(frag).filter(n => !builtIn.includes(n))
  expect(added.sort()).toEqual(['uPores', 'uIris', 'uBones', 'uHeadY', 'uHeadC', 'uClothY', 'uClothC', 'uHandPhoto'].sort())
  expect(frag.match(/textureGrad\(uIris,/g)).toHaveLength(1)
  expect(frag.match(/textureGrad\(uPores,/g)).toHaveLength(3)
})

it('uses the moving lip seam and eye aperture and leaves other head islands alone', () => {
  expect(frag).toContain(LIPS)
  expect(frag).toContain('pAt.y += (lipY - y)')
  expect(frag.indexOf('pSkin *= 1. - cavity')).toBeGreaterThan(frag.indexOf('pAt.y += (lipY - y)'))
  expect(frag.indexOf(LIPS)).toBeGreaterThan(frag.indexOf('pSkin *= 1. - cavity'))
  expect(LIPS).toContain('pLip = pSkin * rim')
  expect(LIPS).not.toMatch(/diffuseColor|uTime|gl_FragCoord/)
  for (const id of ['earR', 'earL', 'knot']) expect(partOf(id).chart[1] / PICS.head[1]).toBeGreaterThan(.84)
  expect(frag).toContain('if (e.x >= 0.')
  expect(frag).toContain('pCatch = pWet *')
  expect(frag).toContain('normal + pCornea * pWet')
})

it('separates fine relief from scattering and shades loose fibres after rain and skin masking', () => {
  expect(frag).toContain('normal = reliefNormal(')
  expect(frag).toContain('vec2 dermis = vCard + e.zw;')
  expect(frag.indexOf('pBroad = normalize')).toBeGreaterThan(frag.indexOf('normal = reliefNormal('))
  expect(frag.indexOf('dFdx(pPore)')).toBeGreaterThan(frag.indexOf('pBroad = normalize'))
  expect(frag).toContain('dot(pBroad, l.direction)')
  expect(frag).toContain('BRDF_GGX(l.direction, V, N, film)')
  expect(frag).toContain('pGloss = mix(pGloss, 1., wet)')
  expect(frag.indexOf('pNap = (1. - pSkin) * smoothstep')).toBeGreaterThan(frag.indexOf('pGloss = mix(pGloss, 1., wet)'))
  expect(frag).toContain(FIBRE_LIGHT)
  expect(FIBRE_LIGHT).toContain('l.color * nl * sheen * pSheen')
  expect(frag).toContain('pSheen * sheen * pOpen * irradiance')
  expect(THREE.ShaderChunk.lights_physical_pars_fragment).toContain('float IBLSheenBRDF(')
})
