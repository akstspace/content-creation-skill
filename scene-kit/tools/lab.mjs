// Tries a piece of script in the studio and saves one picture: node tools/lab.mjs out.jpg 'JS using S' ['{film options}']
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { LIB, STUDIO, launch, open, serve } from '../kit/stage.mjs'
const [out, js, more = '{}', size = '1280x720'] = process.argv.slice(2), s = await serve(join(process.cwd(), 'x.mjs')), b = await launch(), film = { studio: true, hour: 11, ...eval(`(${more})`) }
try {
  const p = await open(b, s.url, { place: film.place ?? STUDIO, size: size.split('x').map(Number), map: film.map ?? join(LIB, 'studio-map') })
  const r = await p.evaluate(async ([js, film]) => { try { const { Set } = await import('/kit/director.mjs'); const S = (window.S = new Set(film, 24, await (await fetch('/library/index.json')).json())); await S.start(); const f = await new (Object.getPrototypeOf(async () => {}).constructor)('S', js)(S); await S.ready(); for (let i = 0; i < 30; i++) { f?.(i / 24); S.step(i === 29) } } catch (e) { return e.stack } }, [js, film])
  if (r) console.log(r); await p.screenshot({ path: out, type: 'jpeg', quality: 90 })
} finally { await b.close(); s.close() }
