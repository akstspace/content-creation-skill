import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  copyFileSync,
  rmSync,
  mkdtempSync,
  constants,
} from "node:fs"
import { gunzipSync } from "node:zlib"
import { dirname, join, extname, resolve } from "node:path"
import { tmpdir } from "node:os"
import { parseArgs } from "node:util"
import { createRequire } from "node:module"
import { once } from "node:events"
import { spawn } from "node:child_process"
import { timeline, frameSVG, position, penSVG, subtitles, kinds } from "./composition.mjs"
import { wave } from "./score.mjs"

const asset = (name) =>
  gunzipSync(readFileSync(new URL("../assets/" + name + ".gz", import.meta.url))).toString()
const json = (o) => JSON.stringify(o).replaceAll("<", "\\u003c")
const req = createRequire(resolve("package.json"))
function dep(name) {
  try {
    return req(name)
  } catch {
    throw Error("Install " + name + " in the working directory for this export")
  }
}
function reserve(file) {
  if (existsSync(file)) throw Error("Choose a new path. Already exists: " + file)
  mkdirSync(dirname(file), { recursive: true })
}
function save(path, data) {
  reserve(path)
  writeFileSync(path, data, { flag: "wx" })
}
function hyperframes(out, doc, t, theme, font, reduced) {
  reserve(out)
  const duration = t.total / t.fps
  const audio = t.score === "bells"
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sift Frames</title>
<style>${font}body{margin:0}svg{display:block}</style></head><body>
<div id="root" data-no-timeline data-composition-id="main" data-start="0" data-duration="${duration}" data-width="${t.width}" data-height="${t.height}">
<div class="clip" id="print" data-start="0" data-duration="${duration}" data-track-index="0" data-track-kind="graphics"></div>
${audio ? '<audio id="score" class="clip" data-start="0" data-duration="' + duration + '" data-track-index="1" src="score.wav"></audio>' : ""}
</div>
<script src="sift.js"></script>
<script>
const project = ${json(doc)};
const sheet = SiftFrame.timeline(project);
const theme = ${json(theme)};
function paint(time) {
 const frame = Math.min(sheet.total-1, Math.max(0, Math.floor(time*sheet.fps+1e-6)));
 document.getElementById("print").innerHTML = SiftFrame.frameSVG(sheet,frame,theme,{reduced:${reduced}});
}
window.addEventListener('hf-seek',e=>paint(e.detail.time));
paint(0);
</script></body></html>`
  mkdirSync(out)
  save(join(out, "sift.js"), asset("core.js"))
  if (audio) save(join(out, "score.wav"), wave(t))
  save(join(out, "index.html"), html)
}
async function raster(t, svg, output, at, sheet, draft) {
  const movie = extname(output) === ".mp4",
    srt = movie && subtitles(t),
    side = output.slice(0, -4) + ".srt"
  reserve(output)
  if (srt) reserve(side)
  const binary = movie && (process.env.SIFT_FFMPEG || dep("@ffmpeg-installer/ffmpeg").path)
  const browser = await dep("playwright").chromium.launch()
  const dir = mkdtempSync(join(tmpdir(), "sift-frames-"))
  let encoder
  try {
    const page = await browser.newPage({ offline: true })
    const divisor = sheet ? 3 : draft ? 2 : 1
    await page.evaluate(
      ({ width, height, cols, rows }) => {
        const canvas = document.createElement("canvas")
        canvas.width = width * cols
        canvas.height = height * rows
        const ctx = canvas.getContext("2d", { alpha: false })
        window.raster = async (svg, index, mode) => {
          const img = new Image()
          const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))
          try {
            img.src = url
            await img.decode()
            ctx.drawImage(img, (index % cols) * width, Math.floor(index / cols) * height, width, height)
            if (mode) return canvas.toDataURL("image/" + mode, 0.98).split(",")[1]
          } finally {
            URL.revokeObjectURL(url)
          }
        }
      },
      {
        width: t.width / divisor,
        height: t.height / divisor,
        cols: sheet ? 3 : 1,
        rows: sheet ? t.shots.length : 1,
      },
    )
    const read = async (f, index, mode) =>
      page.evaluate(([v, i, m]) => window.raster(v, i, m), [svg(f), index, mode])
    if (!movie) {
      const frames = sheet
        ? t.shots.flatMap((s) => [s.start, s.start + Math.floor(s.frames / 2), s.end - 1])
        : [at]
      let data
      for (const [i, f] of frames.entries()) data = await read(f, i, i === frames.length - 1 ? "png" : "")
      return save(output, Buffer.from(data, "base64"))
    }
    const sound = t.score === "bells"
    if (sound) save(join(dir, "score.wav"), wave(t))
    const temp = join(dir, "movie.mp4")
    encoder = spawn(
      binary,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        String(t.fps),
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        ...(sound ? ["-i", join(dir, "score.wav"), "-c:a", "aac", "-b:a", "128k"] : ["-an"]),
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "18",
        "-threads",
        "3",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        temp,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    )
    let failure
    const done = new Promise((res) => {
      encoder.on("error", (e) => {
        failure = e
        res(-1)
      })
      encoder.stdin.on("error", (e) => {
        failure = e
      })
      encoder.on("close", res)
    })
    for (let f = 0; f < t.total; f++) {
      if (f % t.fps === 0) console.error("Rendering frame " + f + " of " + t.total)
      const bytes = Buffer.from(await read(f, 0, "jpeg"), "base64")
      if (failure || encoder.exitCode !== null) throw failure ?? Error("Encoder stopped")
      if (!encoder.stdin.write(bytes)) await once(encoder.stdin, "drain")
    }
    encoder.stdin.end()
    if ((await done) !== 0) throw failure ?? Error("FFmpeg failed")
    copyFileSync(temp, output, constants.COPYFILE_EXCL)
    if (srt) save(side, srt)
  } finally {
    if (encoder?.exitCode === null) encoder.kill()
    await browser.close()
    rmSync(dir, { recursive: true, force: true })
  }
}
async function main() {
  const {
    values: v,
    positionals: [input, out, ...extra],
  } = parseArgs({
    allowPositionals: true,
    options: {
      include: { type: "string", multiple: true },
      check: { type: "boolean" },
      list: { type: "boolean" },
      frame: { type: "string" },
      sheet: { type: "boolean" },
      draft: { type: "boolean" },
      pen: { type: "boolean" },
      hyperframes: { type: "boolean" },
      reduced: { type: "boolean" },
      init: { type: "boolean" },
    },
  })
  if (v.list) return console.log(kinds.join("\n"))
  if (!input || extra.length)
    throw Error(
      "frames.mjs project.json [--check | output.html | output.mp4 | still.svg | still.png | music.wav | --hyperframes folder]",
    )
  if (v.init) return save(input, readFileSync(new URL("../examples/resonance.json", import.meta.url)))
  const doc = JSON.parse(readFileSync(input, "utf8")),
    t = timeline(doc)
  if (v.check) {
    if (out) throw Error("--check does not write an output")
    console.log(
      JSON.stringify(
        {
          fps: t.fps,
          totalFrames: t.total,
          seconds: t.total / t.fps,
          shots: t.shots.map(({ id, start, end, kind }) => ({ id, start, end, kind })),
        },
        null,
        2,
      ),
    )
    return
  }
  if (!out) throw Error("Supply an output or --check")
  const at = Number(v.frame ?? 0),
    ext = extname(out),
    reduced = !!v.reduced
  position(t, at)
  if (v.draft && (ext !== ".mp4" || v.hyperframes)) throw Error("--draft needs MP4")
  if (v.pen && (ext !== ".svg" || v.hyperframes || v.sheet)) throw Error("--pen needs SVG")
  if (v.sheet && (ext !== ".png" || v.hyperframes || t.shots.length > 24))
    throw Error("--sheet needs PNG and up to 24 scenes")
  if (v.frame !== undefined && (![".svg", ".png"].includes(ext) || v.sheet || v.hyperframes))
    throw Error("--frame is for single stills")
  const { theme, font } = JSON.parse(asset("theme.json"))
  const svg = (f) => frameSVG(t, f, theme, { font, reduced })
  if (v.include && (ext !== ".html" || v.hyperframes))
    throw Error("--include adds another project to an HTML player")
  const library = (v.include ?? []).map((file) => {
    const d = JSON.parse(readFileSync(file, "utf8"))
    timeline(d)
    return d
  })
  if (v.hyperframes) return hyperframes(out, doc, t, theme, font, reduced)
  if (ext === ".html")
    return save(
      out,
      asset("player.html").replace("__PROJECT__", () => json({ doc, library, theme, font, reduced })),
    )
  if (ext === ".svg") return save(out, v.pen ? penSVG(t, reduced ? position(t, at).start : at) : svg(at))
  if (ext === ".wav" && doc.score !== "silent") return save(out, wave(t))
  if ([".png", ".mp4"].includes(ext)) return raster(t, svg, out, at, !!v.sheet, !!v.draft)
  throw Error("Choose HTML, SVG, PNG, MP4, or WAV with a score")
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
