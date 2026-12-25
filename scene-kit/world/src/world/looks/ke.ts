import type { Country, WallChoice } from './types'

const PAINT: WallChoice = { surface: 'stucco', tints: [0xefe8d8, 0xe6d3ac, 0xf2efe8, 0xd9c7a4, 0xcfd6c4, 0xe2bf9a, 0xc9d3d6, 0xddd8cc] }
/** Sun and dust have been at it for some years. */
const WORN: WallChoice = { surface: 'plaster-worn', tints: [0xe3d5b8, 0xd8bf98, 0xcbb79a, 0xc4cbb8, 0xd9a987, 0xb9c4c8] }
/** Grey building stone, cut by hand and left as it is */
const STONE: WallChoice = { surface: 'limestone', tints: [0x9a9890, 0x8b8a84, 0xaaa59a] }
const BLOCK: WallChoice = { surface: 'concrete', tints: [0xa7a39b, 0x969289, 0xb5afa4] }
const BRICK: WallChoice = { surface: 'brick-red', tints: [0x94533c, 0xa3654b] }
/** Corrugated sheets, factory painted or gone to rust */
const SHEETS: WallChoice = { surface: 'metal-ribbed', tints: [0x8c3b2c, 0x7a2f28, 0x3f5e4a, 0x35506b, 0x9aa0a0, 0xb0b2ae, 0x8a5a3c] }
const TILE: WallChoice = { surface: 'tiles-clay', tints: [0xa3563c, 0x8b4632, 0x7a4a3a] }
const SLAB: WallChoice = { surface: 'roof-flat', tints: [0xa8a298, 0x96918a, 0xb8b0a2] }

/** Cities and towns of East, West and southern Africa where English is on the signs. */
export const ke: Country = {
  code: 'ke', name: 'Kenya',
  note: 'Low painted shops with iron roofs and signs lettered over the door, blocks of flats with grilles and balconies, houses under red sheets or tiles behind walls and gates, minibuses and motorbikes, jacarandas and flat-topped acacias.',
  hoods: {
    old: {
      walls: [[PAINT, 5], [WORN, 5], [STONE, 1.5], [BLOCK, 1]],
      windows: [['ke-casement', 4], ['ke-grille', 3], ['ke-louvre', 2.5], ['ke-bars', 2], ['ke-slide', 1.5]],
      doors: [['ke-door-grille', 3], ['ke-door-mesh', 2], ['door-teak', 1.5], ['ke-door-gate', 1]],
      shops: [['ke-shop-duka', 4], ['ke-shop-shutter', 3], ['ke-shop-hardware', 2], ['ke-shop-chemist', 2], ['ke-shop-salon', 2], ['ke-shop-phones', 2], ['ke-shop-tailor', 1.5], ['ke-shop-mart', 1.5]],
      roofs: [[SHEETS, 5], [SLAB, 4], [TILE, 0.7]],
      shapes: [['flat', 5], ['gable', 3], ['hip', 2]],
      pitch: 16, storey: 3.1, bay: 2.6, floors: [1, 3], shopOdds: 0.75,
      extras: { balcony: 0.3, ac: 0.15, tank: 0.45, awning: 0.4, boards: 0.8, clutter: 0.4, bands: 0.3, cornice: 0.1 },
    },
    row: {
      walls: [[PAINT, 5], [WORN, 3.5], [STONE, 2.5], [BLOCK, 1.5], [BRICK, 0.5]],
      windows: [['ke-grille', 4], ['ke-casement', 3], ['ke-bars', 3], ['ke-louvre', 2], ['ke-slide', 1.5]],
      doors: [['ke-door-grille', 3], ['ke-door-mesh', 2], ['door-teak', 2], ['ke-door-gate', 1]],
      shops: [['ke-shop-duka', 4], ['ke-shop-shutter', 1.5], ['ke-shop-salon', 1.5], ['ke-shop-chemist', 1]],
      roofs: [[SHEETS, 6], [TILE, 1.5], [SLAB, 2]],
      shapes: [['gable', 4], ['hip', 3], ['flat', 2.5]],
      pitch: 20, storey: 2.95, bay: 2.8, floors: [1, 2], shopOdds: 0.2,
      extras: { balcony: 0.2, tank: 0.45, fence: 0.7, clutter: 0.3, green: 0.15, solar: 0.1, boards: 0.1 },
    },
    villa: {
      walls: [[PAINT, 6], [STONE, 3], [WORN, 1], [BRICK, 0.7]],
      windows: [['ke-grille', 3.5], ['ke-casement', 3], ['ke-slide', 2.5], ['ke-bars', 1.5]],
      doors: [['door-teak', 4], ['ke-door-grille', 2], ['door-wood', 1]],
      shops: [['ke-shop-duka', 1]],
      roofs: [[TILE, 5], [SHEETS, 4], [SLAB, 0.6]],
      shapes: [['hip', 6], ['gable', 3], ['flat', 0.6]],
      pitch: 25, storey: 3, bay: 3.1, floors: [1, 2],
      extras: { tank: 0.35, fence: 0.95, porch: 0.55, garage: 0.35, solar: 0.3, green: 0.3, chimney: 0.1, balcony: 0.2 },
    },
    flats: {
      walls: [[PAINT, 7], [WORN, 2], [STONE, 1.5]],
      windows: [['ke-grille', 3], ['ke-slide', 3], ['ke-bars', 2.5], ['ke-tinted', 1.5], ['ke-balcony', 2.5], ['ke-vents', 0.4], ['ke-casement', 1.5]],
      doors: [['ke-door-lobby', 2], ['ke-door-gate', 1.5], ['ke-door-grille', 1]],
      shops: [['ke-shop-duka', 2.5], ['ke-shop-chemist', 1.5], ['ke-shop-mart', 1.5], ['ke-shop-salon', 1.5]],
      roofs: [[SLAB, 5], [TILE, 1], [SHEETS, 1.2]],
      shapes: [['flat', 6], ['hip', 1.2]],
      pitch: 16, storey: 2.95, bay: 2.8, floors: [4, 6], shopOdds: 0.35,
      extras: { balcony: 0.8, tank: 0.75, clutter: 0.6, bands: 0.35, solar: 0.15, ac: 0.1, boards: 0.1 },
    },
    biz: {
      walls: [[{ surface: 'concrete' }, 2], [PAINT, 2.5], [{ surface: 'metal-painted', tints: [0xb7bcbf, 0x5a6167, 0x8d9aa3] }, 2], [STONE, 0.8]],
      windows: [['curtain-silver', 3], ['curtain-bronze', 2.5], ['ke-tinted', 2.5], ['ke-casement', 1.5]],
      doors: [['ke-door-lobby', 2], ['door-glass', 1]],
      shops: [['ke-shop-bank', 3], ['ke-shop-mart', 2], ['ke-shop-chemist', 1], ['ke-shop-phones', 1.5]],
      roofs: [[SLAB, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.5, bay: 2.2, floors: [5, 12], shopOdds: 0.5,
      extras: { boards: 0.5, ac: 0.35, tank: 0.35, bands: 0.4 },
    },
    works: {
      walls: [[BLOCK, 3], [WORN, 3], [STONE, 1.5], [{ surface: 'metal-painted', tints: [0x8ea6b5, 0xb7bab6, 0x7f8f7a] }, 3]],
      windows: [['ke-steel', 3], ['ke-casement', 2], ['ke-louvre', 1.5], ['ke-vents', 0.6]],
      doors: [['ke-door-gate', 1]],
      shops: [['ke-shop-shutter', 2], ['ke-shop-hardware', 1]],
      roofs: [[SHEETS, 6], [SLAB, 0.8]],
      shapes: [['gable', 6], ['flat', 2], ['sawtooth', 1]],
      pitch: 13, storey: 4.2, bay: 3.6, floors: [1, 2], shopOdds: 0.15,
      extras: { boards: 0.4, tank: 0.3 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 6], ['lamp-arm', 2]], bench: [['bench-stone', 3], ['bench-slat', 1]], bin: [['bin-round', 2], ['bin-litter', 1.5], ['bin-wheelie', 0.8]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['fruit-stall', 4], ['pole-wires', 4], ['crates', 2.5], ['chair-plastic', 2.5], ['cart-thela', 1.5], ['cabinet', 1], ['sign-traffic', 1.5], ['planter', 1.2], ['bollard-steel', 0.8], ['news-kiosk', 0.5]],
    sidewalk: [[{ surface: 'pavers', tints: [0xa39a8e, 0xa5806c, 0x98928a] }, 6], [{ surface: 'concrete', tints: [0xb0aaa0] }, 2]], lane: [[{ surface: 'asphalt-old', tints: [0x7d766c, 0x6d6861] }, 5], [{ surface: 'asphalt' }, 3]], centreLine: 0xe4e1d8,
    vehicles: [['suv', 4], ['sedan', 3.5], ['hatch', 3.2], ['van', 2.6], ['motorbike', 3.4], ['pickup', 2], ['estate', 1.8], ['truck-box', 0.9], ['scooter', 0.4]],
    paints: [[0xf0f0ee, 5], [0xb2b5b6, 3], [0x5c5f62, 2], [0x1d1d20, 1.8], [0x2a4a7c, 1.2], [0x8f1d1f, 1], [0x3f5e4a, 0.5], [0x8a7a63, 0.6]],
    bikes: 1, bikeKinds: [['bike-road', 1]],
    boats: [['boat-row', 3], ['boat-fishing', 1.5], ['boat-dhow', 0.8]],
    trees: [['acacia', 4], ['jacaranda', 3.5], ['eucalyptus', 2], ['gulmohar', 1.8], ['palm-royal', 1], ['palm', 1], ['cypress', 0.6], ['bougainvillea', 1], ['banana', 0.6]],
  },
}
