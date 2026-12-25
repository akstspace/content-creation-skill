import * as THREE from 'three'
import { ALU, ANTHRACITE, GALV, STEEL, TEAK, WHITE, plastic, type Recipe } from './finishes'
import type { Picture } from './atlas'
import { at, front, type StreetKit } from './kit'

const LANDS = ['nl', 'us', 'in', 'jp', 'fr', 'gb', 'it', 'es', 'de', 'gr', 'tr', 'cn', 'mx', 'th', 'br', 'ae']
/** National stop sign, `w` across, facing +z before `m`; Germany and Japan have round ones */
function flag(k: StreetKit, land: string, w: number, m: THREE.Matrix4, f: Parameters<StreetKit['card']>[4], fallback: Picture) {
  const n = land ? (`${land}-halt` as Picture) : fallback
  if (land === 'de' || land === 'jp') k.pic(n, new THREE.CircleGeometry(w / 2, k.far ? 10 : 36), f, m); else k.card(n, w, w, m, f)
}

/** Glass shelter, 4.2 m long, 1.5 m deep, open to the road; lit poster case at the -x end, bench inside. */
const shelter: Recipe = { swap: 45, cull: 300, local: LANDS, make(k, land) {
  const f = ANTHRACITE, H = 2.35, L = 2.1, zb = 0.66, zf = -0.42
  for (const x of [-L + 0.06, -0.72, 0.68, L - 0.06]) {
    k.box(0.07, H, 0.07, 0.008, f, x, H / 2, zb).box(0.13, 0.014, 0.16, 0.003, f, x, 0.007, zb)
    if (!k.far) for (const s of [-1, 1]) k.bolt([x, 0.014, zb + s * 0.058], [0, 1, 0], 0.01)
  }
  k.box(0.07, H, 0.07, 0.008, f, L - 0.06, H / 2, zf)
  // Roof: shallow steel tray with a gutter and a lit strip below
  k.box(2 * L + 0.24, 0.05, 1.62, 0.012, f, 0, H + 0.075, -0.06).box(2 * L + 0.28, 0.11, 0.035, 0.01, f, 0, H + 0.075, -0.87).box(2 * L + 0.28, 0.11, 0.035, 0.01, f, 0, H + 0.075, 0.75)
  for (const s of [-1, 1]) k.box(0.035, 0.11, 1.6, 0.01, f, s * (L + 0.125), H + 0.075, -0.06)
  for (const x of [-1.4, 0, 1.4]) k.box(0.05, 0.07, 1.5, 0.006, f, x, H + 0.02, -0.06)
  k.box(2 * L - 0.3, 0.02, 0.09, 0.004, { color: 0xfff0d6, rough: 0.4, glow: 0.7 }, 0, H + 0.035, 0.1)
  k.box(2 * L - 0.1, 0.05, 0.06, 0.006, f, 0, 0.24, zb).box(2 * L - 0.1, 0.05, 0.06, 0.006, f, 0, H - 0.06, zb).box(0.06, 0.05, 1.05, 0.006, f, L - 0.06, 0.24, 0.12).box(0.06, 0.05, 1.05, 0.006, f, L - 0.06, H - 0.06, 0.12)
  // Panes with clamps and a band of frosted squares so nobody walks into them
  const panes: [number, number, number, number][] = [[-1.38, zb, 1.22, 0], [-0.02, zb, 1.3, 0], [1.36, zb, 1.26, 0], [L - 0.06, 0.12, 0.98, 1]]
  for (const [x, z, w, turn] of panes) {
    const m = at(x, 1.26, z, 0, (turn * Math.PI) / 2)
    k.pane(w, 1.98, m, 0xd8ebe4, 0.13)
    k.clear(new THREE.BoxGeometry(w, 0.006, 0.0095).translate(0, 0.99, 0), 0x8fc4b0, 0.55, m).clear(new THREE.BoxGeometry(w, 0.006, 0.0095).translate(0, -0.99, 0), 0x8fc4b0, 0.55, m)
    if (k.far) continue
    for (const y of [0.34, -0.42]) for (let i = 0; i < 15; i++) k.clear(new THREE.PlaneGeometry(0.045, 0.045).translate(((i + 0.5) / 15 - 0.5) * w, y, 0.0056), 0xffffff, 0.6, m).clear(new THREE.PlaneGeometry(0.045, 0.045).rotateY(Math.PI).translate(((i + 0.5) / 15 - 0.5) * w, y, -0.0056), 0xffffff, 0.6, m)
    for (const sx of [-1, 1]) for (const y of [-0.7, 0.7]) k.add(new THREE.BoxGeometry(0.06, 0.05, 0.03), STEEL, m.clone().multiply(at(sx * (w / 2 - 0.012), y, 0)))
  }
  // Poster case, seen from the pavement and from the road, lit from inside
  const c = -L + 0.14, cz = 0.12
  k.box(0.14, 2.08, 1.36, 0.02, f, c, 1.18, cz).box(0.1, 0.14, 1.1, 0.01, f, c, 0.08, cz)
  for (const s of [-1, 1]) {
    k.card(s < 0 ? 'poster-4' : 'poster-6', 1.16, 1.74, at(c + s * 0.0715, 1.2, cz, 0, (s * Math.PI) / 2), { glow: 0.16, rough: 0.35 })
    if (!k.far) k.clear(new THREE.PlaneGeometry(1.24, 1.9).rotateY((s * Math.PI) / 2).translate(c + s * 0.079, 1.19, cz), 0xffffff, 0.05)
    k.box(0.01, 0.045, 1.24, 0.003, STEEL, c + s * 0.073, 2.12, cz)
  }
  // Bench: four boards on brackets from the back posts
  for (let i = 0; i < 4; i++) k.box(1.9, 0.028, 0.088, 0.008, TEAK, 0.62, 0.47, 0.18 + i * 0.1)
  for (const x of [-0.1, 0.62, 1.34]) k.box(0.05, 0.04, 0.46, 0.006, f, x, 0.435, 0.36).box(0.05, 0.42, 0.05, 0.006, f, x, 0.22, 0.42).box(0.12, 0.012, 0.14, 0.003, f, x, 0.006, 0.42)
  for (const x of [0.26, 0.98]) k.pipe([[x, 0.47, 0.16], [x, 0.66, 0.16], [x, 0.66, 0.5], [x, 0.47, 0.5]], 0.013, STEEL, 0.05, 10)
  // Timetable and network map in frames on the glass, line sign on the roof edge
  k.box(0.46, 0.64, 0.03, 0.008, ALU, -1.42, 1.5, zb - 0.03).card('timetable', 0.42, 0.6, front(-1.42, 1.5, zb - 0.0455), { rough: 0.25 }).box(0.74, 0.68, 0.03, 0.008, ALU, -0.02, 1.5, zb - 0.03).card('line-map', 0.69, 0.635, front(-0.02, 1.5, zb - 0.0455), { rough: 0.25 })
  if (land === 'de' || land === 'jp') k.turn([[0, -0.018], [0.245, -0.018], [0.25, 0], [0.245, 0.018], [0, 0.018]], ANTHRACITE, { m: at(1.7, H + 0.42, -0.82, Math.PI / 2), seg: 40 }); else k.box(0.5, 0.5, 0.036, 0.01, ANTHRACITE, 1.7, H + 0.42, -0.82)
  flag(k, land, 0.46, front(1.7, H + 0.42, -0.8395), { ...WHITE, glow: 0.12 }, 'bus-sign'); flag(k, land, 0.46, at(1.7, H + 0.42, -0.8005), { ...WHITE, glow: 0.12 }, 'bus-sign'); k.box(0.05, 0.1, 0.03, 0.004, f, 1.7, H + 0.15, -0.82)
  if (k.fine) for (const x of [-1.4, 0, 1.4]) k.grit(1.2, 0.5, x, zb - 0.05)
  k.card('scribble', 0.4, 0.27, at(-0.75, 1.0, zb + 0.0365), f).card('stickers', 0.2, 0.14, front(L - 0.06, 1.45, zf - 0.0362), f, [0.3, 0, 0.35, 1])
} }

/** A flag on a post with two timetable cases. */
const pole: Recipe = { swap: 32, local: LANDS, make(k, land) {
  const f = GALV
  k.turn([[0, 0], [0.12, 0], [0.12, 0.012], [0.05, 0.03], [0.031, 0.05], [0.0302, 2.86], [0.03, 2.9], [0, 2.905]], f, { seg: 22 })
  if (!k.far) for (let i = 0; i < 4; i++) k.bolt([Math.sin(i * 1.571 + 0.785) * 0.09, 0.016, Math.cos(i * 1.571 + 0.785) * 0.09], [0, 1, 0], 0.01)
  // The flag points into the pavement and is read from both sides along the kerb
  const F = { color: 0xf3b51c, rough: 0.35 }
  const disc = land === 'de' || land === 'jp', fw = disc ? 0.46 : 0.4; if (disc) k.turn([[0, -0.012], [0.235, -0.012], [0.235, 0.012], [0, 0.012]], ALU, { m: at(0, 2.6, 0.265, 0, 0, Math.PI / 2), seg: 40 }); else k.box(0.024, 0.42, 0.42, 0.01, land ? ALU : F, 0, 2.6, 0.245)
  for (const s of [-1, 1]) { flag(k, land, fw, at(s * 0.0128, 2.6, disc ? 0.265 : 0.245, 0, (s * Math.PI) / 2), F, 'bus-flag'); if (!k.far) k.box(0.03, 0.025, 0.05, 0.004, STEEL, 0, 2.6 + s * 0.15, 0.03).bolt([0.015, 2.6 + s * 0.15, 0.045], [1, 0, 0], 0.006) }
  k.box(0.33, 0.48, 0.045, 0.012, ANTHRACITE, 0, 1.52, -0.055).card('timetable-2', 0.29, 0.43, front(0, 1.52, -0.0785), { rough: 0.22 })
  k.box(0.33, 0.48, 0.045, 0.012, ANTHRACITE, 0, 1.52, 0.055).card('line-map', 0.29, 0.43, at(0, 1.52, 0.0785), { rough: 0.22 }, [0.1, 0, 0.62, 1])
  if (!k.far) { k.clear(new THREE.PlaneGeometry(0.31, 0.46).rotateY(Math.PI).translate(0, 1.52, -0.081), 0xffffff, 0.05); for (const y of [1.36, 1.68]) k.turn([[0.03, y - 0.015], [0.037, y - 0.015], [0.037, y + 0.015], [0.03, y + 0.015]], STEEL, { seg: 20 }) }
  k.wrap('stickers', 0.0312, 1.02, 1.12, -2, 1.4, f).wrap('torn', 0.0311, 1.84, 2.02, -1.8, 1.6, f).collar(0.1).grit(0.6)
  // Small litter bin on the post, as they usually have
  k.sector(0.0, 0.15, -1.45, 1.45, 0.62, 0.98, plastic(0x3b4a42, 0.5), 0.006, 0, -0.03).sector(0.0, 0.158, -1.5, 1.5, 0.98, 0.995, ANTHRACITE, 0.003, 0, -0.03)
} }

export const STOP_RECIPES = { 'stop-shelter': shelter, 'stop-pole': pole }
