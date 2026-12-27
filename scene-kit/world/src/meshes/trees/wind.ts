/** A shared field in world metres. Nearby crowns, grass and cloth respond to the same passing gust.
 * Absolute scene time allows the shadow pass and a replayed film frame to evaluate it independently. */
export const BREEZE = /* glsl */ `
  uniform float uTime, uWind, uWindDirection, uGusts;
  // Heading towards which the air moves, clockwise from -Z. Keep the
  // original coefficients at the default bearing, even far from the origin.
  vec2 windAlong() {
    if (uWindDirection == 120.) return vec2(.8660254, .5);
    float a = radians(uWindDirection);
    return vec2(sin(a), -cos(a));
  }
  vec2 breeze(vec2 worldXZ) {
    vec2 along = windAlong(), across = vec2(-along.y, along.x);
    float x = dot(worldXZ, along), z = dot(worldXZ, across);
    float front = .5 + .5 * sin(.87 * uTime - .21 * x + .6 * sin(.12 * z - .32 * uTime));
    float surge = .22 + .76 * front * front + .18 * sin(1.49 * uTime - .39 * x + .14 * z);
    float eddy = .22 * sin(1.13 * uTime - .31 * x - .19 * z);
    if (uGusts > 0.) {
      // Narrow, faster fronts with a quieter interval between them. The
      // crosswind breaks each front into patches a few crowns wide.
      float crest = sin(1.42 * uTime - .24 * x + .85 * sin(.17 * z - .39 * uTime));
      float pulse = smoothstep(.33, .95, crest + .28 * sin(.51 * uTime - .08 * x + .21 * z));
      surge += uGusts * (.66 * pulse - .26 * surge);
      eddy += uGusts * pulse * .14 * sin(3.21 * uTime - .53 * x + .29 * z);
    }
    return uWind * (along * surge + across * eddy);
  }`
