import * as THREE from 'three'
import { expect, it } from 'vitest'
import { hullCoat } from '../src/meshes/boats/skin'
import { coat, vehicleProbe } from '../src/meshes/vehicles/coat'
import { driverMap, otherFaces } from '../src/meshes/vehicles/driver'
import { env } from '../src/world/materials'

function patched(material: THREE.MeshPhysicalMaterial, maxTextures = 0) {
  const shader = {
    ...THREE.ShaderLib.physical, uniforms: {}, defines: maxTextures ? { MOVING: '', VEHICLE_PROBE: 1 } : {},
    numSunLightShadows: 1, numDirLightShadows: 0, numPointLightShadows: 0, numSpotLightShadows: 0,
    numSpotLightMaps: 0, numLightProbeGrids: 0, numRectAreaLights: 0,
  } as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(shader, { capabilities: { maxTextures } } as THREE.WebGLRenderer)
  return shader
}

it.each([['car', coat], ['boat', hullCoat]] as const)('%s glass attenuates the internal reflection and transmits only the remaining light', (_, material) => {
  const { fragmentShader: frag } = patched(material)
  expect(material.premultipliedAlpha).toBe(true)
  const lighting = frag.indexOf('#include <lights_fragment_begin>')
  const surface = frag.slice(frag.indexOf('#include <lights_physical_fragment>'), lighting)
  expect(surface).toContain('back = .04 * pow2(1. - cAlpha)')
  expect(surface).toContain('pow2(1. - front) * back / (1. - front * back)')
  const pane = frag.slice(frag.indexOf('float through = 1. - Fcc.r;'))
  expect(pane).toMatch(/glassPath = inversesqrt\(.*pow2\(dotNVcc\).*\);\s*cAlpha = 1\. - pow\(1\. - cAlpha, glassPath\);/)
  expect(pane).toContain('gl_FragColor.a = 1. - through * (1. - cAlpha)')
  expect(pane).toContain('totalDiffuse * (through * cAlpha) + clearcoatSpecularDirect + clearcoatSpecularIndirect')
})

it('keeps flecks and wheel spray on the panel, with only runoff following the rain clock', () => {
  const { fragmentShader: frag, uniforms } = patched(coat, 11)
  for (const name of ['uNoise', 'uTime', 'uRain', 'uWetness', 'uSnowCover'] as const) expect(uniforms[name]).toBe(env[name])
  const pigment = frag.slice(frag.indexOf('if (paint) {'), frag.indexOf('else if (fx == -1 &&'))
  expect(pigment).toContain('if (own) cb *= vPaint;')
  expect(pigment).toContain('peel = texture2D(uNoise, kp *')
  expect(pigment).toContain('splash *= mix(')
  expect(pigment).not.toMatch(/uTime|gl_FragCoord|vTravel|floor\(kp/)
  const wet = frag.slice(frag.indexOf('if (uWetness > 0.'), frag.indexOf('if (uSnowCover > 0.'))
  expect(wet).toMatch(/if \(uRain > 0\.[\s\S]*vOp\.y \+ uTime[\s\S]*drops = max\(drops, trail\)/)
  expect(wet).not.toMatch(/vPerson|cAlpha|totalEmissiveRadiance/)
})

it('keeps the portrait samplers at the probe cutoff and routes one filtered lookup to the correct lobe', () => {
  for (const count of [10, 11]) {
    const { fragmentShader: frag, uniforms } = patched(coat, count)
    expect(uniforms.uDriver).toBe(driverMap)
    expect(uniforms.uFaceB).toBe(otherFaces[0])
    expect(uniforms.uFaceC).toBe(otherFaces[1])
    expect(frag).toContain('if (vPerson >= 0.) finish = outdoorDay;')
    const names = [...frag.matchAll(/uniform\s+sampler\w+\s+([^;]+);/g)].flatMap(m => m[1].split(/,\s*/)).filter(n => /^u[A-Z]/.test(n))
    const expected = ['uSurf', 'uSurfN', 'uNoise', 'uPrint', 'uDriver', 'uFaceB', 'uFaceC']
    if (count === 11) expected.push('uVehicleCube')
    expect(names.sort()).toEqual(expected.sort())
    if (count === 10) continue
    expect(uniforms.uVehicleCube).toBe(vehicleProbe.uVehicleCube)
    expect(frag.match(/textureLod\(uVehicleCube,/g)).toHaveLength(1)
    expect(frag).toContain('max(pow2(material.roughness), rayFootprint)')
    expect(frag).toContain('if (!glossy) weight *= bareMetal')
    expect(frag).toMatch(/if \(glossy\) clearcoatRadiance = mix\(clearcoatRadiance, localLight, weight\);\s*else radiance = mix\(radiance, localLight, weight\);/)
  }
})

it('keeps lamp optics reflective while only powered projectors get directional emission', () => {
  const { fragmentShader: frag } = patched(coat, 11)
  expect(frag).toMatch(/else if \(fx == -15\) \{[^}]*cCoat = 1\./)
  expect(frag).toContain('float lowBeam = max(uNight, .38 * uWetness)')
  expect(frag).toMatch(/vBrake >= 0\. && fx == -15\).*lowBeam.*pow4\(lampCos\)/)
  expect(frag).toContain('computeSpecularOcclusion(saturate(dot(geometryNormal, geometryViewDir))')
})
