import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { ALU, BRASS, HOLE, STEEL, WHITE, enamel, plastic, type Recipe } from './finishes'
import { at, front, type StreetKit } from './kit'

const RED = enamel(0xb1161c, 0.24), YELLOW = enamel(0xf3ae0a, 0.32), BLUE = enamel(0x1d3f7a, 0.34), ORANGE = enamel(0xef6a12, 0.34), BLACK = enamel(0x17181a, 0.38)

/** Letter slot in a flat front: dark opening under a hooded flap. */
function slot(k: StreetKit, x: number, y: number, z: number, w: number, f = STEEL) {
  k.box(w + 0.05, 0.085, 0.014, 0.006, f, x, y, z - 0.004).box(w, 0.036, 0.012, 0.002, HOLE, x, y - 0.006, z - 0.0085)
  k.box(w + 0.03, 0.006, 0.034, 0.002, f, x, y + 0.026, z - 0.024, 0.5)
}
/** Shape given as [front/back, height] pushed sideways; -z is the front. */
function profile(k: StreetKit, rows: [number, number][], w: number, bevel: number, f: Parameters<StreetKit['box']>[4], curve?: (s: THREE.Shape) => void) {
  const s = new THREE.Shape(); rows.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y))); curve?.(s)
  k.extrude(s, w - bevel * 2, bevel, f, at(w / 2 - bevel, 0, 0, 0, Math.PI / 2).multiply(at(0, 0, -w + bevel * 2)), 20)
}

/** British pillar box: black foot, cast drum, hooded aperture, door with cipher and times, fluted cap. */
const gb: Recipe = { shapes: 2, make(k, _l, shape) {
  k.turn([[0, 0], [0.25, 0], [0.25, 0.03], [0.243, 0.045], [0.243, 0.17], [0.232, 0.19], [0.215, 0.2]], BLACK, { seg: 48 })
  k.turn([[0.216, 0.198], [0.216, 0.215], [0.208, 0.225], [0.208, 1.24], [0.216, 1.25], [0.22, 1.262], [0.216, 1.275], [0.208, 1.285], [0.208, 1.42], [0.222, 1.432], [0.245, 1.445]], RED, { seg: 48 })
  // Cap: a run of small dentils under a rolled edge, shallow dome
  k.turn([[0.24, 1.442], [0.256, 1.45], [0.262, 1.464], [0.26, 1.5], [0.268, 1.508], [0.272, 1.522], [0.266, 1.538], [0.245, 1.552], [0.19, 1.583], [0.1, 1.604], [0, 1.61]], RED, { seg: 48 })
  if (k.fine) for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832; k.box(0.02, 0.028, 0.012, 0.004, RED, Math.sin(a) * 0.262, 1.482, Math.cos(a) * 0.262, 0, a) }
  // Door, hinged on the left
  k.sector(0.2, 0.217, -0.86, 0.86, 0.27, 1.17, RED, 0.004)
  if (!k.far) {
    k.sector(0.205, 0.2195, -0.8, 0.8, 0.285, 1.155, RED, 0.003)
    for (const y of [0.42, 1.04]) k.tube([[0.171, y - 0.05, -0.144], [0.171, y + 0.05, -0.144]], 0.011, RED, 1, 12).ball(0.012, RED, 0.171, y + 0.055, -0.144, 1, 1, 1, 10)
    k.turn([[0, 0], [0.018, 0], [0.016, 0.007], [0, 0.009]], BRASS, { m: at(-0.136, 0.73, -0.174, -Math.PI / 2), seg: 18 })
  }
  k.wrap('cypher', 0.221, 0.33, 0.6, -0.5, 0.5, RED)
  k.sector(0.21, 0.2225, -0.33, 0.33, 0.83, 1.045, { color: 0x1a1a1a, rough: 0.4 }, 0.002).wrap('post-gb', 0.2255, 0.84, 1.035, -0.31, 0.31, WHITE)
  // Aperture with its rain hood
  k.sector(0.19, 0.2145, -0.68, 0.68, 1.298, 1.4, RED, 0.004).sector(0.2, 0.2165, -0.58, 0.58, 1.322, 1.368, HOLE, 0)
  k.sector(0.2, 0.248, -0.68, 0.68, 1.374, 1.39, RED, 0.004).sector(0.2, 0.226, -0.64, 0.64, 1.3, 1.316, RED, 0.004)
  k.wrap('post-office', 0.2095, 1.185, 1.238, -0.62, 0.62, RED)
  if (k.fine) { k.collar(0.2).grit(0.95); if (shape) k.wrap('scribble', 0.2096, 0.45, 0.72, 1.0, 1.9, RED).wrap('torn', 0.2097, 0.95, 1.15, -2.3, -1.3, RED).wrap('stickers', 0.2097, 0.5, 0.7, -1.9, -0.95, RED) }
} }

/** American collection box: riveted steel with a barrel top on four legs. */
const us: Recipe = { shapes: 2, make(k, _l, shape) {
  const w = 0.52, z0 = -0.27, z1 = 0.27, top = 0.99, b = 0.2
  profile(k, [[z1, b], [z0, b], [z0, top]], w, 0.008, BLUE, (s) => { s.absarc(0, top, 0.27, 0, Math.PI, false) })
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.045, 0.24, 0.045, 0.004, BLUE, x * 0.225, 0.12, z * 0.235).box(0.09, 0.014, 0.09, 0.003, BLUE, x * 0.225, 0.007, z * 0.235)
  for (const x of [-1, 1]) {
    // Folded seam and rivets round the side panel
    if (!k.far) for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI; k.ball(0.007, BLUE, x * 0.261, top + Math.sin(a) * 0.247, -Math.cos(a) * 0.247, 0.6, 1, 1, 8) }
    if (!k.far) for (let i = 0; i < 8; i++) for (const z of [-0.247, 0.247]) k.ball(0.007, BLUE, x * 0.261, 0.24 + i * 0.1, z, 0.6, 1, 1, 8)
    k.card('mail-us', 0.44, 0.26, at(x * 0.2605, 0.78, 0, 0, (x * Math.PI) / 2), BLUE)
  }
  // Pull-down door on the shoulder, with handle and lip
  const m = at(0, top + 0.105, -0.262, 0.42)
  k.add(k.far ? new THREE.BoxGeometry(0.44, 0.24, 0.03) : toCreasedNormals(new THREE.BoxGeometry(0.44, 0.235, 0.022), 0.6), BLUE, m)
  k.box(0.42, 0.012, 0.012, 0.003, HOLE, 0, top - 0.02, -0.274)
  k.pipe([[-0.11, 1.095, -0.268], [-0.11, 1.1, -0.312], [0.11, 1.1, -0.312], [0.11, 1.095, -0.268]], 0.0085, STEEL, 0.02, 10)
  // Lower collection door with a lock, and the pick-up card
  k.box(0.42, 0.52, 0.012, 0.005, BLUE, 0, 0.56, z0 - 0.003).box(0.05, 0.075, 0.016, 0.004, STEEL, 0.17, 0.72, z0 - 0.012)
  if (!k.far) for (const y of [0.36, 0.76]) k.tube([[-0.217, y - 0.04, z0 - 0.008], [-0.217, y + 0.04, z0 - 0.008]], 0.009, BLUE, 1, 10)
  k.card('mail-card', 0.24, 0.17, front(-0.03, 0.66, z0 - 0.0105), WHITE)
  if (k.fine) { for (const x of [-1, 1]) for (const z of [-1, 1]) k.bolt([x * 0.24, 0.014, z * 0.265], [0, 1, 0], 0.008); k.grit(0.85, 0.85); if (shape) k.card('scribble', 0.3, 0.2, front(0.02, 0.43, z0 - 0.0105), BLUE).card('stickers', 0.24, 0.17, at(0.2607, 0.42, 0.05, 0, Math.PI / 2), BLUE).card('scribble', 0.36, 0.25, at(-0.2608, 0.42, 0.02, 0, -Math.PI / 2), BLUE).card('torn', 0.2, 0.14, front(-0.08, 0.86, z0 - 0.0012), BLUE) }
} }

/** Dutch box: two bags, two slots, on a steel post. */
const nl: Recipe = { shapes: 2, make(k, _l, shape) {
  const g = enamel(0x5b6064, 0.5)
  k.turn([[0, 0], [0.12, 0], [0.12, 0.012], [0.052, 0.02], [0.05, 0.72]], g, { seg: 26 })
  if (!k.far) for (let i = 0; i < 4; i++) k.bolt([Math.sin(i * 1.571 + 0.785) * 0.09, 0.012, Math.cos(i * 1.571 + 0.785) * 0.09], [0, 1, 0], 0.01)
  k.box(0.58, 0.6, 0.34, 0.045, ORANGE, 0, 1.0, 0).box(0.62, 0.05, 0.4, 0.022, ORANGE, 0, 1.32, -0.01).box(0.5, 0.03, 0.28, 0.008, g, 0, 0.695, 0)
  k.box(0.52, 0.32, 0.012, 0.006, ORANGE, 0, 0.9, -0.17)
  for (const x of [-0.135, 0.135]) { slot(k, x, 1.18, -0.17, 0.19, plastic(0x23262a, 0.45)); k.box(0.21, 0.05, 0.004, 0.002, WHITE, x, 1.255, -0.171).card('timetable', 0.2, 0.042, front(x, 1.255, -0.1745), WHITE, [0, 0.62, 1, 0.12]) }
  k.card('post-nl', 0.25, 0.22, front(-0.1, 0.9, -0.178), ORANGE).card('post-de-card', 0.12, 0.14, front(0.16, 0.92, -0.178), WHITE)
  k.turn([[0, 0], [0.013, 0], [0.012, 0.006], [0, 0.008]], STEEL, { m: at(0.235, 0.79, -0.176, -Math.PI / 2), seg: 16 })
  for (const s of [-1, 1]) k.card('post-nl', 0.24, 0.21, at(s * 0.2905, 1.02, 0, 0, (s * Math.PI) / 2), ORANGE)
  if (k.fine) { k.collar(0.12).grit(0.7); if (shape) k.card('stickers', 0.17, 0.12, at(0.291, 0.8, 0.03, 0, Math.PI / 2), ORANGE, [0.4, 0, 0.6, 1]).card('scribble', 0.34, 0.23, at(-0.2908, 0.9, 0.02, 0, -Math.PI / 2), ORANGE).card('torn', 0.22, 0.15, front(0.13, 0.8, -0.1782), ORANGE).card('stickers', 0.2, 0.14, front(-0.12, 0.79, -0.1783), ORANGE) }
} }

/** German box: yellow sheet steel with an overhanging curved lid on two feet. */
const de: Recipe = { shapes: 2, make(k, _l, shape) {
  const g = enamel(0x6b7073, 0.5)
  for (const x of [-0.17, 0.17]) k.box(0.05, 0.66, 0.05, 0.006, g, x, 0.33, 0.02).box(0.12, 0.012, 0.16, 0.003, g, x, 0.006, 0.02)
  k.box(0.56, 0.68, 0.36, 0.012, YELLOW, 0, 0.98, 0)
  profile(k, [[0.2, 1.3], [-0.215, 1.3], [-0.215, 1.325]], 0.6, 0.006, YELLOW, (s) => { s.quadraticCurveTo(0.12, 1.42, -0.2, 1.425) })
  k.box(0.5, 0.42, 0.012, 0.005, YELLOW, 0, 0.88, -0.18)
  slot(k, 0, 1.215, -0.18, 0.34, plastic(0x1c1d1e, 0.4)); k.box(0.42, 0.012, 0.05, 0.004, YELLOW, 0, 1.262, -0.2, 0.35)
  k.card('post-de', 0.2, 0.2, front(-0.12, 0.95, -0.1865), YELLOW).card('post-de-card', 0.13, 0.152, front(0.13, 0.95, -0.1865), WHITE)
  if (!k.far) for (const y of [0.74, 1.02]) k.tube([[0.254, y - 0.03, -0.186], [0.254, y + 0.03, -0.186]], 0.007, YELLOW, 1, 8)
  k.turn([[0, 0], [0.014, 0], [0.012, 0.007], [0, 0.009]], STEEL, { m: at(-0.215, 0.88, -0.186, -Math.PI / 2), seg: 16 })
  for (const s of [-1, 1]) k.card('post-de', 0.24, 0.24, at(s * 0.2805, 1.02, 0, 0, (s * Math.PI) / 2), YELLOW)
  if (k.fine) { for (const x of [-0.17, 0.17]) { k.bolt([x + 0.042, 0.012, -0.03], [0, 1, 0], 0.008).bolt([x - 0.042, 0.012, 0.07], [0, 1, 0], 0.008).grit(0.4, 0.45, x, 0) } if (shape) k.card('torn', 0.24, 0.16, at(0.281, 0.78, 0, 0, Math.PI / 2), YELLOW).card('stickers', 0.3, 0.21, front(0, 0.76, -0.1867), YELLOW).card('scribble', 0.34, 0.24, at(-0.2809, 0.8, 0, 0, -Math.PI / 2), YELLOW) }
} }

/** French box: tall yellow case with two slots and a blue name plate. */
const fr: Recipe = { shapes: 2, make(k, _l, shape) {
  const g = enamel(0x4a4f55, 0.5)
  k.box(0.36, 0.05, 0.3, 0.008, g, 0, 0.025, 0.01).box(0.24, 0.42, 0.18, 0.01, g, 0, 0.25, 0.02)
  k.box(0.5, 0.95, 0.36, 0.03, YELLOW, 0, 0.93, 0).box(0.54, 0.045, 0.42, 0.02, YELLOW, 0, 1.425, -0.01).box(0.44, 0.52, 0.012, 0.006, YELLOW, 0, 0.76, -0.18)
  k.box(0.42, 0.11, 0.008, 0.003, enamel(0x1b3f8f, 0.3), 0, 1.34, -0.182).card('post-fr', 0.4, 0.105, front(0, 1.34, -0.1875), enamel(0x1b3f8f, 0.3))
  for (const [x, w] of [[-0.115, 0.17], [0.115, 0.17]]) { slot(k, x, 1.2, -0.182, w, ALU); k.box(0.19, 0.045, 0.004, 0.002, WHITE, x, 1.115, -0.182).card('timetable-2', 0.18, 0.04, front(x, 1.115, -0.1855), WHITE, [0, 0.62, 1, 0.12]) }
  k.card('post-gb', 0.15, 0.195, front(-0.08, 0.84, -0.188), WHITE, [0, 0.16, 1, 0.66]).turn([[0, 0], [0.014, 0], [0.012, 0.007], [0, 0.009]], STEEL, { m: at(0.18, 0.78, -0.187, -Math.PI / 2), seg: 16 })
  if (!k.far) for (const y of [0.58, 0.94]) k.tube([[-0.224, y - 0.035, -0.186], [-0.224, y + 0.035, -0.186]], 0.008, YELLOW, 1, 8)
  if (k.fine) { k.grit(0.8, 0.75); if (shape) k.card('scribble', 0.3, 0.2, at(-0.2505, 0.9, 0, 0, -Math.PI / 2), YELLOW).card('stickers', 0.2, 0.14, at(0.2505, 1.08, 0.02, 0, Math.PI / 2), YELLOW).card('stickers', 0.26, 0.18, front(0.05, 0.6, -0.1866), YELLOW).card('torn', 0.24, 0.17, at(0.2506, 0.7, 0, 0, Math.PI / 2), YELLOW) }
} }

/** Japanese box: red case on a leg, two slots with white cards, postal mark. */
const jp: Recipe = { make(k) {
  const g = enamel(0x9ea2a2, 0.5), f = enamel(0xc9201f, 0.3)
  k.box(0.34, 0.06, 0.34, 0.01, { surf: 'concrete', color: 0xa9a7a0, rough: 0.9 }, 0, 0.03, 0).box(0.24, 0.52, 0.24, 0.012, g, 0, 0.3, 0)
  k.box(0.46, 0.76, 0.42, 0.028, f, 0, 0.94, 0).box(0.49, 0.045, 0.47, 0.018, f, 0, 1.335, -0.01)
  k.box(0.42, 0.18, 0.02, 0.008, f, 0, 1.195, -0.212)
  for (const x of [-0.102, 0.102]) { slot(k, x, 1.215, -0.222, 0.15, STEEL); k.box(0.175, 0.045, 0.004, 0.002, WHITE, x, 1.14, -0.2225) }
  k.box(0.38, 0.44, 0.01, 0.005, f, 0, 0.84, -0.211).card('post-jp', 0.13, 0.156, front(-0.09, 0.94, -0.2175), f).card('post-jp-card', 0.16, 0.137, front(0.085, 0.95, -0.2175), WHITE)
  k.box(0.03, 0.05, 0.02, 0.005, STEEL, 0.155, 0.78, -0.218)
  if (!k.far) for (const y of [0.7, 0.98]) k.tube([[-0.194, y - 0.03, -0.216], [-0.194, y + 0.03, -0.216]], 0.007, f, 1, 8)
  for (const s of [-1, 1]) k.card('post-jp', 0.14, 0.168, at(s * 0.2305, 1.05, 0, 0, (s * Math.PI) / 2), f)
  if (k.fine) k.grit(0.7).bolt([0.13, 0.06, -0.13], [0, 1, 0], 0.007).bolt([-0.13, 0.06, -0.13], [0, 1, 0], 0.007)
} }

/** Indian box: cast drum with a peaked cap, black foot, hand-lettered. */
const ind: Recipe = { make(k) {
  const f = enamel(0xb3261d, 0.42)
  k.turn([[0, 0], [0.24, 0], [0.24, 0.13], [0.225, 0.15], [0.21, 0.155]], BLACK, { seg: 40 })
  k.turn([[0.205, 0.15], [0.205, 1.02], [0.214, 1.03], [0.214, 1.055], [0.205, 1.065], [0.205, 1.24], [0.225, 1.25]], f, { seg: 40 })
  k.turn([[0.222, 1.248], [0.262, 1.255], [0.268, 1.27], [0.262, 1.288], [0.235, 1.3], [0.2, 1.36], [0.12, 1.42], [0.05, 1.445], [0.035, 1.46], [0.034, 1.475], [0.02, 1.5], [0, 1.505]], f, { seg: 40 })
  k.sector(0.2, 0.2145, -0.72, 0.72, 0.28, 0.98, f, 0.004)
  if (!k.far) for (const y of [0.4, 0.86]) k.tube([[0.146, y - 0.04, -0.162], [0.146, y + 0.04, -0.162]], 0.01, f, 1, 10)
  k.sector(0.2, 0.2085, -0.52, 0.52, 1.12, 1.16, HOLE, 0).sector(0.2, 0.245, -0.6, 0.6, 1.17, 1.182, f, 0.003).sector(0.2, 0.216, -0.6, 0.6, 1.098, 1.112, f, 0.003)
  k.wrap('post-in', 0.2182, 0.84, 0.95, -0.64, 0.64, f).wrap('post-gb', 0.2185, 0.55, 0.78, -0.42, 0.42, WHITE).wrap('rust', 0.2184, 0.3, 0.52, -0.7, 0.6, f).wrap('torn', 0.2065, 0.5, 0.72, 1.3, 2.7, f)
  k.box(0.035, 0.05, 0.02, 0.004, BRASS, -0.135, 0.6, -0.172, 0, 0.66)
  k.wrap('scribble', 0.2066, 0.8, 1.0, 1.4, 2.4, f).grit(0.9)
} }

/** British kiosk, 0.92 m square and 2.5 m tall: glazed on three sides, saucer dome on segmental pediments. */
const phone: Recipe = { swap: 38, cull: 260, make(k) {
  const f = RED, y0 = 0.14, y1 = 2.03
  k.box(0.94, 0.1, 0.94, 0.008, { ...BLACK, rough: 0.7 }, 0, 0.05, 0).box(0.92, 0.05, 0.92, 0.01, f, 0, 0.12, 0).box(0.8, 0.02, 0.8, 0, { surf: 'concrete', color: 0x77746e }, 0, 0.15, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    k.box(0.105, y1 - y0, 0.105, 0.012, f, x * 0.4, (y0 + y1) / 2, z * 0.4)
    if (!k.far) k.box(0.03, y1 - y0 - 0.1, 0.112, 0.006, f, x * 0.4, (y0 + y1) / 2, z * 0.4).box(0.112, y1 - y0 - 0.1, 0.03, 0.006, f, x * 0.4, (y0 + y1) / 2, z * 0.4)
  }
  if (k.far) k.box(0.92, 0.21, 0.92, 0, f, 0, 2.13, 0)
  const face = new Array(4).fill(0).map((_, i) => at(0, 0, 0, 0, (i * Math.PI) / 2))
  face.forEach((r, i) => {
    const box = (w: number, hh: number, d: number, x: number, y: number, z: number, g = f) => k.add(new THREE.BoxGeometry(w, hh, d), g, r.clone().multiply(at(x, y, z)))
    if (i === 0) { box(0.7, y1 - y0, 0.03, 0, (y0 + y1) / 2, 0.41) }
    else {
      box(0.7, 0.2, 0.045, 0, 0.27, 0.41); box(0.7, 0.07, 0.045, 0, 1.99, 0.41); box(0.6, 0.12, 0.05, 0, 0.27, 0.412)
      for (const s of [-1, 1]) box(0.045, 1.6, 0.045, s * 0.325, 1.16, 0.41)
      // Wide panes in the middle, narrow margin lights, eight rows
      for (const s of [-1, 1]) box(0.018, 1.6, 0.026, s * 0.195, 1.16, 0.413)
      if (!k.far) for (let j = 1; j < 8; j++) box(0.61, 0.018, 0.026, 0, 0.37 + j * 0.198, 0.413)
      k.pane(0.62, 1.58, r.clone().multiply(at(0, 1.16, 0.405)), 0xe2efe8, 0.12)
    }
    // Lintel, lit sign, pediment
    if (!k.far) { box(0.9, 0.05, 0.05, 0, 2.05, 0.43); box(0.74, 0.135, 0.02, 0, 2.145, 0.447); box(0.92, 0.03, 0.05, 0, 2.225, 0.44) }
    k.card('telephone', 0.68, 0.104, r.clone().multiply(at(0, 2.145, k.far ? 0.464 : 0.4585)), { ...WHITE, glow: 0.22 })
    if (!k.far) for (const s of [-1, 1]) { box(0.72, 0.012, 0.03, 0, 2.145 + s * 0.064, 0.455); for (let j = 0; j < 9; j++) box(0.012, 0.004, 0.01, (j - 4) * 0.03, 2.028, 0.455, HOLE) }
  })
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.1, 0.19, 0.1, 0.01, f, x * 0.41, 2.13, z * 0.41)
  // Sail dome: a sphere cut square, so each side ends in a shallow arch
  const N = k.far ? 3 : 18, R = 0.78, H = 2.24, top = (x: number, z: number) => H + 0.03 + Math.sqrt(R * R - x * x - z * z) - Math.sqrt(R * R - 0.46 * 0.46 * 2)
  const pos: number[] = [], idx: number[] = [], q = (i: number) => (i / N - 0.5) * 0.92
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) pos.push(q(j), top(q(j), q(i)), q(i))
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2) }
  const dome = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); dome.setIndex(idx)
  k.add(toCreasedNormals(dome, 0.6), f)
  for (const r of face) {
    const s = new THREE.Shape(); s.moveTo(-0.46, H - 0.01); s.lineTo(0.46, H - 0.01)
    for (let i = N; i >= 0; i--) s.lineTo(q(i), top(q(i), 0.46))
    k.extrude(s, 0.012, 0, f, r.clone().multiply(at(0, 0, 0.449)))
    if (k.far) continue
    k.sweep(Array.from({ length: 17 }, (_, i) => new THREE.Vector3(q((i / 16) * N), top(q((i / 16) * N), 0.46) - 0.004, 0.462).applyMatrix4(r)), 0.012, f, 8)
    k.add(new THREE.SphereGeometry(0.034, 14, 8), f, r.clone().multiply(at(0, H + 0.075, 0.458))).add(new THREE.TorusGeometry(0.05, 0.007, 6, 20), f, r.clone().multiply(at(0, H + 0.075, 0.461)))
  }
  // Door furniture and the telephone inside
  k.pipe([[0.29, 1.0, -0.44], [0.29, 1.0, -0.475], [0.29, 1.2, -0.475], [0.29, 1.2, -0.44]], 0.009, BRASS, 0.02, 10)
  if (!k.far) for (const y of [0.5, 1.1, 1.7]) k.tube([[-0.345, y - 0.05, -0.452], [-0.345, y + 0.05, -0.452]], 0.01, BRASS, 1, 10)
  k.box(0.62, 1.1, 0.02, 0.004, { color: 0x20211f, rough: 0.5 }, 0, 1.35, 0.385).box(0.6, 0.03, 0.2, 0.006, { color: 0x20211f, rough: 0.5 }, 0, 0.95, 0.28).box(0.24, 0.36, 0.13, 0.014, { color: 0x3a3d3f, rough: 0.35, metal: 0.5 }, 0.06, 1.33, 0.31)
  k.box(0.1, 0.12, 0.012, 0.003, ALU, 0.09, 1.36, 0.243).tube([[-0.02, 1.46, 0.225], [-0.02, 1.38, 0.205], [-0.02, 1.24, 0.225]], 0.018, { color: 0x111213, rough: 0.35 }, 10, 12).ball(0.028, { color: 0x111213, rough: 0.35 }, -0.02, 1.465, 0.235, 1, 0.8, 1).ball(0.028, { color: 0x111213, rough: 0.35 }, -0.02, 1.235, 0.235, 1, 0.8, 1)
  k.card('timetable', 0.24, 0.34, front(-0.17, 1.58, 0.374), WHITE).card('stickers', 0.34, 0.24, front(0.12, 1.68, 0.3745), { color: 0x20211f, rough: 0.5 })
  k.tube([[0, 1.18, 0.24], [0.04, 1.02, 0.2], [0.1, 1.0, 0.24], [0.1, 1.16, 0.25]], 0.006, STEEL, 20, 7)
  k.box(0.3, 0.02, 0.3, 0.006, { color: 0xfff0d8, glow: 0.7, rough: 0.4 }, 0, 2.02, 0)
  if (k.fine) { k.grit(1.35).grit(0.6, 0.6, 0, -0.1).card('scribble', 0.4, 0.27, at(0, 0.27, 0.4391), f); for (const s of [-1, 1]) k.card('stickers', 0.26, 0.18, at(s * 0.31, 1.5, -0.3, 0, (s * Math.PI) / 2), WHITE) }
} }

const steel = { color: 0x9b9e9e, rough: 0.46, metal: 0.7, surf: 'metal-painted' } as const
/** Pentagon operating nut */
const nut = (k: StreetKit, y: number, f: Parameters<StreetKit['box']>[4]) => k.turn([[0.02, y], [0.02, y + 0.012], [0.014, y + 0.018], [0.013, y + 0.045], [0, y + 0.047]], f, { seg: 5 })
/** Hose outlet with a capped nut, sticking out along an angle. */
function outlet(k: StreetKit, y: number, a: number, r: number, body: number, f: Parameters<StreetKit['box']>[4], cap: Parameters<StreetKit['box']>[4]) {
  const m = at(0, y, 0, 0, a).multiply(at(0, 0, 0, Math.PI / 2))
  k.turn([[r * 0.92, body - 0.05], [r * 0.92, body + 0.02], [r * 1.12, body + 0.026], [r * 1.12, body + 0.04]], f, { m, seg: 26 })
  k.turn([[r * 1.02, body + 0.036], [r * 1.14, body + 0.04], [r * 1.14, body + 0.085], [r * 1.0, body + 0.1], [0, body + 0.106]], cap, { m, seg: 26 })
  if (k.fine) for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.2832; k.add(new THREE.BoxGeometry(0.008, 0.042, 0.008), cap, m.clone().multiply(at(Math.sin(q) * r * 1.15, body + 0.062, Math.cos(q) * r * 1.15, 0, q))) }
  k.turn([[0.018, body + 0.1], [0.016, body + 0.135], [0, body + 0.137]], cap, { m, seg: 5 })
}
/** Small chain, hanging between two points. */
export function chain(k: StreetKit, a: THREE.Vector3, b: THREE.Vector3, sag: number, f = STEEL) {
  if (!k.fine) return
  const n = Math.max(6, Math.round((a.distanceTo(b) + sag * 1.6) / 0.017))
  for (let i = 0; i < n; i++) {
    const p = (t: number) => a.clone().lerp(b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0)), c = p((i + 0.5) / n), d = p((i + 1) / n).sub(p(i / n)).normalize()
    k.add(new THREE.TorusGeometry(0.008, 0.0019, 5, 9).scale(1.45, 1, 1), f, new THREE.Matrix4().compose(c, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), i % 2 ? 1.5 : 0)), new THREE.Vector3(1, 1, 1)))
  }
}

/** Most are red, some towns paint them yellow; in New York they are black with a silver bonnet */
const hydrantUs: Recipe = { shapes: 3, make(k, _l, shape) {
  const f = enamel([0xb8241c, 0xe3a916, 0x1d1f20][shape], 0.36), cap = [steel, enamel(0x2a62a5, 0.4), enamel(0xb9bdbe, 0.4)][shape]
  k.turn([[0, 0], [0.15, 0], [0.15, 0.03], [0.115, 0.036], [0.115, 0.1], [0.165, 0.106], [0.17, 0.112], [0.17, 0.132], [0.165, 0.138], [0.165, 0.146], [0.17, 0.152], [0.17, 0.172], [0.165, 0.178], [0.118, 0.186], [0.112, 0.2], [0.11, 0.55], [0.124, 0.565], [0.124, 0.585], [0.13, 0.592], [0.13, 0.612]], f, { seg: 40 }).turn([[0.13, 0.611], [0.12, 0.62], [0.116, 0.65], [0.098, 0.7], [0.066, 0.735], [0.034, 0.752], [0.032, 0.77], [0, 0.772]], shape ? cap : f, { seg: 40 })
  if (k.fine) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + 0.2; k.bolt([Math.sin(a) * 0.146, 0.176, Math.cos(a) * 0.146], [0, 1, 0], 0.012, f).bolt([Math.sin(a) * 0.146, 0.106, Math.cos(a) * 0.146], [0, -1, 0], 0.012, f) } for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832 + 0.3; k.strap([[Math.sin(a) * 0.119, 0.63, Math.cos(a) * 0.119], [Math.sin(a) * 0.1, 0.7, Math.cos(a) * 0.1], [Math.sin(a) * 0.05, 0.748, Math.cos(a) * 0.05]], 0.012, 0.012, shape ? cap : f, [Math.cos(a), 0, -Math.sin(a)], 8) } }
  nut(k, 0.768, shape ? cap : f)
  outlet(k, 0.46, Math.PI, 0.062, 0.11, f, cap); outlet(k, 0.47, Math.PI / 2, 0.04, 0.11, f, cap); outlet(k, 0.47, -Math.PI / 2, 0.04, 0.11, f, cap)
  chain(k, new THREE.Vector3(0.2, 0.43, 0), new THREE.Vector3(0.08, 0.4, -0.076), 0.05); chain(k, new THREE.Vector3(-0.2, 0.43, 0), new THREE.Vector3(-0.08, 0.4, -0.076), 0.05); chain(k, new THREE.Vector3(0.03, 0.4, -0.2), new THREE.Vector3(0.05, 0.36, -0.098), 0.04)
  k.wrap('rust', 0.1125, 0.22, 0.4, 0.6, 2.2, f).collar(0.15).grit(0.75)
} }

const hydrantEu: Recipe = { make(k) {
  const f = enamel(0xb5201b, 0.34)
  k.turn([[0, 0], [0.13, 0], [0.13, 0.025], [0.075, 0.035], [0.072, 0.09], [0.1, 0.096], [0.1, 0.13], [0.072, 0.136], [0.066, 0.15], [0.066, 0.58], [0.08, 0.6], [0.086, 0.62], [0.086, 0.74], [0.08, 0.76], [0.066, 0.775]], f, { seg: 34 })
  k.turn([[0.07, 0.77], [0.092, 0.776], [0.096, 0.79], [0.096, 0.83], [0.088, 0.86], [0.055, 0.885], [0.03, 0.892], [0, 0.893]], steel, { seg: 34 }); nut(k, 0.89, steel)
  if (!k.far) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; k.bolt([Math.sin(a) * 0.088, 0.13, Math.cos(a) * 0.088], [0, 1, 0], 0.008) }
  outlet(k, 0.67, Math.PI - 0.75, 0.043, 0.08, f, steel); outlet(k, 0.67, Math.PI + 0.75, 0.043, 0.08, f, steel)
  chain(k, new THREE.Vector3(0.11, 0.63, -0.12), new THREE.Vector3(0.035, 0.55, -0.058), 0.05); chain(k, new THREE.Vector3(-0.11, 0.63, -0.12), new THREE.Vector3(-0.035, 0.55, -0.058), 0.05)
  k.turn([[0.0665, 0.4], [0.0672, 0.4], [0.0672, 0.46], [0.0665, 0.46]], WHITE, { seg: 30 }).wrap('number', 0.0685, 0.405, 0.455, -0.5, 0.5, WHITE).collar(0.13).grit(0.6)
} }

export const POST_RECIPES = { 'postbox-gb': gb, 'postbox-us': us, 'postbox-nl': nl, 'postbox-de': de, 'postbox-fr': fr, 'postbox-jp': jp, 'postbox-in': ind, 'phonebox-gb': phone, 'hydrant-us': hydrantUs, 'hydrant-eu': hydrantEu }
