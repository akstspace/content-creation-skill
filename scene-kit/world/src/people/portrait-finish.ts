import type { Body, Style } from './shape'

/** Sweep across the forehead and alignment of neighbouring hairs. Keep both in
 * the spare 16 bits of the position texel. The colour matte alone also selects
 * helmets, headscarves, glasses and dark marks on the face. */
const groom: Record<Style, [number, number]> = {
  part: [.94, .94], back: [.18, .86], bob: [.64, .89], short: [.38, .63],
  crop: [.2, .37], curls: [.38, .31], afro: [.22, .21], none: [0, 0],
}
export function scalpFinish(body: Pick<Body, 'hair' | 'bareScalp'>) {
  const [sweep, alignment] = groom[body.bareScalp ? 'none' : body.hair?.style ?? 'none']
  return Math.round(sweep * 255) * 256 + Math.round(alignment * 255)
}

/** The two lip rims stay registered to the photographed seam as the mouth opens.
 * Only the surface changes; keep the person's own pigment, bow and smile lines. */
export const LIPS = /* glsl */ `
  if (vAt.y < .84 && abs(vPhoto.x) < 6.5 && abs(lipY) < 2.5) {
    float x = abs(vPhoto.x), arch = 1. - smoothstep(2.4, 6.5, x);
    float bow = .21 * bell(x - 1.4, .94);
    float upper = bell(lipY + .61*arch + bow, .52);
    float lower = bell(lipY - .9*arch, .68);
    // Let the seam stay dark. Thin ridges interrupt the broader lower-lip reflection.
    float rim = arch * smoothstep(.03, .38, abs(lipY)) * (1. - smoothstep(1.6, 2.5, abs(lipY)));
    float ridges = (soft(vec2(vPhoto.x * 4.3, lipY * .69)) - .5) * poreDetail;
    pLip = pSkin * rim * (.57 * upper + lower) * (1. - smoothstep(.32, 1., mouthEdge));
    pRough = mix(pRough, .408 + .135 * ridges, pLip);
    pGloss = mix(pGloss, .92, pLip);
  }`

/** Project height differences into the tangent plane. A smooth slope limit
 * keeps atlas edges and almost edge-on triangles from turning the normal over. */
export const PORTRAIT_RELIEF = /* glsl */ `
  vec3 reliefNormal(vec3 n, vec3 sx, vec3 sy, vec2 dh, float limit) {
    vec3 r1 = cross(sy, n), r2 = cross(n, sx);
    float det = dot(sx, r1);
    vec3 slope = dh.x * r1 + dh.y * r2;
    // At small slopes this is 1/det. It passes through zero continuously
    // when the tangent frame collapses, including on a folded cloth edge.
    float scale = det / max(det * det + dot(slope, slope) / (4. * limit * limit), 1.e-28);
    return normalize(n - scale * slope);
  }`

/** Direct, shadowed reflection. Use GGX's existing Fresnel and visibility for
 * the hair, and a Charlie distribution with alpha = .5 for soft textiles. */
export const FIBRE_LIGHT = /* glsl */ `
  if ((pHair > 0. || pNap > 0.) && nl > 0.) {
    vec3 halfVector = V + l.direction;
    vec3 H = halfVector * inversesqrt(max(dot(halfVector, halfVector), 1.e-8));
    float nh2 = pow2(saturate(dot(N, H)));
    if (pHair > 0.) {
      // Narrow the GGX ellipse along the lock and widen across it by the
      // reciprocal factor. The product of the two roughnesses stays fixed.
      float along = pow2(dot(H, pStrand));
      float across = max(0., 1. - nh2 - along);
      float base = 1. - nh2 + pow4(m.roughness) * nh2;
      // Geometry roughness increases as the footprint crosses the crown.
      // Merge the axes again as the lock becomes unresolved or edge-on.
      float aligned = pHair * smoothstep(.04, .26, dot(N, V)) * (1. - smoothstep(.68, .94, m.roughness));
      float stretch = 1. + 1.45 * aligned;
      float ellipse = base + (stretch - 1.) * (along - across / stretch);
      surface *= pow2(base / max(ellipse, 1.e-5));
    }
    if (pNap > 0.) {
      float nv = saturate(dot(N, V));
      float sheen = .5 * RECIPROCAL_PI * (1. - nh2) / max(.25, nl + nv - nl * nv);
      r.directSpecular += l.color * nl * sheen * pSheen;
    }
  }`
