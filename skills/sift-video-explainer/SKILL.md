---
name: sift-video-explainer
description: Turn a technical explanation, data story or walkthrough into a captioned Sift Design MP4 and SRT. Use for video explainers, animated algorithm traces and narrated slides. Optional Edge TTS or installed ElevenLabs CLI speech requires explicit user approval.
license: MIT
---

# Sift Video Explainer

Check `content-creation-skill` for specialized formats. If a guided lesson and another approach both fit, ask which result the user wants and wait unless they already chose or delegated. Skip this step when providing the renderer for a selected skill.

Adapted from the video and visual storytelling workflows in [Visual Explainer](https://github.com/nicobailon/visual-explainer) by **Nico Bailon and contributors**, © 2025 Nico Bailon. Retain the [original license](licenses/visual-explainer.txt). The renderer uses [Sift Design](https://github.com/akstspace/sift-design).

Use sift-frames for generative motion graphics or sift-studio for a native HyperFrames editing timeline. Import a finished lesson as media in Studio. A lesson JSON file uses a different format from a Sift Frames project.

## Storyboard

Set `SKILL` to this skill's absolute directory. Read [cache.json](examples/cache.json) for a graph replay or [queue.json](examples/queue.json) for a changing data structure. The skill is self-contained. Choose figure types from [components.md](references/components.md), look up worked blocks in [catalog.json](examples/catalog.json), and use [schema.json](references/schema.json) for exact fields.

Write a new JSON source using the requested destination or a descriptive filename under `~/.agents/diagrams/`. Each chapter is a scene. Start with the consequence the viewer cares about. Use short titles, one readable figure per scene and a single narration sentence that explains what changes. Keep captions readable without audio. Include units, relevant exceptions and evidence. Mark examples clearly. Avoid real identifiers, secrets, unapproved media and personal information.

Use one changing figure per scene. Graph replays, sequence messages, frame snapshots and step walkthroughs advance in order. Use one scene for each important beat if narration needs tighter synchronization. Avoid controls that require the viewer to click. Check the layout in the intended orientation. Split any dense scene instead of shrinking the text.

## Render

Use Node 22.13+ or 24, Playwright with Chromium, and FFmpeg with H.264 support. In a full repo checkout run `npm ci` and `npx playwright install chromium`. A standalone installation can use a trusted tools folder with `npm install --no-save playwright @ffmpeg-installer/ffmpeg` and `npx playwright install chromium`. Run from that folder with absolute paths. Use an installed FFmpeg on PATH where available.

```sh
node "$SKILL/scripts/video.mjs" scenes.json --check
node "$SKILL/scripts/video.mjs" scenes.json lesson.mp4
```

The default video is silent, with burned-in captions and a matching SRT. Use `--portrait` for 1080 × 1920, `--dark` for Sift dark or `--reduced` for cuts without spatial motion. Supply `--root /path/to/repo` to verify optional code citations. Use fresh filenames. The renderer extends scene duration for replay events and long speech.

## Consent before speech

Follow the [shared audio guidance](../content-creation-skill/references/video-audio.md). Offer Edge TTS setup with permission and ElevenLabs only when installed.

If narration is wanted, follow [voice.md](references/voice.md). Check which CLIs are installed with a local path lookup. Show the exact script, voice, provider and potential cost. Ask the user before sending any text or making any provider call. Wait for an explicit yes covering this run. A CLI, stored login, plan code or default choice is never consent. With no consent, keep the captioned version silent. Never silently switch providers or retry a paid request. Do not install a speech CLI or change account settings as a side effect.

## Check and deliver

Inspect the opening, every change of state, final frame, transition timing, caption wrapping and scene boundaries. Confirm dimensions, frame count, audio presence or absence and final SRT time against the MP4 using a local media inspector. For approved narration check intelligibility and synchronization. Report any unverified part. Return the MP4, SRT and editable JSON paths. Credit Nico Bailon's Visual Explainer and Sift Design in the handoff or accompanying description.
