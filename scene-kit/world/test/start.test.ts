import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { Chase } from '../src/chase'
import { startAt } from '../src/start'
import { Roads } from '../src/world/roads'
import { Cls } from '../src/world/types'

describe('where one starts', () => {
  const roads = new Roads()
  roads.add('a', 0, 0, 400, new Float32Array([200, 0, 200, 400, 6, Cls.Minor, 0, 0]), new Float32Array(), [])
  it('is in the nearest street, along it, on the side one keeps to', () => {
    const right = startAt(230, 150, roads, () => false, 'ride', false), left = startAt(230, 150, roads, () => false, 'ride', true)
    expect(Math.abs(Math.sin(right.heading))).toBeLessThan(1e-6); expect(right.speed).toBe(0)
    expect(Math.abs(right.x - 200)).toBeLessThan(3); expect((right.x - 200) * (left.x - 200)).toBeLessThan(0)
  })
  it('is clear of obstacles and does not face a wall', () => {
    const solid = (x: number, z: number) => (Math.abs(x - 200) < 5 && Math.abs(z - 150) < 1.5) || z > 158
    const p = startAt(200, 153, roads, solid, 'run', false)
    for (let i = 0; i < 12; i++) expect(solid(p.x + Math.cos(i) * 0.7, p.z + Math.sin(i) * 0.7)).toBe(false)
  })
  it('also works where there is no street at all', () => { const p = startAt(5000, 5000, roads, () => false, 'run', false); expect([p.x, p.z]).toEqual([5000, 5000]) })
})

describe('camera from behind', () => {
  const open = { sightline: () => 1, clearance: () => 1 }, me = { x: 10, z: 20, heading: 0, speed: 0, ground: 0, ride: false }
  const run = (c: Chase, cam: THREE.Object3D, o = open, s = me, n = 240) => { for (let i = 0; i < n; i++) c.update(1 / 60, cam, s, 0, 9, 0, o) }
  it('stays at the chosen distance, and comes closer when something is in the way', () => {
    const c = new Chase(4), cam = new THREE.Object3D()
    run(c, cam); expect(c.dist).toBeCloseTo(4, 1); expect(cam.position.z).toBeGreaterThan(3); expect(cam.position.y).toBeGreaterThan(1.6)
    run(c, cam, { ...open, clearance: () => 0.4 }, me, 1); expect(c.dist).toBeLessThan(1.6)
    run(c, cam, { ...open, sightline: () => 0 }, me, 1); expect(c.inside).toBe(true)
  })
  it('swings behind a bicycle under way, but never moves on its own when one stands still', () => {
    const c = new Chase(), cam = new THREE.Object3D(); c.yaw = 1
    run(c, cam, open, { ...me, ride: true }); expect(c.yaw).toBe(1)
    run(c, cam, open, { ...me, ride: true, speed: 5 }); expect(c.yaw).toBeCloseTo(0, 1)
  })
})
