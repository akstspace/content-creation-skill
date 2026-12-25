---
name: story-3d-video
description: Make short narrated 3D videos (explainers, comic stories, dialogues, "how to" guides, product films, social clips; wide, vertical or square) set in a real street anywhere in the world or in an empty studio, with walking and talking characters, animals, vehicles, props, camera moves, speech bubbles, captions, voices, music and sound effects, rendered to MP4 on this computer. Also tells stories in several episodes with the same characters, keeping their looks, voices, clothes, places and history straight. Use when the user asks for a 3D video, an animated story or explainer, a series or serial with recurring characters, an episode, a story bible, a street scene, a product turntable, a storyboard in 3D, or wants an idea, situation or place told as a video.
---

# 3D story videos

A film is one script file. The kit builds the street from map data (or a studio), puts people and things in it, films every shot frame by frame and mixes voices, music and noises. `kit` is `scripts/kit` in the folder of this skill; run it from the folder where the film should be. `kit doctor` says what is missing (macOS voices, Node 22, Google Chrome, ffmpeg).

```sh
kit new short-cut --template story      # story | dialogue | product | explainer: complete small films to change
kit check  films/short-cut/film.mjs     # mistakes, in a second: unknown names, people walking too fast, empty pictures
kit sheet  films/short-cut/film.mjs     # three stills of every shot, about a minute. Look at it
kit draft  films/short-cut/film.mjs     # small video with sound
kit render films/short-cut/film.mjs     # the film, about 3 s of work per second on a quiet computer; run it in the background
```

`--only id,id` for some shots, `--vertical` for Reels and Shorts, `--square`. Results are in `films/<name>/out/`.

## Which way

| The user wants | Do |
| --- | --- |
| One film, a dialogue, an explainer, a product | The steps below |
| A story, characters who come back, a series, "the next episode" | `references/series.md`: `kit story new`, scenes in plain words, `kit story film`. Look for an existing one first: `ls stories` |
| Only a character | Skill 3d-characters |
| Only an idea so far | Offer two or three premises of one sentence each: who wants what, and what is in the way. Then one of the above |

## Before you start: what is there to work with

Do this once per task, before planning, and plan with what you find. Details and what to do when something is short: `references/resources.md`.

```sh
kit doctor        # programs, voices, picture maker
kit resources     # memory, disk, load, and how much may run at once. Again before every sheet, draft and render
kit character list; ls films characters models textures 2>/dev/null   # what earlier work left to build on
```

- `STOP` from `kit resources` means stop: do not render, tell the user what is short.
- **One heavy command at a time.** The kit shares out browsers by itself; more commands at once only wait or choke the computer.
- Cheapest first: `check` (a second), `sheet --only` one shot, whole `sheet`, `draft`, `render`. Never use a dearer step to find what a cheaper one shows.

## Steps

1. **Find the point.** One sentence: what should the viewer feel or know at the end? Check facts if the film makes claims. Write the story as in `references/story.md`: 6 to 10 shots, 45 to 80 seconds, one idea per shot, a turn, an ending that calls back to the beginning.
2. **Choose where.** Any country. Take the place from the story, not from habit: `kit place "street, city"`, then `kit scout <lat,lon>` for pictures with metres on them and the position of the pavements. At a famous building take its name instead: `place: 'taj-mahal'`, `kit scout taj-mahal` (`kit search --kind landmark` lists 42). Or `studio: true` for objects and explanations.
3. **Cast.** Characters who matter get a file (skill 3d-characters), so they stay the same. Others come from the street: `kit people <lat,lon>`.
4. **Find things** with `kit search`; what the library does not have, find by web research as the skill 3d-assets describes; new surfaces, logos and labels: skill 3d-retexture.
5. **Write `film.mjs`** from a template. Everything `S` can do is in `references/api.md`.
6. **`check`, then `sheet`, and look at the picture.** Is the face free? Is the subject where the eye goes? Does the caption cover anything that matters? Does anybody stand in a wall or a parked car? Fix, look again. Never render a film whose sheet you have not seen.
7. **`draft`**, and look at frames where something moves: `ffmpeg -ss 12 -i ... -frames:v 1 f.jpg`.
8. **`render`**, then check length, a few frames, and that there is sound: `ffmpeg -i film.mp4 -af volumedetect -f null -`. Tell the user what you could not check: you cannot hear it.

## Voices

The voices of this Mac need no internet and cost nothing. They are the default and good for drafts. `kit voices en` lists them, and says whether one of these is installed for more natural ones:

| `voice.service` | Program | What it means for the user |
| --- | --- | --- |
| `edge` | `edge-tts` | Free, no account. Every spoken line goes to Microsoft's speech service. An unofficial program: it can stop working, and the user should check its terms before commercial use |
| `elevenlabs` | `elevenlabs` (the ElevenLabs CLI, logged in) | Most natural. Every spoken line goes to ElevenLabs and uses the credits of the user's account |

1. Finish and check the film with the voices of this Mac.
2. If a program is installed, **ask the user**: which service, that all lines of the film are sent there, how many letters (`kit check` says it), and that ElevenLabs costs credits. **Use one only after a clear yes in this conversation**, for this film. Not installed: name the possibility once; install nothing and log in nowhere without being asked to.
3. After the yes: `voice: { service: 'edge', name: 'en-GB-SoniaNeural' }` in the film for the narrator (for ElevenLabs a voice id), and in the file of every character who speaks `"voice": { "name": "Samantha", "rate": 182, "edge": "en-US-AriaNeural", "elevenlabs": "<voice id>" }`.
4. `kit draft film.mjs --online-voices`, listen or let the user listen, then `kit render film.mjs --online-voices`. Without the flag nothing is sent: a draft uses the voices of this Mac, a render stops.

Recordings stay in `voices/` next to the film. The same words are not sent or paid for twice; only changed lines are.
Never use a voice cloned from a real person without that person's agreement.

## Rules

- Joke about a situation, never about a group of people. Give the other side one fair line. Somebody who is shown asking, selling or serving is a person with a job, not a villain.
- No real persons, and no real organisations as the target. Shop names on the houses come from the map; keep them out of close-ups.
- Places are not costumes: people of all kinds live everywhere. Do not reach for clichés because a prop exists.
- Trees and lamps are the usual ones of the country, not the real ones of the street. Some countries borrow the houses and shops of a neighbour; `scout` says so. People are always those of the place.
- Say at the end that people are invented and voices synthetic. The map credit in the corner has to stay.
- Do not state anecdotes as facts.
