import { afterEach, expect, it } from 'vitest'
import { Fauna } from '../src/world/fauna'
import { Roads } from '../src/world/roads'
import { Cell } from '../src/world/shapes'
import { Cls } from '../src/world/types'

const fauna = new Fauna(), roads = new Roads()
const car = { on: true, x: 0, z: 8, heading: 0, speed: 6, long: 4, wide: 2 }
afterEach(() => { fauna.clear(); fauna['cars'] = []; fauna['people'] = [] })

it('keeps grass and waterside groups off lanes and on dry ground', () => {
  const street = new Roads()
  street.add('lane', -50, -50, 100, new Float32Array([0, 50, 100, 50, 6, Cls.Service, 0, 0]), new Float32Array(), [])
  fauna['cell'] = (_, z) => z > 9 ? Cell.Water : Cell.Grass
  expect(fauna['suits'](0, 0, 'grass', 0.4, street)).toBe(false)
  expect(fauna['suits'](0, 5, 'grass', 0.4, street)).toBe(true)
  expect(fauna['suits'](0, 5, 'quay', 0.4, street)).toBe(false)
  expect(fauna['suits'](0, 8, 'quay', 0.4, street)).toBe(true)
  expect(fauna['suits'](0, 8.8, 'quay', 0.4, street)).toBe(false)
})

it('reserves space for visible pedestrians and the swept footprint of traffic', () => {
  fauna['cell'] = () => Cell.Grass
  fauna['cars'] = [car]
  fauna['people'] = [{ on: true, x: 4, z: 0 }, { on: true, x: 6, z: 0, fade: 0.1 }]
  const safe = (x: number, z: number) => fauna['suits'](x, z, 'grass', 0.35, roads)
  expect(safe(0, 0)).toBe(false)
  expect(safe(0, 12)).toBe(true)
  expect(safe(4, 0)).toBe(false)
  expect(safe(6, 0)).toBe(true)
  fauna['cars'] = [{ ...car, speed: -6 }]
  expect(safe(0, 12)).toBe(false)
  expect(safe(0, 0)).toBe(true)
})

it.each(['car', 'walker'])('birds take alarm from the %s even with the viewer elsewhere', source => {
  fauna['cell'] = () => Cell.Open
  fauna['roads'] = roads
  if (source === 'car') fauna['cars'] = [car]
  else fauna['people'] = [{ on: true, x: 0, z: 1 }]
  const bird = fauna['all'][0]
  Object.assign(bird, { on: true, age: 2, do: 0, x: 0, z: 0, y: 0, heading: 0, scare: -1 })
  fauna['live1'](bird, 0.04, 1, 0, -30)
  expect(bird.y).toBeGreaterThan(0)
  expect(bird.tz).toBeLessThan(0)
})

it('reserves distinct landing sites for airborne flockmates', () => {
  fauna['cell'] = () => Cell.Open
  const [leader, follower] = fauna['all']
  Object.assign(leader, { on: true, do: 5, tx: 0, tz: -15, flock: 1 })
  Object.assign(follower, { on: true, do: 0, x: 0, z: 0, flock: 1 })
  expect(fauna['escape'](follower, 0, 2)).toBe(true)
  expect(Math.hypot(follower.tx - leader.tx, follower.tz - leader.tz)).toBeGreaterThanOrEqual(0.7)
})
