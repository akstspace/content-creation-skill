import assert from 'node:assert/strict'
import test from 'node:test'
import { mapColliders } from './physics-map.mjs'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`)
function hits(boxes, x, y, z) {
  return boxes.some(({ center: [cx, cy, cz], size: [w, h, d], rotation = [0, 0, 0, 1] }) => {
    const [, q, , r] = rotation, c = 1 - 2 * q * q, s = 2 * q * r
    return Math.abs(y - cy) <= h / 2 && Math.abs((x - cx) * c - (z - cz) * s) <= w / 2 && Math.abs((z - cz) * c + (x - cx) * s) <= d / 2
  })
}

test('local wall spans become world boxes with gaps; a long span can cross the disc with both ends outside', () => {
  const walls = new Float32Array([
    -100, 0, -1, 0, 5, 1, 0, 30, 0, 5, 30, 0, 1, 0, 5,
    -1, 1, 2, 5, 4, 3, 3, 4, 4, 8,
  ])
  const world = { eye: { x: 110, z: -45 }, chunks: [{ x: 110, z: -45, walls }, { state: 'loading', x: 109, z: -46, walls }] }
  const boxes = mapColliders(world, { radius: 2 })
  assert.equal(boxes.length, 3)
  assert.ok(boxes.every(b => b.type === 'box' && b.material === 'stone' && b.id.startsWith('map:wall:')))
  assert.ok(hits(boxes, 108.5, 4.9, -45))
  assert.ok(!hits(boxes, 110, 0.1, -45))
  assert.ok(hits(boxes, 109.6, 3.9, -43.2))
  assert.ok(!hits(boxes, 109.6, 4.1, -43.2))
  const diagonal = boxes.find(b => b.rotation)
  assert.deepEqual(diagonal.center, [110.5, 2, -42])
  assert.deepEqual(diagonal.size, [5, 4, 0.2])
  close(Math.hypot(...diagonal.rotation), 1)
})

test('raised pavement is merged along both axes, with gaps for low road, parking and water cells', () => {
  const cells = Uint8Array.from([
    0, 8, 3, 3,
    0, 9, 0, 1,
    1, 8, 2, 2,
    0, 8, 0, 0,
  ])
  const chunk = { x: -12, z: 8, cells }
  const world = { frame: { chunkSize: 4 }, chunks: new Map([['tile', chunk]]) }
  const boxes = mapColliders(world, { x: -10, z: 10, radius: 4 })
  assert.equal(boxes.length, 3)
  for (const b of boxes) {
    close(b.center[1] + b.size[1] / 2, 0)
    close(b.center[1] - b.size[1] / 2, -0.12)
  }
  for (let i = 0; i < cells.length; i++) {
    const x = chunk.x + i % 4 + 0.5, z = chunk.z + Math.floor(i / 4) + 0.5
    assert.equal(hits(boxes, x, -0.01, z), ![2, 8, 9].includes(cells[i]))
    assert.equal(hits(boxes, x, 0.01, z), false)
  }
  assert.deepEqual(mapColliders(world, { x: -10.5, z: 10.5, radius: 0.2 }), [])
})

function kind(id, points, { min = [-1, 0, -1], max = [1, 2, 1], vertices, wheels, upTo = 60 } = {}) {
  const xyz = ([x, y, z]) => ({ x, y, z })
  const geo = { boundingBox: { min: xyz(min), max: xyz(max) }, userData: { hubs: wheels && Array(wheels) } }
  if (vertices) geo.attributes = { position: { array: Float32Array.from(vertices) } }
  const batch = {
    owner: 'ctile', x: Float32Array.from(points.flatMap(({ x, z }) => [x, z])),
    off: Uint8Array.from(points, p => +!!p.off), hid: Uint8Array.from(points, p => +!!p.hid),
    m: Float32Array.from(points.flatMap(({ x, y = 0, z, yaw = 0, scale: [a, b, d] = [1, 1, 1] }) => {
      const c = Math.cos(yaw), s = Math.sin(yaw)
      return [a * c, 0, -a * s, 0, 0, b, 0, 0, d * s, 0, d * c, 0, x, y, z, 1]
    })),
  }
  return { id, model: { lods: [{ geo, upTo }] }, batches: [batch] }
}
const scene = (...kinds) => ({ copies: { x: 0, z: 0, kinds: new Map(kinds.map(k => [k.id, [k]])) } })

test('settled copies use actual yaw, separate X/Y/Z scales, ground height and strike flags', () => {
  const trunk = kind('tree:oak', [{ x: 3, z: 4, scale: [1.1, 1, 0.9], yaw: Math.PI / 3, hid: true }, { x: 0, z: 0, off: true }], { max: [5, 12, 5] })
  const bin = kind('bin-wheelie', [{ x: 1, y: -0.12, z: -2, scale: [2, 2, 2], yaw: Math.PI / 2 }], { min: [0, 0, -1], max: [0.5, 1.2, 0.5] })
  const world = scene(trunk, bin, kind('postbox-us', [{ x: 2, z: 3 }], { upTo: 2 }))
  world.copies.kinds.get(bin.id).push(bin) // another material, same batch
  const boxes = mapColliders(world)
  assert.equal(boxes.length, 2)
  const [b, t] = boxes
  assert.equal(t.material, 'wood')
  close(t.size[0], 0.88); close(t.size[1], 5); close(t.size[2], 0.72)
  close(t.rotation[1], 0.5)
  assert.equal(b.material, 'plastic')
  assert.deepEqual(b.size, [1, 2.4, 3])
  close(b.center[0], 0.5); close(b.center[1], 1.08); close(b.center[2], -2.5)
  assert.equal(hits(boxes, 0, 1, 0), false)
  const copy = structuredClone(boxes)
  trunk.batches[0].off[0] = 1
  bin.batches[0].m.fill(0)
  assert.deepEqual(boxes, copy)
  assert.deepEqual(mapColliders(world), [])
})

test('parked vehicle follows the road level; ground shadow and empty air over the hood stay clear', () => {
  const car = kind('sedan', [{ x: 5, z: 0, y: -0.12, yaw: Math.PI / 2 }], {
    min: [-1.4, 0, -2.6], max: [1.4, 1.5, 2.6], wheels: 4,
    vertices: [-1.4, 0.012, -2.6, 1.4, 0.012, 2.6, -0.9, 0.3, -2.2, 0.9, 0.9, 2.2, -0.7, 1.2, -0.8, 0.7, 1.5, 1.2],
  })
  const world = scene(car), boxes = mapColliders(world)
  assert.equal(boxes.length, 2)
  assert.ok(boxes.every(b => b.material === 'metal'))
  assert.ok(hits(boxes, 3, -0.1, 0))
  assert.ok(!hits(boxes, 3, 1.2, 0))
  assert.ok(hits(boxes, 5, 1.2, 0))
  assert.ok(!hits(boxes, 5, 0.5, 1.1))
  assert.equal(mapColliders(world, { radius: 3 }).length, 1)
  car.batches[0].off[0] = 1
  assert.deepEqual(mapColliders(world), [])
})

test('a shelter remains accessible from the road and traffic can travel under signal arms', () => {
  const shelter = kind('stop-shelter', [{ x: 3, z: -1, yaw: Math.PI / 2 }])
  const signal = kind('signal-us', [{ x: -3, z: 0 }], { max: [6, 5, 1] })
  const boxes = mapColliders(scene(shelter, signal))
  assert.equal(boxes.length, 6)
  assert.ok(hits(boxes.filter(b => b.material === 'glass'), 3.66, 1.5, -1))
  assert.ok(hits(boxes, 3, 2.4, -1))
  assert.ok(hits(boxes, -3, 1, 0))
  for (let x = -2; x <= 3; x++) assert.ok(!hits(boxes, x, 1, -1))
})

test('paired hedge sight lines do not restore struck hedge sections', () => {
  const world = scene(kind('hedge-tall', [{ x: 0, z: 0, off: true }]))
  world.chunks = [{ id: 'tile', x: 0, z: 0, walls: new Float32Array([-1, 0, 1, 0, 1.9, 1, 0, -1, 0, 1.9]) }]
  assert.deepEqual(mapColliders(world), [])
})

test('detail barriers retain the openings between the two rails of a fence', () => {
  // SolidBuilder.beam: four wall quads followed by the four top corners.
  const p = [], n = []
  for (const [low, high, width] of [[0.56, 0.6, 0.04], [1.09, 1.15, 0.06]]) {
    const corners = [[0, 1], [4, 1], [4, 1 + width], [0, 1 + width]]
    for (let j = 0; j < 4; j++) {
      const [x, z] = corners[j], [u, v] = corners[(j + 1) % 4]
      p.push(x, low, z, u, low, v, u, high, v, x, high, z)
      n.push(...Array(12).fill(0))
    }
    for (const [x, z] of corners) { p.push(x, high, z); n.push(0, 1, 0) }
  }
  const attributes = { position: { array: new Float32Array(p) }, normal: { itemSize: 3, array: new Float32Array(n) }, color: { itemSize: 3 } }
  const world = { details: [{ x: 13, z: -4, group: { children: [{ geometry: { attributes } }] } }] }
  const boxes = mapColliders(world)
  assert.equal(boxes.length, 2)
  assert.ok(hits(boxes, 15, 1.12, -2.97))
  assert.ok(!hits(boxes, 15, 0.9, -2.97))
  assert.ok(hits(boxes, 15, 0.58, -2.97))
})

test('the public bulky query includes furniture and rotated cars across the edge of the disc', () => {
  const world = { level: () => -0.12, copies: { *bulky(x, z, r, furniture) {
    assert.ok(furniture && r > 6)
    yield { x: 6, z, sin: 1, cos: 0, half: [0.8, 2], top: 1.6 }
    yield { x, z: 1, sin: 0, cos: 1, half: [0.4, 0.4], top: 5 }
    yield { x: 5, z: 5, sin: 0, cos: 1, half: [0.3, 0.3], top: 0.5 }
  } } }
  const boxes = mapColliders(world, { radius: 4.5 })
  assert.equal(boxes.length, 2)
  assert.equal(boxes[0].material, 'wood')
  assert.deepEqual(boxes[1].size, [1.6, 1.6, 4])
  assert.ok(hits(boxes, 4.1, -0.1, 0))
})

test('deterministic nearest-first budget survives order changes, repeats and malformed spans', () => {
  const chunks = [-4, 4, -1, 5, 2, -2, 1, -1].map(x => ({ x, z: 0, walls: [0, -1, 0, 1, 3, 0, 0, 0, 0, 2, NaN, 1, 0, 2, 1] }))
  const boxes = mapColliders({ chunks }, { limit: 3 })
  assert.equal(boxes.length, 3)
  assert.deepEqual(boxes.map(b => Math.abs(b.center[0])), [1, 1, 2])
  assert.equal(new Set(boxes.map(b => b.id)).size, 3)
  assert.deepEqual(mapColliders({ chunks: chunks.reverse() }, { limit: 3 }), boxes)
  assert.deepEqual(mapColliders({ chunks }, { limit: 0 }), [])
  assert.deepEqual(mapColliders({ chunks }, { x: NaN }), [])
  assert.deepEqual(mapColliders(null), [])
})

test('large requests are capped at 96 metres and the nearest 1024 individual boxes', () => {
  const opt = { radius: 500, limit: 5000 }
  const walls = [97, -1, 97, 1, 5]
  const world = { chunks: [{ x: 0, z: 0, walls }] }
  assert.deepEqual(mapColliders(world, opt), [])
  for (let i = 2100; i > 0; i--) walls.push(i / 25, -1, i / 25, 1, 3)
  const boxes = mapColliders(world, opt)
  assert.equal(boxes.length, 1024)
  close(boxes.at(-1).center[0], 1024 / 25)
})
