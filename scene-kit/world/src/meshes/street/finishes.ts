import type { Finish } from '../kit'
import type { Coat, StreetKit } from './kit'

/**
 * How to build one thing. Called three times: with a fine kit, a middling one (`k.mid`) and a coarse one (`k.far`).
 * `local` lists the countries that get a version of their own; for the others `land` is empty. `shape` counts from 0 to
 * `shapes` - 1: copies that differ in wear, goods or posters. Every shape costs draw calls, so two or three will do.
 */
export interface Recipe { make(k: StreetKit, land: string, shape: number): void; local?: readonly string[]; shapes?: number | ((land: string) => number); /** metres */ midAt?: number; swap?: number; cull?: number }

/** Thick glossy street enamel over metal. */
export const enamel = (color: number, rough = 0.36): Finish => ({ color, rough, surf: 'metal-painted' })
export const IRON = enamel(0x232a27, 0.4)
export const IRON_GREEN = enamel(0x1e3a2e, 0.38)
export const ANTHRACITE = enamel(0x34383a, 0.5)
export const BLACK: Finish = { color: 0x17191a, rough: 0.45 }
export const RUBBER: Finish = { color: 0x16171a, rough: 0.88 }
export const GALV: Finish = { color: 0x9da3a5, rough: 0.5, metal: 0.75, surf: 'metal-painted' }
export const STEEL: Finish = { color: 0xc9cdd0, rough: 0.26, metal: 1 }
export const ALU: Finish = { color: 0xb5babc, rough: 0.42, metal: 0.8 }
export const BRASS: Finish = { color: 0xb08a42, rough: 0.32, metal: 0.95 }
export const TEAK: Finish = { color: 0x8e6c4e, rough: 0.6, surf: 'wood' }
export const GREY_WOOD: Finish = { color: 0x8d7a64, rough: 0.78, surf: 'wood' }
export const CREAM: Finish = { color: 0xe9e2d0, rough: 0.5 }
export const WHITE: Finish = { color: 0xeeeeea, rough: 0.42 }
export const HOLE: Finish = { color: 0x070808, rough: 0.9 }
export const granite = (color = 0xb3aea5, rough = 0.6): Coat => ({ surf: 'stucco', color, rough, speckle: true })
export const plastic = (color: number, rough = 0.48): Finish => ({ color, rough })
