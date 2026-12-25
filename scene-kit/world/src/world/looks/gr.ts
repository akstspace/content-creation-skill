import type { Country, WallChoice } from './types'

const WHITE: WallChoice = { surface: 'stucco', tints: [0xeeebe2, 0xe3dccb, 0xf4f2ec, 0xd9d2c3, 0xe6d6b8] }
const NEO: WallChoice = { surface: 'plaster-worn', tints: [0xd3a971, 0xdec495, 0xc07b63, 0xd4b69f, 0xe4d9c1, 0xb5a590] }
const LIME: WallChoice = { surface: 'stucco', tints: [0xf6f5f1, 0xf1efe8] }
const STONE: WallChoice = { surface: 'limestone', tints: [0xc4b594, 0xb3a486] }
const TILE: WallChoice = { surface: 'gr-keramidi' }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0xb8b1a3, 0xa79f92, 0xc6c0b4] }

export const gr: Country = {
  code: 'gr', name: 'Greece',
  note: 'White and cream concrete apartment houses with a balcony round every floor, canvas awnings, solar water heaters on flat roofs, older ochre houses with marble balconies, orange trees and kiosks along the pavement.',
  hoods: {
    old: {
      walls: [[NEO, 5], [WHITE, 4], [STONE, 0.8], [LIME, 1]],
      windows: [['gr-neo', 4], ['gr-balcony-neo', 4], ['gr-tenta', 2], ['gr-wood-brown', 2], ['shutter-green', 1], ['gr-island', 0.3], ['gr-plaka-win', 2.5], ['gr-interwar', 2]],
      doors: [['gr-door-neo', 4], ['gr-door-poly', 2], ['gr-door-plaka', 2.5]],
      shops: [['gr-shop-cafe', 3], ['gr-shop-bakery', 3], ['gr-shop-blue', 1.8], ['gr-shop-shutter', 1.8], ['gr-shop-taverna', 3], ['gr-shop-periptero', 2], ['gr-shop-kosmima', 1.5]],
      roofs: [[TILE, 3], [FLAT, 4]],
      shapes: [['flat', 6], ['hip', 3], ['gable', 1]],
      pitch: 20, storey: 3.3, bay: 2.4, floors: [2, 5], shopOdds: 0.65,
      extras: { balcony: 0.8, cornice: 0.6, awning: 0.5, bands: 0.25, solar: 0.35, ac: 0.45, clutter: 0.4, boards: 0.45, arcade: 0.12 },
    },
    row: {
      walls: [[WHITE, 5], [LIME, 3], [NEO, 2], [{ surface: 'gr-petra' }, 1]],
      windows: [['gr-wood-brown', 2.5], ['gr-rolla', 2.5], ['shutter-blue', 2], ['gr-island', 1.5], ['gr-fero', 0.5], ['gr-stone', 1.2], ['gr-cyclades-door', 1], ['gr-exoxiko', 1.5]],
      doors: [['gr-door-blue', 2.5], ['door-wood', 2.5], ['gr-door-plaka', 1], ['gr-door-iron', 2]],
      shops: [['gr-shop-blue', 1], ['gr-shop-shutter', 1], ['gr-shop-taverna', 2], ['gr-shop-periptero', 1.5]],
      roofs: [[TILE, 4], [FLAT, 5]],
      shapes: [['flat', 6], ['hip', 2.5], ['gable', 1.5]],
      pitch: 20, storey: 3, bay: 2.6, floors: [1, 2], shopOdds: 0.08,
      extras: { balcony: 0.55, solar: 0.7, ac: 0.4, clutter: 0.4, fence: 0.5, awning: 0.25 },
    },
    villa: {
      walls: [[WHITE, 6], [LIME, 2], [STONE, 1.2], [NEO, 1], [{ surface: 'gr-petra' }, 1.2]],
      windows: [['gr-wood-brown', 3], ['gr-rolla', 3], ['shutter-pale', 1.5], ['gr-balcony-door', 1.5], ['gr-stone', 1.2], ['gr-new', 1.5], ['gr-exoxiko', 2.5]],
      doors: [['door-wood', 3], ['gr-door-blue', 1], ['gr-door-iron', 2]],
      shops: [['gr-shop-cafe', 1]],
      roofs: [[TILE, 5], [FLAT, 4]],
      shapes: [['hip', 5], ['flat', 4], ['gable', 1.5]],
      pitch: 21, storey: 3, bay: 3, floors: [1, 2],
      extras: { balcony: 0.7, solar: 0.75, porch: 0.4, fence: 0.85, chimney: 0.35, ac: 0.35, awning: 0.2 },
    },
    flats: {
      walls: [[WHITE, 9], [{ surface: 'concrete', tints: [0xcac5b9] }, 0.6]],
      windows: [['gr-balcony-door', 5], ['gr-tenta', 4], ['gr-rolla', 3], ['gr-interwar', 1.5], ['gr-new', 3], ['gr-tenta-blue', 3.5]],
      doors: [['gr-door-poly', 1], ['gr-door-new', 2.5]],
      shops: [['gr-shop-bakery', 2], ['gr-shop-shutter', 1.5], ['gr-shop-cafe', 1], ['gr-shop-periptero', 2.5]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 15, storey: 3, bay: 3, floors: [4, 6], shopOdds: 0.45,
      extras: { balcony: 0.97, awning: 0.6, solar: 0.7, ac: 0.6, clutter: 0.55, green: 0.3, arcade: 0.1, boards: 0.15 },
    },
    biz: {
      walls: [[{ surface: 'concrete', tints: [0xcdc8bc, 0xaaa59a] }, 2.5], [{ surface: 'metal-painted', tints: [0xaab0b2, 0x575c60] }, 2], [STONE, 1]],
      windows: [['curtain-silver', 4], ['gr-office', 3], ['tilt-grey', 1], ['gr-grafeio', 2.5]],
      doors: [['gr-door-poly', 1], ['gr-door-new', 1]],
      shops: [['shop-steel', 1], ['gr-shop-kosmima', 2]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.5, bay: 2.4, floors: [5, 8], shopOdds: 0.4,
      extras: { bands: 0.35, boards: 0.35, ac: 0.3, arcade: 0.15 },
    },
    works: {
      walls: [[{ surface: 'concrete', tints: [0xcfc9bd, 0xb6b0a5] }, 4], [WHITE, 2], [{ surface: 'metal-painted', tints: [0xc6cac9, 0x8b9ba6] }, 3]],
      windows: [['gr-office', 2], ['gr-fero', 1.5], ['tilt-grey', 1], ['gr-apothiki', 2.5]],
      doors: [['gr-door-poly', 1]],
      shops: [['gr-shop-shutter', 1]],
      roofs: [[FLAT, 4], [{ surface: 'metal-painted', tints: [0xa9adad] }, 2]],
      shapes: [['flat', 7], ['gable', 3]],
      pitch: 12, storey: 4.2, bay: 3.8, floors: [1, 2],
      extras: { boards: 0.35, solar: 0.15 },
    },
  },
  street: {
    lamp: [['lamp-arm', 5], ['lamp-classic', 2], ['lamp-globe', 1]], bench: [['bench-slat', 4], ['bench-stone', 2]], bin: [['bin-wheelie', 4], ['bin-round', 2]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['cafe-set', 5], ['kiosk-periptero', 2.5], ['cafe-parasol', 2], ['pots-olive', 3], ['bollard-steel', 2.5], ['sign-traffic', 2], ['pole-wires', 1.5], ['planter', 1.5], ['cabinet', 1.2], ['fruit-stall', 0.8], ['shrine-gr', 0.7]],
    sidewalk: [[{ surface: 'gr-plaka', tints: [0xb5ad9f, 0xa39c90] }, 6], [{ surface: 'pavers', tints: [0xbdb4a4] }, 2], [{ surface: 'gr-marmaro' }, 1]], lane: [[{ surface: 'asphalt' }, 6], [{ surface: 'asphalt-old' }, 3]], centreLine: 0xf2f1ec,
    vehicles: [['hatch', 6], ['scooter', 4.5], ['suv', 2.5], ['sedan', 1.5], ['motorbike', 2], ['van', 1], ['pickup', 0.5], ['taxi-gr', 0.7]],
    paints: [[0xf1f1ef, 4.5], [0xaeb1b3, 3], [0x5f6366, 2], [0x1d1e21, 2.2], [0x9d1d1f, 1.1], [0x2b4f85, 1.2]],
    bikes: 0.8, bikeKinds: [['bike-road', 1]],
    boats: [['boat-row', 4], ['boat-dinghy', 3], ['boat-sloop', 1], ['boat-caique', 4], ['boat-yacht', 1]],
    trees: [['orange', 6], ['olive', 2], ['plane', 1.5], ['pine', 1.5], ['cypress', 1], ['jacaranda', 0.8], ['palm', 0.7], ['oleander', 1.5], ['bougainvillea', 0.8]],
  },
}
