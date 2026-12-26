/*
 * natale.js - calcolo del tema natale (tutto nel browser o in Node, nessuna rete).
 * Usa astro.js (Sole e Luna, Meeus cap. 25 e 47) e cielo.js (precessione e confini IAU).
 * Pianeti: elementi kepleriani di E. M. Standish (JPL, "Keypl Elements for Approximate Positions of the
 * Major Planets", tabella 1, validi 1800-2050) con i termini aggiuntivi per Giove e Saturno.
 * Precisione attesa (controllata con JPL Horizons): circa 1-2 primi d'arco su 1900-2050.
 * Il segno e' calcolato al primo d'arco: un corpo a meno di 1 primo da un confine di segno puo' differire da altre fonti.
 * Il confronto con le costellazioni usa coordinate J2000 (le stesse dei confini); il segno tropicale
 * usa la longitudine eclittica "della data". Nutazione e aberrazione (circa 20 secondi d'arco) sono trascurate.
 */
(function (root) {
  'use strict';
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var A = root.AstroCal || (typeof require !== 'undefined' ? require('./astro.js') : null);
  var CI = root.Cielo || (typeof require !== 'undefined' ? require('./cielo.js') : null);
  function norm(x) { return ((x % 360) + 360) % 360; }

  var SEGNI12 = ['Ariete', 'Toro', 'Gemelli', 'Cancro', 'Leone', 'Vergine', 'Bilancia', 'Scorpione', 'Sagittario', 'Capricorno', 'Acquario', 'Pesci'];

  // Elementi [valore a J2000, variazione per secolo]: a (UA), e, I, L, long. perielio, long. nodo (gradi)
  var EL = {
    Mercurio: [[0.38709927, 0.00000037], [0.20563593, 0.00001906], [7.00497902, -0.00594749], [252.25032350, 149472.67411175], [77.45779628, 0.16047689], [48.33076593, -0.12534081]],
    Venere: [[0.72333566, 0.00000390], [0.00677672, -0.00004107], [3.39467605, -0.00078890], [181.97909950, 58517.81538729], [131.60246718, 0.00268329], [76.67984255, -0.27769418]],
    Terra: [[1.00000261, 0.00000562], [0.01671123, -0.00004392], [-0.00001531, -0.01294668], [100.46457166, 35999.37244981], [102.93768193, 0.32327364], [0, 0]],
    Marte: [[1.52371034, 0.00001847], [0.09339410, 0.00007882], [1.84969142, -0.00813131], [-4.55343205, 19140.30268499], [-23.94362959, 0.44441088], [49.55953891, -0.29257343]],
    Giove: [[5.20288700, -0.00011607], [0.04838624, -0.00013253], [1.30439695, -0.00183714], [34.39644051, 3034.74612775], [14.72847983, 0.21252668], [100.47390909, 0.20469106]],
    Saturno: [[9.53667594, -0.00125060], [0.05386179, -0.00050991], [2.48599187, 0.00193609], [49.95424423, 1222.49362201], [92.59887831, -0.41897216], [113.66242448, -0.28867794]]
  };

  // Correzione per Giove e Saturno. Gli elementi kepleriani di Standish da soli sbagliano fino a 10 primi d'arco
  // per Saturno, per via delle perturbazioni reciproche (la "grande disuguaglianza" 2Giove-5Saturno e simili).
  // Qui si aggiunge una serie di termini periodici (argomenti i*Lgiove + j*Lsaturno), con i coefficienti
  // adattati ai minimi quadrati sulle posizioni eliocentriche di JPL Horizons (DE441), una ogni 15 giorni dal
  // 1850 al 2100. Componenti: lungo il raggio, tangente nel piano, verticale (UA). Valida SOLO tra 1850 e 2100.
  // Colonne di ogni componente: 1, T, T^2, poi per ogni argomento sin, cos (e T*sin, T*cos se il terzo valore e' 1).
  var CORR = {"Giove":{"args":[[2,-5,1],[2,-2,0],[1,-2,0],[1,-5,0],[1,0,1],[1,-1,0],[2,-3,0],[3,-3,0],[2,-4,0],[3,-4,0],[1,-3,0],[3,-2,0]],"k":[[-0.157923,0.0846771,0.0247332,-0.16744,-0.160948,0.0267159,-0.0426719,-6.90488e-05,-0.00281359,-0.000112666,-0.000300215,-0.00130241,-0.000165935,0.0010616,-0.00027728,7.48234e-05,0.000676976,2.08945e-05,0.000643849,-0.000716974,-0.000522622,-5.00289e-05,-0.000301509,7.02561e-05,3.45327e-05,0.000197879,0.000128581,7.52927e-06,-5.41836e-06,-2.56314e-05,-0.000121577],[-1.02239,-0.0451251,0.138401,0.108576,-1.02048,0.197574,0.0323594,0.00497017,-0.000112449,0.00321653,-0.000455889,-0.000379799,0.00308759,0.000611745,0.0025724,-0.00168197,0.000402565,-0.00196843,6.86739e-05,0.00114084,-0.0016749,0.000427771,-7.03529e-05,-2.17033e-05,0.000223868,-0.000210567,0.000325079,-0.000168157,0.00031413,0.000179443,-3.49229e-05],[-0.449911,0.0527854,0.0635434,-0.0986786,-0.45167,0.084413,-0.0255897,-1.68298e-05,-3.6855e-05,-1.5804e-05,6.4641e-05,0.000150501,7.17278e-05,-0.000157732,8.36002e-05,-0.000139904,-5.73725e-05,2.74952e-06,5.10142e-06,4.1488e-06,-5.64392e-05,-1.32251e-05,-8.94352e-06,1.40276e-05,3.20873e-05,-5.42906e-07,1.08726e-05,2.69768e-05,1.78576e-05,-6.11825e-06,-2.31066e-05]]},"Saturno":{"args":[[2,-5,1],[0,1,1],[2,-4,0],[1,-2,0],[1,-1,0],[2,-2,0],[1,-3,0],[2,-3,0],[1,0,1],[1,-5,0],[0,2,0],[1,1,0]],"k":[[11.0251,-0.782534,-1.5365,1.39452,11.0471,-2.09077,0.368252,-0.0135624,0.000884565,-0.00330769,0.00670144,-0.011412,0.00260382,0.000737913,0.00539998,0.00067358,0.00804567,-2.90004e-05,0.00141366,0.00104089,0.000294418,-0.000726868,-0.000639603,1.23756e-05,-0.000132805,9.16918e-05,0.000260605,-0.000235728,-7.35116e-05,0.000127639,0.00019821,0.000121812,0.000109964],[33.9348,-3.19326,-4.75391,5.86797,34.0361,-6.40849,1.50752,-0.00360869,-0.0280637,-0.0152168,-0.00606575,-0.00635278,-0.0244707,-0.0187366,0.00350852,0.000405823,0.000996259,-0.00151578,-8.6337e-06,0.000414331,-0.00140683,0.00098889,-0.00085137,0.00046607,0.000221844,5.86181e-05,0.000220213,-0.000396016,-0.000161198,-0.000180595,0.000323478,-0.000118118,0.000149475],[2.08889,-0.282217,-0.295724,0.53341,2.09819,-0.39115,0.137967,0.00090935,-0.00137733,6.6859e-05,-0.00117132,0.000860418,-0.00111734,-2.03296e-05,-3.33259e-05,0.000221447,0.000282992,4.28445e-08,-6.50862e-06,0.000125147,-0.000524153,2.3296e-05,5.89087e-05,7.52004e-05,-3.78908e-05,-7.21618e-05,6.84255e-05,-9.54669e-05,9.82963e-05,-9.23598e-05,0.000129421,-5.0283e-06,1.54064e-05]]}};
  // posizione eliarmonica rettangolare eclittica J2000 (UA)
  function helio(nome, T) {
    var e = EL[nome], a = e[0][0] + e[0][1] * T, ec = e[1][0] + e[1][1] * T, I = (e[2][0] + e[2][1] * T) * D2R;
    var L = e[3][0] + e[3][1] * T, w = e[4][0] + e[4][1] * T, N = e[5][0] + e[5][1] * T;
    var M = L - w;
    M = norm(M); if (M > 180) M -= 360;
    var Mr = M * D2R, E = Mr + ec * Math.sin(Mr), i, dE;           // equazione di Keplero (Newton)
    for (i = 0; i < 12; i++) { dE = (E - ec * Math.sin(E) - Mr) / (1 - ec * Math.cos(E)); E -= dE; if (Math.abs(dE) < 1e-12) break; }
    var xp = a * (Math.cos(E) - ec), yp = a * Math.sqrt(1 - ec * ec) * Math.sin(E);
    var om = (w - N) * D2R, Nr = N * D2R, co = Math.cos(om), so = Math.sin(om), cN = Math.cos(Nr), sN = Math.sin(Nr), cI = Math.cos(I), sI = Math.sin(I);
    var P = [(co * cN - so * sN * cI) * xp + (-so * cN - co * sN * cI) * yp,
             (co * sN + so * cN * cI) * xp + (-so * sN + co * cN * cI) * yp,
             so * sI * xp + co * sI * yp];
    var C = CORR[nome];
    if (C) {
      var lj = (EL.Giove[3][0] + EL.Giove[3][1] * T) * D2R, ls = (EL.Saturno[3][0] + EL.Saturno[3][1] * T) * D2R;
      var cols = [1, T, T * T], q, ar;
      for (q = 0; q < C.args.length; q++) {
        ar = C.args[q][0] * lj + C.args[q][1] * ls;
        cols.push(Math.sin(ar), Math.cos(ar));
        if (C.args[q][2]) cols.push(T * Math.sin(ar), T * Math.cos(ar));
      }
      var dd = [0, 0, 0], k, m;
      for (k = 0; k < 3; k++) for (m = 0; m < cols.length; m++) dd[k] += C.k[k][m] * cols[m];
      var rn = Math.sqrt(P[0] * P[0] + P[1] * P[1] + P[2] * P[2]), rx = P[0] / rn, ry = P[1] / rn, tl = Math.sqrt(rx * rx + ry * ry);
      var tx = -ry / tl, ty = rx / tl;                      // tangente nel piano: asse z incrociato col raggio
      P = [P[0] + dd[0] * rx + dd[1] * tx, P[1] + dd[0] * ry + dd[1] * ty, P[2] + dd[0] * (P[2] / rn) + dd[2]];
    }
    return P;
  }
  // Pianeta visto dalla Terra: longitudine e latitudine eclittiche J2000 (con tempo di luce)
  function geoJ2000(nome, jdTT) {
    var T = (jdTT - 2451545) / 36525, earth = helio('Terra', T), tau = 0, p, d = 0, k;
    for (k = 0; k < 3; k++) {
      p = helio(nome, T - tau / 36525);
      var dx = p[0] - earth[0], dy = p[1] - earth[1], dz = p[2] - earth[2];
      d = Math.sqrt(dx * dx + dy * dy + dz * dz); tau = 0.0057755183 * d;
    }
    return { lon: norm(Math.atan2(dy, dx) * R2D), lat: Math.asin(dz / d) * R2D, dist: d };
  }
  var EPS2000 = 23.4392911 * D2R;
  function eclToEq2000(lon, lat) {
    var l = lon * D2R, b = lat * D2R;
    var ra = Math.atan2(Math.sin(l) * Math.cos(EPS2000) - Math.tan(b) * Math.sin(EPS2000), Math.cos(l));
    var dec = Math.asin(Math.sin(b) * Math.cos(EPS2000) + Math.cos(b) * Math.sin(EPS2000) * Math.sin(l));
    return [norm(ra * R2D), dec * R2D];
  }
  function epsDate(T) { return (23.4392911 - 46.8150 / 3600 * T - 0.00059 / 3600 * T * T + 0.001813 / 3600 * T * T * T) * D2R; }
  // equatoriale (della data) -> longitudine eclittica della data
  function eqToLon(ra, dec, T) {
    var e = epsDate(T), a = ra * D2R, d = dec * D2R;
    return norm(Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a)) * R2D);
  }
  // longitudine J2000 -> longitudine della data (precessione rigorosa passando dalle coordinate equatoriali)
  function lonOfDate(lon2000, lat2000, jd) {
    var eq = eclToEq2000(lon2000, lat2000), p = CI.precess(eq[0], eq[1], 2451545, jd);
    return eqToLon(p[0], p[1], (jd - 2451545) / 36525);
  }

  // Differenza tra tempo dinamico e tempo universale in secondi (Espenak-Meeus, anni 1900-2050)
  function deltaT(y) {
    var t;
    if (y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t * t * t - 0.000197 * t * t * t * t; }
    if (y < 1941) { t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t * t * t; }
    if (y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t * t * t / 2547; }
    if (y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t * t * t / 718; }
    if (y < 2005) { t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t * t * t + 0.000651814 * t * t * t * t + 0.00002373599 * t * t * t * t * t; }
    t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }

  // Tempo siderale medio a Greenwich in gradi (Meeus cap. 12, formula 12.4); jdUT = tempo universale
  function gmst(jdUT) {
    var T = (jdUT - 2451545) / 36525;
    return norm(280.46061837 + 360.98564736629 * (jdUT - 2451545) + 0.000387933 * T * T - T * T * T / 38710000);
  }
  // Ascendente (longitudine eclittica di chi sorge a est). lat e lon in gradi, lon positiva a est.
  function ascendente(jdUT, lat, lon) {
    var T = (jdUT - 2451545) / 36525, e = epsDate(T), th = (gmst(jdUT) + lon) * D2R, f = lat * D2R;
    return norm(Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(f) * Math.sin(e))) * R2D);
  }

  // ---------- Ora locale -> istante universale, con l'ora legale storica del fuso IANA ----------
  var fmtCache = {};
  function offsetMs(tz, ms) {                       // differenza (ora locale - UTC) in quell'istante
    var f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    var p = {}, a = f.formatToParts(new Date(ms));
    for (var i = 0; i < a.length; i++) p[a[i].type] = a[i].value;
    var asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return asUtc - Math.floor(ms / 1000) * 1000;
  }
  function localToUtcMs(y, mo, d, h, mi, tz) {
    var naive = Date.UTC(y, mo - 1, d, h, mi), ms = naive - offsetMs(tz, naive);
    ms = naive - offsetMs(tz, ms);                  // seconda passata: corregge i giorni del cambio ora
    return ms;
  }
  function tzValido(tz) { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch (e) { return false; } }
  // Nome del fuso accettato da questo browser, oppure null. Alcuni browser vecchi conoscono solo il nome antico
  // (Europe/Kiev) e altri solo quello nuovo (Europe/Kyiv): si prova l'alternativa prima di arrendersi.
  var ALIAS = { 'Europe/Kyiv': 'Europe/Kiev', 'Europe/Kiev': 'Europe/Kyiv' };
  function tzRisolto(tz) {
    if (tzValido(tz)) return tz;
    if (ALIAS[tz] && tzValido(ALIAS[tz])) return ALIAS[tz];
    return null;
  }

  // ---------- Calcolo completo ----------
  // in: {y, mo, d, h, mi, lat, lon, tz}. Restituisce l'elenco dei corpi (7 + ascendente).
  function calcola(inp) {
    var tz = tzRisolto(inp.tz);
    if (!tz) throw new Error('fuso');
    var ms = localToUtcMs(inp.y, inp.mo, inp.d, inp.h, inp.mi, tz);
    var jdUT = ms / 86400000 + 2440587.5, jd = jdUT + deltaT(inp.y + (inp.mo - 0.5) / 12) / 86400;
    var out = [];
    function aggiungi(id, nome, lon, cost, extra) {
      var deg = lon % 30;
      out.push({ id: id, nome: nome, lon: lon, segno: SEGNI12[Math.floor(lon / 30)], gradi: Math.floor(deg), primi: Math.floor((deg - Math.floor(deg)) * 60), costellazione: cost, ritrogrado: false });
    }
    var sl = A.sunLon(jd); aggiungi('sole', 'Sole', sl, CI.costellazione(sl, 0, jd));
    var mp = A.moonPos(jd); aggiungi('luna', 'Luna', mp.lon, CI.costellazione(mp.lon, mp.lat, jd));
    ['Mercurio', 'Venere', 'Marte', 'Giove', 'Saturno'].forEach(function (n) {
      var g = geoJ2000(n, jd), eq = eclToEq2000(g.lon, g.lat);
      aggiungi(n.toLowerCase(), n, lonOfDate(g.lon, g.lat, jd), CI.costellazioneJ2000(eq[0], eq[1]));
    });
    var asc = ascendente(jdUT, inp.lat, inp.lon);
    aggiungi('asc', 'Ascendente', asc, CI.costellazione(asc, 0, jd));
    return { ms: ms, jdUT: jdUT, jdTT: jd, corpi: out };
  }

  // Senza l'ora di nascita: dove puo' trovarsi la Luna nell'arco della giornata locale (un campione ogni ora).
  // Restituisce i segni e le costellazioni possibili, in ordine di passaggio, senza ripetizioni.
  function lunaNellaGiornata(inp) {
    var tz = tzRisolto(inp.tz);
    if (!tz) throw new Error('fuso');
    var segni = [], cost = [], h, ms, jd, mp, lon, c;
    for (h = 0; h <= 24; h++) {
      ms = localToUtcMs(inp.y, inp.mo, inp.d, 0, 0, tz) + h * 3600000;
      jd = ms / 86400000 + 2440587.5 + deltaT(inp.y + (inp.mo - 0.5) / 12) / 86400;
      mp = A.moonPos(jd); lon = mp.lon;
      c = SEGNI12[Math.floor(lon / 30)]; if (segni.indexOf(c) < 0) segni.push(c);
      c = CI.costellazione(lon, mp.lat, jd); if (c && cost.indexOf(c) < 0) cost.push(c);
    }
    return { segni: segni, costellazioni: cost };
  }

  var api = { lunaNellaGiornata: lunaNellaGiornata, tzRisolto: tzRisolto, helio: helio, SEGNI12: SEGNI12, geoJ2000: geoJ2000, lonOfDate: lonOfDate, deltaT: deltaT, gmst: gmst, ascendente: ascendente,
              localToUtcMs: localToUtcMs, tzValido: tzValido, calcola: calcola, epsDate: epsDate, eclToEq2000: eclToEq2000 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Natale = api;
})(typeof window !== 'undefined' ? window : globalThis);
