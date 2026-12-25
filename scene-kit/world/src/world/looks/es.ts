import type { Country, WallChoice } from './types'

const PLASTER: WallChoice = { surface: 'stucco', tints: [0xe4d3ac, 0xdcc090, 0xd5ac88, 0xe9dfcc, 0xcb9e7d, 0xd7cdba, 0xe1cab3] }
const WHITE: WallChoice = { surface: 'stucco', tints: [0xf4f1ea, 0xefeadf] }
const BRICK: WallChoice = { surface: 'brick-red', tints: [0x97634e, 0xa5715a, 0x875747, 0xb08469] }
const STONE: WallChoice = { surface: 'limestone', tints: [0xd4c39f, 0xc2b08c, 0xb8ab97] }
const TEJA: WallChoice = { surface: 'es-teja' }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0xa2725f, 0xafa597, 0x958d82] }

export const es: Country = {
  code: 'es', name: 'Spain',
  note: 'Five to seven floors of balcony doors behind thin iron railings, white glazed galleries, plain red brick blocks with roller blinds and green awnings, bars at street level, patterned cement paving and scooters.',
  hoods: {
    old: {
      walls: [[PLASTER, 6], [STONE, 1.6], [WHITE, 1.2], [BRICK, 1.2], [{ surface: 'es-ladrillo-visto' }, 1.2]],
      windows: [['es-balcon', 6], ['es-balcon-shut', 3], ['es-mirador', 1.2], ['es-cierro', 0.6], ['es-reja', 0.5], ['es-barna', 4], ['es-esgrafiado', 1.5], ['es-norte', 1]],
      doors: [['es-portal', 5], ['es-door-zaguan', 2], ['es-door-barna', 2.5]],
      shops: [['es-shop-bar', 3], ['es-shop-old', 2.5], ['es-shop-grocer', 2.5], ['es-shop-shutter', 1.5], ['es-shop-bodega', 3], ['es-shop-panaderia', 2], ['es-shop-ropa', 1.5]],
      roofs: [[TEJA, 4], [FLAT, 3]],
      shapes: [['flat', 4], ['gable', 3], ['hip', 2]],
      pitch: 20, storey: 3.35, bay: 2.4, floors: [4, 6], shopOdds: 0.6,
      extras: { balcony: 0.85, cornice: 0.75, bands: 0.4, awning: 0.3, boards: 0.45, clutter: 0.3, ac: 0.25, chimney: 0.2, bay: 0.12 },
    },
    row: {
      walls: [[WHITE, 5], [PLASTER, 3], [BRICK, 2], [{ surface: 'es-ladrillo-visto' }, 1.2], [{ surface: 'es-encalado', tints: [0xf1eee4, 0xece4d2] }, 3]],
      windows: [['es-reja', 4], ['es-persiana', 3], ['shutter-brown', 1.2], ['es-balcon', 1.5], ['es-patio', 2.5], ['es-norte', 1.2]],
      doors: [['es-door-zaguan', 4], ['door-wood', 1.5], ['es-door-patio', 2.5]],
      shops: [['es-shop-shutter', 1], ['es-shop-grocer', 1], ['es-shop-panaderia', 2]],
      roofs: [[TEJA, 7], [FLAT, 1.5]],
      shapes: [['gable', 7], ['flat', 2], ['hip', 1]],
      pitch: 20, storey: 3, bay: 2.6, floors: [2, 2], shopOdds: 0.08,
      extras: { balcony: 0.35, chimney: 0.35, clutter: 0.3, ac: 0.3, bands: 0.2, fence: 0.25 },
    },
    villa: {
      walls: [[WHITE, 5], [PLASTER, 4], [BRICK, 1.5], [{ surface: 'es-encalado', tints: [0xf1eee4, 0xece4d2] }, 2.5]],
      windows: [['es-persiana', 4], ['shutter-brown', 2], ['es-reja', 1.5], ['es-terraza', 1], ['es-patio', 1.5], ['es-moderno', 1], ['es-chalet', 3]],
      doors: [['door-wood', 3], ['es-door-zaguan', 1], ['es-door-patio', 2]],
      shops: [['es-shop-grocer', 1]],
      roofs: [[TEJA, 8], [FLAT, 1.5]],
      shapes: [['hip', 5], ['gable', 4], ['flat', 1.5]],
      pitch: 22, storey: 2.95, bay: 3, floors: [1, 2],
      extras: { porch: 0.45, chimney: 0.45, fence: 0.95, balcony: 0.3, garage: 0.35, solar: 0.2, ac: 0.35 },
    },
    flats: {
      walls: [[BRICK, 7], [PLASTER, 2.5], [WHITE, 1.5], [{ surface: 'es-ladrillo-visto' }, 4]],
      windows: [['es-persiana', 5], ['es-terraza', 3.5], ['es-galeria', 2], ['es-ladrillo', 1], ['es-moderno', 3], ['es-toldo', 3]],
      doors: [['es-door-alu', 1], ['es-door-portal', 2.5]],
      shops: [['es-shop-grocer', 2], ['es-shop-shutter', 1.5], ['es-shop-panaderia', 1.5], ['es-shop-ropa', 1]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 9], ['hip', 1]],
      pitch: 20, storey: 2.95, bay: 2.9, floors: [5, 9], shopOdds: 0.45,
      extras: { balcony: 0.7, awning: 0.55, ac: 0.6, clutter: 0.5, bands: 0.3, boards: 0.1 },
    },
    biz: {
      walls: [[STONE, 2], [{ surface: 'concrete' }, 1.5], [{ surface: 'metal-painted', tints: [0xacb1b3, 0x4d5257] }, 2], [BRICK, 1]],
      windows: [['curtain-silver', 4], ['curtain-black', 2], ['tilt-grey', 1.5], ['es-oficina', 2.5]],
      doors: [['es-door-alu', 1], ['es-door-portal', 1]],
      shops: [['shop-steel', 1], ['es-shop-ropa', 2.5]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [6, 11], shopOdds: 0.3,
      extras: { bands: 0.3, cornice: 0.15, boards: 0.15 },
    },
    works: {
      walls: [[{ surface: 'concrete', tints: [0xcfc8ba, 0xb8b2a7] }, 3], [{ surface: 'metal-painted', tints: [0xd2d3cf, 0x8d9aa2, 0xb8aa8c] }, 4], [BRICK, 2]],
      windows: [['tilt-grey', 2], ['es-ladrillo', 2], ['es-oficina', 1.5], ['es-nave', 2.5]],
      doors: [['es-door-alu', 1]],
      shops: [['es-shop-shutter', 1]],
      roofs: [[{ surface: 'metal-painted', tints: [0xa8aaa6, 0x9b6a52] }, 4], [FLAT, 2]],
      shapes: [['gable', 5], ['flat', 4], ['sawtooth', 1]],
      pitch: 12, storey: 4.4, bay: 4, floors: [1, 2],
      extras: { boards: 0.35, solar: 0.15 },
    },
  },
  street: {
    lamp: [['lamp-classic', 4], ['lamp-arm', 3], ['lamp-wall', 2], ['lamp-fernandina', 1]], bench: [['bench-slat', 4], ['bench-tiled', 1], ['bench-stone', 1]], bin: [['bin-post', 4], ['bin-wheelie', 1.5]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['cafe-set', 5], ['cafe-parasol', 4], ['bollard-steel', 4], ['sign-traffic', 2.5], ['planter', 2], ['booth-lottery', 0.9], ['postbox-es', 1], ['container-glass', 1], ['news-kiosk', 1], ['parking-meter', 0.8], ['rack-bike', 1], ['cabinet', 1], ['hydrant-eu', 0.5]],
    sidewalk: [[{ surface: 'es-panot', tints: [0x99948b, 0xa8a196] }, 6], [{ surface: 'pavers', tints: [0xb0a793] }, 1.5]], lane: [[{ surface: 'asphalt' }, 7], [{ surface: 'pavers', tints: [0x8b867e] }, 1]], centreLine: 0xf4f4f0,
    vehicles: [['hatch', 6], ['suv', 3], ['scooter', 3.5], ['sedan', 1.5], ['estate', 0.8], ['van', 1.3], ['motorbike', 1.2], ['taxi-es', 0.45]],
    paints: [[0xf0f0ee, 5], [0x606467, 2.5], [0x1c1d20, 2], [0xaeb1b3, 2], [0x9d1c1e, 1.2], [0x2a4c7c, 1.1], [0x8d8069, 0.3]],
    bikes: 2.5, bikeKinds: [['bike-share', 4], ['bike-road', 3], ['bike-dutch', 0.8]],
    boats: [['boat-dinghy', 3], ['boat-row', 2], ['boat-sloop', 1], ['boat-yacht', 1.5], ['boat-fishing', 1.5]],
    trees: [['plane', 7], ['elm', 3], ['maple', 2], ['linden', 2], ['pine', 1.5], ['olive', 0.7]],
  },
}
