// Bare skin, the pictures of everything the body wears, and the looks that can be picked. Fabric and gear are in fabric.ts.
import * as THREE from 'three'
import meta from '../textures/body.json'
import { Stack, image, type Meta, type SurfaceMeta } from '../textures/load'

const M = meta as unknown as Meta
const urls = import.meta.glob('../textures/body/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>
const url = (n: string) => urls[`../textures/body/${n}.webp`]
/** Repeating fabrics by layer; `folds` is the shape of worn cloth rather than a weave. */
export const FABRICS = ['jersey', 'lycra', 'sock', 'grip', 'tyre', 'folds'] as const
export type Fabric = (typeof FABRICS)[number]
export const fabric = (n: Fabric) => FABRICS.indexOf(n)
const FEEL: Record<Fabric, number> = { jersey: 0.55, lycra: 0.5, sock: 1.1, grip: 0.7, tyre: 1, folds: 6 }

/** Dyes a vertex can ask for by number. */
export const DYE = { main: 0, dark: 1, sock: 2, trim: 3, paint: 4, decal: 5, shoe: 6, tape: 7 } as const

export const LOOKS = {
  skin: [
    { name: 'Tan', tone: 0xb07b57, palm: 0xc08a6c }, { name: 'Fair', tone: 0xdba888, palm: 0xe0a98f }, { name: 'Light', tone: 0xc98f6a, palm: 0xd29b7c },
    { name: 'Olive', tone: 0x9a6b46, palm: 0xb4805e }, { name: 'Brown', tone: 0x744a30, palm: 0xa87458 }, { name: 'Deep', tone: 0x452b1e, palm: 0x8e604a },
  ],
  kit: [
    { name: 'Sunflower', main: 0xf2b632, dark: 0x22304a, sock: 0xe9e7df, trim: 0xf4f1e6, paint: 0x1c4a8c, decal: 0xf2b632, shoe: 0xd8512f, tape: 0x24272a },
    { name: 'Harbour', main: 0x2f6f9f, dark: 0x16191e, sock: 0xe9e7df, trim: 0xe8eef2, paint: 0xe4e2da, decal: 0x2f6f9f, shoe: 0x3a6ea8, tape: 0x1b1d20 },
    { name: 'Brick', main: 0xb5382c, dark: 0x1d1f24, sock: 0x25282d, trim: 0xf0e9dc, paint: 0x23262b, decal: 0xb5382c, shoe: 0xc8382a, tape: 0x1b1d20 },
    { name: 'Moss', main: 0x5d7f52, dark: 0x262b2a, sock: 0xd9d5c5, trim: 0xe6d9a8, paint: 0x2f5a45, decal: 0xe6d9a8, shoe: 0xc7d052, tape: 0x6a4a33 },
    { name: 'Chalk', main: 0xe6e4dd, dark: 0x2b2d31, sock: 0xe9e7df, trim: 0xd8512f, paint: 0x8d1f1b, decal: 0xe6e4dd, shoe: 0xe07a3c, tape: 0xdedbd2 },
    { name: 'Ink', main: 0x24262c, dark: 0x15161a, sock: 0x1c1d20, trim: 0x59c2b0, paint: 0x16181c, decal: 0x59c2b0, shoe: 0x4fb0a0, tape: 0x1b1d20 },
  ],
} as const
export const look = {
  uTone: { value: new THREE.Color() }, uPalm: { value: new THREE.Color() }, uDeep: { value: 0 },
  uDye: { value: Object.keys(DYE).map(() => new THREE.Color()) },
}
/** Choose a skin tone and a kit by their place in LOOKS. Takes effect at once, for the runner and the rider. */
export function setLook({ skin, kit }: { skin?: number; kit?: number }) {
  if (skin !== undefined) {
    const s = LOOKS.skin[skin] ?? LOOKS.skin[0]
    look.uTone.value.set(s.tone); look.uPalm.value.set(s.palm)
    look.uDeep.value = 1 - look.uTone.value.r * 1.6 // darker skin scatters less red light at the edge of a shadow
  }
  if (kit !== undefined) { const k = LOOKS.kit[kit] ?? LOOKS.kit[0]; for (const [n, i] of Object.entries(DYE)) look.uDye.value[i].set(k[n as keyof typeof DYE]) }
}
setLook({ skin: 0, kit: 0 })

/* ------------------------------------------------------------ pictures */

export const pics = {
  uVein: { value: null as THREE.Texture | null }, uSkin: { value: null as THREE.Texture | null }, uSkinN: { value: null as THREE.Texture | null }, uHand: { value: null as THREE.Texture | null }, uHandN: { value: null as THREE.Texture | null },
  uFab: { value: null as THREE.Texture | null }, uFabN: { value: null as THREE.Texture | null }, uShoe: { value: null as THREE.Texture | null }, uShoeN: { value: null as THREE.Texture | null },
  /** 1/metres and 1/average brightness of each fabric */
  uFabM: { value: FABRICS.map((n) => { const s = M[n] as SurfaceMeta; return new THREE.Vector4(1 / s.m[0], 1 / s.m[1], 1 / s.mean[1], 0) }) },
}
const tile = M.skin as SurfaceMeta
export const SHOE_PICS = ['run-top', 'run-out', 'run-in', 'run-rear', 'ride-top', 'ride-out', 'ride-in', 'ride-rear'] as const

/** The studio cast uses the same full-resolution hand photographs as the
 * first-person rig, with its own surface detail and wardrobe shaders. */
export async function loadHandPhotos(gl: THREE.WebGLRenderer) {
  if (pics.uHand.value) return
  const hands = await Promise.all(['hand-back', 'hand-palm'].map(n => image(url(n))))
  const stack = new Stack(1254, hands.length, { repeat: false })
  stack.fill(gl, hands.map((img, layer) => ({ layer, img })))
  pics.uHand.value = stack.color.texture
}

/** Decode and upload every picture of the body. Call once, before the first frame that shows it. */
export async function loadBody(gl: THREE.WebGLRenderer) {
  if (pics.uSkin.value) return
  pics.uVein.value = veins()
  const get = (n: readonly string[]) => Promise.all(n.map((k) => image(url(k))))
  const [skin, hands, fabrics, shoes] = await Promise.all([get(['skin']), get(['hand-back', 'hand-palm']), get(FABRICS), get(SHOE_PICS)])
  const fill = (size: number, imgs: HTMLImageElement[], bump: (i: number) => number, repeat: boolean) => { const s = new Stack(size, imgs.length, { bumps: true, repeat }); s.fill(gl, imgs.map((img, layer) => ({ layer, img, bump: bump(layer) }))); return [s.color.texture, s.bumps!.texture] }
  ;[pics.uSkin.value, pics.uSkinN.value] = fill(1024, skin, () => 1.1, true)
  ;[pics.uHand.value, pics.uHandN.value] = fill(1254, hands, () => 1.5, false)
  ;[pics.uFab.value, pics.uFabN.value] = fill(512, fabrics, (i) => FEEL[FABRICS[i]], true)
  ;[pics.uShoe.value, pics.uShoeN.value] = fill(640, shoes, () => 0.9, false)
}

/** Veins of the arm drawn on the unrolled limb: across = angle, down = shoulder to wrist. Height in red. */
function veins() {
  const N = 512, cv = document.createElement('canvas'), at = (a: number, t: number): [number, number] => [((((a % 360) + 360) % 360) / 360) * N, ((t + 160) / 420) * N]
  cv.width = cv.height = N
  const x = cv.getContext('2d')!
  x.fillStyle = '#000'; x.fillRect(0, 0, N, N)
  x.lineCap = x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter'
  // Angle in degrees (0 outer side, 90 thumb side at the wrist), millimetres from the elbow, width.
  const runs: [number, [number, number][]][] = [
    [1, [[66, 262], [60, 225], [44, 190], [38, 150], [47, 110], [58, 66], [66, 20], [58, -30], [48, -90], [44, -150]]],
    [0.8, [[8, 262], [14, 226], [6, 196], [20, 168], [38, 150]]], [0.6, [[-20, 262], [-14, 230], [6, 196]]],
    [0.9, [[206, 262], [196, 215], [178, 170], [168, 120], [150, 70], [126, 24], [140, -20], [158, -80], [164, -150]]],
    [0.6, [[158, 250], [150, 205], [160, 160], [168, 120]]], [0.55, [[-52, 236], [-60, 180], [-44, 130], [-20, 96], [14, 78], [47, 110]]],
  ]
  for (const [w, pts] of runs) for (let k = 7; k > 0; k--) {
    x.strokeStyle = `rgba(255,255,255,${0.16})`; x.lineWidth = w * k * 2.1
    for (const shift of [-N, 0, N]) {
      x.beginPath()
      let last = 0
      pts.forEach(([a, t], i) => {
        let [px, py] = at(a, t)
        if (i) px += Math.round((last - px) / N) * N
        last = px
        // A slight wander, veins never run straight.
        px += Math.sin(t * 0.09 + a) * 3
        if (i) x.lineTo(px + shift, py); else x.moveTo(px + shift, py)
      })
      x.stroke()
    }
  }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

/* ------------------------------------------------------------ shaders */

type Shader = Parameters<THREE.Material['onBeforeCompile']>[0]
/** Extend a stock material. `vert` runs after the position is known, the others replace the matching stock steps. */
export function extend<T extends THREE.MeshStandardMaterial>(m: T, key: string, o: { uniforms: Record<string, { value: unknown }>; decl: string; vertDecl: string; vert: string; frag: string; color: string; rough?: string; metal?: string; normal?: string; glow?: string; light?: string; after?: (s: Shader) => void }) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, o.uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${o.vertDecl}\n${o.decl}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vert}`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nprecision highp sampler2DArray;\n${o.decl}\n${BEND}\n${o.frag}`)
      .replace('#include <color_fragment>', o.color)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = ${o.rough ?? 'roughness'};`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = ${o.metal ?? 'metalness'};`)
      .replace('#include <normal_fragment_maps>', o.normal ?? '')
      .replace('#include <emissivemap_fragment>', o.glow ?? '')
    if (o.light) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>\n${o.light}`)
    o.after?.(s)
  }
  m.customProgramCacheKey = () => key
  return m
}
/** Bend a view-space normal by a slope given along the directions in which p.x and p.y grow. */
const BEND = /* glsl */ `
  vec3 bendBy(vec3 N, vec3 at, vec2 p, vec2 s) {
    vec3 q0 = dFdx(at), q1 = dFdy(at); vec2 a0 = dFdx(p), a1 = dFdy(p);
    vec3 a = cross(q1, N), b = cross(N, q0), T = a * a0.x + b * a1.x, B = a * a0.y + b * a1.y;
    float d = max(dot(T, T), dot(B, B));
    return d < 1e-20 ? N : normalize(N + (T * s.x + B * s.y) * inversesqrt(d));
  }`

/** Skin and cloth cast their shadow from a little below the surface, so that light can creep round into the shade. */
export function sunken(depth: number) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed -= normal * ${depth.toFixed(4)};`)
  }
  m.customProgramCacheKey = () => 'sunken' + depth
  return m
}

/** Effort of the moment, 0..1: a long run makes the skin shine. */
export const sweat = { value: 0 }

export const skinMaterial = extend(new THREE.MeshStandardMaterial({ roughness: 0.55 }), 'body-skin', {
  uniforms: { uTone: look.uTone, uPalm: look.uPalm, uDeep: look.uDeep, uSkin: pics.uSkin, uSkinN: pics.uSkinN, uHand: pics.uHand, uHandN: pics.uHandN, uVein: pics.uVein, uSweat: sweat },
  // look: picture, nail, redness, openness
  vertDecl: 'attribute vec4 photo, look;',
  decl: 'varying vec4 vPhoto, vLook; varying vec3 vB, vBn;',
  vert: 'vPhoto = photo; vLook = look; vB = position; vBn = normal;',
  frag: /* glsl */ `
    uniform sampler2DArray uSkin, uSkinN, uHand, uHandN; uniform sampler2D uVein; uniform vec3 uTone, uPalm; uniform float uDeep, uSweat;
    vec3 skinSmooth; float skinWet; vec2 skinSide;
    const vec2 TILE = vec2(${(1 / tile.m[0]).toFixed(3)}, ${(1 / tile.m[1]).toFixed(3)});
    const vec3 TILE_MEAN = vec3(${tile.mean.join(', ')}), BACK_MEAN = vec3(.5866, .2573, .144), PALM_MEAN = vec3(.6601, .2894, .1788);
    vec4 skinBump(vec2 p) { vec4 b = texture(uSkinN, vec3(p * TILE, 0.)); b.xy = b.xy * 2. - 1.; return b; }
    vec4 handBump(vec2 p, float l) { vec4 b = texture(uHandN, vec3(p, l)); b.xy = b.xy * 2. - 1.; return b; }`,
  color: /* glsl */ `
    vec3 bn = normalize(vBn);
    skinSide = pow(abs(bn.xy) + 1e-3, vec2(5.)); skinSide /= skinSide.x + skinSide.y;
    vec2 pa = vB.zy, pb = vB.zx + .031;
    vec3 pore = texture(uSkin, vec3(pa * TILE, 0.)).rgb * skinSide.x + texture(uSkin, vec3(pb * TILE, 0.)).rgb * skinSide.y;
    vec3 broad = textureLod(uSkin, vec3(pa.yx * TILE * .21 + .3, 0.), 3.).rgb * skinSide.x + textureLod(uSkin, vec3(pb.yx * TILE * .21, 0.), 3.).rgb * skinSide.y;
    vec3 tone = uTone * (pore / TILE_MEAN) * mix(vec3(1.), broad / TILE_MEAN, .8);
    float palmar = smoothstep(.12, -.3, bn.y), side = smoothstep(.06, .5, abs(bn.y)) * vLook.x;
    vec4 back = texture(uHand, vec3(vPhoto.xy, 0.)), inner = texture(uHand, vec3(vPhoto.zw, 1.));
    float taut = max(-vLook.z, 0.);
    back.rgb = mix(back.rgb, mix(textureLod(uHand, vec3(vPhoto.xy, 0.), 5.).rgb, BACK_MEAN, .45), taut * .62);
    back.rgb /= BACK_MEAN; inner.rgb /= PALM_MEAN;
    // Where the shape is wider than its picture there is only skin tile.
    side *= smoothstep(.75, 1., mix(back.a, inner.a, palmar));
    // Dark skin is paler in the palm and on the nails.
    // The inside of the wrist belongs to the arm, not to the palm.
    vec3 shot = mix(uTone * back.rgb, mix(uPalm * inner.rgb, uTone * inner.rgb * PALM_MEAN / BACK_MEAN, smoothstep(-.02, .004, vB.z)), palmar);
    shot = mix(shot, mix(uTone, vec3(.6, .36, .28), .45) * mix(vec3(1.), back.rgb, .75), vLook.y);
    tone = mix(tone * mix(vec3(1.), uPalm / uTone, .5 * palmar * vLook.x * smoothstep(0., -.03, vB.z)), shot, max(side, vLook.y));
    // Arms carry their unrolled place where hands carry the picture.
    float arm = step(1.5, vPhoto.z), vein = 0.; vec2 vp = vec2(vPhoto.x, 1. - vPhoto.y);
    if (arm > .5) { vein = texture(uVein, vp).r * vPhoto.w; tone *= mix(vec3(1.), vec3(.86, .95, 1.03), vein * .55); }
    tone *= mix(vec3(1.), vec3(1.1, .84, .8), max(vLook.z, 0.));
    diffuseColor.rgb = tone * mix(vec3(.62, .36, .3), vec3(1.), vLook.w);`,
  rough: /* glsl */ `mix(.56, .47, abs(vLook.z));
    {
      float blot = texture(uSkinN, vec3(vB.zy * 9., 0.)).z;
      skinWet = uSweat * smoothstep(.3, .75, blot + .2);
      roughnessFactor -= skinWet * .2;
      roughnessFactor = mix(roughnessFactor, .6, palmar * vLook.x);
      roughnessFactor = mix(roughnessFactor, .24, vLook.y);
    }`,
  normal: /* glsl */ `
    skinSmooth = normal;
    {
      vec3 at = -vViewPosition;
      vec4 ba = skinBump(pa), bb = skinBump(pb);
      float tiny = (1. - side) * (1. - vLook.y);
      normal = bendBy(normal, at, pa, ba.xy * skinSide.x * .55 * tiny);
      normal = bendBy(normal, at, pb, bb.xy * skinSide.y * .55 * tiny);
      if (arm > .5) { vec2 e = vec2(1.5 / 512., 0.); normal = bendBy(normal, at, vPhoto.xy, vPhoto.w * .4 * vec2(texture(uVein, vp - e.xy).r - texture(uVein, vp + e.xy).r, texture(uVein, vp + e.yx).r - texture(uVein, vp - e.yx).r)); }
      vec4 hb = handBump(vPhoto.xy, 0.), hp = handBump(vPhoto.zw, 1.);
      normal = bendBy(normal, at, vPhoto.xy, hb.xy * side * (1. - palmar) * .8 * (1. - vLook.y * .7) * (1. - taut * .45));
      normal = bendBy(normal, at, vPhoto.zw, hp.xy * side * palmar * .8);
      roughnessFactor = clamp(roughnessFactor + (mix(ba.w * skinSide.x + bb.w * skinSide.y, mix(hb.w, hp.w, palmar), side) - .15) * .25 * (1. - vLook.y), .2, .9);
    }`,
  light: /* glsl */ `
    // Light that enters skin comes out a few millimetres further on, red the furthest: a soft, warm edge to every shadow.
    void RE_Direct_Skin(const in IncidentLight l, const in vec3 p, const in vec3 N, const in vec3 V, const in vec3 cc, const in PhysicalMaterial m, inout ReflectedLight r) {
      vec3 wrap = mix(vec3(.38, .17, .1), vec3(.2, .11, .08), uDeep), slopeOf = mix(vec3(.3, .62, .8), vec3(1.), .15);
      vec3 nl = mix(vec3(dot(skinSmooth, l.direction)), vec3(dot(N, l.direction)), slopeOf);
      vec3 d = clamp((nl + wrap) / (1. + wrap), 0., 1.);
      r.directDiffuse += pow(d, 1. + wrap * 1.4) * l.color * BRDF_Lambert(m.diffuseContribution);
      float s = saturate(dot(N, l.direction));
      // A dull lobe for the skin itself and a sharp one for the film of oil or sweat on it.
      PhysicalMaterial oil = m; oil.roughness = mix(.36, .2, skinWet);
      vec3 spec = BRDF_GGX(l.direction, V, N, m) * .75 + BRDF_GGX(l.direction, V, N, oil) * mix(.22, .75, skinWet);
      r.directSpecular += s * l.color * spec;
    }
    #undef RE_Direct
    #define RE_Direct RE_Direct_Skin`,
})
export const skinShadow = sunken(0.003)
