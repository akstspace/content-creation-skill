import { TAU, bone, brick, carve, column, egg, finial, halfDome, melt, move, pointed, rect, rng, round, steps } from './build.mjs'
const clamp = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a + (b - a) * t

/** Pyramid in courses, with broken edges. `cap` keeps smooth casing above that share of the height. */
function pyramid(b, w, h, course, seed, cap = 1) {
  const S = ['pyramid', 0xd9bd8c], r = rng(seed), n = Math.round(h / course), H = h / n, top = 1 - (138.5 / 146.6) * (cap < 1 ? 0 : 1)
  for (let i = 0; i < n; i++) {
    const t = i / n, q = w * (1 - t * (1 - (cap < 1 ? 0 : 0.05))); if (t > cap) break
    b.at((r() - 0.5) * 0.5, i * H, (r() - 0.5) * 0.5, (r() - 0.5) * 0.35, () => b.box(S, 0, 0, 0, q, H * 1.01, q))
    // loose and missing blocks along the edges make the line uneven
    b.ring(4, () => { const m = Math.round(q / 16); for (let k = 0; k < m; k++) if (r() < 0.8) b.box(S, (r() - 0.5) * q * 0.98, 0, -q / 2 - 0.1, 1.2 + r() * 3.4, H * (0.5 + r() * 0.5), 0.9 + r() * 1.1) })
  }
  if (cap < 1) b.taper(['ashlar', 0xe2cda2], 0, n * H * cap, 0, w * (1 - cap) * 1.025, w * (1 - cap) * 1.025, 0.3, 0.3, h * (1 - cap))
}

export default {
  'great-pyramid'(b) {
    pyramid(b, 230.3, 138.5, 1.75, 4)
    // entrance on the north side, the three small pyramids of the queens on the east
    b.at(-7.3, 16, -101.5, 0, () => { b.box(['dark', 0x3a2e1e], 0, 0, -1.4, 2.2, 3.2, 3); for (const s of [-1, 1]) b.beam(['blocks', 0xd6bd90], [s * 4.6, 2.6, -1.6], [0, 7, -1.6], 1.5, 3); for (const s of [-1, 1]) b.beam(['blocks', 0xd6bd90], [s * 3.2, 2.2, -2.2], [0, 5.2, -2.2], 1.1, 2) })
    for (const [i, z] of [-34, 16, 66].entries()) b.at(152, 0, z, 0, () => pyramid(b, 46, 20 - i * 3, 1.5, 20 + i))
    b.blocks([0, 0, 230, 230], [152, 16, 46, 146])
  },
  'pyramid-of-khafre'(b) { pyramid(b, 215.3, 136.4, 1.8, 9, 0.78); b.blocks([0, 0, 215, 215]) },

  'great-sphinx'(b) {
    // Head to -z. 73 m long, 20 m high, the body worn into layers, the paws faced with small blocks.
    const S = ['rose', 0xd2b283], wear = (y) => 0.32 * Math.sin(y * 2.4) + 0.2 * Math.sin(y * 5.1 + 1)
    b.box(['pyramid', 0xcdb488], 0, -0.4, 2, 30, 0.5, 82)
    b.clay(S, (x, y, z) => {
      const ax = Math.abs(x), k = wear(y) * clamp((11.5 - y) / 2)
      let d = egg(x, y, z, [0, 5.4, 9], [7.2 + k, 6.9, 26]); d = melt(d, brick(x, y, z, [0, 3.2, 8], [6 + k, 4.2, 25], 2.5), 2); d = melt(d, bone(ax, y, z, [6.4, 1.8, 14], [7.4, 1.8, 30], 3.6 + k, 3.4), 2); d = melt(d, bone(ax, y, z, [6.2, 6, 26], [5.4, 3, 32], 4.6 + k, 3), 2.4)
      d = melt(d, bone(x, y, z, [0, 5, -12], [0, 11.5, -17], 6.4 + k, 4.7), 2.5); d = melt(d, brick(ax, y, z, [4.6, 1.4, -29], [1.9, 1.7, 13.5], 1.3), 1.4); d = carve(d, brick(x, y, z, [0, 3, -34], [2, 6, 14], 0.4), 0.8)
      return Math.max(d, -y - 0.6) }, [-13, -1, -44], [13, 14.6, 38], 0.62)
    // the head on its own, finer
    b.clay(['rose', 0xd8bb8e], (x, y, z) => {
      const ax = Math.abs(x), Z = z + 19; let d = egg(x, y, Z, [0, 15.6, -0.6], [2.45, 3.4, 2.7]); d = melt(d, bone(x, y, Z, [0, 10, 1.2], [0, 13.8, 0.2], 3.1, 2.4), 1)
      // the striped headcloth, flaring behind the ears
      const f = clamp((18.4 - y) / 7.4), cloth = brick(ax, y, Z, [0, 14.6, 1.5], [2.5 + 2.6 * Math.sin(f * 1.7), 3.8, 1.9 + f * 0.4], 1.1) + 0.06 * Math.sin(y * 9); d = melt(d, cloth, 0.35); d = melt(d, egg(x, y, Z, [0, 17.4, 0.8], [3, 2, 3.2]), 0.5)
      d = melt(d, egg(ax, y, Z, [3.15, 15.4, 0.2], [0.35, 0.85, 0.55]), 0.2); d = carve(d, egg(ax, y, Z, [1.02, 15.9, -3.35], [0.7, 0.36, 0.5]), 0.2); d = melt(d, egg(ax, y, Z, [1.02, 15.85, -2.75], [0.5, 0.24, 0.3]), 0.08); d = melt(d, bone(ax, y, Z, [0.45, 16.5, -3.05], [1.8, 16.45, -2.5], 0.14, 0.1), 0.15)
      d = melt(d, brick(x, y, Z, [0, 15.1, -3.1], [0.5, 0.55, 0.12], 0.1), 0.25); d = melt(d, bone(ax, y, Z, [0, 13.85, -3], [0.95, 13.8, -2.72], 0.2, 0.12), 0.12); return carve(d, brick(x, y, Z, [0, 13.86, -3.3], [0.85, 0.035, 0.3], 0.02), 0.06) }, [-6.2, 9.6, -24], [6.2, 19.9, -14], 0.2)
    b.box(['granite', 0x9a6f5e], 0, 0, -25.5, 1.9, 3.6, 0.6)
    b.blocks([0, 6, 19, 62], [0, -32, 14, 22])
  },

  'chichen-itza-pyramid'(b) {
    const S = ['maya', 0xb5ad98], D = ['dark', 0x2c2822], T = 9, h = 24 / T, w0 = 55.3
    for (let i = 0; i < T; i++) { const w = w0 - i * 4.25; b.taper(S, 0, i * h, 0, w, w, w - 1.5, w - 1.5, h); b.box(S, 0, (i + 1) * h - 0.3, 0, w - 1.2, 0.3, w - 1.2)
      // sunk panels on every terrace
      b.ring(4, () => { for (const s of [-1, 1]) { const a = 6, e = w / 2 - 1.4, n = Math.max(2, Math.round((e - a) / 3.6)); for (let k = 0; k < n; k++) { const x = s * (a + ((k + 0.5) / n) * (e - a)); b.tilt(x, i * h + 0.75, -w / 2 + 0.02, [15.5, 0, 0], () => b.box(['maya', 0xc4bca8], 0, 0, 0, ((e - a) / n) * 0.66, h * 0.56, 0.3)) } } }) }
    b.ring(4, (k) => { const n = 60, rise = 24 / n, run = 20.6 / n, z0 = -w0 / 2 - 2.6; for (let i = 0; i < n; i++) b.box(S, 0, 0, z0 + (i + 0.5) * run + ((n - i) * run) / 2, 8.8, (i + 1) * rise, (n - i) * run); b.pair(5, () => { b.beam(S, [0, 0.4, z0 - 0.6], [0, 24.5, z0 + 20.6], 1.1, 1.5); if (k === 0) b.at(0, 0, z0 - 1.6, 0, () => b.clay(S, (x, y, z) => { let d = brick(x, y, z, [0, 0.75, 0], [0.6, 0.7, 1.3], 0.25); d = carve(d, brick(x, y, z, [0, 0.72, -1.2], [0.8, 0.16, 0.9], 0.08), 0.1); d = melt(d, egg(Math.abs(x), y, z, [0.42, 1.35, -0.1], [0.24, 0.24, 0.3]), 0.1); return melt(d, bone(x, y, z, [0, 1.35, -1.1], [0, 1.6, -0.7], 0.2, 0.15), 0.15) }, [-1, -0.1, -1.7], [1, 2, 1.6], 0.085)) }) })
    b.at(0, 24, 0, 0, () => { b.box(S, 0, 0, 0, 16.4, 0.4, 16.4); b.box(S, 0, 0.4, 0.4, 13.2, 5.6, 13.8); b.ring(4, () => { b.box(S, 0, 3.9, -6.75, 14.2, 0.4, 0.9); b.box(S, 0, 5.4, -6.75, 14.2, 0.5, 0.9); b.box(D, 0, 0.4, -6.62, 1.6, 2.7, 0.1); for (const x of [-4.4, 0, 4.4]) b.box(['maya', 0xc4bca8], x, 4.4, -6.7, 1.8, 0.8, 0.5) }); b.box(D, 0, 0.4, -6.6, 5.6, 2.9, 0.2); b.pair(1, () => b.post(S, 0, 0.4, -6.9, 0.42, 0.42, 2.9, 10)); for (let i = 0; i < 9; i++) b.box(S, (i - 4) * 1.5, 6, -6.2, 0.7, 0.9, 0.5) })
    b.blocks([0, 0, 58, 58])
  },

  'statue-of-liberty'(b) {
    const G = ['patina', 0x7fb29f], S = ['ashlar', 0xc9b797], R = ['granite', 0xb8a68a], F = ['gold', 0xf0b437], D = ['dark', 0x4a4238]
    // star-shaped fort, then the pedestal: 47 m from the ground to the feet
    const star = (r0, r1) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, r = i % 2 ? r1 : r0; return [Math.sin(a) * r, -Math.cos(a) * r] }).reverse()
    b.floor(R, star(47, 34), 0, 7.6); b.floor(S, star(48, 34.8), 7.6, 0.7); b.box(R, 0, 8.3, 0, 30, 6, 30); b.box(S, 0, 14.3, 0, 31, 0.8, 31); b.taper(R, 0, 15.1, 0, 21, 21, 19, 19, 5.4); b.box(S, 0, 20.5, 0, 20.6, 1.2, 20.6); b.taper(R, 0, 21.7, 0, 17.6, 17.6, 14, 14, 20)
    b.ring(4, () => { b.slab(S, move(rect(11.4, 10.5), 0, 25.4), 1.2, -8.1, [-3.4, 0, 3.4].map((x) => move(rect(2.5, 7.8), x, 26.4))); b.box(D, 0, 26, -7.7, 10.6, 8.6, 0.1); b.slab(['ashlar', 0xbfae90], move([[-1.5, 0], [1.5, 0], [0, 1]], 0, 37), 0.4, -7.6); for (let i = -2; i <= 2; i++) b.slab(S, move(Array.from({ length: 18 }, (_, k) => [Math.cos((k / 18) * TAU) * 0.85, Math.sin((k / 18) * TAU) * 0.85]), i * 3.2, 23.4), 0.3, -8.7 + Math.abs(0)) })
    b.box(S, 0, 41.7, 0, 16.4, 1, 16.4); b.box(S, 0, 42.7, 0, 17.6, 0.7, 17.6); b.box(R, 0, 43.4, 0, 14, 2.4, 14); b.box(S, 0, 45.8, 0, 13, 1.2, 13)
    b.at(0, 47, 0, 0, () => {
      // 34 m from heel to head; arm and torch reach 46 m. She faces -z, right arm up at +x.. seen from the front it is on the left.
      const f = (y) => 0.17 * Math.sin(y)
      b.clay(G, (x, y, z) => {
        const a = Math.atan2(x, -z), up = clamp(y / 24), pleat = (0.34 * (1 - up) + 0.16) * Math.abs(Math.sin(a * 7 + 0.35 * Math.sin(y * 0.35))) ** 0.7
        let d = bone(x, y, z, [0, 0, 0.4], [0, 13, 0.2], 4.7, 3.7) - pleat; d = Math.max(d, -y); d = melt(d, bone(x, y, z, [0.1, 12, 0.2], [0.1, 22.4, 0], 3.6, 3.05) - pleat * 0.6, 1.4); d = melt(d, brick(x, y, z, [0, 24.4, 0.1], [3, 1.5, 1.4], 1.3), 1.4)
        // cloth thrown over the left shoulder and falling to the right knee
        const s = clamp((25.5 - y) / 14), cx = mix(-3, 3.2, s); d = melt(d, bone(x, y, z, [-3, 25, -1], [3.1, 13, -2.6], 1.15, 1.4) - 0.16 * Math.abs(Math.sin((x + y) * 1.5)), 0.7); d = melt(d, bone(x, y, z, [-3.4, 24.6, 0.6], [-3.9, 9, 0.6], 1.3, 1.5) - 0.2 * Math.abs(Math.sin(a * 11)), 0.9)
        d = melt(d, bone(x, y, z, [1.6, 1.2, -3.4], [1.7, 9.5, -2.6], 1.2, 1.5), 1.6)
        // left arm holds the tablet
        d = melt(d, bone(x, y, z, [-3.5, 24.4, 0], [-5, 18.6, -0.6], 1.25, 1.1), 0.7); d = melt(d, bone(x, y, z, [-5, 18.6, -0.6], [-3.4, 17.3, -3.6], 1.05, 0.7), 0.5)
        // right arm up with the torch
        d = melt(d, bone(x, y, z, [3.2, 24.8, 0], [4.5, 30.6, -0.2], 1.45, 1.05), 0.8); d = melt(d, bone(x, y, z, [3.4, 23.6, 0.1], [4.1, 27.4, 0.3], 1.9, 1.1) - 0.15 * Math.abs(Math.sin(y * 1.9 + x)), 0.7); d = melt(d, bone(x, y, z, [4.5, 30.6, -0.2], [4.9, 36.6, -0.5], 0.95, 0.6), 0.4)
        d = melt(d, bone(x, y, z, [0, 24.6, 0], [0, 28.4, -0.3], 1.3, 1.1), 0.7)
        return d }, [-7.2, -0.3, -6], [7, 37.6, 6.2], 0.33)
      // head
      b.clay(G, (x, y, z) => {
        const ax = Math.abs(x); let d = egg(x, y, z, [0, 30.3, -0.3], [1.5, 2.15, 1.75]); d = melt(d, egg(x, y, z, [0, 28.85, -1.05], [0.75, 0.6, 0.75]), 0.5); d = melt(d, bone(x, y, z, [0, 26.8, 0.1], [0, 28.6, 0], 1.12, 1.05), 0.5)
        // hair, parted in the middle and tied behind
        const hair = egg(x, y, z, [0, 30.9, 0.35], [1.85, 1.85, 1.95]) + 0.07 * Math.sin(y * 7 + ax * 5); d = melt(d, Math.max(hair, -(z + 1.05 + ax * 0.32) * 0.8 + (y > 31.7 ? -2 : 0)), 0.12); d = melt(d, egg(x, y, z, [0, 30, 2.1], [0.9, 0.95, 0.75]), 0.3)
        d = carve(d, egg(ax, y, z, [0.62, 30.4, -2.05], [0.46, 0.26, 0.3]), 0.12); d = melt(d, egg(ax, y, z, [0.62, 30.36, -1.6], [0.3, 0.16, 0.2]), 0.04); d = melt(d, bone(x, y, z, [0, 30.6, -1.95], [0, 29.75, -2.32], 0.15, 0.21), 0.12); d = melt(d, bone(ax, y, z, [0.2, 30.85, -1.93], [1.05, 30.8, -1.55], 0.1, 0.07), 0.12)
        d = melt(d, bone(ax, y, z, [0, 29.18, -1.98], [0.42, 29.2, -1.82], 0.12, 0.06), 0.07); d = melt(d, bone(ax, y, z, [0, 29, -1.95], [0.32, 29.03, -1.84], 0.11, 0.06), 0.06); return d }, [-2.3, 26.4, -2.9], [2.3, 33.2, 3.2], 0.095)
      // crown with seven rays
      b.at(0, 31.9, 0, 0, () => { b.tilt(0, 0, 0.1, [-8, 0, 0], () => { b.turned(G, 0, 0, 0, [[1.72, 0], [1.98, 0.15], [2.12, 1], [1.95, 1.2], [1.7, 1.1]], 40); b.ring(25, (k) => { if (k < 7 || k > 18) b.box(D, 0, 0.42, -2.06, 0.26, 0.4, 0.1) }) 
        for (let i = 0; i < 7; i++) { const e = ((i - 3) * 27 * Math.PI) / 180, c = [Math.sin(e), Math.cos(e)]; b.beam(G, [c[0] * 1.7, 0.7 + c[1] * 0.2, -0.75], [c[0] * 4.6, 1 + c[1] * 3.6, -1.35], 0.34, 0.12); b.beam(G, [c[0] * 1.7, 0.7 + c[1] * 0.2, -0.75], [c[0] * 3.4, 0.9 + c[1] * 2.3, -1.1], 0.5, 0.14) } }) })
      // tablet and torch
      b.tilt(-4.7, 20.4, -2.7, [-14, 20, 12], () => { b.box(G, 0, -3.6, 0, 4.1, 7.2, 0.6); b.box(G, 0, -3.8, 0, 4.5, 0.4, 0.8); b.box(G, 0, 3.4, 0, 4.5, 0.4, 0.8) })
      b.at(4.95, 36.6, -0.5, 0, () => { b.turned(G, 0, -1.5, 0, [[0.28, 0], [0.5, 0.6], [0.4, 1], [0.62, 2.3], [0.9, 2.9], [1.75, 3.3], [1.8, 3.6], [1.2, 3.6], [1, 4.6], [1.25, 5]], 20); b.turned(G, 0, 2.1, 0, [[1.72, 0], [1.72, 0.7], [1.66, 0.7], [1.66, 0]], 20); b.at(0, 3.2, 0, 0, () => b.clay(F, (x, y, z) => { const t = clamp((y - 0) / 3.4); return Math.hypot(x - 0.18 * Math.sin(y * 2.2), z) - 1.05 * Math.sin(Math.PI * (0.22 + 0.78 * t)) ** 0.8 - 0.09 * Math.sin(Math.atan2(z, x) * 5 + y * 3) + (y < 0 ? 1 : 0) }, [-1.5, -0.1, -1.5], [1.5, 3.6, 1.5], 0.12)) }, 1)
    })
    b.blocks([0, 0, 40])
  },

  'christ-the-redeemer'(b) {
    const S = ['plaster', 0xd9d6cb], G = ['granite', 0x6c6a66]
    b.post(['rock', 0x8d877b], 0, 0, 0, 15, 14.4, 1, 24); b.taper(G, 0, 1, 0, 9.4, 9.4, 7.6, 7.6, 7.2); b.box(['ashlar', 0xb9b2a2], 0, 8.2, 0, 8.4, 0.6, 8.4); b.ring(4, () => b.slab(['dark', 0x2b2927], move(round(1.6, 3, 8), 0, 1.2), 0.1, -4.62)); b.ring(24, () => { b.box('metal', 0, 2, -13.8, 0.08, 1.1, 0.08) }); b.turned('metal', 0, 3, 0, [[13.77, 0], [13.83, 0], [13.83, 0.06], [13.77, 0.06]], 48)
    b.at(0, 8.8, 0, 0, () => {
      b.clay(S, (x, y, z) => {
        const ax = Math.abs(x), a = Math.atan2(x, -z), t = clamp(y / 21), pl = 0.17 * (1 - t * 0.5) * Math.abs(Math.sin(a * 6 + 0.4 * Math.sin(y * 0.3))) ** 0.8
        let d = brick(x, y, z, [0, 10, 0], [mix(2.75, 2.35, t), 11, mix(2.15, 1.55, t)], 1.4) - pl; d = Math.max(d, -y); d = melt(d, brick(x, y, z, [0, 22.2, 0], [2.7, 2, 1.45], 1.2), 0.9)
        // arms with wide sleeves that hang down
        const s = clamp((ax - 2) / 10), top = 23.3 - s * 0.5, low = 18.8 + s * 2.2; d = melt(d, brick(ax, y, z, [6.6, (top + low) / 2, 0], [5.2, (top - low) / 2, mix(1.35, 0.95, s)], 0.6) - 0.11 * Math.abs(Math.sin(ax * 1.3)), 0.7); d = melt(d, bone(ax, y, z, [11, 22.3, -0.1], [12.7, 22.2, -0.2], 0.62, 0.48), 0.15)
        d = melt(d, bone(x, y, z, [-1.2, 23.6, -1.4], [1.6, 11.6, -2.2], 0.42, 0.5), 0.45); d = melt(d, bone(x, y, z, [1.3, 23.4, -1.3], [0.6, 14, -2], 0.3, 0.36), 0.4); return melt(d, bone(x, y, z, [0, 23.6, 0], [0, 26, -0.2], 1.05, 0.95), 0.5) }, [-13.8, -0.2, -3.2], [13.8, 26.4, 3.2], 0.3)
      b.clay(S, (x, y, z) => { const ax = Math.abs(x); let d = egg(x, y, z, [0, 27.5, -0.45], [1.12, 1.55, 1.25]); d = melt(d, bone(x, y, z, [0, 25, 0], [0, 26.6, -0.1], 0.95, 0.85), 0.3); const hair = egg(x, y, z, [0, 27.7, 0.05], [1.45, 1.62, 1.45]) + 0.04 * Math.sin(y * 9 + ax * 4); d = melt(d, Math.max(hair, -(z + 0.62 + ax * 0.35)), 0.1); d = melt(d, Math.max(bone(ax, y, z, [0.95, 27.4, 0.3], [1.05, 25, 0.2], 0.55, 0.5), -(z + 0.55)), 0.2); d = melt(d, egg(x, y, z, [0, 26.3, -1.05], [0.55, 0.75, 0.5]), 0.25); d = carve(d, egg(ax, y, z, [0.45, 27.6, -1.72], [0.32, 0.19, 0.24]), 0.08); d = melt(d, bone(x, y, z, [0, 27.75, -1.62], [0, 27.1, -1.88], 0.1, 0.15), 0.08); return melt(d, bone(ax, y, z, [0.14, 27.92, -1.6], [0.8, 27.88, -1.35], 0.08, 0.05), 0.08) }, [-2, 24.6, -2.2], [2, 29.7, 1.9], 0.085)
      b.pair(13, (s) => { for (let i = 0; i < 4; i++) b.beam(S, [-s * 0.4 * 1, 22.4 - i * 0.24, -0.2], [s * (0.95 - Math.abs(i - 1) * 0.1), 22.3 - i * 0.26, -0.25], 0.2, 0.22, 6); b.beam(S, [-s * 0.4, 22.5, -0.3], [s * 0.2, 23, -0.6], 0.2, 0.2, 6) })
    })
    b.blocks([0, 0, 10, 10])
  },

  'golden-gate-bridge'(b) {
    const O = ['plain', 0xc0442c], R = ['plain', 0x4b4c4d], C = ['concrete', 0xb0a898], span = 1280, side = 343, deck = 67, H = 227, w = 13.7, L = span / 2
    // along x; y = 0 is the water. Towers in the style of the thirties, stepped and ribbed
    b.pair(L, (s) => {
      b.post(C, 0, -4, 0, 28, 26, 14, 20); b.at(0, 0, 0, 0, () => { for (const z of [-w, w]) { const seg = [[10, 67, 10, 9.4], [67, 112, 9.4, 8.6], [112, 152, 8.6, 7.8], [152, 189, 7.8, 7], [189, H, 7, 6.2]]; for (const [y0, y1, a, c] of seg) { b.box(O, 0, y0, z, a * 1.05, y1 - y0, c * 0.78); for (const k of [-1, 0, 1]) { b.box(O, k * a * 0.32, y0, z, a * 0.2, y1 - y0 - 2, c * 0.78 + 0.8) } b.box(O, 0, y1 - 1.6, z, a * 1.12, 1.6, c * 0.9) } b.box(O, 0, H, z, 7, 2.6, 5.4) }
        for (const [y, h] of [[112, 9], [152, 8.4], [189, 7.8], [220, 7.4]]) { b.box(O, 0, y - h, 0, 6.4, h, w * 2 - 5); for (const k of [-1, 1]) for (let i = 0; i < 9; i++) b.box(O, k * 3.4, y - h + 0.8, (i / 8 - 0.5) * (w * 2 - 8), 0.5, h - 1.6, 1.2); for (const q of [-1, 1]) b.slab(O, [[0, 0], [4, 0], [0, -5]], 5.4) } for (const [a, c] of [[14, 38], [38, 62]]) { b.beam(O, [0, a, -w], [0, c, w], 2.6, 4); b.beam(O, [0, a, w], [0, c, -w], 2.6, 4) } b.box(O, 0, 36.6, 0, 4, 2.8, w * 2 - 4) })
    })
    const y = (x) => { const a = Math.abs(x); return a <= L ? deck + 3 + (H - deck - 3) * (a / L) ** 2 : H - (H - deck - 4) * ((a - L) / side) - 14 * Math.sin(((a - L) / side) * Math.PI) }, E = L + side, step = 15.24, dy = (x) => deck - 5 * (x / E) ** 2
    for (const z of [-w, w]) {
      const pts = []; for (let x = -E; x <= E + 0.1; x += E / 64) pts.push([x, y(x), z]); b.bar(O, pts, 0.7, 8)
      for (let x = -E + step; x < E; x += step) { if (Math.abs(Math.abs(x) - L) < 6) continue; if (y(x) > dy(x) + 1) b.beam(O, [x, dy(x), z], [x, y(x), z], 0.34); }
      for (let x = -E; x < E - 1; x += step) { const x1 = x + step, h = 7.6; b.beam(O, [x, dy(x), z], [x1, dy(x1), z], 0.9, 1.1); b.beam(O, [x, dy(x) - h, z], [x1, dy(x1) - h, z], 0.9, 0.9); b.beam(O, [x, dy(x), z], [x + step / 2, dy(x) - h, z], 0.6); b.beam(O, [x + step / 2, dy(x) - h, z], [x1, dy(x1), z], 0.6); b.beam(O, [x, dy(x), z], [x, dy(x) - h, z], 0.5); b.beam(O, [x, dy(x) + 2, z * 1.02], [x1, dy(x1) + 2, z * 1.02], 0.16); b.beam(O, [x, dy(x), z * 1.02], [x, dy(x) + 2, z * 1.02], 0.2) } }
    for (let x = -E; x < E - 1; x += step * 2) { const x1 = Math.min(E, x + step * 2); b.beam(R, [x, dy(x) + 0.4, 0], [x1, dy(x1) + 0.4, 0], 0.7, w * 2 - 0.6); b.beam(O, [x, dy(x) - 7.6, -w], [x1, dy(x1) - 7.6, w], 0.5); b.beam(['plain', 0xe8c84a], [x + 4, dy(x) + 0.8, 0], [x + 20, dy(x) + 0.8, 0], 0.06, 0.3) }
    b.pair(E + 12, () => { b.box(C, 0, -4, 0, 26, deck + 2, 34) })
    b.blocks([-L, 0, 24, 36], [L, 0, 24, 36])
  },

  'sydney-opera-house'(b) {
    const T = ['glazed', 0xf4efe2], P = ['granite', 0xc99c80], G = ['glass', 0x6b4e3a], C = ['concrete', 0xc8bfae]
    // harbour end to -z, the great stairs to +z
    b.floor(P, [[-46, 92], [46, 92], [58, 40], [58, -30], [44, -80], [20, -92], [-20, -92], [-44, -80], [-58, -30], [-58, 40]].reverse(), 0, 5); b.floor(P, [[-42, 62], [42, 62], [50, 30], [50, -34], [38, -66], [-38, -66], [-50, -34], [-50, 30]].reverse(), 5, 6.4); steps(b, P, 0, 0, 0, 0.01, 1, 0.01, 0.01); b.at(0, 0, 0, 180, () => steps(b, P, 0, 5, -91, 78, 30, 0.21, 0.95)); for (let i = 0; i < 26; i++) b.pair(50.2, () => b.box(['dark', 0x3a3230], 0, 7.4, -30 + i * 2.4, 0.3, 2, 1.6))
    /** One vault: two pieces of the same sphere that meet in a ridge. It opens towards -z and stands on two feet. */
    const shell = (z, w, h, len, y = 11.4) => { const Rr = 75
      // ridge from the back foot up to the tip in front
      const ridge = (v) => { const a = v * 1.28; return [0, y + h * Math.sin(a) / Math.sin(1.28), z + len * 0.42 - len * (1 - Math.cos(a * 0.98)) * 1.42] }
      for (const s of [-1, 1]) for (const o of [0, 1]) b.skin(o ? C : T, 14, 16, (u, v) => { const p = ridge(v), foot = [s * w * 0.5, y, z - len * 0.14], q = [mix(p[0], foot[0], u), mix(p[1], foot[1], u), mix(p[2], foot[2], u)], span = Math.hypot(p[1] - y, w * 0.5), bulge = Math.sin(u * Math.PI) * span * 0.2 - o * 0.9 * Math.sin(Math.min(1, u * 6) * 1.57), nx = s * (p[1] - y + 2), ny = w * 0.5, l = Math.hypot(nx, ny); return [q[0] + (nx / l) * bulge, q[1] + (ny / l) * bulge, q[2]] }, { both: true })
      for (const s of [-1, 1]) b.bar(C, Array.from({ length: 13 }, (_, i) => { const u = i / 12, p = ridge(1), foot = [s * w * 0.5, y, z - len * 0.14], span = Math.hypot(p[1] - y, w * 0.5), bulge = Math.sin(u * Math.PI) * span * 0.2, nx = s * (p[1] - y + 2), ny = w * 0.5, l = Math.hypot(nx, ny); return [mix(p[0], foot[0], u) + (nx / l) * bulge, mix(p[1], foot[1], u) + (ny / l) * bulge, mix(p[2], foot[2], u)] }), 0.55, 6)
      // glass set back under the front edge
      const g = ridge(0.86); b.skin(G, 12, 10, (u, v) => { const x = (u - 0.5) * w * 0.94 * (1 - v ** 2.2) ** 0.75, yy = y + v * (g[1] - y) * 0.97; return [-x, yy, z - len * 0.1 + (g[2] - z + len * 0.1) * v * 0.7 - 2.4 * (1 - v) * Math.cos((u - 0.5) * 2)] }, { both: true }); for (let i = 1; i < 12; i++) { const u = i / 12; b.bar(['metal', 0x6d5a48], Array.from({ length: 8 }, (_, k) => { const v = k / 7, x = (u - 0.5) * w * 0.94 * (1 - v ** 2.2) ** 0.75; return [-x, y + v * (g[1] - y) * 0.97, z - len * 0.1 + (g[2] - z + len * 0.1) * v * 0.7 - 2.4 * (1 - v) * Math.cos((u - 0.5) * 2) - 0.15] }), 0.12, 4) } }
    b.at(-21, 0, 2, 5, () => { shell(-30, 37, 43, 40); shell(-6, 39, 55.6, 46); shell(17, 30, 33, 34); b.at(0, 0, 40, 180, () => shell(0, 24, 22, 26)) })
    b.at(23, 0, -2, -6, () => { shell(-28, 30, 34, 34); shell(-7, 32, 44, 38); shell(13, 25, 26, 28); b.at(0, 0, 32, 180, () => shell(0, 20, 17, 22)) })
    b.at(-34, 0, 74, -25, () => { shell(-3, 15, 13, 16, 5); b.at(0, 0, 9, 180, () => shell(0, 15, 11.5, 15, 5)) })
    b.blocks([0, 0, 112, 180])
  },

  'burj-khalifa'(b) {
    const G = ['glass', 0x8fa9ba], M = ['metal', 0xc5ccd2], D = ['plain', 0x5b6870]
    // Three wings around a core; one of them steps back every seven or so floors, in a spiral.
    b.ring(3, () => { b.box(['blocks', 0xcbbfa9], 0, 0, -28, 62, 7, 44) })
    const T = 27, H = 586, wing = [0, 1, 2].map(() => []); for (let i = 0; i < T; i++) wing[i % 3].push(72 + ((H - 72) * (i + 1)) / T)
    b.ring(3, (k) => { const tops = wing[k], n = tops.length; for (let i = 0; i < n; i++) {
      // the tiers of a wing stand behind each other: the outermost is the lowest
      const r = 47 - i * 4.35, w = 17 - i * 0.62, h = tops[i]; b.box(G, 0, 0, -r / 2, w, h, r); b.turned(G, 0, 0, -r, [[w * 0.42, 0], [w * 0.42, h], [0, h]], 16); const y0 = i ? tops[i - 1] - 14 : 7
      for (let y = Math.max(7, y0); y < h; y += 7.4) { b.box(M, 0, y, -r / 2, w + 0.5, 0.9, r); b.turned(M, 0, y, -r, [[w * 0.44, 0], [w * 0.44, 0.9]], 16) } for (let q = -3; q <= 3; q++) for (const s of [-1, 1]) if (i < 8) b.box(M, s * (w / 2 + 0.15), Math.max(0, y0), -r + (q + 3) * 1.25 + 1, 0.35, h - Math.max(0, y0), 0.3); for (let q = -4; q <= 4; q++) b.at(0, 0, -r, q * 20, () => b.box(M, 0, Math.max(0, y0), -w * 0.43, 0.3, h - Math.max(0, y0), 0.4)); b.box(D, 0, h, -r / 2, w * 0.9, 1.6, r * 0.96) } })
    b.post(G, 0, 0, 0, 13.5, 11.5, 601, 6); for (let y = 90; y < 601; y += 7.4) b.post(M, 0, y, 0, 13.5 - y * 0.0033 + 0.2, 13.5 - y * 0.0033 + 0.2, 0.8, 6); for (const y of [155, 300, 440, 560]) b.post(D, 0, y, 0, 13.4, 13.4, 6, 6)
    let y = 601; for (const [r, h] of [[9.6, 38], [7.8, 34], [6, 31], [4.4, 32]]) { b.post(G, 0, y, 0, r, r * 0.94, h, 12); for (let q = 0; q < h; q += 6) b.post(M, 0, y + q, 0, r + 0.15, r + 0.15, 0.7, 12); y += h } b.post(M, 0, y, 0, 2.6, 1.6, 40, 10); b.post(M, 0, y + 40, 0, 1.3, 0.2, 828 - y - 40, 8)
    b.blocks([0, 0, 50])
  },

  'petra-treasury'(b) {
    const S = ['rose', 0xcf8d68], C = ['rose', 0xd9997a], D = ['dark', 0x3a211a], K = ['rose', 0xb9765a], w = 25.3
    // the cliff it is cut into, with a rough edge
    b.skin(K, 60, 36, (u, v) => { const x = (0.5 - u) * 74, y = v * 58, e = Math.max(0, Math.abs(x) - 15.2) / 22, o = Math.max(0, y - 41) / 17, n = 1.6 * Math.sin(x * 0.45 + y * 0.12) + 1.1 * Math.sin(y * 0.5 + x * 0.2) + 0.7 * Math.sin(x * 1.3 - y * 0.7); return [x, y, -(9 * Math.min(1, e * 5) + 10 * e + 7 * Math.min(1, o * 3) + n * Math.min(1, e * 4 + o * 3)) + 3.4] }); b.box(K, 0, 0, 12, 74, 56, 18); b.box(['pyramid', 0xd9a988], 0, -0.3, -10, 74, 0.32, 30)
    const Z = 0
    b.box(S, 0, 0, 3.2, w + 5, 40.6, 2)
    // lower storey: six columns, the middle four carry a gable
    b.box(S, 0, 0, -1, w, 0.9, 5); for (const x of [-10.9, -6.6]) for (const s of [-1, 1]) column(b, C, s * x, 0.9, -1.4, 0.78, 12.6, { order: 'corinthian', seg: 18 }); b.pair(2.35, () => column(b, C, 0, 0.9, -1.4, 0.78, 12.6, { order: 'corinthian', seg: 18 }))
    b.pair(8.75, () => { b.box(S, 0, 0.9, 1.2, 5.4, 12.6, 2.4); b.at(0, 2.2, -0.1, 0, () => b.clay(C, (x, y, z) => { let d = egg(x, y, z, [0, 3.4, 0.2], [1.3, 3.6, 0.7]); d = melt(d, bone(x, y, z, [0.5, 1, -0.2], [0.4, 6.2, -0.3], 0.5, 0.45), 0.4); return melt(d, bone(x, y, z, [-0.9, 0.2, -0.3], [-0.6, 4.4, -0.2], 0.4, 0.5), 0.5) }, [-1.8, -0.3, -1.2], [1.8, 7.4, 1.2], 0.16)) })
    b.box(D, 0, 0.9, 2.1, 8, 12.4, 0.2); b.slab(S, move(rect(7, 11.6), 0, 0.9), 0.5, 1.95, [move(rect(3.4, 8.6), 0, 0.9)]); b.box(S, 0, 13.5, -0.6, w + 0.6, 1.3, 4.6); b.box(C, 0, 14.8, -0.7, w + 0.8, 1.1, 4.4); b.box(S, 0, 15.9, -0.9, w + 1.8, 0.7, 5.2); b.slab(S, move([[-8.4, 0], [8.4, 0], [0, 2.9]], 0, 16.6), 4.4, -0.9); b.slab(C, move([[-7, 0.35], [7, 0.35], [0, 2.4]], 0, 16.6), 4.6, -0.95)
    for (let i = 0; i < 17; i++) b.box(S, (i / 16 - 0.5) * (w - 1), 14.95, -2.95, 0.7, 0.8, 0.25)
    // upper storey: a round temple between two halves of a broken gable
    b.box(S, 0, 16.6, 0.6, w, 3, 3.6); const y = 19.6, h = 9.4; b.turned(S, 0, y, 0.6, [[2.7, 0], [2.7, h]], 32); b.at(0, 0, 0.6, 0, () => { for (const a of [-64, -22, 22, 64]) b.at(0, 0, 0, a, () => column(b, C, 0, y, -3.4, 0.55, h, { order: 'corinthian', seg: 14 })); b.turned(S, 0, y + h, 0, [[4.2, 0], [4.2, 0.9], [4.5, 1.1], [4.9, 1.5], [4.9, 1.9]], 40); b.turned(C, 0, y + h + 1.9, 0, [[4.8, 0], [3.4, 1.2], [1.9, 3.1], [0.9, 4.4], [1.2, 4.8]], 40); b.turned(C, 0, y + h + 6.6, 0, [[0.7, 0], [1, 0.2], [0.8, 0.5], [1.5, 1.4], [1.55, 2], [1, 2.7], [0.6, 2.9], [0.8, 3.2], [0.2, 3.7]], 24) })
    b.pair(8.9, (s) => { b.box(S, 0, y, 1.6, 7.6, h, 2.4); for (const x of [-3, 0.0, 3]) if (x) column(b, C, x, y, -0.4, 0.6, h, { order: 'corinthian', seg: 14 }); b.box(D, 0, y + 1.4, 0.36, 2.6, 5.6, 0.1); b.at(0, y + 0.5, 0, 0, () => b.clay(C, (X, Y, z) => melt(bone(X, Y, z, [0, 0.6, 0], [0, 4.4, 0], 0.7, 0.5), egg(X, Y, z, [0, 5.6, 0], [0.4, 0.5, 0.4]), 0.3), [-1.2, -0.3, -1], [1.2, 6.4, 1], 0.14)); b.box(S, 0, y + h, 0.2, 8.2, 1.9, 4.2); b.at(0, y + h + 1.9, 0.2, 0, () => b.slab(S, s > 0 ? [[-4.2, 0], [4.4, 0], [-4.2, 3.6]] : [[-4.4, 0], [4.2, 0], [4.2, 3.6]], 4.2)) })
    b.blocks([0, 6, 74, 26], [-8.75, 0, 7, 5], [8.75, 0, 7, 5])
  },

  moai(b) { moai(b, ['megalith', 0x8c8175], 0, 0, 0, 5.6, 1); b.blocks([0, 0, 2.6, 2]) },
  'moai-row'(b) {
    const S = ['megalith', 0x8c8175], r = rng(21); b.box(['maya', 0x6d675e], 0, 0, 1.2, 62, 2.4, 6.4); b.box(['maya', 0x77716a], 0, 0, -3.6, 58, 1.1, 5); for (let i = 0; i < 90; i++) b.ball(['megalith', 0x756d63], (r() - 0.5) * 62, 0.1, -6.6 - r() * 4, 0.3 + r() * 0.4, 7, 0.6)
    for (let i = 0; i < 15; i++) { const h = [5.6, 6.2, 7.2, 6.6, 7.8, 5.8, 6.8, 7.4, 6.1, 7, 8.4, 6.4, 5.9, 7.1, 6.5][i]; moai(b, S, (i - 7) * 4.05, 2.4, 0.6, h, i, i === 1 ? 1 : 0, 42) } b.blocks([0, 0, 62, 10])
  },

  'djenne-mosque'(b) {
    const S = ['plaster', 0xb98d62], W = ['wood', 0x6a4a30], D = ['dark', 0x3a2818], w = 75, r = rng(8)
    b.taper(S, 0, 0, 0, 86, 86, 82, 82, 3); steps(b, S, 0, 0, -46, 12, 10, 0.3, 0.4)
    b.at(0, 3, 0, 0, () => {
      b.box(S, 0, 0, 0, w - 3, 9.6, w - 3); const beams = (x, y, z, n, p) => { for (let i = 0; i < n; i++) b.box(W, x + (i - (n - 1) / 2) * p, y, z, 0.17, 0.17, 1.5) }
      /** Buttress with a cone on top */
      const rib = (x, z, h, q = 1) => { b.taper(S, x, 0, z, 1.7 * q, 1.9 * q, 1.1 * q, 1.1 * q, h); b.turned(S, x, h - 0.1, z, [[0.72 * q, 0], [0.62 * q, 0.7 * q], [0.3 * q, 1.5 * q], [0, 1.9 * q]], 10) }
      b.ring(4, (k) => { for (let i = 0; i <= 18; i++) { const x = (i / 18 - 0.5) * (w - 3); if (k === 0 && Math.abs(x) < 30 && [-13, 0, 13].some((q) => Math.abs(x - q) < 4.6)) continue; rib(x, -w / 2 + 0.9, 10.2); if (i < 18) { for (const y of [5.4, 8]) beams(x + 2, y, -w / 2 + 1.2, 2, 1.2); if (i % 3 === 1) b.box(D, x + 2, 1.6, -w / 2 + 1.46, 0.7, 1.4, 0.1) } } b.box(S, 0, 9.2, -w / 2 + 1.7, w - 2, 1.2, 0.9) })
      // three towers of the front, the middle one highest
      for (const [x, h] of [[-13, 14.5], [0, 16.5], [13, 14.5]]) b.at(x, 0, -w / 2 + 0.6, 0, () => { b.taper(S, 0, 0, 0, 8, 6.4, 5.4, 4.6, h); for (let i = -2; i <= 2; i++) { b.taper(S, i * 1.5, 0, -2.6, 0.95, 1.6, 0.6, 0.9, h + 0.4); b.turned(S, i * 1.18, h, -1.6, [[0.42, 0], [0.34, 0.6], [0, 1.4]], 8) } for (let k = 0; k < 6; k++) beams(0, 3 + k * (h - 4) / 6, -2.9, 6, 1.25 - k * 0.07); b.taper(S, 0, h, 0.2, 3.2, 3, 1.6, 1.6, 2.4); b.turned(S, 0, h + 2.3, 0.2, [[0.9, 0], [0.75, 0.9], [0, 2.4]], 12); b.ball(['plain', 0xf3efe4], 0, h + 5, 0.2, 0.36, 12, 1.25) ; if (x === 0) b.slab(D, round(2, 3.4, 6), 0.1, -3.6) })
      for (let i = 0; i < 40; i++) b.post(['plaster', 0xc79c70], ((i % 8) - 3.5) * 8, 9.6, (Math.floor(i / 8) - 2) * 8 + 10, 0.4, 0.3, 0.4, 8)
    })
    b.blocks([0, 0, 84, 84])
  },
}

/** Stone head and body of Easter Island; the face looks to -z */
function moai(b, s, x, y, z, h, seed, hat = 0, fine = 74) {
  const r = rng(seed * 31 + 3), k = 0.92 + r() * 0.16, e = r() * 0.03
  b.at(x, y, z, (r() - 0.5) * 7, () => b.clay(s, (X, Y, Z) => {
    const u = X / h, v = Y / h, q = Z / h, a = Math.abs(u); let d = brick(u, v, q, [0, 0.2, 0.01], [0.185 * k, 0.24, 0.1], 0.08); d = melt(d, bone(a, v, q, [0.15 * k, 0.39, 0.01], [0.16 * k, 0.1, -0.03], 0.055, 0.04), 0.04); d = melt(d, bone(a, v, q, [0.155 * k, 0.1, -0.05], [0.04, 0.05, -0.115], 0.032, 0.02), 0.03)
    // long narrow head with a heavy brow, a long nose, thin lips and a square chin
    d = melt(d, bone(u, v, q, [0, 0.42, 0], [0, 0.54, 0], 0.1, 0.095), 0.05); let f = brick(u, v, q, [0, 0.76, -0.015], [0.118 * k - 0.02 * v, 0.225, 0.105], 0.06); f = melt(f, bone(a, v, q, [0, 0.862, -0.122], [0.095 * k, 0.85, -0.1], 0.026, 0.024), 0.02); f = carve(f, egg(a, v, q, [0.058, 0.805, -0.142], [0.044, 0.038, 0.045]), 0.018)
    f = melt(f, bone(u, v, q, [0, 0.85, -0.118], [0, 0.69 + e, -0.158], 0.018, 0.033), 0.018); f = melt(f, egg(a, v, q, [0.03, 0.685 + e, -0.14], [0.018, 0.018, 0.022]), 0.012); f = melt(f, bone(a, v, q, [0, 0.638, -0.127], [0.055, 0.632, -0.115], 0.013, 0.009), 0.01); f = melt(f, bone(a, v, q, [0, 0.61, -0.125], [0.05, 0.612, -0.113], 0.012, 0.009), 0.008); f = melt(f, bone(a, v, q, [0, 0.553, -0.112], [0.07, 0.565, -0.09], 0.034, 0.028), 0.03); f = melt(f, brick(a, v, q, [0.122 * k, 0.76, 0.005], [0.012, 0.12, 0.024], 0.01), 0.012)
    return melt(d, f, 0.02) * h * 0.9 + 0.012 * h * 0.18 * Math.sin(X * 5 + Y * 3) * Math.sin(Z * 6 + Y * 4) }, [-h * 0.26, -h * 0.03, -h * 0.23], [h * 0.26, h * 1.02, h * 0.17], h / fine))
  if (hat) b.post(['megalith', 0x8c4a3a], x, y + h * 0.97, z, h * 0.15, h * 0.14, h * 0.18, 20)
}
