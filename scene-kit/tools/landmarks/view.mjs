// Photographs landmark files for a look at them.   node tools/landmarks/view.mjs out.jpg id[:degrees[:height 0..1[:zoom[:look at this share of the height]]]] ...
import { writeFileSync } from 'node:fs'
import { launch, serve } from '../../kit/stage.mjs'
const [out, ...ids] = process.argv.slice(2), s = await serve(), b = await launch()
try {
  const W = 640, H = 460, cols = Math.min(3, ids.length), p = await b.newPage({ viewport: { width: W * cols, height: H * Math.ceil(ids.length / cols) } }); p.on('pageerror', (e) => console.log(e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 200)))
  await p.goto(`${s.url}/three/build/three.module.js`); await p.setContent('<body style="margin:0"><canvas id=c></canvas>')
  await p.evaluate(async ([ids, W, H, cols]) => {
    const T = await import('/three/build/three.module.js'), { GLTFLoader } = await import('/three/examples/jsm/loaders/GLTFLoader.js'), { RoomEnvironment } = await import('/three/examples/jsm/environments/RoomEnvironment.js')
    const c = document.getElementById('c'), r = new T.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }), rows = Math.ceil(ids.length / cols); r.setSize(W * cols, H * rows); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.setScissorTest(true)
    const env = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture
    for (let i = 0; i < ids.length; i++) {
      const [id, turn = 28, up = 0.22, zoom = 1, at = 0.5] = ids[i].split(':').map((v, k) => (k ? Number(v) : v)), g = (await new GLTFLoader().loadAsync(`/models/landmarks/${id}.glb`)).scene, box = new T.Box3().setFromObject(g), m = box.getCenter(new T.Vector3()).setY(box.min.y + (box.max.y - box.min.y) * at), R = box.getSize(new T.Vector3()).length() / 2
      const sc = new T.Scene(); sc.background = new T.Color(0xa9c6e4); sc.environment = env; sc.environmentIntensity = 0.45; g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true }); sc.add(g)
      const f = new T.Mesh(new T.CircleGeometry(R * 6, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x9a927f, roughness: 1 })); f.position.y = -0.02; f.receiveShadow = true; sc.add(f)
      const sun = new T.DirectionalLight(0xfff1dc, 3.6); sun.position.set(m.x + R * 1.4, R * 1.8, m.z + R * 1.3); sun.target.position.copy(m); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -R * 1.1, right: R * 1.1, top: R * 1.1, bottom: -R * 1.1, near: 0.1, far: R * 6 }); sun.shadow.normalBias = R * 0.0012; sc.add(sun, sun.target, new T.HemisphereLight(0xcfe0f5, 0x8a7a62, 0.7))
      const cam = new T.PerspectiveCamera(30, W / H, R * 0.02, R * 20), a = (turn * Math.PI) / 180, d = (R / Math.sin((15 * Math.PI) / 180)) * 0.82 / zoom; cam.position.set(m.x - Math.sin(a) * d, Math.max(1.5, m.y + d * up), m.z + Math.cos(a) * d); cam.lookAt(m.x, m.y, m.z)
      const x = (i % cols) * W, y = (rows - 1 - Math.floor(i / cols)) * H; r.setViewport(x, y, W, H); r.setScissor(x, y, W, H); r.render(sc, cam)
    }
  }, [ids, W, H, cols])
  writeFileSync(out, await p.screenshot({ type: 'jpeg', quality: 85 }))
} finally { await b.close(); s.close() }
