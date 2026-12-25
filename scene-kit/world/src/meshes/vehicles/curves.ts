/** Curves and distance functions that car bodies are drawn with. All of them have continuous curvature, so reflections stay smooth. */

export type Fn = (t: number) => number
export type XY = [number, number]

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10) }
export const range = (n: number) => { const a: number[] = []; for (let i = 0; i < n; i++) a.push(i); return a }
/** n + 1 values from a to b */
export const steps = (a: number, b: number, n: number) => range(n + 1).map((i) => a + ((b - a) * i) / n)

/** Ramp that is 0 before -r and t after r, with a C2 bend in between. */
function ramp(t: number, r: number) {
  if (t <= -r) return 0
  if (t >= r) return t
  const s = t / r, q = s * s
  return (r * (-q * q + 6 * q + 8 * s + 3)) / 16
}
/** Straight lines through points [t, value, radius] with every corner rounded over its radius. Never overshoots. */
export function bend(pts: [number, number, number?][], r = 0.1): Fn {
  const m = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]))
  const k = m.slice(1).map((v, i) => [v - m[i], pts[i + 1][0], pts[i + 1][2] ?? r])
  const exact = (t: number) => { let v = pts[0][1] + m[0] * (t - pts[0][0]); for (const [d, at, rad] of k) v += d * ramp(t - at, rad); return v }
  // Bodies ask for these a million times, so they are read from a table of values and slopes; between two entries a cubic is exact enough.
  const lo = pts[0][0] - 0.6, hi = pts[pts.length - 1][0] + 0.6, n = Math.ceil((hi - lo) / 0.008), h = (hi - lo) / n
  let tab: Float64Array | null = null
  return (t) => {
    const x = (t - lo) / h
    if (!(x >= 0 && x < n)) return exact(t)
    if (!tab) { tab = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const a = lo + i * h; tab[i * 2] = exact(a); tab[i * 2 + 1] = ((exact(a + 1e-5) - exact(a - 1e-5)) / 2e-5) * h } }
    const i = x | 0, u = x - i, j = i * 2, a = tab[j], d = tab[j + 2] - a, p = tab[j + 1], q = tab[j + 3]
    return a + u * (p + u * (3 * d - 2 * p - q + u * (p + q - 2 * d)))
  }
}
/** Crease: 0 below, rising with slope 1 above, rounded over r. */
export const fold = ramp

/** Smooth maximum and minimum with a C2 blend of width k. */
export function smax(a: number, b: number, k: number) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + (h * h * h * k) / 6 }
export const smin = (a: number, b: number, k: number) => -smax(-a, -b, k)
export const bump = (t: number, w: number) => { const q = (t * t) / (w * w); return q > 12 ? 0 : Math.exp(-q) }

/** Round the corners of a polygon. A third number on a point is that corner's radius. */
export function fillet(pts: [number, number, number?][], r: number, closed = true, arc = 5): XY[] {
  const out: XY[] = [], n = pts.length
  pts.forEach((p, i) => {
    const rad = p[2] ?? r
    if (rad <= 0 || (!closed && (i === 0 || i === n - 1))) { out.push([p[0], p[1]]); return }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n]
    const ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1], al = Math.hypot(ax, ay), bl = Math.hypot(bx, by)
    const cut = Math.min(rad, al * 0.48, bl * 0.48)
    const s: XY = [p[0] + (ax / al) * cut, p[1] + (ay / al) * cut], e: XY = [p[0] + (bx / bl) * cut, p[1] + (by / bl) * cut]
    for (let k = 0; k <= arc; k++) { const t = k / arc, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]) }
  })
  return out
}

/** Signed distance to a closed outline, negative inside. */
export function sd(poly: XY[]) {
  const n = poly.length
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  return (x: number, y: number) => {
    const bx = Math.max(x0 - x, x - x1), by = Math.max(y0 - y, y - y1)
    if (bx > 0.2 || by > 0.2) return Math.max(bx, by)
    let d = Infinity, inside = false
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = poly[i], b = poly[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1]
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)), qx = wx - ex * t, qy = wy - ey * t
      d = Math.min(d, qx * qx + qy * qy)
      if (a[1] > y !== b[1] > y && x < (ex * (y - a[1])) / ey + a[0]) inside = !inside
    }
    return (inside ? -1 : 1) * Math.sqrt(d)
  }
}
export const blob = (pts: [number, number, number?][], r: number) => sd(fillet(pts, r))
