// A road centreline in local metres. Trim the straights at a corner and
// insert a tangent circular arc. Sample by travelled distance, independently
// of the camera and frame rate. Positive offsets are to the driver's right.
export function route(points) {
  if (!Array.isArray(points) || points.length < 2) throw new Error('A route needs two or more [d,s,radius] points')
  const nodes = points.map(([d,s,r = 0]) => {
    if (![d,s,r].every(Number.isFinite) || r < 0) throw new Error('Route coordinates and nonnegative radius must be in metres')
    return { d,s,r }
  })
  const parts = []
  let length = 0, last = nodes[0]
  const add = (distance, heading, bend) => {
    parts.push({ start: length, d: last.d, s: last.s, heading, bend })
    length += distance
  }
  for (let i=1; i<nodes.length; i++) {
    const a=nodes[i-1], b=nodes[i], c=nodes[i+1]
    const h = Math.atan2(b.s-a.s, b.d-a.d)
    if (b.d === a.d && b.s === a.s) throw new Error('Repeated route point')
    const next = c ? Math.atan2(c.s-b.s, c.d-b.d) : h
    const delta = Math.atan2(Math.sin(next-h), Math.cos(next-h))
    const trim = b.r * Math.tan(Math.abs(delta)/2)
    const straight = (b.d-last.d)*Math.cos(h) + (b.s-last.s)*Math.sin(h) - trim
    if (!(straight > 0)) throw new Error('Route corner radii overlap')
    add(straight,h,0)
    if (trim > 1e-8) {
      last = { d:b.d-trim*Math.cos(h), s:b.s-trim*Math.sin(h) }
      add(Math.abs(delta)*b.r, h, Math.sign(delta)/b.r)
    }
    last = { d:b.d+trim*Math.cos(next), s:b.s+trim*Math.sin(next) }
  }
  return {
    length,
    at(metres, offset=0) {
      if (![metres, offset].every(Number.isFinite)) throw new Error('Invalid distance on route')
      const q = parts.findLast(p => p.start <= metres) ?? parts[0]
      const along = metres - q.start, a = q.heading + along*q.bend
      const d = q.d + (q.bend ? (Math.sin(a)-Math.sin(q.heading))/q.bend : along*Math.cos(a))
      const s = q.s + (q.bend ? (Math.cos(q.heading)-Math.cos(a))/q.bend : along*Math.sin(a))
      return { d:d-offset*Math.sin(a), s:s+offset*Math.cos(a), turn:a*180/Math.PI }
    },
  }
}
