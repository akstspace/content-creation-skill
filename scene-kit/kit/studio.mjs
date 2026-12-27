// Pictures made in the studio: sheets of characters, views of things for painting over, and materials out of a picture.
import { mediaTool } from './programs.mjs'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { KIT, LIB, MATERIALS, STUDIO, landmarks, launch, open, serve, spot } from './stage.mjs'

/** Pad each tile explicitly. The ffmpeg bundled with the kit lacks xstack's fill option. */
function tile(files, out, across, scale) {
  const [w, h] = scale.split(':').map(Number)
  const filters = files.map((_, i) => `[${i}]scale=${scale}:force_original_aspect_ratio=decrease,pad=${scale}:(ow-iw)/2:(oh-ih)/2:color=0xe9e6df,setsar=1[v${i}]`)
  // Pad the last row too, so every output pixel has a known colour.
  const cols = Math.min(across, files.length), rows = Math.ceil(files.length / cols)
  for (let y = 0; y < rows; y++) {
    const row = files.slice(y * cols, (y + 1) * cols)
    const inputs = row.map((_, i) => `[v${y * cols + i}]`).join('')
    filters.push(`${inputs}${row.length > 1 ? 'hstack=inputs=' + row.length : 'null'},pad=${w * cols}:${h}:0:0:color=0xe9e6df[row${y}]`)
  }
  filters.push(Array.from({ length: rows }, (_, i) => `[row${i}]`).join('') + (rows > 1 ? 'vstack=inputs=' + rows : 'null'))
  execFileSync(mediaTool('ffmpeg'), ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', filters.join(';'), '-frames:v', '1', '-update', '1', '-q:v', '2', out])
}
/** A page of the studio with `S` in it; `home` is the folder that ./files are taken from. */
async function studio(film, size, work, home = process.cwd()) {
  const s = await serve(join(home, 'film.mjs')), b = await launch(), dir = mkdtempSync(join(tmpdir(), 'kit-'))
  try {
    const cast = Math.max(2, film.characters?.length ?? 0)
    const p = await open(b, s.url, { place: STUDIO, size, map: join(LIB, 'studio-map'), film: true, studio: true, foliage: !film.characters, cast })
    await p.evaluate(async (film) => { const { Set } = await import('/kit/director.mjs'); window.S = new Set({ studio: true, physics:false, hour: 11, captions: false, ...film }, 24, await (await fetch('/library/index.json')).json()); S.tall = false; await S.start(); window.settle = (n = 30) => { for (let i = 0; i < n; i++) { window.each?.(i / 24); S.step(i === n - 1) } } }, film)
    let n = 0; return await work(p, async (type = 'jpeg') => { const f = join(dir, `${n++}.${type === 'png' ? 'png' : 'jpg'}`); await p.screenshot({ path: f, type, ...(type === 'jpeg' && { quality: 93 }) }); return f })
  } finally { await b.close(); s.close(); rmSync(dir, { recursive: true, force: true }) }
}

/** The same person from all sides, near and far, moving and sitting: what every shot will show, and a reference for other tools. */
export const sheet = (c, out) => studio({ characters: [c] }, [480, 640], async (p, shot) => {
  const poses = [
    ['each = () => { S.move(A, 0, 0); S.lookAt(A, S.at(9, 0)); S.orbit(A, 0, 4.6, 1.15, 26); aim() }'], ['each = () => { S.move(A, 0, 0); S.lookAt(A, S.at(9, 0)); S.orbit(A, 40, 4.6, 1.15, 26); aim() }'], ['each = () => { S.move(A, 0, 0); S.lookAt(A, S.at(9, 0)); S.orbit(A, 90, 4.6, 1.15, 26); aim() }'], ['each = () => { S.move(A, 0, 0); S.lookAt(A, S.at(9, 0)); S.orbit(A, 180, 4.6, 1.15, 26); aim() }'],
    ['each = () => { S.move(A, 0, 0); S.lookAt(A, S.at(9, 0)); near(0) }'], ['each = () => { S.move(A, 0, 0); S.lookAt(A, S.at(9, 0)); A.act.talk = 1; near(38) }'], ['each = (t) => { A.act.talk = 0; S.move(A, t * 1.4, 0); S.orbit(A, 60, 4.6, 1.15, 26); aim() }', 50], ['C ??= S.put("cafe-set", 0, 0, { turn: 0 }); each = () => { S.sit(A, C, 0); S.orbit(A, 25, 4, 1.2, 28); S.cam.ty = 0.75 }'],
  ]
  await p.evaluate((n) => { window.A = S.actor(n); window.C = undefined; window.aim = () => (S.cam.ty = 0.92 * A.tall); window.near = (g) => { S.orbit(A, g, 1.5, 1.62 * A.tall, 22); S.cam.ty = 1.6 * A.tall } }, c.name)
  const files = []; for (const [js, n = 34] of poses) { await p.evaluate(async ([js, n]) => { (0, eval)(js.replace(/^each/, 'window.each').replace('; each =', '; window.each =')); await S.ready(); settle(n) }, [js, n]); files.push(await shot()) }
  mkdirSync(dirname(resolve(out)), { recursive: true }); tile(files, out, 4, '480:640'); return out
})

/** Faces and clothes of the library with their names, for choosing */
export async function wardrobe(outFaces, outClothes) {
  const { FACES, OUTFITS } = await import('./cast.mjs'), { HEADS } = await import('./library/who.mjs')
  const run = async (list, make, frame, out, across) => {
    const groups = []; for (let i = 0; i < list.length; i += 9) groups.push(list.slice(i, i + 9))
    // Keep only one high-resolution cast and its render targets in memory.
    const rows = []
    for (const g of groups) rows.push(await studio({ characters: g.map(make), studio: 0x566872, hour: 10 }, [300, 340], async (p, shot) => {
      const got = []
      for (const n of g) {
        await p.evaluate(([n, frame, t]) => {
          if (window.A) A.show = false
          window.A = S.actor(n)
          Object.assign(A.act, { blink: 0, eyeX: 0, eyeY: 0 })
          const b = gt.crowd.cast[A.cast].body
          window.each = () => {
            S.move(A, 0, 0); S.lookAt(A, S.at(9, 0))
            if (frame === 'face') {
              const y = (b.face[1]+b.face[6])/2 - .007
              S.shoot({d:1.1,s:.24,y}, {d:0,s:0,y}, 18.5)
            } else {
              // Reserve equal headroom and sole clearance across outfits.
              S.orbit(A,25,4.55,1.2,29); S.cam.ty = .5*b.tall
            }
          }
          const label = document.getElementById('nm') ?? Object.assign(document.createElement('div'), {
            id: 'nm', style: 'position:fixed;z-index:999;bottom:0;left:0;right:0;text-align:center;font:16px/28px monospace;color:#f5f4f0;background:#172025',
          })
          label.textContent = t; document.body.append(label)
          gt.resetExposure(); settle()
        }, [make(n).name, frame, n])
        got.push(readFileSync(await shot()))
      }
      return got
    }))
    const dir = mkdtempSync(join(tmpdir(), 'kit-')), files = rows.flat().map((v, i) => { const f = join(dir, `${i}.jpg`); writeFileSync(f, v); return f }); tile(files, out, across, '300:340'); rmSync(dir, { recursive: true })
  }
  const dress = (sex) => (sex === 'f' ? 'woman-jogger' : 'man-casual'), slug = (n) => `x-${n}`
  await run(FACES, (n) => ({ name: slug(n), face: n, clothes: dress(HEADS[n].sex) }), 'face', outFaces, 7)
  await run(OUTFITS, (n) => ({ name: slug(n), face: /^woman|-f$|abaya|modest|sari|kurti|school/.test(n) ? 'woman-trench' : 'man-shirt', clothes: n }), 'outfit', outClothes, 8)
}

/** Straight views of a thing, cut exactly at its edges: paint over them and give them back as `sides`. */
export const views = (id, folder, o = {}, home) => studio({ paintView: true }, [1024, 1024], async (p, shot) => {
  const size = await p.evaluate(async ([id, o]) => { window.T = S.put(id, 0, 0, { ...o, turn: 0 }); await S.ready(); settle(2); const { parts } = await import('/kit/paint.mjs'); gt.scene.traverse((m) => { if (m.material?.type === 'ShadowMaterial') m.visible = false }); return { size: T.size, parts: parts(T), uv: (() => { let n = 0, all = 0; T.group.traverse((m) => { if (m.isMesh) { all++; if (m.geometry.attributes.uv) n++ } }); return `${n} of ${all}` })(), clips: T.clips?.map((c) => c.name) } }, [id, o])
  const [w, h, l] = size.size, out = []; mkdirSync(folder, { recursive: true })
  for (const [side, a, b, dir] of [['front', w, h, [0, -1]], ['back', w, h, [0, 1]], ['right', l, h, [1, 0]], ['left', l, h, [-1, 0]], ['top', w, l, null]]) {
    const k = 1024 / Math.max(a, b), W = Math.max(16, Math.round(a * k)), H = Math.max(16, Math.round(b * k)); await p.setViewportSize({ width: W, height: H })
    await p.evaluate(async ([dir, b, h, tall]) => {
      dispatchEvent(new Event('resize')); await new Promise((r) => setTimeout(r, 60)); S.tall = false
      const h0 = S.o.h, far = b / 2 / Math.tan(Math.PI / 180), cs = Math.cos(h0), sn = Math.sin(h0), at = (x, z) => ({ x: T.x + cs * x - sn * z, z: T.z + sn * x + cs * z })
      const f = dir ? { ...at(dir[0] * far, dir[1] * far), y: T.y + h / 2 } : { ...at(0, 0.001 * far), y: T.y + h + far }
      gt.camera.far = far * 3; gt.camera.updateProjectionMatrix(); window.each = () => S.shoot(f, { x: T.x, y: T.y + h / 2, z: T.z }, 2); settle(4)
    }, [dir, b, h, H > W])
    const f = join(folder, `${side}.png`); writeFileSync(f, readFileSync(await shot('png'))); out.push(f)
  }
  return { ...size, files: out }
}, home)

/** A material that repeats without a seam, with its relief and gloss, out of any picture. */
export async function material(picture, folder, { bump = 1, rough = 0.75, tile: repeat = true, px = 1024 } = {}) {
  mkdirSync(folder, { recursive: true }); const b = await launch()
  try {
    const p = await b.newPage(), src = `data:image/${/png$/i.test(picture) ? 'png' : /webp$/i.test(picture) ? 'webp' : 'jpeg'};base64,${readFileSync(picture).toString('base64')}`
    const got = await p.evaluate(async ([src, bump, rough, repeat, N]) => {
      const im = new Image(); im.src = src; await im.decode(); const c = Object.assign(document.createElement('canvas'), { width: N, height: N }), g = c.getContext('2d', { willReadFrequently: true }), q = Math.min(im.width, im.height)
      g.drawImage(im, (im.width - q) / 2, (im.height - q) / 2, q, q, 0, 0, N, N); const px = g.getImageData(0, 0, N, N), n = N * N, ch = [0, 1, 2].map((k) => Float32Array.from({ length: n }, (_, i) => px.data[i * 4 + k] / 255)), half = N / 2, ease = (v) => v * v * (3 - 2 * v)
      // Even light first: big soft differences are what gives a repeat away.
      const s = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }), t = s.getContext('2d', { willReadFrequently: true }); t.imageSmoothingQuality = 'high'; t.drawImage(c, 0, 0, 8, 8); const big = Object.assign(document.createElement('canvas'), { width: N, height: N }), u = big.getContext('2d', { willReadFrequently: true }); u.imageSmoothingQuality = 'high'; u.drawImage(s, 0, 0, N, N); const low = u.getImageData(0, 0, N, N).data
      const mean = ch.map((v) => v.reduce((a, b) => a + b, 0) / n); if (repeat) ch.forEach((v, k) => { for (let i = 0; i < n; i++) v[i] = Math.min(1, Math.max(0, v[i] + (mean[k] - low[i * 4 + k] / 255) * 0.75)) })
      // Pictures that repeat already are left as they are: how much bigger is the step from the last row to the first than between neighbours?
      const seam = (channels, across) => {
        let edge = 0, inside = 0
        for (const channel of channels) for (let y = 0; y < N; y++) {
          const i = across ? y * N : y, stride = across ? 1 : N
          edge += Math.abs(channel[i] - channel[i + (N - 1) * stride])
          for (let x = 1; x < N; x++) inside += Math.abs(channel[i + x * stride] - channel[i + (x - 1) * stride])
        }
        return edge * (N - 1) / Math.max(inside, 1e-6)
      }
      const fits = [true, false].map(axis => seam(ch, axis) < 2.2)
      const blend = (v, m, across) => { const o = new Float32Array(n); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = across ? x : y, w = 1 - ease(Math.min(1, Math.max(0, (Math.min(a, N - 1 - a) / half - 0.04) / 0.36))), i = y * N + x, j = across ? y * N + ((x + half) % N) : ((y + half) % N) * N + x; o[i] = m + ((v[i] - m) * (1 - w) + (v[j] - m) * w) / Math.sqrt(w * w + (1 - w) ** 2) } return o }
      const out = repeat ? ch.map((v, k) => { if (!fits[0]) v = blend(v, mean[k], true); return fits[1] ? v : blend(v, mean[k], false) }) : ch, lum = Float32Array.from({ length: n }, (_, i) => 0.3 * out[0][i] + 0.6 * out[1][i] + 0.1 * out[2][i]), avg = lum.reduce((a, b) => a + b, 0) / n
      const save = (fn) => { const d = g.createImageData(N, N); for (let i = 0; i < n; i++) { const v = fn(i); d.data.set([v[0] * 255, v[1] * 255, v[2] * 255, 255], i * 4) } g.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', 0.92) }
      const at = (x, y) => lum[((y + N) % N) * N + ((x + N) % N)]
      // Check both wrap directions after blending. Sample the whole tile so a
      // single grout line cannot make a bad seam look unusually good.
      const seams = [true, false].map(axis => Math.round(seam(out, axis) * 100) / 100)
      return { color: save((i) => [out[0][i], out[1][i], out[2][i]]), normal: save((i) => { const x = i % N, y = (i / N) | 0, dx = (at(x - 1, y) - at(x + 1, y)) * 3 * bump, dy = (at(x, y + 1) - at(x, y - 1)) * 3 * bump, l = Math.hypot(dx, dy, 1); return [dx / l / 2 + 0.5, dy / l / 2 + 0.5, 1 / l / 2 + 0.5] }), rough: save((i) => { const r = Math.min(1, Math.max(0.05, rough + (avg - lum[i]) * 0.5)); return [r, r, r] }), seams, blended: repeat && fits.includes(false) }
    }, [src, bump, rough, repeat, px])
    for (const k of ['color', 'normal', 'rough']) writeFileSync(join(folder, `${k}.jpg`), Buffer.from(got[k].split(',')[1], 'base64'))
    return { folder, seam: Math.max(...got.seams), seams: got.seams, blended: got.blended }
  } finally { await b.close() }
}

/** A picture from words, by whatever command this computer has for that: the prompt goes in, a PNG comes out. */
export function imagine(prompt, out) {
  const file = join(KIT, 'kit.json'), command = process.env.SCENE_KIT_IMAGE ?? (existsSync(file) ? JSON.parse(readFileSync(file)).image : undefined)
  if (!command) throw new Error('No picture maker is set up. Make the picture with a tool of your own and use --from picture.png, or set SCENE_KIT_IMAGE to a command that reads a prompt and writes a PNG')
  const r = spawnSync('sh', ['-c', command], { cwd: KIT, input: prompt, maxBuffer: 1 << 27, timeout: 180000 }); if (r.status || r.stdout.length < 1000) throw new Error(`The picture maker failed: ${r.stderr.toString().trim().slice(0, 300) || 'no picture'}`)
  mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, r.stdout); return out
}

/** Pictures of library entries in one image */
export async function look(entries, out) {
  const files = entries.map((e) => (e.kind === 'material' ? join(MATERIALS, e.id.slice(4), 'color.jpg') : join(LIB, 'thumbs', `${e.id.replace(':', '-')}.jpg`)))
  mkdirSync(dirname(resolve(out)), { recursive: true }); tile(files, out, Math.min(4, files.length), '360:270'); return out
}

/** A street before anything is written: pictures with metres on them, and the numbers. */
export async function scout(place, out, month = 6) {
  const sight = landmarks()[place] && place; place = spot(place)
  const map = join(KIT, 'cache', 'maps', place.replace(/[^\d.,-]/g, '')); mkdirSync(map, { recursive: true }); const s = await serve(), b = await launch(), dir = mkdtempSync(join(tmpdir(), 'kit-'))
  try {
    const p = await open(b, s.url, { place, size: [960, 540], map, month, film: true })
    const facts = await p.evaluate(async (place) => {
      const { Set } = await import('/kit/director.mjs'); window.S = new Set({ place, captions: false, crowd: 0.2, traffic: 0.5 }, 12, await (await fetch('/library/index.json')).json())
      for (let i = 0; i < 40; i++) S.step(false)
      window.marks = []; for (let d = 0; d <= 60; d += 10) { const l = S.street(d); for (const [n, v] of [['left', -1], ['right', 1]]) if (l[n] < 25 || d % 20 === 0) { const q = S.pavement(n, d), t = S.tag('label', { ...S.at(d, q), }, `d ${d} s ${q.toFixed(1)}`, 0.4, v * 3.2); t.show = 1; t.e.style.fontSize = '60%'; t.e.firstChild.style.fontSize = '11px'; marks.push(t) } }
      return { looks: gt.world.country.code, people: [...new globalThis.Set(gt.crowd.cast.map((c) => `${c.who.head}/${c.who.wear}`))], street: [0, 10, 20, 30, 40, 50, 60].map((d) => { const q = S.street(d); return { d, name: q.name, wide: +q.wide.toFixed(1), pavementLeft: +S.pavement('left', d).toFixed(1), pavementRight: +S.pavement('right', d).toFixed(1), houseLeft: +(-q.left).toFixed(1), houseRight: +q.right.toFixed(1) } }) }
    }, place)
    const files = []; if (sight) await p.evaluate(() => S.ready())
    for (const [i, js] of ['S.shoot({ d: -8, s: 0, y: 16 }, { d: 26, s: 0, y: 0 }, 55)', 'S.shoot({ d: 28, s: 0.1, y: 75 }, { d: 29, s: 0, y: 0 }, 50)', 'S.shoot({ d: 0, s: S.pavement("right", 4), y: 1.6 }, { d: 20, s: S.pavement("right", 20), y: 1.4 }, 50)', 'S.shoot({ d: 0, s: S.pavement("left", 4), y: 1.6 }, { d: 20, s: S.pavement("left", 20), y: 1.4 }, 50)'].map((q, i) => (sight && i > 1 ? `S.orbit(S.sight('${sight}'), ${i === 2 ? 12 : -40}, S.sight('${sight}').room * ${i === 2 ? 1 : 1.25}, ${i === 2 ? 2 : 8}, 55)` : q)).entries()) {
      await p.evaluate(([js, tags]) => { marks.forEach((m) => (m.show = tags ? 1 : 0)); (0, eval)(js); for (let i = 0; i < 24; i++) S.step(i === 23) }, [js, i < 2]); const f = join(dir, `${i}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 90 }); files.push(f)
    }
    mkdirSync(dirname(resolve(out)), { recursive: true }); tile(files, out, 2, '960:540'); const { isoAt } = await import('./library/who.mjs'); return { place, country: isoAt(...place.split(',').map(Number)), ...facts, picture: out }
  } finally { await b.close(); s.close(); rmSync(dir, { recursive: true, force: true }) }
}
