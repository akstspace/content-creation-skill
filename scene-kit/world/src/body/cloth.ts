// Kit for running and for riding. Shirt and shorts are each one soft shape melted together from torso and limbs, modelled in
// a pose half-way through the movement so that no joint has to stretch them far. Millimetres, y up, -z ahead.
import * as THREE from 'three'
import { Curve, cone, ellipsoid, hypot, lines, lip, melt, ramp, shell, type Field, type Shell } from './sdf'
import { arm, leg, loft } from './limbs'
import { merge, mirror, pack, type Weights } from './mesh'
import { DYE, fabric, type Fabric } from './skin'

export type P3 = readonly [number, number, number]
/** Where the joints are while a garment is modelled. The left side is the mirror image. */
export interface Stance { hip: P3; knee: P3; shoulder: P3; elbow: P3; thigh: number; upper: number; fore: number; shank: number }

/** Bones of the clothes. Paired ones are right, then left. */
export const C = { pelvis: 0, spine: 1, chest: 2, shoulder: 3, upper: 5, hip: 7, thigh: 9, hem: 11, shank: 13, ankle: 15, foot: 17, skirt: 19, count: 20 }
const { abs, atan2, exp, max, min, sin, sqrt } = Math
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit = (a: P3): P3 => { const l = hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** The torso as sections along a bent spine: [place, half width, front, back]. */
interface Spine { rows: Curve; /** foot of the spine, tilt there and total bend (radians), length */ y: number; z: number; tilt: number; bend: number; len: number }
/** Straighten: place along the spine and depth in front of it. Again only good until the next question. */
const spot: [number, number] = [0, 0]
function along(s: Spine, y: number, z: number) {
  if (abs(s.bend) < 1e-3) { spot[0] = y - s.y; spot[1] = s.z - z; return spot }
  const R = s.len / s.bend, vy = y - s.y + R * sin(s.tilt), vz = z - s.z + R * Math.cos(s.tilt)
  spot[0] = (atan2(vy, vz) - s.tilt) * R; spot[1] = R - sqrt(vy * vy + vz * vz)
  return spot
}
/** Sections are a little boxier than an ellipse: powers of 2.5. */
function torso(s: Spine, x: number, y: number, z: number, grow = 0) {
  const [t, q] = along(s, y, z), w = s.rows.at(t, 0) + grow, f = s.rows.at(t, 1) + grow, b = s.rows.at(t, 2) + grow
  const h = (f + b) / 2, u = abs(x) / w, v = abs(q - (f - b) / 2) / h
  const e = t < s.rows.from ? (s.rows.from - t) / 45 : t > s.rows.to ? (t - s.rows.to) / 25 : 0
  const u1 = u * sqrt(u), v1 = v * sqrt(v), e1 = e * sqrt(e), k = (u * u1 + v * v1 + e * e1) ** 0.4
  if (k < 1e-3) return -min(w, h)
  return ((k - 1) * k * sqrt(k)) / hypot(u1 / w, v1 / h, e1 / 30)
}
/** The end of a sleeve: a cut across the arm that leaves the rest of the shirt alone. */
const cuff = (S: P3, d: P3, at: number): Field => (x, y, z) => {
  const a = abs(x) - S[0], b = y - S[1], c = z - S[2], t = a * d[0] + b * d[1] + c * d[2]
  return t > 0 && hypot(a - d[0] * t, b - d[1] * t, c - d[2] * t) < 105 ? at - t : 1e3
}

interface Garment {
  shell: Shell
  weigh: (x: number, y: number, z: number) => Weights
  /** distance to the nearest edge and to the nearest seam, in mm */
  hem: Field; seam: Field
  /** fabric, dye on either side of the seam, strength of the folds */
  fab: Fabric; dyes: [number, number]; fold: (x: number, y: number, z: number) => number
  /** straightened place, for laying the weave */
  flat: (x: number, y: number, z: number) => P3
  open?: (x: number, y: number, z: number) => number
}
function garment(g: Garment) {
  const { position: p, normal: n, index } = g.shell, N = p.length / 3, o = new THREE.BufferGeometry()
  const cp = new Float32Array(N * 3), cn = new Float32Array(N * 3), fab = new Float32Array(N * 4), edge = new Float32Array(N * 3), bone = new Uint16Array(N * 4), wt = new Float32Array(N * 4), pos = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], [nx, ny, nz] = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]], a = g.flat(x, y, z), b = g.flat(x + nx, y + ny, z + nz), d = unit(sub(b, a))
    pos.set([x / 1000, y / 1000, z / 1000], i * 3)
    cp.set([a[0] / 1000, a[1] / 1000, a[2] / 1000], i * 3); cn.set(d, i * 3)
    fab.set([fabric(g.fab), g.dyes[0], g.dyes[1], g.fold(x, y, z)], i * 4)
    edge.set([g.hem(x, y, z) / 1000, g.seam(x, y, z) / 1000, g.open?.(x, y, z) ?? 1], i * 3)
    pack(g.weigh(x, y, z), bone, wt, i * 4)
  }
  o.setIndex(new THREE.BufferAttribute(index, 1))
  for (const [k, a, s] of [['position', pos, 3], ['normal', n, 3], ['cp', cp, 3], ['cn', cn, 3], ['fab', fab, 4], ['edge', edge, 3], ['skinWeight', wt, 4]] as const) o.setAttribute(k, new THREE.BufferAttribute(a, s))
  o.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4))
  return o
}
const both = (x: number) => (x >= 0 ? 0 : 1)
const mix = (...e: [number, number][]): Weights => { const m: Weights = new Map(); for (const [b, w] of e) if (w > 1e-3) m.set(b, (m.get(b) ?? 0) + w); return m }

/**
 * Shoulder: chest, half-way, upper arm. Hip: pelvis, half-way, thigh. `trunk` points down the side of the torso; the plane
 * between it and the arm, through the armpit, keeps the ribs from following the sleeve.
 */
function sleeveWeights(st: Stance, chest: (x: number, y: number, z: number) => [number, number][], reach: number, trunk: P3) {
  const S = st.shoulder, d = unit(sub(st.elbow, S)), n = unit(sub(d, trunk)), b = unit([d[0] + trunk[0], d[1] + trunk[1], d[2] + trunk[2]]), pit: P3 = [b[0] * 78 - 40, b[1] * 78, b[2] * 78]
  return (x: number, y: number, z: number) => {
    const s = both(x), v: P3 = [abs(x) - S[0], y - S[1], z - S[2]], low = dot(sub(v, pit), n)
    const a = ramp(-reach * 1.2, reach, dot(v, d)) * max(ramp(-20, 24, low), ramp(-95, -35, dot(v, b) * -1)) * ramp(-100, -45, v[0] + 0.3 * max(0, v[1])), h = 1 - abs(2 * a - 1)
    const out = chest(x, y, z).map(([bone, w]): [number, number] => [bone, w * (a < 0.5 ? 1 - h : 0)])
    return mix(...out, [C.shoulder + s, h], [C.upper + s, a > 0.5 ? 1 - h : 0])
  }
}
function legWeights(st: Stance, hem: (t: number, along: number) => number) {
  const d = unit(sub(st.knee, st.hip))
  return (x: number, y: number, z: number) => {
    const r = ramp(-14, 14, x), out: [number, number][] = []
    for (const s of [0, 1]) {
      const own = s ? 1 - r : r
      if (own < 1e-3) continue
      const v: P3 = [(s ? -x : x) - st.hip[0], y - st.hip[1], z - st.hip[2]], t = dot(v, d), a = ramp(-85, 80, t), h = 1 - abs(2 * a - 1), low = a > 0.5 ? 1 - h : 0, k = hem(t, a)
      out.push([C.pelvis, own * (a < 0.5 ? 1 - h : 0)], [C.hip + s, own * h], [C.thigh + s, own * low * (1 - k)], [C.hem + s, own * low * k])
    }
    return mix(...out)
  }
}
/** A place in the frame of a limb: across, forward, along. The answer is only good until the next question. */
export function limbFrame(from: P3, to: P3, front: P3) {
  const d = unit(sub(to, from)), k = dot(front, d), f = unit([front[0] - d[0] * k, front[1] - d[1] * k, front[2] - d[2] * k]), a = cross(f, [-d[0], -d[1], -d[2]]), o: [number, number, number] = [0, 0, 0]
  return { at(x: number, y: number, z: number): P3 {
    x -= from[0]; y -= from[1]; z -= from[2]
    o[0] = x * a[0] + y * a[1] + z * a[2]; o[1] = x * f[0] + y * f[1] + z * f[2]; o[2] = x * d[0] + y * d[1] + z * d[2]
    return o
  } }
}

/* ------------------------------------------------------------ running */

const TEE: Spine = { y: 880, z: 84, tilt: 0, bend: 0, len: 0, rows: new Curve([[-20, 181, 126, 130], [60, 178, 123, 126], [130, 170, 119, 115], [210, 164, 116, 104], [300, 167, 116, 108], [380, 172, 113, 114], [450, 168, 102, 112], [510, 150, 84, 104], [550, 112, 62, 86], [575, 84, 54, 72]]) }
const NECK_R: P3 = [60, 1462, 68], SHO_R: P3 = [171, 1402, 64], NECK_B: P3 = [66, 1392, -58], SHO_B: P3 = [168, 1312, -106]
/** Chest, back and shoulders without the sleeves. */
function trunk(kind: Kind, x: number, y: number, z: number) {
  const X = sqrt(x * x + 900) // rounded, or the two sides would meet in a crease
  return kind === 'run' ? melt(torso(TEE, x, y, z), cone(X, y, z, NECK_R, SHO_R, 40, 56), 40) : melt(torso(RIDER, x, y, z, 5), cone(X, y, z, NECK_B, SHO_B, 44, 56), 44)
}
export function runShirt(st: Stance) {
  const { shoulder: S, elbow: E } = st, d = unit(sub(E, S)), hemAt = 176, F = limbFrame(S, E, [0, 0.1, -1])
  const one = (x: number, y: number, z: number) => {
    const p = F.at(x, y, z), t = p[2]
    // The sleeve hangs away from the arm at the back and flares towards its edge.
    const r = 60 + 5 * ramp(60, 176, t)
    return sqrt(p[0] ** 2 + ((p[1] + 6 * ramp(0, 170, t)) / 1.04) ** 2) - r + max(0, -t - 6) * 0.75
  }
  const drape = (x: number, y: number, z: number) => {
    // Long soft folds: down from the chest, and fanning out of each armpit.
    const a = atan2(x, TEE.z - z), low = ramp(1330, 1000, y), f = Math.cos(a * 5 + sin(y / 160) * 1.3 + 0.6) * 0.6 + Math.cos(a * 11 + sin(y / 90 + 2) * 1.6) * 0.4
    const px = abs(x) - S[0] + 62, py = y - S[1] + 105, q = hypot(px, py * 0.9), pit = exp(-((q - 45) ** 2) / 5200) * sin(atan2(py, px) * 7 + 1)
    return f * low * 4.2 + pit * 2.4 * ramp(TEE.z, TEE.z - 50, z) + pit * 1.2
  }
  const f: Field = (x, y, z) => {
    const X = abs(x)
    let k = trunk('run', x, y, z)
    if (X > 60) k = melt(k, one(X, y, z), 44)
    return abs(k) < 16 ? k - drape(x, y, z) : k
  }
  const neck = opening('run')
  const sleeve = cuff(S, d, hemAt)
  const bottom: Field = (x, y, z) => y - 902 - 10 * ramp(0, 160, abs(x)) + 8 * ramp(60, 160, z)
  const keep: Field = (x, y, z) => min(neck(x, y, z), sleeve(x, y, z), bottom(x, y, z))
  const g = 14.5, s = lip(shell(f, lines(-356, 356, g), lines(890, 1500, g), lines(-110, 235, g), { eps: 2, keep }), keep, 1.6, turn(neck, 14))
  const under = legWeights(st, () => 0), chest = (x: number, y: number, z: number): [number, number][] => { const k = ramp(1080, 1330, y), w = ramp(1010, 915, y) * 0.75, h = 1 - abs(2 * k - 1)
    // A rising thigh pushes the hem out in front of it: there the shirt moves with the shorts underneath.
    const lift = 0.85 * ramp(1000, 925, y) * ramp(90, 10, z), own: [number, number][] = [[C.skirt, w], [C.pelvis, (k < 0.5 ? 1 - h : 0) * (1 - w)], [C.spine, h * (1 - w)], [C.chest, (k > 0.5 ? 1 - h : 0) * (1 - w)]]
    return [...own.map(([b, v]): [number, number] => [b, v * (1 - lift)]), ...(lift ? [...under(x, y, z)].map(([b, v]): [number, number] => [b, v * lift]) : [])]
  }
  const shirt = garment({
    shell: s, weigh: sleeveWeights(st, chest, 78, [0, -1, 0]), hem: keep, fab: 'jersey', dyes: [DYE.main, DYE.main], flat: (x, y, z) => [x, y, z],
    // Set-in sleeve round the armhole, and a side seam below it.
    seam: (x, y, z) => { const hole = abs(x) - S[0] + 24 - 9 * exp(-(((y - 1360) / 42) ** 2)) - 26 * ramp(1330, 1285, y); return abs(x) > S[0] - 8 ? max(hole, 9) : y > S[1] - 118 ? hole : z - TEE.z + 6 },
    fold: (x, y) => 0.55 + 0.45 * ramp(1300, 1050, y) + 0.3 * ramp(S[0] - 30, S[0] + 40, abs(x)),
  })
  return merge([shirt, collar(f, 'run')])
}
/** Where the neck leaves the shirt: a ball about `at` cuts the opening, `axis` is the way the neck would go. */
const NECK = { run: { at: [0, 1508, 52] as P3, cut: 72, axis: [0, 0.98, -0.2] as P3, wide: 16 }, ride: { at: [0, 1441, -84] as P3, cut: 47, axis: [0, 0.5, -0.86] as P3, wide: 27 } }
type Kind = keyof typeof NECK
/** The cut itself lies out of sight under the band. */
const opening = (kind: Kind): Field => { const { at, cut } = NECK[kind]; return (x, y, z) => hypot(x, y - at[1], z - at[2]) - cut - 7.5 }
/** The hem inside: next to nothing at the neck, where the cloth curves too much for a straight one. */
const turn = (neck: Field, deep: number): Field => (x, y, z) => (neck(x, y, z) < 4 ? 4 : deep)
/** Points round that opening: turn in radians, distance from the middle, height above the cloth. */
function round(f: Field, { at, axis }: { at: P3; axis: P3 }) {
  const up = unit(axis), side = unit(cross(up, [0, 0, 1])), fwd = cross(side, up)
  return (a: number, r: number, lift: number): P3 => {
    const spot = (t: number) => [0, 1, 2].map((c) => at[c] + r * ((side[c] * Math.cos(a) + fwd[c] * sin(a)) * Math.cos(t) + up[c] * sin(t))) as unknown as P3
    // Swing down from the axis until the cloth is met.
    let hi = 1.2, lo = hi
    while (lo > -1.4 && f(...spot(lo)) > 0) { hi = lo; lo -= 0.08 }
    for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (f(...spot(m)) < 0) lo = m; else hi = m }
    const q = spot((lo + hi) / 2), [x, y, z] = q, n = unit([f(x + 5, y, z) - f(x - 5, y, z), f(x, y + 5, z) - f(x, y - 5, z), f(x, y, z + 5) - f(x, y, z - 5)])
    return [x + n[0] * lift, y + n[1] * lift, z + n[2] * lift]
  }
}
/** Rings of `R` points from the outside to the middle, joined up. */
function rings(P: number[], n: number, R: number) {
  const I: number[] = [], o = new THREE.BufferGeometry()
  for (let i = 0; i < n; i++) for (let j = 0; j < R - 1; j++) { const q = i * R + j; I.push(q, q + 1, q + R + 1, q, q + R + 1, q + R) }
  o.setIndex(new THREE.BufferAttribute(Uint32Array.from(I), 1)); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.computeVertexNormals()
  // The first ring and the last are the same place.
  const N = o.attributes.normal as THREE.BufferAttribute, v = new THREE.Vector3(), w = new THREE.Vector3()
  for (let j = 0; j < R; j++) { v.fromBufferAttribute(N, j).add(w.fromBufferAttribute(N, n * R + j)).normalize(); N.setXYZ(j, v.x, v.y, v.z); N.setXYZ(n * R + j, v.x, v.y, v.z) }
  return o
}
/** Ribbed band round the neck. */
function collar(f: Field, kind: Kind) {
  const { cut, wide } = NECK[kind], n = 56, P: number[] = [], place = round(f, NECK[kind])
  const rows = [[wide, -0.6], [wide - 1, 2.4], [wide * 0.6, 3.2], [2, 3.4], [-2, 2.8], [-3.4, 0.4], [-3, -1.2], [-2, -9]], R = rows.length
  for (let i = 0; i <= n; i++) for (const [w, lift] of rows) P.push(...place((i / n) * Math.PI * 2, cut + w, lift))
  const o = rings(P, n, R)
  let k = -1
  return garment({
    shell: { position: Float32Array.from(P), normal: o.attributes.normal.array as Float32Array, index: o.index!.array as Uint32Array }, weigh: () => mix([C.chest, 1]), hem: () => 60, seam: () => -60, fab: 'lycra', dyes: [DYE.main, DYE.main], fold: () => 0,
    // The ribs run across the band. Called twice for every point, the second time for its direction.
    flat: () => { k++; const v = k >> 1; return [Math.floor(v / R) * 8.6, rows[v % R][0], (k & 1) as number] },
  })
}
/** Loose split shorts. */
export function runShorts(st: Stance) {
  const H = st.hip, L = 232, F = limbFrame(H, st.knee, [0, 0, -1])
  const hips: Spine = { y: 850, z: 74, tilt: 0, bend: 0, len: 0, rows: new Curve([[10, 164, 100, 112], [60, 171, 104, 118], [110, 166, 102, 112], [160, 154, 99, 98], [200, 146, 97, 90]]) }
  const tube = (x: number, y: number, z: number) => {
    const p = F.at(x, y, z), k = ramp(0, L, p[2]), a = p[0] > 0 ? 90 + 8 * k : 78 + 2 * k, b = 88 + 9 * k, w = hypot(p[0] / a, (p[1] + 2) / b)
    // Pleats that open towards the edge.
    const fold = Math.cos(atan2(p[1], p[0]) * 9 + 0.7) * 3.4 * k * k + Math.cos(atan2(p[1], p[0]) * 4 + 2) * 2 * k
    return (w - 1) * min(a, b) - fold + max(0, -p[2] - 25) * 0.8
  }
  const f: Field = (x, y, z) => {
    const l = x < -60 ? 0 : tube(x, y, z), r = x > 60 ? 0 : tube(-x, y, z), legs = x > 60 ? l : x < -60 ? r : melt(l, r, 6 + 16 * ramp(800, 880, y))
    let k = melt(torso(hips, x, y, z), legs, 26)
    if (abs(k) < 14) k -= 1.8 * sin((y + abs(x) * 0.9) / 11 + 1) * exp(-((y - 885) ** 2) / 900) * ramp(20, -30, z)
    // Pressed flat where the shirt hangs over it.
    return k + 12 * ramp(890, 935, y)
  }
  const edge: Field = (x, y, z) => { const p = F.at(abs(x), y, z); return L - p[2] - 30 * exp(-(((p[1] + 8) / 13) ** 2)) * ramp(20, 70, p[0]) }
  const keep: Field = (x, y, z) => min(edge(x, y, z), 985 - y)
  const s = lip(shell(f, lines(-215, 215, 13.2), lines(700, 1000, 13.2), lines(-90, 205, 13.2), { eps: 1.6, keep }), keep, 1.4, (x, y, z) => { const p = F.at(abs(x), y, z); return p[0] > 0 && abs(p[1] + 8) < 40 ? 4 : 24 })
  return garment({
    shell: s, weigh: legWeights(st, (t) => 0.9 * ramp(70, L, t)), hem: edge, fab: 'lycra', dyes: [DYE.dark, DYE.dark], flat: (x, y, z) => [x, y, z],
    seam: (x, y, z) => { const p = F.at(abs(x), y, z); return p[0] > 0 ? p[1] + 8 : 40 }, fold: () => 0.8,
    open: (x, y) => ramp(0, 60, abs(x) + max(0, y - 850)) * 0.45 + 0.55,
  })
}

/* ------------------------------------------------------------ riding */

const RIDER: Spine = { y: 962, z: 186, tilt: 0.24, bend: 0.7, len: 525, rows: new Curve([[0, 148, 84, 88], [60, 166, 92, 98], [130, 152, 96, 88], [210, 141, 96, 82], [300, 150, 98, 88], [380, 160, 99, 92], [440, 150, 84, 88], [490, 104, 58, 66], [525, 66, 48, 52]]) }
const flatten = (x: number, y: number, z: number): P3 => { const [t, q] = along(RIDER, y, z); return [x, t, q] }

/** Belly, seat and thighs in tight shorts. */
function hips(st: Stance): Field {
  const bare = leg(st.thigh, st.shank), F = limbFrame(st.hip, st.knee, [0, 0.7, -0.7])
  const tube = (x: number, y: number, z: number) => { const p = F.at(x, y, z); return bare.dist(p[0], p[1], max(p[2], -10) - st.thigh, 2.4) + max(0, -20 - p[2]) * 0.8 }
  const thigh: Field = (x, y, z) => (x > 60 ? tube(x, y, z) : x < -60 ? tube(-x, y, z) : melt(tube(x, y, z), tube(-x, y, z), 8))
  return (x, y, z) => melt(melt(torso(RIDER, x, y, z, 1.5), thigh(x, y, z), 34), ellipsoid(abs(x) - 74, y - 1010, z - 214, 78, 84, 80), 30)
}
/** Shirt and shorts bend alike where one lies on the other. */
function waist(st: Stance) {
  const under = legWeights(st, () => 0)
  return (x: number, y: number, z: number): [number, number][] => {
    const t = along(RIDER, y, z)[0], k = ramp(150, 390, t), h = 1 - abs(2 * k - 1), low = ramp(265, 200, t)
    return [[C.pelvis, (k < 0.5 ? 1 - h : 0) * (1 - low)], [C.spine, h * (1 - low)], [C.chest, k > 0.5 ? 1 - h : 0], ...(low ? [...under(x, y, z)].map(([b, v]): [number, number] => [b, v * low]) : [])]
  }
}
export function rideShirt(st: Stance) {
  const { shoulder: S, elbow: E } = st, d = unit(sub(E, S)), len = st.upper * 0.56, bare = arm(st.upper, st.fore), F = limbFrame(S, E, [-0.5, 1, -0.1]), below = hips(st)
  const one = (x: number, y: number, z: number) => { const p = F.at(x, y, z); return bare.dist(p[0], p[1], max(p[2], 10) - st.upper, 3.4 + 2 * ramp(20, -30, p[2] - 40)) + max(0, 4 - p[2]) * 0.8 }
  const f: Field = (x, y, z) => {
    const X = abs(x)
    let k = trunk('ride', x, y, z)
    // Over the shorts at the bottom.
    if (y < 1150) k = min(k, below(x, y, z) - 5.5)
    if (X > 60) k = melt(k, one(X, y, z), 34)
    if (abs(k) > 14) return k
    const [t, q] = along(RIDER, y, z)
    // The front is folded together by the bent position, the back is stretched smooth.
    k -= 3.1 * sin(t / 15 + 0.7 * sin(X / 34 + 1)) * exp(-((t - 215) ** 2) / 7200) * ramp(20, 90, q) * (1 - 0.6 * ramp(60, 140, X))
    // Three pockets.
    k -= 3.2 * ramp(-30, -74, q) * ramp(96, 104, t) * ramp(212, 200, t) * ramp(118, 108, X)
    const p = F.at(X, y, z)
    return k - 1.6 * sin(p[2] / 9 + p[0] / 24) * exp(-((p[2] - 40) ** 2) / 2400) * ramp(6, -30, p[1])
  }
  const neck = opening('ride')
  const sleeve = cuff(S, d, len)
  // Cut long at the back and short in front, above the crease of the thighs.
  const bottom: Field = (_x, y, z) => { const [t, q] = along(RIDER, y, z); return min(t - 92 + 30 * ramp(0, -80, q) - 84 * ramp(-30, 80, q), y < 1150 ? 124 - q + 60 * ramp(1110, 1150, y) : 99) }
  const keep: Field = (x, y, z) => min(neck(x, y, z), sleeve(x, y, z), bottom(x, y, z))
  const g = 15, s = lip(shell(f, lines(-300, 300, g), lines(960, 1490, g), lines(-330, 330, g), { eps: 1.8, keep }), keep, 1.6, turn(neck, 8))
  const shirt = garment({
    shell: s, weigh: sleeveWeights(st, waist(st), 58, [0, -0.67, 0.74]), hem: keep, fab: 'jersey', dyes: [DYE.main, DYE.main], flat: flatten,
    // Armhole and side seam; their product keeps its sign wherever neither of them runs.
    seam: (x, y, z) => { const [a, q] = along(RIDER, y, z), t = dot([abs(x) - S[0], y - S[1], z - S[2]], d) + 6 - 90 * ramp(350, 300, a), side = a > 372 ? 99 : q - 4; return min(abs(t), abs(side)) * (t * side < 0 ? -1 : 1) },
    fold: (_x, y, z) => { const [t, q] = along(RIDER, y, z); return 0.25 + 0.6 * exp(-((t - 200) ** 2) / 9000) * ramp(-10, 60, q) },
  })
  return merge([shirt, collar(f, 'ride')])
}
export function rideShorts(st: Stance) {
  const L = st.thigh - 158, F = limbFrame(st.hip, st.knee, [0, 0.7, -0.7]), body = hips(st), rise = waist(st)
  const f: Field = (x, y, z) => {
    const k = body(x, y, z)
    if (abs(k) > 14) return k
    const p = F.at(abs(x), y, z)
    return k - 1.6 * sin(p[2] / 10 + p[0] / 40) * exp(-((p[2] + 2) ** 2) / 1900) * ramp(0, 60, p[1])
  }
  const edge: Field = (x, y, z) => L - F.at(abs(x), y, z)[2]
  const keep: Field = (x, y, z) => min(edge(x, y, z), 235 - along(RIDER, y, z)[0])
  const g = 14, s = lip(shell(f, lines(-190, 190, g), lines(740, 1225, g), lines(-190, 320, g), { eps: 1.6, keep }), keep, 1.4, () => 14)
  return garment({
    // The silicone band at the knee is a finer cloth, set off by a line of trim.
    shell: s, weigh: (x, y, z) => mix(...rise(x, y, z)), hem: edge, fab: 'lycra', dyes: [DYE.dark, DYE.dark], flat: (x, y, z) => { const p = F.at(abs(x), y, z), k = ramp(-60, 60, p[2]), q = flatten(x, y, z); return [p[0] * k + abs(q[0]) * (1 - k), p[2] * k - q[1] * (1 - k), p[1] * k + q[2] * (1 - k)] },
    seam: (x, y, z) => { const p = F.at(abs(x), y, z); return p[0] > 0 ? p[1] + 14 + p[2] * 0.12 : 60 }, fold: () => 0.18,
    open: (x, y) => 0.5 + 0.5 * ramp(0, 50, abs(x) + max(0, y - 1000)),
  })
}

/** Bare skin inside the collar. There is no neck, its owner never sees it: a low dome closes the opening. */
export function yoke(kind: Kind, bone: number) {
  const n = 40, R = 9, place = round((x, y, z) => trunk(kind, x, y, z), NECK[kind]), rim = Array.from({ length: n + 1 }, (_, i) => place((i / n) * Math.PI * 2, NECK[kind].cut + 3, -4)), up = unit(NECK[kind].axis), P: number[] = []
  const mid = [0, 1, 2].map((c) => rim.slice(0, n).reduce((a, p) => a + p[c] / n, 0))
  for (const p of rim) for (let j = 0; j < R; j++) { const a = (j / (R - 1)) * Math.PI / 2, k = Math.cos(a), h = 30 * sin(a); P.push(...mid.map((m, c) => (m + (p[c] - m) * k + up[c] * h) / 1000)) }
  const o = rings(P, n, R), count = P.length / 3
  for (let i = 0; i <= n; i++) o.attributes.normal.setXYZ(i * R + R - 1, ...(up as [number, number, number]))
  const all = (v: number[]) => Float32Array.from({ length: count * 4 }, (_, i) => v[i % 4])
  o.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(all([bone, 0, 0, 0])), 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(all([1, 0, 0, 0]), 4))
  o.setAttribute('photo', new THREE.BufferAttribute(all([0, 0, 0, 0]), 4)); o.setAttribute('look', new THREE.BufferAttribute(all([0, 0, 0.15, 0.7]), 4))
  return o
}

/** Sock from the cuff down into the shoe, modelled in the space of the leg. */
export function sock(side: 1 | -1, st: Stance, up: number) {
  const l = leg(st.thigh, st.shank), S = st.shank, s = side > 0 ? 0 : 1, round = 0.24
  const g = loft(l, {
    from: S - up, to: S + 36, rings: 24, around: 32, ease: (u) => (u < 0.12 ? u * 0.12 : 0.0144 + ((u - 0.12) / 0.88) * 0.9856),
    grow: (_a, t) => 2.3 * ramp(S - up - 0.5, S - up + 1.6, t) - 0.7 * ramp(S - up + 22, S - up + 27, t),
    weigh: (t) => { const u = (t - S + 6) / 34, h = ramp(1, 0, abs(u)); return mix([C.shank + s, u < 0 ? 1 - h : 0], [C.ankle + s, h], [C.foot + s, u > 0 ? 1 - h : 0]) },
    extra: {
      cp: (a, t) => [((a - Math.PI) / (Math.PI * 2)) * round, t / 1000, 0], cn: () => [0, 0, 1],
      fab: () => [fabric('sock'), DYE.sock, DYE.trim, 0.12], edge: (_a, t) => [(t - S + up) / 1000, -1, 1],
    },
  })
  return side > 0 ? g : mirror(g)
}
