#!/usr/bin/env node
// Films a script. Called by kit.mjs (sheet, draft, render); see there for the options.
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { LIB, STUDIO, launch, open, serve } from './stage.mjs'
import { captionDuration, online, speak, speechEnabled } from './voice.mjs'
import { mediaTool } from './programs.mjs'
import { load } from './load.mjs'
import { mayStart } from './resources.mjs'
import { music, sfx, writeWav, RATE } from './sound.mjs'
import { envelope } from './articulation.mjs'
import { recording, inputOptions } from './recording.mjs'

const args = process.argv.slice(2), file = resolve(args.find((a) => !a.startsWith('--')) ?? ''), flag = (n) => args.includes(`--${n}`), value = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1] }
const { film } = await load(file), draft = flag('draft') || flag('sheet'), FPS = draft ? 12 : film.fps ?? 24
const [fw, fh] = flag('vertical') ? [1080, 1920] : flag('square') ? [1080, 1080] : film.size ?? [1920, 1080], even = (v) => 2 * Math.round(v / 2), [W, H] = draft ? [even(fw / 2), even(fh / 2)] : [fw, fh]
const shape = fw === fh ? '-square' : fh > fw && !film.size ? '-vertical' : ''
const OUT = join(dirname(file), 'out'), TMP = join(OUT, `tmp-${process.pid}`), MAP = film.studio && !film.place ? join(LIB, 'studio-map') : join(dirname(file), 'map'); mkdirSync(TMP, { recursive: true }); mkdirSync(MAP, { recursive: true })
process.on('exit', () => { if (!flag('keep')) rmSync(TMP, { recursive: true, force: true }) })
const sh = (c, a) => execFileSync(mediaTool(c), a, { stdio: ['ignore', 'pipe', 'pipe'] }).toString()
const long = (f) => Number(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
function pcm(file) {
  const raw = execFileSync(mediaTool('ffmpeg'), ['-v', 'error', ...inputOptions, '-i', file, '-map', '0:a:0', '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 28 })
  if (!raw.length) throw new Error('Empty dialogue clip')
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)
}

/* words: one recording per line, so that pictures can follow what is said */
const only = value('only')?.split(','), shots = film.shots.filter((s) => !only || only.includes(s.id))
if (!shots.length || only?.some(id => !shots.some(s => s.id === id))) throw new Error('Unknown or empty shot selection')
const live = speechEnabled({ ...film, shots }, flag('online-voices') && !flag('sheet'))
let elapsed = 0, frames = 0
for (const s of shots) {
  let at = s.lead ?? 0.35
  s.cues = (s.say ?? []).map((l, i) => {
    const text = typeof l === 'string' ? l : l.text
    let f = l.audio !== undefined ? recording(dirname(file), l.audio) : null
    if (!f && live) {
      f = join(TMP, `${s.id}-${i}.wav`)
      speak(online(film, l.by), text, f, join(dirname(file), 'voices'))
    }
    const samples = f ? pcm(f) : null
    const cue = { at: at + (l.wait ?? 0), by: l.by, text: l.show ?? text,
      long: samples ? samples.length / RATE : captionDuration(l.show ?? text, film.voice?.rate),
      ...(samples && { samples, mouth: l.by ? envelope(samples, RATE, FPS) : undefined }) }
    at = cue.at + cue.long + (l.pause ?? 0.28)
    return cue
  })
  s.long = Math.max(s.min ?? 0, at + (s.tail ?? 0.45))
  elapsed += s.long
  s.frames = Math.max(1, Math.round(elapsed * FPS) - frames)
  frames += s.frames
}
console.log(shots.map((s) => `${s.id} ${s.long.toFixed(1)} s`).join(', '), '| total', (frames / FPS).toFixed(1), 's', `${W}x${H} @ ${FPS} fps`)

const { jobs } = mayStart(dirname(file), flag('force')), stage = await serve(file)
async function shoot(s) {
  const b = await launch()
  try {
    const p = await open(b, stage.url, { place: film.place ?? STUDIO, size: [W, H], map: MAP, month: film.month, name: s.id, film: true })
    await p.evaluate(async ([id, fps, cues, long, settle, file, characters]) => {
      const { Set } = await import('/kit/director.mjs'), film = { ...(await import(`/film/${file}`)).default, characters }, shot = film.shots.find((q) => q.id === id), S = (window.S = new Set(film, fps, await (await fetch('/library/index.json')).json()))
      await S.start()
      S.cues = cues; S.long = long; S.cue = (i) => cues[i]?.at ?? 0; S.shot = shot
      await document.fonts.ready
      await film.setup?.(S); await shot.setup?.(S); await S.ready()
      // Let the street fill, then run up to the start, so that whoever walks is already walking.
      shot.frame(S, 0, 0)
      for (let i = 0; i < fps * settle; i++) {
        S.step(false)
        // Yield for completed map/model jobs before recording the first frame.
        if (i % 6 === 5) await new Promise(resolve => setTimeout(resolve, 0))
      }
      if (!film.studio && shot.lockScene !== false) {
        const deadline = performance.now() + 15000
        while (!gt.world.isReady(S.cam.x, S.cam.z) || gt.world.status.loading || gt.world.detailBusy || gt.world.workers?.some(w => w.busy)) {
          if (performance.now() > deadline) {
            if (!gt.world.isReady(S.cam.x, S.cam.z)) throw new Error('Street at the camera did not load')
            console.error('Some background details are still loading. Inspect the shot for missing scenery.')
            break
          }
          await new Promise(resolve => setTimeout(resolve, 40))
          S.step(false)
        }
        gt.world.copies.snapshot?.(S.cam.x, S.cam.z)
      }
      if (!shot.keep && !film.studio) S.strike(shot)
      for (let i = Math.round(fps * 1.5); i > 0; i--) { shot.frame(S, -i / fps, 0); S.step(false) }
      if (!film.studio && shot.lockScene !== false) gt.lockScene?.()
      gt.resetExposure?.()
      window.take = (i, draw = true) => {
        S.live = true
        const t = S.speechTime = i / fps
        const c = cues.find((q) => t >= q.at && t < q.at + q.long)
        shot.frame(S, t, t / long); S.say(c?.text ?? ''); S.step(draw)
      }
    }, [s.id, FPS, s.cues.map(({ samples: _, ...c }) => c), s.long, film.studio ? 0.5 : flag('sheet') ? 2.5 : 5, basename(file), film.characters])
    if (flag('sheet')) {
      const want = [0.12, 0.5, 0.9].map((k) => Math.floor(k * (s.frames - 1)))
      for (let i = 0; i <= want[2]; i++) { const k = want.indexOf(i); await p.evaluate(([n, d]) => take(n, d), [i, k >= 0]); if (k >= 0) await p.screenshot({ path: join(TMP, `sheet-${String(film.shots.indexOf(s)).padStart(2, '0')}-${k}.jpg`), type: 'jpeg', quality: 88 }) }
    } else {
      const f = join(TMP, `${s.id}.mp4`)
      const x = spawn(mediaTool('ffmpeg'), ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', draft ? 'mjpeg' : 'png', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-threads', '1', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), f], { stdio: ['pipe', 'ignore', 'inherit'] })
      const done = new Promise((ok, no) => {
        x.once('error', no)
        x.once('close', (code, signal) => code === 0 ? ok() : no(new Error(`ffmpeg stopped: ${signal ?? code}`)))
      })
      async function* pictures() {
        for (let i = 0; i < s.frames; i++) {
          await p.evaluate((n) => take(n), i)
          yield await p.screenshot(draft ? { type: 'jpeg', quality: 95 } : { type: 'png' })
        }
      }
      try { await Promise.all([done, pipeline(pictures(), x.stdin)]) }
      finally { if (x.exitCode === null && x.signalCode === null) x.kill() }
    }
    console.log(`${s.id} done`)
  } finally { await b.close() }
}
const todo = [...shots].sort((a, b) => b.long - a.long), t0 = Date.now()
await Promise.all(Array.from({ length: Math.min(Number(value('jobs') ?? 1), jobs, shots.length) }, async () => { for (let s; (s = todo.shift()); ) await shoot(s) }))
stage.close()
if (flag('sheet')) { const f = join(OUT, `sheet${shape}.jpg`), tall = H > W, tile = tall ? `6x${Math.ceil(shots.length / 2)}` : `3x${shots.length}`; sh('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', join(TMP, 'sheet-*.jpg'), '-vf', `scale=${tall ? 320 : 640}:-2,tile=${tile}:padding=6`, '-frames:v', '1', '-q:v', '3', f]); console.log(f, ((Date.now() - t0) / 1000).toFixed(0), 's'); process.exit() }

/* sound: speech over music that makes way for it, and noises on their marks */
const total = frames / FPS, n = Math.ceil(total * RATE), mix = new Float32Array(n), duck = new Float32Array(n).fill(1)
let start = 0
for (const s of shots) {
  for (const c of s.cues) {
    if (!c.samples) continue
    const v = c.samples, o = Math.round((start + c.at) * RATE)
    for (let i = 0; i < v.length && o + i < n; i++) mix[o + i] += v[i] * 1.15
    for (let i = Math.max(0, o - 4000); i < Math.min(n, o + v.length + 6000); i++) duck[i] = 0.34
  }
  for (const [name, at, gain = 1] of s.sfx?.({ cue: (i) => s.cues[i]?.at ?? 0, long: s.long }) ?? []) { const v = sfx(name), o = Math.round((start + at) * RATE); for (let i = 0; i < v.length && o + i < n; i++) if (o + i >= 0) mix[o + i] += v[i] * gain * 0.6 }
  start += s.frames / FPS
}
const m = film.music === false ? new Float32Array(n) : music(total, film.music ?? 'calm'); let g = 1
for (let i = 0; i < n; i++) { g += (duck[i] - g) * 0.00018; mix[i] += m[i] * g * 0.5 * Math.min(1, i / RATE, (n - i) / RATE / 1.5) }
writeWav(join(TMP, 'mix.wav'), mix)
writeFileSync(join(TMP, 'list.txt'), shots.map((s) => `file '${s.id}.mp4'`).join('\n'))
const out = join(OUT, `${film.name ?? 'film'}${shape}${only ? '-selection' : ''}${draft ? '-draft' : ''}.mp4`)
sh('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(TMP, 'list.txt'), '-i', join(TMP, 'mix.wav'), '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out])
console.log(out, `${long(out).toFixed(1)} s of film in ${((Date.now() - t0) / 1000).toFixed(0)} s`)
