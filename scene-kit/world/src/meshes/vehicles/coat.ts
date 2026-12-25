import * as THREE from 'three'
import { SURF_GLSL, surf } from '../../textures/surfaces'
import { env } from '../../world/materials'
import { PRINT_GLSL, prints } from './prints'

/**
 * The one material of all vehicles and boats: clear-coated paint in the instance colour, glass one can see through,
 * lamp lenses, tyres, plates, cloth, and everything `solid` can do. It is in the transparent queue because of the glass,
 * but writes depth, so the parts sort themselves; Form puts the glass last.
 */
export const coat = new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, depthWrite: true, premultipliedAlpha: true })
/** How much of a street the reflections pretend to see near the horizon, 0 for open land or water. */
export const town = { value: 0.92 }

/**
 * What a panel mirrors, besides the sky: house fronts on both sides of the street the car stands along, crowns of trees,
 * and the road below with the car's own shadow. Worked out in the car's own space, so it slides over the body as one
 * walks past. Gives the light and how much of the sky it hides.
 */
const STREET = /* glsl */ `
  float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  /** Share of a repeating gap a..b at p, blurred over w */
  float gaps(float p, float a, float b, float w) { float f = fract(p), m = (a + b) * .5, h = (b - a) * .5; return mix(smoothstep(h + w, h - w, abs(f - m)), b - a, smoothstep(.25, .8, w)); }
  vec4 street(vec3 world, float rough) {
    vec3 d = vec3(world.x * vPose.y - world.z * vPose.x, world.y, world.x * vPose.x + world.z * vPose.y), s = vec3(uSunDir.x * vPose.y - uSunDir.z * vPose.x, uSunDir.y, uSunDir.x * vPose.x + uSunDir.z * vPose.y);
    bool afloat = vPose.z < -.5;
    float day = 1. - uNight, side = d.x < 0. ? -1. : 1., wide = afloat ? 17. : side > 0. ? 6.5 : 12.5, t = (wide - vOp.x * side) / max(abs(d.x), 2e-3);
    vec2 h = vec2(vOp.z + d.z * t, max(vOp.y, .02) + d.y * t);
    vec3 amb = uHorizon * .42 + uZenith * .12;
    float haze = 1. - exp(-t * .009), soft = min(rough * t * .7, 6.);
    vec2 w = min(fwidth(h) + soft, 40.);
    // Where the line of sight meets the height of the crowns; derivatives are taken before any branch.
    vec2 g = vOp.xz + d.xz * ((6.2 - vOp.y) / max(d.y, .04)), gw = min(fwidth(g) + rough * 9., 30.);
    // House fronts: every one with its own height, colour and rows of windows
    float id = floor(h.x / 6.4 + vPose.w * 9.) + side * 57., a = hash1(id), b = hash1(id + 3.7), top = (afloat ? 9. : 8.) + 7.5 * b;
    vec3 wall = a < .4 ? mix(vec3(.17, .075, .05), vec3(.1, .05, .042), b) : a < .75 ? mix(vec3(.42, .37, .29), vec3(.3, .28, .25), b) : mix(vec3(.12, .115, .11), vec3(.5, .49, .46), b);
    float ground = 1. - smoothstep(3.1 - w.y, 3.3 + w.y, h.y);
    float win = gaps(h.x / 1.6 + a, .24, .76, w.x / 1.6) * gaps(h.y / 3.15 - .06, .28, .82, w.y / 3.15);
    win = mix(win, gaps(h.x / 3.2 + b, .06, .94, w.x / 3.2) * smoothstep(.3, .5, h.y) * .9, ground);
    vec3 light = amb * .8 + uSunCol * day * max(0., -side * s.x) * 1.15 * smoothstep(1., 7., h.y);
    float lit = step(.62, hash1(floor(h.x / 1.6 + a) * 3.1 + floor(h.y / 3.15) * 7.7)) * smoothstep(1.2, .3, w.y);
    vec3 house = mix(wall * light, vec3(.03, .035, .04) + uHorizon * .13 * day + vec3(1.2, .75, .35) * uNight * mix(lit * .2, .13 * step(.5, hash1(id + 9.1)), ground), win);
    house = mix(house, uHorizon * (1. - uNight * .6), haze);
    float hides = smoothstep(top + .15 + w.y, top - .15 - w.y, h.y) * (1. - haze * .55);
    // Crowns of trees beside the road
    if (!afloat && d.y > .06) {
      float lod = log2(max(max(gw.x, gw.y) * 256. * .35, 1.));
      float n = textureLod(uNoise, g * .045 + vPose.w, 1.).r, leaf = textureLod(uNoise, g * .35, lod).g - .5;
      float band = smoothstep(3.4, 1.4, abs(abs(g.x - .6) - 4.2)) * smoothstep(.04, .3, d.y), c = smoothstep(.52, .6, n + leaf * .5) * band * .85;
      house = mix(house, vec3(.035, .05, .014) * (amb * 1.6 + uSunCol * day * (.5 + leaf)), c); hides = max(hides, c);
    }
    if (d.y < 0.) {
      float tg = (max(vOp.y, .02) + (afloat ? .02 : 0.)) / max(-d.y, 1e-3); vec2 q = vOp.xz + d.xz * tg, e = max(abs(q) - vec2(.95, 2.1), 0.);
      vec3 road = mix(vec3(.15, .145, .138), vec3(.27, .255, .235), smoothstep(1.35, 1.6, q.x)) * (.8 + .4 * textureLod(uNoise, q * .21, 1.).g) * (amb * 1.15 + uSunCol * day * max(s.y, 0.) * .75);
      road *= mix(.2, 1., smoothstep(0., .95, length(e)));
      if (afloat) road = mix(vec3(.02, .035, .03), uHorizon * .4, .5);
      // Where the ground ends the fronts begin
      house = mix(road, house, smoothstep(.8, 1.2, tg / t)); hides = 1.;
    }
    return vec4(house, hides);
  }`

const LOOK = /* glsl */ `
  int fx = int(floor(vSurf.x + .5));
  vec3 cb = vColor.rgb; vec2 kp = kitUv(); vec4 kb = vec4(0.);
  float cRough = vSurf.y, cMetal = vSurf.z, cCoat = 0., cCoatR = .03, cAlpha = 1., cGlow = vSurf.w, cSeed = vPose.w, cShade = vShade; vec2 slope = vec2(0.), wavy = vec2(0.);
  float cw = max(length(fwidth(kp)), 1e-5), gapAt = 0., gapTilt = 0.;
  vec4 grit = texture2D(uNoise, kp * 1.7 + cSeed);
  bool paint = vSurf.w < -.5;
  if (fx >= 0) {
    // A quarter on top of the layer turns the grain by 90 degrees where the surface faces up.
    if (fract(vSurf.x) > .1 && abs(vOn.y) > max(abs(vOn.x), abs(vOn.z))) kp = kp.yx;
    // Mostly light and dark: a tone relative to brown wood would turn green or grey paint blotchy.
    vec3 tone = surfTone(kp, fx); cb *= mix(vec3(dot(tone, vec3(.55, .4, .05))), tone, .35); kb = surfBump(kp, fx); slope = kb.xy; cRough += kb.w * .15;
  }
  if (paint) {
    bool own = vSurf.w > -1.5;
    if (own) cb *= vPaint;
    // Greys, blues and dark tones are metallic paints; white and bright signal colours are solid ones.
    float hi = max(cb.r, max(cb.g, cb.b)), lo = min(cb.r, min(cb.g, cb.b)), sat = (hi - lo) / max(hi, 1e-3);
    float met = (1. - smoothstep(.5, .7, hi)) * (1. - smoothstep(.7, .92, sat) * smoothstep(.12, .3, hi)) * (fx < 0 ? 1. : 0.);
    // White lacquer swallows more light than paper does; without this a white car is one bright patch.
    cb *= 1. - .34 * smoothstep(.35, .8, dot(cb, vec3(.21, .72, .07)));
    float near = 1. - smoothstep(.0006, .0035, cw);
    vec2 cell = floor(kp * 1100.), r2 = fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5453) - .5;
    if (fx < 0) { slope = r2 * .16 * met * near; cCoat = 1.; wavy = (texture2D(uNoise, kp * 5.5).rg - .5) * .012; }
    cb *= 1. + r2.x * .22 * met * near;
    if (vSurf.z > 1.5) {
      // Shut line: a dark slot, and panel edges that roll into it. Farther away it fades instead of breaking up into dots.
      gapAt = (vSurf.z - 3.) * .0062; cMetal = 0.;
      float d = abs(gapAt), aa = max(fwidth(gapAt), 1e-5), dark = clamp((.0017 - d) / aa + .5, 0., 1.) * min(1., .0034 / aa), edge = clamp(1. - (d - .0017) / .0042, 0., 1.) * min(1., .009 / aa);
      gapTilt = -sign(gapAt) * edge * edge * (1. - dark) * .85; cShade *= (1. - .5 * edge * edge) * (1. - .93 * dark); cb *= 1. - .9 * dark;
    }
    cMetal = max(cMetal, met * mix(.42, .6, smoothstep(.15, .45, hi))); cRough = mix(.5, .37, met);
    // Road film near the ground and behind the wheels, dried runs down the sides, a little dust on top. Some are washed, some never.
    float dirt = max(0., -vSurf.w - (own ? 1. : 2.)) * 2.5, soil = .25 + 1. * cSeed * cSeed, up = max(vOn.y, 0.);
    float run = texture2D(uNoise, vec2(kp.x * 3.7, kp.y * .24) + cSeed).g;
    float film = (smoothstep(.42, .14, vOp.y) * .22 + dirt * .62) * (.3 + .9 * grit.g + .5 * (grit.a - .5)) + smoothstep(.5, .72, run) * (1. - up) * .045 * smoothstep(1.3, .5, vOp.y) + up * up * (.02 + grit.r * grit.g * .12);
    film = clamp(film * soil, 0., .8);
    cb = mix(cb, vec3(.19, .168, .14), film); cMetal *= 1. - film; cCoatR += film * .5 + grit.b * .012; cCoat *= (1. - min(1., film * 1.3));
  } else if (fx == -2) { cAlpha = vSurf.z; cMetal = 0.; cCoat = 1.; cCoatR = .02; cRough = .04; float dust = grit.g * grit.r * .1 * cSeed; cAlpha += dust; cb = mix(cb, vec3(.3, .28, .25), min(1., dust * 4.)); wavy = (texture2D(uNoise, kp * 1.3).rg - .5) * .005; }
  else if (fx == -3) {
    // Lens: a smooth cover over a field of small prisms.
    vec2 c = fract(kp * 130.) - .5; float show = 1. - smoothstep(.0015, .006, cw);
    slope = sign(c) * step(abs(c.yx), abs(c)) * .4 * show; cCoat = 1.; cCoatR = .02;
    cb *= mix(1., .55 + 1.1 * max(abs(c.x), abs(c.y)), show);
  } else if (fx == -4) {
    vec2 h = kp * vec2(1., 1.1547) * 44.; h.x += .5 * floor(mod(h.y, 2.)); vec2 c = abs(fract(h) - .5);
    float hole = 1. - smoothstep(.30, .42, max(c.x, c.y)); float show = 1. - smoothstep(.004, .016, cw);
    cb *= mix(.5, 1. - .93 * hole, show); cRough = mix(.6, mix(cRough, .95, hole), show);
  } else if (fx == -5) {
    vec2 c = kp * 420.; float show = 1. - smoothstep(.0008, .003, cw), over = step(.5, fract((floor(c.x) + floor(c.y)) * .5 + .25));
    cb *= (1. + (grit.r - .5) * .22 + (grit.g - .5) * .12) * mix(1., .82 + .3 * over, show); slope = (grit.xy - .5) * .1; 
  } else if (fx == -6) {
    // Tyre: colour carries turns round the wheel and the way across it, 0 at the inner bead and 1 at the outer one.
    float t = vColor.r, a = vColor.g, m = abs(a - .5);
    cb = vec3(.024) * (1. + (grit.g - .5) * .5); cRough = .8;
    float ww = max(fwidth(a), 1e-4), wt = min(fwidth(t), .5);
    float tread = 1. - smoothstep(.2, .215, m), show = 1. - smoothstep(.002, .007, wt);
    float k = t * 64. + (a > .5 ? .5 : 0.) + m * 3.2, cut = smoothstep(.12, .05, abs(fract(k) - .5) * (m < .07 ? 2.2 : 1.));
    cut = max(cut, max(smoothstep(.012, .006, abs(m - .055)), smoothstep(.012, .006, abs(m - .135))));
    cb *= mix(1., mix(1.7, .22, cut * show), tread);
    float rib = smoothstep(.6, 1., abs(fract(t * 190.) - .5) * 2.) * smoothstep(.225, .24, m) * smoothstep(.29, .275, m);
    float ring = smoothstep(.006, .0, abs(m - .30)) + smoothstep(.006, .0, abs(m - .44)) + smoothstep(.006, .0, abs(m - .455));
    vec2 dt = vec2(dFdx(t), dFdy(t)); dt = mix(dt, vec2(0.), step(.3, abs(dt)));
    float across = (m - .335) / .075, word = a > .5 ? textureGrad(uPrint, tyreAt(vec2(1. - fract(t), clamp(across, 0., 1.))), vec2(-dt.x, dFdx(m) * .33), vec2(-dt.y, dFdy(m) * .33)).a * step(0., across) * step(across, 1.) : 0.;
    float raised = max(max(rib * .6, ring) * show, word) * (1. - tread);
    cb += raised * .024; cRough -= raised * .22;
    // Dust sits on the wall and in the grooves; the tread itself is polished by the road.
    cb = mix(cb, vec3(.14, .125, .105), (smoothstep(.2, 0., vOp.y) * .12 + (1. - tread) * (.05 + .2 * cSeed) * grit.r + tread * .14 * grit.r) * (.4 + grit.g));
  } else if (fx == -7) { vec4 c = texture2D(uPrint, plateAt(vColor.rg, vColor.b, cSeed)); cb = c.rgb * .82; cRough = .35; cCoat = .5; cb = mix(cb, vec3(.19, .17, .14), grit.g * grit.r * .4 * cSeed); }
  else if (fx == -8) cAlpha = smoothstep(0., 1., vColor.r) * vSurf.y;
  else if (fx == -9) { float s = abs(fract((kp.x + kp.y) * 55.) - .5); cb *= mix(.75, .55 + s, 1. - smoothstep(.003, .012, cw)); }
  else if (fx == -10) { cCoat = .6; cMetal = 0.; }
  else if (fx == -11) { vec4 c = texture2D(uPrint, vColor.rg); if (c.a < .03) discard; cAlpha = c.a; cb = c.rgb / c.a; }
  else if (fx == -12) {
    // Old headlamp: a reflector behind pressed glass with upright flutes
    float show = 1. - smoothstep(.002, .008, cw), v = kp.x * 95.;
    slope = vec2(sin(v * 6.2832) * .32 * show, step(.93, fract(kp.y * 19.)) * .2 * show); cMetal = .75; cRough = mix(.35, .16, show); cCoat = 1.; cCoatR = .02;
  }
  diffuseColor = vec4(cb, cAlpha);`

coat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, env, surf, { uTown: town, uPrint: prints })
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>\nuniform vec3 uSunDir; attribute vec4 surf; attribute float shade; varying vec4 vSurf; varying vec3 vOp, vOn, vPaint; varying float vShade;
      // Direction of its own z axis in the world, its height, and a number that stays with it
      flat varying vec4 vPose;`)
    .replace('#include <color_vertex>', `vColor = vec4(color.rgb, 1.); vPaint = vec3(1.); vPose = vec4(0., 1., 0., .3);
      #ifdef USE_INSTANCING_COLOR
        vPaint = instanceColor.rgb;
      #endif
      #ifdef USE_INSTANCING
        vPose = vec4(normalize(instanceMatrix[2].xz), instanceMatrix[3].y, fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453));
      #endif`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vShade = shade; vOp = position; vOn = normal;')
    // Near the edge of its own shade a smooth panel would catch shadow from its neighbours: dots all over the paint.
    .replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
      #if defined(USE_SHADOWMAP) && NUM_SUN_LIGHT_SHADOWS > 0
        vSunShadowWorldPosition.xyz += uSunDir * .055 + shadowWorldNormal * .06 * (1. - abs(dot(shadowWorldNormal, uSunDir)));
      #endif`)
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\n${SURF_GLSL}\n${PRINT_GLSL}\nuniform float uNight, uTown; uniform vec3 uHorizon, uZenith, uSunDir, uSunCol; uniform sampler2D uNoise; varying vec4 vSurf; varying vec3 vOp, vOn, vPaint; varying float vShade; flat varying vec4 vPose;
      vec2 kitUv() { vec3 a = abs(vOn); return a.y > a.x && a.y > a.z ? vOp.xz : a.x > a.z ? vOp.zy : vOp.xy; }
      ${STREET}`)
    // The usual shadow filter turns its pattern from pixel to pixel, which shows as a weave on anything this smooth.
    .replace('#include <shadowmap_pars_fragment>', THREE.ShaderChunk.shadowmap_pars_fragment.replace('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;', 'float phi = .7;'))
    .replace('#include <color_fragment>', LOOK)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(cRough, .04, 1.);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cMetal;')
    .replace('#include <normal_fragment_maps>', 'if (dot(slope, slope) > 0.) normal = surfBend(normal, -vViewPosition, kp, slope);\nif (gapTilt != 0.) normal = surfBend(normal, -vViewPosition, vec2(gapAt, 0.), vec2(gapTilt, 0.));')
    // Lacquer is never quite flat: reflections of straight edges wobble a little.
    .replace('#include <clearcoat_normal_fragment_maps>', 'if (dot(wavy, wavy) > 0.) clearcoatNormal = surfBend(clearcoatNormal, -vViewPosition, kp, wavy);\nif (gapTilt != 0.) clearcoatNormal = surfBend(clearcoatNormal, -vViewPosition, vec2(gapAt, 0.), vec2(gapTilt, 0.));')
    .replace('#include <emissivemap_fragment>', `
      #ifdef MOVING
        if (fx == -10) totalEmissiveRadiance += cb.r > cb.g * 2.5 ? cb * (.5 + uNight * 2.2 + vBrake * 9.) : cb.b > cb.r * .6 ? cb * (1.5 + uNight * 14.) : vec3(0.);
        else if (fx == -3 || fx == -12) totalEmissiveRadiance += cb.r > cb.g * 2.5 ? cb * (uNight * 1.6 + vBrake * 7.) : cb.b > cb.r * .6 ? cb * uNight * 12. : vec3(0.);
      #endif
      if (cGlow > 0.) totalEmissiveRadiance += cb * (cGlow > 1. ? cGlow : cGlow * uNight * 6.);`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
material.clearcoat = cCoat; material.clearcoatF0 = vec3(.045); material.clearcoatRoughness = min(max(cCoatR, .045) + geometryRoughness, 1.);
      // Under lacquer the pigment itself has no shine; only the flakes do.
      if (paint && fx < 0) { material.specularColor *= .15; material.specularF90 = .08 + metalnessFactor * .4; material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor); }`)
    .replace('#include <lights_fragment_maps>', `
      bool glossy = cCoat > 0.;
      vec4 seen = street(transformDirectionByInverseViewMatrix(reflect(-geometryViewDir, glossy ? geometryClearcoatNormal : geometryNormal), viewMatrix), (glossy ? material.clearcoatRoughness : material.roughness) - .04);
      seen.rgb *= envMapIntensity; seen.a *= uTown * (1. - .85 * smoothstep(.25, .65, glossy ? 0. : material.roughness));
      ` + THREE.ShaderChunk.lights_fragment_maps
      .replace('radiance += iblRadiance;', 'radiance += mix(iblRadiance, seen.rgb, seen.a);')
      .replace('clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );', 'clearcoatRadiance += mix(getIBLRadiance(geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness), seen.rgb, seen.a);'))
    // Houses hide the lower part of the sky, so sides get less of it than tops.
    .replace('#include <aomap_fragment>', `float open_ = mix(1., mix(.68, 1., smoothstep(-.35, .85, transformNormalByInverseViewMatrix(geometryNormal, viewMatrix).y)), uTown);
      reflectedLight.indirectDiffuse *= cShade * open_; reflectedLight.indirectSpecular *= cShade * cShade; clearcoatSpecularIndirect *= cShade;
      if (paint) { float cut = smoothstep(0., .75, cShade); reflectedLight.directDiffuse *= cut; reflectedLight.directSpecular *= cut; clearcoatSpecularDirect *= cut; }`)
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      if (fx == -8) gl_FragColor.rgb = vec3(0.);
      if (fx == -11) gl_FragColor.rgb *= cAlpha;
      if (fx == -2) { float f = 1. - saturate(dot(geometryNormal, geometryViewDir)); f *= f; gl_FragColor.a = mix(cAlpha, 1., f * f * f * .9); gl_FragColor.rgb = (totalDiffuse * cAlpha + (clearcoatSpecularDirect + clearcoatSpecularIndirect) * 1.6); }`)
    .replace('#include <premultiplied_alpha_fragment>', '')
}
coat.customProgramCacheKey = () => 'coat'
