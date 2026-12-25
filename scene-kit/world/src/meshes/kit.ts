import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { SURF_GLSL, layer, natural, surf, type SurfaceName } from '../textures/surfaces'
import { env } from '../world/materials'

/**
 * Finish of one part.
 * - `color` sRGB hex. With `surf` it is the average colour the textured surface should have; leave it out to keep the
 *   texture's own colour.
 * - `glow` 0..1 lights up after dark (lamp heads), above 1 it is always lit (signals, screens).
 * - `paint: true` takes the instance colour: car bodies, awnings. Everything else ignores it.
 */
export interface Finish { color?: number; rough?: number; metal?: number; glow?: number; surf?: SurfaceName; paint?: boolean }

const v3 = (p: THREE.Vector3 | [number, number, number]) => (Array.isArray(p) ? new THREE.Vector3(...p) : p)

/** Collects parts in metres and bakes them into one geometry for the shared `solid` material. */
export class MeshKit {
  private parts: THREE.BufferGeometry[] = []

  add(g: THREE.BufferGeometry, f: Finish, m?: THREE.Matrix4) {
    let q = g.index ? g.toNonIndexed() : g.clone()
    if (m) q = q.applyMatrix4(m)
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k)
    if (!q.attributes.normal) q.computeVertexNormals()
    const n = q.attributes.position.count, c = f.color === undefined && f.surf ? natural(f.surf) : new THREE.Color(f.color ?? 0xffffff), col = new Float32Array(n * 3), s = new Float32Array(n * 4)
    const l = f.surf ? layer(f.surf) : -1, glow = f.paint ? -1 : f.glow ?? 0
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); s.set([l, f.rough ?? 0.7, f.metal ?? 0, glow], i * 4) }
    q.setAttribute('color', new THREE.BufferAttribute(col, 3))
    q.setAttribute('surf', new THREE.BufferAttribute(s, 4))
    this.parts.push(q)
    return this
  }
  /** Box centred on x, y, z with rounded edges of radius r (0 for sharp). */
  box(w: number, h: number, d: number, r: number, f: Finish, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)
    return this.add(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), f, m)
  }
  /** Upright cylinder or cone from y0 to y1. */
  post(r0: number, r1: number, y0: number, y1: number, f: Finish, x = 0, z = 0, seg = 16) {
    return this.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), f)
  }
  /** Tube through points: straight between two, smooth through more. */
  tube(pts: (THREE.Vector3 | [number, number, number])[], r: number, f: Finish, seg = 24, sides = 10) {
    const p = pts.map(v3)
    const c = p.length === 2 ? new THREE.LineCurve3(p[0], p[1]) : new THREE.CatmullRomCurve3(p, false, 'centripetal')
    return this.add(new THREE.TubeGeometry(c as THREE.Curve<THREE.Vector3>, p.length === 2 ? 1 : seg, r, sides), f)
  }
  /** Spin a [radius, y] outline round the vertical axis. */
  lathe(rows: [number, number][], f: Finish, x = 0, z = 0, seg = 24) {
    return this.add(new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), seg).translate(x, 0, z), f)
  }
  /** Push a 2D shape out along +z by depth, bevelled. Place it with a matrix. */
  extrude(shape: THREE.Shape, depth: number, bevel: number, f: Finish, m?: THREE.Matrix4, curve = 12) {
    return this.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: curve }), f, m)
  }
  ball(r: number, f: Finish, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 16) {
    return this.add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * 0.7)).scale(sx, sy, sz).translate(x, y, z), f)
  }
  /** Copy everything added so far, moved by m. Handy for four wheels or two rows of slats. */
  repeat(m: THREE.Matrix4) { this.parts.push(...this.parts.map((p) => p.clone().applyMatrix4(m))); return this }
  /** Add another kit's parts, moved by m. */
  include(k: MeshKit, m = new THREE.Matrix4()) { this.parts.push(...k.parts.map((p) => p.clone().applyMatrix4(m))); return this }
  done(): THREE.BufferGeometry {
    const g = mergeVertices(mergeGeometries(this.parts)!, 1e-5)
    g.computeBoundingSphere(); g.computeBoundingBox()
    return g
  }
}

/**
 * Something placed many times. Origin on the ground, front towards -z, metres.
 * `far` replaces `near` beyond `swap` metres; keep it to a few hundred triangles or fewer.
 */
export interface Proto { near: THREE.BufferGeometry; far: THREE.BufferGeometry; swap: number; /** not drawn past this distance */ cull: number }

/** One material for all kit geometry: textures by layer, projected from the side the surface faces. */
export const solid = new THREE.MeshStandardMaterial({ vertexColors: true })
solid.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, env, surf)
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 surf; varying vec4 vSurf; varying vec3 vOp, vOn, vPaint;')
    .replace('#include <color_vertex>', `vColor = vec4(1.);
      vPaint = vec3(1.);
      #ifdef USE_INSTANCING_COLOR
        vPaint = instanceColor.rgb;
      #endif
      vColor.rgb = color.rgb * (surf.w < -.5 ? vPaint : vec3(1.));`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf; vOp = position; vOn = normal;')
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `#include <common>\n${SURF_GLSL}\nuniform float uNight; varying vec4 vSurf; varying vec3 vOp, vOn, vPaint;
      vec2 kitUv() { vec3 a = abs(vOn); return a.y > a.x && a.y > a.z ? vOp.xz : a.x > a.z ? vOp.zy : vOp.xy; }`)
    .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb;
      int kl = int(vSurf.x + .5); vec2 kp = kitUv(); vec4 kb = vec4(0.);
      if (vSurf.x > -.5) { diffuseColor.rgb *= surfTone(kp, kl); kb = surfBump(kp, kl); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vSurf.y + kb.w * .15, .04, 1.);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.z;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (vSurf.x > -.5) normal = surfBend(normal, -vViewPosition, kp, kb.xy);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vSurf.w > 0.) totalEmissiveRadiance += vColor.rgb * (vSurf.w > 1. ? vSurf.w : vSurf.w * uNight * 6.);')
}
solid.customProgramCacheKey = () => 'solid'
