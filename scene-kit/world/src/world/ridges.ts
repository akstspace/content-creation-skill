/** Distant land beyond the loaded tiles. Both the sky and the fade on the
 * furthest buildings sample the same world direction. The two foothills
 * have different parallax; their grain stays fixed as the camera moves. */
export const ridges = { value: 0 }
export const RIDGES = /* glsl */ `
  uniform float uRidges;
  vec3 distantLand(vec3 sky, vec3 ray) {
    if (uRidges == 0. || ray.y > .29) return sky;
    vec3 outColor = sky;
    vec2 view = normalize(ray.xz + 1.e-6);
    for (int i = 0; i < 2; i++) {
      float nearHill = float(i), distanceToHill = mix(4200., 1800., nearHill);
      vec2 p = view + cameraPosition.xz / distanceToHill + nearHill * vec2(.93, .57);
      // Low-pass the large folds independently of the small treeline. A raw
      // sample contains 128-cell grain that otherwise cuts sharp spires.
      vec3 folds = textureLod(uNoise, p * .39, 3.8).rgb - .5;
      vec3 spurs = textureLod(uNoise, p * .56, 2.2).rgb - .5;
      vec3 trees = texture2D(uNoise, p * 2.8).gbr - .5;
      float ridge = .146 - .052 * nearHill + .115 * folds.x + .041 * spurs.y + .012 * trees.z;
      float elevation = ray.y + cameraPosition.y / distanceToHill;
      float slope = ridge - elevation;
      // Separate height and bearing. The texture stretches into vertical
      // streaks if the two gradients align around a cardinal direction.
      vec2 patchAt = p * 3.2 + view * (4.6*elevation) + .032*spurs.xy;
      vec3 crowns = texture2D(uNoise, patchAt).rgb - .5;
      float shade = clamp(.45 + folds.z + 2.2*crowns.g + .48*crowns.b + 1.2*spurs.x, 0., 1.);
      vec3 tint = mix(vec3(.029,.069,.075), vec3(.245,.32,.128), shade);
      tint = mix(tint, vec3(.37,.51,.64), .35 - .28*nearHill + .32*clamp(slope,0.,.24));
      float edge = max(.0016, fwidth(slope));
      outColor = mix(outColor, uHorizon * tint, smoothstep(-edge, edge, slope + .008*crowns.x));
    }
    return outColor;
  }`
