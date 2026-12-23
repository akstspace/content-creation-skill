import { spawn } from "node:child_process"
import { createRequire } from "node:module"
import { resolve, dirname, join, basename } from "node:path"
import { existsSync, mkdirSync } from "node:fs"
import { parseArgs } from "node:util"
import { buildStudio, runtime } from "./build.mjs"
import { createProject } from "./project.mjs"
import { chromium } from "playwright"
const req = createRequire(import.meta.url)
const { positionals, values: v } = parseArgs({
  allowPositionals: true,
  options: {
    port: { type: "string", default: "3035" },
    render: { type: "string" },
    out: { type: "string" },
    prepare: { type: "boolean" },
    open: { type: "boolean" },
    help: { type: "boolean" },
  },
})
if (v.help) {
  console.log(
    "npm run studio -- [project.json --out NEW_FOLDER | EXISTING_FOLDER] [--prepare | --render NEW_FILE.mp4] [--port 3035] [--open]",
  )
  process.exit(0)
}
if (positionals.length > 1 || !/^\d+$/.test(v.port) || Number(v.port) < 1 || Number(v.port) > 65535)
  throw Error("Expected one source and a valid port. Try --help.")
if (v.render !== undefined && (!v.render.endsWith(".mp4") || existsSync(v.render) || v.open || v.prepare))
  throw Error("Render to a new .mp4 without --open or --prepare")
const src = resolve(positionals[0] ?? "skills/sift-frames/examples/resonance.json")
const fresh = src.endsWith(".json")
const dir = fresh ? resolve(v.out ?? "build/studio/" + basename(src, ".json")) : src
if (fresh && !existsSync(dir)) {
  mkdirSync(dirname(dir), { recursive: true })
  createProject(src, dir)
} else if (v.out || (fresh && positionals.length)) {
  throw Error("Choose a new --out folder or pass an existing Studio directory directly to resume edits.")
}
if (!existsSync(join(dir, "index.html"))) throw Error("Supply a project directory containing index.html")
if (v.prepare) {
  console.log("Studio project ready: " + dir)
  process.exit(0)
}
if (!existsSync(join(runtime, "dist/studio/index.html"))) await buildStudio()

const env = {
  ...process.env,
  HYPERFRAMES_FFMPEG_PATH: process.env.HYPERFRAMES_FFMPEG_PATH || req("@ffmpeg-installer/ffmpeg").path,
  HYPERFRAMES_FFPROBE_PATH: process.env.HYPERFRAMES_FFPROBE_PATH || req("@ffprobe-installer/ffprobe").path,
  HYPERFRAMES_NO_TELEMETRY: "1",
  DO_NOT_TRACK: "1",
  HYPERFRAMES_PREVIEW_HOST: "127.0.0.1",
}
for (const k of Object.keys(env))
  if (k.startsWith("VITE_") || k === "HYPERFRAMES_PREVIEW_ALLOWED_HOSTS" || k === "HYPERFRAMES_PLUGIN_CWD")
    delete env[k]
if (!env.HYPERFRAMES_BROWSER_PATH) {
  const chrome = chromium.executablePath()
  const shell = chrome
    .replace(/chromium-(\d+)/, "chromium_headless_shell-$1")
    .replace("chrome-linux64/chrome", "chrome-headless-shell-linux64/chrome-headless-shell")
  if (existsSync(chrome)) env.HYPERFRAMES_BROWSER_PATH = chrome
  else if (existsSync(shell)) env.HYPERFRAMES_BROWSER_PATH = shell
}
const args = v.render
  ? ["render", dir, "--workers", "1", "--output", resolve(v.render), "--strict", "--no-best-effort"]
  : ["preview", dir, "--force-new", "--foreground", v.open ? "--open" : "--no-open", "--port", v.port]
const child = spawn(process.execPath, [join(runtime, "bin/hyperframes.mjs"), ...args], {
  env,
  stdio: "inherit",
})
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => child.kill(signal))
child.on("exit", (code) => {
  process.exitCode = code ?? 1
})
