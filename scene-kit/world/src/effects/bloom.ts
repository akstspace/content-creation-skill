/** Scene-linear HDR. Only the first reduction extracts highlights (default threshold 1.5). */
export const BLOOM_DOWN = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uPx;
  uniform float uFirst, uBloomThreshold;
  varying vec2 vUv;

  vec3 bloomTap(vec2 offsetPx) {
    vec3 c = texture2D(tMap, vUv + offsetPx * uPx).rgb;
    if (uFirst < .5) return c;

    c = max(c, vec3(0.));
    // Keep saturated lamps visible while giving warm diffuse highlights less weight.
    float peak = max(c.r, max(c.g, c.b));
    float brightness = mix(dot(c, vec3(.2126, .7152, .0722)), peak, .6);
    float threshold = clamp(uBloomThreshold, .1, 12.);
    float knee = threshold * .4;
    float excess = brightness - threshold;
    float soft = clamp(excess + knee, 0., 2. * knee);
    float light = max(excess, soft * soft / (4. * knee));

    // Compress outliers before averaging. A common RGB scale preserves hue.
    float fraction = light / max(brightness, .0001);
    return c * (fraction / (1. + .1 * peak * fraction));
  }

  void main() {
    // Overlapping bilinear footprints soften phase changes on moving thin lights.
    vec3 c = bloomTap(vec2(0.)) * .125;
    c += (bloomTap(vec2(-1., -1.)) + bloomTap(vec2(1., -1.))
        + bloomTap(vec2(-1., 1.)) + bloomTap(vec2(1., 1.))) * .125;
    c += (bloomTap(vec2(-2., 0.)) + bloomTap(vec2(2., 0.))
        + bloomTap(vec2(0., -2.)) + bloomTap(vec2(0., 2.))) * .0625;
    c += (bloomTap(vec2(-2., -2.)) + bloomTap(vec2(2., -2.))
        + bloomTap(vec2(-2., 2.)) + bloomTap(vec2(2., 2.))) * .03125;
    gl_FragColor = vec4(c, 1.);
  }
`

/** Additive reconstruction: each successively wider scale contributes 70% as much. */
export const BLOOM_UP = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uPx;
  varying vec2 vUv;

  void main() {
    vec2 x = vec2(uPx.x, 0.), y = vec2(0., uPx.y);
    vec3 c = texture2D(tMap, vUv).rgb * 4.;
    c += (texture2D(tMap, vUv + x).rgb + texture2D(tMap, vUv - x).rgb
        + texture2D(tMap, vUv + y).rgb + texture2D(tMap, vUv - y).rgb) * 2.;
    c += texture2D(tMap, vUv + x + y).rgb + texture2D(tMap, vUv - x - y).rgb
       + texture2D(tMap, vUv + x - y).rgb + texture2D(tMap, vUv - x + y).rgb;
    gl_FragColor = vec4(c * (.7 / 16.), 1.);
  }
`

/** Returns the combined linear colour, before exposure and tone mapping. */
export const BLOOM_COMPOSITE = /* glsl */ `
  vec3 bloomLight(vec3 sceneColour, vec3 bloom, float night, float strength) {
    // Ease spill on lit surfaces to retain local contrast, especially on faces.
    float luma = dot(sceneColour, vec3(.2126, .7152, .0722));
    float gain = mix(.085, .13, clamp(night, 0., 1.));
    gain *= 1. - .4 * smoothstep(.08, .85, luma);
    return sceneColour + bloom * (gain * clamp(strength, 0., 2.));
  }
`
