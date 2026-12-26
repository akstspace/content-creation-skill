import assert from 'node:assert/strict'
import test from 'node:test'
import { Set as Stage } from './director.mjs'

test('a rounded turn follows the tangent and keeps a constant lane offset', () => {
  const stage = Object.create(Stage.prototype)
  const path = stage.route([[0,0],[10,0,4],[10,10]])
  assert.ok(Math.abs(path.length - (12 + 2*Math.PI)) < 1e-7)
  const mid = path.at(6 + Math.PI), lane = path.at(6 + Math.PI, 1)
  assert.ok(Math.abs(mid.turn - 45) < 1e-7)
  assert.ok(Math.abs(Math.hypot(lane.d-mid.d, lane.s-mid.s) - 1) < 1e-7)
  assert.throws(() => stage.route([[0,0],[1,0,4],[1,10]]), /overlap/)
  assert.throws(() => stage.route([[0,0],[0,0]]), /Repeated/)
})

test('a lane change steers along the displaced path, including pre-roll', () => {
  const stage = Object.create(Stage.prototype), path = stage.route([[0,0],[50,0]])
  const vehicle = { to(d,s,turn) { return { d,s,turn } } }
  const p = stage.drive(vehicle, path, 12, m => m*.1)
  assert.equal(p.d,12)
  assert.ok(Math.abs(p.s-1.2) < 1e-8)
  assert.ok(Math.abs(p.turn-Math.atan(.1)*180/Math.PI) < 1e-8)
  assert.deepEqual(stage.drive(vehicle,path,-3,-1), {d:-3, s:-1, turn:0})
})
