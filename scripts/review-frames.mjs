import assert from "node:assert/strict"
import { mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"
const require = createRequire(import.meta.url)
const dir = ".review/frames"
mkdirSync(dir, { recursive: true })
const href = pathToFileURL(resolve(process.argv[2] ?? "examples/frames/studio.html")).href
const results = [],
  errors = []
const browser = await chromium.launch()
try {
  for (const [width, colorScheme, reducedMotion] of [
    [1280, "light", "no-preference"],
    [1280, "dark", "no-preference"],
    [390, "dark", "reduce"],
    [390, "light", "no-preference"],
    [360, "dark", "no-preference"],
    [320, "light", "reduce"],
  ]) {
    const page = await browser.newPage({
      offline: true,
      viewport: { width, height: 900 },
      colorScheme,
      reducedMotion,
    })
    page.setDefaultTimeout(6000)
    page.on("pageerror", (err) => errors.push(err.message))
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url())
    })
    await page.goto(href)
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") })
    await page.waitForSelector(".stage")
    await page.evaluate(() => document.fonts.ready)
    const id = colorScheme + "-" + width
    const button = (name) => page.getByRole("button", { name, exact: true })
    const check = async (state, screenshot = false) => {
      const info = await page.evaluate(async () => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        violations: (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
      }))
      results.push({ width, colorScheme, reducedMotion, state, ...info })
      if (info.overflow || info.violations.length) console.log(id, state, JSON.stringify(info))
      if (screenshot) await page.screenshot({ path: dir + "/" + id + "-" + state + ".png", fullPage: true })
    }
    await check("start", true)
    const stage = page.locator(".stage")
    const first = await stage.innerHTML()
    const slider = page.getByRole("slider", { name: "Frame", exact: true })
    await slider.focus()
    await slider.press("ArrowRight")
    assert.equal(await slider.getAttribute("aria-valuenow"), "1")
    assert.equal((await stage.innerHTML()) === first, reducedMotion === "reduce")
    await slider.press("Home")
    assert.equal(await stage.innerHTML(), first)
    await button("Next scene").click()
    await page.locator("summary").click()
    await check("timing")
    await page.locator("summary").click()
    await button("New seed").click()
    await check("variation")
    await button("Reset scene").click()
    for (let i = 1; i <= 4; i++) {
      await page.getByLabel("Project", { exact: true }).selectOption(String(i))
      await check(["", "alignment", "wind", "type", "pen"][i], width === 1280 && colorScheme === "dark")
    }
    if (width === 320) {
      await page.evaluate(() => (document.documentElement.style.fontSize = "18px"))
      await check("large-text", true)
    }
    if (width === 390 && colorScheme === "dark") {
      await page
        .locator("input[type=file]")
        .setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("{}") })
      await page.waitForSelector("[role=alert]")
      await check("import-error")
      await button("Use light theme").click()
      await page.emulateMedia({ forcedColors: "active" })
      await check("forced-colors", true)
    }
    await page.close()
  }
} finally {
  await browser.close()
}
writeFileSync(dir + "/audit.json", JSON.stringify({ results, errors }, null, 2) + "\n")
assert.deepEqual(errors, [])
assert(results.every((r) => !r.overflow && !r.violations.length))
console.log(
  results.length + " states, zero axe violations, runtime errors, network requests or page overflow",
)
