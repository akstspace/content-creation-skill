// Two people talking, each with a voice of their own: `by` says who speaks. Words, captions, mouths and cameras follow.
const LINES = [
  { by: 'kofi', text: 'Is this the bread everybody talks about?' },
  { by: 'tomas', text: 'It is bread. People do the talking.' },
  { by: 'kofi', text: 'So what is the secret?' },
  { by: 'tomas', text: 'You get up at three in the morning.', wait: 0.4 },
  { by: 'kofi', text: 'I will take two.', wait: 0.5 },
]
/** Metres to the right of the middle of the street: the pavement, as `kit scout` shows it */
const P = 5.4
/** Who is speaking at time t */
const speaker = (S, t, part) => part.findLast((_, i) => t >= S.cue(i) - 0.15) ?? part[0]
const both = (S) => { S.k = S.actor('kofi'); S.t = S.actor('tomas'); S.put('fruit-stall', 15.2, P + 0.6, { turn: 270 }) }
const stand = (S) => { S.move(S.k, 12, P); S.move(S.t, 13.5, P); S.lookAt(S.k, S.t); S.lookAt(S.t, S.k) }
const talk = (S, who) => { S.k.act.talk = who === 'kofi' ? 0.9 : 0; S.t.act.talk = who === 'tomas' ? 0.9 : 0; S.k.act.nod = who === 'tomas' ? 0.15 : 0 }

export default {
  name: 'FILM_NAME', place: '19.41246,-99.17092', month: 9, hour: 9, crowd: 0.25, music: 'calm', characters: ['kofi', 'tomas'],
  shots: [
    { id: 'two', say: LINES.slice(0, 2), setup: both, frame(S, t, k) { stand(S); talk(S, speaker(S, t, LINES.slice(0, 2)).by); S.shoot({ d: 12.7 + (k - 0.5) * 0.4, s: P - 2.9, y: 1.55 }, { d: 12.75, s: P, y: 1.35 }, 46) } },
    { id: 'kofi', say: LINES.slice(2, 3), setup: both, frame(S, t) { stand(S); talk(S, 'kofi'); S.shoot({ d: 13.9, s: P - 0.6, y: 1.7 }, { d: 12, s: P, y: 1.55 }, 32) } },
    { id: 'tomas', say: LINES.slice(3, 4), tail: 1, setup: both, frame(S, t) { stand(S); talk(S, t > S.cue(0) ? 'tomas' : ''); S.shoot({ d: 11.6, s: P - 0.6, y: 1.7 }, { d: 13.5, s: P, y: 1.55 }, 32) } },
    { id: 'out', say: LINES.slice(4), tail: 1.6, sfx: ({ cue }) => [['ding', cue(0) + 0.9]], setup: both, frame(S, t, k) { stand(S); talk(S, t > S.cue(0) ? 'kofi' : ''); S.shoot({ d: 12.7, s: P - 3 - k * 0.4, y: 1.6 + k * 0.3 }, { d: 12.75, s: P, y: 1.35 }, 46) } },
  ],
}
