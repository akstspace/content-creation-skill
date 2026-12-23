# Research behind the video skills

The starting point is Nico Bailon's [Visual Explainer](https://github.com/nicobailon/visual-explainer). See [credits](../CREDITS.md) for licensing and provenance. The following references informed the new workflows. The new specialist instructions are original. No additional agent packs are required.

| Reference | Decision in Sift |
| --- | --- |
| [Remotion skills](https://github.com/remotion-dev/skills) and [caption workflow](https://github.com/remotion-dev/skills/blob/main/skills/remotion-captions/SKILL.md) | Keep captions as editable timed data. Compare the final subtitle endpoint to encoded media duration. |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | Treat a scene as a function of time. The Three.js renderer seeks directly by frame and reuses held frames. |
| [Three.js skills](https://github.com/emiliodominguez/threejs-skills) and [Three.js](https://github.com/mrdoob/three.js) | Pick a projection for the comparison. Orthographic projection keeps the three layers the same apparent size at rest. |
| [Frontend design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | Start with a content-specific reading order. Make measurements, code or a diagram the main composition. |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | Choose a deliberate visual emphasis and compare rendered states. Keep Sift's palette and typography. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Separate visual critique from technical checks. Trace a single user task, correct problems, then inspect the same states again. |
| [Edge TTS](https://github.com/rany2/edge-tts) and [ElevenLabs CLI](https://github.com/elevenlabs/cli) | Keep online speech separate from local rendering. Review the script and provider before synthesis, then time each scene to its audio. |
