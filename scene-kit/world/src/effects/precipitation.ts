import * as THREE from 'three'
import { env } from '../world/materials'
import { fx } from './controls'
import { FOG } from './fog'

interface Weather {
  rain: number; snow: number; hail: number
  wind: number; windDirection: number; gusts: number
  windTravel?: number; drift?: number[]
  seed: number; groundY: number
}

// Radius in metres, then rain, snow and hail paths at full strength. Small
// drops are visible nearby; only a fraction of them resolve across a street.
const BANDS = [
  [4, 3900, 1600, 700],
  [10, 54600, 10200, 3400],
  [23, 112000, 20800, 7600],
]
const LIMIT = 16384, STRIDE = 10
const { smoothstep, clamp } = THREE.MathUtils

function sample(key: number) {
  let h = Math.imul(key ^ (key >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Select the periodic copy nearest the view. Its coordinates stay fixed as
// the camera moves. A copy can change only outside the spherical fade.
function nearest(value: number, centre: number, period: number) {
  return value + period * Math.round((centre - value) / period)
}

const VERTEX = /* glsl */ `
  attribute vec4 drop, trail;  // head and optical radius; displacement and opacity
  attribute vec2 appearance;   // rain, snow or hail; variation among drops
  uniform float uHeight, uNight;
  uniform vec2 uLens;
  uniform vec3 uSunCol, uBeamCol[4];
  uniform vec4 uBeamPos[4];
  uniform int uBeamCount;
${FOG}
  varying vec4 vProfile, vLight;

  void main() {
    vec3 ray = drop.xyz - cameraPosition;
    vec3 head = mat3(viewMatrix) * ray, path = mat3(viewMatrix) * trail.xyz;
    // Project the flight direction, including the radial component when
    // looking up or down. Each end still has its own depth for occlusion.
    vec2 motion = path.xy - head.xy * (path.z / head.z);
    float span = length(motion);
    vec2 along = span > .00001 ? motion / span : vec2(0., 1.);
    vec2 across = vec2(along.y, -along.x);
    float kind = appearance.x;
    float pixel = -2. * head.z / (uHeight * projectionMatrix[1][1]);
    float filterWidth = pixel * (kind < .5 ? .96 : 1.48);
    float blur = min(12., uLens.y * abs(1. + uLens.x / head.z)) * pixel;
    float sharp = length(vec2(drop.w, filterWidth));
    float radius = length(vec2(sharp, blur));
    float coverage = drop.w / sharp;
    float spread = (sharp / radius) * (sharp + span) / (radius + span);
    vec3 p = head + path * (.5 + .5 * position.y);
    p.xy += (across * position.x + along * position.y) * radius;
    gl_Position = projectionMatrix * vec4(p, 1.);
    float halfSpan = .5 * span / radius;
    vProfile = vec4(position.x, position.y * (1. + halfSpan), halfSpan, kind);

    float back = max(0., dot(normalize(ray), uSunDir));
    vec3 light = mix(vec3(.57, .63, .69), vec3(.038, .054, .081), uNight) + .56 * uHorizon;
    light += uSunCol * (.18 + 1.3 * pow(back, 6.)) * (1. - uNight);
    for (int i = 0; i < uBeamCount; i++) {
      vec3 delta = uBeamPos[i].xyz - drop.xyz;
      light += uBeamCol[i] * (.105 / (3. + dot(delta, delta)));
    }
    light *= .76 + .56 * appearance.y;
    vLight = vec4(applyFog(light, head), trail.w * spread * (kind < .5 ? sqrt(coverage) : coverage));
  }`

const FRAGMENT = /* glsl */ `
  uniform sampler2D tDepth;
  varying vec4 vProfile, vLight;
  void main() {
    if (gl_FragCoord.z > texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r) discard;
    float x = vProfile.x, y = vProfile.y, h = vProfile.z;
    float cap = max(0., abs(y) - h);
    float r2 = x * x + cap * cap;
    float t = .5 + .5 * y / (h + 1.);
    float alpha;
    if (vProfile.w < .5) {
      // Soft shutter ends and a glint along the denser leading edge.
      alpha = exp2(-4.6 * r2) * (1. - .68 * t * t) * (1. - smoothstep(.72, 1., t));
    } else if (vProfile.w < 1.5) {
      // A tumbling flake has a diffuse, slightly uneven silhouette.
      alpha = 1. - smoothstep(.04, .98, r2 + .18 * x * y / (1. + h));
    } else {
      // Ice retains a compact bright core ahead of its short blur.
      float dy = y + h;
      alpha = (1. - smoothstep(.2, 1., r2)) * (.34 * (1. - t) + .75 * exp2(-dy * dy));
    }
    gl_FragColor = vec4(vLight.rgb, alpha * vLight.a);
  }`

function batch() {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  const paths = new THREE.InstancedInterleavedBuffer(new Float32Array(LIMIT * STRIDE), STRIDE)
  paths.setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('drop', new THREE.InterleavedBufferAttribute(paths, 4, 0))
  geometry.setAttribute('trail', new THREE.InterleavedBufferAttribute(paths, 4, 4))
  geometry.setAttribute('appearance', new THREE.InterleavedBufferAttribute(paths, 2, 8))
  const viewport = new THREE.Vector4(), height = { value: 1 }
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uHeight: height, tDepth: { value:null }, uLens: { value:null }, uCameraWorld: { value:null },
      uBeamPos: { value:null }, uBeamCol: { value:null }, uBeamCount: { value:0 },
      uFogDensity: fx.uFogDensity, uFogHeight: fx.uFogHeight, uFogBase: fx.uFogBase,
      uStudio: { value:false }, uWeatherTime: env.uTime,
      uSunCol: env.uSunCol, uSunDir: env.uSunDir, uHorizon: env.uHorizon, uNight: env.uNight,
    },
    vertexShader: VERTEX, fragmentShader: FRAGMENT,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'precipitation'
  mesh.frustumCulled = false
  mesh.renderOrder = 40
  mesh.onBeforeRender = renderer => { height.value = renderer.getCurrentViewport(viewport).w }
  return { mesh, paths }
}

/** One transparent draw. The caller runs lazy Three construction on the film
 * render-cache stream; sampling itself never consumes the world's RNG. */
export class Precipitation {
  private field?: ReturnType<typeof batch>
  private layer?: THREE.WebGLRenderTarget
  private clear = new THREE.Color()
  private disposed = false

  constructor(private scene: THREE.Scene) {}

  hide() {
    if (this.field) this.field.mesh.visible = false
  }

  /** Premultiplied linear colour after the opaque scene has resolved its MSAA
   * depth. A drop in focus stays sharp even against blurred, fogged scenery. */
  draw(gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, depth: THREE.DepthTexture,
    lens: THREE.Vector2, beams: THREE.Vector4[], colours: THREE.Color[], count: number) {
    if (!this.field?.mesh.visible) return null
    const { width, height } = depth.image
    if (!width || !height) return null
    const target = this.layer ??= new THREE.WebGLRenderTarget(width, height, { type:THREE.HalfFloatType, depthBuffer:false })
    target.setSize(width, height)
    const u = this.field.mesh.material.uniforms
    u.tDepth.value = depth; u.uCameraWorld.value = camera.matrixWorld; u.uLens.value = lens
    u.uBeamPos.value = beams; u.uBeamCol.value = colours; u.uBeamCount.value = count
    const alpha = gl.getClearAlpha(), old = gl.getRenderTarget()
    gl.getClearColor(this.clear)
    try {
      gl.setRenderTarget(target)
      gl.setClearColor(0, 0); gl.clear(true, false, false)
      gl.render(this.scene, camera)
    } finally {
      gl.setClearColor(this.clear, alpha)
      gl.setRenderTarget(old)
    }
    return target.texture
  }

  update(camera: THREE.PerspectiveCamera, time: number, state: Weather) {
    if (this.disposed) return
    const { rain, snow, hail, wind, windDirection, gusts, seed, groundY } = state
    if (!(rain > 0 || snow > 0 || hail > 0) || !Number.isFinite(time)) return this.hide()
    if (!this.field) {
      this.field = batch()
      this.scene.add(this.field.mesh)
    }
    const { mesh, paths } = this.field, data = paths.array
    camera.updateWorldMatrix(true, false)
    const eye = camera.matrixWorld.elements, m = camera.matrixWorldInverse.elements, p = camera.projectionMatrix.elements
    const bearing = windDirection * Math.PI / 180, east = Math.sin(bearing), south = -Math.cos(bearing)
    const travel = state.windTravel ?? wind * time
    const [alongX,alongZ,eddyX,eddyZ] = state.drift ?? [travel*east,travel*south,travel*east*gusts,travel*south*gusts]
    const near = Math.max(.4, camera.near + .22, .17 * p[5])
    let count = 0
    for (const band of BANDS) {
      // Bias the volume forward to spend the sample budget inside the lens.
      const r = band[0], width = r * 2
      const cx = eye[12] - .56 * r * m[2], cy = eye[13] - .56 * r * m[6], cz = eye[14] - .56 * r * m[10]
      for (let kind = 0; kind < 3; kind++) {
        const flake = kind === 1, ice = kind === 2
        const amount = clamp(flake ? snow : ice ? hail : rain, 0, 1)
        const n = band[kind + 1] * amount, life = flake ? 5 : 3
        const salt = Math.imul(seed ^ Math.imul(r * 3 + kind, 0xc2b2ae35), 0x9e3779b1)
        // Extend the bottom of the hail volume by the distance a stone
        // would have fallen during a bounce. Keep the top seam out of view.
        const extra = ice ? 6.4 : 0
        for (let i = 0; i < n && count < LIMIT; i++) {
          const id = salt ^ Math.imul(i + 1, 0x85ebca77)
          // Stagger short flights, fading at both ends. Horizontal positions
          // follow integrated wind; the shutter uses its instantaneous speed.
          const cycle = time / life + sample(id)
          const epoch = Math.floor(cycle), age = (cycle - epoch - .5) * life
          const key = id ^ Math.imul(epoch, 0x27d4eb2d)
          const size = sample(key + 1), grain = sample(key + 2)
          const fall = flake ? .53 + size * .82 : ice ? 9 + size * 6 : 5.4 + size * 4.1
          const drag = (flake ? 1.3 : ice ? 1.65 : 2.25) + .65 * grain, cross = (sample(key + 3) - .5) * .32
          const speed = wind * drag, side = speed * gusts * cross
          let vx = speed * east - side * south, vz = speed * south + side * east, vy = -fall
          let x = width * sample(key + 4) + drag * (alongX - cross * eddyZ)
          let z = width * sample(key + 5) + drag * (alongZ + cross * eddyX)
          let y = (width + extra) * sample(key + 6) + age * vy
          const radius = flake ? .003 + .008 * size * size : ice ? .006 + .007 * size : .00055 + .0013 * size * size
          let opacity = flake ? .84 : ice ? .9 : (.095 + .14 * grain) * (.66 + .34 * amount)
          // Seconds of visible trail. Integrate the full shutter for rain;
          // ice and snow retain much stronger, compact highlights.
          let shutter = flake ? .006 : ice ? .005 : 1 / 60
          if (flake) {
            const a = age * (2 + size) + 6.28 * grain, b = 1.37 * a + 3.1 * size
            const sway = Math.cos(b), lift = Math.sin(b), rate = 1.37 * (2 + size)
            x += .16 * Math.sin(a); z += .13 * sway; y += .055 * lift
            vx += .16 * (2 + size) * Math.cos(a); vz -= .13 * rate * lift; vy += .055 * rate * sway
            opacity *= .77 + .23 * Math.cos(a * 2.2)
          }
          y = nearest(y, cy - extra / 2, width + extra)
          if (y < groundY + radius) {
            if (!ice) continue
            const t = (groundY + radius - y) / fall, duration = .17 + .25 * grain
            if (t >= duration) continue
            const kickX = (sample(key + 7) - .5) * 2.4 - .55 * vx, kickZ = (sample(key + 8) - .5) * 2.4 - .55 * vz
            x += kickX * t; z += kickZ * t; y = groundY + radius + 4.905 * t * (duration - t)
            vx += kickX; vz += kickZ; vy = 4.905 * (duration - 2 * t)
            shutter = Math.min(shutter, t)
            opacity *= 1 - smoothstep(t / duration, .78, 1)
          }
          x = nearest(x, cx, width); z = nearest(z, cz, width)
          const d2 = ((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (r * r)
          if (d2 >= 1) continue
          // Reject off-camera paths before upload. Leave room for the tip
          // of a streak when its head has already passed the frame edge.
          const dx = x - eye[12], dy = y - eye[13], dz = z - eye[14]
          const depth = -(dx * m[2] + dy * m[6] + dz * m[10])
          if (depth <= near || depth > camera.far + .25 ||
              Math.abs((dx * m[0] + dy * m[4] + dz * m[8]) * p[0] - depth * p[8]) > depth + .25 * p[0] ||
              Math.abs((dx * m[1] + dy * m[5] + dz * m[9]) * p[5] - depth * p[9]) > depth + .25 * p[5]) continue
          opacity *= (1 - smoothstep(d2, .4, 1)) * smoothstep(depth, near, 3 * near)
          if (!flake && !ice) opacity *= .17 + .83 * smoothstep(depth, 1.3, 5)
          opacity *= (1 - smoothstep(Math.abs(age) / life, .37, .5)) * smoothstep(n - i, 0, .04 * band[kind + 1])
          if (opacity < .002) continue
          const o = count++ * STRIDE
          data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = radius
          data[o + 4] = -vx * shutter; data[o + 5] = -vy * shutter; data[o + 6] = -vz * shutter
          data[o + 7] = opacity; data[o + 8] = kind; data[o + 9] = grain
        }
      }
    }
    mesh.geometry.instanceCount = count
    mesh.visible = count > 0
    paths.clearUpdateRanges()
    if (count) {
      paths.addUpdateRange(0, count * STRIDE)
      paths.needsUpdate = true
    }
  }

  dispose() {
    this.disposed = true
    if (!this.field) return
    const { mesh } = this.field
    mesh.removeFromParent()
    mesh.geometry.dispose()
    mesh.material.dispose()
    this.layer?.dispose(); this.layer = undefined
    this.field = undefined
  }
}
