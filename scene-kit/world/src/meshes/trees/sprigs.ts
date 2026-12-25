import { rng, type Cell } from './pictures'

/**
 * Leaves cut out of the pictures one by one, and sprays of plants without a picture of their own, put together from them.
 * All coordinates are pixels in a picture of 1024.
 */
type P = [number, number]
interface Cut1 { page: string; base: P; tip: P; edge: P[] }
/** Points measured in an enlarged crop, back to the picture */
const at = (ox: number, oy: number, k: number, ...p: number[]): P[] => Array.from({ length: p.length / 2 }, (_, i) => [ox + p[i * 2] / k, oy + p[i * 2 + 1] / k])
const LEAVES: Record<string, Cut1> = {
  linden: { page: 'leaves-elm', base: [497, 737], tip: [459, 875], edge: at(400, 700, 2.526, 245, 92, 290, 75, 330, 68, 365, 85, 392, 115, 387, 200, 357, 250, 325, 320, 260, 377, 190, 412, 150, 445, 146, 400, 118, 350, 73, 285, 38, 225, 36, 170, 43, 110, 75, 58, 130, 38, 175, 48, 210, 70) },
  linden2: { page: 'leaves-elm', base: [142, 715], tip: [115, 844], edge: at(70, 690, 3, 217, 72, 290, 55, 342, 88, 382, 150, 379, 212, 352, 272, 270, 344, 200, 389, 135, 467, 106, 392, 56, 312, 18, 230, 24, 158, 78, 97, 150, 69, 190, 70) },
  plane: { page: 'leaves-plane', base: [550, 706], tip: [533, 876], edge: at(425, 665, 1.846, 232, 78, 300, 47, 350, 45, 466, 78, 425, 101, 400, 130, 452, 196, 426, 201, 448, 322, 360, 276, 305, 234, 290, 246, 279, 313, 255, 301, 200, 392, 165, 320, 132, 286, 146, 200, 130, 179, 85, 189, 11, 194, 55, 110, 77, 78, 43, 37, 120, 39, 170, 25, 207, 60) },
  plane2: { page: 'leaves-plane', base: [300, 168], tip: [196, 74], edge: at(180, 60, 2.18, 262, 237, 287, 165, 257, 130, 242, 88, 217, 58, 180, 42, 136, 10, 123, 40, 30, 27, 73, 77, 88, 120, 122, 165, 72, 178, 77, 210, 40, 230, 4, 291, 50, 302, 78, 327, 77, 358, 163, 353, 165, 390, 190, 469, 232, 420, 260, 372, 296, 388, 321, 350, 306, 290, 272, 245) },
  elm: { page: 'sprays-a', base: [882, 279.5], tip: [955, 304], edge: at(875, 255, 5.333, 30, 128, 55, 85, 110, 55, 180, 45, 250, 58, 335, 95, 382, 175, 408, 230, 432, 262, 375, 285, 300, 318, 240, 326, 175, 302, 105, 240, 55, 175) },
  birch: { page: 'sprays-a', base: [395, 335.5], tip: [399.6, 398], edge: at(370, 325, 6, 150, 60, 200, 66, 252, 76, 305, 108, 322, 160, 295, 212, 290, 242, 255, 298, 218, 338, 186, 392, 183, 444, 170, 440, 162, 385, 118, 335, 88, 312, 50, 262, 48, 200, 75, 130, 100, 103) },
  ginkgo: { page: 'sprays-a', base: [409, 809.6], tip: [477, 820], edge: at(400, 770, 4.8, 40, 185, 95, 163, 130, 128, 180, 70, 220, 50, 272, 70, 330, 108, 316, 132, 352, 130, 400, 200, 380, 230, 395, 272, 365, 303, 364, 330, 330, 349, 324, 380, 285, 392, 240, 360, 185, 293, 115, 233, 55, 200) },
  poplar: { page: 'sprays-a', base: [893, 842], tip: [924, 955], edge: at(855, 830, 3.69, 140, 40, 200, 52, 283, 58, 330, 110, 330, 180, 294, 252, 267, 312, 263, 400, 262, 468, 248, 466, 210, 378, 165, 318, 122, 264, 77, 236, 36, 182, 35, 120, 68, 72) },
  cherry: { page: 'sprays-b', base: [164, 349.5], tip: [94, 444], edge: at(80, 335, 4.174, 352, 58, 380, 110, 380, 170, 352, 250, 342, 290, 292, 344, 222, 395, 130, 420, 54, 462, 51, 380, 41, 290, 56, 220, 86, 138, 137, 92, 200, 55, 270, 43, 322, 47) },
  ficus: { page: 'sprays-c', base: [161.5, 311], tip: [85, 425.5], edge: at(45, 295, 3.4286, 400, 52, 412, 100, 388, 170, 343, 237, 293, 303, 233, 374, 172, 424, 137, 455, 87, 414, 50, 342, 38, 260, 50, 190, 86, 126, 127, 76, 190, 41, 260, 31, 330, 34) },
  olive: { page: 'sprays-b', base: [827, 884], tip: [915, 931.5], edge: at(820, 870, 4.364, 25, 58, 90, 58, 160, 76, 270, 125, 362, 195, 426, 268, 330, 255, 230, 206, 130, 141, 60, 86) },
  'olive-pale': { page: 'sprays-b', base: [930, 795.5], tip: [1012.5, 742.5], edge: at(900, 730, 4, 115, 264, 160, 207, 230, 141, 330, 80, 458, 43, 444, 82, 373, 144, 280, 210, 190, 250) },
}
/** The single leaves get a page of 4 x 4 cells of their own. */
export const LEAF_IDS = ['linden', 'linden2', 'plane', 'plane2', 'elm', 'birch', 'ginkgo', 'poplar', 'cherry', 'ficus', 'olive', 'olive-pale', 'oak', 'willow'] as const

type G = CanvasRenderingContext2D
type Sheet = (page: string) => HTMLCanvasElement
/** Put one leaf upright into a box: the stalk ends at the middle of the lower side, the tip points up. */
function leafInto(g: G, sheet: Sheet, id: string, x: number, y: number, s: number, clip?: (g: G, h: number) => void) {
  const l = LEAVES[id], src = sheet(l.page), k0 = src.width / 1024, dx = l.tip[0] - l.base[0], dy = l.tip[1] - l.base[1], len = Math.hypot(dx, dy)
  const turn = Math.atan2(dx, -dy), c = Math.cos(-turn), n = Math.sin(-turn), box = l.edge.map(([px, py]) => { const a = px - l.base[0], b = py - l.base[1]; return [a * c - b * n, a * n + b * c] })
  const x0 = Math.min(...box.map((p) => p[0])), x1 = Math.max(...box.map((p) => p[0])), y0 = Math.min(...box.map((p) => p[1])), y1 = Math.max(...box.map((p) => p[1])), k = (s * 0.94) / Math.max(y1 - y0, x1 - x0)
  g.save()
  g.beginPath(); g.rect(x, y, s, s); g.clip()
  g.translate(x + s / 2 - ((x0 + x1) / 2) * k, y + s * 0.97 - y1 * k)
  if (clip) { clip(g, len * k) } else { g.beginPath(); box.forEach(([a, b], i) => (i ? g.lineTo(a * k, b * k) : g.moveTo(a * k, b * k))); g.closePath(); g.clip() }
  g.rotate(-turn); g.scale(k / k0, k / k0)
  g.drawImage(src, -l.base[0] * k0, -l.base[1] * k0)
  g.restore()
}
/** Outline of an oak leaf, five rounded lobes a side, over the picture of another leaf */
const lobed = (g: G, h: number) => {
  const side = (s: number): P[] => Array.from({ length: 41 }, (_, i) => { const t = i / 40, w = 0.3 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.05)) ** 0.9 * (0.55 + 0.6 * t); return [s * h * w * (0.72 + 0.34 * Math.cos(t * 5 * Math.PI * 2 + (s > 0 ? 0.4 : 0))), -h * t] })
  g.beginPath(); g.moveTo(0, 0)
  for (const [a, b] of [...side(1), ...side(-1).reverse()]) g.lineTo(a, b)
  g.closePath(); g.clip()
}
export function drawLeaves(g: G, size: number, sheet: Sheet) {
  const s = size / 4
  LEAF_IDS.forEach((id, i) => {
    const x = (i % 4) * s, y = (i >> 2) * s
    if (id === 'oak') leafInto(g, sheet, 'cherry', x, y, s, lobed)
    else if (id === 'willow') leafInto(g, sheet, 'olive', x, y, s)
    else leafInto(g, sheet, id, x, y, s)
  })
}

/** Stamps single leaves from their page, with the stalk at a point. `wide` squeezes them, `len` is in pixels. */
export class Painter {
  readonly r: () => number
  private shades = new Map<string, HTMLCanvasElement>()
  constructor(readonly g: G, private page: HTMLCanvasElement, private cells: Map<string, Cell>, seed: number) { this.r = rng(seed) }
  /** `dye` multiplies the colour. Shades are kept in steps, as recolouring is slow. */
  leaf(id: string, x: number, y: number, turn: number, len: number, wide = 1, dye: [number, number, number] = [1, 1, 1], light = 1) {
    const { g } = this, c = this.cells.get(`leaf-${id}`)!, S = this.page.width, w = Math.round((c.x1 - c.x0) * S), h = Math.round((c.y1 - c.y0) * S), k = len / h
    const step = Math.round(light * 8) / 8, key = `${id} ${dye} ${step}`
    let pic = this.shades.get(key)
    if (!pic) {
      pic = document.createElement('canvas'); pic.width = w; pic.height = h
      const q = pic.getContext('2d')!
      q.drawImage(this.page, c.x0 * S, c.y0 * S, w, h, 0, 0, w, h)
      const d = q.getImageData(0, 0, w, h)
      for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) d.data[i] *= dye[i % 4] * step
      q.putImageData(d, 0, 0)
      this.shades.set(key, pic)
    }
    g.save(); g.translate(x, y); g.rotate(turn); g.scale((this.r() < 0.5 ? -1 : 1) * k * wide, k)
    g.drawImage(pic, -w * c.base, -h)
    g.restore()
  }
  /** A twig that gets thinner; returns points along it. */
  twig(x: number, y: number, turn: number, len: number, w0: number, w1: number, color: string, bend = 0, n = 14) {
    const { g } = this, pts: [x: number, y: number, turn: number][] = [[x, y, turn]]
    g.strokeStyle = color; g.lineCap = 'round'
    for (let i = 1; i <= n; i++) {
      const nx = x + Math.sin(turn) * (len / n), ny = y - Math.cos(turn) * (len / n)
      g.lineWidth = w0 + (w1 - w0) * (i / n); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke()
      x = nx; y = ny; turn += bend / n; pts.push([x, y, turn])
    }
    return pts
  }
}

/** Sprays drawn into boxes of the composed pages. Every one stands on the middle of its lower side. */
export const COMPOSED: Record<string, (p: Painter, x: number, y: number, w: number, h: number) => void> = {
  /** Horse chestnut: hands of seven leaflets, the widest part near the tip */
  chestnut(p, x, y, w, h) {
    const { r } = p, mx = x + w / 2, foot = y + h * 0.985, hand = (hx: number, hy: number, turn: number, s: number, light: number) => {
      for (const i of [-3, 3, -2, 2, -1, 1, 0]) p.leaf('cherry', hx, hy, turn + i * 0.52 + (r() - 0.5) * 0.12, s * (1 - 0.13 * Math.abs(i)) * (0.92 + 0.16 * r()), 0.72, [0.92, 0.94, 0.95], light * (0.86 + 0.2 * r()))
    }
    const stem = p.twig(mx, foot, 0, h * 0.5, w * 0.026, w * 0.014, '#6d5a48', 0.06)
    const at = (i: number) => stem[Math.min(stem.length - 1, i)]
    for (const [i, turn, len, s, light] of [[6, -1.25, 0.2, 0.25, 0.62], [6, 1.2, 0.2, 0.25, 0.6], [9, -0.7, 0.2, 0.28, 0.72], [10, 0.75, 0.2, 0.28, 0.74], [13, -0.32, 0.12, 0.3, 0.86], [14, 0.2, 0.08, 0.32, 0.98], [5, 0.25, 0.1, 0.26, 0.8]] as const) {
      const [sx, sy] = at(i), l = p.twig(sx, sy, turn, h * len, w * 0.009, w * 0.007, '#8d9a55', turn * 0.35, 8).at(-1)!
      hand(l[0], l[1], l[2] + turn * 0.15, h * s, light)
    }
  },
  /** Its flowers: a white cone with pink specks */
  candle(p, x, y, w, h) {
    const { g, r } = p, mx = x + w / 2
    p.twig(mx, y + h * 0.985, 0, h * 0.9, w * 0.03, w * 0.012, '#93a25d')
    for (let i = 0; i < 420; i++) {
      const t = Math.sqrt(r()), R = w * 0.4 * (0.14 + 0.86 * t) * Math.sqrt(r()), a = r() * 6.28, fx = mx + Math.cos(a) * R, fy = y + h * (0.03 + 0.8 * t) + Math.sin(a) * R * 0.3, s = w * (0.028 + 0.022 * r()), v = 205 + 50 * r()
      g.fillStyle = `rgb(${v},${v * 0.985},${v * 0.93})`
      for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(fx + Math.cos(a + k * 1.6) * s * 0.7, fy + Math.sin(a + k * 1.6) * s * 0.6, s * 0.75, s * 0.5, a + k * 1.6, 0, 6.3); g.fill() }
      if (r() < 0.6) { g.fillStyle = r() < 0.5 ? '#e08a7c' : '#f0cc66'; g.beginPath(); g.arc(fx, fy, s * 0.32, 0, 6.3); g.fill() }
    }
  },
  oak(p, x, y, w, h) {
    const { r } = p, stem = p.twig(x + w / 2, y + h * 0.985, 0, h * 0.62, w * 0.024, w * 0.01, '#6a5a49', 0.12)
    const twigs: [number, number, number][][] = [stem.slice(5)]
    for (const [i, t, l] of [[4, -0.85, 0.42], [6, 0.8, 0.42], [8, -0.55, 0.36], [10, 0.5, 0.34]] as const) twigs.push(p.twig(stem[i][0], stem[i][1], t, h * l, w * 0.012, w * 0.006, '#75624f', -t * 0.3).slice(3))
    const spots = twigs.flatMap((t) => t.map((q, i) => [...q, i / (t.length - 1)] as [number, number, number, number])).sort(() => r() - 0.5)
    spots.forEach(([lx, ly, t, k], i) => { const f = i / spots.length; p.leaf('oak', lx, ly, k > 0.9 ? t + (r() - 0.5) * 0.7 : t + (r() < 0.5 ? -1 : 1) * (0.7 + 0.7 * r()), h * (0.17 + 0.09 * r()), 0.95 + 0.2 * r(), [0.86, 0.88, 0.9], 0.58 + 0.42 * f) })
  },
  /** Washingtonia: a pleated fan, split from the middle outwards, the ends of the ribbons hanging */
  fan(p, x, y, w, h) {
    const { g, r } = p, mx = x + w / 2, my = y + h * 0.66, R = Math.min(w * 0.5, h * 0.62), n = 54
    p.twig(mx, y + h * 0.99, 0, h * 0.33, w * 0.026, w * 0.02, '#9aa365', 0, 6)
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - n / 2) - Math.abs(a - n / 2) + (r() - 0.5) * 9)
    for (const i of order) {
      const a = ((i + 0.5) / n - 0.5) * 4.75, L = R * (0.97 - 0.12 * Math.abs(a / 2.4) ** 2) * (0.94 + 0.08 * r()), droop = 0.1 + 0.22 * r(), half = (4.75 / n) * 0.62
      const pt = (q: number, s: number): P => { const e = a + s * half * (q < 0.55 ? 1 : (1 - (q - 0.55) / 0.45) * 0.95 + 0.03) / Math.max(0.35, q * 1.25), d = L * q; return [mx + Math.sin(e) * d, my - Math.cos(e) * d * 0.98 + droop * L * Math.max(0, q - 0.62) ** 2 * 3] }
      for (const s of [-1, 1]) { // the two sides of a pleat catch different light
        const v = (s > 0 ? 1.12 : 0.74) * (0.88 + 0.24 * r()), grad = g.createRadialGradient(mx, my, R * 0.05, mx, my, R)
        grad.addColorStop(0, `rgb(${150 * v},${168 * v},${92 * v})`); grad.addColorStop(0.35, `rgb(${98 * v},${134 * v},${62 * v})`); grad.addColorStop(0.85, `rgb(${92 * v},${128 * v},${58 * v})`); grad.addColorStop(1, `rgb(${168 * v},${150 * v},${98 * v})`)
        g.fillStyle = grad; g.beginPath(); g.moveTo(mx, my)
        for (let q = 0.1; q <= 1.001; q += 0.1) g.lineTo(...pt(q, s))
        for (let q = 1; q >= 0.1; q -= 0.1) g.lineTo(...pt(q, 0))
        g.closePath(); g.fill()
      }
    }
  },
  /** One leaf of a banana, lying: the stalk comes in from the left. Wind has torn it along the side veins. */
  banana(p, x, y, w, h) {
    const { g, r } = p, my = y + h / 2, half = (t: number) => h * 0.46 * Math.min(1, (t * 7) ** 0.6) * (1 - Math.max(0, t - 0.5) ** 2 * 3.7) ** 0.7
    const X = (t: number) => x + w * (0.03 + 0.95 * t)
    for (const s of [-1, 1]) {
      let t = 0.03
      while (t < 0.985) {
        // Strips between two tears, each hanging a little differently
        const wide = 0.02 + 0.13 * r() ** 2, end = Math.min(0.99, t + wide), sl = 0.022 + 0.01 * r(), gap = r() < 0.75 ? 0.002 + 0.006 * r() : 0, v = 0.82 + 0.3 * r()
        g.beginPath(); g.moveTo(X(t), my)
        for (let i = 0; i <= 6; i++) { const q = t + ((end - t) * i) / 6; g.lineTo(X(q + sl) + (i === 0 ? gap * w : i === 6 ? -gap * w : 0), my + s * half(Math.min(0.995, q)) * (0.97 + 0.05 * r())) }
        g.lineTo(X(end), my); g.closePath()
        const grad = g.createLinearGradient(0, my, 0, my + s * h * 0.46)
        grad.addColorStop(0, `rgb(${134 * v},${168 * v},${70 * v})`); grad.addColorStop(0.3, `rgb(${92 * v},${142 * v},${50 * v})`); grad.addColorStop(0.9, `rgb(${84 * v},${130 * v},${46 * v})`); grad.addColorStop(1, `rgb(${158 * v},${146 * v},${76 * v})`)
        g.fillStyle = grad; g.fill(); g.save(); g.clip()
        for (let q = t; q < end; q += 0.0035) { g.strokeStyle = r() < 0.5 ? `rgba(40,70,15,${0.1 + 0.2 * r()})` : `rgba(200,220,130,${0.06 + 0.14 * r()})`; g.lineWidth = 1; g.beginPath(); g.moveTo(X(q), my); g.lineTo(X(q + sl), my + s * h * 0.47); g.stroke() }
        g.restore()
        t = end
      }
    }
    const rib = g.createLinearGradient(0, my - h * 0.03, 0, my + h * 0.03)
    rib.addColorStop(0, '#d3dc98'); rib.addColorStop(0.5, '#b9c777'); rib.addColorStop(1, '#7f9148')
    g.fillStyle = rib; g.beginPath(); g.moveTo(x, my - h * 0.04); g.lineTo(X(0.99), my - 1); g.lineTo(X(0.99), my + 1); g.lineTo(x, my + h * 0.04); g.closePath(); g.fill()
  },
  /** Spanish moss: grey threads that hang in tangles from a branch at the top */
  moss(p, x, y, w, h) {
    const { g, r } = p
    for (let i = 0; i < 260; i++) {
      const lock = Math.floor(r() * 7), top = x + w * (0.12 + 0.76 * ((lock + 0.5) / 7)) + (r() - 0.5) * w * 0.13, long = h * (0.35 + 0.62 * ((lock * 0.37 + 0.2) % 1)) * (0.45 + 0.55 * r()), v = 112 + 90 * r() * (0.4 + 0.6 * (i / 260))
      let px = top, py = y + h * 0.01, a = (r() - 0.5) * 0.8
      g.strokeStyle = `rgb(${v},${v * 1.02},${v * 0.86})`
      for (let q = 0; q < 18; q++) {
        a = a * 0.72 + (r() - 0.5) * 0.9
        const nx = Math.min(x + w * 0.97, Math.max(x + w * 0.03, px + Math.sin(a) * long * 0.05 + (top - px) * 0.1)), ny = py + (long / 18) * Math.cos(a * 0.7)
        g.lineWidth = Math.max(0.9, w * 0.016 * (1 - q / 20)); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke()
        if (r() < 0.35) { g.lineWidth = Math.max(0.8, w * 0.006); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + (r() - 0.5) * w * 0.12, py + h * 0.01, px + (r() - 0.5) * w * 0.14, py + h * 0.035); g.stroke() }
        px = nx; py = ny
      }
    }
  },
  /** Frangipani: a rosette of long leaves at the end of a fat twig, with white flowers that have a yellow eye */
  plumeria(p, x, y, w, h) {
    const { g, r } = p, mx = x + w / 2, top = p.twig(mx, y + h * 0.985, 0, h * 0.4, w * 0.07, w * 0.055, '#9d968a').at(-1)!
    const leaves = Array.from({ length: 15 }, (_, i) => ({ a: (((i * 0.618) % 1) - 0.5) * 4.3, s: r() })).sort((a, b) => Math.abs(b.a) - Math.abs(a.a))
    leaves.forEach(({ a, s }, i) => p.leaf('ficus', top[0] + Math.sin(a) * w * 0.02, top[1] + h * 0.02, a, h * (0.35 + 0.09 * s), 0.56, [1.25, 1.2, 1], 0.82 + 0.5 * (i / 15) + 0.1 * s))
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4 + r() * 0.5, q = w * 0.034 * Math.sqrt(i + r()), fx = top[0] + Math.cos(a) * q * 1.15, fy = top[1] - h * 0.09 + Math.sin(a) * q * 0.85, s = w * (0.024 + 0.012 * r()), t0 = r() * 6
      for (let k = 0; k < 5; k++) {
        const t = t0 + (k / 5) * 6.283, cx = fx + Math.cos(t) * s * 0.62, cy = fy + Math.sin(t) * s * 0.55, gr = g.createRadialGradient(fx, fy, s * 0.1, fx, fy, s * 1.35)
        gr.addColorStop(0, '#f2c22e'); gr.addColorStop(0.32, '#f8e59a'); gr.addColorStop(0.55, '#fbf8ee'); gr.addColorStop(1, '#e9e4d8')
        g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, s * 0.72, s * 0.44, t + 0.35, 0, 6.3); g.fill()
        g.strokeStyle = 'rgba(150,140,120,.35)'; g.lineWidth = 0.8; g.stroke()
      }
    }
  },
  /** Bamboo: thin twigs with leaves in threes and fives, all hanging a little */
  bamboo(p, x, y, w, h) {
    const { r } = p, stem = p.twig(x + w / 2, y + h * 0.985, 0, h * 0.68, w * 0.014, w * 0.006, '#8f9a55', 0.35), twigs = [stem]
    for (const [i, t, l] of [[3, -0.95, 0.34], [5, 0.95, 0.36], [7, -0.75, 0.34], [9, 0.7, 0.3], [11, -0.45, 0.26]] as const) twigs.push(p.twig(stem[i][0], stem[i][1], t, h * l, w * 0.007, w * 0.004, '#96a05c', t * 0.6))
    const tufts = twigs.flatMap((t) => [5, 9, 14].map((i) => t[i])).sort(() => r() - 0.5)
    tufts.forEach(([lx, ly, t], j) => { const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) p.leaf('olive', lx, ly, t + (i - (n - 1) / 2) * 0.5 + (r() - 0.5) * 0.3 + Math.sign(Math.sin(t) || 1) * 0.35, h * (0.15 + 0.09 * r()), 0.85, [1.06, 1.3, 0.55], (0.85 + 0.5 * (j / tufts.length)) * (0.85 + 0.3 * r())) })
  },
  /** Eucalyptus: sickle leaves that hang straight down from a bowed twig */
  gum(p, x, y, w, h) {
    const { r } = p, twigs = [p.twig(x + w / 2, y + h * 0.985, 0, h * 0.95, w * 0.016, w * 0.006, '#9a6a4e', 0.5)]
    for (const [i, t, l] of [[4, -0.8, 0.52], [6, 0.9, 0.46], [9, -0.7, 0.4], [10, 0.8, 0.3]] as const) twigs.push(p.twig(twigs[0][i][0], twigs[0][i][1], t, h * l, w * 0.008, w * 0.004, '#a5705a', t * 1.1))
    const spots = twigs.flatMap((t, k) => t.slice(k ? 2 : 5)).sort(() => r() - 0.5)
    spots.forEach(([lx, ly], j) => p.leaf(r() < 0.75 ? 'olive' : 'olive-pale', lx, ly, 3.14 + (r() - 0.5) * 1.5, h * (0.16 + 0.1 * r()), 0.95, [0.95, 1.02, 0.86], (0.8 + 0.5 * (j / spots.length)) * (0.85 + 0.3 * r())))
  },
  /** One cushion of cactus spines */
  spines(p, x, y, w, h) {
    const { g, r } = p, mx = x + w / 2, my = y + h / 2
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, l = w * (0.24 + 0.24 * r()), v = 175 + 70 * r(); g.strokeStyle = `rgb(${v},${v * 0.93},${v * 0.8})`; g.lineWidth = Math.max(2, w * 0.02); g.lineCap = 'round'; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a) * l, my + Math.sin(a) * l); g.stroke() }
    g.fillStyle = '#8d8374'; g.beginPath(); g.arc(mx, my, w * 0.09, 0, 6.3); g.fill()
  },
}
