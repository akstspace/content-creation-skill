// A Thing can share both the parked model and individual attributes of a
// moving model. Keep ownership on the mesh, out of serialised/cloned userData.
const owned = new WeakMap()
const perInstance = a => a.isInstancedBufferAttribute || a.data?.isInstancedInterleavedBuffer

function writable(mesh) {
  const source = mesh.geometry
  if (owned.get(mesh)?.geometry === source) return source
  const geometry = source.clone()
  // Parametric primitives must also serialise the damaged vertex data.
  if (geometry.parameters) geometry._transformed = true
  // scriptedCar.step still writes these on its original geometry. In particular
  // the driver prefix can be switched on after an impact on a parked car.
  for (const [name, a] of Object.entries(source.attributes)) {
    if (perInstance(a)) geometry.setAttribute(name, a)
  }
  if (source.attributes.drive) geometry.drawRange = source.drawRange
  if (source.attributes.seatId && source.attributes.seatId === source.attributes.riderSeat) {
    geometry.setAttribute('riderSeat', geometry.attributes.seatId)
  }
  owned.set(mesh, { geometry, originalCount: source.attributes.position.count })
  mesh.geometry = geometry
  return geometry
}

function movable(g) {
  const { position, surf, hub, seatId, riderSeat, extra } = g.attributes
  const mask = new Uint8Array(position.count), { start, count } = g.drawRange
  const end = Math.min(start + count, g.index?.count ?? position.count)
  if (g.index) for (let i = start; i < end; i++) mask[g.index.getX(i)] = 1
  else mask.fill(1, start, end)
  // The parked Form has vertex ranges. Its rolling copy has shader pivots
  // and a seat number instead, including steerable forks, pedals and riders.
  for (const ranges of [g.userData.hubs, g.userData.seats, g.userData.joints]) {
    if (Array.isArray(ranges)) for (const { start, end } of ranges) mask.fill(0, start, end)
  }
  for (let i = 0; i < mask.length; i++) {
    const fx = surf?.getX(i)
    // Upholstery, tyres, ground occlusion, calipers and faces (Form.FX).
    // StreetKit.grit also lays a picture on the paving, 3.5 mm above it.
    if (fx === -5 || fx === -6 || fx === -8 || fx === -13 || fx === -14 ||
        (extra?.getW(i) > .5 && Math.abs(position.getY(i) - .0035) < 1e-5) ||
        seatId?.getX(i) || riderSeat?.getX(i) ||
        (hub && (hub.getY(i) || (hub.itemSize >= 4 && hub.getW(i))))) mask[i] = 0
  }
  return mask
}

// Test a triangle against the unit brush. The closest point can be on a
// corner, on an edge, or the perpendicular projection inside the face.
function overlaps(a, b, c, edge, normal) {
  if (a.lengthSq() < 1 || b.lengthSq() < 1 || c.lengthSq() < 1) return true
  function crosses(p, q) {
    edge.subVectors(q, p)
    const t = -p.dot(edge) / edge.lengthSq()
    return t > 0 && t < 1 && edge.multiplyScalar(t).add(p).lengthSq() < 1
  }
  if (crosses(a, b) || crosses(b, c) || crosses(c, a)) return true
  normal.subVectors(b, a).cross(edge.subVectors(c, a))
  return normal.dot(a) ** 2 < normal.lengthSq() && edge.crossVectors(a, b).dot(normal) >= 0 &&
    edge.crossVectors(b, c).dot(normal) >= 0 && edge.crossVectors(c, a).dot(normal) >= 0
}

// Glass panes, flat doors and box props may have no vertices near the hit.
// Bisect long triangles locally, recording each edge once. A second pass
// also splits the neighbouring face along that edge to avoid T-junctions.
function refine(mesh, mask, points) {
  const g = mesh.geometry, n = mask.length, indices = g.index?.array
  const count = indices?.length ?? n, at = i => indices ? indices[i] : i
  // Bound the lifetime cost even for a long series of successively smaller hits.
  const state = owned.get(mesh)
  const room = 8192 - (state?.geometry === g ? n - state.originalCount : 0)
  if (room <= 0 || count % 3 || (g.attributes.drive && g.drawRange.count !== Infinity)) return
  if (Object.values(g.attributes).some(a => !perInstance(a) &&
    (a.count !== n || a.isFloat16BufferAttribute || !a.array))) return

  const a = mesh.position.clone(), b = a.clone(), c = a.clone(), edge = a.clone(), normal = a.clone()
  const mids = new Map(), pairs = [], added = [], stride = n + room
  const split = new Uint8Array(n)
  const key = (i, j) => i < j ? i * stride + j : j * stride + i
  const read = (v, i) => i < n ? v.fromArray(points, i * 3) : v.copy(added[i - n])
  function plan(i, j, k, limit) {
    if (added.length >= room) return
    read(a, i); read(b, j); read(c, k)
    if (Math.min(a.x, b.x, c.x) >= 1 || Math.max(a.x, b.x, c.x) <= -1 ||
        Math.min(a.y, b.y, c.y) >= 1 || Math.max(a.y, b.y, c.y) <= -1 ||
        Math.min(a.z, b.z, c.z) >= 1 || Math.max(a.z, b.z, c.z) <= -1) return
    const ab = a.distanceToSquared(b), bc = b.distanceToSquared(c), ca = c.distanceToSquared(a)
    // Use the same threshold for all incident triangles, including duplicates
    // across material and UV boundaries which have different vertex indices.
    if (Math.max(ab, bc, ca) <= limit || Math.min(ab, bc, ca) === 0 || !overlaps(a, b, c, edge, normal)) return
    if (ab >= bc && ab >= ca) bisect(i, j, k, a, b, limit)
    else if (bc >= ca) bisect(j, k, i, b, c, limit)
    else bisect(k, i, j, c, a, limit)
  }
  function bisect(i, j, k, p, q, limit) {
    const id = key(i, j)
    let m = mids.get(id)
    if (m === undefined) {
      m = n + added.length
      mids.set(id, m); pairs.push([i, j]); added.push(p.clone().add(q).multiplyScalar(.5))
      if (i < n && j < n) split[i] = split[j] = 1
    }
    plan(i, m, k, limit); plan(m, j, k, limit)
  }
  // If a very dense patch exhausts the budget, retry at lower resolution.
  // Never apply half a split plan across a material seam.
  const end = Math.min(count, g.drawRange.start + g.drawRange.count)
  for (const limit of [.34 ** 2, .65 ** 2]) {
    for (let t = g.drawRange.start; t < end && added.length < room; t += 3) {
      const i = at(t), j = at(t + 1), k = at(t + 2)
      // The higher bits encode separating planes of the brush bounds.
      if ((mask[i] & mask[j] & mask[k]) === 1) plan(i, j, k, limit)
    }
    if (added.length < room) break
    mids.clear(); pairs.length = added.length = 0; split.fill(0)
  }
  if (!added.length || !added.some(v => v.lengthSq() < 1)) return

  const out = [], offsets = new Map()
  function emit(i, j, k) {
    const ab = mids.get(key(i, j)), bc = mids.get(key(j, k)), ca = mids.get(key(k, i))
    if (!ab && !bc && !ca) { out.push(i, j, k); return }
    // Reproduce the longest-edge order, including ties, from the planning pass.
    read(a, i); read(b, j); read(c, k)
    const x = ab ? a.distanceToSquared(b) : -1, y = bc ? b.distanceToSquared(c) : -1, z = ca ? c.distanceToSquared(a) : -1
    if (x >= y && x >= z) { emit(i, ab, k); emit(ab, j, k) }
    else if (y >= z) { emit(j, bc, i); emit(bc, k, i) }
    else { emit(k, ca, j); emit(ca, i, j) }
  }
  for (const group of [...g.groups, g.drawRange]) { offsets.set(group.start, 0); offsets.set(group.start + group.count, 0) }
  for (let t = 0; t < count; t += 3) {
    if (offsets.has(t)) offsets.set(t, out.length)
    const i = at(t), j = at(t + 1), k = at(t + 2)
    if (split[i] + split[j] + split[k] >= 2) emit(i, j, k)
    else out.push(i, j, k)
  }
  offsets.set(count, out.length)
  // A rendered buffer cannot grow in place. Release the old GPU allocation
  // on a resize, retaining the same private geometry and its live rig data.
  const copy = writable(mesh)
  if (copy === g) copy.dispose()
  const buffers = new Set()
  for (const a of Object.values(copy.attributes)) if (!perInstance(a)) buffers.add(a.isInterleavedBufferAttribute ? a.data : a)
  for (const attr of buffers) {
    const w = attr.stride ?? attr.itemSize, src = attr.array, dst = new src.constructor((n + pairs.length) * w)
    dst.set(src)
    let p = src.length
    for (const [i, j] of pairs) for (let d = 0; d < w; d++) dst[p++] = (dst[i * w + d] + dst[j * w + d]) / 2
    attr.array = dst; attr.count = n + pairs.length; attr.needsUpdate = true
  }
  for (const attr of [copy.attributes.normal, copy.attributes.tangent]) {
    if (attr) for (let i = n; i < attr.count; i++) {
      a.fromBufferAttribute(attr, i).normalize()
      attr.setXYZ(i, a.x, a.y, a.z)
    }
  }
  copy.setIndex(out)
  const ranges = copy.attributes.drive ? copy.groups : [...copy.groups, copy.drawRange]
  for (const group of ranges) {
    const start = offsets.get(group.start)
    if (group.count !== Infinity) group.count = offsets.get(Math.min(count, group.start + group.count)) - start
    group.start = start
  }
  return true
}

function deform(mesh, frame, direction, u, v, phase, strength) {
  if (mesh.isInstancedMesh) {
    if (mesh.count !== 1) return 0
    const instance = frame.clone()
    mesh.getMatrixAt(0, instance)
    frame = frame.clone().multiply(instance)
  }
  const g = mesh.geometry, pos = g?.attributes.position
  if (!pos?.array || pos.itemSize !== 3 || Object.keys(g.morphAttributes).length || !frame.determinant()) return 0
  // frame maps mesh space into a unit-radius sphere centred on the hit.
  const delta = direction.clone(), r = delta.clone(), grad = delta.clone(), n = delta.clone()
  if (g.boundingBox && g.boundingBox.clone().applyMatrix4(frame).distanceToPoint(r.set(0, 0, 0)) >= 1) return 0
  const inverse = frame.clone().invert().setPosition(0, 0, 0)
  delta.multiplyScalar(strength).applyMatrix4(inverse)
  const transpose = frame.clone().setPosition(0, 0, 0).transpose()
  const mask = movable(g), points = new Float64Array(pos.count * 3)
  let hit = false
  for (let i = 0; i < pos.count; i++) {
    if (!mask[i]) continue
    r.fromBufferAttribute(pos, i).applyMatrix4(frame).toArray(points, i * 3)
    if (r.lengthSq() < 1) hit = true
    else mask[i] |= (r.x <= -1 ? 2 : r.x >= 1 ? 4 : 0) | (r.y <= -1 ? 8 : r.y >= 1 ? 16 : 0) |
      (r.z <= -1 ? 32 : r.z >= 1 ? 64 : 0)
  }
  const added = refine(mesh, mask, points)
  if (!hit && !added) return 0
  const copy = writable(mesh)
  if (!copy.attributes.normal) copy.computeVertexNormals()
  const { position, normal, tangent } = copy.attributes
  let changed = 0
  for (let i = 0; i < position.count; i++) {
    if (i < mask.length) {
      if (!mask[i]) continue
      r.fromArray(points, 3 * i)
    } else r.fromBufferAttribute(position, i).applyMatrix4(frame)
    const s = r.lengthSq()
    if (s >= 1) continue
    // Broad plastic depression, two buckled shoulders and smaller creases.
    // One continuous field keeps glass, paint and split UV seams together.
    const h = 1 - s, x = r.dot(u), y = r.dot(v), q = x * x + y * y
    const bend = 6 * y + phase, angle = 15 * x + 1.3 * Math.sin(bend), wave = Math.cos(angle)
    const profile = 1 + .4 * s + .62 * (x * x - y * y) + .38 * q * wave
    const amount = h * h * profile
    const px = position.getX(i), py = position.getY(i), pz = position.getZ(i)
    position.setXYZ(i, px + delta.x * amount, py + delta.y * amount, pz + delta.z * amount)
    if (position.getX(i) === px && position.getY(i) === py && position.getZ(i) === pz) continue
    changed++

    // Transport the authored normal by the inverse transpose of the local
    // deformation Jacobian J = I + delta * grad^T. This preserves existing
    // bevels, smooth seams and intentionally sharp edges, even in triangle soup.
    const slope = -.38 * q * Math.sin(angle)
    grad.copy(r).multiplyScalar(.8 * h * h - 4 * h * profile)
      .addScaledVector(u, h * h * (1.24 * x + .76 * x * wave + 15 * slope))
      .addScaledVector(v, h * h * (-1.24 * y + .76 * y * wave + 7.8 * slope * Math.cos(bend)))
      .applyMatrix4(transpose)
    n.fromBufferAttribute(normal, i)
    const dot = n.dot(delta)
    n.multiplyScalar(1 + delta.dot(grad)).addScaledVector(grad, -dot).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    if (tangent) {
      n.fromBufferAttribute(tangent, i)
      n.addScaledVector(delta, n.dot(grad)).normalize()
      tangent.setXYZ(i, n.x, n.y, n.z)
    }
  }
  if (changed) {
    position.needsUpdate = normal.needsUpdate = true
    if (tangent) tangent.needsUpdate = true
    copy.computeBoundingBox(); copy.computeBoundingSphere()
    if (mesh.isInstancedMesh) { mesh.computeBoundingBox(); mesh.computeBoundingSphere() }
  }
  return changed
}

/** Permanently displace a Thing's surfaces. Point, inward impulse direction,
 * radius and depth are in unscaled root-local metres. Returns vertices moved. */
export function dent(group, { point, direction, radius, depth, seed = 0, scale } = {}) {
  if (!group?.isObject3D || point?.length !== 3 || direction?.length !== 3 ||
      ![...point, ...direction, radius, depth, seed].every(Number.isFinite) || !(radius > 0 && depth > 0)) return 0
  const d = group.position.clone().fromArray(direction).normalize()
  if (!d.lengthSq()) return 0
  const phase = (Math.imul(seed, 0x9e3779b1) >>> 0) * (2 * Math.PI / 2 ** 32)
  const u = d.clone().set(Math.abs(d.x) < .8 ? 1 : 0, Math.abs(d.x) < .8 ? 0 : 1, 0)
    .cross(d).normalize().applyAxisAngle(d, phase)
  const v = d.clone().cross(u)
  // Limit compression per blow so the back of a thin panel cannot fold
  // through its front. Successive impacts act on the already-deformed mesh.
  const strength = Math.min(.48, depth / radius)
  const frame = group.matrix.clone().makeScale(1 / radius, 1 / radius, 1 / radius)
    .setPosition(-point[0] / radius, -point[1] / radius, -point[2] / radius)
  // Directly registered meshes have their scale baked into the colliders.
  // Carry this same metric through the deformation and its normal transform.
  if (scale) frame.scale(scale)
  let changed = 0
  function visit(o, m) {
    const name = o.name.replace(/([a-z])([A-Z])/g, '$1 $2')
    if (o.isBone || o.isSkinnedMesh || o.isBatchedMesh ||
        /(?:^|[^a-z])(?:wheels?|tyres?|tires?|driver|rider|passengers?|cabin|contact(?:quad|shadow)?)(?:[^a-z]|$)/i.test(name)) return
    if (o.isMesh) changed += deform(o, m, d, u, v, phase, strength)
    for (const child of o.children) {
      if (child.matrixAutoUpdate) child.updateMatrix()
      visit(child, m.clone().multiply(child.matrix))
    }
  }
  visit(group, frame)
  return changed
}
