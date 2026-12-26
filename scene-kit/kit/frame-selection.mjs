/** Zero-based frame numbers in a single shot. Put a limit on saved PNGs
 * so a typo in a range cannot fill the output volume. */
export function selectFrames(spec, count) {
  const frames = new Set()
  for (const token of String(spec).split(',')) {
    const match = /^(\d+)(?:-(\d+))?$/.exec(token.trim())
    if (!match) throw new Error('Use frame numbers or ranges, for example --at 0,7-12,42')
    const first = Number(match[1]), last = Number(match[2] ?? match[1])
    if (last < first || last >= count) throw new RangeError(`Frame range ${token} must be in order and inside 0–${count - 1}`)
    for (let i = first; i <= last; i++) {
      frames.add(i)
      if (frames.size > 120) throw new RangeError('Select at most 120 frames for inspection')
    }
  }
  return [...frames].sort((a, b) => a - b)
}
