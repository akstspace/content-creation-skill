import type { Prop } from './props'
import { Do } from './walkers'
import { CLOTHES, HEADS, type Who } from './wardrobe'

/**
 * Who is seen where, how often, and in what: people as one meets them on an ordinary day. Faces (HEADS) and clothes
 * (CLOTHES) are mixed freely; every face also comes in slightly different proportions, skin and hair.
 */
type Share = Record<string, number>
/** A way to dress. Colours are sRGB, 0 keeps the pictured one; a pattern is its number in the shader plus its size (.0-.9). */
interface Dress {
  wear: string; up?: number[]; low?: number[]; print?: number[]; lowPrint?: number[]
  /** only for these heads */ heads?: string[]
  /** things: chance, which, colours */ with?: [number, Prop, number[]][]
  /** scarf, shawl, end of a sari or straps, with its colours (none: that of the upper garment) */ stole?: [Kind, number[]?, number[]?]
  still?: boolean; ride?: boolean; pace?: [number, number]; small?: number; girth?: [number, number]; rough?: number
}
type Kind = 'scarf' | 'shawl' | 'pallu' | 'strap' | 'straps'
const STOLES: Record<Kind, [number, number, number]> = { scarf: [0.15, 0.034, 0.36], shawl: [0.26, 0.012, 0.42], pallu: [0.24, 0.012, 0.5], strap: [0.028, 0.006, 0], straps: [0.042, 0.011, 0] }

const EARTH = [0x6d5b45, 0x8a7a5e, 0x55503f, 0x3d3a34, 0xa08b6a], DENIM = [0, 0, 0x2f3f5a, 0x1e2736, 0x6f87a3, 0x23262b]
const SOFT = [0xd9d6cd, 0xb9c4cc, 0x9aa7a0, 0xc7b39a, 0x8fa0b5, 0xb58f86, 0xcfc8d6], BRIGHT = [0xc23a5a, 0xd9822b, 0x2a7fb0, 0x3f8f4f, 0xe0b53a, 0x7a3f92, 0xd15c8a, 0x1f8a83]
const WHITE = [0xece9e1, 0xe6e2d6, 0xf0eee8], COAT = [0x16171a, 0x1d1f25, 0x24262b, 0x1b2638, 0x4a3a2c, 0x5d5f63, 0x2c332c, 0x77583a], JACKET = [0x1a1c20, 0x22304a, 0x2f3b2f, 0x6b2027, 0x8a6a1f, 0x3b4149, 0x10131a], WET = [0xc79a2a, 0x24405f, 0x8f3429, 0x35574a, 0x2a2d33, 0x5f7a8a, 0xb5622e, 0x3b4a5e]
const PACK = [0x1d2430, 0x2f3b2e, 0x5a2626, 0x30343a, 0x6d5a40, 0x33506b], BAG = [0x1d1b1a, 0x4b3120, 0x7a4f2c, 0x2b2d33, 0x5e2630], CLOTH_BAG = [0xd9cdb0, 0xcfc4ac, 0x2a2c30, 0x7f8f7c], KNIT = [0x1c1e23, 0x7c2430, 0x3a4a5e, 0xa88b52, 0x55595f, 0x2f4a3c], SPECS = [0x17181a, 0x3a2418, 0x55585c]

const DRESS: Record<string, Dress> = {
  shirt: { wear: 'man-shirt', up: [0, ...SOFT, 0xe9e8e2, 0xe9e8e2, 0x44546a], low: [0, 0, 0x2b3146, 0x6a5d49, 0x1f1f22], print: [0, 0, 0, 1.2, 2.3, 1.7], still: true, ride: true, with: [[0.2, 'glasses', SPECS], [0.12, 'brief', BAG]] },
  office: { wear: 'man-shirt', up: [0xe9e8e2, 0xe9e8e2, 0xd6dde4], low: [0x1d1f25, 0x22262f], still: true, with: [[0.35, 'glasses', SPECS], [0.4, 'brief', BAG]] },
  satchel: { wear: 'man-shirt', up: [0x7d8a94, 0x39465a, 0x6b2f2f, 0x54614f, 0xb79f82], low: [0x2b3146, 0x6a5d49, 0x23262b], print: [0, 3.4, 2.5, 0], stole: ['strap', BAG], with: [[1, 'sling', BAG]], ride: true },
  packed: { wear: 'man-hoodie', up: [0, 0x2a2c31, 0x33405e, 0x6e2f33, 0x3d5344, 0xcfc8ba], low: DENIM, stole: ['straps', PACK], with: [[1, 'pack', PACK], [0.3, 'phones', [0x17181a, 0xd8d5cd]]], ride: true },
  suit: { wear: 'man-suit', up: [0, 0, 0x2c2c30, 0x3b3d42, 0x24262b, 0x4a4c50], with: [[0.55, 'brief', [0x17171a, 0x2a1c14]]], still: true },
  coat: { wear: 'coat', up: COAT, low: [0, 0x23252b, 0x33363c], with: [[0.15, 'brief', BAG]], pace: [1.1, 1.5] },
  scarfed: { wear: 'coat', up: COAT, low: [0, 0x23252b], stole: ['scarf', KNIT, [0, 0, 1.9, 3.2]], with: [[0.3, 'beanie', KNIT]] },
  elder: { wear: 'man-coat', up: [0, 0x26303f, 0x3d3128], low: [0, 0x23252b], heads: ['man-coat', 'man-shirt', 'man-suit', 'man-kurta'], pace: [0.8, 1.05] },
  hoodie: { wear: 'man-hoodie', up: [0, 0, 0x2a2c31, 0x33405e, 0x6e2f33, 0x3d5344, 0xb08a3c, 0xcfc8ba], low: DENIM, still: true, ride: true, with: [[0.22, 'cap', [0x1b1d22, 0x27375a, 0x6b2027, 0xc9c2b2]], [0.12, 'phones', [0x17181a]]] },
  polo: { wear: 'man-polo', up: [0, 0x27375a, 0x7c2f30, 0x2b2c30, 0x4d6b80, 0x8a8f94, 0xe3e0d8], low: [0, 0x4c4f56, 0x8b7a5f, 0x3a4258], print: [0, 0, 4.6, 0], still: true, ride: true, girth: [0.86, 1.02], with: [[0.15, 'shades', [0x1a1a1c]]] },
  casual: { wear: 'man-casual', up: [0, 0x3f5d7d, 0x4d6b52, 0x8c8478, 0xb78a45, 0x6c7f95, 0xd8d3c6, 0x2d3440], low: [0, 0, 0x2c2d31, 0x6a604f, 0x47566d], print: [0, 0, 3.3, 2.2, 1.5, 0], still: true, ride: true, with: [[0.12, 'glasses', SPECS], [0.1, 'cap', [0x1b1d22, 0x31466b, 0x7a2b2b]]] },
  breezy: { wear: 'man-casual', up: [0x2a5f7a, 0x7a3040, 0x2f6b4a, 0xc2803a, 0x24304a], low: [0xa08b6a, 0x4c4f56, 0xb8b0a0], print: [5.6, 5.9, 5.3], still: true, with: [[0.4, 'shades', [0x1a1a1c, 0x3a2418]]] },
  tourist: { wear: 'man-tourist', up: [0, 0xd9d8d2, 0x7f97a8, 0x9a5b45, 0x5c6b57], low: [0, 0x8c7d63, 0x3e4350] },
  worker: { wear: 'man-worker', heads: ['man-worker'] },
  puffer: { wear: 'puffer', up: JACKET, low: DENIM, rough: 0.6, ride: true, with: [[0.45, 'beanie', KNIT], [0.1, 'phones', [0x17181a]]] },
  rain: { wear: 'rain', up: WET, low: DENIM, rough: 0.5, ride: true, with: [[0.12, 'cap', [0x1b1d22, 0x27375a]]] },
  hiker: { wear: 'rain', up: WET, low: EARTH, rough: 0.5, stole: ['straps', PACK], with: [[1, 'pack', PACK]] },
  pupil: { wear: 'man-shirt', up: WHITE, low: [0x1d2230, 0x23252b], heads: ['man-suit', 'man-casual', 'man-hoodie'], small: 0.93, girth: [0.84, 0.9], stole: ['straps', [0x1d2430, 0x1a1b1f]], with: [[1, 'pack', [0x1d2430, 0x1a1b1f, 0x5a2626]]] },
  kurta: { wear: 'kurta', up: [0xebe8df, 0xebe8df, 0xa9bccb, 0xc9a35d, 0x9fae93, 0xb98a7a, 0x39465a, 0x6f8aa0], low: [0xeae7de, 0xeae7de, 0xd6cfc0], print: [0, 0, 1.1, 0], still: true, with: [[0.12, 'glasses', SPECS]] },
  prayer: { wear: 'kurta', up: [0xefede6, 0xe3e6ea, 0xb9c2c0, 0x8f9aa3], low: [0xeae7de, 0x3b3f45], with: [[1, 'kufi', [0xf0eee8, 0xe2dccb, 0x33415a]]] },
  dhoti: { wear: 'dhoti', up: [0xe9e6dc, 0xcfd6d8, 0xb9c4cc, 0xd8c9a8], low: [0xece8dc, 0xe6e0cf], print: [0, 0, 1.4], heads: ['man-kurta', 'man-casual', 'man-polo'], with: [[0.4, 'turban', [0xefeade, 0xc2602a, 0xb03040]]] },
  lungi: { wear: 'dhoti', up: [0xd8d2c2, 0x9fb0bd, 0xb58f6a, 0xe9e6dc], low: [0x35557a, 0x7a3a3a, 0x35604a, 0x8a8f94], lowPrint: [3.8, 2.9, 3.5] },
  sikh: { wear: 'man-casual', up: [0x9fb0bd, 0x3f5d7d, 0xd8d3c6, 0x6c4a3a], low: [0x2c2d31, 0x47566d], print: [0, 1.4, 0], heads: ['beard', 'man-kurta'], with: [[1, 'turban', [0x25355c, 0xb0642a, 0x6b2530, 0x16181c, 0xc4a052]]], still: true, ride: true },
  kandura: { wear: 'kandura', up: [0xf0eee8, 0xf0eee8, 0xf0eee8, 0xe0d8c6], low: [0xf0eee8], heads: ['beard', 'man-polo', 'man-kurta'], with: [[1, 'ghutra', [0xf0eee8, 0xf0eee8, 0xa52a2c]], [0.9, 'agal', [0xffffff]]], pace: [0.95, 1.3] },
  thobe: { wear: 'kandura', up: [0xe9e6dc, 0xd6cfbd, 0xb9c0c2, 0x8d97a0, 0x5f5a50], low: [0xeae7de], with: [[0.75, 'kufi', [0xf0eee8, 0x26282c, 0xd9cdb0]]], pace: [0.95, 1.3] },
  boubou: { wear: 'kandura', up: [0x2a6fa0, 0xe9e6dc, 0x7a3f92, 0x2f7f5a, 0xc99a2e, 0x24304a], low: [0xeae7de], print: [0, 5.8, 9.7, 0], girth: [1.05, 1.15], with: [[0.7, 'kufi', [0xf0eee8, 0x24304a, 0x7a2b2b]]] },
  monk: { wear: 'robe', up: [0xc2691c, 0xb3591a, 0xa8561f], low: [0xb3591a], heads: ['monk'], pace: [0.85, 1.05] },
  batik: { wear: 'man-shirt', up: [0x5a3a24, 0x2f3f5a, 0x6b2f33, 0x37503f], low: [0x1f1f22, 0x2b3146], print: [5.3, 5.5, 9.3], still: true, with: [[0.4, 'songkok', [0x121214]]] },

  trench: { wear: 'coat-f', up: [0xb99d7c, 0xb99d7c, 0x2b2c31, 0x34405a, 0x5e5d45, 0x9d9a93, 0xd8cfbf], low: [0, 0x3b3f4a], stole: ['strap', BAG], with: [[1, 'sling', BAG], [0.12, 'glasses', SPECS]] },
  longcoat: { wear: 'coat-f', up: COAT, low: [0, 0x23252b], stole: ['scarf', [...KNIT, 0xc9b8a0], [0, 0, 3.3]], with: [[0.35, 'beanie', KNIT], [0.25, 'tote', CLOTH_BAG]] },
  dress: { wear: 'woman-dress', up: [0, 0x24345a, 0x6b2530, 0x26262a, 0x2f6670], still: true, ride: true, with: [[0.3, 'tote', CLOTH_BAG], [0.35, 'shades', [0x1a1a1c, 0x3a2418]], [0.5, 'studs', [0xc9a24a, 0xd8d8dc]]] },
  frock: { wear: 'dress-f', up: [...BRIGHT, ...SOFT], print: [5.5, 5.9, 6.5, 0, 1.6, 6.9], still: true, ride: true, with: [[0.2, 'sunhat', [0xd9bd84, 0xe6dcc6]], [0.3, 'tote', CLOTH_BAG], [0.5, 'studs', [0xc9a24a, 0xd8d8dc]]] },
  jogger: { wear: 'woman-jogger', up: [0, 0xc2552f, 0x5a5f68, 0x3f51a0, 0xd8d8d2], pace: [2.4, 3], ride: true, with: [[0.3, 'phones', [0x17181a, 0xd8d5cd]]] },
  tee: { wear: 'woman-jogger', up: [0xe3e0d8, 0x2b2d33, 0x7d8ea3, 0xb58f86, 0x4d6b52, 0xd9a441], low: [0, 0x2f3f5a, 0x1e2736], print: [0, 0, 4.4, 0], still: true, ride: true, with: [[0.35, 'tote', CLOTH_BAG], [0.2, 'cap', [0xe0dccf, 0x1b1d22, 0x31466b]], [0.2, 'shades', [0x1a1a1c]]] },
  granny: { wear: 'woman-elder', up: [0, 0x7d8ea3, 0x8f4a4a, 0x6b8069, 0xbcaea0], low: [0, 0x4a4a50, 0x5a4636], heads: ['woman-elder', 'woman-sari', 'woman-trench'], pace: [0.75, 1], with: [[0.35, 'paper', [0xb08d62, 0xd8d4c8]]] },
  blazer: { wear: 'woman-blazer', up: [0, 0x4b5a78, 0xb79f82, 0x5f6f62, 0x3b3c41, 0x1f2229], low: [0, 0x2a2b2f, 0x55565c], still: true, ride: true, with: [[0.3, 'brief', BAG], [0.25, 'glasses', SPECS], [0.5, 'studs', [0xc9a24a, 0xd8d8dc]]] },
  denim: { wear: 'woman-denim', up: [0, 0, 0x3a3f49, 0x7f97b5, 0x8a7a5c], low: [0, 0, 0x3a4c6e], still: true, ride: true, stole: ['strap', BAG], with: [[1, 'sling', BAG]] },
  student: { wear: 'woman-denim', up: [0, 0x6b2f33, 0x3d5344, 0xb08a3c], low: [0, 0x2f3f5a], ride: true, stole: ['straps', PACK], with: [[1, 'pack', PACK], [0.25, 'phones', [0xd8d5cd, 0x17181a]]] },
  pufferF: { wear: 'puffer-f', up: [...JACKET, 0xc9b8a0, 0x8a4a5a], low: DENIM, rough: 0.6, ride: true, with: [[0.4, 'beanie', KNIT]] },
  rainF: { wear: 'rain-f', up: WET, low: DENIM, rough: 0.5, ride: true, with: [[0.25, 'tote', CLOTH_BAG]] },
  modest: { wear: 'modest', up: [0x3d5872, 0x7a4a45, 0x6e6a78, 0x8c7a58, 0x4f5b3f, 0x24262b, 0xa8907a], low: [0, 0x2a2b2f], heads: ['woman-hijab'], still: true, with: [[0.3, 'tote', [0x1d1b1a, 0x7a4f2c]]] },
  abaya: { wear: 'abaya', up: [0x101012, 0x101012, 0x141418, 0x2b2a30], low: [0x101012], heads: ['woman-hijab'], stole: ['strap', BAG], with: [[1, 'sling', BAG]] },
  jilbab: { wear: 'abaya', up: [0x4a5a6b, 0x7a5a50, 0x5d6b58, 0x8a7a94, 0x3a3440], low: [0x1c1d21], heads: ['woman-hijab'] },
  sari: { wear: 'sari', up: [0x8e2f38, 0xb4752a, 0x5a3a78, 0x2f6b3e, 0x2c4a8c, 0xa83f68, 0x1f7f86, 0xc9a24a], print: [0, 6.6, 5.4, 9.5, 0], heads: ['woman-sari', 'woman-kurti'], stole: ['pallu'], still: true, pace: [0.85, 1.15], with: [[0.8, 'studs', [0xc9a24a]], [0.25, 'tote', [0x5a3a24, 0x7f8f7c, 0x2a2c30]]] },
  kurti: { wear: 'woman-kurti', up: [0, 0x2f7f86, 0xb0503a, 0x3e5a99, 0x5f8a4a, 0xa83f58], heads: ['woman-kurti', 'woman-sari'], still: true, ride: true, with: [[0.8, 'studs', [0xc9a24a]], [0.3, 'tote', CLOTH_BAG]] },
  salwar: { wear: 'kurti', up: [...BRIGHT, 0x2f7f86, 0xb8b0c8], low: [0xeae7de, 0x2b2d33, 0xd9b98a], print: [0, 6.4, 5.4, 9.3], stole: ['shawl', [0xe6d9c0, 0xb03a55, 0x2f7f86, 0xd9a441, 0xe9e6dc]], still: true, with: [[0.7, 'studs', [0xc9a24a]]] },
  girl: { wear: 'school', up: [0x1f2638, 0x1f2638, 0x23252b], low: [0x1f2638, 0x30333a], lowPrint: [0, 3.2, 0], heads: ['woman-trench', 'woman-kurti'], small: 0.94, girth: [0.86, 0.92], stole: ['straps', [0x1a1b1f, 0x4b3120]], with: [[1, 'pack', [0x1a1b1f, 0x4b3120, 0x1d2430]]] },
  wax: { wear: 'dress-f', up: [0xd9822b, 0x2a7fb0, 0xc23a5a, 0x3f8f4f, 0xe0b53a], print: [5.9, 9.8, 6.9, 5.7], heads: ['woman-blazer', 'woman-jogger'], still: true, with: [[0.8, 'studs', [0xc9a24a]]] },
}

/** Hair, sRGB: what grows there */
const BLACK = [0x14110f, 0x14110f, 0x1c1512], BROWN = [0, 0, 0x2a1c14, 0x4a3120, 0x6b4a2c], FAIR = [0, 0x4a3120, 0x8a6238, 0xb08a52, 0x6b4a2c, 0x7a3a1c], ASIA = [0, 0, 0, 0x2a1c14, 0x3a2418], GREY = [0x8a8783, 0xb5b2ac, 0x5f5c59]
const EUROPE = { 'man-shirt': 5, shorn: 1.6, 'man-coat': 1.4, 'man-tourist': 1.2, 'man-hoodie': 1, 'man-polo': 0.8 }, EUROPA = { 'woman-dress': 4, 'woman-denim': 3, 'woman-elder': 1.5, 'woman-blazer': 0.8, 'woman-jogger': 0.7, 'woman-trench': 0.5, 'woman-hijab': 0.6 }
const MIXED = { 'man-shirt': 3, 'man-hoodie': 2.2, 'man-polo': 2.2, shorn: 1, 'man-suit': 1, 'man-casual': 0.9, 'man-coat': 0.8, 'man-tourist': 0.8, 'man-worker': 0.3 }, MIXTA = { 'woman-dress': 2.4, 'woman-blazer': 1.8, 'woman-jogger': 1.6, 'woman-trench': 1.3, 'woman-denim': 1.6, 'woman-kurti': 0.6, 'woman-elder': 0.8, 'woman-hijab': 0.4 }
const LATIN = { 'man-polo': 4, 'man-shirt': 1.6, 'man-tourist': 1.4, 'man-hoodie': 1.2, shorn: 0.5 }, LATINA = { 'woman-dress': 2, 'woman-jogger': 1.6, 'woman-denim': 1.2, 'woman-blazer': 1.2, 'woman-kurti': 1.4, 'woman-elder': 0.6 }
const DESI = { 'man-casual': 4, 'man-kurta': 2.6, beard: 0.4 }, DESIA = { 'woman-kurti': 3, 'woman-sari': 3 }, EAST = { 'man-suit': 4, 'man-tourist': 0.3 }, EASTA = { 'woman-trench': 5 }, ORIENT = { 'man-polo': 2.2, 'man-kurta': 1.2, 'man-tourist': 0.8, beard: 2.6, 'man-shirt': 1 }, ORIENTA = { 'woman-hijab': 2 }, BLACKS = { 'man-hoodie': 4 }, BLACKA = { 'woman-blazer': 2, 'woman-jogger': 2 }

interface Place {
  /** faces and dress of the men and of the women */ men: Share; women: Share; him: Share; her: Share
  /** women's share of the street */ women50?: number
  hair?: number[]; /** share in a mask */ masks?: number; /** skin against the pictures, average and spread */ skin?: [number, number]
  /** the climate is warm all year: no coats, whatever the month */ warm?: boolean
}
const NORTH: Place = { men: EUROPE, women: EUROPA, hair: FAIR, him: { rain: 2.4, coat: 1.4, shirt: 1.4, hoodie: 1.6, packed: 1.2, scarfed: 0.8, elder: 0.8, casual: 0.8, satchel: 0.8, tourist: 0.4, puffer: 0.8 }, her: { rainF: 2, denim: 2, trench: 1.4, longcoat: 1, dress: 1, student: 1, granny: 0.8, blazer: 1, modest: 0.45, tee: 0.8, pufferF: 0.6 } }
const MIDDLE: Place = { men: EUROPE, women: EUROPA, hair: BROWN, him: { shirt: 2, hoodie: 1.4, coat: 1, satchel: 1, packed: 1, casual: 1, suit: 0.6, elder: 0.8, polo: 0.8, tourist: 0.7, rain: 0.5 }, her: { denim: 1.6, dress: 1.8, trench: 1.4, blazer: 1.4, frock: 1, student: 0.8, granny: 0.9, tee: 1.2, modest: 0.5, longcoat: 0.5 } }
const SOUTH: Place = { men: { ...EUROPE, 'man-polo': 2.4 }, women: EUROPA, hair: BROWN, him: { shirt: 1.8, polo: 2, casual: 1.4, suit: 0.6, breezy: 0.6, hoodie: 0.8, elder: 0.7, tourist: 1.4, satchel: 0.8 }, her: { frock: 2, dress: 2, tee: 1.6, blazer: 1.2, denim: 1, granny: 1, trench: 0.6 } }
const BRITAIN: Place = { men: { ...EUROPE, 'man-hoodie': 1.6, 'man-casual': 1.4 }, women: { ...EUROPA, 'woman-blazer': 1.4, 'woman-kurti': 0.7, 'woman-hijab': 0.9 }, hair: BROWN, him: { rain: 1.6, coat: 1.8, scarfed: 0.8, shirt: 1.4, hoodie: 1.6, packed: 1, suit: 1, elder: 0.8, casual: 0.8, satchel: 0.7 }, her: { trench: 2, rainF: 1.4, denim: 1.6, longcoat: 1.2, blazer: 1.4, dress: 0.8, modest: 0.8, granny: 0.8, student: 1, tee: 0.6 } }
const AMERICA: Place = { men: MIXED, women: MIXTA, hair: BROWN, him: { hoodie: 2.4, casual: 1.6, polo: 1.8, shirt: 1.4, packed: 1.2, worker: 0.5, satchel: 0.6, tourist: 0.5 }, her: { tee: 2.4, denim: 1.6, jogger: 1, blazer: 1.4, frock: 1, dress: 0.8, student: 1 } }
/** The big cities of the northeast: dark coats, a coffee in the hand. */
const YORK: Place = { men: MIXED, women: MIXTA, hair: BROWN, him: { coat: 3, scarfed: 1.6, puffer: 1.8, suit: 0.9, hoodie: 1.2, packed: 1, worker: 0.5, shirt: 0.5 }, her: { longcoat: 3, pufferF: 1.8, trench: 1.2, blazer: 1, denim: 0.9, jogger: 0.5, student: 0.7 } }
const LATINO: Place = { men: LATIN, women: LATINA, hair: BLACK, warm: true, him: { polo: 2.4, casual: 1.8, shirt: 1.2, hoodie: 1, breezy: 0.7, worker: 0.6, packed: 0.6 }, her: { tee: 2, frock: 2, dress: 1, denim: 1, blazer: 1, student: 0.7, granny: 0.6 }, skin: [-0.03, 0.12] }
const BRAZIL: Place = { ...LATINO, men: { 'man-polo': 2, 'man-hoodie': 2.4, 'man-shirt': 1.4, 'man-tourist': 1.6, shorn: 0.6 }, women: { 'woman-jogger': 2, 'woman-blazer': 1.6, 'woman-dress': 1.6, 'woman-kurti': 0.8, 'woman-denim': 0.8, 'woman-elder': 0.4 }, him: { polo: 2, casual: 2, breezy: 1.4, tourist: 1, shirt: 0.8, jogger: 0, hoodie: 0.6 }, her: { tee: 2.4, frock: 2.4, jogger: 1, dress: 0.8, blazer: 0.7 } }
const INDIA: Place = { men: DESI, women: DESIA, hair: BLACK, warm: true, women50: 0.42, him: { casual: 3, shirt: 1.6, kurta: 1.8, dhoti: 0.8, lungi: 0.5, sikh: 0.5, prayer: 0.5, pupil: 0.8, polo: 0.8, office: 0.7, worker: 0 }, her: { sari: 3, salwar: 2.4, kurti: 2, girl: 0.7, modest: 0.5, tee: 0.4 }, skin: [-0.05, 0.16] }
const PAKISTAN: Place = { ...INDIA, women50: 0.32, men: { 'man-kurta': 3, 'man-casual': 2.4, beard: 0.6 }, women: { 'woman-kurti': 3, 'woman-hijab': 1 }, him: { kurta: 4, prayer: 1.6, casual: 1.4, shirt: 0.8, pupil: 0.6 }, her: { salwar: 4, modest: 1, abaya: 0.8, girl: 0.4 } }
const BENGAL: Place = { ...INDIA, him: { casual: 2.6, lungi: 2, shirt: 1.4, prayer: 1, pupil: 0.6 }, her: { sari: 2, salwar: 2.6, modest: 1, abaya: 0.5 } }
const LANKA: Place = { ...INDIA, him: { shirt: 2, casual: 2, lungi: 1.6, pupil: 0.8, prayer: 0.3, monk: 0.2 }, her: { sari: 1.8, frock: 1.4, salwar: 1, tee: 0.8, girl: 0.8 } }
const NIPPON: Place = { men: EAST, women: EASTA, hair: ASIA, masks: 0.3, him: { suit: 3, office: 1.4, coat: 0.7, hoodie: 0.9, casual: 0.8, packed: 0.8, pupil: 0.9, shirt: 0.6 }, her: { trench: 2.2, blazer: 1.2, frock: 1, girl: 1.1, tee: 0.8, longcoat: 0.6, denim: 0.7, granny: 0.6 } }
const KOREA: Place = { ...NIPPON, masks: 0.18, him: { hoodie: 1.6, suit: 1.6, coat: 1.6, puffer: 0.8, casual: 1, packed: 1, pupil: 0.6 }, her: { trench: 2, longcoat: 1.4, blazer: 1.2, tee: 1, frock: 0.8, girl: 0.8, denim: 0.9 } }
const CHINA: Place = { ...NIPPON, masks: 0.14, him: { casual: 1.8, polo: 1.8, hoodie: 1.2, shirt: 1.2, puffer: 0.8, suit: 0.7, packed: 1, pupil: 0.4 }, her: { tee: 1.8, frock: 1.4, trench: 1.2, denim: 1.2, blazer: 1, pufferF: 0.7, granny: 0.8 } }
const SIAM: Place = { men: { 'man-suit': 3, 'man-polo': 1.4, monk: 0.4, 'man-tourist': 0.6 }, women: { 'woman-trench': 3, 'woman-kurti': 1 }, hair: BLACK, warm: true, masks: 0.12, him: { casual: 2, polo: 1.8, office: 1, monk: 0.8, pupil: 0.8, shirt: 1, tourist: 0.8, breezy: 0.5 }, her: { tee: 2, frock: 1.8, blazer: 0.8, girl: 1, denim: 0.4 }, skin: [-0.12, 0.12] }
const VIET: Place = { ...SIAM, him: { casual: 2, polo: 1.6, office: 1, pupil: 0.6, shirt: 1.2 }, her: { tee: 1.8, frock: 1.8, blazer: 0.8, straw: 1.2 } }
const MALAY: Place = { men: { 'man-suit': 2, 'man-polo': 2, 'man-casual': 1 }, women: { 'woman-hijab': 2, 'woman-trench': 1.2, 'woman-kurti': 0.8 }, hair: BLACK, warm: true, him: { batik: 2.4, polo: 1.6, casual: 1.6, prayer: 0.6, office: 0.8, pupil: 0.6 }, her: { modest: 2.4, jilbab: 1.4, tee: 1, frock: 1, blazer: 0.5 }, skin: [-0.12, 0.12] }
const CITYSTATE: Place = { ...SIAM, men: { 'man-suit': 3, 'man-casual': 1.4, 'man-polo': 1.2, 'man-shirt': 0.6 }, women: { 'woman-trench': 3, 'woman-kurti': 1, 'woman-hijab': 0.8 }, him: { polo: 2, casual: 1.6, office: 1.8, shirt: 1, tourist: 0.5, pupil: 0.5 }, her: { tee: 2, frock: 1.6, blazer: 1.4, modest: 0.7, salwar: 0.4 }, skin: [-0.06, 0.12] }
const TURKEY: Place = { men: { 'man-shirt': 2.4, 'man-polo': 2.4, 'man-coat': 1, 'man-tourist': 0.8 }, women: { 'woman-hijab': 3, 'woman-dress': 1.6, 'woman-denim': 1.6, 'woman-kurti': 1, 'woman-elder': 0.6 }, hair: BROWN, him: { shirt: 2, casual: 1.4, polo: 1.2, suit: 0.8, coat: 1, elder: 0.8, hoodie: 0.8, tourist: 0.5 }, her: { modest: 2.4, jilbab: 0.7, denim: 1.4, frock: 1.2, trench: 1.2, blazer: 1, tee: 1 } }
const GULF: Place = { men: ORIENT, women: ORIENTA, hair: BLACK, warm: true, women50: 0.32, him: { kandura: 4, thobe: 0.6, polo: 1.2, shirt: 1.4, casual: 1.2, suit: 0.5, worker: 0.6, kurta: 0.7, office: 0.5 }, her: { abaya: 4, modest: 1.4, blazer: 0.6, frock: 0.6 } }
const LEVANT: Place = { men: ORIENT, women: { 'woman-hijab': 3, 'woman-dress': 1, 'woman-kurti': 1.4 }, hair: BLACK, women50: 0.4, him: { shirt: 2, polo: 1.8, casual: 1.6, suit: 0.7, thobe: 0.8, hoodie: 0.7 }, her: { modest: 2.4, jilbab: 1.2, abaya: 0.8, denim: 0.8, frock: 0.8, blazer: 0.7 } }
const MAGHREB: Place = { ...LEVANT, warm: true, him: { polo: 1.8, shirt: 1.6, casual: 1.4, thobe: 1.8, prayer: 0.6, hoodie: 0.7, tourist: 0.4 }, her: { jilbab: 2.4, modest: 2, frock: 0.8, denim: 0.6 } }
const IRAN: Place = { ...LEVANT, her: { modest: 3.4, abaya: 1.4, jilbab: 0.8 } }
const SAHEL: Place = { men: BLACKS, women: { ...BLACKA, 'woman-hijab': 1 }, hair: BLACK, warm: true, him: { boubou: 3, casual: 1.8, polo: 1.4, shirt: 1.4, prayer: 0.7 }, her: { wax: 3, frock: 1, jilbab: 0.9, tee: 0.9, blazer: 0.6 }, skin: [-0.1, 0.14] }
const AFRICA: Place = { men: BLACKS, women: BLACKA, hair: BLACK, warm: true, him: { shirt: 2, casual: 1.8, polo: 1.8, hoodie: 1, suit: 0.8, office: 0.8, worker: 0.3, pupil: 0.6, packed: 0.6 }, her: { wax: 2, frock: 1.6, blazer: 1.6, tee: 1.4 }, skin: [-0.08, 0.14] }
const CAPE: Place = { ...AFRICA, men: { 'man-hoodie': 3, 'man-shirt': 1, 'man-polo': 0.6, 'man-casual': 0.4 }, women: { ...BLACKA, 'woman-dress': 0.8, 'woman-kurti': 0.4, 'woman-denim': 0.5 }, warm: false }
const DOWNUNDER: Place = { ...AMERICA, men: { ...EUROPE, 'man-suit': 0.8, 'man-casual': 0.7 }, women: { ...EUROPA, 'woman-trench': 1, 'woman-kurti': 0.5 }, hair: FAIR, him: { casual: 1.8, polo: 1.4, shirt: 1.4, breezy: 0.7, tourist: 1, hoodie: 1.2, packed: 0.8 }, her: { tee: 2, frock: 1.8, dress: 1, denim: 1.2, jogger: 0.8, blazer: 0.8, student: 0.6 } }
const RUSSIA: Place = { ...NORTH, him: { puffer: 1.8, coat: 1.8, scarfed: 1, hoodie: 1.2, shirt: 1, casual: 1, elder: 0.7 }, her: { pufferF: 1.6, longcoat: 1.8, trench: 1, dress: 1, denim: 1.2, granny: 0.9, blazer: 0.8 } }
const ALPS: Place = { ...MIDDLE, him: { ...MIDDLE.him, hiker: 1.2, rain: 1 }, her: { ...MIDDLE.her, rainF: 0.9 } }

const PLACES: [string, Place][] = [
  ['NL DE BE LU AT CZ PL SK HU SI', MIDDLE], ['DK SE NO FI IS FO EE LV LT AX SJ GL', NORTH], ['CH LI AD', ALPS], ['FR MC', MIDDLE], ['GB IE IM JE GG', BRITAIN], ['ES IT PT GR HR MT CY SM VA ME AL MK BA RS BG RO GI', SOUTH], ['RU BY UA MD KZ MN', RUSSIA],
  ['US CA', AMERICA], ['AU NZ', DOWNUNDER], ['MX GT HN SV NI CR PA CO EC PE BO VE PY CL', LATINO], ['AR UY', { ...SOUTH, hair: BROWN }], ['BR CU DO PR JM TT HT BB BS CV', BRAZIL],
  ['IN NP BT', INDIA], ['PK AF', PAKISTAN], ['BD', BENGAL], ['LK MV', LANKA], ['JP', NIPPON], ['KR KP', KOREA], ['CN TW HK MO', CHINA], ['TH KH LA MM', SIAM], ['VN PH TL', VIET], ['MY ID BN', MALAY], ['SG', CITYSTATE],
  ['TR AZ GE AM XK UZ TM KG TJ', TURKEY], ['AE SA QA KW BH OM YE', GULF], ['EG JO IQ SY LB PS IL LY', LEVANT], ['IR', IRAN], ['MA TN DZ EH', MAGHREB], ['SN ML NE BF NG GM GN MR TD CI BJ TG SD DJ SO', SAHEL], ['ZA NA BW', CAPE],
  ['KE TZ UG GH ET RW ZW ZM MW MZ AO CM CD CG GA MG BI SL LR ER SS CF', AFRICA],
]
const OF = new Map(PLACES.flatMap(([codes, p]) => codes.split(' ').map((c) => [c, p] as const)))
/** The straw cone of the paddies and the markets; here because it needs `tee`. */
DRESS.straw = { ...DRESS.tee, with: [[1, 'nonla', [0xdcc792]], [0.4, 'tote', CLOTH_BAG]] }

/** Countries where traffic keeps left. */
export const keepsLeft = (code: string) => ['GB', 'IE', 'JP', 'IN', 'PK', 'BD', 'LK', 'NP', 'BT', 'AU', 'NZ', 'ZA', 'NA', 'BW', 'ZW', 'ZM', 'MW', 'MZ', 'KE', 'TZ', 'UG', 'TH', 'SG', 'HK', 'MO', 'MY', 'ID', 'BN', 'MT', 'CY', 'JM', 'TT', 'BB', 'MV', 'TL', 'IM', 'JE', 'GG'].includes(code.toUpperCase())

/** One body of the cast: whose head, which clothes, and what may vary from one person to the next. */
export interface Member extends Who {
  weight: number; women: boolean; dress: Dress
  /** Hair colours, 0 as pictured; skin against the picture */ hair: number[]; skin: [number, number]
}
/** Where: ISO code; lat and lon choose between regions and climates; month 0-11. */
export interface Where { code: string; lat?: number; lon?: number; month?: number }

/** Rough average temperature of a place in a month, degrees. */
export function warmth(lat: number, month: number) {
  const year = 27.5 - 0.0095 * Math.max(0, Math.abs(lat) - 12) ** 2 + (Math.abs(lat) > 40 ? 3 : 0), swing = Math.min(12, Math.abs(lat) * 0.22)
  return year + swing * Math.cos(((month - (lat >= 0 ? 6.5 : 0.5)) / 12) * Math.PI * 2)
}
/** What goes with a head scarf; what a grey head leaves to others */
const LONG = ['modest', 'abaya', 'jilbab', 'trench', 'longcoat', 'blazer', 'pufferF', 'rainF', 'denim'], YOUNG = ['jogger', 'student', 'tee', 'hoodie', 'packed', 'pupil', 'girl', 'denim', 'breezy', 'frock', 'dress', 'puffer', 'hiker']
const WINTER = ['coat', 'scarfed', 'puffer', 'longcoat', 'pufferF', 'elder'], SUMMER = ['dress', 'frock', 'polo', 'breezy', 'tourist', 'tee', 'casual']

/** Everybody who may turn up at a place: `bodies` of them out of at most `heads` faces and `clothes` ways to dress. */
export function castOf(w: Where, bodies = 22, heads = 12, clothes = 14): Member[] {
  const code = w.code.toUpperCase(), lat = w.lat ?? 45
  let P = OF.get(code) ?? MIDDLE
  if ((code === 'US' || code === 'CA') && w.lon !== undefined && lat > 38.5 && w.lon > -91) P = YORK
  let seed = 7 + code.charCodeAt(0) * 31 + (code.charCodeAt(1) || 0) * 17
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xffff) / 65536 }
  // The month moves the mixture, it does not empty the wardrobe: there is always somebody in a jacket.
  const t = P.warm || w.lat === undefined ? 20 : warmth(lat, w.month ?? 5), cold = Math.max(0, Math.min(1, (17 - t) / 14)), mild = P === YORK
  const season = (s: Share): Share => Object.fromEntries(Object.entries(s).filter(([k, v]) => v > 0 && DRESS[k]).map(([k, v]) => [k, v * (w.lat === undefined || mild ? 1 : WINTER.includes(k) ? 0.25 + 2 * cold : SUMMER.includes(k) ? 1.35 - 1.1 * cold : 1)]))
  const him = season(P.him), her = season(P.her), share = P.women50 ?? 0.5, nw = Math.round(bodies * share)
  const out: Member[] = [], usedHeads = new Map<string, number>(), usedClothes = new Map<string, number>()
  for (const [side, dresses, faces, n] of [['f', her, P.women, nw], ['m', him, P.men, bodies - nw]] as const) {
    const sum = Object.values(dresses).reduce((a, b) => a + b, 0), got = new Map<string, number>(), roomH = side === 'f' ? Math.ceil(heads * 0.46) : heads - Math.min(Math.ceil(heads * 0.46), new Set([...usedHeads.keys()]).size), roomC = side === 'f' ? Math.ceil(clothes * 0.48) : clothes - usedClothes.size, H = new Map<string, number>(), C = new Set<string>()
    const list = Object.entries(dresses).sort((a, b) => b[1] - a[1])
    for (let i = 0; i < n; i++) {
      // Whoever is furthest behind their share comes next.
      let best = '', most = -Infinity
      for (const [k, v] of list) { const d = DRESS[k]; if (!C.has(d.wear) && C.size >= roomC) continue; const lack = (v / sum) * (i + 1) - (got.get(k) ?? 0) + (got.has(k) ? 0 : 0.12); if (lack > most && (d.heads ? d.heads.some((h) => HEADS[h] && (H.has(h) || H.size < roomH)) : true)) { most = lack; best = k } }
      if (!best) break
      const d = DRESS[best]
      let face = '', least = Infinity
      const here = d.heads?.filter((h) => faces[h]), from: Share = d.heads ? Object.fromEntries((here!.length ? here! : d.heads).map((h) => [h, faces[h] ?? 0.5])) : faces
      for (const [h, v] of Object.entries(from)) {
        const spec = HEADS[h]
        if (!spec || (!H.has(h) && H.size >= roomH) || (!d.heads && spec.only)) continue
        if ((spec.pic === 'woman-hijab' && !LONG.includes(best)) || (spec.grey && YOUNG.includes(best))) continue
        // Nobody wears a hat on a hat, or a helmet with a dress.
        const clash = spec.hat && d.with?.some(([c, p]) => c === 1 && p !== 'pack' && p !== 'sling') ? 9 : 0, load = ((H.get(h) ?? 0) + 0.6 + clash + rnd() * 0.25) / v
        if (load < least) { least = load; face = h }
      }
      if (!face) face = [...H.keys()][0]
      got.set(best, (got.get(best) ?? 0) + 1); H.set(face, (H.get(face) ?? 0) + 1); C.add(d.wear); usedHeads.set(face, 1); usedClothes.set(d.wear, 1)
      const again = H.get(face)! - 1, g = d.girth ?? [0.94, 1.07], st = d.stole, S = st && STOLES[st[0]], covered = HEADS[face].pic === 'woman-hijab'
      out.push({
        head: face, wear: d.wear, women: side === 'f', dress: d, weight: dresses[best], girth: again || d.girth || HEADS[face].pic !== CLOTHES[d.wear].pic ? g[0] + (g[1] - g[0]) * rnd() : 1,
        // The first of each keeps the pictured face, the others are relatives.
        face: again ? i * 7 + again : 0, stole: st && !(covered && st[0] === 'scarf') ? { kind: st[0], width: S![0], thick: S![1], ends: S![2] } : undefined,
        mask: !!P.masks && !spec0(face) && (i * 0.618) % 1 < P.masks, hair: HEADS[face].grey ? GREY : P.hair ?? BROWN, skin: P.skin ?? [0, 0.1],
      })
    }
  }
  // A way to dress that several bodies share is not seen more often for it.
  const many = new Map<Dress, number>(); for (const m of out) many.set(m.dress, (many.get(m.dress) ?? 0) + 1)
  for (const m of out) m.weight /= many.get(m.dress)!
  return out
}
const spec0 = (h: string) => HEADS[h].pic === 'man-worker' || h === 'monk'
export const may = (m: Member, doing: Do) => (doing === Do.Sit ? !!m.dress.still : doing === Do.Ride ? !!m.dress.ride && !m.dress.with?.some(([c, p]) => c === 1 && (p === 'tote' || p === 'brief')) : true)
