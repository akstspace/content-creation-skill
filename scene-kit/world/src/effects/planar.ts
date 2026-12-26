import * as THREE from 'three'
import { Mirror } from '../world/water'
import { env } from '../world/materials'
import { fx } from './controls'
import { CAUSTICS } from './caustics'

/** Horizontal, opaque studio receiver. Heading in radians clockwise from -Z, dimensions in metres. */
export class PlanarSurface {
  private readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  private readonly mirror: Mirror
  private readonly size = new THREE.Vector2()
  private readonly frustum = new THREE.Frustum()
  private readonly vp = new THREE.Matrix4()
  private readonly hide: THREE.Object3D[] = []
  private disposed = false

  constructor(scene: THREE.Scene, x: number, y: number, z: number, width: number, depth: number,
    heading: number, colour: number, reflectivity: number, roughness: number, waterDepth = 0) {
    const view = {
      uMirror: { value: null as THREE.Texture | null }, uMirrorM: { value: new THREE.Matrix4() }, uHasMirror: { value: 0 },
    }
    const material = new THREE.ShaderMaterial({
      lights: true,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...view,
        uBase: { value: new THREE.Color(colour) }, uStrength: { value: THREE.MathUtils.clamp(reflectivity, 0, 1) },
        uRoughness: { value: THREE.MathUtils.clamp(roughness, 0, 1) },
        uWaterDepth: { value: waterDepth }, uTime: env.uTime, uNight: env.uNight, uSunDir: env.uSunDir,
        uCaustics: fx.uCaustics, uSunCol: env.uSunCol,
      },
      vertexShader: THREE.ShaderLib.shadow.vertexShader
        .replace('#include <common>', '#include <common>\nuniform mat4 uMirrorM; varying vec4 vMirror; varying vec3 vSurface;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvSurface = (modelMatrix * vec4(transformed, 1.)).xyz; vMirror = uMirrorM * vec4(vSurface, 1.);'),
      fragmentShader: /* glsl */ `
        #include <common>
        #include <bsdfs>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        uniform sampler2D uMirror;
        uniform vec3 uBase;
        uniform float uStrength, uRoughness, uHasMirror;
        uniform float uWaterDepth, uTime, uNight, uCaustics;
        uniform vec3 uSunDir, uSunCol;
        varying vec3 vSurface;
        varying vec4 vMirror;
        ${CAUSTICS}
        void main() {
          float shadow = getShadowMask();
          vec3 c = uBase * mix(.59, 1., shadow);
          vec3 eye = normalize(cameraPosition - vSurface);
          float grazing = pow(1. - clamp(eye.y, 0., 1.), 5.);
          vec2 ripple = vec2(0.);
          if (uWaterDepth > 0.) {
            vec3 ray = refract(-eye, vec3(0., 1., 0.), .75);
            vec3 light = refract(-uSunDir, vec3(0., 1., 0.), .75);
            float path = uWaterDepth / max(.6, -light.y);
            vec2 bed = vSurface.xz + ray.xz * uWaterDepth / max(.6, -ray.y);
            float caustic = causticLight(bed - light.xz * path, uTime, path);
            c += uBase * uSunCol * shadow * (1.-uNight) * smoothstep(.03,.38,uSunDir.y)
               * caustic * uCaustics * exp(-.9 * path);
            ripple = sin(vSurface.xz * 11. + uTime * 2.4) + .5 * sin(vSurface.zx * 19. - uTime * 3.1);
          }
          if (uHasMirror > .5 && vMirror.w > 0.) {
            vec2 uv = vMirror.xy / vMirror.w + .003 * ripple;
            float radius = float(textureSize(uMirror, 0).y) * .075 * uRoughness * uRoughness;
            float weight = mix(uStrength, 1., grazing * (1. - uRoughness));
            c = mix(c, textureLod(uMirror, uv, log2(1. + radius)).rgb, weight);
          }
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), material)
    this.mesh.position.set(x, y, z)
    this.mesh.rotation.y = -heading
    this.mesh.receiveShadow = true
    this.mirror = new Mirror(1, 1, 0, false, { receiver: this.mesh, level: y, ...view })
    scene.add(this.mesh)
  }

  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    if (this.disposed || !this.mesh.visible || this.mesh.parent !== scene || !camera.layers.test(this.mesh.layers)
      || this.mesh.material.uniforms.uStrength.value === 0) return
    camera.updateWorldMatrix(true, false)
    this.mesh.updateWorldMatrix(true, false)
    this.frustum.setFromProjectionMatrix(this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (!this.frustum.intersectsObject(this.mesh)) return
    const { x, y } = renderer.getDrawingBufferSize(this.size)
    const scale = Math.min(.5, 1536 / Math.max(x, y, 1))
    this.mirror.setSize(Math.ceil(x * scale), Math.ceil(y * scale))
    this.mirror.update(renderer, scene, camera, this.hide)
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.mesh.removeFromParent()
    this.mirror.dispose()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
