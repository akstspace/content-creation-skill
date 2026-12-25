import { build } from "vite"
import react from "@vitejs/plugin-react"
import tailwind from "@tailwindcss/vite"
import { build as bundle } from "esbuild"
import { readFileSync as read, writeFileSync as write, readdirSync, cpSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { join } from "node:path"

const visual = "skills/content-creation-skill",
  video = "skills/sift-video-explainer"
const save = (name, content) => write(visual + "/assets/" + name + ".gz", gzipSync(content, { level: 9 }))
const load = (path) => read(path, "utf8")
await build({
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [react(), tailwind()],
  build: {
    license: true,
    lib: {
      entry: "src/offline.ts",
      formats: ["iife"],
      name: "Sift",
      fileName: () => "reader.js",
      cssFileName: "reader",
    },
    cssMinify: true,
    reportCompressedSize: false,
  },
})
const js = load("dist/reader.js"),
  css = load("dist/reader.css")
if (/url\((?!["']?data:)/.test(css)) throw Error("Found unbundled stylesheet assets")
if (/<\/script/i.test(js)) throw Error("Unexpected closing script tag")
const notices = [
  "LICENSE",
  "licenses/visual-explainer.txt",
  "licenses/Sift-Design.txt",
  "licenses/shadcn.txt",
  ...readdirSync("tokens/fonts")
    .filter((n) => n.endsWith(".txt"))
    .map((n) => "tokens/fonts/" + n),
  "dist/.vite/license.md",
]
  .map(load)
  .join("\n")
save(
  "reader.html",
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><title>Content Creation Skill</title><style>${css}</style></head>
<body><div id="root"></div><noscript>Enable JavaScript to read the interactive document.</noscript>
<script type="application/json" id="data">__DOCUMENT__</script><script>${js}</script>
<!-- ${notices.replaceAll("--", "- -")} --></body></html>`,
)
await bundle({
  entryPoints: ["src/schema.ts"],
  platform: "node",
  format: "esm",
  bundle: true,
  minify: true,
  legalComments: "inline",
  outfile: "dist/validation.mjs",
})
save("validation.mjs", load("dist/validation.mjs"))
const { schema, types } = await import("../dist/validation.mjs")
write(visual + "/references/schema.json", JSON.stringify(schema(), null, 2) + "\n")
console.log(types.length, "component types")
const files = {}
for (const dir of ["src", "tokens", "packages/ui", "licenses"]) {
  for (const f of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!f.isFile()) continue
    const path = join(f.parentPath, f.name).replaceAll("\\", "/")
    if (
      !/\.(?:tsx?|css|woff2|json|md|txt)$/.test(path) ||
      path.includes("node_modules") ||
      path === "licenses/HyperFrames.txt" ||
      path === "src/offline.ts"
    )
      continue
    files[path] = read(path).toString("base64")
  }
}
const add = (path, text) => (files[path] = Buffer.from(text).toString("base64"))
for (const f of ["tsconfig.json", "LICENSE"]) add(f, load(f))
const pkg = JSON.parse(load("package.json"))
pkg.name = "sift-documentation"
pkg.workspaces = ["tokens", "packages/*"]
delete pkg.overrides
pkg.scripts = { dev: "vite", build: "tsc --noEmit && vite build", preview: "vite preview" }
for (const name of Object.keys(pkg.devDependencies)) {
  if (
    ["three", "playwright", "esbuild", "axe-core", "pdfjs-dist", "sharp", "prettier"].includes(name) ||
    name.includes("installer/")
  )
    delete pkg.devDependencies[name]
  else pkg.devDependencies[name] = JSON.parse(load("node_modules/" + name + "/package.json")).version
}
add("package.json", JSON.stringify(pkg, null, 2))
add(
  "index.html",
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Documentation</title></head><body><div id="root"></div><script type="module" src="/src/main.ts"></script></body></html>',
)
add(
  "src/main.ts",
  `import {mount} from "./App"
import {validate} from "./schema"
import data from "../content.json"
mount(validate(data))
`,
)
add(
  "vite.config.mjs",
  `import {defineConfig} from "vite"
import react from "@vitejs/plugin-react"
import tailwind from "@tailwindcss/vite"
export default defineConfig({base:"./",plugins:[react(),tailwind()],build:{license:true}})
`,
)
add(".gitignore", "node_modules/\ndist/\n.env*\n")
save("site.json", JSON.stringify(files))
for (const path of [
  "assets/reader.html.gz",
  "assets/validation.mjs.gz",
  "scripts/runtime.mjs",
  "scripts/files.mjs",
  "licenses",
  "references/schema.json",
  "references/components.md",
  "examples/catalog.json",
]) {
  cpSync(visual + "/" + path, video + "/" + path, { recursive: true })
}
