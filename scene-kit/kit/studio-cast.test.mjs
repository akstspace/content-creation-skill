import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { check } from './check.mjs'

const testFilm = async (t, options, action = '', setup = `S.pet=S.put('dog-husky')`, min = 0) => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-cast-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'film.mjs')
  writeFileSync(file, `export default {studio:true,${options},shots:[{id:'scene',
    min:${min},setup(S){${setup}},frame(S,t,k){${action};S.shoot({d:4,s:0,y:1},S.pet)}}]}`)
  return (await check(file)).errors
}

test('check keeps weather ramps inside the shot on rehearsal, live and replay samples', async t => {
  const ramp = `if (t >= S.long || k < 0 || k >= 1) throw Error('outside shot'); S.weather = { rain:k, snow:1-k }`
  for (const length of [.8, 1, 3.8]) assert.deepEqual(await testFilm(t, `lighting:'daylight'`, ramp, undefined, length), [])
})

test('compact studio cast respects body and layer limits', async t => {
  assert.deepEqual(await testFilm(t, `castSlots:2,characters:['mara','june']`), [])
  assert.match((await testFilm(t, `castSlots:2,characters:['mara','june','kofi']`)).join(' '), /at most 2/)
  assert.match((await testFilm(t, `castSlots:1`)).join(' '), /castSlots/)
  assert.match((await testFilm(t, `castSlots:4,studio:false,place:'52.37,4.89'`)).join(' '), /castSlots/)
  assert.deepEqual(await testFilm(t, `castSlots:4,studio:false,crowd:0,place:'52.37,4.89'`), [])
})

test('check weather, on-action sounds and authored cue duration before filming', async t => {
  assert.deepEqual(await testFilm(t, `lighting:'daylight',weather:'rainy',weatherSound:.3`, `if(t>=.1) S.sfx('tick')`), [])
  assert.match((await testFilm(t, `weather:'squall'`)).join(' '), /weather preset/)
  assert.match((await testFilm(t, `lighting:'daylight'`, `S.weather={rain:2}`)).join(' '), /S.weather.rain/)
  assert.match((await testFilm(t, 'weatherSound:4')).join(' '), /weatherSound/)
  assert.match((await testFilm(t, 'music:false', `if(t>.05) S.sfx('no-such-clip')`)).join(' '), /no noise/)
  assert.match((await testFilm(t, 'music:false', `S.sfx('pop',{seconds:3})`)).join(' '), /duration/)
  assert.deepEqual(await testFilm(t, 'music:false', `if (t >= .15) S.sfx('door-latch',{at:.15}); if (t >= .4) S.sfx('step-gravel',{key:'step-1'})`), [])
})

test('check physics registration and reject actions hidden in rehearsal', async t => {
  const setup = `S.physics({hz:120}); S.pet=S.put('sedan',0,0,{physics:true});
    S.bin=S.body(S.put('bin-wheelie',1,1)); S.bin.impulse([2,0,0],{at:.75})`
  assert.deepEqual(await testFilm(t,'castSlots:2','',setup),[])
  assert.match((await testFilm(t,'castSlots:2',`S.bin.impulse([1,0,0])`,setup)).join(' '),/setup/)
  assert.deepEqual(await testFilm(t,'castSlots:2',`if (!S.physics().targets.has(S.pet)) throw Error('unregistered')`),[])
  assert.match((await testFilm(t,'castSlots:2,physics:false',`S.physics()`)).join(' '),/setup/)
  assert.match((await testFilm(t,'castSlots:2',`S.physics({gravity:5})`)).join(' '),/Configure physics once/)
  assert.match((await testFilm(t,'castSlots:2','',`S.pet=S.put('cat',0,0,{physics:{response:'dent'}})`)).join(' '),/non-destructive/)
  assert.match((await testFilm(t,'castSlots:2','',`S.pet=S.put('sedan',0,0,{physics:{mass:-1}})`)).join(' '),/mass/)
  assert.deepEqual(await testFilm(t,'castSlots:2',`if (S.simulation) throw Error('registered excluded actor')`,
    `S.pet=S.move(S.actor('extra',{physics:false}),0,0)`),[])
  assert.match((await testFilm(t,'castSlots:2','',`S.pet=S.actor('extra',{physics:{mass:3}})`)).join(' '),/Actor physics/)
})

test('check set lighting, directional softboxes and paint limits before opening the stage', async t => {
  assert.deepEqual(await testFilm(t, `lighting:'daylight'`, '', `S.pet=S.put('cat'); S.softbox(1,.8,2,{aim:[0,0,.4]})`), [])
  assert.match((await testFilm(t, `lighting:'sky'`)).join(' '), /lighting/)
  assert.match((await testFilm(t, `studio:false,place:'52.37,4.89',lighting:'studio'`)).join(' '), /lighting/)
  assert.match((await testFilm(t, `lighting:'studio'`, '', `S.softbox(1,1,1,{aim:[1,1,1]})`)).join(' '), /softbox/)
  assert.match((await testFilm(t, `lighting:'studio'`, '', `S.paint(S.put('dog-husky'),{metal:1.5})`)).join(' '), /metal/)
})

test('report a procedural pose that would be ignored by an imported animal', async t => {
  const errors = await testFilm(t, 'castSlots:2', `S.pet.do='sit'`)
  assert.equal(errors.length, 1)
  assert.match(errors[0], /dog-husky.*imported.*sit/)
})

test('check linear exposure gain, f-stop and focal depth on every take', async t => {
  assert.deepEqual(await testFilm(t, 'exposure:.96,aperture:2.8', 'S.focus=2.2'), [])
  assert.deepEqual(await testFilm(t, `lighting:'daylight',exposure:'auto'`), [])
  assert.match((await testFilm(t, `exposure:'1.16'`)).join(' '), /exposure/)
  assert.match((await testFilm(t, 'exposure:0')).join(' '), /exposure/)
  assert.match((await testFilm(t, 'aperture:-1')).join(' '), /aperture/)
  assert.match((await testFilm(t, 'aperture:1.4', 'S.focus=Infinity')).join(' '), /focus/)
})

test('check phase values for an individually timed animal', async t => {
  const place = seed => `S.pet=S.put('sheep',1,0,{idleSeed:${seed}})`
  assert.deepEqual(await testFilm(t, 'castSlots:2', '', place(.32)), [])
  for (const seed of [-.01, 1, NaN]) assert.match((await testFilm(t, 'castSlots:2', '', place(seed))).join(' '), /idleSeed/)
})

test('studios can omit foliage atlases only when no plant needs them', async t => {
  assert.deepEqual(await testFilm(t, 'foliage:false'), [])
  for (const id of ['tree:plane', 'pot-olive']) {
    const plant = `S.pet=S.put('${id}')`
    assert.deepEqual(await testFilm(t, 'foliage:true', '', plant), [])
    assert.match((await testFilm(t, 'foliage:false', '', plant)).join(' '), /foliage:false/)
  }
})
