// Clip and integrate in a unit cube. The final diagonal scale preserves
// convexity, winding and centroids even for very thin panes and long beams.
const axes = [0, 1, 2]
const corners = Array.from({ length: 8 }, (_, j) => axes.map(i => j & (1 << i) ? .5 : -.5))
const cube = [[0,2,3,1], [4,5,7,6], [0,1,5,4], [2,6,7,3], [0,4,6,2], [1,3,7,5]]
  .map(face => face.map(i => corners[i]))
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
const mix = (a, b, t) => axes.map(i => a[i] + t * (b[i] - a[i]))
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]
const det = (a, b, c) => a[0] * (b[1]*c[2] - b[2]*c[1]) +
  a[1] * (b[2]*c[0] - b[0]*c[2]) + a[2] * (b[0]*c[1] - b[1]*c[0])

function generator(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Hemisphere radius as a fraction of the full vertical extent.
function capHeight(type, size) {
  if (type === 'ball') return .5
  if (type !== 'capsule') return 0
  const cap = .5 * size[0] / size[1]
  return .5 - cap < 1e-6 ? .5 : cap
}

// Revolve one profile around local Y. Using the same angles on every ring
// makes the connecting quads planar.
function roundHull(cap) {
  // Keep the inscribed volume within 1% even when both caps meet. Share
  // the meridians between rings, including the cylinder's end polygons.
  const sides = 36, rings = [], faces = [], steps = cap < 1e-5 ? 1 : 12
  const circle = Array.from({ length: sides }, (_, i) => {
    const a = i * 2 * Math.PI / sides
    return [Math.cos(a), Math.sin(a)]
  })
  for (let j = 0; j < steps; j++) {
    const angle = j * Math.PI / (2 * steps)
    const r = .5 * Math.cos(angle), y = .5 - cap + cap * Math.sin(angle)
    const ring = circle.map(([x, z]) => [r*x, y, r*z])
    if (y > 0) rings.unshift(ring.map(([x, h, z]) => [x, -h, z]))
    rings.push(ring)
  }
  const bottom = rings[0], top = rings[rings.length - 1]
  if (!cap) faces.push(bottom, [...top].reverse())
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides
    if (cap) faces.push([bottom[i], bottom[j], [0,-.5,0]], [top[j], top[i], [0,.5,0]])
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1], b = rings[k]
      faces.push([a[i], b[i], b[j], a[j]])
    }
  }
  return faces
}

// Measure from the closest point of the axial segment. A lateral blow to
// a tall shaft keeps its height, and a hit above a disk keeps its radius.
// The inset also leaves room for the facets of the inscribed hull.
function projectRound([x, y, z], cap, size = [1, 1, 1]) {
  const h = y / size[1], shaft = clamp(h, cap - .5, .5 - cap)
  const vertical = cap && h !== shaft ? y - shaft * size[1] : 0
  // Bound only the offset from the shaft before dividing by potentially
  // tiny dimensions. Even Number.MAX_VALUE contacts keep their direction.
  const distance = Math.max(Math.abs(x), Math.abs(vertical), Math.abs(z))
  const scale = Math.min(1, Math.max(1, ...size) / distance)
  const u = x * scale / size[0], v = z * scale / size[2]
  const dy = cap ? vertical * scale / size[1] / (2 * cap) : 0
  const k = Math.min(1, .48 / Math.hypot(u, dy, v))
  // Very short caps use one ring and a pole, so stay below that ring.
  const limit = cap < 1e-5 ? .499 : .5
  return [u*k, clamp(shaft + 2*cap*dy*k, -limit, limit), v*k]
}

function impact(type, size, point, paneAxis, cap) {
  if (type === 'box') return axes.map(i => {
    const limit = i === paneAxis ? .5 : .46
    return clamp(point[i] / size[i], -limit, limit)
  })
  return projectRound(point, cap, size)
}

// Keep the negative half-space. Always intersect edges in the same direction
// so the two faces sharing an edge have identical vertices after rounding.
function clip(faces, at, n) {
  const distance = p => (p[0]-at[0])*n[0] + (p[1]-at[1])*n[1] + (p[2]-at[2])*n[2]
  const abs = n.map(Math.abs), scale = Math.max(...abs), eps = 1e-10 * scale
  if (!faces.some(face => face.some(p => distance(p) > eps))) return faces
  const kept = [], cap = []
  for (const face of faces) {
    // Most facets of a round member lie entirely on one side of the cut.
    if (face.every(p => distance(p) < -eps)) { kept.push(face); continue }
    if (face.every(p => distance(p) > eps)) continue
    const polygon = []
    let a = face[face.length - 1], da = distance(a)
    for (const b of face) {
      const db = distance(b)
      if (da < -eps && db > eps) polygon.push(mix(a, b, da / (da - db)))
      if (db < -eps && da > eps) polygon.push(mix(b, a, db / (db - da)))
      if (db <= eps) polygon.push(b)
      a = b; da = db
    }
    if (polygon.length < 3) continue
    kept.push(polygon)
    for (const p of polygon) {
      if (Math.abs(distance(p)) <= eps && !cap.some(q => q[0] === p[0] && q[1] === p[1] && q[2] === p[2])) cap.push(p)
    }
  }
  // Project along the largest normal component, preserving orientation.
  if (cap.length >= 3) {
    const k = abs.indexOf(scale), u = (k + 1) % 3, v = (k + 2) % 3
    const x = cap.reduce((s, p) => s + p[u], 0) / cap.length
    const y = cap.reduce((s, p) => s + p[v], 0) / cap.length
    const angle = p => Math.atan2(p[v] - y, p[u] - x)
    cap.sort((a, b) => Math.sign(n[k]) * (angle(a) - angle(b)))
    kept.push(cap)
  }
  return kept
}

// Signed tetrahedra from the origin to each triangle give both the mass
// and its first moment. A vertex average would bias irregular cells.
function cell(faces) {
  let sum = 0
  const moment = [0, 0, 0], triangles = []
  for (const face of faces) {
    const a = face[0]
    for (let j = 2; j < face.length; j++) {
      const b = face[j - 1], c = face[j], d = det(a, b, c)
      sum += d
      for (const i of axes) moment[i] += d * (a[i] + b[i] + c[i])
      triangles.push(a, b, c)
    }
  }
  if (!(sum > 0)) return null
  return { faces, triangles, center: moment.map(x => x / (4 * sum)), volume: sum / 6 }
}

// Relative distance along the long and short axes, then radius of the
// dense impact zone. A short metric along the grain yields long splinters.
const grains = {
  stone: [1, 1, .14], organic: [.48, .85, .21], wood: [.19, 1, .13],
}

function proportions(size, [long, mid, thin], grain = 1, depth = 1) {
  const metric = [1, 1, 1]
  metric[long] = grain * Math.min(grain < .5 ? 1.5 : 5, size[long] / size[mid])
  metric[thin] = depth * Math.max(.05, size[thin] / size[mid])
  return metric
}

function voronoi(base, metric, hit, count, radius, random, project) {
  const weight = metric.map(x => x * x)
  const distance2 = (p, q) => weight[0]*(p[0]-q[0])**2 + weight[1]*(p[1]-q[1])**2 + weight[2]*(p[2]-q[2])**2
  const sites = [hit]
  // Best-candidate sampling avoids nearly coincident sites. Move the sampling
  // window inwards at an edge hit so the chip region still has some volume.
  while (sites.length < count) {
    const near = sites.length < Math.round(.4 * count)
    const span = metric.map(w => near ? Math.min(.96, 2 * radius / w) : .96)
    const min = span.map((s, i) => clamp(hit[i] - s / 2, -.48, .48 - s))
    let best, score = -1
    for (let k = 0; k < 7; k++) {
      const p = project(min.map((v, i) => v + span[i] * random()))
      let nearest = Infinity
      for (const q of sites) nearest = Math.min(nearest, distance2(p, q))
      if (nearest > score) { best = p; score = nearest }
    }
    sites.push(best)
  }
  // The bisector between two sites is the same plane from either side.
  return sites.map(a => {
    let faces = base.faces
    // Clip nearby sites first to discard most of a curved surface up front.
    const others = sites.filter(b => b !== a).sort((b, c) => distance2(a, b) - distance2(a, c))
    for (const b of others) {
      const midpoint = a.map((v, i) => (v + b[i]) / 2)
      faces = clip(faces, midpoint, weight.map((w, i) => w * (b[i] - a[i])))
    }
    return cell(faces)
  })
}

function split(piece, at, n) {
  const a = cell(clip(piece.faces, at, n)), b = cell(clip(piece.faces, at, n.map(x => -x)))
  if (!a || !b || Math.abs(a.volume + b.volume - piece.volume) > 1e-12) return null
  return [a, b]
}

// Stone crushes at the contact and leaves larger, angular blocks behind
// it. Restrict the secondary cracks to the cell containing the impact so
// chips can't extend across a curved surface to the other side of a prop.
function granular(base, size, order, hit, count, material, random, project) {
  const [grain, depth, radius] = grains[material]
  const metric = proportions(size, order, grain, depth)
  const extra = material === 'stone' ? Math.floor(count / 3) : 0
  const blocks = voronoi(base, metric, hit, count - extra, radius, random, project)
  if (!extra || !blocks[0]) return blocks
  const chips = [blocks.shift()]
  while (chips.length <= extra) {
    const piece = chips.reduce((a, b) => a.volume > b.volume ? a : b)
    const pair = split(piece, piece.center, metric.map(w => w * (random() - .5)))
    if (!pair) return null
    chips.splice(chips.indexOf(piece), 1, ...pair)
  }
  return chips.concat(blocks)
}

// Brittle pottery: cracks fan out in three dimensions from a point just
// beneath the strike. Each new plane passes through that point and an
// interior point of a large shard. Short transverse cracks release the tips.
function ceramic(base, size, order, apex, count, random) {
  const metric = proportions(size, order)
  const shards = [base], tips = Math.floor(.42 * count)
  while (shards.length < count - tips) {
    const shard = shards.reduce((a, b) => b.volume > a.volume ? b : a)
    const corner = shard.triangles[Math.floor(random() * shard.triangles.length)]
    const p = mix(shard.center, corner, .15 + .2 * random())
    const ray = axes.map(i => metric[i] * (p[i] - apex[i]))
    const n = cross(ray, axes.map(() => random() - .5)).map((v, i) => v * metric[i])
    const pair = split(shard, apex, n)
    if (!pair) return null
    shards.splice(shards.indexOf(shard), 1, ...pair)
  }
  shards.sort((a, b) => b.volume - a.volume)
  for (let j = 0; j < tips; j++) {
    const shard = shards[j]
    const n = axes.map(i => (shard.center[i] - apex[i]) * metric[i]**2 * (.7 + .6 * random()))
    const pair = split(shard, mix(apex, shard.center, .4 + .35 * random()), n)
    if (!pair) return null
    shards[j] = pair[1]
    shards.push(pair[0])
  }
  return shards
}

// Preferred tear angle in the broad face, angular variation, separation
// along the tear, through-thickness splitting, and contact concentration.
// Cloth parts along the weave; metal shears diagonally. Plastic panels
// branch around the strike while rubber pulls into longer, thicker strips.
const tears = {
  cloth:   [0,   .04, .18, 0,   .16],
  metal:   [.78, .23, .52, .28, .10],
  plastic: [.32, .48, .68, .47, .03],
  rubber:  [.14, .26, .31, .75, .22],
}

function tear(base, size, order, hit, count, material, random) {
  const [angle, jitter, spacing, depth, spread] = tears[material]
  const [long, mid, thin] = order, metric = proportions(size, order)
  const theta = angle * (random() < .5 ? -1 : 1)
  const x = Math.cos(theta), y = Math.sin(theta)
  const directions = [[y, x, 0], [x, -y, 0], [0, 0, 1]].map(([u, v, w]) => {
    const n = [0, 0, 0]
    n[long] = u * metric[long]; n[mid] = v; n[thin] = w * metric[thin]
    return n
  })
  const weights = [1, spacing, depth]
  const priority = c => c.volume / (spread + axes.reduce((d, i) => d + ((c.center[i] - hit[i]) * metric[i])**2, 0))
  const pieces = [base]
  while (pieces.length < count) {
    const piece = pieces.reduce((a, b) => priority(a) > priority(b) ? a : b)
    // Alternate long rips and cross-cuts according to the remaining spans.
    let best = -1, normal
    for (const [j, n] of directions.entries()) {
      let lo = Infinity, hi = -Infinity
      for (const p of piece.triangles) {
        const d = dot(p, n)
        lo = Math.min(lo, d); hi = Math.max(hi, d)
      }
      const score = weights[j] * (hi - lo) * (.8 + .4 * random())
      if (score > best) { best = score; normal = n }
    }
    const n = normal.map((v, i) => v + (i === thin ? depth : 1) * metric[i] * jitter * (2*random() - 1))
    // Aim toward the hit, but stop short of the support plane even if the
    // hit is outside this piece. Both children then have an interior.
    const center = dot(piece.center, n), offset = dot(hit, n) - center
    let reach = 0
    for (const p of piece.triangles) reach = Math.max(reach, Math.sign(offset) * (dot(p, n) - center))
    const t = offset ? Math.min(.72, .52 * reach / Math.abs(offset)) : 0
    const pair = split(piece, mix(piece.center, hit, t), n)
    if (!pair) return null
    pieces.splice(pieces.indexOf(piece), 1, ...pair)
  }
  return pieces
}

function glass(base, size, [u, v, thin], hit, count, random) {
  // All radial cracks meet on a slightly oblique line through the impact.
  // Limit its tilt so it stays inside the pane even on a corner strike.
  const tilt = Math.min(.035, .3 * size[thin] / size[v])
  const tx = (2 * random() - 1) * tilt, ty = (2 * random() - 1) * tilt
  function plane(x, y) {
    const normal = [0, 0, 0]
    normal[u] = x; normal[v] = y; normal[thin] = -x * tx - y * ty
    return normal
  }
  const offset = p => [p[u] - hit[u] - tx * (p[thin] - hit[thin]), p[v] - hit[v] - ty * (p[thin] - hit[thin])]
  const sectors = [base], spokes = Math.min(count, Math.round(2.2 * Math.sqrt(count)))
  // Split through an interior point of the largest sector. This distributes
  // spokes over the available panel even when the hit is far off centre.
  while (sectors.length < spokes) {
    const wedge = sectors.reduce((a, b) => b.volume > a.volume ? b : a)
    const vertex = wedge.triangles[Math.floor(random() * wedge.triangles.length)]
    const p = sectors.length === 1 ? axes.map(() => .3 * (random() - .5)) : mix(wedge.center, vertex, .15 + .2 * random())
    const [x, y] = offset(p)
    const pair = split(wedge, hit, plane(-y, x))
    if (!pair) return null
    sectors.splice(sectors.indexOf(wedge), 1, ...pair)
  }
  // Allocate transverse cracks by area. Cutting a fixed fraction off the
  // remaining radius would put most of a dense wedge in its outermost shard.
  const cuts = sectors.map(() => 0), pieces = []
  for (let i = spokes; i < count; i++) {
    const areas = sectors.map((c, j) => c.volume / (1 + cuts[j]))
    cuts[areas.indexOf(Math.max(...areas))]++
  }
  for (const [i, sector] of sectors.entries()) {
    let outer = sector
    const [x, y] = offset(sector.center)
    // Work outwards, reserving a smaller share for the impact chip. The
    // changing slope can end a crack on the previous cut or on either spoke.
    const weights = Array.from({ length: cuts[i] + 1 }, (_, j) =>
      j === 0 ? .1 + .45 * random() : .72 + .56 * random())
    let remaining = weights.reduce((sum, w) => sum + w, 0)
    for (let j = 0; j < cuts[i]; j++) {
      const skew = (random() < .5 ? -1 : 1) * (.25 + random())
      const n = plane(x - skew*y, y + skew*x)
      const target = outer.volume * weights[j] / remaining
      remaining -= weights[j]
      // Bisect the projected extent for a bounded volume-based spacing,
      // including wedges that wrap a corner or have an oblique outer edge.
      const depth = p => (p[u]-hit[u])*n[u] + (p[v]-hit[v])*n[v] + (p[thin]-hit[thin])*n[thin]
      let a = outer.center, b = outer.center
      for (const p of outer.triangles) {
        if (depth(p) < depth(a)) a = p
        if (depth(p) > depth(b)) b = p
      }
      for (let k = 0; k < 10; k++) {
        const mid = mix(a, b, .5)
        const inner = cell(clip(outer.faces, mid, n))
        if (!inner || inner.volume < target) a = mid
        else b = mid
      }
      const pair = split(outer, mix(a, b, .5), n)
      if (!pair) return null
      pieces.push(pair[0])
      outer = pair[1]
    }
    pieces.push(outer)
  }
  return pieces
}

function fragment({ triangles, center, volume }, size, boxVolume) {
  const vertices = new Float32Array(3 * triangles.length)
  const tri = [[0,0,0], [0,0,0], [0,0,0]]
  let sum = 0
  for (let j = 0; j < triangles.length; j++) {
    for (const i of axes) {
      vertices[3*j+i] = (triangles[j][i] - center[i]) * size[i]
      tri[j%3][i] = vertices[3*j+i]
    }
    // Test the actual rounded geometry against its interior point.
    if (j%3 === 2) {
      const d = det(...tri)
      if (!(d > 1e-12 * boxVolume)) return null
      sum += d
    }
  }
  // Keep the integrated volume for assigning mass, but reject slivers
  // whose rounded collision geometry would disagree with that mass.
  const expected = volume * boxVolume
  if (Math.abs(sum / 6 - expected) > 2e-6 * expected) return null
  return { vertices, center: center.map((v, i) => v * size[i]), volume: expected }
}

// If several complete partitions failed, only commit a centroid split when
// both children survive rounding. Otherwise keep their intact parent.
function fallback(base, count, random, pack) {
  const pieces = [base]
  while (pieces.length < count) {
    const largest = pieces.reduce((a, b) => a.volume > b.volume ? a : b)
    let pair
    for (let i = 0; i < 4; i++) {
      pair = split(largest, largest.center, axes.map(() => random() - .5))
      if (pair && pair.every(pack)) break
      pair = null
    }
    if (!pair) break
    pieces.splice(pieces.indexOf(largest), 1, ...pair)
  }
  return pieces.map(pack)
}

/** Full dimensions and impact relative to the shape centre, both in XYZ.
 * Round shapes use [diameter, full Y height including caps, diameter].
 * Returns convex pieces with volume centroids in that frame. Each Float32
 * triangle soup is outward wound and local to its own centroid. */
export function fracture({ type = 'box', size, point = [0,0,0], count = 12, seed = 1, material = 'stone' }) {
  if (!['box','ball','cylinder','capsule'].includes(type)) throw new RangeError(`Unknown fracture type: ${type}`)
  if (size?.length !== 3 || !axes.every(i => Number.isFinite(size[i]) && size[i] >= 2**-126 && Number.isFinite(Math.fround(size[i])))) {
    throw new RangeError('Expected three positive Float32 dimensions')
  }
  if (point?.length !== 3 || !axes.every(i => Number.isFinite(point[i]))) throw new RangeError('Expected a finite XYZ impact point')
  if (!Number.isInteger(count) || count < 0 || !Number.isInteger(seed)) throw new RangeError('Expected a nonnegative integer count and integer seed')
  if (material !== 'glass' && material !== 'ceramic' && !Object.hasOwn(grains, material) && !Object.hasOwn(tears, material)) {
    throw new RangeError(`Unknown fracture material: ${material}`)
  }
  if (count === 0) return []
  count = Math.min(count, material === 'glass' ? 128 : 32)
  const order = [...axes].sort((a, b) => size[b] - size[a])
  const random = generator(seed), boxVolume = size[0] * size[1] * size[2]
  const cap = capHeight(type, size), base = cell(type === 'box' ? cube : roundHull(cap))
  const pack = c => fragment(c, size, boxVolume)
  if (count === 1) return [pack(base)]
  const project = type === 'box' ? p => p : p => projectRound(p, cap)
  const hit = impact(type, size, point, material === 'glass' ? order[2] : -1, cap)
  // A cut grazing a vertex can collapse an edge in Float32. Retry the whole
  // partition with the next draws from the same seed to preserve all mass.
  for (let attempt = 0; attempt < 2; attempt++) {
    let cells
    if (material === 'glass') cells = glass(base, size, order, hit, count, random)
    else if (material === 'ceramic') cells = ceramic(base, size, order, hit, count, random)
    else if (Object.hasOwn(tears, material)) cells = tear(base, size, order, hit, count, material, random)
    else cells = granular(base, size, order, hit, count, material, random, project)
    if (!cells || cells.some(c => !c || c.volume < 1e-6)) continue
    if (Math.abs(cells.reduce((v, c) => v + c.volume, 0) - base.volume) > 1e-10) continue
    const pieces = cells.map(pack)
    if (pieces.every(Boolean)) return pieces
  }
  return fallback(base, count, random, pack)
}
