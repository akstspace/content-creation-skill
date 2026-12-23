import { execFileSync } from "node:child_process"
import { mkdirSync } from "node:fs"
import { join } from "node:path"
const dir = process.argv[2] ?? "build/frames"
mkdirSync(dir, { recursive: true })
const render = (src, file, ...args) =>
  execFileSync(
    process.execPath,
    ["skills/sift-frames/scripts/frames.mjs", "skills/sift-" + src + ".json", join(dir, file), ...args],
    { stdio: "inherit" },
  )
const film = "frames/examples/resonance"
render(
  film,
  "studio.html",
  "--include",
  "skills/sift-frames/examples/alignment.json",
  "--include",
  "skills/sift-code-art/edition.json",
  "--include",
  "skills/sift-kinetic-type/titles.json",
  "--include",
  "skills/sift-plotter/print.json",
)
render("plotter/print", "compass.svg", "--pen", "--frame", "284")
render("code-art/edition", "wind.png", "--frame", "54")
render(film, "resonance.mp4", "--draft")
render("frames/examples/alignment", "alignment.mp4")
render("kinetic-type/titles", "type.mp4")
