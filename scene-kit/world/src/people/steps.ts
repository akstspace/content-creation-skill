import { clamp, runBlend, stepRate } from '../body/gait'
import { land } from '../world/land'

const TAU = Math.PI * 2
const ease = (t: number) => t * t * (3 - 2 * t)
const wrap = (a: number) => a - TAU * Math.round(a / TAU)
/** How far the heel has come up when the toes leave the ground, radians */
const TOE_OFF = 0.74

/** One foot in the street. x, z is the ball of the foot; while it is on the ground those two never change. */
export interface Foot { x: number; z: number; /** height of the ground below it */ y: number; yaw: number; air: boolean; /** ball above the ground */ up: number; /** toe-down, radians */ pitch: number; /** 0..1, how much this leg carries: gone in mid swing */ load: number; fromX: number; fromZ: number; fromY: number; fromYaw: number }
const foot = (): Foot => ({ x: 0, z: 0, y: 0, yaw: 0, air: false, up: 0, pitch: 0, load: 1, fromX: 0, fromZ: 0, fromY: 0, fromYaw: 0 })

/**
 * Puts one foot in front of the other. The body goes where it likes; feet stay where they came down until it is their
 * turn, then swing to where the body will be. That way they never slide, whatever the body does.
 * heading: radians clockwise from north, like the rest of the app. Forward is (sin h, -cos h).
 */
export class Steps {
  /** Right, left */
  readonly feet: [Foot, Foot] = [foot(), foot()]
  /** 0..1 over two steps; the right foot comes down at 0 */
  phase = 0
  /** 0 standing, 1 walking or running */
  going = 0
  /** Height of the hips when last drawn, and when that was */
  hip = 0; drawn = -1
  /** Steps faster, and so shorter, than others at the same speed */
  quick = 1
  private busy = false

  /** half: half the distance between the feet, ahead: from the body's middle to the ball of the foot, size: height over 1.75 m */
  constructor(public half = 0.085, public ahead = 0.1, public size = 1) {}

  /** Stand here, feet together. */
  reset(x: number, z: number, heading: number, phase = 0) {
    this.phase = phase; this.going = 0; this.busy = false; this.drawn = -1
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], s = i ? -1 : 1
      f.x = x + Math.cos(heading) * s * this.half + Math.sin(heading) * this.ahead
      f.z = z + Math.sin(heading) * s * this.half - Math.cos(heading) * this.ahead
      f.y = land.at(f.x, f.z); f.yaw = heading; f.air = false; f.up = f.pitch = 0; f.load = 1
    }
  }

  update(dt: number, x: number, z: number, heading: number, vx: number, vz: number) {
    const v = Math.hypot(vx, vz), sn = Math.sin(heading), cs = Math.cos(heading), q = v / this.size, k = runBlend(q)
    // How far the feet are from where they would rest.
    let off = 0
    for (let i = 0; i < 2; i++) { const f = this.feet[i], s = i ? -1 : 1; off = Math.max(off, Math.hypot(x + cs * s * this.half + sn * this.ahead - f.x, z + sn * s * this.half - cs * this.ahead - f.z) + 0.14 * Math.abs(wrap(heading - f.yaw))) }
    const moving = v > 0.12
    if (moving || off > (this.busy ? 0.045 : 0.11)) this.busy = true
    else if (!this.feet[0].air && !this.feet[1].air) this.busy = false
    this.going += ((moving ? 1 : 0) - this.going) * Math.min(1, dt * 5)
    const stretch = Math.max(0, off - 0.55 * this.size)
    // Shorter legs step faster at the same speed.
    const rate = this.busy ? (Math.max(stepRate(q) * 1.05 * this.quick, 1.75) / 2 / Math.sqrt(this.size)) * (1 + stretch * 5) : 0
    this.phase = (this.phase + rate * dt) % 1
    const stance = clamp(Math.min(0.57 - 0.19 * k, (0.74 * rate * this.size) / Math.max(v, 0.01)), 0.3, 0.57), lead = rate ? (v * stance) / rate / 2 : 0
    // Shoved aside: the foot that is left too far behind goes first.
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], g = this.feet[1 - i], p = (this.phase + (i ? 0.5 : 0)) % 1, most = (g.air ? 0.82 : 0.64) * this.size
      if (this.busy && p < stance && Math.hypot(f.x - x, f.z - z) > most && Math.hypot(g.x - x, g.z - z) < most) this.phase = (stance + (i ? 0.5 : 0)) % 1
    }
    for (let i = 0; i < 2; i++) {
      const f = this.feet[i], s = i ? -1 : 1, p = (this.phase + (i ? 0.5 : 0)) % 1
      if (!this.busy) { f.load = 1; f.pitch += (0 - f.pitch) * Math.min(1, dt * 10); f.up = f.pitch < 0 ? -f.pitch * 0.17 : 0; continue }
      if (p < stance) {
        f.air = false; f.load = 1
        const u = p / stance, m = Math.min(1, q)
        f.pitch = u < 0.2 ? -0.27 * m * (1 - ease(u / 0.2)) * (1 - 0.7 * k) : u > 0.5 ? TOE_OFF * m * ease((u - 0.5) / 0.5) : 0
        // The heel comes down first, the ball a moment later.
        f.up = f.pitch < 0 ? -f.pitch * 0.17 * this.size : 0
      } else {
        if (!f.air) { f.air = true; f.fromX = f.x; f.fromZ = f.z; f.fromY = f.y; f.fromYaw = f.yaw }
        const u = (p - stance) / (1 - stance), left = ((1 - u) * (1 - stance)) / Math.max(rate, 0.1), w = this.half * (1 - 0.45 * k) * (moving ? 0.8 : 1)
        const reach = this.ahead * (1 - 0.28 * Math.min(1, q)) + lead * (1 - 0.1 * k)
        const tx = x + vx * left + cs * s * w + sn * reach, tz = z + vz * left + sn * s * w - cs * reach
        // Climbing off the toe, the knee leads the trailing heel. Smoothstep
        // has zero end velocity without the abrupt mid-swing speed of a cycloid.
        const e = ease(u + .09 * (1 - k) * u * (1 - u))
        const nx = f.fromX + (tx - f.fromX) * e, nz = f.fromZ + (tz - f.fromZ) * e
        // A sudden stop removes the stride lead in one frame. Only correct what
        // the airborne foot can cover; the next step can close the remaining gap.
        const dx = nx - f.x, dz = nz - f.z, limit = 2.4 * this.size * dt
        const limited = !moving && dx * dx + dz * dz > limit * limit
        if (limited) {
          const fraction = limit / Math.hypot(dx, dz)
          f.x += dx * fraction; f.z += dz * fraction
        }
        else { f.x = nx; f.z = nz }
        f.yaw = f.fromYaw + wrap(heading - f.fromYaw) * e
        // Up a kerb the foot rises first, down it stays up until it is past the edge.
        const to = limited ? land.at(f.x, f.z) : land.at(tx, tz), rise = to - f.fromY; f.y = f.fromY + rise * (rise > 0 ? ease(clamp(u / 0.5, 0, 1)) : ease(clamp((u - 0.45) / 0.55, 0, 1)))
        const m = Math.min(1, q)
        f.load = Math.max(1 - ease(clamp(u / 0.4, 0, 1)), ease(clamp((u - 0.4) / 0.6, 0, 1)))
        f.pitch = TOE_OFF * m * (1 - ease(clamp(u / (0.59 - .19 * k), 0, 1))) + k * 0.7 * Math.sin(Math.PI * clamp(u / 0.75, 0, 1)) - 0.27 * m * (1 - 0.7 * k) * ease(clamp((u - 0.53) / 0.47, 0, 1))
        f.up = this.size * ((0.035 + 0.04 * m + k * 0.13) * Math.sin(Math.PI * u ** 0.7) ** 1.4 + Math.max(0, -f.pitch) * 0.17)
      }
    }
  }
}
