import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { splitAssembly } from './physics-assembly.mjs'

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
