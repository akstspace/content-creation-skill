// Advisory review for short renders. Run from scene-kit; no browser or film script needed.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { mediaTool } from './programs.mjs'

const usage = `node kit/motion-review.mjs <video.mp4> [--cuts 2.5,6,9.25] [--exact-cuts] [--crop W:H:X:Y] [--freeze 0.5] [--strips DIR] [--json]
  Checks stream timing, jumps, holds and local flicker (six or more alternating frames).
  --cuts    Planned shot starts in seconds (reset flicker and ignore jumps within one frame).
  --exact-cuts  Ignore only the edit itself. Check for light or pose jumps on the very next frame.
  --crop    Inspect an area in source pixels: width:height:left:top, e.g. 320:240:480:150.
  --freeze  Minimum near-static span in seconds (default 0.5).
  --strips  Write up to eight JPGs, each showing up to five consecutive frames
            left to right at the start or flicker peak. Matching names are replaced.
  --json    Print the report as JSON. Findings are advisory; errors exit nonzero.`
const limits = 'Downscaled luma can miss small or color-only changes. Flicker checks fixed regions and can miss slow, irregular or moving shimmer. Repeating patterns in motion, intentional strobes, fast moves, captions, unlisted cuts and holds can trigger alerts. Inspect playback, including between alerts.'

// signalstats.YDIF is mean absolute luma change (0–255) from the previous frame.
// Keep only measurements; ffmpeg emits a header and one key/value line per frame.
export function measurements(text) {
  const rows = []
  for (const match of text.matchAll(/frame:\s*(\d+).*?pts_time:\s*(\S+)\s+lavfi\.signalstats\.YDIF=(\S+)/g)) {
    const time = Number(match[2]), delta = Number(match[3])
    if (+match[1] !== rows.length || !Number.isFinite(time) || !Number.isFinite(delta) || time < rows.at(-1)?.time)
      throw new Error('Invalid frame measurements')
    rows.push({ time, delta })
  }
  if (rows.length < 2 || rows.length !== (text.match(/frame:/g) ?? []).length)
    throw new Error('Need at least two frames with complete luma measurements')
  return rows
}

const side = 32, cells = side * side

// One area-averaged luma byte per cell per frame. Look for an ABABAB pattern:
// five strong transitions, reversing sign and returning near the earlier value.
// Require two supporting cells in a 2x2 window; reject windows with substantial
// two-frame drift (e.g. a moving edge). Opposite phases can coexist in one tile.
function flicker(rows, luma, planned, fps) {
  if (luma.length !== rows.length * cells) throw new Error('Luma grid and timestamp counts differ')
  const streak = new Uint32Array(cells), events = []
  let active
  for (let i = 1; i < rows.length; i++) {
    if (planned[i] || rows[i].time - rows[i - 1].time > 1.75 / fps) {
      streak.fill(0)
      active = undefined
      continue
    }
    let best = 0, tile
    for (let p = 0; p < cells; p++) {
      const k = i * cells + p, d = luma[k] - luma[k - cells]
      if (Math.abs(d) < 10) { streak[p] = 0; continue }
      if (!streak[p]) { streak[p] = 1; continue }
      const prev = luma[k - cells] - luma[k - 2 * cells]
      const returns = d * prev < 0 && Math.abs(d + prev) <= 0.35 * Math.min(Math.abs(d), Math.abs(prev))
      streak[p] = returns ? streak[p] + 1 : 1
    }
    if (i < 5) continue
    for (let p = 0; p < cells - side; p++) {
      if (p % side === side - 1) continue
      if (streak[p] < 5 && streak[p + 1] < 5 && streak[p + side] < 5) continue
      let votes = 0, strength = 0, drift = 0
      for (const q of [p, p + 1, p + side, p + side + 1]) {
        const k = i * cells + q
        drift += Math.abs(luma[k] - luma[k - 2 * cells])
        if (streak[q] >= 5) {
          votes++
          strength += Math.abs(luma[k] - luma[k - cells])
        }
      }
      if (votes >= 2 && drift <= strength * 0.4 && strength > best) {
        best = strength
        tile = { x: p % side, y: Math.floor(p / side), size: 2, grid: side }
      }
    }
    if (!tile) { active = undefined; continue }
    // Merge simultaneous tiles and consecutive confirmations into one review span.
    if (!active) {
      active = { type: 'flicker', frame: i - 5, time: rows[i - 5].time, peak: 0 }
      events.push(active)
    }
    active.frames = i - active.frame + 1
    active.end = rows[i + 1]?.time ?? rows[i].time + 1 / fps
    if (best / 4 > active.peak) Object.assign(active, { peak: best / 4, peakFrame: i, tile })
  }
  return events
}

export function analyze(rows, { fps, cuts = [], freeze = 0.5, luma, exactCuts = false }) {
  if (!(Number.isFinite(fps) && fps > 0 && Number.isFinite(freeze) && freeze > 0) ||
      cuts.some(t => !Number.isFinite(t) || t < 0)) throw new Error('Invalid frame rate, cut time or freeze duration')
  const events = []
  const tolerance = (exactCuts ? .5 : 1) / fps + .00001
  const planned = rows.map(({ time }) => cuts.some(t => Math.abs(time - t) <= tolerance))
  const radius = Math.max(3, Math.round(fps / 3))
  let start = 0
  for (let i = 1; i <= rows.length; i++) {
    const row = rows[i]
    // Break even a visually identical hold at the first frame of a new shot.
    if (row && row.delta <= 0.12 && !cuts.some(t => rows[i - 1].time < t && t <= row.time)) continue
    // Exclusive end: at EOF estimate the last frame's display time from fps.
    const end = row?.time ?? rows[i - 1].time + 1 / fps
    if (end - rows[start].time + 0.0001 >= freeze && i - start >= 3)
      events.push({ type: 'freeze', frame: start, time: rows[start].time, end, frames: i - start })
    start = i
    // At a known opening, a short flash is often confined to the subject.
    // Compare just the new take; never use the cut as part of the baseline.
    const opening = exactCuts && (i === 1 || planned[i-1])
    if (!row || planned[i] || row.delta < (opening ? 2 : 4)) continue

    // Compare with nearby transitions, excluding the candidate and planned edits.
    // A median keeps isolated glitches from raising their own local baseline.
    const nearby = []
    for (const step of [-1, 1]) {
      for (let j = i + step; j >= 1 && j < rows.length && Math.abs(j - i) <= radius; j += step) {
        if (planned[j]) break
        nearby.push(rows[j].delta)
      }
    }
    nearby.sort((a, b) => a - b)
    const median = nearby[Math.floor(nearby.length / 2)] ?? 0
    if (row.delta >= 4 * median && (!opening || row.delta >= 4 || nearby.length >= 3))
      events.push({ type: 'jump', frame: i, time: row.time, delta: row.delta, baseline: median })
  }
  if (luma) events.push(...flicker(rows, luma, planned, fps))
  return events.sort((a, b) => a.frame - b.frame)
}

export function cropArea(value, width, height) {
  if (value === undefined) return ''
  if (!/^\d+:\d+:\d+:\d+$/.test(value)) throw new Error('Use --crop width:height:left:top in pixels')
  const [w,h,x,y] = value.split(':').map(Number)
  if (!(w > 0 && h > 0 && w+x <= width && h+y <= height)) throw new Error(`Crop must fit inside ${width}x${height}`)
  return `crop=${w}:${h}:${x}:${y}:exact=1,`
}

/** Compare presentation intervals, including nonzero start times. A matching
 * container duration alone can hide a clipped last word or a late start. */
export function streamTiming(video, audio, fps) {
  if (!audio) return { status: 'no audio stream' }
  const [v, a, vd, ad] = [video.start_time, audio.start_time, video.duration, audio.duration].map(Number)
  if (![v, a, vd, ad].every(Number.isFinite) || !(vd > 0 && ad > 0)) return { status: 'unknown duration or start' }
  const lead = a - v, tail = a + ad - v - vd
  const status = Math.max(Math.abs(lead),Math.abs(tail)) * fps >= 1 - 1e-5 ? 'review' : 'within one frame'
  return { status, audioStartOffset: +lead.toFixed(6), audioEndOffset: +tail.toFixed(6) }
}

function run(tool, args) {
  try {
    return execFileSync(mediaTool(tool), ['-v', 'error', ...args], { encoding: 'utf8', maxBuffer: 8 << 20, stdio: 'pipe' })
  } catch (error) {
    throw new Error(`${tool} failed (${error.code ?? error.status}). Check the installation, input file and output permissions.`)
  }
}

function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    cuts: { type: 'string' }, freeze: { type: 'string', default: '0.5' }, strips: { type: 'string' },
    'exact-cuts': { type: 'boolean' }, crop: { type: 'string' },
    json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }
  } })
  if (values.help) return console.log(usage)
  if (positionals.length !== 1) throw new Error(usage)
  const video = resolve(positionals[0])
  const cuts = values.cuts?.split(',').map(s => s.trim() ? Number(s) : NaN) ?? []
  const freeze = Number(values.freeze)
  const info = JSON.parse(run('ffprobe', ['-show_entries', 'stream=codec_type,avg_frame_rate,width,height,start_time,duration', '-of', 'json', video]))
  const picture = info.streams?.find(s => s.codec_type === 'video')
  const [num, den] = (picture?.avg_frame_rate ?? '').split('/').map(Number), fps = num / den
  analyze([], { fps, cuts, freeze }) // reject bad settings before decoding
  const timing = streamTiming(picture, info.streams.find(s => s.codec_type === 'audio'), fps)
  const crop = cropArea(values.crop, picture.width, picture.height)
  const exactCuts = !!values['exact-cuts']
  const input = ['-nostdin', '-xerror', '-threads', '1', '-filter_threads', '1']
  // Single decode: timestamps/YDIF on stdout and 1 KiB/frame of luma on fd 3.
  // Passthrough keeps raw frame indices aligned with filter timestamps for VFR.
  const scan = spawnSync(mediaTool('ffmpeg'), ['-v', 'error', ...input, '-i', video, '-map', '0:v:0', '-vf',
    crop + 'scale=128:128:flags=area,format=yuv420p,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=-,' +
    `extractplanes=y,scale=${side}:${side}:flags=area`, '-vsync', '0', '-threads', '1', '-f', 'rawvideo', 'pipe:3'],
  { stdio: ['ignore', 'pipe', 'pipe', 'pipe'], maxBuffer: 32 << 20 })
  if (scan.error?.code === 'ENOBUFS') throw new Error('Scan exceeded 32 MiB. Review shorter clips.')
  if (scan.error || scan.status !== 0) throw new Error('ffmpeg motion scan failed. Check input and filter support.')
  const rows = measurements(scan.stdout.toString())
  const events = analyze(rows, { fps, cuts, freeze, exactCuts, luma: scan.output[3] })
  if (values.strips && events.length) {
    mkdirSync(values.strips, { recursive: true })
    const count = Math.min(rows.length, 5)
    for (const event of events.slice(0, 8)) {
      const first = Math.max(0, Math.min(event.type === 'flicker' ? event.peakFrame - 4 : event.frame - 2, rows.length - count))
      const seek = first ? (rows[first - 1].time + rows[first].time) / 2 : 0
      event.strip = `${event.type}-f${event.frame}.jpg`
      run('ffmpeg', [...input, '-y', '-ss', seek.toFixed(6), '-i', video, '-map', '0:v:0', '-vf',
        `${crop}scale=240:240:force_original_aspect_ratio=decrease,tile=${count}x1:padding=2`,
        '-frames:v', '1', '-q:v', '3', '-update', '1', resolve(join(values.strips, event.strip))])
    }
  }
  const report = { frames: rows.length, fps, timing, cuts, freeze, ...(exactCuts && { exactCuts }), ...(crop && { crop: values.crop }), events, limits }
  if (values.json) return console.log(JSON.stringify(report, null, 2))
  console.log(`${rows.length} frames at ${fps.toFixed(3)} fps; ${events.length} suspects (zero-based frames).`)
  console.log(`Audio timing: ${timing.status}` + (timing.audioStartOffset === undefined ? '' : ` (start and end relative to picture: ${timing.audioStartOffset}s, ${timing.audioEndOffset}s)`))
  for (const e of events) {
    let detail = e.type === 'jump' ? `luma change ${e.delta.toFixed(2)}, local median ${e.baseline.toFixed(2)}`
      : `through ${e.end.toFixed(3)}s (${e.frames} frames)`
    if (e.tile) detail += `; peak f${e.peakFrame}, 2x2 at (${e.tile.x},${e.tile.y}) on 32x32 grid from top left`
    console.log(`${e.time.toFixed(3)}s f${e.frame} ${e.type}: ${detail}${e.strip ? ` → ${e.strip}` : ''}`)
  }
  console.log(limits)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { main() } catch (error) { console.error(error.message); process.exitCode = 1 }
}
