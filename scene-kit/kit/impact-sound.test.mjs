import assert from 'node:assert/strict'
import test from 'node:test'
import { Simulation } from './physics.mjs'
import { impactSound } from './impact-sound.mjs'

test('collision audio is opt-in, seeded, bounded and coalesces rapid contacts', () => {
  const sim = new Simulation({}, {sound:.7}), silent = new Simulation({})
  const a = { root:{}, spec:{mass:3,material:'glass'}, broken:true }, b = {spec:{material:'stone'}}
  const event = { a,b,time:.5,energy:65,materialA:'glass',materialB:'stone' }
  silent.record(event); sim.record({...event,sensor:true}); sim.record({...event,energy:0})
  assert.equal(silent.cues.length,0); assert.equal(sim.cues.length,0)
  sim.record(event); sim.record({...event,time:.54,energy:400}); sim.record({...event,time:.72})
  assert.deepEqual(sim.cues.map(c=>c.time),[.5,.72]); assert.ok(sim.cues[0].gain>sim.cues[1].gain)
  assert.equal(sim.cues[0].material,'glass')
  const render = cue=>impactSound(cue,44100)
  const first = render(sim.cues[0]); assert.deepEqual(first,render(sim.cues[0])); assert.notDeepEqual(first,render(sim.cues[1]))
  sim.record({...event,a:{...a,broken:false,fragmentOf:a},time:.73})
  const chip=sim.cues.at(-1)
  assert.equal(chip.time,.73); assert.equal(chip.chip,true)
  assert.ok(render(chip).length < first.length/3 && chip.gain < sim.cues[1].gain)
  for (const material of ['glass','ceramic','metal','stone','plastic','wood','rubber','cloth','organic']) {
    const sound=render({material,seed:12})
    assert.ok(sound.every(v=>Number.isFinite(v) && Math.abs(v)<=1))
    assert.equal(sound[0],0); assert.equal(sound.at(-1),0)
    assert.ok(sound.reduce((s,v)=>s+v*v,0)>5)
  }
})
