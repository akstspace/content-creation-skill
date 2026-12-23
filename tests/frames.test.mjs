import { test, after } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { gunzipSync } from "node:zlib"
import { createRequire } from "node:module"
import { execFileSync } from "node:child_process"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"
import {
  frameSVG,
  timeline,
  position,
  kinds,
  penSVG,
  subtitles,
} from "../skills/sift-frames/scripts/composition.mjs"
import { wave, rate } from "../skills/sift-frames/scripts/score.mjs"
const temp = mkdtempSync(join(tmpdir(), "frame-check-"))
after(() => rmSync(temp, { recursive: true, force: true }))
const require = createRequire(import.meta.url)
const base = "skills/sift-frames/",
  script = base + "scripts/frames.mjs"
const read = (p) => JSON.parse(readFileSync(p, "utf8"))
const source = base + "examples/resonance.json",
  alignment = base + "examples/alignment.json"
const { theme } = JSON.parse(gunzipSync(readFileSync(base + "assets/theme.json.gz")))
const exampleFiles = [
  source,
  alignment,
  "skills/sift-kinetic-type/titles.json",
  "skills/sift-code-art/edition.json",
  "skills/sift-plotter/print.json",
]
const cli = (...args) =>
  execFileSync(process.execPath, [script, ...args], { encoding: "utf8", stdio: "pipe" })
const inspect = (path) =>
  JSON.parse(
    execFileSync(require("@ffprobe-installer/ffprobe").path, [
      "-v",
      "error",
      "-show_format",
      "-show_streams",
      "-of",
      "json",
      path,
    ]),
  )
test("all scene kinds are covered and give the same geometry after backward seeks", () => {
  const seen = new Set()
  for (const file of exampleFiles) {
    const t = timeline(read(file))
    for (const s of t.shots) {
      seen.add(s.kind)
      const at = s.start + Math.floor(s.frames * 0.6),
        shot = frameSVG(t, at, theme)
      assert.doesNotMatch(shot, /NaN|undefined|Infinity/)
      assert.equal(position(t, s.end - 1).id, s.id)
      if (s.end < t.total) assert.notEqual(position(t, s.end).id, s.id)
      assert.notEqual(frameSVG(t, s.start + 5, theme), shot)
      assert.equal(frameSVG(t, at, theme), shot)
      assert.equal(
        frameSVG(t, s.start, theme, { reduced: true }),
        frameSVG(t, s.end - 1, theme, { reduced: true }),
      )
    }
    assert.throws(() => position(t, t.total))
  }
  assert.deepEqual([...seen].sort(), [...kinds].sort())
})
test("invalid layers, unsafe color names, unreadable captions and ambiguous timings fail before export", () => {
  for (const change of [
    (s) => (s.layers[0].color = "url(https://invalid.test)"),
    (s) =>
      (s.layers[0].poses = [
        [2, 0, 0],
        [2, 0, 0],
      ]),
    (s) => (s.layers[0].until = 193),
    (s) => (s.layers[0].shape = "script"),
    (s) => (s.layers[0].poses = [[0, 0, 0, 1, 90, 1.9]]),
    (s) => (s.frames = 1.2),
    (s) => {
      s.frames = 24
      s.caption = "Too much to read here."
    },
    (s) => (s.transition = "wipe"),
    (s) => (s.layers = []),
  ]) {
    const d = read(alignment)
    change(d.scenes[0])
    assert.throws(() => timeline(d))
  }
  const d = read(source)
  d.scenes[1].id = d.scenes[0].id
  assert.throws(() => timeline(d), /unique/)
  const path = join(temp, "bad.json"),
    dest = join(temp, "bad.svg")
  writeFileSync(path, JSON.stringify(d))
  assert.throws(() => cli(path, dest))
  assert(!existsSync(dest))
})
test("frame interpolation, exclusive exits, seed variations and pen-only export", () => {
  const d = read(alignment)
  d.scenes[0].layers = [
    {
      shape: "disc",
      color: "coral",
      size: 80,
      until: 60,
      poses: [
        [12, 40, 50],
        [36, 100, 80, 2, 180, 0.5],
      ],
    },
  ]
  const t = timeline(d)
  assert.doesNotMatch(frameSVG(t, 11, theme), /<circle/)
  assert.match(frameSVG(t, 24, theme), /translate\(70 65\) rotate\(90\) scale\(1.5\)" opacity="0.75"/)
  assert.doesNotMatch(frameSVG(t, 60, theme), /<circle/)
  assert.throws(() => penSVG(t, 0))
  const p = read(exampleFiles[4]),
    art = penSVG(timeline(p), 0)
  assert.match(art, /width="210mm" height="297mm"/)
  assert.match(art, /<path d="M/)
  assert.doesNotMatch(art, /<text|<rect|<image|opacity|<style/)
  p.seed++
  assert.notEqual(penSVG(timeline(p), 0), art)
})
test("standalone player opens safely, edits a scene, seeks and downloads a valid project", async () => {
  const file = join(temp, "editable.html")
  const bad = read(alignment)
  bad.scenes[0].layers[0] = {
    shape: "text",
    text: "</script><script>window.injected=1</script>",
    size: 30,
    poses: [[0, 10, 60]],
    color: "ink",
  }
  const input = join(temp, "escaped.json")
  writeFileSync(input, JSON.stringify(bad))
  cli(source, file, "--include", input)
  assert.throws(() => cli(source, file), /Already exists/)
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ offline: true })
    page.setDefaultTimeout(5000)
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    await page.goto(pathToFileURL(file).href)
    const button = (name) => page.getByRole("button", { name, exact: true })
    await button("Next scene").click()
    await page.getByLabel("Pattern").selectOption("drift")
    await page.locator("summary").click()
    await page.getByLabel("Frames", { exact: true }).fill("120")
    await button("Apply timing and caption").click()
    await page.getByLabel("Project", { exact: true }).selectOption("1")
    assert(!(await page.evaluate(() => window.injected)))
    assert(
      await page
        .locator(".stage")
        .textContent()
        .then((s) => s.includes("</script>")),
    )
    await page.getByLabel("Project", { exact: true }).selectOption("0")
    const loaded = page.waitForEvent("download")
    await button("Save project").click()
    const t = timeline(read(await (await loaded).path()))
    assert.equal(t.shots[1].kind, "drift")
    assert.equal(t.shots[1].frames, 120)
    await button("Play").click()
    await page.waitForFunction(
      () => Number(document.querySelector("[role=slider]").getAttribute("aria-valuenow")) > 3,
    )
    await button("Pause").click()
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})
test("HyperFrames package paints nonsequential hf-seek events and carries sample-exact PCM", async () => {
  const dir = join(temp, "hf")
  cli(source, "--hyperframes", dir)
  const t = timeline(read(source))
  const wav = readFileSync(join(dir, "score.wav"))
  assert.equal(wav.length, 44 + (2 * t.total * rate) / t.fps)
  assert.deepEqual(wav, Buffer.from(wave(t)))
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ offline: true })
    await page.goto(pathToFileURL(resolve(dir, "index.html")).href)
    for (const f of [239, 97, 0, 96, 239, 479]) {
      const value = await page.evaluate((time) => {
        window.dispatchEvent(new CustomEvent("hf-seek", { detail: { time } }))
        return document.querySelector("#print").innerHTML
      }, f / t.fps)
      const expected = await page.evaluate(
        (svg) => {
          const d = document.createElement("div")
          d.innerHTML = svg
          return d.innerHTML
        },
        frameSVG(t, f, theme),
      )
      assert.equal(value === expected, true, "frame " + f)
    }
  } finally {
    await browser.close()
  }
})
test("newly encoded scored MP4, subtitles and published previews match the frame clock", () => {
  const d = read(source)
  d.scenes = d.scenes.slice(0, 1)
  Object.assign(d.scenes[0], { frames: 24, density: 34, caption: "A pulse." })
  const input = join(temp, "tiny.json"),
    out = join(temp, "tiny.mp4")
  writeFileSync(input, JSON.stringify(d))
  cli(input, out, "--draft")
  assert.equal(readFileSync(join(temp, "tiny.srt"), "utf8"), subtitles(timeline(d)))
  for (const [file, doc, scale] of [
    [out, d, 2],
    ["resonance", read(source), 2],
    ["alignment", read(alignment), 1],
    ["type", read(exampleFiles[2]), 1],
  ]) {
    const track = timeline(doc)
    const { streams } = inspect(file === out ? file : "examples/frames/" + file + ".mp4")
    const video = streams.find((s) => s.codec_type === "video"),
      audio = streams.find((s) => s.codec_type === "audio")
    assert.equal(video.width, track.width / scale)
    assert.equal(video.height, track.height / scale)
    assert.equal(+video.nb_frames, track.total)
    assert.equal(audio.codec_name, "aac")
    assert.ok(Math.abs(+audio.duration - track.total / track.fps) < 0.09)
  }
})

test("Studio preparation keeps project text literal and refuses to overwrite saved edits", async () => {
  const input = join(temp, "literal.json")
  const dir = join(temp, "native")
  const html = join(dir, "index.html")
  const doc = read(source)
  doc.score = "silent"
  doc.title = 'A </script> & "B"'
  doc.scenes[0].caption = "A < B & C > D"
  doc.scenes[0].name = "Jill's <Orbit>"
  writeFileSync(input, JSON.stringify(doc))
  const launch = (...args) =>
    execFileSync(process.execPath, ["studio/launch.mjs", ...args], { stdio: "pipe" })
  launch(input, "--out", dir, "--prepare")
  assert(!existsSync(join(dir, "score.wav")))
  assert(existsSync(join(dir, "type.css")))
  assert(existsSync(join(dir, "sift.js")))
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ offline: true })
    const errors = []
    page.on("pageerror", (e) => errors.push(e.name))
    await page.goto(pathToFileURL(html).href)
    assert.equal(await page.title(), doc.title)
    assert.equal(await page.locator("#scene-pulse svg title").textContent(), doc.scenes[0].name)
    assert.equal(await page.locator("#subtitle-pulse span").textContent(), doc.scenes[0].caption)
    assert.equal(await page.locator(".clip").count(), 10)
    const vars = JSON.parse(await page.locator("html").getAttribute("data-composition-variables"))
    assert.equal(vars[0].default, doc.scenes[0].name)
    assert.equal(vars[1].default, doc.scenes[0].caption)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
  const edit = readFileSync(html, "utf8") + "\n<!-- saved edit -->"
  writeFileSync(html, edit)
  assert.throws(() => launch(input, "--out", dir, "--prepare"), /new --out folder/)
  launch(dir, "--prepare")
  assert.equal(readFileSync(html, "utf8"), edit)
  const existing = join(temp, "existing.mp4")
  writeFileSync(existing, "saved")
  assert.throws(() => launch(dir, "--render", existing), /new .mp4/)
  assert.equal(readFileSync(existing, "utf8"), "saved")
})
