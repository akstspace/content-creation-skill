import { afterEach, expect, it, vi } from 'vitest'
import { Set as FilmSet, ease } from '../../kit/director.mjs'
import { Rig, newAct, pose } from '../src/people/pose'
import { BONES, partOf, shape } from '../src/people/shape'
import { Steps } from '../src/people/steps'
import { bodyOf } from '../src/people/wardrobe'

afterEach(() => vi.unstubAllGlobals())

// Skin the actual heel and forefoot contact patches with the renderer's weights.
function contacts(body) {
  const { position, weight } = shape(body)
  return ['shoeR', 'shoeL'].flatMap(id => {
    const part = partOf(id), points = []
    for (let i = part.at; i < part.at + part.rows * part.cols; i++) {
      if (position[i * 3 + 1] === 0) points.push(i)
    }
    const depth = i => position[i * 3 + 2]
    points.sort((a, b) => depth(a) - depth(b))
    expect(depth(points.at(-1)) - depth(points[0])).toBeGreaterThan(.1)
    return [points[0], points.at(-1)].map(i => {
      const [x, , z] = position.subarray(i * 3, i * 3 + 3)
      return bones => [0, 1, 2].map(row => part.bones.reduce((v, bone, j) => {
        const k = bone * 12 + row * 4
        return v + weight[i * 4 + j] * (bones[k] * x + bones[k + 2] * z + bones[k + 3])
      }, 0))
    })
  })
}

it.each([['woman-dress', .95, true], ['man-shirt', 1.13, false]])('plants both soles throughout the %s rise and hold', (name, scale, useSeatIndex) => {
  const body = bodyOf(name), rig = new Rig(body), probes = contacts(body), bones = new Float32Array(12 * BONES.length)
  const p = { act: newAct(), steps: new Steps(rig.half * scale, rig.ahead * scale) }
  const guest = { p, act: {}, cast: 0, tall: scale, dressed: 'walk', show: true, face: null, rolled: 0 }
  const bench = { id: 'bench-slat', x: 2, z: -4, heading: .83, scale: .97, up: .12 }
  const set = Object.assign(Object.create(FilmSet.prototype), {
    actors: new Map([['guest', guest]]), level: () => .2, fps: 30,
    library: new Map([[bench.id, { seats: [[.3, -.1, 0, .45]] }]]),
  })
  vi.stubGlobal('gt', { crowd: { cast: [{ rig }], dressed: 'walk', self(dt, at) { Object.assign(p, at) } } })
  let anchors, start, drift = 0
  for (let frame = 0; frame <= 105; frame++) {
    const t = frame / 30
    if (useSeatIndex) {
      set.sit(guest, bench, 0, ease((t - .8) / 1.1))
      // Combine the weight shift and a standing gesture with the planted feet.
      set.perform(guest, t, {
        stoop: [[.44, 0], [.87, .31], [1.08, .42], [1.53, .21], [1.98, 0]],
        nod: [[.4, 0], [.93, .23], [1.9, 0]],
        wave: [[2, 0], [2.45, 1], [3, 1], [3.45, 0]], wavePhase: [[2.3, 0], [3.2, 9]],
      })
    } else {
      set.sit(guest, bench, { height: .45, side: -.3, turn: 37 })
      guest.act.sit = Math.max(0, 1 - t / 2)
    }
    set.act_(1 / 30)
    pose(bones, 0, rig, p.steps, p.act, p.x, p.z, p.heading, p.speed, p.scale, t, p.y)
    const c = Math.cos(p.heading), s = Math.sin(p.heading)
    const current = probes.map(probe => {
      const [x, y, z] = probe(bones)
      return [p.x + scale * (c * x - s * z), p.y + scale * y, p.z + scale * (s * x + c * z)]
    })
    anchors ??= current
    start ??= [p.x, p.z]
    current.forEach(([x, y, z], i) => { drift = Math.max(drift, Math.hypot(x - anchors[i][0], y - .32, z - anchors[i][2])) })
  }
  expect(drift).toBeLessThan(.001)
  expect(p.act.sit).toBe(0)
  expect(Math.hypot(p.x - start[0], p.z - start[1])).toBeCloseTo(scale * (rig.legs[0].upper * .94 - .015), 4)
})
