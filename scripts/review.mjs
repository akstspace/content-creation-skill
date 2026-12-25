import { chromium } from "playwright"
import { createRequire } from "node:module"
import { mkdirSync, writeFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { execFileSync } from "node:child_process"
import sharp from "sharp"
import { documentFrom, html, types } from "../skills/content-creation-skill/scripts/runtime.mjs"
import assert from "node:assert/strict"
const require = createRequire(import.meta.url)
const out = ".review/captures"
mkdirSync(out, { recursive: true })
const docs = {}
for (const file of ["cache", "catalog", "deck", "review", "site"]) {
  const doc = (docs[file] = documentFrom("skills/content-creation-skill/examples/" + file + ".json"))
  writeFileSync(out + "/" + file + ".html", html(doc, file === "catalog"))
}
const url = (file) => pathToFileURL(out + "/" + file + ".html").href
const browser = await chromium.launch()
const results = [],
  errors = []
async function settled(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(650)
}
async function load(page, name) {
  await page.goto(url(name))
  await page.waitForSelector("main .chapter")
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") })
  await settled(page)
}
async function audit(page, name, shot = false) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (overflow > 1) errors.push([name, "overflow", overflow])
  const violations = await page.evaluate(async () =>
    (await window.axe.run()).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => [n.target, n.failureSummary]),
    })),
  )
  if (violations.length)
    console.log(
      name,
      violations.map((v) => v.id),
    )
  if (shot) await page.screenshot({ path: out + "/" + name + ".png", fullPage: shot === "full" })
  results.push({ name, overflow, violations })
}
async function check(width, theme) {
  const name = theme + "-" + width
  const mobile = width <= 390
  const viewport = { width, height: mobile ? 844 : 900 }
  const page = await browser.newPage({
    viewport,
    colorScheme: theme,
    hasTouch: mobile,
    reducedMotion: mobile ? "reduce" : "no-preference",
  })
  page.setDefaultTimeout(6500)
  page.on("pageerror", (e) => errors.push([name, e.message]))
  page.on("request", (req) => {
    if (/^https?:/.test(req.url())) errors.push([name, "external request"])
  })
  await load(page, "cache")
  await audit(page, name, "full")
  assert.equal(
    await page.evaluate(() => document.documentElement.classList.contains("dark")),
    theme === "dark",
  )
  assert.equal(
    await page.locator('[data-type="architecture"] .map').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    true,
  )
  await page.getByRole("button", { name: "Contents" }).focus()
  await page.keyboard.press("Enter")
  await page.getByRole("searchbox").fill("no recorded results")
  await settled(page)
  await audit(page, name + "-empty", true)
  await page.keyboard.press("Escape")
  await settled(page)
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Contents")
  await page.locator('[data-type="architecture"] [data-next-event]').click()
  await audit(page, name + "-replay")
  await page.getByRole("slider").press("ArrowRight")
  assert.match(await page.locator("output").innerText(), /19/)
  await page.getByText("What expires?").click()
  await page.getByText("After invalidation", { exact: true }).click()
  await settled(page)
  await audit(page, name + "-lesson")
  await page.getByText("When it is fresh", { exact: true }).click()
  await page.getByRole("button", { name: /Use .* theme/ }).click()
  assert.equal(
    await page.evaluate(() => document.documentElement.classList.contains("dark")),
    theme !== "dark",
  )
  await load(page, "catalog")
  const seen = new Set()
  for (const [i, c] of docs.catalog.chapters.entries()) {
    if (i)
      await page.evaluate((id) => {
        location.hash = id
      }, c.id)
    await page.waitForSelector("#" + c.id)
    await settled(page)
    for (const t of await page.locator("figure").evaluateAll((nodes) => nodes.map((n) => n.dataset.type)))
      seen.add(t)
    await page.evaluate(async () => {
      for (const el of document.querySelectorAll("[data-slot=chart]")) {
        el.scrollIntoView()
        await new Promise((r) => setTimeout(r, 60))
      }
      window.scrollTo(0, 0)
    })
    await settled(page)
    await audit(page, name + "-" + c.id)
    if (c.id === "algorithms") {
      const queue = page.locator('[data-type="queue"]')
      await queue.getByRole("button", { name: "Next step" }).click()
      await settled(page)
      assert.match(await queue.innerText(), /after A leaves/)
      await audit(page, name + "-queue", true)
    }
    if (c.id === "tables") {
      await page.getByRole("searchbox").fill("nothing")
      await settled(page)
      await audit(page, name + "-filter")
      await page.getByText("Clear filter").click()
      await page.getByRole("button", { name: "Latency (ms)" }).click()
    }
    if (c.id === "trends") {
      await page.getByRole("button", { name: "Show data" }).first().click()
      await settled(page)
      await audit(page, name + "-chart", true)
    }
    if (c.id === "diagrams") {
      await page.getByText("architecture · View JSON").click()
      await settled(page)
      await audit(page, name + "-source")
    }
  }
  assert.deepEqual(seen, new Set(types))
  await load(page, "deck")
  await page.keyboard.press("ArrowRight")
  await page.waitForSelector("#chapter-2")
  await settled(page)
  await audit(page, name + "-slide", true)
  await page.keyboard.press("ArrowLeft")
  await page.waitForSelector("#chapter-1")
  await load(page, "review")
  await page.getByRole("checkbox").first().click()
  await settled(page)
  await audit(page, name + "-checklist")
  await page.close()
}
async function motion(width, theme) {
  const height = width === 390 ? 844 : 800
  const viewport = { width, height }
  const context = await browser.newContext({
    viewport,
    colorScheme: theme,
    recordVideo: { dir: out, size: viewport },
  })
  const page = await context.newPage()
  const video = page.video()
  await page.goto(url("deck"))
  await page.waitForSelector(".pager")
  await page.waitForTimeout(400)
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(100)
  await page.keyboard.press("ArrowLeft")
  await page.waitForTimeout(750)
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(850)
  await context.close()
  const ffmpeg = require("@ffmpeg-installer/ffmpeg").path
  execFileSync(ffmpeg, [
    "-v",
    "error",
    "-y",
    "-i",
    await video.path(),
    "-vf",
    "fps=20,scale=640:-2",
    "-loop",
    "0",
    out + "/" + theme + "-" + width + "-motion-slide.webp",
  ])
  await video.delete()
  const p = await browser.newPage({ viewport, colorScheme: theme })

  await p.goto(url("deck"))
  await p.waitForSelector(".pager")
  await p.evaluate(() => document.fonts.ready)
  await p.evaluate(() => {
    location.hash = "chapter-2"
  })
  await p.waitForFunction(
    () => {
      const active = document
        .getAnimations()
        .filter((a) => a.effect?.target?.matches('[data-slot="transition-page"]'))
      if (active.length < 4) return false
      window.captured = active
      for (const a of active) {
        a.pause()
        a.currentTime = 0
      }
      return true
    },
    undefined,
    { timeout: 3000 },
  )
  const slides = []
  for (const t of [0, 60, 100, 140, 160, 200, 360, 538, 720]) {
    await p.evaluate((t) => {
      for (const a of window.captured) {
        a.pause()
        a.currentTime = t
      }
    }, t)
    const buffer = await sharp(await p.screenshot())
      .resize(320, 320, { fit: "contain", background: "white" })
      .composite([
        {
          input: Buffer.from(
            `<svg width="80" height="22"><rect width="80" height="22" fill="white"/><text x="6" y="16" font-size="14">${t} ms</text></svg>`,
          ),
          left: 0,
          top: 0,
        },
      ])
      .png()
      .toBuffer()
    slides.push({ input: buffer, left: (slides.length % 3) * 320, top: Math.floor(slides.length / 3) * 320 })
  }
  await sharp({ create: { width: 960, height: 960, channels: 3, background: "white" } })
    .composite(slides)
    .png()
    .toFile(out + "/" + theme + "-" + width + "-strip.png")
  await p.close()
}
try {
  if (!process.argv.includes("--motion-only")) {
    await Promise.all([1280, 390].flatMap((width) => ["light", "dark"].map((theme) => check(width, theme))))
    const p = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: "reduce" })
    await load(p, "cache")
    await audit(p, "narrow", true)
    await p.setViewportSize({ width: 320, height: 800 })
    await p.addStyleTag({ content: "html{font-size:200%}" })
    await audit(p, "enlarged", true)
    await p.emulateMedia({ forcedColors: "active" })
    await audit(p, "forced", true)
    await p.close()
    writeFileSync(out + "/audit.json", JSON.stringify({ results, errors }, null, 2))
  }
  await motion(1280, "light")
  await motion(390, "dark")
} finally {
  await browser.close()
  if (!process.argv.includes("--motion-only")) {
    writeFileSync(out + "/audit.json", JSON.stringify({ results, errors }, null, 2))
    console.log(results.length, "states,", results.flatMap((r) => r.violations).length, "violations", errors)
    if (errors.length || results.some((r) => r.violations.length)) process.exitCode = 1
  }
}
