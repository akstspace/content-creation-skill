import { wrapPi } from './geo'
import type { Mode } from './world/roads'

/** Where somebody is, which way they face (radians clockwise from north) and how fast they go (m/s) */
export interface Pose { x: number; z: number; heading: number; speed: number }
/** What the player asks for, each -1..1. */
export interface Input { ahead: number; side: number; sprint: boolean }

/** Somebody or something round that stands in the way: centre and radius */
export interface Round { x: number; z: number; r: number }

/** Free movement: walk, run or ride anywhere that is not a wall, water, a trunk, a car or somebody else. */
export class Roamer implements Pose {
  x = 0; z = 0; heading = 0; speed = 0
  distance = 0
  /** Going backwards, and how far sideways of straight ahead (-1..1) */
  back = false; strafe = 0
  /** Steering of the bicycle, for leaning */
  steer = 0
  /** Speed at which it ran into something during the last update, metres per second; 0 when it did not */
  bump = 0
  private vx = 0; private vz = 0

  /** `others` lists whoever moves about close to a point; walls and what is parked are asked for by place. */
  constructor(private solid: (x: number, z: number) => boolean, private others: () => Iterable<Round> = () => []) {}

  place(p: Pose) { this.x = p.x; this.z = p.z; this.heading = p.heading; this.speed = p.speed; this.vx = Math.sin(p.heading) * p.speed; this.vz = -Math.cos(p.heading) * p.speed; this.steer = 0 }

  /**
   * Which way is out of what a body of this size touches here? Fills `out` with a direction away from it, and says
   * whether it touches anything. A bicycle also has a front wheel, well ahead of its rider.
   */
  private touch(x: number, z: number, r: number, wheel: number) {
    let nx = 0, nz = 0, hit = false
    const probe = (cx: number, cz: number, q: number) => {
      if (this.solid(cx, cz)) hit = true
      for (const k of q > 0.3 ? [1, 0.55] : [1]) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a); if (this.solid(cx + c * q * k, cz + s * q * k)) { hit = true; nx -= c; nz -= s } }
    }
    probe(x, z, r)
    if (wheel) probe(x + Math.sin(this.heading) * wheel, z - Math.cos(this.heading) * wheel, 0.24)
    for (const o of this.near) {
      for (const [cx, cz, q] of wheel ? [[x, z, r], [x + Math.sin(this.heading) * wheel, z - Math.cos(this.heading) * wheel, 0.24]] : [[x, z, r]]) {
        const dx = cx - o.x, dz = cz - o.z, d = Math.hypot(dx, dz)
        // Whoever walked into you does not hold you: getting away is always possible.
        if (d < o.r + q && d < Math.hypot(cx - x + this.x - o.x, cz - z + this.z - o.z) - 1e-6) { hit = true; nx += (dx / (d || 1)) * 8; nz += (dz / (d || 1)) * 8 }
      }
    }
    const l = Math.hypot(nx, nz)
    this.out[0] = l > 0.3 ? nx / l : 0; this.out[1] = l > 0.3 ? nz / l : 0
    return hit
  }
  private out: [number, number] = [0, 0]
  private near: Round[] = []

  /** `cruise` is the speed for a fully pushed stick. */
  update(dt: number, mode: Mode, go: Input, cruise: number) {
    if (dt <= 0) return
    this.bump = 0; this.near.length = 0
    for (const o of this.others()) if (Math.abs(o.x - this.x) < 5 && Math.abs(o.z - this.z) < 5) this.near.push(o)
    const wheel = mode === 'ride' ? 0.62 : 0, r = mode === 'run' ? 0.3 : 0.32
    let stuck = this.touch(this.x, this.z, r, wheel)
    const fx = Math.sin(this.heading), fz = -Math.cos(this.heading)
    if (mode === 'run') {
      const l = Math.hypot(go.ahead, go.side), k = l > 1 ? 1 / l : 1
      const top = (go.sprint ? Math.min(7.2, Math.max(3.9, cruise * 1.7)) : cruise) * (go.ahead < -0.1 ? 0.5 : 1)
      const a = go.ahead * k * top, s = go.side * k * Math.min(top, cruise * 0.8)
      const wx = fx * a - fz * s, wz = fz * a + fx * s
      // Legs push off faster than they brake
      const ease = 1 - Math.exp(-dt * (l > 0.05 ? 5.5 : 8))
      this.vx += (wx - this.vx) * ease; this.vz += (wz - this.vz) * ease
      this.back = go.ahead < -0.1
      this.strafe += ((l > 0.1 ? (go.side * k * (this.back ? -1 : 1)) : 0) - this.strafe) * (1 - Math.exp(-dt * 7))
    } else {
      this.back = false; this.strafe = 0
      let v = this.vx * fx + this.vz * fz
      const top = go.sprint ? cruise * 1.5 : cruise
      if (go.ahead > 0.05) v += (go.ahead * top > v ? 2.1 : -1.2) * dt * Math.min(1, Math.abs(go.ahead * top - v))
      else v -= (go.ahead < -0.05 ? 5 : 1.5 + v * 0.12) * dt // hands off means stop, not roll on
      v = Math.max(0, v)
      if (go.ahead < -0.05 && v < 0.1) v = -0.9 // walk the bike back
      // Tight turns at walking pace, wide ones at speed: about 0.35 g of cornering at most
      this.steer += (go.side - this.steer) * (1 - Math.exp(-dt * 4.5))
      const rate = Math.min(1.5, 3.4 / Math.max(1.2, Math.abs(v))) * Math.min(1, Math.abs(v) / 0.8 + 0.12)
      const was = this.heading
      this.heading = wrapPi(this.heading + this.steer * rate * dt * (v < 0 ? -1 : 1))
      // The handlebar does not turn into a wall.
      if (!stuck && this.touch(this.x, this.z, r, wheel)) this.heading = was
      this.vx = Math.sin(this.heading) * v; this.vz = -Math.cos(this.heading) * v
      this.back = v < 0
    }

    let left = Math.hypot(this.vx, this.vz) * dt
    const x0 = this.x, z0 = this.z, came = Math.hypot(this.vx, this.vz)
    // Small steps, so that nothing thin is ever skipped at speed
    for (let tries = 0; left > 1e-5 && tries < 400; tries++) {
      const v = Math.hypot(this.vx, this.vz)
      if (v < 1e-3) break
      const step = Math.min(left, 0.12), dx = (this.vx / v) * step, dz = (this.vz / v) * step
      left -= step
      if (stuck || !this.touch(this.x + dx, this.z + dz, r, wheel)) {
        this.x += dx; this.z += dz
        if (stuck) stuck = this.touch(this.x, this.z, r, wheel)
        continue
      }
      const [nx, nz] = this.out, into = -(this.vx * nx + this.vz * nz)
      this.bump = Math.max(this.bump, nx || nz ? Math.max(0, into) : v)
      // Straight on there is nowhere to go: that is a stop, not a detour. On foot one can brush along a wall, on a
      // bicycle only when it is hit at a slant.
      const slant = v > 0 ? Math.max(0, into) / v : 1
      if ((!nx && !nz) || into <= 0 || slant > (mode === 'run' ? 0.94 : 0.62)) {
        this.vx = nx * Math.min(0.5, came * 0.08); this.vz = nz * Math.min(0.5, came * 0.08)
        if (mode === 'ride') this.vx = this.vz = 0
        break
      }
      const keep = mode === 'ride' ? 0.97 : 1
      this.vx = (this.vx + nx * into) * keep; this.vz = (this.vz + nz * into) * keep
      const u = Math.hypot(this.vx, this.vz) || 1, sx = (this.vx / u) * step * (u / v), sz = (this.vz / u) * step * (u / v)
      // Scraping along turns the front wheel out of the wall.
      if (mode === 'ride') { const h = Math.atan2(this.vx, -this.vz), was = this.heading; this.heading = wrapPi(was + wrapPi(h - was) * 0.35); if (this.touch(this.x, this.z, r, wheel)) this.heading = was }
      // The surface is made of small squares, so allow a hair's breadth away from it.
      const free = [0, 0.02, 0.06, 0.14].find((q) => !this.touch(this.x + sx + nx * q, this.z + sz + nz * q, r, wheel))
      if (free === undefined) { this.vx = this.vz = 0; break }
      this.x += sx + nx * free; this.z += sz + nz * free
    }
    const moved = Math.hypot(this.x - x0, this.z - z0)
    this.distance += moved
    this.speed += (moved / dt - this.speed) * (1 - Math.exp(-dt * 14))
    if (this.speed < 0.02) this.speed = 0
  }
}
