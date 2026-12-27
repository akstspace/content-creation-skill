import ranges from './effects.json' with { type: 'json' }

// Cloud cover stays steady when animating a preset's precipitation. Surface
// and water effects follow the final intensities unless explicitly authored.
export const WEATHER_PRESETS = Object.freeze({
  clear:   { overcast: 0 },
  cloudy:  { overcast: .72 },
  windy:   { wind: 1.6, gusts: .8 },
  drizzle: { rain: .2, overcast: .62, wind: .65 },
  rainy:   { rain: .65, overcast: .85, wind: 1.1 },
  storm:   { rain: 1, overcast: 1, wind: 1.7, gusts: .9 },
  mist:    { fogDensity: .015, overcast: .55, wind: .45 },
  fog:     { fogDensity: .055, overcast: .92, wind: .2 },
  snow:    { snow: .75, overcast: .85, wind: .5 },
  hail:    { hail: .8, overcast: .95, wind: 1.4, gusts: .55 },
})
for (const preset of Object.values(WEATHER_PRESETS)) Object.freeze(preset)
const aliases = { rain: 'rainy', wind: 'windy', snowy: 'snow' }

const unit = [0, 1]
const limits = {
  rain: unit, snow: unit, hail: unit, wetness: unit, snowCover: unit, gusts: unit,
  wind: [0, 2], windDirection: null, seed: [0, 0xffffffff], groundY: null,
  overcast: ranges.overcast.slice(1), fogDensity: ranges.fogDensity.slice(1), waterRain: ranges.waterRain.slice(1),
}

function checked(path, key, value) {
  const field = `${path}.${key}`
  if (!Object.hasOwn(limits, key)) throw new Error(`Unknown weather setting: ${field}`)
  if (!Number.isFinite(value)) throw new TypeError(`${field} must be a finite number`)
  const range = limits[key]
  if (range && (value < range[0] || value > range[1])) throw new RangeError(`${field} must be ${range[0]} to ${range[1]}`)
  if (key === 'seed' && !Number.isInteger(value)) throw new RangeError(`${field} must be an integer`)
  return value
}

function applyWeather(base, input, path) {
  const layer = typeof input === 'string' ? { preset: input } : input
  if (!layer || typeof layer !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(layer))) {
    throw new TypeError(`${path} must be a preset name or a plain object`)
  }
  if (Object.hasOwn(layer, 'preset')) {
    if (typeof layer.preset !== 'string') throw new TypeError(`${path}.preset must be a string`)
    let name = layer.preset.trim().toLowerCase()
    if (Object.hasOwn(aliases, name)) name = aliases[name]
    if (!Object.hasOwn(WEATHER_PRESETS, name)) throw new Error(`Unknown weather preset "${name}" at ${path}; expected ${Object.keys(WEATHER_PRESETS).join(', ')}`)
    base = { ...WEATHER_PRESETS[name] }
    base.waves = base.wind !== undefined
  }
  for (const [key, value] of Object.entries(layer)) {
    if (key === 'preset') continue
    base[key] = checked(path, key, value)
    if (key === 'wind' || key === 'windDirection' || key === 'gusts') base.waves = true
  }
  return base
}

/** Sample at absolute film time in seconds, including negative pre-roll.
 * frame is S.weather itself. Wind travels clockwise from world -Z in degrees.
 * Merge film/shot/frame effects over the returned partial effects afterwards. */
export function resolveWeather(film, shot, frame, time = 0) {
  if (!Number.isFinite(time)) throw new TypeError('Weather time must be a finite number')
  let w = {}
  for (const [path, layer] of [['film', film], ['shot', shot]]) {
    if (layer?.weather !== undefined) w = applyWeather(w, layer.weather, `${path}.weather`)
    // Legacy controls override the base values without opting into wave effects.
    for (const key of ['wind', 'wetness']) if (layer?.[key] !== undefined) w[key] = checked(path, key, layer[key])
  }
  // A continuous precipitation ramp should not invalidate the environment
  // map every frame. Keep the shot's cloud cover, or use one shower sky.
  const baseIntensity = Math.max(w.rain ?? 0, w.snow ?? 0, w.hail ?? 0)
  if (frame !== undefined) w = applyWeather(w, frame, 'S.weather')

  const { rain = 0, snow = 0, hail = 0, gusts = 0, seed = 0, groundY = 0, snowCover = snow } = w
  const windDirection = (((w.windDirection ?? 120) % 360) + 360) % 360
  const windBase = w.wind ?? 1
  let wind = windBase, windTravel = time * wind
  if (gusts) {
    const phase = (Math.imul(seed, 0x9e3779b1) >>> 0) * (2 * Math.PI / 2 ** 32)
    // Reserve room for the peak instead of clipping the wave. Its exact
    // integral lets particles follow the instantaneous wind even after seeks.
    const base = Math.min(wind, 2 / (1 + .34 * gusts)), a = time + phase, b = 2.7 * time - phase
    wind = base * (1 + gusts * (.24 * Math.sin(a) + .1 * Math.sin(b)))
    windTravel = base * (time - gusts * (.24 * Math.cos(a) + .1 / 2.7 * Math.cos(b)))
  }

  const impacts = Math.min(1, rain + .6 * hail), intensity = Math.max(rain, snow, hail)
  const wetness = w.wetness ?? Math.sqrt(impacts)
  const effects = {}
  if (w.overcast !== undefined || intensity) effects.overcast = w.overcast ?? (baseIntensity ? Math.sqrt(baseIntensity) : .8)
  if (w.waterRain !== undefined || w.rain !== undefined || w.hail !== undefined) effects.waterRain = w.waterRain ?? impacts
  if (w.fogDensity !== undefined || intensity) effects.fogDensity = w.fogDensity ?? .0005 + .006 * intensity
  if (w.waves) { effects.waveStrength = wind; effects.waveDirection = windDirection }
  return { rain, snow, hail, wind, windDirection, gusts, seed, wetness, snowCover, groundY, effects, windTravel, windBase }
}

// For steady controls use the absolute-time integral, even after a cut. When
// the script turns the wind, join the two paths by one trapezoidal step.
// Run on every simulation tick so sparse captures follow the same path.
export function windPath(w, time, previous) {
  const bearing = w.windDirection * Math.PI / 180, east = Math.sin(bearing), south = -Math.cos(bearing)
  const velocity = [east*w.wind, south*w.wind, east*w.wind*w.gusts, south*w.wind*w.gusts]
  const travel = [east*w.windTravel, south*w.windTravel, east*w.windTravel*w.gusts, south*w.windTravel*w.gusts]
  const controls = [w.windBase, w.windDirection, w.gusts].join(':')
  const dt = time - previous?.time
  let offset = [0,0,0,0]
  if (dt > 0 && dt < .2 && previous.seed === w.seed) {
    offset = previous.controls === controls ? previous.offset : travel.map((v,i) =>
      previous.position[i] + .5 * dt * (previous.velocity[i] + velocity[i]) - v)
  }
  return { time, controls, seed:w.seed, velocity, offset, position:travel.map((v,i)=>v+offset[i]) }
}
