---
name: sift-three-video
description: Animate three spatial layers in a Three.js video. Use for exploded stacks, systems diagrams and layered products.
license: MIT
---

# Sift Three Video

Follow the [shared audio guidance](../content-creation-skill/references/video-audio.md). For requested narration, keep the silent master and offer a separate Studio audio track.

If both a silent three-layer diagram and a staged 3D product film (`story-3d-video`) fit, ask which view the user wants and wait unless they already chose or delegated.

Use depth only when the vertical order explains a relationship. Establish top, middle and bottom in one steady orthographic view. Move the focus to one layer at a time. Explain whether a path is optional. Avoid implying scale, physical motion or causality where none exists.

Copy [layers.json](layers.json) and replace the title (32 characters maximum), three labels (12 each) and three captions (54 each). Each layer gets three seconds. Inspect long words and keep captions short enough to read aloud. This preset is silent. Never send text to a voice provider from this workflow.

From the Content Creation Skill repository root after npm ci and npx playwright install chromium, run

```sh
node skills/sift-three-video/scripts/render.mjs layers.json output.mp4
node skills/sift-three-video/scripts/render.mjs layers.json phone.mp4 --portrait --dark --reduced
```

The script reads the checkout's Sift tokens and local font. Three.js projects box geometry with SVGRenderer. The frame index drives the shared settle curve. Reduced motion switches focus instantly. Verify the opening, frames 72 and 144, and the final hold. Check label spacing and the active arrow in both themes. Deliver MP4, SRT and source JSON. For a different number of layers change geometry, timing and subtitle boundaries together and rerun both orientations.
