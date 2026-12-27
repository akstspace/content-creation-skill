import { expect, it } from 'vitest'
import { makePlots, type LabAtlas } from '../src/lab/plots'
import { countryAt } from '../src/world/looks/regions'
import { FacadeBuilder, Skin } from '../src/world/shapes'
import { siteOf, on } from '../src/world/details/front'
import { machiya } from '../src/world/details/machiya'
import { planRoof } from '../src/world/roofs'

const atlas: LabAtlas = {
  surfaces:{ wood:{ layer:19, mean:[.25,.12,.08] }, concrete:{ layer:13, mean:[.4,.4,.4] } },
  openings:{ 'jp-ky-sudare':{ layer:2, size:[1.68,2.03] }, 'jp-ky-door':{ layer:3, size:[1.75,2.16] },
    'jp-ky-gate':{ layer:4, size:[1.81,2.3] } },
}

function frontage(width: number, height: number, street: number, door = 'jp-ky-door') {
  const { hoods:{old} } = countryAt(35.003,135.775)
  const [plot] = makePlots([{ring:[0,0,width,0,width,9,0,9],height,seed:.3}], 'jp','old',{
    ...old, walls:[[{ surface:'wood' },1]], roofs:[[{ surface:'concrete' },1]], shapes:[['flat',1]],
    windows:[['jp-ky-sudare',1]], doors:[[door,1]], shopOdds:0,
  },atlas,[9+street])
  const roof = planRoof(plot), b = new FacadeBuilder()
  const site = siteOf(b,plot,{...roof, eaves:height, fronts:undefined})
  const front=site.main!
  on(site,front)
  const built=machiya(site,front)
  return {built, mesh:b.facades()}
}

it('keeps lattice, drainage and stone thresholds on a long narrow-lane frontage', () => {
  const {built, mesh} = frontage(16.8,9.3,2.6)
  expect(built).toBe(true)
  const skins=mesh.a.filter((_,i)=>i%4===0)
  expect(skins).toContain(8+Skin.Wall)
  expect(skins).toContain(8+Skin.Metal)
  expect(mesh.index.length/3).toBeLessThan(4000)
  expect(mesh.position.every(Number.isFinite)).toBe(true)
  expect(frontage(16.8,9.3,7).built).toBe(false)
})

it('fits shallow eaves under low blinds and rejects a single-storey frontage', () => {
  expect(frontage(5.5,7.6,3.3).built).toBe(true)
  expect(frontage(5.5,7.6,3.3,'jp-ky-gate').built).toBe(true)
  expect(frontage(5.5,3.1,3.3).built).toBe(false)
})
