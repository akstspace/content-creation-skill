import { BufferGeometry, Float32BufferAttribute } from 'three'

/** A continuous, camera-relative depth surface. Keep the inner grid aligned
 * to world coordinates as the camera moves across a cell boundary. */
export const depthCell = 8
export function groundDepthGrid(radius: number) {
  const positive = [depthCell, 2 * depthCell, 3 * depthCell, 4 * depthCell]
  while (positive[positive.length - 1] < radius) positive.push(positive[positive.length - 1] * 2)
  const axis = [...positive.map(x => -x).reverse(), 0, ...positive]
  const positions: number[] = [], indices: number[] = [], n = axis.length
  for (const z of axis) for (const x of axis) positions.push(x, 0, z)
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i
    indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  return g
}
