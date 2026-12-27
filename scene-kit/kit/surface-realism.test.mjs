import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { prepareSurfaces, surfaceOf } from './surface.mjs'
import { cloneFinish, paintFragment } from './paint.mjs'

test('painted variants retain draw hooks and independent moving-cabin defines',()=>{
  const source = new T.MeshPhysicalMaterial()
  source.defines.MOVING = ''
  source.onBeforeRender = () => 'leaf cutoff'
  source.onBeforeCompile = () => 'shared shader'
  const copy = cloneFinish(source)
  assert.equal(copy.onBeforeRender(), 'leaf cutoff')
  assert.equal(copy.onBeforeCompile(), 'shared shader')
  assert.deepEqual(copy.defines,source.defines)
  delete copy.defines.MOVING
  assert.equal(source.defines.MOVING,'')
})

const inputs = { anisotropy:8, noise:{ value:new T.Texture() }, night:{ value:0 },
  wetness:{ value:.8 }, snowCover:{ value:1 } }

function shaderFor(material) {
  const shader = { ...T.ShaderLib.standard, uniforms:{} }
  material.onBeforeCompile(shader)
  return shader
}

function sample(kind, id, name, meshName = '') {
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ name }))
  mesh.name = meshName
  prepareSurfaces(mesh, { kind,id }, 1, inputs)
  return shaderFor(mesh.material).uniforms
}

test('landmark relief uses metric detail at several scales and protects ornament in snow', () => {
  const stone = name => sample('landmark','taj-mahal',name)
  const wall = stone('ashlar'), gold = stone('gold'), relief = stone('figures')
  assert.equal(wall.uKitSnow, inputs.snowCover)
  assert.equal(wall.uKitRetention.value, 1)
  assert.ok(wall.uKitRunoff.value > gold.uKitRunoff.value)
  assert.ok(wall.uKitResponse.value[2] > stone('marble').uKitResponse.value[2])
  assert.ok(relief.uKitRetention.value < wall.uKitRetention.value)
  assert.ok(gold.uKitResponse.value[1] < stone('patina').uKitResponse.value[1])
  assert.equal(stone('dark').uKitRetention.value, 0)
  assert.equal(stone('glass').uKitNoise, undefined)
  for (const name of ['ashlar','rock','brick','plaster','marble','wood','plain','metal','patina','gold','tiles','lattice','dark']) {
    const [patch,run,grain,pore] = stone(name).uKitScale.value
    assert.ok(patch > run && run > grain && grain > pore && pore > 0, name)
  }
})

test('contact is relative to the whole detached assembly, with detail fixed through reparenting', () => {
  const source = new T.MeshStandardMaterial({ name:'covered_car' })
  const wheel = new T.Mesh(new T.BoxGeometry(20,60,60),source)
  const cover = new T.Mesh(new T.BoxGeometry(160,100,300),source)
  wheel.name = 'covered_car_wheel_01'; wheel.position.y = 25
  cover.name = 'covered_car'; cover.position.y = 90
  const root = new T.Group().add(wheel,cover)
  root.scale.set(.01,.01,.02); root.updateMatrixWorld(true)
  const bind = wheel.matrixWorld.clone()
  prepareSurfaces(root,{kind:'model',id:'car-covered'},2,inputs,5)
  root.position.set(99,100,101); root.rotation.y = Math.PI/2; root.updateMatrixWorld(true)
  const a = shaderFor(wheel.material).uniforms, b = shaderFor(cover.material).uniforms
  assert.deepEqual(a.uKitBind.value, bind)
  assert.equal(a.uKitMetres.value, 2)
  assert.ok(Math.abs(a.uKitFoot.value[0] + .1) < 1e-6)
  assert.deepEqual(a.uKitFoot.value, b.uKitFoot.value)
  assert.deepEqual(a.uKitShift.value, b.uKitShift.value)
  assert.equal(a.uKitSheen.value, 0)
  assert.ok(b.uKitSheen.value > 0)
  assert.equal(wheel.material.customProgramCacheKey(), cover.material.customProgramCacheKey())
  assert.equal(surfaceOf({ kind:'model',id:'pot-plant' },'potted_plant_01_pot','potted_plant_01_stem'), 'timber')
  assert.equal(surfaceOf({ kind:'model',id:'hydrant-worn' },'fire_hydrant_aged','fire_hydrant_chain_aged'), 'alloy')
})

test('AO uses the existing ARM lookup only when needed; authored maps and paint survive', () => {
  const arm = new T.Texture(), albedo = new T.Texture(), aoMap = new T.Texture()
  arm.name = 'Armchair_01_arm'; arm.channel = 1; arm.repeat.set(.5,.75)
  const original = new T.MeshPhysicalMaterial({ map:albedo, roughnessMap:arm, metalnessMap:arm,
    normalMap:new T.Texture(), alphaMap:new T.Texture(), emissiveMap:new T.Texture(),
    color:0x925723, vertexColors:true, roughness:.74, metalness:.64, alphaTest:.45 })
  original.customProgramCacheKey = () => 'authored'
  original.onBeforeCompile = function(shader) { shader.uniforms.original = {value:this.color} }
  const separate = original.clone(); separate.aoMap = aoMap
  const plain = original.clone(); plain.roughnessMap = new T.Texture()
  const mesh = new T.Mesh(new T.BoxGeometry(),[original,separate,plain])
  const uv = mesh.geometry.attributes.uv
  prepareSurfaces(mesh,{kind:'model',id:'armchair'},1,inputs)
  const [a,b,c] = mesh.material
  for (const field of ['map','normalMap','metalnessMap','roughnessMap','alphaMap','emissiveMap','vertexColors','alphaTest','metalness','roughness']) {
    assert.equal(a[field],original[field],field)
  }
  assert.equal(mesh.geometry.attributes.uv, uv)
  assert.equal(arm.channel, 1); assert.deepEqual(arm.repeat.toArray(),[.5,.75])
  assert.deepEqual(a.color, original.color)
  assert.match(a.customProgramCacheKey(), /^authored\|/)
  const { uniforms,fragmentShader } = shaderFor(a)
  assert.equal(uniforms.original.value, a.color)
  assert.equal(uniforms.uKitPackedAO.value, 1)
  assert.equal(a.aoMap,null)
  assert.equal(b.aoMap,aoMap)
  assert.equal(shaderFor(b).uniforms.uKitPackedAO.value,0)
  assert.equal(shaderFor(c).uniforms.uKitPackedAO.value,0)
  assert.deepEqual(fragmentShader.match(/uniform sampler2D uKit\w+/g), ['uniform sampler2D uKitNoise'])
  assert.match(fragmentShader, /texelRoughness\.r/)
  const painted = paintFragment(fragmentShader,['P_FLAT','P_ROUGHIS'],1)
  assert.match(painted, /pTint_1[\s\S]*float skWet[\s\S]*#include <lights_physical_fragment>/)
  assert.match(painted, /#include <aomap_fragment>[\s\S]*reflectedLight\.indirectDiffuse \*=[\s\S]*reflectedLight\.indirectSpecular \*=/)
  assert.doesNotMatch(painted, /reflectedLight\.direct\w+ \*=/)
})

test('animal grain precedes deformation; contact follows posed feet and coat masks protect faces', () => {
  const skin = new T.SkinnedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({name:'Main'}))
  prepareSurfaces(skin,{kind:'animal',id:'dog'},.2,inputs)
  const { vertexShader,fragmentShader,uniforms } = shaderFor(skin.material)
  assert.match(vertexShader,/vKitRest = [^;]*position[\s\S]*#include <skinning_vertex>[\s\S]*vKitHeight = [^;]*transformed/)
  assert.doesNotMatch(fragmentShader,/gl_FragCoord|uTime/)
  assert.match(fragmentShader,/skSolid \*= kitCoatMask/)
  assert.equal(uniforms.uKitSnow.value,0)
  assert.equal(uniforms.uKitWet,inputs.wetness)
  assert.equal(uniforms.uKitRunoff.value,0)
  assert.ok(uniforms.uKitScale.value[2] < sample('animal','sheep','White').uKitScale.value[2])
  assert.equal(sample('animal','cow','Eye_White').uKitNoise,undefined)
  assert.equal(sample('model','wine-bottles','wine_bottles_01_clearwater').uKitNoise,undefined)
  assert.equal(sample('model','wine-bottles','wine_bottles_01_glass_green').uKitSnow.value,0)
})
