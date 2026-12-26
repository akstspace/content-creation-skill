import { COVER, Flesh, dist, ease, flow, ink, type Hold, type Paint, type Ring, type V3 } from './flesh'
import type { Leg, Made } from './birds'
import { B, CAT_EYE, other } from './skin'

const { fur, bare } = COVER
interface Limb4 { /** From the shoulder or hip down to the toes */ rings: Ring[]; /** Hip, first joint, second joint, sole: height and place along the body */ at: [y: number, z: number][]; n?: number; m?: number }
interface Beast {
  /** Breast to rump */ trunk: Ring[]; /** Nose over the skull into the breast */ head: Ring[]; tail: Ring[]
  front: Limb4; hind: Limb4
  /** Length of the hair strokes */ hair: number; skin: Paint; /** Blend between limbs */ k: number
  /** Pivots: middle of the back, base of the neck, back of the skull */ pivots: { chest: V3; neck: V3; head: V3 }
  eye?: { at: V3; r: number; iris: number }; nose: { at: V3; r: [number, number, number]; color: number }
  hoof?: number; tailBare?: number; neckAt: [number, number]
  curlTail?: boolean
  extra?: (f: Flesh, near: boolean) => void
  long: number; high: number; n?: [number, number, number]
}

/** How far along a limb the place closest to a joint is, 0..1 */
function along(rings: Ring[], y: number, z: number) {
  const c = flow(rings, 40), x = rings[0][0]
  let best = 0, d = 1e9
  c.forEach((q, i) => { const e = dist([x, q[1], q[2]], [x, y, z]); if (e < d) { d = e; best = i / 39 } })
  return best
}

function beast(q: number, o: Beast): Made {
  const f = new Flesh(q), near = q >= 0.5, coat: Paint = (d) => { d.cover = fur; d.size = o.hair; d.rough = 0.85; o.skin(d) }, [nt, nh, nl] = o.n ?? [16, 16, 13], z0 = o.pivots.chest[2]
  f.limb(o.trunk, { n: nt, m: 18, bone: (_, y, z) => [B.body, B.chest, ease(z0 + 0.12 * o.long, z0 - 0.12 * o.long, z)], paint: coat, k: o.k, whole: true })
  f.limb(o.head, { n: nh, m: 16, paint: coat, k: o.k, bone: (_x, _y, _z, u) => { const [a, b] = o.neckAt; return u < (a + b) / 2 ? [B.neck, B.head, ease(b, a, u)] : [B.neck, B.chest, ease(b, 1, u)] } })
  // Keep the mobile root buried in the rump. Knitting pulls its underside out onto the
  // stationary flank, leaving a triangular fold when the tail swings up.
  f.limb(o.tail, { n: o.curlTail ? 23 : 11, m: o.curlTail ? 12 : 8, paint: (d) => { coat(d); if (o.tailBare !== undefined) ink(d, o.tailBare) }, k: o.curlTail ? 0 : o.k * 0.5, bone: (_x, _y, _z, u) => (u < 0.08 ? [B.body, B.tail, u / 0.08] : u < 0.5 ? [B.tail, B.tail2, ease(0.25, 0.42, u)] : [B.tail2, B.tail3, ease(0.58, 0.75, u)]) })
  if (o.eye) f.eye(o.eye.at, o.eye.r, [1, 0.15, -0.55], B.head, o.eye.iris)
  const [nx, ny, nz] = o.nose.at
  f.limb([[nx, ny, nz - o.nose.r[2], o.nose.r[0] * 0.5, o.nose.r[1] * 0.5], [nx, ny, nz, o.nose.r[0], o.nose.r[1]], [nx, ny, nz + o.nose.r[2] * 1.4, o.nose.r[0] * 0.9, o.nose.r[1] * 0.9]], { n: 4, m: 8, bone: B.head, k: 0, paint: (d) => { ink(d, o.nose.color); d.cover = bare; d.rough = 0.35; d.size = 0.01 } })
  const legs: Leg[] = []
  ;[o.front, o.hind].forEach((l, i) => {
    const bone = B.legs + i * 6, ub = along(l.rings, ...l.at[1]), uc = along(l.rings, ...l.at[2]), hold: Hold = (_x, _y, _z, u) => {
      if (u < ub - 0.09) return [i ? B.body : B.chest, bone, ease(0.02, Math.min(0.24, ub - 0.09), u)]
      return u < (ub + uc) / 2 ? [bone, bone + 1, ease(ub - 0.08, ub + 0.08, u)] : [bone + 1, bone + 2, ease(uc - 0.06, uc + 0.06, u)]
    }
    f.both(() => {
      f.limb(l.rings, { n: l.n ?? nl, m: l.m ?? 10, bone: hold, k: o.k, whole: near, paint: (d) => { coat(d); if (o.hoof && d.y < o.hoof) { ink(d, 0x2b2520); d.cover = bare; d.rough = 0.5 } }, cap: [false, true] })
    }, (b) => (b === bone || b === bone + 1 || b === bone + 2 ? b + 3 : other(b >= B.legs ? 0 : b)))
    for (const s of [1, -1]) legs.push({ x: l.rings[l.rings.length - 1][0] * s, at: l.at, bend: 1 })
  })
  o.extra?.(f, near)
  const t = o.tail, c = flow(t, 4, [0, o.curlTail ? 1 / 3 : 0.5, 2 / 3, 1]), p = o.pivots
  return { flesh: f, rig: { kind: 'beast', curlTail: o.curlTail, legs, long: o.long, high: o.high, span: 0, at: { [B.body]: [0, p.chest[1], o.hind.at[0][1]], [B.chest]: p.chest, [B.neck]: p.neck, [B.head]: p.head, [B.tail]: [0, t[0][1], t[0][2]], [B.tail2]: [0, c[1][1], c[1][2]], [B.tail3]: [0, c[2][1], c[2][2]] } } }
}
/** Pointed or hanging ear: a shell with a pale inside. */
function ear(f: Flesh, root: [V3, V3], tip: V3, cup: V3, skin: Paint, inside: number) {
  const row = (t: number) => { const a = root[0].map((v, k) => v + (tip[k] - v) * t) as V3, b = root[1].map((v, k) => v + (tip[k] - v) * t) as V3, w = (1 - t) ** 0.7; return [0, 0.5, 1].map((s) => a.map((v, k) => v + (b[k] - v) * s + cup[k] * Math.sin(s * Math.PI) * w) as V3) }
  f.both(() => { const r = [0, 0.3, 0.6, 0.85, 1].map(row); f.sheet(r, B.head, (d) => { d.cover = fur; d.size = 0.02; skin(d) }); f.sheet(r.map((l) => l.map((p) => p.map((v, k) => v + cup[k] * 0.25 - 0) as V3)), B.head, (d) => { ink(d, inside); d.cover = bare; d.rough = 0.8; d.size = 0.02 }) }, other)
}

/** A shallow cornea bounded by two rising lids. Coordinates in mm on the right cheek. */
function catEye(f: Flesh, near: boolean, iris: number, main: number) {
  const steps = near ? 12 : 4
  const row = (v: number, spread = 0, depth = 0) => Array.from({ length: steps + 1 }, (_, i): V3 => {
    const u = 2 * i / steps - 1, arch = (1 - u * u) ** 0.72
    const x = u * (10 + spread), h = v * (0.45 + (v > 0 ? 6.4 : 5.2) * arch + spread)
    return [(26 + x) / 1000, (253 + 0.21 * x + h) / 1000,
      (-245.7 + 0.61 * x + 0.31 * h + 1.6 * u * u - 2.8 * arch * (1 - v * v) + depth) / 1000]
  })
  f.sheet((near ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1]).map(v => row(v)), B.head, d => {
    ink(d, iris); d.cover = CAT_EYE; d.rough = 0.1
  }, true)
  const lids = [-1, 1].map(v => near
    ? [row(v), row(v, 1.2, -0.7), row(v, 3, 0.4), row(v, 7, 11)]
    : [row(v), row(v, 3, 0.4), row(v, 7, 11)])
  const edge: Paint = d => {
    d.cover = fur; d.size = 0.004
    ink(d, main); ink(d, 0x201916, ease(0.7, 0.25, d.u))
  }
  f.sheet(lids[0], B.head, edge)
  f.sheet(lids[1], B.head, edge, true)
  for (const j of [0, steps]) f.sheet(lids[0].map((r, i) => [r[j], lids[1][i][j]]), B.head, edge, j === 0)
}

/** The inner bowl and convex back share a rim, narrowing to a rounded tip. */
function catEar(f: Flesh, near: boolean, main: number, stripe: number) {
  // height, centre, half width, depth along the rim, thickness scale (mm)
  const sections = [[255, 31, 20, -196, 1], [273, 33, 22, -195, 1], [287, 36, 18, -193, 0.93],
    [300, 40, 13, -191, 0.72], [312, 43, 7.5, -189, 0.45], [319, 45, 4, -188, 0.24], [321, 45, 1.8, -188, 0]]
  const cols = near ? 12 : 4
  for (const front of [true, false]) {
    const rows = sections.filter((_, i) => near || i % 2 === 0).map(([y, x, w, z, scale]) =>
      Array.from({ length: cols + 1 }, (_, i): V3 => {
        const u = 2 * i / cols - 1, bow = Math.sqrt(1 - u * u)
        const depth = front ? 12 * bow ** 3 - 6 * bow : 17 * bow
        return [(x + u * w) / 1000, (y - u * w * 0.36) / 1000, (z + u * w * 0.58 + depth * scale) / 1000]
      }))
    f.sheet(rows, B.head, d => {
      d.cover = fur; d.size = 0.006
      ink(d, main); ink(d, stripe, 0.7 * ease(0.5, 1, d.u))
      if (front) ink(d, 0xc98d82, ease(0.9, 0.52, Math.abs(d.v)) * ease(0.04, 0.32, d.u) * ease(0.96, 0.64, d.u))
    }, front)
  }
}

/** Continuous lip and whisker pad, tucked under the bridge and into the cheek. */
function catMuzzle(f: Flesh, pale: number, main: number) {
  // Centre height, projection, half width and fullness beside the philtrum (mm).
  const rows = [[216, -235, 16, 0], [222, -249, 21, 0.8], [225, -252, 25, 1.7],
    [231, -254, 30, 2.2], [238, -254, 29, 1.1], [244, -251, 26, 0.3], [252, -241, 22, 0]]
  f.sheet(rows.map(([y, z, width, pad]) => Array.from({ length: 11 }, (_, i): V3 => {
    const u = i / 10, bulge = Math.sin(Math.PI * Math.min(1, u * 1.5))
    return [width * u / 1000, (y + u * u * 3 - pad * bulge) / 1000, (z + u * u * 19 - pad * bulge) / 1000]
  })), B.head, d => {
    d.cover = fur; d.size = 0.004; ink(d, pale)
    ink(d, main, Math.max(ease(0.012, 0.029, Math.abs(d.x)), ease(0.236, 0.249, d.y)))
    if (d.u === 0.5 && Math.abs(d.x) < 0.001) ink(d, 0x64473c, 0.7)
  }, true)
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    f.sheet([0, 0.14, 0.35, 0.6, 0.82, 1].map(t => [-1, 1].map(s => {
      const r = s * (0.00042 - t * 0.00036)
      return [0.012 + t * (0.067 - i * i * 0.005), 0.23 + i * (0.0024 + t * 0.009) - 0.009 * t * t + r,
        -0.248 - (0.019 + i * 0.002) * Math.sin(t * 3.1) + r * 0.55] as V3
    })), B.head, d => { d.cover = bare; ink(d, 0xf6ebd7) }, true)
  }
}

/** Cat: 0 grey tabby, 1 ginger, 2 black and white. */
export function cat(q: number, coat = 0): Made {
  const main = [0x958779, 0xcd8a4c, 0x242329][coat], pale = [0xe2d6c1, 0xffe4bb, 0xeceae3][coat], stripe = [0x322c27, 0x914921, 0x17171a][coat]
  const skin: Paint = (d) => {
    ink(d, main)
    const under = ease(-0.25, -0.8, d.ny), x = Math.abs(d.x), { y, z } = d
    if (z > 0.18) {
      ink(d, stripe, Math.max(ease(0.06, 0.7, Math.cos(d.u * 31)), ease(0.84, 0.92, d.u)))
      return
    }
    if (coat < 2) {
      const face = z < -0.15, wave = face ? (y > 0.25 ? x * 260 + 25 * z : y * 310 + 58 * z) : y < 0.12 ? y * 161 : z * 123 + 1.5 * Math.sin(y * 36 + z * 14)
      const spine = ease(0.019, 0.005, x) * ease(0.195, 0.23, y) * ease(-0.18, -0.12, z)
      ink(d, stripe, Math.max(spine, ease(0.18, 0.87, Math.cos(wave))) * (1 - under * 0.85))
      ink(d, pale, Math.max(under * 0.52, ease(0.034, 0.017, y) * 0.84, ease(-0.214, -0.232, z) * ease(0.25, 0.234, y)))
    } else {
      ink(d, pale, Math.max(ease(0.045, 0.03, y), under * ease(0.02, -0.05, z) * ease(0.236, 0.222, y), ease(-0.214, -0.224, z) * ease(0.27 - x, 0.26 - x, y)))
    }
  }
  return beast(q, {
    n: [30, 25, 20], curlTail: true,
    trunk: [[0, 0.18, -0.15, 0.028, 0.035, 0.033], [0, 0.18, -0.115, 0.05, 0.054, 0.061], [0, 0.176, -0.065, 0.056, 0.057, 0.071], [0, 0.174, 0.005, 0.055, 0.055, 0.065], [0, 0.183, 0.074, 0.051, 0.055, 0.061], [0, 0.183, 0.128, 0.055, 0.058, 0.062], [0, 0.18, 0.17, 0.036, 0.04, 0.045], [0, 0.18, 0.181, 0.018, 0.022]],
    head: [[0, 0.239, -0.247, 0.018, 0.009, 0.021], [0, 0.241, -0.235, 0.036, 0.024, 0.032], [0, 0.243, -0.218, 0.051, 0.044, 0.042], [0, 0.244, -0.194, 0.056, 0.05, 0.044], [0, 0.237, -0.168, 0.049, 0.046, 0.043], [0, 0.215, -0.137, 0.045, 0.044, 0.049], [0, 0.182, -0.079, 0.048, 0.046, 0.053]],
    tail: [[0, 0.2, 0.16, 0.018, 0.018], [0, 0.2, 0.2, 0.015, 0.015], [0, 0.176, 0.244, 0.014, 0.014], [0, 0.14, 0.293, 0.013, 0.013], [0, 0.134, 0.34, 0.012, 0.012], [0, 0.147, 0.367, 0.011, 0.011], [0, 0.161, 0.375, 0.007, 0.007]],
    front: { rings: [[0.03, 0.195, -0.095, 0.023, 0.039], [0.038, 0.143, -0.092, 0.022, 0.032], [0.038, 0.112, -0.082, 0.017, 0.021], [0.036, 0.064, -0.096, 0.013, 0.015], [0.036, 0.032, -0.1, 0.013, 0.014], ...paw(0.036, -0.11)], at: [[0.18, -0.105], [0.119, -0.079], [0.036, -0.1], [0, -0.11]] },
    hind: { rings: [[0.028, 0.2, 0.118, 0.026, 0.045], [0.039, 0.161, 0.108, 0.03, 0.051], [0.041, 0.117, 0.103, 0.024, 0.038], [0.04, 0.087, 0.131, 0.016, 0.022], [0.038, 0.062, 0.155, 0.013, 0.014], [0.037, 0.032, 0.145, 0.012, 0.013], ...paw(0.037, 0.133)], at: [[0.18, 0.127], [0.116, 0.085], [0.062, 0.155], [0, 0.133]] },
    hair: 0.009, skin, k: 0.018, neckAt: [0.42, 0.61], pivots: { chest: [0, 0.185, 0.03], neck: [0, 0.194, -0.11], head: [0, 0.235, -0.165] },
    nose: { at: [0, 0.241, -0.255], r: [0.0065, 0.004, 0.003], color: [0x95584d, 0xc87568, 0x33262b][coat] },
    long: 0.44, high: 0.24, extra: (f, near) => {
      f.both(() => {
        catEar(f, near, main, stripe)
        catEye(f, near, [0xb5aa69, 0xd7a45e, 0xa2bd80][coat], main)
        if (!near) return
        catMuzzle(f, pale, main)
        const light: Paint = (d) => { d.cover = fur; d.size = 0.005; ink(d, pale) }
        for (const [x, z, bone] of [[0.036, -0.11, B.legs + 2], [0.037, 0.133, B.legs + 8]]) {
          for (const i of [-1.5, -0.5, 0.5, 1.5]) {
            const tx = x + i * 0.009, tz = z - 0.028 + Math.abs(i) * 0.003
            f.limb([[tx, 0.01, tz, 0.004, 0.006], [tx, 0.011, tz + 0.006, 0.0058, 0.01], [tx, 0.011, z - 0.009, 0.005, 0.008]], { n: 3, m: 6, bone, paint: light, k: 0 })
          }
        }
      }, other)
    },
  })
}

/** Paw bends forwards under the wrist. The section's positive axis now faces the ground. */
function paw(x: number, z: number): Ring[] {
  return [[x, 0.016, z + 0.006, 0.016, 0.014, 0.014], [x, 0.012, z - 0.006, 0.019, 0.012, 0.014, 2.5], [x, 0.01, z - 0.02, 0.016, 0.009, 0.01]]
}

/** Street dog of India: lean, curled tail. 0 fawn, 1 black with white, 2 patched brown. */
export function dog(q: number, coat = 0): Made {
  const skin: Paint = (d) => {
    const under = ease(-0.3, -0.85, d.ny)
    if (coat === 0) { ink(d, 0xa1835f); ink(d, 0x6f5338, ease(0.55, 1, d.ny) * ease(0.36, 0.44, d.y) * 0.75); ink(d, 0xcfbb9c, under * 0.65); ink(d, 0xd9cbb2, ease(0.09, 0.03, d.y)); ink(d, 0x3a2a20, ease(-0.44, -0.485, d.z) * 0.8) }
    else if (coat === 1) { ink(d, 0x1b1a1b); ink(d, 0xe8e4da, Math.max(ease(0.12, 0.08, d.y), under * ease(0.05, -0.1, d.z) * ease(0.47, 0.44, d.y), ease(0.018, 0.012, Math.abs(d.x)) * ease(0.5, 0.52, d.y) * ease(-0.36, -0.4, d.z))) }
    else { ink(d, 0xe2dccf); ink(d, 0x6f4526, ease(0.1, 0.35, Math.sin(d.z * 13 + 1.1) + Math.sin(d.y * 17 + d.z * 7) * 0.7)); if (d.z < -0.32) ink(d, 0x6f4526, ease(0.02, 0.035, Math.abs(d.x))) }
  }
  return beast(q, {
    trunk: [[0, 0.4, -0.285, 0.04, 0.045, 0.06], [0, 0.4, -0.24, 0.072, 0.075, 0.1], [0, 0.39, -0.13, 0.083, 0.09, 0.118], [0, 0.395, 0.0, 0.078, 0.082, 0.098], [0, 0.415, 0.12, 0.066, 0.068, 0.066], [0, 0.41, 0.215, 0.064, 0.066, 0.068], [0, 0.4, 0.28, 0.03, 0.035, 0.04]],
    head: [[0, 0.5, -0.5, 0.021, 0.017, 0.022], [0, 0.507, -0.472, 0.03, 0.022, 0.03], [0, 0.516, -0.43, 0.034, 0.027, 0.036], [0, 0.536, -0.395, 0.049, 0.039, 0.047], [0, 0.55, -0.35, 0.063, 0.051, 0.055], [0, 0.538, -0.3, 0.06, 0.055, 0.056], [0, 0.496, -0.26, 0.057, 0.058, 0.062], [0, 0.452, -0.21, 0.063, 0.063, 0.075], [0, 0.42, -0.14, 0.067, 0.06, 0.078]],
    tail: [[0, 0.435, 0.265, 0.022, 0.022], [0, 0.475, 0.31, 0.019, 0.019], [0, 0.54, 0.335, 0.02, 0.02], [0, 0.6, 0.315, 0.02, 0.02], [0, 0.625, 0.26, 0.0185, 0.0185], [0, 0.6, 0.215, 0.01, 0.01]],
    front: { rings: [[0.045, 0.42, -0.19, 0.032, 0.062, 0.056], [0.058, 0.33, -0.185, 0.031, 0.046, 0.044], [0.06, 0.25, -0.172, 0.022, 0.028, 0.026], [0.058, 0.15, -0.18, 0.017, 0.0195, 0.0185], [0.057, 0.075, -0.185, 0.0165, 0.018, 0.0175], [0.057, 0.035, -0.192, 0.0185, 0.018, 0.0185], [0.057, 0.018, -0.21, 0.0215, 0.0165, 0.0175], [0.057, 0.014, -0.232, 0.016, 0.011, 0.012]], at: [[0.42, -0.215], [0.275, -0.165], [0.09, -0.184], [0, -0.205]] },
    hind: { rings: [[0.04, 0.41, 0.195, 0.032, 0.066, 0.064], [0.058, 0.335, 0.175, 0.036, 0.066, 0.058], [0.06, 0.265, 0.17, 0.027, 0.046, 0.036], [0.057, 0.2, 0.218, 0.0175, 0.024, 0.021], [0.055, 0.148, 0.262, 0.0145, 0.0175, 0.017], [0.054, 0.08, 0.25, 0.015, 0.016, 0.016], [0.054, 0.032, 0.236, 0.018, 0.017, 0.018], [0.054, 0.017, 0.216, 0.0205, 0.0155, 0.0165], [0.054, 0.014, 0.196, 0.0155, 0.011, 0.012]], at: [[0.41, 0.215], [0.275, 0.142], [0.15, 0.264], [0, 0.225]] },
    hair: 0.016, skin, k: 0.04, neckAt: [0.44, 0.6], pivots: { chest: [0, 0.42, 0.02], neck: [0, 0.45, -0.22], head: [0, 0.525, -0.3] },
    eye: { at: [0.032, 0.5495, -0.4045], r: 0.0105, iris: 0x5a3216 }, nose: { at: [0, 0.51, -0.506], r: [0.012, 0.0095, 0.007], color: 0x18130f },
    long: 0.85, high: 0.49, extra: (f) => ear(f, [[0.018, 0.592, -0.34], [0.062, 0.567, -0.32]], [0.055, 0.672, -0.33], [0.004, 0, 0.024], skin, 0x9c7a68),
  })
}

/** Zebu cow of the Indian street: 0 white-grey, 1 red-brown, 2 black pied. */
export function cow(q: number, coat = 0): Made {
  const skin: Paint = (d) => {
    const under = ease(-0.3, -0.9, d.ny), patch = ease(-0.05, 0.12, Math.sin(d.z * 4.3 + 0.6) + Math.sin(d.y * 7.3 + d.z * 3.1 + d.x * 4) * 0.75 - 0.25)
    if (coat === 0) { ink(d, 0xc6bfb2); ink(d, 0x8b857b, ease(1.15, 1.42, d.y) * ease(0.1, -0.5, d.z) * 0.7); ink(d, 0xa7a196, ease(0.5, 0.2, d.y) * 0.4) }
    else if (coat === 1) { ink(d, 0x724833); ink(d, 0x9c7354, under * 0.6); ink(d, 0xe9e0d0, ease(0.45, 0.3, d.y) * 0.5) }
    else { ink(d, 0xe7e2d8); ink(d, 0x1e1b1a, patch) }
    if (d.z < -1.3) { ink(d, 0x2a2322, ease(-1.3, -1.39, d.z)) }
    // Dust and mud from below
    ink(d, 0x6b5943, ease(0.5, 0.12, d.y) * 0.45); d.rough = 0.8
  }
  const horn: Paint = (d) => { ink(d, 0x6b6152); ink(d, 0x211c18, ease(0.45, 0.9, d.u)); d.cover = bare; d.rough = 0.45; d.size = 0.02 }
  return beast(q, {
    n: [22, 20, 16],
    trunk: [[0, 1.0, -0.72, 0.1, 0.11, 0.18], [0, 1.03, -0.62, 0.19, 0.18, 0.31], [0, 1.03, -0.42, 0.235, 0.235, 0.37, 2.2], [0, 1.01, -0.12, 0.29, 0.225, 0.41, 2.2], [0, 1.02, 0.18, 0.305, 0.215, 0.41, 2.25], [0, 1.05, 0.44, 0.265, 0.2, 0.32, 2.5], [0, 1.065, 0.6, 0.255, 0.19, 0.25, 3], [0, 1.06, 0.74, 0.16, 0.15, 0.2, 2.6], [0, 1.05, 0.81, 0.07, 0.08, 0.11]],
    head: [[0, 1.03, -1.42, 0.068, 0.045, 0.055], [0, 1.05, -1.385, 0.096, 0.062, 0.075], [0, 1.095, -1.3, 0.098, 0.068, 0.092], [0, 1.18, -1.18, 0.108, 0.078, 0.14], [0, 1.265, -1.05, 0.138, 0.082, 0.165], [0, 1.3, -0.95, 0.112, 0.085, 0.145], [0, 1.265, -0.84, 0.11, 0.125, 0.2], [0, 1.2, -0.71, 0.14, 0.155, 0.27], [0, 1.11, -0.54, 0.17, 0.175, 0.31]],
    tail: [[0, 1.215, 0.77, 0.03, 0.03], [0, 1.16, 0.83, 0.024, 0.024], [0, 0.95, 0.85, 0.017, 0.017], [0, 0.7, 0.845, 0.0145, 0.0145], [0, 0.55, 0.84, 0.016, 0.016], [0, 0.46, 0.84, 0.036, 0.036], [0, 0.34, 0.835, 0.03, 0.03], [0, 0.25, 0.83, 0.006, 0.006]],
    front: { rings: [[0.13, 1.06, -0.5, 0.095, 0.19, 0.17], [0.17, 0.84, -0.49, 0.095, 0.145, 0.135], [0.165, 0.65, -0.465, 0.065, 0.085, 0.078], [0.15, 0.48, -0.475, 0.043, 0.047, 0.046], [0.148, 0.42, -0.48, 0.048, 0.046, 0.05], [0.147, 0.3, -0.48, 0.032, 0.036, 0.034], [0.146, 0.16, -0.482, 0.036, 0.04, 0.037], [0.146, 0.1, -0.495, 0.035, 0.036, 0.037], [0.146, 0.07, -0.51, 0.046, 0.047, 0.044], [0.146, 0.01, -0.525, 0.054, 0.052, 0.062]], at: [[1.02, -0.56], [0.72, -0.44], [0.42, -0.478], [0, -0.515]] },
    hind: { rings: [[0.13, 1.06, 0.55, 0.09, 0.17, 0.16], [0.165, 0.88, 0.55, 0.095, 0.17, 0.155], [0.165, 0.72, 0.56, 0.07, 0.115, 0.1], [0.158, 0.58, 0.635, 0.045, 0.06, 0.058], [0.152, 0.5, 0.685, 0.041, 0.049, 0.053], [0.15, 0.4, 0.68, 0.034, 0.041, 0.038], [0.148, 0.28, 0.665, 0.032, 0.037, 0.035], [0.147, 0.15, 0.655, 0.037, 0.041, 0.038], [0.147, 0.1, 0.645, 0.036, 0.037, 0.038], [0.147, 0.07, 0.63, 0.046, 0.047, 0.044], [0.147, 0.01, 0.615, 0.054, 0.052, 0.062]], at: [[1.05, 0.6], [0.74, 0.47], [0.5, 0.69], [0, 0.63]] },
    hair: 0.03, skin, k: 0.09, hoof: 0.075, neckAt: [0.5, 0.64], pivots: { chest: [0, 1.1, 0.05], neck: [0, 1.15, -0.68], head: [0, 1.28, -0.93] },
    eye: { at: [0.117, 1.245, -1.125], r: 0.02, iris: 0x20130c }, nose: { at: [0, 1.035, -1.425], r: [0.07, 0.04, 0.02], color: 0x2a2220 },
    long: 2.35, high: 1.4,
    extra: (f, near) => {
      ear(f, [[0.1, 1.335, -0.99], [0.105, 1.255, -0.96]], [0.36, 1.215, -0.95], [0, -0.01, 0.06], skin, 0xb08d7c)
      f.both(() => f.limb([[0.07, 1.36, -0.98, 0.03, 0.03], [0.14, 1.4, -0.98, 0.027, 0.027], [0.195, 1.49, -1.0, 0.02, 0.02], [0.19, 1.59, -1.04, 0.004, 0.004]], { n: near ? 8 : 3, m: 8, bone: B.head, paint: horn, k: 0, side: [0, 0, 1] }), other)
      // Hump, dewlap and udder
      f.limb([[0, 1.24, -0.64, 0.06, 0.07, 0.08], [0, 1.29, -0.54, 0.09, 0.115, 0.12], [0, 1.29, -0.42, 0.088, 0.105, 0.12], [0, 1.2, -0.26, 0.07, 0.07, 0.08]], { n: 8, m: 12, bone: B.chest, paint: (d) => { d.cover = fur; d.size = 0.03; skin(d) }, k: 0.1 })
      f.sheet([0, 0.25, 0.5, 0.75, 1].map((t) => [0, 0.5, 1].map((s) => [Math.sin(t * 14 + s * 3) * 0.012 * s, 1.12 - t * 0.36 - s * (0.05 + 0.15 * Math.sin(t * 2.6 + 0.4)), -0.98 + t * 0.44 + s * 0.02] as V3)), (_x, _y, z) => [B.neck, B.chest, ease(-0.9, -0.65, z)], (d) => { d.cover = fur; d.size = 0.03; skin(d) })
      f.limb([[0, 0.69, 0.32, 0.05, 0.03, 0.03], [0, 0.66, 0.42, 0.09, 0.07, 0.07], [0, 0.68, 0.52, 0.07, 0.05, 0.05]], { n: 5, m: 10, bone: B.body, paint: (d) => { ink(d, 0xc7a08f); d.cover = bare; d.rough = 0.8; d.size = 0.02 }, k: 0.06 })
    },
  })
}

/** Goat: 0 brown, 1 white. */
export function goat(q: number, coat = 0): Made {
  const skin: Paint = (d) => { ink(d, coat ? 0xd6d0c3 : 0x644a36); if (!coat) { ink(d, 0x1f1815, Math.max(ease(0.62, 0.66, d.y) * ease(0.03, 0.01, Math.abs(d.x)), ease(0.3, 0.2, d.y) * 0.8)); ink(d, 0xd9d0bd, ease(-0.5, -0.9, d.ny) * 0.6) } ink(d, 0x6b5943, ease(0.2, 0.03, d.y) * 0.3) }
  return beast(q, {
    trunk: [[0, 0.53, -0.36, 0.05, 0.05, 0.08], [0, 0.535, -0.3, 0.09, 0.085, 0.13], [0, 0.53, -0.15, 0.115, 0.11, 0.155, 2.2], [0, 0.52, 0.05, 0.135, 0.11, 0.17, 2.3], [0, 0.535, 0.22, 0.115, 0.1, 0.13, 2.3], [0, 0.545, 0.33, 0.085, 0.085, 0.1], [0, 0.545, 0.39, 0.035, 0.04, 0.05]],
    head: [[0, 0.655, -0.71, 0.021, 0.017, 0.021], [0, 0.667, -0.685, 0.031, 0.026, 0.03], [0, 0.695, -0.63, 0.033, 0.03, 0.037], [0, 0.735, -0.56, 0.046, 0.039, 0.05], [0, 0.755, -0.5, 0.047, 0.041, 0.05], [0, 0.72, -0.44, 0.042, 0.047, 0.055], [0, 0.65, -0.37, 0.05, 0.06, 0.075], [0, 0.58, -0.27, 0.07, 0.075, 0.1]],
    tail: [[0, 0.605, 0.375, 0.02, 0.014], [0, 0.65, 0.41, 0.022, 0.012], [0, 0.69, 0.42, 0.018, 0.01], [0, 0.72, 0.415, 0.006, 0.006]],
    front: { rings: [[0.055, 0.53, -0.24, 0.04, 0.075, 0.07], [0.072, 0.42, -0.235, 0.036, 0.05, 0.05], [0.072, 0.33, -0.225, 0.024, 0.03, 0.029], [0.07, 0.22, -0.23, 0.019, 0.021, 0.021], [0.069, 0.2, -0.232, 0.021, 0.02, 0.022], [0.069, 0.13, -0.232, 0.0135, 0.0155, 0.0145], [0.069, 0.06, -0.236, 0.0165, 0.018, 0.017], [0.069, 0.035, -0.245, 0.018, 0.018, 0.018], [0.069, 0.004, -0.253, 0.021, 0.02, 0.025]], at: [[0.52, -0.27], [0.36, -0.215], [0.205, -0.232], [0, -0.248]] },
    hind: { rings: [[0.06, 0.55, 0.28, 0.042, 0.08, 0.075], [0.076, 0.45, 0.275, 0.043, 0.075, 0.068], [0.076, 0.37, 0.28, 0.031, 0.052, 0.045], [0.073, 0.3, 0.315, 0.021, 0.028, 0.026], [0.07, 0.255, 0.342, 0.0185, 0.022, 0.023], [0.069, 0.17, 0.336, 0.0145, 0.0175, 0.016], [0.069, 0.065, 0.326, 0.0165, 0.018, 0.017], [0.069, 0.035, 0.315, 0.018, 0.018, 0.018], [0.069, 0.004, 0.307, 0.021, 0.02, 0.025]], at: [[0.55, 0.3], [0.38, 0.232], [0.255, 0.344], [0, 0.312]] },
    hair: 0.022, skin, k: 0.045, hoof: 0.034, neckAt: [0.48, 0.62], pivots: { chest: [0, 0.57, 0.03], neck: [0, 0.6, -0.32], head: [0, 0.73, -0.48] },
    eye: { at: [0.0425, 0.738, -0.588], r: 0.0115, iris: 0xc08a34 }, nose: { at: [0, 0.657, -0.714], r: [0.016, 0.011, 0.007], color: 0x3a2b26 }, long: 1.1, high: 0.64,
    extra: (f, near) => {
      ear(f, [[0.038, 0.765, -0.515], [0.042, 0.735, -0.5]], [0.115, 0.675, -0.51], [0, -0.004, 0.02], skin, 0xb08d7c)
      f.both(() => f.limb([[0.022, 0.79, -0.52, 0.013, 0.016], [0.032, 0.85, -0.49, 0.0115, 0.014], [0.045, 0.89, -0.43, 0.008, 0.01], [0.055, 0.895, -0.37, 0.002, 0.002]], { n: near ? 8 : 3, m: 7, bone: B.head, paint: (d) => { ink(d, 0x4b4238); ink(d, 0x8d8270, Math.sin(d.u * 60) * 0.25); d.cover = bare; d.rough = 0.6 }, k: 0 }), other)
      f.limb([[0, 0.655, -0.655, 0.012, 0.012], [0, 0.622, -0.645, 0.009, 0.01], [0, 0.6, -0.64, 0.002, 0.002]], { n: 4, m: 6, bone: B.head, paint: (d) => { d.cover = fur; d.size = 0.02; skin(d) }, k: 0 })
    },
  })
}

/** Squirrel: 0 red (Europe), 1 grey (Britain and North America), 2 striped palm squirrel (India). */
export function squirrel(q: number, coat = 0): Made {
  const main = [0x80502f, 0x7a746a, 0x7b6a52][coat], pale = [0xeee6d6, 0xe6e2d9, 0xd9cfb9][coat], skin: Paint = (d) => {
    ink(d, main); ink(d, [0x6d3219, 0x8d7350, 0x5f5140][coat], ease(0.3, 0.9, d.ny) * 0.5); ink(d, pale, d.z < 0.09 ? ease(-0.35, -0.7, d.ny) : 0)
    if (coat === 2 && d.y > 0.05 && d.z > -0.07) ink(d, pale, ease(0.006, 0.0035, Math.min(Math.abs(d.x), Math.abs(Math.abs(d.x) - 0.014))) * 0.9)
    if (d.u > 0.05 && d.z > 0.1 && d.y > 0.04 && coat) ink(d, pale, Math.abs(d.v) > 0.35 && Math.abs(d.v) < 0.65 ? 0.5 : 0)
  }
  return beast(q, {
    trunk: [[0, 0.062, -0.075, 0.012, 0.012, 0.016], [0, 0.064, -0.06, 0.022, 0.022, 0.026], [0, 0.066, -0.02, 0.027, 0.028, 0.032], [0, 0.066, 0.03, 0.031, 0.034, 0.034], [0, 0.058, 0.07, 0.028, 0.03, 0.03], [0, 0.05, 0.095, 0.012, 0.014, 0.014]],
    head: [[0, 0.086, -0.142, 0.0045, 0.004, 0.0045], [0, 0.0885, -0.134, 0.0085, 0.0075, 0.008], [0, 0.0945, -0.12, 0.0145, 0.014, 0.0125], [0, 0.0975, -0.103, 0.0175, 0.0175, 0.015], [0, 0.09, -0.086, 0.0165, 0.0175, 0.0165], [0, 0.077, -0.065, 0.02, 0.02, 0.022], [0, 0.07, -0.04, 0.022, 0.022, 0.026]],
    tail: [[0, 0.055, 0.085, 0.012, 0.012], [0, 0.075, 0.122, 0.024, 0.026], [0, 0.125, 0.138, 0.036, 0.036], [0, 0.185, 0.132, 0.04, 0.038], [0, 0.232, 0.148, 0.034, 0.034], [0, 0.243, 0.19, 0.022, 0.022], [0, 0.225, 0.215, 0.005, 0.005]],
    front: { rings: [[0.014, 0.062, -0.052, 0.009, 0.014, 0.013], [0.018, 0.04, -0.05, 0.0065, 0.008, 0.008], [0.018, 0.02, -0.055, 0.0045, 0.005, 0.005], [0.018, 0.006, -0.06, 0.005, 0.0045, 0.0045], [0.018, 0.004, -0.074, 0.0035, 0.003, 0.003]], at: [[0.062, -0.055], [0.04, -0.047], [0.014, -0.057], [0, -0.066]] },
    hind: { rings: [[0.018, 0.058, 0.055, 0.015, 0.026, 0.024], [0.024, 0.038, 0.045, 0.012, 0.019, 0.018], [0.024, 0.02, 0.06, 0.0065, 0.009, 0.0085], [0.023, 0.009, 0.074, 0.005, 0.0055, 0.0055], [0.023, 0.005, 0.055, 0.0055, 0.0042, 0.0042], [0.023, 0.0035, 0.036, 0.0035, 0.0028, 0.0028]], at: [[0.055, 0.062], [0.032, 0.034], [0.014, 0.074], [0, 0.05]] },
    hair: 0.012, skin, k: 0.012, neckAt: [0.42, 0.56], pivots: { chest: [0, 0.066, 0.02], neck: [0, 0.075, -0.055], head: [0, 0.092, -0.09] },
    eye: { at: [0.0128, 0.0985, -0.1165], r: 0.0042, iris: 0x120c09 }, nose: { at: [0, 0.087, -0.1435], r: [0.0024, 0.002, 0.0015], color: 0x3a2622 }, long: 0.24, high: 0.1, n: [11, 13, 9],
    extra: (f) => ear(f, [[0.006, 0.111, -0.1], [0.0155, 0.106, -0.097]], [0.0145, coat ? 0.128 : 0.138, -0.096], [0, 0, 0.004], skin, 0xb58d78),
  })
}
