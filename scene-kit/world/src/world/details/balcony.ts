import { Skin } from '../shapes'
import { dice, odds, on, spare, type Site } from './front'
import { console_ } from './mouldings'
import { F, cloth, dim, glass, metal, trim, wallOf, type Paint } from './pen'
import { flowerBox, plants } from './plants'
import { dish, grille, laundry, unit } from './windows'

/** iron: plain bars; scroll: French ironwork; belly: bars that bulge; pipe: level tubes; panel: sheet metal; solid: masonry; stone: balusters; board: sawn planks */
export type Rail = 'iron' | 'scroll' | 'belly' | 'glass' | 'panel' | 'pipe' | 'solid' | 'stone' | 'board'

/** Railing from s0 to s1 standing on y at distance o. `seen` from both sides for the ends of a balcony. */
export function rail(t: Site, kind: Rail, s0: number, s1: number, y: number, o: number, H: number, both: boolean, iron = t.st.iron) {
  const { pen, st, p } = t, l = s1 - s0, all = F.Front | F.Top | F.Bottom | (both ? F.Back : 0)
  if (l < 0.05) return
  if (kind === 'solid') {
    const w: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }
    pen.box(w, s0, s1, y, y + H - 0.07, o - 0.1, o, F.All)
    pen.box(st.concrete, s0 - 0.02, s1 + 0.02, y + H - 0.07, y + H, o - 0.13, o + 0.03, F.All)
    return
  }
  if (kind === 'stone') {
    pen.box(st.stone, s0, s1, y + H - 0.12, y + H, o - 0.2, o, F.All); pen.box(st.stone, s0, s1, y, y + 0.1, o - 0.18, o - 0.02, F.All)
    const n = Math.max(1, Math.round(l / (t.fine > 0.7 ? 0.21 : 0.27)))
    for (let k = 0; k < n; k++) { const s = s0 + ((k + 0.5) / n) * l; pen.lathe(st.stone, pen.X(s, o - 0.1), pen.Z(s, o - 0.1), y + 0.1, [0.05, 0, 0.078, (H - 0.22) * 0.32, 0.036, H - 0.22], y > 9 ? 4 : 5) }
    return
  }
  if (kind === 'board') {
    // Planks sawn into a waist, as on farmhouses in the Alps
    const n = Math.max(2, Math.min(90, Math.round(l / 0.165))), w = l / n, wood = trim([0.13, 0.062, 0.028]), y0 = y + 0.05, y1 = y + H - 0.08
    pen.box(wood, s0, s1, y1 - 0.02, y1 + 0.08, o - 0.06, o + 0.03, F.All); pen.box(dim(wood, 0.8), s0, s1, y0, y0 + 0.08, o - 0.05, o + 0.012, F.All)
    for (let k = 0; k < n; k++) {
      const c = s0 + (k + 0.5) * w, a = w * 0.47, b = w * 0.24, m = (y0 + y1) / 2, q = dim(wood, 0.85 + ((k * 0.618) % 1) * 0.35)
      if (both) { pen.box(q, c - a, c + a, y0, y1, o - 0.01, o, F.Front | F.Back); continue }
      pen.plate(q, [c - a, y0, c + a, y0, c + a, m - 0.16, c + b, m - 0.06, c + b, m + 0.06, c + a, m + 0.16, c + a, y1, c - a, y1, c - a, m + 0.16, c - b, m + 0.06, c - b, m - 0.06, c - a, m - 0.16], o)
    }
    return
  }
  if (kind === 'glass' || kind === 'panel') {
    const pane = kind === 'glass' ? glass([0.05, 0.075, 0.075]) : metal(p.code === 'jp' ? [0.42, 0.41, 0.38] : [0.33, 0.36, 0.38]), n = Math.max(1, Math.round(l / 1.15)), steel = metal([0.42, 0.43, 0.44])
    for (let k = 0; k < n; k++) pen.box(pane, s0 + (l * k) / n + 0.03, s0 + (l * (k + 1)) / n - 0.03, y + 0.07, y + H - 0.08, o - 0.03, o, F.Front | F.Back)
    for (let k = 0; k <= n; k++) pen.post(steel, s0 + (l * k) / n, y, y + H - 0.03, o - 0.015, 0.026)
    pen.box(steel, s0, s1, y + H - 0.045, y + H, o - 0.045, o + 0.015, all)
    return
  }
  if (kind === 'pipe') {
    const c = p.code === 'in' ? metal([0.5, 0.5, 0.49]) : iron, n = Math.max(1, Math.round(l / 1.1))
    for (let k = 0; k <= n; k++) pen.post(c, s0 + (l * k) / n, y, y + H, o, 0.028)
    for (const h of [0.22, 0.42, 0.62, 0.82, 1]) pen.box(c, s0, s1, y + H * h - 0.028, y + H * h, o - 0.014, o + 0.014, y > 5 ? (both ? F.Front | F.Back : F.Front | F.Bottom) : all)
    return
  }
  // High up and on big blocks the bars are flat and stand further apart; nobody counts them there.
  const far = y > 7.5 || t.grade < 2 || t.fine < 0.4
  if (far && kind === 'scroll') kind = 'iron'
  const gap = far ? 0.2 + (1 - t.fine) * 0.08 : kind === 'scroll' ? 0.15 : 0.14, n = Math.max(1, Math.min(120, Math.round(l / gap))), r = 0.0095, top = y + H - 0.03, low = y + 0.07
  pen.box(iron, s0, s1, top, top + 0.035, o - 0.026, o + 0.026, y > 2 ? all & ~F.Top : all)
  pen.box(iron, s0, s1, low, low + 0.022, o - 0.012, o + 0.012, far ? all & ~(F.Top | F.Bottom) : all)
  if (kind === 'scroll') {
    // A band of rings under the handrail and a row of diamonds in the middle
    const band = top - 0.17
    pen.box(iron, s0, s1, band, band + 0.018, o - 0.01, o + 0.01, all)
    for (let k = 0; k < n; k++) {
      const c = s0 + ((k + 0.5) / n) * l
      if (k % 3 === 1) ring(t, iron, c, band + 0.09, 0.07, o)
      else if (k % 3 === 0) { const m = (low + band) / 2, a = gap * 0.62; for (const [q, w] of [[1, 0.2], [-1, 0.2]]) pen.plate(iron, q > 0 ? [c - a - 0.012, m - w, c - a + 0.012, m - w, c + a + 0.012, m + w, c + a - 0.012, m + w] : [c + a - 0.012, m - w, c + a + 0.012, m - w, c - a + 0.012, m + w, c - a - 0.012, m + w], o + 0.006) }
    }
  }
  const h1 = kind === 'scroll' ? top - 0.17 : top
  for (let k = 0; k <= n; k++) {
    const s = s0 + (l * k) / n
    if (kind === 'belly' && !far) { const m = low + (h1 - low) * 0.42, O = o + 0.14; for (const [a, b, oa, ob] of [[low, low + 0.2, o, O], [low + 0.2, m, O, O], [m, h1, O, o]]) slant(t, iron, s, a, b, oa, ob, r) }
    else if (far) pen.lath(iron, s, low, h1, o, r + 0.002, both)
    else both && n < 90 ? pen.post(iron, s, low, h1, o, r) : pen.bar(iron, s, low, h1, o, r)
  }
}
function slant(t: Site, p: Paint, s: number, y0: number, y1: number, o0: number, o1: number, r: number) {
  const { pen } = t
  pen.face(p, [s - r, y0, o0, s, y0, o0 + r, s, y1, o1 + r, s - r, y1, o1]); pen.face(p, [s, y0, o0 + r, s + r, y0, o0, s + r, y1, o1, s, y1, o1 + r])
}
function ring(t: Site, p: Paint, s: number, y: number, R: number, o: number) {
  const n = 6, w = 0.016, { out, nx, nz } = t.pen, i0 = out.count
  for (let i = 0; i < n; i++) for (const q of [R - w, R]) { const a = (i / n) * 6.28318, m = s + Math.cos(a) * q; out.vert(t.pen.X(m, o), y + Math.sin(a) * q, t.pen.Z(m, o), nx, 0, nz, p.c); out.meta(0, 0, 1, 99, p.skin, t.pen.seed, p.l) }
  for (let i = 0; i < n; i++) { const a = i0 + i * 2, b = i0 + ((i + 1) % n) * 2; out.i.push(a, a + 1, b + 1, a, b + 1, b) }
}

export interface Balcony { kind: Rail; depth: number; slab: number; paint: Paint; consoles?: number; high?: number }
/** Slab with a railing round three sides. */
export function balcony(t: Site, s0: number, s1: number, y: number, b: Balcony) {
  const { pen } = t, H = b.high ?? 1, d = b.depth, e = 0.045
  if (b.consoles) pen.mould(b.paint, s0, s1, y, [0, 0, d, 0, d, -b.slab * 0.4, d - 0.05, -b.slab * 0.55, d - 0.07, -b.slab, 0, -b.slab])
  else pen.box(b.paint, s0, s1, y - b.slab, y, 0, d, F.Shown)
  if (b.consoles && t.grade > 0) for (let k = 0, n = Math.max(1, Math.round((s1 - s0) / b.consoles)); k <= n; k++) console_(t, b.paint, s0 + 0.12 + ((s1 - s0 - 0.24) * k) / n, 0.15, y - b.slab, 0.5, d * 0.86)
  const thick = b.kind === 'solid' || b.kind === 'stone' ? 0 : e
  rail(t, b.kind, s0 + thick, s1 - thick, y, d - thick, H, false)
  const back = d - thick - (b.kind === 'solid' ? 0.1 : b.kind === 'stone' ? 0.2 : 0), kind = b.kind === 'scroll' || b.kind === 'belly' ? 'iron' : b.kind
  pen.side(s0 + thick, back, false, () => rail(t, kind, 0, back, y, 0, H, true))
  pen.side(s1 - thick, back, true, () => rail(t, kind, 0, back, y, 0, H, true))
}

/** What balconies look like here: which bays, which storeys, and how they are built. */
export function balconies(t: Site) {
  const { p, pen, st, x } = t, { code, hood } = p
  const alp = t.region === 'de-by' && hood === 'villa' && t.made !== 'brick'
  if (p.kind < 0 || !(alp ? p.rand(450) < 0.75 : odds(t, 'balcony', 450))) return
  const r = dice(t, 451), old = hood === 'old', lean = p.rand(452), mess = (x.clutter ?? 0) * (hood === 'biz' ? 0 : 1)
  const slab: Paint = code === 'in' || hood === 'flats' ? wallOf([0.42, 0.41, 0.38], p.surface('concrete')) : st.stone
  for (const f of t.fronts) {
    if (f.grade === 0 && hood !== 'flats') continue
    if (f.machiya && t.region === 'jp-ky') continue
    const { l } = f.q, first = f.b.ground > 0 ? 0 : 1, n = f.b.floors, put = (s0: number, s1: number, k: number, b: Balcony) => {
      const y = f.floor(k) + 0.03
      s0 = Math.max(0.12, s0); s1 = Math.min(l - 0.12, s1)
      if (!spare(t) || s1 - s0 < 0.9 || k < first || y - b.slab < 2.45 || y + 1.2 > t.r.eaves || !f.free(s0, s1, y - b.slab - 0.1, y - 0.01, 0)) return false
      balcony(t, s0, s1, y, b)
      for (const h of f.holes) if (h.f === k && h.s > s0 && h.s < s1) h.rail = true
      f.take(s0, s1, y - b.slab, y + (b.high ?? 1))
      return true
    }
    if (n <= first || l < 2.6 || f.office) continue
    on(t, f)
    const at = (i: number) => f.q.u - (i + 0.5) * f.cw, w = Math.min(f.cw - 0.12, (f.holes[0]?.w ?? 1.2) + 0.6)
    if (alp) {
      // One balcony from corner to corner under the wide roof, geraniums all along it
      const wood = trim([0.12, 0.06, 0.03]), deep = Math.min(0.95, f.garden + 0.3)
      if (f.grade < 2 || deep < 0.6) continue
      for (let k = first; k < Math.min(n, first + 2); k++) if ((k === first || lean < 0.4) && put(0.12, l - 0.12, k, { kind: 'board', depth: deep, slab: 0.14, paint: wood, high: 0.95 })) {
        const y = f.floor(k) + 0.03, m = Math.max(2, Math.round(l / 1.7))
        for (let i = 0; i <= m; i++) { const s = 0.2 + (i / m) * (l - 0.4); pen.box(wood, s - 0.06, s + 0.06, y - 0.3, y - 0.14, 0, deep - 0.08, F.Front | F.Sides | F.Bottom) }
        if (k > first || lean < 0.6) for (let i = 0, e = Math.min(7, Math.round(l / 2)); i < e; i++) if (spare(t)) { const c = 0.2 + ((i + 0.5) / e) * (l - 0.4); flowerBox(t, c - 0.55, c + 0.55, y + 0.62, deep - 0.04, 0.3 + (i % 3) * 0.05, [0.62, 0.03, 0.04]) }
      }
      continue
    }
    const thinned = t.pic.railed // the picture has a railing already
    // Half-timbered and granite towns never had them.
    if (t.region === 'fr-al' || t.region === 'fr-nord') continue
    if (old && code === 'fr') {
      // Haussmann: a running balcony on the second and on the top storey, small ones between
      const main = Math.min(n - 1, first + 1), b: Balcony = { kind: 'scroll', depth: 0.72, slab: 0.17, paint: st.stone, consoles: f.cw }
      if (n - first > 3) { put(0.12, l - 0.12, main, b); put(0.12, l - 0.12, n - 1, { ...b, depth: 0.55, consoles: f.cw * 2 }) } else if (n > first + 1) put(0.12, l - 0.12, main, b)
      if (lean < 0.5 && !thinned) for (const h of f.holes) if (h.f > main && h.f < n - 1) put(h.s - w / 2, h.s + w / 2, h.f, { kind: 'scroll', depth: 0.32, slab: 0.1, paint: st.stone, high: 0.92 })
      continue
    }
    if ((old || hood === 'row') && ['es', 'mx', 'br', 'gr', 'tr'].includes(code)) {
      const kind: Rail = code === 'tr' || lean < 0.3 ? 'belly' : 'iron', wide = code === 'gr' && lean < 0.5
      if (!thinned || wide) for (const h of f.holes) if (h.f >= first && (code !== 'tr' || h.i % 2 === 0) && r() < 0.9) put(h.s - w / 2, h.s + w / 2, h.f, { kind, depth: wide ? 0.9 : 0.48, slab: 0.08, paint: st.stone, consoles: wide ? 1 : 0 })
      continue
    }
    if (old && (code === 'it' || code === 'de' || code === 'gb' || code === 'us')) {
      const mid = at((f.b.bays - 1) / 2), half = f.b.bays % 2 ? f.cw * 0.5 : f.cw * 0.98
      if (code === 'gb') { put(0.12, l - 0.12, first, { kind: 'belly', depth: 0.62, slab: 0.09, paint: st.stone }); continue }
      if (code === 'it') { put(mid - half, mid + half, first, { kind: lean < 0.35 ? 'stone' : 'iron', depth: 0.85, slab: 0.16, paint: st.stone, consoles: 1.1 }); continue }
      const col = lean < 0.5 || f.b.bays < 5 ? [Math.floor(f.b.bays / 2)] : [1, f.b.bays - 2]
      for (const i of col) for (let k = first; k < n - (r() < 0.3 ? 1 : 0); k++) put(at(i) - f.cw * 0.62, at(i) + f.cw * 0.62, k, { kind: lean < 0.4 ? 'stone' : lean < 0.7 ? 'belly' : 'iron', depth: 1.05, slab: 0.16, paint: st.stone, consoles: 1.6 })
      continue
    }
    /* homes and flats: columns of balconies, one or two bays wide */
    const pack: Record<string, [Rail, number][]> = {
      in: [['solid', 2], ['pipe', 4], ['iron', 2], ['glass', 1]], jp: [['panel', 3], ['glass', 2], ['iron', 1]], cn: [['pipe', 2], ['iron', 2], ['glass', 1], ['solid', 1]], nl: [['iron', 3], ['glass', 2], ['panel', 1]], de: [['panel', 2], ['iron', 2], ['glass', 1]],
      us: [['iron', 4], ['glass', 1]], gr: [['iron', 3], ['glass', 1]], it: [['iron', 3], ['solid', 2]], tr: [['iron', 3], ['glass', 1], ['solid', 1]], es: [['iron', 3], ['solid', 1]], br: [['glass', 2], ['iron', 2], ['solid', 1]],
    }, list = pack[code] ?? [['iron', 2], ['glass', 1]]
    let q = lean * list.reduce((s, [, v]) => s + v, 0)
    const kind = (list.find(([, v]) => (q -= v) <= 0) ?? list[0])[0], span = f.cw < 2.1 && f.b.bays > 1 ? 2 : 1, step = span + (f.b.bays > 3 ? (code === 'gr' || code === 'cn' ? 1 : p.rand(453) < 0.5 ? 1 : 2) : 0), depth = Math.min(1.35, code === 'jp' ? 0.95 : 0.9 + p.rand(454) * 0.4)
    const from = f.b.bays === 1 ? 0 : Math.floor(p.rand(455) * Math.min(2, f.b.bays - span + 1)), shade = p.rand(456) < (x.awning ?? 0) + (code === 'gr' ? 0.7 : code === 'es' || code === 'it' ? 0.25 : 0), hue = [0x9c4a2c, 0x35563f, 0x8f8468, 0x2f4a66][Math.floor(p.rand(457) * 4)]
    if (hood === 'row' && n - first < 1) continue
    let left = 40
    for (let i = from; i + span <= f.b.bays && (hood !== 'row' && hood !== 'villa' || i === from); i += step) for (let k = first; k < n && left > 0; k++) {
      const s0 = at(i + span - 1) - f.cw / 2 + 0.14, s1 = at(i) + f.cw / 2 - 0.14, y = f.floor(k) + 0.03
      if (!put(s0, s1, k, { kind, depth, slab: 0.16, paint: slab, high: 1.02 })) continue
      left--
      const a = r(), b = r(), c = r(), d0 = depth - 0.12
      if (shade && a < 0.8 && f.ch > 2.5) canopy(t, s0 + 0.05, s1 - 0.05, y + f.ch - 0.45, y + f.ch - 1.0, 0.05, depth + 0.35, cloth(hue, p.rand(458) < 0.5))
      if (!spare(t)) continue
      if (b < mess * 0.5 && kind !== 'solid') laundry(t, s0 + 0.2, s1 - 0.2, y + Math.min(2.1, f.ch - 0.5), d0 - 0.2, c)
      else if (b < mess * 0.5 + (x.green ?? 0.1) * 0.6 + 0.1) plants(t, s0 + 0.15, s1 - 0.15, y + (kind === 'solid' ? 1.02 : 0), d0 - 0.22, c)
      else if (c > 1 - (x.ac ?? 0) * 0.4 && s1 - s0 > 1.8) unit(t, s0 + 0.6, y + 0.03, 0.78, 0.54, a, b, 0.15)
      if (a > 1 - mess * 0.22) dish(t, s1 - 0.3, y + 1.35, d0, 0.33, -0.4)
      // Some owners close their balcony with bars or glass.
      if (code === 'cn' && c < 0.3) { t.pen.box(glass([0.03, 0.05, 0.055]), s0 + 0.06, s1 - 0.06, y + 1.02, y + f.ch - 0.2, depth - 0.1, depth - 0.07, F.Front); t.pen.side(s1 - 0.05, depth - 0.08, true, () => t.pen.box(glass([0.03, 0.05, 0.055]), 0, depth - 0.08, y + 1.02, y + f.ch - 0.2, -0.02, 0, F.Front)); t.pen.side(s0 + 0.05, depth - 0.08, false, () => t.pen.box(glass([0.03, 0.05, 0.055]), 0, depth - 0.08, y + 1.02, y + f.ch - 0.2, -0.02, 0, F.Front)); for (let m = 0, w = Math.round((s1 - s0) / 0.8); m <= w; m++) t.pen.box(metal([0.5, 0.5, 0.5]), s0 + 0.06 + ((s1 - s0 - 0.16) * m) / w, s0 + 0.1 + ((s1 - s0 - 0.16) * m) / w, y + 1, y + f.ch - 0.17, depth - 0.1, depth - 0.05, F.Front | F.Sides) }
      else if (code === 'in' && c < 0.2 && kind !== 'solid') grille(t, s0 + 0.06, s1 - 0.06, y + 1, y + f.ch - 0.2, depth - 0.05)
    }
  }
}

/** Sloping cloth with a scalloped front edge: from y0 at distance o0 down to y1 at distance o1. */
export function canopy(t: Site, a: number, b: number, y0: number, y1: number, o0: number, o1: number, paint: Paint, drop = 0.2) {
  if (b - a < 0.16 || o1 <= o0) return
  const { pen, st } = t, { out } = pen, width = b - a, close = t.grade > 1 && y1 < 5
  // The roller and the front rail stay straight, with a shallow catenary in between.
  // Extrude across the street face so the stripes line up on both sides and the hem.
  const rows = close ? 4 : 2, run = o1 - o0, fall = y0 - y1, length = Math.hypot(run, fall)
  for (const face of [1, -1]) for (let j = 0; j <= rows; j++) {
    const k = j / rows, o = o1 - run * k, y = y1 + fall * k - 0.14 * k * (1 - k)
    const slope = fall - 0.14 * (1 - 2 * k), unit = face / Math.hypot(run, slope), i = out.count
    for (const s of [a, b]) {
      out.vert(pen.X(s, o), y, pen.Z(s, o), pen.nx * slope * unit, run * unit, pen.nz * slope * unit, paint.c)
      out.meta(s - a, length * k, width, length, Skin.Cloth, pen.seed, paint.l)
    }
    if (j && face > 0) out.i.push(i - 2, i - 1, i + 1, i - 2, i + 1, i)
    if (j && face < 0) out.i.push(i - 2, i + 1, i - 1, i - 2, i, i + 1)
  }
  const scallops = Math.max(1, Math.min(14, Math.round(width / 0.385)))
  pen.drape(paint, a, b, y1, o1, scallops * (close ? 4 : 2),
    (u) => drop * (0.72 + 0.28 * Math.abs(Math.sin(u * Math.PI * scallops))))
  // Arms and front bar
  for (const s of [a + 0.06, b - 0.06]) pen.pipe(st.iron, [s, y1 - 0.05, o0], [s, y1 - 0.01, o1 - 0.02], 0.012, 4)
  pen.pipe(st.iron, [a, y1 - 0.01, o1 - 0.015], [b, y1 - 0.01, o1 - 0.015], 0.014, 4)
}

/** Iron stairs zigzagging down the front of a tenement. */
export function fireEscape(t: Site) {
  const { p, pen, st } = t, f = t.main
  if (!f || f.office || f.b.floors < 3 || !odds(t, 'fireEscape', 460)) return
  const first = f.b.ground > 0 ? 0 : 1, iron = p.rand(461) < 0.75 ? metal([0.018, 0.018, 0.02]) : st.trim, two = f.cw < 2.6 && f.b.bays > 1, i = Math.min(f.b.bays - (two ? 2 : 1), Math.floor(p.rand(462) * f.b.bays)), at = (k: number) => f.q.u - (k + 0.5) * f.cw
  const s0 = Math.max(0.15, at(i + (two ? 1 : 0)) - f.cw * 0.5 + 0.12), s1 = Math.min(f.q.l - 0.15, at(i) + f.cw * 0.5 - 0.12), D = 1.05
  if (s1 - s0 < 2.2 || f.floor(first) < 3) return
  on(t, f)
  const lvl = (k: number) => f.floor(k) + 0.02
  for (let k = first; k < Math.min(f.b.floors, first + 7); k++) {
    const y = lvl(k), flip = (k - first) % 2 === 1
    pen.box(iron, s0, s1, y - 0.1, y - 0.05, D - 0.06, D, F.Front | F.Bottom | F.Back); pen.box(iron, s0, s1, y - 0.1, y - 0.05, 0.02, 0.08, F.Front | F.Bottom)
    // Slats you can look up through
    for (let q = 0; q < 6; q++) { const o = 0.12 + q * 0.155; pen.box(iron, s0, s1, y - 0.06, y - 0.03, o, o + 0.075, F.Bottom | F.Front) }
    for (const s of [s0, (s0 + s1) / 2, s1 - 0.05]) { pen.box(iron, s, s + 0.05, y - 0.1, y - 0.04, 0, D, F.Sides | F.Bottom); pen.pipe(iron, [s + 0.025, y - 0.1, D - 0.1], [s + 0.025, y - 0.75, 0.01], 0.016, 4) }
    thin(t, iron, s0, s1, y, D, 0.95); pen.side(s0, D, false, () => thin(t, iron, 0, D, y, 0, 0.95)); pen.side(s1, D, true, () => thin(t, iron, 0, D, y, 0, 0.95))
    f.take(s0, s1, y - 0.75, y + 1)
    for (const h of f.holes) if (h.f === k && h.s > s0 && h.s < s1) h.rail = true
    if (k + 1 < f.b.floors) flight(t, iron, flip ? s1 - 0.35 : s0 + 0.35, flip ? s0 + 0.5 : s1 - 0.5, y, lvl(k + 1) - 0.06, 0.5, 0.46)
  }
  // The last piece hangs on hooks until somebody needs it.
  const y = lvl(first), s = s0 + 0.35, low = Math.max(2.75, y - 2.2)
  if (y - low > 0.5) { for (const m of [0, 0.4]) pen.box(iron, s + m, s + m + 0.03, low, y + 0.9, D + 0.02, D + 0.05, F.Front | F.Sides | F.Back); for (let h = low + 0.15; h < y; h += 0.3) pen.box(iron, s, s + 0.43, h, h + 0.022, D + 0.024, D + 0.046, F.Front | F.Bottom | F.Back) }
  if (f.b.floors > 1 && !t.r.slopes) { const g = f.q.l > s1 + 0.5 ? s1 - 0.5 : s0 + 0.1, z = lvl(f.b.floors - 1); for (const m of [0, 0.4]) pen.pipe(iron, [g + m, z, 0.14], [g + m, t.r.eaves + t.r.parapet + 0.7, 0.14], 0.014, 4); for (let h = z + 0.3; h < t.r.eaves + t.r.parapet; h += 0.32) pen.box(iron, g, g + 0.4, h, h + 0.02, 0.13, 0.15, F.Front | F.Bottom) }
}
/** Railing with wide gaps, for stairs and escapes. */
export function thin(t: Site, p: Paint, s0: number, s1: number, y: number, o: number, H: number) {
  const { pen } = t, n = Math.max(2, Math.round((s1 - s0) / 0.24)), all = F.Front | F.Back | F.Top | F.Bottom
  for (const h of [0.5, 1]) pen.box(p, s0, s1, y + H * h - 0.03, y + H * h, o - 0.014, o + 0.014, all)
  for (let k = 0; k <= n; k++) y > 6 && k % n ? pen.lath(p, s0 + ((s1 - s0) * k) / n, y - 0.05, y + H, o, 0.01, true) : pen.post(p, s0 + ((s1 - s0) * k) / n, y - 0.05, y + H, o, k % n ? 0.009 : 0.02)
}
/** Open iron stairs along the wall from s at y0 to e at y1, o is the middle of the treads. */
export function flight(t: Site, p: Paint, s: number, e: number, y0: number, y1: number, o: number, w: number) {
  const { pen } = t, n = Math.max(3, Math.round((y1 - y0) / 0.24)), d = e > s ? 1 : -1
  for (const q of [o - w / 2, o + w / 2]) {
    const line = d > 0 ? [s, y0 - 0.02, s + 0.12, y0 - 0.02, e + 0.06, y1, e - 0.06, y1] : [s - 0.12, y0 - 0.02, s, y0 - 0.02, e + 0.06, y1, e - 0.06, y1]
    pen.prism(p, line, q - 0.012, q + 0.012, { back: true, convex: true })
  }
  for (let k = 1; k < n; k++) { const c = s + (e - s) * (k / n), y = y0 + (y1 - y0) * (k / n); pen.box(p, c - 0.11, c + 0.11, y - 0.02, y, o - w / 2, o + w / 2, F.Front | F.Bottom) }
  const q = o + w / 2
  pen.pipe(p, [s, y0 + 0.85, q], [e, y1 + 0.85, q], 0.015, 4)
  for (let k = 1; k < 4; k++) { const c = s + (e - s) * (k / 4), y = y0 + (y1 - y0) * (k / 4); pen.post(p, c, y, y + 0.85, q, 0.011) }
}
