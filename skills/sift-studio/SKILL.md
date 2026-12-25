---
name: sift-studio
description: Open, edit, trim, layer, preview or export a video in Sift Frames Studio, the full local HyperFrames browser editor with Sift styling. Use for a multitrack timeline, captions, source editing, assets, keyframes, variable templates, undo and redo, native project handoff or rendering saved edits.
license: MIT
---

# Sift Frames Studio

Follow the [shared audio guidance](../content-creation-skill/references/video-audio.md) for timeline edits, narration and exports.

If both a timeline editing session and a finished animation (`sift-frames`) fit, ask which the user wants and wait unless they already chose or delegated.

Use a checkout of [Content Creation Skill](https://github.com/akstspace/content-creation-skill). The editor and its server are a repository workspace. An installed SKILL.md by itself cannot serve the editor. Run from the checkout root with Node 22.19+ or 24. On a fresh checkout run `npm ci` and `npx playwright install chromium`. Use `npm run build:studio` after changing the integration.

## Choose the input

- To try the included film, run `npm run studio`. This creates or resumes `build/studio/resonance`.
- For an original film, use sift-frames to author and check JSON. Import to a new folder with `npm run studio -- work/film.json --out work/edit`. Add `--prepare` to create the files without starting a server.
- For a trusted HyperFrames project or a saved edit, run `npm run studio -- work/edit`. Supply the folder containing index.html. Back up existing work before exploratory edits. Preserve referenced media and relative paths.
- For a single portable file, export HTML using sift-frames. Its offline sketchbook supports playback and scene parameters. Use the server for the full timeline.

## Edit and verify

Keep the signed local launch link private. Use `--open` to open it locally when requested. Choose `--port 3036` if the default is busy. Stop the foreground process with Ctrl+C once the requested session is finished. A native project executes scripts. Open only trusted code. Never share a launch link, local configuration, project history, credentials or personal files.

1. Play a few seconds. Scrub across a boundary, step backward one frame, mute and unmute. Inspect the picture, caption and audio lanes. On a narrow screen use the focus toolbar to switch panels. All restores the wide workspace.
2. Edit a title or caption in Variables. Blur or press Enter to preview. Use Set default to commit the change to the project. Reload to check persistence. Use undo and redo to confirm the intended change. Check text fit at each aspect ratio.
3. Use the native timeline to trim or move clips. Imported scenes rescale the original animation across the edited interval. Move their captions too. The synthesized WAV keeps its original timing. Retune the source score or adjust the audio separately. Use Code to change generated geometry or scene parameters. A rendered path is redrawn on seek.
4. The imported directory is now the working copy. The original JSON stays untouched. Never regenerate on top of an edited project. Use Export in Studio or run `npm run studio -- work/edit --render work/final.mp4` to render saved defaults. Check the final video, sound and cuts. Rebuild subtitles if timing changed. Return the editable project files and requested exports.
5. Keep uploads, paid features, online speech and sharing opt-in. For Edge TTS or installed ElevenLabs CLI follow sift-video-explainer and obtain approval of the exact script, provider and voice first.

The [HyperFrames browser editor](https://hyperframes.heygen.com/packages/studio) and [local server](https://hyperframes.heygen.com/packages/studio-server) are by HeyGen and HyperFrames contributors under Apache 2.0. The Sift integration uses their official packages. The separate desktop application and hosted services are outside this package.
