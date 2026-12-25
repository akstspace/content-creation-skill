import * as THREE from 'three'
import { ANTHRACITE, GALV, HOLE, RUBBER, STEEL, TEAK, enamel, plastic, type Recipe } from './finishes'
import { at, front, type P3 } from './kit'

/** Municipal litter bin: steel drum behind oiled slats, domed lid with an opening to the street. */
const round: Recipe = { make(k) {
  const f = ANTHRACITE, n = k.far ? 0 : 20
  k.turn([[0, 0], [0.19, 0], [0.19, 0.02], [0.17, 0.035], [0.17, 0.06], [0.235, 0.075], [0.235, 0.095]], f, { seg: 36 })
  k.turn([[0.198, 0.79], [0.198, 0.2], [0, 0.18]], { color: 0x101113, rough: 0.8 }, { seg: 28 })
  k.turn([[0.205, 0.09], [0.205, 0.78]], k.far ? { ...TEAK, rough: 0.7 } : HOLE, { seg: 32 })
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.2832; k.box(0.058, 0.68, 0.02, 0.006, TEAK, Math.sin(a) * 0.224, 0.435, Math.cos(a) * 0.224, 0, a) }
  for (const y of [0.17, 0.69]) if (!k.far) k.turn([[0.234, y - 0.016], [0.24, y - 0.014], [0.24, y + 0.014], [0.234, y + 0.016]], f, { seg: 40 })
  // Lid: a ring, four short posts, a dome
  k.turn([[0.2, 0.775], [0.248, 0.775], [0.252, 0.782], [0.252, 0.812], [0.24, 0.82], [0.19, 0.82], [0.185, 0.77]], f, { seg: 40 })
  for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.5708; k.box(0.05, 0.2, 0.014, 0.004, f, Math.sin(a) * 0.222, 0.905, Math.cos(a) * 0.222, 0, a) }
  k.turn([[0, 0.99], [0.236, 0.99], [0.25, 0.994], [0.252, 1.006], [0.24, 1.024], [0.17, 1.062], [0.08, 1.083], [0, 1.088]], f, { seg: 40 })
  k.turn([[0.05, 1.082], [0.05, 1.09], [0, 1.092]], STEEL, { seg: 20 })
  k.turn([[0.225, 0.822], [0.197, 0.826], [0.19, 0.76], [0.17, 0.62], [0, 0.56]], { color: 0x1b1c1e, rough: 0.35 }, { seg: 24 })
  k.wrap('recycle', 0.2425, 0.38, 0.5, -0.25, 0.25, f).wrap('stickers', 0.2435, 0.5, 0.62, 0.7, 1.4, TEAK)
  k.box(0.1, 0.045, 0.03, 0.006, STEEL, 0, 0.8, -0.243).grit(0.85).card('ring', 0.5, 0.5, at(0.1, 0.0045, -0.2, -Math.PI / 2), { color: 0x4a443a })
} }

/** 240 litre household bin with its grips, ribs, axle and hinge. */
const wheelie: Recipe = { make(k) {
  const g = { ...plastic(0xffffff, 0.55), paint: true }, lid = { ...plastic(0xffffff, 0.46), paint: true }
  // Tapered tub: rounded rectangle lofted from the foot to the rim
  const tub = new THREE.BufferGeometry(), pos: number[] = [], idx: number[] = [], rows: P3[] = [[0, 0.2, 0.22], [0.03, 0.215, 0.235], [0.9, 0.268, 0.315], [0.93, 0.27, 0.318], [0.932, 0.287, 0.335], [0.975, 0.289, 0.337], [0.978, 0.27, 0.318]]
  const N = k.far ? 4 : 28
  for (const [y, hx, hz] of rows) for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * 6.2832, c = Math.cos(a), s = Math.sin(a), p = 9, q = Math.pow(Math.abs(c) ** p + Math.abs(s) ** p, -1 / p)
    pos.push(c * q * hx, y + 0.06, s * q * hz + (0.98 - y) * 0.045)
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, b + N, b, a, a + N, b + N) }
  for (let i = 1; i < N - 1; i++) idx.push(0, i, i + 1)
  tub.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tub.setIndex(idx); tub.computeVertexNormals()
  k.add(tub, g)
  k.box(0.5, 0.02, 0.6, 0, HOLE, 0, 0.97, 0)
  if (!k.far) for (const x of [-0.12, 0, 0.12]) k.box(0.018, 0.62, 0.012, 0.004, g, x, 0.42, -0.236, -0.085)
  // Lid, slightly domed, with a lip and front grips
  const s = new THREE.Shape(); s.moveTo(-0.345, 0); s.lineTo(0.35, 0); s.lineTo(0.352, 0.02); s.quadraticCurveTo(0.2, 0.062, 0, 0.066); s.quadraticCurveTo(-0.22, 0.062, -0.36, 0.012); s.lineTo(-0.36, -0.035); s.lineTo(-0.345, -0.035)
  k.extrude(s, 0.588, 0.008, lid, at(0.294, 1.042, 0.005, 0, -Math.PI / 2))
  k.box(0.44, 0.012, 0.035, 0.005, lid, 0, 1.03, -0.365)
  if (!k.far) for (const x of [-0.17, 0.17]) k.box(0.11, 0.008, 0.36, 0.003, lid, x, 1.1, 0)
  k.tube([[-0.24, 1.035, 0.392], [0.24, 1.035, 0.392]], 0.016, g, 1, 12)
  for (const x of [-0.2, 0, 0.2]) k.box(0.035, 0.07, 0.08, 0.008, g, x, 1.03, 0.37)
  k.tube([[-0.31, 0.1, 0.27], [0.31, 0.1, 0.27]], 0.011, GALV, 1, 10)
  for (const q of [-1, 1]) {
    const w = at(q * 0.262, 0.1, 0.27, 0, 0, -Math.PI / 2)
    k.turn([[0.03, -0.024], [0.092, -0.024], [0.1, -0.016], [0.1, 0.016], [0.092, 0.024], [0.03, 0.024]], RUBBER, { m: w, seg: 32 }).turn([[0, -0.018], [0.074, -0.018], [0.07, 0.012], [0.03, 0.012], [0.026, 0.03], [0, 0.03]], plastic(0x23262a), { m: w, seg: 24 })
    if (!k.far) k.turn([[0, 0.028], [0.017, 0.028], [0.014, 0.036], [0, 0.038]], GALV, { m: at(q * 0.262, 0.1, 0.27, 0, 0, (-q * Math.PI) / 2), seg: 14 })
  }
  k.card('recycle', 0.13, 0.13, front(0, 0.74, -0.2885, -0.06), g).card('number', 0.13, 0.085, front(0, 0.56, -0.2735, -0.06), { color: 0xf2f0e8 })
  k.grit(0.8, 0.85).card('scribble', 0.22, 0.13, at(0.263, 0.62, 0.02, 0, Math.PI / 2), g)
} }

/** The wire basket on American corners: flared mesh, three hoops, a flat ring base. */
const mesh: Recipe = { make(k) {
  const f = enamel(0x2d4a3a, 0.42), H = 0.86, r0 = 0.2, r1 = 0.29
  const rad = (y: number) => r0 + (r1 - r0) * Math.pow(y / H, 1.3)
  if (k.far) k.turn([[r0, 0.05], [rad(0.45), 0.45], [r1, H]], { color: 0x33423a, rough: 0.7 })
  else {
    const n = k.mid ? 18 : 40, steps = k.mid ? 3 : 6, wire: [number, number, number][] = []
    for (let i = 0; i <= steps; i++) { const y = 0.05 + (i / steps) * (H - 0.05); wire.push([y, rad(y), 0]) }
    for (let i = 0; i < n; i++) for (const d of [-1, 1]) k.sweep(wire.map(([y, r]) => { const a = (i / n) * 6.2832 + d * y * 0.62; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r) }), k.mid ? 0.0032 : 0.0021, f, 3)
    k.turn([[0, 0.055], [0.19, 0.055], [0.19, 0.062], [0, 0.062]], f, { seg: 30 })
  }
  for (const [y, t] of [[0.05, 0.011], [0.33, 0.006], [0.6, 0.006], [H, 0.013]]) k.turn(Array.from({ length: k.mid ? 5 : 8 }, (_, i) => { const a = (i / (k.mid ? 4 : 7)) * 6.2832; return [rad(y) + Math.cos(a) * t, y + Math.sin(a) * t] as [number, number] }), f, { seg: 44 })
  k.turn([[r0 - 0.02, 0], [r0 + 0.012, 0], [r0 + 0.012, 0.03], [r0 - 0.02, 0.05]], f, { seg: 36 })
  // Liner bag folded over the rim, and what people left in it
  k.turn([[r1 + 0.018, H - 0.075], [r1 + 0.023, H - 0.03], [r1 + 0.021, H + 0.012], [r1, H + 0.02], [r1 - 0.016, H + 0.01], [r1 - 0.03, H - 0.05], [r1 - 0.075, H - 0.25], [0, H - 0.29]], { color: 0x2a2c30, rough: 0.3 }, { seg: 40, flutes: k.fine ? 23 : 0, depth: 0.004 })
  if (!k.far) {
    k.turn([[0, 0], [0.032, 0], [0.042, 0.11], [0.044, 0.113], [0.044, 0.12], [0, 0.124]], { color: 0xe9e4d8, rough: 0.6 }, { m: at(0.06, H - 0.24, -0.05, 0.6, 0, 0.7) })
    k.ball(0.06, { color: 0xc9b48c, rough: 0.9 }, -0.09, H - 0.2, 0.02, 1.2, 0.8, 1, 9).ball(0.05, { color: 0xb7352c, rough: 0.4 }, 0.02, H - 0.21, 0.1, 1.4, 0.6, 1, 8).card('newspaper', 0.2, 0.27, at(-0.02, H - 0.165, -0.03, -1.35, 0.3, 0.5), { color: 0xffffff })
  }
  k.box(0.2, 0.14, 0.004, 0.002, { color: 0x1f5a3c, rough: 0.4 }, 0, 0.47, -rad(0.47) - 0.006, -0.1).card('recycle', 0.12, 0.12, front(0, 0.47, -rad(0.47) - 0.009, 0.1), { color: 0x1f5a3c, rough: 0.4 }).grit(0.9)
} }

export const BIN_RECIPES = { 'bin-round': round, 'bin-wheelie': wheelie, 'bin-mesh': mesh }
