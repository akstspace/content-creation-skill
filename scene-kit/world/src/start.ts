import { wrapPi } from './geo'
import type { Pose } from './roam'
import { headingOf, keepOff, type Mode, type Roads } from './world/roads'

/** Room needed all round to stand somewhere with a bicycle, metres */
const ROOM = 0.8

/**
 * Where to set somebody down near a point: in the closest street, on the side one keeps to there, clear of everything
 * and facing along the street, towards the end that is open the furthest.
 */
export function startAt(x: number, z: number, roads: Pick<Roads, 'match'>, solid: (x: number, z: number) => boolean, mode: Mode, left: boolean): Pose {
  let m = null
  for (const r of [12, 40, 90, 200]) if ((m = roads.match(x, z, r, mode))) break
  let heading = 0.6
  if (m) {
    heading = headingOf(m.seg.bx - m.seg.ax, m.seg.bz - m.seg.az)
    if (m.t > 0.5) heading = wrapPi(heading + Math.PI)
    const side = keepOff(m.seg.cls, m.seg.w, mode) * (left ? -1 : 1)
    x = m.x + Math.cos(heading) * side; z = m.z + Math.sin(heading) * side
  }
  const free = (a: number, b: number) => {
    for (let i = 0; i < 12; i++) if (solid(a + Math.cos(i * 0.5236) * ROOM, b + Math.sin(i * 0.5236) * ROOM)) return false
    return !solid(a, b)
  }
  // Look around in growing rings.
  const near = () => {
    for (let d = 0; d < 30; d += 0.7) for (let i = 0; i < (d ? 14 : 1); i++) { const p = { x: x + Math.cos(i * 0.4488) * d, z: z + Math.sin(i * 0.4488) * d }; if (free(p.x, p.z)) return p }
    return { x, z }
  }
  const at = near(), open = (h: number) => { let d = 0.6; while (d < 40 && !solid(at.x + Math.sin(h) * d, at.z - Math.cos(h) * d)) d += 0.3; return d }
  const turned = wrapPi(heading + Math.PI), ahead = open(heading)
  return { ...at, heading: ahead < 25 && open(turned) > ahead * 1.5 ? turned : heading, speed: 0 }
}
