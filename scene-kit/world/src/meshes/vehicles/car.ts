import * as THREE from 'three'
import { Form, move, type Look, type P, type Tri, type V3 } from './form'
import { blob, bump, fillet, fold, lerp, range, sd, smax, smin, smooth, steps, type Fn } from './curves'
import { cabin, fittings } from './fittings'
import { headlamp, taillamp, type Guide, type LampStyle, type TailStyle } from './lamps'
import { STRIP, carve, dish, inArea, etch, even, groove, hit, refinePanel, seam, shell, sink, split, type Area, type Cut, type Field } from './shell'
import { ALLOY, CHROME, DARK, GLOSS, TRIM, carWheel, type Rim } from './wheel'

type Poly = [number, number, number?][]
export const PAINT: Look = { paint: true, rough: 0.4 }
/** Lacquer in a fixed colour */
export const enamel = (color: number): Look => ({ color, rough: 0.4, enamel: true })
/** `metal` is how much of the light glass keeps */
export const GLASS: Look = { fx: 'glass', color: 0x0c1310, metal: 0.24 }
const SEAL: Look = { color: 0x0c0c0d, rough: 0.5 }

/** Line pressed into the side: above it the panel falls back by `slope`, below it is slightly hollow. Fades out at both ends. */
export interface Crease { y: Fn; slope: number; r: number; from: number; to: number; /** depth of the hollow below */ under?: number; /** the panel is out again about this far above it, for lines low on the doors */ span?: number }

/** Shape of a car, front towards -z. Curves are written as `bend`s: straight lines with rounded corners. */
export interface CarSpec {
  length: number; width: number; height: number
  axles: [number, number]
  wheel: { r: number; w: number; rim: number; style: Rim; look?: Look }
  /** Lower edge of the body, and height of the unpainted band above it */
  sill: number; clad?: number
  /** Unpainted arches this wide */ archTrim?: number
  /** Shape of the arches: 2 round, more is squarer; and the radius relative to the wheel */ arch?: number; archGap?: number
  /** Top of the lower body along the car, and how much lower it is at the sides */
  top: Fn; crown: number
  /** Half width along the car; how far the side stands back from it at a height */
  plan: Fn; sec: Fn
  /** How far front and back stand back from the ends at a height, and how much they curve in towards the sides */
  nose: Fn; tail: Fn; bowF: [number, number]; bowR: [number, number]
  /** Roundness of the corners and of the edge to the top */ kc: number; kt: number
  crease?: Crease; lines?: Crease[]
  /** Lower character line: a hollow at this height between the wheels */ hollow?: [number, number]
  /** Ridges on the bonnet at this distance from the middle */ ridge?: [number, number]
  flare?: number
  /** Wings and the like: ellipsoids blended into the body, as centre (x, y, z), radii and softness */ bulges?: [V3, V3, number][]
  cab: { ws: Fn; bow: number; back: Fn; bowBack: number; roof: Fn; crown: number; side: Fn; lean: Fn; ks: number; kr: number; join?: number; /** Behind the windscreen the cabin goes on straight from the body, as on vans */ flush?: boolean }
  frame: { cabF: number; cabR: number; cabTop: number; belt: number; /** how far down the walls of the cabin go, where the body falls away beside it */ foot?: number }
  /** Black panel below the windscreen, or the paint of the car */ cowl?: false
  /** Side windows and doors, as (z, y); pillars as [z at the belt, z at the roof, half width] */
  dlo: Poly; pillars: [number, number, number][]; doors: Poly[]; chrome?: boolean; /** glass behind the front doors */ sideGlass?: number
  /** Frame round the side windows, unless it is gloss black */ frameLook?: Look
  /** Windscreen and rear window seen from the front, right half as (x, y) */
  ws: Poly; rw?: Poly
  /** Bonnet: side and rear edge as (x, z) seen from above, right half, and the height of its front edge at x */ bonnet?: Poly; lip?: Fn
  /** Tailgate as (x, y) seen from behind, right half */ boot?: Poly
  /** Any other panel gaps on the lower body, right half: zero on the line */ gaps?: Cut[]
  /** Body colours, unless it is painted in the instance colour */ paint?: Look; paintTop?: Look
  /** Parts in other colours: where the cut is negative */ livery?: [Area, Look][]
  /** (distance round the car from the middle of the front or back, y) */
  lampF: Poly; lampR: Poly; lamp?: LampStyle; guide?: Guide; tailLamp?: TailStyle
  /** `side`: one on each side instead of one across the middle */
  grilles: { poly: Poly; bars?: number; /** upright bars */ slats?: number; frame?: Look; fill?: Look; deep?: number; side?: boolean }[]
  /** Height of the gap between bumper and wing, front and back */ bumper?: [number, number]
  /** Finish of bumpers that are not painted */ bumperLook?: Look
  /** Unpainted lower part of the back bumper: half width and top edge */ skirt?: [number, number]
  plateF?: number; plateR: number; /** how far the front one stands before the body, on a bumper */ plateOut?: number
  /** Which plates it carries: ordinary ones, those of taxis and lorries, or of small and electric cars */ plates?: 'trade' | 'light'
  handles: [number, number][]; /** bar: pull handle over a hollow; flap: old flat one; flush: level with the door */ handle?: 'bar' | 'flap' | 'flush'
  mirror: [number, number]; mirrorStyle?: 'round' | 'box' | 'stalk'
  seats: number[]; rhd?: boolean; taxi?: boolean
  handleLook?: Look; mirrorLook?: Look
  flap?: boolean; rails?: boolean; fin?: boolean; aerial?: boolean; exhaust?: number; seatLook?: Look
  /** Lip over the rear window, metres long */ spoiler?: number
  rearWiper?: boolean
  /** Rub strip along the doors: height, half its height */ strip?: [number, number, Look?]
  /** Lettering on the tail */ name?: string
  /** Glass panel in the roof: half width, from z, to z */ sunroof?: [number, number, number]
  /** Open load bed: half width, from z, to z, floor height */ bed?: [number, number, number, number]
  farExtra?: (k: Form) => void
  extra?: (k: Form, on: Rays, s: CarSpec, near: boolean) => void
}
export interface Rays { front(x: number, y: number): P; back(x: number, y: number): P; side(z: number, y: number): P; top(x: number, z: number): P; F: Field }

const half = (p: Poly): Poly => [...p, ...[...p].reverse().map(([x, y, r]) => [-x, y, r] as [number, number, number?])]
const creases = (s: CarSpec) => [...(s.crease ? [s.crease] : []), ...(s.lines ?? [])]
/** Distance from the axle, for arches that are rounder or squarer */
const reach = (dz: number, dy: number, p: number) => (p === 2 || dy < 0 ? Math.sqrt(dz * dz + dy * dy) : (Math.abs(dz) ** p + dy ** p) ** (1 / p))
const archR = (s: CarSpec) => s.wheel.r * (s.archGap ?? 1.12)

/** `side` is negative on the lower body and positive on the cabin. */
export function fields(s: CarSpec): { body: Field; cab: Field; all: Field; side: Cut } {
  const zf = -s.length / 2, zr = s.length / 2, [af, ar] = s.axles, R = s.wheel.r, W = s.width / 2, c = s.cab, fl = s.flare ?? 0.014, gap = archR(s), ap = s.arch ?? 2, lines = creases(s)
  const sideAt = (y: number, z: number) => {
    let side = s.plan(z) + s.sec(y)
    for (const l of lines) {
      if (z < l.from || z > l.to) continue
      const w = smooth(l.from, l.from + 0.5, z) * smooth(l.to, l.to - 0.5, z), d = y - l.y(z)
      if (d > -0.24) side -= w * (fold(d, l.r) * l.slope * (l.span ? Math.exp(-((d / l.span) ** 2)) : 1) + (l.under ?? 0.007) * bump(d + 0.075, 0.06))
    }
    if (s.hollow) side -= s.hollow[1] * bump(y - s.hollow[0] - z * 0.02, 0.07) * smooth(af + R * 0.9, af + R + 0.45, z) * smooth(ar - R * 0.9, ar - R - 0.45, z)
    for (const a of [af, ar]) {
      if (Math.abs(z - a) > 0.9 || y > 1.2) continue
      // Panel drawn out over the wheel, ending in a turned lip
      const d = Math.max(0, reach(z - a, y - R * 1.02, ap) - gap)
      side += fl * bump(d, 0.13) * smooth(1.15, 0.7, y) + 0.0045 * smooth(0.021, 0.012, d)
    }
    return side
  }
  const foot = s.frame.foot ?? s.frame.belt - 0.16, rear = (z: number) => (c.flush ? smooth(s.frame.cabF - 0.8, s.frame.cabF + 0.1, z) : 0)
  const body: Field = (x, y, z) => {
    const ax = Math.abs(x), q = x * x, side = sideAt(y, z)
    let top = s.top(z) - (s.crown * q) / (W * W)
    if (s.ridge) top += s.ridge[1] * (1 - fold(ax - s.ridge[0], 0.04) / 0.35) * smooth(-0.6, -1.3, z) - s.ridge[1]
    const f = zf + s.nose(y) + s.bowF[0] * q + s.bowF[1] * q * q - z, b = z - (zr - s.tail(y) - s.bowR[0] * q - s.bowR[1] * q * q)
    let v = smax(smax(smax(ax - side, f, s.kc), b, s.kc), y - top, s.kt)
    if (s.bulges) for (const [o, r, k] of s.bulges) { const u = (ax - o[0]) / r[0], w = (y - o[1]) / r[1], t = (z - o[2]) / r[2], a = Math.sqrt(u * u + w * w + t * t); v = smin(v, (a * (a - 1)) / (Math.sqrt((u / r[0]) ** 2 + (w / r[1]) ** 2 + (t / r[2]) ** 2) || 1), k) }
    return v
  }
  const cab: Field = (x, y, z) => {
    // Below the belt its walls go straight down, so it stays inside the lower body.
    const ax = Math.abs(x), q = x * x, h = s.frame.belt - 0.03 + fold(y - s.frame.belt + 0.03, 0.04)
    const u = rear(z), side = u ? lerp(c.side(z), sideAt(foot, z) + 0.001, u) : c.side(z), back = c.flush ? c.back(h) - c.back(foot) + zr - s.tail(foot) + 0.001 : c.back(h)
    const f = (c.ws(h) + c.bow * q - z) * 0.55, b = (z - back + c.bowBack * q) * 0.8
    // It ends inside the lower body; without a floor its leaning sides would come out again below.
    return Math.max(foot - y, smax(smax(smax(f, b, 0.1), y - c.roof(z) + c.crown * q, c.kr), ax - side - c.lean(h), c.ks))
  }
  // Each shell bends towards the other where they meet, in the same way on both sides, so the seam has a soft fillet.
  const join = c.join ?? 0.05, lean = (d: number, z: number) => { const j = lerp(join, 0.02, rear(z)), h = Math.max(0, 1 - Math.max(0, d) / j); return (h * h * h * j) / 6 }
  const low = foot - join, high = s.frame.belt + 0.35
  return {
    body: (x, y, z) => { const a = body(x, y, z); return a > -0.06 && a < 0.06 && y > low ? a - lean(cab(x, y, z) - a, z) : a },
    cab: (x, y, z) => { const a = cab(x, y, z); return a > -0.06 && a < 0.06 && y < high ? a - lean(body(x, y, z) - a, z) : a },
    all: (x, y, z) => smin(body(x, y, z), cab(x, y, z), lerp(join, 0.02, rear(z))),
    side: (p) => body(p.x, p.y, p.z) - cab(p.x, p.y, p.z),
  }
}

/** What the road throws up: most behind the wheels, on the sills and on the tail. */
const soil = (s: CarSpec) => (p: P) => {
  const { x, y, z } = p, R = s.wheel.r
  let d = 0.45 * smooth(s.sill + 0.3, s.sill, y)
  for (const a of s.axles) if (x > 0.5) { const t = z - a; d += 0.55 * smooth(R * 0.8, R * 1.15, t) * smooth(R * 1.1 + 0.75, R * 1.1, t) * smooth(0.72, 0.3, y) + 0.2 * smooth(R * 1.35, R * 1.12, Math.hypot(t, y - R)) }
  if (z > s.length / 2 - 0.3 && p.nz > 0.3) d += 0.4 * smooth(1.0, 0.35, y)
  return Math.min(1, d)
}
const soiled = (T: Tri[], f: (p: P) => number) => { const done = new Set<P>(); for (const t of T) for (const p of t) if (!done.has(p)) { done.add(p); p.d = f(p) } }

export const car = (s: CarSpec, q = 1): THREE.BufferGeometry => carForm(s, q).done()
export function carForm(s: CarSpec, q: number): Form {
  const k = new Form(q), { body, cab, all, side: which } = fields(s), near = q >= 1
  const zf = -s.length / 2, zr = s.length / 2, W = s.width / 2, R = s.wheel.r, skin = s.paint ?? PAINT, skinTop = s.paintTop ?? skin
  const n = (v: number, min = 2) => Math.max(min, Math.round(v * (near ? 1 : 0.36)))
  const inner = W - 0.34, topY = s.frame.belt - 0.26
  let F = body // the shell being cut
  const on: Rays = {
    F: all,
    front: (x, y) => hit(all, [x, y, zf + 0.75], [0, 0, -1]), back: (x, y) => hit(all, [x, y, zr - 0.6], [0, 0, 1]),
    side: (z, y) => hit(all, [0.3, y, z], [1, 0, 0]), top: (x, z) => hit(all, [x, 0.6, z], [0, 1, 0]),
  }

  /* ---- lower body ---- */
  let T = shell(F, {
    w: inner, zf: zf + 0.5, zr: zr - 0.42, top: topY, corner: n(7, 3),
    rows: () => steps(s.sill, topY, near ? 7 : 2), roll: () => steps(0, Math.PI / 2, n(8, 4)).slice(1, -1),
    xs: steps(0, inner, n(6, 2)), zs: steps(zf + 0.5, zr - 0.42, n(s.length * 5.4, 9)),
  })
  ;[T] = split(T, (p) => which(p) - 0.002, F, true) // the two shells overlap a hair
  const right = new Form(q)
  /** Apply a cut only to triangles that pass a test, so a flat outline does not also hit the other side of the car. */
  const only = (test: (p: P) => boolean, fn: (T: Tri[]) => Tri[]) => { const a: Tri[] = [], b: Tri[] = []; for (const t of T) (test(t[0]) || test(t[1]) || test(t[2]) ? a : b).push(t); if (a.length) for (const t of fn(a)) b.push(t); T = b }
  const line = (T0: Tri[], f: Cut, skip?: (p: P) => boolean) => (near ? seam(T0, even(f), F, skip) : T0)
  const sideLine = (t: Tri[], f: Cut, skip?: (p: P) => boolean) => line(refinePanel(t, f, F), f, skip)
  /** On the middle version a shut line is a strip that lies on the panel. */
  const ribbon = (pts: P[], skip?: (p: P) => boolean) => {
    const out: Tri[] = []
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i]
      if (skip?.(a) || skip?.(b)) continue
      const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1, side = (p: P, e: number): P => ({ ...p, t: e, x: p.x + ((p.ny * z - p.nz * y) / l) * STRIP * e, y: p.y + ((p.nz * x - p.nx * z) / l) * STRIP * e, z: p.z + ((p.nx * y - p.ny * x) / l) * STRIP * e })
      const c = side(a, -1), d = side(b, -1), e = side(b, 1), f = side(a, 1)
      out.push([c, d, e], [c, e, f])
    }
    right.sheet(out, skin, { lift: 0.004 })
  }

  // Wheel arches: cut out, a returned lip, and a dark liner behind.
  const gap = archR(s), ap = s.arch ?? 2, cy = R * 1.02, axles = s.axles.filter((a) => Math.abs(a) < zr), [af, ar] = s.axles, beside = (p: P) => p.x > inner * 0.8
  if (near) {
    for (const c of creases(s)) for (const e of [-1.15, 1.15]) only((p) => beside(p) && p.z > c.from && p.z < c.to, (t) => etch(t, (p) => p.y - c.y(p.z) + e * c.r, F))
    if (s.ridge) only((p) => p.ny > 0.5 && p.z < -0.6, (t) => etch(t, (p) => p.x - s.ridge![0], F))
  }
  for (const a of axles) {
    const f = (d: number): Cut => (p) => reach(p.z - a, p.y - cy, ap) - gap - d, around = (p: P) => beside(p) && Math.abs(p.z - a) < gap + 0.1 && p.y < cy + gap + 0.12
    only(around, (t) => { let o = split(t, f(0), F)[1]; if (near) for (const d of [0.012, 0.021]) o = etch(o, f(d), F); return o })
    if (s.archTrim) only(around, (t) => { const [x, y] = split(t, f(s.archTrim!), F); right.sheet(x, TRIM, { lift: 0.004 }); return y })
    const lim = Math.asin(Math.min(1, (cy - s.sill) / gap)), m = n(28, 9), out = (t: number) => { const c = Math.cos(t), v = Math.sin(t); return gap / reach(c, v, ap) }
    const rim = steps(-lim, Math.PI + lim, m).map((t) => { const p = on.side(a + Math.cos(t) * out(t), cy + Math.sin(t) * out(t)); return [p.x, p.y, p.z] as V3 })
    const lift = s.archTrim ? 0.004 : 0, deep = rim.map(([x, y, z]) => [x - 0.02, y - (y - cy) * 0.012, z - (z - a) * 0.012] as V3), well = rim.map(([, y, z]) => [W - 0.36, cy + (y - cy) * 1.02, a + (z - a) * 1.02] as V3)
    right.skin([rim.map(([x, y, z]) => [x + lift, y, z] as V3), rim.map(([x, y, z]) => [x - 0.004, y - (y - cy) * 0.012, z - (z - a) * 0.012] as V3), rim.map(([x, y, z]) => [x - 0.02, y - (y - cy) * 0.012, z - (z - a) * 0.012] as V3)], s.archTrim ? TRIM : { ...skin, ao: 0.45 })
    right.skin([deep, well], { ...DARK, ao: 0.3 }).skin([well, deep.map(() => [W - 0.36, R, a] as V3)], { ...DARK, ao: 0.2 })
  }

  // Where a wing ends just above the sill a cut can slip below it.
  for (const t of T) for (const p of t) if (p.y < s.sill) p.y = s.sill
  if (s.clad) only((p) => p.y < s.clad! + 0.15, (t) => { const [low, rest] = split(t, (p) => p.y - s.clad!, F); right.sheet(low, TRIM); return rest })

  // Lamps
  const lineF = fillet(s.lampF, 0.018), lineR = fillet(s.lampR, 0.018), lampF = sd(lineF), lampR = sd(lineR)
  only((p) => p.a < 1.9 && p.z < 0, (t) => { const [a, b] = split(t, (p) => lampF(p.a, p.y), F); headlamp(right, a, lampF, lineF, s.lamp ?? 'led', s.guide ?? 'low', near); return b })
  only((p) => p.b < 1.9 && p.z > 0, (t) => { const [a, b] = split(t, (p) => lampR(p.b, p.y), F); taillamp(right, a, lampR, lineR, s.tailLamp ?? 'strip', near); return b })

  for (const g of s.grilles) {
    const d = blob(g.side ? g.poly : half(g.poly), 0.025), xs = g.poly.map((p) => p[0]), ys = g.poly.map((p) => p[1]), x0 = g.side ? Math.min(...xs) : 0, x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    only((p) => p.z < zf + 0.75 && p.nz < 0.1 && p.y > y0 - 0.15 && p.y < y1 + 0.15, (t) => {
      const [ring, out] = split(t, (p) => d(p.x, p.y) - (g.frame ? 0.011 : 0), F)
      let hole = ring
      if (g.frame) { const [a, b] = split(ring, (p) => d(p.x, p.y), F); hole = a; right.sheet(b, g.frame, { lift: 0.003 }) }
      const { floor, walls } = sink(hole.filter((x) => x.length > 0), g.deep ?? 0.045, [0, 0, 1])
      right.sheet(floor, g.fill ?? { color: 0x17181a, rough: 0.5, fx: 'mesh', ao: 0.45 }).sheet(walls.filter((w) => w.some((p) => p.x > 1e-4)), { ...(g.fill && !g.fill.fx ? g.fill : TRIM), ao: 0.5 })
      const look = g.frame ?? GLOSS
      if (g.bars && near) for (const i of range(g.bars)) {
        const y = lerp(y0, y1, (i + 0.5) / g.bars), row = steps(x0, x1, 40).filter((x) => d(x, y) < -0.003)
        if (row.length > 1) right.sweep(steps(row[0], row[row.length - 1], 8).map((x) => { const p = on.front(x, y); return [x, y, p.z + 0.012] as V3 }), [[-0.012, -0.004], [0.004, -0.006], [0.006, 0], [0.004, 0.006], [-0.012, 0.004]], look, { cap: false })
      }
      if (g.slats && near) for (const i of range(g.slats)) {
        const x = lerp(x0, x1, (i + 0.5) / g.slats), col = steps(y0, y1, 24).filter((y) => d(x, y) < -0.003)
        if (col.length > 1) right.sweep(steps(col[0], col[col.length - 1], 4).map((y) => { const p = on.front(x, y); return [x, y, p.z + 0.014] as V3 }), [[-0.007, -0.014], [0.007, -0.014], [0.005, 0.004], [-0.005, 0.004]], look, { cap: false, up: [0, 0, -1] })
      }
      return out
    })
  }
  if (s.bumperLook && s.bumper) {
    const [yf, yr] = s.bumper
    only((p) => (p.z < af && p.y < yf + 0.1) || (p.z > ar && p.y < yr + 0.1), (t) => { const [a, b] = split(t, (p) => Math.max(p.y - (p.z < 0 ? yf : yr), Math.min(p.z - af, ar - p.z)), F); right.sheet(a, s.bumperLook!); return b })
  }

  // Shut lines.
  if (s.bumper) {
    const [yf, yr] = s.bumper, mid = (l: Poly) => l.reduce((v, p) => v + p[0], 0) / l.length, x0 = mid(s.lampF), x1 = mid(s.lampR)
    if (near && !s.bumperLook) {
      only((p) => p.z < af && beside(p) && p.a > x0 && Math.abs(p.y - yf) < 0.15, (t) => line(t, (p) => p.y - yf))
      only((p) => p.z > ar && beside(p) && p.b > x1 && Math.abs(p.y - yr) < 0.15, (t) => line(t, (p) => p.y - yr))
    }
  }
  if (near && s.flap !== false) { const z0 = ar + 0.02, y0 = s.frame.belt - 0.15; only((p) => p.x > inner && Math.abs(p.z - z0) < 0.25 && Math.abs(p.y - y0) < 0.25, (t) => sideLine(t, (p) => ((p.z - z0) ** 4 + (p.y - y0) ** 4) ** 0.25 - 0.072)) }
  if (s.skirt) {
    const [x, y] = s.skirt, d = blob(half([[x + 0.05, s.sill - 0.3, 0], [x, y]]), 0.05)
    only((p) => p.z > ar + gap && p.nz > 0.1 && p.y < y + 0.1, (t) => { const [a, b] = split(t, (p) => d(p.x, p.y), F); right.sheet(a, TRIM); return b })
    const r = on.back(x + 0.06, y - 0.02)
    right.box(0.13, 0.03, 0.012, 0.004, { color: 0x8c0a0c, rough: 0.2, fx: 'lens' }, r.x + 0.03, y + 0.015, r.z - 0.002, 0, Math.atan2(r.nx, r.nz))
  }
  if (s.bonnet) {
    const d = blob(half([[0.2, zf - 0.5, 0], ...s.bonnet]), 0.05), lip = s.lip!, z1 = Math.max(...s.bonnet.map((p) => p[1]))
    only((p) => p.y > lip(p.x) - 0.1 && p.ny > 0.03 && p.z < z1 + 0.7, (t) => {
      const [cowl, rest] = split(t, (p) => smax(z1 + 0.012 - p.z, p.x - s.ws[0][0] - 0.015, 0.04), F, true)
      if (s.cowl === false) rest.push(...cowl); else right.sheet(cowl, TRIM)
      return line(rest, (p) => smax(d(p.x, p.z), lip(p.x) - p.y, 0.06))
    })
    if (!near) { const b = s.bonnet, l = b.length, xs = steps(0.02, b[0][0], 4); ribbon(xs.map((x) => on.front(x, lip(x)))); ribbon(steps(0, 1, 5).map((t) => { const z = lerp(b[0][1], b[l - 1][1], t); return on.top(lerp(b[0][0], b[l - 1][0], t), z) })) }
  }
  const bootLine = s.boot && fillet(half(s.boot), 0.05, true, near ? 5 : 2), boot = bootLine && sd(bootLine)
  if (boot && near) only((p) => p.z > zr - 0.75 && p.nz > 0.2, (t) => line(t, (p) => boot(p.x, p.y)))
  const doorLines = s.doors.map((d) => fillet(d, 0.05, true, near ? 5 : 1)), doors = doorLines.map(sd), glass = s.dlo.length ? blob(s.dlo, 0.035) : null
  // Two doors share the line between them.
  const shared = (i: number) => (i ? (p: P) => Math.abs(doors[i - 1](p.z, p.y)) < STRIP * 1.2 : undefined)
  if (near) doors.forEach((d, i) => only((p) => p.x > inner && p.nx > 0.1, (t) => sideLine(t, (p) => d(p.z, p.y), shared(i))))
  if (near) for (const g of s.gaps ?? []) T = line(T, g)
  if (!near) {
    for (const l of doorLines) ribbon([...l, l[0]].map(([z, y]) => on.side(z, y)), (p) => p.y < s.sill + 0.02 || (!!glass && glass(p.z, p.y) < 0.02))
    if (bootLine) ribbon(bootLine.filter((p) => p[0] >= -1e-6).map(([x, y]) => on.back(x, y)))
  }
  if (s.bed) {
    const [w, a, b, y] = s.bed, liner: Look = { color: 0x1a1b1c, rough: 0.8, ao: 0.7 }
    only((p) => p.ny > 0.5 && p.z > a - 0.2, (t) => split(t, (p) => Math.max(p.x - w, a - p.z, p.z - b), F)[1])
    const top = (x: number, z: number) => on.top(x, z).y, zs = steps(a, b, near ? 8 : 3)
    right.skin([zs.map((z) => [w, top(w, z), z] as V3), zs.map((z) => [w - 0.015, y, z] as V3)], liner)
    right.skin([zs.map((z) => [w - 0.015, y, z] as V3), zs.map((z) => [0, y, z] as V3)], liner)
    for (const z of [a, b]) { const xs = steps(0, w, near ? 5 : 2); right.skin([xs.map((x) => [x, top(x, z), z] as V3), xs.map((x) => [x, y, z] as V3)], liner, { flip: z === b }) }
    if (near) for (const x of steps(0.06, w - 0.08, 6)) right.box(0.05, 0.012, b - a - 0.04, 0.005, liner, x, y + 0.006, (a + b) / 2)
    right.sweep(zs.map((z) => [w + 0.035, top(w + 0.03, z) + 0.008, z] as V3), [[-0.05, -0.012], [0.05, -0.016], [0.045, 0.012], [-0.045, 0.014]], TRIM)
  }
  // Hollows for the fingers behind the door handles
  if (near && (s.handle ?? 'bar') === 'bar') for (const [z, y] of s.handles) only((p) => p.x > inner && Math.abs(p.z - z) < 0.3 && Math.abs(p.y - y) < 0.25, (t) => dish(t, (p) => Math.hypot((p.z - z + 0.01) / 0.078, (p.y - y) / 0.036), 0.02, F))
  const colour = (skin: Look) => {
    for (const [f, look] of s.livery ?? []) { const [a, b] = carve(T, f, F); right.sheet(a, look); T = b }
    right.sheet(T, skin)
  }
  soiled(T, soil(s))
  colour(skin)

  /* ---- upper body ---- */
  const c = s.cab, h = s.frame
  F = cab
  const cw = Math.max(0.2, c.side(0) + c.lean(h.cabTop) - 0.24)
  T = shell(F, {
    w: cw, zf: h.cabF, zr: h.cabR, top: h.cabTop, corner: n(8, 3), roll: () => steps(0, Math.PI / 2, n(8, 3)).slice(1, -1),
    rows: () => steps((h.foot ?? h.belt - 0.16) + 0.02, h.cabTop, n(6, 2)), xs: steps(0, cw, n(6, 2)), zs: steps(h.cabF, h.cabR, n((h.cabR - h.cabF) * 7, 4)),
  })
  ;[T] = split(T, (p) => -which(p) - 0.002, F, true)
  const ws = blob(half(s.ws), 0.05), rwLine = s.rw && fillet(half(s.rw), 0.05), rw = rwLine && sd(rwLine), mid = (h.cabF + h.cabR) / 2
  const window = (t: Tri[], d: Cut, frit: number, look: Look) => {
    const [area, out] = split(t, d, F, true), [pane, rim] = split(area, (p) => d(p) + 0.009, F, true)
    right.sheet(rim, { ...SEAL, ao: 0.6 })
    const [clear, band] = split(pane, (p) => d(p) + 0.009 + frit, F, true)
    if (near) right.sheet(sink(pane, 0.004).walls.filter((w) => w.some((p) => p.x > 1e-4)), SEAL)
    right.sheet(band, { ...GLOSS, rough: 0.07 }, { lift: -0.004 }).sheet(clear, look, { lift: -0.004 })
    return out
  }
  only((p) => p.nz < -0.2 && p.z < mid, (t) => window(t, (p) => ws(p.x, p.y), 0.03, { ...GLASS, metal: 0.16 }))
  // The black cowl runs up to the glass.
  if (s.bonnet && s.cowl !== false) only((p) => p.nz < 0.1 && p.z < h.cabF, (t) => { const [a, b] = split(t, (p) => smax(p.y - s.ws[0][1] - 0.004, p.x - s.ws[0][0] - 0.015, 0.03), F, true); right.sheet(a, TRIM); return b })
  const dark = { ...GLASS, metal: s.sideGlass ?? 0.42 }
  if (rw) only((p) => p.nz > 0.2 && p.z > mid, (t) => window(t, (p) => rw(p.x, p.y), 0.028, dark))
  // Side windows: a seal ring, black pillars, sunk glass.
  if (glass) {
    const side = (p: P) => p.nx > 0.12, low = Math.min(...s.dlo.map((x) => x[1])), first = s.pillars.find((p) => p[2] >= 0.03) ?? [9]
    only(side, (t) => {
      const [zone, out] = split(t, (p) => glass(p.z, p.y) - 0.012, F, true), [area, ring] = split(zone, (p) => glass(p.z, p.y), F, true), edge = s.frameLook ?? GLOSS
      if (s.chrome) { const [lower, upper] = split(ring, (p) => p.y - low - 0.03, F); right.sheet(lower, CHROME, { lift: 0.004 }).sheet(upper, edge === GLOSS ? CHROME : edge, { lift: 0.003 }) } else right.sheet(ring, edge, { lift: 0.002 })
      let rest = area
      if (near) { const [pane, rubber] = split(area, (p) => glass(p.z, p.y) + 0.007, F, true); right.sheet(rubber, { ...SEAL, ao: 0.5 }); rest = pane }
      for (const [z0, z1, w] of s.pillars) {
        const y0 = h.belt, dy = c.roof(0) - y0, l = Math.hypot(dy, z1 - z0), f: Cut = (p) => ((p.z - z0) * dy - (p.y - y0) * (z1 - z0)) / l
        const g = groove(rest, f, w, F)
        rest = g.rest
        right.sheet(near && w > 0.03 ? line(g.line, f) : g.line, w > 0.03 ? edge : GLOSS)
      }
      if (near) { const s0 = sink(rest, 0.006); right.sheet(s0.walls, { ...SEAL, ao: 0.5 }); rest = s0.floor }
      const [front, back] = rest.reduce<[Tri[], Tri[]]>((o, t) => { o[(t[0].z + t[1].z + t[2].z) / 3 < first[0] ? 0 : 1].push(t); return o }, [[], []])
      right.sheet(front, GLASS).sheet(back, dark)
      return out
    })
  }
  if (s.sunroof) { const [w, a, b] = s.sunroof, d = blob([[-w, a], [w, a], [w, b], [-w, b]], 0.05); only((p) => p.ny > 0.7, (t) => { const [pane, out] = split(t, (p) => d(p.x, p.z), F); right.sheet(pane, { color: 0x0a0c0d, rough: 0.05 }, { lift: -0.002 }); return line(out, (p) => d(p.x, p.z) - 0.004) }) }
  // Lining, seen through the windows.
  right.sheet(T, { color: 0x7d7a72, rough: 0.95, ao: 0.34 }, { lift: -0.025, back: true })
  if (boot && near) only((p) => p.z > mid && p.nz > 0.1, (t) => line(t, (p) => boot(p.x, p.y)))
  if (near) doors.forEach((d, i) => only((p) => p.nx > 0.12, (t) => line(t, (p) => d(p.z, p.y), shared(i))))
  if (near && !c.flush) { const w = c.side(0.2) + c.lean(c.roof(0.2)) - 0.1; only((p) => p.ny > 0.6 && p.x > w - 0.3, (t) => line(t, (p) => (p.z < h.cabF + 0.1 || p.z > h.cabR ? 0.1 : p.x - w + (p.z - 0.3) ** 2 * 0.012))) }
  T.forEach((t) => t.forEach((p) => { p.d = 0.12 * smooth(h.cabR, h.cabR + 0.3, p.z) }))
  colour(skinTop)

  k.both((f) => f.include(right))
  fittings(k, s, on, near, { boot: s.boot, rw: rwLine })
  cabin(k, s, on, near)
  wheels(k, s, q)
  under(k, s)
  s.extra?.(k, on, s, near)
  k.ground(s.width - 0.35, s.length - 0.5, 0.3, 0.82)
  return k
}

/** Fan over points on the surface, wound so that it faces the way their normals do. */
function fan(...p: P[]): Tri[] {
  return range(p.length - 2).map((i) => {
    const a = p[0], b = p[i + 1], c = p[i + 2], u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [c.x - a.x, c.y - a.y, c.z - a.z]
    const out = (u[1] * v[2] - u[2] * v[1]) * (a.nx + b.nx + c.nx) + (u[2] * v[0] - u[0] * v[2]) * (a.ny + b.ny + c.ny) + (u[0] * v[1] - u[1] * v[0]) * (a.nz + b.nz + c.nz)
    return out > 0 ? [a, b, c] : [a, c, b]
  })
}
/** Same outline from a few hundred triangles: cross-sections along the car, coloured by what they show. */
export function carFar(s: CarSpec): Form {
  const skin = s.paint ?? PAINT
  const k = new Form(0.25), { all: F } = fields(s), zf = -s.length / 2, zr = s.length / 2, b = s.frame.belt, W = s.width / 2
  const wsLow = s.cab.ws(b), wsTop = s.cab.ws(s.ws[1][1]), rwTop = s.cab.back(s.rw ? s.rw[1][1] : s.height - 0.12) - s.cab.kr * 0.7, rwLow = s.cab.back(b)
  const mid = (wsTop + rwTop) / 2, zs = [zf + 0.1, zf + 0.42, lerp(zf + 0.42, wsLow, 0.5), wsLow + 0.02, wsTop, mid, rwTop, Math.min(rwLow + 0.02, zr - 0.16), zr - 0.1]
  // Vans and the like have an upright back up to the roof.
  const boxy = F(0, b + 0.35, zr - 0.2) < 0, high = boxy ? hit(F, [0, 0.6, zr - 0.5], [0, 1, 0]).y - 0.13 : 0
  const rows = zs.map((z, i) => {
    const y0 = s.sill, end = i === 0 || i === zs.length - 1, dz: V3 = i ? [0, 0, 1] : [0, 0, -1]
    const across = end ? [0.8 * W, 0.8 * W, 0.76 * W, 0.6 * W, 0.4 * W, 0.2 * W, 0] : [0, 0, 0, 0, 0, 0.42 * W, 0]
    const ys = [y0, 0.52 * b, b - 0.1]
    if (end) { const top = i && boxy ? high : F(0, b, z + dz[2] * -0.1) < 0 ? b : s.top(z) - 0.06; return across.map((x, j) => hit(F, [x, [y0, 0.5 * top, top - 0.1, top - 0.03, top, top, top][j], z - dz[2] * 0.4], dz)) }
    const roof = hit(F, [0, 0.6, z], [0, 1, 0]), cab = roof.y > b + 0.2
    const side = [...ys, ...(cab ? [b + 0.03, roof.y - 0.09] : [])].map((y) => hit(F, [0.15, y, z], [1, 0, 0]))
    return [...side, ...(cab ? [] : [0.78 * W, 0.6 * W]).map((x) => hit(F, [x, 0.55, z], [0, 1, 0])), hit(F, [0.42 * W, 0.55, z], [0, 1, 0]), roof]
  })
  const paint: Tri[] = [], dark: Tri[] = [], roof: Tri[] = [], low: Tri[] = []
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < 6; j++) {
    const [a, c, d, e] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]]
    const glass = (j === 3 && i >= 3 && i <= 5 && s.dlo.length && s.dlo.some((p) => p[0] > zs[i] + 0.1)) || (i === 3 && j > 3) || (i === 6 && j > 3 && s.rw && !boxy)
    ;(glass ? dark : j > 2 && i > 2 && i < 7 ? roof : paint).push([a, c, d], [a, d, e])
  }
  // Front and back: a panel below and a fan above, then lamps, grille and plate as patches just off the surface.
  const red: Tri[] = [], pale: Tri[] = [], black: Tri[] = [], plate: Tri[] = []
  for (const [i, d] of [[0, -1], [rows.length - 1, 1]] as const) {
    const r = rows[i], at = (x: number, y: number) => hit(F, [x, y, zs[i] - d * 0.4], [0, 0, d]), low_ = at(0, s.sill), mid = at(0, r[1].y)
    paint.push(...fan(r[0], r[1], mid, low_), ...fan(mid, ...r.slice(1)))
    const patch = (x0: number, x1: number, y0: number, y1: number) => fan(at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)), box = (p: Poly) => { const x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.max(0, Math.min(...x)), Math.min(0.84 * W, Math.max(...x)), Math.min(...y), Math.max(...y)] as const }
    const lamp = box(d > 0 ? s.lampR : s.lampF), pY = d > 0 ? s.plateR : s.plateF
    if (lamp[3] < s.height) (d > 0 ? red : pale).push(...patch(Math.min(lamp[0], 0.7 * W), lamp[1], lamp[2], Math.min(lamp[3], boxy && d > 0 ? high - 0.05 : r[2].y)))
    if (d < 0) for (const g of s.grilles) { const [x0, x, y0, y1] = box(g.poly); black.push(...patch(g.side ? x0 : 0, x, y0, y1)) }
    if (s.bumperLook && s.bumper) low.push(...patch(0, 0.84 * W, s.sill, d > 0 ? s.bumper[1] : s.bumper[0]))
    if (d > 0 && boxy && s.rw) black.push(...patch(0, Math.min(0.78 * W, s.rw[0][0]), b + 0.06, high - 0.08))
    if (pY) plate.push(...patch(0, 0.25, pY - 0.05, pY + 0.05))
  }
  if (s.clad) for (const i of range(rows.length - 1)) { const a = rows[i][0], b = rows[i + 1][0]; if (i > 0 && i < rows.length - 2) low.push([a, { ...a, y: s.clad }, { ...b, y: s.clad }], [a, { ...b, y: s.clad }, b]) }
  k.both((f) => f.sheet(low, s.bumperLook ?? TRIM, { lift: 0.012 }).sheet(red, { color: 0x6b0608, rough: 0.3 }, { lift: 0.02 }).sheet(pale, { color: (s.lamp ?? 'led') === 'led' ? 0x5d646a : 0xaab2b8, rough: 0.15, metal: 0.5 }, { lift: 0.02 }).sheet(black, { color: 0x0e0f10, rough: 0.7 }, { lift: 0.015 }).sheet(plate, { color: 0xd8d8d2, rough: 0.5 }, { lift: 0.03 }))
  const by = (T: Tri[], look: Look) => {
    let rest = T
    for (const [f, l] of s.livery ?? []) { const a = rest.filter((t) => inArea(f, { ...t[0], x: (t[0].x + t[1].x + t[2].x) / 3, y: (t[0].y + t[1].y + t[2].y) / 3, z: (t[0].z + t[1].z + t[2].z) / 3 })); if (a.length) { k.both((k) => k.sheet(a, l)); rest = rest.filter((t) => !a.includes(t)) } }
    k.both((k) => k.sheet(rest, look))
  }
  soiled(paint, soil(s))
  by(paint, skin); by(roof, s.paintTop ?? skin)
  k.both((f) => f.sheet(dark, { color: 0x10161a, rough: 0.06 }))
  for (const z of s.axles) if (Math.abs(z) < zr) for (const x of [1, -1]) {
    const w = s.wheel, at = s.plan(z) + s.sec(w.r) + 0.004, m = new THREE.Matrix4().makeRotationZ(-Math.PI / 2 * x).setPosition(x * (at - 0.1), w.r, z)
    k.add(new THREE.CylinderGeometry(w.r, w.r, 0.2, 8, 1, true), { color: 0x151515, rough: 0.9 }, m).add(new THREE.CircleGeometry(w.r, 8).rotateY(Math.PI / 2 * x).translate(x * at, w.r, z), { color: 0x4d5052, rough: 0.6, metal: 0.3 })
  }
  s.farExtra?.(k)
  return k
}

/** Where the wheels stand, for the shader that turns them: half the track to the middle of the tyre */
export const track = (s: CarSpec, z: number) => s.plan(z) + s.sec(s.wheel.r) - s.wheel.w / 2 + 0.002
function wheels(k: Form, s: CarSpec, q: number) {
  const w = s.wheel, one = carWheel(q, w.r, w.w, w.rim, w.style, w.look ?? ALLOY)
  for (const z of s.axles) if (Math.abs(z) < s.length / 2) { const x = track(s, z); k.include(one, move(x, w.r, z, 0.4 + z)).include(one, new THREE.Matrix4().makeScale(-1, 1, 1).multiply(move(x, w.r, z, 1.1 - z))) }
}
/** Dark floor pan so nothing shines through underneath. */
function under(k: Form, s: CarSpec) {
  const L = s.length / 2, [af, ar] = s.axles, g = s.wheel.r * 1.16, y = s.sill + 0.02
  const wells = [af, ar].filter((z) => z < L), zs = [-L + 0.2 + (s.nose(s.sill) > 0.2 ? 0.25 : 0), -L + 0.45, ...wells.flatMap((z) => [z - g, z - g, z + g, z + g]), L - 0.4, L - 0.16], last = zs.length - 1
  // Narrow between the wheels of an axle, almost full width elsewhere.
  const w = zs.map((z, i) => ((i - 2) % 4 === 1 || (i - 2) % 4 === 2) && i < last - 1 && i > 1 ? s.width / 2 - 0.35 : (i === 0 || i === last ? 0.72 : 0.97) * (s.plan(z) + s.sec(s.sill)) - (i === 0 || i === last ? 0 : 0.01))
  k.skin([zs.map((z, i) => [-w[i], y, z] as V3), zs.map((z, i) => [w[i], y, z] as V3)], DARK, { double: true })
}
