import type { Country, WallChoice } from './types'

const TILE: WallChoice = { surface: 'jp-tile', tints: [0xd9d2c4, 0xb9a58c, 0x9a7a62, 0xe6e2d9, 0xa9a59d, 0x7b5c4a, 0xc8b49a] }
const SIDING: WallChoice = { surface: 'jp-siding', tints: [0xdcd6c9, 0xc5bbaa, 0xefece5, 0x8e867c, 0x6d6a68, 0xb59f85] }
const MORTAR: WallChoice = { surface: 'stucco', tints: [0xe9e4d8, 0xd9ccb4, 0xf1eee7, 0xcabfae] }
const CEDAR: WallChoice = { surface: 'wood', tints: [0x4a3a2f, 0x5b4636, 0x3a302a] }
const CONCRETE: WallChoice = { surface: 'concrete', tints: [0xb7b5b0, 0xa19f9b] }
const KAWARA: WallChoice = { surface: 'jp-kawara', tints: [0x5c5f62, 0x4b4e51, 0x6b6d6f] }
const PLATE: WallChoice = { surface: 'slate', tints: [0x4b4a4a, 0x57504c, 0x414447] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x9b9a96, 0x8c938b] }

export const jp: Country = {
  code: 'jp', name: 'Japan',
  note: 'Small closely set houses in pale siding with grey tiled roofs, tiled apartment blocks with deep balconies, sliding doors and cloth shop curtains, overhead wires, vending machines and tiny square cars.',
  hoods: {
    old: {
      walls: [[TILE, 5], [CEDAR, 2.2], [MORTAR, 3], [CONCRETE, 1.2], [{ surface: 'jp-yakisugi' }, 2]],
      windows: [['jp-slide', 4], ['jp-lattice', 2], ['jp-corridor', 1.5], ['jp-mushiko', 0.8], ['jp-hakidashi', 1.5], ['jp-frosted-pair', 2], ['jp-shoji', 2.5], ['jp-sudare', 0.45], ['jp-zakkyo', 1.5], ['jp-round', 0.5]],
      doors: [['jp-door-koshi', 3], ['jp-door-auto', 2], ['jp-door-alu', 1.5]],
      shops: [['jp-shop-street', 3], ['jp-shop-noodle', 3], ['jp-shop-machiya', 2], ['jp-shop-konbini', 1.5], ['shop-alu', 2], ['jp-shop-ramen', 3], ['jp-shop-kissaten', 2], ['jp-shop-drug', 1]],
      roofs: [[KAWARA, 3], [FLAT, 4]],
      shapes: [['flat', 5.5], ['gable', 4], ['hip', 0.8]],
      pitch: 26, storey: 3, bay: 2.3, floors: [2, 5], shopOdds: 0.75,
      extras: { boards: 0.85, ac: 0.6, awning: 0.35, balcony: 0.2, clutter: 0.35, tank: 0.15 },
    },
    row: {
      walls: [[SIDING, 6], [MORTAR, 3], [CEDAR, 0.6]],
      windows: [['jp-slide', 4], ['jp-shutterbox', 2.5], ['jp-hakidashi', 2.5], ['jp-slit', 1.2], ['jp-awning', 0.7], ['jp-frosted-pair', 3], ['jp-corner-tall', 1.5], ['jp-sudare', 0.45]],
      doors: [['jp-door-modern', 5], ['jp-door-koshi', 0.8], ['jp-door-wood', 1.5], ['jp-door-alu', 2]],
      shops: [['jp-shop-street', 1], ['jp-shop-ramen', 1.5], ['jp-shop-kissaten', 1.5]],
      roofs: [[KAWARA, 3], [PLATE, 5]],
      shapes: [['gable', 5], ['hip', 3], ['shed', 1], ['flat', 0.8]],
      pitch: 24, storey: 2.85, bay: 2.4, floors: [2, 3], shopOdds: 0.06,
      extras: { balcony: 0.6, ac: 0.7, clutter: 0.4, fence: 0.6, garage: 0.25, solar: 0.12 },
    },
    villa: {
      walls: [[SIDING, 5], [MORTAR, 3.5], [CEDAR, 0.8], [{ surface: 'jp-yakisugi' }, 1]],
      windows: [['jp-hakidashi', 3.5], ['jp-slide', 3], ['jp-shutterbox', 3], ['jp-slit', 1], ['jp-corner-tall', 2], ['jp-shoji', 1.5]],
      doors: [['jp-door-modern', 4], ['jp-door-koshi', 1.5], ['jp-door-wood', 2]],
      shops: [['jp-shop-street', 1]],
      roofs: [[KAWARA, 6], [PLATE, 3]],
      shapes: [['hip', 5], ['gable', 5], ['halfhip', 1]],
      pitch: 27, storey: 2.85, bay: 2.7, floors: [2, 2],
      extras: { balcony: 0.55, ac: 0.6, fence: 0.9, garage: 0.35, solar: 0.2, porch: 0.35, clutter: 0.2 },
    },
    flats: {
      walls: [[TILE, 7], [CONCRETE, 1.5], [{ surface: 'stucco', tints: [0xe7e2d6, 0xd6cbb6] }, 2]],
      windows: [['jp-veranda', 6], ['jp-hakidashi', 1.5], ['jp-corridor', 1.5], ['jp-frosted-pair', 1], ['jp-mansion-new', 4]],
      doors: [['jp-door-auto', 1], ['jp-door-stairs', 1.5]],
      shops: [['jp-shop-konbini', 1], ['jp-shop-drug', 2]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 15, storey: 2.9, bay: 2.8, floors: [4, 10], shopOdds: 0.12,
      extras: { balcony: 0.55, ac: 0.55, clutter: 0.55, bands: 0.3, tank: 0.3 },
    },
    biz: {
      walls: [[TILE, 2.5], [CONCRETE, 1.5], [{ surface: 'metal-painted', tints: [0xb5babd, 0x54595e, 0xd9dadb] }, 2.5]],
      windows: [['curtain-silver', 4], ['curtain-black', 2.5], ['tilt-grey', 1.5], ['jp-zakkyo', 2], ['jp-office-band', 2.5]],
      doors: [['jp-door-auto', 1], ['jp-door-stairs', 1.5]],
      shops: [['jp-shop-konbini', 1], ['shop-alu', 1], ['jp-shop-drug', 2.5]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [7, 12], shopOdds: 0.35,
      extras: { boards: 0.6, bands: 0.25, tank: 0.2 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xd4d4ce, 0x9ba9b1, 0xb9b39e, 0x8795a0] }, 7], [CONCRETE, 1.5]],
      windows: [['jp-slide', 3], ['tilt-grey', 1], ['jp-office-band', 1], ['jp-factory', 3]],
      doors: [['jp-door-auto', 1]],
      shops: [['shop-alu', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0x8c999f, 0x6f8393] }, 4], [FLAT, 2]],
      shapes: [['gable', 5], ['flat', 4], ['sawtooth', 1]],
      pitch: 12, storey: 4, bay: 3.6, floors: [1, 2],
      extras: { boards: 0.35 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 4], ['lamp-arm', 3]], bench: [['bench-slat', 1]], bin: [['bin-post', 0.6], ['bin-round', 0.4]], signal: 'signal-jp', stop: 'stop-pole',
    local: [['pole-wires', 8], ['vending-jp', 4], ['planter', 3], ['sign-traffic', 2.5], ['flags-nobori', 2], ['mirror-traffic', 1.5], ['bollard-steel', 1.5], ['cones-bar', 1.2], ['cabinet', 1.2], ['postbox-jp', 0.8], ['crates', 0.8], ['shrine-small', 0.4]],
    sidewalk: [[{ surface: 'pavers', tints: [0xa39c91, 0xb0a48f] }, 5], [{ surface: 'asphalt-old', tints: [0x7f7e7b] }, 2], [{ surface: 'jp-interlock' }, 2]], lane: [[{ surface: 'asphalt' }, 7], [{ surface: 'asphalt-old', tints: [0x858481] }, 3]], centreLine: 0xf4f4f0,
    vehicles: [['kei', 5], ['hatch', 3.5], ['van', 3], ['suv', 1.8], ['sedan', 1], ['taxi-jp', 1], ['truck-box', 0.9], ['scooter', 1], ['keitruck', 1]],
    paints: [[0xf3f3f1, 5], [0x1b1b1e, 3], [0xb5b8ba, 2.5], [0x5d6165, 1], [0x2f4d78, 0.8], [0xc4b594, 0.6], [0x9a2024, 0.5]],
    bikes: 6, bikeKinds: [['bike-dutch', 7], ['bike-road', 1], ['bike-share', 1]],
    boats: [['boat-row', 2], ['boat-dinghy', 2], ['boat-yakata', 1]],
    trees: [['ginkgo', 4], ['cherry', 4], ['maple', 1.5], ['plane', 1], ['pine', 1], ['zelkova', 3], ['pine-japanese', 0.8]],
  },
}
