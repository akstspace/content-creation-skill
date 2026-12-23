import { parseArgs } from "node:util"
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs"
import { resolve, dirname, join } from "node:path"
import { asset, types, documentFrom, html, browserPage, ready } from "./runtime.mjs"

function site(doc, out) {
  const files = JSON.parse(asset("site.json"))
  mkdirSync(dirname(out), { recursive: true })
  mkdirSync(out)
  for (const [path, encoded] of Object.entries(files)) {
    const dest = join(out, path)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, Buffer.from(encoded, "base64"), { flag: "wx" })
  }
  writeFileSync(join(out, "content.json"), JSON.stringify({ ...doc, mode: "docs" }, null, 2) + "\n", {
    flag: "wx",
  })
}
const escapeHtml = (value) =>
  value.replace(/[&<>"']/g, (char) => "&#" + char.charCodeAt(0) + ";")
function footer(doc, dark) {
  const ink = dark ? "#b5b7b9" : "#6b5b5b"
  return `<div style="width:100%;padding:0 18mm;display:flex;justify-content:space-between;align-items:center;gap:16px;font-family:Arial,Helvetica,sans-serif;font-size:9px;line-height:1;color:${ink};">
<span style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${escapeHtml(doc.title)} · Sift Visual Explainer</span>
<span style="white-space:nowrap;font-variant-numeric:tabular-nums;">Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
</div>`
}
async function pdf(doc, dark) {
  const { browser, page } = await browserPage({
    viewport: { width: 1280, height: 1016 },
    colorScheme: dark ? "dark" : "light",
  })
  try {
    await page.emulateMedia({ media: "print", colorScheme: dark ? "dark" : "light" })
    await page.evaluate(() => {
      window.siftPrint = true
      Object.defineProperty(window, "IntersectionObserver", { value: undefined })
    })
    await page.setContent(html(doc))
    await page.evaluate(
      ({ title, summary }) => {
        document.title = title
        const meta = (name, content) => {
          if (!content) return
          const element = document.createElement("meta")
          element.name = name
          element.content = content
          document.head.appendChild(element)
        }
        meta("author", "Sift Visual Explainer")
        meta("description", summary ?? "")
        meta("generator", "Sift Visual Explainer")
      },
      { title: doc.title, summary: doc.summary },
    )
    await ready(page)
    await page.waitForFunction(
      () =>
        document.querySelectorAll("[data-slot=chart]").length ===
          document.querySelectorAll("[data-slot=chart] .recharts-surface").length ||
        [...document.querySelectorAll("[data-slot=chart]")].every((c) =>
          c.querySelector(".recharts-surface"),
        ),
      {},
      { timeout: 6000 },
    )
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => {})),
      ),
    )
    return await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
      outline: true,
      displayHeaderFooter: true,
      headerTemplate: "<span></span>",
      footerTemplate: footer(doc, dark),
    })
  } finally {
    await browser.close()
  }
}
async function main() {
  const {
    positionals: [input, out],
    values: v,
  } = parseArgs({
    allowPositionals: true,
    options: {
      site: { type: "boolean" },
      check: { type: "boolean" },
      list: { type: "boolean" },
      root: { type: "string" },
      gallery: { type: "boolean" },
      dark: { type: "boolean" },
      example: { type: "string" },
    },
  })
  if (v.list) return console.log(types.join("\n"))
  if (v.example) {
    const example = JSON.parse(readFileSync(new URL("../examples/catalog.json", import.meta.url)))
      .chapters.flatMap((c) => c.blocks)
      .find((b) => b.type === v.example)
    if (!example) throw Error("Unknown component. Use --list.")
    return console.log(JSON.stringify(example, null, 2))
  }
  if (!input || (!out && !v.check))
    throw Error(
      "Usage: node render.mjs source.json output.html|output.pdf|--site directory [--root repo] [--check] [--gallery] [--dark]",
    )
  const doc = documentFrom(input, v.root)
  if (v.check) return console.log("Valid ·", doc.chapters.length, "chapters")
  const dest = resolve(out)
  if (existsSync(dest)) throw Error("Output exists. Choose a new name.")
  if (v.site) site(doc, dest)
  else {
    if (!/\.(html|pdf)$/i.test(out)) throw Error("Use .html, .pdf or --site")
    const data = /\.pdf$/i.test(out) ? await pdf(doc, v.dark) : html(doc, v.gallery)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, data, { flag: "wx" })
  }
  console.log(dest)
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
