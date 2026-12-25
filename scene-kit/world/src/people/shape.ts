/**
 * The shape of a person, lofted from outlines measured on the pictures. The pictures are
 * laid out for exactly this surface. No imports.
 * Metres, front towards -z, person's right towards +x, standing with the arms held away from the body.
 */

/** Rows run from top to bottom (shoes: heel to toe). */
export interface Body {
  tall: number
  /** y, left x, right x, front z, back z; from the neck to the crotch or the hem */
  torso: number[][]
  /** Height of the neckline in front, beside and behind */
  collar: number[]
  /** Peak of a cap: height of its top and underside, how much lower it hangs at the sides, half width */
  brim?: number[]
  /** Right, left: y, x0, x1, z0, z1 from the hip to the ankle */
  legs: number[][][]
  /** Right, left: x, y, z, half width, half depth from the shoulder to the wrist */
  arms: number[][][]
  /** Right, left: wrist x, y, z, direction x, y, length, half breadth */
  hands: number[][]
  /** Right, left: z, x, half width, top, bottom from heel to toe */
  shoes: number[][][]
  /** y, half width, front z without nose or peak, front z, half width of what sticks out in front, back z, half width of the face without the hair beside it */
  head: number[][]
  /** Eye x, then the heights of crown, brow, eye, nose base, mouth, chin, neck */
  face: number[]
  /** Centre y, z, half height, half depth, distance of the rim from the middle of the head */
  ear?: number[]
  /** Bun, plait or backpack: y, x, half width, front z, back z */
  extra?: { kind: 'bun' | 'tail' | 'pack'; rows: number[][] }
  /** The backpack, where the head has a bun or plait of its own */
  pack?: { kind: 'pack'; rows: number[][] }
  /** Bone pivots by name, x y z */
  joints: Record<string, number[]>
  /** Skirt or coat: its hem hangs from the legs */
  skirt: boolean
  /** Lower edge of the upper garment in front, beside and behind; `tuck`: it goes into the trousers there instead */
  waist?: number[]; tuck?: boolean
  /** Height at which a short sleeve ends, and short trouser legs */
  sleeve?: number; shorts?: number
  /** Legs without cloth down to the shoe */
  bare?: boolean
  /** Skin instead of cloth at the neckline, 0..9 for each column of the torso */
  nape?: string
  /** Thickness of the sole */
  sole?: number
  /** Hair of the head: how it grows, and where, as rows of digits over the chart of the head (0 skin, 9 hair) */
  hair?: { style: Style; map: string[] }
  /** Worn on top: see `stole` */
  stole?: Stole
  /** Face mask */
  mask?: boolean
  /** Folds of a hanging hem: how many round the body and how deep, metres */
  folds?: number[]
  /** Quilted jacket: seams per height of the chart of the torso, how far the filling stands out */
  quilt?: number[]
}
export type Style = 'short' | 'back' | 'part' | 'bob' | 'afro' | 'curls' | 'crop' | 'none'
/** A length of cloth on the shoulders: a scarf wound round the neck, a shawl hanging in front with its ends behind, the end of a sari over the left shoulder; or the strap of a bag, both straps of a backpack. */
export interface Stole { kind: 'scarf' | 'shawl' | 'pallu' | 'strap' | 'straps'; width: number; thick: number; ends: number }

/** Bones, right side first. `hem` carries the lower part of a skirt in front, `back` behind, `grip` takes the shape of a hand to its place, `phone` is shrunk to nothing while the pocket has it. */
export const BONES = ['pelvis', 'chest', 'head', 'upperR', 'foreR', 'handR', 'thighR', 'shankR', 'footR', 'toeR', 'hemR', 'upperL', 'foreL', 'handL', 'thighL', 'shankL', 'footL', 'toeL', 'hemL', 'phone', 'gripR', 'gripL', 'backR', 'backL'] as const
export type Bone = (typeof BONES)[number]
const b = (n: Bone) => BONES.indexOf(n)

/** One picture for the head and one for the clothes, so that heads and clothes can be mixed. */
export const PICS = { head: [640, 640], cloth: [1024, 640] } as const
export const GUTTER = 6
/** What a surface is made of */
export const Kind = { Cloth: 0, Head: 1, Hand: 2, Shoe: 3, Phone: 4, Hair: 5, Mask: 6, Stole: 7 } as const

/**
 * A grid of points. vs: where each row sits in its chart, 0..1; chart: place in the picture, x y w h (none for plain parts);
 * flip: the left side shows the picture of the right one mirrored; lying: rows run along the chart instead of down.
 */
export interface Part { id: string; rows: number; cols: number; vs: number[]; pic: 'head' | 'cloth' | null; chart: readonly [number, number, number, number]; flip: boolean; lying: boolean; bones: [number, number, number, number]; at: number; kind: number; /** rows (how many, or which) and column step kept in the middle and far versions; 0 leaves the part out */ mid: Keep; far: Keep }
type Keep = [number | number[], number]
/** Even steps from a to b: n of them, without a itself. */
const seq = (a: number, z: number, n: number) => Array.from({ length: n }, (_, i) => a + ((z - a) * (i + 1)) / n)

export const HEAD = { up: 18, lid: 5, nose: 12, lip: 6, chin: 8 }
/** Row of the eyes, the mouth and the chin on the head */
export const EYE_ROW = HEAD.up + HEAD.lid, MOUTH_ROW = EYE_ROW + HEAD.nose + HEAD.lip, CHIN_ROW = MOUTH_ROW + HEAD.chin
const HEAD_ROWS = CHIN_ROW + 9
/** Rows of the torso: tucked in, rim, then neckline to armpit, armpit to waist, the edge there, waist to hem, hem. */
const T = { pit: 18, waist: 32, low: 46, rows: 49 }
/** Rows of a limb: to the edge of a short sleeve or shorts, and to the wrist or ankle. */
const L = { cap: 5, step: 14, end: 26, rows: 29 }

const part = (id: string, vs: number[], segs: number, pic: Part['pic'], chart: Part['chart'], bones: Bone[], kind: number, mid: Keep, far: Keep, lying = false): Part =>
  ({ id, rows: vs.length, cols: segs + 1, vs, pic, chart, flip: id.endsWith('L') && id !== 'stole', lying, bones: [0, 1, 2, 3].map((i) => b(bones[i] ?? bones[0])) as Part['bones'], at: 0, kind, mid, far })
const even = (n: number) => Array.from({ length: n }, (_, i) => i / (n - 1))
const TORSO_V = [0, 0.004, 0.008, ...seq(0.008, 0.3, T.pit - 2), ...seq(0.3, 0.585, T.waist - T.pit), 0.59, 0.595, ...seq(0.595, 0.975, T.low - T.waist - 2), 0.988, 1]
const LIMB_V = [0, ...seq(0, 0.47, L.step - 1), 0.48, 0.49, ...seq(0.49, 0.975, L.end - L.step - 2), 0.985, 0.993, 1]

/** Hair: cards of CARD_ROWS x 2 points each, at places that are the same on every head. */
export const CARDS = 560, CARD_ROWS = 4
const TORSO_MID = [1, 4, 7, 10, 14, 18, 22, 27, 32, 34, 38, 42, 46, 48], TORSO_FAR = [2, 8, 18, 32, 46], LIMB_MID = [0, 3, 6, 9, 12, 14, 16, 20, 23, 26, 28], LIMB_FAR = [0, 5, 14, 26]
const LEG = [640, 0, 224, 448] as const, ARM = [864, 0, 160, 320] as const, SHOE = [864, 320, 160, 176] as const, EAR = [0, 544, 80, 96] as const
export const PARTS: Part[] = [
  part('head', even(HEAD_ROWS), 64, 'head', [0, 0, 640, 544], ['chest', 'head'], Kind.Head, [20, 4], [7, 8]),
  part('torso', TORSO_V, 48, 'cloth', [0, 0, 640, 640], ['pelvis', 'chest', 'hemR', 'hemL'], Kind.Cloth, [TORSO_MID, 3], [TORSO_FAR, 6]),
  part('legR', LIMB_V, 20, 'cloth', LEG, ['pelvis', 'thighR', 'shankR', 'footR'], Kind.Cloth, [LIMB_MID, 2], [LIMB_FAR, 5]),
  part('legL', LIMB_V, 20, 'cloth', LEG, ['pelvis', 'thighL', 'shankL', 'footL'], Kind.Cloth, [LIMB_MID, 2], [LIMB_FAR, 5]),
  part('armR', LIMB_V, 20, 'cloth', ARM, ['chest', 'upperR', 'foreR', 'handR'], Kind.Cloth, [LIMB_MID, 2], [LIMB_FAR, 5]),
  part('armL', LIMB_V, 20, 'cloth', ARM, ['chest', 'upperL', 'foreL', 'handL'], Kind.Cloth, [LIMB_MID, 2], [LIMB_FAR, 5]),
  part('shoeR', even(20), 24, 'cloth', SHOE, ['shankR', 'footR', 'toeR'], Kind.Shoe, [7, 3], [3, 6]),
  part('shoeL', even(20), 24, 'cloth', SHOE, ['shankL', 'footL', 'toeL'], Kind.Shoe, [7, 3], [3, 6]),
  part('earR', even(13), 24, 'head', EAR, ['head'], Kind.Head, [5, 4], [0, 0]),
  part('earL', even(13), 24, 'head', EAR, ['head'], Kind.Head, [5, 4], [0, 0]),
  part('knot', even(17), 16, 'head', [88, 544, 552, 96], ['chest', 'head'], Kind.Head, [7, 4], [4, 4], true),
  part('pack', even(17), 16, 'cloth', [640, 448, 224, 192], ['chest', 'head'], Kind.Cloth, [7, 2], [4, 4]),
  part('phone', even(4), 4, null, [0, 0, 1, 1], ['phone'], Kind.Phone, [4, 1], [0, 0]),
  part('mask', even(9), 12, null, [0, 0, 1, 1], ['chest', 'head'], Kind.Mask, [5, 2], [3, 4]),
  part('stole', even(45), 8, null, [0, 0, 1, 1], ['pelvis', 'chest'], Kind.Stole, [15, 2], [7, 4]),
  part('hair', even(CARDS * CARD_ROWS), 1, 'head', [0, 0, 640, 544], ['head'], Kind.Hair, [0, 0], [0, 0]),
]
export const VERTS = PARTS.reduce((n, p) => { p.at = n; return n + p.rows * p.cols }, 0)
const FRONT = [b('pelvis'), b('chest'), b('hemR'), b('hemL')], REAR = [b('pelvis'), b('chest'), b('backR'), b('backL')], RIGHT = [b('pelvis'), b('chest'), b('hemR'), b('backR')], LEFT = [b('pelvis'), b('chest'), b('hemL'), b('backL')]
/** The four bones of a point. A skirt hangs from different ones in front, behind and at the sides. */
export const bonesAt = (P: Part, c: number): readonly number[] => { if (P.id !== 'torso') return P.bones; const f = angle(c, P.cols), q = Math.abs(f); return q < 0.8 ? FRONT : q > 2.34 ? REAR : f > 0 ? RIGHT : LEFT }
export const partOf = (id: string) => PARTS.find((p) => p.id === id)!

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (v: number, lo: number, hi: number) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t) }
const mix = (p: number, q: number, t: number) => p + (q - p) * t
const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
const bell = (v: number) => Math.exp(-v * v)

/** Head grid coordinates relative to the lip seam, then full speech displacement
 * in metres. The centre ring recedes between the lips; +z is into the face. */
export function mouthMorph(r: number, c: number) {
  const x = c - (partOf('head').cols - 1) / 2, y = r - MOUTH_ROW
  const lip = Math.max(0, 1 - (x / 6) ** 2), jaw = (1 - smooth(Math.abs(x), 2, 17)) * (1 - smooth(r, CHIN_ROW, CHIN_ROW + 8))
  const drop = smooth(y, 0, 5), lower = mix(lip, jaw, drop)
  const dy = y < 0 ? 0.0015 * lip * smooth(y, -4, -1) : y === 0 ? -0.005 * lip : -0.013 * lower
  const dz = y < 0 ? 0 : y === 0 ? 0.005 * lip : mix(0.001, 0.005, drop) * lower
  return [x, y, dy, dz]
}
/** A number between 0 and 1 that belongs to i. */
const rnd = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

/** Read column k at height y from rows sorted downwards in column 0. */
export function at(rows: number[][], y: number, k: number) {
  let lo = 0, hi = rows.length - 1
  if (y >= rows[0][0]) return rows[0][k]
  if (y <= rows[hi][0]) return rows[hi][k]
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m][0] >= y) lo = m; else hi = m }
  return mix(rows[lo][k], rows[hi][k], (rows[lo][0] - y) / (rows[lo][0] - rows[hi][0]))
}

/** Angle of a column: 0 in front, positive towards +x, the seam at the back. `dense` above 0 crowds columns towards the front. */
export const angle = (c: number, cols: number, dense = 0) => { const t = (c / (cols - 1)) * 2 - 1; return Math.PI * (t * (1 - dense) + t * t * t * dense) }
export const HEAD_DENSE = 0.45
/** A value given in front, beside and behind, read at angle f. */
const round3 = (v: number[], f: number) => { const k = Math.cos(f); return k > 0 ? mix(v[1], v[0], k ** 0.9) : mix(v[1], v[2], (-k) ** 0.9) }

/** Heights of the head rings, measured down the middle of the face. */
export function headRows(p: Body) {
  const [, top, brow, eye, nose, mouth, chin, neck] = p.face, out: number[] = [], up = HEAD.up
  const span = (from: number, to: number, n: number) => { for (let i = 0; i < n; i++) out.push(mix(from, to, i / n)) }
  for (let i = 0; i < up; i++) out.push(top - (top - brow) * (1 - Math.cos((i / up) * Math.PI * 0.5)) ** 0.9)
  span(brow, eye, HEAD.lid); span(eye, nose, HEAD.nose); span(nose, mouth, HEAD.lip); span(mouth, chin, HEAD.chin)
  // A thin peak needs rings at its edges, whatever the plain spacing gives.
  if (p.brim) { const [hi, lo] = p.brim, i = out.findIndex((y) => y < hi); for (let k = 0; k < 6; k++) out[i - 1 + k] = [hi + 0.003, hi - 0.002, mix(hi, lo, 0.35), mix(hi, lo, 0.75), lo + 0.001, lo - 0.004][k]; for (let j = i + 5, n = up - j; j < up; j++) out[j] = mix(lo - 0.004, brow, (j - i - 4) / (n + 1)) }
  for (const d of [0, 0.004, 0.009, 0.018]) out.push(chin - d)
  span(chin - 0.028, neck, 4); out.push(neck)
  return out
}

function head(p: Body, put: Put) {
  const P = partOf('head'), [ex, top, brow, eye, nose, mouth, chin, neck] = p.face, ys = headRows(p), T = p.head
  const mid = p.ear ? p.ear[1] - 0.008 : (at(T, eye, 2) * 0.42 + at(T, eye, 5) * 0.58)
  for (let r = 0; r < P.rows; r++) {
    const y0 = ys[r]
    // Rings follow the jaw line: low at the chin, higher towards the ears and the nape.
    const lift = 0.036 * smooth(-y0, -brow - 0.05, -mouth) + 0.012 * smooth(-y0, -chin, -neck)
    const n = y0 > brow ? mix(2.35, 2.05, smooth(y0, brow, top)) : y0 > nose ? 2.45 : y0 > mouth ? mix(2.15, 2.45, (y0 - mouth) / (nose - mouth)) : mix(1.8, 2.15, clamp((y0 - chin) / (mouth - chin), 0, 1))
    // The peak of a cap bends down at the sides; what lies next to it gives way.
    const hang = p.brim ? p.brim[2] * smooth(y0, p.brim[1] - 0.045, p.brim[1]) * (1 - smooth(y0, p.brim[0], p.brim[0] + 0.03)) : 0
    // The outline of loose hair is ragged at the very top: never pointier than a skull.
    const dome = r && top - y0 < 0.022 ? Math.sqrt(0.13 * (top - y0)) : 0, middle = (at(T, top, 2) + at(T, top, 5)) / 2
    const base = dome ? Math.min(at(T, y0, 2), middle - dome) : at(T, y0, 2), true0 = dome ? base : at(T, y0, 3), w = at(T, y0, 4)
    for (let c = 0; c < P.cols; c++) {
      const f = angle(c, P.cols, HEAD_DENSE)
      let y = y0 + lift * smooth(Math.abs(f), 0.35, 1.9)
      const s = Math.sin(f), k = Math.cos(f), a = Math.max(dome * 0.92, at(T, y, 1)), back = Math.max(dome + middle, at(T, y, 5))
      const axis = mix(mid, (at(T, neck, 2) + at(T, neck, 5)) / 2, smooth(y, mouth, chin - 0.03))
      const x = (k > 0 ? mix(Math.max(dome * 0.92, at(T, y, 6)), a, smooth(Math.abs(f), 0.95, 1.45)) : a) * pow(s, 2 / n)
      let z = k > 0 ? axis - (axis - base) * pow(k, 2 / n) : axis - (back - axis) * pow(k, 0.95), ao = 1
      if (k > 0) {
        const ax = Math.abs(x), g = smooth(k, 0.05, 0.35)
        z += (true0 - base) * Math.exp(-((ax / w) ** (w > 0.04 ? 4 : 2.4))) * g
        const dx = (ax - ex) / 0.0175, dy = (y - eye - 0.001) / 0.0105
        // Socket, eyeball, the fold above the lid, the hollow under the cheekbone, corners of the mouth, groove under the lip.
        z += 0.0072 * Math.exp(-dx * dx - dy * dy) * g
        z -= 0.005 * Math.exp(-((((ax - ex) / 0.0128) ** 2 + ((y - eye) / 0.0088) ** 2) ** 1.5)) * g
        z += 0.0016 * bell((ax - ex) / 0.015) * bell((y - eye - 0.0095) / 0.0024) * g
        z -= 0.0022 * bell((ax - ex) / 0.016) * bell((y - brow + 0.001) / 0.006) * g
        z -= 0.0035 * Math.exp(-(((ax - 0.045) / 0.018) ** 2) - ((y - eye + 0.032) / 0.016) ** 2) * g
        z += 0.0024 * Math.exp(-(((ax - 0.027) / 0.007) ** 2) - ((y - mouth) / 0.008) ** 2) * g
        z += 0.0018 * bell(ax / 0.02) * bell((y - mouth + 0.0125) / 0.0045) * g
        // Wings of the nose, set off from the cheek by a crease.
        z -= 0.0026 * bell((ax - 0.0125) / 0.0048) * bell((y - nose - 0.006) / 0.006) * g
        z += 0.002 * bell((ax - 0.0195) / 0.0032) * bell((y - nose - 0.006) / 0.009) * g
        ao -= 0.3 * bell((ax - ex + 0.013) / 0.006) * bell((y - eye) / 0.009) + 0.45 * bell((ax - 0.007) / 0.006) * bell((y - nose + 0.002) / 0.0035) + 0.22 * bell((ax - 0.019) / 0.004) * bell((y - nose - 0.005) / 0.009)
        if (p.brim && !p.brim[4]) ao -= 0.35 * smooth(y, p.brim[1] - 0.045, p.brim[1] - 0.004) * (1 - smooth(y, p.brim[1], p.brim[1] + 0.004)) * smooth(k, 0.1, 0.5)
      }
      // Shade under the jaw and down into the collar.
      const throat = smooth(-y, -chin - 0.004, -chin + 0.02), line = neckline(p, f)
      ao *= (1 - 0.3 * throat * smooth(k, -0.2, 0.6) * smooth(y - line, 0, 0.05)) * mix(1, mix(0.4, 1, smooth(y - line, -0.004, 0.028)), 1 - skinAt(p, f))
      if (hang && k > 0) y -= hang * Math.min(1.1, (x / p.brim![3]) ** 2) * smooth(k, 0, 0.3)
      put(P, r, c, r ? x : 0, y, r ? z : middle, ao)
    }
  }
}

/** Outer edge of an ear and its relief, both seen from the side: u towards the back of the head, v up, -1..1. */
const earEdge = (q: number) => { const s = Math.sin(q), k = Math.cos(q); return (1 + 0.1 * k * s - 0.12 * Math.max(0, -k) ** 2 * Math.abs(s) - 0.1 * Math.max(0, -s) * smooth(k, -0.8, 0.3)) }
function earRelief(u: number, v: number, r: number) {
  const back = smooth(u, -0.95, -0.35), lobe = smooth(-v, 0.5, 0.75)
  // Rolled rim all round except at the lobe, a groove inside it, then the inner ridge that forks towards the top.
  let h = 0.0036 * bell((r - 0.9) / 0.1) * (1 - lobe * 0.8) * mix(0.6, 1, back) - 0.0014 * bell((r - 0.74) / 0.08) * (1 - lobe) * back
  const w = Math.hypot(u + 0.12, v + 0.05)
  h += 0.0034 * bell((w - 0.56) / 0.1) * smooth(u, -0.55, -0.1) * (1 - lobe)
  h -= 0.0062 * bell(Math.hypot((u + 0.22) / 0.36, (v + 0.12) / 0.4)) // the bowl
  h += 0.0042 * bell(Math.hypot((u + 0.74) / 0.16, (v + 0.12) / 0.2)) + 0.0026 * bell(Math.hypot((u + 0.18) / 0.2, (v + 0.6) / 0.14)) // the flaps in front of and below it
  h += 0.0016 * bell((v - 0.18 - u * 0.1) / 0.09) * bell((u + 0.42) / 0.3) // the rim runs on into the bowl
  return h + 0.0012 * lobe
}
function ear(p: Body, side: 1 | -1, put: Put) {
  const P = partOf(side > 0 ? 'earR' : 'earL')
  if (!p.ear) return void grid(P, () => put(P, 0, 0, 0, 0, 0), put)
  const [y0, z0, hh, hd, rim] = p.ear, stand = clamp(rim - at(p.head, y0, 1) - 0.006, 0.009, 0.019), n = P.rows
  for (let r = 0; r < n; r++) for (let c = 0; c < P.cols; c++) {
    const q = (c / (P.cols - 1)) * Math.PI * -2 * side, front = r < n - 3, g = front ? [0, 0.14, 0.27, 0.39, 0.5, 0.6, 0.7, 0.8, 0.9, 1][r] : [0.985, 0.8, 0.55][r - n + 3]
    const e = earEdge(q), u = Math.sin(q) * g * e, v = Math.cos(q) * g * e
    const y = y0 + v * hh, z = z0 + u * hd * (1 + 0.16 * v) + 0.004 * v
    // The shell stands off like a door on its front edge.
    const off = smooth(u, -1.05, 1.1) * stand, h = front ? earRelief(u, v, g) : [-0.0028, -0.0045, -0.012][r - n + 3], base = Math.min(at(p.head, y, 1), at(p.head, y0, 1) + 0.002)
    put(P, r, c, side * (base + off + h - (front ? 0 : 0.4 * (1 - g) * off)), y, z, front ? clamp(1 + h * 70, 0.5, 1) : 0.6)
  }
}

/** Height of the neckline at angle f. */
export const neckline = (p: Body, f: number) => round3(p.collar, f)

/** Share of skin at the neckline at angle f. */
const skinAt = (p: Body, f: number) => { if (!p.nape) return 0; const n = p.nape.length - 1, c = clamp(((f / Math.PI + 1) / 2) * n, 0, n), i = Math.min(n - 1, Math.floor(c)); return mix(+p.nape[i], +p.nape[i + 1], c - i) / 9 }

/** The skin of the neck at angle f and height y, `off` metres further out: what a neckline rests on. */
function neck(p: Body, f: number, y: number, off: number): [number, number] {
  const T = p.head, s = Math.sin(f), k = Math.cos(f), front = at(T, y, 2), back = at(T, y, 5), axis = (front + back) / 2
  return [at(T, y, 1) * pow(s, 1.11) + s * off, axis - ((back - front) / 2) * pow(k, k > 0 ? 1.11 : 0.95) - k * off]
}

/** Waves of a hanging hem, 0 at the hip and full at the bottom. */
const wave = (p: Body, f: number, y: number, hip: number, low: number) => {
  if (!p.folds) return 0
  const [n, deep] = p.folds, k = smooth(-y, -hip, -low)
  return deep * k * (Math.sin(f * n + 1.3 * Math.sin(f * 2 + 0.6)) + 0.35 * Math.sin(f * (n * 2 - 3) + 2))
}
/** Filling between the seams of a quilted jacket. */
const puff = (p: Body, v: number, f: number) => p.quilt ? p.quilt[1] * (0.25 + 0.75 * Math.sqrt(Math.abs(Math.sin(Math.PI * v * p.quilt[0])))) * (1 + 0.12 * Math.sin(f * 9 + v * 60)) : 0

function torso(p: Body, put: Put) {
  const P = partOf('torso'), R = p.torso, n = P.rows, top = p.collar[1], low = R[R.length - 1][0], pit = p.joints.pit[1], hip = p.joints.hipR[1]
  const flat = p.waist ?? [mix(pit, low, 0.55), mix(pit, low, 0.55), mix(pit, low, 0.55)], edge = p.waist ? (p.tuck ? -1 : 1) : 0
  for (let r = 0; r < n; r++) for (let c = 0; c < P.cols; c++) {
    const f = angle(c, P.cols), k = Math.cos(f), line = neckline(p, f), w = round3(flat, f), below = r > T.waist, bare = skinAt(p, f)
    // y0 is the height the outline is read at, y where the point goes: necklines dip, outlines do not.
    let y0: number, y: number, off = 0, g = 1, ao = 1
    if (r < 3) { y0 = top; y = line - [0.024, 0, 0.0015][r] }
    else if (r <= T.pit) { y0 = mix(top, pit, (r - 2) / (T.pit - 2)); y = y0 + (1 - smooth(-y0, -top, -pit)) * (line - top) }
    else if (r <= T.waist) { y0 = y = mix(pit, w, (r - T.pit) / (T.waist - T.pit)) }
    else if (r <= T.low) { y0 = y = mix(w - 0.003, low, clamp((r - T.waist - 2) / (T.low - T.waist - 2), 0, 1)); if (r === T.waist + 1) y0 = y = w - 0.0012 }
    else { y0 = low; y = low + (p.skirt ? [0, 0, 0.045][r - T.low] : -[0, 0.01, 0.02][r - T.low]); g = p.skirt ? [1, 0.965, 0.9][r - T.low] : [1, 0.94, 0.8][r - T.low]; if (r > T.low) ao = 0.35 }
    if (edge > 0) {
      // A jacket keeps its width down to its hem and stands clear of what comes out below.
      if (!below) { y0 = Math.max(y0, w + 0.022); off = mix(0.0015, 0.0065, smooth(-y, -w - 0.16, -w)) } else { y0 = Math.min(y0, w - 0.022); off = r === T.waist + 1 ? 0.001 : 0; ao *= mix(0.3, 1, smooth(-y, -w - 0.002, -w + 0.055)) }
    } else if (edge < 0) {
      // Tucked in: the shirt bulges over the belt.
      if (!below) { off = 0.0075 * bell((y - w - 0.03) / 0.022) - 0.003 * smooth(-y, -w - 0.012, -w); ao *= mix(0.72, 1, smooth(y, w, w + 0.012)) } else off = 0.0025 * smooth(y, w - 0.055, w - 0.045)
    }
    if (p.quilt && !below) off += puff(p, P.vs[r], f) * smooth(r, 2, 6)
    const e = 2 / (p.skirt ? mix(2.5, 2.15, smooth(-y0, -pit, -low)) : mix(2.4, 2.9, smooth(-y0, -pit, -low)))
    // Trousers: over the last hand's breadth the seat sinks into the legs, which carry on where it ends.
    const sink = p.skirt ? 0 : 0.012 * smooth(-y0, -low - 0.09, -low)
    if (p.skirt) off += wave(p, f, y0, hip, low)
    const zy = r <= T.pit ? y : y0
    const x0 = at(R, y0, 1), x1 = at(R, y0, 2), z0 = at(R, zy, 3) + sink, z1 = at(R, zy, 4) - sink
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, x = mx + ((x1 - x0) / 2 - sink * 0.4 + off) * pow(Math.sin(f), e) * g, z = mz - ((z1 - z0) / 2 + off) * pow(k, e) * g
    // Cloth and shoulders run up to the neck and end close against it, with the thickness of a collar.
    const u = r < 3 ? 1 : 1 - smooth(line - y, 0, 0.055), [nx, nz] = neck(p, f, r < 2 ? y : Math.max(y, line - 0.03), mix(r === 0 ? -0.004 : r === 1 ? 0.0045 : 0.0095 + (p.quilt ? 0.012 : 0), r === 0 ? -0.0012 : 0.0006, bare))
    // The rim lies in the shade of the chin; without this it shines like a wire.
    if (r < 3) ao = mix([0.25, 0.5, 0.6][r], 0.7, bare)
    // Arms shade the flanks.
    ao *= 1 - 0.3 * smooth(Math.abs(Math.sin(f)), 0.75, 1) * smooth(-y, -pit - 0.03, -pit + 0.02) * smooth(y, pit - 0.45, pit - 0.1)
    if (!p.skirt) ao *= 1 - 0.35 * smooth(-y, -low - 0.05, -low) * bell(Math.sin(f) / 0.35)
    put(P, r, c, mix(x, nx, u), y, mix(z, nz, u), ao)
  }
}

/** Soft ridges where cloth is pushed together: at a wrist, above a shoe, in the bend of a knee. */
const crease = (f: number, y: number, gap: number, tilt: number) => { const s = Math.sin((y / gap + tilt * Math.sin(f + 0.7) * 0.5) * Math.PI * 2); return s * Math.abs(s) }

function leg(p: Body, side: 0 | 1, put: Put) {
  const P = partOf(side ? 'legL' : 'legR'), R = p.legs[side], top = R[0][0], low = R[R.length - 1][0], knee = p.joints[side ? 'kneeL' : 'kneeR'][1], step = p.shorts ?? knee, hem = p.torso[p.torso.length - 1][0]
  for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
    const f = angle(c, P.cols), below = r > L.step
    let y = r <= L.step ? mix(top, step, r / L.step) : r === L.step + 1 ? step - 0.001 : mix(step - 0.0025, low, Math.min(1, (r - L.step - 2) / (L.end - L.step - 2))), y0 = y, off = 0, g = r ? 1 : 0.6, ao = 1
    if (p.shorts) {
      if (!below) { y0 = Math.max(y, step + 0.02); off = 0.004 * smooth(-y, -step - 0.1, -step) } else { y0 = Math.min(y, step - 0.02); off = r === L.step + 1 ? 0.001 : 0; ao = mix(0.35, 1, smooth(-y, -step - 0.002, -step + 0.05)) }
    }
    const bare = p.bare || p.shorts
    if (r > L.end) {
      if (bare) { g = [0.8, 0.6][r - L.end - 1]; y -= 0.004 } else { off = [-0.0035, -0.006][r - L.end - 1]; y += [0.0005, 0.03][r - L.end - 1]; ao = [0.5, 0.2][r - L.end - 1] }
    } else if (!bare) {
      off += 0.0025 * smooth(-y, -low - 0.05, -low)
      off += 0.0032 * crease(f, y, 0.034, 0.5) * bell((y - low - 0.055) / 0.04) * smooth(y, low + 0.004, low + 0.02) + 0.0026 * crease(f, y, 0.042, -0.7) * bell((y - knee + 0.01) / 0.055) * (1 - 0.5 * Math.cos(f))
    }
    if (p.skirt) ao *= mix(0.4, 1, smooth(-y, -hem - 0.01, -hem + 0.13))
    // Inner sides of the legs see each other.
    ao *= 1 - 0.32 * smooth(-Math.sin(f) * (side ? -1 : 1), 0.2, 1) * smooth(y, knee - 0.1, top - 0.1)
    const x0 = at(R, y0, 1), x1 = at(R, y0, 2), z0 = at(R, y0, 3), z1 = at(R, y0, 4)
    // Nobody sees the legs inside a skirt; thin ones never come through it.
    if (p.skirt) g *= mix(0.42, 1, smooth(-y, -hem - 0.13, -hem + 0.01))
    put(P, r, c, (x0 + x1) / 2 + ((x1 - x0) / 2 + off) * pow(Math.sin(f), 0.94) * g, y, (z0 + z1) / 2 - ((z1 - z0) / 2 + off) * pow(Math.cos(f), 0.94) * g + (p.skirt ? 0.02 * smooth(y, hem, hem + 0.15) : 0), ao)
  }
}

/** How far down the arm, 0..1, a short sleeve ends; the elbow without one. */
export const sleeveAt = (p: Body, side: 0 | 1) => { const R = p.arms[side], n = R.length - 1; if (!p.sleeve) return 0.56; let i = 0; while (i < n - 1 && R[i + 1][1] > p.sleeve) i++; return clamp((i + (R[i][1] - p.sleeve) / (R[i][1] - R[i + 1][1])) / n, 0.2, 0.93) }

function arm(p: Body, side: 0 | 1, put: Put) {
  const P = partOf(side ? 'armL' : 'armR'), R = p.arms[side], n = R.length, step = sleeveAt(p, side)
  for (let r = 0; r < P.rows; r++) {
    // The first rings close the shoulder like a ball.
    const cap = Math.sin(Math.min(1, r / L.cap) * Math.PI * 0.5), out = Math.cos(Math.min(1, r / L.cap) * Math.PI * 0.5) * 0.72, below = r > L.step
    const s = r <= L.step ? step * clamp((r - L.cap) / (L.step - L.cap), 0, 1) : r === L.step + 1 ? step + 0.002 : mix(step + 0.005, 1, Math.min(1, (r - L.step - 2) / (L.end - L.step - 2)))
    let off = 0, ao = 1, g = cap, s0 = s, slide = 0
    if (p.sleeve) { if (!below) { s0 = Math.min(s, step - 0.04); off = 0.0055 * smooth(s, step - 0.25, step) } else { s0 = Math.max(s, step + 0.045); off = r === L.step + 1 ? 0.001 : 0; ao = mix(0.35, 1, smooth(s, step, step + 0.1)) } }
    if (r > L.end) {
      if (p.sleeve) g = [0.8, 0.6][r - L.end - 1]; else { off = [-0.0025, -0.005][r - L.end - 1]; slide = -[0, 0.03][r - L.end - 1]; ao = [0.45, 0.2][r - L.end - 1] }
    } else if (!p.sleeve) off += 0.0022 * smooth(s, 0.9, 1)
    const read = (q: number) => { const t = clamp(q, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(t)), h = t - i; return (k: number) => mix(R[i][k], R[i + 1][k], h) }
    const v = read(s), v0 = read(s0), i = Math.min(n - 2, Math.floor(clamp(s, 0, 1) * (n - 1)))
    let dx = R[i + 1][0] - R[i][0], dy = R[i + 1][1] - R[i][1]
    const l = Math.hypot(dx, dy), w = v0(3); dx /= l; dy /= l
    for (let c = 0; c < P.cols; c++) {
      const f = angle(c, P.cols), loose = p.sleeve && below ? 0 : 1
      let more = off + loose * (0.0028 * crease(f, s * 0.6, 0.032, 0.6) * bell((s - 0.55) / 0.09) + 0.002 * crease(f, s * 0.6, 0.026, -0.5) * bell((s - 0.9) / 0.07) * (p.sleeve ? 0 : 1))
      if (p.quilt && r > L.cap && r <= L.end) more += puff(p, P.vs[r] * 0.6, f) * 0.8 * smooth(s, 0.02, 0.12) * (1 - smooth(s, 0.93, 1))
      const x = Math.sin(f) * (w + more) * g, flank = smooth(-Math.sin(f) * (side ? -1 : 1), 0.3, 1) * smooth(s, 0.05, 0.18) * (1 - smooth(s, 0.5, 0.8))
      put(P, r, c, v(0) - dx * (w * out - slide) - dy * x, v(1) - dy * (w * out - slide) + dx * x, v(2) - Math.cos(f) * (v0(4) + more) * g, ao * (1 - 0.35 * flank))
    }
  }
}

/** Middle of a phone lying in the right palm of the measured body, with the directions along the fingers and out of the palm. */
export function palm(p: Body) {
  const [wx, wy, wz, dx, dy, len] = p.hands[0], nx = dy, ny = -dx, s = len * 0.56, d = 0.031
  return { x: wx + dx * s + nx * d, y: wy + dy * s + ny * d, z: wz - 0.006, dx, dy, nx, ny }
}
/**
 * Where a hand made in its own space (wrist at the origin, fingers -z, back +y, thumb of the right hand -x) sits on the
 * measured body: a 3x4 matrix, row by row. The left hand is the right one in a mirror.
 */
export function handFrame(p: Body, side: 0 | 1) {
  const [wx, wy, wz, dx, dy, len, hb] = p.hands[side], out = side ? -1 : 1, a = hb / 0.0425, s = len / 0.184, nx = -dy * out, ny = dx * out
  return Float64Array.of(0, nx * a, -dx * s, wx, 0, ny * a, -dy * s, wy, a, 0, 0, wz)
}

/** A dark slab, screen away from the palm, across the fingers. */
function phone(p: Body, put: Put) {
  const P = partOf('phone'), m = palm(p)
  for (let r = 0; r < 4; r++) for (let c = 0; c < P.cols; c++) {
    const f = (c / 4) * Math.PI * 2 - Math.PI / 4, e = r === 0 || r === 3 ? 0 : 1, u = Math.sign(Math.sin(f)) * 0.036 * e, v = Math.sign(Math.cos(f)) * 0.074 * e, h = r < 2 ? 0.0042 : -0.0042
    put(P, r, c, m.x + m.dx * u + m.nx * h, m.y + m.dy * u + m.ny * h, m.z - v)
  }
}

function shoe(p: Body, side: 0 | 1, put: Put) {
  const P = partOf(side ? 'shoeL' : 'shoeR'), R = p.shoes[side], n = P.rows, thick = p.sole ?? 0.022, half = (P.cols - 1) / 2
  for (let r = 0; r < n; r++) {
    // Rings crowd at heel and toe, where the outline turns.
    const s = clamp((r - 1) / (n - 3), 0, 1), i = (s - 0.09 * Math.sin(s * Math.PI * 2)) * (R.length - 1), a = Math.min(R.length - 2, Math.floor(i)), q = i - a, e = r === 0 || r === n - 1
    const v = (k: number) => mix(R[a][k], R[a + 1][k], q)
    const z = v(0), x = v(1), w = v(2) * (e ? 0 : 1), low = v(4), top = Math.max(v(3), low + thick + 0.004), sole = Math.min(low + thick, mix(low, top, 0.62)), end = e ? (r ? -0.002 : 0.002) : 0
    for (let c = 0; c < P.cols; c++) {
      // Rounded upper, a welt that stands out a little, an upright edge, a flat sole.
      const j = Math.abs(c - half), m = Math.sign(c - half), cut = half - 5
      let u: number, h: number, ao = 1
      if (j <= cut) { const f = (j / cut) * Math.PI * 0.5; u = w * pow(Math.sin(f), 0.8); h = sole + (top - sole) * pow(Math.cos(f), 0.85) * (e ? 0 : 1); ao = mix(0.8, 1, Math.cos(f)) }
      else { const g = j - cut - 1; u = [w + 0.0025, w + 0.003, w + 0.001, w * 0.55, 0][g]; h = [sole, mix(low, sole, 0.4), low, low, low][g]; if (e) { u = 0; h = [sole, mix(low, sole, 0.4), low, low, low][g] } ao = [1, 0.8, 0.6, 0.4, 0.4][g] }
      put(P, r, c, x + u * m, h, z + end, ao)
    }
  }
}

/** Bun or plait on the head, backpack on the back. */
function extra(p: Body, id: 'knot' | 'pack', put: Put) {
  const P = partOf(id), E = id === 'pack' && p.pack ? p.pack : p.extra
  if (!E || (E.kind === 'pack') !== (id === 'pack')) return void grid(P, () => put(P, 0, 0, 0, 0, 0), put)
  const R = E.rows, n = P.rows, top = R[0][0], low = R[R.length - 1][0], e = E.kind === 'pack' ? 0.45 : 0.95
  for (let r = 0; r < n; r++) {
    const t = r / (n - 1), y = E.kind === 'bun' ? mix(top, low, (1 - Math.cos(t * Math.PI)) / 2) : mix(top, low, t), g = E.kind !== 'bun' && (r === 0 || r === n - 1) ? 0 : 1
    for (let c = 0; c < P.cols; c++) {
      const f = angle(c, P.cols), z0 = at(R, y, 3), z1 = at(R, y, 4)
      put(P, r, c, at(R, y, 1) + at(R, y, 2) * pow(Math.sin(f), e) * g, y, (z0 + z1) / 2 - ((z1 - z0) / 2) * pow(Math.cos(f), e) * g, Math.cos(f) > 0.3 ? 0.6 : 1)
    }
  }
}

/** Reads the head's own surface: place and outward direction at a point of its chart. */
type Skin = (u: number, v: number) => { p: number[]; n: number[] }

/** Pleated face mask: rests on the bridge of the nose, the cheeks and the chin. */
function mask(p: Body, skin: Skin, put: Put) {
  const P = partOf('mask')
  if (!p.mask) return void grid(P, () => put(P, 0, 0, 0, 0, 0), put)
  const [, , , eye, nose, , chin] = p.face, ys = headRows(p), n = P.rows - 1, m = (P.cols - 1) / 2
  const rowAt = (y: number) => { let i = EYE_ROW; while (i < ys.length - 1 && ys[i + 1] > y) i++; return i + (ys[i] - y) / (ys[i] - ys[i + 1]) }
  const mid = Array.from({ length: P.rows }, (_, r) => skin(0.5, rowAt(mix(mix(eye, nose, 0.42), chin - 0.012, r / n)) / (ys.length - 1)))
  for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
    const s = (c - m) / m, a = Math.abs(s), y = mix(mix(eye, nose, 0.42 + 0.42 * a ** 1.4), chin - 0.012 + 0.034 * a ** 1.6, r / n)
    const q = skin(0.5 + s * 0.2, rowAt(y) / (ys.length - 1)), tent = (1 - a ** 2.2) * Math.sin((Math.PI * r) / n) ** 0.7
    // Spans the hollow beside the nose instead of following it.
    const bridge = mid[r].p[2] + 0.55 * Math.abs(q.p[0]) ** 1.5 * 6
    put(P, r, c, q.p[0] + q.n[0] * 0.0035, y, Math.min(q.p[2] + q.n[2] * 0.0035, mix(q.p[2], bridge, 0.75 * tent)) - 0.004 * tent + 0.0007 * Math.sin(r * 2.6), mix(0.75, 1, tent))
  }
}

/** Ways over the body, corners as angle and height: 0 the hip, 1 the arm pits, 2 the neckline beside the neck. */
const WAYS: Record<string, [number, number][]> = {
  pallu: [[0.9, 0.35], [0.35, 0.75], [-0.35, 1.15], [-0.85, 1.6], [-1.5, 1.93], [-2.25, 1.7], [-2.45, 1], [-2.4, 0.3], [-2.35, -0.35]],
  strap: [[1.75, -0.12], [1.2, 0.18], [0.55, 0.62], [0, 1.02], [-0.55, 1.45], [-1.45, 1.9], [-2.3, 1.55], [-3.1, 0.95], [-3.8, 0.5], [-4.4, -0.05]],
  straps: [[2.3, 0.86], [1.62, 0.84], [1.12, 0.98], [0.72, 1.3], [0.74, 1.62], [1.4, 1.93], [2.15, 1.8], [2.5, 1.5]],
}
/** Smooth way through corners. */
function along(w: [number, number][], t: number): [number, number] {
  const x = clamp(t, 0, 1) * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)), h = x - i, p = (k: number) => w[clamp(k, 0, w.length - 1)]
  return [0, 1].map((k) => { const a = p(i - 1)[k], b1 = p(i)[k], c = p(i + 1)[k], d = p(i + 2)[k]; return b1 + 0.5 * h * (c - a + h * (2 * a - 5 * b1 + 4 * c - d + h * (3 * (b1 - c) + d - a))) }) as [number, number]
}

/** Scarf wound round the neck with both ends in front, or a shawl that hangs in a bow on the chest, ends down the back. */
function stole(p: Body, skin: (f: number, y: number) => [number, number], put: Put) {
  const P = partOf('stole'), S = p.stole
  if (!S) return void grid(P, () => put(P, 0, 0, 0, 0, 0), put)
  const n = P.rows - 1, line = p.collar[1], hip = p.joints.hipR[1], pit = p.joints.pit[1], out: number[][] = [], way = WAYS[S.kind], two = S.kind === 'straps', band = two || S.kind === 'strap'
  // The way of its middle line: angle round the body, height, distance from the cloth below.
  for (let r = 0; r <= n; r++) {
    const t = r / n
    if (way) { const [f, h] = along(way, two ? Math.abs(r - n / 2) / (n / 2 - 1) - 1 / (n / 2 - 1) : t), left = two && r < n / 2; out.push([left ? -f : f, h < 1 ? mix(hip, pit, h) : mix(pit, line, h - 1), band ? 0.004 : 0.01]) }
    else if (S.kind === 'shawl') { const s = t * 2 - 1, a = Math.abs(s), over = smooth(a, 0.42, 0.62); out.push([Math.sign(s) * mix(1.55 * smooth(a, 0, 0.5), 2.5, over), a < 0.5 ? mix(p.collar[0] - 0.17, line - 0.03, smooth(a, 0, 0.5)) : mix(line - 0.03, line - S.ends, clamp((a - 0.5) / 0.5, 0, 1) ** 1.15), 0.012]) }
    else {
      // One turn and a half, then down on both sides of the breastbone.
      const loop = clamp((t - 0.24) / 0.52, 0, 1), end = t < 0.24 ? 1 - t / 0.24 : t > 0.76 ? (t - 0.76) / 0.24 : 0
      out.push([end ? (t < 0.5 ? 0.18 + 0.12 * end : -0.16 - 0.2 * end) : 0.18 + (Math.PI * 2 - 0.34) * loop, end ? mix(p.collar[0] + 0.012, p.collar[0] - S.ends * (t < 0.5 ? 1 : 0.8), end) : mix(p.collar[0] + 0.012, line + 0.03, Math.sin(loop * Math.PI) ** 0.8), end ? 0.016 + 0.012 * (1 - end) : 0.026 + 0.012 * loop])
    }
  }
  const pt = out.map(([f, y, off]) => { const [x, z] = skin(f, y), s = Math.sin(f), k = -Math.cos(f); return [x + s * off, y, z + k * off, s, k] })
  for (let r = 0; r <= n; r++) {
    const a = pt[Math.max(0, r - 1)], c1 = pt[Math.min(n, r + 1)], o = pt[r]
    let tx = c1[0] - a[0], ty = c1[1] - a[1], tz = c1[2] - a[2]
    const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l
    const nx = o[3], nz = o[4] // outwards
    let bx = ty * nz, by = tz * nx - tx * nz, bz = -ty * nx
    const bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl
    const t = r / n, tip = Math.min(1, Math.min(t, 1 - t) * 60), pinch = two && Math.abs(r - n / 2) < 1 ? 0 : band ? 1 : S.kind === 'pallu' ? mix(1.25, 0.62, bell((t - 0.48) / 0.22)) : S.kind === 'scarf' ? mix(0.62, 1, smooth(Math.abs(t - 0.5), 0.26, 0.42)) : mix(1, 0.6, bell((Math.abs(t - 0.5) - 0.25) / 0.12))
    for (let c = 0; c < P.cols; c++) {
      const q = (c / (P.cols - 1)) * Math.PI * 2, u = Math.sin(q) * S.width * 0.5 * pinch, h = Math.cos(q) * S.thick * 0.5 * (2 - pinch) * tip + (band ? 0 : (S.kind === 'scarf' ? 0.002 : 0.0045) * Math.sin(u * (S.kind === 'scarf' ? 160 : 90) + t * 5))
      put(P, r, c, o[0] + bx * u + nx * h, o[1] + by * u, o[2] + bz * u + nz * h, Math.cos(q) < -0.2 ? 0.4 : mix(0.75, 1, Math.max(0, Math.cos(q))))
    }
  }
}

/** Where on the chart of the head each card of hair has its root: spread evenly, thinner over the crown where rows crowd. */
export const ROOTS = (() => {
  const out: [number, number][] = []
  for (let i = 1; out.length < CARDS; i++) {
    const u = (i * 0.7548776662) % 1, v = (i * 0.5698402909) % 1, f = Math.abs(angle(u * 64, 65, HEAD_DENSE)), wide = Math.sin(Math.min(1, v / 0.3) * Math.PI * 0.5) * (1 - HEAD_DENSE + 3 * HEAD_DENSE * (u * 2 - 1) ** 2)
    // Never on the face or far down the neck.
    if (v > 0.86 || (v > 0.34 && f < 1.15) || rnd(i, 7) > wide) continue
    out.push([u, Math.max(0.015, v)])
  }
  return out
})()

/** Locks of hair on top of the pictured ones, for a ragged outline and depth. Points: four rows of two per lock. */
function hair(p: Body, skin: Skin, put: Put) {
  const P = partOf('hair'), H = p.hair, [, top, brow, eye, , , chin] = p.face, none = () => { for (let r = 0; r < P.rows; r++) for (let c = 0; c < 2; c++) put(P, r, c, 0, 1, 0) }
  if (!H || H.style === 'none') return none()
  const R = p.head, whorl = [0.012, top + 0.004, mix(at(R, top - 0.03, 2), at(R, top - 0.03, 5), 0.66)], knot = p.extra && p.extra.kind !== 'pack' ? p.extra.rows[p.extra.kind === 'bun' ? p.extra.rows.length >> 1 : 0] : null
  const rows = H.map.length, cols = H.map[0].length
  /** length, lift of the tip, width, curl */
  const [long, lift, wide, wild] = ({ short: [0.032, 0.0035, 0.016, 0.35], back: [0.04, 0.0022, 0.016, 0.12], part: [0.044, 0.0032, 0.017, 0.18], bob: [0.07, 0.003, 0.018, 0.06], afro: [0.009, 0.0055, 0.013, 1.6], curls: [0.02, 0.006, 0.017, 1.5], crop: [0.006, 0.0014, 0.012, 0.3], none: [0, 0, 0, 0] } as Record<Style, number[]>)[H.style]
  for (let i = 0; i < CARDS; i++) {
    const [u, v] = ROOTS[i], at0 = (a: number, e: number) => +(H.map[clamp(Math.floor(v * rows) + a, 0, rows - 1)][(Math.floor(u * cols) + e + cols) % cols]) / 9, has = Math.min(at0(0, 0), at0(1, 0), at0(0, u < 0.5 ? 1 : -1))
    const hide = has < 0.8 || (v > 0.7 && H.style !== 'bob')
    const { p: o, n } = skin(u, v), down = smooth(-o[1], -brow - 0.02, -eye + 0.02)
    let gx: number, gy: number, gz: number
    if (H.style === 'back' || (H.style === 'crop' && knot)) { const k = knot ? [knot[1], knot[0], knot[3]] : [0, chin + 0.02, at(R, chin + 0.03, 5)]; gx = (k[0] - o[0]) * 0.8; gy = (k[1] - o[1]) * (o[2] < whorl[2] ? 0.35 : 1); gz = k[2] - o[2] }
    else if (H.style === 'part') { gx = o[0] + 0.028; gy = -0.02 - 0.12 * down; gz = 0.03 + 0.03 * down }
    else if (H.style === 'bob') { gx = o[0] * 0.4 * (1 - down); gy = -0.09; gz = 0.012 * (1 - down) }
    else { gx = o[0] - whorl[0]; gy = o[1] - whorl[1]; gz = (o[2] - whorl[2]) * (o[2] < whorl[2] ? 1.25 : 0.6) + 0.02 * down; gy -= 0.05 * down }
    gx += (rnd(i, 11) - 0.5) * wild * 0.06; gy += (rnd(i, 12) - 0.5) * wild * 0.06; gz += (rnd(i, 13) - 0.5) * wild * 0.06
    // Along the head, not into it.
    const d = gx * n[0] + gy * n[1] + gz * n[2]; gx -= n[0] * d; gy -= n[1] * d; gz -= n[2] * d
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l
    const sx = gy * n[2] - gz * n[1], sy = gz * n[0] - gx * n[2], sz = gx * n[1] - gy * n[0]
    const len = long * (0.65 + 0.7 * rnd(i, 1)), up = lift * (0.45 + 1.1 * rnd(i, 2)) + (rnd(i, 4) > 0.93 ? lift * 1.2 : 0), half = (wide / 2) * (0.7 + 0.6 * rnd(i, 5)), R0 = 0.095 // how the head curves away under a lock
    for (let r = 0; r < CARD_ROWS; r++) for (let c = 0; c < 2; c++) {
      const t = r / (CARD_ROWS - 1), s = t * len - 0.004, h = mix(-0.003, up, t ** 0.8) - (s * s) / (2 * R0) * (H.style === 'afro' || H.style === 'curls' ? 0.3 : 0.9), w = half * (c ? 1 : -1) * mix(1, 0.75, t) * (hide ? 0 : 1)
      // Curls turn about their own way.
      const turn = wild > 1 ? t * 2.2 * (rnd(i, 6) - 0.5) : 0, cw = Math.cos(turn) * w, nw = Math.sin(turn) * w
      if (hide) put(P, i * CARD_ROWS + r, c, o[0], o[1], o[2]); else put(P, i * CARD_ROWS + r, c, o[0] + gx * s + n[0] * (h + nw) + sx * cw, o[1] + gy * s + n[1] * (h + nw) + sy * cw, o[2] + gz * s + n[2] * (h + nw) + sz * cw, mix(0.85, 1, t), [n[0] * 0.9 + gx * 0.25 * t, n[1] * 0.9 + gy * 0.25 * t, n[2] * 0.9 + gz * 0.25 * t])
    }
  }
}

/** ao: how open the point is to the sky, 0..1; normal: given by the part itself */
type Put = (P: Part, r: number, c: number, x: number, y: number, z: number, ao?: number, normal?: number[]) => void
function grid(P: Part, zero: () => void, put: Put) { zero(); for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) put(P, r, c, 0, 1, 0) }

export interface Shape { position: Float32Array; normal: Float32Array; weight: Float32Array; open: Float32Array }

export function shape(p: Body): Shape {
  const position = new Float32Array(VERTS * 3), normal = new Float32Array(VERTS * 3), weight = new Float32Array(VERTS * 4), open = new Float32Array(VERTS).fill(1)
  const put: Put = (P, r, c, x, y, z, ao = 1, n) => { const i = P.at + r * P.cols + c, o = i * 3; position[o] = x; position[o + 1] = y; position[o + 2] = z; open[i] = ao; if (n) { normal[o] = n[0]; normal[o + 1] = n[1]; normal[o + 2] = n[2]; unit(normal, o) } }
  head(p, put); torso(p, put); extra(p, 'knot', put); extra(p, 'pack', put); phone(p, put); ear(p, 1, put); ear(p, -1, put)
  for (const s of [0, 1] as const) { leg(p, s, put); arm(p, s, put); shoe(p, s, put) }
  const H = partOf('head'), B = partOf('torso')
  normals(H, position, normal)
  const skin: Skin = (u, v) => {
    const r = clamp(v, 0, 1) * (H.rows - 1), c = clamp(u, 0, 1) * (H.cols - 1), r0 = Math.min(H.rows - 2, Math.floor(r)), c0 = Math.min(H.cols - 2, Math.floor(c)), fr = r - r0, fc = c - c0, q = H.at + r0 * H.cols + c0
    const get = (a: Float32Array) => [0, 1, 2].map((k) => mix(mix(a[q * 3 + k], a[(q + 1) * 3 + k], fc), mix(a[(q + H.cols) * 3 + k], a[(q + H.cols + 1) * 3 + k], fc), fr))
    return { p: get(position), n: get(normal) }
  }
  mask(p, skin, put)
  hair(p, skin, put)
  stole(p, (f, y) => {
    // Outline of torso or neck at an angle and height, from the grid itself.
    const c = clamp(((Math.atan2(Math.sin(f), Math.cos(f)) / Math.PI + 1) / 2) * (B.cols - 1), 0, B.cols - 1), c0 = Math.min(B.cols - 2, Math.floor(c)), g = c - c0, line = neckline(p, f)
    if (y > line - 0.004) return neck(p, f, y, 0.008)
    const Y = (r: number) => { const q = B.at + r * B.cols + c0; return mix(position[q * 3 + 1], position[q * 3 + 4], g) }
    let r = 2; while (r < T.low && Y(r + 1) > y) r++
    const h = clamp((Y(r) - y) / Math.max(1e-5, Y(r) - Y(r + 1)), 0, 1), v = (k: number) => { const q = (B.at + r * B.cols + c0) * 3 + k; return mix(mix(position[q], position[q + 3], g), mix(position[q + B.cols * 3], position[q + B.cols * 3 + 3], g), h) }
    return [v(0), v(2)]
  }, put)
  for (const P of PARTS) if (P.id !== 'head' && P.kind !== Kind.Hair) normals(P, position, normal)
  soften(H, normal, 6, (i) => Math.max(Math.exp(-((position[i] / 0.026) ** 2)), 0.6 * bell((Math.abs(position[i]) - p.face[0]) / 0.018) * bell((position[i + 1] - p.face[3]) / 0.016)) * smooth(-normal[i + 2], 0.1, 0.5))
  for (const id of ['torso', 'legR', 'legL', 'armR', 'armL']) soften(partOf(id), normal, p.quilt && !id.startsWith('leg') ? 0 : 1)
  // Skin runs on from the head without a seam.
  for (let c = 0; c < B.cols; c++) {
    const f = angle(c, B.cols), k = skinAt(p, f)
    if (!k) continue
    let u = 0, best = 1; for (let q = 0; q <= 40; q++) { const g = angle(q * 1.6, 65, HEAD_DENSE), d = Math.abs(g - f); if (d < best) { best = d; u = q / 40 } }
    const { n } = skin(u, 0.94)
    for (let r = 0; r < 7; r++) {
      const i = (B.at + r * B.cols + c) * 3, h = k * (1 - smooth(r, 2, 7))
      for (let j = 0; j < 3; j++) normal[i + j] = mix(normal[i + j], n[j], h)
      unit(normal, i)
    }
  }
  for (const id of ['armR', 'armL']) settle(partOf(id), position, normal, p.joints.pit[1])
  weights(p, position, weight)
  return { position, normal, weight, open }
}

/** Smooth normals from the grid itself, joined across the seam. */
function normals(P: Part, pos: Float32Array, out: Float32Array) {
  const open = P.id === 'mask', w = P.cols - 1
  const id = (r: number, c: number) => (P.at + clamp(r, 0, P.rows - 1) * P.cols + (open ? clamp(c, 0, w) : (c + w) % w)) * 3
  for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
    let nx = 0, ny = 0, nz = 0
    // At a closed end all points coincide sideways: borrow the next ring.
    for (let e = 0; e < 2; e++) {
      const q = !e ? r : r === 0 ? 1 : r === P.rows - 1 ? r - 1 : r
      const a = id(q, c - 1), b2 = id(q, c + 1), u = id(r - 1, c), d = id(r + 1, c)
      const ax = pos[b2] - pos[a], ay = pos[b2 + 1] - pos[a + 1], az = pos[b2 + 2] - pos[a + 2]
      const bx = pos[d] - pos[u], by = pos[d + 1] - pos[u + 1], bz = pos[d + 2] - pos[u + 2]
      nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx
      if (nx * nx + ny * ny + nz * nz > 1e-14) break
    }
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, i = (P.at + r * P.cols + c) * 3
    out[i] = nx / l; out[i + 1] = ny / l; out[i + 2] = nz / l
  }
}

/**
 * Measured outlines wobble by a millimetre or two, which low sun turns into streaks. The picture holds the detail;
 * the light only needs the large forms. keep: share of the original direction, for the nose, lips and eyes.
 */
function soften(P: Part, n: Float32Array, passes: number, keep?: (i: number) => number) {
  const from = P.at * 3, sharp = n.slice(from, from + P.rows * P.cols * 3), w = P.cols - 1
  for (let k = 0; k < passes; k++) {
    const was = n.slice(from, from + P.rows * P.cols * 3), id = (r: number, c: number) => (clamp(r, 0, P.rows - 1) * P.cols + ((c + w) % w)) * 3
    for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
      const o = from + (r * P.cols + c) * 3, a = id(r, c), b1 = id(r - 1, c), b2 = id(r + 1, c), b3 = id(r, c - 1), b4 = id(r, c + 1)
      for (let j = 0; j < 3; j++) n[o + j] = was[a + j] * 2 + was[b1 + j] + was[b2 + j] + was[b3 + j] + was[b4 + j]
      unit(n, o)
    }
  }
  if (keep) for (let i = 0; i < sharp.length; i += 3) { const g = keep(from + i); for (let j = 0; j < 3; j++) n[from + i + j] = mix(n[from + i + j], sharp[i + j], g); unit(n, from + i) }
}
const unit = (n: Float32Array, i: number) => { const l = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l }

/** Where a sleeve comes out of the body both catch the light alike, so that no edge shows on the shoulder. */
function settle(P: Part, pos: Float32Array, n: Float32Array, pit: number) {
  const B = partOf('torso')
  for (let i = P.at; i < P.at + (L.step + 1) * P.cols; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]
    if (y < pit) continue
    let best = 0.0031, k = -1 // nothing happens beyond 55 mm
    for (let j = B.at + 2 * B.cols; j < B.at + (T.pit + 3) * B.cols; j++) {
      const h = pos[j * 3 + 1] - y, w = pos[j * 3] - x, e = w * w + h * h
      if (e >= best) continue
      const v = pos[j * 3 + 2] - z, d = e + v * v; if (d < best) { best = d; k = j }
    }
    if (k < 0) continue
    const g = (1 - smooth(Math.sqrt(best), 0.014, 0.055)) * smooth(y, pit, pit + 0.05)
    for (let j = 0; j < 3; j++) n[i * 3 + j] = mix(n[i * 3 + j], n[k * 3 + j], g)
    unit(n, i * 3)
  }
}

/** How much each of a part's four bones moves a point. */
function weights(p: Body, pos: Float32Array, out: Float32Array) {
  const J = p.joints
  for (const P of PARTS) for (let i = P.at; i < P.at + P.rows * P.cols; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], w = [1, 0, 0, 0], right = P.id.endsWith('R')
    if (P.id === 'head' || P.id === 'mask') { w[1] = smooth(y, J.neck[1] - 0.02, J.head[1] + 0.015); w[0] = 1 - w[1] }
    else if (P.id === 'torso' || P.id === 'stole') {
      const up = smooth(y, J.spine[1] - 0.09, J.spine[1] + 0.12), hang = smooth(-y, -J.hipR[1] - 0.02, -J.hipR[1] + (p.skirt ? 0.16 : 0.1)) * (p.skirt ? 1 : 0.85)
      let hang2 = hang
      w[1] = up; w[0] = 1 - up - hang
      if (P.id === 'stole') { w[0] += hang; hang2 = 0 }
      const f = angle((i - P.at) % P.cols, P.cols), q = Math.abs(f), s = q < 0.8 || q > 2.34 ? smooth(x, -0.07, 0.07) : 1 - smooth(q, 0.85, 2.3)
      w[2] = hang2 * s; w[3] = hang2 * (1 - s)
    } else if (P.id.startsWith('leg')) {
      const hip = J[right ? 'hipR' : 'hipL'], knee = J[right ? 'kneeR' : 'kneeL'], ank = J[right ? 'ankleR' : 'ankleL']
      const k = smooth(-y, -knee[1] - 0.06, -knee[1] + 0.06), a = smooth(-y, -ank[1] - 0.03, -ank[1] + 0.03) * (p.bare ? 0.6 : 0.35), h = smooth(y, hip[1] + 0.02, hip[1] + 0.1) * 0.5
      w[0] = h; w[2] = k * (1 - a); w[3] = k * a; w[1] = 1 - w[0] - w[2] - w[3]
    } else if (P.id.startsWith('arm')) {
      const s = J[right ? 'shoulderR' : 'shoulderL'], e = J[right ? 'elbowR' : 'elbowL'], h = J[right ? 'wristR' : 'wristL']
      const t = ((x - s[0]) * (h[0] - s[0]) + (y - s[1]) * (h[1] - s[1])) / Math.hypot(h[0] - s[0], h[1] - s[1])
      const el = Math.hypot(e[0] - s[0], e[1] - s[1]), wl = Math.hypot(h[0] - s[0], h[1] - s[1])
      const k = smooth(t, el - 0.045, el + 0.045), a = smooth(t, wl - 0.025, wl + 0.02) * (p.sleeve ? 0.8 : 0.45)
      w[0] = smooth(-t, -0.02, 0.05) * 0.6; w[2] = k * (1 - a); w[3] = k * a; w[1] = 1 - w[0] - w[2] - w[3]
    } else if (P.id.startsWith('shoe')) {
      const a = J[right ? 'ankleR' : 'ankleL'], ball = J[right ? 'ballR' : 'ballL']
      w[2] = smooth(-z, -ball[2] - 0.02, -ball[2] + 0.035); w[0] = smooth(y, a[1] - 0.01, a[1] + 0.04) * 0.5 * (1 - w[2]); w[1] = 1 - w[0] - w[2]
    } else if (P.id === 'knot' && p.extra) {
      w[1] = p.extra.kind === 'bun' ? 1 : smooth(y, p.extra.rows[0][0] - 0.14, p.extra.rows[0][0] - 0.03); w[0] = 1 - w[1]
    }
    for (let k = 0; k < 4; k++) out[i * 4 + k] = w[k]
  }
}

/** Place of a grid point in the chart, 0..1 each way, before the gutter. */
export function chartUv(P: Part, r: number, c: number): [number, number] {
  let u = c / (P.cols - 1), v = P.vs[r]
  if (P.id.startsWith('ear')) {
    // Both ears show the same picture, the front of the ear at its left.
    const q = u * Math.PI * (P.id.endsWith('R') ? -2 : 2), g = [0, 0.14, 0.27, 0.39, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1, 0.97, 0.95][r], e = earEdge(q)
    return [0.5 + 0.46 * Math.sin(q) * g * e, 0.5 - 0.46 * Math.cos(q) * g * e]
  }
  if (P.id === 'hair') { const k = Math.floor(r / CARD_ROWS); return ROOTS[k] }
  if (P.flip) u = 1 - u
  return P.lying ? [v, u] : [u, v]
}
/** Texture coordinates of every grid point, the same for everybody. Row 0 of a picture is the top. */
export function uvs() {
  const uv = new Float32Array(VERTS * 2)
  for (const P of PARTS) for (let r = 0; r < P.rows; r++) for (let c = 0; c < P.cols; c++) {
    const i = (P.at + r * P.cols + c) * 2, [x, y, w, h] = P.chart, m = P.pic ? GUTTER : 0, [W, H] = P.pic ? PICS[P.pic] : [1, 1], [u, v] = chartUv(P, r, c)
    uv[i] = (x + m + u * (w - 2 * m)) / W; uv[i + 1] = (y + m + v * (h - 2 * m)) / H
  }
  return uv
}

export type Level = 'near' | 'mid' | 'far'
/** Triangles of one version. The coarser ones reuse a selection of the same points. */
export function triangles(level: Level) {
  const out: number[] = []
  for (const P of PARTS) {
    if (P.kind === Kind.Hair) { if (level === 'near') for (let k = 0; k < CARDS; k++) for (let r = 0; r < CARD_ROWS - 1; r++) { const a = P.at + (k * CARD_ROWS + r) * 2; out.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } continue }
    const [n, step] = level === 'near' ? [P.rows, 1] : P[level]
    if (!n) continue
    const rows = typeof n === 'number' ? Array.from({ length: n }, (_, i) => Math.round((i * (P.rows - 1)) / (n - 1))) : n
    for (let k = 0; k < rows.length - 1; k++) for (let c = 0; c < P.cols - 1; c += step) {
      const a = P.at + rows[k] * P.cols + c, d = P.at + rows[k + 1] * P.cols + c
      out.push(a, a + step, d, a + step, d + step, d)
    }
  }
  return out
}
