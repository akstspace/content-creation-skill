# Reviewing a take

Start with `kit check`, review [machine capacity](resources.md), then run `kit sheet`. Use the sheet to judge composition. A sheet samples three moments at 12 fps and can miss the first frame, a blink or a brief slip. Render a representative short take with `--only` at the delivery size and frame rate before committing to a longer film. Save each selection under a distinct filename before rendering another.

For a closer look between sheet exposures, use `kit frames film.mjs --only turn --at 0,19-27,45`. Choose one shot. Count from frame zero of that shot at the delivery fps. Ranges include both ends. Each run saves up to 120 full-size PNGs in a new `out/frames-…` folder with a `frames.json` file listing the frame numbers, resolution, rate and local cue timing. The command uses local recordings only; other lines follow the caption timing. It draws the opening to set exposure and advances the simulation through every intermediate tick. Effects that depend on earlier draws, such as reflections on moving water, still need review in the complete export.

For a photographic match, keep a baseline and compare a reference at the same crop, lens, pose and moment. If using a generated reference, check where it changed the geometry. Pick a post and follow its shadow: align the direction with `sunRotation` and the length with `hour`. Compare the lit and shaded sides of the same surface before changing `keyLight` and `skyLight`. Set exposure and haze before grading. Inspect contact at feet, tyres and kerbs, the reflected skyline in glass and the boundaries of pools on wet paving. Repeat at a low angle and on adjacent frames to check that reflections track the scene.

## Acting and camera

- **Gaze:** Let the eyes find the target a few frames before the head. Move the chest later and by a smaller angle. For an object in the hand, aim `eyeX` and `eyeY` at it and try `converge: .25`. Release convergence when attention moves across the room. `read` and `inspect` include this change.
- **Blinks:** For a deliberate blink at 24 fps, close over roughly .07 s, hold closure for at least one frame, and open over .12 s. Check that the iris and its reflection disappear together and return without a jump. Let automatic blinks resume by deleting the override.
- **Speech:** Use `by` and the recording on the same cue. `talk` adds gestures. Delete a manual `mouth` override to let the recording control the jaw. Check a pause and the change to the next speaker, including the listener. [Dialogue checks](dialogue-checks.md) cover timing and sound.
- **Focus:** Call `S.focusAt(nearPoint, farPoint, pull)` after placing the camera. It measures depth along the viewing direction and takes a `pull` value from 0 to 1. A camera move toward a subject can change this distance even if a simultaneous change of field of view keeps the face the same size.
- **Lighting:** Compare the first two frames at every cut. A sudden light change on an otherwise steady subject can expose a missing shadow or an unlit environment. Hold `hour` and `exposure` constant when matching angles. A larger exposure gain also brightens highlights; check shaded skin and a pale surface together.

## Contact and continuity

- **Standing up:** Shift the shoulders over the feet before raising the hips. Animate `stoop` and `nod` separately from `S.sit`'s `rise`. Keep the same seat through the standing hold. View heel and toe contact from the side.
- **Hands:** Decide which hand is occupied before giving a gesture. Use `S.hold` for a separate reading prop. Check the fingertips, cuff and object edges halfway through a raise as well as at full extension.
- **Vehicles:** Keep the same `cabinSeed` across cuts. Use `driver:true` if a driver must be visible before departure. Check both wrists through the sharpest turn, the near and far shoes through a full revolution, and the passenger's position while braking. A named cyclist comes with a bicycle.
- **Animals:** Check the [available movements](../../../world/src/meshes/animals/README.md) first. Use a distinct `idleSeed` for each runtime-rigged animal. Inspect the stance feet at starts, stops and turns. Review silhouette and shadow together.

## Checking the export

Run `kit motion film.mp4 --cuts 3,6.25 --exact-cuts --strips review` when the cut times are frame-aligned. Omit `--cuts` on a single take. With approximate cut times, omit `--exact-cuts` for one frame of tolerance. Review any flagged span at native size. A near-static full frame can contain a moving eyelid or a subtle expression. For a face in the centre of a 1280 × 720 shot, try `kit motion film.mp4 --crop 320:240:480:150 --strips review/face`. The numbers are width, height, left and top in pixels. Check the opening frames manually even when the scanner ignores a planned cut.

From the Scene Kit directory, `node tools/lighting-review.mjs` checks a fixed pose under repeated illumination, a switch to daylight and a softbox. `node tools/portrait-review.mjs out/turns --turnaround woman-dress man-worker` checks head angles. Omit the face names to check all 21. Run these commands separately.
