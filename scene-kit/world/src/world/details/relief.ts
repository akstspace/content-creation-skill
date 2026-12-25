import { rgb } from '../shapes'
import { dice, on, spare, type Hole, type Site } from './front'
import { console_ } from './mouldings'
import { F, dim, metal, trim, type Paint } from './pen'

/** Carved frame: the outer strips of the picture stand proud of the wall, so that the glass lies deep between them. e: sides, top, bottom in hundredths. */
export function surround(t: Site, layer: number, h: Hole, e: [number, number, number], o: number, seed: number, full: boolean) {
  const { pen } = t, W = h.w, H = h.h, a = h.s - W / 2, b = a + W, l = e[0] / 100, k = 1 - e[1] / 100, m = e[2] / 100, y = h.y, sl = a + l * W, sr = b - l * W, E = 0.012
  const strip = (u0: number, u1: number, v0: number, v1: number) => pen.part(layer, W, H, u0, u1, v0, v1, a + u0 * W, o, a + u1 * W, o, y + v0 * H, y + v1 * H, seed)
  strip(0, l, 0, 1); strip(1 - l, 1, 0, 1)
  if (k < 1) strip(l, 1 - l, k, 1)
  if (m > 0) strip(l, 1 - l, 0, m)
  // Edges towards the glass, then the outer ones
  pen.part(layer, W, H, l - E, l, m, k, sl, o, sl, 0, y + m * H, y + k * H, seed); pen.part(layer, W, H, 1 - l, 1 - l + E, m, k, sr, 0, sr, o, y + m * H, y + k * H, seed)
  if (k < 1) pen.patch(layer, W, H, [sl, y + k * H, 0, l, k + E, sr, y + k * H, 0, 1 - l, k + E, sr, y + k * H, o, 1 - l, k, sl, y + k * H, o, l, k], seed)
  if (!full) return
  pen.part(layer, W, H, 0, E, 0, 1, a, 0, a, o, y, y + H, seed); pen.part(layer, W, H, 1 - E, 1, 0, 1, b, o, b, 0, y, y + H, seed)
  if (m > 0 && y < 1.7) pen.patch(layer, W, H, [sl, y + m * H, o, l, m, sr, y + m * H, o, 1 - l, m, sr, y + m * H, 0, 1 - l, m - E, sl, y + m * H, 0, l, m - E], seed)
}

/** Open shutters hang off the wall on their hinges. Some are pulled to, and now and then one swings in the wind. */
export function leaves(t: Site, layer: number, h: Hole, m: [number, number, number, number], seed: number, roll: () => number, full: boolean) {
  const { pen, wall } = t, W = h.w, H = h.h, a = h.s - W / 2, u0 = m[0] / 100, u1 = m[1] / 100, v0 = m[2] / 100, v1 = m[3] / 100, y0 = h.y + v0 * H, y1 = h.y + v1 * H, T = 0.03, q = roll(), shut = q < 0.09 ? 3 : q < 0.13 ? 1 : q < 0.17 ? 2 : 0
  for (const right of [0, 1]) {
    const hinge = right ? a + (1 - u1) * W : a + u1 * W, out = right ? 1 : -1, closed = (shut & (right + 1)) > 0, k = roll(), g = closed ? Math.PI - 0.02 : full && k < 0.1 ? 0.5 + k * 9 : 0.03 + k * 0.1
    const w = closed ? (0.502 - u1) * W : (u1 - u0) * W, ca = Math.cos(g), sa = Math.sin(g), far = g > 0.3, B = closed ? 0.015 : 0.02
    // Where the leaf used to lean there is only wall
    if (far) pen.box(wall, right ? a + (1 - u1) * W : a, right ? a + W : a + u1 * W, h.y, h.y + H, 0, 0.008, F.Front)
    /** Point on the leaf: r from hinge 0 to tip 1, d from its back 0 to its front 1 */
    const at = (r: number, d: number): [number, number] => [hinge + out * ca * w * r - out * sa * T * d, B + sa * w * r + Math.abs(ca) * T * d * (ca < 0 ? -1 : 1) + (ca < 0 ? T : 0)]
    const quad = (p: [number, number], r: [number, number], ua: number, ub: number) => pen.part(layer, W, H, ua, ub, v0, v1, p[0], p[1], r[0], r[1], y0, y1, seed)
    const tip = right ? 1 - u0 : u0, root = right ? 1 - u1 : u1, E = 0.02 * (right ? -1 : 1)
    if (ca > 0) quad(right ? at(0, 1) : at(1, 1), right ? at(1, 1) : at(0, 1), right ? root : tip, right ? tip : root)
    if (far) { const L = right ? at(1, 0) : at(0, 0), R = right ? at(0, 0) : at(1, 0); quad(L, R, right ? tip : root, right ? root : tip) }
    if (full || far) quad(right ? at(1, 1) : at(1, 0), right ? at(1, 0) : at(1, 1), tip, tip + E)
    // Underside, seen from the street
    if (y0 > 1.7) { const L = right ? 0 : 1, R = 1 - L, p = at(L, 0), r = at(R, 0), i = at(R, 1), j = at(L, 1), ul = right ? root : tip, ur = right ? tip : root; if (ca > 0) pen.patch(layer, W, H, [p[0], y0, p[1], ul, v0, r[0], y0, r[1], ur, v0, i[0], y0, i[1], ur, v0 + 0.02, j[0], y0, j[1], ul, v0 + 0.02], seed) }
  }
}

const TIMBER: Record<string, [number, boolean]> = { 'in-jharokha': [0x9c5b43, false], 'in-raj-jharokha': [0xc79b58, false], 'tr-cumba': [0x8ea58a, true], 'tr-eg-cumba': [0xa79bb0, true], 'es-mirador': [0xe6e2d6, true], 'es-cierro': [0x22382c, true], 'es-an-cierro': [0xe4dfd0, true], 'es-no-galeria': [0xe8e6de, true], 'cn-bay': [0xd9d6cc, false], 'nl-erker': [0xe9e4d6, false], 'gb-sc-bay': [0, false] }
/** Windows whose picture is the front of something that hangs over the street: a box with the picture before it and slices of it on its sides. */
export function oriels(t: Site) {
  const { p, pen, st, pic } = t, id = p.windowId, layer = p.opening(id)
  if (!pic.oriel || p.kind < 0 || layer < 0) return
  const [hex, stacked] = TIMBER[id] ?? [0xd9d2c4, false], paint: Paint = hex ? trim(hex) : st.stone, roll = dice(t, 760)
  for (const f of t.fronts) {
    if (f.office || f.grade === 0) continue
    on(t, f)
    const B = f.b.bays, first = f.b.ground > 0 ? 0 : 1, all = id === 'es-no-galeria' || B < 3, mid = (B - 1) / 2, ground = id === 'nl-erker' || id === 'gb-sc-bay'
    for (const h of f.holes) {
      if (h.off || !spare(t, 900)) continue
      const low = h.f < first
      // Some stand on the ground in a front garden, the rest hang from the first floor up
      if (low ? !ground || f.garden < pic.oriel || h.i !== Math.round(mid) : f.floor(h.f) < 2.4 || (!all && Math.abs(h.i - mid) > (B > 5 ? 1.1 : 0.6))) continue
      const D = pic.oriel, W = h.w, H = h.h, a = h.s - W / 2, b = a + W, y0 = low ? 0.02 : h.y, y1 = h.y + H, seed = (p.seed * 11 + h.i * 0.31 + h.f * 0.17) % 1, u = Math.min(0.45, (D / W) * 0.9)
      pen.part(layer, W, H, 0, 1, 0, 1, a, D, b, D, h.y, y1, seed)
      pen.part(layer, W, H, 0, u, 0, 1, a, 0, a, D, h.y, y1, roll()); pen.part(layer, W, H, 1 - u, 1, 0, 1, b, D, b, 0, h.y, y1, roll())
      if (low) pen.box(st.stone, a, b, 0, h.y, 0, D, F.Front | F.Sides)
      const next = f.holes.find((q) => q.i === h.i && q.f === h.f + 1), under = f.holes.some((q) => q.i === h.i && q.f === h.f - 1 && q.rail)
      if (stacked && next && !next.off) pen.box(paint, a, b, y1, next.y, 0, D, F.Front | F.Sides)
      else {
        // Its own little roof, with a moulded edge
        const top = Math.min(y1 + (h.f + 1 < f.b.floors ? f.ch * 0.16 : 0.3), t.r.eaves), e = 0.09
        pen.mould(paint, a - 0.02, b + 0.02, y1 + 0.09, [0, 0.02, D + e, 0, D + e, -0.05, D + 0.03, -0.1, 0, -0.1])
        if (top - y1 > 0.12) { pen.face(st.lead, [a - 0.04, y1 + 0.1, D + e, b + 0.04, y1 + 0.1, D + e, b - 0.1, top, 0, a + 0.1, top, 0]); for (const r of [0, 1]) pen.face(st.lead, r ? [b + 0.04, y1 + 0.1, D + e, b + 0.04, y1 + 0.1, 0, b - 0.1, top, 0] : [a - 0.04, y1 + 0.1, 0, a - 0.04, y1 + 0.1, D + e, a + 0.1, top, 0]) }
      }
      if (!low && !(stacked && under)) {
        pen.box(dim(paint, 0.7), a, b, y0 - 0.06, y0, 0, D, F.Front | F.Sides | F.Bottom)
        if (h.y - 0.6 > p.min + f.b.ground) for (const s of W > 2 ? [a + 0.12, (a + b) / 2, b - 0.12] : [a + 0.12, b - 0.12]) console_(t, paint, s, 0.11, y0 - 0.06, 0.42, D * 0.9)
      }
      // `rail` marks it for the one above and keeps sills away
      h.rail = true; h.off = true
      f.take(a - 0.06, b + 0.06, y0 - 0.5, y1 + 0.35)
    }
  }
}

/** The third dimension of a cage in front of a window: lid, floor and sides; its front is in the picture. */
export function cage(t: Site, h: Hole, roll: () => number) {
  const { pen, p, st } = t, id = p.windowId, reja = p.code === 'es' || p.code === 'mx', c: Paint = reja || id === 'tr-demir' ? st.iron : id === 'cn-gd-cage' ? metal([0.2, 0.1, 0.055]) : id === 'cn-cage' ? metal([0.52, 0.53, 0.54]) : metal([0.62, 0.62, 0.6])
  const D = reja ? 0.2 : id === 'tr-demir' ? 0.24 : 0.42, a = h.s - h.w * 0.47, b = h.s + h.w * 0.47, y0 = h.y + 0.03, y1 = h.y + h.h * 0.96, n = Math.max(4, Math.round((b - a) / (reja ? 0.15 : 0.2))), r = reja ? 0.011 : 0.009
  for (let k = 0; k <= n; k++) pen.lath(c, a + ((b - a) * k) / n, y0, y1, D, r)
  for (const y of [y0, (y0 + y1) / 2, y1 - 0.03]) pen.box(c, a, b, y, y + 0.03, D - 0.012, D + 0.012, F.Front | F.Bottom)
  for (const right of [true, false]) pen.side(right ? b : a, D, right, () => { for (let k = 0; k < 3; k++) pen.lath(c, right ? (k * D) / 3 : ((k + 1) * D) / 3, y0, y1, 0, r); for (const y of [y0, (y0 + y1) / 2, y1 - 0.03]) pen.box(c, 0, D, y, y + 0.03, -0.012, 0.012, F.Front | F.Bottom) })
  if (reja) {
    // Stands on a moulded ledge under a small roof
    pen.mould(st.stone, a - 0.08, b + 0.08, y0, [0, 0, D + 0.05, 0, D + 0.05, -0.06, D - 0.03, -0.12, 0, -0.2]); pen.box(st.stone, a - 0.05, b + 0.05, y1, y1 + 0.07, 0, D + 0.05, F.Shown)
    return
  }
  pen.box(dim(c, 0.8), a, b, y0 - 0.02, y0, 0, D, F.Front | F.Bottom)
  if (id !== 'tr-demir') { const e = D + 0.12, q = roll(), m = p.code === 'cn' ? metal(rgb([0x3d6fa0, 0x4f8a6a, 0x9a9c98, 0xb7b9b4][Math.floor(q * 4)])) : metal([0.5, 0.5, 0.48]); pen.sheet(m, [a - 0.05, y1 - 0.02, e, b + 0.05, y1 - 0.02, e, b + 0.05, y1 + 0.12, 0, a - 0.05, y1 + 0.12, 0]) }
  // What people keep in there
  if (h.y > 1.5) for (let k = 0, m = Math.floor(roll() * 4); k < m; k++) { const s = a + 0.14 + roll() * Math.max(0.1, b - a - 0.4), w = 0.1 + roll() * 0.12, g = roll(); pen.box(trim(g < 0.3 ? [0.32, 0.13, 0.07] : g < 0.6 ? [0.5, 0.5, 0.48] : g < 0.8 ? [0.08, 0.16, 0.3] : [0.35, 0.05, 0.05]), s, s + w * 1.4, y0, y0 + 0.12 + w, 0.08, D - 0.08, F.Front | F.Sides | F.Top | F.Bottom) }
}
