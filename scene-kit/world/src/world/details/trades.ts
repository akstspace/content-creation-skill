/**
 * What shops sell and how that is written over the door. Sign and room have to agree although one is made in the world
 * builder and the other in a shader: both work out the trade from the number of the house and the place of the shop.
 */
/** In the order of the shop rooms in src/textures/openings.ts */
export const TRADES = ['bakery', 'clothes', 'cafe', 'books', 'grocery', 'pharmacy', 'salon', 'restaurant', 'hardware', 'flowers', 'bar', 'phones'] as const
const T = Object.fromEntries(TRADES.map((n, i) => [n, i])) as Record<(typeof TRADES)[number], number>

/** Fronts whose picture shows what is sold. All others can be anything. */
export const PICTURED: Record<string, number> = {
  'gb-shop-pub': T.bar, 'br-shop-lanchonete': T.bar, 'de-shop-kneipe': T.bar, 'in-shop-chai': T.cafe, 'cn-shop-bubble': T.cafe, 'it-shop-gelato': T.cafe, 'fr-shop-cafe': T.cafe, 'gr-shop-periptero': T.grocery, 'jp-shop-konbini': T.grocery,
  'gr-shop-taverna': T.restaurant, 'jp-shop-ramen': T.restaurant, 'jp-shop-noodle': T.restaurant, 'cn-shop-dumpling': T.restaurant, 'mx-shop-taqueria': T.restaurant, 'us-shop-diner': T.restaurant, 'us-shop-pizza': T.restaurant, 'fr-shop-brasserie': T.restaurant, 'fr-shop-bistro': T.restaurant, 'it-shop-trattoria': T.restaurant, 'de-shop-imbiss': T.restaurant,
  'nl-shop-green': T.flowers, 'fr-shop-fleur': T.flowers, 'fr-shop-pharma': T.pharmacy, 'de-shop-apotheke': T.pharmacy, 'br-shop-farmacia': T.pharmacy,
}
/** The same sum stands in facade.ts. `house` is 0..255; neighbours are never alike. */
export function tradeOf(house: number, shop: number, layer: number, pictured: number, dry: boolean) {
  const t = pictured >= 0 ? pictured : (house * 7 + shop * 5 + layer * 3) % 12
  return dry && t === T.bar ? T.grocery : t
}

const L: Record<string, string> = {
  en: 'BAKERY|CLOTHES|COFFEE|BOOKS|GROCERY|PHARMACY|HAIRDRESSER|RESTAURANT|HARDWARE|FLORIST|BAR|PHONES',
  enIN: 'BAKERY|GARMENTS|COFFEE & TEA|BOOK STALL|PROVISIONS|MEDICALS|SALON|MEALS|HARDWARE|FLOWERS|JUICE|MOBILES',
  enAF: 'BAKERY|BOUTIQUE|CAFE|BOOKSHOP|GENERAL SHOP|CHEMIST|SALON|RESTAURANT|HARDWARE|FLOWERS|BAR|PHONES',
  fr: 'BOULANGERIE|VÊTEMENTS|CAFÉ|LIBRAIRIE|ÉPICERIE|PHARMACIE|COIFFEUR|RESTAURANT|QUINCAILLERIE|FLEURISTE|BAR|TÉLÉPHONIE',
  nl: 'BAKKERIJ|KLEDING|KOFFIE|BOEKEN|BUURTWINKEL|APOTHEEK|KAPPER|RESTAURANT|IJZERWAREN|BLOEMEN|BAR|TELEFOONS',
  de: 'BÄCKEREI|MODE|CAFÉ|BÜCHER|LEBENSMITTEL|APOTHEKE|FRISEUR|RESTAURANT|EISENWAREN|BLUMEN|BAR|HANDYS',
  es: 'PANADERÍA|ROPA|CAFÉ|LIBRERÍA|ALIMENTACIÓN|FARMACIA|PELUQUERÍA|RESTAURANTE|FERRETERÍA|FLORISTERÍA|BAR|TELEFONÍA',
  esMX: 'PANADERÍA|ROPA|CAFÉ|LIBRERÍA|ABARROTES|FARMACIA|ESTÉTICA|COMIDA CORRIDA|FERRETERÍA|FLORERÍA|BAR|CELULARES',
  esSUR: 'PANADERÍA|ROPA|CAFÉ|LIBRERÍA|ALMACÉN|FARMACIA|PELUQUERÍA|RESTAURANTE|FERRETERÍA|FLORERÍA|BAR|CELULARES',
  pt: 'PADARIA|VESTUÁRIO|CAFÉ|LIVRARIA|MERCEARIA|FARMÁCIA|CABELEIREIRO|RESTAURANTE|FERRAGENS|FLORISTA|BAR|TELEMÓVEIS',
  ptBR: 'PADARIA|MODAS|CAFÉ|LIVRARIA|MERCADO|FARMÁCIA|CABELEIREIRO|RESTAURANTE|FERRAGENS|FLORICULTURA|BAR|CELULARES',
  it: 'PANIFICIO|ABBIGLIAMENTO|CAFFÈ|LIBRERIA|ALIMENTARI|FARMACIA|PARRUCCHIERE|TRATTORIA|FERRAMENTA|FIORI|BAR|TELEFONIA',
  el: 'ΑΡΤΟΠΟΙΕΙΟ|ΕΝΔΥΜΑΤΑ|ΚΑΦΕ|ΒΙΒΛΙΑ|ΠΑΝΤΟΠΩΛΕΙΟ|ΦΑΡΜΑΚΕΙΟ|ΚΟΜΜΩΤΗΡΙΟ|ΤΑΒΕΡΝΑ|ΣΙΔΗΡΙΚΑ|ΑΝΘΗ|ΜΠΑΡ|ΚΙΝΗΤΑ',
  tr: 'FIRIN|GİYİM|KAHVE|KİTAP|BAKKAL|ECZANE|KUAFÖR|LOKANTA|HIRDAVAT|ÇİÇEKÇİ|BÜFE|TELEFON',
  az: 'ÇÖRƏK|GEYİM|QƏHVƏ|KİTAB|ƏRZAQ|APTEK|SALON|RESTORAN|TƏSƏRRÜFAT|GÜL|BAR|TELEFON',
  da: 'BAGERI|TØJ|KAFFE|BØGER|KØBMAND|APOTEK|FRISØR|RESTAURANT|ISENKRAM|BLOMSTER|BAR|MOBIL', no: 'BAKERI|KLÆR|KAFFE|BØKER|DAGLIGVARER|APOTEK|FRISØR|RESTAURANT|JERNVARE|BLOMSTER|BAR|MOBIL',
  sv: 'BAGERI|KLÄDER|KAFÉ|BÖCKER|LIVSMEDEL|APOTEK|FRISÖR|RESTAURANG|JÄRNHANDEL|BLOMMOR|BAR|MOBILT', fi: 'LEIPOMO|VAATTEET|KAHVILA|KIRJAT|RUOKAKAUPPA|APTEEKKI|KAMPAAMO|RAVINTOLA|RAUTAKAUPPA|KUKAT|BAARI|PUHELIMET',
  is: 'BAKARÍ|FATNAÐUR|KAFFI|BÆKUR|MATVÖRUR|APÓTEK|HÁRSTOFA|VEITINGAR|JÁRNVÖRUR|BLÓM|BAR|SÍMAR', et: 'PAGAR|RIIDED|KOHVIK|RAAMATUD|TOIDUKAUBAD|APTEEK|JUUKSUR|RESTORAN|TÖÖRIISTAD|LILLED|BAAR|TELEFONID',
  lv: 'MAIZNĪCA|APĢĒRBI|KAFEJNĪCA|GRĀMATAS|PĀRTIKA|APTIEKA|FRIZĒTAVA|RESTORĀNS|INSTRUMENTI|ZIEDI|BĀRS|TELEFONI', lt: 'KEPYKLA|DRABUŽIAI|KAVINĖ|KNYGOS|MAISTAS|VAISTINĖ|KIRPYKLA|RESTORANAS|ĮRANKIAI|GĖLĖS|BARAS|TELEFONAI',
  pl: 'PIEKARNIA|ODZIEŻ|KAWIARNIA|KSIĘGARNIA|SPOŻYWCZY|APTEKA|FRYZJER|RESTAURACJA|NARZĘDZIA|KWIATY|BAR|TELEFONY', cs: 'PEKAŘSTVÍ|ODĚVY|KAVÁRNA|KNIHY|POTRAVINY|LÉKÁRNA|KADEŘNICTVÍ|RESTAURACE|ŽELEZÁŘSTVÍ|KVĚTINY|BAR|MOBILY',
  sk: 'PEKÁREŇ|ODEVY|KAVIAREŇ|KNIHY|POTRAVINY|LEKÁREŇ|KADERNÍCTVO|REŠTAURÁCIA|ŽELEZIARSTVO|KVETY|BAR|MOBILY', hu: 'PÉKSÉG|RUHÁZAT|KÁVÉZÓ|KÖNYVEK|ÉLELMISZER|GYÓGYSZERTÁR|FODRÁSZ|ÉTTEREM|BARKÁCS|VIRÁG|BÁR|TELEFON',
  ro: 'BRUTĂRIE|HAINE|CAFENEA|CĂRȚI|ALIMENTARA|FARMACIE|FRIZERIE|RESTAURANT|FERONERIE|FLORI|BAR|TELEFOANE', sq: 'FURRË|VESHJE|KAFE|LIBRARI|USHQIMORE|FARMACI|BERBER|RESTORANT|VEGLA|LULE|BAR|TELEFONA',
  hr: 'PEKARA|ODJEĆA|KAVANA|KNJIŽARA|NAMIRNICE|LJEKARNA|FRIZER|RESTORAN|ŽELJEZARIJA|CVJEĆARNA|BAR|MOBITELI', sl: 'PEKARNA|OBLAČILA|KAVARNA|KNJIGARNA|ŽIVILA|LEKARNA|FRIZER|RESTAVRACIJA|ŽELEZNINA|CVETLIČARNA|BAR|TELEFONI',
  sr: 'ПЕКАРА|ОДЕЋА|КАФЕ|КЊИЖАРА|НАМИРНИЦЕ|АПОТЕКА|ФРИЗЕР|РЕСТОРАН|ГВОЖЂАРА|ЦВЕЋАРА|БАР|ТЕЛЕФОНИ', mk: 'ПЕКАРА|ОБЛЕКА|КАФЕ|КНИЖАРНИЦА|МАРКЕТ|АПТЕКА|ФРИЗЕР|РЕСТОРАН|ЖЕЛЕЗАРИЈА|ЦВЕЌАРА|БАР|ТЕЛЕФОНИ',
  bg: 'ХЛЕБАРНИЦА|ДРЕХИ|КАФЕ|КНИГИ|ХРАНИ|АПТЕКА|ФРИЗЬОР|РЕСТОРАНТ|ЖЕЛЕЗАРИЯ|ЦВЕТЯ|БАР|ТЕЛЕФОНИ', ru: 'ПЕКАРНЯ|ОДЕЖДА|КОФЕ|КНИГИ|ПРОДУКТЫ|АПТЕКА|САЛОН|РЕСТОРАН|ИНСТРУМЕНТЫ|ЦВЕТЫ|БАР|ТЕЛЕФОНЫ',
  uk: 'ПЕКАРНЯ|ОДЯГ|КАВА|КНИГИ|ПРОДУКТИ|АПТЕКА|ПЕРУКАРНЯ|РЕСТОРАН|ІНСТРУМЕНТИ|КВІТИ|БАР|ТЕЛЕФОНИ', be: 'ПЯКАРНЯ|АДЗЕННЕ|КАВА|КНІГІ|ПРАДУКТЫ|АПТЭКА|ЦЫРУЛЬНЯ|РЭСТАРАН|ІНСТРУМЕНТЫ|КВЕТКІ|БАР|ТЭЛЕФОНЫ',
  kk: 'НАУБАЙХАНА|КИІМ|КОФЕ|КІТАПТАР|АЗЫҚ-ТҮЛІК|ДӘРІХАНА|ШАШТАРАЗ|МЕЙРАМХАНА|ҚҰРАЛДАР|ГҮЛДЕР|БАР|ТЕЛЕФОНДАР', mn: 'ТАЛХ|ХУВЦАС|КОФЕ|НОМ|ХҮНС|ЭМИЙН САН|ҮСЧИН|РЕСТОРАН|БАГАЖ|ЦЭЦЭГ|БААР|УТАС',
  uz: 'NON|KIYIM|QAHVA|KITOBLAR|OZIQ-OVQAT|DORIXONA|SARTAROSHXONA|RESTORAN|ASBOBLAR|GULLAR|CHOYXONA|TELEFONLAR',
  hy: 'ՀԱՑ|ՀԱԳՈՒՍՏ|ՍՈՒՐՃ|ԳՐՔԵՐ|ՄԹԵՐՔ|ԴԵՂԱՏՈՒՆ|ՎԱՐՍԱՀԱՐԴԱՐԱՆ|ՌԵՍՏՈՐԱՆ|ԳՈՐԾԻՔՆԵՐ|ԾԱՂԻԿՆԵՐ|ԲԱՐ|ՀԵՌԱԽՈՍՆԵՐ', ka: 'პური|ტანსაცმელი|ყავა|წიგნები|სურსათი|აფთიაქი|სალონი|რესტორანი|ხელსაწყოები|ყვავილები|ბარი|ტელეფონები',
  ar: 'مخبز|ملابس|مقهى|مكتبة|بقالة|صيدلية|حلاق|مطعم|أدوات|زهور|عصائر|هواتف', fa: 'نانوایی|پوشاک|کافه|کتاب‌فروشی|خواربار|داروخانه|آرایشگاه|رستوران|ابزار|گل‌فروشی|آبمیوه|موبایل', ur: 'بیکری|کپڑے|چائے|کتابیں|کریانہ|دواخانہ|حجام|کھانا|ہارڈویئر|پھول|جوس|موبائل',
  he: 'מאפייה|בגדים|קפה|ספרים|מכולת|בית מרקחת|מספרה|מסעדה|כלי עבודה|פרחים|בר|טלפונים',
  bn: 'বেকারি|পোশাক|কফি|বই|মুদি|ফার্মেসি|সেলুন|খাবার|হার্ডওয়্যার|ফুল|জুস|মোবাইল', ne: 'बेकरी|कपडा|कफी|पुस्तक|किराना|औषधि|सैलुन|भोजनालय|हार्डवेयर|फूल|जुस|मोबाइल', si: 'බේකරිය|ඇඳුම්|කෝපි|පොත්|සිල්ලර|ෆාමසිය|සැලෝන්|ආපන ශාලාව|හාඩ්වෙයාර්|මල්|බීම|දුරකථන',
  th: 'เบเกอรี่|เสื้อผ้า|กาแฟ|หนังสือ|ของชำ|ร้านขายยา|ตัดผม|ร้านอาหาร|เครื่องมือช่าง|ดอกไม้|เครื่องดื่ม|มือถือ', lo: 'ເບເກີຣີ|ເສື້ອຜ້າ|ກາເຟ|ປຶ້ມ|ຂາຍຍ່ອຍ|ຮ້ານຂາຍຢາ|ຕັດຜົມ|ຮ້ານອາຫານ|ເຄື່ອງມື|ດອກໄມ້|ເຄື່ອງດື່ມ|ໂທລະສັບ',
  km: 'នំប៉័ង|សម្លៀកបំពាក់|កាហ្វេ|សៀវភៅ|គ្រឿងទេស|ឱសថស្ថាន|កាត់សក់|ភោជនីយដ្ឋាន|គ្រឿងដែក|ផ្កា|ភេសជ្ជៈ|ទូរស័ព្ទ', my: 'မုန့်ဆိုင်|အဝတ်အထည်|ကော်ဖီ|စာအုပ်|ကုန်စုံဆိုင်|ဆေးဆိုင်|ဆံပင်ညှပ်ဆိုင်|စားသောက်ဆိုင်|သံထည်ပစ္စည်း|ပန်းဆိုင်|အအေးဆိုင်|ဖုန်းဆိုင်',
  vi: 'TIỆM BÁNH|QUẦN ÁO|CÀ PHÊ|NHÀ SÁCH|TẠP HÓA|NHÀ THUỐC|CẮT TÓC|QUÁN ĂN|KIM KHÍ|HOA TƯƠI|GIẢI KHÁT|ĐIỆN THOẠI', id: 'ROTI|PAKAIAN|KOPI|BUKU|SEMBAKO|APOTEK|PANGKAS RAMBUT|RUMAH MAKAN|PERKAKAS|BUNGA|JUS BUAH|PONSEL', ms: 'ROTI|PAKAIAN|KOPI|BUKU|KEDAI RUNCIT|FARMASI|GUNTING RAMBUT|RESTORAN|PERKAKAS|BUNGA|JUS|TELEFON',
  zh: '面包店|服装|咖啡|书店|便利店|药店|理发店|餐馆|五金|花店|酒吧|手机', zhT: '麵包店|服飾|咖啡|書店|雜貨|藥局|理髮店|餐館|五金|花店|酒吧|手機', ja: 'パン|洋服|喫茶|書店|食料品|薬局|美容室|食堂|金物|花屋|酒場|携帯', ko: '빵집|의류|카페|서점|슈퍼|약국|미용실|식당|철물|꽃집|주점|휴대폰',
  am: 'ዳቦ|ልብስ|ቡና|መጻሕፍት|ሸቀጣሸቀጥ|ፋርማሲ|ፀጉር ቤት|ምግብ ቤት|የብረት ዕቃ|አበባ|ባር|ሞባይል',
}
/** Languages of the shop boards, by country; everywhere else it is English. */
const SPOKEN: Record<string, string> = {
  enIN: 'in bt mv', enAF: 'ke tz ug rw ng gh sl lr gm zm zw bw mw na ls sz ss so er za', fr: 'fr mc lu re gp mq gf yt pf nc bl mf pm wf tf ht bf bi bj cd cf cg ci cm ga gn km mg ml ne sn td tg dj mu', nl: 'nl be aw cw bq sr sx', de: 'de at ch li',
  es: 'es ad gq', esMX: 'mx gt hn sv ni cr pa cu do pr', esSUR: 'ar uy py cl bo pe ec co ve', pt: 'pt ao mz cv gw st tl', ptBR: 'br', it: 'it sm va', el: 'gr cy', tr: 'tr', az: 'az', da: 'dk gl fo', no: 'no sj', sv: 'se ax', fi: 'fi', is: 'is', et: 'ee', lv: 'lv', lt: 'lt',
  pl: 'pl', cs: 'cz', sk: 'sk', hu: 'hu', ro: 'ro md', sq: 'al xk', hr: 'hr ba me', sl: 'si', sr: 'rs', mk: 'mk', bg: 'bg', ru: 'ru kg tj tm', uk: 'ua', be: 'by', kk: 'kz', mn: 'mn', uz: 'uz', hy: 'am', ka: 'ge',
  ar: 'ae sa qa bh kw om ye iq jo sy lb ps eg ly tn dz ma eh mr sd', fa: 'ir af', ur: 'pk', he: 'il', bn: 'bd', ne: 'np', si: 'lk', th: 'th', lo: 'la', km: 'kh', my: 'mm', vi: 'vn', id: 'id', ms: 'my bn', zh: 'cn', zhT: 'tw hk mo', ja: 'jp', ko: 'kr kp', am: 'et',
}
const language = new Map(Object.entries(SPOKEN).flatMap(([l, list]) => list.split(' ').map((c) => [c, l] as const)))
const words = new Map(Object.entries(L).map(([l, w]) => [l, w.split('|')]))
/** What is written over a shop of this trade in this country */
export const wordsOf = (iso: string) => words.get(language.get(iso) ?? 'en')!
/** Where no bar stands on the street: juice or groceries instead */
export const dryAt = (iso: string) => ['ar', 'fa', 'ur', 'bn', 'ms', 'id', 'enIN'].includes(language.get(iso) ?? '')
