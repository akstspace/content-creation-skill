import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { reviewCatalog } from './physics-catalog-review.mjs'

const library = JSON.parse(readFileSync(new URL('../kit/library/index.json', import.meta.url)))
const entry = id => library.find(e => e.id === id)

test('solved hits, living guards and forced splits on tiny, tilted and long compounds', async () => {
  const ids = ['sparrow', 'litter-loose', 'sedan', 'stonehenge', 'golden-gate-bridge', 'canton-tower']
  const { assets, byKind, total, failures } = await reviewCatalog(ids.map(entry))
  assert.deepEqual(failures, [])
  assert.equal(total.impacts, ids.length)
  assert.equal(total.fractures, ids.length - 1)
  assert.equal(byKind.animal.living, 1)
  assert.equal(byKind.animal.fractures, 0)
  assert.equal(byKind.landmark.impacts, 3)
  for (const { impact, fracture, living } of assets) {
    assert.ok(impact.energy > 0 && impact.impulse > 0)
    if (!living) assert.equal(fracture.shards, impact.colliders + 1)
  }
})

test('a malformed proxy reports both phases and leaves the next world independent', async () => {
  const bad = { id:'bad', kind:'model', size:[0,1,1] }
  const { total, failures } = await reviewCatalog([bad, entry('crate-chest')])
  assert.equal(total.failed, 1)
  assert.equal(total.fractures, 1)
  assert.deepEqual(failures.map(f => [f.id,f.phase]), [['bad','impact'],['bad','fracture']])
})
