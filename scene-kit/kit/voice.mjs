import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { executable, mediaTool } from './programs.mjs'

export const SERVICES = {
  edge: { program: 'edge-tts', about: 'edge-tts: free, no account, sends the words to Microsoft', list: 'edge-tts --list-voices', sample: 'en-GB-SoniaNeural',
    say: (v, text, out) => ['edge-tts', [`--voice=${v.name}`, `--rate=${percent(v.rate)}`, `--text=${text}`, `--write-media=${out}`]] },
  elevenlabs: { program: 'elevenlabs', about: 'elevenlabs: sends the words to ElevenLabs, uses the credits of the account that is logged in', list: 'elevenlabs voices search', sample: 'a voice id',
    say: (v, text, out) => ['elevenlabs', ['text-to-speech', 'convert', `--voice-id=${v.name}`, `--text=${text}`, `--model-id=${v.model ?? 'eleven_multilingual_v2'}`, `--voice-settings.speed=${Math.max(0.7, Math.min(1.2, v.rate / 178)).toFixed(2)}`, '--output-format=mp3_44100_128', `--output=${out}`, '--quiet']] },
}
const percent = (rate) => { const p = Math.max(-50, Math.min(50, Math.round((rate / 178 - 1) * 100))); return `${p < 0 ? '' : '+'}${p}%` }
export const installed = service => Object.hasOwn(SERVICES, service) && Boolean(executable(SERVICES[service].program))

export function ttsLines(film) {
  return film.shots.flatMap(s => s.say ?? []).filter(l => l.audio === undefined).map(l => typeof l === 'string' ? { text: l } : l)
}

export function speechEnabled(film, approved, available = installed) {
  if (!approved) return false
  const lines = film.shots && ttsLines(film)
  if (lines?.length === 0) return false
  const service = film.voice?.service
  if (!Object.hasOwn(SERVICES, service)) throw new Error('Choose edge or elevenlabs in voice.service after user approval. See: kit voices')
  if (!available(service)) throw new Error(`${SERVICES[service].program} is unavailable. Omit --online-voices for captions only.`)
  for (const line of lines) {
    if (!online(film, line.by)?.name) throw new Error(`Missing ${service} voice for ${line.by ?? 'narrator'}`)
  }
  return true
}

export function captionDuration(text, rate = 178) {
  const words = text.trim().split(/\s+/).length
  return Math.max(1, words * 60 / (rate > 0 ? rate : 178) * 0.8 + 0.25, Array.from(text).length / 17)
}

export function online(film, who) {
  const v = film.voice ?? {}, own = who && film.characters.find((c) => c.name === who)?.voice; if (!v.service) return
  const name = who ? own?.[v.service] : v.name; return { service: v.service, name, rate: own?.rate ?? v.rate ?? 178, model: v.model }
}
/** Says a line into a wav file. What a service has said once is kept next to the film: the same words are never sent, or paid for, twice. */
export function speak(v, text, out, keep) {
  mkdirSync(keep, { recursive: true }); const f = join(keep, `${v.service}-${createHash('sha1').update(JSON.stringify([v.name, v.rate, v.model ?? '', text])).digest('hex').slice(0, 16)}.wav`)
  if (!existsSync(f)) {
    const mp3 = `${f}.mp3`, [program, args] = SERVICES[v.service].say(v, text, mp3), r = spawnSync(program, args, { encoding: 'utf8', timeout: 120000 })
    if (r.status !== 0 || !existsSync(mp3)) { rmSync(mp3, { force: true }); throw new Error(`${program} did not say "${text.slice(0, 40)}": ${(r.error?.message ?? r.stderr ?? '').trim().split('\n').slice(-2).join(' ').slice(0, 240)}`) }
    execFileSync(mediaTool('ffmpeg'), ['-y', '-loglevel', 'error', '-i', mp3, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', f]); rmSync(mp3)
  }
  copyFileSync(f, out)
}
