import { fracture } from './physics-fracture.mjs'
import { dent } from './physics-dents.mjs'
import { splitAssembly } from './physics-assembly.mjs'

const colours = { glass:0x9fc8d0, wood:0x95623b, ceramic:0xb76b4d, metal:0x636b73, stone:0x998e80, plastic:0x65676a }
const vector = ([x,y,z]) => ({ x,y,z })
const seedFor = (rt,h) => (rt.sim.seed ^ Math.imul(h.serial+1, 0x9e3779b1) ^ rt.tick) >>> 0

/** Pure damage prediction: a speculative contact must not weaken a real prop. */
export function assess(h,event) {
  if (!h.target || h.living || h.broken || !event.energy || event.sensor) return
  const { spec } = h
  if (spec.response === 'none' && !spec.releaseOnImpact) return
  const strength = event.energy / Math.max(spec.threshold, 1e-8)
  if (strength < .12) return
  // Count one blow across a burst of contacts (e.g. a shower of shards).
  // A glancing hit must never suppress the stronger strike that follows it.
  const sameBlow = h.lastHit > event.time - .065
  if (sameBlow && (strength <= h.peakHit || h.damage === 1)) return
  const contribution = s => s >= 1 ? 1 : .55*s**1.5
  const previous = sameBlow ? contribution(h.peakHit) : 0
  return { lastHit:sameBlow ? h.lastHit : event.time, peakHit:strength, damage:Math.min(1,h.damage+(contribution(strength)-previous)) }
}

/** Use the actual solved impulse on dynamic props. For anchored scenery the
 * support took the impulse: pass a bounded share to the part that gives way. */
export function damage(rt,h,event,sign,assessment) {
  const hit = assessment ?? assess(h,event)
  if (!hit || h.broken) return
  const { spec, mode } = h, { T } = rt, strength = hit.peakHit
  const beforeDamage = h.damage
  Object.assign(h,hit)
  if (h.damage < 1) {
    rt.sim.changed(h,'weaken',event.point,event)
    return
  }
  const dir = new T.Vector3(...event.normal).multiplyScalar(sign)
  const budget = event.dissipated * .45
  const kick = mode === 'dynamic' ? 0 : Math.min(Math.sqrt(1.6*budget*spec.mass), spec.mass*event.speed*.65)
  const impulse = dir.clone().multiplyScalar(kick)
  if (spec.response === 'fracture') {
    if (shatter(rt,h,event.point,impulse.toArray(),budget,dir)) rt.sim.changed(h,'fracture',event.point,event)
    else {
      h.damage = beforeDamage
      rt.sim.changed(h,'budget',event.point,event)
    }
    return
  }
  if (spec.response === 'topple' || spec.releaseOnImpact) {
    if (rt.release(h) && kick > 0) {
      // The work of an off-centre impulse is J·v + ½ J²/m_eff. Measure the
      // actual response (including inertia and locked axes) and solve for
      // the fraction allowed by the energy lost in the solver contact.
      const rb = h.rb, point = vector(event.point), v = rb.linvel(), w = rb.angvel()
      const before = dir.dot(rb.velocityAtPoint(point))
      rb.applyImpulseAtPoint(impulse,point,true)
      const half = .5 * kick * (dir.dot(rb.velocityAtPoint(point))-before), work = kick * before
      if (work + half > budget) {
        const fraction = 2*budget / (Math.sqrt(work*work+4*Math.max(0,half)*budget)+work)
        rb.setLinvel(v,true); rb.setAngvel(w,true)
        rb.applyImpulseAtPoint(impulse.multiplyScalar(fraction),point,true)
      }
    }
    if (beforeDamage < 1) rt.sim.changed(h,h.detached ? 'release' : 'yield',event.point,event)
  }
  if (spec.response === 'dent' && (h.dents ?? 0) < 12) {
    const inverse = new T.Quaternion().copy(h.rb.rotation()).invert()
    const local = new T.Vector3(...event.point).sub(h.rb.translation()).applyQuaternion(inverse).divideScalar(h.scale)
    const length = Math.max(...h.size)/h.scale
    const radius = Math.min(length*.46, .14 + .14*Math.log1p(strength))
    const depth = Math.min(radius*.45, length*.09, radius*(.12 + .085*Math.log1p(strength)))
    const changed = dent(h.root,{ point:local.toArray(), direction:dir.applyQuaternion(inverse).toArray(), radius, depth, seed:seedFor(rt,h),
      scale:h.target.isMesh ? h.root.scale : undefined })
    if (changed) {
      h.dents = (h.dents ?? 0)+1
      rt.sim.changed(h,'dent',event.point,event)
    }
  }
}

// Subdivide the actual blocks of a wall or bench. A pane breaks in the plane
// of the glass, a rail along the grain. Separate members preserve doorways.
function pieces(T,h,point,count,seed) {
  const plan = h.parts.map((p,i) => {
    const diameter = 2 * p.radius
    const size = p.size ?? [diameter,(p.height ?? 0)+(p.type === 'cylinder' ? 0 : diameter),diameter]
    const q = new T.Quaternion(...(p.rotation ?? [0,0,0,1]))
    const local = point.clone().sub(new T.Vector3(...p.center)).applyQuaternion(q.clone().invert())
    const edge = new T.Vector3(...size).multiplyScalar(.5)
    const hit = local.clone().clamp(edge.clone().negate(),edge)
    return { p, q, hit, size, surface:h.surfaces[i], score: Math.cbrt(size.reduce((a,b)=>a*b))/(.18 + hit.distanceTo(local)), n:1 }
  })
  for (let i=plan.length;i<count;i++) plan.reduce((a,b) => a.score/a.n > b.score/b.n ? a : b).n++
  const result = []
  for (const { p,q,hit,n,size,surface } of plan) {
    const cells = fracture({ type:p.type, size, point:hit.toArray(), count:n, seed:(seed+result.length)>>>0, material:surface.material })
    const volume = cells.reduce((sum,c)=>sum+c.volume,0)
    if (!(volume>0)) return []
    for (const c of cells) {
      const center = new T.Vector3(...c.center).applyQuaternion(q).add(new T.Vector3(...p.center))
      result.push({ center, q:q.clone(), volume:c.volume, vertices:c.vertices, colour:p.colour,
        weight:surface.mass*c.volume/volume, surface })
    }
  }
  return result
}

export function fragmentBudget(h, capacity) {
  const { spec } = h
  // Never erase a prop just because another fracture used up the budget.
  if (h.broken || h.living || capacity < Math.max(2,h.parts.length)) return 0
  // A larger pane needs more cross-cracks to keep individual pieces small.
  // Leave room for later impacts in the same take; hero shots can opt up.
  const defaults = spec.material === 'glass' ? Math.min(64,Math.max(22,Math.ceil(Math.max(...h.size)**2 * 10))) : 12
  const count = Math.min(capacity, spec.pieces ?? Math.max(h.parts.length, defaults))
  return count < h.parts.length ? 0 : count
}

export function shatter(rt,h,point,impulse,energy = 0,normal) {
  const { T, sim } = rt, { spec, rb } = h
  const count = fragmentBudget(h,sim.maxDebris-rt.debris.size)
  if (!count) return false
  const origin = new T.Vector3().copy(rb.translation()), q = new T.Quaternion().copy(rb.rotation())
  const local = new T.Vector3(...point).sub(origin).applyQuaternion(q.clone().invert())
  const cells = pieces(T,h,local,count,seedFor(rt,h))
  if (cells.length < 2) return false
  splitAssembly(T,h,cells)
  const total = cells.reduce((s,c) => s+c.weight,0)
  const kick = new T.Vector3(...impulse).divideScalar(spec.mass)
  const average = new T.Vector3(), meanKick = new T.Vector3()
  for (const c of cells) {
    c.share = c.weight/total
    c.scatter = c.center.clone().sub(local).applyQuaternion(q).normalize()
    meanKick.addScaledVector(c.scatter,c.share)
    c.center.applyQuaternion(q).add(origin); c.q.premultiply(q)
    average.addScaledVector(c.center,c.share)
  }
  // Preserve centre-of-mass velocity and angular motion at separation. Allocate
  // a small fraction of incident energy to separating pieces, with zero net kick.
  const velocity = new T.Vector3().copy(rb.linvel()).add(kick), spin = new T.Vector3().copy(rb.angvel())
  const spread = Math.min(6, Math.sqrt(.08*energy/spec.mass + .08*kick.lengthSq()))
  // Free panes inherit their parent's solved motion. Different crack paths
  // also release bending strain in opposite directions, breaking up a flat
  // sheet of shards. Limit tip speeds to a fraction of the energy lost.
  const flex = normal && spec.material==='glass' ? Math.min(3,Math.sqrt(.17*energy/spec.mass)) : 0
  const seed = seedFor(rt,h)
  const shards = []
  try {
    for (const c of cells) {
      const speed = spin.clone().cross(c.center.clone().sub(average)).add(velocity)
        .addScaledVector(c.scatter.clone().sub(meanKick),spread)
      const g = new T.BufferGeometry()
      g.setAttribute('position',new T.BufferAttribute(c.vertices,3)); g.computeVertexNormals()
      const {material,friction,restitution} = c.surface
      const glass = material === 'glass', metal = material === 'metal'
      const colour = spec.colour ?? c.colour ?? (h.root.material?.color?.getHex() ?? colours[material] ?? 0x777777)
      // Fracture surfaces are rougher than the outside of a pane. Use the
      // angle-dependent reflection for transparency too, including on edges.
      const mat = new T.MeshStandardMaterial({ color:colour, roughness:glass ? .13 : metal ? .36 : .78, metalness:metal ? .68 : 0,
        transparent:glass, opacity:glass ? .105 : 1, depthWrite:!glass, side:glass ? T.DoubleSide : T.FrontSide })
      if (glass) {
        mat.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
            float slant = 1. - saturate(dot(normal,geometryViewDir));
            float glancing = pow(slant,3.);
            diffuseColor.a = mix(opacity,.72,glancing);
            outgoingLight = totalDiffuse*.23 + totalSpecular/(.37 + .63*diffuseColor.a);
            #include <opaque_fragment>`)
        }
        mat.customProgramCacheKey = () => 'fractured-glass'
      }
      // Torque about a shard centroid is perpendicular to the incoming
      // impulse and its lever arm. Bound the tip velocity by the energy
      // still available after separating the centres of mass.
      g.computeBoundingSphere()
      const lever = Math.max(g.boundingSphere.radius,.025)
      const angular = c.scatter.clone().cross(kick).multiplyScalar(.16 / lever)
      if (flex) {
        const n = Math.imul(shards.length+1,0x9e3779b1) ^ seed
        angular.addScaledVector(c.scatter.clone().cross(normal),flex * (n / 2147483648) / lever)
      }
      if (angular.length() > 18) angular.setLength(18)
      angular.add(spin)
      const root = c.mesh ?? new T.Mesh(g,mat)
      if (c.mesh) { g.dispose(); mat.dispose() }
      root.name = `${h.name}/fragment-${shards.length+1}`; root.castShadow = root.receiveShadow = true; root.renderOrder = 21
      const shard = { name:root.name, root, sharedMaterial:!!c.mesh, mode:'dynamic', fragmentOf:h,
        parts:c.parts ?? [{ type:'hull', vertices:c.vertices, center:[0,0,0], volume:c.volume,
          reach:g.boundingSphere.radius+g.boundingSphere.center.length() }],
        spec:{ ...spec, material, friction, restitution, response:'none', releaseOnImpact:false, sensor:false, lockRotation:false, mass:spec.mass*c.share,
          velocity:speed.toArray(), spin:angular.toArray(), angularDamping:.6, linearDamping:.08 },
        expires:rt.tick+Math.ceil(sim.debrisLife*sim.hz) }
      for (const part of shard.parts) part.role = c.surface.role
      try { rt.add(shard,c.center.toArray(),c.q.toArray()) }
      catch (error) {
        if (!c.mesh) { g.dispose(); mat.dispose() }
        throw error
      }
      rt.debris.add(shard); shards.push(shard)
      rt.scene.add(root); rt.sync(shard,0)
    }
  } catch (e) {
    for (const s of shards) rt.remove(s)
    // splitAssembly builds all the visible pieces before the first add().
    for (const {mesh} of cells.slice(shards.length)) if (mesh) { mesh.geometry.dispose(); mesh.dispose() }
    throw e
  }
  h.root.visible = false
  if (!h.target.isMesh) h.target.show = false
  h.damage = 1; h.broken = true; h.fragmentCount = shards.length
  rt.remove(h)
  return true
}
