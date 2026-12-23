import { draw, kinds as motifs, letters } from "./art.mjs"
export const kinds = [...motifs, "canvas"]
const own = (o, k) => Object.hasOwn(o, k)
function fields(obj, label, keys) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw Error(label + " must be an object")
  for (const k of Object.keys(obj)) if (!keys.includes(k)) throw Error(label + " has unknown field " + k)
}
function checkText(t, label, max) {
  if (
    typeof t !== "string" ||
    !t.trim() ||
    t !== t.trim() ||
    /[\u0000-\u001f\u007f]/.test(t) ||
    Array.from(t).length > max
  )
    throw Error(label + " requires 1–" + max + " printable characters")
}
function integer(x, label, min, max) {
  if (!Number.isInteger(x) || x < min || x > max)
    throw Error(label + " requires an integer from " + min + " to " + max)
}
function choice(x, label, options) {
  if (!options.includes(x)) throw Error(label + " must be one of " + options.join(", "))
}
export const formats = { wide: [1920, 1080], square: [1440, 1440], portrait: [1080, 1920] }
export const accents = ["lagoon", "pollen", "clay", "violet", "ink"]
// Poses use absolute pixels and scene-local frames. A pose at the exclusive
// end is useful for loops. The incoming clip never advances its neighbour.
const roles = [
  "ground",
  "surface",
  "ink",
  "muted",
  "accent",
  "sea",
  "coral",
  "chartreuse",
  "slate",
  "oatmeal",
  "1",
  "2",
  "3",
  "4",
  "5",
]
function parseLayers(s, label) {
  const layers = own(s, "layers") ? s.layers : []
  if (!Array.isArray(layers) || layers.length > 64 || (!layers.length && s.kind === "canvas"))
    throw Error(label + "needs up to 64 layers and a canvas cannot be empty")
  return layers.map((layer, i) => {
    const key = label + "layer " + (i + 1) + " "
    const extra = {
      text: ["text"],
      disc: [],
      ring: ["stroke"],
      bar: ["height"],
      line: ["points", "stroke"],
    }
    fields(layer, key, [
      "shape",
      "color",
      "poses",
      "until",
      "ease",
      "size",
      ...(own(extra, layer?.shape) && Array.isArray(extra[layer.shape]) ? extra[layer.shape] : []),
    ])
    choice(layer.shape, key + "shape", Object.keys(extra))
    choice(layer.color, key + "color", roles)
    if (layer.shape === "text") checkText(layer.text, key + "text", 80)
    if (layer.shape === "line") {
      if (
        own(layer, "size") ||
        !Array.isArray(layer.points) ||
        layer.points.length < 2 ||
        layer.points.length > 256 ||
        !layer.points.every(
          (p) =>
            Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(x) && Math.abs(x) <= 4096),
        )
      )
        throw Error(key + "supply 2–256 local [x,y] points and omit size")
    } else integer(layer.size, key + "size", 1, 4096)
    if (layer.shape === "bar") integer(layer.height, key + "height", 1, 4096)
    if (layer.shape === "ring" || layer.shape === "line") integer(layer.stroke, key + "stroke", 1, 128)
    const { until = s.frames, ease = "linear", poses } = layer
    choice(ease, key + "ease", ["linear", "smooth", "hold"])
    integer(until, key + "until", 1, s.frames)
    if (!Array.isArray(poses) || !poses.length || poses.length > 256)
      throw Error(key + "provide 1–256 poses")
    const keys = poses.map((values, i) => {
      if (
        !Array.isArray(values) ||
        values.length < 3 ||
        values.length > 6 ||
        !values.every(Number.isFinite)
      )
        throw Error(key + "expected [frame,x,y,scale?,angle?,opacity?]")
      const [frame, x, y, scale = 1, angle = 0, opacity = 1] = values
      integer(frame, key + "frame", i ? poses[i - 1][0] + 1 : 0, i ? until : until - 1)
      if (
        Math.abs(x) > 8192 ||
        Math.abs(y) > 8192 ||
        Math.abs(angle) > 36000 ||
        scale < 0 ||
        scale > 20 ||
        opacity < 0 ||
        opacity > 1
      )
        throw Error(key + "pose values outside supported range")
      return [frame, x, y, scale, angle, opacity]
    })
    return { ...layer, until, ease, keys }
  })
}
function layerArt(s, f, c, p, reduced) {
  return s.layers
    .map((l) => {
      const t = reduced ? Math.floor(s.frames / 2) : f
      if (t < l.keys[0][0] || t >= l.until) return ""
      const i = l.keys.findLastIndex((k) => k[0] <= t),
        a = l.keys[i],
        b = l.keys[i + 1]
      let u = b ? (t - a[0]) / (b[0] - a[0]) : 0
      if (l.ease === "smooth") u = u * u * (3 - 2 * u)
      if (l.ease === "hold") u = 0
      const [, x, y, k, r, o] = a.map((v, i) => fix(b ? v + u * (b[i] - v) : v))
      const color = c[l.color] ?? p[Number(l.color) - 1]
      const half = l.size / 2
      let mark
      switch (l.shape) {
        case "text":
          mark = tag(0, 0, l.size, l.text, color, mid + ' font-weight="650" letter-spacing="-.035em"')
          break
        case "bar":
          mark =
            '<rect x="' +
            -half +
            '" y="' +
            -l.height / 2 +
            '" width="' +
            l.size +
            '" height="' +
            l.height +
            '" fill="' +
            color +
            '"/>'
          break
        case "disc":
          mark = '<circle r="' + half + '" fill="' + color + '"/>'
          break
        case "ring":
          mark =
            '<circle r="' + half + '" stroke="' + color + '" stroke-width="' + l.stroke + '" fill="none"/>'
          break
        case "line":
          mark =
            '<polyline points="' +
            l.points.map((v) => v.join(",")).join(" ") +
            '" stroke="' +
            color +
            '" stroke-width="' +
            l.stroke +
            '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
          break
      }
      return (
        '<g transform="translate(' +
        x +
        " " +
        y +
        ") rotate(" +
        r +
        ") scale(" +
        k +
        ')" opacity="' +
        o +
        '">' +
        mark +
        "</g>"
      )
    })
    .join("")
}

export function timeline(doc) {
  fields(doc, "project", ["title", "seed", "format", "fps", "score", "scenes"])
  const { title, seed, format, fps, score, scenes } = doc
  checkText(title, "title", 48)
  integer(seed, "seed", 0, 999999)
  choice(format, "format", Object.keys(formats))
  choice(fps, "fps", [24, 25, 30, 60])
  choice(score, "score", ["bells", "silent"])
  if (!Array.isArray(scenes) || !scenes.length || scenes.length > 48) throw Error("Provide 1–48 scenes")
  let end = 0
  const shots = scenes.map((s, i) => {
    const label = "scene " + (i + 1) + " "
    fields(s, label, [
      "id",
      "name",
      "kind",
      "frames",
      "seed",
      "density",
      "theme",
      "palette",
      "layout",
      "caption",
      "transition",
      "turns",
      "layers",
    ])
    checkText(s.id, label + "id", 36)
    if (!/^[a-z][a-z0-9-]*$/.test(s.id) || scenes.slice(0, i).some((o) => o.id === s.id))
      throw Error(label + "needs a unique lowercase id starting with a letter")
    checkText(s.name, label + "name", 32)
    choice(s.kind, label + "kind", kinds)
    integer(s.frames, label + "frames", fps, 60 * fps)
    choice(s.theme, label + "theme", ["light", "dark"])
    choice(s.palette, label + "palette", accents)
    const type = letters.includes(s.kind) || s.kind === "canvas"
    const layout = own(s, "layout") ? s.layout : "full"
    choice(layout, label + "layout", type ? ["full"] : ["full", "plate"])
    if (type && own(s, "density")) throw Error(label + "type has no density")
    if (letters.includes(s.kind) && Array.from(s.name).length > 12)
      throw Error(label + "keep kinetic text to 12 characters")
    if (layout === "plate" && s.name.length > 18) throw Error(label + "keep plate names to 18 characters")
    if (own(s, "caption")) {
      checkText(s.caption, label + "caption", format === "portrait" ? 38 : 62)
      if (s.caption.split(/\s+/).length > Math.ceil((s.frames / fps) * 3))
        throw Error(label + "give the caption more reading time")
    }
    const shot = { seed, density: 100, turns: 1, transition: "cut", layout, ...s }
    integer(shot.density, label + "density", 32, 160)
    integer(shot.turns, label + "turns", 1, 4)
    if (shot.turns * fps > s.frames) throw Error(label + "allow one second per turn")
    integer(shot.seed, label + "seed", 0, 999999)
    choice(shot.transition, label + "transition", ["cut", "iris", "wipe", "dissolve"])
    if (!i && shot.transition !== "cut") throw Error("The first scene opens on a cut")
    const start = end
    end += s.frames
    return { ...shot, layers: parseLayers(s, label), start, end, index: i }
  })
  if (end > fps * 300) throw Error("Keep one composition within five minutes")
  const [width, height] = formats[format]
  return { title, seed, format, fps, score, shots, total: end, width, height }
}
export function position(t, f) {
  integer(f, "frame", 0, t.total - 1)
  return t.shots.find((s) => s.end > f)
}
const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
const tag = (x, y, size, text, fill, attrs = "") =>
  '<text x="' +
  fix(x) +
  '" y="' +
  fix(y) +
  '" font-size="' +
  fix(size) +
  '" fill="' +
  fill +
  '" ' +
  attrs +
  ">" +
  escape(text) +
  "</text>"
const fix = (v) => Math.round(v * 1000) / 1000
const mid = 'text-anchor="middle"'
function palette(s, theme) {
  const c = theme[s.theme]
  const dark = s.theme === "dark"
  const ink = c.ink
  const schemes = {
    lagoon: [ink, c.accent, dark ? c.sea : c["cat-1"], dark ? c["cat-4"] : c["cat-8"], ink],
    clay: [ink, dark ? c.coral : c.danger, c["cat-7"], dark ? c.chartreuse : c["cat-5"], ink],
    violet: [c["cat-4"], ink, c["cat-2"], dark ? c.coral : c["cat-7"], ink],
    pollen: [ink, dark ? c.chartreuse : c["cat-3"], dark ? c.coral : c["cat-5"], c["cat-7"], ink],
    ink: Array(5).fill(ink),
  }
  return schemes[s.palette]
}
function typeArt(s, phase, w, h, c, p) {
  const text = s.name,
    length = Array.from(text).length,
    angle = phase * Math.PI * 2
  const size = Math.min(h * 0.32, (w * 0.8) / (length * 0.68))
  const x = w / 2,
    y = h / 2 + 0.32 * size
  const attrs =
    mid +
    ' font-weight="800" letter-spacing="-0.045em" textLength="' +
    fix(size * length * 0.66) +
    '" lengthAdjust="spacingAndGlyphs"'
  let marks = ""
  if (s.kind === "cascade") {
    const advance = size * 0.82,
      left = (w - (length - 1) * advance) / 2
    const fs = Math.min((w * 0.82) / (length * 0.82), size)
    Array.from(text).forEach((char, i) => {
      const wave = Math.sin(angle - i * 0.65)
      marks += tag(
        left + i * advance,
        h / 2 + fs * 0.32 + wave * h * 0.16,
        fs,
        char,
        p[i % 5],
        mid + ' font-weight="800"',
      )
    })
  } else if (s.kind === "echo") {
    for (let i = 10; i > 0; i--) {
      const k = i / 10
      marks += tag(
        x + w * 0.07 * k * Math.sin(angle),
        y + h * 0.22 * k * Math.cos(angle),
        size,
        text,
        c.ground,
        attrs + ' stroke="' + p[i % 5] + '" stroke-width="2"',
      )
    }
    marks += tag(x, y, size, text, c.ink, attrs)
  } else {
    for (let i = 0; i < 9; i++) {
      const row = (i - 4) * h * 0.09
      const dx = Math.sin(angle + i * 0.7) * w * 0.064
      marks += tag(
        x + dx,
        h / 2 + h * 0.028 + row,
        Math.min(h * 0.104, size),
        text,
        i === 4 ? c.ink : "none",
        attrs + ' stroke="' + p[i % 5] + '" stroke-width="2"',
      )
    }
  }
  return marks
}
function shotArt(t, s, frame, theme, reduced, withCaption) {
  const { width: w, height: h } = t
  const c = theme[s.theme],
    p = palette(s, theme)
  const phase = reduced ? 0 : (((frame - s.start) * s.turns) % s.frames) / s.frames
  const portrait = w < h,
    wide = w > h,
    plate = s.layout === "plate"
  const hasCaption = withCaption && s.caption
  const room = hasCaption ? h * 0.85 : h
  let body = '<rect width="100%" height="100%" fill="' + c.ground + '"/>'
  if (letters.includes(s.kind)) body += typeArt(s, phase, w, room, c, p)
  else if (s.kind !== "canvas") {
    const size = plate
      ? Math.min(w * (wide ? 0.58 : 0.86), room * (wide ? 0.97 : 0.69))
      : Math.min(w, room) * 1.018
    const x = plate && wide ? w * 0.675 : w * 0.5,
      y = plate && !wide ? room * 0.61 : room * 0.5
    body +=
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(' +
      x +
      " " +
      y +
      ") scale(" +
      fix(size / 1000) +
      ')">' +
      draw(s.kind, s.seed, s.density, phase, p) +
      "</g>"
    if (plate) {
      const left = w * 0.072,
        top = wide ? h * 0.4 : room * 0.115
      const measure = wide ? w * 0.3 : w * 0.84
      const font = Math.min(wide ? 142 : 112, measure / (s.name.length * 0.55))
      const index = String(s.index + 1).padStart(2, "0")
      body += tag(
        left,
        top,
        wide ? 30 : 29,
        "STUDY  " + index,
        c.muted,
        'font-weight="650" letter-spacing="5"',
      )
      body += tag(
        left - 5,
        top + font * 1.16,
        font,
        s.name,
        c.ink,
        'letter-spacing="-.065em" font-weight="750" textLength="' +
          fix(font * 0.53 * s.name.length) +
          '" lengthAdjust="spacingAndGlyphs"',
      )
      const ly = top + font * 1.16 + (wide ? 68 : 46)
      for (let i = 0; i < 37; i++) {
        const x0 = left + i * (wide ? 10 : 8),
          v = 6 + 18 * (1 + Math.sin(i * 0.28 + phase * Math.PI * 2)) * 0.5
        body +=
          '<path d="M' +
          x0 +
          "," +
          fix(ly - v) +
          "v" +
          fix(2 * v) +
          '" stroke="' +
          p[Math.floor(i / 8)] +
          '" stroke-width="3"/>'
      }
    }
  }
  return body + layerArt(s, frame - s.start, c, p, reduced)
}
export function frameSVG(t, f, theme, { reduced = false, font = "", prefix = "sf" } = {}) {
  const s = position(t, f),
    w = t.width,
    h = t.height,
    c = theme[s.theme]
  const elapsed = (f - s.start) / t.fps
  const q = Math.min(1, elapsed / theme.travel)
  const ramp = q * (theme.spring.length - 1),
    i = Math.floor(ramp)
  const ease = theme.spring[i] + (ramp - i) * ((theme.spring[i + 1] ?? 1) - theme.spring[i])
  const hasCaption = !!s.caption
  let image = shotArt(t, s, f, theme, reduced, true)
  if (!reduced && s.transition !== "cut" && q < 1 && ease < 1) {
    const prev = t.shots[s.index - 1]
    const back = shotArt(t, prev, prev.end - 1, theme, false, true)
    const clip =
      s.transition === "iris"
        ? '<circle cx="' + w / 2 + '" cy="' + h / 2 + '" r="' + fix((Math.hypot(w, h) / 2) * ease) + '"/>'
        : '<rect width="' + fix(w * ease) + '" height="' + h + '"/>'
    image =
      back +
      (s.transition === "dissolve"
        ? '<g opacity="' + fix(ease) + '">'
        : '<defs><clipPath id="' +
          prefix +
          '">' +
          clip +
          '</clipPath></defs><g clip-path="url(#' +
          prefix +
          ')">') +
      image +
      "</g>"
  }
  if (hasCaption) {
    const fs = Math.min(w < h ? 54 : 55, (w * 0.83) / (s.caption.length * 0.49))
    image +=
      '<rect y="' + h * 0.85 + '" width="' + w + '" height="' + h * 0.15 + '" fill="' + c.ground + '"/>'
    image += tag(
      w / 2,
      h * 0.914 + fs * 0.24,
      fs,
      s.caption,
      c.ink,
      mid +
        ' font-weight="550" textLength="' +
        fix(fs * s.caption.length * 0.485) +
        '" lengthAdjust="spacingAndGlyphs"',
    )
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
    w +
    " " +
    h +
    '" width="' +
    w +
    '" height="' +
    h +
    '" font-family="Albert Sans,sans-serif" role="img" aria-label="Study ' +
    (s.index + 1) +
    '"><title>' +
    escape(s.name) +
    "</title>" +
    (font ? "<style>" + escape(font) + "</style>" : "") +
    image +
    "</svg>"
  )
}
export function penSVG(t, f) {
  const s = position(t, f)
  if (letters.includes(s.kind) || s.kind === "canvas") throw Error("Select a line-art scene for pen export")
  const paths = draw(s.kind, s.seed, s.density, (((f - s.start) * s.turns) % s.frames) / s.frames, [], true)
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297"><title>' +
    escape(s.name) +
    '</title><g fill="none" stroke="black" stroke-width="1.667" stroke-linecap="round" transform="translate(105 148.5) scale(.18)">' +
    paths +
    "</g></svg>"
  )
}
export function subtitles(t) {
  const stamp = (f) =>
    new Date(Math.round((f * 1000) / t.fps)).toISOString().slice(11, 23).replace(".", ",")
  return t.shots
    .filter((s) => s.caption)
    .map((s, i) => i + 1 + "\n" + stamp(s.start) + " --> " + stamp(s.end) + "\n" + s.caption + "\n")
    .join("\n")
}
