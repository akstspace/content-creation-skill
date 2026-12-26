// Seconds, radians, normalized expressions. All beats are seekable. Eyes
// generally acquire a target before the neck, and shoulders settle last.
const keys = (...pairs) => Array.from({ length: pairs.length / 2 }, (_, i) => pairs.slice(i * 2, i * 2 + 2))
const blink = at => keys(at - .065, 0, at, 1, at + .042, 1, at + .165, 0)
const beat = (duration, tracks) => ({ duration, tracks })
export const presets = {
  recognition: beat(2.15, {
    eyeX: keys(0, -.38, .22, -.38, .31, .48, .56, .06, 1.65, .05, 1.77, -.04),
    look: keys(0, -.18, .29, -.18, .65, .09, 1.8, .075), blink: blink(.34),
    brow: keys(.3, 0, .57, .68, 1.04, .1, 1.8, 0), smile: keys(.43, 0, .94, .88, 1.47, .83, 2, .47),
    squint: keys(.56, 0, 1.1, .24, 1.94, .08), nod: keys(0, .04, .48, -.04, .84, .09, 1.15, -.015, 1.9, .02),
    wave: keys(.55, 0, 1, 1, 1.54, 1, 2, 0), wavePhase: keys(.85, 0, 1.7, Math.PI * 3),
    turn: keys(.3, -.075, .94, .065, 1.9, .01), tilt: keys(.6, 0, 1.2, .065, 2, 0),
  }),
  listen: beat(2.4, {
    stoop: keys(0, 0, .74, .09, 2.4, .04), tilt: keys(.12, 0, .65, -.115, 2, -.06),
    eyeX: keys(.8, 0, .88, .15, 1.18, .15, 1.27, 0), blink: blink(1.7), brow: keys(0, 0, .5, .28, 1.9, .1),
  }),
  agree: beat(1.35, {
    nod: keys(0, 0, .19, -.04, .38, .19, .59, .01, .77, .12, 1.12, 0),
    blink: blink(.36), smile: keys(.16, 0, .67, .42, 1.35, .22),
  }),
  decline: beat(1.6, {
    look: keys(.06, 0, .34, -.21, .63, .18, .91, -.13, 1.18, .07, 1.5, 0),
    eyeX: keys(.25, .08, .58, -.16, .86, .1, 1.25, 0), tilt: keys(0, 0, .43, .08, 1.52, 0), smile: keys(0, 0, .6, -.25, 1.5, 0),
  }),
  doubt: beat(1.9, {
    squint: keys(.13, 0, .5, .52, 1.6, .16), tilt: keys(.21, 0, .7, .14, 1.9, .07),
    look: keys(.18, 0, .78, -.15, 1.8, -.1), eyeX: keys(.12, 0, .53, .42, 1.8, .2), brow: keys(0, 0, .38, -.47, 1.1, .26),
  }),
  consider: beat(2.6, {
    eyeY: keys(.1, 0, .21, .57, 1.82, .46, 1.97, 0), look: keys(.14, 0, .65, .26, 1.83, .21, 2.4, 0),
    nod: keys(.14, 0, .78, -.1, 1.84, -.08, 2.35, .03), blink: blink(1.94), brow: keys(.32, 0, 1, -.28, 2.4, .12),
  }),
  realize: beat(1.4, {
    nod: keys(0, .08, .21, -.12, .43, -.075, .81, .08, 1.31, 0), brow: keys(.04, 0, .23, .95, .63, .58, 1.34, .17),
    smile: keys(.31, 0, .94, .61, 1.4, .48), stoop: keys(0, .07, .27, -.04, .95, .02),
  }),
  startle: beat(1.32, {
    shrug: keys(.07, 0, .23, 1, .43, .78, 1.26, 0), stoop: keys(.07, 0, .26, -.13, .57, -.07, 1.27, 0),
    blink: blink(.16), brow: keys(.1, 0, .28, 1, 1.26, .13), nod: keys(.07, 0, .23, .14, .42, -.085, 1.2, 0),
  }),
  relief: beat(2.2, {
    shrug: keys(0, .49, .43, .56, 1.25, 0), blink: keys(.28, 0, .41, 1, .8, 1, 1, 0),
    nod: keys(0, -.04, .89, .17, 1.9, 0), smile: keys(.4, 0, 1.1, .58, 2.2, .36), stoop: keys(.4, 0, 1.05, .09, 2.2, .03),
  }),
  chuckle: beat(1.85, {
    smile: keys(0, .12, .32, .94, 1, 1, 1.85, .45), squint: keys(.15, 0, .41, .7, .83, .57, 1.65, .08),
    shrug: keys(.14, 0, .34, .36, .51, .1, .7, .31, .84, .08, .98, .22, 1.27, 0),
    nod: keys(.12, 0, .3, -.06, .55, .08, .73, .02, .92, .1, 1.7, 0),
  }),
  shy: beat(2.3, {
    smile: keys(.1, 0, .49, .66, 1.5, .46, 2.3, .56), eyeY: keys(.34, 0, .43, -.62, 1.61, -.52, 1.72, .19, 2.17, 0),
    tilt: keys(.25, 0, .82, -.13, 2.2, -.04), nod: keys(.39, 0, .91, .21, 1.67, .19, 2.24, .05), blink: blink(.46),
  }),
  apologize: beat(2, {
    stoop: keys(.14, 0, .68, .15, 1.12, .13, 1.93, .02), nod: keys(.08, 0, .53, .25, 1, .17, 1.7, .03),
    smile: keys(0, 0, .52, -.36, 1.98, 0), brow: keys(0, 0, .42, .29, 1.82, 0), blink: blink(.51),
  }),
  worry: beat(2.1, {
    brow: keys(0, 0, .49, -.62, 1.68, -.42), smile: keys(.18, 0, 1, -.48, 2, -.32),
    eyeX: keys(.21, 0, .31, -.62, .86, -.5, .99, .42, 1.52, .31, 1.63, 0), shrug: keys(.08, 0, .76, .27, 2, .11),
  }),
  disappointed: beat(2.55, {
    eyeY: keys(.18, 0, .29, -.58, 2, -.24), nod: keys(.26, 0, 1.12, .31, 2.55, .2),
    stoop: keys(.4, 0, 1.5, .13, 2.55, .1), smile: keys(.06, .13, .71, -.56, 2.3, -.32), blink: blink(.38),
  }),
  resolve: beat(1.85, {
    nod: keys(0, .19, .75, -.07, 1.04, .06, 1.39, 0), stoop: keys(0, .1, .87, -.02, 1.8, 0),
    eyeY: keys(0, -.37, .22, -.37, .34, .16, .9, 0), brow: keys(.54, 0, 1, -.33, 1.85, -.2), squint: keys(.5, 0, 1.15, .26),
  }),
  search: beat(2.8, {
    eyeX: keys(0, 0, .1, -.65, .58, -.05, 1, -.05, 1.13, .78, 1.77, .1, 2.3, .1, 2.42, -.13),
    look: keys(.08, 0, .63, -.48, 1.11, -.46, 1.85, .54, 2.31, .54, 2.8, .16),
    turn: keys(.2, 0, .82, -.18, 1.3, -.16, 2.06, .23, 2.8, .11), blink: blink(1.16),
  }),
  glanceBack: beat(2.25, {
    eyeX: keys(.09, 0, .21, .84, .76, .31, 1.46, .21, 1.57, -.55, 2.07, 0),
    look: keys(.16, 0, .78, 1.04, 1.48, .99, 2.13, 0), turn: keys(.26, 0, .93, .38, 1.54, .34, 2.25, 0), blink: blink(1.63),
  }),
  inspect: beat(2.6, {
    converge: keys(.07, 0, .45, .34, 1.91, .39, 2.45, 0),
    stoop: keys(.1, 0, 1, .21, 1.84, .19, 2.55, .04), nod: keys(.04, 0, .6, .23, 1.8, .17, 2.45, .05),
    squint: keys(.12, 0, .47, .61, 1.9, .39, 2.5, 0), tilt: keys(.74, 0, 1.43, .13, 2.5, 0),
  }),
  read: beat(2.9, {
    converge: keys(.08, 0, .25, .26, 2.65, .29),
    nod: keys(.05, 0, .59, .27, 2.65, .31), eyeY: keys(.1, 0, .23, -.28, 2.65, -.48),
    eyeX: keys(.3, -.38, .7, -.1, .81, .14, 1.27, .39, 1.39, -.36, 1.98, .05, 2.5, .3, 2.61, -.32), blink: blink(1.37),
  }),
  present: beat(2.3, {
    offer: keys(.06, 0, .62, 1, 1.6, .94, 2.29, 0), turn: keys(.14, 0, .84, .15, 2.2, 0),
    look: keys(.03, 0, .47, .38, 1.02, .31, 1.47, 0), brow: keys(.39, 0, .78, .43, 1.58, .08), smile: keys(.46, 0, 1.42, .44, 2.3, .22),
  }),
  explain: beat(2.75, {
    offerLeft: keys(.14, 0, .69, .88, 1.15, .56, 1.68, .76, 2.5, 0), offer: keys(.94, 0, 1.51, .95, 1.88, .72, 2.11, .83, 2.75, 0),
    nod: keys(.27, -.04, .63, .08, 1.2, -.04, 1.58, .12, 2.2, 0), turn: keys(.14, 0, .73, -.12, 1.62, .11, 2.7, 0),
  }),
  question: beat(1.9, {
    offerLeft: keys(.26, 0, .88, .94, 1.32, .91, 1.9, 0), tilt: keys(.1, 0, .59, .16, 1.68, .05),
    brow: keys(.06, 0, .37, .7, 1.12, .5, 1.87, .1), nod: keys(.13, 0, .47, -.11, 1.63, .04),
  }),
  shrug: beat(1.95, {
    shrug: keys(.22, 0, .56, .9, .91, .78, 1.41, 0), offer: keys(.1, 0, .65, .81, 1, .76, 1.76, 0),
    offerLeft: keys(.18, 0, .71, .86, 1.07, .81, 1.84, 0), brow: keys(.09, 0, .44, .6, 1.61, 0), tilt: keys(.19, 0, .7, -.12, 1.84, 0),
  }),
  welcome: beat(2.65, {
    offer: keys(.18, 0, .96, 1, 1.79, .93, 2.6, 0), offerLeft: keys(.27, 0, 1.03, .97, 1.85, .89, 2.65, 0),
    smile: keys(.04, .07, .68, .91, 2.6, .61), stoop: keys(.3, 0, .89, .09, 2.21, 0), squint: keys(.29, 0, 1, .34, 2.53, .16),
  }),
  farewell: beat(2.8, {
    wave: keys(.17, 0, .89, 1, 1.83, 1, 2.62, 0), wavePhase: keys(.76, 0, 1.28, 3.14, 2.1, 6.28),
    smile: keys(0, .19, .64, .69, 1.94, .48, 2.8, .04), tilt: keys(.08, 0, .91, -.13, 2.32, 0), blink: blink(2.21),
    look: keys(0, 0, 1.87, -.15, 2.8, -.42), turn: keys(.7, 0, 2.8, -.18),
  }),
  tired: beat(2.7, {
    blink: keys(.16, 0, .41, 1, .83, 1, 1.21, 0, 1.48, .78, 1.82, 0),
    nod: keys(.14, 0, 1.16, .22, 1.51, .25, 1.83, .06, 2.65, .13), stoop: keys(.07, .03, 1.3, .14, 2.6, .09), squint: keys(0, .11, 1, .4, 2.65, .26),
  }),
}

const channels = [...new Set(Object.values(presets).flatMap(p => Object.keys(p.tracks)))]
const fromName = name => {
  if (typeof name !== 'string' || !Object.hasOwn(presets, name)) throw new Error(`Unknown performance: ${name}`)
  return presets[name]
}

// Reuse S.perform for interpolation, including its linear wrist phase. Join
// beats by easing once from each last pose to the next first pose. Complete
// the same channels even when sampling a later shot first.
export function playPreset(set, actor, time, names, { speed = 1, intensity = 1, transition = .28 } = {}) {
  const sequence = Array.isArray(names) ? names : [names]
  if (!sequence.length || ![time, speed, intensity, transition].every(Number.isFinite) || speed <= 0 || intensity < 0 || intensity > 1 || transition < 0) throw new RangeError('Invalid performance timing, intensity or sequence')
  const beats = sequence.map(fromName)
  let t = time * speed
  for (const key of channels) actor.act[key] = 0
  for (let i = 0; i < beats.length; i++) {
    const { tracks, duration } = beats[i], next = beats[i + 1]
    if (t < duration || !next) {
      set.perform(actor, t, tracks)
      break
    }
    t -= duration
    if (t < transition) {
      const u = t / transition, mix = u * u * (3 - 2 * u)
      for (const key of channels) {
        const a = tracks[key]?.at(-1)[1] ?? 0, b = next.tracks[key]?.[0][1] ?? 0
        actor.act[key] = a + mix * (b - a)
      }
      break
    }
    t -= transition
  }
  for (const key of channels) if (key !== 'wavePhase' && key !== 'blink') actor.act[key] *= intensity
  return actor
}
