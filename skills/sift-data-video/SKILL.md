---
name: sift-data-video
description: Turn measured data into a chart-led video. Use for metrics, experiments, benchmark results and trend comparisons.
license: MIT
---

# Sift Data Video

Follow the [shared audio guidance](../content-creation-skill/references/video-audio.md) before choosing narration.

If the user could mean comparing measurements or tracing the code behind them (`sift-code-video`), ask which viewers should see and wait unless the user already chose or delegated.

Identify the unit, time window, denominator and source. Recompute the difference from the raw observations. The example is fictional. A change from 84 ms to 12 ms saves 72 ms per request. Never imply that one sample represents a distribution.

Use zero-based bars for magnitude and a line for ordered observations. Keep scales, units and category order fixed across cuts. State the takeaway in the title and surface a limitation in the last beat. Check the longest label, the smallest mark and the spoken numbers against the source. Return a data table alongside the clip.

## Produce the clip

Copy [the editable example](example.json) to a fresh working file. Follow the sibling sift-video-explainer skill for setup, validation and delivery. Set SKILLS to the parent of the installed skills. With its Node and Chromium dependencies available, run

```sh
node "$SKILLS/sift-video-explainer/scripts/video.mjs" scene.json --check
node "$SKILLS/sift-video-explainer/scripts/video.mjs" scene.json output.mp4
```

Deliver the editable JSON, MP4 and matching SRT. Inspect each change and the final frame. Keep audio off by default. For online speech show the exact lines, provider, voice and potential cost, wait for explicit approval and follow the video skill's voice plan. Never reuse consent across edits or providers. Credit Nico Bailon's [Visual Explainer](https://github.com/nicobailon/visual-explainer) and Sift Design.
