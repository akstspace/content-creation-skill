import * as THREE from 'three'
import { driver, passenger } from './driver'
import { GLASS } from './car'
import { blob, fillet, lerp, range, sd, smax, steps, type Fn } from './curves'
import { onto, plate } from './fittings'
import { Form, move, type Look, type P, type Tri, type V3 } from './form'
import { headlamp, type Guide, type LampStyle } from './lamps'
import { printPlane, rightHandDrive, word } from './prints'
import { carve, etch, even, groove, hit, seam, shell, sink, split, type Area, type Cut, type Field, inArea } from './shell'
import { CHROME, DARK, GLOSS, RUBBER, TRIM, carWheel, type Rim } from './wheel'

type Poly = [number, number, number?][]
/** Glass in a side, as z0, z1, y0, y1; `side` 1 is where the pavement is, -1 the other one, without it both. A door reaches down to the step. */
export interface Pane { at: [number, number, number, number]; r?: number; side?: 1 | -1; posts?: number[]; /** wide posts in the paint of the body, half this wide */ painted?: number; door?: boolean; frame?: Look }
/** Buses and vans that are a box: straight sides with rounded corners, front towards -z. */
export interface CoachSpec {
  length: number; width: number; height: number; axles: number[]; wheel: { r: number; w: number; rim: number; style: Rim; look?: Look }
  /** Two tyres on each side at the back */ dual?: boolean
  sill: number; /** where the box begins, if there is a bonnet before it */ front?: number
  kc: number; kr: number; nose: Fn; bow: number; tail: Fn; bowR: number; crown: number; lean: Fn
  panes: Pane[]; ws: Poly; rw?: Poly; /** windows of an upper deck, front and back */ upper?: Poly; /** black round the windscreen */ mask?: Poly
  paint: Look; livery?: [Area, Look][]; clad?: number
  lampF?: Poly; lamp?: LampStyle; guide?: Guide; /** round lamps at the back: x, y, colour */ lampR: [number, number, number][]
  /** Upright lines between panels */ seams?: number[]
  floors: { y: number; from: number; to: number; pitch?: number }[]; seat?: number; poles?: number
  sign?: { text: string; y: number; w: number; h: number; color?: string; z?: number }
  tint?: number; plateF?: number; plateR?: number; plates?: 'trade' | 'light'
  extra?: (k: Form, on: Hits, near: boolean, kerb: 1 | -1) => void
  farExtra?: (k: Form) => void
}
export interface Hits { F: Field; front(x: number, y: number): P; back(x: number, y: number): P; side(z: number, y: number, s?: number): P }

const box = (s: CoachSpec): Field => {
  const zf = s.front ?? -s.length / 2, zr = s.length / 2
  return (x, y, z) => {
    const ax = Math.abs(x), q = x * x, side = ax - s.width / 2 - s.lean(y), f = zf + s.nose(y) + s.bow * q + s.bow * q * q * 0.6 - z, b = z - zr + s.tail(y) + s.bowR * q, top = y - s.height + s.crown * q
    return smax(smax(smax(side, f, s.kc), b, s.kc), top, s.kr)
  }
}
const hits = (s: CoachSpec, F: Field): Hits => ({
  F, front: (x, y) => hit(F, [x, y, (s.front ?? -s.length / 2) + 0.9], [0, 0, -1]), back: (x, y) => hit(F, [x, y, s.length / 2 - 0.9], [0, 0, 1]),
  side: (z, y, e = 1) => { const p = hit(F, [0.5, y, z], [1, 0, 0]); return e > 0 ? p : { ...p, x: -p.x, nx: -p.nx } },
})
const mirrored = new THREE.Matrix4().makeScale(-1, 1, 1), half = (p: Poly): Poly => [...p, ...[...p].reverse().map(([x, y, r]) => [-x, y, r] as [number, number, number?])]
const copy = (T: Tri[]) => { const m = new Map<P, P>(), c = (p: P) => { let q = m.get(p); if (!q) m.set(p, (q = { ...p })); return q }; return T.map(([a, b, d]) => [c(a), c(b), c(d)] as Tri) }

export function coach(s: CoachSpec, q = 1): Form {
  const k = new Form(q), near = q >= 1, F = box(s), on = hits(s, F), zf = s.front ?? -s.length / 2, zr = s.length / 2, W = s.width / 2, R = s.wheel.r, kerb: 1 | -1 = rightHandDrive() ? -1 : 1
  const w = W - 0.42, top = s.height - 0.42, L = zr - zf
  const inset = Math.max(0.6, s.nose(top) + 0.34)
  const whole = shell(F, { w, zf: zf + inset, zr: zr - 0.6, top, corner: near ? 6 : 2, rows: () => steps(s.sill, top, near ? 5 : 3), roll: () => steps(0, Math.PI / 2, near ? 6 : 3).slice(1, -1), xs: steps(0, w, near ? 4 : 2), zs: steps(zf + inset, zr - 0.6, near ? Math.round(L * 1.1) : 7) })
  const gap = R * 1.13, cy = R * 1.02, axles = s.axles.filter((a) => a - gap > zf)
  for (const e of [1, -1] as const) {
    const f = new Form(q), kerbside = e === kerb
    let T = copy(whole)
    const only = (test: (p: P) => boolean, fn: (T: Tri[]) => Tri[]) => { const a: Tri[] = [], b: Tri[] = []; for (const t of T) (test(t[0]) || test(t[1]) || test(t[2]) ? a : b).push(t); if (a.length) for (const t of fn(a)) b.push(t); T = b }
    const line = (cut: Cut, test: (p: P) => boolean) => { if (near) only(test, (t) => seam(t, even(cut), F)) }
    // Wheel arches with a rubber lip and a dark box behind
    for (const a of axles) {
      const d = (p: P) => Math.hypot(p.z - a, Math.max(0, p.y - cy)) - gap
      only((p) => p.x > w && Math.abs(p.z - a) < gap + 0.12 && p.y < cy + gap + 0.12, (t) => { if (near) { for (const u of [-1, -0.7, 0, 0.7, 1]) t = etch(t, (p) => p.z - a - u * (gap + 0.035), F); for (const u of [0.7, 0.97]) t = etch(t, (p) => p.y - cy - u * (gap + 0.035), F) } const o = split(t, d, F)[1], [lip, rest] = split(o, (p) => d(p) - 0.035, F); f.sheet(lip, TRIM, { lift: 0.006 }); return near ? etch(rest, (p) => d(p) - 0.2, F) : rest })
      const arc = steps(0, Math.PI, near ? 18 : 7).map((t) => [Math.cos(t) * gap, Math.sin(t) * gap]), rim = [[gap, s.sill - cy], ...arc, [-gap, s.sill - cy]].map(([z, y]) => [on.side(a + z, cy + y).x, cy + y, a + z] as V3), deep = rim.map(([, y, z]) => [W - 0.62, y, z] as V3)
      f.skin([rim, deep], { ...DARK, ao: 0.3 }).skin([deep, deep.map(() => [W - 0.62, cy, a] as V3)], { ...DARK, ao: 0.2 })
    }
    if (s.clad) only((p) => p.y < s.clad! + 0.3, (t) => { const [a, b] = split(t, (p) => p.y - s.clad!, F); f.sheet(a, TRIM); return b })
    // Windscreen, with the black field round it, and the window at the back
    const seal: Look = { color: 0x0c0c0d, rough: 0.5, ao: 0.6 }, glass: Look = { ...GLASS, metal: 0.18 }, dark: Look = { ...GLASS, metal: s.tint ?? 0.46 }
    /** Cut along the straight edges first: a rounded corner is smaller than the triangles it is cut from. */
    const ruled = (t: Tri[], p: Poly, u: (q: P) => number) => { if (near) for (const i of range(p.length + (p.length < 3 ? 1 : 0))) { const a = p[i] ?? p[0], b = p.length < 3 ? (i === 1 ? p[1] : i ? p[0] : p[1]) : p[(i + 1) % p.length], flatLine = p.length < 3 && i > 0, c: Cut = flatLine ? (q) => q.y - (i === 1 ? p[1][1] : p[0][1]) : (q) => ((u(q) - a[0]) * (b[1] - a[1]) - (q.y - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]); t = etch(t, c, F) } return t }
    const pane = (t: Tri[], d: Cut, look: Look, edge = 0.02) => { const [area, out] = split(t, d, F, true), [clear, band] = split(area, (p) => d(p) + edge, F, true); f.sheet(band, { ...GLOSS, rough: 0.07 }, { lift: -0.002 }).sheet(clear, look, { lift: -0.004 }); if (near) f.sheet(sink(area, 0.004).walls.filter((v) => v.some((p) => p.x > 1e-4)), seal); return out }
    if (s.lampF) { const l = fillet(s.lampF, 0.03), d = sd(l); only((p) => p.z < zf + 0.9, (t) => { const [a, b] = split(ruled(t, s.lampF!, (p) => p.a), (p) => d(p.a, p.y), F); headlamp(f, a, d, l, s.lamp ?? 'led', s.guide ?? 'low', near); return b }) }
    if (s.upper) { const u = blob(half(s.upper), 0.12); only((p) => p.z < zf + 1.4 && p.nz < -0.2, (t) => pane(ruled(t, s.upper!, (p) => p.x), (p) => u(p.x, p.y), dark, 0.03)); only((p) => p.z > zr - 1 && p.nz > 0.3, (t) => pane(ruled(t, s.upper!, (p) => p.x), (p) => u(p.x, p.y), dark, 0.03)) }
    const ws = blob(half(s.ws), 0.07); only((p) => p.z < zf + 1.4 && p.nz < -0.2, (t) => pane(ruled(t, s.ws, (p) => p.x), (p) => ws(p.x, p.y), glass, 0.035))
    if (s.mask) { const m = blob(half(s.mask), 0.1); only((p) => p.z < zf + 1.2 && p.nz < -0.15, (t) => { const [a, b] = split(ruled(t, s.mask!, (p) => p.x), (p) => m(p.x, p.y), F, true); f.sheet(a, { ...GLOSS, rough: 0.06 }); return b }) }
    if (s.rw) { const r = blob(half(s.rw), 0.07); only((p) => p.z > zr - 0.9 && p.nz > 0.3, (t) => pane(ruled(t, s.rw!, (p) => p.x), (p) => r(p.x, p.y), dark)) }
    for (const g of s.panes) {
      if (g.side && g.side !== (kerbside ? 1 : -1)) continue
      const [z0, z1, y0, y1] = g.at, r = g.r ?? 0.07, d = sd(fillet([[z0, y0], [z0, y1], [z1, y1], [z1, y0]], r, true, near ? 4 : 1)), edge = g.door ? 0.05 : 0.018, frame = g.frame ?? (g.door ? { ...TRIM, rough: 0.4 } : { ...GLOSS, rough: 0.08 })
      only((p) => p.nx > 0.35 && p.z > z0 - 0.4 && p.z < z1 + 0.4, (t) => {
        const [square, around] = carve(t, [(p) => z0 - p.z, (p) => p.z - z1, (p) => y0 - p.y, (p) => p.y - y1], F), inner = near ? [(p: P) => p.z - z0 - r, (p: P) => z1 - r - p.z, (p: P) => p.y - y0 - r, (p: P) => y1 - r - p.y].reduce((t, c) => etch(t, c, F), square) : square, [area, corners] = near ? split(inner, (p) => d(p.z, p.y), F, true) : [square, []], out = around.concat(corners)
        let [rest, rim] = split(area, (p) => d(p.z, p.y) + edge, F, true)
        if (near) f.sheet(sink(area, g.door ? 0.02 : 0.005).walls, seal)
        f.sheet(rim, frame, { lift: g.door ? -0.012 : -0.003 })
        for (const z of g.posts ?? (g.door ? [(z0 + z1) / 2] : [])) { const o = groove(rest, (p) => p.z - z, g.door ? 0.05 : g.painted ?? 0.035, F); rest = o.rest; f.sheet(o.line, g.painted ? s.paint : frame, { lift: g.door ? -0.012 : g.painted ? 0 : -0.003 }) }
        f.sheet(rest, g.door ? { ...GLASS, metal: 0.24 } : dark, { lift: g.door ? -0.014 : -0.005 })
        return near && g.door ? seam(out, (p) => d(p.z, p.y) - 0.014, F) : out
      })
      if (g.door && near && !g.posts) for (const u of [-1, 1]) { const z = (z0 + z1) / 2 + u * 0.13, p = on.side(z, 1.2); f.rod([p.x - 0.06, 0.75, z], [p.x - 0.06, 1.75, z], 0.014, { color: 0xe0b018, rough: 0.4 }, 8) }
    }
    for (const z of s.seams ?? []) line((p) => p.z - z, (p) => p.nx > 0.6 && Math.abs(p.z - z) < 0.6 && p.y < s.height - 0.5)
    // Lining: the shell once more without the fine cuts, open where there is glass
    let lining = near ? copy(whole) : T
    if (near) for (const g of s.panes) if (!g.side || g.side === (kerbside ? 1 : -1)) { const [z0, z1, y0, y1] = g.at; lining = carve(lining, [(p) => (p.nx > 0.35 ? z0 - p.z : 1), (p) => p.z - z1, (p) => y0 - p.y, (p) => p.y - y1], F)[1] }
    if (near) for (const [o, end] of [[s.ws, -1], [s.upper, -1], [s.upper, 1], [s.rw, 1]] as const) if (o) { const x = Math.max(...o.map((p) => p[0])), ys = o.map((p) => p[1]); lining = carve(lining, [(p) => (p.nz * end > 0.2 ? p.x - x : 1), (p) => Math.min(...ys) - p.y, (p) => p.y - Math.max(...ys)], F)[1] }
    f.sheet(lining.filter((t) => t[0].y > s.sill + 0.05), { color: 0xb9b6ad, rough: 0.9, ao: 0.42 }, { lift: -0.03, back: true })
    for (const t of T) for (const p of t) p.d = 0.55 * Math.max(0, 1 - (p.y - s.sill) / 0.75) + (p.nz > 0.5 ? 0.3 * Math.max(0, 1 - p.y / 2.4) : 0)
    for (const [cut, look] of s.livery ?? []) { const [a, b] = carve(T, cut, F); f.sheet(a, look); T = b }
    f.sheet(T, s.paint)
    k.include(f, e > 0 ? undefined : mirrored)
  }
  wheels(k, s, q, on); inside(k, s, near, kerb, zf, gap)
  // Floor pan: whole between the axles, narrow beside the wheels
  k.box(s.width - 1.25, 0.06, L - 0.5, 0, DARK, 0, s.sill + 0.04, (zf + zr) / 2)
  const ends = [zf + 0.25, ...axles.flatMap((a) => [a - gap, a + gap]), zr - 0.12]
  for (let i = 0; i < ends.length; i += 2) k.box(s.width - 0.14, 0.05, ends[i + 1] - ends[i], 0, DARK, 0, s.sill + 0.03, (ends[i] + ends[i + 1]) / 2)
  for (const [x, y, c] of s.lampR) for (const e of [1, -1]) { const p = on.back(x, y), m = onto({ ...p, x: x * e, nx: p.nx * e }, 0); k.add(new THREE.CylinderGeometry(0.058, 0.062, 0.02, near ? 20 : 8).rotateX(Math.PI / 2), TRIM, m).add(new THREE.CylinderGeometry(0.05, 0.052, 0.03, near ? 20 : 8).rotateX(Math.PI / 2), { fx: near ? 'led' : 'lens', color: c, rough: 0.2 }, m) }
  if (s.plateF) { const p = on.front(0, s.plateF); plate(k, move(0, p.y, p.z - 0.012, 0, Math.PI, 0), s.plates ?? 'front', near) }
  if (s.plateR) { const p = on.back(0, s.plateR); plate(k, move(0, p.y, p.z + 0.012), s.plates ?? 'rear', near) }
  if (s.sign) { const { text, y, w, h, color = '#ffb038' } = s.sign, p = on.front(0, y), m = onto(p, 0.001), t = word(text, color, { bg: '#0b0a08', h: 64, weight: 700 }); k.boxAt(w + 0.05, h + 0.05, 0.02, 0.004, { ...GLOSS, rough: 0.08 }, m.clone().multiply(move(0, 0, -0.006))).add(printPlane(t, Math.min(h, w / t.aspect)), { fx: 'print', color: 0xffffff, rough: 0.2, glow: 0.4 }, m.multiply(move(0, 0, 0.0055))) }
  s.extra?.(k, on, near, kerb)
  return k.ground(s.width - 0.3, L - 0.5, 0.5, 0.86, 0, (zf + zr) / 2)
}

function wheels(k: Form, s: CoachSpec, q: number, on: Hits) {
  const w = s.wheel, one = carWheel(q, w.r, w.w, w.rim, w.style, w.look, false)
  s.axles.forEach((z, i) => { const x = track(s, on.F); for (const e of [1, -1]) { const m = move(x * e, w.r, z, z); if (e < 0) m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); k.include(one, m); if (i && s.dual) k.add(new THREE.CylinderGeometry(w.r - 0.01, w.r - 0.01, w.w * 0.85, q < 1 ? 10 : 22).rotateZ(Math.PI / 2), RUBBER, move(e * (x - w.w - 0.04), w.r, z)) } })
}
/** Middle of the outer tyre, from the middle of the bus */
export const track = (s: CoachSpec, F = box(s)) => hit(F, [0.4, s.wheel.r + 0.35, s.axles[s.axles.length - 1]], [1, 0, 0]).x - s.wheel.w / 2 - 0.03

/** Floors, seats two and two, poles, the place of the driver. */
function inside(k: Form, s: CoachSpec, near: boolean, kerb: number, zf: number, gap: number) {
  // The school bus has a projecting bonnet. Keep its driver beside the small side window
  // and leave space behind the partition before the first row of passenger seats.
  const cab = zf + (s.front !== undefined ? 0.72 : 1.42)
  const W = s.width / 2, cloth = s.seat ?? 0x2b4a7a, SEAT: Look = { color: cloth, rough: 0.9, fx: 'cloth', ao: 0.6 }, POLE: Look = { color: s.poles ?? 0xd9a514, rough: 0.4, ao: 0.8 }
  for (const { y, from, to, pitch = 0.8 } of s.floors) {
    const FLOOR: Look = { color: 0x55575a, rough: 0.85, ao: 0.45 }, high = Math.min(y + 1.98, s.height - 0.2)
    // The floor leaves room for the wheels, with a box over each
    if (y > s.wheel.r * 2.2) k.box(s.width - 0.12, 0.05, to - from + 0.3, 0, FLOOR, 0, y - 0.03, (from + to) / 2)
    else {
      k.box(s.width - 1.26, 0.05, to - from + 0.3, 0, FLOOR, 0, y - 0.03, (from + to) / 2)
      const cut = [from - 0.15, ...s.axles.flatMap((a) => [a - gap, a + gap]).map((z) => Math.max(from - 0.15, Math.min(to + 0.15, z))), to + 0.15]
      for (const e of [1, -1]) for (let i = 0; i < cut.length; i++) { const l = cut[i + 1] - cut[i]; if (l > 0.02) k.box(0.58, 0.05, l, 0, FLOOR, e * (W - 0.35), i % 2 ? s.wheel.r * 2.16 : y - 0.03, (cut[i] + cut[i + 1]) / 2) }
    }
    const n = Math.floor((to - from) / pitch)
    for (const i of range(n)) for (const e of [1, -1]) {
      const z = from + pitch * (i + 0.6)
      if (e !== kerb && y === s.floors[0].y && z < cab + 0.82) continue
      // Room for people to stand opposite the doors
      if (s.panes.some((g) => g.door && z > g.at[0] - 0.35 && z < g.at[1] + 0.35 && g.at[2] < y + 0.6 && (e === kerb || (n > 6 && z > zf + 3)))) continue
      // The middle LOD merges a pair of cushions, but retains both seating positions.
      for (const x of [W - 0.36, W - 0.81]) passenger(k, x * e, y + 0.495, z - 0.035, high, 'bus')
      for (const x of near ? [W - 0.36, W - 0.81] : [W - 0.58]) { const w = near ? 0.42 : 0.86; k.box(w, 0.09, 0.42, 0, SEAT, x * e, y + 0.45, z - 0.02).box(w, 0.68, 0.07, near ? 0.03 : 0, SEAT, x * e, y + 0.8, z + 0.21, 0.13) }
      if (near) { k.rod([(W - 1.03) * e, y + 0.95, z + 0.24], [(W - 1.03) * e, y + 1.12, z + 0.25], 0.014, POLE, 6); if (i % 3 === 1) k.rod([(W - 1.05) * e, y, z + 0.25], [(W - 1.05) * e, high, z + 0.25], 0.017, POLE, 8) }
    }
    if (near) for (const e of [1, -1]) k.rod([0.42 * e, high - 0.14, from], [0.42 * e, high - 0.14, to], 0.016, POLE, 6).box(0.12, 0.03, to - from, 0, { color: 0xe8ebee, rough: 0.5, glow: 0.55, ao: 0.6 }, 0.62 * e, high, (from + to) / 2)
  }
  const y = s.floors[0].y, x = -kerb * W * 0.5, DASH: Look = { color: 0x232427, rough: 0.8, ao: 0.7 }
  const wheel = move(x, y + 0.98, cab - (s.front !== undefined ? 0.38 : 0.5), 1.1)
  driver(k, x, y + 0.69, cab, s.height, wheel, 0.22)
  k.box(s.width - 0.5, 0.42, s.front !== undefined ? 0.23 : 0.42, near ? 0.06 : 0, DASH, 0, y + 0.62, zf + (s.front !== undefined ? 0.18 : 0.5))
  k.joint(wheel, () => k.add(new THREE.TorusGeometry(0.22, 0.017, near ? 7 : 3, near ? 26 : 9), { ...TRIM, ao: 0.8 }, wheel))
  k.box(0.5, 0.14, 0.48, 0.04, SEAT, x, y + 0.62, cab).box(0.48, 0.75, 0.12, 0.04, SEAT, x, y + 1.02, cab + 0.26, 0.12).box(0.9, 1.5, 0.03, 0, { ...DASH, color: 0x3a3c40 }, x, y + 0.95, cab + 0.53)
}

/** Mirror on an arm from the front corner */
export function arm(k: Form, on: Hits, y: number, { out = 0.3, fwd = 0.25, h = 0.36, look = TRIM }: { out?: number; fwd?: number; h?: number; look?: Look } = {}) {
  for (const e of [1, -1]) {
    const F = on.front(0.9, y), x = 1.05
    k.tube([[x * 0.92 * e, y + 0.1, F.z + 0.12], [(x + out * 0.6) * e, y + 0.14, F.z - fwd * 0.8], [(x + out) * e, y + 0.05, F.z - fwd]], 0.018, look, 10, 6)
    k.box(0.2, h, 0.09, 0.03, look, (x + out) * e, y - h / 2 + 0.04, F.z - fwd).box(0.165, h - 0.05, 0.004, 0.001, { ...CHROME, rough: 0.04, color: 0xb8bec4 }, (x + out) * e, y - h / 2 + 0.04, F.z - fwd + 0.046)
  }
}

/** The same box from a few hundred triangles, with its windows and bands as whole fields of colour. */
export function coachFar(s: CoachSpec): Form {
  const k = new Form(0.25), F = box(s), zf = s.front ?? -s.length / 2, zr = s.length / 2, W = s.width / 2
  const big = s.panes.filter((g) => !g.door && !g.side || g.at[1] - g.at[0] > 2).sort((a, b) => a.at[2] - b.at[2]), ys = [...new Set([s.sill, ...big.flatMap((g) => [g.at[2], g.at[3]]), s.height - 0.2])].sort((a, b) => a - b)
  const zs = [zf + 0.35, lerp(zf, zr, 0.33), lerp(zf, zr, 0.66), zr - 0.35], col = (o: [number, number], d: [number, number]) => ys.map((y) => hit(F, [o[0], y, o[1]], [d[0], 0, d[1]], 6))
  const cols = [col([0, zf + 1], [0, -1]), col([W * 0.8, zf + 1], [0, -1]), ...zs.map((z) => col([0.3, z], [1, 0])), col([W * 0.8, zr - 1], [0, 1]), col([0, zr - 1], [0, 1])]
  const roof = cols.map((c, i) => { const p = c[c.length - 1], end = i < 2 ? 0.3 : i > cols.length - 3 ? -0.3 : 0; return hit(F, [Math.max(0, p.x - (end ? 0 : 0.3)), s.height - 0.5, p.z + end], [0, 1, 0]) })
  cols.forEach((c, i) => c.push(roof[i]))
  const by = new Map<Look, Tri[]>(), put = (l: Look, ...t: Tri[]) => { const o = by.get(l); if (o) o.push(...t); else by.set(l, [...t]) }, dark: Look = { color: 0x11171b, rough: 0.06 }
  const at = (a: P, b: P, c: P): P => ({ ...a, x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3, z: (a.z + b.z + c.z) / 3 })
  const uy = s.upper?.map((p) => p[1]) ?? [9], wy = s.ws.map((p) => p[1]), w0 = Math.min(...wy), w1 = Math.max(...wy), rw = s.rw?.map((p) => p[1])
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < ys.length; j++) {
    const [a, b, c, d] = [cols[i][j], cols[i][j + 1], cols[i + 1][j + 1], cols[i + 1][j]], m = at(a, b, c), front = i < 1, back = i >= cols.length - 2
    const glass = j < ys.length - 1 && (m.y > Math.min(...uy) && m.y < Math.max(...uy) ? front || back || big.some((g) => m.y > g.at[2] && m.y < g.at[3]) : front ? m.y > w0 - 0.15 && m.y < w1 + 0.1 : back ? !!rw && m.y > Math.min(...rw) && m.y < Math.max(...rw) : i > 1 && i < cols.length - 3 + 1 && big.some((g) => m.y > g.at[2] && m.y < g.at[3]))
    const look = glass ? dark : s.livery?.find(([f]) => inArea(f, m))?.[1] ?? s.paint
    put(look, [a, b, c], [a, c, d])
  }
  const lid: Tri[] = []; for (let i = 1; i < roof.length - 1; i++) { const a = roof[i], b = roof[i + 1], z0 = { ...a, x: 0, nx: 0 }, z1 = { ...b, x: 0, nx: 0 }; lid.push([a, z0, z1], [a, z1, b]) }
  put(s.livery?.find(([f]) => inArea(f, lid[2][0]))?.[1] ?? s.paint, ...lid.filter((t) => Math.abs((t[1].z - t[0].z) * (t[2].x - t[0].x) - (t[1].x - t[0].x) * (t[2].z - t[0].z)) > 1e-6).map(([a, b, c]) => ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0 ? [a, b, c] : [a, c, b]) as Tri))
  k.both((f) => {
    for (const [l, T] of by) f.sheet(T, l)
    const x = track(s, F) + s.wheel.w / 2 + 0.034, r = s.wheel.r
    for (const z of s.axles) f.add(new THREE.CircleGeometry(r * 1.12, 10).rotateY(Math.PI / 2).translate(x, r, z), { color: 0x101010, rough: 0.9 }).add(new THREE.CircleGeometry(s.wheel.rim, 8).rotateY(Math.PI / 2).translate(x + 0.01, r, z), { color: 0x6a6c6e, rough: 0.5, metal: 0.4 })
    const f0 = hit(F, [W * 0.7, 0.75, zf + 1], [0, 0, -1]); f.box(0.34, 0.16, 0.05, 0, { color: 0x8d949a, rough: 0.2, metal: 0.4 }, W * 0.7, 0.75, f0.z)
    for (const [lx, ly, c] of s.lampR) { const p = hit(F, [lx, ly, zr - 1], [0, 0, 1]); f.box(0.1, 0.1, 0.02, 0, { color: c, rough: 0.3 }, lx, ly, p.z) }
  })
  if (s.sign) k.box(s.sign.w, s.sign.h, 0.03, 0, { color: 0x2a1c08, rough: 0.3, glow: 0.2 }, 0, s.sign.y, hit(F, [0, s.sign.y, zf + 1], [0, 0, -1]).z)
  s.farExtra?.(k)
  return k.ground(s.width - 0.3, zr - zf - 0.5, 0.5, 0.86, 0, (zf + zr) / 2)
}
