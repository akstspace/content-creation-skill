import * as THREE from 'three'
import { ALLOY, Gear, RUBBER, place, type P } from './gear'
import { FORE_LEN, FORE_SKIN } from './limbs'
import { dress } from './mesh'
import { gearMaterial } from './fabric'
import { screen } from './parts'
import type { Readout } from './runner'

/** How far behind the wrist joint the watch sits, and how far its face is turned from the back of the arm to the thumb. */
const BACK = 0.036, ROUND = 0.42

/** A running watch on the left wrist. Modelled round the bone of the right one and mirrored like everything else. */
export class Watch {
  readonly group = new THREE.Group()
  private face = screen(0.0305, 0.0305, 256)
  constructor() {
    const g = new Gear(), t = FORE_LEN - BACK * 1000
    // Strap: follows the wrist exactly, thicker at the lugs, with a tail tucked under its keeper.
    const round = (a0: number, a1: number, n: number, lift: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n, r = (FORE_SKIN.radius(a, t) + lift) / 1000; return [Math.cos(a) * r, Math.sin(a) * r, 0] })
    const band = { color: 0x1d2126, rough: 0.74 }
    g.pipe(round(ROUND + 0.52, ROUND + 2 * Math.PI - 0.52, 30, 1.7), (u) => [0.0088 + 0.0022 * Math.abs(2 * u - 1) ** 3, 0.0012 + 0.0006 * Math.abs(2 * u - 1) ** 4], band, { seg: 64, sides: 12, up: [0, 0, 1] })
    g.pipe(round(ROUND + Math.PI - 0.5, ROUND + Math.PI + 0.75, 12, 3.9), [0.0084, 0.001], band, { seg: 26, sides: 10, up: [0, 0, 1] })
    const on = (a: number, lift: number) => { const r = (FORE_SKIN.radius(a, t) + lift) / 1000; return new THREE.Matrix4().makeBasis(new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), new THREE.Vector3(Math.cos(a), Math.sin(a), 0), new THREE.Vector3(0, 0, -1)).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0) }
    // Holes, buckle and keeper.
    for (let i = 0; i < 7; i++) g.add(new THREE.CylinderGeometry(0.0011, 0.0011, 0.0004, 10), { color: 0x050506, rough: 0.9 }, on(ROUND + Math.PI - 0.42 + i * 0.17, 5))
    for (const d of [-1, 1]) g.box(0.0016, 0.0022, 0.0225, 0.0007, ALLOY, on(ROUND + Math.PI - 0.55 + d * 0.075, 4))
    for (const d of [-1, 1]) g.box(0.011, 0.0022, 0.0016, 0.0007, ALLOY, on(ROUND + Math.PI - 0.55, 4).multiply(place(0, 0, d * 0.0108)))
    g.pipe([[0, 0.0005, -0.0112], [0, 0.0024, -0.0104], [0, 0.0024, 0.0104], [0, 0.0005, 0.0112]].map((q) => new THREE.Vector3(...q).applyMatrix4(on(ROUND + Math.PI + 0.42, 2.8)).toArray() as P), [0.0022, 0.0006], RUBBER, { seg: 12, sides: 8 })
    // Case, bezel with minute marks, crown and buttons.
    const top = on(ROUND, 1.2)
    g.lathe([[0.0165, 0], [0.0192, 0.0012], [0.0205, 0.0035], [0.0205, 0.0075], [0.0198, 0.009]], { color: 0x2a2e33, rough: 0.42, metal: 0.7 }, top, 44)
    g.lathe([[0.0198, 0.009], [0.0192, 0.0102], [0.018, 0.0106], [0.0166, 0.0098]], { color: 0x131518, rough: 0.25, metal: 0.5, coat: 0.6 }, top, 44)
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, l = i % 5 ? 0.0007 : 0.0016; g.add(new THREE.PlaneGeometry(0.0003, l).rotateX(-Math.PI / 2).translate(0, 0.01062, -0.0184), { color: i % 5 ? 0x8d949a : 0xe8ecee, rough: 0.6 }, top.clone().multiply(place(0, 0, 0, 0, a))) }
    for (const d of [-1, 1]) g.box(0.0125, 0.0055, 0.0235, 0.002, { color: 0x2a2e33, rough: 0.42, metal: 0.7 }, top.clone().multiply(place(d * 0.0178, 0.0026, 0, 0, 0, -d * 0.42)))
    for (const [a, r] of [[0, 0.0026], [0.62, 0.0018], [-0.62, 0.0018]] as const) g.lathe([[r, 0], [r, 0.0022], [r * 0.8, 0.0028], [0, 0.0028]].map(([x, y]) => [x, y] as [number, number]).reverse(), ALLOY, top.clone().multiply(place(0, 0.0055, 0, 0, a + Math.PI / 2)).multiply(place(0, 0, -0.0202, -Math.PI / 2)), 16)
    // Glass, a hair above the display, so the sky lies over the numbers.
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.0168, 40).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, transparent: true, opacity: 0.12, depthWrite: false }))
    glass.renderOrder = 32; glass.frustumCulled = false
    const mirror = new THREE.Matrix4().makeScale(-1, 1, 1), dial = new THREE.Group()
    const geo = g.geometry().applyMatrix4(mirror), i = geo.index!.array
    for (let k = 0; k < i.length; k += 3) { const q = i[k]; i[k] = i[k + 1]; i[k + 1] = q }
    // The display itself must not be mirrored: turn it into place on the other side instead.
    const a = Math.PI - ROUND, r = (FORE_SKIN.radius(ROUND, t) + 1.2) / 1000
    dial.matrixAutoUpdate = false
    dial.matrix.makeBasis(new THREE.Vector3(Math.sin(a), -Math.cos(a), 0), new THREE.Vector3(Math.cos(a), Math.sin(a), 0), new THREE.Vector3(0, 0, 1)).setPosition(Math.cos(a) * r, Math.sin(a) * r, 0)
    this.face.mesh.geometry = new THREE.CircleGeometry(0.0168, 40)
    this.face.mesh.rotation.x = -Math.PI / 2
    this.face.mesh.position.y = 0.0097; glass.position.y = 0.0101
    dial.add(this.face.mesh, glass)
    this.group.matrixAutoUpdate = false
    this.group.add(dress(new THREE.Mesh(geo, gearMaterial)), dial)
  }
  /** `bone` is the forearm bone nearest the wrist, on the left; `fore` the length of that forearm in metres. */
  wear(bone: THREE.Matrix4, fore: number) {
    this.group.matrix.multiplyMatrices(bone, shift.makeTranslation(0, 0, -(fore - BACK)))
    this.group.matrixWorldNeedsUpdate = true
  }
  show(r: Readout) {
    this.face.paint((c, w, h) => {
      c.fillStyle = '#0a0d10'; c.fillRect(0, 0, w, h)
      c.textAlign = 'center'; c.fillStyle = '#f4f1e6'
      const pace = r.speed > 0.5 ? 1000 / r.speed : 0
      c.font = '700 84px Overpass, sans-serif'
      c.fillText(pace ? `${Math.floor(pace / 60)}:${String(Math.floor(pace % 60)).padStart(2, '0')}` : r.clock, w / 2, 142)
      c.fillStyle = '#f2b632'; c.font = '700 50px Overpass, sans-serif'
      c.fillText((r.distance / 1000).toFixed(2), w / 2, 200)
      c.fillStyle = '#7f8a92'; c.font = '600 26px Overpass, sans-serif'
      c.fillText(pace ? 'min/km' : 'ready', w / 2, 62)
      c.strokeStyle = '#2a3238'; c.lineWidth = 6; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 8, 0, 7); c.stroke()
      // Cadence as an arc along the rim.
      c.strokeStyle = '#59c2b0'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 8, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.min(1, r.cadence / 200))); c.stroke()
    })
  }
}
const shift = new THREE.Matrix4()
