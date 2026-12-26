import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { Leafage } from '../src/meshes/trees/leafage'
import { foliage, foliageDepth } from '../src/meshes/trees/material'
import { barkDetail, type Cell } from '../src/meshes/trees/pictures'
import { SPECS } from '../src/meshes/trees/species'
import { wood } from '../src/meshes/trees/wood'
import { env } from '../src/world/materials'

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const up = v(0, 1, 0), side = v(1, 0, 0), front = v(0, 0, 1), color = new THREE.Color(0x587540)
const cell: Cell = { x0: 0, x1: 1, y0: 0, y1: 1, base: .5, layer: 1, mean: color, w: 1, h: 1 }

describe('close vegetation', () => {
  it('bends a leaf along the rib from a point on the same triangle as the parent spray', () => {
    const g = new Leafage()
    const base = g.card({ cell, at: v(0, 1, 0), up, side, n: front, size: 1, color, ao: 1, phase: .4, branch: .02, flutter: .01 }, .12)
    const stem = g.onSpray(base, .75, .25)
    g.leaf(cell, stem, up, side, .1, front, color, 1, .2, .3, .4, .02, .01, .0025)
    const mesh = g.done(), position = mesh.getAttribute('position'), sway = mesh.getAttribute('sway')
    const at = (i: number) => new THREE.Vector3().fromBufferAttribute(position, i)
    expect(stem.distanceTo(at(0).multiplyScalar(.25).addScaledVector(at(1), .25).addScaledVector(at(3), .5))).toBeLessThan(1e-6)
    expect(at(7).distanceTo(stem)).toBeLessThan(1e-6)
    expect(at(10).z).toBeGreaterThan((at(7).z + at(13).z) / 2)
    expect(sway.getW(7)).toBeCloseTo(.0025, 4)
    expect(sway.getW(13)).toBeGreaterThan(sway.getW(7))
    expect(mesh.index!.count / 3).toBe(12)
  })

  it('anchors ceramic and soil even when the plant has wind weights', () => {
    const g = new Leafage((y) => y * .1)
    g.tube([v(0, 0, 0), v(0, .4, 0)], [.2, .22], 8, 'plaster-worn', color, { rigid: true })
    g.slab(.2, .4, .3, 0, 0, 0, 'earth', color)
    expect(g.done().getAttribute('sway').array.every((x) => x === 0)).toBe(true)
  })

  it('takes a narrow trunk without a root flare all the way into the ground', () => {
    const g = new Leafage()
    wood(g, [{ pts: [v(0, 0, 0), v(0, .5, 0), v(0, 2, 0)], r: [.06, .05, .025], phase: 0, sway: [0, 0, .01], trunk: true }],
      { ...SPECS.oleander, bark: 'bark' }, 0, 42)
    const mesh = g.done()
    expect(mesh.boundingBox!.min.y).toBeLessThan(0)
    expect(mesh.getAttribute('position').array.every(Number.isFinite)).toBe(true)
  })

  it('generates repeatable relief with distinct fissures and sparse lichen', () => {
    const a = barkDetail(), b = barkDetail()
    const data = a.image.data as Uint8Array
    expect(data.every((x, i) => x === b.image.data![i])).toBe(true)
    expect(a.wrapS).toBe(THREE.RepeatWrapping)
    expect(a.wrapT).toBe(THREE.RepeatWrapping)
    let lichen = 0, deep = 0
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 2] > 127) lichen++
      if (data[i + 3] < 192) deep++
    }
    expect(lichen).toBeGreaterThan(100)
    expect(lichen).toBeLessThan(data.length / 16)
    expect(deep).toBeGreaterThan(100)
    a.dispose(); b.dispose()
  })

  it('uses the same wind, time and deformation for foliage and its depth pass', () => {
    const shaders = [foliage, foliageDepth].map((m, i) => {
      const s = { ...(i ? THREE.ShaderLib.depth : THREE.ShaderLib.standard), uniforms: {} } as Parameters<typeof m.onBeforeCompile>[0]
      m.onBeforeCompile(s, {} as THREE.WebGLRenderer)
      expect(s.uniforms.uTime).toBe(env.uTime)
      expect(s.uniforms.uWind).toBe(env.uWind)
      expect(s.vertexShader).toContain('windBlow(position)')
      return s
    })
    expect(shaders[0].fragmentShader).toContain('textureGrad(uBarkDetail')
    const deformation = shaders.map((s) => s.vertexShader.match(/vec3 windBlow[\s\S]*?return p;/)?.[0])
    expect(deformation[0]).toBeTruthy()
    expect(deformation[0]).toBe(deformation[1])
  })
})
