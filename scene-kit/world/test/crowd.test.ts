import { describe, expect, it } from 'vitest'
import data from '../src/textures/people.json'
import { Rig, pose } from '../src/people/pose'
import { BONES, type Body } from '../src/people/shape'
import { Do, Walkers } from '../src/people/walkers'
import { Roads } from '../src/world/roads'
import { Cls, SEG_STRIDE } from '../src/world/types'

type Way = [number, number, number, number, number, Cls]
function streets(ways: Way[]) {
  const r = new Roads(), raw = new Float32Array(ways.length * SEG_STRIDE)
  ways.forEach(([ax, az, bx, bz, w, c], i) => raw.set([ax, az, bx, bz, w, c, 0, 0], i * SEG_STRIDE))
  r.add('a', 0, 0, 400, raw, new Float32Array(0), [])
  return r
}
/** A small town: a grid of streets 60 m apart in 400 x 400 m, a pedestrian lane, a footway and a motorway along the edge. */
function town() {
  const w: Way[] = []
  for (let i = 0; i <= 6; i++) for (let j = 0; j < 6; j++) {
    const c = i === 3 ? Cls.Secondary : Cls.Minor, a = 20 + i * 60, b = 20 + j * 60, wide = i === 3 ? 9 : 6
    w.push([a, b, a, b + 60, wide, c], [b, a, b + 60, a, wide, c])
  }
  w.push([200, 200, 260, 260, 5, Cls.Pedestrian], [200, 140, 230, 170, 2, Cls.Footway], [230, 170, 260, 200, 2, Cls.Footway], [0, 10, 400, 10, 14, Cls.Motorway])
  return streets(w)
}
/** Houses fill the blocks up to 3.4 m from the kerb, with a gap for the lane and the footway. */
const houses = (x: number, z: number) => {
  const u = ((x - 20) % 60 + 60) % 60, v = ((z - 20) % 60 + 60) % 60, m = 6.6
  if (u < m || u > 60 - m || v < m || v > 60 - m) return false
  if (x > 200 && x < 260 && z > 200 && z < 260 && Math.abs(x - z) < 4) return false
  if (x > 200 && x < 260 && z > 140 && z < 200 && Math.abs(x - 200 - (z - 140)) < 3) return false
  return true
}

const DT = 1 / 60

describe('crowd', () => {
  it('does not place seated people inside a blocked cell or another person', () => {
    const w = new Walkers(), r = town()
    const seats: number[] = []
    for (let i = 0; i < 80; i++) seats.push(205, 180, 0, 0.45)
    w.setSeats('blocked', seats)
    const blocked = (x: number, z: number) => houses(x, z) || Math.hypot(x - 205, z - 180) < 1
    w.update(DT, 210, 180, r, blocked)
    expect(w.people.some((p) => p.on && p.doing === Do.Sit)).toBe(false)
    const q = new Walkers()
    q.setSeats('open', Array.from({ length: 80 }, () => [200, 190, 0, 0.45]).flat())
    q.update(DT, 210, 180, r, blocked)
    expect(q.people.filter((p) => p.on && p.doing === Do.Sit)).toHaveLength(1)
  })
  it('fills a street, thins out when asked and stays off motorways', () => {
    const w = new Walkers(), r = town()
    w.update(DT, 205, 180, r, houses)
    expect(w.target).toBeGreaterThan(35)
    expect(w.people.filter((p) => p.on).length).toBeGreaterThan(w.target * 0.75)
    for (const p of w.people) if (p.on) expect(Math.hypot(p.x - 205, p.z - 180)).toBeLessThan(96)
    const m = new Walkers()
    m.update(DT, 200, 10, streets([[0, 10, 400, 10, 14, Cls.Motorway]]), () => false)
    expect(m.people.filter((p) => p.on).length + m.riders.filter((p) => p.on).length).toBe(0)
    const q = new Walkers()
    q.density = 0.2
    q.update(DT, 205, 180, r, houses)
    expect(q.target).toBeLessThan(w.target * 0.3)
  })

  it('never walks through walls, slides on its feet or bumps into the viewer', () => {
    const w = new Walkers(), r = town()
    let x = 205, z = 60, inWall = 0, closest = 9, slip = 0, popped = 0, moved = 0, wide = 0
    const down = w.people.map(() => [{ x: 0, z: 0, on: false }, { x: 0, z: 0, on: false }]), life = w.people.map(() => 0)
    for (let i = 0; i < 60 * 150; i++) {
      const t = i * DT
      // The viewer runs up the main street on the pavement, stands for a while, then rides back on the road.
      const v = t < 60 ? 2.8 : t < 80 ? 0 : -5
      z += v * DT; x = t < 80 ? 206 : 201
      if (z < 40) z = 40
      w.update(DT, x, z, r, houses)
      for (const p of w.people) {
        if (!p.on) continue
        if (p.life !== life[p.id]) down[p.id][0].on = down[p.id][1].on = false
        if (p.life !== life[p.id] && i > 0) { const d = Math.hypot(p.x - x, p.z - z); if (d < 60) { let hidden = false; for (let k = 1; k < 40; k++) if (houses(x + ((p.x - x) * k) / 40, z + ((p.z - z) * k) / 40)) hidden = true; if (!hidden) popped++ } }
        life[p.id] = p.life
        if (houses(p.x, p.z)) inWall++
        closest = Math.min(closest, Math.hypot(p.x - x, p.z - z))
        moved += p.speed * DT
        p.steps.feet.forEach((f, k) => {
          const d = down[p.id][k]
          if (!f.air && d.on) slip = Math.max(slip, Math.hypot(f.x - d.x, f.z - d.z))
          if (!f.air && !d.on) { d.x = f.x; d.z = f.z }
          d.on = !f.air
          // The body must stay near a standing foot, even when the viewer shoves it aside.
          if (!f.air && p.doing !== Do.Sit) wide = Math.max(wide, Math.hypot(f.x - p.x, f.z - p.z))
        })
      }
      for (const p of w.riders) if (p.on) { if (houses(p.x, p.z)) inWall++; closest = Math.min(closest, Math.hypot(p.x - x, p.z - z)) }
    }
    expect(inWall).toBe(0)
    expect(slip).toBeLessThan(0.02)
    expect(closest).toBeGreaterThan(0.35)
    expect(popped).toBe(0)
    expect(moved).toBeGreaterThan(3000)
    expect(wide).toBeLessThan(1.1)
  }, 60000)

  it('keeps people apart and moving', () => {
    const w = new Walkers(), r = town()
    let near = 0, pairs = 0, idle = 0, all = 0
    for (let i = 0; i < 60 * 60; i++) {
      w.update(DT, 205, 180, r, houses)
      if (i % 30 || i < 120) continue
      for (const p of w.people) if (p.on && p.doing === Do.Walk) { all++; if (p.speed < 0.2) idle++; for (const q of w.people) if (q.on && q.id > p.id && q !== p.mate) { pairs++; if (Math.hypot(p.x - q.x, p.z - q.z) < 0.4) near++ } }
    }
    expect(near / pairs).toBeLessThan(0.0006)
    expect(idle / all).toBeLessThan(0.08)
  }, 60000)

  it('keeps every joint together while planted feet stay put, in far less than a millisecond', () => {
    const w = new Walkers(), r = town(), rigs = Object.values(data as unknown as Record<string, Body>).map((b) => new Rig(b)), bones = new Float32Array(BONES.length * 12), ms: number[] = []
    w.pick = (p) => { p.body = p.id % rigs.length; const g = rigs[p.body]; p.steps.half = Math.min(0.1, g.half) * p.scale; p.steps.ahead = g.ahead * p.scale; p.steps.size = (g.body.tall / 1.75) * p.scale }
    const at = (bone: number, j: ArrayLike<number>, k: number) => { const o = bone * 12 + k * 4; return bones[o] * j[0] + bones[o + 1] * j[1] + bones[o + 2] * j[2] + bones[o + 3] }
    let torn = 0, sunk = 0, slid = 0, jolt = 0
    const hips = new Float64Array(200), life = new Int32Array(200)
    for (let i = 0; i < 60 * 30; i++) {
      const t = performance.now()
      w.update(DT, 205, 180, r, houses)
      let gauge = 0
      for (const p of w.people) if (p.on) {
        pose(bones, 0, rigs[p.body], p.steps, p.act, p.x, p.z, p.heading, p.speed, p.scale, i * DT)
        const g = performance.now()
        const y = at(0, rigs[p.body].pelvis, 1)
        if (life[p.id] === p.life && p.doing !== Do.Sit) jolt = Math.max(jolt, Math.abs(y - hips[p.id]))
        hips[p.id] = y; life[p.id] = p.life
        rigs[p.body].legs.forEach((l, k) => {
          const shank = BONES.indexOf(k ? 'shankL' : 'shankR'), foot = BONES.indexOf(k ? 'footL' : 'footR')
          torn = Math.max(torn, Math.hypot(at(shank, l.c, 0) - at(foot, l.c, 0), at(shank, l.c, 1) - at(foot, l.c, 1), at(shank, l.c, 2) - at(foot, l.c, 2)))
          sunk = Math.min(sunk, at(foot, l.c, 1))
          // Where the ball of the drawn foot is in the street, against where the planted one should be.
          const f = p.steps.feet[k], b = rigs[p.body].balls[k], bx = at(foot, b, 0) * p.scale, bz = at(foot, b, 2) * p.scale, c = Math.cos(p.heading), s = Math.sin(p.heading)
          if (!f.air && p.doing !== Do.Sit) slid = Math.max(slid, Math.hypot(p.x + c * bx - s * bz - f.x, p.z + s * bx + c * bz - f.z))
        })
        gauge += performance.now() - g
      }
      ms.push(performance.now() - t - gauge)
    }
    expect(torn).toBeLessThan(0.03)
    expect(sunk).toBeGreaterThanOrEqual(0)
    expect(slid).toBeLessThan(0.02)
    expect(jolt).toBeLessThan(0.045)
    // The middle one of many frames, so that other programs on this machine do not decide.
    expect(ms.sort((a, b) => a - b)[ms.length >> 1]).toBeLessThan(1)
  }, 60000)
})
