/** A shared field in world metres. Nearby crowns, grass and cloth respond to the same passing gust.
 * Absolute scene time allows the shadow pass and a replayed film frame to evaluate it independently. */
export const BREEZE = /* glsl */ `
  uniform float uTime, uWind;
  vec2 breeze(vec2 worldXZ) {
    const vec2 along = vec2(.8660254, .5), across = vec2(-.5, .8660254);
    float x = dot(worldXZ, along), z = dot(worldXZ, across);
    float front = .5 + .5 * sin(.87 * uTime - .21 * x + .6 * sin(.12 * z - .32 * uTime));
    float surge = .22 + .76 * front * front + .18 * sin(1.49 * uTime - .39 * x + .14 * z);
    float eddy = .22 * sin(1.13 * uTime - .31 * x - .19 * z);
    return uWind * (along * surge + across * eddy);
  }`
