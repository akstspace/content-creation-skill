import * as THREE from 'three'
import { expect, it, vi } from 'vitest'
import { Precipitation } from '../src/effects/precipitation'

const dry = { rain: 0, snow: 0, hail: 0, wind: 1, windDirection: 90, gusts: 0, seed: 39, groundY: 3 }

function setup() {
  const scene = new THREE.Scene(), rig = new THREE.Group(), camera = new THREE.PerspectiveCamera(45, 1.5, .16, 200)
  rig.position.y = dry.groundY; rig.add(camera)
  camera.position.y = 1.6; camera.rotation.x = -.12
  const field = new Precipitation(scene)
  const mesh = () => scene.children[0] as THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>
  function draw(time: number, weather: Partial<Parameters<Precipitation['update']>[2]>) {
    field.update(camera, time, { ...dry, ...weather })
    const g = mesh().geometry, { drop, trail, appearance } = g.attributes
    return Array.from({ length: g.instanceCount }, (_, i) => ({
      x: drop.getX(i), y: drop.getY(i), z: drop.getZ(i),
      dx: trail.getX(i), dy: trail.getY(i), dz: trail.getZ(i),
      alpha: trail.getW(i), kind: appearance.getX(i), grain: appearance.getY(i),
    }))
  }
  return { scene, rig, camera, field, mesh, draw }
}

it('allocates only on demand, hides for captures, and releases a single depth-tested batch', () => {
  const { field, scene, camera, mesh } = setup()
  field.hide(); field.update(camera, 0, dry)
  expect(scene.children).toHaveLength(0)
  field.update(camera, 0, { ...dry, snow: .2 })
  const m = mesh(), geometry = vi.spyOn(m.geometry, 'dispose'), material = vi.spyOn(m.material, 'dispose')
  expect(m.material).toMatchObject({ transparent: true, depthTest: false, depthWrite: false })
  expect(m.material.fragmentShader).toContain('gl_FragCoord.z > texelFetch(tDepth')
  expect(m.material.vertexShader).toContain('applyFog(light, head)')
  expect(m.material.vertexShader).toContain('uLens.x / head.z')
  expect(m.visible).toBe(true)
  field.hide(); expect(m.visible).toBe(false)
  // Only the initial Three UUIDs need the film render-cache stream.
  const random = vi.spyOn(Math, 'random')
  try {
    field.update(camera, 4, { ...dry, rain: .3, hail: .2, seed: 0xffffffff })
    expect(random).not.toHaveBeenCalled()
  } finally { random.mockRestore() }
  expect(scene.children).toHaveLength(1); expect(mesh()).toBe(m); expect(m.visible).toBe(true)
  const paths = (m.geometry.attributes.drop as THREE.InterleavedBufferAttribute).data
  expect(paths.count).toBeLessThanOrEqual(16384)
  expect(paths.updateRanges).toEqual([{ start: 0, count: paths.stride * m.geometry.instanceCount }])
  field.update(camera, 4, dry); expect(m.visible).toBe(false)
  field.dispose(); field.dispose(); field.update(camera, 5, { ...dry, rain: 1 })
  expect(scene.children).toHaveLength(0)
  expect(geometry).toHaveBeenCalledTimes(1); expect(material).toHaveBeenCalledTimes(1)
})

it('keeps world positions through camera motion and reproduces a seeded mix after cuts and seeks', () => {
  const { rig, field, draw } = setup()
  const weather = { rain: .09, snow: .13, hail: .15, gusts: .9 }
  const before = draw(-.5, weather), xs = new Set(before.map(d => d.x))
  expect(new Set(before.map(d => d.kind))).toEqual(new Set([0, 1, 2]))
  rig.position.x = .18
  const moved = draw(-.5, weather)
  expect(moved.filter(d => xs.has(d.x)).length).toBeGreaterThan(before.length * .8)
  rig.position.set(170, 64, -40); rig.rotation.y = Math.PI / 2
  const cut = draw(123.4, weather)
  expect(cut.length).toBeGreaterThan(50)
  expect(cut.every(d => d.x < 170 && d.x > 130 && d.y > 40)).toBe(true)
  rig.position.set(0, dry.groundY, 0); rig.rotation.y = 0
  expect(draw(-.5, { ...weather, seed: 0 })[0]).not.toEqual(before[0])
  const replay = draw(-.5, weather)
  expect(replay.length).toBe(before.length)
  expect(replay.slice(0, 20)).toEqual(before.slice(0, 20))
  field.dispose()
})

it('projects rain along its actual flight over the shutter time, clockwise from -Z', () => {
  const { field, draw } = setup(), rain = .12
  const first = draw(60, { rain }), next = draw(60 + 1 / 60, { rain })
  expect(first.length).toBeGreaterThan(20)
  expect(first.every(d => d.dx < 0 && Math.abs(d.dz) < 1e-6 && d.dy > .08 && d.dy < .17)).toBe(true)
  const byGrain = new Map(first.map(d => [d.grain, d]))
  const continuous = next.filter(d => {
    const prev = byGrain.get(d.grain)
    return prev && Math.abs(prev.x - d.x - d.dx) < 1e-5 && Math.abs(prev.y - d.y - d.dy) < 1e-5
  })
  expect(continuous.length).toBeGreaterThan(first.length * .7)
  expect(draw(60, { rain, windDirection: 0 }).every(d => d.dz > 0 && d.dx === 0)).toBe(true)
  field.dispose()
})

it('matches flight and shutter under gusts and an animated bearing across skipped draws', () => {
  const { field, draw } = setup()
  function sample(t:number) {
    const a = t*.6, speed = 1+.3*Math.sin(a), x = -Math.cos(a)/.6 + .3*(a/2-Math.sin(2*a)/4)/.6
    const z = -(Math.sin(a)+.15*Math.sin(a)**2)/.6
    return draw(t,{rain:.22,wind:speed,windDirection:a*180/Math.PI,gusts:.8,drift:[x,z,.8*x,.8*z]})
  }
  const t = 602, first = sample(t-1/60), next = sample(t)
  const byGrain = new Map(first.map(d => [d.grain, d]))
  const continuous = next.filter(d => {
    const prev = byGrain.get(d.grain)
    return prev && Math.abs(prev.x - d.x - d.dx) < .001 && Math.abs(prev.z - d.z - d.dz) < .001
  })
  expect(continuous.length).toBeGreaterThan(first.length * .75)
  sample(t-1); sample(t-.3)
  expect(sample(t)).toEqual(next)
  field.dispose()
})

it('flutters in still air and gives fast hail a brief rebound above the authored floor', () => {
  const { field, draw } = setup()
  const flakes = draw(2, { snow: .16, wind: 0 })
  expect(flakes.some(d => d.dx > 0)).toBe(true); expect(flakes.some(d => d.dx < 0)).toBe(true)
  expect(flakes.every(d => d.dy > 0 && d.dy < .01 && d.y >= dry.groundY)).toBe(true)
  const stones = draw(2, { hail: .65 })
  expect(stones.every(d => d.y >= dry.groundY)).toBe(true)
  expect(stones.some(d => d.dy > .045)).toBe(true)
  expect(stones.some(d => d.dy < 0 && d.y < dry.groundY + .25)).toBe(true)
  expect(draw(2, { hail: .1, rain: .1, snow: .1, groundY: 100 })).toHaveLength(0)
  field.dispose()
})
