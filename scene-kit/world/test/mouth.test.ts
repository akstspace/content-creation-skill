import { expect, it } from 'vitest'
import { newAct } from '../src/people/pose'
import { CHIN_ROW, EYE_ROW, MOUTH_ROW, mouthMorph, partOf } from '../src/people/shape'

const head = partOf('head'), front = (head.cols - 1) / 2

it('opens the lips around a recessed seam and carries the chin with the lower lip', () => {
  expect(newAct().mouth).toBe(0)
  const upper = mouthMorph(MOUTH_ROW - 1, front), seam = mouthMorph(MOUTH_ROW, front), lower = mouthMorph(MOUTH_ROW + 1, front)
  expect(upper[2] - lower[2]).toBeGreaterThan(.01)
  expect(seam[3]).toBeGreaterThan(Math.max(upper[3], lower[3]))
  expect(mouthMorph(CHIN_ROW, front)[2]).toBeCloseTo(lower[2], 4)
})

it('leaves eyes, neck and back of the head still and moves both sides equally', () => {
  for (const [r, c] of [[EYE_ROW, front], [head.rows - 1, front], [CHIN_ROW, 0]]) {
    const [, , dy, dz] = mouthMorph(r, c)
    expect(Math.hypot(dy, dz)).toBe(0)
  }
  for (let r = MOUTH_ROW - 3; r <= CHIN_ROW; r++) {
    expect(mouthMorph(r, front + 3).slice(2)).toEqual(mouthMorph(r, front - 3).slice(2))
  }
})
