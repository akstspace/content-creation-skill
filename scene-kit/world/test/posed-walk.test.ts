import { describe, expect, it } from 'vitest'
import { Rig, newAct, pose } from '../src/people/pose'
import { BONES, type Bone } from '../src/people/shape'
import { Steps } from '../src/people/steps'
import { bodyOf, compose } from '../src/people/wardrobe'

// Skin a rest landmark using the same three affine rows as the renderer.
function point(buf: Float32Array, bone: Bone, p: ArrayLike<number>) {
  return [0, 1, 2].map(row => {
    const k = 12 * BONES.indexOf(bone) + row * 4
    return buf[k] * p[0] + buf[k + 1] * p[1] + buf[k + 2] * p[2] + buf[k + 3]
  })
}

it.each([24, 25, 30])('keeps Mara grounded through a turn and stop at %i fps', fps => {
  const body = compose({ head: 'woman-dress', wear: 'coat-f', face: 3 })
  const rig = new Rig(body), scale = 1.74 / body.tall, act = newAct()
  const steps = new Steps(Math.min(0.1, rig.half) * scale, rig.ahead * scale, 1.74 / 1.75)
  const bones = new Float32Array(BONES.length * 12)
  let x = 0, z = 0, drift = 0, lastAir = 0, maxJump = 0
  const anchors: ([number, number] | undefined)[] = []
  const prev: [number, number][] = []
  steps.reset(x, z, 0, 0.3) // Stop late in swing, when the stride lead is largest.
  for (let n = 1; n <= 4 * fps; n++) {
    const t = n / fps, heading = Math.PI / 2 * Math.min(1, Math.max(0, t - 1))
    const c = Math.cos(heading), s = Math.sin(heading), v = t <= 2 ? 1.37 : 0
    x += s * v / fps; z -= c * v / fps
    steps.update(1 / fps, x, z, heading, s * v, -c * v)
    pose(bones, 0, rig, steps, act, x, z, heading, v, scale, t)
    steps.feet.forEach((f, i) => {
      const [a, b, d] = point(bones, i ? 'footL' : 'footR', rig.balls[i])
      const bx = x + scale * (c * a - s * d), bz = z + scale * (s * a + c * d)
      if (t > 2) maxJump = Math.max(maxJump, Math.hypot(bx - prev[i][0], bz - prev[i][1]))
      prev[i] = [bx, bz]
      if (f.air) { anchors[i] = undefined; lastAir = t; return }
      const [ax, az] = anchors[i] ??= [bx, bz]
      drift = Math.max(drift, Math.hypot(bx - ax, bz - az, (b - rig.balls[i][1]) * scale - f.up - f.y))
    })
  }
  expect(lastAir).toBeGreaterThan(2)
  expect(drift).toBeLessThan(0.002)
  expect(maxJump * fps).toBeLessThan(3)
  expect(lastAir).toBeLessThan(3.5)
  for (const foot of steps.feet) expect(foot.up).toBeLessThan(0.001)
})

function walk(fps: number) {
  const body = bodyOf('woman-trench'), rig = new Rig(body), act = newAct()
  const steps = new Steps(rig.half, rig.ahead, body.tall / 1.75)
  const speed = 1.37
  steps.reset(0, 0, 0)
  return Array.from({ length: 5 * fps }, (_, frame) => {
    const time = (frame + 1) / fps, z = -speed * time
    const bones = new Float32Array(BONES.length * 12)
    steps.update(1 / fps, 0, z, 0, 0, -speed)
    pose(bones, 0, rig, steps, act, 0, z, 0, speed, 1, time)
    const pelvis = point(bones, 'pelvis', rig.pelvis)
    const sides = steps.feet.map((foot, i) => {
      const [x, y, localZ] = point(bones, i ? 'footL' : 'footR', rig.balls[i])
      const wrist = point(bones, i ? 'foreL' : 'foreR', rig.arms[i].c)
      return { x, z: z + localZ, clearance: y - rig.balls[i][1] - foot.y,
        planted: !foot.air && foot.up === 0, air: foot.air, wristZ: wrist[2] }
    })
    return { bones, pelvis, sides }
  })
}

describe.each([24, 25, 30])('posed walk at %i fps', fps => {
  const clip = walk(fps)
  const steady = clip.slice(fps) // allow one second to reach a full stride
  // Double support can be shorter than a frame. Sample the first frame of each landing.
  const strikesFor = (i: number) => steady.filter(({ sides }, n) => n > 0 && !sides[i].air && steady[n - 1].sides[i].air)

  it('holds each ball in world space through push-off', () => {
    for (const i of [0, 1]) {
      let anchor: { x: number; z: number } | undefined
      let drift = 0, contacts = 0, held = 0
      for (const { sides } of steady) {
        const foot = sides[i]
        if (!foot.planted) { anchor = undefined; continue }
        if (!anchor) { anchor = foot; contacts++ } else held++
        drift = Math.max(drift, Math.hypot(foot.x - anchor.x, foot.z - anchor.z, foot.clearance))
      }
      expect(contacts).toBeGreaterThanOrEqual(3)
      expect(held).toBeGreaterThan(fps)
      expect(drift).toBeLessThan(0.002)
    }
  })

  it('rises toward the supporting leg and lowers at weight transfer', () => {
    for (const i of [0, 1]) {
      const support = steady.filter(({ sides }) => sides[i].planted && sides[1 - i].air && sides[1 - i].clearance > 0.06)
      const transfer = strikesFor(i)
      const mean = (a: number[]) => a.reduce((sum, v) => sum + v, 0) / a.length
      const shift = mean(support.map(f => f.pelvis[0])) * (i ? -1 : 1)
      const rise = mean(support.map(f => f.pelvis[1])) - mean(transfer.map(f => f.pelvis[1]))
      expect(support.length).toBeGreaterThan(5)
      expect(transfer.length).toBeGreaterThanOrEqual(3)
      expect(shift).toBeGreaterThan(0.01)
      expect(rise).toBeGreaterThan(0.015)
      expect(rise).toBeLessThan(0.065)
    }
  })

  it('swings each wrist forward as the opposite foot lands', () => {
    for (const i of [0, 1]) {
      const strikes = strikesFor(i)
      expect(strikes.length).toBeGreaterThanOrEqual(3)
      for (const { sides } of strikes) {
        expect(sides[i].z).toBeLessThan(sides[1 - i].z)
        expect(sides[i].wristZ - sides[1 - i].wristZ).toBeGreaterThan(0.25)
      }
    }
  })

  it('replays every bone matrix exactly from a fresh start', () => {
    walk(fps).forEach(({ bones }, n) => expect(bones, `frame ${n}`).toEqual(clip[n].bones))
  })
})
