import { expect, test } from 'vitest'
import { countryFor } from '../src/world/looks'
import { BARE } from '../src/world/looks/shared'
import { VEHICLES } from '../src/meshes/ids'
import { furnish, type Lane } from '../src/world/place'
import { Cell, Raster } from '../src/world/shapes'
import { Cls } from '../src/world/types'
import { upkeepAt } from '../src/world/upkeep'

/** Two streets that cross in a wide open space, with houses only along part of one of them. */
function square(code: string) {
  const size = 300, cells = new Raster(size), country = countryFor(code), bare = BARE[code]
  cells.d.fill(Cell.Open)
  for (const z of [10, 60, 200, 250]) for (const [a, b] of [[130, 145], [155.4, 170]]) cells.poly([[a, z, b, z, b, z + 40, a, z + 40]], Cell.Solid)
  const lane = (pts: number[], key: number): Lane => ({ pts, w: 5.2, side: 1.7, cls: Cls.Minor, oneway: 0, bridge: 0, built: true, bare: !!bare, key })
  const lanes = [lane([150, 0, 150, 300], 11), lane([0, 150, 300, 150], 12), lane([0, 60, 300, 240], 13)]
  const hash = (a: number, b = 0, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v) }
  const placed = furnish({ size, country, left: true, lanes, edges: [], fronts: [], spots: [], cells, bare, upkeep: upkeepAt(code, code, 0, 0), junctions: [[150, 150]], cable: () => {}, bay: () => {}, nearJunction: (x, z, r) => Math.hypot(x - 150, z - 150) < r, hash })
  return { lanes, things: placed.flatMap((p) => Array.from({ length: p.list.length / 5 }, (_, i) => ({ id: p.id, x: p.list[i * 5], z: p.list[i * 5 + 1] }))) }
}
const off = (l: Lane, x: number, z: number) => { const [ax, az, bx, bz] = l.pts, dx = bx - ax, dz = bz - az; return Math.abs((x - ax) * dz - (z - az) * dx) / Math.hypot(dx, dz) }

test.each(['in', 'th', 'nl', 'us', 'jp'])('%s: nothing is parked or put up where one drives', (code) => {
  const { lanes, things } = square(code), solid = things.filter((t) => (VEHICLES as readonly string[]).includes(t.id) || /^(pole-|lamp-|tree:|bin-)/.test(t.id))
  expect(solid.length).toBeGreaterThan(3)
  for (const t of solid) for (const l of lanes) expect(off(l, t.x, t.z), `${t.id} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`).toBeGreaterThan(1.7)
})
test('where streets have no pavement, vehicles only stand against walls', () => {
  const { things } = square('in'), parked = things.filter((t) => (VEHICLES as readonly string[]).includes(t.id))
  expect(parked.length).toBeGreaterThan(2)
  // The houses line the street that runs along x = 150.
  for (const t of parked) expect(Math.abs(t.x - 150), `${t.id} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`).toBeLessThan(5)
})
