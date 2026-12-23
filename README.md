# Sift Content Creation

Turn the same editable source into an offline HTML guide, a slide deck, a PDF, a Vite and React documentation site, or a captioned video.

**Based on [Visual Explainer](https://github.com/nicobailon/visual-explainer) by Nico Bailon and contributors.** Nico created the original agent skill, visual explanation approach and workflows. This independent adaptation uses [Sift Design](https://github.com/akstspace/sift-design) for the reader, diagrams, interactive controls and motion. See [credits and licenses](CREDITS.md).

![A Sift guide comparing cache response times with a bar chart and a response-time line plot](examples/guide.png)

[Download the interactive catalog](https://raw.githubusercontent.com/akstspace/sift-content-creation/main/examples/catalog.html) · [Read the PDF](examples/cache.pdf) · [Download the Edge TTS narrated MP4](https://raw.githubusercontent.com/akstspace/sift-content-creation/main/examples/cache.mp4) · [Get the subtitles](examples/cache.srt)

Save the catalog as an HTML file and open it in a browser. Search **Contents** for a topic, try a figure, then choose **View JSON** to copy its source. The examples use fictional data.

## Choose a skill

| Skill | Best for | Example |
| --- | --- | --- |
| [sift-content-creation](skills/sift-content-creation/SKILL.md) | HTML, slides, PDF and React docs | [Cache guide](examples/cache.pdf) |
| [sift-video-explainer](skills/sift-video-explainer/SKILL.md) | Captioned lessons with optional speech | [Edge TTS narration](examples/cache.mp4) |
| [sift-shorts](skills/sift-shorts/SKILL.md) | Portrait lessons | [Queue versus stack](examples/shorts.mp4) |
| [sift-data-video](skills/sift-data-video/SKILL.md) | Chart comparisons and their limits | [Cache timing](examples/data-video.mp4) |
| [sift-code-video](skills/sift-code-video/SKILL.md) | Line-by-line execution | [A cache miss](examples/code-video.mp4) |
| [sift-three-video](skills/sift-three-video/SKILL.md) | Three.js exploded views with three labeled layers | [Lookup layers](examples/layers.mp4) |
| [sift-taste](skills/sift-taste/SKILL.md) | Sift art direction, typography, motion and accessibility critique | [Review](docs/review.md) |

The cache clip uses Microsoft Edge TTS with en-US-AriaNeural. The remaining clips are silent with captions. Each MP4 has a matching SRT in [examples](examples). See the [research notes](docs/influences.md) for related skills and design decisions.

## Install the skills

The repository and main skill were renamed from `sift-visual-explainer` to `sift-content-creation`. Run `git remote set-url origin https://github.com/akstspace/sift-content-creation.git` in existing checkouts. Disable the old skill after migrating any local edits. The shorts, code and data workflows use the video explainer renderer. Keep the checkout for the Three.js renderer and its shared Sift tokens. To install all seven in Codex from a fresh location on macOS or Linux, run the following.

```sh
git clone https://github.com/akstspace/sift-content-creation.git
cd sift-content-creation
mkdir -p "$HOME/.codex/skills"
cp -R skills/sift-* "$HOME/.codex/skills/"
```

Restart the agent or reload its skills. Try one of these prompts.

> Use $sift-content-creation to trace a request through this repo. Show a miss and a hit, cite the relevant lines, and give me HTML and PDF.

> Use $sift-content-creation to turn these guides into a searchable React documentation site with a getting-started page, examples and troubleshooting.

> Use $sift-video-explainer to explain a queue in three scenes. Make a portrait MP4 with captions. Ask me before using online speech.

## Render an example

Use Node 22.13+ or 24. HTML output and site scaffolding need only Node. The prebuilt assets are included. The renderer refuses to overwrite existing destinations.

```sh
visual=skills/sift-content-creation
node "$visual/scripts/render.mjs" --list
node "$visual/scripts/render.mjs" --example code-walkthrough
node "$visual/scripts/render.mjs" "$visual/examples/cache.json" --check
node "$visual/scripts/render.mjs" "$visual/examples/cache.json" build/guide.html
node "$visual/scripts/render.mjs" "$visual/examples/deck.json" build/slides.html
node "$visual/scripts/render.mjs" "$visual/examples/catalog.json" build/catalog.html --gallery
```

For a full documentation site, each chapter becomes an addressable page. Contents searches headings and text. Individual figures have deep links. The generated project includes React source, local fonts, Sift tokens, components, TypeScript and Vite configuration.

```sh
node skills/sift-content-creation/scripts/render.mjs skills/sift-content-creation/examples/site.json --site build/manual
cd build/manual
npm install
npm run build
```

Edit `content.json`, run `npm run dev` while writing, then build again. Publish the contents of `dist/` to a static host when ready. The generator leaves deployment to the site owner.

### PDF and video

From the repository root, install the export dependencies and Chromium. The video renderer uses a local FFmpeg with H.264 support, with a packaged fallback for supported platforms.

```sh
npm ci
npx playwright install chromium
node skills/sift-content-creation/scripts/render.mjs skills/sift-content-creation/examples/cache.json build/guide.pdf
node skills/sift-video-explainer/scripts/video.mjs skills/sift-video-explainer/examples/cache.json build/lesson.mp4
node skills/sift-video-explainer/scripts/video.mjs skills/sift-video-explainer/examples/queue.json build/queue.mp4 --portrait --dark --reduced
```

PDF opens with a title and contents page, starts every chapter on a new page, uses generous A4 margins with numbered footers, and includes hidden answers, chart tables, static chart legends, replay steps and the starting value of interactive calculators. MP4 includes visible captions and comes with a matching SRT. Default video is 1920 × 1080 at 24 fps. Portrait is 1080 × 1920. Each scene can animate one replay or walkthrough. The renderer checks the layout before speech synthesis.

The Three.js preset renders three layers in nine seconds. Edit a copy of [layers.json](skills/sift-three-video/layers.json) to change the labels and captions.

```sh
node skills/sift-three-video/scripts/render.mjs skills/sift-three-video/layers.json build/layers.mp4
node skills/sift-video-explainer/scripts/video.mjs skills/sift-shorts/example.json build/short.mp4 --portrait
```

**Speech is opt-in.** The video skill must show the exact script and ask before using either [Edge TTS](https://github.com/rany2/edge-tts) or the [ElevenLabs CLI](https://github.com/elevenlabs/cli). Both send text to an online service. ElevenLabs can consume paid credits. The preview code binds a run to a particular provider, voice and script. The human approval step belongs to the agent and user. See the [consent workflow](skills/sift-video-explainer/references/voice.md). Never put credentials in source files or examples.

## Choose a figure

The [component guide](skills/sift-content-creation/references/components.md) and [catalog source](skills/sift-content-creation/examples/catalog.json) cover **120 block types**. Related types share rendering code and specialize layout, data or interaction.

| Reader's question | Useful figures |
| --- | --- |
| Where does this request go? | Architecture, sequence, swimlane, schema, state replay |
| What changed and why? | Diff, before and after, evidence, test results, decision |
| How does a value move? | Queue, stack, bit register, linked list, code walkthrough |
| What do the measurements show? | Trend, Pareto, waterfall, scatter, Sankey, box plot, heatmap |
| Which choice holds up? | Comparison, sensitivity, scorecard, risk grid, calculator |
| How can I practice? | Flashcards, quiz, derivation, annotated image, conversion |

Authoring details are in the [visual skill](skills/sift-content-creation/SKILL.md), [video skill](skills/sift-video-explainer/SKILL.md) and [JSON Schema](skills/sift-content-creation/references/schema.json). A document embeds its data. Review all text, images and citations before sharing.

## Develop and test

Change block contracts in [src/schema.ts](src/schema.ts), update the corresponding React view, and add a matching example to the visual skill's catalog. Run the build to regenerate the packaged reader, validator, schema and site files. The build copies shared resources into the video skill.

```sh
npm ci
npx playwright install chromium
npm run typecheck
npm run build
npm test
npm run test:site
npm run review
```

The site test installs dependencies in a temporary directory. Browser checks use Chromium. Tests substitute local tone generators for both speech providers. See the [review record](docs/review.md) for scope, evidence and limitations.
