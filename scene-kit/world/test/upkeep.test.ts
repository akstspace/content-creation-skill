import { expect, test } from 'vitest'
import { COUNTRIES } from '../src/world/looks'
import { CODES } from '../src/world/looks/borders'
import { CITIES, streetLuck, upkeepAt, type Upkeep } from '../src/world/upkeep'
import { isoAt } from '../src/world/looks/where'
import { countryFor } from '../src/world/looks'
import { Cell, Kind, Raster } from '../src/world/shapes'
import { Cls } from '../src/world/types'
import { DECALS, litter } from '../src/world/litter'

const at = (lat: number, lon: number) => { const iso = isoAt(lat, lon); return upkeepAt(iso, countryFor(iso).code, lat, lon) }
const KEYS: (keyof Upkeep)[] = ['litter', 'heaps', 'bags', 'dust', 'walls', 'gum']

test('gutter dust stops at both ends of a crossing', () => {
  const cells = new Raster(32)
  cells.poly([[0, 13, 32, 13, 32, 19, 0, 19]], Cell.Low)
  cells.poly([[10, 0, 22, 0, 22, 32, 10, 32]], Cell.Low)
  const { low } = litter({
    cells, size: 32, country: countryFor('IN'), hash: () => .1, trees: [], busy: [], heaps: [],
    upkeep: { dust: 1, walls: 0, litter: 0, heaps: 0, bags: 0, gum: 0 },
    lanes: [{ pts: [1, 16, 31, 16], w: 6, side: 1, cls: Cls.Secondary, oneway: 0, bridge: 0, built: true, bare: false, key: 42, kind: Kind.Asphalt, low: true }],
  })
  const centres = []
  for (let i = 0; i < low.layer.length; i += 4) {
    if (low.layer[i] === DECALS.indexOf('dust')) centres.push((low.position[3*i] + low.position[3*i+6]) / 2)
  }
  expect(centres.some(x => x < 10)).toBe(true)
  expect(centres.some(x => x > 22)).toBe(true)
  expect(centres.some(x => x > 10 && x < 22)).toBe(false)
})

test('every country has six values between 0 and 1', () => {
  for (const cc of [...CODES.split(' '), ...Object.keys(COUNTRIES)]) { const u = upkeepAt(cc, countryFor(cc).code, 0, -30); for (const k of KEYS) expect(u[k] >= 0 && u[k] <= 1, `${cc} ${k} ${u[k]}`).toBe(true) }
  for (const c of CITIES) for (const [k, v] of Object.entries(c.v)) expect(v >= 0 && v <= 1, `${c.name} ${k}`).toBe(true)
})
test('a city keeps its own figures in the middle and has none left well outside', () => {
  for (const c of CITIES) {
    const u = at(c.at[0], c.at[1]), out = at(c.at[0] + (c.at[2] * 1.4) / 111, c.at[1])
    // Only a smaller district inside the city may say something else about its centre.
    if (!CITIES.some((d) => d !== c && d.at[2] < c.at[2] && Math.hypot(d.at[0] - c.at[0], d.at[1] - c.at[1]) < 0.2)) for (const [k, v] of Object.entries(c.v) as [keyof Upkeep, number][]) expect(u[k], `${c.name} ${k}`).toBeCloseTo(v, 5)
    for (const k of KEYS) expect(Number.isFinite(out[k])).toBe(true)
  }
  expect(at(28.65, 77.2)).toEqual(at(28.65, 77.2))
})
test('places come in the order the surveys give', () => {
  const litter = (lat: number, lon: number) => at(lat, lon).litter, town = (name: string) => litter(...(CITIES.find((c) => c.name === name)!.at.slice(0, 2) as [number, number]))
  const ranked = ['Indore', 'Mysuru', 'Ahmedabad', 'Delhi', 'Ludhiana', 'Madurai'].map(town)
  expect(ranked).toEqual([...ranked].sort((a, b) => a - b))
  const [lux, zurich, munich, verona, paris, naples, rome, palermo] = [[49.61, 6.13], [47.37, 8.54], [48.14, 11.57], [45.44, 10.99], [48.857, 2.345], [40.85, 14.26], [41.895, 12.49], [38.115, 13.36]].map(([a, b]) => litter(a, b))
  for (const [a, b] of [[lux, zurich], [zurich, munich], [munich, verona], [verona, paris], [paris, naples], [naples, rome], [rome, palermo]]) expect(a).toBeLessThanOrEqual(b)
  expect(litter(35.68, 139.76)).toBeLessThan(0.1); expect(litter(1.29, 103.85)).toBeLessThan(0.1)
  expect(at(40.78, -73.968).bags).toBeGreaterThan(at(41.88, -87.63).bags * 3)
  expect(at(28.612, 77.215).litter).toBeLessThan(at(28.66, 77.23).litter / 2)
})
test('streets differ, but come out at the level of the place on average', () => {
  const l = Array.from({ length: 1000 }, (_, i) => streetLuck((i + 0.5) / 1000)), mean = l.reduce((a, b) => a + b) / l.length
  expect(Math.min(...l)).toBeLessThan(0.2); expect(Math.max(...l)).toBeGreaterThan(2); expect(mean).toBeGreaterThan(0.75); expect(mean).toBeLessThan(1.1)
})
