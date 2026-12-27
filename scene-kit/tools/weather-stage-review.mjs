// node tools/weather-stage-review.mjs [outdir] — one fixed daylight courtyard, one page.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkShaders, KIT, LIB, launch, open, serve } from '../kit/stage.mjs'

const out = resolve(process.argv[2] ?? join(KIT, 'out/weather-stage-review'))
const library = JSON.parse(readFileSync(join(LIB, 'index.json'), 'utf8'))
mkdirSync(out, { recursive: true })
const server = await serve()
let browser
try {
  browser = await launch()
  const page = await open(browser, server.url, { name:'weather-stage', size:[480,270], quality:'high',
    film:true, studio:true, foliage:true, cast:2, range:60, map:join(LIB, 'studio-map') })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,600)) })
  await page.evaluate(async library => {
    const { Set } = await import('/kit/director.mjs')
    const S = new Set({ studio:0xc2d5df, lighting:'daylight', hour:16, captions:false,
      effects:{ reflections:0, grain:0 } }, 24, library)
    await S.start()
    S.structure([[26,.2,26,0,0,-.1], [20,.12,.46,4.8,0,3.06],
      [1.32,.19,1.32,.7,-1.85,.095]], { material:'tex:flagstone' })
    S.structure([[1.1,.02,1.1,.7,-1.85,.19,0x483424]])
    S.structure([[20,3,.32,4.8,0,1.5,0xf5cea2],
      ...[1.2,3.6].map(s => [.34,3.2,.56,4.8,s,1.6,0xffe6c6]),
    ], { material:'tex:aged-lime', blend:'multiply' })
    // The upper gate and plaster give a stationary backdrop for falling particles.
    S.structure([[2.1,2.4,.09,4.58,2.4,1.2,0x142629],
      ...Array.from({ length:12 }, (_, i) => [.16,2.38,.04,4.52,1.465 + i*.17,1.19,0x29504d]),
      ...[.34,2.05].map(y => [2.04,.1,.04,4.48,2.4,y,0x193833]),
    ], { finish:'satin' })
    S.put('tree:orange', .7, -1.85, { scale:.73, up:.2 })
    S.put('bench-slat', -.55, .1, { turn:163 })
    S.put('pot-flowers', .25, 1.58)
    S.put('pot-olive', 1.4, 3.72, { scale:1.1 })
    const cover = S.structure([[1,.7,.018,-7.69,-1,1.66,0x714732]], { finish:'plaster' })
    cover.visible = false; cover.castShadow = false
    await S.ready()
    S.shoot({ d:-8, s:-1, y:1.66 }, { d:.4, s:0, y:1.33 }, 30)

    const w = innerWidth, h = innerHeight, refs = new Map()
    const ctx = Object.assign(document.createElement('canvas'), { width:w, height:h }).getContext('2d', { willReadFrequently:true })
    function draw(preset, frame, seconds) {
      if (S.shot?.weather !== preset) S.shot = { weather:preset }
      S.weather = frame
      gt.resetExposure(undefined)
      S.step(true, seconds)
      if (gt.renderer.getContext().isContextLost()) throw new Error('WebGL context lost')
    }
    // Prime the HDR targets once. Every subsequent change is measured on its first draw.
    draw('clear', undefined, 0)
    window.capture = ({ name, preset, frame, seconds, against }) => {
      draw(preset, frame, seconds)
      ctx.drawImage(gt.renderer.domElement, 0, 0, w, h)
      const pixels = ctx.getImageData(0, 0, w, h).data
      refs.set(name, pixels)
      const ref = refs.get(against)
      let total = 0, max = 0, changed = 0, crown = 0, air = 0, sum = 0, squares = 0
      for (let i=0; i<pixels.length; i+=4) {
        const luma = (pixels[i] + 2*pixels[i+1] + pixels[i+2]) / 4
        sum += luma; squares += luma*luma
        const r = Math.abs(pixels[i]-ref[i]), g = Math.abs(pixels[i+1]-ref[i+1]), b = Math.abs(pixels[i+2]-ref[i+2])
        total += r + g + b
        max = Math.max(max, r, g, b)
        if (r + g + b < 12) continue
        changed++
        const x = (i/4 % w)/w, y = Math.floor(i/4/w)/h
        if (y < .5 && x < .48) crown++
        if (y < .5 && x > .52 && x < .8) air++
      }
      const contrast = Math.sqrt(Math.max(0, squares/(w*h) - (sum/(w*h))**2))
      return { png:ctx.canvas.toDataURL('image/png').split(',')[1], hour:S.hour,
        weather:S.resolvedWeather, lighting:S.resolvedLighting,
        stats:{ contrast:+contrast.toFixed(2), changed, crown, air, max, mean:+(total/(3*w*h)).toFixed(5) } }
    }
    window.coverLens = () => { cover.visible = true }
    // Both paths advance all the same ticks. Sparse review draws only the
    // endpoints of an animated storm, including a change across north.
    window.turn = sparse => {
      S.airPath = undefined
      S.shot = { weather:'storm' }; S.live = true
      for (let i=0; i<5; i++) {
        S.weather = { windDirection:345+7*i, rain:.4+.1*i }
        S.step(!sparse || !i, 63+i/24)
      }
    }
  }, library)

  const report = {}, states = {}
  async function take(name, preset = name, against = 'clear', frame, seconds = 0) {
    const { png, stats, ...state } = await page.evaluate(args => capture(args), { name, preset, against, frame, seconds })
    checkShaders(page)
    assert.deepEqual(errors, [])
    writeFileSync(join(out, `${name}.png`), Buffer.from(png, 'base64'))
    states[name] = state
    const { rain, snow, hail, wind, windDirection, wetness, snowCover } = state.weather
    const { fogDensity, overcast } = state.lighting.effects
    report[name] = { against, seconds, ...stats, rain, snow, hail, wind, windDirection, wetness, snowCover, fogDensity, overcast }
    console.log(`${name} vs ${against}: ${stats.changed} changed pixels, mean ${stats.mean}, max ${stats.max}`)
  }
  await take('clear')
  await take('windy')
  const reverse = (report.windy.windDirection + 180) % 360
  await take('wind-reversed', 'windy', 'windy', { windDirection:reverse })
  await take('wind-later', 'windy', 'windy', undefined, .75)
  for (const preset of ['drizzle','storm','fog']) await take(preset)
  const particles = { hail:'hail', snow:'snow', rainy:'rain' }
  for (const [preset, kind] of Object.entries(particles)) {
    await take(preset)
    // Pin the derived surface, haze and water response when releasing just the particles.
    const { wetness, snowCover, effects:{ fogDensity, waterRain } } = states[preset].weather
    const frame = { [kind]:0, wetness, snowCover, fogDensity }
    if (waterRain !== undefined) frame.waterRain = waterRain
    await take(`${preset}-off`, preset, preset, frame)
  }
  await take('rain-later', 'rainy', 'rainy', undefined, .5)
  await take('rain-replay', 'rainy', 'rainy')
  await take('restored', 'clear')
  for (const sparse of [false,true]) {
    await page.evaluate(sparse => turn(sparse), sparse)
    await take(sparse ? 'turn-sparse' : 'turn-full', 'storm', sparse ? 'turn-full' : 'storm', { windDirection:380, rain:.9 }, 63+5/24)
  }
  await page.evaluate(() => coverLens())
  await take('covered', 'rainy')
  const { wetness, effects:{waterRain, fogDensity} } = states.covered.weather
  await take('covered-off','rainy','covered',{rain:0, wetness, waterRain, fogDensity})
  writeFileSync(join(out, 'report.json'), JSON.stringify(report) + '\n')

  for (const [name, stats] of Object.entries(report)) {
    if (!name.startsWith('covered')) assert.ok(stats.contrast > 5, `${name}: blank or flat frame`)
    assert.equal(states[name].lighting.effects.reflections, 0)
  }
  assert.equal(report.clear.rain + report.clear.snow + report.clear.hail + report.clear.wetness, 0)
  assert.ok(report.windy.wind > report.clear.wind, 'Windy preset did not strengthen wind')
  assert.ok(report.drizzle.rain > 0 && report.drizzle.rain < report.rainy.rain && report.rainy.rain < report.storm.rain)
  assert.ok(report.fog.fogDensity > report.clear.fogDensity && report.fog.changed > 100, 'Missing fog')
  assert.equal(report['wind-reversed'].windDirection, reverse)
  assert.equal(report['wind-reversed'].wind, report.windy.wind)
  assert.equal(report['wind-later'].windDirection, report.windy.windDirection)
  for (const name of ['windy','wind-reversed','wind-later']) assert.ok(report[name].crown > 40, `${name}: still canopy`)
  for (const [preset, kind] of Object.entries(particles)) {
    const on = states[preset], off = states[`${preset}-off`]
    assert.ok(on.weather[kind] > 0)
    assert.deepEqual(off, { ...on, weather:{ ...on.weather, [kind]:0 } }, `${preset}: isolation changed other controls`)
    assert.ok(report[`${preset}-off`].air > 8, `${preset}: missing airborne precipitation`)
  }
  assert.ok(report['rain-later'].air > 8, 'Rain did not move over the gate')
  assert.equal(report['covered-off'].max, 0, 'Precipitation penetrated a near opaque surface')
  for (const name of ['rain-replay','restored','turn-sparse']) {
    const { against, mean, changed } = report[name]
    assert.deepEqual(states[name], states[against])
    assert.ok(mean < .02 && changed < 4, `${name}: first frame drifted from ${against}`)
  }
} finally { await browser?.close(); server.close() }
