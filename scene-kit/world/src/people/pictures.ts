import * as THREE from 'three'
import { PICS } from './shape'
import { CLOTHES, HEADS, PLAIN } from './wardrobe'

const files = import.meta.glob('../textures/people/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>

/** Brightness in full size and one byte, colour and two masks in half size: a third of what plain pictures take, and nobody sees the difference. */
class Halves {
  readonly y: THREE.WebGLArrayRenderTarget; readonly c: THREE.WebGLArrayRenderTarget
  readonly have: string[]
  constructor(readonly w: number, readonly h: number, readonly layers: number) {
    const o = { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true } as const
    this.y = new THREE.WebGLArrayRenderTarget(w, h, layers, { ...o, format: THREE.RedFormat, anisotropy: 8 })
    this.c = new THREE.WebGLArrayRenderTarget(w >> 1, h >> 1, layers, { ...o, anisotropy: 2 })
    this.have = Array.from({ length: layers }, () => '')
  }
  get bytes() { return ((this.w * this.h + (this.w >> 1) * (this.h >> 1) * 4) * this.layers * 4) / 3 }
  dispose() { this.y.dispose(); this.c.dispose() }
}

/** Pictures of the heads and of the clothes of everybody who may turn up here. */
export class Pics {
  private heads: Halves; private clothes: Halves
  readonly uniforms: Record<string, { value: unknown }>
  constructor(heads: number, clothes: number, scale: number) {
    const s = (v: number) => Math.round((v * scale) / 2) * 2, [hw, hh] = PICS.head, [cw, ch] = PICS.cloth
    // Nobody comes so close to a face that all of its 0.55 mm dots would show.
    this.heads = new Halves(s(hw * 0.8), s(hh * 0.8), heads); this.clothes = new Halves(s(cw), s(ch), clothes)
    this.uniforms = { uHeadY: { value: this.heads.y.texture }, uHeadC: { value: this.heads.c.texture }, uClothY: { value: this.clothes.y.texture }, uClothC: { value: this.clothes.c.texture } }
  }
  get bytes() { return this.heads.bytes + this.clothes.bytes }
  /** Layer i shows heads[i], clothes[i]. What is there already stays. */
  async load(gl: THREE.WebGLRenderer, heads: string[], clothes: string[], image: (url: string) => Promise<HTMLImageElement>, wanted: () => boolean) {
    for (const [stack, names, kind] of [[this.heads, heads, 'head'], [this.clothes, clothes, 'cloth']] as const) {
      const todo = names.map((n, l) => ({ n, l })).filter(({ n, l }) => l < stack.layers && stack.have[l] !== n)
      const imgs = await Promise.all(todo.map(({ n }) => image(files[`../textures/people/${kind === 'head' ? HEADS[n].pic : CLOTHES[n].pic}-${kind}.webp`])))
      if (!wanted()) return
      this.paint(gl, stack, todo.map(({ n, l }, i) => ({ img: imgs[i], layer: l, set: kind === 'head' ? HEADS[n].paint ?? {} : { ...CLOTHES[n].paint, skin: CLOTHES[n].skin }, head: kind === 'head' })))
      for (const { n, l } of todo) stack.have[l] = n
    }
  }
  private paint(gl: THREE.WebGLRenderer, stack: Halves, jobs: { img: HTMLImageElement; layer: number; set: Paint; head: boolean }[]) {
    if (!jobs.length) return
    const was = gl.getRenderTarget(), auto = gl.autoClear
    gl.autoClear = false
    const pics = jobs.map(({ img }) => { const t = new THREE.Texture(img); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.flipY = false; t.needsUpdate = true; return t })
    for (const [k, rt] of [stack.y, stack.c].entries()) {
      rt.texture.generateMipmaps = false
      jobs.forEach(({ layer, set, head }, i) => {
        const u = copy.uniforms
        u.map.value = pics[i]; u.uPart.value = k; u.uHead.value = head ? 1 : 0; u.uSize.value.set(...(head ? PICS.head : PICS.cloth))
        u.uSkin.value.set(...(set.skin ?? [0.6, 0.3, 0.2])); u.uShave.value = set.shave ?? 0; u.uMono.value.set(...(set.mono ?? [0, 0])); u.uKeep.value.set(...(set.keep ?? [0, 0, 0])); u.uQuilt.value = set.quilt ?? 0; u.uFlat.value.set(...(set.flat ?? [0, 0])); u.uMake.value.set(...(set.make ?? [0, 0, 0, 0]))
        if (i === jobs.length - 1) rt.texture.generateMipmaps = true
        gl.setRenderTarget(rt, layer)
        gl.render(quad, flat)
      })
    }
    for (const t of pics) t.dispose()
    gl.setRenderTarget(was)
    gl.autoClear = auto
  }
  dispose() { this.heads.dispose(); this.clothes.dispose() }
}

export interface Paint {
  /** share of the hair that is shaved off */ shave?: number
  /** linear colour of the skin in the picture */ skin?: number[]
  /** Take the colour out of the pictured cloth but keep its folds, above and below the waist, so that it can be dyed any colour. Average brightness of both, linear. */ mono?: number[]
  /** Leave what differs in colour from this, borders and prints, as it is */ keep?: number[]
  /** Paint plain cloth over the picture above, below the waist */ flat?: number[]
  /** Seams of a quilted jacket per height of the chart of the torso */ quilt?: number
  /** zip or button band down the front, pleats of a skirt (how many round it), cloth drawn over one shoulder, share of long falling folds */ make?: number[]
}
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
quad.frustumCulled = false
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
/** Clothes without a picture of their own are painted here: folds, seams, zips and pockets of plain cloth. The height of the folds becomes brightness. */
const copy = new THREE.ShaderMaterial({
  uniforms: { map: { value: null }, uPart: { value: 0 }, uHead: { value: 0 }, uQuilt: { value: 0 }, uShave: { value: 0 }, uSkin: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector2() }, uMono: { value: new THREE.Vector2() }, uFlat: { value: new THREE.Vector2() }, uKeep: { value: new THREE.Vector3() }, uMake: { value: new THREE.Vector4() } },
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  // Rendered as is: row 0 of the target is the top of the picture, the way shape.ts lays out its texture coordinates.
  fragmentShader: /* glsl */ `
    uniform sampler2D map; uniform float uPart, uHead, uShave, uQuilt; uniform vec3 uSkin, uKeep; uniform vec2 uSize, uMono, uFlat; uniform vec4 uMake; varying vec2 vUv;
    vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
    vec3 gam(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    float line(float d, float w) { return 1. - smoothstep(w * .5, w * .5 + 1.2, abs(d)); }
    /** Ridges with soft flanks, the way cloth falls */
    float ridge(vec2 p) { float n = noise(p) * .65 + noise(p * vec2(2.1, 1.3) + 7.) * .35; return 1. - abs(n * 2. - 1.) * 1.6; }
    /** Down jacket: bright where a tube bulges to the sky, puckered along the seams */
    float tubes(float v, float u, float round1) {
      float q = v * uQuilt, f = fract(q), e = min(f, 1. - f); float h = .2 * (1. - f) - .1 - .5 * exp(-e * 16.) - .12 * exp(-(1. - f) * 6.);
      return h + .3 * (noise(vec2(u * 46. * round1 + floor(q) * 5., f * 1.6)) - .5) * exp(-e * 5.) + .08 * (noise(vec2(u * 16. * round1, q * 2.)) - .5);
    }
    /** Brightness of plain cloth at a place of the picture, 1 is even */
    float cloth(vec2 px, bool upper) {
      float h = 0.;
      if (px.x < 640.) {
        float u = (px.x - 6.) / 628., v = (px.y - 6.) / 628., c = u - .5, down = smoothstep(.2, .95, v);
        if (uMake.z > .5) {
          // Drawn from the left shoulder to the right hip, the end thrown over the arm.
          float d = c * .9 + v * .75, e = v - c; h = .3 * ridge(vec2(d * 34. + noise(vec2(e * 5., d * 8.)) * 1.2, e * 2.6)) + .1 * noise(vec2(d * 90., e * 6.)) - .2;
          float lap = c * .8 + (v - .3); h -= .35 * line(lap * 628., 3.) * step(v, .62); h -= .12 * smoothstep(0., .05, lap) * (1. - smoothstep(.05, .1, lap));
          h += .16 * (ridge(vec2(u * 30., v * 2.)) - .4) * smoothstep(.55, .8, v);
        } else if (!upper && uMake.y > .5) {
          // Knife pleats: each lies in the shade of the next.
          float q = u * uMake.y, f = fract(q); h = .16 * (f - .5) - .5 * (1. - smoothstep(.0, .1, f)) - .05 * noise(vec2(q * 7., v * 9.)); h *= smoothstep(.6, .72, v) * .8 + .2;
        } else {
          float fall = uMake.w;
          h = mix(.13, .24 * down, fall) * (ridge(vec2(u * mix(13., 40., fall) + noise(vec2(v * 4., u * 9.)) * 1.5, v * mix(9., 1.6, fall))) - .35);
          h += .07 * (noise(vec2(u * 45. + v * 20., v * 30.)) - .5) * (1. - fall * .6);
          // Drag lines from the arm pits, a crumpled waist.
          if (upper) h += .12 * exp(-pow((v - .3) / .12, 2.)) * smoothstep(.05, .2, abs(c)) * (ridge(vec2(v * 26. + abs(c) * 18., abs(c) * 5.)) - .4) * (1. - fall);
        }
        if (upper && uQuilt > 0.) h = tubes(v, u, 1.);
        if (upper && uMake.x > .5 && v < .585) {
          float x = c * 628.;
          if (uMake.x < 1.5) { h -= .55 * line(x, 3.) - .18 * line(abs(x) - 3.5, 1.5) + .25 * line(abs(x) - 17., 1.2); }
          else { h -= .22 * line(x - 13., 1.5) + .1 * line(x + 13., 1.); vec2 b = vec2(x, (fract(v * 8.5) - .5) / 8.5 * 628.); float r = length(b); h += .3 * (1. - smoothstep(3.2, 4.2, r)) - .4 * (1. - smoothstep(0., 1.3, abs(r - 4.4))); }
          // Pockets, a yoke, the hem.
          vec2 p = vec2(abs(c) - .14 - (v - .47) * .22, v - .47); h -= .32 * line(p.x * 628., 2.) * step(abs(p.y), .055);
          h -= .14 * line((v - .555) * 628., 1.4) * step(uMake.w, .5);
        }
      } else if (px.x >= 864. && px.y < 320.) {
        float u = (px.x - 870.) / 148., v = (px.y - 6.) / 308.;
        h = .15 * (ridge(vec2(v * 11. + sin(u * 6.28) * 1.3, u * 3.)) - .4) * (.45 + exp(-pow((v - .56) / .14, 2.)) + .7 * smoothstep(.75, .95, v)) + .06 * (noise(vec2(u * 14., v * 40.)) - .5);
        if (uQuilt > 0.) h = tubes(v * .6, u, .4);
        h -= .2 * line((v - .93) * 308., 1.4) * (1. - uMake.z);
        if (uMake.z > .5) h = .24 * (ridge(vec2(u * 9. + v * 7., v * 4.)) - .4);
      } else if (px.x < 864. && px.y < 448.) {
        float u = (px.x - 646.) / 212., v = (px.y - 6.) / 436.;
        h = .13 * (ridge(vec2(u * 7. + v * 5., v * 7.)) - .4) + .05 * (noise(vec2(u * 20., v * 40.)) - .5);
      }
      return 1. + h;
    }
    void main() {
      vec4 t = texture2D(map, vUv); vec2 px = vUv * uSize;
      if (uHead > .5) {
        if (uShave > 0. && px.y < 544.) {
          // Shorn: skin with the shadow of the roots.
          // Brows and beard stay.
          float hair = (1. - smoothstep(.12, .4, t.a)) * step(px.y, 470.) * uShave * max(1. - smoothstep(118., 138., px.y), smoothstep(.2, .23, abs(vUv.x - .5)));
          vec3 bare = gam(uSkin * vec3(.86, .86, .88)) * (.97 + .06 * noise(px * .5)) - .035 * hash(floor(px * .7));
          t.rgb = mix(t.rgb, bare, hair); t.a = mix(t.a, .46, hair);
        }
      }
      if (uHead < .5) {
        float up = smoothstep(.56, .9, t.a), low = smoothstep(.44, .1, t.a), l = dot(lin(t.rgb), vec3(.3, .6, .1));
        bool leg = px.x >= 640. && px.x < 864. && px.y < 448., sleeve = px.x >= 864. && px.y < 320., trunk = px.x < 640.;
        if (uKeep.g > 0.) { vec3 q = lin(t.rgb); float k = smoothstep(.45, .8, length(q / max(max(q.r, q.g), max(q.b, .002)) - uKeep / max(uKeep.r, max(uKeep.g, uKeep.b)))) * smoothstep(.03, .1, l); up *= 1. - k; low *= 1. - k; t.a = mix(t.a, .502, k); }
        if (uMono.x > 0.) t.rgb = mix(t.rgb, gam(vec3(${PLAIN}) * clamp(pow(l / uMono.x, .85), .12, 2.1)), up);
        if (uMono.y > 0.) t.rgb = mix(t.rgb, gam(vec3(${PLAIN}) * clamp(pow(l / uMono.y, .85), .12, 2.1)), low);
        float v = (px.y - 6.) / 628.; bool upper = sleeve || trunk && (v < .5875 || uFlat.y < .5 && uFlat.x > 1.5);
        if (uFlat.x > .5 && upper) { t.rgb = gam(vec3(${PLAIN}) * cloth(px, true)); t.a = 1.; }
        else if (uFlat.y > .5 && (trunk && !upper || leg)) { t.rgb = gam(vec3(${PLAIN}) * cloth(px, false)); t.a = 0.; }
      }
      if (uPart < .5) { gl_FragColor = vec4(dot(t.rgb, vec3(.25, .5, .25)), 0., 0., 1.); return; }
      float extra = 0.;
      if (uHead < .5) {
        // Skin among the clothes: neither dyed cloth nor far from the colour of this person's face.
        vec3 q = lin(t.rgb) / max(uSkin, vec3(.01)); float hi = max(q.r, max(q.g, q.b)), lo = min(q.r, min(q.g, q.b));
        extra = (1. - smoothstep(.16, .5, abs(t.a - .502) * 2.)) * (1. - smoothstep(1.7, 2.3, hi / max(lo, .001))) * smoothstep(.12, .3, hi) * (1. - smoothstep(1.5, 2.2, hi));
      }
      gl_FragColor = vec4(vec2(t.r - t.b, t.g - (t.r + t.b) * .5) * .5 + .50196, t.a, extra);
    }`,
})
quad.material = copy
