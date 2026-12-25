// Soft shapes: a body part is written as a signed distance (negative inside) and turned into triangles once at start-up.
// Blending distances is what makes webbing, armpits and welds come out round instead of as crossing tubes.
export type Field = (x: number, y: number, z: number) => number

const { abs, atan2, cos, max, min, sin, sqrt } = Math
/** Math.hypot is many times slower than this, and shapes ask for millions of distances. */
export const hypot = (a: number, b: number, c = 0) => sqrt(a * a + b * b + c * c)
export const ramp = (a: number, b: number, v: number) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Smooth union: the two shapes melt together where they are within k of each other. */
export const melt = (a: number, b: number, k: number) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }

export const ellipsoid = (x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
  const a = x / rx, b = y / ry, c = z / rz, k0 = sqrt(a * a + b * b + c * c)
  if (k0 < 1e-4) return -min(rx, ry, rz)
  return (k0 * (k0 - 1)) / hypot(a / rx, b / ry, c / rz)
}
/** Line with a radius at each end. */
export const cone = (px: number, py: number, pz: number, a: readonly number[], b: readonly number[], ra: number, rb: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], x = px - a[0], y = py - a[1], z = pz - a[2]
  const t = min(1, max(0, (x * dx + y * dy + z * dz) / (dx * dx + dy * dy + dz * dz)))
  return hypot(x - dx * t, y - dy * t, z - dz * t) - (ra + (rb - ra) * t)
}

/** Smooth curve through rows of [position, value, value...], looked up from a dense table. */
export class Curve {
  private readonly data: Float32Array
  readonly from: number
  readonly to: number
  readonly width: number
  constructor(rows: readonly (readonly number[])[], private readonly n = 96) {
    this.width = rows[0].length - 1
    this.from = rows[0][0]; this.to = rows[rows.length - 1][0]
    this.data = new Float32Array((n + 1) * this.width)
    for (let i = 0; i <= n; i++) {
      const s = this.from + ((this.to - this.from) * i) / n
      let k = 0
      while (k < rows.length - 2 && s > rows[k + 1][0]) k++
      const a = rows[k], b = rows[k + 1], h = b[0] - a[0], t = (s - a[0]) / h
      for (let c = 1; c <= this.width; c++) {
        // Slopes that never overshoot, so a limb has no bulge its rows do not have.
        const d = (b[c] - a[c]) / h
        const slope = (i0: number) => { const p = rows[i0 - 1], q = rows[i0], r = rows[i0 + 1]; if (!p || !r) return d; const u = (q[c] - p[c]) / (q[0] - p[0]), v = (r[c] - q[c]) / (r[0] - q[0]); return u * v <= 0 ? 0 : (2 * u * v) / (u + v) }
        const m0 = slope(k), m1 = slope(k + 1), t2 = t * t, t3 = t2 * t
        this.data[i * this.width + c - 1] = (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * h * m1
      }
    }
  }
  at(s: number, c: number) {
    const f = min(1, max(0, (s - this.from) / (this.to - this.from))) * this.n, i = min(this.n - 1, f | 0), t = f - i, w = this.width
    return this.data[i * w + c] * (1 - t) + this.data[(i + 1) * w + c] * t
  }
  /** Slower, with a continuous slope: for shapes whose shading would show the table's steps. */
  soft(s: number, c: number) {
    const f = min(1, max(0, (s - this.from) / (this.to - this.from))) * this.n, i = min(this.n - 1, f | 0), t = f - i, w = this.width, d = this.data
    const p1 = d[i * w + c], p2 = d[(i + 1) * w + c], p0 = i ? d[(i - 1) * w + c] : 2 * p1 - p2, p3 = i < this.n - 1 ? d[(i + 2) * w + c] : 2 * p2 - p1
    return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))
  }
}

export interface Shell { position: Float32Array; normal: Float32Array; index: Uint32Array }
/** Grid lines from a to b; `step` may vary along the way. */
export function lines(a: number, b: number, step: number | ((v: number) => number)) {
  const o = [a]
  while (o[o.length - 1] < b) { const v = o[o.length - 1]; o.push(v + (typeof step === 'number' ? step : step(v))) }
  return o
}

/**
 * Surface of a field as a quad net (naive surface nets), then pulled exactly onto the field so that curves are true.
 * `keep` drops everything where it is negative and lays the open edge onto its border.
 */
export function shell(f: Field, X: number[], Y: number[], Z: number[], { eps = 0.4, keep, slack = 1.25 }: { eps?: number; keep?: Field; slack?: number } = {}): Shell {
  const nx = X.length, ny = Y.length, nz = Z.length, B = 4
  const val = new Float32Array(nx * ny * nz).fill(NaN), id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const at = (i: number, j: number, k: number) => { const q = id(i, j, k); let v = val[q]; if (v !== v) v = val[q] = f(X[i], Y[j], Z[k]); return v }
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], cells: number[] = []
  for (let bk = 0; bk < nz - 1; bk += B) for (let bj = 0; bj < ny - 1; bj += B) for (let bi = 0; bi < nx - 1; bi += B) {
    const i1 = min(nx - 1, bi + B), j1 = min(ny - 1, bj + B), k1 = min(nz - 1, bk + B)
    // One look at the middle tells whether the surface can pass through this block at all.
    const r = hypot(X[i1] - X[bi], Y[j1] - Y[bj], Z[k1] - Z[bk]) / 2
    if (abs(f((X[i1] + X[bi]) / 2, (Y[j1] + Y[bj]) / 2, (Z[k1] + Z[bk]) / 2)) > r * slack) continue
    for (let k = bk; k < k1; k++) for (let j = bj; j < j1; j++) for (let i = bi; i < i1; i++) {
      let mask = 0, n = 0, sx = 0, sy = 0, sz = 0
      const v = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)]
      for (let c = 0; c < 8; c++) if (v[c] < 0) mask |= 1 << c
      if (mask === 0 || mask === 255) continue
      for (const [a, b] of EDGES) if ((v[a] < 0) !== (v[b] < 0)) {
        const t = v[a] / (v[a] - v[b]), lx = (a & 1) + ((b & 1) - (a & 1)) * t, ly = ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t, lz = (a >> 2) + ((b >> 2) - (a >> 2)) * t
        sx += X[i] + (X[i + 1] - X[i]) * lx; sy += Y[j] + (Y[j + 1] - Y[j]) * ly; sz += Z[k] + (Z[k + 1] - Z[k]) * lz; n++
      }
      cell[id(i, j, k)] = pos.length / 3
      pos.push(sx / n, sy / n, sz / n); cells.push(i, j, k)
    }
  }
  const N = pos.length / 3, normal = new Float32Array(N * 3), g = [0, 0, 0]
  const grad = (x: number, y: number, z: number, e: number) => {
    const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e), q = 1 / (4 * e)
    g[0] = (a - b - c + d) * q; g[1] = (-a - b + c + d) * q; g[2] = (-a + b - c + d) * q
    return (a + b + c + d) / 4
  }
  for (let i = 0; i < N; i++) {
    const o = i * 3, ox = pos[o], oy = pos[o + 1], oz = pos[o + 2]
    for (let s = 0; s < 2; s++) {
      // The mean of the four samples stands in for the value in the middle.
      const d = grad(pos[o], pos[o + 1], pos[o + 2], eps) / max(0.2, g[0] * g[0] + g[1] * g[1] + g[2] * g[2])
      for (let c = 0; c < 3; c++) pos[o + c] -= g[c] * d
    }
    // A vertex that ran away sat in a fold too tight for the grid; its first guess is better.
    const [i0, j0, k0] = [cells[o], cells[o + 1], cells[o + 2]], lim = hypot(X[i0 + 1] - X[i0], Y[j0 + 1] - Y[j0], Z[k0 + 1] - Z[k0])
    if (!(hypot(pos[o] - ox, pos[o + 1] - oy, pos[o + 2] - oz) < lim)) { pos[o] = ox; pos[o + 1] = oy; pos[o + 2] = oz }
    grad(pos[o], pos[o + 1], pos[o + 2], eps * 2)
    const l = hypot(g[0], g[1], g[2]) || 1
    normal[o] = g[0] / l; normal[o + 1] = g[1] / l; normal[o + 2] = g[2] / l
  }
  const index: number[] = []
  const quad = (a: number, b: number, c: number, d: number, turn: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    const L = (p: number, q: number) => hypot(pos[p * 3] - pos[q * 3], pos[p * 3 + 1] - pos[q * 3 + 1], pos[p * 3 + 2] - pos[q * 3 + 2])
    const [p, q, r, s] = turn ? [a, d, c, b] : [a, b, c, d]
    if (L(p, r) < L(q, s)) index.push(p, q, r, p, r, s); else index.push(p, q, s, q, r, s)
  }
  for (let v = 0; v < N; v++) {
    const i = cells[v * 3], j = cells[v * 3 + 1], k = cells[v * 3 + 2], s = at(i, j, k) < 0
    if (j && k && s !== at(i + 1, j, k) < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], v, cell[id(i, j - 1, k)], !s)
    if (i && k && s !== at(i, j + 1, k) < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], v, cell[id(i, j, k - 1)], !s)
    if (i && j && s !== at(i, j, k + 1) < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], v, cell[id(i - 1, j, k)], !s)
  }
  if (!keep) return { position: Float32Array.from(pos), normal, index: Uint32Array.from(index) }

  const out = new Float32Array(N), used = new Int32Array(N).fill(-1), P: number[] = [], M: number[] = [], I: number[] = []
  for (let i = 0; i < N; i++) out[i] = keep(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
  const put = (i: number) => {
    if (used[i] >= 0) return used[i]
    let [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]
    if (out[i] < 0) for (let s = 0; s < 3; s++) { const e = 0.05 * eps + 1e-5, d = keep(x, y, z), a = (keep(x + e, y, z) - d) / e, b = (keep(x, y + e, z) - d) / e, c = (keep(x, y, z + e) - d) / e, q = d / max(1e-6, a * a + b * b + c * c); x -= a * q; y -= b * q; z -= c * q
      // Sliding to the border leaves a curved surface: step back onto it.
      const h = max(-4, min(4, f(x, y, z))); x -= normal[i * 3] * h; y -= normal[i * 3 + 1] * h; z -= normal[i * 3 + 2] * h }
    P.push(x, y, z); M.push(normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2])
    return (used[i] = P.length / 3 - 1)
  }
  for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [index[t], index[t + 1], index[t + 2]]; if (max(out[a], out[b], out[c]) > 0) { const u = put(a), v = put(b), w = put(c); if (min(out[a], out[b], out[c]) >= 0 || upright(P, M, u, v, w)) I.push(u, v, w) } }
  return { position: Float32Array.from(P), normal: Float32Array.from(M), index: Uint32Array.from(I) }
}
/** Pulling corners back to the cut can fold a triangle over; those are better left out. */
function upright(P: number[], M: number[], a: number, b: number, c: number) {
  a *= 3; b *= 3; c *= 3
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
  return x * (M[a] + M[b] + M[c]) + y * (M[a + 1] + M[b + 1] + M[c + 1]) + z * (M[a + 2] + M[b + 2] + M[c + 2]) > 0.9 * hypot(x, y, z)
}
/**
 * Give cloth an edge: along every open border the surface turns inwards by `thick` and runs back up the inside for `deep`.
 * `keep` is the same border function the shell was cut with; its slope says which way is out.
 */
export function lip(s: Shell, keep: Field, thick: number, deep: Field): Shell {
  const { position: p, normal: n, index } = s, seen = new Map<number, [number, number]>(), N = p.length / 3
  for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = index[t + e], b = index[t + ((e + 1) % 3)], k = min(a, b) * N + max(a, b)
    if (seen.has(k)) seen.delete(k); else seen.set(k, [a, b])
  }
  const P = Array.from(p), M = Array.from(n), I = Array.from(index), made = new Map<number, number>()
  const rim = (v: number) => {
    let q = made.get(v)
    if (q !== undefined) return q
    q = P.length / 3
    made.set(v, q)
    const [x, y, z] = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], [nx, ny, nz] = [n[v * 3], n[v * 3 + 1], n[v * 3 + 2]], e = thick * 0.2, k = keep(x, y, z)
    let gx = keep(x + e, y, z) - k, gy = keep(x, y + e, z) - k, gz = keep(x, y, z + e) - k
    const gn = gx * nx + gy * ny + gz * nz
    gx -= gn * nx; gy -= gn * ny; gz -= gn * nz
    const l = hypot(gx, gy, gz) || 1
    gx /= l; gy /= l; gz /= l
    const put = (o: number, i: number, ax: number, ay: number, az: number) => { P.push(x - nx * o + gx * i, y - ny * o + gy * i, z - nz * o + gz * i); M.push(ax, ay, az) }
    put(0, 0, nx * 0.5 - gx * 0.86, ny * 0.5 - gy * 0.86, nz * 0.5 - gz * 0.86)
    put(thick * 0.5, -thick * 0.35, -gx, -gy, -gz)
    put(thick, 0, -nx * 0.5 - gx * 0.86, -ny * 0.5 - gy * 0.86, -nz * 0.5 - gz * 0.86)
    put(thick, deep(x, y, z), -nx, -ny, -nz)
    return q
  }
  for (const [a, b] of seen.values()) { const u = rim(a), v = rim(b); for (let r = 0; r < 3; r++) I.push(v + r, u + r, u + r + 1, v + r, u + r + 1, v + r + 1) }
  return { position: Float32Array.from(P), normal: Float32Array.from(M), index: Uint32Array.from(I) }
}
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const

/** A limb along -z as radius over angle: an oval whose four half-axes change along the way, plus soft muscle bumps. */
export interface Bump { /** along the limb */ t: number; /** degrees, 0 = +x, 90 = +y */ a: number; amp: number; /** reach along the limb and round it, mm and degrees */ st: number; sa: number }
export class Limb {
  private readonly rows: Curve
  /** rows: [t, +x, -x, +y, -y, centre x, centre y] in mm */
  constructor(rows: number[][], private readonly bumps: Bump[] = [], readonly map: (t: number) => number = (t) => t) { this.rows = new Curve(rows, 48) }
  radius(a: number, t: number) {
    t = this.map(t)
    const c = cos(a), s = sin(a), R = this.rows, rx = R.soft(t, c > 0 ? 0 : 1), ry = R.soft(t, s > 0 ? 2 : 3)
    let r = 1 / hypot(c / rx, s / ry)
    for (const b of this.bumps) {
      const u = (t - b.t) / b.st
      if (abs(u) > 2.6) continue
      let d = a * 57.29578 - b.a
      d -= 360 * Math.round(d / 360)
      const w = d / b.sa
      if (abs(w) < 2.6) r += b.amp * Math.exp(-u * u - w * w)
    }
    return r
  }
  cx(t: number) { return this.rows.soft(this.map(t), 4) }
  cy(t: number) { return this.rows.soft(this.map(t), 5) }
  /** Distance in the limb's own frame, with t along it. */
  dist(x: number, y: number, t: number, grow = 0) {
    x -= this.cx(t); y -= this.cy(t)
    const a = atan2(y, x), r = this.radius(a, t), d = hypot(x, y) - r - grow
    if (abs(d) > 9) return d * 0.95
    const da = (this.radius(a + 0.05, t) - r) / (0.05 * max(r, 1)), dt = (this.radius(a, t + 2) - r) / 2
    return d / sqrt(1 + da * da + dt * dt)
  }
}
