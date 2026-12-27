import { layer } from '../../textures/surfaces'
import { BREEZE } from '../trees/wind'

/** Use the instance's actual attitude for precipitation. Keep settled deposits
 * independent of the clock; only falling rain follows the passing gusts. */
export const exposure = /* glsl */ `
  ${BREEZE}
  uniform float uRain, uWetness, uSnowCover;
  varying vec4 vExposure;
  vec4 streetExposure(vec3 viewNormal, mat4 own) {
    float scale = length(own[1].xyz);
    if (uWetness == 0. && uSnowCover == 0.) return vec4(0., 0., 0., scale);
    vec3 n = transformNormalByInverseViewMatrix(viewNormal, viewMatrix);
    float windward = -.5 * uWind * dot(n.xz, windAlong());
    float driven = 0.;
    if (uRain > 0. && uWind > 0.) driven = uRain * saturate(-dot(n.xz, breeze(own[3].xz)));
    return vec4(n.y, windward, driven, scale);
  }`

/** A height in local metres. The same filtered field that colours a mark
 * gives it two differently lit edges, without neighbouring texture reads.
 * Limit the slope on silhouettes, steep chip edges and projection seams. */
export const relief = /* glsl */ `
  varying vec4 vExposure;
  vec3 streetBump(vec3 N, vec3 p, float height, float detail) {
    vec3 dx = dFdx(p), dy = dFdy(p);
    vec3 a = cross(dy, N), b = cross(N, dx);
    float area = dot(dx, a);
    vec3 grad = (a * dFdx(height) + b * dFdy(height)) * vExposure.w;
    float k = inversesqrt(max(1.e-25, area * area + 12. * dot(grad, grad)));
    return normalize(N - sign(area) * k * grad * detail);
  }`

/** The four noise taps cover the whole object, runoff, patches a few cm
 * across, and the finish itself. Only the last one follows a part's grain.
 * Keep the large shapes in prop space through changes of mesh and UVs. */
export const wear = /* glsl */ `
  bool weathered = abs(vExtra.w) < .5 && vSurf.w <= 0.;
  vec4 patches, streak, nz;
  float fine, mott, smear;
  float pixel = max3(fwidth(vOp));
  float detail = 1. - smoothstep(.0015, .012, pixel);
  float absorb = 0., scuff = 0., bare = 0., exposed = 0., contactShade = 1.;
  float height = 0., film = 0., canvas = 0.;
  if (weathered) {
    // The fractional rim is also baked onto plain (-1) plastic and steel.
    int finish = vSurf.x > -.5 ? kl : -1;
    float edge = saturate((vSurf.x - float(finish)) * 2.5);
    bool timber = finish == ${layer('wood')};
    bool masonry = finish >= ${layer('brick-red')} && finish <= ${layer('concrete')};
    vec2 spot = vOwn.yz;
    vec2 broad = vec2(vOp.x - .72 * vOp.z, vOp.y + .68 * vOp.z);
    vec2 across = vec2(vOp.x + .58 * vOp.y, vOp.z - .83 * vOp.y);
    vec2 cut = timber ? kp * vec2(.16, 4.7) : vSurf.z >= .5 ? kitUv() * vec2(.39, 5.6) : broad * 4.7;
    patches = texture2D(uNoise, broad * .27 + spot.yx);
    streak = texture2D(uNoise, vec2((vOp.x + vOp.z) * 1.7, vOp.y * .21) + spot);
    nz = texture2D(uNoise, across * 1.37 + spot * 3.1);
    vec4 grain = texture2D(uNoise, cut + spot);
    fine = grain.a - .5; mott = nz.r - .5;
    smear = (streak.g - .5) * (1. - abs(vOn.y));
    float age = vOwn.x, speck = 1. - smoothstep(.00045, .003, pixel);
    float foot = 1. - smoothstep(.015, .18 + age * .12, vOp.y - (nz.g - .5) * .26);
    float shut = 1. - smoothstep(.2, .66, vExtra.z);
    float sky = vExtra.z * max(0., vOn.y);
    float reach = smoothstep(.24, .5, vOp.y) * (1. - smoothstep(1.11, 1.58, vOp.y));
    float polish = reach * vExtra.z * (.21 + .6 * edge + .4 * sky) * smoothstep(.28, .69, patches.g + .13 * age);
    contactShade -= .38 * (1. - smoothstep(.0, .065, abs(vOp.y))) * (1. - .6 * shut);
    diffuseColor.rgb *= (1. + smear * .25 + mott * .17 + (patches.r - .5) * .27) * (.94 + vOwn.y * .12);
    if (vExtra.w > .1) {
      // Dark mica and proud quartz in a softer matrix; crust in the hollows.
      float g = nz.a + .5 * patches.a;
      float mica = smoothstep(.86, 1.04, g) * detail;
      float crust = smoothstep(.5, .74, nz.b + sky * .06 + (age - .5) * .1);
      diffuseColor.rgb *= (1.55 - .55 * smoothstep(.5, .65, g) - .5 * mica) * (1. - .42 * crust);
      absorb = .36; scuff = .17 * crust - .24 * mica;
      height = .00095 * (.75 - g) + .0002 * fine;
    } else if (vSurf.z >= .5) {
      // Brushing survives on bright metal. Galvanised parts have broader
      // facets; warm alloys tarnish towards green in protected recesses.
      float oxide = smoothstep(.49, .81, nz.b + .12 * shut + .08 * foot + .18 * (age - .5) - .15 * edge - .2 * polish);
      float warm = smoothstep(.06, .34, vColor.r - vColor.b);
      vec3 tarnish = mix(vec3(.71, .68, .64), vec3(.38, .82, .76), warm);
      float brush = finish == ${layer('metal-painted')} ? (nz.a - .5) * detail : fine * speck;
      diffuseColor.rgb *= mix(vec3(1.), tarnish, oxide) * (1. + .24 * brush);
      scuff = .2 * oxide + .28 * brush - .065 * edge - .1 * polish;
      height = .00023 * fine + .00035 * oxide * (nz.a - .5);
      bare = oxide * (.33 + .25 * warm);
    } else if (finish == ${layer('metal-painted')}) {
      // Through enamel, primer, then steel. Repeated rubbing keeps a few
      // exposed edges bright; low chips turn to rough, nonmetallic oxide.
      float chip = nz.g * .62 + grain.a * .38 + edge * .19 + foot * .07 + (age - .5) * .16 + (patches.g - .5) * .4 - .03;
      float blur = .015 + .048 * (1. - detail);
      float lip = smoothstep(.7 - blur, .7 + blur, chip);
      float through = smoothstep(.73 - blur, .73 + blur, chip);
      exposed = through * smoothstep(.29, .72, edge + .45 * polish - .5 * foot - .38 * age - .42 * shut);
      float rust = smoothstep(.6, .85, nz.b + foot * .24 - .06) * smoothstep(.0, .3, foot) * .75;
      vec3 scale = mix(vec3(.145, .055, .019), vec3(.044, .028, .021), nz.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .55 + vec3(.13, .12, .11), lip * .8);
      diffuseColor.rgb = mix(diffuseColor.rgb, scale, max(through, rust));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.37, .36, .34), exposed);
      bare = max(through - exposed, rust); scuff = .08 * lip - .08 * edge + .06 * age - .11 * polish;
      // Avoid feeding any fwidth-based coverage back into height derivatives.
      height = -.00034 * smoothstep(.715, .75, chip) + .00024 * rust * fine + .00009 * (grain.r - .5);
      kb.xy *= .62 + .38 * bare;
    } else if (timber) {
      // The kit lays U along each board, even on a turned or sloping slat.
      float grey = smoothstep(.38, .72, nz.b + sky * .1 + (age - .5) * .4 - .16 * polish);
      float split = smoothstep(.61, .8, grain.g + .25 * fine + .1 * grey);
      float tone = dot(diffuseColor.rgb, vec3(.4, .4, .2));
      diffuseColor.rgb = mix(diffuseColor.rgb, tone * vec3(1.12, 1.08, 1.), grey * .56);
      diffuseColor.rgb *= 1. - edge * .15 - .29 * split * detail - .13 * smoothstep(.62, .8, nz.g) + .14 * fine;
      absorb = .76; scuff = .16 * grey + .14 * split * detail - .08 * edge - .22 * polish;
      height = -.00037 * split + .00013 * fine;
      kb.xy *= 1. - .48 * polish;
    } else if (masonry || finish == ${layer('earth')} || finish == ${layer('bark')} || finish == ${layer('asphalt')}) {
      // Damp rises unevenly through masonry and leaves a pale mineral line.
      float stain = smoothstep(.5, .75, nz.b + (age - .5) * .1);
      float tide = vOp.y - .09 - .07 * age - .14 * (patches.g - .5) - .055 * mott;
      float salt = (1. - smoothstep(.003, .026 + pixel, abs(tide))) * (1. - smoothstep(.01, .06, pixel));
      float pits = smoothstep(.57, .81, nz.a + .18 * fine);
      diffuseColor.rgb *= 1. - .26 * stain - .23 * pits * detail - .16 * foot;
      if (masonry) diffuseColor.rgb += .047 * salt * (1. - uWetness);
      absorb = 1.; scuff = .07 + .09 * stain + .09 * pits * detail;
      height = -.00084 * pits + .00032 * fine;
    } else {
      // Moulded plastic chalks in the sun, with smoother, handled rims.
      // The rougher cloth, rubber and paper finishes keep their tooth.
      float tooth = smoothstep(.58, .92, vSurf.y);
      float chalk = smoothstep(.48, .82, patches.g + age * .17) * sky * (1. - .64 * polish);
      diffuseColor.rgb += chalk * (.009 + .05 * diffuseColor.rgb);
      diffuseColor.rgb *= 1. + (.11 + .28 * tooth) * fine;
      scuff = chalk * .14 + .14 * fine - (.06 * edge + .13 * polish) * (1. - tooth);
      absorb = .45 * tooth;
      height = (.00009 + .00028 * tooth) * fine + .00018 * mott;
      // Striped awnings and parasols alternate dyed and undyed rough canvas.
      // Only resolve the coarse weave at macro distances; leave the broader
      // directional creasing and diffuse fuzz visible as the yarns merge.
      if (finish < 0 && vSurf.y > .76 && vSurf.y < .91) {
        canvas = smoothstep(1.37, 1.91, vOp.y) * (vSurf.w < -.5 ? 1. : smoothstep(.02, .38, max3(vColor.rgb)));
        float crease = canvas * (streak.r - .5);
        if (pixel < .0012) {
          vec2 loom = sin(across * vec2(2780., 3100.) + .48 * nz.rb);
          float weave = (loom.x + loom.y) * (1. - smoothstep(.00035, .0012, pixel));
          diffuseColor.rgb *= 1. + .085 * weave * canvas;
        }
        diffuseColor.rgb *= 1. + .32 * crease;
        height += .0013 * crease;
        absorb += .39 * canvas;
      }
    }
    // Break the splash line into a dense foot, flecks above and long runs.
    // Silt scatters less light deep inside a dark grille or a joint.
    float flecks = smoothstep(.54, .81, nz.a + .2 * fine);
    float dust = smoothstep(.55, .95, vOn.y) * max(0., .09 + mott * .32);
    float run = smoothstep(.06, .24, -smear) * .23;
    float dirt = foot * (.15 + .14 * age + .12 * absorb + .22 * flecks * detail) + shut * (.14 + age * .14)
               + dust * (1. - uWetness) + run * (.5 + age * .5);
    dirt = min(.66, dirt * (1. - .7 * polish));
    vec3 silt = mix(vec3(.065, .054, .041), vec3(.14, .124, .103), nz.g);
    silt *= .15 + .85 * smoothstep(.001, .042, max3(vColor.rgb));
    diffuseColor.rgb = mix(diffuseColor.rgb, silt, dirt) * (1. - .19 * shut);
    // Plain untagged colours include the food and flowers on market stands.
    bool perch = finish >= 0 || vSurf.z >= .5 || vSurf.w < -.5 || canvas > 0.;
    if (perch && sky > .59 && vOn.y > .72 && vOp.y > .4 && pixel < .045) {
      // Droppings fade away as their footprint shrinks below a few pixels.
      vec2 cq = vOp.xz / .15 + spot * 41., ci = floor(cq);
      vec3 h = fract(sin(vec3(dot(ci, vec2(12.7, 31.1)), dot(ci, vec2(26.9, 18.3)), dot(ci, vec2(11.3, 41.7)))) * 4375.85);
      float r = length(cq - ci - .3 - .4 * h.xy) + fine * .3;
      float mark = step(.965 - age * .055, h.z) * (1. - smoothstep(.1, .2, r)) * (1. - smoothstep(.009, .045, pixel));
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.5, .49, .45), vec3(.16, .15, .12), (1. - smoothstep(.0, .09, r)) * .8), mark * .8);
      bare = max(bare, mark);
    }
    height += .00028 * foot * flecks;
    bare = max(bare, dirt);
  }`

/** After the kit's roughness and metalness have been decoded, before Three
 * computes the lighting normal and the direct and indirect reflection lobes. */
export const precipitation = /* glsl */ `
  float soak = 0., snow = 0.;
  float wetRough = 1.;
  if (weathered) {
    float dry = mix(roughnessFactor + scuff + (smear * .5 + mott) * .22, .27, exposed);
    roughnessFactor = clamp(mix(dry, .92, bare * .85), .085, 1.);
    metalnessFactor = mix(metalnessFactor, .93, exposed) * (1. - bare * .88);
    float top = smoothstep(.05, .86, vExposure.x);
    if (uWetness > 0.) {
      // Windward sides take more rain. Runs join into sheets on the tops;
      // absorbent finishes darken before they carry a continuous film.
      float splash = 1. - smoothstep(0., .38, vOp.y);
      float flow = mix(streak.g + .28 * (streak.a - .5) + .27 * (patches.b - .5), patches.b + .45 * mott, top);
      float catchment = .27 + .65 * top + .3 * splash + .18 * vExposure.y + .18 * vExposure.z;
      float underside = smoothstep(.08, .83, -vExposure.x) * (1. - splash);
      float wet = uWetness * saturate((catchment + .86 * (flow - .5)) * vExtra.z) * (1. - .92 * underside);
      soak = saturate(wet * (1. + absorb * .72)) * (.1 + .34 * absorb + .13 * bare);
      float sheet = smoothstep(.32, .68, flow + .18 * (wet - .5));
      film = saturate(wet * (.64 + .71 * sheet)) * (1. - absorb * .58 * (1. - top * wet));
      float beads = smoothstep(.53, .81, nz.a + .17 * fine) * wet * (1. - .81 * absorb);
      wetRough = .09 + .14 * absorb + .16 * bare + .085 * (1. - sheet) + mix(.036, .074 * beads, detail);
      kb.xy *= 1. - film * (.83 - .42 * absorb);
      height = height * (1. - .74 * film) + .00056 * beads + .00048 * (flow - .5) * film;
    }
    if (uSnowCover > 0.) {
      float ledge = smoothstep(.43, .95, vExposure.x) * smoothstep(.28, .87, vExtra.z);
      float drift = -.23 * vExposure.y - .22 * uWetness - .23 * (1. - top);
      snow = ledge * settledSnow(patches.b - .5, mott, nz.a - .5, drift);
      kb.xy *= 1. - .89 * snow;
      height = mix(height, .00065 * (nz.a - .5) + .00024 * fine, snow);
    }
  }`
