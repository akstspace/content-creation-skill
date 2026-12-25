// Invented streets for the roof and facade labs and their test. No Three.js here, so it also runs in Node.
import { openingBox, type Plot, type PlotWall } from '../world/plot'
import type { Hood, Look } from '../world/looks/types'
import { NO_BAYS, cleanRing, inPoly, orientedBox, reverseRing, rgb, ringArea, shade, type FacadeBuilder, type RGB, type Ring } from '../world/shapes'
import { Skin } from '../world/shapes'
import { buildRoof, planRoof, type RoofPlan } from '../world/roofs'
import { dress } from '../world/details'

export interface LabAtlas { surfaces: Record<string, { layer: number; mean: RGB }>; openings: Record<string, { layer: number; size: [number, number] }> }
export const hash = (a: number, b = 0) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

const base = { doors: [['door-green', 1]], shops: [['shop-green', 1]], windows: [['sash-8', 1]] } as Pick<Look, 'doors' | 'shops' | 'windows'>
/** Stand-ins until (or unless) src/world/looks has the real thing. */
export const LOOKS: Record<string, Look> = {
  'nl-old': {
    walls: [[{ surface: 'brick-dark' }, 4], [{ surface: 'brick-red', tints: [0x7a3b2c, 0x5e3428, 0x8b4a35] }, 4], [{ surface: 'stucco', tints: [0xd8d2c0, 0xe9e4d6, 0x5b6660] }, 1]],
    windows: [['nl-sash-green', 3], ['nl-cornice', 2], ['sash-8', 2]], doors: [['nl-door-canal', 1]], shops: [['nl-shop-green', 1], ['nl-shop-cafe', 1], ['nl-shop-black', 1]],
    roofs: [[{ surface: 'tiles-clay' }, 3], [{ surface: 'slate' }, 1]], shapes: [['gable', 8], ['flat', 1]], gables: [['neck', 3], ['bell', 3], ['step', 2], ['spout', 2], ['parapet', 4]],
    pitch: 52, storey: 3.3, bay: 1.75, floors: [3, 5], shopOdds: 0.3, extras: { chimney: 0.7, cornice: 0.5, hoist: 0.9, stoop: 0.7, dormer: 0.2, clutter: 0.1, awning: 0.4, boards: 0.3, bands: 0.4 },
  },
  'nl-row': {
    walls: [[{ surface: 'brick-red' }, 1], [{ surface: 'brick-buff' }, 1]], windows: [['nl-picture', 1], ['nl-thirties', 2]], doors: [['nl-door-thirties', 1]], shops: base.shops, roofs: [[{ surface: 'tiles-clay' }, 1]],
    shapes: [['gable', 1]], gables: [['plain', 1]], pitch: 45, storey: 2.8, bay: 2.8, floors: [2, 2], extras: { chimney: 0.8, dormer: 0.6, bay: 0.4, fence: 0.6, solar: 0.4, porch: 0.3 },
  },
  'fr-old': {
    walls: [[{ surface: 'fr-pierre' }, 3], [{ surface: 'limestone' }, 2], [{ surface: 'stucco', tints: [0xe6dcc6] }, 1]], windows: [['fr-haussmann', 3], ['fr-tall-shut', 1]], doors: [['fr-porte-cochere', 1]],
    shops: [['fr-shop-bistro', 1], ['fr-shop-blue', 1], ['fr-shop-bakery', 1]], roofs: [[{ surface: 'slate' }, 3], [{ surface: 'fr-zinc' }, 2]], shapes: [['mansard', 1]], pitch: 40, storey: 3.2, bay: 2.1, floors: [5, 6], shopOdds: 0.7,
    extras: { chimney: 1, dormer: 1, balcony: 1, cornice: 1, bands: 0.9, awning: 0.6, quoins: 0.3, boards: 0.3, clutter: 0.2 },
  },
  'gb-row': {
    walls: [[{ surface: 'gb-stock' }, 3], [{ surface: 'stucco', tints: [0xf0ebdd] }, 1]], windows: [['gb-georgian', 2], ['gb-victorian', 2]], doors: [['gb-door-georgian', 1], ['door-black', 1]], shops: [['gb-shop-victorian', 1]],
    roofs: [[{ surface: 'slate' }, 1]], shapes: [['gable', 3], ['flat', 2]], gables: [['plain', 1]], pitch: 38, storey: 3, bay: 2.2, floors: [2, 4], extras: { chimney: 1, bay: 0.5, cornice: 0.5, bands: 0.5, stoop: 0.8, fence: 0.7, porch: 0.3, dormer: 0.2, quoins: 0.1 },
  },
  'us-row': {
    walls: [[{ surface: 'limestone', tints: [0x6b4335, 0x74493a, 0x5c392d] }, 3], [{ surface: 'brick-red' }, 2]], windows: [['hung-brownstone', 2], ['us-tenement', 1]], doors: [['us-door-brownstone', 1]], shops: [['us-shop-deli', 1]],
    roofs: [[{ surface: 'roof-flat' }, 1]], shapes: [['flat', 1]], pitch: 30, storey: 3.5, bay: 2, floors: [3, 4], shopOdds: 0, extras: { cornice: 1, stoop: 1, bands: 0.5, bay: 0.2, fence: 0.6, chimney: 0.3, fireEscape: 0.1 },
  },
  'us-old': {
    walls: [[{ surface: 'brick-red' }, 3], [{ surface: 'brick-buff' }, 1], [{ surface: 'brick-dark' }, 1]], windows: [['us-tenement', 1], ['hung-stone', 1], ['us-hung-ac', 1]], doors: [['us-door-awning', 1]], shops: [['us-shop-deli', 1], ['us-shop-main', 1]],
    roofs: [[{ surface: 'roof-flat' }, 1]], shapes: [['flat', 1]], pitch: 30, storey: 3.3, bay: 2.1, floors: [5, 7], shopOdds: 0.9, extras: { cornice: 1, fireEscape: 0.8, tank: 0.5, bands: 0.4, ac: 0.4, awning: 0.6, boards: 0.6, clutter: 0.2 },
  },
  'us-villa': {
    walls: [[{ surface: 'us-siding' }, 1]], windows: [['us-shutters', 1], ['us-craftsman', 1]], doors: [['us-door-suburb', 1]], shops: base.shops, roofs: [[{ surface: 'us-shingle' }, 1]], shapes: [['gable', 3], ['hip', 1]], gables: [['plain', 1]],
    pitch: 35, storey: 2.9, bay: 2.6, floors: [1, 2], extras: { porch: 0.7, garage: 0.7, fence: 0.4, chimney: 0.7, dormer: 0.4 },
  },
  'in-row': {
    walls: [[{ surface: 'plaster-worn', tints: [0xe6d3a8, 0xd9a7a0, 0xa9c7b8, 0xf0e6d0, 0xe8b87a, 0xb9c4d6] }, 1]], windows: [['in-box-grille', 2], ['in-tinted', 1], ['in-wood-bars', 1]], doors: [['in-door-gate', 1]], shops: [['in-shop-store', 1], ['in-shop-cloth', 1]],
    roofs: [[{ surface: 'roof-flat' }, 1]], shapes: [['flat', 1]], pitch: 20, storey: 3.1, bay: 2.7, floors: [2, 4], shopOdds: 0.3, extras: { tank: 0.95, solar: 0.4, balcony: 0.8, ac: 0.5, clutter: 0.8, bands: 0.4, fence: 0.7, boards: 0.6, green: 0.4, stoop: 0.3 },
  },
  'jp-row': {
    walls: [[{ surface: 'jp-siding' }, 2], [{ surface: 'stucco', tints: [0xe8e4da, 0xcfc6b4, 0x9a948a] }, 2], [{ surface: 'jp-tile' }, 1]], windows: [['jp-slide', 2], ['jp-shutterbox', 1]], doors: [['jp-door-modern', 1]], shops: [['jp-shop-noodle', 1]],
    roofs: [[{ surface: 'jp-kawara' }, 2], [{ surface: 'slate' }, 1]], shapes: [['gable', 3], ['hip', 2], ['shed', 1], ['flat', 1]], gables: [['plain', 1]], pitch: 24, storey: 2.8, bay: 2.6, floors: [2, 3], extras: { ac: 0.9, balcony: 0.6, clutter: 0.5, garage: 0.3, porch: 0.6, fence: 0.6 },
  },
  'it-old': {
    walls: [[{ surface: 'plaster-worn', tints: [0xd99a5b, 0xcf8552, 0xe3b878, 0xc9704a, 0xe8cfa0] }, 1]], windows: [['it-persiane-open', 2], ['it-palazzo', 1], ['shutter-green', 1]], doors: [['it-portone', 1]], shops: [['it-shop-arch', 1], ['it-shop-bar', 1]],
    roofs: [[{ surface: 'it-coppi' }, 1]], shapes: [['hip', 1]], pitch: 20, storey: 3.5, bay: 2.9, floors: [3, 5], shopOdds: 0.6, extras: { cornice: 0.8, bands: 0.6, quoins: 0.4, balcony: 0.3, awning: 0.4, clutter: 0.5, chimney: 0.6, boards: 0.3, green: 0.2 },
  },
  'de-old': {
    walls: [[{ surface: 'stucco', tints: [0xe7d9b5, 0xd9c7a0, 0xc9d0c0, 0xe2c7b0, 0xefe9dc] }, 1]], windows: [['de-altbau', 1], ['de-altbau-plain', 2]], doors: [['de-door-altbau', 1]], shops: [['de-shop-kneipe', 1], ['de-shop-baker', 1]],
    roofs: [[{ surface: 'tiles-clay' }, 1]], shapes: [['mansard', 1], ['hip', 2]], pitch: 40, storey: 3.5, bay: 2.3, floors: [4, 5], shopOdds: 0.5, extras: { cornice: 1, bands: 0.8, balcony: 0.6, bay: 0.4, dormer: 0.6, chimney: 0.6, quoins: 0.2, awning: 0.3, boards: 0.4 },
  },
  'de-fachwerk': {
    walls: [[{ surface: 'plaster-worn', tints: [0xeee5d0, 0xe6c79a] }, 1]], windows: [['de-fachwerk', 1]], doors: [['door-wood', 1]], shops: [['de-shop-kneipe', 1]], roofs: [[{ surface: 'tiles-clay' }, 1]], shapes: [['gable', 2], ['halfhip', 1]], gables: [['timber', 1]],
    pitch: 52, storey: 2.7, bay: 1.9, floors: [2, 3], extras: { timber: 1, chimney: 0.6, green: 0.9, dormer: 0.3 },
  },
  'tr-old': {
    walls: [[{ surface: 'stucco', tints: [0xe2cfa8, 0xd9b48f, 0xc9b9a8, 0xefe4cc] }, 2], [{ surface: 'tr-ahsap', tints: [0x7a5238, 0xb7a48a, 0x9b3f30] }, 1]], windows: [['tr-pera', 1], ['tr-ottoman', 1], ['tr-pvc', 1]], doors: [['tr-door-old', 1]], shops: [['tr-shop-bakkal', 1], ['tr-shop-old', 1]],
    roofs: [[{ surface: 'tiles-clay' }, 1]], shapes: [['hip', 2], ['flat', 1]], pitch: 22, storey: 3.1, bay: 2, floors: [3, 6], shopOdds: 0.6, extras: { bay: 0.7, balcony: 0.3, cornice: 0.6, ac: 0.4, clutter: 0.7, awning: 0.5, boards: 0.7, chimney: 0.4, solar: 0.3 },
  },
  'cn-old': {
    walls: [[{ surface: 'cn-greybrick' }, 2], [{ surface: 'stucco', tints: [0xe9e4d6] }, 1]], windows: [['cn-lattice', 1], ['cn-shikumen', 1]], doors: [['cn-door-shikumen', 1], ['cn-door-red', 1]], shops: [['cn-shop-red', 1], ['cn-shop-old', 1]],
    roofs: [[{ surface: 'cn-wa' }, 1]], shapes: [['pagoda', 1], ['gable', 2]], gables: [['parapet', 1], ['plain', 2]], pitch: 32, storey: 3.1, bay: 2.6, floors: [2, 3], shopOdds: 0.5, extras: { boards: 0.8, clutter: 0.6, ac: 0.6 },
  },
  'cn-flats': {
    walls: [[{ surface: 'cn-tile', tints: [0xd9cbb8, 0xc7bfb2] }, 1]], windows: [['cn-highrise', 1], ['cn-cage', 1]], doors: [['cn-door-unit', 1]], shops: [['cn-shop-red', 1]], roofs: [[{ surface: 'roof-flat' }, 1]], shapes: [['flat', 1]], pitch: 20, storey: 2.9, bay: 2.8, floors: [6, 18],
    shopOdds: 0.5, extras: { ac: 0.9, balcony: 0.6, clutter: 0.7, solar: 0.7, tank: 0.3, boards: 0.5 },
  },
  'works': {
    walls: [[{ surface: 'brick-red' }, 1], [{ surface: 'concrete' }, 1]], windows: [['loft-steel', 1]], doors: [['door-white', 1]], shops: base.shops, roofs: [[{ surface: 'metal-painted' }, 1]], shapes: [['sawtooth', 1], ['barrel', 1], ['shed', 1], ['flat', 1]], pitch: 20, storey: 4, bay: 3, floors: [1, 2], extras: {},
  },
}

export interface Lot { ring: Ring; holes?: Ring[]; height: number; seed: number; min?: number }
const pick = <T,>(l: [T, number][], r: number) => { let s = 0; for (const [, w] of l) s += w; for (const [v, w] of l) if ((r -= w / s) <= 0) return v; return l[0][0] }

/** The same preparation as in build.ts, with streets given as z lines. */
export function makePlots(lots: Lot[], code: string, hood: Hood, look: Look, atlas: LabAtlas, streets: number[]): Plot[] {
  const rings = lots.map((l) => [l.ring, ...(l.holes ?? [])].map((r, i) => { const m = cleanRing(r); return ringArea(m) > 0 === (i === 0) ? m : reverseRing(m) }))
  return lots.map((lot, n) => {
    const mine = rings[n], area = Math.abs(ringArea(mine[0])), box = orientedBox(mine[0]), rand = (k: number) => hash(Math.floor(lot.seed * 1e6) + k * 7919, n * 0 + 100 + k), walls: PlotWall[] = []
    for (const r of mine) for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length, ax = r[i], az = r[i + 1], bx = r[j], bz = r[j + 1], l = Math.hypot(bx - ax, bz - az) || 1e-6, nx = (bz - az) / l, nz = -(bx - ax) / l, mx = (ax + bx) / 2, mz = (az + bz) / 2
      const party = l > 1.2 && [0.25, 0.5, 0.75].filter((k) => rings.some((o, q) => q !== n && inPoly(o, ax + (bx - ax) * k + nx * 0.45, az + (bz - az) * k + nz * 0.45))).length >= 2
      let street = Infinity
      if (!party && l > 1.2) for (const z of streets) { const d = Math.abs(z - mz); if (d < 26 && ((z - mz) * nz) / (d || 1) > 0.5) street = Math.min(street, d) }
      void mx
      walls.push({ ax, az, bx, bz, l, nx, nz, street, party })
    }
    const shop = area > 34 && !lot.min && rand(3) < (look.shopOdds ?? 0), windowId = pick(look.windows, rand(4)), doorId = pick(look.doors, rand(5)), shopId = pick(look.shops, rand(6)), W = pick(look.walls, rand(7)), R = pick(look.roofs, rand(9))
    const s = (c: typeof W, r: number) => { const a = atlas.surfaces[c.surface] ?? atlas.surfaces.stucco; return { surface: a.layer, color: shade(c.tints ? rgb(c.tints[Math.floor(r * c.tints.length) % c.tints.length]) : a.mean, 0.9 + ((r * 17.3) % 1) * 0.2) } }
    const spare = Object.values(atlas.openings)[0], open = (k: string) => atlas.openings[k] ?? spare, win = open(windowId), office = win.size[0] > 2.9, shed = area < 34 || lot.height < 2.9
    const main = walls.reduce<PlotWall | null>((m, e) => (e.street < 26 && e.l > 2 && (!m || e.l - e.street * 0.35 > m.l - m.street * 0.35) ? e : m), null)
    const plan: Plot['plan'] = (len, h, w) => {
      const facing = !!w && w.street < 26
      if (shed || w?.party || len < 1.5) return NO_BAYS
      const ground = shop && facing && len > 2.6 && h > 4 ? 3.6 : 0, floors = Math.max(1, Math.round((h - ground) / (office ? 3.7 : look.storey))), pitch = office ? win.size[0] : Math.max(win.size[0] + 0.35, look.bay) * (facing ? 1 : 1.35)
      const bays = office ? Math.max(1, Math.round(len / pitch)) : Math.floor((len - 0.4) / pitch + 0.3), front = main && w && w.ax === main.ax && w.az === main.az
      return { bays, floors, ground, doorAt: front && !ground && bays ? Math.floor(rand(11) * Math.min(bays, 3)) : -1, open: win.layer, door: open(doorId).layer, shop: open(shopId).layer }
    }
    return {
      rings: mine, walls, box, boxy: mine.length === 1 && mine[0].length <= 24 && area / box.area > 0.8, area, min: lot.min ?? 0, height: lot.height, code, hood, look, rand, seed: lot.seed, wall: s(W, rand(8)), roof: s(R, rand(10)),
      surface: (k) => atlas.surfaces[k]?.layer ?? -1, opening: (k) => atlas.openings[k]?.layer ?? -1, openingSize: (k) => open(k).size, shop, windowId, kind: shed ? -1 : (office ? 1 : 0) + (shop ? 2 : 0), plan,
    }
  })
}

/** Walls up to the eaves the way build.ts makes them, then the roof and the details. */
export function raise(f: FacadeBuilder, p: Plot, time?: { ms: number }): RoofPlan {
  let t = performance.now()
  const r = planRoof(p), eaves = Math.max(p.min + 0.3, r.eaves)
  if (time) time.ms += performance.now() - t
  const runs = new Map(r.sides.map((s) => [s.wall, s]))
  for (const w of p.walls) {
    const s = runs.get(w)
    if (!s) continue
    const b = p.kind < 0 ? NO_BAYS : p.plan(s.run.len, eaves - p.min, { ...w, l: s.run.len, street: s.run.street, party: s.run.party })
    f.windows(w.ax, w.az, w.bx, w.bz, p.min, eaves, p.wall.color, p.kind < 0 ? Skin.Wall : b.ground ? p.kind : p.kind & 1, p.seed, p.wall.surface, b, s.u - s.l, s.run.len)
  }
  t = performance.now()
  buildRoof(f, p, r)
  dress(f, p, r)
  if (time) time.ms += performance.now() - t
  return r
}
export { openingBox }

/** Lots side by side along x with their fronts on z = z0, facing +z. */
export function terrace(n: number, look: Look, seed: number, o: { width: [number, number]; depth: [number, number]; gap?: number; skew?: number; x0?: number; z0?: number; flip?: boolean; plan?: string; extra?: number }): Lot[] {
  const out: Lot[] = []
  let x = o.x0 ?? 0
  for (let i = 0; i < n; i++) {
    const r = (k: number) => hash(seed * 1000 + i * 31, k), w = o.width[0] + r(1) * (o.width[1] - o.width[0]), d = o.depth[0] + r(2) * (o.depth[1] - o.depth[0]), sk = (o.skew ?? 0) * (r(3) - 0.5), z0 = o.z0 ?? 0, s = o.flip ? -1 : 1
    const Z = (v: number) => z0 - s * v
    let ring: Ring = [x, Z(0), x + w, Z(sk), x + w, Z(d), x, Z(d)]
    if (o.plan === 'L') ring = [x, Z(0), x + w, Z(0), x + w, Z(d), x + w * 0.45, Z(d), x + w * 0.45, Z(d * 0.5), x, Z(d * 0.5)]
    if (o.plan === 'T') ring = [x, Z(0), x + w, Z(0), x + w, Z(d * 0.5), x + w * 0.7, Z(d * 0.5), x + w * 0.7, Z(d), x + w * 0.3, Z(d), x + w * 0.3, Z(d * 0.5), x, Z(d * 0.5)]
    if (o.plan === 'notch') ring = [x, Z(0), x + w * 0.6, Z(0), x + w * 0.6, Z(0.9), x + w, Z(0.9), x + w, Z(d), x, Z(d)]
    if (o.plan === 'round') { ring = []; for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.28318; ring.push(x + w / 2 + (Math.cos(a) * w) / 2, Z(d / 2) + (Math.sin(a) * d) / 2) } }
    if (o.plan === 'bow') { ring = []; for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; ring.push(x + w / 2 - (Math.cos(a) * w) / 2, Z(2.4 - Math.sin(a) * 2.4)) } ring.push(x + w, Z(d), x, Z(d)) }
    const floors = look.floors[0] + Math.floor(r(4) * (look.floors[1] - look.floors[0] + 0.99))
    out.push({ ring, height: floors * look.storey + (o.extra ?? 1.6) + r(5) * 1.4, seed: r(6) * 0.98 + 0.01, holes: o.plan === 'court' ? [[x + w * 0.3, Z(d * 0.35), x + w * 0.7, Z(d * 0.35), x + w * 0.7, Z(d * 0.7), x + w * 0.3, Z(d * 0.7)]] : undefined })
    x += w + (o.gap ?? 0)
  }
  return out
}
