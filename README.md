# Content Creation Skill

Build interactive guides, PDFs, slide decks, React documentation sites and captioned videos. Use Sift Frames for motion graphics and timeline editing. Use Scene Kit to stage 3D films, find models, design characters and change surfaces.

**Based on [Visual Explainer](https://github.com/nicobailon/visual-explainer) by Nico Bailon and contributors.** Nico created the original agent skill, visual explanation approach and workflows. This independent adaptation uses [Sift Design](https://github.com/akstspace/sift-design) for the reader, diagrams, interactive controls and motion. See [credits and licenses](CREDITS.md).

![A Sift guide comparing cache response times with a bar chart and a response-time line plot](examples/guide.png)

[Download the interactive catalog](https://raw.githubusercontent.com/akstspace/content-creation-skill/main/examples/catalog.html) · [Read the PDF](examples/cache.pdf) · [Download the Edge TTS narrated MP4](https://raw.githubusercontent.com/akstspace/content-creation-skill/main/examples/cache.mp4) · [Get the subtitles](examples/cache.srt)

Save the catalog as an HTML file and open it in a browser. Search **Contents** for a topic, try a figure, then choose **View JSON** to copy its source. The examples use fictional data.

## Play Sift Frames

[Download the offline sketchbook](https://raw.githubusercontent.com/akstspace/content-creation-skill/main/examples/frames/studio.html) · [Play Resonance with sound](https://raw.githubusercontent.com/akstspace/content-creation-skill/main/examples/frames/resonance.mp4) · [Get the captions](examples/frames/resonance.srt) · [Open the Studio guide](docs/frames.md)

Save the sketchbook as HTML, open it locally and press **Play**. Switch between five projects, change a drawing’s seed or density, scrub to a frame and save the result as SVG. **Save project** downloads editable JSON. The sketchbook keeps changes in memory until you save them.

![Sift Frames showing Pulse with a five-scene filmstrip and editable drawing controls](docs/review/frames/light-1280-start.png)

### Edit the film in Studio

Sift Frames Studio integrates [HeyGen’s full HyperFrames browser editor](https://github.com/heygen-com/hyperframes/blob/main/packages/studio/README.md) with Sift Design. The demo opens as five scene clips, five caption clips and a synthesized score. Use the timeline, preview, source editor, inspector, variables, media tools, history and export in the same workspace.

From a checkout, use Node 24 or Node 22.19+ and run the following commands.

```sh
npm ci
npx playwright install chromium
npm run studio -- --open
```

The first launch builds Studio. Later launches resume edits in `build/studio/resonance`. The server listens on the loopback interface. Keep its signed launch link private and stop it with Ctrl+C. Use trusted projects only. On a phone, the panel shortcuts let you switch views. **All** opens the wide workspace with internal scrolling.

![Sift Frames Studio in dark mode showing a preview, clip inspector and three tracks including the sound waveform](docs/review/studio/desk-dark.png)

## Choose a skill

Start with [content-creation-skill](skills/content-creation-skill/SKILL.md#choose-a-skill) if you know the result you want but are unsure which skill to use. It picks a clear match automatically. When two approaches fit, it asks you to choose between the outcomes before starting. Say “you choose” to delegate that decision.

| Skill | Best for | Example |
| --- | --- | --- |
| [content-creation-skill](skills/content-creation-skill/SKILL.md) | HTML, slides, PDF and React docs | [Cache guide](examples/cache.pdf) |
| [sift-video-explainer](skills/sift-video-explainer/SKILL.md) | Captioned lessons with optional speech | [Edge TTS narration](examples/cache.mp4) |
| [sift-shorts](skills/sift-shorts/SKILL.md) | Portrait lessons | [Queue versus stack](examples/shorts.mp4) |
| [sift-data-video](skills/sift-data-video/SKILL.md) | Chart comparisons and their limits | [Cache timing](examples/data-video.mp4) |
| [sift-code-video](skills/sift-code-video/SKILL.md) | Line-by-line execution | [A cache miss](examples/code-video.mp4) |
| [sift-three-video](skills/sift-three-video/SKILL.md) | Three.js exploded views with three labeled layers | [Lookup layers](examples/layers.mp4) |
| [story-3d-video](scene-kit/skills/story-3d-video/SKILL.md) | Staged 3D films and product shots | Camera orbit around a product |
| [3d-assets](scene-kit/skills/3d-assets/SKILL.md) | Find models and materials | Taj Mahal model |
| [3d-characters](scene-kit/skills/3d-characters/SKILL.md) | Reusable cast and character sheets | Recurring presenter |
| [3d-retexture](scene-kit/skills/3d-retexture/SKILL.md) | Change surfaces and branding | Leather finish on a chair |
| [sift-frames](skills/sift-frames/SKILL.md) | Keyframes, loops, graphics and original music | [Alignment](examples/frames/alignment.mp4) |
| [sift-studio](skills/sift-studio/SKILL.md) | Timeline editing, media, variables and native export | [Edit Resonance](docs/frames.md) |
| [sift-code-art](skills/sift-code-art/SKILL.md) | Seeded generative art and editable vector editions | [Wind atlas](examples/frames/wind.png) |
| [sift-kinetic-type](skills/sift-kinetic-type/SKILL.md) | Animated lettering and title sequences | [Sound check](examples/frames/type.mp4) |
| [sift-plotter](skills/sift-plotter/SKILL.md) | Single-pen A4 drawings | [Compass rose](examples/frames/compass.svg) |
| [sift-taste](skills/sift-taste/SKILL.md) | Sift art direction, typography, motion and accessibility critique | [Review](docs/review.md) |

The cache clip uses Microsoft Edge TTS with en-US-AriaNeural. The other lesson videos are silent with captions. The [Frames films](examples/frames) have locally synthesized music. Captioned films include SRT files. See the [research notes](docs/influences.md) for related skills and design decisions.

## Install the skills

If you previously installed `sift-content-creation` or `sift-visual-explainer`, migrate any local edits and disable the old skill. In existing checkouts, run `git remote set-url origin https://github.com/akstspace/content-creation-skill.git`.

The project exposes all 16 skills through `.agents/skills` for OpenCode and Codex. Keep the checkout intact so each skill can find its renderer and assets. From a fresh checkout on macOS or Linux with Node 22.19+ or 24:

```sh
git clone https://github.com/akstspace/content-creation-skill.git
cd content-creation-skill
npm ci
npm ci --prefix scene-kit --ignore-scripts
(cd scene-kit && npx playwright install chromium --only-shell)
skills/story-3d-video/scripts/kit doctor
```

For access from other projects, link the same set into a fresh user skills directory with `mkdir -p "$HOME/.agents/skills"` and `ln -s "$PWD"/skills/* "$HOME/.agents/skills/"`. Reload the agent's skills. Try one of these prompts.

> Find a model of the Taj Mahal and plan a wide 3D camera move around it. Keep speech off.

> Use $content-creation-skill to trace a request through this repo. Show a miss and a hit, cite the relevant lines, and give me HTML and PDF.

> Use $content-creation-skill to turn these guides into a searchable React documentation site with a getting-started page, examples and troubleshooting.

> Use $sift-video-explainer to explain a queue in three scenes. Make a portrait MP4 with captions. Ask me before using online speech.

> Use $sift-frames and $sift-studio to animate a pendulum. Start with the arc, then add the bob and a label at each turning point. Give me an editable timeline and a film I can play.

> Use $sift-code-art and $sift-plotter to draw three wind fields from one seed. Show me the differences and prepare the clearest one for a single pen.

## Audio for all videos

[Shared audio guidance](skills/content-creation-skill/references/video-audio.md) applies across Sift and Scene Kit. Speech defaults to off. For narration, the agent can offer to install Edge TTS with permission and offers ElevenLabs when installed. Sending text requires separate approval of the script, provider, voice and potential cost. Music and effects are independent of speech.

## Scene Kit

[Story video](scene-kit/skills/story-3d-video/SKILL.md), [assets](scene-kit/skills/3d-assets/SKILL.md), [characters](scene-kit/skills/3d-characters/SKILL.md) and [retexturing](scene-kit/skills/3d-retexture/SKILL.md) share the [Scene Kit runtime](scene-kit/README.md). Verify the local model library from the repository root:

```sh
skills/3d-assets/scripts/kit search 'taj mahal'
```

Rendering uses headless Chromium and finds ffmpeg and ffprobe on PATH or in the root npm dependencies. Speech defaults to off. `kit voices` lists installed Edge TTS and ElevenLabs options; ask the user to choose and approve the script and voice before sending text. Map searches and street scenes can send locations to external services. Get permission before enabling online speech. Only use trusted film scripts (even `check` executes JavaScript) and trusted image commands (`SCENE_KIT_IMAGE` or `kit.json` runs through `sh`). Keep films in dedicated folders because the loopback server serves files from the film directory.

## Render an example

Use Node 22.19+ or 24 for the whole repository. HTML output and site scaffolding need only Node. The prebuilt assets are included. The renderer refuses to overwrite existing destinations.

```sh
visual=skills/content-creation-skill
node "$visual/scripts/render.mjs" --list
node "$visual/scripts/render.mjs" --example code-walkthrough
node "$visual/scripts/render.mjs" "$visual/examples/cache.json" --check
node "$visual/scripts/render.mjs" "$visual/examples/cache.json" build/guide.html
node "$visual/scripts/render.mjs" "$visual/examples/deck.json" build/slides.html
node "$visual/scripts/render.mjs" "$visual/examples/catalog.json" build/catalog.html --gallery
```

For a full documentation site, each chapter becomes an addressable page. Contents searches headings and text. Individual figures have deep links. The generated project includes React source, local fonts, Sift tokens, components, TypeScript and Vite configuration.

```sh
node skills/content-creation-skill/scripts/render.mjs skills/content-creation-skill/examples/site.json --site build/manual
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
node skills/content-creation-skill/scripts/render.mjs skills/content-creation-skill/examples/cache.json build/guide.pdf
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

The [component guide](skills/content-creation-skill/references/components.md) and [catalog source](skills/content-creation-skill/examples/catalog.json) cover **120 block types**. Related types share rendering code and specialize layout, data or interaction.

| Reader's question | Useful figures |
| --- | --- |
| Where does this request go? | Architecture, sequence, swimlane, schema, state replay |
| What changed and why? | Diff, before and after, evidence, test results, decision |
| How does a value move? | Queue, stack, bit register, linked list, code walkthrough |
| What do the measurements show? | Trend, Pareto, waterfall, scatter, Sankey, box plot, heatmap |
| Which choice holds up? | Comparison, sensitivity, scorecard, risk grid, calculator |
| How can I practice? | Flashcards, quiz, derivation, annotated image, conversion |

Authoring details are in the [visual skill](skills/content-creation-skill/SKILL.md), [video skill](skills/sift-video-explainer/SKILL.md) and [JSON Schema](skills/content-creation-skill/references/schema.json). A document embeds its data. Review all text, images and citations before sharing.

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
npm run review:frames
npm run review:studio
```

The site test installs dependencies in a temporary directory. Browser checks use Chromium. Tests substitute local tone generators for both speech providers. See the [review record](docs/review.md) for scope, evidence and limitations.
