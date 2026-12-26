/** Fragment shader: extra direct irradiance in units of incident sunlight, before water absorption.
 * Pass the surface intercept in world metres, absolute seconds and positive path length in metres. */
export const CAUSTICS = /* glsl */ `
  float causticLight(vec2 metres, float time, float depth) {
    float px = max(length(dFdx(metres)), length(dFdy(metres)));
    float reach = max(depth, 0.);
    // Six crossing wave trains. Each contributes curvature along its own direction:
    // the packed height Hessian is (xx, yy, xy). Slower swells bend the fine ripples.
    vec2 p = metres + .048 * sin(vec2(dot(metres, vec2(3.1, 1.7)), dot(metres, vec2(-2.2, 4.3)))
                                - time * vec2(1.17, 1.59));
    vec3 a = sin(p.x * vec3(13., -6., 16.) + p.y * vec3(3., 15., -11.)
                 - time * vec3(2.31, 2.54, 2.79));
    vec3 b = sin(p.x * vec3(9., -21., 3.) + p.y * vec3(18., 5., -24.)
                 - time * vec3(2.84, 2.94, 3.11) + vec3(1., 3., 5.));
    vec3 h = mat3(.95,.05,.22, .14,.86,-.34, .68,.32,-.47) * a
           + mat3(.20,.80,.40, .95,.05,-.23, .02,.98,-.12) * b * .82;
    // Small-slope Snell mapping: ray area scales with det(I + path * (1-1/n) * Hessian).
    // Limit effective focus at depth and soften folds for the solar disc and pixel footprint.
    vec3 j = vec3(1., 1., 0.) - h * (.84 * reach / (.32 + reach));
    float area = j.x * j.y - j.z * j.z;
    float blur = .13 + .025 * reach + 6. * px;
    float gain = .64 * inversesqrt(area * area + blur * blur);
    return max(gain - .78, 0.) * (1. - smoothstep(.035, .12, px));
  }`
