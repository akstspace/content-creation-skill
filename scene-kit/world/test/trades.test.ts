import { expect, test } from 'vitest'
import { PICTURED, TRADES, dryAt, tradeOf, wordsOf } from '../src/world/details/trades'
import { CODES } from '../src/world/looks/borders'
import { ROOMS, ROOM_KINDS } from '../src/textures/openings'
import source from '../src/world/facade.ts?raw'

test('every country has a word for every trade, in letters of one script', () => {
  for (const c of CODES.split(' ')) {
    const w = wordsOf(c); expect(w.length, c).toBe(12); expect(new Set(w).size, c).toBe(12)
    const scripts = ['Latin', 'Cyrillic', 'Greek', 'Arabic', 'Hebrew', 'Devanagari', 'Bengali', 'Sinhala', 'Thai', 'Lao', 'Khmer', 'Myanmar', 'Han', 'Hangul', 'Armenian', 'Georgian', 'Ethiopic'].filter((s) => new RegExp(`\\p{Script=${s}}`, 'u').test(w.join('')))
    expect(scripts.length, `${c}: ${scripts}`).toBe(1)
  }
  expect(wordsOf('ar')[4]).toBe('ALMACÉN'); expect(wordsOf('eg')[5]).toBe('صيدلية'); expect(wordsOf('zz')[0]).toBe('BAKERY'); expect(dryAt('sa')).toBe(true); expect(dryAt('gb')).toBe(false)
})
test('rooms and trades are in the same order, and neighbours differ', () => {
  const [from, n] = ROOM_KINDS.shop, rooms = ROOMS.slice(from, from + n), same: Record<string, string> = { clothes: 'boutique' }
  expect(rooms.map((r) => r.slice(3))).toEqual(TRADES.map((t) => same[t] ?? t))
  for (let house = 0; house < 256; house += 5) for (let k = 0; k < 20; k++) expect(tradeOf(house, k, 50, -1, false)).not.toBe(tradeOf(house, k + 1, 50, -1, false))
  for (const t of Object.values(PICTURED)) expect(t).toBeLessThan(12)
  expect(source).toContain('* 7 + int(k) * 5 + front * 3) % 12')
})
