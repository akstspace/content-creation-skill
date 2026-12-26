import * as THREE from 'three'
import { env } from '../../world/materials'
import { layer } from '../../textures/surfaces'
import { solid } from '../kit'
import { sheet } from './atlas'

/**
 * Street furniture is drawn with two materials: `streetSolid` for everything opaque and `streetGlass` for panes.
 *
 * `streetSolid` is the shared `solid` plus one more attribute, `extra`:
 *   xy  texture position: metres on a textured surface, the cell in the picture sheet on a picture or lens
 *   z   how open the corner is to the sky (ambient occlusion)
 *   w   0 plain, 0.25 granite, 1 + glow for a picture, a negative number for a signal lens (see LENS)
 * The surface number in `surf.x` carries up to 0.4 on top on sharp edges, where hands and weather wear the paint away.
 *
 * Age is painted here and not modelled: chips down to primer and rust, streaks, grey wood, crusts on stone, dirt splashed
 * up from the pavement and packed into corners, droppings. Each copy has its own amount of it, from where it stands.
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

export const streetSolid = new THREE.MeshStandardMaterial({ vertexColors: true })
streetSolid.onBeforeCompile = (s, gl) => {
  solid.onBeforeCompile(s, gl)
  Object.assign(s.uniforms, decals)
  const f = (n: number) => n.toFixed(1)
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec4 extra; uniform float uTime; varying vec4 vExtra; varying vec2 vSpot; varying float vLit; flat varying vec3 vOwn, vEye;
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
      mat4 own = modelMatrix;
      #ifdef USE_INSTANCING
        own = modelMatrix * instanceMatrix;
      #endif
      vEye = transpose(mat3(own)) * (cameraPosition - own[3].xyz) / dot(own[1], own[1]);
      vExtra = extra; vLit = 0.; vSpot = vec2(0.); vOwn = vec3(.5);
      float beat = 0.;
      #ifdef USE_INSTANCING
        vSpot = fract(instanceMatrix[3].xz * vec2(.137, .219));
        vOwn = fract(sin(vec3(dot(instanceMatrix[3].xz, vec2(1.299, 7.823)), dot(instanceMatrix[3].xz, vec2(3.93, 1.113)), dot(instanceMatrix[3].xz, vec2(7.31, 5.22)))) * 437.585);
        beat = abs(instanceMatrix[2].x) > abs(instanceMatrix[2].z) ? .5 : 0.;
      #endif
      #ifdef USE_INSTANCING_COLOR
        if (instanceColor.g < .5) beat = instanceColor.r;
      #endif
      if (extra.w < -.5) vLit = signal(int(.5 - extra.w), fract(uTime / ${f(CYCLE.length)} + beat) * ${f(CYCLE.length)}, vExtra.x);`)
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform sampler2D uDecal, uNoise; uniform float uWetness; varying vec4 vExtra; varying vec2 vSpot; varying float vLit; flat varying vec3 vOwn, vEye;')
    .replace('vec2 kp = kitUv()', 'vec2 kp = vExtra.xy')
    .replace('#include <alphamap_fragment>', `
      // The ground leaves no depth behind, so what lies below it has to know by itself where it can be seen through the hole.
      if (vOp.y < -.002) { vec2 hole = abs(mix(vEye.xz, vOp.xz, vEye.y / (vEye.y - vOp.y))); if (hole.x > ${f(SHAFT[0] * 100)} * .01 || hole.y > ${f(SHAFT[1] * 100)} * .01) discard; }
      vec4 pic = texture2D(uDecal, vExtra.xy); vec3 shine = vec3(0.);
      if (vExtra.w > .5) {
        if (pic.a < .22) discard; // whatever the picture lies on shows through
        diffuseColor.rgb = diffuseColor.rgb * (1. - pic.a) + pic.rgb;
        shine = diffuseColor.rgb * (vExtra.w > 2. ? vExtra.w - 2. : (vExtra.w - 1.) * uNight * 6.);
      } else if (vExtra.w < -.5) {
        if (vExtra.w < -10.5 && vLit < .5) discard;
        // Lit through its pattern of LEDs or prisms; dark coloured plastic when off.
        shine = vColor.rgb * pic.r * (.15 + pic.r) * vLit * 5.;
        diffuseColor.rgb = vColor.rgb * (.03 + pic.r * .1);
      }
      vec2 face = abs(vOn.y) > .6 ? vOp.xz : abs(vOn.x) > abs(vOn.z) ? vOp.zy : vOp.xy;
      vec4 nz = texture2D(uNoise, face * 1.37 + vSpot * 3.1);
      float fine = texture2D(uNoise, vec2(face.x + face.y * .4, face.y - face.x * .4) * 4.7 + vSpot).a, far = texture2D(uNoise, vec2(face.y * .29 - face.x * .11, face.x * .27 + face.y * .13) + vSpot.yx).g, smear = (texture2D(uNoise, vec2((vOp.x + vOp.z) * 1.7 + vSpot.x, vOp.y * .21 + vSpot.y)).g - .5) * (1. - abs(vOn.y)), mott = nz.r - .5, age = vOwn.x, bare = 0.;
      if (vExtra.w > -.5) {
        bool has = vSurf.x > -.5;
        float edge = has ? (vSurf.x - float(kl)) * 2.5 : 0., foot = smoothstep(.34, .0, vOp.y - (nz.g - .5) * .5);
        diffuseColor.rgb *= (1. + smear * .22 + mott * .16) * (.94 + vOwn.y * .12);
        if (vExtra.w > .1 && vExtra.w < .5) { // granite: mica and quartz grains, a dark crust where water stands
          float g = texture2D(uNoise, vExtra.xy * 1.3).a + texture2D(uNoise, vExtra.yx * .7 + .3).a * .5;
          diffuseColor.rgb *= 1. + .55 * smoothstep(.62, .5, g) - .5 * smoothstep(.88, 1., g);
          diffuseColor.rgb *= 1. - .42 * smoothstep(.5, .74, nz.b + vOn.y * .06 + (age - .5) * .1);
        } else if (has && kl == ${layer('metal-painted')} && vSurf.z < .5 && vExtra.w < .5) {
          // Paint: thin along the edges and near the ground, primer round each chip, rust in it
          float chip = nz.g * .62 + fine * .38 + edge * .2 + foot * .07 + (age - .5) * .16 + (far - .5) * .4 - .03;
          float lip = smoothstep(.695, .715, chip); bare = smoothstep(.715, .745, chip);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .55 + vec3(.13, .12, .11), lip * .8);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.115, .048, .021), vec3(.05, .032, .024), nz.b), bare);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .055, .026), smoothstep(.6, .85, nz.b + foot * .24 - .06) * smoothstep(.0, .3, foot) * .75); // rust from below
        } else if (has && kl == ${layer('wood')}) {
          float grey = smoothstep(.38, .72, nz.b + vOn.y * .1 + (age - .5) * .4);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.4, .4, .2))) * vec3(1.12, 1.08, 1.), grey * .7);
          diffuseColor.rgb *= 1. - edge * .25 - .3 * smoothstep(.62, .8, nz.g);
        } else if (has && kl >= ${layer('stucco')} && kl <= ${layer('concrete')}) diffuseColor.rgb *= 1. - .3 * smoothstep(.5, .75, nz.b + (age - .5) * .1);
        // Dirt: splashed up from the pavement, washed down in streaks, packed into corners, dust on what lies flat
        float shut = smoothstep(.66, .2, vExtra.z), dust = smoothstep(.55, .95, vOn.y) * (.12 + mott * .4), run = smoothstep(.06, .24, -smear) * .3;
        float dirt = foot * .54 + smoothstep(.75, .0, vOp.y) * .12 + shut * (.34 + age * .22) + max(dust, 0.) * (1. - uWetness) + run * (.5 + age * .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.088, .076, .06), vec3(.15, .135, .112), nz.g), clamp(dirt, 0., .8));
        if (vOn.y > .72 && vOp.y > .4 && vExtra.z > .55 && vExtra.w < .5) { // pigeons
          vec2 cq = vOp.xz / .15 + vSpot * 41., ci = floor(cq); vec3 h = fract(sin(vec3(dot(ci, vec2(12.7, 31.1)), dot(ci, vec2(26.9, 18.3)), dot(ci, vec2(11.3, 41.7)))) * 4375.85);
          float r = length(cq - ci - .3 - .4 * h.xy) + (fine - .5) * .3, on = step(.965 - age * .055, h.z);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.5, .49, .45), vec3(.16, .15, .12), smoothstep(.09, .0, r) * .8), on * smoothstep(.2, .1, r) * .8);
        }
        bare = max(bare, clamp(dirt, 0., .7));
      }`)
    .replace('#include <normal_fragment_begin>', `
      roughnessFactor = clamp(mix(roughnessFactor + (smear * .5 + mott) * .26 * step(-.5, vExtra.w), .92, bare * .85), .05, 1.);
      metalnessFactor *= 1. - bare * .8;
      // Exposed tops retain a film, vertical surfaces get rivulets and
      // splashes. Leave LED and illuminated decal output independent.
      float top = smoothstep(-.2, .8, vOn.y), splash = 1. - smoothstep(0., .38, vOp.y);
      float wet = uWetness * step(-.5, vExtra.w) * saturate((.27 + .65 * top + .38 * splash + smear) * vExtra.z);
      diffuseColor.rgb *= 1. - wet * (.14 + .26 * roughnessFactor) * (1. - metalnessFactor);
      roughnessFactor = mix(roughnessFactor, min(roughnessFactor, .16 + .19 * bare + .08 * nz.g), wet);
      #include <normal_fragment_begin>`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += shine;')
    .replace('#include <aomap_fragment>', `
      reflectedLight.indirectDiffuse *= vExtra.z;
      reflectedLight.indirectSpecular *= clamp(vExtra.z * 1.25 - .1, 0., 1.);
      reflectedLight.directSpecular *= clamp(vExtra.z * 1.5, 0., 1.);`)
}
streetSolid.customProgramCacheKey = () => 'street-solid'

/** Panes: clearer straight on than at a slant. Colour carries alpha; `glow` lights frosted lantern glass after dark. */
export const streetGlass = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.06 })
streetGlass.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, env)
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow; varying vec2 vPane;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vPane = vec2(position.x + position.z, position.y);')
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uNight; uniform sampler2D uNoise; varying float vGlow; varying vec2 vPane;')
    .replace('#include <roughnessmap_fragment>', 'float film = texture2D(uNoise, vPane * vec2(.9, .35)).g; float roughnessFactor = .03 + film * .14 + step(.5, diffuseColor.a) * .3;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uNight * 6.;')
    .replace('#include <opaque_fragment>', `
      float slant = 1. - abs(dot(normal, geometryViewDir));
      diffuseColor.a = clamp(diffuseColor.a * (.7 + film * .6) + pow(slant, 4.) * .55 + dot(reflectedLight.directSpecular, vec3(.2)), 0., 1.);
      #include <opaque_fragment>`)
}
streetGlass.customProgramCacheKey = () => 'street-glass'
