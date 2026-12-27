// Synthesized music and cues, plus the local sound effect library.
import { writeFileSync } from 'node:fs'
import { openSfxLibrary } from './sfx-library.mjs'
export { MAX_SFX_SECONDS } from './sfx-library.mjs'
export const RATE = 44100
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
/** A plucked string */
function pluck(freq, secs, bright = 0.5) {
  const n = Math.round(RATE / freq), line = Float32Array.from({ length: n }, rnd), out = new Float32Array(Math.round(secs * RATE))
  let last = 0
  for (let i = 0; i < out.length; i++) { const k = i % n, v = line[k]; out[i] = v; line[k] = (v * bright + last * (1 - bright)) * 0.994; last = v }
  return out
}
const note = (m) => 440 * 2 ** ((m - 69) / 12)
const put = (to, v, at, g) => { const o = Math.round(at * RATE); for (let i = 0; i < v.length && o + i < to.length; i++) if (o + i >= 0) to[o + i] += v[i] * g }
const tone = (f, secs, g = (k) => (1 - k) ** 2) => Float32Array.from({ length: Math.round(secs * RATE) }, (_, i) => { const t = i / RATE; return Math.sin(6.2832 * (typeof f === 'function' ? f(t) : f) * t) * g(t / secs) })
const hiss = (secs, g, soft = 0.2) => { let l = 0; return Float32Array.from({ length: Math.round(secs * RATE) }, (_, i) => { l += (rnd() - l) * (typeof soft === 'function' ? soft(i / RATE / secs) : soft); return l * g(i / RATE / secs) }) }

export const MOODS = { cheeky: { beat: 0.27, roots: [48, 48, 53, 48, 50, 55, 48, 55], third: 4 }, calm: { beat: 0.42, roots: [45, 41, 48, 43], third: 3 }, tense: { beat: 0.24, roots: [45, 45, 46, 45], third: 3 } }
export function music(secs, mood) {
  const { beat, roots, third } = MOODS[mood] ?? MOODS.cheeky, out = new Float32Array(Math.ceil(secs * RATE)), tune = [0, null, 7, null, 12, 7, 4, null, 9, null, 7, 4, 2, null, 4, null]
  seed = 7
  for (let i = 0, t = 0; t < secs; i++, t += beat) {
    const bar = Math.floor(i / 8), r = roots[bar % roots.length], s = i % 8
    if (s === 0 || s === 4) put(out, pluck(note(r - 12 + (s ? 7 : 0)), 0.7, 0.35), t, 0.5)
    if (s === 2 || s === 6) for (const q of [0, third, 7]) put(out, pluck(note(r + 12 + q), 0.32, 0.55), t + q * 0.002, 0.2)
    const m = tune[(i + (bar % 2) * 8) % 16]
    if (m !== null && bar % 4 !== 3) put(out, pluck(note(r + 24 + (m === 4 ? third : m)), 0.5, 0.62), t + (s % 2) * 0.03, 0.26)
    if (s % 2) put(out, hiss(0.05, (k) => (1 - k) ** 3, 0.9), t, 0.09)
  }
  return out
}
// Vehicle cues use private noise streams so their order never affects other cues.
const tau = 2 * Math.PI
function noiseStream(state) {
  return () => ((state = (state * 16807) % 2147483647) / 2147483647) * 2 - 1
}
function ramp(x) {
  x = Math.max(0, Math.min(1, x))
  return x * x * (3 - 2 * x)
}
function vehicleCue(seconds, attack, release, sample) {
  const out = new Float32Array(Math.round(seconds * RATE))
  for (let i = 1; i < out.length - 1; i++) {
    const t = i / RATE
    out[i] = ramp(t / attack) * ramp((seconds - t) / release) * Math.tanh(sample(t))
  }
  return out
}

function motor(action, seconds, stream) {
  const combustion = noiseStream(stream), road = noiseStream(stream + 173)
  let crank = 0, flutter = 0, exhaust = 0, wind = 0, tread = 0
  return vehicleCue(seconds, action === 'flyby' ? 0.26 : 0.045, 0.24, t => {
    let rpm, load, proximity = 1, doppler = 1, air = 0.18
    if (action === 'flyby') {
      // Radial velocity changes sign as the car passes 3.2 m from the mic.
      const x = (t - 1.05) * 34, distance = Math.sqrt(x * x + 3.2 ** 2)
      doppler = 343 / (343 + 34 * x / distance)
      proximity = (3.2 / distance) ** 0.72
      air = 0.4 + 0.95 * proximity
      rpm = 5410 + 140 * t
      load = 0.86
    } else if (action === 'downshift') {
      const blip = ramp((t - 0.11) / 0.16), catchGear = ramp((t - 0.29) / 0.11)
      rpm = 3350 - 400 * ramp(t / 0.12) + 2910 * blip - 900 * catchGear - 820 * t
      load = 0.52 - 0.36 * ramp(t / 0.09) + 0.84 * ramp((t - 0.1) / 0.05) - 0.48 * catchGear
      air += 0.8 * (catchGear - ramp((t - 0.4) / 0.08))
    } else {
      const pull = t / seconds
      rpm = 1850 + 4900 * pull * (1.38 - 0.38 * pull)
      load = 0.45 + 0.55 * ramp(t / 0.22) - 0.3 * ramp((pull - 0.88) / 0.12)
      air += 0.36 * pull
    }

    // Integrate crank speed; two firings per turn with uneven cylinder pressure.
    flutter += 0.007 * (combustion() - flutter)
    crank += tau * rpm * doppler * (1 + 0.19 * flutter) / (60 * RATE)
    const p = crank * 2, pulse = 0.6 + 0.4 * Math.cos(p)
    const body = 0.21 * Math.sin(crank) + 0.38 * Math.sin(p) + 0.16 * Math.sin(2 * p + 0.7)
    const rasp = 0.14 * Math.sin(3 * p - 0.4) + 0.085 * Math.sin(5 * p) + 0.055 * Math.sin(8 * p + 1.2)
    exhaust += 0.29 * (combustion() - exhaust)
    const engine = body * (0.65 + 0.35 * load) + load * (rasp + 0.65 * pulse * exhaust)
    const white = road()
    wind += 0.021 * (white - wind)
    tread += 0.52 * doppler * (white - tread)
    return proximity * (engine + air * (2.1 * wind + 0.31 * (tread - wind)))
  })
}

function wetSpray() {
  const water = noiseStream(8191), mist = noiseStream(503)
  let wash = 0, fine = 0, splatter = 0
  return vehicleCue(1.25, 0.025, 0.42, t => {
    wash += 0.095 * (water() - wash)
    const white = mist()
    fine += 0.38 * (white - fine)
    splatter = Math.max(splatter * 0.988, water() > 0.993 ? 1 : 0)
    // Front and rear wheels hit the same patch of standing water.
    const wake = Math.exp(-3 * t) + 0.68 * ramp((t - 0.1) / 0.04) * Math.exp(-4 * (t - 0.14))
    return wake * (1.55 * wash + (0.24 + 0.65 * splatter) * (white - fine))
  })
}

function rubberChirp() {
  const friction = noiseStream(991)
  let slip = 0, phase = 0
  return vehicleCue(0.23, 0.012, 0.11, t => {
    const grit = friction()
    slip += 0.016 * (grit - slip)
    phase += tau * (730 + 450 * ramp(t / 0.055) - 630 * ramp((t - 0.05) / 0.18) + 850 * slip) / RATE
    return (0.46 + slip) * Math.sin(phase) + 0.19 * Math.sin(2.13 * phase) + 0.25 * grit
  })
}

const generators = {
  accelerate: () => motor('accelerate', 2.8, 2017),
  flyby: () => motor('flyby', 2.4, 3779),
  downshift: () => motor('downshift', 0.95, 6571),
  wetSpray, rubberChirp,
  pop: () => tone((t) => 420 + 900 * t * 6, 0.09), ding: () => { const o = tone(1568, 1.1, (k) => (1 - k) ** 4); put(o, tone(2093, 1, (k) => (1 - k) ** 5), 0, 0.5); return o },
  whoosh: () => hiss(0.55, (k) => Math.sin(k * Math.PI) ** 2 * 2.6, (k) => 0.03 + 0.3 * k), tick: () => tone(1900, 0.03),
  scratch: () => { const o = hiss(0.42, (k) => (1 - k) * Math.abs(Math.sin(k * 14)) * 2.2, (k) => 0.7 - 0.5 * k); put(o, tone((t) => 900 - 1500 * t, 0.35), 0, 0.35); return o },
  dun: () => { const o = tone(98, 1.4, (k) => (1 - k) ** 2); put(o, tone(147, 1.2, (k) => (1 - k) ** 2), 0.02, 0.6); put(o, tone(104, 1.3, (k) => (1 - k) ** 2), 0, 0.5); return o },
}
export const { NOISES, sfx, isLoop, listSfx } = openSfxLibrary(RATE, generators)
export function writeWav(file, v) {
  const b = Buffer.alloc(44 + v.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + v.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(v.length * 2, 40)
  for (let i = 0; i < v.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(v[i]))) * 32000), 44 + i * 2)
  writeFileSync(file, b)
}
