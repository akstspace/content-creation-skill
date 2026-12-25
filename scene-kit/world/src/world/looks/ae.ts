import type { Country, WallChoice } from './types'

const SAND: WallChoice = { surface: 'stucco', tints: [0xe3d5b9, 0xd8c5a5, 0xece3d1, 0xcdb998, 0xefe9dd] }
const CORAL: WallChoice = { surface: 'ae-coral', tints: [0xd5c4a8, 0xc9b696, 0xddcfb5] }
const STONE: WallChoice = { surface: 'ae-stone', tints: [0xd8c8aa, 0xe6dcc9, 0xc7b494, 0xd7d0c3] }
const PAINT: WallChoice = { surface: 'plaster-worn', tints: [0xeae2d0, 0xe3cfa8, 0xd9d6cc, 0xd8b99a] }
const GLASSY: WallChoice = { surface: 'metal-painted', tints: [0xa9b2b8, 0x5b666f, 0xc4b48f, 0xd3d6d7] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0xc9bda6, 0xb5aa96] }

export const ae: Country = {
  code: 'ae', name: 'United Arab Emirates',
  note: 'Sand-coloured flat-roofed villas behind compound walls, eight-storey blocks with shaded balconies above tailors and groceries, coral stone houses with carved teak doors by the creek, and glass towers. Date palms, wide clean roads, white four-wheel drives.',
  hoods: {
    old: {
      walls: [[PAINT, 5], [SAND, 3], [CORAL, 2.5], [STONE, 1], [{ surface: 'ae-render', tints: [0xd8c4a0, 0xe6d9bf, 0xc7ae88, 0xf0e8d8] }, 1.5]],
      windows: [['ae-slide', 4], ['ae-fahidi', 1.6], ['ae-arch', 2], ['slide-alu', 1.5], ['ae-mashrabiya', 0.8], ['ae-barjeel', 2], ['ae-sharjah', 2.5], ['ae-ac-old', 2]],
      doors: [['ae-door-old', 3], ['ae-door-lobby', 2], ['ae-door-old2', 2]],
      shops: [['ae-shop-grocer', 3], ['ae-shop-tailor', 4], ['ae-shop-souk', 2], ['ae-shop-karak', 3], ['ae-shop-textile', 2.5]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 12, storey: 3.2, bay: 2.5, floors: [2, 5], shopOdds: 0.8,
      extras: { ac: 0.6, boards: 0.8, balcony: 0.35, tank: 0.45, clutter: 0.4, bands: 0.3, arcade: 0.15 },
    },
    row: {
      walls: [[SAND, 7], [STONE, 2], [PAINT, 1], [{ surface: 'ae-render', tints: [0xd8c4a0, 0xe6d9bf, 0xc7ae88, 0xf0e8d8] }, 3]],
      windows: [['ae-villa', 4], ['ae-arch', 2], ['ae-slit', 0.8], ['ae-slide', 1.5], ['ae-townhouse', 3], ['ae-lattice', 1]],
      doors: [['ae-door-villa', 1], ['ae-door-majlis', 1], ['ae-door-town', 2.5]],
      shops: [['ae-shop-grocer', 1], ['ae-shop-karak', 1.5]],
      roofs: [[FLAT, 8], [{ surface: 'tiles-clay', tints: [0xa66b53] }, 1.2]],
      shapes: [['flat', 8], ['hip', 1.2]],
      pitch: 20, storey: 3.3, bay: 2.8, floors: [2, 2], shopOdds: 0.03,
      extras: { balcony: 0.4, fence: 0.95, garage: 0.6, tank: 0.35, porch: 0.35, ac: 0.15, bands: 0.2 },
    },
    villa: {
      walls: [[SAND, 7], [STONE, 3], [{ surface: 'ae-render', tints: [0xd8c4a0, 0xe6d9bf, 0xc7ae88, 0xf0e8d8] }, 3]],
      windows: [['ae-villa', 4], ['ae-arch', 2.5], ['ae-mashrabiya', 1], ['ae-slit', 1], ['ae-townhouse', 2], ['ae-lattice', 1.5]],
      doors: [['ae-door-villa', 1], ['ae-door-majlis', 2.5]],
      shops: [['ae-shop-grocer', 1]],
      roofs: [[FLAT, 8], [{ surface: 'tiles-clay', tints: [0xa66b53, 0x9d624d] }, 1.5]],
      shapes: [['flat', 8], ['hip', 1.5], ['dome', 0.2]],
      pitch: 20, storey: 3.4, bay: 3, floors: [2, 2],
      extras: { fence: 1, balcony: 0.45, garage: 0.65, porch: 0.55, tank: 0.35, solar: 0.12, cornice: 0.35, bands: 0.25 },
    },
    flats: {
      walls: [[PAINT, 4], [SAND, 5], [STONE, 2.5], [{ surface: 'ae-render', tints: [0xd8c4a0, 0xe6d9bf, 0xc7ae88, 0xf0e8d8] }, 2]],
      windows: [['ae-balcony', 4], ['ae-slide', 3], ['ae-balcony-arch', 2], ['slide-alu', 1], ['ae-marina', 3], ['ae-sharjah', 1.5], ['ae-lattice', 1]],
      doors: [['ae-door-lobby', 1], ['ae-door-old2', 2]],
      shops: [['ae-shop-grocer', 2], ['ae-shop-tailor', 1.5], ['ae-shop-modern', 2], ['ae-shop-lux', 2]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 12, storey: 3.15, bay: 3, floors: [5, 10], shopOdds: 0.55,
      extras: { balcony: 0.75, ac: 0.35, bands: 0.4, clutter: 0.25, boards: 0.2, tank: 0.2 },
    },
    biz: {
      walls: [[GLASSY, 5], [STONE, 2.5], [{ surface: 'concrete', tints: [0xcfc9bc] }, 0.8]],
      windows: [['ae-tower', 3], ['curtain-silver', 4], ['curtain-bronze', 2], ['curtain-black', 1.5], ['ae-gold', 2.5], ['ae-fin-tower', 2.5]],
      doors: [['ae-door-lobby', 1]],
      shops: [['ae-shop-modern', 1], ['ae-shop-lux', 3]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.7, bay: 3, floors: [12, 38], shopOdds: 0.35,
      extras: { bands: 0.25, boards: 0.15 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xd9d5c9, 0xb9bec0, 0xc9b48f] }, 5], [SAND, 2], [{ surface: 'concrete' }, 2]],
      windows: [['ae-slide', 2], ['slide-alu', 2], ['ae-ac-old', 1], ['ae-shed', 2.5]],
      doors: [['ae-door-lobby', 1]],
      shops: [['ae-shop-grocer', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0xc6c2b6, 0xaeb2b2] }, 4], [FLAT, 2]],
      shapes: [['gable', 5], ['flat', 5]],
      pitch: 12, storey: 4.4, bay: 3.8, floors: [1, 2], shopOdds: 0.15,
      extras: { boards: 0.45, ac: 0.3, tank: 0.25 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 7], ['lamp-arm', 2]], bench: [['bench-stone', 3], ['bench-slat', 2]], bin: [['bin-dual', 4], ['bin-wheelie', 1]], signal: 'signal-eu', stop: 'stop-cabin',
    local: [['planter', 4], ['sign-traffic', 3], ['bollard-steel', 3], ['uplight-palm', 1.5], ['parking-meter', 1.6], ['cabinet', 1.5], ['cafe-parasol', 1.5], ['cafe-set', 1.5], ['fountain-water', 0.9], ['bollard-stone', 1], ['crates', 0.4]],
    sidewalk: [[{ surface: 'ae-paver', tints: [0xb5a58a, 0xa8735c] }, 7], [{ surface: 'pavers', tints: [0xc6b99f] }, 2], [{ surface: 'ae-interlock-red' }, 1.5]], lane: [[{ surface: 'asphalt' }, 1]], centreLine: 0xe6b62e,
    vehicles: [['suv', 7], ['sedan', 5], ['pickup', 1.2], ['van', 1.2], ['hatch', 1.2], ['motorbike', 0.7], ['truck-box', 0.4], ['taxi-ae', 0.8], ['sprinter-ae', 0.3]],
    paints: [[0xf4f4f2, 7], [0x18191c, 2.8], [0xb1b4b5, 1.6], [0x5d6165, 1.4], [0xb9a47c, 1], [0x8c1a1d, 0.5], [0x25406e, 0.5]],
    bikes: 0.5, bikeKinds: [['bike-road', 1], ['bike-share', 1]],
    boats: [['boat-row', 3], ['boat-dinghy', 2], ['boat-dhow', 3], ['boat-abra', 3]],
    trees: [['palm', 7], ['acacia', 2], ['palm-royal', 0.8], ['palm-date', 6], ['bougainvillea', 0.8]],
  },
}
