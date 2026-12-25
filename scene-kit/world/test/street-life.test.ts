import { describe, expect, it } from 'vitest'
import { Do, Walkers, type Bulk, type Vehicle } from '../src/people/walkers'
import { Roads } from '../src/world/roads'
import { Cls, SEG_STRIDE } from '../src/world/types'

const dt = 1 / 15
function street() {
  const roads = new Roads(), raw = new Float32Array(SEG_STRIDE)
  raw.set([0, 0, 0, 200, 7, Cls.Secondary, 0, 0])
  roads.add('street', 0, 0, 400, raw, new Float32Array(), [])
  return roads
}
function scene(seed: number) {
  let state = seed
  const rnd = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296 }
  const boxes: Bulk[] = [], seats: number[] = []
  const shapes = [[0.4, 0.4], [0.6, 1.8], [1.5, 2.5], [0.9, 0.9]]
  for (const side of [-1, 1]) for (let z = 5; z < 195; z += 6 + rnd() * 6) {
    const kind = Math.floor(rnd() * shapes.length), [wide, long] = shapes[kind]
    const x = side * (6.1 - wide / 2)
    boxes.push({ x, z, cos: 1, sin: 0, half: [wide / 2, long / 2], top: 2 })
    if (kind === 1 && rnd() < 0.4) for (const along of [-0.4, 0.4]) seats.push(x, z + along, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0.45)
  }
  for (const z of [25, 75, 125, 175]) for (const side of [-1, 1]) boxes.push({ x: side * 2.7, z, cos: 1, sin: 0, half: [0.8, 2], top: 1.5 })
  const cars: Vehicle[] = [-1, 1].map((side) => ({ x: side * 1.2, z: side < 0 ? 10 : 190, heading: side < 0 ? Math.PI : 0, long: 4, wide: 1.8, speed: 8, on: true }))
  return { boxes, seats, cars }
}
const inside = (x: number, z: number, b: Bulk) => Math.abs((x - b.x) * b.cos - (z - b.z) * b.sin) < b.half[0] && Math.abs((x - b.x) * b.sin + (z - b.z) * b.cos) < b.half[1]
const carBox = (c: Vehicle): Bulk => ({ x: c.x, z: c.z, cos: Math.cos(c.heading), sin: Math.sin(c.heading), half: [c.wide / 2, c.long / 2], top: 2 })

describe('street life', () => {
  for (const seed of [1, 2, 3]) it(`keeps street life safe, seed ${seed}`, () => {
    const { boxes, seats, cars } = scene(seed), w = new Walkers(45, 6, seed), roads = street()
    const wall = (x: number) => Math.abs(x) >= 6.1
    w.density = 3; w.setSeats('street', seats)
    const query = (x: number, z: number, r: number) => boxes.filter((b) => Math.abs(x - b.x) < r && Math.abs(z - b.z) < r)
    const previous = new Map<number, { life: number; x: number; z: number; heading: number; on: boolean; idle: number }>()
    const kinds: Record<string, number> = {}, note = (k: string) => { kinds[k] = (kinds[k] ?? 0) + 1 }
    let collisions = 0, pairs = 0, turns = 0, jumps = 0, idle = 0, pops = 0, sum = 0
    const start = performance.now()
    for (let frame = 0; frame < 300 / dt; frame++) {
      for (const c of cars) {
        // Drivers brake for whoever is in their way, at 5 m/s², and go on when it is free.
        const way = c.heading === 0 ? -1 : 1, clear = c.speed * c.speed / 10 + 3.5 + c.long / 2
        const held = [...w.people, ...w.riders].some((p) => p.on && Math.abs(p.x - c.x) < c.wide / 2 + 0.5 && (p.z - c.z) * way > 0 && (p.z - c.z) * way < clear)
        c.speed = held ? Math.max(0, c.speed - 5 * dt) : Math.min(8, c.speed + 2 * dt)
        c.z += way * c.speed * dt; if (c.z < 0) c.z += 200; if (c.z > 200) c.z -= 200 }
      w.update(dt, 0, 100, roads, wall, query, cars)
      const active = [...w.people, ...w.riders].filter((p) => p.on)
      sum += w.people.filter((p) => p.on).length
      for (const p of [...w.people, ...w.riders]) {
        const last = previous.get(p.id), distance = Math.hypot(p.x, p.z - 100)
        if (last && last.on !== p.on && distance < 14) pops++
        if (p.on) {
          if (p.doing !== Do.Sit) { const who = p.doing === Do.Ride ? 'rider' : p.doing === Do.Walk ? 'walker' : 'stander'; if (wall(p.x)) note(`${who} in wall`); if (boxes.some((b) => inside(p.x, p.z, b))) note(`${who} in box`); if (cars.some((c) => c.z > 7 && c.z < 193 && inside(p.x, p.z, carBox(c)))) note(`${who} in car`) }
          if (p.doing !== Do.Sit && (wall(p.x) || boxes.some((b) => inside(p.x, p.z, b)) || cars.some((c) => c.z > 7 && c.z < 193 && inside(p.x, p.z, carBox(c))))) collisions++ // at the ends of the street the cars are set back to its beginning
          if (last?.on && last.life === p.life) {
            const move = Math.hypot(p.x - last.x, p.z - last.z), turn = Math.abs(Math.atan2(Math.sin(p.heading - last.heading), Math.cos(p.heading - last.heading)))
            if (move > 0.01 && turn > 0.9) turns++
            if (move > p.speed * dt * 1.6 + 0.02) jumps++
            const wait = p.doing === Do.Walk && move < 0.01 ? last.idle + dt : 0
            if (wait > 20) idle++
            previous.set(p.id, { life: p.life, x: p.x, z: p.z, heading: p.heading, on: true, idle: wait })
          } else previous.set(p.id, { life: p.life, x: p.x, z: p.z, heading: p.heading, on: true, idle: 0 })
        } else previous.set(p.id, { life: p.life, x: p.x, z: p.z, heading: p.heading, on: false, idle: 0 })
      }
      for (let i = 0; i < active.length; i++) for (let j = i + 1; j < active.length; j++) if (active[i].doing !== Do.Sit && active[j].doing !== Do.Sit && Math.hypot(active[i].x - active[j].x, active[i].z - active[j].z) < 0.4) pairs++
    }
    const average = sum / (300 / dt), ms = (performance.now() - start) / (300 / dt)
    console.log(JSON.stringify(kinds)); console.log({ seed, collisions, pairs, turns, jumps, idle, pops, average, ms })
    expect({ collisions, pairs, turns, jumps, idle, pops }).toEqual({ collisions: 0, pairs: 0, turns: 0, jumps: 0, idle: 0, pops: 0 })
    expect(average).toBeGreaterThanOrEqual(40)
  }, 120000)
})
