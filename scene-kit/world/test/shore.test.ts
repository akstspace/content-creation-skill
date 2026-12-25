import { describe, expect, it } from 'vitest'
import { QUAY, boat, size, variants } from '../src/meshes/boats'
import { BOATS } from '../src/meshes/ids'
import { SURFACES } from '../src/textures/surfaces'
import { LAYER, buildShore, type Edge } from '../src/world/shore'

/** Outline of a pool, x z x z, with the edges facing inwards. */
function pool(ring: number[], out = false): Edge[] {
  let area = 0
  for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; area += ring[i] * ring[j + 1] - ring[j] * ring[i + 1] }
  const s = (area > 0 ? -1 : 1) * (out ? -1 : 1)
  return Array.from({ length: ring.length / 2 }, (_, k) => {
    const i = k * 2, j = (i + 2) % ring.length, [ax, az, bx, bz] = [ring[i], ring[i + 1], ring[j], ring[j + 1]], l = Math.hypot(bx - ax, bz - az)
    return { ax, az, bx, bz, nx: ((bz - az) / l) * s, nz: (-(bx - ax) / l) * s }
  })
}
const round = (n: number, r: number) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r]).flat()
const metres = (e: Edge[]) => e.reduce((a, q) => a + Math.hypot(q.bx - q.ax, q.bz - q.az), 0)
const inside = (x: number, z: number) => Math.abs(x) < 60 && Math.abs(z) < 8
const canal = [-60, -8, 60, -8, 60, 8, -60, 8]

type Mesh = ReturnType<typeof buildShore>['quay']
/** Share of triangles that do not face the way their normals point. Leaves are left out: they curl, and are seen from both sides. */
function facing(q: Mesh) {
  let wrong = 0
  for (let i = 0; i < q.index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => q.index[i + k] * 3), p = q.position
    if (q.surf[(a / 3) * 4] < 0 && q.color[a + 1] > 0.036) continue
    const u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k])
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const m = [0, 1, 2].map((k) => q.normal[a + k] + q.normal[b + k] + q.normal[c + k])
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < -1e-7) wrong++
  }
  return wrong / (q.index.length / 3)
}

describe('shore', () => {
  it('uses the right surface layers', () => {
    expect(SURFACES[LAYER.quay]).toBe('quay'); expect(SURFACES[LAYER.earth]).toBe('earth'); expect(SURFACES[LAYER.wood]).toBe('wood')
    expect(SURFACES[LAYER.limestone]).toBe('limestone'); expect(SURFACES[LAYER.concrete]).toBe('concrete'); expect(SURFACES[LAYER.rust]).toBe('rust'); expect(SURFACES[LAYER.granite]).toBe('asphalt-old')
  })

  it('stays within 25 triangles per metre on average', () => {
    for (const natural of [false, true]) {
      const e = pool(canal), n = Array.from({ length: 24 }, (_, seed) => buildShore(e, { seed: seed / 24, natural, inWater: inside }).quay.index.length / 3 / metres(e))
      expect(n.reduce((a, b) => a + b) / n.length).toBeLessThan(25)
      expect(new Set(n).size).toBeGreaterThan(5) // fractions make different shores too
    }
  }, 60000)

  it('is sound', () => {
    for (const natural of [false, true]) for (const [ring, water] of [[canal, inside], [round(60, 20), (x: number, z: number) => Math.hypot(x, z) < 20]] as const) {
      const e = pool(ring), { quay: q, lap } = buildShore(e, { seed: 3, natural, inWater: water }), n = q.position.length / 3
      expect(q.index.length / 3 / metres(e)).toBeGreaterThan(5)
      expect(q.normal.length).toBe(n * 3); expect(q.color.length).toBe(n * 3); expect(q.surf.length).toBe(n * 4)
      expect(Math.max(...q.index)).toBeLessThan(n)
      for (const a of [q.position, q.normal, q.color, q.surf, lap.position, lap.uv]) expect(a.every(Number.isFinite)).toBe(true)
      expect(facing(q)).toBeLessThan(0.002)
      expect(lap.index.length).toBeGreaterThan(0)
      expect(Math.max(...q.position.filter((_, i) => i % 3 === 1))).toBeLessThan(natural ? 0.75 : 0.14) // reeds stand higher than any stone
    }
  })

  it('keeps close to the edge, on whichever side the water is and in whatever direction the edge runs', () => {
    for (const back of [false, true]) {
      const e: Edge = back ? { ax: 30, az: 0, bx: 0, bz: 0, nx: 0, nz: 1 } : { ax: 0, az: 0, bx: 30, bz: 0, nx: 0, nz: 1 }
      const { quay: q, lap } = buildShore([e], { seed: 1, natural: false, inWater: (_, z) => z > 0 })
      const z = q.position.filter((_, i) => i % 3 === 2)
      expect(Math.min(...z)).toBeGreaterThan(-0.5); expect(Math.max(...z)).toBeLessThan(0.45)
      expect(Math.min(...lap.position.filter((_, i) => i % 3 === 2))).toBeGreaterThanOrEqual(0)
    }
  })

  it('lets nothing stick out of the ground under a bridge', () => {
    const { quay: q } = buildShore(pool(canal), { seed: 5, natural: false, inWater: inside, covered: (x) => Math.abs(x) < 12 })
    for (let i = 0; i < q.position.length; i += 3) if (Math.abs(q.position[i]) < 9) expect(q.position[i + 1]).toBeLessThanOrEqual(0)
  })

  it('builds sound walls and bridges in every style', () => {
    const deck: Edge[] = [], long = 14
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) deck.push({ ax: 4 * s, az: -7 + i * 2, bx: 4 * s, bz: -5 + i * 2, nx: s, nz: 0 })
    for (const style of ['brick', 'ashlar', 'rubble', 'concrete'] as const) for (const parapet of [false, true]) {
      const o = { seed: 2, natural: false, inWater: inside, style, parapet, covered: (x: number, z: number) => Math.abs(x) < 4 && Math.abs(z) < 9 }
      const plain = buildShore(pool(canal), o).quay, all = buildShore(pool(canal), { ...o, spans: deck }).quay
      expect(plain.index.length / 3 / metres(pool(canal))).toBeLessThan(45)
      expect(facing(all)).toBeLessThan(0.002)
      expect(all.position.every(Number.isFinite)).toBe(true)
      expect((all.index.length - plain.index.length) / 3 / (2 * long)).toBeLessThan(75)
      expect(Math.max(...all.position.filter((_, i) => i % 3 === 1))).toBeCloseTo(parapet ? 1.045 : 0.1, 1)
    }
  })

  it('gives the same shore for the same seed', () => {
    const o = { seed: 9, natural: false, inWater: inside }
    expect(buildShore(pool(canal), o).quay.position).toEqual(buildShore(pool(canal), o).quay.position)
  })
})

describe('boats', () => {
  it.each([...BOATS])('%s fits its berth and its budget in every shape', (id) => {
    const { length, width } = size(id)
    for (let v = 0; v < variants(id); v++) {
      const b = boat(id, v), n = (g: typeof b.near) => g.index!.count / 3
      expect(n(b.near)).toBeLessThan(40000); expect(n(b.mid!)).toBeLessThan(6000); expect(n(b.far)).toBeLessThanOrEqual(500)
      for (const g of [b.near, b.mid!, b.far]) {
        const p = g.attributes.position.array, tide = g.attributes.tide
        let over = 0
        for (let i = 0; i < p.length; i += 3) { if (!Number.isFinite(p[i] + p[i + 1] + p[i + 2])) over++; /* nothing reaches into the quay below its edge */ if (p[i] > width / 2 + QUAY.gap && p[i + 1] < QUAY.top - 0.12) over++ }
        expect(over).toBe(0)
        // What is tied to the quay keeps still, the hull rocks.
        for (let i = 0; i < p.length; i += 3) if (p[i] > width / 2 + QUAY.gap) expect(tide.getX(i / 3)).toBe(0)
      }
      expect(b.far.boundingBox!.max.z - b.far.boundingBox!.min.z).toBeGreaterThan(length * 0.85)
    }
  }, 60000)
})
