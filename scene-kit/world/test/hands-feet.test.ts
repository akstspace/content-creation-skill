import { expect, it } from 'vitest'
import { DataUtils, Matrix4, Vector3 } from 'three'
import { FIRST, HAND_BONES, META, pose } from '../src/body/hand'
import { HANDS, prepareHands, HAND_WIDE, POSES } from '../src/people/hands'
import { partOf, shape, type Body } from '../src/people/shape'
import data from '../src/textures/people.json'

it('opens the fingers for a wave and keeps them ordered through a grasp', () => {
  const bones = Array.from({ length: HAND_BONES }, () => new Matrix4())
  const span = (p: typeof HANDS[keyof typeof HANDS]) => {
    pose(bones, p)
    // Measured landmarks in the hand photograph, in skeleton order.
    const tips = [[211, 446, -9], [482, 79, -1.5], [628, 18, 0], [778, 87, -1.2], [908, 230, -3.8]].map(([x, z, y], i) =>
      new Vector3((x - 640) / 5.2, y, (z - 985) / 5.2).multiplyScalar(.001).applyMatrix4(bones[i ? FIRST + 6 * (i - 1) + 5 : META + 4]))
    for (let i = 2; i < tips.length; i++) expect(tips[i].x - tips[i - 1].x).toBeGreaterThan(.015)
    if (p === HANDS.grip) expect(tips[0].distanceTo(tips[2])).toBeLessThan(.036)
    return tips[4].x - tips[1].x
  }
  expect(span(HANDS.open)).toBeGreaterThan(span(HANDS.hang) + .015)
  expect(span(HANDS.grip)).toBeLessThan(span(HANDS.half))
})

it('keeps a wrist overlap at each hand resolution', async () => {
  const h = await prepareHands()
  for (const index of [h.near, h.mid, h.far]) {
    const ids = new Set(index)
    for (let k = 0; k < POSES; k++) {
      const read = (i: number, axis: number) => DataUtils.fromHalfFloat(h.data[(2 * k * HAND_WIDE * h.rows + i) * 4 + axis])
      const edge = [...ids].filter(i => read(i, 2) > .020)
      expect(edge.length).toBeGreaterThanOrEqual(3)
      expect(Math.max(...edge.map(i => Math.hypot(read(i, 0), read(i, 1))))).toBeLessThan(.025)
    }
  }
})

it('grounds both the heel and forefoot on each shoe', () => {
  for (const body of Object.values(data)) {
    const { position, weight } = shape(body as unknown as Body)
    for (const side of ['R', 'L'] as const) {
      const p = partOf('shoe' + side)
      const rows = Array.from({ length: p.rows }, (_, r) => p.at + r * p.cols)
      const sole = rows.map(i => position[3 * i + 1])
      expect(Math.min(...sole)).toBeGreaterThanOrEqual(0)
      expect(sole.filter((h, i) => h === 0 && i < p.rows * .4).length).toBeGreaterThanOrEqual(2)
      expect(sole.filter((h, i) => h === 0 && i > p.rows * .5).length).toBeGreaterThanOrEqual(2)
      expect(sole.at(-1)).toBeGreaterThan(.004)
      // Reproduce the planted toe and rising heel transforms from the walking rig.
      const [, y, z] = body.joints[side === 'R' ? 'ballR' : 'ballL']
      const rolled = rows.map((i, r) => sole[r] + weight[i * 4 + 1] * ((position[3 * i + 2] - z) * Math.sin(.45) + (sole[r] - y) * (Math.cos(.45) - 1)))
      expect(Math.abs(Math.min(...rolled))).toBeLessThan(.003)
    }
  }
})
