// Exercise a disposable project through the real browser editor and native renderer.
import { spawn, execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import { once } from "node:events"
import { createServer } from "node:net"
import { resolve, join } from "node:path"
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import assert from "node:assert/strict"
import { setTimeout as delay } from "node:timers/promises"
import { chromium } from "playwright"
import { createProject } from "../studio/project.mjs"
import { buildStudio } from "../studio/build.mjs"
const req = createRequire(import.meta.url)
const output = resolve(".review/studio")
mkdirSync(output, { recursive: true })
await buildStudio()
const temp = mkdtempSync(join(output, "run-"))
const project = join(temp, "resonance")
const example = "skills/sift-frames/examples/resonance.json"
createProject(example, project)
const saved = () => readFileSync(join(project, "index.html"), "utf8").includes("Orbit")
async function until(check, reason) {
  for (let n = 0; n < 90; n++) {
    if (await check()) return
    await delay(120)
  }
  throw Error(reason)
}
const socket = createServer().listen(0, "127.0.0.1")
await once(socket, "listening")
const { port } = socket.address()
socket.close()
await once(socket, "close")
const browser = await chromium.launch()
const server = spawn(process.execPath, ["studio/launch.mjs", project, "--port", String(port)], {
  stdio: ["ignore", "pipe", "pipe"],
})
let buffer = "",
  url
const errors = [],
  results = []
try {
  // Signed launch links are session secrets. Never echo or persist server output.
  server.stderr.resume()
  server.stdout.on("data", (chunk) => {
    if (url) return
    buffer += chunk.toString()
    url = buffer.match(/http:\/\/127\.0\.0\.1:\d+\/\?[^\s\x1b]+(?=[\s\x1b])/)?.[0]
  })
  await until(() => url, "Studio failed to start")
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, (route) => route.abort())
  page.on("pageerror", (error) => errors.push(error.name))
  page.on("response", (res) => {
    if (res.status() >= 500) errors.push(res.status())
  })
  page.setDefaultTimeout(10000)
  await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {
    throw Error("Studio navigation failed")
  })
  const btn = (name) => page.getByRole("button", { name, exact: true })
  const panel = (name) => page.locator("#desk .dv-tab").filter({ hasText: name }).first()
  const frame = () => page.frames().find((f) => f !== page.mainFrame())
  const title = () =>
    frame()
      ?.locator("#scene-pulse svg title")
      .first()
      .textContent({ timeout: 1200 })
      .catch(() => "")
  const setup = async () => {
    await btn("Play").waitFor()
    await page.waitForSelector("[data-clip]")
    await page.addScriptTag({ path: req.resolve("axe-core/axe.min.js") })
    await page.evaluate(() => document.fonts.ready)
    await delay(650)
  }
  async function check(state, photo = false) {
    await delay(400)
    const report = await page.evaluate(async () => ({
      width: innerWidth,
      theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
      reduced: matchMedia("(prefers-reduced-motion:reduce)").matches,
      overflow: document.documentElement.scrollWidth - innerWidth,
      violations: (await axe.run()).violations.map((v) => ({
        id: v.id,
        count: v.nodes.length,
        target: v.nodes[0].target,
      })),
    }))
    results.push({ state, ...report })
    if (photo) await page.screenshot({ path: join(output, state + ".png") })
    if (report.violations.length || report.overflow) console.log(state, JSON.stringify(report))
  }
  await setup()
  assert.equal(await page.locator("button[data-clip]").count(), 11)
  assert.equal(await title(), "Pulse")
  await check("desk-light", true)
  await btn("Play").click()
  await until(
    async () => Number(await frame().locator("#scene-pulse").getAttribute("data-frame")) > 8,
    "No playback",
  )
  await btn("Pause").click()
  await page.locator('[aria-label^="Jump to Knot"]').first().click()
  await frame().locator('#scene-knot[data-frame="192"]').waitFor()
  await btn("Next frame").click()
  await frame().locator('#scene-knot[data-frame="193"]').waitFor()
  await btn("Use dark theme").click()
  await page.getByRole("slider", { name: "Seek preview" }).press("Home")
  await page.mouse.move(0, 0)
  await check("desk-dark", true)
  await panel("Variables").click()
  await check("variables-dark")
  await btn("Use light theme").click()
  await check("variables-light")
  const input = page.getByRole("textbox", { name: "Pulse · Title", exact: true })
  await input.fill("Orbit")
  await input.press("Enter")
  await until(async () => (await title()) === "Orbit", "Variable preview failed")
  assert.equal(saved(), false)
  await btn("Set default").click()
  await until(saved, "Variable not saved")
  await btn("Undo").click()
  await until(() => !saved(), "Undo failed")
  await btn("Redo").click()
  await until(saved, "Redo failed")
  await page.reload({ waitUntil: "domcontentloaded" })
  await setup()
  await until(async () => (await title()) === "Orbit", "Title did not survive reload")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 390, height: 844 })
  await delay(600)
  const mobile = async (name) => {
    await page.locator("#sift-panels").getByRole("button", { name, exact: true }).click()
    await delay(350)
  }
  await mobile("Preview")
  const rect = await btn("Play").boundingBox()
  assert(rect.x >= 0 && rect.x + rect.width <= 390)
  await check("phone-light", true)
  await btn("Use dark theme").click()
  await check("phone-dark", true)
  for (const name of ["Timeline", "Assets", "Variables", "All"]) {
    await mobile(name)
    await check("phone-" + name.toLowerCase(), true)
  }
  writeFileSync(join(output, "audit.json"), JSON.stringify({ results, errors }, null, 2) + "\n")
  assert.deepEqual(errors, [])
  assert(results.every((r) => !r.violations.length && !r.overflow))
  console.log(
    results.length +
      " Studio states, no axe violations, runtime errors or page overflow. Saved, undid, redid and reloaded.",
  )
} finally {
  await browser.close()
  server.kill("SIGTERM")
  if (server.exitCode === null && server.signalCode === null) await once(server, "exit")
  rmSync(temp, { recursive: true, force: true })
}
// A short export goes through the native server's matching CLI.
const source = JSON.parse(readFileSync(example, "utf8"))
source.scenes = source.scenes.slice(0, 1)
source.scenes[0].frames = source.fps
source.scenes[0].caption = "A pulse."
const files = mkdtempSync(join(output, "export-"))
try {
  const input = join(files, "clip.json"),
    out = join(files, "clip.mp4")
  writeFileSync(input, JSON.stringify(source))
  execFileSync(
    process.execPath,
    ["studio/launch.mjs", input, "--out", join(files, "clip"), "--render", out],
    { stdio: "pipe", timeout: 120000 },
  )
  const { streams } = JSON.parse(
    execFileSync(req("@ffprobe-installer/ffprobe").path, [
      "-v",
      "error",
      "-show_streams",
      "-of",
      "json",
      out,
    ]),
  )
  const video = streams.find((s) => s.codec_name === "h264")
  assert.equal(Number(video.nb_frames), source.fps)
  assert.equal(video.width, 1920)
  assert.equal(video.height, 1080)
  assert(streams.some((s) => s.codec_name === "aac"))
  console.log("Verified native 1080p render, 24 frames and AAC.")
} finally {
  rmSync(files, { recursive: true, force: true })
}
