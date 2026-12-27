import * as THREE from 'three'
import { expect, it } from 'vitest'
import { layer } from '../src/textures/surfaces'
import { env, ground, groundLow, kerb, pavement } from '../src/world/materials'
import { FlatBuilder, Kind } from '../src/world/shapes'

function patched(material: THREE.MeshStandardMaterial) {
  const shader = { ...THREE.ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(shader, {} as THREE.WebGLRenderer)
  return shader
}

it('derives worn edges from the actual marking width on both sides of each paint quad', () => {
  // Flat interpolation reads one of the triangle's vertices. Every candidate
  // must give the same half-width on dashes, edge lines and crossings.
  for (const width of [.08, .13, .14, .5]) {
    const b = new FlatBuilder()
    b.quad(1, 3, 5, 6, width, [1, 1, 1], Kind.Paint)
    const { uv, index } = b.done()
    expect(index).toHaveLength(6)
    for (const i of index) expect(Math.abs(uv[2 * i + 1])).toBeCloseTo(width / 2, 6)
  }
  for (const m of [ground, groundLow]) {
    const { vertexShader, fragmentShader: frag } = patched(m)
    expect(vertexShader).toContain('vMarkHalf = abs(guv.y)')
    const paint = frag.slice(frag.indexOf('if (kind == -2)'), frag.indexOf('if (uWetness > 0.)'))
    expect(paint).toContain('vMarkHalf - abs(vGuv.y)')
    expect(paint).toContain('ribbonPixel.y')
    expect(paint).toMatch(/g = mix\(.*coat\);[\s\S]*gRough = mix\(.*coat\);/)
    expect(paint).not.toMatch(/uTime|gl_FragCoord|discard/)
  }
})

it('includes concrete slabs in wet paving, with separate drainage for the low concrete channel', () => {
  const { fragmentShader: frag } = patched(groundLow)
  expect(frag).toMatch(new RegExp(`bool blocks = [^;]*kind == ${layer('concrete')}\\b`))
  expect(frag).toContain('bool paved = asphalt || blocks')
  expect(frag).toContain(`float gutter = kind == ${layer('concrete-road')} && vGw.y <`)
  expect(frag).toMatch(/float channel = gutter \*[\s\S]*float level = basin \+ channel/)
  const porous = frag.slice(frag.indexOf('} else if (uWetness > 0.)'), frag.indexOf('diffuseColor.rgb = g;'))
  expect(porous).toContain('gRough = mix(')
  expect(porous).not.toMatch(/damp =|pool =|uMirror/)
})

it('shares filtered snow with the kerb and keeps dry compacted tracks independent of liquid water', () => {
  for (const material of [ground, groundLow, kerb]) {
    const { uniforms, fragmentShader: frag } = patched(material)
    expect(uniforms.uChips).toBe(pavement.uChips)
    expect(uniforms.uSnowCover).toBe(env.uSnowCover)
    const start = frag.indexOf('if (uSnowCover > 0.)')
    const pack = frag.slice(start, frag.indexOf('float roughnessFactor ='))
    expect(pack).toMatch(/snowClumps\((wp|vGw\.xz), patches\.rb\)/)
    expect(pack).toContain('snowCoverage(')
    expect(pack).not.toMatch(/uTime|gl_FragCoord|cameraPosition|damp\s*=/)
    if (material === kerb) {
      expect(pack).toContain('vDeep')
      expect(frag).toContain('reflectedLight.indirectSpecular *= 1. - contact')
    } else {
      expect(pack).toMatch(/gRough = mix\(.*pressure\)/)
      expect(pack).toMatch(/pool = max\(pool, damp \* pressure .*uWetness/)
      expect(pack).toContain('pool *= 1. - snow')
    }
  }
})

it('keeps one street depth and one mirror lookup, with no additional pavement samplers', () => {
  for (const m of [ground, groundLow]) {
    const { fragmentShader: frag } = patched(m)
    const source = frag.slice(frag.indexOf('precision highp sampler2DArray;'), frag.indexOf('void main()'))
    const names = [...source.matchAll(/uniform sampler\w+ ([^;]+);/g)].flatMap(match => match[1].split(/,\s*/))
    expect(names.sort()).toEqual(['uChips', 'uMirror', 'uNoise', 'uStreetDepth', 'uSurf', 'uSurfN'])
    expect(frag.match(/textureLod\(uStreetDepth,/g)).toHaveLength(1)
    expect(frag.match(/textureLod\(uMirror,/g)).toHaveLength(1)
    expect(frag).toMatch(/if \(damp > \.001 && uHasMirror > \.5[\s\S]*textureLod\(uStreetDepth,/)
  }
})
