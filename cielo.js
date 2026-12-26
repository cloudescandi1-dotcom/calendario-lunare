/* cielo.js - in quale costellazione si trova un punto del cielo (confini ufficiali), per Sole e Luna.
 * Porta le posizioni calcolate alla data (longitudine/latitudine eclittica) a ascensione retta/declinazione
 * dell'epoca J2000 con la precessione (Meeus, Astronomical Algorithms, cap. 21), poi cerca il confine. */
(function (root) {
  'use strict';
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  function norm(x) { return ((x % 360) + 360) % 360; }
  var DATA = null, SHIFT = null;
  function data() {
    if (!DATA) {
      DATA = root.ConfiniCelesti || (typeof require !== 'undefined' ? require('./confini.js') : null);
      SHIFT = {};
      Object.keys(DATA.bordi).forEach(function (id) {   // centro (circolare) in ascensione retta di ogni costellazione
        var sx = 0, sy = 0, n = 0;
        DATA.bordi[id].forEach(function (t) { t.forEach(function (p) { sx += Math.cos(p[0] * D2R); sy += Math.sin(p[0] * D2R); n++; }); });
        SHIFT[id] = norm(Math.atan2(sy, sx) * R2D);
      });
    }
    return DATA;
  }
  // eclittica (della data) -> equatoriale (della data)
  function eclToEq(lon, lat, T) {
    var eps = (23.4392911 - 46.8150 / 3600 * T - 0.00059 / 3600 * T * T + 0.001813 / 3600 * T * T * T) * D2R;
    var l = lon * D2R, b = lat * D2R;
    var ra = Math.atan2(Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps), Math.cos(l));
    var dec = Math.asin(Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l));
    return [norm(ra * R2D), dec * R2D];
  }
  // precessione rigorosa tra due epoche (Meeus cap. 21, formule 21.2 e 21.4); jd0 = epoca di partenza, jd1 = di arrivo
  function precess(ra, dec, jd0, jd1) {
    var T = (jd0 - 2451545) / 36525, t = (jd1 - jd0) / 36525, S = Math.PI / 648000;
    var zeta = ((2306.2181 + 1.39656 * T - 0.000139 * T * T) * t + (0.30188 - 0.000344 * T) * t * t + 0.017998 * t * t * t) * S;
    var z = ((2306.2181 + 1.39656 * T - 0.000139 * T * T) * t + (1.09468 + 0.000066 * T) * t * t + 0.018203 * t * t * t) * S;
    var th = ((2004.3109 - 0.85330 * T - 0.000217 * T * T) * t - (0.42665 + 0.000217 * T) * t * t - 0.041833 * t * t * t) * S;
    var a0 = ra * D2R, d0 = dec * D2R;
    var A = Math.cos(d0) * Math.sin(a0 + zeta);
    var B = Math.cos(th) * Math.cos(d0) * Math.cos(a0 + zeta) - Math.sin(th) * Math.sin(d0);
    var C = Math.sin(th) * Math.cos(d0) * Math.cos(a0 + zeta) + Math.cos(th) * Math.sin(d0);
    return [norm((Math.atan2(A, B) + z) * R2D), Math.asin(C) * R2D];
  }
  function inside(id, ra, dec) {
    var s = SHIFT[id], x = ((ra - s + 540) % 360) - 180, c = 0;
    var tr = DATA.bordi[id];
    for (var i = 0; i < tr.length; i++) {
      var t = tr[i];
      for (var j = 1; j < t.length; j++) {
        var y1 = t[j - 1][1], y2 = t[j][1];
        if ((y1 > dec) === (y2 > dec)) continue;
        var x1 = ((t[j - 1][0] - s + 540) % 360) - 180, x2 = ((t[j][0] - s + 540) % 360) - 180;
        if (x < x1 + (dec - y1) / (y2 - y1) * (x2 - x1)) c++;
      }
    }
    return c % 2 === 1;
  }
  // costellazione (nome italiano) che contiene un punto in coordinate J2000
  // (prima si prova l'ultima trovata: i confini non si sovrappongono, quindi il risultato e' lo stesso ma piu' veloce)
  var ultima = null;
  function costellazioneJ2000(ra, dec) {
    data();
    if (ultima && inside(ultima, ra, dec)) return DATA.nomi[ultima];
    var ids = Object.keys(DATA.bordi);
    for (var i = 0; i < ids.length; i++) if (inside(ids[i], ra, dec)) { ultima = ids[i]; return DATA.nomi[ultima]; }
    return null;
  }
  // costellazione di un punto dato in longitudine e latitudine eclittica della data (jd)
  function costellazione(lon, lat, jd) {
    var eq = eclToEq(lon, lat, (jd - 2451545) / 36525);
    var p = precess(eq[0], eq[1], jd, 2451545);
    return costellazioneJ2000(p[0], p[1]);
  }
  var api = { costellazione: costellazione, costellazioneJ2000: costellazioneJ2000, precess: precess, eclToEq: eclToEq, inside: inside, dati: data };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Cielo = api;
})(typeof window !== 'undefined' ? window : globalThis);
