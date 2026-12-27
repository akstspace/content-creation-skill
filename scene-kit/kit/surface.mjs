import { cloneFinish } from './paint.mjs'

// Resolve by the material of each primitive. A single asset can contain
// glass, painted wood, bare hardware and labels with their own UV maps.
const stone = new Set(['blocks','sandstone','carved','ashlar','rock','brick','slate','megalith','tracery',
  'granite','travertine','pyramid','rose','concrete','maya','plaster','figures','lattice'])
const timber = new Set(['table-garden','bench-painted','crate-chest'])
const lacquer = new Set(['lamp-lantern','lamp-lantern-low','utility-box','hydrant-worn','payphone','bench-modular'])
const wool = new Set(['alpaca','llama','sheep'])
const tiles = {
  'tex:flagstone':'masonry', 'tex:aged-lime':'masonry', 'tex:old-cedar':'timber', 'tex:oak-board':'timber',
  'tex:planks-worn':'timber', 'tex:marble':'polished', 'tex:metal-rusty':'alloy', 'tex:leather-brown':'hide',
  'tex:felt-wool':'cloth', 'tex:herringbone':'cloth', 'tex:fur':'fleece', 'tex:short-coat':'hair',
}

function animalPart(id, name) {
  if (/^eyes?/i.test(name) || (id === 'dog-husky' && /^Material\.00[23]$/.test(name)) || (id === 'stag' && name === 'Material.011')) return 'eye'
  if (/^Horns|^Hooves/i.test(name) || (id === 'pig' && name === 'Material')) return 'horn'
  if (/^(Muzzle|Nose|Pink)$/i.test(name) || (name === 'Black' && ['dog','fox'].includes(id)) ||
      (id === 'dog-husky' && name === 'Material.006') || (id === 'stag' && name === 'Material.010')) return 'nose'
  if (id === 'pig') return 'hide'
  if (wool.has(id) && !(id === 'sheep' && name === 'Black')) return 'fleece'
  return 'hair'
}

export function surfaceOf({ id, kind }, name = '', mesh = '') {
  if (kind === 'structure') return tiles[id]
  if (kind === 'animal') return /horn/i.test(mesh) ? 'horn' : animalPart(id, name)
  if (kind === 'landmark') {
    if (stone.has(name)) return 'masonry'
    if (name === 'dark') return 'recess'
    if (['marble','inlay','smooth','glazed','tiles'].includes(name)) return 'polished'
    if (['metal','gold','patina'].includes(name)) return 'alloy'
    if (name === 'glass') return 'glass'
    if (name === 'wood') return 'timber'
    return 'paint'
  }
  if (kind !== 'model') return undefined
  if (id === 'wine-bottles') return /_glass_/.test(name) ? 'bottle' : /_wine_/.test(name) ? 'glass' : 'label'
  if (/_glass$/.test(name)) return 'glass'
  if (/_bulb$/.test(name)) return 'bulb'
  // Some scans reuse one texture atlas across very different parts.
  if (id === 'pot-plant') {
    if (/_leaves$/.test(name)) return 'leaf'
    if (/_stem$/.test(mesh)) return 'timber'
    return /_pot$/.test(mesh) ? 'ceramic' : 'masonry'
  }
  if (id === 'car-covered' && /_wheel_/.test(mesh)) return 'rubber'
  if (id === 'hydrant-worn' && /_chain/.test(mesh)) return 'alloy'
  if (id === 'barrier-concrete') return 'masonry'
  if (id === 'armchair' || id === 'car-covered') return 'cloth'
  if (timber.has(id) || /_timber$/.test(name)) return 'timber'
  if (lacquer.has(id)) return 'paint'
  if (id === 'trash-can-metal') return 'alloy'
  return 'plastic'
}

// The glTF maps, vertex colours and later coats of paint remain the base.
// Response: contrast, slope, absorption and wet roughness. Scale: metres per
// broad patch, runoff channel, aggregate / lock of hair and pore, respectively.
function finish(response, scale, runoff, sheen = 0, lay = [1,1,1]) {
  return { response, scale, runoff, sheen, lay }
}
const finishes = {
  masonry: finish([.52,.17,.43,.32], [1.65,.095,.053,.006], .94),
  rock:    finish([.59,.23,.46,.39], [2.4,.15,.084,.009], .82),
  brick:   finish([.45,.17,.48,.36], [.78,.065,.027,.004], .87),
  plaster: finish([.38,.12,.41,.32], [1.15,.064,.023,.003], .74),
  relief:  finish([.29,.11,.32,.34], [.86,.053,.025,.004], .55),
  polished: finish([.18,.047,.16,.16], [1.45,.09,.029,.002], .35),
  ceramic: finish([.17,.052,.09,.15], [.39,.032,.018,.002], .29),
  recess:  finish([.13,.052,.14,.51], [.68,.07,.03,.003], 0),
  timber:  finish([.31,.11,.31,.25], [.64,.044,.019,.003], .64,0,[1,.22,1]),
  paint:   finish([.23,.068,.15,.2], [.58,.038,.023,.002], .53),
  alloy:   finish([.17,.075,.06,.19], [.48,.031,.026,.002], .58),
  gold:    finish([.09,.035,.01,.14], [.55,.024,.016,.0015], .19),
  patina:  finish([.39,.12,.22,.28], [1.16,.071,.036,.004], .92),
  cloth:   finish([.23,.11,.39,.52], [.28,.029,.009,.0016], .16,.11),
  rubber:  finish([.19,.08,.09,.29], [.24,.027,.013,.002], .27),
  plastic: finish([.16,.054,.07,.19], [.32,.027,.016,.0018], .32),
  leaf:    finish([.15,.063,.12,.21], [.13,.016,.008,.0015], 0,.035),
  hair:    finish([.24,.083,.32,.38], [.16,.026,.008,.0013], 0,.12,[1,1,.26]),
  fleece:  finish([.35,.13,.38,.51], [.19,.036,.021,.003], 0,.16),
  hide:    finish([.18,.092,.17,.34], [.13,.019,.009,.0018], 0,.024),
  nose:    finish([.11,.12,.09,.23], [.037,.009,.004,.001], 0),
  horn:    finish([.19,.1,.13,.31], [.12,.016,.011,.002], 0,0,[1,.4,1]),
  bottle:  finish([0,.017,0,.065], [.08,.015,.007,.0012], 0),
}

// The scale of the relief is independent of the authored UV repeat. Keep
// fine inlay, carved details, inscriptions and dark openings legible in snow.
const landmarkFinish = {
  brick:'brick', rock:'rock', megalith:'rock', pyramid:'rock', plaster:'plaster',
  carved:'relief', figures:'relief', tracery:'relief', lattice:'relief',
  tiles:'ceramic', glazed:'ceramic', gold:'gold', patina:'patina',
}

const detail = /* glsl */ `
  // The shared mipmapped noise has 8 broad cells and 128 fine ones per
  // repeat. Project across seams in bind metres, independent of atlas UVs.
  // Rotate the cuts so a long straight wall doesn't repeat a row of cells.
  vec3 skP = vKitRest;
  const mat2 skTurn = mat2(.866,.5,-.5,.866);
  vec2 skA = skTurn * (skP.xy + skP.z * vec2(.63,-.71));
  vec2 skB = (skP.zy + skP.x * vec2(-.76,.53)) * skTurn;
  vec4 skWeather = texture2D(uKitNoise, skA * (.125 / uKitScale.x) + uKitShift)
                 + texture2D(uKitNoise, skB * (.193 / uKitScale.x) + .37 + uKitShift.yx) - 1.;
  // Long rivulets on walls, irregular patches on horizontal ledges.
  vec2 skDrain = skTurn * skP.xz + skP.y * vec2(.081,-.107);
  vec4 skFlow = texture2D(uKitNoise, skDrain * (.125 / uKitScale.y) + .047 * skWeather.rg + uKitShift) - .5;
  vec3 skLay = skP * uKitLay;
  float skPixel = length(fwidth(skLay));
  float skClose = 1. - smoothstep(.3, 1.25, skPixel / uKitScale.z);
  float skFine = 1. - smoothstep(.25, 1., skPixel / uKitScale.w);
  vec2 skU = (skLay.xy + skLay.z * vec2(.72,.57)) * skTurn;
  vec2 skV = skTurn * (skLay.zy + skLay.x * vec2(-.59,.73));
  vec4 skGrain = (texture2D(uKitNoise, skU * (.125 / uKitScale.z) + uKitShift.yx) - .5) * skClose;
  vec4 skPores = (texture2D(uKitNoise, skV / (128. * uKitScale.w) - uKitShift) - .5) * skFine;

  // Exposure follows the posed surface. Baked normals and later paint
  // layers mustn't put snow on a wall or throw wet spots across a face.
  float skY = (nonPerturbedNormal * mat3(viewMatrix)).y;
  float skUp = smoothstep(-.17, .87, skY);
  float skOpaque = smoothstep(.55,.96,diffuseColor.a);
  float skSolid = skOpaque;
  #ifdef KIT_COAT_MASK
    skSolid *= kitCoatMask;
  #endif
  float skMask = skSolid * (1. - .82 * metalnessFactor);
  float skHeight = max(0., vKitHeight - uKitFoot.x);
  float skContact = 1. - smoothstep(0., uKitFoot.y, skHeight);
  // Splashes stay on the material even when it leaves the ground.
  float skSplash = 1. - smoothstep(0., 3. * uKitFoot.y, skP.y - uKitFoot.x);

  // Use the surface gradient in the deformed tangent plane both for
  // concavity and for transporting the rest-pose grain through skinning.
  // Damp the inverse at folds where the smooth normal becomes tangential.
  vec3 skDx = dFdx(-vViewPosition), skDy = dFdy(-vViewPosition);
  vec3 skX = cross(skDy, nonPerturbedNormal), skT = cross(nonPerturbedNormal, skDx);
  vec3 skFace = cross(skDx, skDy);
  float skArea = dot(skFace, nonPerturbedNormal);
  float skInv = skArea / max(max(skArea*skArea, .04*dot(skFace,skFace)), 1.e-20);
  float skCavity = 0.;
  #ifndef FLAT_SHADED
    float skCurve = -(dot(skX, dFdx(nonPerturbedNormal)) + dot(skT, dFdy(nonPerturbedNormal))) * skInv;
    skCavity = smoothstep(.03, 1.1, skCurve * uKitScale.z);
  #endif
  float skClosed = .32 * skCavity + .21 * smoothstep(.04,.44, 1. - dot(normal,nonPerturbedNormal));
  #if defined(USE_ROUGHNESSMAP) && !defined(USE_AOMAP)
    // The armchair stores AO in its ARM map without declaring an aoMap.
    skClosed += uKitPackedAO * .78 * (1. - texelRoughness.r);
  #endif
  float skUnder = 1. - smoothstep(-.94,.04,skY);
  // Hooves share the coat mask with the muzzle, but still meet the floor.
  float skAO = min(.76, skSolid * (skClosed + .22 * skUnder) + .36 * skOpaque * skContact * (1. - .8 * skUp));
  #ifdef USE_TRANSMISSION
    skAO *= 1. - transmission;
  #endif

  float skRun = uKitRunoff * (1. - abs(skY)) * smoothstep(.035,.31, skFlow.g + .35 * skWeather.b);
  float skSilt = (.085 * skRun + .13 * skSplash * uKitRunoff) * clamp(1. + 2. * skFlow.r, .2, 1.65);
  float skCatch = .28 + .7 * skUp + .3 * skRun + .21 * skSplash + .12 * skCavity;
  float skWet = saturate(uKitWet) * skSolid * saturate(skCatch * (.91 + skWeather.b + .58 * skFlow.g));
  // Rough fibres and bare stone wick water before a reflective film forms.
  // Retain the variation in scanned finishes even in heavy rain.
  float skPorous = uKitResponse.z * mix(.36, 1., roughnessFactor) * (1. - metalnessFactor);
  float skAbsorb = skPorous * skWet * (1.36 - .36 * skWet);
  float skFilm = skWet * (1. - skPorous * (1. - skWet));
  float skTexture = skWeather.r + .42 * skWeather.g + .42 * skFlow.b
                  + .86 * skGrain.r + .52 * skPores.a;
  float skVariation = uKitResponse.x * skTexture - skSilt;
  diffuseColor.rgb *= clamp(1. + skVariation * skMask,.54,1.42) * (1. - skAbsorb);
  float skScuff = (.079 * skWeather.a + .13 * skGrain.b + .092 * skPores.g + .19 * skSilt) * min(1.,4. * uKitResponse.x);
  roughnessFactor = saturate(roughnessFactor + skScuff * smoothstep(.09,.43,roughnessFactor) * skSolid);
  roughnessFactor = mix(roughnessFactor, min(roughnessFactor, uKitResponse.w), .91 * skFilm);

  vec3 skSlope = (skGrain.rgb + vec3(skPores.rg,skPores.a)) * uKitLay;
  vec3 skTilt = (skX * dot(dFdx(skP), skSlope) + skT * dot(dFdy(skP), skSlope)) * skInv;
  float skBend = uKitResponse.y * skSolid * (1. - .61 * skFilm);
  normal = normalize(normal + skTilt * skBend / max(1., length(skTilt) * skBend * 4.));
  // Only rough, fibrous regions return this soft grazing light. Keep the
  // exposed fittings in a scanned fabric/wood assembly crisp.
  float skEdge = 1. - saturate(dot(normal, normalize(vViewPosition)));
  float skFuzz = uKitSheen * skEdge * skEdge * skMask * smoothstep(.33,.73,roughnessFactor) * (1. - skWet);
  diffuseColor.rgb += skFuzz * sqrt(max(vec3(.002), diffuseColor.rgb));
  // Snow lodges on ledges and upward-facing surfaces. Leave glass, markings,
  // faces and the vertical grain of walls visible through a change in weather.
  if (uKitSnow > 0.) {
    float skDrift = .29 * skWeather.r + .18 * skFlow.b + .1 * skCavity;
    float skDeposit = skSolid * uKitRetention * uKitSnow * smoothstep(.94 - .48*uKitSnow, 1.02, skY + skDrift);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.68,.74) * (1. + .15 * skTexture), skDeposit);
    roughnessFactor = mix(roughnessFactor, .9, skDeposit);
    metalnessFactor *= 1. - skDeposit;
    normal = normalize(mix(normal, nonPerturbedNormal, .56 * skDeposit));
  }
`

// Let Three apply its UV-based AO first. A local loss of sky and reflected
// light at a joint shouldn't dim direct lighting, emissions or a lit sign.
const occlusion = /* glsl */ `
  #include <aomap_fragment>
  reflectedLight.indirectDiffuse *= 1. - skAO;
  reflectedLight.indirectSpecular *= 1. - skAO * (.48 + .5 * roughnessFactor);
`

const maps = ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap',
  'bumpMap','specularColorMap','specularIntensityMap','transmissionMap']

// Every piece shares one support plane. Landmarks have an explicit datum
// (some foundations extend below it). For a picked prop or an animal, use
// the same detached frame as the director, before centring or rigging it.
function support(scene, asset, metres) {
  if (asset.origin || asset.kind === 'landmark') return [0,.28]
  let low = Infinity, high = -Infinity
  scene.traverse(mesh => {
    if (!mesh.isMesh || !mesh.geometry.attributes.position) return
    const g = mesh.geometry
    // Box3.setFromObject has already evaluated the skinned bounds in a
    // normal stage import. Use that result for the height datum if present.
    if (!mesh.boundingBox && !g.boundingBox) g.computeBoundingBox()
    const box = (mesh.boundingBox ?? g.boundingBox).clone().applyMatrix4(mesh.matrixWorld)
    low = Math.min(low,box.min.y); high = Math.max(high,box.max.y)
  })
  const height = high > low ? (high - low) * metres : 0
  const reach = asset.kind === 'animal' ? .04 : .082
  return [Number.isFinite(low) ? low * metres : 0, Math.max(.008, Math.min(reach, .08 * height))]
}

function retention(asset, name, family) {
  if (asset.kind === 'animal' || family === 'bottle' || family === 'recess') return 0
  if (family === 'leaf') return .38
  if (asset.kind === 'landmark') {
    if (['gold','inlay','figures','tracery','lattice'].includes(name)) return .32
    if (['plain','carved','smooth'].includes(name)) return .72
  }
  return 1
}

/** Prepare one library import while it still has the original material names.
 * One cached texture can be shared by many meshes; installed hooks must stay
 * local to this instance. Never infer a finish on a user's external file. */
export function prepareSurfaces(scene, asset, metres, inputs, seed = 0) {
  if (!asset || !surfaceOf(asset)) return
  const shift = [(seed * .754877666) % 1, (seed * .569840296) % 1]
  const foot = support(scene, asset, metres)
  scene.traverse(mesh => {
    if (!mesh.isMesh) return
    // Called on the detached glTF root. Freeze the complete bind transform
    // before parenting, so meshes agree through animation and across seams.
    const bind = mesh.matrixWorld.clone()
    const prepare = original => {
      if (!original?.isMeshStandardMaterial) return original
      const family = surfaceOf(asset, original.name, mesh.name)
      if (!family) return original
      const mat = cloneFinish(original)
      const key = original.customProgramCacheKey(), compile = original.onBeforeCompile
      mat.customProgramCacheKey = () => key
      for (const field of maps) {
        const map = mat[field]
        if (map && map.anisotropy < inputs.anisotropy) {
          map.anisotropy = inputs.anisotropy
          map.needsUpdate = true
        }
      }
      if (family === 'glass' && asset.kind === 'model' && asset.id.startsWith('lamp-lantern')) {
        // These panes were exported as BLEND with RGB-only JPEGs. Use a
        // thin dielectric with view-dependent opacity so the bulb remains
        // visible, and keep the original maps for dust and microrelief.
        mat.userData.kitThinGlass = true
        mat.transparent = true; mat.depthWrite = false
        mat.metalness = 0; mat.roughness = .24
        mat.customProgramCacheKey = () => `${key}|kit-lantern-glass:1`
        mat.onBeforeCompile = function(shader, renderer) {
          compile.call(this,shader,renderer)
          shader.uniforms.uKitWet = inputs.wetness
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uKitWet;')
            .replace('#include <opaque_fragment>', `
              float slant = 1. - saturate(abs(dot(normal, geometryViewDir)));
              vec3 glassLight = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
              float gleam = dot(glassLight,vec3(.21,.72,.07));
              diffuseColor.a *= clamp(.14 + .07*uKitWet + .69*pow(slant,4.) + .42*gleam,.1,.94);
              #include <opaque_fragment>`)
        }
        return mat
      }
      if (family === 'eye') {
        mat.roughness = /white|\.003$/i.test(mat.name) ? .26 : .155
      } else if (family === 'nose') mat.roughness = .39
      else if (family === 'horn') mat.roughness = .64
      else if (family === 'glass' && asset.kind === 'landmark') mat.metalness = .12
      const profile = finishes[asset.kind === 'landmark' ? landmarkFinish[mat.name] ?? family : family]
      const packed = !mat.aoMap && /_arm$/i.test(mat.roughnessMap?.name)
      const hold = retention(asset, mat.name, family)
      const variant = profile ? 'surface' : family === 'bulb' ? 'bulb' : 'clear'
      if (variant === 'clear') return mat
      mat.customProgramCacheKey = () => `${key}|kit:${variant}:2`
      mat.onBeforeCompile = function(shader, renderer) {
        compile.call(this,shader,renderer)
        if (variant === 'bulb') {
          shader.uniforms.uKitNight = inputs.night
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uKitNight;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(5.,2.85,1.08) * smoothstep(.13,.74,uKitNight);')
          return
        }
        Object.assign(shader.uniforms, {
          uKitNoise: inputs.noise, uKitWet: inputs.wetness,
          uKitSnow: hold ? inputs.snowCover : { value:0 }, uKitRetention:{ value:hold },
          uKitBind: { value:bind }, uKitMetres:{ value:metres }, uKitShift:{ value:shift },
          uKitResponse:{ value:profile.response.slice() }, uKitSheen:{ value:profile.sheen },
          uKitScale:{ value:profile.scale.slice() }, uKitLay:{ value:profile.lay.slice() },
          uKitRunoff:{ value:profile.runoff }, uKitFoot:{ value:foot }, uKitPackedAO:{ value:Number(packed) },
        })
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>
            uniform mat4 uKitBind; uniform float uKitMetres;
            varying vec3 vKitRest; varying float vKitHeight;`)
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKitRest = (uKitBind * vec4(position,1.)).xyz * uKitMetres;')
          .replace('#include <project_vertex>', `#include <project_vertex>
            #if defined(USE_SKINNING) || defined(USE_MORPHTARGETS) || defined(USE_DISPLACEMENTMAP)
              // A lifted paw loses contact; its markings stay in the bind pose.
              vKitHeight = (uKitBind * vec4(transformed,1.)).y * uKitMetres;
            #else
              vKitHeight = vKitRest.y;
            #endif`)
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            uniform sampler2D uKitNoise; uniform float uKitWet, uKitSheen, uKitSnow;
            uniform float uKitRetention, uKitRunoff, uKitPackedAO;
            uniform vec2 uKitShift, uKitFoot; uniform vec3 uKitLay; uniform vec4 uKitResponse, uKitScale;
            varying vec3 vKitRest; varying float vKitHeight;`)
          .replace('#include <lights_physical_fragment>', `// KIT_FINISH\n${detail}\n#include <lights_physical_fragment>`)
          .replace('#include <aomap_fragment>', occlusion)
      }
      return mat
    }
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(prepare) : prepare(mesh.material)
  })
}
