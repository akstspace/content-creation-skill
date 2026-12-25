# Sift Frames and Studio

[Download the sketchbook](https://raw.githubusercontent.com/akstspace/content-creation-skill/main/examples/frames/studio.html) · [Play Resonance](https://raw.githubusercontent.com/akstspace/content-creation-skill/main/examples/frames/resonance.mp4) · [Read the composition format](../skills/sift-frames/references/format.md)

The sketchbook is a single HTML file. Use it to explore a drawing, play a loop and save a variation. Studio is a local application built around the [HyperFrames browser editor](https://github.com/heygen-com/hyperframes/blob/main/packages/studio/README.md). Use it to cut a sequence, edit source, add media, inspect layers and export a finished film.

## Try a one-minute edit

1. Save the sketchbook as HTML and open it in a browser. Press **Play**. The first study, *Pulse*, uses a ring of curved strokes to form a rotating iris.
2. Pause on the first scene, change **Density** and try **New seed**. **Reset scene** restores the original. Use the frame slider or step with the arrow keys. With focus on the page, Space toggles playback and Shift plus an arrow moves a second.
3. Use **Frame SVG** to keep the colored illustration. **Pen SVG** exports the underlying drawing for portrait A4. **Save project** downloads the current composition as JSON. Save each project you want to keep before closing.
4. To continue in Studio, move your downloaded JSON into the checkout, install the tools below and import the file. Use a new destination directory for each import.

![The sketchbook in dark mode on a phone](review/frames/dark-390-start.png)

## Start Studio

Use Node 24 or Node 22.19+ from a [repository checkout](https://github.com/akstspace/content-creation-skill). Run the commands from its root.

```sh
npm ci
npx playwright install chromium
npm run studio -- --open
```

The first run builds the editor, creates a working copy of *Resonance* under `build/studio/resonance` and starts the matching local server. Leave the terminal running while you edit. Without `--open`, open the signed URL printed in that terminal. Use `--port 3036` if the default port is occupied. Stop with Ctrl+C. Running the same command resumes the project.

![Studio in the light palette with scene, caption and audio clips](review/studio/desk-light.png)

Open **Variables**. Replace *Pulse* with *Orbit* and press Enter to preview. Choose **Set default** to save to the project. Try Undo, Redo and a reload. The first study now reads *Orbit*. Change a caption the same way. **Sketchbook** opens the bundled example library separately. Use **Open project** there to load other Sift Frames JSON files.

On narrow screens, select **Preview**, **Timeline**, **Assets** or **Variables** to focus that group. Switch tabs within a group to reach additional tools. **All** restores the full workspace, which scrolls inside the editor. The native toolbars also scroll on narrow screens. The editor palette and the illustrated scene’s paper color are independent.

| Preview after editing | Timeline |
| --- | --- |
| ![Orbit preview on a 390px screen](review/studio/phone-dark.png) | ![The timeline on a 390px screen](review/studio/phone-timeline.png) |

## Import, resume and render

For example, save the sketchbook download as `frames.json` in the checkout. These commands create a project without starting the server, open it and render its saved version. Stop the editor when finished before continuing in the same terminal.

```sh
npm run studio -- frames.json --out build/orbit --prepare
npm run studio -- build/orbit --open
npm run studio -- build/orbit --render build/orbit.mp4
```

You can also open an existing, trusted HyperFrames folder containing `index.html`. The Studio CLI uses its own render path with the same local browser and media dependencies. To export interactively, choose **Export** in the editor. Choose a fresh filename for each command-line render.

- **Picture**. A scene occupies one clip. The drawing is generated from the current time. Resizing a clip retimes its motion. Change drawing parameters in the embedded project in **Code**. Any direct edits to the generated SVG may disappear on the next seek.
- **Captions**. Each caption has an independent clip. Keep it aligned with the scene if you move a cut. Check revised text at its longest and at the intended output size. Adjust any external SRT separately after editing timings.
- **Sound**. The bells score is an original synthesized WAV. Moving picture clips leaves the recorded music in place. Use **Assets** to bring in permitted media, then align it against the waveform. For online narration follow the [speech consent workflow](../skills/sift-video-explainer/references/voice.md).
- **Saving**. The imported HTML becomes the working source. Sift JSON stays unchanged. Back up the whole project folder before major edits. For handoff, keep `index.html`, `sift.js`, `type.css`, any `score.wav` and all referenced media together. Leave out local history, caches and signed URLs.

HyperFrames may suggest splitting *Resonance* into sub-compositions. The demo deliberately keeps five clips in one file to make all five scene boundaries directly editable on the same timeline. The suggestion leaves preview and rendering available.

## Render directly from JSON

```sh
film=skills/sift-frames/examples/resonance.json
npm run frames -- "$film" --check
npm run frames -- "$film" build/board.png --sheet
npm run frames -- "$film" build/preview.html
npm run frames -- "$film" build/poster.svg --frame 42
npm run frames -- "$film" build/pulse.wav
npm run frames -- "$film" build/film.mp4
npm run frames -- "$film" --hyperframes build/single-clip
```

The direct renderer reads Sift Frames JSON. It can generate an offline HTML file, SVG, PNG, WAV, MP4 with matching subtitles when captioned, or a HyperFrames folder with one seekable graphic. Use `--draft` for half-size MP4s, `--reduced` for held artwork, `--include another.json` for additional projects in an HTML library, and `--list` to see available kinds. Run `npm run demo:frames` to regenerate all five examples in a fresh `build/frames` directory.

| Project | Editable source | Study |
| --- | --- | --- |
| Resonance | [Five scenes](../skills/sift-frames/examples/resonance.json) | [Scored 20-second preview](../examples/frames/resonance.mp4) and [timed captions](../examples/frames/resonance.srt) |
| Alignment | [Custom layer keyframes](../skills/sift-frames/examples/alignment.json) | [Orbiting shapes](../examples/frames/alignment.mp4) |
| Wind atlas | [Four seeded drawings](../skills/sift-code-art/edition.json) | [Square still](../examples/frames/wind.png) |
| Sound check | [Portrait titles](../skills/sift-kinetic-type/titles.json) | [Animated letters](../examples/frames/type.mp4) |
| Bend and return | [Three single-pen studies](../skills/sift-plotter/print.json) | [A4 vector proof](../examples/frames/compass.svg) |

## Local data and dependencies

The sketchbook runs offline. The browser editor uses a local server for project files, rendering and edit history. It listens on the loopback interface. The signed link grants access to a local editing session. Keep it private. Open trusted code only. External services, cloud sharing, catalogs, downloads and paid features may require a connection or an account. No hosted account, speech service or desktop application is needed to edit and render the bundled examples.

The [build](../studio/build.mjs) uses matching 0.10.63 editor and CLI packages. It builds an ignored local runtime, preserves the upstream server and applies Sift-specific styling, keyboard, label and phone adaptations. Run `npm run build:studio` after integration changes. Upgrade both packages together and review the checked transformations if markup changes. Run `npm run build:frames` after editing the drawing engine. Reimport into a fresh directory to pick up changes in an existing drawing.

See [review evidence](review.md), [research notes](influences.md) and [credits and licenses](../CREDITS.md).
