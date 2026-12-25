import type { Country } from './looks/types'
import type { KerbData } from './kerbs'
import type { DecalData } from './litter'
import type { ShoreData } from './shore'

/** Packed ground geometry, see FlatBuilder. */
export interface Flat { position: Float32Array; color: Uint8Array; kind: Int8Array; uv: Float32Array; index: Uint32Array }
export interface Solid { position: Float32Array; normal: Float32Array; color: Float32Array; index: Uint32Array }
/** One range of the index list, covering a square of the block. `ball` is x, y, z, radius around it. */
export interface FacadePart { start: number; count: number; ball: [number, number, number, number]; /** x and z from, x and z to, top */ box: [number, number, number, number, number] }
/** Packed building geometry, see FacadeBuilder. */
export interface Facades { position: Float32Array; normal: Int8Array; color: Uint8Array; facade: Float32Array; a: Uint8Array; b: Uint8Array; e: Uint8Array; index: Uint32Array; parts: FacadePart[] }

/** Small work on the buildings of one sixteenth of a block: mouldings, railings, pipes... Only made close to the viewer. */
export interface SmallWork { cell: number; f: Facades; /** words over its shops */ signs: Sign[] }

/** `ink`: letters straight on a board that is there already, instead of on a plate of their own */
export interface Sign { ink?: string; text: string; x: number; y: number; z: number; nx: number; nz: number; max: number; tint: number; h?: number; iso?: string }

/** Road segments, SEG_STRIDE floats each: ax az bx bz width class oneway bridge */
export const SEG_STRIDE = 8

/** Copies of one thing: five numbers each, x z yaw scale tint. Guessed ones step aside when surveyed ones arrive. */
export interface Placed { id: string; guess: boolean; list: Float32Array }

export type Wet = 'canal' | 'river' | 'pond' | 'harbour'

export interface ChunkData {
  size: number
  apron: Flat; cover: Flat; water: Flat; walk: Flat; road: Flat; marks: Flat
  /** Carriageways that lie a step below the pavement, what is painted on them, and the kerbs round them */
  low: Flat; lowMarks: Flat; kerbs: KerbData
  /** Covers, drains, patches and leaves, on the pavement and on the carriageway */
  litter: { flat: DecalData; low: DecalData }
  misc: Solid
  buildings: Facades
  small: SmallWork[]
  /** Outer walls that stand on the ground, see sight.ts */ walls: Float32Array
  buildingCount: number
  placed: Placed[]
  /** Quay walls and natural banks */
  quay: ShoreData; bank: ShoreData
  /** Water outlines for the minimap, holes included. */
  pools: Float32Array[]
  /** What most of the water here is */ wet?: Wet
  signs: Sign[]
  segs: Float32Array
  nameSegs: Float32Array
  names: string[]
  /** CELLS x CELLS raster of what the ground is, see Cell */
  cells: Uint8Array
}

export interface DetailData { placed: Placed[]; marks: Flat; lowMarks: Flat; barriers: Solid; trees: number; lamps: number }

/** Where the current country's pictures are in the texture stacks. */
export interface Atlas {
  surfaces: Record<string, { layer: number; mean: [number, number, number] }>
  openings: Record<string, { layer: number; size: [number, number] }>
}

export type Req =
  | { type: 'init'; tileUrl: string; scale: number; lat: number; /** the country itself, not the one whose looks it borrows */ iso: string; country: Country; atlas: Atlas; left: boolean }
  | { type: 'chunk'; id: string; cx: number; cy: number; small: number[] }
  | { type: 'small'; id: string; cx: number; cy: number; small: number[] }
  | { type: 'detail'; id: string; tx: number; ty: number }

export type Res =
  | { type: 'chunk'; id: string; data: ChunkData }
  | { type: 'small'; id: string; data: SmallWork[] }
  | { type: 'detail'; id: string; data: DetailData }
  | { type: 'error'; id: string; for: 'chunk' | 'small' | 'detail'; message: string; small?: number[] }

export enum Cls { Motorway, Trunk, Primary, Secondary, Tertiary, Minor, Service, Track, Busway, Pedestrian, Cycleway, Footway, Path, Steps }
