import earcut from 'earcut'
import { Skin, rgb, type FacadeBuilder, type RGB } from '../shapes'

/** What a face is painted with: colour, skin and surface layer. */
export interface Paint { c: RGB; skin: Skin; l: number }
export const metal = (c: RGB | number): Paint => ({ c: typeof c === 'number' ? rgb(c) : c, skin: Skin.Metal, l: 0 })
/** Canvas; striped ones alternate with cream. */
export const cloth = (c: RGB | number, striped = false): Paint => ({ c: typeof c === 'number' ? rgb(c) : c, skin: Skin.Cloth, l: striped ? 1 : 0 })
export const glass = (c: RGB | number = 0x1d2a2e, l = 0): Paint => ({ c: typeof c === 'number' ? rgb(c) : c, skin: Skin.Glass, l })
export const trim = (c: RGB | number): Paint => ({ c: typeof c === 'number' ? rgb(c) : c, skin: Skin.Trim, l: 0 })
export const wallOf = (c: RGB | number, l: number): Paint => (l < 0 ? trim(c) : { c: typeof c === 'number' ? rgb(c) : c, skin: Skin.Wall, l })
export const dim = (p: Paint, k: number): Paint => ({ ...p, c: [p.c[0] * k, p.c[1] * k, p.c[2] * k] })

const DARK: RGB = [0.03, 0.03, 0.03]
/** Faces of a box, as seen by somebody in front of the facade. */
export const enum F { Front = 1, Left = 2, Right = 4, Top = 8, Bottom = 16, Back = 32, Sides = 6, Shown = 31, All = 63 }

/** A corner of a path along walls: x, z on the wall and how far one metre outwards moves it. */
export interface Corner { x: number; z: number; mx: number; mz: number }

/**
 * Draws in the plane of a facade: s runs to the right along it as seen from outside, y up, o out of the wall.
 * Leaves out faces nobody sees, which is most of the saving compared with plain boxes.
 */
export class Pen {
  ox = 0; oz = 0; sx = 1; sz = 0; nx = 0; nz = 1
  /** Texture position along the wall at s = 0; it falls with s because walls count from the right */ u0 = 0
  constructor(readonly out: FacadeBuilder, public seed: number, readonly v0 = 0) {}

  frame(x: number, z: number, sx: number, sz: number, u0 = 0) {
    this.ox = x; this.oz = z; this.sx = sx; this.sz = sz; this.nx = -sz; this.nz = sx; this.u0 = u0
    return this
  }
  /** Draw with a frame standing at right angles: on the right-hand (or left-hand) end of something that sticks out to `o`. */
  side(s: number, o: number, right: boolean, draw: () => void) {
    const { ox, oz, sx, sz, nx, nz, u0 } = this
    right ? this.frame(ox + sx * s + nx * o, oz + sz * s + nz * o, -nx, -nz) : this.frame(ox + sx * s, oz + sz * s, nx, nz)
    draw()
    this.frame(ox, oz, sx, sz, u0)
  }
  /** Draw with another frame, then go back. */
  within(x: number, z: number, sx: number, sz: number, draw: () => void) {
    const { ox, oz, sx: a, sz: b, u0 } = this
    this.frame(x, z, sx, sz)
    draw()
    this.frame(ox, oz, a, b, u0)
  }
  X(s: number, o: number) { return this.ox + this.sx * s + this.nx * o }
  /** Position along the wall of a point in the plan. */
  S(x: number, z: number) { return (x - this.ox) * this.sx + (z - this.oz) * this.sz }
  Z(s: number, o: number) { return this.oz + this.sz * s + this.nz * o }

  private v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, p: Paint) {
    const i = this.out.vert(x, y, z, nx, ny, nz, p.c)
    this.out.meta(u, v, 1, 99, p.skin, this.seed, p.l)
    return i
  }
  private quad4(i: number) { this.out.i.push(i, i + 1, i + 2, i, i + 2, i + 3) }
  /** Four corners (x, y, z, u, v each) with one normal. */
  private flat4(p: Paint, nx: number, ny: number, nz: number, ax: number, ay: number, az: number, au: number, av: number, bx: number, by: number, bz: number, bu: number, bv: number, cx: number, cy: number, cz: number, cu: number, cv: number, dx: number, dy: number, dz: number, du: number, dv: number) {
    const i = this.v(ax, ay, az, nx, ny, nz, au, av, p)
    this.v(bx, by, bz, nx, ny, nz, bu, bv, p); this.v(cx, cy, cz, nx, ny, nz, cu, cv, p); this.v(dx, dy, dz, nx, ny, nz, du, dv, p)
    this.quad4(i)
  }

  box(p: Paint, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, f: number = F.Shown) {
    const { sx, sz, nx, nz, u0, v0 } = this, v = y0 - v0, w = y1 - v0
    // a, b: left and right against the wall; c, d: left and right in front
    const ax = this.X(s0, o0), az = this.Z(s0, o0), bx = this.X(s1, o0), bz = this.Z(s1, o0), cx = this.X(s0, o1), cz = this.Z(s0, o1), dx = this.X(s1, o1), dz = this.Z(s1, o1)
    if (f & F.Front) this.flat4(p, nx, 0, nz, cx, y0, cz, u0 - s0, v, dx, y0, dz, u0 - s1, v, dx, y1, dz, u0 - s1, w, cx, y1, cz, u0 - s0, w)
    if (f & F.Back) this.flat4(p, -nx, 0, -nz, bx, y0, bz, u0 - s1, v, ax, y0, az, u0 - s0, v, ax, y1, az, u0 - s0, w, bx, y1, bz, u0 - s1, w)
    if (f & F.Left) this.flat4(p, -sx, 0, -sz, ax, y0, az, o0, v, cx, y0, cz, o1, v, cx, y1, cz, o1, w, ax, y1, az, o0, w)
    if (f & F.Right) this.flat4(p, sx, 0, sz, dx, y0, dz, o1, v, bx, y0, bz, o0, v, bx, y1, bz, o0, w, dx, y1, dz, o1, w)
    if (f & F.Top) this.flat4(p, 0, 1, 0, cx, y1, cz, s0, o1, dx, y1, dz, s1, o1, bx, y1, bz, s1, o0, ax, y1, az, s0, o0)
    if (f & F.Bottom) this.flat4(p, 0, -1, 0, ax, y0, az, s0, o0, bx, y0, bz, s1, o0, dx, y0, dz, s1, o1, cx, y0, cz, s0, o1)
  }

  /** Flat face through points s, y, o given counter-clockwise from its lower left corner as seen from the side it faces. */
  face(p: Paint, pts: number[], u = 0) {
    const w: number[] = []
    for (let i = 0; i < pts.length; i += 3) w.push(this.X(pts[i], pts[i + 2]), pts[i + 1], this.Z(pts[i], pts[i + 2]))
    this.poly(p, w, u)
  }
  /** The same in world coordinates x, y, z. Texture runs along the first edge; v starts at v. */
  poly(p: Paint, w: number[], u = 0, v = 0, convex = w.length <= 12) {
    const n = w.length
    let a = 0, b = 0, c = 0
    for (let i = 0; i < n; i += 3) {
      const j = (i + 3) % n
      a += (w[i + 1] - w[j + 1]) * (w[i + 2] + w[j + 2]); b += (w[i + 2] - w[j + 2]) * (w[i] + w[j]); c += (w[i] - w[j]) * (w[i + 1] + w[j + 1])
    }
    const l = Math.hypot(a, b, c)
    if (l < 1e-6) return
    a /= l; b /= l; c /= l
    let ex = w[3] - w[0], ey = w[4] - w[1], ez = w[5] - w[2]
    const el = Math.hypot(ex, ey, ez) || 1
    ex /= el; ey /= el; ez /= el
    const fx = b * ez - c * ey, fy = c * ex - a * ez, fz = a * ey - b * ex, i0 = this.out.count, flat: number[] = []
    for (let i = 0; i < n; i += 3) {
      const dx = w[i] - w[0], dy = w[i + 1] - w[1], dz = w[i + 2] - w[2], q = dx * ex + dy * ey + dz * ez, r = dx * fx + dy * fy + dz * fz
      flat.push(q, r)
      this.v(w[i], w[i + 1], w[i + 2], a, b, c, u + q, v + r, p)
    }
    if (convex) for (let i = 1; i + 1 < n / 3; i++) this.out.i.push(i0, i0 + i, i0 + i + 1)
    else this.tris(flat, i0)
  }
  /** Triangulate any simple outline of corners from i0 on that runs counter-clockwise. */
  tris(flat: number[], i0: number) {
    const n = flat.length / 2, put = (a: number, b: number, c: number) => {
      const abx = flat[b * 2] - flat[a * 2], aby = flat[b * 2 + 1] - flat[a * 2 + 1], acx = flat[c * 2] - flat[a * 2], acy = flat[c * 2 + 1] - flat[a * 2 + 1], d = abx * acy - acx * aby
      // Slivers a few millimetres wide only make sparkles.
      if (Math.abs(d) > 0.005 * Math.max(Math.abs(abx) + Math.abs(aby), Math.abs(acx) + Math.abs(acy))) d > 0 ? this.out.i.push(i0 + a, i0 + b, i0 + c) : this.out.i.push(i0 + a, i0 + c, i0 + b)
    }
    if (n === 3) { put(0, 1, 2); return }
    // Most outlines are convex, and then a fan will do.
    let round = n < 24
    for (let i = 0; i < n && round; i++) { const j = (i + 1) % n, k = (i + 2) % n; round = (flat[j * 2] - flat[i * 2]) * (flat[k * 2 + 1] - flat[j * 2 + 1]) - (flat[k * 2] - flat[j * 2]) * (flat[j * 2 + 1] - flat[i * 2 + 1]) > -1e-6 }
    if (round) for (let i = 1; i + 1 < n; i++) put(0, i, i + 1)
    else { const t = earcut(flat); for (let i = 0; i < t.length; i += 3) put(t[i], t[i + 1], t[i + 2]) }
  }
  /** Upright quad in the facade plane that shows a window, door or other picture. */
  opening(layer: number, s0: number, s1: number, y0: number, y1: number, o: number, seed: number) {
    const w = s1 - s0, h = y1 - y0, i = this.out.count, c: RGB = [1, 1, 1], { nx, nz } = this
    for (const [s, y] of [[s0, y0], [s1, y0], [s1, y1], [s0, y1]]) { this.out.vert(this.X(s, o), y, this.Z(s, o), nx, 0, nz, c); this.out.meta(s - s0, y - y0, w, h, Skin.Opening, seed, 0, layer) }
    this.quad4(i)
  }

  /**
   * A piece of a picture on a surface of its own: a shutter, a carved frame, the front of an oriel. Four corners s, y, o, u, v each, counter-
   * clockwise from the lower left as seen from the side it faces; u and v are shares of the picture, which would be w by h metres as a whole.
   */
  patch(layer: number, w: number, h: number, q: number[], seed: number, opaqueShop = false) {
    const { out, sx, sz, nx, nz } = this, as = q[5] - q[0], ay = q[6] - q[1], ao = q[7] - q[2], bs = q[15] - q[0], by = q[16] - q[1], bo = q[17] - q[2]
    const N = ay * bo - ao * by, M = ao * bs - as * bo, O = as * by - ay * bs, l = Math.hypot(N, M, O) || 1, X = (sx * N + nx * O) / l, Z = (sz * N + nz * O) / l, i = out.count
    // Surface 1 tells the shader that the picture lies on top: not set back, no shadow along its edge.
    for (let k = 0; k < 20; k += 5) { out.vert(this.X(q[k], q[k + 2]), q[k + 1], this.Z(q[k], q[k + 2]), X, M / l, Z, DARK); out.meta(q[k + 3] * w, q[k + 4] * h, w, h, Skin.Opening, seed, opaqueShop ? 2 : 1, layer) }
    this.quad4(i)
  }
  /** The same standing upright, from s0, o0 to s1, o1. */
  part(layer: number, w: number, h: number, u0: number, u1: number, v0: number, v1: number, s0: number, o0: number, s1: number, o1: number, y0: number, y1: number, seed: number, opaqueShop = false) {
    this.patch(layer, w, h, [s0, y0, o0, u0, v0, s1, y0, o1, u1, v0, s1, y1, o1, u1, v1, s0, y1, o0, u0, v1], seed, opaqueShop)
  }
  /** Row of bricks standing on end: a flat piece of wall with its pattern turned by a quarter. */
  soldiers(p: Paint, s0: number, s1: number, y0: number, y1: number, o: number, f: number = F.Front | F.Bottom) {
    const { nx, nz } = this
    if (f & F.Front) {
      const i = this.v(this.X(s0, o), y0, this.Z(s0, o), nx, 0, nz, y0, s0, p)
      this.v(this.X(s1, o), y0, this.Z(s1, o), nx, 0, nz, y0, s1, p); this.v(this.X(s1, o), y1, this.Z(s1, o), nx, 0, nz, y1, s1, p); this.v(this.X(s0, o), y1, this.Z(s0, o), nx, 0, nz, y1, s0, p)
      this.quad4(i)
    }
    if (f & ~F.Front) this.box(p, s0, s1, y0, y1, 0, o, f & ~F.Front)
  }
  /** Cable hanging between two points of the facade frame (s, y, o). */
  cable(p: Paint, a: [number, number, number], b: [number, number, number], sag: number, r = 0.009, n = 4) {
    let q = a
    for (let i = 1; i <= n; i++) { const k = i / n, c: [number, number, number] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k]; this.pipe(p, q, c, r, 3); q = c }
  }

  /** A shape in the plane of the facade (s, y pairs, counter-clockwise from the front) pushed from o0 out to o1. */
  prism(p: Paint, shape: number[], o0: number, o1: number, { back = false, front = true, rim = p as Paint | null, convex = shape.length === 6, u = 0 } = {}) {
    const n = shape.length, { nx, nz, u0, v0 } = this
    if (front) {
      const i0 = this.out.count
      for (let i = 0; i < n; i += 2) this.v(this.X(shape[i], o1), shape[i + 1], this.Z(shape[i], o1), nx, 0, nz, u + u0 - shape[i], shape[i + 1] - v0, p)
      if (convex) for (let i = 1; i + 1 < n / 2; i++) this.out.i.push(i0, i0 + i, i0 + i + 1)
      else this.tris(shape, i0)
    }
    if (back) {
      const i0 = this.out.count, r: number[] = []
      for (let i = n - 2; i >= 0; i -= 2) { this.v(this.X(shape[i], o0), shape[i + 1], this.Z(shape[i], o0), -nx, 0, -nz, u + u0 - shape[i], shape[i + 1] - v0, p); r.push(-shape[i], shape[i + 1]) }
      this.tris(r, i0)
    }
    if (rim) this.ribbon(rim, shape, o0, o1, true)
  }
  /** Such a shape without thickness; continues the texture of the wall it stands on. */
  plate(p: Paint, shape: number[], o = 0) { this.prism(p, shape, o, o, { rim: null }) }
  /** The edge of such a shape alone. Neighbouring pieces that bend gently are shaded as one curve. */
  ribbon(p: Paint, line: number[], o0: number, o1: number, closed = false) {
    const n = line.length / 2, m = closed ? n : n - 1, N: number[] = [], { sx, sz } = this
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n, ds = line[j * 2] - line[i * 2], dy = line[j * 2 + 1] - line[i * 2 + 1], l = Math.hypot(ds, dy) || 1
      N.push(dy / l, -ds / l)
    }
    let run = 0
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % n, len = Math.hypot(line[j * 2] - line[i * 2], line[j * 2 + 1] - line[i * 2 + 1])
      if (len < 1e-4) continue
      const soft = (k: number): [number, number] => {
        if (k < 0 || k >= m) { if (!closed) return [N[i * 2], N[i * 2 + 1]]; k = (k + m) % m }
        if (N[i * 2] * N[k * 2] + N[i * 2 + 1] * N[k * 2 + 1] < 0.8) return [N[i * 2], N[i * 2 + 1]]
        const a = N[i * 2] + N[k * 2], b = N[i * 2 + 1] + N[k * 2 + 1], l = Math.hypot(a, b)
        return [a / l, b / l]
      }
      const [as, ay] = soft(i - 1), [bs, by] = soft(i + 1), s = line[i * 2], y = line[i * 2 + 1], t = line[j * 2], z = line[j * 2 + 1]
      const k = this.v(this.X(s, o0), y, this.Z(s, o0), as * sx, ay, as * sz, run, o0, p)
      this.v(this.X(t, o0), z, this.Z(t, o0), bs * sx, by, bs * sz, run + len, o0, p)
      this.v(this.X(t, o1), z, this.Z(t, o1), bs * sx, by, bs * sz, run + len, o1, p)
      this.v(this.X(s, o1), y, this.Z(s, o1), as * sx, ay, as * sz, run, o1, p)
      this.quad4(k)
      run += len
    }
  }
  /**
   * A stone or board of thickness th lying on a line (s, y pairs from right to left) in the plane of the facade: coping of a gable, verge board.
   * It reaches from o0 to o1; the wall below is flush with `wall`, so the lip shows from below on both sides.
   */
  capping(p: Paint, line: number[], th: number, o0: number, o1: number, wall0: number, wall1: number, back = true) {
    const n = line.length / 2, up: number[] = []
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1)
      let d0s = line[i * 2] - line[a * 2], d0y = line[i * 2 + 1] - line[a * 2 + 1], d1s = line[b * 2] - line[i * 2], d1y = line[b * 2 + 1] - line[i * 2 + 1]
      if (i === 0) { d0s = d1s; d0y = d1y } else if (i === n - 1) { d1s = d0s; d1y = d0y }
      const l0 = Math.hypot(d0s, d0y) || 1, l1 = Math.hypot(d1s, d1y) || 1
      let as = d0y / l0 + d1y / l1, ay = -d0s / l0 - d1s / l1
      const l = Math.hypot(as, ay) || 1, k = th / Math.max(0.45, l / 2)
      as /= l; ay /= l
      up.push(line[i * 2] + as * k, line[i * 2 + 1] + ay * k)
    }
    this.ribbon(p, up, o0, o1)
    const { nx, nz, sx, sz } = this
    for (let i = 0; i + 1 < n; i++) {
      const s = line[i * 2], y = line[i * 2 + 1], t = line[i * 2 + 2], z = line[i * 2 + 3], us = up[i * 2], uy = up[i * 2 + 1], ut = up[i * 2 + 2], uz = up[i * 2 + 3], l = Math.hypot(t - s, z - y)
      if (l < 1e-4) continue
      // The line runs right to left, so the lower left corner is the far end.
      const put = (o: number, k: number) => {
        const i0 = this.v(this.X(t, o), z, this.Z(t, o), nx * k, 0, nz * k, 0, 0, p)
        this.v(this.X(s, o), y, this.Z(s, o), nx * k, 0, nz * k, l, 0, p); this.v(this.X(us, o), uy, this.Z(us, o), nx * k, 0, nz * k, l, th, p); this.v(this.X(ut, o), uz, this.Z(ut, o), nx * k, 0, nz * k, 0, th, p)
        k > 0 ? this.quad4(i0) : this.out.i.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2)
      }
      put(o1, 1)
      if (back) put(o0, -1)
      const as = -(z - y) / l, ay = (t - s) / l
      const lip = (a: number, b: number) => {
        const i0 = this.v(this.X(s, a), y, this.Z(s, a), as * sx, ay, as * sz, 0, a, p)
        this.v(this.X(s, b), y, this.Z(s, b), as * sx, ay, as * sz, 0, b, p); this.v(this.X(t, b), z, this.Z(t, b), as * sx, ay, as * sz, l, b, p); this.v(this.X(t, a), z, this.Z(t, a), as * sx, ay, as * sz, l, a, p)
        this.quad4(i0)
      }
      if (o1 - wall1 > 0.005) lip(wall1, o1)
      if (back && wall0 - o0 > 0.005) lip(o0, wall0)
    }
    // Close both ends
    for (const [i, k] of [[0, 1], [n - 1, -1]]) {
      const s = line[i * 2], y = line[i * 2 + 1], us = up[i * 2], uy = up[i * 2 + 1]
      k > 0 ? this.face(p, [s, y, o1, s, y, o0, us, uy, o0, us, uy, o1]) : this.face(p, [s, y, o0, s, y, o1, us, uy, o1, us, uy, o0])
    }
  }

  /** Moulding: a section (o, y pairs from the top against the wall, round the outside, to the bottom) drawn along s. */
  mould(p: Paint, s0: number, s1: number, y: number, section: number[], ends = true) {
    this.sweep(p, [{ x: this.X(s0, 0), z: this.Z(s0, 0), mx: this.nx, mz: this.nz }, { x: this.X(s1, 0), z: this.Z(s1, 0), mx: this.nx, mz: this.nz }], y, section, ends, ends)
  }
  /** The same along walls that turn corners; the path runs left to right as seen from outside. */
  sweep(p: Paint, path: Corner[], y: number, sec: number[], capL = true, capR = true) {
    let run = 0
    for (let k = 0; k + 1 < path.length; k++) {
      const a = path[k], b = path[k + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz)
      if (l < 1e-3) continue
      const tx = dx / l, tz = dz / l, nx = -tz, nz = tx
      let v = 0
      for (let i = 0; i + 3 < sec.length; i += 2) {
        const po = sec[i], py = y + sec[i + 1], qo = sec[i + 2], qy = y + sec[i + 3], d = Math.hypot(qo - po, qy - py)
        if (d < 1e-4) continue
        const no = -(qy - py) / d, ny = (qo - po) / d
        // Corners pull the ends of outer lines apart; texture follows the true position.
        const ua = run + a.mx * qo * tx + a.mz * qo * tz, ub = run + l + b.mx * qo * tx + b.mz * qo * tz
        const i0 = this.v(a.x + a.mx * qo, qy, a.z + a.mz * qo, nx * no, ny, nz * no, ua, -v - d, p)
        this.v(b.x + b.mx * qo, qy, b.z + b.mz * qo, nx * no, ny, nz * no, ub, -v - d, p)
        this.v(b.x + b.mx * po, py, b.z + b.mz * po, nx * no, ny, nz * no, ub, -v, p)
        this.v(a.x + a.mx * po, py, a.z + a.mz * po, nx * no, ny, nz * no, ua, -v, p)
        this.quad4(i0)
        v += d
      }
      run += l
    }
    const cap = (c: Corner, right: boolean) => {
      const w: number[] = [], n = sec.length
      for (let i = 0; i < n; i += 2) { const k = right ? i : n - 2 - i; w.push(c.x + c.mx * sec[k], y + sec[k + 1], c.z + c.mz * sec[k]) }
      this.poly(p, w, 0, 0, false)
    }
    if (capL) cap(path[0], false)
    if (capR) cap(path[path.length - 1], true)
  }

  /** Upright iron bar: three edges, two faces towards the viewer. */
  bar(p: Paint, s: number, y0: number, y1: number, o: number, r: number) {
    const { sx, sz, nx, nz } = this, k = 0.7071, i = this.out.count
    for (const y of [y0, y1]) {
      this.v(this.X(s - r, o), y, this.Z(s - r, o), (nx - sx) * k, 0, (nz - sz) * k, 0, y, p)
      this.v(this.X(s, o + r), y, this.Z(s, o + r), nx, 0, nz, r, y, p)
      this.v(this.X(s + r, o), y, this.Z(s + r, o), (nx + sx) * k, 0, (nz + sz) * k, r * 2, y, p)
    }
    this.out.i.push(i, i + 1, i + 4, i, i + 4, i + 3, i + 1, i + 2, i + 5, i + 1, i + 5, i + 4)
  }
  /** The cheapest bar: one face towards the viewer, or two back to back. */
  lath(p: Paint, s: number, y0: number, y1: number, o: number, r: number, both = false) { this.box(p, s - r, s + r, y0, y1, o, o, both ? F.Front | F.Back : F.Front) }
  /** The same seen from all sides. */
  post(p: Paint, s: number, y0: number, y1: number, o: number, r: number) {
    const i = this.out.count
    for (let k = 0; k < 3; k++) {
      const a = k * 2.0944 + 0.5236, c = Math.cos(a), d = Math.sin(a), nx = this.sx * c + this.nx * d, nz = this.sz * c + this.nz * d
      for (const y of [y0, y1]) this.v(this.X(s + c * r, o + d * r), y, this.Z(s + c * r, o + d * r), nx, 0, nz, k * r, y, p)
    }
    // A frame has s to the right and o towards you, so angles run clockwise seen from above.
    for (let k = 0; k < 3; k++) { const a = i + k * 2, b = i + ((k + 1) % 3) * 2; this.out.i.push(a, a + 1, b + 1, a, b + 1, b) }
  }
  /** Flat sheet seen from both sides, s, y, o corners as for `face`. */
  sheet(p: Paint, pts: number[], u = 0) {
    this.face(p, pts, u)
    const r: number[] = []
    for (let i = pts.length - 3; i >= 0; i -= 3) r.push(pts[i], pts[i + 1], pts[i + 2])
    // Start at the same corner, so stripes meet.
    this.face(p, [...r.slice(-6), ...r.slice(0, -6)], u)
  }
  /**
   * Canvas pinned along a level bar. Both sides use the same vertices in opposite order,
   * with the same grain and phase. Store the height above the hem in v and the hanging
   * length below the pins in z so the vertex shader can move the free edge only.
   */
  drape(p: Paint, a: number, b: number, y: number, o: number, columns: number, edge: (u: number) => number) {
    const { out, nx, nz } = this
    const phase = (a * 0.71 + y * 1.53 + this.seed * 13) % (Math.PI * 2)
    for (const side of [1, -1]) {
      for (let j = 0; j <= columns; j++) {
        const u = j / columns, s = a + (b - a) * u, h = edge(u), i = out.count
        for (const drop of [h, 0]) {
          out.vert(this.X(s, o), y - drop, this.Z(s, o), nx * side, 0, nz * side, p.c)
          out.meta(s - a, h - drop, drop, phase, Skin.Cloth, this.seed, p.l + 2, side < 0 ? 1 : 0)
        }
        if (j) {
          if (side > 0) out.i.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
          else out.i.push(i - 2, i + 1, i, i - 2, i - 1, i + 1)
        }
      }
    }
  }
  /** Round bar or pipe between two world points. */
  rod(p: Paint, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, sides = 6, r1 = r, caps = false) {
    let dx = bx - ax, dy = by - ay, dz = bz - az
    const l = Math.hypot(dx, dy, dz)
    if (l < 1e-4) return
    dx /= l; dy /= l; dz /= l
    // Any two directions square to the axis
    let ex = Math.abs(dy) > 0.9 ? 1 : -dz, ey = 0, ez = Math.abs(dy) > 0.9 ? 0 : dx
    const d = ex * dx + ey * dy + ez * dz
    ex -= dx * d; ey -= dy * d; ez -= dz * d
    const el = Math.hypot(ex, ey, ez)
    ex /= el; ey /= el; ez /= el
    const fx = dy * ez - dz * ey, fy = dz * ex - dx * ez, fz = dx * ey - dy * ex, i0 = this.out.count
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * 6.28318, ca = Math.cos(a), sa = Math.sin(a), x = ex * ca + fx * sa, y = ey * ca + fy * sa, z = ez * ca + fz * sa
      this.v(ax + x * r, ay + y * r, az + z * r, x, y, z, a * r, 0, p); this.v(bx + x * r1, by + y * r1, bz + z * r1, x, y, z, a * r, l, p)
    }
    for (let i = 0; i < sides; i++) { const a = i0 + i * 2, b = i0 + ((i + 1) % sides) * 2; this.out.i.push(a, b, b + 1, a, b + 1, a + 1) }
    if (caps) {
      const c = this.out.count
      for (let i = 0; i < sides; i++) { const a = (i / sides) * 6.28318, ca = Math.cos(a) * r1, sa = Math.sin(a) * r1; this.v(bx + ex * ca + fx * sa, by + ey * ca + fy * sa, bz + ez * ca + fz * sa, dx, dy, dz, ca, sa, p) }
      for (let i = 1; i + 1 < sides; i++) this.out.i.push(c, c + i, c + i + 1)
    }
  }
  /** The same with both ends in facade coordinates s, y, o. */
  pipe(p: Paint, a: [number, number, number], b: [number, number, number], r: number, sides = 6) {
    this.rod(p, this.X(a[0], a[2]), a[1], this.Z(a[0], a[2]), this.X(b[0], b[2]), b[1], this.Z(b[0], b[2]), r, sides)
  }
  /** Spin rows of radius, height (from the bottom up) round an upright axis. */
  lathe(p: Paint, x: number, z: number, y: number, rows: number[], sides: number, turn = 0) {
    const cs: number[] = []
    for (let i = 0; i <= sides; i++) { const a = turn + (i / sides) * 6.28318; cs.push(Math.cos(a), Math.sin(a)) }
    let v = 0
    for (let k = 0; k + 3 < rows.length; k += 2) {
      const r0 = rows[k], y0 = rows[k + 1], r1 = rows[k + 2], y1 = rows[k + 3], d = Math.hypot(r1 - r0, y1 - y0)
      if (d < 1e-4) continue
      const nr = (y1 - y0) / d, ny = (r0 - r1) / d, i0 = this.out.count
      for (let i = 0; i <= sides; i++) {
        const c = cs[i * 2], s = cs[i * 2 + 1], u = (i / sides) * 6.28318 * Math.max(r0, r1)
        this.v(x + c * r0, y + y0, z + s * r0, c * nr, ny, s * nr, u, v, p); this.v(x + c * r1, y + y1, z + s * r1, c * nr, ny, s * nr, u, v + d, p)
      }
      for (let i = 0; i < sides; i++) { const a = i0 + i * 2; if (r0 > 1e-4) this.out.i.push(a, a + 3, a + 2); if (r1 > 1e-4) this.out.i.push(a, a + 1, a + 3) }
      v += d
    }
  }
  /** Flat horizontal outline with holes, facing up or down. */
  deck(p: Paint, rings: number[][], y: number, up = true) {
    const flat: number[] = [], holes: number[] = []
    for (const r of rings) { if (flat.length) holes.push(flat.length / 2); for (const v of r) flat.push(v) }
    const t = earcut(flat, holes), i0 = this.out.count
    for (let i = 0; i < flat.length; i += 2) this.v(flat[i], y, flat[i + 1], 0, up ? 1 : -1, 0, flat[i], flat[i + 1], p)
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i], b = t[i + 1], c = t[i + 2], d = (flat[b * 2 + 1] - flat[a * 2 + 1]) * (flat[c * 2] - flat[a * 2]) - (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1])
      if (Math.abs(d) > 1e-9) d > 0 === up ? this.out.i.push(i0 + a, i0 + b, i0 + c) : this.out.i.push(i0 + a, i0 + c, i0 + b)
    }
  }
}
