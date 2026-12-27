import * as THREE from 'three'
import type { CabinJoint, CabinSeat, Hub } from './form'

/** Four exact 24-bit integers fit in one instanced attribute, even on a double decker.
 * Bit zero is always the driver. Shuffle within priority groups, preserving the same
 * seats when a script asks for one extra passenger or a different LOD is loaded. */
export function seatPlan(seats: CabinSeat[], seed: number, passengers?: number) {
  const mask = new THREE.Vector4(1, 0, 0, 0)
  // Mix the high bits too: scripted tints are often simple fractions such as 1/4.
  let state = Math.floor(seed * 0x1000000)
  const random = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000
  }
  const bus = seats.some(s => s.kind === 'bus'), taxi = seats.some(s => s.kind === 'taxi')
  const capacity = seats.length - 1, luck = random()
  const n = passengers ?? (bus ? Math.round(capacity * (0.08 + 0.71 * luck))
    : taxi ? luck < 0.22 ? 0 : luck < 0.69 ? 1 : luck < 0.92 ? 2 : 3
    : luck < 0.55 ? 0 : luck < 0.85 ? 1 : luck < 0.95 ? 2 : luck < 0.99 ? 3 : 4)
  const order = seats.filter(s => s.kind !== 'driver').map(({ kind }, i) => {
    const priority = kind === 'middle' ? 3 : kind === 'front' ? (taxi ? 2 : -0.5) : 0
    return { id: i + 1, rank: priority + random() }
  }).sort((a, b) => a.rank - b.rank)
  for (const { id } of order.slice(0, Math.max(0, Math.floor(n)))) {
    const word = Math.floor(id / 24)
    mask.setComponent(word, mask.getComponent(word) + 2 ** (id % 24))
  }
  return mask
}

/** Position and normal rotate around the actual hub. Calipers follow steering but stay clear of spoke rotation. */
export function driveVertex(source: string, depth = false) {
  const rotations = `
    mat2 rollWheel, steerWheel;
    if (hub.w != 0.) {
      ${depth ? '' : 'if (hub.w > -5. || hub.w == -8.) objectNormal = cabinTurn(objectNormal);'}
    } else if (hub.y > 0.) {
      rollWheel = turnWheel(surf.x == -13. ? 0. : -drive.x / hub.y);
      // On a bend the inside wheel turns a little farther than the outside one.
      float steering = hub.z < 0. ? drive.w : 0.;
      steerWheel = turnWheel(steering * (1. + hub.x * steering / max(1.8, -2. * hub.z)));
      ${depth ? '' : 'objectNormal.yz = rollWheel * objectNormal.yz; objectNormal.xz = steerWheel * objectNormal.xz;'}
    }`
  const header = `#include <common>
    attribute vec4 hub; // xyz pivot; w = 0 road wheel, -1 head, positive column tilt
    attribute vec4 drive; // signed metres, brake (-1 when parked), seed, steering angle
    // Cars supply only x; WebGL fills the absent y component with zero.
    attribute vec4 riderSeat; // seat id, role, upper-body weight, elbow or pelvis weight
    #define seatId riderSeat.x
    attribute vec4 occupied;
    float personSeed() { return fract(drive.z * 13.731 + seatId * .618034); }
    // Travel drives both the crank and the counter-swing through the shoulders.
    // Sleeve weights fade back to zero at the cuff, leaving the bar in full control.
    vec3 riderShift(vec3 rest) {
      float role = riderSeat.y, body = riderSeat.z / 255., joint = riderSeat.w / 255.;
      bool pedal = role == 1., bench = role == 4., passenger = role >= 3.;
      float phase = drive.x * 1.35;
      float press = pedal ? sin(phase + .45) : 0.;
      float turn = drive.w, brake = max(drive.y, 0.);
      // Pick up shallow bends early, easing off near the .49 rad steering stop.
      float lean = passenger ? turn : turn * (1.85 - 1.7 * abs(turn));
      bool sleeve = hub.w == -2. || hub.w == -8.;
      // Slide on the saddle without lifting off it. Thigh rings fade to zero
      // at the knee, so the crank solver still owns the shin and shoe.
      vec3 shift = sleeve ? vec3(0.) : joint * vec3(.022 * lean - .006 * press, 0., -.009 * brake);
      if (body == 0.) return shift;
      float follow = passenger ? sin(drive.x * .69 + personSeed() * 6.283) : 0.;
      float lateral = (bench ? .024 : passenger ? .085 : .136) * lean + .028 * press + .005 * follow;
      // The head and helmet follow the neck as a rigid unit.
      float across = hub.w == -1. || hub.w == -3. ? hub.x : rest.x;
      float roll = bench ? 0. : .083 * press + (passenger ? .12 : .23) * lean;
      float yaw = bench ? 0. : .115 * press + (passenger ? .22 : .46) * lean;
      float dip = (pedal ? .009 * sin(2. * phase) : .003 * follow) - (bench ? 0. : .019 * brake);
      float reach = (bench ? .018 : passenger ? .037 : .055) * brake;
      // Small-angle rotation of the shoulder line. Foreshorten it in X so
      // rolling and turning together don't broaden the jacket.
      shift += body * vec3(lateral - .5 * across * (roll * roll + yaw * yaw),
                           dip - across * roll, across * yaw - reach + .005 * follow);
      if (sleeve) {
        // Fold the inside arm down and back, opening both elbows under load.
        float side = sign(rest.x), fold = side * (.047 * lean + .013 * press);
        shift += joint * vec3(.022 * brake * side - (pedal ? .13 : .09) * turn,
                              -.014 * brake - fold, .032 * brake + .31 * turn * rest.x - .01 * press * side);
      }
      return shift;
    }
    mat2 turnWheel(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
    // Two equal links in the sagittal plane, knee forward of the hip-ankle line.
    vec2 knee(vec2 d) {
      return .5 * d + vec2(-d.y, d.x) * sqrt(max(0., .225625 / dot(d,d) - .25));
    }
    vec2 pedalOffset() {
      vec2 p = turnWheel(-hub.x) * vec2(.17, 0.);
      vec2 q = turnWheel(-drive.x * 1.35) * p;
      if (hub.w == -5.) return q - p;
      vec2 bend = knee(hub.yz + q) - knee(hub.yz + p);
      float weight = hub.w + 7.;
      return weight <= 1. ? bend * weight : mix(bend, q - p, weight - 1.);
    }
    vec3 cabinTurn(vec3 p) {
      if (hub.w == -8.) { p.xz = mix(p.xz, turnWheel(drive.w) * p.xz, hub.y); return p; }
      if (hub.w == -4.) { p.yz = turnWheel(-drive.x * 1.35) * p.yz; return p; }
      if (hub.w == -2.) return p;
      if (hub.w == -3.) p.xz = turnWheel((personSeed() - .5) * .86 + .18 * drive.w) * p.xz;
      else if (hub.w < 0.) p.xz = turnWheel(.65 * drive.w) * p.xz;
      else {
        // Rotate in the tilted rim's plane. Limit reach while both hands stay on the rim.
        p.yz = turnWheel(-hub.w) * p.yz;
        p.xy = turnWheel((hub.w > 1.5 ? 1. : -1.35) * drive.w) * p.xy;
        p.yz = turnWheel(hub.w) * p.yz;
      }
      return p;
    }
    ${depth ? 'attribute vec4 surf;' : 'flat varying vec2 vTravel; flat varying float vPerson;'}`
  const position = `#include <begin_vertex>
    if (hub.w <= -5. && hub.w >= -7.) transformed.yz += pedalOffset();
    else if (hub.w != 0.) transformed = hub.xyz + cabinTurn(transformed - hub.xyz);
    else if (hub.y > 0.) {
      transformed -= hub.xyz;
      transformed.yz = rollWheel * transformed.yz;
      transformed.xz = steerWheel * transformed.xz;
      transformed += hub.xyz;
      transformed.y = max(0., transformed.y);
    }
    if (riderSeat.y > 0. && riderSeat.z + riderSeat.w > 0.) transformed += riderShift(position);
    if (seatId > 0.) {
      int bit = int(seatId) - 1;
      if ((int(occupied[bit / 24]) & (1 << (bit % 24))) == 0) transformed = vec3(0.);
    }`
  const shader = source.replace('#include <common>', header)
  // The alpha-shaped contact patches are already on the ground. Their
  // carrier rectangles have no physical silhouette in a shadow map.
  if (depth) return shader.replace('#include <begin_vertex>', rotations + '\n' + position + '\nif (surf.x == -8.) transformed = vec3(0.);')
  return shader
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + rotations)
    .replace('#include <begin_vertex>', position + '\nvTravel = drive.xy; vPose.w = drive.z; vPerson = seatId > 0. ? personSeed() : -1.;')
    // Road-facing occlusion is baked for parked cars. Re-evaluate it after the wheel moves.
    .replace('vShade = shade;', `vShade = shade;
      if (hub.y > 0.) {
        float baked = 1. - .75 * saturate(.35 - normal.y) * saturate(1. - position.y / .7);
        float live = 1. - .75 * saturate(.35 - objectNormal.y) * saturate(1. - transformed.y / .7);
        vShade *= live / baked;
      }`)
}

export const rollingDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
rollingDepth.onBeforeCompile = (s) => { s.vertexShader = driveVertex(s.vertexShader, true) }

/** A whole type of car shares its hub map. Only the per-instance motion and draw range are private. */
const hubs = new WeakMap<THREE.BufferGeometry, { hub: THREE.BufferAttribute; seatId: THREE.BufferAttribute }>()
export function rollingGeometry(g: THREE.BufferGeometry, count: number) {
  let shared = hubs.get(g)
  const seats = (g.userData.seats ?? []) as CabinSeat[]
  if (!shared) {
    const hub = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)
    const rider = seats.some(s => s.kind === 'driver' && s.balance), stride = rider ? 4 : 1
    const seatId = new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * stride), stride)
    let id = 1
    for (const { start, end, kind, balance } of seats) {
      const number = kind === 'driver' ? 1 : ++id
      if (!rider) { seatId.array.fill(number, start, end); continue }
      const role = balance && { cycle: 1, motor: 2, pillion: 3, bench: 4 }[balance.role]
      for (let i = start; i < end; i++) {
        const height = g.attributes.position.getY(i)
        const weight = balance ? Math.round(255 * THREE.MathUtils.smoothstep(height, balance.hip + .09, balance.shoulder - .045)) : 0
        // Reuse the sleeve channel below the waist. The hem and saddle have
        // full pelvis influence; shoes on fixed footrests are well below it.
        const pelvis = balance && role !== 4 ? (255 - weight) * THREE.MathUtils.smoothstep(height, balance.hip - .21, balance.hip - .095) : 0
        seatId.setXYZW(i, number, role ?? 0, weight, Math.round(pelvis))
      }
    }
    for (const { start, end, centre, tilt, elbow } of (g.userData.joints ?? []) as CabinJoint[]) {
      for (let i = start; i < end; i++) hub.setXYZW(i, ...centre, tilt)
      if (!rider) continue
      for (let i = start; i < end; i++) {
        if (elbow !== undefined) {
          seatId.setZ(i, Math.round(255 * (1 - centre[1] - .44 * elbow)))
          seatId.setW(i, Math.round(255 * elbow))
        } else if (tilt === -1 || tilt === -3) {
          seatId.setZ(i, 255).setW(i, 0)
        } else if (tilt > 0 || tilt <= -4) {
          const thigh = tilt >= -7 && tilt < -6 ? -6 - tilt : 0
          seatId.setZ(i, 0).setW(i, Math.round(255 * thigh))
        }
      }
    }
    // A front wheel nested in a steerable fork has its own roll and steering transform.
    for (const { start, end, centre } of (g.userData.hubs ?? []) as Hub[]) {
      for (let i = start; i < end; i++) hub.setXYZW(i, ...centre, 0)
    }
    // A fork can contain the stationary ground patch added when mounting a wheel.
    if (g.userData.seats && g.userData.joints) for (const { start, end, tilt } of g.userData.joints as CabinJoint[]) {
      if (tilt > 1.5) for (let i = start; i < end; i++) if (g.attributes.surf.getX(i) === -8) hub.setXYZW(i, 0, 0, 0, 0)
    }
    shared = { hub, seatId }
    hubs.set(g, shared)
  }
  const out = new THREE.BufferGeometry()
  for (const [n, a] of Object.entries(g.attributes)) out.setAttribute(n, a)
  out.setIndex(g.index); out.boundingSphere = g.boundingSphere; out.boundingBox = g.boundingBox
  out.setAttribute('hub', shared.hub); out.setAttribute('seatId', shared.seatId)
  out.setAttribute('riderSeat', shared.seatId)
  out.userData.seats = seats
  const occupied = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage)
  out.setAttribute('occupied', occupied)
  const drive = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage)
  out.setAttribute('drive', drive)
  return { geometry: out, drive, occupied }
}

/** Bicycle model from observed path curvature, with finite lock and steering rate. */
export function steering(previous: number, wheelbase: number, distance: number, turn: number, dt: number) {
  if (Math.abs(distance) < 1e-5) return previous
  const want = THREE.MathUtils.clamp(Math.atan(wheelbase * turn / distance), -0.49, 0.49)
  return previous + (want - previous) * (1 - Math.exp(-dt * 11))
}

/** Scripted vehicles can stop, back up or be scaled. All distances here are in unscaled vehicle metres. */
export function scriptedCar(g: THREE.BufferGeometry, seed: number, driver?: boolean, passengers?: number) {
  if (g.userData.upright) g = g.userData.upright(g)
  const mounts = g.userData.hubs as Hub[] | undefined
  if (!mounts?.length) return
  const axles = mounts.map((h) => h.centre[2]), base = Math.max(...axles) - Math.min(...axles)
  const { geometry, drive, occupied } = rollingGeometry(g, 1)
  seatPlan(geometry.userData.seats, seed, passengers).toArray(occupied.array)
  let travel = 0, steer = 0, brake = 0, speed = 0, started = false
  function step(distance: number, turn: number, dt: number, controls?: { steer?: number; brake?: number }, groundSpeed?: number) {
    if (!(dt > 0)) return
    const next = Math.abs(distance) / dt
    // Signed wheel travel can be zero in a sideways slide. Keep the same
    // party aboard through skids, reversals and subsequent stops.
    if ((groundSpeed ?? next) > 1e-5) started = true
    const stopping = next < speed - dt * 1.2 || (next < 0.05 && brake > 0)
    brake += ((stopping ? 1 : 0) - brake) * (1 - Math.exp(-dt * 14))
    steer = controls ? controls.steer ?? 0 : steering(steer, base, distance, turn, dt)
    if (controls?.brake !== undefined) brake = controls.brake
    speed = next; travel += distance
    geometry.setDrawRange(started || driver ? 0 : g.drawRange.start, Infinity)
    drive.setXYZW(0, travel, started || driver ? brake : -1, seed, steer)
    drive.needsUpdate = true
  }
  step(0, 0, 1)
  return { geometry, step }
}
