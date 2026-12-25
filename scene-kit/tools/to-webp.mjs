// Puts a picture into a texture pack: node tools/to-webp.mjs <textures folder> cc/name picture.png metresWide metresHigh [strength]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { launch } from '../kit/stage.mjs'
const [dir, path, pic, w, h, strength = '0.4'] = process.argv.slice(2), [cc, name] = path.split('/'), b = await launch()
try {
  const p = await b.newPage(), url = await p.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, 1024, 1024); return c.toDataURL('image/webp', 0.9) }, `data:image/png;base64,${readFileSync(pic).toString('base64')}`)
  writeFileSync(join(dir, cc, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64'))
} finally { await b.close() }
const j = join(dir, `${cc}.json`), s = readFileSync(j, 'utf8'), at = s.indexOf(`"${name}"`), i = s.indexOf('"m"', at), o = s.indexOf('[', i), e = s.indexOf(']', o); writeFileSync(j, `${s.slice(0, o)}[${w}, ${h}]${s.slice(e + 1)}`)
execFileSync(process.execPath, [join(import.meta.dirname, 'even.mjs'), dir, `${path}:${strength}:60`], { stdio: 'inherit' })
