// RMS per video frame, including a partial final frame. Use absolute sample
// boundaries so fractional samples per frame never accumulate timing drift.
export function envelope(samples, sampleRate, fps) {
  if (![sampleRate, fps].every(n => Number.isFinite(n) && n > 0)) return []
  const frames = Math.ceil(samples.length * fps / sampleRate)
  const levels = []
  let peak = 0.05, i = 0
  for (let f = 0; f < frames; f++) {
    const end = Math.min(samples.length, Math.ceil((f + 1) * sampleRate / fps))
    const count = end - i
    let power = 0
    for (; i < end; i++) power += samples[i] ** 2
    const rms = count ? Math.sqrt(power / count) : 0
    levels.push(rms)
    peak = Math.max(peak, rms)
  }
  // Gate background noise and compress the range for quieter syllables.
  const gate = Math.max(0.003, peak * 0.025)
  return levels.map(rms => rms > gate ? Math.sqrt((rms - gate) / (peak - gate)) : 0)
}

// Approximate the balance between low and high vocal resonances. Each band
// keeps its filter history across frame boundaries. This is a lip-shape hint;
// it cannot identify individual vowels or establish a phoneme alignment.
function bandPower(samples, rate, fps, frames, hz) {
  const w = 2 * Math.PI * hz / rate, alpha = Math.sin(w) / 3
  const a = alpha / (1 + alpha), b = 2 * Math.cos(w) / (1 + alpha), c = (1 - alpha) / (1 + alpha)
  let prev = 0, prev2 = 0, i = 0
  return Array.from({ length: frames }, (_, f) => {
    const end = Math.min(samples.length, Math.ceil((f + 1) * rate / fps))
    let power = 0
    for (; i < end; i++) {
      const v = a * (samples[i] - (i < 2 ? 0 : samples[i - 2])) + b * prev - c * prev2
      power += v * v
      prev2 = prev; prev = v
    }
    return power
  })
}

export function articulation(samples, rate, fps) {
  const mouth = envelope(samples, rate, fps)
  if (!mouth.length || rate < 6000) return { mouth, lipRound: mouth.map(() => 0) }
  const low = bandPower(samples, rate, fps, mouth.length, 950)
  const high = bandPower(samples, rate, fps, mouth.length, 2300)
  const shape = mouth.map((open, i) => {
    if (!open) return 0
    const tilt = Math.log((low[i] + 1e-9) / (high[i] + 1e-9))
    return .82 * Math.tanh((tilt - .85) * .79) * Math.min(1, open * 2.5)
  })
  // Articulation spans adjacent sounds. A centred window avoids delaying
  // syllables, and silence still releases the actor to the authored pose.
  const radius = Math.max(1, Math.round(fps * .052))
  const lipRound = shape.map((_, i) => {
    if (!mouth[i]) return 0
    let sum = 0
    for (let j = -radius; j <= radius; j++) sum += (shape[i+j] ?? 0) * (radius + 1 - Math.abs(j))
    return sum / (radius + 1) ** 2
  })
  return { mouth, lipRound }
}

export function speechAt(cues, speaker, t, fps) {
  const pose = { mouth: 0, lipRound: 0 }
  if (!speaker || !(fps > 0)) return pose
  for (const cue of cues) {
    if (cue.by !== speaker || t < cue.at || t >= cue.at + cue.long) continue
    const frame = Math.floor((t - cue.at) * fps + 1e-9)
    if (cue.mouth?.[frame] > pose.mouth) {
      pose.mouth = cue.mouth[frame]
      pose.lipRound = cue.lipRound?.[frame] ?? 0
    }
  }
  return pose
}

export function mouthAt(cues, speaker, t, fps) {
  return speechAt(cues, speaker, t, fps).mouth
}
