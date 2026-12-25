// "The smell of rain", from the-long-way. Made from scenes.json by `kit story film`; making it again replaces this file.
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }, mix = (a, b, k) => a + (b - a) * k
/** Metres to the right of the middle of the street where they walk */
const P = (S) => (S.path ??= 0.4)
/** Whoever says the line moves and the others listen. */
function speaks(S, t, who) { const i = S.shot.say.findLastIndex((_, n) => t >= S.cue(n) - 0.1 && t < S.cue(n) + S.cues[n].long), by = S.shot.say[i]?.by; for (const [n, a] of Object.entries(who)) { a.act.talk = n === by ? 0.85 : 0; a.act.nod = by && n !== by ? 0.12 : 0 } }
/** The camera goes to whoever speaks, always from the same side of the two, and shows both to begin with. */
function cut(S, t, who, by) {
  const i = by.findLastIndex((_, n) => t >= S.cue(n) - 0.2), a = who[by[i]], b = who.find((q) => q !== a), side = P(S)
  if (!a || !b || (i === 0 && by.length > 1)) return S.shoot({ d: (who[0].d + who.at(-1).d) / 2, s: side - 3.1, y: 1.55 }, { d: (who[0].d + who.at(-1).d) / 2, s: side, y: 1.32 }, 44)
  const way = Math.sign(b.d - a.d); S.shoot({ d: a.d + way * 1.95, s: side - 0.75, y: 1.66 }, { d: a.d, s: side, y: 1.54 }, 33)
}

export default {
  name: "02-the-smell-of-rain", place: "38.71143,-9.13754", hour: 17, month: 11, crowd: 0.2, music: "cheeky", size: [1920,1080],
  characters: ["tomas@rain","mara@rain"],
  shots: [
    {
      id: "title-1", min: 3, tail: 0.7, say: [{"text":"November. The parcel has seen more of the city than most people."}],
      setup(S) { S.title = S.add('title', "<small>The Long Way</small>The smell of rain") },
      frame(S, t, k) { { const q = ease(k); S.shoot({ d: mix(-10, 3, q), s: mix(-1, P(S) - 1, q), y: mix(8, 2, q) }, { d: mix(26, 18, q), s: P(S) * 0.6, y: 1.5 }, 44) }; S.title.style.opacity = ease(t / 0.7) * (1 - ease((t - S.long + 0.9) / 0.6)) },
    },
    {
      id: "arrive-2", lead: 2.4, tail: 0.8, say: [{"by":"tomas","text":"There is no forty-one. They pulled it down."}],
      setup(S) { S.tomas = S.actor("tomas", { outfit: "rain" }); S.mara = S.actor("mara", { outfit: "rain" }) },
      frame(S, t, k) { S.move(S.mara, 10 + 0, P(S) - 0.0); S.lookAt(S.mara, S.tomas); S.along(S.tomas, [[-1.6, 2.8, P(S)], [2.9, 8.65, P(S)]], t); if (t > 2.6) S.lookAt(S.tomas, S.mara); speaks(S, t, { tomas: S.tomas, mara: S.mara }); { const q = ease(t / 3); S.shoot({ d: mix(7.4, 9.3, q), s: P(S) - mix(4.4, 3.2, q), y: 1.55 }, { d: mix(7.6, 9.4, q), s: P(S), y: 1.3 }, 42) } },
    },
    {
      id: "talk-3", min: 3, tail: 0.7, say: [{"by":"mara","text":"Then I will be early when they build it again."},{"by":"tomas","text":"That could take years."},{"by":"mara","text":"Is there bread?","wait":0.6}],
      setup(S) { S.tomas = S.actor("tomas", { outfit: "rain" }); S.mara = S.actor("mara", { outfit: "rain" }) },
      frame(S, t, k) { S.move(S.tomas, 10 - 1.35, P(S)); S.move(S.mara, 10 - 0.00, P(S)); S.lookAt(S.tomas, S.mara); S.lookAt(S.mara, S.tomas); speaks(S, t, { tomas: S.tomas, mara: S.mara }); cut(S, t, [S.tomas, S.mara], [1, 0, 1]) },
    },
    {
      id: "leave-4", min: 3, tail: 1.8, say: [{"by":"mara","text":"I am not lost, you know."},{"by":"tomas","text":"No. You are not."}],
      setup(S) { S.mara = S.actor("mara", { outfit: "rain" }); S.tomas = S.actor("tomas", { outfit: "rain" }) },
      frame(S, t, k) { S.move(S.mara, 10 + t * 1.25 - 0, P(S)); S.move(S.tomas, 10 + t * 1.25 - 0.15, P(S) - 0.75); speaks(S, t, { mara: S.mara, tomas: S.tomas }); S.shoot({ d: 7 + t * 0.35, s: P(S) - 0.9, y: 1.6 + k * 0.9 }, { d: 11.5 + t * 1.25, s: P(S) - 0.4, y: 1.35 }, 42) },
    },
    {
      id: "end-5", min: 3, say: [],
      setup(S) { S.add('fade').style.opacity = 1; S.end = S.add('end', "The smell of rain<small>Everybody in it is invented. Any narration is synthetic.</small>") },
      frame(S, t, k) { S.shoot({ d: 0, s: 0, y: 2 }, { d: 10, s: 0, y: 2 }, 40); S.end.style.opacity = ease(t / 0.6) },
    },
  ],
}
