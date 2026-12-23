import { existsSync, cpSync, mkdirSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { join, dirname } from "node:path"
import { createRequire } from "node:module"
import { build } from "vite"
import react from "@vitejs/plugin-react"
const req = createRequire(import.meta.url)
export const root = fileURLToPath(new URL("./", import.meta.url))
export const runtime = join(root, ".runtime")
// Studio 0.10.63 wraps two actions inside a third button. Give opening
// the composition its own keyboard target alongside Add and Render.
// Fail the build if the pinned component changes instead of patching blindly.
function studioIntegration() {
  return {
    name: "sift-composition-actions",
    enforce: "pre",
    transform(code, id) {
      if (!id.replaceAll("\\", "/").endsWith("/@hyperframes/studio/dist/index.js")) return
      const card =
        /role: "button",\s+tabIndex: 0,\s+draggable: true,\s+"aria-label": `Open composition \${name}`,\s+"aria-pressed": isActive,/
      const name =
        /("span", \{ className: "text-\[11px\] font-medium text-neutral-300 truncate", children: name \})/
      if (!card.test(code) || !name.test(code)) throw Error("Check Studio composition card markup")
      // Give speech-input users a literal match for the displayed speed.
      // Whitespace on both sides of the FX badge separates it from the title and subtitle.
      const rate = '"aria-label": "Playback speed"'
      const badge = 'children: "fx"'
      if (!code.includes(rate) || !code.includes(badge)) throw Error("Check Studio transport markup")
      const audio =
        /onPointerUp: handlePointerUp,\s+role: "button",\s+tabIndex: 0,\s+"aria-label": `\$\{name\}: open, drag to timeline, right-click for actions`,/
      const audioName = /jsx230\(\s+"span",\s+\{\s+className: `text-\[12px\] font-medium truncate /
      const heading = 'jsx234("h3", { className: "text-[12px] font-semibold text-panel-text-1"'
      if (!audio.test(code) || !audioName.test(code) || !code.includes(heading))
        throw Error("Check Studio audio row")
      const field = "jsx260(PreviewValueControl, { decl, value, onCommit: onCommitPreview })"
      const attach = "store.attach(createController(api, options), panels);"
      const save = "writeStudioUiPreferences({ dockLayout: api.toJSON() }"
      if (![field, attach, save].every((fragment) => code.includes(fragment)))
        throw Error("Check Studio panel API")
      // Expose the live Dockview API only on the mounted dock. Keep narrow
      // layouts transient so a phone session cannot replace desktop preferences.
      return (
        code
          .replace(
            field,
            'jsx260("label",{className:"sift-field",children:[jsx260("span",{className:"sr-only",children:decl.label}),' +
              field +
              "]})",
          )
          // Keep the row draggable. Keyboard and assistive clicks on the
          // filename open the asset, pointer gestures already end on pointerup.
          .replace(audio, 'onPointerUp: handlePointerUp, role:"group", "aria-label":name,')
          .replace(
            audioName,
            'jsx230("button",{type:"button",onClick:e=>{if(e.detail===0)activateRow()}, "aria-label":`${name}, open asset`,className: `text-[12px] font-medium truncate ',
          )
          .replace(heading, heading.replace('"h3"', '"h2"'))
          .replace(
            attach,
            attach +
              `if(root){root.siftFocus=id=>{
      api.exitMaximizedGroup();
      if(!id)return;
      createController(api,options).open(id);
      const panel=api.getPanel(id);
      panel?.api.setActive();
      panel?.group.api.maximize();
    };root.dispatchEvent(new Event("sift-ready",{bubbles:true}));}`,
          )
          .replace(save, 'if(!window.matchMedia("(max-width: 999px)").matches) ' + save)
          .replace(rate, '"aria-label": `${playbackRate}x playback speed`')
          .replace(badge, 'children: " fx "')
          .replace(card, 'role:"group", draggable:true, "aria-label":name,')
          .replace(
            name,
            '"button",{type:"button","aria-label":`Open composition ${name}`,"aria-pressed":isActive,className:"text-[11px] font-medium text-neutral-300 truncate",children:name}',
          )
      )
    },
  }
}
export async function buildStudio() {
  const cli = dirname(req.resolve("hyperframes/package.json"))
  const client = dirname(req.resolve("@hyperframes/studio/package.json"))
  const version = (dir) => JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).version
  if (version(cli) !== version(client)) throw Error("Keep the Studio client and CLI versions in sync")
  // Use a private copy of the matching server so its built-in routes, origin checks,
  // file watching, renderer and asset handling remain intact. No node_modules edits.
  const shell = join(runtime, "dist", "studio")
  mkdirSync(runtime, { recursive: true })
  for (const f of ["bin", "dist", "package.json"])
    cpSync(join(cli, f), join(runtime, f), {
      recursive: true,
      filter: (f) => f !== join(cli, "dist", "studio"),
    })
  await build({
    root,
    configFile: false,
    envDir: false,
    publicDir: false,
    plugins: [studioIntegration(), react()],
    define: { "import.meta.env.VITE_HYPERFRAMES_NO_TELEMETRY": JSON.stringify("1") },
    build: {
      outDir: shell,
      emptyOutDir: true,
      license: true,
      reportCompressedSize: false,
      chunkSizeWarningLimit: 6500,
    },
  })
  for (const f of ["icons", "favicon.svg"])
    cpSync(join(cli, "dist", "studio", f), join(shell, f), { recursive: true })
  cpSync(join(root, "../examples/frames/studio.html"), join(shell, "assets/sketchbook.html"))
  if (!existsSync(join(shell, "index.html"))) throw Error("Studio shell missing")
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await buildStudio()
