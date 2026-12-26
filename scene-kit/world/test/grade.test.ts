import { expect, test } from 'vitest'
import { gradeDisplay, gradeLinear } from '../src/effects/grade'

const balance = [0, 0, 1] as const
const curve = [1, 0, 0] as const
const grey = (v: number) => [v, v, v] as const

test('neutral controls retain HDR range and display colour', () => {
  const hdr = [8, 2, .5] as const
  gradeLinear(hdr, balance, curve).forEach((value, i) => expect(value).toBeCloseTo(hdr[i]!, 8))
  expect(gradeDisplay([.25, .75, 1], balance, curve)).toEqual([.25, .75, 1])
})

test('white balance preserves grey card exposure', () => {
  const [r, g, b] = gradeLinear(grey(.18), [1, 0, 1], curve)
  expect(r).toBeGreaterThan(b)
  expect(.2126 * r + .7152 * g + .0722 * b).toBeCloseTo(.18, 8)
  const tint = gradeLinear(grey(.18), [0, 1, 1], curve)
  expect(tint[1]).toBeLessThan(tint[0])
  expect(tint[1]).toBeLessThan(tint[2])
})

test('tonal masks preserve black and middle grey while adjusting both ends', () => {
  const adjust = (v: number) => gradeLinear(grey(v), balance, [1, 1, -1])[0]
  expect(adjust(0)).toBe(0)
  expect(adjust(.01)).toBeCloseTo(.02)
  expect(adjust(.18)).toBeCloseTo(.18)
  expect(adjust(4)).toBeCloseTo(2)
})

test('default contrast preserves the previous S-curve and midpoint', () => {
  for (const v of [0, .25, .5, .75, 1]) {
    const result = gradeDisplay(grey(v), [0, 0, 1.08], [1.1, 0, 0])
    expect(result[0]).toBeCloseTo(.45 * v + .55 * v * v * (3 - 2 * v), 8)
  }
})

test('near the gamut edge saturation retains hue and headroom', () => {
  const [r, g, b] = gradeDisplay([.98, .5, .2], [0, 0, 2], curve)
  expect(r).toBeGreaterThan(.98)
  expect(r).toBeLessThan(1)
  expect((r - g) / (g - b)).toBeCloseTo(.48 / .3, 8)
})
