---
name: content-creation-skill
description: Choose the best content creation workflow for visual guides, videos, animation, 3D scenes, artwork, editing or critique. Use when the format or specialist is unclear. Create interactive visual explanations, diagrams, slide decks, PDFs and searchable Vite and React documentation sites using Sift Design.
license: MIT
---

# Content Creation Skill

Based on [Visual Explainer](https://github.com/nicobailon/visual-explainer) by **Nico Bailon and contributors**, © 2025 Nico Bailon. Retain the [original license](licenses/visual-explainer.txt) and visible credit. [Sift Design](https://github.com/akstspace/sift-design) supplies the default light and dark UI.

## Choose a skill

For every video request, follow the [shared audio guidance](references/video-audio.md) across all selected skills. Speech defaults to off. Carry the user's audio choices through handoffs.

Before creating anything, identify the requested result, audience, source material and constraints (format, aspect ratio, sound, editability and privacy). Use prior answers. Honor an explicit skill choice when compatible. If it conflicts with a requirement, explain the conflict and ask which to prioritize.

Choose the most specific workflow that covers the result. A subject alone is insufficient: a PDF about code belongs here; a video tracing each line belongs to `sift-code-video`. A shared renderer or helper is part of a workflow. For example, a 3D film with a recurring presenter uses `story-3d-video` with `3d-characters` as needed. If the user asks for multiple outputs, route each separately.

Treat aspect ratio as an output setting of the chosen workflow. For revisions, reuse approved assets and render only the parts that changed. If a dependency fails, explain the constraint and get approval before changing the medium, visual style or service.

**If two or more distinct approaches still fit, ask one focused question and wait for the user's answer before drafting, installing or rendering.** Describe the visible difference in plain language. Recommend one with a short reason when the brief supports it. If the user delegates the choice, state your choice and proceed. Carry the decision forward unless requirements change.

| Desired result | Primary skill |
| --- | --- |
| Interactive HTML guide, diagram, slides, PDF or searchable React docs | `content-creation-skill` |
| Captioned walkthrough or narrated lesson with changing figures | `sift-video-explainer` |
| Phone-first portrait lesson with short beats, readable muted | `sift-shorts` |
| Line-by-line code execution, control flow and debugging | `sift-code-video` |
| Chart-led video explaining measured values and trends | `sift-data-video` |
| Silent nine-second exploded view of exactly three labeled layers | `sift-three-video` |
| Staged 3D film, camera tour, character story or product turntable | `story-3d-video` |
| Find a 3D model, landmark, prop or material | `3d-assets` |
| Design a reusable character or turnaround sheet | `3d-characters` |
| Change a model's surface, colors, labels or textures | `3d-retexture` |
| Custom motion graphics, keyframes, loops or seekable offline player | `sift-frames` |
| Edit media in a multitrack timeline or export saved Studio edits | `sift-studio` |
| Seeded generative art or editable algorithmic SVG editions | `sift-code-art` |
| Animated lettering, titles or credits where words drive the motion | `sift-kinetic-type` |
| Physical-size single-pen paths, plotter drawings or engraving proofs | `sift-plotter` |
| Critique visual hierarchy, motion, readability or accessibility | `sift-taste` |

Examples of unresolved choices:

- “Make a 3D video of our three-layer sensor.” → “Should the layers separate with labels so viewers can see how they fit, or should the camera orbit the finished sensor to show its design?”
- “Make a video about this benchmark script.” → “Should viewers follow the code line by line or compare the measured results in charts?”

For a specialist, load its `SKILL.md` and follow that workflow. If unavailable, explain what is missing and ask before substituting a different result. Keep narration off unless the user approves the exact script, voice and provider. Continue below only for `content-creation-skill` outputs.

## Decide what to show

Read the material that supports the user's question. For an existing product, preserve features, data ownership, storage, routes and user terminology. Pick a single insight for the opening screen. Show the mechanism with concrete inputs, outputs and a verb on each edge. Give each figure one claim and put units, timeframe, assumptions and provenance beside the evidence. Distinguish observations, estimates, proposals and open questions. Avoid made-up measurements.

Use [workflows.md](references/workflows.md) for reviews, recaps, comparisons, tutorials, slides and documentation. Choose the fewest figures that answer the question. Consult [components.md](references/components.md) by family. For a precise example run `node "$SKILL/scripts/render.mjs" --example state-machine`, substituting the desired type. Use `--list` to discover types. Read [schema.json](references/schema.json) only for detailed validation constraints.

## Author a source

Set `SKILL` to the absolute folder containing this SKILL.md. Use Node 22.13+ or 24. Keep the editable JSON with the requested output, defaulting to a new descriptive file under `~/.agents/diagrams/` when no destination was given. Choose a fresh output name for each export. Do not edit the bundled examples.

```json
{
  "title": "What skips a database read?",
  "summary": "The cache answers a fresh lookup.",
  "mode": "article",
  "chapters": [{
    "id": "hit",
    "title": "The second request reuses the result",
    "blocks": [{
      "type": "flow",
      "title": "A cache hit",
      "nodes": [{"label":"Reader","icon":"client"},{"label":"Cache","icon":"cache"}],
      "edges": [["Reader","checks","Cache"]],
      "caption": "The database stays idle while the copy is fresh."
    }]
  }]
}
```

Use plain text. Each chapter needs a title and blocks. Each block needs a type, title and its specific fields. Supply `source` for a readable attribution. Optional `at` accepts a real repo-relative path and line number. Add `--root /path/to/repo` on every command that validates those citations. The original Visual Explainer file reader checks existence and line range. Verify the claim against the actual content yourself.

Keep secrets, account data, private paths and unapproved images out of the document. HTML embeds the entire source, including collapsed material. A PDF can reveal hidden answers. Preserve source attribution and remove sensitive metadata from approved illustrations.

## Render and verify

```sh
node "$SKILL/scripts/render.mjs" guide.json --check
node "$SKILL/scripts/render.mjs" guide.json guide.html
node "$SKILL/scripts/render.mjs" guide.json guide.pdf
node "$SKILL/scripts/render.mjs" guide.json --site manual
```

- Choose the requested formats. Default to one self-contained HTML document. For slides use `mode: "deck"`. For a searchable offline handbook use `mode: "docs"`. HTML and site scaffolding work with Node alone.
- PDF uses Playwright and Chromium. It starts with a title and contents page, starts chapters on new pages and adds footer page numbers. See [exports.md](references/exports.md) for setup, print behavior, building the generated site and checking the result. For an actual MP4, use the separate sift-video-explainer skill when available.
- Resolve validation errors in the source and render again. Check the artifact, including the important interaction, first and final chapter, exact figures, dark theme, narrow layout and reduced motion. For a site run the production build. For PDF inspect page boundaries and plotted endpoints. Report any check you could not run.
- Return the requested artifact paths and editable source with the main finding. Publishing requires the user's authorization.
