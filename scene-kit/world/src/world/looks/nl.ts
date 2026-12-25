import type { Country, WallChoice } from './types'

const RED: WallChoice = { surface: 'brick-red', tints: [0x70453a, 0x7c4f42, 0x643f36, 0x885f4f] }
const DARK: WallChoice = { surface: 'brick-dark', tints: [0x4c3a36, 0x5a423b, 0x403431] }
const BUFF: WallChoice = { surface: 'brick-buff', tints: [0xbfa27c, 0xcdb592, 0xa98f70] }
const WHITE: WallChoice = { surface: 'stucco', tints: [0xe8e2d3, 0xdcd3c0, 0xf0ece2] }
const PANTILE: WallChoice = { surface: 'tiles-clay', tints: [0x985639, 0x864d38, 0x4b4846, 0x56504c] }
const FLAT: WallChoice = { surface: 'roof-flat', tints: [0x6d6b67, 0x7d7b76] }

export const nl: Country = {
  code: 'nl', name: 'Netherlands',
  note: 'Narrow brick houses with tall white-framed windows and ornamental gables along clinker streets and canals; further out long rows of brick family homes with very large front windows. Bicycles everywhere.',
  hoods: {
    old: {
      walls: [[RED, 5], [DARK, 4], [WHITE, 1.2], [BUFF, 0.5]],
      windows: [['nl-sash-green', 4], ['sash-6', 3], ['sash-8', 3], ['nl-cornice', 2], ['nl-cross', 0.6], ['nl-warehouse', 0.5], ['nl-twelve', 3], ['nl-mansion', 2], ['nl-attic', 1]],
      doors: [['nl-door-canal', 5], ['door-black', 2], ['nl-door-black', 2]],
      shops: [['nl-shop-green', 4], ['nl-shop-cafe', 2.5], ['nl-shop-white', 3], ['nl-shop-black', 3], ['nl-shop-bakery', 3], ['nl-shop-bike', 2], ['nl-shop-slim', 1]],
      roofs: [[PANTILE, 6], [{ surface: 'slate' }, 1], [{ surface: 'nl-pannen' }, 1.5]],
      shapes: [['gable', 7], ['hip', 1.5], ['mansard', 0.7], ['flat', 0.8]],
      gables: [['neck', 3], ['bell', 3], ['step', 1.2], ['spout', 2], ['parapet', 5]],
      pitch: 52, storey: 3.2, bay: 1.95, floors: [3, 4], shopOdds: 0.3,
      extras: { chimney: 0.6, dormer: 0.35, cornice: 0.75, bands: 0.25, awning: 0.25, stoop: 0.45, hoist: 0.65, boards: 0.35, clutter: 0.1 },
    },
    row: {
      walls: [[RED, 4], [BUFF, 3], [DARK, 1.5], [WHITE, 0.4], [{ surface: 'nl-schoolbrick', tints: [0x8e5637, 0x7c4a35, 0x9b6544] }, 3]],
      windows: [['nl-picture', 5], ['nl-bedroom', 4], ['nl-thirties', 3], ['casement-white', 1], ['nl-school', 3], ['nl-dormer', 2], ['nl-erker', 2.5]],
      doors: [['nl-door-row', 5], ['nl-door-thirties', 3], ['nl-door-ochre', 1.5]],
      shops: [['nl-shop-white', 1], ['nl-shop-black', 1], ['nl-shop-bike', 2]],
      roofs: [[PANTILE, 1], [{ surface: 'nl-pannen' }, 3]],
      shapes: [['gable', 9], ['flat', 0.7], ['mansard', 0.3]],
      pitch: 40, storey: 2.75, bay: 2.7, floors: [2, 2], shopOdds: 0.02,
      extras: { chimney: 0.6, dormer: 0.4, bay: 0.25, solar: 0.35, fence: 0.7, porch: 0.15, clutter: 0.05 },
    },
    villa: {
      walls: [[RED, 4], [WHITE, 2], [BUFF, 2], [DARK, 1.5]],
      windows: [['nl-thirties', 4], ['casement-white', 3], ['nl-bedroom', 2], ['nl-modern', 1], ['nl-dormer', 2.5], ['nl-erker', 1.5]],
      doors: [['nl-door-thirties', 4], ['nl-door-row', 2], ['nl-door-ochre', 1.5]],
      shops: [['nl-shop-white', 1]],
      roofs: [[PANTILE, 6], [{ surface: 'slate' }, 0.6], [{ surface: 'nl-pannen' }, 3]],
      shapes: [['gable', 4], ['hip', 3], ['halfhip', 2], ['flat', 1]],
      pitch: 46, storey: 2.85, bay: 3, floors: [2, 2],
      extras: { chimney: 0.85, dormer: 0.45, bay: 0.3, solar: 0.3, garage: 0.6, fence: 0.7, porch: 0.2 },
    },
    flats: {
      walls: [[BUFF, 3], [RED, 3], [{ surface: 'concrete', tints: [0xc4c1ba, 0xb0aca4] }, 1.2], [WHITE, 1], [DARK, 1.5], [{ surface: 'nl-schoolbrick', tints: [0x8e5637, 0x7c4a35, 0x9b6544] }, 3]],
      windows: [['nl-gallery', 4], ['nl-picture', 2.5], ['nl-modern', 2.5], ['nl-bedroom', 1.5], ['nl-school', 2], ['nl-loft', 3], ['nl-walkup', 3]],
      doors: [['door-glass', 1], ['nl-door-porch', 2]],
      shops: [['nl-shop-black', 1], ['nl-shop-slim', 2]],
      roofs: [[FLAT, 1]],
      shapes: [['flat', 9], ['gable', 1]],
      pitch: 35, storey: 2.85, bay: 3.1, floors: [4, 6], shopOdds: 0.08,
      extras: { balcony: 0.75, bands: 0.3, solar: 0.2, clutter: 0.2, green: 0.1 },
    },
    biz: {
      walls: [[DARK, 2], [{ surface: 'concrete', tints: [0xb9b7b2, 0x8d8b87] }, 2], [{ surface: 'metal-painted', tints: [0xb7bcc0, 0x5b6166] }, 2], [BUFF, 1]],
      windows: [['curtain-silver', 3], ['curtain-black', 3], ['tilt-grey', 1.5], ['nl-loft', 0.8], ['nl-studio', 0.6]],
      doors: [['door-glass', 1], ['nl-door-porch', 0.5]],
      shops: [['nl-shop-black', 1], ['nl-shop-slim', 2]],
      roofs: [[FLAT, 1]], shapes: [['flat', 1]],
      pitch: 10, storey: 3.6, bay: 1.8, floors: [4, 9], shopOdds: 0.08,
      extras: { bands: 0.2, solar: 0.2, green: 0.15 },
    },
    works: {
      walls: [[{ surface: 'metal-painted', tints: [0xb9bec1, 0x7f878c, 0x3f474d, 0xd6d8d8] }, 5], [RED, 2], [{ surface: 'concrete' }, 1]],
      windows: [['tilt-grey', 3], ['curtain-silver', 1], ['nl-studio', 3]],
      doors: [['door-glass', 1]],
      shops: [['nl-shop-black', 1]],
      roofs: [[FLAT, 4], [{ surface: 'metal-painted', tints: [0x9aa0a4] }, 2]],
      shapes: [['flat', 7], ['gable', 2], ['sawtooth', 0.8]],
      pitch: 10, storey: 4.4, bay: 4.5, floors: [1, 2],
      extras: { boards: 0.3, solar: 0.3 },
    },
  },
  street: {
    lamp: [['lamp-classic', 5], ['lamp-arm', 4], ['lamp-globe', 0.5]], bench: [['bench-slat', 4], ['bench-iron', 1]], bin: [['bin-round', 3], ['bin-wheelie', 1.5]], signal: 'signal-eu', stop: 'stop-shelter',
    local: [['bollard-amsterdam', 6], ['rack-bike', 5], ['sign-traffic', 3], ['pillar-container', 2.5], ['planter', 2], ['cafe-set', 2], ['cabinet', 1.5], ['postbox-nl', 1], ['bollard-steel', 1], ['parking-meter', 0.7], ['container-glass', 0.5], ['fruit-stall', 0.4], ['cones-bar', 0.3], ['mushroom-anwb', 0.2]],
    sidewalk: [[{ surface: 'nl-stoeptegel' }, 4], [{ surface: 'klinker' }, 2]], lane: [[{ surface: 'klinker' }, 5], [{ surface: 'asphalt' }, 4]], centreLine: 0xf2f2ee,
    vehicles: [['hatch', 5], ['estate', 2], ['suv', 2.5], ['sedan', 1], ['city-ev', 1], ['van', 1.2], ['scooter', 1], ['taxi-nl', 0.3]],
    paints: [[0x55595e, 4], [0x1d1f22, 3.5], [0xe9eaea, 2.5], [0xa9adb0, 2.5], [0x24405f, 1.6], [0x8c1f1f, 0.6], [0x6c8aa0, 0.6]],
    bikes: 18, bikeKinds: [['bike-dutch', 8], ['bike-cargo', 1], ['bike-road', 0.6]],
    boats: [['boat-sloop', 5], ['boat-house', 2.5], ['boat-row', 1.5], ['boat-canal', 0.8], ['boat-dinghy', 1], ['boat-barge', 0.8]],
    trees: [['elm', 6], ['linden', 4], ['plane', 2], ['maple', 1], ['horse-chestnut', 1], ['oak', 1]],
  },
}
