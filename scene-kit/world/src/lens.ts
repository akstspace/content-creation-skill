/** Radius of a defocused point at infinity in pixels, for a 24 mm high sensor.
 * At depth z the radius is this value times abs(1 - focus / z).
 */
export function blurRadius(focus: number, fStop: number, tanHalfFov: number, height: number) {
  if (!(focus > 0 && fStop > 0 && tanHalfFov > 0)) return 0
  const sensor = .024, f = sensor / (2 * tanHalfFov)
  return height * f * f / (2 * sensor * fStop * Math.max(.01, focus - f))
}

// Gather in linear light, before glare and tone mapping. An in-focus foreground
// sample must never bleed out across the blurred buildings behind it.
export const LENS = /* glsl */ `uniform vec2 uLens;
  float defocus(float z) { return min(12., uLens.y * abs(1. - uLens.x / z)); }
  vec3 focusImage(vec2 uv, vec3 center) {
    float z = -viewZ(uv), radius = defocus(z);
    if (radius < .45) return center;
    vec3 sum = center;
    float weight = 1.;
    vec2 dir = vec2(1., 0.);
    const mat2 golden = mat2(-.737369, .67549, -.67549, -.737369);
    for (int i = 0; i < 24; i++) {
      float r = radius * sqrt((float(i) + .5) / 24.);
      vec2 q = uv + dir * uPx * r;
      float other = -viewZ(q);
      float w = other < z ? smoothstep(r - .65, r + .65, defocus(other)) : 1.;
      sum += textureLod(tMap, q, 0.).rgb * w;
      weight += w;
      dir = golden * dir;
    }
    return mix(center, sum / weight, smoothstep(.45, 1.25, radius));
  }`
