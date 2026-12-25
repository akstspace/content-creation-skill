import { expect, test } from 'vitest'
import { LANDMARKS, marksOn } from '../src/world/landmarks'

const tileOf = (lat: number, lon: number) => { const n = 2 ** 14; return [((lon + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n] }

test('every landmark clears its own ground and nothing far away', () => {
  for (const [id, l] of Object.entries(LANDMARKS)) {
    const [x, y] = tileOf(l.at[0], l.at[1]), tx = Math.floor(x), ty = Math.floor(y), px = (x - tx) * 4096, py = (y - ty) * 4096, marks = marksOn(tx, ty, 4096)
    expect(marks.some((q) => q.clears(px, py)), id).toBe(true)
    const mine = marks.filter((q) => Math.hypot(q.x - px, q.y - py) < 1)
    expect(mine, id).toHaveLength(1); expect(mine[0].clears(px + 4000, py), id).toBe(false)
    expect(l.solid?.length, id).toBeGreaterThan(0)
  }
})

test('turning goes clockwise from north', () => {
  // The hall of the great temple of Thanjavur lies in front of its tower, to the east-north-east.
  const l = LANDMARKS['brihadisvara-temple'], [x, y] = tileOf(l.at[0], l.at[1]), q = marksOn(Math.floor(x), Math.floor(y), 4096)[0], m = (40075016.7 * Math.cos((l.at[0] * Math.PI) / 180)) / 2 ** 14 / 4096
  expect(q.clears(q.x + 55 / m, q.y - 20 / m)).toBe(true); expect(q.clears(q.x - 55 / m, q.y + 20 / m)).toBe(false)
})
