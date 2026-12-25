import { Skin } from '../shapes'
import { odds, on, type Front, type Site } from './front'
import { console_ } from './mouldings'
import { F, dim, glass, metal, wallOf, type Paint } from './pen'

/** Bay windows: canted ones in England and America, boxes on brackets in Istanbul and Berlin, a glazed ground floor in Holland. */
export function bayWindows(t: Site) {
  const { p, x } = t
  if (p.kind < 0 || p.min > 0.5 || !x.bay || !odds(t, 'bay', 470)) return
  for (const f of t.fronts) {
    if (f.office || f.bent || f !== t.main && p.rand(471) < 0.5) continue
    const n = f.b.floors, B = f.b.bays, first = f.b.ground > 0 ? 0 : 1, at = (i: number) => f.q.u - (i + 0.5) * f.cw
    if (B < 1 || f.q.l < 3.5) continue
    if (p.code === 'gb' || p.code === 'us' || p.code === 'nl') {
      if (f.b.ground > 0 || f.garden < 0.3) continue
      // On the ground, beside the door, one storey or right up to the eaves
      const door = f.b.doorAt, pair = f.cw < 2.6 && B > 2, i = door <= 0 || B < 2 ? B - 1 : 0, j = pair ? (i ? i - 1 : 1) : i
      if (i === door || j === door || B === 1 && door === 0) continue
      const c = (at(i) + at(j)) / 2, w = Math.min(pair ? 2.9 : 2.5, f.cw * (pair ? 2 : 1) - 0.1), up = p.code === 'nl' ? 0 : p.rand(472) < (p.code === 'us' ? 0.8 : 0.45) ? n - 1 : 0
      box(t, f, c - w / 2, c + w / 2, 0, Math.min(up, 3), Math.min(0.75, f.garden + 0.35), true)
    } else {
      // Hanging over the street from the first floor up
      if (n - first < 1 || f.floor(first) < 2.7) continue
      const span = p.code === 'tr' ? (B > 2 ? Math.min(B, 2) : 1) : f.cw < 2.4 && B > 3 ? 2 : 1, mid = Math.floor((B - span) / 2), c = (at(mid) + at(mid + span - 1)) / 2, w = f.cw * span - (span === B ? 0.5 : 0.1)
      const last = p.code === 'tr' ? n - 1 : Math.max(first, n - 2)
      box(t, f, Math.max(0.2, c - w / 2), Math.min(f.q.l - 0.2, c + w / 2), first, last, p.code === 'tr' ? 0.85 : 0.75, p.code !== 'tr' && p.rand(473) < 0.6)
    }
  }
}

/** Storeys f0 to f1 pushed out by d between s0 and s1. */
function box(t: Site, f: Front, s0: number, s1: number, f0: number, f1: number, d: number, canted: boolean) {
  const { pen, p, st } = t, wall: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }, ground = f0 === 0 && f.b.ground === 0, glassy = p.code === 'nl' || (p.code === 'gb' && p.hood !== 'old'), pale = p.code === 'gb' || p.code === 'nl' ? st.trim : st.stone
  const y0 = ground ? 0 : f.floor(f0) - 0.12, y1 = Math.min(t.r.eaves - 0.12, f.floor(f1 + 1) - (f1 === f.b.floors - 1 ? 0.12 : f.ch * 0.12))
  if (s0 < 0.05 || s1 > f.q.l - 0.05 || s1 - s0 < 1.3 || d < 0.3 || y1 - y0 < 2 || !f.q.wall) return
  on(t, f)
  f.cover(s0 - 0.05, s1 + 0.05, y0 - 0.35, y1 + 0.35)
  const k = canted ? Math.min(d * 0.8, (s1 - s0) * 0.24) : 0, line = [[s0, 0], [s0 + k, d], [s1 - k, d], [s1, 0]], size = p.openingSize(p.windowId), layer = p.opening(p.windowId)
  /* walls and windows of each facet */
  for (let q = 0; q < 3; q++) {
    const [a, oa] = line[q], [b, ob] = line[q + 1], w = Math.hypot(b - a, ob - oa), ax = pen.X(a, oa), az = pen.Z(a, oa), cx = pen.X(b, ob), cz = pen.Z(b, ob)
    pen.within(ax, az, (cx - ax) / w, (cz - az) / w, () => {
      pen.box(wall, 0, w, y0, y1, 0, 0, F.Front)
      for (let n = f0; n <= f1; n++) {
        const lo = f.floor(n), H = f.ch, sill = glassy ? 0.75 : Math.max(0.5, Math.min(0.85, H - size[1] - 0.4)), h = Math.min(H - sill - 0.32, y1 - lo - sill - 0.15, Math.max(1.35, size[1] * 1.15)), room = w - 0.2
        if (h < 0.8 || room < 0.3) continue
        const W = Math.min(size[0] * 1.15, h * (size[0] / size[1]) * 1.2), count = q === 1 ? Math.max(1, Math.round(room / Math.max(0.8, W + 0.14))) : 1, cell = room / count
        for (let i = 0; i < count; i++) {
          const m = 0.1 + (i + 0.5) * cell, half = Math.min(cell - 0.1, q === 1 ? W * 1.25 : W) / 2, y = lo + sill
          if (layer >= 0) pen.opening(layer, m - half, m + half, y, y + h, 0.006, (p.seed * 13 + n * 0.31 + q * 0.17 + i * 0.23) % 1)
          else pen.box(glass(), m - half, m + half, y, y + h, 0, 0.006, F.Front)
          if (glassy) { pen.box(pale, m - half - 0.06, m - half, y, y + h, 0, 0.05, F.Front | F.Sides); pen.box(pale, m + half, m + half + 0.06, y, y + h, 0, 0.05, F.Front | F.Sides) }
        }
        pen.box(pale, 0, w, lo + sill - 0.09, lo + sill, 0, 0.07, F.Front | F.Top | F.Bottom)
        pen.box(pale, 0, w, lo + sill + h, lo + sill + h + 0.12, 0, 0.05, F.Front | F.Bottom | F.Top)
        // Panel under the window
        if (!ground || n > 0) pen.box(dim(wall, 1.12), 0.14, w - 0.14, lo + 0.14, lo + sill - 0.2, 0, 0.02, F.Front | F.Sides | F.Top | F.Bottom)
      }
    })
  }
  /* cornice and little roof */
  const path = line.map(([s, o], i) => {
    const nl = i === 0 ? [-1, 0] : normal(line[i - 1], line[i]), nr = i === 3 ? [1, 0] : normal(line[i], line[i + 1]), A = i === 0 ? nr : nl, B = i === 3 ? nl : nr, m = 1 / Math.max(0.35, 1 + A[0] * B[0] + A[1] * B[1]), ms = (A[0] + B[0]) * m, mo = (A[1] + B[1]) * m
    return { x: pen.X(s, o), z: pen.Z(s, o), mx: pen.sx * ms + pen.nx * mo, mz: pen.sz * ms + pen.nz * mo, s, o, ms, mo }
  })
  pen.sweep(pale, path, y1 + 0.1, [0, 0.02, 0.17, 0, 0.17, -0.06, 0.12, -0.1, 0.06, -0.2, 0, -0.22], false, false)
  const e = path.map((c) => [c.s + c.ms * 0.17, c.o + c.mo * 0.17]), rise = Math.min(0.62, t.r.eaves - y1 - 0.1), cover: Paint = p.code === 'gb' || p.code === 'us' ? { c: p.roof.color, skin: Skin.Roof, l: p.roof.surface } : dim(st.lead, 0.9), y = y1 + 0.1
  if (rise > 0.15 && canted) { const a = s0 + k * 0.9, b = s1 - k * 0.9; pen.face(cover, [e[0][0], y, 0, e[1][0], y, e[1][1], a, y + rise, 0]); pen.face(cover, [e[1][0], y, e[1][1], e[2][0], y, e[2][1], b, y + rise, 0, a, y + rise, 0]); pen.face(cover, [e[2][0], y, e[2][1], e[3][0], y, 0, b, y + rise, 0]) }
  else { const top = y + Math.min(0.09, rise); pen.face(cover, [e[1][0], y, e[1][1], e[2][0], y, e[2][1], e[3][0], top, 0, e[0][0], top, 0]); for (const s of [0, 1]) pen.face(cover, s ? [e[2][0], y, e[2][1], e[3][0], y, 0, e[3][0], top, 0] : [e[0][0], y, 0, e[1][0], y, e[1][1], e[0][0], top, 0]) }
  /* what carries it */
  if (ground) pen.sweep(dim(wallOf(st.stone.c, st.stone.l), 0.7), path, 0.4, [0, 0.03, 0.05, 0, 0.05, -0.4], false, false)
  else {
    pen.sweep(pale, path, y0 + 0.05, [0, 0.02, 0.09, 0, 0.09, -0.08, 0.04, -0.14, 0, -0.15], false, false)
    const u = y0 - 0.02
    pen.face(dim(wall, 0.8), [s0, u, 0, s1, u, 0, s1 - k, u, d, s0 + k, u, d])
    const n = Math.max(2, Math.round((s1 - s0) / 1.2))
    for (let i = 0; i < n; i++) console_(t, p.code === 'tr' ? dim(metal(st.trim.c), 1) : pale, s0 + k + 0.12 + ((s1 - s0 - k * 2 - 0.24) * i) / (n - 1), 0.14, u, 0.46, d * 0.9)
  }
}
const normal = (a: number[], b: number[]) => { const ds = b[0] - a[0], d = b[1] - a[1], l = Math.hypot(ds, d) || 1; return [-d / l, ds / l] }
