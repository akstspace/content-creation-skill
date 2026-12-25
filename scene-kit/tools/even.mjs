// Takes the large blotches out of a repeating picture and leaves the grain, so that it does not show stripes or spots on a wall.
//   node tools/even.mjs <textures folder> cc/name:strength:sigma ...      strength 0..1; sigma in pixels of 1024
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launch } from '../kit/stage.mjs'
const [dir, ...list] = process.argv.slice(2), b = await launch(), p = await b.newPage()
try {
  for (const q of list) {
    const [path, k, sigma] = q.split(':'), [cc, name] = path.split('/'), f = join(dir, cc, `${name}.webp`)
    const r = await p.evaluate(async ([src, k, sigma]) => {
      const im = new Image(); im.src = src; await im.decode(); const W = im.width, H = im.height, make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })
      const a = make(W, H); a.drawImage(im, 0, 0); const A = a.getImageData(0, 0, W, H), c = make(W * 3, H * 3); for (let i = 0; i < 9; i++) c.drawImage(im, (i % 3) * W, Math.floor(i / 3) * H)
      const d = make(W, H); d.filter = `blur(${(sigma * W) / 1024}px)`; d.drawImage(c.canvas, -W, -H); const B = d.getImageData(0, 0, W, H).data, D = A.data, n = W * H, mean = [0, 0, 0]
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) mean[j] += B[i * 4 + j] / n
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) D[i * 4 + j] = D[i * 4 + j] - (B[i * 4 + j] - mean[j]) * k
      a.putImageData(A, 0, 0); const E = a.getImageData(0, 0, W, H).data, lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), m = [0, 0, 0]
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) m[j] += lin(E[i * 4 + j] / 255) / n
      return { url: a.canvas.toDataURL('image/webp', 0.86), mean: m.map((v) => Math.round(v * 1e4) / 1e4) }
    }, [`data:image/webp;base64,${readFileSync(f).toString('base64')}`, Number(k), Number(sigma)])
    writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64'))
    const j = join(dir, `${cc}.json`), s = readFileSync(j, 'utf8'), at = s.indexOf(`"${name}"`), i = s.indexOf('"mean"', at), o = s.indexOf('[', i), e = s.indexOf(']', o); writeFileSync(j, `${s.slice(0, o)}[${r.mean.join(', ')}]${s.slice(e + 1)}`); console.log(path, 'mean', r.mean.join(' '))
  }
} finally { await b.close() }
