---
name: sift-kinetic-type
description: Animate words, lettering, kinetic typography, title cards, opening credits and portrait title sequences with Sift Frames. Use for typography-led loops, title stings and short phrase animations.
license: MIT
---

# Sift Kinetic Type

For video exports, follow the [shared audio guidance](../content-creation-skill/references/video-audio.md).

If the brief could mean animated lettering or a captioned portrait lesson (`sift-shorts`), ask which should lead and wait unless the user already chose or delegated.

Read the phrase aloud. Choose the word that carries the stress. Give it the largest area, strongest contrast or longest hold. A long sentence belongs in a caption or body copy. Keep the title readable in a paused frame.

Use [Sound check](titles.json) as a three-beat example. Set `TYPE` to this directory. Keep the sibling sift-frames installed. Its `references/format.md` defines layers, color roles and frame counts. For MP4 use the Content Creation Skill checkout after installing dependencies and Chromium.

1. Storyboard the entry, legible position and exit. For a three-second beat at 30 fps draw the keys at 0, 15, 60 and 90. Reserve the middle for reading. Use a cut to change meaning.
2. Use cascade for a wave through distinct letters, echo for a stationary solid word with a trailing outline, or split for offset repeated rows. Each uses `name`, up to 12 characters. Set `turns` to 1 for a slow cycle. Use the local bells score only when appropriate.
3. For a longer title use a canvas with a text layer per line. Preserve whole grapheme clusters and joined scripts by animating the whole line. Check the embedded font actually contains every glyph. Set a constant scale and position across the reading hold. Keep portrait text inside the middle 80% of the width.
4. Validate, sample and play. The example has three 90-frame scenes. Frame 135 is the middle of the second.

```sh
F="$TYPE/../sift-frames/scripts/frames.mjs"
cp -n "$TYPE/titles.json" titles.json
node "$F" titles.json --check
node "$F" titles.json titles.png --sheet
node "$F" titles.json still.svg --frame 135
node "$F" titles.json player.html
node "$F" titles.json titles.mp4
```

Inspect tightly spaced letters, descenders, punctuation, line breaks, motion extremes and the transition back to frame zero. Read it at phone size and again with `--reduced`. If outlined copies compete with the main word, simplify the design. Deliver the editable JSON, film and a static title that communicates the same idea. Use sift-studio for further timeline editing. Follow sift-video-explainer's explicit consent workflow for any online speech.
