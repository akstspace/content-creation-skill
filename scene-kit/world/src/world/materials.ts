import * as THREE from 'three'
import { IMPACT_GLSL, SNOW_GLSL } from '../effects/weather-surface'
import { aggregate } from '../textures/aggregate'
import { SURF_GLSL, surf } from '../textures/surfaces'

// The world is drawn into a linear HDR buffer and tone-mapped afterwards (src/render.ts), so fog blends in linear light.
THREE.ShaderChunk.opaque_fragment += `
#ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
#endif`
THREE.ShaderChunk.fog_fragment = ''

// Rotate a fixed grid by atan(1/2): the nine bilinear taps project to nine distinct positions
// along either atlas axis. No screen-space noise, and the centre keeps thin contacts visible.
{
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment
  const pcf = chunk.indexOf('float getShadow( sampler2DShadow')
  const from = chunk.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;', pcf)
  const end = ') * 0.2;', to = chunk.indexOf(end, from)
  if (pcf >= 0 && from > pcf && to > from && to < chunk.indexOf('return mix(', pcf)) {
    THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, from) + `
      shadow = texture(shadowMap, shadowCoord.xyz);
      if (shadowRadius > 0.0) {
        vec2 stepUV = radius * 0.4472135955;
        #define SHADOW_TAP(x, y) texture(shadowMap, vec3(shadowCoord.xy + vec2(x, y) * stepUV, shadowCoord.z))
        shadow = shadow * .20
          + (SHADOW_TAP(2., 1.) + SHADOW_TAP(-2., -1.) + SHADOW_TAP(-1., 2.) + SHADOW_TAP(1., -2.)) * .12
          + (SHADOW_TAP(1., 3.) + SHADOW_TAP(-1., -3.) + SHADOW_TAP(3., -1.) + SHADOW_TAP(-3., 1.)) * .08;
        #undef SHADOW_TAP
      }` + chunk.slice(to + end.length)
  }
}

/** Street lamps the ground and the walls know about */
export const LAMPS = 24
export const LAMP_GLSL = /* glsl */ `
  uniform int uLampN; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uLampCol[${LAMPS}];
  /** Light from the street lamps that falls on a surface */
  vec3 lampLight(vec3 at, vec3 n) {
    vec3 sum = vec3(0.);
    for (int i = 0; i < ${LAMPS}; i++) {
      if (i >= uLampN) break;
      vec3 d = uLamp[i].xyz - at; float r2 = dot(d, d);
      if (r2 < 900.) { float k = 1. - r2 * r2 / 810000.; sum += uLampCol[i] * uLamp[i].w * max(0., dot(n, d)) / (r2 * sqrt(r2)) * k * k; }
    }
    return sum;
  }`

/** Uniforms shared by every world material; the sky writes them once per frame. */
export const env = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uWindDirection: { value: 120 },
  uGusts: { value: 0 },
  uRain: { value: 0 },
  uSnowCover: { value: 0 },
  uHail: { value: 0 },
  uWetness: { value: 0 },
  uNight: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3) },
  uSunCol: { value: new THREE.Color(1, 0.9, 0.75) },
  uHorizon: { value: new THREE.Color(0.75, 0.8, 0.85) },
  uZenith: { value: new THREE.Color(0.25, 0.45, 0.75) },
  uFog: { value: new THREE.Vector2(120, 640) },
  uNoise: { value: null as THREE.Texture | null },
  uLampN: { value: 0 },
  uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) },
  uLampCol: { value: Array.from({ length: LAMPS }, () => new THREE.Color()) },
}

/** Tileable value noise with three octaves; mipmaps make fine detail fade out by itself with distance. */
function noiseTexture() {
  let seed = 8117
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const N = 256, d = new Uint8Array(N * N * 4)
  const layer = (cells: number) => {
    const g = Float32Array.from({ length: cells * cells }, () => random())
    return (x: number, y: number) => {
      const fx = (x / N) * cells, fy = (y / N) * cells, i = Math.floor(fx), j = Math.floor(fy)
      const s = (t: number) => t * t * (3 - 2 * t), u = s(fx - i), v = s(fy - j)
      const q = (a: number, b: number) => g[(a % cells) + (b % cells) * cells]
      return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v
    }
  }
  const mk = () => [layer(8), layer(32), layer(128)]
  const ch = [mk(), mk(), mk()], fine = layer(128)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (x + y * N) * 4
    ch.forEach(([a, b, c], k) => { d[o + k] = 255 * (a(x, y) * 0.4 + b(x, y) * 0.32 + c(x, y) * 0.28) })
    d[o + 3] = 255 * (0.35 * random() + 0.65 * fine(x, y)) // speckle only, so tiling it never shows
  }
  const t = new THREE.DataTexture(d, N, N)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}
env.uNoise.value = noiseTexture()

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0]
function patch<M extends THREE.Material>(m: M, key: string, fn: (s: Shader) => void) {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, env); fn(s) }
  m.customProgramCacheKey = () => key
  return m
}

/* ---------------------------------------------------------------- ground */

const chips = new THREE.DataTexture(aggregate(), 512, 512)
chips.wrapS = chips.wrapT = THREE.RepeatWrapping
chips.minFilter = THREE.LinearMipmapLinearFilter
chips.magFilter = THREE.LinearFilter
chips.generateMipmaps = true
chips.anisotropy = 8
chips.needsUpdate = true

/** A separate view reflected about the carriageway, independent of the lower canal surface. */
export const pavement = {
  uChips: { value: chips }, uMirror: { value: null as THREE.Texture | null },
  uStreetDepth: { value: null as THREE.DepthTexture | null },
  uMirrorM: { value: new THREE.Matrix4() }, uHasMirror: { value: 0 }, uRoadMirrorY: { value: 0 },
}

// Reuse the filtered height field at centimetre scale for broken-up snow.
// The same clumps run from the paving over the kerb cap. Moving a camera or
// increasing cover never moves the clumps, even across a tile boundary.
const SNOWPACK_GLSL = /* glsl */ `
  vec3 snowClumps(vec2 wp, vec2 warp) {
    mat2 turn = mat2(.8, .6, -.6, .8);
    vec4 c = texture2D(uChips, turn * wp * .157 + warp * .019);
    return vec3((c.rg - .5) * turn, dot(c.ba - vec2(.52, .37), vec2(.83, .67)));
  }
  float snowCoverage(float settled) {
    // At depth the separate patches join up, hiding the colour of the
    // substrate. Retain the original thin dusting at low cover.
    return mix(settled, smoothstep(.04, .56, settled), .94 * smoothstep(.15, .73, uSnowCover));
  }`

const GROUND_FRAG = /* glsl */ `
  vec2 wp = vGw.xz;
  vec4 fines = texture2D(uNoise, wp * .83) - .5;
  vec3 patches = texture2D(uNoise, wp * .11 + .3).rgb - .5;
  vec3 grade = texture2D(uNoise, wp * .017).rgb - .5;
  float grain = fines.a, mid = patches.g, broad = grade.b;
  float w = max(fwidth(wp.x), fwidth(wp.y));
  vec2 ribbonPixel = fwidth(vGuv);
  vec3 g = vColor.rgb * vColor.rgb;
  float gRough = .9, joint = 0., coat = 0.; vec2 gSlope = vec2(0.);
  int kind = int(floor(vKind + .5));
  bool asphalt = kind == 0 || kind == 1;
  bool blocks = kind == 2 || kind == 3 || kind == 6 || kind == 13 || kind == 17 || kind >= 28;
  bool paved = asphalt || blocks || kind == -2 || kind == 26 || kind == 27;
  // build.ts lays a dark cast channel below pavement height, with the
  // lighter concrete-road finish also used for entire carriageways.
  float gutter = kind == 27 && vGw.y < -.005 ? 1. - smoothstep(.15, .21, g.g) : 0.;
  if (kind >= 0) {
    vec2 p = vGuv;
    vec4 b = surfBump(p, kind);
    vec3 tone = surfTone(p, kind);
    bool loose = asphalt || kind == 4 || kind == 5;
    if (loose) {
      // Materials without a pattern of their own: blend with a turned, larger copy so the tile never shows.
      mat2 turn = mat2(.8, .6, -.6, .8);
      vec2 r = turn * p * .67 + 17.3;
      float m = smoothstep(-.12, .12, mid + broad * .6);
      tone = mix(tone, surfTone(r, kind), m);
      vec4 b2 = surfBump(r, kind);
      b = mix(b, vec4(b2.xy * turn, b2.zw), m);
    }
    g *= asphalt ? mix(vec3(1.), tone, .81) : tone;
    gSlope = b.xy; gRough = uSurfA[kind].z + b.w * .11 + patches.r * .15;
    if (blocks) {
      // Follow the actual bond in each paving photo, including local surfaces.
      // Relative tone approaches one as the joints fall below a pixel.
      float shade = dot(tone, vec3(.3, .59, .11));
      joint = 1. - smoothstep(.49, .95, shade - min(length(b.xy), .5) * .24);
      gSlope *= .83 + .28 * joint;
      gRough += .14 * joint - .095 * smoothstep(1.02, 1.5, shade);
    } else if (kind == 27) {
      // Narrow transverse cuts in the pour. Integrate their width along
      // the ribbon so they recede without turning into dark dashed lines.
      float course = mix(3.8, 1.25, gutter);
      float cut = (fract((p.x + .007 * fines.r) / course + .5) - .5) * course;
      float px = max(.001, ribbonPixel.x);
      joint = (1. - smoothstep(.002, .009 + px * .5, abs(cut))) * min(1., .017 / px);
      gSlope.x -= sign(cut) * joint * .35;
      g *= 1. - .45 * joint;
      g *= 1. - gutter * smoothstep(-.15, .28, mid + .5 * fines.r) * vec3(.19, .23, .3);
    }
    if (asphalt) {
      // Oxidised binder, deposits and tyre polish survive at the scale
      // where individual chips have already disappeared into the mipmap.
      float stain = smoothstep(.1, .31, grade.r + patches.b * .54 + grain * .17);
      float track = 1. - smoothstep(.08, .46, abs(abs(vGuv.y) - .85 + grade.g * .2 + mid * .07));
      float scuff = smoothstep(-.22, .27, mid + .7 * broad + .37 * fines.g);
      g *= (1.04 + .28 * scuff + .3 * broad) * (1. - .31 * stain) * (1. - .09 * track);
      g *= 1. + vec3(.17, .04, -.12) * (patches.r + .7 * grade.g);
      gRough -= .21 * stain + .12 * track + .07 * scuff;
    } else if (kind == 4 || kind == 22) {
      g *= 1. + mid * .4 + broad * .5;
      g = mix(g, g * vec3(1.25, 1.06, .62), clamp(broad * 1.7 + .2, 0., 1.) * .55);
    } else {
      g *= 1. + mid * .31 + broad * .27 + fines.r * .13;
      g *= 1. - vec3(.24, .16, .3) * smoothstep(.12, .35, mid + broad * .6) * (.44 + .53 * joint);
    }
  } else if (kind != -2) {
    g *= 1. + grain * .22 + mid * .15 + broad * .15;
    gRough = .82;
  }
  // Mineral grains are locked to world metres even where two road strips overlap.
  // Mipmaps remove subpixel glints before they can crawl during a tracking shot.
  float pool = 0., damp = 0., slick = 0.;
  vec2 grit = vec2(0.);
  if (paved) {
    vec4 chip = texture2D(uChips, wp / .512);
    float coarse = kind <= 1 ? 1. : kind == 26 ? .24 : .54;
    if (kind == -2) {
      // Paint quads carry metres across the stripe, including wide crossings.
      // The thin edges flake first; chips expose rough, dark aggregate.
      vec4 b = surfBump(wp, 0);
      float rim = 1. - smoothstep(.001, .012 + .38 * ribbonPixel.y, vMarkHalf - abs(vGuv.y));
      rim *= 1. - smoothstep(.009, .055, ribbonPixel.y);
      float flake = .93 * grain + .56 * fines.r + .52 * mid + .54 * (chip.b - .52) + .42 * (b.z - .6);
      float blur = .05 + .13 * smoothstep(.004, .036, w);
      coat = 1. - smoothstep(.21 - blur, .21 + blur, flake + .23 * rim);
      g = mix(vec3(.115) * (.98 + .65 * (b.z - .6)), g * (1. + .24 * fines.b), coat);
      grit = b.xy * (1. - .63 * coat);
      gRough = mix(.87, .56 + fines.g * .24, coat);
      coarse -= .61 * coat;
    }
    grit += (chip.rg - .5) * coarse;
    g *= 1. + (chip.b - .52) * .72 * coarse;
    gRough += (.37 - chip.a) * .38 * coarse;
    if (uWetness > 0.) {
      // Warp the long depressions with the local grade. The same waterline
      // crosses road strips, paint and junctions regardless of their UVs.
      float wet = min(uWetness, 1.);
      vec2 drainage = mat2(.96, .28, -.28, .96) * wp + grade.rg * .8;
      vec3 dip = texture2D(uNoise, drainage * vec2(.036, .064) + .13).rgb - .5;
      float basin = mid * .52 + broad * .56 + dip.r * .94;
      // Concrete exposed beside the kerb collects silt and drains unevenly.
      float channel = gutter * max(0., .19 + dip.b * .58 + patches.r * .32);

      // A second size of stone breaks up the half-metre repeat. Proud faces
      // interrupt the shallow edges but disappear under deeper, still water.
      mat2 turn = mat2(.8, .6, -.6, .8);
      vec4 stone = texture2D(uChips, turn * wp * .79 + dip.gb * .12);
      float relief = (stone.b - .53) * .14 + (chip.b - .53) * .09 - fines.r * .18 - grain * .1;
      float runoff = smoothstep(.44, 1., uRain) * wet;
      float level = basin + channel - relief + wet * .47 - .585 - (blocks ? .14 : 0.) + .215 * runoff;
      // Resolve the shore as fractional coverage of the rough aggregate.
      // In heavy rain even the crowns carry a broken, reflective sheet.
      float fringe = .035 + min(w * .96, .14) + .043 * runoff;
      float fill = smoothstep(.12, .55, wet);
      pool = fill * smoothstep(-fringe, fringe, level);
      slick = fill * smoothstep(-.21 - .12 * runoff, .025, level);
      damp = max(pool, smoothstep(0., .87, wet) * smoothstep(-.5, .22, basin + channel + wet * .52));

      // Wet binder darkens around the lighter aggregate. Keep the actual
      // paving bond porous, including on locally supplied block textures.
      // Preserve the diffuse return of exposed aggregate and tile faces in
      // shadow. Only the binder and recessed mortar saturate this deeply.
      float absorption = asphalt || kind == -2 ? .49 - .23 * coat : .35;
      if (blocks) absorption += .025 + patches.b * .22 + dip.g * .17;
      g *= (1. - damp * absorption) * (1. - pool * .08) * (1. - damp * joint * .42);
      g *= 1. - damp * gutter * vec3(.22, .31, .4);
      float exposed = coarse * damp * (1. - pool);
      vec3 mineral = mix(vec3(.86, .94, 1.), vec3(1.35, 1., .57), smoothstep(-.2, .2, fines.b + patches.r * .5));
      g *= 1. + exposed * ((stone.b - .53) * .9 + smoothstep(.57, .86, stone.b) * mineral * .7);
      grit += (stone.rg - .5) * turn * (.72 * exposed);

      float polish = dip.g * .32 + grain * .14 + (chip.a - .39) * .3 + (stone.a - .34) * .23;
      float filmRough = clamp(.45 + .22 * (gRough - .79) - polish - basin * .16 - slick * .11, blocks ? .29 : .2, .71);
      gRough = mix(gRough, mix(filmRough, .71, joint), damp);
      gRough = mix(gRough, .11 + .045 * dip.b + .04 * (1. - smoothstep(0., .13, level)), pool);
      gSlope *= (1. + damp * (.65 * joint - .23)) * (1. - pool * .97);
    }
  } else if (uWetness > 0.) {
    // Soil, ballast and vegetation absorb water without a standing sheet.
    float soak = min(1., uWetness * (1. + mid + .44 * fines.r));
    g *= 1. - soak * (kind == 5 || kind == 24 ? .43 : .23);
    gRough = mix(gRough, .65 + .22 * patches.b, soak);
  }
  diffuseColor.rgb = g;
  if (uSnowCover > 0.) {
    vec3 clump = snowClumps(wp, patches.rb);
    bool road = asphalt || kind == -2 || (kind == 27 && gutter < .5) || (blocks && vGw.y < -.005);
    float shelter = (road ? -.1 : .1 * gutter) + .12 * joint - .26 * pool + .24 * clump.z;
    float snow = snowCoverage(settledSnow(broad, mid, grain, shelter));
    float bank = 0., bankSlope = 0.;
    if (road) {
      // Across the tyre, project a compressed core and a ridge of displaced
      // powder. Filter across the ribbon, even when looking far along it.
      float lateral = abs(vGuv.y) - .85 + .18 * broad + .11 * mid + .066 * fines.g + .061 * clump.z;
      float tyre = abs(lateral);
      float feather = min(.22, .5 * ribbonPixel.y);
      float resolved = 1. - smoothstep(.16, .6, ribbonPixel.y);
      float rut = (1. - smoothstep(.093 - feather, .2 + feather, tyre)) * resolved;
      bank = (1. - rut) * (1. - smoothstep(.17, .32 + feather, tyre)) * snow * resolved;
      bankSlope = sign(lateral * vGuv.y) * bank * (.54 * smoothstep(.14, .25, tyre) - .32);
      // Compacted ice takes a polish even on a dry day. Only an existing
      // water film can supply meltwater or activate the street reflection.
      float pressure = snow * rut;
      gRough = mix(gRough, min(gRough, .27 + .16 * fines.r + .18 * clump.z), pressure);
      gSlope *= 1. - .84 * pressure;
      grit *= 1. - .73 * pressure;
      pool = max(pool, damp * pressure * smoothstep(.08, .64, uWetness));
      snow *= 1. - rut * clamp(.91 + .21 * clump.z + .13 * grain, .66, .99);
    }
    vec3 frost = powder(mid, grain, joint * (1. - snow)) * clamp(.99 + clump.z * .57 + .21 * fines.g + .1 * bank, .62, 1.26);
    diffuseColor.rgb = mix(g, frost, snow);
    gRough = mix(gRough, .91 + .08 * fines.g, snow);
    gSlope *= 1. - .94 * snow;
    gSlope.y += bankSlope;
    grit = mix(grit, clump.xy * (1.6 + .61 * bank), snow);
    damp *= 1. - snow; slick *= 1. - snow; pool *= 1. - snow;
    joint *= 1. - snow;
  }

  vec2 ripple = vec2(0.);
  float disturbance = 0.;
  if (damp > 0. && (uRain > 0. || uHail > 0.)) {
    // Above the resolution limit, the same drops broaden the reflected lobe.
    float water = damp * mix((.32 + .46 * slick) * (1. - .65 * joint), 1., pool);
    disturbance = water * min(1., uRain + .75 * uHail);
    gRough += .085 * disturbance;
    if (w < .081) {
      vec3 drops = pavementImpacts(wp, w);
      ripple = drops.xy * water;
      // Aeration scatters incident light on the crest, also where the
      // reflected street is dark. Limit the brief opaque core of a splash.
      float froth = min(.78, drops.z * 6.8) * mix(damp, water, .5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74, .79, .84), froth);
    }
  }
`

function groundMaterial(low = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false })
  // Anything painted on top of water closes the hole again, so bridges are solid. What lies low shows only through its own hole.
  Object.assign(m, low ? { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.EqualStencilFunc } : { stencilWrite: true, stencilRef: 0, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp })
  return patch(m, 'ground-wet-v8', (s) => {
    Object.assign(s.uniforms, surf, pavement)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kind; attribute vec2 guv; flat varying float vKind, vMarkHalf; varying vec2 vGuv; varying vec3 vGw;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vMarkHalf = abs(guv.y); vGuv = guv; vGw = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        ${SURF_GLSL}
        ${LAMP_GLSL}
        ${SNOW_GLSL}
        ${IMPACT_GLSL}
        uniform sampler2D uNoise, uChips, uMirror, uStreetDepth; uniform mat4 uMirrorM;
        uniform float uWetness, uHasMirror, uRoadMirrorY; flat varying float vKind, vMarkHalf; varying vec2 vGuv; varying vec3 vGw;
        ${SNOWPACK_GLSL}`)
      .replace('#include <color_fragment>', GROUND_FRAG)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .08, 1.);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize((viewMatrix * vec4(0., cameraPosition.y < 0. ? -1. : 1., 0., 0.)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <normal_fragment_maps>', `
        normal = surfBend(normal, -vViewPosition, vGuv, gSlope * clamp(1.4 - w * 9., 0., 1.));
        normal = surfBend(normal, -vViewPosition, wp, grit * (.54 - .49 * pool) + ripple);
        vec3 groundNormal = (vec4(normal, 0.) * viewMatrix).xyz;`)
      .replace('#include <opaque_fragment>', `
        // Occlude the broad sky reflection in the pores between wet stones.
        // Direct specular stays intact so glints take their colour from the light.
        float occlusion = (1. - pool) * max(.42 * joint, damp * mix(.27, .61, smoothstep(.18, .54, gRough + joint)));
        outgoingLight -= reflectedLight.indirectSpecular * occlusion;
        if (damp > .001 && uHasMirror > .5 && cameraPosition.y > vGw.y) {
          vec4 proj = uMirrorM * vec4(vGw, 1.);
          vec3 V = normalize(cameraPosition - vGw);
          vec4 ray = uMirrorM * vec4(-V.x, V.y, -V.z, 0.);
          if (vGw.y > uRoadMirrorY + .005) {
            // Sidewalks and flush lanes sit above the carriageway. Start at
            // infinity, then intersect the reflected ray with the measured
            // depth of the street. The oblique near plane is parallel to
            // the pavement, so sampled depth varies with height as well as
            // distance. Solve in homogeneous space before dividing by w.
            vec2 farUV = ray.xy / max(ray.w, .001);
            float z = textureLod(uStreetDepth, farUV, 0.).r;
            float denom = ray.z - z * ray.w;
            float t = abs(denom) > .00001 ? (z * proj.w - proj.z) / denom : -1.;
            proj = z < .99999 && t > 0. ? proj + ray * min(t, 120.) : ray;
          }
          if (proj.w > .001) {
            // Project world-space slopes through the mirror lens. A thin
            // coating follows the grain; on deep water only the drop field
            // and fine capillary waves remain. Keep street depth unperturbed.
            vec2 skin = (groundNormal.xz - ripple) * .033 + patches.rb * .004;
            skin += disturbance * (.014 * fines.rg + .008 * vec2(grain, fines.b));
            float tilt = dot(V.xz, ripple) + dot(V.xz, skin);
            vec2 slope = ripple + skin;
            vec4 delta = uMirrorM * vec4(V.y * slope.x, tilt, V.y * slope.y, 0.);
            vec2 bend = clamp(1.45 * (delta.xy - delta.w * proj.xy / proj.w) / max(.3, ray.w), -.028, .028);
            vec2 uv = proj.xy / proj.w + bend;
            // Leave room for the coarser of the two mip levels used by trilinear filtering.
            float lod = mix(1.75 + 3. * gRough - slick * .6, .21, pool) + (.8 + .5 * smoothstep(.012, .09, w)) * disturbance;
            vec2 inset = .5 * exp2(ceil(lod)) / vec2(textureSize(uMirror, 0));
            vec2 edge = min(uv, 1. - uv) - inset;
            float coverage = smoothstep(0., .035, min(edge.x, edge.y));
            if (coverage > 0.) {
              vec3 reflection = textureLod(uMirror, uv, lod).rgb;
              // Replace the broad sky lobe with the reflected street under
              // the film, leaving the sun and lamp highlights intact.
              float grazing = pow(1. - clamp(V.y + tilt, 0., 1.), 5.);
              float fresnel = mix(mix(.039, .022, pool), .94, grazing);
              float film = damp * (mix(.48, .17, smoothstep(.21, .52, gRough)) + slick * .28) * (1. - joint * .8);
              float amount = coverage * mix(film, .96, pool);
              vec3 skySpecular = reflectedLight.indirectSpecular * (1. - occlusion);
              outgoingLight += amount * (reflection * fresnel - skySpecular - totalDiffuse * fresnel);
            }
          }
        }
        #include <opaque_fragment>`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGw, groundNormal) * BRDF_Lambert(material.diffuseColor);')
      // Walls on both sides hide part of the sky. The mirror camera sits below the water and sees the undersides of bridges.
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= (cameraPosition.y < 0. ? .35 : .74) * (1. - joint * .24);`)
  })
}
export const ground = groundMaterial()
/** The same for carriageways, a step below the pavement: draw `lowMask` with the same shape at pavement height first. */
export const groundLow = groundMaterial(true)
export const lowMask = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
Object.assign(lowMask, { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp })

/** The ground is painted without depth; this invisible sheet writes it afterwards, for contact shadows and reflections. */
export const groundDepth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
Object.assign(groundDepth, { stencilWrite: true, stencilRef: 0, stencilFunc: THREE.EqualStencilFunc })
export const lowDepth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
Object.assign(lowDepth, { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.EqualStencilFunc })

/* ----------------------------------------------------------------- kerbs */

/** Kerb stones from src/world/kerbs.ts: joints, a tone of their own for each stone, dirt at the foot, painted ones where that is usual. */
export const kerb = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, shadowSide: THREE.DoubleSide }), 'kerb-v2', (s) => {
  Object.assign(s.uniforms, surf)
  s.uniforms.uChips = pavement.uChips
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 kerb; varying vec2 vK; flat varying vec2 vKi; varying vec3 vGw; varying float vDeep;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = kerb.xy; vKi = kerb.zw; vGw = (modelMatrix * vec4(position, 1.)).xyz; vDeep = -position.y;')
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      ${SURF_GLSL}
      ${LAMP_GLSL}
      ${SNOW_GLSL}
      uniform sampler2D uNoise, uChips; uniform float uWetness; varying vec2 vK; flat varying vec2 vKi; varying vec3 vGw; varying float vDeep;
      ${SNOWPACK_GLSL}`)
    .replace('#include <color_fragment>', `
      float paintKind = floor(vKi.y / 16. + .001), len = vKi.y - paintKind * 16.;
      // Course joints wander a few millimetres. Break up both the stone
      // division and the worn paint along that same boundary.
      vec4 fleck = texture2D(uNoise, vK * vec2(1.7, 2.8));
      float at = (vK.x + .013 * (fleck.r - .5) + .002 * (fleck.a - .5)) / len, id = floor(at);
      // Keep texture derivatives continuous at the joint. Fade the colour
      // difference between adjacent stones once a pair is subpixel.
      int kl = int(vKi.x + .5);
      float w = max(fwidth(vK.x), 1e-4), resolve = 1. - smoothstep(.4, 1.4, w / len);
      float own = mix(.5, fract(sin(id * 91.7) * 4375.5), resolve);
      vec3 g = vColor.rgb * mix(vec3(1.), surfTone(vK, kl), .84) * (.84 + .32 * own);
      vec4 stone = surfBump(vK, kl);
      vec4 chip = texture2D(uChips, vK / .48);
      float wear = fleck.g * .68 + texture2D(uNoise, vGw.xz * .31).g * .52;
      float edge = 1. - smoothstep(.005, .045, abs(vK.y - .115));
      float joint = abs(fract(at + .5) - .5) * len - .004 * (fleck.a - .5);
      float groove = (1. - smoothstep(.002, .008 + w * .5, joint)) * min(1., .016 / w);
      float nick = edge * (1. - smoothstep(.006, .045, joint)) * smoothstep(.48, .72, wear);
      float rough = .82 + stone.w * .12 + (.37 - chip.a) * .22 - edge * .13;
      float damage = wear + .14 * edge + .18 * nick + .21 * (chip.b - .5) + .08 * own + .17 * (fleck.r - .5);
      float intact = 0.;
      if (paintKind > .5) {
        vec3 a = paintKind < 1.5 ? vec3(.62) : paintKind < 2.5 ? vec3(.62, .4, .04) : paintKind < 3.5 ? vec3(.62) : vec3(.62, .4, .04);
        vec3 b = paintKind < 2.5 ? vec3(.022) : paintKind < 3.5 ? vec3(.42, .03, .025) : a;
        float odd = .5 + (mod(id, 2.) - .5) * resolve * smoothstep(0., w * .5, joint);
        float feather = .028 + .15 * smoothstep(.001, .012, w);
        intact = 1. - smoothstep(.79 - feather, .79 + feather, damage);
        g = mix(g, mix(b, a, odd) * (.78 + .34 * own + .23 * (fleck.b - .5)), intact);
        rough = mix(rough, .58, intact);
      }
      g *= 1. + (.74 - .35 * intact) * (chip.b - .5);
      g *= (1. - .64 * groove) * (1. - .31 * nick);
      // Splashes and dust gather where the stone meets the gutter; feet and tyres polish and darken the edge.
      float foot = smoothstep(.081, .119, vDeep + (fleck.g - .5) * .075);
      float cap = 1. - smoothstep(-.003, .017, vDeep);
      float damp = uWetness * clamp(.5 + .31 * cap + .47 * foot + .32 * groove + .61 * (wear - .6), .25, 1.);
      g *= mix(vec3(1.), vec3(.39, .45, .26), foot * (.5 + .42 * wear));
      rough = mix(rough, .29 + .15 * stone.w - .08 * intact + .23 * groove + .1 * foot, damp);
      diffuseColor.rgb = g * (1. - damp * (.42 - .17 * intact));
      float snow = 0.; vec2 capSlope = vec2(0.);
      if (uSnowCover > 0.) {
        float broad = texture2D(uNoise, vGw.xz * .017).b - .5;
        vec3 patches = texture2D(uNoise, vGw.xz * .11 + .3).rgb - .5;
        vec3 clump = snowClumps(vGw.xz, patches.rb);
        float settled = settledSnow(broad, patches.g, fleck.a - .5, .12 * groove + .24 * clump.z);
        snow = snowCoverage(settled) * (1. - smoothstep(.001, .02, vDeep - .016 * clump.z));
        vec3 frost = powder(patches.g, fleck.a - .5, groove * (1. - snow)) * clamp(.99 + clump.z * .57, .62, 1.26);
        diffuseColor.rgb = mix(diffuseColor.rgb, frost, snow);
        rough = mix(rough, .91, snow);
        capSlope = clump.xy * (.86 * snow);
      }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, .12, 1.);')
    .replace('#include <normal_fragment_maps>', `
      vec2 edgeSlope = vec2(sign(fract(at) - .5) * (.46 * groove + .2 * nick), 0.);
      vec2 tooth = (chip.rg - .5) * (.62 - .33 * intact);
      vec2 relief = (stone.xy * .66 + tooth) * (1. - .37 * damp) + edgeSlope;
      normal = surfBend(normal, -vViewPosition, vK, relief * (1. - .92 * snow));
      if (uSnowCover > 0.) normal = normalize(normal + mat3(viewMatrix) * vec3(capSlope.x, 0., capSlope.y));`)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGw, normalize((vec4(normal, 0.) * viewMatrix).xyz)) * BRDF_Lambert(material.diffuseColor);')
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      float contact = max(foot * .52, groove * .46) * (1. - snow);
      reflectedLight.indirectDiffuse *= .74 * (1. - contact);
      reflectedLight.indirectSpecular *= 1. - contact;`)
})

/* -------------------------------------------------- water below ground level */

/** Marks where the ground is cut open. Everything below y=0 draws only inside this mask. */
export const waterMask = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
Object.assign(waterMask, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp })
/** Vertex-coloured railings, fences, hedges and garden walls */
export const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
