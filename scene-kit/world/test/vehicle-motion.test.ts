import { describe, expect, test } from 'vitest'
import * as THREE from 'three'
import { coat, vehicle } from '../src/meshes/vehicles'
import { FX, type Hub } from '../src/meshes/vehicles/form'
import { rollingGeometry, scriptedCar, steering } from '../src/meshes/vehicles/motion'
import { Traffic } from '../src/world/traffic'

describe('vehicle rigs', () => {
  test.each([0,1])('rickshaw variant %i keeps three stationary tyre contacts, body occlusion and recessed lamps', variant => {
    const model = vehicle('tuktuk-in', variant).near
    const { geometry } = scriptedCar(model, .28, true, 1)!
    const { surf, color, hub, position } = geometry.attributes
    const patches = new Set<number>(), headlights = new Set<number>()
    let bodyPatch = false
    for (let i=0; i<position.count; i++) {
      if (surf.getX(i) === FX.flute && position.getZ(i) < -1.16) headlights.add(Math.round(position.getX(i) / .25))
      if (surf.getX(i) !== FX.shadow) continue
      expect(hub.getY(i)).toBe(0)
      expect(Math.abs(color.getX(i))).toBeLessThan(1.001)
      expect(Math.abs(color.getY(i))).toBeLessThan(1.001)
      if (surf.getZ(i) === 1) patches.add(Math.round(position.getX(i) / .54))
      else bodyPatch = true
    }
    expect(patches).toEqual(new Set([-1,0,1]))
    expect(headlights).toEqual(new Set(variant ? [-1,1] : [0]))
    expect(bodyPatch).toBe(true)
    const indices = geometry.index!.array
    const layers = Array.from(indices).filter(i => surf.getX(i) === FX.shadow).map(i => surf.getZ(i))
    expect(layers.lastIndexOf(0)).toBeLessThan(layers.indexOf(1))
  })
  test('parked and moving paint only use street reflections when the environment is bound', () => {
    const moving = new Traffic().rig(vehicle('city-ev').near, .39)!.material
    for (const material of [coat, moving]) {
      const shader = { ...THREE.ShaderLib.physical, uniforms: {} }
      material.onBeforeCompile(shader as never, {} as THREE.WebGLRenderer)
      const fragment = shader.fragmentShader
      const guard = fragment.indexOf('#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )')
      const paint = fragment.indexOf('seen.rgb *= envMapIntensity')
      expect(guard).toBeGreaterThan(0)
      expect(paint).toBeGreaterThan(guard)
      expect(fragment.indexOf('float baseStreet = seen.a *')).toBeGreaterThan(paint)
      expect(fragment.indexOf('radiance += mix(iblRadiance, seen.rgb, baseStreet)')).toBeGreaterThan(paint)
      expect(fragment.indexOf('clearcoatRadiance += mix(getIBLRadiance')).toBeGreaterThan(paint)
    }
  })

  test.each([['sedan', 4], ['bus-gb', 4], ['truck-box', 6]] as const)('%s mounts each wheel independently and preserves the parked model', (id, count) => {
    const parked = vehicle(id).near
    const hubs: Hub[] = parked.userData.hubs
    expect(hubs).toHaveLength(count)
    expect(parked.drawRange.start).toBeGreaterThan(0)
    const { geometry: car } = rollingGeometry(parked, 1)
    const { position, hub, surf } = car.attributes
    expect(car.drawRange.start).toBe(0)
    expect(position).toBe(parked.attributes.position)
    expect(parked.attributes.hub).toBeUndefined()
    expect(parked.attributes.drive).toBeUndefined()
    expect(new Set(hubs.map(h => h.centre[2])).size).toBe(2)
    expect(hubs.filter(h => h.centre[0] > 0)).toHaveLength(count / 2)
    for (const { start, end, centre: [x, r, z] } of hubs) {
      expect(hub.getX(start)).toBeCloseTo(x)
      expect(hub.getY(end - 1)).toBeCloseTo(r)
      expect(hub.getZ(start)).toBeCloseTo(z)
      let tyre = 0, caliper = 0, low = r
      for (let j = start; j < end; j++) {
        if (surf.getX(j) === FX.tyre) { tyre++; low = Math.min(low, position.getY(j)) }
        if (surf.getX(j) === FX.caliper) caliper++
      }
      expect(tyre).toBeGreaterThan(0)
      expect(low).toBeLessThan(0) // before the vertex shader flattens the contact patch
      expect(low).toBeGreaterThan(-0.016)
      if (id === 'sedan') expect(caliper).toBeGreaterThan(0)
    }
    let face = 0, rollingShadow = 0, torn = 0
    const indices = car.index!
    for (let i = 0; i < indices.count; i += 3) {
      const a = indices.getX(i), b = indices.getX(i + 1), c = indices.getX(i + 2)
      if (surf.getX(a) === FX.face && i < parked.drawRange.start) face++
      if (surf.getX(a) === FX.shadow && hub.getY(a) !== 0) rollingShadow++
      if (hub.getY(a) !== hub.getY(b) || hub.getY(a) !== hub.getY(c)) torn++
    }
    expect(face).toBeGreaterThan(0)
    expect(rollingShadow).toBe(0)
    expect(torn).toBe(0)
  })

  test('motion is per copy, reversible, and keeps the driver aboard at traffic lights', () => {
    const car = vehicle('sedan').near, a = scriptedCar(car, 0.5)!, b = scriptedCar(car, 0.55, false)!
    const state = a.geometry.attributes.drive
    expect(state.getY(0)).toBe(-1)
    expect(a.geometry.drawRange.start).toBe(car.drawRange.start)
    a.step(0.3, 0.05, 1 / 24)
    a.step(0, 0, 1 / 24)
    expect(state.getX(0)).toBeCloseTo(0.3)
    expect(state.getY(0)).toBeGreaterThan(0)
    expect(state.getW(0)).toBeGreaterThan(0)
    expect(a.geometry.drawRange.start).toBe(0)
    expect(b.geometry.attributes.drive.getX(0)).toBe(0)
    a.step(-0.3, 0, 1 / 24)
    expect(state.getX(0)).toBeCloseTo(0)
    b.step(0, .1, 1 / 24)
    expect(b.geometry.drawRange.start).toBe(car.drawRange.start)
    b.step(0, 0, 1 / 24, undefined, 2)
    expect(b.geometry.drawRange.start).toBe(0)
    expect(b.geometry.attributes.drive.getX(0)).toBe(0)
    expect(scriptedCar(car, 0.5, true)!.geometry.drawRange.start).toBe(0)
    expect(scriptedCar(new THREE.BufferGeometry(), 0.5)).toBeUndefined()
  })

  test('steering reaches the same angle at different frame rates', () => {
    function turn(fps: number) {
      let angle = 0
      for (let i = 0; i < fps; i++) angle = steering(angle, 2.6, 5 / fps, 0.5 / fps, 1 / fps)
      return angle
    }
    expect(turn(24)).toBeCloseTo(Math.atan(2.6 / 10), 4)
    expect(turn(24)).toBeCloseTo(turn(60), 6)
  })

  test('both the body and its cast shadow use the same wheel motion', () => {
    const rig = new Traffic().rig(vehicle('sedan').near, 0.4)!
    for (const [material, source] of [[rig.material, THREE.ShaderLib.physical], [rig.depth, THREE.ShaderLib.depth]] as const) {
      const s = { ...source, uniforms: {} }
      material.onBeforeCompile(s as never, {} as THREE.WebGLRenderer)
      expect(s.vertexShader).toContain('transformed.yz = rollWheel')
      expect(s.vertexShader.indexOf('mat2 rollWheel')).toBeLessThan(s.vertexShader.indexOf('transformed.yz = rollWheel'))
      expect(s.vertexShader.split('attribute vec4 surf;')).toHaveLength(2)
    }
  })
})
