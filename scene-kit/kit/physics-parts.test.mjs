import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { materialParts } from './physics-parts.mjs'
import { physicsProfile } from './physics-profiles.mjs'
import { collisionShapes } from './physics-shapes.mjs'

const library = JSON.parse(readFileSync(new URL('./library/index.json', import.meta.url)))
const entries = new Map(library.map(entry => [entry.id, entry]))
const parts = id => {
  const entry = entries.get(id)
  return materialParts(entry, collisionShapes(entry), physicsProfile(entry))
}
const total = parts => parts.reduce((s, p) => s + p.weight, 0)
const share = (parts, ...roles) => total(parts.filter(p => roles.includes(p.role))) / total(parts)
function centre(id, axis) {
  const shapes = collisionShapes(entries.get(id)), members = parts(id)
  return members.reduce((s, p, i) => s + p.weight * shapes[i].center[axis], 0) / total(members)
}

test('every catalogue primitive has a fresh, scale-independent role and dry contact', () => {
  const materials = ['metal', 'wood', 'stone', 'ceramic', 'plastic', 'glass', 'rubber', 'cloth', 'organic']
  for (const entry of library) {
    const { id } = entry, spec = physicsProfile(entry), shapes = collisionShapes(entry)
    const members = materialParts(entry, shapes, spec), scale = .0009
    const small = materialParts(entry, collisionShapes(entry, scale), physicsProfile(entry, scale))
    assert.equal(members.length, shapes.length, id)
    assert.equal(new Set(members).size, members.length, id)
    for (const [i, p] of members.entries()) {
      const label = `${id} part ${i}`
      assert.ok(p.role && p.role !== 'body' && materials.includes(p.material), label)
      assert.ok(p.weight > 0 && Number.isFinite(p.weight), label)
      assert.ok(p.friction >= 0 && p.friction <= 1 && p.restitution >= 0 && p.restitution <= 1, label)
      assert.deepEqual({ ...small[i], weight: p.weight }, p, label)
      assert.ok(Math.abs(small[i].weight / (p.weight * scale ** 3) - 1) < 1e-10, label)
      if (members.length === 1) {
        for (const key of ['material', 'friction', 'restitution']) assert.equal(p[key], spec[key], label)
      }
    }
  }
})

test('tyres line up with the axles; glazing and sheet metal follow the car panels', () => {
  for (const entry of library.filter(e => e.kind === 'vehicle')) {
    const { id } = entry, members = parts(id)
    for (const [i, shape] of collisionShapes(entry).entries()) {
      assert.equal(members[i].role === 'wheel', shape.type === 'cylinder', id)
      if (members[i].role === 'wheel') assert.equal(members[i].material, 'rubber', id)
    }
    assert.ok(share(members, 'wheel') > .02 && share(members, 'wheel') < .38, id)
    assert.ok(Math.abs(centre(id, 0)) < 1e-8, id)
  }
  const car = parts('sedan')
  assert.deepEqual(car.slice(3, 9).map(p => p.material), ['metal', 'glass', 'metal', 'metal', 'glass', 'metal'])
  assert.equal(parts('estate')[8].material, 'glass')
  assert.ok(car[9].friction > car[0].friction && car[0].friction > car[4].friction)
  assert.ok(centre('sedan', 1) > .43 && centre('sedan', 1) < .64)
  assert.ok(share(parts('bike-cargo'), 'cargo-box') < .3)
  assert.ok(share(parts('truck-box'), 'cargo-box') < .3)
})

test('boat mass stays mostly in the hull; upperworks use their own materials', () => {
  for (const entry of library.filter(e => e.kind === 'boat')) {
    const members = parts(entry.id)
    assert.equal(members[0].material, physicsProfile(entry).material, entry.id)
    assert.ok(share(members, 'hull', 'bow', 'stern') > .6, entry.id)
  }
  assert.equal(parts('boat-canal')[3].material, 'glass')
  assert.equal(parts('boat-yacht')[4].role, 'mast')
  assert.ok(share(parts('boat-yacht'), 'mast', 'boom') < .03)
})

test('large leafy envelopes keep most of the weight in trunks and filled planters', () => {
  for (const { id, kind } of library) {
    if (kind === 'tree') {
      const members = parts(id)
      assert.ok(share(members, 'trunk') > .55, id)
      if (id !== 'tree:saguaro') assert.equal(members[1].material, 'organic', id)
    }
    if (/^(pot-|box-)/.test(id) || id === 'pots-olive' || id === 'planter') {
      const members = parts(id)
      assert.ok(share(members, 'planter', 'pot') > .8, id)
      assert.ok(members.some(p => p.role === 'foliage' && p.material === 'organic'), id)
    }
  }
  assert.ok(share(parts('tree:oak'), 'crown') > share(parts('tree:palm'), 'crown'))
  assert.ok(centre('pot-olive', 1) < .42)
})

test('animal proxies carry the bulk of their weight in the torso', () => {
  for (const { id, kind } of library) if (kind === 'animal') {
    const members = parts(id)
    assert.ok(share(members, 'torso', 'belly') > .6, id)
    assert.ok(members.every(p => p.material === 'organic'), id)
  }
})

test('light fittings, fabric and glass stay distinct from their supporting structures', () => {
  assert.deepEqual(parts('bench-slat').map(p => p.material), ['wood', 'wood', 'metal', 'metal', 'metal', 'metal'])
  assert.deepEqual(parts('stop-shelter').slice(0, 4).map(p => p.material), ['glass', 'glass', 'glass', 'metal'])
  assert.ok(parts('louvre-pyramid').slice(2).every(p => p.material === 'glass'))
  assert.ok(share(parts('signal-us'), 'post') > .6 && centre('signal-us', 0) < 1)
  assert.ok(share(parts('lamp-globe'), 'lamp') < .2)
  assert.ok(share(parts('statue-of-liberty'), 'pedestal') > .9)
  for (const id of ['street-food', 'cafe-parasol', 'cart-thela', 'fruit-stall']) {
    const members = parts(id)
    assert.ok(members.some(p => p.role === 'canopy' && p.material === 'cloth'), id)
    assert.ok(share(members, 'canopy') < .1, id)
  }
})

test('body overrides preserve zeros and mass distribution; authored geometry replaces catalogue layouts', () => {
  const entry = entries.get('sedan'), spec = physicsProfile(entry), shapes = collisionShapes(entry)
  const options = { material: 'wood', friction: 0, restitution: 0 }
  const painted = materialParts(entry, shapes, { ...spec, ...options }, options)
  assert.deepEqual(painted, parts('sedan').map(p => ({ ...p, ...options })))
  const slick = materialParts(entry, shapes, { ...spec, friction: 0 }, { friction: 0 })
  assert.deepEqual(slick, parts('sedan').map(p => ({ ...p, friction: 0 })))
  const custom = [{ type: 'box', size: [1, 2, 3] }, { type: 'ball', radius: 1 }]
  const plain = materialParts(entry, custom, spec, { shapes: custom })
  for (const p of plain) {
    for (const key of ['material', 'friction', 'restitution']) assert.equal(p[key], spec[key])
  }
  assert.equal(plain[0].weight, 6)
  assert.equal(plain[1].weight, Math.PI * (4 / 3))
  const authored = [custom[0], { ...custom[1], role: 'pad', material: 'rubber', weight: 3 }]
  const [box, pad] = materialParts(entry, authored, spec, { shapes: authored, restitution: 0 })
  assert.equal(box.weight, plain[0].weight)
  assert.equal(pad.weight, 3 * plain[1].weight)
  assert.deepEqual([pad.role, pad.material, pad.restitution], ['pad', 'rubber', 0])
  assert.ok(pad.friction > box.friction)
})

test('custom volume includes capsule caps, and supplied volumes take precedence', () => {
  const shapes = [{ type: 'cylinder', radius: 2, height: 3 }, { type: 'capsule', radius: 2, height: 3 },
    { type: 'hull', volume: .125 }, { type: 'floor', volume: 1 }, { type: 'box', size: [4, 5, 6], volume: 7, weight: 2 },
    { type: 'hull', vertices: new Float32Array([-1, 1, 1, 2, 1, 1, -1, 3, 1, -1, 1, 2]) }]
  const members = materialParts(undefined, shapes, physicsProfile())
  assert.deepEqual(members.map(p => p.weight), [12 * Math.PI, 4 * Math.PI * (3 + 8 / 3), .125, 1, 14, 6])
})
