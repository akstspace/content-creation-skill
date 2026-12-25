import { rgb, type RGB } from '../shapes'
import { close, dice, on, spare, type Front, type Site } from './front'
import { letters } from './letters'
import { F, cloth, dim, glass, metal, trim, wallOf, type Paint } from './pen'

const SOUTH = new Set(['it', 'es', 'gr', 'tr', 'in', 'th', 'cn', 'br', 'mx']), BLACK: RGB = [0.02, 0.02, 0.022]

/** What the gas board, the electrician and the landlord have screwed to the front: boxes, vents, pipes and cables. */
export function fixtures(t: Site) {
  const { p, pen, st, region } = t, { code, hood } = p
  if (p.kind < 0 || p.min > 0.5 || p.area < 34) return
  const roll = dice(t, 700), homes = hood !== 'biz' && hood !== 'works'
  for (const f of t.fronts) {
    if (f.grade < 1 || f.bent && f.q.l < 2.5) continue
    on(t, f)
    const { l } = f.q, top = p.min + f.b.ground, plain = f.b.ground === 0
    for (const s of f.shops) f.take(s.s - s.w / 2, s.s + s.w / 2, 0, top)
    /** A free spot along the wall for something w by h at height y; near the door or the end of the wall when asked */
    const spot = (w: number, y: number, h: number, near?: number) => {
      for (let i = 0; i < 5; i++) { const s = near !== undefined ? near + (i % 2 ? -1 : 1) * (0.3 + w / 2 + (i >> 1) * 0.35) : 0.3 + w / 2 + roll() * Math.max(0.01, l - 0.6 - w); if (f.free(s - w / 2, s + w / 2, y, y + h, 0.05)) { f.take(s - w / 2, s + w / 2, y, y + h); return s } }
      return null
    }
    const door = f.door ? f.door.s : roll() < 0.5 ? 0.6 : l - 0.6
    /* cables sag from clip to clip under the first floor, and climb to the roof */
    if (SOUTH.has(code) && homes && p.rand(701) < (code === 'in' || code === 'th' ? 0.9 : 0.6) && region !== 'gr-cy' && l > 3 && f.grade > 0 && spare(t)) {
      const y = plain ? f.floor(1) - 0.16 : top + 0.14, c = trim(BLACK), n = Math.max(1, Math.round(l / 2.4)), many = code === 'in' || code === 'th' ? 3 : code === 'cn' ? 2 : 1
      close(t, () => {
        for (let q = 0; q < many; q++) for (let k = 0; k < n; k++) { const a = (k / n) * l, b = ((k + 1) / n) * l, sag = 0.02 + roll() * (many > 1 ? 0.16 : 0.05), y0 = y - q * 0.05; pen.cable(c, [a, y0, 0.03 + q * 0.012], [b, y0, 0.03 + q * 0.012], sag, 0.011, 2) }
        for (let k = 0; k <= n; k++) pen.box(st.iron, (k / n) * l - 0.02, (k / n) * l + 0.02, y - 0.1, y + 0.03, 0, 0.045, F.Front | F.Sides)
        const s = roll() < 0.5 ? 0.12 : l - 0.12
        if (t.r.eaves - y > 0.8 && f.free(s - 0.02, s + 0.02, y, t.r.eaves - 0.3, 0)) pen.box(c, s - 0.009, s + 0.009, y, t.r.eaves - 0.3, 0, 0.018, F.Front | F.Sides)
      })
      // Meters hang in a cluster where the bundle comes down, wires and all
      if (many > 1 && f.grade > 1) { const s = spot(0.62, 1.35, 0.8, door); if (s !== null) close(t, () => { for (let k = 0; k < 4; k++) { const a = s - 0.29 + (k % 2) * 0.31, b = 1.38 + (k >> 1) * 0.38; pen.box(metal([0.42, 0.42, 0.4]), a, a + 0.24, b, b + 0.32, 0, 0.11, F.Shown); pen.box(glass([0.02, 0.025, 0.025]), a + 0.05, a + 0.19, b + 0.16, b + 0.27, 0.11, 0.115, F.Front); pen.cable(c, [a + 0.12, b + 0.32, 0.05], [s + (k - 1.5) * 0.04, y, 0.03], -0.05, 0.008, 2) } }) }
    }
    /* gas: a yellow or grey pipe up the wall with a branch at every floor */
    if (['it', 'tr', 'cn', 'es', 'gr'].includes(code) && homes && p.rand(702) < 0.55 && region !== 'gr-cy' && region !== 'cn-jn' && f.b.floors > 1 && t.r.eaves > top + 2 && spare(t)) {
      const s = spot(0.1, Math.max(top, 0.3), t.r.eaves - 0.7 - Math.max(top, 0.3)), c = trim(code === 'it' && p.rand(703) < 0.5 ? dim(t.wall, 0.95).c : code === 'es' ? [0.5, 0.5, 0.48] : [0.62, 0.42, 0.05])
      if (s !== null) {
        const y0 = top || 0.55, side = s < l / 2 ? 1 : -1
        pen.box(c, s - 0.014, s + 0.014, y0, t.r.eaves - 0.75, 0.02, 0.05, F.Front | F.Sides)
        close(t, () => { for (let k = 0; k < f.b.floors; k++) { const y = f.floor(k) + 0.42; if (y > y0) pen.box(c, side > 0 ? s : s - 0.45, side > 0 ? s + 0.45 : s, y, y + 0.022, 0.025, 0.048, F.Front | F.Bottom) } if (plain) pen.box(metal([0.45, 0.46, 0.45]), s - 0.17, s + 0.17, 0.35, 0.8, 0, 0.17, F.Shown) })
      }
    }
    if (!plain) {
      if (f.grade > 1) signsOver(t, f, roll)
      continue
    }
    // Glass from the pavement up has room for none of this.
    if (f.office) { if (f.grade > 1 && f.door) close(t, () => plaque(t, f, f.door!.s, roll())); continue }
    close(t, () => {
      /* meter cupboards */
      if (homes && (code !== 'nl' && code !== 'de') && (f === t.main || roll() < 0.3)) {
        const [w, h, y, d, c]: [number, number, number, number, Paint] = code === 'gb' ? [0.42, 0.6, 0.45, 0.06, trim([0.66, 0.65, 0.6])] : code === 'us' ? [0.28, 0.42, 1.35, 0.1, metal([0.4, 0.41, 0.41])] : code === 'fr' ? [0.36, 0.5, 0.55, 0.012, dim(t.wall, 0.86)] : code === 'jp' ? [0.2, 0.32, 1.45, 0.1, metal([0.55, 0.55, 0.52])] : [0.4, 0.55, 0.7, 0.02, metal([0.46, 0.47, 0.46])]
        const s = spot(w, y, h, door)
        if (s !== null) {
          pen.box(c, s - w / 2, s + w / 2, y, y + h, 0, d, F.Shown); pen.box(dim(c, 0.55), s - w / 2 + 0.025, s + w / 2 - 0.025, y + 0.025, y + 0.032, d, d + 0.002, F.Front); pen.box(dim(c, 0.3), s + w / 2 - 0.06, s + w / 2 - 0.035, y + h * 0.5, y + h * 0.5 + 0.03, d, d + 0.004, F.Front)
          if (code === 'us') { pen.lathe(glass([0.05, 0.055, 0.055]), pen.X(s, d + 0.03), pen.Z(s, d + 0.03), y + h * 0.42, [0.075, 0, 0.075, 0.15, 0, 0.16], 7); pen.box(metal([0.4, 0.41, 0.41]), s - 0.02, s + 0.02, y + h, Math.min(f.floor(1) + 1.2, t.r.eaves - 0.2), 0.02, 0.06, F.Front | F.Sides) }
          if (code === 'jp') { const g = metal([0.5, 0.5, 0.47]); pen.box(glass([0.05, 0.055, 0.05]), s - 0.07, s + 0.07, y + 0.17, y + 0.28, d, d + 0.006, F.Front); pen.box(g, s - 0.012, s + 0.012, y - 0.9, y, 0.03, 0.055, F.Front | F.Sides); pen.box(g, s + 0.16, s + 0.36, 0.5, 0.75, 0.03, 0.15, F.Shown); pen.box(g, s + 0.19, s + 0.21, 0.05, 0.5, 0.07, 0.095, F.Front | F.Sides) }
        }
      }
      /* air bricks and vents */
      const vents = ['gb', 'nl', 'us', 'it', 'es', 'fr', 'de', 'jp'].includes(code) ? Math.min(4, Math.round(l / 2.6)) : 0, vc = code === 'gb' ? trim([0.28, 0.12, 0.07]) : code === 'jp' ? metal([0.3, 0.3, 0.29]) : trim([0.12, 0.12, 0.115]), vw = code === 'jp' ? 0.4 : code === 'nl' ? 0.16 : 0.22, vh = code === 'nl' ? 0.08 : 0.15
      for (let k = 0; k < vents; k++) {
        const s = ((k + 0.5) / vents) * l, y = code === 'it' ? 2.35 : 0.16
        if (!f.free(s - vw / 2, s + vw / 2, y, y + vh)) continue
        pen.box(vc, s - vw / 2, s + vw / 2, y, y + vh, 0, 0.052, F.Front | F.Top | F.Sides)
        for (let q = 0; q < 3; q++) pen.box(dim(vc, 0.3), s - vw / 2 + 0.015, s + vw / 2 - 0.015, y + 0.02 + (q * (vh - 0.02)) / 3, y + 0.005 + ((q + 0.7) * (vh - 0.01)) / 3, 0.052, 0.054, F.Front)
      }
      if (f.grade < 2) return
      /* number, name and alarm */
      const d = f.door
      if (d) plaque(t, f, d.s, roll())
      if (['gb', 'nl', 'es', 'us', 'fr'].includes(code) && roll() < 0.3) { const y = f.floor(1) + 0.35, s = spot(0.3, y, 0.36); if (s !== null) { const c = trim(rgb([0xd8c22a, 0x1f4fa0, 0xe6e4dc, 0xb03028][Math.floor(roll() * 4)])); pen.prism(c, [s - 0.12, y, s + 0.12, y, s + 0.15, y + 0.14, s + 0.09, y + 0.32, s - 0.09, y + 0.32, s - 0.15, y + 0.14], 0, 0.08, { convex: true }) } }
      if (code === 'us' && (hood === 'old' || hood === 'flats' || hood === 'biz')) { const s = spot(0.4, 0.5, 0.35); if (s !== null) { const brass = metal([0.5, 0.33, 0.1]); for (const m of [-0.1, 0.1]) pen.pipe(brass, [s, 0.68, 0], [s + m, 0.66, 0.24], 0.06, 7); pen.lathe(brass, pen.X(s, 0.01), pen.Z(s, 0.01), 0.56, [0.12, 0, 0.12, 0.24, 0, 0.25], 7); for (const m of [-0.1, 0.1]) pen.pipe(trim([0.35, 0.02, 0.02]), [s + m, 0.66, 0.24], [s + m * 1.12, 0.655, 0.28], 0.066, 7) } }
      /* drains of kitchens and air conditioners in thin plastic */
      if (['in', 'cn', 'th', 'gb', 'br', 'jp', 'ke'].includes(code) && homes && f.b.floors > 1) { const s = spot(0.1, 0.05, t.r.eaves - 0.6); if (s !== null) { const c = trim(code === 'gb' ? [0.03, 0.03, 0.03] : [0.5, 0.5, 0.48]), r = code === 'gb' ? 0.05 : 0.028; pen.pipe(c, [s, 0.08, r + 0.02], [s, t.r.eaves - 0.62, r + 0.02], r, 5); for (let k = 1; k < f.b.floors; k++) pen.pipe(c, [s, f.floor(k) + 0.55, r + 0.02], [s + 0.3, f.floor(k) + 0.75, 0.01], r * 0.8, 4) } }
    })
    if (f.grade > 1) { cellar(t, f, roll); guards(t, f); if (hood !== 'works') dado(t, f) }
  }
}

/** House number, name plate and what else hangs beside a door. */
function plaque(t: Site, f: Front, at: number, k: number) {
  const { p: { code, hood }, pen, st } = t, d = f.door!, right = k < 0.5, y = 1.72, s = at + (right ? 1 : -1) * (d.w / 2 + 0.33)
  if (!f.free(s - 0.1, s + 0.1, y, y + 0.16, 0.02)) return
  const blue: Paint = trim([0.02, 0.05, 0.2]), white = trim([0.75, 0.74, 0.7]), brass = metal([0.52, 0.38, 0.14]), dark = trim(BLACK)
  const [plate, ink] = code === 'fr' || code === 'it' && k < 0.8 || code === 'nl' && k < 0.4 || code === 'de' ? [blue, white] : code === 'es' || code === 'gr' ? [white, blue] : code === 'gb' || code === 'us' ? [dark, brass] : code === 'in' ? [trim([0.3, 0.05, 0.03]), white] : code === 'tr' ? [trim([0.35, 0.03, 0.03]), white] : [white, dark]
  pen.box(plate, s - 0.09, s + 0.09, y, y + 0.13, 0, 0.012, F.Shown)
  letters(t, ink, String(1 + Math.floor(k * k * 160)), s - 0.075, s + 0.075, y + 0.025, 0.08, 0.014)
  f.take(s - 0.1, s + 0.1, y, y + 0.15)
  // Brass plates of doctors and lawyers, or a letter box
  const y1 = 1.12, w = hood === 'flats' ? 0.5 : 0.3
  if (['de', 'it', 'us', 'jp', 'tr', 'gr', 'br', 'mx', 'ae'].includes(code) && f.free(s - w / 2, s + w / 2, y1, y1 + 0.4, 0.02)) {
    const c = code === 'jp' || code === 'us' ? dark : code === 'it' ? brass : metal([0.4, 0.41, 0.42]), n = hood === 'flats' ? 3 : 1
    for (let i = 0; i < n; i++) { const a = s - w / 2 + (i / n) * w, b = s - w / 2 + ((i + 1) / n) * w - 0.012; pen.box(c, a, b, y1, y1 + 0.36, 0, 0.1, F.Shown); pen.box(dim(c, 0.25), a + 0.03, b - 0.03, y1 + 0.27, y1 + 0.29, 0.1, 0.103, F.Front); pen.box(white, a + 0.04, b - 0.05, y1 + 0.18, y1 + 0.21, 0.1, 0.103, F.Front) }
  }
  void st
}

/** Windows of a cellar behind bars, coal holes, or steel doors to a basement below a shop. */
function cellar(t: Site, f: Front, roll: () => number) {
  const { p: { code, hood }, pen, st, p } = t, low = f.low - p.min
  if (hood !== 'old' && !(hood === 'row' && code !== 'jp') || low < 0.75) return
  if (!['de', 'nl', 'fr', 'it', 'us', 'gb', 'es'].includes(code) || p.rand(710) > 0.6) return
  for (const h of f.holes) {
    if (h.f > 0 || h.off || roll() < 0.35 || !spare(t)) continue
    const w = Math.min(0.42, h.w * 0.36), y = 0.1, H = Math.min(0.34, low - 0.42)
    if (H < 0.16) return
    close(t, () => {
      const o = 0.055
      pen.box(glass([0.008, 0.009, 0.01]), h.s - w, h.s + w, y, y + H, o - 0.03, o - 0.004, F.Front)
      // Stone round it, bars in front
      for (const s of [h.s - w - 0.07, h.s + w]) pen.box(st.stone, s, s + 0.07, y - 0.05, y + H + 0.07, 0, o + 0.03, F.Front | F.Sides)
      pen.box(st.stone, h.s - w, h.s + w, y + H, y + H + 0.07, 0, o + 0.03, F.Front | F.Bottom | F.Top)
      for (let k = 1; k < 6; k++) pen.lath(st.iron, h.s - w + (k / 6) * 2 * w, y, y + H, o + 0.02, 0.008)
      pen.box(st.iron, h.s - w, h.s + w, y + H / 2, y + H / 2 + 0.018, o, o + 0.024, F.Front)
    })
  }
}
/** Stones that keep wheels off the corners of a gateway, and steel on the edges of works. */
function guards(t: Site, f: Front) {
  const { p, pen, st } = t, d = f.door
  if (d && d.w > 1.9 && (p.code === 'fr' || p.code === 'it' || p.code === 'es' || p.code === 'de') && p.hood === 'old') close(t, () => { for (const s of [d.s - d.w / 2 - 0.14, d.s + d.w / 2 + 0.14]) pen.lathe(dim(st.stone, 0.75), pen.X(s, 0.12), pen.Z(s, 0.12), 0, [0.19, 0, 0.16, 0.3, 0.1, 0.52, 0, 0.58], 7) })
  if (p.hood === 'works') close(t, () => { for (const s of [0, f.q.l - 0.1]) { pen.box(trim([0.62, 0.45, 0.03]), s, s + 0.1, 0, 1.1, 0, 0.02, F.Front | F.Sides | F.Top); for (let k = 0; k < 3; k++) pen.plate(trim(BLACK), [s, 0.12 + k * 0.36, s + 0.1, 0.22 + k * 0.36, s + 0.1, 0.38 + k * 0.36, s, 0.28 + k * 0.36], 0.021) } })
}
/** Lower part of the wall in another colour, painted up to the sill to hide the dirt. */
function dado(t: Site, f: Front) {
  const { p, pen, region } = t, { code } = p, odd = code === 'mx' ? 0.6 : region === 'es-an' ? 0.75 : region === 'br-ba' ? 0.4 : code === 'br' ? 0.4 : code === 'in' ? 0.35 : code === 'gr' && !region ? 0.25 : code === 'tr' || code === 'th' ? 0.25 : region === 'it-so' ? 0.4 : 0
  if (p.rand(711) > odd || p.hood === 'biz' || t.made === 'stone') return
  const h = Math.min(f.low - p.min - 0.12, 0.95), k = p.rand(712), c = rgb((region === 'es-an' ? [0xc98a2a, 0x9c5a2a, 0x3b6ea5, 0x8a8a84] : code === 'mx' ? [0x7a2f22, 0x24476b, 0x8a5a1c, 0x3a5a3a, 0x5a2d4a] : code === 'in' ? [0x7a3a2a, 0x2f5a78, 0x4a4a46, 0x8a5a2a] : [0x6a6a64, 0x7a4a34, 0x3f5a70])[Math.floor(k * 3.99)])
  if (h < 0.3) return
  for (const [a, b] of f.foot(0.04)) pen.box({ ...wallOf(c, p.wall.surface) }, a, b, 0, h, 0, 0.049, F.Front | F.Top)
}
/** Above a shop: a flag, the brackets of an old sign, a lamp. */
function signsOver(t: Site, f: Front, roll: () => number) {
  const { p, pen, st } = t, y = p.min + f.b.ground + 0.5
  if (p.code !== 'us' || p.rand(713) > 0.14 || !spare(t)) return
  const s = 0.6 + roll() * Math.max(0.1, f.q.l - 1.2)
  if (!f.free(s - 0.1, s + 0.1, y, y + 1)) return
  flag(t, s, y, st.iron)
  void pen
}
/** Stars and stripes on a slanting pole. */
function flag(t: Site, s: number, y: number, iron: Paint) {
  const { pen } = t, a: [number, number, number] = [s, y, 0.02], b: [number, number, number] = [s, y + 1.05, 1.1]
  pen.pipe(iron, a, b, 0.016, 5)
  pen.side(s, 1.05, true, () => {
    const red = cloth([0.42, 0.02, 0.03]), white = cloth([0.7, 0.68, 0.64])
    // Seen from the side: hangs down from the pole in folds
    for (let k = 0; k < 7; k++) { const x0 = 0.02 + k * 0.1, x1 = x0 + 0.1, top = (x: number) => y + 1.0 - x * 0.95, w = (x: number) => Math.sin(x * 11) * 0.035; pen.sheet(k % 2 ? white : red, [x0, top(x0) - 0.95, w(x0) * 1.6, x1, top(x1) - 0.95, w(x1) * 1.6, x1, top(x1), 0, x0, top(x0), 0]) }
    pen.box(cloth([0.02, 0.03, 0.12]), 0.02, 0.36, y + 0.6, y + 0.8, 0.02, 0.05, F.Front | F.Back)
  })
}
