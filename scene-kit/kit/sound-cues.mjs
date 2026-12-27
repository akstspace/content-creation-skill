import { RATE, NOISES, isLoop, sfx, MAX_SFX_SECONDS } from './sound.mjs'

export function checkedSounds(input) {
  if (input != null && typeof input[Symbol.iterator] !== 'function') throw new TypeError('Expected a list of sound cues')
  const sounds = Array.from(input ?? [])
  for (const cue of sounds) {
    if (!Array.isArray(cue) || cue.length < 2 || cue.length > 4) throw new Error('Expected [sound, time, gain?, seconds?]')
    const [name, time, gain = 1, seconds] = cue
    if (typeof name !== 'string' || !Object.hasOwn(NOISES, name)) throw new Error(`no noise called "${name}"; use kit sfx to list sounds`)
    if (!Number.isFinite(time) || !Number.isFinite(gain) || gain < 0) throw new Error(`${name}: expected seconds and a nonnegative gain`)
    if (seconds !== undefined && (!isLoop(name) || !Number.isFinite(seconds) || Math.round(seconds * RATE) < 1 || seconds > MAX_SFX_SECONDS)) {
      throw new Error(`${name}: duration requires a loop and positive seconds (up to ${MAX_SFX_SECONDS})`)
    }
  }
  return sounds
}

export function mixSounds(mix, start, cues, sound = sfx) {
  for (const [name, at, gain = 1, duration] of cues) {
    const offset = Math.round((start + at) * RATE)
    if (!gain || offset >= mix.length || offset <= -Math.round((duration ?? MAX_SFX_SECONDS) * RATE)) continue
    const end = Math.min(mix.length, offset + Math.round((duration ?? MAX_SFX_SECONDS) * RATE))
    for (let pos = Math.max(0, offset); pos < end;) {
      // Only loops need chunking. Generate a built-in one-shot once so a
      // boundary can never restart its noise generator partway through.
      const count = duration === undefined ? end - pos : Math.min(2 * RATE, end - pos)
      const v = sound(name, duration, pos - offset, count)
      for (let i = 0; i < v.length; i++) mix[pos+i] += v[i] * gain * .6
      if (v.length < count) break
      pos += count
    }
  }
}

export function weatherGain(value) {
  if (value === undefined || value === false) return 0
  if (value === true) return 1
  if (Number.isFinite(value) && value >= 0 && value <= 1) return value
  throw new RangeError('weatherSound must be a boolean or a gain from 0 to 1')
}

// Render the ambience from the actual performance, including any scripted
// ramps, with no second execution of frame() or reliance on browser timers.
const beds = [
  ['rain-light', ({ rain }) => Math.min(rain * 2.8, 1) * (1 - rain) * .44],
  ['rain-steady', ({ rain }) => Math.max(0, Math.min(rain - .1, 1 - rain)) / .9],
  ['rain-heavy', ({ rain }) => Math.max(0, (rain - .58) / .42) * .65],
  ['wind-breeze', ({ wind, gusts }) => Math.min(1, Math.max(0, wind - 1) + gusts * wind * .35) * .46],
  ['snow-wind', ({ snow, wind }) => snow * Math.min(1, wind) * .48],
  ['hail-roof', ({ hail }) => hail * .58],
]

export function mixWeather(mix, start, fps, frames, gain, sound = sfx) {
  if (!gain || !frames.length) return
  const offset = Math.round(start * RATE), n = Math.min(mix.length - offset, Math.round(frames.length * RATE / fps))
  for (const [name, level] of beds) {
    const curve = frames.map(level)
    if (!curve.some(v => v > 0)) continue
    // Keep the temporary buffer small even for a long continuous take.
    const chunk = 20 * RATE, overlap = Math.round(.12 * RATE)
    let from = 0
    while (from < n) {
      const length = Math.min(chunk, n - from), last = from + length === n
      const loop = sound(name, length / RATE)
      for (let j = 0; j < length; j++) {
        const i = from + j, f = i * fps / RATE, k = Math.floor(f), a = curve[k], b = curve[k + 1] ?? a
        const fade = Math.min(1, j / (from ? overlap : .03 * RATE), (length - 1 - j) / (last ? .03 * RATE : overlap))
        mix[offset + i] += loop[j] * gain * fade * (a + (b - a) * (f - k))
      }
      if (last) break
      from += length - overlap
    }
  }
}
