import * as THREE from 'three'
import { SunLight } from 'three/addons/lights/SunLight.js'
import { DEG } from '../geo'
import { baseUrl } from '../textures/surfaces'
import { texture } from '../textures/load'
import { env } from './materials'
import { effectValue, type Effects } from '../effects/controls'

interface Look { alt: number; zenith: number; horizon: number; sun: number; sunI: number; amb: number; night: number }
const LOOKS: Look[] = [
  { alt: -18, zenith: 0x0a1022, horizon: 0x1a2236, sun: 0x9db4e0, sunI: 0.55, amb: 1.7, night: 1 },
  { alt: -7, zenith: 0x152348, horizon: 0x54506a, sun: 0xa9b4dc, sunI: 0.45, amb: 1.2, night: 0.95 },
  { alt: -1, zenith: 0x35578d, horizon: 0xd99a78, sun: 0xff9a5c, sunI: 0.9, amb: 1, night: 0.7 },
  { alt: 7, zenith: 0x5c8abb, horizon: 0xecd2b2, sun: 0xffc994, sunI: 4.4, amb: 0.9, night: 0.12 },
  { alt: 22, zenith: 0x5789bf, horizon: 0xd9dfe0, sun: 0xffe9ce, sunI: 5.6, amb: 0.85, night: 0 },
  { alt: 60, zenith: 0x4b7fba, horizon: 0xd3dfe8, sun: 0xfff7ea, sunI: 6.2, amb: 0.85, night: 0 },
]

/** Direction to the sun for a latitude and local solar hour, using a mild spring declination. */
export function sunDirection(lat: number, hour: number, out = new THREE.Vector3()) {
  const dec = (lat >= 0 ? 10 : -10) * DEG, H = (hour - 12) * 15 * DEG, p = lat * DEG
  const y = Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)
  const east = -Math.cos(dec) * Math.sin(H)
  const north = Math.cos(p) * Math.sin(dec) - Math.sin(p) * Math.cos(dec) * Math.cos(H)
  return out.set(east, y, -north).normalize()
}

const DOME = /* glsl */ `
  uniform vec3 uHorizon, uZenith, uSunDir, uSunCol; uniform float uNight, uTime, uForEnv; uniform sampler2D uNoise, uClouds; varying vec3 vD;
  void main() {
    vec3 d = normalize(vD); float h = max(d.y, 0.);
    vec3 c = mix(uHorizon, uZenith, 1. - pow(1. - h, 3.2));
    float s = max(dot(d, uSunDir), 0.);
    float day = 1. - uNight * .8;
    // Haze brightens towards the sun, most of all near the horizon.
    c += uSunCol * (pow(s, 5.) * .1 * (1. - h) + pow(s, 24.) * .16 + pow(s, 260.) * .5) * day;
    c += uSunCol * smoothstep(.99955, .9998, s) * 14. * (1. - uNight * .85) * (1. - uForEnv);
    vec2 q = d.xz / (h + .2);
    vec2 drift = uTime * vec2(.0011, .0006);
    float a = texture2D(uClouds, q * .19 + drift).r, b = texture2D(uClouds, q.yx * .083 - drift * .4 + .37).r;
    float cl = clamp(max(a, b * .8) * 1.25 - .05, 0., 1.);
    // Light from the sun side: compare density with a step towards the sun.
    vec2 to = normalize(uSunDir.xz + 1e-4) * .012;
    float shade = clamp(.62 + (cl - max(texture2D(uClouds, q * .19 + drift + to).r, texture2D(uClouds, q.yx * .083 - drift * .4 + .37 + to.yx * .5).r * .8) * 1.25) * 1.6, .25, 1.15);
    vec3 lit = (uZenith * .35 + uHorizon * .5 + uSunCol * .5 * shade) * (1. - uNight * .9);
    lit += uSunCol * pow(s, 8.) * .5 * (1. - cl) * day;
    float veil = smoothstep(.0, .16, h);
    c = mix(c, lit, smoothstep(.03, .62, cl) * veil * .92);
    if (uNight > .3) {
      vec2 g = d.xz / (h + .35) * 150.; vec2 id = floor(g);
      float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
      c += step(.991, r) * fract(r * 977.) * smoothstep(.4, .05, length(fract(g) - .5)) * (uNight - .3) * (1. - cl) * smoothstep(.05, .3, h) * (1. - uForEnv);
    }
    // Broken cloud and open sky occupy a much brighter range than painted
    // surfaces. Keep that range in the HDR reflection and background passes;
    // the diffuse environment is metered separately below.
    if (uForEnv < .5) {
      float halo = pow(s, 36.) + .19 * pow(s, 7.);
      c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))), .24 * (1. - uNight));
      c *= 1. + (1. - uNight) * (.6 + 4.2 * halo);
    } else {
      // As a light source: a camera set to daylight sees the blue of the sky much paler than it is ...
      c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))) * vec3(1.03, 1., .95), .45);
      // ... low down there are houses, lit on the side that faces the sun, and trees ...
      float facing = max(0., dot(normalize(d.xz + 1e-4), -normalize(uSunDir.xz + 1e-4)));
      vec3 wall = uHorizon * vec3(.3, .285, .26) + uSunCol * vec3(.34, .3, .25) * facing * day * smoothstep(0., .25, uSunDir.y);
      c = mix(c, wall, (1. - smoothstep(.1, .5, d.y)) * .72);
      // ... and the lower half is street.
      c = mix(c, uHorizon * vec3(.2, .19, .175) + uSunCol * vec3(.2, .185, .16) * max(0., uSunDir.y) * day, smoothstep(.02, -.12, d.y));
    }
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// Radiance of a closed stage, prefiltered once per lighting change. The broad
// key shares its axis with the shadow caster; the white return and strip lights
// stay fixed to the set when the camera or subject moves.
const STAGE = /* glsl */ `
  uniform vec3 uSunDir, uSunCol;
  varying vec3 vD;
  float panel(vec3 ray, vec3 axis, vec2 extent) {
    vec3 n = normalize(axis), x = normalize(cross(vec3(0.,1.,0.), n));
    vec2 p = vec2(dot(ray, x), dot(ray, cross(n, x))) / max(.001, dot(ray,n));
    vec2 edge = 1. - smoothstep(.86 * extent, extent, abs(p));
    return edge.x * edge.y * step(.01, dot(ray,n));
  }
  void main() {
    vec3 ray = normalize(vD);
    vec3 c = mix(vec3(.105,.092,.078), vec3(.145,.155,.17), smoothstep(-.4,.8,ray.y));
    c *= 1. - .68 * exp(-12. * abs(ray.y + .055)); // dark skirting below the flags
    c += uSunCol * 3.45 * panel(ray, uSunDir, vec2(.52,.38));
    c += vec3(.79,.95,1.08) * panel(ray, vec3(.27,.39,1.), vec2(.66,.115));
    c += vec3(.56,.68,.77) * panel(ray, vec3(.48,.1,.86), vec2(.125,.43));
    c += vec3(.76,.84,1.) * panel(ray, vec3(-.84,.26,.56), vec2(.45,.6));
    c += vec3(3.6,4.,4.6) * panel(ray, vec3(-.54,.48,-.78), vec2(.14,.68));
    c += vec3(2.6,2.52,2.34) * panel(ray, vec3(.86,.3,-.48), vec2(.085,.65));
    c += vec3(1.05) * panel(ray, vec3(.05,1.,-.12), vec2(.7,.19));
    gl_FragColor = vec4(c,1.);
  }`

export class Sky {
  readonly sun = new SunLight(0xffffff, 3)
  readonly fog = new THREE.Fog(0xffffff, 120, 640)
  readonly dome: THREE.Mesh
  night = 0
  private dir = new THREE.Vector3()
  private forEnv = { value: 0 }
  private capture = new THREE.Scene()
  private source: THREE.Mesh
  private soft: THREE.ShaderMaterial
  private indoor = false
  private pmrem?: THREE.PMREMGenerator
  private lit?: THREE.WebGLRenderTarget
  private stale = true

  constructor(private scene: THREE.Scene, shadowSize: number) {
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 40, 24),
      new THREE.ShaderMaterial({
        uniforms: { ...env, uForEnv: this.forEnv, uClouds: { value: texture(baseUrl('clouds'), { srgb: false, repeat: true }) } } as never, side: THREE.BackSide, depthWrite: false, depthTest: false,
        vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
        fragmentShader: DOME,
      }),
    )
    this.dome.frustumCulled = false
    this.dome.renderOrder = -10
    const outdoor = this.dome.material as THREE.ShaderMaterial
    this.soft = new THREE.ShaderMaterial({
      uniforms: { uSunDir: env.uSunDir, uSunCol: env.uSunCol },
      vertexShader: outdoor.vertexShader, fragmentShader: STAGE, side: THREE.BackSide, depthWrite: false, depthTest: false,
    })
    this.source = new THREE.Mesh(this.dome.geometry, outdoor)
    this.source.frustumCulled = false
    this.capture.add(this.source)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.setScalar(shadowSize)
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 300
    // Keep contact offsets small even at wide filter settings. Studio overrides both independently.
    this.sun.shadow.bias = -0.000085
    this.sun.shadow.normalBias = 0.012
    this.setShadowSoftness(1)
    scene.add(this.dome, this.sun)
    scene.fog = this.fog
  }

  private lat = 0
  private hour = 12
  private rotation = 0
  private key = 1
  private fill = 1
  private keyPower = 0
  private skyPower = 0

  /** Rotate the whole lighting rig clockwise as seen on a map, keeping the
   * time of day. Changing power alone doesn't need another PMREM bake. */
  direct(settings: Effects) {
    const angle = effectValue(settings, 'sunRotation'), key = effectValue(settings, 'keyLight'), fill = effectValue(settings, 'skyLight')
    if (angle === this.rotation && key === this.key && fill === this.fill) return
    this.key = key; this.fill = fill
    if (angle !== this.rotation) {
      this.rotation = angle
      this.set(this.lat, this.hour)
    } else this.power()
  }

  private power() {
    this.sun.intensity = this.keyPower * this.key
    this.scene.environmentIntensity = this.skyPower * this.fill
  }

  set(lat: number, hour: number, indoor = this.indoor) {
    this.lat = lat; this.hour = hour
    this.indoor = indoor
    this.source.material = indoor ? this.soft : this.dome.material
    sunDirection(lat, hour, this.dir)
    const alt = Math.asin(this.dir.y) / DEG
    let i = 0
    while (i < LOOKS.length - 2 && alt > LOOKS[i + 1].alt) i++
    const a = LOOKS[i], b = LOOKS[i + 1], t = Math.min(1, Math.max(0, (alt - a.alt) / (b.alt - a.alt)))
    const mix = (x: number, y: number) => new THREE.Color(x).lerp(new THREE.Color(y), t)
    const num = (x: number, y: number) => x + (y - x) * t
    env.uZenith.value.copy(mix(a.zenith, b.zenith))
    env.uHorizon.value.copy(mix(a.horizon, b.horizon))
    env.uSunCol.value.copy(mix(a.sun, b.sun))
    env.uNight.value = this.night = num(a.night, b.night)
    this.keyPower = num(a.sunI, b.sunI)
    this.skyPower = num(a.amb, b.amb)
    // After sunset a dim moon takes over from the opposite side so shapes keep some relief.
    if (alt < -3) this.dir.set(-this.dir.x, 0.75, -this.dir.z).normalize()
    else this.dir.y = Math.max(this.dir.y, 0.06)
    if (indoor) {
      // Move some of the direct beam into the large source above. In a room
      // the air is lit by the walls, not the bright outdoor horizon.
      const power = 1 - .9 * this.night
      this.dir.y = Math.max(.24, this.dir.y * .72)
      this.dir.z = Math.max(.32, this.dir.z)
      this.keyPower *= .39
      this.skyPower = .92 * power
      env.uSunCol.value.lerp(new THREE.Color(0xfff8ef), .33 * power)
      env.uHorizon.value.setRGB(.135, .14, .15).multiplyScalar(power)
      env.uZenith.value.setRGB(.27, .29, .33).multiplyScalar(power)
    }
    if (this.rotation) this.dir.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -this.rotation * DEG)
    this.power()
    this.fog.color.copy(env.uHorizon.value)
    this.sun.color.copy(env.uSunCol.value)
    env.uSunDir.value.copy(this.dir).normalize()
    this.sun.position.copy(env.uSunDir.value)
    this.stale = true
  }

  /** Turn the current sky into ambient light and reflections. Cheap to call every frame; it only works when the sky changed. */
  bake(gl: THREE.WebGLRenderer) {
    if (!this.stale) return
    this.pmrem ??= new THREE.PMREMGenerator(gl)
    this.forEnv.value = 1
    const old = this.lit
    try { this.lit = this.pmrem.fromScene(this.capture, 0, 0.1, 10) }
    finally { this.forEnv.value = 0 }
    this.scene.environment = this.lit.texture
    this.stale = false
    old?.dispose()
  }

  /** 0: hardware comparison only, 1: daylight, 3: broadest stable nine-tap filter. */
  setShadowSoftness(multiplier: number) {
    const m = Number.isFinite(multiplier) ? THREE.MathUtils.clamp(multiplier, 0, 3) : 1
    // Compress the upper range to avoid visible gaps between bilinear samples.
    this.sun.shadow.radius = m <= 1 ? 1.5 * m : 1.5 + 0.35 * (m - 1)
  }

  setShadow(size: number, far: number) {
    const { shadow } = this.sun
    if (shadow.mapSize.x !== size) { shadow.mapSize.setScalar(size); shadow.map?.dispose(); shadow.map = null }
    shadow.camera.far = far
  }

  setRange(far: number) {
    this.fog.near = far * 0.18; this.fog.far = far
    env.uFog.value.set(this.fog.near, this.fog.far)
  }
}
