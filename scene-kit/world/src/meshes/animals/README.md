# Animal motion inventory

The kit lists 32 animal IDs. The world also has procedural versions of `dog` and `cow`, so there are 34 representations to check.

| Representation | IDs | Motion limits |
| --- | --- | --- |
| Imported, animated | `dog`, `dog-husky`, `fox`, `wolf`, `cow`, `bull`, `horse`, `horse-white`, `donkey`, `deer`, `stag`, `alpaca` | Automatic Idle / Walk / Gallop. `play(name)` takes manual control at the authored rate. |
| Imported, rigged at load | `dog-pug`, `cow-spotted`, `llama`, `sheep`, `pig`, `zebra` | Automatic breathing, head movement, blinking and four-legged walk. The pug also sniffs. No authored clips for `play(name)` or separate gallop. |
| Procedural quadrupeds | `cat`, `goat`, `squirrel`, `dog`, `cow` | Four linked legs; standing, walking, sitting and folding. The squirrel normally hops. No dedicated gallop cycle. |
| Procedural flying birds | `pigeon`, `crow`, `sparrow`, `parakeet`, `gull` | Folded and extended wings, wrist sweep and trailing feet. The sparrow normally hops. Script altitude separately from the fly pose. |
| Procedural ground birds | `chicken`, `heron` | Walking and neck articulation. These meshes lack usable extended wings. |
| Procedural swimmers | `swan`, `duck`, `cormorant`, `pelican` | Waterline origin, body and neck articulation. No feet or extended wings. |

## Contact and timing

`pose` consumes a stride phase in turns. `step` is the distance per full cycle in unscaled model metres. For a steady forward walk, advance phase by actual horizontal distance divided by `size * step`, holding phase when blocked. `walk` blends the pose from rest. The planted sole travels backwards locally at the ground speed at full blend; the swing eases forward in ground space. The solver allows up to 9% hip travel and 14% link extension before limiting reach. Rapid changes in stride, partial blends, sharp turns, slopes and excessive reaches can still cause drift. There are no persistent world-space foot anchors.

Imported models with clips estimate pace from the 65th percentile of backward foot-target speeds near the ground in each clip. The model height conversion and instance scale both affect playback. Rate is capped at 3×. Switching gaits blends poses; phases and exact contact times differ between clips. These estimates assume forward travel on level ground.

For the six imports without clips, `kit/animal-rig.mjs` measures positions in the original mesh frame (+Y forward, −Z up). Each fit specifies leg and neck pivots, stride, lift and foot timing. The rig shares weights across colour seams. Signed forward travel advances the cycle after accounting for height and instance scale. At a steady walk each sole stays planted for 62% of a cycle on level ground. The first steps are shorter. A stop lowers the feet still in the air and holds the stance feet in place. The anchors compensate along the direction of travel only. Turns, lateral travel and uneven ground can still cause drift. Use walking speeds; increasing speed only increases cadence. Travel that skips a whole swing in a single frame resets the anchors.

Blink and breathing timing follow the film clock, including `startTime` across cuts. Each instance of a species receives a different phase by insertion order. Use `S.put('sheep', 0, 0, { idleSeed: .32 })` to assign a repeatable phase even if the flock is reordered. Values range from 0 inclusive to 1 exclusive. Stride and contact timing stay independent of this setting.

## Checks

From `scene-kit`, run `node --test --test-concurrency=1 kit/animal-gait.test.mjs kit/animal-rig.test.mjs` for imported clip data, playback and skinned foot contact. From `scene-kit/world`, run `node node_modules/vitest/vitest.mjs run test/animal-gait.test.ts --maxWorkers=1 --pool=threads --no-file-parallelism` for procedural transforms. Tests use the default coat and synthetic phases. They don't exercise the population controller or render the materials.
