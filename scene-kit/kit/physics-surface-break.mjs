// Collision shapes are deliberately conservative: a pot can extend beyond
// its cylinder, and two blocks of a monument can overlap. Partition the
// *surface* between the existing fragment centres instead of intersecting it
// independently with each hull. Every point then has exactly one owner even
// in the gaps. No render geometry is ever passed to the convex hull solver.
function nearest(p,sites) {
  let best = Infinity, owner = 0
  for (let i=0;i<sites.length;i++) {
    const site = sites[i], d = p.distanceToSquared(site.center)-site.offset
    if (d < best) { best = d; owner = i }
  }
  return owner
}

// The difference between squared distances to two centres is affine over
// each triangle. Clip in barycentric coordinates, leaving the original face,
// its winding and the interpolation of arbitrary vertex attributes intact.
function clip(polygon,x,y,z) {
  const kept = []
  let a = polygon[polygon.length-1], da = a.x*x + a.y*y + a.z*z
  for (const b of polygon) {
    const db = b.x*x + b.y*y + b.z*z
    if ((da<0 && db>0) || (da>0 && db<0)) kept.push(a.clone().lerp(b,da/(da-db)))
    if (db<=0) kept.push(b)
    a = b; da = db
  }
  return kept
}

function splitMember(T,m,sites,buckets,budget) {
  const { source,indices,materials } = m, { points,cuts } = source
  const base = points.length/3, parts = [], p = new T.Vector3(), q = p.clone(), r = p.clone()
  const corners = [new T.Vector3(1,0,0),new T.Vector3(0,1,0),new T.Vector3(0,0,1)]
  const distances = new Float64Array(sites.length*3)
  function emit(i,a,b,c,material) {
    if (!parts[i]) {
      parts[i] = { source,indices:[],materials:[] }
      buckets[i].push(parts[i])
    }
    parts[i].indices.push(a,b,c); parts[i].materials.push(material)
  }
  function owner(v,point) {
    point.fromArray(points,3*v)
    if (source.owners[v] === -1) source.owners[v] = nearest(point,sites)
    return source.owners[v]
  }
  for (let t=0;t<indices.length;t+=3) {
    const a = indices[t], b = indices[t+1], c = indices[t+2], material = materials[t/3]
    const i = owner(a,p), j = owner(b,q), k = owner(c,r)
    // Convex regions: only triangles whose corners disagree need clipping.
    if (i===j && j===k) { emit(i,a,b,c,material); continue }
    for (let u=0;u<sites.length;u++) {
      const { center,offset } = sites[u]
      distances[3*u] = p.distanceToSquared(center)-offset
      distances[3*u+1] = q.distanceToSquared(center)-offset
      distances[3*u+2] = r.distanceToSquared(center)-offset
    }
    // A region can cross the interior without owning a corner. Include it,
    // and check the summed area before committing any of this artwork.
    let coverage = 0
    for (let u=0;u<sites.length;u++) {
      let polygon = corners
      for (let v=0;v<sites.length;v++) {
        if (v===u) continue
        if (--budget.planes<0) return false
        const x = distances[3*u]-distances[3*v], y = distances[3*u+1]-distances[3*v+1], z = distances[3*u+2]-distances[3*v+2]
        if (x<=0 && y<=0 && z<=0 && (u<v || x<0 || y<0 || z<0)) continue
        if (x>=0 && y>=0 && z>=0) { polygon = []; break }
        polygon = clip(polygon,x,y,z)
        if (polygon.length<3) break
      }
      if (polygon.length<3) continue
      const ids = polygon.map(weights=>{
        if (weights === corners[0]) return a
        if (weights === corners[1]) return b
        if (weights === corners[2]) return c
        return base + cuts.push({ a,b,c,weights }) - 1
      })
      if ((budget.vertices -= ids.length)<0) return false
      const f = polygon[0]
      for (let n=2;n<polygon.length;n++) {
        const g = polygon[n-1], h = polygon[n]
        const area = (g.y-f.y)*(h.z-f.z) - (h.y-f.y)*(g.z-f.z)
        if (area<=1e-12) continue
        coverage += area
        emit(u,ids[0],ids[n-1],ids[n],material)
      }
    }
    if (!(Math.abs(coverage-1)<1e-8)) return false
  }
  // A cut coinciding with existing edges can leave an open shell on both
  // sides without creating a single new vertex.
  const divided = parts.filter(Boolean)
  if (divided.length>1) for (const part of divided) part.open = true
  return true
}

// A hollow model may leave some interior cells with no exterior at all.
// Subtract each centre's squared distance to the nearest surface from its
// distance field: that point will score zero and hence belong to this cell.
// This only changes ownership, never the positions of vertices or colliders.
function reachSurface(T,members,sites) {
  const tri = new T.Triangle(), p = new T.Vector3()
  for (const site of sites) {
    let distance = Infinity
    for (const { source:{ points },indices,box } of members) {
      if (box.distanceToPoint(site.center)**2 >= distance) continue
      for (let t=0;t<indices.length;t+=3) {
        tri.a.fromArray(points,3*indices[t]); tri.b.fromArray(points,3*indices[t+1]); tri.c.fromArray(points,3*indices[t+2])
        const d = tri.closestPointToPoint(site.center,p).distanceToSquared(site.center)
        if (d < distance) distance = d
      }
    }
    if (!Number.isFinite(distance)) return false
    site.offset = distance
  }
  return true
}

export function divideSurfaces(T,members,cells) {
  const sites = cells.map(({center})=>({ center,offset:0 })), p = new T.Vector3()
  if (sites.length*members.length > 500000) return
  // Keep the original connected components whenever they give each body
  // something substantial to carry. This also keeps applied paint and studs
  // with the nearest member, without forcing a tiny detail onto a distant cell.
  const whole = sites.map(()=>[]), largest = sites.map(()=>0)
  let triangles = 0
  for (const m of members) {
    const i = nearest(m.box.getCenter(p),sites)
    whole[i].push(m)
    m.span = m.box.getSize(p).lengthSq()
    largest[i] = Math.max(largest[i],m.span)
    triangles += m.indices.length/3
  }
  const spacing = sites.map(({center},i)=>{
    let d = Infinity
    for (const [j,s] of sites.entries()) if (i!==j) d = Math.min(d,center.distanceToSquared(s.center))
    return d
  })
  if (spacing.some(d=>!d)) return
  if (whole.every((bucket,i)=>bucket.length && largest[i] >= .01*spacing[i] &&
      largest[i] >= .1*Math.cbrt(cells[i].volume ?? 0)**2)) return whole
  if (triangles*sites.length > 5000000) return

  const budget = { planes:6000000, vertices:180000 }
  const sources = new Set(members.map(m=>m.source))
  for (const source of sources) source.owners = new Int16Array(source.points.length/3)
  for (let pass=0;pass<2;pass++) {
    if (pass && !reachSurface(T,members,sites)) return
    for (const source of sources) { source.owners.fill(-1); source.cuts.length = 0 }
    const buckets = sites.map(()=>[])
    for (const m of members) {
      const i = nearest(m.box.getCenter(p),sites)
      if (m.span < .16*spacing[i]) buckets[i].push(m)
      else if (!splitMember(T,m,sites,buckets,budget)) return
    }
    if (buckets.every(bucket=>bucket.length)) return buckets
  }
}
