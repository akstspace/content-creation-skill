import { expect, test } from 'vitest'
import { LOOKS, hash, makePlots, raise, terrace, type LabAtlas, type Lot } from '../src/lab/plots'
import { skeleton } from '../src/world/details/skeleton'
import { COUNTRIES, HOODS } from '../src/world/looks'
import { REGIONS, withRegion } from '../src/world/looks/regions'
import type { Hood, RoofShape } from '../src/world/looks/types'
import type { Plot } from '../src/world/plot'
import { planRoof } from '../src/world/roofs'
import { FacadeBuilder, inPoly, type Ring } from '../src/world/shapes'

/** Every picture and surface exists here; sizes vary so that windows of all kinds turn up. */
const names = new Proxy({} as LabAtlas['openings'], { get: (_, k) => ({ layer: String(k).length % 24, size: [1 + (String(k).length % 5) * 0.3, String(k).includes('door') ? 2.6 : 1.3 + (String(k).length % 4) * 0.35] }) })
const surfaces = new Proxy({} as LabAtlas['surfaces'], { get: (_, k) => ({ layer: String(k).length % 28, mean: [0.5, 0.4, 0.3] }) })
const atlas: LabAtlas = { surfaces, openings: names }
Object.defineProperty(atlas, 'openings', { value: new Proxy(names, { ownKeys: () => ['any'], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) })

let state = 7
const rnd = () => (state = (state * 16807) % 2147483647) / 2147483647
/** Footprints as they come from the map: boxes, wings, courtyards, stars, circles, slivers. */
function lot(i: number): Lot {
  const w = 3 + rnd() ** 2 * 32, d = 3 + rnd() ** 2 * 26, a = rnd() * 6.28, p = 0.2 + rnd() * 0.6, q = 0.2 + rnd() * 0.6, k = i % 12
  let r: Ring, holes: Ring[] | undefined
  if (k < 4) r = [0, 0, w, rnd() - 0.5, w + rnd() - 0.5, d, rnd() - 0.5, d]
  else if (k === 4) r = [0, 0, w, 0, w, d * p, w * q, d * p, w * q, d, 0, d]
  else if (k === 5) r = [0, 0, w, 0, w, d * p, w * 0.7, d * p, w * 0.7, d, w * 0.3, d, w * 0.3, d * p, 0, d * p]
  else if (k === 6) { r = []; const n = 4 + Math.floor(rnd() * 12); for (let j = 0; j < n; j++) { const s = (j / n) * 6.283, l = 3 + rnd() * 9; r.push(Math.cos(s) * l, Math.sin(s) * l) } }
  else if (k === 7) { r = []; const n = 24 + Math.floor(rnd() * 30); for (let j = 0; j < n; j++) { const s = (j / n) * 6.283; r.push(Math.cos(s) * w, Math.sin(s) * d) } }
  else if (k === 8) { r = [0, 0, w + 6, 0, w + 6, d + 6, 0, d + 6]; holes = [[(w + 6) * 0.3, (d + 6) * 0.3, (w + 6) * 0.3, (d + 6) * 0.7, (w + 6) * 0.7, (d + 6) * 0.7, (w + 6) * 0.7, (d + 6) * 0.3]] }
  else if (k === 9) r = [0, 0, w * p, 0, w * p, 0.4 + rnd(), w, 0.4 + rnd(), w, d, w * q, d + 0.5, 0, d]
  else if (k === 10) r = [0, 0, w, 0, w / 2 + rnd() * 3, d]
  else r = [0, 0, w, 0, w + 0.2, 0.7 + rnd(), 0, 0.7 + rnd()]
  const turn = (g: Ring) => g.map((_, j) => (j % 2 ? g[j - 1] * Math.sin(a) + g[j] * Math.cos(a) : g[j] * Math.cos(a) - g[j + 1] * Math.sin(a)))
  const height = 2.2 + rnd() ** 2 * 30
  return { ring: turn(r), holes: holes?.map(turn), height, seed: rnd(), min: height > 8 && rnd() < 0.1 ? 4 : 0 }
}
/** What must hold for any mesh: finite numbers, unit normals, triangles that face the way they are lit. */
function check(f: FacadeBuilder, p: Plot, what: string) {
  const { position: P, normal: N, facade, index } = f.facades(), reach = p.box.hl + p.box.hw + 12
  for (let i = 0; i < P.length; i += 3) {
    const [x, y, z] = [P[i], P[i + 1], P[i + 2]]
    if (!Number.isFinite(x + y + z)) throw new Error(`${what}: not a number`)
    if (Math.hypot(x - p.box.cx, z - p.box.cz) > reach || y > p.height + Math.max(9, 8 + p.height * 0.2) || y < p.min - 0.6) throw new Error(`${what}: a corner at ${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)} is far off the building`)
  }
  if (!facade.every(Number.isFinite)) throw new Error(`${what}: texture position is not a number`)
  let wrong = 0, where = ''
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]], v = (q: number, k: number) => P[q * 3 + k], n = (k: number) => (N[a * 4 + k] + N[b * 4 + k] + N[c * 4 + k]) / 127
    if (Math.max(a, b, c) * 3 >= P.length) throw new Error(`${what}: index past the end`)
    const ux = v(b, 0) - v(a, 0), uy = v(b, 1) - v(a, 1), uz = v(b, 2) - v(a, 2), wx = v(c, 0) - v(a, 0), wy = v(c, 1) - v(a, 1), wz = v(c, 2) - v(a, 2)
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz)
    // Slivers of a square centimetre have no meaningful direction
    if (l > 3e-4 && (nx * n(0) + ny * n(1) + nz * n(2)) / l < 0.3) { wrong++; if (!where) where = `${l.toFixed(5)} at ${v(a, 1).toFixed(2)}` }
  }
  if (wrong) throw new Error(`${what}: ${wrong} triangles face the wrong way, ${where}`)
}

test('skeleton of a house, a gabled house and a wing', () => {
  const box: Ring = [0, 0, 10, 0, 10, 6, 0, 6]
  expect(skeleton([box], [1, 1, 1, 1])!.map((f) => f.pts.length / 3)).toEqual([4, 3, 4, 3])
  expect(Math.max(...skeleton([box], [1, 0, 1, 0])!.flatMap((f) => f.pts.filter((_, i) => i % 3 === 2)))).toBeCloseTo(3)
  expect(skeleton([[0, 0, 10, 0, 10, 4, 4, 4, 4, 12, 0, 12]], [1, 1, 1, 1, 1, 1])!.length).toBe(6)
})

test('2000 random footprints', () => {
  const keys = Object.keys(LOOKS), shapes: RoofShape[] = ['flat', 'gable', 'hip', 'mansard', 'halfhip', 'shed', 'pagoda', 'dome', 'sawtooth', 'barrel'], time = { ms: 0 }, warm = new FacadeBuilder()
  const count: Record<string, number> = {}, turned: Record<string, number> = {}
  let detail = 0, tris = 0, most = 0, worst = 0, slow = ''
  const bad: string[] = []
  const lots = Array.from({ length: 2000 }, (_, i) => lot(i)), plots: Plot[] = []
  lots.forEach((l, i) => { const key = keys[i % keys.length], [cc, hood] = key.split('-'), look = { ...LOOKS[key] }; if (i % 3) look.shapes = [[shapes[i % 10], 1]]; plots.push(...makePlots([l], cc, (hood && ['old', 'row', 'villa', 'flats'].includes(hood) ? hood : 'works') as Hood, look, atlas, [Math.max(...l.ring.filter((_, k) => k % 2)) + 5])) })
  for (const p of plots.slice(0, 400)) raise(warm, p)
  let f = new FacadeBuilder()
  plots.forEach((p, i) => {
    // As in the app, many buildings share one builder; the check looks at each on its own.
    if (i % 100 === 0) f = new FacadeBuilder()
    const v0 = f.count, i0 = f.i.length, t = time.ms, r = raise(f, p, time), one = new FacadeBuilder(), asked = p.look.shapes[0][0]
    if (p.look.shapes.length === 1 && asked !== r.shape) turned[asked] = (turned[asked] ?? 0) + 1
    count[r.shape] = (count[r.shape] ?? 0) + 1
    if (time.ms - t > worst) { worst = time.ms - t; slow = `${i} ${asked} with ${p.rings.reduce((n, q) => n + q.length / 2, 0)} corners` }
    detail += f.count - v0; tris += (f.i.length - i0) / 3; most = Math.max(most, (f.i.length - i0) / 3)
    if (!(r.eaves > p.min && r.eaves <= p.height + 1e-6)) bad.push(`${i}: eaves at ${r.eaves} of ${p.height}`)
    raise(one, p)
    try { check(one, p, `${i} ${p.code} ${p.hood} ${r.shape}`) } catch (e) { bad.push((e as Error).message) }
  })
  console.log(`built ${JSON.stringify(count)}, asked for but given up ${JSON.stringify(turned)}`)
  console.log(`${(time.ms / 2000).toFixed(3)} ms, worst ${worst.toFixed(1)} ms (${slow}), ${(detail / 2000).toFixed(0)} vertices, ${(tris / 2000).toFixed(0)} triangles, at most ${most}`)
  expect(bad.slice(0, 12)).toEqual([])
  expect(tris / 2000).toBeLessThan(2000)
  expect(most).toBeLessThan(7000)
  // Generous, because other work on the machine counts as well
  expect(time.ms / 2000).toBeLessThan(12)
}, 120_000)

test('every country, region and kind of street', () => {
  // The real tables with the real sizes of their pictures, so that whatever hangs on a name or a place gets built as well.
  const sizes: Record<string, { size?: [number, number] }> = Object.assign({}, ...Object.values(import.meta.glob('../src/textures/*.json', { eager: true, import: 'default' }) as Record<string, object>))
  const ids = new Map<string, number>(), layer = (k: string) => { if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k)! }
  const real: LabAtlas = { surfaces: new Proxy({} as LabAtlas['surfaces'], { get: (_, k) => ({ layer: layer(String(k)), mean: [0.5, 0.4, 0.3] }) }), openings: new Proxy(names, { get: (_, k) => ({ layer: layer(String(k)), size: sizes[String(k)]?.size ?? [1.3, 1.9] }), ownKeys: () => ['any'], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }
  const bad: string[] = [], heavy: string[] = []
  let n = 0, tris = 0
  for (const c of Object.values(COUNTRIES)) for (const r of [null, ...(REGIONS[c.code] ?? [])]) for (const hood of HOODS) {
    const look = (r ? withRegion(c, r) : c).hoods[hood], wide = hood === 'biz' || hood === 'flats' ? 26 : hood === 'works' ? 34 : 10
    for (let k = 0; k < 4; k++) {
      const lots = terrace(4, look, k * 7 + n, { width: [wide * 0.5, wide], depth: [9, hood === 'biz' ? 24 : 13], gap: k % 2 ? 0 : 1.4 })
      if (hood === 'biz' && k > 1) lots.forEach((l, i) => (l.height = 40 + i * 45))
      makePlots(lots, c.code, hood, look, real, [4 + k * 2.5]).forEach((p, i) => {
        const f = new FacadeBuilder()
        raise(f, p)
        n++; tris += f.i.length / 3
        if (f.i.length / 3 > 9000) heavy.push(`${c.code} ${r?.id ?? ''} ${hood} ${p.windowId} ${f.i.length / 3}`)
        try { check(f, p, `${c.code} ${r?.id ?? '-'} ${hood} ${k}.${i} ${p.windowId}`) } catch (e) { bad.push((e as Error).message) }
      })
    }
  }
  console.log(`${n} buildings, ${(tris / n).toFixed(0)} triangles, heavy: ${heavy.slice(0, 9).join(', ')}`)
  expect(bad.slice(0, 40)).toEqual([])
  expect(heavy.length).toBeLessThan(n * 0.01)
}, 240_000)

test('roofs cover the building', () => {
  // Drop points on the plan and look for something above the eaves.
  for (let i = 0; i < 60; i++) {
    const [p] = makePlots([lot(i % 6)], 'de', 'row', { ...LOOKS['de-old'], shapes: [[(['gable', 'hip', 'mansard'] as const)[i % 3], 1]], extras: {} }, atlas, [40]), r = planRoof(p), f = new FacadeBuilder()
    raise(f, p)
    const at = f.facades().position
    let miss = 0, all = 0
    for (let k = 0; k < 40; k++) {
      const x = p.box.cx + (rnd() - 0.5) * p.box.hl * 2, z = p.box.cz + (rnd() - 0.5) * p.box.hl * 2
      if (!inPoly(p.rings, x, z)) continue
      all++
      let hit = false
      for (let t = 0; t < f.i.length && !hit; t += 3) {
        const [a, b, c] = [f.i[t] * 3, f.i[t + 1] * 3, f.i[t + 2] * 3], P = at
        if (Math.max(P[a + 1], P[b + 1], P[c + 1]) < r.eaves - 0.01) continue
        const s = (u: number, v: number) => (P[v] - P[u]) * (z - P[u + 2]) - (P[v + 2] - P[u + 2]) * (x - P[u]), d = s(a, b), e = s(b, c), g = s(c, a)
        hit = (d >= -1e-4 && e >= -1e-4 && g >= -1e-4) || (d <= 1e-4 && e <= 1e-4 && g <= 1e-4)
      }
      if (!hit) miss++
    }
    expect(miss / Math.max(1, all), `lot ${i} ${r.shape}`).toBeLessThan(0.06)
  }
})

test('the same building twice', () => {
  const l = terrace(1, LOOKS['nl-old'], 3, { width: [6, 6], depth: [12, 12] }), a = new FacadeBuilder(), b = new FacadeBuilder()
  raise(a, makePlots(l, 'nl', 'old', LOOKS['nl-old'], atlas, [6])[0]); raise(b, makePlots(l, 'nl', 'old', LOOKS['nl-old'], atlas, [6])[0])
  expect(a.facades().position).toEqual(b.facades().position)
  expect(hash(3, 4)).toBe(hash(3, 4))
})
