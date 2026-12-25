import * as THREE from 'three'
import type { Finish } from '../kit'
import type { Picture } from './atlas'
import { ALU, ANTHRACITE, BLACK, BRASS, CREAM, GALV, GREY_WOOD, HOLE, STEEL, TEAK, WHITE, enamel, granite, plastic, type Recipe } from './finishes'
import { at, front, type P3 } from './kit'
import { SHAFT } from './material'

/** Things that make Western Europe and North America recognisable at first sight. */
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const round = (n: number, fn: (a: number, i: number) => void, from = 0) => { for (let i = 0; i < n; i++) fn((i / n) * Math.PI * 2 + from, i) }
const bend: P3 = [1, 0, 0]

/* ------------------------------------------------------------------ Netherlands */

/** Mouth of an underground container: steel plate in the paving, pillar with a drum hatch. */
const container: Recipe = { shapes: 2, make(k, _l, shape) {
  const f = shape ? enamel(0x5d6366, 0.42) : { ...STEEL, color: 0xa9adae, rough: 0.42 }, dark = plastic(0x202326, 0.5)
  k.box(1.7, 0.014, 1.7, 0.003, GALV, 0, 0.007, 0).box(1.62, 0.006, 1.62, 0, { color: 0x7b7f80, rough: 0.6, metal: 0.6 }, 0, 0.0165, 0)
  if (k.fine) { // tread pattern and lifting eyes
    for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) if (Math.abs(i - 7) > 3 || Math.abs(j - 7) > 3) k.add(new THREE.BoxGeometry(0.052, 0.003, 0.011), GALV, at((i - 7) * 0.108, 0.021, (j - 7) * 0.108, 0, (i + j) % 2 ? 0.78 : -0.78))
    for (const x of [-0.72, 0.72]) for (const z of [-0.72, 0.72]) k.bolt([x, 0.02, z], [0, 1, 0], 0.012)
  }
  const s = new THREE.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.3, 1.06); s.quadraticCurveTo(0.3, 1.3, 0.04, 1.32); s.lineTo(-0.3, 1.32); s.closePath()
  k.extrude(s, 0.62, 0.012, f, at(0.31, 0.02, 0, 0, Math.PI / 2).multiply(at(0, 0, -0.62)), 18)
  k.box(0.68, 0.1, 0.66, 0.006, dark, 0, 0.06, 0)
  // Drum with its grip in the sloping shoulder, card reader, label
  k.box(0.5, 0.36, 0.014, 0.01, dark, 0, 0.98, -0.314).turn([[0, -0.21], [0.19, -0.21], [0.19, 0.21], [0, 0.21]], STEEL, { m: at(0, 0.97, -0.19, 0, 0, Math.PI / 2), seg: 36 }).pipe([[-0.17, 1.06, -0.36], [-0.17, 1.07, -0.415], [0.17, 1.07, -0.415], [0.17, 1.06, -0.36]], 0.011, STEEL, 0.025, 12)
  k.box(0.5, 0.17, 0.006, 0.003, enamel(shape ? 0x2460a8 : 0x5a6064, 0.4), 0, 0.66, -0.314).card(shape ? 'nl-paper' : 'nl-waste', 0.48, 0.16, front(0, 0.66, -0.3178), { color: 0x5a6064, rough: 0.35 })
  k.box(0.12, 0.16, 0.02, 0.008, dark, 0.2, 0.43, -0.316).box(0.05, 0.03, 0.006, 0.002, { color: 0x43e06a, glow: 1.1, rough: 0.3 }, 0.2, 0.47, -0.328).card('code', 0.05, 0.05, front(0.2, 0.41, -0.3268), WHITE)
  k.card('scribble', 0.4, 0.27, at(-0.3235, 0.7, 0, 0, -Math.PI / 2), f).card('stickers', 0.26, 0.18, at(0.3235, 0.92, 0.05, 0, Math.PI / 2), f).card('notice', 0.15, 0.2, front(-0.18, 0.4, -0.3145), f)
  if (k.fine) k.grit(0.95)
  if (shape && k.fine) { // somebody left a box beside it
    const c: Finish = { color: 0xa98457, rough: 0.92 }
    k.box(0.42, 0.26, 0.3, 0.004, c, 0.62, 0.15, -0.1, 0, 0.3).box(0.4, 0.005, 0.13, 0, c, 0.66, 0.29, -0.27, 0.5, 0.3).box(0.4, 0.05, 0.003, 0, { color: 0xc9b58a, rough: 0.4 }, 0.62, 0.17, -0.1 - 0.152, 0, 0.3)
  }
} }

/* ------------------------------------------------------------------ France */

/** Drinking fountain in cast iron: four robed women carry the dome on a tall base, a thread of water falls between them. */
const wallace: Recipe = { swap: 34, cull: 240, make(k) {
  const f = enamel(0x23402f, 0.38), g = granite(0xa9a499)
  k.turn([[0, 0], [0.62, 0], [0.62, 0.1], [0.6, 0.12], [0, 0.12]], g, { seg: 8, spin: Math.PI / 8 })
  k.turn([[0.46, 0.12], [0.46, 0.2], [0.42, 0.24], [0.4, 0.3], [0.33, 0.36], [0.31, 0.4], [0.31, 0.98], [0.34, 1.02], [0.4, 1.06], [0.44, 1.12], [0.44, 1.18], [0.4, 1.2], [0, 1.2]], f, { seg: 8, spin: Math.PI / 8 })
  if (!k.far) round(4, (a, i) => { // shell panels, snakes and a grating
    const s = Math.sin(a), c = Math.cos(a), m = at(s * 0.285, 0, c * 0.285, 0, a), box = (w: number, h: number, d: number, x: number, y: number, z: number, q = f) => k.add(new THREE.BoxGeometry(w, h, d), q, m.clone().multiply(at(x, y, z)))
    box(0.2, 0.44, 0.012, 0, 0.7, 0.006); box(0.16, 0.38, 0.014, 0, 0.7, 0.008)
    if (k.fine) { for (let j = 0; j < 9; j++) { const q = (j - 4) * 0.16; k.sweep([V(0, 0.6, 0.02).applyMatrix4(m), V(Math.sin(q) * 0.05, 0.6 + Math.cos(q) * 0.06, 0.036).applyMatrix4(m), V(Math.sin(q) * 0.09, 0.6 + Math.cos(q) * 0.115, 0.02).applyMatrix4(m)], 0.007, f, 5) } k.ball(0.018, f, s * 0.305, 0.6, c * 0.305); if (i % 2) k.sweep(Array.from({ length: 18 }, (_, j) => V(Math.sin(j * 0.75) * 0.04, 0.76 + j * 0.008, 0.022).applyMatrix4(m)), 0.008, f, 6) }
  })
  // Basin and grate, women, capital ring, scaled dome with dolphins and a spike
  k.turn([[0.36, 1.2], [0.37, 1.22], [0.34, 1.23], [0.14, 1.21], [0, 1.205]], f, { seg: 36 }).turn([[0.1, 1.212], [0, 1.214]], { color: 0x2c3a3a, rough: 0.05 }, { seg: 20 })
  round(4, (a, i) => {
    const m = at(Math.sin(a) * 0.3, 1.2, Math.cos(a) * 0.3, 0, a), up = (p: P3) => V(...p).applyMatrix4(m)
    k.turn([[0.085, 0], [0.085, 0.02], [0.066, 0.035], [0.074, 0.06], [0.07, 0.2], [0.058, 0.36], [0.066, 0.45], [0.05, 0.53], [0.06, 0.6], [0.064, 0.66], [0.03, 0.695], [0.022, 0.72]], f, { m, seg: 24, flutes: k.fine ? 9 : 0, depth: 0.013, from: 0.04, to: 0.5 })
    const h = up([0, 0.768, 0.004]); k.ball(0.042, f, h.x, h.y, h.z, 0.88, 1.15, 1, 16)
    if (!k.far) { const b = up([0, 0.78, -0.03]); k.ball(0.026, f, b.x, b.y, b.z).turn([[0.045, 0.79], [0.054, 0.81], [0.07, 0.83], [0, 0.835]], f, { m, seg: 16 }); for (const s of [-1, 1]) k.sweep(new THREE.CatmullRomCurve3((i % 2 ? [[s * 0.06, 0.64, 0], [s * 0.088, 0.55, 0.02], [s * 0.05, 0.47, 0.06], [s * 0.012, 0.46, 0.07]] : [[s * 0.06, 0.64, 0], [s * 0.09, 0.54, 0.012], [s * 0.086, 0.42, 0.03], [s * 0.07, 0.34, 0.034]] as P3[]).map((p) => up(p as P3))).getPoints(10), 0.0155, f, 8); for (const s of [-1, 1]) { const q = up([s * 0.028, 0.585, 0.048]); k.ball(0.022, f, q.x, q.y, q.z, 1, 1, 1, 10) } }
  }, Math.PI / 4)
  k.turn([[0.3, 2.02], [0.4, 2.03], [0.43, 2.06], [0.43, 2.1], [0.4, 2.12], [0.4, 2.14], [0.44, 2.17], [0.4, 2.2], [0.36, 2.28], [0.27, 2.39], [0.15, 2.47], [0.09, 2.5], [0.1, 2.53], [0.06, 2.56]], f, { seg: 40, flutes: k.fine ? 12 : 0, depth: 0.012, from: 2.2, to: 2.45 }).turn([[0.3, 2.03], [0, 2.1]], f, { seg: 24 })
  k.turn([[0.05, 2.55], [0.07, 2.6], [0.03, 2.66], [0.04, 2.7], [0.012, 2.78], [0.006, 2.92], [0, 2.93]], f, { seg: 16 })
  if (k.fine) { round(4, (a) => k.sweep(new THREE.CatmullRomCurve3([V(Math.sin(a) * 0.16, 2.47, Math.cos(a) * 0.16), V(Math.sin(a) * 0.13, 2.56, Math.cos(a) * 0.13), V(Math.sin(a) * 0.07, 2.64, Math.cos(a) * 0.07), V(Math.sin(a) * 0.05, 2.76, Math.cos(a) * 0.05)]).getPoints(12), (t) => 0.026 * (1 - t * 0.75), f, 8)); round(24, (a) => k.ball(0.014, f, Math.sin(a) * 0.435, 2.08, Math.cos(a) * 0.435, 1, 1, 1, 8)); k.tube([[0, 2.06, 0], [0, 1.21, 0]], 0.0035, { color: 0xdfeaf0, rough: 0.05 }, 1, 6).grit(1.5) }
} }

/** Double bench of the Paris boulevards: two seats back to back on cast legs, thick green boards. */
const benchParis: Recipe = { make(k) {
  const f = enamel(0x2c4a35, 0.42), wood: Finish = { ...TEAK, color: 0x3a553b, rough: 0.55 }, W = 2.3
  for (const x of [-0.82, 0.82]) {
    for (const s of [-1, 1]) {
      const p = (l: [number, number][]): P3[] => l.map(([z, y]) => [x, y, s * z])
      k.rank = 10; k.strap(p([[0.36, 0.012], [0.32, 0.1], [0.2, 0.22], [0.19, 0.34], [0.26, 0.41], [0.38, 0.425]]), 0.05, 0.03, f, bend, 30); k.rank = 1
      k.strap(p([[0.4, 0.4], [0.2, 0.405], [0.03, 0.4]]), 0.05, 0.026, f, bend, 14).strap(p([[0.03, 0.4], [0.05, 0.58], [0.045, 0.72], [0.02, 0.84]]), 0.044, 0.024, f, bend, 18).ball(0.03, f, x, 0.018, s * 0.365, 0.9, 0.6, 1.5, 12)
      if (k.fine) k.strap(p([[0.19, 0.3], [0.1, 0.28], [0.06, 0.2], [0.11, 0.16], [0.15, 0.2], [0.12, 0.23]]), 0.03, 0.014, f, bend, 26)
    }
    k.box(0.05, 0.05, 0.1, 0.008, f, x, 0.842, 0).box(0.05, 0.28, 0.05, 0.008, f, x, 0.26, 0).strap([[x, 0.1, -0.14], [x, 0.16, 0], [x, 0.1, 0.14]], 0.04, 0.02, f, bend, 12)
  }
  for (const s of [-1, 1]) {
    for (const [z, w] of [[0.135, 0.15], [0.305, 0.15]]) k.box(W, 0.034, w, 0.008, wood, 0, 0.437, s * z, 0.03 * s)
    k.box(W, 0.13, 0.026, 0.007, wood, 0, 0.7, s * 0.072, -0.03 * s)
    if (k.fine) for (const x of [-0.82, 0.82]) { for (const z of [0.1, 0.17, 0.27, 0.34]) k.ball(0.009, STEEL, x, 0.4545, s * z, 1, 0.4, 1, 8); for (const y of [0.665, 0.735]) k.ball(0.009, STEEL, x, y, s * 0.086, 1, 1, 0.4, 8) }
  }
  k.card('scribble', 0.3, 0.1, front(0.3, 0.7, -0.0865), wood)
  if (k.fine) for (const x of [-0.82, 0.82]) k.grit(0.3, 0.9, x)
} }

/** Hoop on a post with a see-through bag, so that everybody sees what is in it. */
const binBag: Recipe = { shapes: 2, make(k, _l, shape) {
  const f = enamel(0x33483d, 0.42), bag: Finish = { color: shape ? 0xb9c68a : 0xc6cfc4, rough: 0.18 }, r = 0.21, H = 0.98
  k.turn([[0.075, 0], [0.075, 0.012], [0.04, 0.03], [0.03, 0.04], [0.03, 1.12], [0.036, 1.13], [0.03, 1.16], [0, 1.17]], f, { z: 0.27, seg: 22 })
  for (const y of [H, 0.3]) k.add(new THREE.TorusGeometry(r, 0.012, k.far ? 3 : 8, k.far ? 8 : 40).rotateX(Math.PI / 2).translate(0, y, 0), f)
  for (const y of [H, 0.3]) k.box(0.05, 0.05, 0.08, 0.006, f, 0, y, 0.235)
  if (!k.far) round(3, (a) => k.tube([[Math.sin(a) * r, H, Math.cos(a) * r], [Math.sin(a) * r, 0.3, Math.cos(a) * r]], 0.006, f, 1, 8), 0.5)
  k.turn([[r, 0.29], [r - 0.02, 0.275], [0, 0.27]], f, { seg: 30 })
  k.box(0.34, 0.012, 0.3, 0.006, f, 0, 1.13, 0.1).box(0.13, 0.078, 0.006, 0.002, enamel(0x1d6b45, 0.4), 0, 1.07, -0.216).card('fr-bin', 0.12, 0.072, front(0, 1.07, -0.2195), enamel(0x1d6b45, 0.4))
  // Bag folded over the hoop, bulging above its load
  const N = k.far ? 6 : k.mid ? 14 : 44, rows = k.far ? 4 : 13, pos: number[] = [], ix: number[] = [], load = shape ? 0.62 : 0.42
  for (let j = 0; j <= rows; j++) for (let i = 0; i < N; i++) { const t = j / rows, a = (i / N) * 6.2832, y = H + 0.012 - t * 0.66, full = y - 0.33 < load * 0.8 ? 1 : 0.72, w = (Math.sin(a * 9 + t * 5) * 0.4 + Math.sin(a * 17 - t * 9) * 0.3) * 0.012 * (k.far ? 0 : 1), R = (t < 0.03 ? r + 0.018 : (r - 0.012) * (0.82 + 0.18 * full) * (t > 0.92 ? Math.sqrt(Math.max(0.05, 1 - ((t - 0.92) / 0.08) ** 2)) : 1)) + w; pos.push(Math.sin(a) * R, y, Math.cos(a) * R) }
  for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); ix.push(a, a + N, b, b, a + N, b + N) }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals()
  if (k.far) k.add(g, { ...bag, color: 0x8f9684 }); else k.clear(g, shape ? 0xc8d490 : 0xdfe8e2, 0.42).turn([[r + 0.026, H - 0.11], [r + 0.024, H - 0.01], [r + 0.016, H + 0.016], [r - 0.006, H + 0.014]], bag, { seg: 40, flutes: 18, depth: 0.006 })
  if (!k.far) for (let i = 0; i < (k.mid ? 9 : 26); i++) { const a = k.rnd() * 6.28, q = Math.sqrt(k.rnd()) * 0.13, y = 0.34 + (i / 26) * load, c = [0xd9d2c0, 0xb3352a, 0x2d5f9c, 0x8a6a42, 0xe4e1d8, 0x3a3f42, 0xc7a53a][i % 7]; if (i % 3) k.box(0.05 + k.rnd() * 0.08, 0.02 + k.rnd() * 0.06, 0.05 + k.rnd() * 0.08, 0.006, { color: c, rough: 0.6 }, Math.sin(a) * q, y, Math.cos(a) * q, k.rnd() * 3, k.rnd() * 3, k.rnd()); else k.turn([[0, 0], [0.028, 0], [0.036, 0.09], [0.037, 0.1], [0, 0.102]], { color: c, rough: 0.5 }, { m: at(Math.sin(a) * q, y, Math.cos(a) * q, k.rnd() * 3, 0, k.rnd() * 3), seg: 14 }) }
  if (k.fine) round(4, (a) => k.bolt([Math.sin(a) * 0.055, 0.012, 0.27 + Math.cos(a) * 0.055], [0, 1, 0], 0.006), 0.78); k.grit(0.6)
} }

/** Docking posts for shared bicycles and their terminal. Bicycles stand towards the road. */
const dock: Recipe = { swap: 32, make(k) {
  const f = enamel(0x4b5053, 0.4), light: Finish = { color: 0x35d86a, rough: 0.2, glow: 1.2 }
  for (let i = 0; i < 4; i++) {
    const x = -1.5 + i * 0.72, s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0.11, 0.62); s.quadraticCurveTo(0.09, 0.8, -0.06, 0.79); s.quadraticCurveTo(-0.13, 0.77, -0.13, 0.62)
    k.box(0.24, 0.016, 0.44, 0.004, GALV, x, 0.008, 0.03).extrude(s, 0.12, 0.014, f, at(x + 0.06, 0.012, 0, 0, Math.PI / 2).multiply(at(0, 0, -0.12)), 14)
    k.box(0.05, 0.16, 0.05, 0.008, BLACK, x, 0.52, -0.15).box(0.03, 0.05, 0.03, 0.004, STEEL, x, 0.52, -0.18).box(0.05, 0.01, 0.05, 0.003, i === 2 ? { ...light, color: 0xe8361f } : light, x, 0.797, 0.03).card('number', 0.06, 0.04, front(x, 0.68, -0.141), WHITE)
    if (k.fine) { for (const z of [-0.15, 0.2]) for (const q of [-0.09, 0.09]) k.bolt([x + q, 0.016, z], [0, 1, 0], 0.007); k.grit(0.4, 0.6, x) }
  }
  const x = 1.42
  k.box(0.52, 0.018, 0.36, 0.004, GALV, x, 0.009, 0).box(0.46, 1.95, 0.17, 0.03, f, x, 0.99, 0).box(0.36, 0.56, 0.008, 0.004, { color: 0x101418, rough: 0.08 }, x, 1.28, -0.087)
  k.card('line-map', 0.32, 0.3, front(x, 1.38, -0.0915), { rough: 0.1, glow: 1.25 }).card('code', 0.09, 0.09, front(x + 0.09, 1.12, -0.0915), WHITE).box(0.1, 0.05, 0.02, 0.006, STEEL, x - 0.08, 1.12, -0.092).box(0.08, 0.006, 0.02, 0, HOLE, x - 0.08, 1.12, -0.096).card('bike', 0.26, 0.26, front(x, 1.72, -0.0868), f).card('timetable', 0.32, 0.46, at(x, 1.3, 0.0868), WHITE).card('stickers', 0.24, 0.17, front(x, 0.6, -0.0868), f)
  k.grit(0.8, 0.6, x)
} }

/** Way down to the underground: stairs between railings. Paris in green cast iron with amber lamps and an enamel name; New York with globes. */
const metro: Recipe = { local: ['fr', 'us'], swap: 45, cull: 280, midAt: 12, make(k, land) {
  const us = land === 'us', f = enamel(us ? 0x1f4a36 : 0x2f5a44, 0.36), L = SHAFT[1] * 2, W = SHAFT[0] * 2, N = 11, step = 0.17, run = 0.31, deep = N * step, stone = granite(us ? 0x8f8d88 : 0xb5ad9e)
  // Below the ground only faces that look into the shaft; material.ts cuts off what the paving would hide. Stairs start at -z.
  const z0 = -L / 2, tile: Finish = { color: 0xd9d6cb, rough: 0.25 }, sheet = (w: number, h: number, m: THREE.Matrix4, g: Finish) => k.add(new THREE.PlaneGeometry(w, h), g, m), dim = (c: number, y: number): Finish => ({ color: new THREE.Color(c).multiplyScalar(Math.max(0.05, 1 + y * 0.52)).getHex(), rough: 0.85 })
  if (k.far) sheet(W, L, at(0, 0.006, 0, -Math.PI / 2), { color: 0x1a1a19, rough: 0.95 })
  else {
    k.box(W, 0.02, 0.3, 0.004, stone, 0, -0.008, z0 + 0.15)
    for (let i = 0; i < N; i++) { const z = z0 + 0.3 + i * run, y = -(i + 1) * step; sheet(W, run + 0.02, at(0, y, z + run / 2, -Math.PI / 2), dim(0xa8a297, y)); sheet(W, 0.045, at(0, y + 0.002, z + run - 0.02, -Math.PI / 2), dim(0xd9b531, y)) }
    for (let i = 0; i < 4; i++) { // light fades on the way down
      const h = deep / 4, y = -(i + 0.5) * h
      sheet(W, h, at(0, y, L / 2, 0, Math.PI), dim(i ? 0xd9d6cb : 0x8f8c84, y)); for (const s of [-1, 1]) sheet(L, h, at(s * W / 2, y, 0, 0, (-s * Math.PI) / 2), dim(i ? 0xd9d6cb : 0x8f8c84, y))
    }
    void tile; for (const s of [-1, 1]) k.sweep([V(s * (W / 2 - 0.09), 0.9, z0 + 0.12), V(s * (W / 2 - 0.09), 0.9 - deep, z0 + 0.3 + N * run)], 0.02, us ? f : STEEL, 10)
  }
  // Kerb and railing on three sides
  const kerb = us ? 0.16 : 0.34
  for (const s of [-1, 1]) k.box(0.2, kerb, L + 0.2, 0.014, stone, s * (W / 2 + 0.1), kerb / 2, 0)
  k.box(W + 0.4, kerb, 0.2, 0.014, stone, 0, kerb / 2, L / 2 + 0.1)
  const top = us ? 1.14 : 1.06, n = 6, posts: [number, number][] = [...Array.from({ length: n + 1 }, (_, i): [number, number] => [-(W / 2 + 0.1), z0 + 0.02 + (i / n) * (L + 0.08)]), ...Array.from({ length: n + 1 }, (_, i): [number, number] => [W / 2 + 0.1, z0 + 0.02 + (i / n) * (L + 0.08)]), [-W / 6, L / 2 + 0.1], [W / 6, L / 2 + 0.1]]
  for (const [x, z] of posts) k.turn([[0.04, kerb], [0.04, kerb + 0.03], [0.024, kerb + 0.06], [0.022, top - 0.03], [0.036, top], [0.036, top + 0.02], [0.012, top + 0.07], [0, top + 0.08]], f, { x, z, seg: 14 })
  const rail = (a: THREE.Vector3, b: THREE.Vector3) => {
    k.sweep([a.clone().setY(top - 0.02), b.clone().setY(top - 0.02)], 0.02, f, 10).sweep([a.clone().setY(kerb + 0.1), b.clone().setY(kerb + 0.1)], 0.012, f, 8)
    const l = a.distanceTo(b), m = Math.round(l / (us ? 0.115 : 0.36)), up = b.clone().sub(a).normalize()
    if (k.far) return
    for (let i = 0; i < m; i++) {
      const c = a.clone().lerp(b, (i + 0.5) / m)
      if (us) k.sweep([c.clone().setY(kerb + 0.1), c.clone().setY(top - 0.03)], 0.0075, f, k.mid ? 3 : 6)
      else { // whiplash shield between the bars
        const p = (u: number, y: number) => c.clone().addScaledVector(up, u).setY(y), q = (l: [number, number][]) => new THREE.CatmullRomCurve3(l.map(([u, y]) => p(u, y))).getPoints(k.mid ? 6 : 18)
        k.sweep(q([[-0.15, kerb + 0.1], [-0.16, kerb + 0.35], [-0.09, top - 0.2], [0, top - 0.1], [0.09, top - 0.2], [0.16, kerb + 0.35], [0.15, kerb + 0.1]]), 0.012, f, 6)
        if (k.fine) k.sweep(q([[-0.12, kerb + 0.14], [-0.02, kerb + 0.24], [0.09, kerb + 0.36], [0.05, kerb + 0.5], [-0.05, kerb + 0.48], [-0.05, kerb + 0.38], [0.01, kerb + 0.37]]), 0.008, f, 5).ball(0.03, f, c.x, kerb + 0.47, c.z, 0.7, 1.5, 0.7, 10)
      }
    }
  }
  for (const s of [-1, 1]) rail(V(s * (W / 2 + 0.1), 0, z0 + 0.02), V(s * (W / 2 + 0.1), 0, L / 2 + 0.1))
  rail(V(-W / 2 - 0.1, 0, L / 2 + 0.1), V(W / 2 + 0.1, 0, L / 2 + 0.1))
  // The gate posts
  for (const s of [-1, 1]) {
    const x = s * (W / 2 + 0.1), z = z0 - 0.06
    if (us) k.turn([[0.09, 0], [0.09, 0.3], [0.07, 0.34], [0.05, 0.4], [0.045, 2.1], [0.07, 2.14], [0.1, 2.18], [0.1, 2.22]], f, { x, z, seg: 24 }).ball(0.21, { color: s < 0 ? 0xe9f1e4 : 0x3fae68, rough: 0.16, glow: 0.5 }, x, 2.42, z, 1, 1, 1, 34).turn([[0.215, 2.41], [0.215, 2.43]], f, { x, z, seg: 34 })
    else {
      k.sweep(new THREE.CatmullRomCurve3([V(x, 0, z), V(x, 1.4, z), V(x + s * 0.05, 2.3, z), V(x - s * 0.04, 2.95, z - 0.05), V(x - s * 0.24, 3.2, z - 0.24), V(x - s * 0.36, 3.08, z - 0.38)]).getPoints(k.far ? 5 : 30), (t) => 0.075 - t * 0.045, f, 14)
      k.turn([[0.12, 0], [0.12, 0.1], [0.09, 0.18], [0.075, 0.4]], f, { x, z, seg: 18, flutes: k.fine ? 7 : 0, depth: 0.012 }).ball(0.1, { color: 0xe98a2a, rough: 0.16, glow: 0.8 }, x - s * 0.375, 2.98, z - 0.4, 0.8, 1.35, 0.8, 22).turn([[0.085, 2.99], [0.08, 3.04], [0.055, 3.09], [0.03, 3.13], [0, 3.14]], f, { x: x - s * 0.375, z: z - 0.4, seg: 16 })
    }
  }
  const sy = us ? 1.9 : 2.5
  k.box(W + (us ? 0.1 : 0.16), us ? 0.4 : 0.36, 0.05, 0.012, us ? BLACK : enamel(0xd8b63e, 0.35), 0, sy, z0 - 0.06)
  for (const m of [front(0, sy, z0 - 0.0865), at(0, sy, z0 - 0.0335)]) k.card(us ? 'us-subway' : 'fr-metro', W, us ? 0.38 : 0.34, m, { color: us ? 0x111214 : 0x2b5a3c, rough: 0.3 })
  k.box(0.6, 0.8, 0.03, 0.008, f, W / 2 + 0.215, 0.76, 0.5, 0, Math.PI / 2).card('line-map', 0.72, 0.54, at(W / 2 + 0.232, 0.78, 0.5, 0, Math.PI / 2), { rough: 0.25 }).card('scribble', 0.5, 0.3, at(-W / 2 - 0.2015, us ? 0.09 : 0.18, -0.6, 0, -Math.PI / 2), stone)
} }

export const WEST_A = { 'pillar-container': container, 'fountain-wallace': wallace, 'bench-paris': benchParis, 'bin-bag': binBag, 'dock-bike': dock, 'metro-entrance': metro } as const
export { V, round, bend }
void [ANTHRACITE, BRASS, CREAM, GREY_WOOD, ALU]; export type { Picture }
