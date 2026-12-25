// Music and noises made from nothing, so that a film needs no licence for its sound.
import { writeFileSync } from 'node:fs'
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
export const NOISES = {
  pop: () => tone((t) => 420 + 900 * t * 6, 0.09), ding: () => { const o = tone(1568, 1.1, (k) => (1 - k) ** 4); put(o, tone(2093, 1, (k) => (1 - k) ** 5), 0, 0.5); return o },
  whoosh: () => hiss(0.55, (k) => Math.sin(k * Math.PI) ** 2 * 2.6, (k) => 0.03 + 0.3 * k), tick: () => tone(1900, 0.03),
  scratch: () => { const o = hiss(0.42, (k) => (1 - k) * Math.abs(Math.sin(k * 14)) * 2.2, (k) => 0.7 - 0.5 * k); put(o, tone((t) => 900 - 1500 * t, 0.35), 0, 0.35); return o },
  dun: () => { const o = tone(98, 1.4, (k) => (1 - k) ** 2); put(o, tone(147, 1.2, (k) => (1 - k) ** 2), 0.02, 0.6); put(o, tone(104, 1.3, (k) => (1 - k) ** 2), 0, 0.5); return o },
}
export const sfx = (n) => { if (!NOISES[n]) throw new Error(`No noise called ${n}: ${Object.keys(NOISES)}`); return NOISES[n]() }
export function writeWav(file, v) {
  const b = Buffer.alloc(44 + v.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + v.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(v.length * 2, 40)
  for (let i = 0; i < v.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(v[i]))) * 32000), 44 + i * 2)
  writeFileSync(file, b)
}
