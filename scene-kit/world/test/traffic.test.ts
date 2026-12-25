import * as THREE from 'three'
import { describe, expect, test, vi } from 'vitest'
import { countryFor } from '../src/world/looks'
import { Roads } from '../src/world/roads'
import { Cls } from '../src/world/types'

// Cars are only moved here, not drawn.
vi.mock('../src/meshes/vehicles', () => ({ coat: new THREE.MeshPhysicalMaterial(), setPlates: () => {}, built: () => true, variants: () => 1, shapeFor: () => 0, vehicle: () => ({}), chassis: () => ({ length: 4.4, width: 1.8, r: 0.32 }) }))
const { Traffic } = await import('../src/world/traffic')

test('lane heading follows the motion around a bend', () => {
  const t = new Traffic() as unknown as { place(c: object): void; cars: never[] }
  const seg = { ax: 0, az: 0, bx: 0, bz: -40, w: 8, cls: Cls.Minor, oneway: 0, len: 40, seen: 0 }
  const c = { path: [{ x: 0, z: 0, s: 0, seg }, { x: 0, z: -40, s: 40, seg }, { x: 40, z: -40, s: 80, seg }], s: 30, off: 2, long: 4.4, heading: 0, x: 0, z: 0 }
  for (let s = 30; s < 48; s += 0.1) {
    c.s = s; t.place(c)
    const { x, z } = c
    c.s += 0.01; t.place(c)
    const dx = c.x - x, dz = c.z - z
    expect((dx * Math.sin(c.heading) - dz * Math.cos(c.heading)) / Math.hypot(dx, dz)).toBeGreaterThan(0.89)
  }
})

test('cars come and go only where nobody sees it', () => {
  // Long straight streets: their ends are much nearer to the viewer than their middles are.
  const roads = new Roads(), s: number[] = []
  for (let i = 0; i <= 4; i++) s.push(i * 100, 0, i * 100, 230, 6, Cls.Minor, 0, 0, i * 100, 230, i * 100, 400, 6, Cls.Minor, 0, 0, 0, i * 100, 400, i * 100, 6, Cls.Minor, 0, 0)
  roads.add('a', 0, 0, 400, new Float32Array(s), new Float32Array(), [])
  const t = new Traffic(), me = { x: 200, z: 200 }, hidden = (x: number) => x < 120
  ;(t as unknown as { draw(): void }).draw = () => {}
  t.setPlace(countryFor('nl'), false)
  const cars = (t as unknown as { cars: { on: boolean; x: number; z: number; path: unknown }[] }).cars
  const list = () => (t as unknown as { cars: typeof cars }).cars.filter((c) => c.on), out = (x: number, z: number) => { const d = Math.hypot(x - me.x, z - me.z); return d > 150 || (d > 25 && hidden(x)) }
  let was = new Map<unknown, { x: number; z: number }>(), born = 0, gone = 0
  for (let i = 0; i < 60 * 240; i++) {
    t.update(1 / 30, i / 30, me.x, me.z, roads, () => {}, [me], hidden)
    const now = new Map(list().map((c) => [c.path, { x: c.x, z: c.z }] as const))
    for (const [k, p] of now) if (!was.has(k)) { born++; expect(out(p.x, p.z), `came at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBe(true) }
    for (const [k, p] of was) if (!now.has(k)) { gone++; expect(out(p.x, p.z), `went at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBe(true) }
    was = now
  }
  expect(born).toBeGreaterThan(5); expect(gone).toBeGreaterThan(0)
})

/** Blocks of houses between streets of three kinds, a bend, and people who cross now and then */
describe.each([1, 2, 3])('five minutes in town, seed %i', (seed) => {
  test('nobody drives into a wall or into each other, brakes too hard or waits for ever', () => {
    let state = seed * 7919
    const rnd = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296 }
    vi.spyOn(Math, 'random').mockImplementation(rnd)
    const roads = new Roads(), raw: number[] = [], widths: number[][] = [], lines = [40, 120, 200, 280, 360]
    // Every crossing is a point both ways share, as in the map.
    const way = (ax: number, az: number, bx: number, bz: number, w: number, cls: Cls) => { raw.push(ax, az, bx, bz, w, cls, 0, 0); widths.push([ax, az, bx, bz, w]) }
    lines.forEach((a, i) => { const [w, cls] = i === 2 ? [9, Cls.Secondary] : i % 2 ? [6, Cls.Minor] : [7, Cls.Tertiary]; for (let k = 0; k < 4; k++) { way(a, lines[k], a, lines[k + 1], w, cls); way(lines[k], a, lines[k + 1], a, w, cls) } })
    roads.add('a', 0, 0, 400, new Float32Array(raw), new Float32Array(), [])
    // Houses begin 2.5 m behind the kerb.
    const free = (x: number, z: number) => widths.some(([ax, az, bx, bz, w]) => { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < w / 2 + 2.5 })
    const t = new Traffic(), me = { x: 160, z: 160 }, dt = 1 / 15
    ;(t as unknown as { draw(): void }).draw = () => {}
    t.setPlace(countryFor('gb'), seed % 2 === 0); t.count = 12
    interface C { on: boolean; x: number; z: number; heading: number; long: number; wide: number; speed: number; path: unknown }
    const cars = () => (t as unknown as { cars: C[] }).cars.filter((c) => c.on), found: Record<string, number> = {}, note = (k: string) => { found[k] = (found[k] ?? 0) + 1 }
    const corners = (c: C, less = 0.05) => [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]].map(([f, r]) => { const a = (c.long / 2 - less) * f, b = (c.wide / 2 - less) * r; return [c.x + Math.sin(c.heading) * a + Math.cos(c.heading) * b, c.z - Math.cos(c.heading) * a + Math.sin(c.heading) * b] })
    const within = ([x, z]: number[], c: C) => { const dx = x - c.x, dz = z - c.z; return Math.abs(dx * Math.sin(c.heading) - dz * Math.cos(c.heading)) < c.long / 2 && Math.abs(dx * Math.cos(c.heading) + dz * Math.sin(c.heading)) < c.wide / 2 }
    const was = new Map<unknown, { x: number; z: number; v: number; still: number }>(), people = Array.from({ length: 6 }, () => ({ x: 40 + rnd() * 320, z: 40 + rnd() * 320 }))
    let sum = 0, took = 0
    for (let i = 0; i < 300 / dt; i++) {
      if (i % 60 === 0) { const p = people[(i / 60) % 6], at = lines[Math.floor(rnd() * 5)] + (rnd() - 0.5) * 5, along = 60 + rnd() * 280; if (!cars().some((c) => Math.hypot(c.x - at, c.z - along) < 26)) { p.x = at; p.z = along } else p.x = -99 }
      const start = performance.now()
      t.update(dt, i * dt, me.x, me.z, roads, () => {}, people, () => false, i < 60, (x, z) => !free(x, z))
      took += performance.now() - start
      const all = cars(); sum += all.length
      all.forEach((c, k) => {
        if (corners(c).some(([x, z]) => !free(x, z))) note('wall')
        for (const o of all.slice(k + 1)) if (corners(c).some((q) => within(q, o)) || corners(o).some((q) => within(q, c))) note('overlap')
        for (const p of people) if (within([p.x, p.z], c) && c.speed > 0.3) note('person')
        const o = was.get(c.path)
        if (o) { const d = Math.hypot(c.x - o.x, c.z - o.z), v = d / dt; if (Math.abs(v - o.v) / dt > 9) note('jerk'); const still = v < 0.1 ? o.still + dt : 0; if (still > 30) note('stands'); if (d > 0.08 && Math.abs(Math.sin(Math.atan2(c.x - o.x, -(c.z - o.z)) - c.heading)) > 0.3) note('sideways'); was.set(c.path, { x: c.x, z: c.z, v, still }) } else was.set(c.path, { x: c.x, z: c.z, v: c.speed, still: 0 })
      })
    }
    vi.restoreAllMocks()
    const cost = took / (300 / dt); console.log(`seed ${seed}: ${JSON.stringify(found)}, ${(sum / (300 / dt)).toFixed(1)} cars, ${cost.toFixed(2)} ms`)
    expect(found).toEqual({}); expect(sum / (300 / dt)).toBeGreaterThan(9)
  }, 60000)
})
