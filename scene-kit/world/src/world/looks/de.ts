import type { Country, WallChoice } from './types'

const ALTBAU: WallChoice = { surface: 'stucco', tints: [0xe9dcbb, 0xe2cda0, 0xdfd6c5, 0xcfd3c4, 0xd9b99a, 0xc8b9a8, 0xeee8da, 0xc9cfd4] }
const RENDER: WallChoice = { surface: 'stucco', tints: [0xf0ece2, 0xe9dfc6, 0xe5d3a8, 0xdadbd6, 0xe3c7ab] }
const BRICK: WallChoice = { surface: 'brick-red', tints: [0x7d4d40, 0x8b5a4a, 0x694438] }
const PANEL: WallChoice = { surface: 'de-panel', tints: [0xbdb7aa, 0xcbc5b7, 0xd9c9a4, 0xb0b5b4] }
const TILE: WallChoice = { surface: 'tiles-clay', tints: [0x975039, 0xa45e42, 0x814738, 0x54504e] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x7f7d78, 0x8c8a84] }

export const de: Country = {
  code: 'de', name: 'Germany',
  note: 'Five-storey plastered apartment houses with decorated window surrounds, smooth white or cream family homes under steep red tiled roofs with roller shutters, prefabricated slabs, half-timbering in small towns.',
  hoods: {
    old: {
      walls: [[ALTBAU, 8], [BRICK, 1.3], [{ surface: 'limestone', tints: [0xcbbb9c, 0xb8a888] }, 0.8], [{ surface: 'de-klinker' }, 1.2]],
      windows: [['de-altbau', 5], ['de-altbau-plain', 5], ['de-fachwerk', 0.5], ['french-rail', 0.6], ['de-stuck', 2.5], ['de-jugendstil', 1.5], ['de-hamburg', 1.5], ['de-kontor', 0.6]],
      doors: [['de-door-altbau', 5], ['door-green', 1], ['de-door-stuck', 2.5]],
      shops: [['de-shop-baker', 2.5], ['de-shop-kneipe', 2.5], ['de-shop-kiosk', 1.5], ['de-shop-plain', 3.5], ['de-shop-cafe', 3], ['de-shop-imbiss', 2], ['de-shop-apotheke', 1.5]],
      roofs: [[TILE, 5], [{ surface: 'slate' }, 1.2]],
      shapes: [['gable', 6], ['mansard', 2.5], ['hip', 1], ['flat', 0.5]],
      pitch: 42, storey: 3.5, bay: 2.4, floors: [4, 5], shopOdds: 0.5,
      extras: { cornice: 0.85, bands: 0.6, balcony: 0.45, dormer: 0.45, chimney: 0.6, awning: 0.25, bay: 0.2, boards: 0.4, timber: 0.06, clutter: 0.1 },
    },
    row: {
      walls: [[RENDER, 7], [BRICK, 2.5], [{ surface: 'de-klinker' }, 2]],
      windows: [['de-rollladen', 5], ['casement-white', 3], ['de-shutters', 1.2], ['de-tilt', 1], ['de-hamburg', 1.5], ['de-siedlung', 1.5], ['de-bavaria', 0.8]],
      doors: [['de-door-house', 5], ['door-wood', 1], ['de-door-reihe', 2]],
      shops: [['de-shop-baker', 1], ['de-shop-apotheke', 1.5]],
      roofs: [[TILE, 1]],
      shapes: [['gable', 9], ['flat', 0.7]],
      pitch: 40, storey: 2.8, bay: 2.8, floors: [2, 2], shopOdds: 0.03,
      extras: { chimney: 0.6, dormer: 0.3, solar: 0.35, fence: 0.6, porch: 0.3, balcony: 0.1 },
    },
    villa: {
      walls: [[RENDER, 8], [BRICK, 1.6]],
      windows: [['de-rollladen', 5], ['casement-white', 2.5], ['de-shutters', 2], ['de-tilt', 1], ['de-neubau', 1], ['de-bavaria', 1.5]],
      doors: [['de-door-house', 4], ['door-wood', 1.5], ['de-door-reihe', 1.5]],
      shops: [['de-shop-baker', 1]],
      roofs: [[TILE, 9], [{ surface: 'slate' }, 0.8]],
      shapes: [['gable', 7], ['hip', 2], ['halfhip', 1.3]],
      gables: [['plain', 8], ['timber', 1]],
      pitch: 43, storey: 2.8, bay: 3, floors: [2, 2],
      extras: { chimney: 0.75, dormer: 0.35, solar: 0.4, garage: 0.6, fence: 0.75, porch: 0.35, balcony: 0.35, timber: 0.08 },
    },
    flats: {
      walls: [[RENDER, 5], [PANEL, 3.5], [BRICK, 0.7], [{ surface: 'de-klinker' }, 1.2]],
      windows: [['de-platte', 4], ['de-platte-loggia', 2.5], ['de-tilt', 2], ['casement-white', 2], ['de-stair', 0.2], ['de-siedlung', 2.5], ['de-neubau', 3], ['de-balkon', 2.5]],
      doors: [['de-door-block', 1], ['de-door-siedlung', 2.5]],
      shops: [['de-shop-kiosk', 1], ['de-shop-plain', 1], ['de-shop-imbiss', 1.5]],
      roofs: [[FLAT, 6], [TILE, 2]],
      shapes: [['flat', 6], ['gable', 3], ['hip', 1]],
      pitch: 35, storey: 2.8, bay: 3, floors: [4, 6], shopOdds: 0.08,
      extras: { balcony: 0.75, bands: 0.25, solar: 0.12, clutter: 0.2, green: 0.1 },
    },
    biz: {
      walls: [[{ surface: 'limestone', tints: [0xcdc3ad, 0xb9b1a0] }, 2], [{ surface: 'metal-painted', tints: [0xa3a9ad, 0x474c51] }, 2], [{ surface: 'concrete' }, 1.5]],
      windows: [['curtain-silver', 4], ['curtain-black', 2.5], ['tilt-grey', 2], ['de-kontor', 2]],
      doors: [['de-door-block', 1]],
      shops: [['de-shop-plain', 1], ['de-shop-apotheke', 1]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [5, 8], shopOdds: 0.25,
      extras: { bands: 0.25, green: 0.2, solar: 0.15 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xd3d6d5, 0x99a2a7, 0x5d7488, 0x4a5157] }, 5], [BRICK, 2], [{ surface: 'concrete' }, 1.5], [{ surface: 'de-klinker' }, 1.5]],
      windows: [['tilt-grey', 3], ['de-platte', 1], ['de-fabrik', 3]],
      doors: [['de-door-block', 1]],
      shops: [['de-shop-plain', 1]],
      roofs: [[FLAT, 4], [{ surface: 'metal-painted', tints: [0x969da1] }, 2]],
      shapes: [['flat', 7], ['gable', 2], ['sawtooth', 1]],
      pitch: 10, storey: 4.4, bay: 4.4, floors: [1, 2],
      extras: { boards: 0.3, solar: 0.35 },
    },
  },
  street: {
    lamp: [['lamp-arm', 4], ['lamp-globe', 2.5], ['lamp-classic', 2]], bench: [['bench-slat', 5], ['bench-iron', 0.5]], bin: [['bin-post', 3], ['bin-round', 2], ['bin-wheelie', 1.5]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['rack-bike', 4], ['bollard-steel', 3], ['sign-traffic', 3], ['cabinet', 2], ['cafe-set', 2], ['container-glass', 1.6], ['postbox-de', 1.5], ['planter', 1.5], ['morris-column', 1.2], ['parking-meter', 1], ['cafe-parasol', 1], ['cones-bar', 0.5]],
    sidewalk: [[{ surface: 'de-gehweg' }, 5], [{ surface: 'cobbles' }, 1], [{ surface: 'de-mosaik' }, 1.5]], lane: [[{ surface: 'asphalt' }, 7], [{ surface: 'cobbles' }, 2]], centreLine: 0xf4f4f0,
    vehicles: [['estate', 4], ['hatch', 5], ['suv', 3.5], ['sedan', 2], ['van', 1.5], ['city-ev', 0.7], ['motorbike', 0.4], ['scooter', 0.4], ['taxi-de', 0.4]],
    paints: [[0x5a5e62, 4], [0x17181b, 4], [0xaeb1b3, 2.6], [0xeeeeec, 2.6], [0x274a7a, 1.5], [0x9a1c1e, 0.7], [0x4d5a48, 0.3]],
    bikes: 8, bikeKinds: [['bike-dutch', 4], ['bike-road', 4], ['bike-share', 1.5], ['bike-cargo', 1]],
    boats: [['boat-canal', 3], ['boat-house', 1], ['boat-dinghy', 1], ['boat-barge', 1]],
    trees: [['linden', 7], ['maple', 3], ['plane', 2.5], ['birch', 1], ['elm', 0.5], ['horse-chestnut', 2], ['oak', 1.5], ['beech', 0.6]],
  },
}
