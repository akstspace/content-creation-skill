import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { dent } from './physics-dents.mjs'

const hit = { point: [0, 0, 0], direction: [0, 0, -1], radius: .5, depth: .12, seed: 126 }
const read = (a, i) => new T.Vector3().fromBufferAttribute(a, i)
const close = (x, y, error = 1e-6) => assert.ok(Math.abs(x - y) < error, `${x} != ${y}`)

test('a seeded blow stays local, copies only the struck mesh and accumulates on it', () => {
  const original = new T.PlaneGeometry(2, 2, 24, 24)
  const root = new T.Group(), body = new T.Mesh(original), other = body.clone()
  root.add(body, other); other.position.z = 3
  root.position.set(503, 7, -48); root.rotation.y = 1.2; root.scale.setScalar(5)
  const count = dent(root, hit)
  const copy = body.geometry, { position, normal } = copy.attributes
  assert.notEqual(copy, original)
  assert.equal(other.geometry, original)
  assert.equal(original.boundingBox, null)
  assert.equal(position.count, original.attributes.position.count)
  let moved = 0
  for (let i = 0; i < position.count; i++) {
    const p = read(original.attributes.position, i), q = read(position, i)
    assert.equal(p.z, 0)
    assert.ok(p.x === q.x && p.y === q.y)
    if (p.length() >= hit.radius) {
      assert.equal(q.z, 0)
      assert.deepEqual(read(normal, i), read(original.attributes.normal, i))
    } else {
      moved++
      assert.ok(q.z < 0 && q.z >= -.120001)
      close(read(normal, i).length(), 1)
    }
  }
  assert.equal(count, moved); assert.ok(moved > 20)
  assert.ok(position.version && normal.version)
  close(copy.boundingBox.min.z, -hit.depth)
  assert.equal(copy.toJSON().data.attributes.position.array.length, position.array.length)
  const replay = other.clone(), variant = other.clone()
  assert.equal(dent(replay, hit), count)
  assert.deepEqual(replay.geometry.attributes.position.array, position.array)
  dent(variant, { ...hit, seed: 7 })
  assert.notDeepEqual(variant.geometry.attributes.position.array, position.array)
  assert.ok(dent(root, hit) > 0)
  assert.equal(body.geometry, copy); assert.equal(copy.attributes.position, position)
  assert.ok(copy.boundingBox.min.z < -.2)
})

test('nested transforms and a single placed instance use root-local metres, including normals', () => {
  const root = new T.Group(), turn = new T.Group(), source = new T.PlaneGeometry(1, 1, 18, 18)
  const mesh = new T.InstancedMesh(source, new T.MeshStandardMaterial(), 1)
  root.add(turn); turn.add(mesh)
  turn.position.set(2, 1, 0); turn.rotation.y = Math.PI / 2; turn.scale.set(2, .5, 3)
  mesh.position.z = .5
  const instance = new T.Matrix4().makeTranslation(.25, 0, 0)
  mesh.setMatrixAt(0, instance); mesh.computeBoundingBox(); mesh.computeBoundingSphere()
  const centre = [3.5, 1, -.5]
  assert.ok(dent(root, { ...hit, point: centre, direction: [-1, 0, 0] }))
  const { position, normal } = mesh.geometry.attributes, mid = (position.count - 1) / 2
  close(position.getZ(mid), -.04)
  assert.equal(position.getZ(mid + 5), 0)
  assert.ok(position.getZ(mid + 5 * 19) < 0)
  close(mesh.boundingBox.min.z, -.04)
  assert.ok(mesh.boundingSphere.containsPoint(read(position, mid).applyMatrix4(instance)))
  assert.ok(normal.getX(mid + 1) < 0)
  close(read(normal, mid + 1).length(), 1)
  assert.deepEqual(mesh.instanceMatrix.array, Float32Array.from(instance.elements))
})

test('rolling car protects wheels, cabin joints, occupants and contact shadows while live controls continue', () => {
  const g = new T.BufferGeometry(), verts = [], fx = []
  for (const id of [-1, -1, -1, -8, -5, -6, -13, -14, -2, -1, 3]) {
    verts.push(-.03, 0, 0, .03, 0, 0, 0, .03, 0)
    for (let j = 0; j < 3; j++) fx.push(id, .4, id === -1 ? .9 : 0, 0)
  }
  const n = verts.length / 3
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('surf', new T.Float32BufferAttribute(fx, 4))
  g.setIndex(Array.from({ length: n }, (_, i) => i)); g.computeVertexNormals()
  const hub = new T.BufferAttribute(new Float32Array(n * 4), 4)
  const seat = new T.BufferAttribute(new Uint8Array(n), 1)
  for (let i = 0; i < 3; i++) {
    seat.setX(i, 1); hub.setXYZW(3 + i, 1, .34, 1, 0); hub.setW(6 + i, -2)
  }
  g.setAttribute('hub', hub); g.setAttribute('seatId', seat); g.setAttribute('riderSeat', seat)
  for (const name of ['drive', 'occupied']) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(4), 4))
  g.setDrawRange(3, Infinity)
  const car = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 1)
  assert.equal(dent(car, hit), 9)
  g.setDrawRange(0, Infinity); g.attributes.drive.setX(0, 42)
  assert.equal(car.geometry.drawRange.start, 0)
  assert.equal(car.geometry.attributes.drive.getX(0), 42)
  assert.equal(car.geometry.attributes.occupied, g.attributes.occupied)
  assert.equal(car.geometry.attributes.seatId, car.geometry.attributes.riderSeat)
  assert.equal(dent(car, hit), 9)
  for (let i = 0; i < 24; i++) for (const name of ['position', 'normal']) {
    assert.deepEqual(read(car.geometry.attributes[name], i), read(g.attributes[name], i))
  }
  // Parked geometry has no shader pivots; its ranges still protect the same vertices.
  for (const name of ['hub', 'drive', 'occupied', 'seatId', 'riderSeat']) g.deleteAttribute(name)
  g.userData = { seats: [{ start: 0, end: 3 }], hubs: [{ start: 3, end: 6 }], joints: [{ start: 6, end: 9 }] }
  assert.equal(dent(new T.Mesh(g), hit), 9)
})

test('a sparse glass panel gains local detail, preserving winding, UVs and material groups', () => {
  const g = new T.PlaneGeometry(4, 2).toNonIndexed()
  g.addGroup(0, 3, 0); g.addGroup(3, 3, 1)
  const mesh = new T.Mesh(g), centre = [.35, -.15, 0]
  assert.ok(dent(mesh, { ...hit, point: centre }) > 15)
  const copy = mesh.geometry, { position, normal, uv } = copy.attributes
  assert.equal(g.attributes.position.count, 6); assert.equal(g.index, null)
  assert.equal(copy.groups[0].count, copy.groups[1].start)
  assert.equal(copy.groups[0].count + copy.groups[1].count, copy.index.count)
  assert.ok(copy.boundingBox.min.z < -.11)
  const seams = new Map()
  let matched = 0, area = 0
  for (let i = 0; i < position.count; i++) {
    const p = read(position, i), n = read(normal, i)
    close(uv.getX(i), p.x / 4 + .5); close(uv.getY(i), p.y / 2 + .5)
    if (Math.hypot(p.x - centre[0], p.y - centre[1]) >= hit.radius) assert.equal(p.z, 0)
    close(n.length(), 1)
    const key = `${p.x},${p.y}`
    if (seams.has(key) && p.z !== 0) {
      assert.deepEqual([p, n], seams.get(key)); matched++
    }
    seams.set(key, [p, n])
  }
  assert.ok(matched > 1)
  for (let t = 0; t < copy.index.count; t += 3) {
    const [a, b, c] = [0, 1, 2].map(j => read(position, copy.index.getX(t + j)))
    const f = b.sub(a).cross(c.sub(a))
    assert.ok(f.z > 0); area += f.z / 2
  }
  close(area, 8)
  const first = position.count
  dent(mesh, { ...hit, point: centre })
  assert.equal(mesh.geometry, copy); assert.equal(position.count, first)
})

test('refinement preserves a hidden driver prefix, per-instance controls and packed surface attributes', () => {
  const g = new T.PlaneGeometry(3, 3).toNonIndexed(), p = g.attributes.position
  const positions = new T.InterleavedBuffer(new Float32Array(p.count * 6), 6)
  const seat = new T.BufferAttribute(new Uint8Array(p.count), 1)
  const drive = new T.InstancedBufferAttribute(new Float32Array([0, -1, .2, 0]), 4)
  for (let i = 0; i < p.count; i++) {
    positions.array.set([...read(p, i).toArray(), 0, 0, 1], 6 * i)
    if (i < 3) seat.setX(i, 1)
  }
  g.setAttribute('position', new T.InterleavedBufferAttribute(positions, 3, 0))
  g.setAttribute('normal', new T.InterleavedBufferAttribute(positions, 3, 3))
  g.setAttribute('drive', drive); g.setAttribute('seatId', seat); g.setAttribute('riderSeat', seat)
  g.setAttribute('shade', new T.BufferAttribute(new Uint8Array(p.count).fill(210), 1, true))
  g.setIndex([0, 1, 2, 3, 4, 5]); g.setDrawRange(3, Infinity)
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 1)
  assert.ok(dent(mesh, { ...hit, point: [.8, -.8, 0] }) > 10)
  const copy = mesh.geometry, { position, normal, shade, riderSeat } = copy.attributes
  assert.equal(copy.attributes.drive, drive); assert.equal(drive.count, 1)
  assert.equal(copy.drawRange.start, 3)
  assert.deepEqual([...copy.index.array.slice(0, 3)], [0, 1, 2])
  assert.equal(positions.count, 6); assert.equal(position.data, normal.data)
  assert.equal(shade.count, position.count); assert.ok(shade.array.every(x => x === 210))
  assert.equal(riderSeat.count, position.count); assert.equal(riderSeat, copy.attributes.seatId)
  g.setDrawRange(0, Infinity)
  assert.equal(copy.drawRange.start, 0)
  for (let i = 0; i < 3; i++) assert.deepEqual(read(p, i), read(position, i))
})

test('a glancing strike transports the normal and tangent with the surface', () => {
  const g = new T.PlaneGeometry(.002, .002, 2, 2)
  g.computeTangents()
  const mesh = new T.Mesh(g)
  assert.equal(dent(mesh, { ...hit, point: [.19, -.12, .05], direction: [.6, 0, -.8] }), 9)
  const { position, normal, tangent } = mesh.geometry.attributes
  const dx = read(position, 5).sub(read(position, 3)).normalize()
  const dy = read(position, 1).sub(read(position, 7)).normalize()
  assert.ok(dx.angleTo(read(tangent, 4)) < .0001)
  assert.ok(dx.cross(dy).angleTo(read(normal, 4)) < .0001)
  assert.equal(tangent.getW(4), g.attributes.tangent.getW(4))
})

test('sharp corners stay split and newly struck areas can refine on the same private geometry', () => {
  const g = new T.BoxGeometry(2, 2, 2), mesh = new T.Mesh(g)
  let released = 0
  g.addEventListener('dispose', () => assert.fail('disposed shared geometry'))
  dent(mesh, { ...hit, point: [.9, .9, 1] })
  const copy = mesh.geometry, { position, normal } = copy.attributes, ids = []
  copy.addEventListener('dispose', () => released++)
  for (let i = 0; i < 24; i++) if (read(g.attributes.position, i).equals(new T.Vector3(1, 1, 1))) ids.push(i)
  assert.equal(ids.length, 3)
  for (const i of ids.slice(1)) {
    assert.deepEqual(read(position, i), read(position, ids[0]))
    assert.ok(read(normal, i).angleTo(read(normal, ids[0])) > 1)
  }
  const n = position.count
  assert.ok(dent(mesh, { ...hit, point: [-.5, -.5, 1] }))
  assert.equal(mesh.geometry, copy); assert.ok(position.count > n)
  assert.equal(released, 1)
})

test('a miss, malformed input, a protected subtree or an animated mesh never takes ownership', () => {
  const root = new T.Group(), g = new T.PlaneGeometry(2, 2), body = new T.Mesh(g)
  for (const bad of [{ point: [2, 2, 0] }, { direction: [0, 0, 0] }, { radius: 0 }, { depth: -1 }, { seed: NaN }]) {
    assert.equal(dent(body, { ...hit, ...bad }), 0)
  }
  assert.equal(body.geometry, g)
  const wheel = new T.Group(), skin = new T.SkinnedMesh(g), batch = new T.InstancedMesh(g, body.material, 2)
  wheel.name = 'rear_wheel_L'; wheel.add(body)
  const grit = new T.Mesh(g.clone().rotateX(-Math.PI / 2).translate(0, .0035, 0))
  grit.geometry.setAttribute('extra', new T.BufferAttribute(new Float32Array(16).fill(1), 4))
  const morph = new T.Mesh(g.clone()); morph.geometry.morphAttributes.position = [g.attributes.position.clone()]
  const source = morph.geometry
  root.add(wheel, skin, batch, morph, grit)
  assert.equal(dent(root, hit), 0)
  assert.equal(body.geometry, g); assert.equal(skin.geometry, g); assert.equal(batch.geometry, g); assert.equal(morph.geometry, source)
})
