import assert from 'node:assert/strict'
import test from 'node:test'
import { Set as Stage } from './director.mjs'
import { checkedSounds, mixSounds, mixWeather, weatherGain } from './sound-cues.mjs'
import { RATE, MAX_SFX_SECONDS, isLoop, listSfx, sfx } from './sound.mjs'
import { statSync } from 'node:fs'

test('action cues ignore rehearsal, latch held conditions and preserve sub-frame contact times', () => {
  const S = Object.create(Stage.prototype)
  assert.equal(S.sfx('tick'), false)
  S.live = true; S.speechTime = .25
  assert.equal(S.sfx('tick', {gain:.25}), true)
  S.speechTime = .5
  assert.equal(S.sfx('tick'), false)
  assert.equal(S.sfx('tick', {key:'second', at:57/120}), true)
  assert.deepEqual(checkedSounds(S.actionSounds.values()), [['tick', .25, .25], ['tick', 57/120, 1]])
  assert.throws(() => S.sfx('tick', {gain:NaN}), /Invalid/)
  assert.throws(() => S.sfx('tick', {at:-1}), /Invalid/)
  assert.throws(() => S.sfx('tick', {key:0}), /Invalid/)
})

test('one shots accept pre-laps and only loopable recordings accept a duration', () => {
  for (const cue of [['tick',0,1,1], ['rain-light',0,1,MAX_SFX_SECONDS+1], ['tick',NaN], ['tick',0,-1], ['toString',0]]) {
    assert.throws(() => checkedSounds([cue]))
  }
  assert.deepEqual(checkedSounds([['flyby',-.45,0],['rain-heavy',0,.6,3]]), [['flyby',-.45,0],['rain-heavy',0,.6,3]])
  for (const name of ['rain-light','rain-steady','rain-heavy','wind-breeze','snow-wind','hail-roof']) assert.equal(isLoop(name),true,name)
})

test('long pre-laps preserve phase and only allocate audible windows', () => {
  const mix = new Float32Array(2*RATE+7), calls = []
  mixSounds(mix, 1, [['rain-light',-298,1,300], ['rain-light',-301,1,300], ['rain-light',2,1,300]], (...args) => {
    calls.push(args.slice(2)); return sfx(...args)
  })
  assert.deepEqual(calls, [[297*RATE,2*RATE],[299*RATE,7]])
  const full = sfx('rain-light', 9), partial = new Float32Array(4*RATE)
  mixSounds(partial, 1, [['rain-light',-6,.8,9]])
  assert.deepEqual(partial, full.slice(5*RATE).map(x=>x*.8*.6))
  assert.ok(mix.some(x=>x!==0))
})

test('weather ambience follows per-frame intensities, skips unused clips and stays inside the shot', () => {
  assert.deepEqual([undefined, false, 0, .35, true].map(weatherGain), [0,0,0,.35,1])
  for (const value of [-1, NaN, 1.1, null]) assert.throws(() => weatherGain(value))
  const mix = new Float32Array(2*RATE), clear = {rain:0,snow:0,hail:0,wind:1,gusts:0}, calls = []
  const sample = (name, seconds) => { calls.push(name); return new Float32Array(Math.round(seconds * RATE)).fill(.4) }
  const frames = Array.from({length:24}, (_,i) => ({...clear, rain:i < 12 ? 0 : 1}))
  mixWeather(mix,.5,24,frames,0,sample); assert.equal(calls.length,0)
  mixWeather(mix,.5,24,frames,.8,sample); assert.deepEqual(calls,['rain-heavy'])
  assert.ok(mix.slice(0, .95*RATE).every(x=>x===0)); assert.ok(mix[1.2*RATE] > .1)
  assert.ok(mix.slice(1.5*RATE-1).every(x=>x===0)); assert.ok(mix.every(Number.isFinite))
})

test('all packaged clips play at mixer rate; individual footfalls have tight attacks and small payloads', () => {
  let bytes = 0
  for (const { id, file, duration } of listSfx()) {
    const samples = sfx(id)
    assert.ok(Math.abs(samples.length - RATE*duration) < 4, id)
    const peak = samples.reduce((p,x)=>Math.max(p,Math.abs(x)),0)
    assert.ok(peak > .001 && peak <= 1, id)
    const size = statSync(new URL(`./library/sfx/${file}`, import.meta.url)).size
    bytes += size
    if (id.startsWith('step-')) {
      assert.ok(samples.findIndex(x=>Math.abs(x) > peak*.1) < .02*RATE, id)
      assert.ok(size < 24*1024 && duration < 1, id)
    }
  }
  assert.ok(bytes < 4*1024*1024)
})
