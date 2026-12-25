import type { RGB } from '../shapes'
import { on, spare, type Site } from './front'
import { F, metal, trim, wallOf, type Paint } from './pen'

const STEEL: RGB = [0.46, 0.47, 0.48], BLACK: RGB = [0.022, 0.023, 0.025], BRONZE: RGB = [0.1, 0.06, 0.032], CREAM: RGB = [0.72, 0.71, 0.63], WHITE: RGB = [0.72, 0.73, 0.73], GOLD: RGB = [0.42, 0.24, 0.06], CLAY: RGB = [0.4, 0.115, 0.045]
/** What stands out of one module of a glass front, as its picture shows it. Shares of its width and height; depth and thickness in metres. */
interface Relief { c: RGB; stone?: true
  /** uprights: middle, width, depth */ up?: [number, number, number][]
  /** level parts: middle, height, depth */ flat?: [number, number, number][]
  /** level parts as deep as sunshades are only made where somebody can look up at them */ low?: true }
const thin = (c: RGB, mid: number[], sill: number, d = 0.11): Relief => ({ c, up: [[0, 0.07, d * 1.5], ...mid.map((m): [number, number, number] => [m, 0.05, d])], flat: [[0, 0.06, d * 0.7], [sill, 0.05, d * 0.5]] })
const FRONTS: Record<string, Relief> = {
  'tower-fins': { c: CREAM, up: [[0.29, 0.16, 0.42], [0.7, 0.16, 0.42]], flat: [[0.02, 0.08, 0.05]] }, 'tower-frame': { c: BRONZE, up: [[0, 0.2, 0.34]], flat: [[0, 0.2, 0.34]] },
  'tower-stone': { c: [0.64, 0.55, 0.43], stone: true, up: [[0, 1.45, 0.26]], flat: [[0.02, 0.1, 0.05]] }, 'tower-blades': { c: STEEL, up: [[0, 0.1, 0.3]], flat: [[0.2, 0.045, 0.36], [0.4, 0.045, 0.36], [0.6, 0.045, 0.36], [0.8, 0.045, 0.36]], low: true },
  'tower-sixties': { c: STEEL, up: [[0, 0.09, 0.16], [0.5, 0.06, 0.09]], flat: [[0, 0.07, 0.07], [0.33, 0.06, 0.09]] }, 'tower-black': { c: BLACK, up: [[0, 0.09, 0.24], [0.335, 0.07, 0.2], [0.665, 0.07, 0.2]], flat: [[0.32, 0.05, 0.05]] },
  'tower-precast': { c: [0.44, 0.42, 0.37], flat: [[0.15, 0.13, 0.17], [0.9, 0.09, 0.09]] }, 'tower-terracotta': { c: CLAY, up: [0.03, 0.07, 0.11, 0.15, 0.85, 0.89, 0.93, 0.97].map((m) => [m, 0.07, 0.09]), flat: [[0, 0.12, 0.05]] },
  'curtain-silver': thin(STEEL, [0.335, 0.665], 0.17), 'curtain-black': thin(BLACK, [0.335, 0.665], 0.17), 'curtain-bronze': thin(BRONZE, [0.335, 0.665], 0.17), 'curtain-white': thin(WHITE, [0.335, 0.665], 0.17),
  'ae-tower': thin(WHITE, [0.31, 0.69], 0.15), 'ae-gold': thin(GOLD, [0.32, 0.665], 0.12), 'ae-fin-tower': { c: WHITE, up: [[0, 0.34, 0.45], [0.35, 0.05, 0.08], [0.65, 0.05, 0.08]], flat: [[0.12, 0.05, 0.05]] },
}
/** Mullions, fins, piers and sunshades of glass office fronts. An upright is one box from the pavement to the roof, so a tower costs little more than a house. */
export function curtain(t: Site) {
  const { p, pen, r } = t, R = FRONTS[p.windowId]
  if (!R || p.kind < 0) return
  const paint: Paint = R.stone ? wallOf(R.c, p.surface('limestone')) : p.windowId === 'tower-terracotta' || p.windowId === 'tower-precast' ? trim(R.c) : metal(R.c), deep = 0.75 + p.rand(870) * 0.6
  for (const f of t.fronts) {
    if (!f.office || f.grade === 0 && f.q.l > 60) continue
    on(t, f)
    const { l } = f.q, n = f.b.bays, y0 = p.min + f.b.ground + (f.b.ground ? 0.02 : 0), top = r.eaves, door = f.b.doorAt, first = f.floor(1)
    for (let i = 0; i <= n; i++) for (const [m, w, d] of R.up ?? []) {
      if (i === n && m > 0) continue
      const s = f.q.u - (i + m) * f.cw, a = Math.max(0, s - w / 2), b = Math.min(l, s + w / 2)
      if (b - a < 0.02 || !spare(t)) continue
      // The entrance has a wall of its own
      const shut = door >= 0 && s < f.q.u - door * f.cw + w / 2 && s > f.q.u - (door + 1) * f.cw - w / 2
      pen.box(paint, a, b, shut ? first : y0, top, 0, d * deep, w > 0.12 || shut ? F.Front | F.Sides | (shut ? F.Bottom : 0) : F.Front | F.Sides)
    }
    for (let k = 0; k < f.b.floors; k++) for (const [m, h, d] of R.flat ?? []) {
      const y = f.floor(k) + m * f.ch
      if (y < 0.3 || R.low && (k > 14 || k === 0 && door >= 0) || k === 0 && door >= 0 && m < 1 && !f.b.ground || !spare(t)) continue
      pen.box(paint, 0, l, y - h / 2, y + h / 2, 0, d * deep, y < 40 ? F.Front | F.Bottom | (y < 6 || d > 0.2 ? F.Top : 0) : F.Front)
    }
    f.take(0, l, y0, top)
  }
}
