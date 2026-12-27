import * as THREE from 'three'
import { SunLight } from 'three/addons/lights/SunLight.js'
import { DEG } from '../geo'
import { baseUrl } from '../textures/surfaces'
import { texture } from '../textures/load'
import { env } from './materials'
import { ridges, RIDGES } from './ridges'
import { effectValue, type Effects } from '../effects/controls'

// Decode the swatches once. Interpolate radiance in linear light; `night` also
// drives lamps and camera adaptation, so meter twilight independently of it.
const LOOKS = [
  { alt: -18, zenith: 0x03050a, horizon: 0x10141d, sun: 0x9db4e0, sunI: 0.55, amb: 1.7, night: 1 },
  { alt: -10, zenith: 0x060d1d, horizon: 0x19253e, sun: 0xa6b4dd, sunI: 0.48, amb: 1.35, night: 0.98 },
  { alt: -7, zenith: 0x081b43, horizon: 0x263e6a, sun: 0xa9b4dc, sunI: 0.45, amb: 1.2, night: 0.95 },
  { alt: -4, zenith: 0x082e73, horizon: 0x455b91, sun: 0xaebee6, sunI: 0.33, amb: 1.1, night: 0.84 },
  { alt: -1, zenith: 0x21498a, horizon: 0xae7064, sun: 0xff9a5c, sunI: 0.9, amb: 1, night: 0.7 },
  { alt: 7, zenith: 0x5c8abb, horizon: 0xecd2b2, sun: 0xffc994, sunI: 4.4, amb: 0.9, night: 0.12 },
  { alt: 22, zenith: 0x5789bf, horizon: 0xd9dfe0, sun: 0xffe9ce, sunI: 5.6, amb: 0.85, night: 0 },
  { alt: 60, zenith: 0x377bc6, horizon: 0xd3dfe8, sun: 0xfff7ea, sunI: 6.2, amb: 0.85, night: 0 },
].map(look => ({ ...look, zenith: new THREE.Color(look.zenith), horizon: new THREE.Color(look.horizon), sun: new THREE.Color(look.sun) }))

const STUDIO_WHITE = new THREE.Color(0xfff8ef)
const NIGHT_KEY = new THREE.Color(0xa6c2f4)
// Clear-air colour ratios in linear light. The low swatch also colours the
// extinction on geometry; the diffuse probe keeps the original light meter.
const CLEAR_HORIZON = new THREE.Color(.55, .85, 1.24)
const CLEAR_ZENITH = new THREE.Color(.50, .92, 1.44)
const { smoothstep, lerp } = THREE.MathUtils

/** Direction to the sun for a latitude and local solar hour, using a mild spring declination. */
export function sunDirection(lat: number, hour: number, out = new THREE.Vector3()) {
  const dec = (lat >= 0 ? 10 : -10) * DEG, H = (hour - 12) * 15 * DEG, p = lat * DEG
  const y = Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)
  const east = -Math.cos(dec) * Math.sin(H)
  const north = Math.cos(p) * Math.sin(dec) - Math.sin(p) * Math.cos(dec) * Math.cos(H)
  return out.set(east, y, -north).normalize()
}

const DOME = /* glsl */ `
  uniform vec3 uHorizon, uZenith, uSunDir, uSunCol;
  uniform vec3 uFillHorizon, uFillZenith;
  uniform float uNight, uTime, uBakeTime, uForEnv, uOvercast, uDaylight, uTwilight, uClearDay;
  uniform sampler2D uClouds, uNoise;
  ${RIDGES}
  varying vec3 vD;

  // Two cloud heights in world metres. Round off the slant range through
  // the haze at grazing angles, so the repeat never runs off to infinity.
  vec2 cloudPoint(vec2 slant, float height, vec2 velocity) {
    return cameraPosition.xz - velocity * mix(uTime, uBakeTime, uForEnv) + slant * max(1., height - cameraPosition.y);
  }
  float cloudDensity(vec2 lower, vec2 upper) {
    float a = texture2D(uClouds, lower).r, b = texture2D(uClouds, upper).r;
    return a + (1. - a) * .62 * b;
  }
  void main() {
    vec3 d = normalize(vD); float h = clamp(d.y, 0., 1.);
    float clear = 1. - uOvercast, blue = uClearDay * (1. - uForEnv);
    float highSun = clear * smoothstep(.42, .85, uSunDir.y);
    vec3 zenith = mix(uZenith, uFillZenith, uForEnv), horizon = mix(uHorizon, uFillHorizon, uForEnv);
    // At twilight the long red path is confined to a narrow strip under the
    // blue sky. Keep some peach light on clouds facing the setting/rising sun.
    float air = pow(1. - h, 3.2 + 1.4 * highSun), low = air * air;
    vec3 path = mix(vec3(air), vec3(low * low, low, air), uTwilight);
    // At street level the pale aerosol layer falls away much faster than
    // the blue molecular scatter. The deepest blue is across the sun.
    path = mix(path, vec3(low, air, sqrt(air)), blue);
    float cosine = clamp(dot(d, uSunDir), -1., 1.), s = max(cosine, 0.);
    vec3 c = mix(zenith, horizon, path) * (1. - .15 * blue * (1. - cosine * cosine) * (1. - low));
    float s2 = s * s, s4 = s2 * s2, s8 = s4 * s4, s24 = s8 * s8 * s8;
    float day = (1. - uNight * .8) * clear * uDaylight;
    vec3 glow = vec3(.28, .064, .012) * (uTwilight * s4 * air * clear);
    c += glow + uSunCol * (s4 * s * .1 * (1. - h) + s24 * .16 + pow(s, 260.) * .5) * day;
    // Use the geometric sun even when the shadow caster is above the horizon.
    float blur = clamp(fwidth(s), .000003, .00005);
    c += uSunCol * smoothstep(.999989 - blur, .999989 + blur, s) * 36. *
      smoothstep(-.001, .001, d.y) * clear * clear * (1. - uForEnv);
    // Prevailing winds aloft travel steadily even during a street-level gust.
    vec2 slant = d.xz * inversesqrt(h * h + .04);
    vec2 lower = cloudPoint(slant, 1800., vec2(11., 6.)) * (.14 / 1800.);
    vec2 upper = cloudPoint(slant, 4800., vec2(19., 8.)).yx * (.061 / 4800.) + .37;
    float cl = cloudDensity(lower, upper);
    // Trace a short distance towards the light. The difference picks out
    // the illuminated shoulders and the cool shadow below a dense crown.
    vec2 azimuth = uSunDir.xz / max(.05, length(uSunDir.xz));
    vec2 toward = uSunDir.xz * (.015 / (.65 + max(0., uSunDir.y)));
    float ahead = cloudDensity(lower + toward, upper + toward.yx * .45);
    float shade = clamp(.31 + .53 * cl + 1.85 * (cl - ahead), .05, 1.35);
    vec3 lit = (uFillZenith * .4 + uFillHorizon * .32 + uSunCol * .8 * shade) * (1. - uNight * .9);
    lit = mix(zenith * .48 + horizon * .09 + glow * shade, lit, uDaylight);
    lit += uSunCol * s8 * (.48 + .9 * s24) * (1. - cl) * day;
    float opacity = smoothstep(.025, .76, cl) * smoothstep(.0, .16, h);
    c = mix(c, lit, opacity);
    // Keep the fill from the bright top of a deck. From the street we see
    // its grey underside, losing contrast down the long path to the horizon.
    float underside = mix(1., .94 - .38 * sqrt(cl) + .1 * (shade - .62), smoothstep(.0, .13, h));
    float deck = mix(.89 + .21 * cl + .13 * (shade - .62), underside, uDaylight * (1. - uForEnv));
    c = mix(c, horizon * deck * (1. + mix(-.55, 1.45, uDaylight) * h), uOvercast);
    if (uNight > .9 && uForEnv < .5 && clear > 0.) {
      vec2 g = d.xz / (h + .35) * 150.; vec2 id = floor(g);
      float r = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
      c += step(.996, r) * fract(r * 977.) * (1. - smoothstep(.05, .4, length(fract(g) - .5))) *
        smoothstep(.9, 1., uNight) * .19 * (1. - cl) * smoothstep(.05, .3, h) * clear;
    }
    // Broken cloud and open sky occupy a much brighter range than painted
    // surfaces. Keep that range in the HDR reflection and background passes;
    // the diffuse environment is metered separately below.
    if (uForEnv < .5) {
      float halo = (s24 * s8 * s4 + .19 * s4 * s2 * s) * (1. - .94 * opacity);
      float neutral = mix(.24 - .14 * highSun, .035, blue);
      c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))), neutral * (1. - uNight));
      // Join the range fade at the horizon, then recover open-sky radiance.
      float lift = .6 * (1. - blue * (1. - smoothstep(0., .34, h)) - uOvercast * uDaylight);
      c *= 1. + (1. - uNight) * (lift + 4.2 * halo * clear * uDaylight);
      c = distantLand(c, d);
    } else {
      // As a light source: a camera set to daylight sees the blue of the sky much paler than it is ...
      c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))) * vec3(1.03, 1., .95), .45);
      // ... low down there are houses, lit on the side that faces the sun, and trees ...
      float facing = max(0., dot(normalize(d.xz + 1e-4), -azimuth));
      vec3 wall = horizon * vec3(.3, .285, .26) + uSunCol * vec3(.34, .3, .25) * facing * day * smoothstep(0., .25, uSunDir.y);
      c = mix(c, wall, (1. - smoothstep(.1, .5, d.y)) * .72);
      // ... and the lower half is street.
      c = mix(c, horizon * vec3(.2, .19, .175) + uSunCol * vec3(.2, .185, .16) * max(0., uSunDir.y) * day, 1. - smoothstep(-.12, .02, d.y));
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
  /** Geometric solar elevation in degrees, before the twilight shadow adjustment. */
  altitude = 0
  private dir = new THREE.Vector3()
  private solar = new THREE.Vector3()
  private solarColor = new THREE.Color()
  private daylight = { value: 1 }
  private twilight = { value: 0 }
  private clearDay = { value: 0 }
  private fillHorizon = { value: new THREE.Color() }
  private fillZenith = { value: new THREE.Color() }
  private grey = new THREE.Color()
  private forEnv = { value: 0 }
  private bakeTime = { value: 0 }
  private phasePending = true
  private overcast = { value: 0 }
  private capture = new THREE.Scene()
  private source: THREE.Mesh
  private soft: THREE.ShaderMaterial
  private indoor = false
  private pmrem?: THREE.PMREMGenerator
  private lit?: THREE.WebGLRenderTarget
  private stale = true
  private studioBake = ''

  constructor(private scene: THREE.Scene, shadowSize: number) {
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 40, 24),
      new THREE.ShaderMaterial({
        uniforms: {
          ...env, uRidges:ridges, uSunDir: { value: this.solar }, uSunCol: { value: this.solarColor },
          uDaylight: this.daylight, uTwilight: this.twilight, uForEnv: this.forEnv, uBakeTime: this.bakeTime, uOvercast: this.overcast,
          uClearDay: this.clearDay, uFillHorizon: this.fillHorizon, uFillZenith: this.fillZenith,
          uClouds: { value: texture(baseUrl('clouds'), { srgb: false, repeat: true }) },
        } as never, side: THREE.BackSide, depthWrite: false, depthTest: false,
        vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
        fragmentShader: DOME,
      }),
    )
    this.dome.frustumCulled = false
    this.dome.renderOrder = -10
    const outdoor = this.dome.material as THREE.ShaderMaterial
    this.soft = new THREE.ShaderMaterial({
      uniforms: { uSunDir: env.uSunDir, uSunCol: { value: this.sun.color } },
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
    const cover = effectValue(settings, 'overcast')
    if (angle === this.rotation && key === this.key && fill === this.fill && cover === this.overcast.value) return
    this.key = key; this.fill = fill
    if (angle !== this.rotation || cover !== this.overcast.value) {
      this.rotation = angle
      this.overcast.value = cover
      this.set(this.lat, this.hour)
    } else this.power()
  }

  private power() {
    this.sun.intensity = this.keyPower * this.key
    this.scene.environmentIntensity = this.skyPower * this.fill
    // Fog and fallback reflections bypass Three's light list. Follow the key
    // below 7°; keyPower already includes the cloud transmission there.
    const transmission = this.indoor ? 1 : Math.min((1 - this.overcast.value) ** 2, this.keyPower / 4.4)
    env.uSunCol.value.copy(this.sun.color).multiplyScalar(this.key * transmission)
  }

  set(lat: number, hour: number, indoor = this.indoor) {
    this.lat = lat; this.hour = hour
    this.indoor = indoor
    this.source.material = indoor ? this.soft : this.dome.material
    sunDirection(lat, hour, this.solar)
    const alt = Math.asin(THREE.MathUtils.clamp(this.solar.y, -1, 1)) / DEG
    this.altitude = alt
    let i = 0
    while (i < LOOKS.length - 2 && alt > LOOKS[i + 1].alt) i++
    const a = LOOKS[i], b = LOOKS[i + 1], t = Math.min(1, Math.max(0, (alt - a.alt) / (b.alt - a.alt)))
    env.uZenith.value.lerpColors(a.zenith, b.zenith, t)
    env.uHorizon.value.lerpColors(a.horizon, b.horizon, t)
    this.solarColor.lerpColors(a.sun, b.sun, t)
    this.sun.color.copy(this.solarColor)
    env.uNight.value = this.night = lerp(a.night, b.night, t)
    this.keyPower = lerp(a.sunI, b.sunI, t)
    this.skyPower = lerp(a.amb, b.amb, t)
    this.daylight.value = smoothstep(alt, -1.5, 6)
    this.twilight.value = smoothstep(alt, -7, -3.5) * (1 - smoothstep(alt, -2, 5))

    // Only the shadow caster needs a positive elevation. As the beam fades,
    // lift it into a faint sky key on the same bearing. The dome and PMREM
    // keep the real solar path, including the portion below the horizon.
    this.dir.copy(this.solar)
    this.dir.y = Math.max(.06, this.dir.y) + .86 * smoothstep(-alt, 0, 10)
    if (indoor) {
      // Move some of the direct beam into the large source above. In a room
      // the air is lit by the walls, not the bright outdoor horizon.
      const power = 1 - .9 * this.night
      this.dir.y = Math.max(.24, this.dir.y * .72)
      this.dir.z = Math.max(.32, this.dir.z)
      this.keyPower *= .39
      this.skyPower = .92 * power
      this.sun.color.lerp(STUDIO_WHITE, .33 * power)
      env.uHorizon.value.setRGB(.135, .14, .15).multiplyScalar(power)
      env.uZenith.value.setRGB(.27, .29, .33).multiplyScalar(power)
    } else {
      const beam = smoothstep(alt, -1, 3)
      this.sun.color.lerp(NIGHT_KEY, 1 - beam)
      this.keyPower = lerp(.06 + .08 * smoothstep(alt, -12, -4), this.keyPower, beam)
      const cover = this.overcast.value
      if (cover) {
        // Keep the horizon, fog and cloud deck on the same exposure curve.
        const horizon = env.uHorizon.value
        const greyY = horizon.r * .2126 + horizon.g * .7152 + horizon.b * .0722
        // Light scattered from a thick cloud deck is cooler than the low
        // direct beam. Keep the warm authored daylight grade independent.
        this.grey.setRGB(.72, .94, 1.22).multiplyScalar(greyY * .62)
        horizon.lerp(this.grey, cover)
        this.grey.copy(horizon).multiplyScalar(lerp(.45, 2.45, this.daylight.value))
        env.uZenith.value.lerp(this.grey, cover)
        this.keyPower *= (1 - cover) ** 2
        this.skyPower *= 1 + .30 * cover * (1 - this.night)
      }
    }
    // Keep the fill swatches independent of the visible clear-air gradient.
    // Ease in after the last twilight key; a solid deck retains its own curve.
    this.fillHorizon.value.copy(env.uHorizon.value)
    this.fillZenith.value.copy(env.uZenith.value)
    this.clearDay.value = indoor ? 0 : smoothstep(alt, 6, 22) * (1 - this.overcast.value)
    if (this.clearDay.value > 0) {
      env.uHorizon.value.multiply(CLEAR_HORIZON).lerp(this.fillHorizon.value, 1 - this.clearDay.value)
      env.uZenith.value.multiply(CLEAR_ZENITH).lerp(this.fillZenith.value, 1 - this.clearDay.value)
    }
    if (this.rotation) {
      this.dir.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -this.rotation * DEG)
      this.solar.applyAxisAngle(THREE.Object3D.DEFAULT_UP, -this.rotation * DEG)
    }
    this.power()
    this.fog.color.copy(env.uHorizon.value)
    env.uSunDir.value.copy(this.dir).normalize()
    this.sun.position.copy(env.uSunDir.value)
    this.stale = this.phasePending = true
  }

  /** Latch the cloud phase on the simulation tick that changed the light,
   * even when a sparse review defers the actual environment capture. */
  tick(time: number) {
    if (this.phasePending) this.bakeTime.value = time
    this.phasePending = false
  }

  /** Turn the current sky into ambient light and reflections. Cheap to call every frame; it only works when the sky changed. */
  bake(gl: THREE.WebGLRenderer) {
    if (!this.stale) return
    this.tick(env.uTime.value)
    // The closed-stage radiance shader consumes only these two vectors.
    // Outdoor skies also use time-dependent clouds and cannot share this key.
    const key = this.indoor ? [...env.uSunDir.value.toArray(),...this.sun.color.toArray()].join(',') : ''
    if (key && key === this.studioBake && this.lit && this.scene.environment === this.lit.texture) {
      this.stale = false
      return
    }
    this.pmrem ??= new THREE.PMREMGenerator(gl)
    this.forEnv.value = 1
    const old = this.lit
    try { this.lit = this.pmrem.fromScene(this.capture, 0, 0.1, 10) }
    finally { this.forEnv.value = 0 }
    this.scene.environment = this.lit.texture
    this.studioBake = key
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

  setRange(far: number, film = false) {
    // Separate the streaming fade from physical atmospheric extinction. On a
    // short film set a shop 25 m away should not fade into the horizon colour.
    this.fog.near = far * (film ? .61 : .18); this.fog.far = far
    env.uFog.value.set(this.fog.near, this.fog.far)
  }
}
