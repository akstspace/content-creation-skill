// Finding things by plain words. Used by the command line and by the stage itself, so it needs nothing.
/** Words people say for words the library uses */
const SAME = [
  ['car', 'automobile', 'auto', 'vehicle'], ['truck', 'lorry'], ['bin', 'trash', 'garbage', 'rubbish', 'waste', 'dustbin', 'litter'], ['bicycle', 'bike', 'cycle', 'pushbike'], ['motorbike', 'motorcycle', 'scooter', 'moped'],
  ['rickshaw', 'tuktuk', 'autorickshaw'], ['cab', 'taxi'], ['couch', 'sofa', 'settee'], ['chair', 'seat', 'stool'], ['table', 'desk'], ['lamp', 'light', 'lantern', 'streetlight'], ['mailbox', 'postbox', 'letterbox'], ['shop', 'stall', 'stand', 'kiosk', 'vendor', 'cart', 'hawker'],
  ['cafe', 'coffee', 'restaurant', 'terrace'], ['food', 'snack'], ['dog', 'puppy', 'hound'], ['cat', 'kitten', 'kitty'], ['cow', 'cattle', 'bull', 'ox'], ['chicken', 'hen', 'rooster', 'cock'], ['bird', 'fowl'], ['parrot', 'parakeet', 'budgie'], ['seagull', 'gull'], ['boat', 'ship', 'vessel'], ['yacht', 'sailboat'],
  ['tree', 'trees'], ['bush', 'shrub'], ['flower', 'flowers', 'blossom', 'bloom'], ['barrier', 'fence', 'roadblock', 'barricade'], ['phone', 'telephone', 'payphone'], ['fountain', 'tap', 'water'], ['underground', 'metro', 'subway'], ['pole', 'post', 'pillar', 'column'], ['computer', 'laptop', 'pc'], ['tv', 'television', 'screen', 'monitor'],
  ['temple', 'shrine', 'altar'], ['sign', 'signpost', 'signboard'], ['garage', 'shed', 'scaffold'], ['box', 'crate', 'carton'], ['cup', 'mug', 'glass'], ['old', 'vintage', 'antique', 'retro', 'classic'], ['stone', 'rock', 'boulder'], ['weapon', 'gun', 'pistol'], ['plate', 'dish', 'bowl'], ['bag', 'sack', 'backpack'],
]
const same = new Map(); for (const g of SAME) for (const w of g) same.set(w, [...(same.get(w) ?? []), ...g.filter((q) => q !== w)])
const LOST = new Set(['a', 'an', 'the', 'of', 'for', 'with', 'in', 'on', 'and', 'or', 'some', 'to', 'at', '3d', 'model'])
const stem = (w) => (w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 4 && /(s|x|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)
export const words = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !LOST.has(w)).map(stem)
/** Is b one slip of the finger away from a, or two in a long word? */
function near(a, b) {
  const most = Math.min(a.length, b.length) < 5 ? 0 : Math.min(a.length, b.length) < 7 ? 1 : 2; if (!most || Math.abs(a.length - b.length) > most || a[0] !== b[0]) return false
  let two = [], row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], two[j - 2] + 1) } two = row; row = next }
  return row[b.length] <= most
}
const FIELDS = [['id', 5], ['name', 6], ['tags', 4], ['where', 3], ['kind', 1.5], ['about', 1.5]]
const index = new WeakMap()
const indexed = (q) => { let v = index.get(q); if (!v) index.set(q, (v = FIELDS.map(([f, n]) => [new Set(words([q[f] ?? ''].flat().join(' '))), n]))); return v }
/** The best matches first with a `score`. A match on every word of the question counts far more than on one. */
export function search(list, question, limit = 12) {
  let said = words(question)
  // "stone henge", "tajmahal": two words that are one in the library, slips included
  const all = new Set(list.flatMap((q) => words(`${q.id} ${q.name}`))), split = new Map(); for (const q of list) { const w = words(q.id); if (w.length > 1) split.set(w.join(''), w) }
  for (let i = 0; i + 1 < said.length; i++) { const one = said[i] + said[i + 1]; if (one.length > 7 && [...all].some((w) => w.length > 7 && (w === one || near(one, w)))) said.splice(i, 2, one) }
  said = said.flatMap((w) => (w.length > 7 && !all.has(w) && ([...split].find(([k]) => k === w || near(w, k))?.[1])) || [w])
  const ask = [...new Set(said)]
  if (!ask.length) return list.slice(0, limit)
  // A word that fits half the library says little.
  const worth = ask.map((w) => { let n = 0; for (const q of list) if (indexed(q).some(([s]) => s.has(w))) n++; return 1 + Math.log(list.length / (1 + n)) / 6 })
  const out = []
  for (const q of list) {
    let sum = 0, hit = 0
    ask.forEach((w, i) => {
      let best = 0
      for (const [set, n] of indexed(q)) {
        if (set.has(w)) { best = Math.max(best, n); continue }
        if (same.get(w)?.some((v) => set.has(v))) best = Math.max(best, n * 0.7)
        if (w.length > 2) for (const v of set) if (v.startsWith(w)) best = Math.max(best, n * 0.6); else if (near(w, v)) best = Math.max(best, n * 0.45)
      }
      if (best) hit++
      sum += best * worth[i]
    })
    if (hit) out.push({ ...q, score: Math.round(sum * (hit / ask.length) ** 2 * 100) / 100 })
  }
  return out.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1)).slice(0, limit)
}
export const suggest = (list, word) => { const l = search(list, word.replace(/^(tree|tex):/, ''), 4); return l.length ? ` Did you mean ${l.map((q) => `"${q.id}"`).join(', ')}?` : ' Look for one with: kit search' }
