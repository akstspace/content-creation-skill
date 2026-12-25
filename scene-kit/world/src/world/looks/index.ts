import { ae } from './ae'
import { br } from './br'
import { cn } from './cn'
import { de } from './de'
import { es } from './es'
import { fr } from './fr'
import { gb } from './gb'
import { gr } from './gr'
import { india } from './in'
import { it } from './it'
import { jp } from './jp'
import { ke } from './ke'
import { mx } from './mx'
import { nl } from './nl'
import { withShared } from './shared'
import { th } from './th'
import { tr } from './tr'
import type { Country, Hood } from './types'
import { us } from './us'

export const HOODS: Hood[] = ['old', 'row', 'villa', 'flats', 'biz', 'works']
export const COUNTRIES: Record<string, Country> = Object.fromEntries([nl, fr, gb, us, india, it, jp, de, es, tr, cn, gr, mx, th, br, ae, ke].map((c) => [c.code, withShared(c)]))

/** Every other country borrows the look that comes closest. */
const LIKE: Record<string, string> = {
  nl: 'be cw aw sx bq sr',
  fr: 'lu mc re gp mq gf yt pf nc bl mf pm wf tf ht',
  gb: 'ie im je gg gi au nz fk sh pn gs io ac ta hm nf',
  us: 'ca pr vi gu mp as um bm bs ky tc vg bb jm tt ag dm gd kn lc vc ai ms gl fm mh pw',
  in: 'pk bd lk np bt mv af mm',
  ke: 'za tz ug rw bi et er so mg mu ng gh sl lr gm cm zm zw bw mw na ls sz cd cg',
  it: 'sm va hr si me al',
  jp: 'kr',
  de: 'at ch li dk se no fi is fo ax sj cz pl sk hu ee lv lt by ru ua md ro bg',
  es: 'pt ad mt cl uy ar py',
  tr: 'az ge am ba mk xk rs ir kz uz tm kg tj sy lb',
  cn: 'tw hk mo mn kp',
  gr: 'cy il ps',
  mx: 'gt hn sv ni cr pa cu do bz co ec pe bo ve',
  th: 'vn la kh my sg id ph bn tl pg sb vu fj ws to ki tv nr ck nu tk',
  br: 'gy ao mz cv gw st gq ga',
  ae: 'sa qa bh kw om ye iq jo eg ly tn dz ma eh sd ss dj td ne ml mr bf sn tg bj ci gn cf km sc',
}
const alias = new Map(Object.entries(LIKE).flatMap(([like, list]) => list.split(' ').map((c) => [c, like] as const)))

/** The look for a country code; every country in the world gets one of these. */
export const countryFor = (iso2: string): Country => { const c = iso2.toLowerCase(); return COUNTRIES[c] ?? (UNLIKE[c] ??= without(COUNTRIES[alias.get(c) ?? 'us'], c)) }

/** What a country does not share with the one whose look it borrows */
const NOT: Record<string, string[]> = { pk: ['in-shop-sari', 'shrine-small'], af: ['in-shop-sari', 'shrine-small', 'in-shop-chai'], bd: ['shrine-small'], mv: ['in-shop-sari', 'shrine-small'], mm: ['in-shop-sari'], bt: ['in-shop-sari'] }
const UNLIKE: Record<string, Country> = {}
function without(c: Country, iso: string): Country {
  const no = NOT[iso] ?? []
  // A borrowed look may share ordinary forms, but never props whose id names its lender.
  const keep = <T>(l: [T, number][]) => l.filter(([n]) => {
    const id = String(n)
    return !no.includes(id) && !id.startsWith(`${c.code}-`) && !id.endsWith(`-${c.code}`) && !(['jp', 'in', 'th'].includes(c.code) && id === 'shrine-small') && !(c.code === 'jp' && id === 'flags-nobori')
  })
  return { ...c, hoods: Object.fromEntries(HOODS.map((h) => [h, { ...c.hoods[h], shops: keep(c.hoods[h].shops) }])) as Country['hoods'], street: { ...c.street, local: keep(c.street.local) } }
}
