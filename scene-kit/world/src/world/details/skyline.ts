import { inPoly, type RGB } from '../shapes'
import { riseAt, type Slopes } from '../roofs'
import { dice, on, type Site } from './front'
import { letters } from './letters'
import { F, dim, glass, metal, trim, type Paint } from './pen'

const ROUND = F.Front | F.Back | F.Sides, RED = glass([0.9, 0.03, 0.015], 2), FAN = metal([0.05, 0.05, 0.055])
/** What roof signs say: trades, never brands */
const ROOF: Record<string, string[]> = { us: ['HOTEL', 'GARAGE', 'STORAGE', 'THEATRE', 'FURNITURE'], jp: ['HOTEL', '天王', '大山', '日本'], cn: ['大中', '天平', '山水'], br: ['HOTEL', 'BANCO', 'CINEMA'], tr: ['OTEL', 'SINEMA'], in: ['HOTEL', 'CINEMA', 'BATTERIES'], th: ['HOTEL', 'CINEMA'] }
/** Offices and prewar towers end differently: the first in glass and sheet metal, the second in masonry. */
const GLASS = /curtain|tower|gold|marina|condo|highrise|bureau|fixed|ribbon|zakkyo|office|oficina|ufficio|tinted|modern|new-build|loft|glass/

/** Everything that stands on top of a tower. Returns false when there is no room for it. */
export function towerTop(t: Site): boolean {
  const { p, r, pen, st, wall } = t, { box, code } = p, H = p.height, y = r.eaves, top = y + r.parapet, k = p.rand(800), rnd = dice(t, 801), steel = metal([0.4, 0.41, 0.42]), sheet = metal(k < 0.5 ? [0.36, 0.38, 0.4] : [0.2, 0.21, 0.22]), modern = GLASS.test(p.windowId) || p.kind === 1 && t.made === 'panel'
  /* the largest plant room that stays inside the outline */
  let q = 0.64
  const holds = (a: number, b: number, u = 0, v = 0) => [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1]].every(([m, n]) => inPoly(p.rings, box.cx + box.ux * (u + m * a) - box.uz * (v + n * b), box.cz + box.uz * (u + m * a) + box.ux * (v + n * b)))
  while (q > 0.2 && !holds(box.hl * q + 0.8, box.hw * q + 0.8)) q -= 0.08
  const a = Math.min(box.hl * q, 16), b = Math.min(box.hw * q, 9), h = Math.min(6.5, 2.8 + H * 0.025 + k)
  if (q <= 0.2 || a < 1.8 || b < 1.5) return false
  pen.within(box.cx, box.cz, box.ux, box.uz, () => {
    let roof = y + h
    if (modern) {
      // Louvred sheet metal round machines: a dark core behind slats
      pen.box(FAN, -a + 0.12, a - 0.12, y, roof - 0.3, -b + 0.12, b - 0.12, ROUND)
      for (const right of [0, 1, 2, 3]) { const L = right % 2 ? b : a, face = () => { for (let i = 0; i < 5; i++) pen.box(sheet, -L, L, y + 0.25 + (i * (h - 0.6)) / 5, y + 0.25 + ((i + 0.72) * (h - 0.6)) / 5, 0, 0, F.Front) }
        const c = [[0, b, 1, 0], [a, 0, 0, -1], [0, -b, -1, 0], [-a, 0, 0, 1]][right]; pen.within(pen.X(c[0], c[1]), pen.Z(c[0], c[1]), pen.sx * c[2] + pen.nx * c[3], pen.sz * c[2] + pen.nz * c[3], face) }
      pen.box(sheet, -a - 0.05, a + 0.05, roof - 0.35, roof, -b - 0.05, b + 0.05, F.All)
    } else {
      // Brick tank house with a cornice; some carry a copper roof, some a second step
      const stone = st.stone
      pen.box(wall, -a, a, y, roof, -b, b, ROUND); pen.box(stone, -a - 0.14, a + 0.14, roof - 0.3, roof, -b - 0.14, b + 0.14, F.All)
      for (const s of [-0.5, 0.5]) for (const back of [0, 1]) pen.within(box.cx, box.cz, back ? -box.ux : box.ux, back ? -box.uz : box.uz, () => { pen.box(FAN, s * a - 0.45, s * a + 0.45, y + 0.9, roof - 0.9, b, b + 0.01, F.Front); pen.box(stone, s * a - 0.55, s * a + 0.55, y + 0.78, y + 0.9, b, b + 0.1, F.Shown) })
      if (H > 34 && (code === 'us' || code === 'cn') && k < 0.55) {
        const R = Math.min(a, b) * 1.3, c = k < 0.3 ? trim([0.18, 0.33, 0.27]) : dim(st.stone, 0.9), e: number[][] = [[-a, b], [a, b], [a, -b], [-a, -b]]
        for (let i = 0; i < 4; i++) { const [m, n] = e[i], [u, v] = e[(i + 1) % 4]; pen.face(c, [m, roof, n, u, roof, v, u * 0.12, roof + R, v * 0.12, m * 0.12, roof + R, n * 0.12]) }
        roof += R; pen.pipe(st.lead, [0, roof - 0.1, 0], [0, roof + 2.4, 0], 0.07, 5)
      } else if (k > 0.75 && a > 3) { pen.box(wall, -a * 0.5, a * 0.5, roof, roof + 2.4, -b * 0.6, b * 0.6, ROUND); pen.box(stone, -a * 0.5 - 0.1, a * 0.5 + 0.1, roof + 2.4, roof + 2.6, -b * 0.6 - 0.1, b * 0.6 + 0.1, F.All); roof += 2.6 }
    }
    /* cooling towers in a row beside it, or on its roof */
    const side = box.hw - b > 3.4 && holds(a * 0.8, 0.5, 0, b + 2.4), v = side ? b + 1.5 : 0, y1 = side ? y : roof, n = Math.min(4, Math.floor((a * 1.7) / 2.7))
    const pad = H > 95 && a > 5 && ['us', 'cn', 'ae', 'br', 'jp', 'th', 'in'].includes(code) && p.rand(802) < 0.4
    if (!pad || side) if (modern || code !== 'us') for (let i = 0; i < n; i++) {
      const s = (i - (n - 1) / 2) * 2.7, c = metal([0.5, 0.51, 0.5])
      pen.box(c, s - 1.15, s + 1.15, y1 + 0.3, y1 + 2, v - 1.1, v + 1.1, F.All); pen.box(FAN, s - 0.95, s + 0.95, y1 + 0.45, y1 + 1.1, v + 1.1, v + 1.105, F.Front)
      pen.lathe(c, pen.X(s, v), pen.Z(s, v), y1 + 2, [0.86, 0, 0.8, 0.42, 0.72, 0.42, 0.7, 0.12], 9); pen.lathe(FAN, pen.X(s, v), pen.Z(s, v), y1 + 2, [0.72, 0.13, 0, 0.13], 9)
    }
    if (pad) {
      /* helicopter deck on struts, wider than the room below */
      const R = Math.min(9, Math.max(b, 5) * 1.15), y2 = roof + 1.1, ring: number[] = [], rim: number[] = [], c = metal(k < 0.5 ? [0.13, 0.3, 0.2] : [0.24, 0.25, 0.27]), white = trim([0.72, 0.72, 0.68])
      for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * 6.28318; ring.push(pen.X(Math.cos(g) * R, Math.sin(g) * R), pen.Z(Math.cos(g) * R, Math.sin(g) * R)); rim.push(Math.cos(g) * R, Math.sin(g) * R) }
      pen.deck(c, [ring], y2); pen.deck(dim(c, 0.4), [ring], y2 - 0.35, false)
      for (let i = 0; i < 16; i += 2) { const j = (i + 2) % 16; pen.face(white, [rim[j], y2 - 0.35, rim[j + 1], rim[i], y2 - 0.35, rim[i + 1], rim[i], y2, rim[i + 1], rim[j], y2, rim[j + 1]]) }
      for (const [s0, s1, o0, o1] of [[-1.6, -1, -2, 2], [1, 1.6, -2, 2], [-1, 1, -0.3, 0.3]]) pen.box(white, s0, s1, y2, y2 + 0.02, o0, o1, F.Top)
      for (const [m, w] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pen.pipe(steel, [m * a * 0.5, roof, w * b * 0.5], [m * R * 0.62, y2 - 0.3, w * R * 0.62], 0.12, 4)
      roof = y2
    }
    /* masts with lamps that warn aircraft */
    if (H > 40 && !pad) {
      const m = Math.min(H > 60 ? H * 0.13 : 6, 26) * (0.5 + k * 0.5), u = a * (p.rand(803) - 0.5)
      pen.pipe(steel, [u, roof, 0], [u, roof + m * 0.6, 0], 0.13, 5); pen.pipe(steel, [u, roof + m * 0.6, 0], [u, roof + m, 0], 0.055, 4)
      for (const z of [0.6, 1]) pen.lathe(RED, pen.X(u, 0), pen.Z(u, 0), roof + m * z, [0.11, 0, 0.14, 0.14, 0, 0.3], 5)
      if (m > 4) for (const [c, z] of [[0.7, 0.3], [-0.6, 0.42]]) { pen.pipe(steel, [u, roof + m * z, 0], [u + c, roof + m * z, 0.1], 0.03, 4); pen.box(trim([0.62, 0.62, 0.6]), u + c - 0.09, u + c + 0.09, roof + m * z - 0.7, roof + m * z + 0.7, 0.05, 0.16, F.All) }
    }
  })
  const near = r.front
  /* crane that lowers the window cleaners */
  if (near && modern && H > 45 && near.l > 9) {
    pen.frame(near.x, near.z, near.sx, near.sz)
    const s = near.l * (0.2 + rnd() * 0.6), c = trim(k < 0.5 ? [0.62, 0.6, 0.55] : [0.6, 0.38, 0.04]), z = top + 1.9
    pen.box(c, s - 0.9, s + 0.9, y, y + 1.3, -3.4, -1.9, ROUND | F.Top); pen.box(c, s - 0.2, s + 0.2, y + 1.3, z, -2.9, -2.4, ROUND)
    pen.box(c, s - 0.16, s + 0.16, z, z + 0.4, -4.4, 1.2, F.All); pen.box(dim(c, 0.6), s - 0.5, s + 0.5, z - 0.35, z + 0.4, -4.9, -4.1, F.All); pen.box(c, s - 1.3, s + 1.3, z - 0.1, z, 0.95, 1.15, F.All)
    if (rnd() < 0.5) { const w = y - 2.5 - rnd() * Math.min(22, H * 0.3); for (const m of [-1.2, 1.2]) pen.pipe(FAN, [s + m, z, 1.05], [s + m, w + 1, 1.05], 0.012, 3); pen.box(c, s - 1.4, s + 1.4, w, w + 1, 0.65, 1.25, F.All) }
  }
  /* glass that runs on above the roof */
  if (modern && p.windowId !== 'loft-steel' && p.rand(804) < 0.5 && H > 24) {
    const u = 1.6 + p.rand(805) * 2.2, g = glass([0.09, 0.125, 0.14])
    for (const s of r.sides) {
      if (s.l < 0.8) continue
      pen.frame(s.x, s.z, s.sx, s.sz); pen.box(g, 0, s.l, top + 0.12, top + u, -0.02, 0, F.Front | F.Back); pen.box(sheet, 0, s.l, top + u, top + u + 0.1, -0.08, 0.05, F.Front | F.Back | F.Top | F.Bottom)
      for (let i = 0, n = Math.max(1, Math.round(s.l / 2.6)); i <= n; i++) pen.lath(sheet, (i / n) * s.l, top, top + u, 0.012, 0.045)
    }
  }
  return true
}

/** Posts of iron left standing for a storey that may come one day, or the frame of a sign seen from far off. */
export function roofFrames(t: Site) {
  const { p, r, pen, st } = t, { code, hood } = p, f = r.front, y = r.eaves
  if (!f || r.slopes || r.shape !== 'flat' || p.area < 50 || p.min > 0.5) return
  if (['jp', 'cn', 'us', 'br', 'in', 'th', 'tr'].includes(code) && (hood === 'biz' || hood === 'old') && f.l > 6 && p.height > 9 && p.height < 60 && f.wall!.street < 16 && p.rand(810) < (code === 'jp' ? 0.26 : code === 'cn' ? 0.16 : 0.07)) {
    // Sign on a lattice of steel, lit after dark
    const w = Math.min(f.l - 1, 5 + p.rand(811) * 5), h = Math.min(w * 0.55, 2.4 + p.rand(812) * 2), s0 = (f.l - w) / 2, y0 = y + r.parapet + 0.7, c = metal([0.3, 0.3, 0.3]), k = p.rand(813), hue: RGB = ([[0.55, 0.03, 0.03], [0.02, 0.12, 0.42], [0.72, 0.7, 0.64], [0.02, 0.3, 0.16], [0.7, 0.42, 0.03]] as RGB[])[Math.floor(k * 5)]
    pen.frame(f.x, f.z, f.sx, f.sz)
    pen.box(glass(hue, 2), s0, s0 + w, y0, y0 + h, -0.75, -0.6, F.Front); pen.box(c, s0 - 0.05, s0 + w + 0.05, y0 - 0.06, y0 + h + 0.06, -0.8, -0.72, F.Back | F.Sides | F.Top | F.Bottom)
    const ink = glass(k > 0.4 && k < 0.6 ? [0.4, 0.02, 0.02] : [0.8, 0.78, 0.7], 2), words = ROOF[code] ?? ROOF.us
    letters(t, ink, words[Math.floor(p.rand(816) * words.length)], s0 + w * 0.07, s0 + w * 0.93, y0 + h * 0.2, h * 0.6, -0.59)
    for (let i = 0, m = Math.max(2, Math.round(w / 2.2)); i <= m; i++) { const s = s0 + (i / m) * w; pen.pipe(c, [s, y, -0.85], [s, y0 + h, -0.85], 0.05, 4); pen.pipe(c, [s, y, -2.4], [s, y0 + h * 0.8, -0.85], 0.04, 4) }
    return
  }
  if (['in', 'mx', 'tr', 'gr', 'br', 'ke'].includes(code) && (hood === 'row' || hood === 'old') && p.height < 16 && !t.region.startsWith('gr') && p.rand(814) < (code === 'mx' || code === 'in' ? 0.32 : 0.15)) {
    const top = y + r.parapet, rust = trim([0.11, 0.045, 0.025]), c = st.concrete
    pen.frame(f.x, f.z, f.sx, f.sz)
    for (const s of [0.25, f.l / 2, f.l - 0.25]) { pen.box(c, s - 0.15, s + 0.15, y, top + 0.25, -0.42, -0.12, ROUND | F.Top); for (const [a, b] of [[-0.09, 0], [0.09, 0.01], [-0.08, -0.17], [0.09, -0.16]]) pen.pipe(rust, [s + a, top + 0.2, -0.18 + b], [s + a * 1.6, top + 0.85 + p.rand(815) * 0.4, -0.18 + b * 1.5], 0.011, 3) }
  }
}

/** What only one region puts on its roofs. */
export function regional(t: Site) {
  const { p, r, pen, region, wall } = t, f = r.front, y = r.eaves, k = p.rand(820)
  if (p.min > 0.5 || p.area < 40) return
  if (region === 'in-raj' && f && r.shape === 'flat' && r.parapet > 0.2 && (p.hood === 'old' || p.hood === 'villa')) {
    const top = y + r.parapet, pale: Paint = { ...wall, c: wall.c.map((v) => Math.min(0.85, v * 1.15)) as RGB }
    pen.frame(f.x, f.z, f.sx, f.sz)
    // Pointed merlons along the parapet, a kiosk with a dome on the corner
    for (let i = 0, n = Math.min(40, Math.round(f.l / 0.5)); i < n; i++) { const s = ((i + 0.5) / n) * f.l; pen.prism(pale, [s - 0.17, top + 0.04, s + 0.17, top + 0.04, s + 0.17, top + 0.26, s, top + 0.46, s - 0.17, top + 0.26], -0.13, 0, { back: true, convex: true }) }
    if (k < 0.55 && f.l > 4) for (const s of k < 0.25 && f.l > 8 ? [1.1, f.l - 1.1] : [k < 0.4 ? 1.1 : f.l - 1.1]) {
      const R = 0.85, o = -1, z = top + 0.02
      if (!inPoly(p.rings, pen.X(s, o - R), pen.Z(s, o - R))) continue
      pen.box(pale, s - R - 0.1, s + R + 0.1, y, z, o - R - 0.1, o + R + 0.1, ROUND | F.Top)
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pen.box(pale, s + a * R - 0.08, s + a * R + 0.08, z, z + 1.7, o + b * R - 0.08, o + b * R + 0.08, ROUND)
      pen.box(pale, s - R - 0.36, s + R + 0.36, z + 1.7, z + 1.78, o - R - 0.36, o + R + 0.36, F.All)
      pen.lathe(pale, pen.X(s, o), pen.Z(s, o), z + 1.78, [R * 1.02, 0, R * 1.05, 0.18, R * 1.0, 0.45, R * 0.72, 0.8, R * 0.3, 1.02, 0.09, 1.1, 0.12, 1.25, 0.03, 1.4, 0, 1.7], 10)
    }
  } else if (region === 'ae-ol' && r.shape === 'flat' && f && k < 0.5) {
    // Wind tower: catches the breeze on all four sides and leads it down
    const s = f.l * (k < 0.25 ? 0.25 : 0.75), W = 1.3, o = -2.1, h = 4.6 + k * 3, pole = trim([0.13, 0.08, 0.045])
    pen.frame(f.x, f.z, f.sx, f.sz)
    if (!inPoly(p.rings, pen.X(s - W, o - W), pen.Z(s - W, o - W)) || !inPoly(p.rings, pen.X(s + W, o - W), pen.Z(s + W, o - W))) return
    pen.within(pen.X(s, o), pen.Z(s, o), f.sx, f.sz, () => {
      pen.box(wall, -W, W, y, y + h * 0.42, -W, W, ROUND); pen.box(wall, -W - 0.08, W + 0.08, y + h - 0.35, y + h, -W - 0.08, W + 0.08, F.All)
      for (const [a, b, c, d] of [[0, W, 1, 0], [W, 0, 0, -1], [0, -W, -1, 0], [-W, 0, 0, 1]]) pen.within(pen.X(a, b), pen.Z(a, b), pen.sx * c + pen.nx * d, pen.sz * c + pen.nz * d, () => {
        pen.box(dim(wall, 0.25), -W + 0.1, W - 0.1, y + h * 0.42, y + h - 0.35, -0.3, -0.3, F.Front)
        for (const m of [-W, -W * 0.36, W * 0.26, W - 0.16]) pen.box(wall, m, m + 0.16, y + h * 0.42, y + h - 0.35, -0.3, 0, F.Front | F.Sides)
        for (const z of [0.5, 0.86]) for (const m of [-W * 0.7, 0, W * 0.7]) pen.box(pole, m - 0.03, m + 0.03, y + h * z, y + h * z + 0.06, 0, 0.32, F.Shown)
      })
    })
  } else if (region === 'it-ve' && r.slopes && f && k < 0.3 && p.hood === 'old') altana(t, r.slopes)
  else if (region === 'us-sw' && r.shape === 'flat' && t.made !== 'brick') {
    // Beam ends and gutter spouts through the adobe
    const wood = trim([0.16, 0.09, 0.05])
    for (const g of t.fronts) {
      if (g.bent || g.grade === 0) continue
      on(t, g)
      const z = r.eaves - 0.12, n = Math.min(30, Math.floor(g.q.l / 0.85))
      if (g.high > z - 0.12) continue
      for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n) * g.q.l; pen.pipe(wood, [s, z, 0], [s, z - 0.01, 0.42], 0.075, 6); pen.prism(dim(wood, 1.5), hexagon(s, z - 0.01, 0.075), 0.42, 0.42, { rim: null, convex: true }) }
    }
  }
}
const hexagon = (s: number, y: number, R: number) => { const o: number[] = []; for (let i = 0; i < 6; i++) o.push(s + Math.cos(i * 1.0472) * R, y + Math.sin(i * 1.0472) * R); return o }

/** Wooden terrace on brick posts over a Venetian roof. */
function altana(t: Site, s: Slopes) {
  const { p, r, pen } = t, f = r.front!, T = s.rise[s.rise.length - 2], wood = trim([0.25, 0.17, 0.1]), w = Math.min(3.4, f.l * 0.5), d0 = 0.7, d1 = Math.min(3.2, T * 0.95), y = r.eaves + s.lift + riseAt(s.rise, d1) + 0.35
  if (d1 < 1.8 || w < 2) return
  pen.frame(f.x, f.z, f.sx, f.sz)
  const a = (f.l - w) / 2, b = a + w
  pen.box(wood, a, b, y - 0.12, y, -d1, -d0, F.All)
  for (const q of [a + 0.12, b - 0.12]) for (const d of [d0 + 0.15, d1 - 0.15]) { const z = r.eaves + s.lift + riseAt(s.rise, d) - 0.05; pen.box(t.wall, q - 0.13, q + 0.13, z, y - 0.12, -d - 0.13, -d + 0.13, ROUND); pen.box(wood, q - 0.05, q + 0.05, y, y + 1.05, -d - 0.05, -d + 0.05, ROUND) }
  const run = (l: number) => { for (const h of [0.5, 1]) pen.box(wood, 0, l, y + h, y + h + 0.07, -0.03, 0.03, F.All); for (let i = 0, n = Math.round(l / 0.28); i <= n; i++) pen.lath(wood, (i / n) * l, y, y + 1, 0, 0.018, true) }
  pen.within(pen.X(a, -d0), pen.Z(a, -d0), f.sx, f.sz, () => run(w)); pen.within(pen.X(a, -d1), pen.Z(a, -d1), f.sx, f.sz, () => run(w))
  for (const q of [a, b]) pen.within(pen.X(q, -d1), pen.Z(q, -d1), pen.nx, pen.nz, () => run(d1 - d0))
  // Poles for an awning
  if (p.rand(821) < 0.6) for (const q of [a + 0.12, b - 0.12]) pen.pipe(wood, [q, y + 1, -d1 + 0.15], [q, y + 2.3, -d1 + 0.15], 0.035, 4)
}

/** The ridge, where it is more than a row of tiles: stacked courses with ogre tiles, upturned beaks, crossed boards. */
export function ridgeEnds(t: Site) {
  const { p, r, pen, region } = t, s = r.slopes, { code } = p
  if (!s || r.shape === 'mansard' || r.shape === 'barrel' || r.shape === 'shed' || p.area < 40 || !r.front) return
  const kind = (code === 'jp' && /kawara/.test(roofName(t))) ? 'jp' : code === 'cn' && (p.hood === 'old' || p.hood === 'row' || r.shape === 'pagoda') ? 'cn' : code === 'th' && (region === 'th-cm' || t.made === 'boards') ? 'th' : region === 'nl-za' ? 'nl' : ''
  if (!kind) return
  let top = 0
  const high: [number, number][] = []
  for (const f of s.faces) for (let i = 0; i < f.pts.length; i += 3) { if (f.pts[i + 2] > top + 0.05) { top = f.pts[i + 2]; high.length = 0 } if (f.pts[i + 2] > top - 0.05) high.push([f.pts[i], f.pts[i + 1]]) }
  if (!high.length) return
  const a = high[0], b = high.reduce((m, q) => (Math.hypot(q[0] - a[0], q[1] - a[1]) > Math.hypot(m[0] - a[0], m[1] - a[1]) ? q : m), a), l = Math.hypot(b[0] - a[0], b[1] - a[1]), y = r.eaves + s.lift + riseAt(s.rise, top)
  if (l < 0.8) return
  const tile = dim(trim(p.roof.color), 0.75), pitch = (riseAt(s.rise, top) - riseAt(s.rise, Math.max(0, top - 1))) / Math.min(1, top || 1)
  pen.within(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, () => {
    if (kind === 'jp') {
      pen.box(tile, 0, l, y - 0.08, y + 0.24, -0.12, 0.12, ROUND); pen.box(dim(tile, 1.2), -0.04, l + 0.04, y + 0.24, y + 0.33, -0.15, 0.15, F.All)
      for (const [e, w] of [[0, -1], [l, 1]]) pen.side(e + w * 0.02, 0, w > 0, () => pen.prism(tile, [-0.24, y - 0.22, 0.24, y - 0.22, 0.2, y + 0.2, 0.09, y + 0.44, -0.09, y + 0.44, -0.2, y + 0.2], -0.1, 0.04, { back: true, convex: true }))
    } else if (kind === 'cn') {
      // The ends sweep up into beaks
      const h = 0.3, q = Math.min(0.9, l * 0.25), up = region === 'cn-gd' ? 0.42 : 0.3, line = [-0.12, y - 0.05, l + 0.12, y - 0.05, l + 0.3, y + h + up, l + 0.1, y + h + up * 0.55, l - q * 0.45, y + h + up * 0.14, l - q, y + h, q, y + h, q * 0.45, y + h + up * 0.14, -0.1, y + h + up * 0.55, -0.3, y + h + up]
      pen.prism(tile, line, -0.09, 0.09, { back: true })
      pen.box(dim(tile, 1.5), 0.1, l - 0.1, y + 0.08, y + 0.12, -0.1, 0.1, F.Front | F.Back)
    } else {
      const wood = kind === 'nl' ? trim([0.7, 0.69, 0.64]) : trim([0.12, 0.065, 0.035])
      for (const [e, w] of kind === 'nl' ? [[0, -1], [l, 1]] : [[0, -1], [l, 1]]) pen.side(e + w * (s.verge + 0.03), 0, w > 0, () => {
        if (kind === 'nl') pen.prism(wood, [-0.05, y - 0.55, 0, y - 0.7, 0.05, y - 0.55, 0.05, y + 0.45, 0.09, y + 0.55, 0, y + 0.8, -0.09, y + 0.55, -0.05, y + 0.45], -0.06, 0.05, { back: true })
        else for (const m of [1, -1]) { const u = 0.95, v = u * Math.max(0.6, pitch), g = [m * -0.09, y - 0.12, m * 0.09, y - 0.12, m * (u + 0.03), y + v * 0.86, m * (u + 0.16), y + v * 1.12, m * (u - 0.08), y + v]; pen.prism(wood, m > 0 ? g : [g[8], g[9], g[6], g[7], g[4], g[5], g[2], g[3], g[0], g[1]], m > 0 ? 0 : -0.05, m > 0 ? 0.05 : 0, { back: true }) }
      })
    }
  })
}
const roofName = (t: Site) => t.p.look.roofs.find(([w]) => t.p.surface(w.surface) === t.p.roof.surface)?.[0].surface ?? ''

/** A stepped or rounded wall that rises over the roof on both sides of a house and keeps fire from jumping over: Jiangnan and Canton. */
export function fireWall(t: Pick<Site, 'pen' | 'wall' | 'p'>, l: number, E: number, line: number[], round: boolean) {
  const { pen, wall, p } = t, tile = dim(trim(p.roof.color), 0.7), T = 0.32
  let peak = 0
  for (let i = 1; i < line.length; i += 2) peak = Math.max(peak, line[i])
  const rim: number[] = []
  if (round) {
    // Like the handles of a wok
    const c = l / 2, w = Math.min(c * 0.72, 3.2), y0 = E + (peak - E) * 0.42
    rim.push(l + 0.05, E, l + 0.05, E + 0.35, c + w, y0)
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; rim.push(c + Math.cos(a) * w, y0 + 0.15 + Math.sin(a) ** 0.8 * (peak + 0.65 - y0)) }
    rim.push(c - w, y0, -0.05, E + 0.35, -0.05, E)
  } else {
    const n = l > 9 ? 3 : 2
    for (let i = 0; i < n; i++) { const s = l + 0.05 - (i / (n - 0.38)) * (l / 2), e = l + 0.05 - ((i + 1) / (n - 0.38)) * (l / 2), y = heightAt(line, Math.max(l / 2, e)) + (i === n - 1 ? 0.6 : 0.45); rim.push(s, i ? rim[rim.length - 1] : E, s, y) }
    const h = rim.length; for (let i = h - 2; i >= 0; i -= 2) rim.push(l - rim[i], rim[i + 1])
  }
  pen.prism(wall, [0, E, l, E, ...rim.slice(2, -2)], -T, 0, { back: true, rim: null }); pen.ribbon(wall, rim, -T, 0)
  // Every level has its own ridge of dark tiles, ends turned up
  if (round) { const cap = rim.slice(4, -4); pen.capping(tile, cap, 0.12, -T - 0.1, 0.1, -T, 0) }
  else for (let i = 2; i + 3 < rim.length; i += 4) {
    const a = rim[i + 2], b = rim[i], y = rim[i + 1]
    if (Math.abs(rim[i + 3] - y) > 0.01 || b - a < 0.15) continue
    pen.prism(tile, [a - 0.16, y, b + 0.16, y, b + 0.3, y + 0.24, b - 0.1, y + 0.13, a + 0.1, y + 0.13, a - 0.3, y + 0.24], -T - 0.12, 0.12, { back: true }); pen.box(dim(tile, 1.4), a, b, y + 0.1, y + 0.22, -T / 2 - 0.06, -T / 2 + 0.06, ROUND | F.Top)
  }
}
const heightAt = (line: number[], s: number) => { for (let i = 0; i + 3 < line.length; i += 2) if (s <= line[i] + 1e-6 && s >= line[i + 2] - 1e-6) return line[i + 1] + ((line[i] - s) / Math.max(1e-6, line[i] - line[i + 2])) * (line[i + 3] - line[i + 1]); return line[line.length - 1] }
