import type { Country, WallChoice } from './types'

const PAINT: WallChoice = { surface: 'plaster-worn', tints: [0xe5dfce, 0xd8d2c2, 0xe3cfa3, 0xc4d2c6, 0xdabaa5, 0xc0cacf, 0xc8c2b3] }
const FRESH: WallChoice = { surface: 'stucco', tints: [0xf0ece0, 0xe8dcc0, 0xd8d2c6, 0xe3c9a8, 0xb9b3a8] }
const BARE: WallChoice = { surface: 'concrete', tints: [0xb2afa6, 0x9b978e] }
const TILE: WallChoice = { surface: 'th-tile', tints: [0xd8d3c6, 0x9fb5b0, 0xb98f72, 0xe5e1d6] }
const TEAK: WallChoice = { surface: 'wood', tints: [0x6e4a33, 0x8a6244, 0x5c4231] }
const ROOF: WallChoice = { surface: 'tiles-clay', tints: [0x9c5439, 0x824333, 0x536d5c, 0x744c3f, 0x5a6068] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0xa19b90, 0x8c867c] }

export const th: Country = {
  code: 'th', name: 'Thailand',
  note: 'Rows of narrow four-storey concrete shophouses with folding steel shutters, sunshades and window grilles, a mass of overhead cables, food stalls and plastic chairs on the pavement, three-wheelers and pink and green taxis.',
  hoods: {
    old: {
      walls: [[PAINT, 7], [FRESH, 2], [TILE, 1], [BARE, 0.8], [{ surface: 'th-stained', tints: [0xd9d3c0, 0xc9cfc4, 0xd8c2a8, 0xb9c6cb] }, 3]],
      windows: [['th-shophouse-old', 3], ['th-steel-grille', 4], ['th-louvre', 2], ['th-fins', 1.5], ['slide-alu', 1.5], ['shut-blue', 0.4], ['th-sino', 3], ['th-balcony-old', 2.5], ['th-wood-louvre', 1], ['th-aircon', 1.5]],
      doors: [['th-door-slide', 3], ['th-door-teak', 1], ['th-door-fold', 2.5]],
      shops: [['th-shop-open', 5], ['th-shop-closed', 3], ['th-shop-wood', 1.5], ['th-shop-cafe', 2], ['th-shop-noodle', 3], ['th-shop-massage', 2], ['th-shop-mart', 1]],
      roofs: [[FLAT, 5], [ROOF, 1.5]],
      shapes: [['flat', 7], ['gable', 2.5]],
      gables: [['parapet', 1]],
      pitch: 28, storey: 3.4, bay: 1.95, floors: [2, 4], shopOdds: 0.9,
      extras: { ac: 0.75, awning: 0.55, balcony: 0.4, tank: 0.35, clutter: 0.7, boards: 0.85, cornice: 0.3, bands: 0.4, green: 0.15 },
    },
    row: {
      walls: [[PAINT, 5], [FRESH, 5], [{ surface: 'th-stained', tints: [0xd9d3c0, 0xc9cfc4, 0xd8c2a8, 0xb9c6cb] }, 2]],
      windows: [['th-dark', 4], ['th-steel-grille', 2], ['th-villa', 2], ['th-louvre', 1], ['th-mosquito', 2.5], ['th-laan', 2.5], ['th-aircon', 1]],
      doors: [['th-door-slide', 5], ['th-door-teak', 1], ['th-door-house', 2]],
      shops: [['th-shop-open', 2], ['th-shop-closed', 1], ['th-shop-noodle', 2], ['th-shop-mart', 1.5]],
      roofs: [[ROOF, 6], [FLAT, 3]],
      shapes: [['gable', 7], ['flat', 3]],
      pitch: 30, storey: 3, bay: 2.3, floors: [2, 3], shopOdds: 0.25,
      extras: { balcony: 0.55, ac: 0.75, clutter: 0.5, fence: 0.75, awning: 0.4, porch: 0.4 },
    },
    villa: {
      walls: [[FRESH, 7], [PAINT, 2], [TEAK, 1.2]],
      windows: [['th-villa', 4], ['th-dark', 3], ['th-teak', 1.2], ['casement-white', 1], ['th-laan', 2.5], ['th-wood-louvre', 1.2]],
      doors: [['th-door-teak', 3], ['th-door-slide', 2], ['th-door-house', 2]],
      shops: [['th-shop-open', 1]],
      roofs: [[ROOF, 1]],
      shapes: [['hip', 6], ['gable', 5]],
      pitch: 33, storey: 3, bay: 2.9, floors: [1, 2],
      extras: { porch: 0.6, fence: 0.9, garage: 0.4, balcony: 0.35, ac: 0.6, clutter: 0.2, tank: 0.25 },
    },
    flats: {
      walls: [[FRESH, 6], [PAINT, 3], [BARE, 1], [{ surface: 'th-stained', tints: [0xd9d3c0, 0xc9cfc4, 0xd8c2a8, 0xb9c6cb] }, 2]],
      windows: [['th-condo', 5], ['th-dark', 3], ['slide-alu', 2], ['th-block', 0.3], ['th-mosquito', 1.5], ['th-condo-glass', 3], ['th-aircon', 1.5]],
      doors: [['th-door-glass', 1], ['th-door-condo', 2.5]],
      shops: [['th-shop-cafe', 1], ['shop-alu', 1], ['th-shop-massage', 1], ['th-shop-mart', 2.5]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 9], ['hip', 0.6]],
      pitch: 28, storey: 2.95, bay: 2.9, floors: [5, 12], shopOdds: 0.2,
      extras: { balcony: 0.8, ac: 0.85, clutter: 0.55, tank: 0.3, bands: 0.35, green: 0.12 },
    },
    biz: {
      walls: [[{ surface: 'metal-painted', tints: [0xb1b7ba, 0x4d5459] }, 2.5], [{ surface: 'concrete' }, 2], [FRESH, 1]],
      windows: [['curtain-silver', 4], ['curtain-black', 2.5], ['th-fins', 1.5], ['th-condo-glass', 1.5], ['th-office', 2]],
      doors: [['th-door-glass', 1], ['th-door-condo', 1]],
      shops: [['shop-alu', 1], ['th-shop-cafe', 1], ['th-shop-mart', 2]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 2.2, floors: [7, 20], shopOdds: 0.35,
      extras: { boards: 0.55, bands: 0.3, green: 0.15 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xd2d4d0, 0x7fa0b0, 0xa9b0ab] }, 5], [PAINT, 2.5], [BARE, 1]],
      windows: [['slide-alu', 3], ['th-louvre', 2], ['th-block', 0.6], ['th-factory', 3]],
      doors: [['th-door-slide', 1]],
      shops: [['th-shop-closed', 2], ['th-shop-open', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0x9ea7a8, 0x4f7a94, 0x8c4a3c] }, 1]],
      shapes: [['gable', 7], ['flat', 2]],
      pitch: 14, storey: 4.2, bay: 3.6, floors: [1, 2], shopOdds: 0.2,
      extras: { boards: 0.4 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 6], ['lamp-arm', 2]], bench: [['bench-stone', 4], ['bench-iron', 1]], bin: [['bin-dual', 3], ['bin-round', 1.5], ['bin-wheelie', 1.5]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['pole-wires', 7], ['street-food', 5], ['table-stools', 4.5], ['planter', 3], ['chair-plastic', 2], ['shrine-small', 1.8], ['fruit-stall', 2], ['sign-traffic', 1.8], ['crates', 1.5], ['tray-lottery', 1], ['cabinet', 1], ['barrier-police', 0.6], ['cones-bar', 0.5]],
    sidewalk: [[{ surface: 'th-footpath' }, 5], [{ surface: 'pavers', tints: [0xa49d91] }, 3], [{ surface: 'th-granolithic' }, 1.5]], lane: [[{ surface: 'asphalt' }, 4], [{ surface: 'asphalt-old', tints: [0x8f8c86] }, 4]], centreLine: 0xe5b32a,
    vehicles: [['scooter', 7], ['pickup', 4], ['sedan', 3.5], ['suv', 2], ['hatch', 2], ['tuktuk-th', 1.2], ['van', 1.4], ['motorbike', 1.2], ['songthaew-th', 0.6], ['taxi-th', 0.8]],
    paints: [[0xf1f1ef, 4.5], [0x1c1d20, 2.5], [0xa8abad, 2.2], [0x5c6063, 1.8], [0xd9528c, 0.8], [0x2f9a5a, 0.6], [0x9a1f22, 0.7], [0x274b7c, 0.7]],
    bikes: 0.8, bikeKinds: [['bike-road', 1]],
    boats: [['boat-longtail', 6], ['boat-row', 2]],
    trees: [['banyan', 3.5], ['palm', 1.2], ['acacia', 2.5], ['jacaranda', 0.8], ['palm-royal', 0.4], ['gulmohar', 2.2], ['plumeria', 1.2], ['banana', 0.7]],
  },
}
