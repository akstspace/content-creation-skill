// Dry contact at the exposed surface. Effective bulk density is separate: a
// glazed cabin encloses air, seats and a frame; a pot includes the wet soil.
const surface = (material, friction, restitution) => ({ material, friction, restitution })
const steel = surface('metal', .44, .19)
const sheet = surface('metal', .37, .1)
const wood = surface('wood', .56, .22)
const stone = surface('stone', .71, .12)
const plastic = surface('plastic', .38, .23)
const glass = surface('glass', .32, .25)
const cloth = surface('cloth', .63, .05)
const leaves = surface('organic', .68, .045)
const tyre = surface('rubber', .87, .13) // wheel, suspension and tyre together
const surfaces = {
  metal: steel, wood, stone, plastic, glass, cloth, ceramic: surface('ceramic', .52, .16),
  rubber: surface('rubber', .87, .33), organic: surface('organic', .62, .025),
}

function volume(p) {
  if (p.volume != null) return p.volume // convex fragments and map colliders
  if (p.size) return p.size[0] * p.size[1] * p.size[2]
  if (p.type === 'floor') return 1
  if (p.type === 'hull') {
    // A raw hull without a measured volume can still use its local bounds.
    let result = 1
    for (let axis = 0; axis < 3; axis++) {
      let low = Infinity, high = -Infinity
      for (let i = axis; i < p.vertices.length; i += 3) {
        low = Math.min(low, p.vertices[i]); high = Math.max(high, p.vertices[i])
      }
      result *= high - low
    }
    return result
  }
  const { radius: r, height = 0 } = p
  return Math.PI * r ** 2 * (height + (p.type === 'cylinder' ? 0 : 4 * r / 3))
}

// Layouts follow physics-shapes.mjs. Densities are relative within a layout;
// an omitted surface inherits the whole-body profile. For oversized envelopes
// (e.g. a crown or parasol), limit is a multiple of the first, solid part's
// volume. Both the estimate and its limit scale with the cube of the instance.
const part = (role, density = 1, surface, limit = Infinity) => ({ role, density, surface, limit })
const repeat = (count, ...members) => Array(count).fill(members).flat()
const wheel = part('wheel', 1.55, tyre)
const pane = part('pane', 1, glass)
const post = part('post', 1, steel)
const leg = part('leg', 1, steel)
const arm = part('arm', .72, steel)
const sign = part('sign', .24, sheet)
const roof = part('roof', .3, sheet)
const shade = part('canopy', .07, cloth, .1)
const seat = part('seat', 1, wood)
const back = part('backrest', .75, wood)

function vehicle(id, parts) {
  const firstWheel = parts.findIndex(p => p.type === 'cylinder')
  if (firstWheel === 0) {
    if (parts[2].type === 'cylinder') {
      const pedal = id === 'rickshaw-in'
      return [...repeat(3, wheel), part('frame', 1, steel), part('chassis', 1, sheet),
        part('backrest', .28, cloth), pedal ? post : part('windscreen', .26, glass), part('canopy', .07, cloth)]
    }
    // On a cycle the disc encloses mostly spokes. The cargo box and basket
    // likewise cover the space available for a load on an empty vehicle.
    const bike = id.startsWith('bike-')
    const layout = [...repeat(2, part('wheel', bike ? .46 : .97, tyre)), part('frame', 1, steel),
      part('fork', .77, steel), part('handlebar', .72, tyre), part('saddle', .33, cloth)]
    if (!bike) layout.push(part('fairing', .56, plastic))
    if (id === 'bike-cargo') layout.push(part('cargo-box', .06, wood))
    if (id === 'bike-share') layout.push(part('basket', .1, steel))
    return layout
  }

  const layout = [part('chassis', 1, sheet)]
  if (firstWheel === 9) {
    // The steeper of the two aft sections is the back glass: on a saloon
    // it's followed by a boot lid; on an estate it's preceded by the roof.
    const boot = Math.abs(parts[7].rotation[0]) > Math.abs(parts[8].rotation[0])
    const top = part('roof', .47, sheet), rear = part('rear-window', .39, glass)
    layout.push(part('bodywork', .56, sheet), part('cabin', .26, glass), part('bonnet', .63, sheet),
      part('windscreen', .39, glass), top, top, boot ? rear : top, boot ? part('boot', .5, sheet) : rear)
  } else {
    if (firstWheel === 6) layout.push(part('bodywork', .63, sheet), ...repeat(2, part('sideboard', .45, sheet)), part('tailgate', .52, sheet))
    const van = id === 'van' || id === 'delivery-us'
    const coach = id.includes('bus-') || id === 'dolmus-tr' || id === 'sprinter-ae'
    layout.push(part('cabin', coach || van ? .17 : .25, van ? sheet : glass))
  }
  layout.push(...repeat(4, wheel))
  if (id === 'truck-box') layout.push(part('cargo-box', .13, sheet))
  if (id === 'songthaew-th') layout.push(part('canopy', .14, sheet))
  if (id.startsWith('taxi-') && id !== 'taxi-gb') layout.push(part('sign', .61, plastic))
  return layout
}

function boat(id) {
  const hull = part('hull'), cabin = part('cabin', .19), glazing = part('cabin', .19, glass)
  const mast = part('mast', 1.5, steel), outboard = part('engine', 1.35, sheet)
  const rails = repeat(2, part('rail', .6))
  if (id === 'boat-house') return [hull, cabin, roof, part('chimney', .7, sheet)]
  const layout = [hull, part('bow'), part('stern')]
  switch (id) {
    case 'boat-sloop': return [...layout, ...rails, part('console', .55, plastic), mast]
    case 'boat-canal': return [...layout, glazing, mast]
    case 'boat-row': return [...layout, ...rails, ...repeat(3, seat), part('transom'), part('stem')]
    case 'boat-gondola': return [...layout, ...rails, seat, part('prow', 1.3, steel)]
    case 'boat-dinghy': return [...layout, ...rails, outboard]
    case 'boat-narrow': return [...layout, cabin, part('chimney', .7, sheet)]
    case 'boat-barge': return [...layout, part('hold', .34), cabin, glazing]
    case 'boat-vaporetto': return [...layout, glazing, glazing, part('bridge', .17, glass)]
    case 'boat-topo': return [...layout, ...rails, cabin]
    case 'boat-caique': case 'boat-fishing': return [...layout, ...rails, cabin, mast]
    case 'boat-yacht': return [...layout, cabin, mast, part('boom', .38, sheet)]
    case 'boat-bateau': return [...layout, glazing, part('bridge', .17, glass)]
    case 'boat-dhow': return [...layout, cabin, part('mast', 1.6, wood), part('yard', 1.3, wood)]
    case 'boat-yakata': return [...layout, cabin]
    case 'boat-kettuvallam': return [...layout, part('cabin', .14, wood)]
    default: { // open boats with four canopy supports
      layout.push(shade, ...repeat(4, part('post', 1.7, wood)))
      if (id === 'boat-longtail') layout.push(outboard, part('shaft', 1.3, steel), part('stem'))
      if (id === 'boat-trajinera') layout.push(part('arch', .27, wood))
      return layout
    }
  }
}

function tree(id) {
  if (id === 'saguaro') return [part('trunk'), ...repeat(3, part('branch'))]
  // The upper proxy also contains the continuing stem and major branches.
  const palm = id.startsWith('palm')
  const ratio = palm ? .14 : ['poplar', 'pine', 'banana', 'bamboo'].includes(id) ? .34 : .68
  // Bamboo's lower cylinder already encloses a loose cluster of stems.
  const density = id === 'bamboo' ? .09 : palm ? .035 : .022
  return [part('trunk'), part('crown', density, leaves, ratio)]
}

function plant(id, count) {
  const pot = part(id.startsWith('box-') || id === 'planter' ? 'planter' : 'pot')
  if (count === 2) return [pot, part('foliage', id === 'pot-cypress' ? .05 : .014, leaves, .13)]
  const layout = [pot, part('stem', .67, wood), part('foliage', .007, leaves, .09)]
  if (id === 'pots-olive') layout.push(pot, pot)
  return layout
}

function animal(id, count) {
  const body = [part('torso'), part('head', .61, undefined, .32)]
  if (['duck', 'swan', 'cormorant', 'pelican'].includes(id)) return [...body, part('belly', .43)]
  return [...body, ...repeat(count - 2, part('legs', .64, undefined, .16))]
}

function seating(id) {
  const foot = part('base', 2, steel), rest = part('armrest', .76, steel)
  switch (id) {
    case 'bench-slat': case 'bench-iron': case 'bench-paris': case 'bench-painted': {
      const support = id === 'bench-painted' ? part('leg', .62, wood) : part('leg', id === 'bench-iron' ? 2.8 : 1.5, steel)
      const layout = [seat, back, support, support]
      if (id === 'bench-slat' || id === 'bench-iron') layout.push(rest, rest)
      return layout
    }
    case 'bench-modular': return [seat, back, part('rail', 2, steel), ...repeat(3, part('leg', 2.4, steel), rest)]
    case 'bench-stone': return [part('seat'), ...repeat(3, part('leg'))]
    case 'bench-tiled': return [part('seat'), part('backrest')]
    case 'armchair': case 'chair-monobloc': case 'chair-plastic':
      return [part('seat'), part('backrest', .68), ...repeat(4, id === 'armchair' ? part('leg', 2.6, wood) : part('leg', 1.8)), ...repeat(2, part('armrest', .61))]
    case 'chair-bolero': return [part('base'), seat, back, post, post, shade]
    case 'table-garden': case 'cafe-set': case 'cafe-parasol': {
      // One cylinder stands in for all four legs under each chair.
      const umbrella = id === 'cafe-parasol'
      const layout = [umbrella ? part('base', 4, steel) : foot, post, part('tabletop', .87, wood),
        ...repeat(umbrella ? 4 : 2, part('legs', .15, steel), seat, back)]
      if (umbrella) layout.push(post, ...repeat(2, part('canopy', .005, cloth)))
      return layout
    }
    case 'table-stools': return [part('tabletop'), leg, leg, ...repeat(4, part('stool', .35))]
    case 'tea-stools': return [part('tabletop'), part('base', .62), ...repeat(4, part('stool', .34, wood))]
  }
}

function lights(id) {
  const lamp = part('lamp', .094, glass, .22)
  switch (id) {
    case 'lamp-classic': case 'lamp-lantern': case 'lamp-fernandina': return [part('base'), part('post'), lamp]
    case 'lamp-lantern-low': case 'lamp-wall': return [post, arm, part('lamp', .047, glass)]
    case 'lamp-arm': case 'lamp-cobra': return [post, arm, part('lamp', .26, glass)]
    case 'lamp-bishop': return [post, arm, lamp]
    case 'lamp-globe': case 'beacon-belisha': return [post, lamp]
    case 'lamp-paris': return [post, lamp, arm, lamp, lamp]
    case 'lamp-magnolia': return [post, part('lamp', .052, glass), lamp]
    case 'pole-wires': return [part('post'), ...repeat(2, part('crossarm', .46, wood))]
    case 'stop-pole': return [post, part('timetable', .13, glass), sign]
    case 'sign-traffic': case 'sign-street': return [post, sign]
    case 'mirror-traffic': return [post, part('mirror', .085, glass)]
    case 'flags-nobori': return repeat(2, part('base', 1, plastic), part('post', .57, steel), part('flag', .012, cloth))
    case 'lanterns-red': return [post, arm, ...repeat(2, part('lantern', .011, cloth))]
    case 'papel-picado': return repeat(3, part('banner'))
  }
  if (id.startsWith('signal-')) {
    const signal = part('signal', .058, plastic, .45)
    if (id === 'signal-us') return [post, arm, signal, signal, signal]
    if (id === 'signal-jp') return [post, arm, signal]
    return [post, signal]
  }
}

function shelters(id) {
  switch (id) {
    case 'stop-shelter': return [pane, pane, pane, roof, sign, seat, ...repeat(3, part('leg', 4, steel))]
    case 'stop-cabin': return [part('base', 2, stone), pane, ...repeat(2, pane, pane, part('seat', .56, steel), part('vent', .45, sheet)), roof, sign]
    case 'board-notice': return [post, post, part('pane', .072, glass), part('roof', .022, sheet)]
    case 'shed-scaffold': return [...repeat(4, post), ...repeat(2, part('rail', .75)), part('deck', .054, wood), part('wall', .1, wood)]
    case 'metro-entrance': return [part('stairs', 1, stone), ...repeat(3, part('wall', .44)), post, post, sign]
    case 'charger-ebike': return [post, post, part('cabinet', .44, sheet), part('roof', .042, sheet)]
    case 'news-kiosk': return [part('kiosk'), shade, part('roof', .33)]
    case 'kiosk-periptero': return [part('kiosk'), shade, ...repeat(2, part('display', .56))]
    case 'booth-lottery': case 'phonebox-gb': return [part('booth'), roof]
    case 'fruit-stall': case 'stall-chai': case 'stall-tacos': case 'pots-water': case 'cart-simit': {
      const layout = [part(id === 'pots-water' ? 'pots' : 'counter'), id === 'cart-simit' ? roof : shade, ...repeat(4, part('post', 2.7, steel))]
      if (id === 'cart-simit') layout.push(...repeat(2, part('wheel', 3, tyre), leg))
      if (id === 'stall-chai') layout.push(part('bench', .48, wood))
      if (id === 'stall-tacos') layout.push(...repeat(3, part('stool', .65, plastic)))
      return layout
    }
    case 'tray-lottery': case 'street-food': case 'stall-coco': case 'cart-thela': {
      const layout = [part('counter'), part('post', 1.8, steel), part('canopy', .032, cloth, .095)]
      if (id === 'tray-lottery') layout.push(leg, leg, part('stool', .51, plastic))
      else layout.push(...repeat(4, wheel))
      if (id === 'street-food') layout.push(...repeat(2, part('stool', .48, plastic)))
      return layout
    }
  }
}

function street(id, count) {
  const layout = seating(id) ?? lights(id) ?? shelters(id)
  if (layout) return layout
  const bin = part('bin'), lid = part('lid', .58), cap = part('cap', .67), base = part('base')
  switch (id) {
    case 'planter': case 'pots-olive': case 'pot-plant': return plant(id, count)
    case 'bin-round': return [bin, part('lid', .47, sheet)]
    case 'bin-wheelie': return [bin, lid, ...repeat(2, part('wheel', 6, tyre))]
    case 'bin-bag': return [post, part('bag', .025, surface('plastic', .48, .035)), part('bracket', 1.6, steel)]
    case 'bin-post': return [post, part('bin', .12)]
    case 'bin-litter': return [bin, lid]
    case 'bin-dual': return [bin, bin, roof]
    case 'bin-grit': return [bin, part('lid', .064)]
    case 'pillar-container': return [base, part('chute', .24)]
    case 'container-glass': return repeat(2, bin, part('dome', .22), part('chute', .56))
    case 'postbox-gb': case 'postbox-in': return [part('pillar'), cap]
    case 'postbox-es': return [base, part('mailbox', .52)]
    case 'mailbox-villa': return [part('post'), part('mailbox', .22, sheet)]
    case 'phone-orelhao': return [post, part('hood', .036)]
    case 'hydrant-us': case 'hydrant-eu': case 'hydrant-worn': return repeat(count / 3, base, part('barrel'), part('nozzle', .69))
    case 'morris-column': return [part('column'), cap, part('dome', .31)]
    case 'vending-jp': return [part('cabinet'), part('bin', .32)]
    case 'bollard-amsterdam': case 'bollard-cannon': return [part('bollard'), cap]
    case 'rack-bike': return repeat(4, post, post, part('rail', .82))
    case 'dock-bike': return [part('terminal', .49), ...repeat(4, part('dock'))]
    case 'crates': return repeat(count, part('crate'))
    case 'news-boxes': return repeat(3, post, part('box', .34))
    case 'cabinet': return [part('base', 2.5, stone), part('cabinet')]
    case 'barrier-police': return [part('foot', 1, tyre), part('foot', 1, tyre), part('rail', .41)]
    case 'cones-bar': return [part('rail', .21, plastic), ...repeat(3, base, part('cone', .13, plastic), part('tip', .095, plastic))]
    case 'steam-stack': return [part('base', 1, tyre), part('stack', .12)]
    case 'parking-meter': return [post, part('meter', .35, sheet)]
    case 'milestone': case 'mushroom-anwb': return [base, part('marker')]
    case 'fountain-wallace': return [base, ...repeat(4, part('column')), part('dome', .44)]
    case 'fountain-nasone': return [part('column'), part('spout')]
    case 'fountain-water': return [part('wall'), part('basin', .67)]
    case 'shrine-small': return [base, part('shrine', .48), part('roof', .27), part('finial', .5)]
    case 'shrine-gr': return [base, part('shrine', .42), part('dome', .34)]
    case 'cat-house': return [part('walls'), part('roof', .53)]
    case 'bags-kerb': return [part('bag'), part('bag'), part('box', .54, wood)]
    case 'bags-dumped': return repeat(count, part('bag'))
    case 'heap-corner': return [part('rubbish'), part('rubbish', .76)]
    case 'litter-loose': return [part('can'), part('wrapper', .29, plastic)]
    case 'heap-sand': return repeat(count, part('sand', 1, surface('stone', .78, .015)))
    case 'car-covered': return [part('chassis', 1, cloth), part('cabin', .23, cloth)]
    case 'barrier-concrete': return [base, part('slope'), part('wall')]
    case 'wine-bottles': return repeat(4, part('bottle'), part('neck', .8))
    case 'trash-can-metal': return repeat(2, bin, part('lid', 1.53))
  }
  if (id.startsWith('postbox-')) return [...repeat(count - 1, post), part('mailbox', .19)]
}

// Project the collider onto the vertical axis (including tilted struts and
// pitched slabs). Use the support interval in local space so a survey offset
// or a miniature scale cannot turn a footing into a spire.
function vertical(p) {
  const [x, y, z, w] = p.rotation ?? [0, 0, 0, 1]
  const a = 2 * (x*y + z*w), b = 1 - 2 * (x*x + z*z), c = 2 * (y*z - x*w)
  const span = p.size ? Math.abs(a) * p.size[0] + Math.abs(b) * p.size[1] + Math.abs(c) * p.size[2]
    : Math.abs(b) * (p.height ?? 0) + 2 * p.radius * (p.type === 'cylinder' ? Math.hypot(a, c) : 1)
  return [p.center[1] - span / 2, p.center[1] + span / 2]
}

function landmark(id, parts) {
  const bounds = parts.map(vertical), bottom = Math.min(...bounds.map(b => b[0]))
  const height = Math.max(...bounds.map(b => b[1])) - bottom
  const foundation = part('foundation', 1.35, stone), spire = part('spire', .34, sheet)
  return parts.map((p, i) => {
    const low = (bounds[i][0] - bottom) / height, high = (bounds[i][1] - bottom) / height
    const grounded = low < 1e-8
    switch (id) {
      case 'louvre-pyramid': return i === 0 ? foundation : i === 1 ? part('entrance', .55, steel) : pane
      case 'statue-of-liberty': return i < 4 ? part('pedestal', 1, stone) : part(i === 7 ? 'torch' : 'statue', .11, sheet)
      case 'golden-gate-bridge': case 'tower-bridge': {
        const golden = id === 'golden-gate-bridge'
        if (!i) return part('deck', golden ? .13 : .57, steel)
        if (grounded) return foundation
        if (golden) return part((i - 1) % 7 <= 2 ? 'tower' : 'brace', .45, steel)
        return (i - 1) % 7 === 6 ? part('walkway', .26, steel) : part('tower', .62, stone)
      }
      case 'eiffel-tower': return i < 4 ? foundation : i < 8 ? part('leg') : i === 13 ? spire : part('tower', .58)
      case 'london-eye':
        if (i < 2) return foundation
        if (i < 4) return part('strut', 2.6)
        if (i === 4) return part('axle', 3)
        return i === 5 ? part('spoke') : part('rim', .64)
      case 'atomium': return !i ? foundation : p.type === 'ball' ? part('sphere', .29) : part('strut')
      case 'space-needle': if (i >= 12) return i === 17 ? spire : part('deck', .24, glass); break
      case 'burj-khalifa': if (i === 4) return spire; break
      case 'the-shard': case 'gran-torre-santiago': return part('facade', 1, glass)
      case 'taipei-101': return i >= 16 ? spire : i >= 6 ? part('ledge', .19, steel) : part('facade', 1, glass)
      case 'petronas-twin-towers': return !i ? part('walkway', .4, steel) : (i - 1) % 8 === 6 ? spire : part('facade', 1, glass)
      case 'marina-bay-sands': return i < 3 ? part('deck', .3, stone) : part('facade', 1, glass)
      case 'brasilia-cathedral': return !i ? foundation : i < 8 ? part('pane', .18, glass) : part('strut')
      case 'victory-column': if (i >= 12) return part('statue', .41, sheet); break
      case 'temple-of-heaven': if (i < 2) return foundation; break
      case 'golden-pavilion': return i % 2 ? part('roof', .38, sheet) : part('hall')
      case 'itsukushima-gate': return i < 6 ? part('post') : i === 9 ? part('roof', .24) : part('beam')
      case 'osaka-castle': case 'himeji-castle': case 'toji-pagoda': {
        if (grounded || (id === 'osaka-castle' && i === 1)) return foundation
        if (p.type === 'cylinder') return spire
        return p.size[1] < (.12 - 1e-8) * p.size[0] ? part('roof', .32, surfaces.ceramic) : part('hall', .38, wood)
      }
      case 'stonehenge': return part('stone')
      case 'great-wall': return part(i < 12 ? 'wall' : 'tower')
      case 'great-pyramid': case 'pyramid-of-khafre': case 'chichen-itza-pyramid': return part('tier')
      case 'colosseum': return part('arcade')
      case 'moai': return part(i ? 'head' : 'torso')
      case 'moai-row': return i ? part('statue') : foundation
    }
    if (p.type === 'ball' || p.type === 'capsule') return part('dome', .41)
    if (p.type === 'cylinder' && p.rotation) return part('strut')
    if (grounded && high < .16 - 1e-8) return foundation
    const width = p.size ? Math.max(p.size[0], p.size[2]) : 2 * p.radius
    if ((high - low) * height > 2 * width + 1e-8 * height) {
      if (low > .76 + 1e-8) return spire
      return part('column')
    }
    if (grounded) return part('base')
    return high > .9 + 1e-8 ? part('crown', .57) : part('tier', .83)
  })
}

function layout({ id = '', kind }, parts) {
  if (parts.length === 1) {
    if (kind === 'plant') return [part('foliage')]
    if (kind === 'street' || kind === 'model') {
      const role = { 'bin-mesh': 'bin', 'uplight-palm': 'lamp', 'utility-box': 'cabinet', 'crate-chest': 'crate',
        payphone: 'phone', 'garbage-bag': 'bag', 'bollard-steel': 'bollard', 'bollard-stone': 'bollard' }
      if (Object.hasOwn(role, id)) return [part(role[id])]
    }
    return
  }
  switch (kind) {
    case 'vehicle': return vehicle(id, parts)
    case 'boat': return boat(id)
    case 'tree': return tree(id.slice(5))
    case 'plant': return plant(id, parts.length)
    case 'animal': return animal(id, parts.length)
    case 'street': case 'model': return street(id, parts.length)
    case 'landmark': return landmark(id, parts)
  }
}

/** One independent dry contact per collider, in input order. The caller
 * distributes spec.mass in proportion to weight. Authored shapes bypass the
 * catalogue layout entirely, even when replacing a known asset's geometry.
 * A shape material selects its own surface; explicit body friction and
 * restitution always apply. Unlabelled custom shapes keep spec's defaults. */
export function materialParts(entry, parts, spec, options = {}) {
  if (!parts.length) return []
  const custom = options.shapes || spec.shapes || parts.some(p => p.role != null || p.material != null || p.weight != null)
  const members = entry && !custom ? layout(entry, parts) : undefined
  const base = volume(parts[0])
  return parts.map((p, i) => {
    const member = members?.[i]
    const contact = p.material ? surfaces[p.material] : options.material ? spec : member?.surface ?? spec
    const weight = volume(p) * (p.weight ?? member?.density ?? 1)
    return {
      role: p.role ?? member?.role ?? 'body', material: p.material ?? options.material ?? contact.material,
      weight: member ? Math.min(weight, base * member.limit) : weight,
      friction: options.friction ?? contact.friction, restitution: options.restitution ?? contact.restitution,
    }
  })
}
