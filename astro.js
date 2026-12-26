/*
 * astro.js - motore di calcolo del calendario lunare a 13 mesi (versione 2).
 * Funziona nel browser (variabile globale AstroCal) e in Node (module.exports).
 * Nessuna libreria esterna. Algoritmi: Jean Meeus, Astronomical Algorithms
 * (cap. 25 Sole, cap. 47 Luna, cap. 49 fasi principali), versione semplificata.
 */
(function (root) {
  'use strict';

  var D2R = Math.PI / 180;
  var TZ = 'Europe/Rome';
  var DT_SECONDS = 69.4; // TT-UT, valore approssimato per 2026-2027 (STIMA)

  function norm360(x) { return ((x % 360) + 360) % 360; }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function jdFromMs(ms) { return ms / 86400000 + 2440587.5; }

  // ---------- Sole: longitudine apparente (Meeus cap. 25, ~0,01 gradi) ----------
  function sunLon(jd) {
    var T = (jd - 2451545) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * D2R;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
            (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    var om = (125.04 - 1934.136 * T) * D2R;
    return norm360(L0 + C - 0.00569 - 0.00478 * Math.sin(om));
  }

  // ---------- Luna: termini principali di Meeus cap. 47 ----------
  // [D, M, M', F, coefficiente]; longitudine in 1e-6 gradi (seno), latitudine (seno)
  var MOON_L = [
    [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],
    [0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
    [2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
    [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],
    [4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],
    [2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
    [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],
    [2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],
    [0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
    [2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],
    [2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],
    [2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],
    [4,-1,0,0,520],[1,0,-2,0,-487],[2,1,0,-2,-399],[0,0,2,-2,-381],
    [1,1,1,0,351],[3,0,-2,0,-340],[4,0,-3,0,330],[2,-1,2,0,327],
    [0,2,1,0,-323],[1,1,-1,0,294]
  ];
  // [D, M, M', F, coefficiente] per la latitudine (seno), 1e-6 gradi
  var MOON_B = [
    [0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],
    [2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],
    [2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],
    [2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],
    [2,-1,-1,-1,2065],[1,0,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],
    [0,0,0,3,-1749],[0,1,-1,-1,-1565],[1,0,0,1,-1491],[1,0,1,1,-1475],
    [0,1,1,-1,-1410],[0,1,1,1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],
    [4,0,0,-1,1021],[4,0,-1,1,833]
  ];

  // Posizione geocentrica della Luna: longitudine e latitudine eclittiche (gradi)
  function moonPos(jd) {
    var T = (jd - 2451545) / 36525, T2 = T * T, T3 = T2 * T;
    var Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2);
    var D = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2);
    var M = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2);
    var Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2);
    var F = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T2);
    var E = 1 - 0.002516 * T - 0.0000074 * T2;
    var sl = 0, sb = 0, i, t, arg;
    for (i = 0; i < MOON_L.length; i++) {
      t = MOON_L[i];
      arg = (t[0] * D + t[1] * M + t[2] * Mp + t[3] * F) * D2R;
      sl += t[4] * Math.pow(E, Math.abs(t[1])) * Math.sin(arg);
    }
    for (i = 0; i < MOON_B.length; i++) {
      t = MOON_B[i];
      arg = (t[0] * D + t[1] * M + t[2] * Mp + t[3] * F) * D2R;
      sb += t[4] * Math.pow(E, Math.abs(t[1])) * Math.sin(arg);
    }
    return { lon: norm360(Lp + sl / 1e6), lat: sb / 1e6 };
  }

  // ---------- Fasi principali (Meeus cap. 49) ----------
  // [coefficiente, M, M', F, Omega, potenza di E]  (termini delle correzioni)
  var CORR_NEW = [
    [-0.40720,0,1,0,0,0],[0.17241,1,0,0,0,1],[0.01608,0,2,0,0,0],[0.01039,0,0,2,0,0],
    [0.00739,-1,1,0,0,1],[-0.00514,1,1,0,0,1],[0.00208,2,0,0,0,2],[-0.00111,0,1,-2,0,0],
    [-0.00057,0,1,2,0,0],[0.00056,1,2,0,0,1],[-0.00042,0,3,0,0,0],[0.00042,1,0,2,0,1],
    [0.00038,1,0,-2,0,1],[-0.00024,-1,2,0,0,1],[-0.00017,0,0,0,1,0],[-0.00007,2,1,0,0,0],
    [0.00004,0,2,-2,0,0],[0.00004,3,0,0,0,0],[0.00003,1,1,-2,0,0],[0.00003,0,2,2,0,0],
    [-0.00003,1,1,2,0,0],[0.00003,-1,1,2,0,0],[-0.00002,-1,1,-2,0,0],[-0.00002,1,3,0,0,0],
    [0.00002,0,4,0,0,0]
  ];
  var CORR_FULL = [
    [-0.40614,0,1,0,0,0],[0.17302,1,0,0,0,1],[0.01614,0,2,0,0,0],[0.01043,0,0,2,0,0],
    [0.00734,-1,1,0,0,1],[-0.00515,1,1,0,0,1],[0.00209,2,0,0,0,2],[-0.00111,0,1,-2,0,0],
    [-0.00057,0,1,2,0,0],[0.00056,1,2,0,0,1],[-0.00042,0,3,0,0,0],[0.00042,1,0,2,0,1],
    [0.00038,1,0,-2,0,1],[-0.00024,-1,2,0,0,1],[-0.00017,0,0,0,1,0],[-0.00007,2,1,0,0,0],
    [0.00004,0,2,-2,0,0],[0.00004,3,0,0,0,0],[0.00003,1,1,-2,0,0],[0.00003,0,2,2,0,0],
    [-0.00003,1,1,2,0,0],[0.00003,-1,1,2,0,0],[-0.00002,-1,1,-2,0,0],[-0.00002,1,3,0,0,0],
    [0.00002,0,4,0,0,0]
  ];
  var CORR_QUARTER = [
    [-0.62801,0,1,0,0,0],[0.17172,1,0,0,0,1],[-0.01183,1,1,0,0,1],[0.00862,0,2,0,0,0],
    [0.00804,0,0,2,0,0],[0.00454,-1,1,0,0,1],[0.00204,2,0,0,0,2],[-0.00180,0,1,-2,0,0],
    [-0.00070,0,1,2,0,0],[-0.00040,0,3,0,0,0],[-0.00034,-1,2,0,0,1],[0.00032,1,0,2,0,1],
    [0.00032,1,0,-2,0,1],[-0.00028,2,1,0,0,2],[0.00027,1,2,0,0,1],[-0.00017,0,0,0,1,0],
    [-0.00005,-1,1,-2,0,0],[0.00004,0,2,2,0,0],[-0.00004,1,1,2,0,0],[0.00004,-2,1,0,0,0],
    [0.00003,1,1,-2,0,0],[0.00003,3,0,0,0,0],[0.00002,0,2,-2,0,0],[0.00002,-1,1,2,0,0],
    [-0.00002,1,3,0,0,0]
  ];

  // k: intero = nuova, +0.25 primo quarto, +0.5 piena, +0.75 ultimo quarto.
  // q: 0 nuova, 1 primo quarto, 2 piena, 3 ultimo quarto. Restituisce JD di Terra-Tempo UT.
  function phaseJD(k, q) {
    var T = k / 1236.85, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    var JDE = 2451550.09766 + 29.530588861 * k + 0.00015437 * T2 - 0.000000150 * T3 + 0.00000000073 * T4;
    var E = 1 - 0.002516 * T - 0.0000074 * T2;
    var M = norm360(2.5534 + 29.10535670 * k - 0.0000014 * T2 - 0.00000011 * T3) * D2R;
    var Mp = norm360(201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * D2R;
    var F = norm360(160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * D2R;
    var Om = norm360(124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * D2R;
    var list = q === 0 ? CORR_NEW : (q === 2 ? CORR_FULL : CORR_QUARTER);
    var corr = 0, i, t;
    for (i = 0; i < list.length; i++) {
      t = list[i];
      corr += t[0] * Math.pow(E, t[5]) * Math.sin(t[1] * M + t[2] * Mp + t[3] * F + t[4] * Om);
    }
    if (q === 1 || q === 3) {
      var W = 0.00306 - 0.00038 * E * Math.cos(M) + 0.00026 * Math.cos(Mp) -
              0.00002 * Math.cos(Mp - M) + 0.00002 * Math.cos(Mp + M) + 0.00002 * Math.cos(2 * F);
      corr += (q === 1 ? W : -W);
    }
    return JDE + corr - DT_SECONDS / 86400;
  }

  // ---------- Fuso orario italiano (ora legale inclusa) ----------
  var partsFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false
  });
  function romeParts(ms) {
    var p = {};
    var arr = partsFmt.formatToParts(new Date(ms));
    for (var i = 0; i < arr.length; i++) p[arr[i].type] = arr[i].value;
    return { y: +p.year, m: +p.month, d: +p.day, H: (+p.hour) % 24, M: +p.minute };
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hm(ms) { var p = romeParts(ms); return pad2(p.H) + ':' + pad2(p.M); }

  // ---------- Costanti: nomi ----------
  var PHASE_NAMES = ['Luna nuova', 'Primo quarto', 'Luna piena', 'Ultimo quarto'];
  var MOON_NAMES = ['Luna nuova', 'Luna crescente', 'Primo quarto', 'Gibbosa crescente',
                    'Luna piena', 'Gibbosa calante', 'Ultimo quarto', 'Luna calante'];
  var MOON_ICONS = ['\u{1F311}', '\u{1F312}', '\u{1F313}', '\u{1F314}',
                    '\u{1F315}', '\u{1F316}', '\u{1F317}', '\u{1F318}'];
  var MONTHS13 = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Sol',
                  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
  var MONTHS13_SHORT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'Sol', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  var GREG_SHORT = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  var GREG_LONG = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var DOW_SHORT = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
  var DOW_LONG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

  // ---------- Zodiaco a 13 segni (costellazioni IAU, Ofiuco incluso) ----------
  // Date di ingresso del Sole (tabelle comuni, es. Wikipedia "Ophiuchus"). La longitudine
  // di ogni confine viene calcolata dal Sole nel 2026 a quella data.
  var SIGN_TABLE = [
    ['Ariete', 4, 19], ['Toro', 5, 14], ['Gemelli', 6, 20], ['Cancro', 7, 20],
    ['Leone', 8, 10], ['Vergine', 9, 16], ['Bilancia', 10, 31], ['Scorpione', 11, 23],
    ['Ofiuco', 11, 30], ['Sagittario', 12, 18], ['Capricorno', 1, 19],
    ['Acquario', 2, 16], ['Pesci', 3, 12]
  ];
  var SIGN_NAMES = [], SIGN_START = [];
  (function buildSigns() {
    for (var i = 0; i < SIGN_TABLE.length; i++) {
      var r = SIGN_TABLE[i];
      // Gennaio-marzo appartengono al 2026 successivo: uso l'anno 2026 per tutti
      var ms = Date.UTC(2026, r[1] - 1, r[2], 0);
      SIGN_NAMES.push(r[0]);
      SIGN_START.push(sunLon(jdFromMs(ms)));
    }
  })();
  // Costellazione in cui cade una longitudine eclittica (approssimazione: la Luna
  // ha una latitudine fino a circa 5 gradi, quindi il confine puo' essere sbagliato di un giorno)
  function signOfLon(lon) {
    var best = 0, bestD = 1e9;
    for (var i = 0; i < SIGN_START.length; i++) {
      var d = norm360(lon - SIGN_START[i]);
      if (d < bestD) { bestD = d; best = i; }
    }
    return SIGN_NAMES[best];
  }

  // ---------- Fasi di un anno (ora italiana) ----------
  function phasesOfYear(y) {
    var out = [];
    var k0 = Math.floor((y - 2000) * 12.3685) - 2;
    for (var k = k0; k <= k0 + 16; k++) {
      for (var q = 0; q < 4; q++) {
        var ms = Math.round(msFromJdLocal(phaseJD(k + q * 0.25, q)) / 60000) * 60000;
        var p = romeParts(ms);
        if (p.y === y) out.push({ q: q, name: PHASE_NAMES[q], ms: ms, hm: hm(ms), date: p });
      }
    }
    out.sort(function (a, b) { return a.ms - b.ms; });
    return out;
  }
  function msFromJdLocal(jd) { return (jd - 2440587.5) * 86400000; }

  // ---------- Dati di un giorno ----------
  // Calendario gregoriano -> calendario a 13 mesi (stessa definizione del progetto attuale)
  function ifcFromDoy(y, doy) {
    var leap = isLeap(y);
    if (leap) {
      if (doy === 169) return { special: 'Giorno Bisestile' };
      if (doy > 169) doy -= 1;
    }
    if (doy === 365) return { special: "Giorno dell'Anno" };
    var m = Math.floor((doy - 1) / 28);
    var day = ((doy - 1) % 28) + 1;
    return { month: m + 1, monthName: MONTHS13[m], monthShort: MONTHS13_SHORT[m], day: day };
  }

  function buildDay(y, i, phases) {
    var ms = Date.UTC(y, 0, 1 + i, 12);
    var dt = new Date(ms);
    var gm = dt.getUTCMonth() + 1, gd = dt.getUTCDate(), gdow = dt.getUTCDay();
    var jd = jdFromMs(ms);
    var sl = sunLon(jd), mp = moonPos(jd);
    var psi = norm360(mp.lon - sl);                    // elongazione Luna-Sole
    var cosPsi = Math.cos(mp.lat * D2R) * Math.cos((mp.lon - sl) * D2R);
    var illum = (1 - cosPsi) / 2;                      // frazione illuminata 0..1
    var moonIdx = Math.round(psi / 45) % 8;
    var dayKey = y + '-' + gm + '-' + gd;
    var dayPhases = phases.filter(function (p) {
      return p.date.y === y && p.date.m === gm && p.date.d === gd;
    });
    var doy = i + 1;
    var ifc = ifcFromDoy(y, doy);
    var dow = ifc.special ? null : (ifc.day - 1) % 7; // 0 = domenica (giorno 1 = domenica)
    return {
      key: dayKey, year: y, gDate: { d: gd, m: gm, dow: gdow },
      gLabel: DOW_SHORT[gdow] + ' ' + gd + ' ' + GREG_SHORT[gm - 1],
      gLongLabel: DOW_LONG[gdow] + ' ' + gd + ' ' + GREG_LONG[gm - 1] + ' ' + y,
      ifc: ifc, ifcDow: dow,
      ifcLabel: ifc.special ? ifc.special : (DOW_SHORT[dow] + ' ' + ifc.day + ' ' + ifc.monthShort),
      sunSign: signOfLon(sl), sunLon: sl,
      moonSign: signOfLon(mp.lon), moonLon: mp.lon,
      moonName: MOON_NAMES[moonIdx], moonIcon: MOON_ICONS[moonIdx], moonIdx: moonIdx,
      waxing: psi < 180, illumPct: Math.round(illum * 100),
      illum: illum, psi: psi,
      phases: dayPhases.map(function (p) { return { name: p.name, hm: p.hm, q: p.q }; })
    };
  }

  // Anno completo: giorni, mesi a 13, fasi, segni dei mesi
  function buildYear(y) {
    var phases = phasesOfYear(y);
    var n = isLeap(y) ? 366 : 365;
    var days = [];
    for (var i = 0; i < n; i++) days.push(buildDay(y, i, phases));
    var months = [];
    for (var m = 1; m <= 13; m++) {
      var md = days.filter(function (d) { return d.ifc.month === m; });
      var signs = [];
      md.forEach(function (d) { if (signs.indexOf(d.sunSign) < 0) signs.push(d.sunSign); });
      months.push({ month: m, name: MONTHS13[m - 1], days: md, sunSigns: signs });
    }
    var special = days.filter(function (d) { return d.ifc.special; });
    return { year: y, leap: isLeap(y), days: days, months: months, phases: phases, special: special };
  }

  // Icona SVG della fase (bianco e nero): cerchio, parte illuminata = colore del testo
  function moonSvg(illum, waxing, size) {
    var r = 10, c = 12;
    var rx = r * Math.abs(2 * illum - 1);
    var sweep2 = illum > 0.5 ? 1 : 0;
    var lit = 'M' + c + ' ' + (c - r) + ' A' + r + ' ' + r + ' 0 0 1 ' + c + ' ' + (c + r) +
              ' A' + rx.toFixed(3) + ' ' + r + ' 0 0 ' + sweep2 + ' ' + c + ' ' + (c - r) + ' Z';
    var tr = waxing ? '' : ' transform="translate(24 0) scale(-1 1)"';
    return '<svg class="moon" viewBox="0 0 24 24" width="' + size + '" height="' + size +
           '" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.2"/>' +
           '<g' + tr + '><path d="' + lit + '" fill="currentColor"/></g></svg>';
  }

  var api = {
    TZ: TZ, DT_SECONDS: DT_SECONDS,
    sunLon: sunLon, moonPos: moonPos, phaseJD: phaseJD,
    phasesOfYear: phasesOfYear, buildYear: buildYear, buildDay: buildDay,
    ifcFromDoy: ifcFromDoy, isLeap: isLeap, romeParts: romeParts, hm: hm,
    signOfLon: signOfLon, SIGN_NAMES: SIGN_NAMES, SIGN_START: SIGN_START,
    PHASE_NAMES: PHASE_NAMES, MOON_NAMES: MOON_NAMES, MOON_ICONS: MOON_ICONS,
    MONTHS13: MONTHS13, MONTHS13_SHORT: MONTHS13_SHORT, GREG_SHORT: GREG_SHORT, GREG_LONG: GREG_LONG, DOW_SHORT: DOW_SHORT, DOW_LONG: DOW_LONG,
    moonSvg: moonSvg
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AstroCal = api;
})(typeof window !== 'undefined' ? window : globalThis);
