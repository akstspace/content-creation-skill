import type { Look } from '../looks/types'
import type { Plot } from '../plot'

/** Parts of countries that build in their own way. The tables only add pictures, so the pictures tell where we are. */
export type Region = '' | 'us-ne' | 'us-sw' | 'us-so' | 'in-raj' | 'in-ka' | 'in-west' | 'fr-al' | 'fr-mi' | 'fr-nord' | 'de-by' | 'de-hh' | 'it-ve' | 'it-so' | 'es-an' | 'es-no' | 'gb-co' | 'gb-sc'
  | 'jp-ky' | 'jp-ho' | 'cn-jn' | 'cn-gd' | 'gr-cy' | 'mx-yu' | 'tr-eg' | 'br-ba' | 'th-cm' | 'nl-za' | 'nl-li' | 'ae-ol'
const MARK = /^(us-(?:ne|sw|so)|in-(?:raj|ka|goa|mum)|fr-(?:al|mi|br|no)|de-(?:by|sw|hh)|it-(?:ve|so)|es-(?:an|no)|gb-(?:co|bath|sc)|jp-(?:ky|ho)|cn-(?:jn|sh|gd)|gr-cy|mx-yu|tr-eg|br-ba|th-cm|nl-(?:za|li)|ae-ol)-/
const SAME: Record<string, Region> = { 'in-goa': 'in-west', 'in-mum': 'in-west', 'fr-br': 'fr-nord', 'fr-no': 'fr-nord', 'de-sw': 'de-by', 'gb-bath': 'gb-co', 'cn-sh': 'cn-jn' }
const known = new WeakMap<Look, Region>()
export function regionOf(p: Plot): Region {
  let r = known.get(p.look)
  if (r === undefined) {
    r = ''
    for (const [id] of p.look.windows) { const m = MARK.exec(id); if (m) { r = SAME[m[1]] ?? (m[1] as Region); break } }
    known.set(p.look, r)
  }
  return r
}

/** What walls are made of, as far as corners, sills and lintels care. */
export type Made = 'brick' | 'boards' | 'stone' | 'plaster' | 'tile' | 'panel'
const MADE: [Made, RegExp][] = [
  ['brick', /brick|stock|klinker|backstein|ladrillo|laterite|meuliere/], ['boards', /^wood$|slats|siding|shingle|boards|zaanhout|ahsap|yakisugi|teakwall/], ['tile', /tile$|pastilha|mosaic|azulejo/],
  ['stone', /limestone|pierre|granit|sandstone|cotswold|mergel|tufo|petra|tas$|alacati|coral|ae-stone|jaipur|tezontle/], ['panel', /concrete|metal|panel|stained/],
]
const seen = new Map<string, Made>()
export function madeOf(p: Plot): Made {
  let name = ''
  for (const [w] of p.look.walls) if (p.surface(w.surface) === p.wall.surface) { name = w.surface; break }
  let m = seen.get(name)
  if (!m) seen.set(name, (m = MADE.find(([, r]) => r.test(name))?.[0] ?? 'plaster'))
  return m
}

/** Chance that beams show on the walls, and their colour. */
export function framed(p: Plot): number {
  const w = p.windowId, m = madeOf(p), own = p.look.extras.timber ?? 0
  if (p.hood === 'works' || p.hood === 'biz' || p.hood === 'flats' || m === 'boards' || m === 'panel' || m === 'tile') return own
  if (/timber|fachwerk|vakwerk|tudor/.test(w)) return 0.94
  if (w === 'fr-basque') return 0.6
  if (m !== 'plaster') return own
  return Math.max(own, { 'fr-al': p.hood === 'old' ? 0.5 : 0.3, 'fr-nord': 0.22, 'nl-li': 0.14 }[regionOf(p) as string] ?? 0)
}
export const beams = (p: Plot): [number, number, number] => (p.windowId === 'fr-basque' ? [0.22, 0.03, 0.025] : p.code === 'gb' ? [0.028, 0.023, 0.02] : p.rand(410) < 0.25 && p.code === 'fr' ? [0.2, 0.07, 0.04] : [0.055, 0.03, 0.018])
