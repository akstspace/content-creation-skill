import type { GableStyle } from '../looks/types'
import type { Plot } from '../plot'
import { Skin } from '../shapes'
import { F, dim, type Paint, type Pen } from './pen'
import type { Side } from './runs'
import type { Style } from './style'

/** Height of a line of s, y pairs (right to left) at s. */
export function heightOn(line: number[], s: number) {
  for (let i = 0; i + 3 < line.length; i += 2) {
    const a = line[i], b = line[i + 2]
    if ((s <= a + 1e-6 && s >= b - 1e-6) || (s >= a && s <= b)) return Math.abs(a - b) < 1e-6 ? Math.max(line[i + 1], line[i + 3]) : line[i + 1] + ((a - s) / (a - b)) * (line[i + 3] - line[i + 1])
  }
  return -Infinity
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** A window in the gable if there is room for one. */
export function attic(pen: Pen, p: Plot, q: Side, st: Style, E: number, line: number[], hole: number[]) {
  const id = p.windowId, size = p.openingSize(id), layer = p.opening(id)
  if (layer < 0 || p.area < 40 || !q.wall || size[0] > 2.9 || q.wall.street === Infinity && p.rand(230) < 0.5) return
  let peak = 0, at = 0
  for (let i = 0; i < line.length; i += 2) if (line[i + 1] > peak) { peak = line[i + 1]; at = line[i] }
  const mid = Math.abs(at - q.l / 2) < 1 ? q.l / 2 : at
  fit(pen, p, st, layer, size, mid, E + 0.75, line, 0.45, 1, hole)
}
/** Largest version of a window that stays under the line. */
function fit(pen: Pen, p: Plot, st: Style, layer: number, size: [number, number], mid: number, y: number, line: number[], margin: number, k: number, hole?: number[]) {
  for (let n = 0; n < 4; n++, k *= 0.82) {
    const w = size[0] * k, h = size[1] * k
    if (w < 0.45) return false
    if (Math.min(heightOn(line, mid - w / 2), heightOn(line, mid + w / 2)) - margin < y + h) continue
    pen.opening(layer, mid - w / 2, mid + w / 2, y, y + h, 0.012, (p.seed * 7 + mid * 0.13 + y * 0.37) % 1)
    pen.box(st.stone, mid - w / 2 - 0.07, mid + w / 2 + 0.07, y - 0.08, y, 0, 0.07)
    hole?.push(mid - w / 2, mid + w / 2, y, y + h)
    return y + h
  }
  return false
}

/** Posts, rails and braces in the triangle of a timber-framed gable; `hole` is the window. */
export function frameGable(pen: Pen, wood: Paint, E: number, l: number, line: number[], hole: number[]) {
  const W = 0.16, o = 0.03, face = F.Front | F.Sides | F.Bottom, [a, b, y0, y1] = hole.length ? hole : [l / 2, l / 2, -1, -1]
  let peak = 0
  for (let i = 1; i < line.length; i += 2) peak = Math.max(peak, line[i])
  /** Where the roof comes down to height y on the left and on the right */
  const span = (y: number) => { let s0 = 0, s1 = l; while (s0 < l / 2 && heightOn(line, s0) < y + 0.2) s0 += 0.05; while (s1 > l / 2 && heightOn(line, s1) < y + 0.2) s1 -= 0.05; return [s0, s1] }
  const rows = [E + 0.02]
  for (let y = y0 > 0 ? y0 - W - 0.08 : E + 1.4; y < peak - 0.8; y = y0 > 0 && y < y0 ? y1 : y + 1.3) rows.push(y)
  rows.forEach((y, k) => {
    const [s0, s1] = span(y + W), high = rows[k + 1] ?? peak
    if (s1 - s0 < 0.5) return
    pen.box(wood, s0, s1, y, y + W, 0, k ? o : o + 0.05, face | F.Top)
    const window = y < y1 && high > y0 + 0.05, n = Math.max(2, Math.round((s1 - s0) / 1.15)), posts = Array.from({ length: n - 1 }, (_, i) => s0 + ((i + 1) / n) * (s1 - s0) - W / 2).filter((s) => !window || s + W < a - 0.35 || s > b + 0.35)
    if (window) posts.push(a - W, b)
    posts.sort((u, v) => u - v)
    for (const s of posts) { const top = Math.min(high, heightOn(line, s) - 0.12, heightOn(line, s + W) - 0.12); if (top - y > 0.4) pen.box(wood, s, s + W, y + W, top, 0, o, F.Front | F.Sides) }
    // Braces lean towards the middle
    for (const m of [0, 1]) { const s = m ? posts[posts.length - 1] : posts[0], e = m ? Math.min(s1, s + 1.1) : Math.max(s0, s + W - 1.1), h = Math.min(high, heightOn(line, s) - 0.15) - y - W; if (posts.length && h > 0.6 && Math.abs(e - s) > 0.5) pen.prism(wood, m ? [e - 0.16, y + W, e, y + W, s + W + 0.12, y + W + h, s + W, y + W + h - 0.1] : [e, y + W, e + 0.16, y + W, s, y + W + h - 0.1, s - 0.12, y + W + h], 0, o * 0.85, { convex: true }) }
  })
}

/**
 * The decorated front of a Dutch house. `line` is where the roof behind it meets the facade; the gable covers it.
 * Frame: s from 0 to l, E is where the wall below stops.
 */
export function ornate(pen: Pen, p: Plot, st: Style, style: GableStyle, l: number, E: number, line: number[]) {
  const wall: Paint = { c: p.wall.color, skin: Skin.Wall, l: p.wall.surface }, D = 0.34, c = l / 2
  let peak = 0
  for (let i = 1; i < line.length; i += 2) peak = Math.max(peak, line[i])
  const H = peak - E, stone = st.stone, half: number[] = []
  /** Mirror the right half of an outline (from the bottom right corner to the middle) */
  const full = (h: number[]) => { const o = [...h]; for (let i = h.length - 2; i >= 0; i -= 2) if (Math.abs(h[i] - c) > 1e-4) o.push(l - h[i], h[i + 1]); return o }
  const slab = (rim: number[], back = true) => { pen.plate(wall, [0, E, l, E, ...rim]); if (back) { pen.prism(wall, [0, E, l, E, ...rim], -D, 0, { front: false, back: true, rim: null }); pen.ribbon(wall, [l, E, ...rim, 0, E], -D, 0) } }

  if (style === 'step') {
    const n = Math.max(3, Math.min(8, Math.round(c / 0.46))), cap = Math.max(0.24, Math.min(0.42, c * 0.13)), w = (c - cap) / n
    let y = E
    for (let i = 0; i < n; i++) {
      const s = l - i * w, top = heightOn(line, s - w) + 0.16
      half.push(s, y, s, top)
      // Every step has its own slab, a little wider than the brick
      for (const m of [0, 1]) { const a = m ? s - w - 0.0 : l - s - 0.05, b = m ? s + 0.05 : l - s + w; pen.box(stone, a, b, top, top + 0.085, -D - 0.04, 0.05) }
      y = top
    }
    const top = peak + 0.42
    half.push(c + cap, y, c + cap, top)
    slab(full(half))
    pen.box(stone, c - cap - 0.06, c + cap + 0.06, top, top + 0.09, -D - 0.05, 0.07)
    pen.prism(stone, [c - cap * 0.55, top + 0.09, c + cap * 0.55, top + 0.09, c, top + 0.09 + cap * 0.8], -D * 0.7, -0.03, { back: true })
    // A pilaster runs up into the top step
    pen.box(wall, c - cap * 0.62, c + cap * 0.62, E + H * 0.62, top - 0.02, 0, 0.1)
  } else if (style === 'neck') {
    const nw = Math.max(1.5, Math.min(l * 0.46, 2.9)) / 2, sh = E + 0.34, top = peak + 0.05
    half.push(l, E, l, sh, c + nw, sh, c + nw, top)
    slab(full(half))
    // Claw pieces: sandstone filling the corner between shoulder and neck in one hollow curve
    const cl = c - nw, ch = Math.max(heightOn(line, c + nw) - sh + 0.45, (top - sh) * 0.72)
    for (const m of [1, -1]) {
      const claw: number[] = [], S = (v: number) => c + m * v
      for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; claw.push(S(nw + cl * (1 - Math.sin(a)) * 0.97 + 0.02), sh + 0.24 + (ch - 0.24) * (1 - Math.cos(a))) }
      const o = m > 0 ? [S(nw), sh, S(c - 0.02), sh, ...claw] : reverse([S(nw), sh, S(c - 0.02), sh, ...claw])
      pen.prism(stone, o, -0.2, 0.05, { back: true })
      // Rolled ends
      const roll = (s: number, y: number, r: number) => { const q: number[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28318; q.push(s + Math.cos(a) * r, y + Math.sin(a) * r) } pen.prism(stone, q, -0.22, 0.1, { convex: true, back: true }) }
      roll(S(c - 0.26), sh + 0.24, 0.2); roll(S(nw + 0.16), sh + ch - 0.06, 0.13)
    }
    pen.box(stone, -0.03, l + 0.03, sh - 0.12, sh, -D - 0.02, 0.09)
    crest(pen, stone, wall, c, nw, top, p.rand(231) < 0.55)
  } else if (style === 'bell') {
    // Hollow at the foot, full at the shoulders
    const tw = Math.max(0.5, l * 0.13), top = peak + 0.12, y0 = E + 0.32, n = 12
    half.push(l, E, l, y0)
    for (let i = 1; i <= n; i++) {
      const k = i / n, e = k < 0.55 ? 1 - Math.sin((k / 0.55) * Math.PI / 2) : 0
      const s = k < 0.55 ? lerp(c + tw + (c - tw) * 0.5, l, e) : c + tw + (c - tw) * 0.5 * Math.cos(((k - 0.55) / 0.45) * Math.PI / 2) ** 0.8
      const y = k < 0.55 ? lerp(y0, lerp(y0, top, 0.56), 1 - Math.cos((k / 0.55) * Math.PI / 2)) : lerp(lerp(y0, top, 0.56), top, Math.sin(((k - 0.55) / 0.45) * Math.PI / 2))
      half.push(s, Math.max(y, heightOn(line, Math.min(s, l)) + 0.1))
    }
    const rim = full(half)
    slab(rim)
    pen.capping(stone, rim.slice(2, -2), 0.13, -D - 0.03, 0.08, -D, 0)
    for (const m of [0, 1]) pen.box(stone, m ? l - 0.42 : -0.06, m ? l + 0.06 : 0.42, y0 - 0.1, y0 + 0.13, -D - 0.03, 0.12)
    crest(pen, stone, wall, c, tw, top + 0.1, true)
  } else {
    // Spout: a plain triangle with an upright end, on warehouses
    const sw = Math.max(0.42, Math.min(0.62, l * 0.09)), top = peak + 0.42, y0 = E + 0.45, k = (heightOn(line, c + sw) + 0.28 - y0) / (c - sw)
    half.push(l, E, l, y0, c + sw, y0 + k * (c - sw), c + sw, top)
    slab(full(half))
    for (const m of [0, 1]) {
      const a = m ? [l + 0.02, y0, c + sw, y0 + k * (c - sw)] : [c - sw, y0 + k * (c - sw), -0.02, y0]
      pen.capping(stone, a, 0.09, -D - 0.04, 0.05, -D, 0)
      pen.box(stone, m ? l - 0.38 : -0.05, m ? l + 0.05 : 0.38, y0 - 0.14, y0 + 0.03, -D - 0.04, 0.09)
    }
    pen.box(stone, c - sw - 0.07, c + sw + 0.07, top, top + 0.11, -D - 0.05, 0.08)
  }

  /* windows and loading doors in the gable, the hoisting beam above them */
  const id = p.windowId, size = p.openingSize(id), layer = p.opening(id)
  let y: number | false = E + (H > 4.4 ? 0.25 : 0.5)
  if (layer >= 0 && size[0] < 2.9) {
    if (H > 4.4 && l > 4.6) { const x = l * 0.25; fit(pen, p, st, layer, size, c - x, y, line, 0.2, 0.62); fit(pen, p, st, layer, size, c + x, y, line, 0.2, 0.62) }
    y = fit(pen, p, st, layer, size, c, y, line, style === 'neck' ? 0 : 0.35, 0.86)
    if (y !== false && peak - y > 1.9) { const z = fit(pen, p, st, layer, size, c, y + 0.7, line, 0.2, 0.5); if (z !== false) y = z }
  }
  if (p.rand(232) < (p.look.extras.hoist ?? 0)) hoist(pen, st, c, Math.min(peak - 0.05, (y || E + H * 0.6) + 0.32))
  // Iron ties that hold the floors to the wall
  if (p.rand(233) < 0.7) for (const s of [0.22, 0.78]) { const z = E + 0.12; pen.box(st.iron, l * s - 0.025, l * s + 0.025, z - 0.36, z + 0.36, 0, 0.035, F.Front | F.Sides) }
}
const reverse = (o: number[]) => { const r: number[] = []; for (let i = o.length - 2; i >= 0; i -= 2) r.push(o[i], o[i + 1]); return r }

/** Triangular or rounded pediment on top of a neck or bell. */
function crest(pen: Pen, stone: Paint, wall: Paint, c: number, w: number, y: number, round: boolean) {
  const W = w + 0.14, h = round ? w * 0.62 : w * 0.55, th = 0.12, o0 = -0.36, o1 = 0.07
  pen.box(stone, c - W, c + W, y, y + th, o0, o1 + 0.06)
  const arch: number[] = []
  if (round) for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; arch.push(c + Math.cos(a) * w, y + th + Math.sin(a) * h) }
  else arch.push(c + w, y + th, c, y + th + h, c - w, y + th)
  pen.prism(dim(stone, 0.92), arch, o0 + 0.05, o1 - 0.05, { back: true, rim: null })
  pen.capping(stone, arch, 0.09, o0, o1 + 0.03, o0 + 0.05, o1 - 0.05)
  void wall
  const b = y + th + h + 0.07
  pen.lathe(stone, pen.X(c, -0.15), pen.Z(c, -0.15), b, [0.09, 0, 0.05, 0.08, 0.13, 0.2, 0.1, 0.32, 0, 0.42], 6)
}

/** Beam with a hook for hauling furniture up. */
export function hoist(pen: Pen, st: Style, s: number, y: number, from = 0) {
  const o = from + 0.95, dark = dim(st.trim, 0.9)
  pen.box(dark, s - 0.08, s + 0.08, y, y + 0.2, from, o, F.Shown)
  pen.box(st.lead, s - 0.1, s + 0.1, y + 0.2, y + 0.225, from, o + 0.03, F.Shown)
  pen.pipe(st.iron, [s, y, o - 0.14], [s, y - 0.1, o - 0.14], 0.012, 4)
  pen.pipe(st.iron, [s, y - 0.1, o - 0.14], [s, y - 0.17, o - 0.09], 0.014, 4)
  pen.pipe(st.iron, [s, y - 0.17, o - 0.09], [s, y - 0.21, o - 0.15], 0.014, 4)
  pen.pipe(st.iron, [s, y - 0.21, o - 0.15], [s, y - 0.16, o - 0.2], 0.014, 4)
}
