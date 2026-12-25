---
name: sift-frames
description: Compose original animated films, motion graphics, loops, generative illustrations, diagrams, storyboards and title sequences using Sift Design. Use for a seekable offline player, frame-by-frame animation, captions, local instrumental scoring, SVG or PNG stills, MP4, or an editable HyperFrames composition.
license: MIT
---

# Sift Frames

Follow the [shared audio guidance](../content-creation-skill/references/video-audio.md) for video exports and narration.

For a new composition use Frames; for hands-on timeline editing use `sift-studio`. Check `content-creation-skill` for specialist options. If multiple outcomes fit, ask which the user wants and wait unless they already chose or delegated. Skip this when supporting a selected workflow.

Start with what changes on screen. Give the viewer a recognizable object, show the change and leave enough time to see the consequence. For an algorithm, preserve object identity across moves. For an abstract loop, choose one periodic motion and one quieter counter-motion. Avoid a sequence of interchangeable title cards.

## Choose the deliverable

Use the adjacent sift-code-art, sift-kinetic-type or sift-plotter skill for a focused study. Use sift-studio when the user wants to trim, layer, inspect or edit a film on a timeline. For spoken lessons, use sift-video-explainer and its consent process. Never send a script to a provider without approval of that script, voice and provider. A request for music can use the local bells score.

Set `FRAMES` to the directory containing this file. Use Node 22.13+ or 24. Work in a fresh output folder. JSON, HTML, SVG, WAV and HyperFrames export work from the installed skill. For PNG or video, run from a checkout of [Content Creation Skill](https://github.com/akstspace/content-creation-skill) with `npm ci` and `npx playwright install chromium`.

## Author a film

1. Write a shot list with subject, starting state, change, resting state and duration. Define the frame rate once. Use the default Sift light and dark themes. Choose a single accent role for the thing that matters.
2. Read [the format](references/format.md). Use [Resonance](examples/resonance.json) for procedural drawings or [Alignment](examples/alignment.json) for custom geometry. Design fresh scenes for the brief. Put labels in negative space. Never invent values for an illustration of real data.
3. Create an editable source. The init command copies the example. Replace its content before delivery.

```sh
node "$FRAMES/scripts/frames.mjs" --init film.json
node "$FRAMES/scripts/frames.mjs" film.json --check
node "$FRAMES/scripts/frames.mjs" film.json board.png --sheet
node "$FRAMES/scripts/frames.mjs" film.json review.html
```

4. Inspect the board, then scrub both ways across each cut. Pause at first, middle and last frames. Check that each caption can be read aloud before it disappears. Check a still with reduced motion. Export only the requested formats to unused paths.

```sh
node "$FRAMES/scripts/frames.mjs" film.json poster.svg --frame 42
node "$FRAMES/scripts/frames.mjs" film.json quiet.html --reduced
node "$FRAMES/scripts/frames.mjs" film.json preview.mp4 --draft
node "$FRAMES/scripts/frames.mjs" film.json release.mp4
node "$FRAMES/scripts/frames.mjs" film.json --hyperframes composition
```

5. Play the encoded result. Verify resolution, frame count, audio when requested and subtitle endpoints. Include the JSON, any matching SRT and a way to play the film. State whether sound is present. For Studio handoff use the original JSON to import individual clips. The standalone HyperFrames adapter instead exposes the whole film as one seekable graphic.

Credit [Nico Bailon's Visual Explainer](https://github.com/nicobailon/visual-explainer), [Sift Design](https://github.com/akstspace/sift-design) and [HeyGen's HyperFrames](https://github.com/heygen-com/hyperframes) for the original explanation workflow, visual system and seek protocol, respectively.
