import * as THREE from 'three'
import { afterEach, expect, it, vi } from 'vitest'
import { AutoProbe } from '../src/effects/auto-probe'
import { coat, town, vehicleProbe } from '../src/meshes/vehicles/coat'

const local = vehicleProbe.uVehicleProbe.value
const probes: AutoProbe[] = []
afterEach(() => {
  for (const probe of probes.splice(0)) probe.dispose()
  vi.restoreAllMocks()
})

function setup() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 200)
  scene.environment = new THREE.Texture()
  const probe = new AutoProbe(), info = { render: { frame: 0 } }
  probes.push(probe)
  const renderer = {
    info, extensions: { has: () => true }, xr: {}, shadowMap: {},
    getRenderTarget: () => null, getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
  } as unknown as THREE.WebGLRenderer
  const capture = vi.spyOn(THREE.CubeCamera.prototype, 'update').mockImplementation(() => {})
  function draw(time: number, strength = 1, film = true, exterior = false, render = true) {
    if (render) info.render.frame++
    probe.update(renderer, scene, camera, time, strength, film, exterior, render)
  }
  return { scene, camera, capture, draw, probe }
}

const at = (x: number, z: number) => new THREE.Matrix4().makeTranslation(x, 0, z)
const body = new THREE.BoxGeometry(2, 2, 4).translate(0, 1, 0)

it('holds the same aerial subject through an overtake in a sparse review and a continuous export', () => {
  const { scene, camera, draw, capture } = setup()
  camera.fov = 30; camera.updateProjectionMatrix()
  const hero = new THREE.InstancedMesh(body, coat, 1), other = new THREE.InstancedMesh(body, coat, 1)
  scene.add(hero, other)
  const run = (sparse: boolean) => {
    capture.mockClear()
    for (let i = 0; i <= 24; i++) {
      hero.setMatrixAt(0, at(-2, -48 - i * .5))
      other.setMatrixAt(0, at(2, -56))
      draw(i / 24, 1, true, true, !sparse || i === 0 || i === 24)
    }
    expect(capture).toHaveBeenCalledTimes(sparse ? 2 : 25)
    expect(local.x).toBe(-2)
    expect(local.z).toBe(-60)
  }
  run(false); run(true)
})

it('keeps aerial vehicles reflective by apparent size and excludes all attached parts', () => {
  const { scene, camera, draw, capture } = setup()
  const group = new THREE.Group(), car = new THREE.InstancedMesh(body, coat, 1)
  group.userData.vehicleRoot = true
  group.add(car, new THREE.Mesh()); scene.add(group)
  car.setMatrixAt(0, at(0, -55))
  camera.fov = 32; camera.updateProjectionMatrix()
  draw(0)
  expect(capture).not.toHaveBeenCalled()
  capture.mockImplementation(() => { expect(group.visible).toBe(false) })
  draw(.1, 1, true, true)
  expect(capture).toHaveBeenCalledTimes(1)
  expect(group.visible).toBe(true)
  expect(local.w).toBe(1)
  camera.fov = 90; camera.updateProjectionMatrix()
  draw(.2, 1, true, true)
  expect(local.w).toBe(0)
  camera.fov = 20; camera.updateProjectionMatrix()
  car.setMatrixAt(0, at(0, -88)); draw(.3, 1, true, true)
  expect(local.w).toBeGreaterThan(0); expect(local.w).toBeLessThan(1)
  car.setMatrixAt(0, at(0, -110)); draw(.4, 1, true, true)
  expect(local.w).toBe(0)
  car.setMatrixAt(0, at(0, -55)); draw(.5, 0, true, true)
  expect(local.w).toBe(0)
  expect(capture).toHaveBeenCalledTimes(2)
})

it.each([
  { film: true, mapped: true, width: 256 },
  { film: false, mapped: true, width: 128 },
  { film: true, mapped: false, width: 128 },
])('uses one $width pixel cube for two cars (film: $film, mapped: $mapped)', ({ film, mapped, width }) => {
  const { scene, capture, draw } = setup()
  const cars = new THREE.InstancedMesh(body, coat, 2)
  cars.setMatrixAt(0, at(-2, -6)); cars.setMatrixAt(1, at(2, -6)); scene.add(cars)
  const previous = town.value
  try {
    town.value = mapped ? .92 : 0
    draw(0, 1, film)
    expect(capture).toHaveBeenCalledTimes(1)
    expect((capture.mock.contexts[0] as THREE.CubeCamera).renderTarget.width).toBe(width)
  } finally {
    town.value = previous
  }
})

it('tracks a kit vehicle and camera through their parents on every film frame', () => {
  const { scene, camera, capture, draw } = setup()
  const player = new THREE.Group(), group = new THREE.Group(), car = new THREE.InstancedMesh(body, coat, 1)
  scene.add(player, group); player.add(camera); group.add(car)
  player.position.set(80, 1, 20); group.position.set(79, 0, 14); car.setMatrixAt(0, at(1, -1))
  capture.mockImplementation(() => { expect(car.visible).toBe(false) })
  draw(0, .7)
  expect(local.toArray()).toEqual([80, 1, 13, .7])
  expect(car.visible).toBe(true)
  group.position.z++
  draw(.01)
  expect(local.z).toBe(14)
  expect(capture).toHaveBeenCalledTimes(2)
  group.visible = false
  draw(.02)
  expect(local.w).toBe(0)
  expect(group.visible).toBe(false)
})

it.each([false, true])('holds a subject across batch repacking (traffic: %s)', moving => {
  const { scene, camera, draw } = setup()
  camera.position.y = 1
  const material = moving ? coat.clone() : coat
  const cars = new THREE.InstancedMesh(body, material, 4)
  scene.add(cars)
  cars.setMatrixAt(0, at(0, 2)); cars.setMatrixAt(1, at(20, -3))
  cars.setMatrixAt(2, at(0, -12)); cars.setMatrixAt(3, at(0, -2)); cars.count = 3
  draw(0)
  expect(local.z).toBe(-12)
  cars.setMatrixAt(0, at(0, -10)); cars.setMatrixAt(1, at(0, -12.1)); cars.count = 2
  draw(.04)
  expect(local.z).toBeCloseTo(-12.1)
  cars.setMatrixAt(0, at(0, -3))
  draw(.08)
  expect(local.z).toBe(-3)
  if (moving) material.dispose()
})

it('throttles live captures, fades with distance and disables immediately', () => {
  const { scene, capture, draw, probe } = setup()
  const bike = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, 1, 1.8), coat, 1)
  bike.setMatrixAt(0, at(0, -10)); scene.add(bike)
  draw(0, 1, false); draw(.04, 1, false)
  expect(capture).toHaveBeenCalledTimes(1)
  expect(local.w).toBeGreaterThan(0)
  expect(local.w).toBeLessThan(1)
  draw(.05, 0, false)
  expect(vehicleProbe.uVehicleCube.value).toBeNull()
  draw(.06, 1, false)
  expect(capture).toHaveBeenCalledTimes(2)
  draw(.07, NaN, false)
  expect(local.w).toBe(0)
  probe.dispose(); draw(1)
  expect(capture).toHaveBeenCalledTimes(2)
})

it('restores visibility when cube capture throws', () => {
  const { scene, capture, draw } = setup()
  const car = new THREE.InstancedMesh(body, coat, 1)
  scene.add(car); car.setMatrixAt(0, at(0, -4))
  capture.mockImplementation(() => { throw new Error('capture failed') })
  expect(() => draw(0)).toThrow('capture failed')
  expect(car.visible).toBe(true)
})
