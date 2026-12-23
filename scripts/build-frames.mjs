import { readFileSync as read, writeFileSync as write } from "node:fs"
import { gzipSync } from "node:zlib"
import { build } from "vite"
import tailwind from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { build as bundle } from "esbuild"
const base = "skills/sift-frames/"
const load = (f) => read(f, "utf8")
const save = (f, data) => write(base + "assets/" + f + ".gz", gzipSync(data, { level: 9 }))
const [light, dark] = load("tokens/tokens.css").split(/\n\.dark\s*\{/)
function vars(css) {
  return Object.fromEntries([...css.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, k, v]) => [k, v]))
}
const root = vars(light)
function colors(v) {
  const lookup = (k) => (v[k].startsWith("var(") ? lookup(v[k].slice(6, -1)) : v[k])
  return Object.fromEntries(
    Object.keys(v)
      .filter((k) => lookup(k).startsWith("#"))
      .map((k) => [k, lookup(k)]),
  )
}
const theme = {
  light: colors(root),
  dark: colors({ ...root, ...vars(dark) }),
  travel: parseFloat(root["spring-travel-duration"]) / 1000,
  spring: root["spring-travel"].slice(7, -1).split(",").map(Number),
}
const notes = ["LICENSE", "licenses/Sift-Design.txt", "tokens/fonts/albert-sans-OFL.txt"]
  .map(load)
  .join("\n")
const font =
  "/*" +
  notes.replaceAll("*/", "* /") +
  '*/@font-face{font-family:"Albert Sans";font-weight:100 900;src:url(data:font/woff2;base64,' +
  read("tokens/fonts/albert-sans-variable.woff2").toString("base64") +
  ') format("woff2")}'
save("theme.json", JSON.stringify({ theme, font }))
const core = await bundle({
  entryPoints: [base + "scripts/composition.mjs"],
  bundle: true,
  format: "iife",
  globalName: "SiftFrame",
  minify: true,
  write: false,
})
save("core.js", core.outputFiles[0].text)
await build({
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [react(), tailwind()],
  build: {
    outDir: "dist/frames",
    license: true,
    lib: {
      entry: "frames/Player.tsx",
      formats: ["iife"],
      name: "Frames",
      fileName: () => "player.js",
      cssFileName: "player",
    },
    cssMinify: true,
    reportCompressedSize: false,
  },
})
const js = load("dist/frames/player.js"),
  css = load("dist/frames/player.css")
if (/<\/script/i.test(js) || /url\((?!["']?data:)/.test(css))
  throw Error("External assets or unsafe script")
const licenses = [
  notes,
  load("licenses/shadcn.txt"),
  load("tokens/fonts/ibm-plex-mono-OFL.txt"),
  load("tokens/fonts/ibm-plex-sans-OFL.txt"),
  load("dist/frames/.vite/license.md"),
].join("\n")
save(
  "player.html",
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Sift Frames</title><style>' +
    css +
    '</style></head><body><div id="root"></div><script id="project" type="application/json">__PROJECT__</script><script>' +
    js +
    "</script><!--" +
    licenses.replaceAll("--", "- -") +
    "--></body></html>",
)
