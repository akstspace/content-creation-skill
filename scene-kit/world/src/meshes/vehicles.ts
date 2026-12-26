import * as THREE from 'three'
import type { VehicleId } from './ids'
import type { Proto } from './kit'
import type { Form, Look } from './vehicles/form'
import { FX } from './vehicles/form'
import { car, carFar, track, type CarSpec } from './vehicles/car'
import { CARS, carSpec, shares, type CarId } from './vehicles/cars'
import { bikeFar, cargoBike, cityBike, roadBike, shareBike, type CityBike } from './vehicles/bike'
import { autoIn, motorFar, modernScooter, motorbike, scooter, tukFar, tukThai } from './vehicles/motor'
import { rickshaw, rickshawFar } from './vehicles/rickshaw'
import { boxTruck, truckFar } from './vehicles/truck'
import { busCity, busGb, busSchool, busUs, stepVan } from './vehicles/buses'
import { coach, coachFar, track as coachTrack, type CoachSpec } from './vehicles/coach'
import { country, placeKey, setPlates as platesFor } from './vehicles/prints'
export { coat, town } from './vehicles/coat'

/** `mid` stands in between `midAt` and `swap` metres. */
export interface VehicleProto extends Proto { mid?: THREE.BufferGeometry; midAt?: number }

const BLACK: Look = { color: 0x0c0c0d, rough: 0.35, enamel: true }, CREAM: Look = { color: 0xd8cfb4, rough: 0.6 }
/** Dutch bikes: plain, with basket, with child seat, with crate, with panniers, and a cream-tyred one. */
const DUTCH: CityBike[] = [
  { step: false, frame: BLACK }, { step: true, basket: 'wicker', saddle: { color: 0x5b3517, rough: 0.55 } }, { step: true, child: true, frame: BLACK, steer: -0.35 },
  { step: true, basket: 'crate', frame: BLACK, steer: 0.45 }, { step: false, bags: true, steer: -0.2 }, { step: true, wall: CREAM, steer: 0.1 },
]

/** Buses and box vans; their colours depend on the country. */
export const COACHES = { 'bus-city': busCity, 'bus-gb': busGb, 'bus-us': busUs, 'school-bus-us': busSchool, 'delivery-us': stepVan } satisfies Partial<Record<VehicleId, () => CoachSpec>>
export type CoachId = keyof typeof COACHES

type Parts = Omit<VehicleProto, 'near' | 'mid' | 'far'> & { near(): THREE.BufferGeometry; mid?(): THREE.BufferGeometry; far(): THREE.BufferGeometry }
function parts(id: VehicleId, variant: number): Parts {
  if (id in CARS) { const s = carSpec(id as CarId, variant); return { near: () => car(s), mid: () => car(s, 0.38), midAt: 14, far: () => carFar(s).done(), swap: 45, cull: 320 } }
  if (id in COACHES) { const s = COACHES[id as CoachId](); return { near: () => coach(s).done(), mid: () => coach(s, 0.38).done(), midAt: 18, far: () => coachFar(s).done(), swap: 60, cull: 400 } }
  const bike = (near: (q: number) => Form, far: () => Form, midAt = 9, swap = 28, cull = 130): Parts => ({ near: () => near(1).done(), mid: () => near(0.4).done(), midAt, far: () => far().done(), swap, cull })
  const dutch = DUTCH[variant % DUTCH.length]
  // Parked bikes lean on stands with a preset steering angle. Only build an upright
  // copy for the director, cached per model and detail level, including studio clones.
  const ridden = (build: (q: number, rolling: boolean) => Form, far: () => Form, midAt = 9, swap = 28, cull = 130): Parts => {
    const level = (parked: Form, q: number) => {
      const g = parked.done()
      let road: THREE.BufferGeometry | undefined, studio: THREE.BufferGeometry | undefined
      g.userData.upright = (source: THREE.BufferGeometry) => {
        road ??= build(q, true).done()
        if (source.index?.count === g.index?.count) return road
        // The studio has swept away the soft contact shadows on the parked copy.
        if (!studio) {
          const keep: number[] = [], idx = road.index!
          for (let i = 0; i < idx.count; i += 3) if (road.attributes.surf.getX(idx.getX(i)) !== FX.shadow) keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2))
          studio = road.clone().setIndex(keep)
        }
        return studio
      }
      return g
    }
    return { near: () => level(build(1, false), 1), mid: () => level(build(.4, false), .4), far: () => level(far(), .25), midAt, swap, cull }
  }
  switch (id) {
    case 'bike-dutch': return ridden((q, roll) => cityBike(q, dutch, roll), () => bikeFar('city', dutch))
    case 'bike-road': return ridden(roadBike, () => bikeFar('road'))
    case 'bike-share': return ridden(shareBike, () => bikeFar('share'))
    case 'bike-cargo': return ridden(cargoBike, () => bikeFar('cargo'))
    case 'scooter': return ridden((q, roll) => (variant % 2 ? modernScooter : scooter)(q, variant >> 1, roll), () => motorFar('scooter'), 10, 30, 160)
    case 'motorbike': return ridden((q, roll) => motorbike(q, variant, roll), () => motorFar('motorbike'), 10, 30, 160)
    case 'tuktuk-in': return bike((q) => autoIn(q, variant), () => tukFar('in', variant), 13, 40, 240)
    case 'tuktuk-th': return bike((q) => tukThai(q, variant), () => tukFar('th', variant), 13, 40, 240)
    case 'rickshaw-in': return ridden((q, roll) => rickshaw(q, variant, roll), () => rickshawFar(variant), 10, 34, 200)
    case 'truck-box': return bike((q) => boxTruck(q, variant), () => truckFar(variant), 16, 55, 400)
  }
  throw new Error(`No mesh for ${id}`)
}

const REST: Record<Exclude<VehicleId, CarId>, [length: number, width: number, height: number]> = {
  'bike-dutch': [1.87, 0.63, 1.16], 'bike-road': [1.66, 0.45, 1.01], 'bike-share': [1.78, 0.65, 1.11], 'bike-cargo': [2.58, 0.78, 1.14], 'scooter': [2.04, 0.78, 1.32],
  'motorbike': [1.98, 0.87, 1.39], 'tuktuk-in': [2.76, 1.46, 1.72], 'tuktuk-th': [3.02, 1.56, 2.0], 'truck-box': [6.5, 2.35, 3.13], 'bus-city': [12.1, 2.75, 3.2], 'bus-gb': [11, 2.75, 4.38], 'bus-us': [12.4, 2.8, 3.2], 'school-bus-us': [10.8, 2.7, 2.95], 'delivery-us': [7.4, 2.6, 2.95], 'rickshaw-in': [2.4, 1.0, 1.82],
}
/** Outer size in metres, mirrors included; known without building the mesh. */
export function size(id: VehicleId): { length: number; width: number; height: number } {
  if (id in CARS) { const l: CarSpec[] = CARS[id as CarId], most = (f: (s: CarSpec) => number) => Math.max(...l.map(f)); return { length: most((s) => s.length), width: most((s) => s.width) + 0.2, height: most((s) => s.height) } }
  const [length, width, height] = REST[id as keyof typeof REST]
  return { length, width, height }
}

/** How many shapes a kind comes in; the street mixes all of them. Every shape costs draw calls, so only where it shows. */
const SHAPES: Partial<Record<VehicleId, number>> = { 'bike-dutch': DUTCH.length, 'scooter': 4, 'motorbike': 2, 'tuktuk-in': 2, 'tuktuk-th': 3, 'truck-box': 2, 'rickshaw-in': 3 }
export const variants = (id: VehicleId) => (id in CARS ? CARS[id as CarId].length : SHAPES[id] ?? 1)

/** Which shape a copy takes, for a number from 0 to 1: old designs are rarer than new ones in rich countries. */
export function shapeFor(id: VehicleId, luck: number) {
  if (!(id in CARS)) return Math.floor(luck * variants(id))
  const w = shares(id as CarId)
  let at = luck * w.reduce((a, b) => a + b, 0)
  for (let i = 0; i < w.length; i++) if ((at -= w[i]) <= 0) return i
  return 0
}

/** What the traffic needs to know to drive one: its size, its axles and where the wheels are, from the middle outwards. */
export function chassis(id: VehicleId, variant = 0): { length: number; width: number; axles: number[]; r: number; from: number } | null {
  if (id in COACHES) { const s = COACHES[id as CoachId](); return { length: s.length, width: s.width, axles: s.axles, r: s.wheel.r, from: coachTrack(s) - s.wheel.w * (s.dual ? 1.6 : 0.5) - 0.02 } }
  if (!(id in CARS)) return null
  const s = carSpec(id as CarId, variant)
  return { length: s.length, width: s.width, axles: s.axles, r: s.wheel.r, from: Math.min(...s.axles.map((z) => track(s, z))) - s.wheel.w / 2 - 0.004 }
}

const made = new Map<string, VehicleProto>()
/** Number plates, colours of taxis and buses, and the place of the steering wheel follow the country. Call before its vehicles are built. */
export function setPlates(code: string, at?: { lat: number; lon: number }, left?: boolean) { if (platesFor(code, at, left)) { made.clear(); ready.clear() } }
const name = (id: VehicleId, variant: number) => `${id}/${variant}/${id in COACHES ? country() : ''}${placeKey()}`
/** Is this version there already? Building one takes a moment. */
export const built = (id: VehicleId, variant: number, level: 'near' | 'mid' | 'far') => ready.has(`${name(id, variant)}/${level}`)
const ready = new Set<string>()
/** Every version is built when it is first asked for, and kept; all share the `coat` material. */
export function vehicle(id: VehicleId, variant = 0): VehicleProto {
  const key = name(id, variant)
  let p = made.get(key)
  if (!p) {
    const { near, mid, far, ...rest } = parts(id, variant), kept: Partial<Record<string, THREE.BufferGeometry>> = {}
    const once = (level: string, make?: () => THREE.BufferGeometry) => { if (make && !kept[level]) { kept[level] = make(); ready.add(`${key}/${level}`) } return kept[level] }
    p = { ...rest, get near() { return once('near', near)! }, get mid() { return once('mid', mid) }, get far() { return once('far', far)! } }
    made.set(key, p)
  }
  return p
}
