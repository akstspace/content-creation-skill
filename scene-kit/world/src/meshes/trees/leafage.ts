import * as THREE from 'three'
import { barkWidth, matOf, type Bark, type Cell } from './pictures'

const V = () => new THREE.Vector3()
const ce = V(), mid = V(), nn = V(), q0 = V(), q1 = V()

interface Flat { p: THREE.Vector3[]; uv: number[]; ao: number[] }
export interface Card {
  cell: Cell
  /** Where the stem starts, the direction it grows in and the direction across. Both of unit length. */
  at: THREE.Vector3; up: THREE.Vector3; side: THREE.Vector3
  /** Width in metres of the whole picture cell */ size: number
  /** Light direction normal, rounded a little from corner to corner */ n: THREE.Vector3; round?: number
  color: THREE.Color; ao: number
  /** Fold along the diagonal, share of the size */ fold?: number
  mirror?: boolean
  /** Phase, lean per metre of height is added by `lean` */ phase: number; branch: number; flutter: number
  /** Start this far (share of the height) below `at` */ sink?: number
  /** Light left at the stem end, 0..1 */ foot?: number
  /** Squeeze sideways */ wide?: number
}

/** The four corners of a card, foot left, foot right, top right, top left, with their place in the picture. */
function flat(o: Card): Flat {
  const { cell: c, at, up, side, size } = o, t = c.turned, w = size * (t ? c.h : c.w) * (o.wide ?? 1), h = size * (t ? c.w : c.h), b = t ? 0.5 : c.base, sink = (o.sink ?? 0) * h
  ce.crossVectors(side, up).multiplyScalar((o.fold ?? 0) * size)
  const p: THREE.Vector3[] = [], uv: number[] = [], ao: number[] = []
  for (let i = 0; i < 4; i++) {
    const x = i === 1 || i === 2 ? 1 : 0, y = i > 1 ? 1 : 0, m = o.mirror ? 1 - x : x
    p.push(V().copy(at).addScaledVector(side, (x - (o.mirror ? 1 - b : b)) * w).addScaledVector(up, y * h - sink).addScaledVector(ce, i % 2 ? 1 : -1))
    uv.push(t ? c.x0 + (c.x1 - c.x0) * y : c.x0 + (c.x1 - c.x0) * m, t ? c.y0 + (c.y1 - c.y0) * m : c.y1 + (c.y0 - c.y1) * y)
    ao.push(o.ao * (y ? 1 : o.foot ?? 0.82))
  }
  return { p, uv, ao }
}

/** Collects bark tubes and leaf cards into one geometry for the `foliage` material. */
export class Leafage {
  private cap = 4096; private n = 0
  private pos = new Float32Array(this.cap * 3); private nor = new Int8Array(this.cap * 4); private tint = new Uint16Array(this.cap * 4); private uv = new Float32Array(this.cap * 2); private mat = new Float32Array(this.cap); private sway = new Uint16Array(this.cap * 4)
  private i: number[] = []
  /** Lean of the whole plant in metres at a height. */
  constructor(private lean: (y: number) => number = () => 0) {}
  get triangles() { return this.i.length / 3 }
  private grow() {
    this.cap *= 2
    const f = <T extends Float32Array | Int8Array | Uint16Array>(a: T, k: number) => { const b = new (a.constructor as new (n: number) => T)(this.cap * k); b.set(a as never); return b }
    this.pos = f(this.pos, 3); this.nor = f(this.nor, 4); this.tint = f(this.tint, 4); this.uv = f(this.uv, 2); this.mat = f(this.mat, 1); this.sway = f(this.sway, 4)
  }
  vert(p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, ao: number, u: number, v: number, mat: number, phase = 0, branch = 0, flutter = 0, rigid = false) {
    if (this.n === this.cap) this.grow()
    const i = this.n++, a = i * 3, b = i * 4, S = 65535, one = (x: number) => (x <= 0 ? 0 : x >= 1 ? S : x * S)
    this.pos[a] = p.x; this.pos[a + 1] = p.y; this.pos[a + 2] = p.z
    this.nor[b] = n.x * 127; this.nor[b + 1] = n.y * 127; this.nor[b + 2] = n.z * 127
    // Colours go up to 4 (they multiply a picture), movement up to a metre.
    this.tint[b] = one(c.r / 4); this.tint[b + 1] = one(c.g / 4); this.tint[b + 2] = one(c.b / 4); this.tint[b + 3] = one(ao)
    this.uv[i * 2] = u; this.uv[i * 2 + 1] = v; this.mat[i] = mat
    this.sway[b] = one(phase); this.sway[b + 1] = rigid ? 0 : one(this.lean(p.y)); this.sway[b + 2] = one(branch); this.sway[b + 3] = one(flutter)
    return i
  }
  tri(...i: number[]) { for (const k of i) this.i.push(k) }

  /** A flat card, two triangles; with `bow` it curves lengthwise by that share of its length and takes four. */
  card(o: Card, bow = 0) {
    const f = flat(o), k = (o.round ?? 0.5) / o.size, first = this.n, L = o.cell.layer, rows = bow ? 2 : 1
    mid.copy(f.p[0]).add(f.p[2]).multiplyScalar(0.5)
    if (bow) ce.crossVectors(o.side, o.up).normalize()
    for (let r = 0; r <= rows; r++) for (let e = 0; e < 2; e++) {
      const t = r / rows, a = e, b = e ? 2 : 3
      q0.copy(f.p[a]).lerp(f.p[b], t)
      if (bow) q0.addScaledVector(ce, bow * o.size * (r === 1 ? 0.5 : -0.35)) // the middle comes up, both ends go down
      nn.copy(q0).sub(mid).multiplyScalar(k).add(o.n).normalize()
      this.vert(q0, nn, o.color, THREE.MathUtils.lerp(f.ao[a], f.ao[b], t), THREE.MathUtils.lerp(f.uv[a * 2], f.uv[b * 2], t), THREE.MathUtils.lerp(f.uv[a * 2 + 1], f.uv[b * 2 + 1], t), L, o.phase, o.branch, o.flutter * t)
    }
    for (let r = 0; r < rows; r++) { const a = first + r * 2; this.tri(a, a + 1, a + 3, a, a + 3, a + 2) }
    return first
  }

  /** The actual point on a bent spray, using the same triangle split as card().
   * x is left to right, y from the stem to the tip. */
  onSpray(first: number, x: number, y: number) {
    const row = Math.min(1, Math.floor(2 * y)), v = 2 * y - row, a = first + 2 * row
    const q = V().fromArray(this.pos, a * 3).multiplyScalar(1 - Math.max(x, v))
    q.addScaledVector(q0.fromArray(this.pos, 3 * (a + (x > v ? 1 : 2))), Math.abs(x - v))
    return q.addScaledVector(q0.fromArray(this.pos, 3 * (a + 3)), Math.min(x, v))
  }

  /** Individual leaves. Close to the ground a second segment bows the midrib,
   * with a darker stalk and a little more flutter at the exposed edges. */
  leaf(c: Cell, at: THREE.Vector3, up: THREE.Vector3, side: THREE.Vector3, len: number, n: THREE.Vector3, color: THREE.Color, ao: number, fold: number, curl: number, phase: number, branch: number, flutter: number, stemFlutter = 0) {
    const w = (len * c.w) / c.h, first = this.n, rows = at.y < 4.5 ? 2 : 1
    ce.crossVectors(side, up).normalize()
    for (let r = 0; r <= rows; r++) for (let e = -1; e <= 1; e++) {
      const t = r / rows, bend = curl * t * t, open = 1 - Math.abs(t - .5) * .8
      q0.copy(at).addScaledVector(up, t * len * (1 - curl * curl * .4)).addScaledVector(side, e * .5 * w).addScaledVector(ce, (e ? fold * w * .5 * open : 0) - bend * len)
      q1.copy(n).addScaledVector(side, -e * .5 * open).addScaledVector(up, bend * .6).normalize()
      const amplitude = stemFlutter + t * flutter * (1 + e * .32)
      this.vert(q0, q1, color, ao * (.77 + .23 * t), c.x0 + ((c.x1 - c.x0) * (e + 1)) / 2, THREE.MathUtils.lerp(c.y1, c.y0, t), c.layer, phase, branch, amplitude)
    }
    for (let r = 0; r < rows; r++) for (let i = 0; i < 2; i++) {
      const a = first + 3 * r + i
      this.tri(a, a + 1, a + 4, a, a + 4, a + 3)
    }
  }
  /** A tube along points, with the bark running lengthwise. `shape` changes the radius round the trunk and along it, `tone` the colour. */
  tube(pts: THREE.Vector3[], r: number[], sides: number, bark: Bark | null, color: THREE.Color, o: { rigid?: boolean; ao?: (p: THREE.Vector3) => number; shape?: (a: number, y: number, k: number, i: number) => number; tone?: (c: THREE.Color, p: THREE.Vector3, a: number) => void; phase?: number; branch?: number[]; cap?: boolean; v0?: number; round?: number; /** Rings lie level up to this height, so that a leaning trunk still stands flat on the ground */ level?: number } = {}) {
    const N = pts.length, S = sides + 1, tan = V(), nx = V(), nz = V(), grid = new Float32Array(N * S * 3), mat = matOf(bark), c = V(), tone = new THREE.Color()
    const bw = barkWidth(bark), round = o.round ?? Math.max(1, Math.round((Math.PI * 2 * r[Math.min(N - 1, 3)]) / bw)) * bw
    let v = o.v0 ?? 0
    const vs: number[] = []
    for (let i = 0; i < N; i++) {
      tan.copy(pts[Math.min(N - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize()
      if (o.level !== undefined) tan.lerp(q1.set(0, 1, 0), 1 - THREE.MathUtils.smoothstep(pts[i].y, o.level, o.level + 0.8)).normalize()
      if (!i) { nx.set(1, 0, 0); if (Math.abs(tan.x) > 0.8) nx.set(0, 0, 1) } else v += pts[i].distanceTo(pts[i - 1])
      nx.addScaledVector(tan, -nx.dot(tan)).normalize(); nz.crossVectors(tan, nx)
      vs.push(v)
      for (let k = 0; k < S; k++) {
        const a = ((k % sides) / sides) * Math.PI * 2, rr = r[i] * (o.shape ? o.shape(a, pts[i].y, i / (N - 1), i) : 1), g = (i * S + k) * 3, x = Math.cos(a) * rr, z = Math.sin(a) * rr
        grid[g] = pts[i].x + nx.x * x + nz.x * z; grid[g + 1] = pts[i].y + nx.y * x + nz.y * z; grid[g + 2] = pts[i].z + nx.z * x + nz.z * z
      }
    }
    const first = this.n
    for (let i = 0; i < N; i++) for (let k = 0; k < S; k++) {
      const l = (i * S + ((k + sides - 1) % sides)) * 3, e = (i * S + ((k + 1) % sides)) * 3, d = (Math.max(0, i - 1) * S + k) * 3, u = (Math.min(N - 1, i + 1) * S + k) * 3, g = (i * S + k) * 3
      const ax = grid[e] - grid[l], ay = grid[e + 1] - grid[l + 1], az = grid[e + 2] - grid[l + 2], bx = grid[u] - grid[d], by = grid[u + 1] - grid[d + 1], bz = grid[u + 2] - grid[d + 2]
      nn.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx).normalize()
      c.set(grid[g], grid[g + 1], grid[g + 2])
      tone.copy(color)
      if (o.tone) o.tone(tone, c, ((k % sides) / sides) * Math.PI * 2)
      this.vert(c, nn, tone, o.ao ? o.ao(c) : 1, (k / sides) * round, vs[i], mat, o.phase ?? 0, o.branch?.[i] ?? 0, 0, o.rigid)
    }
    for (let i = 0; i < N - 1; i++) for (let k = 0; k < sides; k++) { const a = first + i * S + k, b = a + S; this.tri(a, a + 1, b, a + 1, b + 1, b) }
    if (o.cap) for (let k = 1; k < sides - 1; k++) { const a = first + (N - 1) * S; this.tri(a, a + k, a + k + 1) }
  }
  /** An upright box with sharp edges, standing on y. */
  slab(w: number, h: number, d: number, x: number, y: number, z: number, bark: Bark | null, color: THREE.Color, ao = 1) {
    const mat = matOf(bark), n = V(), p = V()
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [2, 1], [2, -1]] as [number, number][]) {
      const first = this.n
      n.set(0, 0, 0).setComponent(ax, s)
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        // Going round the outside, so that every face looks outwards
        if (ax === 0) p.set(s, j, -s * i); else if (ax === 1) p.set(i, s, -j); else p.set(s * i, j, s)
        p.set(x + (p.x * w) / 2, y + ((p.y + 1) * h) / 2, z + (p.z * d) / 2)
        this.vert(p, n, color, ao * (ax !== 1 && j < 0 ? 0.6 : 1), ax === 0 ? p.z : p.x, ax === 1 ? p.z : p.y, mat, 0, 0, 0, true)
      }
      this.tri(first, first + 1, first + 2, first, first + 2, first + 3)
    }
  }
  done(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), { n } = this
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true))
    g.setAttribute('tint', new THREE.BufferAttribute(this.tint.slice(0, n * 4), 4, true))
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2))
    g.setAttribute('mat', new THREE.BufferAttribute(this.mat.slice(0, n), 1))
    g.setAttribute('sway', new THREE.BufferAttribute(this.sway.slice(0, n * 4), 4, true))
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1))
    g.computeBoundingBox(); g.computeBoundingSphere()
    return g
  }
}
