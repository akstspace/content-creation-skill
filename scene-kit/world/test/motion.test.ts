import { describe, expect, it } from 'vitest'
import { Frame, haversine } from '../src/geo'
import { cadenceFor, footAt, stepRate } from '../src/body/gait'

const HOME = { lat: 52.36965, lon: 4.88455 }
describe('projection', () => {
  it('round-trips and measures distances to within a few per mille', () => {
    for (const o of [HOME, { lat: -33.86, lon: 151.2 }, { lat: 12.97, lon: 77.6 }]) {
      const f = new Frame(o), p = { lat: o.lat + 0.01, lon: o.lon + 0.01 }, l = f.toLocal(p), b = f.toGeo(l.x, l.z)
      expect(b.lat).toBeCloseTo(p.lat, 7); expect(b.lon).toBeCloseTo(p.lon, 7)
      expect(Math.abs(Math.hypot(l.x, l.z) / haversine(o, p) - 1)).toBeLessThan(0.005)
      expect(l.z).toBeLessThan(0) // north is -z
    }
  })
})

describe('gait', () => {
  it('keeps the planted foot fixed on the ground', () => {
    for (const v of [1.2, 2.5, 3.3, 5]) {
      const dur = 2 / stepRate(v)
      for (let i = 0; i < 400; i++) {
        const p = i / 400, a = footAt(p, v), b = footAt(p + 0.001, v)
        if (a.planted && b.planted) expect((b.fwd - a.fwd) / (0.001 * dur)).toBeCloseTo(-v, 3)
        expect(Math.abs(b.fwd - a.fwd)).toBeLessThan(0.05) // and never teleports
        expect(Math.abs(b.up - a.up)).toBeLessThan(0.02)
      }
    }
  })
  it('gives believable cadences', () => {
    expect(stepRate(1.4) * 60).toBeGreaterThan(105); expect(stepRate(1.4) * 60).toBeLessThan(125)
    expect(stepRate(3.3) * 60).toBeGreaterThan(160); expect(stepRate(5) * 60).toBeLessThan(195)
    expect(cadenceFor(0)).toBe(0); expect(cadenceFor(8)).toBeGreaterThan(75); expect(cadenceFor(14)).toBeLessThan(100)
  })
})
