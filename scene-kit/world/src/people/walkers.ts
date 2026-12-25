import type { Roads, Seg } from '../world/roads'
import { land } from '../world/land'
import { Cls } from '../world/types'
import { newAct } from './pose'
import { Steps } from './steps'

export type Blocked = (x: number, z: number) => boolean
export interface Bulk { x: number; z: number; cos: number; sin: number; half: [number, number]; top: number }
export interface Vehicle { x: number; z: number; heading: number; long: number; wide: number; speed: number; on: boolean }
export type Nearby = (x: number, z: number, r: number) => Iterable<Bulk>
export const enum Do { Walk, Pause, Chat, Sit, Ride }

const TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const wrap = (a: number) => a - TAU * Math.round(a / TAU)
const near = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by))

/** People per metre of street in a lively town, by class of way. */
const LIVELY: Partial<Record<Cls, number>> = {
  [Cls.Primary]: 0.1, [Cls.Secondary]: 0.11, [Cls.Tertiary]: 0.1, [Cls.Minor]: 0.05, [Cls.Service]: 0.008, [Cls.Busway]: 0.02,
  [Cls.Pedestrian]: 0.24, [Cls.Footway]: 0.045, [Cls.Path]: 0.012, [Cls.Steps]: 0.02, [Cls.Cycleway]: 0.004,
}
/** Cyclists per metre. */
const RIDDEN: Partial<Record<Cls, number>> = { [Cls.Secondary]: 0.006, [Cls.Tertiary]: 0.007, [Cls.Minor]: 0.005, [Cls.Cycleway]: 0.012, [Cls.Primary]: 0.003 }
const open = (c: Cls) => c === Cls.Pedestrian || c === Cls.Footway || c === Cls.Path || c === Cls.Steps || c === Cls.Track || c === Cls.Cycleway

/** How far beside the middle of a way somebody walks. `lane` is a personal habit, 0..1; the pavement is about 2.4 m wide. */
export function besides(s: Seg, side: number, lane: number) {
  if (s.cls === Cls.Pedestrian) return Math.max(0.3, (s.w / 2 - 0.7) * (0.15 + 0.85 * lane))
  if (open(s.cls)) return Math.min(Math.max(0.2, s.w / 2 - 0.35), 0.4 + 0.25 * lane)
  // Keep right on the pavement as well: outwards with the traffic, inwards against it.
  return s.w / 2 + 1.2 + side * 0.32 + (lane - 0.5) * 0.45
}

/** Radius around everybody that stays free of walls. */
const GIRTH = 0.24
/** Two people are never closer than this. */
const APART = 0.5
/** Personal space of the person looking on. */
const YOURS = 0.62

export class Person {
  on = false
  /** Counts up each time somebody new takes this place */
  life = 0
  /** Which body of the cast, and which of its colours */
  body = 0; tint = 0
  x = 0; z = 0; /** height of the ground, eased over the kerb */ y = 0; heading = 0; vx = 0; vz = 0; speed = 0
  /** Likes to walk at this speed; size against the measured body */
  pace = 1.35; scale = 1
  fade = 0; leaving = false
  doing: Do = Do.Walk
  /** Seconds left of whatever keeps them standing */
  wait = 0
  readonly act = newAct()
  readonly steps = new Steps()
  /** Gestures they are heading for; act follows smoothly */
  phone = 0; pockets = 0; talk = 0
  face = 0; glance = 0; glanceFor = 0
  seg: Seg | null = null; toB = true; side = 1; lane = 0.5
  next: Seg | null = null; nextB = true
  /** Where this stretch ends: the crossing of its line with the next one */
  cx = 0; cz = 0
  /** Walks beside, or talks with, this one */
  mate: Person | null = null; leads = true
  veer = 0; veerFor = 0; stuck = 0; turned = 0
  /** The line they keep to, metres to the right of the middle of the way; the one it belongs to */
  off = 0; offOf: Seg | null = null; tight = false
  lean = 0
  dist = 0
  constructor(readonly id: number) { this.act.seed = id * 1.7 }
}

export interface Seat { x: number; z: number; yaw: number; height: number; taken: boolean }

/** Where everybody is and what they do. No rendering, no garbage while people simply walk. */
export class Walkers {
  readonly people: Person[]
  readonly riders: Person[]
  density = 1
  /** Bodies to choose from: who may walk, sit or ride; filled by the crowd */
  pick: (p: Person, doing: Do) => void = () => {}
  /** Traffic keeps left here */
  left = false
  target = 0; targetRiders = 0
  private seats = new Map<string, Seat[]>()
  private near: Seg[] = []; private sum: number[] = []; private ride: number[] = []
  private version = -1; private atX = NaN; private atZ = NaN
  private px = NaN; private pz = NaN; private pvx = 0; private pvz = 0
  /** True once the map all around has loaded; until then every new piece of it arrives with its people. */
  private settled = false
  private seed: number
  private walls: Blocked = () => false; private tick = 0
  /** Solid things by the cell their middle is in, looked up again now and then: they do not move. */
  private boxes = new Map<number, Bulk[]>(); private boxesAge = 1e9; private boxesX = NaN; private boxesZ = NaN
  private cars: readonly Vehicle[] = []; /** the same cars as solid things */ private hulls: Bulk[] = []

  private obstacles(x: number, z: number, dt: number, nearby?: Nearby) {
    if (!nearby) { this.boxes.clear(); return }
    if ((this.boxesAge += dt) < 1.5 && Math.hypot(x - this.boxesX, z - this.boxesZ) < 6) return
    this.boxesAge = 0; this.boxesX = x; this.boxesZ = z; this.boxes.clear()
    for (const b of nearby(x, z, 112)) { const k = cellOf(Math.floor(b.x / CELL), Math.floor(b.z / CELL)), l = this.boxes.get(k); if (l) l.push(b); else this.boxes.set(k, [b]) }
  }
  /** Solid things whose middle is within r, into `close` */
  private gather(x: number, z: number, r: number) {
    close.length = 0
    for (let i = Math.floor((x - r) / CELL), a = Math.floor((x + r) / CELL); i <= a; i++) for (let j = Math.floor((z - r) / CELL), b = Math.floor((z + r) / CELL); j <= b; j++) { const l = this.boxes.get(cellOf(i, j)); if (l) for (const q of l) close.push(q) }
  }
  /** Is there something solid within `room` of this point? Uses `close`. */
  private solidAt(x: number, z: number, room: number) {
    for (const b of close) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.cos - dz * b.sin) < b.half[0] + room && Math.abs(dx * b.sin + dz * b.cos) < b.half[1] + room) return true }
    return false
  }
  /** May somebody be put here? Walls, things and cars, with some room to spare. */
  private obstructed = (x: number, z: number) => {
    if (this.walls(x, z)) return true
    this.gather(x, z, 4.5)
    if (this.solidAt(x, z, BODY)) return true
    for (const c of this.cars) if (c.on && Math.abs(x - c.x) < c.long && Math.abs(z - c.z) < c.long) {
      const dx = x - c.x, dz = z - c.z, sn = Math.sin(c.heading), cs = Math.cos(c.heading)
      if (Math.abs(dx * sn - dz * cs) < c.long / 2 + 0.5 && Math.abs(dx * cs + dz * sn) < c.wide / 2 + 0.5) return true
    }
    return false
  }

  constructor(max = 70, riders = 6, seed = 20261) {
    this.people = Array.from({ length: max }, (_, i) => new Person(i))
    this.riders = Array.from({ length: riders }, (_, i) => { const p = new Person(max + i); p.doing = Do.Ride; return p })
    this.seed = seed
  }
  rnd() { this.seed = (this.seed + 0x6d2b79f5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  private between(a: number, b: number) { return a + (b - a) * this.rnd() }

  /** Places to sit: x, z, yaw (front of the seat, radians clockwise from north), height; four numbers each. */
  setSeats(id: string, list: ArrayLike<number>) {
    this.dropSeats(id)
    const out: Seat[] = []
    for (let i = 0; i + 3 < list.length; i += 4) out.push({ x: list[i], z: list[i + 1], yaw: list[i + 2], height: list[i + 3], taken: false })
    this.seats.set(id, out)
  }
  dropSeats(id: string) {
    const old = this.seats.get(id)
    if (old) for (const p of this.people) if (p.on && p.doing === Do.Sit && old.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 0.05)) this.free(p)
    this.seats.delete(id)
  }
  /** Count the streets again at the next update. */
  resurvey() { this.atX = NaN }
  clear() { for (const p of this.people) p.on = false; for (const p of this.riders) p.on = false; for (const l of this.seats.values()) for (const s of l) s.taken = false; this.version = -1; this.atX = NaN }

  update(dt: number, x: number, z: number, roads: Roads, blocked: Blocked, nearby?: Nearby, vehicles: readonly Vehicle[] = []) {
    dt = Math.min(dt, 0.1)
    const jump = !(Math.hypot(x - this.px, z - this.pz) < 25)
    if (jump) { this.pvx = this.pvz = 0 } else if (dt > 0) { const k = Math.min(1, dt * 6); this.pvx += ((x - this.px) / dt - this.pvx) * k; this.pvz += ((z - this.pz) / dt - this.pvz) * k }
    this.px = x; this.pz = z
    if (jump || this.version < 0) this.settled = false
    const fresh = jump || this.version < 0 || (!this.settled && roads.version !== this.version)
    if (fresh) { this.settled = true; for (let i = 0; i < 9; i++) if (!roads.covers(x + (i % 3 - 1) * 70, z + (Math.floor(i / 3) - 1) * 70)) this.settled = false }
    if (fresh || roads.version !== this.version || !(Math.hypot(x - this.atX, z - this.atZ) < 25)) this.survey(x, z, roads)
    this.tick++; this.walls = blocked; this.cars = vehicles; this.hulls.length = 0
    for (const c of vehicles) if (c.on) this.hulls.push({ x: c.x, z: c.z, cos: Math.cos(c.heading), sin: -Math.sin(c.heading), half: [c.wide / 2, c.long / 2], top: 1.5 }); this.obstacles(x, z, jump ? 1e9 : dt, nearby)
    this.populate(x, z, roads, this.obstructed, fresh, dt)
    for (const p of this.people) if (p.on) this.step(p, dt, x, z, roads)
    for (const p of this.riders) if (p.on) this.roll(p, dt, x, z, roads)
  }

  /** Streets around here and how lively they are. */
  private survey(x: number, z: number, roads: Roads) {
    this.version = roads.version; this.atX = x; this.atZ = z
    this.near.length = this.sum.length = this.ride.length = 0
    let n = 0, r = 0, here = 0, rides = 0
    for (const s of roads.within(x, z, 95)) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / (s.len * s.len), 0, 1), d = Math.hypot(s.ax + dx * t - x, s.az + dz * t - z)
      if (d > 95) continue
      const live = LIVELY[s.cls] ?? 0, rid = RIDDEN[s.cls] ?? 0
      if (!live && !rid) continue
      // Only the part of a long street that is close counts.
      const len = Math.min(s.len, 2 * Math.sqrt(Math.max(0, 95 * 95 - d * d)))
      n += live * len; r += rid * len; here += live * len; rides += rid * len
      this.near.push(s); this.sum.push(n); this.ride.push(r)
    }
    this.target = Math.min(this.people.length, Math.round(Math.min(68, here) * this.density))
    this.targetRiders = Math.min(this.riders.length, Math.round(rides * this.density + 0.2))
  }

  private draw(sum: number[]) {
    const total = sum[sum.length - 1]
    if (!total) return null
    const v = this.rnd() * total
    let lo = 0, hi = sum.length - 1
    while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < v) lo = m + 1; else hi = m }
    return this.near[lo]
  }

  private populate(x: number, z: number, roads: Roads, blocked: Blocked, fresh: boolean, dt: number) {
    let on = 0, rides = 0
    const all = fresh ? 1e9 : 95
    for (const p of this.people) {
      if (!p.on) continue
      if (fresh && Math.hypot(p.x - x, p.z - z) > 95) { this.free(p); continue }
      if (Math.hypot(p.x - x, p.z - z) > all) p.leaving = true
      p.fade = near(p.fade, p.leaving ? 0 : 1, dt * 1.4)
      if (p.leaving && p.fade === 0) this.free(p); else on++
    }
    for (const p of this.riders) {
      if (!p.on) continue
      if (Math.hypot(p.x - x, p.z - z) > 105) p.leaving = true
      p.fade = near(p.fade, p.leaving ? 0 : 1, dt * 1.4)
      if (p.leaving && p.fade === 0) p.on = false; else rides++
    }
    // A few tries a frame are enough to keep the street filled; the first time everybody is there at once.
    for (let k = fresh ? this.target * 6 : 3; k > 0 && on < this.target; k--) on += this.arrive(x, z, blocked, fresh, roads)
    for (let k = fresh ? this.targetRiders * 6 : 1; k > 0 && rides < this.targetRiders; k--) rides += this.mount(x, z, blocked, fresh, roads)
    if (on > this.target + 8) { let far: Person | null = null; for (const p of this.people) if (p.on && !p.leaving && p.dist > 60 && (!far || p.dist > far.dist)) far = p; if (far) far.leaving = true }
  }

  /** Nobody may appear in plain sight: only far off, or behind a corner. */
  private unseen(px: number, pz: number, x: number, z: number, blocked: Blocked) {
    const d = Math.hypot(px - x, pz - z)
    if (d > 92) return false
    if (d > 66) return true
    if (d < 32) return false
    for (let i = 1; i < 16; i++) if (blocked(x + ((px - x) * i) / 16, z + ((pz - z) * i) / 16)) return true
    return false
  }
  private spare() { for (const p of this.people) if (!p.on) return p; return null }
  private free(p: Person) {
    p.on = false; p.fade = 0; p.leaving = false
    if (p.mate) { p.mate.mate = null; p.mate.leads = true; p.mate = null }
    if (p.doing === Do.Sit) for (const l of this.seats.values()) for (const s of l) if (s.taken && Math.hypot(s.x - p.x, s.z - p.z) < 0.05) s.taken = false
  }
  private room(x: number, z: number, r: number) { for (const p of this.people) if (p.on && Math.hypot(p.x - x, p.z - z) < r) return false; return Math.hypot(x - this.px, z - this.pz) > r + 0.8 }

  private arrive(x: number, z: number, blocked: Blocked, fresh: boolean, roads: Roads): number {
    const p = this.spare()
    if (!p) return 0
    const now = fresh ? 1 : 0
    // Some of them sit.
    if (this.rnd() < 0.22) for (const l of this.seats.values()) for (const s of l) {
      if (s.taken || this.rnd() < 0.6) continue
      const d = Math.hypot(s.x - x, s.z - z)
      // Seat placements can fall in a building cell, even when the seat itself is visible.
      if (d > 85 || !this.clear2(s.x, s.z, blocked) || !this.room(s.x, s.z, 1.1) || (!fresh && !this.unseen(s.x, s.z, x, z, blocked))) continue
      s.taken = true
      this.begin(p, Do.Sit, s.x, s.z, s.yaw, now)
      p.act.sit = 1; p.act.seat = s.height; p.phone = p.act.phone = !p.act.cup && this.rnd() < 0.3 ? 1 : 0
      return 1
    }
    const s = this.draw(this.sum)
    if (!s) return 0
    const t = this.rnd() * s.len, toB = this.rnd() < 0.5, side = this.rnd() < 0.5 ? 1 : -1, lane = this.rnd()
    const ux = ((s.bx - s.ax) / s.len) * (toB ? 1 : -1), uz = ((s.bz - s.az) / s.len) * (toB ? 1 : -1), o = besides(s, side, lane) * side
    const px = (toB ? s.ax : s.bx) + ux * t - uz * o, pz = (toB ? s.az : s.bz) + uz * t + ux * o
    if (Math.hypot(px - x, pz - z) > 92 || (!fresh && !this.unseen(px, pz, x, z, blocked)) || !this.clear2(px, pz, blocked) || !this.room(px, pz, 1.1)) return 0
    const luck = this.rnd(), h = Math.atan2(ux, -uz)
    p.seg = s; p.toB = toB; p.side = side; p.lane = lane
    if (luck < 0.13) {
      // Two people talking, a step away from the kerb.
      const q = this.two(p)
      const a = this.rnd() * TAU, qx = px + Math.sin(a) * 0.95, qz = pz - Math.cos(a) * 0.95
      if (q && this.clear2(qx, qz, blocked) && this.room(qx, qz, 0.7) && (fresh || this.unseen(qx, qz, x, z, blocked))) {
        this.begin(p, Do.Chat, px, pz, a, now); this.begin(q, Do.Chat, qx, qz, a + Math.PI, now)
        q.seg = s; q.toB = !toB; q.side = -side; q.lane = lane
        p.mate = q; q.mate = p; q.leads = false; p.wait = q.wait = this.between(25, 90)
        return 2
      }
    }
    if (luck < 0.3) {
      this.begin(p, Do.Pause, px, pz, h + side * -Math.PI / 2 + this.between(-0.6, 0.6), now)
      p.wait = this.between(8, 45); this.occupy(p)
      return 1
    }
    this.begin(p, Do.Walk, px, pz, h, now)
    this.plan(p, roads)
    if (luck > 0.84) {
      const q = this.two(p), qx = px - uz * 0.62, qz = pz + ux * 0.62
      if (q && this.clear2(qx, qz, blocked) && this.room(qx, qz, 0.5) && (fresh || this.unseen(qx, qz, x, z, blocked))) {
        this.begin(q, Do.Walk, qx, qz, h, now)
        q.seg = s; q.toB = toB; q.side = side; q.lane = lane; q.mate = p; p.mate = q; q.leads = false; q.pace = p.pace = Math.min(p.pace, 1.25)
        this.plan(q, roads)
        return 2
      }
    }
    return 1
  }
  private two(p: Person) { for (const q of this.people) if (!q.on && q !== p) return q; return null }
  private clear2(x: number, z: number, blocked: Blocked) { return !blocked(x, z) && !blocked(x + GIRTH, z) && !blocked(x - GIRTH, z) && !blocked(x, z + GIRTH) && !blocked(x, z - GIRTH) }

  private begin(p: Person, doing: Do, x: number, z: number, heading: number, fade: number) {
    p.on = true; p.life++; p.leaving = false; p.fade = fade; p.doing = doing; p.x = x; p.z = z; p.heading = p.face = heading; p.vx = p.vz = p.speed = 0
    p.y = doing === Do.Sit ? 0 : land.at(x, z)
    p.mate = null; p.leads = true; p.wait = 0; p.offOf = null; p.veer = p.veerFor = p.stuck = p.turned = p.lean = 0
    p.phone = p.pockets = p.talk = 0
    const a = p.act; a.phone = a.pockets = a.talk = a.sit = a.ride = a.look = a.nod = 0
    a.swing = this.between(0.6, 1.25); a.stoop = 0; a.sway = this.between(0.7, 1.35); p.steps.quick = this.between(0.94, 1.06)
    p.pace = this.between(1.12, 1.55); p.scale = this.between(0.965, 1.035)
    this.pick(p, doing)
    p.steps.reset(x, z, heading, this.rnd())
    if (doing === Do.Walk) { p.vx = Math.sin(heading) * p.pace; p.vz = -Math.cos(heading) * p.pace; p.speed = p.pace; p.steps.going = 1; if (!p.act.cup && this.rnd() < 0.08) p.phone = 1; else if (this.rnd() < 0.08) p.pockets = 1 }
    if (doing === Do.Chat) { p.talk = this.rnd() < 0.7 ? 1 : 0; if (this.rnd() < 0.3) p.pockets = 1 }
  }
  /** Something to do while standing about. */
  private occupy(p: Person) { const r = this.rnd(); p.phone = r < 0.5 && !p.act.cup ? 1 : 0; p.pockets = r > 0.5 && r < 0.75 ? 1 : 0 }

  /** Choose where to go after this stretch and where to turn. */
  private plan(p: Person, roads: Roads) {
    const s = p.seg!, ex = p.toB ? s.bx : s.ax, ez = p.toB ? s.bz : s.az, k = p.toB ? 1 : -1, ux = ((s.bx - s.ax) / s.len) * k, uz = ((s.bz - s.az) / s.len) * k
    const riding = p.doing === Do.Ride
    let best: Seg | null = null, bestB = true, most = 0
    for (const e of roads.exits(ex, ez, s)) {
      const c = e.seg.cls, may = riding ? RIDDEN[c] : LIVELY[c]
      if (!may || e.seg.len < 0.6) continue
      const q = e.toB ? 1 : -1, vx = ((e.seg.bx - e.seg.ax) / e.seg.len) * q, vz = ((e.seg.bz - e.seg.az) / e.seg.len) * q
      const dot = ux * vx + uz * vz, right = ux * vz - uz * vx // positive: turns right
      if (dot < -0.85) continue
      // Straight on is likely, round the own corner too, across the street less so.
      const w = (dot > 0.8 ? 1 : right * p.side > 0 ? 0.55 : 0.16) * (0.35 + Math.min(1, may * 12)) * this.between(0.2, 1)
      if (w > most) { most = w; best = e.seg; bestB = e.toB }
    }
    if (!best) { best = s; bestB = !p.toB }
    p.next = best; p.nextB = bestB
    const o = riding ? this.track(s) : besides(s, p.side, p.lane) * p.side
    if (best === s) { p.cx = ex - uz * o - ux * 0.6; p.cz = ez + ux * o - uz * 0.6; return }
    const q = bestB ? 1 : -1, vx = ((best.bx - best.ax) / best.len) * q, vz = ((best.bz - best.az) / best.len) * q, o2 = riding ? this.track(best) : besides(best, p.side, p.lane) * p.side
    const ax = ex - uz * o, az = ez + ux * o, bx = ex - vz * o2, bz = ez + vx * o2, cross = ux * vz - uz * vx
    if (Math.abs(cross) > 0.3) { const t = clamp(((bx - ax) * vz - (bz - az) * vx) / cross, -14, 14); p.cx = ax + ux * t; p.cz = az + uz * t } else { p.cx = (ax + bx) / 2; p.cz = (az + bz) / 2 }
  }
  private track(s: Seg) { const k = this.left ? -1 : 1; return k * (s.cls === Cls.Cycleway ? Math.min(0.6, s.w / 4) : Math.max(0.5, s.w / 2 - 1)) }

  /**
   * The free line for the next metres: the one nearest to the usual one that passes solid things, walls and whoever stands
   * or comes the other way. Everybody chooses early and keeps the choice, so two people pass without a dance. `tight` is
   * set when there is none.
   */
  private line(p: Person, s: Seg, ux: number, uz: number, sx: number, sz: number, along: number, end: number, base: number, look: number, body: number) {
    if (p.offOf !== s) { p.offOf = s; p.off = clamp((p.x - sx) * -uz + (p.z - sz) * ux, base - 1.5, base + 1.5) }
    else if ((this.tick + p.id) % 3) { tight = p.tight; return p.off } // looking up every third step is enough
    const riding = p.doing === Do.Ride, to = Math.min(look, end - along + 1.5)
    let n = 0
    tight = false
    this.gather(p.x + ux * to * 0.5, p.z + uz * to * 0.5, to * 0.5 + 4)
    for (const b of close) {
      const dx = b.x - sx, dz = b.z - sz, t = dx * ux + dz * uz, l = dx * -uz + dz * ux, a0 = Math.abs(ux * b.cos - uz * b.sin), a1 = Math.abs(ux * b.sin + uz * b.cos), et = b.half[0] * a0 + b.half[1] * a1, el = b.half[0] * a1 + b.half[1] * a0
      if (t + et < along - 0.35 || t - et > along + to || Math.abs(l - base) > el + 4) continue
      lo[n] = l - el - body; hi[n++] = l + el + body
    }
    const wide = riding ? 1 : 0.56
    for (const list of riding ? [this.riders, this.people] : [this.people, this.riders]) for (const q of list) {
      if (!q.on || q === p || q === p.mate) continue
      const dx = q.x - sx, dz = q.z - sz, t = dx * ux + dz * uz - along
      if (t < 0.1 || t > to) continue
      const v = q.vx * ux + q.vz * uz
      // Whoever goes the same way as fast needs no way round.
      if (v > p.pace * 0.75 || (v > 0.3 && t > 2.5)) continue
      const l = dx * -uz + dz * ux, r = wide + (q.doing === Do.Ride ? 0.4 : 0)
      if (Math.abs(l - base) > 3) continue
      lo[n] = l - r; hi[n++] = l + r
    }
    { const dx = this.px - sx, dz = this.pz - sz, t = dx * ux + dz * uz - along; if (t > 0 && t < to) { const l = dx * -uz + dz * ux; lo[n] = l - 0.85; hi[n++] = l + 0.85 } }
    // Cars that come past while they are on this stretch take their strip of the road, from behind as well.
    const mine = Math.max(0.5, p.speed)
    for (const c of this.cars) {
      if (!c.on || c.speed < 0.4) continue
      const dx = c.x - sx, dz = c.z - sz, t = dx * ux + dz * uz - along, l = dx * -uz + dz * ux
      if (Math.abs(t) > 45 || Math.abs(l - base) > 7) continue
      const v = c.speed * (Math.sin(c.heading) * ux - Math.cos(c.heading) * uz) - mine, when = -t / (Math.abs(v) < 0.3 ? 0.3 : v), late = (c.long / 2 + 1.5) / Math.max(0.5, Math.abs(v))
      if (when < -late || when > 4 + late) continue
      const r = c.wide / 2 + (riding ? 0.65 : 0.5); lo[n] = l - r; hi[n++] = l + r
    }
    const road = open(s.cls) || riding ? 0 : s.w / 2 + 0.15
    let best = NaN, least = 1e9
    for (let k = -2; k < n * 2; k++) {
      const c = k === -2 ? base : k === -1 ? p.off : k % 2 ? hi[k >> 1] + 0.01 : lo[k >> 1] - 0.01
      let ok = true
      for (let i = 0; i < n && ok; i++) ok = c <= lo[i] || c >= hi[i]
      if (!ok) continue
      let cost = Math.abs(c - base) + 0.55 * Math.abs(c - p.off) - (c > base ? 0.06 : 0)
      if (Math.abs(c) < road || c * base < 0 && road) cost += 2.5
      if (cost >= least) continue
      for (let t = 0.6; t <= Math.min(to, 3.6) && ok; t += 1) { const e = c + Math.sign(c) * GIRTH; ok = !this.walls(sx + ux * (along + t) - uz * e, sz + uz * (along + t) + ux * e) && !this.walls(sx + ux * (along + t) - uz * (c - Math.sign(c) * GIRTH), sz + uz * (along + t) + ux * (c - Math.sign(c) * GIRTH)) }
      if (ok) { best = c; least = cost }
    }
    if (best === best) p.off = best; else { tight = true; if (riding && Math.abs(p.off - base) > 0.4 && !this.solidAt(p.x + ux * 2.2 - uz * (base - p.off), p.z + uz * 2.2 + ux * (base - p.off), 0.4)) p.off = base }
    p.tight = tight
    return p.off
  }

  /** Point to walk to: a little ahead on the own line, never past the corner. Result in tx, tz. */
  private lead(p: Person, ahead: number, roads: Roads) {
    for (let k = 0; k < 3; k++) {
      const s = p.seg!, d = p.toB ? 1 : -1, ux = ((s.bx - s.ax) / s.len) * d, uz = ((s.bz - s.az) / s.len) * d, sx = p.toB ? s.ax : s.bx, sz = p.toB ? s.az : s.bz
      const along = (p.x - sx) * ux + (p.z - sz) * uz, end = (p.cx - sx) * ux + (p.cz - sz) * uz
      if (along > end - 0.5 || Math.hypot(p.cx - p.x, p.cz - p.z) < 0.6) {
        if (p.next === s && p.doing !== Do.Ride) p.side = -p.side // same pavement, other way
        p.seg = p.next; p.toB = p.nextB
        this.plan(p, roads)
        continue
      }
      const riding = p.doing === Do.Ride, usual = riding ? this.track(s) : besides(s, p.side, p.lane) * p.side, o = this.line(p, s, ux, uz, sx, sz, along, end, usual, riding ? 11 : 6, riding ? 0.5 : BODY)
      const t = along + ahead
      if (t >= end) { tx = p.cx - uz * (o - usual); tz = p.cz + ux * (o - usual) } else { tx = sx + ux * t - uz * o; tz = sz + uz * t + ux * o }
      return
    }
    tx = p.cx; tz = p.cz
  }

  private step(p: Person, dt: number, x: number, z: number, roads: Roads) {
    const a = p.act, g = Math.min(1, dt * 3.5)
    p.dist = Math.hypot(p.x - x, p.z - z)
    a.phone += (p.phone - a.phone) * g; a.pockets += (p.pockets - a.pockets) * g; a.talk += (p.talk - a.talk) * g
    this.glance(p, dt, x, z)
    if (p.doing === Do.Sit) return
    let wx = 0, wz = 0
    if (p.doing === Do.Walk) {
      if (!p.leads && p.mate) {
        // Beside the other one, on the side away from the street.
        const m = p.mate, h = m.heading; tx = m.x + Math.cos(h) * 0.62 * p.side + Math.sin(h) * 0.9; tz = m.z + Math.sin(h) * 0.62 * p.side - Math.cos(h) * 0.9
        // No room for two: one behind the other.
        this.gather(tx, tz, 5)
        if (this.solidAt(tx, tz, BODY) || this.walls(tx + Math.cos(h) * GIRTH * p.side, tz + Math.sin(h) * GIRTH * p.side) || this.solidAt((tx + p.x) / 2, (tz + p.z) / 2, 0.22)) { tx = m.x - Math.sin(h) * 0.75; tz = m.z + Math.cos(h) * 0.75 }
        p.seg = m.seg; p.toB = m.toB; p.next = m.next; p.nextB = m.nextB; p.cx = m.cx; p.cz = m.cz
        const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1, v = clamp(m.speed + (d - 0.9) * 1.2, 0, 2.2)
        wx = (dx / d) * v; wz = (dz / d) * v
      } else {
        this.lead(p, 1.6 + p.pace * 0.5, roads)
        const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1, v = p.pace * (p.phone ? 0.8 : 1) * this.hurry(p, dx / d, dz / d) * (tight ? this.yields(p) : 1)
        wx = (dx / d) * v; wz = (dz / d) * v
        if (!p.mate && p.pace < 2 && this.rnd() < dt * 0.006 && this.offRoad(p)) { p.doing = Do.Pause; p.wait = this.between(6, 20); p.face = p.heading + this.between(-0.9, 0.9); this.occupy(p) }
      }
    } else if ((p.wait -= dt) < 0) {
      const m = p.mate
      p.doing = Do.Walk; p.phone = p.pockets = p.talk = 0; p.mate = null
      this.plan(p, roads)
      if (m) { m.mate = null; m.leads = true; m.wait = Math.min(m.wait, this.between(0.5, 3)) }
    }
    const still = p.doing !== Do.Walk
    this.avoid(p, x, z, still)
    wx += ax; wz += az
    // Look for walls a step ahead and go round them.
    const w = Math.hypot(wx, wz)
    p.veerFor -= dt
    if (w > 0.1) {
      const probe = 0.9
      if (this.walls(p.x + (wx / w) * probe, p.z + (wz / w) * probe)) {
        const pick = p.veerFor > 0 ? p.veer : this.rnd() < 0.5 ? 1 : -1
        let found = false
        for (let k = 1; k <= 4 && !found; k++) for (const s of k % 2 ? ONE : TWO) {
          const t = s * pick * k * 0.45, c = Math.cos(t), n = Math.sin(t), qx = (wx * c - wz * n) / w, qz = (wx * n + wz * c) / w
          if (!this.walls(p.x + qx * probe, p.z + qz * probe)) { wx = qx * w * 0.85; wz = qz * w * 0.85; p.veer = s * pick; p.veerFor = 1.2; found = true; break }
        }
        if (!found) { wx = wz = 0; p.stuck += dt * 2 }
      }
    }
    const grip = Math.min(1, dt * (still ? 5 : 3.2))
    p.vx += (wx - p.vx) * grip; p.vz += (wz - p.vz) * grip
    this.move(p, dt, x, z)
    // Getting nowhere: turn round; if that does not help, stand there for a while.
    if (!still && p.leads) {
      p.stuck = p.speed < p.pace * 0.3 ? p.stuck + dt : Math.max(0, p.stuck - dt)
      if (p.stuck > 2.2 && p.seg) {
        p.stuck = 0
        if (++p.turned > 2 && this.offRoad(p)) { p.turned = 0; p.doing = Do.Pause; p.wait = this.between(5, 15); p.face = p.heading; this.occupy(p); if (p.dist > 40) p.leaving = true } else { p.toB = !p.toB; p.side = -p.side; this.plan(p, roads) }
      }
    }
    const face = p.speed > 0.25 && !(still && p.speed < 0.6) ? Math.atan2(p.vx, -p.vz) : still ? (p.mate ? Math.atan2(p.mate.x - p.x, -(p.mate.z - p.z)) : p.face) : p.heading
    const d = wrap(face - p.heading)
    p.heading += clamp(d, -dt * 3.4, dt * 3.4) * Math.min(1, 0.35 + Math.abs(d))
    p.steps.update(dt, p.x, p.z, p.heading, p.vx, p.vz)
  }

  /** Nobody walks into the path of a car: wait before it, or get across if already in it. 0 stands, above 1 hurries. */
  private hurry(p: Person, ux: number, uz: number) {
    let k = 1
    for (const c of this.cars) {
      if (!c.on || c.speed < 0.4) continue
      const dx = p.x - c.x, dz = p.z - c.z
      if (dx * dx + dz * dz > 1600) continue
      const sn = Math.sin(c.heading), cs = Math.cos(c.heading), f0 = dx * sn - dz * cs, s0 = dx * cs + dz * sn, vf = p.pace * (ux * sn - uz * cs) - c.speed, vs = p.pace * (ux * cs + uz * sn), L = c.long / 2 + 0.9, W = c.wide / 2 + 0.55
      for (let t = 0.2; t < 3.2; t += 0.3) if (Math.abs(f0 + vf * t) < L && Math.abs(s0 + vs * t) < W) { if (Math.abs(s0) < W) k = Math.max(k, 1.5); else if (k <= 1) k = 0; break }
    }
    return k
  }
  /** Nobody stops to look at the phone on the carriageway. */
  private offRoad(p: Person) { const s = p.seg!; return open(s.cls) || Math.abs(((p.x - s.ax) * -(s.bz - s.az) + (p.z - s.az) * (s.bx - s.ax)) / s.len) > s.w / 2 + 0.25 }
  /** A gap for one: whoever has the lower number goes first, the other one waits. */
  private yields(p: Person) {
    const fx = Math.sin(p.heading), fz = -Math.cos(p.heading)
    for (const q of this.people) { if (!q.on || q === p || q === p.mate) continue; const dx = q.x - p.x, dz = q.z - p.z, f = dx * fx + dz * fz; if (f > 0 && f < 3.2 && Math.abs(dx * fz - dz * fx) < 0.9 && q.id < p.id && q.doing === Do.Walk) return 0 }
    return 0.6
  }

  /** Now and then a look around, at the other one, or at whoever comes past. */
  private glance(p: Person, dt: number, x: number, z: number) {
    if ((p.glanceFor -= dt) < 0) {
      p.glanceFor = this.between(1.2, 5)
      const r = this.rnd(), to = wrap(Math.atan2(x - p.x, -(z - p.z)) - p.heading)
      p.glance = p.mate && r < 0.7 ? wrap(Math.atan2(p.mate.x - p.x, -(p.mate.z - p.z)) - p.heading) : p.dist < 7 && r < 0.35 && Math.abs(to) < 1.2 ? to : r < 0.75 ? 0 : this.between(-0.7, 0.7)
    }
    const look = p.phone ? 0 : clamp(p.glance, -0.95, 0.95), g = Math.min(1, dt * 3.2)
    p.act.look += (look - p.act.look) * g
    p.act.nod += ((p.phone ? 0.42 : 0) - p.act.nod) * g
  }

  /** Make way: for each other to the right, for you wherever there is room. Result in ax, az. */
  private avoid(p: Person, x: number, z: number, still: boolean) {
    ax = az = 0
    for (const q of this.people) {
      if (!q.on || q === p || q === p.mate) continue
      const dx = q.x - p.x, dz = q.z - p.z
      if (dx > 4 || dx < -4 || dz > 4 || dz < -4) continue
      push(p, dx, dz, q.vx, q.vz, 0.72, 2.2, still ? 0.25 : 0.8)
    }
    for (const q of this.riders) if (q.on) { const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz < 64) push(p, dx, dz, q.vx, q.vz, 1.1, 1.6, 1.3) }
    const dx = x - p.x, dz = z - p.z
    if (dx * dx + dz * dz < 400) push(p, dx, dz, this.pvx, this.pvz, 1.15, 2.4, 1.9)
  }

  /** Take the step, unless a wall, a thing, somebody else or you are in the way. */
  private move(p: Person, dt: number, x: number, z: number) {
    const riding = p.doing === Do.Ride, body = riding ? 0.34 : 0.2
    let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt
    if (this.wall(nx, nz, p.vx, p.vz)) {
      if (!this.wall(nx, p.z, p.vx, 0)) { nz = p.z; p.vz *= 0.5 } else if (!this.wall(p.x, nz, 0, p.vz)) { nx = p.x; p.vx *= 0.5 } else { nx = p.x; nz = p.z; p.vx = p.vz = 0 }
    }
    // You are not walked through: they give ground, a step at a time.
    const room = riding ? 1 : YOURS
    { const dx = nx - x, dz = nz - z, d = Math.hypot(dx, dz) || 1e-3; if (d < room) { const k = Math.min(room - d, dt * 2.4) / d; nx += dx * k; nz += dz * k } }
    this.gather(nx, nz, 4.5)
    // Cars are as solid as anything else.
    for (const b of this.hulls) if (Math.abs(nx - b.x) < 9 && Math.abs(nz - b.z) < 9) close.push(b)
    // Along the side of things instead of through them
    for (const b of close) {
      const dx = nx - b.x, dz = nz - b.z, a = dx * b.cos - dz * b.sin, c = dx * b.sin + dz * b.cos, ea = b.half[0] + body - Math.abs(a), ec = b.half[1] + body - Math.abs(c)
      if (ea <= 0 || ec <= 0) continue
      if (ea < ec) { const k = ea * (a < 0 ? -1 : 1); nx += b.cos * k; nz -= b.sin * k } else { const k = ec * (c < 0 ? -1 : 1); nx += b.sin * k; nz += b.cos * k }
    }
    // Shoulders touch at most; nobody stands inside somebody else.
    for (const list of riding ? BOTH(this.people, this.riders) : BOTH(this.people, NOBODY)) for (const q of list) {
      if (!q.on || q === p) continue
      const ex = nx - q.x, ez = nz - q.z, e = Math.hypot(ex, ez), apart = riding || q.doing === Do.Ride ? 0.7 : APART
      if (e > apart || e < 1e-3) continue
      const k = Math.min(apart - e, dt * 0.9) / e; nx += ex * k; nz += ez * k
    }
    const far = (Math.hypot(p.vx, p.vz) + 0.3) * dt, way0 = Math.hypot(nx - p.x, nz - p.z)
    if (way0 > far) { nx = p.x + ((nx - p.x) * far) / way0; nz = p.z + ((nz - p.z) * far) / way0 }
    if (!this.fits(p, nx, nz, body - 0.03)) { nx = p.x; nz = p.z; p.vx *= 0.6; p.vz *= 0.6 }
    if (dt > 0) p.speed += (Math.min(6.5, Math.hypot(nx - p.x, nz - p.z) / dt) - p.speed) * Math.min(1, dt * 12)
    const way = Math.hypot(nx - p.x, nz - p.z), ride = p.doing === Do.Ride ? 0.55 : 0, fx = Math.sin(p.heading) * ride, fz = -Math.cos(p.heading) * ride
    // Level with the street half a metre after the kerb; a bicycle has one wheel up and one down on the way.
    p.y += ((ride ? (land.at(nx + fx, nz + fz) + land.at(nx - fx, nz - fz)) / 2 : land.at(nx, nz)) - p.y) * (1 - Math.exp(-way / 0.17 - dt * 0.8))
    p.x = nx; p.z = nz
  }
  private wall(x: number, z: number, vx: number, vz: number) { const v = Math.hypot(vx, vz); return this.walls(x, z) || (v > 0.05 && this.walls(x + (vx / v) * GIRTH, z + (vz / v) * GIRTH)) }
  /** Is a place at least as free as the one they are at? Whoever got into something may only get out of it. Uses `close`. */
  private fits(p: Person, x: number, z: number, body: number) {
    if (this.walls(x, z) && !this.walls(p.x, p.z)) return false
    if (this.solidAt(x, z, body) && !this.solidAt(p.x, p.z, body)) return false
    for (const q of this.people) if (q.on && q !== p) { const e = Math.hypot(x - q.x, z - q.z); if (e < 0.42 && e < Math.hypot(p.x - q.x, p.z - q.z)) return false }
    return true
  }

  /* ---------------------------------------------------------------- cyclists */
  private mount(x: number, z: number, blocked: Blocked, fresh: boolean, roads: Roads) {
    let p: Person | null = null
    for (const q of this.riders) if (!q.on) { p = q; break }
    const s = this.draw(this.ride)
    if (!p || !s || s.len < 4 || !(RIDDEN[s.cls] ?? 0)) return 0
    const t = this.rnd() * s.len, toB = s.oneway > 0 ? true : s.oneway < 0 ? false : this.rnd() < 0.5, k = toB ? 1 : -1, ux = ((s.bx - s.ax) / s.len) * k, uz = ((s.bz - s.az) / s.len) * k, o = this.track(s)
    const px = (toB ? s.ax : s.bx) + ux * t - uz * o, pz = (toB ? s.az : s.bz) + uz * t + ux * o
    if (blocked(px, pz) || !this.room(px, pz, 1.2) || this.riders.some((q) => q.on && Math.hypot(q.x - px, q.z - pz) < 1.2) || Math.hypot(px - x, pz - z) < 6 || (!fresh && !this.unseen(px, pz, x, z, blocked))) return 0
    this.begin(p, Do.Ride, px, pz, Math.atan2(ux, -uz), fresh ? 1 : 0)
    p.pace = this.between(3.6, 5.6); p.speed = p.pace; p.vx = ux * p.pace; p.vz = uz * p.pace; p.act.ride = 1; p.act.crank = this.rnd() * TAU; p.side = this.left ? -1 : 1
    p.seg = s; p.toB = toB
    this.plan(p, roads)
    return 1
  }

  private roll(p: Person, dt: number, x: number, z: number, roads: Roads) {
    p.dist = Math.hypot(p.x - x, p.z - z)
    this.glance(p, dt, x, z)
    this.lead(p, 2.6 + p.speed * 0.5, roads)
    let v = p.pace
    const fx = Math.sin(p.heading), fz = -Math.cos(p.heading)
    // Brake for whoever is in front, sharp corners included.
    const slow = (qx: number, qz: number, r: number) => { const dx = qx - p.x, dz = qz - p.z, f = dx * fx + dz * fz, s = Math.abs(dx * fz - dz * fx); if (f > 0 && f < 9 && s < r) v = Math.min(v, Math.max(0, (f - 1.6) * 0.8)) }
    // No way round: stop short of whatever is there and wait until the road is free.
    if (tight) { this.gather(p.x + fx * 2, p.z + fz * 2, 5); v = this.solidAt(p.x + fx * 1.3, p.z + fz * 1.3, 0.5) ? 0 : this.solidAt(p.x + fx * 3, p.z + fz * 3, 0.6) ? Math.min(v, 1) : Math.min(v, 2) }
    if (this.hurry(p, fx, fz) === 0) v = 0
    slow(x, z, 1); for (const q of this.people) if (q.on) slow(q.x, q.z, 0.8); for (const q of this.riders) if (q.on && q !== p) slow(q.x, q.z, 0.8)
    ax = az = 0
    push(p, x - p.x, z - p.z, this.pvx, this.pvz, 1.5, 2.2, 1.6)
    const dx = tx - p.x + ax * 1.5, dz = tz - p.z + az * 1.5, d = wrap(Math.atan2(dx, -dz) - p.heading)
    v = Math.min(v, p.pace * (1 - 0.6 * Math.min(1, Math.abs(d) / 1.2)))
    if (this.walls(p.x + fx * 1.6, p.z + fz * 1.6)) v = Math.min(v, 1)
    let u = Math.hypot(p.vx, p.vz); u += clamp(v - u, -3.5 * dt, 1.1 * dt)
    const rate = clamp(d * 2.2, -1.6, 1.6) * Math.min(1, u / 1.2)
    p.heading += rate * dt
    p.lean += (Math.atan2(rate * u, 9.81) - p.lean) * Math.min(1, dt * 4)
    p.vx = Math.sin(p.heading) * u; p.vz = -Math.cos(p.heading) * u
    this.move(p, dt, x, z)
    // Pedal most of the time, coast when braking.
    if (v > 0.6 * p.pace) p.act.crank = (p.act.crank + dt * TAU * (0.45 + p.speed * 0.14)) % TAU
    p.stuck = p.speed < 0.4 ? p.stuck + dt : 0
    if (p.stuck > 9) { if (p.dist > 30) p.leaving = true; else { p.toB = !p.toB; this.plan(p, roads); p.stuck = 0; p.heading += Math.PI * Math.min(1, dt) } }
  }
}
const ONE = [1, -1] as const, TWO = [-1, 1] as const

const NOBODY: Person[] = [], pair: [Person[], Person[]] = [NOBODY, NOBODY]
const BOTH = (a: Person[], b: Person[]) => { pair[0] = a; pair[1] = b; return pair }
/** Room a walker keeps to solid things when choosing a line */
const BODY = 0.36
const CELL = 6, cellOf = (i: number, j: number) => (i + 32768) * 65536 + j + 32768
const close: Bulk[] = [], lo: number[] = [], hi: number[] = []
let tx = 0, tz = 0, ax = 0, az = 0, tight = false
/** Step aside for something at dx, dz moving with v: if the two would pass closer than r within t seconds, drift sideways. */
function push(p: Person, dx: number, dz: number, vx: number, vz: number, r: number, t: number, force: number) {
  const d = Math.hypot(dx, dz) || 1e-3, rx = vx - p.vx, rz = vz - p.vz, vv = rx * rx + rz * rz
  if (vv > 0.04) {
    const when = -(dx * rx + dz * rz) / vv
    if (when > 0 && when < t) {
      const mx = dx + rx * when, mz = dz + rz * when, miss = Math.hypot(mx, mz)
      if (miss < r) {
        // Sideways to the line of approach; if it is dead on, to the right.
        const l = Math.sqrt(vv), sx = -rz / l, sz = rx / l, s = mx * sx + mz * sz, side = Math.abs(s) < 0.08 ? (sx * Math.cos(p.heading) + sz * Math.sin(p.heading) > 0 ? 1 : -1) : s > 0 ? -1 : 1
        const g = force * (1 - miss / r) * (1 - 0.6 * (when / t)) * 1.5
        ax += sx * side * g; az += sz * side * g
      }
    }
  }
  if (d < r * 0.95) { const g = force * 1.4 * (1 - d / (r * 0.95)); ax -= (dx / d) * g; az -= (dz / d) * g }
}
