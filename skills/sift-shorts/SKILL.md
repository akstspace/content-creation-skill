---
name: sift-shorts
description: Create portrait explainers for mobile viewing. Use for vertical clips, short lessons and social video.
license: MIT
---

# Sift Shorts

Follow the [shared audio guidance](../content-creation-skill/references/video-audio.md) before choosing narration.

For portrait videos, check whether a phone-first lesson or animated lettering (`sift-kinetic-type`) is the goal. If both fit and the user hasn't chosen or delegated, ask which outcome they want and wait.

Open on the action and give the viewer a prediction to make. In the queue example ask which job leaves first. Show the result before introducing the stack. End on a useful contrast that can be read with sound off.

Work at 540 × 960 logical pixels. Use one short heading, one object and one sentence per beat. Aim for two lines of captions. Keep the core change away from app overlays. Crop no evidence. Replace a wide table with one comparison per scene. Watch a complete muted loop at phone size. Check the last caption clears before the opening repeats.

## Produce the clip

Copy [the editable example](example.json) to a fresh working file. Follow the sibling sift-video-explainer skill for setup, validation and delivery. Set SKILLS to the parent of the installed skills. With its Node and Chromium dependencies available, run

```sh
node "$SKILLS/sift-video-explainer/scripts/video.mjs" scene.json --check
node "$SKILLS/sift-video-explainer/scripts/video.mjs" scene.json output.mp4 --portrait
```

Deliver the editable JSON, MP4 and matching SRT. Inspect each change and the final frame. Keep audio off by default. For online speech show the exact lines, provider, voice and potential cost, wait for explicit approval and follow the video skill's voice plan. Never reuse consent across edits or providers. Credit Nico Bailon's [Visual Explainer](https://github.com/nicobailon/visual-explainer) and Sift Design.
