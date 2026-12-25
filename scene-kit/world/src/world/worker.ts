import { TILE_Z, mercX, mercY, unmercX, unmercY } from '../geo'
import { buildChunk, buildDetail, buildSmall, parseTile, type Ctx, type ParsedTile } from './build'
import type { Req, Res } from './types'

const post = (m: Res, transfer: Transferable[] = []) => (self as unknown as Worker).postMessage(m, transfer)

let tileUrl = '', ctx: Ctx
const tiles = new Map<string, Promise<ParsedTile>>()

function tile(tx: number, ty: number) {
  const k = `${tx}/${ty}`
  let p = tiles.get(k)
  if (p) { tiles.delete(k); tiles.set(k, p); return p }
  p = (async () => {
    const url = tileUrl.replace('{z}', String(TILE_Z)).replace('{x}', String(tx)).replace('{y}', String(ty))
    for (let i = 0; ; i++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
        if (r.status === 404 || r.status === 204) return parseTile(new ArrayBuffer(0), tx, ty) // open sea
        if (!r.ok) throw new Error(`map tile returned HTTP ${r.status}`)
        return parseTile(await r.arrayBuffer(), tx, ty)
      } catch (e) {
        if (i >= 2) throw e
        await new Promise((s) => setTimeout(s, 700 * 2 ** i))
      }
    }
  })()
  p.catch(() => tiles.delete(k))
  tiles.set(k, p)
  while (tiles.size > 8) tiles.delete(tiles.keys().next().value!)
  return p
}

/* Overpass is a shared, often busy public service: one request at a time, mirrors in turn, cached for two weeks. */
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
let mirror = 0
const DAY = 864e5

async function cached(key: string): Promise<unknown | null> {
  try {
    const hit = await (await caches.open('osm-detail-v1')).match(key)
    if (hit && Date.now() - Number(hit.headers.get('x-saved')) < 14 * DAY) return await hit.json()
  } catch { /* no cache storage here (file://, private window) */ }
  return null
}
async function save(key: string, body: string) {
  try { await (await caches.open('osm-detail-v1')).put(key, new Response(body, { headers: { 'x-saved': String(Date.now()) } })) } catch { /* optional */ }
}

async function overpass(tx: number, ty: number): Promise<{ elements: never[] }> {
  const key = `https://cache.local/detail/15/${tx}/${ty}`
  const hit = await cached(key)
  if (hit) return hit as { elements: never[] }
  const n = 2 ** 15
  const f = (v: number) => v.toFixed(6)
  const b = `${f(unmercY((ty + 1) / n))},${f(unmercX(tx / n))},${f(unmercY(ty / n))},${f(unmercX((tx + 1) / n))}`
  const q = `[out:json][timeout:20];(node[natural=tree](${b});node[highway~"^(street_lamp|crossing|traffic_signals)$"](${b});node[amenity=bench](${b});way[natural=tree_row](${b});way[barrier~"^(hedge|wall|fence)$"](${b}););out geom qt;`
  let last = 'no Overpass server answered'
  for (let i = 0; i < MIRRORS.length; i++) {
    try {
      const r = await fetch(MIRRORS[mirror], { method: 'POST', body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(14000) })
      if (!r.ok) throw new Error(`Overpass HTTP ${r.status}`)
      const s = await r.text()
      const j = JSON.parse(s)
      if (j.remark && /error|timed out/i.test(j.remark)) throw new Error(j.remark)
      void save(key, s)
      return j
    } catch (e) {
      last = (e as Error).message
      mirror = (mirror + 1) % MIRRORS.length
    }
  }
  throw new Error(last)
}

const buffers = (o: object, out: Transferable[] = []) => {
  for (const v of Object.values(o)) {
    if (ArrayBuffer.isView(v)) out.push(v.buffer as ArrayBuffer)
    else if (v && typeof v === 'object' && !Array.isArray(v)) buffers(v, out)
  }
  return out
}

self.onmessage = async (ev: MessageEvent<Req>) => {
  const m = ev.data
  if (m.type === 'init') { tileUrl = m.tileUrl; ctx = { unit: m.scale / 2 ** TILE_Z / 4096, lat: m.lat, iso: m.iso, country: m.country, atlas: m.atlas, left: m.left }; return }
  try {
    if (m.type === 'chunk') {
      const t = await tile(m.cx >> 2, m.cy >> 2)
      const data = buildChunk(t, m.cx & 3, m.cy & 3, ctx, m.small)
      post({ type: 'chunk', id: m.id, data }, buffers(data))
    } else if (m.type === 'small') {
      const data = buildSmall(await tile(m.cx >> 2, m.cy >> 2), m.cx & 3, m.cy & 3, ctx, m.small)
      post({ type: 'small', id: m.id, data }, buffers(data))
    } else {
      const [j, t] = await Promise.all([overpass(m.tx, m.ty), tile(m.tx >> 1, m.ty >> 1)])
      const n = 2 ** TILE_Z
      const toTile = (la: number, lo: number): [number, number] => [(mercX(lo) * n - t.tx) * 4096, (mercY(la) * n - t.ty) * 4096]
      const data = buildDetail(j.elements, t, m.tx & 1, m.ty & 1, ctx, toTile)
      post({ type: 'detail', id: m.id, data }, buffers(data))
    }
  } catch (e) {
    post({ type: 'error', id: m.id, for: m.type, message: (e as Error).message, small: m.type === 'small' ? m.small : undefined })
  }
}
