/* fusi.js - per chi scrive il luogo a mano nel tema natale: lettura delle coordinate e fusi orari con nomi italiani.
 * Nessuna rete e nessun salvataggio. I fusi sono quelli IANA che il browser conosce gia'. */
(function (root) {
  'use strict';

  // ---------- Coordinate ----------
  // Una coordinata: lettera davanti oppure dietro, segno, numero con virgola o punto, gradi (e anche primi e secondi).
  var CIFRE = '([-+])?\\s*(\\d{1,3}(?:[.,]\\d+)?)(?!\\d)\\s*(?:°\\s*(?:(\\d{1,2}(?:[.,]\\d+)?)\\s*\'\\s*(?:(\\d{1,2}(?:[.,]\\d+)?)\\s*")?)?)?';
  var UNA = '(?:([NSEO])\\s*' + CIFRE + '|' + CIFRE + '\\s*([NSEO])?)', SEP = '[\\s,;/|()]';
  var RE1 = new RegExp('^' + SEP + '*' + UNA + SEP + '*$'), RE2 = new RegExp('^' + SEP + '*' + UNA + SEP + '*' + UNA + SEP + '*$');

  function pulisci(t) {
    return String(t).slice(0, 200).toUpperCase()
      .replace(/[\u2212\u2010-\u2015]/g, '-').replace(/[\u00BA\u02DA]/g, '°').replace(/[\u2018\u2019\u2032`\u00B4]/g, "'").replace(/[\u201C\u201D\u2033]/g, '"').replace(/''/g, '"')
      .replace(/LATITUDINE|LATITUDE|LONGITUDINE|LONGITUDE|LAT\b|LONG?\b/g, ' ').replace(/[:=]/g, ' ')
      .replace(/OVEST|WEST|OESTE/g, 'O').replace(/NORD|NORTH/g, 'N').replace(/SUD|SOUTH/g, 'S').replace(/EST|EAST/g, 'E').replace(/W/g, 'O')
      .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').trim();
  }
  function virgola(t) { return parseFloat(t.replace(',', '.')); }
  function pezzo(m, i) {                               // i = primo gruppo della coordinata; null se non ha senso
    var davanti = m[i] !== undefined, k = davanti ? i + 1 : i + 5, segno = m[k] || '', lett = (davanti ? m[i] : m[i + 9]) || '';
    var g = m[k + 1], p = m[k + 2], s = m[k + 3], v = virgola(g), testo = g.replace('.', ',');
    if (p !== undefined) {
      if (/[.,]/.test(g) || virgola(p) >= 60 || (s !== undefined && virgola(s) >= 60)) return null;
      v += virgola(p) / 60 + (s !== undefined ? virgola(s) / 3600 : 0); testo = String(+v.toFixed(5)).replace('.', ','); v = virgola(testo);
    }
    if ((segno === '-' && (lett === 'N' || lett === 'E')) || (segno === '+' && (lett === 'S' || lett === 'O'))) return null;
    return { v: v, testo: testo, segno: segno, lettera: lett };
  }
  function asseDi(l) { return l === 'N' || l === 'S' ? 'lat' : l ? 'lon' : ''; }
  function verso(c, asse, coppia) {
    if (c.lettera) return c.lettera;
    if (c.segno === '-') return asse === 'lat' ? 'S' : 'O';
    return c.segno === '+' || coppia ? (asse === 'lat' ? 'N' : 'E') : '';     // coppia senza segni: nord ed est, come nelle mappe
  }
  // testo scritto o incollato nel campo «asse» ('lat' o 'lon') -> { lat: {v, testo, verso}, lon: {...} }, solo le parti trovate;
  // { errore: 'illeggibile' | 'altro-campo' } se non si capisce. verso: N, S, E, O oppure '' se non e' scritto.
  function leggi(testo, asse) {
    var t = pulisci(testo), out = {}, m, a, b, x;
    if ((m = RE1.exec(t))) {
      a = pezzo(m, 1); if (!a) return { errore: 'illeggibile' };
      if (a.lettera && asseDi(a.lettera) !== asse) return { errore: 'altro-campo' };
      out[asse] = { v: a.v, testo: a.testo, verso: verso(a, asse) }; return out;
    }
    if (!(m = RE2.exec(t))) return { errore: 'illeggibile' };
    a = pezzo(m, 1); b = pezzo(m, 11); if (!a || !b || !a.lettera !== !b.lettera) return { errore: 'illeggibile' };
    if (asseDi(a.lettera) === 'lon' || asseDi(b.lettera) === 'lat') { x = a; a = b; b = x; }       // prima la longitudine: si scambiano
    if (asseDi(a.lettera) === 'lon' || asseDi(b.lettera) === 'lat') return { errore: 'illeggibile' };
    out.lat = { v: a.v, testo: a.testo, verso: verso(a, 'lat', 1) }; out.lon = { v: b.v, testo: b.testo, verso: verso(b, 'lon', 1) };
    return out;
  }

  // per confrontare senza accenti, spazi e maiuscole: «telaviv» trova «Tel Aviv»
  function semplice(t) { t = String(t).toLowerCase(); if (t.normalize) t = t.normalize('NFD'); return t.replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/[^a-z0-9]/g, ''); }
  function parole(t) { return String(t).split(/[\s,()'/_-]+/).map(semplice).filter(Boolean); }
  function canonico(tz) { try { return new Intl.DateTimeFormat('en', { timeZone: tz }).resolvedOptions().timeZone; } catch (e) { return ''; } }

  // voci che questo browser sa calcolare davvero, in ordine alfabetico
  function elenco(risolvi) {
    var v = [];
    ELENCO.forEach(function (r) {
      var p = r.split('|'), tz = risolvi(p[0]); if (!tz) return;
      var tutto = p[1] + ', ' + p[2] + ', ' + (p[3] || '') + ', ' + p[0];
      var doppio = p[2].split(', ').every(function (c) { return p[1].indexOf(c) >= 0; });      // «Singapore (Singapore)» non serve
      v.push({ tz: tz, nome: p[1], citta: doppio ? '' : p[2], etichetta: doppio ? p[1] : p[1] + ' (' + p[2] + ')', _u: semplice(tutto), _p: parole(tutto), _n: semplice(p[1]) });
    });
    return v.sort(function (a, b) { return a.nome.localeCompare(b.nome, 'it'); });
  }
  // prima chi comincia con il testo (nome del Paese, poi una parola), poi chi lo contiene
  function cerca(voci, testo) {
    var q = semplice(testo), pz = parole(testo); if (!q) return String(testo).trim() ? [] : voci.slice();
    var g = [[], [], []];
    voci.forEach(function (x) {
      if (x._n.indexOf(q) === 0) g[0].push(x);
      else if (pz.every(function (w) { return x._p.some(function (y) { return y.indexOf(w) === 0; }); })) g[1].push(x);
      else if (q.length > 2 && x._u.indexOf(q) >= 0) g[2].push(x);
    });
    return g[0].concat(g[1], g[2]);
  }
  // fusi delle citta' dell'elenco piu' vicine alle coordinate (solo un suggerimento: sceglie sempre la persona)
  function vicini(voci, citta, lat, lon, max) {
    var R = Math.PI / 180, usati = {}, out = [];
    var d = citta.map(function (c) {
      var s = Math.pow(Math.sin((c[1] - lat) * R / 2), 2) + Math.cos(lat * R) * Math.cos(c[1] * R) * Math.pow(Math.sin((c[2] - lon) * R / 2), 2);
      return { c: c, km: 12742 * Math.asin(Math.min(1, Math.sqrt(s))) };
    }).filter(function (x) { return x.km < 1500; }).sort(function (a, b) { return a.km - b.km; });
    for (var i = 0; i < d.length && out.length < max; i++) {
      var tz = d[i].c[3]; if (usati[tz]) continue; usati[tz] = 1;
      var k = canonico(tz), nome = d[i].c[0], trovate = voci.filter(function (x) { return x.tz === tz || canonico(x.tz) === k; });
      // due Paesi con lo stesso fuso: meglio la voce che nomina la citta'
      var v = trovate.filter(function (x) { return x.etichetta.indexOf(nome) >= 0; })[0] || trovate[0];
      if (v && out.indexOf(v) < 0) out.push(v);
    }
    return out;
  }

  // ---------- Fusi orari: fuso | Paese o zona | citta' | altre parole per la ricerca ----------
  // Dove un fuso ha due nomi si usa quello antico, che conoscono tutti i browser.
  var ELENCO = [
    'Europe/Rome|Italia|Roma, Milano, Napoli, Palermo|italy', 'Europe/Tirane|Albania|Tirana, Durazzo, Valona', 'Europe/Andorra|Andorra|Andorra la Vella',
    'Europe/Vienna|Austria|Vienna, Graz, Salisburgo', 'Europe/Brussels|Belgio|Bruxelles, Anversa, Liegi|belgium', 'Europe/Minsk|Bielorussia|Minsk|belarus',
    'Europe/Sarajevo|Bosnia ed Erzegovina|Sarajevo, Mostar', 'Europe/Sofia|Bulgaria|Sofia, Varna', 'Asia/Nicosia|Cipro|Nicosia, Limassol|cyprus',
    'Asia/Famagusta|Cipro del Nord|Famagosta|cyprus', 'Europe/Vatican|Città del Vaticano|Vaticano', 'Europe/Zagreb|Croazia|Zagabria, Spalato|croatia',
    'Europe/Copenhagen|Danimarca|Copenaghen|denmark', 'Europe/Tallinn|Estonia|Tallinn', 'Atlantic/Faeroe|Fær Øer|Tórshavn|faroe isole faer oer',
    'Europe/Helsinki|Finlandia|Helsinki, Tampere', 'Europe/Mariehamn|Finlandia, isole Åland|Mariehamn', 'Europe/Paris|Francia|Parigi, Lione, Marsiglia, Nizza|france',
    'Europe/Berlin|Germania|Berlino, Amburgo, Monaco di Baviera, Colonia|germany deutschland', 'Europe/Busingen|Germania, Büsingen|Büsingen', 'Europe/Gibraltar|Gibilterra|Gibilterra',
    'Europe/Athens|Grecia|Atene, Salonicco|greece', 'Europe/Guernsey|Guernsey|Saint Peter Port', 'Europe/Dublin|Irlanda|Dublino, Cork|ireland',
    'Atlantic/Reykjavik|Islanda|Reykjavik|iceland', 'Europe/Isle_of_Man|Isola di Man|Douglas', 'Europe/Jersey|Jersey|Saint Helier',
    'Europe/Belgrade|Kosovo|Pristina', 'Europe/Riga|Lettonia|Riga|latvia', 'Europe/Vaduz|Liechtenstein|Vaduz',
    'Europe/Vilnius|Lituania|Vilnius, Kaunas', 'Europe/Luxembourg|Lussemburgo|Lussemburgo', 'Europe/Skopje|Macedonia del Nord|Skopje',
    'Europe/Malta|Malta|La Valletta', 'Europe/Chisinau|Moldavia|Chișinău|moldova', 'Europe/Monaco|Monaco (Principato)|Montecarlo|monte carlo',
    'Europe/Podgorica|Montenegro|Podgorica', 'Europe/Oslo|Norvegia|Oslo, Bergen|norway', 'Arctic/Longyearbyen|Norvegia, Svalbard|Longyearbyen',
    'Europe/Amsterdam|Paesi Bassi (Olanda)|Amsterdam, Rotterdam, L\'Aia|netherlands', 'Europe/Warsaw|Polonia|Varsavia, Cracovia|poland', 'Europe/Lisbon|Portogallo|Lisbona, Porto|portugal',
    'Atlantic/Azores|Portogallo, Azzorre|Ponta Delgada', 'Atlantic/Madeira|Portogallo, Madera|Funchal|madeira', 'Europe/London|Regno Unito|Londra, Manchester, Edimburgo, Belfast|inghilterra scozia galles irlanda del nord gran bretagna england uk',
    'Europe/Prague|Repubblica Ceca|Praga, Brno|cechia', 'Europe/Bucharest|Romania|Bucarest, Iași, Cluj-Napoca, Timișoara', 'Europe/San_Marino|San Marino|San Marino',
    'Europe/Belgrade|Serbia|Belgrado, Novi Sad', 'Europe/Bratislava|Slovacchia|Bratislava|slovakia', 'Europe/Ljubljana|Slovenia|Lubiana',
    'Europe/Madrid|Spagna|Madrid, Barcellona, Valencia, Siviglia|spain', 'Atlantic/Canary|Spagna, Canarie|Las Palmas, Tenerife', 'Africa/Ceuta|Spagna, Ceuta e Melilla|Ceuta, Melilla',
    'Europe/Stockholm|Svezia|Stoccolma, Göteborg|sweden', 'Europe/Zurich|Svizzera|Zurigo, Ginevra, Berna, Lugano|switzerland', 'Europe/Istanbul|Turchia|Istanbul, Ankara, Smirne|turkey izmir',
    'Europe/Kiev|Ucraina|Kiev, Leopoli, Odessa, Kharkiv|ukraine kyiv lviv', 'Europe/Simferopol|Crimea|Sinferopoli, Sebastopoli|ucraina russia', 'Europe/Budapest|Ungheria|Budapest|hungary',
    'Europe/Moscow|Russia, Mosca|Mosca, San Pietroburgo', 'Europe/Kaliningrad|Russia, Kaliningrad|Kaliningrad', 'Europe/Kirov|Russia, Kirov|Kirov',
    'Europe/Volgograd|Russia, Volgograd|Volgograd', 'Europe/Astrakhan|Russia, Astrakhan|Astrakhan', 'Europe/Saratov|Russia, Saratov|Saratov',
    'Europe/Ulyanovsk|Russia, Uljanovsk|Uljanovsk', 'Europe/Samara|Russia, Samara|Samara', 'Asia/Yekaterinburg|Russia, Urali|Ekaterinburg, Čeljabinsk',
    'Asia/Omsk|Russia, Omsk|Omsk', 'Asia/Novosibirsk|Russia, Novosibirsk|Novosibirsk', 'Asia/Barnaul|Russia, Altaj|Barnaul',
    'Asia/Tomsk|Russia, Tomsk|Tomsk', 'Asia/Novokuznetsk|Russia, Kemerovo|Novokuzneck, Kemerovo', 'Asia/Krasnoyarsk|Russia, Krasnojarsk|Krasnojarsk',
    'Asia/Irkutsk|Russia, Irkutsk|Irkutsk', 'Asia/Chita|Russia, Čita|Čita', 'Asia/Yakutsk|Russia, Jakutsk|Jakutsk',
    'Asia/Khandyga|Russia, Chandyga|Chandyga', 'Asia/Vladivostok|Russia, Vladivostok|Vladivostok, Chabarovsk', 'Asia/Ust-Nera|Russia, Ust\'-Nera|Ust\'-Nera',
    'Asia/Magadan|Russia, Magadan|Magadan', 'Asia/Sakhalin|Russia, Sachalin|Južno-Sachalinsk', 'Asia/Srednekolymsk|Russia, Srednekolymsk|Srednekolymsk',
    'Asia/Kamchatka|Russia, Kamčatka|Petropavlovsk', 'Asia/Anadyr|Russia, Čukotka|Anadyr', 'Africa/Algiers|Algeria|Algeri, Orano',
    'Africa/Luanda|Angola|Luanda', 'Africa/Porto-Novo|Benin|Cotonou, Porto-Novo', 'Africa/Gaborone|Botswana|Gaborone',
    'Africa/Ouagadougou|Burkina Faso|Ouagadougou', 'Africa/Bujumbura|Burundi|Bujumbura', 'Africa/Douala|Camerun|Douala, Yaoundé|cameroon',
    'Atlantic/Cape_Verde|Capo Verde|Praia', 'Africa/Ndjamena|Ciad|N\'Djamena|chad', 'Indian/Comoro|Comore|Moroni',
    'Africa/Brazzaville|Congo-Brazzaville|Brazzaville|repubblica del congo', 'Africa/Kinshasa|Congo, Repubblica Democratica (ovest)|Kinshasa', 'Africa/Lubumbashi|Congo, Repubblica Democratica (est)|Lubumbashi, Goma',
    'Africa/Abidjan|Costa d\'Avorio|Abidjan|ivory coast', 'Africa/Cairo|Egitto|Il Cairo, Alessandria|egypt', 'Africa/Asmera|Eritrea|Asmara',
    'Africa/Mbabane|eSwatini (Swaziland)|Mbabane', 'Africa/Addis_Ababa|Etiopia|Addis Abeba', 'Africa/Libreville|Gabon|Libreville',
    'Africa/Banjul|Gambia|Banjul', 'Africa/Accra|Ghana|Accra, Kumasi', 'Africa/Djibouti|Gibuti|Gibuti',
    'Africa/Conakry|Guinea|Conakry', 'Africa/Bissau|Guinea-Bissau|Bissau', 'Africa/Malabo|Guinea Equatoriale|Malabo',
    'Africa/Nairobi|Kenya|Nairobi, Mombasa', 'Africa/Maseru|Lesotho|Maseru', 'Africa/Monrovia|Liberia|Monrovia',
    'Africa/Tripoli|Libia|Tripoli, Bengasi', 'Indian/Antananarivo|Madagascar|Antananarivo', 'Africa/Blantyre|Malawi|Blantyre, Lilongwe',
    'Africa/Bamako|Mali|Bamako', 'Africa/Casablanca|Marocco|Casablanca, Rabat, Marrakech, Fès|morocco', 'Africa/Nouakchott|Mauritania|Nouakchott',
    'Indian/Mauritius|Mauritius|Port Louis', 'Indian/Mayotte|Mayotte (Francia)|Mamoudzou', 'Africa/Maputo|Mozambico|Maputo',
    'Africa/Windhoek|Namibia|Windhoek', 'Africa/Niamey|Niger|Niamey', 'Africa/Lagos|Nigeria|Lagos, Abuja, Benin City',
    'Africa/Bangui|Repubblica Centrafricana|Bangui', 'Indian/Reunion|Riunione (Francia)|Saint-Denis', 'Africa/Kigali|Ruanda|Kigali|rwanda',
    'Africa/El_Aaiun|Sahara Occidentale|El Aaiún|laayoune', 'Atlantic/St_Helena|Sant\'Elena|Jamestown', 'Africa/Sao_Tome|São Tomé e Príncipe|São Tomé',
    'Africa/Dakar|Senegal|Dakar', 'Indian/Mahe|Seychelles|Victoria', 'Africa/Freetown|Sierra Leone|Freetown',
    'Africa/Mogadishu|Somalia|Mogadiscio', 'Africa/Johannesburg|Sudafrica|Johannesburg, Città del Capo, Durban|south africa', 'Africa/Khartoum|Sudan|Khartum',
    'Africa/Juba|Sudan del Sud|Giuba', 'Africa/Dar_es_Salaam|Tanzania|Dar es Salaam, Zanzibar', 'Africa/Lome|Togo|Lomé',
    'Africa/Tunis|Tunisia|Tunisi, Sfax', 'Africa/Kampala|Uganda|Kampala', 'Africa/Lusaka|Zambia|Lusaka',
    'Africa/Harare|Zimbabwe|Harare', 'Asia/Jerusalem|Israele|Gerusalemme, Tel Aviv, Haifa|israel yafo giaffa', 'Asia/Hebron|Palestina, Cisgiordania|Betlemme, Hebron, Ramallah|territori palestinesi bethlehem',
    'Asia/Gaza|Palestina, Striscia di Gaza|Gaza|territori palestinesi', 'Asia/Kabul|Afghanistan|Kabul', 'Asia/Riyadh|Arabia Saudita|Riad, Gedda, La Mecca|saudi arabia',
    'Asia/Yerevan|Armenia|Erevan', 'Asia/Baku|Azerbaigian|Baku', 'Asia/Bahrain|Bahrein|Manama',
    'Asia/Dhaka|Bangladesh|Dacca, Chittagong', 'Asia/Thimphu|Bhutan|Thimphu', 'Asia/Rangoon|Birmania (Myanmar)|Yangon',
    'Asia/Brunei|Brunei|Bandar Seri Begawan', 'Asia/Phnom_Penh|Cambogia|Phnom Penh', 'Asia/Shanghai|Cina|Pechino, Shanghai, Canton, Wenzhou|china beijing',
    'Asia/Urumqi|Cina, ora locale dello Xinjiang|Ürümqi', 'Asia/Pyongyang|Corea del Nord|Pyongyang', 'Asia/Seoul|Corea del Sud|Seul, Busan|korea',
    'Asia/Dubai|Emirati Arabi Uniti|Dubai, Abu Dhabi|uae', 'Asia/Manila|Filippine|Manila, Cebu, Davao|philippines', 'Asia/Tbilisi|Georgia (Caucaso)|Tbilisi',
    'Asia/Tokyo|Giappone|Tokyo, Osaka, Kyoto|japan', 'Asia/Amman|Giordania|Amman|jordan', 'Asia/Hong_Kong|Hong Kong|Hong Kong|cina',
    'Asia/Calcutta|India|Nuova Delhi, Mumbai, Calcutta, Chennai|bombay kolkata', 'Asia/Jakarta|Indonesia, ovest|Giacarta, Surabaya, Medan', 'Asia/Pontianak|Indonesia, Borneo occidentale|Pontianak',
    'Asia/Makassar|Indonesia, centro|Bali, Makassar', 'Asia/Jayapura|Indonesia, est|Jayapura', 'Asia/Tehran|Iran|Teheran',
    'Asia/Baghdad|Iraq|Baghdad, Mosul, Erbil', 'Asia/Almaty|Kazakistan|Almaty, Astana', 'Asia/Qostanay|Kazakistan, Qostanay|Qostanay',
    'Asia/Aqtobe|Kazakistan, Aqtöbe|Aqtöbe', 'Asia/Aqtau|Kazakistan, Aqtau|Aqtau', 'Asia/Atyrau|Kazakistan, Atyrau|Atyrau',
    'Asia/Oral|Kazakistan, Oral|Oral', 'Asia/Qyzylorda|Kazakistan, Qyzylorda|Qyzylorda', 'Asia/Bishkek|Kirghizistan|Bishkek',
    'Asia/Kuwait|Kuwait|Kuwait City', 'Asia/Vientiane|Laos|Vientiane', 'Asia/Beirut|Libano|Beirut|lebanon',
    'Asia/Macau|Macao|Macao|cina', 'Indian/Maldives|Maldive|Malé', 'Asia/Kuala_Lumpur|Malaysia|Kuala Lumpur',
    'Asia/Kuching|Malaysia, Borneo|Kuching, Kota Kinabalu', 'Asia/Ulaanbaatar|Mongolia|Ulan Bator', 'Asia/Hovd|Mongolia, ovest|Hovd',
    'Asia/Katmandu|Nepal|Kathmandu', 'Asia/Muscat|Oman|Mascate', 'Asia/Karachi|Pakistan|Karachi, Lahore, Islamabad',
    'Asia/Qatar|Qatar|Doha', 'Asia/Singapore|Singapore|Singapore', 'Asia/Damascus|Siria|Damasco, Aleppo|syria',
    'Asia/Colombo|Sri Lanka|Colombo, Negombo', 'Asia/Dushanbe|Tagikistan|Dušanbe', 'Asia/Taipei|Taiwan|Taipei',
    'Asia/Bangkok|Thailandia|Bangkok', 'Asia/Dili|Timor Est|Dili', 'Asia/Ashgabat|Turkmenistan|Ashgabat',
    'Asia/Tashkent|Uzbekistan, est|Tashkent', 'Asia/Samarkand|Uzbekistan, ovest|Samarcanda, Bukhara', 'Asia/Saigon|Vietnam, sud|Ho Chi Minh (Saigon)',
    'Asia/Bangkok|Vietnam, nord|Hanoi, Haiphong', 'Asia/Aden|Yemen|Sana\'a, Aden', 'Indian/Christmas|Isola di Natale (Australia)|Flying Fish Cove',
    'Indian/Cocos|Isole Cocos (Australia)|West Island', 'Indian/Chagos|Isole Chagos|Diego Garcia', 'America/New_York|Stati Uniti, costa est|New York, Miami, Boston, Washington, Atlanta|usa america florida',
    'America/Chicago|Stati Uniti, centro|Chicago, Houston, Dallas, New Orleans|usa america texas', 'America/Denver|Stati Uniti, Montagne Rocciose|Denver, Salt Lake City|usa america colorado', 'America/Phoenix|Stati Uniti, Arizona|Phoenix|usa america',
    'America/Los_Angeles|Stati Uniti, costa ovest|Los Angeles, San Francisco, Las Vegas, Seattle|usa america california', 'America/Anchorage|Stati Uniti, Alaska|Anchorage|usa america', 'America/Juneau|Stati Uniti, Alaska (Juneau)|Juneau|usa',
    'America/Sitka|Stati Uniti, Alaska (Sitka)|Sitka|usa', 'America/Metlakatla|Stati Uniti, Alaska (Metlakatla)|Metlakatla|usa', 'America/Yakutat|Stati Uniti, Alaska (Yakutat)|Yakutat|usa',
    'America/Nome|Stati Uniti, Alaska (Nome)|Nome|usa', 'America/Adak|Stati Uniti, isole Aleutine|Adak|usa', 'Pacific/Honolulu|Stati Uniti, Hawaii|Honolulu|usa america',
    'America/Detroit|Stati Uniti, Michigan|Detroit|usa america', 'America/Menominee|Stati Uniti, Michigan (Menominee)|Menominee|usa', 'America/Boise|Stati Uniti, Idaho|Boise|usa america',
    'America/Louisville|Stati Uniti, Kentucky|Louisville|usa america', 'America/Kentucky/Monticello|Stati Uniti, Kentucky (Monticello)|Monticello|usa', 'America/Indianapolis|Stati Uniti, Indiana|Indianapolis|usa america',
    'America/Indiana/Knox|Stati Uniti, Indiana (Knox)|Knox|usa', 'America/Indiana/Marengo|Stati Uniti, Indiana (Marengo)|Marengo|usa', 'America/Indiana/Petersburg|Stati Uniti, Indiana (Petersburg)|Petersburg|usa',
    'America/Indiana/Tell_City|Stati Uniti, Indiana (Tell City)|Tell City|usa', 'America/Indiana/Vevay|Stati Uniti, Indiana (Vevay)|Vevay|usa', 'America/Indiana/Vincennes|Stati Uniti, Indiana (Vincennes)|Vincennes|usa',
    'America/Indiana/Winamac|Stati Uniti, Indiana (Winamac)|Winamac|usa', 'America/North_Dakota/Beulah|Stati Uniti, Nord Dakota (Beulah)|Beulah|usa', 'America/North_Dakota/Center|Stati Uniti, Nord Dakota (Center)|Center|usa',
    'America/North_Dakota/New_Salem|Stati Uniti, Nord Dakota (New Salem)|New Salem|usa', 'America/Toronto|Canada, est|Toronto, Montréal, Ottawa, Québec|ontario', 'America/Winnipeg|Canada, Manitoba|Winnipeg',
    'America/Regina|Canada, Saskatchewan|Regina, Saskatoon', 'America/Swift_Current|Canada, Saskatchewan (Swift Current)|Swift Current', 'America/Edmonton|Canada, Alberta|Calgary, Edmonton',
    'America/Vancouver|Canada, costa ovest|Vancouver, Victoria|british columbia', 'America/Halifax|Canada, Nuova Scozia|Halifax', 'America/Glace_Bay|Canada, Nuova Scozia (Glace Bay)|Glace Bay',
    'America/Moncton|Canada, Nuovo Brunswick|Moncton', 'America/St_Johns|Canada, Terranova|St. John\'s', 'America/Goose_Bay|Canada, Labrador|Goose Bay',
    'America/Blanc-Sablon|Canada, Blanc-Sablon|Blanc-Sablon', 'America/Whitehorse|Canada, Yukon|Whitehorse', 'America/Dawson|Canada, Yukon (Dawson)|Dawson',
    'America/Dawson_Creek|Canada, Dawson Creek|Dawson Creek', 'America/Fort_Nelson|Canada, Fort Nelson|Fort Nelson', 'America/Creston|Canada, Creston|Creston',
    'America/Iqaluit|Canada, Nunavut est|Iqaluit', 'America/Rankin_Inlet|Canada, Nunavut centro|Rankin Inlet', 'America/Resolute|Canada, Resolute|Resolute',
    'America/Cambridge_Bay|Canada, Nunavut ovest|Cambridge Bay', 'America/Inuvik|Canada, Territori del Nord-Ovest|Inuvik', 'America/Coral_Harbour|Canada, Atikokan|Atikokan',
    'America/Godthab|Groenlandia|Nuuk|greenland', 'America/Danmarkshavn|Groenlandia, Danmarkshavn|Danmarkshavn', 'America/Scoresbysund|Groenlandia, est|Ittoqqortoormiit',
    'America/Thule|Groenlandia, Thule|Thule', 'America/Miquelon|Saint-Pierre e Miquelon|Saint-Pierre', 'Atlantic/Bermuda|Bermuda|Hamilton',
    'America/Mexico_City|Messico, centro|Città del Messico, Guadalajara, Puebla|mexico', 'America/Monterrey|Messico, nord-est|Monterrey|mexico', 'America/Merida|Messico, Yucatán|Mérida|mexico',
    'America/Cancun|Messico, Quintana Roo|Cancún|mexico', 'America/Tijuana|Messico, Bassa California|Tijuana|mexico', 'America/Mazatlan|Messico, Pacifico|Mazatlán, La Paz|mexico',
    'America/Hermosillo|Messico, Sonora|Hermosillo|mexico', 'America/Chihuahua|Messico, Chihuahua|Chihuahua|mexico', 'America/Ciudad_Juarez|Messico, Ciudad Juárez|Ciudad Juárez|mexico',
    'America/Ojinaga|Messico, Ojinaga|Ojinaga|mexico', 'America/Matamoros|Messico, Matamoros|Matamoros, Reynosa|mexico', 'America/Bahia_Banderas|Messico, Bahía de Banderas|Bucerías|mexico',
    'America/Anguilla|Anguilla|The Valley', 'America/Antigua|Antigua e Barbuda|Saint John\'s', 'America/Aruba|Aruba|Oranjestad',
    'America/Nassau|Bahamas|Nassau', 'America/Barbados|Barbados|Bridgetown', 'America/Belize|Belize|Belize City',
    'America/Kralendijk|Bonaire|Kralendijk', 'America/Costa_Rica|Costa Rica|San José', 'America/Havana|Cuba|L\'Avana, Santiago di Cuba|habana',
    'America/Curacao|Curaçao|Willemstad', 'America/Dominica|Dominica|Roseau', 'America/El_Salvador|El Salvador|San Salvador',
    'America/Jamaica|Giamaica|Kingston', 'America/Grenada|Grenada|Saint George\'s', 'America/Guadeloupe|Guadalupa (Francia)|Pointe-à-Pitre',
    'America/Guatemala|Guatemala|Città del Guatemala', 'America/Port-au-Prince|Haiti|Port-au-Prince', 'America/Tegucigalpa|Honduras|Tegucigalpa, San Pedro Sula',
    'America/Cayman|Isole Cayman|George Town', 'America/Grand_Turk|Turks e Caicos|Cockburn Town', 'America/Tortola|Isole Vergini Britanniche|Road Town',
    'America/St_Thomas|Isole Vergini Americane|Charlotte Amalie', 'America/Martinique|Martinica (Francia)|Fort-de-France', 'America/Montserrat|Montserrat|Plymouth',
    'America/Managua|Nicaragua|Managua', 'America/Panama|Panama|Panama', 'America/Puerto_Rico|Porto Rico|San Juan',
    'America/Santo_Domingo|Repubblica Dominicana|Santo Domingo, Santiago', 'America/St_Barthelemy|Saint-Barthélemy|Gustavia', 'America/St_Kitts|Saint Kitts e Nevis|Basseterre',
    'America/St_Lucia|Saint Lucia|Castries', 'America/Marigot|Saint-Martin (Francia)|Marigot', 'America/St_Vincent|Saint Vincent e Grenadine|Kingstown',
    'America/Lower_Princes|Sint Maarten|Philipsburg', 'America/Port_of_Spain|Trinidad e Tobago|Port of Spain', 'America/Buenos_Aires|Argentina, Buenos Aires|Buenos Aires, La Plata, Mar del Plata',
    'America/Cordoba|Argentina, centro e nord|Córdoba, Rosario, Santa Fe', 'America/Mendoza|Argentina, Mendoza|Mendoza', 'America/Argentina/Tucuman|Argentina, Tucumán|Tucumán',
    'America/Argentina/Salta|Argentina, Salta e Patagonia nord|Salta, Neuquén, Bariloche', 'America/Jujuy|Argentina, Jujuy|San Salvador de Jujuy', 'America/Catamarca|Argentina, Catamarca e Chubut|Catamarca',
    'America/Argentina/La_Rioja|Argentina, La Rioja|La Rioja', 'America/Argentina/San_Juan|Argentina, San Juan|San Juan', 'America/Argentina/San_Luis|Argentina, San Luis|San Luis',
    'America/Argentina/Rio_Gallegos|Argentina, Santa Cruz|Río Gallegos', 'America/Argentina/Ushuaia|Argentina, Terra del Fuoco|Ushuaia', 'America/La_Paz|Bolivia|La Paz, Santa Cruz',
    'America/Sao_Paulo|Brasile, sud e sud-est|San Paolo, Rio de Janeiro, Brasilia, Curitiba|brazil', 'America/Bahia|Brasile, Bahia|Salvador|brazil', 'America/Fortaleza|Brasile, Ceará e nord-est|Fortaleza, Natal|brazil',
    'America/Recife|Brasile, Pernambuco|Recife|brazil', 'America/Maceio|Brasile, Alagoas e Sergipe|Maceió, Aracaju|brazil', 'America/Belem|Brasile, Pará est|Belém|brazil',
    'America/Santarem|Brasile, Pará ovest|Santarém|brazil', 'America/Araguaina|Brasile, Tocantins|Palmas, Araguaína|brazil', 'America/Manaus|Brasile, Amazzonia|Manaus|brazil amazonas',
    'America/Eirunepe|Brasile, Amazzonia ovest|Eirunepé|brazil', 'America/Cuiaba|Brasile, Mato Grosso|Cuiabá|brazil', 'America/Campo_Grande|Brasile, Mato Grosso do Sul|Campo Grande|brazil',
    'America/Porto_Velho|Brasile, Rondônia|Porto Velho|brazil', 'America/Boa_Vista|Brasile, Roraima|Boa Vista|brazil', 'America/Rio_Branco|Brasile, Acre|Rio Branco|brazil',
    'America/Noronha|Brasile, Fernando de Noronha|Fernando de Noronha|brazil', 'America/Santiago|Cile|Santiago, Valparaíso|chile', 'America/Punta_Arenas|Cile, Magellano|Punta Arenas|chile',
    'America/Coyhaique|Cile, Aysén|Coyhaique|chile', 'Pacific/Easter|Cile, Isola di Pasqua|Hanga Roa|chile', 'America/Bogota|Colombia|Bogotà, Medellín, Cali',
    'America/Guayaquil|Ecuador|Quito, Guayaquil', 'Pacific/Galapagos|Ecuador, Galápagos|Puerto Ayora', 'America/Guyana|Guyana|Georgetown',
    'America/Cayenne|Guyana francese|Caienna', 'Atlantic/Stanley|Isole Falkland (Malvine)|Stanley', 'America/Asuncion|Paraguay|Asunción',
    'America/Lima|Perù|Lima, Cusco', 'America/Paramaribo|Suriname|Paramaribo', 'America/Montevideo|Uruguay|Montevideo',
    'America/Caracas|Venezuela|Caracas, Maracaibo', 'Atlantic/South_Georgia|Georgia del Sud|Grytviken', 'Australia/Sydney|Australia, Nuovo Galles del Sud|Sydney, Canberra',
    'Australia/Melbourne|Australia, Victoria|Melbourne', 'Australia/Brisbane|Australia, Queensland|Brisbane, Gold Coast', 'Australia/Lindeman|Australia, isole Whitsunday|Lindeman',
    'Australia/Adelaide|Australia Meridionale|Adelaide', 'Australia/Darwin|Australia, Territorio del Nord|Darwin', 'Australia/Perth|Australia Occidentale|Perth',
    'Australia/Eucla|Australia, Eucla|Eucla', 'Australia/Hobart|Australia, Tasmania|Hobart', 'Australia/Broken_Hill|Australia, Broken Hill|Broken Hill',
    'Australia/Lord_Howe|Australia, isola Lord Howe|Lord Howe', 'Pacific/Auckland|Nuova Zelanda|Auckland, Wellington|new zealand', 'Pacific/Chatham|Nuova Zelanda, isole Chatham|Waitangi',
    'Pacific/Fiji|Figi|Suva|fiji', 'Pacific/Guam|Guam|Hagåtña', 'Pacific/Tarawa|Kiribati, isole Gilbert|Tarawa',
    'Pacific/Enderbury|Kiribati, isole della Fenice|Kanton', 'Pacific/Kiritimati|Kiribati, isole della Linea|Kiritimati', 'Pacific/Saipan|Isole Marianne|Saipan',
    'Pacific/Majuro|Isole Marshall|Majuro', 'Pacific/Kwajalein|Isole Marshall, Kwajalein|Kwajalein', 'Pacific/Ponape|Micronesia, Pohnpei|Palikir',
    'Pacific/Truk|Micronesia, Chuuk e Yap|Weno', 'Pacific/Kosrae|Micronesia, Kosrae|Kosrae', 'Pacific/Nauru|Nauru|Yaren',
    'Pacific/Niue|Niue|Alofi', 'Pacific/Norfolk|Isola Norfolk (Australia)|Kingston', 'Pacific/Noumea|Nuova Caledonia (Francia)|Nouméa',
    'Pacific/Palau|Palau|Koror', 'Pacific/Port_Moresby|Papua Nuova Guinea|Port Moresby', 'Pacific/Bougainville|Papua Nuova Guinea, Bougainville|Arawa',
    'Pacific/Pitcairn|Isole Pitcairn|Adamstown', 'Pacific/Tahiti|Polinesia francese, Tahiti|Papeete', 'Pacific/Marquesas|Polinesia francese, isole Marchesi|Nuku Hiva',
    'Pacific/Gambier|Polinesia francese, isole Gambier|Rikitea', 'Pacific/Rarotonga|Isole Cook|Avarua', 'Pacific/Guadalcanal|Isole Salomone|Honiara',
    'Pacific/Apia|Samoa|Apia', 'Pacific/Pago_Pago|Samoa Americane|Pago Pago', 'Pacific/Fakaofo|Tokelau|Fakaofo',
    'Pacific/Tongatapu|Tonga|Nuku\'alofa', 'Pacific/Funafuti|Tuvalu|Funafuti', 'Pacific/Efate|Vanuatu|Port Vila',
    'Pacific/Wallis|Wallis e Futuna|Mata-Utu', 'Pacific/Midway|Isole Midway (Stati Uniti)|Midway', 'Pacific/Wake|Isola di Wake (Stati Uniti)|Wake'
  ];

  var api = { leggi: leggi, elenco: elenco, cerca: cerca, vicini: vicini, ELENCO: ELENCO, canonico: canonico };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Fusi = api;
})(typeof window !== 'undefined' ? window : globalThis);
