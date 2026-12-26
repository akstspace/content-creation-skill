# Acting presets

Use `S.preset(actor, time, nameOrSequence, options)` every frame. Time is in seconds from the start of the performance. You can scrub backwards, change the frame rate, or pass `t + startTime` to carry the action through a camera cut. Hold the first pose before the start and the last pose after the end.

```js
S.move(S.mara, 0, 0)
S.lookAt(S.mara, S.at(4, 0))
S.preset(S.mara, t, ['listen', 'present', 'realize'], { transition: .28 })
```

Each pair gets an eased transition between its endpoint poses. Default `transition` is .28 seconds; 0 makes a hard cut. Default `speed` is 1; choose a positive multiplier. Total duration is `(sum of durations + transition * (count - 1)) / speed`. The sequence above runs 6.66 seconds. `intensity` (0–1, default 1) scales the pose, preserving complete blinks and wrist timing.

| Intent | Names and duration in seconds |
| --- | --- |
| Greeting | `recognition` 2.15, `welcome` 2.65, `farewell` 2.8 |
| Responding | `listen` 2.4, `agree` 1.35, `decline` 1.6, `doubt` 1.9, `question` 1.9, `shrug` 1.95 |
| Presenting | `present` 2.3, `explain` 2.75 |
| Thinking | `consider` 2.6, `realize` 1.4, `resolve` 1.85 |
| Looking | `search` 2.8, `glanceBack` 2.25, `read` 2.9, `inspect` 2.6 |
| Reacting | `startle` 1.32, `relief` 2.2, `chuckle` 1.85, `shy` 2.3, `apologize` 2, `worry` 2.1, `disappointed` 2.55, `tired` 2.7 |

Presets take control of gaze, eyelids, brow, smile, head angles, chest turn, stoop, shrug and gestures on both hands. Unused controls return to neutral, including automatic blinks and gaze overrides (set `a.act.blink = a.act.eyeX = a.act.eyeY = undefined` afterwards to resume automatic motion). Walking, props, speech aperture and `talk` remain independent. Hands with props skip open gestures; leave the right hand free for the wave. Use `S.perform` **after** the preset to override specific tracks. For custom curves, `tilt` rolls the head and `turn` swivels the chest (radians); `shrug` lifts both shoulders and `offer`/`offerLeft` reach with an open palm (0–1).

`read` and `inspect` draw both pupils inward for a nearby subject. Other presets return `converge` to zero. Delete `a.act.converge` after a performance to restore automatic near focus for the phone grip. Camera focus (`S.focus`) is independent of the actor's eyes.

For a close-up, replace the sequence in the example with `S.preset(S.mara, t, 'recognition')` and frame the actor with `S.shoot({d:1.75,s:.12,y:1.59}, {d:0,s:0,y:1.48}, 23)`. The [editable curves](../../../kit/presets.mjs) specify the duration of each performance.
