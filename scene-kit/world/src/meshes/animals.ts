import * as THREE from 'three'
import { chicken, cormorant, crow, duck, gull, heron, parakeet, pelican, pigeon, sparrow, swan, type Made, type Rig } from './animals/birds'
import { cat, cow, dog, goat, squirrel } from './animals/beasts'
import { B, BONES, WIDE, skinOf } from './animals/skin'
export { B, BONES, type Rig }

/** Animals and the coats they come in */
const MAKE = {
  'pigeon': [pigeon, 4], 'crow': [crow, 2], 'sparrow': [sparrow, 2], 'parakeet': [parakeet, 2], 'gull': [gull, 2], 'chicken': [chicken, 2], 'heron': [heron, 1],
  'swan': [swan, 1], 'duck': [duck, 3], 'cormorant': [cormorant, 1], 'pelican': [pelican, 1],
  'cat': [cat, 3], 'dog': [dog, 3], 'cow': [cow, 3], 'goat': [goat, 2], 'squirrel': [squirrel, 3],
} satisfies Record<string, [(q: number, coat?: number) => Made, number]>
export type AnimalId = keyof typeof MAKE
export const ANIMALS = Object.keys(MAKE) as AnimalId[]
export const coats = (id: AnimalId) => MAKE[id][1]

export interface Animal { near: THREE.BufferGeometry; far: THREE.BufferGeometry; rig: Rig }
const made = new Map<string, Animal>()
/** Built on first use and kept. Front towards -z; feet, or the water line of swimmers, at y = 0. */
export function animal(id: AnimalId, coat = 0): Animal {
  const key = `${id}/${coat}`
  let a = made.get(key)
  if (!a) { const make = MAKE[id][0] as (q: number, coat?: number) => Made, n = make(1, coat); made.set(key, (a = { near: n.flesh.done(), far: make(0.3, coat).flesh.done(), rig: n.rig })) }
  return a
}

interface Kind { near: THREE.InstancedMesh; far: THREE.InstancedMesh }
const still = new THREE.Matrix4()
/** Draws up to `size` animals of any kind: two calls for every kind that is about. Fill `bones` (see moves.ts), then `add` each one. */
export class Herd {
  readonly group = new THREE.Group()
  /** WIDE texels for each animal: rows of its bone matrices, then how much of it shows, 0..1 */
  readonly bones: Float32Array
  private tex: THREE.DataTexture
  private skin: ReturnType<typeof skinOf>
  private kinds = new Map<string, Kind>()

  constructor(readonly size: number) {
    this.bones = new Float32Array(WIDE * size * 4)
    this.tex = new THREE.DataTexture(this.bones, WIDE, size, THREE.RGBAFormat, THREE.FloatType)
    this.skin = skinOf(this.tex)
  }
  private kind(id: AnimalId, coat: number) {
    const key = `${id}/${coat}`
    let k = this.kinds.get(key)
    if (!k) {
      const a = animal(id, coat), make = (from: THREE.BufferGeometry) => {
        // The shape is shared, the list of who is who is not.
        const g = new THREE.BufferGeometry()
        for (const n of Object.keys(from.attributes)) g.setAttribute(n, from.attributes[n])
        g.setIndex(from.index)
        g.setAttribute('row', new THREE.InstancedBufferAttribute(new Float32Array(this.size), 1).setUsage(THREE.DynamicDrawUsage))
        const m = new THREE.InstancedMesh(g, this.skin.look, this.size)
        for (let i = 0; i < this.size; i++) m.setMatrixAt(i, still)
        m.customDepthMaterial = this.skin.depth
        m.frustumCulled = false; m.renderOrder = 20; m.receiveShadow = true; m.castShadow = true; m.count = 0; m.name = key
        this.group.add(m)
        return m
      }
      this.kinds.set(key, (k = { near: make(a.near), far: make(a.far) }))
      k.far.castShadow = false
    }
    return k
  }
  /** Is this shape there already? Building one takes some hundredths of a second, so make no more than one per frame. */
  has(id: AnimalId, coat: number) { return made.has(`${id}/${coat}`) }
  begin() { for (const k of this.kinds.values()) k.near.count = k.far.count = 0 }
  add(id: AnimalId, coat: number, row: number, far: boolean) { const k = this.kind(id, coat), m = far ? k.far : k.near; (m.geometry.attributes.row.array as Float32Array)[m.count++] = row }
  end() {
    this.tex.needsUpdate = true
    for (const k of this.kinds.values()) for (const m of [k.near, k.far]) { m.visible = m.count > 0; if (m.visible) m.geometry.attributes.row.needsUpdate = true }
  }
  dispose() {
    for (const k of this.kinds.values()) for (const m of [k.near, k.far]) { m.geometry.dispose(); m.dispose() }
    this.skin.look.dispose(); this.skin.depth.dispose(); this.tex.dispose(); this.group.removeFromParent()
  }
}
