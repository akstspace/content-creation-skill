import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { clipRange, recording } from './recording.mjs'
import { speechEnabled, ttsLines } from './voice.mjs'

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'recording-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const home = join(dir, 'film')
  mkdirSync(join(home, 'clips'), { recursive: true })
  // 80 silent, unsigned 8-bit samples at 8 kHz.
  const wav = Buffer.concat([Buffer.from('524946467400000057415645666d74201000000001000100401f0000401f0000010008006461746150000000', 'hex'), Buffer.alloc(80, 128)])
  writeFileSync(join(home, 'clips', 'line one.wav'), wav)
  writeFileSync(join(dir, 'outside.wav'), wav)
  return home
}

test('returns a canonical path to verified local audio', t => {
  const home = fixture(t)
  assert.equal(recording(home, './clips/line one.wav'), realpathSync(join(home, 'clips', 'line one.wav')))
  writeFileSync(join(home, 'bad.wav'), 'not audio')
  for (const path of ['clips', 'missing.wav', 'bad.wav']) assert.throws(() => recording(home, path), /audio/)
})

test('clip padding is measured from each edge in sample units', () => {
  assert.deepEqual(clipRange(300, 1000), [0, 300])
  assert.deepEqual(clipRange(300, 1000, [.0217, .0132]), [22, 287])
  assert.deepEqual(clipRange(3, 10, [0, .2]), [0, 1])
  for (const trim of [[], null, .2, [0], [1, 0, 0], [0, -.01], [NaN, 0], [0, '1'], [.15, .15], [.3, .1]]) {
    assert.throws(() => clipRange(300, 1000, trim), /trim/)
  }
})

test('rejects absolute paths, schemes, traversal and symlink escapes', t => {
  const home = fixture(t)
  symlinkSync('../outside.wav', join(home, 'link.wav'))
  for (const path of ['', null, join(home, 'clips/line one.wav'), 'C:\\clip.wav', 'file:clip.wav', 'https://example.org/a.wav', '../outside.wav', 'link.wav']) {
    assert.throws(() => recording(home, path), /film folder/)
  }
})

test('only unrecorded lines require approved and available online voices', () => {
  const say = [{ by: 'a', text: 'local', audio: 'line.wav' }]
  const film = { shots: [{ say }], characters: [] }
  assert.equal(speechEnabled(film, true, assert.fail), false)
  say.push('online')
  assert.deepEqual(ttsLines(film), [{ text: 'online' }])
  assert.equal(speechEnabled(film, false, assert.fail), false)
  assert.throws(() => speechEnabled(film, true, assert.fail), /voice.service/)
  film.voice = { service: 'edge', name: 'voice' }
  assert.throws(() => speechEnabled(film, true, () => false), /unavailable/)
  assert.equal(speechEnabled(film, true, () => true), true)
  say.push({ by: 'a', text: 'another' })
  assert.throws(() => speechEnabled(film, true, () => true), /Missing edge voice/)
})
