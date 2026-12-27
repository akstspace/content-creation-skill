import test from 'node:test'
import assert from 'node:assert/strict'
import { effectsFor } from './effects.mjs'
import { resolveWeather, WEATHER_PRESETS, windPath } from './weather.mjs'

const sample = (weather, time) => resolveWeather({ weather }, undefined, undefined, time)

test('existing films keep their wind and wetness without adding effects', () => {
  const dry = { rain: 0, snow: 0, hail: 0, wind: 1, windDirection: 120, gusts: 0, seed: 0,
    wetness: 0, snowCover: 0, groundY: 0, effects: {}, windTravel: 0, windBase:1 }
  assert.deepEqual(resolveWeather({}), dry)
  assert.deepEqual(resolveWeather({ wind: .7, wetness: .8 }, { wind: 0 }), { ...dry, wind: 0, windBase:0, wetness: .8 })
})

test('presets and aliases produce valid weather defaults beneath explicit effects', () => {
  for (const name of Object.keys(WEATHER_PRESETS)) {
    const { effects } = sample(name)
    assert.deepEqual(effectsFor(effects), effects)
    assert.deepEqual(sample({ preset: name }), sample(name))
  }
  for (const [alias, name] of [[' Rain ', 'rainy'], ['wind', 'windy'], ['SNOWY', 'snow']]) {
    assert.deepEqual(sample(alias), sample(name))
  }
  assert.ok(sample('fog').effects.fogDensity > sample('mist').effects.fogDensity)
  assert.ok(sample('hail').hail > 0 && sample('hail').effects.waterRain > 0)
  assert.equal(effectsFor(sample('storm').effects, { overcast: 0 }).overcast, 0)
})

test('partial layers merge, legacy fields win at their level, and a new preset resets everything', () => {
  const film = { weather: Object.freeze({ preset: 'rainy', groundY: -2, seed: 9 }), wetness: .8, wind: .3 }
  const shot = { weather: { rain: .3, wind: 1, wetness: 1 }, wetness: 0, wind: 0 }
  assert.equal(resolveWeather(film).wind, .3)
  assert.equal(resolveWeather(film).wetness, .8)
  const w = resolveWeather(film, shot, { windDirection: -90 })
  assert.deepEqual([w.rain, w.groundY, w.seed, w.wind, w.wetness], [.3, -2, 9, 0, 0])
  assert.deepEqual([w.windDirection, w.effects.waveDirection, w.effects.waveStrength], [270, 270, 0])
  assert.deepEqual(resolveWeather(film, { weather: 'snow' }), sample('snow'))
  assert.deepEqual(resolveWeather(film, shot, { preset: 'clear' }), sample('clear'))
})

test('final intensities drive surface and water defaults and allow explicit zero', () => {
  const light = sample({ rain: .2 }), heavy = sample({ rain: .9 })
  assert.ok(light.wetness > 0 && light.wetness < heavy.wetness)
  assert.ok(light.effects.overcast < heavy.effects.overcast && light.effects.fogDensity < heavy.effects.fogDensity)
  assert.equal(light.effects.waterRain, .2)
  const stopped = resolveWeather({ weather: 'rainy' }, {}, { rain: 0 })
  assert.deepEqual([stopped.rain, stopped.wetness, stopped.effects.waterRain], [0, 0, 0])
  assert.equal(sample({ snow: .4 }).snowCover, .4)
  const mixed = sample({ rain: 1, snow: .7, snowCover: 0, wetness: 0, overcast: 0, waterRain: 0, fogDensity: 0 })
  assert.deepEqual([mixed.snowCover, mixed.wetness], [0, 0])
  assert.deepEqual(mixed.effects, { overcast: 0, waterRain: 0, fogDensity: 0 })
})

test('a precipitation ramp holds one sky bake while explicit cloud control remains continuous', () => {
  for (const weather of [undefined, { rain:.3 }, 'storm']) {
    const covers = Array.from({length:60}, (_, i) => resolveWeather({ weather }, {}, { rain:(i+1)/60 }).effects.overcast)
    assert.equal(new Set(covers).size, 1)
    assert.equal(covers[0], sample(weather).effects.overcast ?? .8)
    assert.equal(resolveWeather({ weather }, {}, { rain:.1, overcast:.127 }).effects.overcast, .127)
  }
})

test('gusts are seekable at absolute time, seeded, bounded and still at zero wind', () => {
  const wind = { wind: 1, gusts: 1, seed: 12 }, first = sample(wind, -.5)
  assert.notEqual(sample(wind, 2).wind, first.wind)
  assert.notEqual(sample({ ...wind, seed: 13 }, -.5).wind, first.wind)
  assert.deepEqual(sample(wind, -.5), first)
  assert.equal(sample({ ...wind, wind: 0 }, 3).wind, 0)
  assert.ok(sample({ wind: 2, gusts: 1 }, 1).wind <= 2)
  for (const t of [-1.4, .25, 3.2, 650]) {
    const dt = .00001, storm = { preset:'storm', seed:48 }
    const rate = (sample(storm,t+dt).windTravel - sample(storm,t-dt).windTravel)/(2*dt)
    assert.ok(Math.abs(rate - sample(storm,t).wind) < 1e-6)
  }
})

test('turning winds travel by one tick even late in a take, while constant presets seek exactly', () => {
  let track, straight
  for (let i=0; i<=48; i++) {
    const time = 600+i/24, w = sample({ preset:'storm', windDirection:345+i*2, gusts:i/48 }, time)
    const next = windPath(w, time, track)
    if (track) assert.ok(Math.hypot(next.position[0]-track.position[0], next.position[1]-track.position[1]) <= 2/24+1e-10)
    track = next
    straight = windPath(sample('storm',time), time, straight)
  }
  assert.deepEqual(straight, windPath(sample('storm',602),602))
  assert.deepEqual(windPath(sample('storm',10),10,track), windPath(sample('storm',10),10))
})

test('invalid inputs identify the layer and field even if overridden later', () => {
  for (const input of [null, [], false, 'constructor', { preset: 'nope' }, { preset: 3 }]) {
    assert.throws(() => sample(input), /film\.weather/)
  }
  for (const [key, value] of Object.entries({ rain: -.1, hail: 2, snow: '1', gusts: 1.1, wind: 3, seed: .5,
    groundY: Infinity, windDirection: NaN, overcast: 2, fogDensity: .26, waterRain: -1, snowCover: 2, typo: 0 })) {
    assert.throws(() => resolveWeather({}, { weather: { [key]: value } }, 'clear'), new RegExp(`shot\\.weather\\.${key}`))
  }
  assert.throws(() => resolveWeather({ wetness: 2 }), /film\.wetness/)
  assert.throws(() => resolveWeather({}, {}, { weather: 'storm' }), /S\.weather\.weather/)
  assert.throws(() => sample('storm', NaN), /time/)
})
