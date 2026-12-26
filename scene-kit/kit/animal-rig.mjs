import { refineCoat, animalFace } from './animal-surface.mjs'

// Measurements in the Cylinder meshes' bind space: X across, +Y towards
// the nose, -Z up. Each GLB turns that frame +90 degrees about X.
// For each leg pair: [foot centre Y, joint height, hip height, half-width of
// the leg mask along Y]. Neck: [pivot Y, height]. Stride is one full cycle.
const fits = {
  'dog-pug': { rear: [-.8, .51, 1.28, .52], front: [.91, .44, 1.18, .39], neck: [.93, 1.56], stride: 1.42, lift: .15, lag: .23 },
  'cow-spotted': { rear: [-2.56, 1.47, 2.96, .72], front: [2.03, 1.13, 2.81, .64], neck: [2.65, 3.65], stride: 3.62, lift: .31, lag: .24 },
  sheep: { rear: [-1.66, .72, 1.96, .56], front: [1.16, .69, 2.05, .57], neck: [1.49, 2.8], stride: 2.33, lift: .24, lag: .22 },
  llama: { rear: [-1.41, 1.18, 2.45, .57], front: [.96, 1.29, 2.51, .51], neck: [1.12, 3.56], stride: 3.08, lift: .34, lag: .13 },
  pig: { rear: [-3.04, .86, 2.03, .79], front: [2, .88, 2.06, .69], neck: [2.77, 2.75], stride: 2.4, lift: .23, lag: .26 },
  zebra: { rear: [-2.71, 1.64, 3.38, .82], front: [2, 1.71, 3.34, .71], neck: [2.37, 4.31], stride: 4.34, lift: .46, lag: .25 }
}

export const hasAnimalRig = id => Object.hasOwn(fits, id)

// First blink, typical interval and duration in seconds. These are animation
// timings; vary the spacing without consuming the shot's random stream.
const blinks = {
  'dog-pug': [1.32, 3.19, .211], 'cow-spotted': [2.26, 4.12, .31],
  sheep: [1.85, 4.63, .272], llama: [2.67, 5.09, .287],
  pig: [1.64, 3.92, .235], zebra: [2.08, 4.74, .255]
}

function smooth(a, b, x) {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

export function animalRig(T, scene, id, metres, idleSeed = 0) {
  if (!hasAnimalRig(id)) return
  if (!(Number.isFinite(idleSeed) && idleSeed >= 0 && idleSeed < 1)) throw new Error('idleSeed must be in [0,1)')
  const { rear, front, neck, stride, lift, lag } = fits[id]
  const root = scene.children[0], meshes = root.children.filter(o => o.isMesh)
  refineCoat(T, meshes, stride, id)
  const details = animalFace(T, meshes, id)
  root.add(details)
  meshes.push(details)
  const bones = []
  function bone(name, y = 0, h = 0) {
    const b = new T.Bone()
    b.name = name
    b.position.set(0, y, -h)
    bones.push(b)
    root.add(b)
    return b
  }
  const body = bone('body'), head = bone('head', ...neck)
  const legs = Array.from({ length: 4 }, (_, i) => {
    const [y, knee, hip, width] = i < 2 ? rear : front
    const index = bones.length
    return { y, knee, hip, width, index, sole: Infinity, advance: 0, raised: 0,
      foot: bone(`foot${i}`, y), shin: bone(`shin${i}`, y, knee), thigh: bone(`thigh${i}`, y, knee) }
  })
  const muzzle = id === 'dog-pug' ? bone('muzzle') : null
  if (muzzle) head.add(muzzle)
  let faceSkin

  // Use one skeleton across material boundaries. Identical positions get
  // identical weights even where the exporter split vertices for colours.
  root.updateWorldMatrix(true, true)
  const skeleton = new T.Skeleton(bones)
  for (const mesh of meshes) {
    const g = mesh.geometry, p = g.attributes.position
    const indices = new T.Uint16BufferAttribute(new Uint16Array(4 * p.count), 4)
    const weights = new T.Float32BufferAttribute(new Float32Array(4 * p.count), 4)
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), h = -p.getZ(j)
      // Move the pug's soft lips and nose together with their coat. Blend
      // away from the cheeks and stop below the eye patches.
      const sniff = muzzle ? smooth(1.59,1.87,y)*smooth(2.27,2.14,h)*smooth(.41,.21,Math.abs(x)) : 0
      if (sniff > 0) {
        indices.setXY(j, 1, bones.length - 1)
        weights.setXY(j, 1 - sniff, sniff)
        continue
      }
      if (mesh === details) {
        indices.setX(j, 1)
        weights.setX(j, 1)
        continue
      }
      // The zebra switch hangs behind the hocks. Keep its long loose ends
      // with the tail root even where the hind leg mask reaches backwards.
      if (id === 'zebra' && y < -3.24 && h > 1.65) {
        weights.setX(j, 1)
        continue
      }
      const leg = legs[(y > 0 ? 2 : 0) + (x > 0 ? 1 : 0)]
      const { index, knee, hip, width } = leg
      leg.sole = Math.min(leg.sole, h)
      const limb = smooth(hip, hip * .59, h) * smooth(width * 1.25, width * .78, Math.abs(y - leg.y)) * smooth(.08, .28, Math.abs(x))
      if (limb > 0) {
        const toe = id === 'sheep' ? smooth(.83,.19,h/knee) : smooth(.76, .38, h / knee)
        const thigh = smooth(.76, 1.24, h / knee)
        indices.setXYZW(j, 0, index, index + 1, index + 2)
        weights.setXYZW(j, 1 - limb, limb * toe, limb * (1 - toe - thigh), limb * thigh)
      } else {
        const face = smooth(-.12, .24, (y - neck[0] + .55 * (h - neck[1])) / stride) * smooth(.35, .68, h / neck[1])
        indices.setXYZW(j, 0, 1, 0, 0)
        weights.setXYZW(j, 1 - face, face, 0, 0)
      }
    }
    g.setAttribute('skinIndex', indices)
    g.setAttribute('skinWeight', weights)
    const skin = new T.SkinnedMesh(g, mesh.material)
    if (mesh === details) faceSkin = skin
    T.Object3D.prototype.copy.call(skin, mesh, false)
    skin.bind(skeleton, mesh.matrixWorld)
    root.remove(mesh)
    root.add(skin)
  }

  const floor = Math.min(...legs.map(l => l.sole))
  const [first, interval, duration] = blinks[id]
  const offset = interval * idleSeed
  let phase = .31, elapsed = 0, walk = 0, travel = 0
  return {
    stride: stride * metres,
    step(distance, dt, filmTime) {
      // Seek facial and idle motion on the film clock. The stride still
      // follows distance, so offsetting a blink never moves a planted foot.
      elapsed = filmTime ?? elapsed + dt
      const time = elapsed + offset
      const cycle = Math.floor((time-first+interval*.5)/interval)
      const start = first + interval*(cycle + .133*Math.sin(cycle*2.36))
      const u = (time-start)/duration
      faceSkin.morphTargetInfluences[0] = smooth(0,.33,u)*smooth(1,.55,u)
      if (muzzle) {
        const sniff = Math.sin(time*8.6)*(.58+.42*Math.sin(time*2.8))
        muzzle.position.set(0,.009*sniff,-.014*sniff)
      }
      // Start with short steps so that the last leg leaving its neutral
      // stance doesn't need to reach a full stride behind the body.
      const step = distance / metres, moving = Math.abs(distance) > 1e-7, reverse = step < 0
      const length = stride * (.48 + .52 * smooth(.08, .5, travel + .5*Math.abs(step)/stride))
      const delta = moving ? Math.abs(step) / length : 0
      travel = Math.min(1, travel + Math.abs(step) / stride)
      const previous = phase
      phase = (phase + (reverse ? -delta : delta)) % 1
      walk += (Number(moving) - walk) * (1 - Math.exp(-18 * dt))
      const beat = phase * Math.PI * 2
      const sway = lift * .16 * walk * Math.sin(beat)
      const rise = lift * (.07 * Math.sin(2.6 * time) + .16 * walk * Math.cos(2 * beat))
      body.position.set(sway, 0, -rise)
      head.position.set(sway, neck[0], -neck[1] - rise)
      head.rotation.set(.035 * Math.sin(time * 2.1) + .042 * walk * Math.sin(2 * beat), 0, .068 * Math.sin(time * 1.4))
      for (const [i, leg] of legs.entries()) {
        const { y, knee, hip, sole, foot, shin, thigh } = leg
        // Keep a planted foot fixed even while body sway blends in or out.
        // Only release the anchor in swing. Approach the next landing by
        // the fraction of the remaining swing covered during this tick.
        // Backing up retraces the same contacts in reverse order. Reflect
        // around the middle of stance so a direction change keeps support.
        const cycle = previous + (i % 2) * .5 - (i < 2 ? 0 : lag)
        const t = ((reverse ? .62 - cycle : cycle) + 2) % 1
        const from = smooth(.62, 1, t), to = smooth(.62, 1, t + delta)
        if (moving) {
          leg.advance -= step
          if (delta > .38) {
            // A discontinuity can skip a whole swing. Replant at the new
            // position instead of stretching a leg back to the old mark.
            leg.advance = 0
          } else if (to > from) {
            const landing = Math.sign(step) * length * (.31 + 1 - t - delta)
            const change = (landing - leg.advance) * (to - from) / (1 - from)
            const limit = 4.5 * Math.abs(step)
            leg.advance += Math.max(-limit, Math.min(limit, change))
          }
          const height = lift * walk * 4 * to * (1 - to)
          // A restart in mid-swing should lift from the ground, not pop
          // directly to the height the foot had before the stop.
          leg.raised = Math.min(height, leg.raised + lift * 9 * dt)
        } else {
          // Finish setting down a lifted hoof without dragging its neighbours.
          leg.raised = Math.max(0, leg.raised - lift * dt * 6)
        }
        const advance = leg.advance, up = floor - sole + leg.raised
        foot.position.set(0, y + advance, -up)
        // A shared knee pivot lets the hock fold back and carpus forward.
        // Both links aim at their endpoints, with soft weights at the joins.
        const flex = id === 'sheep' ? .74 : id === 'llama' ? .94 : 1.25
        const bend = advance * (1 - knee / hip) + (i < 2 ? -1 : 1) * up * flex
        const joint = knee + .55 * up + .45 * rise
        shin.position.set(sway * knee / hip, y + bend, -joint)
        thigh.position.copy(shin.position)
        shin.rotation.x = Math.atan2(bend - advance, joint - up)
        thigh.rotation.x = Math.atan2(-bend, hip + rise - joint)
      }
    }
  }
}
