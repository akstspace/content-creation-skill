import { expect, it } from 'vitest'
import { locationLight } from '../src/effects/location'
import { filmLighting } from '../src/effects/controls'
import { Sight } from '../src/world/sight'
import { COUNTRIES } from '../src/world/looks'
import { countryAt, REGIONS, withRegion } from '../src/world/looks/regions'
import ranges from '../../kit/effects.json'

it('grades every regional palette at night, twilight and noon within the authored control limits',()=>{
  const palettes = new Set<number>()
  for (const country of Object.values(COUNTRIES)) {
    const looks = [country,...(REGIONS[country.code] ?? []).map(region=>withRegion(country,region))]
    for (const look of looks) {
      const light = locationLight(look,35,.6,false)
      palettes.add(light.albedo)
      for (const altitude of [-20,-5,0,45,90]) for(const wet of [0,1]) {
        const {effects} = filmLighting({overcast:wet},false,altitude,wet,light,wet)
        for(const [key,value] of Object.entries(effects)) {
          const [,lo,hi]=ranges[key as keyof typeof ranges]
          expect(value).toBeGreaterThanOrEqual(lo); expect(value).toBeLessThanOrEqual(hi)
        }
      }
    }
  }
  expect(palettes.size).toBeGreaterThan(17)
})

it('measures enclosure without rotating the grade with the lens, preserves overrides and keeps indoor light separate',()=>{
  const sight = new Sight(), area=countryAt(35.003,135.775)
  sight.update(0,1,0,[],1)
  expect(sight.skyObstruction()).toBe(0)
  sight.update(0,1,0,[{x:0,z:0,size:36,walls:new Float32Array([15,-3,-15,-3,10,-15,3,15,3,10])}],2)
  const walls=sight.skyObstruction()
  expect(walls).toBeGreaterThan(.6)
  const narrow = locationLight(area,35,walls,false), open=locationLight(area,35,0,false)
  const lane=filmLighting({},false,24,0,narrow).effects, park=filmLighting({},false,24,0,open).effects
  expect(lane.skyLight!).toBeGreaterThan(park.skyLight!)
  expect(lane.shadows!).toBeGreaterThan(park.shadows!)
  const wet=filmLighting({},false,24,1,open).effects
  expect(wet.shadows!).toBeGreaterThan(park.shadows!)
  expect(wet.highlights!).toBeLessThan(park.highlights!)
  const overrides={temperature:0,shadows:0,saturation:0,highlights:.04,skyLight:0,bloom:0}
  expect(filmLighting(overrides,false,24,1,narrow,1).effects).toMatchObject(overrides)
  expect(filmLighting(overrides,true,24,1,narrow,1).effects).toEqual(overrides)
})
