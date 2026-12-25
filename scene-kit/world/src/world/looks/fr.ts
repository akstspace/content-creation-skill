import type { Country, WallChoice } from './types'

const STONE: WallChoice = { surface: 'fr-pierre', tints: [0xddd0b8, 0xd5c7ad, 0xe3d9c6, 0xcbbda4] }
const RENDER: WallChoice = { surface: 'stucco', tints: [0xe8dfcc, 0xe0d2b6, 0xd8c5a2, 0xeee8dc, 0xdcc9b4] }
const BRICK: WallChoice = { surface: 'brick-red', tints: [0x8d5f4e, 0x9b6e5b] }
const ZINC: WallChoice = { surface: 'fr-zinc', tints: [0x90979c, 0x80878c, 0x9ca3a7] }
const SLATE: WallChoice = { surface: 'slate' }
const TILE: WallChoice = { surface: 'tiles-clay', tints: [0x9e5e43, 0x885341, 0xae7456, 0x754c3f] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x8b8983, 0x9a978f] }

export const fr: Country = {
  code: 'fr', name: 'France',
  note: 'Cream limestone apartment houses in even rows, tall French windows behind iron railings, zinc mansard roofs with dormers and chimney pots, painted wooden shopfronts and plane trees.',
  hoods: {
    old: {
      walls: [[STONE, 7], [RENDER, 2.5], [BRICK, 0.6]],
      windows: [['fr-haussmann', 6], ['fr-haussmann-surround', 3], ['fr-persienne', 2], ['fr-tall-shut', 0.6], ['fr-mezzanine', 1.5], ['fr-balcon-fer', 4], ['fr-lyon', 1], ['fr-atelier', 0.5]],
      doors: [['fr-porte-cochere', 4], ['fr-porte-fer', 3], ['fr-porte-bleue', 2], ['fr-porte-bois', 1.5]],
      shops: [['fr-shop-bakery', 2], ['fr-shop-bistro', 3], ['fr-shop-blue', 2.5], ['fr-shop-brasserie', 2.5], ['shop-steel', 2], ['fr-shop-cafe', 3], ['fr-shop-fleur', 2], ['fr-shop-pharma', 1]],
      roofs: [[ZINC, 6], [SLATE, 2], [TILE, 0.8]],
      shapes: [['mansard', 8], ['gable', 1.5], ['flat', 0.5]],
      pitch: 45, storey: 3.25, bay: 2.3, floors: [5, 6], shopOdds: 0.6,
      extras: { chimney: 0.9, dormer: 0.85, balcony: 0.7, cornice: 0.95, bands: 0.7, quoins: 0.2, awning: 0.5, boards: 0.25, clutter: 0.12 },
    },
    row: {
      walls: [[RENDER, 5], [{ surface: 'limestone', tints: [0xd8c8a8, 0xcfc0a4] }, 1.5], [BRICK, 1.5], [{ surface: 'fr-meuliere-mur', tints: [0xa98a5f, 0x9a7a55] }, 1.5]],
      windows: [['fr-persienne', 3], ['fr-provence', 1.2], ['shutter-pale', 3], ['fr-roller', 2], ['fr-basque', 1], ['fr-meuliere', 1.5]],
      doors: [['fr-porte-pavillon', 1], ['fr-porte-bleue', 1]],
      shops: [['fr-shop-blue', 1], ['fr-shop-bakery', 1], ['fr-shop-fleur', 1.5]],
      roofs: [[TILE, 5], [SLATE, 3]],
      shapes: [['gable', 9], ['hip', 1]],
      pitch: 38, storey: 2.9, bay: 2.8, floors: [2, 2], shopOdds: 0.05,
      extras: { chimney: 0.8, dormer: 0.25, cornice: 0.3, bands: 0.25, fence: 0.5, clutter: 0.1 },
    },
    villa: {
      walls: [[RENDER, 7], [{ surface: 'limestone', tints: [0xcdb68e, 0xbfa47c] }, 1.5], [{ surface: 'fr-meuliere-mur', tints: [0xa98a5f, 0x9a7a55] }, 2.5]],
      windows: [['fr-roller', 4], ['shutter-pale', 3], ['fr-provence', 1.5], ['casement-white', 1.5], ['fr-basque', 1.5], ['fr-meuliere', 2.5]],
      doors: [['fr-porte-pavillon', 1]],
      shops: [['fr-shop-blue', 1]],
      roofs: [[TILE, 7], [SLATE, 2]],
      shapes: [['gable', 6], ['hip', 3], ['halfhip', 0.8]],
      pitch: 38, storey: 2.8, bay: 3.2, floors: [1, 2],
      extras: { chimney: 0.7, dormer: 0.25, garage: 0.6, fence: 0.85, porch: 0.15, solar: 0.12, bands: 0.15 },
    },
    flats: {
      walls: [[RENDER, 5], [{ surface: 'concrete', tints: [0xd4cfc4, 0xc2bdb2] }, 2.5], [STONE, 1.5], [BRICK, 0.7]],
      windows: [['fr-baie', 4], ['fr-roller', 4], ['fr-social', 2], ['fr-loggia', 3], ['fr-annees70', 2]],
      doors: [['door-glass', 1], ['fr-porte-verre', 2]],
      shops: [['shop-steel', 1], ['fr-shop-pharma', 2]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 9], ['mansard', 1]],
      pitch: 40, storey: 2.8, bay: 3.1, floors: [5, 8], shopOdds: 0.12,
      extras: { balcony: 0.8, bands: 0.3, clutter: 0.3, green: 0.1, awning: 0.15 },
    },
    biz: {
      walls: [[{ surface: 'concrete', tints: [0xc7c4bc, 0x9b9993] }, 2], [STONE, 2], [{ surface: 'metal-painted', tints: [0xa9afb3, 0x52585d] }, 2]],
      windows: [['curtain-silver', 4], ['curtain-bronze', 2], ['tilt-grey', 1.5], ['fr-bureau', 2]],
      doors: [['door-glass', 1], ['fr-porte-verre', 1]],
      shops: [['shop-steel', 1], ['fr-shop-pharma', 1.5]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [6, 9], shopOdds: 0.15,
      extras: { bands: 0.3, green: 0.15, cornice: 0.15 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xd4d6d4, 0xa2a9ad, 0x5f7280, 0xc9c2b0] }, 5], [{ surface: 'concrete' }, 1.5], [BRICK, 1.2]],
      windows: [['loft-steel', 2], ['tilt-grey', 2], ['fr-atelier', 3]],
      doors: [['door-glass', 1]],
      shops: [['shop-steel', 1]],
      roofs: [[FLAT, 3], [{ surface: 'metal-painted', tints: [0x9aa1a5] }, 3]],
      shapes: [['flat', 5], ['gable', 3], ['sawtooth', 1.2]],
      pitch: 12, storey: 4.4, bay: 4.4, floors: [1, 2],
      extras: { boards: 0.3, solar: 0.12 },
    },
  },
  street: {
    lamp: [['lamp-paris', 6], ['lamp-arm', 2], ['lamp-wall', 1]], bench: [['bench-paris', 4], ['bench-slat', 2], ['bench-stone', 1]], bin: [['bin-bag', 4], ['bin-wheelie', 0.6]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['bollard-steel', 6], ['cafe-set', 5], ['sign-traffic', 2.5], ['rack-bike', 2], ['cafe-parasol', 1.5], ['morris-column', 1], ['postbox-fr', 1], ['planter', 1], ['parking-meter', 0.9], ['container-glass', 0.6], ['news-kiosk', 0.6], ['hydrant-eu', 0.6]],
    sidewalk: [[{ surface: 'asphalt-old', tints: [0x8f8d89, 0x7e7c79] }, 5], [{ surface: 'pavers', tints: [0xa8a298] }, 2], [{ surface: 'fr-dalles' }, 1]], lane: [[{ surface: 'asphalt' }, 6], [{ surface: 'cobbles' }, 1]], centreLine: 0xf2f2ee,
    vehicles: [['hatch', 6], ['suv', 3], ['estate', 1], ['sedan', 0.8], ['van', 1.6], ['city-ev', 0.7], ['scooter', 2.2], ['motorbike', 0.7], ['taxi-fr', 0.4]],
    paints: [[0x5b5f63, 3.5], [0xeeeeec, 3.2], [0x1b1c1f, 2.5], [0xa8acaf, 2], [0x28456b, 1.4], [0x8e1b1c, 0.7], [0xb4572a, 0.3]],
    bikes: 5, bikeKinds: [['bike-share', 4], ['bike-road', 2], ['bike-dutch', 1.5], ['bike-cargo', 0.4]],
    boats: [['boat-house', 3], ['boat-canal', 2], ['boat-dinghy', 1], ['boat-barge', 1.5]],
    trees: [['plane', 7], ['linden', 3], ['maple', 1], ['cherry', 0.8], ['poplar', 0.5], ['horse-chestnut', 2], ['oak', 0.5]],
  },
}
