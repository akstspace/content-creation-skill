#!/usr/bin/env node
// Films a script. Called by kit.mjs (sheet, draft, render); see there for the options.
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { LIB, STUDIO, launch, open, serve, checkShaders } from './stage.mjs'
import { captionDuration, online, speak, speechEnabled } from './voice.mjs'
import { mediaTool } from './programs.mjs'
import { load } from './load.mjs'
import { music, writeWav, RATE } from './sound.mjs'
import { checkedSounds, mixSounds, mixWeather, weatherGain } from './sound-cues.mjs'
import { impactSound } from './impact-sound.mjs'
import { articulation } from './articulation.mjs'
import { clipRange, recording, inputOptions } from './recording.mjs'
import { selectFrames } from './frame-selection.mjs'

const args = process.argv.slice(2), file = resolve(args.find((a) => !a.startsWith('--')) ?? ''), flag = (n) => args.includes(`--${n}`), value = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1] }
const jobs = flag('jobs') ? Number(value('jobs')) : 1
if (!Number.isSafeInteger(jobs) || jobs < 1) throw new Error('--jobs must be a positive integer')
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
const inspect = flag('frames')
if (inspect && (shots.length !== 1 || draft || flag('online-voices'))) throw new Error('Inspect one shot with --only and local audio')
const live = speechEnabled({ ...film, shots }, flag('online-voices') && !flag('sheet'))
let elapsed = 0, frames = 0
for (const s of shots) {
  let at = s.lead ?? 0.35
  s.cues = (s.say ?? []).map((line, i) => {
    const l = typeof line === 'string' ? { text: line } : line, { text } = l
    if (l.trim !== undefined && l.audio === undefined) throw new Error('trim requires a local audio file')
    let f = l.audio !== undefined ? recording(dirname(file), l.audio) : null
    if (!f && live) {
      f = join(TMP, `${s.id}-${i}.wav`)
      speak(online(film, l.by), text, f, join(dirname(file), 'voices'))
    }
    let samples = f ? pcm(f) : null
    if (samples && l.trim !== undefined) samples = samples.subarray(...clipRange(samples.length, RATE, l.trim))
    const cue = { at: at + (l.wait ?? 0), by: l.by, text: l.show ?? text,
      long: samples ? samples.length / RATE : captionDuration(l.show ?? text, film.voice?.rate),
      ...(samples && { samples }), ...(samples && l.by && articulation(samples, RATE, FPS)) }
    at = cue.at + cue.long + (l.pause ?? 0.28)
    return cue
  })
  s.long = Math.max(s.min ?? 0, at + (s.tail ?? 0.45))
  elapsed += s.long
  s.frames = Math.max(1, Math.round(elapsed * FPS) - frames)
  s.weatherGain = weatherGain(s.weatherSound ?? film.weatherSound)
  if (!inspect && !flag('sheet')) s.sounds = checkedSounds(s.sfx?.({ cue:i => s.cues[i]?.at ?? 0, long:s.long }))
  frames += s.frames
}
console.log(shots.map((s) => `${s.id} ${s.long.toFixed(1)} s`).join(', '), '| total', (frames / FPS).toFixed(1), 's', `${W}x${H} @ ${FPS} fps`)

const selected = inspect ? selectFrames(value('at'), shots[0].frames) : []
const folder = inspect && mkdtempSync(join(OUT, `frames-${shots[0].id}${shape}-`))
const stage = await serve(file)
async function shoot(s) {
  const b = await launch()
  try {
    const p = await open(b, stage.url, { place: film.place ?? STUDIO, size: [W, H], map: MAP, month: film.month, name: s.id, film: true, studio: !!film.studio, foliage: film.foliage, cast: film.castSlots, range: film.range, quality: film.quality })
    await p.evaluate(async ([id, fps, cues, long, settle, file, characters, inspect]) => {
      const { Set } = await import('/kit/director.mjs'), film = { ...(await import(`/film/${file}`)).default, characters }, shot = film.shots.find((q) => q.id === id), S = (window.S = new Set(film, fps, await (await fetch('/library/index.json')).json()))
      await S.start()
      S.cues = cues; S.long = long; S.cue = (i) => cues[i]?.at ?? 0; S.shot = shot
      await document.fonts.ready
      await film.setup?.(S); await shot.setup?.(S); await S.finishSetup()
      if (inspect && S.simulation) {
        const trace = window.physicsTrace = { contacts:[], damage:[], omitted:0 }
        S.simulation.onDamage(({body,type,time,point,damage})=>{
          if (trace.damage.length >= 8192) { trace.omitted++; return }
          trace.damage.push({body:body.name,type,time,point,damage})
        })
        S.simulation.onImpact(({a,b,time,point,normal,energy,impulse,speed,sensor,slip,partA,partB,materialA,materialB,roleA,roleB}) => {
          if (trace.contacts.length >= 8192) { trace.omitted++; return }
          trace.contacts.push({a:a.name,b:b.name,time,point,normal,energy,impulse,speed,sensor,slip,partA,partB,materialA,materialB,roleA,roleB})
        })
      }
      // Let the street fill, then run up to the start, so that whoever walks is already walking.
      const pre = Math.round(fps * (shot.preRoll ?? 1.5)), start = shot.startTime ?? 0
      S.weatherTime = start - pre / fps
      shot.frame(S, -pre / fps, 0)
      if (!film.studio && shot.lockScene !== false) {
        const deadline = performance.now() + 15000
        gt.prepareMap(S.cam)
        while (!gt.world.isReady(S.cam.x, S.cam.z) || gt.world.status.loading || gt.world.detailBusy || gt.world.workers?.some(w => w.busy)) {
          if (performance.now() > deadline) {
            if (!gt.world.isReady(S.cam.x, S.cam.z)) throw new Error('Street at the camera did not load')
            console.error('Some background details are still loading. Inspect the shot for missing scenery.')
            break
          }
          await new Promise(resolve => setTimeout(resolve, 40))
          gt.prepareMap(S.cam)
        }
        gt.world.copies.snapshot(S.cam.x, S.cam.z)
      }
      // Rehearse a fixed number of frames once the set is ready. Loading
      // variability must not advance any performer's state or clip mixer.
      for (let i = 0; i < fps * settle; i++) {
        S.step(false, start - (pre + fps * settle - i) / fps)
        if (i % 6 === 5) await new Promise(resolve => setTimeout(resolve, 0))
      }
      if (!shot.keep && !film.studio) S.strike(shot)
      // Prime the reflection shadow atlas on the last rehearsal frame. An
      // extra step at the same position would brake the car and break stride.
      for (let i = pre; i > 0; i--) { S.weatherTime = start - i / fps; shot.frame(S, -i / fps, 0); S.step(i === 1 && S.weatherAt().wetness > 0, S.weatherTime) }
      if (pre) S.simulation?.runtime?.rehearse(1/fps)
      if (!film.studio && shot.lockScene !== false) gt.lockScene()
      gt.resetExposure(shot.exposure ?? film.exposure)
      if (shot.weatherSound ?? film.weatherSound) window.conditions = []
      window.take = (i, draw = true) => {
        S.live = true
        const t = S.speechTime = i / fps
        const c = cues.find((q) => t >= q.at && t < q.at + q.long)
        S.weatherTime = start + t
        shot.frame(S, t, long > 0 ? Math.min(1, t / long) : 0); S.say(c?.text ?? ''); S.step(draw, start + t)
        if (window.conditions) {
          const { rain, snow, hail, wind, gusts } = S.resolvedWeather
          window.conditions.push({ rain, snow, hail, wind, gusts })
        }
      }
    }, [s.id, FPS, s.cues.map(({ samples: _, ...c }) => c), s.long, film.studio ? 0.5 : 5, basename(file), film.characters, inspect])
    checkShaders(p)
    if (inspect) {
      // Meter the real opening frame and advance every tick in order. Even
      // between requested frames, keep poses, mixers and captions in sync.
      let next = 0
      for (let i = 0; i <= selected.at(-1); i++) {
        const save = selected[next] === i
        await p.evaluate(([n, draw]) => take(n, draw), [i, save || i === 0])
        checkShaders(p)
        if (save) {
          await p.screenshot({ path: join(folder, `${String(i).padStart(6, '0')}.png`) })
          next++
        }
      }
    } else if (flag('sheet')) {
      const want = [0.12, 0.5, 0.9].map((k) => Math.floor(k * (s.frames - 1)))
      for (let i = 0; i <= want[2]; i++) { const k = want.indexOf(i); await p.evaluate(([n, d]) => take(n, d), [i, k >= 0]); if (k >= 0) await p.screenshot({ path: join(TMP, `sheet-${String(film.shots.indexOf(s)).padStart(2, '0')}-${k}.jpg`), type: 'jpeg', quality: 88 }) }
    } else {
      const f = join(TMP, `${s.id}.mp4`)
      // Frames arrive serially from Chromium. Bound the decoder and converter
      // too, so they don't buffer several full-size captures per logical CPU.
      const x = spawn(mediaTool('ffmpeg'), ['-v', 'error', '-y', '-filter_threads', '1', '-threads', '1', '-f', 'image2pipe', '-c:v', draft ? 'mjpeg' : 'png', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-threads', '1', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), f], { stdio: ['pipe', 'ignore', 'inherit'] })
      const done = new Promise((ok, no) => {
        x.once('error', no)
        x.once('close', (code, signal) => code === 0 ? ok() : no(new Error(`ffmpeg stopped: ${signal ?? code}`)))
      })
      async function* pictures() {
        for (let i = 0; i < s.frames; i++) {
          await p.evaluate((n) => take(n), i)
          checkShaders(p)
          yield await p.screenshot(draft ? { type: 'jpeg', quality: 95 } : { type: 'png' })
        }
      }
      try { await Promise.all([done, pipeline(pictures(), x.stdin)]) }
      finally { if (x.exitCode === null && x.signalCode === null) x.kill() }
    }
    checkShaders(p)
    s.impacts = await p.evaluate(() => window.S.simulation?.cues ?? [])
    const actions = await p.evaluate(() => Array.from(window.S.actionSounds?.values() ?? []))
    s.actions = checkedSounds(actions)
    if (s.weatherGain) s.conditions = await p.evaluate(() => window.conditions)
    if (inspect) s.physics = await p.evaluate(() => window.physicsTrace)
    console.log(`${s.id} done`)
  } finally { await b.close() }
}
const todo = [...shots].sort((a, b) => b.long - a.long), t0 = Date.now()
try {
  await Promise.all(Array.from({ length: Math.min(jobs, shots.length) }, async () => { for (let s; (s = todo.shift()); ) await shoot(s) }))
} finally { stage.close() }
if (inspect) {
  const shot = shots[0]
  const cues = shot.cues.map(({ at, long, by }) => ({ at, long, by }))
  writeFileSync(join(folder, 'frames.json'), JSON.stringify({ shot: shot.id, fps: FPS, size: [W,H], frames: selected, cues, physics:shot.physics, ...(shot.impacts?.length && { impacts:shot.impacts }), ...(shot.actions.length && { actions:shot.actions }) }, null, 2))
  console.log(`${selected.length} frames in ${folder}`)
  process.exit()
}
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
  mixSounds(mix, start, [...s.sounds, ...s.actions])
  if (s.weatherGain) mixWeather(mix, start, FPS, s.conditions, s.weatherGain)
  for (const cue of s.impacts ?? []) {
    const v = impactSound(cue, RATE), o = Math.round((start + cue.time) * RATE)
    for (let i = 0; i < v.length && o+i < n; i++) mix[o+i] += v[i] * cue.gain * .6
  }
  start += s.frames / FPS
}
const m = film.music === false ? new Float32Array(n) : music(total, film.music ?? 'calm'); let g = 1
for (let i = 0; i < n; i++) { g += (duck[i] - g) * 0.00018; mix[i] += m[i] * g * 0.5 * Math.min(1, i / RATE, (n - i) / RATE / 1.5) }
writeWav(join(TMP, 'mix.wav'), mix)
writeFileSync(join(TMP, 'list.txt'), shots.map((s) => `file '${s.id}.mp4'`).join('\n'))
const out = join(OUT, `${film.name ?? 'film'}${shape}${only ? '-selection' : ''}${draft ? '-draft' : ''}.mp4`)
// Match the exact picture duration. With reordered H.264 frames, -shortest
// can end the AAC stream several packets early on the bundled encoder.
sh('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(TMP, 'list.txt'), '-i', join(TMP, 'mix.wav'), '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', String(total), '-movflags', '+faststart', out])
console.log(out, `${long(out).toFixed(1)} s of film in ${((Date.now() - t0) / 1000).toFixed(0)} s`)
