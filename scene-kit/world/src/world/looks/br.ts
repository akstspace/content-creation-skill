import type { Country, WallChoice } from './types'

const LIME: WallChoice = { surface: 'plaster-worn', tints: [0xefece3, 0xe7dfcc, 0xddb96b, 0xd19272, 0xa0bbc2, 0xdaa9a3, 0xbac8a4] }
const PAINT: WallChoice = { surface: 'stucco', tints: [0xeee8db, 0xdfcfb1, 0xd6b592, 0xc7cbc0, 0xe1c3ae, 0xb9bfc0, 0xf2efe9] }
const TILES: WallChoice = { surface: 'br-pastilha', tints: [0xe4dfd3, 0xb9a48a, 0x8fa9b0, 0xd9c6a6, 0xa8755c, 0xc9c9c4] }
const BRICK: WallChoice = { surface: 'brick-red', tints: [0x9e684f, 0x925e49] }
const STONE: WallChoice = { surface: 'limestone', tints: [0xb9ae9c, 0xc6baa4] }
const TELHA: WallChoice = { surface: 'br-telha' }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0xa9a296, 0x938d82] }

export const br: Country = {
  code: 'br', name: 'Brazil',
  note: 'Black and white mosaic pavements, tall slim apartment towers with glazed verandas behind steel fences, low houses with walls and gates under clay tiles, colonial houses with bright window frames, bars open to the street.',
  hoods: {
    old: {
      walls: [[LIME, 6], [PAINT, 2.5], [STONE, 0.9], [TILES, 1], [{ surface: 'br-reboco', tints: [0xd98a4e, 0xe2c15c, 0x7fa7b8, 0xc9705c, 0xe9dfc8, 0x92ad84] }, 4]],
      windows: [['br-colonial', 3], ['br-colonial-yellow', 2], ['br-ecletico', 4], ['shutter-green', 1], ['shutter-blue', 0.8], ['br-salvador', 2.5], ['br-rio-deco', 1], ['br-fazenda', 1], ['br-sacada', 3]],
      doors: [['br-door-colonial', 5], ['br-door-predio', 1], ['br-door-verde', 2]],
      shops: [['br-shop-colonial', 3], ['br-shop-padaria', 2.5], ['br-shop-shutter', 2.5], ['br-shop-farmacia', 1.8], ['br-shop-lanchonete', 2.5], ['br-shop-mercadinho', 1.5], ['br-shop-loja', 1]],
      roofs: [[TELHA, 5], [FLAT, 2]],
      shapes: [['gable', 4], ['hip', 3], ['flat', 2.5]],
      gables: [['parapet', 2], ['plain', 3]],
      pitch: 24, storey: 3.7, bay: 2.3, floors: [2, 3], shopOdds: 0.7,
      extras: { cornice: 0.65, balcony: 0.4, bands: 0.4, quoins: 0.2, boards: 0.5, awning: 0.25, ac: 0.3, clutter: 0.25 },
    },
    row: {
      walls: [[PAINT, 5], [LIME, 4], [BRICK, 1.3], [{ surface: 'br-reboco', tints: [0xd98a4e, 0xe2c15c, 0x7fa7b8, 0xc9705c, 0xe9dfc8, 0x92ad84] }, 2]],
      windows: [['br-veneziana', 5], ['br-alu', 2.5], ['br-basculante', 0.8], ['br-colonial', 0.5], ['br-grade', 4]],
      doors: [['br-door-portao', 4], ['door-wood', 1.5], ['br-door-madeira', 1.5], ['br-door-grade', 0.8]],
      shops: [['br-shop-shutter', 2], ['br-shop-padaria', 1], ['br-shop-mercadinho', 3]],
      roofs: [[TELHA, 6], [FLAT, 3]],
      shapes: [['gable', 5], ['flat', 3.5], ['hip', 1.5]],
      pitch: 20, storey: 2.9, bay: 2.6, floors: [1, 2], shopOdds: 0.15,
      extras: { fence: 0.9, garage: 0.5, tank: 0.45, clutter: 0.5, balcony: 0.35, ac: 0.25, porch: 0.3, solar: 0.12 },
    },
    villa: {
      walls: [[PAINT, 7], [LIME, 2.5], [STONE, 0.5]],
      windows: [['br-veneziana', 4], ['br-alu', 3], ['shutter-blue', 0.6], ['br-grade', 1.5], ['br-fazenda', 1.8]],
      doors: [['door-wood', 3], ['br-door-portao', 1.5], ['br-door-madeira', 2.5]],
      shops: [['br-shop-padaria', 1]],
      roofs: [[TELHA, 7], [FLAT, 2]],
      shapes: [['hip', 5], ['gable', 4], ['flat', 2]],
      pitch: 22, storey: 3, bay: 3, floors: [1, 2],
      extras: { fence: 0.97, garage: 0.6, porch: 0.5, balcony: 0.35, solar: 0.3, ac: 0.35, tank: 0.2 },
    },
    flats: {
      walls: [[TILES, 5], [PAINT, 5], [BRICK, 0.5]],
      windows: [['br-varanda', 5], ['br-alu', 4], ['br-modern', 2], ['br-cobogo', 0.3], ['br-rio-deco', 2], ['br-paulista', 2.5], ['br-varanda-rede', 3]],
      doors: [['br-door-predio', 1], ['br-door-grade', 2.5]],
      shops: [['br-shop-farmacia', 2], ['br-shop-shutter', 1], ['br-shop-padaria', 1], ['br-shop-lanchonete', 2], ['br-shop-loja', 1.5]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 15, storey: 2.95, bay: 2.8, floors: [6, 16], shopOdds: 0.2,
      extras: { balcony: 0.6, bands: 0.4, ac: 0.55, fence: 0.6, tank: 0.35, clutter: 0.25, green: 0.12 },
    },
    biz: {
      walls: [[{ surface: 'concrete', tints: [0xb8b3a8, 0x9a958b] }, 2.5], [{ surface: 'metal-painted', tints: [0xa3abb0, 0x434a50] }, 2], [TILES, 1]],
      windows: [['curtain-silver', 3.5], ['curtain-black', 3], ['br-modern', 2], ['br-paulista', 1], ['br-brise', 2.5]],
      doors: [['br-door-predio', 1]],
      shops: [['br-shop-farmacia', 1], ['br-shop-loja', 2.5]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.5, bay: 2.4, floors: [8, 20], shopOdds: 0.4,
      extras: { bands: 0.4, boards: 0.2, green: 0.1 },
    },
    works: {
      walls: [[PAINT, 3], [{ surface: 'concrete' }, 2.5], [{ surface: 'metal-painted', tints: [0xc9ccca, 0x7f97a5] }, 3], [BRICK, 1]],
      windows: [['br-basculante', 3], ['tilt-grey', 1], ['br-alu', 1], ['br-galpao', 3]],
      doors: [['br-door-portao', 1]],
      shops: [['br-shop-shutter', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0xaeb2b0, 0x9aa1a2] }, 4], [FLAT, 1.5]],
      shapes: [['gable', 5], ['flat', 3], ['barrel', 1.5], ['sawtooth', 1]],
      pitch: 12, storey: 4.3, bay: 3.6, floors: [1, 2], shopOdds: 0.1,
      extras: { boards: 0.35, tank: 0.3 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 7], ['lamp-classic', 1]], bench: [['bench-stone', 4], ['bench-slat', 2]], bin: [['bin-post', 5]], signal: 'signal-us', stop: 'stop-shelter',
    local: [['pole-wires', 6], ['news-kiosk', 2.5], ['planter', 2.5], ['chair-plastic', 2.5], ['sign-traffic', 2], ['phone-orelhao', 1.6], ['stall-coco', 1.6], ['cafe-parasol', 1.5], ['fruit-stall', 1.2], ['bollard-stone', 1], ['cabinet', 0.8], ['street-food', 0.5]],
    sidewalk: [[{ surface: 'br-pedra' }, 5], [{ surface: 'pavers', tints: [0xaaa496] }, 3], [{ surface: 'asphalt-old', tints: [0x9d988e] }, 2], [{ surface: 'br-ladrilho' }, 1.2]], lane: [[{ surface: 'asphalt' }, 6], [{ surface: 'asphalt-old' }, 3], [{ surface: 'cobbles' }, 1]], centreLine: 0xe5b021,
    vehicles: [['hatch', 6.5], ['suv', 3], ['sedan', 3], ['motorbike', 3], ['pickup', 1.8], ['van', 1], ['scooter', 0.8], ['truck-box', 0.4], ['taxi-br', 0.5]],
    paints: [[0xf1f1ef, 5], [0x1b1c1f, 3], [0xb0b3b4, 3], [0x5d6164, 2.2], [0x9a1c1e, 1.4], [0x2a4a7a, 0.6]],
    bikes: 1.5, bikeKinds: [['bike-share', 3], ['bike-road', 3]],
    boats: [['boat-row', 4], ['boat-dinghy', 3]],
    trees: [['banyan', 2.5], ['jacaranda', 3], ['palm-royal', 2], ['palm', 2], ['acacia', 2.5], ['ipe', 3]],
  },
}
