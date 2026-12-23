import { useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import {
  IconArrowLeft,
  IconArrowRight,
  IconMoon,
  IconSun,
  IconPrinter,
  IconSearch,
  IconBook2,
  IconList,
  IconChevronRight,
} from "@tabler/icons-react"
import { Button } from "@sift-design/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@sift-design/ui/dialog"
import { Input } from "@sift-design/ui/input"
import { SiblingTransition } from "@sift-design/ui/page-transition"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@sift-design/ui/collapsible"
import { initTheme, applyTheme } from "@sift-design/ui/lib/theme"
import type { Doc } from "./schema"
import { Copy, Format } from "./shared"
import { Content } from "./Blocks"
import "./style.css"

declare global {
  interface Window {
    siftPrint?: boolean
    siftScene?: number
  }
}
const root = document.documentElement
try {
  initTheme()
} catch {
  applyTheme("system")
}
function Theme() {
  const [dark, toggle] = useState(root.classList.contains("dark"))
  useEffect(() => {
    const observer = new MutationObserver(() => toggle(root.classList.contains("dark")))
    observer.observe(root, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={dark ? "Use light theme" : "Use dark theme"}
      title={dark ? "Light theme" : "Dark theme"}
      onClick={() => applyTheme(dark ? "light" : "dark")}
    >
      {dark ? <IconSun /> : <IconMoon />}
    </Button>
  )
}

function matchText(value: unknown): string {
  if (Array.isArray(value)) return value.map(matchText).join(" ")
  if (value && typeof value === "object")
    return Object.entries(value)
      .filter(([k]) => k !== "data")
      .map(([, v]) => matchText(v))
      .join(" ")
  return String(value)
}

function Contents({ doc, links }: { doc: Doc; links: string[] }) {
  const [open, set] = useState(false),
    [q, query] = useState("")
  const needle = q.trim().toLowerCase()
  const results = doc.chapters.flatMap((c, i) => {
    if (!needle || matchText([c.title, c.summary]).toLowerCase().includes(needle))
      return [{ href: links[i], title: c.title }]
    if (doc.mode !== "docs")
      return matchText(c).toLowerCase().includes(needle) ? [{ href: links[i], title: c.title }] : []
    return c.blocks.flatMap((b, j) =>
      matchText(b).toLowerCase().includes(needle)
        ? [{ href: links[i] + "/" + (j + 1), title: c.title + " · " + b.title }]
        : [],
    )
  })
  return (
    <Dialog open={open} onOpenChange={set}>
      <DialogTrigger asChild>
        <Button variant="ghost">
          <IconSearch />
          Contents
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Contents</DialogTitle>
        <DialogDescription>Search headings and text in this document.</DialogDescription>
        <label>
          Search
          <Input value={q} type="search" onChange={(e) => query(e.target.value)} />
        </label>
        <div className="results">
          {results.map(({ title, href }) => (
            <a key={href} href={href} onClick={() => set(false)}>
              {title}
              <IconChevronRight />
            </a>
          ))}
          {!results.length && <div role="status">No chapters found. Try a shorter term.</div>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function PrintFront({ doc, links }: { doc: Doc; links: string[] }) {
  const figures = doc.chapters.reduce((n, c) => n + c.blocks.length, 0)
  return (
    <section className="print-front" aria-label="Contents">
      <p className="print-front-kicker">Sift Visual Explainer</p>
      <h1>{doc.title}</h1>
      {doc.summary && <p className="print-front-summary">{doc.summary}</p>}
      <p className="print-front-meta">
        {doc.chapters.length} {doc.chapters.length === 1 ? "chapter" : "chapters"} · {figures}{" "}
        {figures === 1 ? "figure" : "figures"}
      </p>
      <div className="print-toc">
        <h2>Contents</h2>
        <ol>
          {doc.chapters.map((c, i) => (
            <li key={i}>
              <a href={links[i]}>
                <span className="print-toc-number">{String(i + 1).padStart(2, "0")}</span>
                <span className="print-toc-copy">
                  <strong>{c.title}</strong>
                  {c.summary && <small>{c.summary}</small>}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Chapter({
  chapter,
  source,
  id,
  outline,
}: {
  chapter: Doc["chapters"][number]
  source: boolean
  id: string
  outline: boolean
}) {
  return (
    <section id={id} className="chapter" tabIndex={-1}>
      <h2>{chapter.title}</h2>
      {chapter.summary && <p className="summary">{chapter.summary}</p>}
      {outline && chapter.blocks.length > 1 && (
        <nav className="outline-links" aria-label="On this page">
          {chapter.blocks.map((b, i) => (
            <a key={i} href={"#" + id + "/" + (i + 1)}>
              {b.title}
            </a>
          ))}
        </nav>
      )}
      {chapter.blocks.map((b, i) => (
        <figure key={i} data-type={b.type} id={id + "/" + (i + 1)} tabIndex={-1}>
          <h3>{b.title}</h3>
          <Content b={b} />
          {(b.caption || b.source || b.at) && (
            <figcaption>
              {b.caption}
              {b.source && <span>{b.source}</span>}
              {b.at && <code>{b.at}</code>}
            </figcaption>
          )}
          {source && (
            <Collapsible className="source interactive">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm">
                  <IconList />
                  {b.type} · View JSON
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <Copy text={JSON.stringify(b, null, 2)} />
                <pre tabIndex={0}>{JSON.stringify(b, null, 2)}</pre>
              </CollapsibleContent>
            </Collapsible>
          )}
        </figure>
      ))}
    </section>
  )
}
function App({ doc, gallery }: { doc: Doc; gallery: boolean }) {
  const { chapters, mode } = doc
  const ids = chapters.map((c, i) => c.id ?? "chapter-" + (i + 1)),
    links = ids.map((id) => "#" + id)
  const [print, setPrint] = useState(!!window.siftPrint)
  const scene = window.siftScene
  const page = () => Math.max(0, links.indexOf(location.hash.split("/")[0]))
  const [[index, direction], go] = useState<[number, 1 | -1]>([page(), 1])
  const paged = mode === "docs" || mode === "deck"
  useEffect(() => {
    const before = () => flushSync(() => setPrint(true)),
      after = () => setPrint(!!window.siftPrint)
    const move = () => {
      if (location.hash === "#main") return
      const next = page()
      if (paged) {
        if (next !== index || !location.hash.includes("/")) window.scrollTo(0, 0)
        go(([old]) => (old === next ? [old, 1] : [next, next > old ? 1 : -1]))
        if (next === index && location.hash.includes("/"))
          requestAnimationFrame(() => {
            const target = document.getElementById(location.hash.slice(1))
            target?.focus({ preventScroll: true })
            target?.scrollIntoView()
          })
      } else document.getElementById(ids[next])?.scrollIntoView()
    }
    const keys = (e: KeyboardEvent) => {
      if (
        mode !== "deck" ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.defaultPrevented ||
        document.querySelector('[role="dialog"]') ||
        (e.target as Element)?.closest(
          "input,button,select,textarea,a,[role=slider],[role=tablist],[role=region]",
        )
      )
        return
      const target = e.key === "ArrowRight" ? index + 1 : e.key === "ArrowLeft" ? index - 1 : -1
      if (links[target]) {
        e.preventDefault()
        location.hash = links[target]
      }
    }
    window.addEventListener("hashchange", move)
    window.addEventListener("keydown", keys)
    window.addEventListener("beforeprint", before)
    window.addEventListener("afterprint", after)
    if (location.hash && (!paged || location.hash.includes("/"))) move()
    return () => {
      window.removeEventListener("hashchange", move)
      window.removeEventListener("keydown", keys)
      window.removeEventListener("beforeprint", before)
      window.removeEventListener("afterprint", after)
    }
  }, [index])
  const chapter = (i: number) => (
    <Chapter
      key={i}
      chapter={chapters[i]}
      id={ids[i]}
      source={gallery && !print}
      outline={mode === "docs" && !print && scene === undefined}
    />
  )
  if (scene !== undefined)
    return (
      <Format.Provider value="video">
        <main className="video">
          <div className="frame">
            <div className="scene-name">
              {doc.title}
              <span>
                {scene + 1} / {chapters.length}
              </span>
            </div>
            {chapter(scene)}
          </div>
          <div className="subtitles">
            {chapters[scene].narration ?? chapters[scene].summary ?? chapters[scene].title}
          </div>
        </main>
      </Format.Provider>
    )
  return (
    <Format.Provider value={print ? "print" : null}>
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById("main")?.focus()
        }}
        className="skip"
      >
        Skip to content
      </a>
      <header className="interactive">
        <div className="wrap">
          <div className="brand">
            <IconBook2 />
            {mode === "docs" ? "Documentation" : mode === "deck" ? "Slides" : "Visual guide"}
          </div>
          <div className="flex items-center gap-1">
            <Contents doc={doc} links={links} />
            <Button
              variant="ghost"
              size="icon"
              title="Print or save as PDF"
              aria-label="Print or save as PDF"
              onClick={() => window.print()}
            >
              <IconPrinter />
            </Button>
            <Theme />
          </div>
        </div>
      </header>
      <main
        id="main"
        className={"wrap " + mode + (print && mode !== "deck" ? " has-print-front" : "")}
        tabIndex={-1}
      >
        {print && mode !== "deck" && <PrintFront doc={doc} links={links} />}
        <h1>{doc.title}</h1>
        {doc.summary && <p className="lede">{doc.summary}</p>}
        {paged && !print ? (
          <>
            <nav className="pager" aria-label="Chapters">
              {index > 0 ? (
                <Button variant="outline" asChild>
                  <a href={links[index - 1]}>
                    <IconArrowLeft />
                    Previous
                  </a>
                </Button>
              ) : (
                <span />
              )}
              <span className="number" aria-live="polite">
                {index + 1} / {chapters.length}
              </span>
              {index < chapters.length - 1 ? (
                <Button asChild>
                  <a href={links[index + 1]}>
                    Next
                    <IconArrowRight />
                  </a>
                </Button>
              ) : (
                <Button variant="outline" asChild>
                  <a href={links[0]}>First page</a>
                </Button>
              )}
            </nav>
            <SiblingTransition pageKey={ids[index]} direction={direction} pageClassName="bg-transparent">
              {chapter(index)}
            </SiblingTransition>
            {mode === "docs" && chapters.length > 1 && (
              <nav className="neighbors" aria-label="Adjacent chapters">
                {index > 0 ? (
                  <a href={links[index - 1]}>
                    <IconArrowLeft />
                    {chapters[index - 1].title}
                  </a>
                ) : (
                  <span />
                )}
                {index < chapters.length - 1 && (
                  <a href={links[index + 1]}>
                    {chapters[index + 1].title}
                    <IconArrowRight />
                  </a>
                )}
              </nav>
            )}
          </>
        ) : (
          chapters.map((_, i) => chapter(i))
        )}
      </main>
      <footer className="wrap">
        Based on <a href="https://github.com/nicobailon/visual-explainer">Nico Bailon’s Visual Explainer</a> ·
        Built with <a href="https://github.com/akstspace/sift-design">Sift Design</a>
      </footer>
    </Format.Provider>
  )
}
export function mount(doc: Doc, gallery = false) {
  document.title = doc.title
  root.lang = doc.lang ?? "en"
  createRoot(document.getElementById("root")!).render(<App doc={doc} gallery={gallery} />)
}
