import type { Country } from '../world/looks/types'
import type { Effects } from './controls'

export interface LocationLight {
  latitude: number
  enclosure: number
  water: number
  albedo: number
  warmth: number
}

const sat = (x:number) => Math.min(1,Math.max(0,x))
const linear = (v:number) => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4

/** Meter the regional wall palette in linear light. A light stone frontage
 * returns much more fill than charred wood, even in streets of equal width.
 * Unpainted surfaces have no swatch: give those a neutral diffuse midtone. */
export function locationLight(country:Country, latitude:number, enclosure:number, water:boolean): LocationLight {
  let total=0, albedo=0, warmth=0
  for (const hood of Object.values(country.hoods)) {
    const sum = hood.walls.reduce((n,[,weight])=>n+weight,0)
    if (!sum) continue
    for (const [wall,weight] of hood.walls) {
      const swatches = wall.tints?.length ? wall.tints : [0x888888]
      const fraction = weight/(sum*swatches.length)
      for (const colour of swatches) {
        const r = linear((colour>>16 & 255)/255), g = linear((colour>>8 & 255)/255), b = linear((colour & 255)/255)
        total += fraction
        albedo += fraction*(.2126*r + .7152*g + .0722*b)
        warmth += fraction*(r-b)
      }
    }
  }
  return { latitude, enclosure:sat(enclosure), water:Number(water), albedo:total ? albedo/total : .3, warmth:total ? warmth/total : 0 }
}

/** The opening composition supplies one fixed measurement for the take.
 * Sun and weather can animate through it without pan-dependent pumping. */
export function locationGrade(place:LocationLight | undefined, daylight:number, altitude:number, cloud:number, wet:number, snow:number, amount:number): Effects {
  if (!amount) return {}
  const walls = place?.enclosure ?? 0, water = place?.water ?? 0
  const bounce = walls*(place?.albedo ?? .3), cast = walls*(place?.warmth ?? 0)
  const latitude = place ? sat((Math.abs(place.latitude)-18)/48) : 0
  const high = sat((altitude-15)/45), sun = daylight*(1-cloud)
  const reflected = .32*water + .46*wet + .9*snow
  // Compensate warm wall bounce and the low sun without neutralising either.
  // Keep the fill in shadow streets separate from direct light, so highlights
  // on the sunny side of the street retain their shape.
  const temp = daylight*(.4 - .23*high - .29*cloud - .12*latitude - .28*cast - .08*water - .09*snow)
  // A damp surface loses diffuse light even in the shade. Recover some
  // detail below middle grey without raising puddle or headlight peaks.
  const shadow = .17*walls + .66*bounce + .12*sun - .07*cloud - .12*snow + .29*wet*(1-snow)
  return {
    temperature:.49*daylight*(1-amount) + amount*temp,
    tint:amount*daylight*(.017 + .08*cast - .02*water),
    skyLight:1-.15*daylight + amount*daylight*(.12 + walls*.15 + .7*bounce - .12*snow),
    saturation:1.08 - amount*(.047 + .025*cloud + .04*snow + .018*high),
    contrast:1.17 - amount*(.041 + .054*walls + .032*high - .02*cloud),
    shadows:-.03 + amount*shadow*daylight,
    highlights:.12 - amount*(.17*sun + .18*reflected + .12*(1-daylight)),
    bloom:.92 - amount*(.14*sun + .11*reflected),
  }
}
