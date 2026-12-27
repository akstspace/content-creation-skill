# Stories with the same people

For anything longer than one film: a series, a serial for social media, a brand's cast, a children's story in parts, a campaign. For a single film with recurring people the same files work with one episode.

Everything is in one folder, and the story is worked out from files, not from memory. Any agent can go on where another one stopped.

```
stories/<name>/
  story.json            premise, people and what they want, places, look, what comes back, what has happened
  characters/*.json     how each of them looks and sounds; made once (skill 3d-characters)
  episodes/01-.../      scenes.json: the episode in plain words   film.mjs: made from it   out/: pictures and films
```

Run the commands below in your private workspace, outside the public repository.

## Making one

```sh
kit story new example-series                # then go into stories/example-series and stay there
kit character new mara ...                  # each of them once; then kit character sheet mara
kit story episode "Opening day"             # scenes.json with a shape to fill in
kit story check                             # after every change: does it still fit together
kit story film 01                           # scenes to film.mjs
kit check episodes/01-opening-day/film.mjs  # then sheet, look at it, draft, render, as for any film
kit story lock                              # after rendering
```

1. **People before plot.** For each: what they **want**, the **flaw** that keeps them from it, how they **talk** (with one line they would say), and what is between them and each other. A scene is two wants that do not fit. Two or three people are enough for a series.
2. **Make them once.** Different faces, main colours, outlines and voices, so that they are told apart from afar and with closed eyes. Render the sheets, look, and leave the files alone.
3. **Places.** Scout two or three. Leave `hour` out for the shared late-afternoon light, or set it on a place and override it per episode. Give `side` (metres to the right of the middle) where `kit scout` shows room to walk. The same place at the same hour feels like home; change one thing at a time.
4. **Things that come back.** An object, a sentence, an animal. Each time they mean a little more.
5. **Write the episode** as scenes (below). `kit story brief` first: it says on one page who everybody is and what has happened.
6. **Read the lines aloud in your head, one person at a time.** If two people could swap lines, rewrite one.

## Shape of an episode

About a minute, 5 to 8 scenes: **where** (one breath) → **want** → **obstacle** → **tries, and it gets worse** → **turn** (they see it another way) → **last line**, which calls back to the first. Something is different at the end: write it into `changes`. Nothing changed means it is not an episode yet.

Over a series: each episode answers its own question and leaves the big one open. Let people learn slowly and forget again. The last episode uses only what the earlier ones planted.

## Scenes

```json
{ "title": "Opening day", "place": "street", "summary": "...", "changes": "...", "scenes": [
  { "stage": "title", "say": ["The curtain goes up at noon."] },
  { "stage": "arrive", "who": ["mara", "tomas"], "say": [{ "by": "tomas", "text": "We've sold every seat." }] },
  { "stage": "talk", "who": ["mara@rain", "tomas"], "say": [{ "by": "mara", "text": "Where's the cast?", "wait": 0.6 }] },
  { "stage": "end", "text": "Opening day" } ] }
```

`stage` is one of:

| | |
| --- | --- |
| `title` | The street, coming down from above, with the title |
| `walk` | They walk towards us, the camera goes before them |
| `arrive` | The first one walks up to the others |
| `talk` | Two or three talk. First both, then whoever speaks, always from the same side |
| `sit` | They sit; `on` is a thing with seats, `cafe-set` if nothing is said |
| `notice` | The first one stops and sees `thing`; then we see it |
| `show` | `thing` alone |
| `think` | One person, slowly closer. For the turn |
| `leave` | They walk away from us |
| `end` | Black, and the last words |

- `say`: lines with `by` are spoken by that person in their own voice, with `wait` for a pause before; lines without are the narrator. Narrate only what cannot be seen or said.
- `who`: `mara@rain` is Mara in her outfit `rain`. `with: ["dog"]` puts more things or animals there. `at`: metres along the street, if it should not simply go on. `sound`: a noise at the beginning. `later: true`: time has passed since the scene before.
- Making the film again replaces `film.mjs`. Change scenes as long as they are enough; for a special camera or trick change `film.mjs` afterwards, everything in `api.md` works there, and do not run `story film` again for that episode.

## The same people, always

- **Clothes**: `outfits` in the person's own file, `"outfits": { "rain": { "clothes": "rain-f", "top": "#d9a22b" } }`. An outfit can only change clothes; face, build, skin, hair and voice cannot be changed by accident.
- **`kit story lock`** after the first render takes a print of how each of them looks. From then on `kit story check` says when somebody was changed.
- `check` also finds: two people with the same face, voice or colour; clothes that change from one scene to the next without time passing; somebody speaking who is not there; lines said before; places, things and people that do not exist; an episode without anybody the viewer knows.
- Describing a person again in words is how they drift. Use the name, and the sheet as reference for other tools (skill 3d-characters).

## Going on with a story

`kit story brief`, then the last episode's `scenes.json`, then look at its sheet. Ask the user only what the files do not answer: what should this episode do that the others did not? Offer two or three premises of one sentence each, let them choose, then write.

## Care

Invented people only. Nobody stands for a people, a faith or a trade. Jokes are on what someone wants, never on what someone is. For children: no threat without help in reach, and a calm end.
