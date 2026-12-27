import * as THREE from 'three'
import { cell, leaf } from './trees/pictures'
import { BREEZE } from './trees/wind'
import { env } from '../world/materials'

/** Average colour of the lawn: set it to the colour of the ground the blades stand on. */
export const uLawn = { value: new THREE.Color(0x5f7d3a) }
/** The same for rough grass and farmland, and for what grows between the trees of a wood */
export const uMeadow = { value: new THREE.Color(0x7b8149) }, uWood = { value: new THREE.Color(0x57602f) }
/**
 * What grows at a point: nothing, a lawn, a meadow (long, mixed, partly dry) or the floor of a wood (ferns and thin tufts,
 * with the fallen leaves showing between them). `true` means a lawn.
 */
export type Soil = 0 | 1 | 2 | 3
type SoilAt = (x: number, z: number) => Soil | boolean

/** What an instance can show. The first four are strips of lawn, coloured by uLawn; flowers keep their own colours. */
const KINDS = ['lawn-1', 'lawn-2', 'lawn-3', 'lawn-clover', 'daisy', 'dandelion', 'clover', 'buttercup', 'fern'] as const
const LAWNS = 4, FERN = 8

/**
 * The lawn is drawn in rings, squares of cells that follow the viewer. The outer ones take over from the one inside it tuft
 * by tuft, between `from` and the reach of its neighbour. `wide` is the share of a picture strip that one tuft shows, so
 * the few far ones cover more. Near the viewer a photo of grass is too coarse: there the shader draws every blade of a tuft
 * (`drawn`), and the innermost ring has real blades, `blades` to a tuft, standing among them.
 */
const RINGS: { from: number; reach: number; size: number; dense: number; wide: number; tall: number; bends: number; blades?: number; drawn?: true }[] = [
  { from: 0, reach: 2.5, size: 0.84, dense: 66, wide: 0, tall: 1.12, bends: 2, blades: 7 },
  { from: 0, reach: 4, size: 1.15, dense: 270, wide: 0.82, tall: 0.95, bends: 2, drawn: true },
  { from: 2.5, reach: 7.5, size: 1.5, dense: 120, wide: 0.13, tall: 0.92, bends: 1 },
  { from: 4.5, reach: 16, size: 3.2, dense: 38, wide: 0.24, tall: 0.98, bends: 1 },
  { from: 10.5, reach: 32, size: 6.4, dense: 11, wide: 0.45, tall: 1.05, bends: 1 },
]
/** Most tufts to place in one frame */
const BUDGET = 3000

const hash = (x: number, y: number, k: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/** Smooth noise on a grid of `s` metres, 0..1 */
function drift(x: number, y: number, s: number, k: number) {
  x /= s; y /= s
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return (hash(i, j, k) * (1 - a) + hash(i + 1, j, k) * a) * (1 - b) + (hash(i, j + 1, k) * (1 - a) + hash(i + 1, j + 1, k) * a) * b
}

const kinds = {
  uRect: { value: KINDS.map(() => new THREE.Vector4()) },
  /** layer, width over height, 1 / average colour */
  uKind: { value: KINDS.map(() => new THREE.Vector4()) },
  uMean: { value: KINDS.map(() => new THREE.Vector3(1, 1, 1)) },
}

function material(eye: { value: THREE.Vector2 }, ring: (typeof RINGS)[number]) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.95 })
  m.alphaToCoverage = !ring.blades
  if (ring.blades || ring.drawn) m.defines = ring.blades ? { BLADES: '' } : { DRAWN: '' }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env, leaf, kinds, { uLawn, uMeadow, uWood, uEye: eye, uRing: { value: new THREE.Vector3(ring.reach, ring.wide, ring.from) } })
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 spot, look; // x, z, turn, height; kind + 16 x soil, rank, shade, lean
        uniform vec3 uLawn, uMeadow, uWood;
        ${BREEZE}
        uniform vec2 uEye; uniform vec3 uRing; uniform sampler2D uNoise; uniform vec4 uRect[${KINDS.length}], uKind[${KINDS.length}];
        varying vec4 vUvk, vLook; flat varying int vKind; flat varying float vSeed; varying vec3 vSoil;
        #ifdef BLADES
          attribute vec4 blade; // where in the tuft, which way it faces, luck
        #endif`)
      .replace('#include <beginnormal_vertex>', `
        int soil = int(look.x + .5) / 16, kind = int(look.x + .5) - soil * 16;
        float away = length(spot.xy - uEye), end = uRing.x * (.55 + .45 * look.y);
        float tall = spot.w * (1. - smoothstep(end * .76, end, away));
        if (uRing.z > 0.) { float start = uRing.z * (.55 + .5 * fract(look.y * 7.7)); tall *= smoothstep(start * .85, start * 1.1, away); }
        vec2 across = vec2(cos(spot.z), sin(spot.z)), front = vec2(-across.y, across.x);
        vec2 flow = breeze(spot.xy);
        // Fine ripples on top of the same gust moving the branches overhead.
        vec2 travel = uWindDirection == 120. ? vec2(.866, .5) : windAlong();
        float ripple = texture2D(uNoise, spot.xy * .09 - uTime * (uWindDirection == 120. ? vec2(.0866, .05) : travel * .1)).g - .5;
        vec2 wind = flow * .42 + uWind * travel * (.52 * ripple + .06 * sin(uTime * 5. - spot.x * 7. - spot.y * 5.));
        float gust = dot(wind, travel);
        vec2 bow = front * look.w + wind;
        vec3 objectNormal = normalize(vec3(bow.x * .18, 1., bow.y * .18));
        // The same broad light, dark and dry patches as on the ground (world/materials.ts)
        float broad = texture2D(uNoise, spot.xy * .017).b - .5, mid = texture2D(uNoise, spot.xy * .11 + .3).g - .5;
        vSoil = (soil == 0 ? uLawn : soil == 1 ? uMeadow : uWood) * (1. + (mid * .4 + broad * .5) * (soil == 0 ? 1. : .5)) * mix(vec3(1.), vec3(1.25, 1.06, .62), clamp(broad * 1.7 + (soil == 1 ? .6 : .2), 0., 1.) * .55);
        #ifdef BLADES
          float luck = blade.w, turned = blade.z + spot.z;
          vec2 flank = vec2(cos(turned), sin(turned)), ahead = vec2(-flank.y, flank.x);
          objectNormal = normalize(vec3(-ahead.x * .5 + flank.x * position.x * .7, .85, -ahead.y * .5 + flank.y * position.x * .7));
        #endif`)
      .replace('#include <begin_vertex>', `
        #ifdef BLADES
          float up = position.y, tip = tall * (.5 + .75 * fract(luck * 7.31)), droop = .12 + .85 * fract(luck * 3.77) * fract(luck * 5.13);
          vec2 root = spot.xy + across * blade.x + front * blade.y, over = ahead * droop + wind * .9;
          // Thin as they are, blades stay about a pixel wide.
          vec3 transformed = vec3(root + flank * (position.x * (.0021 + .0014 * fract(luck * 9.7)) * (1. + away * .45)) + over * (tip * up * up), 0.).xzy;
          transformed.y = tip * (up - .32 * min(1.5, dot(over, over)) * up * up) - .004;
          if (tall < .004) transformed = vec3(0., -9., 0.); // all corners in one point: nothing is drawn, whatever the width
          vUvk = vec4(0.); vLook = vec4(position.x, up, luck, gust); vKind = 0; vSeed = 0.;
        #else
        float up = position.y, bent = up * up;
        vSeed = look.z;
        vec3 transformed = vec3(spot.x, 0., spot.y);
        float wide = kind < ${LAWNS} ? uRing.y : 1.;
        #ifdef DRAWN
          if (kind == ${LAWNS - 1}) wide = .13;
          float girth = kind < ${LAWNS - 1} ? wide * min(1., .085 / tall) : uKind[kind].y * wide;
        #else
          float girth = uKind[kind].y * wide;
        #endif
        transformed.xz += across * (position.x * tall * girth) + bow * (tall * bent);
        transformed.y = tall * (up - .22 * bent * min(1.5, dot(bow, bow))) - .006;
        if (tall < .004) transformed = vec3(0., -9., 0.);
        float u = position.x + .5;
        if (kind < ${LAWNS}) u = .1 + fract(look.z * 7.31) * (.8 - wide) + u * wide;
        if (fract(look.z * 13.7) > .5) u = 1. - u;
        vec4 r = uRect[kind];
        vUvk = vec4(mix(r.x, r.z, u), r.w, r.y - r.w, uKind[kind].x);
        vLook = vec4(position.x * 2., up, look.z, gust);
        vKind = kind;
        #endif`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        precision highp sampler2DArray; uniform sampler2DArray uLeaf; uniform vec3 uSunCol, uMean[${KINDS.length}]; uniform float uNight, uWetness;
        varying vec4 vUvk, vLook; flat varying int vKind; flat varying float vSeed; varying vec3 vSoil;
        #ifdef DRAWN
          vec3 luck3(float a, float b) { vec3 p = fract(vec3(a, b * 97., a + b * 41.) * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.xxy + p.yzz) * p.zyx); }
          /** Sixteen blades fanning out of one root, in two rows; colour and cover at x (in blades, 0 in the middle), height y */
          vec4 drawn(vec2 at, float seed, vec3 lawn) {
            float px = max(fwidth(at.x), .02), py = max(fwidth(at.y), .002);
            vec4 sum = vec4(0.);
            for (int row = 0; row < 2; row++) {
              float first = floor(at.x - (row == 0 ? 0. : .5)); vec4 best = vec4(0.);
              for (int j = -2; j <= 2; j++) {
                float id = first + float(j), side = id / 8.; vec3 r = luck3(id + 20. + float(row) * 31., seed);
                if (abs(side) > 1.05) continue;
                float top = (.3 + .7 * r.x) * sqrt(max(.05, 1. - side * side * .8)) * (row == 0 ? .86 : 1.), y = at.y / top;
                if (y > 1.) continue;
                float mid = id + .5 + (r.z - .5) * .7 + float(row) * .5 + ((r.y - .5) * 5. + side * 2.4) * at.y * at.y, half_ = (.24 + .22 * r.z) * (1. - y * y * y) * smoothstep(-.35, .3, y), thick = max(half_, px * .5);
                float cover = clamp(.5 - (abs(at.x - mid) - thick) / px, 0., 1.) * min(1., half_ / thick);
                if (cover <= best.a) continue;
                float dry = step(.955, fract(r.y * 7.3 + r.x * 3.1)), rib = 1. - .22 * smoothstep(0., .5, abs(at.x - mid) / thick);
                vec3 c = lawn * mix(vec3(.8, .94, .8), vec3(1.24, 1.12, .85), r.z) * mix(row == 0 ? .3 : .42, row == 0 ? 1.05 : 1.45, smoothstep(0., .9, at.y / .8)) * rib;
                c = mix(c, c * vec3(1.6, 1.22, .7), smoothstep(.7, 1., y) * r.y);
                best = vec4(mix(c, vec3(.4, .345, .165) * mix(.45, 1.1, at.y), dry), cover);
              }
              sum = mix(sum, vec4(best.rgb, 1.), best.a) ;
            }
            return sum;
          }
        #endif`)
      .replace('#include <color_fragment>', `
        #ifdef BLADES
          // One in twelve has dried; the others are pale along the middle and yellow towards the tip.
          float id = vLook.z, dry = smoothstep(.915, .93, fract(id * 17.3));
          vec3 green = vSoil * mix(vec3(.82, .95, .8), vec3(1.2, 1.1, .85), fract(id * 23.9)) * mix(.42, 1.42, smoothstep(0., .8, vLook.y)) * (1.1 - .22 * abs(vLook.x)) * (1. + vLook.w * .25);
          green = mix(green, green * vec3(1.55, 1.2, .7), smoothstep(.7, 1., vLook.y) * fract(id * 31.7));
          diffuseColor = vec4(mix(green, vec3(.4, .345, .165) * mix(.5, 1.1, vLook.y), dry), 1.);
        #else
        int kind = vKind;
        #ifdef DRAWN
        if (kind < ${LAWNS - 1}) {
          diffuseColor = drawn(vec2(vLook.x * 8.4, vLook.y), vSeed, vSoil * (.9 + .2 * vSeed) * (1. + vLook.w * .25));
          diffuseColor.rgb /= max(diffuseColor.a, .001);
          if (diffuseColor.a < .06) discard;
        } else {
        #endif
        // A slice of a strip becomes a tuft: its blades get shorter towards both sides, unevenly.
        float s = vLook.x, h = vLook.y, w = vLook.z * 40.;
        if (kind < ${LAWNS}) h /= max(.02, sqrt(max(0., 1. - s * s)) * (.8 + .13 * sin(s * 5. + w) + .1 * sin(s * 13. + w * 1.7)));
        vec2 at = vec2(vUvk.x, vUvk.y + vUvk.z * min(h, 1.)), dx = dFdx(at), dy = dFdy(at);
        vec4 t = textureGrad(uLeaf, vec3(at, vUvk.w), dx * .8, dy * .8);
        if (h >= .995) t.a = 0.;
        float lod = log2(max(length(dx), length(dy)) * float(textureSize(uLeaf, 0).x));
        t.a = clamp((t.a - .5) / max(fwidth(t.a), clamp(lod * .12 - .1, .02, .5)) + .5, 0., 1.);
        if (t.a < .06) discard;
        float lit = mix(.72, 1.34, smoothstep(0., .95, vLook.y)); // the foot melts into the ground
        // Bent blades show their paler side, which makes the wind visible.
        t.r = min(t.r, t.g * .92); t.b = min(t.b, t.g * .6); // no trace of the backdrop on the tips
        vec3 lawn = vSoil * mix(vec3(1.05, 1., .92), t.rgb * uMean[kind], .5) * (.86 + .28 * vLook.z) * (1. + vLook.w * .32);
        lawn = mix(lawn, lawn * vec3(1.3, 1.08, .7), smoothstep(.72, 1., fract(vLook.z * 5.3)) * .5);
        diffuseColor = vec4((kind < ${LAWNS} ? lawn : t.rgb * .82) * lit, t.a);
        #ifdef DRAWN
        }
        #endif
        #endif
        diffuseColor.rgb *= 1. - .18 * uWetness;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .95 - .32 * uWetness;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);') // the same light as on the ground, from both sides
      .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Direct_Lawn(const in IncidentLight l, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight r) {
          float into = pow(max(dot(-V, l.direction), 0.), 3.), up = vLook.y;
          r.directDiffuse += l.color * RECIPROCAL_PI * m.diffuseColor * (max(dot(N, l.direction), 0.) * .85 + .1 + vec3(1.1, 1.15, .45) * into * up * .9);
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Lawn`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nradiance *= (.3 + .32 * uWetness) * vLook.y;')
  }
  m.customProgramCacheKey = () => (ring.blades ? 'lawn-blades' : ring.drawn ? 'lawn-drawn' : 'lawn')
  return m
}

/** One tuft: a card, close by in two pieces so that it can bow. */
function tuft(bends: number) {
  const g = new THREE.InstancedBufferGeometry(), p: number[] = []
  for (let i = 0; i <= bends; i++) p.push(-0.5, i / bends, 0, 0.5, i / bends, 0)
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3))
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4].slice(0, bends * 6))
  return g
}

/** A tuft of single blades: three triangles each */
function blades(n: number) {
  const g = new THREE.InstancedBufferGeometry(), p: number[] = [], b: number[] = [], id: number[] = []
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, q = 0.055 * Math.sqrt((i + 0.4) / n), first = p.length / 3
    for (const [x, y] of [[-1, 0], [1, 0], [-0.82, 0.5], [0.82, 0.5], [0, 1]]) { p.push(x, y, 0); b.push(Math.cos(a) * q, Math.sin(a) * q, a * 1.7 + i, (i * 0.618034 + 0.13) % 1) }
    id.push(first, first + 1, first + 2, first + 1, first + 3, first + 2, first + 2, first + 3, first + 4)
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3))
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length), 3))
  g.setAttribute('blade', new THREE.BufferAttribute(new Float32Array(b), 4))
  g.setIndex(id)
  return g
}

class Ring {
  readonly mesh: THREE.Mesh
  /** Cells across, tufts per cell */
  private readonly n: number; private readonly per: number
  private readonly spot: THREE.InstancedBufferAttribute; private readonly look: THREE.InstancedBufferAttribute
  /** Which cell each slot holds right now */
  private readonly cx: Int32Array; private readonly cz: Int32Array
  /** Cell offsets, nearest first */
  private readonly order: Int16Array
  private readonly ranges: { start: number; count: number }[][]
  private atX = 1e9; private atZ = 1e9; private next = 0
  /** Tufts that stand in each slot, and in all: a ring without any is not drawn at all */
  private readonly live: Uint16Array; private alive = 0

  constructor(eye: { value: THREE.Vector2 }, private readonly o: (typeof RINGS)[number], quality: number, private readonly salt: number) {
    const n = (this.n = Math.ceil((2 * o.reach) / o.size) + 1), per = (this.per = Math.max(1, Math.round(o.size ** 2 * o.dense * quality))), total = n * n * per, g = o.blades ? blades(o.blades) : tuft(o.bends)
    this.spot = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4)
    this.look = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4)
    for (const a of [this.spot, this.look]) a.setUsage(THREE.DynamicDrawUsage)
    g.setAttribute('spot', this.spot); g.setAttribute('look', this.look)
    g.instanceCount = total
    this.cx = new Int32Array(n * n).fill(1e9); this.cz = new Int32Array(n * n).fill(1e9)
    const h = n >> 1, list = Array.from({ length: n * n }, (_, i) => [(i % n) - h, Math.floor(i / n) - h]).sort((a, b) => Math.hypot(...(a as [number, number])) - Math.hypot(...(b as [number, number])))
    this.order = Int16Array.from(list.flat())
    this.ranges = Array.from({ length: n * n }, () => [{ start: 0, count: 0 }, { start: 0, count: 0 }])
    this.mesh = new THREE.Mesh(g, material(eye, o))
    this.live = new Uint16Array(n * n)
    this.mesh.visible = false
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.renderOrder = 20 // after the ground, which is painted without looking at depth
  }

  forget() { this.cx.fill(1e9); this.next = 0 }

  /** Refill cells that have come into reach, nearest first. Returns what is left of the budget. */
  update(x: number, z: number, soil: SoilAt, budget: number): number {
    const { n, order } = this, mx = Math.floor(x / this.o.size), mz = Math.floor(z / this.o.size)
    if (mx !== this.atX || mz !== this.atZ) { this.atX = mx; this.atZ = mz; this.next = 0 }
    for (; this.next < n * n; this.next++) {
      const cx = mx + order[this.next * 2], cz = mz + order[this.next * 2 + 1], slot = (((cx % n) + n) % n) + (((cz % n) + n) % n) * n
      if (this.cx[slot] === cx && this.cz[slot] === cz) continue
      if (budget < this.per) return 0
      this.cx[slot] = cx; this.cz[slot] = cz
      this.fill(slot, cx, cz, soil)
      budget -= this.per
    }
    return budget
  }

  private fill(slot: number, cx: number, cz: number, soil: SoilAt) {
    const { per, salt, o } = this, a = this.spot.array as Float32Array, b = this.look.array as Float32Array, first = slot * per, px = hash(cx, cz, salt + 50), pz = hash(cx, cz, salt + 51)
    let count = 0
    for (let i = 0; i < per; i++) {
      // Evenly spread (R2 sequence), from a different start in every cell
      const q = (first + i) * 4, k = i * 4 + salt, x = (cx + ((px + i * 0.7548776662) % 1)) * o.size, z = (cz + ((pz + i * 0.5698402910) % 1)) * o.size, r = hash(cx + i, cz - i, k + 2), t = hash(cx - i * 3, cz + i, k + 3), here = +soil(x, z)
      a[q] = x; a[q + 1] = z; a[q + 2] = r * 6.283
      const patch = drift(x, z, 2.7, 5), wild = drift(x, z, 4.3, 9)
      // In a wood only here and there a tuft, in patches where some light comes through
      if (!here || (here === 3 && patch + 0.35 * r < 0.72)) { a[q + 3] = 0; continue }
      count++
      let kind = (t * 3.99 * 0.8) | 0, h: number
      if (here === 1) {
        // Mowers miss the last hand's breadth: longer along kerbs, walls and beds.
        const edge = !(soil(x + 0.42, z) && soil(x - 0.42, z) && soil(x, z + 0.42) && soil(x, z - 0.42))
        h = (0.046 + 0.055 * wild ** 1.5 + 0.026 * t) * o.tall * (edge ? 1.2 + 0.7 * r : 1)
        if (patch > 0.66 && t > 0.4) kind = 3
      } else h = (here === 2 ? 0.1 + 0.24 * wild ** 1.3 + 0.1 * t * patch : 0.07 + 0.1 * t) * o.tall
      const seed = hash(cx + i * 5, cz + i * 11, k + 1), row = (here - 1) * 16
      if (o.blades) { a[q + 3] = h; b[q] = row; b[q + 1] = (i + 0.5) / per; b[q + 2] = seed; b[q + 3] = 0; continue }
      // Flowers keep together in patches of one or two kinds.
      const bloom = drift(x, z, 5.1, 21), odds = here === 3 ? 0.03 : (Math.max(0, bloom - 0.52) * (salt > 300 ? 0 : 0.2) + 0.004) * (here === 2 ? 1.6 : 1)
      if (r < odds && salt < 400) {
        kind = here === 3 ? FERN : LAWNS + ((drift(x, z, 9, 33) * 5.2 + (t > 0.8 ? 1 : 0)) & 3)
        h = here === 3 ? 0.3 + 0.3 * t : (kind === LAWNS + 3 ? 0.19 : kind === LAWNS + 1 ? 0.13 : 0.1) * (0.8 + 0.45 * t) * (here === 2 ? 1.9 : 1)
      }
      a[q + 3] = h
      b[q] = kind + row; b[q + 1] = (i + 0.5) / per; b[q + 2] = seed; b[q + 3] = kind < LAWNS ? (0.15 + 0.7 * t) * (here === 2 ? 0.7 : 1) : 0.1 * t
    }
    this.alive += count - this.live[slot]; this.live[slot] = count
    this.mesh.visible = this.alive > 0
    ;[this.spot, this.look].forEach((at, j) => { const g = this.ranges[slot][j]; g.start = first * 4; g.count = per * 4; at.updateRanges.push(g); at.needsUpdate = true })
  }
}

/** Blades of grass around the viewer. Needs loadTrees() for its pictures. */
export class GrassField {
  readonly mesh = new THREE.Group()
  private readonly eye = { value: new THREE.Vector2() }
  private readonly rings: Ring[]
  /** quality 0..1 scales the number of tufts: 1 is about 150 000 in all, most of them a few pixels high. */
  constructor(quality: number) {
    KINDS.forEach((k, i) => {
      const c = cell(k), lawn = i < LAWNS, m = c.mean
      kinds.uRect.value[i].set(c.x0, c.y0, c.x1, c.y1)
      kinds.uKind.value[i].set(c.layer, c.w / c.h, 0, 0)
      if (lawn) kinds.uMean.value[i].set(1 / m.r, 1 / m.g, 1 / m.b)
    })
    this.rings = RINGS.map((r, i) => new Ring(this.eye, r, Math.min(1.5, Math.max(0.1, quality)), i * 100))
    this.mesh.add(...this.rings.map((r) => r.mesh))
  }
  /** Call every frame; `soil` tells what grows where. Work is capped, so after a jump the lawn grows back from the viewer outwards within a second. */
  update(x: number, z: number, soil: SoilAt) {
    this.eye.value.set(x, z)
    let left = BUDGET
    for (const r of this.rings) left = r.update(x, z, soil, left)
  }
  /** Look everything up again, for when the ground under the viewer has changed. */
  refresh() { for (const r of this.rings) r.forget() }
  dispose() { for (const r of this.rings) { r.mesh.geometry.dispose(); (r.mesh.material as THREE.Material).dispose() } }
}
