export const FOG = /* glsl */ `
  uniform mat4 uCameraWorld;
  uniform vec3 uSunDir, uHorizon;
  uniform bool uStudio;
  uniform float uFogDensity, uFogHeight, uFogBase, uWeatherTime;

  // Mean extinction relative to the lower endpoint, including horizontal rays.
  float fogMean(float rise) {
    if (rise < .01) return 1. - rise * (.5 - rise / 6.);
    return (1. - exp(-rise)) / rise;
  }

  // Average three drifting world-space waves over the effective fog column.
  // The sinc factors filter out short wavelengths on long sight lines.
  float fogVariation(vec3 start, vec3 span) {
    const mat3 waves = mat3(.071, -.043, .137, .16, .31, -.23, -.032, .119, .173);
    vec3 phase = waves * (start - vec3(.32, 0., .14) * uWeatherTime);
    vec3 halfSpan = waves * (.5 * span);
    vec3 x = max(abs(halfSpan), vec3(.001));
    return 1. + dot(sin(phase + halfSpan) * (sin(x) / x), vec3(.07, .05, .03));
  }

  vec3 applyFog(vec3 linear, vec3 viewPoint) {
    if (uFogDensity <= 0.) return linear;
    // Include sky at its reconstructed far-plane distance, just like geometry.
    vec3 origin = uCameraWorld[3].xyz;
    vec3 ray = mat3(uCameraWorld) * viewPoint;
    // The infinity wall of a studio is a finite set. Do not make its tint
    // depend on the clip plane or form a hard seam with the floor.
    if (uStudio) ray *= min(1., 18. / max(length(ray), .001));
    float dist = length(ray);
    if (dist < .00001) return linear;

    // Integrate from low to high so exponents are always nonpositive. Density
    // stays constant below the base, including rays that cross the base plane.
    vec3 low = ray.y < 0. ? origin + ray : origin;
    vec3 upRay = ray.y < 0. ? -ray : ray;
    float height = clamp(uFogHeight, .1, 500.);
    float below = clamp((uFogBase - low.y) / max(upRay.y, .000001), 0., 1.);
    float rise = upRay.y * (1. - below) / height;
    float column = below + (1. - below) * fogMean(rise);
    float extinction = min(uFogDensity, .25) * exp(-max(low.y - uFogBase, 0.) / height);
    float tau = extinction * dist * column * fogVariation(low, upRay * column);

    float facing = clamp(dot(ray / dist, uSunDir), 0., 1.);
    float daylight = (1. - uNight) * smoothstep(-.08, .12, uSunDir.y);
    vec3 scatter = uHorizon + uSunCol * (.18 * daylight * pow(facing, 6.));
    return mix(scatter, linear, exp(-tau));
  }
`
