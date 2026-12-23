import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { gunzipSync } from "node:zlib"
import { timeline } from "../skills/sift-frames/scripts/composition.mjs"
import { wave } from "../skills/sift-frames/scripts/score.mjs"
const asset = (name) =>
  gunzipSync(
    readFileSync(new URL("../skills/sift-frames/assets/" + name + ".gz", import.meta.url)),
  ).toString()
const text = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
const json = (value) => JSON.stringify(value, null, 2).replaceAll("<", "\\u003c")
// Import into a fresh native project. After this, Studio owns the editable HTML.
export function createProject(file, dir) {
  const doc = JSON.parse(readFileSync(file, "utf8"))
  const t = timeline(doc)
  const { theme, font } = JSON.parse(asset("theme.json"))
  const variables = []
  const clips = []
  for (const s of t.shots) {
    const times = `data-start="${s.start / t.fps}" data-duration="${s.frames / t.fps}"`
    const name = text(s.name)
    variables.push({ id: "title_" + s.index, label: s.name + " · Title", type: "string", default: s.name })
    clips.push(
      `<div id="scene-${s.id}" class="clip scene" ${times} data-track-index="0" data-track-kind="graphics" data-label="${name}" data-shot="${s.index}"></div>`,
    )
    if (s.caption) {
      variables.push({
        id: "caption_" + s.index,
        label: s.name + " · Caption",
        type: "string",
        default: s.caption,
      })
      const size = Math.min(t.width < t.height ? 54 : 55, (t.width * 0.83) / (s.caption.length * 0.49))
      clips.push(
        `<div id="subtitle-${s.id}" class="clip subtitle" ${times} data-track-index="1" data-track-kind="captions" data-label="${name} caption" style="color:${theme[s.theme].ink};font-size:${size}px"><span data-var-text="caption_${s.index}">${text(s.caption)}</span></div>`,
      )
    }
  }
  if (t.score === "bells")
    clips.push(
      `<audio id="music" class="clip" data-label="Sift bells" data-start="0" data-duration="${t.total / t.fps}" data-track-index="2" src="score.wav"></audio>`,
    )
  const html = `<!doctype html>
<html lang="en" data-composition-variables="${text(JSON.stringify(variables))}">
<head>
<meta charset="utf-8"><title>${text(t.title)}</title>
<link rel="stylesheet" href="type.css">
<style>
body { margin:0; background:${theme.dark.ground}; font-family:"Albert Sans",sans-serif }
#root { width:${t.width}px;height:${t.height}px;position:relative;overflow:hidden }
.scene,.scene svg { position:absolute;inset:0;width:100%;height:100% }
.subtitle { position:absolute;inset:85% 8% 3%;display:grid;place-items:center;text-align:center;font-weight:550;line-height:1.1;z-index:2 }
</style></head>
<body>
<div id="root" data-no-timeline data-composition-id="main" data-fps="${t.fps}" data-start="0" data-duration="${t.total / t.fps}" data-width="${t.width}" data-height="${t.height}">
${clips.join("\n")}
</div>
<script src="sift.js"></script>
<script>
const project = ${json(doc)};
const sheet = SiftFrame.timeline(project);
const theme = ${json(theme)};
const vars = window.__hyperframes?.getVariables?.() || {};
for (const shot of sheet.shots) shot.name = String(vars["title_"+shot.index] || shot.name);
function paint(time) {
 for (const el of document.querySelectorAll(".scene[data-shot]")) {
  const s = sheet.shots[Number(el.dataset.shot)];
  const relative = (time - Number(el.dataset.start)) / Number(el.dataset.duration);
  if (relative < 0 || relative >= 1) continue;
  const f = s.start + Math.min(s.frames-1, Math.floor(relative*s.frames + 1e-6));
  const host = el;
  if (host.dataset.frame === String(f)) continue;
  host.dataset.frame = String(f);
  host.innerHTML = SiftFrame.frameSVG(sheet, f, theme, {prefix:"sift"+s.index});
  if (s.caption) host.querySelector("svg > text:last-child")?.remove();
 }
}
window.addEventListener("hf-seek", e => paint(e.detail.time));
paint(0);
</script>
</body>
</html>`
  mkdirSync(dir)
  const write = (name, data) => writeFileSync(join(dir, name), data, { flag: "wx" })
  write("sift.js", asset("core.js"))
  write("type.css", font)
  if (t.score === "bells") write("score.wav", wave(t))
  write("index.html", html)
}
