import table from './landmarks.json'
/**
 * Famous buildings that have a model of their own, made by tools/landmarks. `turn` is the way their front looks, in degrees
 * clockwise from north; `clear` and `solid` are rectangles [x, z, width, depth, degrees] or circles [x, z, radius] in metres,
 * before turning, with the front towards -z. Within `quiet` metres nothing modern stands: houses of unknown height are low, and
 * plain ones of `stone` where that is given.
 */
export interface Landmark { at: number[]; turn: number; up?: number; clear: number[][]; solid?: number[][]; quiet?: number; stone?: number }
export const LANDMARKS = table as Record<string, Landmark>

/** The landmarks on one map tile (zoom 14), in its units: what they clear away and what nobody can walk through */
export function marksOn(tx: number, ty: number, extent: number) {
  const n = 2 ** 14, out: { x: number; y: number; reach: number; clears(x: number, y: number): boolean; solid: number[][]; quiet: number; stone?: number }[] = []
  for (const l of Object.values(LANDMARKS)) {
    const [lat, lon] = l.at, m = (40075016.7 * Math.cos((lat * Math.PI) / 180)) / n / extent, x = (((lon + 180) / 360) * n - tx) * extent, y = (((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n - ty) * extent
    const reach = Math.max((l.quiet ?? 0) * m / m, ...l.clear.map((r) => Math.hypot(r[0], r[1]) + (r.length < 4 ? r[2] : Math.hypot(r[2], r[3]) / 2))) / m
    if (x < -reach || y < -reach || x > extent + reach || y > extent + reach) continue
    const a = (l.turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
    const ring = ([u, v, w, d, deg = 0]: number[]) => { const q = (deg * Math.PI) / 180, C = Math.cos(q), S = Math.sin(q); return (d === undefined ? Array.from({ length: 16 }, (_, i) => [Math.sin((i / 8) * Math.PI) * w, -Math.cos((i / 8) * Math.PI) * w]) : [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([p, r]) => [p * C - r * S, p * S + r * C])).flatMap(([p, r]) => [x + ((u + p) * c - (v + r) * s) / m, y + ((u + p) * s + (v + r) * c) / m]) }
    out.push({ x, y, reach, quiet: (l.quiet ?? 0) / m, stone: l.stone, solid: (l.solid ?? []).map(ring), clears(px, py) {
      const e = (px - x) * m, f = (py - y) * m, u = e * c + f * s, v = -e * s + f * c
      return l.clear.some((r) => (r.length < 4 ? Math.hypot(u - r[0], v - r[1]) < r[2] : Math.abs(u - r[0]) < r[2] / 2 && Math.abs(v - r[1]) < r[3] / 2)) } })
  }
  return out
}
