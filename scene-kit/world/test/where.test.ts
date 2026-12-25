import { expect, test } from 'vitest'
import { isoAt } from '../src/world/looks/where'

const CITIES = `
nl Amsterdam 52.3731 4.8926|nl Maastricht 50.8514 5.6910|nl Venlo 51.3704 6.1724|nl Terneuzen 51.3350 3.8279|be Antwerp 51.2213 4.4051|be Liege 50.6451 5.5736|be Ostend 51.2300 2.9200
lu Luxembourg 49.6116 6.1319|de Aachen 50.7753 6.0839|de Kehl 48.5727 7.8152|fr Strasbourg 48.5734 7.7521|fr Lille 50.6366 3.0635|fr Saint-Louis 47.5905 7.5590|ch Basel 47.5546 7.5886|ch Geneva 46.2017 6.1466|fr Annemasse 46.1934 6.2342
de Konstanz 47.6603 9.1758|at Bregenz 47.5031 9.7471|at Salzburg 47.8000 13.0450|de Freilassing 47.8409 12.9811|at Vienna 48.2085 16.3721|sk Bratislava 48.1435 17.1080|hu Gyor 47.6875 17.6504|it Trieste 45.6495 13.7768|si Koper 45.5481 13.7302
it Rome 41.8933 12.4829|va Vatican 41.9029 12.4534|sm San Marino 43.9363 12.4467|it Venice 45.4343 12.3388|it Lampedusa 35.5024 12.6093|mt Valletta 35.8989 14.5137|mc Monaco 43.7325 7.4189|fr Nice 43.7009 7.2683
es Madrid 40.4167 -3.7033|es Irun 43.3390 -1.7894|fr Hendaye 43.3587 -1.7745|es La Linea 36.1681 -5.3477|gi Gibraltar 36.1408 -5.3536|es Tarifa 36.0139 -5.6060|ma Tangier 35.7595 -5.8340|es Ceuta 35.8894 -5.3198|pt Valenca 42.0283 -8.6350|es Las Palmas 28.1235 -15.4363|pt Funchal 32.6496 -16.9086
gb London 51.5074 -0.1278|gb Dover 51.1279 1.3134|fr Calais 50.9513 1.8587|gb Belfast 54.5973 -5.9301|gb Newry 54.1753 -6.3402|ie Dundalk 54.0037 -6.4019|ie Dublin 53.3498 -6.2603|gb Derry 54.9966 -7.3086|im Douglas 54.1498 -4.4777|gb Lerwick 60.1530 -1.1493
dk Copenhagen 55.6761 12.5683|se Malmo 55.6050 13.0038|dk Helsingor 56.0361 12.6136|se Helsingborg 56.0465 12.6945|no Oslo 59.9139 10.7522|fi Helsinki 60.1699 24.9384|ee Tallinn 59.4370 24.7536|pl Slubice 52.3510 14.5600|de Frankfurt Oder 52.3420 14.5510|cz Prague 50.0755 14.4378|ru Kaliningrad 54.7104 20.4522
tr Istanbul 41.0082 28.9784|tr Kadikoy 40.9903 29.0290|tr Edirne 41.6771 26.5557|gr Orestiada 41.5031 26.5297|gr Athens 37.9838 23.7275|gr Kos 36.8933 27.2888|tr Bodrum 37.0344 27.4305|gr Rhodes 36.4349 28.2176|cy Nicosia 35.1728 33.3540|gr Chania 35.5138 24.0180
us Detroit 42.3314 -83.0458|ca Windsor 42.3149 -83.0364|us San Diego 32.7157 -117.1611|mx Tijuana 32.5333 -117.0190|us El Paso 31.7619 -106.4850|mx Ciudad Juarez 31.7300 -106.4850|us Buffalo 42.8864 -78.8784|ca Niagara Falls 43.0896 -79.0849|ca Vancouver 49.2827 -123.1207|us Seattle 47.6062 -122.3321|us New York 40.7484 -73.9857|us Key West 24.5551 -81.7800|cu Havana 23.1136 -82.3666|us Honolulu 21.3069 -157.8583|us Anchorage 61.2181 -149.9003|ca St Johns 47.5615 -52.7126
mx Mexico City 19.4326 -99.1332|mx Cancun 21.1619 -86.8515|br Rio de Janeiro -22.9068 -43.1729|br Foz do Iguacu -25.5478 -54.5882|py Ciudad del Este -25.5097 -54.6111|ar Puerto Iguazu -25.5991 -54.5736|br Fernando de Noronha -3.8403 -32.4110|uy Montevideo -34.9011 -56.1645|ar Buenos Aires -34.6037 -58.3816
hk Hong Kong 22.2793 114.1628|hk Kowloon 22.3167 114.1819|cn Shenzhen 22.5431 114.0579|mo Macau 22.1987 113.5439|cn Zhuhai 22.2710 113.5767|sg Singapore 1.2903 103.8519|my Johor Bahru 1.4927 103.7414|id Batam 1.1301 104.0529|th Bangkok 13.7563 100.5018|th Nong Khai 17.8783 102.7420|la Vientiane 17.9757 102.6331|th Phuket 7.8804 98.3923
in Mumbai 18.9388 72.8354|in Amritsar 31.6340 74.8723|pk Lahore 31.5497 74.3436|in Kolkata 22.5726 88.3639|bd Dhaka 23.8103 90.4125|lk Colombo 6.9271 79.8612|np Kathmandu 27.7172 85.3240|jp Tokyo 35.6762 139.6503|jp Naha 26.2124 127.6809|jp Tsushima 34.2020 129.2870|kr Busan 35.1796 129.0756|tw Taipei 25.0330 121.5654
ae Dubai 25.2048 55.2708|ae Abu Dhabi 24.4539 54.3773|ae Fujairah 25.1288 56.3265|om Muscat 23.5880 58.3829|qa Doha 25.2854 51.5310|bh Manama 26.2285 50.5860|sa Khobar 26.2172 50.1971|il Eilat 29.5577 34.9519|jo Aqaba 29.5321 35.0063|eg Taba 29.4925 34.8967
za Cape Town -33.9249 18.4241|ls Maseru -29.3151 27.4869|cd Kinshasa -4.3250 15.3222|cg Brazzaville -4.2634 15.2429|au Sydney -33.8688 151.2093|nz Auckland -36.8485 174.7633|fj Suva -18.1416 178.4419|is Reykjavik 64.1466 -21.9426|mv Male 4.1755 73.5093`

const list = CITIES.trim().split(/[|\n]/).map((s) => { const m = /^(\w\w) (.+) (-?[\d.]+) (-?[\d.]+)$/.exec(s.trim())!; return { iso: m[1], name: m[2], lat: +m[3], lon: +m[4] } })
/** Within about a kilometre of a border that Natural Earth itself draws on the wrong side of town (the Vatican is smaller than the detail kept). */
const MISSED = new Set(['Konstanz', 'Vatican', 'Irun', 'Slubice', 'Taba'])

test('finds the country of a lot of cities, also at borders and on coasts', () => {
  expect(list.length).toBeGreaterThan(120)
  const wrong = list.map((c) => ({ ...c, got: isoAt(c.lat, c.lon) })).filter((c) => c.got !== c.iso && !MISSED.has(c.name))
  expect(wrong.map((c) => `${c.name}: ${c.got} instead of ${c.iso}`)).toEqual([])
})

test('at sea it takes the nearest country, also across the date line', () => {
  expect(isoAt(52.45, 4.3)).toBe('nl')
  expect(isoAt(36.6, -2.5)).toBe('es')
  expect(isoAt(51, 179.9)).toBe('us')
  expect(isoAt(52.3731, 364.8926)).toBe('nl')
  expect(isoAt(-90, 0)).toBe('aq')
})

test('is quick enough to ask on every start', () => {
  isoAt(0, 0)
  const t = performance.now()
  for (let i = 0; i < 20; i++) isoAt(i * 7 - 60, i * 17 - 170)
  expect((performance.now() - t) / 20).toBeLessThan(60)
})
