import { describe, expect, it } from 'vitest'
import { Roamer } from '../src/roam'
import { CELLS, Cell, FlatBuilder, Kind, Raster } from '../src/world/shapes'

const go = (ahead: number, side = 0, sprint = false) => ({ ahead, side, sprint })
const start = (solid: (x: number, z: number) => boolean, heading = 0) => { const r = new Roamer(solid); r.place({ x: 0, z: 0, heading, speed: 0 }); return r }

describe('free movement', () => {
  it('walks where it looks: north is -z, east is +x', () => {
    const r = start(() => false)
    for (let i = 0; i < 120; i++) r.update(1 / 60, 'run', go(1), 3)
    expect(r.z).toBeLessThan(-4.5); expect(Math.abs(r.x)).toBeLessThan(1e-6); expect(r.speed).toBeCloseTo(3, 1)
    const e = start(() => false, Math.PI / 2)
    for (let i = 0; i < 60; i++) e.update(1 / 60, 'run', go(0, 1), 3)
    expect(e.z).toBeGreaterThan(1.4) // right of east is south
  })
  it('never enters a wall, at any angle, speed or frame rate, and slides along it', () => {
    for (const mode of ['run', 'ride'] as const) for (const fps of [15, 60]) for (let a = -1.4; a <= 1.4; a += 0.2) {
      const wall = (_x: number, z: number) => z < -6
      const r = start(wall, a)
      for (let i = 0; i < fps * 6; i++) { r.update(1 / fps, mode, go(1, 0, true), mode === 'run' ? 4 : 9); expect(wall(r.x, r.z)).toBe(false) }
      // On foot one brushes along it; a bicycle only when it comes in at a slant, otherwise it stands still.
      if (Math.abs(a) > (mode === 'run' ? 0.5 : 1.05)) expect(Math.abs(r.x), `${mode} ${fps} ${a.toFixed(1)}`).toBeGreaterThan(5)
      if (mode === 'ride' && Math.abs(a) < 0.8) expect(r.speed, `${mode} ${fps} ${a.toFixed(1)}`).toBeLessThan(0.3)
    }
  })
  it('stops in a dead end and can turn back out', () => {
    const box = (x: number, z: number) => Math.abs(x) > 1.2 || z < -5
    const r = start(box)
    for (let i = 0; i < 300; i++) r.update(1 / 60, 'run', go(1), 4)
    expect(r.speed).toBeLessThan(0.3)
    r.heading = Math.PI
    for (let i = 0; i < 120; i++) r.update(1 / 60, 'run', go(1), 4)
    expect(r.z).toBeGreaterThan(0)
  })
  it('stops at a post in front of it instead of going round', () => {
    for (const mode of ['run', 'ride'] as const) {
      const r = start((x, z) => Math.hypot(x, z + 6) < 0.2)
      let bump = 0
      for (let i = 0; i < 360; i++) { r.update(1 / 60, mode, go(1), mode === 'run' ? 3 : 6); bump = Math.max(bump, r.bump) }
      expect(r.z, mode).toBeGreaterThan(-5.9); expect(Math.abs(r.x), mode).toBeLessThan(0.25); expect(r.speed, mode).toBeLessThan(0.2); expect(bump, mode).toBeGreaterThan(2)
    }
  })
  it('does not walk through people, and gets away from one who came too close', () => {
    const who = { x: 0, z: -4, r: 0.28 }, r = new Roamer(() => false, () => [who])
    r.place({ x: 0, z: 0, heading: 0, speed: 0 })
    for (let i = 0; i < 240; i++) { r.update(1 / 60, 'run', go(1), 3); expect(Math.hypot(r.x - who.x, r.z - who.z)).toBeGreaterThan(0.5) }
    who.x = r.x; who.z = r.z - 0.2
    for (let i = 0; i < 120; i++) r.update(1 / 60, 'run', go(-1), 3)
    expect(r.z - who.z).toBeGreaterThan(1)
  })
  it('never moves by itself, and stops soon after one lets go', () => {
    for (const mode of ['run', 'ride'] as const) {
      const r = start(() => false)
      for (let i = 0; i < 600; i++) r.update(1 / 60, mode, go(0), 6)
      expect([r.x, r.z, r.heading, r.speed]).toEqual([0, 0, 0, 0])
      for (let i = 0; i < 300; i++) r.update(1 / 60, mode, go(1), 6)
      for (let i = 0; i < 210; i++) r.update(1 / 60, mode, go(0), 6)
      expect(r.speed, mode).toBe(0)
    }
  })
  it('backs the bicycle out after a crash', () => {
    const r = start((_x, z) => z < -5)
    for (let i = 0; i < 300; i++) r.update(1 / 60, 'ride', go(1), 7)
    const z = r.z
    for (let i = 0; i < 180; i++) r.update(1 / 60, 'ride', go(-1), 7)
    expect(r.z).toBeGreaterThan(z + 1.5)
  })
  it('does not tunnel through many seeded random obstacles while walking or riding', () => {
    let seed = 7193
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000 }
    const obstacles = Array.from({ length: 48 }, () => ({ x: random() * 18 - 9, z: random() * 18 - 9, r: 0.16 + random() * 0.42 }))
    const solid = (x: number, z: number) => obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r)
    for (const mode of ['run', 'ride'] as const) {
      const r = start(solid)
      for (let i = 0; i < 12000; i++) {
        const ahead = random() * 2 - 1, side = random() * 2 - 1
        r.update(1 / 60, mode, go(ahead, side, random() > 0.75), mode === 'run' ? 4.5 : 8)
        expect(solid(r.x, r.z), `${mode} frame ${i}`).toBe(false)
      }
    }
  }, 30000)
  it('can always leave when it starts inside something', () => {
    const r = start((x, z) => Math.hypot(x, z) < 3)
    for (let i = 0; i < 180; i++) r.update(1 / 60, 'run', go(1), 4)
    expect(Math.hypot(r.x, r.z)).toBeGreaterThan(3)
  })
  it('rides in curves that a bicycle could take', () => {
    const r = start(() => false)
    let worst = 0
    for (let i = 0; i < 900; i++) { const h = r.heading; r.update(1 / 60, 'ride', go(1, i > 300 ? 1 : 0), 10); worst = Math.max(worst, Math.abs(Math.sin(r.heading - h)) * 60 * r.speed) }
    expect(r.speed).toBeGreaterThan(8); expect(worst / 9.81).toBeLessThan(0.42)
  })
})

describe('ground raster', () => {
  it('knows walls, water and grass where they were painted', () => {
    const size = 373, r = new Raster(size), f = new FlatBuilder()
    r.d.fill(Cell.Grass)
    f.ribbon([0, 100, 373, 100], 6, [1, 1, 1], Kind.Asphalt)
    r.flat(f, (k) => (k === Kind.Grass ? Cell.Grass : Cell.Open))
    r.poly([[50, 50, 90, 50, 90, 80, 50, 80], [60, 60, 60, 70, 70, 70, 70, 60]], Cell.Solid)
    const at = (x: number, z: number) => r.d[Math.floor((z / size) * CELLS) * CELLS + Math.floor((x / size) * CELLS)]
    expect(at(200, 100)).toBe(Cell.Open); expect(at(200, 104)).toBe(Cell.Grass)
    expect(at(55, 55)).toBe(Cell.Solid); expect(at(65, 65)).toBe(Cell.Grass); expect(at(89, 79)).toBe(Cell.Solid); expect(at(91, 65)).toBe(Cell.Grass)
  })
})
