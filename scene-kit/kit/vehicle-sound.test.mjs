import test from 'node:test'
import assert from 'node:assert/strict'
import { RATE, NOISES, sfx } from './sound.mjs'

const durations = { accelerate: 2.8, flyby: 2.4, downshift: 0.95, wetSpray: 1.25, rubberChirp: 0.23 }
function rms(samples, from, to) {
  const window = samples.subarray(Math.round(from * RATE), Math.round(to * RATE))
  return Math.sqrt(window.reduce((sum, v) => sum + v * v, 0) / window.length)
}

for (const [name, seconds] of Object.entries(durations)) {
  test(`${name}: repeatable mono cue with silent boundaries`, () => {
    const samples = sfx(name)
    assert.ok(samples instanceof Float32Array)
    assert.equal(samples.length, Math.round(seconds * RATE))
    assert.equal(samples[0], 0)
    assert.equal(samples.at(-1), 0)
    assert.ok(samples.every(v => Math.abs(v) <= 1))
    assert.ok(rms(samples, 0, seconds) > 0.01)
    sfx('whoosh')
    assert.deepEqual(NOISES[name](), samples)
  })
}

test('flyby is strongest near the 1.05 s camera crossing', () => {
  const samples = sfx('flyby')
  const crossing = rms(samples, 0.96, 1.14)
  assert.ok(crossing > 2 * rms(samples, 0.3, 0.48))
  assert.ok(crossing > 2 * rms(samples, 1.8, 1.98))
})
