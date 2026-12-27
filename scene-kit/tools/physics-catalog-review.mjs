// node tools/physics-catalog-review.mjs [--json]
// Real Stage / Thing physics with empty Three groups. No renderer, model loading,
// mesh dents, instanced board splitting, ground, water or other scenery.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import * as T from 'three'
import { Set as Stage, Thing } from '../kit/director.mjs'
import { physicsProfile } from '../kit/physics-profiles.mjs'
import { collisionShapes } from '../kit/physics-shapes.mjs'

const coverage = 'Headless Rapier, full-scale collision proxies on empty Three groups. Isolated low-energy strikes with a masked control; forced hull fractures with sibling collisions masked. No visual assets.'
const types = { box:'Cuboid', cylinder:'Cylinder', ball:'Ball', capsule:'Capsule', hull:'ConvexPolyhedron' }
const xyz = v => [v.x, v.y, v.z]

function thing(stage, id) {
  const group = new T.Group()
  stage.scene.add(group)
  return Object.assign(Object.create(Thing.prototype), {
    set:stage, id, group, size:stage.library.get(id)?.size, scale:1, show:true,
    x:0, z:0, ground:0, up:0, heading:0, v:0,
  })
}

// Support point in world -X. Transform the direction into each member's
// frame, choosing face centres on ties. The leftmost point of the union
// admits a head-on strike even on an arch, tilted strut or offset wheel.
function leftmost(part) {
  const q = new T.Quaternion().fromArray(part.rotation ?? [0,0,0,1])
  const p = new T.Vector3(-1,0,0).applyQuaternion(q.clone().invert())
  const end = d => Math.abs(d) < 1e-9 ? 0 : .5 * Math.sign(d)
  if (part.type === 'box') {
    p.set(...p.toArray().map((d,i) => end(d) * part.size[i]))
  } else {
    const cap = end(p.y) * (part.height ?? 0)
    if (part.type === 'cylinder') {
      p.y = 0
      if (p.lengthSq() < 1e-18) p.setScalar(0)
      else p.normalize()
    }
    p.multiplyScalar(part.radius)
    p.y += cap
  }
  return p.applyQuaternion(q).add(new T.Vector3(...part.center))
}

function finitePose({ rb, root, name }) {
  assert.ok(rb.isValid() && rb.isEnabled(), `${name}: inactive body`)
  const q = rb.rotation()
  const values = [...xyz(rb.translation()), ...xyz(q), q.w, ...xyz(rb.worldCom()),
    ...xyz(rb.linvel()), ...xyz(rb.angvel()), ...root.position, ...root.quaternion]
  assert.ok(values.every(Number.isFinite), `${name}: non-finite pose or velocity`)
  assert.ok(Math.abs(Math.hypot(...xyz(q), q.w) - 1) < .001, `${name}: invalid rotation`)
}

function checkBody(rt, h, group, mask) {
  const { rb, name, parts, colliders, spec } = h
  finitePose(h)
  assert.equal(rb.isDynamic() ? 'dynamic' : rb.isKinematic() ? 'kinematic' : 'fixed', h.mode, name)
  assert.equal(rb.numColliders(), parts.length, name)
  assert.equal(colliders.length, parts.length, name)
  let mass = 0
  for (const [i,c] of colliders.entries()) {
    const label = `${name} collider ${i}`
    assert.ok(c.isValid() && rt.owners.get(c.handle) === h && c.parent()?.handle === rb.handle, label)
    assert.equal(c.shapeType(), rt.R.ShapeType[types[parts[i].type]], label)
    assert.equal(c.collisionGroups(), (group << 16) | mask, `${label}: groups`)
    const v = c.volume(), m = c.mass()
    assert.ok(v > 0 && m > 0 && [v,m,c.friction(),c.restitution()].every(Number.isFinite), `${label}: physical properties`)
    const q = c.rotation()
    assert.ok([...xyz(c.translation()),...xyz(q),q.w].every(Number.isFinite), `${label}: transform`)
    const surface = h.surfaces[i]
    assert.ok(surface.role && surface.material && Math.abs(m / surface.mass - 1) < .001, `${label}: part mass or material`)
    assert.ok(Math.abs(c.restitution() - surface.restitution) < 1e-5, `${label}: restitution`)
    mass += m
  }
  assert.ok(Math.abs(mass / spec.mass - 1) < .001, `${name}: collider mass ${mass} vs ${spec.mass}`)
  if (rb.isDynamic()) assert.ok(Math.abs(rb.mass() / spec.mass - 1) < .001, `${name}: solver mass ${rb.mass()} vs ${spec.mass}`)
}

function impact(sim, body, parts, profile, living) {
  const { stage } = sim
  const radius = .05, speed = 1.5
  // Keep the incident energy below damage onset without overriding any
  // profile response. The two balls share a path and ignore one another;
  // only group 2 is accepted by the target's mask.
  const mass = Math.min(1, .1 * profile.threshold / speed**2)
  const probe = group => stage.body(thing(stage, `probe-${group}`), {
    shapes:[{ type:'ball', radius }], group, mask:1, mode:'dynamic', response:'none',
    mass, velocity:[speed,0,0], linearDamping:0,
  })
  const shot = probe(2), control = probe(4)
  assert.equal(body.living, living, 'living flag')
  if (living) {
    assert.throws(() => body.break(), /actor|animal/)
    assert.throws(() => body.release(), /actor|animal/)
    assert.equal(profile.mode, 'kinematic')
    assert.equal(profile.response, 'none')
  }
  sim.advance(0)
  // The runtime can pose living shapes at frame zero. Aim at the actual
  // compound after construction, before Rapier takes its first step.
  if (living) assert.ok(body.parts.length && body.parts.every(p => ['ball','capsule'].includes(p.type)), 'living contact shapes')
  else assert.deepEqual(body.parts, parts, 'catalog collision shapes')
  for (const [key,value] of Object.entries(profile)) assert.equal(body.spec[key], value, `${key}: ${body.spec[key]} vs ${value}`)
  checkBody(sim.runtime, body, 1, 2)
  checkBody(sim.runtime, shot, 2, 1)
  checkBody(sim.runtime, control, 4, 1)
  const aim = body.parts.map(leftmost).reduce((a,b) => a.x <= b.x ? a : b)
  assert.ok(aim.toArray().every(Number.isFinite), 'non-finite probe aim')
  const start = aim.clone()
  start.x -= radius + 2 * speed / sim.hz - .001 // reach the surface in two ticks
  for (const h of [shot,control]) h.rb.setTranslation(start, true)
  sim.runtime.world.propagateModifiedBodyPositionsToColliders()
  const t = 8 / sim.hz
  sim.advance(t)
  for (const h of [body,shot,control]) finitePose(h)
  for (const e of sim.events) {
    assert.ok((e.a === body && e.b === shot) || (e.b === body && e.a === shot), 'masked contact')
    assert.ok(!e.sensor && [e.time,e.speed,e.slip,e.energy,e.dissipated,e.impulse,...e.normal,...e.point].every(Number.isFinite), 'invalid impact')
    assert.ok(e.speed > 0 && e.energy >= 0 && e.impulse >= 0 && e.dissipated >= 0 && e.dissipated <= e.energy, 'invalid impact energy')
  }
  const hit = sim.events.find(e => e.impulse > 0 && e.energy > 0)
  assert.ok(hit && shot.rb.linvel().x < speed, `no solved strike at ${aim.toArray()}`)
  assert.ok(new T.Vector3(...hit.point).distanceTo(aim) < radius, `contact ${hit.point} missed aim ${aim.toArray()}`)
  assert.ok(hit.normal[0] * (hit.a === shot ? 1 : -1) > .5, `unexpected normal ${hit.normal}`)
  const expected = start.clone().add(new T.Vector3(speed*t,0,0))
  assert.ok(new T.Vector3(speed,0,0).distanceTo(control.rb.linvel()) < 1e-5 &&
    expected.distanceTo(control.rb.translation()) < .01, 'masked probe deflected')
  assert.equal(body.mode, profile.mode)
  assert.ok(!body.broken && !body.detached && !body.dents && body.damage === 0 && body.root.visible && !sim.runtime.debris.size && !sim.failures.length, 'unexpected damage')
  if (living) assert.ok(body.rb.isKinematic() && !sim.cues.length && !sim.controls(body.target), 'lost animation control or sounded a living contact')
  const side = hit.a === body ? 'A' : 'B'
  const index = hit[`part${side}`], surface = body.surfaces[index]
  assert.ok(surface && hit[`role${side}`] === surface.role && hit[`material${side}`] === surface.material, 'incorrect contact member')
  return { colliders:body.colliders.length, mode:body.mode, response:profile.response, material:profile.material,
    part:index, role:surface.role, contactMaterial:surface.material,
    mass:profile.mass, probeMass:mass, speed:hit.speed, impulse:hit.impulse, energy:hit.energy, point:hit.point, aim:aim.toArray() }
}

function fracture(sim, body, parts, profile) {
  // One hull per member plus one genuine subdivision. Overlapping members
  // inherit group 1 / mask 2, isolating the split and lifetime from pileups.
  body.break({ point:parts[0].center, impulse:[0,.25*profile.mass,0] })
  sim.advance(0)
  const rt = sim.runtime, shards = [...rt.debris]
  assert.ok(body.broken && !body.rb.isValid() && !body.root.visible && !body.target.show, 'parent survived break')
  assert.ok(sim.failures.some(e => e.body === body && e.type === 'fracture'), 'missing fracture event')
  assert.equal(shards.length, parts.length + 1, 'shard budget')
  assert.equal(body.fragmentCount, shards.length)
  let mass = 0
  const momentum = new T.Vector3()
  for (const h of shards) {
    assert.ok(h.fragmentOf === body && h.root.parent === sim.stage.scene && h.rb.isDynamic(), 'invalid shard owner or mode')
    assert.ok(h.parts.length === 1 && h.parts[0].type === 'hull' && h.parts[0].vertices.every(Number.isFinite), 'invalid shard hull')
    checkBody(rt, h, 1, 2)
    mass += h.rb.mass()
    momentum.addScaledVector(h.rb.linvel(), h.rb.mass())
  }
  const relativeMassError = Math.abs(mass / profile.mass - 1)
  assert.ok(relativeMassError < .001, `shard mass ${mass} vs ${profile.mass}`)
  assert.ok(momentum.divideScalar(mass).distanceTo(new T.Vector3(0,.25,0)) < .001, 'break impulse lost')
  const initial = shards.map(h => h.root.position.clone())
  sim.advance(sim.debrisLife - 1 / sim.hz)
  for (const h of shards) finitePose(h)
  assert.ok(shards.some((h,i) => h.root.position.distanceTo(initial[i]) > .001), 'shards did not advance')
  sim.advance(sim.debrisLife + 1 / sim.hz)
  assert.ok(!rt.debris.size && !rt.moving.size && !rt.owners.size && !rt.anchors.size && !rt.pendingQuery.size && !rt.contacts.size, 'runtime debris leak')
  assert.ok(!rt.world.bodies.len() && !rt.world.colliders.len(), 'solver debris leak')
  assert.ok(shards.every(h => !h.root.parent && !h.rb.isValid()), 'shard survived expiry')
  return { shards:shards.length, mass, relativeMassError }
}

async function exercise(entry, phase, living) {
  const stage = Object.assign(Object.create(Stage.prototype), {
    T, film:{ studio:true }, scene:new T.Scene(), library:new Map([[entry.id,entry]]), o:{ x:0,z:0,h:0 }, things:[], waiting:[],
  })
  const parts = collisionShapes(entry), profile = physicsProfile(entry)
  assert.ok(parts.length > 0 && parts.length <= 18, `unexpected member count ${parts.length}`)
  assert.ok([profile.mass,profile.threshold].every(v => v > 0 && Number.isFinite(v)), 'invalid profile mass or threshold')
  const pieces = parts.length + 1
  const sim = stage.physics({ hz:60, gravity:0, floor:false, wetness:0, sound:1, maxDebris:pieces, debrisLife:.1 })
  try {
    const target = thing(stage, entry.id)
    stage.things.push(target)
    const body = stage.body(target, { group:1, mask:2, ...(phase === fracture && { pieces }) })
    await stage.ready()
    return phase(sim, body, parts, profile, living)
  } finally { sim.dispose() }
}

function stats(rows) {
  return {
    ids:rows.length, compounds:rows.filter(r => r.impact?.colliders > 1).length,
    colliders:rows.reduce((n,r) => n + (r.impact?.colliders ?? 0), 0),
    impacts:rows.filter(r => r.impact).length, living:rows.filter(r => r.living).length,
    fractures:rows.filter(r => r.fracture).length, shards:rows.reduce((n,r) => n + (r.fracture?.shards ?? 0), 0),
    maxRelativeMassError:Math.max(0, ...rows.map(r => r.fracture?.relativeMassError ?? 0)),
    failed:rows.filter(r => r.invalidId || !r.impact || (!r.living && !r.fracture)).length,
  }
}

// A subset can be passed by headless tests. The CLI always checks the full index.
export async function reviewCatalog(entries) {
  const assets = [], failures = []
  if (!entries) {
    entries = JSON.parse(readFileSync(new URL('../kit/library/index.json', import.meta.url), 'utf8'))
    if (entries.length !== 386) failures.push({ phase:'catalog', error:`expected 386 entries, found ${entries.length}` })
  }
  const ids = new Set()
  for (const entry of entries) {
    const { id, kind } = entry, living = kind === 'animal' || kind === 'person'
    const row = { id, kind, living }
    if (!id || ids.has(id)) {
      row.invalidId = true
      failures.push({ id, kind, phase:'catalog', error:'missing or duplicate ID' })
    }
    ids.add(id)
    assets.push(row)
    // Always try both independent worlds, even when the first one failed.
    for (const [phase,run] of Object.entries(living ? { impact } : { impact, fracture })) {
      try { row[phase] = await exercise(entry, run, living) }
      catch (e) { failures.push({ id, kind, phase, error:e.message }) }
    }
  }
  const kinds = [...new Set(assets.map(r => r.kind))]
  return { coverage, total:stats(assets), byKind:Object.fromEntries(kinds.map(k => [k, stats(assets.filter(r => r.kind === k))])), failures, assets }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options:{ json:{ type:'boolean' } } })
  const report = await reviewCatalog()
  if (values.json) console.log(JSON.stringify(report, null, 2))
  else {
    console.log(coverage)
    for (const [kind,s] of Object.entries({ ...report.byKind, total:report.total })) {
      const breaks = s.ids === s.living ? 'living only, breaks excluded' : `${s.fractures}/${s.ids-s.living} breaks (${s.shards} shards)`
      console.log(`${kind}: ${s.impacts}/${s.ids} impacts + masks (${s.compounds} compounds, ${s.colliders} colliders, ${s.living} living), ${breaks}, ${s.failed} failed IDs`)
    }
    if (report.total.fractures) console.log(`Largest relative shard mass error: ${report.total.maxRelativeMassError.toExponential(3)}`)
    for (const f of report.failures) console.log(`FAIL ${f.id ?? 'catalog'} [${f.phase}]: ${f.error}`)
  }
  if (report.failures.length) process.exitCode = 1
}
