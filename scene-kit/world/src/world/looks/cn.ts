import type { Country, WallChoice } from './types'

const GREY: WallChoice = { surface: 'cn-greybrick', tints: [0x75787a, 0x848688, 0x6b6d6e] }
const TILE: WallChoice = { surface: 'cn-tile', tints: [0xe8e5de, 0xd7c7b1, 0xcba08a, 0xc0c6c6, 0xe2d9ca, 0xa3715f, 0xdfe2df] }
const PAINT: WallChoice = { surface: 'stucco', tints: [0xe7dcc6, 0xd9c3a5, 0xc49177, 0xe4dfd4, 0xd5b692, 0xc6c3bc] }
const WHITE: WallChoice = { surface: 'plaster-worn', tints: [0xeae7df, 0xdad5c9] }
const RED: WallChoice = { surface: 'brick-red', tints: [0x8a5549, 0x794a41] }
const WA: WallChoice = { surface: 'cn-wa', tints: [0x575a5d, 0x666869, 0x4c4f51] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x8f8e8c, 0x98908b, 0x7f8487] }

export const cn: Country = {
  code: 'cn', name: 'China',
  note: 'Grey brick lanes with red lacquered doors and curved tile roofs, six-storey walk-ups faced in small tiles with window cages and enclosed balconies, and behind them rows of thirty-storey towers. Wide roads, shared bikes and electric scooters.',
  hoods: {
    old: {
      walls: [[GREY, 5], [WHITE, 2], [TILE, 2.5], [RED, 0.8], [{ surface: 'cn-mosaic' }, 0.8]],
      windows: [['cn-shikumen', 4], ['cn-lattice', 3], ['cn-cage', 2], ['cn-slide-green', 2], ['cn-art-deco', 2.5], ['cn-courtyard-long', 1.5], ['cn-hutong', 2]],
      doors: [['cn-door-red', 3], ['cn-door-shikumen', 3], ['cn-door-hutong', 2]],
      shops: [['cn-shop-red', 4], ['cn-shop-blue', 2], ['cn-shop-old', 3], ['cn-shop-modern', 2], ['cn-shop-dumpling', 3], ['cn-shop-bubble', 1]],
      roofs: [[WA, 6], [FLAT, 2]],
      shapes: [['gable', 7], ['hip', 1], ['pagoda', 0.5], ['flat', 2]],
      pitch: 28, storey: 3.2, bay: 2.4, floors: [1, 3], shopOdds: 0.8,
      extras: { boards: 0.75, ac: 0.55, clutter: 0.5, balcony: 0.15, awning: 0.2 },
    },
    row: {
      walls: [[GREY, 4], [TILE, 3], [WHITE, 2], [RED, 1.5], [{ surface: 'cn-mosaic' }, 1]],
      windows: [['cn-slide-green', 3], ['cn-cage', 3], ['cn-shikumen', 2], ['cn-lattice', 1], ['cn-hutong', 2], ['cn-awning-bar', 2.5]],
      doors: [['cn-door-shikumen', 3], ['cn-door-red', 2], ['cn-door-hutong', 1.5]],
      shops: [['cn-shop-blue', 1], ['cn-shop-red', 1], ['cn-shop-dumpling', 2], ['cn-shop-market', 2]],
      roofs: [[WA, 5], [FLAT, 3]],
      shapes: [['gable', 6], ['flat', 4]],
      pitch: 27, storey: 3.1, bay: 2.6, floors: [1, 3], shopOdds: 0.25,
      extras: { ac: 0.6, clutter: 0.55, solar: 0.35, boards: 0.15 },
    },
    villa: {
      walls: [[PAINT, 4], [WHITE, 3], [TILE, 3]],
      windows: [['cn-slide-green', 3], ['cn-highrise', 2], ['slide-alu', 2], ['cn-courtyard-long', 0.8], ['cn-villa-arch', 3]],
      doors: [['cn-door-red', 2], ['door-wood', 1], ['cn-door-villa', 2.5]],
      shops: [['cn-shop-blue', 1]],
      roofs: [[WA, 5], [{ surface: 'tiles-clay', tints: [0x924e3d, 0x5b5f65] }, 3]],
      shapes: [['hip', 5], ['gable', 4], ['flat', 1]],
      pitch: 26, storey: 3.1, bay: 2.9, floors: [2, 3],
      extras: { balcony: 0.55, ac: 0.6, solar: 0.4, fence: 0.8, porch: 0.3 },
    },
    flats: {
      walls: [[TILE, 5], [PAINT, 5], [WHITE, 1], [{ surface: 'cn-mosaic' }, 3]],
      windows: [['cn-slide-green', 3], ['cn-cage', 3], ['cn-balcony', 3], ['cn-ac', 2], ['cn-highrise', 2], ['cn-stair', 0.25], ['cn-tower-new', 4], ['cn-laundry', 2.5], ['cn-awning-bar', 2]],
      doors: [['cn-door-unit', 1], ['cn-door-lobby', 2.5]],
      shops: [['cn-shop-blue', 2], ['cn-shop-red', 2], ['cn-shop-modern', 1], ['cn-shop-market', 3], ['cn-shop-bubble', 1]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 9], ['hip', 0.6]],
      pitch: 24, storey: 2.9, bay: 2.8, floors: [6, 18], shopOdds: 0.35,
      extras: { ac: 0.8, balcony: 0.45, clutter: 0.5, solar: 0.25, bands: 0.3, tank: 0.1, boards: 0.1 },
    },
    biz: {
      walls: [[{ surface: 'metal-painted', tints: [0xa9b2b8, 0x59636b, 0xc9b08a] }, 3], [{ surface: 'limestone', tints: [0xc9bda6, 0xaba294] }, 1.5], [{ surface: 'concrete' }, 1]],
      windows: [['curtain-silver', 5], ['curtain-black', 2], ['cn-bay', 1], ['cn-office-90', 2]],
      doors: [['door-glass', 1], ['cn-door-lobby', 1.5]],
      shops: [['cn-shop-modern', 1], ['cn-shop-red', 1], ['cn-shop-bubble', 2.5]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.7, bay: 2.4, floors: [10, 28], shopOdds: 0.4,
      extras: { boards: 0.5, bands: 0.25 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xd3d6d5, 0x6d8ea8, 0xa4acb0] }, 5], [{ surface: 'concrete' }, 2], [RED, 1.5]],
      windows: [['slide-alu', 2], ['tilt-grey', 1], ['cn-stair', 1], ['cn-office-90', 1.5], ['cn-factory', 3]],
      doors: [['door-glass', 1]],
      shops: [['cn-shop-blue', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0x4f7fa6, 0x9aa3a7] }, 5], [FLAT, 2]],
      shapes: [['gable', 6], ['flat', 4], ['sawtooth', 0.8]],
      pitch: 12, storey: 4.4, bay: 3.8, floors: [1, 3],
      extras: { boards: 0.3 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 6], ['lamp-magnolia', 2], ['lamp-arm', 2], ['lamp-globe', 0.6]], bench: [['bench-slat', 3], ['bench-stone', 1]], bin: [['bin-dual', 5], ['bin-wheelie', 0.6]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['bollard-stone', 3], ['planter', 3], ['bollard-steel', 2], ['lanterns-red', 2], ['rack-bike', 1.5], ['board-notice', 1.2], ['charger-ebike', 1], ['cabinet', 1.6], ['sign-traffic', 2], ['street-food', 1.4], ['table-stools', 1], ['chair-plastic', 0.8], ['fruit-stall', 1.2], ['crates', 0.8], ['news-kiosk', 0.3]],
    sidewalk: [[{ surface: 'cn-paver', tints: [0x9b958c, 0x9f7466] }, 5], [{ surface: 'pavers', tints: [0xaaa498] }, 3], [{ surface: 'cn-granite' }, 1.5]], lane: [[{ surface: 'asphalt' }, 8], [{ surface: 'asphalt-old' }, 1]], centreLine: 0xe2ab22,
    vehicles: [['scooter', 6], ['sedan', 4.5], ['suv', 4.5], ['city-ev', 2.5], ['hatch', 1.5], ['van', 1.2], ['truck-box', 0.5], ['taxi-cn', 0.6]],
    paints: [[0xf2f3f3, 6], [0x1a1b1e, 3.5], [0x63676b, 2], [0xb0b3b5, 1.2], [0x23477e, 0.9], [0x8e1a1d, 0.8], [0x7fa39a, 0.5]],
    bikes: 14, bikeKinds: [['bike-share', 8], ['bike-road', 1], ['bike-cargo', 0.6]],
    boats: [['boat-row', 4], ['boat-canal', 0.8], ['boat-sampan', 3]],
    trees: [['plane', 4], ['ginkgo', 3], ['poplar', 2], ['banyan', 1.2], ['maple', 0.8], ['pine', 0.8], ['bamboo', 0.6]],
  },
}
