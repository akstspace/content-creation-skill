import type { GableStyle, RoofShape } from './looks/types'
import type { Plot } from './plot'
import { Skin, inPoly, inRing, type FacadeBuilder, type Ring } from './shapes'
import { attic, frameGable, ornate } from './details/gables'
import { siteOf, type Front } from './details/front'
import { crown } from './details/mouldings'
import { F, Pen, dim, trim, type Paint } from './details/pen'
import { mainFront, mitres, pathOf, runsOf, type Side } from './details/runs'
import { beams, framed, regionOf } from './details/region'
import { fireWall } from './details/skyline'
import { edgesOf, skeleton, type Face } from './details/skeleton'
import { styleOf, type Style } from './details/style'
import { domeOn, rooftop, teeth } from './details/rooftop'

/** What was decided about a roof before the walls go up. `eaves` is where the walls stop; the rest is for buildRoof and dress. */
export interface RoofPlan {
  shape: RoofShape; eaves: number
  sides: Side[]
  /** Nearest wall to the street, if any */ front: Side | null
  /** Height of the parapet above `eaves`, 0 for shaped roofs */ parapet: number
  /** A cornice crowns the street walls: 0 none, 1 slim, 2 full */ cornice: 0 | 1 | 2
  /** Set for shaped roofs */ slopes?: Slopes
  /** Street walls with their windows, filled in when first needed */ fronts?: Front[]
}
export interface Slopes {
  faces: Face[]
  /** 1 slopes, 0 stands upright as a gable, by edge */ speed: number[]
  /** How far the roof reaches past the walls */ over: number; verge: number
  /** The wall line plus overhang; faces start here */ rings: Ring[]
  /** Height above `eaves` where the slope starts at its outer edge */ lift: number
  /** Section through a slope: distance from the edge and height, in pairs, from 0, 0 */ rise: number[]
  /** Half hips: how far in the gable starts to lean back */ cut?: number
  /** Decorated wall in front of the roof */ gable: { side: Side; style: GableStyle } | null
  top: number
}

const DEG = Math.PI / 180

/** Height above the start of the slope at distance t from its edge. */
export function riseAt(rise: number[], t: number) {
  for (let i = 0; i + 3 < rise.length; i += 2) if (t <= rise[i + 2] || i + 5 >= rise.length) {
    const d = rise[i + 2] - rise[i]
    return d < 1e-6 ? rise[i + 3] : rise[i + 1] + ((t - rise[i]) / d) * (rise[i + 3] - rise[i + 1])
  }
  return 0
}
/** Distance from the edge where a slope reaches height h. */
export function runAt(rise: number[], h: number) {
  for (let i = 0; i + 3 < rise.length; i += 2) if (h <= rise[i + 3] + 1e-6) {
    const d = rise[i + 3] - rise[i + 1]
    return d < 1e-6 ? rise[i] : rise[i] + ((h - rise[i + 1]) / d) * (rise[i + 2] - rise[i])
  }
  return Infinity
}

const pick = <T,>(list: [T, number][], r: number): T => {
  let sum = 0
  for (const [, w] of list) sum += w
  for (const [v, w] of list) if ((r -= w / sum) <= 0) return v
  return list[list.length - 1][0]
}
/** Felt, gravel or lime: what lies on flat roofs */
const felted = (p: Plot) => p.roof.surface === p.surface('roof-flat') || p.roof.surface === p.surface('roof-bitumen')
const ORNATE = new Set<GableStyle>(['step', 'neck', 'bell', 'spout'])

export function planRoof(p: Plot): RoofPlan {
  const sides = runsOf(p).flatMap((r) => r.sides), front = mainFront(sides), H = p.height - p.min, x = p.look.extras
  const lively = !!front && p.min < 2
  const cornice = lively && (p.kind < 0 || !(p.kind & 1)) && p.rand(201) < (x.cornice ?? 0) ? (H > 9 && p.rand(202) < 0.7 ? 2 : 1) : 0
  let shape = pick(p.look.shapes, p.rand(200))
  const edges = p.rings.reduce((n, r) => n + r.length / 2, 0)
  // A canal house hides its roof behind one of these; the straight one is a cornice with a hip behind it.
  let style: GableStyle = p.look.gables ? pick(p.look.gables, p.rand(203)) : 'plain'
  if (shape !== 'flat' && (p.area < 9 || H < 2.7 || edges > 44 || p.min > 2.5 || H > (shape === 'dome' ? 70 : 38) || (p.area > 2600 && shape !== 'sawtooth' && shape !== 'barrel'))) shape = 'flat'
  if (p.area < 34 && H < 3.4 && shape !== 'flat') shape = p.boxy ? 'gable' : 'flat'
  /* what a region builds in spite of its country */
  const region = regionOf(p), low = H < 15 && p.min < 2 && p.area > 34 && p.area < 900 && (p.hood === 'old' || p.hood === 'row' || p.hood === 'villa'), tiled = !felted(p) && p.roof.surface !== p.surface('metal-painted') && p.roof.surface !== p.surface('metal-ribbed')
  // Kerala and Goa keep off the monsoon with tiles and deep eaves, the Alps carry snow on a wide low gable, Scotland climbs its gables.
  if (shape === 'flat' && low && tiled && (region === 'in-ka' || p.windowId.startsWith('in-goa'))) shape = p.rand(205) < 0.6 ? 'hip' : 'gable'
  if (region === 'de-by' && low && p.hood === 'villa' && p.boxy) shape = 'gable'
  if (region === 'gb-sc' && low && p.boxy && shape !== 'flat' && p.rand(206) < 0.35) { shape = 'gable'; style = 'step' }
  if (region === 'th-cm' && low && p.boxy && p.rand(207) < 0.5) shape = 'gable'
  if (p.area < 34 && ORNATE.has(style)) style = 'plain'

  const flat = (s: RoofShape): RoofPlan => {
    // Sheds and low boxes have a bare edge, town houses a parapet.
    const parapet = p.area < 34 || H < 3.2 ? 0.12 : s === 'dome' ? 0.9 : p.hood === 'works' ? 0.35 + p.rand(204) * 0.3 : cornice ? 0.45 + p.rand(204) * 0.5 : p.code === 'in' || p.code === 'gr' ? 0.95 : 0.3 + p.rand(204) * 0.65
    return { shape: s, eaves: p.height - Math.min(parapet, H * 0.2) - (s === 'sawtooth' ? Math.min(2.2, H * 0.25) : s === 'dome' ? Math.min(p.box.hw * 1.15, H * 0.42) : 0), sides, front, parapet: Math.min(parapet, H * 0.2), cornice }
  }
  if (shape === 'dome' && (p.box.hw < 2.5 || p.box.hl / p.box.hw > 1.6)) shape = p.boxy ? 'hip' : 'flat'
  if (shape === 'flat' || shape === 'dome' || (shape === 'sawtooth' && p.boxy && p.box.hw > 5)) return flat(shape)
  if (shape === 'sawtooth') shape = 'shed'

  const slopes = shaped(p, sides, front, shape, style, cornice)
  if (!slopes) return flat('flat')
  return { shape, eaves: p.height - slopes.top, sides, front, parapet: 0, cornice, slopes }
}

/** Which edges carry a slope, how steep, and whether the result fits on the building. */
function shaped(p: Plot, sides: Side[], front: Side | null, shape: RoofShape, style: GableStyle, cornice: number): Slopes | null {
  const E = edgesOf(p.rings), H = p.height - p.min, party = new Array<boolean>(E.n).fill(false), street = new Array<boolean>(E.n).fill(false)
  for (const s of sides) { party[s.edge] = s.party && s.l > 0.6; street[s.edge] = s.front }
  const quad = p.rings.length === 1 && (E.n === 4 || p.boxy)
  let speed = new Array<number>(E.n).fill(1), later: number[] | null = null
  let gable: Slopes['gable'] = null
  const anyParty = party.some(Boolean)

  /* direction of the ridge on simple plans */
  let rx = p.box.ux, rz = p.box.uz
  const along = (dx: number, dz: number) => { rx = dx; rz = dz }
  const fancy = shape === 'gable' && ORNATE.has(style)
  if (front && quad) {
    const depth = p.area / front.l
    if (fancy || style === 'timber' || style === 'parapet') {
      if (front.l < 12 && front.l < depth * 1.7) along(-front.sz, front.sx)
      else { along(front.sx, front.sz) }
    } else if (anyParty || p.hood === 'row' || p.hood === 'old') along(front.sx, front.sz)
    else if (p.box.hl / p.box.hw < 1.25 && p.rand(210) < 0.5) along(-rz, rx)
  }
  if (shape === 'shed' && front) along(front.sx, front.sz)
  const lined = (i: number) => Math.abs(E.tx[i] * rx + E.tz[i] * rz) > 0.72

  if (shape === 'gable' || shape === 'halfhip' || shape === 'barrel') {
    if (quad) speed = speed.map((_, i) => (lined(i) ? 1 : 0))
    else {
      // Wings end in gables: a short edge between two long parallel ones.
      const cross = (a: number, b: number) => E.tx[a] * E.tz[b] - E.tz[a] * E.tx[b], dot = (a: number, b: number) => E.tx[a] * E.tx[b] + E.tz[a] * E.tz[b]
      let base = 0
      for (const r of p.rings) {
        const n = r.length / 2
        for (let k = 0; k < n; k++) {
          const i = base + k, a = base + (k + n - 1) % n, b = base + (k + 1) % n
          if (cross(a, i) > 0.7 && cross(i, b) > 0.7 && dot(a, b) < -0.8 && E.l[i] < 14 && E.l[i] < Math.min(E.l[a], E.l[b]) * 1.4 && speed[a] === 1) speed[i] = 0
        }
        base += n
      }
    }
    if (shape === 'halfhip') later = new Array<number>(E.n).fill(1)
  } else if (shape === 'shed') {
    if (!quad || E.n !== 4) return null
    // Falls away from the street
    let low = -1
    for (let i = 0; i < 4; i++) if (lined(i) && (low < 0 || (street[low] && !street[i]))) low = i
    speed = speed.map((_, i) => (i === low ? 1 : 0))
  } else if (shape !== 'pagoda') {
    // Houses in a row: the roof runs on over the party walls.
    const open = party.map((b) => !b)
    if (open.filter(Boolean).length >= 1 && anyParty) speed = open.map((b) => (b ? 1 : 0))
  }
  if (!speed.some(Boolean)) speed.fill(1)
  // Gentle bends keep one slope, otherwise their faces tear apart.
  let base = 0
  for (const r of p.rings) {
    const n = r.length / 2
    for (let k = 0; k < n * 2; k++) { const i = base + k % n, j = base + (k + 1) % n; if (E.tx[i] * E.tx[j] + E.tz[i] * E.tz[j] > 0.82 && speed[i] !== speed[j]) speed[i] = speed[j] = E.l[i] > E.l[j] ? speed[i] : speed[j] }
    base += n
  }
  if (fancy && front && quad && !speed[front.edge]) gable = { side: front, style }
  if (shape === 'gable' && style === 'parapet' && front && quad && !speed[front.edge]) { speed[front.edge] = 1; cornice ||= 1 }

  /* overhang */
  const region = regionOf(p), alp = region === 'de-by' && p.hood === 'villa', monsoon = region === 'in-ka' || p.windowId.startsWith('in-goa') || region === 'th-cm'
  let pitch = Math.max(8, Math.min(68, p.look.pitch * (0.92 + p.rand(211) * 0.16)))
  if (alp) pitch = 21 + p.rand(211) * 6
  if (monsoon) pitch = Math.max(pitch, 28)
  if (p.area < 34) pitch = Math.min(pitch, 32)
  const tight = speed.some((v, i) => v && party[i]) || p.area < 14
  let over = tight || cornice || shape === 'mansard' ? 0 : p.hood === 'villa' ? 0.45 + p.rand(212) * 0.25 : p.hood === 'old' ? 0.22 : 0.32
  if (shape === 'pagoda') over = 0.75 + Math.min(0.5, p.box.hw * 0.08)
  if (p.code === 'jp' && !tight) over = 0.55
  if (!tight && !cornice && (alp || monsoon)) over = alp ? 1.15 : 0.85
  const verge = gable || tight ? 0 : alp ? 1 : region === 'cn-jn' || region === 'cn-gd' ? 0 : Math.min(0.32, over * 0.6)

  for (const [o, g, sp] of [[over, verge, speed], [0, 0, speed], [0, 0, speed.map(() => 1)]] as [number, number, number[]][]) {
    const rings = o || g ? grow(p.rings, E, sp.map((s, i) => (s ? o : party[i] ? 0 : g))) : p.rings
    if (!rings) continue
    let faces = skeleton(rings, sp)
    if (!faces) continue
    let T = 0
    for (const f of faces) for (let i = 2; i < f.pts.length; i += 3) T = Math.max(T, f.pts[i])
    const lift = tight || o === 0 ? 0.04 : 0.17, steep = Math.tan(pitch * DEG)
    // The roof may take less than half the height and must leave a storey standing.
    const room = Math.min(H * (H < 6 ? 0.55 : 0.46), H - 2.3) - lift, cap = shape === 'pagoda' ? 7 : p.hood === 'old' ? 7.5 : 6.2
    if (room < 0.5) return null
    let rise: number[]
    if (shape === 'mansard') {
      const h1 = Math.min(3, room * 0.8), d1 = h1 / Math.tan(72 * DEG)
      if (T < d1 + 0.6) rise = plain(T, steep, Math.min(room, cap))
      else { const h2 = Math.min((T - d1) * Math.tan(19 * DEG), room - h1, 1.5); rise = [0, 0, d1, h1, d1 + h2 / Math.tan(19 * DEG), h1 + h2]; if (rise[4] < T - 0.05) rise.push(T, h1 + h2 + 0.02) }
    } else if (shape === 'barrel') {
      const h = Math.min(T, room, T * 0.55), n = 6
      rise = [0, 0]
      for (let k = 1; k <= n; k++) { const a = (1 - k / n) * Math.PI / 2, a0 = Math.PI / 2; rise.push(T * (1 - Math.sin(a) / Math.sin(a0)), h * Math.cos(a)) }
    } else if (shape === 'pagoda') {
      // Hollow slopes: flat at the eaves, steep below the ridge.
      const h = Math.min(room, cap, T * steep), n = 5
      rise = [0, 0]
      for (let k = 1; k <= n; k++) { const t = k / n; rise.push(T * t, h * (0.55 * t + 0.45 * t * t)) }
    } else if (shape === 'shed') rise = [0, 0, T, Math.min(room, T * Math.min(steep, 0.26))]
    else rise = plain(T, steep, Math.min(room, cap))
    function plain(T: number, k: number, max: number): number[] {
      if (T * k <= max) return p.look.pitch > 38 && T > 2.4 && p.hood !== 'works' ? [0, 0, 0.7, 0.7 * k * 0.72, T, T * k * 0.985] : [0, 0, T, T * k]
      // Too deep for one roof: gables get flatter, hips stop at a flat top.
      const least = Math.tan(24 * DEG)
      if (sp.some((s) => !s) && !anyParty) return [0, 0, T, max]
      const q = Math.max(k * 0.8, least), d = max / q
      return d < T * 0.8 ? [0, 0, d, max, T, max + 0.03] : [0, 0, T, max]
    }
    const peak = riseAt(rise, T)
    let cut: number | undefined
    if (later && T > 1.5) {
      // A change of slope a hair away from it will do as well
      const near = rise.find((v, i) => i % 2 === 0 && Math.abs(v - T * 0.58) < 0.06), t = near ?? T * 0.58, half = skeleton(rings, sp, { t, speed: later })
      if (half) { faces = half; cut = t; if (near === undefined) rise = insert(rise, t) }
    }
    // Ornate gables stand higher than the ridge
    return { faces, speed: sp, over: o, verge: g, rings, lift, rise, cut, gable: gable && !sp[gable.side.edge] ? gable : null, top: peak + lift + (gable ? 0.55 : 0) }
  }
  return null
}
const insert = (rise: number[], t: number) => { const h = riseAt(rise, t), o: number[] = []; let put = false; for (let i = 0; i < rise.length; i += 2) { if (!put && rise[i] > t + 1e-3) { o.push(t, h); put = true } o.push(rise[i], rise[i + 1]) } return o }

/** Move every edge outwards by its own distance; null when that would turn an edge round. */
function grow(rings: Ring[], E: ReturnType<typeof edgesOf>, d: number[]): Ring[] | null {
  const out: Ring[] = []
  let base = 0
  for (const r of rings) {
    const n = r.length / 2, o: Ring = []
    for (let k = 0; k < n; k++) {
      const i = base + (k + n - 1) % n, j = base + k, ax = E.tz[i], az = -E.tx[i], bx = E.tz[j], bz = -E.tx[j], det = ax * bz - az * bx
      if (Math.abs(det) < 0.05) { const m = Math.max(d[i], d[j]); o.push(r[k * 2] + bx * m, r[k * 2 + 1] + bz * m) }
      else o.push(r[k * 2] + (d[i] * bz - d[j] * az) / det, r[k * 2 + 1] + (ax * d[j] - bx * d[i]) / det)
    }
    for (let k = 0; k < n; k++) { const j = (k + 1) % n, e = base + k; if ((o[j * 2] - o[k * 2]) * E.tx[e] + (o[j * 2 + 1] - o[k * 2 + 1]) * E.tz[e] < 0.05) return null }
    out.push(o)
    base += n
  }
  return out
}

/** Height of the roof surface above a point of the plan. */
export function roofAt(p: Plot, r: RoofPlan, x: number, z: number): number {
  const s = r.slopes
  if (!s) return r.eaves + (r.parapet > 0.2 ? 0 : r.parapet)
  for (const f of s.faces) {
    if (!s.speed[f.edge]) continue
    const ring: number[] = []
    for (let i = 0; i < f.pts.length; i += 3) ring.push(f.pts[i], f.pts[i + 1])
    if (!inRing(ring, x, z)) continue
    const ax = f.pts[0], az = f.pts[1], dx = f.pts[3] - ax, dz = f.pts[4] - az, l = Math.hypot(dx, dz)
    return r.eaves + s.lift + riseAt(s.rise, Math.abs((x - ax) * dz - (z - az) * dx) / l)
  }
  return inPoly(p.rings, x, z) ? r.eaves + s.lift : 0
}

/** Keep the part of a polygon (x, z, t triples) with t between lo and hi. */
function band(pts: number[], lo: number, hi: number): number[] {
  const cut = (src: number[], lim: number, below: boolean) => {
    const o: number[] = [], n = src.length
    for (let i = 0; i < n; i += 3) {
      const j = (i + 3) % n, a = src[i + 2], b = src[j + 2], ina = below ? a <= lim + 1e-6 : a >= lim - 1e-6, inb = below ? b <= lim + 1e-6 : b >= lim - 1e-6
      if (ina) o.push(src[i], src[i + 1], a)
      if (ina !== inb) { const k = (lim - a) / (b - a); if (k > 1e-6 && k < 1 - 1e-6) o.push(src[i] + (src[j] - src[i]) * k, src[i + 1] + (src[j + 1] - src[i + 1]) * k, lim) }
    }
    return o
  }
  const o = cut(pts, lo, false)
  return o.length < 9 ? [] : cut(o, hi, true)
}

export function buildRoof(out: FacadeBuilder, p: Plot, r: RoofPlan): void {
  const pen = new Pen(out, p.seed, p.min)
  if (p.min > 2) pen.deck(dim({ c: p.wall.color, skin: Skin.Top, l: p.wall.surface }, 0.7), p.rings, p.min, false)
  if (r.slopes) slopes(pen, p, r, r.slopes)
  else flat(pen, p, r)
  // Seen from afar as well, so not left to dress
  const t = siteOf(out, p, r)
  rooftop(t)
  if (p.area >= 20) crown(t)
}

/* ---- flat ---- */
function flat(pen: Pen, p: Plot, r: RoofPlan) {
  const st = styleOf(p), wall: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }, top = r.eaves + r.parapet, near = !!r.front
  // Tile colours are for tiles; felt and gravel are grey.
  const own = felted(p), deck: Paint = { c: own ? p.roof.color : [0.2, 0.195, 0.185], skin: Skin.Top, l: own ? p.roof.surface : p.surface('roof-flat') }
  for (const s of r.sides) pen.frame(s.x, s.z, s.sx, s.sz, s.u).box(wall, 0, s.l, r.eaves, top, 0, 0, F.Front)
  // From the street nobody sees the inside of a parapet, but tall neighbours look down on it.
  const th = 0.26, inner = near && r.parapet > 0.2 && p.box.hw > 1.2 ? inset(p.rings, th) : null
  if (inner) {
    for (const g of inner) for (let i = 0; i < g.length; i += 2) { const j = (i + 2) % g.length; pen.poly(st.concrete, [g[i], r.eaves, g[i + 1], g[j], r.eaves, g[j + 1], g[j], top, g[j + 1], g[i], top, g[i + 1]]) }
    pen.deck(deck, inner, r.eaves)
  } else pen.deck(deck, p.rings, top)
  const plain = p.hood === 'works' || p.area < 34 || (p.kind >= 0 && (p.kind & 1) === 1), cap = plain ? st.gutter : st.stone, lip = plain ? 0.03 : 0.05, h = plain ? 0.07 : 0.09
  const section = inner ? [-th - 0.03, h - 0.02, lip, h, lip, -0.02, 0, -0.02] : [-0.12, h, lip, h, lip, -0.03, 0, -0.03]
  // One loop of coping per ring, turning the corners
  let base = 0
  for (const g of p.rings) {
    const n = g.length / 2, mine = r.sides.filter((s) => s.edge >= base && s.edge < base + n).sort((a, b) => b.edge - a.edge)
    if (mine.length > 2 && !(r.cornice && near && base === 0 && r.parapet < 0.2)) pen.sweep(cap, pathOf(mine, mine.length === n), top, section, mine.length !== n, mine.length !== n)
    base += n
  }
  if (r.shape === 'dome') domeOn(pen, p, r.eaves, p.height - r.eaves)
  if (r.shape === 'sawtooth') teeth(pen, p, r.eaves, p.height - top)
}
/** Outline moved inwards by d, or null when it is too thin for that. */
export function inset(rings: Ring[], d: number): Ring[] | null {
  const out: Ring[] = []
  for (const g of rings) {
    const o: Ring = []
    for (const c of mitres(g)) o.push(c.x - c.mx * d, c.z - c.mz * d)
    for (let i = 0; i < g.length; i += 2) { const j = (i + 2) % g.length; if ((o[j] - o[i]) * (g[j] - g[i]) + (o[j + 1] - o[i + 1]) * (g[j + 1] - g[i + 1]) <= 0) return null }
    out.push(o)
  }
  return out
}

/* ---- sloping ---- */
function slopes(pen: Pen, p: Plot, r: RoofPlan, s: Slopes) {
  const st = styleOf(p), E = r.eaves, base = E + s.lift, near = !!r.front, byEdge: (Side | undefined)[] = []
  for (const q of r.sides) byEdge[q.edge] = q
  const wall: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }, tile: Paint = { c: p.roof.color, skin: Skin.Roof, l: p.roof.surface }
  const own = felted(p), felt: Paint = { c: own ? p.roof.color : [0.17, 0.17, 0.165], skin: Skin.Roof, l: own ? p.roof.surface : p.surface('roof-flat') }
  const zinc = p.surface('fr-zinc'), upper: Paint = r.shape === 'mansard' ? { c: st.lead.c, skin: Skin.Roof, l: zinc >= 0 ? zinc : p.surface('metal-painted') } : tile
  const y = (t: number) => base + riseAt(s.rise, t), rounded = r.shape === 'barrel'

  for (const f of s.faces) {
    const q = byEdge[f.edge], P = f.pts, ax = P[0], az = P[1], el = Math.hypot(P[3] - ax, P[4] - az) || 1, sx = (P[3] - ax) / el, sz = (P[4] - az) / el
    const slope = s.speed[f.edge] > 0
    /* the covering, one strip for each change of slope */
    if (slope || r.shape === 'halfhip') {
      let run = 0
      for (let k = 0; k + 3 < s.rise.length; k += 2) {
        const t0 = s.rise[k], t1 = s.rise[k + 2], h0 = s.rise[k + 1], h1 = s.rise[k + 3], len = Math.hypot(t1 - t0, h1 - h0)
        if (!slope && t0 < (s.cut ?? s.rise[2]) - 1e-3) { run += len; continue }
        const b = k === 0 && s.rise.length === 4 ? P : band(P, t0, t1)
        if (b.length >= 9) strip(pen, !rounded && h1 - h0 < (t1 - t0) * 0.06 ? felt : k > 0 ? upper : tile, b, ax, az, sx, sz, t0, h0, h1, t1, base, run, rounded ? s.rise : null, r.shape === 'pagoda' && k === 0 ? el : 0)
        run += len
      }
    }
    if (!slope) gableWall(pen, p, r, s, f, q, wall, st, y)
    else if (q && !q.party) eave(pen, r, s, q, st, wall, near)
    else if (q) pen.frame(q.x, q.z, q.sx, q.sz, q.u).box(wall, 0, q.l, E, base, 0, 0, F.Front)
  }
  if (!rounded) ridges(pen, p, s, near, tile, y)
}

/** One plane of roof covering. */
function strip(pen: Pen, paint: Paint, b: number[], ax: number, az: number, sx: number, sz: number, t0: number, h0: number, h1: number, t1: number, base: number, run: number, round: number[] | null, sweep: number) {
  // The eave runs left to right as seen from outside, so this points up the slope.
  const w: number[] = [], k = (h1 - h0) / (t1 - t0 || 1), inx = sz, inz = -sx
  for (let i = 0; i < b.length; i += 3) w.push(b[i], base + h0 + (b[i + 2] - t0) * k, b[i + 1])
  if (sweep) return swept(pen, paint, b, ax, az, sx, sz, base, k, sweep)
  const n = w.length / 3, l = Math.hypot(1, k), i0 = pen.out.count
  const slopeAt = (t: number) => { if (!round) return k; let a = k, c = k; for (let i = 0; i + 3 < round.length; i += 2) { const q = (round[i + 3] - round[i + 1]) / (round[i + 2] - round[i] || 1); if (Math.abs(round[i + 2] - t) < 1e-3) a = q; if (Math.abs(round[i] - t) < 1e-3) c = q } return t <= 1e-3 ? c : (a + c) / 2 }
  const flat: number[] = []
  for (let i = 0; i < n; i++) {
    const x = w[i * 3], yy = w[i * 3 + 1], z = w[i * 3 + 2], q = slopeAt(b[i * 3 + 2]), nl = Math.hypot(1, q), u = (x - ax) * sx + (z - az) * sz, v = run + (b[i * 3 + 2] - t0) * l
    pen.out.vert(x, yy, z, (-inx * q) / nl, 1 / nl, (-inz * q) / nl, paint.c)
    pen.out.meta(u, v, 1, 99, paint.skin, pen.seed, paint.l)
    flat.push(u, v)
  }
  pen.tris(flat, i0)
}
/** The lowest strip of an East Asian roof: corners turn up. */
function swept(pen: Pen, paint: Paint, b: number[], ax: number, az: number, sx: number, sz: number, base: number, k: number, el: number) {
  const n = b.length / 3, S = (i: number) => (b[i * 3] - ax) * sx + (b[i * 3 + 1] - az) * sz, T = (i: number) => b[i * 3 + 2], inx = sz, inz = -sx
  let top = 0
  for (let i = 0; i < n; i++) top = Math.max(top, T(i))
  let l = Infinity, r = -Infinity
  for (let i = 0; i < n; i++) if (T(i) > top - 1e-3) { l = Math.min(l, S(i)); r = Math.max(r, S(i)) }
  if (top < 1e-3 || l > r) return
  const cols = 9, i0 = pen.out.count, reach = Math.min(2.4, el * 0.42), up = 0.16 + Math.min(0.42, el * 0.045)
  const cu = (s: number) => { const d = Math.min(s, el - s); return d >= reach ? 0 : up * (1 - Math.max(0, d) / reach) ** 2 }
  const N = Math.hypot(1, k)
  for (let c = 0; c < cols; c++) {
    // Columns crowd towards the corners, where the curve is.
    const q = c / (cols - 1), e = 0.5 - 0.5 * Math.cos(q * Math.PI)
    for (const [s, t, h] of [[el * e, 0, cu(el * e)], [l + (r - l) * e, top, 0]]) {
      pen.out.vert(ax + sx * s + inx * t, base + t * k + h, az + sz * s + inz * t, (-inx * k) / N, 1 / N, (-inz * k) / N, paint.c)
      pen.out.meta(s, t * N, 1, 99, paint.skin, pen.seed, paint.l)
    }
  }
  for (let c = 0; c + 1 < cols; c++) { const a = i0 + c * 2; pen.out.i.push(a, a + 2, a + 3, a, a + 3, a + 1) }
  // Edge of the tiles and the boards under them, following the curve
  const edge = dim(trim(paint.c), 0.8), under = trim([0.16, 0.07, 0.045])
  pen.within(ax, az, sx, sz, () => {
    for (let c = 0; c + 1 < cols; c++) {
      const a = el * (0.5 - 0.5 * Math.cos((c / (cols - 1)) * Math.PI)), d = el * (0.5 - 0.5 * Math.cos(((c + 1) / (cols - 1)) * Math.PI)), ya = base + cu(a), yd = base + cu(d)
      pen.face(edge, [a, ya - 0.13, 0, d, yd - 0.13, 0, d, yd, 0, a, ya, 0])
    }
    const back = Math.min(top, 1.3, el * 0.3)
    pen.face(under, [back * 0.9, base - 0.12 + back * k * 0.2, -back, el - back * 0.9, base - 0.12 + back * k * 0.2, -back, el * 0.8, base - 0.12, 0, el * 0.2, base - 0.12, 0])
    for (const q of [0, 1]) { const m = (v: number) => (q ? el - v : v), pts = [m(back * 0.9), base - 0.12 + back * k * 0.2, -back, m(el * 0.2), base - 0.12, 0, m(0), base + cu(0) - 0.13, 0]; pen.face(under, q ? [pts[0], pts[1], pts[2], pts[6], pts[7], pts[8], pts[3], pts[4], pts[5]] : pts) }
  })
}

/** Wall between the eaves and the roof, with whatever closes it on top. */
function gableWall(pen: Pen, p: Plot, r: RoofPlan, s: Slopes, f: Face, q: Side | undefined, wall: Paint, st: Style, y: (t: number) => number) {
  if (!q) return
  pen.frame(q.x, q.z, q.sx, q.sz, q.u)
  /** Outline of an upright face as s, y pairs with a corner at every change of slope */
  const trace = (P: number[], from: number) => {
    const o: number[] = [], n = P.length
    for (let i = from; i < n; i += 3) {
      const j = (i + 3) % n, a = P[i + 2], b = P[j + 2], put = (m: number, t: number) => o.push(pen.S(P[i] + (P[j] - P[i]) * m, P[i + 1] + (P[j + 1] - P[i + 1]) * m), y(t))
      put(0, a)
      const cuts: number[] = []
      for (let k = 2; k + 1 < s.rise.length; k += 2) { const t = s.rise[k]; if (t > Math.min(a, b) + 1e-3 && t < Math.max(a, b) - 1e-3) cuts.push(t) }
      if (a > b) cuts.reverse()
      for (const t of cuts) put((t - a) / (b - a), t)
    }
    return o
  }
  const E = r.eaves, foot = y(s.over), whole = r.shape === 'halfhip' ? band(f.pts, 0, s.cut ?? s.rise[2]) : f.pts
  if (whole.length < 9) return
  /** Where the roof meets the plane of the gable, from right to left */
  const line = [...trace(whole, 3), pen.S(f.pts[0], f.pts[1]), y(0)]
  // The high side of a lean-to starts with an upright edge, which wants no board.
  while (line.length > 4 && Math.abs(line[0] - line[2]) < 0.2 * Math.abs(line[1] - line[3])) line.splice(0, 2)
  while (line.length > 4 && Math.abs(line[line.length - 2] - line[line.length - 4]) < 0.2 * Math.abs(line[line.length - 1] - line[line.length - 3])) line.length -= 2
  if (s.gable?.side.edge === f.edge) { ornate(pen, p, st, s.gable.style, q.l, E, line); return }
  if (foot - E > 0.005) pen.box(wall, 0, q.l, E, foot, 0, 0, F.Front)
  const above = trace(s.over > 0 ? band(whole, s.over, 1e9) : whole, 0)
  if (above.length < 6) return
  const twin = (p.code === 'cn' && (p.hood === 'old' || p.hood === 'row') && (regionOf(p) === 'cn-jn' && p.rand(222) < 0.6 || regionOf(p) === 'cn-gd' && p.rand(222) < 0.5)) && r.shape === 'gable' && q.l > 5 && q.l < 18 && s.verge === 0
  if (twin && line.length === 6) { fireWall({ pen, p, wall }, q.l, E, line, regionOf(p) === 'cn-gd'); return }
  pen.plate(wall, above)
  if (q.party) {
    // Walls between houses run up past the tiles, under stone or sheet metal
    if (r.front && q.l > 3) pen.capping(p.code === 'gb' || p.code === 'it' || p.code === 'es' ? st.stone : dim(st.lead, 0.8), p.code === 'gb' ? line.map((v, i) => (i % 2 ? v + 0.12 : v)) : line, 0.07, -0.2, 0.025, -0.2, 0, false)
    return
  }
  const hole: number[] = []
  attic(pen, p, q, st, E, line, hole)
  if (r.front && q.wall!.street < 40 && p.rand(407) < framed(p)) frameGable(pen, trim(beams(p)), E, q.l, line, hole)
  if (r.shape === 'barrel') return
  /* board under the tiles, or a coping when the wall ends flush */
  const th = r.front ? 0.2 : 0.14
  for (let i = 1; i < line.length; i += 2) line[i] -= th * 0.92
  if (s.verge > 0) pen.capping(st.trim, line, th, 0, s.verge, 0, 0, false)
  else pen.capping(st.stone, line, th, -0.24, 0.05, -0.24, 0, false)
}

/** Fascia, soffit and gutter along a horizontal eave. */
function eave(pen: Pen, r: RoofPlan, s: Slopes, q: Side, st: Style, wall: Paint, near: boolean) {
  pen.frame(q.x, q.z, q.sx, q.sz, q.u)
  const E = r.eaves, o = s.over, base = E + s.lift
  if (r.shape === 'pagoda') { pen.box(wall, 0, q.l, E, base + riseAt(s.rise, o), 0, 0, F.Front); return }
  if (o < 0.02) { if (s.lift > 0.005) pen.box(wall, 0, q.l, E, base, 0, 0, F.Front); if (r.cornice && q.front) return }
  // Where the edge meets its neighbours the overhang is mitred; the grown outline knows how.
  const g = grown(s, q)
  const a = pen.S(g[0], g[1]), b = pen.S(g[2], g[3])
  if (o >= 0.02) {
    pen.face(near ? st.trim : dim(st.trim, 0.85), [0, E, 0, q.l, E, 0, b, E, o, a, E, o])
    pen.face(st.trim, [a, E, o, b, E, o, b, base + 0.02, o, a, base + 0.02, o])
  }
  if (!near) return
  /* half-round gutter hanging in front; its pipes are made by dress */
  const G = 0.065, y0 = base - 0.01
  pen.mould(st.gutter, a, b, y0, [o + G * 2, 0, o + G * 1.7, -G * 1.2, o + G, -G * 1.7, o + G * 0.3, -G * 1.2, o, 0])
}
export function downpipe(pen: Pen, paint: Paint, s: number, y: number, o: number, r: { eaves: number }, foot = pen.v0) {
  const R = 0.045, w = 0.075, low = Math.max(foot, 0) + 0.12
  if (r.eaves < 2.2) return
  if (o > 0.14) { pen.pipe(paint, [s, y, o], [s, y - 0.12, o], R); pen.pipe(paint, [s, y - 0.1, o], [s, y - 0.1 - o * 0.8, w], R) }
  const y1 = o > 0.14 ? y - 0.08 - o * 0.8 : y
  pen.pipe(paint, [s, y1, w], [s, low, w], R)
  if (foot < 0.5) pen.pipe(paint, [s, low + 0.03, w], [s, low - 0.09, w + 0.1], R)
  for (let h = low + 1; h < y1 - 0.3; h += 2.2) pen.box(paint, s - R * 1.35, s + R * 1.35, h, h + 0.05, 0, w + R * 1.25, 31)
}
function grown(s: Slopes, q: Side): [number, number, number, number] {
  let e = q.edge
  for (const g of s.rings) { const n = g.length / 2; if (e < n) { const j = (e + 1) % n; return [g[j * 2], g[j * 2 + 1], g[e * 2], g[e * 2 + 1]] } e -= n }
  return [q.x, q.z, q.x + q.sx * q.l, q.z + q.sz * q.l]
}

/** Half-round tiles along every line where two slopes meet and shed water away from each other. */
function ridges(pen: Pen, p: Plot, s: Slopes, near: boolean, tile: Paint, y: (t: number) => number) {
  if (!near && s.faces.length > 8) return
  const seen = new Map<string, { nx: number; nz: number; x: number; z: number }>(), cap = trim([tile.c[0] * 0.86, tile.c[1] * 0.86, tile.c[2] * 0.86]), R = p.area < 34 ? 0.05 : 0.095, sides = near && s.faces.length < 14 ? 6 : 4
  const key = (a: number, b: number, c: number, d: number, e: number, f: number) => { const k = (u: number, v: number, w: number) => `${Math.round(u * 40)},${Math.round(v * 40)},${Math.round(w * 40)}`, m = k(a, b, c), n = k(d, e, f); return m < n ? m + n : n + m }
  for (const f of s.faces) {
    const P = f.pts, n = P.length, l = Math.hypot(P[3] - P[0], P[4] - P[1]) || 1, nx = s.speed[f.edge] ? -(P[4] - P[1]) / l : 0, nz = s.speed[f.edge] ? (P[3] - P[0]) / l : 0
    let mx = 0, mz = 0
    for (let i = 0; i < n; i += 3) { mx += P[i] / (n / 3); mz += P[i + 1] / (n / 3) }
    for (let i = 3; i < n; i += 3) {
      const j = (i + 3) % n, k = key(P[i], P[i + 1], P[i + 2], P[j], P[j + 1], P[j + 2]), o = seen.get(k)
      if (!o) { seen.set(k, { nx, nz, x: mx, z: mz }); continue }
      if (!(nx || nz) || !(o.nx || o.nz)) continue
      // A roof that merely bends is tiled right across
      if (nx * o.nx + nz * o.nz > 0.9) continue
      // Convex when each slope falls away from the other
      if ((o.x - mx) * nx + (o.z - mz) * nz > -0.01) continue
      const cuts = [P[i + 2], ...s.rise.filter((_, q) => q % 2 === 0).filter((t) => t > Math.min(P[i + 2], P[j + 2]) + 0.01 && t < Math.max(P[i + 2], P[j + 2]) - 0.01), P[j + 2]]
      if (P[i + 2] > P[j + 2]) cuts.sort((a, b) => b - a)
      else cuts.sort((a, b) => a - b)
      const at = (t: number) => { const d = P[j + 2] - P[i + 2], m = Math.abs(d) < 1e-6 ? 0 : (t - P[i + 2]) / d; return [P[i] + (P[j] - P[i]) * m, y(t) + 0.01, P[i + 1] + (P[j + 1] - P[i + 1]) * m] }
      if (cuts.length === 2) { const a = at(P[i + 2]); pen.rod(cap, a[0], a[1], a[2], P[j], y(P[j + 2]) + 0.01, P[j + 1], R, sides, R, true) }
      else for (let q = 0; q + 1 < cuts.length; q++) { const a = at(cuts[q]), b = at(cuts[q + 1]); pen.rod(cap, a[0], a[1], a[2], b[0], b[1], b[2], R, sides) }
    }
  }
}
