import assert from 'node:assert/strict'
import test from 'node:test'
import { Set as Stage } from './director.mjs'
import { impactSfx } from './physics-sfx.mjs'
import { checkedSounds } from './sound-cues.mjs'
import { listSfx } from './sound.mjs'

const clips = new Set(listSfx().filter(item => !item.loop).map(item => item.id))
const body = (material, fields) => ({spec:{material}, ...fields})
const hit = (a,b,fields) => ({a,b,time:57/120,energy:12,speed:2,slip:0,partA:0,partB:0,materialA:a.spec.material,materialB:b.spec.material,...fields})
const take = (sfx = 1) => ({sfx,stage:Object.assign(Object.create(Stage.prototype),{live:true,speechTime:.5})})
const cues = sim => checkedSounds(sim.stage.actionSounds?.values())
function play(event, gain) {
  const sim = take(gain)
  assert.equal(impactSfx(sim,event),true)
  const sounds = cues(sim)
  assert.equal(sounds.length,1)
  const [[name,at,level]] = sounds
  assert.ok(clips.has(name),`${name} must be a one-shot from the installed library`)
  assert.equal(at,event.time)
  assert.ok(level > 0 && level <= sim.sfx)
  return sounds[0]
}

test('physics clips require opt-in and live, energetic, nonliving contacts', () => {
  const sim = take(), a = body('wood'), b = body('stone'), e = hit(a,b)
  for (const disabled of [{}, {sfx:1,stage:{}}, take(0), take(NaN)]) assert.equal(impactSfx(disabled,e),false)
  sim.stage.live = false
  assert.equal(impactSfx(sim,e),false)
  sim.stage.live = true
  for (const fields of [{sensor:true}, {held:true}, {energy:0}, {energy:.49}, {speed:.59}, {energy:Infinity}, {time:NaN},
    {a:body('organic',{living:true})}, {b:body('glass',{target:{held:true}})}, {b:{spec:{sensor:true}}}]) {
    assert.equal(impactSfx(sim,{...e,...fields}),false)
  }
  assert.deepEqual(cues(sim),[])
  assert.equal(impactSfx(sim,e),true)
  assert.deepEqual(cues(sim),[play(e)])
})

test('material pairs and failure clips are installed one-shots, independent of collider order', () => {
  const materials = ['metal','stone','wood','ceramic','plastic','glass','rubber','cloth','organic']
  for (const x of materials) {
    const a = body(x)
    for (const y of materials) {
      const b = body(y)
      for (const fields of [{energy:1},{energy:70},{slip:6}]) {
        assert.deepEqual(play(hit(a,b,fields)),play(hit(b,a,fields)))
      }
    }
    for (const state of [{broken:true},{dents:1},{detached:true,damage:1,spec:{material:x,response:'topple'}}]) {
      play(hit(body(x,state),body('metal')))
    }
  }
  const metal = body('metal'), stone = body('stone'), car = body('metal',{wheels:[1]})
  assert.equal(play(hit(metal,stone))[0],'metal-clink')
  assert.equal(play(hit(metal,body('wood')))[0],'hammer-hit')
  assert.equal(play(hit(car,stone,{slip:9}))[0],'blade-scrape')
  assert.equal(play(hit(car,stone,{slip:9,partA:1}))[0],'box-thump')
  assert.equal(impactSfx(take(),hit(stone,car,{slip:9,partB:1,speed:1})),false)
  const loud = hit(metal,stone,{energy:1e12})
  assert.equal(play(loud,.4)[2],.4)
  assert.ok(play(hit(metal,stone),.4)[2] < .4)
})

test('only actual breakage, new dents and impact releases trigger failure clips', () => {
  const sim = take(), glass = body('glass',{damage:1}), wood = body('wood')
  glass.spec.response = 'fracture'
  impactSfx(sim,hit(glass,wood))
  glass.broken = true
  impactSfx(sim,hit(wood,glass,{time:.51,energy:.1}))
  assert.deepEqual(cues(sim).map(c=>c[0]),['glass-tap','glass-shatter'])
  wood.broken = true
  assert.deepEqual(play(hit(glass,wood)),play(hit(wood,glass)))
  assert.equal(play(hit(wood,body('metal',{dents:1})))[0],'wood-break')
  const panel = body('metal'), floor = body('stone')
  for (const [time,dents] of [[1,1],[2,1],[3,2]]) {
    panel.dents = dents
    impactSfx(sim,hit(panel,floor,{time}))
  }
  assert.deepEqual(cues(sim).slice(2).map(c=>c[0]),['hammer-hit','metal-clink','hammer-hit'])
  const post = body('metal',{detached:true,damage:1})
  post.spec.response = 'topple'
  impactSfx(sim,hit(post,floor,{time:4}))
  impactSfx(sim,hit(post,floor,{time:5}))
  assert.deepEqual(cues(sim).slice(-2).map(c=>c[0]),['bolt-snap','metal-clink'])
})

test('held pairs latch across parts and ticks; separate blows retain exact solver times and stable keys', () => {
  function record() {
    const sim = take(), a = body('metal'), b = body('stone'), c = body('metal')
    for (let i=0;i<180;i++) {
      impactSfx(sim,hit(i%2 ? a : b,i%2 ? b : a,{time:i/120,partA:i%3,energy:i+1}))
      impactSfx(sim,hit(c,b,{time:i/120})) // initially suppressed by the clip cooldown
    }
    impactSfx(sim,hit(a,b,{time:2}))
    assert.deepEqual(cues(sim).map(c=>c[1]),[0,2])
    return [...sim.stage.actionSounds]
  }
  assert.deepEqual(record(),record())
})

test('shard showers share a cooldown and land quietly after the initial break', () => {
  const sim = take(), pane = body('glass',{broken:true}), floor = body('stone')
  const shard = () => body('glass',{fragmentOf:pane})
  impactSfx(sim,hit(pane,body('metal'),{time:0}))
  impactSfx(sim,hit(shard(),floor,{time:.2}))
  impactSfx(sim,hit(shard(),shard(),{time:.6}))
  for (let i=0;i<100;i++) impactSfx(sim,hit(shard(),floor,{time:1+i/120}))
  const sounds = cues(sim)
  assert.deepEqual(sounds.map(c=>c.slice(0,2)),[['glass-shatter',0],['glass-tap',1]])
  assert.ok(sounds[1][2] < play(hit(body('glass'),floor))[2])
})

test('per-burst and per-second limits reserve room for damage; the shot budget is finite', () => {
  const sim = take(), floor = body('stone')
  for (const time of [0,.2,.4,.6,.8]) {
    for (const material of ['metal','wood','glass','plastic']) impactSfx(sim,hit(body(material),floor,{time}))
    impactSfx(sim,hit(body('glass',{broken:true}),floor,{time}))
  }
  assert.deepEqual(cues(sim).filter(c=>c[1]===0).map(c=>c[0]),['metal-clink','box-thump','glass-shatter'])
  assert.equal(cues(sim).length,8)
  for (let time=2;time<320;time++) impactSfx(sim,hit(body('rubber'),floor,{time}))
  assert.equal(cues(sim).length,256)
})
