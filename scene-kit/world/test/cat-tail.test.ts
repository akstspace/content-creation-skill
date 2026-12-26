import { expect, it } from 'vitest'
import { cat } from '../src/meshes/animals/beasts'
import { newAct, pose } from '../src/meshes/animals/moves'
import { B, WIDE } from '../src/meshes/animals/skin'

it('keeps the tail clear of the ground and carries it above the back during a walk', () => {
  const { flesh, rig } = cat(1), geometry = flesh.done()
  const p = geometry.getAttribute('position'), bones = geometry.getAttribute('bone')
  const row = new Float32Array(WIDE * 4)
  for (const act of [{ sit: 1 }, { tuck: 1 }, { tail: 0.25 }, { walk: 1, tail: 0.7 }]) {
    for (const wag of [-0.4, 0, 0.4]) {
      pose(row, 0, rig, { ...newAct(), ...act, wag })
      let low = Infinity, high = -Infinity
      for (let i = 0; i < p.count; i++) {
        const bone = bones.getX(i), next = bones.getY(i), w = bones.getZ(i)
        if (next < B.tail || next > B.tail3) continue
        const y = (b: number) => row[b * 12 + 4] * p.getX(i) + row[b * 12 + 5] * p.getY(i) + row[b * 12 + 6] * p.getZ(i) + row[b * 12 + 7]
        const h = y(bone) * (1 - w) + y(next) * w
        low = Math.min(low, h); high = Math.max(high, h)
      }
      expect(low).toBeGreaterThan(0)
      if (act.walk) expect(high).toBeGreaterThan(rig.high)
    }
  }
})
