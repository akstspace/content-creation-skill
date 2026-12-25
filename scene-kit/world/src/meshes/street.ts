import * as THREE from 'three'
import type { LampId, SignalId, StreetId } from './ids'
import type { Proto } from './kit'
import { AMERICA } from './street/america'
import { BIN_RECIPES } from './street/bins'
import { EAST_A } from './street/east'
import { EAST_B } from './street/east2'
import { CAFE_RECIPES } from './street/cafe'
import { clearSheet, sheetUse } from './street/atlas'
import type { Recipe } from './street/finishes'
import { StreetKit, type P3 } from './street/kit'
import { LAMP_LIGHTS, LAMP_RECIPES, type LampLight } from './street/lamps'
import { loadStreet, type Lens } from './street/material'
import { POST_RECIPES } from './street/post'
import { BENCH_RECIPES } from './street/seats'
import { SHRINE_RECIPES } from './street/shrine'
import { SIGNAL_RECIPES } from './street/signals'
import { SIGN_RECIPES } from './street/signs'
import { STALL_RECIPES } from './street/stalls'
import { STOP_RECIPES } from './street/stops'
import { WASTE_RECIPES } from './street/waste'
import { WEST_A } from './street/west'
import { WEST_B } from './street/west2'
import { POLE_TIES, THING_RECIPES } from './street/things'

export { CYCLE, headingPhase, loadStreet, signalAt, signalPhase, streetGlass, streetSolid, type Lens } from './street/material'
export type { LampLight }

/**
 * Street furniture. Draw `near` and `far` with `streetSolid` and, where there is one, `glass` with `streetGlass` at
 * either distance and without a shadow. Fronts face -z like everything else: lamp arms reach over the road that way,
 * benches and shops look that way, signals are read by traffic coming from there.
 *
 * These are white and get their colour from the instance: canvas of `cafe-parasol`, `fruit-stall` and `street-food`,
 * all of `chair-plastic` and `bin-wheelie`. On signals the instance colour is the phase (see `signalPhase`); left white,
 * the heading decides, which keeps the signals of a junction in step.
 */
export interface StreetProto extends Proto { glass?: THREE.BufferGeometry; /** stands in between `midAt` and `swap` metres */ mid?: THREE.BufferGeometry; midAt?: number }

const RECIPES: Record<StreetId, Recipe> = { ...LAMP_RECIPES, ...BENCH_RECIPES, ...BIN_RECIPES, ...SIGNAL_RECIPES, ...STOP_RECIPES, ...POST_RECIPES, ...THING_RECIPES, ...CAFE_RECIPES, ...STALL_RECIPES, ...SHRINE_RECIPES, ...SIGN_RECIPES, ...WEST_A, ...WEST_B, ...AMERICA, ...EAST_A, ...EAST_B, ...WASTE_RECIPES }
const made = new Map<string, StreetProto & { lenses: StreetKit['lenses'] }>()
let last = ''

/** The country that counts for a thing: empty when it is the same everywhere */
/** Where things have no make of their own they look like those of the country that introduced them. */
const AFTER: Record<string, string> = { ke: 'gb' }, OWN_NAME: StreetId[] = ['sign-traffic', 'sign-street', 'cabinet', 'parking-meter']
const landOf = (id: StreetId, country = '') => { const l = RECIPES[id].local; return l?.includes(country) ? country : OWN_NAME.includes(id) && l?.includes(AFTER[country]) ? AFTER[country] : '' }
function make(id: StreetId, country = '', shape = 0) {
  const r = RECIPES[id], land = landOf(id, country), key = `${id}/${land}/${shape}`
  // Another country brings other prints; when the sheet runs full, those of the places before make room.
  if (country && country !== last) { if (last && sheetUse() > 0.62) { clearSheet(); made.clear() } last = country }
  let p = made.get(key)
  if (!p) {
    void loadStreet()
    const make = (k: StreetKit) => { r.make(k.deal(shape), land, shape); return k }, near = make(new StreetKit()), mid = make(new StreetKit(false, true)), far = make(new StreetKit(true))
    p = { near: near.done(), mid: mid.done(), far: far.done(), glass: near.panes(), midAt: r.midAt ?? 7, swap: r.swap ?? 28, cull: r.cull ?? 180, lenses: near.lenses }
    made.set(key, p)
  }
  return p
}
/** Built on first use and kept. The country code picks the local version of things that have one (see `local` in the recipes). */
export const street = (id: StreetId, country?: string, shape = 0): StreetProto => make(id, country, shape)
/** How many shapes a thing comes in there; the street mixes all of them */
export const variants = (id: StreetId, country?: string) => { const n = RECIPES[id].shapes ?? 1; return typeof n === 'number' ? n : n(landOf(id, country)) }

/** Where the light of a lamp comes from, in the lamp's own space. */
export const lampLight = (id: LampId): LampLight[] => LAMP_LIGHTS[id]

/** Every lens of a signal with its colour, in the signal's own space. They already switch by themselves in `streetSolid`. */
export const signalLenses = (id: SignalId): { lens: Lens; x: number; y: number; z: number; color: number }[] => make(id).lenses

/** Tie-on points for overhead cables on `pole-wires`: four power lines, two low-voltage lines, two telephone bundles. Cables leave along x. */
export const poleTies = (): P3[] => POLE_TIES

/** Overhead cable hanging `sag` metres at mid-span, for `streetSolid`. */
export function wire(from: THREE.Vector3 | P3, to: THREE.Vector3 | P3, sag: number, r = 0.009): THREE.BufferGeometry {
  const a = Array.isArray(from) ? new THREE.Vector3(...from) : from, b = Array.isArray(to) ? new THREE.Vector3(...to) : to, n = 14
  const line = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); return p })
  return new StreetKit().sweep(line, r, { color: 0x17181a, rough: 0.6 }, 5).done(false)
}
