import * as THREE from 'three'
import { LAMP_GLSL, env } from '../../world/materials'
import { fx } from '../../effects/controls'
import { RIM } from '../../effects/rim'

/** Bones of every animal, whether it has them or not. Legs come in threes: upper, lower, foot. */
export const B = { body: 0, chest: 1, neck: 2, nape: 3, throat: 4, head: 5, tail: 6, tail2: 7, tail3: 8, foldR: 9, foldL: 10, armR: 11, armL: 12, handR: 13, handL: 14, legs: 15 } as const
export const BONES = 27
/** Texels per animal: three for every bone, one for its fade */
export const WIDE = BONES * 3 + 1
/** Cat corneas use head-local coordinates, unlike the radial UVs of COVER.eye. */
export const CAT_EYE = 6
/** Bone of the other side */
export const other = (b: number) => (b >= B.foldR && b <= B.handL ? b + 1 : b >= B.legs ? b + 3 : b)

const SKIN = /* glsl */ `
  uniform highp sampler2D uBones; attribute vec3 bone; attribute float row;
  mat4 boneAt(float b) { int x = int(b + .5) * 3, y = int(row + .5); vec4 p = texelFetch(uBones, ivec2(x, y), 0), q = texelFetch(uBones, ivec2(x + 1, y), 0), r = texelFetch(uBones, ivec2(x + 2, y), 0); return mat4(p.x, q.x, r.x, 0., p.y, q.y, r.y, 0., p.z, q.z, r.z, 0., p.w, q.w, r.w, 1.); }
  mat4 posed() { return bone.z < .004 ? boneAt(bone.x) : boneAt(bone.x) * (1. - bone.z) + boneAt(bone.y) * bone.z; }`

const COAT = /* glsl */ `
  int cover = int(vHide.x + .5); vec3 c = vInk; float dim = max(vHide.y, 1e-4), aRough = vHide.z; vec2 bend = vec2(0.);
  // Two oblique cuts through the rest pose keep broad colour and damp patches
  // continuous across limb seams. Ink changes (stripes, socks) never shift grain.
  vec4 blot = .5 * (texture2D(uNoise, vRest.zy + vRest.x * vec2(.64, -.73))
                  + texture2D(uNoise, vRest.xy * 1.73 + vRest.z * vec2(-.8, .51) + .27));
  bool cornea = cover == 3 || cover == ${CAT_EYE};
  bool plumage = cover == 0 || cover == 5;
  float wet = cornea ? 0. : saturate(uWetness) * (.24 + .76 * smoothstep(-.35, .76, vOut.y))
                           * mix(.48, 1., smoothstep(.3, .67, blot.b));
  float specularReturn = cornea ? 1. : .6;
  vec2 grain = blot.rg - .5;
  // Measure the actual chart, including the changing scale around a bird's
  // neck and the taper of the quills. Take derivatives before branching.
  vec2 chart = vec2(vLie.x, cover == 4 ? vLie.y - vHide.w : vLie.y);
  vec2 q = cornea ? chart : chart / dim;
  if (plumage) q += grain * .46;
  if (cover == 1) q += grain * vec2(.8, .18);
  vec2 qx = dFdx(q), qy = dFdy(q), span = abs(qx) + abs(qy);
  float foot = max(span.x, span.y);
  if (plumage) {
    // Both staggered rows contribute at an overlap. The signed distance
    // changes fastest on the shoulders of the rounded tip.
    float show = 1. - smoothstep(.14, .52, foot);
    float mottle = .65; // average of the pale border and dark centre
    if (show > 0.) {
      vec2 rowId = floor(q.x) + vec2(-1., 0.);
      vec2 across = q.y + .5 * mod(rowId, 2.), column = floor(across + .5);
      vec2 t = across - column, y = q.x - rowId;
      float curve = sqrt(max(.2, 1. - t.x * t.x * 3.2));
      float over = 1.12 + .62 * curve - y.x;
      float aa = min(.25, .012 + .55 * (span.x + 1.984 * abs(t.x) * span.y / curve));
      float layer = smoothstep(-aa, aa, over);
      vec2 weight = vec2(layer, 1. - layer);
      vec2 side = 1. - smoothstep(vec2(.43 - .45 * span.y), vec2(.5), abs(t));
      vec2 luck = (fract(sin(rowId * 12.9898 + column * 78.233) * 43758.5453) - .5) * side;
      float shade = (1. - layer) * smoothstep(-.26, 0., over);
      float rim = layer * (1. - smoothstep(.02, .15 + .35 * aa, over));
      float variation = dot(weight, luck);
      // Fade the angled pattern before it exceeds half a cycle per pixel.
      float fine = 1. - smoothstep(.16, .48, 6.2 * span.x + 12.3 * span.y);
      vec2 barbs = sin((abs(t) * 1.1 + y * .55) * 70. + luck * 6. + grain.x * 4.) * side * fine;
      float shaft = dot(weight, 1. - smoothstep(vec2(.012), vec2(.055 + .5 * span.y), abs(t))) * (.067 / (.067 + span.y));
      c *= 1. + show * (.2 * variation - .23 * shade + .1 * rim + .085 * dot(weight, barbs) + .14 * shaft);
      mottle = .38 + 1.12 * layer * (1. - smoothstep(.08, .62, over + abs(t.x) * .5));
      bend = vec2(-.11 - .21 * shade + .09 * rim, dot(weight, t * side * .34 + sign(t) * barbs * .08)) * show;
      aRough += show * (.12 * variation + .06 * shade - .06 * rim - .09 * shaft);
    }
    if (cover == 5) c *= mix(.65, mottle, show);
    aRough += .035 * (1. - show);
  } else if (cover == 1) {
    // Keep broad locks visible after the finer hairs disappear. A foreshortened
    // stroke can still be resolved across its width when viewed end-on.
    float width = max(.16 * span.x, span.y);
    float locks = vHide.w * (1. - smoothstep(.45, 1.8, width));
    float nap = vHide.w * (1. - smoothstep(.1, .47, width)) * (1. - .6 * wet);
    aRough -= .055 * vHide.w;
    if (locks > 0.) {
      vec2 scale = vec2(.017, .085);
      vec4 b = textureGrad(uNoise, q * scale + .4, qx * scale, qy * scale) - .5;
      float clump = locks * (1. + .55 * wet);
      float tuft = .65 * b.g + .22 * b.b;
      c *= 1. + tuft * clump;
      bend = vec2(.24 * b.r, .55 * b.b) * clump;
      aRough += (.16 * b.g - .07 * b.b) * locks;
      if (nap > 0.) {
        // Longer guard hairs catch light over a softer undercoat. Let the
        // same tips carry colour, tilt and polish so highlights follow them.
        q.y += .22 * b.r;
        scale = vec2(.016, .34);
        // Allow for the lock's curl in the transverse filter footprint.
        vec2 filterScale = scale * vec2(1., 1.25);
        vec4 a = textureGrad(uNoise, q * scale, qx * filterScale, qy * filterScale) - .5;
        float tips = (smoothstep(.09, .35, a.a) - .16) * (1. - smoothstep(.014, .085, width));
        float hair = .7 * a.r + .26 * a.b + .35 * tips;
        c *= 1. + hair * nap;
        bend += vec2(-.22 * hair, .92 * a.g + .25 * a.a) * nap;
        aRough -= (.13 * hair + .04 * tips) * nap;
      }
    }
  } else if (cover == 4) {
    // A convex vane with a polished shaft and angled barbs. Keep the
    // integrated width of the shaft as it gets narrower than one pixel.
    float w = abs(q.y), show = 1. - smoothstep(.2, .62, span.y);
    float shaft = show * (1. - smoothstep(.02, .07 + span.y, w)) * (.09 / (.09 + span.y));
    float fine = 1. - smoothstep(.13, .48, 9.55 * (span.x + 1.3 * span.y));
    float barb = fine * sin((q.x + w * 1.3) * 60. + 4. * grain.y);
    c *= 1. - shaft * .3 + barb * .09 + show * (.11 * grain.x - .08 * w);
    bend.y = .19 * q.y * show + sign(q.y) * (.12 * shaft + .075 * barb);
    aRough -= .11 * shaft + .04 * barb;
  } else if (cornea) {
    // Both eye charts now run in radii, +y towards the brow. Project the
    // stroma along rays without a polar seam or a singularity at the pupil.
    bool feline = cover == ${CAT_EYE};
    float radius = length(q), invR = 1. / max(.3, radius);
    vec2 ray = q * invR;
    vec2 radialX = (qx - ray * dot(ray, qx)) * invR;
    vec2 radialY = (qy - ray * dot(ray, qy)) * invR;
    vec4 iris = textureGrad(uNoise, ray * .32 + q * .045, radialX * .32 + qx * .045, radialY * .32 + qy * .045) - .5;
    vec2 axes = feline ? vec2(.36, .78) : vec2(.585);
    float pupil = length(q / axes);
    float edge = clamp(.55 * length(span / axes), .035, .7);
    float blur = min(.3, foot * .5);
    float limbus = smoothstep((feline ? .7 : .8) - blur, (feline ? 1. : .92) + blur, radius);
    float brow = smoothstep(.1, .6, q.y);
    c *= 1. + (.9 * iris.r + .42 * iris.a) * (1. - smoothstep(.05, .27, foot));
    c *= (1. - .46 * brow + .13 * smoothstep(.05, .6, -q.y)) * (.72 + .28 * smoothstep(.96, 1.2 + blur, pupil));
    c = mix(c, feline ? c * .42 : vec3(.012), limbus);
    c = mix(vec3(.003), c, smoothstep(1. - edge, 1. + edge, pupil));
    c = mix(c, mix(vec3(.004), vInk, feline ? .4 : .3), smoothstep(.4, 1.25, foot));
  } else {
    // Bare: bills (.35-.4 roughness) have longitudinal grain; smaller
    // mammal noses (.01 size) keep their softer, stippled surface.
    float polished = 1. - smoothstep(.4, .55, aRough);
    float bill = polished * smoothstep(.011, .019, dim);
    float detail = 1. - smoothstep(.06, .28, foot);
    vec2 scale = dim * mix(vec2(7.), vec2(1.7, 8.), bill);
    vec4 horn = textureGrad(uNoise, q * scale, qx * scale, qy * scale) - .5;
    c *= 1. + detail * (.19 * grain.x + .26 * mix(horn.a * polished, horn.g, bill));
    bend = mix(grain * .22 + horn.rb * .28 * polished, horn.rg * vec2(.05, .16), bill) * detail;
    aRough += detail * (.09 * grain.y + bill * .12 * horn.r);
    specularReturn += .25 * polished;
  }
  if (!cornea) {
    c *= .72 + .26 * grain.y;
    c *= 1. - wet * (cover == 1 ? .39 : cover == 2 ? .11 : .22);
    float wetRough = cover == 1 ? .4 : cover == 2 ? .21 : .29;
    aRough = mix(aRough, min(aRough, wetRough + .15 * grain.x), wet);
    specularReturn = mix(specularReturn, .95, wet);
  }
  float sheen = plumage ? vHide.w : 0.;`

const COAT_NORMAL = /* glsl */ `
  // Recover the growth axis from the deformed surface. Using the transverse
  // coordinate keeps it along the shaft even on a tapering or mirrored wing.
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec2 sx = dFdx(chart), sy = dFdy(chart);
  bool fibrous = plumage || cover == 1 || cover == 4;
  if (fibrous || dot(bend, bend) > 0.) {
    vec3 e0 = cross(dy, normal), e1 = cross(normal, dx);
    vec3 X = e0 * sx.x + e1 * sy.x, Y = e0 * sx.y + e1 * sy.y;
    float scale = max(dot(X, X), dot(Y, Y));
    if (scale > 1e-24) {
      normal = normalize(normal + (X * bend.x + Y * bend.y) * inversesqrt(scale) * .8);
      if (fibrous) {
        vec3 along = cross(Y, normal);
        // Where a chart pinches to a point or limbs meet, ease back to GGX.
        float norm2 = dot(along, along);
        float coherence = smoothstep(.002, .05, norm2 / scale) * (1. - .8 * smoothstep(.3, 1.8, foot));
        float strength = cover == 1 ? .63 * vHide.w : .41 + .18 * sheen;
        fibres = vec4(along * inversesqrt(max(norm2, 1e-24)), strength * coherence);
      }
    }
  }
  // At distance unresolved slope variation broadens the wet highlights,
  // including polished bills whose relief may already have disappeared.
  if (!cornea) roughnessFactor = max(roughnessFactor, mix(.21, .37, smoothstep(.045, .72, foot)));
  if (sheen > 0.) {
    vec3 V = isOrthographic ? vec3(0., 0., 1.) : normalize(vViewPosition);
    // Let the broader contour drive the colour once individual tiles vanish.
    float tilt = .6 * (1. - smoothstep(.1, .52, foot));
    float graze = 1. - saturate(dot(mix(nonPerturbedNormal, normal, tilt), V));
    vec3 play = .5 + .5 * cos(PI2 * (graze * 1.15 + vec3(.62, .28, .02)));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .5 + play * vec3(.05, .13, .1), sheen * (.35 + .65 * graze));
    featherTint = mix(vec3(1.), vec3(.61, .65, .71) + play * vec3(.62, .92, .78), sheen);
  }`

const COAT_LIGHT = /* glsl */ `
  ${RIM}
  uniform float uRimStrength;
  vec4 fibres = vec4(0.);
  vec3 featherTint = vec3(1.);
  float eyeVariance = 0.;

  void directCoat(const in IncidentLight l, const in vec3 p, const in vec3 N, const in vec3 V, const in vec3 cc, const in PhysicalMaterial m, inout ReflectedLight r) {
    if (eyeVariance > 0.) {
      // A finite source reflected in the tear film. Conserve its area when
      // the eye shrinks. Use the shadowed light, including its actual colour.
      float nl = saturate(dot(N, l.direction));
      vec3 halfRay = l.direction + V;
      vec3 delta = N - halfRay * inversesqrt(max(dot(halfRay, halfRay), 1e-6));
      float glint = .0036 / eyeVariance * exp2(-1.443 * dot(delta, delta) / eyeVariance);
      r.directDiffuse += nl * l.color * BRDF_Lambert(m.diffuseContribution) * .976;
      r.directSpecular += l.color * (.52 * glint * smoothstep(0., .3, nl));
      return;
    }
    vec3 before = r.directSpecular;
    RE_Direct_Physical(l, p, N, V, cc, m, r);
    if (fibres.w > 0.) {
      // Stretch the existing GGX highlight across the fibres and contract it
      // along them. The two widths have constant product. Only change the
      // distribution, retaining Three's Fresnel, visibility and shadow terms.
      vec3 hv = l.direction + V;
      vec3 H = hv * inversesqrt(max(dot(hv, hv), 1e-6));
      float nh2 = pow2(saturate(dot(N, H))), th2 = pow2(dot(fibres.xyz, H));
      float bh2 = max(0., 1. - nh2 - th2);
      float slope = pow4(m.roughness) * nh2;
      float stretch = 1. + fibres.w * (1.8 - m.roughness);
      float ratio = (1. - nh2 + slope) / max(1e-5, th2 * stretch + bh2 / stretch + slope);
      r.directSpecular = before + (r.directSpecular - before) * clamp(ratio * ratio, .4, 2.2);
    }
    if (vHide.x < 1.5 || (vHide.x > 3.5 && vHide.x < 5.5)) {
      // A soft terminator for the nap; a thin flight feather also transmits
      // a little of the incident light through to its shaded side.
      float nl = dot(N, l.direction), edge = max(0., .28 - abs(nl));
      float wrap = edge * edge / 1.12 - .025 * saturate(nl);
      if (abs(vHide.x - 4.) < .5) wrap -= .085 * nl;
      r.directDiffuse += wrap * l.color * BRDF_Lambert(m.diffuseContribution);
      r.directSpecular += fresnelRim(N, V, l.direction, l.color, m.diffuseContribution, m.roughness, uRimStrength);
    }
  }
  #undef RE_Direct
  #define RE_Direct directCoat`

/**
 * One material for all animals. Every vertex hangs on one or two bones, which come from a small picture with a row for
 * each animal; `ink`, `lie` and `hide` say what grows there and which way it lies.
 */
export function skinOf(bones: THREE.Texture) {
  const uniforms = { uBones: { value: bones } }
  const look = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide })
  look.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env, uniforms, { uRimStrength: fx.uRimStrength })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${SKIN}\nattribute vec3 ink; attribute vec2 lie; attribute vec4 hide; varying vec3 vInk, vGround, vOut, vRest; varying vec2 vLie; varying vec4 vHide; flat varying float vFade;`)
      .replace('#include <beginnormal_vertex>', 'mat4 P = posed(); vec3 objectNormal = mat3(P) * normal; objectNormal /= max(length(objectNormal), 1e-5);')
      .replace('#include <begin_vertex>', `vec3 transformed = (P * vec4(position, 1.)).xyz; vInk = ink; vLie = lie; vHide = hide; vGround = transformed; vOut = objectNormal;
        // The cat sheet spans 20 mm. Flesh.eye's second axis points down.
        if (hide.x == ${CAT_EYE}.0) vLie = (abs(position.xy) - vec2(.026, .253)) * 100.;
        if (hide.x == 3.) vLie.y = -lie.y;
        vRest = position; vFade = texelFetch(uBones, ivec2(${WIDE - 1}, int(row + .5)), 0).x;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nuniform sampler2D uNoise; uniform float uWetness; varying vec3 vInk, vGround, vOut, vRest; varying vec2 vLie; varying vec4 vHide; flat varying float vFade;`)
      .replace('#include <color_fragment>', `${COAT}\ndiffuseColor.rgb = c;`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${COAT_LIGHT}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(aRough, .04, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${COAT_NORMAL}`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        // Complete the derivative work before the stochastic population fade.
        if (vFade < .999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > vFade) discard;
        if (cornea) {
          eyeVariance = .0036 + .48 * pow2(geometryRoughness);
          material.specularColor = vec3(.024);
        } else {
          material.specularColor *= featherTint;
        }
        material.specularColorBlended = material.specularColor;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // The soft pile catches skylight at grazing angles even in shade.
        // Reuse the irradiance already integrated by the standard shader.
        if (fibrous) {
          float fuzz = (cover == 1 ? .13 : .07) * pow2(1. - saturate(dot(normal, geometryViewDir))) * (1. - .75 * wet);
          vec3 tips = sqrt(saturate(material.diffuseContribution));
          reflectedLight.indirectDiffuse *= 1. - fuzz;
          reflectedLight.indirectSpecular += fuzz * irradiance * BRDF_Lambert(tips);
        }
        vec3 worldNormal = transformNormalByInverseViewMatrix(normal, viewMatrix);
        reflectedLight.directDiffuse += lampLight(vGround, worldNormal) * BRDF_Lambert(material.diffuseColor);`)
      // The ground right below throws back little light.
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.42, 1., smoothstep(-1., .35, vOut.y * (gl_FrontFacing ? 1. : -1.))); reflectedLight.indirectSpecular *= specularReturn;')
  }
  look.customProgramCacheKey = () => 'animals-coat-v2'
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SKIN}\nattribute vec4 hide;`).replace('#include <begin_vertex>', 'vec3 transformed = (posed() * vec4(position, 1.)).xyz; if (hide.x > 3.5 && hide.x < 4.5 && bone.x < 10.5) transformed = vec3(0.); // closed quills only throw streaks on each other')
  }
  depth.customProgramCacheKey = () => 'animals-depth'
  return { look, depth }
}
