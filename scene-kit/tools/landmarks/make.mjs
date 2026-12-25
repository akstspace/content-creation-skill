// Builds landmark files into models/landmarks/.   node tools/landmarks/make.mjs [id ...]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Build } from './build.mjs'
const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../../models/landmarks'), all = {}
for (const f of ['india', 'asia', 'europe', 'world']) try { Object.assign(all, (await import(`./${f}.mjs`)).default) } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e }
mkdirSync(OUT, { recursive: true })
const table = join(HERE, 'places.json'), places = JSON.parse(readFileSync(table, 'utf8'))
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(all)) {
  const b = new Build(), t = Date.now(); if (!all[id]) { console.log('no', id); continue }
  try { all[id](b); const r = b.write(join(OUT, `${id}.glb`), id); if (places[id]) places[id].solid = b.solid.map((l) => l.map((v) => Math.round(v * 10) / 10)); console.log(id.padEnd(22), r.size.join(' x '), 'm,', Math.round(r.triangles / 1000), 'k triangles,', (r.bytes / 1e6).toFixed(1), 'MB,', Date.now() - t, 'ms', r.middle.join(' ')) } catch (e) { console.log(id, e.stack.split('\n').slice(0, 3).join(' | ')) }
}
// The streets leave room for them and nobody walks through them.
writeFileSync(join(resolve(HERE, process.env.WORLD ?? '../../world'), 'src/world/landmarks.json'), `{\n${Object.entries(places).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`)
writeFileSync(table, `{\n${Object.entries(places).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n')}\n}\n`)
