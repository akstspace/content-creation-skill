import * as THREE from 'three'
import meta from './base.json'
import { Stack, image, type Meta, type OpeningMeta } from './load'

/** Windows, doors and shopfronts of the place you are in, and the rooms behind their glass. */
export const OPENINGS = 48
/** Shopfronts are looked at from close by and are four times as wide as a window, so they have a sharper stack of their own. Their layers follow after OPENINGS. */
export const SHOPS = 16
export const ROOMS = [
  'home-books', 'home-plants', 'home-table', 'home-green', 'home-kitchen', 'home-study', 'home-bed', 'home-hall', 'home-sheer', 'home-linen', 'home-roller', 'home-blinds',
  'in-desks', 'in-meeting', 'in-floor', 'in-lobby', 'in-glass', 'in-plants', 'in-store', 'in-kitchen',
  'in-bakery', 'in-boutique', 'in-cafe', 'in-books', 'in-grocery', 'in-pharmacy', 'in-salon', 'in-restaurant', 'in-hardware', 'in-flowers', 'in-bar', 'in-phones',
]
/** Where each kind of room starts in ROOMS and how many there are: homes to look into, homes behind curtains or blinds, offices, shops */
export const ROOM_KINDS = { home: [0, 8], drawn: [8, 4], office: [12, 8], shop: [20, 12] } as const

const sizes = new THREE.DataTexture(new Float32Array((OPENINGS + SHOPS) * 4).fill(1), OPENINGS + SHOPS, 1, THREE.RGBAFormat, THREE.FloatType)
sizes.needsUpdate = true
export const open = {
  uOpen: { value: null as THREE.Texture | null },
  uShops: { value: null as THREE.Texture | null },
  uRooms: { value: null as THREE.Texture | null },
  /** One texel per layer: width, height in metres, share of glass, unused */
  uOpenT: { value: sizes },
  /** What each shopfront sells, -1 where the picture does not tell; 1 in countries without bars on the street */
  uShopTrade: { value: new Array<number>(SHOPS).fill(-1) }, uDry: { value: 0 },
}
const urls = import.meta.glob('./base/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>
const M = meta as unknown as Meta
let doors: Stack | null = null, shops: Stack | null = null, rooms: Stack | null = null

export interface OpeningPic { name: string; url: string; meta: OpeningMeta }
/** A base opening by name, for countries that use one. */
export const baseOpening = (name: string): OpeningPic | null => (M[name]?.as === 'opening' ? { name, url: urls[`./base/${name}.webp`], meta: M[name] as OpeningMeta } : null)

export async function loadRooms(gl: THREE.WebGLRenderer, size = 512) {
  if (rooms) return
  rooms = new Stack(size, ROOMS.length, { repeat: false })
  const imgs = await Promise.all(ROOMS.map((n) => image(urls[`./base/${n}.webp`])))
  rooms.fill(gl, imgs.map((img, layer) => ({ layer, img })))
  open.uRooms.value = rooms.color.texture
}
async function put(gl: THREE.WebGLRenderer, stack: Stack, list: OpeningPic[], first: number) {
  const imgs = await Promise.all(list.map((o) => image(o.url)))
  stack.fill(gl, imgs.map((img, layer) => { const m = list[layer].meta; (sizes.image.data as Float32Array).set([m.size[0], m.size[1], m.glass, 0], (first + layer) * 4); return { layer, img } }))
  sizes.needsUpdate = true
}
/** Replace the current windows and doors; the layer is the position in the list. */
export async function loadOpenings(gl: THREE.WebGLRenderer, list: OpeningPic[], size = 512) {
  doors ??= new Stack(size, OPENINGS, { repeat: false })
  await put(gl, doors, list.slice(0, OPENINGS), 0)
  open.uOpen.value = doors.color.texture
  if (!open.uShops.value) await loadShops(gl, [], 4)
}
/** Replace the current shopfronts; the layer is OPENINGS plus the position in the list. */
export async function loadShops(gl: THREE.WebGLRenderer, list: OpeningPic[], size = 1024) {
  if (!shops || shops.size < size) { shops?.dispose(); shops = new Stack(size, SHOPS, { repeat: false }) }
  if (list.length) await put(gl, shops, list.slice(0, SHOPS), OPENINGS)
  open.uShops.value = shops.color.texture
}
