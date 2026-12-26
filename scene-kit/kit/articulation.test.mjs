import test from 'node:test'
import assert from 'node:assert/strict'
import { articulation, envelope, mouthAt, speechAt } from './articulation.mjs'

test('empty PCM, silence and low noise stay closed', () => {
  assert.deepEqual(envelope(new Float32Array(), 8000, 25), [])
  const pcm = new Float32Array(640).fill(0.001, 320)
  assert.deepEqual(envelope(pcm, 8000, 25), [0, 0])
})

test('energy tracks both polarities across fractional and partial frames', () => {
  const pcm = Float32Array.of(0, 0, 0, -0.1, 0.1, -1, 1, -1, 0)
  const levels = envelope(pcm, 10, 4)
  assert.ok(Array.isArray(levels))
  assert.ok(levels[1] > 0 && levels[1] < 1)
  assert.deepEqual(levels, [0, levels[1], 1, 0])
})

test('sample cue-local frames, closing outside clip and envelope bounds', () => {
  const cues = [{ by: 'a', at: 1, long: 0.4, mouth: [0.2, 0.6] }]
  const sample = t => mouthAt(cues, 'a', t, 10)
  assert.deepEqual([0.99, 1, 1.1, 1.2].map(sample), [0, 0.2, 0.6, 0])
  cues[0].long = 0.1
  assert.equal(sample(1.1), 0)
})

test('overlap uses strongest matching speaker and ignores unassigned or missing audio', () => {
  const cues = [
    { at: 0, long: 1, mouth: [1] },
    { by: 'a', at: 0, long: 1, mouth: [0.7] },
    { by: 'a', at: 0, long: 1, mouth: [0.2] },
    { by: 'b', at: 0, long: 1, mouth: [0.9] },
    { by: 'c', at: 0, long: 1 }
  ]
  assert.deepEqual(['a', 'b', 'c', 'd', undefined].map(s => mouthAt(cues, s, 0, 24)), [0.7, 0.9, 0, 0, 0])
})

test('lip rounding responds to spectral balance, preserves rests and releases after the cue', () => {
  const rate = 44100
  for (const fps of [12, 24, 30, 60]) {
    const samples = Float32Array.from({ length: rate }, (_, i) => {
      const t = i / rate, hz = t < .4 ? 950 : t >= .6 ? 2300 : 0
      return .5 * Math.sin(2 * Math.PI * hz * t)
    })
    const { mouth, lipRound } = articulation(samples, rate, fps)
    assert.deepEqual(mouth, envelope(samples, rate, fps))
    assert.ok(lipRound.every((q, i) => Number.isFinite(q) && Math.abs(q) <= 1 && (mouth[i] > 0 || q === 0)))
    const cues = [{ mouth, lipRound, at: 1.3, long: 1, by: 'A' }]
    const sample = t => speechAt(cues, 'A', t, fps)
    assert.ok(sample(2.1).lipRound < -.5)
    assert.ok(sample(1.5).lipRound > .5)
    for (const t of [1.29, 1.8, 2.3]) assert.deepEqual(sample(t), { mouth: 0, lipRound: 0 })
  }
})

test('overlapping cues keep the lip shape of the strongest line, even when negative', () => {
  const cue = { by: 'a', at: 0, long: 1 }
  const cues = [{ ...cue, mouth: [.9], lipRound: [-.5] }, { ...cue, mouth: [.3], lipRound: [.7] }]
  assert.deepEqual(speechAt(cues, 'a', 0, 24), { mouth: .9, lipRound: -.5 })
  assert.deepEqual(speechAt(cues, 'b', 0, 24), { mouth: 0, lipRound: 0 })
})
