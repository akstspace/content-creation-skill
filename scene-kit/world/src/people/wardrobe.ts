import data from '../textures/people.json'
import type { Paint } from './pictures'
import type { Body, Stole } from './shape'

/** A measured body with the colours read off its pictures, all linear. */
export interface Dyed extends Body {
  /** average colour of the cloth above and below the waist */ dye: number[][]
  /** skin of the face */ tone: number[]
  /** hair, scarf or hat */ lock: number[]
  /** eye on the picture of the head: offset from the middle, height, metres per unit both ways */ eye: number[]
}
const BODIES = data as unknown as Record<string, Dyed>

export interface HeadSpec { pic: string; sex: 'm' | 'f'; /** worn on this head already, so no other hat */ hat?: boolean; /** goes only with what asks for it by name */ only?: boolean; /** grey hair */ grey?: boolean; paint?: Paint; /** takes the skull of this one, for a head that is always covered */ skull?: string }
export interface ClothSpec { pic: string; sex: 'm' | 'f'; skin: number[]; paint?: Paint; /** changes to the measured body */ cut?: (b: Dyed) => void }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const smooth = (v: number, lo: number, hi: number) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Column k of rows sorted downwards. */
function read(rows: number[][], y: number, k: number) { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] > y) i++; const a = rows[i], b = rows[i + 1]; return mix(a[k], b[k], clamp((a[0] - y) / Math.max(1e-6, a[0] - b[0]), 0, 1)) }

/** Linear brightness of cloth without a colour of its own. */
export const PLAIN = 0.4
const lum = (c: number[]) => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]
/** Clothes made out of the pictured ones: other lengths, other colours, or painted anew. */
const made = (pic: string, paint: Paint & { grey?: [boolean, boolean] }, cut?: (b: Dyed) => void): ClothSpec => {
  const b = BODIES[pic], { grey, ...more } = paint, set: Paint = { ...more, mono: grey && [grey[0] ? lum(b.dye[0]) : 0, grey[1] ? lum(b.dye[1]) : 0] }
  const plain = [grey?.[0] || !!set.flat?.[0], grey?.[1] || !!set.flat?.[1]]
  return { pic, sex: pic[0] === 'm' ? 'm' : 'f', skin: b.tone, paint: set, cut: (o) => { cut?.(o); o.dye = o.dye.map((d, k) => (plain[k] ? [PLAIN, PLAIN, PLAIN] : d)) } }
}
/** Let a hem hang down to `low`, or make trousers into a skirt; wide: how much wider it ends. */
const hang = (b: Dyed, low: number, wide = 1, folds?: number[]) => {
  const hip = b.joints.hipR[1], R = b.torso, was = R[R.length - 1][0], end = Math.min(hip - 0.04, was)
  if (!b.skirt) { b.torso = R.filter((r) => r[0] > hip - 0.02); const l = b.torso[b.torso.length - 1], x = (l[1] + l[2]) / 2, z = (l[3] + l[4]) / 2; for (let i = 1; i <= 12; i++) { const t = i / 12, k = mix(1, wide, t); b.torso.push([mix(l[0], low, t), x + (l[1] - x) * k, x + (l[2] - x) * k, z + (l[3] - z) * k, z + (l[4] - z) * k]) } }
  else for (const r of R) if (r[0] < hip) { const t = (hip - r[0]) / (hip - end), k = mix(1, wide, t), x = (r[1] + r[2]) / 2, z = (r[3] + r[4]) / 2; r[0] = mix(hip, low, t); r[1] = x + (r[1] - x) * k; r[2] = x + (r[2] - x) * k; r[3] = z + (r[3] - z) * k; r[4] = z + (r[4] - z) * k }
  b.skirt = true; b.folds = folds
}
/** The legs of somebody else, stretched to this body. */
const legsOf = (b: Dyed, from: string) => {
  const o = structuredClone(BODIES[from]), g = b.legs[0][0][0] / o.legs[0][0][0]
  b.legs = o.legs.map((l, i) => { const mine = b.legs[i][b.legs[i].length - 1], last = l[l.length - 1], dx = (mine[1] + mine[2] - last[1] - last[2]) / 2, dz = (mine[3] + mine[4] - last[3] - last[4]) / 2; return l.map((r) => [r[0] * g, r[1] + dx, r[2] + dx, r[3] + dz, r[4] + dz]) })
  b.bare = o.bare; delete b.shorts
}
const upright = (b: Dyed, up: number) => { b.collar = b.collar.map((y) => y + up); b.nape = undefined }

const plainHeads = Object.fromEntries(Object.keys(BODIES).map((n) => [n, { pic: n, sex: n[0] === 'm' ? 'm' : 'f', hat: ['man-coat', 'man-tourist', 'man-worker', 'woman-denim', 'woman-hijab'].includes(n) }])) as Record<string, HeadSpec>
const plainClothes = Object.fromEntries(Object.keys(BODIES).map((n) => [n, { pic: n, sex: n[0] === 'm' ? 'm' : 'f', skin: BODIES[n].tone }])) as Record<string, ClothSpec>
export const HEADS: Record<string, HeadSpec> = { ...plainHeads, 'man-worker': { ...plainHeads['man-worker'], only: true }, 'man-coat': { ...plainHeads['man-coat'], grey: true }, 'woman-elder': { ...plainHeads['woman-elder'], grey: true }, monk: { pic: 'man-suit', sex: 'm', only: true, paint: { shave: 1 } }, beard: { pic: 'man-worker', sex: 'm', only: true, skull: 'man-polo' }, shorn: { pic: 'man-shirt', sex: 'm', paint: { shave: 0.85 } } }
export const CLOTHES: Record<string, ClothSpec> = {
  ...plainClothes,
  puffer: made('man-hoodie', { flat: [1, 0], make: [1, 0, 0, 0], quilt: 14 }, (b) => { b.quilt = [14, 0.017]; upright(b, 0.03) }),
  'puffer-f': made('woman-denim', { flat: [1, 0], make: [1, 0, 0, 0], quilt: 15 }, (b) => { b.quilt = [15, 0.014]; upright(b, 0.03) }),
  rain: made('man-hoodie', { flat: [1, 0], make: [1, 0, 0, 0] }, (b) => upright(b, 0.022)),
  'rain-f': made('woman-denim', { flat: [1, 0], make: [1, 0, 0, 0] }, (b) => upright(b, 0.022)),
  kandura: made('man-kurta', { grey: [true, true] }, (b) => hang(b, 0.075, 1.16, [6, 0.007])),
  kurta: made('man-kurta', { grey: [true, true] }),
  robe: made('man-kurta', { flat: [2, 0], make: [0, 0, 1, 1] }, (b) => { hang(b, 0.2, 1.05, [5, 0.01]); for (const a of b.arms) a.forEach((r, i) => { const k = 1 + 0.35 * smooth(i / (a.length - 1), 0.2, 1); r[3] *= k; r[4] *= k }) }),
  dhoti: made('man-casual', { flat: [0, 1], make: [0, 0, 0, 1] }, (b) => hang(b, 0.17, 1.02, [7, 0.009])),
  coat: made('man-coat', { grey: [true, false] }),
  'coat-f': made('woman-trench', { grey: [true, false], mendSleeve: true }),
  'dress-f': made('woman-dress', { grey: [true, false] }),
  abaya: made('woman-hijab', { flat: [2, 0], make: [0, 0, 0, 1] }, (b) => hang(b, 0.07, 1.2, [6, 0.012])),
  modest: made('woman-hijab', { grey: [true, false] }),
  sari: made('woman-sari', { grey: [true, true], keep: BODIES['woman-sari'].dye[0] }),
  kurti: made('woman-kurti', { grey: [true, true], keep: BODIES['woman-kurti'].dye[0] }),
  school: made('woman-blazer', { flat: [0, 1], make: [0, 26, 0, 0] }, (b) => { hang(b, 0.5, 1.3); legsOf(b, 'woman-dress') }),
}

/** Who somebody is: a head, clothes, and how the two differ from the people in the pictures. */
export interface Who {
  head: string; wear: string
  /** how broad against the measured clothes */ girth?: number
  stole?: Stole; mask?: boolean
  /** 0: the face of the picture; any other number: a relative with other proportions */ face?: number
}

/** Clothes of one, head of another: the head is set on the neck of the body it gets, and its own neck passes into that one. */
export function compose({ head, wear, girth = 1, stole, mask, face = 0 }: Who): Dyed {
  const spec = HEADS[head], H = kin(BODIES[spec.pic], face, spec.skull), cloth = CLOTHES[wear], O = structuredClone(BODIES[cloth.pic])
  cloth.cut?.(O)
  if (O.extra?.kind === 'pack') { O.pack = O.extra as Dyed['pack']; delete O.extra }
  if (girth !== 1) stretch(O, girth)
  O.mask = mask; O.stole = stole
  if (H !== BODIES[cloth.pic] || spec.paint?.shave) {
    const chin = O.face[6], dy = chin - H.face[6], dz = O.joints.head[2] - H.joints.head[2], neck = O.head, low = O.face[7]
    const own = H.head.map((r) => [r[0] + dy, r[1], r[2] + dz, r[3] + dz, r[4], r[5] + dz, r[6]])
    const rows = own.filter((r) => r[0] > chin - 0.004)
    // From under the chin down to the collar the neck of the new body takes over.
    for (let i = 0; i <= 24; i++) {
      const y = mix(chin - 0.005, low, i / 24), k = smooth(-y, -chin + 0.006, -chin + 0.05), r = [y]
      for (let c = 1; c < 7; c++) r.push(mix(read(own, y, c), read(neck, y, c), k))
      rows.push(r)
    }
    O.head = rows
    O.face = [H.face[0], ...H.face.slice(1, 7).map((y) => y + dy), low]
    O.ear = H.ear && [H.ear[0] + dy, H.ear[1] + dz, ...H.ear.slice(2)]
    O.brim = H.brim && [H.brim[0] + dy, H.brim[1] + dy, ...H.brim.slice(2)]
    delete O.extra
    if (H.extra && H.extra.kind !== 'pack') O.extra = { kind: H.extra.kind, rows: H.extra.rows.map(([y, x, w, a, b]) => [y + dy, x, w, a + dz, b + dz]) }
    O.joints.head = [0, O.face[5] - 0.005, O.joints.head[2]]
    O.hair = H.hair; O.tone = H.tone; O.lock = H.lock; O.eye = H.eye; O.tall = O.face[1]
  }
  if (spec.paint?.shave) shave(O)
  if (spec.paint?.shave || spec.skull) O.bareScalp = true
  O.portrait = spec.pic
  return O
}

/** The same head with other proportions: jaw, cheeks, nose, chin and skull differ by a few hundredths. */
function kin(b: Dyed, seed: number, skull?: string): Dyed {
  if (!seed && !skull) return b
  const o = structuredClone(b), [ex, , brow, eye, nose, mouth, chin, neck] = b.face
  if (skull) {
    // From the brow up the bare skull of somebody else, under the cloth that always covers it.
    // Match the depth as well as the centre at the join. The source hat
    // previously left a 10 mm step running across the exposed forehead.
    const s = BODIES[skull], up = brow - .004, dy = up - s.face[2]
    const df = read(b.head, up, 2) - read(s.head, s.face[2], 2), db = read(b.head, up, 5) - read(s.head, s.face[2], 5)
    const vault = s.head.filter(r => r[0] + dy > up).map(r => {
      const k = smooth(r[0], s.face[2], s.face[2] + .045), dz = mix(df, (df + db) / 2, k)
      return [r[0] + dy, mix(read(b.head, up, 1), r[1], k), r[2] + dz, r[3] + dz, r[4], r[5] + mix(db, dz, k), mix(read(b.head, up, 6), r[6], k)]
    })
    o.head = [...vault, ...o.head.filter(r => r[0] <= up)]
    o.face[1] = s.face[1] + dy; o.tall = o.face[1]; delete o.brim
  }
  if (!seed) return o
  const rnd = (k: number) => { const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return (s - Math.floor(s)) * 2 - 1 }
  const jaw = 0.055 * rnd(1), cheek = 0.045 * rnd(2), skullK = 0.035 * rnd(3), tip = 0.14 * rnd(4), T = o.face[1]
  // Heights of the landmarks move, everything between them follows.
  const was = [T + 1, T, brow, eye, nose, mouth, chin, neck, neck - 1], now = [...was]
  now[4] += (eye - nose) * 0.09 * rnd(5); now[5] += (nose - mouth) * 0.14 * rnd(6) + (now[4] - nose) * 0.8; now[6] += (mouth - chin) * 0.12 * rnd(7) + (now[5] - mouth); now[1] += (T - brow) * 0.07 * rnd(8); now[0] += now[1] - T
  const move = (y: number) => { let i = 0; while (i < was.length - 2 && was[i + 1] > y) i++; return mix(now[i], now[i + 1], clamp((was[i] - y) / (was[i] - was[i + 1]), 0, 1)) }
  for (const r of o.head) {
    const y = r[0], k = 1 + jaw * Math.exp(-(((y - (mouth + chin) / 2) / 0.035) ** 2)) + cheek * Math.exp(-(((y - nose) / 0.03) ** 2)) + skullK * smooth(y, eye, brow + 0.03), out = r[3] - r[2]
    r[0] = move(y); r[1] *= y < chin - 0.02 ? 1 : k; r[6] *= y < chin - 0.02 ? 1 : k
    // The nose stands out more or less, the chin with it a little.
    r[3] = r[2] + out * (1 + tip * Math.exp(-(((y - nose - 0.008) / 0.022) ** 2)))
  }
  o.face = [ex * (1 + 0.025 * rnd(9)), ...now.slice(1, 8)]
  if (o.ear) { o.ear = [move(o.ear[0]), o.ear[1], o.ear[2] * (1 + 0.1 * rnd(10)), ...o.ear.slice(3)]; o.ear[4] *= 1 + skullK }
  if (o.extra && o.extra.kind !== 'pack') for (const r of o.extra.rows) r[0] = r[0] > neck ? move(r[0]) : r[0]
  o.tall = o.face[1]
  return o
}

/** Broader or slimmer below the neck, about the middle of the body. */
function stretch(b: Dyed, g: number) {
  for (const r of b.torso) { const k = mix(1, g, smooth(b.collar[1] - r[0], 0.01, 0.12)), x = (r[1] + r[2]) / 2, z = (r[3] + r[4]) / 2; r[1] = x + (r[1] - x) * k; r[2] = x + (r[2] - x) * k; r[3] = z + (r[3] - z) * k; r[4] = z + (r[4] - z) * k }
  const J = b.joints
  b.arms.forEach((a, i) => { const by = a[0][0] * (g - 1) * 0.85; for (const r of a) { r[0] += by; r[3] *= mix(1, g, 0.7); r[4] *= mix(1, g, 0.7) } b.hands[i][0] += by; for (const n of ['shoulder', 'elbow', 'wrist']) J[n + (i ? 'L' : 'R')][0] += by })
  b.legs.forEach((l, i) => { const s = i ? -1 : 1; for (const r of l) { const x = (r[1] + r[2]) / 2, z = (r[3] + r[4]) / 2, k = mix(1, g, 0.8 * smooth(r[0], 0.1, 0.4)); r[1] = x + (r[1] - x) * k + s * 0.02 * (g - 1); r[2] = x + (r[2] - x) * k + s * 0.02 * (g - 1); r[3] = z + (r[3] - z) * k; r[4] = z + (r[4] - z) * k } })
}

/** Without its hair a head is smaller. */
function shave(b: Dyed) {
  const [, top, brow] = b.face, mid = (read(b.head, brow, 2) + read(b.head, brow, 5)) / 2
  b.head = b.head.map((r) => {
    const k = smooth(r[0], brow - 0.05, brow + 0.03), y = r[0] > brow ? brow + ((r[0] - brow) * (top - 0.014 - brow)) / (top - brow) : r[0]
    return [y, r[1] - 0.007 * k, r[2] + 0.004 * smooth(r[0], brow + 0.02, brow + 0.06), r[3] + 0.004 * smooth(r[0], brow + 0.02, brow + 0.06), r[4], r[5] > mid ? r[5] - 0.012 * smooth(r[0], brow - 0.12, brow - 0.02) : r[5], r[6]]
  })
  b.face = [b.face[0], top - 0.014, ...b.face.slice(2)]
  b.tall = b.face[1]
  b.hair = undefined
}
export const bodyOf = (n: string) => BODIES[n]
