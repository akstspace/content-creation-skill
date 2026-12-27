import { spawnSync } from 'node:child_process'
import { lstatSync, readFileSync } from 'node:fs'
import { endianness } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mediaTool } from './programs.mjs'
import { inputOptions } from './recording.mjs'

const home = fileURLToPath(new URL('./library/sfx/', import.meta.url))
const maxSourceSeconds = 60, cacheBytes = 12 << 20
export const MAX_SFX_SECONDS = 300
const text = value => typeof value === 'string' && value.trim().length > 0

function readIndex(folder, builtins) {
  const index = join(folder, 'index.json')
  const info = lstatSync(index, { throwIfNoEntry: false })
  if (!info?.isFile() || info.size > (1 << 20)) throw new Error(`Missing or invalid sound effect index: ${index}`)
  let rows
  try { rows = JSON.parse(readFileSync(index, 'utf8')) }
  catch (error) { throw new Error(`Cannot read sound effect index ${index}: ${error.message}`) }
  if (!Array.isArray(rows) || !rows.length) throw new Error(`Expected a nonempty sound effect index: ${index}`)
  const items = new Map(), files = new Set()
  for (const [i, row] of rows.entries()) {
    const { id, file, category, description, loop, duration } = row ?? {}
    if (!text(id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error(`Invalid sound effect id at index ${i}`)
    if (id in builtins || items.has(id)) throw new Error(`Duplicate sound effect id: ${id}`)
    if (!text(file) || !/^[a-z0-9][a-z0-9_ -]*\.(wav|flac|mp3|ogg|opus|aac|m4a|aiff?)$/i.test(file)) {
      throw new Error(`Invalid sound effect file for ${id}`)
    }
    if (files.has(file.toLowerCase())) throw new Error(`Duplicate sound effect file: ${file}`)
    if (!text(category) || !text(description) || typeof loop !== 'boolean' ||
        !Number.isFinite(duration) || duration <= 0 || duration > maxSourceSeconds) {
      throw new Error(`Invalid sound effect metadata for ${id}`)
    }
    files.add(file.toLowerCase())
    items.set(id, Object.freeze({ id, file, category, description, loop, duration }))
  }
  return items
}

function decode(folder, item, rate) {
  const file = join(folder, item.file)
  const info = lstatSync(file, { throwIfNoEntry: false })
  if (!info?.isFile() || !info.size || info.size > (64 << 20)) throw new Error(`Missing or unsafe sound effect file: ${item.file}`)
  // Allow for rounded durations and codec padding. Bound the pipe even if the file is much longer.
  const maxBuffer = Math.ceil((item.duration + 0.1) * rate) * 4
  const { stdout, status, error, stderr } = spawnSync(mediaTool('ffmpeg'), [
    '-nostdin', '-v', 'error', '-xerror', '-threads', '1', '-filter_threads', '1', ...inputOptions,
    '-i', file, '-map', '0:a:0', '-ac', '1', '-ar', String(rate), '-f', `f32${endianness().toLowerCase()}`, '-',
  ], { maxBuffer, timeout: 10000, killSignal: 'SIGKILL' })
  if (error || status !== 0 || !stdout.length || stdout.length % 4) {
    throw new Error(`Cannot decode sound effect ${item.id}: ${error?.message || stderr?.toString().trim().slice(0, 200) || 'invalid audio'}`)
  }
  const samples = new Float32Array(stdout.buffer, stdout.byteOffset, stdout.length / 4)
  if ((item.loop && samples.length < 4) || Math.abs(samples.length / rate - item.duration) > 0.1) {
    throw new Error(`Incorrect duration for sound effect ${item.id}`)
  }
  for (const sample of samples) {
    if (!Number.isFinite(sample) || Math.abs(sample) > 1) throw new Error(`Invalid sample in sound effect ${item.id}`)
  }
  return samples
}

const fade = t => 0.5 - 0.5 * Math.cos(Math.PI * t)
function loopTo(source, length, rate, from, count) {
  // Address the original cue's timeline, even for a pre-lap that starts many
  // periods before the film. Fades belong to cue endpoints, never chunk edges.
  const out = new Float32Array(Math.max(0, Math.min(count, length - from)))
  const overlap = length > source.length ? Math.min(Math.round(rate * .05), Math.floor(source.length / 4)) : 0
  const period = source.length - overlap
  const edge = Math.min(Math.round(rate * 0.01), Math.floor(length / 2))
  for (let j = 0; j < out.length; j++) {
    const i = from + j, k = i < source.length ? i : overlap + (i - overlap) % period
    out[j] = source[k]
    if (k >= period) out[j] += fade((k - period + 1) / (overlap + 1)) * (source[k - period] - source[k])
    const distance = Math.min(i, length - 1 - i)
    if (!distance) out[j] = 0
    else if (distance < edge) out[j] *= fade(distance / edge)
  }
  return out
}

export function openSfxLibrary(rate, builtins, folder = home) {
  const items = readIndex(folder, builtins), cache = new Map()
  let bytes = 0
  // Cache only decoded originals. Callers get independent arrays, including on cache hits.
  function original(item) {
    let samples = cache.get(item)
    if (samples) cache.delete(item)
    else {
      samples = decode(folder, item, rate)
      while (cache.size && bytes + samples.byteLength > cacheBytes) {
        const oldest = cache.keys().next().value
        bytes -= cache.get(oldest).byteLength
        cache.delete(oldest)
      }
      bytes += samples.byteLength
    }
    cache.set(item, samples)
    return samples
  }

  const NOISES = { __proto__: null, ...builtins }
  const isLoop = name => items.get(name)?.loop === true
  function sfx(name, seconds, from = 0, count = Infinity) {
    if (typeof name !== 'string' || !NOISES[name]) throw new Error(`No noise called ${name}. See kit sfx or use: ${Object.keys(builtins).join(', ')}`)
    if (!Number.isSafeInteger(from) || from < 0 || count !== Infinity && (!Number.isSafeInteger(count) || count < 0)) throw new RangeError('Invalid sample window')
    if (seconds !== undefined) {
      if (!isLoop(name)) throw new Error(`Only loop sound effects take a duration: ${name}`)
      if (!Number.isFinite(seconds) || Math.round(seconds * rate) < 1 || seconds > MAX_SFX_SECONDS) {
        throw new Error(`Sound effect duration must be between one sample and ${MAX_SFX_SECONDS} seconds`)
      }
    }
    const item = items.get(name)
    if (!item) return NOISES[name]().subarray(from, from + count)
    if (!count || from >= (seconds === undefined ? Math.ceil((item.duration + .1) * rate) : Math.round(seconds * rate))) return new Float32Array(0)
    const source = original(item)
    if (!item.loop) return source.slice(from, from + count)
    return loopTo(source, seconds === undefined ? source.length : Math.round(seconds * rate), rate, from, count)
  }
  for (const id of items.keys()) NOISES[id] = seconds => sfx(id, seconds)

  function listSfx(filter = '') {
    const terms = filter.toLowerCase().trim().split(/\s+/)
    return [...items.values()].filter(({ id, category, description, loop }) => {
      const words = `${id} ${category} ${description}`.toLowerCase().split(/[^a-z0-9]+/)
      return terms.every(term => term === 'loop' ? loop : term === 'one-shot' ? !loop : id.startsWith(term) || words.some(word => word.startsWith(term)))
    })
  }
  return { NOISES, sfx, isLoop, listSfx }
}
