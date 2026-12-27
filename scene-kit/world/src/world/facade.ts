import * as THREE from 'three'
import { BREEZE } from '../meshes/trees/wind'
import { OPENINGS, ROOM_KINDS, SHOPS, open } from '../textures/openings'
import { SURF_GLSL, layer, surf } from '../textures/surfaces'
import { LAMP_GLSL, env } from './materials'
import { ridges, RIDGES } from './ridges'
import { Skin } from './shapes'
import type { Facades } from './types'

/**
 * One material for every building. The geometry only says "this wall is 14 m long, 4 bays by 5 floors, brick, window 7";
 * the shader lays out windows, sets them back into the wall, and looks through the glass into a room.
 */
const pick = (k: keyof typeof ROOM_KINDS) => `${ROOM_KINDS[k][0]} + int(h1 * ${ROOM_KINDS[k][1]}. * .999)`
/** How stained walls are here, 0..1, see upkeep.ts */
export const grime = { value: 0.2 }
// The free edge swings about its pins. Both sides use the same normal for
// displacement, and opposite normals for lighting. See Pen.drape.
const CLOTH = /* glsl */ `
  vec3 drape = vec3(0.);
  if (fa.x == 1. && fa.z >= 2.) {
    float side = 1. - 2. * fa.w, drop = facade.z;
    vec3 outDir = normal * side, along = vec3(outDir.z, 0., -outDir.x);
    vec2 wind = breeze((modelMatrix * vec4(position, 1.)).xz);
    float phase = facade.w + facade.x * 9. - uTime * 4.2;
    float push = .28 * dot(wind, outDir.xz);
    float flutter = length(wind) * .065;
    float fold = facade.x * 21. + facade.w;
    float angle = push + flutter * sin(phase) + .075 * sin(fold);
    drape = outDir * (drop * sin(angle));
    drape.y = drop * (1. - cos(angle));
    float slope = drop * (9. * flutter * cos(phase) + 1.575 * cos(fold));
    objectNormal = normalize(outDir * cos(angle) + vec3(0., sin(angle), 0.) - along * slope) * side;
  }`
const HEAD = /* glsl */ `
  ${SURF_GLSL}
  ${LAMP_GLSL}
  uniform int uShopTrade[${SHOPS}], uDry; int gTrade = 0;
  uniform sampler2D uNoise, uOpenT; uniform sampler2DArray uOpen, uShops, uRooms;
  /** Width, height in metres and share of glass of an opening */
  vec4 openA(int l) { return texelFetch(uOpenT, ivec2(l, 0), 0); }
  uniform float uNight, uGrime, uWetness, uSnowCover; uniform vec3 uHorizon, uZenith, uSunDir, uSunCol;
  ${RIDGES}
  varying vec2 vFac, vBox; varying vec3 vPos, vNw; varying float vHigh;
  flat varying vec4 vLen, vA, vB, vE;
  float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 gDx, gDy, gSide, gSideAt; float gDim; vec3 gFace; float gRough, gMetal, gSun, gGlass, gOcclusion; vec2 gSlope; vec3 gGlow, gSunPatch, gPaint;

  // Pixel coverage of a strip, including the case where both edges fall in one pixel.
  float band(float at, float radius, float pixel) {
    float x = abs(at), w = max(pixel, .0001);
    return saturate(.5 + (radius - x) / w) - saturate(.5 - (radius + x) / w);
  }

  // A cut piece of timber follows the long axis. Fit a small section within
  // one board of the photograph; a post shouldn't have joints across it.
  void timber(inout vec2 p, inout vec2 dx, inout vec2 dy, bool upright) {
    vec2 span = vLen.zw, side = vBox;
    if (upright) { p = p.yx; span = span.yx; side = side.yx; dx = dx.yx; dy = dy.yx; }
    vec2 centre = p - .5 * side * span;
    p.x = .55 * p.x + dot(centre, vec2(.23, 1.73));
    dx.x *= .55; dy.x *= .55;
    if (span.y < .16) {
      float scale = min(1., .086 / span.y);
      p.y = .138 + side.y * .5 * span.y * scale;
      dx.y *= scale; dy.y *= scale;
    }
  }

  /** Look into a box room through a point q (metres from the window centre) along t (metres sideways per metre deep). */
  vec3 room(vec2 q, vec2 t, vec2 size, float deep, int which, vec2 dx, vec2 dy, float eyeDepth, float F, out vec2 uv, out float travel, out vec2 ds) {
    vec2 far = (size * .5 - q * sign(t)) / max(abs(t), vec2(1e-4));
    float s = clamp(min(min(far.x, far.y), deep), 0., deep);
    vec2 h = q + t * s;
    travel = s / deep;
    vec2 scale = (F / (F + s)) / size;
    uv = .5 + h * scale;
    // Adjacent eye rays diverge with distance, particularly at a shop door.
    scale *= 1. + s / eyeDepth;
    // On a side wall a step across the window changes depth, not lateral position.
    // Project the pixel footprint onto that face before choosing a mip level.
    ds = vec2(0.);
    if (s < deep) {
      if (far.x < far.y) ds.x = -sign(t.x) / max(.001, abs(t.x));
      else ds.y = -sign(t.y) / max(.001, abs(t.y));
    }
    vec2 depthSlope = t - h / (F + s);
    vec2 gx = (dx + depthSlope * dot(ds, dx)) * scale;
    vec2 gy = (dy + depthSlope * dot(ds, dy)) * scale;
    return textureGrad(uRooms, vec3(clamp(uv, .004, .996), float(which)), gx, gy).rgb;
  }

  vec3 skyGradient(float up) {
    return mix(uHorizon, uZenith, 1. - pow(1. - clamp(up, 0., 1.), 3.2));
  }

  /** One virtual street shared by parallel panes. shift is the trip in to the glass,
   * r the reflected ray in wall axes, d the distance back out through the reveal. */
  vec3 across(vec2 shift, vec3 r, vec3 L, float d, float eyeDepth) {
    // Match the dome's daylight range. The direct specular lobe supplies the solar disc.
    vec3 sun = uSunCol * (1. - uNight);
    vec3 sky = skyGradient(r.y) * (1.6 - .6 * uNight) + sun * (1.8 * pow(max(0., dot(r, L)), 32.));
    float D = 11.5, t = (D + d) / max(r.z, .035);
    vec2 p = shift + r.xy * t;
    // The packed normal is constant along a frontage. Wall UVs run opposite to sash UVs.
    vec3 n = normalize(vNw);
    p.x = dot(vPos.xz, vec2(n.z, -n.x)) + (vA.x >= 8. ? -p.x : p.x);
    p.y += vHigh;
    // Project the pixel through both legs of the trip. Differentiating p would
    // also pick up discontinuities in the pane normal and the opening mask.
    float spread = 1. + (D + 2. * d) / eyeDepth;
    vec2 footprint = (abs(gDx) + abs(gDy)) * spread + (.0021 + .002 * uWetness) * t;
    // Darker shop recesses at pavement height, light up high. Put a small
    // amount of the actual frontage colour into the opposite row.
    float k = floor(p.x / 7.3), tone = hash1(vec2(k, 8.7));
    float upper = smoothstep(.5, 5., p.y);
    vec3 light = mix(uHorizon, uZenith, .23) * (.28 + .24 * upper) + sun * max(0., -L.z) * (.27 + 1.19 * upper);
    vec3 paint = mix(vec3(.14, .086, .052), vec3(.66, .62, .55), smoothstep(.16, .86, tone));
    if (vA.x >= 8.) paint = mix(paint, gPaint, .31);
    vec3 wall = paint * light;
    vec2 grid = vec2(7.3 / (2. + floor(tone * 3.)), 3. + .55 * tone);
    float h = grid.y * (2. + floor(4. * hash1(vec2(k, 5.1)))) + .48;
    vec2 bay = vec2(p.x - k * 7.3, p.y) / grid;
    vec2 local = fract(bay) - .5;
    vec2 size = mix(vec2(.39), vec2(.195 + .14 * tone, .31), smoothstep(.76, 1.06, bay.y));
    vec2 w = footprint / grid, edge = size - abs(local);
    vec2 pane = smoothstep(-.6 * w, .6 * w, edge);
    float detail = 1. - smoothstep(.2, .85, max(w.x, w.y));
    float hole = mix(4. * size.x * size.y, pane.x * pane.y, detail);
    float roomLight = hash1(floor(bay) + vec2(k * 5., 17.));
    float lit = mix(.18, smoothstep(.62, .98, roomLight), detail);
    float rail = max(band(local.x, .014, w.x), band(local.y - .15, .014, w.y));
    vec3 glass = mix(uHorizon, uZenith, .28) * (.062 + .19 * lit + .11 * local.y * detail);
    glass += vec3(.93, .54, .23) * lit * uNight;
    wall = mix(wall, mix(glass, light * (.045 + .38 * tone), rail * detail), hole);
    // Two-sided coverage keeps the sill, eaves and shop fascia from
    // thickening with distance. Snow sits on the exposed upper lips.
    float ledge = band(local.y + size.y + .023, .023, w.y) * smoothstep(-w.x, w.x, edge.x + .028) * detail;
    float fascia = band(p.y - grid.y + .24, .19, footprint.y);
    float cornice = band(p.y - h + .23, .14, footprint.y);
    wall *= 1. - .55 * fascia - .47 * cornice;
    wall += light * (.21 + .42 * uSnowCover) * (ledge + .75 * band(p.y - h + .07, .065, footprint.y));
    wall += vec3(.58, .32, .15) * (fascia * uNight * tone * tone);
    // Soften the steps at party walls as well as the horizontal roof edges.
    // At a grazing angle the street still has a dark band below the roofline.
    float soft = .16 + .6 * footprint.y;
    vec3 row = mix(sky, wall, smoothstep(-soft, soft, h - p.y));
    vec3 distant = mix(light * vec3(.25, .21, .17) + vec3(.039, .026, .016) * uNight, sky, smoothstep(6. - soft, 17. + soft, p.y));
    float seam = 3.65 - abs(p.x - k * 7.3 - 3.65);
    float resolved = smoothstep(0., .6 * footprint.x, seam) * (1. - smoothstep(1.5, 6., footprint.x));
    row = mix(distant, row, resolved * (1. - smoothstep(45., 110., t)));
    // A downward ray can hit the pavement or the darker carriageway first.
    float ground = (vHigh + shift.y) * r.z / max(.001, -r.y) - d;
    float kerb = min(ground, D - ground) - 1.75;
    float blur = .07 + clamp(footprint.y * r.z / max(.06, -r.y), 0., .92);
    float road = smoothstep(-blur, blur, kerb);
    vec3 street = (uHorizon * .16 + sun * .14 * max(L.y, 0.)) * (1. - road * (.61 + .15 * uWetness));
    street += uHorizon * (.14 * band(kerb, .08, blur) + .37 * uSnowCover * (1. - .74 * road));
    // A wet road returns the opposite row through a second reflection;
    // reflected altitude at the wall is the negative of the dry intercept.
    vec3 wet = mix(light * .23, sky, smoothstep(4., 15., -p.y));
    street = mix(street, wet, uWetness * (.06 + .44 * pow(saturate(1. + r.y), 5.)));
    return mix(row, street, smoothstep(-soft, soft, -p.y));
  }

  vec4 sash(int layer, vec2 uv, vec2 dx, vec2 dy) {
    return layer < ${OPENINGS} ? textureGrad(uOpen, vec3(uv, float(layer)), dx, dy) : textureGrad(uShops, vec3(uv, float(layer - ${OPENINGS})), dx, dy);
  }

  /** Paint one opening. q is the position from its centre, hs half its size, layer its picture. Returns false outside. */
  bool opening(vec2 q, vec2 hs, int layer, float id, float depth, vec3 V, vec3 L, float w, int roomKind, vec2 roomSize, inout vec3 base) {
    if (abs(q.x) > hs.x || abs(q.y) > hs.y) return false;
    vec2 pixel = (abs(gDx) + abs(gDy)) / hs;
    float reveal = 1. - smoothstep(.10, .38, max(pixel.x, pixel.y));
    float close = 1. - smoothstep(.018, .075, w);
    // The frame sits back in the wall: slide the lookup along the line of sight; missing it means looking at the side of the hole.
    vec2 t = -V.xy / max(V.z, .025);
    float eyeDepth = max(.04, length(cameraPosition - vPos) * V.z);
    float d = depth * reveal;
    vec2 p = q + t * d;
    vec2 over = abs(p) - hs;
    if (over.x > 0. || over.y > 0.) {
      // The eye meets a side of the hole: s deep, at h. It is walled like the front, so its pattern runs on round the corner.
      vec2 at = (hs - q * sign(t)) / max(abs(t), vec2(1e-4));
      bool post = at.x < at.y;
      float s = post ? at.x : at.y;
      vec2 h = q + t * s, out_ = h + L.xy / max(L.z, .05) * s, in1 = hs - abs(out_);
      gSide = post ? vec2(-sign(t.x), 0.) : vec2(0., -sign(t.y));
      gSideAt = h - q - gSide * s;
      // Unfold the pixel too. At a jamb the projected width can differ by
      // orders of magnitude from the width on the front of the building.
      vec2 ds = gSide / max(.001, -dot(gSide, t));
      gDx = (gDx + (t - gSide) * dot(ds, gDx)) * (1. + s / eyeDepth);
      gDy = (gDy + (t - gSide) * dot(ds, gDy)) * (1. + s / eyeDepth);
      // The sun has to get in past the opposite edge; corners at the back are dark.
      gSun = L.z > 0. ? smoothstep(-.01 - w, .01 + w, min(in1.x, in1.y)) : 0.;
      float corner = post ? hs.y - abs(h.y) : hs.x - abs(h.x);
      gDim = mix(1., .83, s / d);
      gOcclusion = mix(1., .55, s / d) * (post ? 1. : gSide.y > 0. ? 1. : .76);
      gOcclusion *= .48 + .52 * smoothstep(0., min(.082, d * .8) + w, min(corner, d - s));
      gSlope = vec2(0.);
      return true;
    }
    // Shadow the wall throws onto the recessed frame.
    vec2 s = p + L.xy / max(L.z, .05) * d;
    vec2 in2 = hs - abs(s);
    gSun = L.z > 0. ? smoothstep(-.012 - w * .5, .012 + w * .5, min(in2.x, in2.y)) : 0.;
    vec2 dx = gDx * (1. + d / eyeDepth), dy = gDy * (1. + d / eyeDepth);
    // Walls count bays right to left. Standalone faces (sashes, oriels and
    // projecting frame pieces) count from the left edge of the picture.
    vec2 toUV = vec2(vA.x >= 8. ? -.5 : .5, .5) / hs;
    vec2 uv = .5 + p * toUV;
    vec4 c = sash(layer, uv, dx * toUV, dy * toUV);
    // At a distance the mip's alpha is the area of frame in this pixel.
    float frame = mix(c.a, smoothstep(.12, .88, c.a), close);
    vec2 edge = hs - abs(p);
    float contact = 1. - smoothstep(0., .045 + w, min(edge.x, edge.y));
    float enclosure = 1. - smoothstep(0., .055 + min(.19, d), min(edge.x, hs.y - p.y));
    float recess = reveal * smoothstep(0., .035, depth);
    gOcclusion = 1. - recess * (.39 * enclosure + .3 * contact * close);
    vec4 fleck = textureGrad(uNoise, p * .37 + id, dx * .37, dy * .37) - .5;
    vec3 jamb = vA.x >= 8. ? base * .26 : vec3(.045);
    float seal = smoothstep(.004, .028, depth) * contact * close;
    // The clear texels are dark. Partly compensate for their contribution
    // to the mip colour before using the mip alpha for area coverage.
    base = c.rgb * (1. + .65 * (1. - c.a)) * (1. - .27 * seal + .14 * fleck.b);
    gRough = (roomKind == 1 ? .36 : .5) + fleck.a * .28 + .24 * seal;
    gSlope = fleck.rg * .105;
    if (frame == 1.) return true;
    // Behind the glass
    float h1 = hash1(vec2(id, 3.7)), h2 = hash1(vec2(id, 9.1)), h3 = hash1(vec2(id, 21.3));
    float arrangement = hash1(vec2(id, 12.6)), exposure = hash1(vec2(id, 32.4));
    bool shopRoom = roomKind == 2, officeRoom = roomKind == 1;
    bool drawn = roomKind == 0 && arrangement > .61;
    int which = roomKind == 1 ? ${pick('office')} : roomKind == 2 ? ${ROOM_KINDS.shop[0]} + gTrade : drawn ? ${pick('drawn')} : ${pick('home')};
    float deep = drawn ? .14 : (shopRoom ? min(4., roomSize.x * .68) : officeRoom ? 5. : 3.6) * (.8 + .4 * h3);
    float F = drawn ? 1.8 : deep * ((shopRoom ? .72 : .96) + .51 * arrangement);
    // Let the eye look down to the actual floor through full-height shop glass.
    // Vary the position of the opening within the room, keeping all corners inside.
    vec2 slack = max(vec2(0.), roomSize * .5 - hs);
    vec2 origin = p + slack * vec2((arrangement - .5) * 1.42, shopRoom ? -.94 : -.18);
    vec2 hit, ds; float travel;
    vec3 in3 = room(origin, t, roomSize, deep, which, dx, dy, eyeDepth + d, F, hit, travel, ds);
    // A small opening lights less of the room. Use the actual glazed area,
    // including the frame, shutters and bars in the opening picture.
    float aperture = openA(layer).z * 4. * hs.x * hs.y / (roomSize.x * roomSize.y);
    float day = (shopRoom ? .2 : officeRoom ? .12 : drawn ? .18 : .092) * (1.35 - .82 * travel);
    vec3 daylight = mix(uHorizon, uZenith, .32) * 1.35 + uSunCol * (.26 * max(0., L.z) * (1. - uNight));
    vec3 ambient = daylight * day * mix(.58, 1.3, smoothstep(.025, .42, aperture));
    // Trace sunshine back from the actual room hit to the authored joinery.
    // The projected shadow follows the side walls and the floor as well as
    // the back wall. Broaden the footprint by the sun's angular diameter.
    float beam = 0.;
    if (L.z > .04 && uNight < 1. && reveal > 0.) {
      float s = deep * travel;
      vec2 ray = L.xy / L.z, walk = t + ray;
      vec2 windowAt = p + walk * s;
      vec2 clear = hs - max(abs(windowAt), abs(windowAt + ray * d));
      float incidence = ds == vec2(0.) ? L.z : dot(sign(ds), L.xy);
      float penumbra = .009 * s / L.z;
      float feather = w + penumbra;
      beam = max(0., incidence) * reveal * smoothstep(.04, .13, L.z) * smoothstep(-feather, feather, min(clear.x, clear.y));
      if (beam > 0.) {
        float spread = 1. + s / (eyeDepth + d);
        vec2 gx = (dx + walk * dot(ds, dx)) * spread;
        vec2 gy = (dy + walk * dot(ds, dy)) * spread;
        gx *= max(1., penumbra / max(.0001, length(gx)));
        gy *= max(1., penumbra / max(.0001, length(gy)));
        beam *= 1. - sash(layer, .5 + windowAt * toUV, gx * toUV, gy * toUV).a;
      }
    }
    // The light pool follows the room surface, so it moves behind the mullions.
    vec2 delta = (hit - vec2(.29 + .42 * arrangement, .56 + .25 * h3)) * vec2(shopRoom ? 4. : 3., 3.4);
    float pool = 1. / (1. + dot(delta, delta));
    float source = smoothstep(.56, .94, in3.g) * smoothstep(.48, .79, hit.y);
    float occupied = step(shopRoom ? .13 : officeRoom ? .54 : .45, h2);
    // Stagger switching separately from bulb strength and colour. Shops,
    // working offices and a few home lamps are visible in daylight too.
    float dusk = smoothstep(.04 + .38 * h2, .54 + .23 * h2, uNight);
    float taskLight = shopRoom ? .24 : officeRoom ? .11 : .09 * smoothstep(.83, .96, h2);
    float power = occupied * mix(taskLight, shopRoom ? 1.48 : 1.12, dusk) * (.42 + 1.4 * exposure * exposure);
    float bulb = hash1(vec2(id, 43.8));
    vec3 lamp = mix(vec3(1., .43, .14), vec3(.82, .93, 1.), officeRoom ? .62 + .38 * bulb : shopRoom ? bulb : bulb * bulb);
    gSunPatch = in3 * (RECIPROCAL_PI * beam * (drawn ? .29 : .57) * (1. - uNight));
    in3 *= ambient + lamp * power * (.32 + 1.38 * pool + 2.1 * source);
    // Part-lowered shades lie on a second plane just inside the sash.
    if (!shopRoom && !drawn && arrangement < .28) {
      float y = p.y + t.y * .075;
      float level = hs.y * (.12 + 2.8 * arrangement);
      float blind = smoothstep(-w, w, y - level);
      float pixelY = (abs(dx.y) + abs(dy.y)) * (1. + .075 / (eyeDepth + d));
      float groove = band(fract((y - level) / .047 + .5) - .5, .084, pixelY / .047);
      float slat = 1. - .32 * mix(groove, .168, smoothstep(.009, .032, pixelY));
      gSunPatch *= 1. - blind;
      in3 = mix(in3, (.44 * ambient + .17 * lamp * power) * slat, blind);
    }
    // A slight bow across the sheet, with finer ripples on older glass.
    vec2 bend = ((vec2(h1, h3) - .5) * .013 + (p / hs) * .009 * (exposure - .5) + fleck.rg * .012 * close) * (officeRoom ? .35 : 1.);
    float water = 0.;
    if (uWetness > 0. && close > 0.) {
      vec2 rate = vec2(1.13, .087);
      vec3 rivulet = textureGrad(uNoise, p * rate + id, dx * rate, dy * rate).rgb - .5;
      water = uWetness * close * smoothstep(.046, .254, rivulet.r + .36 * fleck.a);
      bend += rivulet.gb * vec2(.085, .032) * water;
    }
    vec3 paneNormal = normalize(vec3(bend, 1.)), mir = reflect(-V, paneNormal);
    float fres = mix(officeRoom ? .15 : .079, 1., pow(1. - clamp(dot(V, paneNormal), 0., 1.), 5.));
    gGlass = 1. - frame;
    // Dust catches on the lower seals, more on neglected streets. It cuts the
    // reflected light as well as roughening the surface, never the frame.
    float dust = close * (.3 + .7 * uGrime) * (1. - smoothstep(0., .14, min(edge.x, p.y + hs.y))) * (.6 + fleck.b);
    float seat = (officeRoom ? .01 : .014) * close, glassDepth = d + seat;
    vec3 reflection = across(t * glassDepth, mir, L, glassDepth, eyeDepth);
    // The reflected ray can catch the back of a glazing bar or the far jamb.
    // Reuse the actual sash mask so the return follows even irregular joinery.
    vec2 back = mir.xy / max(mir.z, .025);
    vec2 returned = (t + back) * seat;
    vec2 clearance = hs - abs(p + returned + back * d);
    float escape = smoothstep(-w, w, min(clearance.x, clearance.y));
    if (close > 0.) {
      vec2 through = uv + returned * toUV;
      vec4 bar = sash(layer, through, dx * toUV, dy * toUV);
      reflection = mix(reflection, uHorizon * (.018 + .25 * bar.rgb), close * bar.a);
      // Integrate over the path to the pane. A point sample at the far end
      // would detach from a thin bar when viewed obliquely.
      vec2 path = t * seat;
      float reach = length(path);
      vec2 axis = path / max(.0001, reach), acrossPath = vec2(-axis.y, axis.x);
      vec2 gx = path + axis * (abs(dot(axis, dx)) + abs(dot(axis, dy)));
      vec2 gy = acrossPath * (abs(dot(acrossPath, dx)) + abs(dot(acrossPath, dy)));
      vec4 inner = sash(layer, uv + .5 * path * toUV, gx * toUV, gy * toUV);
      float side = close * smoothstep(0., .012 + .45 * w, reach) * saturate(1.38 * inner.a);
      frame += side * gGlass;
      gGlass *= 1. - side;
      base = mix(base, inner.rgb * .43, side / max(.001, frame));
      gOcclusion *= 1. - .32 * side;
    }
    // When the reveal is too small to trace, keep the average visible area
    // of the pane. Otherwise a deep window turns into a mirror at a slant.
    vec2 visible = max(vec2(0.), 1. - abs(t) * depth / (2. * hs));
    float coverage = mix(visible.x * visible.y, 1., reveal);
    reflection = mix(uHorizon * (.024 + .32 * jamb), reflection, escape);
    float clarity = coverage * (1. - dust * .55 - water * .13) * (1. - .35 * contact * close);
    vec3 transmission = mix(vec3(1.), vec3(.74, .94, .96), (officeRoom ? .58 : .16) + .21 * h1);
    in3 *= transmission;
    gSunPatch *= transmission * (1. - fres) * gGlass * clarity;
    gGlow += mix(in3, reflection, fres) * gGlass * clarity;
    vec3 pane = vec3(.005, .008, .01) + vec3(.09, .075, .054) * dust + vec3(.012, .016, .02) * water;
    base = mix(mix(jamb, pane, coverage), base, frame);
    gRough = mix(mix(.88, .061 + dust * .42 + .12 * water, coverage), gRough, frame);
    gSlope = mix(bend, gSlope, frame);
    return true;
  }`

const PAINT = /* glsl */ `
  gSide = vec2(0.); gRough = .85; gMetal = 0.; gSun = 1.; gGlass = 0.; gSlope = vec2(0.); gGlow = vec3(0.);
  gOcclusion = 1.; gSunPatch = vec3(0.);
  {
    float skin = vA.x - 8., seed = vA.y / 255.;
    int sl = int(vA.z + .5);
    vec3 tint = vColor.rgb * vColor.rgb, base = tint;
    gPaint = tint;
    // Take derivatives before any lanes diverge at window and jamb edges.
    gDx = dFdx(vFac); gDy = dFdy(vFac);
    vec2 width = abs(gDx) + abs(gDy);
    float w = max(max(width.x, width.y), 1e-4);
    vec3 wx = dFdx(vPos), wy = dFdy(vPos);
    vec3 Nw = normalize(vNw);
    // Collect the layout first. A single call site keeps the interior and
    // reflection code from being inlined separately for all five layouts.
    bool done = false, sillBelow = false;
    int picture = 0, roomKind = -1;
    vec2 centre = vec2(0.), halfSize = vec2(0.), roomSize = vec2(0.);
    float key = 0., depth = 0., storey = 0.;
    if (skin < -4.5 && skin > -5.5 && sl == 2) {
      // Opaque strips cut from a shop picture for the raised glazing bars.
      base = texture(uShops, vec3(vFac / vLen.xy, vA.w - ${OPENINGS}. )).rgb;
      gRough = .51;
      done = true;
    } else if (skin < -4.5 && skin > -5.5) {
      halfSize = centre = vLen.xy * .5;
      picture = int(vA.w + .5); key = seed * 97.; depth = sl == 1 ? 0. : .05;
      roomKind = 0; roomSize = vLen.xy + 1.2;
    } else if (skin > -.5 && vB.x > .5) {
      bool office = mod(skin, 2.) > .5;
      float len = vLen.x, H = vLen.y, ground = vE.x / 20., bays = vB.x, floors = vB.y;
      vec2 cell = vec2(len / bays, (H - ground) / floors);
      vec2 g = vec2(vFac.x / cell.x, (vFac.y - ground) / cell.y), id = floor(g);
      id = clamp(id, vec2(0.), vec2(bays, floors) - 1.);
      depth = vE.z > .5 ? vE.z * .002 : .13;
      centre = (id + .5) * cell + vec2(0., ground);
      roomSize = cell; roomKind = 0;
      if (ground > .5 && vFac.y < ground) {
        // The glazing sits just behind the projecting joinery.
        picture = int(vB.w + .5);
        vec4 a = openA(picture);
        float n = max(1., floor(len / a.x + .4)), sw = len / n;
        float k = floor(vFac.x / sw);
        halfSize = vec2(min(sw * .5 - .12, a.x * .62), min(a.y, ground - .55) * .5);
        centre = vec2((k + .5) * sw, halfSize.y + .02);
        key = k + seed * 61.; depth = .009; roomKind = 2; roomSize = vec2(sw, ground);
        // The trade over the door, worked out as in details/trades.ts
        int front = picture, fixed_ = uShopTrade[clamp(front - ${OPENINGS}, 0, ${SHOPS - 1})];
        gTrade = fixed_ >= 0 ? fixed_ : (int(vA.y + .5) * 7 + int(k) * 5 + front * 3) % 12;
        if (uDry == 1 && gTrade == 10) gTrade = 4;
      } else if (vE.y > .5 && id.y < .5 && abs(id.x - vE.y + 1.) < .5) {
        picture = int(vB.z + .5); key = seed * 31.; depth += .03;
        vec4 a = openA(picture);
        float k = min(1., min((cell.x - .3) / a.x, (cell.y - .15) / a.y));
        halfSize = a.xy * k * .5;
        centre.y = ground + halfSize.y + .02;
      } else {
        picture = int(vA.w + .5); key = id.x + id.y * 57. + seed * 133.;
        if (office) {
          halfSize = cell * .5; depth = .02; roomKind = 1; roomSize.x *= 1.6;
        } else {
          vec4 a = openA(picture);
          float k = min(1., min((cell.x - .24) / a.x, (cell.y - .3) / a.y));
          halfSize = a.xy * k * .5;
          float free = cell.y - halfSize.y * 2., sill = a.y > 1.95 ? min(.1, free * .4) : free * .6;
          centre.y = ground + id.y * cell.y + sill + halfSize.y;
          roomSize.x = max(cell.x, 3.2); storey = id.y; sillBelow = true;
        }
      }
    }
    if (roomKind >= 0 && min(halfSize.x, halfSize.y) > 0.) {
      // Upright openings have a known horizontal axis. Derive it from the
      // packed normal so adjacent panes agree even far from the origin.
      vec3 Tu = vec3(Nw.z, 0., -Nw.x) * (skin < -.5 ? 1. : -1.);
      vec3 Tv = vec3(0., 1., 0.);
      if (skin < -.5 && sl == 1) {
        // A projecting piece can have a tilted or reversed picture plane.
        Tu = (wx * gDy.y - wy * gDx.y) * sign(gDx.x * gDy.y - gDy.x * gDx.y);
        Tv = normalize(cross(Nw, Tu)); Tu = cross(Tv, Nw); Tv *= sign(Tv.y + 1e-4);
      }
      vec3 Vw = normalize(cameraPosition - vPos);
      vec3 V = vec3(dot(Vw, Tu), dot(Vw, Tv), dot(Vw, Nw));
      vec3 L = vec3(dot(uSunDir, Tu), dot(uSunDir, Tv), dot(uSunDir, Nw));
      vec2 q = vFac - centre;
      done = opening(q, halfSize, picture, key, depth, V, L, w, roomKind, roomSize, base);
      if (skin < -.5 && sl == 1) gRough = max(gRough, .74);
      if (gSide != vec2(0.)) gFace = Tu * gSide.x + Tv * gSide.y;
      if (!done) {
        if (roomKind == 2 && vFac.y > halfSize.y * 2.) tint *= .55;
        // Mortar at the opening, then the narrow shadow under the sill.
        vec2 outside = abs(q) - halfSize;
        float detail = 1. - smoothstep(.025, .19, w);
        float joint = 1. - smoothstep(0., .045 + w, length(max(outside, vec2(0.))));
        gOcclusion *= 1. - detail * .39 * joint;
        tint *= 1. - detail * .12 * joint;
        float below = -q.y - halfSize.y;
        if (sillBelow && below >= 0. && detail > 0.) {
          float under = 1. - smoothstep(.015, .09 + w, outside.x);
          float lip = under * (1. - smoothstep(.015, .135 + w, below));
          // Water collects at each projecting end. The two tails dry at different rates.
          float flow = textureGrad(uNoise, vec2(vFac.x * 1.3, seed + storey * .37), vec2(gDx.x * 1.3, 0.), vec2(gDy.x * 1.3, 0.)).g;
          float tail = 1. - smoothstep(.012, .094 + w, abs(outside.x + .025));
          float stain = under * (1. - smoothstep(0., .32 + flow * .83, below)) * (.08 + .27 * tail);
          gOcclusion *= 1. - detail * .41 * lip;
          tint *= 1. - detail * (.15 * lip + stain * (.38 + uGrime + .42 * uWetness));
        }
      }
    }
    if (gSide != vec2(0.)) {
      gRough = .88;
      base = tint * gDim;
      if (skin > -.5) {
        vec2 uvScale = uSurfA[sl].xy;
        vec2 uv = (vFac + gSideAt + vec2(seed * 37., 0.)) * uvScale;
        base *= textureGrad(uSurf, vec3(uv, float(sl)), gDx * uvScale, gDy * uvScale).rgb * uSurfB[sl];
      }
    }
    bool piece = skin < -.5 && vLen.y == 99. && min(vLen.z, vLen.w) > 0.;
    float cavity = 0.;
    if (!done) {
      if (skin < -3.5) {
        base = tint; gRough = skin > -4.5 ? .42 : .7; gMetal = skin > -4.5 ? .55 : 0.;
        vec3 patina = texture2D(uNoise, vPos.xz * .3 + vPos.y * .2).rgb - .5;
        base *= 1. + .24 * patina.r;
        if (skin < -7.5) {
          gRough = .07;
          if (sl == 1) {
            vec2 line = fract(vFac * 6. + .5) - .5, px = width * 6.;
            float rail = max(band(line.x, .011, px.x), band(line.y, .011, px.y));
            base = mix(base, base * 3. + .05, mix(rail, .043, smoothstep(.25, .8, w * 6.)));
          }
          if (sl == 2) { gRough = .4; gGlow = tint * mix(.1, 3.2, uNight); }
        } else if (skin < -6.5) {
          // Sun shines through canvas, which you see from below.
          gRough = .95;
          float seam = abs(fract(vFac.x * 2.6) - .5) * .385;
          if (sl == 1 || sl == 3) base = mix(base, vec3(.78, .74, .64), mix(smoothstep(-w, w, seam - .096), .5, smoothstep(.06, .22, w)));
          vec4 weave = texture2D(uNoise, vFac * vec2(1.3, .44) + seed) - .5;
          base *= .98 + weave.r * .36 + weave.a * .4;
          if (sl >= 2) base *= mix(.62, 1., smoothstep(.008 - w, .008 + w, vFac.y));
          gSlope = weave.rg * .21;
          // Soft skylight through the fibres; the hanging panels keep their own dye.
          gGlow = base * uHorizon * (.09 + .24 * max(0., -Nw.y)) * (1. - uNight);
        } else {
          // Powder coat and paint share fine scratches, but not the same gloss.
          vec2 grain = vFac + seed * vec2(9.3, 1.7);
          vec4 marks = surfBump(grain, ${layer('metal-painted')});
          float blemish = max(0., .70 - marks.z);
          base *= 1. - blemish * .76 + patina.g * .2;
          gRough += marks.w * .29 + blemish * .27 + patina.b * .21;
          gSlope = marks.xy * .65;
        }
      } else {
        vec2 p = skin < -2.5 ? vPos.xz : vFac + vec2(seed * 37., 0.);
        vec2 dx = skin < -2.5 ? wx.xz : gDx, dy = skin < -2.5 ? wy.xz : gDy;
        bool wood = piece && sl == ${layer('wood')}, upright = wood && vLen.w > vLen.z;
        if (wood) timber(p, dx, dy, upright);
        // The local atlas supplies both colour and relief. Keep the same mip
        // footprint right up to a window, even across a quad of mixed pixels.
        vec2 scale = uSurfA[sl].xy;
        vec3 uv = vec3(p * scale, float(sl));
        vec4 b = textureGrad(uSurfN, uv, dx * scale, dy * scale);
        vec3 tone = textureGrad(uSurf, uv, dx * scale, dy * scale).rgb * uSurfB[sl];
        vec2 slope = b.xy * 2. - 1.;
        float value = dot(tone, vec3(.3, .59, .11));
        cavity = 1. - smoothstep(.38, .92, value - .24 * length(slope) - .21 * b.w);
        gOcclusion *= 1. - .48 * cavity;
        gSlope = upright ? slope.yx : slope;
        vec4 mottling = textureGrad(uNoise, (vFac + seed * 91.) * .043, gDx * .043, gDy * .043) - .5;
        vec3 flecks = textureGrad(uNoise, vPos.xz * .11 + vPos.y * .13, wx.xz * .11 + wx.y * .13, wy.xz * .11 + wy.y * .13).rgb - .5;
        float broad = mottling.r, mid = flecks.g;
        gRough = uSurfA[sl].z + b.w * .14 + .14 * cavity + .21 * mottling.g + .13 * flecks.b;
        base = tint * tone * (1. + broad * .47 + mid * .26 + mottling.a * .19);
        if (wood) {
          // Old fibres silver unevenly. Keep the dark stain underneath,
          // especially in the joints and where rain has soaked the grain.
          float dry = smoothstep(-.19, .29, flecks.r + .7 * mottling.b + .21 * (value - 1.));
          base += (1. - cavity) * (.25 + dry) * vec3(.031, .027, .022) * (1. - .72 * uWetness);
          gRough += dry * .17 - .13;
        }
        if (skin > -1.5) {
          vec2 rate = vec2(.41, .024);
          vec3 wash = textureGrad(uNoise, vFac * rate + seed * 17., gDx * rate, gDy * rate).rgb - .5;
          base *= 1. + wash.g * (.19 + uGrime * .47);
          // Let damp creep along actual joints. A narrow, broken mineral
          // tide line forms at the limit of the previous wetting.
          float height = .23 + .95 * uGrime + broad * .86 + mid * .48 + mottling.a * .15 + cavity * .11;
          float rise = vHigh - height;
          float foot = (1. - smoothstep(-.38, .21, rise)) * (1. - abs(Nw.y));
          float salt = band(rise, .034, .13 + w) * smoothstep(-.14, .21, wash.b + flecks.b);
          base *= 1. - foot * (.2 + .38 * uGrime + .14 * cavity);
          base = mix(base, vec3(.22, .185, .135), uGrime * (.17 * foot + .24 * salt));
          float runs = smoothstep(.08, .36, wash.r + wash.g * .39 + .25 * mid);
          float top = vLen.y - vFac.y;
          float drop = 1. - smoothstep(0., 4.1 + 5. * wash.b, top);
          base *= 1. - runs * drop * (.12 + uGrime * .64);
          gOcclusion *= mix(.58, 1., smoothstep(0., .49, top));
        } else if (skin > -2.5) {
          base *= mix(.82, 1.04, smoothstep(0., 3., vFac.y + broad * 3.));
          base = mix(base, base * vec3(.8, .95, .7), smoothstep(.1, .3, mid + broad * .5) * .5);
        }
      }
    }
    if (piece) {
      // Round a few millimetres of exposed edge into the light. Integrate
      // each axis separately: a rail can span pixels even at a glancing view.
      vec2 dist = (1. - abs(vBox)) * .5 * vLen.zw;
      float r = min(skin < -3.5 ? .003 : .005, .21 * min(vLen.z, vLen.w));
      vec2 roll = vec2(band(dist.x, r, width.x + .002), band(dist.y, r, width.y + .002));
      float edge = max(roll.x, roll.y);
      // When both edges share a pixel their opposing normals cancel.
      roll *= smoothstep(vec2(0.), width + .002, abs(vBox) * vLen.zw);
      gSlope = mix(gSlope, sign(vBox) * .51, roll);
      gRough = mix(gRough, max(.34, gRough - .15), edge);
      base *= 1. + edge * (.17 + .28 * uGrime);
      // Shade the ends where posts meet rails and rails run into jambs.
      float end = vLen.z < vLen.w ? dist.y : dist.x;
      float size = min(.08, .23 * max(vLen.z, vLen.w));
      gOcclusion *= 1. - .38 * (1. - smoothstep(0., size + w, end)) * size / (size + w);
    }
    gOcclusion *= 1. - .45 * (1. - abs(Nw.y)) * (1. - smoothstep(.01, .17 + w, vHigh)) * min(1., .17 / w);
    // Runoff and rising damp around masonry, doors and shopfronts. Glass
    // already has a separate reflection; preserve its tint and lit interior.
    if (uWetness > 0. && gGlass < 1.) {
      vec2 drip = textureGrad(uNoise, vec2(vFac.x * .63 + seed, vHigh * .045), vec2(gDx.x * .63, wx.y * .045), vec2(gDy.x * .63, wy.y * .045)).rg;
      float splash = 1. - smoothstep(.02, .25 + .64 * drip.y, vHigh);
      float film = uWetness * (1. - gGlass) * saturate(.02 + .7 * drip.x + .6 * splash + .54 * Nw.y + .22 * cavity);
      base *= 1. - film * (.21 + .25 * gRough + .15 * cavity);
      gRough = mix(gRough, min(gRough, .18 + .19 * drip.y + .32 * cavity), film);
    }
    if (uSnowCover > 0. && Nw.y > .22 && gGlass == 0.) {
      vec2 flurry = textureGrad(uNoise, vPos.xz * .19 + seed, wx.xz * .19, wy.xz * .19).ga - .5;
      float cover = uSnowCover * smoothstep(.89 - .46*uSnowCover, 1.02, Nw.y + .42*flurry.x + .16 * cavity);
      base = mix(base, vec3(.76,.8,.86) * (1. + .14*flurry.y), cover);
      gMetal *= 1. - cover; gRough = mix(gRough, .9, cover); gSlope *= 1. - .8 * cover;
    }
    gRough = clamp(gRough, .04, 1.);
    diffuseColor.rgb = base;
  }`

/** Recesses shade themselves even without the atlas. Use the same shadowed
 * sun for the interior as for the glass, including shade from real awnings. */
const lights = THREE.ShaderChunk.lights_fragment_begin
  .replace(/getSunLightInfo\(\s*sunLight,\s*directLight\s*\);/, '$&\n\t\tdirectLight.color *= gSun;')
  .replace(/(getSunLightInfo\([\s\S]*?)(\bRE_Direct\()/, '$1reflectedLight.directDiffuse += gSunPatch * directLight.color;\n\t\t$2')

export const facade = new THREE.MeshStandardMaterial({ vertexColors: true })
facade.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, env, surf, open, { uGrime: grime, uRidges:ridges })
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `#include <common>
      ${BREEZE}
      attribute vec4 facade, fa, fb, fe; varying vec2 vFac, vBox; varying vec3 vPos, vNw; varying float vHigh; flat varying vec4 vLen, vA, vB, vE;`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + CLOTH)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += drape;
      vFac = facade.xy; vA = fa; vB = fb; vE = fe; vHigh = transformed.y;
      // Joinery: signed coordinates from -1 to 1, full dimensions in metres. See boxEdges.
      vBox = step(vec2(128.), fe.xy) * 2. - 1.;
      vLen = vec4(facade.zw, (mod(fe.xy, 128.) * 256. + fe.zw) * .001);
      vPos = (modelMatrix * vec4(transformed, 1.)).xyz; vNw = mat3(modelMatrix) * objectNormal;`)
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\n' + HEAD)
    .replace('#include <color_fragment>', PAINT)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
    .replace('#include <normal_fragment_maps>', `
      vec3 bent = surfBend(normal, -vViewPosition, vFac, gSlope);
      normal = gSide == vec2(0.) ? bent : normalize((viewMatrix * vec4(gFace, 0.)).xyz);`)
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gGlow;')
    .replace('#include <lights_fragment_begin>', lights)
    .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += lampLight(vPos, gSide == vec2(0.) ? normalize(vNw) : gFace) * BRDF_Lambert(material.diffuseColor);')
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      // Local contact at the eaves and under ledges allows more of the
      // street's diffuse bounce to reach the lower storeys between them.
      float open_ = mix(.67, 1., smoothstep(0., 13., vHigh));
      reflectedLight.indirectDiffuse *= open_ * gOcclusion;
      // Glass has its own mirror image, see across()
      reflectedLight.indirectSpecular *= (1. - gGlass) * gOcclusion;`)
    // Tall buildings fade into the sky behind them, which gets bluer with height, not into horizon haze.
    .replace('#include <opaque_fragment>', `gl_FragColor = vec4(outgoingLight, 1.);
      #ifdef USE_FOG
        float dist = length(vViewPosition), up = (vPos.y - cameraPosition.y) / max(dist, .001);
        vec3 backdrop = distantLand(skyGradient(up), normalize(vPos - cameraPosition));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, backdrop, smoothstep(fogNear, fogFar, dist));
      #endif`)
}
facade.customProgramCacheKey = () => 'facade-joinery-v2'

/** Pen.box emits independent UV rectangles. The bay descriptor is unused on
 * solid faces: borrow two signed millimetre lengths there to locate the four
 * real edges (the diagonal between the triangles must stay invisible).
 * Keep the worker data intact, including the UVs shared with adjacent walls. */
function boxEdges(f: Facades) {
  const { index, facade: uv, a } = f
  let e = f.e
  for (let i = 0; i + 5 < index.length; i += 3) {
    const v = index[i], k = v * 4, skin = a[k] - 8
    if (skin !== Skin.Wall && skin !== Skin.Metal && skin !== Skin.Trim && skin !== Skin.Glass) continue
    if (uv[k + 2] !== 1 || uv[k + 3] !== 99 || index[i + 1] !== v + 1 || index[i + 2] !== v + 2 ||
        index[i + 3] !== v || index[i + 4] !== v + 2 || index[i + 5] !== v + 3) continue
    if (uv[k] !== uv[k + 12] || uv[k + 4] !== uv[k + 8] || uv[k + 1] !== uv[k + 5] || uv[k + 9] !== uv[k + 13]) continue
    const x = uv[k + 4] - uv[k], y = uv[k + 9] - uv[k + 1]
    const w = Math.round(Math.abs(x) * 1000), h = Math.round(Math.abs(y) * 1000)
    if (!w || !h || w > 32767 || h > 32767) continue
    if (e === f.e) e = e.slice()
    for (let j = 0; j < 4; j++) {
      const p = k + j * 4
      e[p] = (w >> 8) | ((j === 1 || j === 2) === (x > 0) ? 128 : 0)
      e[p + 1] = (h >> 8) | ((j >= 2) === (y > 0) ? 128 : 0)
      e[p + 2] = w & 255; e[p + 3] = h & 255
    }
    i += 3
  }
  return e
}

/** Three.js geometry from the packed arrays of a FacadeBuilder. */
export function facadeGeometry(f: Facades) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(f.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(f.normal, 4, true))
  g.setAttribute('color', new THREE.BufferAttribute(f.color, 4, true))
  g.setAttribute('facade', new THREE.BufferAttribute(f.facade, 4))
  g.setAttribute('fa', new THREE.BufferAttribute(f.a, 4))
  g.setAttribute('fb', new THREE.BufferAttribute(f.b, 4))
  g.setAttribute('fe', new THREE.BufferAttribute(boxEdges(f), 4))
  g.setIndex(new THREE.BufferAttribute(f.index, 1))
  return g
}
/** The same, cut into parts that share their data but can be left out one by one. */
export function facadeParts(f: Facades) {
  const all = facadeGeometry(f)
  return f.parts.map((p) => {
    const g = new THREE.BufferGeometry()
    for (const [k, a] of Object.entries(all.attributes)) g.setAttribute(k, a)
    g.setIndex(all.index)
    g.setDrawRange(p.start, p.count)
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(p.ball[0], p.ball[1], p.ball[2]), p.ball[3])
    g.userData = p
    return g
  })
}
