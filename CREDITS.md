# Credits and provenance

## Original project

**[Visual Explainer](https://github.com/nicobailon/visual-explainer) by [Nico Bailon](https://github.com/nicobailon) and contributors** is the foundation of this project. Copyright © 2025 Nico Bailon. Distributed under the [MIT license](licenses/visual-explainer.txt).

Credit goes to Nico and the original contributors for the agent skill concept, figure-led HTML explanations, architecture and state walkthroughs, comparison and review workflows, slide and video approach, source verification and related examples. This independent adaptation draws on [upstream revision 916b212](https://github.com/nicobailon/visual-explainer/tree/916b21212eac7ed002d00ef5dd12695099775521). The guide and video explainer skills carry the original [file and line reader](https://github.com/nicobailon/visual-explainer/blob/916b21212eac7ed002d00ef5dd12695099775521/plugins/visual-explainer/kit/files.mjs) and license. The skill instructions, example collection, JSON format, React reader, site generator, print export and video tools here are specific to this adaptation. The project has no official affiliation with the upstream authors.

## Sift Design

The [Sift Design contributors](https://github.com/akstspace/sift-design) created the palettes, typography, spacing, motion settings and animated React components. This project uses the original files in [tokens](tokens) and [packages/ui](packages/ui) from [Sift Design revision c069e14](https://github.com/akstspace/sift-design/tree/c069e147fd010e7c4c3dc5e0386ddee56b779259). See the [Sift license](licenses/Sift-Design.txt), [original credits](licenses/Sift-Credits.md) and [shadcn license](licenses/shadcn.txt).

Albert Sans, IBM Plex Sans and IBM Plex Mono are distributed under the licenses in [tokens/fonts](tokens/fonts). The reader uses React, Motion, Radix, Tailwind, Tabler Icons, Dagre and Recharts. Bundled notices accompany the generated HTML. The validator uses [Zod](skills/content-creation-skill/licenses/Zod.txt).

## Sift Frames Studio

[HyperFrames](https://github.com/heygen-com/hyperframes) is by **HeyGen, Inc. and HyperFrames contributors**, copyright 2026 HeyGen, Inc. The [browser editor](https://github.com/heygen-com/hyperframes/blob/main/packages/studio/README.md), CLI, local Studio server, composition format and runtime are their work under the [Apache License 2.0](licenses/HyperFrames.txt). The browser editor and CLI are installed from npm at version 0.10.63. Keep the upstream notices when distributing a built Studio.

This project mounts the official React editor, runs its matching local server and applies Sift theming. [The build integration](studio/build.mjs) adapts the editor’s composition and audio controls, labels, heading order and phone panel behavior. [The accessibility adapter](studio/accessibility.ts) handles live dock and timeline changes. The sketchbook, frame renderer, procedural drawings, keyframe format, synthesized score, project importer and specialist instructions are local contributions. See the [research notes](docs/influences.md) for the upstream skill and art references. This is an independent integration.

## Export and review tools

Thanks to the maintainers of Vite, Playwright, FFmpeg, [edge-tts](https://github.com/rany2/edge-tts), [ElevenLabs CLI](https://github.com/elevenlabs/cli), axe-core, PDF.js and [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus. Speech tools are optional and use the reader's own provider setup.

New contributions use the [MIT license](LICENSE). Retain all applicable upstream notices when redistributing.

The layered video uses [Three.js](https://github.com/mrdoob/three.js) under its MIT license. The cache example narration was synthesized with Microsoft Edge TTS using en-US-AriaNeural. See [related creative skills](docs/influences.md) for additional influences.
