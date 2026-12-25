import { TAU, column, finial, halfDome, move, pointed, rect, rng, round, steps, bone, egg, brick, melt, onion } from './build.mjs'

/** Rough standing stone: a block with worn edges and hollows */
export function boulder(b, s, x, y, z, w, h, d, seed, { turn = 0, lean = [0, 0], taper = 0.86 } = {}) {
  const q = [1.7, 2.3, 3.1].map((k, i) => ((Math.sin(seed * 12.9898 * (i + 1)) * 43758.5453) % 1) * 6)
  b.at(x, y, z, turn, () => b.tilt(0, 0, 0, [lean[0], 0, lean[1]], () => b.skin(s, 24, 16, (u, v) => {
    const a = u * TAU, sq = 0.2, c = Math.cos(a), t = Math.sin(a), k = (Math.abs(c) ** (2 / sq / 2.4) + Math.abs(t) ** (2 / sq / 2.4)) ** (-(sq * 2.4) / 2), end = v < 0.04 ? 0 : v > 0.96 ? 1 : (v - 0.04) / 0.92, cap = v === 1 ? 0.02 : v === 0 ? 0.02 : 1 - 0.14 * Math.max(0, (end - 0.88) / 0.12) ** 2
    const n = 1 + 0.045 * Math.sin(a * 3 + q[0] + end * 4) + 0.035 * Math.sin(a * 5 + q[1] - end * 7) + 0.04 * Math.sin(end * 9 + q[2] + a), m = (1 - (1 - taper) * end) * n * cap
    return [(c * k * w * m) / 2, end * h + 0.03 * h * Math.sin(a * 2 + q[0]) * (end > 0.95 ? 1 : 0), (-t * k * d * m) / 2]
  }, { both: false })))
}

export default {
  stonehenge(b) {
    const S = ['megalith', 0x9c988c], B = ['megalith', 0x747a7c], G = ['plain', 0x7d8a55]
    b.post(G, 0, -0.3, 0, 56, 56, 0.34, 60); b.turned(G, 0, 0, 0, [[56, 0], [53, 0.5], [50, 0.1], [47, 0.04]], 72)
    // Sarsen circle: 30 places of 10.5 degrees, seen from the north-east side as they stand today. Heading 0 is the side of the avenue.
    const R = 15.3, up = new Set([0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 16, 21, 22, 23, 27, 28, 29]), top = [[29, 0], [0, 1], [1, 2], [4, 5], [6, 7], [21, 22]], a = (k) => (k + 0.5) * 12
    for (const k of up) b.at(0, 0, 0, a(k), () => boulder(b, S, 0, -0.1, -R, 2.15, 4.25, 1.15, k + 1, { taper: 0.88 })); for (const k of [11, 21]) void k
    for (const [i, j] of top) b.at(0, 0, 0, (a(i) + a(j) + (j < i ? 360 : 0)) / 2, () => b.tilt(-1.72, 4.65, -R, [0, 0, -90], () => boulder(b, S, 0, 0, 0, 0.88, 3.44, 1.1, i + 50, { taper: 0.97 })))
    for (const [k, r, t] of [[8, 13, 20], [12.5, 14.5, 100], [18.6, 15.5, 60], [25, 14, 10]]) b.at(0, 0, 0, a(k), () => b.tilt(0, 0.45, -r, [0, t, -87], () => boulder(b, S, 0, -1.9, 0, 0.9, 3.6, 2, k + 3)))
    // five great trilithons in a horseshoe open to the north-east; three are complete
    for (const [deg, r, h, state] of [[180, 6.9, 7.1, 1], [122, 6.6, 6.4, 3], [238, 6.6, 6.4, 3], [72, 7.4, 5.9, 3], [288, 7.4, 5.9, 1]]) b.at(0, 0, 0, deg, () => {
      boulder(b, S, -1.5, -0.1, -r, 2.4, h, 1.35, deg, { taper: 0.9 }); if (state === 3) { boulder(b, S, 1.5, -0.1, -r, 2.4, h, 1.35, deg + 1, { taper: 0.9 }); b.tilt(-2.4, h + 0.42, -r, [0, 0, -90], () => boulder(b, S, 0, 0, 0, 1.05, 4.8, 1.3, deg + 2, { taper: 0.98 })) } else b.tilt(2, 0.6, -r + 2, [0, 25, -86], () => boulder(b, S, 0, -3, 0, 1.2, 6, 2.2, deg + 4)) })
    for (let k = 0; k < 22; k++) if (k % 5 !== 3) b.at(0, 0, 0, k * 16.4 + 5, () => boulder(b, B, 0, -0.1, -11.6 - (k % 3) * 0.3, 0.85, 1.1 + ((k * 7) % 5) * 0.2, 0.6, k + 90, { turn: k * 13, lean: [((k * 5) % 7) - 3, ((k * 3) % 9) - 4], taper: 0.75 }))
    for (let k = 0; k < 9; k++) b.at(0, 0, 0, 80 + k * 25, () => boulder(b, B, 0, -0.1, -4.6, 0.65, 1.8 + (k % 3) * 0.3, 0.55, k + 130, { turn: k * 31, taper: 0.8 }))
    boulder(b, S, 0, -0.1, -48, 2.4, 4.7, 2.2, 200, { lean: [-14, 3], taper: 0.7 }); b.tilt(1.5, 0.35, -30, [0, 80, -88], () => boulder(b, S, 0, -3.2, 0, 1, 6.4, 2, 201))
    b.blocks([0, 0, 17])
  },

  'eiffel-tower'(b) {
    const I = ['metal', 0x7a6350], K = ['plain', 0x6b5646], F = ['plain', 0x8a725c], st = ['blocks', 0xb7a98f]
    /** Half the width of the outline, and the width of one leg, at height y */
    const P = [[0, 62.4, 25], [20, 51.6, 22.6], [40, 41.9, 20], [57.6, 34.2, 17.6], [80, 26.6, 14.6], [100, 21, 12], [115.7, 17.4, 10.4], [140, 13.1, 9.6], [165, 10, 9.2], [196, 7.6, 7.6], [230, 5.7, 5.7], [276, 3.9, 3.9]]
    const val = (y, i) => { let k = 0; while (k < P.length - 2 && P[k + 1][0] < y) k++; const [a, c] = [P[k], P[k + 1]], t = (y - a[0]) / (c[0] - a[0]); return a[i] + (c[i] - a[i]) * t }
    const beam = (p, q, w, s = K) => b.beam(s, p, q, w, w)
    const panel = (A, B, C, D, w, sub = 1) => { // corners bottom left, bottom right, top left, top right
      const m = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t); beam(A, B, w); for (let i = 0; i < sub; i++) { const a = m(A, C, i / sub), c = m(B, D, i / sub), a2 = m(A, C, (i + 1) / sub), c2 = m(B, D, (i + 1) / sub); if (i) beam(a, c, w * 0.7); beam(a, c2, w * 0.75); beam(c, a2, w * 0.75) } }
    // four legs up to where they meet
    b.corners(1, 1, () => {}); const L = [0, 9.6, 19.2, 28.8, 38.4, 48, 57.6], M = [57.6, 67, 77, 87, 97, 106.5, 115.7], U = [115.7, 124, 132, 140, 149, 158, 168, 178, 187, 196]
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [list, w] of [[L, 1.15], [M, 0.85], [U, 0.6]]) for (let i = 0; i + 1 < list.length; i++) {
      const c = (y) => { const o = val(y, 1), l = val(y, 2), e = Math.max(o - l, 0.02); return [[sx * o, y, sz * o], [sx * e, y, sz * o], [sx * e, y, sz * e], [sx * o, y, sz * e]] }, A = c(list[i]), B = c(list[i + 1])
      for (let k = 0; k < 4; k++) { beam(A[k], B[k], w * 1.5, I); panel(A[k], A[(k + 1) % 4], B[k], B[(k + 1) % 4], w * 0.62, list === L ? 2 : 1) }
    }
    const T = Array.from({ length: 17 }, (_, i) => 196 + 80 * (1 - (1 - i / 16) ** 1.1)); for (let i = 0; i < 16; i++) { const o = val(T[i], 1), q = val(T[i + 1], 1); b.ring(4, () => { beam([-o, T[i], -o], [-q, T[i + 1], -q], 0.75, I); panel([-o, T[i], -o], [o, T[i], -o], [-q, T[i + 1], -q], [q, T[i + 1], -q], 0.34) }) }
    b.box(K, 0, 116, 0, 4, 160, 4)
    // masonry feet
    b.corners(49.9, 49.9, () => { b.taper(st, 0, -0.5, 0, 30, 30, 27.5, 27.5, 3.4) })
    // the great arches under the first floor
    b.ring(4, () => { const R0 = 37, y0 = 5, H = 34, f = (t, k) => { const a = t * Math.PI; const y = y0 + Math.sin(a) * (H + k), x = -Math.cos(a) * (R0 + k); return [x, y, -(val(Math.max(0, y), 1) - 0.4)] }; const n = 40; for (let i = 0; i < n; i++) { beam(f(i / n, 0), f((i + 1) / n, 0), 1, I); beam(f(i / n, 3.6), f((i + 1) / n, 3.6), 0.8, I); beam(f(i / n, 0), f((i + 1) / n, 3.6), 0.36); beam(f((i + 1) / n, 0), f(i / n, 3.6), 0.36) } })
    // platforms
    const deck = (y, w, h, n) => { b.box(F, 0, y, 0, w * 2, 0.7, w * 2); b.ring(4, () => { b.box(F, 0, y - h, -w + 0.4, w * 2, 0.5, 0.6); for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * 2 * w; b.box(F, x, y - h, -w + 0.4, 0.28, h, 0.4); if (i < n) { const q = (2 * w) / n; b.slab(F, move(rect(q, h * 0.92), x + q / 2, y - h), 0.12, -w + 0.4, [move(round(q * 0.78, h * 0.74, 6), x + q / 2, y - h + 0.1)]) } b.box(K, x, y + 0.7, -w + 0.2, 0.12, 1.3, 0.12) } b.box(K, 0, y + 1.9, -w + 0.2, w * 2, 0.14, 0.16); b.box(K, 0, y + 1.3, -w + 0.2, w * 2, 0.08, 0.1) }) }
    deck(57.6, 35.8, 4.2, 28); b.floor(F, rect(1, 1), 0, 0.01); b.ring(4, () => b.box(['glass', 0x5b4a40], 0, 58.3, -26, 24, 5.6, 7)); deck(115.7, 19.6, 3, 18); b.box(['glass', 0x5b4a40], 0, 116.4, 0, 15, 4.4, 15); deck(276, 7.8, 1.6, 10); b.box(['glass', 0x4d4038], 0, 276.7, 0, 11.6, 3.4, 11.6); b.box(F, 0, 280.1, 0, 13, 0.4, 13); b.box(K, 0, 280.5, 0, 8, 3.6, 8)
    b.turned(F, 0, 284, 0, [[4.4, 0], [4.2, 1.6], [2.8, 3.8], [1.7, 5]], 16); b.post(K, 0, 289, 0, 1.6, 1.4, 7, 12); b.ring(4, () => b.beam(K, [0, 296, -1], [0, 306, -0.5], 0.2)); b.post(K, 0, 296, 0, 0.6, 0.45, 16, 8); b.post(['plain', 0xd8d4cc], 0, 312, 0, 0.32, 0.12, 18, 8)
    b.corners(50, 50, (x, z) => b.blocks([x * 50, z * 50, 28, 28]))
  },

  colosseum(b) {
    const T = ['travertine', 0xc9b594], K = ['brick', 0xb08a68], D = ['dark', 0x3a3026], A = 94, C = 78, N = 80
    /** A point on an ellipse that lies `k` metres inside the outer wall */
    const e = (t, k) => [Math.sin(t) * (A - k), -Math.cos(t) * (C - k)]
    /** Piece of wall between two of the 80 radial lines */
    const bay = (i, k, fn) => { const t0 = (i / N) * TAU, t1 = ((i + 1) / N) * TAU, p = e(t0, k), q = e(t1, k), l = Math.hypot(q[0] - p[0], q[1] - p[1]); b.at((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2, (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, () => fn(l)) }
    const full = (i) => i >= 62 || i < 14 // the outer ring stands on one side only
    const storey = (l, y, h, order) => { b.slab(T, move(rect(l + 0.1, h), 0, y), 2.2, 1.1, [move(round(4.3 * (l / 6.8), h * 0.7, 10), 0, y + (y ? 1.1 : 0.02))]); if (y) b.box(T, 0, y, 1, l, 1.1, 1.2); b.post(T, -l / 2, y + (y ? 1.1 : 0), -0.05, 0.52, 0.46, h - 1.6 - (y ? 1.1 : 0), 10); b.box(T, -l / 2, y + h - 1.75, -0.1, 1.35, 0.4, 0.95); b.box(T, 0, y + h - 1.35, 0, l + 0.3, 0.75, 0.9); b.box(T, 0, y + h - 0.6, -0.15, l + 0.45, 0.6, 1.5) }
    for (let i = 0; i < N; i++) if (full(i)) bay(i, 0, (l) => { storey(l, 0, 10.5); storey(l, 10.5, 11.85); storey(l, 22.35, 11.6); const y = 33.95; b.slab(T, move(rect(l + 0.1, 13.9), 0, y), 1.8, 1, i % 2 ? [move(rect(1.3, 2), 0, y + 5)] : []); if (i % 2) b.box(D, 0, y + 5, 1.7, 1.4, 2, 0.1); b.box(T, -l / 2, y + 0.6, 0, 1.05, 11.4, 0.4); b.box(T, 0, y + 12.1, 0, l + 0.4, 0.7, 0.9); b.box(T, 0, y + 12.8, -0.2, l + 0.5, 1.1, 1.7); for (const x of [-0.33, 0, 0.33]) b.box(T, x * l, y + 8.4, -0.35, 0.5, 0.7, 0.7) })
    // buttress walls where the ring was broken off
    for (const [i, s] of [[14, 1], [62, -1]]) { const t = (i / N) * TAU, p = e(t, 0), q = e(t, 12); b.skin(K, 1, 12, (u, v) => { const k = 12 * u; const w = [p[0] + ((q[0] - p[0]) * k) / 12, p[1] + ((q[1] - p[1]) * k) / 12], h = 47 - 1.2 * k - 6 * u; return [w[0], h * v, w[1]] }, { both: true }); for (let y = 0; y < 40; y += 4) { const r = (40 - y) / 40; b.at(p[0], y, p[1], (t * 180) / Math.PI + s * 90, () => b.taper(K, 0, 0, -r * 3.2, 5.5, r * 7 + 0.6, 5.4, r * 6.4 + 0.3, 4)) } }
    // inner ring, two storeys and the remains of a third
    for (let i = 0; i < N; i++) bay(i, 12, (l) => { for (const [y, h] of [[0, 10.5], [10.5, 11.4]]) { b.slab(y ? K : T, move(rect(l + 0.1, h), 0, y), 1.8, 0.9, [move(round(3.7 * (l / 6), h * 0.68, 8), 0, y + (y ? 0.9 : 0.02))]); b.box(T, 0, y + h - 0.55, 0, l + 0.2, 0.55, 0.5) } const h = full(i) ? 11 : 2.5 + 3.5 * Math.abs(Math.sin(i * 1.7)) * (i % 5 ? 0.6 : 1); b.box(K, 0, 21.9, 0.9, l + 0.1, h, 1.6) })
    b.skin(K, N, 1, (u, v) => { const p = e(u * TAU, 1.5 + v * 11), i = Math.floor(u * N) % N; return [p[0], full(i) ? 22 : 0.3, p[1]] }, { both: true })
    // seating: sloping vaults between radial walls, more broken the higher
    for (const [k0, y0, k1, y1] of [[13, 20.5, 27, 12], [28, 10.4, 42, 4.4]]) { b.skin(K, 160, 6, (u, v) => { const t = u * TAU, k = k0 + (k1 - k0) * v, p = e(t, k), n = 0.5 * Math.sin(u * 251) + 0.6 * Math.sin(u * 97 + v * 5); return [p[0], y0 + (y1 - y0) * v + n * (1 - v * 0.5), p[1]] }, { both: true }); b.skin(K, 160, 1, (u, v) => { const p = e(u * TAU, k1); return [p[0], y1 * v, p[1]] }, { both: true }) }
    for (let i = 0; i < N; i += 1) { const t = ((i + 0.5) / N) * TAU, p = e(t, 14), q = e(t, 42); b.skin(K, 6, 1, (u, v) => { const w = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], h = 21.5 - 17 * u + ((i * 7 + Math.floor(u * 6) * 3) % 5) * 0.4; return [w[0], h * v, w[1]] }, { both: true }) }
    b.ring(1, () => { for (let i = 0; i < 14; i++) { const x = (i - 6.5) * 5.6, h = Math.sqrt(Math.max(0, 1 - (x / 42) ** 2)) * 24; b.box(K, x, -0.2, 0, 0.8, 3.2, h * 2) } }); b.floor(['wood', 0xb89c74], Array.from({ length: 24 }, (_, i) => { const a = Math.PI * (0.62 + (0.76 * i) / 23) * 1; return [Math.sin(a + Math.PI / 2) * 42 * -1 * -1, -Math.cos(a + Math.PI / 2) * 25] }).reverse(), 3, 0.3)
    b.skin(T, 120, 1, (u, v) => { const p = [Math.sin(u * TAU) * 44, -Math.cos(u * TAU) * 27.5]; return [p[0], v * 4.6, p[1]] }, { both: true })
    b.blocks(...Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * TAU, p = e(t, 7); return [p[0], p[1], 8] }))
  },

  parthenon(b) {
    const M = ['travertine', 0xe6d6b8], S = ['blocks', 0xd6c7aa], r = rng(11), w = 30.9, l = 69.5
    for (let i = 0; i < 3; i++) b.box(S, 0, i * 0.55, 0, w + 2.9 - i * 0.98, 0.55, l + 2.9 - i * 0.98)
    const Y = 1.65, H = 10.43, cx = (w - 2.1) / 2, cz = (l - 2.1) / 2, gone = new Set(['1,7', '1,8', '1,9'])
    const col = (x, z, h = H) => { b.at(x, 0, z, 0, () => { if (h >= H) column(b, M, 0, Y, 0, 0.95, H, { flutes: 20, order: 'doric', taper: 0.78 }); else b.turned(M, 0, Y, 0, [[0.95, 0], [0.88, h], [0, h]], 40, { flat: true, lobes: 20, depth: 0.09 }) }) }
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) col((i / 7 - 0.5) * 2 * cx, s * cz); for (let i = 1; i < 16; i++) for (const s of [-1, 1]) col(s * cx, (i / 16 - 0.5) * 2 * cz, gone.has(`${s},${i}`) ? 3 + i % 3 * 1.6 : H)
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) col((i / 5 - 0.5) * 21, s * (cz - 5.4))
    // beams, triglyphs and the edge of the roof
    const y = Y + H, run = (len, off, turn, skip = () => false) => b.at(0, y, 0, turn, () => { const n = Math.round(len / 2.15); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * len; if (skip(x)) continue; const q = len / n; b.box(M, x, 0, -off, q + 0.02, 1.35, 1.8); b.box(M, x, 1.35, -off + 0.12, q + 0.02, 1.35, 1.5); for (const k of [-0.25, 0, 0.25]) b.box(M, x - q / 2 + k * 0.85 + 0.42, 1.35, -off - 0.72, 0.17, 1.3, 0.22); if (r() < 0.55) { b.ball(M, x + 0.35, 1.95, -off - 0.62, 0.3, 7); b.box(M, x + 0.1, 1.5, -off - 0.62, 0.7, 0.35, 0.3) } b.box(M, x, 2.7, -off - 0.3, q + 0.02, 0.6, 2.5) } })
    run(w, cz, 0); run(w, cz, 180); run(l, cx, 270, (x) => false); run(l, cx, 90, (x) => Math.abs(x) < 7.5)
    // what is left of the gables
    for (const [f, part] of [[0, 1], [180, 0.55]]) b.at(0, y + 3.3, 0, f, () => { b.slab(M, part === 1 ? [[-w / 2 - 0.6, 0], [w / 2 + 0.6, 0], [w / 2 - 2, 0.6], [5.4, 3], [3.6, 2.7], [1.2, 3.9], [-1, 3.7], [-4, 3], [-w / 2 + 3, 0.7]] : [[-w / 2 - 0.6, 0], [w / 2 + 0.6, 0], [w / 2 - 4, 0.9], [-3, 0.8], [-6, 2.4], [-w / 2 + 2, 0.6]], 0.9, -cz + 0.4); b.beam(M, [-w / 2 - 0.7, 0.3, -cz - 0.4], [part === 1 ? -5 : -7, 2.9, -cz - 0.4], 0.55, 1.6); if (part === 1) b.beam(M, [w / 2 + 0.7, 0.3, -cz - 0.4], [6, 2.8, -cz - 0.4], 0.55, 1.6) })
    // walls of the inner room, broken off at different heights
    for (const s of [-1, 1]) { for (let i = 0; i < 24; i++) { const z = (i / 23 - 0.5) * 47, h = Math.abs(z) > 17 ? 10 - (r() * 2) : 2 + r() * 2.2; b.box(M, s * 10.4, Y, z, 1.2, h, 2.1) } for (let i = 0; i < 5; i++) for (const k of [-1, 1]) b.box(M, k * (3.6 + i * 1.6), Y, s * 23.8, 1.65, 9.6 - i * 0.3 * r(), 1.3) }
    b.blocks([0, 0, 34, 72.5])
  },

  'big-ben'(b) {
    const S = ['tracery', 0xc9ae7c], P = ['ashlar', 0xcfb688], G = ['gold', 0xd9a93f], R = ['slate', 0x4a4f55], D = ['dark', 0x2a2620], W = ['plain', 0xf4efe0], a = 6
    b.box(P, 0, 0, 0, 14.4, 1.6, 14.4); b.box(S, 0, 1.6, 0, a * 2 - 0.5, 53.4, a * 2 - 0.5)
    b.corners(a - 0.3, a - 0.3, () => { b.post(P, 0, 0, 0, 1.15, 1.05, 66, 8, TAU / 16); for (let i = 1; i < 11; i++) b.post(P, 0, i * 5.6, 0, 1.3, 1.3, 0.35, 8, TAU / 16) })
    b.ring(4, () => {
      for (let i = 0; i < 9; i++) { const x = ((i + 0.5) / 9 - 0.5) * 9.6; b.box(P, x - 0.53, 1.6, -a, 0.2, 53, 0.45); for (let k = 0; k < 9; k++) if (i % 2) { b.slab(D, move(pointed(0.5, 3.1, 4), x, 4 + k * 5.6), 0.06, -a + 0.2) } } for (let k = 0; k <= 9; k++) b.box(P, 0, 2.2 + k * 5.6, -a, 10, 0.5, 0.6)
      // clock storey
      b.at(0, 54.6, -a - 0.3, 0, () => { b.box(P, 0, 0, 0.6, 12.6, 1, 1.8); b.box(S, 0, 1, 0.7, 11.4, 10.6, 1); b.slab(G, move(rect(9.2, 9.2), 0, 1.7), 0.2, 0.1); const c = 6.3, disc = (s, r, z, d = 0.1) => b.slab(s, move(Array.from({ length: 48 }, (_, i) => [Math.cos((i / 48) * TAU) * r, Math.sin((i / 48) * TAU) * r]), 0, c), d, z); disc(['plain', 0x1f3a63], 4, -0.02); disc(G, 3.75, -0.06); disc(W, 3.5, -0.1); disc(['plain', 0x24406b], 1.1, -0.14, 0.04)
        for (let i = 0; i < 12; i++) b.tilt(0, c, -0.17, [0, 0, i * 30], () => { b.box(['plain', 0x24406b], 0, 2.35, 0, i % 3 ? 0.2 : 0.34, 0.75, 0.04); b.box(['plain', 0x24406b], 0, 1.1, 0, 0.05, 1.25, 0.03) }); for (let i = 0; i < 60; i++) b.tilt(0, c, -0.16, [0, 0, i * 6], () => b.box(['plain', 0x24406b], 0, 3.18, 0, 0.05, 0.22, 0.03))
        // ten past ten
        b.tilt(0, c, -0.24, [0, 0, 55], () => b.taper(['plain', 0x1d3357], 0, -0.5, 0, 0.4, 0.07, 0.12, 0.07, 2.9)); b.tilt(0, c, -0.3, [0, 0, -60], () => b.taper(['plain', 0x1d3357], 0, -0.8, 0, 0.3, 0.07, 0.08, 0.07, 4.1)); b.box(P, 0, 11.4, 0.5, 13, 0.9, 2); b.box(G, 0, 11.1, -0.35, 11.6, 0.22, 0.3) })
      // belfry
      b.at(0, 66.9, -a + 0.35, 0, () => { b.slab(P, rect(10.6, 6.4), 0.9, 0, Array.from({ length: 7 }, (_, i) => move(pointed(0.95, 5, 5), (i - 3) * 1.45, 0.5))); b.box(D, 0, 0.3, 1, 10.4, 5.8, 0.1); b.box(G, 0, 6.3, -0.2, 11.6, 0.35, 1.4) })
    })
    b.box(P, 0, 66, 0, 12.8, 1, 12.8); b.corners(a - 0.3, a - 0.3, () => { b.post(P, 0, 66, 0, 0.95, 0.9, 7.6, 8, TAU / 16); b.post(P, 0, 73.6, 0, 0.8, 0.02, 4.4, 8, TAU / 16); finial(b, G, 0, 77.6, 0, 1.6) })
    b.taper(R, 0, 73.4, 0, 11.6, 11.6, 6.4, 6.4, 9); b.ring(4, () => { for (const [x, y, z] of [[-2.7, 74.6, -5.2], [0, 74.6, -5.2], [2.7, 74.6, -5.2], [-1.4, 77.8, -4.3], [1.4, 77.8, -4.3]]) { b.box(R, x, y, z + 0.4, 1, 1.4, 1.6); b.slab(G, move([[-0.65, 0], [0.65, 0], [0, 1.1]], x, y + 1.4), 0.12, z - 0.45); b.box(D, x, y + 0.2, z - 0.42, 0.6, 1, 0.05) } })
    b.box(G, 0, 82.3, 0, 6.9, 0.4, 6.9); b.corners(2.7, 2.7, () => b.box(P, 0, 82.7, 0, 0.45, 3.4, 0.45)); b.ring(4, () => b.slab(P, move(rect(5.8, 3.4), 0, 82.7), 0.3, -2.7, [-1.6, 0, 1.6].map((x) => move(pointed(1.15, 2.7, 5), x, 82.9)))); b.box(D, 0, 82.7, 0, 4.6, 3.3, 4.6); b.box(G, 0, 86.1, 0, 6.4, 0.35, 6.4); b.taper(R, 0, 86.4, 0, 5.8, 5.8, 0.4, 0.4, 9.2); finial(b, G, 0, 95.4, 0, 3.6)
    b.blocks([0, 0, 14.4, 14.4])
  },

  'tower-bridge'(b) {
    const S = ['ashlar', 0xc4b596], G = ['granite', 0xa8a294], R = ['slate', 0x59636b], BL = ['plain', 0x4f8fc0], W = ['plain', 0xe9eef0], D = ['dark', 0x2b2a28], RD = ['plain', 0xb8372f], deck = 8.6
    // two piers in the river, y = 0 is the water at high tide
    b.pair(30.5 + 10.6, (s) => {
      b.floor(G, [[-10.6, -20], [0, -29], [10.6, -20], [10.6, 20], [0, 29], [-10.6, 20]].reverse(), -6, deck + 5.2); b.floor(S, [[-11, -20], [0, -29.5], [11, -20], [11, 20], [0, 29.5], [-11, 20]].reverse(), deck - 1, 0.9)
      const w = 8.6, d = 10.4
      // archway for the road at the foot of the tower
      b.at(0, deck, 0, 90, () => { b.slab(S, rect(d * 2, 13), w * 2 - 1.4, 0, [move(pointed(10.4, 9.6, 8, 0.7), 0, 0.01)]) }); b.box(S, 0, deck + 13, 0, w * 2 - 1.4, 24.6, d * 2)
      b.corners(w - 0.2, d - 0.2, () => { b.post(S, 0, deck - 1, 0, 2.05, 1.9, 44, 8, TAU / 16); for (const y of [4, 13, 22, 30, 37]) b.post(S, 0, deck + y, 0, 2.2, 2.2, 0.5, 8, TAU / 16); b.ring(8, () => { for (const y of [16, 25, 33]) b.box(D, 0, deck + y, -1.85, 0.4, 2.2, 0.1) }); b.post(S, 0, deck + 43, 0, 2.3, 2.3, 0.8, 8, TAU / 16); b.post(S, 0, deck + 43.8, 0, 1.6, 1.5, 2.6, 8, TAU / 16); b.post(R, 0, deck + 46.4, 0, 1.8, 0.05, 7.6, 8, TAU / 16); finial(b, 'gold', 0, deck + 53.6, 0, 1.8) })
      for (const [f, n, o] of [[0, 3, d], [180, 3, d], [90, 4, w - 0.7], [270, 4, w - 0.7]]) b.at(0, deck, 0, f, () => { for (const [y, h] of [[14, 6], [22.6, 5.2], [30.4, 5]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 3.3; b.slab(D, move(pointed(1.7, h, 5, 0.8), x, y), 0.1, -o - 0.05); b.slab(S, move(pointed(2.3, h + 0.6, 5, 0.8), x, y - 0.2), 0.3, -o - 0.1, [move(pointed(1.7, h, 5, 0.8), x, y)]); b.box(S, x, y, -o - 0.12, 0.16, h * 0.86, 0.12); b.box(S, x, y + h * 0.5, -o - 0.12, 1.7, 0.16, 0.12) } for (const y of [13, 21.4, 29.2, 37]) b.box(S, 0, y, -o - 0.1, f % 180 ? 20 : 16, 0.5, 0.7); b.slab(S, move([[-5, 0], [5, 0], [0, 8]], 0, 37.5), 1, -o + 0.2, [move(pointed(2, 3.4, 5), 0, 38.2)]) })
      b.box(S, 0, deck + 37.4, 0, w * 2 - 0.6, 1.2, d * 2); b.taper(R, 0, deck + 38.6, 0, w * 2 - 2.4, d * 2 - 2, 3.4, 5.4, 13); b.box(S, 0, deck + 51.4, 0, 3.6, 1, 5.6); b.taper(R, 0, deck + 52.4, 0, 2.6, 4.4, 0.2, 0.2, 5); finial(b, 'gold', 0, deck + 57, 0, 3)
    })
    // high walkways and the roadway that opens
    for (const z of [-6.4, 6.4]) { for (const y of [33.4, 37.6]) b.box(y > 35 ? W : BL, 0, deck + y, z, 66, 0.6, 3.6); for (const k of [-1.7, 1.7]) for (let i = 0; i < 22; i++) { const x = (i / 22 - 0.5) * 66; b.beam(BL, [x, deck + 34, z + k], [x + 3, deck + 37.7, z + k], 0.22); b.beam(BL, [x + 3, deck + 34, z + k], [x, deck + 37.7, z + k], 0.22); b.box(W, x, deck + 33.8, z + k, 0.25, 4, 0.25) } }
    for (const s of [-1, 1]) b.at(s * 15.25, 0, 0, 0, () => { b.box(['plain', 0x54585a], 0, deck - 0.4, 0, 30.4, 0.5, 15.4); for (const z of [-7.4, -2.5, 2.5, 7.4]) b.slab(BL, [[-s * -15.2, deck - 0.4], [s * -15.2 * -1, deck - 3.6], [s * -15.2, deck - 1.2], [s * -15.2, deck - 0.4]].map(([x, y]) => [x, y]).sort((p, q) => 0), 0.3, z); for (const z of [-7.6, 7.6]) { b.box(BL, 0, deck + 0.1, z, 30.4, 1.2, 0.2); b.box(RD, 0, deck + 1.3, z, 30.4, 0.12, 0.25) } })
    // side spans hung from blue chains, and the land towers
    for (const s of [-1, 1]) {
      b.box(['plain', 0x54585a], s * 92.4, deck - 0.6, 0, 81.4, 0.8, 17); for (const z of [-8.4, 8.4]) { b.box(BL, s * 92.4, deck + 0.2, z, 81.4, 1.3, 0.25); b.box(BL, s * 92.4, deck - 2, z, 81.4, 1.5, 0.4)
        const f = (t) => { const x = 50.4 + t * 78; return [s * x, t < 0.68 ? deck + 31 - 28.4 * (1 - (1 - t / 0.68) ** 2) : deck + 2.6 + ((t - 0.68) / 0.32) ** 2 * 9.6, z] }, g = (t) => { const p = f(t), q = t < 0.68 ? Math.sin((t / 0.68) * Math.PI) * 4.6 : Math.sin(((t - 0.68) / 0.32) * Math.PI) * 2.4; return [p[0], p[1] + q, z] }, n = 26
        for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n; b.beam(BL, f(a), f(c), 0.75, 0.5); b.beam(BL, g(a), g(c), 0.75, 0.5); b.beam(W, f(a), g(c), 0.2); b.beam(W, g(a), f(c), 0.2); const p = f(a); b.beam(W, p, [p[0], deck, z], 0.16) } }
      b.at(s * 134, 0, 0, 90, () => { b.at(0, deck - 6, 0, 0, () => b.box(G, 0, -6, 0, 26, 12, 9)); b.slab(S, move(rect(23, 14), 0, deck), 6, 0, [move(pointed(11, 9.4, 8, 0.7), 0, deck + 0.01)]); b.box(S, 0, deck + 14, 0, 24, 0.8, 6.8); b.taper(R, 0, deck + 14.8, 0, 21, 5.6, 14, 0.5, 5); b.corners(11.2, 2.8, () => { b.post(S, 0, deck - 1, 0, 1.4, 1.3, 19, 8, TAU / 16); b.post(R, 0, deck + 18, 0, 1.5, 0.05, 4.6, 8, TAU / 16) }) }) }
    b.blocks([-41, 0, 21, 40], [41, 0, 21, 40])
  },

  'leaning-tower'(b) {
    const M = ['marble', 0xeae2d2], S = ['marble', 0xd9cfbc], D = ['dark', 0x6f675a]
    b.turned(S, 0, -1.6, 0, [[13, 0], [13, 1.2], [9.4, 1.6], [0, 1.6]], 60)
    b.tilt(0, 0, 0, [0, 0, -3.97], () => {
      b.turned(M, 0, -0.8, 0, [[7.9, 0], [7.9, 0.9], [7.6, 1.2]], 60); b.turned(M, 0, 0, 0, [[7.5, 0], [7.5, 11]], 60)
      b.ring(15, (k) => { b.at(0, 0.3, -7.5, 0, () => { column(b, M, -1.57, 0, -0.1, 0.36, 7.4, { seg: 12, order: 'corinthian' }) }); b.at(0, 0, 0, 0, () => b.slab(M, move(round(3.16, 3.1, 10), 0, 7.4), 0.5, -7.65, [move(round(2.5, 2.7, 10), 0, 7.38)])); if (k % 2) b.at(0, 8, -7.6, 0, () => b.tilt(0, 0, 0, [0, 0, 45], () => b.box(S, 0, 0, 0, 0.9, 0.9, 0.08))) }); b.slab(D, move(rect(1.4, 3.2), 0, 0.3), 0.1, -7.52)
      b.turned(M, 0, 10.7, 0, [[7.6, 0], [8.1, 0.25], [8.1, 0.55], [6, 0.6]], 60)
      for (let i = 0; i < 6; i++) { const y = 11.2 + i * 5.85; b.turned(S, 0, y, 0, [[6.35, 0], [6.35, 5.9]], 48); b.ring(30, (k) => { column(b, M, 0, y + 0.1, -7.55, 0.19, 3.7, { seg: 8, order: 'corinthian' }); if (k % 7 === 0) b.box(D, 0, y + 0.2, -6.36, 0.9, 2.2, 0.06) }); b.ring(30, () => b.slab(M, move(rect(1.62, 1.55), 0, y + 3.8), 0.42, -7.5, [move(round(1.18, 0.95, 8), 0, y + 3.8 - 0.001)].map((l) => l.map(([a, c]) => [a, Math.max(c, y + 3.801)]))), 6); b.turned(M, 0, y + 5.3, 0, [[6.3, 0], [7.8, 0.02], [8.05, 0.3], [8.05, 0.55], [6.3, 0.56]], 60) }
      const y = 46.3; b.turned(M, 0, y, 0, [[5.9, 0], [5.9, 0.7], [5.5, 0.9]], 40); b.turned(S, 0, y + 0.8, 0, [[5.4, 0], [5.4, 7.2]], 40); b.ring(12, (k) => { b.slab(k % 2 ? M : D, move(round(k % 2 ? 1.6 : 1.9, k % 2 ? 3.4 : 4.6, 8), 0, y + 1.4), 0.1, -5.36); b.slab(M, move(round(2.4, 5.2, 8), 0, y + 1.3), 0.4, -5.4, [move(round(1.9, 4.6, 8), 0, y + 1.4)]); b.at(0, 0, 0, 15, () => column(b, M, 0, y + 0.9, -5.6, 0.2, 5.2, { seg: 8, order: 'corinthian' })) }); b.turned(M, 0, y + 7.4, 0, [[5.4, 0], [5.95, 0.3], [5.95, 0.8], [0, 0.85]], 40); b.ring(40, () => { b.box('metal', 0, y + 8.2, -5.7, 0.05, 1, 0.05) }); b.turned('metal', 0, y + 9.2, 0, [[5.68, 0], [5.72, 0], [5.72, 0.05], [5.68, 0.05]], 40)
    })
    b.blocks([0, 0, 9])
  },

  'arc-de-triomphe'(b) {
    const S = ['ashlar', 0xd8c8a8], C = ['carved', 0xd2c1a0], w = 44.8, d = 22.2
    b.slab(S, rect(w, 36.6), d, 0, [move(round(14.6, 29.2, 18), 0, 0.01)])
    for (const f of [0, 180]) b.at(0, 0, 0, f, () => { b.slab(S, move(round(17.2, 30.7, 18), 0, 0), 0.5, -d / 2 - 0.1, [move(round(14.6, 29.2, 18), 0, 0.01)]); b.box(S, 0, 27.8, -d / 2 - 0.4, 2, 4, 1); b.pair(15, (s) => { b.box(S, 0, 0, -d / 2 - 0.4, 14.4, 2.6, 1.2); b.box(S, 0, 2.6, -d / 2 - 0.9, 7.6, 3.6, 2.2)
      // the groups of figures on the piers
      group(b, C, 0, 6.2, -d / 2 - 0.9, 6.6, 11.6, s + f); b.box(S, 0, 19.6, -d / 2 - 0.1, 14.2, 1.2, 0.9); b.box(C, 0, 22, -d / 2 - 0.1, 10.4, 4.2, 0.5); b.box(S, 0, 21.4, -d / 2 - 0.05, 11.4, 5.4, 0.3) }) })
    for (const f of [90, 270]) b.at(0, 0, 0, f, () => { b.slab(['dark', 0xa39277], round(8.4, 18.7, 14), 0.1, -w / 2 - 0.02); b.slab(S, round(10.2, 19.9, 14), 0.5, -w / 2 - 0.1, [move(round(8.4, 18.7, 14), 0, 0.01)]); b.box(S, 0, 19.6, -w / 2 - 0.1, d - 1, 1.2, 0.9); b.pair(7.9, () => b.box(S, 0, 0, -w / 2 - 0.3, 5.6, 2.6, 1)); b.box(C, 0, 22, -w / 2 - 0.1, 13, 4.2, 0.5) })
    const ring = (y, o, h, s = S) => b.box(s, 0, y, 0, w + o * 2, h, d + o * 2)
    ring(32.2, 0.35, 0.7); ring(32.9, 0.2, 2.6, C); ring(35.5, 0.6, 0.5); ring(36, 1.6, 0.9); ring(36.9, 2, 0.5); b.box(S, 0, 37.4, 0, w - 1.6, 9.4, d - 1.6)
    for (const [f, l, o] of [[0, w, d / 2], [180, w, d / 2], [90, d, w / 2], [270, d, w / 2]]) b.at(0, 0, 0, f, () => { const n = Math.round(l / 3.9); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (l - 1.6); b.box(S, x - 1.7, 37.6, -o + 0.7, 0.6, 8.6, 0.5); b.slab(S, move(Array.from({ length: 20 }, (_, k) => [Math.cos((k / 20) * TAU) * 1.15, Math.sin((k / 20) * TAU) * 1.15]), x, 42), 0.35, -o + 0.7) } }); ring(46.8, -0.2, 0.6); ring(47.4, 0.3, 0.9); b.box(S, 0, 48.3, 0, w - 2.4, 1.6, d - 2.4)
    b.blocks([-14.9, 0, 15, 22], [14.9, 0, 15, 22])
  },

  'brandenburg-gate'(b) {
    const S = ['sandstone', 0xd6c4a0], C = ['carved', 0xd0bd98], G = ['patina', 0x5f9a86], w = 25
    b.box(['blocks', 0xa9a08e], 0, 0, 0, 64, 0.4, 14)
    for (const x of [-11.6, -6.5, 6.5, 11.6].flatMap((v) => [v])) void x
    // six rows of two columns with walls between them; the middle way is wider
    for (const x of [-12.7, -7.9, -2.95, 2.95, 7.9, 12.7]) { b.box(S, x, 0.4, 0, 1.1, 13.4, 7.6); b.box(S, x, 0.4, 0, 1.9, 1, 9.6); for (const z of [-4.6, 4.6]) column(b, S, x, 0.4, z, 0.87, 13.5, { flutes: 18, order: 'doric', taper: 0.86 }) }
    b.box(S, 0, 13.9, 0, w + 3.2, 1.5, 11.2); b.box(S, 0, 15.4, 0, w + 2.9, 1.7, 10.9); for (const f of [0, 180]) b.at(0, 0, 0, f, () => { for (let i = 0; i < 19; i++) { const x = (i / 18 - 0.5) * (w + 2); for (const k of [-0.25, 0, 0.25]) b.box(S, x + k, 15.4, -5.5, 0.16, 1.6, 0.16); if (i < 18) b.box(C, x + 0.72, 15.55, -5.46, 0.8, 1.3, 0.12) } }); b.box(S, 0, 17.1, 0, w + 4.6, 0.8, 12.6)
    b.box(S, 0, 17.9, 0, 22, 1, 10); b.box(S, 0, 18.9, 0, 14, 3.6, 7.4); b.box(C, 0, 19.3, 0, 12.6, 2.6, 7.6); b.box(S, 0, 22.2, 0, 14.8, 0.6, 8.2); for (let i = 0; i < 3; i++) b.box(S, 0, 17.9 + i * 0.9, 0, 21 - i * 2.4, 0.9, 9.4 - i * 0.6)
    // chariot with four horses
    b.at(0, 22.8, -0.6, 0, () => { b.box(G, 0, 0, 1, 5.4, 0.3, 5.6); for (const x of [-2, -0.7, 0.7, 2]) horse(b, G, x, 0.3, -0.7, 2.7, Math.sign(x) * (Math.abs(x) > 1 ? 9 : 3)); b.pair(1.25, () => { b.tilt(0, 1, 2.6, [0, 0, 90], () => b.turned(G, 0, -0.08, 0, [[0.95, 0], [0.95, 0.16], [0.75, 0.16], [0.75, 0], [0.95, 0]], 20)); for (let i = 0; i < 4; i++) b.tilt(0, 1, 2.6, [i * 45, 0, 0], () => b.box(G, 0, -0.85, 0, 0.1, 1.7, 0.1)) }); b.box(G, 0, 1, 2.6, 2, 0.25, 1.8); b.skin(G, 14, 1, (u, v) => { const a = -Math.PI / 2 + u * Math.PI; return [Math.sin(a) * 1, 1.2 + v * 1.1, 2.4 - Math.cos(a) * 0.9] }, { both: true })
      b.clay(G, (x, y, z) => { let d = bone(x, y, z, [0, 0.3, 0], [0, 1.7, 0], 0.5, 0.32); d = melt(d, bone(x, y, z, [0, 1.7, 0], [0, 2.2, 0], 0.3, 0.34), 0.2); d = melt(d, egg(x, y, z, [0, 2.75, 0], [0.2, 0.25, 0.22]), 0.1); d = melt(d, bone(x, y, z, [0.3, 2.3, 0], [0.75, 2.6, -0.6], 0.13, 0.09), 0.1); d = melt(d, bone(x, y, z, [-0.3, 2.3, 0], [-0.7, 1.9, -0.7], 0.13, 0.09), 0.1); const ax = Math.abs(x); return melt(d, brick(ax, y - ax * 0.7, z - 0.35 - ax * 0.2, [0.7, 1.9, 0], [0.55, 0.55 * (1.2 - ax * 0.6), 0.05], 0.04), 0.12) }, [-1.6, -0.1, -1], [1.6, 3.4, 1.2], 0.08); })
    b.at(0.8, 26.1, 1.1, 0, () => { b.bar(G, [[0, -1.8, 0], [0, 2.6, 0]], 0.05, 6); b.turned(G, 0, 1.6, 0, [[0.35, 0], [0.4, 0.08], [0.35, 0.16]], 16); b.ball(G, 0, 2.7, 0, 0.18, 8); b.box(G, 0, 2.9, 0, 0.9, 0.18, 0.1); b.box(G, 0, 2.8, 0, 0.14, 0.6, 0.12) })
    // the two gate houses beside it
    b.pair(23, () => { b.box(S, 0, 0.4, 0, 11, 7.6, 11); b.box(S, 0, 8, 0, 15, 1.5, 16); for (const [x, n] of [[-6.4, 1], [6.4, 1]]) for (const z of [-7, -3.5, 0, 3.5, 7]) column(b, S, x, 0.4, z, 0.5, 7.6, { flutes: 14, order: 'doric' }); for (const z of [-7, 7]) for (const x of [-3.2, 0, 3.2]) column(b, S, x, 0.4, z, 0.5, 7.6, { flutes: 14, order: 'doric' }); b.at(0, 9.5, 0, 0, () => b.slab(S, [[-7.9, 0], [7.9, 0], [0, 2.9]], 16.4)) })
    b.blocks([-23, 0, 15, 16], [23, 0, 15, 16], ...[-12.7, -7.9, -2.95, 2.95, 7.9, 12.7].map((x) => [x, 0, 2, 11]))
  },

  'saint-basils-cathedral'(b) {
    const K = ['brick', 0xa8432f], W = ['plain', 0xf0ebe0], D = ['dark', 0x2a2422], G = ['gold', 0xe0b04a], GR = ['plain', 0x3f7f5a]
    const cross = (y, h) => { b.ball(G, 0, y + 0.2, 0, h * 0.11, 10); b.bar(G, [[0, y, 0], [0, y + h, 0]], h * 0.025, 6); b.box(G, 0, y + h * 0.7, 0, h * 0.4, h * 0.05, h * 0.05); b.box(G, 0, y + h * 0.84, 0, h * 0.2, h * 0.05, h * 0.05); b.tilt(0, y + h * 0.5, 0, [0, 0, 22], () => b.box(G, 0, 0, 0, h * 0.24, h * 0.05, h * 0.05)) }
    /** Onion dome in two colours: ribs that turn (`twist`) or a pattern of lozenges */
    const dome = (y, r, h, c1, c2, { n = 16, twist = 0, zig = 0, studs = false } = {}) => { const l = onion(r, h, 0.72), R = (v) => { const k = v * (l.length - 1), i = Math.min(l.length - 2, Math.floor(k)), t = k - i; return [l[i][0] + (l[i + 1][0] - l[i][0]) * t, l[i][1] + (l[i + 1][1] - l[i][1]) * t] }
      for (let k = 0; k < n; k++) b.skin(k % 2 ? c1 : c2, 4, 30, (u, v) => { const [q, up] = R(v), bend = zig ? zig * Math.abs(((v * 7) % 1) - 0.5) : 0, a = ((k + u + bend) / n) * TAU + twist * v, bulge = 1 + 0.055 * Math.sin(u * Math.PI); return [Math.cos(a) * q * bulge, y + up, -Math.sin(a) * q * bulge] }); if (studs) for (let j = 0; j < 9; j++) { const [q, up] = R(0.1 + j * 0.07); b.ring(16, () => b.post(c2, 0, y + up - 0.05, -q * 1.02, q * 0.09, 0.01, q * 0.16, 4), j % 2 ? 11.25 : 0) } b.turned(G, 0, y + h * 0.985, 0, [[r * 0.07, 0], [r * 0.09, 0.2], [0.04, 0.6]], 8); cross(y + h, r * 0.95) }
    /** Drum with windows under a ring of small gables */
    const chapel = (h0, r, h1, dr, dh, make) => { b.post(K, 0, 0, 0, r, r, h0, 8, TAU / 16); for (const y of [0.28, 0.6, 0.97]) b.post(W, 0, h0 * y, 0, r * 1.05, r * 1.05, 0.45, 8, TAU / 16); b.ring(8, () => { const f = r * 0.924; b.slab(D, move(round(r * 0.22, h0 * 0.2, 6), 0, h0 * 0.68), 0.1, -f - 0.02); b.slab(W, move(round(r * 0.34, h0 * 0.24, 6), 0, h0 * 0.665), 0.16, -f - 0.02, [move(round(r * 0.22, h0 * 0.2, 6), 0, h0 * 0.68)]); b.at(r * 0.383, 0, -f, 22.5, () => b.box(W, 0, h0 * 0.3, 0, 0.3, h0 * 0.66, 0.3)); for (const [y, s] of [[0, 1], [0.72, 0.78]]) { b.slab(K, move(round(r * 0.74 * s, r * 0.5 * s, 8), 0, h0 + y * r * 0.62), 0.5, -f * (1 - y * 0.24)); b.slab(W, move(round(r * 0.74 * s, r * 0.5 * s, 8), 0, h0 + y * r * 0.62), 0.6, -f * (1 - y * 0.24), [move(round(r * 0.58 * s, r * 0.4 * s, 8), 0, h0 + y * r * 0.62 + 0.01)]) } })
      b.turned(GR, 0, h0, 0, [[r * 0.9, 0], [dr * 1.05, r * 0.75]], 16, { flat: true }); b.turned(K, 0, h0 + r * 0.6, 0, [[dr, 0], [dr, h1]], 24); b.ring(8, () => { b.slab(D, move(round(dr * 0.3, h1 * 0.56, 6), 0, h0 + r * 0.6 + h1 * 0.26), 0.08, -dr); b.box(W, 0, h0 + r * 0.6 + h1 * 0.2, -dr, dr * 0.5, 0.18, 0.2) }); b.ring(8, () => b.box(W, 0, h0 + r * 0.6 + h1 * 0.2, -dr, 0.22, h1 * 0.7, 0.2), 22.5); b.turned(W, 0, h0 + r * 0.6 + h1 - 0.3, 0, [[dr, 0], [dr * 1.16, 0.25], [dr * 1.16, 0.6], [dr * 0.8, 0.7]], 24); make(h0 + r * 0.6 + h1 + 0.3, dr * 1.42, dh) }
    b.box(['blocks', 0xc9c0b0], 0, 0, 0, 44, 0.6, 44)
    b.at(0, 0.6, 0, 0, () => {
      // gallery on arches all around
      b.post(K, 0, 0, 0, 19.5, 19.5, 5.6, 8, TAU / 16); b.ring(8, () => { for (let i = -2; i <= 2; i++) { b.slab(W, move(round(2.4, 4, 8), i * 2.95, 0.3), 0.3, -18.05); b.slab(D, move(round(1.8, 3.5, 8), i * 2.95, 0.3), 0.36, -18.05) } b.box(W, 0, 5.2, -18, 15.4, 0.5, 0.7); for (let i = -4; i <= 4; i++) b.box(i % 2 ? GR : W, i * 1.65, 5.7, -17.8, 1.4, 1.1, 0.4) }); b.turned(GR, 0, 5.6, 0, [[19.3, 0], [14, 3.4]], 8, { flat: true, turn: TAU / 16 })
      b.at(0, 0, 0, 0, () => { // the tent in the middle
        b.post(K, 0, 5, 0, 6.6, 6.2, 20, 8, TAU / 16); for (const y of [12, 18, 24.6]) b.post(W, 0, y, 0, 6.8, 6.8, 0.5, 8, TAU / 16); b.ring(8, () => { b.slab(W, move(round(1.7, 4.4, 6), 0, 18.9), 0.2, -5.85, [move(round(1.1, 3.8, 6), 0, 19.1)]); b.slab(D, move(round(1.1, 3.8, 6), 0, 19.1), 0.12, -5.82); for (const [y, s] of [[25, 1], [26.6, 0.76]]) b.slab(W, move(round(3.8 * s, 2.7 * s, 8), 0, y), 0.7, -5.4 * (s ** 0.4), [move(round(3 * s, 2.1 * s, 8), 0, y + 0.01)]); b.at(0, 0, 0, 22.5, () => b.box(W, 0, 12, -6.5, 0.4, 13, 0.4)) })
        b.turned(K, 0, 25, 0, [[6, 0], [4.6, 3], [4.4, 4], [1.5, 18.5]], 8, { flat: true, turn: TAU / 16 }); b.ring(8, () => { b.beam(W, [0, 29, -4.5], [0, 43.4, -1.6], 0.3); for (let i = 0; i < 4; i++) b.tilt(0, 31 + i * 3, -4.05 + i * 0.58, [-10, 0, 0], () => b.tilt(0, 0, 0, [0, 0, 45], () => b.box(['plain', [0x3f7f5a, 0xe0b04a][i % 2]], 0, -0.4, 0, 0.9 - i * 0.15, 0.9 - i * 0.15, 0.1))) }, 22.5); b.turned(K, 0, 43.2, 0, [[1.4, 0], [1.4, 2.4], [1.7, 2.7]], 12); dome(45.6, 2.1, 4.2, G, ['gold', 0xc99430], { n: 16 }) })
      const kinds = [[GR, G, { n: 16, studs: true }], [['plain', 0x2f5fa8], W, { n: 16, twist: 1.1 }], [K, ['plain', 0x3f8a5e], { n: 20, zig: 0.9 }], [W, ['plain', 0x2f5fa8], { n: 20, zig: 1.2 }], [['plain', 0xd9a03a], GR, { n: 16, twist: -1.2 }], [K, W, { n: 18, studs: true }], [GR, ['plain', 0xe0c04a], { n: 18, twist: 0.8 }], [['plain', 0xb8382c], ['plain', 0x3f8a5e], { n: 16, zig: 0.8 }]]
      b.ring(8, (k) => b.at(0, 0, k % 2 ? -13.2 : -13.8, 0, () => { const [a, c, o] = kinds[k]; k % 2 ? chapel(13, 3.5, 4.4, 1.9, 4.6, (y, r, h) => dome(y, r, h, a, c, o)) : chapel(17, 4.6, 6.4, 2.7, 6.6, (y, r, h) => dome(y, r, h, a, c, o)) }))
      b.at(-17, 0, 17, 0, () => { b.post(K, 0, 0, 0, 3.4, 3.2, 13, 8, TAU / 16); b.post(W, 0, 12.6, 0, 3.6, 3.6, 0.5, 8, TAU / 16); b.ring(8, () => b.box(W, 0, 13, -2.6, 0.5, 3.4, 0.5), 22.5); b.post(K, 0, 16.2, 0, 3.3, 3.3, 0.6, 8, TAU / 16); b.post(GR, 0, 16.8, 0, 3.2, 0.5, 8, 8, TAU / 16); dome(24.6, 0.9, 1.8, G, G) })
    })
    b.blocks([0, 0, 20])
  },
}

/** Dense group of figures with a winged one above */
function group(b, s, x, y, z, w, h, seed) {
  const r = rng(Math.abs(Math.round(seed * 97)) + 5), men = Array.from({ length: 5 }, (_, i) => ({ x: (i / 4 - 0.5) * w * 0.72, y: r() * h * 0.05, h: h * (0.42 + r() * 0.14), z: -0.4 - r() * 0.6, a: r() * 2 - 1 }))
  b.at(x, y, z, 0, () => b.clay(s, (X, Y, Z) => {
    let d = brick(X, Y, Z, [0, h * 0.02, 0], [w * 0.46, h * 0.04, 1.1], 0.2); d = melt(d, egg(X, Y, Z, [0, h * 0.4, 0.8], [w * 0.36, h * 0.44, 0.9]), 0.5)
    for (const m of men) { d = melt(d, bone(X, Y, Z, [m.x, m.y, m.z], [m.x * 0.96, m.y + m.h * 0.55, m.z], w * 0.075, w * 0.06), 0.28); d = melt(d, bone(X, Y, Z, [m.x * 0.96, m.y + m.h * 0.55, m.z], [m.x * 0.95, m.y + m.h * 0.82, m.z], w * 0.065, w * 0.075), 0.2); d = Math.min(d, egg(X, Y, Z, [m.x * 0.95, m.y + m.h * 0.98, m.z - 0.1], [w * 0.045, w * 0.06, w * 0.05])); d = melt(d, bone(X, Y, Z, [m.x * 0.95 + w * 0.05, m.y + m.h * 0.82, m.z], [m.x + m.a * w * 0.13, m.y + m.h * (0.75 + 0.25 * Math.abs(m.a)), m.z - 0.5], w * 0.03, w * 0.022), 0.12) }
    d = melt(d, bone(X, Y, Z, [0, h * 0.58, -0.2], [w * 0.03, h * 0.8, -0.4], w * 0.09, w * 0.07), 0.3); d = Math.min(d, egg(X, Y, Z, [w * 0.04, h * 0.89, -0.5], [w * 0.05, w * 0.065, w * 0.055])); d = melt(d, bone(X, Y, Z, [w * 0.08, h * 0.8, -0.4], [w * 0.3, h * 0.97, -0.6], w * 0.032, w * 0.022), 0.12); const q = Math.abs(X); return melt(d, brick(q, Y - q * 0.45, Z, [w * 0.24, h * 0.72, 0.15], [w * 0.17, h * 0.085, 0.14], 0.1), 0.25)
  }, [-w * 0.6, -0.4, -2.2], [w * 0.6, h * 1.06, 1.9], w / 46))
}
/** Striding horse, h to the top of its head */
export function horse(b, s, x, y, z, h, turn = 0) {
  b.at(x, y, z, turn, () => b.clay(s, (X, Y, Z) => {
    const f = (v) => v * h; let d = egg(X, Y, Z, [0, f(0.52), f(0.12)], [f(0.13), f(0.15), f(0.32)]); d = melt(d, egg(X, Y, Z, [0, f(0.55), f(-0.12)], [f(0.12), f(0.16), f(0.15)]), f(0.06)); d = melt(d, bone(X, Y, Z, [0, f(0.6), f(-0.2)], [0, f(0.86), f(-0.36)], f(0.1), f(0.06)), f(0.07)); d = melt(d, bone(X, Y, Z, [0, f(0.9), f(-0.36)], [0, f(0.76), f(-0.55)], f(0.065), f(0.04)), f(0.03)); d = melt(d, bone(X, Y, Z, [0, f(0.6), f(0.42)], [0, f(0.3), f(0.58)], f(0.035), f(0.05)), f(0.05))
    const k = X > 0 ? 1 : -1, ax = Math.abs(X), F = k > 0 ? -0.42 : -0.24, B = k > 0 ? 0.34 : 0.48; d = melt(d, bone(ax, Y, Z, [f(0.07), f(0.46), f(-0.17)], [f(0.07), f(k > 0 ? 0.34 : 0.24), f((F - 0.17) / 2 - 0.03)], f(0.05), f(0.032)), f(0.04)); d = melt(d, bone(ax, Y, Z, [f(0.07), f(k > 0 ? 0.34 : 0.24), f((F - 0.17) / 2 - 0.03)], [f(0.07), f(k > 0 ? 0.12 : 0.01), f(F)], f(0.03), f(0.032)), f(0.02)); d = melt(d, bone(ax, Y, Z, [f(0.07), f(0.46), f(0.34)], [f(0.07), f(0.24), f(B + 0.03)], f(0.075), f(0.035)), f(0.04)); return melt(d, bone(ax, Y, Z, [f(0.07), f(0.24), f(B + 0.03)], [f(0.07), f(0.01), f(B - 0.02)], f(0.03), f(0.034)), f(0.02))
  }, [-h * 0.2, -h * 0.05, -h * 0.68], [h * 0.2, h * 1.02, h * 0.72], h / 42))
}
