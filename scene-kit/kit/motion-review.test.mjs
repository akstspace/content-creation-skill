import assert from 'node:assert/strict'
import test from 'node:test'
import { analyze, measurements } from './motion-review.mjs'

const review = (deltas, options) => analyze(deltas.map((delta, i) => ({ delta, time: i / 10 })), { fps: 10, ...options })

test('parses ffmpeg metadata, preserving presentation times', () => {
  const text = `frame:0    pts:0  pts_time:0
lavfi.signalstats.YDIF=0
frame:1    pts:7  pts_time:0.07
lavfi.signalstats.YDIF=1.75\n`
  assert.deepEqual(measurements(text), [{ time: 0, delta: 0 }, { time: 0.07, delta: 1.75 }])
  assert.throws(() => measurements(text.replace('frame:1', 'frame:2')))
  assert.throws(() => measurements(text + 'frame:2 pts:8 pts_time:0.08'))
})

test('isolated jump versus sustained fast motion and minor fluctuations', () => {
  assert.deepEqual(review([0, 2, 2, 15, 2, 2, 2]), [{ type: 'jump', frame: 3, time: 0.3, delta: 15, baseline: 2 }])
  assert.deepEqual(review([0, 10, 12, 14, 11, 12]), [])
  assert.deepEqual(review([0, 0.2, 0.2, 3, 0.2]), [])
})

test('planned cuts tolerate a frame of rounding but preserve other jumps', () => {
  const events = review([0, 1, 1, 45, 1, 1, 23, 1, 1], { cuts: [0.4] })
  assert.deepEqual(events.map(e => e.frame), [6])
})

test('counts held frames once, including first and last display intervals', () => {
  assert.deepEqual(review([0, 0, 0.1, 0, 0, 2, 0, 0, 0, 0]), [
    { type: 'freeze', frame: 0, time: 0, end: 0.5, frames: 5 },
    { type: 'freeze', frame: 5, time: 0.5, end: 1, frames: 5 }
  ])
  assert.deepEqual(review([0, 0, 0, 0]), [])
  assert.deepEqual(review([0, 0, 0, 0, 0, 0], { cuts: [0.3] }), [])
})

test('uses elapsed timestamps and configurable freeze threshold', () => {
  const rows = [0, 0.1, 0.35, 0.6].map((time, i) => ({ time, delta: i === 3 ? 2 : 0 }))
  assert.equal(analyze(rows, { fps: 10 })[0].end, 0.6)
  assert.deepEqual(analyze(rows, { fps: 10, freeze: 0.7 }), [])
})

test('invalid settings fail early', () => {
  for (const options of [{ fps: 0 }, { freeze: NaN }, { cuts: [-1] }]) assert.throws(() => review([], options))
})

// Small synthetic 32x32 luma planes, independent of codecs and media tools.
function local(count, paint, cuts = []) {
  const luma = new Uint8Array(count * 1024).fill(100)
  for (let i = 0; i < count; i++) paint(luma.subarray(i * 1024, (i + 1) * 1024), i)
  return review(Array(count).fill(1), { luma, cuts })
}
function alternating(frame, i) {
  const change = i % 2 ? 10 : -10
  frame[0] += change
  frame[1] -= change
  frame[32] -= change
  frame[33] += change
}

test('opposite-phase local shimmer merges into one time span with a peak tile', () => {
  const events = local(12, alternating)
  assert.equal(events.length, 1)
  const [event] = events
  assert.equal(event.type, 'flicker')
  assert.equal(event.frame, 0)
  assert.equal(event.frames, 12)
  assert.equal(event.peakFrame, 5)
  assert.deepEqual(event.tile, { x: 0, y: 0, size: 2, grid: 32 })
})

test('planned edits interrupt alternation, then detection recovers within the shot', () => {
  assert.deepEqual(local(9, alternating, [0.4]), [])
  assert.equal(local(12, alternating, [0.4])[0].frame, 5)
})

test('rejects short bursts, single flashes, weak noise and isolated cells', () => {
  assert.deepEqual(local(5, alternating), [])
  assert.deepEqual(local(12, (f, i) => { if (i === 6) f.fill(200) }), [])
  assert.deepEqual(local(12, (f, i) => f.fill(100 + (i % 2) * 4)), [])
  assert.deepEqual(local(12, (f, i) => { f[31] += (i % 2) * 60; f[32] = f[31] }), [])
})

test('passing edge and strong local motion do not count as stable alternation', () => {
  assert.deepEqual(local(12, (f, i) => f.fill(210, 0, i * 32)), [])
  assert.deepEqual(local(10, (f, i) => {
    f[0] = f[1] = 100 + (i % 2) * 20
    f[32] = f[33] = i * 15
  }), [])
})

test('rejects unaligned luma planes', () => {
  assert.throws(() => review([0, 1], { luma: new Uint8Array(1024) }), /counts differ/)
})
