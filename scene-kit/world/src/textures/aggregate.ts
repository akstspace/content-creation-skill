/**
 * Seamless crushed-stone microdetail, independent of the metre-scale paving photos.
 * Each texel covers one mm. Chips in the binder share a mineral tint, but their
 * exposed tops polish differently to the cavities and loose grit around them.
 * RG = tangent slopes, B = relative albedo, A = polish. All channels are linear.
 */
export function aggregate(size = 512) {
  let seed = 17393
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const wrap = (x: number) => (x + size) % size
  const idx = (x: number, y: number) => wrap(y) * size + wrap(x)
  const height = new Float32Array(size * size)
  const data = new Uint8ClampedArray(size * size * 4)
  for (let i = 0; i < height.length; i++) {
    height[i] = rand() * .32
    data[4 * i + 2] = 58 + 85 * rand()
    data[4 * i + 3] = 20 + 48 * rand()
  }
  for (let i = 0; i < size * size / 12; i++) {
    const x = Math.floor(rand() * size), y = Math.floor(rand() * size)
    const r = .8 + 5 * rand() ** 3, slim = 1 + rand(), a = rand() * Math.PI
    const cs = Math.cos(a), sn = Math.sin(a), top = .35 + .18 * r + .3 * rand()
    const grey = 78 + 170 * rand(), polish = 65 + 175 * rand(), bound = Math.ceil(r)
    for (let j = -bound; j <= bound; j++) for (let k = -bound; k <= bound; k++) {
      const u = (cs * k - sn * j) / r, v = (sn * k + cs * j) * slim / r
      const d = u * u + v * v + .14 * rand()
      if (d >= 1) continue
      const at = idx(x + k, y + j), h = top * Math.min(1 - d * .26, (1 - d) * 2) + .11 * rand()
      if (h < height[at]) continue
      height[at] = h
      data[at * 4 + 2] = grey * (.85 + .21 * rand())
      data[at * 4 + 3] = polish * (1 - .6 * d)
    }
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const o = idx(x, y) * 4
    data[o] = 127.5 + 70 * (height[idx(x - 1, y)] - height[idx(x + 1, y)])
    data[o + 1] = 127.5 + 70 * (height[idx(x, y - 1)] - height[idx(x, y + 1)])
  }
  return new Uint8Array(data.buffer)
}
