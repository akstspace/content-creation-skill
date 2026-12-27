import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { splitAssembly } from './physics-assembly.mjs'
import { fracture } from './physics-fracture.mjs'

const near = (a,b) => assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`)
function split(geometries,centers,scale=1) {
  const g = mergeGeometries(geometries), n = g.attributes.position.count
  for (const name of ['extra','surf']) g.setAttribute(name,new T.BufferAttribute(new Float32Array(4*n),4))
  for (let i=0;i<n;i++) g.attributes.surf.setX(i,i)
  const mesh = new T.InstancedMesh(g,new T.MeshStandardMaterial(),1)
  mesh.setColorAt(0,new T.Color(.2,.3,.4))
  const cells = centers.map(x=>({ center:new T.Vector3(x,0,0),volume:1,
    q:new T.Quaternion().setFromEuler(new T.Euler(.2,.6,-.3)) }))
  splitAssembly(T,{ entry:{kind:'street'},spec:{material:'wood'},root:new T.Group().add(mesh),scale },cells)
  return { mesh,cells }
}

test('scaled, rotated boards retain their artwork and fit each contact in the shard frame',()=>{
  const boards = [-1,1].flatMap(x=>[-.3,.3].map(y=>new T.BoxGeometry(.8,.08,.009)
    .rotateX(.23).rotateY(.41).rotateZ(.12).translate(x,y,0)))
  const paper = new T.PlaneGeometry(.4,.25).rotateX(.6).translate(1,0,0)
  const {mesh,cells} = split([...boards,paper],[-2,2],2)
  const seen = new Set()
  for (const cell of cells) {
    const piece = cell.mesh, matrix = new T.Matrix4()
    assert.equal(piece.material,mesh.material)
    assert.deepEqual(piece.instanceColor.array,mesh.instanceColor.array)
    piece.getMatrixAt(0,matrix)
    assert.equal(cell.parts.length,2)
    near(cell.volume,2*.8*.08*.009*8)
    const {position,surf} = piece.geometry.attributes
    for (let i=0;i<position.count;i++) {
      const j = surf.getX(i), p = new T.Vector3().fromBufferAttribute(position,i)
      seen.add(j)
      const original = new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,j)
      assert.deepEqual(p,original)
      p.applyMatrix4(matrix)
      near(p.clone().applyQuaternion(cell.q).add(cell.center).distanceTo(original.multiplyScalar(2)),0)
      if (j>=4*24) continue // paper
      const matches = cell.parts.filter(part=>{
        assert.equal(part.type,'box')
        const local = p.clone().sub(new T.Vector3(...part.center)).applyQuaternion(new T.Quaternion(...part.rotation).invert())
        return local.toArray().every((n,k)=>Math.abs(Math.abs(n)-part.size[k]/2)<1e-6)
      })
      assert.equal(matches.length,1)
    }
  }
  assert.equal(seen.size,mesh.geometry.attributes.position.count)
})

test('interpenetrating ends are trimmed once, leaving the full visible boards',()=>{
  const {cells} = split([new T.BoxGeometry(1,.1,.1),new T.BoxGeometry(.8,.08,.08).translate(.85,0,0)],[0,.85])
  near(cells[0].volume,.01)
  near(cells[1].volume,.75*.08*.08)
  near(cells[1].center.x,.875)
  for (const c of cells) assert.equal(c.mesh.geometry.index.count,36)
})

test('dense assemblies bound contacts per shard and overall while keeping every triangle',()=>{
  const boards = Array.from({length:160},(_,i)=>new T.BoxGeometry(.5,.04,.01).translate(0,i*.1,0))
  const {cells} = split(boards,Array(16).fill(0))
  for (const c of cells) assert.ok(c.parts.length>0 && c.parts.length<=8)
  assert.equal(cells.flatMap(c=>c.parts).length,96)
  assert.equal(cells.reduce((n,c)=>n+c.mesh.geometry.index.count,0),160*36)
})

const cellAt = (x,y=0,z=0)=>({ center:new T.Vector3(x,y,z),q:new T.Quaternion().setFromEuler(new T.Euler(.1,-.4,.3)),volume:1 })
const body = (root,kind='model',material='ceramic',scale=1)=>({ root,entry:{kind},spec:{material},scale })
function area(g) {
  const triangle = new T.Triangle(), p = g.attributes.position
  let sum = 0
  for (let i=0;i<(g.index?.count ?? p.count);i+=3) {
    const at = j=>g.index ? g.index.getX(j) : j
    triangle.a.fromBufferAttribute(p,at(i)); triangle.b.fromBufferAttribute(p,at(i+1)); triangle.c.fromBufferAttribute(p,at(i+2))
    sum += triangle.getArea()
  }
  return sum
}

test('nested glTF primitives keep local coordinates, materials and mirrored winding in the scaled body frame',()=>{
  const root = new T.Group(), turn = new T.Group(), group = new T.Group()
  root.position.set(123,-42,609); root.rotation.y = 1; root.scale.setScalar(2)
  turn.rotation.y = Math.PI; turn.scale.set(-1.25,1.8,.7); turn.position.set(.2,.3,.4)
  group.position.set(.2,0,0); group.rotation.z = .35
  root.add(turn); turn.add(group)
  const geom = new T.BoxGeometry(.4,.6,.35), map = new T.Texture()
  const mat = new T.MeshStandardMaterial({map}), trim = new T.MeshStandardMaterial()
  const left = new T.Mesh(geom,mat), right = new T.Mesh(geom,trim)
  left.position.x = -1; right.position.x = 1
  group.add(left,right)
  const hidden = new T.Group().add(new T.SkinnedMesh(geom,mat)); hidden.visible = false
  root.add(hidden)
  const cells = [cellAt(-2),cellAt(3)]
  splitAssembly(T,body(root,'model','ceramic',2),cells)
  assert.equal(geom.index.count,36)
  for (const [i,c] of cells.entries()) {
    const original = [left,right][i], piece = c.mesh
    assert.equal(piece.material,original.material)
    assert.notEqual(piece.geometry,geom)
    assert.equal(piece.geometry.index.count,36)
    assert.equal(piece.children.length,0)
    const m = new T.Matrix4(); piece.getMatrixAt(0,m)
    const expected = new T.Matrix4().makeScale(2,2,2).multiply(turn.matrix).multiply(group.matrix).multiply(original.matrix)
    for (let t=0;t<geom.index.count;t++) {
      const v = geom.index.getX(t%3===0 ? t : t%3===1 ? t+1 : t-1)
      const p = new T.Vector3().fromBufferAttribute(geom.attributes.position,v)
      const q = new T.Vector3().fromBufferAttribute(piece.geometry.attributes.position,piece.geometry.index.getX(t))
      assert.deepEqual(p,q)
      near(p.applyMatrix4(expected).distanceTo(q.applyMatrix4(m).applyQuaternion(c.q).add(c.center)),0)
      const normal = new T.Vector3().fromBufferAttribute(geom.attributes.normal,v).applyNormalMatrix(new T.Matrix3().getNormalMatrix(expected))
      const drawn = new T.Vector3().fromBufferAttribute(piece.geometry.attributes.normal,piece.geometry.index.getX(t))
      for (let k=0;k<3;k++) drawn.setComponent(k,drawn.getComponent(k)/new T.Vector3().setFromMatrixColumn(m,k).lengthSq())
      near(drawn.transformDirection(m).applyQuaternion(c.q).distanceTo(normal),0)
    }
  }
})

test('a compound shard owns its child buffers and instance data, never the source materials or meshes',()=>{
  const mat = new T.MeshStandardMaterial(), detail = new T.MeshStandardMaterial(), g = new T.BoxGeometry(.8,1,.4)
  const mesh = new T.InstancedMesh(g,mat,2), label = new T.Mesh(new T.PlaneGeometry(.2,.2),detail)
  for (let i=0;i<2;i++) {
    mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(2*i-1,0,0))
    mesh.setColorAt(i,new T.Color(i,1-i,.5))
  }
  label.position.set(-1,0,.205)
  const root = new T.Group().add(mesh,label), cells = [cellAt(-1),cellAt(1)]
  const released = [], watch = o=>o.addEventListener('dispose',()=>released.push(o))
  for (const o of [mat,detail,g,mesh,label.geometry]) watch(o)
  splitAssembly(T,body(root,'street','stone'),cells)
  const a = cells[0].mesh, b = cells[1].mesh
  assert.equal(a.children.length,1); assert.equal(b.children.length,0)
  const [child] = a.children
  assert.equal(child.material,detail); assert.equal(child.geometry.index.count,6)
  assert.deepEqual([...a.instanceColor.array],[0,1,.5]); assert.deepEqual([...b.instanceColor.array],[1,0,.5])
  const generated = [a,a.geometry,child,child.geometry,b,b.geometry]
  for (const o of generated) watch(o)
  for (const mesh of [a,b]) { mesh.geometry.dispose(); mesh.dispose() }
  assert.equal(released.length,generated.length)
  for (const o of generated) assert.ok(released.includes(o))
  assert.equal(root.children.length,2); assert.equal(mesh.geometry,g)
})

test('landmark draw ranges, grouped materials and normalized padded glTF attributes survive intact',()=>{
  const g = mergeGeometries([-1,1,3].map(x=>new T.BoxGeometry(.7,.5,.5).translate(x,0,0)))
  const color = new Uint8Array(g.attributes.position.count*4)
  for (let i=0;i<color.length;i+=4) color.set([128,255,41,97],i)
  const interleaved = new T.InterleavedBuffer(color,4)
  g.setAttribute('color',new T.InterleavedBufferAttribute(interleaved,3,0,true))
  const materials = [new T.MeshStandardMaterial(),new T.MeshStandardMaterial(),new T.MeshBasicMaterial()]
  materials[2].visible = false
  g.addGroup(0,18,0); g.addGroup(18,18,1); g.addGroup(36,36,1); g.addGroup(72,36,2)
  g.setDrawRange(6,102)
  const root = new T.Group().add(new T.Mesh(g,materials)), cells = [cellAt(-1),cellAt(1)]
  splitAssembly(T,body(root,'landmark','stone'),cells)
  const [a,b] = cells.map(c=>c.mesh.geometry)
  assert.deepEqual(a.groups,[{ start:0,count:12,materialIndex:0 },{ start:12,count:18,materialIndex:1 }])
  assert.deepEqual(b.groups,[{ start:0,count:36,materialIndex:1 }])
  for (const c of cells) {
    assert.equal(c.mesh.material,materials)
    const attribute = c.mesh.geometry.attributes.color
    assert.ok(attribute.normalized); assert.ok(attribute.array instanceof Uint8Array)
    near(attribute.getX(1),128/255); near(attribute.getY(1),1); near(attribute.getZ(1),41/255)
  }
  assert.equal(g.attributes.color.data,interleaved)
})

test('a wide face gives the interior shard its own area and preserves UVs, winding and shader data',()=>{
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-3,0,0,3,0,0,3,2,0],3))
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1],2))
  g.setAttribute('color',new T.Uint8BufferAttribute([0,30,40,255,30,40,255,30,40],3,true))
  g.setAttribute('extra',new T.Float32BufferAttribute([0,0,0,0,6,0,0,0,6,2,0,0],4))
  g.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({side:T.DoubleSide}), root = new T.Group().add(new T.Mesh(g,mat))
  const cells = [cellAt(-2),cellAt(0),cellAt(2)]
  splitAssembly(T,body(root,'custom','stone'),cells)
  let total = 0
  for (const c of cells) {
    const piece = c.mesh, {position,uv,color,extra,normal} = piece.geometry.attributes
    assert.equal(piece.material,mat); assert.ok(area(piece.geometry)>0)
    total += area(piece.geometry)
    for (let j=0;j<position.count;j++) {
      const x = position.getX(j), y = position.getY(j)
      assert.ok(Math.abs(x-c.center.x)<=1.000001)
      near(uv.getX(j),(x+3)/6); near(uv.getY(j),y/2)
      near(color.getX(j),uv.getX(j)); near(color.getY(j),30/255)
      near(extra.getX(j),x+3); near(extra.getY(j),y)
      near(normal.getZ(j),1)
    }
  }
  near(total,6); assert.equal(g.index,null); assert.equal(g.attributes.position.count,3)
})

test('a curved pot partitions across real fracture cells with no new hulls or missing artwork',()=>{
  const g = new T.CylinderGeometry(.56,.36,1,24,3)
  const mat = new T.MeshStandardMaterial({side:T.DoubleSide}), mesh = new T.Mesh(g,mat)
  const cells = fracture({type:'cylinder',size:[1,1,1],count:8,material:'ceramic',seed:42}).map(c=>({
    ...c,center:new T.Vector3(...c.center),q:new T.Quaternion(),weight:3*c.volume,surface:{ material:'ceramic' }
  }))
  const before = cells.map(c=>({ ...c,center:c.center.clone(),q:c.q.clone(),vertices:c.vertices.slice() }))
  splitAssembly(T,body(new T.Group().add(mesh),'plant'),cells)
  assert.equal(cells.length,8)
  let total = 0
  for (const [i,{mesh:piece,...c}] of cells.entries()) {
    assert.deepEqual(c,before[i]); assert.equal(piece.material,mat)
    const a = area(piece.geometry); assert.ok(a>0); total += a
  }
  near(total,area(g))
})

test('one-sided cuts retain the glTF finish on both sides and dispose only private copies',()=>{
  const map = new T.Texture(), mat = new T.MeshStandardMaterial({map}), g = new T.BoxGeometry(2,1,1)
  mat.onBeforeCompile = shader=>{ shader.uniforms.uDetail = {value:3} }
  mat.onBeforeRender = ()=>'detail'
  mat.defines.FINISH = 1
  mat.customProgramCacheKey = ()=>'detail'
  let originalDisposed = false, copiesDisposed = 0
  for (const o of [mat,map,g]) o.addEventListener('dispose',()=>{ originalDisposed = true })
  const cells = [cellAt(-.5),cellAt(.5)]
  splitAssembly(T,body(new T.Group().add(new T.Mesh(g,mat))),cells)
  for (const {mesh} of cells) {
    assert.equal(mesh.material.map,map); assert.equal(mesh.material.side,T.DoubleSide)
    assert.equal(mesh.material.onBeforeCompile,mat.onBeforeCompile)
    assert.equal(mesh.material.onBeforeRender,mat.onBeforeRender)
    assert.equal(mesh.material.defines.FINISH,1)
    assert.equal(mesh.material.customProgramCacheKey(),'detail')
    mesh.material.addEventListener('dispose',()=>copiesDisposed++)
    mesh.geometry.dispose(); mesh.dispose()
  }
  assert.equal(mat.side,T.FrontSide); assert.equal(originalDisposed,false); assert.equal(copiesDisposed,2)
})

test('a buried cell reaches the exterior without moving the model or the solver centres',()=>{
  const g = new T.BoxGeometry(4,2,2), root = new T.Group().add(new T.Mesh(g,new T.MeshStandardMaterial()))
  const cells = [cellAt(.25),cellAt(-1.5),cellAt(1.5),cellAt(0,-.8),cellAt(0,.8),cellAt(0,0,-.8),cellAt(0,0,.8)]
  const centers = cells.map(c=>c.center.clone())
  splitAssembly(T,body(root,'landmark','stone'),cells)
  for (const [i,c] of cells.entries()) {
    assert.deepEqual(c.center,centers[i]); assert.ok(area(c.mesh.geometry)>0)
  }
  near(cells.reduce((sum,c)=>sum+area(c.mesh.geometry),0),area(g))
})

test('unsupported siblings, oversized batches and impossible partitions fall back for the entire prop',()=>{
  const g = new T.BoxGeometry(.8,1,.4), mat = new T.MeshStandardMaterial()
  const many = new T.InstancedMesh(g,mat,193)
  const morph = g.clone(); morph.morphAttributes.position = [g.attributes.position.clone()]
  for (const sibling of [new T.SkinnedMesh(g,mat),new T.Mesh(morph,mat),many,null]) {
    const root = new T.Group().add(new T.Mesh(g,mat))
    const cells = [cellAt(-.25),cellAt(sibling ? .25 : -.25)]
    if (sibling) root.add(sibling)
    const before = cells.map(c=>({ ...c,center:c.center.clone(),q:c.q.clone() }))
    splitAssembly(T,body(root),cells)
    assert.deepEqual(cells,before)
    assert.equal(root.visible,true); assert.equal(root.children[0].geometry,g)
  }
})
