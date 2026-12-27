import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { check } from './check.mjs'

const testFilm = async (t, options, action = '', setup = `S.pet=S.put('dog-husky')`) => {
  const dir = mkdtempSync(join(tmpdir(), 'kit-cast-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'film.mjs')
  writeFileSync(file, `export default {studio:true,${options},shots:[{id:'scene',
    setup(S){${setup}},frame(S,t){${action};S.shoot({d:4,s:0,y:1},S.pet)}}]}`)
  return (await check(file)).errors
}

test('compact studio cast respects body and layer limits', async t => {
  assert.deepEqual(await testFilm(t, `castSlots:2,characters:['mara','june']`), [])
  assert.match((await testFilm(t, `castSlots:2,characters:['mara','june','kofi']`)).join(' '), /at most 2/)
  assert.match((await testFilm(t, `castSlots:1`)).join(' '), /castSlots/)
  assert.match((await testFilm(t, `castSlots:4,studio:false,place:'52.37,4.89'`)).join(' '), /castSlots/)
  assert.deepEqual(await testFilm(t, `castSlots:4,studio:false,crowd:0,place:'52.37,4.89'`), [])
})

test('check physics registration and reject actions hidden in rehearsal', async t => {
  const setup = `S.physics({hz:120}); S.pet=S.put('sedan',0,0,{physics:true});
    S.bin=S.body(S.put('bin-wheelie',1,1)); S.bin.impulse([2,0,0],{at:.75})`
  assert.deepEqual(await testFilm(t,'castSlots:2','',setup),[])
  assert.match((await testFilm(t,'castSlots:2',`S.bin.impulse([1,0,0])`,setup)).join(' '),/setup/)
  assert.match((await testFilm(t,'castSlots:2',`S.physics()`)).join(' '),/setup/)
  assert.match((await testFilm(t,'castSlots:2','',`S.pet=S.put('cat',0,0,{physics:{response:'dent'}})`)).join(' '),/non-destructive/)
  assert.match((await testFilm(t,'castSlots:2','',`S.pet=S.put('sedan',0,0,{physics:{mass:-1}})`)).join(' '),/mass/)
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
