import { expect, it } from 'vitest'
import { handCode } from '../src/people/hands'
import { grasp, newAct, pose, Rig, type Act } from '../src/people/pose'
import { BONES, type Bone } from '../src/people/shape'
import { Steps } from '../src/people/steps'
import { compose } from '../src/people/wardrobe'

const rig = new Rig(compose({ head: 'woman-dress', wear: 'coat-f', face: 3 }))
const arm = rig.arms[0]
function sample(overrides: Partial<Act>) {
  const steps = new Steps(rig.half, rig.ahead), bones = new Float32Array(12 * BONES.length)
  steps.reset(0, 0, 0)
  pose(bones, 0, rig, steps, { ...newAct(), ...overrides }, 0, 0, 0, 0, 1, 0)
  const at = (bone: Bone, p: ArrayLike<number>) => [0, 1, 2].map(row => {
    const k = BONES.indexOf(bone) * 12 + row * 4
    return bones[k] * p[0] + bones[k + 1] * p[1] + bones[k + 2] * p[2] + bones[k + 3]
  })
  const shoulder = at('upperR', arm.a), elbow = at('upperR', arm.b), wrist = at('foreR', arm.c)
  const base = at('gripR', [0, 0, 0]), tip = at('gripR', [0, 0, -.18]), palm = at('gripR', [0, -1, 0])
  return { bones, hands: [...grasp], shoulder, elbow, wrist, base, tip, palm, joint: at('handR', arm.c) }
}
const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]))

it('raises an open right palm facing forward, with the wrist sweeping both ways', () => {
  for (const sign of [-1, 1]) {
    const { hands, shoulder, elbow, wrist, base, tip, palm } = sample({ wave: 1, wavePhase: sign * Math.PI / 2 })
    expect(hands[0]).toBe(handCode('hang', 'open', 1))
    expect(wrist[0] - shoulder[0]).toBeGreaterThan(.15)
    expect(wrist[1] - shoulder[1]).toBeGreaterThan(.08)
    expect(wrist[1] - elbow[1]).toBeGreaterThan(.17)
    expect(base[2] - palm[2]).toBeGreaterThan(.7)
    expect(tip[1] - base[1]).toBeGreaterThan(.12)
    expect(sign * (tip[0] - base[0])).toBeGreaterThan(.025)
  }
})

it('keeps the elbow and wrist connected and the hand moving continuously through the lift', () => {
  let prev = sample({})
  for (let frame = 1; frame <= 32; frame++) {
    const next = sample({ wave: frame / 32 })
    expect(distance(next.shoulder, next.elbow)).toBeCloseTo(arm.upper, 5)
    expect(distance(next.elbow, next.wrist)).toBeCloseTo(arm.lower, 5)
    expect(distance(next.wrist, next.joint)).toBeLessThan(.00001)
    expect(distance(next.tip, prev.tip)).toBeLessThan(.085)
    expect(distance(next.palm, prev.palm)).toBeLessThan(.45)
    prev = next
  }
})

it('preserves occupied hands and allows the left hand to keep carrying a bag', () => {
  expect(sample({ wave: 0, wavePhase: 1 })).toEqual(sample({}))
  for (const action of [{ phone: 1 }, { cup: .5 }, { pockets: 1 }, { ride: 1 }]) {
    expect(sample({ ...action, wave: 1, wavePhase: 1 })).toEqual(sample(action))
  }
  const carried = sample({ carry: 1 }), waved = sample({ carry: 1, wave: 1 })
  expect(waved.hands[1]).toBe(carried.hands[1])
  expect(waved.wrist[1] - carried.wrist[1]).toBeGreaterThan(.5)
})

it('presents with the palm up and a continuous wrist path, respecting props', () => {
  let prev = sample({})
  for (let frame = 1; frame <= 48; frame++) {
    const next = sample({ offer: frame / 48 })
    expect(distance(next.wrist, next.joint)).toBeLessThan(.00001)
    expect(distance(next.tip, prev.tip)).toBeLessThan(.045)
    prev = next
  }
  expect(prev.palm[1] - prev.base[1]).toBeGreaterThan(.7)
  expect(prev.tip[2] - prev.base[2]).toBeLessThan(-.12)
  expect(sample({ offer: 1, phone: 1 })).toEqual(sample({ phone: 1 }))
  expect(sample({ offerLeft: 1, carry: 1 })).toEqual(sample({ carry: 1 }))
})
