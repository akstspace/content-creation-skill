import type { Country, WallChoice } from './types'

const PAINT: WallChoice = { surface: 'stucco', tints: [0xe9dcc0, 0xdcc39a, 0xd9ab8c, 0xe4d6c6, 0xc9cdbd, 0xd8b9a8, 0xe8d49b, 0xbfc8cc] }
const WORN: WallChoice = { surface: 'plaster-worn', tints: [0xd9c8a6, 0xcfa98a, 0xc9c2b2, 0xb8bfae] }
const BOARDS: WallChoice = { surface: 'tr-ahsap', tints: [0xede8dd, 0x744d3c, 0x5c4b3f, 0xc6b494, 0xaab6aa, 0xa76d57, 0xa1afba] }
const STONE: WallChoice = { surface: 'limestone', tints: [0xb9b2a2, 0xa8a195, 0xcabfa8] }
const TILE: WallChoice = { surface: 'tiles-clay', tints: [0xa45c44, 0x95513c, 0xb46e52] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x9d9488, 0x8b857b] }

export const tr: Country = {
  code: 'tr', name: 'Türkiye',
  note: 'Tightly packed apartment houses in cream, pink and pale green whose upper floors jut out over the pavement, white plastic windows, low red tiled roofs, wooden bay houses, grocers and tea gardens below.',
  hoods: {
    old: {
      walls: [[PAINT, 4], [WORN, 3], [STONE, 2], [BOARDS, 2], [{ surface: 'tr-tas' }, 2.5]],
      windows: [['tr-pera', 4], ['tr-ottoman', 2.5], ['tr-fransiz', 2.5], ['tr-pvc', 2], ['tr-cumba', 1.4], ['tr-lattice', 0.6], ['tr-galata', 3], ['tr-balat', 2.5]],
      doors: [['tr-door-old', 5], ['tr-door-apart', 2], ['tr-door-konak', 2]],
      shops: [['tr-shop-sweets', 3], ['tr-shop-bakkal', 3], ['tr-shop-shutter', 1.5], ['tr-shop-old', 1.5], ['tr-shop-lokanta', 3], ['tr-shop-baklava', 2], ['tr-shop-manav', 1]],
      roofs: [[TILE, 5], [FLAT, 2]],
      shapes: [['hip', 5], ['gable', 2.5], ['flat', 2.5]],
      pitch: 22, storey: 3.2, bay: 2.1, floors: [3, 5], shopOdds: 0.7,
      extras: { bay: 0.6, balcony: 0.45, cornice: 0.6, bands: 0.4, awning: 0.45, boards: 0.7, ac: 0.4, clutter: 0.4, chimney: 0.35 },
    },
    row: {
      walls: [[PAINT, 6], [WORN, 2], [BOARDS, 1.3]],
      windows: [['tr-pvc', 5], ['tr-fransiz', 2.5], ['tr-ottoman', 1.5], ['tr-strip', 1], ['tr-grille', 0.8], ['tr-balat', 1.5], ['tr-anadolu', 1.5], ['tr-demir', 2]],
      doors: [['tr-door-steel', 4], ['tr-door-apart', 1.5], ['tr-door-ev', 2.5]],
      shops: [['tr-shop-bakkal', 2], ['tr-shop-shutter', 1], ['tr-shop-lokanta', 1.5], ['tr-shop-manav', 2.5]],
      roofs: [[TILE, 7], [FLAT, 1.5]],
      shapes: [['hip', 6], ['gable', 3], ['flat', 1.5]],
      pitch: 20, storey: 2.95, bay: 2.4, floors: [2, 4], shopOdds: 0.2,
      extras: { bay: 0.55, balcony: 0.6, solar: 0.3, ac: 0.35, clutter: 0.5, chimney: 0.4, fence: 0.2 },
    },
    villa: {
      walls: [[PAINT, 8], [STONE, 0.8], [BOARDS, 0.7]],
      windows: [['tr-pvc', 5], ['tr-fransiz', 2], ['casement-white', 2], ['tr-anadolu', 1.5], ['tr-demir', 1.5], ['tr-villa', 2.5]],
      doors: [['tr-door-steel', 1], ['tr-door-ev', 1]],
      shops: [['tr-shop-bakkal', 1]],
      roofs: [[TILE, 9], [FLAT, 1]],
      shapes: [['hip', 7], ['gable', 3]],
      pitch: 22, storey: 2.95, bay: 2.9, floors: [2, 3],
      extras: { balcony: 0.75, chimney: 0.4, fence: 0.85, solar: 0.4, porch: 0.3, ac: 0.3, clutter: 0.15 },
    },
    flats: {
      walls: [[PAINT, 8], [WORN, 1.5]],
      windows: [['tr-pvc', 5], ['tr-balkon', 2.5], ['tr-strip', 2.5], ['tr-fransiz', 2], ['tr-site', 3.5], ['tr-cam-balkon', 3]],
      doors: [['tr-door-apart', 1], ['tr-door-site', 3]],
      shops: [['tr-shop-bakkal', 2], ['shop-alu', 1], ['tr-shop-sweets', 1], ['tr-shop-manav', 2.5]],
      roofs: [[TILE, 5], [FLAT, 4]],
      shapes: [['hip', 5], ['flat', 5]],
      pitch: 18, storey: 2.9, bay: 2.7, floors: [5, 8], shopOdds: 0.5,
      extras: { balcony: 0.8, bay: 0.35, ac: 0.55, solar: 0.3, clutter: 0.5, awning: 0.3, bands: 0.3, boards: 0.2 },
    },
    biz: {
      walls: [[{ surface: 'metal-painted', tints: [0xaab0b4, 0x4b5156, 0xc4b89e] }, 3], [{ surface: 'concrete' }, 1.5], [STONE, 1]],
      windows: [['curtain-silver', 4], ['curtain-black', 2.5], ['tilt-grey', 1.5], ['tr-is-hani', 2.5]],
      doors: [['tr-door-apart', 1], ['tr-door-site', 1]],
      shops: [['shop-alu', 1], ['tr-shop-baklava', 1.5]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [6, 12], shopOdds: 0.35,
      extras: { boards: 0.45, bands: 0.3, ac: 0.15 },
    },
    works: {
      walls: [[{ surface: 'concrete', tints: [0xc6c0b4, 0xaca79d] }, 4], [PAINT, 2], [{ surface: 'metal-painted', tints: [0xb5bbbb, 0x7f93a1] }, 3]],
      windows: [['tilt-grey', 2], ['slide-alu', 2], ['tr-is-hani', 1.5], ['tr-atolye', 2.5]],
      doors: [['tr-door-apart', 1]],
      shops: [['tr-shop-shutter', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0xa1a7a8, 0x99584a] }, 3], [FLAT, 3]],
      shapes: [['flat', 5], ['gable', 4], ['sawtooth', 1]],
      pitch: 12, storey: 4.2, bay: 3.8, floors: [1, 3],
      extras: { boards: 0.45, solar: 0.1 },
    },
  },
  street: {
    lamp: [['lamp-arm', 4], ['lamp-classic', 3], ['lamp-cobra', 2]], bench: [['bench-slat', 5], ['bench-iron', 1]], bin: [['bin-round', 3], ['bin-wheelie', 2]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['tea-stools', 3], ['cart-simit', 2], ['bollard-steel', 3], ['chair-plastic', 2], ['cafe-set', 2], ['fruit-stall', 2.5], ['sign-traffic', 2], ['planter', 2], ['cat-house', 1.2], ['street-food', 1], ['cabinet', 1.5], ['news-kiosk', 0.8], ['crates', 1], ['parking-meter', 0.5]],
    sidewalk: [[{ surface: 'tr-kilit', tints: [0x979088, 0xa28878] }, 5], [{ surface: 'pavers', tints: [0x9d978c] }, 3], [{ surface: 'tr-andezit' }, 2]], lane: [[{ surface: 'asphalt' }, 6], [{ surface: 'cobbles', tints: [0x6d6a66] }, 3]], centreLine: 0xf2f1ec,
    vehicles: [['hatch', 4], ['sedan', 5], ['suv', 2.5], ['van', 2.2], ['scooter', 2], ['motorbike', 1.2], ['taxi-tr', 0.8], ['dolmus-tr', 0.5]],
    paints: [[0xf2f2f0, 6], [0x5d6164, 2.4], [0x1b1c1e, 2], [0xafb2b4, 1.8], [0x8f1c1f, 0.9], [0x2b4b7a, 0.9]],
    bikes: 1, bikeKinds: [['bike-road', 1]],
    boats: [['boat-row', 3], ['boat-dinghy', 3], ['boat-sloop', 1], ['boat-caique', 1], ['boat-fishing', 2.5]],
    trees: [['plane', 5], ['linden', 2.5], ['cypress', 1.2], ['pine', 1.2], ['acacia', 1], ['maple', 0.6], ['horse-chestnut', 1], ['oleander', 0.6]],
  },
}
