import { haversine } from '../geo'
import data from './upkeep.json'

/**
 * How clean streets are, by country and by city. Plain data, read in the web worker. Six separate values from 0 to 1,
 * because a place can have spotless paving and painted walls, or no litter and bags out for collection.
 * The figures are in upkeep.json. What each rests on is in docs/looks.md; where nobody measured anything it is an estimate.
 */
export interface Upkeep {
  /** Wrappers, cups, butts, paper */ litter: number
  /** Corners where rubbish is dumped */ heaps: number
  /** Bags put out for collection */ bags: number
  /** Dust and sand along the kerb */ dust: number
  /** Rain stains, damp and dirt on walls */ walls: number
  /** Old chewing gum on the paving */ gum: number
}
/** A number, or the share of people who are content with how clean their city is, such as "64%" */
type Figure = number | string
const KEYS = ['litter', 'heaps', 'bags', 'dust', 'walls', 'gum'] as const satisfies readonly (keyof Upkeep)[]
const value = (v: Figure) => (typeof v === 'string' ? Math.round((1 - parseFloat(v) / 100) * 80) / 100 : v)
const row = (r: Figure[]) => Object.fromEntries(KEYS.map((k, i) => [k, value(r[i])])) as unknown as Upkeep

/**
 * `countries` by ISO code, values in the order of KEYS. `similar` is for countries without a line of their own, by the
 * country whose buildings they borrow. `cities` differ from the rest of their country: latitude, longitude, radius in km.
 */
const { countries, similar } = data as unknown as Record<'countries' | 'similar', Record<string, Figure[]>>
export interface City { name: string; at: [lat: number, lon: number, km: number]; v: Partial<Upkeep> }
export const CITIES: City[] = data.cities.map(({ name, at, ...v }) => ({ name, at: at as City['at'], v: Object.fromEntries(Object.entries(v).map(([k, f]) => [k, value(f)])) }))

const smooth = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
/** What to expect at a place. `like` is the country whose looks are used there, for countries without figures. */
export function upkeepAt(iso: string, like: string, lat: number, lon: number): Upkeep {
  const out = row(countries[iso] ?? similar[like] ?? countries[like] ?? countries.us)
  // Large circles first, so that a district can differ from the city around it.
  const near = CITIES.map((c) => ({ c, k: smooth((1.15 - haversine({ lat, lon }, { lat: c.at[0], lon: c.at[1] }) / 1000 / c.at[2]) / 0.35) })).filter((n) => n.k > 0).sort((a, b) => b.c.at[2] - a.c.at[2])
  for (const { c, k } of near) for (const [n, v] of Object.entries(c.v) as [keyof Upkeep, number][]) out[n] += (v - out[n]) * k
  return out
}

/** One street is looked after, the next one is not: 0.15 to 2.2, about 1 on average, always the same for the same street. */
export const streetLuck = (r: number) => 0.15 + 2.05 * r * r * (1.2 - 0.2 * r)
