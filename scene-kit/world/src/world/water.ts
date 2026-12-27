import * as THREE from 'three'
import { fx } from '../effects/controls'
import { CAUSTICS } from '../effects/caustics'
import { IMPACT_GLSL } from '../effects/weather-surface'
import algaeUrl from '../textures/water/algae.webp?inline'
import foamUrl from '../textures/water/foam.webp?inline'
import { texture } from '../textures/load'
import { SURF_GLSL, layer, surf } from '../textures/surfaces'
import { setBoatPlace } from '../meshes/boats/skin'
import { env, pavement, ground, groundLow, lowDepth, groundDepth } from './materials'
import { STEP } from './kerbs'
import { shoreLayer } from './shore'
import type { Wet } from './types'
import { SWELL, swellUniforms } from './swell'

/** Height of the water surface. */
export const LEVEL = -1.25

/* ------------------------------------------------------------ travelling waves */

// Real waves of different length travel at different speeds, which no sliding picture can imitate. So a small texture is
// drawn anew every frame as a sum of waves that each obey the speed of water waves: A holds 0.4 to 6 m, B 7 to 55 cm.
const SIZE = 256, COUNT = 44, TILE_A = 12, TILE_B = 2.3, WIND = 0.5
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const tau = Math.PI * 2

/** Waves that fit a tile a whole number of times. Vector is cycles per tile in x and z, slope, phase. */
function band(tile: number, long: number, short: number) {
  return Array.from({ length: COUNT }, (_, i) => {
    const len = long * (short / long) ** ((i + rnd()) / COUNT)
    // Mostly with the wind, some thrown back by the walls.
    const a = rnd() < 0.3 ? rnd() * tau : WIND + (rnd() + rnd() + rnd() - 1.5) * 1.5
    let x = Math.round((Math.cos(a) * tile) / len), y = Math.round((Math.sin(a) * tile) / len)
    if (!x && !y) x = 1
    const k = (Math.hypot(x, y) * tau) / tile
    return { v: new THREE.Vector4(x, y, Math.sqrt(2 / COUNT), 0), start: rnd() * tau, speed: Math.sqrt(9.81 * k + 7.3e-5 * k ** 3) }
  })
}
const bands = [band(TILE_A, 6, 0.38), band(TILE_B, 0.55, 0.07)]
const sea = new THREE.WebGLRenderTarget(SIZE, SIZE, {
  count: 2, type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
  minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8,
})
const painter = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  uniforms: { uA: { value: bands[0].map((w) => w.v) }, uB: { value: bands[1].map((w) => w.v) } },
  vertexShader: 'out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  // xy = slope, w = slope squared: compared with the square of the filtered slope it tells how much fine detail a mipmap lost.
  // z = height in A, unused in B.
  fragmentShader: /* glsl */ `
    uniform vec4 uA[${COUNT}], uB[${COUNT}]; in vec2 vUv;
    layout(location = 0) out vec4 a; layout(location = 1) out vec4 b;
    void main() {
      vec2 s = vec2(0.), t = vec2(0.); float h = 0.;
      for (int i = 0; i < ${COUNT}; i++) {
        vec4 w = uA[i]; float n = length(w.xy), p = dot(w.xy, vUv) * ${tau} + w.w;
        s += w.xy / n * w.z * cos(p); h += w.z * ${TILE_A}. / (${tau} * n) * sin(p);
        w = uB[i]; n = length(w.xy); p = dot(w.xy, vUv) * ${tau} + w.w;
        t += w.xy / n * w.z * cos(p);
      }
      a = vec4(s, h, dot(s, s));
      b = vec4(t, 0., dot(t, t));
    }`,
}))
painter.frustumCulled = false
const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

// The two 44-wave bands depend only on phase. Direction and amplitude are
// applied by the receiver. Reuse both mip chains on held or paused water.
const phases = new WeakMap<THREE.WebGLRenderer,number>()
export function stir(gl: THREE.WebGLRenderer) {
  const time = swellUniforms.uWaveTime.value
  if (time === phases.get(gl)) return
  if (!phases.has(gl)) gl.domElement.addEventListener('webglcontextrestored', () => phases.set(gl,NaN))
  for (const b of bands) for (const w of b) w.v.w = (w.start - w.speed * time) % tau
  const was = gl.getRenderTarget()
  gl.setRenderTarget(sea)
  try { gl.render(painter, eye); phases.set(gl,time) } finally { gl.setRenderTarget(was) }
}

/* -------------------------------------------------------------- rings and wakes */

const RINGS = 16, WAKES = 12, LIFE = 7
const rings = Array.from({ length: RINGS }, () => new THREE.Vector4())
const wakes = Array.from({ length: WAKES }, () => new THREE.Vector4())
const bulk = new Float32Array(WAKES)
let ring = 0

/** Small disturbances of the surface, in world metres. */
export const ripples = {
  /** A ring that runs outwards: a dropped leaf 0.2, a duck landing 1, an oar 2. */
  disturb(x: number, z: number, strength: number) { ring = (ring + 1) % RINGS; rings[ring].set(x, z, 0, strength) },
  /** The V behind something that swims. `slot` 0 to 7 belongs to the birds, 8 to 11 is free for boats; velocity in m/s, `size` 0.3 for a duck, 2 for a boat, 0 to stop. */
  wake(slot: number, x: number, z: number, vx: number, vz: number, size: number) { wakes[slot].set(x, z, vx, vz); bulk[slot] = size },
  /** Let the rings grow. Call once per frame. */
  step(dt: number) { for (const r of rings) if (r.w > 0 && (r.z += dt) > LIFE) r.w = 0 },
}

/* --------------------------------------------------------------- shared shading */

const own = {
  ...swellUniforms,
  uCaustics: fx.uCaustics,
  uWaveA: { value: sea.textures[0] }, uWaveB: { value: sea.textures[1] },
  uFoam: { value: texture(foamUrl, { srgb: false, repeat: true }) },
  uAlgae: { value: texture(algaeUrl, { repeat: true }) },
  uShoreLayer: { value: layer('quay') },
  /** Current in m/s. */
  uFlow: { value: new THREE.Vector2(0.04, 0.02) },
  /** 0 a sheltered pond, 0.25 a canal, 0.45 a river, 1 a harbour in the wind. */
  uRough: { value: 0.25 },
  /** 0 dry, 1 pouring. */
  uRain: { value: 0 },
  /** Colour of the light that comes back out of the depth, as a fraction of what falls in. */
  uMurk: { value: new THREE.Color(0.028, 0.033, 0.018) },
  /** Fallen leaves along the walls, 0..1 */
  uLitter: { value: 1 },
  /** 1 hides the bottom after half a metre, 0.3 is a clear sea */
  uCloud: { value: 1 },
  uRings: { value: rings }, uWakes: { value: wakes }, uBulk: { value: bulk },
  uMirror: { value: null as THREE.Texture | null }, uMirrorZ: { value: null as THREE.Texture | null },
  uMirrorM: { value: new THREE.Matrix4() }, uHasMirror: { value: 0 },
  /** Mirror pixels per unit of tangent. */
  uMirrorPx: { value: 500 },
}
/** Set these to suit the water near the viewer: `flow`, `rough`, `rain`, `murk`. */
export const waterLook = { flow: own.uFlow.value, rough: own.uRough, rain: own.uRain, murk: own.uMurk.value, litter: own.uLitter, cloud: own.uCloud }

/** Canals lie still, rivers run, harbours are choppy. `murk` is what the water itself looks like; silt and algae differ from place to place. */
interface Kind { rough: number; flow: [number, number]; murk: [number, number, number]; cloud?: number }
const KINDS: Record<Wet, Kind> = {
  canal: { rough: 0.22, flow: [0.04, 0.01], murk: [0.03, 0.036, 0.018] }, river: { rough: 0.48, flow: [0.55, 0.06], murk: [0.05, 0.05, 0.027] },
  pond: { rough: 0.05, flow: [0, 0], murk: [0.024, 0.034, 0.014] }, harbour: { rough: 0.95, flow: [0.05, 0.05], murk: [0.012, 0.034, 0.034], cloud: 0.7 },
}
const LOCAL: Record<string, Partial<Record<Wet, Partial<Kind>>>> = {
  // Venice lies in a lagoon: pale jade water, open to the tide. The rivers of the south carry clay.
  it: { canal: { murk: [0.03, 0.058, 0.044] }, harbour: { murk: [0.01, 0.05, 0.062], cloud: 0.45 }, river: { murk: [0.045, 0.056, 0.03] } }, fr: { river: { murk: [0.038, 0.048, 0.024] }, harbour: { murk: [0.011, 0.045, 0.058], cloud: 0.5 } },
  gb: { river: { murk: [0.062, 0.054, 0.032] } }, gr: { harbour: { murk: [0.008, 0.05, 0.075], cloud: 0.35 } }, es: { harbour: { murk: [0.009, 0.047, 0.068], cloud: 0.4 } }, tr: { harbour: { murk: [0.01, 0.04, 0.056], cloud: 0.55 } },
  in: { river: { murk: [0.085, 0.07, 0.038] }, canal: { murk: [0.05, 0.05, 0.022] }, pond: { murk: [0.032, 0.05, 0.014] } }, th: { river: { murk: [0.09, 0.07, 0.036] }, canal: { murk: [0.054, 0.05, 0.024] }, harbour: { murk: [0.018, 0.075, 0.08], cloud: 0.35 } },
  cn: { river: { murk: [0.085, 0.073, 0.042] } }, ae: { canal: { murk: [0.014, 0.062, 0.066], cloud: 0.5 }, harbour: { murk: [0.016, 0.08, 0.088], cloud: 0.3 }, pond: { murk: [0.018, 0.062, 0.058] } }, mx: { harbour: { murk: [0.016, 0.075, 0.085], cloud: 0.35 }, canal: { murk: [0.034, 0.044, 0.016] } },
  br: { river: { murk: [0.075, 0.058, 0.03] }, harbour: { murk: [0.012, 0.05, 0.054], cloud: 0.5 } }, jp: { harbour: { murk: [0.01, 0.036, 0.04] } }, us: { river: { murk: [0.044, 0.044, 0.026] } },
}
let here = '', leafy = 1
/** Country code, two letters, and latitude: decides the colour of the water and whether leaves fall on it. */
export function setWaterPlace(code: string, lat: number) {
  here = code.toLowerCase(); setBoatPlace(code); leafy = Math.abs(lat) < 30 ? 0.25 : 1
  // Continue the worker's masonry below the waterline, including at a cut between countries.
  own.uShoreLayer.value = shoreLayer(code)
}
/** Moves the look a share `k` (0..1) of the way towards water of this kind. Call every frame, so that a canal turns into a harbour gradually. */
export function settle(kind: Wet, k: number) {
  const w = { ...KINDS[kind], ...LOCAL[here]?.[kind] }, ease = (a: number, b: number) => a + (b - a) * k, L = waterLook
  L.rough.value = ease(L.rough.value, w.rough); L.cloud.value = ease(L.cloud.value, w.cloud ?? 1); L.litter.value = ease(L.litter.value, kind === 'harbour' ? leafy * 0.3 : leafy)
  L.flow.set(ease(L.flow.x, w.flow[0]), ease(L.flow.y, w.flow[1])); L.murk.setRGB(ease(L.murk.r, w.murk[0]), ease(L.murk.g, w.murk[1]), ease(L.murk.b, w.murk[2]))
}

const WAVES = /* glsl */ `
  ${SWELL}
  uniform float uWaveTime, uWaveStrength; uniform vec2 uWaveTurn;
  // Four stretchers by ten courses: roughly 22 x 7 cm including joints.
  const vec2 brickScale = vec2(1.2, 1.45);
  uniform sampler2D uWaveA, uWaveB, uNoise; uniform float uRough; uniform vec2 uFlow;
  vec2 turn(vec2 v, vec2 r) { return vec2(v.x * r.x - v.y * r.y, v.x * r.y + v.y * r.x); }
  vec2 downwind(vec2 p) {
    return turn(turn(p, uWaveTurn * vec2(1., -1.)), vec2(${Math.cos(WIND).toFixed(6)}, ${(-Math.sin(WIND)).toFixed(6)}));
  }
  /** Strength of the long waves and of the ripples, which come and go in patches as gusts brush the water. */
  vec2 windy(vec2 p) {
    vec2 q = downwind(p) - vec2(.8 * uWaveTime, 0.);
    float n = texture2D(uNoise, q * vec2(.0071, .0127)).r * .62 + texture2D(uNoise, q.yx * vec2(.041, .023) + .3).g * .38;
    float g = smoothstep(.36, .64, n);
    // Exposed ripples break the reflection into short bands even between gusts.
    return uWaveStrength * vec2(mix(.009, .07, uRough) * mix(mix(.42, .8, uRough), 1.12, g), mix(.005, .081, uRough) * mix(.35, 1.48, g * g));
  }
  /** xy slope, z height, w the part of the slope's variance that is too fine to show at this distance. */
  vec4 waves(vec2 p, vec2 amp, float bias) {
    p = turn(p, uWaveTurn * vec2(1., -1.));
    const vec2 r = vec2(.7648, .6442), l = vec2(.2675, -.9636), f = vec2(1., -1.);
    vec4 a = texture2D(uWaveA, p / ${TILE_A}., bias), c = texture2D(uWaveA, turn(p, r) / 8.7 + .37, bias);
    vec4 b = texture2D(uWaveB, p / ${TILE_B}, bias), d = texture2D(uWaveB, turn(p, l) / 3.13 + .61, bias);
    vec4 lost = max(vec4(a.w, c.w, b.w, d.w) - vec4(dot(a.xy, a.xy), dot(c.xy, c.xy), dot(b.xy, b.xy), dot(d.xy, d.xy)), 0.);
    return vec4(turn((a.xy + turn(c.xy, r * f)) * amp.x * .7 + (b.xy + turn(d.xy, l * f)) * amp.y * .7, uWaveTurn),
      (a.z + c.z * .72) * amp.x * .7, dot(lost, vec4(amp.xx * amp.xx, amp.yy * amp.yy)) * .5);
  }`

const FOCUS = /* glsl */ `
  ${CAUSTICS}
  uniform float uCaustics, uCloud;
  float daylightFocus() {
    return uCaustics * min(1., uWaveStrength) * (1. - uNight) * (1. - .65 * uRain) * smoothstep(.03, .38, uSunDir.y);
  }
  // The same moving field illuminates suspended particles, the bed and the quay.
  float focusedSun(vec2 entry, float path) {
    if (daylightFocus() <= 0.) return 0.;
    vec2 p = downwind(entry - uFlow * uWaveTime);
    return daylightFocus() * causticLight(p, uWaveTime, path);
  }`

/** What falls on the water: sun through the shadow map, and the sky. */
const LIGHT = /* glsl */ `
  #include <common>
  #include <packing>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  ${IMPACT_GLSL}
  uniform float uNight; uniform vec3 uSunDir, uSunCol, uHorizon, uZenith; uniform vec2 uFog;
  varying vec3 vW;
  vec3 sunlight() {
    #if NUM_SUN_LIGHTS > 0
      return sunLights[0].color * getShadowMask();
    #else
      return uSunCol * 4. * (1. - uNight * .9);
    #endif
  }
  vec3 skylight() { return mix(uHorizon, uZenith, .4); }`

const OPTICS = /* glsl */ `
  uniform vec3 uMurk;
  // Dissolved matter absorbs the colours missing from the local water. Even clear
  // water loses reds first. Path is the sum of the incident and exit legs in metres.
  vec3 transmission(float path) {
    vec3 tint = uMurk / max(.001, max3(uMurk));
    vec3 extinction = vec3(.38, .08, .045) + uCloud * (2.65 - tint);
    return exp(-extinction * max(path, 0.));
  }
  float waterFresnel(vec3 N, vec3 V, float variance) {
    // At grazing angles rough water presents the fronts of the waves to the eye.
    float sig = sqrt(variance), facing = clamp(dot(N, V), .015, 1.);
    return .02 + .98 * pow(1. - facing, 5. * exp(-2.69 * sig)) / (1. + 22.7 * pow(sig, 1.5));
  }
  // Resolve the nearest impacts as paired slopes and a splash. The independent
  // waterRain control already includes any hail; an explicit zero wins.
  vec3 rainRipples(vec2 p, float px) {
    if (uRain <= 0. || px >= .066) return vec3(0.);
    vec3 drops = impact(p / .44, px / .44, 1.85, uRain, uHail);
    if (px < .042) {
      const mat2 rot = mat2(.8, .6, -.6, .8);
      vec3 fine = impact(rot * p / .28 + 7.4, px / .28, 2.4, uRain, uHail);
      drops += vec3(fine.xy * rot, fine.z);
    }
    return vec3(-drops.xy * 3.6, drops.z);
  }
  float slopeVariance(vec2 s, float lost, float px) {
    // Include unresolved wakes and swell. For a linear variation across a
    // pixel the variance is the sum of the two squared differences / 12.
    vec2 dx = dFdx(s), dy = dFdy(s);
    float footprint = (dot(dx, dx) + dot(dy, dy)) / 12.;
    float rain = uRain * mix(.00055, .0025, smoothstep(.004, .055, px));
    return .000012 + rain + min(.16, max(lost, footprint));
  }`

const VERTEX = /* glsl */ `
  #include <common>
  #include <shadowmap_pars_vertex>
  ${SWELL}
  varying vec3 vW; varying vec2 vUv;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.);
    float reach = 1. - smoothstep(20., 60., length(worldPosition.xz - cameraPosition.xz));
    if (reach > 0.) worldPosition.y += reach * swellAt(worldPosition.xz).z;
    vec4 mvPosition = viewMatrix * worldPosition;
    vec3 transformedNormal = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
    vW = worldPosition.xyz;
    #ifdef HAS_LAP
      vUv = uv;
    #endif
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
  }`

const inHole = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc }
const uniforms = () => ({ ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...env, ...surf, ...own })

/* ------------------------------------------------------------------- the surface */

export const water = new THREE.ShaderMaterial({
  uniforms: uniforms(), lights: true, side: THREE.DoubleSide, vertexShader: VERTEX,
  fragmentShader: /* glsl */ `
    ${LIGHT} ${WAVES} ${FOCUS} ${OPTICS}
    uniform sampler2D uFoam, uMirror, uMirrorZ; uniform mat4 uMirrorM; uniform float uHasMirror, uMirrorPx;
    uniform vec4 uRings[${RINGS}], uWakes[${WAKES}]; uniform float uBulk[${WAKES}];

    /** Slopes of rings and wakes. */
    vec2 stirred(vec2 p, float px) {
      vec2 s = vec2(0.);
      vec2 dx = dFdx(p), dy = dFdy(p);
      float noiseAtWake = -1.;
      for (int i = 0; i < ${RINGS}; i++) {
        vec4 r = uRings[i];
        if (r.w <= 0.) continue;
        vec2 d = p - r.xy; float l = length(d) + 1e-4, x = l - .42 * r.z, w = .07 + .09 * r.z;
        float wavelength = .1 + .05 * r.z;
        if (abs(x) > 3. * w || px >= .55 * wavelength) continue;
        s += d / l * r.w * .5 * exp(-x * x / (w * w) - r.z * .55) / (1. + r.z * 1.5) * cos(x * ${tau.toFixed(3)} / wavelength) * (1. - smoothstep(.2, .55, px / wavelength));
      }
      for (int i = 0; i < ${WAKES}; i++) {
        vec4 w = uWakes[i]; float size = uBulk[i], v = length(w.zw);
        if (size <= 0. || v < .03) continue;
        vec2 d = p - w.xy, f = w.zw / v; float a = -dot(d, f), c = d.x * -f.y + d.y * f.x, m = abs(c);
        float reach = .9 + size * 4.5;
        if (a < -.6 * size || a > reach * 4. || m > .5 * a + size + .15) continue;
        // Every wake opens at the same angle; only the length of its waves depends on the speed.
        if (noiseAtWake < 0.) noiseAtWake = textureGrad(uNoise, p * .23, dx * .23, dy * .23).r;
        float n = noiseAtWake, k = min(8. / (v * v), 60. / (.9 + size)), arm = (m - .354 * a - size * .3) / (.03 + size * .16 + .035 * a);
        float fade = smoothstep(-size * .6, size * .8, a) * exp(-a / reach) * (1. - smoothstep(.3, 1.1, px * k * .4)) * (.35 + n);
        vec2 q = vec2(-.816, sign(c) * .577) * (cos(1.5 * k * (a * .816 + m * .577) + n * 9.) * .22 - .12 * arm) * exp(-arm * arm);
        q.x -= cos(k * a) * .06 * (1. - smoothstep(.2 * a, .36 * a + size * .5, m));
        s += (f * q.x + vec2(-f.y, f.x) * q.y) * fade * min(1., .35 + size);
      }
      return s;
    }

    vec3 reflectedSky(vec3 R) {
      float h = saturate(R.y), s = saturate(dot(R, uSunDir));
      vec3 sky = mix(uHorizon, uZenith, 1. - pow(1. - h, 3.2));
      return sky * (1.6 - .6 * uNight) + uSunCol * (pow(s, 5.) * .16 * (1. - h) + pow(s, 24.) * .6) * (1. - uNight);
    }

    /** Sky, and a dark row of houses and trees some way off, for when there is no mirror to look in. */
    vec3 around(vec3 R) {
      const float D = 42.;
      vec2 q = cameraPosition.xz + R.xz * (D / max(length(R.xz), .04));
      float up = R.y / max(length(R.xz), .04) * D - 1.2;
      // Soft shapes: with nothing real to show, anything sharp would look like a mistake.
      vec4 n = texture2D(uNoise, q * .0061), n2 = texture2D(uNoise, q * .037 + .5);
      float roof = 1. + 13. * smoothstep(.3, .66, n.r * .7 + n2.g * .3);
      vec3 wall = mix(vec3(.1, .085, .066), vec3(.25, .22, .18), smoothstep(.35, .65, n2.r)) * (skylight() * .6 + uSunCol * .3 * (1. - uNight));
      wall = mix(wall, vec3(.03, .042, .016) * skylight() * 1.6, smoothstep(.5, .58, n.b)); // trees
      float bay = atan(R.z, R.x + 1e-6) * 31., lamp = impactSeed(vec3(floor(bay), 1., 0.)).x;
      float panes = step(.66, lamp) * (1. - smoothstep(.2, .5, abs(fract(bay) - .5)));
      wall += vec3(1., .57, .24) * mix(panes, .22, smoothstep(.15, .95, fwidth(bay)))
        * smoothstep(.35, .6, texture2D(uNoise, vec2(bay * .013, up * .045)).g) * uNight * 1.3;
      return mix(reflectedSky(R), wall, (1. - smoothstep(roof - 2.5, roof + 2.5, up)) * .85);
    }

    /** Look up the mirror picture along the direction the wave throws the view. */
    vec3 mirrored(vec3 P, vec3 V, vec2 s, float var, float dist) {
      vec4 at = uMirrorM * vec4(P, 1.), to = uMirrorM * vec4(-V.x, V.y, -V.z, 0.);
      // How far away is the thing being reflected? Close to a wall waves hardly shift its image, far away they do a lot.
      // Solve for inverse range in homogeneous coordinates. Empty depth is sky at
      // infinity; only the reflected direction matters, even on a wide river.
      float z = textureLod(uMirrorZ, clamp(at.xy / max(at.w, .001), 0., 1.), 0.).r;
      float invRange = z >= .99999 ? 0. : clamp((to.z - z * to.w) / max(z * at.w - at.z, .00001), 0., 20.);
      float sig = sqrt(var); vec2 f = V.xz / (length(V.xz) + 1e-4);
      // At grazing incidence a crosswise slope only deflects the ray by V.y
      // times as much as a lengthwise one. Keep the mip narrow across the
      // streak and integrate its length separately, with overlapping taps.
      float spread = uMirrorPx * sig / (1. + dist * invRange);
      float width = spread * mix(.68, 1.65, clamp(V.y, 0., 1.));
      vec2 size = vec2(textureSize(uMirror, 0));
      float support = min(sqrt(1. + width * width), max(1., .25 * min(size.x, size.y)));
      float lod = log2(support);
      vec2 inset = support / size;
      vec3 sum = vec3(0.); float all = 0.;
      // Several looks along the line of sight: this is what draws lights and house fronts out into long streaks.
      for (int i = 0; i < 7; i++) {
        float k = float(i - 3) * .48, w = exp(-k * k);
        vec2 e = s + f * (k * sig);
        vec3 R = reflect(-V, normalize(vec3(-e.x, 1., -e.y)));
        // A facet facing away is screened by the next wave. Prefer the visible
        // facets instead of flipping the sky upside down beneath each trough.
        w *= mix(.045, 1., smoothstep(-sig, sig + .015, R.y));
        R.y = max(R.y, .005);
        vec4 m = at * invRange + uMirrorM * vec4(R, 0.);
        vec2 uv = m.xy / max(m.w, .001);
        vec2 edge = min(uv, 1. - uv) - inset;
        float coverage = smoothstep(0., .035, min(edge.x, edge.y)) * smoothstep(.001, .02, m.w);
        vec3 c = textureLod(uMirror, clamp(uv, 0., 1.), lod).rgb;
        if (coverage < 1.) c = mix(reflectedSky(R), c, coverage);
        sum += c * w; all += w;
      }
      // Filter in linear HDR first. Limit exceptional peaks together to preserve the hue of lamps.
      vec3 radiance = sum / all;
      return radiance * (24. / max(24., max(radiance.r, max(radiance.g, radiance.b))));
    }

    // Beckmann slopes about the resolved normal. Integrate the unresolved
    // slopes and the finite solar disc, with a broader tail along the wind.
    float sunGlitter(vec3 V, vec2 slope, float variance) {
      vec3 halfRay = V + uSunDir;
      float len = max(.001, length(halfRay)), nh = max(.05, halfRay.y / len);
      vec2 miss = downwind(-halfRay.xz / max(.001, halfRay.y) - slope);
      float chop = saturate(uRough * uWaveStrength);
      vec2 spread = variance * (1. + vec2(.28, -.28) * chop) + .00024 + .00048 * chop;
      float facets = exp(-dot(miss / spread, miss)) / (PI * sqrt(spread.x * spread.y) * pow4(nh));
      float vh = saturate(len * .5);
      float visible = saturate(2. * nh * min(V.y, uSunDir.y) / max(vh, .001));
      float shine = .02 + .98 * pow(1. - vh, 5.);
      float peak = facets * shine * visible / (4. * max(V.y, .04));
      return (1. - uNight) * 7. * peak / (7. + peak);
    }

    void main() {
      vec3 to = cameraPosition - vW; float dist = max(length(to), .001); vec3 V = to / dist;
      vec2 p = vW.xz - uFlow * uWaveTime; float px = max(length(dFdx(p)), length(dFdy(p)));
      vec2 amp = windy(p);
      vec4 w = waves(p, amp, .4); // a touch blurred: reflections multiply every bit of noise
      vec3 swell = swellAt(vW.xz) * (1. - smoothstep(.35, 1.6, px));
      vec3 rain = rainRipples(vW.xz, px);
      vec2 s = w.xy + stirred(vW.xz, px) + rain.xy + swell.xy;
      float variance = slopeVariance(s, w.w, px);
      vec3 N = normalize(vec3(-s.x, 1., -s.y));
      float fres = waterFresnel(N, V, variance);
      vec3 sun = sunlight(), sky = skylight();
      vec3 seen;
      if (uHasMirror > .5) seen = mirrored(vW, V, s, variance, dist);
      else { vec3 R = reflect(-V, N); R.y = max(R.y, .005); seen = around(R); }

      // Sample suspended silt along the refracted view. Clear water lets us
      // see deeper; the moving patches travel with the current.
      vec3 into = refract(-V, N, .75), ray = refract(-uSunDir, vec3(0., 1., 0.), .75);
      float depth = .55 / (.55 + uCloud);
      float exitPath = depth / max(-into.y, .55), sunPath = depth / max(-ray.y, .65);
      vec2 sampleAt = vW.xz + into.xz * exitPath;
      float silt = texture2D(uNoise, p * .013 + .2).b + .5 * texture2D(uNoise, (p + into.xz * exitPath) * .061).r - .75;
      vec3 murk = uMurk * (1. + silt * vec3(1.1, .8, .5));
      float beam = focusedSun(sampleAt - ray.xz * sunPath, sunPath);
      vec3 directSun = sun * uSunDir.y * .32, lit = sky + directSun;
      vec3 body = murk * (lit + directSun * beam * transmission(sunPath + exitPath) * .85);
      // Backlit crests transmit light; very steep ones begin to break.
      float crest = smoothstep(.006, .085, w.z + swell.z);
      float rim = saturate(dot(w.xy + swell.xy, uSunDir.xz) * 5.) * saturate(dot(-V, uSunDir));
      body += murk * sun * crest * rim * .55;

      // Things that float along: bubbles, seeds and dust, drawn into broken lines by wind and current.
      vec2 q = downwind(p) + (texture2D(uNoise, p * .05).rg - .5) * 2.2;
      float line = texture2D(uNoise, q * vec2(.012, .085)).g * .65 + texture2D(uNoise, q * vec2(.05, .23) + .5).r * .35;
      float much = smoothstep(.55, .72, line) * smoothstep(.1, 1.2, uRough + length(uFlow));
      float breaking = crest * smoothstep(.4, 1.1, uRough * uWaveStrength) * smoothstep(.06, .23, length(w.xy));
      vec2 fp = p + w.xy * .1;
      float f1 = texture2D(uFoam, fp / 1.72).r, f2 = texture2D(uFoam, turn(fp, vec2(.6, .8)) / .74 + .3).r;
      float flecks = much * smoothstep(1. - much, 1.35 - much, texture2D(uNoise, fp * .19 + .4).b + f1 * .3);
      float foam = min(.85, (f1 * .8 + f2 * .5) * (.7 * flecks + .9 * breaking) + rain.z);

      vec3 c = mix(body, seen, fres);
      c += sun * sunGlitter(V, s, variance);
      c = mix(c, vec3(.55, .55, .49) * lit, foam);
      if (px < .035) {
        vec2 cell = p * 14.; vec3 h = impactSeed(vec3(floor(cell), 1.7));
        vec2 at = fract(cell) - .5 - (h.xy - .5) * .45;
        float size = .06 + .2 * pow3(fract(h.x * 33.3)), aa = max(.015, px * 8.);
        float bit = step(1. - .004 - .07 * smoothstep(.53, .7, line), h.z) * (1. - smoothstep(.008, .035, px));
        bit *= 1. - smoothstep(size - aa, size + aa, length(at * vec2(1., 1. + 2. * h.y)));
        vec3 dust = mix(vec3(.2, .17, .09), vec3(.36, .36, .3), step(.7, fract(h.y * 11.))) * lit;
        c = mix(c, dust, bit * .7);
      }

      c = mix(c, uHorizon, smoothstep(uFog.x, uFog.y, dist));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})
Object.assign(water, inHole)

/* ------------------------------------------------------ where water meets the wall */

/**
 * Ribbon along the shore: foam that is pushed about, the wall or mud showing through shallow water, a dark contact line.
 * uv.x is metres along the shore; uv.y runs 0..1 from a wall outwards, or 2..3 from a natural bank.
 */
export const lap = new THREE.ShaderMaterial({
  uniforms: uniforms(), lights: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERTEX, defines: { HAS_LAP: '' },
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
  fragmentShader: /* glsl */ `
    ${LIGHT} ${WAVES} ${FOCUS} ${OPTICS} ${SURF_GLSL}
    uniform sampler2D uFoam; uniform int uShoreLayer; uniform float uLitter; varying vec2 vUv;
    void main() {
      vec3 to = cameraPosition - vW; float dist = max(length(to), .001); vec3 V = to / dist;
      vec2 p = vW.xz - uFlow * uWaveTime; vec2 amp = windy(p); vec4 w = waves(p, amp, .4);
      vec2 dx = dFdx(vW.xz), dy = dFdy(vW.xz), tx = dFdx(vUv), ty = dFdy(vUv);
      float px = max(length(dx), length(dy));
      w.xyz += swellAt(vW.xz) * (1. - smoothstep(.35, 1.6, px));
      vec3 rain = rainRipples(vW.xz, px);
      vec2 slope = w.xy + rain.xy;
      vec3 N = normalize(vec3(-slope.x, 1., -slope.y));
      float fres = waterFresnel(N, V, slopeVariance(slope, w.w, px));

      // Reconstruct the local shore frame for either winding. Bank ribbons start
      // 10 cm inland and the worker narrows them to 35% in ditches.
      bool bank = vUv.y > 1.5; float v = bank ? vUv.y - 2. : vUv.y;
      vec2 tangent = dx * ty.y - dy * tx.y;
      float len = max(1e-10, length(tangent)), det = dx.x * dy.y - dx.y * dy.x;
      vec2 along = tangent * sign(tx.x * ty.y - tx.y * ty.x) / len;
      vec2 across = vec2(-tangent.y, tangent.x) * sign(det) / len;
      float wide = bank ? clamp(abs(det) / len, .56, 1.6) : .95;
      float d = max(0., v * wide - (bank ? .1 : 0.));
      float push = clamp(w.z * 2.7, -.14, .14);
      vec3 directSun = sunlight() * uSunDir.y * .32;
      vec3 lit = skylight() + directSun;

      // Intersect the refracted view with a sloping bed or steep quay foot.
      // Cap the path for rays nearly parallel to the slope. The bed stays put
      // while the light arriving there travels with the surface.
      vec3 into = refract(-V, N, .75), ray = refract(-uSunDir, vec3(0., 1., 0.), .75);
      float grade = bank ? .68 : 3.;
      float exitPath = min(3., d * grade / max(.48, -into.y - grade * dot(into.xz, across)));
      float depth = exitPath * max(.55, -into.y), sunPath = depth / max(.65, -ray.y);
      vec2 receiver = vW.xz + into.xz * exitPath;
      vec2 bent = bank ? receiver : vec2(vUv.x + 1. + dot(along, into.xz) * exitPath, ${LEVEL} - depth);
      bool brick = !bank && uShoreLayer == ${layer('quay')};
      if (brick) bent *= brickScale;
      vec3 tone = bank ? vec3(.082, .056, .031) : brick ? vec3(.045, .034, .019) : vec3(.076, .079, .062);
      vec3 bed = tone * surfTone(bent, bank ? ${layer('earth')} : uShoreLayer);
      float net = focusedSun(receiver - ray.xz * sunPath, sunPath);
      vec3 through = transmission(sunPath + exitPath);
      float clear = max3(through);
      vec3 bottom = mix(uMurk * lit, bed * (lit + directSun * net), through / max(clear, .001));
      // Composite in premultiplied space so sparse foam is visible even over
      // deep water. Convert back to straight alpha once at the end.
      vec4 o = vec4(bottom, 1.) * (clear * (1. - fres) * .82);

      // Foam gathers against the shore in some places and not in others, stretched along it.
      vec3 patchNoise = texture2D(uNoise, vW.xz * .042).rgb;
      vec3 fleck = texture2D(uNoise, p * .19 + .77).rgb;
      float here = patchNoise.r * .7 + fleck.g * .3;
      float lip = max(0., d + (fleck.r - .5) * .048 + (patchNoise.g - .5) * (bank ? .17 : .035));
      float line = (1. - smoothstep(.0, .065 + push * .2 + min(.08, px), lip)) * (bank ? .41 : .79);
      o = mix(o, vec4(uMurk * lit * .29, 1.), line);
      float reach = (.05 + .3 * smoothstep(.45, .7, here) * (.35 + uRough)) * wide * 1.6 + push * .5;
      reach = max(reach, .01);
      float much = (1. - smoothstep(reach * .1, reach, lip)) * (.35 + .55 * smoothstep(.42, .68, here));
      vec2 fuv = vec2(vUv.x * .42, d * .58 + push * .35) + w.xy * .25 + (patchNoise.gb - .5) * .28;
      float f = texture2D(uFoam, fuv).r * .75 + texture2D(uFoam, p * .97 + w.xy * .2).r * .45;
      float foam = smoothstep(1. - much, 1.3 - much * .8, f + .2) * mix(.18, .8, uRough);
      foam = min(.91, foam + rain.z * o.a);
      o = mix(o, vec4(vec3(.48, .48, .42) * lit, 1.), foam);

      // What the wind has blown together here: leaves, twigs and seeds, thickest right at the wall.
      if (px < .055 && uLitter > 0.) {
        vec2 at = (vW.xz - uFlow * uWaveTime * .025 + across * push * .2) * 9.5;
        vec3 h = impactSeed(vec3(floor(at), 8.3)); vec2 c = fract(at) - .5;
        float many = uLitter * smoothstep(.44, .66, here) * (1. - smoothstep(0., wide * (.25 + .5 * here), d));
        float ca = cos(h.x * PI2), sa = sin(h.x * PI2);
        vec2 l = vec2(c.x * ca - c.y * sa, c.x * sa + c.y * ca) / (.2 + .24 * h.y); l.y *= 1.5 + h.z;
        float edge = clamp(px * 24., .05, .75);
        float leaf = smoothstep(0., .09, many * 1.09 - h.z) * (1. - smoothstep(.014, .055, px));
        leaf *= 1. - smoothstep(1. - edge, 1. + edge, length(l));
        vec3 dye = mix(mix(vec3(.2, .13, .035), vec3(.085, .045, .02), step(.4, h.y)), vec3(.06, .075, .02), step(.82, fract(h.y * 7.7)));
        o = mix(o, vec4(dye * lit * (1.25 - .5 * smoothstep(.0, .12 + edge, abs(l.y))), 1.), leaf);
      }

      o.rgb /= max(o.a, .001);
      o.a *= (1. - smoothstep(.68, 1., v)) * (1. - smoothstep(45., 90., dist));
      if (o.a < .004) discard;
      gl_FragColor = vec4(mix(o.rgb, uHorizon, smoothstep(uFog.x, uFog.y, dist)), o.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})
Object.assign(lap, inHole)

/* --------------------------------------------------------------------- the walls */

/**
 * Quay walls. Takes the same attributes as `solid` in src/meshes/kit.ts, with one addition: surf.w of 1 or more is not a
 * glow but the distance along the wall in metres, so that bricks run on around bends.
 * It has no stencil test, or the coping could never rise above the ground: draw it after `groundDepth`, which hides the rest.
 */
export const quay = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })
quay.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, env, surf, own)
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf; varying vec3 vOp, vOn, vWp;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vSurf = surf; vOp = position; vOn = normal; vWp = (modelMatrix * vec4(position, 1.)).xyz;`)
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\n${SURF_GLSL} ${WAVES}
      uniform sampler2D uAlgae; uniform vec3 uSunDir; uniform float uNight, uWetness, uRain; varying vec4 vSurf; varying vec3 vOp, vOn, vWp;
      ${FOCUS}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 qa = abs(vOn); int ql = int(vSurf.x + .5); bool stone = ql == ${layer('quay')} || ql == ${layer('limestone')} || ql == ${layer('concrete')}, mud = ql == ${layer('earth')}, plant = vSurf.w > .4 && vSurf.w < .6;
      vec2 qp = qa.y > .75 || (qa.y > .3 && !stone && !mud) ? vOp.xz : vSurf.w >= 1. ? vec2(vSurf.w, vOp.y) : qa.x > qa.z ? vOp.zy : vOp.xy;
      if (mud) qp = vOp.xz;
      bool brick = ql == ${layer('quay')};
      if (brick) qp *= brickScale;
      if (ql == ${layer('wood')} && qa.y < .7) qp = qp.yx; // the grain of a post runs up
      vec4 qb = vec4(.5); float qRough = vSurf.y;
      if (vSurf.x > -.5) { diffuseColor.rgb *= surfTone(qp, ql); qb = surfBump(qp, ql); qRough += qb.w * .15; }
      float qu = vSurf.w >= 1. ? vSurf.w : dot(vWp.xz, qa.x > qa.z ? vec2(.17, 1.) : vec2(1., .17));
      vec2 wavePos = vWp.xz - uFlow * uWaveTime;
      float heightAboveWater = vWp.y - (${LEVEL});
      float hi = heightAboveWater - waves(wavePos, windy(wavePos), .4).z - swellAt(vWp.xz).z;
      float n1 = texture2D(uNoise, vec2(qu * .037, vWp.y * .05)).r, n2 = texture2D(uNoise, vec2(qu * .31, vWp.y * .22 + .4)).g, n3 = texture2D(uNoise, vec2(qu * 1.7, vWp.y * .09)).b;
      if (vSurf.x > -.5) {
        // Damp, soot and years: broad patches, and streaks where rain runs down.
        diffuseColor.rgb *= (.62 + n1 * .8) * mix(1., .55 + n3 * .85, (1. - smoothstep(.1, .3, qa.y)) * (vWp.y > .12 ? .2 : .7));
        if (mud) {
          // Grass hangs over the top of the bank.
          float turf = smoothstep(.72, .84, hi + (n2 - .5) * .55 + (n3 - .5) * .35);
          diffuseColor.rgb = mix(diffuseColor.rgb, surfTone(qp, ${layer('grass')}) * vec3(.05, .067, .013) * (.7 + n1 * .6), turf);
        }
      }
      // Old tide marks stay on the masonry; only the narrow meniscus follows the waves.
      float stain = heightAboveWater + (n3 - .5) * .15 + (qb.z - .5) * .04;
      float green = (1. - smoothstep(.045 + .06 * n2, .15 + .27 * n1, stain)) * (plant ? 0. : mud ? .25 : vSurf.z > .5 ? .55 : .8);
      vec3 weed = texture2D(uAlgae, vec2(qu, vWp.y) / vec2(.91, .77)).rgb;
      diffuseColor.rgb = mix(diffuseColor.rgb, weed * mix(.55, 1.15, n1), green * smoothstep(.05, .5, weed.g * 3. + green - .35));
      // A pale line of dried scale where the water usually stops.
      if (stone) diffuseColor.rgb += vec3(.032, .03, .024) * (1. - smoothstep(.0, .045, abs(stain - .21 - .1 * n1))) * n2;
      if (brick) {
        // Occlusion just below the projecting coping and in recessed mortar.
        diffuseColor.rgb *= (1. - .32 * exp(-abs(vWp.y + .16) * 17.)) * mix(.78, 1., smoothstep(.18, .52, qb.z));
        qb.xy *= 1.16;
      }
      float filmWidth = .018 + min(fwidth(hi), .12);
      float film = 1. - smoothstep(.0, filmWidth, abs(hi));
      float damp = max(film, 1. - smoothstep(.04, .16 + .18 * n2, stain));
      float run = smoothstep(.47, .71, n3 * .75 + n2 * .25) * (1. - smoothstep(.25, .75, qa.y));
      float exposure = mix(.27 + .34 * n3 + .39 * run, 1., max(vOn.y, 0.));
      float wet = plant ? 0. : max(damp, clamp(uWetness * exposure, 0., 1.));
      diffuseColor.rgb *= mix(1., .56, wet) * mix(plant ? .8 : .42, 1., smoothstep(-.01, .06, hi));
      qRough = mix(qRough - green * .12, mud ? .48 : .24 + .12 * qb.w, wet);
      qRough = mix(qRough, .14, wet * max(film, run * uWetness) * (mud ? .3 : .8));`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(qRough, .04, 1.);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.z * (1. - green);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vSurf.x > -.5) normal = surfBend(normal, -vViewPosition, qp, qb.xy);')
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      #if NUM_SUN_LIGHTS > 0
      if (daylightFocus() > 0.) {
        // The sun thrown up from the water: find the spot on the surface it came from and take the light gathered there.
        vec3 up = vec3(uSunDir.x, -uSunDir.y, uSunDir.z), wn = normalize(gl_FrontFacing ? vOn : -vOn);
        float height = max(vWp.y - (${LEVEL}), 0.);
        float path = height / max(uSunDir.y, .12);
        float net = focusedSun(vWp.xz + uSunDir.xz * path, path);
        float face = max(dot(up, wn), 0.), back = min(.26 + 6.2 * pow(1. - saturate(uSunDir.y), 5.), .85);
        float fade = smoothstep(0., .12, hi) * exp(-path * .48) * (1. - smoothstep(1.4, 2.8, height));
        reflectedLight.directDiffuse += BRDF_Lambert(material.diffuseColor) * directLight.color * face * back * net * fade;
      }
      #endif`)
}
quay.customProgramCacheKey = () => 'quay'

/* -------------------------------------------------------------------- the mirror */

/**
 * The scene as the water sees it. The picture may be redrawn less often than every frame: the water finds its place in
 * it by world position, so it stays put.
 */
export class Mirror {
  private static drawing = false
  private static readonly receivers = new Set<THREE.Object3D>()
  private static readonly flags = new Set<{ value: number }>()
  /** The cube pass precedes the planar passes. Only a successful capture
   * this frame may re-enable its sampler, even after a cut or culled plane. */
  static beginFrame() {
    own.uHasMirror.value = pavement.uHasMirror.value = 0
    for (const flag of Mirror.flags) flag.value = 0
  }
  private disposed = false
  /** Scenery further away than this is left out. */
  far = 900
  private readonly rt: THREE.WebGLRenderTarget
  private readonly cam = new THREE.PerspectiveCamera()
  private readonly hidden: { visible: boolean }[] = []
  private readonly plane = new THREE.Plane()
  private readonly clip = new THREE.Vector4()
  private readonly q = new THREE.Vector4()
  private readonly eye = new THREE.Vector3()
  private readonly at = new THREE.Vector3()
  private readonly up = new THREE.Vector3(0, 1, 0)

  /** Half the screen in each direction is plenty; `samples` smooths edges. */
  constructor(width = 960, height = 540, samples = 4, private road = false, private surface?: {
    receiver: THREE.Object3D; level: number
    uMirror: { value: THREE.Texture | null }; uMirrorM: { value: THREE.Matrix4 }; uHasMirror: { value: number }
  }) {
    width = Math.max(1, width); height = Math.max(1, height)
    if (surface) { Mirror.receivers.add(surface.receiver); Mirror.flags.add(surface.uHasMirror) }
    const depthTexture = surface ? null : new THREE.DepthTexture(width, height, THREE.UnsignedInt248Type)
    if (depthTexture) {
      depthTexture.format = THREE.DepthStencilFormat
      depthTexture.minFilter = depthTexture.magFilter = THREE.NearestFilter
    }
    this.rt = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType, samples, stencilBuffer: true, depthTexture, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    })
  }
  setSize(width: number, height: number) { this.rt.setSize(Math.max(1, width), Math.max(1, height)) }

  private hide(item: { visible: boolean }) {
    if (item.visible) { this.hidden.push(item); item.visible = false }
  }

  /**
   * Draw the mirror picture. `hide` lists what should not appear in it, above all the ground painted before the water
   * mask, which would cover the sky. `water` and `lap` are left out by themselves. The caller checks for nearby water;
   * using visibility from the last frame here would show the fallback on the first frame after a cut.
   */
  update(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, hide: THREE.Object3D[]) {
    if (this.disposed || Mirror.drawing || gl.getRenderTarget() === this.rt) return
    const level = this.surface?.level ?? (this.road ? -STEP : LEVEL)
    const view = this.surface ?? (this.road ? pavement : own)
    view.uHasMirror.value = 0
    const { cam, eye, at, clip, q } = this
    camera.updateWorldMatrix(true, false)
    eye.setFromMatrixPosition(camera.matrixWorld)
    if (eye.y <= level + (this.surface ? 0.001 : 0.05)) return
    // Turn the camera over about the water plane. `lookAt` keeps it a proper rotation, so triangles keep their winding.
    camera.getWorldDirection(at).add(eye)
    eye.y = 2 * level - eye.y; at.y = 2 * level - at.y
    this.up.set(0, 1, 0).transformDirection(camera.matrixWorld)
    this.up.y *= -1
    // lookAt reads the eye from matrixWorld. Keep automatic matrix updates
    // enabled so a cut or a seek cannot aim from the previous reflected eye.
    cam.position.copy(eye); cam.up.copy(this.up); cam.lookAt(at)
    cam.updateMatrixWorld(true)
    cam.near = camera.near; cam.far = Math.min(camera.far, this.far)
    cam.layers.mask = camera.layers.mask
    // A little wider than the screen: waves also show what lies just outside the frame.
    const margin = this.surface ? 1 : 1.16
    cam.fov = 2 * Math.atan(Math.tan((camera.getEffectiveFOV() * Math.PI) / 360) * margin) * (180 / Math.PI)
    cam.aspect = camera.aspect
    cam.updateProjectionMatrix()
    const P = cam.projectionMatrix.elements
    // lookAt reverses camera-right. Mirror the horizontal lens shift too, including tiled views.
    const src = camera.projectionMatrix.elements
    P[0] = src[0] / margin; P[5] = src[5] / margin
    P[8] = -src[8] / margin; P[9] = src[9] / margin

    // Tilt the near plane into the water surface, so nothing below it shows.
    this.plane.normal.set(0, 1, 0); this.plane.constant = -(level + 0.004)
    this.plane.applyMatrix4(cam.matrixWorldInverse)
    const n = this.plane.normal
    clip.set(n.x, n.y, n.z, this.plane.constant)
    q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14])
    const span = clip.dot(q)
    if (!(span > 1e-6)) return // The reflected frustum never reaches the visible half-space.
    clip.multiplyScalar(2 / span)
    P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1; P[14] = clip.w
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()

    view.uMirrorM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    if (this.road) pavement.uRoadMirrorY.value = level
    else if (!this.surface) own.uMirrorPx.value = (this.rt.height * P[5]) / 2

    const target = gl.getRenderTarget(), { autoUpdate, needsUpdate } = gl.shadowMap, xr = gl.xr.enabled
    const face = gl.getActiveCubeFace(), mip = gl.getActiveMipmapLevel()
    const roadEnabled = pavement.uHasMirror.value, roadTexture = pavement.uMirror.value, roadDepth = pavement.uStreetDepth.value
    Mirror.drawing = true
    try {
      for (const item of hide) this.hide(item)
      for (const receiver of Mirror.receivers) this.hide(receiver)
      this.hide(water); this.hide(lap)
      if (this.road) {
        this.hide(ground); this.hide(groundLow); this.hide(lowDepth); this.hide(groundDepth)
      }
      // Roads may appear in another reflection; never sample a previous pass through them.
      pavement.uHasMirror.value = 0; pavement.uMirror.value = null; pavement.uStreetDepth.value = null
      view.uMirror.value = null
      if (view === own) own.uMirrorZ.value = null
      gl.shadowMap.autoUpdate = gl.shadowMap.needsUpdate = gl.xr.enabled = false
      gl.setRenderTarget(this.rt)
      gl.state.buffers.depth.setMask(true)
      if (!gl.autoClear || !gl.autoClearColor || !gl.autoClearDepth || !gl.autoClearStencil) gl.clear()
      gl.render(scene, cam)
    } finally {
      gl.shadowMap.autoUpdate = autoUpdate; gl.shadowMap.needsUpdate = needsUpdate; gl.xr.enabled = xr
      if (!this.road) { pavement.uHasMirror.value = roadEnabled; pavement.uMirror.value = roadTexture; pavement.uStreetDepth.value = roadDepth }
      for (const item of this.hidden) item.visible = true
      this.hidden.length = 0
      Mirror.drawing = false
      gl.setRenderTarget(target, face, mip)
    }
    view.uMirror.value = this.rt.texture
    if (view === pavement) pavement.uStreetDepth.value = this.rt.depthTexture
    if (view === own) own.uMirrorZ.value = this.rt.depthTexture
    view.uHasMirror.value = 1
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    if (this.surface) { Mirror.receivers.delete(this.surface.receiver); Mirror.flags.delete(this.surface.uHasMirror) }
    const view = this.surface ?? (this.road ? pavement : own)
    if (view.uMirror.value === this.rt.texture) {
      view.uHasMirror.value = 0; view.uMirror.value = null
      if (view === pavement) pavement.uStreetDepth.value = null
      if (view === own) own.uMirrorZ.value = null
    }
    this.rt.dispose()
  }
}
