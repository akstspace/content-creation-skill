// Catalog planning and report checks only; these tests never launch a browser.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { batches, checkFrame, measure } from './asset-review.mjs'

const library = JSON.parse(readFileSync(new URL('../kit/library/index.json', import.meta.url), 'utf8'))
const ids = plan => plan.flatMap(b => b.sheets.flatMap(s => s.items.map(q => q.id)))

test('one slot per catalog ID, one kind per sheet, bounded texture batches', () => {
  const plan = batches(library), files = new Set()
  assert.deepEqual(ids(plan), library.map(q => q.id))
  assert.equal(new Set(ids(plan)).size, library.length)
  for (const batch of plan) {
    const items = batch.sheets.flatMap(s => s.items)
    assert.ok(items.length <= 64)
    if (items.some(q => q.kind === 'model' || q.kind === 'landmark')) assert.ok(items.length <= 14)
    for (const { file, items } of batch.sheets) {
      assert.ok(items.length > 0 && items.length <= 24)
      assert.ok(!files.has(file)); files.add(file)
      for (const q of items) {
        assert.ok(file.startsWith(`${q.kind}-`))
        assert.equal(batch.foliage, ['tree', 'plant'].includes(q.kind))
      }
    }
  }
})

test('filters preserve catalog order, reject typos and keep colon IDs intact', () => {
  assert.deepEqual(ids(batches(library, ['vehicle'])), library.filter(q => q.kind === 'vehicle').map(q => q.id))
  assert.deepEqual(ids(batches(library, ['plant', 'tree'], ['ivy', 'tree:oak', 'ivy'])), ['tree:oak', 'ivy'])
  assert.throws(() => batches(library, ['cars']), /Unknown kind/)
  assert.throws(() => batches(library, ['animal'], ['ivy']), /No asset/)
})

test('a centered lamp can be narrow; edge, sparse, dim and empty frames are flagged', () => {
  assert.deepEqual(checkFrame({ bounds: [152, 20, 16, 216], coverage: .012, luma: 89 }), [])
  assert.deepEqual(checkFrame({ bounds: [100, 40, 220, 180], coverage: .24, luma: 135 }), ['edge', 'off-center'])
  assert.deepEqual(checkFrame({ bounds: [155, 125, 10, 6], coverage: .0005, luma: 9 }), ['small', 'sparse', 'exposure'])
  assert.deepEqual(checkFrame({ bounds: null, coverage: 0, luma: null }), ['empty'])
})

test('dark floor and shadows do not count; a pale object uses canvas coordinates and luma', () => {
  const data = new Uint8Array(4 * 3 * 4), mask = new Uint8Array(data.length)
  data.set([213, 213, 213, 255], 4)
  assert.deepEqual(measure(data, mask, 4, 3), { coverage: 0, bounds: null, luma: null })
  mask[(2 * 4 + 1) * 4 + 3] = 255
  assert.deepEqual(measure(data, mask, 4, 3), { coverage: .08333, bounds: [1, 0, 1, 1], luma: 213 })
  const empty = new Uint8Array(data.length).fill(213)
  assert.throws(() => measure(data, mask, 4, 3, empty), /No visible change/)
})

test('a single partially covered pixel at the edge still flags a clipped wire', () => {
  const mask = new Uint8Array(320 * 256 * 4), data = new Uint8Array(mask.length).fill(100)
  for (let x = 20; x < 300; x++) for (let y = 126; y < 130; y++) mask[(y * 320 + x) * 4 + 3] = 255
  assert.deepEqual(checkFrame(measure(data, mask, 320, 256)), [])
  mask[(128 * 320 + 319) * 4 + 3] = 1
  assert.deepEqual(checkFrame(measure(data, mask, 320, 256)), ['edge'])
})
