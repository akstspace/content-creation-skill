import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { mapColliders } from './physics-map.mjs'
import { collisionShapes } from './physics-shapes.mjs'

const entries = JSON.parse(readFileSync(new URL('./library/index.json', import.meta.url), 'utf8'))
const library = new Map(entries.map(q => [q.id, q]))
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`)
function hits(parts, x, y, z) {
  return parts.some(({ type, center: [cx, cy, cz], size, radius, height = 0, rotation = [0, 0, 0, 1] }) => {
    // Apply the inverse rotation to the point, including pitch and roll.
    const [a, b, c, w] = rotation, dx = x - cx, dy = y - cy, dz = z - cz
    const u = (1 - 2*(b*b + c*c))*dx + 2*(a*b + c*w)*dy + 2*(a*c - b*w)*dz
    const v = 2*(a*b - c*w)*dx + (1 - 2*(a*a + c*c))*dy + 2*(b*c + a*w)*dz
    const t = 2*(a*c + b*w)*dx + 2*(b*c - a*w)*dy + (1 - 2*(a*a + b*b))*dz
    if (type === 'box') return [u, v, t].every((n, i) => Math.abs(n) <= size[i] / 2)
    if (type === 'cylinder') return Math.abs(v) <= height / 2 && Math.hypot(u, t) <= radius
    return Math.hypot(u, t, Math.max(0, Math.abs(v) - height / 2)) <= radius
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

test('a parked car at the disc edge keeps its whole rotated shell, sloping bonnet and four horizontal tyres', () => {
  const pose = { x: 6, z: 1, y: -.12, yaw: Math.PI / 2, scale: [2, 2, 2], hid: true }
  const car = kind('sedan', [pose, pose, { x: 0, z: 1, off: true }])
  const world = scene(car)
  world.copies.kinds.get(car.id).push(car) // same batches, another material
  const parts = mapColliders(world, { z: 1, radius: 1.3 }, library)
  assert.equal(parts.length, collisionShapes(library.get(car.id)).length)
  assert.equal(new Set(parts.map(p => p.id)).size, parts.length)
  const tyres = parts.filter(p => p.type === 'cylinder')
  assert.equal(tyres.length, 4)
  assert.ok(parts.some(p => p.role === 'windscreen' && p.material === 'glass' && p.restitution === .25))
  for (const p of tyres) {
    const [x, y, z] = p.center
    assert.equal(p.material, 'rubber')
    assert.equal(p.role, 'wheel'); close(p.friction, .87)
    close(y - p.radius, -.12); close(p.radius, .66); close(p.height, .45)
    close(Math.hypot(...p.rotation), 1)
    assert.ok(hits([p], x + .5, y, z) && !hits([p], x, y, z + .3))
  }
  assert.ok(hits(parts, 2.8, 1.58, 1) && !hits(parts, 2.8, 1.68, 1))
  assert.ok(!hits(parts, 6, 0, 1) && !hits(parts, 6, 1, 3)) // sill clearance and adjacent lane
  assert.deepEqual(mapColliders(world, { z: 1, radius: 1.26 }, library), [])
  car.batches[0].off.fill(1)
  assert.deepEqual(mapColliders(world, {}, library), [])
})

test('a shorter parked variant uses its own axle positions, tyre radius and body proportions', () => {
  const van = kind('van', [{ x: 2, z: 1, y: -.12 }], { min: [-1.045, 0, -2.29], max: [1.045, 1.84, 2.29] })
  const hubs = [-.78, .78].flatMap(x => [-1.39, 1.36].map(z => ({ centre: [x, .32, z] })))
  van.model.lods[0].geo.userData.hubs = hubs
  const parts = mapColliders(scene(van), {}, library)
  for (const { centre: [x, r, z] } of hubs) assert.ok(hits(parts, 2 + x, -.11, 1 + z) && hits(parts, 2 + x, r - .12, 1 + z))
  assert.ok(hits(parts, 2, 1.65, 1) && !hits(parts, 2, 1.8, 1))
  assert.ok(hits(parts, 2, .5, 3.2) && !hits(parts, 2, .5, 3.4))
  assert.ok(!hits(parts, 2, -.08, 1))
})

test('parked bikes follow their stand lean without requesting the upright vehicle', () => {
  const bike = kind('bike-road', [{ x: 0, z: 0, yaw: Math.PI / 2 }])
  bike.model.lods[0].geo.userData.upright = () => assert.fail('must not build new geometry')
  const parts = mapColliders(scene(bike), {}, library)
  const rear = parts.find(p => p.type === 'cylinder' && p.center[0] > 0)
  close(rear.center[2], rear.radius * Math.sin(.06))
  assert.ok(hits([rear], .41, .61, .037) && !hits([rear], .41, .61, 0))
})

test('catalogue furniture, cargo beds and elevated arms preserve their openings and mounting heights', () => {
  const atOrigin = id => mapColliders(scene(kind(id, [{ x: 0, z: 0 }])), {}, library)
  const bench = atOrigin('bench-slat'), pickup = atOrigin('pickup'), cabin = atOrigin('stop-cabin')
  assert.ok(!hits(bench, 0, .2, 0) && hits(bench, 0, .43, 0) && hits(bench, 0, .71, .242))
  assert.ok(hits(pickup, 0, .71, 1.7) && !hits(pickup, 0, .9, 1.7) && hits(pickup, .9, .9, 1.7))
  assert.ok(!hits(cabin, 0, 1.6, -.9) && hits(cabin, 1, 1.6, -.9) && hits(cabin, 0, 1.6, .9))
  const signal = atOrigin('signal-us'), stairs = atOrigin('metro-entrance'), lamp = atOrigin('lamp-wall')
  assert.ok(hits(signal, 5.2, 6, -.21) && !hits(signal, 5.2, 2, -.21))
  assert.ok(!hits(stairs, 0, 1, 0) && hits(stairs, 1.043, 1, 0) && !hits(stairs, 1.043, 1.3, 0))
  assert.ok(hits(lamp, 0, 3, -.45) && !hits(lamp, 0, 1, -.45))
  const shelter = atOrigin('stop-shelter')
  assert.ok(hits(shelter.filter(p => p.material === 'glass'), 0, 1.5, .66))
  assert.ok(hits(shelter.filter(p => p.material === 'wood'), .6, .46, .33))
  assert.ok(!hits(shelter, 0, 1.5, -.6))
})

test('mapped standard assets retain the catalogue primitives even without a loaded mesh bounding box', () => {
  for (const entry of entries) {
    const { id } = entry
    if (!['street', 'vehicle', 'boat', 'tree', 'plant'].includes(entry.kind)) continue
    const copy = kind(id, [{ x: 3, z: -5, y: 1, scale: [2, 2, 2], yaw: Math.PI / 2 }])
    delete copy.model.lods[0].geo.boundingBox
    const mapped = mapColliders(scene(copy), {}, library)
    if (/^(bed-|ivy|bougainvillea-wall|reeds|litter-)/.test(id)) {
      assert.equal(mapped.length, 0, id)
      continue
    }
    const local = collisionShapes(entry, 2)
    assert.equal(mapped.length, local.length, id)
    for (const [i, p] of mapped.entries()) {
      const q = local[i], [u, v, t] = q.center
      assert.equal(p.type, q.type, id)
      close(p.center[0], 3 + t); close(p.center[1], 1 + v); close(p.center[2], -5 - u)
      close(Math.hypot(...p.rotation), 1)
      if (q.size) q.size.forEach((v, j) => close(p.size[j], v))
      else { close(p.radius, q.radius); if (q.height) close(p.height, q.height) }
    }
  }
})

test('nearest whole copies take priority by footprint; small objects fill the remaining budget deterministically', () => {
  const rack = kind('rack-bike', [{ x: 0, z: 0 }])
  const count = collisionShapes(library.get(rack.id)).length
  // The closest hoop is 0.422 m away from the copy origin.
  assert.deepEqual(mapColliders(scene(rack), { radius: .42 }, library), [])
  assert.equal(mapColliders(scene(rack), { radius: .43 }, library).length, count)
  const points = [3, 2, .6, .3, .3].map(x => ({ x, z: 0 }))
  const posts = kind('bollard-steel', points)
  const a = mapColliders(scene(rack, posts), { limit: count + 1 }, library)
  assert.equal(a.length, count + 1)
  close(a[0].center[0], .3)
  assert.ok(a.slice(1).every(p => p.id.startsWith('map:rack-bike:')))
  const b = mapColliders(scene(kind(posts.id, points.reverse()), rack), { limit: count + 1 }, library)
  assert.deepEqual(a, b)
  const small = mapColliders(scene(rack, posts), { limit: count }, library)
  assert.deepEqual(small.map(p => Math.round(p.center[0] * 10)), [3, 6, 20, 30])
  assert.deepEqual(mapColliders(scene(kind(posts.id, [{ x: 1, z: 1 }])), { radius: 1.31 }, library), [])
})

test('walls stay eligible when many nearer compounds compete for a nearly full budget', () => {
  const x = [9, 8, 7, 6, 5, 4, 3, 2, 1, 1]
  const world = scene(kind('bench-slat', x.map(x => ({ x, z: 0 }))))
  world.chunks = [{ x: 10, z: 0, walls: [0, -1, 0, 1, 4] }]
  const cost = collisionShapes(library.get('bench-slat')).length
  const parts = mapColliders(world, { limit: 2 * cost + 1 }, library)
  assert.equal(parts.length, 2 * cost + 1)
  assert.equal(new Set(parts.map(p => p.id)).size, parts.length)
  assert.ok(hits(parts, 1, .43, 0) && hits(parts, 2, .43, 0))
  assert.ok(!hits(parts, 3, .43, 0) && hits(parts, 10, .43, 0))
})

test('stretched trees have narrow round trunks; unknown and malformed entries retain off-centre mesh contacts', () => {
  const tree = kind('tree:oak', [{ x: 0, z: 0, scale: [1.1, 1, .9], yaw: Math.PI / 3 }, { x: 1, z: 2, scale: [1, 0, 1] }])
  const parts = mapColliders(scene(tree), {}, library)
  assert.equal(parts.length, 2)
  const trunk = parts.find(p => p.type === 'cylinder'), crown = parts.find(p => p.type === 'capsule')
  close(trunk.radius, .31 * .9)
  close(crown.center[1] + crown.height / 2 + crown.radius, library.get(tree.id).size[1])
  assert.ok(!hits(parts, .4, .5, 0) && hits(parts, .15, .5, 0))
  const prop = kind('extra', [{ x: 1, z: 0, yaw: Math.PI / 2 }], { min: [0, 0, -.5], max: [.5, 1, .5] })
  const fallback = mapColliders(scene(prop), {}, library)
  assert.ok(hits(fallback, 1, .5, -.4) && !hits(fallback, 1, .5, .2))
  for (const size of [[5, 2, 3], [NaN, 1, 2], null]) {
    assert.deepEqual(mapColliders(scene(prop), {}, new Map([[prop.id, { kind: 'street', size }]])), fallback)
  }
})

test('a long moored boat can enter the search with its bow; its measured base is relative to the waterline', () => {
  const boat = kind('boat-bateau', [{ x: 14.5, z: 0, y: -1.25, yaw: Math.PI / 2 }])
  const parts = mapColliders(scene(boat), { radius: 1.1 }, library)
  assert.equal(parts.length, collisionShapes(library.get(boat.id)).length)
  assert.ok(hits(parts, 1.5, -.85, 0))
  close(Math.min(...parts.map(p => p.center[1] - p.size[1] / 2)), -1.25 + library.get(boat.id).base)
})

test('settled copies use actual yaw, separate X/Y/Z scales, ground height and strike flags', () => {
  const trunk = kind('tree:oak', [{ x: 3, z: 4, scale: [1.1, 1, 0.9], yaw: Math.PI / 3, hid: true }, { x: 0, z: 0, off: true }], { max: [5, 12, 5] })
  const bin = kind('bin-wheelie', [{ x: 1, y: -0.12, z: -2, scale: [2, 2, 2], yaw: Math.PI / 2 }], { min: [0, 0, -1], max: [0.5, 1.2, 0.5] })
  const world = scene(trunk, bin, kind('postbox-us', [{ x: 2, z: 3 }], { upTo: 2 }))
  world.copies.kinds.get(bin.id).push(bin) // another material, same batch
  const boxes = mapColliders(world, {}, new Map())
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
  assert.deepEqual(mapColliders(world, {}, new Map()), [])
})

test('uncatalogued vehicle geometry excludes ground shadow and empty air over the hood', () => {
  const car = kind('sedan', [{ x: 5, z: 0, y: -0.12, yaw: Math.PI / 2 }], {
    min: [-1.4, 0, -2.6], max: [1.4, 1.5, 2.6], wheels: 4,
    vertices: [-1.4, 0.012, -2.6, 1.4, 0.012, 2.6, -0.9, 0.3, -2.2, 0.9, 0.9, 2.2, -0.7, 1.2, -0.8, 0.7, 1.5, 1.2],
  })
  const world = scene(car), boxes = mapColliders(world, {}, new Map())
  assert.equal(boxes.length, 2)
  assert.ok(boxes.every(b => b.material === 'metal'))
  assert.ok(hits(boxes, 3, -0.1, 0))
  assert.ok(!hits(boxes, 3, 1.2, 0))
  assert.ok(hits(boxes, 5, 1.2, 0))
  assert.ok(!hits(boxes, 5, 0.5, 1.1))
  assert.equal(mapColliders(world, { radius: 3 }, new Map()).length, 1)
  car.batches[0].off[0] = 1
  assert.deepEqual(mapColliders(world, {}, new Map()), [])
})

test('a shelter remains accessible from the road and traffic can travel under signal arms', () => {
  const shelter = kind('stop-shelter', [{ x: 3, z: -1, yaw: Math.PI / 2 }])
  const signal = kind('signal-us', [{ x: -3, z: 0 }], { max: [6, 5, 1] })
  const boxes = mapColliders(scene(shelter, signal), {}, library)
  assert.equal(boxes.length, collisionShapes(library.get(shelter.id)).length + collisionShapes(library.get(signal.id)).length)
  assert.ok(hits(boxes.filter(b => b.material === 'glass'), 3.66, 1.5, -1))
  assert.ok(hits(boxes, 3, 2.4, -1))
  assert.ok(hits(boxes, -3, 1, 0))
  for (let x = -2; x <= 3; x++) assert.ok(!hits(boxes, x, 1, -1))
})

test('paired hedge sight lines do not restore struck hedge sections', () => {
  const world = scene(kind('hedge-tall', [{ x: 0, z: 0, off: true }]))
  world.chunks = [{ id: 'tile', x: 0, z: 0, walls: new Float32Array([-1, 0, 1, 0, 1.9, 1, 0, -1, 0, 1.9]) }]
  assert.deepEqual(mapColliders(world, {}, library), [])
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

test('rotated, lowered bench retains seat clearance and separate metal supports', () => {
  const world = scene(kind('bench-slat', [{ x:2, y:-.12, z:0, yaw:Math.PI/2 }]))
  const parts = mapColliders(world, {}, library)
  assert.ok(parts.some(p => p.role === 'leg' && p.material === 'metal'))
  assert.ok(parts.some(p => p.role === 'seat' && p.material === 'wood'))
  assert.ok(hits(parts, 2, .3, 0) && !hits(parts, 2, 0, 0))
  assert.ok(hits(parts, 2.24, .6, 0) && !hits(parts, 1.76, .6, 0))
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
