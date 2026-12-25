// Raised pavements, worked out in the web worker: plain arrays only, no Three.js.
import type { RGB, Ring } from './shapes'

/** How far carriageways lie below the pavement, metres */
export const STEP = 0.12

/** What the edge of the pavement is made of in a country */
export interface KerbStyle {
  /** surface layer, average colour, width of the top and length of a stone in metres */ layer: number; color: RGB; wide: number; stone: number
  /** Stones painted in turn, see the kerb material: 0 none, 1 black and white, 2 black and yellow, 3 red and white, 4 all yellow */ paint: number
}
export interface KerbData { position: Float32Array; normal: Float32Array; color: Float32Array; /** metres along and across, surface layer, paint * 16 + length of a stone */ kerb: Float32Array; index: Uint32Array }

interface Piece { r: Ring; /** a way in at pavement level needs no step here */ x0: number; z0: number; x1: number; z1: number }

/** Everything that lies at the level of the carriageway, as small convex pieces, and the line round all of it. */
export class Hollow {
  private pieces: Piece[] = []
  private grid = new Map<number, Piece[]>()
  private key(i: number, j: number) { return (i + 500) * 4096 + j + 500 }
  /** Add a convex outline, either way round. */
  add(r: Ring) {
    let a = 0
    for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; a += r[i] * r[j + 1] - r[j] * r[i + 1] }
    if (Math.abs(a) < 1e-4) return
    if (a < 0) { const o: Ring = []; for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]); r = o }
    const p: Piece = { r, x0: Infinity, z0: Infinity, x1: -Infinity, z1: -Infinity }
    for (let i = 0; i < r.length; i += 2) { p.x0 = Math.min(p.x0, r[i]); p.x1 = Math.max(p.x1, r[i]); p.z0 = Math.min(p.z0, r[i + 1]); p.z1 = Math.max(p.z1, r[i + 1]) }
    this.pieces.push(p)
    for (let i = Math.floor(p.x0 / 8); i <= Math.floor(p.x1 / 8); i++) for (let j = Math.floor(p.z0 / 8); j <= Math.floor(p.z1 / 8); j++) { const k = this.key(i, j), l = this.grid.get(k); l ? l.push(p) : this.grid.set(k, [p]) }
  }
  strip(ax: number, az: number, bx: number, bz: number, w: number) {
    const l = Math.hypot(bx - ax, bz - az)
    if (l < 1e-3) return
    const nx = (-(bz - az) / l) * w / 2, nz = ((bx - ax) / l) * w / 2
    this.add([ax + nx, az + nz, ax - nx, az - nz, bx - nx, bz - nz, bx + nx, bz + nz])
  }
  disc(x: number, z: number, r: number, n = 14) { const o: Ring = []; for (let i = 0; i < n; i++) o.push(x + Math.cos((i / n) * 6.28318) * r, z + Math.sin((i / n) * 6.28318) * r); this.add(o) }
  has(x: number, z: number, not?: Piece) {
    for (const p of this.grid.get(this.key(Math.floor(x / 8), Math.floor(z / 8))) ?? []) {
      if (p === not || x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue
      let ok = true
      for (let i = 0, n = p.r.length; i < n && ok; i += 2) { const j = (i + 2) % n; if ((p.r[j] - p.r[i]) * (z - p.r[i + 1]) - (p.r[j + 1] - p.r[i + 1]) * (x - p.r[i]) < -0.004) ok = false }
      if (ok) return true
    }
    return false
  }
  /** The outer line inside the square 0..size, piece by piece; nx, nz points out of the hollow. */
  edge(size: number, fn: (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => void) {
    for (const p of this.pieces) {
      if (p.x1 < 0 || p.z1 < 0 || p.x0 > size || p.z0 > size) continue
      for (let i = 0, n = p.r.length; i < n; i += 2) {
        const j = (i + 2) % n, ax = p.r[i], az = p.r[i + 1], dx = p.r[j] - ax, dz = p.r[j + 1] - az, l = Math.hypot(dx, dz)
        if (l < 0.02) continue
        const nx = dz / l, nz = -dx / l, m = Math.max(1, Math.ceil(l / 0.4))
        let from = -1
        for (let q = 0; q <= m; q++) {
          let open = false
          if (q < m) { const t = (q + 0.5) / m, x = ax + dx * t + nx * 0.03, z = az + dz * t + nz * 0.03; open = x >= 0 && z >= 0 && x < size && z < size && !this.has(x, z, p) }
          if (open && from < 0) from = q
          if (!open && from >= 0) { fn(ax + (dx * from) / m, az + (dz * from) / m, ax + (dx * q) / m, az + (dz * q) / m, nx, nz); from = -1 }
        }
      }
    }
  }
}

export interface Arm { /** direction away from the junction */ ux: number; uz: number; /** half the width of the carriageway */ h: number; /** length of this first bit */ l: number }
/**
 * Round the corners of a junction. Calls back with the triangles between the two kerb lines and the curve;
 * `inner` is the same curve a little further into the road, for the gutter.
 */
export function corners(x: number, z: number, arms: Arm[], fn: (tri: Ring) => void, gutter: number, inner: (tri: Ring) => void) {
  if (arms.length < 2) return
  const list = arms.map((a) => ({ ...a, a: Math.atan2(a.uz, a.ux) })).sort((p, q) => p.a - q.a)
  list.forEach((p, i) => {
    const q = list[(i + 1) % list.length]
    let gap = q.a - p.a
    if (gap <= 0) gap += Math.PI * 2
    if (gap < 0.6 || gap > 2.6) return
    // Kerb lines: beside p on the side of q and beside q on the side of p. Where do they meet?
    const px = x - p.uz * p.h, pz = z + p.ux * p.h, qx = x + q.uz * q.h, qz = z - q.ux * q.h, det = p.ux * q.uz - p.uz * q.ux
    if (Math.abs(det) < 0.2) return
    const s = ((qx - px) * q.uz - (qz - pz) * q.ux) / det, cx = px + p.ux * s, cz = pz + p.uz * s, t = (cx - qx) * q.ux + (cz - qz) * q.uz
    const want = Math.min(6, Math.max(2.2, Math.min(p.h, q.h) * 1.35)), k = Math.tan(gap / 2)
    const reach = Math.min(want / k, 7, p.l - s - 0.5, q.l - t - 0.5), r = reach * k
    if (reach < 0.4 || r < 0.8) return
    const far = r / Math.sin(gap / 2), mid = p.a + gap / 2, ox = cx + Math.cos(mid) * far, oz = cz + Math.sin(mid) * far
    const a0 = Math.atan2(cz + p.uz * reach - oz, cx + p.ux * reach - ox)
    let a1 = Math.atan2(cz + q.uz * reach - oz, cx + q.ux * reach - ox)
    while (a1 - a0 > Math.PI) a1 -= Math.PI * 2
    while (a0 - a1 > Math.PI) a1 += Math.PI * 2
    const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 0.2))
    for (const [R, put] of [[r, fn], [r + gutter, inner]] as const) for (let i = 0; i < n; i++) {
      const u = a0 + ((a1 - a0) * i) / n, v = a0 + ((a1 - a0) * (i + 1)) / n
      put([cx, cz, ox + Math.cos(u) * R, oz + Math.sin(u) * R, ox + Math.cos(v) * R, oz + Math.sin(v) * R])
    }
  })
}

/** Kerb stones: an upright face with a worn, rounded edge and a flat top, or a sloping stone where a drive comes in. */
export class Kerbs {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private k: number[] = []; private i: number[] = []
  constructor(private s: KerbStyle) {}
  piece(ax: number, az: number, bx: number, bz: number, nx: number, nz: number, dropped: boolean, painted = true) {
    const { s } = this, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, u = ax * ux + az * uz
    // [out from the edge, height, normal outwards, normal up, metres across the stone]
    const rows: [number, number, number, number, number][] = dropped
      ? [[-0.42, -STEP + 0.003, -0.24, 0.97, 0], [0, 0.004, -0.24, 0.97, 0.44], [0, 0.004, 0, 1, 0.44], [s.wide, 0.004, 0, 1, 0.44 + s.wide]]
      : [[-0.012, -STEP - 0.01, -1, 0.05, 0], [0, -0.026, -0.98, 0.2, 0.1], [0.024, 0.004, -0.2, 0.98, 0.14], [s.wide, 0.004, 0, 1, 0.14 + s.wide]]
    const b = this.p.length / 3
    for (const [o, y, out, up, v] of rows) for (const [x, z, a] of [[ax, az, u], [bx, bz, u + l]]) {
      this.p.push(x + nx * o, y, z + nz * o); this.n.push(nx * out, up, nz * out); this.c.push(...s.color); this.k.push(a, v, s.layer, (dropped || !painted ? 0 : s.paint) * 16 + s.stone)
    }
    for (let r = 0; r < 3; r++) { if (dropped && r === 1) continue; const q = b + r * 2; this.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3) }
  }
  done(): KerbData { return { position: new Float32Array(this.p), normal: new Float32Array(this.n), color: new Float32Array(this.c), kerb: new Float32Array(this.k), index: new Uint32Array(this.i) } }
}
