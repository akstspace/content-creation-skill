import * as THREE from 'three'

/** One finished part, three corners per triangle. `extra` is described in material.ts. */
export interface Bit { n: number; pos: Float32Array; nor: Float32Array; col: Float32Array; surf: Float32Array; extra: Float32Array }

/** What makes two corners equal: name, numbers per corner, how finely to compare them. */
const PARTS = [['pos', 3, 2e4], ['nor', 3, 100], ['col', 3, 512], ['surf', 4, 100], ['extra', 4, 8192]] as const
const K = 17

/** Join parts and share equal corners. MeshKit does the same through string keys, which is too slow for this many. */
export function weld(bits: Bit[]) {
  let total = 0, size = 1024
  for (const b of bits) total += b.n
  while (size < total * 2) size *= 2
  // Column by column over everything, then one pass to look for twins.
  const vals = new Float32Array(total * K), keys = new Int32Array(total * K), index = new Uint32Array(total), first = new Uint32Array(total), table = new Int32Array(size).fill(-1)
  let row = 0
  for (const b of bits) {
    let col = row * K
    for (const [name, w, q] of PARTS) {
      const from = b[name], n = b.n
      for (let c = 0; c < w; c++) for (let i = 0, j = col + c, f = c; i < n; i++, j += K, f += w) { const v = from[f]; vals[j] = v; keys[j] = Math.round(v * q) }
      col += w
    }
    row += b.n
  }
  let used = 0
  for (let i = 0; i < total; i++) {
    const o = i * K
    let h = 0x811c9dc5
    for (let c = 0; c < K; c++) { h = Math.imul(h ^ keys[o + c], 0x01000193); h ^= h >>> 15 }
    let slot = (h >>> 0) & (size - 1), hit = table[slot]
    for (; hit >= 0; slot = (slot + 1) & (size - 1), hit = table[slot]) { const e = first[hit] * K; let c = 0; while (c < K && keys[e + c] === keys[o + c]) c++; if (c === K) break }
    if (hit < 0) { hit = table[slot] = used; first[used++] = i }
    index[i] = hit
  }
  const g = new THREE.BufferGeometry()
  let col = 0
  for (const [j, [, w]] of PARTS.entries()) {
    const out = new Float32Array(used * w)
    for (let i = 0; i < used; i++) for (let c = 0, e = first[i] * K + col; c < w; c++) out[i * w + c] = vals[e + c]
    g.setAttribute(['position', 'normal', 'color', 'surf', 'extra'][j], new THREE.BufferAttribute(out, w)); col += w
  }
  g.setIndex(new THREE.BufferAttribute(used < 65536 ? new Uint16Array(index) : index, 1))
  g.computeBoundingBox(); g.computeBoundingSphere()
  return g
}

// Evenly spread directions; each corner uses the ones on its own side.
const DIRS = Float32Array.from({ length: 28 * 3 }, (_, k) => { const i = Math.floor(k / 3), y = 1 - (2 * i + 1) / 28, r = Math.sqrt(1 - y * y), a = i * 2.39996; return k % 3 === 1 ? y : (k % 3 ? Math.sin(a) : Math.cos(a)) * r })
const REACH = 0.5

/** How much sky each corner sees past its own object and the ground, into extra.z. Gives slats, hoods and recesses their depth. */
export function occlude(g: THREE.BufferGeometry) {
  const P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array, E = g.attributes.extra.array as Float32Array, I = g.index!.array
  const bb = g.boundingBox!, size = bb.getSize(new THREE.Vector3())
  const cell = Math.max(0.022, Math.cbrt((size.x * size.y * size.z) / 5e5)), o = [bb.min.x - cell, bb.min.y - cell, bb.min.z - cell]
  const nx = Math.ceil(size.x / cell) + 3, ny = Math.ceil(size.y / cell) + 3, nz = Math.ceil(size.z / cell) + 3, grid = new Uint8Array(nx * ny * nz)
  const far = (a: number, b: number) => Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2])
  for (let t = 0; t < I.length; t += 3) {
    let a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3
    // Walk along the two shortest sides, so long thin triangles stay cheap.
    const ab = far(a, b), bc = far(b, c), ca = far(c, a)
    if (ab >= bc && ab >= ca) [a, c] = [c, a]; else if (ca > bc) [a, b] = [b, a]
    const nu = Math.ceil(far(a, b) / cell) + 1, nv = Math.ceil(far(a, c) / cell) + 1
    const x0 = (P[a] - o[0]) / cell, y0 = (P[a + 1] - o[1]) / cell, z0 = (P[a + 2] - o[2]) / cell
    const ux = (P[b] - P[a]) / cell, uy = (P[b + 1] - P[a + 1]) / cell, uz = (P[b + 2] - P[a + 2]) / cell, vx = (P[c] - P[a]) / cell, vy = (P[c + 1] - P[a + 1]) / cell, vz = (P[c + 2] - P[a + 2]) / cell
    for (let u = 0; u <= nu; u++) for (let v = 0, s = u / nu; v <= nv; v++) { const w = (v / nv) * (1 - s); grid[((x0 + ux * s + vx * w) | 0) + nx * (((y0 + uy * s + vy * w) | 0) + ny * ((z0 + uz * s + vz * w) | 0))] = 1 }
  }
  for (let i = 0; i < P.length / 3; i++) {
    const p = i * 3, X = P[p] + N[p] * cell * 1.4, Y = P[p + 1] + N[p + 1] * cell * 1.4, Z = P[p + 2] + N[p + 2] * cell * 1.4
    let sum = 0, shut = 0
    for (let q = 0; q < DIRS.length; q += 3) {
      const dx = DIRS[q], dy = DIRS[q + 1], dz = DIRS[q + 2], w = dx * N[p] + dy * N[p + 1] + dz * N[p + 2]
      if (w < 0.12) continue
      sum += w
      for (let t = cell, step = cell; t < REACH; step *= 1.08, t += step) {
        const y = Y + dy * t
        if (y < 0) { shut += w * (1 - t / REACH) * 0.6; break }
        const gx = ((X + dx * t - o[0]) / cell) | 0, gy = ((y - o[1]) / cell) | 0, gz = ((Z + dz * t - o[2]) / cell) | 0
        if (gx < 0 || gy < 0 || gz < 0 || gx >= nx || gy >= ny || gz >= nz) { if (dy > 0) break; continue }
        if (grid[gx + nx * (gy + ny * gz)]) { shut += w * (1 - (t / REACH) * 0.7); break }
      }
    }
    E[i * 4 + 2] = sum ? 1 - 0.84 * (shut / sum) : 1
  }
  return g
}
