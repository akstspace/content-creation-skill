---
name: content-creation-skill
description: Create an interactive visual explanation, diagram, slide deck, PDF, or searchable Vite and React documentation site using Sift Design. Use for architecture, code and plan reviews, comparisons, tutorials, data stories, and project recaps when the user wants a visual artifact.
license: MIT
---

# Content Creation Skill

Based on [Visual Explainer](https://github.com/nicobailon/visual-explainer) by **Nico Bailon and contributors**, © 2025 Nico Bailon. Retain the [original license](licenses/visual-explainer.txt) and visible credit. [Sift Design](https://github.com/akstspace/sift-design) supplies the default light and dark UI.

## Choose a format

For motion graphics, adjustable loops and an offline player use sift-frames. For the full local HyperFrames editor, timeline, source, assets and rendering use sift-studio. Use sift-code-art for generative vector editions, sift-plotter for single-pen print files and sift-kinetic-type for animated titles.

For a narrated lesson use sift-video-explainer. Use sift-shorts for portrait clips, sift-code-video for execution traces, sift-data-video for measured comparisons and sift-three-video for three spatial layers. Apply sift-taste for a visual critique if installed. Keep narration off unless the user approves the exact script, voice and provider. For guides, PDFs, decks and sites continue here.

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
