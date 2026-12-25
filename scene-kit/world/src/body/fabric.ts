// Materials for clothes, shoes and everything hard. Bare skin has its own file.
import * as THREE from 'three'
import { env } from '../world/materials'
import { FABRICS, extend, fabric, look, pics } from './skin'

/** How far through the stride or pedal turn we are, 0..1: folds wander with it instead of being printed on. */
export const sway = { value: 0 }

const WEAVE = /* glsl */ `
  uniform sampler2DArray uFab, uFabN; uniform vec4 uFabM[${FABRICS.length}]; uniform vec3 uDye[8];
  vec3 weave(vec2 p, int l) { return texture(uFab, vec3(p * uFabM[l].xy, float(l))).rgb * uFabM[l].z; }
  vec4 weaveBump(vec2 p, int l) { vec4 b = texture(uFabN, vec3(p * uFabM[l].xy, float(l))); b.xy = b.xy * 2. - 1.; return b; }`
const wear = { uFab: pics.uFab, uFabN: pics.uFabN, uFabM: pics.uFabM, uDye: look.uDye }

export const clothMaterial = extend(new THREE.MeshStandardMaterial({ roughness: 0.8 }), 'body-cloth', {
  uniforms: { ...wear, uSway: sway },
  // cp, cn: place and direction in the straightened garment. fab: fabric, dye each side of the seam, folds. edge: hem, seam, openness.
  vertDecl: 'attribute vec3 cp, cn, edge; attribute vec4 fab;',
  decl: 'varying vec3 vCp, vCn, vEdge; flat varying vec3 vFab; varying float vFold;',
  vert: 'vCp = cp; vCn = cn; vEdge = edge; vFab = fab.xyz; vFold = fab.w;',
  frag: /* glsl */ `${WEAVE}
    uniform float uSway;
    vec4 folds(vec2 p) {
      vec4 a = texture(uFabN, vec3(p * vec2(2.7, 1.5), ${fabric('folds')}.), 2.2), b = texture(uFabN, vec3(p.x * -2.4 + .37, p.y * 1.4 + .21, ${fabric('folds')}.), 2.2);
      a.xy = a.xy * 2. - 1.; b.xy = (b.xy * 2. - 1.) * vec2(-1., 1.);
      return mix(a, b, .5 - .5 * cos(uSway * 6.2832));
    }`,
  color: /* glsl */ `
    int fl = int(vFab.x + .5);
    vec3 cw = pow(abs(normalize(vCn)), vec3(6.)); cw /= cw.x + cw.y + cw.z;
    vec2 c0 = vCp.zy, c1 = vCp.xz, c2 = vCp.xy;
    vec3 thread = weave(c0, fl) * cw.x + weave(c1, fl) * cw.y + weave(c2, fl) * cw.z;
    vec3 dye = uDye[int((vEdge.y > 0. ? vFab.z : vFab.y) + .5)] * .93 + .02; // no cloth is ever quite as pure as its dye
    // Where three pieces of cloth meet the signed distance has to jump somewhere; no real seam is that steep.
    float seam = abs(vEdge.y) + step(2.2 * length(fwidth(vCp)), fwidth(vEdge.y)), hem = vEdge.x, px = max(fwidth(vEdge.y), 2e-4), hx = max(fwidth(hem), 2e-4);
    // Flat seam with its shadow line, and two rows of stitches along every hem.
    float ditch = smoothstep(.0011 + px, .0004, seam) * .0011 / (.0011 + px * .5);
    float run = dot(vCp, vec3(1., 1.3, .7));
    float rows = max(smoothstep(.0006 + hx, .0002, abs(hem - .017)), smoothstep(.0006 + hx, .0002, abs(hem - .0215))) * (.55 + .45 * smoothstep(-.2, .2, sin(run * 1900.))) * .0008 / (.0008 + hx * .5);
    diffuseColor.rgb = dye * mix(vec3(1.), thread, .85) * (1. - .55 * ditch) * (1. - .3 * rows);
    vec4 fo = folds(c0) * cw.x + folds(c2) * max(cw.z + cw.y, .001);
    // Valleys of the folds see less sky.
    float shade = mix(1., clamp(.62 + fo.z * .55, .6, 1.06), clamp(vFold, 0., 1.) * .8);
    diffuseColor.rgb *= shade * mix(.22, 1., vEdge.z);`,
  rough: 'fl == 1 ? .58 : .82',
  normal: /* glsl */ `
    {
      vec3 at = -vViewPosition;
      vec4 f0 = folds(c0), f2 = folds(c2);
      normal = bendBy(normal, at, c0, f0.xy * cw.x * vFold * .85);
      normal = bendBy(normal, at, c2, f2.xy * (cw.z + cw.y) * vFold * .85);
      vec4 w0 = weaveBump(c0, fl), w1 = weaveBump(c1, fl), w2 = weaveBump(c2, fl);
      normal = bendBy(normal, at, c0, w0.xy * cw.x * .8);
      normal = bendBy(normal, at, c1, w1.xy * cw.y * .8);
      normal = bendBy(normal, at, c2, w2.xy * cw.z * .8);
      normal = bendBy(normal, at, vEdge.yx, vec2(sign(vEdge.y) * smoothstep(.002 + px, .0006, seam) * .45, -rows * .3));
    }`,
  // Fine fibres catch light at the rim and let a little through.
  light: /* glsl */ `
    void RE_Direct_Cloth(const in IncidentLight l, const in vec3 p, const in vec3 N, const in vec3 V, const in vec3 cc, const in PhysicalMaterial m, inout ReflectedLight r) {
      float nl = dot(N, l.direction), d = clamp((nl + .12) / 1.12, 0., 1.), rim = pow(1. - saturate(dot(N, V)), 3.);
      r.directDiffuse += d * l.color * BRDF_Lambert(m.diffuseContribution) * (1. + rim * .6);
      r.directSpecular += saturate(nl) * l.color * BRDF_GGX(l.direction, V, N, m) * .8;
    }
    #undef RE_Direct
    #define RE_Direct RE_Direct_Cloth`,
})

/** Shoes wear their own pictures, thrown onto them from above, both sides and behind. */
export const shoeMaterial = extend(new THREE.MeshStandardMaterial({ roughness: 0.72 }), 'body-shoe', {
  uniforms: { uShoe: pics.uShoe, uShoeN: pics.uShoeN, uDye: look.uDye },
  // top.xy + side.xy, rear.xy + layer + outer side, plain colour (alpha 0 = picture)
  vertDecl: 'attribute vec4 up2, back2, plain;',
  decl: 'varying vec4 vUp2, vBack2, vPlain; varying vec3 vBn;',
  vert: 'vUp2 = up2; vBack2 = back2; vPlain = plain; vBn = normal;',
  frag: 'uniform sampler2DArray uShoe, uShoeN; uniform vec3 uDye[8]; vec4 shoeN(vec2 p, float l) { vec4 b = texture(uShoeN, vec3(p, l)); b.xy = b.xy * 2. - 1.; return b; }',
  color: /* glsl */ `
    vec3 bn = normalize(vBn);
    float set = floor(vBack2.z + .5), ls = set + (vBack2.w > 0. ? 1. : 2.);
    // From above wins on everything that is not a wall.
    vec3 sw = vec3(smoothstep(.36, .62, bn.y), 0., smoothstep(.62, .85, bn.z) * smoothstep(.5, .3, bn.y)); sw.y = max(0., 1. - sw.x - sw.z);
    vec4 a = texture(uShoe, vec3(vUp2.xy, set)), b = texture(uShoe, vec3(vUp2.zw, ls)), c = texture(uShoe, vec3(vBack2.xy, set + 3.));
    vec3 photo = a.rgb * sw.x + b.rgb * sw.y + c.rgb * sw.z;
    // Only the strongly coloured parts take the dye; foam and laces stay as they are.
    float hi = max(photo.r, max(photo.g, photo.b)), lo = min(photo.r, min(photo.g, photo.b)), sat = smoothstep(.45, .8, (hi - lo) / max(hi, .01)) * step(set, 1.);
    photo = mix(photo, uDye[6] * (photo.r / .62), sat * .96);
    diffuseColor.rgb = mix(photo * .92, vPlain.rgb, vPlain.a);`,
  rough: 'mix(set > 2. ? .5 : .78, .85, vPlain.a)',
  normal: /* glsl */ `
    {
      vec3 at = -vViewPosition; float k = 1. - vPlain.a;
      normal = bendBy(normal, at, vUp2.xy, shoeN(vUp2.xy, set).xy * sw.x * k * .9);
      normal = bendBy(normal, at, vUp2.zw, shoeN(vUp2.zw, ls).xy * sw.y * k * .9);
      normal = bendBy(normal, at, vBack2.xy, shoeN(vBack2.xy, set + 3.).xy * sw.z * k * .9);
    }`,
})

/** Sheet of graphics for the painted frame, drawn by the bicycle. */
export const decal = { value: null as THREE.Texture | null }

/** Paint, metal, rubber, plastic and glass of the bicycle and the watch. */
export const gearMaterial = extend(new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.06 }), 'body-gear', {
  uniforms: { ...wear, uNight: env.uNight, uDecal: decal },
  // tint, dye number (-1 = own colour). fin: roughness, metal, clear coat, glow. gp: laid-out place in metres, fabric layer (-1 none)
  vertDecl: 'attribute vec4 tint, fin; attribute vec3 gp;',
  decl: 'varying vec4 vTint, vFin; varying vec2 vGp; flat varying float vLay;',
  vert: 'vTint = tint; vFin = fin; vGp = gp.xy; vLay = gp.z;',
  frag: `${WEAVE}\nuniform float uNight; uniform sampler2D uDecal;`,
  color: /* glsl */ `
    vec3 paint = vTint.rgb * (vTint.a > -.5 ? uDye[int(vTint.a + .5)] : vec3(1.));
    int gl0 = int(max(vLay, 0.) + .5); float woven = step(-.5, vLay);
    vec4 gb = vec4(0.);
    if (woven > .5) { paint *= mix(vec3(1.), weave(vGp, gl0), .9); gb = weaveBump(vGp, gl0); }
    if (vLay < -1.5) paint = mix(paint, uDye[5], smoothstep(.35, .65, texture(uDecal, vec2(vGp.x, 1. - vGp.y)).r));
    diffuseColor.rgb = paint;`,
  rough: 'clamp(vFin.x + gb.w * .15, .04, 1.)',
  metal: 'vFin.y',
  normal: 'if (woven > .5) normal = bendBy(normal, -vViewPosition, vGp, gb.xy * .8);',
  glow: 'if (vFin.w > 0.) totalEmissiveRadiance += vTint.rgb * vFin.w * (vFin.w > 5. ? 1. : uNight);',
  after: (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = vFin.z;') },
})
