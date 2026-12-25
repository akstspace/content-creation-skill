// Who speaks: the voices of this Mac, or, when the user has agreed to it, a speech service on the internet.
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { spot } from './stage.mjs'
let known
export const voices = () => (known ??= process.platform !== 'darwin' ? [] : execFileSync('say', ['-v', '?']).toString().split('\n').map((l) => /^(.+?)\s+([a-z]{2,3})[_-](\w+)\s+#/.exec(l)).filter(Boolean).map(([, name, language, country]) => ({ name, language, country })))
/** Sound effects and singing, not speakers */
const ODD = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox)/
const GOOD = ['Samantha', 'Daniel', 'Karen', 'Moira', 'Tessa', 'Rishi']
export function pick(language = 'en', country = '') {
  const l = voices().filter((v) => v.language === language && !ODD.test(v.name)), rank = (v) => (v.country === country.toUpperCase() ? 8 : 0) + (/Premium/.test(v.name) ? 4 : /Enhanced/.test(v.name) ? 3 : 0) + (GOOD.includes(v.name) ? 2 : 0) - (/\((?!Enh|Prem)/.test(v.name) ? 1 : 0)
  return l.sort((a, b) => rank(b) - rank(a) || GOOD.indexOf(a.name) - GOOD.indexOf(b.name))[0]
}
/**
 * Speech services that work through a program on this computer. The words of the film leave the computer, so the kit
 * uses them only with --online-voices, which stands for: the user was asked and said yes.
 */
export const SERVICES = {
  edge: { program: 'edge-tts', about: 'edge-tts: free, no account, sends the words to Microsoft', list: 'edge-tts --list-voices', sample: 'en-GB-SoniaNeural',
    say: (v, text, out) => ['edge-tts', [`--voice=${v.name}`, `--rate=${percent(v.rate)}`, `--text=${text}`, `--write-media=${out}`]] },
  elevenlabs: { program: 'elevenlabs', about: 'elevenlabs: sends the words to ElevenLabs, uses the credits of the account that is logged in', list: 'elevenlabs voices search', sample: 'a voice id',
    say: (v, text, out) => ['elevenlabs', ['text-to-speech', 'convert', `--voice-id=${v.name}`, `--text=${text}`, `--model-id=${v.model ?? 'eleven_multilingual_v2'}`, `--voice-settings.speed=${Math.max(0.7, Math.min(1.2, v.rate / 178)).toFixed(2)}`, '--output-format=mp3_44100_128', `--output=${out}`, '--quiet']] },
}
const percent = (rate) => { const p = Math.max(-50, Math.min(50, Math.round((rate / 178 - 1) * 100))); return `${p < 0 ? '' : '+'}${p}%` }
export const installed = (service) => spawnSync(SERVICES[service].program, ['--help'], { stdio: 'ignore' }).status === 0

/**
 * film.voice may be { name, rate } or { language: 'es', rate }, or be left out: then it is English as spoken where the film is set, if this Mac has that.
 * With { service: 'edge' | 'elevenlabs', name } the narrator is a voice of that service, and characters speak with the voice their file gives under
 * that word: "voice": { "name": "Samantha", "rate": 182, "edge": "en-US-AriaNeural", "elevenlabs": "<voice id>" }.
 */
export async function voiceFor(film) {
  const v = film.voice ?? {}, rate = v.rate ?? 178
  if (v.name && !v.service) return { name: v.name, rate }
  let country = film.people ?? ''
  if (!country && film.place) { const { isoAt } = await import('./library/who.mjs'); country = isoAt(...spot(film.place).split(',').map(Number)) }
  const best = pick(v.language ?? 'en', v.country ?? country); if (!best) throw new Error(`This computer has no voice for "${v.language ?? 'en'}". See: kit voices`)
  return { name: best.name, rate }
}
/** The voice of a service for whoever says a line, or nothing when the film does not ask for a service */
export function online(film, who) {
  const v = film.voice ?? {}, own = who && film.characters.find((c) => c.name === who)?.voice; if (!v.service) return
  const name = own ? own[v.service] : v.name; return { service: v.service, name, rate: own?.rate ?? v.rate ?? 178, model: v.model }
}
/** Says a line into a wav file. What a service has said once is kept next to the film: the same words are never sent, or paid for, twice. */
export function speak(v, text, out, keep) {
  if (!v.service) { execFileSync('say', ['-v', v.name, '-r', String(v.rate), '-o', out, '--data-format=LEI16@44100', '--', text]); return }
  mkdirSync(keep, { recursive: true }); const f = join(keep, `${v.service}-${createHash('sha1').update(JSON.stringify([v.name, v.rate, v.model ?? '', text])).digest('hex').slice(0, 16)}.wav`)
  if (!existsSync(f)) {
    const mp3 = `${f}.mp3`, [program, args] = SERVICES[v.service].say(v, text, mp3), r = spawnSync(program, args, { encoding: 'utf8', timeout: 120000 })
    if (r.status !== 0 || !existsSync(mp3)) { rmSync(mp3, { force: true }); throw new Error(`${program} did not say "${text.slice(0, 40)}": ${(r.error?.message ?? r.stderr ?? '').trim().split('\n').slice(-2).join(' ').slice(0, 240)}`) }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp3, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', f]); rmSync(mp3)
  }
  copyFileSync(f, out)
}
