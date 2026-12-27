// Stories in several films: one file that knows the people, the places and what has happened, scenes in plain words that
// become films, and a check that everything still fits together.
import { spot } from './stage.mjs'
import { shotHour } from './effects.mjs'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { SELF, faults } from './cast.mjs'
import { character, find, models, suggest } from './load.mjs'

const json = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch (e) { throw new Error(`${f}: ${e.message}`) } }, write = (f, d) => { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, `${JSON.stringify(d, null, 2)}\n`) }
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
/** What a new episode is filled with, so that the check knows when somebody forgot to write it */
const BLANK = { where: 'Where we are, in one breath.', want: 'What they want today.', obstacle: 'What gets in the way.', tries: 'They try.', worse: 'It gets worse.', turn: 'The turn: they see it another way.', last: 'The last line, which calls back to the first.', summary: 'What happens, in two sentences. It is added to the story once the film is rendered.' }
/** Ways to stage a scene; each becomes one shot. See the skill, references/series.md */
export const STAGES = {
  walk: 'who walks along the street, the camera goes before them', arrive: 'the first one walks up to the others, seen from the side', talk: 'they stand and talk; the camera goes to whoever speaks', sit: 'they sit, on `on` (cafe-set unless told otherwise)',
  notice: 'the first one stops and sees `thing`', show: '`thing` alone, the camera goes round it', think: 'the first one alone, slowly closer', leave: 'they walk away from us', title: 'a street and the title over it', end: 'black, and the last words',
}
export const root = (from) => { for (let d = resolve(from); ; d = dirname(d)) { if (existsSync(join(d, 'story.json'))) return d; if (d === dirname(d)) throw new Error(`There is no story.json in ${from} or above it. Begin with: kit story new <name>`) } }
export const episodes = (home) => (existsSync(join(home, 'episodes')) ? readdirSync(join(home, 'episodes')).filter((d) => existsSync(join(home, 'episodes', d, 'scenes.json'))).sort() : []).map((d) => ({ id: d, folder: join(home, 'episodes', d), ...json(join(home, 'episodes', d, 'scenes.json')) }))
/** Everything about somebody that must not change once a film with them exists */
const print = (c) => createHash('sha1').update(JSON.stringify([...SELF.filter((k) => k !== 'voice'), 'clothes', 'top', 'bottom', 'pattern', 'wears', 'drape'].map((k) => c[k] ?? null))).digest('hex').slice(0, 12)

export function create(name, folder) {
  const home = resolve(folder, name); if (existsSync(join(home, 'story.json'))) throw new Error(`${home} has a story already`)
  write(join(home, 'story.json'), {
    title: name, premise: 'Who wants what, and what is in the way. One sentence.', theme: 'What it is about underneath. A few words.', tone: 'dry, warm, never cruel',
    world: { rules: ['What is always true here'], places: { home: { place: '', note: 'Fill in with: kit place, kit scout' } } },
    cast: { mara: { role: 'lead', wants: 'what they are after', flaw: 'what in them gets in the way', speech: 'how they talk; one line they would say', with: { tomas: 'what is between the two' } }, tomas: { role: 'friend', wants: '', flaw: '', speech: '', with: {} } },
    look: { music: 'calm', size: [1920, 1080], crowd: 0.25 }, running: ['Things that come back: a joke, an object, a place'], soFar: [], locked: {},
  })
  mkdirSync(join(home, 'characters'), { recursive: true }); return home
}
export function episode(home, title) {
  const story = json(join(home, 'story.json')), n = episodes(home).length + 1, id = `${String(n).padStart(2, '0')}-${slug(title)}`, folder = join(home, 'episodes', id), [lead, other = lead] = Object.keys(story.cast), place = Object.keys(story.world.places)[0]
  write(join(folder, 'scenes.json'), {
    title, place, summary: BLANK.summary, changes: 'What is different at the end from the beginning', scenes: [
      { stage: 'title', say: [{ text: BLANK.where }] },
      { stage: 'walk', who: [lead], say: [{ by: lead, text: BLANK.want }] },
      { stage: 'arrive', who: [other, lead], say: [{ by: other, text: BLANK.obstacle }] },
      { stage: 'talk', who: [lead, other], say: [{ by: lead, text: BLANK.tries }, { by: other, text: BLANK.worse }] },
      { stage: 'think', who: [lead], say: [{ text: BLANK.turn }] },
      { stage: 'leave', who: [lead, other], say: [{ by: lead, text: BLANK.last }] },
      { stage: 'end', text: title },
    ],
  })
  return folder
}

/* ------------------------------------------------------------ from scenes to a film */
const q = (v) => JSON.stringify(v)
const split = (who) => { const [name, outfit] = who.split('@'); return { name, outfit, key: name.replace(/-(\w)/g, (_, c) => c.toUpperCase()) } }
/** The film of an episode as readable code: change it afterwards as you like, or change the scenes and make it again. */
export function film(folder) {
  const home = root(folder), story = json(join(home, 'story.json')), e = json(join(folder, 'scenes.json')), at = story.world.places[e.place] ?? { place: e.place }, studio = e.place === 'studio'
  const cast = [...new Set(e.scenes.flatMap((s) => s.who ?? []))], shots = []
  const hour = e.hour ?? at.hour ?? (studio ? 10 : undefined)
  let d = 10
  /** Who stood further back along the street in the scene before: whoever was on the left stays on the left. */
  let stood = []
  e.scenes.forEach((s, i) => {
    const who = (s.who ?? []).map(split); if (s.stage === 'talk' && who.length > 1 && who.every((w) => stood.includes(w.name))) who.sort((x, y) => stood.indexOf(x.name) - stood.indexOf(y.name))
    if (['arrive', 'talk'].includes(s.stage)) stood = who.map((w) => w.name); else if (['title', 'end'].includes(s.stage)) stood = []
    const keys = who.map((w) => `S.${w.key}`), a = keys[0], id = s.id ?? `${s.stage}-${i + 1}`, D = s.at ?? d, make = who.map((w) => `S.${w.key} = S.actor(${q(w.name)}${w.outfit ? `, { outfit: ${q(w.outfit)} }` : ''})`), setup = [...make], frame = [], P = 'P(S)'
    const talk = who.length ? `speaks(S, t, { ${who.map((w) => `${/^\w+$/.test(w.name) ? w.name : q(w.name)}: S.${w.key}`).join(', ')} })` : ''
    if (s.outfit) throw new Error(`${id}: outfits belong to the person: who: ["${who[0]?.name}@${s.outfit}"]`)
    const beside = (n) => (n ? `P(S) - ${(n * 0.75).toFixed(2)}` : 'P(S)')
    switch (s.stage) {
      case 'walk': keys.forEach((k, n) => frame.push(`S.move(${k}, ${D} + t * 1.3 - ${n * 0.15}, ${beside(n)})`)); frame.push(talk, `S.shoot({ d: ${D + 3.9} + t * 1.3, s: P(S) - 1.3, y: 1.6 }, { d: ${D + 0.3} + t * 1.3, s: P(S) - ${(0.35 * (who.length - 1)).toFixed(2)}, y: 1.32 }, ${36 + who.length * 3})`); d = D + 14; break
      case 'arrive': keys.slice(1).forEach((k, n) => frame.push(`S.move(${k}, ${D} + ${n * 0.8}, P(S) - ${(n * 0.3).toFixed(1)})`, `S.lookAt(${k}, ${a})`)); frame.push(`S.along(${a}, [[-1.6, ${(D - 7.2).toFixed(1)}, P(S)], [2.9, ${D - 1.35}, P(S)]], t)`, ...(keys[1] ? [`if (t > 2.6) S.lookAt(${a}, ${keys[1]})`] : []), talk, `{ const q = ease(t / 3); S.shoot({ d: mix(${D - 2.6}, ${D - 0.7}, q), s: P(S) - mix(4.4, 3.2, q), y: 1.55 }, { d: mix(${D - 2.4}, ${D - 0.6}, q), s: P(S), y: 1.3 }, 42) }`); d = D; break
      case 'talk': keys.forEach((k, n) => { frame.push(`S.move(${k}, ${D} - ${(1.35 - n * 1.35).toFixed(2)}, P(S)${n > 1 ? ` - ${(n - 1) * 0.6}` : ''})`) }); if (keys[1]) frame.push(`S.lookAt(${a}, ${keys[1]})`, ...keys.slice(1).map((k) => `S.lookAt(${k}, ${a})`)); frame.push(talk, `cut(S, t, [${keys.join(', ')}], [${(s.say ?? []).map((l) => Math.max(-1, who.findIndex((w) => w.name === l.by))).join(', ')}])`); d = D; break
      case 'sit': { const on = s.on ?? 'cafe-set', seats = find(on)?.seats?.length ?? 0; setup.push(`S.seat = S.put(${q(on)}, ${D}, P(S), { turn: ${on === 'cafe-set' ? 270 : "'road'"} })`); keys.forEach((k, n) => frame.push(seats > n ? `S.sit(${k}, S.seat, ${n})` : `S.move(${k}, ${D} + ${n}, P(S) - 1.2)`)); frame.push(talk, `S.shoot({ d: ${D} - 0.5 + k * 0.7, s: P(S) - 3.4, y: 1.45 }, { d: ${D}, s: P(S), y: 0.95 }, 40)`); break }
      case 'notice': setup.push(`S.thing = S.put(${q(s.thing)}, ${D + 5}, P(S) + 0.4${find(s.thing)?.kind === 'animal' ? ', { turn: 184 }' : ''})`); frame.push(`S.along(${a}, [[-1.6, ${(D - 4.1).toFixed(1)}, P(S) - 0.7], [1.6, ${D}, P(S) - 0.7]], t)`, `if (t > 1.5) S.lookAt(${a}, S.thing)`, ...keys.slice(1).map((k, n) => `S.move(${k}, ${D - 1.2 - n * 0.6}, P(S) - 1.3)`), talk, `{ const q = ease((t - 1.9) / 0.5); q < 0.5 ? S.shoot({ d: ${D + 2.6}, s: P(S) - 1.7, y: 1.6 }, { d: ${D}, s: P(S) - 0.7, y: 1.42 }, 34) : S.shoot({ d: ${D - 1.1}, s: P(S) - 1.5, y: 1.72 }, S.thing, 36 - k * 5) }`); d = D + 6; break
      case 'show': setup.push(`S.thing = S.put(${q(s.thing)}, ${D + 2}, P(S) + 0.4)`); frame.push(`S.orbit(S.thing, -28 + k * 50, Math.max(1.4, Math.hypot(...S.thing.size) * 1.5), Math.max(0.6, S.thing.size[1] * 0.75), 34)`); break
      case 'think': frame.push(`S.move(${a}, ${D}, P(S))`, `S.lookAt(${a}, S.at(${D + 4}, P(S) - 4))`, talk, `S.shoot({ d: ${D + 2.5} - k * 0.7, s: P(S) - 2.2 + k * 0.5, y: 1.52 }, { d: ${D}, s: P(S), y: 1.47 }, 33)`); break
      case 'leave': keys.forEach((k, n) => frame.push(`S.move(${k}, ${D} + t * 1.25 - ${n * 0.15}, ${beside(n)})`)); frame.push(talk, `S.shoot({ d: ${D - 3} + t * 0.35, s: P(S) - 0.9, y: 1.6 + k * 0.9 }, { d: ${D + 1.5} + t * 1.25, s: P(S) - 0.4, y: 1.35 }, 42)`); d = D + 12; break
      case 'title': setup.push(`S.title = S.add('title', ${q(`${s.small ?? story.title !== e.title ? `<small>${s.small ?? story.title}</small>` : ''}${s.text ?? e.title}`)})`); frame.push(studio ? 'S.shoot({ d: -6, s: 0, y: 1.6 }, { d: 0, s: 0, y: 1.2 }, 40)' : `{ const q = ease(k); S.shoot({ d: mix(-10, 3, q), s: mix(-1, P(S) - 1, q), y: mix(8, 2, q) }, { d: mix(26, 18, q), s: P(S) * 0.6, y: 1.5 }, 44) }`, `S.title.style.opacity = ease(t / 0.7) * (1 - ease((t - S.long + 0.9) / 0.6))`); break
      case 'end': setup.push(`S.add('fade').style.opacity = 1`, `S.end = S.add('end', ${q(`${s.text ?? e.title}<small>${s.small ?? 'Everybody in it is invented. Any narration is synthetic.'}</small>`)})`); frame.push('S.shoot({ d: 0, s: 0, y: 2 }, { d: 10, s: 0, y: 2 }, 40)', 'S.end.style.opacity = ease(t / 0.6)'); break
      default: throw new Error(`${id}: there is no stage "${s.stage}"; there are ${Object.keys(STAGES).join(', ')}`)
    }
    for (const [n, id2] of (s.with ?? []).entries()) { setup.push(`S.more${n} = S.put(${q(id2)}, ${D + 1.5 + n * 0.7}, P(S) - 0.3${find(id2)?.kind === 'animal' ? ', { turn: 200 }' : ''})`) }
    const say = (s.say ?? []).map((l) => (typeof l === 'string' ? { text: l } : l))
    shots.push(`    {
      id: ${q(id)}, ${s.stage === 'end' ? 'min: 3' : s.stage === 'arrive' ? 'lead: 2.4, tail: 0.8' : s.stage === 'notice' ? 'lead: 2, min: 4.5, tail: 0.8' : `min: ${say.length ? 3 : 4}, tail: ${s.stage === 'leave' ? 1.8 : 0.7}`}, say: ${q(say)},${s.sound ? ` sfx: () => [[${q(s.sound)}, 0.4]],` : ''}
      setup(S) { ${setup.join('; ')} },
      frame(S, t, k) { ${frame.filter(Boolean).join('; ')} },
    },`)
  })
  const text = `// "${e.title}", from ${basename(home)}. Made from scenes.json by \`kit story film\`; making it again replaces this file.
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }, mix = (a, b, k) => a + (b - a) * k
/** Metres to the right of the middle of the street where they walk */
const P = (S) => (S.path ??= ${studio ? 0 : at.side !== undefined ? q(at.side) : "S.pavement('right', 12)"})
/** Whoever says the line moves and the others listen. */
function speaks(S, t, who) { const i = S.shot.say.findLastIndex((_, n) => t >= S.cue(n) - 0.1 && t < S.cue(n) + S.cues[n].long), by = S.shot.say[i]?.by; for (const [n, a] of Object.entries(who)) { a.act.talk = n === by ? 0.85 : 0; a.act.nod = by && n !== by ? 0.12 : 0 } }
/** The camera goes to whoever speaks, always from the same side of the two, and shows both to begin with. */
function cut(S, t, who, by) {
  const i = by.findLastIndex((_, n) => t >= S.cue(n) - 0.2), a = who[by[i]], b = who.find((q) => q !== a), side = P(S)
  if (!a || !b || (i === 0 && by.length > 1)) return S.shoot({ d: (who[0].d + who.at(-1).d) / 2, s: side - 3.1, y: 1.55 }, { d: (who[0].d + who.at(-1).d) / 2, s: side, y: 1.32 }, 44)
  const way = Math.sign(b.d - a.d); S.shoot({ d: a.d + way * 1.95, s: side - 0.75, y: 1.66 }, { d: a.d, s: side, y: 1.54 }, 33)
}

export default {
  name: ${q(basename(folder))}, ${studio ? 'studio: true' : `place: ${q(at.place)}`},${hour === undefined ? '' : ` hour: ${q(hour)},`} month: ${e.month ?? at.month ?? 6}, crowd: ${story.look.crowd ?? 0.25}, music: ${q(e.music ?? story.look.music ?? 'calm')}, size: ${q(story.look.size ?? [1920, 1080])},${story.look.voice ? ` voice: ${q(story.look.voice)},` : ''}
  characters: ${q(cast)},
  shots: [
${shots.join('\n')}
  ],
}
`
  writeFileSync(join(folder, 'film.mjs'), text); return join(folder, 'film.mjs')
}

/* ------------------------------------------------------------- does it still fit */
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))
export function continuity(home) {
  const story = json(join(home, 'story.json')), wrong = [], look = [], names = Object.keys(story.cast ?? {}), people = new Map()
  for (const n of names) { try { const c = character(n, home); people.set(n, c); wrong.push(...faults(c)); for (const o of Object.keys(c.outfits ?? {})) wrong.push(...faults(character(`${n}@${o}`, home))) } catch (e) { wrong.push(e.message) } }
  for (const [n, was] of Object.entries(story.locked ?? {})) if (people.has(n) && print(people.get(n)) !== was) wrong.push(`${n} looks different from the films that exist. Undo the change, or give the new clothes as an outfit; on purpose: kit story lock --again`)
  const l = [...people.values()]; l.forEach((a, i) => l.slice(i + 1).forEach((b) => { if (a.top && b.top && far(a.top, b.top) < 70) look.push(`${a.name} and ${b.name} wear nearly the same colour; from afar nobody can tell them apart`); if (a.face === b.face && (a.kin ?? 0) === (b.kin ?? 0)) wrong.push(`${a.name} and ${b.name} have the same face; give one of them another face or kin`); const service = story.look?.voice?.service; if (service && a.voice?.[service] && a.voice[service] === b.voice?.[service]) look.push(`${a.name} and ${b.name} have the same voice, ${a.voice[service]}`) }))
  for (const [n, c] of Object.entries(story.cast ?? {})) { if (!c.wants) look.push(`${n} wants nothing yet; who wants nothing has no scenes`); if (!c.speech) look.push(`nothing says how ${n} talks`) }
  for (const [n, p] of Object.entries(story.world?.places ?? {})) if (!/^-?\d/.test(spot(p.place) ?? '') && p.place !== 'studio') look.push(`the place "${n}" has no coordinates yet: kit place, then kit scout`)
  const all = episodes(home), heard = new Set()
  all.forEach((e, i) => {
    const at = (t) => `${e.id}: ${t}`; if (!story.world.places[e.place] && e.place !== 'studio' && !/^-?\d/.test(spot(e.place) ?? '')) wrong.push(at(`the place "${e.place}" is not in the story; there are ${Object.keys(story.world.places).join(', ')}`))
    const worn = new Map(), here = new Set()
    e.scenes.forEach((s, k) => {
      const sc = at(`scene ${k + 1} (${s.stage})`); if (!STAGES[s.stage]) wrong.push(`${sc}: no such stage; there are ${Object.keys(STAGES).join(', ')}`)
      for (const w of s.who ?? []) { const { name, outfit = '' } = split(w); here.add(name); if (!people.has(name)) wrong.push(`${sc}: ${name} is not in the cast`); else if (outfit && !people.get(name).outfits?.[outfit]) wrong.push(`${sc}: ${name} has no outfit "${outfit}"`); if (worn.has(name) && worn.get(name) !== outfit && !s.later) look.push(`${sc}: ${name} changes clothes from one scene to the next; say "later": true if time has passed`); worn.set(name, outfit) }
      for (const x of s.say ?? []) { if (x.by && !(s.who ?? []).some((w) => split(w).name === x.by)) wrong.push(`${sc}: ${x.by} speaks but is not in the scene`); const t = x.text ?? x; if (heard.has(t)) look.push(`${sc}: this line was said before: "${t.slice(0, 50)}"`); heard.add(t); if (Object.values(BLANK).includes(t)) wrong.push(`${sc}: "${t}" is still the placeholder`) }
      for (const id of [s.thing, s.on, ...(s.with ?? [])].filter(Boolean)) if (!find(id) && !/^\./.test(id)) wrong.push(`${sc}: there is no "${id}".${suggest(models(), id)}`)
      if (['walk', 'arrive', 'talk', 'sit', 'notice', 'think', 'leave'].includes(s.stage) && !s.who?.length) wrong.push(`${sc}: needs who`); if (['notice', 'show'].includes(s.stage) && !s.thing) wrong.push(`${sc}: needs thing`); if (s.stage === 'talk' && s.who?.length < 2) wrong.push(`${sc}: talking takes two; use think for one`)
    })
    if (!e.summary || e.summary === BLANK.summary) look.push(at('has no summary; later episodes are written from it')); if (i && ![...here].some((n) => all.slice(0, i).some((p) => p.scenes.some((s) => (s.who ?? []).some((w) => split(w).name === n))))) look.push(at('nobody from earlier episodes is in it'))
  })
  return { wrong: [...new Set(wrong)], look: [...new Set(look)], episodes: all.length, people: names.length }
}
/** After a film exists its people are fixed, and what happened becomes part of the story. */
export function lock(home, again) {
  const f = join(home, 'story.json'), story = json(f), used = new Set(episodes(home).flatMap((e) => e.scenes.flatMap((s) => (s.who ?? []).map((w) => split(w).name)))); story.locked ??= {}
  for (const n of used) if (again || !story.locked[n]) story.locked[n] = print(character(n, home))
  story.soFar = episodes(home).filter((e) => e.summary && e.summary !== BLANK.summary).map((e) => ({ episode: e.id, happened: e.summary, changes: e.changes })); write(f, story); return story
}
/** Everything somebody needs to write the next episode, on one page */
export function brief(home) {
  const s = json(join(home, 'story.json')), all = episodes(home), line = (k, v) => (v ? `${k}: ${v}` : '')
  const places = Object.entries(s.world.places).map(([n, p]) => `  ${n}: ${p.place || '?'} at ${p.hour ?? (n === 'studio' ? 10 : shotHour({}))} h${p.note ? `, ${p.note}` : ''}`)
  return [`${s.title}`, line('premise', s.premise), line('theme', s.theme), line('tone', s.tone), '', 'PEOPLE (look from characters/<name>.json, never described anew)', ...Object.entries(s.cast).flatMap(([n, c]) => { let k = {}; try { k = character(n, home) } catch {} return [`  ${n}, ${c.role}: ${k.about ?? ''}`, `    wants ${c.wants || '?'} · flaw ${c.flaw || '?'} · talks ${c.speech || '?'}${k.outfits ? ` · outfits ${Object.keys(k.outfits).join(', ')}` : ''}`, ...Object.entries(c.with ?? {}).map(([o, t]) => `    with ${o}: ${t}`)] }), '', 'PLACES', ...places, ...(s.world.rules ?? []).map((r) => `  always: ${r}`), '', 'COMES BACK', ...(s.running ?? []).map((r) => `  ${r}`), '', 'SO FAR', ...(all.length ? all.map((e) => `  ${e.id}: ${e.summary}${e.changes ? ` → ${e.changes}` : ''}`) : ['  nothing yet'])].filter((l) => l !== undefined).join('\n')
}
