import type { Country, WallChoice } from './types'

const RED: WallChoice = { surface: 'brick-red', tints: [0x7a483d, 0x6d4139, 0x8c5a4b, 0x603c36] }
const BROWNSTONE: WallChoice = { surface: 'limestone', tints: [0x6f4a3b, 0x7a5243, 0x634236] }
const LIME: WallChoice = { surface: 'limestone', tints: [0xd2c8b4, 0xc3b79f] }
const BUFF: WallChoice = { surface: 'brick-buff', tints: [0xb79a72, 0xa58863, 0xc9b490] }
const SIDING: WallChoice = { surface: 'us-siding', tints: [0xf0eee6, 0xe2ddcd, 0xb9c4c6, 0x8fa0a8, 0xc9c0a5, 0x9aa38b, 0x6f7a80, 0xd9c9a8] }
const STUCCO: WallChoice = { surface: 'stucco', tints: [0xe6d8bc, 0xd8c3a0, 0xefe6d4, 0xcfae88] }
const SHINGLE: WallChoice = { surface: 'us-shingle', tints: [0x5b5752, 0x4b4a4a, 0x665c52, 0x56595a] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x8c8a86, 0x6e6c69, 0xb4b1aa] }

export const us: Country = {
  code: 'us', name: 'United States',
  note: 'Brick and brownstone blocks with iron fire escapes and water tanks downtown, wooden houses with porches and lawns further out, wide concrete sidewalks, yellow centre lines and pickup trucks.',
  hoods: {
    old: {
      walls: [[RED, 6], [BROWNSTONE, 2.5], [LIME, 1.5], [BUFF, 1.5], [{ surface: 'us-whitebrick', tints: [0xd9d6cb, 0xe6e3da] }, 0.8]],
      windows: [['hung-stone', 4], ['us-tenement', 4], ['hung-brownstone', 1.5], ['us-hung-ac', 1], ['loft-steel', 0.8], ['us-castiron', 3], ['us-prewar', 2]],
      doors: [['us-door-brownstone', 3], ['us-door-awning', 2], ['door-black', 1], ['us-door-walkup', 2]],
      shops: [['us-shop-deli', 4], ['us-shop-main', 4], ['us-shop-diner', 0.4], ['us-shop-cafe', 3], ['us-shop-pizza', 2]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 9], ['mansard', 0.6]],
      gables: [['parapet', 1]],
      pitch: 30, storey: 3.3, bay: 2.1, floors: [4, 6], shopOdds: 0.6,
      extras: { fireEscape: 0.45, cornice: 0.8, bands: 0.4, tank: 0.3, stoop: 0.35, ac: 0.2, awning: 0.45, boards: 0.35, chimney: 0.3 },
    },
    row: {
      walls: [[RED, 4], [SIDING, 3.5], [BROWNSTONE, 1.2], [STUCCO, 0.8]],
      windows: [['hung-stone', 3], ['us-craftsman', 3], ['us-shutters', 1.5], ['us-hung-ac', 0.7], ['us-bay-sf', 2], ['us-pair', 2]],
      doors: [['us-door-brownstone', 2], ['us-door-suburb', 2.5], ['us-door-walkup', 1], ['us-door-craft', 1.5]],
      shops: [['us-shop-deli', 1], ['us-shop-main', 1], ['us-shop-cafe', 2]],
      roofs: [[FLAT, 3], [SHINGLE, 4]],
      shapes: [['flat', 4], ['gable', 5], ['hip', 1]],
      pitch: 30, storey: 3, bay: 2.3, floors: [2, 3], shopOdds: 0.05,
      extras: { stoop: 0.55, cornice: 0.45, porch: 0.45, bay: 0.35, chimney: 0.4, fence: 0.35, ac: 0.12 },
    },
    villa: {
      walls: [[SIDING, 6], [STUCCO, 2], [RED, 1.8]],
      windows: [['us-shutters', 3], ['us-picture', 3], ['us-craftsman', 2.5], ['us-slider', 1.2], ['us-colonial', 2], ['us-porchwin', 2]],
      doors: [['us-door-suburb', 1], ['us-door-craft', 1.5]],
      shops: [['us-shop-strip', 1]],
      roofs: [[SHINGLE, 9], [{ surface: 'tiles-clay', tints: [0x995b43] }, 0.6]],
      shapes: [['gable', 7], ['hip', 3]],
      pitch: 32, storey: 2.8, bay: 3.3, floors: [1, 2],
      extras: { porch: 0.6, garage: 0.75, chimney: 0.45, dormer: 0.25, fence: 0.2, solar: 0.06 },
    },
    flats: {
      walls: [[RED, 4], [BUFF, 2.5], [STUCCO, 2], [SIDING, 1], [{ surface: 'us-castpanel', tints: [0xcfc6b4, 0xb7ad9b, 0xdad3c5] }, 1], [{ surface: 'us-whitebrick', tints: [0xd9d6cb, 0xe6e3da] }, 2.5]],
      windows: [['us-balcony', 2.5], ['us-slider', 2], ['fixed-bronze', 2], ['us-hung-ac', 2.5], ['us-prewar', 2], ['us-pair', 2.5], ['us-condo', 3]],
      doors: [['us-door-awning', 2], ['door-glass', 1], ['us-door-steel', 2]],
      shops: [['us-shop-strip', 1], ['us-shop-deli', 1], ['us-shop-brick', 2]],
      roofs: [[FLAT, 6], [SHINGLE, 1]],
      shapes: [['flat', 8], ['hip', 1], ['gable', 1]],
      pitch: 24, storey: 2.95, bay: 2.8, floors: [4, 7], shopOdds: 0.12,
      extras: { balcony: 0.4, bands: 0.35, tank: 0.2, ac: 0.15, fireEscape: 0.12, awning: 0.1 },
    },
    biz: {
      walls: [[LIME, 2.5], [RED, 1], [{ surface: 'metal-painted', tints: [0x7f868b, 0x3e4348] }, 2], [{ surface: 'concrete' }, 1.5], [{ surface: 'us-castpanel', tints: [0xcfc6b4, 0xb7ad9b, 0xdad3c5] }, 2.5]],
      windows: [['curtain-silver', 3], ['curtain-black', 3], ['us-chicago', 1.5], ['fixed-bronze', 1.2], ['us-condo', 1.2], ['us-ribbon', 1.5], ['us-setback', 2.5]],
      doors: [['door-glass', 2], ['us-door-awning', 1], ['us-door-steel', 1]],
      shops: [['us-shop-main', 1], ['us-shop-strip', 1], ['us-shop-brick', 3]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.8, bay: 2.1, floors: [8, 22], shopOdds: 0.3,
      extras: { bands: 0.35, cornice: 0.3, tank: 0.25 },
    },
    works: {
      walls: [[{ surface: 'concrete', tints: [0xc9c4b8, 0xb1ada3, 0xd8d0bd] }, 4], [RED, 2.5], [{ surface: 'metal-painted', tints: [0xc6c9c8, 0x90999e, 0xb7ab92] }, 3]],
      windows: [['us-arch-warehouse', 2], ['loft-steel', 2], ['fixed-bronze', 1], ['us-ribbon', 1]],
      doors: [['door-glass', 1]],
      shops: [['us-shop-strip', 1]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 9], ['gable', 1], ['sawtooth', 0.4]],
      pitch: 10, storey: 4.6, bay: 4.2, floors: [1, 2], shopOdds: 0.05,
      extras: { boards: 0.35, tank: 0.08 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 7], ['lamp-classic', 1.5], ['lamp-globe', 0.6]], bench: [['bench-slat', 4], ['bench-iron', 1]], bin: [['bin-mesh', 4], ['bin-wheelie', 1.5]], signal: 'signal-us', stop: 'stop-shelter',
    local: [['hydrant-us', 5], ['sign-traffic', 3.5], ['parking-meter', 3], ['pole-wires', 2.5], ['postbox-us', 2], ['news-boxes', 1.5], ['planter', 1.5], ['rack-bike', 1], ['cabinet', 1], ['mailbox-villa', 0.3], ['street-food', 0.6], ['news-kiosk', 0.4], ['cones-bar', 0.4]],
    sidewalk: [[{ surface: 'us-sidewalk' }, 1]], lane: [[{ surface: 'asphalt' }, 6], [{ surface: 'asphalt-old', tints: [0x7f7d79] }, 3]], centreLine: 0xe0a81c,
    vehicles: [['suv', 5], ['pickup', 3], ['sedan', 4], ['hatch', 1.2], ['van', 1.2], ['taxi-us', 0.7], ['truck-box', 0.6], ['city-ev', 0.2], ['bus-us', 0.15], ['delivery-us', 0.35], ['school-bus-us', 0.08]],
    paints: [[0xecedec, 3.6], [0x191a1d, 3.2], [0x5c6064, 2.8], [0xa9adb0, 2], [0x27477a, 1.2], [0x8f1a1c, 1.2], [0x6d6450, 0.4]],
    bikes: 1.5, bikeKinds: [['bike-road', 4], ['bike-share', 3]],
    boats: [['boat-dinghy', 3], ['boat-row', 1], ['boat-yacht', 1], ['boat-fishing', 0.8]],
    trees: [['maple', 4], ['plane', 3], ['elm', 1.5], ['linden', 1], ['cherry', 0.8], ['ginkgo', 0.6], ['oak', 2.5]],
  },
}
