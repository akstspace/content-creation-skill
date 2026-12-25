import type { Plot } from '../plot'
import type { RGB } from '../shapes'
import { metal, trim, wallOf, type Paint } from './pen'

/** Paints for the parts that are not wall or roof covering. */
export interface Style {
  /** Cornices, frames, boards */ trim: Paint
  /** Sills, copings, quoins, steps */ stone: Paint
  /** Railings and brackets */ iron: Paint
  /** Gutters and downpipes */ gutter: Paint
  /** Dormer roofs, flat upper slopes, flashings */ lead: Paint
  /** Shop boards, awnings, doors, parapet plants pick from these */ gay: RGB[]
  plant: Paint
  concrete: Paint
}

/** trim, stone, iron, gutter, lead as sRGB hex; several trims mean the house chooses. */
const TABLE: Record<string, [number[], number, number, number, number]> = {
  nl: [[0xf0ece0, 0xf0ece0, 0xe4dcc6, 0x26382e], 0xcfc3a6, 0x1f2523, 0x8e9698, 0x7d858a],
  de: [[0xe9e2d2, 0xded4bd, 0xd2c4a8], 0xc9bda4, 0x24282a, 0x8b8f8e, 0x7e8789],
  fr: [[0xdccfb2, 0xe2d7bf], 0xd6c8a9, 0x17191a, 0x8d9598, 0x8b979f],
  gb: [[0xf2efe6, 0xf2efe6, 0xe8dfc9], 0xd9ceb6, 0x15181a, 0x1c1e20, 0x6d747a],
  us: [[0x3a3a35, 0x5b3a2e, 0x7f8a78, 0xc9bfa6, 0x34423c], 0xbfb39b, 0x1b1c1e, 0x5d6062, 0x74797c],
  it: [[0xeadfc6, 0xdccdae], 0xd8ccb4, 0x2a2624, 0x8a5a3c, 0x7c8184],
  es: [[0xefe6d2, 0xe2d2ae], 0xd9ccb0, 0x1d2021, 0x8a8f90, 0x7c8184],
  gr: [[0xf4f1e8, 0xece6d6], 0xe4ddcc, 0x2f3b45, 0xa3a6a4, 0x7c8184],
  tr: [[0xece3cf, 0xd8cbb0], 0xcfc3a9, 0x26292b, 0x85898a, 0x8c979c],
  in: [[0xefe7d4, 0xd8b98f, 0xc96f4a, 0xe8d9a8], 0xcabfa8, 0x3a3f45, 0x8d8f8c, 0x7c8184],
  jp: [[0xe2dfd6, 0x7a6f62, 0x54504a], 0xb4b1a8, 0x3d4247, 0x6b5a4c, 0x59636b],
  cn: [[0xe3ddcf, 0xb23a2c], 0xb9b4a8, 0x5a2f28, 0x8a8f90, 0x6f777c],
}

export function styleOf(p: Plot): Style {
  const t = TABLE[p.code] ?? TABLE.de, limestone = p.surface('limestone'), concrete = p.surface('concrete')
  // Stone houses are dressed in their own stone.
  const own = p.look.walls.some(([w]) => /limestone|pierre|cantera|sandstone|ae-stone/.test(w.surface) && p.surface(w.surface) === p.wall.surface)
  const stone = own ? { ...wallOf(p.wall.color, p.wall.surface), c: p.wall.color.map((v) => Math.min(0.85, v * 1.05)) as RGB } : wallOf(t[1], limestone)
  return {
    trim: trim(t[0][Math.floor(p.rand(301) * t[0].length)]), stone, iron: metal(t[2]), gutter: metal(t[3]), lead: metal(t[4]),
    gay: [], plant: trim(0x4d6b32), concrete: wallOf(0xa9a69e, concrete),
  }
}
