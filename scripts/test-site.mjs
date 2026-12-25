import { chromium } from "playwright"
import assert from "node:assert/strict"
import { mkdirSync, readFileSync, mkdtempSync, rmSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import { join } from "node:path"
import { tmpdir } from "node:os"
const require = createRequire(import.meta.url)
const root = mkdtempSync(join(tmpdir(), "sift-site-"))
const site = join(root, "docs")
const browser = await chromium.launch()
try {
  const skill = "skills/content-creation-skill"
  execFileSync(process.execPath, [
    skill + "/scripts/render.mjs",
    skill + "/examples/site.json",
    "--site",
    site,
  ])
  for (const args of [
    ["install", "--no-audit", "--no-fund"],
    ["run", "build"],
  ]) {
    execFileSync("npm", args, { cwd: site, stdio: "inherit" })
  }
  mkdirSync(".review", { recursive: true })
  for (const theme of ["light", "dark"]) {
    const page = await browser.newPage({
      colorScheme: theme,
      viewport: { width: theme === "light" ? 1280 : 390, height: 844 },
      reducedMotion: "reduce",
    })
    const errors = []
    page.on("pageerror", (e) => errors.push(e.message))
    await page.route("**/*", async (route) => {
      const u = new URL(route.request().url())
      if (u.origin !== "https://sift.invalid" || !u.pathname.startsWith("/manual/")) {
        errors.push("Unexpected network request")
        return route.abort()
      }
      const path = u.pathname.slice("/manual/".length) || "index.html"
      await route.fulfill({ path: join(site, "dist", path) })
    })
    await page.goto("https://sift.invalid/manual/#latency")
    await page.waitForSelector("#latency")
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(300)
    await page.screenshot({ path: ".review/site-" + theme + ".png" })
    assert.equal(await page.locator("h1").innerText(), JSON.parse(readFileSync(site + "/content.json")).title)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
    assert.deepEqual(
      await page.evaluate(async () => (await window.axe.run()).violations.map((v) => v.id)),
      [],
    )
    await page.getByRole("button", { name: "Contents" }).click()
    await page.getByRole("searchbox").fill("cache policy")
    await page.getByRole("link", { name: /Cache policy/ }).click()
    await page.waitForSelector("#limits")
    await page.getByText("What expires?", { exact: true }).click()
    await page.waitForTimeout(400)
    assert.ok(await page.getByText("Only the cached copy.").isVisible())
    assert.equal(new URL(page.url()).hash, "#limits/2")
    await page.goBack()
    await page.waitForSelector("#latency")
    assert.deepEqual(errors, [])
    await page.close()
    console.log(theme, "site passed")
  }
} finally {
  await browser.close()
  rmSync(root, { recursive: true, force: true })
}
