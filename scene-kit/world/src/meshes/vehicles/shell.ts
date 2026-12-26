import type { P, Tri } from './form'
import { range } from './curves'

/**
 * Body panels. A body is described by a field that is negative inside and zero on the surface; its gradient gives exact
 * normals, so highlights glide over the panels however coarse the triangles are. Lines and openings are then cut in.
 */
export type Field = (x: number, y: number, z: number) => number

const E = 5e-4
let here = 0
/** Slope of the field from four samples at the corners of a tetrahedron; leaves the value at the point in `here`. */
function normal(F: Field, p: P) {
  const { x, y, z } = p, a = F(x + E, y - E, z - E), b = F(x - E, y - E, z + E), c = F(x - E, y + E, z - E), d = F(x + E, y + E, z + E)
  const u = a - b - c + d, v = c + d - a - b, w = b + d - a - c, l = Math.sqrt(u * u + v * v + w * w) || 1
  p.nx = u / l; p.ny = v / l; p.nz = w / l
  here = (a + b + c + d) / 4
  return l / (4 * E)
}
/** Put a point that is nearly on the surface exactly on it. */
export function settle(F: Field, p: P, n = 1) {
  for (let i = 0; i < n; i++) { const g = normal(F, p), d = here / Math.max(g, 0.2); p.x -= p.nx * d; p.y -= p.ny * d; p.z -= p.nz * d }
  normal(F, p)
}
/** Where a ray from inside leaves the body. */
export function hit(F: Field, o: [number, number, number], d: [number, number, number], far = 3): P {
  let a = 0, fa = F(...o), b = 0.1, fb = 0
  if (fa > 0) { a = -0.6; fa = F(o[0] + d[0] * a, o[1] + d[1] * a, o[2] + d[2] * a) }
  for (;; b += 0.12) {
    fb = F(o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b)
    if (fb > 0 || b > far) break
    a = b; fa = fb
  }
  let s = b
  for (let i = 0; i < 12; i++) {
    s = (a * fb - b * fa) / (fb - fa)
    const f = F(o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s)
    if (Math.abs(f) < 1e-6) break
    if (f > 0) { b = s; fb = f; fa *= 0.5 } else { a = s; fa = f; fb *= 0.5 }
  }
  const p: P = { x: o[0] + d[0] * s, y: o[1] + d[1] * s, z: o[2] + d[2] * s, nx: 0, ny: 0, nz: 0, a: 0, b: 0 }
  normal(F, p)
  return p
}

export interface Frame {
  /** Half width and ends of the box inside the body from which rays go out */
  w: number; zf: number; zr: number
  /** Heights of the rows on the sides for a place along the car, and the height where the shell rolls over to the top */
  rows: (z: number) => number[]; top: number
  xs: number[]; zs: number[]; corner: number
  /** Directions of the rows that roll over the edge, 0 level to 90 degrees up, both ends left out */ roll: (z: number) => number[]
}
/**
 * Right half (x >= 0) of a closed shell without floor: front, corner, side, corner, back, and over the edge to the top.
 * `a` on each point is the distance round the car from the middle of the front, `b` the distance from the middle of the back.
 */
export function shell(F: Field, s: Frame): Tri[] {
  type Col = { o: [number, number]; d: [number, number]; at: P[] }
  const cols: Col[] = [], { xs, zs } = s, n = xs.length
  for (const x of xs) cols.push({ o: [x, s.zf], d: [0, -1], at: [] })
  for (let i = 1; i < s.corner; i++) { const t = (i / s.corner) * Math.PI / 2; cols.push({ o: [s.w, s.zf], d: [Math.sin(t), -Math.cos(t)], at: [] }) }
  const s0 = cols.length
  for (const z of zs) cols.push({ o: [s.w, z], d: [1, 0], at: [] })
  const s1 = cols.length - 1
  for (let i = 1; i < s.corner; i++) { const t = (i / s.corner) * Math.PI / 2; cols.push({ o: [s.w, s.zr], d: [Math.cos(t), Math.sin(t)], at: [] }) }
  const r0 = cols.length
  for (let i = n - 1; i >= 0; i--) cols.push({ o: [xs[i], s.zr], d: [0, 1], at: [] })
  for (const c of cols) {
    for (const y of s.rows(c.o[1])) c.at.push(hit(F, [c.o[0], y, c.o[1]], [c.d[0], 0, c.d[1]]))
    for (const t of s.roll(c.o[1])) c.at.push(hit(F, [c.o[0], s.top, c.o[1]], [c.d[0] * Math.cos(t), Math.sin(t), c.d[1] * Math.cos(t)]))
  }
  const lid = zs.map((z) => xs.map((x) => hit(F, [x, s.top, z], [0, 1, 0])))
  const T: Tri[] = []
  const quad = (a: P, b: P, c: P, d: P) => {
    // Split along the shorter diagonal.
    const u = (a.x - c.x) ** 2 + (a.y - c.y) ** 2 + (a.z - c.z) ** 2, w = (b.x - d.x) ** 2 + (b.y - d.y) ** 2 + (b.z - d.z) ** 2
    if (u < w) T.push([a, b, c], [a, c, d]); else T.push([a, b, d], [b, c, d])
  }
  cols.forEach((c, i) => {
    // The last row of every column is on the edge of the lid.
    c.at.push(i < s0 ? lid[0][Math.min(i, n - 1)] : i <= s1 ? lid[i - s0][n - 1] : lid[zs.length - 1][i < r0 ? n - 1 : n - 1 - (i - r0)])
  })
  // Distance round the car, measured halfway up the side.
  const mid = Math.floor(s.rows(0).length / 2), len = [0]
  for (let i = 1; i < cols.length; i++) { const p = cols[i - 1].at[mid], q = cols[i].at[mid]; len.push(len[i - 1] + Math.hypot(p.x - q.x, p.z - q.z)) }
  const total = len[len.length - 1]
  cols.forEach((c, i) => c.at.forEach((p) => { p.a = len[i]; p.b = total - len[i] }))
  for (const row of lid) for (const p of row) if (!p.a && !p.b) { p.a = p.z < 0 ? 0 : total; p.b = total - p.a }
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < cols[i].at.length - 1; j++) quad(cols[i].at[j], cols[i].at[j + 1], cols[i + 1].at[j + 1], cols[i + 1].at[j])
  for (const i of range(zs.length - 1)) for (const j of range(n - 1)) quad(lid[i][j], lid[i + 1][j], lid[i + 1][j + 1], lid[i][j + 1])
  return T.filter(([a, b, c]) => area(a, b, c) > 1e-9)
}
function area(a: P, b: P, c: P) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z
  return Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
}

export type Cut = (p: P) => number
/** Move a point over the surface until f = 0. */
function slide(F: Field, f: Cut, p: P) {
  const v = f(p), h = 1e-3, d = (['x', 'y', 'z'] as const).map((k) => (f({ ...p, [k]: p[k] + h }) - v) / h), n = [p.nx, p.ny, p.nz]
  const o = d[0] * n[0] + d[1] * n[1] + d[2] * n[2], t = d.map((g, i) => g - o * n[i]), l = t[0] ** 2 + t[1] ** 2 + t[2] ** 2
  if (l < 0.05) return
  const k = Math.max(-0.05, Math.min(0.05, v / l))
  p.x -= t[0] * k; p.y -= t[1] * k; p.z -= t[2] * k
  settle(F, p)
}
/** Cut along f = 0. Returns the parts where f is negative and where it is positive. `tight` is for coarse triangles over strong curves. */
export function split(T: Tri[], f: Cut, F?: Field, tight = false): [Tri[], Tri[]] {
  const val = new Map<P, number>(), mids = new Map<P, Map<P, P>>(), neg: Tri[] = [], pos: Tri[] = []
  const at = (p: P) => { let v = val.get(p); if (v === undefined) { v = f(p); if (Math.abs(v) < 2e-4) v = 0; val.set(p, v) } return v }
  const mid = (a: P, b: P): P => {
    const had = mids.get(a)?.get(b) ?? mids.get(b)?.get(a)
    if (had) return had
    let lo = 0, hi = 1, fl = at(a), fh = at(b), p: P = a
    for (let i = 0; i < 6; i++) {
      const t = (lo * fh - hi * fl) / (fh - fl), u = 1 - t
      p = { x: a.x * u + b.x * t, y: a.y * u + b.y * t, z: a.z * u + b.z * t, nx: a.nx * u + b.nx * t, ny: a.ny * u + b.ny * t, nz: a.nz * u + b.nz * t, a: a.a * u + b.a * t, b: a.b * u + b.b * t }
      if (a.s !== undefined || b.s !== undefined) p.s = (a.s ?? 1) * u + (b.s ?? 1) * t
      if (a.t !== undefined && b.t !== undefined) p.t = a.t * u + b.t * t
      if (a.d || b.d) p.d = (a.d ?? 0) * u + (b.d ?? 0) * t
      const v = f(p)
      if (Math.abs(v) < 5e-5) break
      if (v > 0 === fh > 0) { hi = t; fh = v } else { lo = t; fl = v }
    }
    if (F) { settle(F, p, tight ? 3 : 1); if (tight) for (let i = 0; i < 5 && Math.abs(f(p)) > 2e-4; i++) slide(F, f, p) } else { const l = Math.hypot(p.nx, p.ny, p.nz) || 1; p.nx /= l; p.ny /= l; p.nz /= l }
    val.set(p, 0)
    if (!mids.has(a)) mids.set(a, new Map())
    mids.get(a)!.set(b, p)
    return p
  }
  for (const t of T) {
    const v = t.map(at)
    if (v.every((x) => x <= 0)) { neg.push(t); continue }
    if (v.every((x) => x >= 0)) { pos.push(t); continue }
    // Walk round the triangle and hand each side its polygon.
    const A: P[] = [], B: P[] = []
    for (const i of range(3)) {
      const j = (i + 1) % 3
      if (v[i] <= 0) A.push(t[i])
      if (v[i] >= 0) B.push(t[i])
      if (v[i] * v[j] < 0) { const m = mid(t[i], t[j]); A.push(m); B.push(m) }
    }
    for (const [poly, out] of [[A, neg], [B, pos]] as const) for (let i = 2; i < poly.length; i++) if (area(poly[0], poly[i - 1], poly[i]) > 1e-10) out.push([poly[0], poly[i - 1], poly[i]])
  }
  return [neg, pos]
}
/** Take out a strip of half width w along f = 0. */
export function groove(T: Tri[], f: Cut, w: number, F?: Field, tight = false): { rest: Tri[]; line: Tri[] } {
  const [a, b] = split(T, (p) => f(p) + w, F, tight), [line, c] = split(b, (p) => f(p) - w, F, tight)
  return { rest: [...a, ...c], line }
}

/** Edges that belong to one triangle only, in the winding of that triangle. */
export function edges(T: Tri[], keep: (a: P, b: P) => boolean = () => true): [P, P][] {
  const seen = new Map<P, Map<P, boolean>>()
  for (const t of T) for (const i of range(3)) { const a = t[i], b = t[(i + 1) % 3]; if (!seen.has(a)) seen.set(a, new Map()); seen.get(a)!.set(b, true) }
  const out: [P, P][] = []
  for (const t of T) for (const i of range(3)) { const a = t[i], b = t[(i + 1) % 3]; if (!seen.get(b)?.has(a) && keep(a, b)) out.push([a, b]) }
  return out
}
const shift = (p: P, d: [number, number, number]): P => ({ ...p, x: p.x + d[0], y: p.y + d[1], z: p.z + d[2] })
/** Sink a piece of surface by `depth`: returns the moved piece and the walls that lead down to it. `flare` narrows (negative) the bottom. */
export function sink(T: Tri[], depth: number, dir?: [number, number, number]): { floor: Tri[]; walls: Tri[] } {
  const down = (p: P): [number, number, number] => (dir ? [dir[0] * depth, dir[1] * depth, dir[2] * depth] : [-p.nx * depth, -p.ny * depth, -p.nz * depth])
  const to = new Map<P, P>(), low = (p: P) => { let q = to.get(p); if (!q) { q = shift(p, down(p)); to.set(p, q) } return q }
  const walls: Tri[] = []
  for (const [a, b] of edges(T)) walls.push(...wall(a, b, low(a), low(b)))
  return { floor: T.map((t) => t.map(low) as Tri), walls }
}
/** Two triangles from the edge a-b of a hole down to A-B, facing the middle of the hole. */
export function wall(a: P, b: P, A: P, B: P): Tri[] {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = A.x - a.x, wy = A.y - a.y, wz = A.z - a.z
  let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx
  const l = Math.hypot(nx, ny, nz) || 1
  nx /= l; ny /= l; nz /= l
  const n = (p: P): P => ({ ...p, nx, ny, nz }), p = n(a), q = n(b), r = n(A), s = n(B)
  return [[p, q, r], [q, s, r]]
}
/** Give walls one continuous normal per point, for round openings. */
export function soften(T: Tri[]): Tri[] {
  const sum = new Map<string, P>(), key = (p: P) => `${Math.round(p.x * 5e3)},${Math.round(p.y * 5e3)},${Math.round(p.z * 5e3)}`
  const out = T.map((t) => t.map((p) => {
    const k = key(p), q = sum.get(k)
    if (q) { q.nx += p.nx; q.ny += p.ny; q.nz += p.nz; return q }
    const c = { ...p }; sum.set(k, c); return c
  }) as Tri)
  for (const p of sum.values()) { const l = Math.hypot(p.nx, p.ny, p.nz) || 1; p.nx /= l; p.ny /= l; p.nz /= l }
  return out
}

/** Put points along f = 0 without taking anything out, so that a crease or a lip there stays crisp. */
export const etch = (T: Tri[], f: Cut, F: Field): Tri[] => { const [a, b] = split(T, f, F); for (const t of b) a.push(t); return a }
const probe: P = { x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, a: 0, b: 0 }
/** Slope of a cut within the surface at p */
function along(f: Cut, p: P): [number, number, number] {
  const h = 5e-4, v = f(p)
  Object.assign(probe, p); probe.x += h; const x = (f(probe) - v) / h; probe.x = p.x; probe.y += h; const y = (f(probe) - v) / h; probe.y = p.y; probe.z += h; const z = (f(probe) - v) / h
  const o = x * p.nx + y * p.ny + z * p.nz
  return [x - o * p.nx, y - o * p.ny, z - o * p.nz]
}
/** Outlines are drawn flat and projected; this makes their lines equally wide on slanted panels. */
export const even = (f: Cut): Cut => (p) => { const v = f(p); return Math.abs(v) > 0.08 ? v : v / Math.max(0.12, Math.hypot(...along(f, p)) || 1) }
/** Half the width of the strip in which the shader draws a shut line, metres; the slot itself is thinner. */
export const STRIP = 0.0062
/** A coarse edge can cross a rounded panel twice, or bridge the whole corner.
 * Bisect where linear interpolation misses the outline. Decide per edge and
 * share midpoints so adjacent faces get the same cuts. */
export function refinePanel(T: Tri[], f: Cut, F: Field): Tri[] {
  const values = new Map<P, number>(), mids = new Map<P, Map<P, P>>(), out: Tri[] = []
  const at = (p: P) => { let v = values.get(p); if (v === undefined) values.set(p, (v = f(p))); return v }
  const visit = (tri: Tri, depth: number) => {
    if (!depth) { out.push(tri); return }
    let longest = 2 * STRIP, edge = -1
    for (let i = 0; i < 3; i++) {
      const a = tri[i], b = tri[(i + 1) % 3], length = Math.hypot(a.z - b.z, a.y - b.y)
      if (length <= longest || Math.abs(at(a)) + Math.abs(at(b)) > length + 2 * STRIP) continue
      const mid = f({ ...a, z: (a.z + b.z) / 2, y: (a.y + b.y) / 2 })
      if (Math.abs(mid - (at(a) + at(b)) / 2) > STRIP / 6) { longest = length; edge = i }
    }
    if (edge < 0) { out.push(tri); return }
    const a = tri[edge], b = tri[(edge + 1) % 3], c = tri[(edge + 2) % 3]
    let m = mids.get(a)?.get(b) ?? mids.get(b)?.get(a)
    if (!m) {
      m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, nx: 0, ny: 0, nz: 0, a: (a.a + b.a) / 2, b: (a.b + b.b) / 2 }
      if (a.t !== undefined && b.t !== undefined) m.t = (a.t + b.t) / 2
      if (a.s !== undefined || b.s !== undefined) m.s = ((a.s ?? 1) + (b.s ?? 1)) / 2
      if (a.d || b.d) m.d = ((a.d ?? 0) + (b.d ?? 0)) / 2
      settle(F, m)
      if (!mids.has(a)) mids.set(a, new Map())
      mids.get(a)!.set(b, m)
    }
    visit([a, m, c], depth - 1)
    visit([m, b, c], depth - 1)
  }
  for (const tri of T) visit(tri, 12)
  return out
}
/** A shut line along f = 0. It lies in a strip of its own, so that the shader can draw slot and rolled edges finer than any triangle. */
export function seam(T: Tri[], f: Cut, F: Field, /** triangles to leave alone, where another line has been cut in the same place */ skip?: (p: P) => boolean): Tri[] {
  const val = new Map<P, number>(), at = (p: P) => { let v = val.get(p); if (v === undefined) val.set(p, (v = f(p))); return v }
  const rest: Tri[] = [], hit: Tri[] = []
  for (const t of T) { const a = at(t[0]), b = at(t[1]), c = at(t[2]); (Math.min(a, b, c) > STRIP || Math.max(a, b, c) < -STRIP || (skip && t.every(skip)) ? rest : hit).push(t) }
  if (!hit.length) return rest
  const [a, r] = split(hit, (p) => f(p) + STRIP, F), [strip, c] = split(r, (p) => f(p) - STRIP, F), to = new Map<P, P>()
  for (const t of a) rest.push(t)
  for (const t of c) rest.push(t)
  for (const t of strip) rest.push(t.map((p) => { let q = to.get(p); if (!q) to.set(p, (q = { ...p, t: Math.max(-1, Math.min(1, f(p) / STRIP)) })); return q }) as Tri)
  return rest
}
/** Press a hollow into a panel. f runs from 0 in its middle to 1 at the edge. */
export function dish(T: Tri[], f: Cut, depth: number, F: Field, rings = [1, 0.84, 0.64, 0.4]): Tri[] {
  const rest: Tri[] = []; let cur: Tri[] = []
  for (const t of T) (t.some((p) => f(p) < 1.6) ? cur : rest).push(t)
  for (const r of rings) cur = etch(cur, (p) => f(p) - r, F)
  const to = new Map<P, P>()
  for (const t of cur) rest.push(t.map((p) => {
    let q = to.get(p)
    if (q) return q
    const v = f(p)
    if (v >= 0.999) q = p
    else { const k = 1 - v * v, h = depth * k * k, dh = -4 * depth * v * k, g = along(f, p), x = p.nx + g[0] * dh, y = p.ny + g[1] * dh, z = p.nz + g[2] * dh, n = Math.hypot(x, y, z); q = { ...p, x: p.x - p.nx * h, y: p.y - p.ny * h, z: p.z - p.nz * h, nx: x / n, ny: y / n, nz: z / n, s: (p.s ?? 1) * (1 - 0.45 * k) } }
    to.set(p, q)
    return q
  }) as Tri)
  return rest
}

/** Region of another colour: where the cut is negative, or where all of several are. Bands need one cut for each edge, or coarse triangles would step over them. */
export type Area = Cut | Cut[]
export const inArea = (a: Area, p: P) => (Array.isArray(a) ? a.every((f) => f(p) < 0) : a(p) < 0)
export function carve(T: Tri[], a: Area, F: Field): [Tri[], Tri[]] {
  let rest: Tri[] = []
  for (const f of Array.isArray(a) ? a : [a]) { const [x, y] = split(T, f, F); T = x; rest = rest.concat(y) }
  return [T, rest]
}
