import { expect, it } from 'vitest'
import { CHIN_ROW, HEAD, HEAD_ROWS, headRows, partOf, shape } from '../src/people/shape'
import { compose } from '../src/people/wardrobe'

const grid = partOf('head')
const offset = (row: number, col: number) => 3 * (grid.at + row * grid.cols + (grid.cols - 1) / 2 + col)

it.each(['man-coat', 'man-tourist', 'man-worker'])('%s keeps a full forehead under the peak', head => {
  const body = compose({ head, wear: 'man-casual' })
  const rows = headRows(body), brow = HEAD.up, [, underside] = body.brim!
  expect(rows[brow]).toBeCloseTo(body.face[2], 6)
  const skin = rows.findIndex(y => y < underside)
  const { position } = shape(body)
  // Compare the same column at the outer brow and just under the hat.
  const width = (row: number) => position[offset(row, 23)]
  expect(Math.abs(width(skin) - width(brow))).toBeLessThan(.006)
  expect(position[offset(skin, 0) + 2] - position[offset(skin - 1, 0) + 2]).toBeGreaterThan(.015)
})

it.each(['woman-elder', 'woman-blazer'])('%s carries curl volume over the crown', head => {
  const { position } = shape(compose({ head, wear: 'woman-jogger' }))
  // About 13 mm below the very top, still rounded in three-quarter view.
  expect(position[offset(5, 27)]).toBeGreaterThan(.034)
})

it.each(['woman-dress', 'woman-jogger', 'woman-sari'])('%s ties the bun into the finished scalp across kin variants', head => {
  const knot = partOf('knot')
  for (const face of [0, 6, 73]) {
    const body = compose({ head, wear: 'woman-jogger', face })
    const { position, weight } = shape(body)
    const i = knot.at + (knot.rows * knot.cols - 1) / 2
    const rear = (r: number) => 3 * (grid.at + r * grid.cols)
    const y = position[3*i+1]
    let r = 1
    while (r < grid.rows - 1 && position[rear(r)+1] > y) r++
    const a = rear(r-1), b = rear(r), t = (y-position[a+1])/(position[b+1]-position[a+1])
    const scalp = position[a+2]*(1-t) + position[b+2]*t
    expect(scalp - position[3*i+2]).toBeGreaterThan(.007)
    expect(weight[i*4+1]).toBe(1)
    expect(position[3*(i + (knot.cols-1)/2)+2] - scalp).toBeGreaterThan(.018)
  }
})

it('rounds the exposed rear skull through the former helmet edge', () => {
  const body = compose({ head: 'beard', wear: 'man-casual' })
  const { position } = shape(body)
  const rear = (r: number) => offset(r, -(grid.cols - 1) / 2)
  for (let r = HEAD.up; r < grid.rows - 1; r++) {
    const a = rear(r), b = rear(r + 1)
    if (position[b + 1] < body.face[5]) break
    expect(Math.abs(position[a + 2] - position[b + 2])).toBeLessThan(.55 * (position[a + 1] - position[b + 1]))
  }
})

it.each(['beard', 'man-worker'])('%s turns under the jaw before reaching the collar', head => {
  const { position } = shape(compose({ head, wear: 'man-casual' }))
  const chin = grid.rows - (HEAD_ROWS - CHIN_ROW)
  const front = (r: number) => position[offset(r, 0) + 2]
  expect(front(chin + 3) - front(chin)).toBeGreaterThan(.038)
  expect(front(chin + 6) - front(chin + 3)).toBeLessThan(.018)
})

it.each(['man-hoodie','woman-elder','man-casual','beard'])('%s keeps the front of the jaw with the chin through turns', head => {
  const { weight } = shape(compose({ head, wear: 'man-casual', face: 2 }))
  const chin = grid.rows - (HEAD_ROWS - CHIN_ROW)
  const w = (r: number) => weight[offset(r, 0) / 3 * 4 + 1]
  expect(w(chin - 1)).toBe(1)
  expect(w(chin)).toBeGreaterThan(.9)
  expect(w(chin + 3)).toBeLessThan(w(chin))
  expect(w(grid.rows - 1)).toBe(0)
})

it('keeps the rear rim of a crew neck near shoulder height', () => {
  const body = compose({ head: 'woman-denim', wear: 'woman-jogger' })
  const { position } = shape(body), torso = partOf('torso')
  const rim = (c: number) => position[3 * (torso.at + 2 * torso.cols + c) + 1]
  expect(rim(0) - rim((torso.cols - 1) / 4)).toBeLessThan(.01)
})

it.each(['beard','man-hoodie','man-casual'])('%s keeps the back of the open shirt against the yoke', head => {
  const { position } = shape(compose({ head, wear: 'man-casual' }))
  const torso = partOf('torso')
  const rear = (r: number) => 3 * (torso.at + r * torso.cols)
  const [a,b] = [rear(2),rear(5)]
  for (const i of [rear(3),rear(4)]) {
    const t = (position[i+1] - position[a+1]) / (position[b+1] - position[a+1])
    const line = (1-t) * position[a+2] + t * position[b+2]
    expect(line - position[i+2]).toBeLessThan(.00201)
  }
})

it.each(['woman-jogger','woman-dress','abaya','rain-f','woman-blazer'])('drapes the head covering over %s with a closed seam and encodable shading', wear => {
  const b = compose({ head:'woman-hijab', wear }), wrap = partOf('wrap')
  const { position, open, weight } = shape(b)
  const top = wrap.at, hem = top + (wrap.rows - 2) * wrap.cols
  for (let c = 0; c < wrap.cols; c++) {
    expect(position[3*(top+c)+1] - position[3*(hem+c)+1]).toBeGreaterThan(.045)
    expect(weight[4*(hem+c)+1]).toBe(0)
  }
  for (let r = 0; r < wrap.rows; r++) {
    const i = top + r*wrap.cols, j = i + wrap.cols - 1
    expect(open.slice(i,j+1).every(v => v >= 0 && v <= 1)).toBe(true)
    for (let a = 0; a < 3; a++) expect(position[3*i+a]).toBeCloseTo(position[3*j+a], 5)
  }
})
