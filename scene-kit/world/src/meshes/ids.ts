/** Names shared between the country tables and the mesh modules. Plain data, safe to import in the web worker. */
export const LAMPS = ['lamp-classic', 'lamp-arm', 'lamp-cobra', 'lamp-globe', 'lamp-paris', 'lamp-wall', 'lamp-bishop', 'lamp-fernandina', 'lamp-magnolia'] as const
export const BENCHES = ['bench-slat', 'bench-iron', 'bench-stone', 'bench-paris', 'bench-tiled'] as const
export const BINS = ['bin-round', 'bin-wheelie', 'bin-mesh', 'bin-bag', 'bin-post', 'bin-litter', 'bin-dual'] as const
export const SIGNALS = ['signal-eu', 'signal-us', 'signal-gb', 'signal-jp', 'signal-in'] as const
export const STOPS = ['stop-shelter', 'stop-pole', 'stop-cabin'] as const
export const LOCALS = [
  'postbox-gb', 'postbox-us', 'postbox-nl', 'postbox-de', 'postbox-fr', 'postbox-jp', 'postbox-in', 'phonebox-gb', 'hydrant-us', 'hydrant-eu', 'morris-column', 'vending-jp',
  'pole-wires', 'bollard-amsterdam', 'bollard-steel', 'bollard-stone', 'rack-bike', 'cafe-set', 'cafe-parasol', 'planter', 'fruit-stall', 'news-kiosk', 'street-food', 'cabinet', 'barrier-police', 'shrine-small', 'chair-plastic', 'crates',
  // with a look of their own in every country, or found in one country only
  'sign-traffic', 'sign-street', 'parking-meter', 'milestone', 'mushroom-anwb', 'mirror-traffic', 'flags-nobori', 'beacon-belisha', 'papel-picado', 'lanterns-red', 'cones-bar',
  'pillar-container', 'fountain-wallace', 'dock-bike', 'metro-entrance', 'bollard-cannon', 'bin-grit', 'container-glass', 'postbox-it', 'fountain-nasone', 'postbox-es', 'booth-lottery', 'kiosk-periptero', 'pots-olive', 'shrine-gr',
  'news-boxes', 'steam-stack', 'mailbox-villa', 'shed-scaffold', 'stall-tacos', 'chair-bolero', 'phone-orelhao', 'stall-coco',
  'cart-simit', 'tea-stools', 'cat-house', 'stall-chai', 'cart-thela', 'pots-water', 'board-notice', 'charger-ebike', 'table-stools', 'tray-lottery', 'uplight-palm', 'fountain-water',
  // placed by how clean a place is, see world/upkeep.ts
  'bags-kerb', 'bags-dumped', 'heap-corner', 'litter-loose', 'heap-sand',
] as const
export const VEHICLES = [
  'hatch', 'sedan', 'suv', 'estate', 'van', 'pickup', 'kei', 'city-ev', 'taxi-us', 'taxi-gb', 'taxi-jp', 'taxi-in', 'truck-box',
  'scooter', 'motorbike', 'tuktuk-in', 'tuktuk-th', 'bike-dutch', 'bike-road', 'bike-share', 'bike-cargo',
  // found in one country, or with its own look there
  'keitruck', 'taxi-de', 'taxi-nl', 'taxi-fr', 'taxi-it', 'taxi-es', 'taxi-gr', 'taxi-tr', 'taxi-ae', 'taxi-br', 'taxi-mx', 'taxi-th', 'taxi-cn',
  'ambassador-in', 'vocho-mx', 'songthaew-th', 'dolmus-tr', 'sprinter-ae',
  'bus-city', 'bus-gb', 'bus-us', 'school-bus-us', 'delivery-us', 'rickshaw-in',
] as const
export const BOATS = ['boat-sloop', 'boat-canal', 'boat-house', 'boat-row', 'boat-gondola', 'boat-longtail', 'boat-dinghy', 'boat-narrow', 'boat-barge', 'boat-vaporetto', 'boat-topo', 'boat-caique', 'boat-fishing', 'boat-yacht', 'boat-bateau', 'boat-dhow', 'boat-abra', 'boat-trajinera', 'boat-sampan', 'boat-yakata', 'boat-kettuvallam', 'boat-shikara'] as const
/** Length and width in metres, without oars and gangways. */
export const BOAT_SIZE: Record<(typeof BOATS)[number], [length: number, width: number]> = {
  'boat-sloop': [6.7, 2.35], 'boat-canal': [19.1, 4.55], 'boat-house': [16.7, 5.3], 'boat-row': [4.3, 1.6], 'boat-gondola': [10.95, 1.5], 'boat-longtail': [14.4, 1.85], 'boat-dinghy': [4, 1.7], 'boat-narrow': [14.2, 2.3], 'boat-barge': [21.8, 4.7], 'boat-vaporetto': [20.6, 4.2], 'boat-topo': [9.2, 2.1], 'boat-caique': [7.7, 2.6], 'boat-fishing': [9.6, 3.1], 'boat-yacht': [10.9, 3.3], 'boat-bateau': [27.2, 5.5],
  'boat-dhow': [18.8, 4.6], 'boat-abra': [10, 2.8], 'boat-trajinera': [11.6, 2.35], 'boat-sampan': [7.6, 1.7], 'boat-yakata': [14.8, 3.2], 'boat-kettuvallam': [18.5, 3.9], 'boat-shikara': [9, 1.45],
}
export const TREES = [
  'linden', 'elm', 'plane', 'maple', 'birch', 'cherry', 'ginkgo', 'olive', 'orange', 'jacaranda', 'banyan', 'acacia', 'poplar', 'pine', 'spruce', 'cypress', 'palm', 'palm-royal',
  'horse-chestnut', 'oak', 'beech', 'zelkova', 'live-oak', 'neem', 'gulmohar', 'ipe', 'plumeria', 'eucalyptus', 'pine-umbrella', 'pine-japanese', 'palm-date', 'palm-fan', 'saguaro', 'bamboo', 'banana', 'oleander', 'bougainvillea',
] as const
export type LampId = (typeof LAMPS)[number]; export type BenchId = (typeof BENCHES)[number]; export type BinId = (typeof BINS)[number]
export type SignalId = (typeof SIGNALS)[number]; export type StopId = (typeof STOPS)[number]; export type LocalId = (typeof LOCALS)[number]
export type VehicleId = (typeof VEHICLES)[number]; export type BoatId = (typeof BOATS)[number]; export type TreeId = (typeof TREES)[number]
export type StreetId = LampId | BenchId | BinId | SignalId | StopId | LocalId

/** Where on the street a thing belongs: `kerb` faces the traffic, `wall` has its back to the houses, `road` stands on the tarmac by the kerb, `over` hangs from house to house. */
export type StreetSpot = 'kerb' | 'wall' | 'corner' | 'square' | 'road' | 'over'
/** For what is bigger than a bin or belongs in one place only: metres along the street, metres deep, and the place. */
export const STREET_ROOM: Partial<Record<StreetId, [along: number, deep: number, at: StreetSpot]>> = {
  'stop-shelter': [4.5, 1.8, 'kerb'], 'stop-cabin': [5.2, 2.6, 'kerb'], 'bench-paris': [2.4, 1, 'kerb'], 'bench-tiled': [2.3, 0.8, 'square'], 'bin-dual': [1.4, 0.6, 'kerb'],
  'sign-traffic': [0.6, 0.6, 'kerb'], 'sign-street': [0.8, 0.8, 'corner'], 'mirror-traffic': [0.8, 0.8, 'corner'], 'milestone': [0.8, 0.6, 'kerb'], 'mushroom-anwb': [0.8, 0.8, 'corner'], 'beacon-belisha': [0.5, 0.5, 'corner'],
  'papel-picado': [0.4, 10, 'over'], 'lanterns-red': [1.8, 0.6, 'wall'], 'flags-nobori': [1.9, 0.5, 'wall'], 'cones-bar': [3.2, 0.5, 'kerb'],
  'pillar-container': [1.8, 1.8, 'kerb'], 'container-glass': [3.4, 1.8, 'kerb'], 'bin-grit': [1.2, 0.8, 'kerb'], 'fountain-wallace': [2, 2, 'square'], 'fountain-nasone': [1.2, 1.6, 'wall'], 'fountain-water': [2, 1.4, 'wall'],
  'dock-bike': [3.6, 2, 'kerb'], 'metro-entrance': [2.6, 5, 'kerb'], 'booth-lottery': [1.8, 1.7, 'kerb'], 'kiosk-periptero': [3.5, 3.4, 'square'], 'news-kiosk': [3.5, 3.4, 'square'], 'pots-olive': [1.8, 0.9, 'wall'], 'shrine-gr': [1, 1, 'kerb'],
  'news-boxes': [2.3, 0.6, 'kerb'], 'steam-stack': [2.2, 2.2, 'road'], 'mailbox-villa': [0.8, 0.8, 'kerb'], 'shed-scaffold': [3, 2.7, 'wall'], 'stall-tacos': [3.3, 2.1, 'kerb'], 'chair-bolero': [1, 1.6, 'square'], 'phone-orelhao': [0.9, 0.9, 'kerb'], 'stall-coco': [3.2, 2.7, 'kerb'],
  'cart-simit': [2, 1.2, 'kerb'], 'tea-stools': [1.6, 1.6, 'wall'], 'cat-house': [1.4, 1, 'wall'], 'stall-chai': [3, 2.3, 'wall'], 'cart-thela': [2.8, 1.9, 'kerb'], 'pots-water': [1.9, 1.1, 'wall'],
  'board-notice': [3.2, 0.7, 'wall'], 'charger-ebike': [4, 2.6, 'wall'], 'table-stools': [1.9, 1.8, 'wall'], 'tray-lottery': [1.6, 1.8, 'wall'], 'uplight-palm': [2.1, 2.1, 'square'],
  'bags-kerb': [2.4, 0.8, 'kerb'], 'bags-dumped': [1.1, 0.9, 'wall'], 'heap-corner': [2.8, 1.5, 'wall'], 'heap-sand': [3.6, 2.2, 'wall'], 'fruit-stall': [3.1, 2, 'wall'], 'street-food': [2.6, 2.6, 'kerb'], 'morris-column': [1.8, 1.8, 'square'], 'vending-jp': [1.8, 0.9, 'wall'], 'cafe-parasol': [2.8, 2.8, 'wall'], 'cafe-set': [1.7, 1.2, 'wall'], 'rack-bike': [3.6, 1.8, 'kerb'],
}
