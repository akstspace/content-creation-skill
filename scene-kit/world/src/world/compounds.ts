import type { Lane } from './place'
import { Skin, type FacadeBuilder, type RGB } from './shapes'
import { Cls } from './types'

/**
 * Where the map knows of nothing beside a street in town, one would look across a bare plain to the horizon. In most
 * towns such land is somebody's, with a wall round it and trees behind. This finds those stretches; build.ts puts up
 * the walls. Parks, fields, pitches and water are open in reality as well and are left alone, and so is the country.
 */
export interface Compound {
  /** Front boundary: x, z for every corner */ line: number[]
  /** For every corner, the direction away from the street */ out: number[]
  /** How far back the plot reaches, metres */ depth: number
  /** Number of the piece of the front that is the gate, -1 for none */ gate: number
  /** Whether the first and the last corner need a wall that runs back from the street */ ends: [boolean, boolean]
}
export interface Ground {
  size: number
  /** Something stands, runs or flows here, or the map says what this open space is */ taken(x: number, z: number): boolean
  /** A street or path passes within `margin` metres of its edge */ road(x: number, z: number, margin: number): boolean
  /** Is there a house about here? Known well beyond this block, to some metres. */ house(x: number, z: number): boolean
  /** The map identifies built-up land even where building outlines are missing. */
  urban?(x: number, z: number): boolean
  hash(a: number, b: number, c?: number): number
}

const STEP = 2, SHORTEST = 10, ROOM = 9, DEEPEST = 26
/** As far as one looks for a house: nearer than this something closes the view, further away it is a horizon */
const VIEW = 48
/** A street with no house within this distance is in the country. */
const TOWN = 90

/** How far the front stands from the middle of the street */
const setback = (l: Lane) => l.w / 2 + (l.bare ? 1.3 : l.side + 0.4)

/** Metres of free ground from a point outwards, 0 when it is too little for a plot or a house stands behind it */
function depthAt(g: Ground, x: number, z: number, nx: number, nz: number) {
  let free = 0, open = true
  for (let d = 0.8; d <= VIEW; d += d < DEEPEST ? 1.6 : 4) {
    const px = x + nx * d, pz = z + nz * d
    if (g.house(px, pz)) return 0
    open &&= !g.taken(px, pz)
    if (open) free = d
  }
  return free >= ROOM ? Math.min(free, DEEPEST) : 0
}
function inTown(g: Ground, x: number, z: number) {
  if (g.urban?.(x, z)) return true
  for (let r = 10; r <= TOWN; r += 10) for (let i = 0, n = Math.round(r / 1.5); i < n; i++) { const a = (i / n) * 6.2832; if (g.house(x + Math.cos(a) * r, z + Math.sin(a) * r)) return true }
  return false
}

export function compounds(lanes: Lane[], g: Ground): Compound[] {
  const all: Compound[] = [], inside = (x: number, z: number) => x > 0.3 && z > 0.3 && x < g.size - 0.3 && z < g.size - 0.3
  for (const l of lanes) {
    if (l.cls < Cls.Primary || l.cls > Cls.Service || l.bridge) continue
    const away = setback(l)
    for (const s of [1, -1]) {
      let run: Compound | null = null
      const close = (cut: boolean) => {
        const c = run
        run = null
        if (!c || (c.line.length / 2 - 1) * STEP < SHORTEST) return
        const n = c.line.length / 2 - 1, mid = c.line.length / 4 | 0
        if (!inTown(g, c.line[mid * 2], c.line[mid * 2 + 1])) return
        c.ends[1] = !cut
        c.gate = n > 6 ? 2 + Math.floor(g.hash(Math.round(c.line[0]), Math.round(c.line[1]), 131) * (n - 4)) : -1
        all.push(c)
      }
      let left = 0
      for (let i = 0; i + 3 < l.pts.length; i += 2) {
        const dx = l.pts[i + 2] - l.pts[i], dz = l.pts[i + 3] - l.pts[i + 1], len = Math.hypot(dx, dz)
        if (len < 0.01) continue
        const nx = (-dz / len) * s, nz = (dx / len) * s
        for (; left <= len; left += STEP) {
          const x = l.pts[i] + (dx * left) / len + nx * away, z = l.pts[i + 1] + (dz * left) / len + nz * away
          const deep = !inside(x, z) || g.taken(x, z) || g.road(x, z, l.bare ? 1.1 : l.side + 0.2) ? 0 : depthAt(g, x, z, nx, nz)
          const last: Compound | null = run, gap = last ? Math.hypot(x - last.line[last.line.length - 2], z - last.line[last.line.length - 1]) : 0
          // On the inside of a bend the corners would run into each other, on the outside they drift apart.
          if (last && gap < 0.7) continue
          if (last && (!deep || gap > 5)) close(!inside(x, z))
          if (!deep) continue
          const at: Compound = run ??= { line: [], out: [], depth: DEEPEST, gate: -1, ends: [x > 2.5 && z > 2.5 && x < g.size - 2.5 && z < g.size - 2.5, true] }
          at.line.push(x, z); at.out.push(nx, nz); at.depth = Math.min(at.depth, deep)
        }
        left -= len
      }
      const end: Compound | null = run
      if (end) { const [x, z] = (end as Compound).line.slice(-2); close(!(x > 2.5 && z > 2.5 && x < g.size - 2.5 && z < g.size - 2.5)) }
    }
  }
  return all
}

/** Every straight piece of its walls: ax, az, bx, bz. The gate counts, since it is shut. */
export function pieces({ line, out, depth, ends }: Compound): [number, number, number, number][] {
  const list: [number, number, number, number][] = [], n = line.length
  for (let i = 0; i + 3 < n; i += 2) list.push([line[i], line[i + 1], line[i + 2], line[i + 3]])
  for (const [k, on] of [[0, ends[0]], [n - 2, ends[1]]] as const) if (on) list.push([line[k], line[k + 1], line[k] + out[k] * depth, line[k + 1] + out[k + 1] * depth])
  return list
}

interface Paint { surface: number; color: RGB }
const LOW = -0.15, THICK = 0.2, PIER = 0.36, GATE: RGB[] = [[0.03, 0.045, 0.06], [0.05, 0.028, 0.02], [0.02, 0.05, 0.035], [0.09, 0.09, 0.088]]
/** Put up the walls: panels between piers under a coping of concrete, and a pair of steel gates. */
export function raise(to: FacadeBuilder, c: Compound, size: number, height: number, wall: Paint, coping: Paint, seed: number) {
  const pier = (x: number, z: number, ux: number, uz: number, more = 0) => {
    to.block(x, z, ux, uz, PIER, PIER, LOW, height + 0.14 + more, wall.color, Skin.Wall, wall.surface, seed)
    to.block(x, z, ux, uz, PIER + 0.1, PIER + 0.1, height + 0.14 + more, height + 0.22 + more, coping.color, Skin.Top, coping.surface, seed, true)
  }
  pieces(c).forEach(([ax, az, bx, bz], i) => {
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, x = (ax + bx) / 2, z = (az + bz) / 2, front = i < c.line.length / 2 - 1
    to.at(x / size, z / size)
    if (front && i === c.gate) {
      pier(ax, az, ux, uz, 0.25); pier(bx, bz, ux, uz, 0.25)
      const paint = GATE[Math.floor(seed * GATE.length)], leaf = (l - PIER) / 2 - 0.02
      for (const s of [-1, 1]) {
        const gx = x + ux * s * (leaf / 2 + 0.01), gz = z + uz * s * (leaf / 2 + 0.01)
        to.block(gx, gz, ux, uz, leaf, 0.03, 0.06, height - 0.05, paint, Skin.Metal, 0, seed, true)
        // Frame and rails stand out from the sheet
        for (const y of [0.06, height * 0.5, height - 0.13]) to.block(gx, gz, ux, uz, leaf, 0.07, y, y + 0.08, paint, Skin.Metal, 0, seed, true)
        for (const e of [-1, 1]) to.block(gx + ux * e * (leaf / 2 - 0.04), gz + uz * e * (leaf / 2 - 0.04), ux, uz, 0.08, 0.07, 0.06, height - 0.05, paint, Skin.Metal, 0, seed, true)
      }
      return
    }
    to.block(x, z, ux, uz, l, THICK, LOW, height, wall.color, Skin.Wall, wall.surface, seed)
    to.block(x, z, ux, uz, l + 0.04, THICK + 0.1, height, height + 0.07, coping.color, Skin.Top, coping.surface, seed, true)
    if (front ? i % 2 === 0 && i !== c.gate + 1 : true) pier(ax, az, ux, uz)
  })
}
