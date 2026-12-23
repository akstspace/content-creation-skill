import { createRequire } from "node:module"
import {
  readFileSync,
  existsSync,
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  rmSync,
  copyFileSync,
  constants,
} from "node:fs"
import { resolve, dirname, join } from "node:path"
import { tmpdir } from "node:os"
import { execFileSync } from "node:child_process"
const req = createRequire(resolve("package.json"))
const [input, output, ...flags] = process.argv.slice(2)
if (!output?.endsWith(".mp4") || flags.some((x) => !["--dark", "--portrait", "--reduced"].includes(x)))
  throw Error("Supply layers.json and a new output.mp4 [--dark] [--portrait] [--reduced]")
const srt = output.slice(0, -4) + ".srt"
if (existsSync(output) || existsSync(srt)) throw Error("Choose new output paths")
const portrait = flags.includes("--portrait"),
  reduced = flags.includes("--reduced")
const width = portrait ? 540 : 960,
  height = portrait ? 960 : 540
const { title, labels, lines } = JSON.parse(readFileSync(input, "utf8"))
function valid(x, n) {
  return typeof x === "string" && x.trim() && !/[<>\r\n]/.test(x) && x.length <= n
}
if (
  !valid(title, 32) ||
  ![labels, lines].every((a) => Array.isArray(a) && a.length === 3) ||
  !labels.every((x) => valid(x, 12)) ||
  !lines.every((x) => valid(x, 54))
)
  throw Error("Expected a title, three short labels and three captions")
const bundle = await req("esbuild").build({
  stdin: {
    contents: `import * as T from 'three';import {SVGRenderer} from 'three/addons/renderers/SVGRenderer.js';window.engine={T,SVGRenderer}`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
})
const css = readFileSync("tokens/tokens.css", "utf8")
const font = readFileSync("tokens/fonts/albert-sans-variable.woff2", "base64")
const browser = await req("playwright").chromium.launch()
const dir = mkdtempSync(join(tmpdir(), "sift-layers-"))
try {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
  })
  await page.setContent(`<!doctype html><html lang="en" class="${flags.includes("--dark") ? "dark" : ""}"><style>${css}
 @font-face{font-family:"Albert Sans";src:url(data:font/woff2;base64,${font})}
 body{margin:0;background:var(--ground);font:500 24px var(--font-body);color:var(--ink)}
 h1,p,b{position:absolute;margin:0;z-index:1}
 h1{left:6%;top:7%;font-size:36px;letter-spacing:-.04em}
 p{bottom:7%;text-align:center;width:88%;left:6%;text-wrap:balance}
 b{transform:translateY(-50%);font-size:22px}
 </style><h1></h1><p></p><b></b><b></b><b></b></html>`)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.evaluate(
    async ({ title, labels, lines, reduced, portrait }) => {
      document.querySelector("h1").textContent = title
      await document.fonts.load('700 36px "Albert Sans"')
      await document.fonts.ready
      const { T, SVGRenderer } = window.engine,
        w = innerWidth,
        h = innerHeight
      const color = (k) =>
        getComputedStyle(document.documentElement)
          .getPropertyValue("--" + k)
          .trim()
      const scene = new T.Scene(),
        camera = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 1, 2000)
      camera.position.set(380, 300, 720)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()
      const renderer = new SVGRenderer()
      renderer.setSize(w, h)
      renderer.setClearColor(new T.Color(color("ground")), 1)
      document.body.append(renderer.domElement)
      const layers = [...document.querySelectorAll("b")].map((label, i) => {
        const mesh = new T.Mesh(
          new T.BoxGeometry(180, 22, 112),
          Array.from({ length: 6 }, () => new T.MeshBasicMaterial()),
        )
        scene.add(mesh)
        return { mesh, label, i }
      })
      const easing = document.createElement("div").animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 1000,
        easing: color("ease-settle"),
        fill: "both",
      })
      easing.pause()
      window.duration = parseFloat(color("spring-smooth-duration"))
      window.seek = (f) => {
        const step = Math.floor(f / 72)
        easing.currentTime = reduced
          ? 1000
          : Math.min(1000, (((f % 72) / 24) * 1000000) / parseFloat(color("spring-smooth-duration")))
        const t = easing.effect.getComputedTiming().progress
        document.querySelector("p").textContent = lines[step]
        for (const { mesh, label, i } of layers) {
          const active = i === step,
            amount = (active ? t : 0) + (i === step - 1 ? 1 - t : 0)
          mesh.position.y = (1 - i) * (portrait ? 165 : 104)
          mesh.rotation.y = -0.18 * amount
          mesh.scale.setScalar(1 + 0.09 * amount)
          mesh.material.forEach((m, j) =>
            m.color.set(color(active ? (j === 2 ? "accent" : "ink") : j === 2 ? "surface" : "sea")),
          )
          const y = ((1 - mesh.position.clone().project(camera).y) * h) / 2
          label.style.top = y + "px"
          label.style.left = portrait ? "61%" : "56%"
          label.style.color = color(active ? "accent" : "muted")
          label.textContent = (active ? "→ " : "") + labels[i]
        }
        for (const el of document.querySelectorAll("h1,b,p")) {
          const box = el.getBoundingClientRect()
          if (
            box.right > w - 12 ||
            box.left < 12 ||
            box.height > h * 0.15 ||
            el.scrollWidth > el.clientWidth + 1
          )
            throw Error("Shorten title, labels or captions")
        }
        renderer.render(scene, camera)
        renderer.domElement.style.transform = "translateX(-14%)"
      }
    },
    { title, labels, lines, reduced, portrait },
  )
  const duration = await page.evaluate(() => window.duration)
  let last
  for (let f = 0; f < 216; f++) {
    const file = join(dir, f + ".png")
    if (f % 72 === 0 || (!reduced && f % 72 <= Math.ceil((duration * 24) / 1000))) {
      await page.evaluate((f) => window.seek(f), f)
      await page.screenshot({ path: file })
      last = file
    } else copyFileSync(last, file)
  }
  const movie = join(dir, "out.mp4")
  execFileSync(req("@ffmpeg-installer/ffmpeg").path, [
    "-loglevel",
    "error",
    "-framerate",
    "24",
    "-i",
    join(dir, "%d.png"),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    movie,
  ])
  mkdirSync(dirname(output), { recursive: true })
  copyFileSync(movie, output, constants.COPYFILE_EXCL)
  writeFileSync(
    srt,
    lines.map((line, i) => `${i + 1}\n00:00:0${3 * i},000 --> 00:00:0${3 * i + 3},000\n${line}\n`).join("\n"),
    { flag: "wx" },
  )
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
