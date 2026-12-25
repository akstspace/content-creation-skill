import type { Plot } from '../plot'
import { riseAt, roofAt, runAt, type Slopes } from '../roofs'
import { Skin, inPoly, inRing, type RGB } from '../shapes'
import { plants } from './plants'
import { dice, odds, on, type Site } from './front'
import { hoist } from './gables'
import { F, Pen, dim, glass, metal, trim, wallOf, type Paint } from './pen'
import type { Side } from './runs'
import { regional, ridgeEnds, roofFrames, towerTop } from './skyline'
import { dish } from './windows'

/** Everything on a roof that shows against the sky or from across the street. */
export function rooftop(t: Site) {
  const { p, r } = t
  if (p.area < 30) return
  if (r.slopes) { dormers(t, r.slopes); chimneys(t); slopeThings(t, r.slopes); ridgeEnds(t) }
  // Tall blocks end in plant rooms, masts and cranes instead of what people keep on a roof.
  else if (r.shape === 'flat' && !(p.min < 60 && p.height > 27 && p.area > 170 && (p.hood === 'biz' || p.height > 45) && towerTop(t))) { deckThings(t); chimneys(t); roofFrames(t) }
  regional(t)
}
/** Aerials, dishes and pots of green. */
export function oddments(t: Site) {
  const { p, r, pen, st, x } = t, mess = x.clutter ?? 0, f = t.main, y = r.eaves
  if (p.min > 2.5 || p.area < 45) return
  if (p.height < 30 && p.rand(633) < 0.12 + mess * 0.7 && r.shape !== 'pagoda' && r.shape !== 'dome') { const m = r.front!, d = Math.min(3, p.box.hw), a = m.x + m.sx * m.l * 0.35 + m.sz * d, b = m.z + m.sz * m.l * 0.35 - m.sx * d, h = r.slopes ? roofAt(p, r, a, b) : y; if (h > 0 && inPoly(p.rings, a, b)) aerial(t, a, b, h - 0.1) }
  if (!f || r.slopes || r.shape !== 'flat') return
  on(t, f)
  if (r.parapet > 0.2 && p.rand(634) < mess * 0.5) { const s = 0.8 + p.rand(635) * Math.max(0.1, f.q.l - 1.6), top = y + r.parapet + 0.55; pen.pipe(st.iron, [s, y, -0.45], [s, top - 0.1, -0.45], 0.022, 5); dish(t, s, top, -0.45, 0.36, -0.4 - p.rand(636)) }
  if (odds(t, 'green', 653)) for (let a = 0.6, k = 0; a + 1.5 < f.q.l && k < 4; a += 2.1, k++) if (p.rand(660 + k) < 0.7) plants(t, a, a + 1.6, y + Math.max(0, r.parapet - 0.25), -0.55, p.rand(670 + k))
}

/* ---- chimneys ---- */
const FLUE = metal([0.012, 0.012, 0.012])

/** Stack with a corbelled head and clay pots, standing upright through the roof from y0 to y1. */
function stack(t: Site, x: number, z: number, ux: number, uz: number, w: number, d: number, y0: number, y1: number, pots: number, brick: Paint) {
  const { pen, st, p } = t, far = !t.r.front
  pen.within(x, z, ux, uz, () => {
    const side = F.Front | F.Back | F.Sides
    pen.box(brick, -w / 2, w / 2, y0, y1 - 0.28, -d / 2, d / 2, side)
    if (far) { pen.box(brick, -w / 2, w / 2, y1 - 0.28, y1, -d / 2, d / 2, side | F.Top); return }
    // Two courses stepping out, then a weathered slab
    pen.box(brick, -w / 2 - 0.035, w / 2 + 0.035, y1 - 0.28, y1 - 0.17, -d / 2 - 0.035, d / 2 + 0.035, side | F.Bottom)
    pen.box(brick, -w / 2 - 0.07, w / 2 + 0.07, y1 - 0.17, y1 - 0.07, -d / 2 - 0.07, d / 2 + 0.07, side | F.Bottom)
    pen.box(st.concrete, -w / 2 - 0.05, w / 2 + 0.05, y1 - 0.07, y1, -d / 2 - 0.05, d / 2 + 0.05, side | F.Top)
    // Lead flashing where it meets the tiles
    pen.box(st.lead, -w / 2 - 0.02, w / 2 + 0.02, y0, y0 + 0.75, -d / 2 - 0.02, d / 2 + 0.02, side)
    const clay = p.code === 'gb' && p.rand(601) < 0.4 ? trim([0.62, 0.5, 0.33]) : trim([0.42, 0.16, 0.08])
    if (t.region === 'it-ve') {
      // Venice: a cone standing on its head, against sparks
      pen.lathe(brick, x, z, y1, [w * 0.32, 0, w * 0.34, 0.35, w * 0.72, 1.05, w * 0.72, 1.2, w * 0.3, 1.28, 0, 1.28], 10)
      return
    }
    if (['it', 'es', 'gr', 'tr', 'br', 'mx'].includes(p.code) && pots) {
      // Smoke leaves at the sides under a little roof of tiles
      const a = w / 2, b = d / 2, tile: Paint = trim([0.36, 0.14, 0.07]), n = w > 0.8 ? 3 : 2
      for (let i = 0; i < n; i++) for (const m of [-1, 1]) { const s = -a + 0.08 + (i / (n - 1)) * (w - 0.16); pen.box(brick, s - 0.07, s + 0.07, y1, y1 + 0.24, m * (b - 0.07) - 0.07, m * (b - 0.07) + 0.07, side) }
      pen.box(FLUE, -a + 0.1, a - 0.1, y1, y1 + 0.24, 0, 0, F.Front | F.Back)
      const y = y1 + 0.24; pen.face(tile, [-a - 0.08, y, b + 0.1, a + 0.08, y, b + 0.1, a + 0.08, y + 0.24, 0, -a - 0.08, y + 0.24, 0]); pen.face(tile, [a + 0.08, y, -b - 0.1, -a - 0.08, y, -b - 0.1, -a - 0.08, y + 0.24, 0, a + 0.08, y + 0.24, 0])
      for (const m of [1, -1]) pen.side(m * (a + 0.08), 0, m > 0, () => pen.plate(brick, [-b - 0.1, y, b + 0.1, y, 0, y + 0.24]))
      return
    }
    if (p.code === 'jp') return
    for (let i = 0; i < pots; i++) {
      const s = pots > 1 ? -w / 2 + 0.16 + ((w - 0.32) * i) / (pots - 1) : 0, h = 0.32 + p.rand(610 + i) * 0.28, q = p.rand(616 + i)
      pen.lathe(clay, pen.X(s, 0), pen.Z(s, 0), y1 - 0.01, [0.125, 0, 0.095, h - 0.06, 0.13, h, 0, h - 0.02], 6)
      // One in four wears a cowl of sheet metal
      if (q < 0.25 && p.code !== 'nl') pen.lathe(t.st.lead, pen.X(s, 0), pen.Z(s, 0), y1 + h - 0.02, [0.07, 0, 0.07, 0.16, 0.17, 0.17, 0.02, 0.3], 6)
    }
  })
}
function chimneys(t: Site) {
  const { p, r } = t, H = p.height - p.min
  if (H < 4 || p.min > 2.5 || !odds(t, 'chimney', 600)) return
  const front = r.front ?? r.sides.reduce((a, b) => (a.l > b.l ? a : b)), brickName = p.code === 'gb' ? 'gb-stock' : p.code === 'nl' || p.code === 'us' ? 'brick-red' : p.code === 'de' ? 'brick-red' : '', own = /brick|stock/.test(p.look.walls[0]?.[0].surface ?? ''), l = brickName ? p.surface(brickName) : -1
  const c: RGB = p.code === 'fr' ? [0.42, 0.3, 0.2] : p.code === 'gb' ? [0.33, 0.24, 0.14] : p.code === 'it' || p.code === 'tr' ? [0.5, 0.36, 0.24] : [0.24, 0.1, 0.065], brick: Paint = own || l < 0 && p.code !== 'fr' && p.code !== 'it' ? { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface } : wallOf(c, l >= 0 ? l : p.surface('brick-buff') >= 0 && p.code === 'fr' ? p.surface('brick-buff') : p.surface('stucco'))
  const { sx, sz, l: L } = front, ix = sz, iz = -sx, depth = p.area / Math.max(3, L)
  const spots: [number, number, number, number, number][] = [] // x, z, width across the street, depth, pots
  /** A point s along the front and d behind it */
  const at = (s: number, d: number): [number, number] => [front.x + sx * s + ix * d, front.z + sz * s + iz * d]
  const terraced = r.sides.some((s) => s.party && s.l > 3)
  if (p.code === 'fr' && p.hood === 'old' || p.code === 'gb' && terraced && H > 7) {
    // Broad stacks on the party walls carry the flues of every floor
    const wide = p.code === 'fr' ? Math.min(3.2, depth * 0.26) : Math.min(1.5, depth * 0.18), n = p.code === 'fr' && depth > 9 ? 2 : 1
    for (const s of L > 11 || p.code === 'fr' ? [0.3, L - 0.3] : [p.rand(602) < 0.5 ? 0.3 : L - 0.3]) for (let k = 0; k < n; k++) { const q = at(s, depth * (n === 2 ? 0.3 + k * 0.42 : 0.42)); spots.push([q[0], q[1], 0.42, wide, Math.max(2, Math.round(wide / 0.5))]) }
  } else if (r.slopes) {
    // On or beside the ridge
    let top = 0
    const high: [number, number][] = []
    for (const f of r.slopes.faces) for (let i = 0; i < f.pts.length; i += 3) { if (f.pts[i + 2] > top + 0.05) { top = f.pts[i + 2]; high.length = 0 } if (f.pts[i + 2] > top - 0.05) high.push([f.pts[i], f.pts[i + 1]]) }
    if (!high.length) return
    const a = high[0], b = high.reduce((m, q) => (Math.hypot(q[0] - a[0], q[1] - a[1]) > Math.hypot(m[0] - a[0], m[1] - a[1]) ? q : m), a), e = Math.hypot(b[0] - a[0], b[1] - a[1]), k = e < 1.5 ? 0.5 : p.rand(602) < 0.5 ? Math.min(0.5, 1.1 / e) : 1 - Math.min(0.5, 1.1 / e), off = r.shape === 'gable' && !r.slopes.gable ? 0 : 0.5
    spots.push([a[0] + (b[0] - a[0]) * k + ix * off, a[1] + (b[1] - a[1]) * k + iz * off, 0.55, p.hood === 'villa' || p.hood === 'row' ? 0.8 : 1, p.code === 'us' ? 1 : 2])
    if (r.slopes.gable && depth > 9) { const q = at(p.rand(603) < 0.5 ? 0.35 : L - 0.35, depth * 0.62); spots.push([q[0], q[1], 0.5, 0.9, 2]) }
  } else { const q = at(p.rand(602) < 0.5 ? 0.35 : L - 0.35, Math.min(depth * 0.35, 4)); spots.push([q[0], q[1], 0.5, 1, 2]) }
  for (const [x, z, w, d, pots] of spots) {
    if (!inPoly(p.rings, x, z)) continue
    const base = roofAt(p, r, x, z), y0 = r.slopes ? base - Math.min(0.9, base - r.eaves) - 0.05 : r.eaves
    if (base <= 0) continue
    // Turned so that the broad side faces the neighbours
    stack(t, x, z, ix, iz, d, w, y0, (r.slopes ? Math.max(base + 0.85, Math.min(base + 2.6, p.height + (p.code === 'fr' ? 0.7 : 0.45))) : base + r.parapet + 0.9) + p.rand(604) * 0.35, t.r.front ? Math.min(7, pots) : 0, brick)
  }
}

/* ---- dormers ---- */
function dormers(t: Site, s: Slopes) {
  const { p, r, st, pen } = t, man = r.shape === 'mansard' && s.rise.length > 4
  if (p.min > 2.5 || (!man && !odds(t, 'dormer', 620)) || r.shape === 'pagoda' || r.shape === 'barrel' || !p.openingSize) return
  if (man && p.rand(620) > Math.max(0.75, t.x.dormer ?? 0)) return
  const layer = p.opening(p.windowId), size = p.openingSize(p.windowId)
  if (layer < 0 || size[0] > 2.95) return
  const tile: Paint = { c: p.roof.color, skin: Skin.Roof, l: p.roof.surface }, cheek: Paint = p.code === 'nl' || p.code === 'us' || p.code === 'gb' ? { ...tile, c: dim(tile, 0.92).c } : dim(st.lead, 1.05), base = r.eaves + s.lift
  for (const f of t.fronts) {
    if (!s.speed[f.q.edge] || f.grade === 0) continue
    const face = s.faces.find((g) => g.edge === f.q.edge)
    if (!face) continue
    const ring: number[] = []
    for (let i = 0; i < face.pts.length; i += 3) ring.push(face.pts[i], face.pts[i + 1])
    on(t, f)
    const box = p.code === 'nl' && p.hood !== 'old', T = s.rise[s.rise.length - 2]
    /* one per bay on mansards, fewer on tiled roofs */
    const B = Math.max(1, f.b.bays), list: number[] = [], cell = f.q.run.len / B
    if (box || B < 2) list.push(f.q.l / 2)
    else { const step = man ? (cell < 1.7 ? 2 : 1) : B > 3 ? 2 : B === 3 ? 3 : 1, start = man ? 0 : step === 3 ? 1 : p.rand(621) < 0.5 && B % 2 === 0 ? 0 : B % 2 ? 0 : 1; for (let i = start; i < B; i += step) list.push(f.q.u - (i + 0.5) * cell) }
    for (const c of list) {
      const t0 = man ? 0.16 : Math.min(0.85, s.over + 0.45), yb = base + riseAt(s.rise, t0) + (man ? 0.12 : 0.05), full = man ? s.rise[3] - 0.22 - riseAt(s.rise, t0) : Math.min(1.5, (riseAt(s.rise, T) - riseAt(s.rise, t0)) * 0.72)
      if (full < 0.75) continue
      const h = Math.min(full - 0.12, man ? 2.05 : box ? 1.15 : 1.25), w = box ? Math.min(3.2, f.q.l * 0.55) : Math.min(1.35, h * Math.min(0.95, size[0] / size[1]), man ? cell - 0.7 : 9), W = w / 2 + (box ? 0.1 : 0.15), top = yb + h + 0.1, k1 = runAt(s.rise, top - base), k0 = s.over - t0
      if (w < 0.5 || !Number.isFinite(k1) || k1 - t0 < 0.25 || k1 > T) continue
      // All of it must lie on this slope, clear of hips and neighbours.
      const fits = [[c - W - 0.12, t0], [c + W + 0.12, t0], [c - W - 0.05, k1], [c + W + 0.05, k1]].every(([a, q]) => a > 0.1 && a < f.q.l - 0.1 && inRing(ring, pen.X(a, s.over - q), pen.Z(a, s.over - q)))
      if (!fits) continue
      const o1 = s.over - k1, trimmed = p.code === 'fr' ? st.stone : st.trim
      /* front: frame round the window, whole window rows on a box dormer */
      const m = box ? Math.max(1, Math.round(w / Math.max(1, size[0] * (h / size[1])))) : 1
      pen.box(trimmed, c - W, c + W, base + riseAt(s.rise, t0) - 0.05, yb, 0, k0, F.Front); pen.box(trimmed, c - W, c - w / 2, yb, top, k0 - 0.1, k0, F.Front | F.Right); pen.box(trimmed, c + w / 2, c + W, yb, top, k0 - 0.1, k0, F.Front | F.Left); pen.box(trimmed, c - w / 2, c + w / 2, yb + h, top, k0 - 0.1, k0, F.Front | F.Bottom)
      for (let i = 0; i < m; i++) pen.opening(layer, c - w / 2 + (i / m) * w, c - w / 2 + ((i + 1) / m) * w, yb, yb + h, k0 - 0.05, (p.seed * 5 + c * 0.17 + i * 0.3) % 1)
      pen.box(st.lead, c - W - 0.05, c + W + 0.05, yb - 0.07, yb, k0 - 0.03, k0 + 0.07, F.Shown)
      /* cheeks follow the slope */
      const line: number[] = [k0, base + riseAt(s.rise, t0) - 0.03]
      for (let i = 0; i < s.rise.length; i += 2) if (s.rise[i] > t0 + 0.01 && s.rise[i] < k1 - 0.01) line.push(s.over - s.rise[i], base + s.rise[i + 1] - 0.03)
      line.push(o1, top)
      for (const right of [true, false]) pen.side(c + (right ? W : -W), k0, right, () => { const q: number[] = []; for (let i = 0; i < line.length; i += 2) q.push(right ? k0 - line[i] : line[i], line[i + 1]); q.push(right ? 0 : k0, top); if (!right) { const z: number[] = []; for (let i = q.length - 2; i >= 0; i -= 2) z.push(q[i], q[i + 1]); pen.plate(cheek, z) } else pen.plate(cheek, q) })
      if (p.code === 'nl' && !box && Math.abs(c - f.q.l / 2) < 0.8 && p.rand(623) < (t.x.hoist ?? 0)) hoist(pen, st, c, top + 0.02, k0)
      /* roof */
      const e = 0.1, style = box ? 'flat' : man ? (p.code === 'fr' ? (p.rand(622) < 0.55 ? 'arch' : 'pediment') : p.rand(622) < 0.4 ? 'pediment' : 'flat') : p.code === 'gb' && p.rand(622) < 0.5 ? 'flat' : 'gable'
      const back = (y: number) => { const q = runAt(s.rise, y - base); return s.over - (Number.isFinite(q) ? Math.min(q, T) : T) }
      if (style === 'flat') {
        pen.box(st.lead, c - W - e, c + W + e, top, top + 0.1, back(top + 0.1), k0 + 0.16, F.Front | F.Sides | F.Top | F.Bottom); pen.box(trimmed, c - W - e + 0.02, c + W + e - 0.02, top - 0.1, top, k0, k0 + 0.12, F.Front | F.Sides | F.Bottom)
      } else if (style === 'arch') {
        const R = W + e, H = Math.min(0.42, R * 0.55), arc: number[] = [], n = 7
        for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; arc.push(c + Math.cos(a) * R, top + Math.sin(a) * H) }
        pen.ribbon(st.lead, arc, back(top + H * 0.6), k0 + 0.14); pen.plate(trimmed, arc, k0); pen.capping(trimmed, arc.map((v, i) => (i % 2 ? v - 0.07 : c + (v - c) * 0.93)), 0.07, k0, k0 + 0.13, k0, k0, false)
        pen.box(trimmed, c - R, c + R, top - 0.08, top, k0, k0 + 0.1, F.Shown)
      } else {
        const R = W + e, H = style === 'pediment' ? R * 0.5 : R * Math.min(0.72, Math.tan(p.look.pitch * 0.0175) * 0.85), y = top - 0.02, b0 = back(y), b1 = back(y + H), cover = style === 'pediment' ? st.lead : tile, O = k0 + 0.16
        if (y + H > base + s.rise[s.rise.length - 1] && !man) continue
        pen.face(cover, [c + R, y, O, c + R, y, b0, c, y + H, b1, c, y + H, O]); pen.face(cover, [c - R, y, b0, c - R, y, O, c, y + H, O, c, y + H, b1])
        pen.plate(style === 'pediment' ? trimmed : cheek, [c - R, y, c + R, y, c, y + H], k0)
        pen.capping(trimmed, [c + R, y - 0.09, c, y + H - 0.09, c - R, y - 0.09], 0.09, k0, O, k0, k0, false)
        pen.box(trimmed, c - R + 0.03, c + R - 0.03, y - 0.08, y + 0.01, k0, O - 0.05, F.Shown)
      }
    }
  }
}

/** Roof windows, solar panels, vents and an aerial on tiled roofs. */
function slopeThings(t: Site, s: Slopes) {
  const { p, r, pen, st } = t
  if (r.shape === 'pagoda' || r.shape === 'barrel') return
  const T = s.rise[s.rise.length - 2], base = r.eaves + s.lift, best = [...s.faces].filter((f) => s.speed[f.edge]).map((f) => ({ f, q: r.sides.find((q) => q.edge === f.edge) })).filter((v): v is { f: typeof v.f; q: Side } => !!v.q)
  const solar = odds(t, 'solar', 630), light = p.rand(631) < 0.35, dormer = r.front && p.rand(620) < (t.x.dormer ?? 0)
  for (const { f, q } of best) {
    // Panels like the sun: skip slopes facing away from it.
    if (q.l < 4.5 || r.shape === 'mansard') continue
    const front = q.front, ring: number[] = []
    for (let i = 0; i < f.pts.length; i += 3) ring.push(f.pts[i], f.pts[i + 1])
    pen.frame(q.x, q.z, q.sx, q.sz)
    const patch = (paint: Paint, a: number, b: number, t0: number, t1: number, up: number, rim: Paint | null) => {
      const ok = [[a, t0], [b, t0], [a, t1], [b, t1]].every(([c, d]) => inRing(ring, pen.X(c, s.over - d), pen.Z(c, s.over - d)))
      if (!ok) return false
      const y0 = base + riseAt(s.rise, t0) + up, y1 = base + riseAt(s.rise, t1) + up, o0 = s.over - t0, o1 = s.over - t1
      pen.face(paint, [a, y0, o0, b, y0, o0, b, y1, o1, a, y1, o1])
      if (rim) { pen.face(rim, [a, y0 - up, o0, b, y0 - up, o0, b, y0, o0, a, y0, o0]); pen.face(rim, [b, y0 - up, o0, b, y1 - up, o1, b, y1, o1, b, y0, o0]); pen.face(rim, [a, y1 - up, o1, a, y0 - up, o0, a, y0, o0, a, y1, o1]) }
      return true
    }
    // Pipes that air the drains stand a little below the ridge.
    if (r.front && T > 2 && p.area > 45 && r.shape !== 'dome') for (const m of p.rand(637) < 0.5 ? [0.22] : [0.38, 0.72]) { const c = q.l * m, d = T * (0.62 + p.rand(638) * 0.2), x = pen.X(c, s.over - d), z = pen.Z(c, s.over - d); if (inRing(ring, x, z)) { const v = base + riseAt(s.rise, d); pen.rod(dim(st.lead, 0.7), x, v - 0.1, z, x, v + 0.38, z, 0.055, 5, 0.055, true) } }
    const lo = s.rise.length > 4 ? Math.max(0.9, s.rise[2] + 0.15) : 0.9
    if (solar && pen.nz > -0.35 && !(dormer && front)) {
      const w = 1.02, h = 1.25, n = Math.min(6, Math.floor((q.l - 1.4) / (w + 0.03))), a = q.l / 2 - (n * (w + 0.03)) / 2
      for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const t0 = lo + k * (h + 0.03); if (t0 + h < T - 0.15) patch(glass([0.012, 0.018, 0.045], 1), a + i * (w + 0.03), a + i * (w + 0.03) + w, t0, t0 + h, 0.09, metal([0.05, 0.05, 0.055])) }
    } else if (light && !(dormer && front) && T > 2) for (const m of q.l > 7 ? [0.3, 0.7] : [0.5]) { const c = q.l * m, t0 = Math.min(lo + 0.3, T * 0.4); if (patch(metal([0.09, 0.09, 0.095]), c - 0.42, c + 0.42, t0, t0 + 0.95, 0.07, metal([0.12, 0.12, 0.125]))) patch(glass([0.03, 0.045, 0.055]), c - 0.34, c + 0.34, t0 + 0.09, t0 + 0.86, 0.078, null) }
  }
}
/** Television aerial. */
function aerial(t: Site, x: number, z: number, y: number) {
  const { pen, p } = t, c = metal([0.42, 0.42, 0.43]), h = 1.7 + p.rand(640), a = p.rand(641) * 6.28, ux = Math.cos(a), uz = Math.sin(a)
  pen.rod(c, x, y, z, x, y + h, z, 0.018, 4); pen.rod(c, x - ux * 0.55, y + h - 0.1, z - uz * 0.55, x + ux * 0.55, y + h - 0.1, z + uz * 0.55, 0.01, 4)
  for (let i = 0; i < 6; i++) { const q = -0.5 + i * 0.2, w = 0.32 - i * 0.03; pen.rod(c, x + ux * q - uz * w, y + h - 0.1, z + uz * q + ux * w, x + ux * q + uz * w, y + h - 0.1, z + uz * q - ux * w, 0.007, 3) }
}

/* ---- flat roofs ---- */
function deckThings(t: Site) {
  const { p, r, pen, st } = t, { box } = p, y = r.eaves, big = p.area > 260, hot = ['in', 'th', 'ae', 'mx', 'br', 'gr', 'tr', 'cn', 'ke'].includes(p.code), rnd = dice(t, 650)
  if (p.min > 2.5 || p.area < 45) return
  const wall: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }, used: number[] = []
  /** Put something of size w by d somewhere it fits, near the street when it should be seen; u along the long side */
  const place = (w: number, d: number, near: number, draw: (x: number, z: number) => void) => {
    for (let i = 0; i < 6; i++) {
      let x = box.cx + (rnd() - 0.5) * 2 * (box.hl - 1) * box.ux - (rnd() - 0.5) * 2 * (box.hw - 1) * box.uz, z = box.cz + (rnd() - 0.5) * 2 * (box.hl - 1) * box.uz + (rnd() - 0.5) * 2 * (box.hw - 1) * box.ux
      if (r.front && near > 0) { const f = r.front, m = f.l * (0.18 + rnd() * 0.64), k = Math.max(w, d) / 2 + near + rnd() * 1.2; x = f.x + f.sx * m + f.sz * k; z = f.z + f.sz * m - f.sx * k }
      const R = Math.hypot(w, d) / 2 + 0.15
      let ok = [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => inPoly(p.rings, x + box.ux * a * (w / 2 + 0.3) - box.uz * b * (d / 2 + 0.3), z + box.uz * a * (w / 2 + 0.3) + box.ux * b * (d / 2 + 0.3)))
      for (let k = 0; ok && k < used.length; k += 3) if (Math.hypot(used[k] - x, used[k + 1] - z) < used[k + 2] + R) ok = false
      if (!ok) continue
      used.push(x, z, R)
      pen.within(x, z, box.ux, box.uz, () => draw(x, z))
      return true
    }
    return false
  }
  const side = F.Front | F.Back | F.Sides
  if (!t.r.front && !big) return
  /* stairs up to the roof, lift and machinery */
  if (hot && p.area > 70 && p.height > 5 && rnd() < 0.75) place(2.6, 3.2, 1.8, () => { pen.box(wall, -1.3, 1.3, y, y + 2.35, -1.6, 1.6, side); pen.box(st.concrete, -1.5, 1.5, y + 2.35, y + 2.5, -1.8, 1.8, F.All); pen.box(trim([0.2, 0.13, 0.08]), -0.45, 0.45, y, y + 2, 1.6, 1.62, F.Front) })
  else if (big && p.height > 9) place(Math.min(7, box.hl * 0.5), Math.min(4.5, box.hw * 0.7), 0, () => {
    const w = Math.min(7, box.hl * 0.5) / 2, d = Math.min(4.5, box.hw * 0.7) / 2, h = p.hood === 'biz' ? 3.2 : 2.6, c = p.hood === 'biz' ? metal([0.36, 0.38, 0.4]) : wall
    pen.box(c, -w, w, y, y + h, -d, d, side); pen.box(st.concrete, -w - 0.08, w + 0.08, y + h, y + h + 0.12, -d - 0.08, d + 0.08, F.All)
    if (p.hood === 'biz') for (let i = 0; i < 7; i++) pen.box(dim(c, 0.7), -w + 0.3, w - 0.3, y + 0.5 + i * 0.35, y + 0.6 + i * 0.35, d, d + 0.05, F.Shown)
  })
  else if (!hot && !big && p.area > 75 && p.height > 8 && rnd() < 0.55) place(2, 2.8, 1.6, () => {
    // Head of the stairs: a lean-to with a tin door
    const h = 2.25, l = -1.4
    pen.box(wall, -1, 1, y, y + h, 1.4, 1.4, F.Front); pen.box(st.lead, -0.42, 0.42, y + 0.05, y + 1.95, 1.4, 1.43, F.Shown)
    pen.side(1, 1.4, true, () => pen.plate(wall, [0, y, 2.8, y, 2.8, y + 0.7, 0, y + h])); pen.side(-1, 1.4, false, () => pen.plate(wall, [0, y, 2.8, y, 2.8, y + h, 0, y + 0.7]))
    pen.box(wall, -1, 1, y, y + 0.7, l, l, F.Back); pen.face(dim(st.lead, 0.8), [-1.1, y + h + 0.05, 1.5, 1.1, y + h + 0.05, 1.5, 1.1, y + 0.72, l - 0.1, -1.1, y + 0.72, l - 0.1]); pen.box(st.lead, -1.1, 1.1, y + h - 0.05, y + h + 0.05, 1.5, 1.5, F.Front)
  })
  /* a lantern over the stairwell */
  if (!hot && p.hood !== 'works' && p.area > 95 && rnd() < 0.4) place(1.5, 2.3, 2, () => {
    const g = glass([0.05, 0.07, 0.075]), c = st.lead
    pen.box(c, -0.75, 0.75, y, y + 0.32, -1.15, 1.15, side)
    pen.face(g, [0.75, y + 0.32, 1.15, 0.75, y + 0.32, -1.15, 0, y + 0.78, -1.15, 0, y + 0.78, 1.15]); pen.face(g, [-0.75, y + 0.32, -1.15, -0.75, y + 0.32, 1.15, 0, y + 0.78, 1.15, 0, y + 0.78, -1.15])
    pen.plate(c, [-0.75, y + 0.32, 0.75, y + 0.32, 0, y + 0.78], 1.15); pen.box(c, -0.05, 0.05, y + 0.75, y + 0.81, -1.17, 1.17, F.All)
    for (const o of [-0.4, 0.4]) for (const m of [1, -1]) pen.face(c, m > 0 ? [0.76, y + 0.34, o + 0.025, 0.76, y + 0.34, o - 0.025, 0, y + 0.8, o - 0.025, 0, y + 0.8, o + 0.025] : [-0.76, y + 0.34, o - 0.025, -0.76, y + 0.34, o + 0.025, 0, y + 0.8, o + 0.025, 0, y + 0.8, o - 0.025])
  })
  /* outdoor units in a row, and pipes that air the drains */
  if (['us', 'jp', 'cn', 'es', 'gr', 'it', 'ae', 'th'].includes(p.code) && p.hood !== 'works' && p.area > 90 && rnd() < 0.6) place(2.7, 0.7, 1.4, () => { const c = metal([0.56, 0.56, 0.54]); for (let i = 0; i < 3; i++) { const a = -1.3 + i * 0.92; pen.box(c, a, a + 0.78, y + 0.12, y + 0.8, -0.16, 0.16, side | F.Top); pen.plate(FLUE, Array.from({ length: 6 }, (_, k) => [a + 0.3 + Math.cos(k * 1.0472) * 0.24, y + 0.46 + Math.sin(k * 1.0472) * 0.24]).flat(), 0.165) } })
  if (r.front && p.hood !== 'works') for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) place(0.2, 0.2, 0.9, (x, z) => pen.rod(i % 2 ? st.lead : FLUE, x, y, z, x, y + 0.45 + rnd() * 0.4, z, 0.06, 5, 0.06, true))
  if (p.hood === 'biz' || (p.hood === 'works' && big)) for (let i = 0, n = Math.min(3, 1 + Math.floor(p.area / 400)); i < n; i++) place(2.2, 1.4, 0, (x, z) => {
    // Air handler with two fans
    const c = metal([0.5, 0.51, 0.51])
    pen.box(c, -1.1, 1.1, y + 0.25, y + 1.35, -0.7, 0.7, F.All); for (const s of [-1, 0.9]) pen.box(st.iron, s, s + 0.1, y, y + 0.25, -0.65, 0.65, side)
    for (const m of [-0.52, 0.52]) pen.lathe(metal([0.06, 0.06, 0.065]), x + box.ux * m, z + box.uz * m, y + 1.35, [0.42, 0, 0.42, 0.14, 0.36, 0.14, 0.3, 0.05, 0, 0.05], 8)
  })
  /* tanks */
  if (odds(t, 'tank', 651)) {
    if (p.code === 'us' && p.height > 11) place(3.6, 3.6, 1.6, (x, z) => woodTank(t, x, z, y))
    else for (let i = 0, n = 1 + Math.floor(rnd() * (p.area > 140 ? 2.6 : 1.7)); i < n; i++) place(1.5, 1.5, 0.75, (x, z) => plasticTank(t, x, z, y, rnd()))
  }
  /* solar: racks up north, water heaters where it is warm */
  if (odds(t, 'solar', 652)) {
    if (hot) place(2.2, 2, 0.8, (x, z) => heater(t, x, z, y))
    else for (let k = 0, n = Math.min(6, Math.floor(p.area / 60)); k < n; k++) place(3.4, 1.3, 0, () => { const s = pen.nz >= 0 ? 1 : -1; for (let i = 0; i < 3; i++) { const a = -1.65 + i * 1.12, pts = s > 0 ? [a, y + 0.15, 0.55, a + 1.08, y + 0.15, 0.55, a + 1.08, y + 0.62, -0.5, a, y + 0.62, -0.5] : [a + 1.08, y + 0.15, -0.55, a, y + 0.15, -0.55, a, y + 0.62, 0.5, a + 1.08, y + 0.62, 0.5]; pen.sheet(glass([0.012, 0.018, 0.045], 1), pts) } })
  }
  if (p.hood !== 'works' && r.front && rnd() < 0.5) place(0.8, 0.8, 1, (x, z) => { pen.box(metal([0.33, 0.34, 0.34]), -0.18, 0.18, y, y + 0.9, -0.18, 0.18, side); pen.lathe(metal([0.4, 0.41, 0.41]), x, z, y + 0.9, [0.16, 0, 0.16, 0.12, 0.3, 0.14, 0, 0.32], 8) })
}

/** Ribbed plastic water tank on a masonry base, as on every Indian roof. */
function plasticTank(t: Site, x: number, z: number, y: number, k: number) {
  const { pen, st } = t, c = k < 0.72 ? trim([0.012, 0.012, 0.013]) : k < 0.86 ? trim([0.55, 0.55, 0.52]) : trim([0.05, 0.16, 0.36]), R = 0.52 + k * 0.12, H = 1.15 + ((k * 7) % 1) * 0.4, up = (t.r.parapet > 0.6 ? 0.9 : 0.4) + ((k * 13) % 1) * 1.3, rows = [R * 0.97, 0]
  pen.box(st.concrete, -R - 0.05, R + 0.05, y, y + up, -R - 0.05, R + 0.05, F.Front | F.Back | F.Sides | F.Top)
  for (let i = 0; i < 4; i++) { const a = (H * i) / 4; rows.push(R, a + 0.03, R, a + H * 0.13, R * 0.955, a + H * 0.16, R * 0.955, a + H * 0.23) }
  rows.push(R, H, R * 0.8, H + 0.12, 0.27, H + 0.2, 0.27, H + 0.27, 0.23, H + 0.3, 0, H + 0.3)
  pen.lathe(c, x, z, y + up, rows, 12)
  const pipe = trim([0.55, 0.55, 0.52])
  pen.rod(pipe, x + R * 0.9, y + up + 0.1, z, x + R + 0.12, y + up + 0.1, z, 0.025, 5); pen.rod(pipe, x + R + 0.12, y + up + 0.13, z, x + R + 0.12, y, z, 0.025, 5)
}
/** Cedar tank under a conical roof on steel legs. */
function woodTank(t: Site, x: number, z: number, y: number) {
  const { pen, p } = t, wood = wallOf([0.16, 0.11, 0.075], p.surface('wood')), steel = metal([0.05, 0.04, 0.038]), R = 1.5 + p.rand(660) * 0.35, up = 2.1 + p.rand(661) * 1.4, H = 2.9, e = R * 0.72
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pen.rod(steel, x + a * e, y, z + b * e, x + a * e, y + up, z + b * e, 0.075, 4)
  for (const [a, b, c, d] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) { pen.rod(steel, x + a * e, y + 0.2, z + b * e, x + c * e, y + up - 0.2, z + d * e, 0.025, 4); pen.rod(steel, x + a * e, y + up - 0.1, z + b * e, x + c * e, y + up - 0.1, z + d * e, 0.07, 4) }
  for (let i = -2; i <= 2; i++) pen.rod(wood, x + i * R * 0.4, y + up, z - R, x + i * R * 0.4, y + up, z + R, 0.09, 4)
  pen.lathe(wood, x, z, y + up + 0.08, [R, 0, R * 0.96, H], 16)
  for (let i = 0; i < 7; i++) pen.lathe(steel, x, z, y + up + 0.2 + i ** 1.25 * 0.27, [R * (1 - i * 0.004) + 0.012, 0, R * (1 - i * 0.004) + 0.012, 0.035], 14)
  pen.lathe(dim(wood, 0.6), x, z, y + up + H, [R + 0.02, 0.02, R + 0.14, 0.02, R * 0.5, R * 0.36, 0, R * 0.62], 16)
  pen.rod(steel, x, y, z, x, y + up, z, 0.06, 5)
}
/** Solar water heater: tilted collector under a lying drum. */
function heater(t: Site, x: number, z: number, y: number) {
  const { pen } = t, steel = metal([0.4, 0.41, 0.42]), s = pen.nz >= 0 ? 1 : -1, w = 0.95, pts = s > 0 ? [-w, y + 0.2, 0.9, w, y + 0.2, 0.9, w, y + 1.25, -0.5, -w, y + 1.25, -0.5] : [w, y + 0.2, -0.9, -w, y + 0.2, -0.9, -w, y + 1.25, 0.5, w, y + 1.25, 0.5]
  pen.sheet(glass([0.012, 0.018, 0.045], 1), pts)
  const O = -0.62 * s, a: [number, number] = [pen.X(-w, O), pen.Z(-w, O)], b: [number, number] = [pen.X(w, O), pen.Z(w, O)]
  pen.rod(steel, b[0], y + 1.42, b[1], a[0], y + 1.42, a[1], 0.26, 10, 0.26, true); pen.rod(steel, a[0], y + 1.42, a[1], b[0], y + 1.42, b[1], 0.262, 10, 0.262, true)
  for (const q of [-w + 0.15, w - 0.15]) { pen.box(steel, q - 0.02, q + 0.02, y, y + 1.2, O - 0.02, O + 0.02, F.All); pen.box(steel, q - 0.02, q + 0.02, y, y + 0.22, 0.85 * s - 0.02, 0.85 * s + 0.02, F.All) }
  void x; void z
}

/** Hemisphere with ribs on a drum, a lantern on top. */
export function domeOn(pen: Pen, p: Plot, y: number, h: number) {
  const { box } = p, R = Math.min(box.hw * 0.86, h / 0.62), drum = Math.max(0.6, h - R * 0.78), wall: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }, cover: Paint = { c: p.roof.color, skin: Skin.Roof, l: p.roof.surface }, stone = dim(wall, 1.15), n = 24, rows: number[] = [], H = Math.max(1, h - drum)
  pen.lathe(wall, box.cx, box.cz, y, [R * 0.94, 0, R * 0.94, drum], n); pen.lathe(stone, box.cx, box.cz, y + drum - 0.3, [R * 0.94, 0, R * 1.03, 0.12, R * 1.05, 0.22, R * 1.05, 0.3, R * 0.94, 0.34], n)
  // Windows round the drum
  if (drum > 1.4) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28318, cx = box.cx + Math.cos(a) * R * 0.945, cz = box.cz + Math.sin(a) * R * 0.945; pen.within(cx, cz, Math.sin(a), -Math.cos(a), () => { const w = Math.min(0.55, R * 0.13); pen.box(glass(), -w, w, y + 0.35, y + drum - 0.5, 0, 0.03, F.Front); pen.box(stone, -w - 0.1, w + 0.1, y + 0.25, y + 0.35, 0, 0.1, F.Shown) }) }
  for (let i = 0; i <= 7; i++) { const a = (i / 7) * Math.PI * 0.47; rows.push(R * 0.98 * Math.cos(a), H * 0.98 * Math.sin(a)) }
  pen.lathe(cover, box.cx, box.cz, y + drum, rows, n)
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28318, c = Math.cos(a), s = Math.sin(a); for (let k = 0; k + 3 < rows.length; k += 2) pen.rod(dim(trim(cover.c), 0.85), box.cx + c * rows[k], y + drum + rows[k + 1], box.cz + s * rows[k], box.cx + c * rows[k + 2], y + drum + rows[k + 3], box.cz + s * rows[k + 2], 0.12, 3) }
  const top = y + drum + rows[rows.length - 1], q = Math.max(0.35, R * 0.13)
  pen.lathe(stone, box.cx, box.cz, top - 0.1, [q * 1.4, 0, q * 1.4, 0.15, q, 0.2, q, q * 1.9, q * 1.35, q * 2, q * 1.35, q * 2.15, q * 0.8, q * 2.9, 0.06, q * 3.3, 0.04, q * 4.4, 0, q * 4.5], 10)
}

/** North lights: rows of glass uprights with a slope behind each. */
export function teeth(pen: Pen, p: Plot, y: number, h: number) {
  const { box } = p, n = Math.max(2, Math.round((box.hl * 2) / 5.5)), w = (box.hl * 1.96) / n, D = box.hw * 0.975, wall: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }, cover: Paint = { c: p.roof.color, skin: Skin.Roof, l: p.roof.surface }, frame = metal([0.25, 0.27, 0.28])
  // s runs along the building, so every tooth is a wedge seen from the side.
  pen.within(box.cx - box.ux * box.hl * 0.98, box.cz - box.uz * box.hl * 0.98, box.ux, box.uz, () => {
    for (let i = 0; i < n; i++) {
      const a = i * w, b = a + w
      pen.prism(wall, [a, y, b, y, a + 0.12, y + h, a, y + h], -D, D, { back: true, rim: null, convex: true })
      pen.face(cover, [b, y, D, b, y, -D, a + 0.05, y + h + 0.06, -D, a + 0.05, y + h + 0.06, D])
      pen.box(frame, a - 0.03, a + 0.06, y + h - 0.12, y + h + 0.07, -D - 0.04, D + 0.04, F.All)
      pen.face(glass([0.05, 0.075, 0.085]), [a, y + 0.35, -D + 0.1, a, y + 0.35, D - 0.1, a, y + h - 0.1, D - 0.1, a, y + h - 0.1, -D + 0.1])
      pen.face(wall, [a, y, -D, a, y, D, a, y + 0.35, D, a, y + 0.35, -D])
      for (let k = 0, m = Math.round((D * 2) / 1.3); k <= m; k++) { const o = -D + 0.05 + (k / m) * (D * 2 - 0.1); pen.box(frame, a - 0.03, a + 0.01, y + 0.3, y + h - 0.1, o - 0.03, o + 0.03, F.Left | F.Front | F.Back) }
    }
  })
}
