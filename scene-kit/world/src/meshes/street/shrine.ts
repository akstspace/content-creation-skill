import * as THREE from 'three'
import type { Finish } from '../kit'
import { BRASS, GREY_WOOD, HOLE, STEEL, WHITE, enamel, granite, type Recipe } from './finishes'
import { StreetKit, at, type P3 } from './kit'

const GOLD: Finish = { color: 0xd29f3a, rough: 0.34, metal: 0.75 }

/** String of marigolds with a white jasmine now and then */
function garland(k: StreetKit, a: P3, b: P3, sag: number, n: number) {
  if (k.mid) { k.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], 0.014, { color: 0xef8e14, rough: 0.9 }, 12, 5); return }
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b)
  for (let i = 0; i <= n; i++) { const t = i / n, p = A.clone().lerp(B, t); k.ball(0.0145, { color: i % 5 === 4 ? 0xf3efe2 : [0xef8e14, 0xf5a51d, 0xe67d10][i % 3], rough: 0.9 }, p.x, p.y - sag * 4 * t * (1 - t), p.z, 1, 0.85, 1, 7) }
}

/** Thai spirit house: a small gilded temple on a pillar, with this morning's offerings. */
function spiritHouse(k: StreetKit) {
  const white = { surf: 'stucco', color: 0xece4d2, rough: 0.75 } as const, gold: Finish = { color: 0xd29f3a, rough: 0.34, metal: 0.75 }, red = enamel(0x9c1f1a, 0.4), roof = enamel(0x1c6a48, 0.3), tile = enamel(0xc85f1c, 0.32)
  const e = Math.PI / 4, sq = (rows: [number, number][], f: Finish) => k.turn(rows.map(([r, y]) => [r * Math.SQRT2, y]), f, { seg: 4, spin: e })
  sq([[0, 0], [0.34, 0], [0.34, 0.1], [0.3, 0.12], [0.3, 0.18], [0.24, 0.22], [0.2, 0.28], [0, 0.28]], white)
  k.turn([[0.17, 0.27], [0.2, 0.3], [0.2, 0.33], [0.15, 0.38], [0.11, 0.46], [0.1, 0.62], [0.115, 0.76], [0.16, 0.84], [0.2, 0.88], [0.21, 0.92]], white, { seg: 32 })
  for (const y of [0.34, 0.62, 0.88]) k.turn([[y === 0.62 ? 0.1 : 0.19, y - 0.012], [(y === 0.62 ? 0.1 : 0.19) + 0.014, y], [y === 0.62 ? 0.1 : 0.19, y + 0.012]], gold, { seg: 30 })
  sq([[0.2, 0.91], [0.32, 0.95], [0.4, 0.98], [0.42, 0.985], [0.42, 1.03], [0, 1.03]], white); sq([[0.422, 0.996], [0.428, 1.0], [0.428, 1.014], [0.422, 1.018]], gold)
  // Balustrade
  if (k.fine) for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const p = new THREE.Vector3((j - 3.5) * 0.112, 0, 0.395).applyAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.5708); if (i !== 2 || Math.abs(j - 3.5) > 1.6) k.turn([[0.012, 0], [0.014, 0.01], [0.007, 0.03], [0.012, 0.055], [0.006, 0.075], [0.014, 0.086], [0.004, 0.11], [0, 0.112]], gold, { m: at(p.x, 1.03, p.z), seg: 10 }) }
  sq([[0.27, 1.03], [0.27, 1.07], [0.25, 1.08], [0.25, 1.11], [0, 1.11]], red); sq([[0.272, 1.045], [0.276, 1.05], [0.272, 1.055]], gold)
  // Cella with columns and a dark doorway
  k.box(0.3, 0.3, 0.32, 0.006, red, 0, 1.26, 0.02).box(0.13, 0.22, 0.02, 0.003, HOLE, 0, 1.225, -0.138).box(0.16, 0.012, 0.03, 0.003, gold, 0, 1.342, -0.14)
  for (const s of [-1, 1]) { k.box(0.014, 0.23, 0.03, 0.003, gold, s * 0.074, 1.225, -0.14); for (const z of [-0.215, 0.02, 0.215]) k.turn([[0.018, 1.11], [0.02, 1.125], [0.012, 1.14], [0.012, 1.36], [0.02, 1.385], [0.022, 1.4]], gold, { x: s * 0.2, z, seg: 14 }) }
  k.ball(0.024, gold, 0, 1.2, -0.142, 1, 1.3, 0.6).ball(0.016, gold, 0, 1.24, -0.142)
  // Three steep roofs inside one another, concave slopes, bargeboards ending in horns
  const tier = (w: number, y: number, h: number, z0: number, z1: number, over: number) => {
    const prof = (t: number): [number, number] => [w * Math.pow(1 - t, 0.72), y + h * Math.pow(t, 1.18)], n = k.far ? 2 : 9
    for (const s of [-1, 1]) {
      const pos: number[] = [], idx: number[] = []
      for (let i = 0; i <= n; i++) { const [x, yy] = prof(i / n); pos.push(s * x, yy, z0, s * x, yy, z1, s * x * 0.93, yy - 0.012, z0, s * x * 0.93, yy - 0.012, z1) }
      for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4, q = s > 0 ? [a, b, a + 1, a + 1, b, b + 1, a + 2, a + 3, b + 2, a + 3, b + 3, b + 2] : [a, a + 1, b, a + 1, b + 1, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3]; idx.push(...q.map((v, j) => (j % 3 === 1 ? q[j + 1] : j % 3 === 2 ? q[j - 1] : v))) }
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
      k.add(g, roof)
      if (k.fine) for (let i = 1; i < 14; i++) { const [x, yy] = prof(i / 14); k.box(0.012, 0.004, z1 - z0 - 0.05, 0, i % 2 ? tile : roof, s * x, yy + 0.003, (z0 + z1) / 2, 0, 0, -s * 0.9) }
      for (const z of [z0, z1]) {
        k.sweep(Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(s * prof(i / n)[0], prof(i / n)[1] + 0.004, z)), 0.009, gold, 6)
        if (!k.far) k.tube([[s * w, y + 0.004, z], [s * (w + 0.03), y + 0.008, z], [s * (w + 0.045), y + 0.045, z]], 0.007, gold, 8, 6)
      }
    }
    for (const [z, q] of [[z0, -1], [z1, 1]]) {
      const s = new THREE.Shape(); s.moveTo(-w * 0.94, y); for (let i = 1; i <= 8; i++) { const [x, yy] = prof(i / 8); s.lineTo(-x * 0.96, yy - 0.004) } for (let i = 7; i >= 0; i--) { const [x, yy] = prof(i / 8); s.lineTo(x * 0.96, yy - 0.004) }
      k.extrude(s, 0.008, 0, red, at(0, 0, z - q * over - 0.004))
      if (!k.far) k.tube([[0, y + h, z], [0, y + h + 0.035, z + q * 0.012], [0, y + h + 0.07, z + q * 0.004], [0, y + h + 0.12, z + q * 0.03]], 0.0075, gold, 14, 7).ball(0.03, gold, 0, y + h * 0.42, z - q * over + q * 0.006, 1, 1.2, 0.3)
    }
  }
  tier(0.31, 1.39, 0.2, -0.3, 0.34, 0.03); tier(0.2, 1.5, 0.22, -0.24, 0.28, 0.025); tier(0.12, 1.62, 0.2, -0.17, 0.21, 0.02)
  k.turn([[0.03, 1.8], [0.035, 1.82], [0.02, 1.84], [0.025, 1.86], [0.012, 1.89], [0.016, 1.91], [0.005, 1.95], [0.003, 2.06], [0, 2.07]], gold, { z: 0.02, seg: 16 })
  // Offerings: marigold garlands, incense, a red drink with a straw, a dish of fruit, two elephants
  if (k.far) { k.box(0.3, 0.12, 0.02, 0, { color: 0xe88a16 }, 0, 0.98, -0.43); return }
  garland(k, [-0.38, 1.12, -0.42], [0, 1.06, -0.44], 0.09, 20); garland(k, [0, 1.06, -0.44], [0.38, 1.12, -0.42], 0.09, 20); garland(k, [-0.2, 1.38, -0.235], [0.2, 1.38, -0.235], 0.1, 20)
  for (const x of [-0.38, 0.38]) garland(k, [x, 1.12, -0.42], [x, 0.92, -0.44], 0, 9)
  k.turn([[0, 0], [0.035, 0], [0.045, 0.03], [0.04, 0.055], [0.034, 0.055], [0, 0.05]], BRASS, { m: at(0, 1.03, -0.33), seg: 20 })
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.006 + i * 0.0022; k.tube([[Math.sin(a) * r, 1.075, -0.33 + Math.cos(a) * r], [Math.sin(a) * r * 1.8, 1.2, -0.33 + Math.cos(a) * r * 1.8]], 0.0013, { color: 0xb0302a, rough: 0.8 }, 1, 4) }
  k.turn([[0, 0], [0.02, 0], [0.02, 0.06], [0.009, 0.085], [0.009, 0.1], [0, 0.101]], { color: 0xb8161b, rough: 0.08 }, { m: at(0.17, 1.03, -0.34), seg: 16 }).tube([[0.17, 1.12, -0.34], [0.176, 1.17, -0.336]], 0.0022, WHITE, 1, 5)
  k.turn([[0, 0], [0.03, 0], [0.055, 0.014], [0.05, 0.014], [0, 0.006]], STEEL, { m: at(-0.17, 1.03, -0.34), seg: 22 }).ball(0.02, { color: 0xef8a1d, rough: 0.4 }, -0.185, 1.055, -0.34).ball(0.019, { color: 0xb4242a, rough: 0.35 }, -0.152, 1.054, -0.35).ball(0.018, { color: 0xef8a1d, rough: 0.4 }, -0.168, 1.054, -0.315)
  for (const s of [-1, 1]) { const x = s * 0.31, z = -0.3; k.ball(0.028, white, x, 1.075, z, 0.85, 0.9, 1.2, 12).ball(0.018, white, x, 1.095, z - 0.036, 1, 1, 0.9, 10).tube([[x, 1.09, z - 0.05], [x, 1.065, z - 0.06], [x, 1.045, z - 0.055]], 0.005, white, 8, 6); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.post(0.008, 0.008, 1.03, 1.07, white, x + a * 0.013, z + b * 0.02, 8) }
}

/** Japanese wayside shrine: timber house on granite steps, straw rope with paper streamers, a small red gate before it. */
function hokora(k: StreetKit) {
  const stone = granite(0xa19d94, 0.8), wood: Finish = { ...GREY_WOOD, color: 0x7d6148 }, dark: Finish = { ...GREY_WOOD, color: 0x5a4634 }, red = enamel(0xc4391f, 0.45), copper: Finish = { color: 0x5f8f7c, rough: 0.6, surf: 'metal-painted' }
  k.box(1.0, 0.16, 0.9, 0.014, stone, 0, 0.08, 0.12).box(0.8, 0.18, 0.7, 0.014, stone, 0, 0.25, 0.16).box(0.42, 0.09, 0.16, 0.01, stone, 0, 0.205, -0.27)
  const y = 0.34, w = 0.5, d = 0.4, z = 0.18
  k.box(w + 0.12, 0.04, d + 0.16, 0.004, dark, 0, y + 0.06, z - 0.02)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.05, 0.62, 0.05, 0.005, dark, sx * w / 2, y + 0.33, z + sz * d / 2)
  k.box(w, 0.5, 0.014, 0.002, wood, 0, y + 0.33, z + d / 2 - 0.01)
  for (const s of [-1, 1]) k.box(0.014, 0.5, d, 0.002, wood, s * (w / 2 - 0.01), y + 0.33, z)
  k.box(w + 0.02, 0.05, 0.04, 0.004, dark, 0, y + 0.6, z - d / 2).box(w, 0.04, 0.036, 0.004, dark, 0, y + 0.1, z - d / 2).box(w - 0.05, 0.46, 0.012, 0.002, HOLE, 0, y + 0.34, z - d / 2 + 0.03)
  // Lattice doors with brass plates
  if (!k.far) for (const s of [-1, 1]) {
    k.box(0.022, 0.46, 0.022, 0.003, wood, s * 0.012, y + 0.35, z - d / 2 + 0.01).box(0.022, 0.46, 0.022, 0.003, wood, s * 0.215, y + 0.35, z - d / 2 + 0.01)
    for (const q of [0.13, 0.35, 0.57]) k.box(0.2, 0.022, 0.022, 0.003, wood, s * 0.114, y + q, z - d / 2 + 0.01)
    for (let i = 1; i < 7; i++) k.box(0.007, 0.44, 0.012, 0, wood, s * (0.02 + i * 0.028), y + 0.35, z - d / 2 + 0.012)
    k.box(0.024, 0.06, 0.004, 0.001, BRASS, s * 0.013, y + 0.35, z - d / 2 - 0.0025)
  } else k.box(0.44, 0.46, 0.02, 0, wood, 0, y + 0.35, z - d / 2 + 0.02)
  // Copper roof: gable to the sides, curved out over the front, ridge logs and crossed finials
  const n = k.far ? 3 : 14
  for (const s of [-1, 1]) {
    const reach = s < 0 ? 0.48 : 0.36, pos: number[] = [], idx: number[] = []
    for (let i = 0; i <= n; i++) { const t = i / n, yy = y + 1.0 - Math.pow(t, 0.8) * 0.36 + Math.pow(t, 3) * 0.05, zz = z + s * t * reach; pos.push(-0.4, yy, zz, 0.4, yy, zz, -0.4, yy - 0.03, zz, 0.4, yy - 0.03, zz) }
    for (let i = 0; i < n; i++) { const a = i * 4, b = a + 4, q = [a, a + 1, b, a + 1, b + 1, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3, a, b, a + 2, b, b + 2, a + 2, a + 1, a + 3, b + 1, b + 1, a + 3, b + 3]; for (let j = 0; j < q.length; j += 3) idx.push(...(s < 0 ? [q[j], q[j + 1], q[j + 2]] : [q[j], q[j + 2], q[j + 1]])) }
    const e = n * 4; idx.push(...(s < 0 ? [e, e + 1, e + 2, e + 1, e + 3, e + 2] : [e, e + 2, e + 1, e + 1, e + 2, e + 3]))
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx)
    k.add(g.toNonIndexed(), copper)
    if (!k.far) for (let i = 0; i < 9; i++) k.sweep(Array.from({ length: 8 }, (_, j) => { const t = j / 7; return new THREE.Vector3((i / 8 - 0.5) * 0.78, y + 1.004 - Math.pow(t, 0.8) * 0.36 + Math.pow(t, 3) * 0.05, z + s * t * reach) }), 0.006, copper, 5)
  }
  for (const s of [-1, 1]) { // gable boards
    const p = new THREE.Shape(); p.moveTo(-0.2, 0); p.lineTo(0.2, 0); p.lineTo(0, 0.33); k.extrude(p, 0.012, 0, wood, at(s * (w / 2 - 0.006), y + 0.62, z, 0, Math.PI / 2))
  }
  k.box(0.86, 0.05, 0.07, 0.008, dark, 0, y + 1.015, z)
  if (!k.far) { for (const x of [-0.26, -0.09, 0.09, 0.26]) k.turn([[0, -0.07], [0.018, -0.07], [0.024, 0], [0.018, 0.07], [0, 0.07]], dark, { seg: 14, m: at(x, y + 1.062, z, Math.PI / 2) }); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(0.022, 0.3, 0.03, 0.003, dark, s * 0.415, y + 1.06, z + q * 0.055, -q * 0.62) }
  // Straw rope with folded paper
  const rope = Array.from({ length: 21 }, (_, i) => { const t = i / 20; return new THREE.Vector3((t - 0.5) * 0.62, y + 0.6 - Math.sin(t * Math.PI) * 0.045, z - d / 2 - 0.045) })
  k.sweep(rope, (t) => 0.012 + Math.sin(t * Math.PI) * 0.014 + Math.sin(t * 70) * 0.0022, { color: 0xc9ac6a, rough: 0.95 }, 9)
  if (!k.far) for (const x of [-0.17, 0, 0.17]) for (let i = 0; i < 4; i++) k.box(0.036, 0.045, 0.0015, 0, WHITE, x + (i % 2 ? 0.014 : -0.004), y + 0.515 - i * 0.038, z - d / 2 - 0.05 - i * 0.003, 0.12, 0, i % 2 ? 0.3 : -0.3)
  // Gate
  for (const s of [-1, 1]) k.turn([[0.05, 0], [0.05, 0.13], [0.035, 0.135], [0.031, 1.42]], red, { x: s * 0.44, z: -0.52, seg: 20 }).turn([[0, 0], [0.055, 0], [0.055, 0.14], [0.034, 0.145]], enamel(0x1c1c1c, 0.5), { x: s * 0.44, z: -0.52, seg: 20 })
  k.box(1.04, 0.055, 0.045, 0.006, red, 0, 1.17, -0.52)
  const bow = (q: number, h: number, half: number, f: Finish, dz: number) => { const p = new THREE.Shape(); p.moveTo(-half, q + 0.045); p.quadraticCurveTo(0, q - 0.03, half, q + 0.045); p.lineTo(half + 0.015, q + h + 0.05); p.quadraticCurveTo(0, q + h - 0.03, -half - 0.015, q + h + 0.05); k.extrude(p, dz, k.far ? 0 : 0.004, f, at(0, 0, -0.52 - dz / 2)) }
  bow(1.4, 0.05, 0.6, red, 0.06); bow(1.452, 0.035, 0.64, enamel(0x1c1c1c, 0.5), 0.085)
  k.box(0.12, 0.17, 0.02, 0.004, enamel(0x1c1c1c, 0.5), 0, 1.29, -0.535).box(0.09, 0.135, 0.006, 0.002, GOLD, 0, 1.29, -0.547)
  if (k.far) return
  // Offerings: cups of water, evergreen sprigs, a few coins; a stone lantern at the side
  for (const x of [-0.07, 0, 0.07]) k.turn([[0, 0], [0.014, 0], [0.022, 0.022], [0.0195, 0.022], [0.012, 0.006], [0, 0.006]], { color: 0xf3f1ea, rough: 0.15 }, { seg: 16, m: at(x, y + 0.08, z - d / 2 - 0.045) })
  for (const s of [-1, 1]) { k.turn([[0, 0], [0.018, 0], [0.026, 0.04], [0.012, 0.075], [0.017, 0.085], [0, 0.085]], { color: 0xf3f1ea, rough: 0.15 }, { seg: 16, m: at(s * 0.19, y + 0.08, z - d / 2 - 0.05) }); for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.012 + (i % 5) * 0.009; k.add(new THREE.CircleGeometry(0.02, 6).scale(0.55, 1, 1), { color: i % 3 ? 0x2f5a2c : 0x3f7038, rough: 0.4 }, at(s * 0.19 + Math.sin(a) * r, y + 0.19 + (i % 9) * 0.016, z - d / 2 - 0.05 + Math.cos(a) * r, -0.7, a)) } }
  const lx = 0.72
  k.turn([[0, 0], [0.13, 0], [0.13, 0.05], [0.09, 0.075], [0.052, 0.09], [0.048, 0.36], [0.07, 0.385], [0.115, 0.42], [0.115, 0.45], [0, 0.45]], stone, { x: lx, z: -0.3, seg: 6 }).turn([[0.062, 0.45], [0.062, 0.57]], { color: 0xffd79a, rough: 0.7, glow: 0.35 }, { x: lx, z: -0.3, seg: 6 }).turn([[0.05, 0.565], [0.17, 0.575], [0.175, 0.6], [0.1, 0.645], [0.045, 0.675], [0.035, 0.68], [0.045, 0.71], [0.02, 0.75], [0, 0.765]], stone, { x: lx, z: -0.3, seg: 6 })
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; k.box(0.022, 0.125, 0.022, 0.003, stone, lx + Math.sin(a) * 0.066, 0.51, -0.3 + Math.cos(a) * 0.066, 0, a) }
}

/** Indian wayside temple: whitewashed base, arched niche with a vermilion stone, tapering tower, bell, saffron flag. */
function mandir(k: StreetKit) {
  const lime: Finish = { surf: 'plaster-worn', color: 0xf0e6d2, rough: 0.85 }, saffron = enamel(0xe57a17, 0.55), pink: Finish = { surf: 'plaster-worn', color: 0xd9826a, rough: 0.8 }, blue = enamel(0x2e6f9c, 0.55)
  const e = Math.PI / 4, sq = (rows: [number, number][], f: Finish, z = 0.05) => k.turn(rows.map(([r, y]) => [r * Math.SQRT2, y]), f, { seg: 4, spin: e, z })
  sq([[0, 0], [0.6, 0], [0.6, 0.12], [0.56, 0.14], [0.56, 0.44], [0.6, 0.46], [0.6, 0.54], [0, 0.54]], lime)
  sq([[0.5605, 0.2], [0.563, 0.2], [0.563, 0.25], [0.5605, 0.25]], saffron); sq([[0.5605, 0.36], [0.563, 0.36], [0.563, 0.39], [0.5605, 0.39]], blue)
  k.box(0.5, 0.14, 0.22, 0.012, lime, 0, 0.07, -0.64).box(0.5, 0.14, 0.12, 0.012, lime, 0, 0.21, -0.57)
  // Niche: walls left open to the front behind a lobed arch
  const y = 0.54, h = 0.62
  k.box(0.78, h, 0.05, 0.004, pink, 0, y + h / 2, 0.41).box(0.05, h, 0.68, 0.004, pink, -0.365, y + h / 2, 0.08).box(0.05, h, 0.68, 0.004, pink, 0.365, y + h / 2, 0.08).box(0.7, 0.02, 0.66, 0, blue, 0, y + 0.012, 0.08)
  const arch = new THREE.Shape(); arch.moveTo(-0.39, 0); arch.lineTo(-0.24, 0); arch.lineTo(-0.24, 0.3)
  for (let i = 0; i < 5; i++) { const a0 = Math.PI - (i / 5) * Math.PI, a1 = Math.PI - ((i + 1) / 5) * Math.PI, m = (a0 + a1) / 2; arch.quadraticCurveTo(Math.cos(m) * 0.3, 0.3 + Math.sin(m) * 0.27, Math.cos(a1) * 0.24, 0.3 + Math.sin(a1) * 0.21) }
  arch.lineTo(0.24, 0); arch.lineTo(0.39, 0); arch.lineTo(0.39, h); arch.lineTo(-0.39, h)
  k.extrude(arch, 0.05, 0.004, pink, at(0, y, -0.29))
  for (const s of [-1, 1]) k.turn([[0.05, 0], [0.05, 0.03], [0.032, 0.05], [0.028, 0.2], [0.034, 0.36], [0.028, 0.42], [0.05, 0.46], [0.055, 0.5], [0, 0.5]], lime, { seg: 20, m: at(s * 0.33, y, -0.34) })
  // Cornices and the tower with its ribs
  sq([[0.4, 1.15], [0.47, 1.17], [0.49, 1.19], [0.49, 1.215], [0.44, 1.23], [0.41, 1.26], [0, 1.26]], lime); sq([[0.4905, 1.193], [0.494, 1.195], [0.494, 1.21], [0.4905, 1.212]], saffron)
  const tower: [number, number][] = Array.from({ length: k.far ? 5 : 15 }, (_, i) => { const t = i / (k.far ? 4 : 14); return [0.36 * Math.pow(1 - t * 0.93, 0.62) + 0.02, 1.26 + t * 0.82] })
  if (k.far) sq(tower, { ...lime, color: 0xe4b59d })
  else for (let i = 0; i < 14; i++) sq([[tower[i][0] - 0.012, tower[i][1]], [tower[i][0], tower[i][1] + 0.008], [tower[i + 1][0] + 0.006, tower[i + 1][1] - 0.012], [tower[i + 1][0] - 0.01, tower[i + 1][1]]], i % 2 ? lime : pink)
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, c = tower.map(([r, yy]) => new THREE.Vector3(Math.sin(a) * (r + 0.012), yy, 0.05 + Math.cos(a) * (r + 0.012))); k.sweep(c, (t) => 0.045 * (1 - t * 0.72), saffron, 8) }
  k.turn([[0.06, 2.06], [0.12, 2.08], [0.145, 2.11], [0.12, 2.14], [0.05, 2.16], [0.03, 2.18]], lime, { z: 0.05, flutes: 14, depth: 0.014, from: 2.07, to: 2.15 }).turn([[0.02, 2.17], [0.06, 2.2], [0.07, 2.24], [0.05, 2.28], [0.024, 2.3], [0.034, 2.32], [0.02, 2.35], [0.006, 2.42], [0, 2.43]], GOLD, { z: 0.05, seg: 22 })
  const flag = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.26, 0, 0.2, 0.19, 0.03, 0, 0, 0, 0.2, 0.19, 0.03, 0.42, 0.11, -0.02, 0, 0.26, 0, 0, 0, 0, 0.2, 0.19, 0.03, 0.2, 0.19, 0.03, 0, 0, 0, 0.42, 0.11, -0.02], 3))
  k.rank = 20; k.tube([[0.1, 2.0, 0.12], [0.13, 2.95, 0.12]], 0.008, GREY_WOOD, 1, 8).add(flag, { color: 0xf0821a, rough: 0.8 }, at(0.13, 2.66, 0.12)); k.rank = 1
  // The stone: vermilion paste, two silver eyes, a garland; lamps and bell in front
  k.ball(0.15, { color: 0xd9481c, rough: 0.42 }, 0, y + 0.15, 0.16, 1, 1.35, 0.8, 26)
  if (k.far) return
  for (const s of [-1, 1]) k.ball(0.017, STEEL, s * 0.045, y + 0.205, 0.046, 1.5, 0.62, 0.4, 14).ball(0.0055, HOLE, s * 0.045, y + 0.205, 0.0405, 1, 1, 0.5, 8)
  k.box(0.012, 0.07, 0.004, 0.001, { color: 0xf6d25a, rough: 0.5 }, 0, y + 0.285, 0.055)
  garland(k, [-0.13, y + 0.24, 0.07], [0.13, y + 0.24, 0.07], 0.14, 20); garland(k, [-0.36, y + 0.53, -0.325], [0, y + 0.56, -0.325], 0.06, 17); garland(k, [0, y + 0.56, -0.325], [0.36, y + 0.53, -0.325], 0.06, 17)
  for (const x of [-0.36, 0.36]) garland(k, [x, y + 0.53, -0.4], [x, y + 0.2, -0.4], 0, 12)
  k.tube([[0, y + 0.56, -0.22], [0, y + 0.47, -0.22]], 0.004, BRASS, 1, 6).turn([[0.05, y + 0.37], [0.046, y + 0.375], [0.036, y + 0.41], [0.03, y + 0.45], [0.014, y + 0.47], [0, y + 0.472]], BRASS, { z: -0.22, seg: 24 }).turn([[0.05, y + 0.37], [0.042, y + 0.375], [0.026, y + 0.445], [0, y + 0.46]], BRASS, { z: -0.22, seg: 24 }).ball(0.012, BRASS, 0, y + 0.372, -0.22)
  for (const [x, z] of [[-0.16, -0.12], [0.02, -0.16], [0.17, -0.1]]) k.turn([[0, 0], [0.02, 0], [0.034, 0.016], [0.03, 0.016], [0, 0.007]], { color: 0xa5532e, rough: 0.8 }, { seg: 16, m: at(x, y + 0.022, z) }).ball(0.007, { color: 0xffb14a, rough: 0.4, glow: 3 }, x, y + 0.048, z - 0.02, 1, 2, 1, 8)
  k.turn([[0, 0], [0.05, 0], [0.075, 0.012], [0.07, 0.012], [0, 0.005]], STEEL, { seg: 22, m: at(-0.02, y + 0.022, -0.02) }).ball(0.02, { color: 0x6b4a2e, rough: 0.9 }, -0.03, y + 0.045, -0.02, 1, 1.1, 1).ball(0.014, { color: 0xc8202a, rough: 0.7 }, 0.012, y + 0.036, -0.01)
  k.card('rust', 0.5, 0.34, at(0.614, 0.3, 0.1, 0, Math.PI / 2), lime)
}

/** Local by nature: a gate and timber house in Japan, a towered niche in India, a spirit house on its pillar elsewhere. */
export const SHRINE_RECIPES = { 'shrine-small': { swap: 32, local: ['jp', 'in'], make: (k, land) => (land === 'jp' ? hokora(k) : land === 'in' ? mandir(k) : spiritHouse(k)) } satisfies Recipe }
