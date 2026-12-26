import * as THREE from 'three'
import type { VehicleId } from '../meshes/ids'
import { headingPhase, signalAt } from '../meshes/street'
import { built, chassis, coat, setPlates, shapeFor, variants, vehicle } from '../meshes/vehicles'
import { driveVertex, rollingDepth, rollingGeometry, scriptedCar, seatPlan, steering } from '../meshes/vehicles/motion'
import { wrapPi } from '../geo'
import { land } from './land'
import type { Country } from './looks/types'
import { env } from './materials'
import { choose } from './place'
import { headingOf, type Exit, type Roads, type Seg } from './roads'
import { Cls } from './types'

/** Usual speed by class of road, m/s */
const PACE: Partial<Record<Cls, number>> = { [Cls.Motorway]: 24, [Cls.Trunk]: 15, [Cls.Primary]: 12.5, [Cls.Secondary]: 12, [Cls.Tertiary]: 10.5, [Cls.Minor]: 7.5 }
const REACH = 190

interface P { x: number; z: number; s: number; seg: Seg }
interface Car {
  occupants?: THREE.Vector4
  on: boolean; id: VehicleId; shape: number; seed: number; paint: THREE.Color; long: number; wide: number; wheelbase: number
  path: P[]; s: number; off: number; stuck: number; patient: number
  /** How far along its way something stands that was not there when the way was chosen */ block: number
  /** Where it will be: x, z every 2 m along its own line */ ahead: Float32Array
  x: number; z: number; /** height of the road under it */ y: number; heading: number; speed: number; travel: number; brake: number; steer: number
}
/** Somebody a driver should not run into. */
export interface Body { x: number; z: number }
export interface Obstacle { x: number; z: number; cos: number; sin: number; half: [number, number] }
export type Solid = (x: number, z: number) => boolean
export type Bulky = (x: number, z: number, r: number) => Iterable<Obstacle>

/** What drives through the streets but does not park in them, with its share next to `street.vehicles`. */
const DRIVES: Partial<Record<string, [VehicleId, number][]>> = { gb: [['bus-gb', 1.2]], us: [['bus-us', 0.7], ['school-bus-us', 0.3], ['delivery-us', 0.6]] }
const BUS: [VehicleId, number][] = [['bus-city', 0.8]]

/** Additional powered road vehicles that use the traffic rig but have no car/coach spec. */
const extraChassis: Partial<Record<VehicleId, { length: number; width: number; axles: number[]; r: number }>> = {
  'truck-box': { length: 6.5, width: 2.35, axles: [-1.99, 1.62], r: 0.385 },
  'tuktuk-in': { length: 2.76, width: 1.46, axles: [-1, 0.62], r: 0.205 },
  'tuktuk-th': { length: 3.02, width: 1.56, axles: [-1.18, 0.85], r: 0.245 },
}
const trafficSpec = (id: VehicleId, shape = 0) => chassis(id, shape) ?? extraChassis[id]

/** Shared by traffic and the film director. */
const moving = coat.clone()
moving.defines = { ...coat.defines, MOVING: '' }
moving.onBeforeCompile = (s, gl) => {
  coat.onBeforeCompile(s, gl)
  s.vertexShader = driveVertex(s.vertexShader)
}
moving.customProgramCacheKey = () => 'coat-moving'

/** What headlamps throw on the road. */
const beam = new THREE.ShaderMaterial({
  uniforms: { uNight: env.uNight }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
  vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uNight; varying vec2 vAt;
    void main() {
      vec2 p = vec2(abs(vAt.x - .5) * 2., vAt.y); float wide = .28 + p.y * .7;
      float k = smoothstep(wide, wide * .25, p.x) * smoothstep(0., .12, p.y) * pow(1. - p.y, 1.6);
      gl_FragColor = vec4(vec3(1., .93, .8) * k * uNight * .16, 1.);
    }`,
})

interface Kind { lods: (THREE.InstancedMesh | undefined)[]; upTo: number[] }

/** Is something of this radius and height at x, z behind houses? */
export type Hidden = (x: number, z: number, radius: number, top: number) => boolean

/** How many points of its way a car looks at, 2 m apart; and how much earlier or later somebody else may be there */
const AHEAD = 20, LATE = [-0.7, 0, 0.7]

/** Cars that drive about: they keep their lane, stop at red lights and for whoever is in front of them. */
export class Traffic {
  readonly group = new THREE.Group()
  /** Everybody else in the street looks at them. */
  cars: Car[] = []
  private kinds = new Map<string, Kind>()
  private country?: Country
  private left = false
  private beams: THREE.InstancedMesh
  private signals: { x: number; z: number; yaw: number }[] = []
  private looked = 0; private asked = 0; private born = 0; private made = 0
  private checked = new Map<string, boolean>()
  private roadVersion = -1
  /** How many cars are about, at most */
  count = 8

  constructor(readonly most = 14) {
    this.beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.5, 15).rotateX(-Math.PI / 2).translate(0, 0.02, -9.3), beam, most)
    this.beams.frustumCulled = false; this.beams.renderOrder = 30
    this.group.add(this.beams)
  }

  /** A scripted car has its own motion without joining the automatic traffic simulation. */
  rig(g: THREE.BufferGeometry, seed: number, driver?: boolean, passengers?: number) {
    const rig = scriptedCar(g, seed, driver, passengers)
    if (rig) return { ...rig, material: moving, depth: rollingDepth }
  }

  setPlace(country: Country, left: boolean, at?: { lat: number; lon: number }) {
    // Before anything is built: number plates, and the side the steering wheel is on.
    setPlates(country.code, at, left)
    if (country.code !== this.country?.code || left !== this.left) { for (const k of this.kinds.values()) for (const m of k.lods) if (m) { this.group.remove(m); m.geometry.deleteAttribute('hub'); m.dispose() } this.kinds.clear() }
    this.country = country; this.left = left; this.cars = []
  }

  /** The mesh for this distance. A nearer version that still has to be built waits for its turn: one a second. */
  private mesh(id: VehicleId, shape: number, d: number, time: number) {
    const key = `${id}/${shape}`, v = vehicle(id, shape)
    let k = this.kinds.get(key)
    if (!k) this.kinds.set(key, (k = { lods: [], upTo: [v.midAt ?? 14, v.swap, 1e9] }))
    let level = k.upTo.findIndex((u) => d < u)
    const names = ['near', 'mid', 'far'] as const
    while (level < 2 && !k.lods[level] && !built(id, shape, names[level]) && time < this.made + 1 && time > this.made) level++
    if (!k.lods[level]) {
      if (!built(id, shape, names[level])) this.made = time
      const m = new THREE.InstancedMesh(rollingGeometry(v[names[level]] ?? v.far, this.most).geometry, moving, this.most)
      m.customDepthMaterial = rollingDepth
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.most * 3), 3)
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      m.frustumCulled = false; m.renderOrder = 20; m.castShadow = m.receiveShadow = true; m.count = 0
      this.group.add(m); k.lods[level] = m
    }
    return k.lods[level]!
  }

  /** Is a car standing or driving here? */
  hits = (x: number, z: number) => {
    for (const c of this.cars) if (c.on) {
      const dx = x - c.x, dz = z - c.z
      if (dx * dx + dz * dz > 49) continue
      const sn = Math.sin(c.heading), cs = Math.cos(c.heading)
      if (Math.abs(dx * sn - dz * cs) < c.long / 2 && Math.abs(dx * cs + dz * sn) < c.wide / 2 + 0.05) return true
    }
    return false
  }

  /** May a car use this way in this direction? */
  private static open = (e: Exit) => e.seg.cls <= Cls.Minor && (e.toB ? e.seg.oneway >= 0 : e.seg.oneway <= 0)

  /** Can a car come or go here without anybody noticing: behind houses, or as a speck down the road? */
  private unnoticed(x: number, z: number, px: number, pz: number, hidden: Hidden) { const d = Math.hypot(px - x, pz - z); return d > REACH * 0.8 || (d > 25 && hidden(px, pz, 4.5, 3.2)) }

  /** `anywhere`: nobody is looking yet, so only right around the viewer has to stay free. */
  private key(c: Car) { return c.path.slice(-4).map((p) => `${p.x},${p.z}`).join('/') + `/${c.off}/${c.wide}/${c.long}` }
  /** How far to each side of a point of the way the corners are rounded off */
  private round(c: Car) { return Math.max(1, c.long / 5) * 5 }
  private clearPath(c: Car, solid?: Solid, bulky?: Bulky) {
    const end = c.path[c.path.length - 1].s, prev = c.path[c.path.length - 2], key = this.key(c), cached = this.checked.get(key)
    if (cached !== undefined) return cached
    const begin = Math.max(c.s, prev.s - c.long - 5), clear = !this.tight(c, begin, end - this.round(c)) && this.blocked(c, begin, end, solid, bulky) === Infinity
    this.checked.set(key, clear)
    return clear
  }
  /** Would the car have to turn on the spot? The lane on the inside of a sharp corner folds back on itself. */
  private tight(c: Car, from: number, to: number) {
    let p = this.lanePoint(c, from), h = this.heading(c, from)
    for (let s = from + 0.5; s <= to; s += 0.5) {
      const q = this.lanePoint(c, s), g = this.heading(c, s), turn = Math.abs(wrapPi(g - h))
      if (turn > 0.03 && Math.hypot(q.x - p.x, q.z - p.z) < turn * 2.4) return true
      p = q; h = g
    }
    return false
  }
  /** Where along its way the car would first touch a wall or a thing in the street */
  private blocked(c: Car, from: number, to: number, solid?: Solid, bulky?: Bulky) {
    if (!solid && !bulky) return Infinity
    const mid = this.at(c, (from + to) / 2), objects = bulky ? [...bulky(mid.x, mid.z, (to - from) / 2 + c.long + 8)] : [], L = c.long / 2, W = c.wide / 2
    for (let s = from; s <= to + 0.001; s += 0.75) {
      const p = this.lanePoint(c, s), h = this.heading(c, s), sn = Math.sin(h), cs = Math.cos(h)
      if (solid) for (const f of [-L, 0, L]) for (const r of [-W, W]) if (solid(p.x + sn * f + cs * r, p.z - cs * f + sn * r)) return s
      for (const o of objects) {
        const dx = o.x - p.x, dz = o.z - p.z, reach = L + W + o.half[0] + o.half[1]
        if (dx * dx + dz * dz > reach * reach) continue
        for (const f of [-L, 0, L]) for (const r of [-W, 0, W]) {
          const x = sn * f + cs * r - dx, z = -cs * f + sn * r - dz
          if (Math.abs(x * o.cos - z * o.sin) < o.half[0] + 0.12 && Math.abs(x * o.sin + z * o.cos) < o.half[1] + 0.12) return s
        }
        // A post in the middle of the lane is between the corners.
        if (Math.abs(dx * sn - dz * cs) < L && Math.abs(dx * cs + dz * sn) < W) return s
      }
    }
    return Infinity
  }
  /** Houses and street furniture arrive after the roads do: look again at the way chosen before, and take another one where it is no longer free. */
  private recheck(c: Car, solid?: Solid, bulky?: Bulky) {
    const end = () => c.path[c.path.length - 1].s, need = c.s + this.round(c) + 1 + (c.speed * c.speed) / 5
    c.block = this.blocked(c, c.s, Math.min(end(), c.s + 70), solid, bulky)
    while (end() > c.block - c.long / 2 - 1 && c.path.length > 2 && c.path[c.path.length - 2].s > need) { this.checked.set(this.key(c), false); c.path.pop() }
    if (end() < c.block) c.block = Infinity
  }
  private spawn(x: number, z: number, roads: Roads, hidden: Hidden, anywhere: boolean, solid?: Solid, bulky?: Bulky) {
    let pick: { s: Seg; toB: boolean } | null = null, n = 0
    for (const s of roads.within(x, z, REACH)) {
      if (s.cls > Cls.Minor || s.len < 6) continue
      const toB = s.oneway ? s.oneway > 0 : Math.random() < 0.5, px = toB ? s.ax : s.bx, pz = toB ? s.az : s.bz, d = Math.hypot(px - x, pz - z)
      // What counts is where the car will stand, not where its street is.
      if (d > REACH * 0.95 || (anywhere ? d < 18 : !this.unnoticed(x, z, px, pz, hidden))) continue
      if (Math.random() * ++n < 1) pick = { s, toB }
    }
    if (!pick || !this.country) return
    const { s, toB } = pick
    const px = toB ? s.ax : s.bx, pz = toB ? s.az : s.bz
    if (this.cars.some((c) => c.on && Math.hypot(c.x - px, c.z - pz) < 14)) return
    const street = this.country.street, own = street.vehicles.filter(([id]) => trafficSpec(id) && !(s.cls <= Cls.Trunk && id.startsWith('tuktuk-'))), more = s.cls <= Cls.Tertiary && s.w > 5.5 ? DRIVES[this.country.code] ?? BUS : []
    const id = choose(own.length ? [...own, ...more] : [['hatch', 1] as [VehicleId, number]], Math.random()), n0 = variants(id)
    // Of the designs of a kind, rather one that is there already.
    let shape = shapeFor(id, Math.random())
    for (let i = 0; i < n0 && Math.random() < 0.85 && !built(id, shape, 'near'); i++) shape = shapeFor(id, Math.random())
    const spec = trafficSpec(id, shape)!
    if (s.w < 5 && spec.length > 6) return
    let car = this.cars.find((c) => !c.on)
    if (!car) this.cars.push((car = { paint: new THREE.Color() } as Car))
    Object.assign(car, { on: true, id, shape, seed: Math.random(), long: spec.length, wide: spec.width, wheelbase: spec.axles ? spec.axles[1] - spec.axles[0] : spec.length * 0.6, ahead: new Float32Array(AHEAD * 2), path: [{ x: px, z: pz, s: 0, seg: s }], s: 0, off: 0, block: Infinity, stuck: 0, patient: 0, x: px, z: pz, heading: headingOf(toB ? s.bx - s.ax : s.ax - s.bx, toB ? s.bz - s.az : s.az - s.bz), speed: (PACE[s.cls] ?? 8) * 0.8, travel: Math.random() * 6 * spec.r, brake: 0, steer: 0 })
    car.occupants = undefined
    car.paint.set(choose(street.paints, Math.random()))
    car.path.push(this.end(car, { seg: s, toB }))
    car.off = this.lane(s)
    // Corners are rounded off over some metres, so the way has to be known that far before the car stands anywhere.
    const known = () => car!.path[car!.path.length - 1].s, need = this.round(car) * 2 + 4
    if (!this.clearPath(car, solid, bulky)) { car.on = false; return }
    for (let at = -1; known() < need && known() > at; ) { at = known(); this.extend(car, roads, solid, bulky) }
    if (known() < need) { car.on = false; return }
    this.place(car); this.foresee(car)
    car.y = land.at(car.x, car.z)
  }
  private end(c: Car, e: Exit): P {
    const l = c.path[c.path.length - 1], x = e.toB ? e.seg.bx : e.seg.ax, z = e.toB ? e.seg.bz : e.seg.az
    return { x, z, s: l.s + Math.hypot(x - l.x, z - l.z), seg: e.seg }
  }
  /** Distance from the middle of the road to the lane one drives in */
  private lane(s: Seg) { return (s.oneway ? (s.w > 6 ? s.w / 4 : 0) : Math.min(s.w / 4, 3)) * (this.left ? -1 : 1) }

  private extend(c: Car, roads: Roads, solid?: Solid, bulky?: Bulky) {
    for (let guard = 0; guard < 40; guard++) {
      const e = c.path[c.path.length - 1]
      if (e.s - c.s > 60) return true
      let j = c.path.length - 2
      while (j > 0 && e.s - c.path[j].s < 1) j--
      const came = headingOf(e.x - c.path[j].x, e.z - c.path[j].z)
      let best: Exit | null = null
      const choices: { exit: Exit; score: number }[] = []
      for (const x of roads.exits(e.x, e.z, e.seg)) {
        if (!Traffic.open(x) || (x.seg.w < 5 && c.long > 6)) continue
        const h = headingOf(x.seg.bx - x.seg.ax, x.seg.bz - x.seg.az) + (x.toB ? 0 : Math.PI), turn = Math.abs(wrapPi(h - came))
        const like = turn > 2.3 ? 0 : (1.4 - turn * 0.5) * (0.35 + Math.random())
        if (like > 0) choices.push({ exit: x, score: like })
      }
      choices.sort((a, b) => b.score - a.score)
      for (const candidate of choices) {
        const n = this.end(c, candidate.exit)
        c.path.push(n)
        if (this.clearPath(c, solid, bulky)) { best = candidate.exit; break }
        c.path.pop()
      }
      if (!best) return e.s - c.s > this.round(c) + 3
      return true
    }
    return true
  }
  private at(c: Car, s: number) {
    const p = c.path
    let i = 1
    while (i < p.length - 1 && p[i].s < s) i++
    const a = p[i - 1], b = p[i], k = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 1
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, seg: b.seg }
  }
  private centre(c: Car, s: number) {
    const l = this.round(c), start = s - l, end = s + l
    let x = 0, z = 0, last = start, a = this.at(c, start)
    for (const p of [...c.path, { s: end }]) {
      const next = Math.min(end, p.s)
      if (next <= last) continue
      const b = this.at(c, next), span = next - last
      x += (a.x + b.x) * span / 2; z += (a.z + b.z) * span / 2
      a = b; last = next
      if (last >= end) break
    }
    return { x: x / (2 * l), z: z / (2 * l) }
  }
  private lanePoint(c: Car, s: number) {
    const p = this.centre(c, s), a = this.centre(c, s - 0.5), b = this.centre(c, s + 0.5)
    const d = Math.hypot(b.x - a.x, b.z - a.z)
    return d > 0.001 ? { x: p.x - (b.z - a.z) / d * c.off, z: p.z + (b.x - a.x) / d * c.off } : p
  }
  private heading(c: Car, s: number) {
    const a = this.lanePoint(c, s - 0.5), b = this.lanePoint(c, s + 0.5)
    return Math.hypot(b.x - a.x, b.z - a.z) > 0.01 ? headingOf(b.x - a.x, b.z - a.z) : c.heading
  }
  private place(c: Car) {
    const p = this.lanePoint(c, c.s)
    c.x = p.x; c.z = p.z; c.heading = this.heading(c, c.s)
  }

  /** Look along the own line, bends included. */
  private foresee(c: Car) { for (let k = 0; k < AHEAD; k++) { const p = this.lanePoint(c, c.s + k * 2); c.ahead[k * 2] = p.x; c.ahead[k * 2 + 1] = p.z } }
  /** Who may go first where two ways cross: the larger road, else whoever comes from the side of the kerb. */
  private first(o: Car, c: Car) {
    const a = this.at(o, o.s).seg.cls, b = this.at(c, c.s).seg.cls
    if (a !== b) return a < b
    const side = (o.x - c.x) * Math.cos(c.heading) + (o.z - c.z) * Math.sin(c.heading)
    return this.left ? side < 0 : side > 0
  }

  /** Room in front of this car along its own line, in metres */
  private room(c: Car, time: number, others: Iterable<Body>) {
    const sn = Math.sin(c.heading), cs = Math.cos(c.heading), A = c.ahead, half = c.long / 2, reach = (c.speed * c.speed) / 5 + 9 + half, K = Math.min(AHEAD, Math.ceil(reach / 2) + 1)
    let room = Infinity
    for (const o of this.cars) {
      if (o === c || !o.on) continue
      const dx = o.x - c.x, dz = o.z - c.z
      if (dx * dx + dz * dz > (reach + 14) ** 2) continue
      const turn = Math.cos(o.heading - c.heading), so = Math.sin(o.heading), co = Math.cos(o.heading)
      // Its body on my line; oncoming cars in their own lane may pass close by.
      const gap = c.wide / 2 + (turn < -0.6 ? 0.1 : 0.4), nose = o.long / 2 + 0.6 + (c.wide / 2) * Math.sqrt(1 - turn * turn)
      for (let k = dx * sn - dz * cs > 0 ? 0 : Math.ceil(half / 2) + 1; k < K; k++) {
        const ex = A[k * 2] - o.x, ez = A[k * 2 + 1] - o.z
        if (Math.abs(ex * so - ez * co) < nose && Math.abs(ex * co + ez * so) < o.wide / 2 + gap) { room = Math.min(room, k * 2 - half - 1.4); break }
      }
      // Where our ways cross, and it is there when I am: one of us goes first.
      if (Math.abs(turn) < 0.8 && o.speed > 0.6 && c.patient <= 0 && this.first(o, c)) for (let k = Math.ceil(half / 2); k < K; k++) {
        const t = (k * 2 - half) / Math.max(3, c.speed)
        for (const late of LATE) {
          const j = Math.round((o.speed * (t + late)) / 2)
          if (j < 0 || j >= AHEAD) continue
          if (Math.hypot(A[k * 2] - o.ahead[j * 2], A[k * 2 + 1] - o.ahead[j * 2 + 1]) < (o.long + c.wide) / 2 + 0.3) { room = Math.min(room, k * 2 - half - 4); k = K; break }
        }
      }
    }
    // Nobody drives into a crossing that is not clear: neither while somebody crosses, nor when there is no way out of it.
    for (let i = 1; i < c.path.length; i++) {
      const n = c.path[i], far = n.s - c.s
      if (far > K * 2) break
      const round = 4 + Math.max(n.seg.w, c.path[i + 1]?.seg.w ?? 0) / 2, line = far - round - half
      if (line < -0.8) continue
      for (const o of this.cars) if (o !== c && o.on && Math.hypot(o.x - n.x, o.z - n.z) < round + 1.2 && (Math.abs(Math.cos(o.heading - c.heading)) < 0.8 || (o.speed < 0.6 && Math.cos(o.heading - c.heading) > 0))) { room = Math.min(room, line); break }
    }
    for (const o of others) {
      const dx = o.x - c.x, dz = o.z - c.z
      if (dx * dx + dz * dz > (reach + 2) ** 2) continue
      for (let k = 0; k < K; k++) { const w = c.wide / 2 + (k * 2 < half ? 0.2 : 0.65); if ((A[k * 2] - o.x) ** 2 + (A[k * 2 + 1] - o.z) ** 2 < w * w + (k * 2 < half ? 0 : 0.5)) { if (k * 2 >= half || dx * sn - dz * cs > 0) room = Math.min(room, k * 2 - half - 1.4); break } }
    }
    for (const s of this.signals) {
      const dx = s.x - c.x, dz = s.z - c.z, f = dx * sn - dz * cs - c.long / 2
      if (f < -0.5 || f > 34 || Math.abs(dx * cs + dz * sn) > 9 || -Math.sin(s.yaw) * sn + Math.cos(s.yaw) * cs > -0.75) continue
      const { car } = signalAt(time, headingPhase(s.yaw))
      if (car === 'red' || (car === 'amber' && f > c.speed * 0.9)) room = Math.min(room, f - 1.2)
    }
    return room
  }

  update(dt: number, time: number, x: number, z: number, roads: Roads, near: (prefix: string, x: number, z: number, r: number, fn: (id: string, x: number, z: number, yaw: number) => void) => void, others: Iterable<Body>, hidden: Hidden, anywhere = false, solid?: Solid, bulky?: Bulky) {
    // The film clock can rewind when switching from asset loading to rehearsal.
    if (time < this.born - .25) this.born = time - dt
    if (!this.country || dt <= 0) return
    if (roads.version !== this.roadVersion) { this.roadVersion = roads.version; this.checked.clear() }
    let extensions = 2
    if (time > this.asked || time < this.asked - 2) { this.asked = time + 0.7; this.signals = []; near('signal-', x, z, REACH, (_, sx, sz, yaw) => this.signals.push({ x: sx, z: sz, yaw })) }
    const list = [...others], turn = this.cars.length ? this.cars[this.looked++ % this.cars.length] : undefined
    if (turn?.on) { this.recheck(turn, solid, bulky); if (turn.block < turn.s + 0.5 && this.unnoticed(x, z, turn.x, turn.z, hidden)) turn.on = false }
    let on = 0
    for (const c of this.cars) if (c.on) this.foresee(c)
    for (const c of this.cars) {
      if (!c.on) continue
      const d = Math.hypot(c.x - x, c.z - z)
      // At the end of its road it waits there until nobody sees it go.
      let ended = false
      if (c.path[c.path.length - 1].s - c.s < 60 && extensions > 0) { extensions--; ended = !this.extend(c, roads, solid, bulky) }
      if (d > REACH || (ended && this.unnoticed(x, z, c.x, c.z, hidden))) { c.on = false; continue }
      on++
      const seg = this.at(c, c.s).seg, ahead = c.path[c.path.length - 1].s - c.s
      const bend = Math.max(Math.abs(wrapPi(this.heading(c, c.s + 7) - c.heading)), Math.abs(wrapPi(this.heading(c, c.s + 13) - c.heading)) * 0.8)
      const curveRadius = bend > 0.03 ? Math.min(80, 7 / bend) : 80
      const room = Math.min(this.room(c, time, list), ahead - this.round(c) - 1.5, c.block - c.s - 1.5)
      // A bicycle model cannot follow a corner tighter than its wheelbase permits.
      const turnLimit = Math.min(11, Math.sqrt(2.2 * curveRadius), Math.max(2.5, (seg.w - c.wide) * 1.15))
      const want = Math.min(PACE[seg.cls] ?? 7, turnLimit, Math.sqrt(2 * 2.6 * Math.max(0, room)))
      const change = Math.max(-7 * dt, Math.min(2 * dt, want - c.speed))
      c.speed = Math.max(0, c.speed + change)
      c.brake += ((change < -1.2 * dt || c.speed < 0.2 ? 1 : 0) - c.brake) * (1 - Math.exp(-dt * 12))
      // Two drivers who both give way would wait forever.
      c.patient -= dt
      c.stuck = c.speed < 0.3 ? c.stuck + dt : 0
      // Everybody has their own patience, so that they do not all start at once.
      if (c.stuck > 4 + c.seed * 9 && c.patient < -8) c.patient = 4
      if (c.stuck > 20 && this.unnoticed(x, z, c.x, c.z, hidden)) { c.on = false; continue }
      // In a bend the lane is longer or shorter than the middle of the road: go on until the car itself has moved as far as it should.
      const go = c.speed * dt
      let ds = go
      if (go > 1e-4) for (let k = 0; k < 4; k++) { const q = this.lanePoint(c, c.s + ds), far = Math.hypot(q.x - c.x, q.z - c.z); ds *= Math.max(0.5, Math.min(2, go / Math.max(1e-4, far))) }
      const heading = c.heading
      c.s += ds; c.travel += go
      this.place(c)
      c.steer = steering(c.steer, c.wheelbase, go, wrapPi(c.heading - heading), dt)
      // Up and down kerbs over about a metre of road
      c.y += (land.at(c.x, c.z) - c.y) * (1 - Math.exp(-c.speed * dt * 2.5))
      while (c.path.length > 3 && c.path[2].s < c.s - this.round(c) - 2) c.path.shift()
    }
    if (on < Math.min(this.count, this.most) && time > this.born) { this.born = time + (anywhere ? 0.05 : 0.25); this.spawn(x, z, roads, hidden, anywhere, solid, bulky) }
    this.draw(x, z, time)
  }

  private draw(x: number, z: number, time: number) {
    for (const k of this.kinds.values()) for (const m of k.lods) if (m) m.count = 0
    let lit = 0
    for (const c of this.cars) {
      if (!c.on) continue
      const m = this.mesh(c.id, c.shape, Math.hypot(c.x - x, c.z - z), time), i = m.count++
      o.position.set(c.x, c.y, c.z); o.rotation.set(0, -c.heading, 0); o.updateMatrix()
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.paint)
      ;(m.geometry.attributes.drive as THREE.InstancedBufferAttribute).setXYZW(i, c.travel, c.brake, c.seed, c.steer)
      // The opaque far model has no cabin. Wait for a seated LOD before choosing a party.
      if (m.geometry.userData.seats.length) {
        c.occupants ??= seatPlan(m.geometry.userData.seats, c.seed)
        m.geometry.attributes.occupied.setXYZW(i, c.occupants.x, c.occupants.y, c.occupants.z, c.occupants.w)
      }
      if (env.uNight.value > 0.1) { const d = c.long / 2 - 2.2; o.position.x += Math.sin(c.heading) * d; o.position.z -= Math.cos(c.heading) * d; o.updateMatrix(); this.beams.setMatrixAt(lit++, o.matrix) }
    }
    for (const k of this.kinds.values()) for (const m of k.lods) if (m) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = m.instanceColor!.needsUpdate = m.geometry.attributes.drive.needsUpdate = m.geometry.attributes.occupied.needsUpdate = true }
    this.beams.count = lit; this.beams.instanceMatrix.needsUpdate = true
  }
}
const o = new THREE.Object3D()
