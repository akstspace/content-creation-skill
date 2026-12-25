// Makes the surfaces of the landmarks out of pictures: even brightness, no colour cast (the colour comes from the model), a relief to go with it.
//   node tools/landmarks/textures.mjs name=picture[:strength of the evening 0..1[:colour kept 0..1[:contrast]]] ...
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch } from '../../kit/stage.mjs'
const out = join(dirname(fileURLToPath(import.meta.url)), 'textures'), b = await launch(), p = await b.newPage()
try {
  for (const q of process.argv.slice(2)) {
    const [name, rest] = q.split('='), [file, k = 0.7, hue = 0.35, contrast = 1] = rest.split(':')
    const r = await p.evaluate(async ([src, k, hue, contrast]) => {
      const N = 768, im = new Image(); im.src = src; await im.decode()
      const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })
      const a = make(N, N); a.drawImage(im, 0, 0, N, N); const A = a.getImageData(0, 0, N, N), D = A.data, big = make(N * 3, N * 3); for (let i = 0; i < 9; i++) big.drawImage(a.canvas, (i % 3) * N, Math.floor(i / 3) * N)
      const c = make(N, N); c.filter = 'blur(70px)'; c.drawImage(big.canvas, -N, -N); const B = c.getImageData(0, 0, N, N).data, lum = new Float32Array(N * N), mean = [0, 0, 0]
      for (let i = 0; i < N * N; i++) for (let j = 0; j < 3; j++) mean[j] += B[i * 4 + j] / (N * N)
      for (let i = 0; i < N * N; i++) { for (let j = 0; j < 3; j++) D[i * 4 + j] = D[i * 4 + j] * (1 - k + (k * mean[j]) / Math.max(8, B[i * 4 + j])) }
      const m = (mean[0] + mean[1] + mean[2]) / 3
      for (let i = 0; i < N * N; i++) { const l = (D[i * 4] / mean[0] + D[i * 4 + 1] / mean[1] + D[i * 4 + 2] / mean[2]) / 3; lum[i] = l; for (let j = 0; j < 3; j++) D[i * 4 + j] = Math.max(0, Math.min(255, 218 * (1 + (l * (1 - hue) + (D[i * 4 + j] / mean[j]) * hue - 1) * contrast))) }
      a.putImageData(A, 0, 0); const color = a.canvas.toDataURL('image/jpeg', 0.84)
      const at = (x, y) => lum[((y + N) % N) * N + ((x + N) % N)]
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1) - at(x + 1, y - 1) - 2 * at(x + 1, y) - at(x + 1, y + 1)) * 0.55, dy = (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1) - at(x - 1, y + 1) - 2 * at(x, y + 1) - at(x + 1, y + 1)) * 0.55, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4
        D[i] = (dx / l) * 127 + 128; D[i + 1] = (-dy / l) * 127 + 128; D[i + 2] = (1 / l) * 127 + 128; D[i + 3] = 255
      }
      a.putImageData(A, 0, 0); return [color, a.canvas.toDataURL('image/jpeg', 0.82)]
    }, [`data:image/${extname(file).slice(1).replace('jpg', 'jpeg')};base64,${readFileSync(file).toString('base64')}`, Number(k), Number(hue), Number(contrast)])
    r.forEach((u, i) => writeFileSync(join(out, `${name}${i ? '-normal' : ''}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); console.log(name)
  }
} finally { await b.close() }
