import { expect, it } from 'vitest'
import { ANIMALS, animal, B, type Rig } from '../src/meshes/animals'
import { newAct, pose } from '../src/meshes/animals/moves'
import { WIDE } from '../src/meshes/animals/skin'

const sample = (rig: Rig, stride: number, tuck = 0) => {
  const step = rig.high * (rig.kind === 'bird' ? 0.95 : 1.12), size = 1.7
  const row = new Float32Array(WIDE * 4)
  pose(row, 0, rig, { ...newAct(), size, step, stride, walk: 1 - tuck, z: -size * step * stride, tuck, open: tuck })
  return row
}

for (const id of ANIMALS) it(`${id}: finite transforms, smooth contact and retraction`, () => {
  const { rig } = animal(id)
  for (const phase of [0, 0.12, 0.25, 0.39, 0.5, 0.62, 0.64, 0.75, 0.89, 1]) {
    const l = sample(rig, phase - 1e-6), r = sample(rig, phase + 1e-6)
    expect(l.every((v, i) => Math.abs(v - r[i]) < 0.003)).toBe(true)
  }
  if (rig.kind === 'bird') {
    const a = sample(rig, 0, 0.499999), b = sample(rig, 0, 0.500001)
    expect(a.every((v, i) => Math.abs(v - b[i]) < 0.003)).toBe(true)
  }
  for (const [i, leg] of rig.legs.entries()) {
    const o = 12 * (B.legs + i * 3 + 2), [y, z] = leg.at[3]
    const offset = rig.kind === 'bird' ? 0 : [0.25, 0.75, 0, 0.5][i]
    const sole = (phase: number) => {
      const m = sample(rig, phase - offset)
      expect(m[o + 5] * y + m[o + 6] * z + m[o + 7]).toBeCloseTo(0, 5)
      return m[o + 9] * y + m[o + 10] * z + m[o + 11]
    }
    expect(sole(0.06)).toBeCloseTo(sole(0.56), 5)
  }
})
