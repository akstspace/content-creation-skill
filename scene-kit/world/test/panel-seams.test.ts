import { expect, test } from 'vitest'
import type { P, Tri } from '../src/meshes/vehicles/form'
import { refinePanel, seam, STRIP } from '../src/meshes/vehicles/shell'

const point = (y: number, z: number): P => ({ x: 1, y, z, nx: 1, ny: 0, nz: 0, a: y, b: z })
const body = (x: number) => x - 1
const flap = (p: P) => (p.z ** 4 + p.y ** 4) ** .25 - .072

test('a small fuel door entirely between coarse vertices still gets a continuous panel cut', () => {
  const a = point(-.1,-.1), b = point(.1,-.1), c = point(.1,.1), d = point(-.1,.1)
  const sheet: Tri[] = [[a,b,c], [a,c,d]]
  expect(sheet.flat().every(p => flap(p) > STRIP)).toBe(true)
  const refined = refinePanel(sheet, flap, body)
  const corners = new Set(refined.flat().filter(p => p.y === 0 && p.z === 0))
  expect(corners.size).toBe(1)
  const strip = seam(refined, flap, body).filter(t => t.every(p => p.t !== undefined))
  expect(strip.length).toBeGreaterThan(8)
  for (const signY of [-1,1]) for (const signZ of [-1,1]) {
    expect(strip.some(t => t.every(p => p.y * signY >= 0 && p.z * signZ >= 0))).toBe(true)
  }
  for (const t of strip) for (const [i,p] of t.entries()) {
    const q = t[(i+1)%3]
    expect(Math.abs(flap(point((p.y+q.y)/2,(p.z+q.z)/2)) - (flap(p)+flap(q))/2)).toBeLessThan(.002)
  }
})

test('planar straight door lines retain the original triangles', () => {
  const tri: Tri = [point(0,-.4), point(.4,.1), point(-.4,.1)]
  expect(refinePanel([tri], p => p.z, body)).toEqual([tri])
})
