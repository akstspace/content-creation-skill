import * as THREE from 'three'
import { pics as bodyPics } from '../body/skin'
import { image } from '../textures/load'
import { LAMP_GLSL, env } from '../world/materials'
import { HAND_WIDE, POSES, handSet, type HandSet } from './hands'
import { Pics } from './pictures'
import { CARDS, CARD_ROWS, BONES, bonesAt, GUTTER, Kind, mouthMorph, PARTS, partOf, PICS, VERTS, shape, triangles, uvs, type Level } from './shape'
import type { Dyed } from './wardrobe'

/** What else is known about each person, one texel each, after the three texels of every bone. */
export const EXTRA = {
  /** layer of the head, fade, layer of the clothes, skin lighter or darker than pictured */ who: 0,
  /** colour the upper garment is multiplied with, pattern */ dyeA: 1,
  /** the same for the lower garment */ dyeB: 2,
  /** from the skin pictured with the clothes to that of this head; roughness of the upper garment */ skin: 3,
  /** hair, scarf or hat of the head; 1 where a hat covers it */ hair: 4,
  /** colour of the hands, pose of the right hand */ hand: 5,
  /** eyes on the picture: offset, height, metres per unit both ways */ eye: 6,
  /** pose of the left hand, lids 0 open 1 shut, where the eyes look: right, up */ face: 7,
  /** scarf, shawl or mask, and its pattern */ stole: 8,
  /** speech aperture */ mouth: 9,
} as const
export const STRIDE = BONES.length * 3 + Object.keys(EXTRA).length
const WIDE = 1024, HIGH = Math.ceil(VERTS / WIDE), FIRST = BONES.length * 3
/** Places are kept as 16 bit steps from this corner; a step is 0.035 mm. */
const LOW = [-1.15, -0.2, -1.15], SPAN = 2.3

const HANDS_HIGH = () => handSetSync!.rows
let handSetSync: HandSet | undefined

const HEAD = () => /* glsl */ `
  uniform highp usampler2D uPos; uniform highp sampler2D uBones, uNor, uWgt, uHands;
  attribute vec2 who; attribute vec4 bones; attribute float kind; attribute vec2 card; attribute vec4 photo;
  mat4 boneAt(float b) { int r = int(who.x), x = int(b) * 3; vec4 p = texelFetch(uBones, ivec2(x, r), 0), q = texelFetch(uBones, ivec2(x + 1, r), 0), s = texelFetch(uBones, ivec2(x + 2, r), 0);
    return transpose(mat4(p, q, s, vec4(0., 0., 0., 1.))); }
  ivec2 shapeAt() { return ivec2(gl_VertexID % ${WIDE}, int(who.y) * ${HIGH} + gl_VertexID / ${WIDE}); }
  /** Which side of a hand: 1 its back, -1 its palm */
  float handSide = 0.;
  /** Place, direction and openness of this point, in the person's own space */
  void figure(out vec3 at, out vec3 to, out float open) {
    if (kind == ${Kind.Hand}.) {
      int i = gl_VertexID - ${VERTS}, r = int(who.x); bool left = bones.x > ${BONES.indexOf('gripR')}.5;
      float code = texelFetch(uBones, ivec2(${FIRST} + (left ? ${EXTRA.face} : ${EXTRA.hand}), r), 0)[left ? 0 : 3];
      int a = int(code) / 16, b = int(code) % 16; float k = fract(code);
      ivec2 u = ivec2(i % ${HAND_WIDE}, i / ${HAND_WIDE}), pa = u + ivec2(0, a * ${HANDS_HIGH() * 2}), pb = u + ivec2(0, b * ${HANDS_HIGH() * 2}), n = ivec2(0, ${HANDS_HIGH()});
      vec4 p = mix(texelFetch(uHands, pa, 0), texelFetch(uHands, pb, 0), k), q = mix(texelFetch(uHands, pa + n, 0), texelFetch(uHands, pb + n, 0), k);
      mat4 m = boneAt(bones.x); at = (m * vec4(p.xyz, 1.)).xyz; to = normalize(mat3(m) * q.xyz); open = p.w; handSide = q.w; return;
    }
    // Under a hat no lock stands up.
    if (kind == ${Kind.Hair}. && texelFetch(uBones, ivec2(${FIRST + EXTRA.hair}, int(who.x)), 0).w > .5) { at = vec3(0., 1., 0.); to = vec3(0., 1., 0.); open = 1.; return; }
    ivec2 s = shapeAt(); vec4 w = texelFetch(uWgt, s, 0), n = texelFetch(uNor, s, 0); vec3 p = vec3(texelFetch(uPos, s, 0).xyz) * ${(SPAN / 65535).toExponential(8)} + vec3(${LOW.join(', ')});
    if (kind == ${Kind.Head}.) p.yz += photo.zw * texelFetch(uBones, ivec2(${FIRST + EXTRA.mouth}, int(who.x)), 0).x;
    mat4 m = boneAt(bones.x) * w.x + boneAt(bones.y) * w.y + boneAt(bones.z) * w.z + boneAt(bones.w) * w.w;
    at = (m * vec4(p, 1.)).xyz / max(w.x + w.y + w.z + w.w, .01); to = normalize(mat3(m) * (n.xyz * 2. - 1.)); open = n.w;
  }`

/** Everything on the GPU for one cast: their shapes, their pictures and three versions of the mesh. */
export class Figures {
  readonly patternOffset = FIRST + EXTRA.dyeA
  readonly near: THREE.InstancedMesh; readonly mid: THREE.InstancedMesh; readonly far: THREE.InstancedMesh
  /** Bone matrices and extras, STRIDE texels a row, one row per person in the street */
  readonly bones: Float32Array<ArrayBuffer>
  private boneTex: THREE.DataTexture
  private pos: THREE.DataTexture; private nor: THREE.DataTexture; private wgt: THREE.DataTexture; private hands: THREE.DataTexture
  private pics: Pics
  private uniforms: Record<string, { value: unknown }>

  /** Only after `prepareHands`. max: people at once; bodies: different ones; heads, clothes: pictures; scale: size of the pictures */
  constructor(readonly max: number, readonly bodies: number, heads: number, clothes: number, scale = 1) {
    const H = (handSetSync = handSet())
    this.bones = new Float32Array(STRIDE * 4 * max)
    this.boneTex = new THREE.DataTexture(this.bones, STRIDE, max, THREE.RGBAFormat, THREE.FloatType)
    this.pos = new THREE.DataTexture(new Uint16Array(WIDE * HIGH * bodies * 4), WIDE, HIGH * bodies, THREE.RGBAIntegerFormat, THREE.UnsignedShortType)
    this.pos.internalFormat = 'RGBA16UI'
    this.nor = new THREE.DataTexture(new Uint8Array(WIDE * HIGH * bodies * 4), WIDE, HIGH * bodies)
    this.wgt = new THREE.DataTexture(new Uint8Array(WIDE * HIGH * bodies * 4), WIDE, HIGH * bodies)
    this.hands = new THREE.DataTexture(H.data, HAND_WIDE, H.rows * 2 * POSES, THREE.RGBAFormat, THREE.HalfFloatType)
    this.hands.needsUpdate = true
    this.pics = new Pics(heads, clothes, scale)
    this.uniforms = { uBones: { value: this.boneTex }, uPos: { value: this.pos }, uNor: { value: this.nor }, uWgt: { value: this.wgt }, uHands: { value: this.hands }, ...this.pics.uniforms }
    // The left hand needs its own copy of the points, because it hangs on another bone.
    const total = VERTS + H.count * 2, UV = new Float32Array(total * 2), B = new Float32Array(total * 4), K = new Float32Array(total), C = new Float32Array(total * 2), F = new Float32Array(total * 4)
    UV.set(uvs())
    for (const p of PARTS) for (let i = p.at; i < p.at + p.rows * p.cols; i++) { B.set(bonesAt(p, (i - p.at) % p.cols), i * 4); K[i] = p.kind }
    const hair = PARTS.find((p) => p.kind === Kind.Hair)!
    // The hand photo attribute is free on the head. Keep ears and hair off the lip chart.
    const head = partOf('head')
    for (let r = 0; r < head.rows; r++) for (let c = 0; c < head.cols; c++) F.set(mouthMorph(r, c), (head.at + r * head.cols + c) * 4)
    for (let k = 0; k < CARDS; k++) for (let r = 0; r < CARD_ROWS; r++) for (let c = 0; c < 2; c++) C.set([c, (r / (CARD_ROWS - 1)) * 0.998 + k], (hair.at + (k * CARD_ROWS + r) * 2 + c) * 2)
    for (let i = 0; i < H.count * 2; i++) { const j = i % H.count, b = BONES.indexOf(i < H.count ? 'gripR' : 'gripL'); B.set([b, b, b, b], (VERTS + i) * 4); K[VERTS + i] = Kind.Hand; F.set(H.photo.subarray(j * 4, j * 4 + 4), (VERTS + i) * 4) }
    const ats = { uv: new THREE.BufferAttribute(UV, 2), bones: new THREE.BufferAttribute(B, 4), kind: new THREE.BufferAttribute(K, 1), card: new THREE.BufferAttribute(C, 2), photo: new THREE.BufferAttribute(F, 4), position: new THREE.BufferAttribute(new Float32Array(total * 3), 3) }
    const mat = this.material(H), depth = this.depth(H)
    const make = (level: Level) => {
      const g = new THREE.BufferGeometry(), h = H[level], index = triangles(level)
      for (const [k, a] of Object.entries(ats)) g.setAttribute(k, a)
      g.setAttribute('normal', ats.position)
      g.setAttribute('who', new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage))
      for (let i = 0; i < h.length; i += 3) index.push(VERTS + h[i], VERTS + h[i + 1], VERTS + h[i + 2])
      for (let i = 0; i < h.length; i += 3) index.push(VERTS + H.count + h[i], VERTS + H.count + h[i + 2], VERTS + H.count + h[i + 1])
      g.setIndex(index)
      const m = new THREE.InstancedMesh(g, mat, max)
      m.name = 'people-' + level
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      m.customDepthMaterial = depth
      m.renderOrder = 20 // after the ground, which is painted without looking at depth
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      m.count = 0
      return m
    }
    this.near = make('near'); this.mid = make('mid'); this.far = make('far')
  }

  private skin(s: { vertexShader: string; uniforms: Record<string, unknown> }) {
    Object.assign(s.uniforms, this.uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD().replace('gl_VertexID - ' + VERTS, `(gl_VertexID - ${VERTS}) % ${handSetSync!.count}`))
  }

  private material(_: HandSet) {
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaToCoverage: true })
    m.name = 'people'
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, env, { uHandPhoto: bodyPics.uHand })
      this.skin(s)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vAt, vCard; varying vec3 vGround, vOut, vHere; varying vec4 vPhoto; varying float vOpen; flat varying int vKind, vRow;')
        .replace('#include <beginnormal_vertex>', 'vec3 fAt, objectNormal; float fOpen; figure(fAt, objectNormal, fOpen);')
        .replace('#include <begin_vertex>', `vec3 transformed = fAt; vOpen = fOpen;
          mat4 here = modelMatrix * instanceMatrix; vGround = (here * vec4(transformed, 1.)).xyz; vOut = mat3(here) * objectNormal; vHere = fAt;
          vAt = uv; vCard = kind == ${Kind.Hand}. ? vec2(handSide, 0.) : card; vPhoto = photo; vKind = int(kind + .5); vRow = int(who.x);`)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${LAMP_GLSL}\n${FRAG}`)
        .replace('#include <color_fragment>', COLOR)
        .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${LIGHT}`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vGround, normalize(vOut) * faceDirection) * BRDF_Lambert(material.diffuseColor);')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= pOpen; reflectedLight.indirectSpecular *= pOpen * pOpen * pGloss; reflectedLight.directDiffuse *= mix(1., pOpen, .45);')
        .replace('#include <emissivemap_fragment>', '')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pRough;')
        .replace('#include <normal_fragment_maps>', NORMAL)
    }
    m.customProgramCacheKey = () => 'people'
    return m
  }
  private depth(_: HandSet) {
    const m = new THREE.MeshDepthMaterial()
    m.onBeforeCompile = (s) => {
      this.skin(s)
      // Locks of hair are too fine for the shadow map; the head below them casts the shadow.
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed, fTo; float fOpen; figure(transformed, fTo, fOpen); if (kind == ${Kind.Hair}.) transformed = vec3(0.);`)
    }
    m.customProgramCacheKey = () => 'people-depth'
    return m
  }

  /** Put a body into a place of the table. */
  setBody(l: number, b: Dyed) {
    const s = shape(b), P = this.pos.image.data as Uint16Array, N = this.nor.image.data as Uint8Array, W = this.wgt.image.data as Uint8Array, from = l * WIDE * HIGH
    for (let i = 0; i < VERTS; i++) {
      const o = (from + i) * 4
      for (let k = 0; k < 3; k++) { P[o + k] = Math.round(((s.position[i * 3 + k] - LOW[k]) / SPAN) * 65535); N[o + k] = Math.round((s.normal[i * 3 + k] * 0.5 + 0.5) * 255) }
      N[o + 3] = Math.round(s.open[i] * 255)
      for (let k = 0; k < 4; k++) W[o + k] = Math.round(s.weight[i * 4 + k] * 255)
    }
    this.pos.needsUpdate = this.nor.needsUpdate = this.wgt.needsUpdate = true
  }
  /** Paint pictures into their layers. */
  async load(gl: THREE.WebGLRenderer, heads: string[], clothes: string[], wanted = () => true) { await this.pics.load(gl, heads, clothes, image, wanted) }

  /** Send this frame's bones and placements. */
  flush() {
    this.boneTex.needsUpdate = true
    for (const m of [this.near, this.mid, this.far]) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.who.needsUpdate = true; m.visible = m.count > 0 }
  }
  /** Bytes on the graphics card, pictures with their smaller copies. */
  get bytes() { return this.pics.bytes + WIDE * HIGH * this.bodies * 16 + this.bones.byteLength + (this.hands.image.data as Uint16Array).byteLength }
  dispose() { for (const m of [this.near, this.mid, this.far]) { m.geometry.dispose(); m.dispose() } this.near.customDepthMaterial?.dispose(); (this.near.material as THREE.Material).dispose(); for (const t of [this.boneTex, this.pos, this.nor, this.wgt, this.hands]) t.dispose(); this.pics.dispose() }
}

const FRAG = /* glsl */ `
  uniform highp sampler2D uBones; uniform highp sampler2DArray uHeadY, uHeadC, uClothY, uClothC, uHandPhoto;
  varying vec2 vAt, vCard; varying vec3 vGround, vOut, vHere; varying vec4 vPhoto; varying float vOpen; flat varying int vKind, vRow;
  /** Set once per pixel: roughness, openness to the sky, share of skin, relief height scale, wetness of the eye, where to read the picture */
  float pRough, pOpen, pSkin, pAmp, pWet, pGloss; vec2 pAt, pEye; float pLayer;
  vec4 about(int k) { return texelFetch(uBones, ivec2(${FIRST} + k, vRow), 0); }
  vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
  /** Brightness is kept in full size, colour in half */
  vec3 unmix(float y, vec2 c) { c = (c - .50196) * 2.; float t = y - c.y * .5, g = c.y + t, b = t - c.x * .5; return lin(clamp(vec3(b + c.x, g, b), 0., 1.)); }
  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + 1.), f.x), f.y); }
  /** Stripe of width w (share of a period) round 0, softened by the size of a pixel */
  float band(float x, float w) { float d = abs(fract(x + .5) - .5), e = fwidth(x) * .75 + .02; return (1. - smoothstep(w * .5 - e, w * .5 + e, d)) * (1. - smoothstep(.35, .9, fwidth(x))) + w * smoothstep(.35, .9, fwidth(x)); }
  /** Woven and printed patterns, multiplied onto cloth. p in metres. Whole part: which one, fraction: its size. */
  vec3 pattern(float id, vec2 p) {
    int n = int(id); float s = mix(.6, 1.5, fract(id)); if (n == 0) return vec3(1.);
    p /= s;
    if (n == 1) return vec3(mix(1., .62, band(p.x / .016, .3)));                                                     // narrow stripes
    if (n == 2) { float a = band(p.x / .022, .5), b = band(p.y / .022, .5); return vec3(1. - .3 * a - .3 * b); }         // gingham
    if (n == 3) { float a = band(p.x / .075, .42), b = band(p.y / .075, .42), c = band(p.x / .075 + .5, .05), d = band(p.y / .075 + .5, .05); return mix(vec3(1.), vec3(.28, .26, .3), (a + b) * .45) + vec3(.55, .5, .38) * max(c, d); } // plaid
    if (n == 4) return vec3(mix(1., .35, band(p.y / .034, .5)));                                                     // sailor stripes
    if (n == 5) { vec2 q = p / .055; q.x += .5 * mod(floor(q.y), 2.); vec2 i = floor(q), f = fract(q) - .5; float a = atan(f.y, f.x), r = length(f) * (1.35 - .35 * cos(a * 5. + hash2(i) * 6.)); float e = fwidth(q.x) + .02; return mix(vec3(1.), vec3(2.6, 2.4, 1.9), (1. - smoothstep(.26 - e, .26 + e, r)) * smoothstep(.07 - e, .07 + e, length(f)) * (1. - smoothstep(.5, 1.5, e * 8.))); } // printed flowers
    if (n == 6) { vec2 q = p / .028; q.x += .5 * mod(floor(q.y), 2.); float e = fwidth(q.x) + .04; return mix(vec3(1.), vec3(2.4), 1. - smoothstep(.16 - e, .16 + e, length(fract(q) - .5))); } // dots
    if (n == 7) return vec3(.82 + .36 * soft(p * 420.) * (1. - smoothstep(.3, 1., fwidth(p.x) * 420.)) + .18 * smoothstep(.3, 1., fwidth(p.x) * 420.)); // melange
    if (n == 8) { float a = .5 + .5 * sin(p.x * 900.), b = .5 + .5 * sin(p.y * 640. + abs(sin(p.x * 450.)) * 3.); return vec3(1. - .28 * a * b * (1. - smoothstep(.4, 1.6, fwidth(p.x) * 900.))); } // knit
    if (n == 9) { float y = p.y / .11; return mix(vec3(1.), vec3(1.9, 1.5, .7), band(y, .1) + .6 * band(y + .13, .04)); } // borders
    return vec3(1.);
  }
  vec3 headPic(vec2 at, out vec4 c) { c = texture(uHeadC, vec3(at, pLayer)); return unmix(texture(uHeadY, vec3(at, pLayer)).r, c.xy); }
  vec3 clothPic(vec2 at, out vec4 c) { c = texture(uClothC, vec3(at, pLayer)); return unmix(texture(uClothY, vec3(at, pLayer)).r, c.xy); }`

const COLOR = /* glsl */ `
  pRough = .9; pOpen = vOpen; pSkin = 0.; pAmp = 0.; pWet = 0.; pGloss = .5; pAt = vAt; pEye = vec2(0.);
  vec4 aWho = about(${EXTRA.who});
  // Fade in and out grain by grain, so nobody pops into view.
  if (aWho.y < .999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) > aWho.y) discard;
  float cover = 1.;
  if (vKind == ${Kind.Head} || vKind == ${Kind.Hair}) {
    pLayer = aWho.x; vec4 c;
    if (vKind == ${Kind.Hair}) {
      // One lock: a dozen strands of their own length, thinning towards the tip. The colour is that of the picture at the root.
      float k = floor(vCard.y), t = fract(vCard.y);
      float n = 11., s = vCard.x * n, i = floor(s), h1 = hash(i + k * 13.), h2 = hash(i * 3.1 + k * 7.);
      float wide = mix(.95, .25, t * t), end = .55 + .5 * h1, d = abs(fract(s) - .5 + (h2 - .5) * .3) * 2.;
      cover = (1. - smoothstep(wide - .35, wide + .35, d)) * (1. - smoothstep(end - .25, end, t)) * smoothstep(0., .06, vCard.x) * (1. - smoothstep(.94, 1., vCard.x));
      diffuseColor.rgb = headPic(pAt + vec2((s / n - .5) * .02, t * .012), c) * (.84 + .34 * h1);
      vec3 dye = about(${EXTRA.hair}).rgb; diffuseColor.rgb *= dye / (1. + max(0., max(dye.r, max(dye.g, dye.b)) - 1.) * dot(diffuseColor.rgb, vec3(.3, .6, .1)) * 2.2);
      pRough = .7; pGloss = .4; pOpen *= .85 + .15 * h2;
    } else {
      vec4 e = about(${EXTRA.eye}), f = about(${EXTRA.face}), h = about(${EXTRA.hair});
      vec2 q = vec2((abs(vAt.x - .5) - e.x) * e.z, (e.y - vAt.y) * e.w); float side = sign(vAt.x - .5);
      if (vAt.y < .84 && dot(q, q) < .0009) {
        // Eyeball between the lids: it turns with the gaze, the lids close over it, and it is wet.
        float w = q.x / .0145, up = .0052 * (1. - w * w), low = -.0042 * (1. - w * w), lid = mix(up, low, f.y);
        float in0 = smoothstep(-.0012, .0008, up - q.y) * smoothstep(-.0012, .0008, q.y - low) * step(abs(w), 1.);
        pAt -= vec2(side * f.z * side, -f.w) / e.zw * vec2(.0032, .0022) * in0 * (1. - f.y);
        if (f.y > .02 && in0 > 0. && q.y > lid) pAt.y = vAt.y - (.0045 + (up - q.y) * .35) / e.w;
        else pWet = in0;
        pEye = q;
      }
      // The seam stretches as the jaw drops. Pull the photographed lips back
      // to the rim and shade the newly exposed area in the same grid space.
      float speech = about(${EXTRA.mouth}).x, cavity = 0.; vec3 inside = vec3(0.);
      if (speech > 0. && vAt.y < .84) {
        float x = vPhoto.x / 6., y = vPhoto.y, span = max(0., 1. - x * x);
        float gap = .69 * speech * span, edge = clamp(.55 * fwidth(y), .06, 1.);
        cavity = (1. - smoothstep(gap - edge, gap + edge, abs(y))) * smoothstep(0., edge, gap);
        pAt.y -= sign(y) * min(abs(y), gap * .8) * (1. - smoothstep(.7, 2.7, abs(y))) * ${(partOf('head').chart[3] - 2 * GUTTER) / ((partOf('head').rows - 1) * PICS.head[1])};
        float depth = y / max(.05, gap);
        float teeth = (1. - smoothstep(-.72, -.47, depth)) * smoothstep(.25, .75, gap) * span;
        inside = mix(vec3(.015, .003, .005), vec3(.14, .025, .032), smoothstep(.32, .95, depth) * span);
        inside = mix(inside, vec3(.52, .45, .37), teeth);
      }
      diffuseColor.rgb = headPic(pAt, c);
      float hairy = 1. - smoothstep(.12, .36, c.z);
      if (pWet > 0. && f.y > .02) diffuseColor.rgb *= mix(.6, 1., smoothstep(0., .0025, mix(.0052, -.0042, f.y) * (1. - pow(q.x / .0145, 2.)) - q.y));
      if (vAt.y < .845 || vAt.x > .13) {
        // Fair hair out of a dark picture: the shine must not go up with the rest.
        float most = max(h.r, max(h.g, h.b)), l = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb *= mix(vec3(1.), h.rgb / (1. + max(0., most - 1.) * l * 2.2), hairy);
      }
      pSkin = smoothstep(.2, .42, c.z) * (1. - pWet);
      diffuseColor.rgb *= mix(vec3(1.), pow(vec3(1. + aWho.w), vec3(.8, 1., 1.15)), pSkin);
      pRough = mix(.7, mix(.5, .46, soft(vAt * 90.)), pSkin); pRough = mix(pRough, .12, pWet); pGloss = mix(.4, 1., max(pSkin, pWet));
      pAmp = mix(.0022, .0009, pSkin) * (1. - pWet);
      diffuseColor.rgb = mix(diffuseColor.rgb, inside, cavity);
      pSkin *= 1. - cavity; pAmp *= 1. - cavity; pGloss *= 1. - cavity; pOpen *= 1. - .45 * cavity;
    }
  } else if (vKind == ${Kind.Cloth} || vKind == ${Kind.Shoe}) {
    pLayer = aWho.z; vec4 c; diffuseColor.rgb = clothPic(vAt, c);
    vec4 a = about(${EXTRA.dyeA}), b = about(${EXTRA.dyeB}), sk = about(${EXTRA.skin});
    float up = smoothstep(.56, .9, c.z), low = smoothstep(.44, .1, c.z); vec2 p = vAt * vec2(1.7, 1.06);
    diffuseColor.rgb *= mix(vec3(1.), a.rgb * pattern(a.w, p), up) * mix(vec3(1.), b.rgb * pattern(b.w, p), low);
    diffuseColor.rgb *= mix(vec3(1.), sk.rgb, c.w);
    pSkin = c.w; pRough = mix(mix(.92, sk.w, up), .5, pSkin); pAmp = mix(.0042, .001, pSkin); pGloss = mix(.5, 1., pSkin);
    if (vKind == ${Kind.Shoe}) { pRough = mix(.55, .5, pSkin); pAmp = .0026; pGloss = 1.; }
  } else if (vKind == ${Kind.Hand}) {
    // Light and dark of a pictured hand on the colour of this person's skin.
    float palmar = smoothstep(.15, -.3, vCard.x);
    vec3 back = textureGrad(uHandPhoto, vec3(vPhoto.xy, 0.), dFdx(vPhoto.xy), dFdy(vPhoto.xy)).rgb / vec3(.5866, .2573, .144), inner = textureGrad(uHandPhoto, vec3(vPhoto.zw, 1.), dFdx(vPhoto.zw), dFdy(vPhoto.zw)).rgb / vec3(.6601, .2894, .1788);
    vec3 shot = mix(back, inner * 1.05, palmar); if (dot(shot, vec3(1.)) < .05) shot = vec3(1.);
    diffuseColor.rgb = about(${EXTRA.hand}).rgb * mix(vec3(1.), shot, .85); pSkin = 1.; pRough = .5; pGloss = 1.;
  } else if (vKind == ${Kind.Phone}) { diffuseColor.rgb = vec3(.012); pRough = .18; pGloss = 1.; }
  else {
    vec4 s = about(${EXTRA.stole}); vec2 p = vAt * (vKind == ${Kind.Mask} ? vec2(.14, .1) : vec2(.36, 1.5));
    diffuseColor.rgb = s.rgb * pattern(s.w, p) * (.86 + .22 * soft(p * vec2(60., 14.)));
    if (vKind == ${Kind.Mask}) diffuseColor.rgb = s.rgb * (.93 + .07 * sin(vAt.y * 25.));
    pRough = .95;
  }
  diffuseColor.a = cover;
  if (cover < .08) discard;`

/** Folds, seams and strands: darker in the picture means deeper. Read a whole texel apart, or a pixel where that is more. */
const NORMAL = /* glsl */ `#include <normal_fragment_maps>
  // A lock is lit like the head it lies on, whichever way it is seen.
  if (vKind == ${Kind.Hair}) normal = normalize(vNormal);
  if (pAmp > 0. && vKind != ${Kind.Hair}) {
    vec2 size = vKind == ${Kind.Head} ? vec2(${PICS.head.join(', ')}) : vec2(${PICS.cloth.join(', ')}), dx = dFdx(vAt), dy = dFdy(vAt);
    float gx = max(1., 1.6 / max(length(dx * size), 1e-4)), gy = max(1., 1.6 / max(length(dy * size), 1e-4)); dx *= gx; dy *= gy;
    vec3 a = vec3(pAt + dx, pLayer), b = vec3(pAt - dx, pLayer), c = vec3(pAt + dy, pLayer), d = vec3(pAt - dy, pLayer);
    vec2 dh = vKind == ${Kind.Head} ? vec2(texture(uHeadY, a).r - texture(uHeadY, b).r, texture(uHeadY, c).r - texture(uHeadY, d).r) : vec2(texture(uClothY, a).r - texture(uClothY, b).r, texture(uClothY, c).r - texture(uClothY, d).r);
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); dh *= pAmp * .5 / vec2(gx, gy);
    // Hard edges between colours are not cliffs.
    dh = clamp(dh, -.5 * vec2(length(sx), length(sy)), .5 * vec2(length(sx), length(sy)));
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
    normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
  }
  if (pWet > 0.) {
    // The cornea bulges out of the eyeball.
    vec2 q = vec2(pEye.x * sign(vAt.x - .5), pEye.y) * 30.; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec2 u = dFdx(vAt), v = dFdy(vAt);
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx), T = r1 * u.x + r2 * v.x, B = -(r1 * u.y + r2 * v.y);
    normal = normalize(normal + (normalize(T) * q.x + normalize(B) * q.y) * .8 * pWet);
  }`

/** Light that enters skin comes out a little further on, red the furthest: a soft, warm edge to every shadow. Cloth has a faint fuzz. */
const LIGHT = /* glsl */ `
  void RE_Direct_People(const in IncidentLight l, const in vec3 p, const in vec3 N, const in vec3 V, const in vec3 cc, const in PhysicalMaterial m, inout ReflectedLight r) {
    float nl = dot(N, l.direction);
    vec3 wrap = pSkin * vec3(.34, .15, .09), d = clamp((vec3(nl) + wrap) / (1. + wrap), 0., 1.);
    r.directDiffuse += pow(d, 1. + wrap * 1.3) * l.color * BRDF_Lambert(m.diffuseContribution);
    r.directSpecular += pGloss * saturate(nl) * l.color * BRDF_GGX(l.direction, V, N, m);
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_People`
