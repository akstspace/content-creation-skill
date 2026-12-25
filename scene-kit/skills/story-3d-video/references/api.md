# film.mjs

```js
export default {
  name, place: 'lat,lon',            // or a landmark: 'taj-mahal'; or studio: true, or studio: 0xe9e2d6 (colour of the room)
  month: 6, hour: 10,                // what people wear; the light. The same film looks the same in any month
  crowd: 0.3, traffic: 1, animals: 1, // 0..1
  characters: ['mara', { name: 'ben', face: 'man-polo', clothes: 'puffer' }], people: 'br', // whose people walk there, if not the country's own
  // Optional after consent: voice: { service: 'edge', name: 'en-GB-SoniaNeural', rate: 178 },
  music: 'calm',                     // cheeky, tense, false
  captions: true, fps: 24, size: [1920, 1080],
  setup(S) {},                       // for every shot, before its own
  shots: [{
    id: 'open', lead: 0.35, tail: 0.45, min: 0,          // seconds before and after the words, shortest length
    say: ['One line.', { by: 'mara', text: 'Another.', wait: 0.3, pause: 0.28, show: 'other caption' }],
    sfx: ({ cue, long }) => [['ding', cue(1), 0.6]],      // pop ding whoosh tick scratch dun; time, loudness
    setup(S) {},                                          // once: people, things, words
    frame(S, t, k) {},                                    // every frame: t seconds (below 0 while warming up), k 0..1
  }],
}
```

`frame` works everything out from `t`, never from what was there before, so that any frame can be made again. `S.cue(i)` is when line i begins, `S.long` the length of the shot. Shots are filmed apart from each other: each makes its own people and things.

Places are `d` metres along the street from the start and `s` metres to its right; negative `s` is left. In the studio the same, with the start in the middle of the room.

## People

| | |
| --- | --- |
| `S.actor(name, { like, shirt, skin, extras })` | A character by name, or somebody of the street: `like` is `face/clothes` or the beginning of it (`kit people`). Without colours they look as people do there. The same name wears the same in every shot |
| `S.move(a, d, s)` | Where they are now; walking and heading follow. 1.4 m/s is a walk, 3 a run |
| `S.along(a, [[t, d, s], ...], t)` | The same for a way with several points; for things as well |
| `S.lookAt(a, b)` | Face a person, a thing or `S.at(d, s)` |
| `S.sit(a, thing, 0)` | On a seat of a bench, chair or stall (`kit show`); any other thing: `S.sit(a, sofa, { height: 0.45, out: 0, side: 0, turn: 0 })` |
| `a.ride = true` | On a bicycle; move them 3 to 6 m/s |
| `a.act.talk .nod .cup .pockets .phone` | 0..1. `talk` drives gestures. `a.show = false` hides, `a.up` lifts |
| `a.act.mouth` | Optional 0..1 jaw opening override. Delete the override for automatic movement on recorded `say` lines whose `by` matches this actor. A zero value holds the mouth closed. |

## Things

| | |
| --- | --- |
| `S.put(id, d, s, { turn, scale, up, tall, soft, pick, shape, colour })` | Anything of `kit search`, or `'./model.glb'` next to the film. Things on a pavement face the street by themselves (`turn: 'road'`); vehicles, animals and everything in the studio face along `d`. Else `turn` in degrees to the right of the way the street runs: 0 along it, 90 right, 180 back, 270 left |
| `it.to(d, s, turn)` | Move it; without a turn it faces the way it goes. `it.show`, `it.up`, `it.scale` |
| `it.play('Eating')`, `it.do = 'sit'` | Movements of a model; animals of the stage: stand sit lie fly |
| `S.paint(it, look)` | New surface, see the skill 3d-retexture |
| `S.hold(a, it, { up, out, side, tilt, turn })` | Into the right hand; `S.clipboard(a)` is ready made |
| `S.mesh([[w, h, d, x, y, z, colour], ...])` | A prop out of boxes, when nothing fits |
| `S.zone(colour, d, s)` | Returns `(radius, alpha, d, s) => {}` for a coloured patch on the ground |

## Camera and words

| | |
| --- | --- |
| `S.shoot(from, to, fov, roll)` | `{ d, s, y }` to the same, a person or a thing |
| `S.sight('taj-mahal')` | The landmark that stands near this place, for `S.orbit` and `S.shoot`; `.room` is a distance from which all of it is in the picture. `kit search --kind landmark` |
| `S.orbit(to, angle, far, y, fov, side)` | From `far` metres: angle 0 looks them in the face, 90 from their right, 180 from behind. `side` moves them out of the middle |
| `S.tag('bubble' or 'label', on, text, up, aside)` | Words that stick to somebody; `.show` 0..1 brings them in |
| `S.add('title' / 'card' / 'clock' / 'fade' / 'end', html)` | Words on the screen; set `.style.opacity` |
| `S.pavement('right', d)`, `S.street(d)` | Middle of the pavement; name, width and distance to the houses |

`fov` is meant for a wide picture; tall ones get a wider lens and larger words by themselves. Keep people near the middle if a film should work both ways.

## Recording and continuity

`say: [{ by: 'speaker', text: 'Ready?', audio: 'voices/line.wav', show: 'Ready?' }]` uses a local recording inside the film folder. Set `by` to a declared actor name. Use `show` for translated subtitles. The recording supplies timing and mouth motion. Lines without `audio` keep the usual caption or approved speech workflow.

By default the street geometry and exposure are held for each take. For long travelling shots that need new scenery, set `lockScene: false` on the shot and check for visible detail changes. Crowd clearance runs during pre-roll. Set `clearCrowd: false` on the film to leave the opening crowd alone. `traffic: 0` removes moving traffic; parked cars remain.

Before filming, trunks and poles between camera and people are taken away, and so is what stood where you put something; `keep: true` on a shot leaves them. Passers-by keep out of the line of sight. Map data is saved in `map/` next to the film, so the street is the same in every render.
