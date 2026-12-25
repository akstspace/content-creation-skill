import * as THREE from 'three'
import type { Finish } from '../kit'
import { ANTHRACITE, IRON_GREEN, STEEL, TEAK, enamel, granite, type Recipe } from './finishes'
import { at, front, type P3, type StreetKit } from './kit'

const UP: P3 = [1, 0, 0]
/** Turned coach-bolt head on a slat */
const stud = (k: StreetKit, x: number, y: number, z: number, d: P3, f = { color: 0x7d8384, metal: 0.9, rough: 0.4 }) => { if (k.fine) k.add(new THREE.SphereGeometry(0.0095, 8, 3, 0, 6.3, 0, 1.5), f, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()), new THREE.Vector3(1, 0.55, 1))) }

/** Seat and back of boards along one side profile; returns nothing, puts a bolt at every support. */
function boards(k: StreetKit, rows: { y: number; z: number; tilt: number; w: number }[], len: number, t: number, at0: number[], f = TEAK, fresh = -1) {
  for (const [i, { y, z, tilt, w }] of rows.entries()) {
    const s = 1 - k.rnd() * 0.004
    k.box(len * s, t, w, 0.007, fresh === i ? { ...f, color: 0xc09a68, rough: 0.7 } : f, (k.rnd() - 0.5) * 0.004, y, z, tilt)
    const n: P3 = [0, Math.cos(tilt), Math.sin(tilt)]
    for (const x of at0) for (const q of w > 0.075 ? [-0.24, 0.24] : [0]) stud(k, x, y + n[1] * t * 0.5 - Math.sin(tilt) * q * w, z + n[2] * t * 0.5 + Math.cos(tilt) * q * w, n)
  }
}

/** Modern park bench: flat steel frames, eleven narrow slats that roll over from seat to back, one armrest at each end. */
const slat: Recipe = { shapes: 2, make(k, _l, shape) {
  const f = ANTHRACITE, w = 1.8, x = 0.72
  const side: P3[] = [[0, 0.405, -0.275], [0, 0.415, -0.2], [0, 0.4, -0.05], [0, 0.39, 0.07], [0, 0.43, 0.145], [0, 0.56, 0.185], [0, 0.72, 0.235], [0, 0.84, 0.275]]
  for (const s of [-1, 1]) {
    const m = (p: P3[]): P3[] => p.map(([, y, z]) => [s * x, y, z])
    k.strap(m(side), 0.05, 0.012, f, UP, k.far ? 18 : 40)
    k.rank = 20
    k.strap(m([[0, 0.012, -0.24], [0, 0.4, -0.215]]), 0.05, 0.012, f, UP); k.strap(m([[0, 0.012, 0.2], [0, 0.44, 0.155]]), 0.05, 0.012, f, UP)
    k.rank = 1
    k.box(0.07, 0.012, 0.52, 0.004, f, s * x, 0.006, -0.02); k.box(0.05, 0.04, 0.4, 0.003, f, s * x, 0.37, -0.03)
    for (const z of [-0.255, 0.215]) k.bolt([s * x, 0.012, z], [0, 1, 0], 0.011)
    k.strap(m([[0, 0.4, -0.24], [0, 0.6, -0.25], [0, 0.655, -0.2], [0, 0.66, 0], [0, 0.66, 0.2]]), 0.045, 0.01, f, UP, 26)
    k.box(0.06, 0.022, 0.36, 0.009, TEAK, s * x, 0.677, -0.01)
  }
  const c = new THREE.CatmullRomCurve3(side.map((p) => new THREE.Vector3(0, p[1], p[2])), false, 'centripetal'), n = k.far ? 6 : 12
  boards(k, Array.from({ length: n }, (_, i) => { const u = 0.03 + (i / (n - 1)) * 0.94, p = c.getPointAt(u), d = c.getTangentAt(u); return { y: p.y + d.z * 0.018, z: p.z - d.y * 0.018, tilt: -Math.atan2(d.y, d.z), w: k.far ? 0.115 : 0.054 } }), w, 0.026, [-x, x], TEAK, shape && !k.far ? 8 : -1) // a slat put in later
  k.box(w - 0.38, 0.03, 0.03, 0.004, f, 0, 0.365, 0.02)
  if (k.fine) {
    for (const s of [-1, 1]) k.grit(0.34, 0.8, s * x, -0.02)
    k.grit(1, 0.5, 0.1, -0.3); gum(k, 5, 0.8, -0.45)
    if (shape) k.card('scribble', 0.32, 0.2, at(0.28, 0.665, 0.198, -0.29, Math.PI), TEAK).card('stickers', 0.09, 0.063, at(-x - 0.031, 0.679, -0.02, 0, -Math.PI / 2).multiply(at(0, 0, 0, -Math.PI / 2)), TEAK, [0.6, 0, 0.36, 0.5])
  }
} }

/** Victorian park bench: cast scroll ends with a lion-paw foot, heavy boards. */
const iron: Recipe = { shapes: 2, local: ['mx'], make(k, land, shape) {
  const f = land === 'mx' ? enamel(0xe6e4da, 0.42) : IRON_GREEN, x = 0.8
  const end = (s: number) => {
    const m = (p: [number, number][]): P3[] => p.map(([z, y]) => [s * x, y, z])
    const W = 0.036
    // Front leg into the arm, back leg into the back post, and scrolls between them.
    k.strap(m([[-0.3, 0.012], [-0.27, 0.1], [-0.21, 0.24], [-0.24, 0.38], [-0.275, 0.5], [-0.25, 0.62], [-0.16, 0.655], [-0.02, 0.63], [0.12, 0.62], [0.2, 0.65]]), W, 0.028, f, UP, 46)
    k.strap(m([[0.34, 0.012], [0.3, 0.12], [0.2, 0.28], [0.165, 0.42], [0.2, 0.6], [0.255, 0.78], [0.29, 0.88]]), W, 0.03, f, UP, 40)
    k.strap(m([[-0.24, 0.395], [-0.1, 0.402], [0.04, 0.392], [0.17, 0.4]]), W, 0.026, f, UP, 20)
    if (!k.far) {
      k.strap(m([[-0.21, 0.24], [-0.1, 0.2], [0.02, 0.23], [0.1, 0.31], [0.05, 0.37], [-0.02, 0.33], [0.015, 0.29]]), 0.026, 0.016, f, UP, 40)
      k.strap(m([[0.21, 0.27], [0.1, 0.18], [-0.02, 0.17], [-0.1, 0.27], [-0.13, 0.34], [-0.17, 0.32], [-0.15, 0.28]]), 0.022, 0.014, f, UP, 40)
      k.strap(m([[-0.23, 0.42], [-0.14, 0.45], [-0.09, 0.53], [-0.13, 0.59], [-0.185, 0.565], [-0.165, 0.52]]), 0.024, 0.015, f, UP, 34)
      k.strap(m([[0.17, 0.43], [0.09, 0.46], [0.03, 0.54], [0.06, 0.6], [0.11, 0.575], [0.09, 0.535]]), 0.024, 0.015, f, UP, 34)
      for (const [z, y, r] of [[0.013, 0.293, 0.018], [-0.152, 0.285, 0.016], [-0.165, 0.522, 0.017], [0.092, 0.538, 0.017]]) k.ball(r, f, s * x, y, z, 1.1, 1, 1, 12)
    }
    for (const [z, r] of [[-0.305, 0.034], [0.345, 0.036]]) k.ball(r, f, s * x, 0.022, z, 0.9, 0.75, 1.35, 14)
    k.ball(0.026, f, s * x, 0.898, 0.294, 1, 1, 1, 14).ball(0.024, f, s * x, 0.652, -0.215, 1, 1, 1, 12)
  }
  end(-1); end(1)
  k.sweep([new THREE.Vector3(-x, 0.21, 0.02), new THREE.Vector3(x, 0.21, 0.02)], 0.009, f, 8)
  const wood = land === 'mx' ? enamel(0xe6e4da, 0.46) : { ...TEAK, color: shape ? 0x7a6a56 : 0x8a5a36, rough: shape ? 0.8 : 0.6 }
  boards(k, [{ y: 0.428, z: -0.2, tilt: 0.04, w: 0.098 }, { y: 0.424, z: -0.092, tilt: 0.03, w: 0.098 }, { y: 0.42, z: 0.016, tilt: 0.03, w: 0.098 }, { y: 0.418, z: 0.118, tilt: 0.02, w: 0.08 }], 1.72, 0.036, [-x, x], wood)
  boards(k, [{ y: 0.575, z: 0.17, tilt: -1.27, w: 0.105 }, { y: 0.705, z: 0.21, tilt: -1.27, w: 0.105 }, { y: 0.83, z: 0.25, tilt: -1.27, w: 0.09 }], 1.72, 0.03, [-x, x], wood, shape ? 1 : -1)
  k.box(0.13, 0.032, 0.005, 0.002, { color: 0xa88445, metal: 0.95, rough: 0.35 }, 0, 0.71, 0.192, 0.3)
  if (k.fine) { for (const s of [-1, 1]) for (const z of [-0.29, 0.33]) k.grit(0.3, 0.3, s * x, z); gum(k, 4, 0.9, -0.5); if (shape) k.card('scribble', 0.3, 0.2, at(-0.4, 0.705, 0.186, -0.3, Math.PI), wood) }
} }

/**
 * Granite bench: two seat blocks with an open joint, bush-hammered below a honed top with a chamfered edge and a drip
 * groove, on three feet that stand back from the front and rest on lead pads.
 */
const stone: Recipe = { shapes: 2, make(k, _l, shape) {
  const top = granite(shape ? 0xa9a59c : 0xb9b3a8, 0.42), rock = granite(shape ? 0x96928a : 0xa8a298, 0.82), foot = granite(0x8d8980, 0.88), lead: Finish = { color: 0x4c4f52, rough: 0.7 }
  for (const s of [-1, 1]) {
    const w = 0.972, x = s * 0.489, y = 0.352
    k.box(w, 0.13, 0.46, 0.006, rock, x, y, 0).box(w + 0.003, 0.03, 0.478, 0.012, top, x, 0.432, 0)
    if (k.fine) { // hammered bands stop short of the arrises; a slot below keeps rain off the feet
      for (const q of [-1, 1]) k.box(w - 0.05, 0.09, 0.008, 0.003, { ...rock, rough: 0.95 }, x, y - 0.004, q * 0.2305)
      k.box(w - 0.04, 0.007, 0.012, 0, { color: 0x2c2a27, rough: 1 }, x, 0.2865, -0.205)
    }
  }
  k.box(0.012, 0.14, 0.45, 0, { color: 0x3c3934, rough: 1 }, 0, 0.352, 0)
  for (const x of [-0.72, 0, 0.72]) k.box(0.2, 0.245, 0.34, 0.008, foot, x, 0.152, 0.01).box(0.21, 0.013, 0.35, 0.003, lead, x, 0.281, 0.01).box(0.26, 0.036, 0.4, 0.007, foot, x, 0.018, 0.01)
  if (!k.fine) return
  // Skate stops, a chipped corner, what people leave behind
  for (const x of [-0.62, 0.62]) k.box(0.045, 0.022, 0.06, 0.006, STEEL, x, 0.452, -0.222).box(0.045, 0.05, 0.006, 0.002, STEEL, x, 0.428, -0.2425)
  k.card('scribble', 0.36, 0.13, at(0.42, 0.35, 0.2355), rock); for (const x of [-0.62, 0.62]) k.card('drip', 0.05, 0.11, front(x, 0.345, -0.2355), rock)
  if (shape) k.card('scribble', 0.44, 0.24, at(-0.3, 0.4475, 0.02, -Math.PI / 2), top).card('stickers', 0.2, 0.12, front(0.3, 0.352, -0.2355), rock, [0, 0, 0.6, 0.7])
  for (const x of [-0.72, 0, 0.72]) k.grit(0.5, 0.62, x, 0)
  gum(k, 6, 0.9, -0.5)
} }
/** Trodden chewing gum on the paving in front of a seat */
function gum(k: StreetKit, n: number, w: number, z: number) { for (let i = 0; i < n; i++) { const r = 0.009 + k.rnd() * 0.012; k.add(new THREE.CircleGeometry(r, 7).rotateX(-Math.PI / 2).scale(1, 1, 0.7 + k.rnd() * 0.5), { color: k.rnd() < 0.5 ? 0x2b2927 : 0x4d4a46, rough: 0.9 }, at((k.rnd() - 0.5) * 2 * w, 0.0042, z + (k.rnd() - 0.5) * 0.5, 0, k.rnd() * 6)) } }

export const BENCH_RECIPES = { 'bench-slat': slat, 'bench-iron': iron, 'bench-stone': stone }
