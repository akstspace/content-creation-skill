import { describe, expect, it } from 'vitest'
import { Object3D } from 'three'
import { Chase } from '../src/chase'
import { Roamer } from '../src/roam'

describe('camera and player', () => {
  it('stay clear of seeded boxes through long walks and rides', () => {
    let seed = 97531
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
    const boxes = Array.from({ length: 60 }, (_, i) => ({ x: i * 20 + 10, z: (rnd() - 0.5) * 12, w: 0.3 + rnd() * 1.5, d: 0.3 + rnd() * 1.5 }))
    const solid = (x: number, z: number) => boxes.some((b) => Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.d)
    const ray = (x: number, _y: number, z: number, tx: number, _ty: number, tz: number) => {
      const n = Math.max(1, Math.ceil(Math.hypot(tx - x, tz - z) / 0.025))
      for (let i = 1; i <= n; i++) if (solid(x + (tx - x) * i / n, z + (tz - z) * i / n)) return (i - 1) / n
      return 1
    }
    const world = { sightline: ray, clearance: ray }
    for (const mode of ['run', 'ride'] as const) {
      const r = new Roamer(solid), camera = new Object3D(), chase = new Chase()
      r.place({ x: 0, z: 0, heading: Math.PI / 2, speed: 0 }); chase.yaw = Math.PI / 2
      let prev = chase.dist
      for (let i = 0; i < 30000; i++) {
        if (mode === 'run') r.heading = Math.PI / 2 + Math.sin(i / 110) * 0.3
        r.update(1 / 30, mode, { ahead: 1, side: mode === 'ride' ? Math.sin(i / 180) * 0.18 : Math.sin(i / 90) * 0.1, sprint: true }, mode === 'run' ? 4 : 9)
        chase.update(1 / 30, camera, { ...r, ground: 0, ride: mode === 'ride' }, 0, 0, 0, world)
        const c = Math.cos(r.heading), s = Math.sin(r.heading), x = r.x + camera.position.x * c - camera.position.z * s, z = r.z + camera.position.x * s + camera.position.z * c
        expect(solid(r.x, r.z), `${mode} player ${i}`).toBe(false)
        expect(solid(x, z), `${mode} camera ${i}`).toBe(false)
        expect(chase.dist - prev, `${mode} camera extension ${i}`).toBeLessThanOrEqual(0.4)
        prev = chase.dist
      }
      expect(r.distance).toBeGreaterThan(1000)
    }
  }, 120000)
})
