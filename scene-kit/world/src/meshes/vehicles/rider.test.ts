import { expect, test } from 'vitest'
import { vehicle } from '../vehicles'
import { cityBike } from './bike'
import { FX } from './form'
import { ShaderLib } from 'three'
import { driveVertex, scriptedCar } from './motion'

test.each([
  ['scooter', 0, 2], ['scooter', 1, 2], ['scooter', 2, 2], ['scooter', 3, 1], ['motorbike', 1, 2],
  ['rickshaw-in', 0, 3], ['bike-dutch', 1, 1], ['bike-road', 0, 1], ['bike-share', 0, 1], ['bike-cargo', 0, 1],
] as const)('%s shape %i keeps scripted riders separate from the parked model', (id, variant, capacity) => {
  const parked = vehicle(id, variant).mid!
  expect(parked.userData.seats).toBeUndefined()
  const rig = scriptedCar(parked, .25, undefined, 9)!, g = rig.geometry
  const { hub, seatId, occupied, surf, drive } = g.attributes
  expect(g.userData.seats).toHaveLength(capacity)
  expect(occupied.getX(0)).toBe(2 ** capacity - 1)
  const start = g.drawRange.start
  expect(start).toBeGreaterThan(0)
  rig.step(.3, .04, 1 / 24)
  rig.step(0, 0, 1 / 24)
  expect(g.drawRange.start).toBe(0)
  expect(drive.getW(0)).toBeGreaterThan(0)
  expect(drive.getZ(0)).toBe(.25)
  const empty = scriptedCar(parked, .25, false, 9)!
  expect(empty.geometry.drawRange.start).toBe(start)
  empty.step(.2, 0, 1 / 24)
  expect(empty.geometry.drawRange.start).toBe(0)
  expect(empty.geometry.attributes.occupied.getX(0)).toBe(2 ** capacity - 1)
  const solo = scriptedCar(parked, .25, true, 0)!.geometry
  expect(solo.drawRange.start).toBe(0)
  expect(solo.attributes.occupied.getX(0)).toBe(1)
  expect(solo.attributes.position).toBe(g.attributes.position)
  const pivots = new Set<number>(), joints = new Set<number>()
  let bad = 0
  for (let i = 0; i < g.index!.count; i++) {
    const v = g.index!.getX(i), angle = hub.getW(v)
    if ((seatId.getX(v) > 0) !== (i < start)) bad++
    if (seatId.getX(v) === 1) joints.add(angle)
    if (surf.getX(v) === FX.tyre && angle === 0) pivots.add(hub.getZ(v))
  }
  expect(bad).toBe(0)
  expect(pivots.size).toBe(2)
  expect(joints.has(-1) && joints.has(-2) && joints.has(Math.fround(Math.PI / 2))).toBe(true)
  expect(joints.has(-8)).toBe(true)
  if (id.startsWith('bike-') || id === 'rickshaw-in') {
    expect(joints.has(-5) && joints.has(-6)).toBe(true)
    expect([...joints].some(t => t > -7 && t < -6)).toBe(true)
    expect([...joints].some(t => t > -6 && t < -5)).toBe(true)
  }
})

test('rider cuffs meet rotating wrists and pillion posture stays low on the saddle', () => {
  const { hub, position, seatId, surf } = scriptedCar(vehicle('motorbike').near, .28, true, 1)!.geometry.attributes
  const height = [0, 0, 0], weights = new Set<number>()
  let invalid = 0
  for (let i = 0; i < position.count; i++) {
    const id = seatId.getX(i)
    if (!id) continue
    if (!Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i))) invalid++
    if (surf.getX(i) === FX.face) height[id] = Math.max(height[id], position.getY(i))
    if (hub.getW(i) === -8) weights.add(hub.getY(i))
  }
  expect(invalid).toBe(0)
  expect(weights.size).toBeGreaterThan(3)
  expect(Math.max(...weights)).toBeCloseTo(1)
  expect(height[1]).toBeGreaterThan(1.5)
  expect(Math.abs(height[2] - height[1])).toBeLessThan(.06)
})

test('the actor frame has no extra rider or scripted rig', () => {
  const actor = cityBike(.4, { step: true, steer: 0, ridden: true }).done()
  expect(actor.userData.seats).toBeUndefined()
  expect(scriptedCar(actor, .1, true)).toBeUndefined()
})

test.each(['bike-dutch', 'rickshaw-in', 'scooter', 'motorbike'] as const)('%s keeps weight off the grips, cuffs and pedals', id => {
  const { hub, riderSeat, surf } = scriptedCar(vehicle(id).mid!, .44, true, 2)!.geometry.attributes
  const roles = new Set<number>(), elbow = new Set<number>()
  let drifting = 0, grips = 0, cuffs = 0, faces = 0
  for (let i = 0; i < hub.count; i++) {
    if (!riderSeat.getX(i)) continue
    const tilt = hub.getW(i), weight = riderSeat.getZ(i), flex = riderSeat.getW(i)
    roles.add(riderSeat.getY(i))
    if (tilt === -2 || tilt === -8) elbow.add(flex)
    if (surf.getX(i) === FX.face && weight === 255) faces++
    const cuff = tilt === -8 && hub.getY(i) === 1
    if (cuff) cuffs++
    if (tilt > 0) grips++
    if ((tilt > 0 || cuff || (tilt >= -6 && tilt <= -5)) && (weight || flex)) drifting++
  }
  expect([...roles]).toEqual(id === 'bike-dutch' ? [1] : id === 'rickshaw-in' ? [1, 4] : [2, 3])
  expect(elbow.size).toBeGreaterThan(5)
  expect(Math.max(...elbow)).toBe(255)
  expect(Math.min(grips, cuffs, faces)).toBeGreaterThan(0)
  expect(drifting).toBe(0)
})

test.each(['bike-road', 'bike-dutch', 'rickshaw-in', 'motorbike', 'scooter'] as const)('%s transfers saddle motion through the waist and tapers it out above the pedals', id => {
  const { hub, riderSeat, position } = scriptedCar(vehicle(id).mid!, .44, true, 2)!.geometry.attributes
  const thigh = new Set<number>()
  let pelvis = 0, waist = 0, shoes = 0, errors = 0
  for (let i = 0; i < hub.count; i++) {
    if (riderSeat.getX(i) !== 1) continue
    const tilt = hub.getW(i), body = riderSeat.getZ(i), joint = riderSeat.getW(i)
    if (tilt === 0 && joint === 255) pelvis++
    if (tilt === 0 && joint && body) {
      waist++
      if (body + joint !== 255) errors++
    }
    if (tilt >= -7 && tilt < -6) {
      thigh.add(joint)
      if (body || joint !== Math.round(255 * (-6 - tilt))) errors++
    }
    if (tilt === -5 || (riderSeat.getY(i) === 2 && position.getY(i) < .45)) {
      shoes++
      if (joint || body) errors++
    }
  }
  expect(Math.min(pelvis, waist, shoes)).toBeGreaterThan(0)
  if (id.startsWith('bike-') || id === 'rickshaw-in') expect(thigh.size).toBeGreaterThan(3)
  expect(errors).toBe(0)
})

test('body and shadow use the same weight transfer and ordinary cars keep the scalar seat map', () => {
  const color = driveVertex(ShaderLib.physical.vertexShader), depth = driveVertex(ShaderLib.depth.vertexShader, true)
  const shift = (source: string) => source.slice(source.indexOf('vec3 riderShift('), source.indexOf('mat2 turnWheel('))
  expect(shift(color)).toContain('drive.x * 1.35')
  expect(shift(depth)).toEqual(shift(color))
  for (const source of [color, depth]) expect(source).toContain('transformed += riderShift(position)')
  expect(scriptedCar(vehicle('sedan').mid!, .4)!.geometry.attributes.seatId.itemSize).toBe(1)
})

test('studio clones omit contact patches and keep the same passenger plan', () => {
  const model = vehicle('motorbike').near, swept = model.clone().setIndex([0, 1, 2])
  const g = scriptedCar(swept, .28, true, 1)!.geometry
  expect(g.attributes.occupied.getX(0)).toBe(3)
  expect(g.index!.array.some(i => g.attributes.surf.getX(i) === FX.shadow)).toBe(false)
})
