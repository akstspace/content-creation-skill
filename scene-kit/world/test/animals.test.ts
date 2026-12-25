import { describe, expect, it, vi } from 'vitest'
import { Fauna } from '../src/world/fauna'
import { Roads } from '../src/world/roads'
import { Cell } from '../src/world/shapes'
import { Cls } from '../src/world/types'

const dt = 1 / 15
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2))

describe('animals on a busy street', () => {
  for (const country of ['gb', 'in', 'tr']) for (const seed of [1, 2, 3]) {
    it(`${country}, seed ${seed}: five minutes around traffic and people`, () => {
      let state = seed
      const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296 }
      const spy = vi.spyOn(Math, 'random').mockImplementation(random)
      try {
        const roads = new Roads()
        roads.add('street', -100, -10, 200, new Float32Array([0, 10, 200, 10, 8, Cls.Minor, 0, 0]), new Float32Array(), [])
        const boxes = Array.from({ length: 16 }, () => ({ x: random() * 180 - 90, z: (random() < 0.5 ? -1 : 1) * (5.5 + random() * 3), cos: 1, sin: 0, half: [0.25 + random() * 0.5, 0.25 + random() * 0.5] as [number, number], top: 2 }))
        const insideBox = (x: number, z: number) => boxes.some((b) => Math.abs(x - b.x) < b.half[0] && Math.abs(z - b.z) < b.half[1])
        const cell = (x: number, z: number) => Math.abs(x) > 99 || Math.abs(z) > 10 ? Cell.Solid : Cell.Open
        const bulky = (x: number, z: number, r: number) => boxes.filter((b) => Math.abs(x - b.x) < r + 2 && Math.abs(z - b.z) < r + 2)
        const cars = Array.from({ length: 4 }, (_, i) => ({ on: true, x: -75 + i * 50, z: i % 2 ? 2 : -2, heading: Math.PI / 2, long: 4, wide: 1.8, speed: 8 }))
        const people = Array.from({ length: 20 }, (_, i) => ({ on: true, x: -95 + i * 10, z: i % 2 ? 6.3 : -6.3 }))
        const fauna = new Fauna(); fauna.setPlace(country)
        const all = (fauna as unknown as { all: { on: boolean; id: string; sky: boolean; do: number; x: number; y: number; z: number; speed: number; heading: number; age: number }[] }).all
        let observed = 0
        const faults: Record<string, number> = {}
        const check = (bad: boolean, kind: string, id: string) => { if (bad) faults[`${kind}/${id}`] = (faults[`${kind}/${id}`] ?? 0) + 1 }
        for (let frame = 0; frame < 300 / dt; frame++) {
          for (const car of cars) car.x = ((car.x + 100 + car.speed * dt) % 200) - 100
          for (const p of people) p.x = ((p.x + 100 + 1.2 * dt) % 200) - 100
          const before = all.map((b) => ({ on: b.on, age: b.age, x: b.x, y: b.y, z: b.z, heading: b.heading, speed: b.speed }))
          fauna.update(dt, frame * dt, 0, 0, roads, cell, bulky, cars, people)
          all.forEach((b, i) => {
            if (!b.on) return
            observed++
            if (!b.sky && b.y < 1.5) {
              check(cell(b.x, b.z) === Cell.Solid, 'wall', b.id)
              check(insideBox(b.x, b.z), 'box', b.id)
              check(cars.some((c) => {
                const dx = b.x - c.x, dz = b.z - c.z, sn = Math.sin(c.heading), cs = Math.cos(c.heading)
                return Math.abs(dx * sn - dz * cs) < c.long / 2 && Math.abs(dx * cs + dz * sn) < c.wide / 2
              }), 'car', b.id)
              check((b.do === 2 || b.do === 3) && Math.abs(b.z) < 5.5, 'resting-road', b.id)
            }
            const old = before[i]
            if (!old.on || b.age < old.age) return
            check(b.do < 4 && Math.abs(wrap(b.heading - old.heading)) > 0.6, 'turn', b.id)
            check(b.do >= 4 && Math.abs(b.y - old.y) > 0.45, 'height', b.id)
            check(Math.hypot(b.x - old.x, b.z - old.z) > Math.max(b.speed, old.speed) * dt * 1.6 + 0.03, 'jump', b.id)
          })
        }
        expect(observed).toBeGreaterThan(100)
        console.log(`${country} seed ${seed}: ${observed} animal frames checked; faults`, faults)
        expect(faults).toEqual({})
        fauna.dispose()
      } finally { spy.mockRestore() }
    }, 120000)
  }
})
