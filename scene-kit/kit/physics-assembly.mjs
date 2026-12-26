// The largest face triangle on a board gives a stable frame even for thin,
// bevelled rails. Its longest side is usually the diagonal of the face.
function fitBoard(T,position,indices,scale) {
  const a = new T.Vector3(), b = a.clone(), c = a.clone(), normal = a.clone()
  const x = a.clone(), z = a.clone()
  let area = 0
  for (let i=0;i<indices.length;i+=3) {
    a.fromBufferAttribute(position,indices[i])
    b.fromBufferAttribute(position,indices[i+1]).sub(a)
    c.fromBufferAttribute(position,indices[i+2]).sub(a)
    normal.crossVectors(b,c)
    if (normal.lengthSq() <= area) continue
    area = normal.lengthSq()
    z.copy(normal).normalize()
    x.copy(b.lengthSq() < c.lengthSq() ? b : c)
    if (b.distanceToSquared(c) < x.lengthSq()) x.subVectors(b,c)
    x.normalize()
  }
  if (!area) return
  const y = new T.Vector3().crossVectors(z,x), axes = [x,y,z]
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).normalize()
  const inverse = q.clone().invert(), bounds = new T.Box3()
  for (const i of indices) bounds.expandByPoint(a.fromBufferAttribute(position,i).applyQuaternion(inverse))
  const size = bounds.getSize(b).toArray()
  // Ignore paper, paint, studs and other small trim in unscaled recipe metres.
  if (Math.min(...size) < .002 || Math.max(...size) < .035) return
  const center = bounds.getCenter(c).applyQuaternion(q).multiplyScalar(scale)
  return { center,q,axes,size:size.map(n=>n*scale),volume:size[0]*size[1]*size[2]*scale**3 }
}

// Posts and rails often interpenetrate at a joint. Trim the cheaper end of
// the smaller board before separation to avoid a spurious solver impulse.
function clearJoint(a,b) {
  const delta = b.center.clone().sub(a.center)
  const radius = (box,u) => box.axes.reduce((r,v,i)=>r+Math.abs(v.dot(u))*box.size[i]/2,0)
  let cut = 1, axis, shift
  for (const [i,u] of a.axes.entries()) {
    const d = delta.dot(u), overlap = a.size[i]/2 + radius(b,u) - Math.abs(d)
    if (overlap <= 0) return true
    if (overlap/a.size[i] < cut) {
      cut = overlap/a.size[i]; axis = i; shift = -Math.sign(d)*overlap/2
    }
  }
  for (const [i,u] of b.axes.entries()) if (Math.abs(delta.dot(u)) >= b.size[i]/2 + radius(a,u)) return true
  if (cut > .5) return false
  a.center.addScaledVector(a.axes[axis],shift)
  a.size[axis] *= 1-cut; a.volume *= 1-cut
  return true
}

function contacts(c,boards) {
  if (!boards.length) return
  c.volume = 0; c.center.set(0,0,0)
  for (const b of boards) {
    c.center.addScaledVector(b.center,b.volume)
    c.volume += b.volume
  }
  c.center.divideScalar(c.volume)
  const inverse = c.q.clone().invert()
  c.parts = boards.map(b=>({ type:'box', size:b.size,
    center:b.center.clone().sub(c.center).applyQuaternion(inverse).toArray(),
    rotation:inverse.clone().multiply(b.q).toArray() }))
}

// Keep each connected member whole, including its material coordinates and bevels.
export function splitAssembly(T,h,cells) {
  if (h.entry.kind !== 'street' || h.spec.material !== 'wood' || h.root.children.length !== 1) return
  const [mesh] = h.root.children, g = mesh.geometry
  if (!mesh.isInstancedMesh || mesh.count !== 1 || !g.index || !g.attributes.extra || !g.attributes.surf) return
  const { position, extra } = g.attributes
  if (!cells.length || position.count > 90000 || g.index.count > 540000) return
  const links = new Map(), parents = new Int32Array(position.count)
  function find(i) {
    while (i !== parents[i]) { parents[i] = parents[parents[i]]; i = parents[i] }
    return i
  }
  for (let i=0;i<position.count;i++) {
    const key = `${Math.round(position.getX(i)*1e5)},${Math.round(position.getY(i)*1e5)},${Math.round(position.getZ(i)*1e5)}`
    if (!links.has(key)) links.set(key,i)
    parents[i] = links.get(key)
  }
  const triangles = []
  for (let i=0;i<g.index.count;i+=3) {
    const a = g.index.getX(i), b = g.index.getX(i+1), c = g.index.getX(i+2)
    if (extra.getW(a) > .5 && Math.abs(position.getY(a)-.0035) < 1e-5) continue
    parents[find(b)] = find(a); parents[find(c)] = find(a)
    triangles.push(a,b,c)
  }
  const groups = new Map(), p = new T.Vector3()
  for (const i of triangles) {
    const k = find(i)
    if (!groups.has(k)) groups.set(k,{ indices:[], box:new T.Box3() })
    const group = groups.get(k)
    group.indices.push(i); group.box.expandByPoint(p.fromBufferAttribute(position,i).multiplyScalar(h.scale))
  }
  if (groups.size < cells.length || groups.size*cells.length > 32768) return
  const members = [...groups.values()]
  for (const m of members) m.board = fitBoard(T,position,m.indices,h.scale)
  // Limit both the joint pass and the solver's compound pair count. Smaller
  // details beyond the contact budget still travel with the original artwork.
  const candidates = members.filter(m=>m.board).sort((a,b)=>b.board.volume-a.board.volume)
  const fitted = new Set()
  for (const m of candidates.slice(0,256)) {
    if (fitted.size >= Math.min(96,8*cells.length)) break
    let clear = true
    for (const other of fitted) if (!clearJoint(m.board,other.board)) { clear = false; break }
    if (clear) fitted.add(m)
  }
  if (candidates.length && fitted.size < cells.length) return
  // Seed with solid members first so decals never get a body of their own.
  // Entirely flat artwork retains its original fracture hulls.
  const buckets = cells.map(() => [])
  const pairs = []
  for (const [j,m] of members.entries()) {
    m.box.getCenter(p)
    for (const [i,c] of cells.entries()) pairs.push({ i,j, d:p.distanceToSquared(c.center) + m.box.distanceToPoint(c.center)**2 })
  }
  pairs.sort((a,b)=>a.d-b.d)
  const used = new Set()
  // Fill each compound up to its limit before attaching visual details.
  for (const limit of [1,8,Infinity]) for (const { i,j } of pairs) {
    if (used.has(j) || buckets[i].length >= limit) continue
    if (limit !== Infinity && fitted.size && !fitted.has(members[j])) continue
    buckets[i].push(members[j]); used.add(j)
  }
  for (const [i,c] of cells.entries()) {
    const boards = buckets[i].filter(m=>fitted.has(m)).map(m=>m.board)
    contacts(c,boards)
    const ids = new Map(), index = []
    for (const m of buckets[i]) for (const v of m.indices) {
      if (!ids.has(v)) ids.set(v,ids.size)
      index.push(ids.get(v))
    }
    const geo = new T.BufferGeometry()
    for (const [name,attr] of Object.entries(g.attributes)) {
      const n = attr.itemSize, out = new T.BufferAttribute(new Float32Array(ids.size*n),n)
      for (const [v,j] of ids) out.copyAt(j,attr,v)
      geo.setAttribute(name,out)
    }
    geo.setIndex(index)
    const piece = new T.InstancedMesh(geo,mesh.material,1)
    // Street shaders need the original surface coordinates for dust, stains
    // and basement cutouts. Rebase the instance instead of moving vertices.
    const transform = new T.Matrix4().compose(c.center,c.q,new T.Vector3(1,1,1)).invert()
    piece.setMatrixAt(0,transform.scale(new T.Vector3().setScalar(h.scale)))
    if (mesh.instanceColor) piece.setColorAt(0,new T.Color().fromBufferAttribute(mesh.instanceColor,0))
    c.mesh = piece
  }
}
