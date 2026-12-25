import type { Ring } from '../shapes'

/**
 * Shrinks a footprint inwards and records where its edges travel: the straight skeleton. Every edge sweeps out one roof
 * face; `t` is how far the edges have moved, so height is some function of t. An edge with speed 0 stays where it is and
 * its face stands upright: that is a gable. Works for concave outlines and courtyards.
 */
export interface Face {
  /** Index of the outline edge, counted through all rings */ edge: number
  /** x, z, t of the corners: along the eave from its left to its right end as seen from outside, then back over the top */ pts: number[]
}
export interface Edges { ax: number[]; az: number[]; bx: number[]; bz: number[]; /** unit direction */ tx: number[]; tz: number[]; l: number[]; n: number }

export function edgesOf(rings: Ring[]): Edges {
  const e: Edges = { ax: [], az: [], bx: [], bz: [], tx: [], tz: [], l: [], n: 0 }
  for (const r of rings) for (let i = 0; i < r.length; i += 2) {
    const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], l = Math.hypot(dx, dz) || 1e-9
    e.ax.push(r[i]); e.az.push(r[i + 1]); e.bx.push(r[j]); e.bz.push(r[j + 1]); e.tx.push(dx / l); e.tz.push(dz / l); e.l.push(l); e.n++
  }
  return e
}

interface V { x: number; z: number; t: number; vx: number; vz: number; el: number; er: number; prev: V; next: V; node: number; live: boolean; spike: boolean; reflex: boolean }

const EPS = 1e-4, NEAR = 0.004

/**
 * speed: how fast each edge moves inwards, 0 or 1. `later` switches speeds at a given t (half hips).
 * Returns null when the shape defeats it; callers then fall back to something simpler.
 */
export function skeleton(rings: Ring[], speed: number[], later?: { t: number; speed: number[] }): Face[] | null {
  const E = edgesOf(rings), n = E.n, nodes: number[] = []
  // Inward normal and position of every edge line
  const mx = E.tz.map((v) => -v), mz = E.tx, c = E.ax.map((v, i) => v * mx[i] + E.az[i] * mz[i])
  let w = speed, now = 0, turned = !later
  const segs: number[][] = Array.from({ length: n }, () => [])
  const node = (x: number, z: number, t: number) => {
    for (let i = nodes.length - 3; i >= 0; i -= 3) if (Math.abs(nodes[i] - x) < NEAR && Math.abs(nodes[i + 1] - z) < NEAR && Math.abs(nodes[i + 2] - t) < NEAR) return i / 3
    nodes.push(x, z, t)
    return nodes.length / 3 - 1
  }
  const link = (a: number, b: number, e: number, f: number) => { if (a !== b) { segs[e].push(a, b); segs[f].push(a, b) } }
  const all: V[] = []
  const aim = (v: V) => {
    const i = v.el, j = v.er, det = mx[i] * mz[j] - mz[i] * mx[j], dot = mx[i] * mx[j] + mz[i] * mz[j]
    v.reflex = det < -EPS; v.spike = false
    if (Math.abs(det) > 0.004) { v.vx = (w[i] * mz[j] - w[j] * mz[i]) / det; v.vz = (mx[i] * w[j] - mx[j] * w[i]) / det }
    else if (dot > 0) { const k = w[i] >= w[j] ? i : j; v.vx = mx[k] * w[k]; v.vz = mz[k] * w[k] }
    else { v.vx = v.vz = 0; v.spike = true }
  }
  const make = (x: number, z: number, el: number, er: number): V => {
    const v = { x, z, t: now, vx: 0, vz: 0, el, er, node: node(x, z, now), live: true, spike: false, reflex: false } as V
    aim(v); all.push(v)
    return v
  }
  const X = (v: V, t: number) => v.x + v.vx * (t - v.t), Z = (v: V, t: number) => v.z + v.vz * (t - v.t)
  const end = (v: V, x: number, z: number) => { const k = node(x, z, now); link(v.node, k, v.el, v.er); v.live = false; return k }
  const join = (a: V, b: V) => { a.next = b; b.prev = a }
  /** Two vertices left: what lies between them is a ridge. */
  const settle = (v: V) => {
    if (!v.live || v.next.next !== v) return
    const o = v.next, a = end(v, X(v, now), Z(v, now)), b = end(o, X(o, now), Z(o, now))
    link(a, b, v.el, v.er)
  }

  let base = 0
  const starts: number[] = [], ends: number[] = []
  for (const r of rings) {
    const k = r.length / 2, vs: V[] = []
    for (let i = 0; i < k; i++) vs.push(make(r[i * 2], r[i * 2 + 1], base + (i + k - 1) % k, base + i))
    for (let i = 0; i < k; i++) { join(vs[i], vs[(i + 1) % k]); starts[base + i] = vs[i].node; ends[base + i] = vs[(i + 1) % k].node }
    base += k
  }

  for (let guard = 0; guard < n * 10 + 24; guard++) {
    const live = all.filter((v) => v.live)
    if (!live.length) break
    let best = Infinity, kind = 0, V0: V = live[0], A0: V = live[0]
    for (const v of live) {
      if (v.spike) { best = now; kind = 1; V0 = v; break }
      const o = v.next, e = v.er
      const len = (X(o, now) - X(v, now)) * E.tx[e] + (Z(o, now) - Z(v, now)) * E.tz[e], rate = (o.vx - v.vx) * E.tx[e] + (o.vz - v.vz) * E.tz[e]
      const t = len < EPS && rate <= EPS ? now : rate < -1e-7 ? now + Math.max(0, len) / -rate : Infinity
      if (t < best - 1e-7) { best = t; kind = 2; V0 = v }
    }
    if (kind !== 1) for (const v of live) {
      if (!v.reflex) continue
      const px = X(v, now), pz = Z(v, now)
      for (const a of live) {
        const e = a.er, b = a.next
        if (a === v || b === v || e === v.el || e === v.er) continue
        const gap = mx[e] * px + mz[e] * pz - c[e] - off(e, now), close = w[e] - mx[e] * v.vx - mz[e] * v.vz
        if (gap < -NEAR || close < 1e-7) continue
        const t = now + Math.max(0, gap) / close
        if (t >= best - 1e-6) continue
        const ax = X(a, t), az = Z(a, t), s = (X(v, t) - ax) * E.tx[e] + (Z(v, t) - az) * E.tz[e], len = (X(b, t) - ax) * E.tx[e] + (Z(b, t) - az) * E.tz[e]
        if (s < -NEAR || s > len + NEAR) continue
        best = t; kind = 3; V0 = v; A0 = a
      }
    }
    if (!turned && best > later!.t) {
      // Change of speeds: everybody stops for a moment and sets off again.
      now = later!.t; turned = true
      for (let e = 0; e < n; e++) c[e] += w[e] * now
      w = later!.speed
      for (let e = 0; e < n; e++) c[e] -= w[e] * now
      for (const v of live) { const x = X(v, now), z = Z(v, now); const k = node(x, z, now); link(v.node, k, v.el, v.er); v.node = k; v.x = x; v.z = z; v.t = now; aim(v) }
      continue
    }
    if (best === Infinity) return null
    now = best
    if (kind === 1) {
      // A sliver between two edges lying on each other: run along it to the nearer end.
      const v = V0, x = X(v, now), z = Z(v, now), p = v.prev, q = v.next
      if (p === q) { settle(v); continue }
      const dp = Math.hypot(X(p, now) - x, Z(p, now) - z), dq = Math.hypot(X(q, now) - x, Z(q, now) - z)
      const m = dq <= dp ? q : p, a = end(v, x, z), mx_ = X(m, now), mz_ = Z(m, now), b = end(m, mx_, mz_)
      link(a, b, v.el, v.er)
      const o = m === q ? make(mx_, mz_, v.el, q.er) : make(mx_, mz_, p.el, v.er)
      if (m === q) { join(p, o); join(o, q.next) } else { join(p.prev, o); join(o, q) }
      settle(o)
    } else if (kind === 2) {
      const v = V0, o = v.next
      if (o.next === v) { settle(v); continue }
      const x = (X(v, now) + X(o, now)) / 2, z = (Z(v, now) + Z(o, now)) / 2
      end(v, x, z); end(o, x, z)
      const k = make(x, z, v.el, o.er)
      join(v.prev, k); join(k, o.next)
      settle(k)
    } else {
      const v = V0, a = A0, b = a.next, e = a.er, x = X(v, now), z = Z(v, now)
      end(v, x, z)
      const p = make(x, z, v.el, e), q = make(x, z, e, v.er)
      join(v.prev, p); join(p, b); join(a, q); join(q, v.next)
      settle(p); settle(q)
    }
  }
  function off(e: number, t: number) { return w[e] * t }
  if (all.some((v) => v.live)) return null

  /* String the pieces of every face together. */
  const out: Face[] = []
  let sum = 0
  for (let e = 0; e < n; e++) {
    const s = segs[e], used = new Uint8Array(s.length / 2), chain = [starts[e]]
    // Walk from the start corner over the top to the end corner.
    for (let at = starts[e], g = 0; at !== ends[e] && g <= used.length; g++) {
      let hit = -1
      for (let i = 0; i < used.length; i++) if (!used[i] && (s[i * 2] === at || s[i * 2 + 1] === at)) { hit = i; break }
      if (hit < 0) return null
      used[hit] = 1
      at = s[hit * 2] === at ? s[hit * 2 + 1] : s[hit * 2]
      chain.push(at)
    }
    if (chain[chain.length - 1] !== ends[e]) return null
    // chain runs start..end; seen from outside the end corner is on the left
    const pts: number[] = []
    for (const k of [ends[e], ...chain.slice(0, -1)]) pts.push(nodes[k * 3], nodes[k * 3 + 1], nodes[k * 3 + 2])
    let a = 0
    for (let i = 0; i < pts.length; i += 3) { const j = (i + 3) % pts.length; a += pts[i] * pts[j + 1] - pts[j] * pts[i + 1] }
    if (a / 2 > 0.05) return null
    sum -= a / 2
    if (pts.length >= 9) out.push({ edge: e, pts })
  }
  let area = 0
  for (const r of rings) for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; area += (r[i] * r[j + 1] - r[j] * r[i + 1]) / 2 }
  return Math.abs(sum - area) < 0.02 * area + 0.05 ? out : null
}
