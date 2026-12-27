// Run two fresh takes through the real stage. Probe contacts and compare all
// solver poses in a full draw and a sparse inspection at the same film rate.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkShaders, KIT, LIB, launch, open, serve } from '../kit/stage.mjs'

const out = resolve(process.argv[2] ?? join(KIT,'out/physics-review'))
mkdirSync(out,{ recursive:true })
const server = await serve()
let browser
async function take(sparse) {
  const p = await open(browser,server.url,{size:[480,270],cast:2,film:true,studio:true,foliage:false,range:60,map:join(LIB,'studio-map')})
  try {
    await p.evaluate(async () => {
      const { Set } = await import('/kit/director.mjs')
      const film = { studio:0x455664, hour:10, captions:false, effects:{ reflections:0 } }
      const S = window.S = new Set(film,24,await (await fetch('/library/index.json')).json())
      await S.start()
      const sim = S.physics({seed:82,hz:120,sound:.4})
      const car = S.put('sedan',-4,0,{driver:true,turn:0,colour:0xb71e10})
      const chassis = S.body(car,{name:'car',threshold:180}).release(.21)
      // Eight-millimetre plate glass at 2,500 kg/m³. Give the panel enough
      // inertia to exercise a dent even with an off-centre, rotating impact.
      const pane = S.body(S.structure([[2.6,2.1,.008,0,0,1.08,0x93bed5]]),{name:'pane',mode:'fixed',response:'fracture',material:'glass',mass:2.6*2.1*.008*2500,pieces:12,threshold:25})
      const stack = S.body(S.put('crates',1,0,{turn:0}),{name:'stack',threshold:3,pieces:10})
      await S.finishSetup()
      gt.resetExposure(1.1); gt.sky.setShadow(512,22)
      const place = i => {
        if (!chassis.detached) car.to(-4+i/4,0,0)
        S.shoot({d:4.7,s:5.7,y:1.75},{d:0,s:0,y:.85},36)
      }
      for (let i=-18;i<0;i++) { place(i); S.step(false,i/24) }
      if (sim.started) throw new Error('Physics advanced during rehearsal')
      sim.runtime.rehearse(1/24)
      S.live=true
      window.frame = (i,draw) => {
        place(i); S.speechTime=i/24; S.step(draw,i/24)
        const debris=[...sim.runtime.debris]
        return { tick:sim.runtime.tick, pane:pane.broken, stack:stack.broken, dents:chassis.dents ?? 0,
          slats:debris.filter(h=>h.root.isInstancedMesh && h.parts.every(p=>p.type==='box')).length,
          car:[...car.group.position,...car.group.quaternion,car.v], free:chassis.detached,
          hits:sim.events.map(e=>[e.a.name,e.b.name,e.energy,e.time]),
          poses:debris.map(h=>[...h.root.position,...h.root.quaternion]) }
      }
    })
    const records=[]
    for(let i=0;i<20;i++) {
      const save = [0,6,9,13,19].includes(i)
      records.push(await p.evaluate(([i,draw])=>window.frame(i,draw),[i,!sparse||save]))
      checkShaders(p)
      if (save && !sparse) await p.screenshot({path:join(out,`impact-${i}.png`)})
    }
    const cues = await p.evaluate(() => { const sim=window.S.simulation; sim.dispose(); return sim.cues })
    return { records,cues }
  } finally { await p.close() }
}
try {
  browser=await launch()
  const full=await take(false), sparse=await take(true)
  writeFileSync(join(out,'take.json'),JSON.stringify(full))
  for (const [i,r] of full.records.entries()) {
    assert.equal(r.tick,5*i)
    assert.ok(r.poses.flat().every(Number.isFinite))
    assert.deepEqual(sparse.records[i],r,`Physics changed at frame ${i} when draws were skipped`)
  }
  assert.deepEqual(full.cues,sparse.cues)
  const final=full.records.at(-1)
  assert.ok(final.pane && final.stack && final.slats===10 && final.dents>0)
  assert.ok(full.records.some(r=>r.hits.some(([a,b,energy])=>a==='car' && b==='pane' && energy>=180)))
  assert.ok(final.free && final.car.at(-1)>3 && final.car.at(-1)<6)
  assert.ok(full.cues.some(q=>q.material==='glass'))
  console.log({ frames:full.records.length, glass:full.records.findIndex(r=>r.pane), crates:full.records.findIndex(r=>r.stack),
    dents:final.dents, debris:final.poses.length, slats:final.slats, sounds:full.cues.length, identical:true })
} finally { await browser?.close();server.close() }
