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
  int cover = int(vHide.x + .5); vec3 c = vInk; float dim = max(vHide.y, 1e-4), foot = max(length(fwidth(vLie)), 1e-6), aRough = vHide.z; vec2 bend = vec2(0.);
  if (vFade < .999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > vFade) discard;
  vec4 blot = texture2D(uNoise, vLie * .9 + vInk.rg);
  if (cover == 0 || cover == 5) {
    // Feathers lie like tiles: every row covers the roots of the next one towards the tail.
    vec2 q = vLie / dim; float show = 1. - smoothstep(.16, .5, foot / dim), r = floor(q.x) - 1., t = q.y + .5 * mod(r, 2.);
    t = t - floor(t + .5); float y = q.x - r, tip = 1.12 + .62 * sqrt(max(0., 1. - t * t * 3.2)), over = tip - y;
    if (over < 0.) { r += 1.; t = q.y + .5 * mod(r, 2.); t = t - floor(t + .5); y -= 1.; }
    float luck = fract(sin(dot(vec2(r, floor(q.y + .5 * mod(r, 2.) + .5)), vec2(12.9898, 78.233))) * 43758.5453);
    float shade = over < 0. ? smoothstep(-.42, -.02, over) : 0., rim = over > 0. ? 1. - smoothstep(.03, .17, over) : 0.;
    float barb = sin((abs(t) * 1.1 + y * .55) * 70.) * (1. - smoothstep(.02, .07, foot / dim));
    c *= mix(1., (1. + (luck - .5) * .16) * (1. - shade * .3) * (1. + rim * .13) * (1. + barb * .05), show);
    if (cover == 5) c *= mix(.82, over > 0. ? mix(1.5, .38, smoothstep(.08, .62, over + abs(t) * .5)) : .38, show);
    bend = vec2(-(.22 + shade * .4), t * .5) * show * .55;
  } else if (cover == 1) {
    // Hair: long strokes at two sizes, clumped by a slower wave.
    vec2 q = vLie / dim; float show = 1. - smoothstep(.12, .5, foot / dim);
    vec4 a = texture2D(uNoise, vec2(q.x * .035, q.y * .31) + vInk.gb), b = texture2D(uNoise, vec2(q.x * .012 + .4, q.y * .083));
    float s = (a.r - .5) * 1.5 + (a.a - .5) * .7 * show; 
    c *= 1. + (s * .34 + (b.g - .5) * .36) * vHide.w; bend = vec2((b.r - .5) * .35, (a.g - .5) * 1.1 * show + (b.b - .5) * .45) * vHide.w;
  } else if (cover == 4) {
    // One long feather: a shaft with barbs that leave it at an angle.
    float w = abs(vLie.y - vHide.w) / dim, show = 1. - smoothstep(.02, .12, foot / dim);
    c *= 1. - show * .35 * (1. - smoothstep(.02, .07, w)); c *= 1. + (1. - smoothstep(.015, .05, foot / dim)) * .07 * sin((vLie.x / dim + w * 1.3) * 60.);
  } else if (cover == 3) {
    float d = length(vLie), edge = clamp(foot * .5, .035, .3);
    c = mix(vec3(.004), c, smoothstep(.585 - edge, .585 + edge, d)); c = mix(c, vec3(.012), smoothstep(.8, .92, d));
  } else if (cover == ${CAT_EYE}) {
    vec2 p = (vLie - vec2(.026, .253)) * 1000.;
    float pupil = length(p / vec2(3.6, 7.8));
    float edge = clamp(fwidth(pupil) * .55, .04, .45);
    c *= (1. - .58 * smoothstep(7., 10., length(p))) * (1. - .48 * smoothstep(1., 6., p.y));
    c = mix(vec3(.003), c, smoothstep(1. - edge, 1. + edge, pupil));
  } else { c *= .86 + blot.r * .28; bend = (blot.xy - .5) * .3; }
  if (uWetness > 0. && (cover <= 1 || cover == 4 || cover == 5)) {
    float exposed = smoothstep(-.35, .76, vOut.y);
    float wet = uWetness * (.24 + .76 * exposed) * (.58 + .42 * blot.b);
    c *= 1. - wet * (cover == 1 ? .39 : .22);
    aRough = mix(aRough, min(aRough, .24 + .18 * blot.r), wet);
  }
  float sheen = cover == 4 || cover == 1 ? 0. : vHide.w;
  c *= .66 + .12 * blot.g; // nothing alive is as white as paper`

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
      .replace('#include <common>', `#include <common>\n${SKIN}\nattribute vec3 ink; attribute vec2 lie; attribute vec4 hide; varying vec3 vInk, vGround, vOut; varying vec2 vLie; varying vec4 vHide; flat varying float vFade;`)
      .replace('#include <beginnormal_vertex>', 'mat4 P = posed(); vec3 objectNormal = mat3(P) * normal; objectNormal /= max(length(objectNormal), 1e-5);')
      .replace('#include <begin_vertex>', `vec3 transformed = (P * vec4(position, 1.)).xyz; vInk = ink; vLie = hide.x == ${CAT_EYE}.0 ? abs(position.xy) : lie; vHide = hide; vGround = transformed; vOut = objectNormal;
        vFade = texelFetch(uBones, ivec2(${WIDE - 1}, int(row + .5)), 0).x;`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\nuniform sampler2D uNoise; uniform float uWetness; varying vec3 vInk, vGround, vOut; varying vec2 vLie; varying vec4 vHide; flat varying float vFade;`)
      .replace('#include <color_fragment>', `${COAT}\ndiffuseColor.rgb = c;`)
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        ${RIM}
        uniform float uRimStrength;
        void directCoat(const in IncidentLight l, const in vec3 p, const in vec3 N, const in vec3 V, const in vec3 cc, const in PhysicalMaterial m, inout ReflectedLight r) {
          RE_Direct_Physical(l, p, N, V, cc, m, r);
          if (vHide.x < 1.5 || abs(vHide.x - 5.) < .5)
            r.directSpecular += fresnelRim(N, V, l.direction, l.color, m.diffuseContribution, m.roughness, uRimStrength);
        }
        #undef RE_Direct
        #define RE_Direct directCoat`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(aRough, .04, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (dot(bend, bend) > 0.) {
          vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vLie), s1 = dFdy(vLie);
          vec3 e0 = cross(q1, normal), e1 = cross(normal, q0), X = e0 * s0.x + e1 * s1.x, Y = e0 * s0.y + e1 * s1.y; float m = max(dot(X, X), dot(Y, Y));
          if (m > 0.) normal = normalize(normal + (X * bend.x + Y * bend.y) * inversesqrt(m) * .8);
        }
        float graze = 1. - saturate(dot(normal, normalize(vViewPosition)));
        if (sheen > 0.) { vec3 play = .5 + .5 * cos(6.2832 * (graze * 1.15 + vec3(.62, .28, .02)) ); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .5 + play * vec3(.05, .13, .1), sheen * (.35 + .65 * graze)); }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGround, normalize(vOut)) * BRDF_Lambert(material.diffuseColor);')
      // The ground right below throws back little light.
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= mix(.42, 1., smoothstep(-1., .35, vOut.y * (gl_FrontFacing ? 1. : -1.))); reflectedLight.indirectSpecular *= .6;')
  }
  look.customProgramCacheKey = () => 'animals'
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SKIN}\nattribute vec4 hide;`).replace('#include <begin_vertex>', 'vec3 transformed = (posed() * vec4(position, 1.)).xyz; if (hide.x > 3.5 && hide.x < 4.5 && bone.x < 10.5) transformed = vec3(0.); // closed quills only throw streaks on each other')
  }
  depth.customProgramCacheKey = () => 'animals-depth'
  return { look, depth }
}
