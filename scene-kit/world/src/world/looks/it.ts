import type { Country, WallChoice } from './types'

const OCHRE: WallChoice = { surface: 'plaster-worn', tints: [0xd3a567, 0xc8915f, 0xbf7e5a, 0xdbbc85, 0xb16d53, 0xe0cda8, 0xd4b594, 0xc39776] }
const PALE: WallChoice = { surface: 'stucco', tints: [0xe9dcc0, 0xe4cfa4, 0xe0b98e, 0xefe7d6, 0xd9b9a0] }
const STONE: WallChoice = { surface: 'limestone', tints: [0xcdbb9b, 0xbda988, 0xd9ccb3] }
const BRICK: WallChoice = { surface: 'brick-red', tints: [0x966957, 0xa47964] }
const COPPI: WallChoice = { surface: 'it-coppi' }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0xa59a8a, 0x8f877b] }

export const it: Country = {
  code: 'it', name: 'Italy',
  note: 'Ochre, terracotta and rose plaster with louvred shutters in green or brown, stone doorways, deep eaves under barrel tile roofs, dark stone paving, scooters and café tables.',
  hoods: {
    old: {
      walls: [[OCHRE, 7], [STONE, 1.6], [BRICK, 1], [PALE, 1], [{ surface: 'it-ocra', tints: [0xcf8f52, 0xc97a4c, 0xdba768, 0xb9694a, 0xd8b98a] }, 4]],
      windows: [['it-persiane-open', 4], ['it-persiane-shut', 3], ['shutter-green', 1.5], ['it-brown-half', 2], ['it-palazzo', 1.3], ['it-balcone', 1.3], ['it-arch', 0.25], ['it-loggia', 0.2], ['it-venetian', 1], ['it-shut-grey', 2.5], ['it-liberty', 1.5], ['it-milano', 1.5], ['it-verdi-alti', 2.5]],
      doors: [['it-portone', 4], ['it-door-green', 4], ['it-door-stone', 2]],
      shops: [['it-shop-arch', 4], ['it-shop-grocer', 3], ['it-shop-bar', 2.5], ['it-shop-shutter', 2], ['it-shop-trattoria', 3], ['it-shop-gelato', 2], ['it-shop-moda', 1.5]],
      roofs: [[COPPI, 1]],
      shapes: [['hip', 4], ['gable', 5], ['flat', 0.7]],
      pitch: 19, storey: 3.5, bay: 2.6, floors: [3, 5], shopOdds: 0.55,
      extras: { cornice: 0.85, balcony: 0.25, bands: 0.45, quoins: 0.25, chimney: 0.35, awning: 0.4, boards: 0.3, clutter: 0.4, arcade: 0.08, ac: 0.12 },
    },
    row: {
      walls: [[OCHRE, 5], [PALE, 4], [BRICK, 0.8], [{ surface: 'it-ocra', tints: [0xcf8f52, 0xc97a4c, 0xdba768, 0xb9694a, 0xd8b98a] }, 3]],
      windows: [['it-persiane-open', 3], ['shutter-green', 3], ['shutter-brown', 3], ['it-tapparella', 1.5], ['it-shut-grey', 2], ['it-rustico', 1]],
      doors: [['it-door-green', 3], ['door-wood', 2], ['it-door-villa', 2]],
      shops: [['it-shop-grocer', 1], ['it-shop-shutter', 1], ['it-shop-trattoria', 1.5]],
      roofs: [[COPPI, 1]],
      shapes: [['gable', 7], ['hip', 3]],
      pitch: 20, storey: 3.05, bay: 2.8, floors: [2, 3], shopOdds: 0.08,
      extras: { cornice: 0.5, balcony: 0.45, chimney: 0.5, clutter: 0.35, fence: 0.5, ac: 0.15 },
    },
    villa: {
      walls: [[PALE, 5], [OCHRE, 4], [STONE, 0.8]],
      windows: [['shutter-green', 3], ['shutter-brown', 3], ['it-persiane-open', 2], ['it-tapparella', 1.5], ['it-tapparella-wide', 0.8], ['it-liberty', 1], ['it-modern', 1], ['it-rustico', 1.5]],
      doors: [['door-wood', 3], ['it-door-green', 1], ['it-door-villa', 2]],
      shops: [['it-shop-bar', 1]],
      roofs: [[COPPI, 1]],
      shapes: [['hip', 6], ['gable', 4]],
      pitch: 20, storey: 3, bay: 3.2, floors: [2, 2],
      extras: { balcony: 0.55, chimney: 0.6, fence: 0.9, porch: 0.35, garage: 0.3, solar: 0.2, clutter: 0.1 },
    },
    flats: {
      walls: [[PALE, 5], [OCHRE, 3], [BRICK, 1.3], [{ surface: 'concrete', tints: [0xc9c1b2] }, 0.8], [{ surface: 'it-ocra', tints: [0xcf8f52, 0xc97a4c, 0xdba768, 0xb9694a, 0xd8b98a] }, 1]],
      windows: [['it-tapparella', 5], ['it-tapparella-wide', 4], ['shutter-brown', 1], ['it-milano', 2], ['it-modern', 3]],
      doors: [['it-door-glass', 1], ['it-door-legno', 2.5]],
      shops: [['it-shop-bar', 2], ['it-shop-shutter', 1], ['shop-steel', 1], ['it-shop-moda', 1]],
      roofs: [[FLAT, 3], [COPPI, 2]],
      shapes: [['flat', 6], ['hip', 4]],
      pitch: 18, storey: 3.05, bay: 3, floors: [4, 7], shopOdds: 0.3,
      extras: { balcony: 0.9, awning: 0.4, ac: 0.4, clutter: 0.5, bands: 0.35, green: 0.3 },
    },
    biz: {
      walls: [[STONE, 2], [{ surface: 'concrete' }, 1.5], [{ surface: 'metal-painted', tints: [0xa6abad, 0x4f5458] }, 1.5], [PALE, 1]],
      windows: [['curtain-silver', 4], ['curtain-black', 2], ['tilt-grey', 1.5], ['it-ufficio', 2.5]],
      doors: [['it-door-glass', 1]],
      shops: [['shop-steel', 1], ['it-shop-moda', 3]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [5, 9], shopOdds: 0.25,
      extras: { bands: 0.35, green: 0.15, ac: 0.1 },
    },
    works: {
      walls: [[{ surface: 'concrete', tints: [0xcfc8b8, 0xb5afa3] }, 5], [PALE, 2], [{ surface: 'metal-painted', tints: [0xb8bcbc, 0x8b9aa3] }, 2]],
      windows: [['tilt-grey', 3], ['casement-white', 1], ['it-ufficio', 1.5], ['it-officina', 3]],
      doors: [['it-door-glass', 1]],
      shops: [['it-shop-shutter', 1]],
      roofs: [[FLAT, 3], [{ surface: 'metal-painted', tints: [0xa5a9a8] }, 2]],
      shapes: [['flat', 6], ['barrel', 2], ['sawtooth', 1], ['gable', 1]],
      pitch: 12, storey: 4.4, bay: 4.2, floors: [1, 2],
      extras: { boards: 0.3, solar: 0.2 },
    },
  },
  street: {
    lamp: [['lamp-wall', 5], ['lamp-classic', 2], ['lamp-arm', 3]], bench: [['bench-stone', 2], ['bench-iron', 2], ['bench-slat', 2]], bin: [['bin-post', 4], ['bin-wheelie', 2]], signal: 'signal-eu', stop: 'stop-pole',
    local: [['cafe-set', 5], ['cafe-parasol', 4], ['planter', 4], ['sign-traffic', 2.5], ['bollard-stone', 2], ['news-kiosk', 1.2], ['postbox-it', 1.2], ['cabinet', 1], ['fruit-stall', 0.8], ['container-glass', 0.6], ['parking-meter', 0.6], ['hydrant-eu', 0.5]],
    sidewalk: [[{ surface: 'it-basolato', tints: [0x6f6c68, 0x7d7973] }, 4], [{ surface: 'asphalt-old', tints: [0x7d7a75] }, 2]], lane: [[{ surface: 'asphalt' }, 5], [{ surface: 'cobbles', tints: [0x5b5955] }, 4], [{ surface: 'it-basolato' }, 2], [{ surface: 'it-sampietrini' }, 3]], centreLine: 0xf2f1ec,
    vehicles: [['hatch', 6], ['scooter', 5], ['suv', 2.5], ['estate', 1], ['van', 1], ['motorbike', 1], ['city-ev', 0.5], ['taxi-it', 0.35]],
    paints: [[0xf0f0ee, 4], [0x5f6366, 2.5], [0x1c1d20, 2.3], [0xacb0b2, 2], [0xa31d1e, 1], [0x2e5284, 1.1], [0xb7a27a, 0.3]],
    bikes: 4, bikeKinds: [['bike-dutch', 4], ['bike-road', 2], ['bike-share', 1.5]],
    boats: [['boat-gondola', 3], ['boat-row', 2], ['boat-dinghy', 3], ['boat-sloop', 1], ['boat-topo', 1], ['boat-yacht', 0.5], ['boat-fishing', 1]],
    trees: [['plane', 3], ['linden', 2.5], ['pine', 2.5], ['cypress', 1.5], ['olive', 1], ['orange', 0.6], ['pine-umbrella', 2.5], ['oleander', 1.2]],
  },
}
