/**
 * What can be seen from the street, without asking the graphics card. Buildings stand on the ground, so whatever is
 * behind one and does not reach above it is hidden. For many directions around the eye this keeps how steeply one has
 * to look up to see over the walls passed so far: a skyline for each of a few distances. A thing is hidden when the
 * skyline in front of it is higher than its top, all along its width.
 * After L. Downs, T. Akenine-Möller and C. Séquin, "Occlusion Horizons for Driving through Urban Scenery", 2001.
 */
const N = 2048, STEP = (Math.PI * 2) / N
/** Distances at which a skyline is kept, metres */
const RINGS = [7, 12, 19, 28, 40, 55, 75, 100, 135, 180, 240, 320]
const COS = Float64Array.from({ length: N }, (_, i) => Math.cos(i * STEP)), SIN = Float64Array.from({ length: N }, (_, i) => Math.sin(i * STEP))
/** Room for walking on before the skyline is made again, metres */
export const SLACK = 0.45

/** Walls of one part of the world, five numbers each: ax, az, bx, bz, top; outside on the side of (bz - az, ax - bx). */
export interface Walls { x: number; z: number; size: number; walls: Float32Array }

export class Sight {
  x = NaN; y = 0; z = NaN
  /** Counts up whenever the answers may have changed */
  version = 0
  private sky = RINGS.map(() => new Float32Array(N))
  private from = -1

  /** Cosine-weighted fraction of skylight stopped by nearby walls. The horizon
   * buffer already records tan(elevation) in uniformly spaced directions. */
  skyObstruction() {
    const ring = this.sky[5] // 55 m: nearby streets, independent of the streaming limit
    let sum = 0
    for (let i=0; i<N; i+=8) {
      const slope = ring[i]
      if (slope > 0) sum += 1 - 1/(1+slope*slope)
    }
    return sum * 8 / N
  }

  /** Look around from here. Returns false when the last skyline still holds. `stamp` changes when walls come or go. */
  update(x: number, y: number, z: number, parts: Iterable<Walls>, stamp: number) {
    if (this.from === stamp && Math.hypot(x - this.x, z - this.z) < SLACK * 0.75 && Math.abs(y - this.y) < 0.35) return false
    this.x = x; this.y = y; this.z = z; this.from = stamp; this.version++
    const { sky } = this, most = RINGS[RINGS.length - 1]
    for (const s of sky) s.fill(-Infinity)
    for (const p of parts) {
      const ox = p.x - x, oz = p.z - z, w = p.walls
      if (Math.hypot(Math.max(ox, 0, -ox - p.size), Math.max(oz, 0, -oz - p.size)) > most) continue
      for (let i = 0; i < w.length; i += 5) {
        const ax = w[i] + ox, az = w[i + 1] + oz, bx = w[i + 2] + ox, bz = w[i + 3] + oz, ex = bx - ax, ez = bz - az
        // Only walls that face the eye: the ones behind belong to the same house.
        const facing = -ax * ez + az * ex
        if (facing <= 0 || Math.min(ax * ax + az * az, bx * bx + bz * bz) > most * most) continue
        let a = Math.atan2(az, ax), b = Math.atan2(bz, bx)
        if (b - a > Math.PI) b -= Math.PI * 2; else if (a - b > Math.PI) a -= Math.PI * 2
        if (a > b) { const t = a; a = b; b = t }
        const up = w[i + 4] - y, cross = ax * ez - az * ex
        for (let k = Math.ceil(a / STEP - 1e-9), to = Math.floor(b / STEP + 1e-9); k <= to; k++) {
          const j = ((k % N) + N) % N, d = cross / (COS[j] * ez - SIN[j] * ex)
          if (!(d > 0.05 && d <= most)) continue
          let r = 0
          while (RINGS[r] < d) r++
          const s = up / d
          if (s > sky[r][j]) sky[r][j] = s
        }
      }
    }
    // Whatever hides things from 12 m on also does from 19 m on.
    for (let r = 1; r < sky.length; r++) { const a = sky[r - 1], b = sky[r]; for (let i = 0; i < N; i++) if (a[i] > b[i]) b[i] = a[i] }
    return true
  }

  /** Is everything in this upright box, from the ground to `top`, behind houses? Errs on the side of visible. */
  hides(x0: number, z0: number, x1: number, z1: number, top: number) {
    x0 -= this.x; x1 -= this.x; z0 -= this.z; z1 -= this.z
    const near = Math.hypot(Math.max(x0, 0, -x1), Math.max(z0, 0, -z1)) - SLACK
    if (!(near > RINGS[0])) return false
    const mid = Math.atan2((z0 + z1) / 2, (x0 + x1) / 2)
    let lo = 0, hi = 0
    for (const x of [x0, x1]) for (const z of [z0, z1]) { let a = Math.atan2(z, x) - mid; a -= Math.PI * 2 * Math.round(a / (Math.PI * 2)); if (a < lo) lo = a; if (a > hi) hi = a }
    return this.behind(mid + lo, mid + hi, near, Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1)), top)
  }
  /** The same for something round, such as a tree */
  hidesAt(x: number, z: number, radius: number, top: number) {
    x -= this.x; z -= this.z
    const d = Math.hypot(x, z), near = d - radius - SLACK
    if (!(near > RINGS[0])) return false
    const a = Math.atan2(z, x), w = Math.asin(Math.min(1, radius / d))
    return this.behind(a - w, a + w, near, d + radius, top)
  }
  private behind(a: number, b: number, near: number, far: number, top: number) {
    let r = RINGS.length - 1
    while (RINGS[r] > near) r--
    const sky = this.sky[r], up = top - this.y, s = (up > 0 ? up / near : up / far) + 0.35 / near, more = SLACK / near
    for (let k = Math.floor((a - more) / STEP), to = Math.ceil((b + more) / STEP); k <= to; k++) if (!(sky[((k % N) + N) % N] >= s)) return false
    return true
  }
}

/** How far one gets from (x, y, z) towards (tx, ty, tz) before a house is in the way: 0..1 of the distance. */
export function reach(parts: Iterable<Walls>, x: number, y: number, z: number, tx: number, ty: number, tz: number) {
  let best = 1
  const dx = tx - x, dz = tz - z
  for (const p of parts) {
    const ox = x - p.x, oz = z - p.z
    if (Math.max(ox, ox + dx) < -30 || Math.min(ox, ox + dx) > p.size + 30 || Math.max(oz, oz + dz) < -30 || Math.min(oz, oz + dz) > p.size + 30) continue
    const w = p.walls
    for (let i = 0; i < w.length; i += 5) {
      const ex = w[i + 2] - w[i], ez = w[i + 3] - w[i + 1], den = dx * ez - dz * ex
      if (Math.abs(den) < 1e-9) continue
      const rx = w[i] - ox, rz = w[i + 1] - oz, t = (rx * ez - rz * ex) / den, u = (rx * dz - rz * dx) / den
      if (t >= 0 && t < best && u >= 0 && u <= 1 && y + (ty - y) * t < w[i + 4]) best = t
    }
  }
  return best
}
