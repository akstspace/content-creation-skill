import * as THREE from 'three'
import type { Roads } from '../world/roads'
import { Bikes } from './bike'
import { castOf, keepsLeft, may, type Member, type Where } from './cast'
import { EXTRA, Figures, STRIDE } from './figures'
import { blinkAt, EYES } from './eyes'
import { breathe, prepareHands } from './hands'
import { Rig, grasp, pose } from './pose'
import { HATS, PROPS, Props, fit, type Fit, type Prop } from './props'
import { BONES } from './shape'
import { Do, Person, Walkers, type Nearby, type Vehicle } from './walkers'
import { CLOTHES, HEADS, compose, type Dyed } from './wardrobe'

const WALKERS = 70, RIDERS = 6
/** Beyond these distances the middle and the far version take over, metres. */
const MID = 5.5, FAR = 26, SMALL = 22

/** One body of the cast, ready to be worn by somebody in the street. */
interface Ready { who: Member; body: Dyed; rig: Rig; head: number; wear: number; fits: Map<Prop, Fit> }
interface Thing { fit: Fit; colour: THREE.Color; /** too small to be seen from afar */ small: boolean }

/**
 * The other people in the street. Call update once a frame with your own position; everything else runs by itself.
 * One draw call per level of detail for all people, one for all they wear and carry, three for all bicycles.
 */
export class Crowd {
  readonly group = new THREE.Group()
  readonly walkers = new Walkers(WALKERS, RIDERS)
  private figures?: Figures
  private bikes = new Bikes(RIDERS + 1); private props = new Props(WALKERS * 3 + 4)
  /** You, seen from outside; shown while `me.on` */
  readonly me = new Person(WALKERS + RIDERS)
  /** Which of the cast you are, -1 before that is decided; how you were last dressed; your colours */
  private chosen = -1; private dressed = ''; private mine: [shirt: number, skin: number] = [0xf2b632, 0xb07b57]
  private cast: Ready[] = []
  private gl?: THREE.WebGLRenderer
  private place?: Where; private ready = false; private turn = 0
  /** Which version each person had last, to keep it from flickering at the border */
  private level = new Uint8Array(WALKERS + RIDERS + 1)
  /** Whose bones are in the table, by Person.life, and a frame counter */
  private posed = new Int32Array(WALKERS + RIDERS + 1); private frame = 0
  private rolled = new Float64Array(RIDERS + 1)
  private things: Thing[][] = Array.from({ length: WALKERS + RIDERS + 1 }, () => [])
  private codes = new Float64Array((WALKERS + RIDERS + 1) * 2)
  /** How many bodies, faces and ways to dress there are at once */
  private size: [number, number, number]

  /** detail: size of the pictures; 0.5 suits phones (quarter of the memory) */
  constructor(private detail = 1, studioCast?: number) {
    this.size = studioCast ? [studioCast, Math.min(11, studioCast), Math.min(13, studioCast)] : detail < 0.75 ? [14, 9, 10] : [22, 11, 13]
    this.group.add(this.bikes.group, this.props.mesh)
    this.walkers.pick = (p, doing) => {
      // The walker pool retains the Act object across lives.
      p.act.mouth = p.act.lipRound = p.act.smile = p.act.brow = p.act.squint = 0
      delete p.act.converge
      p.act.blink = p.act.eyeX = p.act.eyeY = undefined
      this.dress(p, doing)
    }
  }
  /** 1 is a normal street; 0 empties it */
  get density() { return this.walkers.density }
  set density(v: number) { if (v !== this.walkers.density) { this.walkers.density = v; this.walkers.resurvey() } }
  /** Bytes on the graphics card */
  get bytes() { return this.figures?.bytes ?? 0 }

  /** What does not depend on the place. Call it behind the loading screen; it lets the page breathe. */
  async load(gl: THREE.WebGLRenderer) {
    this.gl = gl
    await prepareHands()
    if (!this.figures) { this.figures = new Figures(WALKERS + RIDERS + 1, ...this.size, this.detail); this.group.add(this.figures.near, this.figures.mid, this.figures.far) }
    if (this.place) await this.enter(this.place)
  }
  /** ISO code of the country, two letters, and if known where in it: that decides who is about, what they wear and on which side they ride. Resolves when they are there. */
  async setPlace(code: string, at?: { lat: number; lon: number }) {
    code = code.toUpperCase()
    // Within a country only the climate may change.
    if (this.place?.code === code && Math.abs((this.place.lat ?? 0) - (at?.lat ?? 0)) < 3 && Math.abs((this.place.lon ?? 0) - (at?.lon ?? 0)) < 6) return
    this.place = { code, lat: at?.lat, lon: at?.lon, month: new Date().getMonth() }
    if (this.gl && this.figures) await this.enter(this.place)
  }
  /** Chairs and benches of one part of the world: x, z, heading of the front (radians clockwise from north), height of the seat; four numbers each. */
  setSeats(id: string, list: ArrayLike<number>) { this.walkers.setSeats(id, list) }
  dropSeats(id: string) { this.walkers.dropSeats(id) }

  private async enter(w: Where) {
    const mine = ++this.turn, f = this.figures!, cast = castOf(w, ...this.size), heads = [...new Set(cast.map((m) => m.head))], clothes = [...new Set(cast.map((m) => m.wear))]
    this.ready = false
    f.near.visible = f.mid.visible = f.far.visible = this.props.mesh.visible = this.bikes.group.visible = false
    await f.load(this.gl!, heads, clothes, () => mine === this.turn)
    const out: Ready[] = []
    for (const [i, who] of cast.entries()) {
      if (mine !== this.turn) return
      const body = compose(who), fits = new Map<Prop, Fit>()
      f.setBody(i, body)
      for (const k of PROPS) fits.set(k, fit(k, body))
      out.push({ who, body, rig: new Rig(body), head: heads.indexOf(who.head), wear: clothes.indexOf(who.wear), fits })
      await breathe()
    }
    if (mine !== this.turn) return
    this.cast = out; this.dressed = ''; this.chosen = -1
    this.walkers.left = keepsLeft(w.code)
    this.walkers.clear()
    this.bikes.group.visible = this.ready = true
  }

  /** Decide who somebody is when they come into the street. */
  private dress(p: Person, doing: Do, only = -1) {
    const w = this.walkers, rnd = () => w.rnd(), any = <T>(l: readonly T[]) => l[Math.floor(rnd() * l.length)]
    // No twins side by side: whoever is already close by hardly gets a chance, and neither does the same face.
    const chance = this.cast.map((c) => (may(c.who, doing) ? c.who.weight : 0))
    for (const q of w.people) if (q.on && q !== p) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 9) for (let i = 0; i < chance.length; i++) chance[i] *= i === q.body ? 0.02 : this.cast[i].head === this.cast[q.body].head ? 0.2 : 1 }
    let v = rnd() * chance.reduce((a, b) => a + b, 0), best = 0
    for (let i = 0; i < chance.length; i++) if (chance[i] > 0) { best = i; if ((v -= chance[i]) <= 0) break }
    if (only >= 0) best = only
    const { who, body, rig, head, wear, fits } = this.cast[best], d = who.dress
    p.body = best; p.tint = Math.floor(rnd() * 997); p.scale *= d.small ?? 1;
    p.steps.half = Math.min(0.1, rig.half) * p.scale; p.steps.ahead = rig.ahead * p.scale; p.steps.size = (rig.body.tall / 1.75) * p.scale
    if (d.pace && doing === Do.Walk) p.pace = d.pace[0] + rnd() * (d.pace[1] - d.pace[0])
    const old = HEADS[who.head].grey
    if (old) { p.pace = Math.min(p.pace, 0.85 + rnd() * 0.25); p.act.stoop = 0.03 + 0.06 * rnd() }

    const row = (p.id * STRIDE + BONES.length * 3) * 4, set = (k: keyof typeof EXTRA, ...v: number[]) => this.figures!.bones.set(v, row + EXTRA[k] * 4)
    const dye = (list: number[] | undefined, was: number[], print = 0) => { const h = list ? any(list) : 0; if (!h) return [1, 1, 1, print]; c.set(h); return [c.r, c.g, c.b].map((x, i) => Math.min(12, x / Math.max(0.004, was[i]))).concat(print) }
    const shift = Math.max(-0.35, who.skin[0] + (rnd() + rnd() - 1) * who.skin[1]), tone = body.tone.map((x, i) => x * (1 + shift) ** [0.8, 1, 1.15][i]), cloth = CLOTHES[who.wear].skin
    set('who', head, p.fade, wear, shift)
    set('dyeA', ...dye(d.up, body.dye[0], d.print ? any(d.print) : 0))
    const same = who.wear === 'man-suit' || who.wear === 'kandura' || who.wear === 'abaya', a = this.figures!.bones
    if (same) set('dyeB', a[row + EXTRA.dyeA * 4], a[row + EXTRA.dyeA * 4 + 1], a[row + EXTRA.dyeA * 4 + 2], a[row + EXTRA.dyeA * 4 + 3]); else set('dyeB', ...dye(d.low, body.dye[1], d.lowPrint ? any(d.lowPrint) : 0))
    set('skin', tone[0] / cloth[0], tone[1] / cloth[1], tone[2] / cloth[2], d.rough ?? 0.92)
    // Scarves and caps of the pictures take other colours, hair its own.
    const covered = HEADS[who.head].pic === 'woman-hijab', lock = covered ? (who.weight === 0 ? 0 : any(who.dress.wear === 'abaya' && who.dress.up?.[0] === 0x101012 ? VEILS.slice(0, 2) : VEILS)) : HEADS[who.head].hat ? 0 : any(who.hair)
    // The worker's original chart records the white helmet as its dominant
    // colour. Its bare variant instead dyes the lower-face beard and brows.
    const hair = dye([lock], covered ? [.74, .67, .61] : who.head === 'beard' ? [.071, .038, .034] : body.lock)
    this.things[p.id] = []
    const put = (kind: Prop, colours: readonly number[]) => this.things[p.id].push({ fit: fits.get(kind)!, colour: new THREE.Color(any(colours)), small: kind === 'glasses' || kind === 'shades' || kind === 'studs' || kind === 'cup' })
    let hat = false, held = false, specs = HEADS[who.head].pic === 'man-suit' || HEADS[who.head].pic === 'woman-elder' || HEADS[who.head].pic === 'man-tourist'
    for (const [luck, kind, colours] of d.with ?? []) {
      if (rnd() > luck) continue
      const isHat = HATS.includes(kind), isHeld = kind === 'tote' || kind === 'paper' || kind === 'brief', isSpecs = kind === 'glasses' || kind === 'shades'
      if ((isHat && (hat || HEADS[who.head].hat)) || (isHeld && (held || doing !== Do.Walk)) || (isSpecs && specs) || (kind === 'agal' && !hat) || (kind === 'phones' && hat) || (kind === 'studs' && covered)) continue
      if (isHat) hat = true; if (isHeld) held = true; if (isSpecs) specs = true
      put(kind, colours)
    }
    set('hair', hair[0], hair[1], hair[2], covered ? -1 : hat ? 1 : 0)
    p.act.carry = held ? 1 : 0; p.act.strap = !held && d.stole?.[0] === 'straps' && doing === Do.Walk && rnd() < 0.16 ? 1 : 0; p.act.cup = 0
    if (doing !== Do.Ride && who.wear !== 'robe' && !d.small && rnd() < (doing === Do.Walk ? 0.09 : 0.16)) { p.act.cup = 1; put('cup', CUPS) }
    set('hand', ...tone, 0); set('eye', ...body.eye)
    const eyes = EYES[HEADS[who.head].pic]
    set('lids', ...eyes.slice(0, 4)); set('iris', ...eyes.slice(4))
    // Opaque shades are part of this head atlas. Leave the lens surface intact.
    if (HEADS[who.head].pic === 'man-tourist') a[row + EXTRA.eye * 4] = -body.eye[0]
    const s = d.stole; if (s?.[1]) { c.set(any(s[1])); set('stole', c.r, c.g, c.b, s[2] ? any(s[2]) : 0) } else if (s) { const k = row + EXTRA.dyeA * 4; set('stole', a[k] * body.dye[0][0], a[k + 1] * body.dye[0][1], a[k + 2] * body.dye[0][2], a[k + 3]) }
    if (who.mask) set('stole', ...(rnd() < 0.7 ? [0.82, 0.83, 0.84, 0] : [0.03, 0.03, 0.035, 0]))
  }

  update(dt: number, time: number, x: number, z: number, roads: Roads, blocked: (x: number, z: number) => boolean, nearby?: Nearby, vehicles: readonly Vehicle[] = []) {
    if (!this.ready) return
    this.walkers.update(dt, x, z, roads, blocked, nearby, vehicles)
    this.draw(dt, time)
  }

  /** What you wear and the colour of your skin, sRGB */
  wear(shirt: number, skin: number) { if (shirt !== this.mine[0] || skin !== this.mine[1]) { this.mine = [shirt, skin]; this.dressed = '' } }
  /** Somebody of the cast to stand for you: able to ride, and in cloth that can take the colour you chose. */
  private double() {
    c.set(this.mine[0])
    const want = [c.r, c.g, c.b], strain = ({ who, body }: Ready) => (may(who, Do.Ride) ? Math.max(...want.map((v, i) => v / Math.max(0.004, body.dye[0][i]))) : Infinity)
    const list = this.cast.map((m, i) => ({ i, s: strain(m) })).sort((a, b) => a.s - b.s), good = list.filter((q) => q.s < 5)
    return good.length ? good[Math.floor(this.walkers.rnd() * good.length)].i : list[0].i
  }
  /** Put yourself into the street for this frame; `null` when you look through your own eyes. */
  self(dt: number, at: { x: number; z: number; y: number; heading: number; /** below zero when backing up */ speed: number; ride: boolean; crank: number; lean: number; fade: number } | null) {
    const p = this.me
    if (!at || !this.ready) { p.on = false; return }
    const doing = at.ride ? Do.Ride : Do.Walk, look = `${doing}`
    if (this.dressed !== look) {
      this.dressed = look; p.doing = doing; p.scale = 1; p.fade = 1; p.life++
      // The same person on foot and on the bicycle, in clothes one can ride in
      if (this.chosen < 0) this.chosen = this.double()
      this.dress(p, Do.Ride, this.chosen)
      // In the colours you chose
      const row = (p.id * STRIDE + BONES.length * 3) * 4, a = this.figures!.bones, { body, who } = this.cast[p.body], cloth = CLOTHES[who.wear].skin
      c.set(this.mine[0]); [c.r, c.g, c.b].forEach((v, i) => { a[row + EXTRA.dyeA * 4 + i] = Math.min(12, v / Math.max(0.004, body.dye[0][i])) }); a[row + EXTRA.dyeA * 4 + 3] = 0
      c.set(this.mine[1]); const tone = [c.r, c.g, c.b]
      tone.forEach((v, i) => { a[row + EXTRA.skin * 4 + i] = v / cloth[i]; a[row + EXTRA.hand * 4 + i] = v }); a[row + EXTRA.who * 4 + 3] = Math.max(-0.6, Math.min(0.6, (tone[0] + tone[1] + tone[2]) / Math.max(0.01, body.tone[0] + body.tone[1] + body.tone[2]) - 1))
      p.steps.reset(at.x, at.z, at.heading); p.act.cup = p.act.carry = p.act.strap = 0
    }
    // Set down somewhere else: start with both feet there.
    if (!p.on || Math.hypot(at.x - p.x, at.z - p.z) > 3) p.steps.reset(at.x, at.z, at.heading)
    p.on = true; p.x = at.x; p.z = at.z; p.y = at.y; p.heading = at.heading; p.speed = Math.abs(at.speed); p.dist = 0; p.lean = at.lean; p.fade = at.fade
    p.vx = Math.sin(at.heading) * at.speed; p.vz = -Math.cos(at.heading) * at.speed
    p.act.ride = at.ride ? 1 : 0; p.act.crank = at.crank; p.act.swing = 1
    if (!at.ride) p.steps.update(dt, p.x, p.z, p.heading, p.vx, p.vz)
  }

  /** Bones, placement and level of detail for everybody who is about. */
  draw(dt: number, time: number) {
    const f = this.figures!
    f.near.count = f.mid.count = f.far.count = 0
    this.frame++
    this.bikes.begin(); this.props.begin()
    for (const p of this.walkers.people) if (p.on) this.show(p, time, dt)
    for (let i = 0; i < this.walkers.riders.length; i++) {
      const p = this.walkers.riders[i]
      if (!p.on) continue
      this.show(p, time, dt)
      this.rolled[i] += p.speed * dt
      if (p.fade > 0.5) this.bikes.add(p.x, p.z, p.heading, p.lean, this.rolled[i], p.act.crank, p.dist, p.tint, p.y)
    }
    const me = this.me
    if (me.on) {
      this.show(me, time, dt)
      this.rolled[RIDERS] += me.speed * dt
      if (me.doing === Do.Ride && me.fade > 0.5) this.bikes.add(me.x, me.z, me.heading, me.lean, this.rolled[RIDERS], me.act.crank, 0, 2, me.y)
    }
    this.bikes.end(); this.props.end()
    f.flush()
  }

  private show(p: Person, time: number, dt: number) {
    const f = this.figures!, o = p.id * STRIDE * 4, e = o + BONES.length * 12, was = this.level[p.id], slack = 0.5
    const l = p.dist < MID + (was === 0 ? slack : -slack) ? 0 : p.dist < FAR + (was <= 1 ? slack : -slack) ? 1 : 2
    this.level[p.id] = l
    // Far away every other frame will do, as long as frames are short.
    if (l < 2 || dt > 0.025 || this.posed[p.id] !== p.life || (this.frame + p.id) % 2) {
      pose(f.bones, o, this.cast[p.body].rig, p.steps, p.act, p.x, p.z, p.heading, p.speed, p.scale, time, p.y)
      this.posed[p.id] = p.life; this.codes[p.id * 2] = grasp[0]; this.codes[p.id * 2 + 1] = grasp[1]
    }
    f.bones[e + EXTRA.who * 4 + 1] = p.fade
    f.bones[e + EXTRA.hand * 4 + 3] = this.codes[p.id * 2]
    const act = p.act, faceAt = e + EXTRA.mouth * 4
    f.bones[faceAt] = faceValue(act.mouth, 0)
    f.bones[faceAt + 1] = faceValue(act.smile, -1)
    f.bones[faceAt + 2] = faceValue(act.brow, -1)
    f.bones[faceAt + 3] = faceValue(act.squint, 0)
    // A blink every few seconds, sometimes two; the eyes are quicker than the head and never quite still.
    const every = 2.6 + (p.id * 0.377) % 2.4, clock = time + p.id * 1.9
    const cycle = Math.floor(clock / every), t = clock - cycle * every
    const shut = Math.max(blinkAt(t - .09), (p.id + cycle) % 5 ? 0 : blinkAt(t - .38)), k = e + EXTRA.face * 4
    const flick = Math.sin(Math.floor(time * 1.3 + p.id) * 12.9) * 0.3
    f.bones[k] = this.codes[p.id * 2 + 1]
    f.bones[k + 1] = faceValue(act.blink ?? Math.max(shut, act.phone * 0.45), 0)
    f.bones[k + 2] = faceValue(act.eyeX ?? ((p.glance - act.look) * 1.6 + flick * 0.5), -1)
    f.bones[k + 3] = faceValue(act.eyeY ?? (-0.6 * act.phone + 0.15 * flick), -1)
    f.bones[e + EXTRA.fixation * 4] = faceValue(act.converge ?? .27 * act.phone, 0)
    f.bones[e + EXTRA.fixation * 4 + 1] = faceValue(act.lipRound, -1)
    const m = l === 0 ? f.near : l === 1 ? f.mid : f.far, i = m.count++, a = m.instanceMatrix.array, j = i * 16
    // Turn to the heading, lean into bends about the wheels, scale.
    const s = p.scale, sn = Math.sin(p.heading), cs = Math.cos(p.heading), ls = Math.sin(-p.lean), lc = Math.cos(p.lean)
    a[j] = cs * lc * s; a[j + 1] = ls * s; a[j + 2] = sn * lc * s; a[j + 3] = 0
    a[j + 4] = -cs * ls * s; a[j + 5] = lc * s; a[j + 6] = -sn * ls * s; a[j + 7] = 0
    a[j + 8] = -sn * s; a[j + 9] = 0; a[j + 10] = cs * s; a[j + 11] = 0
    a[j + 12] = p.x; a[j + 13] = p.y; a[j + 14] = p.z; a[j + 15] = 1
    const w = m.geometry.attributes.who.array
    w[i * 2] = p.id; w[i * 2 + 1] = p.body
    if (p.fade > 0.5) for (const q of this.things[p.id]) if (!q.small || p.dist < SMALL) this.props.add(q.fit, f.bones, o, a, j, q.colour, p.dist > 8)
  }

  dispose() { this.figures?.dispose(); this.bikes.dispose(); this.props.dispose() }
}
const VEILS = [0x111114, 0x1c1d22, 0, 0xcdbfa8, 0x7a5a50, 0x39465a, 0x8f8a94, 0x6b2f3a, 0x4f5f52, 0xb58f86], CUPS = [0x6b4a30, 0x8a6238, 0x2f3b33, 0x9a3a2c]
const faceValue = (value: number | undefined, min: number) => Math.min(1, Math.max(min, value || 0))
const c = new THREE.Color()
