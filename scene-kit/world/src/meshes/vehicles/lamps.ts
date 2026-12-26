import type { Form, Look, P, Tri, V3 } from './form'
import { move } from './form'
import { lerp, range, steps, type XY } from './curves'
import { sink, soften, split } from './shell'
import { CHROME, GLOSS } from './wheel'

/** led: projectors and light guides; halogen: bright bowls under clear glass; old: fluted glass with an amber corner; round: the same, round */
export type LampStyle = 'led' | 'halogen' | 'old' | 'round'
/** strip: light guides under smoked red; bar: one line of light; old: blocks of red, amber and white; round: rings */
export type TailStyle = 'strip' | 'bar' | 'old' | 'round'
/** Shape of the light guide in front */ export type Guide = 'low' | 'high' | 'hook' | 'none'

const DAYLIGHT: Look = { fx: 'led', color: 0xe9eef2, rough: 0.25 }, LIT: Look = { fx: 'led', color: 0xc4120d, rough: 0.25 }, RED: Look = { color: 0x7d0709, rough: 0.3, fx: 'lens' }, AMBER: Look = { color: 0xc05c08, rough: 0.25, fx: 'lens' }, CLEAR: Look = { color: 0xc9cdcf, rough: 0.2, fx: 'lens' }
const square = (r: number): [number, number][] => [[-r, -r], [r, -r], [r, r], [-r, r]]

/** Point of a piece of surface closest to a place in its own coordinates. */
export function nearest(T: Tri[], a: number, y: number, key: 'a' | 'b' = 'a'): P {
  let best = T[0][0], d = Infinity
  for (const t of T) {
    // Weights of the place inside this triangle; clamp to it if outside.
    const [p, q, r] = t, x0 = q[key] - p[key], y0 = q.y - p.y, x1 = r[key] - p[key], y1 = r.y - p.y, det = x0 * y1 - x1 * y0
    if (Math.abs(det) < 1e-12) continue
    let u = ((a - p[key]) * y1 - x1 * (y - p.y)) / det, v = (x0 * (y - p.y) - (a - p[key]) * y0) / det
    u = Math.min(1, Math.max(0, u)); v = Math.min(1 - u, Math.max(0, v))
    const w = 1 - u - v, mix = (f: 'x' | 'y' | 'z' | 'nx' | 'ny' | 'nz' | 'a' | 'b') => p[f] * w + q[f] * u + r[f] * v, e = (mix(key) - a) ** 2 + (mix('y') - y) ** 2
    if (e < d) { d = e; best = { x: mix('x'), y: mix('y'), z: mix('z'), nx: mix('nx'), ny: mix('ny'), nz: mix('nz'), a: mix('a'), b: mix('b') } }
    if (e < 1e-9) break
  }
  return best
}
/** Highest circles that fit into an outline, from the inside of the car outwards: [a, y, r] */
function rooms(d: (a: number, y: number) => number, line: XY[], n: number, most: number): [number, number, number][] {
  const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), a0 = Math.min(...xs), a1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const all = steps(a0, a1, 26).map((a) => steps(y0, y1, 14).reduce((b, y) => { const r = -d(a, y); return r > b[2] ? [a, y, r] as [number, number, number] : b }, [a, y0, 0] as [number, number, number]))
  const out: [number, number, number][] = []
  while (out.length < n) {
    const c = all.filter((p) => out.every((o) => Math.abs(o[0] - p[0]) > o[2] + Math.min(most, p[2]) * 0.92)).sort((p, q) => Math.min(most, q[2]) - Math.min(most, p[2]) || p[0] - q[0])[0]
    if (!c || c[2] < 0.016) break
    out.push([c[0], c[1], Math.min(most, c[2])])
  }
  return out.sort((p, q) => p[0] - q[0])
}
/** Part of an outline moved inwards; `keep` picks the points */
function inset(line: XY[], by: number, keep: (p: XY, n: XY) => boolean): XY[] {
  const n = line.length; let area = 0
  line.forEach((p, i) => { const q = line[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1] })
  const s = Math.sign(area), out: XY[] = []
  const at = line.map((p, i) => { const a = line[(i + n - 1) % n], b = line[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1, m: XY = [(-y / l) * s, (x / l) * s]; return [p, m] as const })
  // Start after a gap, so that the kept part is one piece.
  let first = at.findIndex(([p, m], i) => keep(p, m) && !keep(...at[(i + n - 1) % n])); if (first < 0) first = 0
  for (const i of range(n)) { const [p, m] = at[(first + i) % n]; if (!keep(p, m)) { if (out.length) break; continue } out.push([p[0] + m[0] * by, p[1] + m[1] * by]) }
  // Evenly spaced, so that the strip needs few points
  if (out.length < 2) return out
  const L = [0]; out.slice(1).forEach((p, i) => L.push(L[i] + Math.hypot(p[0] - out[i][0], p[1] - out[i][1])))
  return steps(0, L[L.length - 1], 16).map((t) => { let i = 1; while (i < L.length - 1 && L[i] < t) i++; const k = (t - L[i - 1]) / (L[i] - L[i - 1] || 1); return [lerp(out[i - 1][0], out[i][0], k), lerp(out[i - 1][1], out[i][1], k)] as XY })
}
const path = (T: Tri[], pts: XY[], key: 'a' | 'b', off: number) => pts.map(([a, y]) => { const p = nearest(T, a, y, key); return [p.x + p.nx * off, p.y + p.ny * off, p.z + p.nz * off] as V3 })

export function headlamp(k: Form, T: Tri[], d: (a: number, y: number) => number, line: XY[], style: LampStyle, guide: Guide, near: boolean) {
  if (!T.length) return
  if (!near) { k.sheet(T, { fx: 'projector', color: style === 'led' ? 0x3a3f44 : 0x9aa2a8, rough: 0.1, metal: 0.6, ao: 0.9 }); if (style === 'led' && guide !== 'none') k.sweep(path(T, inset(line, 0.012, (_, m) => (guide === 'high' ? m[1] < -0.4 : m[1] > 0.4)).filter((_, i) => i % 4 === 0), 'a', 0.003), square(0.006), DAYLIGHT, { cap: false }); return }
  const flat = T.flat(), a1 = Math.max(...flat.map((p) => p.a)), a0 = Math.min(...flat.map((p) => p.a)), wide = a1 - a0
  const [inside, rim] = split(T, (p) => d(p.a, p.y) + 0.005)
  k.sheet(rim, { ...GLOSS, ao: 0.7 })
  if (style === 'old' || style === 'round') {
    // Pressed glass, with the indicator in the outer corner
    const [glass, corner] = style === 'old' && wide > 0.3 ? split(inside, (p) => p.a - (a1 - 0.16)) : [inside, []]
    k.sheet(glass, { fx: 'flute', color: 0xb9bfc3, rough: 0.16 }, { lift: 0.004 })
    if (corner.length) k.sheet(corner, AMBER, { lift: 0.004 })
    const all = path(T, line.filter((_, i) => i % 2 === 0), 'a', 0.002)
    k.sweep(all, style === 'round' ? [[-0.012, -0.004], [0.012, -0.004], [0.008, 0.012], [-0.006, 0.014]] : square(0.006), style === 'round' ? CHROME : GLOSS, { closed: true, up: (i) => { const p = nearest(T, line[Math.min(line.length - 1, i * 2)][0], line[Math.min(line.length - 1, i * 2)][1]); return [p.nx, p.ny, p.nz] } })
    return
  }
  const led = style === 'led', deep = 0.07, s = sink(inside, deep, [-0.3, 0, 0.95])
  k.sheet(s.floor, led ? { color: 0x101214, rough: 0.4, metal: 0.3, ao: 0.7 } : { color: 0xaab0b4, rough: 0.18, metal: 0.9, ao: 0.6 }).sheet(soften(s.walls), led ? { color: 0x17191c, rough: 0.35, metal: 0.3, ao: 0.6 } : { color: 0x8d9296, rough: 0.2, metal: 0.8, ao: 0.6 })
  k.sheet(inside, { fx: 'glass', color: 0x1a1d20, metal: 0.07 })
  const put = (a: number, y: number, back: number) => { const p = nearest(T, a, y), yaw = p.nx * 0.35; return move(p.x - p.nx * back - yaw * 0.02, p.y, p.z - p.nz * back, 0, -yaw, 0).multiply(move(0, 0, 0, -Math.PI / 2)) }
  for (const [i, [a, y, r0]] of rooms(d, line, led ? 3 : 2, 0.058).entries()) {
    const r = r0 * 0.86
    if (led) {
      // Projector: a thick lens in a bright ring, held by a dark tube
      const at = put(a, y, 0.045)
      k.lathe([[r, -0.03], [r, 0.014], [r * 0.93, 0.018], [r * 0.86, 0.012], [r * 0.8, 0.002]], { color: 0x2b2e31, rough: 0.3, metal: 0.7 }, at, 20)
      k.lathe([[r * 0.83, 0.004], [r * 0.79, 0.009], [r * 0.74, 0.004]], CHROME, at, 20)
      k.lathe([[r * 0.76, 0.003], [r * 0.62, 0.014], [r * 0.36, 0.022], [0.001, 0.025]], { fx: i ? undefined : 'projector', color: 0x6f8290, rough: 0.05, metal: 0.65 }, at, 18)
    } else {
      // Bowl with a bulb and its cap
      const at = put(a, y, 0.02)
      k.lathe([[r, 0], [r * 0.92, -0.012], [r * 0.72, -0.028], [r * 0.42, -0.042], [0.012, -0.05]], i ? { ...CHROME, rough: 0.16 } : { ...CHROME, rough: 0.12 }, at, 20)
      k.lathe([[r * 1.04, -0.004], [r * 1.02, 0.004], [r * 0.97, 0.002]], { color: 0x3a3d40, rough: 0.3, metal: 0.6 }, at, 20)
      k.lathe([[0.011, -0.045], [0.011, -0.012], [0.007, -0.006], [0.001, -0.005]], i ? AMBER : { fx: 'projector', color: 0x55585c, rough: 0.2, metal: 0.8 }, at, 10)
    }
  }
  if (guide === 'none') return
  const strip = inset(line, 0.013, (p, m) => (guide === 'high' ? m[1] < -0.45 : guide === 'low' ? m[1] > 0.45 : m[1] > 0.3 || (m[0] > 0.3 && p[0] < a0 + wide * 0.4)))
  if (strip.length > 2) k.sweep(path(T, strip, 'a', -0.014), [[-0.008, -0.005], [0.004, -0.005], [0.004, 0.005], [-0.008, 0.005]], DAYLIGHT, { cap: false })
}

export function taillamp(k: Form, T: Tri[], d: (b: number, y: number) => number, line: XY[], style: TailStyle, near: boolean) {
  if (!T.length) return
  const flat = T.flat(), ys = flat.map((p) => p.y), y0 = Math.min(...ys), y1 = Math.max(...ys), bs = flat.map((p) => p.b), b0 = Math.min(...bs), b1 = Math.max(...bs), tall = y1 - y0 > (b1 - b0) * 0.9
  if (!near) { k.sheet(T, { ...RED, fx: undefined, color: style === 'old' ? 0x7d0709 : 0x4d0405, metal: 0 }); if (style !== 'old') k.sweep(path(T, tall ? steps(y0 + 0.02, y1 - 0.02, 3).map((y) => [(b0 + b1) / 2, y] as XY) : steps(b0 + 0.02, b1 - 0.04, 5).map((b) => [b, lerp(y0, y1, 0.5)] as XY), 'b', 0.004), square(0.007), LIT, { cap: false }); return }
  const [inside, rim] = split(T, (p) => d(p.b, p.y) + 0.004)
  k.sheet(rim, { ...GLOSS, ao: 0.6 })
  if (style === 'old') {
    // Blocks one above or beside the other, with a dark joint between them
    const t = (p: P) => (tall ? (y1 - p.y) / (y1 - y0) : (b1 - p.b) / (b1 - b0)), size = tall ? y1 - y0 : b1 - b0, j = 0.003 / size
    const [amber, r1] = split(inside, (p) => t(p) - 0.27), [, r2] = split(r1, (p) => t(p) - 0.27 - j), [red, r3] = split(r2, (p) => t(p) - 0.74), [, white] = split(r3, (p) => t(p) - 0.74 - j)
    k.sheet(inside, { ...GLOSS, ao: 0.4 }, { lift: -0.004 })
    k.sheet(amber, AMBER, { lift: 0.003 }).sheet(red, RED, { lift: 0.003 }).sheet(white, CLEAR, { lift: 0.003 })
    return
  }
  // A smoked red cover over a sunk tray with reflectors and light guides
  const { floor, walls } = sink(inside, 0.034)
  const [low, high] = split(floor, (p) => (tall ? p.y - lerp(y0, y1, 0.24) : p.y - lerp(y0, y1, 0.3))), [clear, side] = tall ? split(low, (p) => p.y - lerp(y0, y1, 0.13)) : split(low, (p) => p.b - lerp(b0, b1, 0.36))
  k.sheet(high, { color: 0x2c0506, rough: 0.35, metal: 0.4 }).sheet(clear, CLEAR).sheet(side, RED).sheet(soften(walls), { color: 0x240304, rough: 0.4, ao: 0.7 })
  k.sheet(inside, { fx: 'glass', color: 0x6a0608, metal: 0.3 })
  const guide = (pts: XY[], r: number, off = -0.016) => { if (pts.length > 1) k.sweep(path(T, pts, 'b', off), square(r), LIT, { cap: true }) }
  if (style === 'round') { for (const f of [0.78, 0.42]) { const c: XY = [(b0 + b1) / 2, (y0 + y1) / 2]; guide(line.filter((_, i) => i % 2 === 0).map(([b, y]) => [lerp(c[0], b, f), lerp(c[1], y, f)] as XY), 0.006) } return }
  // Along the outline, and lines across
  if (style === 'strip') guide(inset(line, 0.016, (_, m) => (tall ? m[0] > 0.35 || m[1] < -0.5 : m[1] < -0.35 || m[0] < -0.4)), 0.0055)
  if (tall) guide(steps(lerp(y0, y1, 0.36), lerp(y0, y1, 0.86), 8).map((y) => [lerp(b0, b1, 0.55), y] as XY), 0.008)
  else for (const v of style === 'bar' ? [0.52] : [0.44]) guide(steps(b0 + (style === 'bar' ? 0 : 0.03), b1 - 0.05, 14).map((b) => [b, lerp(y0, y1, v) + (b > 1 ? 0 : 0)] as XY).filter(([b, y]) => d(b, y) < -0.012), style === 'bar' ? 0.011 : 0.007)
  // Fins behind the cover
  if (!tall) for (const b of steps(b0 + 0.06, b1 - 0.08, 9)) if (d(b, lerp(y0, y1, 0.62)) < -0.02) { const p = nearest(floor, b, lerp(y0, y1, 0.62), 'b'); k.box(0.003, (y1 - y0) * 0.3, 0.018, 0, { color: 0x4a090b, rough: 0.3, metal: 0.4 }, p.x + p.nx * 0.008, p.y, p.z + p.nz * 0.008, 0, Math.atan2(p.nx, p.nz)) }
}
