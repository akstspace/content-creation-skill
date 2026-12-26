// Neutral lid landmarks traced on the original head charts. Both eyes use
// the same measurements, in millimetres after applying the local chart scale.
// The final column controls pigment density from hazel to very dark brown.
type Eye = readonly [halfWidth: number, upper: number, lower: number, tilt: number,
  fold: number, irisRadius: number, outerDrop: number, pigment: number]

/** Blink centred on the first fully shut instant. A short hold ensures
 * complete closure even when the peak falls between two frames at 24 fps. */
export function blinkAt(seconds: number) {
  const u = Math.min(1, Math.max(0, seconds < 0 ? 1 + seconds / .071 : 1 - (seconds - .043) / .123))
  return u * u * (3 - 2 * u)
}

export const EYES: Record<string, Eye> = {
  'man-casual':   [15.1, 4.7, 4.2,  .48, 3.8, 6.05,  .9, .88],
  'man-coat':     [14.2, 4.9, 3.6, -.82, 2.8, 5.85, 1.7, .57],
  'man-hoodie':   [15.8, 4.2, 4.1,  .31, 4.8, 6.13,  .8, .97],
  'man-kurta':    [15.4, 4.9, 4.0, -.68, 3.4, 5.98, 1.2, .92],
  'man-polo':     [15.2, 4.3, 4.2, -.55, 4.9, 6.04, 1.1, .83],
  'man-shirt':    [14.9, 4.6, 3.8,  .25, 4.1, 6.10,  .7, .26],
  'man-suit':     [14.0, 3.6, 3.5,  .03, 2.7, 5.92, 1.4, .87],
  'man-tourist':  [14.5, 4.3, 3.8,  .02, 3.4, 6.00,  .9, .73],
  'man-worker':   [15.5, 4.9, 4.4, -.42, 3.8, 6.14, 1.5, .76],
  'woman-blazer': [15.3, 5.0, 4.4, -.18, 4.5, 6.22, 1.1, .96],
  'woman-denim':  [14.8, 5.1, 4.3,  .68, 4.2, 6.03,  .6, .18],
  'woman-dress':  [15.1, 5.4, 4.4,  .42, 3.7, 6.15,  .8, .25],
  'woman-elder':  [14.2, 4.0, 3.4, -.69, 3.1, 5.95, 1.1, .48],
  'woman-hijab':  [14.9, 5.3, 4.4,  .64, 4.6, 6.18,  .8, .75],
  'woman-jogger': [16.4, 4.1, 4.2,  .94, 4.4, 6.25,  .3, .92],
  'woman-kurti':  [14.7, 5.2, 4.1,  .57, 3.5, 6.15,  .7, .74],
  'woman-sari':   [15.5, 4.9, 4.0, -.32, 4.0, 6.16, 1.3, .95],
  'woman-trench': [14.1, 4.1, 3.7,  .78, 2.1, 6.06,  .7, .81],
}
