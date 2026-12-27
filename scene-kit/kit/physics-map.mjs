// Static street contacts in absolute Three metres. Read the settled world once,
// after strike and lockScene. No mesh updates, new map requests or frame work.
import { physicsProfile } from './physics-profiles.mjs'
import { materialParts } from './physics-parts.mjs'
import { collisionShapes } from './physics-shapes.mjs'

const STEP = 0.12, LOW = 8, WATER = 2 // world/kerbs.ts and world/shapes.ts

/** Objects touching a horizontal disc, closest first. The caller supplies the
 * continuous road plane at -STEP. Only loaded scenery can contribute. Wall
 * gaps are physical; windows and doors painted on facades stay closed.
 * Radius is in metres. The limit counts individual primitives, including
 * pavement. A catalogue copy is admitted whole by its closest part. */
export function mapColliders(world, { x = world?.eye?.x ?? 0, z = world?.eye?.z ?? 0, radius = 32, limit = 384 } = {}, library) {
  if (!world || ![x, z, radius, limit].every(Number.isFinite) || radius <= 0 || limit < 1) return []
  radius = Math.min(96, radius)
  limit = Math.min(1024, Math.floor(limit))

  // Bound candidates separately by cost: even a full budget can only take
  // floor(limit / cost) of that size. Keep cheaper objects for spare slots.
  const buckets = new Map()
  const rank = ([a, u], [b, v]) => u.distance - v.distance || (a < b ? -1 : a > b ? 1 : 0)
  function keep(id, distance, specs) {
    if (!specs.length || specs.length > limit || !(distance <= radius * radius)) return
    const cost = specs.length, capacity = Math.floor(limit / cost)
    let bucket = buckets.get(cost)
    if (!bucket) buckets.set(cost, bucket = new Map())
    bucket.set(id, { distance, specs })
    if (bucket.size >= 2 * capacity) buckets.set(cost, new Map([...bucket].sort(rank).slice(0, capacity)))
  }
  function add(kind, material, cx, cy, cz, w, h, d, yaw = 0) {
    if (!(w > 0 && h > 0 && d > 0) || ![cx, cy, cz, w, h, d, yaw].every(Number.isFinite)) return
    const dx = x - cx, dz = z - cz, c = Math.cos(yaw), s = Math.sin(yaw)
    const u = Math.max(0, Math.abs(dx * c - dz * s) - w / 2), v = Math.max(0, Math.abs(dx * s + dz * c) - d / 2)
    const distance = u * u + v * v
    if (distance > radius * radius) return
    const center = [cx, cy, cz], size = [w, h, d]
    const id = `map:${kind}:${[...center, ...size, yaw].join(',')}`
    const spec = { type: 'box', id, material, center, size }
    if (yaw) spec.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]
    keep(id, distance, [spec])
  }

  const area = { x, z, radius, limit, add, keep }, hedges = instances(world, area, library)
  for (const chunk of world.chunks?.values() ?? []) {
    if (chunk.state && chunk.state !== 'ready') continue
    walls(chunk, area, hedges.has(`c${chunk.id}`))
    pavement(chunk, world.frame?.chunkSize, area)
    beams(chunk.up, chunk, area) // bridge rails
  }
  for (const detail of world.details?.values() ?? []) {
    if (!detail.state || detail.state === 'ready') beams(detail.group, detail, area)
  }
  const result = [], nearest = [...buckets.values()].flatMap(bucket => [...bucket]).sort(rank)
  for (const [, { specs }] of nearest) {
    if (result.length + specs.length <= limit) result.push(...specs)
    if (result.length === limit) break
  }
  return result
}

// sight.ts stores local ax,az,bx,bz,top. Keep individual spans: joining the
// outlines, or using the footprint of a whole building, closes passageways.
function walls(chunk, { x, z, radius, add }, hasHedges) {
  const p = chunk.walls, r = radius + 0.1
  for (let i = 0; i + 4 < p?.length; i += 5) {
    let ax = chunk.x + p[i], az = chunk.z + p[i + 1], bx = chunk.x + p[i + 2], bz = chunk.z + p[i + 3]
    const h = p[i + 4]
    if (Math.min(ax, bx) > x + r || Math.max(ax, bx) < x - r || Math.min(az, bz) > z + r || Math.max(az, bz) < z - r) continue
    // build.ts stamps a two-sided sight line even for clipped hedges. Use
    // their surviving instances so striking a hedge opens the actual gap.
    if (hasHedges && Math.abs(h - 1.9) < 0.001 && p[i] === p[i + 7] && p[i + 1] === p[i + 8] &&
        p[i + 2] === p[i + 5] && p[i + 3] === p[i + 6] && h === p[i + 9]) { i += 5; continue }
    if (ax > bx || (ax === bx && az > bz)) { [ax, bx] = [bx, ax]; [az, bz] = [bz, az] }
    const dx = bx - ax, dz = bz - az
    add('wall', 'stone', (ax + bx) / 2, h / 2, (az + bz) / 2, Math.hypot(dx, dz), h, 0.2, -Math.atan2(dz, dx))
  }
}

// Detail barriers and bridge railings are retained only as SolidBuilder meshes.
// beam() emits four upright quads then a level cap. Recover the box from the
// cap and first lower corner; never put a solid slab across an entire fence.
function beams(group, origin, { x, z, radius, add }) {
  for (const mesh of group?.children ?? []) {
    const a = mesh.geometry?.attributes
    if (a?.normal?.itemSize !== 3 || a.color?.itemSize !== 3 || a.kerb || a.surf || !a.position?.array) continue
    const p = a.position.array, n = a.normal.array
    for (let i = 48; i + 11 < p.length; i += 12) {
      if (n[i + 1] !== 1 || n[i + 4] !== 1 || n[i + 7] !== 1 || n[i + 10] !== 1 ||
          p[i] !== p[i - 48] || p[i + 2] !== p[i - 46]) continue
      const cx = origin.x + (p[i] + p[i + 6]) / 2, cz = origin.z + (p[i + 2] + p[i + 8]) / 2
      const dx = p[i + 3] - p[i], dz = p[i + 5] - p[i + 2], len = Math.hypot(dx, dz)
      const depth = Math.hypot(p[i + 9] - p[i], p[i + 11] - p[i + 2])
      if (Math.abs(cx - x) > radius + len / 2 + depth || Math.abs(cz - z) > radius + len / 2 + depth) continue
      const low = p[i - 47], high = p[i + 1]
      add('barrier', depth > 0.15 ? 'stone' : 'metal', cx, (low + high) / 2, cz, len, high - low, depth, -Math.atan2(dz, dx))
    }
  }
}

// Merge horizontal runs of raised cells across matching rows. Cell.Solid is
// stamped *before* strike, so it can still cover a removed car or post. Use
// only water and the road-level bit here; a kerb is the side of a slab.
function pavement({ x: ox, z: oz, cells }, size, { x, z, radius, add }) {
  if (!cells?.length || !(size > 0) || !Number.isFinite(ox) || !Number.isFinite(oz)) return
  const n = Math.sqrt(cells.length), unit = size / n
  if (!Number.isInteger(n) || !Number.isFinite(unit) || unit <= 0) return
  const from = a => Math.max(0, Math.floor((a - radius) / unit)), to = a => Math.min(n, Math.ceil((a + radius) / unit))
  const left = from(x - ox), right = to(x - ox), start = from(z - oz), end = to(z - oz)
  if (left >= right || start >= end) return
  // At large radii / very high latitudes keep the sample count bounded.
  const stride = Math.max(1, Math.ceil(2 * radius / (256 * unit)))
  const rows = Math.ceil((end - start) / stride), cols = Math.ceil((right - left) / stride)
  let open = new Map()
  // The extra column ends the last run, the extra row closes every slab.
  for (let j = 0; j <= rows; j++) {
    const row = Math.min(start + j * stride, end), next = new Map()
    const offset = Math.floor((row + Math.min(row + stride, end)) / 2) * n
    let run = -1
    for (let i = 0; j < rows && i <= cols; i++) {
      const col = Math.min(left + i * stride, right)
      const cell = i < cols ? cells[offset + Math.floor((col + Math.min(col + stride, right)) / 2)] : LOW
      if (!(cell & LOW) && (cell & 7) !== WATER) {
        if (run < 0) run = col
      } else if (run >= 0) {
        const key = run * (n + 1) + col
        next.set(key, open.get(key) ?? { a: run, b: col, first: row })
        open.delete(key)
        run = -1
      }
    }
    for (const { a, b, first } of open.values()) {
      add('pavement', 'stone', ox + (a + b) * unit / 2, -STEP / 2, oz + (first + row) * unit / 2, (b - a) * unit, STEP, (row - first) * unit)
    }
    open = next
  }
}

function surface(id) {
  if (/^(tree:|hedge|shrub|topiary|bench-(slat|paris)|crates|cafe-|table-|tea-)/.test(id)) return 'wood'
  if (/^(bench-(stone|tiled)|bollard-stone|milestone|pot|planter|shrine|heap-sand)/.test(id)) return 'stone'
  if (/^(bin-(wheelie|bag|grit)|chair-plastic|bags-|cones-)/.test(id)) return 'plastic'
  if (id === 'stop-cabin') return 'glass'
  return 'metal'
}

// Local centre, full dimensions and material. Keep the entrances open on the
// street side (-Z) of the shelter and stairs, and along X under scaffolding.
const structures = {
  'stop-shelter': [
    [0, 1.18, 0.66, 4.15, 2.36, 0.07, 'glass'], [2.04, 1.18, 0.12, 0.07, 2.36, 1.1, 'glass'],
    [-1.96, 1.11, 0.12, 0.14, 2.22, 1.36, 'metal'], [0, 2.41, -0.06, 4.48, 0.12, 1.64, 'metal'],
    [0.62, 0.45, 0.33, 1.9, 0.07, 0.4, 'wood'],
  ],
  'metro-entrance': [[0, 0.55, 2, 2.3, 1.1, 0.2, 'metal'], ...[-1.05, 1.05].map(x => [x, 0.55, 0, 0.2, 1.1, 4, 'metal'])],
  'shed-scaffold': [[0, 2.94, 0, 3, 0.38, 2.7, 'wood'], ...[-1.2, 1.2].flatMap(z => [-1.45, 1.45].map(x => [x, 1.375, z, 0.1, 2.75, 0.1, 'metal']))],
}

// Derive extents once per nearby model, ignoring grit and soft contact-shadow
// planes. On cars leave space over the bonnet; on benches above the seat.
function parts(id, geo) {
  if (Object.hasOwn(structures, id)) return structures[id]
  const { min, max } = geo.boundingBox, top = max.y, base = Math.max(0, min.y), material = surface(id)
  if (id.startsWith('tree:')) {
    const h = Math.min(top, 5) // same trunk approximation as Copies.bulky
    return [[0, h / 2, 0, 0.8, h, 0.8, 'wood']]
  }
  if (top < 0.25 || base > 0.7 || /^(boat-|box-)/.test(id)) return []
  if (/^(lamp-|signal-|pole-|stop-pole|sign-|mirror-|beacon-)/.test(id)) {
    const width = id.startsWith('sign-') ? 0.08 : id === 'pole-wires' ? 0.24 : 0.16
    return [[0, top / 2, 0, width, top, width, material]]
  }
  const p = geo.attributes?.position?.array
  function section(low, high, first = low) {
    let left = Infinity, right = -Infinity, front = Infinity, back = -Infinity
    const bottom = Math.max(first, 0.03)
    for (let i = 0; i < p?.length; i += 3) {
      if (p[i + 1] < bottom || p[i + 1] > high) continue
      left = Math.min(left, p[i]); right = Math.max(right, p[i]); front = Math.min(front, p[i + 2]); back = Math.max(back, p[i + 2])
    }
    if (!(left < right && front < back)) { left = min.x; right = max.x; front = min.z; back = max.z }
    return [(left + right) / 2, (low + high) / 2, (front + back) / 2, right - left, high - low, back - front, material]
  }
  if (p && id === 'cafe-parasol') return [section(base, 0.9), [0, 1.53, 0, 0.05, 1.26, 0.05, 'wood'], section(2.16, top)]
  if (p && (id === 'fruit-stall' || id === 'street-food')) return [section(base, 1.35), section(2.06, top)]
  const split = geo.userData?.hubs?.length >= 4 ? Math.min(1.15, top * 0.62) : id.startsWith('bench-') ? 0.45 : 0
  if (p && split > base && top > split + 0.2) return [section(base, split), section(split, top, split + 0.15)]
  return [section(base, top)]
}

const identity = [0, 0, 0, 1]
const mapped = new Set(['street', 'vehicle', 'boat', 'tree', 'plant', 'model', 'landmark'])

// Copies are yaw-only. The street recipes additionally pitch, roll OR yaw a
// part (a windscreen, wheel, angled chair back...). Project in copy axes so
// long narrow parts and the holes between them don't distort the query.
function footprint(part, [a, b, c, w] = identity, dx, dz) {
  if (part.size) {
    const [width, height, depth] = part.size
    if (b) {
      const cos = 1 - 2 * b * b, sin = 2 * b * w, u = dx * cos - dz * sin
      dz = dx * sin + dz * cos
      dx = u
    }
    const halfX = width * Math.abs(.5 - c * c) + height * Math.abs(c * w)
    const halfZ = depth * Math.abs(.5 - a * a) + height * Math.abs(a * w)
    return Math.max(0, Math.abs(dx) - halfX) ** 2 + Math.max(0, Math.abs(dz) - halfZ) ** 2
  }
  if (part.height && (a || c)) {
    // Measure along and across the projected axle. A tyre projects to an
    // exact rectangle; tilted mast caps use their enclosing rectangle.
    const x = 2 * (a * b - c * w), z = 2 * (a * w + b * c), span = Math.hypot(x, z)
    if (span > 0) {
      const end = Math.max(0, Math.abs(dx * x + dz * z) / span - part.height * span / 2)
      const side = Math.abs(dx * z - dz * x) / span
      if (part.type === 'capsule') return Math.max(0, Math.hypot(end, side) - part.radius) ** 2
      const cap = part.radius * Math.abs(1 - 2 * (a * a + c * c))
      return Math.max(0, end - cap) ** 2 + Math.max(0, side - part.radius) ** 2
    }
  }
  return Math.max(0, Math.hypot(dx, dz) - part.radius) ** 2
}

// The parked meshes in vehicles/bike.ts and motor.ts already lean on the
// stand. Their upright() callback builds the separate moving version.
const stand = { 'bike-road': .06, 'bike-dutch': .075, 'bike-share': .07, scooter: .02, motorbike: .13 }

// The library measures design zero. Other versions of a van, pickup, etc.
// share the recipe but can differ by a metre. Use the same near-LOD bounds
// as build-library for ratios only; mirrors and shadows stay out of the hull.
// Vehicle Form stores the real tyre centres (including dual wheels).
function parked(parts, entry, geo) {
  if (geo?.userData?.upright && Object.hasOwn(stand, entry.id)) {
    const lean = stand[entry.id], cos = Math.cos(lean), sin = Math.sin(lean)
    for (const p of parts) {
      const [x, y, z] = p.center, [,, c, w] = p.rotation ?? identity
      const half = lean / 2 + Math.atan2(c, w)
      p.center = [x * cos - y * sin, x * sin + y * cos, z]
      p.rotation = [0, 0, Math.sin(half), Math.cos(half)]
    }
    return parts
  }
  const hubs = geo?.userData?.hubs, tyre = parts.find(p => p.type === 'cylinder')
  if (!tyre || !(hubs?.length >= 4) || !Array.from(hubs).every(h =>
    h?.centre?.length === 3 && Array.from(h.centre).every(Number.isFinite) && h.centre[1] > 0)) return parts
  const body = parts.filter(p => p.type !== 'cylinder')
  if (entry.shapes > 1 && geo.boundingBox && body.every(p => p.type === 'box')) {
    const { min, max } = geo.boundingBox
    const scale = ['x', 'y', 'z'].map((axis, i) => (max[axis] - min[axis]) / entry.size[i])
    // Disregard placeholder or outlier bounds well outside the design range.
    if (scale.every(n => n > .6 && n < 1.4)) for (const p of body) {
      p.center = p.center.map((v, i) => v * scale[i])
      p.size = p.size.map((v, i) => v * scale[i])
      if (p.rotation?.[0] && !p.rotation[1] && !p.rotation[2]) {
        // Keep the ends of the sloped panels together after stretching.
        const [a, , , w] = p.rotation, y = 2 * a * w * scale[1], z = (1 - 2 * a * a) * scale[2]
        const half = Math.atan2(y, z) / 2
        p.rotation = [Math.sin(half), 0, 0, Math.cos(half)]
        p.size[2] *= Math.hypot(y, z) / scale[2]
      }
    }
  }
  for (const { centre } of hubs) body.push({ ...tyre, center: [...centre], radius: centre[1], height: tyre.height * centre[1] / tyre.radius })
  return body
}

function catalogue(id, entry, geo) {
  if (!mapped.has(entry?.kind) || !Array.isArray(entry.size) || entry.size.length !== 3 ||
      !entry.size.every(n => Number.isFinite(n) && n > 0) || !Number.isFinite(entry.base ?? 0)) return
  const asset = { ...entry, id }, shapes = collisionShapes(asset)
  // An unrecognised recipe falls back to the full metadata box. Prefer the
  // mesh sections below in that case, especially for off-centre props.
  if (geo?.boundingBox && shapes.length === 1 && shapes[0].size?.every((n, i) => n === entry.size[i])) return
  // Resolve the original layout before a variant substitutes its actual hubs.
  // A dual axle may duplicate tyres, or move them past a roof sign.
  const surfaces = materialParts(asset, shapes, physicsProfile(asset))
  for (const [i, p] of shapes.entries()) {
    const { role, material, friction, restitution } = surfaces[i]
    Object.assign(p, { role, material, friction, restitution })
  }
  const parts = entry.kind === 'vehicle' ? parked(shapes, asset, geo) : shapes
  let reach = 0
  for (const p of parts) {
    const dims = p.size ?? (p.type === 'ball' ? [p.radius] : [p.radius, p.height])
    if (!dims.every(n => Number.isFinite(n) && n > 0) || !p.center.every(Number.isFinite)) return
    const extent = p.size ? Math.hypot(...p.size) / 2 : p.radius + (p.height ?? 0) / 2
    reach = Math.max(reach, Math.hypot(p.center[0], p.center[2]) + extent)
  }
  return { parts, reach }
}

function compound(area, parts, id, ox, oy, oz, sx, sy, sz, yaw) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw), s = Math.sin(yaw / 2), r = Math.cos(yaw / 2)
  const dx = area.x - ox, dz = area.z - oz, x = dx * cos - dz * sin, z = dx * sin + dz * cos
  const key = `map:${id}:${[ox, oy, oz, sx, sy, sz, yaw].join(',')}`
  let distance = Infinity
  const specs = []
  for (const p of parts) {
    const [u, v, t] = p.center, px = sx * u, pz = sz * t
    const center = [ox + px * cos + pz * sin, oy + sy * v, oz - px * sin + pz * cos]
    const { type, role, material, friction, restitution } = p
    const spec = { id: `${key}:${specs.length}`, type, role, material, friction, restitution, center }
    const [a, b, c, w] = p.rotation ?? identity
    if (yaw || p.rotation) spec.rotation = [r * a + s * c, r * b + s * w, r * c - s * a, r * w - s * b]
    if (p.size) spec.size = [p.size[0] * sx, p.size[1] * sy, p.size[2] * sz]
    else {
      // Copies only stretches trees non-uniformly. Inscribe round wood in
      // the narrower axis, preserving the vertical span including end caps.
      const horizontal = Math.abs(1 - 2 * (a * a + c * c)) < 1e-6
      const radialScale = p.type === 'cylinder' ? Math.min(sx, sz) : Math.min(sx, sy, sz)
      spec.radius = p.radius * (horizontal ? sy : radialScale)
      if (p.height) spec.height = p.height * (horizontal ? (c ? sx : sz) : sy)
      if (p.type === 'capsule') spec.height += 2 * (p.radius * sy - spec.radius)
    }
    distance = Math.min(distance, footprint(spec, p.rotation, x - px, z - pz))
    specs.push(spec)
  }
  area.keep(key, distance, specs)
}

function instances(world, area, library) {
  const { x, z, radius, add } = area
  const copies = world.copies, hedges = new Set()
  if (!copies?.kinds.size) return hedges
  // All materials of a shape share the same batches. b.off includes trees
  // thinned by surveys and everything hidden by strike; b.hid is only stale
  // camera occlusion. Unlike bulky(), the batches retain ids and actual Y.
  for (const [k] of copies.kinds.values()) {
    if (!k) continue
    const { id, batches, model } = k, geo = model?.lods?.[0]?.geo
    // Keep soft ground cover and scattered wrappers permeable.
    if (/^(bed-|ivy|bougainvillea-wall|reeds|litter-)/.test(id)) continue
    const recipe = catalogue(id, library.get(id), geo)
    if (!recipe && !geo?.boundingBox) continue
    const far = Math.min(copies.range ?? Infinity, model?.lods?.at(-1)?.upTo ?? Infinity)
    let boxes
    for (const b of batches) {
      if (id === 'hedge-tall') hedges.add(b.owner)
      if (recipe && recipe.parts.length > area.limit) continue
      const m = b.m
      for (let i = 0; i < b.x.length / 2; i++) {
        if (b.off?.[i]) continue
        const ox = b.x[i * 2], oz = b.x[i * 2 + 1], j = i * 16, oy = m[j + 13]
        const sx = Math.hypot(m[j], m[j + 2]), sy = m[j + 5], sz = Math.hypot(m[j + 8], m[j + 10])
        const reach = recipe ? recipe.reach * Math.max(sx, sy, sz) : 8
        if (Math.abs(ox - x) > radius + reach || Math.abs(oz - z) > radius + reach) continue
        if (Math.hypot(ox - (copies.x ?? x), oz - (copies.z ?? z)) > far) continue
        if (!(sx > 0 && sy > 0 && sz > 0) || ![ox, oy, oz, sx, sy, sz].every(Number.isFinite)) continue
        const yaw = Math.atan2(-m[j + 2], m[j])
        if (recipe) {
          compound(area, recipe.parts, id, ox, oy, oz, sx, sy, sz, yaw)
          continue
        }
        boxes ??= parts(id, geo)
        for (const [u, v, t, w, h, d, material] of boxes) {
          add(id, material, ox + m[j] * u + m[j + 8] * t, oy + sy * v, oz + m[j + 2] * u + m[j + 10] * t, w * sx, h * sy, d * sz, yaw)
        }
      }
    }
  }
  return hedges
}
