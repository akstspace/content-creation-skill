import type { Country, Hood, Look, Pick, WallChoice } from './types'

/**
 * Materials and tower façades that are found in many countries (src/textures/extra). They are worked into
 * the tables here, in the colours each table already gives, instead of being repeated sixteen times.
 */
const TOWERS: Record<string, Pick<string>> = {
  us: [['tower-fins', 3], ['tower-black', 4], ['tower-sixties', 3], ['tower-stone', 3], ['tower-precast', 2]],
  jp: [['tower-precast', 3], ['tower-stone', 3], ['tower-blades', 2], ['tower-terracotta', 1.5]],
  cn: [['tower-fins', 3], ['tower-stone', 4], ['tower-blades', 2], ['tower-frame', 2]],
  ae: [['tower-blades', 4], ['tower-frame', 3], ['tower-stone', 2]],
  gb: [['tower-frame', 3], ['tower-terracotta', 4], ['tower-stone', 3], ['tower-sixties', 1.5]],
  de: [['tower-stone', 4], ['tower-precast', 3], ['tower-fins', 2], ['tower-terracotta', 1.5]],
  nl: [['tower-frame', 3], ['tower-terracotta', 3], ['tower-black', 2], ['tower-precast', 2]],
  fr: [['tower-stone', 4], ['tower-sixties', 3], ['tower-fins', 2], ['tower-blades', 1.5]],
  it: [['tower-stone', 4], ['tower-sixties', 3], ['tower-blades', 2]],
  es: [['tower-stone', 3], ['tower-blades', 3], ['tower-terracotta', 2], ['tower-precast', 1.5]],
  tr: [['tower-fins', 3], ['tower-stone', 3], ['tower-black', 2]],
  gr: [['tower-stone', 3], ['tower-blades', 3], ['tower-precast', 1.5]],
  in: [['tower-blades', 3], ['tower-terracotta', 2], ['tower-sixties', 2], ['tower-stone', 1.5]],
  mx: [['tower-sixties', 3], ['tower-frame', 2], ['tower-stone', 3], ['tower-black', 1.5]],
  th: [['tower-fins', 3], ['tower-sixties', 2], ['tower-precast', 3]],
  ke: [['tower-sixties', 3], ['tower-blades', 2], ['tower-precast', 2], ['tower-stone', 1]],
  br: [['tower-precast', 3], ['tower-blades', 3], ['tower-black', 2], ['tower-sixties', 2]],
}
/** Part of the offices that takes one of the façades above */
const TALL = 0.45
/** Where flat roofs are covered with bitumen rather than tiles, gravel or lime */
const FELT = 'nl de gb fr jp us cn tr'.split(' ')
/** Where new houses are clad in larch and cedar */
const TIMBER: Record<string, number> = { nl: 0.1, de: 0.09, gb: 0.08, fr: 0.07, us: 0.08, jp: 0.1, es: 0.03, br: 0.05 }
/** Some shops are shut, whatever the hour. */
const SHUT: Pick<string> = [['shutter-steel', 4], ['shutter-faded', 3], ['shutter-holes', 2]], CLOSED = 0.08
const LARCH = [0xb08a5e, 0x9c8a72, 0x8f8a80, 0xa9784a]

const total = (l: Pick<unknown>) => l.reduce((s, [, w]) => s + w, 0)
/** Give part of a surface's weight to another one, in the same colours */
const swap = (l: Pick<WallChoice>, from: string, to: string, part: number): Pick<WallChoice> =>
  l.flatMap(([c, w]): Pick<WallChoice> => (c.surface === from ? [[c, w * (1 - part)], [{ ...c, surface: to }, w * part]] : [[c, w]]))
/** Add something so that it gets this share of the whole list */
const add = <T>(l: Pick<T>, what: Pick<T>, share: number): Pick<T> => { const k = (total(l) * share) / (1 - share) / total(what); return [...l, ...what.map(([x, w]): [T, number] => [x, w * k])] }

export function withShared(c: Country): Country {
  const { hoods: h, code } = c
  const roof = (l: Look): Look => (FELT.includes(code) ? { ...l, roofs: swap(l.roofs, 'roof-flat', 'roof-bitumen', 0.6) } : l)
  const wood = (l: Look, k = 1): Look => (TIMBER[code] ? { ...l, walls: add(l.walls, [[{ surface: 'timber-slats', tints: LARCH }, 1]], TIMBER[code] * k) } : l)
  const hoods: Record<Hood, Look> = {
    old: roof(h.old), row: roof(wood(h.row, 0.6)), villa: roof(wood(h.villa)), flats: roof(wood(h.flats, 0.5)),
    biz: roof({ ...h.biz, walls: add(swap(h.biz.walls, 'metal-painted', 'metal-panels', 0.7), [[{ surface: 'granite', tints: [0x8a8784, 0x5d5b5a, 0x9b8478] }, 1]], 0.14), windows: add(h.biz.windows, TOWERS[code], TALL) }),
    works: roof({ ...h.works, walls: swap(h.works.walls, 'metal-painted', 'metal-ribbed', 0.75), roofs: swap(h.works.roofs, 'metal-painted', 'metal-ribbed', 0.75) }),
  }
  for (const k of Object.keys(hoods) as Hood[]) hoods[k] = { ...hoods[k], shops: add(hoods[k].shops, SHUT, CLOSED) }
  const square: Record<string, Pick<WallChoice>> = {
    nl: [[{ surface: 'klinker', tints: [0x914f3e, 0x9a5945] }, 1]],
    fr: [[{ surface: 'cobbles', tints: [0x77736c, 0x89857d] }, 1]], gb: [[{ surface: 'gb-flags', tints: [0x9a968c] }, 1]],
    de: [[{ surface: 'cobbles', tints: [0x88847b, 0x99958c] }, 1]], it: [[{ surface: 'it-basolato', tints: [0x6f6c68, 0x7d7973] }, 1]],
    es: [[{ surface: 'es-panot', tints: [0x99948b, 0xa8a196] }, 1]], gr: [[{ surface: 'gr-plaka', tints: [0xb5ad9f, 0xa39c90] }, 1]],
    tr: [[{ surface: 'pavers', tints: [0x92918d, 0xa6a49e] }, 1]], jp: [[{ surface: 'pavers', tints: [0x99958d, 0xb1aa9c] }, 1]],
    cn: [[{ surface: 'pavers', tints: [0x99958d, 0xaaa69c] }, 1]], th: [[{ surface: 'pavers', tints: [0xa59f94, 0xb9b1a3] }, 1]],
    in: [[{ surface: 'pavers', tints: [0xa59f94, 0xb9b1a3] }, 1]], ae: [[{ surface: 'pavers', tints: [0xb8b1a3, 0xc6beb0] }, 1]],
    us: [[{ surface: 'concrete', tints: [0xaaa8a1, 0xbcbab3] }, 1]], mx: [[{ surface: 'pavers', tints: [0x9c9587, 0xb0a895] }, 1]],
    br: [[{ surface: 'pavers', tints: [0x9c9587, 0xb0a895] }, 1]], ke: [[{ surface: 'pavers', tints: [0xa59f94, 0xb9b1a3] }, 1]],
  }
  return { ...c, hoods, street: { ...c.street, square: square[code] } }
}

/** Kerb stones: granite or concrete, colour, width of the top, length of a stone, and how they are painted (see KerbStyle) in what share of the streets */
export const KERBS: Record<string, { granite: boolean; color: number; wide: number; stone: number; paint?: [style: number, share: number] }> = {
  nl: { granite: false, color: 0xa9a69f, wide: 0.15, stone: 1 }, de: { granite: true, color: 0x9b9890, wide: 0.15, stone: 1 }, fr: { granite: true, color: 0xaaa498, wide: 0.2, stone: 1 },
  gb: { granite: true, color: 0x9d9a94, wide: 0.15, stone: 0.92 }, us: { granite: false, color: 0xb3afa6, wide: 0.15, stone: 3 }, jp: { granite: false, color: 0xa8a7a1, wide: 0.18, stone: 0.6 },
  cn: { granite: true, color: 0xa5a4a0, wide: 0.15, stone: 0.75 }, in: { granite: false, color: 0xa39c90, wide: 0.15, stone: 0.6, paint: [1, 0.65] }, it: { granite: true, color: 0xa8a296, wide: 0.25, stone: 1 },
  es: { granite: true, color: 0xa7a39a, wide: 0.2, stone: 1 }, gr: { granite: false, color: 0xb2ada2, wide: 0.2, stone: 1 }, tr: { granite: false, color: 0xa39e95, wide: 0.15, stone: 0.7, paint: [2, 0.2] },
  mx: { granite: false, color: 0xa8a297, wide: 0.15, stone: 1, paint: [4, 0.4] }, th: { granite: false, color: 0xa7a298, wide: 0.15, stone: 1, paint: [3, 0.35] }, br: { granite: false, color: 0xa59f95, wide: 0.15, stone: 1, paint: [4, 0.12] },
  ke: { granite: false, color: 0xaaa499, wide: 0.15, stone: 0.9, paint: [1, 0.3] },
  ae: { granite: false, color: 0xb4ada0, wide: 0.15, stone: 0.8, paint: [2, 0.55] },
}

/**
 * Where small streets have no pavement: asphalt from wall to wall, everybody shares it.
 * `lines`: a white line along either side, as in Japan; `bikes`: share of the wall with scooters and motorbikes in front of it
 */
export const BARE: Record<string, { lines?: boolean; bikes: number; cars: number }> = { in: { bikes: 0.22, cars: 0.07 }, th: { bikes: 0.18, cars: 0.07 }, ke: { bikes: 0.07, cars: 0.08 }, jp: { lines: true, bikes: 0.02, cars: 0.02 } }
/** Share of attached houses with plants at the foot of the front */
export const PLANTED: Record<string, number> = { in: 0.08, th: 0.2, cn: 0.1, br: 0.2, ke: 0.15, mx: 0.15, tr: 0.12, gr: 0.2, ae: 0.05, it: 0.12, es: 0.12, jp: 0.35 }
