import { parseArgs } from "node:util"
import { tmpdir } from "node:os"
import { join, resolve, dirname } from "node:path"
import { execFileSync } from "node:child_process"
import { mkdtempSync, mkdirSync, rmSync, existsSync, writeFileSync, copyFileSync, constants } from "node:fs"
import { browserPage, ready, html, documentFrom, dependency } from "./runtime.mjs"
import { plan, authorize, synthesize } from "./voice.mjs"

const fps = 24
function executable(name) {
  try {
    execFileSync(name, ["-version"], { stdio: "ignore" })
    return name
  } catch {
    return dependency("@" + name + "-installer/" + name).path
  }
}
const time = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",")
function eventCount(c) {
  const tracks = c.blocks.map((b) => b.replay ?? b.messages ?? b.frames ?? b.steps).filter(Boolean)
  if (tracks.length > 1) throw Error("Use one replay per scene.")
  return tracks[0]?.length ?? 1
}
async function setScene(page, markup, i) {
  await page.goto("about:blank")
  await page.evaluate((i) => {
    window.siftScene = i
  }, i)
  await page.setContent(markup)
  await ready(page)
  await page.evaluate(async () => {
    for (const a of document.getAnimations()) a.finish()
    const el = document.querySelector(".frame")
    const available = innerHeight - document.querySelector(".subtitles").offsetHeight - 88
    if (el.offsetHeight > available) el.style.zoom = String(available / el.offsetHeight)
  })
  await ready(page)
  await checkSize(page, i)
}

async function checkSize(page, i) {
  const fits = await page.evaluate(() => {
    const el = document.querySelector(".frame")
    return (
      Number(el.style.zoom || 1) >= 0.78 &&
      el.getBoundingClientRect().bottom <= document.querySelector(".subtitles").getBoundingClientRect().top &&
      document.body.scrollHeight <= innerHeight + 1 &&
      ![...document.querySelectorAll(".overflow,pre,[data-slot=table-container]")].some(
        (x) => x.scrollWidth > x.clientWidth + 1,
      )
    )
  })
  if (!fits) throw Error("Scene " + (i + 1) + " is too dense. Shorten the caption or split its figures.")
}

async function nextEvent(page) {
  await page.evaluate(() =>
    document
      .querySelector(".walk [data-next-event],.replay [data-next-event],.controls [data-next-event]")
      ?.click(),
  )
  await ready(page)
}
async function capture(page, dir, number, events, frames, reduced) {
  const entries = []
  for (let e = 0; e < events; e++) {
    if (e) await nextEvent(page)
    await ready(page)
    await page.evaluate(
      ({ e, reduced }) => {
        for (const a of document.getAnimations()) a.finish()
        if (reduced) return
        const css = getComputedStyle(document.documentElement)
        const duration = parseFloat(css.getPropertyValue("--spring-smooth-duration"))
        const easing = css.getPropertyValue("--spring-smooth").trim()
        const make = (node, keys, opts) => {
          const a = node.animate(keys, { duration, easing, fill: "both", ...opts })
          a.pause()
          a.currentTime = 0
        }
        const line = document.querySelector(".active-edge polyline")
        if (line) {
          const length = line.getTotalLength()
          line.style.strokeDasharray = length
          make(line, [{ strokeDashoffset: length }, { strokeDashoffset: 0 }])
        }
        if (!e) {
          const fills = document.querySelectorAll(".bars .fill")
          for (const bar of fills) {
            bar.style.transformOrigin = "left"
            make(bar, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }])
          }
          if (!fills.length && !line)
            make(document.querySelector("figure"), [{ opacity: 0.35 }, { opacity: 1 }], {
              duration: parseFloat(css.getPropertyValue("--dur-base")),
              easing: "linear",
            })
        }
      },
      { e, reduced },
    )
    const count = Math.floor((frames * (e + 1)) / events) - Math.floor((frames * e) / events)
    const moving = reduced ? 1 : Math.min(15, count)
    for (let f = 0; f < moving; f++) {
      const name = "scene-" + number + "-" + e + "-" + f + ".png"
      await page.evaluate(
        (ms) => {
          for (const a of document.getAnimations()) if (a.playState === "paused") a.currentTime = ms
        },
        f === moving - 1 ? 650 : (f * 1000) / fps,
      )
      await page.screenshot({ path: join(dir, name) })
      for (let repeat = 0; repeat < (f === moving - 1 ? count - moving + 1 : 1); repeat++) entries.push(name)
    }
  }
  return entries
}

async function main() {
  const {
    positionals: [source, output],
    values: v,
  } = parseArgs({
    allowPositionals: true,
    options: {
      check: { type: "boolean" },
      provider: { type: "string" },
      voice: { type: "string" },
      approve: { type: "string" },
      plan: { type: "boolean" },
      root: { type: "string" },
      portrait: { type: "boolean" },
      dark: { type: "boolean" },
      reduced: { type: "boolean" },
    },
  })
  if (!source) throw Error("Usage: node video.mjs scenes.json output.mp4 [--portrait] [--dark] [--reduced]")
  const doc = documentFrom(source, v.root)
  if (v.check) {
    for (const c of doc.chapters) eventCount(c)
    return console.log("Valid ·", doc.chapters.length, "scenes")
  }
  const review = v.provider || v.plan || v.voice || v.approve ? plan(doc, v.provider, v.voice) : null
  if (v.plan) return console.log(JSON.stringify(review, null, 2))
  if (review) authorize(review, v.approve)
  if (!output || !output.endsWith(".mp4")) throw Error("Choose an output.mp4")
  const dest = resolve(output),
    srt = dest.slice(0, -4) + ".srt"
  if (existsSync(dest) || existsSync(srt)) throw Error("Output exists. Choose a new name.")
  const ffmpeg = executable("ffmpeg")
  const run = (args, opts = {}) =>
    execFileSync(ffmpeg, ["-v", "error", ...args], { maxBuffer: 32 * 1024 * 1024, ...opts })
  const { page, browser } = await browserPage({
    viewport: v.portrait ? { width: 540, height: 960 } : { width: 960, height: 540 },
    deviceScaleFactor: 2,
    colorScheme: v.dark ? "dark" : "light",
  })
  const dir = mkdtempSync(join(tmpdir(), "sift-video-"))
  try {
    const markup = html(doc)
    // Check every layout before the first paid call.
    for (const [i, chapter] of doc.chapters.entries()) {
      const count = eventCount(chapter)
      await setScene(page, markup, i)
      for (let event = 1; event < count; event++) {
        await nextEvent(page)
        await checkSize(page, i)
      }
    }
    const frames = [],
      subtitles = []
    for (const [i, c] of doc.chapters.entries()) {
      await setScene(page, markup, i)
      const text = c.narration ?? c.summary ?? c.title
      const events = eventCount(c)
      const audio = review ? synthesize(review, v.approve, i, dir) : null
      const pcm = audio ? run(["-i", audio, "-f", "s16le", "-ac", "1", "-ar", "48000", "pipe:1"]) : null
      if (audio && !pcm.length) throw Error("Empty narration on scene " + (i + 1))
      const seconds = Math.max(
        c.seconds ?? Math.max(3, text.split(/\s+/).length / 2.5),
        events * 1.1,
        pcm ? pcm.length / 96000 + 0.35 : 0,
      )
      const count = Math.ceil(seconds * fps)
      const start = frames.length / fps
      if (pcm) {
        const padded = Buffer.alloc((count * 96000) / fps)
        pcm.copy(padded)
        writeFileSync(join(dir, "voice.pcm"), padded, { flag: "a" })
      }
      frames.push(...(await capture(page, dir, i, events, count, v.reduced)))
      subtitles.push(
        `${i + 1}\n${time(start)} --> ${time(frames.length / fps)}\n${text.replace(/\s+/g, " ")}\n`,
      )
    }
    writeFileSync(
      join(dir, "frames.txt"),
      frames.map((f) => "file '" + f + "'\nduration " + 1 / fps).join("\n") + "\n",
    )
    const movie = join(dir, "movie.mp4")
    run(
      [
        "-r",
        String(fps),
        "-f",
        "concat",
        "-safe",
        "1",
        "-i",
        "frames.txt",
        ...(review ? ["-f", "s16le", "-ar", "48000", "-ac", "1", "-i", "voice.pcm", "-c:a", "aac"] : ["-an"]),
        "-r",
        String(fps),
        "-t",
        String(frames.length / fps),
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-threads",
        "4",
        "-preset",
        "veryfast",
        "-crf",
        "17",
        "-movflags",
        "+faststart",
        movie,
      ],
      { cwd: dir },
    )
    mkdirSync(dirname(dest), { recursive: true })
    copyFileSync(movie, dest, constants.COPYFILE_EXCL)
    writeFileSync(srt, subtitles.join("\n"), { flag: "wx" })
    console.log(dest, srt)
  } finally {
    await browser.close()
    rmSync(dir, { recursive: true, force: true })
  }
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
