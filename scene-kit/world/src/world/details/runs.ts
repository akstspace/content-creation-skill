import type { Plot, PlotWall } from '../plot'
import { NO_BAYS, type Bays, type Ring } from '../shapes'
import type { Corner } from './pen'

/** One straight piece of outline. The frame starts at its left end as seen from outside. */
export interface Side {
  x: number; z: number; sx: number; sz: number; l: number
  /** Position along the whole run at the left end; it falls to the right */ u: number
  wall: PlotWall | null
  /** Faces a street closely enough to be dressed up */ front: boolean
  party: boolean
  /** Index of the edge counted through all rings */ edge: number
  run: Run
}
/** Edges that bend so gently that windows run on across them, right to left as seen from outside. */
export interface Run { len: number; street: number; party: boolean; sides: Side[] }

/** How far a street may be for its houses to be dressed. */
export const REACH = 26

/** Divides the edges of a building the same way as the walls in build.ts, so that windows and details agree. */
export function runsOf(p: Plot): Run[] {
  const out: Run[] = []
  let base = 0, at = 0
  for (const r of p.rings) {
    const n = r.length / 2, len: number[] = [], ang: number[] = []
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1]; len.push(Math.hypot(dx, dz)); ang.push(Math.atan2(dz, dx)) }
    const bend = (i: number) => Math.abs(Math.sin((ang[i] - ang[(i + n - 1) % n]) / 2)) * 2
    let start = 0
    for (let i = 0; i < n; i++) if (bend(i) > 0.4) { start = i; break }
    for (let q = 0; q < n;) {
      const run: Run = { len: 0, street: Infinity, party: true, sides: [] }
      do {
        const i = (start + q) % n, j = (i + 1) % n, l = len[i], ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1]
        run.len += l
        // Walls come in the order of the outline, possibly with gaps where a tile was cut.
        let wall: PlotWall | null = null
        for (let k = 0; k < p.walls.length; k++) { const w = p.walls[(at + k) % p.walls.length]; if (Math.abs(w.ax - ax) + Math.abs(w.az - az) + Math.abs(w.bx - bx) + Math.abs(w.bz - bz) < 1e-3) { wall = w; at = (at + k + 1) % p.walls.length; break } }
        run.street = Math.min(run.street, wall?.street ?? Infinity); run.party &&= !!wall?.party || l < 0.6
        if (l > 1e-3) run.sides.push({ x: bx, z: bz, sx: (ax - bx) / l, sz: (az - bz) / l, l, u: run.len, wall, front: !!wall && !wall.party && wall.street < REACH, party: !wall || wall.party, edge: base + i, run })
        q++
      } while (q < n && bend((start + q) % n) <= 0.4)
      out.push(run)
    }
    base += n
  }
  return out
}

/** Windows of the run a side belongs to, for walls of height h. */
export const planOf = (p: Plot, s: Side, h: number): Bays => (s.wall ? p.plan(s.run.len, h, { ...s.wall, l: s.run.len, street: s.run.street, party: s.run.party }) : NO_BAYS)

/** The wall that looks at the street: nearest, and among equals the longest. */
export function mainFront(sides: Side[]): Side | null {
  let best: Side | null = null, score = Infinity
  for (const s of sides) if (s.front && s.l > 2) { const k = s.wall!.street - Math.min(s.l, 14) * 0.35; if (k < score) { score = k; best = s } }
  return best
}

/** Offset vector per corner of a closed outline, for one metre outwards. */
export function mitres(r: Ring): Corner[] {
  const n = r.length / 2, out: Corner[] = []
  for (let i = 0; i < n; i++) {
    const h = (i + n - 1) % n, j = (i + 1) % n
    out.push(corner(r[i * 2], r[i * 2 + 1], r[i * 2] - r[h * 2], r[i * 2 + 1] - r[h * 2 + 1], r[j * 2] - r[i * 2], r[j * 2 + 1] - r[i * 2 + 1]))
  }
  return out
}
/** Corner between two directions of travel with the outside on the left-hand normal (dz, -dx). */
function corner(x: number, z: number, ax: number, az: number, bx: number, bz: number): Corner {
  const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1, px = az / la, pz = -ax / la, qx = bz / lb, qz = -bx / lb
  const k = 1 / Math.max(0.35, 1 + px * qx + pz * qz)
  return { x, z, mx: (px + qx) * k, mz: (pz + qz) * k }
}
/** Path along neighbouring sides given left to right, for mouldings that turn the corner. */
export function pathOf(sides: Side[], wrap = false): Corner[] {
  const out: Corner[] = [], n = sides.length
  for (let i = 0; i <= n; i++) {
    const a = i > 0 ? sides[i - 1] : wrap ? sides[n - 1] : null, b = i < n ? sides[i] : wrap ? sides[0] : null, s = (a ?? b)!, e = b ?? a!
    const x = b ? b.x : a!.x + a!.sx * a!.l, z = b ? b.z : a!.z + a!.sz * a!.l
    // Sides travel left to right, the outline the other way round
    out.push(corner(x, z, -e.sx, -e.sz, -s.sx, -s.sz))
  }
  return out
}

/** Where the bays of a run fall on one of its sides: calls back with the bay number and the centre in side coordinates. */
export function bays(s: Side, b: Bays, need: number, put: (i: number, at: number) => void) {
  const cell = s.run.len / Math.max(1, b.bays)
  for (let i = 0; i < b.bays; i++) {
    const at = s.u - (i + 0.5) * cell
    if (at >= need / 2 && at <= s.l - need / 2) put(i, at)
  }
}

/** Neighbouring sides that share corners, each chain from left to right. `loop` when it goes all the way round. */
export function chains(sides: Side[]): { sides: Side[]; loop: boolean }[] {
  const key = (x: number, z: number) => `${Math.round(x * 200)},${Math.round(z * 200)}`, from = new Map(sides.map((s) => [key(s.x, s.z), s])), right = (s: Side) => from.get(key(s.x + s.sx * s.l, s.z + s.sz * s.l))
  const later = new Set(sides.map(right).filter((s) => s !== undefined)), done = new Set<Side>(), out: { sides: Side[]; loop: boolean }[] = []
  for (const first of [...sides.filter((s) => !later.has(s)), ...sides]) {
    if (done.has(first)) continue
    const c: Side[] = []
    let s: Side | undefined = first
    while (s && !done.has(s)) { c.push(s); done.add(s); s = right(s) }
    out.push({ sides: c, loop: s === first && c.length > 2 })
  }
  return out
}
