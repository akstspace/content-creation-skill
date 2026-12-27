# scene-kit

A 3D world, people, things and cameras for making films from a script, for people and for AI agents.

**[Build an original indoor or outdoor set](skills/story-3d-video/references/environments.md)** · [Starting templates](kit/templates) · [Camera and acting API](skills/story-3d-video/references/api.md)

**[Direct a performance](skills/story-3d-video/references/presets.md)** · [Review a take](skills/story-3d-video/references/shot-review.md) · [Review all 21 faces](tools/portrait-review.mjs) · [Animal motion inventory](world/src/meshes/animals/README.md)

**[Collisions, breakable props and water](skills/story-3d-video/references/physics.md)** · `node kit/kit.mjs physics sedan --json` · [Audit solver contacts](tools/physics-catalog-review.mjs) · [Render the asset library](tools/asset-review.mjs)

The director automatically registers catalog placements and actors after setup. Use `physics:false` on a shot to register only selected bodies, or on a placement to exclude it. `S.physics({sfx:.5})` enables material-specific collision sounds. Configure weather in `weather:{wind:1,wetness:.4}`. Outdoor grading adapts to sun height, weather and the surroundings; `effects:{locationGrade:0}` disables that adjustment. Explicit effect values take precedence.

Mapped films and custom sets with `lighting:'daylight'` share [outdoor lighting defaults](kit/exterior.json). The clock defaults to 16.58 solar hours. Exposure follows the sun through dusk and night. Set `effects:{sunRotation:0}` for the geographic sun direction or `exposure:'auto'` to meter the opening frame. [Lighting controls](skills/story-3d-video/references/api.md#lighting-and-reflections) · [Test a new exterior](tools/exterior-review.mjs)

Use `weather:'rainy'` on an outdoor shot. Add `weatherSound:.45` for matching ambience. Trigger local effects from actions with `S.sfx('door-latch')` or schedule them by time. Run `node kit/kit.mjs sfx step --json` to find footsteps and their lengths. [Weather and action sounds](skills/story-3d-video/references/weather.md) · [Sound library](kit/library/sfx/index.json)

```sh
npm ci --ignore-scripts
npx playwright install chromium --only-shell
node kit/kit.mjs voices        # installed providers; speech defaults to off
node kit/kit.mjs doctor        # is everything there
node kit/kit.mjs help          # everything it can do
```

| Skill | For |
| --- | --- |
| `skills/story-3d-video` | Films: streets anywhere in the world or a studio, wide, vertical, square |
| `skills/3d-assets` | Finding things: 386 models, including 100 landmarks, and 12 materials on this computer, searched with plain words |
| `skills/3d-characters` | People who stay the same in every shot and every film |
| `skills/3d-retexture` | New surfaces, logos and paint jobs for existing models |

Link the folders in `skills/` into the skill folder of an agent; each has `scripts/kit`, which finds its way back here.

- `kit/`: the command, the director that runs in the page, search, checker, renderer. `kit/library/`: indexes and thumbnails
- `world/`: the source of the streets, houses, people and things; `stage/`: what is built from it. `models/`, `materials/`: what the library adds to it. `characters/`: people to use or copy. `stories/`: stories in episodes, with an example. `cache/`: maps of scouted streets, safe to delete
- `tools/build-library.mjs`: measure and photograph the stage's things again; names are in `tools/words.txt`
- `tools/landmarks/`: offline recipes and shared textures. Keep these with the kit. The local server builds self-contained GLBs when requested, retaining up to 32 MiB for reuse. `node tools/landmarks/make.mjs tokyo-tower` exports a GLB to `models/landmarks/` for use in other software. Omit the ID to export all 100. To change the map after editing recipes run `node tools/landmarks/make.mjs --survey`, then `tools/build-stage.sh` and `node tools/build-library.mjs --only <id>`.
- `tools/asset-review.mjs`: capture lit studio contact sheets and framing checks in an output directory. For a small review use `node tools/asset-review.mjs --only sedan,crates,tree:oak --out out/review`.
- `kit/physics.mjs`: automatic per-shot physics for placed assets and actors. The local stage loads the pinned [Rapier 3D](https://rapier.rs/) WebAssembly module on demand. After updating, refresh dependencies with `npm ci --ignore-scripts` in `scene-kit/`.
- `tools/physics-review.mjs`: run a collision twice in the stage, compare simulation results with and without skipped draws, and save sample frames for inspection.
- `tools/build-stage.sh`: tests `world/` and builds `stage/` from it. First run `npm ci --prefix world --ignore-scripts` from `scene-kit/`.
- `kit.json`: the command that turns a prompt into a PNG, for `kit texture --prompt`. Or set `SCENE_KIT_IMAGE`

Map data: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) ([ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)), through OpenFreeMap and OpenMapTiles. Keep film credits visible. See [third-party notices](licenses/).
