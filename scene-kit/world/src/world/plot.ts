import type { Bays, RGB, Ring } from './shapes'
import type { Hood, Look } from './looks/types'

export interface PlotWall {
  ax: number; az: number; bx: number; bz: number
  /** length and outward direction */ l: number; nx: number; nz: number
  /** metres from the wall to the nearest street in front of it, Infinity when it does not face one */ street: number
  /** another building stands right against it */ party: boolean
}

/** Everything known about one building before it is built. Coordinates are chunk-local metres, y up, ground at 0. */
export interface Plot {
  /** Outline first, then courtyards. Outline runs so that the outside is on the left when y points at you. */
  rings: Ring[]
  walls: PlotWall[]
  /** Best-fitting rectangle: centre, direction of the long side, half length, half width */
  box: { cx: number; cz: number; ux: number; uz: number; hl: number; hw: number; area: number }
  /** True when the outline is close enough to `box` for a shaped roof */ boxy: boolean
  area: number
  /** Bottom (above 0 for parts that hang over a passage) and total height including the roof */ min: number; height: number
  code: string; iso?: string; hood: Hood; look: Look
  addSign?(s: import('./types').Sign): void
  /** Repeatable random numbers 0..1 for this building; use a different k for every decision */ rand(k: number): number
  seed: number
  wall: { surface: number; color: RGB }
  roof: { surface: number; color: RGB }
  /** Looks up layers by name; -1 when it is not loaded */
  surface(name: string): number; opening(name: string): number
  /** Real width and height of an opening in metres */
  openingSize(name: string): [number, number]
  /** Has a shop on the ground floor */ shop: boolean
  windowId: string
  /** 0 homes, 1 offices; +2 with shops on the ground floor */ kind: number
  /**
   * How a run of wall of this length and height is divided. Windows sit in the middle of `len / bays`, storeys are
   * `(height - ground) / floors` high, so balconies and awnings can line up with them. See `openingBox`.
   */
  plan(len: number, height: number, wall?: PlotWall): Bays
}

/** How far windows sit back from the face of the wall, by country and by what the wall is made of; for Bays.reveal and the shader. */
const REVEAL: Record<string, number> = { nl: 0.11, gb: 0.12, us: 0.1, fr: 0.2, de: 0.15, it: 0.22, es: 0.22, gr: 0.16, tr: 0.13, in: 0.12, jp: 0.05, cn: 0.12, th: 0.1, br: 0.14, mx: 0.18, ae: 0.18 }
export function revealOf(p: Plot): number {
  const r = REVEAL[p.code] ?? 0.13, on = (...n: string[]) => n.some((k) => p.wall.surface === p.surface(k))
  // Boards hang on a frame that is hardly thicker than the window; mud, rubble and old palaces have deep holes.
  if (on('wood', 'us-siding', 'us-ne-shingle', 'us-so-boards', 'nl-zaanhout', 'tr-ahsap', 'jp-siding', 'jp-yakisugi', 'jp-ribmetal', 'metal-painted', 'th-teakwall')) return 0.045
  if (on('us-adobe', 'gr-asvesti', 'it-tufo', 'nl-mergel', 'ae-gypsum', 'fr-granit', 'es-granito', 'gb-cotswold', 'mx-chukum')) return Math.max(r, 0.24)
  return p.hood === 'old' ? r * 1.1 : p.hood === 'works' || p.hood === 'biz' ? Math.min(r, 0.12) : r
}

/** Where the window sits inside its cell; must match the shader in facade.ts. Returns centre height above the storey floor, width and height. */
export function openingBox(size: [number, number], bay: number, storey: number) {
  const k = Math.min(1, (bay - 0.24) / size[0], (storey - 0.3) / size[1]), w = size[0] * k, h = size[1] * k
  const free = storey - h, sill = size[1] > 1.95 ? Math.min(0.1, free * 0.4) : free * 0.6
  return { y: sill + h / 2, w, h }
}
