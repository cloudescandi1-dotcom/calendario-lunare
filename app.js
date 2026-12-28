// Calendario lunare a 13 mesi - interfaccia (usa astro.js; tutto in locale, nessun cookie)
(function () {
  'use strict';
  var A = window.AstroCal;
  var FIRST = 2025, LAST = 2035, DAY = 86400000;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cache = {}, CI = window.Cielo;
  var WD = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function getYear(y) { return cache[y] || (cache[y] = A.buildYear(y)); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function todayKey() { var n = new Date(); return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate(); }

  // Fase della Luna in un istante preciso
  function phaseAt(ms) {
    var jd = ms / DAY + 2440587.5, sl = A.sunLon(jd), mp = A.moonPos(jd);
    var psi = ((mp.lon - sl) % 360 + 360) % 360, R = Math.PI / 180;
    var illum = (1 - Math.cos(mp.lat * R) * Math.cos((mp.lon - sl) * R)) / 2;
    return { illum: illum, waxing: psi < 180, name: A.MOON_NAMES[Math.round(psi / 45) % 8], pct: Math.round(illum * 100) };
  }

  // Luna grande con mari e crateri disegnati (SVG, nessuna immagine). I mari sono visibili solo nella parte illuminata.
  var MOON_SVG = (function () {
    var maria = [[46,40,13,10,-20],[62,37,8,7,0],[72,52,11,8,10],[88,42,5.5,4.5,0],[82,67,5,7,10],[28,56,12,17,0],[46,77,8,6,0],[33,79,5,4.5,0],[56,22,17,3,5],[58,49,5,4,0],[70,70,4,3,0]];
    var craters = [[40,52,3.2],[32,49,2],[28,41,2],[53,93,2.6],[66,30,1.6],[50,60,1.5],[44,66,1.8],[78,56,1.4],[60,70,2],[38,28,1.8],[20,64,1.6],[86,60,1.6],[70,84,1.8],[24,78,1.6]];
    var g = '<g filter="url(#bl)" opacity=".38">', i;
    for (i = 0; i < maria.length; i++) g += '<ellipse cx="' + maria[i][0] + '" cy="' + maria[i][1] + '" rx="' + maria[i][2] + '" ry="' + maria[i][3] + '" transform="rotate(' + maria[i][4] + ' ' + maria[i][0] + ' ' + maria[i][1] + ')" fill="#7a6f60"/>';
    g += '</g>';
    for (i = 0; i < craters.length; i++) g += '<circle cx="' + craters[i][0] + '" cy="' + craters[i][1] + '" r="' + craters[i][2] + '" fill="#8d8478" fill-opacity=".22" stroke="#fff6e6" stroke-opacity=".5" stroke-width=".5"/>';
    g += '<circle cx="53" cy="93" r="1.6" fill="#fff"/>';
    return '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="gh" cx="38%" cy="36%" r="75%"><stop offset="0" stop-color="#fff8ea"/><stop offset=".7" stop-color="#e6dcc8"/><stop offset="1" stop-color="#bdb29c"/></radialGradient>' +
      '<filter id="bl" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".9"/></filter><clipPath id="mc"><path id="mcp" d=""/></clipPath></defs>' +
      '<circle cx="60" cy="60" r="50" fill="#16120e"/>' +
      '<g clip-path="url(#mc)"><circle cx="60" cy="60" r="50" fill="url(#gh)"/>' + g + '</g>' +
      '<circle cx="60" cy="60" r="50" fill="none" stroke="#a89f8c" stroke-opacity=".45" stroke-width=".8"/></svg>';
  })();

  // Sole e Luna: costellazione dai confini ufficiali (nome italiano)
  var ZOD = {};
  Object.keys((window.ConfiniCelesti || {}).zodiaco || {}).forEach(function (k) { ZOD[window.ConfiniCelesti.zodiaco[k]] = 1; });
  function signAt(ms) {
    var jd = ms / DAY + 2440587.5, mp = A.moonPos(jd);
    return { sole: CI.costellazione(A.sunLon(jd), 0, jd), luna: CI.costellazione(mp.lon, mp.lat, jd) };
  }
  function signsOf(d) {
    if (!d._sg) d._sg = signAt(Date.UTC(d.year, d.gDate.m - 1, d.gDate.d, 12));
    return d._sg;
  }
  function signLink(n) { return ZOD[n] ? '<a href="#segno-' + esc(n) + '" class="sg-link" data-segno="' + esc(n) + '">' + esc(n) + '</a>' : esc(n); }

  // Luna piccola (stessi colori della Luna grande)
  function moonSmall(illum, waxing, size) {
    var rx = 50 * Math.abs(2 * illum - 1), sw = illum > 0.5 ? 1 : 0;
    var lit = 'M60 10 A50 50 0 0 1 60 110 A' + rx.toFixed(2) + ' 50 0 0 ' + sw + ' 60 10 Z';
    var tr = waxing ? '' : ' transform="translate(120 0) scale(-1 1)"';
    return '<svg class="moon" viewBox="0 0 120 120" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="50" fill="#3a3632"/><g' + tr + '><path d="' + lit + '" fill="#f4ecd9"/></g>' +
      '<circle cx="60" cy="60" r="49" fill="none" stroke="#a89f8c" stroke-width="4"/></svg>';
  }

  // ---------- Calendario: un mese alla volta ----------
  var cur = { y: 2026, m: 1 }, selKey = null, tgtIcon = null, onMoonMove = function () {};

  function findDay(Y, key) {
    for (var i = 0; i < Y.days.length; i++) if (Y.days[i].key === key) return Y.days[i];
    return null;
  }
  function specialHere(Y) {
    return Y.special.filter(function (d) {
      return (d.ifc.special === 'Giorno Bisestile' && cur.m === 6) || (d.ifc.special === "Giorno dell'Anno" && cur.m === 13);
    });
  }
  function iconFor(d, tk) {
    var p = d.key === tk ? phaseAt(Date.now()) : d;
    return moonSmall(d.key === tk ? p.illum : d.illum, d.key === tk ? p.waxing : d.waxing, 20);
  }

  function renderMonth(dir) {
    var Y = getYear(cur.y), M = Y.months[cur.m - 1], tk = todayKey(), h = '';
    $('mese-titolo').textContent = M.name;
    var a = M.days[0], b = M.days[M.days.length - 1];
    $('mese-sub').textContent = cur.y + ' - mese ' + cur.m + ' di 13\nDal ' + a.gDate.d + ' ' + A.GREG_SHORT[a.gDate.m - 1] + ' al ' + b.gDate.d + ' ' + A.GREG_SHORT[b.gDate.m - 1];
    $('year').value = cur.y;
    $('prev').disabled = cur.y === FIRST && cur.m === 1;
    $('next').disabled = cur.y === LAST && cur.m === 13;
    M.days.forEach(function (d) {
      var t = d.key === tk, s = d.key === selKey;
      h += '<button type="button" class="c' + (t ? ' today' : '') + (s ? ' sel' : '') + (d.phases.length ? ' ph' : '') + '" data-k="' + d.key + '" aria-label="' + esc(d.gLongLabel) + '"' + (s ? ' aria-pressed="true"' : '') + '>' +
        '<span class="n">' + d.ifc.day + '</span><span class="mi">' + iconFor(d, tk) + '</span></button>';
    });
    var g = $('mgrid');
    g.innerHTML = h;
    var sp = '';
    specialHere(Y).forEach(function (d) {
      var t = d.key === tk, s = d.key === selKey;
      sp += '<button type="button" class="sp' + (t ? ' today' : '') + (s ? ' sel' : '') + '" data-k="' + d.key + '"><span class="mi">' + iconFor(d, tk) + '</span><span><b>' + esc(d.ifc.special) + '</b><small>' + esc(d.gLabel) + ' - fuori dai 13 mesi</small></span></button>';
    });
    if (cur.m === 7) sp += '<p class="sol-link"><a href="#sol" class="sg-link">Che mese è Sol?</a></p>';
    $('speciali').innerHTML = sp;
    if (dir && !reduce) {
      g.classList.remove('sl-n', 'sl-p'); void g.offsetWidth; g.classList.add(dir > 0 ? 'sl-n' : 'sl-p');
    }
    renderSegni();
    tgtIcon = document.querySelector('.c.today .mi, .sp.today .mi');
    renderDetail();
    onMoonMove();
  }

  function renderDetail() {
    var Y = getYear(cur.y), d = selKey ? findDay(Y, selKey) : null, el = $('detail');
    if (!d) { el.innerHTML = ''; return; }
    var isT = d.key === todayKey(), p = isT ? phaseAt(Date.now()) : { illum: d.illum, waxing: d.waxing, name: d.moonName, pct: d.illumPct };
    var sg = isT ? signAt(Date.now()) : signsOf(d);
    var h13 = d.ifc.special ? d.ifc.special : cap(A.DOW_LONG[d.ifcDow]) + ' ' + d.ifc.day + ' ' + d.ifc.monthName;
    var ph = d.phases.map(function (x) { return esc(x.name) + ' alle ' + esc(x.hm); }).join(', ');
    el.innerHTML = '<div class="d-head"><div class="d-moon">' + moonSmall(p.illum, p.waxing, 56) + '</div><div><div class="d-ph">' + esc(p.name) + '</div><div class="d-pct">' + p.pct + '% illuminata' + (isT ? ' - oggi' : '') + '</div></div></div>' +
      '<dl><dt>Data a 13 mesi</dt><dd>' + esc(h13) + '</dd><dt>Data normale</dt><dd>' + esc(cap(d.gLongLabel)) + '</dd>' +
      (ph ? '<dt>Fase principale</dt><dd>' + ph + ' (ora italiana)</dd>' : '') +
      '<dt>Luna in</dt><dd>' + signLink(sg.luna) + '</dd><dt>Sole in</dt><dd>' + signLink(sg.sole) + '</dd></dl><button type="button" class="share-btn" data-share>Condividi</button>';
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }

  function select(key) {
    selKey = key;
    var bs = document.querySelectorAll('#mgrid .c, #speciali .sp');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-k') === key;
      bs[i].classList.toggle('sel', on);
      if (on) bs[i].setAttribute('aria-pressed', 'true'); else bs[i].removeAttribute('aria-pressed');
    }
    renderDetail();
  }
  function goMonth(delta) {
    var y = cur.y, m = cur.m + delta;
    if (m > 13) { m = 1; y++; } if (m < 1) { m = 13; y--; }
    if (y < FIRST || y > LAST) return;
    cur.y = y; cur.m = m;
    var Y = getYear(y), M = Y.months[m - 1], tk = todayKey();
    var has = M.days.some(function (d) { return d.key === tk; });
    selKey = has ? tk : M.days[0].key;
    renderMonth(delta);
  }
  // apre il calendario su un mese dell'anno in corso (bottone "Vai al mese Sol")
  function apriMese(m) {
    if (!(m >= 1 && m <= 13)) return;
    cur.y = clamp(new Date().getFullYear(), FIRST, LAST); cur.m = m;
    var M = getYear(cur.y).months[m - 1], tk = todayKey(), ha = M.days.some(function (d) { return d.key === tk; });
    selKey = ha ? tk : M.days[0].key; renderMonth(0);
    $('mese-titolo').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    var b = document.querySelector('#mgrid .c.sel'); if (b) b.focus({ preventScroll: true });
  }
  function goToday() {
    var n = new Date(), y = clamp(n.getFullYear(), FIRST, LAST), Y = getYear(y), k = todayKey();
    var d = findDay(Y, k) || Y.days[0];
    cur.y = y; cur.m = d.ifc.special ? (d.ifc.special === 'Giorno Bisestile' ? 6 : 13) : d.ifc.month;
    selKey = d.key; renderMonth(0);
  }

  function initCalendar() {
    var sel = $('year');
    for (var y = FIRST; y <= LAST; y++) { var o = document.createElement('option'); o.value = y; o.textContent = y; sel.appendChild(o); }
    sel.addEventListener('change', function () { var a = +sel.value; if (!(a >= FIRST && a <= LAST && a % 1 === 0)) { sel.value = cur.y; return; } cur.y = a; var M = getYear(cur.y).months[cur.m - 1]; selKey = M.days[0].key; renderMonth(0); });
    $('prev').addEventListener('click', function () { goMonth(-1); });
    $('next').addEventListener('click', function () { goMonth(1); });
    $('oggi-btn').addEventListener('click', function () { goToday(); });
    var sheet = $('sheet');
    sheet.addEventListener('click', function (e) {
      var lk = e.target.closest ? e.target.closest('[data-segno]') : null;
      var lm = e.target.closest ? e.target.closest('[data-mese]') : null;
      if (lm) { apriMese(+lm.getAttribute('data-mese')); return; }
      var lo = e.target.closest ? e.target.closest('[data-oroscopo]') : null;
      if (lo) { e.preventDefault(); scegliOroscopo(lo.getAttribute('data-oroscopo')); return; }
      if (lk) { e.preventDefault(); openSegno(lk.getAttribute('data-segno')); return; }
      var b = e.target.closest ? e.target.closest('[data-k]') : null;
      if (b) select(b.getAttribute('data-k'));
    });
    // scorrimento laterale con il dito
    var tx = 0, ty = 0, wrap = $('gridwrap');
    wrap.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    wrap.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goMonth(dx < 0 ? 1 : -1);
    }, { passive: true });
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' && e.altKey) goMonth(-1); else if (e.key === 'ArrowRight' && e.altKey) goMonth(1);
    });
    goToday();
  }

  // ---------- I 13 segni: date del passaggio del Sole (dai confini ufficiali) ----------
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  function dmy(k) { var p = k.split('-'); return (+p[2] === 1 ? '1°' : +p[2]) + ' ' + MESI[+p[1] - 1]; }
  function dal(k) { var d = +k.split('-')[2]; return (d === 8 || d === 11 ? "dall'" : 'dal ') + dmy(k); }
  function al(k) { var d = +k.split('-')[2]; return (d === 8 || d === 11 ? "all'" : 'al ') + dmy(k); }
  function sunRuns(y) {
    var Y = getYear(y), runs = [];
    Y.days.forEach(function (d) {
      var n = signsOf(d).sole, r = runs[runs.length - 1];
      if (!r || r.n !== n) runs.push(r = { n: n, from: d.key, to: d.key }); else r.to = d.key;
    });
    if (runs.length > 1 && runs[0].n === runs[runs.length - 1].n) { var l = runs.pop(); runs[0].from = l.from; }
    return runs;
  }
  function renderSegni() {
    var runs = sunRuns(cur.y), by = {}, h = '', op = [];
    runs.forEach(function (r) { by[r.n] = r; });
    var old = document.querySelectorAll('#segni-lista details[open]');
    for (var i = 0; i < old.length; i++) op.push(old[i].id);
    (window.SegniTesti || []).forEach(function (s) {
      var r = by[s.n], quando = r ? 'Nel ' + cur.y + ' il Sole ci passa davanti circa ' + dal(r.from) + ' ' + al(r.to) + '.' : '';
      h += '<details class="segno" id="segno-' + esc(s.n) + '"' + (op.indexOf('segno-' + s.n) >= 0 ? ' open' : '') + '><summary><span class="sn">' + esc(s.n) + '</span><span class="sd">' + (r ? dmy(r.from) + ' - ' + dmy(r.to) : '') + '</span></summary>' +
        '<p>' + esc(s.mito) + '</p><p class="st"><b>Stella più luminosa.</b> ' + esc(s.stella) + '</p><p class="sq">' + esc(quando) + '</p>' + (s.n === 'Ofiuco' ? '<p class="sq"><a href="#ofiuco" class="sg-link">Chi è l\'Ofiuco, il 13° segno</a></p>' : '') + '</details>';
    });
    $('segni-lista').innerHTML = h;
  }
  function openSegno(n) {
    var el = $('segno-' + n);
    if (!el) return;
    el.open = true;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  // ---------- Disegni delle costellazioni (posizioni vere delle stelle) ----------
  // window.CostellazioniReali: per ogni costellazione i tratti delle linee e le stelle, in ascensione retta e declinazione (gradi).
  // Qui si proietta (stereografica, centrata sulla figura, est a sinistra e nord in alto come si vede il cielo) e si disegna.
  var FIGS = {};
  function projectReal(R) {
    var D = Math.PI / 180, i, j, sx = 0, sy = 0, sd = 0, n = 0, ds = [], v = [];
    R.l.forEach(function (t) { t.forEach(function (p) { v.push(p); }); });
    v.forEach(function (p) { sx += Math.cos(p[0] * D); sy += Math.sin(p[0] * D); ds.push(p[1]); });
    var a0 = Math.atan2(sy, sx), d0 = (Math.min.apply(null, ds) + Math.max.apply(null, ds)) / 2 * D;
    function proj(ra, dec) {
      var a = ra * D, d = dec * D, k = 2 / (1 + Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0));
      return [-k * Math.cos(d) * Math.sin(a - a0), -k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0))];
    }
    var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    var pl = R.l.map(function (t) { return t.map(function (p) { var q = proj(p[0], p[1]); minx = Math.min(minx, q[0]); maxx = Math.max(maxx, q[0]); miny = Math.min(miny, q[1]); maxy = Math.max(maxy, q[1]); return q; }); });
    var k2 = 78 / (Math.max(maxx - minx, maxy - miny) || 1), ox = 50 - (minx + maxx) / 2 * k2, oy = 50 - (miny + maxy) / 2 * k2;
    function fin(q) { return [ox + q[0] * k2, oy + q[1] * k2]; }
    var stars = [];
    R.s.forEach(function (s) {
      var q = fin(proj(s[0], s[1]));
      if (s[2] > 4.6 || q[0] < -2 || q[0] > 102 || q[1] < -2 || q[1] > 102) return;
      stars.push([q[0], q[1], clamp(0.45 + (5.2 - s[2]) * 0.5, 0.45, 3.6)]);     // piu luminosa = piu grande
    });
    return { l: pl.map(function (t) { return t.map(fin); }), s: stars };
  }
  function getFig(name) {
    if (FIGS[name]) return FIGS[name];
    var real = window.CostellazioniReali && window.CostellazioniReali[name];
    return (FIGS[name] = real ? projectReal(real) : null);
  }
  function figureSvg(name) {
    var F = getFig(name);
    if (!F) return '';
    var h = '', i, k = 0;
    F.l.forEach(function (t) {
      var d = '';
      t.forEach(function (p, j) { d += (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
      h += '<path class="cl" pathLength="1" style="animation-delay:' + (0.5 + k * 0.25).toFixed(2) + 's" d="' + d + '"/>'; k++;
    });
    // le stelle compaiono una dopo l'altra, prima le piu luminose
    var order = F.s.map(function (s, ix) { return ix; }).sort(function (x, y) { return F.s[y][2] - F.s[x][2]; });
    order.forEach(function (ix, rank) {
      var s = F.s[ix];
      h += '<circle class="cs" style="animation-delay:' + (Math.min(rank, 40) * 0.04).toFixed(2) + 's" cx="' + s[0].toFixed(1) + '" cy="' + s[1].toFixed(1) + '" r="' + s[2].toFixed(1) + '"/>';
    });
    return h;
  }
  // una figura con dissolvenza quando cambia
  function makeFig(svgId, nameId) {
    var svg = $(svgId), nm = $(nameId), shown = '', wanted = '', t = 0;
    return function (name) {
      if (name === wanted) return;
      wanted = name; nm.textContent = name;
      if (name === shown) { clearTimeout(t); svg.classList.remove('out'); return; }
      if (!shown) { shown = name; svg.innerHTML = figureSvg(name); return; }
      svg.classList.add('out'); clearTimeout(t);
      t = setTimeout(function () { shown = wanted; svg.innerHTML = figureSvg(shown); svg.classList.remove('out'); }, reduce ? 0 : 260);
    };
  }

  // ---------- Prima schermata: la Luna scende e si posa nella casella di oggi ----------
  function hero() {
    var stage = $('stage'), scrub = $('scrub'), moon = $('moon'), cvs = stage.querySelectorAll('canvas.stars');
    var elIfc = $('card-ifc'), elGreg = $('card-greg'), elPh = $('card-ph'), slot = $('slot');
    var setL = makeFig('cost-luna', 'n-luna'), setS = makeFig('cost-sole', 'n-sole');
    var base = Date.now();
    moon.innerHTML = MOON_SVG;
    var mp = $('mcp');
    var off = 0, target = 0, dragDays = 0, px = 0, py = 0, tpx = 0, tpy = 0, scrollY = 0, tt = 0;
    var visible = true, running = false, lastKey = '', S0 = 300;

    function render() {
      var t = base + off * DAY, ph = phaseAt(t);
      var rx = 50 * Math.abs(2 * ph.illum - 1), sw = ph.illum > 0.5 ? 1 : 0;
      mp.setAttribute('d', 'M60 10 A50 50 0 0 1 60 110 A' + rx.toFixed(2) + ' 50 0 0 ' + sw + ' 60 10 Z');
      mp.setAttribute('transform', ph.waxing ? '' : 'translate(120 0) scale(-1 1)');
      var date = new Date(t), y = date.getFullYear(), k = y + '-' + (date.getMonth() + 1) + '-' + date.getDate();
      var d = findDay(getYear(y), k);
      if (k !== lastKey) {
        lastKey = k;
        if (d) { elIfc.textContent = d.ifc.special ? d.ifc.special : d.ifc.day + ' ' + d.ifc.monthName; elGreg.textContent = d.gLongLabel; }
      }
      elPh.textContent = ph.name + ' - ' + ph.pct + '%';
      var sg = signAt(t); setL(sg.luna); setS(sg.sole);
      moon.setAttribute('aria-valuenow', Math.round(off));
      moon.setAttribute('aria-valuetext', (d ? d.gLongLabel + ', ' : '') + ph.name + ' ' + ph.pct + '%');
    }
    function setLayers() {
      var depth = [10, 22, 40], sd = [0.04, 0.1, 0.2];
      for (var i = 0; i < cvs.length; i++) cvs[i].style.transform = 'translate3d(' + (-px * depth[i]).toFixed(1) + 'px,' + (-py * depth[i] - scrollY * sd[i]).toFixed(1) + 'px,0)';
    }
    // il volo della Luna: legato allo scroll, reversibile
    function place() {
      var vw = window.innerWidth, vh = window.innerHeight;
      scrollY = Math.max(0, window.pageYOffset);
      var range = Math.max(1, scrub.offsetHeight - stage.offsetHeight);
      var t = clamp(scrollY / (range * 0.95), 0, 1); tt = t;
      // 1) prima i testi e le figure svaniscono (t da 0 a 0,2); 2) poi la Luna vola verso il calendario
      var fade = clamp(1 - t / 0.2, 0, 1), ft = clamp((t - 0.2) / 0.8, 0, 1), e = ft * ft * (3 - 2 * ft);
      stage.style.setProperty('--fade', fade.toFixed(2));
      stage.style.setProperty('--sfade', clamp(1 - t * 1.4, 0, 1).toFixed(2));
      document.documentElement.style.setProperty('--sc', reduce ? '1' : clamp((t - 0.88) / 0.12, 0, 1).toFixed(2));
      // la Luna parte dal suo spazio riservato (slot) nel layout della prima schermata
      var sr = slot.getBoundingClientRect(), sw = Math.max(40, Math.round(Math.min(sr.width, sr.height)));
      if (tt < 1 || !moon._sx) { moon._sx = sr.left + sr.width / 2; moon._sy = sr.top + sr.height / 2; moon._sw = sw; }
      S0 = moon._sw; var sx = moon._sx, sy = moon._sy, cx, cy, size, op = 1;
      moon.style.width = moon.style.height = S0 + 'px';
      if (reduce) {
        cx = sx; cy = sy; size = S0; op = fade;
        if (tgtIcon) tgtIcon.style.visibility = 'visible';
        moon.style.visibility = op <= 0 ? 'hidden' : 'visible';
      } else if (tgtIcon) {
        var r = tgtIcon.getBoundingClientRect(), tx = r.left + r.width / 2, ty = Math.min(r.top + r.height / 2, vh * 0.86), ts = Math.min(r.width, r.height) || 20;
        size = S0 + (ts - S0) * e; cx = sx + (tx - sx) * e; cy = sy + (ty - sy) * e;
        var landed = t >= 1;
        moon.style.visibility = landed ? 'hidden' : 'visible';
        tgtIcon.style.visibility = landed ? 'visible' : 'hidden';
      } else {
        cx = sx; cy = sy + e * vh * 0.3; size = S0 * (1 - 0.8 * e); op = clamp(1 - ft * 1.4, 0, 1);
        moon.style.visibility = op <= 0 ? 'hidden' : 'visible';
      }
      moon.style.opacity = String(op);
      moon.style.transform = 'translate3d(' + (cx - size / 2).toFixed(1) + 'px,' + (cy - size / 2).toFixed(1) + 'px,0) scale(' + (size / S0).toFixed(4) + ')';
      moon.style.pointerEvents = t > 0.02 ? 'none' : 'auto';
      target = clamp(dragDays * (1 - e), -60, 120);
    }
    onMoonMove = function () { place(); kick(); };
    function frame() {
      running = false;
      if (!visible || document.hidden) return;
      var k = reduce ? 1 : 0.16;
      off += (target - off) * k; px += (tpx - px) * (reduce ? 0 : 0.08); py += (tpy - py) * (reduce ? 0 : 0.08);
      var moving = Math.abs(target - off) > 0.002 || Math.abs(tpx - px) > 0.002 || Math.abs(tpy - py) > 0.002;
      if (!moving) { off = target; px = tpx; py = tpy; }
      render(); setLayers();
      if (moving) kick();
    }
    function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }

    function stars() {
      var w = stage.clientWidth + 100, hh = stage.clientHeight + 100, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var cnt = [Math.round(w * hh / 9000), Math.round(w * hh / 20000), Math.round(w * hh / 60000)], sz = [0.7, 1.1, 1.8], seed = 7;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      for (var i = 0; i < cvs.length; i++) {
        var c = cvs[i]; c.width = w * dpr; c.height = hh * dpr; c.style.width = w + 'px'; c.style.height = hh + 'px';
        var g = c.getContext('2d'); g.scale(dpr, dpr);
        for (var n = 0; n < cnt[i]; n++) {
          g.globalAlpha = 0.3 + rnd() * 0.5; g.fillStyle = '#ffffff';
          if (i === 2) { g.shadowColor = '#ffffff'; g.shadowBlur = 8; } else g.shadowBlur = 0;
          g.beginPath(); g.arc(rnd() * w, rnd() * hh, sz[i] * (0.6 + rnd() * 0.8), 0, 6.2832); g.fill();
        }
      }
    }
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { stars(); place(); kick(); }, 150); });
    window.addEventListener('scroll', function () { place(); kick(); }, { passive: true });
    if (!reduce) {
      stage.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = stage.getBoundingClientRect(); tpx = (e.clientX - r.left) / r.width * 2 - 1; tpy = (e.clientY - r.top) / r.height * 2 - 1; kick();
      });
      window.addEventListener('deviceorientation', function (e) {
        if (e.gamma == null) return;
        tpx = clamp(e.gamma / 30, -1, 1); tpy = clamp((e.beta - 45) / 40, -1, 1); kick();
      });
    }
    var dragging = false, sx0 = 0, sd0 = 0;
    moon.addEventListener('pointerdown', function (e) { if (tt > 0.02) return; dragging = true; sx0 = e.clientX; sd0 = dragDays; moon.setPointerCapture(e.pointerId); });
    moon.addEventListener('pointermove', function (e) { if (!dragging) return; dragDays = sd0 + (e.clientX - sx0) / 14; place(); kick(); });
    function endDrag() { dragging = false; }
    moon.addEventListener('pointerup', endDrag); moon.addEventListener('pointercancel', endDrag);
    moon.addEventListener('keydown', function (e) {
      var st = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0);
      if (st) { e.preventDefault(); dragDays += st; place(); kick(); }
    });
    $('torna').addEventListener('click', function () { dragDays = 0; place(); kick(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) { place(); kick(); } }, { threshold: 0 }).observe(stage);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
    if (!(window.CSS && CSS.supports && CSS.supports('aspect-ratio', '1'))) { var fixSlot = function () { slot.style.width = slot.offsetHeight + 'px'; }; fixSlot(); window.addEventListener('resize', fixSlot); }
    stars();
    var m = /scorri=([0-9.]+)/.exec(location.hash);       // #scorri=0.5 apre la pagina a meta del volo
    if (m) window.scrollTo({ top: parseFloat(m[1]) * (scrub.offsetHeight - stage.offsetHeight) * 0.95, behavior: 'instant' });
    place(); off = target; render(); setLayers();
  }

  // ---------- Scheda Info ----------
  function initInfo() {
    var btn = $('info-btn'), btn2 = $('info-btn2'), box = $('info'), close = $('info-x'), last = btn;
    function open(e) { last = (e && e.currentTarget) || btn; box.hidden = false; requestAnimationFrame(function () { box.classList.add('on'); }); close.focus(); }
    function shut() { box.classList.remove('on'); setTimeout(function () { box.hidden = true; }, reduce ? 0 : 250); last.focus(); }
    btn.addEventListener('click', open); btn2.addEventListener('click', open); close.addEventListener('click', shut);
    box.addEventListener('click', function (e) { if (e.target === box) shut(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) shut(); });
    if (location.hash === '#info') open();
  }

  // ---------- Condividi ----------
  var toastT = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT);
    toastT = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function shareSite() {
    var url = location.href.split(/[?#]/)[0], dati = { title: 'Calendario lunare a 13 mesi', text: 'Il calendario lunare a 13 mesi, gratis', url: url };
    if (navigator.share) { navigator.share(dati).catch(function () {}); return; }
    function fine() { toast('Link copiato'); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(fine, copiaVecchia); } else copiaVecchia();
    function copiaVecchia() {
      var ta = document.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); if (ok) fine(); else toast(url);
    }
  }
  function initShare() {
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-share]') : null;
      if (b) { e.preventDefault(); shareSite(); }
    });
    // tasto Stamp (PrintScreen): solo un invito discreto a condividere, senza bloccare nulla
    var pn = $('psnotice'), pt = 0;
    document.addEventListener('keyup', function (e) {
      if (e.key !== 'PrintScreen') return;
      pn.hidden = false; clearTimeout(pt); pt = setTimeout(function () { pn.hidden = true; }, 6000);
    });
  }

  // ---------- Tema natale (tutto nel browser: nessuna rete, nessun salvataggio, nessun dato nell'URL) ----------
  function initNatale() {
    var N = window.Natale, CT = window.CittaNatale, FU = window.Fusi, form = $('nat-form');
    if (!N || !CT || !FU || !form) return;
    var sel = $('nat-luogo'), man = $('nat-man'), ris = $('nat-ris'), err = $('nat-err'), places = [], h = '';
    function grp(label, arr) {
      h += '<optgroup label="' + esc(label) + '">';
      arr.forEach(function (c) { places.push(c); h += '<option value="' + (places.length - 1) + '"' + (c[0] === 'Roma' ? ' selected' : '') + '>' + esc(c[0]) + '</option>'; });
      h += '</optgroup>';
    }
    grp('Città italiane', CT.italia); CT.gruppi().forEach(function (g) { grp(g[0], g[1]); });
    h += '<optgroup label="Altro"><option value="manuale">Un altro luogo (lo scrivo io)</option></optgroup>';
    sel.innerHTML = h;
    sel.addEventListener('change', function () { man.hidden = sel.value !== 'manuale'; ['luogo', 'lat', 'lon', 'tz'].forEach(togliErr); });
    $('nat-noora').addEventListener('change', function () { $('nat-ora').disabled = $('nat-noora').checked; togliErr('ora'); });
    ['data', 'ora'].forEach(function (id) { $('nat-' + id).addEventListener('input', function () { togliErr(id); }); });

    // ----- Errori: ognuno sotto il suo campo, tutti insieme -----
    var CAMPI = ['data', 'ora', 'luogo', 'lat', 'lon', 'tz'], aperti = {};
    function togliErr(id) {
      if (!aperti[id]) return;
      delete aperti[id]; $('nat-' + id + '-err').hidden = true; $('nat-' + id).removeAttribute('aria-invalid');
      err.hidden = true;
    }
    function segnaErr(id, m, fuoco) {                 // fuoco: elemento da mettere a fuoco, se non e' il campo stesso
      var p = $('nat-' + id + '-err'); p.textContent = m; p.hidden = false; aperti[id] = fuoco || $('nat-' + id);
      if (!fuoco) $('nat-' + id).setAttribute('aria-invalid', 'true');
    }
    function mostraErrori() {
      var v = CAMPI.filter(function (id) { return aperti[id]; }); if (!v.length) return false;
      ris.innerHTML = '';
      err.textContent = v.length === 1 ? 'C\'è una cosa da sistemare: guarda la scritta rossa qui sopra.' : 'Ci sono ' + v.length + ' cose da sistemare: guarda le scritte rosse qui sopra.'; err.hidden = false;
      var el = aperti[v[0]]; el.focus({ preventScroll: true });
      (el.closest('.nat-f') || el).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      return true;
    }

    // ----- Coordinate: numero senza segno piu' la scelta Nord/Sud, Est/Ovest -----
    var ASSI = { lat: { nome: 'nat-ns', max: 66 }, lon: { nome: 'nat-eo', max: 180 } };
    function verso(asse) { var r = form.querySelector('input[name=' + ASSI[asse].nome + ']:checked'); return r ? r.value : ''; }
    function metti(asse, c) {
      $('nat-' + asse).value = c.testo; togliErr(asse);
      if (c.verso) form.querySelector('input[name=' + ASSI[asse].nome + '][value=' + c.verso + ']').checked = true;
    }
    function sistema(asse) {                          // legge il campo: se dentro c'e' la coppia riempie tutti e due
      var t = $('nat-' + asse).value; if (!t.trim()) return null;
      var c = FU.leggi(t, asse); if (c.lat) metti('lat', c.lat); if (c.lon) metti('lon', c.lon);
      return c;
    }
    ['lat', 'lon'].forEach(function (asse) {
      var campo = $('nat-' + asse), incolla = false;
      campo.addEventListener('paste', function () { incolla = true; });
      campo.addEventListener('input', function (e) {
        togliErr(asse);
        if (incolla || /^insertFrom(Paste|Drop)/.test(e.inputType || '')) { incolla = false; sistema(asse); }
      });
      campo.addEventListener('change', function () { sistema(asse); });
      [].forEach.call(form.querySelectorAll('input[name=' + ASSI[asse].nome + ']'), function (r) { r.addEventListener('change', function () { togliErr(asse); }); });
    });
    function coordinata(asse) {                       // valore con il segno, oppure segna l'errore
      var lat = asse === 'lat', c = sistema(asse), v = c && c[asse] && c[asse].v, d = verso(asse), nome = lat ? 'latitudine' : 'longitudine';
      if (!c) segnaErr(asse, 'Scrivi la ' + nome + ', per esempio ' + (lat ? '23,55' : '46,63') + '.');
      else if (c.errore === 'altro-campo') segnaErr(asse, lat ? 'Questa è una longitudine (Est o Ovest): va nel campo qui sotto.' : 'Questa è una latitudine (Nord o Sud): va nel campo qui sopra.');
      else if (c.errore) segnaErr(asse, 'Non riesco a leggere la ' + nome + '. Scrivi solo il numero, per esempio ' + (lat ? '23,55, e tocca Nord o Sud.' : '46,63, e tocca Est o Ovest.'));
      else if (lat && v > 90) segnaErr(asse, 'La latitudine arriva al massimo a 90. Forse è scambiata con la longitudine?');
      else if (v > ASSI[asse].max) segnaErr(asse, lat ? 'Qui la latitudine può arrivare fino a 66: più vicino ai poli l\'Ascendente non è affidabile.' : 'La longitudine arriva al massimo a 180.');
      else if (!d) segnaErr(asse, lat ? 'Tocca Nord o Sud. L\'Italia è a Nord.' : 'Tocca Est o Ovest. L\'Italia è a Est.', form.querySelector('input[name=' + ASSI[asse].nome + ']'));
      else return (d === 'S' || d === 'O') && v ? -v : v;
      return NaN;
    }

    // ----- Fuso orario: si cerca per Paese o citta' e si tocca la voce; niente e' scelto da solo -----
    var tzC = $('nat-tz'), lista = $('nat-tz-lista'), tzOk = $('nat-tz-ok'), voci = null, mostrate = [], attiva = -1, fuso = null;
    function chiudi() { lista.hidden = true; tzC.setAttribute('aria-expanded', 'false'); tzC.removeAttribute('aria-activedescendant'); attiva = -1; }
    function scritta(asse) { var c = $('nat-' + asse).value.trim() && verso(asse) && FU.leggi($('nat-' + asse).value, asse)[asse]; return c && c.v <= (asse === 'lat' ? 90 : 180) ? (/[SO]/.test(verso(asse)) ? -c.v : c.v) : null; }
    function elencoFusi() {
      if (!voci) voci = FU.elenco(N.tzRisolto);
      var q = fuso ? '' : tzC.value, h = '', a = scritta('lat'), o = scritta('lon');
      var vic = q.trim() || a === null || o === null ? [] : FU.vicini(voci, CT.italia.concat(CT.mondo), a, o, 3);
      mostrate = vic.concat(FU.cerca(voci, q).filter(function (x) { return vic.indexOf(x) < 0; }));
      mostrate.forEach(function (x, i) {
        if (vic.length && i === 0) h += '<li class="nat-tit" role="presentation">Vicini alle coordinate che hai scritto</li>';
        if (vic.length && i === vic.length) h += '<li class="nat-tit" role="presentation">Tutti</li>';
        h += '<li role="option" id="nat-tz-' + i + '" data-i="' + i + '" aria-selected="' + (x === fuso) + '">' + esc(x.nome) + (x.citta ? '<small>' + esc(x.citta) + '</small>' : '') + '</li>';
      });
      lista.innerHTML = h || '<li class="nat-tit" role="presentation">Nessun risultato. Prova con il nome del Paese.</li>';
      lista.hidden = false; lista.scrollTop = 0; attiva = -1; tzC.setAttribute('aria-expanded', 'true'); tzC.removeAttribute('aria-activedescendant');
      $('nat-tz-num').textContent = mostrate.length === 1 ? '1 risultato' : mostrate.length + ' risultati';
    }
    function scegli(i) {
      fuso = mostrate[i]; if (!fuso) return;
      tzC.value = fuso.nome; tzOk.textContent = '✓ Scelto: ' + fuso.etichetta; tzOk.hidden = false; togliErr('tz'); chiudi();
    }
    function muovi(k) {
      if (!mostrate.length) return;
      attiva = attiva < 0 ? (k > 0 ? 0 : mostrate.length - 1) : (attiva + k + mostrate.length) % mostrate.length;
      [].forEach.call(lista.querySelectorAll('[role=option]'), function (li, i) { li.classList.toggle('su', i === attiva); });
      var su = $('nat-tz-' + attiva), L = lista.getBoundingClientRect(), S = su.getBoundingClientRect(); tzC.setAttribute('aria-activedescendant', su.id);
      if (S.top < L.top) lista.scrollTop -= L.top - S.top; else if (S.bottom > L.bottom) lista.scrollTop += S.bottom - L.bottom;
    }
    tzC.addEventListener('focus', function () { if (lista.hidden && !fuso) elencoFusi(); });
    tzC.addEventListener('click', function () { if (lista.hidden) { if (fuso) tzC.select(); elencoFusi(); } });
    tzC.addEventListener('input', function () { fuso = null; tzOk.hidden = true; togliErr('tz'); elencoFusi(); });     // se il testo cambia, la scelta di prima non vale piu'
    tzC.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (lista.hidden) elencoFusi(); muovi(e.key === 'ArrowDown' ? 1 : -1); }
      else if (e.key === 'Enter' && !lista.hidden) { e.preventDefault(); if (attiva >= 0) scegli(attiva); else if (mostrate.length === 1) scegli(0); }
      else if (e.key === 'Escape' && !lista.hidden) chiudi();
    });
    lista.addEventListener('mousedown', function (e) { e.preventDefault(); });
    lista.addEventListener('click', function (e) { var li = e.target.closest('[role=option]'); if (li) scegli(+li.getAttribute('data-i')); });

    function zodiaco(c) { return ZOD[c] ? '' : '<span>non è tra le 13 dello zodiaco</span>'; }
    // significato (tradizione): chiuso, si apre con un tocco. Con due segni possibili (senza l'ora) li spiega tutti e due.
    function cosaVuolDire(id, segni) {
      var T = window.NataleTesti; if (!T || !T.testi[id]) return '';
      return '<p class="nat-ruolo">' + esc(T.ruolo[id]) + '</p><details class="nat-cosa"><summary>Cosa vuol dire</summary>' + segni.map(function (s) {
        return '<p>' + (segni.length > 1 ? '<b>Se è in ' + esc(s) + '.</b> ' : '') + esc(T.testi[id][N.SEGNI12.indexOf(s)]) + '</p>';
      }).join('') + '</details>';
    }
    function riga(c, segni, cost) {
      var incerto = segni.length > 1 || cost.length > 1;
      return '<div class="nat-riga"><p class="nat-corpo">' + esc(c.nome) + (c.id === 'luna' && incerto ? ' (indicativa)' : '') + '</p><div class="nat-due">' +
        '<div class="nat-col"><small>Segno astrologico</small><b>' + esc(elenco(segni)) + '</b>' + (incerto ? '' : '<span>' + c.gradi + '° ' + c.primi + '′</span>') + '</div>' +
        '<div class="nat-col"><small>Cielo vero</small><b>' + esc(elenco(cost)) + '</b>' + (cost.length > 1 ? '' : zodiaco(cost[0])) + '</div></div>' +
        (incerto ? '<p class="nat-nota">Quel giorno cambia segno o costellazione: senza l\'ora non si sa quale.</p>' : '') + cosaVuolDire(c.id, segni) + '</div>';
    }
    function elenco(v) { return v.length < 2 ? (v[0] || '-') : v.slice(0, -1).join(', ') + ' o ' + v[v.length - 1]; }
    // due o tre righe con Sole, Luna e Ascendente insieme
    function riassunto(P, noOra) {
      var T = window.NataleTesti; if (!T) return '';
      function pezzo(id, inizio) {
        var s = P[id].segni; return inizio + ' in <b>' + esc(elenco(s)) + '</b>' + (s.length > 1 ? ": per saperlo serve l'ora. " : ': ' + esc(T.breve[id][N.SEGNI12.indexOf(s[0])]) + '. ');
      }
      return '<p class="nat-sintesi">' + pezzo('sole', 'Il tuo Sole è') + pezzo('luna', 'La tua Luna è') + (noOra ? '' : pezzo('asc', "Il tuo Ascendente è")) + '</p>';
    }
    var COME = '<div class="nat-come"><h3>Come si legge</h3><ul>' +
      '<li><b>Segno astrologico</b>: uno dei 12 segni tradizionali, quelli degli oroscopi.</li>' +
      '<li><b>Cielo vero</b>: la costellazione che stava davvero lì dietro, di solito una delle 13 dello zodiaco.</li>' +
      '<li>Possono essere diversi, e nessuno dei due è un errore: i segni seguono le stagioni, le costellazioni seguono le stelle.</li>' +
      '<li>I gradi, per esempio <b>2° 21′</b>, dicono quanto era avanti dentro il segno, da 0 a 30.</li></ul></div>';
    function fig(c, titolo) {
      var f = c.costellazione && figureSvg(c.costellazione);
      if (!f) return '';
      return '<figure class="nat-fig"><svg class="nat-svg" viewBox="0 0 100 100" role="img" aria-label="Costellazione: ' + esc(c.costellazione) + '">' + f + '</svg>' +
        '<figcaption>' + esc(titolo) + '<b>' + esc(c.costellazione) + '</b></figcaption></figure>';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      CAMPI.forEach(togliErr); err.hidden = true;
      var dv = $('nat-data').value, dm = /^(\d+)-(\d{2})-(\d{2})$/.exec(dv), y = 0, mo = 0, d = 0;
      if (!dm) segnaErr('data', $('nat-data').validity && $('nat-data').validity.badInput ? 'La data non è completa o non esiste: controlla giorno, mese e anno.' : 'Scegli la data di nascita.');
      else {
        y = +dm[1]; mo = +dm[2]; d = +dm[3];
        var chk = new Date(Date.UTC(y, mo - 1, d));
        if (y < 1900) segnaErr('data', 'Il calcolo parte dal 1900. Prima, in molti posti, ogni città aveva la sua ora: il risultato potrebbe essere sbagliato, e preferiamo non mostrarlo.');
        else if (y > 2050) segnaErr('data', 'Il calcolo arriva fino al 2050: abbiamo controllato le posizioni dei pianeti solo fino a quell\'anno.');
        else if (chk.getUTCMonth() !== mo - 1 || chk.getUTCDate() !== d) segnaErr('data', 'Questa data non esiste.');
      }
      var noOra = $('nat-noora').checked, hh = 12, mi = 0;
      if (!noOra) {
        var tm = /^(\d{2}):(\d{2})/.exec($('nat-ora').value);
        if (!tm) segnaErr('ora', "Scrivi l'ora di nascita, oppure spunta «Non conosco l'ora».");
        else { hh = +tm[1]; mi = +tm[2]; }
      }
      var nomeLuogo, lat, lon, tz, aMano = sel.value === 'manuale';
      function gradi(v, piu, meno) { return String(+Math.abs(v).toFixed(2)).replace('.', ',') + '° ' + (v < 0 ? meno : piu); }
      if (aMano) {
        sistema('lat'); sistema('lon');               // la coppia puo' essere in uno solo dei due campi: prima si dividono
        lat = coordinata('lat'); lon = coordinata('lon');
        if (fuso) tz = fuso.tz; else segnaErr('tz', tzC.value.trim() ? 'Tocca una voce dell\'elenco per confermare il fuso orario.' : 'Cerca il Paese di nascita e toccalo nell\'elenco.');
        nomeLuogo = gradi(lat, 'Nord', 'Sud') + ', ' + gradi(lon, 'Est', 'Ovest');
      } else {
        var c = places[+sel.value];
        if (!c) segnaErr('luogo', 'Scegli il luogo di nascita.'); else { nomeLuogo = c[0]; lat = c[1]; lon = c[2]; tz = c[3]; }
      }
      if (mostraErrori()) return;
      chiudi();
      var r, lg = null, estremi = null;
      try {
        r = N.calcola({ y: y, mo: mo, d: d, h: hh, mi: mi, lat: lat, lon: lon, tz: tz });
        if (noOra) {
          lg = N.lunaNellaGiornata({ y: y, mo: mo, d: d, tz: tz });
          estremi = [[0, 0], [23, 59]].map(function (h2) { return N.calcola({ y: y, mo: mo, d: d, h: h2[0], mi: h2[1], lat: lat, lon: lon, tz: tz }).corpi; });
        }
      } catch (e2) {
        segnaErr('luogo', 'Questo browser non conosce il fuso orario di questo luogo. Aggiorna il browser, oppure scegli una città vicina con la stessa ora.'); mostraErrori(); return;
      }
      var by = {}; r.corpi.forEach(function (c2) { by[c2.id] = c2; });
      // segni e costellazioni possibili: con l'ora uno solo; senza l'ora anche quelli di inizio e fine giornata
      var P = {};
      r.corpi.forEach(function (c2, i) {
        var s = [], k = [];
        (estremi ? [estremi[0][i], c2, estremi[1][i]] : [c2]).forEach(function (x) { if (s.indexOf(x.segno) < 0) s.push(x.segno); if (k.indexOf(x.costellazione) < 0) k.push(x.costellazione); });
        P[c2.id] = { segni: s, cost: k };
      });
      if (noOra) P.luna = { segni: lg.segni, cost: lg.costellazioni };
      var out = '<p class="nat-intest">' + d + ' ' + A.GREG_LONG[mo - 1] + ' ' + y + (noOra ? '' : ', ore ' + (hh < 10 ? '0' : '') + hh + ':' + (mi < 10 ? '0' : '') + mi) + ' - ' + esc(nomeLuogo) + '</p>';
      out += '<p class="nat-13">' + esc(window.Tredici.frase(y, mo, d)) + '</p>';
      if (noOra) out += '<p class="nat-avviso">Senza l\'ora non si può calcolare l\'Ascendente, e la Luna è solo indicativa: in una giornata si sposta di circa 13 gradi.</p>';
      // luogo scritto a mano: fuso e longitudine devono andare d'accordo (15 gradi = 1 ora), se no forse c'e' uno sbaglio
      if (aMano) {
        var scarto = (Date.UTC(y, mo - 1, d, hh, mi) - r.ms) / 3600000 - lon / 15; scarto -= 24 * Math.round(scarto / 24);
        if (Math.abs(scarto) > 4) out += '<p class="nat-avviso">Il fuso orario scelto sembra lontano da queste coordinate. Controlla Est o Ovest, e il Paese del fuso.</p>';
      }
      // prima del 1920 queste città avevano regole dell'ora legale austriache: l'ora puo' differire di un'ora
      if (y < 1920 && ['Trieste', 'Gorizia', 'Trento', 'Bolzano'].indexOf(nomeLuogo) >= 0) out += '<p class="nat-avviso">Prima del 1920 in questa città l\'ora legale seguiva regole diverse: ascendente e Luna possono essere sbagliati.</p>';
      out += riassunto(P, noOra) + COME;
      r.corpi.forEach(function (c2) {
        if (noOra && c2.id === 'asc') out += '<div class="nat-riga"><p class="nat-corpo">Ascendente</p><p class="nat-serve">Serve l\'ora di nascita</p></div>';
        else out += riga(c2, P[c2.id].segni, P[c2.id].cost);
      });
      var fs = (P.sole.cost.length > 1 ? '' : fig(by.sole, 'Il tuo Sole')) + (P.luna.cost.length > 1 ? '' : fig(by.luna, 'La tua Luna'));
      if (fs) out += '<div class="nat-figs">' + fs + '</div>';
      out += '<details class="nat-spieg"><summary>Perché spesso i due non coincidono?</summary>' +
        '<p>I segni dell\'astrologia sono una tradizione antica: l\'anno è diviso in 12 parti uguali da 30 gradi, a partire dall\'equinozio di primavera. ' +
        'Da allora, con la precessione degli equinozi (la lenta oscillazione dell\'asse terrestre), l\'equinozio si è spostato rispetto alle stelle di quasi un mese. ' +
        'Le costellazioni vere, poi, hanno confini ufficiali e ampiezze molto diverse tra loro, e il Sole passa anche davanti all\'Ofiuco.</p></details>' +
        '<p class="nat-trad">Le posizioni sono calcolate. I significati sono tradizione e svago, non scienza e non previsioni.</p>';
      ris.innerHTML = out;
      if (ris.scrollIntoView) ris.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    });
  }

  // ---------- Oroscopo della settimana (13 segni; calcoli in oroscopo.js, frasi in oroscopo-testi.js) ----------
  var scegliOroscopo = function () {};
  function initOroscopo() {
    var O = window.Oroscopo, sel = $('oro-segno');
    if (!O || !sel) return;
    var oggi = O.limita(O.lunediDi(Date.now())), cur2 = oggi, annoOpz = 0;

    // date del Sole nella costellazione (le stesse della sezione "I 13 segni")
    function periodi() { var by = {}; sunRuns(clamp(cur2.y, FIRST, LAST)).forEach(function (r) { by[r.n] = r; }); return by; }
    function opzioni() {
      var y = clamp(cur2.y, FIRST, LAST); if (y === annoOpz) return; annoOpz = y;
      var by = periodi(), v = sel.value, h = '<option value="">Scegli...</option>';
      O.SEGNI.forEach(function (n) { var r = by[n]; h += '<option value="' + esc(n) + '">' + esc(n) + (r ? ' (' + dmy(r.from) + ' - ' + dmy(r.to) + ')' : '') + '</option>'; });
      sel.innerHTML = h; sel.value = v;
    }
    // lo stesso periodo nell'astrologia a 12 segni
    function dodici(n) {
      var r = periodi()[n], v = [], G = getYear(annoOpz).days, i, k, s;
      if (!r) return '';
      for (i = 0; i < G.length && G[i].key !== r.from; i++);
      for (k = 0; k < G.length; k++, i++) {
        var d = G[i % G.length]; s = window.Natale.SEGNI12[Math.floor(d.sunLon / 30)];
        if (!v.length || v[v.length - 1].s !== s) v.push({ s: s, k: d.key }); else v[v.length - 1].k = d.key;
        if (d.key === r.to) break;
      }
      var p = v.map(function (x, j) { return '<b>' + esc(x.s) + '</b>' + (j < v.length - 1 ? ' fino ' + al(x.k) : ''); });
      return 'Con i 12 segni tradizionali, chi è nato in queste date è ' + (p.length > 1 ? p.slice(0, -1).join(', ') + ', poi ' + p[p.length - 1] : p[0]) + '. Le date sono indicative: possono spostarsi di un giorno.';
    }
    function ora(ms) { return O.giorno(ms) + ', ore ' + A.hm(ms); }
    function voce(a, b, ic) { return '<li><span class="oro-a">' + (ic || '') + esc(a) + '</span><span class="oro-b">' + esc(b).replace(/ (\d)/g, '&nbsp;$1') + '</span></li>'; }

    function cielo(W) {
      var h = '<h4>Fasi della Luna</h4><ul class="oro-l">';
      W.fasi.forEach(function (f) { h += voce(f.nome, ora(f.ms) + ', ' + O.nel(f.cost), moonSmall(f.q === 0 ? 0 : f.q === 2 ? 1 : 0.5, f.q < 2, 18)); });
      if (!W.fasi.length) h += voce('Nessuna', 'in questa settimana');
      h += '</ul><h4>La Luna nei segni</h4><ul class="oro-l">';
      W.luna.forEach(function (t, i) { h += voce(t.n, i ? 'da ' + ora(t.da) : t.fine ? 'fino a ' + ora(t.a) : 'tutta la settimana'); });
      h += '</ul><h4>Il Sole e i pianeti</h4><ul class="oro-l">';
      var retro = false;
      W.corpi.forEach(function (c) {
        var lento = c.nome === 'Giove' || c.nome === 'Saturno';
        var s = c.tratti.map(function (t, i) { return i ? 'poi ' + O.nel(t.n) + ' da ' + O.giorno(t.da) + (lento ? ' circa' : '') : O.nel(t.n); }).join(', ');
        if (c.moto !== 'diretto') { retro = true; s += ', ' + c.moto; }
        h += voce(c.nome, s);
      });
      h += '</ul>' + (retro ? '<p class="oro-p">«Retrogrado» vuol dire che, visto dalla Terra, il pianeta sembra tornare indietro tra le stelle. È un effetto del punto di vista.</p>' : '');
      h += '<h4>Angoli esatti tra Sole e pianeti</h4><ul class="oro-l">';
      W.aspetti.forEach(function (a) { h += voce(a.a + ' e ' + a.b, a.gradi + '° (' + a.tipo + '), ' + a.giorno); });
      if (!W.aspetti.length) h += voce('Nessuno', 'in questa settimana');
      return h + '</ul><p class="oro-p">Ore italiane, calcolate per il centro della Terra. La Luna e i pianeti possono passare anche davanti a costellazioni vicine, fuori dalle 13.</p>';
    }
    function mostraTesto() {
      var n = sel.value, el = $('oro-testo');
      if (O.SEGNI.indexOf(n) < 0) { el.innerHTML = '<p class="oro-vuoto">Scegli il segno per leggere il tuo testo.</p>'; return; }
      var t = O.testo(n, O.settimana(cur2)), f = figureSvg(n);
      el.innerHTML = '<div class="oro-head">' + (f ? '<svg class="oro-svg" viewBox="0 0 100 100" aria-hidden="true">' + f + '</svg>' : '') + '<div><p class="oro-n">' + esc(n) + '</p><p class="oro-d">' + esc(O.etichetta(cur2)) + '</p></div></div>' +
        '<p class="oro-corpo">' + esc(t.testo) + '</p><p class="oro-gesto"><b>Un\'idea per la settimana:</b> ' + esc(t.gesto) + '</p>' +
        '<p class="oro-12">' + dodici(n) + '</p>' +
        '<details class="oro-perche"><summary>Come nasce questo testo</summary><ul>' + t.perche.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p>Questi fatti scelgono le frasi con regole fisse. Nella stessa settimana, lo stesso segno legge sempre lo stesso testo.</p></details>';
    }
    function tutto() {
      $('oro-sett').textContent = O.etichetta(cur2);
      $('oro-prev').disabled = O.num(cur2) <= O.num(O.MIN); $('oro-next').disabled = O.num(cur2) >= O.num(O.MAX);
      $('oro-oggi').hidden = O.num(cur2) === O.num(oggi);
      opzioni(); $('oro-cielo').innerHTML = cielo(O.settimana(cur2)); mostraTesto();
    }
    function vai(l) { cur2 = O.limita(l); tutto(); }
    $('oro-prev').addEventListener('click', function () { vai(O.sposta(cur2, -1)); });
    $('oro-next').addEventListener('click', function () { vai(O.sposta(cur2, 1)); });
    $('oro-oggi').addEventListener('click', function () { vai(oggi); $('oro-next').focus({ preventScroll: true }); });
    sel.addEventListener('change', mostraTesto);
    scegliOroscopo = function (n) { sel.value = n; mostraTesto(); $('oroscopo').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
    tutto();
  }

  // ---------- Ofiuco: disegno con il Serpente accanto e date del Sole ----------
  function initOfiuco() {
    var C = window.CostellazioniReali, svg = $('ofi-svg');
    if (!C || !svg || !C.Ofiuco || !C.Serpente) return;
    var nO = C.Ofiuco.l.length, F = projectReal({ l: C.Ofiuco.l.concat(C.Serpente.l), s: [] }), h = '', visti = {};
    // stelle: solo quelle toccate dalle linee, con la loro luminosita'
    var mag = {}; C.Ofiuco.s.concat(C.Serpente.s).forEach(function (s) { mag[s[0] + ',' + s[1]] = s[2]; });
    var L = C.Ofiuco.l.concat(C.Serpente.l), ys = [];
    function p(q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
    [1, 0].forEach(function (uomo) {
      F.l.forEach(function (t, i) { if ((i < nO ? 1 : 0) === uomo) h += '<path class="' + (uomo ? 'cl' : 'sl') + '" d="M' + t.map(p).join('L') + '"/>'; });
    });
    F.l.forEach(function (t, i) {
      t.forEach(function (q, j) {
        ys.push(q[1]);
        var k = L[i][j][0] + ',' + L[i][j][1]; if (visti[k]) return; visti[k] = 1;
        var m = mag[k] === undefined ? 4.5 : mag[k];
        h += '<circle class="' + (i < nO ? 'cs' : 'ss') + '" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + clamp(0.4 + (5 - m) * 0.32, 0.5, 1.5).toFixed(2) + '"/>';
      });
    });
    var y0 = Math.min.apply(null, ys) - 7, y1 = Math.max.apply(null, ys) + 7;      // stesso margine sopra e sotto la figura
    svg.setAttribute('viewBox', '0 ' + y0.toFixed(1) + ' 100 ' + (y1 - y0).toFixed(1));
    svg.innerHTML = h;
    var r = null; sunRuns(clamp(new Date().getFullYear(), FIRST, LAST)).forEach(function (x) { if (x.n === 'Ofiuco') r = x; });
    if (r) $('ofi-date').textContent = 'Nel ' + r.from.split('-')[0] + ' circa ' + dal(r.from) + ' ' + al(r.to) + '. Le date cambiano al massimo di un giorno da un anno all\'altro. Il Sole ci resta circa 18 giorni: quasi il triplo che nello Scorpione.';
  }

  // ---------- Mese Sol: giorno del solstizio nell'anno in corso ----------
  function initSol() {
    var el = $('sol-solst'); if (!el || !window.Tredici) return;
    var s = window.Tredici.solstizio(clamp(new Date().getFullYear(), FIRST, LAST));
    el.textContent = 'Nel ' + s.y + ' è il ' + s.d + ' ' + A.GREG_LONG[s.m - 1] + ', cioè il ' + s.sol.day + ' ' + s.sol.monthName + '.';
  }

  function init() {
    initCalendar();
    initShare();
    var m = /sel=(\d+)/.exec(location.hash);    // #sel=18 seleziona il giorno 18 del mese
    if (m) { var M = getYear(cur.y).months[cur.m - 1], d = M.days[clamp(+m[1], 1, 28) - 1]; selKey = d.key; renderMonth(0); }
    var sg = /segno=([A-Za-z]+)/.exec(location.hash); if (sg && $('segno-' + sg[1])) $('segno-' + sg[1]).open = true;     // #segno=Ofiuco apre la scheda del segno
    hero();
    initInfo();
    initNatale();
    initOfiuco();
    initSol();
    setTimeout(initOroscopo, 60);      // dopo il primo disegno: il calcolo della settimana non rallenta l'apertura
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
