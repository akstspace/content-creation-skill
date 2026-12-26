import { COVER, Flesh, ease, flow, ink, type Dab, type Hold, type Paint, type Ring, type V3 } from './flesh'
import { B, other } from './skin'

/** Where a leg bends, in side view: hip, first joint, second joint, tip of the foot. `x` is how far it stands from the middle. */
export interface Leg { x: number; at: [y: number, z: number][]; /** 1 bends forward, -1 backward at the first joint */ bend: 1 | -1 }
export interface Rig {
  /** Pivot of every bone that turns, front towards -z */ at: Partial<Record<number, V3>>
  legs: Leg[]
  /** Bill or nose to tail, height of the back, metres */ long: number; high: number
  /** Metres from the root of the wing to its tip, 0 for those that never fly */ span: number
  kind: 'bird' | 'swimmer' | 'beast'
  /** Flexible tail carried upright at a walk, curved alongside the haunches at rest. */
  curlTail?: boolean
}
export interface Made { flesh: Flesh; rig: Rig }

const { feather, bare, vane, mottled } = COVER
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const steps = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)

/** Smooth sheet through a coarse net of points. */
export function net(ctrl: V3[][], nu: number, nv: number): V3[][] {
  const line = (p: V3[], n: number) => flow(p.map((q) => [...q, 1, 1] as Ring), n + 1, undefined).map((q) => [q[0], q[1], q[2]] as V3)
  const cols = ctrl[0].map((_, j) => line(ctrl.map((r) => r[j]), nu))
  return steps(nu).map((_, i) => line(cols.map((c) => c[i]), nv))
}
const grow = (k: number, rows: Ring[]) => rows.map((r) => r.map((v, i) => (i < 6 ? v! * k : v)) as unknown as Ring), wide3 = (k: number, rows: V3[][]) => rows.map((r) => r.map(([x, y, z]) => [x * k, y * k, z * k] as V3))

/** Quills side by side, each overlapping the next one a little: `from` and `to` run along the roots and the tips. */
function quills(f: Flesh, root: [V3, V3], tip: [V3, V3], n: number, w: number, up: V3, bone: number | Hold, paint: (d: Dab, i: number) => void, bend = 0, lift = 0.0012, taper = 0) {
  const m = f.q < 0.5 ? Math.max(1, Math.round(n / 3)) : n, wide = f.q < 0.5 ? (w * n) / m : w
  for (let i = 0; i < m; i++) {
    const t = m > 1 ? i / (m - 1) : 0.5, a = mix(root[0], root[1], t), edge = Math.abs(2 * t - 1), o = lift * i
    const b = mix(mix(tip[0], tip[1], t), a, m > 2 ? taper * edge ** 1.5 : 0)
    f.blade([a[0] + up[0] * o, a[1] + up[1] * o, a[2] + up[2] * o], [b[0] + up[0] * o, b[1] + up[1] * o, b[2] + up[2] * o], wide, up, bone, (d) => { d.cover = vane; d.size = wide; paint(d, t * (n - 1)) }, bend)
  }
}
const mix = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

interface Fold { /** Edge along the back, middle and lower edge of the closed wing, from the shoulder to the rump */ ctrl: V3[][]; size: number; paint: Paint; quill: (d: Dab, i: number) => void; tip: V3; tipLow: V3; n?: number; w: number
  /** Bars with a sharp edge across the wing: from, to (0 shoulder, 1 rump), how far down from the back, colour */ bars?: [from: number, to: number, top: number, low: number, color: number, sheen?: number][] }
/** Closed wing: small feathers over big ones over the long quills, each layer lying on the next. */
function folded(f: Flesh, o: Fold) {
  const near = f.q >= 0.5, rows = net(o.ctrl, near ? 11 : 3, near ? 9 : 2), n = rows.length - 1, m = rows[0].length - 1
  if (near) {
    // Long feathers at the back first, then two layers of coverts over them.
    const cut = (from: number, to: number, out: number, notch: number) => rows.slice(from, to + 1).map((r, i, l) => r.map((p, j) => {
      const e = i === l.length - 1 ? notch * Math.abs(Math.sin((j / m) * Math.PI * 4.5)) : 0, q = rows[Math.min(n, from + i + 1)][j], s = out * (1 - (i / (l.length - 1)) * 0.35)
      return [p[0] + s * 0.86 + (q[0] - p[0]) * e, p[1] + s * 0.45 + (q[1] - p[1]) * e, p[2] + (q[2] - p[2]) * e] as V3
    }))
    f.sheet(cut(4, n, 0, 0), B.foldR, (d) => copy(d, o, 0.36 + d.u * 0.64, 2.3))
    f.sheet(cut(1, 7, o.w * 0.09, 0.9), B.foldR, (d) => copy(d, o, 0.1 + d.u * 0.55, 1.5))
    f.sheet(cut(0, 4, o.w * 0.17, 0.9), B.foldR, (d) => copy(d, o, d.u * 0.4, 1))
    for (const [u0, u1, v0, v1, color, sheen] of o.bars ?? []) {
      const at = (u: number, j: number): V3 => { const i = Math.min(n - 1, Math.floor(u * n)), p = mix(rows[i][j], rows[i + 1][j], u * n - i), l = o.w * 0.2; return [p[0] + l * 0.86, p[1] + l * 0.45, p[2]] }, js = steps(m).map((_, j) => j).filter((j) => j / m >= v0 - 0.01 && j / m <= v1 + 0.01)
      f.sheet([u0, u1].map((u) => js.map((j) => at(u + 0.035 * Math.sin((j / m) * 3), j))), B.foldR, (d) => { ink(d, color); d.size = o.size * 1.4; d.sheen = sheen ?? 0; d.rough = 0.6 })
    }
  } else f.sheet(rows, B.foldR, (d) => copy(d, o, d.u, 1.5))
  const a = rows[Math.max(0, n - 3)], e = near ? 4 : 1
  quills(f, [mix(a[m], a[m - 1], 0.2), a[e]], [o.tipLow, o.tip], o.n ?? 6, o.w, [0.8, 0.6, 0], B.foldR, o.quill, 0, o.w * 0.02)
}
function copy(d: Dab, o: Fold, u: number, k: number) {
  const e = { ...d, u, size: o.size * k, cover: feather } as Dab
  o.paint(e)
  d.r = e.r; d.g = e.g; d.b = e.b; d.size = e.size; d.cover = e.cover; d.rough = e.rough; d.sheen = e.sheen
}

interface Open { /** Shoulder, wrist, tip: leading edge */ lead: [V3, V3, V3]; /** Depth of the wing at each of them */ chord: [number, number, number]; paint: Paint; fingers?: number; quill: (d: Dab, i: number) => void }
/** Open wing, for flight. It hangs on two bones that shrink to nothing while the bird is on the ground. */
function open(f: Flesh, o: Open) {
  const near = f.q >= 0.5, [a, b, c] = o.lead, nu = near ? 12 : 4, nv = near ? 5 : 2, wrist = b[0]
  const hold: Hold = (x) => [B.armR, B.handR, ease(wrist * 0.9, wrist * 1.1, x)]
  const rows = steps(nv).map((v) => steps(nu).map((u) => {
    const s = u < 0.5 ? u * 2 : (u - 0.5) * 2, L = u < 0.5 ? mix(a, b, s) : mix(b, c, s), w = u < 0.5 ? lerp(o.chord[0], o.chord[1], s) : lerp(o.chord[1], o.chord[2], s ** 1.4)
    const arch = Math.sin(Math.PI * u), scallop = near ? 0.075 * v ** 3 * (Math.round(u * nu) % 2) : 0
    return [L[0], L[1] + (Math.sin(v * Math.PI) * 0.1 - v * u * 0.08) * w, L[2] + (v - scallop - arch * 0.12) * w] as V3
  }))
  f.sheet(rows, hold, (d) => { d.size = o.chord[1] * 0.16; o.paint(d) }, true)
  const n = o.fingers ?? 7, out: V3 = [c[0] - (c[0] - b[0]) * 0.42, c[1], c[2] - (c[2] - b[2]) * 0.4 + o.chord[2] * 0.4], root: V3 = [b[0] + (c[0] - b[0]) * 0.12, b[1], b[2] + o.chord[1] * 0.45]
  quills(f, [root, out], [[b[0] + (c[0] - b[0]) * 0.3, b[1], b[2] + o.chord[1] * 1.12], [c[0] * 1.02, c[1], c[2] + o.chord[2] * 0.6]], n, (o.chord[1] * 1.5) / n, [0, 1, 0], B.handR, o.quill, -0.07, o.chord[1] * 0.003)
}

const leg = (d: Dab, c: number) => { ink(d, c); d.cover = bare; d.size = 0.01; d.rough = 0.55 }
/** Scaly leg with three toes in front and one behind. */
function foot(f: Flesh, x: number, B0: [number, number], D: [number, number], r: number, toe: number, c: number, i: number, web = false) {
  const a = B.legs + i * 3, near = f.q >= 0.5, p: Paint = (d) => leg(d, c)
  f.limb([[x, B0[0], B0[1], r * 1.25, r * 1.4], [x, lerp(B0[0], D[0], 0.5), lerp(B0[1], D[1], 0.5), r * 0.9, r], [x, D[0] + r, D[1], r * 1.1, r * 1.2]], { n: 4, m: near ? 6 : 4, bone: a + 1, paint: p, k: 0 })
  const tips: V3[] = [[-0.62, 0, -0.8], [0, 0, -1], [0.62, 0, -0.8], [0, 0, 0.55]].map(([u, , v]) => [x + u * toe, r * 0.45, D[1] + v * toe] as V3)
  if (near) for (const t of tips) f.limb([[x, D[0] + r * 0.7, D[1], r * 0.75, r * 0.7], [(x + t[0]) / 2, r * 0.75, (D[1] + t[2]) / 2, r * 0.6, r * 0.6], [t[0], t[1], t[2], r * 0.3, r * 0.35]], { n: 4, m: 5, bone: a + 2, paint: p, k: 0, side: Math.abs(t[2] - D[1]) > Math.abs(t[0] - x) ? [1, 0, 0] : [0, 0, 1] })
  else f.sheet([[[x - toe * 0.5, r, D[1]], [x + toe * 0.5, r, D[1]]], [[x - toe * 0.5, r, D[1] - toe], [x + toe * 0.5, r, D[1] - toe]]], a + 2, p)
  if (web) f.sheet([[[x - r, r * 0.8, D[1]], [x, r * 0.8, D[1]], [x + r, r * 0.8, D[1]]], [[tips[0][0], r * 0.5, tips[0][2]], [tips[1][0], r * 0.5, tips[1][2] * 1], [tips[2][0], r * 0.5, tips[2][2]]]], a + 2, p)
}

/* ------------------------------------------------- pigeons, crows, gulls, sparrows, parakeets */

interface Dove {
  k: number
  /** Colours of head and body in pigeon-sized metres */ skin: Paint
  wing: Paint; quill: (d: Dab, i: number) => void; under?: number
  bill: { long: number; w: number; h: number; drop: number; color: number; tip?: number; cere?: number }
  eye: [iris: number, r: number]; legs: number
  tail: { long: number; w: number; n: number; taper?: number; paint: (d: Dab, i: number) => void }
  span?: number; chord?: number; bars?: Fold['bars']; size?: number; plump?: number; neck?: number; tall?: number; web?: boolean; head?: number; level?: number
}
/** Birds that stand on two legs with a sloping back. Written down at the size of a street pigeon. */
function dove(q: number, o: Dove): Made {
  const f = new Flesh(q), k = o.k, near = q >= 0.5, P = o.plump ?? 1, N = o.neck ?? 1, H = o.head ?? 1, up = (o.tall ?? 1) * 0.062 - 0.062, lv = o.level ?? 0
  const Y = (y: number, z: number) => y + up + lv * z // a level back for gulls
  const neck: Hold = (_, _y, _z, u) => u < 0.55 ? [B.head, B.neck, ease(0.37, 0.55, u)] : [B.neck, B.chest, ease(0.55, 0.92, u)]
  const wide = (w: number) => w * P
  f.limb(grow(k, [[0, Y(0.158, -0.08), -0.086, 0.018, 0.02, 0.026], [0, Y(0.152, -0.07), -0.072, wide(0.043), 0.042, wide(0.045)], [0, Y(0.146, -0.03), -0.03, wide(0.057), 0.049, wide(0.056)], [0, Y(0.136, 0.03), 0.03, wide(0.054), 0.047, wide(0.052)], [0, Y(0.124, 0.085), 0.085, wide(0.036), 0.032, wide(0.036)], [0, Y(0.115, 0.13), 0.13, 0.017, 0.013, 0.017]]),
    { n: 15, m: 16, bone: (_, y, z) => [B.body, B.chest, ease(0.03, -0.05, z / k)], paint: (d) => { d.size = (o.size ?? 0.0105) * k; o.skin(d) }, k: 0.022 * k, whole: true })
  const hy = 0.245 + up + (N - 1) * 0.07, hz = -0.1 - (N - 1) * 0.015
  f.limb(grow(k, [[0, hy - 0.003, hz - 0.014, 0.009 * H, 0.009 * H, 0.011 * H], [0, hy, hz - 0.005, 0.016 * H, 0.017 * H, 0.016 * H], [0, hy, hz + 0.011, 0.021 * H, 0.021 * H, 0.019 * H], [0, hy - 0.015, hz + 0.024, 0.02 * H, 0.021 * H, 0.02 * H], [0, (hy + 0.195 + up) / 2 - 0.012, -0.072, 0.028, 0.027, 0.028], [0, 0.176 + up, -0.059, 0.038, 0.035, 0.041], [0, 0.155 + up, -0.03, 0.04, 0.038, 0.04]]),
    { n: 20, m: 16, bone: neck, paint: (d) => { d.size = (o.size ?? 0.0105) * 0.62 * k; o.skin(d) }, k: 0.022 * k })
  // Bill in two halves, with a gap between them
  const b = o.bill, bz = hz - 0.012, by = hy - 0.0035
  for (const s of near ? [1, -1] : [1]) f.limb(grow(k, [[0, by + s * b.h * 0.18, bz, b.w, b.h * (s > 0 ? 0.6 : 0.25), b.h * (s > 0 ? 0.2 : 0.55)], [0, by + s * b.h * 0.14 - b.drop * 0.2, bz - b.long * 0.55, b.w * 0.72, b.h * 0.42, b.h * 0.3], [0, by - b.drop + (s > 0 ? 0 : b.h * 0.05), bz - b.long * (s > 0 ? 1 : 0.92), b.w * 0.16, b.h * 0.12, b.h * (s > 0 ? 0.25 : 0.1)]]),
    { n: 5, m: 8, bone: B.head, paint: (d) => { ink(d, b.color); if (b.tip !== undefined) ink(d, b.tip, ease(0.7, 0.9, d.u)); d.cover = bare; d.rough = 0.35 }, k: 0 })
  if (near && b.cere !== undefined) f.limb(grow(k, [[0, by + b.h * 0.42, bz - b.long * 0.48, b.w * 0.7, b.h * 0.25], [0, by + b.h * 0.65, bz - b.long * 0.2, b.w * 1.25, b.h * 0.6], [0, by + b.h * 0.5, bz, b.w, b.h * 0.4]]), { n: 5, m: 8, k: 0, bone: B.head, paint: d => leg(d, b.cere!) })
  f.eye([0.018 * k * H, (hy + 0.0035) * k, (hz + 0.0015) * k], o.eye[1] * k, [1, 0.1, -0.25], B.head, o.eye[0])
  // Tail: quills side by side, slightly fanned
  quills(f, [[-0.012 * k, Y(0.114, 0.12) * k, 0.118 * k], [0.012 * k, Y(0.114, 0.12) * k, 0.118 * k]], [[-o.tail.w * k, Y(0.112, 0.13) * k - o.tail.long * 0.16 * k, (0.12 + o.tail.long) * k], [o.tail.w * k, Y(0.112, 0.13) * k - o.tail.long * 0.16 * k, (0.12 + o.tail.long) * k]], o.tail.n, (o.tail.w * 2.4 * k) / o.tail.n + 0.012 * k, [0, 1, 0], B.tail, o.tail.paint, 0.045, 0.0009 * k, o.tail.taper ?? 0.09)
  const span = (o.span ?? 1) * 0.33 * k, ch = (o.chord ?? 1) * k, sh: V3 = [0.03 * k * P, Y(0.172, -0.05) * k, -0.055 * k]
  f.both(() => {
    folded(f, {
      ctrl: wide3(k, [
        [[0.022, Y(0.193, -0.06), -0.052], [0.05 * P, Y(0.172, -0.065), -0.066], [0.052 * P, Y(0.13, -0.06), -0.06]],
        [[0.014, Y(0.194, -0.01), -0.01], [0.062 * P, Y(0.165, -0.01), -0.012], [0.057 * P, Y(0.112, 0), -0.008]],
        [[0.01, Y(0.183, 0.04), 0.04], [0.057 * P, Y(0.152, 0.04), 0.045], [0.052 * P, Y(0.112, 0.05), 0.05]],
        [[0.008, Y(0.162, 0.095), 0.1], [0.036 * P, Y(0.14, 0.095), 0.105], [0.036 * P, Y(0.118, 0.095), 0.1]],
      ]), size: 0.0125 * k, bars: o.bars, paint: (d) => o.wing(d), quill: o.quill, tip: [0.004 * k, Y(0.135, 0.15) * k, 0.17 * k], tipLow: [0.022 * k, Y(0.12, 0.15) * k, 0.155 * k], w: 0.02 * k,
    })
    if (span) open(f, { lead: [sh, [sh[0] + span * 0.42, sh[1] + 0.01 * k, sh[2] - 0.035 * k], [sh[0] + span * 0.93, sh[1], sh[2] + 0.05 * k]], chord: [0.13 * ch, 0.115 * ch, 0.035 * ch], paint: (d) => { d.size = 0.014 * k; o.wing(Object.assign(d, { u: 0.25 + d.u * 0.75 })) }, quill: o.quill })
    const lx = 0.021 * k * P, y1 = 0.062 * (o.tall ?? 1) * k
    // Feathered thigh, then the bare part
    f.limb([[lx * 1.15, y1 + 0.052 * k, 0.012 * k, 0.022 * k, 0.026 * k], [lx * 1.05, y1 + 0.022 * k, 0.018 * k, 0.0135 * k, 0.016 * k], [lx, y1, 0.02 * k, 0.0062 * k, 0.007 * k]], { n: 5, m: 9, bone: B.legs, paint: (d) => { d.size = 0.008 * k; o.skin(d) }, k: 0.014 * k })
    foot(f, lx, [y1, 0.02 * k], [0, 0.004 * k], 0.0036 * k * (o.web ? 0.9 : 1), 0.027 * k, o.legs, 0, o.web)
  }, other)
  const y1 = 0.062 * (o.tall ?? 1) * k, at = (y: number, z: number): V3 => [0, y * k, z * k]
  return { flesh: f, rig: { kind: 'bird', long: 0.33 * k, high: 0.2 * k, span, legs: [{ x: 0.021 * k * P, at: [[y1 + 0.05 * k, 0.005 * k], [y1, 0.02 * k], [0, 0.004 * k], [0, 0.004 * k]], bend: -1 }],
    at: { [B.body]: at(0.14 + up, 0.01), [B.chest]: at(0.15 + up, 0), [B.neck]: at(0.165 + up, -0.05), [B.head]: at(hy - 0.02, hz + 0.025), [B.tail]: at(Y(0.117, 0.12), 0.115), [B.foldR]: [sh[0], sh[1], sh[2]], [B.armR]: sh, [B.handR]: [sh[0] + span * 0.42, sh[1] + 0.01 * k, sh[2] - 0.02 * k] } } }
}

/** Street pigeon. Tone 0 is the wild blue-grey with two bars, 1 chequered dark, 2 mostly white with patches, 3 rusty. */
export function pigeon(q: number, tone = 0): Made {
  const base = [0x8e98a3, 0x5a626b, 0xd9d8d3, 0x9a7d6d][tone], neck = [0x3d4a57, 0x2c343d, 0x8a8f95, 0x6e4a3c][tone], wing = [0xa3abb3, 0x4d555e, 0xcfcfca, 0xa88f80][tone], dark = [0x2c3137, 0x24282d, 0x4b4f55, 0x5b392b][tone]
  return dove(q, {
    k: 1, tall: 0.78, plump: 1.09, head: 1.08, eye: [0xe78833, 0.0041], legs: 0xb55352, bill: { long: 0.022, w: 0.005, h: 0.008, drop: 0.003, color: 0x2f3034, cere: 0xede9de },
    skin: (d) => {
      ink(d, base); ink(d, neck, ease(0.165, 0.2, d.y - d.z * 0.35)); ink(d, 0xe4e4e0, ease(0.09, 0.115, d.z) * (tone === 0 ? 0.8 : 0.2) * ease(0.1, 0.13, d.y)); ink(d, dark, ease(0.8, 1, Math.abs(d.v)) * 0.15)
      const ring = ease(0.168, 0.185, d.y - d.z * 0.3) * ease(0.246, 0.222, d.y) * ease(-0.02, -0.05, d.z)
      d.sheen = ring * 0.95; d.rough = 0.75 - ring * 0.25
      ink(d, 0x28726a, ring * 0.38)
      ink(d, 0x633f67, ring * ease(0.19, 0.16, d.y) * 0.58)
    },
    wing: (d) => { ink(d, wing); if (tone === 1) ink(d, 0x2a2e33, Math.sin(d.u * 40) * Math.sin(d.v * 14) > 0.1 ? 0.7 : 0); if (tone === 2) ink(d, 0x5b626b, Math.sin(d.u * 7 + d.v * 5) > 0.55 ? 0.8 : 0) },
    bars: tone === 0 || tone === 3 ? [[0.5, 0.575, 0.33, 1, dark], [0.72, 0.81, 0.2, 1, dark]] : undefined,
    quill: (d) => { ink(d, dark); ink(d, wing, ease(0.35, 0, d.u) * 0.5) },
    tail: { long: 0.098, w: 0.024, n: 7, paint: (d) => { ink(d, base); ink(d, 0x23272c, ease(0.68, 0.76, d.u)); ink(d, base, ease(0.94, 0.99, d.u) * 0.4) } },
  })
}
export const crow = (q: number, hooded = 0): Made => dove(q, {
  k: 1.42, plump: 0.84, head: 1.12, neck: 0.95, tall: 0.98, level: 0.1, span: 1.02, chord: 1.15, size: 0.012, eye: [0x1a1210, 0.0032], legs: 0x18181a, bill: { long: 0.036, w: 0.0062, h: 0.0145, drop: 0.0062, color: 0x141416 },
  skin: (d) => { ink(d, 0x15161a); if (hooded) ink(d, 0x8d8f8d, ease(0.0, 0.03, d.z + 0.12 - Math.max(0, d.y - 0.27)) * ease(0.33, 0.29, d.y)); d.rough = 0.42; d.sheen = hooded ? 0 : 0.1 }, wing: (d) => { ink(d, 0x131419); d.rough = 0.38; d.sheen = 0.12 }, quill: (d) => { ink(d, 0x101116); d.rough = 0.4 },
  tail: { long: 0.112, w: 0.021, n: 7, paint: (d) => { ink(d, 0x111217); d.rough = 0.4 } },
})
export const sparrow = (q: number, hen = 0): Made => dove(q, {
  k: 0.47, plump: 1.12, head: 1.35, neck: 0.82, tall: 0.85, span: 0.8, size: 0.013, eye: [0x1b1410, 0.0036], legs: 0xa87a62, bill: { long: 0.018, w: 0.0075, h: 0.013, drop: 0.002, color: hen ? 0x9a8468 : 0x2a2624 },
  skin: (d) => { const y = d.y / 0.47, z = d.z / 0.47; ink(d, 0xa39c8e); ink(d, 0x8a6f54, ease(0.16, 0.2, y) * ease(-0.06, 0, z)); if (y > 0.19 - (z + 0.1) * 0.4) { ink(d, hen ? 0x8d7a64 : 0x6b4227); if (!hen) { ink(d, 0x7d7f80, ease(0.243, 0.25, y)); ink(d, 0xbdb9b0, ease(0.55, 0.62, Math.abs(d.v)) * ease(0.235, 0.225, y)) } } if (!hen) ink(d, 0x1d1b1a, ease(0.74, 0.86, Math.abs(d.v)) * ease(0.165, 0.175, y) * ease(-0.05, -0.065, z)) },
  bars: [[0.3, 0.36, 0.4, 1, 0xd9d2c4]], wing: (d) => { ink(d, 0x85644a); d.cover = mottled }, quill: (d) => { ink(d, 0x4a3a2c); ink(d, 0xa58768, ease(0.6, 0.95, Math.abs(d.v)) * 0.7) },
  tail: { long: 0.12, w: 0.016, n: 5, paint: (d) => ink(d, 0x4d3d30) },
})
export const parakeet = (q: number, ring = 1): Made => dove(q, {
  k: 0.86, plump: 0.86, head: 1.3, neck: 0.96, tall: 0.6, span: 0.9, size: 0.011, eye: [0xe9d9a6, 0.0034], legs: 0x7b7a70, bill: { long: 0.017, w: 0.008, h: 0.019, drop: 0.0125, color: 0xb0271f },
  skin: (d) => { const y = d.y / 0.86; ink(d, 0x6fae2e); ink(d, 0x8fc24a, ease(0.4, 0.8, Math.abs(d.v))); if (ring) { const a = y + d.z / 0.86 * 0.35; ink(d, 0x15180f, ease(0.172, 0.177, a) * ease(0.189, 0.184, a) * ease(0.2, 0.5, Math.abs(d.v))); ink(d, 0xd87a86, ease(0.163, 0.166, a) * ease(0.174, 0.171, a) * ease(0.6, 0.3, Math.abs(d.v))) } },
  wing: (d) => { ink(d, 0x78b939); ink(d, 0x347927, ease(0.28, 0.94, d.u)) }, quill: (d) => { ink(d, 0x33761d); ink(d, 0x1d3f1a, ease(0.5, 1, d.u)) }, tail: { long: 0.235, w: 0.022, n: 7, taper: 0.63, paint: (d, i) => { ink(d, Math.abs(i - 3) <= 1 ? 0x2f8d86 : 0x66a52d); ink(d, 0xb9c33f, ease(0.7, 1, d.u) * 0.5) } },
})
/** Gull. 0 herring gull, 1 black-headed gull in summer dress. */
export const gull = (q: number, small = 0): Made => dove(q, {
  k: small ? 1.12 : 1.66, plump: 0.98, head: small ? 1.05 : 1.12, neck: 1.04, tall: small ? 1.0 : 1.18, level: 0.24, span: small ? 1.35 : 1.28, chord: 1.0, size: 0.012, web: true, eye: [small ? 0x20140f : 0xe5d469, 0.003], legs: small ? 0x9c2a22 : 0xc99a92,
  bill: small ? { long: 0.03, w: 0.0042, h: 0.0075, drop: 0.003, color: 0x7d1f1b } : { long: 0.034, w: 0.0052, h: 0.0115, drop: 0.0045, color: 0xdfb23a, tip: 0xc8871f },
  skin: (d) => { ink(d, 0xf1f1ee); if (small) { const y = d.y / 1.12, z = d.z / 1.12; ink(d, 0x3a2620, ease(0.222, 0.23, y - (z + 0.1) * 0.55)); } }, wing: (d) => { ink(d, small ? 0xb2bac0 : 0xa4aeb6); ink(d, 0xf2f2ef, ease(0.93, 0.99, d.u)) },
  quill: (d, i) => { ink(d, small ? 0xe9e9e6 : 0xa4aeb6); ink(d, 0x17181b, ease(small ? 0.72 : 0.3, small ? 0.8 : 0.45, d.u + i * 0.04)); if (!small) ink(d, 0xf4f4f1, ease(0.9, 0.95, d.u)) },
  tail: { long: 0.07, w: 0.03, n: 7, paint: (d) => ink(d, 0xf3f3f0) },
})
/** Hen or cock of the yard. */
export function chicken(q: number, cock = 0): Made {
  const m = dove(q, {
    k: 1.5, plump: 1.34, head: 0.98, neck: cock ? 1.42 : 1.12, tall: 1.05, level: -0.12, span: 0.0001, size: 0.014, eye: [0xd98a2b, 0.0031], legs: 0xd8a63c, bill: { long: 0.017, w: 0.0052, h: 0.0095, drop: 0.0045, color: 0xc9a25c },
    skin: (d) => { const y = d.y / 1.5; ink(d, cock ? 0x2a1a12 : 0x7a4a2c); ink(d, cock ? 0xc9671c : 0x99643a, ease(0.17, 0.21, y)); if (cock) { ink(d, 0xd98b2a, ease(0.2, 0.24, y)); d.sheen = 0.3 } if (y > 0.232 + (cock ? 0.03 : 0.008) && d.z / 1.5 < -0.092) { ink(d, 0xb5231c); d.cover = bare } },
    wing: (d) => { ink(d, cock ? 0x8c2f14 : 0x7d4d2e); if (cock) { ink(d, 0x15332c, ease(0.5, 0.6, d.u)); d.sheen = 0.4 } else ink(d, 0x5a2f17, 0.15) }, quill: (d) => ink(d, cock ? 0x5b2512 : 0x5c3019),
    tail: { long: 0.05, w: 0.018, n: 7, paint: (d) => { ink(d, cock ? 0x12241f : 0x3d2214); d.rough = 0.5 } },
  }), f = m.flesh, h = m.rig.at[B.head]!, red: Paint = (d) => { ink(d, 0xb8201a); d.cover = bare; d.rough = 0.5; d.size = 0.004 }, s = cock ? 1.7 : 1
  const y = h[1] + 0.045, z = h[2] - 0.035
  // Comb and wattles, and for him the sickle feathers
  f.sheet([0, 0.25, 0.5, 0.75, 1].map((t, i) => [[0, y - 0.012 + 0.004 * Math.sin(t * 3), z - 0.02 + t * 0.045], [0.0015, y + (i % 2 ? 0.016 : 0.006) * s + 0.004, z - 0.024 + t * 0.055]] as V3[]), B.head, red)
  f.both(() => f.sheet([[[0.004, y - 0.03, z - 0.012], [0.008, y - 0.03, z + 0.002]], [[0.008, y - 0.045 * s, z - 0.014], [0.012, y - 0.045 * s, z + 0.003]], [[0.007, y - 0.052 * s, z - 0.008], [0.01, y - 0.052 * s, z]]], B.head, red), other)
  if (cock) for (const i of [0, 1, 2, 3, 4, 5]) { const e = (i - 2.5) * 0.02, r = m.rig.at[B.tail]!, l = 0.2 + (i % 3) * 0.04; f.sheet([0, 0.3, 0.6, 0.85, 1].map((t) => { const a = 2.1 - t * 2.3, w = 0.016 * Math.sin(Math.min(1, t * 1.2 + 0.25) * 2.6); return [-1, 0, 1].map((g) => [e * (1 + t) + g * w * 0.4, r[1] + Math.sin(a) * l * t + 0.02 - 0.06 * t * t + g * w * 0.6, r[2] + l * t * (0.5 + 0.6 * t)] as V3) }), B.tail, (d) => { ink(d, 0x10291f); d.cover = vane; d.size = 0.02; d.rough = 0.35 }) }
  else quills(f, [[-0.012, m.rig.at[B.tail]![1], m.rig.at[B.tail]![2]], [0.012, m.rig.at[B.tail]![1], m.rig.at[B.tail]![2]]], [[-0.03, m.rig.at[B.tail]![1] + 0.1, m.rig.at[B.tail]![2] + 0.085], [0.03, m.rig.at[B.tail]![1] + 0.1, m.rig.at[B.tail]![2] + 0.085]], 6, 0.03, [0.3, 0.6, -0.8], B.tail, (d) => ink(d, 0x4a2a17))
  return m
}

/* ------------------------------------------------------------------- on the water */

interface Swim { body: Ring[]; neck: Ring[]; bodyN: number; neckN: number; bill: Ring[]; skin: Paint; billPaint: Paint; size: number; wing?: Omit<Fold, 'paint' | 'quill'>; wingPaint: Paint; quill: (d: Dab, i: number) => void; eye: { at: V3; r: number; iris: number }; tail: { root: V3; tip: V3; w: number; n: number; paint: (d: Dab, i: number) => void }; rig: Rig; k: number; neckBones: Hold }
/** Floating bird; y = 0 is the water. */
function swimmer(q: number, o: Swim): Made {
  const f = new Flesh(q)
  f.limb(o.body, { n: o.bodyN, m: 20, bone: B.body, paint: (d) => { d.size = o.size; o.skin(d) }, k: o.k })
  f.limb(o.neck, { n: o.neckN, m: 14, bone: o.neckBones, paint: (d) => { d.size = o.size * 0.45; o.skin(d) }, k: o.k, cap: [true, false] })
  f.limb(o.bill, { n: 8, m: 10, bone: B.head, paint: (d) => { d.cover = bare; d.rough = 0.4; o.billPaint(d) }, k: 0 })
  f.eye(o.eye.at, o.eye.r, [1, 0.15, -0.3], B.head, o.eye.iris)
  const t = o.tail
  quills(f, [[-t.w * 0.3, t.root[1], t.root[2]], [t.w * 0.3, t.root[1], t.root[2]]], [[-t.w * 0.5, t.tip[1], t.tip[2] - t.w * 0.2], [t.w * 0.5, t.tip[1], t.tip[2] - t.w * 0.2]], t.n, (t.w * 1.6) / t.n, [0, 1, 0], B.tail, t.paint, 0.05)
  if (o.wing) f.both(() => folded(f, { ...o.wing!, paint: o.wingPaint, quill: o.quill }), other)
  return { flesh: f, rig: o.rig }
}
const swimRig = (long: number, high: number, at: Rig['at']): Rig => ({ kind: 'swimmer', legs: [], long, high, span: 0, at })

/** Mute swan, wings a little raised. */
export const swan = (q: number): Made => swimmer(q, {
  size: 0.032, k: 0.07, bodyN: 20, neckN: 26,
  body: [[0, 0.1, -0.44, 0.05, 0.05, 0.08], [0, 0.11, -0.39, 0.12, 0.1, 0.13], [0, 0.12, -0.26, 0.185, 0.14, 0.2], [0, 0.12, -0.05, 0.22, 0.155, 0.22], [0, 0.125, 0.16, 0.2, 0.145, 0.19], [0, 0.145, 0.34, 0.12, 0.1, 0.11], [0, 0.165, 0.46, 0.05, 0.045, 0.045]],
  neck: [[0, 0.738, -0.497, 0.021, 0.02, 0.021], [0, 0.757, -0.466, 0.032, 0.03, 0.031], [0, 0.772, -0.426, 0.037, 0.035, 0.037], [0, 0.769, -0.378, 0.035, 0.036, 0.036], [0, 0.735, -0.325, 0.031, 0.034, 0.034], [0, 0.66, -0.285, 0.031, 0.035, 0.034], [0, 0.56, -0.283, 0.034, 0.038, 0.038], [0, 0.45, -0.33, 0.039, 0.044, 0.044], [0, 0.35, -0.395, 0.047, 0.054, 0.053], [0, 0.25, -0.415, 0.062, 0.072, 0.066], [0, 0.17, -0.36, 0.088, 0.095, 0.088], [0, 0.13, -0.27, 0.11, 0.11, 0.1]],
  neckBones: (_, y) => { const t = ease(0.2, 0.36, y), u = ease(0.4, 0.58, y), v = ease(0.62, 0.74, y); return v > 0 ? [B.throat, B.head, v] : u > 0 ? [B.nape, B.throat, u] : t > 0 && y > 0.28 ? [B.neck, B.nape, ease(0.28, 0.4, y)] : [B.body, B.neck, ease(0.16, 0.28, y)] },
  bill: [[0, 0.736, -0.49, 0.02, 0.026, 0.019], [0, 0.719, -0.516, 0.0185, 0.018, 0.013], [0, 0.697, -0.542, 0.0185, 0.0095, 0.009], [0, 0.672, -0.57, 0.0195, 0.006, 0.006], [0, 0.661, -0.583, 0.011, 0.004, 0.004]],
  skin: (d) => { ink(d, 0xf3f2ec); ink(d, 0xd9c08a, ease(0.62, 0.76, d.y) * 0.14); ink(d, 0xb8b299, ease(0.06, -0.01, d.y) * 0.6); if (d.y > 0.7 && d.z < -0.468 + Math.abs(d.x) * 0.5) { ink(d, 0x141414); d.cover = bare } d.rough = 0.85 },
  billPaint: (d) => { ink(d, 0xd9601c); ink(d, 0x131313, Math.max(ease(0.16, 0.08, d.u), ease(0.93, 0.98, d.u), ease(0.72, 0.9, Math.abs(d.v)) * 0.3)); d.rough = 0.35 },
  wing: { ctrl: [[[0, 0.245, -0.24], [0.08, 0.285, -0.28], [0.165, 0.245, -0.3], [0.2, 0.11, -0.27]], [[0, 0.28, -0.08], [0.1, 0.355, -0.08], [0.215, 0.285, -0.09], [0.247, 0.09, -0.06]], [[0, 0.285, 0.13], [0.09, 0.36, 0.13], [0.2, 0.285, 0.13], [0.232, 0.1, 0.15]], [[0, 0.262, 0.33], [0.05, 0.3, 0.33], [0.112, 0.25, 0.34], [0.13, 0.155, 0.34]]], size: 0.042, tip: [0.02, 0.26, 0.57], tipLow: [0.065, 0.2, 0.5], n: 8, w: 0.075 },
  wingPaint: (d) => { ink(d, 0xf6f5f0); d.rough = 0.8 }, quill: (d) => { ink(d, 0xf4f3ee); ink(d, 0xcfcabb, ease(0.5, 0, d.u) * 0.5) },
  eye: { at: [0.031, 0.766, -0.458], r: 0.0062, iris: 0x1b120c }, tail: { root: [0, 0.17, 0.44], tip: [0, 0.215, 0.6], w: 0.15, n: 7, paint: (d) => ink(d, 0xf2f1ea) },
  rig: swimRig(1.25, 0.33, { [B.neck]: [0, 0.2, -0.33], [B.nape]: [0, 0.36, -0.39], [B.throat]: [0, 0.56, -0.285], [B.head]: [0, 0.745, -0.35], [B.tail]: [0, 0.17, 0.44], [B.foldR]: [0.12, 0.2, -0.24] }),
})

/** Mallard: 0 drake, 1 duck. 2 is a coot. */
export function duck(q: number, who = 0): Made {
  const k = who === 2 ? 0.72 : who ? 0.94 : 1, coot = who === 2, hen = who === 1
  const body: Ring[] = coot
    ? [[0, 0.06, -0.2, 0.03, 0.03, 0.05], [0, 0.062, -0.16, 0.08, 0.06, 0.08], [0, 0.065, -0.05, 0.118, 0.085, 0.11], [0, 0.065, 0.07, 0.11, 0.08, 0.1], [0, 0.065, 0.17, 0.07, 0.05, 0.07], [0, 0.06, 0.235, 0.025, 0.02, 0.03]]
    : [[0, 0.06, -0.21, 0.03, 0.03, 0.05], [0, 0.062, -0.175, 0.075, 0.055, 0.08], [0, 0.065, -0.07, 0.105, 0.075, 0.1], [0, 0.065, 0.06, 0.1, 0.07, 0.095], [0, 0.072, 0.17, 0.065, 0.045, 0.06], [0, 0.082, 0.235, 0.025, 0.02, 0.025]]
  const neck: Ring[] = coot
    ? [[0, 0.222, -0.255, 0.017, 0.017, 0.016], [0, 0.23, -0.235, 0.026, 0.026, 0.024], [0, 0.226, -0.205, 0.031, 0.031, 0.029], [0, 0.19, -0.178, 0.03, 0.031, 0.03], [0, 0.14, -0.168, 0.036, 0.038, 0.037], [0, 0.09, -0.14, 0.055, 0.052, 0.052]]
    : [[0, 0.232, -0.262, 0.018, 0.017, 0.015], [0, 0.242, -0.24, 0.027, 0.0265, 0.024], [0, 0.24, -0.208, 0.0325, 0.032, 0.029], [0, 0.208, -0.182, 0.028, 0.029, 0.027], [0, 0.165, -0.178, 0.027, 0.029, 0.028], [0, 0.12, -0.165, 0.042, 0.042, 0.04], [0, 0.08, -0.13, 0.06, 0.052, 0.052]]
  return swimmer(q, {
    size: 0.02 * k, k: 0.035 * k, bodyN: 17, neckN: 17, body: grow(k, body), neck: grow(k, neck),
    neckBones: (_, y) => { const v = ease(0.17 * k, 0.215 * k, y); return v > 0 ? [B.neck, B.head, v] : [B.body, B.neck, ease(0.09 * k, 0.15 * k, y)] },
    bill: grow(k, coot ? [[0, 0.243, -0.243, 0.008, 0.012, 0.012], [0, 0.23, -0.262, 0.0095, 0.012, 0.011], [0, 0.218, -0.285, 0.007, 0.007, 0.0065], [0, 0.21, -0.306, 0.002, 0.002, 0.002]] : [[0, 0.232, -0.258, 0.0155, 0.015, 0.0125], [0, 0.225, -0.278, 0.0145, 0.0085, 0.008], [0, 0.217, -0.3, 0.0165, 0.005, 0.0055], [0, 0.213, -0.322, 0.0165, 0.0035, 0.004], [0, 0.212, -0.331, 0.008, 0.002, 0.003]]),
    billPaint: (d) => { if (coot) ink(d, 0xefece2); else { ink(d, hen ? 0xb5743a : 0xc9b23a); ink(d, 0x24211a, hen ? ease(0.5, 0.2, Math.abs(d.v)) * 0.8 : ease(0.93, 0.98, d.u)) } },
    skin: (d) => {
      const y = d.y / k, z = d.z / k, belly = Math.abs(d.v)
      if (coot) { ink(d, 0x24262a); ink(d, 0x111214, ease(0.13, 0.18, y)); d.rough = 0.7 }
      else if (hen) { ink(d, 0x8f7655); d.cover = mottled; if (y > 0.17) { ink(d, 0xa98c66); ink(d, 0x45342a, Math.max(ease(0.262, 0.268, y), ease(0.012, 0.004, Math.abs(y - 0.247 + (z + 0.24) * 0.1))) * 0.85) } }
      else {
        ink(d, 0xbdbbb4); ink(d, 0x7d7265, ease(0.55, 0.1, belly) * 0.7)
        ink(d, 0x55291b, ease(-0.115, -0.15, z) * ease(0.168, 0.158, y)); ink(d, 0x101411, ease(0.135, 0.155, z)); ink(d, 0xe8e6df, ease(0.215, 0.23, z))
        if (y > 0.163 - (z + 0.17) * 0.25) { ink(d, 0xf0efe9); const g = ease(0.176, 0.182, y - (z + 0.17) * 0.25); ink(d, 0x0c3a22, g); d.sheen = g; d.rough = 0.8 - g * 0.4 }
      }
      ink(d, 0x5b5443, ease(0.02, -0.01, y) * 0.35)
    },
    wing: { ctrl: wide3(k, [[[0, 0.12, -0.11], [0.045, 0.133, -0.125], [0.083, 0.118, -0.13], [0.096, 0.072, -0.1]], [[0, 0.136, -0.02], [0.05, 0.149, -0.02], [0.097, 0.122, -0.03], [0.108, 0.062, 0]], [[0, 0.133, 0.08], [0.044, 0.142, 0.08], [0.085, 0.118, 0.08], [0.095, 0.067, 0.095]], [[0, 0.118, 0.17], [0.028, 0.121, 0.17], [0.052, 0.108, 0.17], [0.058, 0.082, 0.17]]]).map((r) => r.map((p) => (coot ? [p[0] * 1.08, p[1], p[2]] : p) as V3)), size: 0.021 * k, bars: coot ? undefined : [[0.7, 0.72, 0.62, 1, 0xf0efea], [0.72, 0.86, 0.62, 1, 0x23479f, 0.35], [0.86, 0.885, 0.62, 1, 0xf0efea]], tip: [0.006 * k, 0.118 * k, 0.268 * k], tipLow: [0.034 * k, 0.1 * k, 0.24 * k], n: 6, w: 0.032 * k },
    wingPaint: (d) => {
      if (coot) { ink(d, 0x26282d); return }
      if (hen) { ink(d, 0x80684c); d.cover = mottled } else { ink(d, 0x9b948a); ink(d, 0x6f655a, ease(0.2, -0.6, d.v) * 0.6) }
    },
    quill: (d) => { ink(d, coot ? 0x1c1d20 : 0x5a4c40); if (!coot) ink(d, 0xb5a78f, ease(0.6, 0.95, Math.abs(d.v)) * 0.6) },
    eye: { at: [0.0255 * k, 0.247 * k, -0.237 * k], r: 0.0042 * k, iris: coot ? 0xb4261d : 0x1f140d },
    tail: { root: [0, 0.085 * k, 0.215 * k], tip: [0, (coot ? 0.06 : 0.108) * k, (coot ? 0.29 : 0.325) * k], w: 0.075 * k, n: 6, paint: (d) => ink(d, coot ? 0x1c1d20 : hen ? 0xa88c66 : 0xe9e6de) },
    rig: swimRig(0.55 * k, 0.15 * k, { [B.neck]: [0, 0.11 * k, -0.16 * k], [B.head]: [0, 0.2 * k, -0.19 * k], [B.tail]: [0, 0.085 * k, 0.21 * k], [B.foldR]: [0.06 * k, 0.1 * k, -0.1 * k] }),
  })
}

/** Cormorant, low in the water with its bill in the air. */
export const cormorant = (q: number): Made => swimmer(q, {
  size: 0.028, k: 0.045, bodyN: 16, neckN: 20,
  body: [[0, 0.03, -0.3, 0.035, 0.03, 0.05], [0, 0.03, -0.25, 0.08, 0.055, 0.09], [0, 0.032, -0.08, 0.115, 0.07, 0.12], [0, 0.03, 0.1, 0.1, 0.06, 0.1], [0, 0.03, 0.24, 0.055, 0.035, 0.06], [0, 0.03, 0.32, 0.02, 0.015, 0.02]],
  neck: [[0, 0.402, -0.375, 0.013, 0.014, 0.013], [0, 0.404, -0.35, 0.02, 0.019, 0.02], [0, 0.392, -0.315, 0.022, 0.022, 0.023], [0, 0.35, -0.29, 0.02, 0.023, 0.023], [0, 0.27, -0.285, 0.022, 0.026, 0.026], [0, 0.18, -0.3, 0.028, 0.033, 0.033], [0, 0.1, -0.28, 0.042, 0.045, 0.045], [0, 0.05, -0.22, 0.062, 0.05, 0.05]],
  neckBones: (_, y) => (y > 0.3 ? [B.nape, B.head, ease(0.32, 0.37, y)] : y > 0.17 ? [B.neck, B.nape, ease(0.17, 0.26, y)] : [B.body, B.neck, ease(0.07, 0.15, y)]),
  bill: [[0, 0.402, -0.37, 0.012, 0.0125, 0.013], [0, 0.408, -0.395, 0.0085, 0.008, 0.0075], [0, 0.415, -0.425, 0.0062, 0.006, 0.005], [0, 0.418, -0.442, 0.0045, 0.0045, 0.009], [0, 0.408, -0.449, 0.0015, 0.002, 0.002]],
  billPaint: (d) => { ink(d, 0x8d8a7c); ink(d, 0xd9a52b, ease(0.3, 0.1, d.u)) }, skin: (d) => { ink(d, 0x14171b); if (d.y > 0.34) ink(d, 0xe6e2d6, ease(0.62, 0.78, Math.abs(d.v)) * ease(0.37, 0.39, d.y)); d.sheen = 0.35; d.rough = 0.55 },
  wing: { ctrl: [[[0.02, 0.095, -0.2], [0.085, 0.085, -0.21], [0.1, 0.04, -0.18]], [[0.012, 0.108, -0.05], [0.105, 0.085, -0.05], [0.118, 0.03, -0.02]], [[0.01, 0.1, 0.1], [0.09, 0.08, 0.1], [0.1, 0.03, 0.11]], [[0.008, 0.078, 0.22], [0.05, 0.068, 0.22], [0.056, 0.042, 0.22]]], size: 0.03, tip: [0.006, 0.075, 0.35], tipLow: [0.03, 0.055, 0.31], n: 6, w: 0.045 },
  wingPaint: (d) => { ink(d, 0x2b2620); d.sheen = 0.3; d.rough = 0.5 }, quill: (d) => { ink(d, 0x15161a); d.rough = 0.5 }, eye: { at: [0.0185, 0.408, -0.355], r: 0.0042, iris: 0x1f8a72 }, tail: { root: [0, 0.035, 0.3], tip: [0, 0.03, 0.47], w: 0.07, n: 6, paint: (d) => ink(d, 0x15161a) },
  rig: swimRig(0.9, 0.11, { [B.neck]: [0, 0.09, -0.27], [B.nape]: [0, 0.23, -0.29], [B.head]: [0, 0.37, -0.31], [B.tail]: [0, 0.03, 0.29], [B.foldR]: [0.06, 0.08, -0.18] }),
})
/** Brown pelican afloat, bill resting on the breast. */
export const pelican = (q: number): Made => swimmer(q, {
  size: 0.036, k: 0.06, bodyN: 18, neckN: 22,
  body: [[0, 0.12, -0.36, 0.05, 0.05, 0.08], [0, 0.13, -0.3, 0.12, 0.09, 0.14], [0, 0.14, -0.12, 0.17, 0.12, 0.2], [0, 0.135, 0.1, 0.165, 0.115, 0.18], [0, 0.14, 0.28, 0.1, 0.075, 0.1], [0, 0.15, 0.38, 0.04, 0.03, 0.04]],
  neck: [[0, 0.575, -0.402, 0.02, 0.02, 0.021], [0, 0.6, -0.375, 0.034, 0.032, 0.034], [0, 0.6, -0.33, 0.039, 0.036, 0.038], [0, 0.565, -0.285, 0.034, 0.037, 0.036], [0, 0.49, -0.262, 0.035, 0.04, 0.038], [0, 0.4, -0.29, 0.038, 0.044, 0.043], [0, 0.31, -0.33, 0.046, 0.055, 0.052], [0, 0.22, -0.32, 0.065, 0.07, 0.065], [0, 0.15, -0.24, 0.09, 0.08, 0.08]],
  neckBones: (_, y, z) => (y > 0.5 || z < -0.4 ? [B.nape, B.head, ease(0.5, 0.57, y)] : y > 0.3 ? [B.neck, B.nape, ease(0.3, 0.45, y)] : [B.body, B.neck, ease(0.18, 0.28, y)]),
  bill: [[0, 0.575, -0.395, 0.021, 0.022, 0.024], [0, 0.535, -0.435, 0.02, 0.011, 0.05], [0, 0.47, -0.495, 0.019, 0.009, 0.055], [0, 0.4, -0.555, 0.018, 0.008, 0.035], [0, 0.34, -0.605, 0.016, 0.007, 0.012], [0, 0.31, -0.625, 0.007, 0.005, 0.012]],
  billPaint: (d) => { ink(d, 0xb8a98c); ink(d, 0x4a3b33, ease(0.4, 0.62, Math.abs(d.v)) * 0.95); ink(d, 0xc98a4a, ease(0.85, 1, d.u) * 0.7) },
  skin: (d) => { ink(d, 0x5f5850); ink(d, 0xe9e2cf, ease(0.32, 0.42, d.y)); ink(d, 0xdcb95c, ease(0.58, 0.63, d.y) * 0.8); ink(d, 0x5b2f1d, ease(0.42, 0.1, Math.abs(d.v)) * ease(0.3, 0.38, d.y) * ease(0.57, 0.5, d.y)) },
  wing: { ctrl: [[[0.03, 0.235, -0.22], [0.14, 0.22, -0.25], [0.165, 0.13, -0.22]], [[0.02, 0.268, -0.04], [0.17, 0.235, -0.04], [0.19, 0.12, -0.02]], [[0.018, 0.262, 0.13], [0.15, 0.225, 0.13], [0.165, 0.12, 0.15]], [[0.015, 0.225, 0.29], [0.08, 0.205, 0.29], [0.09, 0.15, 0.29]]], size: 0.04, tip: [0.012, 0.215, 0.46], tipLow: [0.05, 0.18, 0.4], n: 7, w: 0.06 },
  wingPaint: (d) => { ink(d, 0x857b6e); d.cover = mottled }, quill: (d) => ink(d, 0x2c2723), eye: { at: [0.033, 0.612, -0.372], r: 0.0065, iris: 0xe6dcc0 }, tail: { root: [0, 0.15, 0.36], tip: [0, 0.17, 0.48], w: 0.13, n: 6, paint: (d) => ink(d, 0x5a5249) },
  rig: swimRig(1.15, 0.27, { [B.neck]: [0, 0.22, -0.3], [B.nape]: [0, 0.42, -0.28], [B.head]: [0, 0.57, -0.31], [B.tail]: [0, 0.15, 0.36], [B.foldR]: [0.1, 0.2, -0.2] }),
})
/** Grey heron, waiting at the water's edge. */
export function heron(q: number): Made {
  const f = new Flesh(q), grey: Paint = (d) => { d.size = 0.02; ink(d, 0xa7abad); ink(d, 0xe9e8e3, Math.max(ease(0.72, 0.8, d.y), ease(0.5, 0.8, Math.abs(d.v)) * ease(0.5, 0.62, d.y))) ; if (d.y > 0.7) { ink(d, 0xefeeea); ink(d, 0x17191c, ease(0.35, 0.12, Math.abs(d.v)) * ease(0.86, 0.89, d.y)); ink(d, 0x2a2c30, ease(0.8, 0.9, Math.abs(d.v)) * (Math.sin(d.y * 160) > 0 ? 0.8 : 0) * ease(0.88, 0.82, d.y)) } }
  f.limb([[0, 0.585, -0.13, 0.03, 0.03, 0.035], [0, 0.565, -0.1, 0.06, 0.055, 0.07], [0, 0.535, 0, 0.078, 0.066, 0.085], [0, 0.49, 0.12, 0.066, 0.055, 0.068], [0, 0.445, 0.22, 0.034, 0.028, 0.032], [0, 0.425, 0.27, 0.014, 0.012, 0.014]], { n: 15, m: 16, bone: B.body, paint: grey, k: 0.04 })
  f.limb([[0, 0.888, -0.232, 0.012, 0.012, 0.012], [0, 0.898, -0.205, 0.02, 0.019, 0.019], [0, 0.898, -0.165, 0.022, 0.02, 0.022], [0, 0.872, -0.13, 0.018, 0.02, 0.02], [0, 0.81, -0.12, 0.017, 0.02, 0.02], [0, 0.735, -0.155, 0.019, 0.022, 0.022], [0, 0.665, -0.185, 0.023, 0.028, 0.027], [0, 0.6, -0.155, 0.036, 0.038, 0.038], [0, 0.56, -0.09, 0.052, 0.048, 0.05]], { n: 22, m: 12, paint: (d) => { grey(d); d.size = 0.011 }, k: 0.04, bone: (_, y) => (y > 0.82 ? [B.nape, B.head, ease(0.82, 0.88, y)] : y > 0.68 ? [B.neck, B.nape, ease(0.68, 0.78, y)] : [B.body, B.neck, ease(0.57, 0.66, y)]) })
  f.limb([[0, 0.886, -0.225, 0.0105, 0.0115, 0.0105], [0, 0.879, -0.275, 0.0065, 0.0075, 0.007], [0, 0.868, -0.345, 0.0015, 0.002, 0.002]], { n: 5, m: 8, bone: B.head, paint: (d) => { ink(d, 0xc99b3f); d.cover = bare; d.rough = 0.4 }, k: 0 })
  f.eye([0.0185, 0.901, -0.205], 0.0045, [1, 0.1, -0.3], B.head, 0xe8c63a)
  f.sheet([[[0, 0.906, -0.15], [0.006, 0.9, -0.15]], [[0, 0.87, -0.06], [0.004, 0.866, -0.06]], [[0, 0.835, 0], [0.001, 0.834, 0]]], B.head, (d) => { ink(d, 0x15171a); d.cover = vane; d.size = 0.01 })
  quills(f, [[-0.012, 0.43, 0.25], [0.012, 0.43, 0.25]], [[-0.03, 0.37, 0.36], [0.03, 0.37, 0.36]], 5, 0.024, [0, 1, 0.3], B.tail, (d) => ink(d, 0x8d9296))
  f.both(() => {
    folded(f, { ctrl: [[[0.025, 0.625, -0.09], [0.07, 0.6, -0.1], [0.078, 0.54, -0.085]], [[0.018, 0.61, 0.0], [0.085, 0.565, 0.0], [0.082, 0.49, 0.02]], [[0.014, 0.562, 0.11], [0.074, 0.52, 0.115], [0.07, 0.45, 0.125]], [[0.01, 0.5, 0.21], [0.042, 0.465, 0.215], [0.044, 0.43, 0.215]]], size: 0.024, paint: (d) => { ink(d, 0x93999e); ink(d, 0x202327, ease(-0.02, -0.06, d.z) * ease(-0.2, 0.3, d.v)) }, quill: (d) => ink(d, 0x2a2d31), tip: [0.006, 0.41, 0.34], tipLow: [0.03, 0.4, 0.31], n: 6, w: 0.036 })
    f.limb([[0.042, 0.47, 0.03, 0.032, 0.036], [0.04, 0.4, 0.035, 0.014, 0.017], [0.038, 0.33, 0.04, 0.007, 0.0075]], { n: 5, m: 9, bone: B.legs, paint: grey, k: 0.02 })
    foot(f, 0.038, [0.24, 0.045], [0, 0.03], 0.0062, 0.075, 0x8d7f55, 0)
    f.limb([[0.038, 0.34, 0.04, 0.0066, 0.0072], [0.038, 0.24, 0.045, 0.0078, 0.0085]], { n: 3, m: 6, bone: B.legs, paint: (d) => leg(d, 0x8d7f55), k: 0 })
  }, other)
  return { flesh: f, rig: { kind: 'bird', long: 0.72, high: 0.62, span: 0, legs: [{ x: 0.038, at: [[0.46, 0.03], [0.24, 0.045], [0, 0.03], [0, 0.03]], bend: -1 }], at: { [B.body]: [0, 0.5, 0.02], [B.neck]: [0, 0.6, -0.14], [B.nape]: [0, 0.74, -0.15], [B.head]: [0, 0.87, -0.14], [B.tail]: [0, 0.43, 0.25], [B.foldR]: [0.05, 0.58, -0.08] } } }
}
