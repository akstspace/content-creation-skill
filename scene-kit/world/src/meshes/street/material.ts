import * as THREE from 'three'
import { SNOW_GLSL } from '../../effects/weather-surface'
import { env } from '../../world/materials'
import { solid } from '../kit'
import { sheet } from './atlas'
import { exposure, precipitation, relief, wear } from './weather'

/**
 * Street furniture is drawn with two materials: `streetSolid` for everything opaque and `streetGlass` for panes.
 *
 * `streetSolid` is the shared `solid` plus one more attribute, `extra`:
 *   xy  texture position: metres on a textured surface, the cell in the picture sheet on a picture or lens
 *   z   how open the corner is to the sky (ambient occlusion)
 *   w   0 plain, 0.25 granite, .75 loose grit, 1 + glow for a picture, a negative number for a signal lens (see LENS)
 * The surface number in `surf.x` carries up to 0.4 on top on sharp edges, where hands and weather wear the paint away.
 *
 * Age is painted here and not modelled: chips down to primer and rust, streaks, grey wood, crusts on stone, dirt splashed
 * up from the pavement and packed into corners, droppings. Each copy has its own amount of it.
 *
 * Signals run by themselves off `env.uTime`, on the GPU. Every instance has a phase in the cycle: from its instance
 * colour when that is set with `signalPhase`, otherwise from its heading, so that crossing streets alternate.
 */
/** `...Over` lenses share one window, as on American crossing signals: only the lit one is drawn. */
export const LENS = { red: -1, amber: -2, green: -3, wait: -4, walk: -5, tens: -6, ones: -7, amberUk: -8, pedTens: -9, pedOnes: -10, waitOver: -11, walkOver: -12 } as const
export type Lens = keyof typeof LENS

/** Seconds: green, amber, then red until the end. People cross while the traffic on this street is held. */
export const CYCLE = { length: 40, green: 14, amber: 17, walk: [19, 30, 36] } as const

/** Give an instance this colour to set its phase, 0..1. */
export const signalPhase = (phase: number) => new THREE.Color(((phase % 1) + 1) % 1, 0, 0)
/** The phase a signal has without one of its own: turned `ry` about the vertical, north-south and east-west alternate. */
export const headingPhase = (ry: number) => (Math.abs(Math.sin(ry)) > Math.abs(Math.cos(ry)) ? 0.5 : 0)
/** What a signal shows, for traffic that should obey it. `time` is env.uTime. */
export function signalAt(time: number, phase: number) {
  const t = ((time / CYCLE.length + phase) % 1) * CYCLE.length
  return { car: t < CYCLE.green ? 'green' : t < CYCLE.amber ? 'amber' : 'red', walk: t >= CYCLE.walk[0] && t < CYCLE.walk[1], left: Math.ceil((t < CYCLE.green ? CYCLE.green : t < CYCLE.amber ? CYCLE.amber : CYCLE.length) - t) } as const
}

/** Half width and half length of the only hole there is in the ground: the way down to the underground, centred on its origin. */
export const SHAFT = [0.95, 1.9] as const

export const decals = { uDecal: { value: null as THREE.Texture | null } }
let loading: Promise<void> | null = null
/** Draws the picture sheet on first use; resolves when the pictures in it are decoded. */
export function loadStreet() {
  if (!loading) { const s = sheet(); decals.uDecal.value = s.texture; loading = s.ready }
  return loading
}

// Map batches compact on LOD changes: use instance placement. Authored
// props move under a group, so their two materials carry a shared seed.
const placement = `uniform float uStreetSeed;
  vec3 streetWear() {
    vec2 p = vec2(3.1, 7.7) + uStreetSeed * vec2(.7548777, .5698403);
    #ifdef USE_INSTANCING
      // Fractured pieces rebase their instance matrices. Their weathering
      // must stay aligned with the rest of the original authored prop.
      if (uStreetSeed == 0.) p += instanceMatrix[3].xz;
    #endif
    vec3 h = fract(p.xyx * vec3(.1031, .11369, .13787));
    h += dot(h, h.yzx + 19.19);
    return fract((h.xxy + h.yzz) * h.zyx);
  }`

const attitude = /* glsl */ `
  mat4 own = modelMatrix;
  #ifdef USE_INSTANCING
    own = modelMatrix * instanceMatrix;
  #endif
  vExposure = streetExposure(transformedNormal, own);`

export const streetSolid = new THREE.MeshStandardMaterial({ vertexColors: true })
streetSolid.onBeforeCompile = function (s, gl) {
  solid.onBeforeCompile(s, gl)
  Object.assign(s.uniforms, decals, { uStreetSeed: { value: this.userData.streetSeed ?? 0 } })
  const f = (n: number) => n.toFixed(1)
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      ${placement}
      ${exposure}
      attribute vec4 extra; varying vec4 vExtra; varying float vLit; flat varying vec3 vOwn, vEye;
      /** On or off for one lens; the digits also move to their place in the sheet. */
      float signal(int ch, float t, inout float u) {
        float left = ceil((t < ${f(CYCLE.green)} ? ${f(CYCLE.green)} : t < ${f(CYCLE.amber)} ? ${f(CYCLE.amber)} : ${f(CYCLE.length)}) - t);
        if (ch == 1) return step(${f(CYCLE.amber)}, t);
        if (ch == 2) return step(${f(CYCLE.green)}, t) * step(t, ${f(CYCLE.amber)});
        if (ch == 8) return max(step(${f(CYCLE.green)}, t) * step(t, ${f(CYCLE.amber)}), step(${f(CYCLE.length - 2)}, t));
        if (ch == 3) return step(t, ${f(CYCLE.green)});
        if (ch == 4 || ch == 11) return t < ${f(CYCLE.walk[0])} || t > ${f(CYCLE.walk[2])} ? 1. : t > ${f(CYCLE.walk[1])} ? step(.5, fract(t)) : 0.;
        if (ch == 5 || ch == 12) return step(${f(CYCLE.walk[0])}, t) * step(t, ${f(CYCLE.walk[1])});
        if (ch == 6) { float d = floor(left / 10.); u += d * DIGIT; return step(.5, d); }
        if (ch == 7) { u += mod(left, 10.) * DIGIT; return 1.; }
        left = ceil(${f(CYCLE.walk[2])} - t);
        float on = step(${f(CYCLE.walk[0])}, t) * step(t, ${f(CYCLE.walk[2])}), d = ch == 9 ? floor(left / 10.) : mod(left, 10.);
        u += d * DIGIT;
        return ch == 9 ? on * step(.5, d) : on;
      }`.replaceAll('DIGIT', (64 / 2048).toFixed(6)))
    .replace('#include <project_vertex>', `#include <project_vertex>
      ${attitude}
      vEye = transpose(mat3(own)) * (cameraPosition - own[3].xyz) / dot(own[1], own[1]);
      vExtra = extra; vLit = 0.; vOwn = streetWear();
      float beat = 0.;
      #ifdef USE_INSTANCING
        beat = abs(instanceMatrix[2].x) > abs(instanceMatrix[2].z) ? .5 : 0.;
      #endif
      #ifdef USE_INSTANCING_COLOR
        if (instanceColor.g < .5) beat = instanceColor.r;
      #endif
      if (extra.w < -.5) vLit = signal(int(.5 - extra.w), fract(uTime / ${f(CYCLE.length)} + beat) * ${f(CYCLE.length)}, vExtra.x);`)
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      ${SNOW_GLSL}
      ${relief}
      uniform sampler2D uDecal, uNoise; uniform float uWetness, uStreetSeed;
      varying vec4 vExtra; varying float vLit; flat varying vec3 vOwn, vEye;`)
    .replace('vec2 kp = kitUv()', 'vec2 kp = vExtra.xy')
    .replace('#include <alphamap_fragment>', `
      // The ground leaves no depth behind, so what lies below it has to know by itself where it can be seen through the hole.
      if (vOp.y < -.002) { vec2 hole = abs(mix(vEye.xz, vOp.xz, vEye.y / (vEye.y - vOp.y))); if (hole.x > ${f(SHAFT[0] * 100)} * .01 || hole.y > ${f(SHAFT[1] * 100)} * .01) discard; }
      vec3 shine = vec3(0.);
      vec4 pic = vec4(0.);
      if (abs(vExtra.w) > .5) pic = texture2D(uDecal, vExtra.xy);
      if (vExtra.w > .5) {
        // Loose grit belongs to the pavement. An authored object may move
        // or break up, so its grit decal must never travel with it.
        if (vExtra.w < .9 && uStreetSeed > 0.) discard;
        if (pic.a < .22) discard; // whatever the picture lies on shows through
        diffuseColor.rgb = diffuseColor.rgb * (1. - pic.a) + pic.rgb;
        shine = diffuseColor.rgb * (vExtra.w > 2. ? vExtra.w - 2. : max(0., vExtra.w - 1.) * uNight * 6.);
      } else if (vExtra.w < -.5) {
        if (vExtra.w < -10.5 && vLit < .5) discard;
        // Lit through its pattern of LEDs or prisms; dark coloured plastic when off.
        shine = vColor.rgb * pic.r * (.15 + pic.r) * vLit * 5.;
        diffuseColor.rgb = vColor.rgb * (.03 + pic.r * .1);
      }
      ${wear}`)
    .replace('#include <normal_fragment_begin>', `${precipitation}\n#include <normal_fragment_begin>`)
    .replace('#include <lights_physical_fragment>', `
      // Repaint the body under its weather layer. A new base colour leaves
      // the decal atlas, lit lenses and lamp heads in place.
      #define KIT_COAT_MASK
      float kitCoatMask = weathered ? 1. : 0.;
      // KIT_FINISH
      if (weathered) {
        diffuseColor.rgb *= 1. - soak * (1. - metalnessFactor);
        roughnessFactor = mix(roughnessFactor, min(roughnessFactor, wetRough), film);
        if (snow > 0.) {
          diffuseColor.rgb = mix(diffuseColor.rgb, powder(mott, nz.a - .5, bare), snow);
          roughnessFactor = mix(roughnessFactor, .91, snow);
          metalnessFactor *= 1. - snow;
          film *= 1. - snow;
        }
        normal = streetBump(normal, -vViewPosition, height, detail);
      }
      #include <lights_physical_fragment>
      // The outside of a continuous water film reflects ~2% at normal incidence.
      material.specularColor = mix(material.specularColor, vec3(.021), film);
      material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor);`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += shine;')
    .replace('#include <aomap_fragment>', `
      if (canvas > 0.) {
        float nap = canvas * (1. - soak) * (1. - snow) * (1. - metalnessFactor);
        reflectedLight.indirectDiffuse *= 1. + .28 * nap * pow2(1. - saturate(dot(normal, geometryViewDir)));
      }
      reflectedLight.indirectDiffuse *= vExtra.z * contactShade;
      reflectedLight.indirectSpecular *= clamp(vExtra.z * 1.25 - .1, 0., 1.) * contactShade;
      reflectedLight.directSpecular *= clamp(vExtra.z * 1.5, 0., 1.);`)
}
streetSolid.customProgramCacheKey = () => 'street-solid'

/** Panes: clearer straight on than at a slant. Colour carries alpha; `glow` lights frosted lantern glass after dark. */
export const streetGlass = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.06 })
streetGlass.onBeforeCompile = function (s) {
  Object.assign(s.uniforms, env, { uStreetSeed: { value: this.userData.streetSeed ?? 0 } })
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      ${placement}
      ${exposure}
      attribute float glow; varying float vGlow; varying vec3 vPane;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${attitude}
      vGlow = glow;
      vPane = vec3(vec2(position.x + position.z, position.y) + streetWear().yz * 4., position.y);`)
    // Instance colour encodes paint or signal phase, never the glazing tint.
    .replace('#include <color_vertex>', 'vColor = color;')
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>
      ${relief}
      uniform float uNight, uWetness; uniform sampler2D uNoise; varying float vGlow; varying vec3 vPane;`)
    .replace('#include <roughnessmap_fragment>', `
      float frost = smoothstep(.3, .65, diffuseColor.a);
      // Poster covers are particularly clear. Preserve the visibility of the print.
      float pane = smoothstep(.035, .13, diffuseColor.a);
      vec4 film = texture2D(uNoise, vPane.xy * vec2(.91, .73));
      vec4 trail = texture2D(uNoise, vPane.xy * vec2(5.4, .39));
      float pixel = max3(fwidth(vPane));
      float detail = 1. - smoothstep(.002, .011, pixel);
      float catchment = saturate(.72 + .26 * vExposure.y + .28 * vExposure.z);
      float rain = uWetness * catchment * smoothstep(.37, .68, trail.g + .22 * (film.b - .5));
      float drops = smoothstep(.58, .81, film.a) * uWetness * catchment * (1. - .6 * rain);
      float haze = smoothstep(.35, .76, film.g + .13 * (1. - smoothstep(.0, .45, vPane.z))) * (1. - .76 * rain);
      // Subpixel droplets still spread the reflection a little.
      float roughnessFactor = .055 + .14 * haze + .31 * frost + .05 * rain + .07 * mix(.26 * uWetness * catchment, drops, detail);
      float height = (.00066 * drops + .00023 * rain + .00013 * (film.r - .5)) * (.22 + .78 * pane);
      float f0 = .04 + .032 * pane * (1. - frost) - .014 * rain;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = streetBump(normal, -vViewPosition, height, detail);`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColor = vec3(f0);
      material.specularColorBlended = material.specularColor;`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uNight * 6.;')
    .replace('#include <opaque_fragment>', `
      float slant = 1. - saturate(abs(dot(normal, geometryViewDir)));
      float veil = diffuseColor.a * mix(.55 + .56 * haze + .33 * rain + .51 * drops * detail, 1., frost);
      float reflection = mix(f0, .93, pow4(slant) * slant);
      // Straight-alpha blending already multiplies outgoing light by alpha.
      // Preserve the Fresnel reflection of both interfaces even on clear panes.
      diffuseColor.a = saturate(veil + (1. - veil) * reflection);
      vec3 glint = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
      outgoingLight = (totalDiffuse * veil * (1. - reflection) + glint) / max(.02, diffuseColor.a) + totalEmissiveRadiance;
      #include <opaque_fragment>`)
}
streetGlass.customProgramCacheKey = () => 'street-glass'
