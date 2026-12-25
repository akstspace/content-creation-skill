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

export function mouthAt(cues, speaker, t, fps) {
  if (!speaker || !(fps > 0)) return 0
  let open = 0
  for (const { by, at, long, mouth } of cues) {
    if (by !== speaker || t < at || t >= at + long) continue
    const frame = Math.floor((t - at) * fps + 1e-9)
    open = Math.max(open, mouth?.[frame] ?? 0)
  }
  return open
}
