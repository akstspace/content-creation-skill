import { areaAt } from './areas'
import * as THREE from 'three'

/** One picture with everything that is printed on vehicles: number plates of the country one is in, signs and lettering. */
const W = 1536, H = 1536, COL = 384, ROW = 96, ROWS = 8, SQ = [192, 160], TYRE_Y = 930, WORDS_Y = 972
export const PRINT_GLSL = /* glsl */ `
  uniform sampler2D uPrint;
  /** Plate number n (0..1) of a kind: 1 front, .8 back, .6 taxis and lorries, .4 small or electric cars, .2 and .1 the square ones on two wheels */
  vec2 plateAt(vec2 u, float kind, float n) {
    u = mix(vec2(.004), vec2(.996), u);
    vec2 p = kind > .3 ? vec2(floor((1. - kind) * 5. + .5) + u.x, floor(n * ${ROWS}.) + 1. - u.y) * vec2(${COL}., ${ROW}.)
      : vec2(floor(n * 4.) + (kind < .15 ? 4. : 0.) + u.x, 1. - u.y) * vec2(${SQ[0]}., ${SQ[1]}.) + vec2(0., ${ROWS * ROW}.);
    return vec2(p.x / ${W}., 1. - p.y / ${H}.);
  }
  vec2 tyreAt(vec2 u) { return vec2(u.x, 1. - (${TYRE_Y}. + (1. - u.y) * 38.) / ${H}.); }`

export type PlateKind = 'front' | 'rear' | 'trade' | 'light' | 'square' | 'squareTrade'
const CODE: Record<PlateKind, number> = { front: 1, rear: 0.8, trade: 0.6, light: 0.4, square: 0.2, squareTrade: 0.1 }
/** Finish of a plate; its geometry needs uv from corner to corner. */
export const plateLook = (k: PlateKind) => ({ fx: 'plate' as const, color: new THREE.Color(CODE[k], CODE[k], CODE[k]).getHex(), rough: 0.35 })

type G = CanvasRenderingContext2D
const B = 'BCDFGHJKLMNPRSTVWXZ', FONT = '"Overpass Mono", "DIN Alternate", "Roboto Mono", monospace', SANS = 'Overpass, "Arial Narrow", Arial, sans-serif'
const rnd = Math.random, pick = <T>(l: ArrayLike<T>) => l[Math.floor(rnd() * l.length)]
/** B stands for any letter, # for any digit; both end up as made-up numbers. */
const number = (p: string, letters = B) => p.replace(/[B#]/g, (c) => (c === 'B' ? pick(letters) : String(Math.floor(rnd() * 10))))
/** Text stretched into a box, x and y in the middle of it. */
function fit(g: G, t: string, x: number, y: number, w: number, h: number, font = FONT, weight = 700, keep = false) {
  g.save()
  g.font = `${weight} 100px ${font}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'
  const m = g.measureText(t), tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1, th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 1
  let sx = w / tw, sy = h / th
  if (keep) sx = sy = Math.min(sx, sy)
  g.translate(x, y); g.scale(sx, sy); g.fillText(t, m.actualBoundingBoxLeft - tw / 2, m.actualBoundingBoxAscent - th / 2)
  g.restore()
}

interface Style {
  /** Size in millimetres, and of the square ones */ size: [number, number]; square: [number, number]
  /** Ground colours by kind */ ground: Partial<Record<PlateKind, string>>
  ink?: Partial<Record<PlateKind, string>>
  text: Partial<Record<PlateKind, string[]>> & { front: string[] }
  letters?: string; border?: string
  /** Blue strip at the side */ band?: string; stars?: boolean; band2?: string
  more?: (g: G, w: number, h: number, kind: PlateKind) => void
  /** Room left for the number: x0, x1, height, middle, as shares of the plate */ box?: [number, number, number, number]
}
const EU = (band: string, front: string[], more: Partial<Style> = {}): Style => ({ size: [520, 110], square: [220, 165], ground: { front: '#eef0ee' }, text: { front }, band, stars: true, ...more })
const seal = (g: G, x: number, y: number, r: number, a: string, b: string) => { g.fillStyle = a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.fill() }
const STYLES: Record<string, Style> = {
  nl: EU('NL', ['B-###-BB', '##-BBB-#', 'BB-###-B', '#-BBB-##'], { ground: { front: '#f3b807', trade: '#8dbbe4' } }),
  gb: { size: [520, 111], square: [229, 178], ground: { front: '#f1f1ec', rear: '#f6c614' }, text: { front: ['LB2# BBB', 'BB1# BBB', 'BB6# BBB', 'BB7# BBB'] } },
  de: EU('D', ['@ BB ####', '@ BB ###', '@ B ####'], { more: (g, w, h) => { seal(g, w * 0.335, h * 0.32, 13, '#c9d3cf', '#7a8f3a'); seal(g, w * 0.335, h * 0.7, 13, '#b9bfc4', '#c23b2e') } }),
  fr: EU('F', ['BB-###-BB'], { band2: '@' }),
  it: EU('I', ['BB ###BB'], { band2: '@' }),
  es: EU('E', ['#### BBB'], { ground: { front: '#eef0ee', trade: '#2f6cb5' }, ink: { trade: '#f2f4f4' } }),
  gr: EU('GR', ['BBB-####'], { letters: 'ABEZHIKMNOPTYX' }),
  tr: EU('TR', ['@ BBB ##', '@ BB ###'], { stars: false }),
  us: { size: [305, 152], square: [178, 102], ground: { front: '#eceee9', trade: '#efe9d0' }, ink: { front: '#1c2f63' }, text: { front: ['BBB ####', 'BBB-####'], trade: ['Y##BBB', 'T###BB'] }, box: [0.05, 0.95, 0.46, 0.53], more: (g, w, h) => { g.fillStyle = '#27477f'; g.fillRect(0, 0, w, h * 0.17); g.fillStyle = '#e9ecef'; fit(g, 'LIBERTY', w / 2, h * 0.09, w * 0.36, h * 0.085, SANS, 800); g.fillStyle = '#27477f'; g.fillRect(w * 0.1, h * 0.86, w * 0.8, h * 0.03); g.fillStyle = '#d2432f'; g.fillRect(w * 0.88, h * 0.2, w * 0.07, h * 0.1) } },
  mx: { size: [305, 152], square: [178, 102], ground: { front: '#eef0ea' }, ink: { front: '#20242a' }, text: { front: ['BBB-##-##', 'B##-BBB'], trade: ['B-####-B'] }, box: [0.05, 0.95, 0.42, 0.52], more: (g, w, h) => { g.fillStyle = '#8c2348'; g.fillRect(0, 0, w, h * 0.15); g.fillRect(0, h * 0.86, w, h * 0.14); g.fillStyle = '#f0ece6'; fit(g, 'CIUDAD', w / 2, h * 0.08, w * 0.3, h * 0.08, SANS, 800) } },
  br: { size: [400, 130], square: [200, 170], ground: { front: '#eef0ee' }, ink: { trade: '#b3221c' }, text: { front: ['BBB#B##'] }, box: [0.05, 0.96, 0.52, 0.6], more: (g, w, h) => { g.fillStyle = '#1b3f8f'; g.fillRect(0, 0, w, h * 0.24); g.fillStyle = '#f2f4f4'; fit(g, 'BRASIL', w / 2, h * 0.12, w * 0.2, h * 0.11, SANS, 700); g.fillStyle = '#2f8f4a'; g.fillRect(w * 0.88, h * 0.05, w * 0.08, h * 0.14) } },
  jp: { size: [330, 165], square: [230, 125], ground: { front: '#eff0ec', trade: '#1c6a41', light: '#f2c21c' }, ink: { front: '#17603a', trade: '#f2f4f0', light: '#17181a' }, text: { front: ['##-##'] }, box: [0.2, 0.95, 0.46, 0.66], more: (g, w, h) => { fit(g, `${area} ${number('3##')}`, w * 0.5, h * 0.21, w * 0.46, h * 0.2, SANS, 500); fit(g, pick('さすせそたちつてとなにぬ'), w * 0.1, h * 0.66, w * 0.09, h * 0.2, SANS, 500); g.beginPath(); g.arc(w * 0.13, h * 0.16, 7, 0, 7); g.fill() } },
  cn: { size: [440, 140], square: [220, 140], ground: { front: '#1f4fa3', light: '#8fd3a4' }, ink: { front: '#f2f5f7', light: '#141618' }, text: { front: ['B·#####', 'B·B####'], light: ['BD#####'] }, box: [0.2, 0.96, 0.66, 0.5], more: (g, w, h) => fit(g, area, w * 0.11, h * 0.5, w * 0.11, h * 0.6, SANS, 700) },
  in: { size: [500, 120], square: [200, 150], ground: { front: '#f0f0ea', trade: '#f0b90f' }, text: { front: ['@0#BB####', '@1#B####'], trade: ['@0#B####', '@1#BB####'] }, box: [0.12, 0.97, 0.55, 0.5], more: (g, w, h) => { g.fillStyle = '#2c55a8'; fit(g, 'IND', w * 0.055, h * 0.72, w * 0.05, h * 0.16, SANS, 800); g.fillStyle = '#9fb8c9'; g.fillRect(w * 0.035, h * 0.2, w * 0.04, h * 0.3) } },
  th: { size: [340, 150], square: [220, 170], ground: { front: '#f0f1ee', trade: '#f1c21b' }, text: { front: ['####'] }, box: [0.42, 0.95, 0.5, 0.36], more: (g, w, h) => { fit(g, `${pick('123456789')}${pick('กขคฆงจฉชฌญ')}${pick('กขคฆงจฉชฌญ')}`, w * 0.21, h * 0.37, w * 0.3, h * 0.48, SANS, 600); fit(g, area, w * 0.5, h * 0.81, w * 0.6, h * 0.2, SANS, 500) } },
  ke: { size: [520, 112], square: [230, 170], ground: { front: '#f1f1ec', rear: '#f3c31a' }, text: { front: ['BBB ###B', 'BBB ####'] } },
  ae: { size: [520, 110], square: [220, 165], ground: { front: '#f1f1ed' }, text: { front: ['#####', '####'], trade: ['####'] }, box: [0.4, 0.96, 0.6, 0.5], more: (g, w, h) => { fit(g, pick('ABCDEFGHJKLMNOPRSTU'), w * 0.08, h * 0.5, w * 0.06, h * 0.56, SANS, 700); fit(g, 'دبي', w * 0.24, h * 0.34, w * 0.13, h * 0.4, SANS, 700); fit(g, 'DUBAI', w * 0.24, h * 0.76, w * 0.17, h * 0.2, SANS, 800) } },
}
let style = STYLES.nl, rhd = false, land = 'nl', area = ''
/** Country that vehicles are being built for */
export const country = () => land
const LEFT = ['gb', 'in', 'jp', 'th']
/** Size in metres of the plates used in this country */
export const plateSize = (k: PlateKind): [number, number] => { const s = k.startsWith('square') ? style.square : style.size; return [s[0] / 1000, s[1] / 1000] }
/** Plates cover this shape of number; meshes built for another shape cannot be used again. */
export const placeKey = () => `${style.size}${style.square}${rhd ? 'r' : 'l'}`
export const rightHandDrive = () => rhd

let pen: G | null = null
const print = { value: null as THREE.Texture | null }
export const prints = print
function open(): G | null {
  if (pen || typeof document === 'undefined') return pen
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  pen = c.getContext('2d')!
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.premultiplyAlpha = true
  print.value = t
  pen.fillStyle = '#fff'
  for (const x of [0, W / 2]) fit(pen, 'RADIAL  205/55 R16 91V  TUBELESS   M+S   ROAD GRIP 5', x + W / 4, TYRE_Y + 19, W * 0.42, 28, SANS, 800)
  plates()
  return pen
}
function plates() {
  const g = pen!, s = style
  const one = (kind: PlateKind, x: number, y: number, pw: number, ph: number) => {
    const base: PlateKind = kind === 'squareTrade' ? 'trade' : kind === 'square' ? 'rear' : kind, sq = kind.startsWith('square'), [w, h] = sq ? s.square : s.size
    const from = <T>(m: Partial<Record<PlateKind, T>> | undefined) => m?.[base] ?? m?.front
    g.save()
    g.beginPath(); g.rect(x, y, pw, ph); g.clip()
    g.translate(x, y); g.scale(pw / w, ph / h)
    g.fillStyle = from(s.ground)!; g.fillRect(0, 0, w, h)
    const ink = from(s.ink) ?? '#121315', text = number(pick(from(s.text)!), s.letters).replace('@', area)
    if (sq) {
      // Two lines: letters above, digits below
      const cut = text.search(/[-· ]/) > 0 ? text.search(/[-· ](?=[^-· ]*$)/) : Math.ceil(text.length / 2)
      g.fillStyle = ink; fit(g, text.slice(0, cut).replace(/[-· ]/g, ' '), w / 2, h * 0.29, w * 0.72, h * 0.34); fit(g, text.slice(cut).replace(/^[-· ]/, ''), w / 2, h * 0.71, w * 0.74, h * 0.36)
    } else {
      let [x0, x1, th, my] = s.box ?? [0.03, 0.97, 0.7, 0.52]
      if (s.band) {
        g.fillStyle = '#1d3f94'; g.fillRect(0, 0, 44, h); x0 = 0.118; x1 = 0.955
        if (s.stars) { g.fillStyle = '#f0c419'; for (let i = 0; i < 12; i++) g.fillRect(22 + Math.cos(i * 0.5236) * 12 - 1.6, 32 + Math.sin(i * 0.5236) * 12 - 1.6, 3.2, 3.2) }
        g.fillStyle = '#f2f4f6'; fit(g, s.band, 22, 82, 24, 22, SANS, 800, true)
        if (s.band2) { g.fillStyle = '#1d3f94'; g.fillRect(w - 44, 0, 44, h); g.fillStyle = '#f2f4f6'; fit(g, s.band2.replace('@', area), w - 22, 84, 24, 18, SANS, 800, true); x1 = 0.888 }
      }
      g.fillStyle = ink; fit(g, text, (w * (x0 + x1)) / 2, h * my, w * (x1 - x0), h * th)
      g.fillStyle = ink; s.more?.(g, w, h, base)
    }
    // Pressed rim and the shade inside it
    g.lineWidth = 4; g.strokeStyle = ink; g.globalAlpha = 0.85; g.strokeRect(5, 5, w - 10, h - 10); g.globalAlpha = 0.25; g.strokeStyle = '#000'; g.lineWidth = 6; g.strokeRect(0, 0, w, h)
    g.globalAlpha = 0.07; g.fillStyle = '#3a2c1a'; g.fillRect(0, h * 0.75, w, h * 0.25)
    g.restore()
  }
  for (let r = 0; r < ROWS; r++) (['front', 'rear', 'trade', 'light'] as const).forEach((k, c) => one(k, c * COL, r * ROW, COL, ROW))
  for (let c = 0; c < 8; c++) one(c < 4 ? 'square' : 'squareTrade', c * SQ[0], ROWS * ROW, SQ[0], SQ[1])
  print.value!.needsUpdate = true
}
/** Number plates and the side of the steering wheel follow the place. `@` in a style stands for the mark of the area. Tells whether it is another one than before: then all words are wiped, so meshes with lettering must be built again. */
export function setPlates(code: string, at?: { lat: number; lon: number }, left = LEFT.includes(code)): boolean {
  const mark = areaAt(code, at)
  if (code === land && mark === area && left === rhd && pen) return false
  const other = code !== land || mark !== area || left !== rhd
  rhd = left; land = code; area = mark; style = STYLES[code] ?? STYLES.de
  if (pen) { pen.clearRect(0, WORDS_Y, W, H - WORDS_Y); words.clear(); wx = 0; wy = WORDS_Y; wh = 0; plates() } else open()
  return other
}

export interface Print { u0: number; v0: number; u1: number; v1: number; /** width over height */ aspect: number }
const words = new Map<string, Print>()
let wx = 0, wy = WORDS_Y, wh = 0
/** Room for a word or a small drawing; drawn once and kept. `h` is the height in pixels. */
export function stamp(key: string, w: number, h: number, draw: (g: G, w: number, h: number) => void): Print {
  let p = words.get(key)
  if (p) return p
  const g = open()
  if (wx + w > W) { wx = 0; wy += wh + 4; wh = 0 }
  if (!g || wy + h > H) return { u0: 0, v0: 0, u1: 0, v1: 0, aspect: w / h }
  g.save(); g.beginPath(); g.rect(wx, wy, w, h); g.clip(); g.translate(wx, wy); draw(g, w, h); g.restore()
  p = { u0: (wx + 0.5) / W, v0: 1 - (wy + h - 0.5) / H, u1: (wx + w - 0.5) / W, v1: 1 - (wy + 0.5) / H, aspect: w / h }
  wx += w + 4; wh = Math.max(wh, h)
  words.set(key, p); print.value!.needsUpdate = true
  return p
}
/** Lettering, on its own or on a coloured board. */
export const word = (t: string, color = '#141414', { bg, h = 56, weight = 800, wide = 1, pad = 0.12 }: { bg?: string; h?: number; weight?: number; wide?: number; pad?: number } = {}): Print => {
  const g = open()
  let w = h * t.length * 0.62 * wide
  if (g) { g.font = `${weight} 100px ${SANS}`; w = (g.measureText(t).width / 100) * h * 1.25 * wide + h * pad * 3 }
  return stamp(`${t}|${color}|${bg}|${h}|${wide}`, Math.ceil(Math.min(w, 760)), h, (g, w, h) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h) } g.fillStyle = color; fit(g, t, w / 2, h / 2, w - h * pad * 2.4, h * (1 - pad * 2), SANS, weight) })
}
/** Plane of a print, centred, `h` metres high, facing +z */
export function printPlane(p: Print, h: number, w = h * p.aspect) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv
  for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) ? p.u1 : p.u0, uv.getY(i) ? p.v1 : p.v0)
  return g
}
