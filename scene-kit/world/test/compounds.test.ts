import { describe, expect, it } from 'vitest'
import { compounds, pieces, raise, type Ground } from '../src/world/compounds'
import type { Lane } from '../src/world/place'
import { FacadeBuilder } from '../src/world/shapes'
import { Cls } from '../src/world/types'

const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v) }
const lane = (pts: number[], key = 1): Lane => ({ pts, w: 5, side: 1.7, cls: Cls.Minor, oneway: 0, bridge: 0, built: true, bare: true, key })
const off = (x: number, z: number, [ax, az, bx, bz]: number[]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z) }
/** A street along x = 150 with houses on its left side only, and a path that leaves it to the right at z = 200. */
const street = [150, 0, 150, 300], path = [150, 200, 300, 200]
const ground = (more: Partial<Ground> = {}): Ground => ({
  size: 300, hash, house: (x) => x > 125 && x < 144, taken: (x, z) => (x > 125 && x < 144) || off(x, z, path) < 1.5,
  road: (x, z, m) => off(x, z, street) < 2.5 + m || off(x, z, path) < 1 + m, ...more,
})

describe('walled plots', () => {
  it('close the empty side of a street, leave the built side alone and let paths through', () => {
    const list = compounds([lane(street)], ground())
    expect(list.length).toBe(2)
    for (const c of list) for (let i = 0; i < c.line.length; i += 2) { expect(c.line[i]).toBeCloseTo(153.8, 1); expect(Math.abs(c.line[i + 1] - 200)).toBeGreaterThan(2) }
    const covered = list.reduce((s, c) => s + (c.line.length / 2 - 1) * 2, 0)
    expect(covered).toBeGreaterThan(270)
    // Side walls stand at the path but not at the border of the block, where the next one carries on.
    expect(list.flatMap((c) => c.ends).filter(Boolean).length).toBe(2)
  })
  it('can enclose mapped urban land even when no house outline is nearby', () => {
    const list = compounds([lane(street)], ground({ house: () => false, taken: () => false, urban: (x, z) => x > 140 && x < 170 && z > 0 && z < 300 }))
    expect(list.length).toBeGreaterThan(0)
  })
  it('stay away from open country, from land the map knows, and from views that end at a house', () => {
    expect(compounds([lane(street)], ground({ house: () => false, taken: () => false }))).toEqual([])
    expect(compounds([lane(street)], ground({ taken: () => true }))).toEqual([])
    expect(compounds([lane(street)], ground({ house: (x) => (x > 125 && x < 144) || (x > 180 && x < 190) }))).toEqual([])
  })
  it('never stand in a street, not even where two of them meet', () => {
    const other = [0, 90, 300, 150], list = compounds([lane(street), lane(other, 2)], ground({ road: (x, z, m) => off(x, z, street) < 2.5 + m || off(x, z, other) < 2.5 + m, taken: (x, z) => (x > 125 && x < 144) || off(x, z, other) < 3 || off(x, z, street) < 3 }))
    expect(list.length).toBeGreaterThan(1)
    for (const c of list) for (const [ax, az, bx, bz] of pieces(c)) for (const q of [0, 0.5, 1]) for (const s of [street, other]) expect(off(ax + (bx - ax) * q, az + (bz - az) * q, s)).toBeGreaterThan(2.5)
  })
  it('have walls that can be seen from outside, of believable size', () => {
    const f = new FacadeBuilder(4)
    for (const c of compounds([lane(street)], ground())) { expect(c.gate).toBeGreaterThan(0); raise(f, c, 300, 2.1, { surface: 0, color: [0.5, 0.5, 0.5] }, { surface: 0, color: [0.4, 0.4, 0.4] }, 0.3) }
    const { position, index } = f.facades()
    expect(position.every(Number.isFinite)).toBe(true); expect(index.length / 3).toBeLessThan(9000)
    let top = 0; for (let i = 1; i < position.length; i += 3) top = Math.max(top, position[i])
    expect(top).toBeGreaterThan(2.1); expect(top).toBeLessThan(3)
  })
})
