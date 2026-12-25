import * as THREE from 'three'
import type { Form, Look, V3 } from './form'
import { range, steps } from './curves'

/** One cross-section of a rounded body: place along the axis, centre height, half width, half height, squareness (2 round, 4 boxy). */
export type Station = [at: number, y: number, w: number, h: number, e?: number]

const smoothRow = (rows: number[][], n: number) => {
  // Catmull-Rom through the stations, `n` steps between two of them.
  const out: number[][] = []
  for (let i = 0; i < rows.length - 1; i++) {
    const [a, b, c, d] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]]
    for (const j of range(n)) { const t = j / n, u = t * t, v = u * t; out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))) }
  }
  out.push(rows[rows.length - 1])
  return out
}
/** Smooth body along z through the given stations. `x` shifts it sideways. */
export function body(k: Form, st: Station[], look: Look, { x = 0, sides = 20, fine = 4, cap = true, flat }: { x?: number; sides?: number; fine?: number; cap?: boolean; /** Cut off below this fraction of the half height */ flat?: number } = {}) {
  const near = k.q >= 0.5, m = near ? sides : Math.max(8, Math.round(sides * 0.5)), rows = smoothRow(st.map(([a, y, w, h, e]) => [a, y, w, h, e ?? 2.4]), near ? fine : Math.max(1, Math.round(fine / 3)))
  const ring = ([z, y, w, h, e]: number[]): V3[] => range(m).map((i) => { const a = (i / m) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return [x + c * f * w, y + (flat === undefined ? s * f : Math.max(-flat, s * f)) * h, z] })
  const rings = rows.map(ring)
  k.skin(rings, look, { closed: true, flip: true })
  if (cap) for (const [i, up] of [[0, false], [rings.length - 1, true]] as const) { const r = rings[i], c: V3 = [x, rows[i][1], rows[i][0]]; k.skin([r, r.map(() => c)], look, { closed: true, flip: up }) }
  return k
}
/** Outline half round the front, seen from above: from (w, back) over (0, front) to (-w, back). */
export const bow = (w: number, back: number, front: number, y: number, e: number, n: number): V3[] => steps(0, Math.PI, n).map((a) => { const c = Math.cos(a), s = Math.sin(a), f = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return [c * f * w, y, back + s * f * (front - back)] })
/** Coil spring or anything else that winds round an upright line between two points. */
export const coil = (a: V3, b: V3, r: number, turns: number, n = turns * 9) => {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), u = d.clone().normalize(), s = new THREE.Vector3(1, 0, 0).addScaledVector(u, -u.x).normalize(), t = new THREE.Vector3().crossVectors(u, s)
  return range(n + 1).map((i) => { const w = (i / n) * turns * Math.PI * 2; return p.clone().addScaledVector(d, i / n).addScaledVector(s, Math.cos(w) * r).addScaledVector(t, Math.sin(w) * r) })
}
