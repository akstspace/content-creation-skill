/** Drawing tools shared by the picture sheet and the national prints. */
export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void
export const SANS = 'Arial, Helvetica, sans-serif', SERIF = 'Georgia, "Times New Roman", serif'

export const fill = (c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, r = 0) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
export const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, { font = SANS, bold = true, align = 'center' as CanvasTextAlign, width = 0, alt = '' } = {}) => {
  if (!can(s)) s = alt // no font for this script on this device: the Latin spelling instead of empty boxes
  c.font = `${bold ? 'bold ' : ''}${size}px ${font}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'
  if (width) c.fillText(s, x, y, width); else c.fillText(s, x, y)
}
/** Raised or cut lettering: a light and a dark edge under the letters, lit from above. */
export const cast = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, width: number, font = SANS) => {
  text(c, s, x, y + size * 0.045, size, 'rgba(0,0,0,.6)', { width, font }); text(c, s, x, y - size * 0.035, size, 'rgba(255,255,255,.45)', { width, font }); text(c, s, x, y, size, 'rgba(120,20,16,.35)', { width, font })
}
/** Repeatable noise, so the sheet is the same everywhere. */
export const dice = (seed: number) => () => ((seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296
export const scuff = (c: CanvasRenderingContext2D, w: number, h: number, n: number, color: string, seed = 5) => {
  const r = dice(seed); c.strokeStyle = color
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = r() * 6.3, l = r() * r() * w * 0.2; c.lineWidth = 0.4 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke() }
}


/** A painted board or enamel plate: colour, thin border inset, rounded corners. */
export const board = (c: CanvasRenderingContext2D, w: number, h: number, paper: string, line = '', r = 10, inset = 7, t = 4) => { fill(c, paper, 0, 0, w, h); if (line) { c.strokeStyle = line; c.lineWidth = t; c.beginPath(); c.roundRect(inset, inset, w - inset * 2, h - inset * 2, r); c.stroke() } }
export const poly = (c: CanvasRenderingContext2D, color: string, pts: number[]) => { c.fillStyle = color; c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill() }
export const dot = (c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
export const ring = (c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number, t: number) => { c.strokeStyle = color; c.lineWidth = t; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke() }
/** Straight arrow from the middle of its tail, pointing up when `turn` is 0. */
export const arrow = (c: CanvasRenderingContext2D, color: string, x: number, y: number, l: number, t: number, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); poly(c, color, [-t / 2, l / 2, -t / 2, -l * 0.08, -t * 1.35, -l * 0.08, 0, -l / 2, t * 1.35, -l * 0.08, t / 2, -l * 0.08, t / 2, l / 2]); c.restore() }
/** Bicycle for signs, on a field 100 wide */
export const cycle = (c: CanvasRenderingContext2D, color: string, x: number, y: number, s: number) => {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.strokeStyle = color; c.lineWidth = 5.5; c.lineCap = c.lineJoin = 'round'
  for (const q of [-28, 28]) { c.beginPath(); c.arc(q, 12, 19, 0, 7); c.stroke() }
  c.beginPath(); c.moveTo(-28, 12); c.lineTo(-13, -14); c.lineTo(18, -14); c.lineTo(-2, 12); c.closePath(); c.moveTo(-2, 12); c.lineTo(-16, -23); c.moveTo(-23, -24); c.lineTo(-9, -24); c.moveTo(28, 12); c.lineTo(15, -27); c.lineTo(26, -30); c.stroke(); c.restore()
}

/** People on crossing signals, drawn on a 100 x 100 field. */
export const person = (walk: boolean, ink = '#fff'): Draw => (c, w) => {
  c.save(); c.scale(w / 100, w / 100); c.fillStyle = c.strokeStyle = ink; c.lineCap = c.lineJoin = 'round'
  c.beginPath(); c.arc(walk ? 53 : 50, 17, 8, 0, 7); c.fill()
  c.lineWidth = 15; c.beginPath(); c.moveTo(walk ? 51 : 50, 36); c.lineTo(walk ? 48 : 50, 54); c.stroke()
  c.lineWidth = 8.5; c.beginPath()
  if (walk) { c.moveTo(50, 56); c.lineTo(60, 72); c.lineTo(66, 90); c.moveTo(46, 56); c.lineTo(42, 74); c.lineTo(28, 88) } else { c.moveTo(45.5, 56); c.lineTo(45.5, 90); c.moveTo(54.5, 56); c.lineTo(54.5, 90) }
  c.stroke(); c.lineWidth = 6.5; c.beginPath()
  if (walk) { c.moveTo(56, 33); c.lineTo(68, 46); c.lineTo(76, 42); c.moveTo(46, 33); c.lineTo(33, 45); c.lineTo(32, 56) } else { c.moveTo(41, 33); c.lineTo(38, 57); c.moveTo(59, 33); c.lineTo(62, 57) }
  c.stroke(); c.restore()
}

const known = new Map<number, boolean>()
/** Is there a font for this? Compared by eye with a character that no font has. */
export function can(s: string) {
  const ch = [...s].find((q) => q.codePointAt(0)! > 0x589)
  if (!ch) return true
  const block = ch.codePointAt(0)! >> 8
  let ok = known.get(block)
  if (ok === undefined) {
    const c = document.createElement('canvas'), g = (c.width = c.height = 32, c.getContext('2d', { willReadFrequently: true })!), look = (q: string) => { g.clearRect(0, 0, 32, 32); g.font = `24px ${SANS}`; g.textBaseline = 'middle'; g.fillText(q, 2, 16); return g.getImageData(0, 0, 32, 32).data.join() }
    known.set(block, (ok = look(ch) !== look('\u{10fffe}')))
  }
  return ok
}
