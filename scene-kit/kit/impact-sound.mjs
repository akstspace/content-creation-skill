// Short, seeded Foley transients. The resonances are inharmonic modes of a
// struck object; use a different noise stream for each recorded contact.
export function impactSound({material,seed,chip=false},rate) {
  const glass = material === 'glass' || material === 'ceramic', metal = material === 'metal'
  const soft = ['cloth','organic','rubber'].includes(material)
  const length = chip ? .18 : glass ? .78 : metal ? .48 : .28
  const out = new Float32Array(Math.round(length*rate))
  let state = seed | 0
  const random = () => (state = (Math.imul(state,1664525)+1013904223)>>>0)/4294967296
  const strikes = chip ? 2 : glass ? 23 : metal ? 4 : 3
  for (let j=0;j<strikes;j++) {
    const offset = j ? Math.round((.009+random()**2*length*.64)*rate) : 0
    const gain = j ? (.09+.25*random()) * (1-offset/out.length) : 1
    const base = (glass ? (j || chip ? 920+random()*3430 : 510) : metal ? 146 : soft ? 64 : material === 'wood' ? 204 : 127) * (.8+.38*random())
    const phase = 2*Math.PI*base/rate
    const decay = chip ? 36 : glass ? 17+random()*18 : metal ? 15 : 45
    let smooth = 0
    for (let i=1;i<out.length-offset-1;i++) {
      const t = i/rate, x = i*phase, hiss = 2*random()-1
      smooth += (hiss-smooth)*(soft ? .043 : glass ? .86 : .26)
      const ring = Math.sin(x) + .58*Math.sin(x*1.714) + .33*Math.sin(x*2.83)
      const transient = 1.15*smooth*Math.exp(-t*(glass ? 52 : 80))
      const thud = j || chip ? 0 : .57*Math.sin(440*t+4*(1-Math.exp(-94*t)))*Math.exp(-t*29)
      out[offset+i] += gain*Math.min(1,t*2800)*(thud+transient+ring*(soft ? .13 : .34)*Math.exp(-t*decay))
    }
  }
  for(let i=1;i<out.length-1;i++) out[i]=Math.tanh(out[i])*Math.min(1,(out.length-i)/(.015*rate))
  return out
}
