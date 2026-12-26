import * as THREE from 'three'
import { expect, it } from 'vitest'
import { env, ground, groundLow, pavement } from '../src/world/materials'

it('patches both ground passes against the installed standard shader before fog and tone mapping', () => {
  for (const material of [ground, groundLow]) {
    const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0]
    material.onBeforeCompile(shader, {} as THREE.WebGLRenderer)
    expect(shader.uniforms.uWetness).toBe(env.uWetness)
    expect(shader.uniforms.uMirror).toBe(pavement.uMirror)
    const frag = shader.fragmentShader
    expect(frag).not.toContain('#include <roughnessmap_fragment>')
    expect(frag).not.toContain('#include <normal_fragment_maps>')
    const order = ['float pool =', 'float roughnessFactor =', 'vec3 totalDiffuse =', 'vec3 outgoingLight =', 'textureLod(uMirror', '#include <opaque_fragment>', '#include <tonemapping_fragment>']
    let previous = -1
    for (const token of order) {
      const index = frag.indexOf(token)
      expect(index, token).toBeGreaterThan(previous)
      previous = index
    }
  }
})
