/** Web-Mercator based local frame: x = east, z = south, metres. North is -z. */
export const DEG = Math.PI / 180
const EARTH = 40075016.686

export const mercX = (lon: number) => (lon + 180) / 360
export const mercY = (lat: number) => (1 - Math.asinh(Math.tan(lat * DEG)) / Math.PI) / 2
export const unmercX = (x: number) => x * 360 - 180
export const unmercY = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / DEG

export interface LatLon { lat: number; lon: number }

/** Chunks are z16 slippy tiles, cut out of z14 vector tiles. */
export const CHUNK_Z = 16
export const TILE_Z = 14

export class Frame {
  readonly ox: number
  readonly oy: number
  /** metres per whole mercator world at the origin latitude */
  readonly scale: number
  constructor(readonly origin: LatLon) {
    this.ox = mercX(origin.lon)
    this.oy = mercY(origin.lat)
    this.scale = EARTH * Math.cos(origin.lat * DEG)
  }
  get chunkSize() { return this.scale / 2 ** CHUNK_Z }
  toLocal(p: LatLon) {
    return { x: (mercX(p.lon) - this.ox) * this.scale, z: (mercY(p.lat) - this.oy) * this.scale }
  }
  toGeo(x: number, z: number): LatLon {
    return { lat: unmercY(this.oy + z / this.scale), lon: unmercX(this.ox + x / this.scale) }
  }
  /** Local position of the north-west corner of a slippy tile. */
  tileOrigin(z: number, tx: number, ty: number) {
    const n = 2 ** z
    return { x: (tx / n - this.ox) * this.scale, z: (ty / n - this.oy) * this.scale }
  }
  chunkAt(x: number, z: number) {
    const n = 2 ** CHUNK_Z
    return { cx: Math.floor((this.ox + x / this.scale) * n), cy: Math.floor((this.oy + z / this.scale) * n) }
  }
}

export function haversine(a: LatLon, b: LatLon) {
  const dLat = (b.lat - a.lat) * DEG, dLon = (b.lon - a.lon) * DEG
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * DEG) * Math.cos(b.lat * DEG) * Math.sin(dLon / 2) ** 2
  return 2 * 6371008.8 * Math.asin(Math.min(1, Math.sqrt(s)))
}

/** Wrap an angle to (-pi, pi]. */
export const wrapPi = (a: number) => {
  a = (a + Math.PI) % (2 * Math.PI)
  return a <= 0 ? a + Math.PI : a - Math.PI
}

/** Rough boxes for countries that drive on the left; only decides which side of the road to keep to. */
export function drivesOnLeft({ lat, lon }: LatLon) {
  const boxes = [
    [49.8, 61, -10.7, 1.8],      // UK, Ireland
    [5.5, 30, 68, 89.5],         // India, Sri Lanka, Nepal
    [24, 37, 61, 75],            // Pakistan
    [20.5, 26.7, 88, 92.7],      // Bangladesh
    [24, 45.7, 128.5, 146],      // Japan
    [-48, -10, 112, 179],        // Australia, New Zealand
    [-11, 20.5, 95, 141],        // Thailand to Indonesia
    [-35, 5, 25, 42],            // East and southern Africa
    [-35, -17, 11, 25],
  ]
  return boxes.some(([s, n, w, e]) => lat > s && lat < n && lon > w && lon < e)
}
