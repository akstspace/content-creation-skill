/** Distant land beyond the loaded tiles. Both the sky and the fade on the
 * furthest buildings sample the same world direction. The two foothills
 * have different parallax; their grain stays fixed as the camera moves. */
export const ridges = { value: 0 }
export const RIDGES = /* glsl */ `
  uniform float uRidges;
  vec3 distantLand(vec3 sky, vec3 ray) {
    if (uRidges == 0. || ray.y > .4) return sky;
    vec3 outColor = sky;
    float span = length(ray.xz);
    vec2 view = ray.xz / max(span, 1.e-5);
    float light = dot(uHorizon, vec3(.2126, .7152, .0722));
    // The metered overcast horizon is below .43; keep those slopes diffuse.
    float sunlight = smoothstep(.43, .58, light) * smoothstep(.06, .3, uSunDir.y);
    vec3 fill = mix(uHorizon, vec3(light), .8 * sunlight);
    vec3 mist = mix(vec3(light), uHorizon, .72);
    for (int i = 0; i < 2; i++) {
      float nearHill = float(i), radius = mix(4200., 1800., nearHill);
      // Intersect a fixed ring. A push towards the hill lifts its silhouette
      // without sliding the trees over it. Ease out parallax on long drives
      // so the camera stays inside both rings even at the edge of the map.
      vec2 eye = cameraPosition.xz / radius;
      eye *= inversesqrt(1. + 16. * dot(eye, eye));
      float along = dot(eye, view);
      float reach = sqrt(1. - dot(eye, eye) + along * along) - along;
      vec2 bearing = eye + reach * view;
      vec2 p = bearing + nearHill * vec2(.93, .57);
      float elevation = reach * ray.y / max(span, .5) + cameraPosition.y / radius;
      // Low-pass the large folds independently of the small treeline. A raw
      // sample contains 128-cell grain that otherwise cuts sharp spires.
      vec3 folds = textureLod(uNoise, p * .39, 3.8).rgb - .5;
      vec3 spurs = textureLod(uNoise, p * .56, 2.2).rgb - .5;
      // A stand of trees occupies the same number of metres on both hills.
      float scale = radius * .00125;
      float trees = texture2D(uNoise, p * scale).r - .5;
      float ridge = .146 - .052 * nearHill + .155 * folds.x + .054 * spurs.y + .018 * trees;
      vec2 patchAt = (p + bearing * (1.2 * elevation)) * scale + .032 * spurs.xy;
      vec3 crowns = texture2D(uNoise, patchAt).rgb - .5;
      float slope = ridge + .009 * crowns.x - elevation;
      float valley = smoothstep(.0, .13, slope);
      float facing = dot(-bearing, uSunDir.xz);
      float side = dot(vec2(-bearing.y, bearing.x), uSunDir.xz);
      float sun = .22 * facing + side * spurs.z + .16 * (1. - valley);
      float shade = smoothstep(0., 1., .39 + folds.z + 1.95 * crowns.g + .6 * crowns.b + spurs.x + sunlight * sun);
      vec3 forest = mix(vec3(.023,.055,.061), vec3(.31,.36,.13), shade) * fill;
      // Longer paths, low valleys and light coming through the haze soften
      // contrast towards the same air colour as the streaming geometry.
      float veil = reach * radius * (.000041 + .000019 * valley + .000017 * sunlight * max(-facing, 0.));
      float edge = max(.0008, .75 * fwidth(slope));
      outColor = mix(outColor, mix(forest, mist, veil), smoothstep(-edge, edge, slope));
    }
    return outColor;
  }`
