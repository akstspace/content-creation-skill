import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Simulation } from './physics.mjs'

async function strike(t, limits) {
  const sim = new Simulation({ scene:new T.Scene() }, { floor:false, gravity:0 })
  t.after(() => sim.dispose())
  await sim.ready()
  function box(x, y, height, options) {
    const mesh = new T.Mesh(new T.BoxGeometry(.2, height, .2))
    mesh.position.set(x, y, 0)
    return sim.body(mesh, { mode:'dynamic', mass:1, response:'none', friction:0,
      restitution:0, linearDamping:0, ccd:false, ...options })
  }
  const base = box(0, -1, .2, { mode:'fixed' })
  const target = box(0, 0, 1.2, {
    shapes:[.4, 1].map(y => ({ type:'box', center:[0,y,0], size:[.2,.2,.2] })),
  })
  const striker = box(-.19, .7, 1, { velocity:[6,0,0] })
  const link = sim.joint(base, target, { type:'fixed', anchorA:[0,1,0], anchorB:[0,0,0], ...limits })
  // After the collision, a separate push should move only the released target.
  target.impulse([0,0,2], { at:2/sim.hz })
  sim.advance(0)
  return { sim, target, striker, link }
}

test('one solved compound impact snaps the weld before listeners run and leaves the target free', async t => {
  const { sim, target, link } = await strike(t, { breakTorqueImpulse:.1 })
  const live = link.joint
  const off = sim.onImpact(hit => {
    assert.ok(link.broken)
    assert.equal(link.brokenAt, hit.time)
    assert.equal(link.reason, 'torque')
    assert.equal(live.isValid(), false)
  })
  sim.advance(1/sim.hz)
  off()
  assert.equal(sim.events.length, 1)
  const [hit] = sim.events
  assert.ok(hit.impulse > 0)
  assert.equal(link.brokenAt, 1/sim.hz)
  assert.equal(sim.runtime.world.impulseJoints.len(), 0)
  sim.advance(.1)
  assert.ok(target.rb.worldCom().z > .1)
  assert.equal(link.brokenAt, hit.time)
})

test('an unbreakable weld or an unsolved contact leaves the joint active', async t => {
  for (const unsolved of [false, true]) {
    const { sim, striker, link } = await strike(t, unsolved ? { breakImpulse:.01 } : {})
    if (unsolved) striker.colliders[0].setSolverGroups(0)
    sim.advance(1/sim.hz)
    assert.equal(sim.events.length, 1)
    assert.equal(sim.events[0].impulse === 0, unsolved)
    assert.ok(!link.broken && link.joint.isValid())
  }
})
