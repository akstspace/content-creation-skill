import test from 'node:test'
import assert from 'node:assert/strict'
import { Set as FilmSet } from './director.mjs'

test('keyframes clamp endpoints and ease independent expressions while preserving wrist frequency', () => {
  const set = Object.create(FilmSet.prototype), a = { act: { talk: .3 } }
  const curves = { smile: [[0, 0], [1, 1]], wavePhase: [[0, 0], [1, 4]] }
  set.perform(a, .25, curves)
  assert.deepEqual(a.act, { talk: .3, smile: .15625, wavePhase: 1 })
  assert.equal(set.perform(a, 2, curves).act.smile, 1)
  assert.equal(set.perform(a, -1, curves).act.smile, 0)
})

test('the greeting is identical when sampled out of order or at a different frame rate', () => {
  const set = Object.create(FilmSet.prototype), actor = { act: {} }
  const take = t => { set.preset(actor, t, 'recognition'); return { ...actor.act } }
  const hello = take(30 / 24)
  assert.equal(hello.wave, 1)
  assert.ok(hello.smile > .8)
  assert.equal(take(.34).blink, 1)
  assert.equal(take(-1).wave, 0)
  assert.deepEqual(take(75 / 60), hello)
})
