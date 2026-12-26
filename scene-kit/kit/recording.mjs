import { spawnSync } from 'node:child_process'
import { realpathSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, sep, win32 } from 'node:path'
import { mediaTool } from './programs.mjs'
export const inputOptions = ['-protocol_whitelist', 'file', '-format_whitelist', 'wav,mp3,flac,ogg,mov,aac,aiff,matroska,caf,wv,ape']

export function inspectRecording(home, relativePath) {
  if (typeof relativePath !== 'string' || !relativePath.trim() || win32.isAbsolute(relativePath) ||
      /[:\0]/.test(relativePath) || relativePath.split(/[\\/]/).includes('..')) {
    throw new Error('audio must be a relative file path inside the film folder')
  }
  const root = realpathSync(home)
  let file
  try { file = realpathSync(join(root, relativePath)) }
  catch { throw new Error(`Cannot find audio file: ${relativePath}`) }
  const local = relative(root, file)
  if (isAbsolute(local) || local === '..' || local.startsWith(`..${sep}`) || !statSync(file).isFile()) {
    throw new Error(`audio must be a regular file inside the film folder: ${relativePath}`)
  }
  // Only probe standalone media, never playlists or network resources.
  const probe = spawnSync(mediaTool('ffprobe'), ['-v', 'error', ...inputOptions,
    '-select_streams', 'a:0', '-show_entries', 'stream=codec_type,duration:format=duration', '-of', 'json', file],
  { encoding: 'utf8', timeout: 10000 })
  if (probe.error) throw new Error(`Cannot verify audio ${relativePath}: ${probe.error.message}`)
  const info = probe.status === 0 ? JSON.parse(probe.stdout) : null
  const stream = info?.streams?.[0]
  if (stream?.codec_type !== 'audio') throw new Error(`Invalid or unsupported audio file: ${relativePath}`)
  const duration = Number(stream.duration ?? info.format?.duration)
  return { file, duration: Number.isFinite(duration) && duration > 0 ? duration : undefined }
}
export const recording = (home, path) => inspectRecording(home, path).file

/** Remove measured padding in seconds at either end of a local line. Both
 * the dry run and the mix round the same boundaries in decoded samples. */
export function clipRange(length, rate, trim) {
  if (trim === undefined) return [0, length]
  if (!Array.isArray(trim) || trim.length !== 2 || !trim.every(v => Number.isFinite(v) && v >= 0)) {
    throw new Error('trim needs [start, end] padding in nonnegative seconds')
  }
  const first = Math.round(trim[0] * rate), end = length - Math.round(trim[1] * rate)
  if (!(end > first)) throw new Error('trim leaves no audio in the line')
  return [first, end]
}
