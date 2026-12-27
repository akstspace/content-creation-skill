# Weather and action sounds

## Direct the weather

Set `weather` on the film or shot and assign `S.weather` in `frame`. Use a preset string or an object. A new preset replaces the previous weather; a partial object changes just the named fields. Set `S.weather = undefined` to release frame overrides. Mapped streets and custom sets with `lighting:'daylight'` use outdoor presets. A closed studio ignores those presets but still applies explicit `weather.wetness` and `weather.wind`, for example `weather:{wetness:.4, wind:0}`.

| Preset | What to look for |
| --- | --- |
| `clear`, `cloudy` | Direct sunlight or diffuse shade, dry surfaces |
| `windy` | Moving leaves, cloth, grass and changing wave strength |
| `drizzle`, `rainy`, `storm` | Increasing rain, cloud, wet surfaces, water impacts and haze |
| `mist`, `fog` | Loss of contrast with distance, stronger in fog |
| `snow` | Flakes and a dusting on exposed tops |
| `hail` | Wind-driven pellets and impacts on wet paving |

```js
// Inside a film's shots array. Leave music off on the film to hear just the location.
{
  id: 'shelter', min: 6, weather: { preset:'rainy', windDirection:95, seed:24 },
  weatherSound: .55,
  frame(S, t, k) {
    const rain = .8 * (1 - k)
    S.weather = { rain, wetness:.9, wind:.6 + .7*k }
    S.shoot({d:-6,s:-1,y:1.55}, {d:5,s:0,y:1.3}, 34)
  },
}
```

- `rain`, `hail`, `snow`, `snowCover`, `gusts`, `overcast`, `waterRain` and `wetness` range from 0 to 1. `wind` ranges from 0 to 2. `windDirection` is the direction **towards** which air moves, in degrees clockwise from world −Z (north on maps); 90 is east. `seed` is an unsigned 32-bit integer. Use the same `seed` and continuous `startTime` across related shots.
- `fogDensity` is extinction per metre. `groundY` is the ground plane height in world metres. Inspect elevated roads, bridges and sheltered angles: a single ground plane cannot model every overhang, drainage path or interior. Snow cover is a shading effect. It does not change collision geometry. Use explicit `snowCover` or `wetness` to keep residue as precipitation stops.
- To read conditions before a draw, use `S.weatherAt().wetness` or `S.weatherAt().wind` after assigning any frame overrides. `S.resolvedWeather` reports conditions from the last step. Explicit `effects` fields, including zeros, take precedence over weather defaults.
- A precipitation ramp keeps the shot's cloud cover while it rains or snows. With no starting cloud or precipitation setting, a frame-only shower uses `.8` overcast. Set `overcast` explicitly to direct a sky transition; each change rebuilds the environment map.
- Steady presets sample wind at absolute time. Animated wind speed and direction are integrated on each simulation tick. Use `kit frames` to review those changes: it steps through the intervening frames even when saving only a few. A direct jump to a later time cannot recover an arbitrary scripted wind history.
- For a wet street after a shower, use `weather:{preset:'cloudy', wetness:.85}`. For a dry gust use `weather:'windy'`. A bare studio shadow receiver has no physical surface: supply textured paving for a courtyard. Check the first frame after each cut, then consecutive frames. Run `node tools/weather-stage-review.mjs out/weather-study` from the kit for a fixed-camera test.

## Trigger a sound from the action

`kit sfx` lists the local recordings. Try `kit sfx step --json`, `kit sfx weather loop` and `kit sfx door`. The [index](../../../kit/library/sfx/index.json) contains IDs, descriptions, categories, loop flags and durations in seconds. Use `step-wood` for one footfall and `steps-wood` for a short recorded sequence. The mixer decodes only the requested files and caches recent sounds. The library uses 16 kHz mono FLAC for compact storage; high-frequency detail is limited. Listen for repetition when looping a short recording.

```js
// Inside frame(S,t,k). The condition may stay true after the action.
if (t >= .6) S.sfx('door-latch', { at:.6, gain:.7 })
if (t >= 1.1) S.sfx('door-close', { at:1.1, gain:.6 })
// For repeated contacts, use one distinct key per occurrence.
for (let i=0; i<4; i++) {
  const at = 1.6 + i*.43
  if (t >= at) S.sfx('step-wood', { key:`step-${i}`, at, gain:.45 })
}
```

`S.sfx(id, {key, at, gain, seconds})` queues one cue per key per shot. It returns `true` when queued and `false` during rehearsal or for an already-used key. The key defaults to the clip ID. Omit `at` to play at the current frame. The explicit `at` is a nonnegative shot-relative time in seconds. An `onImpact` callback can pass `at:event.time` to preserve the physics tick. Give repeated contacts a stable key and avoid layering automatic physics sounds on the same strike. The safety limit is 4,096 distinct action cues per shot. `kit frames` includes fired actions in its `frames.json` through the selected time.

```js
// In setup, after registering the participating bodies on a physics shot.
S.physics().onImpact(event => {
  if (event.sensor || event.speed < .6) return
  S.sfx('glass-tap', {key:'first-glass-contact', at:event.time, gain:.45})
})
```

For a fixed schedule, use the shot's `sfx` callback:

```js
sfx: ({ long }) => [['street-quiet', 0, .35, long], ['bicycle-bell', .8, .7]]
```

Tuples are `[id, at, gain?, seconds?]`. The static schedule also accepts negative times for a pre-lap. Only a loop accepts a duration (up to 300 seconds). Let one-shots play out naturally or choose a shorter one. Omit the duration for one pass. Loops use a short crossfade. Zero gain mutes a cue.

`weatherSound` on the film or shot accepts `true`, `false` or a gain from 0 to 1. Default is off. When enabled the mixer follows the rendered rain, gusts, wind, snow and hail. Use a separate cue for timed thunder. To keep the whole film silent, also disable music, speech, physics sounds and other cues.
