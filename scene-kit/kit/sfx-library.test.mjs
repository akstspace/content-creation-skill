import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { openSfxLibrary } from './sfx-library.mjs'
import { isLoop, listSfx, MAX_SFX_SECONDS, NOISES, RATE, sfx } from './sound.mjs'

const hit = { id: 'key-press', file: 'key.wav', category: 'office', description: 'Small plastic click', loop: false, duration: .1 }
const bed = { id: 'fan-low', file: 'fan.wav', category: 'room', description: 'Air moving', loop: true, duration: .1 }

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'sfx-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  function open(rows) {
    writeFileSync(join(dir, 'index.json'), JSON.stringify(rows))
    return openSfxLibrary(RATE, { tick: NOISES.tick }, dir)
  }
  return { dir, open }
}

// A tenth of a second of IEEE float WAV, including values outside the PCM range for validation.
function wav(rate, channels, sample) {
  const frames = rate / 10, bytes = frames * channels * 4, data = Buffer.alloc(44 + bytes)
  data.write('RIFF', 0); data.writeUInt32LE(36 + bytes, 4); data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16); data.writeUInt16LE(3, 20); data.writeUInt16LE(channels, 22)
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * channels * 4, 28)
  data.writeUInt16LE(channels * 4, 32); data.writeUInt16LE(32, 34)
  data.write('data', 36); data.writeUInt32LE(bytes, 40)
  for (let i = 0; i < frames * channels; i++) data.writeFloatLE(sample(i / (frames * channels)), 44 + i * 4)
  return data
}

test('the installed index covers the local clips and exposes each id through NOISES', () => {
  const rows = listSfx(), files = readdirSync(new URL('./library/sfx/', import.meta.url), { withFileTypes: true })
  const clips = files.filter(f => f.isFile() && /\.(wav|flac|mp3|ogg|opus|aac|m4a|aiff?)$/i.test(f.name))
  assert.deepEqual(rows.map(q => q.file).sort(), clips.map(f => f.name).sort())
  assert.ok(rows.some(q => q.loop) && rows.some(q => !q.loop))
  for (const q of rows) {
    assert.equal(typeof NOISES[q.id], 'function')
    assert.equal(isLoop(q.id), q.loop)
  }
  assert.equal(isLoop('tick'), false)
  assert.ok(listSfx('door').some(row=>row.id === 'car-door'))
  assert.ok(!listSfx('door').some(row=>row.id === 'rain-steady'))
  assert.deepEqual(sfx('tick'), NOISES.tick())
  assert.throws(() => sfx('constructor'), /No noise/)
})

test('filtering and cue validation use only metadata', t => {
  const { open } = fixture(t), lib = open([hit, bed])
  assert.deepEqual(lib.listSfx('OFFICE press click'), [hit])
  assert.deepEqual(lib.listSfx('loop'), [bed])
  assert.deepEqual(lib.listSfx('absent'), [])
  for (const name of [hit.id, 'tick']) assert.throws(() => lib.sfx(name, 1), /loop/)
  for (const length of [0, -1, 1e-10, null, '1', NaN, Infinity, MAX_SFX_SECONDS + 1]) {
    assert.throws(() => lib.sfx(bed.id, length), /duration/)
  }
  assert.throws(() => lib.sfx(hit.id), /Missing/)
})

test('rejects invalid metadata, colliding ids and files outside the library', t => {
  const { dir, open } = fixture(t)
  for (const rows of [null, [], [null], [hit, hit], [hit, { ...bed, file: hit.file }]]) assert.throws(() => open(rows))
  for (const invalid of [{ id: 'tick' }, { id: 'Bad id' }, { category: ' ' }, { description: null },
    { duration: 0 }, { duration: 1e8 }, { loop: 1 }, { file: '../a.wav' }, { file: 'https://example.org/a.wav' }]) {
    assert.throws(() => open([{ ...hit, ...invalid }]), /sound effect/)
  }
  symlinkSync('index.json', join(dir, hit.file))
  assert.throws(() => open([hit]).sfx(hit.id), /unsafe/)
})

test('one-shots decode to mono at 44100 Hz once and return independent arrays', t => {
  const { dir, open } = fixture(t), file = join(dir, hit.file)
  writeFileSync(file, wav(22050, 2, () => .25))
  const lib = open([hit]), first = lib.sfx(hit.id)
  assert.ok(first instanceof Float32Array)
  assert.equal(first.length, 4410)
  assert.ok(first.every(v => v > .1 && v <= 1))
  const value = first[0]
  first[0] = 0
  rmSync(file)
  assert.equal(lib.NOISES[hit.id]()[0], value)
})

test('loops crossfade mismatched endpoints and fade the exact requested interval', t => {
  const { dir, open } = fixture(t)
  writeFileSync(join(dir, bed.file), wav(RATE, 1, t => t - .5))
  const lib = open([bed])
  assert.equal(lib.sfx(bed.id).length, RATE / 10)
  for (const seconds of [1 / RATE, .037, .4512]) {
    const samples = lib.sfx(bed.id, seconds)
    assert.equal(samples.length, Math.round(seconds * RATE))
    assert.equal(samples[0], 0)
    assert.equal(samples.at(-1), 0)
    assert.deepEqual(samples, lib.NOISES[bed.id](seconds))
    assert.ok(samples.every((v, i) => !i || Math.abs(v - samples[i - 1]) < .01))
    if (seconds > bed.duration) assert.ok(samples.subarray(RATE / 10).some(v => Math.abs(v) > .1))
  }
})

test('invalid samples never enter the cache', t => {
  const { dir, open } = fixture(t), lib = open([hit])
  for (const value of [NaN, 1.5]) {
    writeFileSync(join(dir, hit.file), wav(RATE, 1, () => value))
    assert.throws(() => lib.sfx(hit.id), /Invalid sample/)
  }
})
