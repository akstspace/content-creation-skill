// Static street contacts in absolute Three metres. Read the settled world once,
// after strike and lockScene. No mesh updates, new map requests or frame work.
const STEP = 0.12, LOW = 8, WATER = 2 // world/kerbs.ts and world/shapes.ts

/** Boxes touching a horizontal disc, closest first. The caller supplies the
 * continuous road plane at -STEP. Only loaded scenery can contribute. Wall
 * gaps are physical; windows and doors painted on facades stay closed.
 * Radius is in metres. The limit counts individual boxes, including pavement. */
export function mapColliders(world, { x = world?.eye?.x ?? 0, z = world?.eye?.z ?? 0, radius = 32, limit = 384 } = {}) {
  if (!world || ![x, z, radius, limit].every(Number.isFinite) || radius <= 0 || limit < 1) return []
  radius = Math.min(96, radius)
  limit = Math.min(1024, Math.floor(limit))

  // Keep the nearest candidates even when workers delivered tiles in another
  // order. Identical contacts (e.g. two sides of a compound wall) count once.
  let candidates = new Map()
  const nearest = () => [...candidates].sort(([a, u], [b, v]) => u.distance - v.distance || (a < b ? -1 : a > b ? 1 : 0)).slice(0, limit)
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
    candidates.set(id, { distance, spec })
    if (candidates.size >= 2 * limit) candidates = new Map(nearest())
  }

  const area = { x, z, radius, add }, hedges = instances(world, area)
  for (const chunk of world.chunks?.values() ?? world.views?.() ?? []) {
    if (chunk.state && chunk.state !== 'ready') continue
    walls(chunk, area, hedges.has(`c${chunk.id}`))
    pavement(chunk, world.frame?.chunkSize ?? chunk.size, area)
    beams(chunk.up, chunk, area) // bridge rails
  }
  for (const detail of world.details?.values() ?? []) {
    if (!detail.state || detail.state === 'ready') beams(detail.group, detail, area)
  }
  return nearest().map(([, candidate]) => candidate.spec)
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
  if (top < 0.25 || base > 0.7 || /^(boat-|bed-|box-|ivy|bougainvillea|reeds|litter-)/.test(id)) return []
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

function instances(world, { x, z, radius, add }) {
  const copies = world.copies, hedges = new Set()
  if (!copies?.kinds?.size) {
    // A reduced world may expose only the furniture-inclusive public query.
    for (const b of copies?.bulky?.(x, z, radius + 8, true) ?? []) {
      const [w, d] = b.half, base = world.level?.(b.x, b.z) ?? 0
      // Copies.bulky uses 0.4 * scale for each trunk half extent and 5 * scale for the top.
      const id = b.id ?? (w === d && Math.abs(b.top - 5 * w / 0.4) < 0.001 ? 'tree:trunk' : 'bulky')
      add(id, surface(id), b.x, base + b.top / 2, b.z, 2 * w, b.top, 2 * d, Math.atan2(b.sin, b.cos))
    }
    return hedges
  }
  // All materials of a shape share the same batches. b.off includes trees
  // thinned by surveys and everything hidden by strike; b.hid is only stale
  // camera occlusion. Unlike bulky(), the batches retain ids and actual Y.
  for (const [k] of copies.kinds.values()) {
    if (!k) continue
    const { id, batches, model } = k, geo = model?.lods?.[0]?.geo
    if (!geo?.boundingBox) continue
    const far = Math.min(copies.range ?? Infinity, model.lods.at(-1).upTo ?? Infinity)
    let boxes
    for (const b of batches) {
      if (id === 'hedge-tall') hedges.add(b.owner)
      const m = b.m
      for (let i = 0; i < b.x.length / 2; i++) {
        if (b.off?.[i]) continue
        const ox = b.x[i * 2], oz = b.x[i * 2 + 1], j = i * 16
        if (Math.abs(ox - x) > radius + 8 || Math.abs(oz - z) > radius + 8) continue
        if (Math.hypot(ox - (copies.x ?? x), oz - (copies.z ?? z)) > far) continue
        const sx = Math.hypot(m[j], m[j + 2]), sy = m[j + 5], sz = Math.hypot(m[j + 8], m[j + 10])
        const yaw = Math.atan2(-m[j + 2], m[j])
        boxes ??= parts(id, geo)
        for (const [u, v, t, w, h, d, material] of boxes) {
          add(id, material, ox + m[j] * u + m[j + 8] * t, m[j + 13] + sy * v, oz + m[j + 2] * u + m[j + 10] * t, w * sx, h * sy, d * sz, yaw)
        }
      }
    }
  }
  return hedges
}
