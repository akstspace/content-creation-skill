import test from 'node:test'
import assert from 'node:assert/strict'
import { Set as Stage } from '../kit/director.mjs'
import { compareCamera, pose, selection } from './world-review.mjs'

test('review inputs must name distinct complete stills inside the output folder', () => {
  const film = { studio:true, frame() {} }, studies = { outside: { place:'51,0', frame() {} }, 'room-2':film }
  assert.deepEqual(selection(studies), ['outside','room-2'])
  assert.deepEqual(selection(studies, 'room-2'), ['room-2'])
  for (const bad of ['outside,outside', 'constructor', 'missing', '../x', '']) assert.throws(() => selection(studies, bad))
  assert.throws(() => selection({ bad:{} }))
  for (const bad of [{ lockScene:false }, { fps:0 }, { preRoll:-1 }, { startTime:Infinity }, { wind:0 }, { wetness:.7 }]) {
    assert.throws(() => selection({ bad:{ ...studies.outside, ...bad } }))
  }
})

test('a renderer comparison holds lens, lighting, weather, source modules and map constant', () => {
  const before = { id:'view', size:[1280,720], camera:{ x:0, fov:45 }, hour:9, place:'51,0' }
  compareCamera(before, { ...before, stage:'candidate', reference:'../ref.png', map:{ loading:0 } })
  for (const diff of [{ camera:{ x:0, fov:46 } }, { hour:11 }, { source:'edited' }, { size:[640,360] }, { place:'52,0' },
    { details:['1:generated'] }, { range:120 }, { castSlots:2 }, { foliage:false }, { compass:true }, { traffic:0 },
    { lighting:'daylight' }, { studio:0xffffff }, { focus:2 }, { effects:{ grain:.1 } }, { weather:{ wetness:.4 } },
    { preRoll:0 }, { startTime:2 }]) {
    assert.throws(() => compareCamera(before, { ...before, ...diff }), /differs from baseline/)
    assert.throws(() => compareCamera({ ...before, ...diff }, before), /differs from baseline/)
  }
})

function studio(options) {
  const calls = []
  const film = { studio:true, frame(S, t, k) { calls.push(['frame', t, k, !!S.live]) }, ...options }
  const S = Object.assign(Object.create(Stage.prototype), { film, shot:film, fps:4, cam:{ x:1 }, say() {},
    step(draw, time) {
      calls.push(['step', draw, time])
      this.weatherTime = time
      this.resolvedWeather = this.weatherAt()
      if (draw || this.live) this.resolvedLighting = { exposure:1.04, effects:{ grain:0 } }
    },
    simulation:{ runtime:{ rehearse(dt) { calls.push(['physics', dt]) } } } })
  return { calls, S, gt:{ resetExposure() { calls.push(['reset']) } } }
}

test('pose rehearses in shot time, offsets world time and primes wet reflections once', async () => {
  const scene = studio({ preRoll:.49, startTime:3, weather:{ wetness:.8 }, lighting:'daylight' })
  const shot = await pose(scene)
  assert.equal(shot.lighting, 'daylight')
  assert.equal(shot.exposure, 1.04)
  assert.deepEqual(shot.effects, { grain:0 })
  assert.equal(shot.weather.wetness, .8)
  assert.deepEqual(shot.weather, scene.S.resolvedWeather)
  assert.deepEqual(scene.calls, [
    ['frame', -.5, 0, false], ['step', false, 2], ['step', false, 2.25],
    ['frame', -.5, 0, false], ['step', false, 2.5],
    ['frame', -.25, 0, false], ['step', true, 2.75],
    ['physics', .25], ['reset'], ['frame', 0, 0, true], ['step', true, 3],
  ])
})

test('the last rehearsal reads weather from the frame before deciding to draw', async () => {
  const scene = studio({ lighting:'daylight', preRoll:.5,
    frame(S, t) { S.weather = t === -.25 ? 'rainy' : 'clear' } })
  const shot = await pose(scene)
  assert.deepEqual(scene.calls.filter(([kind, draw]) => kind === 'step' && draw), [
    ['step', true, -.25], ['step', true, 0],
  ])
  assert.equal(shot.weather.wetness, 0)
})

test('zero pre-roll skips physics rehearsal and starts live after settling', async () => {
  const scene = studio({ preRoll:0 })
  const shot = await pose(scene)
  assert.equal(shot.weather.wetness, 0)
  assert.equal(shot.hour, 9.5)
  assert.deepEqual(scene.calls, [
    ['frame', -0, 0, false], ['step', false, -.5], ['step', false, -.25],
    ['reset'], ['frame', 0, 0, true], ['step', true, 0],
  ])
})

test('a camera that returns to its initial pose after moving still fails', async () => {
  await assert.rejects(pose(studio({ frame(S, t) { S.cam.x = t === -.25 ? 2 : 1 } })), /Camera moved/)
})
