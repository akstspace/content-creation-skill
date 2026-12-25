import { describe, expect, it } from 'vitest'
import { Sight, reach, type Walls } from '../src/world/sight'

/** Houses as boxes: x0, z0, x1, z1, height. Walls run so that the outside is on the side sight.ts expects. */
const town = (boxes: number[][]): Walls[] => [{ x: 0, z: 0, size: 400, walls: new Float32Array(boxes.flatMap(([a, b, c, d, h]) => [a, b, a, d, h, a, d, c, d, h, c, d, c, b, h, c, b, a, b, h])) }]
let seed = 5
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

describe('what can be seen', () => {
  it('hides what is behind a house and lower, and nothing else', () => {
    const s = new Sight(), t = town([[90, 60, 110, 70, 12]])
    s.update(100, 1.6, 100, t, 1)
    expect(s.hidesAt(100, 40, 1, 3)).toBe(true); expect(s.hides(95, 30, 105, 40, 6)).toBe(true)
    expect(s.hidesAt(100, 40, 1, 40)).toBe(false) // a tower rises above it
    expect(s.hidesAt(100, 80, 1, 3)).toBe(false) // in front
    expect(s.hidesAt(140, 40, 1, 3)).toBe(false) // beside
    expect(s.hidesAt(100, 160, 1, 3)).toBe(false) // behind the viewer
    s.update(100, 40, 100, t, 1)
    expect(s.hidesAt(100, 30, 1, 3)).toBe(false) // seen from above
  })
  it('never hides anything a ray can reach, in a random town', () => {
    const boxes = Array.from({ length: 140 }, () => { const x = 20 + rnd() * 340, z = 20 + rnd() * 340, w = 6 + rnd() * 22, d = 6 + rnd() * 22; return [x, z, x + w, z + d, 4 + rnd() * 22] }), t = town(boxes), s = new Sight()
    let hidden = 0, asked = 0
    for (let e = 0; e < 12; e++) {
      let ex = 0, ez = 0
      do { ex = 60 + rnd() * 280; ez = 60 + rnd() * 280 } while (boxes.some(([a, b, c, d]) => ex > a - 1 && ex < c + 1 && ez > b - 1 && ez < d + 1))
      s.update(ex, 1.6, ez, t, 1)
      for (let i = 0; i < 400; i++) {
        const x = rnd() * 400, z = rnd() * 400, r = 0.3 + rnd() * 4, top = 1 + rnd() * 14
        asked++
        if (!s.hidesAt(x, z, r, top)) continue
        hidden++
        // Rays from anywhere within a step of the eye to many points of it must all end at a wall.
        for (let k = 0; k < 24; k++) {
          const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r, tx = x + Math.cos(a) * q, tz = z + Math.sin(a) * q, b = rnd() * 6.283, jx = ex + Math.cos(b) * 0.3, jz = ez + Math.sin(b) * 0.3
          expect(reach(t, jx, 1.6, jz, tx, rnd() * top, tz), `${e} ${i}`).toBeLessThan(1)
        }
      }
    }
    expect(hidden / asked).toBeGreaterThan(0.35)
  })
  it('is quick', () => {
    const t = town(Array.from({ length: 4000 }, () => { const x = rnd() * 390, z = rnd() * 390; return [x, z, x + 8, z + 9, 9] })), s = new Sight(), ms: number[] = []
    for (let i = 0; i < 30; i++) { const a = performance.now(); s.update(200 + i, 1.6, 200, t, 1); ms.push(performance.now() - a) }
    expect(ms.sort((a, b) => a - b)[15]).toBeLessThan(12)
  })
})
