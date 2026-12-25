// One thing in an empty studio: turn, detail, new surfaces, end. Change THING to anything from `kit search`.
const THING = 'armchair', SURFACES = ['tex:leather-brown', 'tex:felt-wool', 'tex:herringbone']
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }

export default {
  name: 'FILM_NAME', studio: 0xe9e2d6, hour: 11, music: 'calm',
  shots: [
    { id: 'turn', say: ['A chair for people who finish the chapter.'], tail: 1, setup(S) { S.it = S.put(THING) }, frame(S, t, k) { S.orbit(S.it, -50 + 75 * ease(k), 3.1, 1.3, 30) } },
    { id: 'detail', say: ['Carved by hand. Sat in by everybody.'], tail: 0.6, setup(S) { S.it = S.put(THING); S.tag('label', S.it, 'Oak frame', 1.12).show = 1 }, frame(S, t, k) { S.orbit(S.it, 35 - 12 * k, 1.7, 0.95, 30) } },
    {
      id: 'choice', say: ['Leather.', 'Felt.', 'Or herringbone.'], tail: 1.2, sfx: ({ cue }) => [0, 1, 2].map((i) => ['tick', cue(i)]),
      setup(S) { S.all = SURFACES.map((material) => S.paint(S.put(THING), { material, size: 0.6 })) },
      frame(S, t, k) { const n = t < S.cue(1) ? 0 : t < S.cue(2) ? 1 : 2; S.all.forEach((c, i) => (c.show = i === n)); S.orbit(S.all[0], 20 + 20 * k, 3, 1.2, 30) },
    },
    { id: 'end', min: 2.6, sfx: () => [['ding', 0.4]], setup(S) { S.it = S.put(THING); S.t = S.add('title', '<small>From October</small>The Chapter') }, frame(S, t, k) { S.orbit(S.it, 30, 4.4 - 0.3 * k, 1.3, 30, 0.9); S.t.style.opacity = ease(t / 0.5) } },
  ],
}
