import { CODES, LETTERS, LINES, UNIT } from './borders'

/** One border line: whose land it bounds (one country at a coast, two between neighbours), and its corners as lon, lat. */
interface Line { of: string[]; p: Float32Array }
let lines: Line[] | null = null

/** Unpack the letters of borders.ts; done once, on the first question. */
function unpack() {
  const codes = CODES.split(' '), value = new Map([...LETTERS].map((c, i) => [c, i])), out: Line[] = []
  let at = 0, x = 0, y = 0
  const next = () => {
    let v = 0, shift = 0, b: number
    do { b = value.get(LINES[at++])!; v |= (b & 31) << shift; shift += 5 } while (b & 32)
    return v & 1 ? -(v + 1) / 2 : v / 2
  }
  while (at < LINES.length) {
    const n = next(), of = Array.from({ length: next() }, () => codes[next()]), p = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) { p[i * 2] = (x += next()) * UNIT; p[i * 2 + 1] = (y += next()) * UNIT }
    out.push({ of, p })
  }
  return out
}

/** The country a point is in, ISO 3166 alpha-2 in lower case. Out at sea it is the nearest one. */
export function isoAt(lat: number, lon: number): string {
  lines ??= unpack()
  lon = ((((lon + 180) % 360) + 360) % 360) - 180
  // Look east: a country whose outline is crossed an odd number of times has the point inside.
  const odd = new Set<string>()
  for (const { of, p } of lines) for (let i = 2; i < p.length; i += 2) {
    const y0 = p[i - 1], y1 = p[i + 1]
    if (y0 > lat === y1 > lat || p[i - 2] + ((lat - y0) / (y1 - y0)) * (p[i] - p[i - 2]) < lon) continue
    for (const c of of) if (!odd.delete(c)) odd.add(c)
  }
  if (odd.size) return odd.values().next().value!

  const k = Math.cos((lat * Math.PI) / 180)
  let best = Infinity, name = 'us'
  for (const { of, p } of lines) for (let i = 2; i < p.length; i += 2) {
    // The short way round, also across the date line.
    const near = (v: number) => ((v - lon + 540) % 360) - 180
    const ax = near(p[i - 2]) * k, ay = p[i - 1] - lat, dx = (p[i] - p[i - 2]) * k, dy = p[i + 1] - p[i - 1]
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), d = (ax + dx * t) ** 2 + (ay + dy * t) ** 2
    if (d < best) { best = d; name = of[0] }
  }
  return name
}
