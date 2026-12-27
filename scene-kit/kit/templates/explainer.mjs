// An idea in three steps, with things to look at instead of slides.
const STEPS = [['Collect', 'bin-wheelie', 'Everything starts in one bin.'], ['Sort', 'container-glass', 'Glass goes one way, the rest another.'], ['Return', 'crates', 'And clean bottles come back in a crate.']]
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }, at = (i) => (i - 1) * 3.2

export default {
  name: 'FILM_NAME', studio: 0xdfe7e4, hour: 11, music: 'calm', characters: ['june'],
  shots: [
    { id: 'open', say: ['Where does an empty bottle go?'], tail: 0.8, setup(S) { S.j = S.actor('june'); S.b = S.put('wine-bottles', -0.2, 0.9) }, frame(S, t, k) { S.move(S.j, 0, 0); S.lookAt(S.j, S.at(-5, 0.6)); S.j.act.talk = 0.6; S.shoot({ d: -3.6 + k * 0.4, s: 0.5, y: 1.3 }, { d: 0, s: 0.45, y: 0.82 }, 34) } },
    {
      id: 'steps', physics: false, say: STEPS.map(([, , text]) => text), tail: 1, sfx: ({ cue }) => STEPS.map((_, i) => ['pop', cue(i)]),
      setup(S) { S.all = STEPS.map(([word, id], i) => { const it = S.put(id, 0, at(i), { turn: 180 }); return [it, S.tag('label', it, `${i + 1}. ${word}`, 2)] }) },
      frame(S, t) { let to = 0; STEPS.forEach((_, i) => { const q = ease((t - S.cue(i)) * 2.2); S.all[i][0].scale = Math.max(0.001, q); S.all[i][1].show = q * (i === STEPS.length - 1 || t < S.cue(i + 1) - 0.3); if (i) to += ease((t - S.cue(i) + 0.3) / 0.8) }); const s = at(to); S.shoot({ d: -6.4, s, y: 1.9 }, { d: 0, s, y: 0.95 }, 34) },
    },
    { id: 'end', min: 3, sfx: () => [['ding', 0.3]], setup(S) { S.c = S.add('card', STEPS.map(([w], i) => `<div><b>${i + 1}</b>${w}</div>`).join('')); S.j = S.actor('june') }, frame(S, t) { S.move(S.j, 0, 1.2); S.lookAt(S.j, S.at(-5, 1)); S.shoot({ d: -4.6, s: 0.2, y: 1.45 }, { d: 0, s: 0.2, y: 1.1 }, 38); [...S.c.children].forEach((e, i) => (e.style.opacity = ease((t - 0.3 - i * 0.35) * 3))) } },
  ],
}
