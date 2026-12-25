// "Wrong door", from the-long-way. Made from scenes.json by `kit story film`; making it again replaces this file.
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }, mix = (a, b, k) => a + (b - a) * k
/** Metres to the right of the middle of the street where they walk */
const P = (S) => (S.path ??= 0.6)
/** Whoever says the line moves and the others listen. */
function speaks(S, t, who) { const i = S.shot.say.findLastIndex((_, n) => t >= S.cue(n) - 0.1 && t < S.cue(n) + S.cues[n].long), by = S.shot.say[i]?.by; for (const [n, a] of Object.entries(who)) { a.act.talk = n === by ? 0.85 : 0; a.act.nod = by && n !== by ? 0.12 : 0 } }
/** The camera goes to whoever speaks, always from the same side of the two, and shows both to begin with. */
function cut(S, t, who, by) {
  const i = by.findLastIndex((_, n) => t >= S.cue(n) - 0.2), a = who[by[i]], b = who.find((q) => q !== a), side = P(S)
  if (!a || !b || (i === 0 && by.length > 1)) return S.shoot({ d: (who[0].d + who.at(-1).d) / 2, s: side - 3.1, y: 1.55 }, { d: (who[0].d + who.at(-1).d) / 2, s: side, y: 1.32 }, 44)
  const way = Math.sign(b.d - a.d); S.shoot({ d: a.d + way * 1.95, s: side - 0.75, y: 1.66 }, { d: a.d, s: side, y: 1.54 }, 33)
}

export default {
  name: "01-wrong-door", place: "38.71093,-9.13720", hour: 9, month: 5, crowd: 0.2, music: "cheeky", size: [1920,1080],
  characters: ["mara","tomas"],
  shots: [
    {
      id: "title-1", min: 3, tail: 0.7, say: [{"text":"Every street has two ends. Mara has a rule about both."}],
      setup(S) { S.title = S.add('title', "<small>The Long Way</small>Wrong door") },
      frame(S, t, k) { { const q = ease(k); S.shoot({ d: mix(-10, 3, q), s: mix(-1, P(S) - 1, q), y: mix(8, 2, q) }, { d: mix(26, 18, q), s: P(S) * 0.6, y: 1.5 }, 44) }; S.title.style.opacity = ease(t / 0.7) * (1 - ease((t - S.long + 0.9) / 0.6)) },
    },
    {
      id: "walk-2", min: 3, tail: 0.7, say: [{"by":"mara","text":"Number forty-one. I know exactly where that is."}],
      setup(S) { S.mara = S.actor("mara") },
      frame(S, t, k) { S.move(S.mara, 10 + t * 1.3 - 0, P(S)); speaks(S, t, { mara: S.mara }); S.shoot({ d: 13.9 + t * 1.3, s: P(S) - 1.3, y: 1.6 }, { d: 10.3 + t * 1.3, s: P(S) - 0.00, y: 1.32 }, 39) },
    },
    {
      id: "notice-3", lead: 2, min: 4.5, tail: 0.8, say: [{"by":"mara","text":"Do not look at me like that. I am not lost."}],
      setup(S) { S.mara = S.actor("mara"); S.thing = S.put("dog", 29, P(S) + 0.4, { turn: 184 }) },
      frame(S, t, k) { S.along(S.mara, [[-1.6, 19.9, P(S) - 0.7], [1.6, 24, P(S) - 0.7]], t); if (t > 1.5) S.lookAt(S.mara, S.thing); speaks(S, t, { mara: S.mara }); { const q = ease((t - 1.9) / 0.5); q < 0.5 ? S.shoot({ d: 26.6, s: P(S) - 1.7, y: 1.6 }, { d: 24, s: P(S) - 0.7, y: 1.42 }, 34) : S.shoot({ d: 22.9, s: P(S) - 1.5, y: 1.72 }, S.thing, 36 - k * 5) } },
    },
    {
      id: "arrive-4", lead: 2.4, tail: 0.8, say: [{"by":"tomas","text":"Good morning. This is fourteen."}],
      setup(S) { S.mara = S.actor("mara"); S.tomas = S.actor("tomas") },
      frame(S, t, k) { S.move(S.tomas, 30 + 0, P(S) - 0.0); S.lookAt(S.tomas, S.mara); S.along(S.mara, [[-1.6, 22.8, P(S)], [2.9, 28.65, P(S)]], t); if (t > 2.6) S.lookAt(S.mara, S.tomas); speaks(S, t, { mara: S.mara, tomas: S.tomas }); { const q = ease(t / 3); S.shoot({ d: mix(27.4, 29.3, q), s: P(S) - mix(4.4, 3.2, q), y: 1.55 }, { d: mix(27.6, 29.4, q), s: P(S), y: 1.3 }, 42) } },
    },
    {
      id: "talk-5", min: 3, tail: 0.7, say: [{"by":"mara","text":"It says forty-one."},{"by":"tomas","text":"You are holding it the wrong way round."},{"by":"mara","text":"The street is the wrong way round.","wait":0.4}],
      setup(S) { S.mara = S.actor("mara"); S.tomas = S.actor("tomas") },
      frame(S, t, k) { S.move(S.mara, 30 - 1.35, P(S)); S.move(S.tomas, 30 - 0.00, P(S)); S.lookAt(S.mara, S.tomas); S.lookAt(S.tomas, S.mara); speaks(S, t, { mara: S.mara, tomas: S.tomas }); cut(S, t, [S.mara, S.tomas], [0, 1, 0]) },
    },
    {
      id: "sit-6", min: 3, tail: 0.7, say: [{"text":"She stayed for one roll. It took two hours."}],
      setup(S) { S.mara = S.actor("mara"); S.seat = S.put("cafe-set", 30, P(S), { turn: 270 }); S.more0 = S.put("dog", 31.5, P(S) - 0.3, { turn: 200 }) },
      frame(S, t, k) { S.sit(S.mara, S.seat, 0); speaks(S, t, { mara: S.mara }); S.shoot({ d: 30 - 0.5 + k * 0.7, s: P(S) - 3.4, y: 1.45 }, { d: 30, s: P(S), y: 0.95 }, 40) },
    },
    {
      id: "end-7", min: 3, say: [],
      setup(S) { S.add('fade').style.opacity = 1; S.end = S.add('end', "Wrong door<small>Everybody in it is invented. Any narration is synthetic.</small>") },
      frame(S, t, k) { S.shoot({ d: 0, s: 0, y: 2 }, { d: 10, s: 0, y: 2 }, 40); S.end.style.opacity = ease(t / 0.6) },
    },
  ],
}
