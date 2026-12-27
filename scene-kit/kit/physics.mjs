// Authoring API. Loading the director alone never loads the physics solver.
import { validateJoint } from './physics-joints.mjs'
import { physicsProfile } from './physics-profiles.mjs'
import { impactSfx } from './physics-sfx.mjs'
const modes = ['dynamic', 'kinematic', 'fixed']
const responses = ['none', 'dent', 'fracture', 'topple']
const materials = ['metal', 'wood', 'stone', 'ceramic', 'plastic', 'glass', 'rubber', 'cloth', 'organic']
const vec = (v, name, n = 3) => {
  if (!Array.isArray(v) || v.length !== n || !Array.from(v).every(x => Number.isFinite(x) && Math.abs(x) <= 1e12)) throw new TypeError(`${name} requires ${n} finite numbers within ±1e12`)
  return [...v]
}
const range = (n, name, min, max, integer = false) => {
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) throw new RangeError(`${name} must be ${integer ? 'an integer ' : ''}in [${min}, ${max}]`)
  return n
}
const object = (o, keys, label) => {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new TypeError(`${label} options must be an object`)
  for (const k of Object.keys(o)) if (!keys.includes(k)) throw new Error(`Unknown ${label} option: ${k}`)
}
const positive = (v, name) => range(v, name, 1e-5, 1e6)
const size = (v) => vec(v, 'size').map(x => positive(x, 'size'))
const time = t => range(t, 'at', 0, 86400)
function shape(part) {
  object(part, ['type','center','rotation','size','height','radius','colour','material','weight','role'], 'shape')
  const p = { type: part.type, center: vec(part.center ?? [0,0,0], 'center') }
  if (part.rotation !== undefined) {
    const q = vec(part.rotation, 'rotation', 4), length = Math.hypot(...q)
    if (length < 1e-8) throw new RangeError('Rotation must be a nonzero quaternion')
    p.rotation = q.map(n => n/length)
  }
  if (p.type === 'box') p.size = size(part.size)
  else if (['capsule','ball','cylinder'].includes(p.type)) {
    p.radius = positive(part.radius, 'radius')
    if (p.type !== 'ball') p.height = positive(part.height, 'height')
  } else throw new Error(`Unknown shape: ${p.type}`)
  if (part.colour !== undefined) p.colour = range(part.colour,'colour',0,0xffffff,true)
  if (part.weight !== undefined) p.weight = positive(part.weight,'weight')
  if (part.role !== undefined) {
    if (typeof part.role !== 'string' || !part.role.trim()) throw new TypeError('Shape role needs a name')
    p.role = part.role
  }
  if (part.material !== undefined) {
    if (!materials.includes(part.material)) throw new TypeError(`Unknown shape material: ${part.material}`)
    p.material = part.material
  }
  return p
}

const bounds = {
  mass: [1e-6,1e15], friction: [0,5], restitution: [0,1], threshold: [0,1e18],
  linearDamping: [0,100], angularDamping: [0,100], gravityScale: [0,10],
  group: [1,65535,true], mask: [0,65535,true], pieces: [2,128,true], colour: [0,0xffffff,true],
  draft: [1e-5,1e4], drag: [0,100], waterline: [-1e5,1e5],
  brake: [0,1], steer: [-.8,.8],
}
function bodyOptions(options) {
  const booleans = ['sensor','ccd','lockRotation','releaseOnImpact','waves']
  const choices = { mode: modes, response: responses, material: materials }
  object(options, [...Object.keys(bounds), ...Object.keys(choices), ...booleans, 'velocity','spin','shapes','name','current'], 'body')
  const o = { ...options }
  for (const [k, limits] of Object.entries(bounds)) if (k in o) range(o[k], k, ...limits)
  for (const [k, list] of Object.entries(choices)) if (k in o && !list.includes(o[k])) throw new Error(`${k} must be one of ${list.join(', ')}`)
  for (const k of booleans) if (k in o && typeof o[k] !== 'boolean') throw new TypeError(`${k} must be a boolean`)
  for (const k of ['velocity','spin','current']) if (k in o) o[k] = vec(o[k], k)
  if ((o.waves || o.current) && o.waterline === undefined) throw new Error('Current and waves require waterline')
  if ('name' in o && (typeof o.name !== 'string' || !o.name.trim())) throw new TypeError('Body name must be a nonempty string')
  if ('shapes' in o) {
    if (!Array.isArray(o.shapes) || !o.shapes.length || o.shapes.length > 256) throw new RangeError('Specify 1 to 256 collision shapes')
    o.shapes = Array.from(o.shapes, shape)
  }
  return o
}

class Body {
  constructor(sim, target, options, entry) {
    this.sim = sim; this.target = target; this.options = options; this.entry = entry
    this.index = sim.bodies.length
    this.name = options.name ?? `${entry.id}:${this.index}`
    this.living = entry.kind === 'animal' || entry.kind === 'person'
    if (options.pieces > 32 && (options.material ?? physicsProfile(entry).material) !== 'glass') {
      throw new RangeError('pieces must be at most 32 for solid objects, or 128 for glass')
    }
    if (this.living && ((options.mode && options.mode !== 'kinematic') || (options.response && options.response !== 'none') || options.releaseOnImpact)) {
      throw new Error('Actors and animals require kinematic, non-destructive bodies')
    }
    this.damage = 0; this.broken = false; this.detached = false
  }
  // Use world XYZ for velocities, impulses and application points. A missing
  // application point targets the centre of mass, avoiding unintended spin.
  impulse(value, { at = 0, point } = {}) {
    return this.sim.schedule(this, { type: 'impulse', at, value: vec(value,'impulse'), point: point === undefined ? undefined : vec(point,'point') })
  }
  torqueImpulse(value, { at = 0 } = {}) {
    return this.sim.schedule(this,{type:'torque',at,value:vec(value,'torqueImpulse')})
  }
  force(value, { at = 0, seconds, point } = {}) {
    return this.sim.schedule(this,{type:'force',at,value:vec(value,'force'),seconds:positive(seconds,'seconds'),
      point:point === undefined ? undefined : vec(point,'point')})
  }
  wheelsAt({at = 0, brake, steer} = {}) {
    if (this.entry.kind !== 'vehicle' || (brake === undefined && steer === undefined)) throw new Error('wheelsAt needs a vehicle and brake or steer')
    const value = {}
    if (brake !== undefined) value.brake = range(brake,'brake',...bounds.brake)
    if (steer !== undefined) value.steer = range(steer,'steer',...bounds.steer)
    return this.sim.schedule(this,{type:'wheels',at,value})
  }
  release(at = 0) { return this.sim.schedule(this, { type: 'release', at }) }
  break({ at = 0, point, impulse = [0,0,0] } = {}) {
    return this.sim.schedule(this, { type: 'break', at, point: point === undefined ? undefined : vec(point,'point'), value: vec(impulse,'impulse') })
  }
}

export class Simulation {
  constructor(stage, options = {}) {
    object(options, ['hz','gravity','floor','seed','maxDebris','map','iterations','ccdSteps','debrisLife','wetness','sound','sfx'], 'physics')
    const { hz = 120, gravity = 9.81, floor, seed = 1, maxDebris = 96, map = false, iterations = 8, ccdSteps = 4, debrisLife = 12, wetness } = options
    this.stage = stage
    this.hz = range(hz,'hz',60,480,true); this.gravity = range(gravity,'gravity',0,1000)
    this.seed = range(seed,'seed',0,0xffffffff,true); this.maxDebris = range(maxDebris,'maxDebris',0,1024,true)
    this.iterations = range(iterations,'iterations',1,32,true); this.ccdSteps = range(ccdSteps,'ccdSteps',1,16,true)
    this.debrisLife = range(debrisLife,'debrisLife',.1,3600)
    this.wetness = wetness === undefined ? undefined : range(wetness,'wetness',0,1)
    this.sound = range(options.sound ?? 0,'sound',0,1)
    this.sfx = range(options.sfx ?? 0,'sfx',0,1)
    if (this.sound && this.sfx) throw new Error('Choose a single impact sound source: sound or sfx')
    this.cues = []
    this.floor = floor === false || floor === undefined ? floor : range(floor,'floor',-1e6,1e6)
    if (map !== false) {
      if (stage.film?.studio) throw new Error('Map collisions require a mapped film')
      object(map, ['d','s','radius','limit'], 'map')
      const { d = 0, s = 0, radius = 30, limit = 256 } = map
      this.map = { ...stage.at(range(d,'d',-1e5,1e5), range(s,'s',-1e5,1e5)), radius: range(radius,'radius',1,96), limit: range(limit,'limit',1,1024,true) }
    }
    this.bodies = []; this.targets = new Map(); this.commands = []; this.joints = []
    this.events = []; this.listeners = new Set(); this.started = false
    this.failures = []; this.failureListeners = new Set()
  }
  ready() {
    if (this.disposed) throw new Error('Physics world has been disposed')
    return this.loading ??= import('./physics-runtime.mjs').then(async ({ createRuntime }) => {
      if (this.disposed) return
      const runtime = await createRuntime(this)
      if (this.disposed) runtime.dispose()
      else this.runtime = runtime
    })
  }
  setupOnly() {
    if (this.disposed || this.started || this.stage.live || this.stage.setupComplete) throw new Error('Register physics and timed actions in setup()')
  }
  body(target, options = {}) {
    this.setupOnly()
    if (!target || (!target.isMesh && !target.actor && !target.group)) throw new TypeError('A body needs a placed asset, actor or mesh')
    if (this.targets.has(target)) throw new Error('Body already registered')
    if (target.set && !target.isMesh && target.set !== this.stage) throw new Error('Body belongs to another set')
    const o = bodyOptions(options)
    const entry = target.isMesh ? { id: 'structure', kind: 'structure' }
      : target.actor ? { id: target.name, kind: 'person', size: [.46,target.bodyHeight ?? 1.73,.34] }
        : this.stage.library?.get(target.id) ?? { id: target.id, kind: 'custom' }
    const h = new Body(this, target, o, entry)
    if ((o.brake !== undefined || o.steer !== undefined) && entry.kind !== 'vehicle') throw new Error('brake and steer need a vehicle')
    if (this.bodies.some(b => b.name === h.name)) throw new Error(`Duplicate physics body: ${h.name}`)
    this.bodies.push(h); this.targets.set(target, h)
    return h
  }
  schedule(body, command) {
    this.setupOnly()
    if (body.living) throw new Error('An actor or animal follows its animation')
    this.commands.push({ ...command, body, tick: Math.ceil(time(command.at) * this.hz - 1e-9) })
    return body
  }
  joint(a, b, options) {
    this.setupOnly()
    if (!(a instanceof Body) || !(b instanceof Body) || a === b || a.sim !== this || b.sim !== this) throw new Error('A joint needs two distinct bodies from this simulation')
    validateJoint(options)
    const joint = { a, b, options: structuredClone(options), broken:false }
    this.joints.push(joint)
    return joint
  }
  onImpact(callback) {
    if (typeof callback !== 'function') throw new TypeError('onImpact needs a function')
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }
  onDamage(callback) {
    if (typeof callback !== 'function') throw new TypeError('onDamage needs a function')
    this.failureListeners.add(callback)
    return () => this.failureListeners.delete(callback)
  }
  changed(body, type, point, impact) {
    const event = {body,type,point:[...point],time:this.runtime.tick / this.hz,damage:body.damage,impact}
    this.failures.push(event)
    for (const f of this.failureListeners) f(event)
  }
  record(event) {
    this.events.push(event)
    if (this.sfx) impactSfx(this,event)
    if (this.sound && !event.sensor && event.energy > .5 && this.cues.length < 512) {
      const { a, b, energy, time } = event
      const source = a.broken ? a : b.broken ? b : !a.root ? b : !b.root ? a : a.spec.mass < b.spec.mass ? a : b
      if (!a.living && !b.living) {
        const material = source === a ? event.materialA : event.materialB
        const chip = !!source.fragmentOf
        const gain = this.sound * Math.min(1, .07 + .24*Math.log10(energy+1)) * (chip ? .55 : 1)
        // A compound collision can touch many pieces in one acoustic onset.
        const last = this.cues.findLast(c => time-c.time < .075 && c.material === material && !!c.chip === chip)
        if (last) last.gain = Math.max(last.gain,gain)
        else this.cues.push({time,material,gain,seed:(this.seed+this.cues.length)>>>0,...(chip && {chip:true})})
      }
    }
    for (const f of this.listeners) f(event)
  }
  controls(target) {
    const h = this.targets.get(target)
    return !!(h && this.started && (h.broken || h.mode !== 'kinematic'))
  }
  advance(t) {
    if (!this.runtime || this.disposed) throw new Error('Physics is not ready. Register it in setup() and await S.ready()')
    time(t)
    this.failures.length = 0
    this.runtime.setWetness(this.wetness ?? this.stage.weatherAt?.().wetness ?? 0)
    if (!this.started) {
      this.runtime.start()
      this.started = true
    }
    this.runtime.advance(t)
  }
  ray(origin, direction, maxDistance = 1000, exclude) {
    if (this.disposed) throw new Error('Physics world has been disposed')
    const d = vec(direction,'direction')
    if (!Math.hypot(...d)) throw new Error('Ray needs a nonzero direction')
    const p = vec(origin,'origin'); positive(maxDistance,'maxDistance')
    if (exclude !== undefined && (!(exclude instanceof Body) || exclude.sim !== this)) throw new Error('Ray exclusion must be a body from this simulation')
    return this.started ? this.runtime.ray(p, d, maxDistance, exclude) : null
  }
  dispose() {
    if (this.disposed) return
    this.disposed = true; this.listeners.clear(); this.failureListeners.clear(); this.runtime?.dispose()
  }
}
