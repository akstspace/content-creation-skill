// Reading what others wrote: the library, films and characters.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { faults, wear } from './cast.mjs'
import { search, suggest } from './search.mjs'
import { KIT, LIB } from './stage.mjs'

const read = (n) => JSON.parse(readFileSync(join(LIB, `${n}.json`), 'utf8')), kept = {}
export const library = (n = 'index') => (kept[n] ??= read(n))
/** Everything that can be put on the set, or everything a surface can be made of */
export const models = () => library()
export const find = (id) => models().find((q) => q.id === id || q.id === `tree:${id}`) ?? library('materials').find((q) => q.id === id)
export { search, suggest }

/** Folders where characters are looked for: next to the film, then further up, then those of the kit */
export function shelves(from) { const out = []; for (let d = resolve(from); ; d = dirname(d)) { out.push(join(d, 'characters')); if (d === dirname(d)) break } return [...out, join(KIT, 'characters')].filter((d) => existsSync(d)) }
export function character(who, from = process.cwd()) {
  if (typeof who === 'object') return who
  const [name, outfit] = who.split('@')
  for (const d of shelves(from)) { const f = join(d, `${name}.json`); if (existsSync(f)) { let c; try { c = JSON.parse(readFileSync(f, 'utf8')) } catch (e) { throw new Error(`${f}: ${e.message}`) } return wear({ ...c, name }, outfit) } }
  const all = characters(from); throw new Error(`There is no character "${name}". ${all.length ? `There are: ${all.map((c) => c.name).join(', ')}` : 'Make one with: kit character new <name>'}`)
}
export const characters = (from = process.cwd()) => [...new Map(shelves(from).reverse().flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), join(d, f)]))).entries()].map(([name, file]) => ({ name, file }))

/** The film with its characters read; faults of characters are thrown as one message. */
export async function load(path) {
  const file = resolve(path); if (!existsSync(file)) throw new Error(`There is no film ${file}`)
  const film = (await import(pathToFileURL(file))).default; if (!film?.shots) throw new Error('A film file has to `export default { shots: [...] }`')
  const cast = (film.characters ?? []).map((c) => character(c, dirname(file))), bad = cast.flatMap(faults); if (bad.length) throw new Error(bad.join('\n'))
  return { file, film: { ...film, characters: cast } }
}
