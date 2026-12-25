---
name: sift-code-video
description: Animate a code path with line-level evidence. Use for debugging, control flow and developer tutorials.
license: MIT
---

# Sift Code Video

Follow the [shared audio guidance](../content-creation-skill/references/video-audio.md) before choosing narration.

If the user could mean tracing a program or comparing its results (`sift-data-video`), ask which viewers should see and wait unless the user already chose or delegated.

Choose one input that exercises a branch. Verify the snippet against an identified revision and remove secrets, user identifiers and machine paths. Use the smallest runnable slice. Mark omissions. Never execute untrusted code as part of a capture.

Number lines from one within the displayed snippet. Put the changing value in each step note. Show the miss and the return as separate paths when both matter. Do not animate lines after a return. Check that the highlighted line really runs for the chosen input. Split long expressions at syntax boundaries and recalculate every index.

## Produce the clip

Copy [the editable example](example.json) to a fresh working file. Follow the sibling sift-video-explainer skill for setup, validation and delivery. Set SKILLS to the parent of the installed skills. With its Node and Chromium dependencies available, run

```sh
node "$SKILLS/sift-video-explainer/scripts/video.mjs" scene.json --check
node "$SKILLS/sift-video-explainer/scripts/video.mjs" scene.json output.mp4
```

Deliver the editable JSON, MP4 and matching SRT. Inspect each change and the final frame. Keep audio off by default. For online speech show the exact lines, provider, voice and potential cost, wait for explicit approval and follow the video skill's voice plan. Never reuse consent across edits or providers. Credit Nico Bailon's [Visual Explainer](https://github.com/nicobailon/visual-explainer) and Sift Design.
