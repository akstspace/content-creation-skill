// Exercise the shared outdoor defaults on an independent set with a distant
// vehicle. Keep geometry, lens, time and animation fixed for pixel comparisons.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkShaders, KIT, LIB, launch, open, serve } from '../kit/stage.mjs'
import profile from '../kit/exterior.json' with { type: 'json' }

const out = resolve(process.argv[2] ?? join(KIT, 'out/exterior-review'))
const library = JSON.parse(readFileSync(join(LIB, 'index.json'), 'utf8'))
mkdirSync(out, { recursive: true })
const server = await serve()
let browser
try {
  browser = await launch()
  const page = await open(browser, server.url, { name: 'exterior', size: [512,288], film: true,
    studio: true, place: '13.1,74.9', cast: 2, range: 140, foliage: false, map: join(LIB, 'studio-map') })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,600)) })
  await page.evaluate(async library => {
    const { Set } = await import('/kit/director.mjs')
    const S = new Set({ studio:0xc2d5e0, lighting:'daylight', captions:false }, 24, library)
    await S.start()
    S.structure([[60,.25,70,0,0,-.125]], { material:'tex:flagstone' })
    S.structure([[32,6,.45,10,0,3,0xe5cc9c]], { material:'tex:aged-lime', blend:'multiply' })
    S.structure([-8,-4,0,4,8].flatMap(s => [
      [.35,4.6,.38,5,s,2.3,0x68422b], [3.8,.24,.31,5,s,4.5,0x875339],
      [2.4,2.6,.21,9.7,s,2,0x274946],
    ]))
    S.put('van', 0, -.7, { colour:0x33536c, turn:126, driver:false, passengers:0 })
    S.put('bench-slat', 2, 4.1, { turn:163 })
    S.put('lamp-classic', 2.4, 5.7)
    await S.ready()
    S.shoot({d:-42,s:-12,y:14}, {d:0,s:0,y:1.04}, 11)
    const canvas = Object.assign(document.createElement('canvas'), { width:innerWidth, height:innerHeight })
    const ctx = canvas.getContext('2d', { willReadFrequently:true })
    let first
    window.capture = ({ frameHour, ...shot }) => {
      S.shot = shot
      S.hour = frameHour
      gt.resetExposure(shot.exposure)
      // Inspect the very first draw, including reflections after a change of rig.
      S.step(true, 0)
      if (gt.renderer.getContext().isContextLost()) throw new Error('WebGL context lost')
      ctx.drawImage(gt.renderer.domElement, 0, 0)
      const pixels = ctx.getImageData(0, 0, innerWidth, innerHeight).data
      first ??= pixels
      let changed = 0, max = 0
      for (let i=0; i<pixels.length; i+=4) {
        const diff = Math.max(...[0,1,2].map(c => Math.abs(pixels[i+c]-first[i+c])))
        if (diff > 1) changed++
        max = Math.max(max, diff)
      }
      return { changed, max, hour:S.hour, ...S.resolvedLighting, views:gt.culling.stats.views,
        shadowRange:gt.sky.sun.shadow.camera.far, fadeStart:gt.sky.fog.near, png:canvas.toDataURL('image/png').split(',')[1] }
    }
  }, library)
  const results = {}
  for (const [name, shot] of Object.entries({
    defaults: {}, explicit: { hour:profile.hour, exposure:profile.exposure.day, effects:{ ...profile.effects,locationGrade:0 } },
    'no-ao': { effects:{ ao:0 } }, 'no-probe': { effects:{ reflections:0 } },
    'no-haze': { effects:{ fogDensity:0 } }, 'metered': { exposure:'auto' },
    'fixed-day': { hour:9, frameHour:15, exposure:.83 }, 'fixed-night': { hour:9, frameHour:0, exposure:.83 },
    night: { hour:0 }, 'after-night': {}, indoor: { lighting:'studio' }, restored: {},
  })) {
    const { png, ...record } = await page.evaluate(shot => capture(shot), shot)
    checkShaders(page)
    assert.deepEqual(errors, [])
    results[name] = record
    writeFileSync(join(out, `${name}.png`), Buffer.from(png, 'base64'))
    console.log(name, 'changed pixels:', record.changed, 'max delta:', record.max, 'views:', record.views)
  }
  writeFileSync(join(out, 'report.json'), JSON.stringify(results, null, 2) + '\n')
  const { defaults, explicit, indoor, night, restored } = results
  assert.deepEqual(explicit.effects, { ...profile.effects,locationGrade:0 })
  assert.ok(explicit.changed > 10, 'Automatic daylight grade did not affect the set')
  assert.equal(defaults.hour, profile.hour)
  assert.equal(defaults.exposure, profile.exposure.day)
  assert.equal(defaults.shadowRange, 140)
  assert.ok(defaults.fadeStart > 140, 'A custom set must not fade out like distant map tiles')
  assert.equal(indoor.shadowRange, 42)
  assert.equal(indoor.exposure, 'auto')
  assert.equal(night.exposure, profile.exposure.night)
  assert.equal(results.metered.exposure, 'auto')
  assert.equal(results['fixed-day'].hour, 15)
  assert.equal(results['fixed-night'].hour, 0)
  assert.equal(results['fixed-day'].exposure, .83)
  assert.equal(results['fixed-night'].exposure, .83)
  // The cold-start draw also primes the HDR targets. Compare warm draws.
  assert.equal(explicit.views - results['no-probe'].views, 6)
  for (const key of ['no-ao','no-probe','no-haze']) assert.ok(results[key].changed > 10, key)
  for (const key of ['after-night', 'restored']) assert.ok(results[key].max <= 1, `${key}: default exposure or rig drifted`)
} finally { await browser?.close(); server.close() }
