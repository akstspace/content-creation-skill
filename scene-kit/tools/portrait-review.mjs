// Run in a single browser, recasting between groups. This checks the actual
// film shaders, portrait textures and all registered identities at fixed time.
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { FACES } from '../kit/cast.mjs'
import { launch, open, serve, KIT, LIB } from '../kit/stage.mjs'
import { mayStart } from '../kit/resources.mjs'
import { HEADS } from '../kit/library/who.mjs'

const out = resolve(process.argv[2] ?? join(KIT, 'out/cast'))
const selected = process.argv.slice(3).filter(arg => arg !== '--turnaround')
const angles = process.argv.includes('--turnaround') ? [0, 45, 90] : [null]
const faces = selected.length ? selected : FACES
const cards = faces.map(face => {
  if (!FACES.includes(face)) throw new Error(`Unknown face ${face}`)
  return { name: `actor-${face}`, face, clothes: HEADS[face].sex === 'f' ? 'woman-jogger' : 'man-casual' }
})
mayStart(KIT)
mkdirSync(out, { recursive: true })
const server = await serve()
let browser
try {
  browser = await launch()
  const batch = 4
  const p = await open(browser, server.url, { size: [400, 440], film: true, studio: true, foliage: false, cast: batch, range: 60, map: join(LIB, 'studio-map') })
  const failures = []
  p.on('pageerror', e => failures.push(e.message))
  p.on('console', m => { if (m.type() === 'error' && !/503/.test(m.text())) failures.push(m.text().slice(0, 500)) })
  await p.evaluate(async () => {
    const { Set } = await import('/kit/director.mjs')
    window.S = new Set({ studio: 0x566872, hour: 10, captions: false }, 24, await (await fetch('/library/index.json')).json())
    await S.ready()
  })
  for (let k = 0; k < cards.length; k += batch) {
    const group = cards.slice(k, k + batch)
    await p.evaluate(async cards => {
      const { recast, castFor } = await import('/kit/cast.mjs')
      const c = gt.crowd
      await recast(c, castFor(c.place, cards, c.size))
    }, group)
    for (const card of group) for (const angle of angles) {
      await p.evaluate(([name, angle]) => {
        for (const actor of S.actors.values()) actor.show = false
        const a = S.move(S.actors.get(name) ?? S.actor(name), 0, 0), b = gt.crowd.cast[a.cast].body
        a.show = true
        S.lookAt(a, S.at(4, 0)); Object.assign(a.act, { blink: 0, eyeX: 0, eyeY: 0 })
        const y = (b.face[1] + b.face[6]) / 2 - .007
        const rad = angle * Math.PI / 180
        S.shoot(angle === null ? { d: 1.1, s: .24, y } : { d: 1.12 * Math.cos(rad), s: 1.12 * Math.sin(rad), y }, { d: 0, s: 0, y }, 17)
        gt.resetExposure?.()
        for (let i = 0; i < 12; i++) S.step(i === 11, i / 24)
      }, [card.name, angle])
      if (failures.length) throw new Error(failures.join('\n'))
      await p.screenshot({ path: join(out, `${card.face}${angle === null ? '' : `-${angle}`}.png`) })
    }
  }
  console.log(`Captured ${faces.length * angles.length} portraits in ${out}`)
} finally { await browser?.close(); server.close() }
