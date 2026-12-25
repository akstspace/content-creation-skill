import { TAU, chhatri, column, finial, halfDome, lobed, move, ogee, onion, pointed, rect, rng, round, steps, swell } from './build.mjs'
const W = ['marble', 0xf4efe6], INK = ['plain', 0x5d5a58], RED = ['sandstone', 0xb5654a]

/** Wall with alcoves: a slab as thick as the alcoves are deep, with frames around them. `list`: [x, y, width, height] */
function alcoves(b, s, w, h, d, list, { shape = ogee, frame, back = ['dark', 0x8d877e], jali } = {}) {
  b.slab(s, rect(w, h), d, d / 2, list.map(([x, y, a, c]) => move(shape(a, c), x, y)))
  for (const [x, y, a, c] of list) {
    b.box(back, x, y, d - 0.05, a * 1.02, c, 0.1)
    if (jali) { b.box(jali, x, y, d - 0.35, a * 0.42, c * 0.5, 0.3); b.box(['dark', 0x4a4540], x, y + 0.02, d - 0.55, a * 0.26, c * 0.36, 0.12) }
    if (frame) { const o = a * 0.13; b.at(x, y, 0, 0, () => b.slab(frame, move(rect(a + o * 2.4, c + o * 1.9), 0, -Math.min(y, 0.01)), 0.1, -0.04, [rect(a + o * 1.4, c + o * 1.3)].map((l) => move(l, 0, 0.02)))) }
  }
}

export default {
  'taj-mahal'(b) {
    // Terrace, river side platform left out; the mausoleum stands on a plinth of 95 m.
    const P = 5.7, half = 47.5
    b.box(['marble', 0xe9e2d6], 0, 0, 0, 95, P, 95); b.box(W, 0, P, 0, 95.6, 0.35, 95.6)
    b.ring(4, () => { for (let i = -11; i <= 11; i++) if (i) b.at(i * 4.05, 0.7, 0, 0, () => { b.slab(['marble', 0xcfc6b8], ogee(2.9, 4.2), 0.1, -half - 0.03, [move(ogee(2.3, 3.6), 0, 0.2)]) }) })
    steps(b, W, -4, 0, -half - 7, 3, 19, 0.3, 0.36); steps(b, W, 4, 0, -half - 7, 3, 19, 0.3, 0.36)
    b.at(0, P + 0.35, 0, 0, () => {
      const H = 26.5, R = 28.4, cut = 8.2, L = (R - cut) * 2, D = 3.6
      b.floor(W, [[-R + cut, -R], [R - cut, -R], [R, -R + cut], [R, R - cut], [R - cut, R], [-R + cut, R], [-R, R - cut], [-R, -R + cut]].map(([x, z]) => [x * 0.88, z * 0.88]).reverse(), 0, H - 0.4)
      b.ring(4, () => {
        // wings with two alcoves above each other, the great gate between them
        for (const s of [-1, 1]) b.at((s * (L / 2 + 10.2)) / 2, 0, -R, 0, () => alcoves(b, W, L / 2 - 10.2, H, D, [[0, 1.2, 6, 10.2], [0, 14.2, 6, 10.2]], { frame: INK, back: ['marble', 0xcfc8bc], jali: ['marble', 0xe6dfd2] }))
        b.at(0, 0, -R - 1.1, 0, () => { alcoves(b, W, 20.6, 32.6, D + 1.4, [[0, 0.4, 13.2, 23.6]], { back: ['marble', 0xd6cfc3], jali: ['marble', 0xe9e3d8] }); b.slab(INK, rect(18.2, 30), 0.1, -0.05, [move(rect(16.6, 28.6), 0, 0.02)]); b.slab(['inlay', 0xd9cbb8], move(rect(15.6, 6), 0, 22.3), 0.08, -0.03, [ogee(13.4, 24)].map((l) => l.map(([x, y]) => [x, Math.max(y, 22.32)])))
          b.box(W, 0, 32.6, 1.6, 21, 0.9, 3.6); for (let i = -9; i <= 9; i++) b.slab(W, move(ogee(0.95, 1.1), i * 1.08, 33.5), 0.3, 0.3) 
          b.pair(10.4, () => { b.post(W, 0, 0, 0.2, 0.62, 0.55, 35.6, 8, TAU / 16); b.turned(W, 0, 35.6, 0.2, onion(0.9, 1.6), 10); finial(b, 'gold', 0, 37.1, 0.2, 1.5) }) })
        b.at(0, 0, 0, 45, () => { const z = -(R * 2 - cut) / Math.SQRT2; b.at(0, 0, z, 0, () => alcoves(b, W, cut * Math.SQRT2, H, D, [[0, 1.2, 6, 10.2], [0, 14.2, 6, 10.2]], { frame: INK, back: ['marble', 0xcfc8bc], jali: ['marble', 0xe6dfd2] })) })
        b.at((R - cut), 0, -R, 0, () => { b.post(W, 0, 0, 0, 0.55, 0.5, H + 2.6, 8, TAU / 16); b.turned(W, 0, H + 2.6, 0, onion(0.75, 1.3), 10) }); b.at(-(R - cut), 0, -R, 0, () => { b.post(W, 0, 0, 0, 0.55, 0.5, H + 2.6, 8, TAU / 16); b.turned(W, 0, H + 2.6, 0, onion(0.75, 1.3), 10) })
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.at(s * (10.9 + i * 1.07), H, -R + 0.3, 0, () => b.slab(W, ogee(0.95, 1.2), 0.3))
        b.at(0, 0, 0, 45, () => { const z = -(R * 2 - cut) / Math.SQRT2; for (let i = -5; i <= 5; i++) b.at(i * 1.04, H, z + 0.3, 0, () => b.slab(W, ogee(0.95, 1.2), 0.3)) })
      })
      // drum, great dome, finial
      b.turned(W, 0, H - 0.4, 0, [[15.6, 0], [15.6, 0.8], [14.2, 1], [14.2, 7.2], [14.9, 7.6], [14.9, 8.2], [14.4, 8.6]], 48)
      b.turned(['marble', 0xf7f3eb], 0, H + 8, 0, dome(17.6, 14.4, 24.5), 64)
      b.turned(['inlay', 0xe5dccd], 0, H + 7.1, 0, [[14.55, 0], [14.9, 0.4], [14.5, 0.9]], 48)
      b.turned(W, 0, H + 31, 0, [[5.4, 0], [4.6, 1.1], [2.2, 1.6], [1.1, 1.9]], 24, { lobes: 12, depth: 0.1 }); finial(b, 'gold', 0, H + 32.4, 0, 9.6)
      b.corners(13.4, 13.4, () => { b.post(W, 0, H - 0.4, 0, 5.4, 5.4, 1.3, 8, TAU / 16); chhatri(b, W, 0, H + 0.9, 0, 4.7, 14.4) })
    })
    b.corners(half - 3.1, half - 3.1, () => {
      const line = [[3.4, 0], [3.4, 0.5], [2.9, 0.8]]
      b.post(W, 0, P, 0, 3.7, 3.7, 1.2, 8, TAU / 16); b.turned(W, 0, P + 1, 0, [...line, [2.75, 10.6]], 24)
      for (const [y, r, r1, top] of [[11.6, 2.75, 2.45, 11.4], [23, 2.45, 2.15, 10.6]]) { gallery(b, y + P, r + 0.02); b.turned(W, 0, y + P + 0.4, 0, [[r, 0], [r1, top]], 24); for (let k = 1; k < 8; k++) b.turned(INK, 0, y + P + 0.4 + k * (top / 8), 0, [[r - ((r - r1) * k) / 8 + 0.02, 0], [r - ((r - r1) * k) / 8 + 0.02, 0.07]], 24) }
      gallery(b, 34 + P, 2.18); chhatri(b, W, 0, 34.6 + P, 0, 2.3, 8.2)
    })
    b.blocks([0, 0, 95, 95])
    function gallery(b, y, r) { b.turned(W, 0, y - 1.5, 0, [[r, 0], [r + 0.4, 0.5], [r + 0.5, 0.9], [r + 1.25, 1.5], [r + 1.25, 1.8], [r, 1.8]], 24); b.turned(W, 0, y + 0.3, 0, [[r + 1.2, 0], [r + 1.2, 0.95], [r + 1.08, 0.95], [r + 1.08, 0]], 24) }
  },

  'golden-temple'(b) {
    const G = ['gold', 0xe8a92e], M = ['marble', 0xf3eee4], w = 6.3
    // Marble platform in the pool and the causeway; y = 0 is the water.
    b.box(M, 0, -1, 0, 20.5, 2, 20.5); b.box(M, 0, -1, -41, 6.4, 2, 62); b.pair(3.05, () => { for (let i = 0; i < 20; i++) b.box(M, 0, 1, -12 - i * 3, 0.24, 1.05, 0.24); b.box(M, 0, 1.9, -41, 0.2, 0.14, 61); b.box(M, 0, 1.3, -41, 0.12, 0.5, 61) })
    b.pair(3.05, () => { for (let i = 0; i < 9; i++) { b.post('metal', 0, 2, -14 - i * 6.6, 0.05, 0.05, 2.6, 6); b.ball(['gold', 0xffd27a], 0, 4.8, -14 - i * 6.6, 0.26, 10) } })
    b.ring(4, () => { for (let i = -9; i <= 9; i++) if (Math.abs(i) > 2) b.box(M, i * 1.05, 1, -10, 0.16, 0.95, 0.16); b.pair(6.4, () => b.box(M, 0, 1.85, -10, 7.4, 0.12, 0.2)) })
    b.box(M, 0, 1, 0, w * 2 - 0.6, 5.2, w * 2 - 0.6); b.box(G, 0, 6.2, 0, w * 2 - 0.8, 6.4, w * 2 - 0.8)
    b.ring(4, () => {
      b.at(0, 1, -w, 0, () => { b.slab(M, rect(w * 2, 4.6), 0.4, 0.2, [move(lobed(2.4, 3.6, 7), 0, 0.01), ...[-4.2, 4.2].map((x) => move(lobed(1.7, 2.8, 5), x, 0.5))]); b.box(['dark', 0x2a1c10], 0, 0, 0.42, w * 1.9, 4, 0.05); for (const x of [-5.6, -2.6, 2.6, 5.6]) b.box(['inlay', 0xd8b98a], x, 0.3, -0.03, 0.5, 3.8, 0.06) })
      // gilded upper floors
      b.at(0, 5.6, -w - 0.1, 0, () => { b.box(G, 0, 0, 0.3, w * 2 + 0.7, 0.5, 0.9); b.slab(G, move(rect(w * 2, 3.6), 0, 0.5), 0.35, 0.2, [-4.6, -2.3, 0, 2.3, 4.6].map((x) => move(lobed(1.3, 2.4, 5), x, 0.95))); b.box(['dark', 0x2a1c10], 0, 0.6, 0.4, w * 1.9, 3.2, 0.04); b.box(G, 0, 4.1, 0.1, w * 2 + 1.5, 0.25, 1.6)
        for (const x of [-5.8, -3.45, -1.15, 1.15, 3.45, 5.8]) b.box(G, x, 0.5, -0.04, 0.28, 3.6, 0.14); for (let i = -13; i <= 13; i++) b.box(G, i * 0.5, 4.35, -0.35, 0.09, 0.8, 0.09); b.box(G, 0, 5.1, -0.35, w * 2 + 0.6, 0.1, 0.14)
        for (let i = -6; i <= 6; i++) { b.at(i * 1.03, 5.2, 0.6, 0, () => { b.turned(G, 0, 0, 0, onion(0.34, 0.62), 10) }) } })
      b.at(0, 12.2, -4.2, 0, () => { b.slab(G, rect(8.4, 2.6), 0.3, 0.1, [-2.8, 0, 2.8].map((x) => move(lobed(1.2, 1.9, 5), x, 0.3))); b.box(['dark', 0x2a1c10], 0, 0.2, 0.28, 8, 2.1, 0.04); b.box(G, 0, 2.6, 0.1, 9.4, 0.22, 1.1) })
    })
    b.box(G, 0, 12.2, 0, 8, 2.8, 8); b.corners(w - 0.7, w - 0.7, () => chhatri(b, G, 0, 10.9, 0, 1.25, 5.4, { dome: G })); b.corners(3.9, 3.9, () => chhatri(b, G, 0, 15, 0, 0.6, 2.4, { dome: G }))
    b.turned(G, 0, 15, 0, [[3.2, 0], [3.5, 0.3], [3.2, 0.7], [3.4, 0.9]], 32, { lobes: 16, depth: 0.08 }); b.turned(G, 0, 15.8, 0, onion(3.7, 4.6), 48, { lobes: 24, depth: 0.05 }); b.turned(G, 0, 20.2, 0, [[1.1, 0], [0.7, 0.3], [0.3, 0.5]], 16, { lobes: 8, depth: 0.15 }); finial(b, G, 0, 20.5, 0, 2.6)
    b.blocks([0, 0, 13, 13])
  },

  'brihadisvara-temple'(b) {
    const S = ['sandstone', 0xc09a6e], C = ['carved', 0xb98f63], D = ['dark', 0x2e241a]
    b.box(['blocks', 0xb9966c], 0, 0, 18, 46, 1.6, 84)
    // sanctum with two storeys of niches
    const tier = (w, y, h, n, s = 1) => {
      b.box(C, 0, y, 0, w, h * 0.72, w); b.turned(S, 0, y + h * 0.66, 0, [[w * 0.735, 0], [w * 0.77, h * 0.06], [w * 0.735, h * 0.16], [w * 0.69, h * 0.2]], 4, { flat: true, turn: TAU / 8 })
      b.ring(4, () => { for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * w, big = i === (n - 1) / 2 ? 1.35 : i % 2 ? 0.8 : 1; b.at(x, y, -w / 2, 0, () => { b.box(S, -w / n * 0.4 * big, 0, 0, 0.18 * s + w * 0.008, h * 0.66, w * 0.022); b.box(S, w / n * 0.4 * big, 0, 0, 0.18 * s + w * 0.008, h * 0.66, w * 0.022); b.box(D, 0, h * 0.08, 0, w / n * 0.42, h * 0.46, w * 0.012); person(b, C, 0, h * 0.08, -w * 0.012, h * 0.42)
        // the little pavilions that stand along the edge of every storey
        const q = (w / n) * 0.74 * big, t = h * 0.36; b.box(S, 0, h * 0.84, w * 0.012, q * 0.8, t * 0.5, w * 0.05); b.slab(S, move(round(q, t * 0.95, 8), 0, h * 0.84 + t * 0.45), w * 0.055, w * 0.012); b.ball(S, 0, h * 0.84 + t * 1.45, w * 0.012, q * 0.1, 8) }) } })
    }
    for (let i = 0; i < 5; i++) b.box(S, 0, 1.6 + i * 0.7, 0, 32 - i * 0.7 + (i % 2) * 0.5, 0.7, 32 - i * 0.7 + (i % 2) * 0.5)
    tier(28.6, 5.1, 7.2, 7); tier(27.6, 11.6, 7, 7)
    let y = 18.4; for (let i = 0; i < 11; i++) { const w = 25.4 - i * 1.68, h = 3.35 - i * 0.05; tier(w, y, h, i < 7 ? 7 : 5); y += h * 0.92 }
    b.box(S, 0, y, 0, 8.6, 1.2, 8.6); b.post(C, 0, y + 1.2, 0, 3.5, 3.5, 2.6, 8, TAU / 16); b.corners(3.5, 3.5, () => { b.box(S, 0, y + 1.2, 0, 1.2, 1.4, 1.9); b.ball(S, 0, y + 2.7, -0.6, 0.6, 8) })
    b.turned(S, 0, y + 3.8, 0, [[3.7, 0], [5.1, 0.5], [5.2, 1.3], [4.9, 2.6], [4.1, 4], [2.8, 5.2], [1.5, 5.9], [0.9, 6.1]], 8, { flat: true, turn: TAU / 16 }); b.ring(8, () => b.slab(S, move(round(2.2, 2.4), 0, y + 4.6), 0.5, -4.85)); b.turned(['gold', 0xd9a03a], 0, y + 9.8, 0, [[0.5, 0], [0.9, 0.3], [0.45, 0.6], [1.05, 1.3], [0.9, 1.9], [0.3, 2.4], [0.45, 2.7], [0.08, 3.6]], 16)
    // halls in front, lower and lower, and the steps
    const hall = (z0, z1, w, h) => { const l = z0 - z1, z = (z0 + z1) / 2; for (let i = 0; i < 4; i++) b.box(S, 0, 1.6 + i * 0.6, z, w + 1.6 - i * 0.5, 0.6, l); b.box(C, 0, 4, z, w, h, l); b.box(S, 0, 4 + h, z, w + 1.6, 0.6, l + 0.8); b.box(S, 0, 4.6 + h, z, w - 0.6, 0.9, l - 1); b.pair(w / 2, (s) => { for (let q = z1 + 2; q < z0 - 1; q += 3) { b.box(S, 0, 4, q, 0.5, h, 0.6); b.box(D, s * 0.02, 4.8, q + 1.5, 0.2, h * 0.55, 1.1); b.slab(S, move(round(1.6, 1.4, 6), 0, 0), 0.01) } }) }
    b.at(0, 0, 0, 0, () => { hall(-14, -30, 23, 6.4); hall(-30, -52, 21, 5.4) }); b.box(S, 0, 1.6, -57, 14, 2.4, 9); for (const x of [-6, -2, 2, 6]) for (const z of [-54, -60.6]) b.post(S, x, 4, z, 0.5, 0.42, 4.2, 8); b.box(S, 0, 8.2, -57.3, 15, 0.8, 9.4)
    steps(b, S, 0, 1.6, -68.5, 9, 12, 0.2, 0.6)
    b.blocks([0, 0, 33, 33], [0, -38, 24, 48])
  },

  'meenakshi-gopuram'(b) {
    const r = rng(7), S = ['blocks', 0xb9a07c], paints = [0x3f8fb0, 0xd98a3a, 0xc9524a, 0x6aa65a, 0xe4c65a, 0xb86fa0, 0x4f77b5, 0xe8dcc0, 0x57b0a2, 0xd4746a], any = () => ['plain', paints[Math.floor(r() * paints.length)]], skins = [0xc98a5e, 0x5d8f86, 0x4d7fb0, 0xe0b98c, 0x9a5b3c], any2 = () => ['plain', skins[Math.floor(r() * skins.length)]]
    // granite base with the gate through it
    const w0 = 33, d0 = 21, H0 = 11
    for (const s of [-1, 1]) { b.box(S, s * (w0 / 4 + 1.6), 0, 0, w0 / 2 - 3.2, H0, d0); for (const y of [0, 5.4, 10.2]) b.box(S, s * (w0 / 4 + 1.6), y, 0, w0 / 2 - 2.4, 0.8, d0 + 0.9) }
    b.box(S, 0, 8.6, 0, 7, 2.4, d0); for (const f of [0, 180]) b.at(0, 0, 0, f, () => { for (let i = 0; i < 9; i++) { const x = (i - 4) * 3.7; if (Math.abs(x) > 4) { b.box(['sandstone', 0xc7ac85], x, 0.8, -d0 / 2, 0.7, 9.4, 0.5); b.box(['dark', 0x3a2f24], x + 1.85, 2, -d0 / 2 - 0.02, 1.1, 2.9, 0.1) } } })
    let y = H0, w = 30.5, d = 18
    for (let t = 0; t < 9; t++) {
      const h = 4.15 - t * 0.17, body = ['plaster', t % 2 ? 0xd9c79a : 0xcfe0cf]
      b.box(body, 0, y, 0, w - 1.6, h, d - 1.6); b.box(any(), 0, y + h * 0.82, 0, w - 0.2, h * 0.1, d - 0.2); b.box(any(), 0, y + h * 0.92, 0, w + 0.3, h * 0.08, d + 0.3); b.box(any(), 0, y, 0, w - 0.4, h * 0.07, d - 0.4)
      for (const [f, L, off, n] of [[0, w, d / 2, 15 - Math.floor(t * 0.8)], [180, w, d / 2, 15 - Math.floor(t * 0.8)], [90, d, w / 2, 8 - Math.floor(t * 0.4)], [270, d, w / 2, 8 - Math.floor(t * 0.4)]]) b.at(0, y, 0, f, () => {
        if (f % 180 === 0) { b.box(['dark', 0x241c18], 0, h * 0.07, -off + 0.72, w * 0.09, h * 0.6, 0.12); b.pair(w * 0.055, () => b.box(any(), 0, h * 0.07, -off + 0.6, 0.3, h * 0.64, 0.4)) }
        for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * (L - 1.2); if (f % 180 === 0 && Math.abs(x) < w * 0.075) continue
          b.at(x, 0, -off, 0, () => { if (i % 3 === 0) { b.box(any(), 0, h * 0.07, 0.55, 0.32, h * 0.76, 0.5); b.slab(any(), move(round(1.3, h * 0.34, 5), 0, h * 0.99), 0.7, 0.4); person(b, any2(), 0, h * 1.02, 0.1, h * 0.26, any()) } else { person(b, any2(), 0, h * 0.08, 0.35, h * (0.5 + r() * 0.16), any(), r() < 0.35); if (r() < 0.5) b.slab(any(), move(round(0.9, h * 0.62, 5), 0, h * 0.1), 0.12, 0.62) } }) }
      })
      y += h; w -= 2.0; d -= 1.35
    }
    // barrel roof with its row of finials and the great gables
    const L = w + 0.4, R = d * 0.52; b.box(['plaster', 0xcfe0cf], 0, y, 0, L - 1, 1.6, d - 0.6); y += 1.4
    b.skin(['plain', 0x4d8f8a], 1, 18, (u, v) => { const a = v * Math.PI; return [(u - 0.5) * L, y + Math.sin(a) ** 0.8 * R * 1.25, -Math.cos(a) * R * (1 + 0.12 * Math.sin(a))] }, { both: true })
    for (let i = 0; i <= 12; i++) b.at(((i / 12) - 0.5) * L, 0, 0, 90, () => b.slab(any(), Array.from({ length: 15 }, (_, k) => { const a = (k / 14) * Math.PI; return [Math.cos(a) * R * (1.03 + 0.12 * Math.sin(a)), y + Math.sin(a) ** 0.8 * R * 1.29] }), 0.28))
    for (const f of [90, 270]) b.at(0, 0, 0, f, () => { b.slab(any(), move(ogee(R * 2.5, R * 2.1), 0, y - 0.4), 0.7, -L / 2 - 0.2, [move(ogee(R * 1.6, R * 1.35), 0, y)]); b.slab(['plain', 0xc9524a], move(ogee(R * 1.62, R * 1.4), 0, y - 0.02), 0.2, -L / 2 + 0.1); b.ball(['plain', 0xe4c65a], 0, y + R * 0.8, -L / 2 - 0.3, R * 0.42, 12); b.pair(R * 0.12, () => b.ball(['plain', 0xffffff], 0, y + R * 0.95, -L / 2 - 0.3 - R * 0.36, R * 0.09, 8)) })
    for (let i = 0; i < 9; i++) finial(b, ['gold', 0xd9a03a], (i / 8 - 0.5) * L * 0.9, y + R * 1.22, 0, 2.5)
    b.blocks([-9.5, 0, 14, 22], [9.5, 0, 14, 22])
  },

  'qutub-minar'(b) {
    const S = ['sandstone', 0xb9734f], C = ['carved', 0xc48a62], M = ['marble', 0xe9e0d2]; let y = 0
    b.post(['blocks', 0x9a7b5e], 0, 0, 0, 9.5, 9.5, 0.8, 24); y = 0.8
    const store = (h, r0, r1, kind, s) => {
      const n = 24; b.turned(s, 0, y, 0, [[r0 * 0.93, 0], [r1 * 0.93, h]], 48)
      b.ring(n, (k) => { const a = kind === 'mixed' ? k % 2 : kind === 'sharp' ? 1 : kind === 'smooth' ? 2 : 0; if (a === 2) return; b.skin(s, a ? 2 : 6, 1, (u, v) => { const R = r0 + (r1 - r0) * v, half = (R * Math.PI) / n, x = (u * 2 - 1) * half, out = a ? 1 - Math.abs(u * 2 - 1) : Math.sqrt(Math.max(0, 1 - (u * 2 - 1) ** 2)); return [-x, y + h * v, -(R * 0.925 + out * half * 0.95)] }, { flat: !!a }) })
      for (const [f, t] of kind === 'smooth' ? [[0.3, 0.06], [0.6, 0.06]] : [[0.12, 0.05], [0.3, 0.05], [0.48, 0.045], [0.66, 0.045], [0.82, 0.04]]) { const R = r0 + (r1 - r0) * f; b.turned(C, 0, y + h * f, 0, [[R * 0.94, 0], [R * 1.045, 0.1], [R * 1.045, h * t], [R * 0.94, h * t + 0.1]], 48) }
      y += h
      // balcony on honeycomb brackets
      if (kind !== 'last') { const R = r1; for (let i = 0; i < 4; i++) b.turned(C, 0, y - 1.7 + i * 0.42, 0, [[R * 0.9, 0], [R + 0.2 + i * 0.36, 0.05], [R + 0.32 + i * 0.36, 0.42]], 48, { lobes: 24, depth: 0.05 + i * 0.012 }); b.turned(S, 0, y, 0, [[R + 1.55, 0], [R + 1.55, 0.35], [R, 0.35]], 48); b.turned(S, 0, y + 0.35, 0, [[R + 1.45, 0], [R + 1.45, 0.95], [R + 1.3, 0.95], [R + 1.3, 0]], 48) }
    }
    store(28.9, 7.15, 5.1, 'mixed', S); store(15.5, 4.9, 3.95, 'round', S); store(12.5, 3.75, 3.1, 'sharp', S); store(7.2, 2.95, 2.45, 'smooth', M); store(6.6, 2.3, 1.5, 'last', ['sandstone', 0xc58a66])
    b.turned(S, 0, y, 0, [[1.7, 0], [1.7, 0.3], [1.2, 0.5], [0, 0.6]], 24)
    b.at(0, 0.8, -7.2, 0, () => { b.slab(C, pointed(3, 4.8), 0.9, 0, [pointed(1.5, 3.4)]); b.slab(['dark', 0x1f1813], pointed(1.5, 3.4), 0.1, 0.3) })
    b.blocks([0, 0, 8.6])
  },

  'india-gate'(b) {
    const S = ['ashlar', 0xd9b48a], T = ['ashlar', 0xc9a279], D = 11.5, Wd = 27.6
    b.box(['blocks', 0xb0604a], 0, 0, 0, 36, 0.9, 20); b.box(['blocks', 0xb0604a], 0, 0.9, 0, 32, 0.7, 16)
    b.at(0, 1.6, 0, 0, () => {
      b.slab(S, rect(Wd, 27.4), D, 0, [move(round(9.1, 22.6, 16), 0, 0.01)])
      for (const f of [0, 180]) b.at(0, 0, 0, f, () => { b.slab(T, move(round(11.2, 23.9, 16), 0, 0), 0.5, -D / 2 - 0.1, [move(round(9.1, 22.6, 16), 0, 0.01)]); b.pair(9.35, () => { b.box(T, 0, 0, -D / 2 - 0.25, 8, 3.2, 0.9); b.box(T, 0, 15.2, -D / 2 - 0.2, 8.4, 1.1, 0.8); b.slab(T, move(rect(5.4, 9.5), 0, 4.4), 0.24, -D / 2, [move(rect(4.7, 8.8), 0, 4.75)]); b.slab(T, move(Array.from({ length: 24 }, (_, i) => [Math.cos(i * TAU / 24) * 1.4, Math.sin(i * TAU / 24) * 1.4]), 0, 19.4), 0.5, -D / 2); b.slab(['dark', 0xa07f5c], move(Array.from({ length: 24 }, (_, i) => [Math.cos(i * TAU / 24), Math.sin(i * TAU / 24)]), 0, 19.4), 0.54, -D / 2) }) })
      for (const f of [90, 270]) b.at(0, 0, 0, f, () => { b.slab(T, move(round(5.6, 13.2, 12), 0, 0), 0.4, -Wd / 2 - 0.05, [move(round(4.4, 12, 12), 0, 0.01)]); b.slab(['dark', 0x6d5946], round(4.4, 12, 12), 0.1, -Wd / 2 - 0.02); b.box(T, 0, 15.2, -Wd / 2 - 0.2, D + 0.8, 1.1, 0.8); b.slab(['dark', 0x54432f], move(rect(2.4, 4.4), 0, 18), 0.1, -Wd / 2 - 0.02) })
      const cor = (y, o, h) => b.box(T, 0, y, 0, Wd + o * 2, h, D + o * 2)
      cor(26, 0.35, 0.6); cor(27.4, 0.9, 0.7); cor(28.1, 1.5, 0.7); cor(28.8, 1.1, 0.4); b.box(S, 0, 29.2, 0, Wd - 0.4, 5.6, D - 0.4); cor(34.8, 0.5, 0.7)
      b.box(S, 0, 35.5, 0, Wd - 5, 1.6, D - 2); b.box(S, 0, 37.1, 0, Wd - 11, 1.4, D - 3); b.turned(T, 0, 38.5, 0, [[3.6, 0], [3.6, 0.6], [2.6, 0.9], [2.9, 1.7], [0, 1.8]], 24)
      for (const f of [0, 180]) b.at(0, 30.2, 0, f, () => letters(b, ['dark', 0x5b4631], 'INDIA', 2.6, -(D - 0.4) / 2 - 0.05))
    })
    b.blocks([-9.2, 0, 9.4, 12], [9.2, 0, 9.4, 12])
  },

  'gateway-of-india'(b) {
    const S = ['ashlar', 0xc79a5e], T = ['ashlar', 0xb88a50], C = ['carved', 0xbf9258], D = 14.6, w = 25
    b.box(['blocks', 0xb39a78], 0, 0, 0, 47, 0.7, 21); steps(b, ['blocks', 0xb39a78], 0, 0, -13.4, 46, 4, 0.18, 0.7)
    b.at(0, 0.7, 0, 0, () => {
      b.slab(S, rect(15, 20.6), D, 0, [move(pointed(8.4, 15.6, 8, 0.6), 0, 0.01)]); for (const f of [0, 180]) b.at(0, 0, 0, f, () => { b.slab(C, move(rect(12.6, 17.6), 0, 0), 0.4, -D / 2 - 0.1, [move(pointed(8.6, 15.8, 8, 0.6), 0, 0.01)]); b.slab(T, rect(13.6, 18.6), 0.3, -D / 2 - 0.25, [move(rect(12.5, 17.5), 0, 0.01)]) })
      b.pair(15.1, (s) => { b.slab(S, rect(15.2, 13.4), D - 2.4, 0, [move(pointed(5.6, 9.4, 8, 0.6), s * 0.6, 0.01)]); for (const f of [0, 180]) b.at(0, 0, 0, f, () => { b.slab(C, move(rect(8, 11.4), s * (f ? -0.6 : 0.6), 0), 0.3, -D / 2 + 1.15, [move(pointed(5.8, 9.6, 8, 0.6), s * (f ? -0.6 : 0.6), 0.01)]) }); b.box(T, 0, 13.4, 0, 16, 0.5, D - 1.2); b.box(S, 0, 13.9, 0, 15, 1.1, D - 2.6); for (let i = -7; i <= 7; i++) for (const z of [-1, 1]) b.at(i * 1.02, 15, z * (D / 2 - 1.5), 0, () => b.slab(S, ogee(0.9, 1), 0.25)) 
      })
      // four turrets at the middle block
      b.corners(8.1, D / 2 + 0.1, () => { b.turned(S, 0, 0, 0, [[1.55, 0], [1.55, 1], [1.3, 1.3], [1.3, 7], [1.5, 7.2], [1.5, 7.8], [1.25, 8], [1.25, 14.4], [1.5, 14.7], [1.5, 15.2], [1.2, 15.4], [1.2, 21], [1.55, 21.4], [1.55, 21.9]], 16, { flat: true }); chhatri(b, S, 0, 21.9, 0, 1.35, 5.2, { tip: S }) })
      b.box(T, 0, 20.6, 0, 16.4, 0.5, D + 1.2); b.box(S, 0, 21.1, 0, 15, 1.2, D); for (const f of [0, 180]) b.at(0, 0, 0, f, () => { for (let i = -6; i <= 6; i++) b.at(i * 1.02, 22.3, -D / 2 + 0.2, 0, () => b.slab(S, ogee(0.9, 1), 0.25)); for (let i = -3; i <= 3; i++) b.slab(['dark', 0x4a3520], move(ogee(1, 1.5), i * 1.6, 18.3), 0.1, -D / 2 - 0.22 + 0.15) })
      b.turned(S, 0, 21.8, 0, [[6, 0], [6, 1.2], [5.6, 1.4], ...halfDome(5.6, 3.6).map(([r, h]) => [r, h + 1.4])], 32)
    })
    b.blocks([-17, 0, 14, 13], [17, 0, 14, 13], [-6, 0, 4, 15], [6, 0, 4, 15])
  },

  charminar(b) {
    const S = ['plaster', 0xe0d2b4], T = ['plaster', 0xd2c19c], D = ['dark', 0x3d352a], a = 9.95
    b.box(['blocks', 0xa89a80], 0, 0, 0, 30, 0.5, 30)
    b.at(0, 0.5, 0, 0, () => {
      b.ring(4, () => b.at(0, 0, -a, 0, () => {
        b.slab(S, rect(2 * a, 16.6), 2.6, 1.3, [move(pointed(10.9, 13.2, 10, 0.75), 0, 0.01)]); b.slab(T, move(pointed(12.2, 14.4, 10, 0.75), 0, 0), 0.25, -0.05, [move(pointed(10.9, 13.2, 10, 0.75), 0, 0.01)])
        for (const [y, h, n, w] of [[16.6, 4.4, 7, 1.7], [21.4, 2.9, 14, 0.85]]) { b.box(T, 0, y, 0.1, 2 * a + 1.2, 0.45, 2.2); b.slab(S, move(rect(2 * a, h), 0, y + 0.45), 0.6, 0.6, Array.from({ length: n }, (_, i) => move(pointed(w, h * 0.72, 5, 0.8), ((i + 0.5) / n - 0.5) * 2 * a * 0.92, y + 0.75))); b.box(D, 0, y + 0.5, 1.2, 2 * a - 1, h - 0.4, 0.1) }
        b.box(T, 0, 24.7, 0.2, 2 * a + 1, 0.4, 1.8); for (let i = 0; i < 18; i++) b.at(((i + 0.5) / 18 - 0.5) * 2 * a * 0.96, 25.1, 0.2, 0, () => b.slab(S, pointed(1, 1.9, 5), 0.3, 0, [move(pointed(0.55, 1.2, 4), 0, 0.2)]))
        for (let i = 0; i < 9; i++) b.box(T, ((i + 0.5) / 9 - 0.5) * 2 * a * 0.9, 15.6, -0.15, 0.7, 0.8, 0.5)
      }))
      b.box(T, 0, 16, 0, 2 * a - 1, 0.6, 2 * a - 1); b.box(T, 0, 24.4, 0, 2 * a - 1, 0.5, 2 * a - 1)
      b.corners(a, a, () => {
        let y = 0; b.turned(T, 0, 0, 0, [[2.9, 0], [2.9, 0.8], [2.5, 1.2]], 12, { flat: true })
        for (const [h, r0, r1] of [[15.6, 2.45, 2.3], [8.3, 2.3, 2.15], [8, 2.1, 1.9], [7.2, 1.85, 1.65]]) { b.turned(S, 0, y, 0, [[r0, 0], [r1, h]], 12, { flat: true }); y += h; b.turned(T, 0, y - 1, 0, [[r1, 0], [r1 + 0.5, 0.5], [r1 + 1, 1], [r1 + 1, 1.3], [r1, 1.3]], 24, { lobes: 12, depth: 0.04 }); b.ring(12, () => b.at(0, y + 0.3, -(r1 + 0.75), 0, () => b.slab(S, pointed(0.75, 1.15, 4), 0.16, 0, [move(pointed(0.36, 0.7, 3), 0, 0.15)]))) 
          b.ring(12, (k) => k % 2 || b.slab(D, move(pointed(0.55, 1.7, 4), 0, y - h * 0.45), 0.06, -((r0 + r1) / 2) * 0.975)) }
        b.turned(S, 0, y, 0, [[1.5, 0], [1.5, 3], [1.9, 3.3], [1.9, 3.6]], 12, { flat: true }); b.turned(T, 0, y + 3.5, 0, [[1.5, 0], [1.75, 0.35], [1.4, 0.7]], 24, { lobes: 12, depth: 0.16 }); b.turned(S, 0, y + 4, 0, onion(1.75, 3), 24); finial(b, ['gold', 0xc99a45], 0, y + 6.9, 0, 2)
      })
    })
    b.corners(a, a, (x, z) => b.blocks([x * (a - 1), z * (a - 1), 5.5, 5.5]))
  },

  'hawa-mahal'(b) {
    const S = ['plaster', 0xc9705a], P = ['plaster', 0xd88672], L = ['plain', 0xf2ddcf], D = ['dark', 0x4a2a24]
    /** One of the bay windows: half an octagon with lattices, white lines and a curved roof */
    const bay = (x, y, w, h, z, top = true) => b.at(x, y, z, 0, () => {
      const r = w / 2, f = r * 0.9
      b.turned(S, 0, -h * 0.13, 0, [[r * 0.3, 0], [r * 1.02, h * 0.1], [r * 1.05, h * 0.14]], 8, { flat: true, turn: TAU / 16 }); b.post(P, 0, 0, 0, r, r, h * 0.7, 8, TAU / 16)
      for (const a of [-45, 0, 45]) b.at(0, 0, 0, a, () => { const q = f * 0.76; b.slab(L, move(round(q * 0.86, h * 0.56, 5), 0, h * 0.07), 0.05, -r * 0.925, [move(round(q * 0.68, h * 0.5, 5), 0, h * 0.09)]); b.slab(D, move(round(q * 0.68, h * 0.5, 5), 0, h * 0.09), 0.04, -r * 0.92); b.box(S, 0, h * 0.24, -r * 0.94, q * 0.68, h * 0.03, 0.05); b.box(S, 0, h * 0.09, -r * 0.94, q * 0.05, h * 0.42, 0.05); for (const k of [-1, 1]) b.box(S, k * q * 0.17, h * 0.09, -r * 0.94, q * 0.04, h * 0.42, 0.05) })
      b.turned(L, 0, h * 0.68, 0, [[r * 1.02, 0], [r * 1.24, h * 0.02], [r * 1.24, h * 0.05], [r, h * 0.07]], 8, { flat: true, turn: TAU / 16 })
      if (top) { b.turned(P, 0, h * 0.74, 0, halfDome(r * 1.02, h * 0.2, 7), 16); finial(b, 'gold', 0, h * 0.93, 0, h * 0.16) }
    })
    const w = 46
    b.box(S, 0, 0, 3, w, 6.6, 8); b.box(L, 0, 6.5, -1.1, w + 0.3, 0.12, 0.3); b.box(P, 0, 6.6, 3, w, 0.3, 8.2)
    for (let i = 0; i < 11; i++) { const x = (i - 5) * 4.15; b.slab(i === 5 ? L : P, move(pointed(2.8, 4.3), x, 0.4), 0.14, -1.08, [move(pointed(2.4, 3.9), x, 0.4)]); b.slab(D, move(pointed(2.4, 3.9), x, 0.4), 0.05, -1.03) }
    // five storeys: the wall steps in like a crown
    const rows = [[6.9, 3.6, 13, 3.42], [10.6, 3.5, 13, 3.42], [14.2, 3.2, 9, 3.3], [17.4, 2.9, 7, 3.0], [20.3, 2.6, 3, 2.9]]
    rows.forEach(([y, h, n, p], t) => { const W2 = n * p + 0.6; b.box(S, 0, y, 1.4 + t * 0.35, W2, h, 4.6 - t * 0.7); b.box(L, 0, y + h - 0.18, -0.92 + t * 0.35, W2 + 0.2, 0.1, 0.3); for (let i = 0; i < n; i++) bay((i - (n - 1) / 2) * p, y + 0.35, p * 0.8, h * 1.02, -0.9 + t * 0.35, true)
      if (t > 1) b.pair(W2 / 2 + 0.75, () => { b.box(S, 0, y - 0.05, 0.8 + t * 0.3, 1.5, 1.4, 1.5); chhatri(b, P, 0, y + 1.3, 0.8 + t * 0.3, 0.85, 3, { tip: 'gold' }) }) })
    for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) b.at(x, 22.6, 1.4, 0, () => { b.box(S, 0, 0, 0, 1.8, 1.1, 1.8); chhatri(b, P, 0, 1, 0, 1, x ? 3.1 : 3.8, { tip: 'gold' }) })
    b.blocks([0, 3, 46, 8.4])
  },

  'lotus-temple'(b) {
    const S = ['marble', 0xf3f1ec], G = ['glass', 0x55707a]
    b.post(['blocks', 0xb98a72], 0, 0, 0, 52, 50, 1.6, 9, TAU / 18); b.post(['blocks', 0xc9b8a4], 0, 1.6, 0, 40, 39, 1.2, 36)
    b.ring(9, () => b.box(['smooth', 0x6fb3c9], 0, 1.65, -45, 17, 0.06, 6), 20)
    /** Half of a petal, mirrored for the other half: a shell with a crease down its middle */
    const petal = (r0, h, half, belly, tip, y = 2.8, thick = 0.5, up = 0) => { for (const s of [-1, 1]) for (const o of [0, -thick]) b.skin(S, 7, 16, (u, v) => { const e = Math.sin(v * Math.PI * 0.5), open = Math.max(0, 1 - v) ** 0.72 * (1 + 0.9 * v), out = r0 + belly * Math.sin(v * Math.PI * 0.72) + (tip - r0) * v ** 1.6, x = s * u * half * open * (0.72 + 0.5 * Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.55)); const back = u ** 1.5 * half * open * 0.62; return [x, y + h * ((0.12 + up) * v + (0.88 - up) * e ** 1.15) , -(out - back + o)] }, { both: true }) }
    b.ring(9, () => petal(31, 13, 9.6, 2, 42)); b.ring(9, () => petal(20.5, 25, 10.4, 5, 17.5, 2.8, 0.5, 0.55), 20); b.ring(9, () => petal(14.5, 31.6, 8.4, 4.4, 6.5, 2.8, 0.5, 0.5))
    b.turned(G, 0, 2.8, 0, [[19.5, 0], [19, 7], [14.6, 14], [10.5, 20], [6, 26], [2.4, 29]], 36); b.ring(9, () => { b.box(['dark', 0x2f3a3f], 0, 2.8, -28, 7, 3.4, 0.4) }, 20)
    b.blocks([0, 0, 33])
  },
}

/** Bulging dome that draws in again at the foot, as on the great mausoleums */
function dome(r, neck, h) { return Array.from({ length: 36 }, (_, i) => { const t = i / 35; if (t < 0.3) return [neck + (r - neck) * Math.sin((t / 0.3) * Math.PI * 0.5), t * h]; const q = (t - 0.3) / 0.7; return [Math.max(0.05, r * (1 - q ** 2.05) ** 0.6 * (1 - 0.1 * q ** 3)), t * h] }) }
/** Small standing or dancing figure for temple towers */
export function person(b, s, x, y, z, h, dress = s, dance = false) {
  b.at(x, y, z, 0, () => {
    b.post(dress, 0, 0, 0, h * 0.11, h * 0.08, h * 0.46, 6); b.post(s, 0, h * 0.44, 0, h * 0.07, h * 0.115, h * 0.3, 6); b.ball(s, 0, h * 0.83, 0, h * 0.075, 6); b.post(dress, 0, h * 0.87, 0, h * 0.075, h * 0.02, h * 0.15, 6)
    for (const k of [-1, 1]) if (dance) { b.beam(s, [k * h * 0.11, h * 0.7, 0], [k * h * 0.27, h * 0.66, -h * 0.03], h * 0.05); b.beam(s, [k * h * 0.27, h * 0.66, -h * 0.03], [k * h * 0.25, h * 0.9, 0], h * 0.045) } else { b.beam(s, [k * h * 0.12, h * 0.7, 0], [k * h * 0.18, h * 0.5, -h * 0.02], h * 0.05); b.beam(s, [k * h * 0.18, h * 0.5, -h * 0.02], [k * h * 0.08, h * 0.44, -h * 0.12], h * 0.045) }
  })
}
/** Plain capital letters out of bars, for inscriptions */
export function letters(b, s, text, h, z) {
  const G = { I: [[0, 0, 0, 1]], N: [[-0.3, 0, -0.3, 1], [-0.3, 1, 0.3, 0], [0.3, 0, 0.3, 1]], D: [[-0.3, 0, -0.3, 1], [-0.3, 1, 0.1, 1], [0.1, 1, 0.32, 0.75], [0.32, 0.75, 0.32, 0.25], [0.32, 0.25, 0.1, 0], [0.1, 0, -0.3, 0]], A: [[-0.35, 0, 0, 1], [0, 1, 0.35, 0], [-0.2, 0.35, 0.2, 0.35]] }
  ;[...text].forEach((c, i) => { const x = -(i - (text.length - 1) / 2) * h * 1.05; for (const [a, p, q, r] of G[c] ?? []) b.beam(s, [x - a * h, p * h, z], [x - q * h, r * h, z], h * 0.13, 0.08) })
}
