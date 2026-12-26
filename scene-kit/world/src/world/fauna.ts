import * as THREE from 'three'
import { Herd, animal, type AnimalId } from '../meshes/animals'
import { newAct, pose, type Act } from '../meshes/animals/moves'
import { land } from './land'
import type { Roads } from './roads'
import { Cell } from './shapes'
import { Cls } from './types'

const TAU = Math.PI * 2, rnd = Math.random
const wrap = (a: number) => a - TAU * Math.round(a / TAU)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Moves a value towards another at a rate per second that does not depend on the frame rate */
const go = (v: number, to: number, rate: number, dt: number) => v + (to - v) * (1 - Math.exp(-rate * dt))

/** Where a kind likes to be: on pavements and squares, on grass, on the edge of the water, on any street, or in the air. */
type Haunt = 'paved' | 'grass' | 'quay' | 'street' | 'sky'
interface Group { id: AnimalId; coats: number[]; haunt: Haunt; /** How many come together */ n: [number, number]; /** How likely such a group is, against the others */ w: number }
const g = (id: AnimalId, haunt: Haunt, n: [number, number], w: number, ...c: number[]): Group => ({ id, haunt, n, w, coats: c.length ? c : [0] })
const PIGEONS = g('pigeon', 'paved', [5, 9], 5, 0, 0, 0, 1, 1, 2, 3), SPARROWS = g('sparrow', 'paved', [4, 7], 3, 0, 1), GULLS = g('gull', 'quay', [1, 3], 3, 0, 0, 1), HIGH = g('gull', 'sky', [2, 3], 2, 0, 1), CROWS = g('crow', 'grass', [1, 3], 1.5, 0), HERON = g('heron', 'quay', [1, 1], 2)
const CATS = g('cat', 'paved', [1, 2], 3, 0, 1, 2), DOGS = g('dog', 'street', [1, 2], 3, 0, 1, 2), COWS = g('cow', 'street', [1, 2], 0.2, 0, 1, 2)
/** Who lives in the streets of a country. Anywhere else it is pigeons and sparrows. */
const LIVE: Record<string, Group[]> = {
  nl: [PIGEONS, SPARROWS, { ...GULLS, w: 4 }, HIGH, HERON, { ...CROWS, w: 2 }],
  gb: [PIGEONS, SPARROWS, g('squirrel', 'grass', [1, 3], 4, 1), g('parakeet', 'sky', [3, 5], 1.2), CROWS, GULLS, HERON],
  de: [PIGEONS, SPARROWS, g('crow', 'grass', [1, 3], 2.5, 1), g('squirrel', 'grass', [1, 2], 3, 0), HERON],
  fr: [PIGEONS, SPARROWS, CROWS, GULLS, { ...CATS, w: 0.6, n: [1, 1] }],
  it: [PIGEONS, SPARROWS, { ...GULLS, w: 4 }, HIGH, { ...CATS, w: 2 }, g('crow', 'paved', [1, 2], 1.5, 1)],
  es: [PIGEONS, SPARROWS, g('parakeet', 'grass', [2, 5], 2.5, 1), g('parakeet', 'sky', [3, 5], 1.2, 1), GULLS, { ...CATS, w: 1 }],
  gr: [PIGEONS, { ...CATS, w: 7, n: [1, 3] }, { ...DOGS, n: [1, 1], w: 1 }, SPARROWS, GULLS, HIGH],
  tr: [PIGEONS, { ...CATS, w: 8, n: [2, 4] }, { ...DOGS, n: [1, 1], w: 2 }, { ...GULLS, w: 5 }, { ...HIGH, w: 4 }],
  in: [PIGEONS, { ...COWS, w: 1.2, n: [1, 2] }, { ...DOGS, w: 6 }, g('crow', 'street', [2, 4], 4, 1), g('squirrel', 'grass', [1, 3], 3, 2), g('parakeet', 'sky', [3, 5], 2), g('goat', 'street', [1, 2], 0.5, 0, 1), g('chicken', 'street', [2, 4], 0.7, 0, 0, 1)],
  jp: [{ ...PIGEONS, w: 3 }, SPARROWS, g('crow', 'street', [1, 3], 5, 0), g('crow', 'sky', [1, 2], 2), { ...CATS, w: 0.8, n: [1, 1] }],
  cn: [SPARROWS, { ...PIGEONS, w: 1.5 }, { ...CATS, w: 1, n: [1, 1] }],
  th: [PIGEONS, { ...DOGS, w: 5 }, { ...CATS, w: 3 }, SPARROWS, g('chicken', 'grass', [2, 4], 0.8, 0, 0, 1)],
  us: [PIGEONS, SPARROWS, g('squirrel', 'grass', [1, 3], 5, 1), { ...GULLS, w: 1.5 }],
  mx: [PIGEONS, { ...DOGS, w: 3.5 }, SPARROWS, { ...CATS, w: 0.8, n: [1, 1] }, GULLS],
  br: [PIGEONS, { ...DOGS, w: 2.5, n: [1, 2] }, SPARROWS, g('parakeet', 'sky', [3, 5], 2, 1), GULLS],
  ke: [PIGEONS, SPARROWS, g('crow', 'street', [1, 3], 3, 1), { ...DOGS, w: 1.5, n: [1, 1] }, { ...CATS, w: 1.2, n: [1, 1] }, g('chicken', 'grass', [2, 4], 0.3, 0, 0, 1), g('goat', 'grass', [1, 2], 0.12, 0, 1)],
  ae: [PIGEONS, { ...CATS, w: 3 }, SPARROWS, GULLS],
}
const REST = [PIGEONS, SPARROWS]
const gardenSparrows = g('sparrow', 'grass', [2, 5], 1.5, 0, 1)

/** How a kind moves. Speeds in m/s; `shy` is how close one may come. */
interface Ways { walk: number; run: number; shy: number; flies: boolean; /** Chances of standing, sitting, lying and going somewhere */ mood: [number, number, number, number]; hop?: boolean; pecks?: boolean }
const bird = (walk: number, shy: number, hop = false, flies = true): Ways => ({ walk, run: walk * 3, shy, flies, mood: [0.35, 0, 0, 0.65], hop, pecks: true })
const WAYS: Partial<Record<AnimalId, Ways>> = {
  pigeon: bird(0.32, 1.9), sparrow: bird(0.5, 2.6, true), crow: bird(0.42, 3.2), parakeet: bird(0.2, 3.4), gull: { ...bird(0.35, 2.3), mood: [0.75, 0, 0, 0.25], pecks: false }, chicken: bird(0.3, 1.1, false, false),
  heron: { walk: 0.15, run: 0.6, shy: 0.7, flies: false, mood: [0.96, 0, 0, 0.04] },
  cat: { walk: 0.55, run: 2.2, shy: 0.9, flies: false, mood: [0.15, 0.4, 0.15, 0.3] }, dog: { walk: 0.95, run: 2, shy: 0.5, flies: false, mood: [0.25, 0.12, 0.35, 0.28] },
  cow: { walk: 0.55, run: 0.8, shy: 0, flies: false, mood: [0.72, 0, 0, 0.28] }, goat: { walk: 0.7, run: 1.6, shy: 0.8, flies: false, mood: [0.55, 0, 0.1, 0.35], pecks: true }, squirrel: { walk: 1.1, run: 2.8, shy: 3, flies: false, mood: [0.3, 0.35, 0, 0.35], hop: true, pecks: true },
}
const enum Do { Stand, Walk, Sit, Lie, Up, Fly, Down }

interface Beast {
  on: boolean; id: AnimalId; coat: number; do: Do; x: number; /** height above the ground */ y: number; z: number; /** height of the ground there, smoothed */ g: number; heading: number; to: number; speed: number; want: number
  /** Until something else comes to mind, seconds */ wait: number; /** Place it is going to */ tx: number; tz: number
  /** Delayed flock alarms retain the actual source of danger. */ scare: number; alarmX: number; alarmZ: number; age: number; leaving: boolean
  /** Pecking: time left, and what the neck is doing */ peck: number; look: number; lookFor: number; seed: number; act: Act; flock: number; high: number; far: boolean; beat: number
  /** Circles in the sky around here */ sky: boolean
}
const SLOTS = 30, REACH = 62
export interface AnimalCar { on: boolean; x: number; z: number; heading: number; long: number; wide: number; speed: number }
export interface AnimalPerson { on: boolean; x: number; z: number; fade?: number }
const visible = (p: AnimalPerson) => p.on && (p.fade ?? 1) > 0.4
/** Swept car footprint in metres, including the bumpers, over the next `seconds`. */
function inTraffic(c: AnimalCar, x: number, z: number, margin: number, seconds: number) {
  if (!c.on) return false
  const sn = Math.sin(c.heading), cs = Math.cos(c.heading), dx = x - c.x, dz = z - c.z
  const along = dx * sn - dz * cs, half = c.long / 2 + margin, travel = c.speed * seconds
  return Math.abs(dx * cs + dz * sn) <= c.wide / 2 + margin && along >= Math.min(0, travel) - half && along <= Math.max(0, travel) + half
}
type Bulky = { x: number; z: number; cos: number; sin: number; half: [number, number] }
const COUNTRY_DENSITY: Record<string, number> = { nl: 0.9, gb: 0.9, de: 0.8, fr: 0.9, it: 1, es: 1, gr: 1, tr: 1.15, in: 1.1, jp: 0.75, cn: 0.8, th: 1, us: 0.7, mx: 0.9, br: 1, ke: 0.9, ae: 0.75 }
const STREET_LIMIT: Partial<Record<Cls, number>> = { [Cls.Motorway]: 0, [Cls.Trunk]: 1, [Cls.Primary]: 3, [Cls.Secondary]: 5, [Cls.Tertiary]: 8, [Cls.Minor]: 11, [Cls.Service]: 6, [Cls.Track]: 5, [Cls.Busway]: 0, [Cls.Pedestrian]: 12, [Cls.Cycleway]: 5, [Cls.Footway]: 7, [Cls.Path]: 4, [Cls.Steps]: 0 }

/** Animals in the street: a few at a time, of the kinds one would meet there. */
export class Fauna {
  readonly group = new THREE.Group()
  private herd = new Herd(SLOTS)
  private all: Beast[] = Array.from({ length: SLOTS }, () => ({ on: false, id: 'pigeon', coat: 0, do: Do.Stand, x: 0, y: 0, z: 0, g: 0, heading: 0, to: 0, speed: 0, want: 0, wait: 0, tx: 0, tz: 0, scare: -1, alarmX: 0, alarmZ: 0, age: 0, leaving: false, peck: 0, look: 0, lookFor: 0, seed: rnd() * 99, act: newAct(), flock: 0, high: 0, far: false, beat: 0, sky: false }))
  private live = REST
  private place = ''
  private next = 0; private flocks = 0; private settled = 0
  /** Where the viewer was, to know how fast they come */
  private px = 0; private pz = 0; private pace = 0
  private amount = 1
  private cell: (x: number, z: number) => Cell | -1 = () => -1
  private bulky: (x: number, z: number, r: number) => Iterable<Bulky> = () => []
  private roads: Roads | null = null
  private cars: readonly AnimalCar[] = []
  private people: readonly AnimalPerson[] = []

  constructor() { this.group.name = 'fauna'; this.group.add(this.herd.group) }
  /** 1 is a normal street, 0 leaves the animals out */
  get density() { return this.amount }
  set density(v: number) { this.amount = v; if (!v) this.clear() }
  /** Country code, two letters */
  setPlace(code: string, like = '') { code = code.toLowerCase(); if (code === this.place) return; this.place = code; this.live = LIVE[code] ?? LIVE[like] ?? REST; this.clear() }
  clear() { for (const b of this.all) b.on = false; this.settled = 0; this.next = 0 }
  /** The larger ones that stand or lie about, for traffic to stop for */
  *inTheWay() { for (const b of this.all) if (b.on && !b.leaving && (b.id === 'cow' || b.id === 'dog' || b.id === 'goat')) yield b }

  /** x, z is the viewer; `cell` says what the ground is like (World.cellAt). */
  update(dt: number, time: number, x: number, z: number, roads: Roads, cell: (x: number, z: number) => Cell | -1, bulky?: (x: number, z: number, r: number) => Iterable<Bulky>, cars: readonly AnimalCar[] = [], people: readonly AnimalPerson[] = []) {
    this.cell = cell; this.roads = roads; if (bulky) this.bulky = bulky; this.cars = cars; this.people = people
    this.pace = go(this.pace, clamp(Math.hypot(x - this.px, z - this.pz) / Math.max(dt, 1e-3), 0, 15), 4, dt); this.px = x; this.pz = z
    if ((this.next -= dt) < 0) { this.next = this.settled < 40 ? 0.08 : 0.7; this.settled++; this.invite(x, z, roads) }
    this.herd.begin()
    this.all.forEach((b, i) => {
      if (!b.on) return
      const lastX = b.x, lastZ = b.z
      this.live1(b, dt, time, x, z)
      if (!b.on) return
      const rig = animal(b.id, b.coat).rig, d = Math.hypot(b.x - x, b.z - z, b.y), swap = clamp(rig.long * 20, 6, 24)
      b.far = d > swap * (b.far ? 0.93 : 1.07)
      // Only count an accepted move. Placement jumps and blocked advances do
      // not move the feet; instances of different scale take different steps.
      const distance = Math.hypot(b.x - lastX, b.z - lastZ)
      this.act(b, dt, time, distance <= Math.abs(b.speed) * dt * 1.65 + .03 ? distance : 0)
      pose(this.herd.bones, i, rig, b.act)
      this.herd.add(b.id, b.coat, i, b.far)
    })
    this.herd.end()
  }

  /* ------------------------------------------------------------------ who comes */

  private free(x: number, z: number, r: number) { const o = (a: number, b: number) => { const c = this.cell(a, b); return c === Cell.Open || c === Cell.Grass }; return o(x, z) && o(x + r, z) && o(x - r, z) && o(x, z + r) && o(x, z - r) }
  private wet(x: number, z: number, r: number) { for (let i = 0; i < 8; i++) if (this.cell(x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r) === Cell.Water) return true; return false }
  private occupied(x: number, z: number, r: number) {
    return this.people.some(p => visible(p) && Math.hypot(x - p.x, z - p.z) < r + 1.2) || this.cars.some(c => inTraffic(c, x, z, r + 0.5, 1.5))
  }
  /** Is this a good place for that haunt? */
  private suits(x: number, z: number, haunt: Haunt, r: number, roads: Roads) {
    if (haunt === 'sky') return this.cell(x, z) !== -1 && this.cell(x, z) !== Cell.Solid
    if (!this.free(x, z, r) || this.blocked(x, z, r) || this.occupied(x, z, r)) return false
    const m = roads.match(x, z, 12, 'run')
    if (m && (m.seg.cls < Cls.Pedestrian || m.seg.cls === Cls.Cycleway || m.seg.cls === Cls.Steps) && m.d <= m.seg.w / 2 + Math.max(0.7, r)) return false
    if (haunt === 'quay') return this.wet(x, z, r + 1.25)
    const grass = this.cell(x, z) === Cell.Grass
    if (haunt === 'grass') return grass
    return !!m && (haunt === 'street' || !grass)
  }
  private invite(x: number, z: number, roads: Roads) {
    const free = this.all.filter((b) => !b.on), about = SLOTS - free.length
    const road = roads.match(x, z, 18, 'run'), limit = road ? STREET_LIMIT[road.seg.cls] ?? 4 : 3
    const most = Math.min(SLOTS, Math.round(limit * this.amount * (COUNTRY_DENSITY[this.place] ?? 0.85)))
    if (about >= most) return
    const pick = this.cell(x, z) === Cell.Grass && this.live.includes(SPARROWS) ? [...this.live, gardenSparrows] : this.live
    const at = rnd() * pick.reduce((s, p) => s + p.w, 0)
    let k = 0, sum = pick[0].w
    while (sum < at && k < pick.length - 1) sum += pick[++k].w
    const p = pick[k], first = this.settled < 40
    if (p.n[0] > 1 && most - about < 2) return
    if (p.haunt === 'street' && (road?.seg.cls ?? Cls.Primary) <= Cls.Secondary && (p.id === 'cow' || p.id === 'goat' || p.id === 'chicken')) return
    // Not too many of the same
    if (this.all.filter((b) => b.on && b.id === p.id && b.sky === (p.haunt === 'sky')).length > p.n[1] * (p.id === 'pigeon' ? 2 : 1.4)) return
    const coat = p.coats[Math.floor(rnd() * p.coats.length)]
    // One new shape per turn at the most, so that nothing stutters
    if (!this.herd.has(p.id, coat)) animal(p.id, coat)
    const long = animal(p.id, coat).rig.long
    for (let t = 0; t < 14; t++) {
      const a = rnd() * TAU, r = p.haunt === 'sky' ? 30 + rnd() * 30 : (first ? 5 : 26) + rnd() * (first ? 34 : 24), cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r
      if (!this.suits(cx, cz, p.haunt, Math.max(0.35, long * 0.6), roads) || r < 4 + long * 3) continue
      const n = Math.min(free.length, most - about, p.n[0] + Math.floor(rnd() * (p.n[1] - p.n[0] + 1))), flock = ++this.flocks
      let k = 0
      for (let i = 0; i < n * 3 && k < n; i++) {
        const spread = (k ? 0.5 + Math.sqrt(k) * long * 1.7 : 0) * (0.7 + rnd() * 0.6), b2 = rnd() * TAU, bx = cx + Math.cos(b2) * spread, bz = cz + Math.sin(b2) * spread
        if (k && (Math.hypot(bx - x, bz - z) < 4 + long * 3 || !this.suits(bx, bz, p.haunt, Math.max(0.35, long * 0.6), roads))) continue
        if (p.id === 'cow' || p.id === 'goat' || p.id === 'chicken') {
          const near = roads.match(bx, bz, 18, 'run')
          if (!near || near.seg.cls !== Cls.Track) continue
        }
        if (this.all.some((o) => o.on && o.sky === (p.haunt === 'sky') && Math.hypot(o.x - bx, o.z - bz) < Math.max(0.32, (animal(o.id, o.coat).rig.long + long) * 0.55))) continue
        const b = free[k++], c = i ? p.coats[Math.floor(rnd() * p.coats.length)] : coat, known = this.herd.has(p.id, c) ? c : coat, sky = p.haunt === 'sky'
        Object.assign(b, { on: true, id: p.id, coat: known, do: sky ? Do.Fly : Do.Stand, x: bx, y: sky ? 14 + rnd() * 12 : 0, z: bz, g: land.at(bx, bz), heading: rnd() * TAU, speed: sky ? 7 : 0, want: 0, wait: rnd() * 5, tx: cx, tz: cz, scare: -1, age: 0, leaving: false, peck: 0, look: 0, lookFor: 0, seed: rnd() * 99, flock, high: 0, sky, beat: rnd() })
        b.to = b.heading
        const act = newAct(); act.size = 0.93 + rnd() * 0.14; act.fade = 0; act.open = sky ? 1 : 0; act.tuck = sky ? 1 : 0; b.act = act
        if (!sky) this.muse(b)
        if (b.do === Do.Walk) b.do = Do.Stand
      }
      // Avoid isolated members of social groups when only one site fits.
      if (k === 1 && p.n[0] > 1) free[0].on = false
      else if (k) return
    }
  }

  /* --------------------------------------------------------------- what they do */

  /** Something new to do */
  private muse(b: Beast) {
    const w = WAYS[b.id]!, r = rnd(), [s, sit, lie] = w.mood
    const m = this.roads?.match(b.x, b.z, 15, 'run')
    if (m && m.seg.cls <= Cls.Minor && m.d < m.seg.w / 2 + 1.5 && r >= s && r < s + sit + lie) { b.do = Do.Stand; b.wait = 2; b.want = 0; return }
    b.want = 0
    if (r < s) { b.do = Do.Stand; b.wait = 1.5 + rnd() * 6 } else if (r < s + sit) { b.do = Do.Sit; b.wait = 8 + rnd() * 25 } else if (r < s + sit + lie) { b.do = Do.Lie; b.wait = 20 + rnd() * 60 } else {
      // Somewhere close by, never far from where the others are
      const home = Math.hypot(b.x - b.tx, b.z - b.tz), long = animal(b.id, b.coat).rig.long
      for (let t = 0; t < 6; t++) {
        const a = home > 4 + long * 3 ? Math.atan2(b.tx - b.x, -(b.tz - b.z)) + (rnd() - 0.5) : b.heading + (rnd() - 0.5) * (1.5 + t), d = 0.3 + long + rnd() * long * 4
        if (!this.clearWay(b.x, b.z, a, d, 0.12 + long * 0.35)) continue
        b.to = a; b.do = Do.Walk; b.want = w.walk * (0.8 + rnd() * 0.4); b.wait = d / b.want
        return
      }
      b.do = Do.Stand; b.wait = 1 + rnd() * 2
    }
  }
  private clearWay(x: number, z: number, a: number, d: number, r: number) {
    for (let s = 0.2; s < d + r; s += 0.3) {
      const px = x + Math.sin(a) * s, pz = z - Math.cos(a) * s
      if (!this.free(px, pz, 0.08) || this.blocked(px, pz, r)) return false
    }
    return true
  }
  private blocked(x: number, z: number, r: number) {
    for (const o of this.bulky(x, z, r + 2)) {
      const dx = x - o.x, dz = z - o.z
      if (Math.abs(dx * o.cos - dz * o.sin) < o.half[0] + r && Math.abs(dx * o.sin + dz * o.cos) < o.half[1] + r) return true
    }
    return false
  }
  private clearAnimalPath(x: number, z: number, tx: number, tz: number, r: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / 0.12))
    for (let i = 1; i <= n; i++) if (!this.free(x + (tx - x) * i / n, z + (tz - z) * i / n, r) || this.blocked(x + (tx - x) * i / n, z + (tz - z) * i / n, r)) return false
    return true
  }
  private fits(b: Beast, tx: number, tz: number, r: number, dt: number) {
    const d = Math.hypot(tx - b.x, tz - b.z), max = Math.max(0, b.speed * dt * 1.6 + 0.03), n = Math.max(1, Math.ceil(d / 0.08))
    if (d > max || !this.free(tx, tz, r)) return false
    for (let i = 1; i <= n; i++) {
      const x = b.x + (tx - b.x) * i / n, z = b.z + (tz - b.z) * i / n
      const road = this.roads?.match(x, z, 12, 'run')
      if (road && road.seg.cls <= Cls.Minor && road.d < road.seg.w / 2 + r) return false
      if (!this.free(x, z, r) || this.blocked(x, z, r)) return false
      for (const o of this.all) if (o !== b && o.on && o.do < Do.Up && Math.hypot(x - o.x, z - o.z) < r + Math.max(0.12, animal(o.id, o.coat).rig.long * 0.28)) return false
    }
    return true
  }
  /** A landing place some way off, with no house in between */
  private escape(b: Beast, x: number, z: number) {
    const away = Math.atan2(b.x - x, -(b.z - z))
    const leader = this.all.find(o => o !== b && o.on && o.flock === b.flock && o.do >= Do.Up && !o.leaving)
    for (let t = 0; t < 14; t++) {
      const join = t < 5 && leader, angle = away + (rnd() - 0.5) * (1.2 + t * 0.3), range = 10 + rnd() * 18
      const ex = join ? join.tx + (rnd() - 0.5) * 3 : b.x + Math.sin(angle) * range
      const ez = join ? join.tz + (rnd() - 0.5) * 3 : b.z - Math.cos(angle) * range
      const d = Math.hypot(ex - b.x, ez - b.z), a = Math.atan2(ex - b.x, b.z - ez)
      if (!this.free(ex, ez, 0.5) || Math.hypot(ex - x, ez - z) < 8 || this.blocked(ex, ez, 0.4) || this.occupied(ex, ez, 0.4)) continue
      const road = this.roads?.match(ex, ez, 12, 'run')
      if (road && road.seg.cls < Cls.Pedestrian && road.d <= road.seg.w / 2 + 0.7) continue
      if (this.all.some(o => o !== b && o.on && !o.sky && !o.leaving && (o.do >= Do.Up ? Math.hypot(o.tx - ex, o.tz - ez) : Math.hypot(o.x - ex, o.z - ez)) < 0.7)) continue
      let wall = 0, worst = 0
      for (let s = 1; s < d; s += 0.5) { const c = this.cell(b.x + Math.sin(a) * s, b.z - Math.cos(a) * s); wall = c === Cell.Solid || c === -1 ? wall + 1 : 0; worst = Math.max(worst, wall) }
      if (worst < 5) { b.tx = ex; b.tz = ez; return true }
    }
    // Nowhere to go: up and over the roofs.
    b.tx = b.x + Math.sin(away) * 40; b.tz = b.z - Math.cos(away) * 40; b.leaving = true
    return false
  }

  private alarm(b: Beast, x: number, z: number) {
    b.scare = 0; b.alarmX = x; b.alarmZ = z
    for (const o of this.all) if (o !== b && o.on && o.flock === b.flock && o.do < Do.Up && o.scare < 0 && Math.hypot(o.x - b.x, o.z - b.z) < 7 && rnd() < 0.75) {
      o.scare = 0.08 + rnd() * 0.7; o.alarmX = x; o.alarmZ = z
    }
  }
  private avoidCars(b: Beast, w: Ways) {
    if (b.do >= Do.Up || b.leaving) return
    const r = Math.max(0.18, animal(b.id, b.coat).rig.long * 0.3)
    for (const c of this.cars) {
      if (Math.abs(c.speed) < 0.5 || !inTraffic(c, b.x, b.z, r + 0.5, 2)) continue
      if (w.flies) { this.alarm(b, c.x, c.z); return true }
      const m = this.roads?.match(b.x, b.z, 20, 'run')
      const side = Math.sin(b.seed) > 0 ? 1 : -1
      const h = m ? Math.atan2(m.seg.bx - m.seg.ax, -(m.seg.bz - m.seg.az)) : c.heading
      const rightX = Math.cos(h), rightZ = Math.sin(h), which = Math.sign((b.x - (m ?? c).x) * rightX + (b.z - (m ?? c).z) * rightZ) || side, nx = rightX * which, nz = rightZ * which, roads = this.roads
      if (!roads) continue
      for (let d = 0.8; d <= 6; d += 0.8) {
        const px = b.x + nx * d, pz = b.z + nz * d, near = roads.match(px, pz, 10, 'run')
        if (this.occupied(px, pz, r) || !this.clearAnimalPath(b.x, b.z, px, pz, r) || (near && near.seg.cls < Cls.Pedestrian && near.d < near.seg.w / 2 + 0.45)) continue
        b.to = Math.atan2(px - b.x, -(pz - b.z)); b.want = w.run; b.do = Do.Walk; b.wait = d / w.run; return true
      }
      b.want = 0; b.do = Do.Stand; b.wait = 0.35; return true
    }
  }
  private avoidPeople(b: Beast, w: Ways) {
    if (b.do >= Do.Up) return
    const long = animal(b.id, b.coat).rig.long
    for (const p of this.people) {
      if (!visible(p)) continue
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), gap = Math.max(0.65, long * 0.55)
      if (w.flies && d < Math.max(gap, w.shy * 0.7)) { this.alarm(b, p.x, p.z); return }
      if (d >= gap || d < 1e-4) continue
      const nx = dx / d, nz = dz / d, tx = b.x + nx * (gap - d + 0.2), tz = b.z + nz * (gap - d + 0.2)
      if (this.free(tx, tz, 0.06) && this.clearAnimalPath(b.x, b.z, tx, tz, 0.06)) { b.to = Math.atan2(tx - b.x, -(tz - b.z)); b.want = w.run; b.do = Do.Walk; b.wait = 1 }
    }
  }
  private live1(b: Beast, dt: number, time: number, x: number, z: number) {
    const w = WAYS[b.id]!, dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz), rig = animal(b.id, b.coat).rig
    b.age += dt
    if (d > REACH) b.leaving = true
    b.act.fade = clamp(b.act.fade + (b.leaving && (b.y > 9 || !w.flies || b.do < Do.Up) ? -dt * 1.4 : dt * 1.8), 0, 1)
    if (b.leaving && b.act.fade <= 0) { b.on = false; return }
    if (b.sky) return this.soar(b, dt, time, x, z)
    b.wait -= dt
    const grounded = b.do < Do.Up
    const nearRoad = this.roads?.match(b.x, b.z, 15, 'run')
    if (grounded && (b.do === Do.Sit || b.do === Do.Lie) && nearRoad && nearRoad.seg.cls <= Cls.Minor && nearRoad.d < nearRoad.seg.w / 2 + 1.5) { b.do = Do.Stand; b.wait = 1 }
    const traffic = grounded && this.avoidCars(b, w)
    if (grounded && !traffic && b.age > 0.5) this.avoidPeople(b, w)
    if (grounded && (traffic ? w.flies : b.age > 0.5)) {
      // Whoever comes fast is noticed from further away.
      const shy = w.shy * (0.75 + 0.5 * ((b.seed * 7.3) % 1)) + Math.min(this.pace, 8) * (w.flies ? 0.42 : 0.25)
      if (d < shy && this.pace > 0.15 && b.scare < 0) this.alarm(b, x, z)
      if (b.scare >= 0 && (b.scare -= dt) <= 0) {
        b.scare = -1
        if (w.flies) {
          this.escape(b, b.alarmX, b.alarmZ)
          b.do = Do.Up; b.to = Math.atan2(b.tx - b.x, -(b.tz - b.z)); b.high = 2.2 + rnd() * 2.5; b.speed = 1.2; b.peck = 0; b.wait = 0
        } else if (w.shy > 0) {
          const a = Math.atan2(dx, -dz)
          for (const o of [0, 0.7, -0.7, 1.4, -1.4]) if (this.clearWay(b.x, b.z, a + o, 1.2 + rig.long, 0.15)) { b.do = Do.Walk; b.to = a + o; b.want = d < shy * 0.6 ? w.run : w.walk * 1.4; b.wait = 1 + rnd() * 1.2; b.tx = b.x + Math.sin(b.to) * 3; b.tz = b.z - Math.cos(b.to) * 3; break }
        }
      }
    }
    if (b.do >= Do.Up) return this.fly(b, dt)
    if (b.wait < 0) this.muse(b)
    // Nobody settles down on or beside a carriageway.
    if ((b.do === Do.Sit || b.do === Do.Lie) && nearRoad && nearRoad.seg.cls <= Cls.Minor && nearRoad.d < nearRoad.seg.w / 2 + 1.6) { b.do = Do.Stand; b.wait = 1 }
    if (b.do === Do.Walk) {
      const long = rig.long, ahead = 0.15 + long * 0.55
      const frontX = b.x + Math.sin(b.heading) * ahead, frontZ = b.z - Math.cos(b.heading) * ahead
      if (!this.free(frontX, frontZ, 0.05) || this.blocked(frontX, frontZ, Math.max(0.12, long * 0.28))) {
        const side = Math.sin(b.seed) > 0 ? 1 : -1, turn = [side * 1.15, -side * 1.15, side * 2.1, -side * 2.1].find((v) => this.clearWay(b.x, b.z, b.heading + v, ahead * 2.2, Math.max(0.12, long * 0.28)))
        if (turn !== undefined) b.to = b.heading + turn
        b.want = Math.min(b.want, w.walk * 0.6); b.wait = Math.min(b.wait, 1.2)
      }
      // They keep out of each other's way.
      for (const o of this.all) if (o !== b && o.on && o.do < Do.Up) { const ex = b.x - o.x, ez = b.z - o.z, e = Math.hypot(ex, ez) + 1e-3, room = (long + animal(o.id, o.coat).rig.long) * 0.55; if (e < room && b.wait < 0.3) { b.to = Math.atan2(ex, -ez); b.wait = 0.8 } }
    }
    const turn = wrap(b.to - b.heading), wasHeading = b.heading
    b.speed = go(b.speed, b.do === Do.Walk ? b.want * (Math.abs(turn) > 0.7 ? 0.65 : 1) : 0, w.pecks ? 8 : 3.5, dt)
    const radius = Math.max(0.08, rig.long * (w.flies ? 0.45 : 0.8)), rate = Math.min(4, b.speed / radius)
    if (b.do === Do.Walk || b.speed > 0.05) b.heading += clamp(turn, -rate * dt, rate * dt)
    // Hoppers cover the ground in jumps
    const v = w.hop ? b.speed * (0.65 + 0.35 * Math.max(0, Math.sin(b.beat * TAU))) : b.speed, nx = b.x + Math.sin(b.heading) * v * dt, nz = b.z - Math.cos(b.heading) * v * dt
    if (this.fits(b, nx, nz, Math.max(0.08, rig.long * 0.28), dt)) { b.x = nx; b.z = nz } else b.wait = Math.min(b.wait, 0.1)
    if (!w.hop && Math.abs(wrap(b.heading - wasHeading)) > 0.6) b.heading = wasHeading
    b.y = go(b.y, WAYS[b.id]!.shy !== 0 && this.wet(b.x, b.z, 0.36) ? 0.1 : 0, 8, dt) // up on the coping of the quay
  }

  private fly(b: Beast, dt: number) {
    const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz)
    b.to = Math.atan2(dx, -dz)
    b.heading += clamp(wrap(b.to - b.heading), -1, 1) * Math.min(1, dt * (b.speed < 3 ? 6 : 2.6))
    const top = b.leaving ? 14 : b.high, fall = Math.min(1, d / 5.5), aim = b.leaving ? top : Math.min(top, 0.12 + fall * fall * top)
    const targetSpeed = b.leaving ? 9 : d < 2 ? Math.max(0.18, d * 0.85) : clamp(d * 1.05 + 0.5, 0.8, 8.5)
    b.speed = go(b.speed, targetSpeed, d < 2 ? 3.2 : 2.2, dt)
    const climb = clamp((aim - b.y) * 2.4, -3, b.age && b.speed < 3 ? 3.4 : 2.6)
    b.y = Math.max(0, b.y + climb * dt)
    const nx = b.x + Math.sin(b.heading) * b.speed * dt, nz = b.z - Math.cos(b.heading) * b.speed * dt
    const m = this.roads?.match(nx, nz, 12, 'run'), road = m && m.seg.cls <= Cls.Minor && m.d < m.seg.w / 2 + 0.2
    if (b.y >= 2.5 || (!road && this.clearAnimalPath(b.x, b.z, nx, nz, 0.1))) { b.x = nx; b.z = nz }
    else { b.to = b.heading + 1.2; b.tx = b.x + Math.sin(b.to) * 8; b.tz = b.z - Math.cos(b.to) * 8; b.high = Math.max(b.high, 4) }
    b.do = d < 3.2 && !b.leaving ? Do.Down : climb > 0.7 ? Do.Up : Do.Fly
    if (!b.leaving && d < 0.45 && b.y < 0.35) { b.do = Do.Stand; b.y = 0; b.wait = 0.6 + rnd() * 2; b.want = 0; b.speed = 0.5; b.age = 0; b.tx = b.x; b.tz = b.z }
  }
  /** Wide circles over the roofs or the water */
  private soar(b: Beast, dt: number, time: number, x: number, z: number) {
    const r = Math.hypot(b.x - b.tx, b.z - b.tz), out = Math.atan2(b.x - b.tx, -(b.z - b.tz)), side = b.seed % 2 > 1 ? 1 : -1, wide = 11 + (b.seed % 7)
    b.tx = go(b.tx, x + Math.sin(b.seed) * 16, 0.04, dt); b.tz = go(b.tz, z + Math.cos(b.seed) * 16, 0.04, dt)
    b.to = out + side * (Math.PI / 2 + clamp((r - wide) * 0.09, -0.9, 0.9))
    b.heading += clamp(wrap(b.to - b.heading), -1, 1) * Math.min(1, dt * 0.9)
    b.speed = b.id === 'parakeet' ? 9 : 6.5
    b.x += Math.sin(b.heading) * b.speed * dt; b.z -= Math.cos(b.heading) * b.speed * dt
    b.y += Math.sin(time * 0.3 + b.seed) * 0.35 * dt
    b.do = Math.sin(time * 0.55 + b.seed) > (b.id === 'gull' ? 0.25 : -0.6) ? Do.Up : Do.Fly
    if (b.age > 70 + b.seed * 0.5) b.leaving = true
  }

  /** Body language that goes with it */
  private act(b: Beast, dt: number, time: number, distance: number) {
    const a = b.act, w = WAYS[b.id]!, rig = animal(b.id, b.coat).rig, tall = rig.high, t = time + b.seed, small = rig.kind === 'bird'
    b.g = go(b.g, land.at(b.x, b.z), b.do === Do.Fly ? 1.5 : 9, dt)
    a.x = b.x; a.z = b.z; a.heading = b.heading; a.y = b.y + b.g
    const moving = clamp(b.speed / (w.walk * 0.5), 0, 1), air = b.do >= Do.Up
    a.step = tall * (small ? 0.95 : 1.12) * (1 + 0.45 * clamp((b.speed - w.walk) / w.walk, 0, 1.2))
    a.stride += distance / Math.max(.001, a.size * a.step); b.beat = w.hop ? (b.beat + dt * 3.1) % 1 : b.beat
    a.walk = go(a.walk, air ? 0 : w.hop ? 0 : moving, 10, dt)
    if (w.hop && !air) { a.y += Math.max(0, Math.sin(b.beat * TAU)) * tall * 0.38 * moving; a.pitch = Math.sin(b.beat * TAU + 0.6) * 0.16 * moving } else if (!air) a.pitch = go(a.pitch, 0, 8, dt)
    a.open = go(a.open, air ? 1 : 0, air ? 16 : 11, dt); if (a.open < 0.01) a.open = 0
    a.tuck = air ? 1 : go(a.tuck > 0.9 && small ? 0 : a.tuck, b.do === Do.Lie ? 1 : 0, 1.6, dt); a.sit = go(a.sit, b.do === Do.Sit ? 1 : 0, 2.2, dt)
    if (air) {
      // Hard beats to get up, shallow ones on the way, wings held up to land
      const f = (b.id === 'gull' ? 3 : b.id === 'crow' ? 4.2 : b.id === 'sparrow' ? 13 : 7) * (b.do === Do.Up ? 1.15 : 0.85), glide = b.do === Do.Fly && b.id !== 'sparrow' ? 0.5 + 0.5 * Math.sin(t * 1.7) : 0
      b.beat = (b.beat + dt * f) % 1
      const s = b.beat * TAU, amp = (b.do === Do.Up ? 0.95 : b.do === Do.Down ? 0.6 : 0.6) * (1 - (b.id === 'gull' ? 0.95 : 0.6) * ease(glide))
      a.flap = Math.sin(s) * amp + (b.do === Do.Down ? 0.35 : 0.1); a.hand = -Math.cos(s) * amp * 0.55 + (glide > 0.5 ? -0.08 : 0)
      a.pitch = go(a.pitch, b.do === Do.Up ? 0.42 : b.do === Do.Down ? 0.7 : 0.02, 6, dt); a.bank = go(a.bank, -clamp(wrap(b.to - b.heading), -1, 1) * 0.6, 4, dt); a.tail = go(a.tail, b.do === Do.Down ? -0.4 : 0, 5, dt)
      a.neck = go(a.neck, b.sky || b.do === Do.Fly ? 0.75 : 0.1, 5, dt); a.head = go(a.head, -a.neck * 0.75 - a.pitch, 6, dt); a.side = 0
      return
    }
    a.bank = go(a.bank, 0, 8, dt)
    // Looking about in jerks if small, slowly if big
    if ((b.lookFor -= dt) < 0) { b.lookFor = small ? 0.4 + rnd() * 1.8 : 1.5 + rnd() * 5; b.look = (rnd() - 0.5) * (small ? 1.5 : 1.3); if (w.pecks && b.do === Do.Stand && rnd() < (b.id === 'squirrel' ? 0.35 : 0.72) && b.peck <= 0) b.peck = 0.5 + rnd() * 2.6 }
    if (b.do === Do.Walk) b.peck = b.id === 'pigeon' && rnd() < dt * 0.35 ? 0.5 : Math.max(0, b.peck - dt)
    let neck = 0, head = 0, side = b.peck > 0 ? 0 : b.look * (1 - moving * 0.8)
    if (b.peck > 0) {
      b.peck -= dt
      const tap = small ? ease(0.5 + 0.5 * Math.sin(t * 9)) : 0.75 + 0.25 * Math.sin(t * 5)
      neck = small ? 0.65 + tap * 0.75 : 0.95 + tap * 0.12; head = small ? 0.35 * tap : 0.35
      a.pitch = go(a.pitch, small ? -0.42 - tap * 0.12 : 0, 9, dt)
    } else if (small && !w.hop) neck = moving * (0.12 + 0.3 * saw(a.stride * 2)) // the head stays behind and then shoots forward
    if (b.id === 'heron') { neck = 0.35 + 0.25 * Math.sin(t * 0.13); head = -neck * 0.8 }
    if (b.do === Do.Lie && !small) { neck = b.id === 'cow' ? 0 : 0.55; head = b.id === 'cow' ? 0.05 + 0.04 * Math.sin(t * 6) : -0.2 }
    const quick = small ? 14 : 3
    a.neck = go(a.neck, neck, quick, dt); a.head = go(a.head, head - (small && b.peck <= 0 ? a.neck * 0.75 : 0), quick, dt); a.side = go(a.side, side, small ? 18 : 2.5, dt)
    if (rig.kind === 'beast') {
      const lazy = b.id === 'cow' ? 0.9 : b.id === 'cat' ? 1.3 : b.do === Do.Lie ? 0.6 : 5
      a.wag = Math.sin(t * lazy) * (b.id === 'cow' ? 0.35 * ease(0.5 + 0.5 * Math.sin(t * 0.31)) : b.id === 'cat' ? 0.4 : b.id === 'squirrel' ? 0.25 * Math.max(0, Math.sin(t * 2)) : 0.18 * ease(0.5 + 0.5 * Math.sin(t * 0.21)))
      a.tail = go(a.tail, b.id === 'cat' ? (moving > 0.5 ? 0.7 : b.do === Do.Stand ? 0.25 : 0) : 0, 2, dt)
      a.sink = Math.sin(t * 1.9) * tall * 0.003 // breath
    } else { a.tail = Math.sin(t * 0.9) * 0.05; a.wag = 0 }
  }

  dispose() { this.herd.dispose(); this.group.removeFromParent() }
}
const ease = (t: number) => t * t * (3 - 2 * t)
const saw = (t: number) => { t -= Math.floor(t); return t < 0.7 ? 1 - t / 0.7 : (t - 0.7) / 0.3 }

