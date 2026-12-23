import React, { memo, useEffect, useMemo, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import { Button } from "@sift-design/ui/button"
import { Slider } from "@sift-design/ui/slider"
import { NativeSelect } from "@sift-design/ui/native-select"
import { Input } from "@sift-design/ui/input"
import {
  IconMoon,
  IconSun,
  IconRestore,
  IconDice5,
  IconPlayerPlayFilled,
  IconPlayerPauseFilled,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconVolume,
  IconVolumeOff,
  IconDownload,
  IconRepeat,
  IconUpload,
  IconPhotoDown,
  IconWriting,
} from "@tabler/icons-react"
import {
  timeline,
  frameSVG,
  position,
  penSVG,
  accents,
  kinds,
} from "../skills/sift-frames/scripts/composition.mjs"
import { letters } from "../skills/sift-frames/scripts/art.mjs"
import { wave } from "../skills/sift-frames/scripts/score.mjs"
import "./player.css"
type Scene = {
  name: string
  id: string
  kind: string
  theme: string
  palette: string
  density?: number
  frames: number
  seed?: number
  layout?: string
  caption?: string
  transition?: string
}
type Project = { title: string; format: string; fps: number; score: string; scenes: Scene[]; seed: number }
type Track = ReturnType<typeof timeline>
const { doc, library, theme, font, reduced } = JSON.parse(document.querySelector("#project")!.textContent!)
const pad = (v: number) => String(v).padStart(2, "0")
const clock = (f: number, fps: number) =>
  pad(Math.floor(f / fps / 60)) + ":" + pad(Math.floor(f / fps) % 60)
const label = (name: string) => name[0].toUpperCase() + name.slice(1)
const media = matchMedia("(prefers-reduced-motion: reduce)")
function save(name: string, source: string, type: string) {
  const href = URL.createObjectURL(new Blob([source], { type }))
  const a = document.createElement("a")
  a.href = href
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(href), 30000)
}
function Pick({
  name,
  value,
  options,
  onChange,
}: {
  name: string
  value: string
  options: string[]
  onChange: (v: string) => void
}) {
  return (
    <label>
      {name}
      <NativeSelect value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((k) => (
          <option key={k} value={k}>
            {label(k)}
          </option>
        ))}
      </NativeSelect>
    </label>
  )
}
const Thumb = memo(function Thumb({ track, index }: { track: Track; index: number }) {
  const shot = track.shots[index]
  const html = frameSVG(track, shot.start + Math.floor(shot.frames / 2), theme, { prefix: "thumb" + index })
  return <span aria-hidden="true" className="thumb" dangerouslySetInnerHTML={{ __html: html }} />
})
function Player() {
  const [original, setOriginal] = useState<Project>(doc)
  const [project, setProject] = useState<Project>(doc)
  const originals = useRef<Project[]>([doc, ...library])
  const drafts = useRef<Project[]>([doc, ...library])
  const [slot, setSlot] = useState(0)
  function choose(i: number) {
    drafts.current[slot] = project
    seek(0)
    setSlot(i)
    setProject(drafts.current[i])
    setOriginal(originals.current[i])
    fail("")
  }

  const [frame, setFrame] = useState(0),
    [playing, play] = useState(false),
    [loop, repeat] = useState(false),
    [muted, mute] = useState(false)
  const [dark, toggleTheme] = useState(matchMedia("(prefers-color-scheme: dark)").matches)
  const [still, setStill] = useState(reduced || media.matches)
  const [error, fail] = useState("")
  const file = useRef<HTMLInputElement>(null),
    audio = useRef<HTMLAudioElement | null>(null)
  const track = useMemo(() => timeline(project), [project])
  const { total, fps, width, height, shots } = track
  const shot = position(track, frame)
  const index = shot.index
  const type = letters.includes(shot.kind)
  const custom = shot.kind === "canvas"
  const sceneFrame = (s: typeof shot) =>
    s.transition === "cut" || still ? s.start : s.start + Math.ceil(theme.travel * fps)
  const startFrame = useRef(0)
  const score = useRef<Track | null>(null)
  const safeName = shot.id + "-" + frame
  const hasAudio = track.score === "bells"
  const image = useMemo(() => frameSVG(track, frame, theme, { reduced: still }), [track, frame, still])
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark)
  }, [dark])
  useEffect(() => {
    document.title = track.title + " · Sift Frames"
  }, [track.title])
  useEffect(() => {
    const reduce = () => setStill(reduced || media.matches)
    media.addEventListener("change", reduce)
    return () => media.removeEventListener("change", reduce)
  }, [])
  function seek(f: number) {
    audio.current?.pause()
    play(false)
    setFrame(Math.max(0, Math.min(f, total - 1)))
  }
  function toggle() {
    if (playing) {
      seek(frame)
      return
    }
    const start = frame === total - 1 ? 0 : frame
    startFrame.current = start
    setFrame(start)
    if (hasAudio) {
      if (score.current !== track) {
        if (audio.current) URL.revokeObjectURL(audio.current.src)
        const wav = wave(track)
        audio.current = new Audio(URL.createObjectURL(new Blob([wav], { type: "audio/wav" })))
        score.current = track
      }
      const sound = audio.current!
      sound.currentTime = start / fps
      sound.muted = muted
      sound.loop = loop
      sound.play().catch((e) => {
        if (e.name !== "AbortError") {
          play(false)
          fail("Audio could not start in this browser.")
        }
      })
    }
    play(true)
  }
  useEffect(() => {
    if (audio.current) {
      audio.current.loop = loop
      audio.current.muted = muted
    }
  }, [loop, muted])
  const looping = useRef(loop)
  looping.current = loop
  useEffect(() => {
    if (!playing) return
    const start = performance.now()
    let id = 0
    function tick() {
      const sound = hasAudio ? audio.current : null
      const now = sound ? sound.currentTime : (performance.now() - start) / 1000 + startFrame.current / fps
      const f = Math.floor(now * fps)
      if (!looping.current && (f >= total || sound?.ended)) {
        setFrame(total - 1)
        play(false)
        return
      }
      setFrame(f % total)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing, track, fps, total, hasAudio])
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.target !== document.body || e.altKey || e.metaKey || e.ctrlKey) return
      if (e.code === "Space") toggle()
      else if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        seek(frame + (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? fps : 1))
      else return
      e.preventDefault()
    }
    document.addEventListener("keydown", keys)
    return () => document.removeEventListener("keydown", keys)
  })
  function patch(change: Partial<Scene>) {
    // A change made during a transition should be visible immediately.
    update({ ...project.scenes[index], ...change })
  }
  function update(scene: Scene) {
    const next = { ...project, scenes: project.scenes.map((s, i) => (i === index ? scene : s)) }
    try {
      const newShot = timeline(next).shots[index]
      seek(Math.min(newShot.end - 1, Math.max(frame, sceneFrame(newShot))))
      setProject(next)
      fail("")
    } catch (e) {
      fail(e instanceof Error ? e.message : "Invalid scene.")
    }
  }
  async function open(input: HTMLInputElement) {
    const chosen = input.files?.[0]
    if (!chosen) return
    try {
      if (chosen.size > 1024 * 1024) throw Error("Choose a JSON document under 1 MB.")
      const next = JSON.parse(await chosen.text())
      timeline(next)
      originals.current.push(next)
      drafts.current.push(next)
      choose(originals.current.length - 1)
    } catch (e) {
      fail(e instanceof Error ? e.message : "Cannot read this file.")
    } finally {
      input.value = ""
    }
  }
  const download = () => save("frames.json", JSON.stringify(project, null, 2) + "\n", "application/json")
  return (
    <>
      <header>
        <div className="bar">
          <div className="brand">
            <svg
              aria-hidden="true"
              width="28"
              height="28"
              viewBox="-16 -16 32 32"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              {Array.from({ length: 7 }, (_, i) => (
                <ellipse key={i} rx="6" ry="14" transform={"rotate(" + (i * 180) / 7 + ")"} />
              ))}
            </svg>
            Sift Frames
          </div>
          <div className="tools">
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label={dark ? "Use light theme" : "Use dark theme"}
              title="Switch interface theme"
              onClick={() => toggleTheme(!dark)}
            >
              {dark ? <IconSun /> : <IconMoon />}
            </Button>
            <input
              ref={file}
              type="file"
              hidden
              accept=".json"
              aria-label="Project file"
              onChange={(e) => open(e.currentTarget)}
            />
            <Button variant="ghost" onClick={() => file.current?.click()} aria-label="Open project">
              <IconUpload />
              <span className="long">Open</span>
            </Button>
            <Button onClick={download} aria-label="Save project">
              <IconDownload />
              <span>
                Save<span className="long"> project</span>
              </span>
            </Button>
          </div>
        </div>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        <div className="heading">
          <h1>{project.title}</h1>
          {originals.current.length > 1 && (
            <NativeSelect
              aria-label="Project"
              value=""
              onChange={(e) => choose(Number(e.currentTarget.value))}
            >
              <option value="" disabled>
                Switch project
              </option>
              {originals.current.map((d, i) => (
                <option key={i} value={i}>
                  {d.title}
                </option>
              ))}
            </NativeSelect>
          )}
          <span className="meta">
            {width} × {height} · {fps} fps · {clock(total, fps)}
          </span>
        </div>
        <div className="workspace">
          <section aria-label="Preview" className="preview">
            <div className="screen">
              <div
                className="stage"
                role="img"
                aria-label={shot.name + " · " + shot.kind + (shot.caption ? " · " + shot.caption : "")}
                dangerouslySetInnerHTML={{ __html: image }}
              />
              {shot.caption && (
                <p
                  className="mobile-caption"
                  style={{ background: theme[shot.theme].ground, color: theme[shot.theme].ink }}
                >
                  {shot.caption}
                </p>
              )}
            </div>
            <div className="transport">
              <Button
                variant="ghost"
                size="icon-lg"
                disabled={!index}
                aria-label="Previous scene"
                onClick={() => seek(sceneFrame(shots[index - 1]))}
              >
                <IconPlayerSkipBack />
              </Button>
              <Button size="icon-lg" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
                {playing ? <IconPlayerPauseFilled /> : <IconPlayerPlayFilled />}
              </Button>
              <Button
                variant="ghost"
                size="icon-lg"
                disabled={index === shots.length - 1}
                aria-label="Next scene"
                onClick={() => seek(sceneFrame(shots[index + 1]))}
              >
                <IconPlayerSkipForward />
              </Button>
              <span className="time">
                {clock(frame, fps)}
                <span>:{pad(frame % fps)}</span>
              </span>
              <Slider
                aria-label="Frame"
                min={0}
                max={total - 1}
                value={[frame]}
                onValueChange={([f]) => seek(f)}
              />
              <Button
                variant="ghost"
                size="icon-lg"
                aria-label="Loop film"
                aria-pressed={loop}
                onClick={() => repeat(!loop)}
              >
                <IconRepeat />
              </Button>
              {hasAudio && (
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={muted ? "Unmute" : "Mute"}
                  onClick={() => mute(!muted)}
                >
                  {muted ? <IconVolumeOff /> : <IconVolume />}
                </Button>
              )}
            </div>
            {still && <p className="meta">Reduced motion · one still per scene</p>}
          </section>
          <nav aria-label="Scenes">
            {shots.map((s, i) => (
              <button
                key={s.id}
                aria-current={i === index ? "step" : undefined}
                onClick={() => seek(sceneFrame(s))}
              >
                <Thumb track={track} index={i} />
                <span className="shot-name">
                  <span>{s.name}</span>
                  <span>{clock(s.start, fps)}</span>
                </span>
              </button>
            ))}
          </nav>
          <section aria-label="Scene settings" className="inspector">
            <div className="inspector-title">
              <h2>{shot.name}</h2>
              <Button
                variant="ghost"
                size="icon"
                title="Reset this scene"
                aria-label="Reset scene"
                onClick={() => update(original.scenes[index])}
              >
                <IconRestore />
              </Button>
            </div>
            <div className="pairs">
              {!custom && (
                <Pick
                  name="Pattern"
                  value={shot.kind}
                  options={type ? letters : kinds.filter((k) => !letters.includes(k) && k !== "canvas")}
                  onChange={(kind) => patch({ kind })}
                />
              )}
              <Pick
                name="Palette"
                value={shot.palette}
                options={accents}
                onChange={(palette) => patch({ palette })}
              />
              <Pick
                name="Paper"
                value={shot.theme}
                options={["light", "dark"]}
                onChange={(theme) => patch({ theme })}
              />
              {custom ? null : !type ? (
                <Pick
                  name="Layout"
                  value={shot.layout}
                  options={["full", "plate"]}
                  onChange={(layout) => patch({ layout })}
                />
              ) : (
                <label>
                  Text
                  <Input
                    key={shot.id + shot.name}
                    defaultValue={shot.name}
                    maxLength={12}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur()
                    }}
                    onBlur={(e) => {
                      const name = e.target.value.trim()
                      if (name && name !== shot.name) patch({ name })
                      else e.target.value = shot.name
                    }}
                  />
                </label>
              )}
            </div>
            {!custom && !type && (
              <>
                <div className="seed">
                  <label>
                    Seed
                    <Input
                      type="number"
                      min={0}
                      max={999999}
                      value={shot.seed}
                      onChange={(e) => {
                        const seed = Number(e.target.value)
                        if (Number.isInteger(seed) && seed >= 0 && seed <= 999999) patch({ seed })
                      }}
                    />
                  </label>
                  <Button
                    size="icon"
                    variant="outline"
                    title="Vary this scene"
                    aria-label="New seed"
                    onClick={() => patch({ seed: (shot.seed + 7919) % 1000000 })}
                  >
                    <IconDice5 />
                  </Button>
                </div>
                <div className="density">
                  <div>
                    Density <span>{shot.density}</span>
                  </div>
                  <Slider
                    aria-label="Density"
                    value={[shot.density]}
                    min={32}
                    max={160}
                    onValueChange={([density]) => patch({ density })}
                  />
                </div>
              </>
            )}
            <details key={slot + ":" + shot.id}>
              <summary>Timing and caption</summary>
              <form
                key={[shot.frames, shot.caption, shot.transition].join("-")}
                onSubmit={(e) => {
                  e.preventDefault()
                  const values = new FormData(e.currentTarget)
                  const caption = String(values.get("caption")).trim()
                  const scene = {
                    ...project.scenes[index],
                    frames: Number(values.get("frames")),
                    transition: String(values.get("transition") ?? "cut"),
                  }
                  if (caption) scene.caption = caption
                  else delete scene.caption
                  update(scene)
                }}
              >
                <div className="pairs">
                  <label>
                    Frames
                    <Input
                      name="frames"
                      type="number"
                      min={fps}
                      max={fps * 60}
                      required
                      defaultValue={shot.frames}
                    />
                  </label>
                  <label>
                    Entrance
                    <NativeSelect name="transition" defaultValue={shot.transition} disabled={index === 0}>
                      {["cut", "iris", "dissolve", "wipe"].map((k) => (
                        <option key={k} value={k}>
                          {label(k)}
                        </option>
                      ))}
                    </NativeSelect>
                  </label>
                </div>
                <label>
                  Caption
                  <Input
                    name="caption"
                    defaultValue={shot.caption ?? ""}
                    maxLength={track.format === "portrait" ? 38 : 62}
                  />
                </label>
                <Button type="submit">Apply timing and caption</Button>
              </form>
            </details>
            <div className="exports">
              <Button
                variant="outline"
                title="Save current frame as SVG"
                onClick={() =>
                  save(
                    safeName + ".svg",
                    frameSVG(track, frame, theme, { font, reduced: still }),
                    "image/svg+xml",
                  )
                }
              >
                <IconPhotoDown />
                Frame SVG
              </Button>
              {!custom && !type && (
                <Button
                  variant="outline"
                  title="A4 paths, without type or fills"
                  onClick={() =>
                    save(safeName + "-pen.svg", penSVG(track, still ? shot.start : frame), "image/svg+xml")
                  }
                >
                  <IconWriting />
                  Pen SVG
                </Button>
              )}
            </div>
          </section>
        </div>
      </main>
    </>
  )
}
createRoot(document.getElementById("root")!).render(<Player />)
