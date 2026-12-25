import { TAU, bone, brick, carve, column, egg, finial, halfDome, lobed, melt, move, ogee, onion, pointed, rect, rng, round, steps } from './build.mjs'
import { person } from './india.mjs'

/** Tiled roof of East Asia: w x d at the eaves, h high, its corners swept up. `gable` leaves that share of the ridge. */
export function sweptRoof(b, s, x, y, z, w, d, h, { ridge = 0.5, lift = 0.12, sag = 0.35, thick = 0.25, under = ['wood', 0x6b2a1c], ribs = 0, rib = s, line = s } = {}) {
  b.at(x, y, z, 0, () => {
    const L = w * ridge, up = Math.min(w, d) * lift
    const pt = (u, v, side) => { // u along the eave -1..1, v from eave 0 to ridge 1
      const e = side ? [d / 2, w / 2, 0] : [w / 2, d / 2, L / 2], half = e[0] + (e[2] - e[0]) * v, a = u * half, o = e[1] * (1 - v) + (side ? (L / 2) * v : 0), t = h * (v * (1 - sag) + v * v * sag) + up * Math.abs(u) ** 3 * (1 - v) ** 2
      return side ? [o, t, a] : [a, t, -o] }
    for (const f of [0, 180]) for (const side of [0, 1]) b.at(0, 0, 0, f, () => {
      b.skin(s, 16, 8, (i, j) => pt(1 - i * 2, j, side)); b.skin(under, 12, 1, (i, j) => { const p = pt((i * 2 - 1), j * 0.45, side); return [p[0], p[1] - thick - j * 0.2, p[2]] })
      b.skin(line, 16, 1, (i, j) => { const p = pt(1 - i * 2, 0, side); return [p[0] * 1.004, p[1] - thick * (1 - j), p[2] * 1.004] })
      for (let k = 0; k < ribs; k++) { const u = ((k + 0.5) / ribs) * 2 - 1, pts = []; for (let j = 0; j <= 5; j++) { const v = j / 5, lim = 1; const p = pt(u * lim, v, side); pts.push([p[0], p[1] + 0.05, p[2]]) } b.bar(rib, pts, thick * 0.32, 5) }
    })
    // hips and ridge
    for (const a of [-1, 1]) for (const c of [-1, 1]) { const pts = []; for (let j = 0; j <= 6; j++) { const p = pt(1, j / 6, 0); pts.push([a * p[0], p[1] + thick * 0.4, c * -p[2] * -1 * -1]) } b.bar(line, pts, thick * 0.6, 5) }
    if (L > 0.3) b.box(line, 0, h - thick * 0.2, 0, L + thick * 2, thick * 1.6, thick * 1.5)
  })
}
/** Tower of a Khmer temple: a lotus bud in steps */
function bud(b, s, c, y, r, h, n = 9) {
  const D = ['dark', 0x2b2720]
  b.box(c, 0, y, 0, r * 1.62, h * 0.24, r * 1.62); b.ring(4, () => { b.box(s, 0, y, -r * 0.92, r * 0.98, h * 0.21, r * 0.4); b.slab(s, move(pointed(r * 1.06, h * 0.13, 5, 0.7), 0, y + h * 0.2), r * 0.42, -r * 0.93); b.slab(D, rect(r * 0.42, h * 0.15).map(([p, q]) => [p, q + y]), 0.1, -r * 1.12); b.pair(r * 0.36, () => b.box(c, 0, y, -r * 1.14, r * 0.14, h * 0.17, r * 0.1)) })
  let Y = y + h * 0.24
  for (let i = 0; i < n; i++) { const t = i / n, R = r * (1.0 - 0.06 * Math.sin(t * 3) ) * Math.sqrt(1 - t ** 2.3) * 0.98, H = (h * 0.68) / n; b.turned(c, 0, Y, 0, [[R * 0.9, 0], [R * 0.93, H * 0.55], [R * 1.05, H * 0.72], [R * 1.05, H * 0.86], [R * 0.88, H]], 20, { flat: true }); if (i < n - 1) b.ring(12, (k) => b.at(0, Y + H * 0.8, -R * 0.98, 0, () => b.slab(s, pointed(R * 0.34, H * (k % 3 ? 0.75 : 1.05), 4, 0.8), R * 0.09))); Y += H }
  b.turned(s, 0, Y, 0, [[r * 0.24, 0], [r * 0.3, h * 0.012], [r * 0.16, h * 0.03], [r * 0.18, h * 0.045], [0, h * 0.08]], 12)
}

export default {
  'angkor-wat'(b) {
    const S = ['sandstone', 0x9c9080], C = ['carved', 0x958a78], B = ['blocks', 0x877d6d], D = ['dark', 0x2b2720]
    /** Gallery around a court: pillars outside, vaulted roof */
    const gallery = (w, d, y, h, t, half = true) => { for (const [f, l, o] of [[0, w, d / 2], [180, w, d / 2], [90, d, w / 2], [270, d, w / 2]]) b.at(0, y, 0, f, () => {
      b.box(C, 0, 0, -o + t * 0.6, l, h, 0.5); b.skin(B, 1, 7, (u, v) => { const a = v * Math.PI; return [(u - 0.5) * (l + t * 0.4), h + Math.sin(a) ** 0.8 * t * 0.62, -o + t * 0.55 - Math.cos(a) * t * 0.55] }, { both: false }); b.box(S, 0, h - 0.35, -o, l, 0.35, t * 0.3); b.box(S, 0, h + t * 0.6, -o + t * 0.55, l, 0.3, 0.3)
      const n = Math.round(l / 2.7); for (let i = 0; i <= n; i++) b.box(S, (i / n - 0.5) * l, 0, -o, 0.42, h, 0.42) }) }
    const base = (w, d, y, h, n = 4) => { for (let i = 0; i < n; i++) b.box(B, 0, y + (i * h) / n, 0, w - i * 0.8 + (i % 2 ? 0.5 : 0), h / n, d - i * 0.8 + (i % 2 ? 0.5 : 0)) }
    /** Gate house with porches */
    const gate = (z, y, w, h) => b.at(0, y, z, 0, () => { b.box(C, 0, 0, 0, w, h, 5); b.slab(S, move(pointed(w * 0.9, h * 0.5, 5, 0.6), 0, h), 5.4); b.box(C, 0, 0, -2.6, w * 0.55, h * 0.75, 3.4); b.slab(S, move(pointed(w * 0.6, h * 0.42, 5, 0.6), 0, h * 0.75), 3.6, -2.6); b.box(D, 0, 0.2, -4.35, w * 0.2, h * 0.55, 0.1); b.pair(w * 0.22, () => b.box(S, 0, 0, -4.5, 0.5, h * 0.75, 0.5)) })
    b.box(['blocks', 0x8f8878], 0, 0, -6, 240, 1.2, 250); b.box(['blocks', 0x9b9382], 0, 0, -190, 9.4, 1.5, 130); b.pair(5, () => { for (let i = 0; i < 26; i++) b.box(S, 0, 1.5, -130 - i * 4.8, 0.5, 0.6, 0.5); b.beam(S, [0, 2.3, -128], [0, 2.3, -254], 0.5) })
    base(200, 188, 1.2, 3.2); gallery(192, 180, 4.4, 4.6, 5.4); base(118, 104, 1.2, 9.4, 6); gallery(112, 98, 10.6, 4.2, 4.6); base(66, 66, 1.2, 22.5, 9); gallery(58, 58, 23.7, 4, 4)
    for (const f of [0, 180]) b.at(0, 0, 0, f, () => { gate(-90, 4.4, 13, 7.6); gate(-49, 10.6, 10, 7); gate(-29.5, 23.7, 8, 6); b.pair(34, () => gate(-90, 4.4, 7, 6)); steps(b, B, 0, 1.2, -101, 7, 12, 0.27, 0.55) })
    for (const f of [90, 270]) b.at(0, 0, 0, f, () => { gate(-96, 4.4, 11, 7); gate(-56, 10.6, 9, 6.6); gate(-29.5, 23.7, 8, 6) })
    // the very steep stairs of the innermost terrace
    b.ring(4, () => { for (const x of [-21, 0, 21]) steps(b, S, x, 10.6, -39.6, 4.2, 22, 0.6, 0.3) })
    // cross of roofs to the middle tower
    b.ring(4, () => { b.box(C, 0, 23.7, -15, 5, 6, 26); b.skin(B, 1, 7, (u, v) => { const a = v * Math.PI; return [Math.cos(a) * 3.1, 29.7 + Math.sin(a) ** 0.8 * 3, -28 + u * 26] }, { both: true }) })
    bud(b, S, C, 23.7, 8.2, 41.5, 10); b.corners(27, 27, () => bud(b, S, C, 23.7, 5.6, 26, 9)); b.corners(54, 47, () => bud(b, S, C, 10.6, 4.6, 15, 6))
    b.blocks([0, 0, 200, 188])
  },

  borobudur(b) {
    const S = ['sandstone', 0x8b8880], B = ['blocks', 0x7d7a72], C = ['carved', 0x85827a], D = ['dark', 0x2c2a27]
    /** Square with corners that step in, twice */
    const plan = (h) => { const a = h * 0.86, c = h * 0.72, e = h * 0.93, q = [[-c, -h], [c, -h], [c, -e], [a, -e], [a, -a], [e, -a], [e, -c], [h, -c]]; const out = []; for (let k = 0; k < 4; k++) for (const [x, z] of q) out.push(k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]); return out.filter((p, i) => i % 8 || true).reverse() }
    const bell = (y, r, h, holes = 0) => { b.turned(S, 0, y, 0, [[r * 1.12, 0], [r * 1.12, h * 0.05], [r * 0.98, h * 0.08], [r * 1.08, h * 0.13], [r * 0.97, h * 0.16]], 20); b.turned(S, 0, y + h * 0.16, 0, [[r * 0.95, 0], [r * 0.97, h * 0.12], [r * 0.9, h * 0.28], [r * 0.72, h * 0.41], [r * 0.4, h * 0.48], [r * 0.32, h * 0.49]], 24); b.box(S, 0, y + h * 0.64, 0, r * 0.6, h * 0.08, r * 0.6); b.post(S, 0, y + h * 0.72, 0, r * 0.18, r * 0.1, h * 0.28, 8)
      if (holes) for (const [k, t, w] of [[0, 0.22, 1], [1, 0.34, 0.99], [0, 0.46, 0.9]]) b.ring(12, () => b.at(0, y + h * t, -r * w * 0.965, 0, () => b.slab(D, [[0, -r * 0.13], [r * 0.13, 0], [0, r * 0.13], [-r * 0.13, 0]].map(([p, q]) => [p, q + r * 0.13]), 0.06)), k * 15) }
    b.floor(B, plan(61.5), 0, 2.4); b.floor(B, plan(58), 2.4, 1.8); let y = 4.2
    for (const [h, t] of [[52, 5.6], [46, 4.2], [40.2, 3.9], [34.6, 3.7], [29, 3.3]]) {
      b.floor(C, plan(h), y, t); b.floor(S, plan(h + 0.7), y + t - 0.5, 0.5); b.floor(S, plan(h + 0.6), y, 0.6)
      // balustrade with niches and small bells on it
      b.ring(4, () => { const n = Math.round(h / 3.4), a = h * 0.72; for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * 2 * a; if (Math.abs(x) < 2.6) continue; b.at(x, y + t, -h + 0.5, 0, () => { b.box(S, 0, 0, 0, 1.9, 1.7, 0.9); b.slab(D, round(0.7, 1.2, 5), 0.06, -0.46); b.ball(S, 0, 0.45, -0.42, 0.26, 7); b.turned(S, 0, 1.7, 0, [[0.62, 0], [0.55, 0.5], [0.2, 0.75], [0.1, 1.3]], 8) }) } b.pair(a / 2 + 1.3, () => b.box(S, 0, y + t, -h + 0.5, a - 2.6, 1.05, 0.55))
        steps(b, B, 0, y - 0.05, -h - t * 0.62, 2.6, Math.round(t / 0.33), 0.33, 0.2); b.slab(S, move(round(3.4, 4.4, 8), 0, y + t), 1.3, -h + 0.4, [move(round(1.6, 3, 6), 0, y + t + 0.01)]); b.ball(S, 0, y + t + 4.4, -h + 0.2, 0.7, 8) }); y += t
    }
    for (const [R, n, r] of [[26, 32, 1.75], [19.4, 24, 1.75], [13, 16, 1.75]]) { b.turned(B, 0, y, 0, [[R + 2.4, 0], [R + 2.4, 0.9], [R + 2, 1.4], [0, 1.4]], 48); y += 1.4; b.ring(n, () => b.at(0, 0, -R, 0, () => bell(y, r, 3.7, 1)), 360 / n / 2) }
    b.turned(B, 0, y, 0, [[8.6, 0], [8.6, 0.8], [7.8, 1.3], [7.8, 1.6]], 40); bell(y + 1.4, 6.4, 12.2)
    b.blocks([0, 0, 123, 123])
  },

  'temple-of-heaven'(b) {
    const M = ['marble', 0xefeae0], R = ['plain', 0x9c2a1f], G = ['gold', 0xe0a93a], BL = ['tiles', 0x2f5f9e], P1 = ['plain', 0x1f6f78], P2 = ['plain', 0x2b4f9a], P3 = ['plain', 0x3b8f5c]
    ;[[45.4, 0], [39.6, 2], [33.8, 4]].forEach(([r, y]) => { b.turned(M, 0, y, 0, [[r, 0], [r - 0.5, 0.35], [r - 0.7, 1.5], [r - 0.1, 1.7], [r - 0.1, 2], [0, 2]], 72); const n = Math.round(r * 1.55); b.ring(n, (k) => { if (k % (n / 4) < 1.6 || k % (n / 4) > n / 4 - 1.6) return; b.post(M, 0, y + 2, -r + 0.5, 0.16, 0.16, 1.25, 8); b.ball(M, 0, y + 3.35, -r + 0.5, 0.2, 7); b.box(M, 0, y + 2, -r + 0.5, 3.6, 0.8, 0.12) }) })
    b.ring(4, () => { for (const [z, y] of [[-48.8, 0], [-43, 2], [-37.2, 4]]) { for (const x of [-5.2, 0, 5.2]) steps(b, M, x, y, z, 4, 10, 0.2, 0.36); for (const x of [-7.6, -2.6, 2.6, 7.6]) b.tilt(x, y, z, [-29, 0, 0], () => b.box(M, 0, 0, 2.1, 0.35, 0.9, 4.2)) } })
    b.at(0, 6, 0, 0, () => {
      b.turned(M, 0, 0, 0, [[15.6, 0], [15.6, 0.5], [0, 0.5]], 60); b.turned(R, 0, 0.5, 0, [[12, 0], [12, 7.8]], 36, { flat: true })
      b.ring(12, () => { b.post(R, 0, 0.5, -12.4, 0.55, 0.52, 8, 16) }, 15); b.ring(12, () => { b.pair(1.45, () => { b.box(['plain', 0x7d1f17], 0, 0.6, -12.15, 2.6, 6.4, 0.2); for (let i = -4; i <= 4; i++) b.box(['gold', 0xc8913a], i * 0.28, 2.6, -12.3, 0.05, 4.1, 0.06); for (let i = 0; i < 9; i++) b.box(['gold', 0xc8913a], 0, 2.7 + i * 0.48, -12.3, 2.4, 0.05, 0.06); b.box(['gold', 0xc8913a], 0, 1.1, -12.3, 2, 1.1, 0.05) }) })
      /** Ring of painted beams and brackets, then a round roof */
      const crown = (y, r, eave, h, top) => { b.turned(P1, 0, y, 0, [[r, 0], [r + 0.25, 0.05], [r + 0.25, 0.75], [r, 0.8]], 48); b.turned(P2, 0, y + 0.8, 0, [[r + 0.05, 0], [r + 0.3, 0.05], [r + 0.3, 0.65], [r, 0.7]], 48); b.ring(48, (k) => { b.box(k % 2 ? P3 : P2, 0, y + 1.5, -r - 0.35, 0.72, 0.38, 0.8); b.box(k % 2 ? P2 : P3, 0, y + 1.88, -r - 0.75, 0.9, 0.36, 1.5); b.box(G, 0, y + 0.25, -r - 0.27, 0.9, 0.25, 0.05) })
        const line = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [eave + (top - eave) * t, h * (t * 0.62 + 0.38 * t ** 2.4)] }); b.turned(BL, 0, y + 2.25, 0, line, 96); b.turned(G, 0, y + 2.05, 0, [[r, 0.1], [eave - 0.1, 0], [eave + 0.08, 0.1], [eave + 0.06, 0.3]], 96); b.ring(96, () => { const p = line.map(([a, c]) => [0, y + 2.33 + c, -a]); b.bar(['plain', 0x24508c], p.filter((_, i) => i % 3 === 0), 0.11, 5) }) }
      crown(8.2, 12, 16.4, 5.2, 9.6); b.turned(R, 0, 14.6, 0, [[9.8, 0], [9.8, 3]], 48); crown(16.6, 9.8, 13.6, 4.6, 7.2); b.turned(R, 0, 22.4, 0, [[7.4, 0], [7.4, 2.6]], 48); crown(24, 7.4, 11, 6.6, 0.9)
      b.turned(G, 0, 32.6, 0, [[1.3, 0], [1, 0.4], [0.75, 0.8], [1.25, 1.5], [1.35, 2.1], [0.9, 2.8], [0.4, 3.1], [0.3, 3.3], [0, 3.5]], 24)
      b.at(0, 17, -13.2, 0, () => b.tilt(0, 0, 0, [12, 0, 0], () => { b.box(['plain', 0x1f3f8a], 0, -0.6, 0, 2.1, 3, 0.16); b.box(G, 0, -0.75, 0.05, 2.5, 3.3, 0.12); for (let i = 0; i < 3; i++) b.box(G, 0, 0 + i * 0.8, -0.1, 0.55, 0.5, 0.05) }))
    })
    b.blocks([0, 0, 46])
  },

  'golden-pavilion'(b) {
    const W = ['wood', 0x5a3f2a], G = ['gold', 0xe2a62e], P = ['plain', 0xeee7d8], T = ['wood', 0x6b5340], D = ['dark', 0x241a12]
    b.box(['rock', 0x8b877c], 0, 0, 0, 14.6, 0.7, 12.6)
    const floor = (y, w, d, h, s, wall, n, m) => { b.box(wall, 0, y + 0.3, 0.6, w - 2.6, h - 0.3, d - 2.8); b.box(s, 0, y, 0, w, 0.22, d); for (const [f, l, o, q] of [[0, w, d / 2, n], [180, w, d / 2, n], [90, d, w / 2, m], [270, d, w / 2, m]]) b.at(0, y, 0, f, () => { for (let i = 0; i <= q; i++) b.box(s, (i / q - 0.5) * (l - 0.9), 0.2, -o + 0.45, 0.2, h, 0.2); b.box(s, 0, h - 0.25, -o + 0.45, l - 0.7, 0.25, 0.22); b.box(s, 0, h - 0.85, -o + 0.45, l - 0.7, 0.12, 0.16)
      b.box(s, 0, 0.85, -o + 0.08, l, 0.08, 0.08); b.box(s, 0, 0.5, -o + 0.08, l, 0.06, 0.06); for (let i = 0; i <= q * 2; i++) b.box(s, (i / (q * 2) - 0.5) * (l - 0.1), 0.2, -o + 0.08, 0.08, 0.75, 0.08) }) }
    floor(0.7, 13.4, 11.2, 3.5, W, P, 5, 4); floor(4.2, 13.4, 11.2, 3.1, G, G, 5, 4)
    sweptRoof(b, T, 0, 7.3, 0, 17, 14.8, 2.2, { ridge: 0.35, lift: 0.05, thick: 0.26, under: G, line: ['wood', 0x7a614b] })
    floor(8.6, 7.6, 7.6, 2.9, G, G, 3, 3); b.ring(4, () => { b.pair(1.9, () => b.slab(D, move(ogee(1, 1.5, 6), 0, 9.5), 0.06, -2.42)); b.pair(0.42, () => b.box(['gold', 0xb9831f], 0, 9, -2.42, 0.78, 2, 0.08)) })
    sweptRoof(b, T, 0, 11.4, 0, 10.8, 10.8, 2.6, { ridge: 0, lift: 0.07, thick: 0.24, under: G, line: ['wood', 0x7a614b] })
    b.box(G, 0, 13.8, 0, 0.8, 0.35, 0.8)
    // the phoenix
    b.at(0, 14.1, 0, 0, () => { b.pair(0.07, () => b.bar(G, [[0, 0, 0], [0, 0.35, 0]], 0.025, 5)); b.clay(G, (x, y, z) => { let d = egg(x, y, z, [0, 0.5, 0], [0.13, 0.15, 0.26]); d = melt(d, bone(x, y, z, [0, 0.55, -0.2], [0, 0.88, -0.3], 0.07, 0.045), 0.08); d = melt(d, egg(x, y, z, [0, 0.92, -0.33], [0.05, 0.06, 0.09]), 0.03); const ax = Math.abs(x); d = melt(d, brick(ax, y, z, [0.3, 0.68 + ax * 0.5 - 0.15, 0.02], [0.26, 0.03, 0.13], 0.02), 0.06); return melt(d, brick(x, y, z, [0, 0.75 + (z - 0.4) * 0.9, 0.42], [0.1, 0.03, 0.28], 0.02), 0.08) }, [-0.65, 0.25, -0.5], [0.65, 1.35, 0.8], 0.035) })
    // fishing deck on the pond side
    b.at(-8.6, 0, 1.5, 0, () => { b.box(W, 0, 0.7, 0, 4, 0.18, 3.4); b.corners(1.7, 1.4, () => b.box(W, 0, 0, 0, 0.18, 3.4, 0.18)); sweptRoof(b, T, 0, 3.3, 0, 5.2, 4.6, 1.2, { ridge: 0.4, lift: 0.04, thick: 0.15, under: W }) })
    b.blocks([0, 0, 14.6, 12.6])
  },

  'itsukushima-gate'(b) {
    const V = ['wood', 0xd2492a], K = ['plain', 0x2b2320], T = ['wood', 0x6b5a48]
    b.pair(5.45, (s) => { b.skin(V, 24, 8, (u, v) => { const a = u * TAU, r = 1.05 - 0.28 * v + 0.12 * (1 - v) ** 6 + 0.035 * Math.sin(a * 3 + v * 4); return [Math.cos(a) * r - s * v * 0.35, v * 13.4, -Math.sin(a) * r * -1] }, { both: true }); for (const z of [-1, 1]) { b.bar(V, [[0, 0, z * 4], [0, 8.6, z * 3.7]], 0.42, 14); b.post(K, 0, 8.6, z * 3.7, 0.5, 0.5, 0.3, 14); b.taper(T, 0, 8.9, z * 3.7, 1.5, 1.5, 0.3, 0.3, 0.7); b.post(K, 0, 0, z * 4, 0.47, 0.47, 0.9, 14) } b.box(V, 0, 2.6, 0, 0.42, 0.75, 9.2); b.box(V, 0, 7, 0, 0.42, 0.75, 8.8); b.post(K, 0, 0, 0, 1.24, 1.2, 0.8, 24) })
    b.box(V, 0, 9.9, 0, 17.6, 1.05, 0.62); b.box(V, 0, 10.95, 0, 1.1, 2.6, 0.5)
    b.at(0, 11.05, -0.55, 0, () => { b.box(['wood', 0x3b2a1e], 0, 0, 0, 1.7, 2.3, 0.14); b.box(['gold', 0xd9a440], 0, 0.1, -0.03, 1.4, 2.1, 0.12); b.box(['plain', 0x20443a], 0, 0.22, -0.06, 1.16, 1.86, 0.1) })
    /** Beams that rise towards their ends */
    const lift = (x) => 0.0065 * x * x, beam = (s, y, h, d, l) => b.skin(s, 28, 4, (u, v) => { const x = (u - 0.5) * l, [q, p] = [[0, -d / 2], [h, -d / 2], [h, d / 2], [0, d / 2], [0, -d / 2]][Math.round(v * 4)]; return [-x, y + q + lift(x), p] }, { flat: true, both: true })
    beam(V, 13.2, 0.95, 1, 22.4); beam(V, 14.15, 0.85, 1.25, 23.6)
    for (const s of [-1, 1]) b.skin(T, 28, 4, (u, v) => { const x = (u - 0.5) * 24.4; return [-s * x, 15.65 + lift(x) - v * 0.75 - v * v * 0.1, s * v * -1.75] }, { both: true })
    beam(T, 15.55, 0.4, 0.45, 24.2); b.pair(12, () => {})
    b.blocks([-5.45, 0, 2.4, 9], [5.45, 0, 2.4, 9])
  },

  'wat-arun'(b) {
    const r = rng(5), S = ['plaster', 0xe4ddcf], tint = [0xd8cdb8, 0xc9b99a, 0x8fae9b, 0xd9a78c, 0x7f97ad, 0xe8e0cf], any = () => ['plain', tint[Math.floor(r() * tint.length)]]
    /** Stepped square with notched corners, as Thai spires have it */
    const plan = (h) => { const a = h * 0.62, c = h * 0.8, q = [[-a, -h], [a, -h], [a, -c], [c, -c], [c, -a], [h, -a]], out = []; for (let k = 0; k < 4; k++) for (const [x, z] of q) out.push(k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]); return out.reverse() }
    const prang = (s, n, stairs) => {
      // three terraces on rows of little carriers
      let y = 0, h = 17 * s
      for (let t = 0; t < 3; t++) { const H = [7, 6.4, 5.4][t] * s; for (let i = 0; i < n; i++) { const o = h - (i * h * 0.17) / n * (i % 2 ? 1.5 : 1); b.floor(i % 3 === 1 ? any() : S, plan(o), y + (i * H) / n, H / n) }
        b.ring(4, () => { const m = 7; for (let i = 0; i < m; i++) { const x = (i / (m - 1) - 0.5) * h * 1.1; if (stairs && Math.abs(x) < h * 0.1) continue; person(b, any(), x, y + H * 0.42, -h * 0.93, H * 0.3, any(), true) } b.pair(h * 0.32, () => b.box(S, 0, y + H, -h * 0.84, h * 0.5, 0.8 * s, 0.3 * s)) })
        if (stairs) b.ring(4, () => steps(b, S, 0, y, -h - H * 0.42, 2.6 * s, Math.round(H / 0.42), 0.42, 0.21)); y += H; h *= 0.76 }
      // body with four niches, then the corn-cob spire
      b.floor(S, plan(h * 0.72), y, 7.5 * s); b.ring(4, () => { b.slab(S, move(pointed(h * 0.62, 9 * s, 6, 0.9), 0, y), 1.4 * s, -h * 0.76, [move(pointed(h * 0.34, 5.6 * s, 6, 0.9), 0, y + 0.4 * s)]); b.slab(['plain', 0x35635a], move(pointed(h * 0.34, 5.6 * s, 6, 0.9), 0, y + 0.4 * s), 0.2, -h * 0.73); person(b, ['gold', 0xd6a64a], 0, y + 0.6 * s, -h * 0.79, 3.6 * s) }); y += 7.5 * s
      const T = 30 * s, k = 15; for (let i = 0; i < k; i++) { const t = i / k, o = h * 0.72 * (1 - t * 0.12) * Math.sqrt(1 - t ** 3.2); b.floor(S, plan(o), y, (T / k) * 0.62); b.floor(any(), plan(o * 0.92), y + (T / k) * 0.62, (T / k) * 0.38); b.ring(4, () => { for (const x of [-0.4, 0, 0.4]) b.slab(any(), move(pointed(o * 0.3, (T / k) * 0.8, 3), x * o, y + 0.05), 0.2 * s, -o * 1.01) }); y += T / k }
      b.turned(S, 0, y, 0, [[h * 0.3, 0], [h * 0.2, 1 * s], [h * 0.05, 1.8 * s]], 12); b.turned(['gold', 0xdfae4c], 0, y + 1.6 * s, 0, [[0.5 * s, 0], [0.18 * s, 1 * s], [0.12 * s, 5.4 * s], [0, 6 * s]], 8); b.ring(6, () => b.bar(['gold', 0xdfae4c], [[0, y + 2.4 * s, 0], [0, y + 3 * s, -0.9 * s], [0, y + 4.4 * s, -0.8 * s]], 0.09 * s, 5))
    }
    b.box(['blocks', 0xcfc6b6], 0, 0, 0, 58, 0.8, 58); b.at(0, 0.8, 0, 0, () => { prang(1.06, 9, true); b.corners(23.5, 23.5, () => b.at(0, 0, 0, 0, () => prang(0.36, 6, false))); b.ring(4, () => b.at(0, 0, -24, 0, () => { b.box(S, 0, 0, 0, 5.4, 2.4, 5.4); b.box(['plain', 0xdfe4dd], 0, 2.4, 0, 3.4, 4.2, 3.4); sweptRoof(b, ['tiles', 0xc7663a], 0, 6.6, 0, 5.4, 5.4, 2, { ridge: 0.2, under: S, thick: 0.15 }); b.turned(S, 0, 8.4, 0, [[1, 0], [0.8, 2], [0.2, 4.4], [0, 6]], 10) })) })
    b.blocks([0, 0, 38, 38])
  },

  'shwedagon-pagoda'(b) {
    const G = ['gold', 0xe5ab37], g = ['gold', 0xd79b2a], R = ['plain', 0x9b3a26]
    b.box(['marble', 0xe5ded0], 0, 0, 0, 132, 0.6, 132)
    const oct = (r) => { const o = []; for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + TAU / 16, a2 = a + TAU / 16; o.push([Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a2) * r * 0.955, Math.sin(a2) * r * 0.955]) } return o.reverse() }
    let y = 0.6; for (let i = 0; i < 4; i++) { const w = 52 - i * 3.4; b.floor(G, [[-w, -w * 0.8], [-w * 0.8, -w], [w * 0.8, -w], [w, -w * 0.8], [w, w * 0.8], [w * 0.8, w], [-w * 0.8, w], [-w, w * 0.8]].map(([x, z]) => [x * 0.98, z * 0.98]).reverse(), y, 1.6); y += 1.6 }
    for (let i = 0; i < 9; i++) { const r = 42 - i * 2.35; b.floor(i % 2 ? g : G, oct(r), y, 1.45 + i * 0.06); y += 1.45 + i * 0.06 }
    for (let i = 0; i < 7; i++) { const r = 22.4 - i * 0.62; b.turned(i % 2 ? g : G, 0, y, 0, [[r, 0], [r + 0.3, 0.4], [r, 0.9]], 64); y += 0.9 }
    b.turned(G, 0, y, 0, [[18.2, 0], [17.7, 1.6], [15.9, 6], [13.4, 10.5], [11.2, 14.4], [9.9, 17.4], [9.4, 19]], 72); b.turned(g, 0, y + 9, 0, [[14.4, 0], [14.6, 0.5], [14, 1]], 72); y += 19
    for (let i = 0; i < 7; i++) { const r = 9.1 - i * 0.72; b.turned(i % 2 ? g : G, 0, y, 0, [[r, 0], [r + 0.35, 0.6], [r - 0.3, 1.25]], 48); y += 1.25 }
    b.turned(G, 0, y, 0, [[4.4, 0], [5.4, 1], [4.6, 1.9], [3.4, 2.3], [4.4, 3.2], [3.6, 4.2]], 40, { lobes: 20, depth: 0.1 }); y += 4.2; b.turned(G, 0, y, 0, [[3, 0], [3.2, 2.6], [2.6, 6], [1.6, 9.6], [0.8, 12.4]], 32); y += 12.2
    for (let i = 0; i < 6; i++) { b.turned(g, 0, y, 0, [[2.3 - i * 0.3, 0], [2.4 - i * 0.3, 0.2], [1.5 - i * 0.2, 1]], 20); y += 1 } b.turned(G, 0, y, 0, [[0.5, 0], [0.16, 1.4], [0.14, 5.4], [0.5, 5.8], [0, 6.6]], 10); b.box(G, 0.7, y + 2.6, 0, 1.4, 0.9, 0.08)
    // the small ones around it, and the four halls of prayer
    b.ring(64, (k) => { if (k % 16) b.at(0, 0.6, -55.5, 0, () => { const s = k % 8 ? 1 : 1.7; b.box(G, 0, 0, 0, 3 * s, 1, 3 * s); b.turned(G, 0, 1, 0, [[1.5 * s, 0], [1.4 * s, 0.6 * s], [1.15 * s, 0.8 * s], [1.05 * s, 1.8 * s], [0.6 * s, 2.7 * s], [0.4 * s, 3.4 * s], [0.45 * s, 3.6 * s], [0.14 * s, 5 * s], [0, 6.2 * s]], 14) }) })
    b.ring(4, () => b.at(0, 0.6, -60, 0, () => { b.corners(5, 3.6, () => b.post(R, 0, 0, 0, 0.35, 0.35, 5.4, 10)); b.box(['plain', 0xd9c9a4], 0, 0, 2.6, 9, 5.2, 1); for (let i = 0; i < 5; i++) { const w = 13 - i * 2.3, d = 10 - i * 1.7; sweptRoof(b, i % 2 ? ['plain', 0x2f6b4f] : R, 0, 5.4 + i * 1.7, 0, w, d, 1.3, { ridge: 0.6, lift: 0.1, thick: 0.18, under: g, line: G }); if (i < 4) b.box(g, 0, 6.3 + i * 1.7, 0, w * 0.6, 1.1, d * 0.6) } b.turned(G, 0, 13, 0, [[0.9, 0], [0.5, 1], [0.15, 2.6], [0, 4]], 10) }))
    b.blocks([0, 0, 104, 104])
  },

  'great-wall'(b) {
    const S = ['sandstone', 0xa39a88], K = ['brick', 0x9a9488], r = rng(3)
    /** The hill it runs over, and the height of the walkway along the line */
    const h = (x) => 5 + 7 * Math.sin(x * 0.034 + 0.6) + 3.2 * Math.sin(x * 0.081), z = (x) => 9 * Math.sin(x * 0.026) + 3 * Math.sin(x * 0.07 + 1), L = 72
    b.skin(['rock', 0x6d7350], 60, 24, (u, v) => { const x = (u - 0.5) * 2 * (L + 6), t = (v - 0.5) * 2, d = t * 34, edge = 1 - Math.max(0, Math.abs(u - 0.5) * 2 - 0.9) * 2; const fall = Math.exp(-(((d) / 17) ** 2)); return [x, Math.max(0, (h(x) + 6.5) * fall * edge + Math.sin(x * 0.3 + d * 0.2) * 0.5 * fall - 1), -(z(x) + d) * -1] }, { both: true })
    const N = 72, at = (i) => { const x = -L + (i * 2 * L) / N; return [x, h(x) + 5.2, z(x)] }
    for (let i = 0; i < N; i++) {
      const [x0, y0, z0] = at(i), [x1, y1, z1] = at(i + 1), dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), a = (Math.atan2(dz, dx) * 180) / Math.PI
      b.at((x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, a, () => {
        b.taper(S, 0, -7, 0, l + 0.35, 7, l + 0.35, 5.8, 7 + 1.4); b.box(['blocks', 0xb0a692], 0, 1.4, 0, l + 0.3, 0.12, 4.9)
        if (Math.abs(y1 - y0) > 0.5) for (let k = 0; k < 4; k++) b.box(['blocks', 0xb0a692], ((k + 0.5) / 4 - 0.5) * l * (y1 > y0 ? 1 : -1), 1.4, 0, l / 4, (Math.abs(y1 - y0) * (k + 1)) / 4, 4.8)
        b.box(K, 0, 1.4, 2.7, l + 0.3, 1 + Math.abs(y1 - y0), 0.42); b.box(K, 0, 1.4, -2.7, l + 0.3, 0.95 + Math.abs(y1 - y0), 0.45); for (const q of [-0.25, 0.25]) b.box(K, q * l, 2.3 + Math.abs(y1 - y0), -2.7, l * 0.31, 0.95, 0.45)
      })
    }
    for (const i of [10, 37, 63]) { const [x, y, zz] = at(i), [x1, , z1] = at(i + 1), a = (Math.atan2(z1 - zz, x1 - x) * 180) / Math.PI; b.at(x, y - 1, zz, a, () => {
      b.taper(S, 0, -7, 0, 11.6, 11.6, 10.6, 10.6, 8.6); b.box(K, 0, 1.6, 0, 10.4, 5.4, 10.4); b.box(K, 0, 7, 0, 10.9, 0.35, 10.9); b.ring(4, (k) => { for (const q of [-3, 0, 3]) { b.slab(['dark', 0x2a2620], move(round(1.1, 1.9, 6), q, k % 2 && q === 0 ? 1.7 : 3.6), 0.08, -5.22); b.slab(K, move(round(1.6, 2.4, 6), q, k % 2 && q === 0 ? 1.7 : 3.4), 0.12, -5.2, [move(round(1.1, 1.9, 6), q, k % 2 && q === 0 ? 1.75 : 3.6)]) } b.box(K, 0, 7.3, -5.1, 10.6, 0.7, 0.45); for (let q = -4; q <= 4; q++) if (q % 2 === 0) b.box(K, q * 1.18, 8, -5.1, 1.4, 0.9, 0.45) })
      if (i === 37) { b.box(['plaster', 0x9a8f7c], 0, 7.3, 0, 6, 2.5, 4.4); sweptRoof(b, ['tiles', 0x77746c], 0, 9.8, 0, 7.6, 6, 1.9, { ridge: 0.65, lift: 0.05, thick: 0.18 }) } }) }
    b.blocks([0, 0, 144, 7])
  },

  'hagia-sophia'(b) {
    const S = ['plaster', 0xc98f74], L = ['slate', 0x9aa3a6], T = ['plaster', 0xdcc9ae], D = ['dark', 0x34302e], G = ['gold', 0xd6a43c]
    const win = (x, y, w, h, z) => { b.slab(D, move(round(w, h, 6), x, y), 0.08, z); b.slab(T, move(round(w * 1.35, h * 1.14, 6), x, y - h * 0.04), 0.1, z + 0.03, [move(round(w, h, 6), x, y)]) }
    b.box(S, 0, 0, 0, 72, 14, 74); b.box(L, 0, 14, 0, 73, 0.6, 75); b.box(S, 0, 14.6, 0, 60, 7, 64); b.box(L, 0, 21.6, 0, 61, 0.5, 65)
    b.ring(4, (k) => { const o = k % 2 ? 36 : 37; for (let i = -5; i <= 5; i++) { win(i * 6, 7.4, 2, 3.6, -o - 0.04); if (i % 2) win(i * 6, 2, 1.7, 2.8, -o - 0.04) } for (let i = -4; i <= 4; i++) win(i * 6, 16, 2, 3.8, -(k % 2 ? 30 : 32) - 0.04) })
    // the block under the dome with its great arches, and the four heavy buttresses
    b.box(S, 0, 21, 0, 37, 20, 37); for (const f of [90, 270]) b.at(0, 0, 0, f, () => { b.slab(T, move(round(33, 21, 20), 0, 20.6), 0.6, -18.7, [move(round(30, 19.2, 20), 0, 20.6)]); for (let i = -3; i <= 3; i++) win(i * 3.7, 23.6, 2, 4.4, -18.58); for (let i = -2; i <= 2; i++) win(i * 3.7, 30.4, 2, 4.2, -18.58); b.pair(15.6, () => { b.box(S, 0, 14, -25, 7.6, 24, 14); b.box(L, 0, 38, -25, 8.2, 0.7, 14.6); b.slab(L, move([[-4.1, 0], [4.1, 0], [0, 2.6]], 0, 38.6), 14.6, -25) }) })
    b.box(L, 0, 41, 0, 38, 0.7, 38)
    // half domes to the front and the back, with their own little ones
    for (const f of [0, 180]) b.at(0, 0, 0, f, () => { b.at(0, 0, -17, 0, () => { b.turned(S, 0, 21, 0, [[17.4, 0], [17.4, 6.4]], 40); b.turned(L, 0, 27.4, 0, [[18, 0], ...halfDome(17.4, 13)], 40); b.ring(9, (k) => win(0, 23, 1.8, 3.2, -17.48), -80); }); b.pair(14, (s) => b.at(0, 0, -26, 0, () => { b.turned(S, 0, 14, 0, [[8.4, 0], [8.4, 8]], 28); b.turned(L, 0, 22, 0, [[8.8, 0], ...halfDome(8.4, 6.4)], 28) })) })
    b.turned(S, 0, 41.4, 0, [[17.6, 0], [17.6, 4.6]], 40); b.ring(40, () => { b.box(S, 0, 41.6, -17.9, 1.1, 4.8, 2.2); b.box(L, 0, 46.3, -17.9, 1.3, 0.3, 2.5) }); b.ring(40, () => win(0, 42.2, 1.5, 3.4, -17.66), 4.5)
    b.turned(L, 0, 46, 0, [[17.9, 0], [17.6, 0.4], ...halfDome(16.8, 9.8, 18).map(([r, h]) => [r, h + 0.4])], 80, { lobes: 40, depth: 0.012 }); finial(b, G, 0, 56, 0, 4.6)
    // forecourt porch, annexes
    b.box(S, 0, 0, -41, 60, 10, 9); b.box(L, 0, 10, -41, 61, 0.5, 9.8); for (let i = -4; i <= 4; i++) win(i * 6.4, 1, 3, 6, -45.55); b.box(S, 0, 0, 40, 18, 16, 8); b.turned(L, 0, 16, 40, halfDome(8, 5), 20)
    // minarets: one of brick, three of stone
    for (const [x, z, s, r] of [[-36, 42, ['brick', 0xb0705a], 2.9], [36, 42, T, 2.6], [-36, -42, T, 3.4], [36, -42, T, 3.4]]) b.at(x, 0, z, 0, () => { b.box(s, 0, 0, 0, r * 2.5, 17, r * 2.5); b.turned(s, 0, 17, 0, [[r * 1.4, 0], [r, 4]], 8, { flat: true, turn: TAU / 16 }); b.turned(s, 0, 21, 0, [[r, 0], [r * 0.92, 22]], 32, { lobes: 16, depth: 0.05 }); b.turned(T, 0, 41.4, 0, [[r, 0], [r * 1.35, 0.9], [r * 1.65, 1.8], [r * 1.65, 3], [r * 1.5, 3], [r * 1.5, 1.9]], 32); b.turned(s, 0, 43, 0, [[r * 0.72, 0], [r * 0.7, 9.4]], 20); b.turned(L, 0, 52.2, 0, [[r * 0.95, 0], [r * 0.8, 0.6], [0.12, 11.6]], 20); finial(b, G, 0, 63.4, 0, 3) })
    b.blocks([0, -2, 74, 92])
  },
}
