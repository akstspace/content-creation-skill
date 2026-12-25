import { balconies, fireEscape } from './details/balcony'
import { bayWindows } from './details/bay'
import { curtain } from './details/curtain'
import { corners, eaves, pentice, seams } from './details/edges'
import { docks, entrance, fence, garage } from './details/entrance'
import { fixtures } from './details/fixtures'
import { siteOf } from './details/front'
import { adorn, local } from './details/local'
import { bands, brackets, quoins, rustic, timber } from './details/mouldings'
import { oddments } from './details/rooftop'
import { oriels } from './details/relief'
import { shopfronts } from './details/shopfront'
import { coolers, drains, lived, windows } from './details/windows'
import type { Plot } from './plot'
import type { RoofPlan } from './roofs'
import type { FacadeBuilder } from './shapes'

/**
 * Everything on a building that only counts from close by. Whatever changes its outline against the sky is made by
 * buildRoof, so that it is there from afar as well.
 */
export function dress(out: FacadeBuilder, p: Plot, r: RoofPlan): void {
  if (p.area < 20 || !r.front) return
  const t = siteOf(out, p, r)
  // Big things first: they hide windows and claim their space.
  garage(t); docks(t); bayWindows(t); oriels(t); local(t); pentice(t); fireEscape(t); balconies(t)
  brackets(t); bands(t); quoins(t); corners(t); curtain(t); rustic(t); timber(t)
  shopfronts(t); drains(t); entrance(t); windows(t); coolers(t); lived(t); adorn(t); fixtures(t); eaves(t); seams(t); fence(t); oddments(t)
}
