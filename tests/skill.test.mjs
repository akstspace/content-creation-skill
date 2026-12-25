import { test, after } from "node:test"
import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from "node:fs"
import { tmpdir } from "node:os"
import { resolve, join } from "node:path"
import { pathToFileURL } from "node:url"
import {
  documentFrom,
  html,
  types,
  browserPage,
  ready,
} from "../skills/content-creation-skill/scripts/runtime.mjs"
import { plan } from "../skills/sift-video-explainer/scripts/voice.mjs"
import { createRequire } from "node:module"
const require = createRequire(import.meta.url)
const temp = mkdtempSync(join(tmpdir(), "sift-test-"))
after(() => rmSync(temp, { recursive: true, force: true }))
const visual = resolve("skills/content-creation-skill"),
  video = resolve("skills/sift-video-explainer")
const src = visual + "/examples/cache.json",
  render = visual + "/scripts/render.mjs",
  movie = video + "/scripts/video.mjs"
function cli(...args) {
  return execFileSync(process.execPath, args, { encoding: "utf8", stdio: "pipe" })
}
function fixture(name, block) {
  const path = join(temp, name + ".json")
  writeFileSync(
    path,
    JSON.stringify({
      title: name,
      chapters: [{ title: "Example", blocks: [{ title: "Subject", ...block }] }],
    }),
  )
  return path
}
test("every component has one validated worked example", () => {
  const blocks = documentFrom(visual + "/examples/catalog.json").chapters.flatMap((c) => c.blocks)
  assert.deepEqual(blocks.map((b) => b.type).sort(), [...types].sort())
  assert.equal(JSON.parse(cli(render, "--example", "architecture")).nodes.length, 4)
  assert.deepEqual(
    documentFrom(video + "/examples/catalog.json").chapters.flatMap((c) => c.blocks),
    blocks,
  )
})
test("rejects inconsistent data and unsupported markup before writing", () => {
  for (const b of [
    { type: "line", series: ["A"], unit: "ms", rows: [["X", []]] },
    { type: "flow", nodes: [{ label: "A" }], edges: [["A", "to", "B"]] },
    { type: "quiz", options: ["A", "B"], answer: 3, explanation: "A" },
    { type: "links", items: [["bad", "javascript:alert(1)"]] },
    { type: "html", body: "<b>Bad</b>" },
    { type: "bars", items: [["A", 2]], unit: "visits", unknown: 4 },
    {
      type: "state-machine",
      nodes: [{ label: "A" }, { label: "B" }],
      edges: [["A", "to", "B"]],
      replay: [
        [1, "go"],
        [1, "go"],
      ],
    },
  ]) {
    const dest = join(temp, b.type + ".html")
    assert.throws(() => cli(render, fixture(b.type, b), dest))
    assert.ok(!existsSync(dest))
  }
})
test("file and line references use the original Visual Explainer reader", () => {
  writeFileSync(join(temp, "sample.ts"), "one\ntwo")
  const doc = (at) => documentFrom(fixture("cite", { type: "text", body: "Read", at }), temp)
  assert.equal(doc("sample.ts:2").chapters.length, 1)
  assert.throws(() => doc("sample.ts:3"), /line/)
  assert.throws(() => doc("missing.ts:1"), /not found/)
})
test("standalone HTML escapes closing tags and does not contact the network", async () => {
  const value = "</script><script>window.leak=true</script> $&"
  const dest = join(temp, "guide.html")
  cli(render, fixture("safe", { type: "text", body: value }), dest)
  assert.throws(() => cli(render, src, dest))
  const { browser, page } = await browserPage()
  try {
    const requests = []
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) requests.push(r.url())
    })
    await page.goto(pathToFileURL(dest).href)
    await ready(page)
    assert.equal(await page.locator(".prose").textContent(), value)
    assert.equal(await page.evaluate(() => window.leak), undefined)
    assert.deepEqual(requests, [])
    assert.ok(await page.evaluate(() => document.fonts.check('14px "Albert Sans"')))
  } finally {
    await browser.close()
  }
})
test("sequence diagrams draw lifelines and align arrows to actor centres", async () => {
  const { browser, page } = await browserPage({ viewport: { width: 1280, height: 900 } })
  try {
    await page.setContent(html(documentFrom(src)))
    await ready(page)
    const result = await page.evaluate(() => {
      const lanes = document.querySelector('[data-type="sequence"] .lanes')
      const actors = [...lanes.querySelectorAll(":scope > strong")]
      const lifelines = [...lanes.querySelectorAll(":scope > .lifeline")]
      const center = (element) => {
        const rect = element.getBoundingClientRect()
        return rect.left + rect.width / 2
      }
      const xs = actors.map(center)
      const near = (value) => xs.some((x) => Math.abs(x - value) <= 1.5)
      const firstMessageTop = Math.min(
        ...[...lanes.querySelectorAll(".message")].map((element) => element.getBoundingClientRect().top),
      )
      const wires = [...lanes.querySelectorAll(".wire")]
      return {
        actorCount: actors.length,
        lifeCount: lifelines.length,
        actorsOnTop: actors.every((element) => element.getBoundingClientRect().top < firstMessageTop),
        lifelinesAligned: lifelines.every((element, i) => {
          const rect = element.getBoundingClientRect()
          return (
            Math.abs(center(element) - xs[i]) <= 1.5 &&
            rect.height > 100 &&
            rect.width >= 1 &&
            getComputedStyle(element).backgroundColor !== "rgba(0, 0, 0, 0)"
          )
        }),
        wiresVisible: wires.every((element) => {
          const rect = element.getBoundingClientRect()
          return (
            rect.width > 20 &&
            rect.height >= 1.5 &&
            getComputedStyle(element).backgroundColor !== "rgba(0, 0, 0, 0)"
          )
        }),
        wiresAligned: wires.every((element) => {
          const rect = element.getBoundingClientRect()
          return near(rect.left) && near(rect.right)
        }),
      }
    })
    assert.deepEqual(result, {
      actorCount: 4,
      lifeCount: 4,
      actorsOnTop: true,
      lifelinesAligned: true,
      wiresVisible: true,
      wiresAligned: true,
    })
  } finally {
    await browser.close()
  }
})
test("PDF contains selectable text, replay steps and all slide headings", async () => {
  const dest = join(temp, "all.pdf")
  const file = visual + "/examples/deck.json"
  cli(render, file, dest)
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs")
  const task = pdf.getDocument({ data: new Uint8Array(readFileSync(dest)), verbosity: 0 })
  const doc = await task.promise
  let text = ""
  for (let i = 1; i <= doc.numPages; i++)
    text += (await (await doc.getPage(i)).getTextContent()).items.map((s) => s.str).join(" ")
  for (const c of documentFrom(file).chapters)
    assert.ok(text.replace(/\s/g, "").includes(c.title.replace(/\s/g, "")), c.title)
  assert.match(text, /visitor opens/)
  assert.ok(doc.numPages >= 3)
  await task.destroy()
})
test("PDF is a paginated report with print margins, page numbers and static charts", async () => {
  const dest = join(temp, "guide.pdf")
  cli(render, src, dest)
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs")
  const task = pdf.getDocument({ data: new Uint8Array(readFileSync(dest)), verbosity: 0 })
  const doc = await task.promise
  const pages = []
  let minX = Infinity,
    maxX = 0
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent()
    for (const item of content.items) {
      if (!item.str.trim()) continue
      minX = Math.min(minX, item.transform[4])
      maxX = Math.max(maxX, item.transform[4] + item.width)
    }
    pages.push(content.items.map((s) => s.str).join(" "))
  }
  const flat = pages.map((page) => page.replace(/\s+/g, " "))
  assert.ok(minX >= 50 && maxX <= 545, "Expected 18 mm side margins, got " + minX + " to " + maxX)
  assert.equal(doc.numPages, 6)
  assert.match(flat[0], /C\s*O\s*N\s*T\s*E\s*N\s*T\s*S/i)
  assert.match(flat[0], /3 chapters/)
  assert.match(flat[0], new RegExp("Page 1 of " + doc.numPages))
  assert.equal((await doc.getMetadata()).info.Title, "Why the second request skips storage")
  const outline = await doc.getOutline()
  assert.ok(outline[0].items.some((entry) => /first lookup/i.test(entry.title)))
  const pageOf = (pattern) => flat.findIndex((page) => pattern.test(page)) + 1
  const lookup = pageOf(/Where a product lookup goes/)
  const latency = pageOf(/Response time through the morning/)
  const limits = pageOf(/Read through the cache/)
  assert.deepEqual([lookup, latency, limits], [2, 3, 5])
  assert.doesNotMatch(flat[lookup - 1], /Response time through the morning/)
  assert.doesNotMatch(flat[latency - 1], /Read through the cache/)
  assert.match(flat[latency - 1], /09:00 .*13:00/)
  assert.match(flat[latency], /Who answers 100 lookups/)
  assert.match(flat[latency], /20 database reads/)
  assert.match(flat[latency], /80 × -1 \+ 100 = 20 database reads/)
  assert.doesNotMatch(flat.join(" "), /Reset/)
  const { width, height } = (await doc.getPage(1)).getViewport({ scale: 1 })
  assert.ok(Math.abs(width - 595) < 2 && Math.abs(height - 842) < 2)
  await task.destroy()
})
test("site exports editable React, local kit and content without overwriting", () => {
  const dest = join(temp, "site")
  cli(render, src, "--site", dest)
  assert.equal(JSON.parse(readFileSync(dest + "/content.json")).mode, "docs")
  assert.ok(existsSync(dest + "/src/App.tsx"))
  assert.deepEqual(readFileSync(dest + "/tokens/tokens.css"), readFileSync("tokens/tokens.css"))
  assert.throws(() => cli(render, src, "--site", dest))
})
test("consent is specific to script, provider and voice and never inferred", () => {
  const input = video + "/examples/cache.json",
    doc = documentFrom(input)
  const review = plan(doc, "edge", "Example")
  for (const changed of [
    plan(doc, "edge", "Another"),
    plan(doc, "elevenlabs", "Example"),
    plan({ ...doc, chapters: doc.chapters.slice(1) }, "edge", "Example"),
  ])
    assert.notEqual(review.code, changed.code)
  const dest = join(temp, "denied.mp4")
  for (const args of [[], ["--approve", "expired"]]) {
    const r = spawnSync(
      process.execPath,
      [movie, input, dest, "--provider", "edge", "--voice", "Example", ...args],
      { encoding: "utf8", env: { PATH: temp } },
    )
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Speech blocked/)
    assert.ok(!existsSync(dest))
  }
})
test("both CLI adapters produce synchronized AAC using only local stand-ins", async () => {
  const tools = join(temp, "mock")
  mkdirSync(tools)
  // Extensionless CLI doubles need CommonJS even when TMPDIR is inside an ESM checkout.
  writeFileSync(join(tools, "package.json"), JSON.stringify({ type: "commonjs" }))
  const ffmpeg = require("@ffmpeg-installer/ffmpeg").path,
    probe = require("@ffprobe-installer/ffprobe").path
  const input = join(temp, "scene.json")
  const narration = "A short test."
  writeFileSync(
    input,
    JSON.stringify({
      title: "Example",
      chapters: [
        {
          title: "Read the value",
          seconds: 1,
          narration,
          blocks: [{ type: "metric", title: "Visits", value: 24 }],
        },
      ],
    }),
  )
  for (const provider of ["edge", "elevenlabs"]) {
    const binary = provider === "edge" ? "edge-tts" : "elevenlabs"
    writeFileSync(
      join(tools, binary),
      `#!${process.execPath}
 const fs=require("node:fs"),args=process.argv.slice(2)
 const edge=${provider === "edge"}
 const source=edge?args[args.indexOf("--file")+1]:0
 const text=fs.readFileSync(source,"utf8")
 if(text!==${JSON.stringify(narration)}||args[args.indexOf("--voice")+1]!=="Example"||(!edge&&args.slice(0,2).join(" ")!=="say -"))process.exit(2)
 require("node:child_process").execFileSync(${JSON.stringify(ffmpeg)},["-v","error","-f","lavfi","-i","sine=frequency=330:duration=1.2",args[args.indexOf(edge?"--write-media":"--output")+1]])
 `,
      { mode: 0o700 },
    )
    const dest = join(temp, provider + ".mp4")
    const args = [movie, input, "--provider", provider, "--voice", "Example"]
    const { code } = JSON.parse(cli(...args, "--plan"))
    execFileSync(process.execPath, [...args, dest, "--reduced", "--approve", code], {
      env: {
        PATH: tools,
        HOME: temp,
        PLAYWRIGHT_BROWSERS_PATH: require("node:path").resolve(
          require("playwright").chromium.executablePath(),
          "../../..",
        ),
      },
      stdio: "pipe",
    })
    const streams = JSON.parse(
      execFileSync(probe, ["-v", "error", "-show_streams", "-of", "json", dest]),
    ).streams
    assert.deepEqual(
      streams.map((s) => s.codec_name),
      ["h264", "aac"],
    )
    assert.ok(
      Math.abs(streams[0].duration - streams[1].duration) < 0.15,
      JSON.stringify(streams.map((s) => s.duration)),
    )
    assert.ok(Number(streams[0].duration) > 1.5)
  }
})

test("catalog PDF includes chart endpoints, hidden answers and the final walkthrough frame", async () => {
  const dest = join(temp, "catalog.pdf")
  cli(render, visual + "/examples/catalog.json", dest)
  const pdf = await import("pdfjs-dist/legacy/build/pdf.mjs")
  const task = pdf.getDocument({ data: new Uint8Array(readFileSync(dest)), verbosity: 0 })
  const doc = await task.promise
  let text = ""
  for (let i = 1; i <= doc.numPages; i++)
    text += (await (await doc.getPage(i)).getTextContent()).items.map((s) => s.str).join(" ")
  await task.destroy()
  assert.match(text, /Mon\s+Tue\s+Wed\s+Thu\s+Fri/)
  assert.match(text, /Only the cached copy/)
  assert.match(text, /C joins at the back/)
  assert.match(text, /Milliseconds/)
})
test("a silent portrait video includes captions but no audio track", () => {
  const dest = join(temp, "queue.mp4")
  cli(movie, video + "/examples/queue.json", dest, "--portrait", "--dark", "--reduced")
  const probe = require("@ffprobe-installer/ffprobe").path
  const streams = JSON.parse(
    execFileSync(probe, ["-v", "error", "-show_streams", "-of", "json", dest]),
  ).streams
  assert.equal(streams.length, 1)
  const [{ width, height, nb_frames }] = streams
  assert.deepEqual([width, height, Number(nb_frames)], [1080, 1920, 264])
  assert.match(readFileSync(join(temp, "queue.srt"), "utf8"), /00:00:06,000 --> 00:00:11,000/)
})

test("specialist video templates validate with the shared renderer", () => {
  for (const skill of ["shorts", "code-video", "data-video"])
    assert.match(cli(movie, "skills/sift-" + skill + "/example.json", "--check"), /Valid/)
})
test("published videos have matching subtitle endpoints and expected soundtracks", () => {
  for (const name of ["cache", "layers", "shorts", "code-video", "data-video"]) {
    const path = "examples/" + name
    const { streams, format } = JSON.parse(
      execFileSync(require("@ffprobe-installer/ffprobe").path, [
        "-v",
        "error",
        "-show_streams",
        "-show_format",
        "-of",
        "json",
        path + ".mp4",
      ]),
    )
    assert.equal(streams.find((s) => s.codec_type === "video").width, name === "shorts" ? 1080 : 1920)
    const audio = streams.find((s) => s.codec_type === "audio")
    assert.equal(audio?.codec_name, name === "cache" ? "aac" : undefined)
    if (audio) assert.ok(Math.abs(+audio.duration - format.duration) < 0.1)
    const end = readFileSync(path + ".srt", "utf8")
      .match(/--> 00:00:[\d,]+/g)
      .at(-1)
    assert.ok(Math.abs(+end.slice(-6).replace(",", ".") - format.duration) < 0.1)
  }
})
