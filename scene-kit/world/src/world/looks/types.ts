import type { BenchId, BinId, BoatId, LampId, LocalId, SignalId, StopId, TreeId, VehicleId } from '../../meshes/ids'

/** What buildings look like, by country and by kind of neighbourhood. Plain data: it is read inside the web worker. */

/**
 * old    dense historic centre, shops below homes
 * row    streets of attached or closely packed family homes
 * villa  detached homes with space around them
 * flats  apartment blocks
 * biz    offices, hotels, towers
 * works  warehouses, factories, big retail boxes
 */
export type Hood = 'old' | 'row' | 'villa' | 'flats' | 'biz' | 'works'

/** Something to choose from, with its relative weight. */
export type Pick<T> = [T, number][]

export type RoofShape = 'flat' | 'gable' | 'hip' | 'mansard' | 'halfhip' | 'shed' | 'pagoda' | 'dome' | 'sawtooth' | 'barrel'
/** Shape of the wall that closes a gable roof on the street side. */
export type GableStyle = 'plain' | 'step' | 'neck' | 'bell' | 'spout' | 'parapet' | 'timber'

export interface WallChoice {
  /** A surface name: one from SURFACES in src/textures/surfaces.ts, or one of this country's own. */
  surface: string
  /** Average colours the wall can have, sRGB hex. Leave out to keep the texture's own colour. */
  tints?: number[]
}

/** Chances (0..1) that a building carries this. A detail that does not exist there is simply left out. */
export interface Extras {
  chimney?: number; dormer?: number; balcony?: number; cornice?: number; quoins?: number; bands?: number; awning?: number
  /** Air conditioners on the wall */ ac?: number
  /** Water tank on the roof */ tank?: number
  /** Solar water heater or panels */ solar?: number
  /** Iron stairs on the front */ fireEscape?: number
  /** Front steps */ stoop?: number
  /** Hoisting beam in the gable */ hoist?: number
  /** Bay window */ bay?: number
  /** Covered walkway over the pavement */ arcade?: number
  /** Hanging or upright sign boards */ boards?: number
  /** Laundry, plants, satellite dishes */ clutter?: number
  /** Timber framing pattern */ timber?: number
  /** Roof garden or parapet planting */ green?: number
  porch?: number; garage?: number; fence?: number
}

export interface Look {
  walls: Pick<WallChoice>
  /** Opening ids: base ones or this country's own (see the .json files in src/textures). */
  windows: Pick<string>
  doors: Pick<string>
  shops: Pick<string>
  /** Roof covering surface with optional tints */
  roofs: Pick<WallChoice>
  shapes: Pick<RoofShape>
  gables?: Pick<GableStyle>
  /** Roof slope in degrees */
  pitch: number
  /** Storey height and distance between window centres, metres */
  storey: number
  bay: number
  /** Usual storeys, used when the map does not give a height */
  floors: [number, number]
  /** Share of ground floors with shopfronts where the map has no shop */
  shopOdds?: number
  extras: Extras
}

export interface Street {
  lamp: Pick<LampId>; bench: Pick<BenchId>; bin: Pick<BinId>; signal: SignalId; stop: StopId
  /** Post box, hydrant, phone box and other things only seen here */
  local: Pick<LocalId>
  /** Pavement and carriageway surfaces */
  sidewalk: Pick<WallChoice>; lane: Pick<WallChoice>
  /** Paving of pedestrian streets and squares; defaults to sidewalk. */
  square?: Pick<WallChoice>
  /** Centre line colour, sRGB hex */ centreLine: number
  /** Parked at the kerb, bicycles excluded */
  vehicles: Pick<VehicleId>
  /** Vehicle paint colours */
  paints: Pick<number>
  /** Parked bicycles per 100 m of street, 0..20 */ bikes: number
  bikeKinds: Pick<VehicleId>
  /** Boat ids for canals and harbours */ boats?: Pick<BoatId>
  /** Street and park trees */
  trees: Pick<TreeId>
}

export interface Country {
  /** ISO 3166 code in lower case, also the name of the texture pack */
  code: string
  name: string
  /** One or two sentences: what makes streets here recognisable */
  note: string
  /** Id of the part of the country the tables were adapted to, see regions.ts */ region?: string
  hoods: Record<Hood, Look>
  street: Street
}
