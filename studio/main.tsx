import { useLayoutEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { StudioApp } from "@hyperframes/studio"
import "@hyperframes/studio/styles.css"
import "./studio.css"
import { adaptEditor } from "./accessibility"

type Dock = HTMLElement & { siftFocus?: (id: string) => void }
function focusPanel(id: string) {
  const dock = document.querySelector<Dock>("#desk .hf-dock")
  const work = document.getElementById("workspace")!
  work.classList.toggle("one-panel", !!id)
  dock?.siftFocus?.(id)
  work.scrollTo(0, 0)
}
function SiftStudio() {
  useLayoutEffect(() => {
    const narrow = matchMedia("(max-width: 999px)")
    const resize = () => focusPanel(narrow.matches ? "preview" : "")
    const init = () => {
      if (narrow.matches) requestAnimationFrame(resize)
    }
    narrow.addEventListener("change", resize)
    document.addEventListener("sift-ready", init)
    init()
    return () => {
      narrow.removeEventListener("change", resize)
      document.removeEventListener("sift-ready", init)
    }
  }, [])
  useLayoutEffect(() => adaptEditor(document.getElementById("desk")!), [])
  const [dark, toggle] = useState(() => localStorage.getItem("sift-studio-theme") === "dark")
  useLayoutEffect(() => {
    const html = document.documentElement
    if (dark) delete html.dataset.theme
    else html.dataset.theme = "paper"
    html.classList.toggle("dark", dark)
    localStorage.setItem("sift-studio-theme", dark ? "dark" : "light")
  }, [dark])
  return (
    <>
      <header id="sift-bar">
        <h1>
          <svg
            aria-hidden="true"
            viewBox="-16 -16 32 32"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            {Array.from({ length: 7 }, (_, i) => (
              <ellipse key={i} rx="6" ry="14" transform={"rotate(" + (i * 180) / 7 + ")"} />
            ))}
          </svg>
          Sift Frames Studio
        </h1>
        <a href="/assets/sketchbook.html" target="_blank" rel="noreferrer">
          Sketchbook
        </a>
        <button
          type="button"
          onClick={() => toggle(!dark)}
          aria-label={dark ? "Use light theme" : "Use dark theme"}
        >
          {dark ? "Light" : "Dark"}
        </button>
      </header>
      <nav aria-label="Focus a panel" id="sift-panels">
        {Object.entries({
          preview: "Preview",
          timeline: "Timeline",
          assets: "Assets",
          variables: "Variables",
          "": "All",
        }).map(([key, name]) => (
          <button key={key} type="button" onClick={() => focusPanel(key)}>
            {name}
          </button>
        ))}
      </nav>
      <main id="workspace" aria-label="HyperFrames editor">
        <div id="desk">
          <StudioApp />
        </div>
      </main>
    </>
  )
}
createRoot(document.getElementById("root")!).render(<SiftStudio />)
