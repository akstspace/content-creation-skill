import * as THREE from 'three'
import { Stack, image } from '../textures/load'
import { baseUrl } from '../textures/surfaces'
import { DECALS, isScrap, type DecalData } from './litter'
import { drawScrap } from './scraps'
import { LAMP_GLSL, env } from './materials'

const maps = { uCuts: { value: null as THREE.Texture | null }, uCutsN: { value: null as THREE.Texture | null } }
/** From this layer on pictures are stains and dust, which cover the ground only partly. */
const DUST = DECALS.indexOf('dust')
let stack: Stack | null = null
/** Manhole covers, drains, patches and leaves, for the ground of every place */
export async function loadDecals(gl: THREE.WebGLRenderer, size = 512) {
  if (stack) return
  stack = new Stack(size, DECALS.length, { bumps: size / 2, repeat: false })
  const imgs = await Promise.all(DECALS.map((n) => (isScrap(n) ? drawScrap(n) : image(baseUrl(n)))))
  stack.fill(gl, imgs.map((img, layer) => ({ layer, img, bump: layer < 8 ? 1.6 : isScrap(DECALS[layer]) ? (layer < DUST ? 0.35 : 0) : 1 })))
  maps.uCuts.value = stack.color.texture; maps.uCutsN.value = stack.bumps!.texture
}

/** They belong to the ground, which is painted in order and without depth. Three only keeps to that order for things it does not call transparent, hence the custom blending. */
const painted = { depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending } as const
const inLow = { stencilWrite: true, stencilRef: 2, stencilFunc: THREE.EqualStencilFunc } as const

function cuts(low: boolean) {
  const m = new THREE.MeshStandardMaterial({ ...painted, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...(low ? inLow : {}) })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env, maps)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float layer; varying vec3 vCut; varying vec3 vGw;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = vec3(uv, layer); vGw = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uCuts, uCutsN; uniform float uWetness; varying vec3 vCut; varying vec3 vGw;\n${LAMP_GLSL}`)
      .replace('#include <color_fragment>', `
        vec4 cut = texture(uCuts, vCut), rel = texture(uCutsN, vCut);
        bool leaf = vCut.z > 11.5;
        bool dust = abs(vCut.z - ${DUST}.) < .5;
        float opacity = vCut.z > ${DUST - 1}.5 ? cut.a : smoothstep(.2, .7, cut.a);
        // Dry fines wash away before the low spots fill with water. Keep the
        // paving and its specular visible through thin deposits even when dry.
        if (dust) opacity *= .44 * (1. - smoothstep(.02, .62, uWetness));
        diffuseColor = vec4(cut.rgb * (1. - uWetness * (leaf ? .24 : .13)), opacity * (1. - smoothstep(60., 95., length(vViewPosition))));
        if (diffuseColor.a < .01) discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(leaf ? .75 : .52 + rel.z * .3, leaf ? .46 : .26, uWetness);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vCut.z < 2.5 ? .55 : 0.;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); vec3 nonPerturbedNormal = normal;')
      .replace('#include <normal_fragment_maps>', `{
        vec2 slope = (rel.xy * 2. - 1.) * .9; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 a = dFdx(vCut.xy), b = dFdy(vCut.xy);
        vec3 T = cross(q1, normal) * a.x + cross(normal, q0) * b.x, B = cross(q1, normal) * a.y + cross(normal, q0) * b.y; float d = max(dot(T, T), dot(B, B));
        if (d > 0.) normal = normalize(normal + (T * slope.x + B * slope.y) * inversesqrt(d));
      }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGw, vec3(0., 1., 0.)) * BRDF_Lambert(material.diffuseColor);')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= .74;')
  }
  m.customProgramCacheKey = () => 'cuts'
  return m
}
/** Tar, cracks and new asphalt change the brightness of what is there, so they fit any road and any light. */
const stains = (low: boolean) => new THREE.ShaderMaterial({
  ...painted, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, toneMapped: false, uniforms: { ...maps, uWetness: env.uWetness }, ...(low ? inLow : {}),
  vertexShader: 'attribute float layer; varying vec3 vCut; varying float vFar; void main() { vCut = vec3(uv, layer); vec4 p = modelViewMatrix * vec4(position, 1.); vFar = -p.z; gl_Position = projectionMatrix * p; }',
  fragmentShader: /* glsl */ `
    precision highp sampler2DArray; uniform sampler2DArray uCuts; uniform float uWetness; varying vec3 vCut; varying float vFar;
    void main() {
      vec4 c = texture(uCuts, vCut);
      vec3 plain = vCut.z < 8.5 ? vec3(.17, .16, .15) : vCut.z < 9.5 ? vec3(.175, .17, .163) : vCut.z < 10.5 ? vec3(.182, .175, .164) : vec3(.167, .161, .153);
      // A trench runs on from picture to picture, so it only fades out sideways.
      vec2 e = min(vCut.xy - .055, .945 - vCut.xy); float fade = smoothstep(0., .13, vCut.z > 8.5 && vCut.z < 9.5 ? e.x : min(e.x, e.y));
      vec3 k = clamp(c.rgb / plain, vec3(.12), vec3(1.7));
      // The water film reflects across repair seams, including a filled trench.
      float visible = .85 - uWetness * (vCut.z < 10.5 ? .68 : .34);
      gl_FragColor = vec4(mix(vec3(1.), k, fade * c.a * visible * (1. - smoothstep(45., 85., vFar))), 1.);
    }`,
})
const LOOK = { flat: [cuts(false), stains(false)], low: [cuts(true), stains(true)] }

export function decalMesh(d: DecalData, level: 'flat' | 'low') {
  if (!d.index.length) return null
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2))
  g.setAttribute('layer', new THREE.BufferAttribute(d.layer, 1))
  g.setIndex(new THREE.BufferAttribute(d.index, 1))
  if (d.cut) g.addGroup(0, d.cut, 0)
  if (d.index.length > d.cut) g.addGroup(d.cut, d.index.length - d.cut, 1)
  const m = new THREE.Mesh(g, LOOK[level])
  m.receiveShadow = true
  return m
}
