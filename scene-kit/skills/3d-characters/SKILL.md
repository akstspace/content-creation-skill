---
name: 3d-characters
description: Design 3D characters once and keep them exactly the same in every shot, scene, video and country - face, build, skin, hair, clothes, accessories, voice and manner - from one small file, with a turnaround sheet that also serves as reference for image and video generators. Use when the user wants a consistent character, a recurring cast, a mascot or presenter, a character sheet or turnaround, a cast for a series, or says that a character looks different from shot to shot.
---

# Characters that stay the same

If the request could mean a character sheet or a finished animated scene (`story-3d-video`), ask which output the user wants and wait unless they already chose or delegated. Skip this when designing a cast for a selected film.

A character is a file of facts, `characters/<name>.json`. The body is computed from those facts, so there is nothing that can drift: the same file is the same person, in Tokyo and in Nairobi, today and next year. `kit` is `scripts/kit` in the folder of this skill.

```sh
kit character faces                         # pictures of all 21 faces and 34 ways to dress; look at them first
kit character facts                         # everything a file may say
kit character new mara --face woman-dress --clothes coat-f --skin "#8a5a3c" --hair "#1a1412" --top "#2f6b4a" --pattern plaid --height 1.74
kit character sheet mara                    # eight views: turnaround, two portraits, walking, sitting
kit character list
```

Before generating a character sheet or rendering, assess available CPU, graphics, RAM and disk in the render environment. Start with one job and account for other work. See [machine guidance](../story-3d-video/references/resources.md).

Characters are looked for next to the film, in the folders above it, then in the kit (`mara`, `tomas`, `june`, `kofi` are there to use or copy).

## Steps

0. `kit character list`: is there somebody already who fits, from an earlier film of this user? Use them.
1. **Who are they?** Write `about` first: job, temper, one contradiction. It decides clothes and lines. If the user described somebody, keep to that; ask only when a choice would be wrong to guess.
2. **Look at the faces**, pick one, and shift it with `kin` (1 to 99: relatives of that face), `skin`, `hair`, `build`, `height`.
3. **Make them readable from 20 metres**: one strong colour nobody else in the film wears, one shape (scarf, cap, coat), one accessory at most. In a cast, no two share a colour or an outline.
   There are few uniforms (`man-worker`, `man-suit`, `man-coat`; no nurse, police or cook). Say the trade with a plain top in its colour, with what they hold or stand beside, the place, a label and the first line.
4. **Render the sheet and look at it.** Skin and hair believable under the light? Hat and hair not fighting? Then leave the file alone.
   Check front, three-quarter and profile views with the final `kin`, outfit and height. Look for a gap at the hair tie, a second ear or eyebrow, a dark strip under the chin, or a collar cutting into the neck. For a speaking close-up, check a blink, a head turn and the widest mouth opening in motion. See [shot review](../story-3d-video/references/shot-review.md).
5. **For a story**, what they want, their flaw and how they talk go into the story, not here: skill story-3d-video, `references/series.md`.
6. Use `say: [{ by: 'mara', text: '...' }]` for timed captions. Speech defaults to off. Follow Voices in story-3d-video before adding an approved `edge` or `elevenlabs` field to the character’s `voice`.

## In a film

```js
export default { characters: ['mara', 'tomas'], ...,
  shots: [{ setup(S) { S.mara = S.actor('mara') }, ... }] }
```

- Change of clothes: `"outfits": { "rain": { "clothes": "rain-f", "top": "#d9a22b" } }` in the same file, then `mara@rain` in `characters` and `S.actor('mara', { outfit: 'rain' })`. An outfit cannot change the face, build, skin, hair or voice.
- A film holds 22 bodies with 11 faces and 13 ways to dress, passers-by included; characters come first.
- Never change a character's file in the middle of a series. Changes reach every film that is rendered again.

## With image and video generators

Those do drift. Hold them with this skill:

1. Give the **sheet** as the reference picture, the original one every time, not the last result; errors add up otherwise.
2. Put the same block of facts, word for word, at the start of every prompt (face, hair, skin, clothes with their colours, height), then the action, place and lens.
3. Better: render the shot here first and have the generator restyle that frame. Pose, place and scale are then fixed.
4. Compare each result with the sheet: outline, main colour, hair, accessory, face. Reject on the first that is off.

## Limits and manners

- Faces are 21 photographed-looking bases with variations, not free sculpting. Hands, feet and shoes are not adjustable. All adults.
- Do not rebuild a real person, and do not pick a face to stand for a people or a faith. Cast by role; a place has all kinds of people in it.
- Say in the film that its people are invented.
