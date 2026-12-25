import test from 'node:test'
import assert from 'node:assert/strict'
import { captionDuration, speechEnabled, online } from '../scene-kit/kit/voice.mjs'
import { executable } from '../scene-kit/kit/programs.mjs'

const film = {
  voice: { service: 'edge', name: 'narrator' },
  characters: [{ name: 'mara', voice: { edge: 'character' } }],
  shots: [{ say: ['Opening', { by: 'mara', text: 'Hello' }] }],
}

test('speech defaults off even for configured films, without probing a provider', () => {
  assert.equal(speechEnabled(film, undefined, () => assert.fail()), false)
  assert.equal(speechEnabled({}, false), false)
  assert.ok(captionDuration('Hi') >= 1)
  assert.ok(captionDuration('A longer line to read on screen') > captionDuration('Hi'))
})

test('speech needs the selected provider and all speaker IDs before any synthesis', () => {
  assert.throws(() => speechEnabled({}, true), /Choose/)
  assert.throws(() => speechEnabled(film, true, () => false), /unavailable/)
  assert.throws(() => speechEnabled({ ...film, characters: [] }, true, () => true), /mara/)
  assert.equal(speechEnabled(film, true, service => service === 'edge'), true)
  assert.equal(online(film, 'mara').name, 'character')
  assert.equal(online(film).name, 'narrator')
  const eleven = { ...film, voice: { service: 'elevenlabs', name: 'id' }, characters: [{ name: 'mara', voice: { elevenlabs: 'id2' } }] }
  assert.equal(speechEnabled(eleven, true, service => service === 'elevenlabs'), true)
  assert.equal(online(eleven, 'mara').name, 'id2')
  assert.equal(executable('edge-tts', ''), undefined)
})
