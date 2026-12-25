import type { Country, WallChoice } from './types'

const BRIGHT: WallChoice = { surface: 'plaster-worn', tints: [0xcd8d5a, 0xd7b15f, 0xb95e53, 0x598ca0, 0xcd858d, 0x76a48c, 0xe5d8bb, 0xa54e43, 0x897299, 0xede6d6] }
const PAINT: WallChoice = { surface: 'stucco', tints: [0xede4d2, 0xe0c395, 0xd39c79, 0xc9d0c5, 0xdcb9a8, 0xaf5845, 0xd4c6af, 0x92afb6] }
const TEZONTLE: WallChoice = { surface: 'mx-tezontle', tints: [0x6b4641, 0x5f3f3b] }
const STONE: WallChoice = { surface: 'limestone', tints: [0xb9a893, 0xc9b49f, 0xa99c8c] }
const BARE: WallChoice = { surface: 'concrete', tints: [0xaaa79f, 0x99958c] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x996452, 0xaea79a, 0x948d84] }
const TILE: WallChoice = { surface: 'tiles-clay', tints: [0x9e5c43, 0xad6e52] }

export const mx: Country = {
  code: 'mx', name: 'Mexico',
  note: 'Flat-roofed houses in strong colours, doors and windows behind iron bars, black water tanks and tangled overhead wires, dark red volcanic stone in the historic centre, corner stores with steel shutters and jacaranda trees.',
  hoods: {
    old: {
      walls: [[BRIGHT, 5], [PAINT, 2.5], [TEZONTLE, 1.6], [STONE, 1.6], [{ surface: 'mx-pintura', tints: [0xc9653f, 0xd99a3a, 0x3f7c9b, 0xb8456a, 0x6d9a6a, 0xe0c27a] }, 3.5]],
      windows: [['mx-reja', 4], ['mx-cantera', 4], ['mx-porfirian', 2], ['mx-shutter-wood', 1], ['mx-colonia', 3], ['mx-condesa', 1.5], ['mx-talavera', 1.5]],
      doors: [['mx-door-zaguan', 5], ['mx-door-steel', 0.8], ['mx-door-tallada', 2.5]],
      shops: [['mx-shop-abarrotes', 3], ['mx-shop-taqueria', 3], ['mx-shop-old', 2.5], ['mx-shop-closed', 1.5], ['mx-shop-panaderia', 2.5], ['mx-shop-abarrotes', 1], ['mx-shop-cafe', 2]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 18, storey: 3.7, bay: 2.6, floors: [1, 3], shopOdds: 0.6,
      extras: { cornice: 0.65, balcony: 0.45, quoins: 0.2, bands: 0.35, boards: 0.5, awning: 0.3, tank: 0.35, clutter: 0.25, arcade: 0.08 },
    },
    row: {
      walls: [[PAINT, 5], [BRIGHT, 4], [BARE, 1.2], [{ surface: 'mx-pintura', tints: [0xc9653f, 0xd99a3a, 0x3f7c9b, 0xb8456a, 0x6d9a6a, 0xe0c27a] }, 3.5]],
      windows: [['mx-steel', 4], ['mx-alu', 4], ['mx-reja', 1.5], ['mx-block', 0.6], ['mx-talavera', 1.5], ['mx-herreria', 3.5], ['mx-celosia', 0.7]],
      doors: [['mx-door-steel', 4], ['mx-door-garage', 3.5], ['mx-door-colour', 2.5]],
      shops: [['mx-shop-abarrotes', 3], ['mx-shop-closed', 1.5], ['mx-shop-panaderia', 2], ['mx-shop-abarrotes', 3]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 15, storey: 2.85, bay: 2.6, floors: [1, 3], shopOdds: 0.18,
      extras: { tank: 0.9, balcony: 0.35, clutter: 0.6, fence: 0.4, boards: 0.15, bands: 0.15, solar: 0.12 },
    },
    villa: {
      walls: [[PAINT, 6], [BRIGHT, 2], [STONE, 0.7], [{ surface: 'mx-pintura', tints: [0xc9653f, 0xd99a3a, 0x3f7c9b, 0xb8456a, 0x6d9a6a, 0xe0c27a] }, 1.5]],
      windows: [['mx-alu', 3], ['mx-steel', 2.5], ['mx-balcony', 1.5], ['mx-steel-tall', 1], ['mx-talavera', 1], ['mx-barragan', 1.5], ['mx-herreria', 2]],
      doors: [['mx-door-garage', 3], ['door-wood', 2], ['mx-door-colour', 1.5]],
      shops: [['mx-shop-abarrotes', 1]],
      roofs: [[FLAT, 6], [TILE, 2]],
      shapes: [['flat', 7], ['hip', 1.5], ['gable', 1]],
      pitch: 22, storey: 2.95, bay: 3, floors: [2, 2],
      extras: { tank: 0.8, fence: 0.95, balcony: 0.4, garage: 0.5, clutter: 0.25, solar: 0.2, green: 0.1 },
    },
    flats: {
      walls: [[PAINT, 6], [BARE, 1.5], [{ surface: 'brick-red', tints: [0x8d5f4e] }, 1], [BRIGHT, 1]],
      windows: [['mx-alu', 3], ['mx-balcony', 3], ['mx-steel-tall', 1.5], ['mx-steel', 1.5], ['mx-condesa', 2], ['mx-depa', 3.5], ['mx-celosia', 0.6]],
      doors: [['door-glass', 1], ['mx-door-depa', 2.5]],
      shops: [['shop-alu', 1], ['mx-shop-abarrotes', 1], ['mx-shop-abarrotes', 1.5], ['mx-shop-cafe', 2]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 1]],
      pitch: 15, storey: 2.8, bay: 2.7, floors: [4, 7], shopOdds: 0.25,
      extras: { balcony: 0.5, tank: 0.75, clutter: 0.5, bands: 0.35, green: 0.1 },
    },
    biz: {
      walls: [[{ surface: 'concrete' }, 2], [{ surface: 'metal-painted', tints: [0xa7adb0, 0x454a4f] }, 2], [STONE, 1]],
      windows: [['curtain-silver', 4], ['curtain-black', 2.5], ['mx-steel-tall', 1], ['mx-depa', 0.8], ['mx-oficina', 2.5]],
      doors: [['door-glass', 1], ['mx-door-depa', 1]],
      shops: [['shop-alu', 1], ['mx-shop-cafe', 1.5]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [6, 14], shopOdds: 0.35,
      extras: { bands: 0.3, boards: 0.35, tank: 0.25 },
    },
    works: {
      walls: [[BARE, 3.5], [PAINT, 3], [{ surface: 'metal-painted', tints: [0xc9ccca, 0x8fa0a8] }, 2.5]],
      windows: [['loft-steel', 2], ['mx-block', 1.5], ['slide-alu', 1], ['mx-taller', 3]],
      doors: [['mx-door-garage', 1]],
      shops: [['mx-shop-closed', 2], ['mx-shop-abarrotes', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0xb2b5b3, 0x9aa5a8] }, 4], [FLAT, 3]],
      shapes: [['flat', 5], ['gable', 3], ['barrel', 1.5], ['sawtooth', 1]],
      pitch: 12, storey: 4.4, bay: 3.8, floors: [1, 2], shopOdds: 0.1,
      extras: { boards: 0.4, tank: 0.4 },
    },
  },
  street: {
    lamp: [['lamp-cobra', 5], ['lamp-classic', 2], ['lamp-arm', 1]], bench: [['bench-iron', 5], ['bench-stone', 1]], bin: [['bin-post', 3], ['bin-mesh', 1]], signal: 'signal-us', stop: 'stop-shelter',
    local: [['pole-wires', 6], ['stall-tacos', 3.5], ['sign-traffic', 2], ['planter', 2], ['fruit-stall', 1.8], ['chair-plastic', 1.5], ['bollard-steel', 1.5], ['chair-bolero', 0.8], ['news-kiosk', 1.2], ['papel-picado', 0.8], ['cabinet', 1], ['crates', 1], ['street-food', 0.5]],
    sidewalk: [[{ surface: 'mx-banqueta', tints: [0xa19b90, 0xb0a899] }, 6], [{ surface: 'pavers', tints: [0x7d6f66] }, 1.5]], lane: [[{ surface: 'asphalt-old', tints: [0x7d7a75, 0x6d6a66] }, 6], [{ surface: 'asphalt' }, 3], [{ surface: 'cobbles' }, 1], [{ surface: 'mx-adoquin' }, 1.5]], centreLine: 0xe3ae24,
    vehicles: [['sedan', 5], ['hatch', 4], ['suv', 3], ['pickup', 2], ['motorbike', 1.6], ['van', 1.2], ['scooter', 0.8], ['truck-box', 0.6], ['vocho-mx', 0.7], ['taxi-mx', 0.6]],
    paints: [[0xf0f0ee, 4.5], [0xa9acae, 2.8], [0x5b5f62, 2], [0x1b1c1f, 2], [0x9b1d1f, 1.8], [0x2a4b80, 1.2], [0x7a2f4a, 0.3]],
    bikes: 1.5, bikeKinds: [['bike-road', 2], ['bike-share', 2], ['bike-cargo', 0.6]],
    boats: [['boat-row', 3], ['boat-dinghy', 1]],
    trees: [['jacaranda', 5], ['banyan', 2.5], ['palm', 1.8], ['acacia', 1.2], ['orange', 1], ['cypress', 0.6], ['bougainvillea', 1.5], ['palm-fan', 1.5]],
  },
}
