import * as THREE from 'three'
import type { Finish } from '../kit'
import { BRASS, HOLE, STEEL, TEAK, WHITE, enamel, plastic, type Recipe } from './finishes'
import { StreetKit, at, front, type P3 } from './kit'

const GREEN = enamel(0x24382e, 0.42), CHINA: Finish = { color: 0xf3f1ea, rough: 0.12 }, CANE: Finish = { color: 0xa9743c, rough: 0.42 }

/** The other face of a sheet */
function turnOver(g: THREE.BufferGeometry) {
  const ix = g.index!
  for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a) }
  g.computeVertexNormals()
  return g
}

/** Marble bistro table on a cast foot, or a square wooden one. */
function table(k: StreetKit, x: number, z: number, square: boolean) {
  const T = (o: StreetKit) => {
    o.turn([[0, 0.012], [0.05, 0.03], [0.036, 0.07], [0.028, 0.12], [0.03, 0.3], [0.04, 0.34], [0.03, 0.38], [0.026, 0.62], [0.045, 0.68], [0.06, 0.7], [0, 0.705]], GREEN, { seg: 22 })
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, p = (r: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r]; o.strap([p(0.02, 0.13), p(0.09, 0.1), p(0.17, 0.04), p(0.225, 0.016)], 0.03, 0.022, GREEN, [Math.cos(a), 0, -Math.sin(a)], 14).ball(0.022, GREEN, ...p(0.235, 0.014), 1.2, 0.6, 1.2, 10); if (!o.far) o.strap([p(0.03, 0.62), p(0.1, 0.66), p(0.2, 0.7)], 0.02, 0.008, GREEN, [Math.cos(a), 0, -Math.sin(a)], 10) }
  }
  const t = k.sub(); T(t)
  if (square) for (let i = 0; i < 6; i++) t.box(0.7, 0.024, 0.112, 0.005, TEAK, 0, 0.727, -0.29 + i * 0.116)
  else {
    t.turn([[0, 0.705], [0.29, 0.705], [0.298, 0.71], [0.298, 0.722], [0.29, 0.73], [0, 0.73]], { color: 0xdedbd4, rough: 0.2 }, { seg: 44 }).turn([[0.297, 0.706], [0.304, 0.708], [0.304, 0.724], [0.297, 0.727]], BRASS, { seg: 44 })
    t.pic('marble', new THREE.CircleGeometry(0.291, k.far ? 10 : 40).rotateX(-Math.PI / 2), { color: 0xdedbd4, rough: 0.16 }, at(0, 0.7306, 0))
  }
  if (k.fine) {
    const y = square ? 0.739 : 0.731
    cup(t, -0.12, y, -0.1); cup(t, 0.13, y, 0.09, 2)
    // Sugar pot, ashtray, folded menu
    t.turn([[0, 0], [0.028, 0], [0.03, 0.05], [0.026, 0.054], [0.026, 0.02], [0, 0.02]], STEEL, { seg: 18, m: at(0.06, y, -0.05) }).turn([[0, 0], [0.045, 0], [0.048, 0.02], [0.04, 0.02], [0.036, 0.008], [0, 0.008]], { color: 0x9c2b22, rough: 0.2 }, { seg: 22, m: at(-0.04, y, 0.13) })
    for (const s of [-1, 1]) t.card('cafe-card', 0.09, 0.126, at(-0.02, y + 0.064, 0.02 + s * 0.022, s * -0.3, s < 0 ? Math.PI : 0), WHITE)
  }
  k.include(t, at(x, 0, z))
}
/** Cup, saucer, spoon and what is left of the coffee. */
function cup(k: StreetKit, x: number, y: number, z: number, turn = 0) {
  const m = at(x, y, z, 0, turn)
  k.turn([[0, 0], [0.035, 0], [0.062, 0.009], [0.066, 0.013], [0.06, 0.012], [0.03, 0.005], [0, 0.005]], CHINA, { m, seg: 26 }).turn([[0, 0.008], [0.017, 0.008], [0.02, 0.014], [0.032, 0.035], [0.034, 0.056], [0.0315, 0.056], [0.029, 0.034], [0, 0.03]], CHINA, { m, seg: 24 })
  k.turn([[0.031, 0.047], [0, 0.0475]], { color: 0x3b2113, rough: 0.12 }, { m, seg: 18 })
  k.add(new THREE.TorusGeometry(0.013, 0.0032, 7, 14).translate(0.041, 0.035, 0), CHINA, m).add(new THREE.CapsuleGeometry(0.002, 0.07, 3, 6).rotateX(Math.PI / 2).translate(-0.045, 0.013, 0.005), STEEL, m).add(new THREE.SphereGeometry(0.01, 10, 6).scale(0.75, 0.3, 1.2).translate(-0.045, 0.014, 0.045), STEEL, m)
}
/** Woven bistro chair with a bent-cane frame. The sitter looks towards -z. */
function rattan(o: StreetKit, k: StreetKit, m: THREE.Matrix4) {
  if (o.far) return farChair(k, m, 0xa9685a, CANE)
  const c = CANE, leg = (x: number, z: number, y1 = 0.45, dx = 0, dz = 0): void => { o.tube([[x + dx, 0, z + dz], [x, y1, z]], 0.0125, c, 1, 10); o.turn([[0, 0], [0.0145, 0], [0.0145, 0.02], [0.012, 0.022]], { color: 0x1a1a1a, rough: 0.8 }, { x: x + dx, z: z + dz, seg: 12 }) }
  leg(-0.17, -0.16, 0.45, -0.012, -0.03); leg(0.17, -0.16, 0.45, 0.012, -0.03)
  // Hoop: up from one back foot, round the top and down
  o.tube([[-0.16, 0, 0.24], [-0.165, 0.42, 0.19], [-0.19, 0.66, 0.225], [-0.15, 0.84, 0.265], [0, 0.9, 0.28], [0.15, 0.84, 0.265], [0.19, 0.66, 0.225], [0.165, 0.42, 0.19], [0.16, 0, 0.24]], 0.0135, c, 54, 11)
  o.turn([[0.19, 0.438], [0.212, 0.44], [0.216, 0.452], [0.212, 0.464], [0.19, 0.466]], c, { seg: 36 })
  o.pic('rattan', new THREE.CircleGeometry(0.2, 32).rotateX(-Math.PI / 2), { color: 0xb88a55, rough: 0.55 }, at(0, 0.464, 0)).pic('rattan', new THREE.CircleGeometry(0.2, 24).rotateX(Math.PI / 2), { color: 0xb88a55, rough: 0.55 }, at(0, 0.44, 0))
  // Back panel, bowed to the sitter
  const N = 10, back = new THREE.PlaneGeometry(0.33, 0.33, N, N), p = back.attributes.position
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.165, v = p.getY(i) / 0.33 + 0.5; p.setXYZ(i, p.getX(i) * (1 - 0.18 * v * v), p.getY(i) - u * u * 0.03 * v, 0.03 * (1 - u * u) + (v - 0.5) * 0.03) }
  back.computeVertexNormals()
  for (const s of [0, Math.PI]) { const g = back.clone(); if (s) turnOver(g); o.pic('rattan', g, { color: 0xb88a55, rough: 0.55 }, at(0, 0.67, 0.222 - (s ? 0.004 : 0), 0.13)) }
  o.tube([[-0.185, 0.51, 0.2], [0, 0.505, 0.235], [0.185, 0.51, 0.2]], 0.009, c, 14, 8)
  for (const [a, b] of [[[-0.18, 0.2, -0.175], [0.18, 0.2, -0.175]], [[-0.175, 0.16, -0.17], [-0.165, 0.16, 0.22]], [[0.175, 0.16, -0.17], [0.165, 0.16, 0.22]], [[-0.165, 0.24, 0.21], [0.165, 0.24, 0.21]]] as [P3, P3][]) o.tube([a, b], 0.008, c, 1, 8)
  for (const s of [-1, 1]) o.tube([[s * 0.172, 0.2, -0.175], [s * 0.13, 0.36, -0.17], [s * 0.06, 0.43, -0.172]], 0.007, c, 12, 7)
  k.include(o, m)
}
/** A chair at a distance: two sheets on four legs */
function farChair(k: StreetKit, m: THREE.Matrix4, color: number, legs: Finish) {
  k.rank = 20
  for (const s of [0, Math.PI]) k.add(new THREE.PlaneGeometry(0.4, 0.4).rotateX(Math.PI / 2 + s).translate(0, 0.46, 0), { color, rough: 0.55 }, m).add(new THREE.PlaneGeometry(0.4, 0.3).rotateY(s).translate(0, 0.72, 0.24), { color, rough: 0.55 }, m)
  for (const x of [-0.18, 0.18]) for (const z of [-0.2, 0.22]) k.sweep([new THREE.Vector3(x, 0, z).applyMatrix4(m), new THREE.Vector3(x, z > 0 ? 0.6 : 0.45, z).applyMatrix4(m)], 0.014, legs, 3)
  k.rank = 1
}
/** Folding garden chair: steel frame, painted boards. */
function folding(o: StreetKit, k: StreetKit, m: THREE.Matrix4, color: number) {
  if (o.far) return farChair(k, m, color, GREEN)
  const f = GREEN, w = { ...plastic(color, 0.5), surf: 'metal-painted' } as const
  for (const s of [-1, 1]) { o.strap([[s * 0.19, 0.01, -0.22], [s * 0.19, 0.45, 0.14], [s * 0.19, 0.84, 0.29]], 0.022, 0.009, f, [0, 0.6, -0.8], 20).strap([[s * 0.17, 0.01, 0.26], [s * 0.17, 0.45, -0.17]], 0.022, 0.009, f, [0, 0.6, 0.8]).bolt([s * 0.196, 0.23, 0], [s, 0, 0], 0.007) }
  for (let i = 0; i < 7; i++) o.box(0.4, 0.014, 0.046, 0.005, w, 0, 0.462, -0.17 + i * 0.056)
  for (const [y, z] of [[0.62, 0.212], [0.71, 0.246], [0.8, 0.28]]) o.box(0.4, 0.055, 0.012, 0.005, w, 0, y, z - 0.008, 0.36)
  o.tube([[-0.17, 0.1, 0.22], [0.17, 0.1, 0.22]], 0.006, f, 1, 8).tube([[-0.19, 0.12, -0.14], [0.19, 0.12, -0.14]], 0.006, f, 1, 8)
  k.include(o, m)
}

/** Greek taverna chair: blue painted frame, seat of plaited rush */
function taverna(o: StreetKit, k: StreetKit, m: THREE.Matrix4) {
  const f: Finish = { surf: 'wood', color: 0x2f6fae, rough: 0.6 }
  if (o.far) return farChair(k, m, 0x4a7fae, f)
  for (const s of [-1, 1]) { o.turn([[0, 0], [0.014, 0], [0.018, 0.44], [0, 0.445]], f, { x: s * 0.18, z: -0.18, seg: 10 }).sweep([new THREE.Vector3(s * 0.17, 0, 0.21), new THREE.Vector3(s * 0.17, 0.45, 0.18), new THREE.Vector3(s * 0.17, 0.9, 0.25)], 0.016, f, 8); for (const y of [0.14, 0.27]) o.tube([[s * 0.18, y, -0.18], [s * 0.17, y, 0.2]], 0.009, f, 1, 7) }
  for (const y of [0.2, 0.32]) o.tube([[-0.18, y, -0.18], [0.18, y, -0.18]], 0.009, f, 1, 7); o.tube([[-0.17, 0.24, 0.195], [0.17, 0.24, 0.195]], 0.009, f, 1, 7)
  for (const [y, z, h] of [[0.6, 0.202, 0.05], [0.72, 0.221, 0.05], [0.85, 0.241, 0.07]]) o.box(0.33, h, 0.014, 0.005, f, 0, y, z, 0.15)
  // Rush: four triangles meeting in the middle, each in cords
  const n = o.mid ? 3 : 9
  for (let q = 0; q < 4; q++) { const t = at(0, 0.445, 0, 0, q * 1.5708); for (let i = 0; i < n; i++) { const r = ((i + 0.5) / n) * 0.19; o.add(new THREE.BoxGeometry(r * 2, 0.022, 0.19 / n - 0.002), { color: [0xc8a868, 0xb99a5a, 0xd2b478][i % 3], rough: 0.9 }, t.clone().multiply(at(0, 0, -r))) } }
  k.include(o, m)
}
/** Stackable aluminium armchair with a woven plastic seat */
function alu(o: StreetKit, k: StreetKit, m: THREE.Matrix4) {
  const f = { ...STEEL, color: 0xc2c6c8, rough: 0.35 }
  if (o.far) return farChair(k, m, 0x9aa0a2, f)
  for (const s of [-1, 1]) o.pipe([[s * 0.25, 0, -0.24], [s * 0.255, 0.66, -0.2], [s * 0.255, 0.67, 0.14], [s * 0.24, 0, 0.26]], 0.0125, f, 0.06, 9)
  o.pipe([[-0.24, 0.3, 0.2], [-0.21, 0.84, 0.26], [0.21, 0.84, 0.26], [0.24, 0.3, 0.2]], 0.0125, f, 0.07, 9).pipe([[-0.24, 0.44, 0.19], [-0.23, 0.455, -0.2], [0.23, 0.455, -0.2], [0.24, 0.44, 0.19]], 0.0115, f, 0.05, 9)
  const strip = { color: 0xb9bdb8, rough: 0.5 }; for (let i = 0; i < (o.mid ? 4 : 10); i++) { const w = o.mid ? 0.09 : 0.034; o.box(0.46, 0.005, w, 0.002, strip, 0, 0.46, -0.18 + i * (o.mid ? 0.095 : 0.038)).box(0.44, w, 0.005, 0.002, strip, 0, 0.5 + i * (o.mid ? 0.088 : 0.034), 0.228 + i * (o.mid ? 0.0095 : 0.0038), 0.11) }
  k.include(o, m)
}

/** Rattan and marble most places; blue taverna chairs round a covered table in Greece, aluminium on Spanish squares */
const set: Recipe = { local: ['gr', 'es'], make(k, land) {
  if (k.fine) k.grit(1.7, 1.2)
  if (land === 'gr') {
    const blue: Finish = { surf: 'wood', color: 0x2f6fae, rough: 0.6 }, cloth: Finish = { color: 0xf1efe6, rough: 0.9 }
    for (const x of [-0.32, 0.32]) for (const z of [-0.32, 0.32]) k.box(0.045, 0.7, 0.045, 0.004, blue, x, 0.35, z)
    k.box(0.76, 0.03, 0.76, 0.006, blue, 0, 0.715, 0).box(0.8, 0.006, 0.8, 0.002, cloth, 0, 0.733, 0); for (const s of [-1, 1]) k.box(0.8, 0.13, 0.004, 0.001, cloth, 0, 0.67, s * 0.4).box(0.004, 0.13, 0.8, 0.001, cloth, s * 0.4, 0.67, 0)
    if (!k.far) { for (const s of [-1, 1]) for (const q of [0.62, 0.7]) k.box(0.802, 0.012, 0.0055, 0, { color: 0x2f6fae, rough: 0.9 }, 0, q, s * 0.4); k.turn([[0, 0], [0.036, 0], [0.042, 0.04], [0.04, 0.1], [0.026, 0.14], [0.03, 0.19], [0.027, 0.19], [0.022, 0.14], [0, 0.13]], { color: 0xb8632c, rough: 0.35 }, { m: at(0.05, 0.736, 0.06), seg: 18 }); for (const [x, z] of [[-0.14, -0.1], [0.2, -0.08]]) k.turn([[0, 0], [0.026, 0], [0.03, 0.08], [0.028, 0.08], [0.024, 0.006], [0, 0.006]], { color: 0xdfeaea, rough: 0.05 }, { m: at(x, 0.736, z), seg: 14 }); k.turn([[0, 0], [0.05, 0], [0.09, 0.012], [0.086, 0.014], [0, 0.006]], CHINA, { m: at(-0.08, 0.736, 0.14), seg: 20 }); for (let i = 0; i < 7; i++) k.ball(0.011, { color: i % 2 ? 0x4a4a22 : 0x2f2030, rough: 0.25 }, -0.08 + Math.sin(i * 2.4) * 0.02 * Math.sqrt(i), 0.752, 0.14 + Math.cos(i * 2.4) * 0.02 * Math.sqrt(i), 1, 1, 1.2, 7) }
    taverna(k.sub(), k, at(-0.6, 0, 0.1, 0, -1.45)); taverna(k.sub(), k, at(0.59, 0, 0.14, 0, 1.25)); taverna(k.sub(), k, at(0.06, 0, 0.64, 0, 0.1)); return
  }
  if (land === 'es') {
    const f = { ...STEEL, color: 0xc2c6c8, rough: 0.35 }
    k.turn([[0.34, 0.71], [0.35, 0.715], [0.35, 0.735], [0.34, 0.74], [0, 0.738]], f, { seg: 40 }).turn([[0.028, 0.06], [0.028, 0.71]], f, { seg: 16 }); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785; k.strap([[Math.sin(a) * 0.02, 0.09, Math.cos(a) * 0.02], [Math.sin(a) * 0.15, 0.06, Math.cos(a) * 0.15], [Math.sin(a) * 0.29, 0.015, Math.cos(a) * 0.29]], 0.035, 0.018, f, [Math.cos(a), 0, -Math.sin(a)], 10) }
    if (!k.far) { cup(k, -0.12, 0.74, -0.08); k.turn([[0, 0], [0.022, 0], [0.032, 0.14], [0.03, 0.14], [0, 0.12]], { color: 0xd9962a, rough: 0.08 }, { m: at(0.12, 0.74, 0.05), seg: 14 }).turn([[0.0305, 0.12], [0.031, 0.142], [0, 0.146]], { color: 0xf6f1e2, rough: 0.8 }, { m: at(0.12, 0.74, 0.05), seg: 14 }).box(0.09, 0.09, 0.06, 0.008, STEEL, 0.02, 0.785, 0.17) }
    alu(k.sub(), k, at(-0.57, 0, 0.1, 0, -1.45)); alu(k.sub(), k, at(0.55, 0, 0.14, 0, 1.25)); alu(k.sub(), k, at(0.02, 0, -0.62, 0, 3.0)); return
  }
  table(k, 0, 0, false)
  rattan(k.sub(), k, at(-0.52, 0, 0.12, 0, -1.45)); rattan(k.sub(), k, at(0.5, 0, 0.18, 0, 1.25))
} }

/** Parasol canvas: eight sagging gores between the ribs, upper and lower face, a scalloped edge hanging down, and the ribs. */
export function canopy(k: StreetKit, x: number, z: number, { R, top, low, cloth, wood }: { R: number; top: number; low: number; cloth: Finish[]; wood: Finish }) {
  const n = 8, M = k.far ? 1 : k.mid ? 3 : 6, S = k.far ? 1 : k.mid ? 3 : 6, C = at(x, 0, z)
  const at0 = (gore: number, u: number, t: number): P3 => { const a0 = (gore / n) * 6.2832, a1 = ((gore + 1) / n) * 6.2832, r = t * R, sx = Math.sin(a0) * (1 - u) + Math.sin(a1) * u, sz = Math.cos(a0) * (1 - u) + Math.cos(a1) * u; return [sx * r, top + (low - top) * Math.pow(t, 0.92) - Math.sin(u * Math.PI) * 0.05 * t, sz * r] }
  cloth.forEach((f, tone) => {
    const pos: number[] = [], idx: number[] = []
    for (const side of [0, 1]) for (let g = tone; g < n; g += cloth.length) {
      const base = pos.length / 3
      for (let i = 0; i <= S; i++) for (let j = 0; j <= M; j++) { const p = at0(g, j / M, i / S); pos.push(p[0], p[1] - side * 0.004, p[2]) }
      for (let i = 0; i < S; i++) for (let j = 0; j < M; j++) { const a = base + i * (M + 1) + j, b = a + M + 1; idx.push(...(side ? [a, b + 1, b, a, a + 1, b + 1] : [a, b, b + 1, a, b + 1, a + 1])) }
      const h = pos.length / 3
      for (let j = 0; j <= M; j++) { const p = at0(g, j / M, 1), q = side ? 0.996 : 1; pos.push(p[0] * q, p[1] - side * 0.004, p[2] * q, p[0] * q * 1.004, p[1] - 0.13 - Math.sin((j / M) * Math.PI * 2 - Math.PI / 2) * 0.018, p[2] * q * 1.004) }
      for (let j = 0; j < M; j++) { const a = h + j * 2; idx.push(...(side ? [a, a + 3, a + 1, a, a + 2, a + 3] : [a, a + 1, a + 3, a, a + 3, a + 2])) }
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    k.add(g, f, C)
  })
  if (!k.fine) return
  const drop = top - low, y = (r: number) => top - drop * Math.pow(r / R, 0.92) - 0.02
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, p = (r: number, h: number) => new THREE.Vector3(x + Math.sin(a) * r, h, z + Math.cos(a) * r), tip = p(R - 0.005, low - 0.012)
    k.sweep([p(0.03, y(0.03)), p(R * 0.5, y(R * 0.5)), p(R - 0.02, y(R))], 0.007, wood, 4).sweep([p(0.04, top - drop * 1.25), p(R * 0.52, y(R * 0.52))], 0.006, wood, 4).ball(0.012, wood, tip.x, tip.y, tip.z)
  }
}

/** Square table under a 2.7 m parasol with four chairs. The canvas takes the instance colour. */
const parasol: Recipe = { swap: 32, make(k) {
  table(k, 0, 0, true)
  const seats: [number, number, number][] = [[-0.62, 0.05, -1.5], [0.64, -0.04, 1.62], [0.05, 0.63, 0.06], [-0.06, -0.66, 3.3]]
  for (const [x, z, r] of seats) folding(k.sub(), k, at(x, 0, z, 0, r), 0x8fa08a)
  const cloth: Finish = { color: 0xffffff, rough: 0.85, paint: true }, pole = { ...TEAK, color: 0xa88358 }
  k.turn([[0, 0], [0.24, 0], [0.25, 0.02], [0.25, 0.07], [0.235, 0.09], [0.05, 0.11], [0.04, 0.13], [0.04, 0.3], [0.026, 0.31]], { surf: 'concrete', color: 0x9b978e, rough: 0.9 }, { seg: 32 })
  k.rank = 20
  k.turn([[0.022, 0.1], [0.022, 2.7], [0.03, 2.71], [0.034, 2.77], [0.02, 2.82], [0, 2.83]], pole, { seg: 16 })
  k.rank = 1
  canopy(k, 0, 0, { R: 1.4, top: 2.72, low: 2.16, cloth: [cloth], wood: pole })
  k.turn([[0.024, 1.98], [0.045, 1.985], [0.045, 2.045], [0.024, 2.05]], pole, { seg: 18 }).turn([[0.024, 2.6], [0.04, 2.61], [0.04, 2.68], [0.024, 2.69]], pole, { seg: 18 })
} }

/** Leaf: two triangles folded along the rib. */
export function leaves(k: StreetKit, n: number, size: number, colors: number[], place: (i: number) => { p: THREE.Vector3; n: THREE.Vector3 }) {
  for (const [c, color] of colors.entries()) {
    const pos: number[] = [], nor: number[] = [], q = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3()
    for (let i = c; i < n; i += colors.length) {
      const o = place(i), N = o.n.clone().add(q.set(k.rnd() - 0.5, k.rnd() - 0.2, k.rnd() - 0.5).multiplyScalar(1.3)).normalize(), s = size * (0.7 + k.rnd() * 0.6)
      t.set(k.rnd() - 0.5, k.rnd() - 0.5, k.rnd() - 0.5).cross(N).normalize(); b.crossVectors(N, t)
      const v = (u: number, w: number, h: number) => { const r = o.p.clone().addScaledVector(t, u * s).addScaledVector(b, w * s).addScaledVector(N, h * s); return [r.x, r.y, r.z] }
      const tip = v(1, 0, -0.1), stem = v(-1, 0, 0), l = v(0, 0.55, 0.18), r = v(0, -0.55, 0.18)
      pos.push(...stem, ...r, ...tip, ...stem, ...tip, ...l, ...stem, ...tip, ...r, ...stem, ...l, ...tip)
      // Shade like the bush it belongs to, not like loose confetti
      const m = o.n.clone().lerp(N, 0.45).normalize()
      for (let e = 0; e < 12; e++) nor.push(m.x, m.y, m.z)
    }
    k.add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)), { color, rough: 0.55 })
  }
}

/** Round concrete bowl of grasses and lavender, the town's own */
function bowl(k: StreetKit) {
  k.turn([[0, 0], [0.34, 0], [0.36, 0.02], [0.5, 0.36], [0.54, 0.44], [0.54, 0.5], [0.52, 0.52], [0.47, 0.52], [0.46, 0.47]], { surf: 'concrete', color: 0xa9a498, rough: 0.9 }, { seg: 40 }).turn([[0.47, 0.46], [0, 0.475]], { surf: 'earth', color: 0x3b2c20, rough: 0.95 }, { seg: 20 })
  if (k.far) { k.rank = 8; k.ball(0.42, { color: 0x6f7f4a, rough: 0.9 }, 0, 0.62, 0, 1, 0.75, 1).ball(0.3, { color: 0x7a6aa0, rough: 0.9 }, 0, 0.86, 0, 1.1, 0.5, 1.1); k.rank = 1; return }
  const n = k.mid ? 160 : 900, col = [0x6f8a42, 0x8a9a52, 0x5a7a3a, 0xa8a060], sets: number[][] = [[], [], [], []]
  for (let i = 0; i < n; i++) { const a = k.rnd() * 6.283, r0 = Math.sqrt(k.rnd()) * 0.4, h = 0.28 + k.rnd() * 0.3, b = a + (k.rnd() - 0.5) * 1.6, lean = 0.12 + k.rnd() * 0.3, w = k.mid ? 0.014 : 0.006, x = Math.sin(a) * r0, z = Math.cos(a) * r0, dx = Math.sin(b) * lean, dz = Math.cos(b) * lean, sx = Math.cos(b) * w, sz = -Math.sin(b) * w, y = 0.47
    const p = [x - sx, y, z - sz], q = [x + sx, y, z + sz], u = [x + dx * 0.35 - sx * 0.7, y + h * 0.65, z + dz * 0.35 - sz * 0.7], v = [x + dx * 0.35 + sx * 0.7, y + h * 0.65, z + dz * 0.35 + sz * 0.7], t = [x + dx, y + h * (1 - lean * 0.5), z + dz]; sets[i % 4].push(...p, ...q, ...v, ...p, ...v, ...u, ...u, ...v, ...t, ...q, ...p, ...v, ...v, ...p, ...u, ...v, ...u, ...t) }
  sets.forEach((pos, i) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), nor = new Float32Array(pos.length); for (let j = 0; j < pos.length; j += 3) { const l = Math.hypot(pos[j], 0.6, pos[j + 2]); nor[j] = pos[j] / l; nor[j + 1] = 0.6 / l; nor[j + 2] = pos[j + 2] / l } g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); k.add(g, { color: col[i], rough: 0.8 }) })
  for (let i = 0; i < (k.mid ? 24 : 80); i++) { const a = i * 2.4, r = 0.4 * Math.sqrt((i + 0.5) / (k.mid ? 24 : 80)), x = Math.sin(a) * r * 1.15, z = Math.cos(a) * r * 1.15, h = 0.84 + k.rnd() * 0.14 - r * 0.25; if (k.fine) k.sweep([new THREE.Vector3(x * 0.7, 0.5, z * 0.7), new THREE.Vector3(x, h, z)], 0.0018, { color: 0x7a8f52, rough: 0.8 }, 3); k.add(new THREE.CylinderGeometry(0.004, 0.0095, 0.075, 5, 1), { color: [0x6a58a0, 0x8472b8, 0x5a4890][i % 3], rough: 0.9 }, at(x * 1.03, h + 0.03, z * 1.03, z * 0.35, 0, -x * 0.35)) }
  if (k.fine) { k.wrap('scribble', 0.452, 0.16, 0.32, -0.9, -0.1, { surf: 'concrete', color: 0xa9a498 }).grit(1.3); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + i * 0.035; k.add(new THREE.CapsuleGeometry(0.0038, 0.02, 2, 5).rotateZ(1.57), { color: i % 2 ? 0xd8a060 : 0xe9e4d6, rough: 0.9 }, at(Math.sin(a) * r, 0.482, Math.cos(a) * r, 0, i)) } }
}

/** White orangery box with ball finials: clipped box ball, geraniums round its foot. */
const planter: Recipe = { shapes: 3, make(k, _l, shape) {
  if (shape === 2) return bowl(k)
  const f = enamel(shape ? 0x2f3436 : 0x5d6b62, 0.5), bloom = shape ? [0xf2c53a, 0xf7e2a0, 0xe8a21c] : [0xd0242c, 0xe2404a, 0xc81f3c], w = 0.62, h = 0.54
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.box(0.062, h + 0.08, 0.062, 0.006, f, x * w / 2, 0.02 + (h + 0.08) / 2, z * w / 2).turn([[0.03, 0], [0.034, 0.006], [0.018, 0.014], [0.03, 0.03], [0.034, 0.046], [0.024, 0.066], [0, 0.074]], f, { seg: 18, m: at(x * w / 2, h + 0.1, z * w / 2) }); k.box(0.07, 0.02, 0.07, 0.004, HOLE, x * w / 2, 0.01, z * w / 2) }
  for (let i = 0; i < 4; i++) {
    const r = at(0, 0, 0, 0, (i * Math.PI) / 2), b = (bw: number, bh: number, d: number, x: number, y: number, z: number) => k.add(new THREE.BoxGeometry(bw, bh, d), f, r.clone().multiply(at(x, y, z)))
    b(w, 0.07, 0.034, 0, 0.1, w / 2); b(w, 0.07, 0.034, 0, h + 0.03, w / 2)
    if (k.far) b(w, h - 0.05, 0.02, 0, h / 2 + 0.06, w / 2); else for (let j = 0; j < 6; j++) b(w / 6 - 0.012, h - 0.12, 0.02, (j - 2.5) * (w / 6 - 0.006), h / 2 + 0.065, w / 2 - 0.004)
  }
  k.box(w, 0.02, w, 0, { surf: 'earth', color: 0x3b2c20, rough: 0.95 }, 0, h + 0.01, 0)
  const R = 0.36, cy = h + 0.4
  k.tube([[0, h, 0], [0.01, h + 0.2, 0]], 0.02, { color: 0x5b4a38, rough: 0.9 }, 1, 8)
  if (k.far) { k.rank = 50; for (let i = 0; i < 7; i++) { const a = i * 0.9; k.ball(0.04, { color: bloom[0], rough: 0.7 }, Math.sin(a) * 0.33, h + 0.12, Math.cos(a) * 0.33) } k.rank = 1; k.ball(R, { color: 0x38531f, rough: 0.8 }, 0, cy, 0).box(0.62, 0.12, 0.62, 0, { color: 0x6a5436, rough: 0.8 }, 0, h + 0.05, 0); return }
  k.ball(R * 0.93, { color: 0x1d2c14, rough: 0.95 }, 0, cy, 0, 1, 1, 1, 24)
  if (k.fine) k.grit(1.1)
  const N = k.mid ? 520 : 2500
  leaves(k, N, k.mid ? 0.045 : 0.0225, [0x4f7333, 0x3f6129, 0x5f8540], (i) => { const y = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996, n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); return { p: n.clone().multiplyScalar(R * (0.95 + k.rnd() * 0.085)).add(new THREE.Vector3(0, cy, 0)), n } })
  // Geraniums: round leaves spilling over the rim, umbels on stalks
  const rim = () => { const a = k.rnd() * 6.2832, s = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), r = 0.21 + k.rnd() * 0.14; return new THREE.Vector3(Math.sin(a) * s * r, h + 0.03 + k.rnd() * 0.1 - Math.max(0, r - 0.31) * 1.6, Math.cos(a) * s * r) }
  leaves(k, k.mid ? 160 : 560, k.mid ? 0.06 : 0.034, [0x55803a, 0x476f33], () => { const p = rim(); return { p, n: new THREE.Vector3(p.x * 1.6, 0.6, p.z * 1.6).normalize() } })
  for (let i = 0; i < 26; i++) {
    const p = rim().add(new THREE.Vector3(0, 0.07 + k.rnd() * 0.05, 0)), c = bloom[i % 3]
    if (k.fine) k.tube([[p.x * 0.95, p.y - 0.1, p.z * 0.95], [p.x, p.y, p.z]], 0.002, { color: 0x5c7a3c }, 1, 4)
    if (k.mid) { k.ball(0.032, { color: c, rough: 0.7 }, p.x, p.y, p.z, 1, 0.8, 1, 5); continue }
    for (let j = 0; j < 15; j++) { const y = 1 - j / 11, r = Math.sqrt(Math.max(0, 1 - y * y)), a = j * 2.4, n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), m = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.026), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), new THREE.Vector3(1, 1, 1)); k.add(new THREE.CircleGeometry(0.0125, 5).rotateX(-Math.PI / 2), { color: c, rough: 0.6 }, m) }
  }
} }

/** A stack of moulded armchairs, the kind found everywhere. They take the instance colour. */
const chairs: Recipe = { make(k) {
  const f: Finish = { color: 0xffffff, rough: 0.38, paint: true }, one = k.sub(), N = k.far ? 2 : k.mid ? 4 : 10
  // Seat and back as one bent shell with slots, two faces
  const shell = (off: number, flip: boolean) => {
    const g = new THREE.PlaneGeometry(1, 1, N, k.far ? 4 : k.mid ? 8 : 18), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + 0.5, s = v * 0.98, dish = u * u
      // Path: front lip, seat, bend, back
      const [y, z] = s < 0.06 ? [0.405 + s * 0.6, -0.235 + s * 0.2] : s < 0.48 ? [0.442 - (s - 0.06) * 0.07, -0.225 + (s - 0.06) * 1.0] : s < 0.6 ? [0.413 + Math.pow((s - 0.48) / 0.12, 1.7) * 0.075, 0.195 + Math.sin(((s - 0.48) / 0.12) * 1.45) * 0.045] : [0.488 + (s - 0.6) * 0.92, 0.24 + (s - 0.6) * 0.24]
      const half = s < 0.5 ? 0.215 + s * 0.02 : 0.225 - Math.pow((s - 0.5) * 2, 3) * 0.05
      p.setXYZ(i, u * half, y + (s < 0.55 ? dish * 0.018 : 0) - off - (s > 0.93 ? dish * (s - 0.93) * 0.5 : 0), z - (s > 0.55 ? dish * 0.035 : 0) + off * 0.4)
    }
    g.computeVertexNormals()
    return flip ? turnOver(g) : g
  }
  one.rank = 5
  one.add(shell(0, true), f).add(shell(0.005, false), f)
  one.rank = 1
  if (k.fine) for (let i = -3; i <= 3; i++) one.box(0.013, 0.24, 0.004, 0.001, HOLE, i * 0.045, 0.69, 0.2855 - (i * i) / 9 * 0.012, 0.255)
  for (const s of [-1, 1]) {
    // Angled channel legs, arm in one sweep from front leg to back
    one.strap([[s * 0.262, 0, -0.255], [s * 0.25, 0.3, -0.235], [s * 0.255, 0.58, -0.215], [s * 0.262, 0.645, -0.17], [s * 0.262, 0.655, 0.02], [s * 0.24, 0.66, 0.2], [s * 0.2, 0.68, 0.272]], 0.05, 0.007, f, [0, 0.3, 1], 24)
    one.strap([[s * 0.25, 0, 0.29], [s * 0.225, 0.3, 0.24], [s * 0.21, 0.47, 0.215]], 0.05, 0.007, f, [0, 0, 1], 12)
    one.box(0.012, 0.055, 0.44, 0.004, f, s * 0.232, 0.41, -0.01).box(0.055, 0.006, 0.2, 0.003, f, s * 0.262, 0.66, -0.06)
  }
  one.box(0.44, 0.05, 0.012, 0.004, f, 0, 0.395, -0.228)
  const n = k.far ? 3 : 5
  for (let i = 0; i < n; i++) k.include(one, at((k.rnd() - 0.5) * 0.012, i * (0.34 / (n - 1)), -i * 0.012, 0.012 * i, (k.rnd() - 0.5) * 0.03))
} }

/** Market crates: slatted wood and vented plastic, stacked by hand. */
export function crate(k: StreetKit, m: THREE.Matrix4, w = 0.5, d = 0.34, h = 0.2, wood = true, color = 0x2f6aa8) {
  const o = k.sub(), f: Finish = wood ? { surf: 'wood', color: 0xb99a6d, rough: 0.82 } : { color, rough: 0.42 }
  if (wood) {
    const n = h > 0.24 ? 3 : 2, b = h / n
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const y = b * (i + 0.5); o.box(w, b - 0.018, 0.009, 0, f, 0, y, s * (d / 2 - 0.004)); if (!k.far || i === 0) o.box(0.009, b - 0.018, d - 0.02, 0, f, s * (w / 2 - 0.02), y, 0) }
    for (const x of [-1, 1]) for (const z of [-1, 1]) if (!k.far) o.box(0.032, h + 0.012, 0.02, 0, f, x * (w / 2 - 0.034), h / 2, z * (d / 2 - 0.019))
    for (let i = 0; i < (k.far ? 1 : 4); i++) o.box(w - 0.02, 0.007, k.far ? d : d / 4 - 0.012, 0, f, 0, 0.006, k.far ? 0 : (i - 1.5) * (d / 4))
  } else {
    for (const s of [-1, 1]) {
      o.box(w, 0.035, 0.014, 0.004, f, 0, h - 0.018, s * (d / 2)).box(w, 0.03, 0.014, 0.004, f, 0, 0.015, s * (d / 2)).box(0.014, 0.035, d, 0.004, f, s * (w / 2), h - 0.018, 0).box(0.014, 0.03, d, 0.004, f, s * (w / 2), 0.015, 0)
      if (k.far) { o.box(w, h, 0.01, 0, f, 0, h / 2, s * (d / 2)).box(0.01, h, d, 0, f, s * (w / 2), h / 2, 0); continue }
      for (let i = 0; i <= 12; i += k.mid ? 2 : 1) o.box(i % 4 ? 0.007 : 0.02, h - 0.04, 0.01, 0, f, (i / 12 - 0.5) * (w - 0.02), h / 2, s * (d / 2))
      for (let i = 0; i <= 8; i += k.mid ? 2 : 1) o.box(0.01, h - 0.04, i % 4 ? 0.007 : 0.02, 0, f, s * (w / 2), h / 2, (i / 8 - 0.5) * (d - 0.02))
      o.box(w, 0.012, 0.01, 0, f, 0, h * 0.52, s * (d / 2)).box(0.01, 0.012, d, 0, f, s * (w / 2), h * 0.52, 0)
    }
    o.box(w - 0.01, 0.008, d - 0.01, 0, f, 0, 0.008, 0)
  }
  k.include(o, m)
}
const crates: Recipe = { shapes: 2, make(k, _l, shape) {
  if (k.fine) k.grit(1.5, 0.9)
  if (shape) { // pallet with flattened boxes and a sack truck's worth of bottle crates
    const w: Finish = { surf: 'wood', color: 0xa98a62, rough: 0.85 }, card: Finish = { color: 0xa87f52, rough: 0.92 }
    for (let i = 0; i < 7; i++) k.box(1.2, 0.022, 0.1, 0.002, w, 0, 0.133, (i - 3) * 0.116); for (const z of [-0.35, 0, 0.35]) for (const x of [-0.53, 0, 0.53]) k.box(0.145, 0.078, 0.1, 0.002, w, x, 0.061, z); for (const z of [-0.35, 0, 0.35]) k.box(1.2, 0.022, 0.1, 0.002, w, 0, 0.011, z)
    crate(k, at(-0.36, 0.145, -0.02, 0, 0.03), 0.4, 0.3, 0.27, false, 0x9c2a22); crate(k, at(-0.35, 0.42, -0.01, 0, -0.04), 0.4, 0.3, 0.27, false, 0x9c2a22); crate(k, at(-0.37, 0.695, 0, 0, 0.06), 0.4, 0.3, 0.27, false, 0x2f6f3f)
    if (!k.far) for (let i = 0; i < 12; i++) k.turn([[0, 0], [0.028, 0], [0.03, 0.15], [0.012, 0.2], [0.012, 0.25], [0.014, 0.253], [0.013, 0.262], [0, 0.262]], { color: i % 5 ? 0x3a4a22 : 0x4a2a14, rough: 0.1 }, { m: at(-0.37 + ((i % 4) - 1.5) * 0.09, 0.71, (Math.floor(i / 4) - 1) * 0.085, 0, 0, 0), seg: 10 })
    for (let i = 0; i < (k.far ? 2 : 9); i++) k.box(0.52 - k.rnd() * 0.06, k.far ? 0.08 : 0.014, 0.62 - k.rnd() * 0.1, 0.002, { ...card, color: [0xa87f52, 0xb58c5e, 0x9a744a][i % 3] }, 0.26 + (k.rnd() - 0.5) * 0.05, 0.155 + i * (k.far ? 0.08 : 0.0165), (k.rnd() - 0.5) * 0.06, 0, (k.rnd() - 0.5) * 0.16)
    k.box(0.36, 0.26, 0.3, 0.003, card, 0.24, 0.435, 0.02, 0, 0.2).box(0.05, 0.002, 0.302, 0, { color: 0xc9ab7a, rough: 0.4 }, 0.24, 0.5655, 0.02, 0, 0.2).card('label', 0.12, 0.084, at(0.24, 0.45, 0.02, 0, 0.2).multiply(front(0.06, 0, -0.151)), WHITE)
    return
  }
  crate(k, at(-0.24, 0, 0.02, 0, 0.06), 0.52, 0.36, 0.29, false, 0x2c5f9e); crate(k, at(-0.25, 0.29, 0.01, 0, -0.05), 0.52, 0.36, 0.29, false, 0xb93327); crate(k, at(-0.23, 0.58, 0.03, 0, 0.12), 0.52, 0.36, 0.2)
  crate(k, at(0.33, 0, 0, 0, -0.1), 0.52, 0.36, 0.2); crate(k, at(0.34, 0.205, 0.01, 0, -0.02), 0.52, 0.36, 0.2)
  crate(k, at(0.36, 0.58, -0.02, Math.PI / 2, 0.05), 0.52, 0.34, 0.2)
  k.pic('newspaper', new THREE.PlaneGeometry(0.22, 0.3).rotateX(-Math.PI / 2), WHITE, at(0.32, 0.225, -0.01, 0.05, 0.6))
} }

export const CAFE_RECIPES = { 'cafe-set': set, 'cafe-parasol': parasol, 'planter': planter, 'chair-plastic': chairs, 'crates': crates }
