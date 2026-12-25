// Who is in the film. A character is a small file of facts: the same facts give the same person in every shot, film and country.
// Runs in the page and in Node: nothing here needs a browser until `recast`.
import { castOf, CLOTHES, HEADS } from './library/who.mjs'

export const PATTERNS = ['plain', 'stripes', 'gingham', 'plaid', 'sailor', 'flowers', 'dots', 'melange', 'knit', 'borders']
export const WEARS = ['cap', 'beanie', 'kufi', 'songkok', 'turban', 'sunhat', 'nonla', 'ghutra', 'agal', 'glasses', 'shades', 'phones', 'pack', 'tote', 'paper', 'brief', 'sling', 'studs']
const HATS = WEARS.slice(0, 8), STOLES = { scarf: [0.15, 0.034, 0.36], shawl: [0.26, 0.012, 0.42], pallu: [0.24, 0.012, 0.5], strap: [0.028, 0.006, 0], straps: [0.042, 0.011, 0] }
export const FACES = Object.keys(HEADS), OUTFITS = Object.keys(CLOTHES)
/** Everything a character file may say, and what each fact means */
export const FACTS = {
  name: 'one word, lower case; the name of the file', about: 'who they are, one sentence; for people and for writing lines', face: `one of: ${FACES.join(', ')} (beard has a close cap in the colour of hair)`, clothes: `one of: ${OUTFITS.join(', ')}`,
  kin: '0 is the pictured face, 1 to 99 are relatives with other proportions', build: '0.84 slim to 1.15 broad', height: 'metres, 1.45 to 2.05', skin: '#rrggbb', hair: '#rrggbb', top: '#rrggbb, upper garment', bottom: '#rrggbb, lower garment',
  pattern: `on the upper garment: ${PATTERNS.join(', ')}`, patternSize: '0 to 0.9', wears: `things and their colours, { glasses: "#17181a" }: ${WEARS.join(', ')}`, drape: `{ kind, color }: ${Object.keys(STOLES).join(', ')}`, mask: 'true for a face mask', outfits: '{ rain: { clothes, top, ... } }: other clothes for the same person, used as mara@rain', outfit: 'which of them is worn; filled in by the kit', voice: '{ edge, elevenlabs, rate }, see: kit voices',
}
const COLOUR = /^#[0-9a-f]{6}$/i, hex = (c) => parseInt(c.slice(1), 16)
/** What is wrong with a character, as sentences; empty when nothing is. */
export function faults(c) {
  const out = [], say = (t) => out.push(`${c.name ?? 'character'}: ${t}`), range = (k, a, b) => c[k] !== undefined && !(c[k] >= a && c[k] <= b) && say(`${k} has to be between ${a} and ${b}`)
  for (const k of Object.keys(c)) if (!FACTS[k]) say(`"${k}" is not known; there are ${Object.keys(FACTS).join(', ')}`)
  if (!/^[a-z][a-z0-9-]*$/.test(c.name ?? '')) say('needs a name of small letters, digits and dashes')
  if (!HEADS[c.face]) say(`face "${c.face}" does not exist; there are ${FACES.join(', ')}`)
  if (!CLOTHES[c.clothes]) say(`clothes "${c.clothes}" do not exist; there are ${OUTFITS.join(', ')}`)
  for (const k of ['skin', 'hair', 'top', 'bottom']) if (c[k] !== undefined && !COLOUR.test(c[k])) say(`${k} has to look like #a1b2c3`)
  range('kin', 0, 99); range('build', 0.84, 1.15); range('height', 1.45, 2.05); range('patternSize', 0, 0.9)
  if (c.pattern && !PATTERNS.includes(c.pattern)) say(`pattern "${c.pattern}" does not exist; there are ${PATTERNS.join(', ')}`)
  for (const [k, v] of Object.entries(c.wears ?? {})) { if (!WEARS.includes(k)) say(`cannot wear "${k}"; there are ${WEARS.join(', ')}`); if (!COLOUR.test(v)) say(`the colour of ${k} has to look like #a1b2c3`) }
  const hats = Object.keys(c.wears ?? {}).filter((k) => HATS.includes(k)); if (hats.length + (HEADS[c.face]?.hat ? 1 : 0) > 1) say(`two things on the head: ${[...hats, ...(HEADS[c.face]?.hat ? [`the face "${c.face}" has a hat or scarf already`] : [])].join(', ')}`)
  if (c.drape && !STOLES[c.drape.kind]) say(`drape has to be one of ${Object.keys(STOLES).join(', ')}`)
  return out
}
/** What makes somebody who they are; an outfit may change everything else. */
export const SELF = ['face', 'kin', 'build', 'height', 'skin', 'hair', 'voice']
/** The same person in one of their outfits */
export function wear(c, outfit) {
  if (!outfit) return c
  const o = c.outfits?.[outfit]; if (!o) throw new Error(`${c.name} has no outfit "${outfit}"; there are: ${Object.keys(c.outfits ?? {}).join(', ') || 'none'}`)
  const no = Object.keys(o).filter((k) => SELF.includes(k)); if (no.length) throw new Error(`${c.name}@${outfit} changes ${no.join(', ')}; an outfit is clothes only, else it is somebody else`)
  const { wears, drape, pattern, mask, ...rest } = c; return { ...rest, ...o, outfit }
}
/** A character as the stage understands one */
function member(c) {
  const d = { wear: c.clothes, ride: true, still: true, rough: undefined }
  if (c.top) d.up = [hex(c.top)]; if (c.bottom) d.low = [hex(c.bottom)]
  if (c.pattern && c.pattern !== 'plain') d.print = [PATTERNS.indexOf(c.pattern) + (c.patternSize ?? 0.4)]
  d.with = Object.entries(c.wears ?? {}).map(([k, v]) => [1, k, [hex(v)]])
  const S = c.drape && STOLES[c.drape.kind]; if (S) d.stole = [c.drape.kind, c.drape.color ? [hex(c.drape.color)] : undefined]
  return { character: c, head: c.face, wear: c.clothes, women: HEADS[c.face].sex === 'f', dress: d, weight: 0, girth: c.build ?? 1, face: c.kin ?? 0, stole: S && { kind: c.drape.kind, width: S[0], thick: S[1], ends: S[2] }, mask: !!c.mask, hair: [c.hair ? hex(c.hair) : 0], skin: [0, 0] }
}
/** Everybody who can be in a film: its own characters first, then the people of the place as far as there is room. */
export function castFor(where, characters = [], [bodies, heads, clothes] = [22, 11, 13]) {
  const own = characters.map(member), H = new Set(own.map((m) => m.head)), C = new Set(own.map((m) => m.wear))
  if (H.size > heads || C.size > clothes || own.length > bodies) throw new Error(`Too many different characters for one film: at most ${bodies}, with ${heads} faces and ${clothes} ways to dress`)
  for (const m of castOf(where, bodies, heads, clothes)) {
    if (own.length >= bodies || (!H.has(m.head) && H.size >= heads) || (!C.has(m.wear) && C.size >= clothes)) continue
    own.push(m); H.add(m.head); C.add(m.wear)
  }
  return own
}
/** In the page: give the street these people. */
export async function recast(crowd, members) {
  const [{ Rig, fit, PROPS }, { compose }] = await Promise.all([import('./library/body.mjs'), import('./library/who.mjs')])
  const f = crowd.figures, heads = [...new Set(members.map((m) => m.head))], clothes = [...new Set(members.map((m) => m.wear))]
  crowd.ready = false; crowd.turn++
  await f.load(crowd.gl, heads, clothes)
  crowd.cast = members.map((who, i) => { const body = compose(who); f.setBody(i, body); return { who, body, rig: new Rig(body), head: heads.indexOf(who.head), wear: clothes.indexOf(who.wear), fits: new Map(PROPS.map((k) => [k, fit(k, body)])) } })
  crowd.dressed = ''; crowd.chosen = -1; crowd.walkers.clear(); crowd.bikes.group.visible = crowd.ready = true
}
