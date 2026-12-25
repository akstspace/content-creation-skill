import { Skin, type RGB } from '../shapes'
import type { Site } from './front'
import { F, dim, trim, type Paint } from './pen'

/** Leafy surface: the grass texture in a darker green. */
export const leaves = (t: Site, c: RGB = [0.055, 0.1, 0.028]): Paint => ({ c, skin: Skin.Wall, l: Math.max(0, t.p.surface('grass')) })

const PETALS: RGB[] = [[0.62, 0.03, 0.04], [0.72, 0.1, 0.22], [0.75, 0.7, 0.62], [0.6, 0.25, 0.02], [0.3, 0.06, 0.4]]
/** Trough with plants that spill over the front. */
export function flowerBox(t: Site, a: number, b: number, y: number, o: number, k: number, tint = PETALS[Math.floor(k * 97) % PETALS.length]) {
  const { pen } = t, pot = trim(k < 0.5 ? [0.32, 0.12, 0.06] : [0.09, 0.1, 0.09]), leaf = leaves(t), H = 0.17, D = 0.18, n = Math.max(2, Math.round((b - a) / 0.3))
  pen.box(pot, a, b, y, y + H, o, o + D, F.Shown)
  for (let i = 0; i < n; i++) {
    const s0 = a + ((b - a) * i) / n, s1 = a + ((b - a) * (i + 1)) / n, m = (s0 + s1) / 2, q = (k * 31 + i * 0.37) % 1, u = 0.12 + q * 0.16, d = 0.06 + ((q * 7) % 1) * 0.16
    // A leafy tuft: high in the middle, hanging in front
    pen.face(leaf, [s0 - 0.02, y + H - d, o + D + 0.04, s1 + 0.02, y + H - d * 0.6, o + D + 0.04, m, y + H + u * 0.6, o + D + 0.07])
    pen.face(leaf, [s1 + 0.03, y + H - d * 0.2, o + D + 0.02, s1, y + H + u * 0.7, o + 0.04, m, y + H + u, o + D * 0.5, m, y + H + u * 0.6, o + D + 0.07])
    pen.face(leaf, [m, y + H + u * 0.6, o + D + 0.07, m, y + H + u, o + D * 0.5, s0, y + H + u * 0.7, o + 0.04, s0 - 0.03, y + H - d * 0.2, o + D + 0.02])
    const c = trim([tint[0] * (0.8 + q * 0.4), tint[1], tint[2]])
    for (let j = 0; j < 3; j++) { const s = s0 + ((q * (3 + j * 5) + j * 0.33) % 1) * (s1 - s0), z = y + H + (j - 0.7) * 0.07, e = 0.035; pen.face(c, [s, z - e, o + D + 0.09, s + e, z, o + D + 0.08, s, z + e, o + D + 0.07, s - e, z, o + D + 0.08]) }
  }
}

/** Lumpy ball of leaves, wider than high; every one a little different. */
export function bush(t: Site, x: number, z: number, y: number, R: number, H: number, k: number, c: Paint) {
  const { out } = t.pen, n = R < 0.3 ? 6 : 8, rows = R < 0.3 ? 3 : 4, i0 = out.count, j = (a: number, b: number) => 0.8 + 0.4 * ((k * 91.7 + a * 0.618 + b * 0.377) % 1)
  for (let r = 0; r <= rows; r++) {
    const v = r / rows, w = Math.sin(0.55 + v * 2.55), h = (1 - Math.cos(0.35 + v * 2.75)) / 1.97
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28318 + r * 0.39, q = r === rows ? 0.12 : w * j(i, r), C = Math.cos(a), S = Math.sin(a), up = r === rows ? 0.95 : (v - 0.35) * 1.1, l = Math.hypot(1, up)
      // Dark inside and below, light on top
      const m = 0.62 + v * 0.55
      out.vert(x + C * R * q, y + H * h * (r === rows ? 1 : 0.86 + 0.14 * j(r, i)), z + S * R * q, C / l, up / l, S / l, [c.c[0] * m, c.c[1] * m, c.c[2] * m])
      out.meta(a * R, v * H * 1.5, 1, 99, c.skin, t.pen.seed, c.l)
    }
  }
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const a = i0 + r * n + i, b = i0 + r * n + ((i + 1) % n); out.i.push(a, a + n, b + n, a, b + n, b) }
  for (let i = 1; i + 1 < n; i++) out.i.push(i0 + rows * n, i0 + rows * n + i + 1, i0 + rows * n + i)
}
/** Arching leaves from one point, like a palm or a dracaena in a pot. */
function fronds(t: Site, x: number, z: number, y: number, R: number, H: number, k: number, c: Paint) {
  const { pen } = t, n = y > 6 ? 5 : 7
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28318 + k * 9, q = 0.75 + 0.5 * ((k * 57 + i * 0.618) % 1), C = Math.cos(a), S = Math.sin(a), w = R * 0.17, X = x + C * R * 0.5 * q, Z = z + S * R * 0.5 * q, Y = y + H * (0.72 + 0.28 * q), ex = x + C * R * 1.1 * q, ez = z + S * R * 1.1 * q, ey = y + H * (0.45 + 0.4 * ((k * 31 + i * 0.37) % 1))
    const lit = dim(c, 0.8 + q * 0.4)
    pen.poly(lit, [x, y, z, X - S * w, Y, Z + C * w, ex, ey, ez, X + S * w, Y, Z - C * w])
    pen.poly(dim(lit, 0.7), [x, y, z, X + S * w, Y, Z - C * w, ex, ey, ez, X - S * w, Y, Z + C * w])
  }
}
/** Fern in a hanging basket: fronds arch out and droop below it. */
export function fern(t: Site, x: number, z: number, y: number, R: number, k: number) {
  const { pen } = t, c = leaves(t, [0.06, 0.13, 0.032]), n = 9
  pen.lathe(trim([0.12, 0.07, 0.04]), x, z, y - 0.12, [0, 0, 0.09, 0.03, 0.13, 0.13], 6, k)
  for (let i = 0; i < n; i++) {
    const q = 0.75 + 0.5 * ((k * 57 + i * 0.618) % 1), a = (i / n) * 6.28318 + k * 9, C = Math.cos(a), S = Math.sin(a), w = R * 0.2, lit = dim(c, 0.75 + q * 0.45)
    /** Edge of the leaf at a distance and height, w to one side of its middle */
    const at = (r: number, h: number, m: number) => [x + C * r - S * m, y + h, z + S * r + C * m]
    const A = [0.02, 0.02, 0.4], B = [R * 0.6 * q, R * 0.42 * q, 1], E = [R * 1.05 * q, -R * (0.35 + 0.5 * q), 0.15]
    for (const [p, r] of [[A, B], [B, E]]) { const f = [at(p[0], p[1], -w * p[2]), at(p[0], p[1], w * p[2]), at(r[0], r[1], w * r[2]), at(r[0], r[1], -w * r[2])]; pen.poly(lit, f.flat()); pen.poly(dim(lit, 0.65), f.reverse().flat()) }
  }
}
/** Pots in a row, no two alike. */
export function plants(t: Site, a: number, b: number, y: number, o: number, k: number) {
  const { pen } = t, n = Math.max(1, Math.min(4, Math.floor((b - a) / 0.5)))
  for (let i = 0; i < n; i++) {
    const q = (k * 41 + i * 0.618) % 1, s = a + ((i + 0.3 + q * 0.4) / n) * (b - a), x = pen.X(s, o), z = pen.Z(s, o), R = 0.11 + q * 0.06, H = 0.2 + q * 0.1, up = 0.28 + ((q * 7) % 1) * 0.45, tone = leaves(t, [0.05 + q * 0.03, 0.1 + ((q * 3) % 1) * 0.05, 0.028])
    pen.lathe(trim(q < 0.7 ? [0.3, 0.12, 0.06] : [0.4, 0.38, 0.34]), x, z, y, [R * 0.72, 0, R, H, 0, H - 0.02], 6, q)
    q * 5 % 1 < 0.6 ? fronds(t, x, z, y + H - 0.03, R * 2.6, up, q, tone) : bush(t, x, z, y + H - 0.05, R * 1.7, up * 0.85, q, tone)
  }
}
