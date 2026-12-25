import type { LocalId } from '../../meshes/ids'
import type { Decal } from '../litter'

/** What is customary in the streets of a country, apart from how things look. */
export interface Habits {
  /** How often roads were dug up and mended, 0..1 */ wear: number
  /** Usual manhole cover, the second most usual one, and the drain at the kerb */ cover: Decal; other: Decal; drain: Decal
  /** Share of the smaller streets with a line of poles and overhead cables */ poles?: number
  /** Plots are built up nearly to the boundary, so houses count as attached across a gap nobody can walk through */ gaps?: boolean
  /** Betel is chewed, and spat out in the street */ betel?: boolean
  /** Sand and bricks for building are tipped at the roadside */ sand?: boolean
  /** What encloses plots along the street, and how high; a plastered wall of 2.1 m unless it says otherwise */ enclosure?: ['wall' | 'hedge', height: number]
  bollard?: LocalId; /** What marks both ends of a zebra crossing */ crossingPost?: LocalId
}
const HABITS: Record<string, Habits> = {
  nl: { wear: 0.2, cover: 'cover-concrete', other: 'lid-valve', drain: 'drain-slots', bollard: 'bollard-amsterdam', enclosure: ['hedge', 1.9] },
  de: { wear: 0.25, cover: 'cover-concrete', other: 'cover-comb', drain: 'drain-slots', enclosure: ['hedge', 1.9] },
  fr: { wear: 0.35, cover: 'cover-comb', other: 'cover-studs', drain: 'drain-slots', enclosure: ['wall', 1.9] },
  gb: { wear: 0.5, cover: 'lid-plate', other: 'cover-studs', drain: 'drain-slots', crossingPost: 'beacon-belisha', enclosure: ['hedge', 1.9] },
  us: { wear: 0.7, cover: 'cover-studs', other: 'cover-comb', drain: 'drain-waves', poles: 0.3, enclosure: ['hedge', 1.9] },
  jp: { wear: 0.14, cover: 'cover-fan', other: 'cover-comb', drain: 'drain-slots', poles: 0.85, enclosure: ['wall', 1.7] },
  cn: { wear: 0.3, cover: 'cover-comb', other: 'cover-studs', drain: 'drain-slots' },
  in: { wear: 0.9, cover: 'cover-concrete', other: 'lid-plate', drain: 'drain-slots', poles: 0.8, gaps: true, betel: true, sand: true },
  it: { wear: 0.6, cover: 'cover-studs', other: 'lid-valve', drain: 'drain-waves' },
  es: { wear: 0.35, cover: 'cover-studs', other: 'cover-fan', drain: 'drain-waves' },
  gr: { wear: 0.6, cover: 'cover-studs', other: 'cover-concrete', drain: 'drain-slots', poles: 0.3 },
  tr: { wear: 0.55, cover: 'cover-comb', other: 'cover-studs', drain: 'drain-slots', poles: 0.18 },
  mx: { wear: 0.8, cover: 'cover-studs', other: 'cover-concrete', drain: 'drain-waves', poles: 0.75, gaps: true },
  th: { wear: 0.5, cover: 'cover-concrete', other: 'lid-plate', drain: 'drain-slots', poles: 0.85, gaps: true },
  br: { wear: 0.75, cover: 'cover-comb', other: 'cover-concrete', drain: 'drain-waves', poles: 0.8, gaps: true },
  ke: { wear: 0.8, cover: 'cover-concrete', other: 'lid-plate', drain: 'drain-slots', poles: 0.6, gaps: true, sand: true, enclosure: ['wall', 2.3] },
  ae: { wear: 0.1, cover: 'cover-studs', other: 'lid-plate', drain: 'drain-slots', enclosure: ['wall', 2.4] },
}
/** By the country whose looks are used */
export const habitsOf = (code: string): Habits => HABITS[code] ?? HABITS.nl
