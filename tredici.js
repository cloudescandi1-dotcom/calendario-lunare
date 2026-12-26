/*
 * tredici.js - dalla data normale alla data del calendario a 13 mesi, e il mese Sol (tutto nel browser o in Node, nessuna rete).
 * Usa la stessa regola del calendario: AstroCal.ifcFromDoy (13 mesi da 28 giorni, piu' Giorno dell'Anno e Giorno Bisestile).
 */
(function (root) {
  'use strict';
  var nodo = typeof module !== 'undefined' && module.exports;
  var A = root.AstroCal || (nodo ? require('./astro.js') : null);
  var GIORNO = 86400000;

  // data normale -> { year, month, monthName, day } oppure { year, special }
  function converti(y, m, d) {
    var doy = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / GIORNO) + 1, r = A.ifcFromDoy(y, doy);
    r.year = y; return r;
  }
  // frase valida per chiunque; i due giorni speciali non hanno numero ne' mese
  function frase(y, m, d) {
    var r = converti(y, m, d);
    if (r.special) return 'Nel calendario a 13 mesi la tua data di nascita è il ' + r.special + ' del ' + y + ', un giorno speciale fuori dai 13 mesi.';
    return 'Nel calendario a 13 mesi la tua data di nascita è ' + (r.day === 8 || r.day === 11 ? "l'" : 'il ') + (r.day === 1 ? '1°' : r.day) + ' ' + r.monthName + ' ' + y + '.';
  }
  // giorno del solstizio d'estate in ora italiana: il giorno in cui il Sole arriva a 90 gradi di longitudine
  function solstizio(y) {
    var a = Date.UTC(y, 5, 18), b = Date.UTC(y, 5, 25), m;
    while (b - a > 1000) { m = (a + b) / 2; if (A.sunLon((m / 1000 + A.DT_SECONDS) / 86400 + 2440587.5) < 90) a = m; else b = m; }
    var p = A.romeParts(b); return { ms: b, y: y, m: p.m, d: p.d, sol: converti(y, p.m, p.d) };
  }

  var api = { converti: converti, frase: frase, solstizio: solstizio };
  if (nodo) module.exports = api; else root.Tredici = api;
})(typeof window !== 'undefined' ? window : globalThis);
