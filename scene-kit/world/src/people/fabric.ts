/** Inline in the garment and wrap branches. p is the existing pattern chart in metres.
 * Filter the two yarn directions separately so tilted cloth can retain one of them. */
export const FABRIC = /* glsl */ `
  {
    float nap = smoothstep(.5, .95, pRough);
    float weight = (1. - pSkin) * (.25 + .75 * nap);
    float warp = grain(p * vec2(310., 72.));
    float weft = grain(p * vec2(54., 205.));
    float tuft = grain(p * vec2(74., 48.));
    float fibre = weight * (.094 * warp + .082 * weft + .022 * tuft);
    diffuseColor.rgb *= 1. + fibre;
    pRough = clamp(pRough + .38 * fibre + .09 * weight * tuft, 0., 1.);
    // Yarn slopes in chart space. Project onto the pixel footprint directly:
    // grain already uses derivatives for filtering, so don't differentiate it again.
    vec2 slope = weight * (.125 * vec2(warp, weft) + .02 * vec2(tuft, -tuft));
    pWeave = vec2(dot(slope, dFdx(p)), dot(slope, dFdy(p)));
  }`
