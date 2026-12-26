/** Add once per direct light. Unit directions point away from the surface in
 * the same space. Pass linear light colour after attenuation and shadows,
 * before N·L. Strength ranges from 0 to 2 (default 1). */
export const RIM = /* glsl */ `
  vec3 fresnelRim(vec3 normal, vec3 viewDir, vec3 lightDir, vec3 lightColour, vec3 albedo, float roughness, float strength) {
    float edge = 1. - clamp(dot(normal, viewDir), 0., 1.);
    float rough = clamp(roughness, 0., 1.);
    // Broaden the grazing lobe on rough fibres and lower its peak.
    float fresnel = edge * edge * edge * mix(edge * edge, 1., rough);
    float side = smoothstep(-.65, .35, -dot(viewDir, lightDir));
    // A small wrap lets tangent backlight catch the silhouette.
    float facing = smoothstep(-.12, .32, dot(normal, lightDir));
    vec3 tint = mix(vec3(1.), clamp(albedo, 0., 1.), .35);
    vec3 rim = lightColour * tint * (fresnel * side * facing * mix(.075, .045, rough));
    // Compress all channels together to preserve the light's hue.
    float peak = max(rim.r, max(rim.g, rim.b));
    return rim * (clamp(strength, 0., 2.) / (1. + 4. * peak));
  }`
