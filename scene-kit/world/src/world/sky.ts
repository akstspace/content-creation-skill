import * as THREE from 'three'
import { SunLight } from 'three/addons/lights/SunLight.js'
import { DEG } from '../geo'
import { baseUrl } from '../textures/surfaces'
import { texture } from '../textures/load'
import { env } from './materials'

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
    if (uForEnv > .5) {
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

export class Sky {
  readonly sun = new SunLight(0xffffff, 3)
  readonly fog = new THREE.Fog(0xffffff, 120, 640)
  readonly dome: THREE.Mesh
  night = 0
  private dir = new THREE.Vector3()
  private forEnv = { value: 0 }
  private studio = new THREE.Scene()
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
    const twin = new THREE.Mesh(this.dome.geometry, this.dome.material)
    twin.frustumCulled = false
    this.studio.add(twin)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.setScalar(shadowSize)
    this.sun.shadow.camera.near = 1
    this.sun.shadow.camera.far = 300
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.normalBias = 0.07
    this.sun.shadow.radius = 1.6
    scene.add(this.dome, this.sun)
    scene.fog = this.fog
  }

  set(lat: number, hour: number) {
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
    this.fog.color.copy(env.uHorizon.value)
    this.sun.color.copy(env.uSunCol.value)
    this.sun.intensity = num(a.sunI, b.sunI)
    this.scene.environmentIntensity = num(a.amb, b.amb)
    // After sunset a dim moon takes over from the opposite side so shapes keep some relief.
    if (alt < -3) this.dir.set(-this.dir.x, 0.75, -this.dir.z).normalize()
    else this.dir.y = Math.max(this.dir.y, 0.06)
    env.uSunDir.value.copy(this.dir).normalize()
    this.sun.position.copy(env.uSunDir.value)
    this.stale = true
  }

  /** Turn the current sky into ambient light and reflections. Cheap to call every frame; it only works when the sky changed. */
  bake(gl: THREE.WebGLRenderer) {
    if (!this.stale) return
    this.stale = false
    this.pmrem ??= new THREE.PMREMGenerator(gl)
    this.forEnv.value = 1
    const old = this.lit
    this.lit = this.pmrem.fromScene(this.studio, 0, 0.1, 10)
    this.forEnv.value = 0
    this.scene.environment = this.lit.texture
    old?.dispose()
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
