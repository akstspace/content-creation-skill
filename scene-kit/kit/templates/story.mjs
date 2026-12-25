// A short story in a real street. Find another street with: kit place "street, city"
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }, mix = (a, b, k) => a + (b - a) * k
/** Metres to the right of the middle of the street (left is negative). This one is for walking; else: S.pavement('right', d) */
const P = 0.6

export default {
  name: 'FILM_NAME', place: '38.71093,-9.13720', month: 5, hour: 10, crowd: 0.3, music: 'cheeky',
  characters: ['mara'],
  shots: [
    {
      id: 'open', lead: 0.8, say: ['This is the shortest way to the bakery.', { text: 'It is never the fastest.', wait: 0.2 }],
      setup(S) { S.hero = S.actor('mara'); S.title = S.add('title', '<small>A small story about</small>The short cut') },
      frame(S, t, k) { S.move(S.hero, 6 + t * 1.3, P); const q = ease(k); S.shoot({ d: mix(-12, 2, q), s: mix(0, P + 0.7, q), y: mix(7, 1.9, q) }, { d: mix(24, 12, q) + t, s: P, y: 1.4 }, 42); S.title.style.opacity = ease(t / 0.7) * (1 - ease((t - S.long + 1.2) / 0.7)) },
    },
    {
      id: 'dog', say: ['Because somebody always has to say hello.'], tail: 1.2, sfx: ({ cue }) => [['pop', cue(0) + 0.6]],
      setup(S) { S.hero = S.actor('mara'); S.dog = S.put('dog'); S.hi = S.tag('bubble', S.hero, 'Not again.') },
      frame(S, t, k) { S.move(S.hero, 20, P); S.along(S.dog, [[0, 25, P + 0.4], [2.6, 21.2, P + 0.1]], t); S.lookAt(S.hero, S.dog); S.hero.act.nod = 0.3; S.shoot({ d: 23.6 - k * 0.3, s: P - 2.3, y: 1.3 }, { d: 20.7, s: P, y: 1.15 }, 46); S.hi.show = (t - S.cue(0) - 0.6) * 5 },
    },
    {
      id: 'end', say: ['Worth it.'], tail: 2.2, sfx: ({ long }) => [['ding', long - 1.6]],
      setup(S) { S.hero = S.actor('mara'); S.table = S.put('cafe-set', 30, P + 0.6, { turn: 90 }); S.dog = S.put('dog', 29.8, P - 1, { turn: 75 }); S.black = S.add('fade'); S.end = S.add('end', 'The short cut<small>Everybody in it is invented. The voice is synthetic.</small>') },
      frame(S, t, k) { S.sit(S.hero, S.table, 0); S.orbit(S.table, 125 + k * 12, 3.6, 1.45, 38); const e = ease((t - S.long + 1.3) / 0.5); S.black.style.opacity = S.end.style.opacity = e },
    },
  ],
}
