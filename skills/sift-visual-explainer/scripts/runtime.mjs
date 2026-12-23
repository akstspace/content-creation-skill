import { createRequire } from "node:module"
import { gunzipSync } from "node:zlib"
import { readFileSync, realpathSync } from "node:fs"
import { resolve } from "node:path"
import { checkAt, fileReader } from "./files.mjs"

export function asset(name) {
  return gunzipSync(readFileSync(new URL("../assets/" + name + ".gz", import.meta.url))).toString()
}
const validation = await import(
  "data:text/javascript;base64," + Buffer.from(asset("validation.mjs")).toString("base64")
)
export const types = validation.types
export function documentFrom(file, root) {
  let doc
  try {
    doc = validation.validate(JSON.parse(readFileSync(file, "utf8")))
  } catch (e) {
    throw Error(e.issues?.map((i) => i.path.join(".") + " · " + i.message).join("\n") ?? e.message)
  }
  const read = fileReader(realpathSync(root ?? "."))
  for (const { blocks } of doc.chapters)
    for (const { at } of blocks)
      if (at) {
        const result = checkAt(at, read)
        if (result.error) throw Error(result.error)
      }
  return doc
}
export function html(doc, gallery = false) {
  return asset("reader.html").replace("__DOCUMENT__", () =>
    JSON.stringify({ doc, gallery }).replaceAll("<", "\\u003c"),
  )
}
export function dependency(name) {
  for (const from of [import.meta.url, resolve("package.json")]) {
    try {
      return createRequire(from)(name)
    } catch (e) {
      if (e.code !== "MODULE_NOT_FOUND") throw e
    }
  }
  throw Error("Missing " + name + ". Install the optional dependency in the current folder.")
}
export async function browserPage(options = {}) {
  const browser = await dependency("playwright").chromium.launch()
  try {
    const page = await browser.newPage({ reducedMotion: "reduce", ...options })
    await page.route(/^https?:/, (route) => route.abort())
    return { page, browser }
  } catch (e) {
    await browser.close()
    throw e
  }
}
export async function ready(page) {
  await page.waitForSelector("main .chapter", { timeout: 8000 })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => i.decode()))
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  })
}
