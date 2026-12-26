import { it, expect } from 'vitest'
import { CITY } from '../src/meshes/vehicles/bike'
import { Rig, newAct, pose, type Act } from '../src/people/pose'
import { BONES, type Bone } from '../src/people/shape'
import { Steps } from '../src/people/steps'
import { bodyOf } from '../src/people/wardrobe'

function sample(rig: Rig, scale: number, act: Partial<Act>) {
  const steps = new Steps(rig.half, rig.ahead), bones = new Float32Array(12 * BONES.length)
  steps.reset(0, 0, 0)
  pose(bones, 0, rig, steps, { ...newAct(), ...act }, 0, 0, 0, act.ride ? 4 : 0, scale, 1)
  return (bone: Bone, p: ArrayLike<number>) => [0, 1, 2].map(row => {
    const k = 12 * BONES.indexOf(bone) + row * 4
    return scale * (bones[k] * p[0] + bones[k + 1] * p[1] + bones[k + 2] * p[2] + bones[k + 3])
  })
}
const delta = (a: number[], b: number[]) => a.map((v, i) => v - b[i])
const distance = (a: number[], b: number[]) => Math.hypot(...delta(a, b))

it('keeps the ponytail tied through a head turn and lets the tips fall independently', () => {
  const rig = new Rig(bodyOf('woman-denim')), tie = rig.hairTie!
  const end = [tie[0], tie[1] - .18, tie[2] + .055]
  for (const look of [-.6, 0, .6]) {
    const at = sample(rig, 1, { look, nod: .27, tilt: .25 })
    expect(distance(at('ponytail', tie), at('head', tie))).toBeLessThan(.0001)
    expect(distance(at('ponytail', end), at('head', end))).toBeGreaterThan(.015)
    expect(distance(at('ponytail', end), at('head', tie))).toBeCloseTo(Math.hypot(.18, .055), 5)
  }
})

it.each(['woman-dress', 'woman-trench', 'woman-elder', 'man-shirt', 'man-tourist'])('keeps %s on a fixed-size bike through a revolution', name => {
  const rig = new Rig(bodyOf(name))
  for (const scale of [.965, 1, 1.035]) for (let j = 0; j < 32; j++) {
    const crank = Math.PI * j / 16, at = sample(rig, scale, { ride: 1, crank })
    expect(distance(at('pelvis', rig.pelvis), [0, CITY.riddenSeat[0] + scale * .075, CITY.riddenSeat[1] - .02 * scale])).toBeLessThan(.001)
    for (const i of [0, 1]) {
      const side = i ? -1 : 1, [x, y, z] = CITY.grip, [cy, cz, r] = CITY.crank
      const grip = at(i ? 'gripL' : 'gripR', [0, -.034, -.075])
      const foot = at(i ? 'footL' : 'footR', rig.balls[i])
      expect(distance(grip, [side * x, y, z])).toBeLessThan(.003)
      expect(distance(foot, [side * CITY.pedalX, cy + side * r * Math.cos(crank) + .011 + scale * rig.balls[i][1], cz - side * r * Math.sin(crank)])).toBeLessThan(.003)
    }
  }
})

it('retains the reading grip without a second object inside a held prop', () => {
  const rig = new Rig(bodyOf('woman-elder'))
  const alone = sample(rig, 1, { phone: 1 }), prop = sample(rig, 1, { phone: 1, holdingProp: true })
  expect(prop('gripR', [0, -.1, .1])).toEqual(alone('gripR', [0, -.1, .1]))
  expect(prop('phone', [0, 0, 0])).toEqual(prop('phone', [1, 1, 1]))
})

it('holds a full-size phone through partial raises, upright and facing the reader at the top', () => {
  const rig = new Rig(bodyOf('man-shirt')), [x, y, z] = rig.phone
  for (const phone of [0, .15, .39, .4, .41, .7, 1]) {
    const at = sample(rig, 1, { phone }), center = at('phone', rig.phone), top = at('phone', [x, y, z - .074])
    expect(distance(top, center)).toBeCloseTo(phone ? .074 : 0, 5)
    expect(distance(center, at('handR', rig.phone))).toBeLessThan(.001)
    if (phone === 1) {
      expect(top[1] - center[1]).toBeGreaterThan(.063)
      const palm = delta(at('gripR', [0, -.1, 0]), at('gripR', [0, 0, 0]))
      expect(palm[1]).toBeGreaterThan(.025)
      expect(palm[2]).toBeGreaterThan(.075)
      const fore = delta(at('foreR', rig.arms[0].c), at('foreR', rig.arms[0].b))
      const fingers = delta(at('gripR', [0, 0, -.1]), at('gripR', [0, 0, 0]))
      const alignment = fore.reduce((s, v, i) => s + v * fingers[i], 0) / (Math.hypot(...fore) * Math.hypot(...fingers))
      expect(alignment).toBeGreaterThan(.8)
    }
  }
})
