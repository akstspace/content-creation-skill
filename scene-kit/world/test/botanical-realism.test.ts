import * as THREE from 'three'
import { expect, it, vi } from 'vitest'
import { foliage, foliageDepth, plant, PLANTS } from '../src/meshes/plants'
import { treeTint } from '../src/meshes/trees'
import { cell, matOf } from '../src/meshes/trees/pictures'
import { env } from '../src/world/materials'

// Separate layers let us count stems and petals without decoding a browser atlas.
vi.mock('../src/meshes/trees/pictures', async importOriginal => ({
  ...await importOriginal<typeof import('../src/meshes/trees/pictures')>(),
  cell: (id: string) => ({
    layer: ['geranium', 'petunia', 'hosta', 'ivy', 'fern', 'leaf-ficus'].indexOf(id) + 1,
    x0: 0, y0: 0, x1: 1, y1: 1, w: .95, h: .95, base: .5, mean: new THREE.Color(.25, .36, .12),
  }),
}))

function vertices(mesh: THREE.BufferGeometry, layer: number) {
  const mat = mesh.getAttribute('mat')
  return Array.from({ length: mat.count }, (_, i) => i).filter(i => mat.getX(i) === layer)
}

it('keeps red flowers above an outer skirt of leaves in pots and window boxes at both distances', () => {
  for (const id of ['pot-flowers', 'box-red'] as const) {
    const { near, far } = plant(id)
    for (const mesh of [near, far]) {
      const red = vertices(mesh, cell('geranium').layer), green = vertices(mesh, cell('hosta').layer)
      const tint = mesh.getAttribute('tint'), sway = mesh.getAttribute('sway')
      expect(red.length).toBeGreaterThan(0)
      expect(green.length).toBeGreaterThanOrEqual(red.length)
      expect(Math.max(...red.map(i => tint.getX(i) * 4))).toBeLessThan(.5)
      expect(Math.max(...green.map(i => tint.getW(i)))).toBeLessThan(Math.max(...red.map(i => tint.getW(i))))
      expect(red.some(i => sway.getW(i) === 0)).toBe(true)
      expect(red.every(i => sway.getZ(i) === 0)).toBe(true)
      expect(Math.max(...red.map(i => sway.getW(i)))).toBeGreaterThan(Math.max(...green.map(i => sway.getW(i))))
      if (id === 'pot-flowers') expect(vertices(mesh, cell('petunia').layer).length).toBeGreaterThan(0)
    }
    expect(far.index!.count).toBeLessThan(near.index!.count / 2)
  }
})

it('seats every pot on the ground with a rigid rim and soil just below it', () => {
  for (const id of PLANTS.filter(id => id.startsWith('pot-'))) {
    const { near, far } = plant(id)
    for (const mesh of [near, far]) {
      const p = mesh.getAttribute('position'), sway = mesh.getAttribute('sway')
      const rim = vertices(mesh, matOf(id === 'pot-topiary' ? 'metal-painted' : 'plaster-worn'))
      const soil = vertices(mesh, matOf('earth'))
      const top = Math.max(...rim.map(i => p.getY(i))), level = Math.max(...soil.map(i => p.getY(i)))
      expect(Math.min(...rim.map(i => p.getY(i)))).toBe(0)
      expect(level).toBeGreaterThan(top - .04)
      expect(level).toBeLessThan(top)
      expect([...rim, ...soil].every(i => sway.getY(i) + sway.getZ(i) + sway.getW(i) === 0)).toBe(true)
      if (id === 'pot-flowers') {
        expect(top).toBeCloseTo(.3)
        expect(Math.max(...rim.map(i => Math.hypot(p.getX(i), p.getZ(i))))).toBeCloseTo(.214)
        expect(Math.max(...rim.map(i => mesh.getAttribute('uv').getX(i)))).toBe(1)
      }
    }
  }
})

it('gives open crowns woody support while keeping the clipped hedge joins still', () => {
  for (const id of ['shrub', 'shrub-loose', 'shrub-flower', 'pot-olive', 'pot-cypress'] as const) {
    const { near, far } = plant(id)
    for (const mesh of [near, far]) {
      const wood = vertices(mesh, matOf('bark')), p = mesh.getAttribute('position')
      const y = wood.map(i => p.getY(i))
      expect(Math.max(...y) - Math.min(...y)).toBeGreaterThan(.3)
      expect(wood.length).toBeLessThan(160)
    }
  }
  const { near, far } = plant('hedge-tall')
  for (const mesh of [near, far]) {
    const sway = mesh.getAttribute('sway')
    expect(vertices(mesh, matOf('hedge-face')).every(i => sway.getY(i) === 0)).toBe(true)
    expect(vertices(mesh, cell('privet').layer).some(i => sway.getW(i) > 0)).toBe(true)
  }
  const sway = near.getAttribute('sway')
  const single = vertices(near, cell('leaf-ficus').layer)
  expect(single.length).toBeGreaterThan(0)
  // Every near hedge leaf starts on its preceding spray, just above the fold.
  for (let k = 0; k < single.length; k += 9) {
    const i = single[k]
    expect(sway.getX(i)).toBe(sway.getX(i - 1))
    expect(sway.getW(i)).toBeGreaterThan(0)
    expect(sway.getW(i)).toBeLessThan(sway.getW(i - 1))
  }
})

function shader(material: THREE.Material) {
  const source = material === foliageDepth ? THREE.ShaderLib.depth : THREE.ShaderLib.standard
  const s = { ...source, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(s, {} as THREE.WebGLRenderer)
  return s
}

it('uses the stable treeTint palette for both the silhouette and its shadow, allowing custom colours', () => {
  const [eye, sun] = [shader(foliage), shader(foliageDepth)]
  const growth = (s: string) => s.slice(s.indexOf('vec2 growth()'), s.indexOf('vec3 windBlow('))
  const seed = growth(eye.vertexShader)
  expect(seed).toBe(growth(sun.vertexShader))
  expect(seed).toContain('instanceColor.rg')
  expect(seed).toContain('return vec2(0.)')
  expect(seed).not.toMatch(/gl_InstanceID|uTime|modelMatrix|cameraPosition/)
  expect(eye.vertexShader).toContain('vTint.rgb *= mix(vec3(1.), instanceColor.rgb')
  expect(eye.vertexShader).toContain('#include <begin_vertex>') // kit/paint.mjs
  expect(eye.fragmentShader).toContain('#include <lights_physical_fragment>')
  // Verify the redundancy used to recognise the palette survives GPU storage.
  for (let i = 0; i < 32; i++) {
    const [r, g, b] = Float32Array.from(treeTint(i / 32).toArray())
    const x = (r - .98) * 10, y = (g - .98) * 12.5
    expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(1.001)
    expect(Math.abs(b - (.94 - .08 * x))).toBeLessThan(.0001)
  }
  for (const s of [eye, sun]) {
    expect(s.vertexShader).toContain('sway.y * (vGrowth +')
    expect(s.vertexShader).toContain('p.y -= sway.w')
  }
})

it('uses the existing atlases for wet clay, bark relief and world-oriented leaf facets', () => {
  const { uniforms, fragmentShader: frag } = shader(foliage)
  expect(uniforms.uWetness).toBe(env.uWetness)
  expect(uniforms.uSnowCover).toBe(env.uSnowCover)
  expect(uniforms.uNoise).toBe(env.uNoise)
  const samplers = [...frag.matchAll(/uniform sampler\w+ (u[A-Z][^;]*);/g)].flatMap(m => m[1].split(/,\s*/))
  expect(samplers.sort()).toEqual(['uBake', 'uBarkDetail', 'uLeaf', 'uNoise', 'uSurf', 'uSurfN'])
  expect(frag).toContain('mat3(viewMatrix) * v')
  expect(frag).toContain('textureGrad(uBarkDetail, st')
  expect(frag).toMatch(/surfaceRough -= uWetness .*moss.*crack/)
  expect(frag).toMatch(/surfaceRough = mix\(.*clay.*uWetness/)
})
