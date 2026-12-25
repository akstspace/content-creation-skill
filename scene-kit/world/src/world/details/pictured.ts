/**
 * What the window pictures already show. Kept by hand, one list for every question, so that nothing is built twice and so that
 * what sticks out of a wall in a picture can stand out of the wall as well. New pictures belong in here.
 */
const set = (s: string) => new Set(s.trim().split(/\s+/))

/** Shutters or solid leaves: no flower boxes in front, no frame around */
const SHUT = set(`shut-blue shutter-blue shutter-brown shutter-green shutter-pale es-balcon-shut es-no-caserio fr-persienne fr-provence fr-basque fr-tall-shut fr-al-sash fr-al-shutter fr-br-granite fr-mi-lavande fr-mi-nice
  fr-mi-fer fr-mi-mas it-persiane-open it-persiane-shut it-shut-grey it-brown-half it-loggia it-verdi-alti it-so-sicily it-so-white it-ve-gothic it-ve-green it-ve-burano us-shutters us-colonial us-ne-brickbay us-ne-shutter
  us-so-french gr-wood-brown gr-exoxiko gr-island gr-plaka-win gr-stone gr-cyclades-door gr-cy-blue gr-neo tr-eg-blue tr-eg-stone de-shutters de-bavaria de-by-luftl nl-warehouse nl-cross nl-attic nl-li-shutter nl-za-shutter
  br-fazenda br-colonial br-ba-sash br-veneziana mx-shutter-wood mx-yu-merida mx-yu-wood mx-colonia ae-barjeel ae-fahidi ae-ol-gypsum ae-ol-majlis th-shophouse-old th-sino th-wood-louvre th-cm-shop th-cm-teak th-teak in-colonial in-pol
  in-raj-blue in-raj-haveli in-mum-chawl cn-jn-white cn-gd-arcade jp-shutterbox jp-hakidashi`)
/** A frame of stone, plaster, tiles or beams of its own */
const FRAMED = set(`ae-arch ae-barjeel ae-fahidi ae-ol-gypsum ae-sharjah ae-townhouse ae-villa ae-slit br-ba-azulejo br-ba-pelo br-colonial br-colonial-yellow br-ecletico br-rio-deco br-salvador cn-art-deco cn-gd-arcade cn-gd-manchu cn-gd-tile cn-jn-lattice
  cn-office-90 cn-sh-deco cn-sh-lane cn-shikumen cn-villa-arch cn-cage de-altbau de-by-luftl de-by-munich de-fachwerk de-hamburg de-hh-klinker de-hh-speicher de-hh-white de-jugendstil de-kontor de-siedlung de-stuck de-sw-fachwerk es-an-arch es-an-reja
  es-esgrafiado es-no-bilbao es-no-caserio es-no-granito es-norte es-patio es-reja fr-al-stone fr-al-timber fr-balcon-fer fr-br-dormer fr-br-granite fr-haussmann-surround fr-lyon fr-meuliere fr-mezzanine fr-mi-mas fr-no-brick fr-no-timber fr-mi-nice
  gb-arch gb-bath-sash gb-chambers gb-co-dormer gb-co-mullion gb-co-oak gb-mansion gb-sc-bay gb-sc-edinburgh gb-sc-harl gb-sc-tenement gb-stucco gb-triple gb-tudor gb-victorian gb-warehouse gr-cy-arch gr-cy-blue gr-cy-small gr-island gr-neo gr-stone
  hung-brownstone hung-stone in-chettinad in-goa-oyster in-jharokha in-ka-concrete in-ka-monkey in-kerala in-mum-gothic in-raj-haveli in-raj-jali in-raj-jharokha it-arch it-liberty it-loggia it-palazzo it-rustico it-shut-grey it-so-lecce it-so-sicily
  it-so-white it-ve-altana it-ve-burano it-ve-gothic it-ve-green it-venetian it-ufficio jp-ho-brick jp-ky-mushiko jp-mushiko mx-barragan mx-cantera mx-colonia mx-condesa mx-porfirian mx-talavera mx-yu-merida mx-yu-wood nl-attic nl-cornice nl-erker
  nl-li-flat nl-li-mergel nl-li-vakwerk nl-thirties nl-walkup nl-za-gable nl-za-green nl-za-shed th-dark th-laan th-sino th-villa tr-balat tr-cumba tr-eg-cumba tr-eg-stone tr-galata tr-pera us-bay-sf us-castiron us-chicago us-craftsman us-ne-saltbox
  us-porchwin us-setback us-slider us-sw-adobe us-sw-arch us-sw-slider us-tenement es-mirador es-cierro es-an-cierro es-no-galeria`)
/** A railing in front: it hides the sill, and a small balcony before it would be one too many */
const RAILED = set(`ae-balcony ae-balcony-arch ae-marina br-ba-pelo br-ecletico br-sacada br-varanda br-varanda-rede cn-balcony cn-laundry de-balkon de-by-balkon de-platte-loggia de-tilt es-an-esparto es-balcon es-balcon-shut es-barna es-esgrafiado es-moderno
  es-no-bilbao es-terraza es-toldo fr-baie fr-balcon-fer fr-haussmann fr-haussmann-surround fr-loggia fr-mi-fer french-rail gb-balcony gb-new-build gr-balcony-door gr-balcony-neo gr-cy-balcony gr-cyclades-door gr-new gr-tenta gr-tenta-blue in-balcony
  in-balcony-glass in-french in-mum-chawl it-balcone it-milano it-modern it-so-lecce it-so-napoli it-so-sicily jp-ho-double jp-ho-flat jp-mansion-new jp-veranda mx-balcony mx-cantera mx-depa mx-yu-hotel nl-gallery nl-modern th-balcony-old th-cm-shop th-condo tr-balkon
  tr-cam-balkon tr-eg-site tr-fransiz tr-galata tr-pera us-balcony us-so-gallery`)
/** Bars or a grille */
const BARRED = set(`ae-ol-majlis br-ba-pelo br-grade br-salvador br-veneziana cn-awning-bar cn-cage cn-gd-cage cn-hutong es-an-reja es-chalet es-ladrillo es-patio es-reja gr-fero gr-stone grille-teak in-box-grille in-chettinad in-corner-grille in-ka-grill in-kerala
  in-mum-tower in-planter-box in-pol in-uPVC in-wood-bars in-stair it-ve-altana it-so-napoli jp-awning jp-corridor jp-frosted-pair jp-slide jp-lattice jp-ky-machiya jp-ky-modern jp-mushiko jp-ky-mushiko mx-alu mx-celosia mx-colonia mx-herreria mx-reja mx-steel mx-talavera
  mx-yu-jal mx-yu-merida th-block th-louvre th-mosquito th-steel-grille th-teak tr-anadolu tr-demir tr-grille tr-lattice us-sw-viga ae-mashrabiya ae-lattice ae-ol-gypsum br-cobogo br-ba-cobogo cn-lattice cn-jn-lattice`)
/** A cage that stands out from the wall: gets a lid, a floor and sides */
export const CAGED = set('cn-cage cn-gd-cage es-reja es-an-reja in-box-grille in-planter-box in-mum-tower mx-reja tr-demir mx-yu-merida th-steel-grille')
/** Something above the glass that keeps off rain and sun, or an arch or lintel */
const HEADED = set(`cn-awning-bar cn-jn-white cn-gd-cage es-terraza es-toldo es-barna es-an-esparto gr-tenta gr-tenta-blue in-office-old in-ka-monkey sunshade-wide th-aircon us-so-deco fr-meuliere fr-lyon de-hamburg de-hh-speicher gb-georgian gb-co-mullion
  mx-yu-hotel us-arch-warehouse it-rustico jp-ho-brick jp-ky-sudare jp-sudare th-dark`)
/** An air conditioner */
const COOLED = set('ae-ac-old ae-ol-flat cn-ac in-mum-tower jp-zakkyo th-aircon us-hung-ac')
/** Flowers */
const FLOWERY = set('de-bavaria de-by-balkon de-by-luftl es-an-reja es-patio fr-al-shutter gr-tenta-blue in-planter-box it-ve-burano tr-demir us-so-gallery')
/** The front of something that hangs out over the street, and how far it does */
const ORIEL: Record<string, number> = { 'in-jharokha': 0.6, 'in-raj-jharokha': 0.7, 'tr-cumba': 0.75, 'tr-eg-cumba': 0.7, 'es-mirador': 0.7, 'es-cierro': 0.55, 'es-an-cierro': 0.6, 'es-no-galeria': 0.35, 'cn-bay': 0.45, 'nl-erker': 0.4, 'gb-sc-bay': 0.5, 'ae-mashrabiya': 0.5 }

/** Open shutters: outer and inner edge from the side, bottom and top, in hundredths of the picture. The right one mirrors the left. */
const LEAF: Record<string, [number, number, number, number]> = {
  'it-persiane-open': [0, 23.5, 2, 100], 'it-shut-grey': [1, 22, 4, 100], 'it-so-white': [2, 25.5, 20, 83], 'us-shutters': [0, 20, 3, 100], 'us-colonial': [1, 21, 4, 96], 'us-ne-brickbay': [2, 22.5, 6, 88], 'us-ne-shutter': [0, 23, 4, 100],
  'us-so-french': [0, 22, 2, 100], 'fr-persienne': [0, 22, 3, 100], 'fr-basque': [1.5, 24.5, 6, 94], 'fr-provence': [0, 25.5, 4, 100], 'gr-cy-blue': [2.5, 25.5, 17, 83], 'gr-exoxiko': [1, 23, 3, 100], 'gr-plaka-win': [3, 23.5, 6, 88],
  'gr-stone': [2.5, 25, 17, 85], 'gr-wood-brown': [0, 22, 4, 97], 'gr-neo': [7, 32, 4, 82], 'nl-warehouse': [0, 22, 5, 100], 'nl-attic': [0, 20, 4, 100], 'nl-li-shutter': [0, 24, 4, 96], 'nl-za-shutter': [0, 24, 5, 100], 'de-shutters': [0, 22.5, 5, 100],
  'de-bavaria': [0, 23.5, 3, 100], 'de-by-luftl': [2, 23.5, 29, 79], 'br-fazenda': [0, 26, 5, 100], 'tr-eg-blue': [0, 23.5, 10, 90], 'tr-eg-stone': [1.5, 23, 15, 86], 'in-colonial': [2, 28, 5, 72], 'es-no-caserio': [0, 26, 26, 82],
  'fr-al-sash': [0, 23, 8, 94], 'fr-al-shutter': [0, 23.5, 8, 96], 'fr-br-granite': [0, 22.5, 11, 87], 'fr-mi-lavande': [2, 26, 12, 93], 'fr-mi-mas': [2, 25, 14, 86], 'fr-mi-nice': [3, 26, 8, 91], 'in-mum-chawl': [4, 24, 6, 76],
}
/** Carved or moulded frames: width of the sides, top and bottom in hundredths; 0 where an arch or a railing runs through. */
const EDGE: Record<string, [number, number, number]> = {
  'de-altbau': [13.5, 15, 4], 'de-stuck': [18, 17, 6], 'de-by-munich': [17, 11, 13], 'de-hh-white': [15, 3, 6], 'hung-brownstone': [20, 16, 17], 'hung-stone': [10, 17, 5], 'us-tenement': [14, 13, 10], 'us-castiron': [11, 5, 2], 'us-bay-sf': [16, 17, 8],
  'us-craftsman': [12, 9, 8], 'us-porchwin': [7, 9, 6], 'it-palazzo': [19, 25, 8], 'it-so-lecce': [23, 20, 0], 'it-rustico': [14, 13, 7], 'it-venetian': [11, 0, 9], 'it-ve-altana': [13, 10, 10], 'fr-haussmann-surround': [16, 15, 4], 'fr-balcon-fer': [18, 14, 0],
  'fr-mezzanine': [15, 14, 10], 'fr-meuliere': [13, 0, 6], 'gb-stucco': [13, 13, 5], 'gb-mansion': [14, 5, 5], 'gb-arch': [14, 0, 8], 'gb-sc-tenement': [18, 17, 7], 'gb-sc-edinburgh': [14, 9, 7], 'gb-bath-sash': [12, 6, 6], 'gb-victorian': [10, 9, 6],
  'gb-co-dormer': [10, 14, 12], 'es-norte': [16, 14, 9], 'es-no-granito': [20, 12, 18], 'tr-pera': [17, 21, 4], 'tr-galata': [14, 0, 3], 'tr-balat': [17, 7, 8], 'mx-cantera': [21, 17, 0], 'mx-porfirian': [15, 8, 9], 'ae-townhouse': [10, 7, 7],
  'ae-sharjah': [10, 0, 3], 'br-ba-pelo': [14, 0, 0], 'br-salvador': [11, 0, 4], 'br-ecletico': [14, 0, 2], 'cn-shikumen': [11, 14, 8], 'cn-villa-arch': [12, 0, 8], 'cn-gd-arcade': [15, 0, 4], 'nl-walkup': [6, 7, 6], 'nl-cornice': [4, 11, 4],
  'nl-li-mergel': [14, 11, 8], 'th-villa': [13, 9, 9], 'in-raj-jali': [12, 0, 14], 'in-ka-concrete': [10, 20, 17], 'fr-al-stone': [18, 13, 6], 'in-goa-oyster': [15, 0, 7],
}

export interface Shown {
  shut: boolean; framed: boolean; railed: boolean; barred: boolean; caged: boolean; headed: boolean; cooled: boolean; flowery: boolean
  /** Metres it hangs out over the street, 0 when it lies in the wall */ oriel: number
  leaf?: [number, number, number, number]; edge?: [number, number, number]
}
const known = new Map<string, Shown>()
export function shown(id: string): Shown {
  let s = known.get(id)
  if (!s) known.set(id, (s = {
    shut: SHUT.has(id), framed: FRAMED.has(id), railed: RAILED.has(id), barred: BARRED.has(id), caged: CAGED.has(id), headed: HEADED.has(id), cooled: COOLED.has(id), flowery: FLOWERY.has(id), oriel: ORIEL[id] ?? 0, leaf: LEAF[id], edge: EDGE[id],
  }))
  return s
}
