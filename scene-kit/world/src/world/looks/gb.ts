import type { Country, WallChoice } from './types'

const STOCK: WallChoice = { surface: 'gb-stock', tints: [0x95866f, 0x867863, 0xa39783, 0x796d5d] }
const RED: WallChoice = { surface: 'brick-red', tints: [0x7f4c3e, 0x8b5746, 0x70453a, 0x966552] }
const STUCCO: WallChoice = { surface: 'stucco', tints: [0xf1ece0, 0xe8dfca, 0xf4f1ea, 0xdfd6c4] }
const SLATE: WallChoice = { surface: 'slate', tints: [0x505357, 0x5c6063, 0x484a4e] }
const TILE: WallChoice = { surface: 'tiles-clay', tints: [0x774737, 0x654137, 0x855340, 0x584b44] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x77756f, 0x6a6863] }

export const gb: Country = {
  code: 'gb', name: 'United Kingdom',
  note: 'Terraces of yellow-brown or red brick with white sash windows, bays and rows of chimney pots, glossy panelled front doors, painted pubs, red post boxes and traffic on the left.',
  hoods: {
    old: {
      walls: [[STOCK, 5], [RED, 3], [STUCCO, 2.5], [{ surface: 'limestone', tints: [0xd9d0bd, 0xcbbfa6] }, 1], [{ surface: 'gb-redbrick', tints: [0x8f4a37, 0x9c5540, 0x7e4335] }, 2]],
      windows: [['gb-georgian', 4], ['sash-6', 2], ['gb-victorian', 3], ['gb-stucco', 2.5], ['gb-twelve', 2.5], ['gb-arch', 2], ['gb-mansion', 1.5]],
      doors: [['gb-door-georgian', 4], ['door-black', 2], ['door-blue', 1], ['gb-door-red', 2]],
      shops: [['gb-shop-pub', 1.5], ['gb-shop-victorian', 4], ['gb-shop-tiled', 1.5], ['gb-shop-chain', 2.5], ['gb-shop-pub', 2.5], ['gb-shop-tea', 2]],
      roofs: [[SLATE, 1]],
      shapes: [['gable', 5], ['mansard', 2], ['hip', 1], ['flat', 1]],
      gables: [['parapet', 3], ['plain', 2]],
      pitch: 32, storey: 3.1, bay: 2.2, floors: [3, 4], shopOdds: 0.55,
      extras: { chimney: 0.95, dormer: 0.2, cornice: 0.6, bands: 0.4, quoins: 0.15, balcony: 0.15, awning: 0.3, stoop: 0.3, boards: 0.6 },
    },
    row: {
      walls: [[STOCK, 4], [RED, 4], [STUCCO, 1.6], [{ surface: 'gb-redbrick', tints: [0x8f4a37, 0x9c5540, 0x7e4335] }, 3], [{ surface: 'gb-pebbledash', tints: [0xc3b8a2, 0xd6cfc0, 0xb3a68f] }, 1.2]],
      windows: [['gb-triple', 4], ['gb-victorian', 4], ['gb-upvc', 2], ['gb-leaded', 1], ['gb-arch', 2], ['gb-edwardian', 3]],
      doors: [['gb-door-victorian', 4], ['door-red', 1], ['door-blue', 1], ['door-black', 1], ['gb-door-upvc', 1.5], ['gb-door-red', 1], ['gb-door-terrace', 3]],
      shops: [['gb-shop-victorian', 2], ['gb-shop-chain', 1], ['gb-shop-pub', 1.5], ['gb-shop-corner', 2]],
      roofs: [[SLATE, 5], [TILE, 2]],
      shapes: [['gable', 9], ['hip', 1]],
      pitch: 36, storey: 2.85, bay: 2.6, floors: [2, 3], shopOdds: 0.04,
      extras: { chimney: 0.95, bay: 0.65, bands: 0.3, porch: 0.25, stoop: 0.15, fence: 0.7, solar: 0.08, dormer: 0.12 },
    },
    villa: {
      walls: [[RED, 5], [{ surface: 'stucco', tints: [0xe9e3d5, 0xf0ece2, 0xd9d0be] }, 3], [{ surface: 'brick-buff', tints: [0xbd9f74, 0xab8d66] }, 1.5], [{ surface: 'gb-redbrick', tints: [0x8f4a37, 0x9c5540, 0x7e4335] }, 2], [{ surface: 'gb-pebbledash', tints: [0xc3b8a2, 0xd6cfc0, 0xb3a68f] }, 1.6]],
      windows: [['gb-leaded', 4], ['gb-upvc', 5], ['gb-triple', 1.5], ['gb-tudor', 0.7], ['gb-edwardian', 2], ['gb-bungalow', 2.5]],
      doors: [['gb-door-upvc', 3], ['gb-door-victorian', 1.5], ['gb-door-terrace', 1.5]],
      shops: [['gb-shop-chain', 1], ['gb-shop-corner', 1]],
      roofs: [[TILE, 6], [SLATE, 1.5]],
      shapes: [['hip', 5], ['gable', 5], ['halfhip', 0.5]],
      gables: [['plain', 4], ['timber', 1]],
      pitch: 40, storey: 2.65, bay: 2.9, floors: [2, 2],
      extras: { chimney: 0.85, bay: 0.65, porch: 0.4, garage: 0.5, fence: 0.75, timber: 0.12, solar: 0.12 },
    },
    flats: {
      walls: [[STOCK, 3], [RED, 3], [{ surface: 'concrete', tints: [0xaaa69d, 0x96928a] }, 1.5], [{ surface: 'stucco', tints: [0xe6e1d6, 0xcfd1cf] }, 1]],
      windows: [['gb-council', 3], ['gb-new-build', 3], ['gb-upvc', 2.5], ['gb-mansion', 1.5], ['gb-balcony', 3], ['gb-warehouse', 0.8], ['gb-sixties', 2]],
      doors: [['door-glass', 1], ['gb-door-lobby', 2]],
      shops: [['gb-shop-chain', 1], ['gb-shop-corner', 2]],
      roofs: [[FLAT, 4], [TILE, 1]],
      shapes: [['flat', 7], ['hip', 2], ['gable', 1]],
      pitch: 32, storey: 2.75, bay: 2.8, floors: [4, 6], shopOdds: 0.1,
      extras: { balcony: 0.6, bands: 0.35, clutter: 0.25, green: 0.08 },
    },
    biz: {
      walls: [[{ surface: 'limestone', tints: [0xdcd4c4, 0xcdc3b0] }, 2], [{ surface: 'metal-painted', tints: [0x9da3a7, 0x4a4f54] }, 2], [STOCK, 1], [{ surface: 'concrete' }, 1]],
      windows: [['curtain-silver', 4], ['curtain-black', 3], ['tilt-grey', 1.5], ['gb-chambers', 2]],
      doors: [['door-glass', 1], ['gb-door-lobby', 1]],
      shops: [['gb-shop-chain', 1]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [5, 10], shopOdds: 0.2,
      extras: { bands: 0.3, cornice: 0.2, green: 0.1 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xb4babd, 0x8c969b, 0x46596b, 0xc8c6bc] }, 5], [RED, 2.5], [STOCK, 1]],
      windows: [['gb-council', 2], ['tilt-grey', 2], ['gb-warehouse', 3]],
      doors: [['door-glass', 1]],
      shops: [['gb-shop-chain', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0x8f979b, 0xa4a9ab] }, 3], [FLAT, 2], [SLATE, 1]],
      shapes: [['gable', 5], ['flat', 4], ['sawtooth', 1]],
      pitch: 12, storey: 4.2, bay: 4.2, floors: [1, 2],
      extras: { boards: 0.35 },
    },
  },
  street: {
    lamp: [['lamp-classic', 3], ['lamp-arm', 5], ['lamp-cobra', 1]], bench: [['bench-iron', 3], ['bench-slat', 3]], bin: [['bin-litter', 3], ['bin-wheelie', 3], ['bin-round', 1]], signal: 'signal-gb', stop: 'stop-shelter',
    local: [['bollard-cannon', 5], ['cabinet', 2.5], ['sign-traffic', 2.5], ['postbox-gb', 2], ['bollard-steel', 1.5], ['rack-bike', 2], ['cafe-set', 1.5], ['planter', 1.5], ['phonebox-gb', 1.2], ['bin-grit', 1], ['parking-meter', 0.6], ['cones-bar', 0.3]],
    sidewalk: [[{ surface: 'gb-flags', tints: [0x9a968c, 0x8d8a82] }, 6], [{ surface: 'asphalt-old', tints: [0x73716e] }, 2]], lane: [[{ surface: 'asphalt' }, 8], [{ surface: 'asphalt-old', tints: [0x7c7a77] }, 2]], centreLine: 0xf4f4f0,
    vehicles: [['hatch', 6], ['suv', 3.5], ['estate', 1.2], ['sedan', 1.5], ['van', 1.6], ['taxi-gb', 0.7], ['city-ev', 0.4], ['motorbike', 0.4]],
    paints: [[0x5d6165, 3.5], [0x17181b, 3], [0xeceded, 2.4], [0x26466f, 2.2], [0xa6aaad, 1.6], [0x9a1b1e, 1.3], [0x2c4a38, 0.3]],
    bikes: 2, bikeKinds: [['bike-road', 5], ['bike-share', 2], ['bike-dutch', 1], ['bike-cargo', 0.4]],
    boats: [['boat-canal', 4], ['boat-house', 3], ['boat-dinghy', 1], ['boat-row', 1], ['boat-narrow', 5]],
    trees: [['plane', 6], ['linden', 3], ['cherry', 1.8], ['maple', 1.5], ['birch', 1], ['horse-chestnut', 1.2], ['oak', 1.2], ['beech', 0.8]],
  },
}
