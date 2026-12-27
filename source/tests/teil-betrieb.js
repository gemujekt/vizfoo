// Teilprüfung: Betrieb und Lieferkette (15 Formen): Rechenproben, Schrittpläne, Formate, Designs, Folienteile, schwierige Daten, Englisch, PowerPoint
//   node tests/teil-betrieb.js [Pfad zur App] [--edition <ordner>]
// Die Sollwerte der Rechenproben sind von Hand gerechnet; der Rechenweg steht jeweils darüber.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ED = path.resolve(arg('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const APP = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : path.resolve(ED, JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8')).ausgabe);
let fehler = 0; const ok = (n, b, d) => { console.log((b ? '  ok      ' : '  FEHLER  ') + n + (d ? '  ·  ' + d : '')); if (!b) fehler++; };

/* läuft in der Seite: Grafiken bauen und auf Fehler prüfen */
const pruefer = () => {
  const K = window.__B = { bef: [], n: 0 }; K.formen = GS.MODUL_ORDER.filter((k) => GS.MODULE[k].gruppe === 'betrieb');
  K.loese = (g, theme) => GS.resolve(g, { theme: theme || GS.STANDARD, projekt: GS.App.p });
  K.pruef = (sz, wer, ohneRahmen) => {
    K.n++; const P = new Set(), rahmen = (e) => ohneRahmen && ['titel', 'untertitel', 'quelle'].includes(e.id), zahl = (v) => typeof v !== 'number' || isFinite(v);
    for (const e of sz.els) {
      if (['x', 'y', 'w', 'h', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'size'].some((k) => !zahl(e[k])) || (e.pts || []).some((q) => !isFinite(q[0]) || !isFinite(q[1])) || (e.segs || []).some((q) => q.slice(1).some((v) => !isFinite(v)))) P.add('keine Zahl ' + e.id);
      if (e.w < 0 || e.h < 0 || e.r < 0) P.add('negativ ' + e.id); if (/~\d+$/.test(e.id)) P.add('Kennung doppelt ' + e.id); if (/(^|:)fehler$/.test(e.id)) P.add('Aufbau ' + e.text); if (e.t === 'text' && /NaN|Infinity|undefined|null\b(?!,)/.test(e.text) && !/ null/.test(e.text)) P.add('unlesbar ' + e.id);
      const q = GS.bboxEl(e); if (!rahmen(e) && (q.x < -2 || q.y < -2 || q.x + q.w > sz.W + 2 || q.y + q.h > sz.H + 2)) P.add('außerhalb ' + e.id);
    }
    const T = sz.els.filter((e) => e.t === 'text' && !e.hit && e.text && !rahmen(e)); T.forEach((e) => { if (e.overflow) P.add('Überlauf ' + e.id); if (e.size < 19.5 && !e.skaliert) P.add('kleine Schrift ' + e.id); });
    const L = T.map((e) => { const w = e.lw || e.w, h = e.size * (e.lines ? e.lines.length : 1) * 0.8; return { id: e.id, w, h, x: e.align === 'center' ? e.x + (e.w - w) / 2 : e.align === 'right' ? e.x + e.w - w : e.x, y: e.va === 'middle' ? e.y + (e.h - h) / 2 : e.y + e.size * 0.2 }; });
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], c = L[j]; if (Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 3 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 3) P.add('Text auf Text ' + a.id + ' und ' + c.id); }
    if (P.size) K.bef.push(wer + ': ' + Array.from(P).slice(0, 2).join(', '));
  };
  /* Beispiel mit eigenen Zeilen und Feldern; liefert Texte je Kennung, Meldungen und Hinweistexte */
  K.rechne = async (k, zeilen, felder) => { const g = GS.neueGrafik(k); if (zeilen) g.daten.zeilen = zeilen; Object.assign(g.felder, felder || {}); const sz = await K.loese(g), t = {}, tip = {}; sz.els.forEach((e) => { if (e.t === 'text') t[e.id] = String(e.text).replace(/\u00a0/g, ' '); if (e.tip) tip[e.id] = JSON.stringify(e.tip).replace(/\u00a0/g, ' '); }); return { t, tip, warn: sz.warn.join(' '), kern: t.kern || '', sz }; };
};

(async () => {
  const b = require('./browser-de')(await chromium.launch()), err = [];
  const neu = async (sprache) => { const c = await b.newContext({ viewport: { width: 1500, height: 950 }, acceptDownloads: true }), p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 200)); }); await p.addInitScript((l) => { try { localStorage.setItem('vizfoo-sprache', l); } catch (e) {} }, sprache); await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true && window.__kiBereit, null, { timeout: 60000 }); await p.evaluate(pruefer); return p; };
  const p = await neu('de');

  /* ------------------------------------------------ Rechenproben */
  const R = await p.evaluate(async () => {
    const r = __B.rechne, o = {}, viele = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    /* 100 h − 20 = 80, − 16 = 64, − 4 = 60: 80 % × 80 % × 94 % = 60 %. Ohne den Verlust von 20 h: 100 % × 80 % × 93,75 % = 75 %. Auf 200 Kalenderstunden: 60 / 200 = 30 % */
    let x = await r('anlageneffektivitaet', [['A', 'Verfügbarkeit', 20], ['B', 'Leistung', 16], ['C', 'Qualität', 4]], { plan: 100, ziel: 70, kalender: 200 }); o.oee = x.kern;
    /* Takt 10 min / 10 Stück = 60 s, mit 10 % Reserve 54 s. Platz A 40 + 30 = 70 s, B 35 s: 600 / 70 = 8 Stück, 105 / 60 aufgerundet 2 Plätze, 105 / (2 × 70) = 75 % */
    const takt = [['A', 'eins', 40, 'Wert'], ['A', 'zwei', 30, 'Neben'], ['B', 'drei', 35, 'Verschwendung']]; x = await r('taktabstimmung', takt, { zeit: 10, bedarf: 10, reserve: 0 }); o.takt = x.kern + ' ' + x.t['s:0'] + ' ' + x.t['s:1']; x = await r('taktabstimmung', takt, { zeit: 10, bedarf: 10, reserve: 10 }); o.plantakt = x.t.tkt.replace(/\n/g, ' ');
    /* fünf Paare 9 und 11: innerhalb jeder Stichprobe s² = 2, s = 1,414; über alle zehn Werte 10 / 9, s = 1,054. Toleranz 4 bis 13: Cp = 9 / (6 × 1,414) = 1,06, Cpk = 3 / (3 × 1,414) = 0,71; Pp = 9 / 6,325 = 1,42, Ppk = 3 / 3,162 = 0,95 */
    const paare = viele(10, (i) => [i % 2 ? 11 : 9]); x = await r('prozessfaehigkeit', paare, { utg: 4, otg: 13, soll: '', stich: 2, einheit: '' }); o.cp = x.kern; x = await r('prozessfaehigkeit', paare, { utg: 4, otg: 13, soll: '', stich: '', einheit: '' }); o.pp = x.kern; x = await r('prozessfaehigkeit', paare, { utg: '', otg: 13, soll: '', stich: '', einheit: '' }); o.einseitig = x.kern + ' | ' + Object.keys(x.t).filter((q) => /^ct:/.test(q)).length;
    /* Start 10, täglich 3: 7, 4 (bestellt, trifft nach 2 Tagen ein), 1, dann fehlen 2, + 8 − 3 = 5, 2 (bestellt). Gedeckt 16 von 18 = 88,9 %; Bestellpunkt 2 × 3 + 2 Reserve = 8 */
    x = await r('bestandsverlauf', viele(6, (i) => [String(i + 1), 3]), { start: 10, punkt: 4, menge: 8, zeit: 2, sicher: 2, grad: '', einheit: '' }); o.bestand = x.kern + ' ' + x.sz.els.filter((e) => /^bp:/.test(e.id)).length;
    /* Verbrauch 2 und 4 im Wechsel: Mittel 3, s = √(6/5) = 1,095; Lieferzeit 4 Tage, z(97,5 %) = 1,96: 1,96 × 1,095 × 2 = 4,3, aufgerundet 5; Bestellpunkt 12 + 4,3, aufgerundet 17 */
    x = await r('bestandsverlauf', viele(6, (i) => [String(i + 1), i % 2 ? 4 : 2]), { start: 50, punkt: 5, menge: 50, zeit: 4, sicher: 0, grad: 97.5, einheit: '' }); o.servicegrad = x.kern;
    /* Werte 80, 15, 5: davor liegen 0 %, 80 %, 95 %, also A, B, C; Schwankung 10, 30, 90 %, also X, Y, Z */
    x = await r('bestandsklassen', [['a', 80, 10], ['b', 15, 30], ['c', 5, 90]], { a: 80, b: 95, x: 25, y: 50 }); o.klassen = [0, 4, 8].map((i) => x.t['fn:' + i]).join(' | ');
    /* Auftrag 1: 0 + 1 + 3 = 4 h bei Termin 3, also 1 h zu spät. Belegt (1 + 3 + 1 + 2) von 10 h = 70 %, Rüsten 2 h. Beginnt Auftrag 2 schon bei 3 h, ist die Maschine doppelt belegt */
    x = await r('belegungsplan', [['M', '1', 0, 1, 3, 3], ['M', '2', 5, 1, 2, 9]], { ende: 10, tag: 5, jetzt: '' }); o.belegung = x.kern + x.warn; x = await r('belegungsplan', [['M', '1', 0, 1, 3, 3], ['M', '2', 3, 1, 2, 9]], { ende: 10, tag: 5, jetzt: 2 }); o.doppelt = x.warn + ' ' + x.t.jt;
    /* Weibull k = 2, Lebensdauer 10: Bedingung für das Optimum h(T) ∫R − F(T) = kp / (ku − kp). Für T = 5: 0,46128 − 0,22120 = 0,24008, also ku = 1 + 1 / 0,24008 = 5,16524. Kosten (ku − kp) × h(5) = 0,41652 gegen ku / 8,86227 = 0,58283, also 29 % weniger; bis dahin fallen 22 % aus */
    x = await r('ausfallrate', [['Verschleiß', 2, 10]], { max: 10, einheit: 'Jahre', kp: 1, ku: 5.16524 }); o.tausch = x.kern; x = await r('ausfallrate', [['Zufall', 1, 10]], { max: 10, einheit: 'Jahre', kp: 1, ku: 5 }); o.zufall = x.kern;
    /* A nach B: 5 + 20 + 5 = 30 m × 10 = 0,3 km; A nach C: 5 + 0 + 5 = 10 m × 20 = 0,2 km; zusammen 0,5 km, Anteil 60 %; bei 10 m Nachbarschaft entfallen 0,3 − 0,1 = 0,2 km; mit leerer Rückfahrt 1,0 km */
    const halle = { lang: 40, tief: 20, nah: 10, leer: 'ohne', flaechen: [{ name: 'A', x: 0, y: 0, b: 10, t: 5 }, { name: 'B', x: 20, y: 0, b: 10, t: 5 }, { name: 'C', x: 0, y: 15, b: 10, t: 5 }] }, fahrt = [['A', 'B', 10], ['A', 'C', 20]]; x = await r('materialwege', fahrt, halle); o.wege = x.kern; x = await r('materialwege', fahrt, Object.assign({}, halle, { leer: 'leer' })); o.leer = x.kern;
    /* Tage 0, 0, 1, 3, −5 im Fenster −2 bis 1: 3 von 5 = 60 %; zu früh erlaubt 4 von 5 = 80 %; eine der pünktlichen unvollständig: 2 von 5 = 40 % */
    const tage = [0, 0, 1, 3, -5].map((t) => ['L', t, '']), fen = { frueh: -2, spaet: 1, ziel: 90, zufrueh: 'fenster' }; o.termin = [(await r('termintreue', tage, fen)).t['q:0'], (await r('termintreue', tage, Object.assign({}, fen, { zufrueh: 'ok' }))).t['q:0'], (await r('termintreue', tage.map((z, i) => [z[0], z[1], i ? 100 : 50]), fen)).t['q:0']].join(' ');
    /* ein Bearbeiter: 0,8 / 0,2 = 4-mal, × 2 Tage = 8; mit 75 %: 3 × 2 = 6, also 25 % weniger. Zwei Bearbeiter (M/M/2): 0,64 / 0,36 = 1,8-mal */
    x = await r('warteschlange', [['T', 80, 2, 1, 1]], { einheit: 'Tage', weniger: 5 }); o.warten = x.kern; x = await r('warteschlange', [['T', 80, 2, 1, 2]], { einheit: 'Tage', weniger: 5 }); o.zwei = x.kern;
    /* Fenster 2, Lieferzeit 1: Mittel 10, 10, 10, 10, 12, 12, 10, 10, Zielbestand das Doppelte; Bestellungen 10, 10, 10, 10, 18, 10, 6, 10. Varianz 9,75 zu 1,75, Wurzel 2,36 */
    x = await r('peitsche', [10, 10, 10, 10, 14, 10, 10, 10].map((v, i) => [String(i + 1), v]), { stufen: 'Handel', zeit: 1, fenster: 2, einheit: '' }); o.peitsche = x.t['f:1'] + ' ' + x.t['fu:1'];
    /* 100 / 10 = 10 Tage; Lieferung an Tag 15: Lücke 5 Tage; ohne Bestellung bei 12 Tagen Wiederbeschaffung bestellen, bei 9 Tagen versorgt, mit 2 Tagen Sicherheitszeit bestellen */
    const teile = [['A', 100, 10, 50, 15, 20], ['B', 100, 10, '', '', 12], ['C', 100, 10, '', '', 9]]; x = await r('reichweite', teile, { max: 60, puffer: 0 }); o.reicht = x.kern + ' ' + [0, 1, 2].map((i) => x.t['s:' + i]).join(); x = await r('reichweite', teile, { max: 60, puffer: 2 }); o.puffer = [0, 1, 2].map((i) => x.t['s:' + i]).join();
    /* 10 von 12 Fehlern in einem von 12 Feldern: 83 %, erwartet 1; je Feld ein Fehler ist keine Häufung */
    x = await r('fehlerorte', viele(12, (i) => ['K', i < 10 ? 10 : 90, i < 10 ? 90 : 10]), { umriss: 'tuer', geprueft: 100 }); o.haeufung = x.kern + ' ' + x.t.kz; x = await r('fehlerorte', viele(12, (i) => ['K', 15 + (i % 3) * 33, 10 + Math.floor(i / 3) * 25]), { umriss: 'tuer', geprueft: '' }); o.streu = x.kern;
    /* √(2 × 800 × 25 / 1) = 200; Kosten 200; 200 / 800 × 52 = 13 Wochen; bei 400: 50 + 200 = 250, 25 % mehr; 25 % Mehrkosten zwischen 100 und 400. Ab 500 zum Preis 9: 40 + 225 = 265 statt 200 + 800 = 1.000, heute 250 + 800 = 1.050, also 785 mehr */
    const los = { bedarf: 800, bestell: 25, preis: 10, satz: 10, heute: 400, tol: 25, staffel: [], einheitM: 'Stück', einheit: 'Euro' }; x = await r('losgroesse', null, los); o.los = x.kern; x = await r('losgroesse', null, Object.assign({}, los, { staffel: [{ ab: 500, preis: 9 }] })); o.rabatt = x.kern;
    /* Aufgabenpriorität, Stichproben aus dem Handbuch von AIAG und VDA; die Risikoprioritätszahl 120 gibt es bei 10 × 6 × 2 (hoch) und bei 2 × 6 × 10 (niedrig) */
    const AP = [[10, 3, 7, 'hoch'], [9, 4, 3, 'hoch'], [9, 2, 2, 'niedrig'], [8, 3, 3, 'niedrig'], [7, 4, 5, 'mittel'], [10, 6, 2, 'hoch'], [2, 6, 10, 'niedrig'], [5, 9, 1, 'mittel'], [6, 5, 8, 'mittel'], [8, 7, 1, 'mittel'], [3, 8, 5, 'mittel'], [10, 1, 10, 'niedrig'], [1, 10, 10, 'niedrig']]; o.ap = []; for (const [s, a, e, soll] of AP) { x = await r('fehlermoeglichkeiten', [['F', s, a, e, '', '', '']], { bewertung: 'ap' }); if (!x.tip['pv:0'].includes('Priorität vorher: ' + soll)) o.ap.push([s, a, e, soll, x.tip['pv:0']].join(' ')); }
    x = await r('fehlermoeglichkeiten', [['F', 10, 6, 2, 'M', 2, 2]], { bewertung: 'rpz', grenze: 100 }); o.rpz = x.t['zv:0'] + ' ' + x.t['yv:0'];
    return o;
  });
  const hat = (t, ...L) => L.every((x) => String(t).includes(x)), probe = (n, t, ...L) => ok('Rechnen: ' + n, hat(t, ...L), t);
  probe('OEE, größter Verlust und TEEP', R.oee, '80 % × 80 % × 94 % = 60 %', '10 Prozentpunkte', 'bei 75 %', '30 % (TEEP)');
  probe('Kundentakt, Austaktungsgrad, Stückzahl', R.takt, '60 Sekunden', 'A braucht 70', '8 Stück', 'die 2 Plätze', '75 %', '10 s zu viel', '25 s frei'); probe('Plantakt mit Reserve', R.plantakt, 'Plantakt 54 Sekunden');
  probe('Cp und Cpk aus Stichproben', R.cp, 'Cp beträgt 1,06', 'Cpk 0,71'); probe('Pp und Ppk aus Einzelwerten', R.pp, 'Pp beträgt 1,42', 'Ppk 0,95'); probe('einseitige Toleranz: nur Ppk', R.einseitig, 'Ppk beträgt 0,95', '| 1');
  probe('Bestand, Lieferbereitschaft, Bestellpunkt', R.bestand, 'An einem Tag fehlten 2', '88,9 %', 'Bestellpunkt von 8', ' 2'); probe('Sicherheitsbestand aus dem Servicegrad', R.servicegrad, 'Sicherheitsbestand von 5', 'Bestellpunkt von 17');
  probe('ABC und XYZ', R.klassen, '1 Artikel, 80 %', '1 Artikel, 15 %', '1 Artikel, 5 %'); probe('Belegung und Verspätung', R.belegung, '1 (M, +1,0 h)', '70 %', '2 Stunden'); probe('doppelte Belegung und Stand jetzt', R.doppelt, 'M: 1 und 2', 'jetzt');
  probe('Tauschalter, Ausfälle, Ersparnis', R.tausch, 'Tauschalter: 5,0 Jahre', '22 %', '29 %'); probe('ohne Verschleiß kein Tausch', R.zufall, 'Ohne Verschleiß', 'bleibt gleich: 10,0 je 100 Stück und Jahr'); probe('Strecke und Nachbarschaft', R.wege, '0,5 km', '60 %', '30 m je Fahrt', '0,2 km'); probe('leere Rückfahrt', R.leer, '1,0 km');
  probe('Termintreue, zu früh erlaubt, OTIF', R.termin, '60 % 80 % 40 %'); probe('Wartezeit bei einem Bearbeiter', R.warten, '4-mal', '8 Tage', '6 Tage', '25 %'); probe('Wartezeit bei zwei Bearbeitern', R.zwei, '1,8-mal'); probe('Peitscheneffekt', R.peitsche, '2,4 ×', '6 – 18');
  probe('Reichweite und Lücke', R.reicht, 'A ab Tag 10 für 5 Tage', 'Lücke,heute bestellen,versorgt'); probe('Sicherheitszeit', R.puffer, 'Lücke,heute bestellen,heute bestellen'); probe('Häufung von Fehlern', R.haeufung, '12,0 je 100', 'davon 10 im Feld unten links', 'etwa 1;', '83 %'); probe('gleichmäßig verteilt ist Zufall', R.streu, 'Zufall');
  probe('Bestellmenge, Bereich, heutige Menge', R.los, '200 Stück', 'alle 13 Wochen', 'Zwischen 100 und 400', '50 Euro mehr (+25 %)'); probe('Rabattstaffel', R.rabatt, '500 Stück', '9 Euro', '785 Euro mehr'); ok('Rechnen: Aufgabenpriorität nach AIAG und VDA', !R.ap.length, R.ap.join(' | ') || '13 Stichproben'); probe('Risikoprioritätszahl', R.rpz, '120 40');

  /* ------------------------------------------------ Darstellungen */
  const D = await p.evaluate(async () => {
    const out = {}, teil = async (n, f) => { __B.n = 0; __B.bef = []; await f(); out[n] = { n: __B.n, z: __B.bef.length, bef: __B.bef.slice(0, 4) }; }, F = __B.formen, gr = (k) => GS.neueGrafik(k);
    /* Endbild je Schrittplan gleich, jeder Schritt mit Titel und neuen Elementen, keine Meldung im Beispiel */
    await teil('plaene', async () => { for (const k of F) { const bild = async (pl) => { const g = gr(k); g.schrittplan = pl; const sz = await __B.loese(g), m = {}; __B.n++; if (sz.warn.length) __B.bef.push(k + ': ' + sz.warn[0]); const n = sz.steps.map((_, s) => sz.els.filter((e) => e.st === s).length); if (n.some((x) => !x) || sz.steps.some((s) => !s.titel)) __B.bef.push(k + ' ' + pl + ': leerer Schritt ' + n.join('/'));
      GS.endFrame(sz).items.forEach((i) => { if (i.s.op > 0.02) m[i.e.id] = JSON.stringify([i.s.fill || i.e.fill, i.s.stroke || i.e.stroke, i.e.text].concat(['x', 'y', 'w', 'h', 'cx', 'cy', 'r'].map((q) => Math.round((i.s[q] != null ? i.s[q] : i.e[q]) || 0)))); }); return m; }; const P = GS.MODULE[k].plaene.map((x) => x[0]), a = await bild(P[0]); for (const pl of P.slice(1)) { const c = await bild(pl), d = Object.keys(Object.assign({}, a, c)).filter((id) => a[id] !== c[id]); if (d.length) __B.bef.push(k + ' ' + pl + ': ' + d.slice(0, 3).join()); } } });
    await teil('formate', async () => { for (const k of F) for (const f of Object.keys(GS.FORMATE)) { const g = gr(k); g.format = f; __B.pruef(await __B.loese(g), k + ' ' + f, f === 'drittel'); } });
    await teil('designs', async () => { for (const k of F) for (const t of Object.keys(GS.THEMES)) __B.pruef(await __B.loese(gr(k), t), k + ' ' + t); });
    await teil('folie', async () => { for (const k of F) for (const a of ['1-1', '2-1', '1-1-1']) { const g = gr('folie'); g.titel = 'Titel der Folie'; g.untertitel = ''; g.felder.aufteilung = a; g.teile = a.split('-').map((_, i) => Object.assign(gr(k), { feld: i, titel: 'Teil ' + (i + 1) })); __B.pruef(await __B.loese(g), k + ' ' + a); } });
    /* Wahlmöglichkeiten der Formen, die das Beispiel nicht zeigt */
    await teil('wahl', async () => { for (const [k, f] of [['anlageneffektivitaet', { kalender: 720 }], ['taktabstimmung', { reserve: 10 }], ['prozessfaehigkeit', { stich: '' }], ['prozessfaehigkeit', { utg: '', soll: '' }], ['bestandsverlauf', { grad: 98 }], ['bestandsklassen', { vorgehen: 'JIT; Kanban' }], ['belegungsplan', { jetzt: 18 }], ['ausfallrate', { einheit: 'Betriebsstunden' }], ['materialwege', { leer: 'leer' }], ['termintreue', { zufrueh: 'ok' }], ['reichweite', { puffer: 5 }], ['fehlerorte', { umriss: 'platte' }], ['fehlerorte', { umriss: 'gehaeuse' }], ['losgroesse', { staffel: [{ ab: 500, preis: 60 }, { ab: 1000, preis: 58.5 }] }], ['fehlermoeglichkeiten', { bewertung: 'rpz' }]]) for (const fo of ['16:9', '1:1', 'halb', 'zweidrittel']) { const g = gr(k); g.format = fo; Object.assign(g.felder, f); __B.pruef(await __B.loese(g), k + ' ' + JSON.stringify(f).slice(0, 40) + ' ' + fo); }
      const g = gr('peitsche'); g.daten.spalten.push({ k: 'r1', label: 'Werk', typ: 'zahl' }); g.daten.zeilen.forEach((z, i) => z.push(z[1] + (i % 5) * 6)); const sz = await __B.loese(g); __B.pruef(sz, 'peitsche gemessen'); if (!sz.els.some((e) => e.id === 'n:1' && e.text === 'Werk') || sz.els.some((e) => e.id === 'n:2')) __B.bef.push('peitsche: eigene Spalte nicht übernommen'); });
    /* halbe, doppelte, eine, keine Zeile, lange Namen, Lücken, null, negativ */
    let s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647, V = { halb: (Z) => Z.slice(0, Math.ceil(Z.length / 2)), doppelt: (Z, S) => Z.concat(Z.map((r) => r.map((v, i) => (S[i].typ === 'text' && i === 0 ? v + ' b' : v)))), lang: (Z, S) => Z.map((r) => r.map((v, i) => (i === 0 && S[i].typ === 'text' && String(v).length > 4 ? v + ' und weitere Bereiche' : v))), Lücken: (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' && z() < 0.3 ? '' : v))), null: (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' ? 0 : v))), negativ: (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' && typeof v === 'number' && z() < 0.4 ? -v : v))), eine: (Z) => Z.slice(0, 1), leer: () => [] };
    await teil('daten', async () => { for (const k of F) for (const [n, f] of Object.entries(V)) for (const fo of ['16:9', 'halb']) { const g = gr(k); if (!g.daten || !g.daten.zeilen) continue; g.format = fo; g.daten.zeilen = f(g.daten.zeilen, g.daten.spalten); const sz = await __B.loese(g); __B.pruef(sz, k + ' ' + n + ' ' + fo); if (n === 'leer' && !sz.warn.length) __B.bef.push(k + ': leer ohne Meldung'); } });
    out.formen = F.length; return out;
  });
  ok('Fünfzehn Formen in der Gruppe Betrieb und Lieferkette', D.formen === 15, String(D.formen));
  Object.entries({ plaene: 'Schrittpläne: gleiches Endbild, keine leeren Schritte, keine Meldung im Beispiel', formate: 'Formate und Folienanteile', designs: 'alle Designs der Edition', folie: 'Teil einer Folie in halber, zwei Drittel und ein Drittel Breite', wahl: 'Einstellungen außerhalb des Beispiels', daten: 'schwierige Daten: Lücken, null, negativ, lange Namen, halbe und doppelte Zeilenzahl' }).forEach(([k, n]) => ok('Darstellungen, ' + n, !D[k].z, D[k].z ? D[k].z + ' mit Befund: ' + D[k].bef.join(' | ') : D[k].n + ' Darstellungen'));

  /* ------------------------------------------------ Übernahme aus p&c: jedes Beispiel kommt unverändert zurück */
  const pc = await p.evaluate(() => __B.formen.filter((k) => GS.CP.grafikLesen(JSON.parse(JSON.stringify(GS.CP.beispiel(k, 'de'))), 0, { format: 'de', sprache: 'de' }).issues.length)); ok('Übernahme aus p&c: Beispiele ohne Hinweis', !pc.length, pc.join(', '));
  /* PowerPoint einer Auswahl, die alle Zeichenarten enthält */
  const pp = await p.evaluate(async () => { const A = GS.App; A.p.grafiken = ['anlageneffektivitaet', 'belegungsplan', 'materialwege', 'fehlerorte', 'fehlermoeglichkeiten', 'losgroesse'].map((k) => GS.neueGrafik(k)); const alt = A.download; let x = null; A.download = (q) => { x = q; }; try { await GS.Export.pptx({ welche: 'alle', ablauf: 'anim', pstart: 'klick', scale: 1 }); } finally { A.download = alt; } const z = await JSZip.loadAsync(x), n = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)); let nan = 0, formen = 0; for (const f of n) { const t = await z.file(f).async('string'); nan += (t.match(/NaN|undefined|Infinity/g) || []).length; formen += (t.match(/<p:sp>|<p:cxnSp>/g) || []).length; } return { n: n.length, nan, formen }; });
  ok('PowerPoint: sechs Folien ohne unlesbare Zahlen', pp.n >= 6 && !pp.nan && pp.formen > 200, JSON.stringify(pp));

  /* ------------------------------------------------ Englisch */
  const pe = await neu('en'), en = await pe.evaluate(async () => {
    GS.I18N.protokoll = true; GS.I18N.fehlend = new Map(); const deutsch = /[äöüßÄÖÜ„]|\b(und|der|die|das|mit|ohne|nicht|ist|sind|von|je|bei|Tage|Stück|Wert|Bestand)\b/, rest = [];
    for (const k of __B.formen) for (const f of ['16:9', 'halb', 'halb-quer', 'folie']) { let g = GS.neueGrafik(k); if (f === 'folie') { const t = g; g = GS.neueGrafik('folie'); g.titel = 'Slide title'; g.untertitel = ''; g.felder.aufteilung = '1-1-1'; g.teile = [0, 1, 2].map((i) => Object.assign(GS.clone(t), { id: t.id + i, feld: i, titel: 'Part ' + (i + 1) })); } else g.format = f; const sz = await __B.loese(g); __B.pruef(sz, k + ' ' + f); sz.warn.forEach((w) => __B.bef.push(k + ': ' + w)); sz.els.forEach((e) => { const t = (e.t === 'text' ? e.text : '') + ' ' + (e.tip ? JSON.stringify(e.tip) : ''); if (deutsch.test(t)) rest.push(k + ': ' + t.trim().slice(0, 60)); }); }
    return { bef: __B.bef, rest: Array.from(new Set(rest)), fehlend: Array.from(GS.I18N.fehlend.keys()).map((x) => x.split('\u0001').slice(1).join(': ')) };
  });
  ok('Englisch: Beispiele ohne Überlauf, ohne deutsche Reste, ohne fehlende Übersetzung', !en.bef.length && !en.rest.length && !en.fehlend.length, en.bef.concat(en.rest, en.fehlend).slice(0, 5).join(' | '));
  ok('Keine Laufzeitfehler', !err.length, Array.from(new Set(err)).slice(0, 3).join(' | '));
  await b.close(); console.log(fehler ? fehler + ' Fehler' : 'alles in Ordnung'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
