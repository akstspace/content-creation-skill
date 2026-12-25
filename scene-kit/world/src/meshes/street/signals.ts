import * as THREE from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SignalId } from '../ids'
import type { Finish } from '../kit'
import type { Picture } from './atlas'
import { ALU, ANTHRACITE, BLACK, GALV, HOLE, WHITE, enamel, plastic, type Recipe } from './finishes'
import { at, front, type StreetKit } from './kit'
import type { Lens } from './material'

const RED = 0xff2a12, AMBER = 0xffa216, GREEN = 0x1fe07a, TEAL = 0x12e0b0, LUNAR = 0xf4f7ff, HAND = 0xff5a1a
type M4 = THREE.Matrix4
const on = (m: M4, x: number, y: number, z: number, rx = 0) => m.clone().multiply(at(x, y, z, rx))

/** Visor: a tube open below, longer above than below. Faces +z. */
function visor(k: StreetKit, m: M4, r: number, len: number, open: number, f: Finish) {
  const s = new THREE.Shape(), a = -Math.PI / 2 + open, b = (Math.PI * 3) / 2 - open
  s.absarc(0, 0, r + 0.003, a, b, false); s.absarc(0, 0, r - 0.001, b, a, true)
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: k.mid ? 8 : 20 }), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const u = (p.getY(i) / r + 1) / 2; p.setZ(i, p.getZ(i) * (0.42 + 0.58 * Math.pow(u, 0.8))); p.setY(i, p.getY(i) - p.getZ(i) * 0.09) }
  k.add(toCreasedNormals(g, 0.6), f, m)
}
/** One lamp: hinged door with rim, lens and visor. */
function lamp(k: StreetKit, m: M4, d: number, box: number, depth: number, ch: Lens, color: number, pic: Picture, f: Finish, hood: Finish, visorLen: number) {
  if (k.fine) k.add(toCreasedNormals(rounded(box - 0.012, box - 0.012, 0.016, 0.02), 0.6), f, on(m, 0, 0, depth / 2))
  k.turn([[d / 2 - 0.004, 0], [d / 2 + 0.012, 0], [d / 2 + 0.012, 0.012], [d / 2 + 0.004, 0.017], [d / 2 - 0.004, 0.01]], hood, { seg: 36, m: on(m, 0, 0, depth / 2 + 0.014, Math.PI / 2) })
  if (k.fine) for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.007, 0.007, 0.03, 8), f, on(m, box / 2 - 0.006, s * box * 0.32, depth / 2 + 0.012)).add(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8).rotateX(Math.PI / 2), GALV, on(m, -box / 2 + 0.014, s * box * 0.34, depth / 2 + 0.02))
  k.lens(ch, pic, d, d, color, on(m, 0, 0, depth / 2 + 0.021))
  if (visorLen) visor(k, on(m, 0, 0, depth / 2 + 0.01), d / 2 + 0.006, visorLen, 0.62, hood)
}
function rounded(w: number, h: number, t: number, r: number) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelOffset: -0.003, bevelSegments: 1, curveSegments: 5 })
}

interface Head { d: number; box: number; depth: number; f: Finish; hood: Finish; visor: number; pic: Picture; amber?: Lens; board?: [number, number]; border?: boolean }
/** Red over amber over green in one housing, centred on m, facing its +z. */
function three(k: StreetKit, m: M4, o: Head) {
  const list: [Lens, number][] = [['red', RED], [o.amber ?? 'amber', AMBER], ['green', GREEN]]
  if (k.far) {
    k.rank = 30
    k.add(new THREE.BoxGeometry(o.box, o.box * 3, o.depth), o.f, m)
    list.forEach(([ch, c], i) => k.lens(ch, o.pic, o.d, o.d, c, on(m, 0, (1 - i) * o.box, o.depth / 2 + 0.01)).add(new THREE.PlaneGeometry(o.d, o.visor).rotateX(-1.45), o.hood, on(m, 0, (1.42 - i) * o.box, o.depth / 2 + o.visor / 2)))
    if (o.board) k.add(new THREE.PlaneGeometry(o.board[0], o.board[1]), { color: 0x111213, rough: 0.6 }, on(m, 0, 0, -0.01)).add(new THREE.PlaneGeometry(o.board[0], o.board[1]).rotateY(Math.PI), o.border ? { color: 0x55585a, rough: 0.5 } : BLACK, on(m, 0, 0, -0.02))
    if (o.board && o.border) for (const s of [-1, 1]) k.add(new THREE.PlaneGeometry(0.03, o.board[1]), WHITE, on(m, s * (o.board[0] / 2 - 0.015), 0, 0)).add(new THREE.PlaneGeometry(o.board[0], 0.03), WHITE, on(m, 0, s * (o.board[1] / 2 - 0.015), 0))
    k.rank = 1
    return
  }
  list.forEach(([ch, c], i) => {
    const q = on(m, 0, (1 - i) * o.box, 0)
    k.add(k.mid ? new THREE.BoxGeometry(o.box, o.box - 0.004, o.depth + 0.016) : toCreasedNormals(rounded(o.box, o.box - 0.004, o.depth - 0.006, 0.022).translate(0, 0, -o.depth / 2), 0.6), o.f, q)
    lamp(k, q, o.d, o.box, o.depth, ch, c, o.pic, o.f, o.hood, o.visor)
  })
  if (o.board) {
    const [w, h] = o.board
    if (o.border) k.add(rounded(w, h, 0.004, 0.06), { ...WHITE, rough: 0.35 }, on(m, 0, 0, -o.depth / 2 - 0.012))
    k.add(rounded(w - (o.border ? 0.07 : 0), h - (o.border ? 0.07 : 0), 0.006, 0.045), { color: 0x111213, rough: 0.6 }, on(m, 0, 0, -o.depth / 2 - 0.008))
  }
}
/** Two crossing lamps with figures, red man above. */
function pair(k: StreetKit, m: M4, f: Finish, hood: Finish, size = 0.22, square = false, go = GREEN) {
  const list: [Lens, number, Picture][] = [['wait', RED, square ? 'field-wait' : 'man-wait'], ['walk', go, square ? 'field-go' : 'man-go']]
  if (k.far) {
    k.add(new THREE.BoxGeometry(size + 0.05, size * 2 + 0.1, 0.16), f, on(m, 0, 0, -0.02))
    list.forEach(([ch, c, pic], i) => k.lens(ch, pic, size, size, c, on(m, 0, (0.5 - i) * (size + 0.055), 0.07), false))
    return
  }
  list.forEach(([ch, c, pic], i) => {
    const q = on(m, 0, (0.5 - i) * (size + 0.055), 0), b = size + 0.05
    k.add(k.mid ? new THREE.BoxGeometry(b, b, 0.15) : toCreasedNormals(rounded(b, b, 0.15, 0.02).translate(0, 0, -0.075), 0.6), f, q)
    if (square) {
      k.lens(ch, pic, size, size, c, on(q, 0, 0, 0.083), false)
      for (const s of [-1, 1]) k.add(new THREE.BoxGeometry(0.006, size + 0.02, 0.13), hood, on(q, s * (size / 2 + 0.008), 0, 0.14))
      k.add(new THREE.BoxGeometry(size + 0.022, 0.006, 0.15), hood, on(q, 0, size / 2 + 0.01, 0.15))
    } else { k.lens(ch, pic, size, size, c, on(q, 0, 0, 0.085)); visor(k, on(q, 0, 0, 0.076), size / 2 + 0.006, 0.17, 0.7, hood) }
  })
}
/** Pole bracket: two arms with a clamp band. */
const brackets = (k: StreetKit, r: number, ys: number[], z: number, f: Finish) => { if (!k.far) for (const y of ys) k.box(0.045, 0.045, Math.abs(z), 0.006, f, 0, y, z / 2).turn([[r, y - 0.025], [r + 0.007, y - 0.025], [r + 0.007, y + 0.025], [r, y + 0.025]], f, { seg: 24 }).bolt([r + 0.004, y, 0.012], [1, 0, 0], 0.008) }
const foot = (k: StreetKit, r: number, f: Finish) => { k.turn([[0, 0], [r * 2, 0], [r * 2, 0.012], [r * 1.35, 0.035], [r * 1.25, 0.05], [r, 0.055]], f, { seg: 28 }).collar(r * 2).grit(0.6); if (k.fine) for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; k.bolt([Math.sin(a) * r * 1.72, 0.018, Math.cos(a) * r * 1.72], [0, 1, 0], 0.008) } }
const cable = (k: StreetKit, pts: [number, number, number][], r = 0.008) => { if (!k.far) k.tube(pts, r, { color: 0x141516, rough: 0.7 }, 18, 7) }

/** Continental Europe. Pole on the right-hand kerb, road towards +x. */
const eu: Recipe = { swap: 40, cull: 260, make(k) {
  const f = ANTHRACITE, h: Head = { d: 0.2, box: 0.285, depth: 0.15, f: BLACK, hood: BLACK, visor: 0.21, pic: 'lens-led', board: [0.5, 1.12], border: true }
  foot(k, 0.057, f); k.turn([[0.057, 0.05], [0.057, 3.42], [0.05, 3.45], [0, 3.46]], f, { seg: 24 })
  three(k, front(0, 2.84, -0.17), h); brackets(k, 0.057, [2.5, 3.18], -0.12, f)
  pair(k, at(0.2, 2.42, 0.03, 0, Math.PI / 2), BLACK, BLACK)
  if (!k.far) for (const y of [2.3, 2.54]) k.box(0.1, 0.035, 0.035, 0.005, f, 0.09, y, 0.03)
  // Yellow request box for people crossing
  k.box(0.11, 0.21, 0.09, 0.014, plastic(0xf0b51a, 0.34), 0, 1.08, -0.095).box(0.07, 0.07, 0.012, 0.004, BLACK, 0, 1.12, -0.142)
  k.turn([[0, 0], [0.026, 0], [0.026, 0.004], [0.02, 0.011], [0, 0.014]], { color: 0xc3c7c9, metal: 0.9, rough: 0.3 }, { m: at(0, 1.045, -0.139, -Math.PI / 2), seg: 24 })
  k.lens('wait', 'hand', 0.05, 0.05, RED, front(0, 1.12, -0.1495), false)
  k.wrap('stickers', 0.0585, 1.38, 1.54, -0.2, 1.9, f).wrap('number', 0.0585, 1.75, 1.8, -0.55, 0.55, { color: 0xf2f0e8 })
  if (!k.far) k.box(0.09, 0.32, 0.012, 0.005, f, 0, 0.55, -0.053)
} }

/** Britain. Pole on the left-hand kerb, road towards -x. */
const gb: Recipe = { swap: 40, cull: 260, make(k) {
  const f = { ...GALV, color: 0x8b9192 }, h: Head = { d: 0.2, box: 0.29, depth: 0.17, f: BLACK, hood: BLACK, visor: 0.2, pic: 'lens-led', amber: 'amberUk', board: [0.6, 1.16], border: true }
  k.turn([[0.0575, 0], [0.0575, 3.3], [0.06, 3.3], [0.06, 3.33], [0, 3.35]], f, { seg: 24 })
  three(k, front(0, 2.72, -0.19), h); brackets(k, 0.0575, [2.36, 3.08], -0.13, f)
  pair(k, at(-0.21, 2.35, 0.04, 0, -Math.PI / 2), BLACK, BLACK)
  if (!k.far) for (const y of [2.22, 2.48]) k.box(0.11, 0.035, 0.035, 0.005, f, -0.09, y, 0.04)
  // Push-button unit
  k.box(0.125, 0.265, 0.085, 0.012, { color: 0x16181a, rough: 0.4 }, 0, 1.13, -0.1)
  k.card('push-gb', 0.108, 0.162, front(0, 1.165, -0.1435), { color: 0x16181a, rough: 0.3 })
  k.lens('wait', 'lens-prism', 0.088, 0.03, 0xffa51e, front(0, 1.095, -0.1442), false)
  k.turn([[0, 0], [0.028, 0], [0.028, 0.005], [0.021, 0.013], [0, 0.016]], { color: 0xc3c7c9, metal: 0.9, rough: 0.28 }, { m: at(0, 1.043, -0.142, -Math.PI / 2), seg: 24 })
  k.wrap('scribble', 0.0585, 1.4, 1.62, -1.6, 0.8, f).wrap('number', 0.0585, 1.8, 1.85, -0.55, 0.55, { color: 0xf2f0e8 })
  k.turn([[0.12, 0], [0.12, 0.004], [0.06, 0.006]], { surf: 'asphalt', color: 0x55544f, rough: 0.95 }, { seg: 20 }).grit(0.6)
} }

/** United States. Mast on the right-hand kerb, arm reaching 5.6 m over the road towards +x. */
const us: Recipe = { swap: 50, cull: 320, make(k) {
  const f = { ...GALV, color: 0x9a9f9f }, yellow = enamel(0xe3a712, 0.42), hood = { color: 0x1a1b1c, rough: 0.55 }, y = 5.75
  const h: Head = { d: 0.3, box: 0.36, depth: 0.2, f: yellow, hood, visor: 0.27, pic: 'lens-led', board: [0.62, 1.34] }
  k.box(0.44, 0.03, 0.44, 0.006, f, 0, 0.055, 0).turn([[0, 0], [0.33, 0], [0.33, 0.04], [0, 0.04]], { surf: 'concrete', color: 0xa9a7a0, rough: 0.9 }, { seg: 26 })
  if (!k.far) for (const x of [-0.17, 0.17]) for (const z of [-0.17, 0.17]) k.post(0.014, 0.014, 0.05, 0.15, f, x, z, 10).bolt([x, 0.07, z], [0, 1, 0], 0.024, f)
  k.turn([[0.155, 0.06], [0.155, 0.09], [0.14, 0.11], [0.135, 0.4], [0.105, 6.15], [0.108, 6.16], [0.09, 6.2], [0, 6.22]], f, { seg: 28 })
  if (!k.far) k.box(0.13, 0.24, 0.02, 0.01, f, 0, 0.5, -0.134).bolt([0, 0.58, -0.144], [0, 0, -1], 0.008).bolt([0, 0.42, -0.144], [0, 0, -1], 0.008)
  // Tapered arm on a flange
  k.sweep((k.far ? [0, 0.3, 0.65, 1] : Array.from({ length: 18 }, (_, i) => i / 17)).map((t) => new THREE.Vector3(0.1 + t * 5.5, y + Math.sin(t * 1.5) * 0.34, 0)), (t) => 0.078 - t * 0.04, f, 18)
  k.box(0.03, 0.3, 0.26, 0.008, f, 0.128, y, 0)
  for (const [q, z] of [[0.11, 0.09], [-0.11, 0.09], [0.11, -0.09], [-0.11, -0.09]]) k.bolt([0.144, y + q, z], [1, 0, 0], 0.014, f)
  for (const x of [2.7, 5.2]) {
    const ay = y + Math.sin(((x - 0.1) / 5.5) * 1.5) * 0.34
    three(k, front(x, ay - 0.06, -0.21), h)
    k.box(0.05, 0.9, 0.03, 0.006, ALU, x, ay - 0.06, -0.125).box(0.09, 0.16, 0.14, 0.01, ALU, x, ay, -0.06)
    if (!k.far) k.turn([[0.066, -0.02], [0.074, -0.02], [0.074, 0.02], [0.066, 0.02]], ALU, { m: at(x, ay, 0, 0, 0, Math.PI / 2), seg: 20 })
    cable(k, [[x, ay + 0.43, -0.14], [x + 0.05, ay + 0.55, -0.1], [x - 0.12, ay + 0.3, 0.05], [x - 0.3, ay + 0.02, 0.02]])
  }
  three(k, front(0, 3.35, -0.31), { ...h, board: undefined })
  for (const q of [-0.4, 0.4]) k.box(0.05, 0.05, 0.14, 0.008, ALU, 0, 3.35 + q, -0.16)
  // Hand and walker with a countdown, for people crossing this street
  const p = at(0.31, 2.62, 0, 0, Math.PI / 2)
  k.add(k.far ? new THREE.BoxGeometry(0.44, 0.42, 0.2) : toCreasedNormals(rounded(0.44, 0.42, 0.19, 0.025).translate(0, 0, -0.1), 0.6), yellow, p).add(new THREE.BoxGeometry(0.39, 0.37, 0.008), { color: 0x0c0d0e, rough: 0.35 }, on(p, 0, 0, 0.094))
  k.lens('waitOver', 'hand', 0.2, 0.24, HAND, on(p, -0.09, 0, 0.1), false).lens('walkOver', 'man-go', 0.2, 0.24, LUNAR, on(p, -0.09, 0, 0.101), false)
  k.lens('pedTens', 'digits', 0.085, 0.16, HAND, on(p, 0.055, 0, 0.1), false).lens('pedOnes', 'digits', 0.085, 0.16, HAND, on(p, 0.14, 0, 0.1), false)
  if (!k.far) { k.box(0.1, 0.05, 0.05, 0.006, ALU, 0.16, 2.72, 0).box(0.1, 0.05, 0.05, 0.006, ALU, 0.16, 2.52, 0); for (let i = 0; i < 9; i++) k.add(new THREE.BoxGeometry(0.4, 0.005, 0.03), hood, on(p, 0, (i - 4) * 0.044, 0.118, 0.5)) }
  // Push button and its sign
  k.box(0.1, 0.14, 0.05, 0.012, yellow, 0, 1.05, -0.152).turn([[0, 0], [0.03, 0], [0.03, 0.006], [0.024, 0.016], [0, 0.02]], { color: 0xc3c7c9, metal: 0.9, rough: 0.28 }, { m: at(0, 1.05, -0.176, -Math.PI / 2), seg: 24 })
  k.box(0.14, 0.24, 0.004, 0.002, ALU, 0, 1.26, -0.147).card('push-us', 0.136, 0.236, front(0, 1.26, -0.15), WHITE)
  k.grit(0.95).wrap('stickers', 0.1305, 1.5, 1.72, 0.5, 1.95, f).wrap('torn', 0.1295, 1.75, 1.95, -1.2, 0.2, f)
} }

/** Japan. Pole on the left-hand kerb, arm towards -x; green is on the left for the driver. */
const jp: Recipe = { swap: 45, cull: 300, make(k) {
  const f = { ...GALV, color: 0xa7abaa }, shell = enamel(0xc9ccca, 0.45), hood = { color: 0x8f9392, rough: 0.5 }, y = 5.3
  k.turn([[0, 0], [0.16, 0], [0.16, 0.012], [0.1, 0.03]], f, { seg: 26 }).turn([[0.1, 0.02], [0.098, 1.6], [0.075, 6.2], [0.078, 6.21], [0.05, 6.25], [0, 6.26]], f, { seg: 26 })
  k.sweep(new THREE.CatmullRomCurve3([[0, 4.9, 0], [-0.3, 5.12, 0], [-1, y + 0.02, 0], [-3.7, y + 0.1, 0]].map((p) => new THREE.Vector3(...p)), false, 'centripetal').getPoints(k.far ? 4 : 22), 0.035, f, 14)
  k.sweep([new THREE.Vector3(0, 5.85, 0), new THREE.Vector3(-1.9, y + 0.05, 0)], 0.011, f, 8)
  if (!k.far) for (const q of [4.9, 5.85]) k.turn([[0.083, q - 0.045], [0.093, q - 0.045], [0.093, q + 0.045], [0.083, q + 0.045]], f, { seg: 24 }).bolt([0.093, q, 0], [1, 0, 0], 0.01)
  // Flat horizontal housing, three 300 mm lamps under short hoods
  const m = front(-2.95, y - 0.02, -0.12)
  k.rank = 20
  k.add(k.far ? new THREE.BoxGeometry(1.24, 0.42, 0.1) : toCreasedNormals(rounded(1.24, 0.42, 0.09, 0.19).translate(0, 0, -0.045), 0.6), shell, m)
  k.rank = 1
  const list: [Lens, number][] = [['green', TEAL], ['amber', AMBER], ['red', RED]]
  list.forEach(([ch, c], i) => {
    const q = on(m, (i - 1) * 0.385, 0, 0)
    if (!k.far) k.turn([[0.148, 0], [0.168, 0], [0.168, 0.01], [0.158, 0.018], [0.148, 0.01]], hood, { m: on(q, 0, 0, 0.045, Math.PI / 2), seg: 36 })
    k.lens(ch, 'lens-led', 0.3, 0.3, c, on(q, 0, 0, 0.054)); if (!k.far) visor(k, on(q, 0, 0, 0.045), 0.16, 0.2, 1.15, hood)
  })
  for (const x of [-3.35, -2.55]) k.box(0.05, 0.16, 0.12, 0.008, f, x, y + 0.05, -0.05)
  cable(k, [[-2.4, y + 0.1, -0.06], [-2.1, y + 0.02, -0.02], [-1.8, y + 0.05, 0.03]])
  pair(k, at(-0.24, 2.75, 0, 0, -Math.PI / 2), shell, hood, 0.24, true, TEAL)
  if (!k.far) for (const q of [2.6, 2.9]) k.box(0.1, 0.03, 0.05, 0.005, f, -0.12, q, 0)
  k.box(0.12, 0.2, 0.09, 0.012, plastic(0xe7bd1e, 0.4), 0, 1.0, -0.13).box(0.085, 0.05, 0.01, 0.003, HOLE, 0, 1.05, -0.176).turn([[0, 0], [0.027, 0], [0.027, 0.006], [0.02, 0.014], [0, 0.017]], plastic(0xb9231c, 0.35), { m: at(0, 0.965, -0.174, -Math.PI / 2), seg: 24 })
  if (k.fine) { for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; k.bolt([Math.sin(a) * 0.13, 0.016, Math.cos(a) * 0.13], [0, 1, 0], 0.011) } k.collar(0.16).grit(0.7).wrap('stickers', 0.0992, 1.24, 1.4, -1.9, -0.5, f) }
  k.box(0.26, 0.36, 0.17, 0.008, enamel(0xb9bcb8, 0.5), 0, 1.62, 0.17).card('label', 0.1, 0.07, at(0, 1.66, 0.257), WHITE).wrap('number', 0.0995, 1.85, 1.92, -0.45, 0.45, { color: 0xf2f0e8 })
} }

/** India. Banded pole on the left-hand kerb, countdown box above the lamps. */
const ind: Recipe = { swap: 40, cull: 260, make(k) {
  const h: Head = { d: 0.3, box: 0.345, depth: 0.16, f: BLACK, hood: BLACK, visor: 0.22, pic: 'lens-led' }, y = 3.05, dark = enamel(0x1a1b1b, 0.6), pale = enamel(0xe4b417, 0.6)
  k.turn([[0, 0], [0.24, 0], [0.24, 0.16], [0.21, 0.19], [0, 0.19]], { surf: 'concrete', color: 0xa19c90, rough: 0.92 }, { seg: 22 })
  const n = k.far ? 4 : 8
  for (let i = 0; i < n; i++) k.turn([[0.0572 + (i % 2) * 0.0004, 0.15 + (i * 2) / n], [0.0572 + (i % 2) * 0.0004, 0.15 + ((i + 1) * 2) / n]], i % 2 ? pale : dark, { seg: 24 })
  k.turn([[0.057, 2.15], [0.057, 4.2], [0, 4.23]], dark, { seg: 24 })
  three(k, front(0, y, -0.18), h); brackets(k, 0.057, [y - 0.4, y + 0.4], -0.12, dark)
  const c = front(0, y + 0.76, -0.17)
  k.add(k.far ? new THREE.BoxGeometry(0.42, 0.36, 0.14) : toCreasedNormals(rounded(0.42, 0.36, 0.13, 0.02).translate(0, 0, -0.07), 0.6), BLACK, c).add(new THREE.BoxGeometry(0.44, 0.008, 0.2), BLACK, on(c, 0, 0.186, 0.05))
  k.lens('tens', 'digits', 0.15, 0.26, 0xff3a1a, on(c, -0.085, 0, 0.067), false).lens('ones', 'digits', 0.15, 0.26, 0xff3a1a, on(c, 0.085, 0, 0.067), false)
  pair(k, at(-0.21, 2.35, 0.02, 0, -Math.PI / 2), BLACK, BLACK, 0.2)
  if (!k.far) for (const q of [2.24, 2.46]) k.box(0.1, 0.03, 0.03, 0.005, dark, -0.09, q, 0.02)
  // Controller box with a hand-painted number and loose cable
  k.box(0.3, 0.42, 0.16, 0.008, enamel(0x7d8a86, 0.6), 0, 1.25, 0.145).card('danger', 0.12, 0.12, at(0.02, 1.32, 0.227), enamel(0x7d8a86, 0.6)).card('rust', 0.26, 0.2, at(0, 1.13, 0.2265), enamel(0x7d8a86, 0.6))
  cable(k, [[0.05, 1.45, 0.14], [0.08, 1.9, 0.09], [0.06, 2.6, 0.06], [0.07, 3.4, 0.05], [0.03, 3.75, -0.06]]); cable(k, [[0, 1.04, 0.15], [0.05, 0.8, 0.14], [0.03, 0.4, 0.08], [0.09, 0.18, 0.08]])
  k.grit(0.85).wrap('torn', 0.0588, 1.42, 1.66, -1.7, 0.9, pale).wrap('stickers', 0.0588, 1.7, 1.84, 0.1, 2, pale)
} }

export const SIGNAL_RECIPES: Record<SignalId, Recipe> = { 'signal-eu': eu, 'signal-gb': gb, 'signal-us': us, 'signal-jp': jp, 'signal-in': ind }
