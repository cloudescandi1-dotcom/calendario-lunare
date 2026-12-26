/*
 * oroscopo.js - il cielo di una settimana e il testo dei 13 segni (tutto nel browser o in Node, nessuna rete).
 * CIELO: calcolato. Fasi da astro.js (Meeus cap. 49); passaggi della Luna, del Sole e dei pianeti nelle
 *   costellazioni con i confini ufficiali (cielo.js); posizioni dei pianeti da natale.js. Ore italiane, centro della Terra.
 * TESTI: scelti con regole fisse da oroscopo-testi.js. Stessa settimana e stesso segno = stesso testo, nessun caso.
 *   Le regole sono scritte sopra la funzione testo().
 * La settimana va dal lunedi' alle 00:00 alla domenica alle 24:00, ora italiana. Il segno e' la COSTELLAZIONE (13), come nel calendario.
 */
(function (root) {
  'use strict';
  var nodo = typeof module !== 'undefined' && module.exports;
  var A = root.AstroCal || (nodo ? require('./astro.js') : null);
  var CI = root.Cielo || (nodo ? require('./cielo.js') : null);
  var N = root.Natale || (nodo ? require('./natale.js') : null);
  var TX = root.OroscopoTesti || (nodo ? require('./oroscopo-testi.js') : null);
  var TZ = 'Europe/Rome', ORA = 3600000, GIORNO = 86400000, PRIMO = 2025, ULTIMO = 2035;

  var SEGNI = ['Ariete', 'Toro', 'Gemelli', 'Cancro', 'Leone', 'Vergine', 'Bilancia', 'Scorpione', 'Ofiuco', 'Sagittario', 'Capricorno', 'Acquario', 'Pesci'];
  var CORPI = ['Sole', 'Mercurio', 'Venere', 'Marte', 'Giove', 'Saturno'];
  var ASPETTI = [[0, 'congiunzione'], [60, 'sestile'], [90, 'quadratura'], [120, 'trigono'], [180, 'opposizione']];
  var IN = { Ariete: "nell'", Toro: 'nel ', Gemelli: 'nei ', Cancro: 'nel ', Leone: 'nel ', Vergine: 'nella ', Bilancia: 'nella ', Scorpione: 'nello ', Ofiuco: "nell'",
    Sagittario: 'nel ', Capricorno: 'nel ', Acquario: "nell'", Pesci: 'nei ', Auriga: "nell'", Sestante: 'nel ', Balena: 'nella ', Corvo: 'nel ', Coppa: 'nella ', Idra: "nell'", Scudo: 'nello ', Serpente: 'nel ' };
  var DI = { "nell'": "dell'", 'nel ': 'del ', 'nei ': 'dei ', 'nella ': 'della ', 'nello ': 'dello ' };

  function diff(a, b) { return ((a - b) % 360 + 540) % 360 - 180; }           // differenza tra due angoli, -180..180
  function nel(s) { return (IN[s] || 'in ') + s; }
  function di(s) { return (DI[IN[s]] || 'di ') + s; }
  function jdTT(ms) { return ms / GIORNO + 2440587.5 + N.deltaT(1970 + ms / GIORNO / 365.2425) / 86400; }

  // ---------- Date italiane ----------
  function mezzanotte(y, m, d) { return N.localToUtcMs(y, m, d, 0, 0, TZ); }   // accetta anche giorni oltre fine mese
  function dow(p) { return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); }
  function aData(ms) { var t = new Date(ms); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; }
  function num(l) { return Date.UTC(l.y, l.m - 1, l.d); }
  // il lunedi' (data) della settimana che contiene una data
  function lunedi(y, m, d) { var t = Date.UTC(y, m - 1, d); return aData(t - (new Date(t).getUTCDay() + 6) % 7 * GIORNO); }
  function lunediDi(ms) { var p = A.romeParts(ms); return lunedi(p.y, p.m, p.d); }
  function sposta(l, settimane) { return aData(num(l) + 7 * settimane * GIORNO); }
  var MIN = lunedi(PRIMO, 1, 1), MAX = lunedi(ULTIMO, 12, 31);
  function limita(l) { return num(l) < num(MIN) ? MIN : (num(l) > num(MAX) ? MAX : l); }
  function gData(p, anno) { return (p.d === 1 ? '1°' : p.d) + ' ' + A.GREG_LONG[p.m - 1] + (anno ? ' ' + p.y : ''); }
  function giorno(ms) { var p = A.romeParts(ms); return A.DOW_LONG[dow(p)] + ' ' + (p.d === 1 ? '1°' : p.d); }   // "giovedì 24"
  function parte(ms) { var h = A.romeParts(ms).H; return h < 6 ? "prima dell'alba" : h < 13 ? 'mattina' : h < 18 ? 'pomeriggio' : 'sera'; }
  function quando(ms) { return giorno(ms) + ' ' + parte(ms); }                // "giovedì 24 mattina"
  function etichetta(l) {
    var b = aData(num(l) + 6 * GIORNO);
    return (l.y !== b.y ? gData(l, true) : l.m !== b.m ? gData(l) : (l.d === 1 ? '1°' : String(l.d))) + ' - ' + gData(b, true);
  }

  // ---------- Posizioni e costellazioni ----------
  function posLuna(ms) { var jd = jdTT(ms), p = A.moonPos(jd); return { lon: p.lon, cost: CI.costellazione(p.lon, p.lat, jd) }; }
  function costLuna(ms) { return posLuna(ms).cost; }
  function lonCorpo(n, ms) {                                                   // longitudine eclittica della data
    var jd = jdTT(ms); if (n === 'Sole') return A.sunLon(jd);
    var g = N.geoJ2000(n, jd); return N.lonOfDate(g.lon, g.lat, jd);
  }
  function costCorpo(n, ms) {
    var jd = jdTT(ms); if (n === 'Sole') return CI.costellazione(A.sunLon(jd), 0, jd);
    var g = N.geoJ2000(n, jd), eq = N.eclToEq2000(g.lon, g.lat); return CI.costellazioneJ2000(eq[0], eq[1]);
  }
  // la Luna (e a volte un pianeta) puo' stare fuori dalle 13: per i testi vale il segno che sta alla stessa longitudine sul percorso del Sole
  function zodiacale(cost, lon, ms) { return SEGNI.indexOf(cost) >= 0 ? cost : CI.costellazione(lon, 0, jdTT(ms)); }

  // tratti [da, a) in cui f(ms) resta uguale: passo fisso, poi bisezione fino al secondo.
  // inizio/fine: vero se l'ingresso o l'uscita avviene davvero in questo intervallo.
  function tratti(f, da, a, passo) {
    var v = f(da), out = [{ n: v, da: da, a: a, inizio: false, fine: false }], t = da;
    while (t < a) {
      var t2 = Math.min(a, t + passo), v2 = f(t2);
      while (v2 !== v) {
        var x = t, y = t2, m;
        while (y - x > 1000) { m = (x + y) / 2; if (f(m) === v) x = m; else y = m; }
        if (y >= a) { v = v2; break; }                                          // cambio nell'ultimo istante: appartiene alla settimana dopo
        out[out.length - 1].a = y; out[out.length - 1].fine = true;
        v = f(y); t = y; out.push({ n: v, da: y, a: a, inizio: true, fine: false });
      }
      t = t2;
    }
    return out;
  }

  // ---------- Il cielo della settimana ----------
  // Angoli esatti tra Sole e pianeti (misurati sull'eclittica: non dipendono dal sistema di segni)
  function aspetti(da, a) {
    var out = [], passo = 6 * ORA, tempi = [], t, i, j, L = {};
    for (t = da; t < a; t += passo) tempi.push(t);
    tempi.push(a);
    CORPI.forEach(function (n) { L[n] = tempi.map(function (q) { return lonCorpo(n, q); }); });
    function cerca(n1, n2, ang, nome) {
      function g(x, y) { return diff(x - y, ang); }
      for (var k = 1; k < tempi.length; k++) {
        var g0 = g(L[n1][k - 1], L[n2][k - 1]), g1 = g(L[n1][k], L[n2][k]);
        if (Math.abs(g0) > 20 || Math.abs(g1) > 20 || g0 * g1 > 0 || g0 === 0) continue;
        var x = tempi[k - 1], y = tempi[k], vel = Math.abs(g1 - g0) / (y - x), m;
        while (y - x > 60000) { m = (x + y) / 2; if (g(lonCorpo(n1, m), lonCorpo(n2, m)) * g0 > 0) x = m; else y = m; }
        // le posizioni possono sbagliare di circa 2 primi d'arco: se il giorno non e' sicuro se ne scrivono due
        var inc = Math.min(3 * GIORNO, 2 / 60 / Math.max(vel, 1e-12)), p = giorno(y - inc), q = giorno(y + inc);
        out.push({ a: n1, b: n2, tipo: nome, gradi: Math.abs(ang), ms: y, incMs: inc, giorno: p === q ? p : 'tra ' + p + ' e ' + q });
      }
    }
    for (i = 0; i < CORPI.length; i++) for (j = i + 1; j < CORPI.length; j++) ASPETTI.forEach(function (s) {
      cerca(CORPI[i], CORPI[j], s[0], s[1]); if (s[0] % 180) cerca(CORPI[i], CORPI[j], -s[0], s[1]);
    });
    return out.sort(function (x, y) { return x.ms - y.ms; });
  }
  function velocita(n, ms) { return diff(lonCorpo(n, ms + 6 * ORA), lonCorpo(n, ms - 6 * ORA)); }

  var cache = {};
  function settimana(l) {
    l = lunedi(l.y, l.m, l.d);
    var id = l.y + '-' + l.m + '-' + l.d; if (cache[id]) return cache[id];
    var da = mezzanotte(l.y, l.m, l.d), a = mezzanotte(l.y, l.m, l.d + 7), meta = N.localToUtcMs(l.y, l.m, l.d + 3, 12, 0, TZ);
    var fasi = [], y0 = A.romeParts(da).y, y1 = A.romeParts(a - 1).y;
    for (var y = y0; y <= y1; y++) A.phasesOfYear(y).forEach(function (f) {
      if (f.ms < da || f.ms >= a) return;
      var p = posLuna(f.ms); fasi.push({ q: f.q, nome: f.name, ms: f.ms, hm: f.hm, cost: p.cost, segno: zodiacale(p.cost, p.lon, f.ms) });
    });
    var W = { id: id, lun: l, da: da, a: a, meta: meta, etichetta: etichetta(l), fasi: fasi, luna: tratti(costLuna, da, a, 10 * 60000) };
    W.corpi = CORPI.map(function (n) {
      var v0 = velocita(n, da), v1 = velocita(n, a);
      return { nome: n, tratti: tratti(function (t) { return costCorpo(n, t); }, da, a, 6 * ORA), segno: zodiacale(costCorpo(n, meta), lonCorpo(n, meta), meta),
        moto: v0 < 0 && v1 < 0 ? 'retrogrado' : v0 < 0 ? 'torna diretto' : v1 < 0 ? 'diventa retrogrado' : 'diretto' };
    });
    W.aspetti = aspetti(da, a);
    // fase guida: la prima fase principale della settimana; se non ce n'e' (capita di rado) vale la Luna di meta' settimana
    var pm = posLuna(meta);
    W.guida = fasi.length ? { stato: fasi[0].q, fase: fasi[0], segno: fasi[0].segno } : { stato: 4, fase: null, segno: zodiacale(pm.cost, pm.lon, meta) };
    return (cache[id] = W);
  }

  // ---------- Il testo di un segno ----------
  function distanza(da, a) { return (SEGNI.indexOf(a) - SEGNI.indexOf(da) + 13) % 13; }     // 0..12, contando in avanti
  var CIFRE = ['', 'un segno', 'due segni', 'tre segni', 'quattro segni', 'cinque segni', 'sei segni'];
  function posto(d) { return d === 0 ? 'nel tuo segno' : d <= 6 ? CIFRE[d] + ' dopo il tuo' : CIFRE[13 - d] + ' prima del tuo'; }

  // prossimo ingresso della Luna in un segno, dopo la fine della settimana
  function prossima(segno, W) {
    if (!W._dopo) W._dopo = tratti(costLuna, W.a, W.a + 29 * GIORNO, 30 * 60000);
    for (var i = 0; i < W._dopo.length; i++) if (W._dopo[i].n === segno) return W._dopo[i].da;
    return null;
  }
  /* REGOLE (fisse):
   * 1. La fase guida e la sua distanza dal segno (0-12) scelgono il TEMA: 13 distanze x 5 stati della Luna.
   * 2. Il passaggio della Luna nel segno (o il prossimo) da' la frase sulla LUNA.
   * 3. Se a meta' settimana (giovedi' alle 12) c'e' il Sole o un pianeta nel segno, si aggiunge la frase sul PIANETA
   *    (in ordine: Sole, Marte, Venere, Mercurio, Giove, Saturno; solo il primo).
   * 4. La distanza del Sole dal segno e lo stato della Luna scelgono il GESTO finale: altre 13 x 5 frasi. */
  function testo(segno, W) {
    if (SEGNI.indexOf(segno) < 0) throw new Error('segno');
    var g = W.guida, d = distanza(segno, g.segno), fr = [], perche = [], f = g.fase, i;
    if (f) {
      if (f.cost === segno) fr.push(f.nome + ' nel tuo segno, ' + quando(f.ms) + '.');
      else fr.push(f.nome + ' ' + nel(f.cost) + ', ' + quando(f.ms) + ': ' + (f.cost === f.segno ? posto(d) : d === 0 ? 'proprio accanto al tuo segno' : 'accanto al segno ' + di(f.segno) + ', ' + posto(d)) + '.');
      perche.push(f.nome + ' ' + nel(f.cost) + (f.cost === f.segno ? '' : ', che conta come ' + f.segno) + ' (' + posto(d) + ')');
    } else {
      fr.push('Settimana senza fasi principali: giovedì la Luna è ' + (d === 0 ? 'dalle parti del tuo segno.' : 'dalle parti ' + di(g.segno) + ', ' + posto(d) + '.'));
      perche.push('Nessuna fase principale; la Luna di giovedì conta come ' + g.segno + ' (' + posto(d) + ')');
    }
    fr.push(TX.temi[d][g.stato]);

    var v = W.luna.filter(function (t) { return t.n === segno; });
    if (v.length) {
      var e = v[0], u = v[v.length - 1], s;                                    // se esce e rientra (capita ai bordi) vale dal primo ingresso all'ultima uscita
      if (e.inizio && u.fine) s = giorno(e.da) === giorno(u.a) ? 'La Luna passa da te ' + giorno(e.da) + ', per poche ore' : 'La Luna passa da te da ' + quando(e.da) + ' a ' + quando(u.a);
      else if (u.fine) s = 'La settimana si apre con la Luna nel tuo segno, fino a ' + quando(u.a);
      else if (e.inizio) s = 'La Luna arriva nel tuo segno ' + quando(e.da) + ' e chiude la settimana con te';
      else s = 'La settimana si apre e si chiude con la Luna nel tuo segno';
      fr.push(s + ': ' + TX.luna[segno][e.inizio ? 0 : 1]);
      perche.push('La Luna passa ' + nel(segno));
    } else {
      var p = prossima(segno, W);
      if (p !== null) {
        var pp = A.romeParts(p), dt = A.DOW_LONG[dow(pp)] + ' ' + gData(pp) + (pp.H < 6 ? ' ' : ' di ') + parte(p);
        fr.push(['La Luna sta per tornare da te: entra nel tuo segno ' + dt + '.', 'La Luna gira ancora lontano dal tuo segno: ci arriva ' + dt + '.',
          'La Luna ha lasciato il tuo segno da poco: il prossimo incontro è ' + dt + '.', 'Per la Luna nel tuo segno serve un po\' di attesa: torna ' + dt + '.'][Math.min(3, Math.floor((p - W.a) / (7 * GIORNO)))]);
        perche.push('La Luna torna ' + nel(segno) + ' ' + dt);
      }
    }

    var ord = ['Sole', 'Marte', 'Venere', 'Mercurio', 'Giove', 'Saturno'], corpo = null;
    for (i = 0; i < ord.length && !corpo; i++) if (W.corpi[CORPI.indexOf(ord[i])].segno === segno) corpo = ord[i];
    if (corpo) { fr.push(TX.pianeti[corpo][g.stato]); if (corpo !== 'Sole') perche.push(corpo + ' ' + nel(segno)); }

    var so = W.corpi[0].segno, ds = distanza(segno, so);
    perche.push('Sole ' + nel(so) + ' (' + posto(ds) + ')');
    return { segno: segno, frasi: fr, testo: fr.join(' '), gesto: TX.gesti[ds][g.stato], perche: perche };
  }

  var api = { SEGNI: SEGNI, CORPI: CORPI, MIN: MIN, MAX: MAX, lunedi: lunedi, lunediDi: lunediDi, sposta: sposta, limita: limita, num: num, etichetta: etichetta, settimana: settimana, testo: testo,
    nel: nel, giorno: giorno, quando: quando, tratti: tratti, costLuna: costLuna, costCorpo: costCorpo, lonCorpo: lonCorpo, distanza: distanza };
  if (nodo) module.exports = api; else root.Oroscopo = api;
})(typeof window !== 'undefined' ? window : globalThis);
