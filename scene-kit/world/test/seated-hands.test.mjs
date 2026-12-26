import { expect, it } from 'vitest'
import { Rig, pose, newAct } from '../src/people/pose'
import { BONES } from '../src/people/shape'
import { Steps } from '../src/people/steps'
import { bodyOf } from '../src/people/wardrobe'

it.each([['woman-dress', .95], ['man-shirt', 1.13]])('rests both hands over the %s lap and releases smoothly', (name, scale) => {
  const rig = new Rig(bodyOf(name)), bones = new Float32Array(12 * BONES.length)
  const steps = new Steps(rig.half * scale, rig.ahead * scale)
  const act = { ...newAct(), seatPlanted: true, seat: .45 }
  rig.seatedBalls.forEach(([x, , z], i) => Object.assign(steps.feet[i], { x: x * scale, z: z * scale, load: 1 }))
  let prev, jump = 0
  for (let j = 0; j <= 100; j++) {
    act.sit = 1 - j / 100
    act.stoop = .42 * Math.sin(Math.PI * Math.sqrt(j / 100))
    pose(bones, 0, rig, steps, act, 0, -rig.riseTravel * scale * j / 100, 0, 0, scale, j / 100)
    const hands = bones.slice(BONES.indexOf('gripR') * 12, BONES.indexOf('gripL') * 12 + 12)
    if (prev) jump = Math.max(jump, ...hands.map((v, k) => Math.abs(v - prev[k])))
    else for (const k of [0, 12]) {
      expect(hands[k + 5]).toBeGreaterThan(.8) // back up
      expect(hands[k + 10]).toBeGreaterThan(.7) // fingers forward
      // Project palm and curled fingertip probes onto the posed lap normal.
      const leg = rig.legs[k / 12], hip = leg.a
      const m = BONES.indexOf((rig.body.skirt ? 'hem' : 'thigh') + (k ? 'L' : 'R')) * 12
      const depth = rig.body.skirt ? .145 : .105
      for (const [y, z] of [[-.018, -.08], [-.043, -.172]]) {
        let clearance = -depth
        for (const a of [0, 4, 8]) {
          const point = hands[k + a + 3] + y * hands[k + a + 1] + z * hands[k + a + 2]
          const origin = bones[m + a + 3] + hip.reduce((sum, v, i) => sum + v * bones[m + a + i], 0)
          clearance -= (point - origin) * bones[m + a + 2]
        }
        expect(clearance).toBeGreaterThan(-.005)
        expect(clearance).toBeLessThan(.045)
      }
    }
    prev = hands
  }
  expect(jump).toBeLessThan(.12)
})
