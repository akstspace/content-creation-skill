#!/usr/bin/env node
// One command for everything. `kit help` lists what it can do; add --json to any question to get data instead of text.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FACTS, castFor, faults } from './cast.mjs'
import { hasAnimalRig } from './animal-rig.mjs'
import { character, characters, find, library, models, search, suggest } from './load.mjs'
import { HERE, KIT, LIB, STAGE, landmarks } from './stage.mjs'

const HELP = `kit <command>            paths are taken from the folder you are in

Look for things
  search <words>             models, best first      --kind animal|vehicle|boat|tree|plant|street|model|landmark
                             --where japan   --moves (has a walk)   --materials (surfaces instead)   --limit 12   --look (also a picture of them)
  show <id>                  all that is known about one thing, and the line that puts it on the set
  physics <id>               contact shapes, mass and damage response, --scale 1 --json
  look <id> [id...]          one picture of these    --out look.jpg
  place <street, city>       latitude,longitude for a film's \`place\`
  scout <latitude,longitude> pictures of a street with metres on them, where its pavements are, who walks there    --out scout.jpg
  people <place|country>     who walks there, for S.actor({ like })    --month 1-12
  sfx [filter]               local sound effects by name, category or description    --json
  voices                     speech is off by default; list installed online providers

Characters: the same person in every shot and every film
  character list | faces     who exists; pictures of all faces and clothes
  character new <name>       makes characters/<name>.json    --face .. --clothes .. --skin "#8a5a3c" and any other fact
  character sheet <name>     picture from all sides          character facts    what a file may say

New surfaces
  views <id>                 straight pictures of a thing, its parts and size, to paint over    --out views/<id>
  texture <name>             a seamless material in textures/<name>    --from picture.jpg | --prompt "words"   --rough 0..1 --bump 0..2 --flat (no repeat)

Stories in several films, with the same people (run inside the folder of the story)
  story new <name>           stories/<name>/story.json: premise, people, places, what comes back
  story brief                everything needed to write the next episode, on one page
  story episode <title>      episodes/01-title/scenes.json: scenes in plain words   story stages: ways to stage one
  story film <episode>       makes its film.mjs, then use check, sheet, draft, render
  story check                do people, clothes, places, lines and voices still fit together
  story lock                 after rendering: fixes how the people look and adds what happened to the story

Films
  new <name>                 films/<name>/film.mjs    --template story|dialogue|product|explainer
  check <film.mjs>           finds mistakes in a second, without rendering
  motion <video.mp4>         inspect motion and holds    --cuts 2,5.5 --strips folder
                             --exact-cuts for frame-aligned edits   --crop width:height:left:top
  sheet <film.mjs>           three stills of every shot; look at it before going on
  frames <film.mjs>          inspect one shot as full-size PNGs   --only shot --at 0,7-12,42
  draft <film.mjs>           small and fast, with sound      render <film.mjs>   the real one
                             --only shot,shot   --vertical   --square   --jobs N (default 1)
                             --online-voices (only after the user has said yes: the words of the film leave this computer)
  doctor                     is everything installed`

const [cmd = 'help', ...rest] = process.argv.slice(2), opts = {}, words = [], FLAGS = ['json', 'materials', 'moves', 'look', 'vertical', 'square', 'keep', 'flat', 'force', 'again', 'online-voices']
for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (!a.startsWith('--')) { words.push(a); continue } const [k, v] = a.slice(2).split(/=(.*)/s); opts[k] = v ?? (FLAGS.includes(k) || rest[i + 1] === undefined || rest[i + 1].startsWith('--') ? true : rest[++i]) }
const say = (data, text) => console.log(opts.json ? JSON.stringify(data, null, 1) : text), stop = (t) => { throw new Error(t) }, need = (t) => words[0] ?? stop(t)
const metres = (q) => (q.tall ? `${q.tall} m tall` : q.size?.length === 3 ? `${q.size.map((v) => (v < 0.1 ? v.toFixed(2) : v.toFixed(1))).join(' x ')} m` : q.size ? `${q.size[0]} m a repeat` : 'own units, give tall')
const moves = q => q.moves || (q.kind === 'animal' && (!q.file || hasAnimalRig(q.id)))
const line = (q) => `${q.id.padEnd(34)} ${q.name}${q.where ? ` (${q.where.join(', ')})` : ''} · ${q.kind}${moves(q) ? ', walks' : ''} · ${metres(q)}`
const known = (id) => find(id) ?? stop(`There is no "${id}".${suggest([...models(), ...library('materials')], id)}`)
const film = () => need('Name a film file, such as films/story/film.mjs')

function filtered() {
  if (opts.materials) return library('materials')
  let l = models()
  if (opts.kind) { l = l.filter((q) => q.kind === opts.kind); if (!l.length) stop('kind is animal, vehicle, boat, tree, plant, street, model or landmark') }
  if (opts.where) l = search(l.filter((q) => q.where).map((q) => ({ id: q.id, name: q.where.join(' '), q })), opts.where, 500).map((r) => r.q)
  if (opts.moves) l = l.filter(moves)
  return l
}

const DO = {
  help: () => console.log(HELP),
  async search() {
    const l = search(filtered(), words.join(' '), Number(opts.limit ?? 12)); if (!l.length) return say([], 'Nothing in the library. Try one simpler word, or --materials for surfaces. Still nothing: find one on the web as the skill 3d-assets describes, and use it as ./models/name.glb')
    say(l, l.map(line).join('\n'))
    if (opts.look) { const { look } = await import('./studio.mjs'), f = typeof opts.out === 'string' ? opts.out : 'look.jpg'; await look(l, f); console.log(`\npicture, in the same order, 4 in a row: ${resolve(f)}`) }
  },
  async physics() {
    const entry = known(need('Physics for which asset?')), scale = Number(opts.scale ?? 1)
    if (entry.kind === 'material') stop('Choose a model or prop, not a texture')
    if (!Number.isFinite(scale) || scale <= 0) stop('Scale must be positive')
    const [{ physicsProfile }, { collisionShapes }] = await Promise.all([import('./physics-profiles.mjs'), import('./physics-shapes.mjs')])
    const { materialParts } = await import('./physics-parts.mjs')
    const profile = physicsProfile(entry, scale), parts = collisionShapes(entry, scale)
    const surfaces = materialParts(entry,parts,profile,{}), total = surfaces.reduce((n,p)=>n+p.weight,0)
    const shapes = parts.map((p,i)=>({ ...p, ...surfaces[i], mass:profile.mass * surfaces[i].weight/total }))
    say({ id:entry.id, scale, ...profile, shapes }, [
      `${entry.id} × ${scale}: ${profile.mode}, ${profile.material}, ${profile.mass.toPrecision(5)} kg`,
      `friction ${profile.friction}, restitution ${profile.restitution}, damage: ${profile.response}${profile.response === 'none' ? '' : ` at ${profile.threshold.toPrecision(5)} J`}`,
      `${shapes.length} local colliders (metres):`, ...shapes.map(shape => JSON.stringify(shape)),
    ].join('\n'))
  },
  show() {
    const q = known(need('Show what?')), seats = q.seats?.length, put = q.kind === 'landmark' ? `${q.at ? `place: '${q.id}'   // the real place: it stands there by itself; S.orbit(S.sight('${q.id}'), 15, S.sight('${q.id}').room, 2)\n` : ''}const it = S.put('${q.id}', 60, 0, { turn: 180, scale: 1 })   // anywhere else, or as a small model with scale: 0.01` : q.kind === 'material' ? `S.paint(thing, { material: '${q.id}' })` : `const it = S.put('${q.id}', 10, 3)   // ${['vehicle', 'boat', 'animal'].includes(q.kind) ? 'faces the way the street runs; { turn: 180 } the other way' : 'faces the street; else { turn: degrees }'}`
    say({ ...q, use: put, ...(existsSync(join(LIB, 'thumbs', `${q.id.replace(':', '-')}.jpg`)) && { picture: join(LIB, 'thumbs', `${q.id.replace(':', '-')}.jpg`) }) }, [line(q), q.about, `words: ${q.tags.join(', ')}`, q.shapes && `comes in ${q.shapes} shapes: { shape: 0 to ${q.shapes - 1} }`, seats && `seats: ${seats}, S.sit(actor, it, 0${seats > 1 ? ` to ${seats - 1}` : ''})`, q.triangles && `${q.triangles.toLocaleString('en')} triangles`, q.closeup && `for close-ups there is a more detailed one: ${q.closeup}`, q.kind === 'vehicle' && 'paint: { colour: 0x2a5f7a }', '', put].filter((v) => v !== undefined && v !== false && v !== 0).join('\n'))
  },
  async look() { if (!words.length) stop('Name one or more ids'); const { look } = await import('./studio.mjs'), f = resolve(typeof opts.out === 'string' ? opts.out : 'look.jpg'); await look(words.map(known), f); say({ picture: f }, f) },
  async place() {
    if (!words.length) stop('Which place? kit place "street, city"')
    const show = (l) => l.map((q) => `${q.place.padEnd(22)} ${q.name} (${q.is}, ${q.country})`).join('\n')
    const ask = async (more) => { const r = await fetch(`https://photon.komoot.io/api/?limit=6&lang=en&q=${encodeURIComponent(words.join(' '))}${more}`, { headers: { 'user-agent': 'scene-kit/0.1' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) stop(`The map search answered ${r.status}`); return (await r.json()).features }
    // Streets first: that is where films happen. Then whatever else has the name.
    const [streets, all] = await Promise.all([ask(['residential', 'pedestrian', 'living_street', 'tertiary', 'secondary', 'primary', 'unclassified'].map((t) => `&osm_tag=highway:${t}`).join('')), ask('')]), seen = new Set()
    const l = [...streets, ...all].filter((f) => !seen.has(f.properties.osm_id) && seen.add(f.properties.osm_id)).slice(0, 8).map((f) => ({ place: f.geometry.coordinates.toReversed().map((v) => v.toFixed(5)).join(','), name: [f.properties.name, f.properties.city, f.properties.country].filter(Boolean).join(', '), is: `${f.properties.osm_value}`, country: f.properties.countrycode?.toLowerCase() }))
    say(l, l.length ? `${show(l)}\n\nLook before you use one: kit scout ${l[0].place}` : 'Not found. Try the name of a street and its city') },
  async scout() { const at = need('Which place? Find it with: kit place "street, city"').replace(/\s/g, ''); if (!/^-?[\d.]+,-?[\d.]+$/.test(at) && !landmarks()[at]) stop('Give latitude,longitude from: kit place, or a landmark from: kit search --kind landmark'); const { scout } = await import('./studio.mjs'), r = await scout(at, resolve(typeof opts.out === 'string' ? opts.out : 'scout.jpg'), Number(opts.month ?? 6)); say(r, [`country: ${r.country}${r.looks !== r.country ? `. The stage has no houses, shops or street furniture of its own for it and borrows those of "${r.looks}"; shop signs may be out of place` : ''}`, 'd = metres along the street from the start, s = metres to its right', ...r.street.map((q) => `d ${String(q.d).padEnd(3)} ${q.name || '(no name)'}, ${q.wide} m wide, pavements at s ${q.pavementLeft} and ${q.pavementRight}, houses ${q.houseLeft > -25 ? `at ${q.houseLeft}` : 'none left'} and ${q.houseRight < 25 ? q.houseRight : 'none right'}`), `people: ${r.people.join(', ')}`, r.picture].join('\n')) },
  async people() {
    const { isoAt } = await import('./library/who.mjs'); let where = words.join(' ') || stop('Which country? Two letters, or latitude,longitude'); const at = /^(-?[\d.]+),\s*(-?[\d.]+)$/.exec(where), month = Number(opts.month ?? 6) - 1
    if (!at && !/^[a-z]{2}$/i.test(where)) stop('Give two letters such as jp, or latitude,longitude from: kit place'); const l = castFor(at ? { code: isoAt(+at[1], +at[2]), lat: +at[1], lon: +at[2], month } : { code: where })
    const n = [...new Set(l.map((m) => `${m.head}/${m.wear}`))]; say(n, `${n.join('\n')}\n\nS.actor('anna', { like: '${n[0]}' })   ·   somebody of your own instead: kit character new anna`) },
  async sfx() {
    const { listSfx } = await import('./sound.mjs'), rows = listSfx(words.join(' '))
    say(rows, rows.map(q => `${q.id.padEnd(28)} ${q.category} · ${q.duration} s · ${q.loop ? 'loop' : 'one-shot'} · ${q.description}`).join('\n') || 'No matching sound effects. Try: kit sfx')
  },
  async voices() {
    const { SERVICES, installed } = await import('./voice.mjs')
    const online = Object.keys(SERVICES).filter(installed).map(service => {
      const { about, list } = SERVICES[service]
      return { service, about, list }
    })
    say({ default: 'off', online }, ['Speech off (default). Ask before using online speech.',
      ...online.map(q => `${q.service}: ${q.about}; voices: ${q.list}`),
      ...(!online.length ? ['No supported speech CLI installed.'] : [])].join('\n'))
  },

  async character() {
    const [what, name] = words, studio = () => import('./studio.mjs')
    if (what === 'facts') return say(FACTS, Object.entries(FACTS).map(([k, v]) => `${k.padEnd(12)} ${v}`).join('\n'))
    if (what === 'list' || !what) { const l = characters().map((c) => ({ ...c, about: character(c.name).about })); return say(l, l.map((c) => `${c.name.padEnd(14)} ${c.about ?? ''}`).join('\n') || 'Nobody yet') }
    if (what === 'faces') { const f = ['faces.jpg', 'clothes.jpg'].map((n) => join(LIB, n)); if (opts.force || !f.every(existsSync)) await (await studio()).wardrobe(...f); return say(f, f.join('\n')) }
    if (!name) stop(`kit character ${what} <name>`)
    if (what === 'new') {
      const c = { name, about: opts.about ?? '', face: opts.face ?? 'woman-blazer', clothes: opts.clothes ?? opts.face ?? 'woman-blazer' }; for (const k of Object.keys(FACTS)) if (opts[k] !== undefined && !(k in c)) c[k] = ['kin', 'build', 'height', 'patternSize'].includes(k) ? Number(opts[k]) : ['wears', 'drape', 'voice'].includes(k) ? JSON.parse(opts[k]) : opts[k]
      const bad = [...faults(c), ...Object.keys(opts).filter((k) => !FACTS[k] && !['json', 'force'].includes(k)).map((k) => `--${k} is not a fact; see: kit character facts`)]; if (bad.length) stop(bad.join('\n'))
      const f = resolve('characters', `${name}.json`); if (existsSync(f) && !opts.force) stop(`${f} exists already; change it there, or use --force`); const { name: _, ...facts } = c; mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, `${JSON.stringify(facts, null, 2)}\n`); return say({ file: f }, `${f}${c.about ? '' : '\nabout is empty: write who they are, it decides clothes and lines'}\nNow look: kit character sheet ${name}`)
    }
    if (what === 'sheet') { const c = character(name), bad = faults(c); if (bad.length) stop(bad.join('\n')); const f = resolve(typeof opts.out === 'string' ? opts.out : join('characters', `${name}.jpg`)); await (await studio()).sheet(c, f); return say({ picture: f }, f) }
    stop('kit character list | faces | facts | new <name> | sheet <name>')
  },

  async views() { const id = need('Views of what?'), file = /^\.|\.gl(b|tf)$/.test(id); if (!file) known(id); const { views } = await import('./studio.mjs'), r = await views(id, resolve(typeof opts.out === 'string' ? opts.out : join('views', basename(id).replace(/\W+/g, '-'))), { ...(opts.tall && { tall: Number(opts.tall) }), ...(opts.pick && { pick: Number(opts.pick) }) }, process.cwd()); say(r, [`size: ${r.size.map((v) => v.toFixed(2)).join(' x ')} m (width, height, length)`, `parts to paint: ${r.parts.join(', ')}`, `parts with a UV layout: ${r.uv}`, r.clips && `movements: ${r.clips.join(', ')}`, ...r.files].filter(Boolean).join('\n')) },
  async texture() {
    const name = need('Name the material'), dir = resolve('textures', name), { material, imagine } = await import('./studio.mjs'); if (!/^[\w-]+$/.test(name)) stop('The name may have letters, digits and dashes')
    let from = opts.from; if (opts.prompt) { mkdirSync(dir, { recursive: true }); from = join(dir, 'source.png'); if (existsSync(from) && !opts.force) console.error('Using the picture made before; --force makes a new one'); else imagine(opts.flat ? opts.prompt : `${opts.prompt}. Seamless tileable surface texture, photographed straight from above, flat and even light, no shadows, no vignette, no objects, no text, fills the whole square.`, from) }
    if (!from || !existsSync(from)) stop('Give --from picture.jpg or --prompt "worn green paint on steel"'); const r = await material(from, dir, { bump: Number(opts.bump ?? 1), rough: Number(opts.rough ?? 0.75), tile: !opts.flat }); say(r, `${dir}\n${opts.flat ? '' : `edges fit: ${r.seam < 3 ? 'yes' : 'not well'} (${r.seam}, 1 is perfect)${r.blended ? '; its edges were blended, look at color.jpg for ghosts of things cut in half' : ''}\n`}S.paint(thing, { material: './textures/${name}', size: 1 })   with the path as seen from the film`) },

  async story() {
    const [what, ...more] = words, name = more.join(' '), St = await import('./story.mjs')
    if (what === 'stages') return say(St.STAGES, Object.entries(St.STAGES).map(([k, v]) => `${k.padEnd(8)} ${v}`).join('\n'))
    if (what === 'new') { if (!/^[a-z0-9-]+$/.test(name)) stop('kit story new <name>, small letters, digits and dashes'); const f = St.create(name, 'stories'); return say({ folder: f }, `${f}\nFill in story.json, make the people (kit character new, inside that folder), then: kit story episode "Title"`) }
    const home = St.root(process.cwd())
    if (what === 'brief') return say({ text: St.brief(home) }, St.brief(home))
    if (what === 'episode') { if (!name) stop('kit story episode "Title"'); const f = St.episode(home, name); return say({ folder: f }, `${join(f, 'scenes.json')}\nWrite the scenes, then: kit story check, kit story film ${basename(f)}`) }
    if (what === 'check') { const r = St.continuity(home); say(r, [...r.wrong.map((t) => `WRONG  ${t}`), ...r.look.map((t) => `look   ${t}`), r.wrong.length ? `${r.wrong.length} to put right` : `Fits together: ${r.people} people, ${r.episodes} episodes`].join('\n')); if (r.wrong.length) process.exitCode = 1; return }
    if (what === 'film') { const e = St.episodes(home).find((q) => q.id === name || q.id.startsWith(name)) ?? stop(`There is no episode "${name}"; there are ${St.episodes(home).map((q) => q.id).join(', ') || 'none'}`), r = St.continuity(home), bad = r.wrong.filter((t) => !/^\d\d-/.test(t) || t.startsWith(e.id)); if (bad.length) stop(bad.join('\n')); const f = St.film(e.folder); return say({ film: f }, `${f}\nNext: kit check, then kit sheet`) }
    if (what === 'lock') { const s = St.lock(home, opts.again); return say(s.locked, `Fixed: ${Object.keys(s.locked).join(', ') || 'nobody yet'}\n${s.soFar.length} episodes in the story`) }
    stop('kit story new <name> | brief | episode <title> | stages | check | film <episode> | lock')
  },
  new() {
    const name = need('Name the film'), t = opts.template ?? 'story', from = join(HERE, 'templates', `${t}.mjs`), all = readdirSync(join(HERE, 'templates')).map((f) => f.slice(0, -4)); if (!existsSync(from)) stop(`Templates: ${all.join(', ')}`); if (!/^[a-z0-9-]+$/.test(name)) stop('The name may have small letters, digits and dashes')
    const f = resolve('films', name, 'film.mjs'); if (existsSync(f)) stop(`${f} exists already`); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, readFileSync(from, 'utf8').replaceAll('FILM_NAME', name)); say({ file: f }, `${f}\nNext: kit check ${join('films', name, 'film.mjs')}, then kit sheet`)
  },
  async check() { const { check } = await import('./check.mjs'), r = await check(film()); say(r, [...r.errors.map((e) => `WRONG  ${e}`), ...r.warnings.map((e) => `look   ${e}`), r.errors.length ? `${r.errors.length} to put right` : `Fine to render, about ${r.seconds} s of film`].join('\n')); if (r.errors.length) process.exitCode = 1 },
  async motion() {
    const child = spawn(process.execPath, [join(HERE, 'motion-review.mjs'), ...rest], { stdio: 'inherit' })
    process.exitCode = await new Promise((ok, no) => { child.once('error', no); child.once('close', code => ok(code ?? 1)) })
  },
  frames() {
    if (typeof opts.at !== 'string') stop('Choose frames with --at 0,7-12,42')
    if (opts['online-voices']) stop('Frame inspection uses local audio only')
    return run('--frames', '--at', opts.at)
  },
  sheet: () => run('--sheet'), draft: () => run('--draft'), render: () => run(),
  async doctor() {
    const { mediaTool } = await import('./programs.mjs')
    // executablePath() on chromium points at the full browser, not the headless shell.
    const { registry } = await import('playwright-core/lib/coreBundle')
    const shell = registry.registry.findExecutable('chromium-headless-shell').executablePath()
    const { spawnSync } = await import('node:child_process'), ok = (c, a) => spawnSync(c, a).status === 0, l = [['Node 22 or newer', Number(process.versions.node.split('.')[0]) >= 22, 'install Node'], ['playwright and three', existsSync(join(KIT, 'node_modules/three')) && existsSync(join(KIT, 'node_modules/playwright')), `npm install in ${KIT}`], ['the stage', existsSync(join(STAGE, 'index.html')), 'the folder stage/ is missing; set STAGE'], ['headless Chromium', !!shell && existsSync(shell), 'run npx playwright install chromium --only-shell in scene-kit'], ['ffmpeg and ffprobe', ok(mediaTool('ffmpeg'), ['-version']) && ok(mediaTool('ffprobe'), ['-version']), 'install ffmpeg and ffprobe or run npm ci at the repository root'], ['library', library().length > 200, 'node tools/build-library.mjs'], ['pictures from words (optional)', !!process.env.SCENE_KIT_IMAGE || existsSync(join(KIT, 'kit.json')), 'set SCENE_KIT_IMAGE']]
    l.push(['physics solver', existsSync(join(KIT,'node_modules/@dimforge/rapier3d-compat/dist/rapier.mjs')), `npm ci --ignore-scripts in ${KIT}`])
    say(l.map(([what, fine, fix]) => ({ what, fine, ...(!fine && { fix }) })), l.map(([w, f, fix]) => `${f ? 'ok     ' : 'MISSING'} ${w}${f ? '' : `: ${fix}`}`).join('\n')) },
}
async function run(...more) {
  const f = film(), { check } = await import('./check.mjs'), r = await check(f); for (const e of r.errors) console.error(`WRONG  ${e}`); if (r.errors.length && !opts.force) { console.error('Nothing was rendered. Put these right first.'); process.exitCode = 1; return } for (const e of r.warnings) console.error(`look   ${e}`)
  const p = spawn(process.execPath, [join(HERE, 'render.mjs'), f, ...more, ...['only', 'jobs'].flatMap((k) => (opts[k] !== undefined ? [`--${k}`, String(opts[k])] : [])), ...['vertical', 'square', 'keep', 'online-voices'].flatMap((k) => (opts[k] ? [`--${k}`] : []))], { stdio: 'inherit' }); process.exitCode = await new Promise((ok) => p.on('close', ok))
}
try {
  if (!DO[cmd]) stop(`There is no command "${cmd}".\n\n${HELP}`); await DO[cmd]() } catch (e) { console.error(opts.json ? JSON.stringify({ error: e.message }) : e.message); process.exitCode = 1 }
