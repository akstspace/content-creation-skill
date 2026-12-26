// A repeatable, silent studio exposure test using the real film renderer.
// Freeze the performance and camera to isolate changes in shade and reflections.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { character } from '../kit/load.mjs'
import { mediaTool } from '../kit/programs.mjs'
import { mayStart } from '../kit/resources.mjs'
import { launch, open, serve, KIT, LIB } from '../kit/stage.mjs'

const out = resolve(process.argv[2] ?? join(KIT, 'out/lighting'))
const actor = character('kofi', KIT)
mayStart(KIT)
mkdirSync(out, { recursive: true })
const server = await serve()
let browser
try {
  browser = await launch()
  const p = await open(browser, server.url, { size: [480, 270], film: true, studio: true, foliage: false, cast: 2, range: 65, map: join(LIB, 'studio-map') })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('console', m => { if (m.type() === 'error' && !/503/.test(m.text())) errors.push(m.text().slice(0, 800)) })
  await p.evaluate(async actor => {
    const { Set } = await import('/kit/director.mjs')
    const S = new Set({ studio: 0x426269, hour: 10, characters: [actor], captions: false }, 24, await (await fetch('/library/index.json')).json())
    await S.start()
    window.set = S
    const a = S.actor(actor.name)
    window.draw = visible => {
      S.move(a, 0, 0); S.lookAt(a, S.at(4, 0))
      Object.assign(a.act, { blink: 0, eyeX: 0, eyeY: 0 })
      S.shoot({ d: 1.75, s: 0, y: 1.69 }, { d: 0, s: 0, y: 1.6 }, 21)
      S.step(visible, 0)
    }
    for (let i = 0; i < 48; i++) draw(false)
    gt.resetExposure(1.13)
  }, actor)
  const images = []
  for (const stage of ['opening', 'repeat', 'relit', 'direct', 'daylight', 'softbox', 'restored']) {
    await p.evaluate(stage => {
      if (stage === 'relit') gt.setHour(10)
      if (stage === 'direct') gt.scene.environmentIntensity = 0
      if (stage === 'daylight') window.set.shot = { lighting: 'daylight' }
      if (stage === 'softbox') {
        window.set.shot = { lighting: 'studio' }
        window.source = window.set.softbox(1.2, 1, 1.8, { lumens: 18, aim: [0,0,1.58] })
      }
      if (stage === 'restored') window.source.visible = false
      draw(true)
    }, stage)
    assert.deepEqual(errors, [])
    images.push(await p.screenshot({ path: join(out, `${stage}.png`) }))
  }
  await browser.close()
  browser = undefined
  const pixels = images.map(input => execFileSync(mediaTool('ffmpeg'), ['-v', 'error', '-threads', '1', '-filter_threads', '1', '-i', '-', '-vf', 'crop=176:220', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { input }))
  const [repeat, relit, direct, daylight, softbox, restored] = pixels.slice(1).map(img => img.reduce((sum, c, i) => sum + Math.abs(c - pixels[0][i]), 0) / img.length)
  console.log('Mean absolute RGB changes from opening:', { repeat, relit, direct, daylight, softbox, restored })
  assert.ok(repeat < .2, 'The opening frame differs from the same pose one frame later')
  assert.ok(relit < .2, 'Rebaking the same sky changes the lighting')
  assert.ok(direct > 2, 'No visible contribution from indirect lighting')
  assert.ok(daylight > 2, 'The same pose should look different under a daylight sky')
  assert.ok(softbox > 1, 'The rectangular source made no visible contribution')
  assert.ok(restored < .2, 'Switching rigs left stale lighting in the studio')
} finally { await browser?.close(); server.close() }
