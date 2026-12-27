import * as THREE from 'three'
import { expect, it } from 'vitest'
import { animal, B, Herd } from '../src/meshes/animals'
import { COVER } from '../src/meshes/animals/flesh'
import { newAct, pose } from '../src/meshes/animals/moves'
import { CAT_EYE, skinOf } from '../src/meshes/animals/skin'
import { env } from '../src/world/materials'

function patchedSkin() {
  const { look } = skinOf(new THREE.Texture())
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof look.onBeforeCompile>[0]
  look.onBeforeCompile(shader, {} as THREE.WebGLRenderer)
  return shader
}

it('filters the moving coat with the existing mipmapped noise before the population fade', () => {
  const { vertexShader, fragmentShader: fs, uniforms } = patchedSkin()
  const samplers = (src: string): string[] => src.match(/uniform\s+(?:highp\s+)?sampler\w+\s+[^;]+;/g) ?? []
  expect(samplers(vertexShader)).toEqual(['uniform highp sampler2D uBones;'])
  expect(samplers(fs).filter(s => !samplers(THREE.ShaderLib.standard.fragmentShader).includes(s))).toEqual(['uniform sampler2D uNoise;'])
  expect(uniforms.uNoise).toBe(env.uNoise)
  expect(env.uNoise.value?.minFilter).toBe(THREE.LinearMipmapLinearFilter)
  const footprint = fs.indexOf('qx = dFdx(q)')
  expect(fs.lastIndexOf('texture2D(uNoise,')).toBeGreaterThan(0)
  expect(footprint).toBeGreaterThan(fs.lastIndexOf('texture2D(uNoise,'))
  expect(fs.indexOf('textureGrad(uNoise,')).toBeGreaterThan(footprint)
  const fade = fs.indexOf('if (vFade')
  expect(fade).toBeGreaterThan(fs.lastIndexOf('textureGrad(uNoise,'))
  expect(fade).toBeGreaterThan(fs.indexOf('#include <lights_physical_fragment>'))
  expect(fade).toBeLessThan(fs.indexOf('#include <lights_fragment_begin>'))
})

it('keeps the fibre direction on the posed surface and shades the eye with the attenuated light', () => {
  const { fragmentShader: fs } = patchedSkin()
  expect(fs).toContain('dFdx(-vViewPosition)')
  expect(fs).toContain('dFdy(chart)')
  expect(fs).toContain('dot(fibres.xyz, H)')
  expect(fs).toContain('material.specularColor *= featherTint')
  expect(fs).toContain('#define RE_Direct directCoat')
  expect(fs).toMatch(/directSpecular \+= l\.color \* [^;]*glint/)
  expect(fs).toContain('pow2(geometryRoughness)')
  expect(fs).toContain('lampLight(vGround, worldNormal)')
  expect(fs).not.toContain('uSunCol')
})

it('moves the cat without regenerating the tabby pattern, growth chart or material between draws', () => {
  const herd = new Herd(1), { near, far, rig } = animal('cat')
  const frame = (stride: number, distant: boolean) => {
    herd.begin()
    pose(herd.bones, 0, rig, { ...newAct(), walk: 1, stride, heading: stride, x: stride })
    herd.add('cat', 0, 0, distant)
    herd.end()
    const active = herd.group.children.filter(m => m.visible)
    expect(active).toHaveLength(1)
    const mesh = active[0] as THREE.InstancedMesh
    for (const key of ['position', 'lie', 'ink', 'hide'])
      expect(mesh.geometry.attributes[key]).toBe((distant ? far : near).attributes[key])
    return mesh.material
  }
  try {
    const skin = frame(0, false), standing = herd.bones.slice()
    expect(frame(.4, false)).toBe(skin)
    expect(herd.bones).not.toEqual(standing)
    expect(frame(.7, true)).toBe(skin)
  } finally { herd.dispose() }
})

it('retains the shaft, both vane edges and mottled coverts when the fan simplifies', () => {
  const { near, far } = animal('duck', 1)
  for (const { attributes: { lie, bone, hide } } of [near, far]) {
    const sides = new Set<number>()
    let mottled = 0
    for (let i = 0; i < hide.count; i++) {
      if (hide.getX(i) === COVER.mottled) mottled++
      if (hide.getX(i) !== COVER.vane || bone.getX(i) !== B.tail) continue
      const offset = (lie.getY(i) - hide.getW(i)) / hide.getY(i)
      sides.add(Math.sign(offset))
    }
    expect(sides).toEqual(new Set([-1, 0, 1]))
    expect(mottled).toBeGreaterThan(0)
  }
})

it.each(['cat', 'pigeon', 'duck'] as const)('%s keeps both pupils centred and positive eye coordinates towards the brow at both resolutions', id => {
  const { vertexShader } = patchedSkin()
  expect(vertexShader).toContain(id === 'cat' ? '(abs(position.xy) - vec2(.026, .253)) * 100.' : 'vLie.y = -lie.y')
  const { near, far } = animal(id)
  const pigments = new Set<string>(), bones = new Set<number>()
  for (const { attributes: { position, hide, lie, bone, ink } } of [near, far]) {
    const pupils: number[] = [], lids = new Map<number, number[]>()
    for (let i = 0; i < position.count; i++) {
      if (hide.getX(i) !== (id === 'cat' ? CAT_EYE : COVER.eye)) continue
      const side = Math.sign(position.getX(i)), y = position.getY(i)
      const u = id === 'cat' ? (Math.abs(position.getX(i)) - .026) * 100 : lie.getX(i)
      const v = id === 'cat' ? (y - .253) * 100 : -lie.getY(i)
      if (Math.hypot(u, v) < 1e-4) pupils.push(side)
      if (!lids.has(side)) lids.set(side, [Infinity, -Infinity])
      const heights = lids.get(side)!
      if (v > .5) heights[0] = Math.min(heights[0], y)
      if (v < -.5) heights[1] = Math.max(heights[1], y)
      bones.add(bone.getX(i))
      pigments.add(`${ink.getX(i)},${ink.getY(i)},${ink.getZ(i)}`)
    }
    expect(pupils.sort()).toEqual([-1, 1])
    for (const [upper, lower] of lids.values()) {
      expect(Number.isFinite(upper - lower)).toBe(true)
      expect(upper).toBeGreaterThan(lower)
    }
  }
  expect(pigments.size).toBe(1)
  expect(bones).toEqual(new Set([B.head]))
})
