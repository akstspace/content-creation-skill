import test from 'node:test'
import assert from 'node:assert/strict'
import { fracture } from './physics-fracture.mjs'

const axes = [0, 1, 2]
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
const minus = (a, b) => axes.map(i => a[i] - b[i])
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]
function close(actual, expected, tolerance) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should be within ${tolerance} of ${expected}`)
}

// Reconstruct from the actual float buffer in units of box dimensions.
// Edge pairing is exact: no welding, even for the thinnest plates.
function inspect({ vertices, center, volume }, size, total) {
  assert.ok(vertices instanceof Float32Array && vertices.length >= 36 && vertices.length % 9 === 0)
  assert.ok(volume > 0 && center.length === 3 && center.every(Number.isFinite))
  const points = new Map(), edges = new Set(), planes = [], moment = [0, 0, 0]
  let mass = 0
  for (let j = 0; j < vertices.length; j += 9) {
    const tri = axes.map(k => axes.map(i => vertices[j + k*3 + i] / size[i]))
    const [a, b, c] = tri, u = minus(b, a), v = minus(c, a), n = cross(u, v), d = dot(a, n)
    assert.ok(d > 0, 'non-degenerate, outward triangle')
    // Float32 edge error perturbs the cross product in proportion to edge
    // length. Leave it unnormalized to avoid amplifying error on short edges.
    const tolerance = 2e-7 * (Math.hypot(...u) + Math.hypot(...v))
    planes.push({ normal: n, offset: d, tolerance })
    mass += d / 6
    for (const i of axes) {
      moment[i] += (a[i] + b[i] + c[i]) * d / 24
      points.set(tri[i].join(), tri[i])
      const key = `${tri[i]}:${tri[(i+1) % 3]}`
      assert.ok(!edges.has(key), 'edge used once in each direction')
      edges.add(key)
    }
  }
  for (const key of edges) assert.ok(edges.has(key.split(':').reverse().join(':')), 'closed surface')
  assert.equal(points.size - edges.size / 2 + planes.length, 2, 'single genus-zero shell')
  for (const p of points.values()) {
    for (const i of axes) assert.ok(Math.abs(p[i] + center[i]/size[i]) <= .5000001, 'inside original bounds')
    for (const { normal, offset, tolerance } of planes) assert.ok(dot(p, normal) <= offset + tolerance, 'convex')
  }
  close(mass, volume / total, 2e-6 * mass)
  for (const m of moment) close(m / mass, 0, 1e-7)
  return planes.map(({ normal, offset }) => ({ normal, offset: offset + dot(normal, center.map((v, i) => v / size[i])) }))
}

function verify(options, whole) {
  const { size, count } = options, total = size[0] * size[1] * size[2]
  const pieces = fracture(options)
  assert.equal(pieces.length, count)
  close(pieces.reduce((s, p) => s + p.volume, 0) / total, whole ? whole.volume / total : 1, 1e-11)
  for (const i of axes) close(pieces.reduce((s, p) => s + p.volume * p.center[i], 0) / (size[i] * total), 0, 1e-11)
  const cells = pieces.map(p => inspect(p, size, total))
  const boundary = whole && inspect(whole, size, total)
  if (boundary) {
    for (const { center, vertices } of pieces) {
      for (let j = 0; j < vertices.length; j += 3) {
        const q = axes.map(k => (center[k] + vertices[j + k]) / size[k])
        assert.ok(boundary.every(({ normal, offset }) => dot(q, normal) <= offset + 1e-7), 'inside uncut hull')
      }
    }
  }
  // Total volume alone wouldn't detect overlap balanced by missing material.
  for (let j = 1; j <= 100; j++) {
    const q = [2, 3, 5].map(k => (j * Math.sqrt(k)) % 1 - .5)
    const contains = planes => planes.every(({ normal, offset }) => dot(q, normal) <= offset)
    assert.equal(cells.filter(contains).length, boundary && !contains(boundary) ? 0 : 1, 'probe coverage')
  }
  return pieces
}

for (const [type, height] of [['cylinder', .35], ['ball', 2], ['capsule', 5]]) {
  test(`${type}: curved members retain their hull, even for distant strikes`, () => {
    const size = [2, height, 2]
    const [whole] = fracture({ type, size, count: 1 })
    const exact = Math.PI * (type === 'cylinder' ? height : height - 2 + 4/3)
    assert.ok(whole.volume > .99 * exact && whole.volume <= exact)
    const points = [0, 1, 2].map(i => whole.vertices.filter((v, j) => j % 3 === i))
    for (const i of axes) {
      close(Math.min(...points[i]), -size[i]/2, 1e-7)
      close(Math.max(...points[i]), size[i]/2, 1e-7)
    }
    for (let i = 0; i < points[0].length; i++) {
      const vertical = type === 'cylinder' ? 0 : Math.max(0, Math.abs(points[1][i]) - (height/2 - 1))
      close(Math.hypot(points[0][i], vertical, points[2][i]), 1, 2e-7)
    }
    for (const material of ['glass','ceramic']) {
      const options = { type, size, material, count: 14, point: [40, -95, 160], seed: 56 }
      const pieces = verify(options, whole)
      assert.deepEqual(fracture(options), pieces)
      assert.notDeepEqual(fracture({ ...options, point: [0, 0, 0] }), pieces)
    }
  })
}

test('capsules with coincident equators or tiny end caps stay intact at the poles', () => {
  const options = { type: 'capsule', size: [1,1,1], count: 1 }
  assert.deepEqual(fracture(options), fracture({ ...options, type: 'ball' }))
  const size = [1e-5, 1e6, 1e-5], [whole] = fracture({ ...options, size })
  verify({ ...options, size, point: [0, 5e5, 0], material: 'glass', count: 8 }, whole)
})

test('ceramic: cracks converge beneath a side strike at the same height on a round shaft', () => {
  for (const type of ['cylinder', 'capsule']) {
    const options = { type, size: [2, 5, 2], material: 'ceramic', count: 20, seed: 38 }
    const pieces = fracture({ ...options, point: [2, 1.25, 0] })
    assert.deepEqual(fracture({ ...options, point: [4, 1.25, 0] }), pieces)
    const tips = pieces.filter(({ center, vertices }) => {
      for (let j = 0; j < vertices.length; j += 3) {
        const [x, y, z] = axes.map(i => center[i] + vertices[j + i])
        if (Math.hypot(x - 1, y - 1.25, z) < .05) return true
      }
    })
    assert.ok(tips.length >= 6 && tips.length < pieces.length - 2)
  }
})

test('plastic: a hit above a disk preserves the off-axis contact and makes closed panels', () => {
  const options = { type: 'cylinder', size: [2, .08, 2], material: 'plastic', count: 16, seed: 5 }
  const [whole] = fracture({ ...options, count: 1 })
  const pieces = verify({ ...options, point: [.45, 1, -.65] }, whole)
  assert.deepEqual(fracture({ ...options, point: [.45, 10, -.65] }), pieces)
  assert.notDeepEqual(fracture({ ...options, point: [0, 1, 0] }), pieces)
  const pair = fracture({ ...options, point: [0, 10, .95], count: 2 })
  const smaller = pair.reduce((a, b) => a.volume < b.volume ? a : b)
  assert.ok(smaller.center[2] > 0 && smaller.volume < .45 * whole.volume)
})

for (const material of ['glass','wood','stone','ceramic','plastic','metal','cloth','organic','rubber']) {
  test(`${material}: convex, watertight cells conserve volume and center of mass`, () => {
    verify({ material, size: [1.4, 2.6, .95], point: [-.45, 1.3, .15], count: 18, seed: 0 })
    verify({ material, size: [.001, 3, 5], point: [.01, -2, 3], count: 32, seed: 0xffffffff })
  })
}

test('repeatable, independent of other fractures, sensitive to seed and impact', () => {
  const size = Object.freeze([1, 2, 3]), point = Object.freeze([.1, .3, -.75])
  for (const material of ['wood', 'glass', 'stone', 'ceramic', 'plastic', 'rubber', 'cloth', 'metal', 'organic']) {
    const options = Object.freeze({ size, point, count: 11, seed: 101, material })
    const pieces = fracture(options)
    assert.notDeepEqual(fracture({ ...options, seed: 102 }), pieces)
    assert.notDeepEqual(fracture({ ...options, point: [0, 0, 0] }), pieces)
    assert.deepEqual(fracture(options), pieces)
  }
})

test('glass: radial cracks meet at the hit, with transverse breaks further out', () => {
  const size = [3, .012, 2], point = [-.34, .006, .17]
  const pieces = verify({ material: 'glass', size, point, count: 24, seed: 37 })
  const inner = pieces.filter(({ vertices, center }) => {
    for (let i = 0; i < vertices.length; i += 3) {
      if (axes.every(k => Math.abs(center[k] + vertices[i + k] - point[k]) < 1e-6)) return true
    }
  })
  assert.ok(inner.length >= 7 && inner.length < pieces.length - 5)
  assert.ok(inner.reduce((v, p) => v + p.volume, 0) < size[0]*size[1]*size[2] / 3)
})

test('glass: dense thin panes retain impact chips without oversized rim shards', () => {
  for (const [count, t, x, y, seed] of [[96,.004,0,0,37], [112,.006,-.34,.17,101], [128,.005,1.26,-1.1,42]]) {
    const size = [2.8, 2.45, t], point = [x, y, t/2]
    const options = { material: 'glass', size, point, count, seed }
    const pieces = verify(options), mean = size[0] * size[1] * t / count
    assert.deepEqual(fracture({ ...options, count: count === 128 ? 512 : count }), pieces)
    assert.ok(pieces.every(p => p.volume > .04 * mean && p.volume < 2.2 * mean))
    const chips = pieces.filter(p => p.volume < .5 * mean && Math.hypot(...minus(p.center, point)) < .5)
    assert.ok(chips.length >= 4)
    // A triangular prism has eight triangles; a rectangular sheet has twelve.
    assert.ok(pieces.filter(p => p.vertices.length === 8 * 9).length >= count / 10)
  }
})

test('wood: splinters follow the longest axis more strongly than stone', () => {
  for (const axis of axes) {
    const size = [1, 1, 1]; size[axis] = 4
    function meanLength(material) {
      const pieces = fracture({ size, material, count: 24, seed: 123 })
      return pieces.reduce((sum, { vertices }) => {
        const x = vertices.filter((v, i) => i % 3 === axis)
        return sum + Math.max(...x) - Math.min(...x)
      }, 0) / pieces.length
    }
    assert.ok(meanLength('wood') > meanLength('stone') * 1.6)
  }
})

test('stone: more small chips form near the impact', () => {
  for (const x of [-.9, .9]) {
    const point = [x, .3, 0]
    const pieces = fracture({ size: [2, 2, 2], point, material: 'stone', count: 24, seed: 31 })
    const near = pieces.filter(p => Math.hypot(...minus(p.center, point)) < .65)
    assert.ok(near.length >= 5)
    assert.ok(near.reduce((v, p) => v + p.volume, 0) / near.length < 8 / pieces.length * .65)
  }
})

test('stone: a curved face sheds small impact chips while retaining large blocks', () => {
  const options = { type: 'ball', size: [2, 2, 2], material: 'stone', count: 24, seed: 31 }
  const point = [1, 0, 0], pieces = fracture({ ...options, point })
  const [whole] = fracture({ ...options, count: 1 })
  for (const piece of pieces) inspect(piece, options.size, 8)
  const mean = pieces.reduce((v, p) => v + p.volume, 0) / options.count
  close(mean * options.count, whole.volume, 1e-11)
  const chips = pieces.filter(p => p.volume < .5 * mean && Math.hypot(...minus(p.center, point)) < .7)
  assert.ok(chips.length >= 4)
  assert.ok(pieces.some(p => p.volume > 1.4 * mean))
})

test('tear directions: cloth follows the weave through the sheet; metal shears diagonally', () => {
  const size = [1, 1, .01], count = 2
  for (const seed of [0, 23, 101]) {
    const cloth = fracture({ size, count, seed, material: 'cloth' })
    const metal = fracture({ size, count, seed, material: 'metal' })
    assert.ok(cloth.every(({ center: [x, y] }) => Math.abs(x) < .02 && Math.abs(y) > .2))
    assert.ok(metal.every(({ center: [x, y] }) => Math.min(Math.abs(x), Math.abs(y)) > .05))
  }
  for (const { center, vertices } of fracture({ size, count: 24, material: 'cloth' })) {
    close(center[2], 0, 1e-10)
    const z = vertices.filter((v, j) => j % 3 === 2)
    close(Math.max(...z) - Math.min(...z), size[2], 1e-8)
  }
})

test('small budgets, scale extremes, and invalid input', () => {
  const size = [1, 1, 1]
  assert.deepEqual(fracture({ size, count: 0 }), [])
  verify({ size, count: 1 })
  assert.deepEqual(fracture({ size, count: 64 }), fracture({ type: 'box', size, count: 32 }))
  verify({ size: [1e-5, 1e-5, 1e-5], count: 2, material: 'glass' })
  verify({ size: [1e6, 5e4, 1e-5], count: 3, material: 'metal' })
  assert.throws(() => fracture({ size: [1, 0, 1] }), /dimensions/)
  assert.throws(() => fracture({ size, point: [NaN, 1, 2] }), /point/)
  assert.throws(() => fracture({ size, count: 3.5 }), /count/)
  assert.throws(() => fracture({ size, material: 'unknown' }), /material/)
  assert.throws(() => fracture({ size, type: 'unknown' }), /type/)
})
