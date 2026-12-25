import type { CarSpec } from './car'
import { boxEstate, boxHatch, boxSaloon, offroader } from './classic'
import { ambassador, beetle, dolmus, songthaew, sprinter } from './local'
import { cityEv, compact, crossover, estate, hatch, micro, sedan, suv, supermini } from './modern'
import { taxiAe, taxiBr, taxiCn, taxiDe, taxiEs, taxiFr, taxiGb, taxiGr, taxiIn, taxiIt, taxiJp, taxiMx, taxiNl, taxiTh, taxiTr, taxiUs } from './taxis'
import { country } from './prints'
import { cityVan, fullsize, kei, keiTruck, keiVan, oldPickup, oldVan, pickup, van } from './work'

/** Every design a kind comes in */
export const CARS = {
  hatch: [hatch, supermini, boxHatch], sedan: [sedan, compact, boxSaloon], suv: [suv, crossover, offroader], estate: [estate, boxEstate], van: [van, cityVan, oldVan], pickup: [pickup, fullsize, oldPickup], kei: [kei, keiVan], keitruck: [keiTruck], 'city-ev': [cityEv, micro],
  'taxi-us': taxiUs, 'taxi-gb': taxiGb, 'taxi-jp': taxiJp, 'taxi-in': taxiIn, 'taxi-de': taxiDe, 'taxi-nl': taxiNl, 'taxi-fr': taxiFr, 'taxi-it': taxiIt, 'taxi-es': taxiEs, 'taxi-gr': taxiGr, 'taxi-tr': taxiTr,
  'taxi-ae': taxiAe, 'taxi-br': taxiBr, 'taxi-mx': taxiMx, 'taxi-th': taxiTh, 'taxi-cn': taxiCn,
  'ambassador-in': ambassador, 'vocho-mx': [beetle], 'songthaew-th': [songthaew], 'dolmus-tr': dolmus, 'sprinter-ae': sprinter,
} satisfies Record<string, CarSpec[]>
export type CarId = keyof typeof CARS
export const carSpec = (id: CarId, variant: number): CarSpec => { const l: CarSpec[] = CARS[id]; return l[variant % l.length] }

/** Designs of the eighties and nineties: scarce where cars are new, common where they are driven until they fall apart */
const OLD = new Set<CarSpec>([boxHatch, boxSaloon, boxEstate, oldVan, oldPickup]), YOUNG = 'nl de fr gb us jp ae cn'
/** How often each design of a kind is seen, next to the others */
export const shares = (id: CarId): number[] => (CARS[id] as CarSpec[]).map((s) => (OLD.has(s) ? (YOUNG.includes(country()) ? 0.18 : 0.8) : 1))
