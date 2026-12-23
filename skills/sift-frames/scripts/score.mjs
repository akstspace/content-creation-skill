// A local score. Each scene has eight plucked notes above a pair of bowed tones.
// The frame grid determines the attacks, sample count and silent tail.
export const rate = 24000
export function samples(t) {
  const count = (t.total * rate) / t.fps
  const pcm = new Float32Array(count)
  if (t.score === "silent") return pcm
  const roots = [50, 45, 47, 43, 50, 52, 47, 45]
  for (const s of t.shots) {
    const start = (s.start * rate) / t.fps,
      end = (s.end * rate) / t.fps,
      length = end - start
    const root = roots[s.index % roots.length]
    const note = (n) => (Math.PI * 2 * 440 * 2 ** ((root + n - 69) / 12)) / rate
    const bass = note(-12),
      fifth = note(-5)
    for (let j = 0; j < length; j++) {
      const a = Math.min(1, j / (rate * 0.26), (length - j) / (rate * 0.42))
      pcm[start + j] =
        a * (0.122 * Math.sin(j * bass) + 0.063 * Math.sin(j * fifth) + 0.046 * Math.sin(j * bass * 2.006))
    }
    const pitches = [0, 7, 12, 14, 19, 24, 26, 31]
    const melody = [2, 4, 3, 1, 0, 3, 2, 1]
    const beats = 8 * Math.max(1, Math.round(length / rate / 4))
    for (let k = 0; k < beats; k++) {
      const at = start + Math.round((length * k) / beats)
      const f = note(pitches[melody[k % 8] + ((s.seed + s.index) % 3)])
      const gain = k % 4 === 0 ? 0.3 : k % 2 === 0 ? 0.205 : 0.115
      for (let j = 0; j < rate * 2 && at + j < count; j++) {
        const x = j / rate
        pcm[at + j] +=
          gain *
          Math.min(1, x * 140) *
          Math.exp(-3.1 * x) *
          (Math.sin(f * j) +
            0.31 * Math.sin(f * j * 2.001) +
            0.16 * Math.exp(-7 * x) * Math.sin(f * j * 4.012))
      }
    }
  }
  for (let i = 0; i < count; i++)
    pcm[i] = 0.92 * Math.tanh(pcm[i] * 1.4) * Math.min(1, (count - i) / (rate * 0.18))
  return pcm
}
export function wave(t) {
  const pcm = samples(t),
    out = new Uint8Array(44 + 2 * pcm.length),
    v = new DataView(out.buffer)
  const put = (p, s) => out.set(new TextEncoder().encode(s), p)
  const word = (p, x) => v.setUint16(p, x, true),
    long = (p, x) => v.setUint32(p, x, true)
  put(0, "RIFF")
  long(4, out.length - 8)
  put(8, "WAVEfmt ")
  long(16, 16)
  word(20, 1)
  word(22, 1)
  long(24, rate)
  long(28, rate * 2)
  word(32, 2)
  word(34, 16)
  put(36, "data")
  long(40, out.length - 44)
  for (let i = 0; i < pcm.length; i++) v.setInt16(44 + 2 * i, Math.round(32767 * pcm[i]), true)
  return out
}
