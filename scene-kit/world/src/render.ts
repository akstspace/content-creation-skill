import * as THREE from 'three'
import { env } from './world/materials'

export type Quality = 'low' | 'medium' | 'high' | 'ultra'
export interface Tier {
  /** antialiasing samples */ samples: number
  ao: boolean; bloom: boolean; shafts: boolean
  /** water reflections, as a share of the screen size; 0 is off */ mirror: number
  shadow: number; shadowFar: number
  /** 0..1, how many people are about */ life: number
  /** 0..1, how dense the lawns are; 0 leaves the blades out */ grass: number
  /** view distance in metres */ range: number
  /** distance up to which mouldings, railings and pipes on buildings are drawn */ detail: number
  /** size of wall and ground textures, of their relief, and of the shopfronts */
  texture: number; relief: number; shopfront: number
  maxScale: number
}
export const TIERS: Record<Quality, Tier> = {
  low: { samples: 2, ao: false, bloom: false, shafts: false, mirror: 0, shadow: 1024, shadowFar: 120, life: 0.35, grass: 0, range: 420, detail: 60, texture: 512, relief: 512, shopfront: 512, maxScale: 1 },
  medium: { samples: 4, ao: false, bloom: true, shafts: false, mirror: 0, shadow: 2048, shadowFar: 180, life: 0.6, grass: 0.35, range: 520, detail: 95, texture: 768, relief: 512, shopfront: 768, maxScale: 1.25 },
  high: { samples: 4, ao: true, bloom: true, shafts: true, mirror: 0.5, shadow: 3072, shadowFar: 260, life: 0.85, grass: 0.8, range: 640, detail: 140, texture: 1024, relief: 768, shopfront: 1024, maxScale: 1.5 },
  ultra: { samples: 4, ao: true, bloom: true, shafts: true, mirror: 1, shadow: 4096, shadowFar: 340, life: 1, grass: 1, range: 800, detail: 220, texture: 1024, relief: 1024, shopfront: 1024, maxScale: 2 },
}

const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, ...more })
const u = <T>(value: T) => ({ value })

const DEPTH = /* glsl */ `
  uniform sampler2D tDepth; uniform vec2 uClip, uK;
  float viewZ(vec2 uv) { float d = textureLod(tDepth, uv, 0.).r; return uClip.x * uClip.y / ((uClip.y - uClip.x) * d - uClip.y); }
  vec3 viewAt(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2. - 1.) * uK * -z, z); }`

/** Draws the world into an HDR buffer, then adds contact shadows, glow and sun shafts, and maps the result to the screen. */
export class Pipeline {
  private main!: THREE.WebGLRenderTarget
  private occ = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false }))
  private glow = Array.from({ length: 6 }, () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }))
  private rays = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private w = 0; private h = 0; private samples = -1
  private depth = { tDepth: u<THREE.Texture | null>(null), uClip: u(new THREE.Vector2()), uK: u(new THREE.Vector2()) }
  private sunUv = u(new THREE.Vector3())

  private ao = pass({ ...this.depth, uPx: u(new THREE.Vector2()) }, /* glsl */ `
    ${DEPTH} uniform vec2 uPx; varying vec2 vUv;
    float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main() {
      vec3 p = viewAt(vUv);
      float dist = -p.z;
      if (dist > 90.) { gl_FragColor = vec4(1., dist, 0., 1.); return; }
      // Normal from whichever neighbours lie on the same surface
      vec3 r = viewAt(vUv + vec2(uPx.x, 0.)) - p, l = p - viewAt(vUv - vec2(uPx.x, 0.)), t = viewAt(vUv + vec2(0., uPx.y)) - p, b = p - viewAt(vUv - vec2(0., uPx.y));
      vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)), V = normalize(-p);
      float R = mix(.55, 1.9, smoothstep(.6, 6., dist));
      vec2 reach = min(vec2(.22), R / dist / (2. * uK));
      float n1 = ign(gl_FragCoord.xy), n2 = fract(n1 * 7.13 + .5 * mod(gl_FragCoord.x + gl_FragCoord.y, 2.)), sum = 0.;
      const int S = 2, J = 4;
      for (int s = 0; s < S; s++) {
        float phi = (float(s) + n1) * 3.14159265 / float(S);
        vec3 D = vec3(cos(phi), sin(phi), 0.);
        vec3 T = D - dot(D, V) * V, A = normalize(cross(D, V));
        vec3 Np = N - A * dot(N, A); float ln = length(Np);
        float gam = sign(dot(T, Np)) * acos(clamp(dot(Np, V) / max(ln, 1e-4), -1., 1.));
        vec2 hc = vec2(-1.);
        for (int j = 0; j < J; j++) {
          float k = (float(j) + n2) / float(J); k = k * k + .015;
          vec2 o = D.xy * k * reach;
          for (int e = 0; e < 2; e++) {
            vec3 d = viewAt(vUv + (e == 0 ? o : -o)) - p; float L = length(d);
            float c = mix(-1., dot(d, V) / max(L, 1e-4) - .02 - dist * .0012, clamp(1.25 - L / R, 0., 1.) * step(L, R));
            if (e == 0) hc.x = max(hc.x, c); else hc.y = max(hc.y, c);
          }
        }
        float h1 = -acos(hc.y), h2 = acos(hc.x);
        h1 = gam + max(h1 - gam, -1.5708); h2 = gam + min(h2 - gam, 1.5708);
        sum += ln * .25 * ((-cos(2. * h1 - gam) + cos(gam) + 2. * h1 * sin(gam)) + (-cos(2. * h2 - gam) + cos(gam) + 2. * h2 * sin(gam)));
      }
      float a = clamp(sum / float(S), 0., 1.);
      gl_FragColor = vec4(mix(a, 1., smoothstep(35., 90., dist)), dist, 0., 1.);
    }`)
  private aoBlur = pass({ tMap: u<THREE.Texture | null>(null), uDir: u(new THREE.Vector2()) }, /* glsl */ `
    uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
    void main() {
      vec2 c = texture2D(tMap, vUv).rg; float s = c.r, w = 1.;
      for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(tMap, vUv + uDir * float(i)).rg; float k = exp(-abs(q.g - c.g) * 14. / (1. + c.g * .25)) * (1. - abs(float(i)) * .16); s += q.r * k; w += k; }
      gl_FragColor = vec4(s / w, c.g, 0., 1.);
    }`)
  private down = pass({ tMap: u<THREE.Texture | null>(null), uPx: u(new THREE.Vector2()), uFirst: u(0) }, /* glsl */ `
    uniform sampler2D tMap; uniform vec2 uPx; uniform float uFirst; varying vec2 vUv;
    vec3 t(vec2 o) { vec3 c = min(texture2D(tMap, vUv + o * uPx).rgb, vec3(24.)); if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.95, 2.2, l) / (1. + l * .06); } return c; }
    void main() {
      vec3 c = t(vec2(0.)) * .125;
      c += (t(vec2(-1., -1.)) + t(vec2(1., -1.)) + t(vec2(-1., 1.)) + t(vec2(1., 1.))) * .125;
      c += (t(vec2(-2., 0.)) + t(vec2(2., 0.)) + t(vec2(0., -2.)) + t(vec2(0., 2.))) * .0625;
      c += (t(vec2(-2., -2.)) + t(vec2(2., -2.)) + t(vec2(-2., 2.)) + t(vec2(2., 2.))) * .03125;
      gl_FragColor = vec4(c, 1.);
    }`)
  private up = pass({ tMap: u<THREE.Texture | null>(null), uPx: u(new THREE.Vector2()) }, /* glsl */ `
    uniform sampler2D tMap; uniform vec2 uPx; varying vec2 vUv;
    void main() {
      vec4 o = vec4(-1., 1., 0., 0.) * uPx.xxyy; vec3 c = texture2D(tMap, vUv).rgb * 4.;
      c += (texture2D(tMap, vUv + vec2(uPx.x, 0.)).rgb + texture2D(tMap, vUv - vec2(uPx.x, 0.)).rgb + texture2D(tMap, vUv + vec2(0., uPx.y)).rgb + texture2D(tMap, vUv - vec2(0., uPx.y)).rgb) * 2.;
      c += texture2D(tMap, vUv + uPx).rgb + texture2D(tMap, vUv - uPx).rgb + texture2D(tMap, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tMap, vUv + vec2(-uPx.x, uPx.y)).rgb;
      gl_FragColor = vec4(c / 16. * .92, 1.);
    }`, { blending: THREE.AdditiveBlending })
  private shaft = pass({ ...this.depth, tMap: u<THREE.Texture | null>(null), uSun: this.sunUv, uAspect: u(1) }, /* glsl */ `
    ${DEPTH} uniform sampler2D tMap; uniform vec3 uSun; uniform float uAspect; varying vec2 vUv;
    void main() {
      vec2 d = uSun.xy - vUv; float far = length(d * vec2(uAspect, 1.));
      vec2 st = d * min(1., .75 / max(far, 1e-3)) / 28.;
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      float s = 0., w = 1.; vec2 q = vUv + st * n;
      for (int i = 0; i < 28; i++) { if (textureLod(tDepth, q, 0.).r > .99999) { vec2 g = (q - uSun.xy) * vec2(uAspect, 1.); s += w * exp(-dot(g, g) * 5.); } w *= .965; q += st; }
      gl_FragColor = vec4(vec3(s / 28. * uSun.z * smoothstep(1.3, .1, far)), 1.);
    }`)
  /** How bright the picture is on the whole, one pixel each, now and a frame ago */
  private seen = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }))
  private seenAt = -Infinity
  private meter = pass({ tMap: u<THREE.Texture | null>(null), tWas: u<THREE.Texture | null>(null), uRate: u(1) }, /* glsl */ `
    uniform sampler2D tMap, tWas; uniform float uRate;
    void main() {
      // What is ahead counts most, as with a camera; the sun itself hardly at all.
      float s = 0., n = 0.;
      for (int y = 0; y < 9; y++) for (int x = 0; x < 12; x++) {
        vec2 q = (vec2(float(x), float(y)) + .5) / vec2(12., 9.), o = q - vec2(.5, .48); float w = exp(-dot(o, o) * 5.);
        s += log(clamp(dot(texture2D(tMap, q).rgb, vec3(.2126, .7152, .0722)), .004, 3.)) * w; n += w;
      }
      gl_FragColor = vec4(mix(texture2D(tWas, vec2(.5)).r, s / n, uRate), 0., 0., 1.);
    }`)
  private last = pass({
    tSeen: u<THREE.Texture | null>(null), tMap: u<THREE.Texture | null>(null), tAo: u<THREE.Texture | null>(null), tGlow: u<THREE.Texture | null>(null), tRays: u<THREE.Texture | null>(null),
    uOn: u(new THREE.Vector3()), uSunCol: env.uSunCol, uNight: env.uNight, uTime: env.uTime, uPx: u(new THREE.Vector2()), uSharp: u(0),
  }, /* glsl */ `
    uniform sampler2D tMap, tAo, tGlow, tRays, tSeen; uniform vec3 uOn, uSunCol; uniform float uNight, uTime, uSharp; uniform vec2 uPx; varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tMap, vUv).rgb;
      if (uSharp > 0.) {
        vec3 a = texture2D(tMap, vUv + vec2(uPx.x, 0.)).rgb, b = texture2D(tMap, vUv - vec2(uPx.x, 0.)).rgb, d = texture2D(tMap, vUv + vec2(0., uPx.y)).rgb, e = texture2D(tMap, vUv - vec2(0., uPx.y)).rgb;
        c = clamp(c + (c * 4. - a - b - d - e) * uSharp, min(c, min(min(a, b), min(d, e))), max(c, max(max(a, b), max(d, e))));
      }
      float lum = dot(c, vec3(.2126, .7152, .0722));
      if (uOn.x > 0.) { float a = texture2D(tAo, vUv).r; a = mix(a, 1., smoothstep(.7, 2.6, lum) * .75); c *= mix(vec3(a), vec3(1.), .12 * vec3(1.15, 1., .85)) ; }
      if (uOn.y > 0.) c += texture2D(tGlow, vUv).rgb * mix(.05, .1, uNight);
      if (uOn.z > 0.) c += texture2D(tRays, vUv).rgb * uSunCol * .5;
      c *= 1. + uNight * 1.3; // eyes adapt after dark
      // and in a shady street, though never all the way
      c *= clamp(pow(.27 / exp(texture2D(tSeen, vec2(.5)).r), .45), .82, mix(1.55, 1.2, uNight));
      vec2 q = vUv - .5; c *= 1. - dot(q, q) * .42;
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // The film curve is flat by itself, like a camera's raw file: give it the contrast and colour of a finished photo.
      c = gl_FragColor.rgb;
      c = mix(c, c * c * (3. - 2. * c), .55);
      lum = dot(c, vec3(.2126, .7152, .0722));
      gl_FragColor.rgb = clamp(mix(vec3(lum), c, 1.2), 0., 1.);
      gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(.06711056, .00583715)))) - .5) / 200.;
    }`, { toneMapped: true })

  constructor(private gl: THREE.WebGLRenderer, private film = false) {
    // Keep spatial dithering for smooth gradients without changing the pattern each frame.
    if (film) this.last.uniforms.uTime = u(0)
    this.quad.frustumCulled = false
    // Bright colours fade towards white here as on film, instead of turning into neon.
    gl.toneMapping = THREE.AgXToneMapping
    gl.toneMappingExposure = 1.15
  }

  private fit(tier: Tier) {
    const s = this.gl.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, s.x), h = Math.max(2, s.y)
    if (w === this.w && h === this.h && tier.samples === this.samples) return
    this.w = w; this.h = h; this.samples = tier.samples
    this.main?.depthTexture?.dispose()
    this.main?.dispose()
    const depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type)
    depthTexture.format = THREE.DepthStencilFormat
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: tier.samples, stencilBuffer: true, depthTexture })
    for (const t of this.occ) t.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
    this.glow.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))))
    this.rays.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
  }
  private draw(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m
    this.gl.setRenderTarget(to)
    this.gl.render(this.quad, this.cam)
  }

  resetExposure() { this.seenAt = -Infinity }

  private toSun = new THREE.Vector3()
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, tier: Tier, sharp = 0, captureReady = false) {
    const { gl } = this
    this.fit(tier)
    gl.setRenderTarget(this.main)
    gl.render(scene, camera)

    const auto = gl.autoClear, { w, h } = this
    gl.autoClear = false
    const k = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom
    this.depth.tDepth.value = this.main.depthTexture
    this.depth.uClip.value.set(camera.near, camera.far)
    this.depth.uK.value.set(k * camera.aspect, k)

    if (tier.ao) {
      const [a, b] = this.occ
      this.ao.uniforms.uPx.value.set(2 / w, 2 / h)
      this.draw(this.ao, a)
      this.aoBlur.uniforms.tMap.value = a.texture; this.aoBlur.uniforms.uDir.value.set(2 / w, 0); this.draw(this.aoBlur, b)
      this.aoBlur.uniforms.tMap.value = b.texture; this.aoBlur.uniforms.uDir.value.set(0, 2 / h); this.draw(this.aoBlur, a)
    }
    if (tier.bloom) {
      this.glow.forEach((t, i) => {
        const from = i ? this.glow[i - 1] : this.main
        this.down.uniforms.tMap.value = from.texture; this.down.uniforms.uPx.value.set(1 / from.width, 1 / from.height); this.down.uniforms.uFirst.value = i ? 0 : 1
        this.draw(this.down, t)
      })
      for (let i = this.glow.length - 1; i > 0; i--) {
        const from = this.glow[i]
        this.up.uniforms.tMap.value = from.texture; this.up.uniforms.uPx.value.set(1 / from.width, 1 / from.height)
        this.draw(this.up, this.glow[i - 1])
      }
    }
    // During film startup meter each preview independently. Only a ready capture can lock it.
    if (!this.film || !Number.isFinite(this.seenAt)) {
      const now = env.uTime.value, d = Math.abs(now - this.seenAt), [a, b] = this.seen, m = this.meter.uniforms
      if (!this.film || captureReady) this.seenAt = now
      m.tMap.value = this.main.texture; m.tWas.value = a.texture; m.uRate.value = d > 3 ? 1 : 1 - Math.exp(-d * 2.6)
      this.draw(this.meter, b)
      this.seen = [b, a]
    }
    let rays = 0
    if (tier.shafts) {
      const s = this.toSun.copy(env.uSunDir.value).transformDirection(camera.matrixWorldInverse)
      if (s.z < -0.15) {
        this.sunUv.value.set(0.5 + s.x / -s.z / k / camera.aspect / 2, 0.5 + s.y / -s.z / k / 2, (1 - env.uNight.value) * Math.min(1, (-s.z - 0.15) * 3))
        this.shaft.uniforms.uAspect.value = camera.aspect
        this.draw(this.shaft, this.rays)
        rays = 1
      }
    }
    const l = this.last.uniforms
    l.tMap.value = this.main.texture; l.tAo.value = this.occ[0].texture; l.tGlow.value = this.glow[0].texture; l.tRays.value = this.rays.texture; l.tSeen.value = this.seen[0].texture
    l.uOn.value.set(tier.ao ? 1 : 0, tier.bloom ? 1 : 0, rays); l.uPx.value.set(1 / w, 1 / h); l.uSharp.value = sharp
    this.draw(this.last, null)
    gl.autoClear = auto
  }
}
