import { wrapPi } from '../geo'
import { SegGrid, segDist } from './shapes'
import { Cls, SEG_STRIDE } from './types'

export interface Seg { ax: number; az: number; bx: number; bz: number; w: number; cls: Cls; oneway: number; len: number; seen: number }
interface Named { ax: number; az: number; bx: number; bz: number; name: string }

/** heading: radians clockwise from north, matching a compass. North is -z. */
export const headingOf = (dx: number, dz: number) => Math.atan2(dx, -dz)

export interface Exit { seg: Seg; toB: boolean }

export type Mode = 'run' | 'ride'

/** How far beside the middle of a way one walks or rides */
export function keepOff(cls: Cls, w: number, mode: Mode) {
  if (cls === Cls.Cycleway) return mode === 'ride' ? w * 0.22 : w * 0.3
  if (cls >= Cls.Pedestrian) return w * 0.12
  return Math.max(0.3, w / 2 - (mode === 'ride' ? 1.05 : 0.7))
}

/** Extra cost, in metres, for being on a given class of way. */
const DISLIKE: Record<Mode, Partial<Record<Cls, number>>> = {
  ride: { [Cls.Motorway]: 60, [Cls.Trunk]: 14, [Cls.Steps]: 12, [Cls.Footway]: 6, [Cls.Pedestrian]: 3, [Cls.Path]: 3, [Cls.Busway]: 5, [Cls.Service]: 3, [Cls.Track]: 2, [Cls.Primary]: 2 },
  run: { [Cls.Motorway]: 60, [Cls.Trunk]: 14, [Cls.Primary]: 4, [Cls.Busway]: 5, [Cls.Secondary]: 2, [Cls.Service]: 1.5, [Cls.Steps]: 4 },
}
export const dislike = (m: Mode, c: Cls) => DISLIKE[m][c] ?? 0

/** Everything known about the street network in the loaded chunks, in local metres. */
export class Roads {
  private chunks = new Map<string, { segs: SegGrid<Seg>; names: SegGrid<Named>; list: Seg[]; pools: Float32Array[]; x: number; z: number; size: number }>()
  version = 0

  add(id: string, ox: number, oz: number, size: number, raw: Float32Array, nameRaw: Float32Array, names: string[], pools: Float32Array[] = []) {
    const segs = new SegGrid<Seg>(), nm = new SegGrid<Named>(), list: Seg[] = []
    for (let i = 0; i < raw.length; i += SEG_STRIDE) {
      const s: Seg = { ax: ox + raw[i], az: oz + raw[i + 1], bx: ox + raw[i + 2], bz: oz + raw[i + 3], w: raw[i + 4], cls: raw[i + 5], oneway: raw[i + 6], len: 0, seen: 0 }
      s.len = Math.hypot(s.bx - s.ax, s.bz - s.az)
      if (s.len < 0.05) continue
      segs.add(s); list.push(s)
    }
    for (let i = 0; i < nameRaw.length; i += 5) nm.add({ ax: ox + nameRaw[i], az: oz + nameRaw[i + 1], bx: ox + nameRaw[i + 2], bz: oz + nameRaw[i + 3], name: names[nameRaw[i + 4]] })
    this.chunks.set(id, { segs, names: nm, list, pools, x: ox, z: oz, size })
    this.version++
  }
  remove(id: string) { this.chunks.delete(id); this.version++ }

  /** Has the map around this point loaded? */
  covers(x: number, z: number) { for (const c of this.chunks.values()) if (x >= c.x && x < c.x + c.size && z >= c.z && z < c.z + c.size) return true; return false }

  private *around(x: number, z: number, r: number) {
    // Segments belong to the chunk holding their midpoint, so allow for long ones reaching in from next door.
    for (const c of this.chunks.values()) if (x > c.x - 200 && x < c.x + c.size + 200 && z > c.z - 200 && z < c.z + c.size + 200) yield* c.segs.near(x, z, r)
  }

  *within(x: number, z: number, r: number) {
    for (const c of this.chunks.values()) if (x + r > c.x && x - r < c.x + c.size && z + r > c.z && z - r < c.z + c.size) yield* c.list
  }

  *water(x: number, z: number, r: number) {
    for (const c of this.chunks.values()) if (x + r > c.x && x - r < c.x + c.size && z + r > c.z && z - r < c.z + c.size) for (const p of c.pools) yield { p, x: c.x, z: c.z }
  }

  /** Best way to be on at this point, weighing distance, direction of travel and suitability. */
  match(x: number, z: number, r: number, mode: Mode, heading?: number) {
    let best: { seg: Seg; x: number; z: number; d: number; t: number; dir: 1 | -1; cost: number } | null = null
    for (const s of this.around(x, z, r)) {
      const h = segDist(x, z, s.ax, s.az, s.bx, s.bz)
      if (h.d > r) continue
      let cost = h.d + dislike(mode, s.cls) * 0.6, dir: 1 | -1 = 1
      if (heading !== undefined) {
        const off = Math.abs(wrapPi(headingOf(s.bx - s.ax, s.bz - s.az) - heading))
        dir = off > Math.PI / 2 ? -1 : 1
        cost += (1 - Math.abs(Math.cos(off))) * 14
      }
      if (!best || cost < best.cost) best = { seg: s, x: h.x, z: h.z, d: h.d, t: h.t, dir, cost }
    }
    return best
  }

  streetName(x: number, z: number) {
    let d = 22, name = ''
    for (const c of this.chunks.values()) if (x > c.x - 60 && x < c.x + c.size + 60 && z > c.z - 60 && z < c.z + c.size + 60)
      for (const s of c.names.near(x, z, 22)) { const h = segDist(x, z, s.ax, s.az, s.bx, s.bz).d; if (h < d) { d = h; name = s.name } }
    return name
  }

  /** Ways leaving a point, found by proximity so chunk and tile borders do not matter. */
  exits(x: number, z: number, except: Seg | null, tol = 1.3): Exit[] {
    const out: Exit[] = []
    for (const s of this.around(x, z, tol + 1)) {
      if (s === except) continue
      const a = Math.hypot(s.ax - x, s.az - z), b = Math.hypot(s.bx - x, s.bz - z)
      if (Math.min(a, b) < tol) out.push({ seg: s, toB: a <= b })
    }
    if (out.length) return out
    // A dead end can still touch the middle of another way whose shared point was simplified away.
    for (const s of this.around(x, z, 3)) {
      if (s !== except && segDist(x, z, s.ax, s.az, s.bx, s.bz).d < 2.2) out.push({ seg: s, toB: true }, { seg: s, toB: false })
    }
    return out
  }
}
