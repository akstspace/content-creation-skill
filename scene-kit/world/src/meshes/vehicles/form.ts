import * as THREE from 'three'
import { layer, natural } from '../../textures/surfaces'
import type { Finish } from '../kit'
import { clamp, range } from './curves'

/** Special looks drawn by the shader in coat.ts; they sit in the slot that otherwise holds the texture layer. */
export const FX = { none: -1, glass: -2, lens: -3, mesh: -4, cloth: -5, tyre: -6, plate: -7, shadow: -8, rope: -9, /** lamp unit that lights up on cars that drive */ led: -10, /** from the picture in prints.ts, see-through where it is empty */ print: -11, /** old headlamp glass */ flute: -12, caliper: -13, face: -14, projector: -15 } as const
export interface Look extends Finish { fx?: keyof typeof FX; /** 0..1, how much sky the part sees */ ao?: number; /** clear-coated like paint, but in its own colour */ enamel?: boolean; /** wood grain along z instead of x where the surface faces up */ turn?: boolean }

export type V3 = [number, number, number]
/** Exact vertex ranges, so moving a wheel never drags the arch or a contact shadow with it. */
export interface Hub { start: number; end: number; centre: V3 }
export interface CabinJoint extends Hub { tilt: number; elbow?: number }
export interface CabinSeat {
  start: number; end: number; kind: 'driver' | 'front' | 'window' | 'middle' | 'bus' | 'taxi'
  balance?: { hip: number; shoulder: number; role: 'cycle' | 'motor' | 'pillion' | 'bench' }
}
/** Surface point: position, normal, and the two coordinates of the sheet it lies on. */
export interface P { x: number; y: number; z: number; nx: number; ny: number; nz: number; a: number; b: number; /** shade 0..1, dirt 0..1, and -1..1 across the strip that a shut line runs in, see seam() */ s?: number; d?: number; t?: number }
export type Tri = [P, P, P]

const M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3()
export const move = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s))
const vec = (p: V3 | THREE.Vector3) => (Array.isArray(p) ? new THREE.Vector3(...p) : p)

/**
 * Builds one geometry out of many parts, like MeshKit, for the `coat` material. It keeps vertices shared, can mirror and
 * repeat what was added, and draws see-through parts after everything else.
 */
export class Form {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private srf: number[] = []; private shade: number[] = []
  private under: number[] = []; private idx: number[] = []; private over: number[] = []
  private hubs: Hub[] = []
  private joints: CabinJoint[] = []
  private driver: number[] = []
  private seats: CabinSeat[] = []
  /** Multiplies the `ao` of everything added */
  ao = 1
  /** Level of detail: 1 near, about 0.4 for the middle version. Scales segment counts. */
  constructor(readonly q = 1) {}
  get tris() { return (this.idx.length + this.over.length + this.under.length) / 3 }
  private seg(n: number, min = 4) { return Math.max(min, Math.round(n * (this.q < 1 ? this.q : 1))) }

  private finish(f: Look, n: number, uv?: ArrayLike<number>) {
    const c = f.color === undefined && f.surf ? natural(f.surf) : new THREE.Color(f.color ?? 0xffffff)
    const l = f.fx ? FX[f.fx] : f.surf ? layer(f.surf) + (f.turn ? 0.25 : 0) : -1, glow = f.paint ? -1 : f.enamel ? -2 : f.glow ?? 0
    for (let i = 0; i < n; i++) {
      if (uv && (f.fx === 'face' || f.fx === 'tyre' || f.fx === 'plate' || f.fx === 'shadow' || f.fx === 'print')) this.col.push(uv[i * 2], uv[i * 2 + 1], c.r)
      else this.col.push(c.r, c.g, c.b)
      this.srf.push(l, f.rough ?? 0.7, f.metal ?? 0, glow)
      this.shade.push(this.ao * (f.ao ?? 1))
    }
  }
  private list(f: Look) { return f.fx === 'glass' || f.fx === 'print' ? this.over : f.fx === 'shadow' ? this.under : this.idx }

  add(g: THREE.BufferGeometry, f: Look, m?: THREE.Matrix4) {
    const base = this.pos.length / 3, p = g.attributes.position, flip = m ? m.determinant() < 0 : false
    if (!g.attributes.normal) g.computeVertexNormals()
    const n = g.attributes.normal
    if (m) N3.getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); v2.fromBufferAttribute(n, i)
      if (m) { v.applyMatrix4(m); v2.applyMatrix3(N3).normalize() }
      this.pos.push(v.x, v.y, v.z); this.nor.push(v2.x, v2.y, v2.z)
    }
    this.finish(f, p.count, g.attributes.uv?.array)
    const out = this.list(f), I = g.index
    const count = I ? I.count : p.count
    for (let i = 0; i < count; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2
      // Lathes and spheres make empty triangles at their poles.
      const at = (k: number) => k * 3 + base * 3
      const same = (s: number, t: number) => Math.abs(this.pos[at(s)] - this.pos[at(t)]) + Math.abs(this.pos[at(s) + 1] - this.pos[at(t) + 1]) + Math.abs(this.pos[at(s) + 2] - this.pos[at(t) + 2]) < 1e-7
      if (same(a, b) || same(b, c) || same(a, c)) continue
      if (flip) out.push(base + a, base + c, base + b)
      else out.push(base + a, base + b, base + c)
    }
    return this
  }

  /** Add surface triangles. `lift` moves them along their normals; `back` turns them inside out. */
  sheet(T: Tri[], f: Look, { lift = 0, back = false, uv }: { lift?: number; back?: boolean; uv?: (p: P) => [number, number] } = {}) {
    const at = new Map<P, number>(), list = this.list(f), pts: number[] = [], first = this.shade.length
    const id = (p: P) => {
      let i = at.get(p)
      if (i === undefined) {
        i = this.pos.length / 3
        at.set(p, i)
        const s = back ? -1 : 1
        this.pos.push(p.x + p.nx * lift, p.y + p.ny * lift, p.z + p.nz * lift)
        this.nor.push(p.nx * s, p.ny * s, p.nz * s)
        if (uv) pts.push(...uv(p))
      }
      return i
    }
    for (const [a, b, c] of T) { const i = id(a), j = id(b), k = id(c); if (back) list.push(i, k, j); else list.push(i, j, k) }
    this.finish(f, at.size, uv ? pts : undefined)
    for (const [p, i] of at) { if (p.s !== undefined) this.shade[i] *= p.s; if (f.paint || f.enamel) { if (p.d) this.srf[i * 4 + 3] -= p.d * 0.4; if (p.t !== undefined) this.srf[i * 4 + 2] = 3 + p.t } }
    if (first + at.size !== this.shade.length) throw new Error('sheet')
    return this
  }

  /** Box centred on x, y, z whose edges are cut back by r and shaded round. */
  box(w: number, h: number, d: number, r: number, f: Look, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.add(chamfer(w, h, d, r), f, move(x, y, z, rx, ry, rz)) }
  boxAt(w: number, h: number, d: number, r: number, f: Look, m: THREE.Matrix4) { return this.add(chamfer(w, h, d, r), f, m) }
  /** Upright cylinder or cone from y0 to y1. */
  post(r0: number, r1: number, y0: number, y1: number, f: Look, x = 0, z = 0, seg = 16) {
    return this.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, this.seg(seg, 5)).translate(x, (y0 + y1) / 2, z), f)
  }
  /** Solid round bar between two points, optionally tapering. */
  rod(a: V3 | THREE.Vector3, b: V3 | THREE.Vector3, r: number, f: Look, sides = 8, r1 = r, open = true) {
    const p = vec(a), q = vec(b), L = p.distanceTo(q)
    v3.subVectors(q, p).normalize()
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v3)).setPosition((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2)
    return this.add(new THREE.CylinderGeometry(r1, r, L, this.seg(sides, 3), 1, open), f, m)
  }
  /** Round tube through points, smooth unless `straight`. */
  tube(pts: (V3 | THREE.Vector3)[], r: number, f: Look, seg = 24, sides = 8, closed = false) {
    if (pts.length === 2) return this.rod(pts[0], pts[1], r, f, sides)
    const c = new THREE.CatmullRomCurve3(pts.map(vec), closed, 'centripetal')
    return this.add(new THREE.TubeGeometry(c, this.seg(seg, 3), r, this.seg(sides, 3), closed), f)
  }
  /** Push a cross-section along a path. The section is in (side, up) with `up` as given; corners of the section stay sharp. */
  sweep(path: (V3 | THREE.Vector3)[], section: [number, number][], f: Look, { up = [0, 1, 0] as V3 | ((i: number) => V3), closed = false, cap = true, round = false, scale }: { up?: V3 | ((i: number) => V3); closed?: boolean; cap?: boolean; round?: boolean; scale?: (i: number) => number } = {}) {
    return this.add(swept(path.map(vec), section, up, closed, cap, round, scale), f)
  }
  lathe(rows: [number, number][], f: Look, m?: THREE.Matrix4, seg = 24) {
    return this.add(new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), this.seg(seg, 6)), f, m)
  }
  extrude(shape: THREE.Shape, depth: number, bevel: number, f: Look, m?: THREE.Matrix4, curve = 6) {
    return this.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: this.seg(curve, 2) }), f, m)
  }
  ball(r: number, f: Look, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 14) {
    const s = this.seg(seg, 6)
    return this.add(new THREE.SphereGeometry(r, s, Math.ceil(s * 0.6)).applyMatrix4(new THREE.Matrix4().makeScale(sx, sy, sz)), f, M.makeTranslation(x, y, z).clone())
  }
  /** Flat n-gon facing the direction d, for lamps, caps and discs. */
  disc(r: number, f: Look, c: V3, d: V3, seg = 16, inner = 0) {
    const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), vec(d).clone().normalize())).setPosition(...c)
    return this.add(inner ? new THREE.RingGeometry(inner, r, this.seg(seg, 6)) : new THREE.CircleGeometry(r, this.seg(seg, 6)), f, m)
  }
  /** Sheet between two or more rows of points, seen from both sides if `double`. */
  skin(rows: V3[][], f: Look, { double = false, flip = false, closed = false } = {}) {
    const h = rows.length, w = rows[0].length, g = new THREE.BufferGeometry(), idx: number[] = []
    g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3))
    for (let i = 0; i < h - 1; i++) for (let j = 0; j < (closed ? w : w - 1); j++) {
      const a = i * w + j, b = i * w + ((j + 1) % w), c = a + w, d = b + w
      if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d)
    }
    g.setIndex(idx)
    g.computeVertexNormals()
    this.add(g, f)
    if (double) this.skin(rows, f, { flip: !flip, closed })
    return this
  }
  /** Body occlusion first, then the smaller tyre patches, closer to the camera.
   * Alpha-blended faces also write depth in the shared vehicle draw. */
  ground(w: number, d: number, soft: number, dark = 0.7, x = 0, z = 0) {
    const tyre = Math.max(w, d) < .3
    const g = new THREE.PlaneGeometry(w + 2 * soft, d + 2 * soft).rotateX(-Math.PI / 2).translate(x, tyre ? .014 : .012, z)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 2 * uv.getX(i) - 1, 2 * uv.getY(i) - 1)
    return this.add(g, { fx: 'shadow', rough: dark, metal: tyre ? 1 : 0 })
  }

  /** Mark a complete wheel in its own coordinates, before mounting it on an axle. */
  wheel() {
    this.hubs.push({ start: 0, end: this.shade.length, centre: [0, 0, 0] })
    return this
  }
  /** Scripted pedal motion: rotate cranks, translate shoes and pedals. */
  cycle(centre: V3, part: 'crank' | 'shoe', add: () => void) {
    const start = this.shade.length
    add()
    this.joints.push({ start, end: this.shade.length, centre, tilt: part === 'crank' ? -4 : -5 })
  }
  /** Smooth normals across the joint, with one motion weight per cloth ring.
   * Leg: 0 hip, 1 knee, 2 ankle. Sleeve: -1 shoulder, 0 elbow, 1 wrist. */
  garment(rows: V3[][], look: Look, weights: number[], pivot?: V3 | THREE.Matrix4) {
    const base = this.shade.length, width = rows[0].length
    this.skin(rows, look, { closed: true })
    if (!pivot) return
    weights.forEach((weight, i) => {
      const start = base + width * i, end = start + width
      if (pivot instanceof THREE.Matrix4) {
        const e = pivot.elements
        this.joints.push({ start, end, centre: [e[12], Math.max(0, weight), e[14]], tilt: weight > 0 ? -8 : -2, elbow: 1 - Math.abs(weight) })
      } else if (weight) this.joints.push({ start, end, centre: pivot, tilt: -7 + weight })
    })
  }
  /** All people precede the parked draw range. Seat order stays identical across cabin LODs. */
  occupant(person: Form, kind: CabinSeat['kind'] = 'driver', balance?: CabinSeat['balance']) {
    const at = this.idx.length, start = this.shade.length
    this.include(person)
    this.seats.push({ start, end: this.shade.length, kind, balance })
    this.driver.push(...this.idx.splice(at))
  }
  /** Tilt about X for the steering column, -1 for a head turning about Y, -2 for a fixed elbow. */
  joint(pivot: THREE.Matrix4, add: () => void, part: 'wheel' | 'head' | 'forearm' | 'passenger' = 'wheel') {
    const start = this.shade.length, e = pivot.elements
    add()
    // An open rod has two rings, wrist first. Leave the elbow ring anchored.
    const end = part === 'forearm' ? (start + this.shade.length) / 2 : this.shade.length
    this.joints.push({ start, end, centre: [e[12], e[13], e[14]], tilt: part === 'head' ? -1 : part === 'passenger' ? -3 : Math.atan2(e[6], e[5]) })
    if (part === 'forearm') this.joints.push({ start: end, end: this.shade.length, centre: [e[12], e[13], e[14]], tilt: -2 })
  }

  /** Run `fn`, then add a copy of what it made for every matrix. */
  copies(fn: (f: Form) => void, ...ms: THREE.Matrix4[]) { const k = new Form(this.q); k.ao = this.ao; fn(k); for (const m of ms) this.include(k, m); return this }
  /** Run `fn` for the right side (x > 0) and mirror it to the left. */
  both(fn: (f: Form) => void) { return this.copies(fn, new THREE.Matrix4(), new THREE.Matrix4().makeScale(-1, 1, 1)) }
  include(k: Form, m?: THREE.Matrix4) {
    const base = this.pos.length / 3, flip = m ? m.determinant() < 0 : false
    if (m) {
      const e = m.elements, n = N3.getNormalMatrix(m).elements, a = k.pos, b = k.nor, pos = this.pos, nor = this.nor
      for (let i = 0; i < a.length; i += 3) {
        const x = a[i], y = a[i + 1], z = a[i + 2], u = b[i], w = b[i + 1], t = b[i + 2]
        pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14])
        const X = n[0] * u + n[3] * w + n[6] * t, Y = n[1] * u + n[4] * w + n[7] * t, Z = n[2] * u + n[5] * w + n[8] * t, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1)
        nor.push(X * l, Y * l, Z * l)
      }
    } else { for (const x of k.pos) this.pos.push(x); for (const x of k.nor) this.nor.push(x) }
    // Mount a wheel once. Further copies of a whole axle or cab already include these shadows.
    for (const { start, end, centre } of k.hubs) {
      v.set(...centre)
      if (m) v.applyMatrix4(m)
      this.hubs.push({ start: base + start, end: base + end, centre: [v.x, v.y, v.z] })
    }
    for (const joint of k.joints) {
      v.set(...joint.centre)
      if (m) v.applyMatrix4(m)
      this.joints.push({ ...joint, start: base + joint.start, end: base + joint.end, centre: [v.x, v.y, v.z] })
    }
    for (const seat of k.seats) this.seats.push({ ...seat, start: base + seat.start, end: base + seat.end })
    for (const x of k.col) this.col.push(x)
    for (const x of k.srf) this.srf.push(x)
    for (const x of k.shade) this.shade.push(x * this.ao)
    for (const [from, to] of [[k.driver, this.driver], [k.under, this.under], [k.idx, this.idx], [k.over, this.over]]) for (let i = 0; i < from.length; i += 3) to.push(from[i] + base, from[i + (flip ? 2 : 1)] + base, from[i + (flip ? 1 : 2)] + base)
    if (k.hubs.length === 1 && k.hubs[0].centre[1] === 0 && m) {
      const [x, r, z] = this.hubs[this.hubs.length - 1].centre
      this.ground(r * 0.45, r * 0.4, 0.09, 0.82, x, z)
    }
    return this
  }

  /** `road` darkens what faces the road close above it, which the sky light alone would leave too bright. */
  done(road = true): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.shade.length
    const shade = new Uint8Array(n)
    for (let i = 0; i < n; i++) {
      const y = this.pos[i * 3 + 1], ny = this.nor[i * 3 + 1]
      const dark = road ? 1 - 0.75 * clamp(0.35 - ny) * clamp(1 - y / 0.7) : 1
      shade[i] = Math.round(255 * clamp(this.shade[i] * dark))
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('surf', new THREE.Float32BufferAttribute(this.srf, 4))
    g.setAttribute('shade', new THREE.BufferAttribute(shade, 1, true))
    const floor = this.under.filter(i => !this.srf[4*i+2]), tyres = this.under.filter(i => this.srf[4*i+2])
    g.setIndex(new THREE.BufferAttribute(new Uint32Array([...this.driver, ...floor, ...tyres, ...this.idx, ...this.over]), 1))
    if (this.driver.length) g.setDrawRange(this.driver.length, Infinity)
    if (this.hubs.length) g.userData.hubs = this.hubs
    if (this.joints.length) g.userData.joints = this.joints
    if (this.seats.length) g.userData.seats = this.seats
    g.computeBoundingSphere(); g.computeBoundingBox()
    return g
  }
}

/** Box with 45 degree edges whose normals run from face to face, so it looks rounded for 44 triangles. */
export function chamfer(w: number, h: number, d: number, r: number) {
  r = Math.min(r, w / 2, h / 2, d / 2)
  if (r <= 0) return new THREE.BoxGeometry(w, h, d)
  const H = [w / 2, h / 2, d / 2], pos: number[] = [], nor: number[] = [], idx: number[] = []
  // Vertex id: corner (3 sign bits) times the axis whose face it belongs to.
  for (const c of range(8)) for (const ax of range(3)) for (const k of range(3)) {
    const s = c & (1 << k) ? 1 : -1
    pos.push(s * (H[k] - (k === ax ? 0 : r))); nor.push(k === ax ? s : 0)
  }
  const id = (c: number, ax: number) => c * 3 + ax
  const tri = (a: number, b: number, c: number) => {
    // Wind every triangle outwards; the box is convex round the origin.
    const p = (i: number) => new THREE.Vector3().fromArray(pos, i * 3), A = p(a), n = p(b).sub(A).cross(p(c).sub(A))
    if (n.lengthSq() < 1e-16) return
    if (n.dot(A.add(p(b)).add(p(c))) < 0) idx.push(a, c, b); else idx.push(a, b, c)
  }
  for (const ax of range(3)) {
    const u = 1 << ((ax + 1) % 3), t = 1 << ((ax + 2) % 3), o = 1 << ax
    for (const s of [0, o]) { tri(id(s, ax), id(s | u, ax), id(s | t, ax)); tri(id(s | u, ax), id(s | u | t, ax), id(s | t, ax)) }
    // Edges that run along this axis join the two other faces.
    const f1 = (ax + 1) % 3, f2 = (ax + 2) % 3
    for (const e of [0, u, t, u | t]) { tri(id(e, f1), id(e | o, f1), id(e, f2)); tri(id(e | o, f1), id(e | o, f2), id(e, f2)) }
  }
  for (const c of range(8)) tri(id(c, 0), id(c, 1), id(c, 2))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx)
  return g
}

function swept(p: THREE.Vector3[], sec: [number, number][], up: V3 | ((i: number) => V3), closed: boolean, cap: boolean, round: boolean, scale?: (i: number) => number) {
  const n = p.length, m = sec.length, pos: number[] = [], nor: number[] = [], idx: number[] = []
  // Outline runs counter-clockwise in (side, up) seen against the direction of travel; make it so.
  let area = 0
  sec.forEach((s, i) => { const t = sec[(i + 1) % m]; area += s[0] * t[1] - t[0] * s[1] })
  if (area < 0) sec = [...sec].reverse()
  const en = sec.map((s, i) => { const t = sec[(i + 1) % m], x = t[1] - s[1], y = s[0] - t[0], l = Math.hypot(x, y) || 1; return [x / l, y / l] })
  const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), frames: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = []
  for (let i = 0; i < n; i++) {
    const a = p[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = p[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
    T.subVectors(b, a).normalize()
    S.crossVectors(T, vec(typeof up === 'function' ? up(i) : up)).normalize(); U.crossVectors(S, T)
    // Keep the width in corners.
    let k = 1
    if (closed || (i > 0 && i < n - 1)) { const e = v.subVectors(p[i], a).normalize(); k = 1 / Math.max(0.5, e.dot(T)) }
    const z = scale ? scale(i) : 1
    frames.push([S.clone(), U.clone(), T.clone()])
    for (let j = 0; j < m; j++) for (const side of round ? [0] : [0, 1]) {
      const s = sec[j]
      v.copy(p[i]).addScaledVector(S, s[0] * k * z).addScaledVector(U, s[1] * z)
      pos.push(v.x, v.y, v.z)
      const e0 = en[(j + m - 1) % m], e1 = en[j], e = round ? [e0[0] + e1[0], e0[1] + e1[1]] : side ? e1 : e0
      v.set(0, 0, 0).addScaledVector(S, e[0]).addScaledVector(U, e[1]).normalize()
      nor.push(v.x, v.y, v.z)
    }
  }
  const c = round ? 1 : 2, row = m * c
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < m; j++) {
    const a = i * row + j * c + (c - 1), b = i * row + ((j + 1) % m) * c, A = ((i + 1) % n) * row + j * c + (c - 1), B = ((i + 1) % n) * row + ((j + 1) % m) * c
    idx.push(a, A, b, b, A, B)
  }
  if (cap && !closed) for (const i of [0, n - 1]) {
    const base = pos.length / 3, t = frames[i][2], s = i ? 1 : -1
    const tris = THREE.ShapeUtils.triangulateShape(sec.map(([x, y]) => new THREE.Vector2(x, y)), [])
    for (let j = 0; j < m; j++) { const o = (i * row + j * c) * 3; pos.push(pos[o], pos[o + 1], pos[o + 2]); nor.push(t.x * s, t.y * s, t.z * s) }
    for (const [a, b, d] of tris) if (i) idx.push(base + a, base + d, base + b); else idx.push(base + a, base + b, base + d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx)
  return g
}
