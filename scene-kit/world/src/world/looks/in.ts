import type { Country, WallChoice } from './types'

const PLASTER: WallChoice = { surface: 'plaster-worn', tints: [0xe5d6b3, 0xe0ba8e, 0xd5a17e, 0xbaccb9, 0xb9cdd7, 0xe7dfce, 0xdfc266, 0xd6a4a2] }
const PAINT: WallChoice = { surface: 'stucco', tints: [0xeee6d3, 0xe7cfa2, 0xd9b48c, 0xc3cfc4, 0xe3b7a0, 0xb7a894, 0xf1ede4] }
const SANDSTONE: WallChoice = { surface: 'in-sandstone', tints: [0xa98d72, 0xb69b7a, 0xc4aa88] }
const BRICK: WallChoice = { surface: 'brick-red', tints: [0x8c5544, 0x98614d] }
const TERRACE: WallChoice = { surface: 'roof-flat', tints: [0xb3aa9a, 0x9d958a, 0xc2b8a6] }
const TILE: WallChoice = { surface: 'tiles-clay', tints: [0x95533c, 0x814938] }

export const india: Country = {
  code: 'in', name: 'India',
  note: 'Painted concrete houses with sunshades, window grilles, flat terraces and black water tanks, shops with rolling shutters and sign boards on every ground floor, auto rickshaws and scooters, sandstone in the old towns.',
  hoods: {
    old: {
      walls: [[PLASTER, 6], [SANDSTONE, 2], [BRICK, 0.7], [PAINT, 1.5], [{ surface: 'in-limewash', tints: [0x9fbcb5, 0xd9b26a, 0xc98f7b, 0xa9b6c9] }, 3]],
      windows: [['in-colonial', 3], ['in-pol', 2], ['in-jharokha', 1.3], ['shut-blue', 1.5], ['in-french', 2], ['grille-teak', 2.5], ['in-bombay-deco', 2], ['in-chettinad', 2], ['in-corner-grille', 1.5]],
      doors: [['in-door-haveli', 3], ['door-teak', 1.5], ['in-door-gate', 1], ['in-door-blue', 2], ['in-door-shutter', 1]],
      shops: [['in-shop-store', 5], ['in-shop-closed', 3], ['in-shop-granite', 1.5], ['in-shop-cloth', 2.5], ['in-shop-chai', 3], ['in-shop-sari', 2], ['in-shop-medical', 2]],
      roofs: [[TERRACE, 6], [TILE, 1.2]],
      shapes: [['flat', 8], ['gable', 1], ['hip', 0.6]],
      pitch: 26, storey: 3.15, bay: 2.2, floors: [2, 4], shopOdds: 0.75,
      extras: { balcony: 0.6, ac: 0.35, tank: 0.6, cornice: 0.3, awning: 0.35, boards: 0.85, clutter: 0.7, bands: 0.3 },
    },
    row: {
      walls: [[PAINT, 5], [PLASTER, 4], [BRICK, 0.6], [{ surface: 'in-limewash', tints: [0x9fbcb5, 0xd9b26a, 0xc98f7b, 0xa9b6c9] }, 1.5]],
      windows: [['in-box-grille', 4], ['in-wood-bars', 3], ['grille-teak', 2], ['in-balcony', 2.5], ['sunshade-wide', 1.5], ['in-kerala', 1], ['in-corner-grille', 3], ['in-duct', 0.6], ['in-planter-box', 2.5]],
      doors: [['in-door-gate', 4], ['door-teak', 2], ['in-door-blue', 1], ['in-door-carved', 2]],
      shops: [['in-shop-store', 3], ['in-shop-closed', 2], ['in-shop-chai', 2], ['in-shop-medical', 2]],
      roofs: [[TERRACE, 1]],
      shapes: [['flat', 1]],
      pitch: 20, storey: 3.05, bay: 2.7, floors: [2, 4], shopOdds: 0.2,
      extras: { balcony: 0.85, tank: 0.85, ac: 0.45, clutter: 0.6, fence: 0.8, solar: 0.15, bands: 0.25, green: 0.25, boards: 0.1 },
    },
    villa: {
      walls: [[PAINT, 7], [SANDSTONE, 0.8], [PLASTER, 1.5]],
      windows: [['in-wood-bars', 3], ['in-tinted', 3], ['in-balcony', 2.5], ['in-box-grille', 1.5], ['in-kerala', 1.5], ['in-uPVC', 2], ['in-balcony-glass', 1.5]],
      doors: [['door-teak', 3], ['in-door-gate', 2], ['in-door-carved', 2]],
      shops: [['in-shop-store', 1]],
      roofs: [[TERRACE, 6], [TILE, 1.2]],
      shapes: [['flat', 8], ['hip', 1], ['gable', 0.5]],
      pitch: 24, storey: 3.15, bay: 3, floors: [2, 3],
      extras: { balcony: 0.8, tank: 0.85, ac: 0.6, fence: 0.95, porch: 0.6, garage: 0.35, solar: 0.3, green: 0.35, clutter: 0.25 },
    },
    flats: {
      walls: [[PAINT, 7], [PLASTER, 3]],
      windows: [['in-box-grille', 4], ['in-tinted', 3], ['in-balcony', 3], ['slide-alu', 1.5], ['in-stair', 0.3], ['in-bombay-deco', 1.5], ['in-uPVC', 3], ['in-duct', 0.6], ['in-balcony-glass', 3], ['in-planter-box', 1.5]],
      doors: [['in-door-lobby', 1], ['in-door-shutter', 1.5]],
      shops: [['in-shop-store', 2], ['in-shop-granite', 1], ['in-shop-medical', 2]],
      roofs: [[TERRACE, 1]],
      shapes: [['flat', 1]],
      pitch: 15, storey: 3, bay: 2.8, floors: [4, 8], shopOdds: 0.25,
      extras: { balcony: 0.85, tank: 0.8, ac: 0.75, clutter: 0.7, bands: 0.4, solar: 0.1, boards: 0.05 },
    },
    biz: {
      walls: [[{ surface: 'metal-painted', tints: [0xb7bcbf, 0x5a6167, 0xc9b79a] }, 2], [PAINT, 2], [{ surface: 'concrete' }, 1], [SANDSTONE, 0.7]],
      windows: [['curtain-silver', 4], ['curtain-bronze', 2], ['in-tinted', 2], ['in-office-old', 1.2]],
      doors: [['in-door-lobby', 1]],
      shops: [['in-shop-granite', 1], ['in-shop-cloth', 1], ['in-shop-sari', 1]],
      roofs: [[TERRACE, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 2.1, floors: [5, 11], shopOdds: 0.4,
      extras: { boards: 0.6, ac: 0.35, tank: 0.4, bands: 0.4 },
    },
    works: {
      walls: [[PLASTER, 4], [BRICK, 1.5], [{ surface: 'metal-painted', tints: [0x8ea6b5, 0xb7bab6, 0x7f8f7a] }, 3]],
      windows: [['slide-alu', 2], ['in-wood-bars', 1], ['in-stair', 0.6], ['in-office-old', 2]],
      doors: [['in-door-lobby', 1]],
      shops: [['in-shop-closed', 2], ['in-shop-store', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0x9da7a9, 0x7b8f9b] }, 4], [TERRACE, 2]],
      shapes: [['gable', 5], ['flat', 4], ['sawtooth', 1]],
      pitch: 14, storey: 4.2, bay: 3.6, floors: [1, 2], shopOdds: 0.2,
      extras: { boards: 0.4, tank: 0.4 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 6], ['lamp-arm', 2]], bench: [['bench-stone', 4], ['bench-iron', 1]], bin: [['bin-dual', 2], ['bin-round', 1.5], ['bin-wheelie', 0.6]], signal: 'signal-in', stop: 'stop-shelter',
    local: [['pole-wires', 5], ['cart-thela', 4], ['stall-chai', 3], ['street-food', 2.5], ['fruit-stall', 2], ['chair-plastic', 2.5], ['crates', 2], ['sign-traffic', 1.5], ['cabinet', 1.5], ['barrier-police', 1.2], ['shrine-small', 1], ['pots-water', 0.8], ['milestone', 0.7], ['postbox-in', 0.7], ['planter', 1]],
    sidewalk: [[{ surface: 'in-paver', tints: [0x9a9083, 0xa5806c] }, 5], [{ surface: 'pavers', tints: [0xa59b8b] }, 2], [{ surface: 'in-kota' }, 1]], lane: [[{ surface: 'asphalt-old', tints: [0x7a756d, 0x6b6761] }, 6], [{ surface: 'asphalt' }, 2]], centreLine: 0xdcb545,
    vehicles: [['motorbike', 6], ['scooter', 6], ['hatch', 4.5], ['suv', 3], ['tuktuk-in', 3], ['sedan', 1.5], ['taxi-in', 0.6], ['truck-box', 0.7], ['van', 0.6], ['ambassador-in', 0.15], ['rickshaw-in', 0.5]],
    paints: [[0xf0f0ee, 5], [0xb2b5b6, 2.5], [0x5c5f62, 1.8], [0x1d1d20, 1.4], [0x8f1d1f, 1.2], [0x2a4a7c, 0.9], [0x8a7a63, 0.6]],
    bikes: 2, bikeKinds: [['bike-road', 1]],
    boats: [['boat-row', 4], ['boat-longtail', 1]],
    trees: [['banyan', 4], ['acacia', 3], ['palm', 0.6], ['jacaranda', 1], ['palm-royal', 0.3], ['neem', 4], ['gulmohar', 3], ['bougainvillea', 0.5], ['banana', 0.3]],
  },
}
