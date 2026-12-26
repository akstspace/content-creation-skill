// Rebuild the cut list when a shop texture changes. Run with the repository's sharp installation.
import { globSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const base = fileURLToPath(new URL('../../textures/', import.meta.url))
const list = []
for (const file of globSync('*/*shop-*.webp', { cwd: base }).sort()) {
  const name = file.split('/').pop().replace('.webp', '')
  const { data, info: { width, height } } = await sharp(base + file).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true })
  // Scan for continuous timber or metal. Ignore isolated anti-aliasing specks.
  const rows = new Uint16Array(height), cols = new Uint16Array(width)
  data.forEach((a, i) => { if (a < 160) { rows[Math.floor(i / width)]++; cols[i % width]++ } })
  const head = rows.findIndex(n => n > width * .025)
  if (head < 0) continue
  const bars = []
  let start = 0
  for (let x = 0; x <= width; x++) {
    if (x < width && cols[x] <= height * .018) continue
    // Leave a narrow margin on either side of the alpha transition.
    const a = Math.ceil((start + 2) * 1000 / width), b = Math.floor((x - 2) * 1000 / width)
    if (b - a >= 7 && b - a < 145 && a > 8 && b < 992) bars.push([a, b])
    start = x + 1
  }
  // Bound the cost of lattice screens and windows with many small panes.
  if (bars.length > 6) bars.sort(([a, b], [c, d]) => (d - c) - (b - a)).splice(6)
  const header = Math.max(0, Math.floor((head - 3) * 1000 / height))
  if (bars.length || header > 20) list.push('  "' + name + '": ' + JSON.stringify([header, ...bars.sort(([a], [b]) => a - b).flat()]))
}
writeFileSync(new URL('./shop-cuts.json', import.meta.url), '{\n' + list.join(',\n') + '\n}\n')
