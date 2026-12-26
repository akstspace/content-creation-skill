import * as THREE from 'three'
import meta from './base.json'
import { Stack, image, type Meta, type SurfaceMeta } from './load'

/**
 * Every repeating material in the world lives in one texture stack. A layer number picks the material.
 * The first group never changes; the `wall-*` slots are filled with the current country's own materials.
 */
export const SURFACES = [
  'asphalt', 'asphalt-old', 'pavers', 'klinker', 'grass', 'earth', 'cobbles',
  'brick-red', 'brick-dark', 'brick-buff', 'stucco', 'plaster-worn', 'limestone', 'concrete',
  'tiles-clay', 'slate', 'roof-flat', 'quay', 'bark', 'wood', 'metal-painted', 'rust',
  'meadow', 'forest-floor', 'sand', 'ballast', 'court', 'concrete-road',
] as const
export type SurfaceName = (typeof SURFACES)[number]
/** Layers a place may fill with its own walls, roofs and paving. */
export const LOCAL_SLOTS = 14
export const LAYERS = SURFACES.length + LOCAL_SLOTS
export const layer = (n: SurfaceName) => SURFACES.indexOf(n)
export const isBase = (n: string): n is SurfaceName => (SURFACES as readonly string[]).includes(n)

/** How strongly brightness is read as relief, and the average roughness. */
const FEEL: Partial<Record<SurfaceName, [number, number]>> = {
  'asphalt': [0.9, 0.86], 'asphalt-old': [0.7, 0.9], 'pavers': [1.1, 0.88], 'klinker': [1.3, 0.85], 'grass': [1.2, 0.95], 'earth': [1, 0.96], 'cobbles': [1.6, 0.72],
  'brick-red': [1.5, 0.9], 'brick-dark': [1.4, 0.82], 'brick-buff': [1.3, 0.9], 'stucco': [1, 0.92], 'plaster-worn': [0.8, 0.93], 'limestone': [1, 0.85], 'concrete': [0.9, 0.88],
  'tiles-clay': [2, 0.8], 'slate': [1.5, 0.55], 'roof-flat': [1, 0.95], 'quay': [1.6, 0.8], 'bark': [2, 0.95], 'wood': [0.9, 0.62], 'metal-painted': [0.5, 0.5], 'rust': [1.2, 0.85],
  'meadow': [1.4, 0.95], 'forest-floor': [1.5, 0.93], 'sand': [0.9, 0.95], 'ballast': [2, 0.88], 'court': [0.3, 0.82], 'concrete-road': [0.8, 0.88],
}

/** GLSL access: include SURF_GLSL and these uniforms in a patched material. */
export const surf = {
  uSurf: { value: null as THREE.Texture | null },
  uSurfN: { value: null as THREE.Texture | null },
  /** 1/metres in x and y, roughness, unused */
  uSurfA: { value: Array.from({ length: LAYERS }, () => new THREE.Vector4(1, 1, 0.9, 0)) },
  /** 1/average colour, so that tint times texture keeps the tint's own colour on average */
  uSurfB: { value: Array.from({ length: LAYERS }, () => new THREE.Vector3(1, 1, 1)) },
}
export const SURF_GLSL = /* glsl */ `
  precision highp sampler2DArray;
  uniform sampler2DArray uSurf, uSurfN;
  uniform vec4 uSurfA[${LAYERS}];
  uniform vec3 uSurfB[${LAYERS}];
  /** Texture relative to its own average: multiply by the colour you want the surface to have. p is in metres. */
  vec3 surfTone(vec2 p, int l) { return texture(uSurf, vec3(p * uSurfA[l].xy, float(l))).rgb * uSurfB[l]; }
  vec3 surfColor(vec2 p, int l) { return texture(uSurf, vec3(p * uSurfA[l].xy, float(l))).rgb; }
  /** xy = slope, z = height, w = fine contrast */
  vec4 surfBump(vec2 p, int l) { vec4 b = texture(uSurfN, vec3(p * uSurfA[l].xy, float(l))); b.xy = b.xy * 2. - 1.; return b; }
  /** Bend a view-space normal by a slope given along the directions in which p.x and p.y grow. */
  vec3 surfBend(vec3 N, vec3 viewPos, vec2 p, vec2 s) {
    vec3 q0 = dFdx(viewPos), q1 = dFdy(viewPos); vec2 st0 = dFdx(p), st1 = dFdy(p);
    vec3 a = cross(q1, N), b = cross(N, q0);
    vec3 T = a * st0.x + b * st1.x, B = a * st0.y + b * st1.y;
    float d = max(dot(T, T), dot(B, B));
    return d == 0. ? N : normalize(N * sqrt(max(1. - dot(s, s), .05)) + (T * s.x + B * s.y) * inversesqrt(d));
  }`

let stack: Stack | null = null
const urls = import.meta.glob('./base/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>
export const baseUrl = (n: string) => urls[`./base/${n}.webp`]
const M = meta as unknown as Meta

/** Average colour of a base surface, linear. */
export const natural = (n: SurfaceName) => new THREE.Color(...(M[n] as SurfaceMeta).mean)

export function describe(l: number, m: SurfaceMeta, rough = 0.9) {
  surf.uSurfA.value[l].set(1 / m.m[0], 1 / m.m[1], m.rough ?? rough, 0)
  surf.uSurfB.value[l].set(1 / Math.max(0.01, m.mean[0]), 1 / Math.max(0.01, m.mean[1]), 1 / Math.max(0.01, m.mean[2]))
}

/** Decode and upload the fixed surfaces. Call once, before the first world is shown. Relief may be coarser than colour. */
export async function loadSurfaces(gl: THREE.WebGLRenderer, size = 1024, relief = size, local = true) {
  if (stack) return
  stack = new Stack(size, local ? LAYERS : SURFACES.length, { bumps: relief })
  const imgs = await Promise.all(SURFACES.map((n) => image(baseUrl(n))))
  stack.fill(gl, SURFACES.map((n, l) => { describe(l, M[n] as SurfaceMeta, FEEL[n]?.[1]); return { layer: l, img: imgs[l], bump: FEEL[n]?.[0] ?? 1 } }))
  surf.uSurf.value = stack.color.texture
  surf.uSurfN.value = stack.bumps!.texture
}

/** Put a country's own materials into the free slots; returns name to layer. */
export async function loadLocal(gl: THREE.WebGLRenderer, items: { name: string; url: string; meta: SurfaceMeta }[]) {
  const imgs = await Promise.all(items.slice(0, LOCAL_SLOTS).map((i) => image(i.url)))
  const at = new Map<string, number>()
  stack!.fill(gl, imgs.map((img, i) => { const l = SURFACES.length + i; describe(l, items[i].meta); at.set(items[i].name, l); return { layer: l, img, bump: items[i].meta.bump ?? 1.2 } }))
  return at
}
