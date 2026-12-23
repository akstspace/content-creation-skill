// All geometry is in a square centred on the origin. No mutable state survives a seek.
const { sin, cos, PI, floor, sqrt, exp, hypot } = Math
const tau = 2 * PI
const n = (x) => Math.round(x * 10) / 10
const xy = (x, y) => n(x) + "," + n(y)
function curve(samples, point) {
  let d = ""
  for (let i = 0; i <= samples; i++) d += (i ? "L" : "M") + point(i / samples)
  return d
}
function random(seed) {
  let x = Math.imul(seed, 0x9e3779b1) | 0
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return x / 4294967296
  }
}
const polar = (r, t) => xy(r * cos(t), r * sin(t))

// Each plate returns paths, so the same geometry can drive a screen or a pen.
// Pen-compatible paths fit inside a 1000-unit square without clipping or masks.
export const plates = {
  iris({ line, count, phase: a, bias: b, palette: p, seed }) {
    const lobes = 3 + (seed % 5)
    for (let i = 0; i < count; i++) {
      const t = (tau * i) / count
      const r = 345 + 58 * sin(lobes * t + a + b)
      const j = t + 1.43 + 0.33 * cos(2 * t - a)
      const u = t + 0.32 * sin(a + t * 3)
      line(
        "M" +
          polar(88 + 26 * cos(lobes * t - a), u) +
          "C" +
          polar(214, t - 0.55) +
          " " +
          polar(496, t + 0.33 + 0.22 * sin(a + b)) +
          " " +
          polar(r, j) +
          "Q" +
          polar(383, t + 0.99) +
          " " +
          polar(195, t + 1.65),
        p[floor((i * 5) / count)],
        i % 6 === 0 ? 2.8 : 1.35,
        0.94,
      )
    }
  },
  // A stack of cross-sections of a torus knot, with depth from the analytic z coordinate.
  braid({ line, count, phase: a, palette: p, seed, bias: b }) {
    const twists = seed % 2 ? 3 : 5
    const point = (t) => {
      const r = 255 + 96 * cos(twists * t + a)
      const z = 106 * sin(twists * t + a)
      const x = r * cos(2 * t + b),
        y = r * sin(2 * t + b)
      const tilt = 0.65 + 0.27 * cos(a)
      return [x, y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)]
    }
    const rings = []
    for (let i = 0; i < count * 2; i++) {
      const t = (tau * i) / (count * 2),
        [x, y, z] = point(t),
        [x1, y1, z1] = point(t + 0.001)
      const theta = Math.atan2(y1 - y, x1 - x),
        radius = 61 + 13 * cos(7 * t - a)
      const minor = Math.max(1, (radius * Math.abs(z1 - z)) / hypot(x1 - x, y1 - y, z1 - z))
      const dx = radius * sin(theta),
        dy = -radius * cos(theta)
      const arc = "A" + xy(radius, minor) + " " + n((theta * 180) / PI - 90) + " 1 0 "
      rings.push({
        z,
        d: "M" + xy(x + dx, y + dy) + arc + xy(x - dx, y - dy) + arc + xy(x + dx, y + dy) + "Z",
        i,
      })
    }
    for (const { d, i, z } of rings.sort((a, b) => a.z - b.z)) {
      line(d, p[floor((i * 5) / (count * 2))], 1.85, 0.73 + (0.26 * z) / 440)
    }
  },
  // A harmonograph with slowly evolving relative phases.
  chord({ line, count, phase: a, bias: b, seed, palette: p }) {
    const f = [2, 3, 4, 5][seed % 4]
    for (let i = 0; i < count; i++) {
      const k = i / count
      const v = 0.45 * sin(a + b) + k * 1.4
      line(
        curve(168, (u) => {
          const t = u * tau
          return xy(
            (320 + 94 * k) * sin(f * t + v) + 36 * cos(t + a),
            (395 - 94 * k) * sin((f + 1) * t + 0.38 * cos(a) - k * 0.45) + 36 * sin(t + a),
          )
        }),
        p[floor(k * 5)],
        1.35,
        0.82,
      )
    }
  },
  bloom({ line, count, phase: a, bias: b, seed, palette: p }) {
    const petals = 5 + (seed % 6)
    for (let i = 0; i < count; i++) {
      const k = i / count
      const rotation = 0.7 * k + 0.14 * cos(a + 4 * k) + b
      line(
        curve(petals * 26, (u) => {
          const t = tau * u
          const r =
            (0.12 + 0.88 * sqrt(k)) *
            (333 + 85 * sin(t * petals + a) + 26 * cos(t * petals * 2 - a + k * 5))
          return polar(r, t + rotation)
        }) + "Z",
        p[floor(k * 5)],
        i % 10 === 0 ? 3 : 1.45,
        0.93,
      )
    }
  },
  current({ line, count, phase: a, bias: b, palette: p }) {
    for (let j = 0; j < count; j++) {
      const v = j / count
      line(
        curve(144, (u) => {
          const x = (u - 0.5) * 2,
            y = (v - 0.5) * 2
          const envelope = exp(-x * x * 3)
          const wave =
            sin(x * 5 + 3 * y + a + b) * 153 + cos(y * 7 - x * 4 - a) * 84 + sin(9 * x - 5 * y + b) * 45
          return xy(468 * x, 230 * y + wave * envelope * (1 - y * y * 0.8))
        }),
        p[floor(v * 5)],
        j % 9 === 0 ? 3 : 1.65,
        0.96,
      )
    }
  },
  // Integrate a periodic flow from the same set of starting points at every frame.
  drift({ line, count, phase: a, bias: b, rand, palette: p }) {
    const k = rand() * 3 + 3
    for (let i = 0; i < count * 5; i++) {
      let x = rand() * 780 - 390,
        y = rand() * 780 - 390
      const index = Math.min(4, floor(hypot(x, y) / 93))
      let d = "M" + xy(x, y)
      for (let j = 0; j < 40; j++) {
        const angle = sin(x / 140 + a) + cos(y / 140 + b) + 1.4 * sin(((x + y) * k) / 560 - a) + b
        x += 5 * cos(angle)
        y += 5 * sin(angle)
        if (hypot(x, y) > 455) break
        d += "L" + xy(x, y)
      }
      if (d.includes("L")) line(d, p[index], i % 8 === 0 ? 4 : 1.85, 0.87)
    }
  },
  // Fibonacci packing, with each seed treated as a separate pen stroke.
  seedhead({ line, count, phase: a, bias: b, palette: p }) {
    const total = count * 8
    for (let i = 1; i <= total; i++) {
      const k = sqrt(i / total),
        t = i * PI * (3 - sqrt(5)) + b + 0.12 * sin(a - 6 * k)
      const r = k * (391 + 25 * cos(5 * t - a + 4 * k))
      const x = r * cos(t),
        y = r * sin(t)
      const angle = t + 1.2 * sin(k * 5 + a) + b
      const d = 3 + k * 10 + 3 * sin(6 * t - a)
      const dx = d * cos(angle),
        dy = d * sin(angle)
      line(
        "M" +
          xy(x - dx, y - dy) +
          "Q" +
          xy(x - dy, y + dx) +
          " " +
          xy(x + dx, y + dy) +
          "Q" +
          xy(x + dy, y - dx) +
          " " +
          xy(x - dx, y - dy) +
          "Z",
        p[floor(k * 4.99)],
        1.75,
        1,
      )
    }
  },
  weave({ line, count, phase: a, rand, palette: p }) {
    const tiles = 2 * floor(2 + count / 50),
      size = 880 / tiles
    for (let y = 0; y < tiles; y++)
      for (let x = 0; x < tiles; x++) {
        const flip = rand() > 0.5
        const band = floor(rand() * 5)
        for (let i = 0; i < 9; i++) {
          const u = (i + 1) / 10
          const r = size * (u + 0.04 * sin(a) * sin(tau * u))
          const X = -440 + x * size,
            Y = -440 + y * size
          for (const dir of [-1, 1]) {
            const ox = X + (dir < 0 ? size : 0),
              oy = Y + (dir < 0 !== flip ? size : 0)
            line(
              "M" +
                xy(ox + dir * r, oy) +
                "A" +
                xy(r, r) +
                " 0 0 " +
                (flip ? 0 : 1) +
                " " +
                xy(ox, oy + dir * r * (flip ? -1 : 1)),
              p[band],
              i === 4 ? 3.2 : 1.6,
              1,
            )
          }
        }
      }
  },
}
export const letters = ["echo", "split", "cascade"]
export const kinds = [...Object.keys(plates), ...letters]
export function draw(kind, seed, density, phase, palette, pen = false) {
  const rand = random(seed)
  const marks = []
  const line = (d, color, width, opacity) =>
    marks.push(
      '<path d="' +
        d +
        '"' +
        (pen
          ? ""
          : ' stroke="' +
            color +
            '" stroke-width="' +
            width +
            '" opacity="' +
            Math.round(opacity * 100) / 100 +
            '"') +
        "/>",
    )
  plates[kind]({ line, count: density, phase: tau * phase, bias: rand() * tau, seed, rand, palette })
  return marks.join("")
}
