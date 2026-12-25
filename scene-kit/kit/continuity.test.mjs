import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareStreet, clearOpening } from './continuity.mjs'
import { Set as FilmSet } from './director.mjs'

function street() {
  const person = () => ({ on: true, x: 0, z: 5 })
  const walkers = {
    people: [person()], riders: [person()], free(p) { p.on = false },
    clear() { for (const p of [...this.people, ...this.riders]) this.free(p) }
  }
  return {
    crowd: { density: 1, walkers },
    fauna: { amount: 1, all: [person()], clear() { for (const b of this.all) b.on = false },
      get density() { return this.amount }, set density(v) { this.amount = v; if (!v) this.clear() } },
    traffic: { group: { visible: true }, cars: Array.from({ length: 10 }, person) }
  }
}

test('zero settings and studio retire existing street life before setup', () => {
  for (const film of [{ traffic: 0, crowd: 0, animals: 0 }, { studio: true, traffic: 1, crowd: 1, animals: 1 }]) {
    const gt = street(), { crowd, traffic, fauna } = gt
    prepareStreet(gt, film)
    assert.deepEqual([crowd.density, traffic.count, fauna.density], [0, 0, 0])
    assert.equal(traffic.group.visible, false)
    for (const p of [...crowd.walkers.people, ...crowd.walkers.riders, ...traffic.cars, ...fauna.all]) assert.equal(p.on, false)
  }
})

test('defaults and reduced densities apply to a warm stage', () => {
  const gt = street(), { crowd, traffic, fauna } = gt
  prepareStreet(gt, {})
  assert.deepEqual([crowd.density, traffic.count, fauna.density], [0.4, 12, 1])
  assert.equal(traffic.cars.filter(c => c.on).length, 10)
  prepareStreet(gt, { traffic: 0.25, crowd: 0.2, animals: 0.3 })
  assert.equal(traffic.cars.filter(c => c.on).length, 3)
  assert.equal(traffic.group.visible, true)
  assert.equal(fauna.all[0].on, false)
  assert.equal(crowd.walkers.people[0].on, false)
})

test('sightline clearing is optional and ends before the first live frame', () => {
  const { walkers } = street().crowd
  const set = { film: {}, cam: { x: 0, z: 0, tx: 0, tz: 10 }, actors: new Map() }
  for (const [live, clearCrowd, expected] of [[true, undefined, true], [false, false, true], [false, undefined, false]]) {
    set.live = live; set.film.clearCrowd = clearCrowd
    clearOpening(set, walkers, 3.2)
    assert.equal(walkers.people[0].on, expected)
    assert.equal(walkers.riders[0].on, expected)
  }
})

test('director uses timed speech without gestures and respects explicit zero', (t) => {
  globalThis.gt = { crowd: { self() {} } }
  t.after(() => { delete globalThis.gt })
  const a = { name: 'A', show: true, x: 0, z: 0, heading: 0, face: null, dressed: 'ready', act: {}, p: { act: {} } }
  const set = { actors: [a], level: () => 0, fps: 24, cues: [{ by: 'A', at: 0, long: 1, mouth: [0.8] }] }
  const step = () => { FilmSet.prototype.act_.call(set, 1 / 24); return a.p.act.mouth }
  assert.equal(step(), 0)
  set.speechTime = 0
  assert.equal(step(), 0.8)
  a.act.mouth = 0
  assert.equal(step(), 0)
  delete a.act.mouth; a.act.talk = 1; set.speechTime = 1
  assert.equal(step(), 0)
})
