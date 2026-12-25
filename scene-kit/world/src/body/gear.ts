// Hard parts: the bicycle and the watch. Collects shapes with a finish each and bakes one geometry for gearMaterial.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { gearMaterial } from './fabric'
import { dress, merge } from './mesh'
import type { Shell } from './sdf'
import { DYE, fabric, type Fabric } from './skin'

export interface Finish {
  color?: number; dye?: keyof typeof DYE; rough?: number; metal?: number
  /** clear lacquer, 0..1 */
  coat?: number
  /** up to 5: lights up after dark; above: always lit */
  glow?: number
  cloth?: Fabric
  /** painted graphics: `gp` addresses the sheet drawn in bike.ts */
  decal?: boolean
}
export const BLACK: Finish = { color: 0x141517, rough: 0.42, coat: 0.25 }, RUBBER: Finish = { color: 0x17181a, rough: 0.86 }, STEEL: Finish = { color: 0xb9bdc0, rough: 0.28, metal: 1 }, ALLOY: Finish = { color: 0x8d9194, rough: 0.36, metal: 1 }, DARK: Finish = { color: 0x24272b, rough: 0.34, metal: 0.85 }
export type P = [number, number, number]
const v3 = (p: P) => new THREE.Vector3(...p)
export const place = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)

export class Gear {
  private parts: THREE.BufferGeometry[] = []
  /** `lay` gives the place on cloth or decal sheet; without it the shape's own uv is used, times `size` in metres. */
  add(g: THREE.BufferGeometry, f: Finish, m?: THREE.Matrix4, size: [number, number] = [1, 1], lay?: (x: number, y: number, z: number) => [number, number]) {
    const q = g.clone()
    if (!q.index) q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i))
    const p = q.attributes.position, n = p.count, uv = q.attributes.uv, c = new THREE.Color(f.color ?? 0xffffff), tint = new Float32Array(n * 4), fin = new Float32Array(n * 4), gp = new Float32Array(n * 3), layer = f.decal ? -2 : f.cloth ? fabric(f.cloth) : -1
    for (let i = 0; i < n; i++) {
      const [a, b] = lay ? lay(p.getX(i), p.getY(i), p.getZ(i)) : uv ? [uv.getX(i) * size[0], uv.getY(i) * size[1]] : [0, 0]
      tint.set([c.r, c.g, c.b, f.dye ? DYE[f.dye] : -1], i * 4); fin.set([f.rough ?? 0.5, f.metal ?? 0, f.coat ?? 0, f.glow ?? 0], i * 4); gp.set([a, b, layer], i * 3)
    }
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k)
    q.setAttribute('tint', new THREE.BufferAttribute(tint, 4)); q.setAttribute('fin', new THREE.BufferAttribute(fin, 4)); q.setAttribute('gp', new THREE.BufferAttribute(gp, 3))
    q.setIndex(new THREE.BufferAttribute(Uint32Array.from(q.index!.array), 1))
    if (m) { q.applyMatrix4(m); if (m.determinant() < 0) { const i = q.index!.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t } } }
    this.parts.push(q)
    return this
  }
  box(w: number, h: number, d: number, r: number, f: Finish, m?: THREE.Matrix4) { return this.add(new RoundedBoxGeometry(w, h, d, 1, r), f, m) }
  /** Outline of [radius, height] spun round the y axis. */
  lathe(rows: [number, number][], f: Finish, m?: THREE.Matrix4, seg = 28, size?: [number, number]) { return this.add(new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), seg), f, m, size) }
  /** Lathe with crisp corners: every stretch of the outline gets its own normals. */
  turned(rows: [number, number][], f: Finish, m?: THREE.Matrix4, seg = 28) { for (let i = 0; i < rows.length - 1; i++) this.lathe([rows[i], rows[i + 1]], f, m, seg); return this }
  bolt(at: P, r: number, h: number, f: Finish, rx = 0, rz = 0) {
    const m = place(...at, rx, 0, rz)
    this.turned([[r * 0.5, h * 0.35], [r * 0.5, h], [r * 0.85, h], [r, h * 0.8], [r, 0]].reverse() as [number, number][], f, m, 14)
    return this.add(new THREE.CircleGeometry(r * 0.55, 6).rotateX(-Math.PI / 2).translate(0, h * 0.36, 0), { color: 0x050505, rough: 0.9 }, m)
  }
  /**
   * Swept tube. `r` gives half widths across and up (or one radius) at 0..1 along the way, `bump` adds height at a place
   * and angle. `up` steers the section.
   */
  pipe(pts: P[], r: number | [number, number] | ((t: number) => number | [number, number]), f: Finish, { seg = 24, sides = 12, up = [1, 0, 0] as P, bump, caps = true }: { seg?: number; sides?: number; up?: P; bump?: (s: number, a: number) => number; caps?: boolean } = {}) {
    const c = pts.length === 2 ? new THREE.LineCurve3(v3(pts[0]), v3(pts[1])) : new THREE.CatmullRomCurve3(pts.map(v3), false, 'centripetal'), len = c.getLength()
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], X = v3(up), T = new THREE.Vector3(), Y = new THREE.Vector3(), O = new THREE.Vector3(), W = sides + 1
    const ring = (t: number, k: number) => {
      const g = typeof r === 'function' ? r(t) : r, [a, b] = typeof g === 'number' ? [g, g] : g
      c.getPointAt(t, O); c.getTangentAt(t, T)
      // Carried along the curve, so the section never flips over.
      X.addScaledVector(T, -X.dot(T)).normalize(); Y.crossVectors(T, X)
      for (let i = 0; i <= sides; i++) {
        const w = (i / sides) * Math.PI * 2, h = bump?.(t * len, w) ?? 0, x = Math.cos(w) * (a * k + h), y = Math.sin(w) * (b * k + h)
        pos.push(O.x + X.x * x + Y.x * y, O.y + X.y * x + Y.y * y, O.z + X.z * x + Y.z * y); uv.push((i / sides) * Math.PI * (a + b), t * len)
      }
    }
    if (caps) { ring(0, 0.001); ring(0, 0.8) }
    for (let j = 0; j <= seg; j++) ring(j / seg, 1)
    if (caps) { ring(1, 0.8); ring(1, 0.001) }
    const rows = pos.length / 3 / W
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < sides; i++) { const q = j * W + i; idx.push(q, q + 1, q + W + 1, q, q + W + 1, q + W) }
    const g = new THREE.BufferGeometry()
    g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
    // Close the shading where the tube meets itself.
    const n = g.attributes.normal
    for (let j = 0; j < rows; j++) { const a = j * W, b = a + sides; Y.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); for (const q of [a, b]) n.setXYZ(q, Y.x, Y.y, Y.z) }
    return this.add(g, f)
  }
  /** Melted shape from sdf.ts, in millimetres. */
  melted(s: Shell, f: Finish, m?: THREE.Matrix4, lay?: (x: number, y: number, z: number) => [number, number]) {
    const g = new THREE.BufferGeometry()
    g.setIndex(new THREE.BufferAttribute(s.index, 1)); g.setAttribute('position', new THREE.BufferAttribute(s.position.map((v) => v / 1000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(s.normal, 3))
    return this.add(g, f, m, [1, 1], lay)
  }
  move(x: number, y: number, z: number) { for (const p of this.parts) p.translate(x, y, z); return this }
  /** Add a mirrored copy of everything so far. */
  twin() { const m = new THREE.Matrix4().makeScale(-1, 1, 1); this.parts.push(...this.parts.map((p) => { const q = p.clone().applyMatrix4(m), i = q.index!.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t } return q })); return this }
  with(o: Gear) { this.parts.push(...o.parts); return this }
  geometry() { return merge(this.parts) }
  bake() { return dress(new THREE.Mesh(this.geometry(), gearMaterial)) }
}
