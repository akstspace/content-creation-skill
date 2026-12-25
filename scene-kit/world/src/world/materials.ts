import * as THREE from 'three'
import { SURF_GLSL, surf } from '../textures/surfaces'

// The world is drawn into a linear HDR buffer and tone-mapped afterwards (src/render.ts), so fog blends in linear light.
THREE.ShaderChunk.opaque_fragment += `
#ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
#endif`
THREE.ShaderChunk.fog_fragment = ''

// Three turns a few shadow samples by a random angle per pixel, which leaves a dotted pattern on paving and car paint.
// Nine taps in a fixed grid, each already smoothed by the hardware, give an even edge.
{
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, from = chunk.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;'), to = chunk.indexOf(') * 0.2;', from)
  if (from > 0 && to > 0) THREE.ShaderChunk.shadowmap_pars_fragment = chunk.slice(0, from) + `
    #define SHADOW_TAP(x, y) texture(shadowMap, vec3(shadowCoord.xy + vec2(x, y) * radius, shadowCoord.z))
    shadow = SHADOW_TAP(0., 0.) * .16 + (SHADOW_TAP(1., 0.) + SHADOW_TAP(-1., 0.) + SHADOW_TAP(0., 1.) + SHADOW_TAP(0., -1.)) * .12
      + (SHADOW_TAP(1., 1.) + SHADOW_TAP(-1., 1.) + SHADOW_TAP(1., -1.) + SHADOW_TAP(-1., -1.)) * .09;` + chunk.slice(to + ') * 0.2;'.length)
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
  const N = 256, d = new Uint8Array(N * N * 4)
  const layer = (cells: number) => {
    const g = Float32Array.from({ length: cells * cells }, () => Math.random())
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
    d[o + 3] = 255 * (0.35 * Math.random() + 0.65 * fine(x, y)) // speckle only, so tiling it never shows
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

const GROUND_FRAG = /* glsl */ `
  vec2 wp = vGw.xz;
  float grain = texture2D(uNoise, wp * .83).a - .5, mid = texture2D(uNoise, wp * .11 + .3).g - .5, broad = texture2D(uNoise, wp * .017).b - .5;
  float w = max(fwidth(wp.x), fwidth(wp.y));
  vec3 g = vColor.rgb * vColor.rgb;
  float gRough = .9; vec2 gSlope = vec2(0.);
  int kind = int(floor(vKind + .5));
  if (kind >= 0) {
    vec2 p = vGuv;
    vec4 b = surfBump(p, kind);
    vec3 tone = surfTone(p, kind);
    bool loose = kind <= 1 || kind == 4 || kind == 5;
    if (loose) {
      // Materials without a pattern of their own: blend with a turned, larger copy so the tile never shows.
      vec2 r = mat2(.8, .6, -.6, .8) * p * .61 + 17.3;
      float m = smoothstep(-.12, .12, mid + broad * .6);
      tone = mix(tone, surfTone(r, kind), m);
      vec4 b2 = surfBump(r, kind);
      b = mix(b, vec4(b2.xy * mat2(.8, -.6, .6, .8), b2.zw), m);
    }
    g *= tone;
    gSlope = b.xy; gRough = uSurfA[kind].z + b.w * .1;
    if (kind <= 1) {
      // Oil, tar seams and polish in the wheel tracks
      float stain = smoothstep(.12, .3, texture2D(uNoise, wp * .023 + .7).r - .5 + grain * .1);
      float track = smoothstep(.55, .1, abs(abs(vGuv.y) - .85));
      g *= (1. + broad * .24 + mid * .1) * (1. - stain * .22) * (1. - track * .08);
      gRough -= stain * .22 + track * .07;
    } else if (kind == 4) {
      g *= 1. + mid * .4 + broad * .5;
      g = mix(g, g * vec3(1.25, 1.06, .62), clamp(broad * 1.7 + .2, 0., 1.) * .55);
    } else {
      g *= 1. + mid * .16 + broad * .2;
      g = mix(g, g * vec3(.72, .8, .62), smoothstep(.16, .34, mid + broad * .6) * .35); // damp, mossy patches
    }
  } else if (kind == -2) {
    // Road paint wears off where the stone sticks out
    vec4 b = surfBump(vGuv, 0);
    float wear = smoothstep(.02, .3, grain * .9 + mid * .5 + b.z * .35 - .1);
    g = mix(g, vec3(.1), wear * .55);
    gSlope = b.xy * .5; gRough = .62;
  } else {
    g *= 1. + grain * .22 + mid * .15 + broad * .15;
    gRough = .82;
  }
  diffuseColor.rgb = g;
`

function groundMaterial(low = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false })
  // Anything painted on top of water closes the hole again, so bridges are solid. What lies low shows only through its own hole.
  Object.assign(m, low ? { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.EqualStencilFunc } : { stencilWrite: true, stencilRef: 0, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp })
  return patch(m, 'ground', (s) => {
    Object.assign(s.uniforms, surf)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kind; attribute vec2 guv; flat varying float vKind; varying vec2 vGuv; varying vec3 vGw;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vGuv = guv; vGw = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURF_GLSL}\n${LAMP_GLSL}\nuniform sampler2D uNoise; flat varying float vKind; varying vec2 vGuv; varying vec3 vGw;`)
      .replace('#include <color_fragment>', GROUND_FRAG)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .08, 1.);')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize((viewMatrix * vec4(0., cameraPosition.y < 0. ? -1. : 1., 0., 0.)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <normal_fragment_maps>', 'normal = surfBend(normal, -vViewPosition, vGuv, gSlope * clamp(1.4 - w * 9., 0., 1.));')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGw, vec3(0., 1., 0.)) * BRDF_Lambert(material.diffuseColor);')
      // Walls on both sides hide part of the sky. The mirror camera sits below the water and sees the undersides of bridges.
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= cameraPosition.y < 0. ? .35 : .74;')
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
export const kerb = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 'kerb', (s) => {
  Object.assign(s.uniforms, surf)
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 kerb; varying vec2 vK; flat varying vec2 vKi; varying vec3 vGw; varying float vDeep;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = kerb.xy; vKi = kerb.zw; vGw = (modelMatrix * vec4(position, 1.)).xyz; vDeep = -position.y;')
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\n${SURF_GLSL}\n${LAMP_GLSL}\nuniform sampler2D uNoise; varying vec2 vK; flat varying vec2 vKi; varying vec3 vGw; varying float vDeep;`)
    .replace('#include <color_fragment>', `
      float paintKind = floor(vKi.y / 16. + .001), len = vKi.y - paintKind * 16., at = vK.x / len, id = floor(at);
      int kl = int(vKi.x + .5); vec2 kp = vec2(vK.x + id * 3.7, vK.y + id * 1.3);
      float w = max(fwidth(vK.x), 1e-4), own = fract(sin(id * 91.7) * 4375.5);
      vec3 g = vColor.rgb * mix(vec3(1.), surfTone(kp, kl), .8) * (.84 + .3 * own);
      float rough = .85, wear = texture2D(uNoise, vK * vec2(.9, 2.)).a * .5 + texture2D(uNoise, vGw.xz * .31).g * .7;
      if (paintKind > .5) {
        bool odd = mod(id, 2.) > .5;
        vec3 a = paintKind < 1.5 ? vec3(.62) : paintKind < 2.5 ? vec3(.62, .4, .04) : paintKind < 3.5 ? vec3(.62) : vec3(.62, .4, .04);
        vec3 b = paintKind < 2.5 ? vec3(.022) : paintKind < 3.5 ? vec3(.42, .03, .025) : a;
        float left = smoothstep(.98, .62, wear) * .92;
        g = mix(g, odd ? a : b, left); rough = mix(rough, .6, left);
      }
      float joint = abs(fract(at + .5) - .5) * len;
      g *= 1. - .6 * smoothstep(.007 + w, .002, joint) * clamp(1.3 - w * 25., 0., 1.);
      // Splashes and dust gather where the stone meets the gutter; feet and tyres polish and darken the edge.
      g *= mix(1., .52, smoothstep(.045, .125, vDeep) * (.7 + .3 * wear)) * (.9 + .2 * wear);
      diffuseColor.rgb = g;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGw, normalize((vec4(normal, 0.) * viewMatrix).xyz)) * BRDF_Lambert(material.diffuseColor);')
    .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= .74;')
})

/* -------------------------------------------------- water below ground level */

/** Marks where the ground is cut open. Everything below y=0 draws only inside this mask. */
export const waterMask = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
Object.assign(waterMask, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp })
/** Vertex-coloured railings, fences, hedges and garden walls */
export const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 })
