import { describe, expect, it } from 'vitest'
import { compose, HEADS } from '../src/people/wardrobe'
import { EYE_ROW, HEAD_ROWS, MOUTH_ROW, mouthMorph, partOf, shape, triangles, uvs, VERTS } from '../src/people/shape'

const names = `man-shirt man-suit man-coat man-hoodie man-polo man-tourist man-worker man-kurta man-casual woman-trench woman-dress woman-jogger woman-elder woman-blazer woman-hijab woman-denim woman-sari woman-kurti monk beard shorn`.split(' ')
const head = partOf('head'), uv = uvs()
describe('portrait compatibility', () => {
  it('keeps every existing face id', () => expect(Object.keys(HEADS)).toEqual(expect.arrayContaining(names)))
  it.each(names)('%s has a finite head, a closed seam and a stable collar attachment', name => {
    const b = compose({ head: name, wear: HEADS[name].sex === 'f' ? 'woman-jogger' : 'man-casual', face: 3 })
    const { position, normal, weight, open } = shape(b)
    for (const data of [position, normal, weight]) expect(data.every(Number.isFinite)).toBe(true)
    for (let r = 0; r < head.rows; r++) {
      const l = 3 * (head.at + r * head.cols), h = l + 3 * (head.cols - 1)
      for (let j = 0; j < 3; j++) expect(Math.abs(position[l+j] - position[h+j])).toBeLessThan(.0001)
    }
    for (let c = 0; c < head.cols; c++) expect(weight[(head.at + (head.rows-1)*head.cols+c)*4+1]).toBe(0)
    const centre = (row: number) => head.at + head.cols * head.vs.findIndex(v => Math.abs(v*(HEAD_ROWS-1)-row) < 1e-5) + (head.cols-1)/2
    expect(uv[centre(EYE_ROW)*2+1]).toBeCloseTo(b.eye[1], 3)
    expect(position[centre(MOUTH_ROW)*3+1]).toBeCloseTo(b.face[5], 5)
    // Sample the front of the throat at the actual height of the exposed
    // collar. Check shading across the two charts and movement during speech.
    const torso = partOf('torso'), rim = torso.at + 2 * torso.cols + (torso.cols - 1) / 2
    const lower = centre(HEAD_ROWS - 2), upper = lower - head.cols
    const y = (i: number) => position[3*i+1]
    const t = (y(upper) - y(rim)) / (y(upper) - y(lower))
    expect(t).toBeGreaterThan(0); expect(t).toBeLessThan(1)
    for (let j = 0; j < 3; j++) {
      const n = (1-t)*normal[3*upper+j] + t*normal[3*lower+j]
      expect(Math.abs(n - normal[3*rim+j])).toBeLessThan(.025)
    }
    expect(Math.abs((1-t)*open[upper] + t*open[lower] - open[rim])).toBeLessThan(.015)
    expect(weight[4*upper]).toBe(1); expect(weight[4*rim+1]).toBe(1)
    expect(mouthMorph(HEAD_ROWS - 3, (head.cols - 1) / 2).slice(2).every(v => v === 0)).toBe(true)
  })
  it.each(['near','mid','far'] as const)('uses valid vertices at %s distance', level => {
    const indices = triangles(level)
    expect(indices.every(i => Number.isInteger(i) && i >= 0 && i < VERTS)).toBe(true)
  })
})
