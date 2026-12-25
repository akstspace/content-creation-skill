import { expect, it } from 'vitest'
import { depthCell, groundDepthGrid } from '../src/world/ground-depth'

it('keeps depth triangles short near the viewer and covers the full range without gaps', () => {
  const grid = groundDepthGrid(3000), p = grid.getAttribute('position'), ix = grid.getIndex()!
  grid.computeBoundingBox()
  const { min, max } = grid.boundingBox!
  expect(Math.min(-min.x, -min.z, max.x, max.z)).toBeGreaterThanOrEqual(3000)
  let area = 0
  for (let i = 0; i < ix.count; i += 3) {
    const [a, b, c] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]
    const x = (k: number) => p.getX(k) - p.getX(a), z = (k: number) => p.getZ(k) - p.getZ(a)
    const twice = z(b) * x(c) - x(b) * z(c)
    expect(twice).toBeGreaterThan(0)
    area += twice / 2
    if ([a, b, c].some(k => Math.max(Math.abs(p.getX(k)), Math.abs(p.getZ(k))) < 24)) {
      expect(Math.max(Math.hypot(x(b), z(b)), Math.hypot(x(c), z(c)))).toBeLessThanOrEqual(Math.SQRT2 * depthCell)
    }
  }
  expect(area).toEqual((max.x - min.x) * (max.z - min.z))
  grid.dispose()
})
