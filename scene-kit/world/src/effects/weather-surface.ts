/** Shared by the paving and the tops of kerbs. The three noise scales are
 * fixed in world metres; changing the cover fills the same hollows first. */
export const SNOW_GLSL = /* glsl */ `
  uniform float uSnowCover;
  float settledSnow(float broad, float mid, float grain, float shelter) {
    float drift = .72 * broad + .56 * mid + .26 * grain + shelter;
    return uSnowCover * smoothstep(.12, .83, uSnowCover + drift);
  }
  vec3 powder(float mid, float grain, float joint) {
    return vec3(.62, .68, .74) * (1. + .17 * mid + .22 * grain - .12 * joint);
  }`

/** Local disturbance of a water film: xy is normal tilt in world XZ, z is
 * the brief pale splash, lit along with the pavement. No simulation state. */
export const IMPACT_GLSL = /* glsl */ `
  uniform float uTime, uRain, uHail;
  vec3 impactSeed(vec3 p) {
    p = fract(p * vec3(.1031, .1030, .0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
  }
  vec3 impact(vec2 p, float pixel, float rate, float amount, float ice) {
    // One asynchronous clock per cell. Vary density by admitting more hits
    // without retiming or moving the ones already in flight.
    vec2 id = floor(p);
    float tick = uTime * rate + impactSeed(vec3(id, -3.7)).z;
    float age = fract(tick);
    vec3 seed = impactSeed(vec3(id, floor(tick)));
    float hit = smoothstep(0., .3, amount * 1.3 - seed.z) * smoothstep(0., .07, age);
    vec2 q = fract(p) - .5 - (seed.xy - .5) * .46;
    float r = length(q);
    // Fade completely inside the cell. Broaden both sides of the wave by
    // the pixel footprint and lose contrast as they become unresolved.
    float width = .027 + .6 * pixel, d = r - .245 * age;
    hit *= (1. - smoothstep(.21, .27, r)) * (1. - smoothstep(.32, 1., age));
    hit *= (1. - smoothstep(.045, .15, pixel)) * .027 / width;
    float crest = 1. - smoothstep(0., width, abs(d));
    float trough = 1. - smoothstep(0., width, abs(d + .049));
    float slope = (crest - .86 * trough) * (.038 + .022 * ice);
    float splash = (1. - smoothstep(.05, .26, age)) * (1. - smoothstep(.01, .04 + width + .02 * ice, r));
    return hit * vec3(q * (slope / max(.025, r)), splash * (.24 + .25 * ice) + .048 * crest);
  }
  vec3 pavementImpacts(vec2 wp, float w) {
    vec3 drops = vec3(0.);
    if (uRain > 0.) {
      drops = impact(wp / .46, w / .46, 2.1, uRain, 0.);
      if (w < .042) {
        mat2 turn = mat2(.8, .6, -.6, .8);
        vec3 fine = impact(turn * wp / .28 + 7.4, w / .28, 3.2, uRain, 0.);
        drops += vec3(fine.xy * turn, fine.z);
      }
    }
    if (uHail > 0.) drops += impact(wp / .54 + 13.1, w / .54, 2.45, uHail, 1.);
    return drops;
  }`
