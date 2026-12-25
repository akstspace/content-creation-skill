import { describe, expect, test } from 'vitest'
import { BENCHES, BINS, BOATS, LAMPS, LOCALS, SIGNALS, STOPS, TREES, VEHICLES } from '../src/meshes/ids'
import base from '../src/textures/base.json'
import extra from '../src/textures/extra.json'
import { OPENINGS, SHOPS } from '../src/textures/openings'
import stack from '../src/textures/surfaces.ts?raw'
import { COUNTRIES, HOODS, countryFor } from '../src/world/looks'
import { CODES } from '../src/world/looks/borders'
import { REGIONS, countryAt, withRegion } from '../src/world/looks/regions'
import type { WallChoice } from '../src/world/looks/types'

type Pic = { as: string; m?: number[]; mean?: number[]; size?: [number, number]; aspect?: number; glass?: number }
const BASE = base as unknown as Record<string, Pic>, EXTRA = extra as unknown as Record<string, Pic>
const LISTS = import.meta.glob('../src/textures/??.json', { eager: true, import: 'default' }) as Record<string, Record<string, Pic>>
const SLOTS = Number(/LOCAL_SLOTS = (\d+)/.exec(stack)![1])
/** Repeating materials in the shared stack; the picture list also holds clouds and rooms. */
const SHARED = /SURFACES = \[([\s\S]*?)\]/.exec(stack)![1].match(/[\w-]+/g)!
const packs = Object.fromEntries(Object.keys(COUNTRIES).map((cc) => [cc, LISTS[`../src/textures/${cc}.json`]]))

test('there are seventeen countries and no picture name is used twice', () => {
  expect(Object.keys(COUNTRIES).sort().join(' ')).toBe('ae br cn de es fr gb gr in it jp ke mx nl th tr us')
  const all = [...Object.keys(BASE), ...Object.keys(EXTRA), ...Object.values(packs).flatMap((p) => Object.keys(p))]
  expect(all.filter((n, i) => all.indexOf(n) !== i)).toEqual([])
  for (const [cc, p] of Object.entries(packs)) for (const n of Object.keys(p)) expect(n.startsWith(`${cc}-`), n).toBe(true)
})

test('every country in the world has a look', () => {
  for (const cc of CODES.split(' ')) expect(cc === 'us' || countryFor(cc).code !== 'us' || 'ca pr vi gu mp as um bm bs ky tc vg bb jm tt ag dm gd kn lc vc ai ms gl fm mh pw aq'.includes(cc), `${cc} fell back`).toBe(true)
  const like = { be: 'nl', at: 'de', ch: 'de', pt: 'es', ca: 'us', pk: 'in', lk: 'in', kr: 'jp', sa: 'ae', eg: 'ae', vn: 'th', id: 'th', sg: 'th', ar: 'es', co: 'mx', au: 'gb', nz: 'gb', hk: 'cn', ie: 'gb', se: 'de', tz: 'ke', ng: 'ke', gh: 'ke', zm: 'ke' }
  for (const [a, b] of Object.entries(like)) expect(countryFor(a).code, a).toBe(b)
  expect(countryFor('NL').code).toBe('nl')
  expect(countryFor('zz').code).toBe('us')
  for (const [iso, lender] of [['kr', 'jp'], ['pk', 'in'], ['id', 'th'], ['eg', 'ae']] as const) {
    const borrowed = countryFor(iso)
    expect(borrowed.code).toBe(lender)
    for (const l of Object.values(borrowed.hoods)) for (const [id] of l.shops) expect(id.startsWith(`${lender}-`), `${iso} inherits ${id}`).toBe(false)
    for (const [id] of borrowed.street.local) expect(id.startsWith(`${lender}-`) || id.endsWith(`-${lender}`) || id === 'shrine-small' || id === 'flags-nobori', `${iso} inherits ${id}`).toBe(false)
  }
})

const places = Object.values(COUNTRIES).flatMap((c) => [[c.code, c] as const, ...(REGIONS[c.code] ?? []).map((r) => [`${c.code}, ${r.name}`, withRegion(c, r)] as const)])
describe.each(places)('%s', (cc, c) => {
  const own = { ...EXTRA, ...packs[c.code] }
  const surfaces = new Set<string>(), openings = new Set<string>(), shops = new Set<string>()
  const weights: [string, number][] = []
  const known = (list: readonly string[], picks: [string, number][], what: string) => { for (const [id, w] of picks) { expect(list, `${cc} ${what}`).toContain(id); weights.push([`${what} ${id}`, w]) } }
  const surface = (picks: [WallChoice, number][], what: string) => {
    expect(picks.length, what).toBeGreaterThan(0)
    for (const [w, k] of picks) {
      expect(SHARED.includes(w.surface) || own[w.surface]?.as === 'surface', `${what}: ${w.surface}`).toBe(true)
      for (const t of w.tints ?? []) expect(t >= 0 && t <= 0xffffff && Number.isInteger(t), `${what} tint`).toBe(true)
      if (own[w.surface]) surfaces.add(w.surface)
      weights.push([`${what} ${w.surface}`, k])
    }
  }
  const opening = (picks: [string, number][], what: string, ok: (w: number, h: number) => boolean) => {
    expect(picks.length, what).toBeGreaterThan(0)
    for (const [id, k] of picks) {
      const p = own[id] ?? BASE[id]
      expect(p?.as, `${what}: ${id}`).toBe('opening')
      expect(ok(...p.size!), `${what}: ${id} is ${p.size}`).toBe(true)
      ;(what.endsWith('shops') ? shops : openings).add(id); weights.push([`${what} ${id}`, k])
    }
  }

  test('buildings refer to things that exist, at believable sizes', () => {
    expect(Object.keys(c.hoods).sort()).toEqual([...HOODS].sort())
    for (const h of HOODS) {
      const l = c.hoods[h], at = `${cc} ${h}`
      surface(l.walls, `${at} walls`); surface(l.roofs, `${at} roofs`)
      // Wider than 2.9 m means a curtain wall, which has its own 3.7 m storeys. Everything else has to fit its storey.
      opening(l.windows, `${at} windows`, (w, hh) => (w > 2.9 ? w <= 6.7 && hh >= 3.4 && hh <= 3.8 && h === 'biz' || h === 'works' && w <= 4.1 : w >= 0.45 && hh >= 0.6 && hh <= l.storey - 0.15))
      opening(l.doors, `${at} doors`, (w, hh) => w >= 0.8 && w <= 3.1 && hh >= 2 && hh <= 3.65)
      opening(l.shops, `${at} shops`, (w, hh) => w >= 3.4 && w <= 7 && hh >= 2.6 && hh <= 3.9)
      expect(l.pitch).toBeGreaterThanOrEqual(8); expect(l.pitch).toBeLessThanOrEqual(60)
      expect(l.storey).toBeGreaterThanOrEqual(2.6); expect(l.storey).toBeLessThanOrEqual(5)
      expect(l.bay).toBeGreaterThanOrEqual(1.7); expect(l.bay).toBeLessThanOrEqual(5)
      expect(l.floors[0]).toBeGreaterThanOrEqual(1); expect(l.floors[1]).toBeGreaterThanOrEqual(l.floors[0]); expect(l.floors[1]).toBeLessThanOrEqual(40)
      weights.push(...l.shapes.map(([s, w]) => [`${at} ${s}`, w] as [string, number]), ...(l.gables ?? []).map(([s, w]) => [`${at} ${s}`, w] as [string, number]))
      for (const [k, v] of [...Object.entries(l.extras), ['shopOdds', l.shopOdds ?? 0] as const]) expect(v >= 0 && v <= 1, `${at} ${k} ${v}`).toBe(true)
      const used = new Set([...l.walls, ...l.roofs].map(([w]) => w.surface))
      expect(used.size, at).toBeGreaterThan(1)
    }
  })

  test('streets refer to things that exist', () => {
    const s = c.street
    known(LAMPS, s.lamp, 'lamp'); known(BENCHES, s.bench, 'bench'); known(BINS, s.bin, 'bin'); known(LOCALS, s.local, 'local')
    known(VEHICLES, s.vehicles, 'vehicles'); known(VEHICLES, s.bikeKinds, 'bicycles'); known(BOATS, s.boats ?? [], 'boats'); known(TREES, s.trees, 'trees')
    expect(SIGNALS).toContain(s.signal); expect(STOPS).toContain(s.stop)
    expect(s.bikeKinds.every(([b]) => b.startsWith('bike-')) && !s.vehicles.some(([b]) => b.startsWith('bike-'))).toBe(true)
    surface(s.sidewalk, 'sidewalk'); surface(s.lane, 'lane')
    for (const [p, w] of s.paints) { expect(p).toBeLessThanOrEqual(0xffffff); weights.push(['paint', w]) }
    expect(s.bikes).toBeGreaterThanOrEqual(0); expect(s.bikes).toBeLessThanOrEqual(20)
  })

  test('weights are positive, the picture budget holds and nothing is packed for nothing', () => {
    expect(weights.length).toBeGreaterThan(100)
    expect(weights.filter(([, w]) => !(w > 0))).toEqual([])
    expect(surfaces.size, [...surfaces].join(' ')).toBeLessThanOrEqual(SLOTS)
    // A few of the rarest windows may miss out, see pack.ts.
    expect(openings.size, [...openings].join(' ')).toBeLessThanOrEqual(OPENINGS + 6)
    expect(shops.size, [...shops].join(' ')).toBeLessThanOrEqual(SHOPS)
    for (const [n, p] of Object.entries(own)) if (p.as === 'surface') { expect(p.m![0], n).toBeGreaterThan(0.4); expect(p.m![0], n).toBeLessThan(6) } else expect(Math.abs(p.aspect! / (p.size![0] / p.size![1]) - 1), `${n} is stretched`).toBeLessThan(0.06)
  })
})

test('every picture of a pack is used by the country or one of its regions', () => {
  for (const c of Object.values(COUNTRIES)) {
    const text = JSON.stringify([c, REGIONS[c.code] ?? []])
    expect(Object.keys(packs[c.code]).filter((n) => !text.includes(`"${n}"`)), c.code).toEqual([])
  }
})

test('places get the look of their region', () => {
  const at = (lat: number, lon: number) => { const c = countryAt(lat, lon); return `${c.code} ${c.region ?? ''}`.trim() }
  expect(at(52.37, 4.89)).toBe('nl'); expect(at(52.44, 4.82)).toBe('nl zaan'); expect(at(40.758, -73.9855)).toBe('us ny'); expect(at(41.88, -87.63)).toBe('us'); expect(at(48.857, 2.35)).toBe('fr paris'); expect(at(41.9, 12.48)).toBe('it rome'); expect(at(35.687, -105.94)).toBe('us sw')
  expect(at(26.92, 75.82)).toBe('in raj'); expect(at(28.65, 77.23)).toBe('in'); expect(at(18.79, 98.99)).toBe('th north')
  expect(countryAt(52.44, 4.82)).toBe(countryAt(52.44, 4.82))
  for (const [lat, lon] of [[17.4, 78.47], [18.53, 73.86], [12.3, 76.65]]) expect(at(lat, lon)).toBe('in deccan')
  expect(at(11.02, 76.96)).toBe('in south'); expect(at(13.08, 80.27)).toBe('in south'); expect(at(9.97, 76.28)).toBe('in south')
})

test('a region that replaces the lists of its country keeps nothing of them or of its neighbours', () => {
  const c = countryAt(17.4, 78.47), text = JSON.stringify(c.hoods)
  for (const h of ['old', 'row', 'villa', 'flats'] as const) expect(c.hoods[h].shapes.map(([s]) => s), h).toEqual(['flat'])
  for (const n of ['in-mangalore', 'tiles-clay', 'in-ka-', 'in-raj-', 'in-jharokha', 'in-chettinad', 'in-door-haveli', 'in-sandstone']) expect(text.includes(n), n).toBe(false)
  expect(c.street.vehicles.map(([v]) => v)).not.toContain('taxi-in')
  // Whatever the region leaves out is still the country's, and other regions keep their share of the country's lists.
  expect(c.street.signal).toBe(countryFor('in').street.signal); expect(c.hoods.works.windows).toEqual(countryFor('in').hoods.works.windows)
  expect(countryAt(9.97, 76.28).hoods.old.windows.map(([n]) => n)).toContain('in-colonial'); expect(countryAt(9.97, 76.28).street.lamp).toBe(countryFor('in').street.lamp)
})
