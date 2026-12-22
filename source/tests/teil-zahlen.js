// vizfoo · Teilprüfung Zahlen und Lücken
// Prüft die gebaute Datei: Schreibweisen von Zahlen je Sprache (GS.zahlLesen, GS.num, GS.isNum), Dezimalzeichen einer Spalte
// (GS.zahlFormat), fehlende Werte (GS.fehlt) und den Umgang der Datentabelle mit Lücken (B.zeilen({ pflicht })).
// Aufruf: node tests/teil-zahlen.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

/* Schreibweise, deutsch gelesen, englisch gelesen (null = keine Zahl) */
const TABELLE = [
  ['0', 0, 0], ['12', 12, 12], ['-3', -3, -3], ['−3', -3, -3], ['–3', -3, -3], ['+7', 7, 7], ['.5', 0.5, 0.5], [',5', 0.5, 0.5],
  ['0.125', 0.125, 0.125], ['0,125', 0.125, 0.125], ['0.500', 0.5, 0.5], ['-0.125', -0.125, -0.125], ['0,5', 0.5, 0.5], ['1.5', 1.5, 1.5], ['1,5', 1.5, 1.5], ['+1,5', 1.5, 1.5],
  ['1.234', 1234, 1.234], ['1,234', 1.234, 1234], ['+5.000', 5000, 5], ['+1,500', 1.5, 1500], ['1234.567', 1234.567, 1234.567], ['1234,567', 1234.567, 1234.567],
  ['1.234,5', 1234.5, 1234.5], ['1,234.5', 1234.5, 1234.5], ['1.234.567', 1234567, 1234567], ['1,234,567', 1234567, 1234567], ['1.234.567,89', 1234567.89, 1234567.89], ['1 234 567,8', 1234567.8, 1234567.8],
  ["1'234", 1234, 1234], ['1’234.50', 1234.5, 1234.5], ['1\u202f234', 1234, 1234], ['1\u00a0234,5', 1234.5, 1234.5],
  ['(1.234,5)', -1234.5, -1234.5], ['(12)', -12, -12], ['12,5 %', 12.5, 12.5], ['12.5%', 12.5, 12.5], ['€ 12,50', 12.5, 12.5], ['12,50 €', 12.5, 12.5], ['$1,250.50', 1250.5, 1250.5], ['USD 1,200.00', 1200, 1200], ['1.200,00 EUR', 1200, 1200],
  ['1e6', 1e6, 1e6], ['1,5E+03', 1500, 1500], ['2.5e-3', 0.0025, 0.0025], ['3,2 Mio.', 3.2, 3.2], ['18 min', 18, 18], ['12 m2', 12, 12],
  ['12.03.2024', null, null], ['2024-03-12', null, null], ['12/03/2024', null, null], ['12:30', null, null], ['12.03.', null, null], ['1.23.456', null, null], ['1,23,4', null, null], ['10-20', null, null],
  ['', null, null], ['   ', null, null], ['n/a', null, null], ['k. A.', null, null], ['-', null, null], ['–', null, null], ['#NV', null, null], ['abc', null, null], ['Q1 2026', null, null], [null, null, null], [undefined, null, null]
];

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(20000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teilprüfung Zahlen und Lücken: ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });

  // 1 Tabelle der Schreibweisen
  const falsch = await p.evaluate((tab) => {
    const f = [], gleich = (a, b) => (a === null ? b === null : b !== null && Math.abs(a - b) < 1e-9);
    if (typeof GS.zahlLesen !== 'function') return ['GS.zahlLesen fehlt'];
    ['de', 'en'].forEach((l, i) => { GS.inhaltFest(l); tab.forEach((z) => { const s = z[0], soll = z[1 + i], ist = GS.zahlLesen(s); if (!gleich(soll, ist)) f.push(l + ' ' + JSON.stringify(s) + ' → ' + ist + ' statt ' + soll); if (Math.abs(GS.num(s) - (soll || 0)) > 1e-9) f.push(l + ' num ' + JSON.stringify(s) + ' → ' + GS.num(s)); }); });
    GS.inhaltFest(null); return f;
  }, TABELLE.map((z) => z.map((v) => (v === undefined ? null : v))));
  ok('Schreibweisen von Zahlen', !falsch.length, falsch.length ? falsch.slice(0, 12).join(' | ') + (falsch.length > 12 ? ' … ' + falsch.length : '') : TABELLE.length + ' Schreibweisen, deutsch und englisch');

  // 2 Gültigkeit: Einheiten und Datumsangaben sind keine reine Zahl, Vorzeichen, Währung und Klammern schon
  const gueltig = await p.evaluate(() => {
    GS.inhaltFest('de'); const f = [];
    ['12', '1.234,5', '+5.000', '12,5 %', '(1.234)', "1'234", '€ 5', '1e6', 0, -3.5].forEach((v) => { if (!GS.isNum(v)) f.push('abgelehnt: ' + v); });
    ['12.03.2024', '18 min', 'Q1', '', null, '2024-03-12', '12:30', 'n/a', NaN].forEach((v) => { if (GS.isNum(v)) f.push('zugelassen: ' + v); });
    GS.inhaltFest(null); return f;
  });
  ok('Gültige Zahlen', !gueltig.length, gueltig.join(' | '));

  // 3 Dezimalzeichen einer Spalte: ein eindeutiger Wert klärt die mehrdeutigen
  const format = await p.evaluate(() => {
    if (!GS.zahlFormat) return ['GS.zahlFormat fehlt'];
    const f = [], t = (l, werte, soll) => { GS.inhaltFest(l); const fm = GS.zahlFormat(werte), ist = werte.map((w) => GS.zahlLesen(w, fm)); if (JSON.stringify(ist) !== JSON.stringify(soll)) f.push(l + ' ' + werte.join(' ; ') + ' → ' + ist.join(' ; ')); };
    t('de', ['0.125', '1.250', '2.500'], [0.125, 1.25, 2.5]); t('de', ['1.5', '1.250'], [1.5, 1.25]); t('de', ['1,234.5', '1,250'], [1234.5, 1250]);
    t('de', ['1.250', '2.500'], [1250, 2500]); t('en', ['1,5', '1.250'], [1.5, 1250]); t('en', ['1,250', '2,500'], [1250, 2500]); t('de', ['0,5', '1.250'], [0.5, 1250]);
    t('de', ['0.5', '0,5', '1.250'], [0.5, 0.5, 1250]);
    GS.inhaltFest(null); return f;
  });
  ok('Dezimalzeichen je Spalte', !format.length, format.join(' | '));

  // 4 Fehlende Werte
  const fehlt = await p.evaluate(() => {
    if (!GS.fehlt) return ['GS.fehlt fehlt'];
    const f = []; ['', ' ', null, undefined, '-', '–', 'n/a', 'NA', 'N/A', 'k. A.', 'k.A.', '#NV', '#N/A', 'null', NaN].forEach((v) => { if (!GS.fehlt(v)) f.push('nicht erkannt: ' + v); });
    [0, '0', '0,0', -1, 'Nord', '-3'].forEach((v) => { if (GS.fehlt(v)) f.push('zu Unrecht: ' + v); }); return f;
  });
  ok('Fehlende Werte erkannt', !fehlt.length, fehlt.join(' | '));

  // 5 Pflichtspalten: Zeilen ohne Wert fallen weg und werden gemeldet, nie als 0 gezeichnet
  const pflicht = await p.evaluate(async () => {
    const f = [], g = GS.neueGrafik('balken'); g.daten.zeilen = [['A', 3], ['B', ''], ['C', 0], ['D', 'n/a']];
    const sz = await GS.resolve(g, { theme: GS.App.p.meta.gestaltung, projekt: GS.App.p }), ids = sz.els.map((e) => e.id).filter((x) => /^bar:/.test(x));
    if (ids.join() !== 'bar:A,bar:C') f.push('Balken: ' + ids.join());
    if (!(sz.warn || []).some((w) => /2/.test(typeof w === 'string' ? w : w.msg || w.text || JSON.stringify(w)))) f.push('keine Meldung: ' + JSON.stringify(sz.warn));
    return f;
  });
  ok('Zeilen ohne Wert ausgelassen und gemeldet', !pflicht.length, pflicht.join(' | '));

  // 8 Übernahme von KI-Antworten: gleiche Lesart wie beim Einfügen (eigener Leser mit Einheiten in 14-szene-frei.js)
  const ki = await p.evaluate(async () => {
    const f = [], S = GS.SZENE; const t = (v, fmt, soll) => { const z = S.zahlLesen(v, fmt), ist = z ? z.n : null; if (ist !== soll) f.push(v + ' (' + fmt + ') → ' + ist + ' statt ' + soll); };
    [['0.125', 'de', 0.125], ['0,125', 'en', 0.125], ['0.500 Mio.', 'de', 0.5], ['1.250', 'de', 1250], ['1.250', 'en', 1.25], ['1,250', 'en', 1250], ['1.234.567', 'en', 1234567], ['12.03.2024', 'de', null], ['12.03.2024', 'en', null], ['1,23,4', 'en', null], ['-0.125', 'de', -0.125], ['(1.234,5)', 'de', -1234.5]].forEach((x) => t(...x));
    if (S.mehrdeutig('0.125') || !S.mehrdeutig('1.250')) f.push('mehrdeutig'); if (S.zahlFormat(['0.125', '1.250']) !== 'en') f.push('Schreibweise ' + S.zahlFormat(['0.125', '1.250']));
    const r = await vizfoo.aufruf('vizfoo_schreiben', { grafiken: [{ modul: 'balken', titel: 'Der Osten liegt hinten', quelle: 'q', daten: { spalten: [{ k: 'kategorie', label: 'R', typ: 'text' }, { k: 'wert', label: 'W', typ: 'zahl' }], zeilen: [['Ost', '0.125'], ['West', '1.250'], ['Nord', '']] } }] });
    const g = GS.App.p.grafiken[GS.App.p.grafiken.length - 1]; if (JSON.stringify(g.daten.zeilen) !== '[["Ost",0.125],["West",1.25],["Nord",""]]') f.push(JSON.stringify(g.daten.zeilen) + JSON.stringify(r).slice(0, 300)); return f;
  });
  ok('KI-Antworten: Zahlen wie beim Einfügen gelesen', !ki.length, ki.join(' | '));

  // 7 Nachkommastellen: kleine Werte behalten ihre Aussage, große bleiben kurz
  const dec = await p.evaluate(() => [[[1, 2], 0], [[1.5, 20.25], 1], [[0.125, 0.25, 0.5], 3], [[0.3, 0.5], 1], [[1.25, 2.5], 2], [[1 / 3, 0.5], 2], [[7 / 3, 2], 1], [[0.00123456], 4], [[1234.56], 1]].filter(([v, s]) => GS.decFor(v) !== s).map(([v, s]) => v.join('/') + ' → ' + GS.decFor(v) + ' statt ' + s));
  ok('Nachkommastellen nach Größe der Werte', !dec.length, dec.join(' | '));
  const vor = await p.evaluate(async () => { const g = GS.neueGrafik('balken'), t = GS.Buehne.erkennen('Region\tQ1 2026\tQ2 2026\tQ3 2026\nA\t0.125\t0.250\t0.500\nB\t0.300\t\t0.275\nC\t1.250\t1.100\t0.900'); return (await GS.Buehne.formen(GS.Buehne.ohneBeispieltexte(g), t, 6)).map((x) => x.k); });
  ok('Formvorschlag trotz Lücke: Säulen und Linie dabei', vor.includes('saeulen') && vor.includes('linie'), vor.join());

  // 6 Alternativtext nennt Lücken
  const alt = await p.evaluate(() => { const g = GS.neueGrafik('saeulen'); g.daten.zeilen = [['Q1', '', 131]]; return GS.altText(g); });
  ok('Alternativtext nennt fehlende Werte', /Kritisch keine Angabe, Hoch 131/.test(alt), alt.slice(-80));

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const schlecht = erg.filter((e) => !e.ok).length; console.log(schlecht ? schlecht + ' Fehler' : 'Alle ' + erg.length + ' bestanden'); process.exit(schlecht ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
