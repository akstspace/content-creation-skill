// Watches streets all over the world for a while and counts what cannot happen in a real one, with pictures to look at.
//   node tools/audit.mjs [--only id,id] [--out cache/audit/now] [--seconds 40] [--no-pictures]      STAGE=<folder> audits another build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { mayStart } from '../kit/resources.mjs'
import { KIT, launch, open, serve } from '../kit/stage.mjs'
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1] }, only = arg('only')?.split(','), out = resolve(arg('out', join(KIT, 'cache/audit/now'))), seconds = Number(arg('seconds', 40)), pictures = !process.argv.includes('--no-pictures')
const all = readFileSync(join(KIT, 'tools/audit-places.txt'), 'utf8').trim().split('\n').map((l) => l.split('|')).map(([id, place, name]) => ({ id, place, name })), todo = all.filter((p) => !only || only.some((o) => p.id === o || p.id.startsWith(`${o}-`)))
mkdirSync(out, { recursive: true }); const { jobs } = mayStart(out), s = await serve(), results = [], t0 = Date.now()
await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, async () => { for (let q; (q = todo.shift()); ) { const b = await launch(), errors = []
  try {
    const map = join(KIT, 'cache/maps', q.place); mkdirSync(map, { recursive: true })
    const p = await open(b, s.url, { place: q.place, size: [800, 450], map, name: q.id }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/503|Failed to load/.test(m.text()) && errors.push(m.text().slice(0, 200)))
    const r = await p.evaluate(async ([place, seconds]) => {
      const { Set } = await import('/kit/director.mjs'), S = (window.S = new Set({ place, captions: false, crowd: 1, traffic: 1, animals: 1, keep: true }, 15)), dt = 1 / 15, w = gt.world, T = gt.traffic, C = gt.crowd.walkers, F = gt.fauna
      S.clear = () => {}; S.shoot({ d: 0, s: 0, y: 1.6 }, { d: 20, s: 0, y: 1.5 }, 50); for (let i = 0; i < 120; i++) S.step(false)
      const n = {}, seen = {}, ex = {}, hit = (k, who, at) => { n[k] = (n[k] ?? 0) + 1; (seen[k] ??= new globalThis.Set()).add(who); if ((ex[k] ??= []).length < 3) ex[k].push(at) }, was = new Map(), near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.z - b.z) < r
      const corners = (c) => { const sn = Math.sin(c.heading), cs = Math.cos(c.heading), L = c.long / 2 - 0.1, W = c.wide / 2 - 0.08; return [[L, W], [L, -W], [-L, W], [-L, -W], [0, W], [0, -W]].map(([a, b]) => ({ x: c.x + sn * a + cs * b, z: c.z - cs * a + sn * b })) }
      const within = (q, c, r = 0) => { const dx = q.x - c.x, dz = q.z - c.z, sn = Math.sin(c.heading), cs = Math.cos(c.heading); return Math.abs(dx * sn - dz * cs) < c.long / 2 + r && Math.abs(dx * cs + dz * sn) < c.wide / 2 + r }
      const inBulk = (q, r) => { for (const o of w.copies.bulky(q.x, q.z, 4)) { const dx = q.x - o.x, dz = q.z - o.z; if (Math.abs(dx * o.cos - dz * o.sin) < o.half[0] - r && Math.abs(dx * o.sin + dz * o.cos) < o.half[1] - r) return true } return false }
      const at = (q) => { const dx = q.x - S.o.x, dz = q.z - S.o.z, h = S.o.h; return [+(dx * Math.sin(h) - dz * Math.cos(h)).toFixed(1), +(dx * Math.cos(h) + dz * Math.sin(h)).toFixed(1)] }
      let people = 0, cars = 0, beasts = 0, ms = 0, worst = 0
      for (let i = 0; i < seconds * 15; i++) {
        const t = performance.now(); S.step(false); const took = performance.now() - t; ms += took; worst = Math.max(worst, took)
        const P = C.people.filter((q) => q.on && q.fade > 0.5), R = C.riders.filter((q) => q.on && q.fade > 0.5), V = T.cars.filter((c) => (c.on ?? true) && (c.fade ?? 1) > 0.5).map((c) => ({ ref: c, x: c.x, z: c.z, heading: c.heading, long: c.long ?? c.length ?? 4.4, wide: c.wide ?? c.width ?? 1.8, speed: c.speed ?? c.v ?? 0 })), A = F.all.filter((b) => b.on && !b.sky && b.y < 0.4 && b.act.fade > 0.5)
        people += P.length; cars += V.length; beasts += A.length
        P.forEach((a, k) => {
          const id = `${a.id}/${a.life}`; if (w.solid(a.x, a.z)) hit('person in wall', id, at(a)); if (a.doing !== 3 && inBulk(a, 0.05)) hit('person in object', id, at(a))
          for (let j = k + 1; j < P.length; j++) if (near(a, P[j], 0.3) && Math.hypot(a.x - P[j].x, a.z - P[j].z) < 0.3) hit('people overlap', id, at(a))
          for (const c of V) if (within(a, c, 0.1)) hit('person in car', id, at(a))
          const o = was.get(id); if (o) { const d = Math.hypot(a.x - o.x, a.z - o.z); if (d > 0.35) hit('person jumps', id, at(a)); const turn = Math.abs(Math.atan2(Math.sin(a.heading - o.h), Math.cos(a.heading - o.h))); if (turn > 0.9) hit('person snaps round', id, at(a)); if (a.speed > 0.5 && d < 0.004) hit('person walks on the spot', id, at(a)) } else if (i > 0 && Math.hypot(a.x - S.o.x, a.z - S.o.z) < 14) hit('person pops up close', id, at(a))
          was.set(id, { x: a.x, z: a.z, h: a.heading, i })
        })
        for (const a of R) { if (w.solid(a.x, a.z)) hit('rider in wall', a.id, at(a)); if (inBulk(a, 0.1)) hit('rider in object', a.id, at(a)); for (const c of V) if (within(a, c, 0.15)) hit('rider in car', a.id, at(a)); for (const q of P) if (near(a, q, 0.45)) hit('rider hits person', a.id, at(a)) }
        V.forEach((c, k) => {
          const id = T.cars.indexOf(c.ref), key = `c${id}`, cs = corners(c); if (cs.some((q) => w.solid(q.x, q.z))) hit('car in wall', id, at(c)); if (cs.some((q) => inBulk(q, 0.15))) hit('car in object', id, at(c))
          for (let j = k + 1; j < V.length; j++) if (cs.some((q) => within(q, V[j])) || corners(V[j]).some((q) => within(q, c))) hit('cars overlap', id, at(c))
          for (const a of A) if (within(a, c)) hit('animal in car', id, at(c))
          const o = was.get(key), d = o ? Math.hypot(c.x - o.x, c.z - o.z) : 0
          if (o && o.born === c.ref.seed && d < 5) { const v = d / dt; if (Math.abs(v - o.v) / dt > 12 && o.v !== undefined) hit('car jerks', id, at(c)); const turn = Math.abs(Math.atan2(Math.sin(c.heading - o.h), Math.cos(c.heading - o.h))); if (turn > 0.2) hit('car snaps round', id, at(c)); if (d > 0.05) { const move = Math.atan2(c.x - o.x, -(c.z - o.z)), slip = Math.abs(Math.atan2(Math.sin(move - c.heading), Math.cos(move - c.heading))); if (slip > 0.45 && slip < 2.7) hit('car slides sideways', id, at(c)) } was.set(key, { x: c.x, z: c.z, h: c.heading, v, born: c.ref.seed }) } else was.set(key, { x: c.x, z: c.z, h: c.heading, born: c.ref.seed })
        })
        for (const a of A) { if (w.solid(a.x, a.z)) hit('animal in wall', a.id, at(a)) }
      }
      const k = seconds * 15, street = [0, 15, 30, 45].map((d) => S.street(d))
      return { found: Object.fromEntries(Object.keys(n).map((q) => [q, { cases: seen[q].size, frames: n[q], at: ex[q] }])), people: +(people / k).toFixed(1), cars: +(cars / k).toFixed(1), animals: +(beasts / k).toFixed(1), step: +(ms / k).toFixed(1), worst: +worst.toFixed(0), looks: `${w.country.code}${w.country.region ? `/${w.country.region}` : ''}`, street: street[0].name, houses: street.filter((q) => Math.min(q.left, q.right) < 14).length }
    }, [q.place, seconds])
    if (pictures) for (const [n, js] of ['S.shoot({ d: 2, s: S.pavement("right", 2), y: 1.65 }, { d: 24, s: S.pavement("right", 24) * 0.6, y: 1.9 }, 58)', 'S.shoot({ d: 6, s: S.pavement("left", 6) * 0.9, y: 1.7 }, { d: 12, s: 9, y: 3.2 }, 60)', 'S.shoot({ d: -14, s: -3, y: 15 }, { d: 30, s: 2, y: 1 }, 55)'].entries()) { await p.evaluate((js) => { (0, eval)(js); for (let i = 0; i < 20; i++) S.step(i === 19) }, js); await p.screenshot({ path: join(out, `${q.id}-${n}.jpg`), type: 'jpeg', quality: 86 }) }
    results.push({ ...q, ...r, errors: [...new Set(errors)].slice(0, 4) }); console.log(q.id.padEnd(14), r.looks.padEnd(16), Object.entries(r.found).map(([k, v]) => `${k} ${v.cases}`).join(', ') || 'clean', errors.length ? `ERRORS ${errors[0].slice(0, 80)}` : '')
  } catch (e) { results.push({ ...q, failed: e.message.slice(0, 200) }); console.log(q.id, 'FAILED', e.message.slice(0, 120)) } finally { await b.close() } } }))
s.close(); const f = join(out, 'report.json'), order = new Map(all.map((q, i) => [q.id, i])); results.sort((a, b) => order.get(a.id) - order.get(b.id)); writeFileSync(f, JSON.stringify(results, null, 1))
const sum = {}; for (const r of results) for (const [k, v] of Object.entries(r.found ?? {})) { const q = (sum[k] ??= { cases: 0, places: 0 }); q.cases += v.cases; q.places++ }
console.log(`\n${results.length} places in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${results.filter((r) => r.found && !Object.keys(r.found).length && !r.errors.length).length} clean\n${Object.entries(sum).sort((a, b) => b[1].cases - a[1].cases).map(([k, v]) => `${String(v.cases).padStart(4)} ${k} (${v.places} places)`).join('\n')}\n${f}`)
