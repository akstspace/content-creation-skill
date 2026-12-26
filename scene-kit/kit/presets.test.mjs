import test from 'node:test'
import assert from 'node:assert/strict'
import { Set as FilmSet } from './director.mjs'
import { presets } from './presets.mjs'

const stage = Object.create(FilmSet.prototype)
const take = (t, names, options) => stage.preset({ act: {} }, t, names, options).act

test('named performances have distinct, finite, ordered curves and can be sampled in any order', () => {
  const names = Object.keys(presets)
  assert.ok(names.length >= 24)
  assert.equal(new Set(names.map(n => JSON.stringify(presets[n].tracks))).size, names.length)
  const actor = { act: { mouth: .3, phone: 1 } }
  for (const name of names) {
    const { tracks, duration } = presets[name]
    for (const points of Object.values(tracks)) {
      let prev = -1
      for (const [t, value] of points) {
        assert.ok(t > prev && t >= 0 && t <= duration && Number.isFinite(value), name)
        prev = t
      }
    }
    for (const t of [duration + .5, duration / 2, -.1, .32]) {
      stage.preset(actor, t, name)
      assert.deepEqual(actor.act, { ...take(t, name), mouth: .3, phone: 1 })
      assert.ok(Object.values(actor.act).every(Number.isFinite))
    }
  }
})

test('transitions ease between end poses, preserve an exact cut at zero, and scale in local time', () => {
  const seq = ['recognition', 'resolve'], t = presets.recognition.duration
  const a = take(t, 'recognition'), b = take(0, 'resolve')
  assert.deepEqual(take(t, seq), a)
  const mid = take(t + .2, seq, { transition: .4 })
  for (const k in mid) assert.ok(Math.abs(mid[k] - (a[k] + b[k]) / 2) < 1e-8, k)
  assert.deepEqual(take(t, seq, { transition: 0 }), b)
  assert.deepEqual(take(.65, seq, { speed: 2 }), take(1.3, seq))
  assert.equal(take(1.3, seq, { intensity: .67 }).smile, take(1.3, seq).smile * .67)
})

test('near subjects bring the eyes together and distant gaze releases them', () => {
  assert.ok(take(.8, 'read').converge > .2)
  assert.ok(take(1.6, 'inspect').converge > .3)
  const seq = ['read', 'search'], end = presets.read.duration
  assert.ok(take(end+.14, seq).converge > 0)
  assert.equal(take(end+.3, seq).converge, 0)
  for (const {tracks} of Object.values(presets)) {
    const blink = tracks.blink
    if (blink?.length !== 4 || blink[1][1] !== 1) continue
    assert.equal(blink[2][1], 1)
    assert.ok(blink[2][0]-blink[1][0] >= 1/24)
  }
})

test('malformed cues are rejected before changing the actor', () => {
  const actor = { act: { smile: 1 } }
  for (const names of [[], ['listen', 'oops'], 'constructor']) assert.throws(() => stage.preset(actor, .1, names))
  for (const options of [{ speed: 0 }, { intensity: 1.2 }, { transition: -1 }]) assert.throws(() => stage.preset(actor, .1, 'agree', options))
  assert.deepEqual(actor.act, { smile: 1 })
})
