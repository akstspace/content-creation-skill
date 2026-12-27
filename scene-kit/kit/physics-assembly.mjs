import { divideSurfaces } from './physics-surface-break.mjs'
import { cloneFinish } from './paint.mjs'

// The largest face triangle on a board gives a stable frame even for thin,
// bevelled rails. Its longest side is usually the diagonal of the face.
function fitBoard(T,{ source, indices },scale) {
  const { points } = source
  const a = new T.Vector3(), b = a.clone(), c = a.clone(), normal = a.clone()
  const x = a.clone(), z = a.clone()
  let area = 0
  for (let i=0;i<indices.length;i+=3) {
    a.fromArray(points,3*indices[i])
    b.fromArray(points,3*indices[i+1]).sub(a)
    c.fromArray(points,3*indices[i+2]).sub(a)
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
  for (const i of indices) bounds.expandByPoint(a.fromArray(points,3*i).applyQuaternion(inverse))
  const size = bounds.getSize(b).toArray()
  // Ignore paper, paint, studs and other small trim in unscaled recipe metres.
  const volume = size[0]*size[1]*size[2]
  if (!Number.isFinite(Math.fround(volume)) || Math.min(...size) < Math.max(.0001,.002*scale) || Math.max(...size) < .035*scale) return
  const center = bounds.getCenter(c).applyQuaternion(q)
  return { center,q,axes,size,volume }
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

function boards(T,members,cells,scale) {
  if (members.length < cells.length || members.length*cells.length > 32768) return
  for (const m of members) m.board = fitBoard(T,m,scale)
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
  const pairs = [], p = new T.Vector3()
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
  for (const [i,c] of cells.entries()) contacts(c,buckets[i].filter(m=>fitted.has(m)).map(m=>m.board))
  return buckets
}

// Match the renderer's draw range and groups. Overlapping ranges in an array
// of materials can be intentional multi-pass rendering; leave that asset alone.
function ranges(mesh) {
  const { index, attributes, drawRange, groups } = mesh.geometry
  const n = index?.count ?? attributes.position.count
  const multiple = Array.isArray(mesh.material), result = []
  for (const group of multiple ? groups : [{ start:0,count:n,materialIndex:0 }]) {
    const material = multiple ? mesh.material[group.materialIndex] : mesh.material
    if (!material?.visible) continue
    // A custom vertex shader may ignore the instance transform altogether.
    if (material.isShaderMaterial) return
    const start = Math.max(group.start,drawRange.start)
    const end = Math.min(n,group.start+group.count,drawRange.start+drawRange.count)
    if (start >= end) continue
    if (!Number.isInteger(start) || start < 0 || (end-start)%3) return
    result.push({ start,end,material:group.materialIndex })
  }
  result.sort((a,b)=>a.start-b.start)
  if (result.some((r,i)=>i && result[i-1].end > r.start)) return
  return result
}

// Work in the same scaled body space as damage.pieces. World pose, including
// the pivot's yaw, is applied later by shatter. Read the current local matrices
// even on a frame which has never been drawn.
function sources(T,h) {
  const list = []
  let vertices = 0, indices = 0, attributes = 0, nodes = 0
  function visit(o,frame,depth) {
    if (!o.visible) return true
    if (++nodes > 2048 || depth > 64 || o.isLOD || o.isSkinnedMesh || o.isBatchedMesh ||
        o.isLine || o.isPoints || o.isSprite) return false
    if (o.isMesh) {
      const g = o.geometry, position = g?.attributes?.position
      if (!position || position.itemSize !== 3 || g.isInstancedBufferGeometry ||
          Object.keys(g.morphAttributes).length || g.groups.length > 512 ||
          (g.index && (!g.index.array || g.index.itemSize !== 1))) return false
      const draw = ranges(o), attrs = Object.values(g.attributes)
      if (!draw || attrs.some(a=>!a.array || a.count !== position.count || a.isInstancedBufferAttribute ||
        a.data?.isInstancedInterleavedBuffer || a.itemSize > 4 || a.gpuType === T.IntType)) return false
      const count = o.isInstancedMesh ? o.count : 1, width = attrs.reduce((n,a)=>n+a.itemSize,0)
      if (width > 48 || !Number.isInteger(count) || count<0 || (o.isInstancedMesh && count>o.instanceMatrix.count)) return false
      vertices += position.count*count
      indices += draw.reduce((n,r)=>n+r.end-r.start,0)*count
      attributes += width*position.count*count
      // Aggregate limits include all primitives and copies. The detailed glTF
      // planter alone has >110k vertices across the pot, pebbles and foliage.
      if (vertices > 320000 || indices > 1440000 || attributes > 4800000 || list.length+count > 192) return false
      for (let i=0;i<count && draw.length;i++) {
        const matrix = frame.clone()
        if (o.isInstancedMesh) {
          const instance = new T.Matrix4()
          o.getMatrixAt(i,instance); matrix.multiply(instance)
        }
        if (!matrix.determinant() || !matrix.elements.every(x=>Number.isFinite(Math.fround(x)))) return false
        list.push({ mesh:o,matrix,instance:i,draw,points:new Float64Array(3*position.count),cuts:[] })
      }
    }
    for (const child of o.children) {
      if (child.matrixAutoUpdate) child.updateMatrix()
      if (!visit(child,frame.clone().multiply(child.matrix),depth+1)) return false
    }
    return true
  }
  const scale = h.root.isMesh ? h.root.scale : new T.Vector3().setScalar(h.scale ?? 1)
  if (visit(h.root,new T.Matrix4().scale(scale),0)) return list
}

// Weld for connectivity only. UV seams, sharp normals, colour discontinuities
// and separate glTF primitives keep their distinct vertex records for drawing.
function membersOf(T,source,members,street,scale) {
  const { mesh,matrix,points,draw } = source, { index,attributes:{ position,extra } } = mesh.geometry
  const parents = new Int32Array(position.count), links = new Map(), p = new T.Vector3()
  const unit = 1e5/scale
  function find(i) {
    while (i !== parents[i]) { parents[i] = parents[parents[i]]; i = parents[i] }
    return i
  }
  for (let i=0;i<position.count;i++) {
    p.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(points,3*i)
    if (!Number.isFinite(Math.fround(p.lengthSq()))) return false
    const key = `${Math.round(p.x*unit)},${Math.round(p.y*unit)},${Math.round(p.z*unit)}`
    if (!links.has(key)) links.set(key,i)
    parents[i] = links.get(key)
  }
  const at = i => index ? index.getX(i) : i
  const groups = new Map()
  for (let pass=0;pass<2;pass++) for (const { start,end,material } of draw) for (let i=start;i<end;i+=3) {
    const a = at(i), b = at(i+1), c = at(i+2)
    if (!(a>=0 && a<position.count && b>=0 && b<position.count && c>=0 && c<position.count) ||
        !Number.isInteger(a) || !Number.isInteger(b) || !Number.isInteger(c)) return false
    if (street && extra?.itemSize===4 && extra.getW(a) > .5 && Math.abs(position.getY(a)-.0035) < 1e-5) continue
    const k = find(a)
    if (!pass) { parents[find(b)] = k; parents[find(c)] = k; continue }
    let m = groups.get(k)
    if (!m) {
      if (members.length >= 24000) return false
      m = { source,indices:[],materials:[],box:new T.Box3() }
      groups.set(k,m); members.push(m)
    }
    m.indices.push(a,b,c); m.materials.push(material)
    m.box.expandByPoint(p.fromArray(points,3*a)).expandByPoint(p.fromArray(points,3*b)).expandByPoint(p.fromArray(points,3*c))
  }
  return true
}

// Compact just the referenced vertices. Interleaved glTF attributes can have
// padding (e.g. byte normals in landmark meshes). Preserve their encoding on
// whole pieces; interpolate new seam vertices in decoded, floating point units.
function geometry(T,source,groups) {
  const g = source.mesh.geometry, result = new T.BufferGeometry(), ids = new Map(), index = []
  const count = g.attributes.position.count
  let cut = false
  for (const [material,vertices] of groups) {
    const start = index.length
    for (const v of vertices) {
      if (v >= count) cut = true
      if (!ids.has(v)) ids.set(v,ids.size)
      index.push(ids.get(v))
    }
    if (Array.isArray(source.mesh.material)) result.addGroup(start,index.length-start,material)
  }
  if (source.matrix.determinant()<0) for (let i=0;i<index.length;i+=3) {
    const b = index[i+1]; index[i+1] = index[i+2]; index[i+2] = b
  }
  result.setIndex(index)
  for (const [name,attr] of Object.entries(g.attributes)) {
    const n = attr.itemSize, stride = attr.data?.stride ?? n, offset = attr.offset ?? 0
    const ArrayType = cut || attr.isFloat16BufferAttribute ? Float32Array : attr.array.constructor
    const out = new T.BufferAttribute(new ArrayType(ids.size*n),n,!cut && attr.normalized)
    for (const [v,j] of ids) {
      if (v < count) {
        for (let k=0;k<n;k++) out.array[j*n+k] = cut ? attr.getComponent(v,k) : attr.array[v*stride+offset+k]
      } else {
        const { a,b,c,weights:w } = source.cuts[v-count]
        for (let k=0;k<n;k++) out.array[j*n+k] = attr.getComponent(a,k)*w.x + attr.getComponent(b,k)*w.y + attr.getComponent(c,k)*w.z
        if (name === 'normal' || name === 'tangent') {
          const p = new T.Vector3().fromBufferAttribute(out,j).normalize()
          out.setXYZ(j,p.x,p.y,p.z)
        }
      }
    }
    result.setAttribute(name,out)
  }
  // Three's instancing shader uses M * diag(1 / columnLength²) for normals.
  // Parent scale followed by child rotation can introduce shear. Pre-correct
  // only that case so the shader yields the exact inverse transpose of M.
  if (result.attributes.normal) {
    const basis = new T.Matrix3().setFromMatrix4(source.matrix)
    const gram = basis.clone().transpose().multiply(basis), e = gram.elements
    if (Math.abs(e[1]) > 1e-7*Math.sqrt(e[0]*e[4]) || Math.abs(e[2]) > 1e-7*Math.sqrt(e[0]*e[8]) ||
        Math.abs(e[5]) > 1e-7*Math.sqrt(e[4]*e[8])) {
      const correction = new T.Matrix3().set(e[0],0,0,0,e[4],0,0,0,e[8]).multiply(gram.invert())
      result.attributes.normal.applyNormalMatrix(correction)
    }
  }
  return { geo:result,cut }
}

// Surface cuts can expose the back of a one-sided shell. Retain the finish on
// both sides in one opaque draw; leave thin glass and authored two-sided mats
// alone. A clone's lifetime is the private shard geometry's lifetime.
function openMaterial(T,material,geo,groups) {
  function finish(m) {
    if (!m?.isMaterial || m.transparent || m.side!==T.FrontSide) return m
    let copy
    // External materials can have non-serialisable userData. Retain the
    // existing side in that case, without changing the source or its maps.
    try { copy = cloneFinish(m) } catch { return m }
    copy.side = T.DoubleSide
    geo.addEventListener('dispose',function release() {
      this.removeEventListener('dispose',release); copy.dispose()
    })
    return copy
  }
  return Array.isArray(material) ? material.map((m,i)=>groups.has(i) ? finish(m) : m) : finish(material)
}

function shard(T,c,bucket) {
  const frame = new T.Matrix4().compose(c.center,c.q,new T.Vector3(1,1,1)).invert()
  const bySource = new Map(), open = new Set()
  for (const { source,indices,materials,open:divided } of bucket) {
    if (!bySource.has(source)) bySource.set(source,new Map())
    if (divided) open.add(source)
    const groups = bySource.get(source)
    for (let i=0;i<indices.length;i+=3) {
      const material = materials[i/3]
      if (!groups.has(material)) groups.set(material,[])
      groups.get(material).push(indices[i],indices[i+1],indices[i+2])
    }
  }
  let root
  for (const [source,groups] of bySource) {
    const { mesh,matrix,instance } = source, local = frame.clone().multiply(matrix)
    // Both street shaders and imported finishes use the original position in
    // the vertex shader. Rebase the drawing transform, never the texture frame.
    const { geo,cut } = geometry(T,source,groups)
    const material = cut || open.has(source) ? openMaterial(T,mesh.material,geo,groups) : mesh.material
    const piece = new T.InstancedMesh(geo,material,1)
    piece.setMatrixAt(0,local)
    if (mesh.instanceColor) piece.setColorAt(0,new T.Color().fromBufferAttribute(mesh.instanceColor,instance))
    piece.customDepthMaterial = mesh.customDepthMaterial
    piece.customDistanceMaterial = mesh.customDistanceMaterial
    piece.castShadow = mesh.castShadow; piece.receiveShadow = mesh.receiveShadow
    piece.renderOrder = 21; piece.frustumCulled = mesh.frustumCulled
    piece.layers.mask = mesh.layers.mask
    if (!root) root = piece
    else root.add(piece)
  }
  // Runtime.remove owns the root geometry and instance. This shard owns any
  // additional primitives too. No original material, texture or buffer is freed.
  if (root.children.length) {
    const children = root.children.slice()
    root.geometry.addEventListener('dispose',function release() {
      this.removeEventListener('dispose',release)
      for (const child of children) { child.geometry.dispose(); child.dispose() }
    })
  }
  return root
}

// Some exporters leave collapsed triangles at poles or between strips. A
// non-empty index buffer alone does not guarantee a visible fragment.
function hasSurface(T,root) {
  const a = new T.Vector3(), b = a.clone(), c = a.clone()
  for (const mesh of [root,...root.children]) {
    const { index,attributes:{ position } } = mesh.geometry
    for (let i=0;i<index.count;i+=3) {
      a.fromBufferAttribute(position,index.getX(i))
      b.fromBufferAttribute(position,index.getX(i+1)).sub(a)
      c.fromBufferAttribute(position,index.getX(i+2)).sub(a)
      if (b.cross(c).lengthSq()>0) return true
    }
  }
  return false
}

/** Optionally attach one drawable mesh to every existing fracture cell. An
 * unsupported or incomplete partition leaves all cells for shatter's standard
 * hull rendering. The original source stays untouched and owned by its Thing. */
export function splitAssembly(T,h,cells) {
  const kind = h.entry.kind, scale = h.scale ?? 1
  if (!['street','plant','model','custom','landmark'].includes(kind) || !h.root?.visible ||
      !cells.length || cells.length>128 || !(scale>0) || !Number.isFinite(scale) ||
      cells.some(c=>c.mesh || !Number.isFinite(c.center.lengthSq()) || !(Math.abs(c.q.lengthSq()-1)<1e-5))) return
  const list = sources(T,h), members = []
  if (!list?.length) return
  for (const source of list) if (!membersOf(T,source,members,kind==='street',scale)) return
  if (!members.length) return
  // Only slatted furniture replaces the original contacts. Curved pots, thin
  // masonry, etc. keep the solver's validated hulls, part weights and poses.
  const planned = cells.map(c=>({ ...c,center:c.center.clone() }))
  const slatted = !h.options?.shapes && h.spec.material === 'wood' && (kind === 'street' || kind === 'model')
  const buckets = (slatted && boards(T,members,planned,scale)) || divideSurfaces(T,members,planned)
  if (!buckets) return
  let draws = 0
  for (const bucket of buckets) {
    for (const source of new Set(bucket.map(m=>m.source))) draws += source.draw.length
    if (draws>768) return
  }
  for (const [i,c] of planned.entries()) {
    c.mesh = shard(T,c,buckets[i])
    if (!hasSurface(T,c.mesh)) {
      for (const {mesh} of planned) if (mesh) { mesh.geometry.dispose(); mesh.dispose() }
      return
    }
  }
  for (const [i,c] of planned.entries()) {
    const cell = cells[i]
    cell.mesh = c.mesh
    if (c.parts !== cell.parts) {
      cell.center.copy(c.center); cell.volume = c.volume; cell.parts = c.parts
    }
  }
}
