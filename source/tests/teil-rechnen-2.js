// vizfoo · Teilprüfung Rechnen 2: Schaubilder, Erklärung, Lage, Strategie, Analyse, Steuerung und Vorlagen (11 bis 13, 15 bis 19)
// Prüft die gebaute Datei mit kleinen, von Hand gerechneten Fällen und jede Form mit Datentabelle auf Lücken: Eine leere Zelle
// darf nie wie 0 aussehen, ohne dass eine Meldung erscheint. Dazu: kein unausgefüllter Platzhalter, kein NaN in gezeichneten Texten.
// Aufruf: node tests/teil-rechnen-2.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const SRC = path.join(__dirname, '..', 'src');
/* Formen dieser Prüfung: alle aus 11 bis 13 und 15 bis 19 */
const FORMEN = [].concat(...fs.readdirSync(SRC).filter((f) => /^1[1-35-9][a-z]?-m-.*\.js$/.test(f)).sort().map((f) => Array.from(fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/^\s*key: '([a-z0-9]+)', *gruppe/gm)).map((m) => m[1])));
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

/* Ausnahmen der Lückenprüfung: Hier heißt eine leere Zelle fachlich etwas anderes als „Wert fehlt“ */
const AUSNAHMEN = {
  'businesscase.investition': 'Leer heißt: in diesem Jahr keine Investition. Die meisten Jahre eines Business Case haben keine.',
  'dsm.*': 'Leer heißt: keine Abhängigkeit. So wird eine Abhängigkeitsmatrix notiert, auch im Beispiel.',
  'spannen.fuehrung': 'Keine Angabe ist erlaubt, wie bei Spanne und Anteil derselben Zeile; gezeichnet wird dann kein Rahmen, der Hinweis nennt keine Zahl.',
  'fieberkurve.puffertage': 'Optionale Spalte laut Beschriftung.'
};

/* Ausnahmen der Prüfung auf negative Werte */
const NEGATIV = {
  'rangliste.wert': 'Negative Werte stehen mit Vorzeichen in der Liste; hier fällt die Zeile nur aus den ersten acht.',
  'rangverlauf.*': 'Gezeichnet wird der Rang: Ein negativer Wert ist wie 0 der kleinste. Der Hinweis nennt den Wert mit Vorzeichen.'
};

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(60000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teilprüfung Rechnen 2: ' + DATEI + ', ' + FORMEN.length + ' Formen');
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });

  await p.evaluate(() => {
    GS.inhaltFest('de');
    const R = window.__R = {};
    R.szene = (g) => GS.resolve(g, { theme: GS.App.p.meta.gestaltung, projekt: GS.App.p });
    /* Form mit eigenen Zeilen und Feldern; reihen ersetzt die Zahlenspalten bei freien Tabellen */
    R.bau = async (key, o) => {
      const g = GS.neueGrafik(key); o = o || {}; Object.assign(g.felder, o.felder || {});
      if (o.reihen) g.daten.spalten = [g.daten.spalten[0]].concat(o.reihen.map((n) => ({ k: n.toLowerCase(), label: n, typ: 'zahl' })));
      if (o.zeilen) g.daten.zeilen = o.zeilen;
      const sz = await R.szene(g), el = (id) => sz.els.find((e) => e.id === id) || null;
      return { sz, el, t: (id) => (el(id) ? el(id).text : null), texte: sz.els.filter((e) => e.t === 'text').map((e) => e.text), warn: (sz.warn || []).map((w) => (typeof w === 'string' ? w : w.msg || w.text || JSON.stringify(w))) };
    };
    /* Sammler: gleich(Was, ist, soll) mit Toleranz bei Zahlen */
    R.lauf = async (f) => { const s = []; const gleich = (was, ist, soll) => { const g = typeof soll === 'number' ? typeof ist === 'number' && Math.abs(ist - soll) < 0.006 : JSON.stringify(ist) === JSON.stringify(soll); if (!g) s.push(was + ': ' + JSON.stringify(ist) + ' statt ' + JSON.stringify(soll)); }; const wahr = (was, v, info) => { if (!v) s.push(was + (info != null ? ': ' + JSON.stringify(info) : '')); }; try { await f(R, gleich, wahr); } catch (e) { s.push('Abbruch: ' + e.message); } return s; };
  });
  const probe = async (name, f, info) => { const s = await p.evaluate('window.__R.lauf(' + f.toString() + ')'); ok(name, !s.length, s.length ? s.slice(0, 6).join(' | ') : info); };

  /* ================================================================ Rechenproben */
  await probe('Konfidenzintervall: Gesamt aus den Standardfehlern', async (R, gleich, wahr) => {
    /* halbe Breite je 10, Gewicht je 1/4: Wurzel aus 4 · (0,25 · 10)² = 5 */
    let x = await R.bau('konfidenz', { felder: { referenz: '', einheit: '', dec: 0 }, zeilen: [['A', 50, 40, 60, 100], ['B', 50, 40, 60, 100], ['C', 50, 40, 60, 100], ['D', 50, 40, 60, 100]] });
    gleich('viermal 50', x.t('g:v'), '50  (45 bis 55)');
    gleich('„Gesamt“ in einer Zeile', x.el('g:t').lines, ['Gesamt']);
    /* Gewichte 0,75 und 0,25; Mittel 12; halbe Breite Wurzel(0,75²·4² + 0,25²·8²) = Wurzel(9 + 4) = 3,61 */
    x = await R.bau('konfidenz', { felder: { referenz: '', einheit: '', dec: 1 }, zeilen: [['A', 10, 6, 14, 300], ['B', 18, 10, 26, 100]] });
    gleich('ungleiche Gruppen', x.t('g:v'), '12,0  (8,4 bis 15,6)');
    /* ohne Stichprobe gewichtet niemand: die Gruppe zählt nicht zum Gesamtwert, und es gibt eine Meldung */
    x = await R.bau('konfidenz', { felder: { referenz: '', einheit: '', dec: 0 }, zeilen: [['A', 50, 40, 60, 100], ['B', 90, 80, 100, ''], ['C', 50, 40, 60, 100]] });
    gleich('ohne Stichprobe', x.t('g:v'), '50  (43 bis 57)'); wahr('Meldung ohne Stichprobe', x.warn.length === 1, x.warn);
    gleich('Stichprobe nicht erfunden', x.t('t:1:n'), '–');
  }, 'viermal 50 [40; 60] ergibt 45 bis 55');

  await probe('Regelkarte: Sigma aus der mittleren gleitenden Spannweite', async (R, gleich, wahr) => {
    const z = (v) => v.map((x, i) => ['T' + (i + 1), x]), F = { basis: '', mittel: '', sigma: '', dec: 2, einheit: '' };
    /* Spannweiten 2, 1, 3, 2, 2: Mittel 2; Sigma 2 / 1,128 = 1,773; Mittel der Werte 11,5; Grenzen 11,5 ± 5,319 */
    let x = await R.bau('kontrollkarte', { felder: F, zeilen: z([10, 12, 11, 14, 12, 10]) });
    gleich('obere Grenze', x.t('ucl:t'), 'obere Grenze 16,82'); gleich('Mittel', x.t('mu:t'), 'Mittel 11,50');
    x = await R.bau('kontrollkarte', { felder: F, zeilen: z([10, 11, 9, 10, 1000, 10, 11, 9, 10, 10]) });
    gleich('Ausreißer 1.000', x.t('leg:a:t'), '1 außerhalb'); wahr('Ausreißer markiert', !!x.el('a:4') && !x.el('a:0'));
    x = await R.bau('kontrollkarte', { felder: F, zeilen: z([0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1]) });
    gleich('konstant: nichts außerhalb', x.t('leg:a:t'), '0 außerhalb'); wahr('konstant: keine erfundene Grenze', !x.texte.some((t) => /3,1|−2,9/.test(t)), x.texte.filter((t) => /Grenze|Mittel/.test(t)));
    /* Grenzen aus einer konstanten Basis: Mittel 5, Sigma 0, der abweichende Wert liegt außerhalb */
    x = await R.bau('kontrollkarte', { felder: Object.assign({}, F, { basis: 5 }), zeilen: z([5, 5, 5, 5, 5, 6]) }); gleich('Abweichung von konstanter Basis', x.t('leg:a:t'), '1 außerhalb');
    /* eigenes Mittel und Sigma gelten weiter: 10 + 3 · 2 */
    x = await R.bau('kontrollkarte', { felder: Object.assign({}, F, { mittel: 10, sigma: 2 }), zeilen: z([10, 12, 11, 14, 17, 10]) }); gleich('eigenes Sigma', x.t('ucl:t'), 'obere Grenze 16,00'); gleich('eigenes Sigma, außerhalb', x.t('leg:a:t'), '1 außerhalb');
    /* Beispiel: Spannweiten der ersten 20 Werte 99 / 19 = 5,21; Sigma 4,62; Mittel 44,1; Grenze 57,96. Die letzte Woche (58) liegt lesbar darüber */
    x = await R.bau('kontrollkarte'); gleich('Beispiel', [x.t('ucl:t'), x.t('leg:a:t')], ['obere Grenze 57,96', '2 außerhalb']);
  }, 'Grenzen 11,5 ± 5,32; Ausreißer 1.000 liegt außerhalb; konstante Werte ohne erfundene Streuung');

  await probe('Business Case: Amortisation', async (R, gleich, wahr) => {
    const F = { einheit: 'Mio.', dec: 1, zins: 0 }, am = (x) => x.texte.filter((t) => /Amortisation|Jahr negativ/.test(t));
    /* Saldo −10, 2, −3, 2: dauerhaft ausgeglichen erst im vierten Jahr, nach 3 + 3/5 Jahren */
    let x = await R.bau('businesscase', { felder: F, zeilen: [['1', 10, 0, 0], ['2', 0, 0, 12], ['3', 5, 0, 0], ['4', 0, 0, 5]] }); gleich('letzter Wechsel', am(x), ['Amortisation nach 3,6 Jahren']);
    /* Saldo 0, −10, −13 */
    x = await R.bau('businesscase', { felder: F, zeilen: [['1', 0, 0, 0], ['2', 10, 0, 0], ['3', 0, 5, 2]] }); gleich('Endsaldo negativ', am(x), ['Keine Amortisation im Zeitraum']); gleich('Endsaldo', x.t('cum:t'), 'Saldo −13,0 Mio.');
    x = await R.bau('businesscase', { felder: F, zeilen: [['1', 2, 0, 5], ['2', 0, 1, 5]] }); gleich('nie negativ', am(x), ['Der Saldo ist in keinem Jahr negativ']);
    /* Beschriftung bleibt im Bild und vor den Kennzahlen, auch wenn der Zeitpunkt ganz rechts liegt */
    for (const kennzahlen of [true, false]) { x = await R.bau('businesscase', { felder: Object.assign({}, F, { kennzahlen }), zeilen: [['1', 10, 0, 0], ['2', 0, 0, 1], ['3', 0, 0, 1], ['4', 0, 0, 9]] }); const e = x.el('be:t'), k = x.el('kz:f'); wahr('Beschriftung im Bild, Kennzahlen ' + kennzahlen, e && e.x >= 0 && e.x + e.lw <= (k ? k.x : x.sz.W), e && [e.x, e.lw, k && k.x]); }
  }, '3,6 Jahre nach dem letzten Wechsel; Endsaldo −13 ergibt keine Amortisation');

  await probe('Entscheidungsbaum: Wahrscheinlichkeiten ergeben 100 %', async (R, gleich, wahr) => {
    const kn = (p1, p2) => ({ einheit: '', ziel: 'min', knoten: [{ id: 'e', text: 'E', art: 'entscheidung' }, { id: 'a', eltern: 'e', text: 'A', art: 'zufall' }, { id: 'b', eltern: 'e', text: 'B', art: 'ergebnis', wert: 6 }, { id: 'a1', eltern: 'a', text: 'A1', art: 'ergebnis', p: p1, wert: 20 }, { id: 'a2', eltern: 'a', text: 'A2', art: 'ergebnis', p: p2, wert: 0 }] });
    const best = (x) => ['a', 'b'].filter((k) => { const e = x.el('ast:' + k); return e.zv && Object.keys(e.zv).length; });
    /* 50 % · 20 = 10 gegen 6: B; mit 25 % und 25 % ergäbe die Rechnung 5 und damit fälschlich A */
    let x = await R.bau('entscheidungsbaum', { felder: kn(50, 50) }); gleich('Erwartungswert', x.t('kn:a:ev'), 'EW 10,0'); gleich('Empfehlung', best(x), ['b']); gleich('keine Meldung', x.warn, []);
    x = await R.bau('entscheidungsbaum', { felder: kn(25, 25) }); wahr('Meldung bei 50 %', x.warn.length === 1 && /50 %/.test(x.warn[0]), x.warn); gleich('keine Empfehlung', best(x), []); wahr('kein Erwartungswert', !/\d/.test(x.t('kn:a:ev')), x.t('kn:a:ev'));
    x = await R.bau('entscheidungsbaum', { felder: kn(50, '') }); wahr('fehlende Wahrscheinlichkeit gemeldet', x.warn.length === 1, x.warn); gleich('fehlend: keine Empfehlung', best(x), []);
    /* Anteile und kleine Prozentwerte: 0,5 + 0,5 sind 100 %, 1 + 99 auch */
    x = await R.bau('entscheidungsbaum', { felder: kn(0.5, 0.5) }); gleich('Anteile', x.t('kn:a:ev'), 'EW 10,0');
    x = await R.bau('entscheidungsbaum', { felder: kn(1, 99) }); gleich('1 % und 99 %', x.t('kn:a:ev'), 'EW 0,2'); gleich('1 % und 99 %: Meldung', x.warn, []);
    x = await R.bau('entscheidungsbaum', { felder: kn(33.3, 66.7) }); gleich('gerundete Prozente', x.warn, []);
  }, 'Summe 50 % ergibt eine Meldung und keine Empfehlung');

  await probe('Ereignisbaum: Versagen ist immer in Prozent', async (R, gleich, wahr) => {
    const F = (a, b) => ({ ausloeser: 'A', haeufigkeit: 20, ausgaenge: '', barrieren: [{ text: 'B1', versagen: a }, { text: 'B2', versagen: b }] });
    /* 20 je Jahr · 1 % · 0,5 % = 0,001 je Jahr, also alle 1.000 Jahre */
    let x = await R.bau('ereignisbaum', { felder: F(1, 0.5) }); gleich('B1', [x.t('eb:0:0:ot'), x.t('eb:0:0:ut')], ['wirkt 99 %', 'versagt 1 %']); gleich('B2', x.t('eb:1:0:ut'), 'versagt 0,5 %'); gleich('Schaden', x.t('aus:3:f'), 'alle 1.000 Jahre'); gleich('keine Meldung', x.warn, []);
    x = await R.bau('ereignisbaum', { felder: F('1 %', 20) }); gleich('Text mit Prozentzeichen', x.t('eb:0:0:ut'), 'versagt 1 %');
    /* mehr als 100 % oder weniger als 0 % gibt es nicht: Meldung, gerechnet wird mit 100 und 0 */
    x = await R.bau('ereignisbaum', { felder: F(150, -5) }); gleich('begrenzt', [x.t('eb:0:0:ut'), x.t('eb:1:0:ut')], ['versagt 100 %', 'versagt 0 %']); wahr('Meldung', x.warn.length === 1 && /B1, B2/.test(x.warn[0]) && /0 bis 100/.test(x.warn[0]), x.warn);
    /* 0,05 und 0,2 sind in älteren Projekten Anteile gewesen: Hinweis, gerechnet wird in Prozent */
    x = await R.bau('ereignisbaum', { felder: F(0.05, 0.2) }); wahr('Hinweis bei Anteilen', x.warn.length === 1 && /5 statt 0,05/.test(x.warn[0]), x.warn);
    /* Beispiel: 4 · 5 % · 20 % = 0,04 je Jahr, alle 25 Jahre */
    x = await R.bau('ereignisbaum'); gleich('Beispiel', x.t('aus:3:f'), 'alle 25 Jahre');
  }, '20 je Jahr mit 1 % und 0,5 % ergibt einen Schaden in 1.000 Jahren');

  await probe('Rechenweg: Punkt vor Strich', async (R, gleich, wahr) => {
    const F = (l, dec) => ({ ergebnis: 'E', ergebnisEinheit: '', dec: dec == null ? 0 : dec, terme: l.map((t, i) => (i ? { name: 't' + i, op: t[0], wert: t[1] } : { name: 't0', wert: t })) }), e = async (l, dec) => { const x = await R.bau('rechenweg', { felder: F(l, dec) }); return x; };
    let x = await e([20, ['+', 3], ['×', 4]]); gleich('20 + 3 × 4', x.t('erg:v'), '32'); gleich('Zählwert', x.el('erg:v').zahl.wert, 32); gleich('keine Meldung', x.warn, []);
    x = await e([100, ['−', 6], ['÷', 2], ['×', 5]]); gleich('100 − 6 ÷ 2 × 5', x.t('erg:v'), '85');
    x = await e([2, ['×', 3], ['+', 4], ['×', 5], ['−', 1]]); gleich('2 × 3 + 4 × 5 − 1', x.t('erg:v'), '25');
    /* ein Faktor darf auf der Folie nicht als 0 stehen */
    x = await e([0.004, ['×', 1000000]]); gleich('kleiner Faktor', [x.t('term:0:v'), x.t('term:1:v'), x.t('erg:v')], ['0,004', '1.000.000', '4.000']);
    x = await e([0.15, ['×', 1.6]], 1); gleich('Zahlen wie bisher', [x.t('term:0:v'), x.t('term:1:v')], ['0,15', '1,6']); x = await e([1 / 3, ['×', 3]]); gleich('unendlicher Bruch', x.t('term:0:v'), '0,33');
    x = await e([0.002, ['×', 5]], 1); gleich('kleines Ergebnis ist nicht 0,0', x.t('erg:v'), '0,01');
    /* 1,2 − 1 − 0,2 ist null; der Rest der Gleitkommarechnung (−5,6 · 10⁻¹⁷) gehört nicht auf die Folie */
    for (const l of [[1.2, ['−', 1], ['−', 0.2]], [0.3, ['−', 0.1], ['×', 3]], [100.1, ['−', 100], ['−', 0.1]]]) { x = await e(l, 1); gleich('null ohne Rest: ' + l.join(' '), x.t('erg:v'), '0,0'); }
    x = await e([100, ['÷', 0]]); gleich('Division durch null', x.t('erg:v'), '–'); wahr('Meldung', x.warn.length === 1 && /null/.test(x.warn[0]), x.warn);
  }, '20 + 3 × 4 = 32');

  await probe('Risikoappetit: Untergrenzen', async (R, gleich, wahr) => {
    const w = async (z) => { const x = await R.bau('risikoappetit', { zeilen: z }); return { x, w: z.map((_, i) => x.t('s:' + i + ':t')) }; };
    /* höher ist besser, wenn der Appetit über der Kapazität liegt: 85 unterschreitet die Grenze 100, 150 liegt im Appetit */
    let r = await w([['LCR', '%', 140, 120, 100, 135, 85], ['LCR', '%', 140, 120, 100, '', 110], ['LCR', '%', 140, 120, 100, '', 130], ['LCR', '%', 140, 120, 100, '', 150]]);
    gleich('Einordnung', r.w, ['unter Kapazität', 'unter Toleranz', 'unter Appetit', 'im Appetit']); gleich('keine Meldung', r.x.warn, []);
    const z = (i, q) => r.x.el('z:' + i + ':' + q), a = (i) => r.x.el('a:' + i).pts[0][0]; wahr('Zeichen liegt unter der Kapazität', a(0) < r.x.el('z:0:k').x1, [a(0), r.x.el('z:0:k').x1]); wahr('Zeichen liegt in der Zone Appetit', a(3) >= z(3, 0).x && a(3) <= z(3, 0).x + z(3, 0).w, [a(3), z(3, 0).x, z(3, 0).w]); wahr('Zonen ohne negative Breite', [0, 1, 2].every((q) => z(0, q).w > 0));
    r = await w([['Verfügbarkeit', '%', 99.9, 99.5, 99, '', 99.7]]); gleich('Verfügbarkeit', r.w, ['unter Appetit']);
    /* 99,99 und 99,95 stehen nicht beide als 100,0 da */
    r = await w([['V', '', 99.99, 99.95, 99.9, '', 99.97]]); gleich('Nachkommastellen', ['z:0:at', 'z:0:tt', 'z:0:kt', 'a:0:t'].map((k) => r.x.t(k)), ['99,99', '99,95', '99,90', '99,97']);
    /* negative Obergrenzen: alles bleibt im Bild */
    r = await w([['N', '', -10, -5, 0, '', -3]]); gleich('negative Obergrenze', r.w, ['über Toleranz']); { const q = r.x.el('a:0').pts[0][0], z0 = r.x.el('z:0:0'), k = r.x.el('k:0'); wahr('Raute und Zonen im Bild', q > k.x + k.w && z0.x > k.x + k.w && z0.w > 0, [q, z0.x, z0.w, k.x + k.w]); }
    /* Obergrenzen wie bisher */
    r = await w([['A', '', 4, 6, 10, '', 3], ['A', '', 4, 6, 10, '', 5], ['A', '', 4, 6, 10, '', 7], ['A', '', 4, 6, 10, '', 11]]); gleich('Obergrenzen', r.w, ['im Appetit', 'über Appetit', 'über Toleranz', 'über Kapazität']);
    /* widersprüchliche Reihenfolge */
    r = await w([['X', '', 5, 9, 7, '', 6], ['Y', '', 4, 6, 10, '', 5]]); wahr('Meldung bei gemischter Reihenfolge', r.x.warn.length === 1 && /X/.test(r.x.warn[0]) && !/Y/.test(r.x.warn[0]), r.x.warn); gleich('ohne Einordnung', r.w, ['–', 'über Appetit']);
  }, 'LCR 85 bei Grenze 100 ist „unter Kapazität“');

  await probe('Kipppunkt: Puffer bei Basiswert 0', async (R, gleich, wahr) => {
    /* Spanne −10 bis 10, Kipppunkt 1: 1/20 = 5 % der Spanne, also knapp */
    let x = await R.bau('kipppunkt', { zeilen: [['Wachstum', '', -10, 0, 10, 1]] });
    gleich('Urteil', x.t('r:0:ut'), 'knapp'); gleich('Puffer', x.t('r:0:up'), 'Puffer 5,0 % der Spanne'); wahr('Kernsatz', /5,0 % der Spanne/.test(x.t('kern:t') || x.texte.join(' ')), x.texte);
    /* Basiswert 4, Kipppunkt 4,5: 12,5 % */
    x = await R.bau('kipppunkt', { zeilen: [['Preis', '', 2, 4, 12, 4.5]] }); gleich('Puffer am Basiswert', x.t('r:0:up'), 'Puffer 13 %');
  }, '5 % der Spanne gilt als knapp, kein Platzhalter {p}');

  await probe('Kohorten: gewichtetes Mittel', async (R, gleich, wahr) => {
    const sp = ['groesse', 'Q0', 'Q1'];
    /* (100 · 50 + 300 · 70) / 400 = 65 */
    let x = await R.bau('kohorte', { reihen: sp, felder: { hebe: '', anteil: false, dec: 0 }, zeilen: [['A', 100, 50, 40], ['B', 300, 70, '']] });
    gleich('gewichtet', [x.t('m:0'), x.t('m:1')], ['65', '40']); gleich('Beschriftung', x.t('m:t'), 'Gewichtetes Mittel');
    /* als Anteil: 200 von 400 = 50 %; ungewichtet wären es 60 */
    x = await R.bau('kohorte', { reihen: sp, felder: { hebe: '', anteil: true, dec: 0 }, zeilen: [['A', 100, 80, 40], ['B', 300, 120, 30]] }); gleich('Anteile', x.t('m:0'), '50');
    x = await R.bau('kohorte', { reihen: sp, felder: { hebe: '', anteil: false, dec: 0 }, zeilen: [['A', '', 50, 40], ['B', '', 70, 60]] }); gleich('ohne Größen', [x.t('m:0'), x.t('m:t')], ['60', 'Durchschnitt']);
  }, '100 mit 50 und 300 mit 70 ergibt 65');

  await probe('Lorenzkurve: Gini und oberste Einheiten', async (R, gleich, wahr) => {
    /* eine von vier Einheiten trägt alles: Trapezfläche ergibt 0,75, mit n/(n−1) genau 1 */
    let x = await R.bau('lorenz', { felder: { top: 20, einheiten: 'Einheiten', menge: 'Menge', einheit: '' }, zeilen: [['A', 0], ['B', 0], ['C', 0], ['D', 10]] });
    gleich('eine trägt alles', x.t('gini:v'), '1,00'); wahr('nicht „oberste 20 %“', !x.sz.els.some((e) => e.t === 'text' && /^(top|rest)/.test(e.id) && /20 %|80 %/.test(e.text))); wahr('stattdessen 25 %', /25 %.*1 von 4/.test(x.t('top:l')), x.t('top:l'));
    x = await R.bau('lorenz', { zeilen: [['A', 5], ['B', 5], ['C', 5]] }); gleich('alle gleich', x.t('gini:v'), '0,00');
    /* 1, 2, 3: Trapez 1 − 2 · (1/36 + 1/9 + 1/4 + …) = 2/9; mal 3/2 = 1/3 */
    x = await R.bau('lorenz', { zeilen: [['A', 1], ['B', 2], ['C', 3]] }); gleich('1, 2, 3', x.t('gini:v'), '0,33');
    x = await R.bau('lorenz'); wahr('Beispiel: oberste 20 % (3 von 15)', /20 %.*3 von 15/.test(x.t('top:l')), x.t('top:l'));
  }, 'eine von vier Einheiten trägt alles: 1,00');

  await probe('Zielerreichung: niedriger ist besser', async (R, gleich, wahr) => {
    const x = await R.bau('ziele', { felder: { ziele: [{ text: 'Umsatz', ist: 8, ziel: 4 }, { text: 'Tage', ist: 8, ziel: 4, niedriger: true }, { text: 'Tage gut', ist: 2, ziel: 4, niedriger: true }, { text: 'Vorfälle', ist: 0, ziel: 0, niedriger: true }, { text: 'Vorfälle zu viel', ist: 3, ziel: 0, niedriger: true }, { text: 'Ohne Ist', ist: '', ziel: 4 }] } });
    gleich('Werte', [0, 1, 2, 3, 4, 5].map((i) => x.t('p:' + i)), ['200 %', '50 %', '200 %', '100 %', '0 %', '–']); wahr('Lücke gemeldet', x.warn.length === 1, x.warn);
  }, '8 statt höchstens 4 ergibt 50 %, Standard unverändert');

  await probe('Optionsbewertung und Nutzwert: Gewichte und Lücken', async (R, gleich, wahr) => {
    const o = { reihen: ['A', 'B'], zeilen: [['X', 4, 0], ['Y', 4, 4]] };
    let x = await R.bau('optionen', Object.assign({ felder: { gewichte: '75;25', empfehlung: '' } }, o)); gleich('75 zu 25', x.t('g:0:t'), '75'); gleich('passend: keine Meldung', x.warn, []);
    x = await R.bau('optionen', Object.assign({ felder: { gewichte: '50;30;20', empfehlung: '' } }, o)); gleich('gleich gewichtet', x.t('g:0:t'), '50'); gleich('Meldung', x.warn, ['Gewichte passen nicht zu den Kriterien; gleiche Gewichte verwendet.']);
    x = await R.bau('optionen', Object.assign({ felder: { gewichte: '', empfehlung: '' } }, o)); gleich('leer: keine Meldung', x.warn, []);
    /* fehlende Bewertung: es zählen die vorhandenen Kriterien, 3 von 4 = 75 statt 38 */
    x = await R.bau('optionen', { felder: { gewichte: '', empfehlung: '' }, reihen: ['A', 'B'], zeilen: [['X', 3, ''], ['Y', 4, 4]] }); gleich('Lücke', x.t('g:0:t'), '75'); wahr('Lücke gemeldet', x.warn.length === 1, x.warn);
    x = await R.bau('nutzwert', { felder: { gewichte: '50;50', skala: 10, hebe: '' }, reihen: ['A', 'B'], zeilen: [['X', 8, ''], ['Y', 6, 6]] }); gleich('Nutzwert mit Lücke', x.t('n:0'), '8,0 von 10'); wahr('Nutzwert: Lücke gemeldet', x.warn.length === 1, x.warn);
  }, 'unpassende Gewichte werden gemeldet');

  await probe('Korrelationen: Lücken paarweise auslassen', async (R, gleich, wahr) => {
    /* B = 2 · A, C = −A; ohne die lückenhafte Zeile bleibt r = 1 und −1 */
    const z = [['1', 1, 2, -1], ['2', 2, '', -2], ['3', 3, 6, -3], ['4', 4, 8, ''], ['5', 5, 10, -5]];
    let x = await R.bau('korrelation', { felder: { schwelle: 0 }, reihen: ['A', 'B', 'C'], zeilen: z }); gleich('Matrix', [x.t('c:1:0:t'), x.t('c:2:0:t'), x.t('c:2:1:t')], ['+1,00', '−1,00', '−1,00']); wahr('Meldung', x.warn.length === 1 && /2 Werte/.test(x.warn[0]), x.warn);
    x = await R.bau('streumatrix', { felder: { hebe: '' }, reihen: ['A', 'B', 'C'], zeilen: z }); gleich('Streumatrix', x.t('r:01:v'), 'r = 1,00'); wahr('Punkt ohne Wert fehlt', !x.el('s:10:1') && !!x.el('s:10:2')); gleich('Spanne ohne erfundene 0', x.t('d:1:s'), '2 bis 10'); wahr('Meldung Streumatrix', x.warn.length === 1, x.warn);
  }, 'r = 1,00 trotz Lücke');

  await probe('Entscheiden mit Lücken', async (R, gleich, wahr) => {
    /* X hat keinen Wert im zweiten Szenario: kein Erwartungswert, und X gewinnt keine Regel */
    let x = await R.bau('robustheit', { felder: { wahrscheinlichkeiten: '', niedrig: false, einheit: '', dec: 0 }, reihen: ['A', 'B'], zeilen: [['X', 90, ''], ['Y', 10, 20], ['Z', 30, -10]] });
    gleich('ohne Erwartungswert', x.t('a:0:0'), '–'); gleich('Y im Mittel', x.t('a:1:0'), '15'); wahr('Meldung Robustheit', x.warn.length === 1, x.warn); wahr('X ist nicht die robuste Wahl', !x.el('o:0:f'));
    /* zwei Bewertungen zu je 2 gegen eine zu 3: 4 von 8 ist weniger als 3 von 4 */
    x = await R.bau('optionsrisiken', { felder: { empfehlung: '' }, reihen: ['A', 'B'], zeilen: [['R1', 2, 3], ['R2', 2, '']] }); gleich('Last', [x.t('s:0:v'), x.t('s:1:v')], ['von 8, geringste Last', 'von 4']); wahr('Meldung Risiken', x.warn.length === 1, x.warn);
    /* Rang nur unter den vorhandenen Werten */
    x = await R.bau('rangverlauf', { felder: { hebe: '' }, reihen: ['A', 'B'], zeilen: [['X', 3, 1], ['Y', '', 2], ['Z', 1, 3]] }); gleich('Ränge', [x.t('l:0:0:t'), x.t('l:1:0:t'), x.t('l:2:0:t')], ['1', null, '2']);
    /* Aktuell und Veränderung nur, wenn der letzte Wert da ist */
    x = await R.bau('sparktabelle', { zeilen: [['K', '', 'hoch', 5, 6, 7, 8, 9, 10, 11, 12, '']] }); gleich('kein aktueller Wert', [x.t('a:0'), x.t('c:0'), x.t('r:0')], ['–', '–', '5 bis 12']);
    /* Auslastung nur bei vollständigem Bedarf: 60 von 100 bei fehlendem zweiten Bedarf ist keine Auslastung von 60 % */
    x = await R.bau('kapazitaet', { reihen: ['kapazitaet', 'A', 'B'], zeilen: [['Jan', 100, 60, 20], ['Feb', 100, 60, ''], ['Mär', '', 60, 20]] }); gleich('Auslastung', [x.t('a:0'), x.t('a:1'), x.t('a:2')], ['80 %', '–', null]); wahr('Meldung Kapazität', /2 Werte/.test(x.warn[0]), x.warn);
  }, 'unvollständige Optionen gewinnen keine Regel');

  await probe('Datenlandschaft: Flächen stimmen auch am Rand', async (R, gleich, wahr) => {
    /* Gerade-ungerade-Regel über alle Ringe; geprüft wird die Mitte jeder Rasterzelle, deren vier Ecken auf derselben Seite der Schwelle liegen */
    const innen = (ringe, x, y) => { let n = false; ringe.forEach((r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) n = !n; } }); return n; };
    const falsch = (W, t) => { const ny = W.length, nx = W[0].length, k = GS.A.konturen(W, nx, ny, t, (i) => i * 10, (j) => j * 10); let f = 0, n = 0; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const e = [W[j][i], W[j][i + 1], W[j + 1][i], W[j + 1][i + 1]].map((v) => v >= t); if (e.some((v) => v !== e[0])) continue; n++; if (innen(k, i * 10 + 5, j * 10 + 5) !== e[0]) f++; } return [f, n]; };
    const raster = (f) => GS.range(20).map((j) => GS.range(30).map((i) => f(i, j)));
    [['links', (i) => 30 - i], ['rechts', (i) => i], ['oben', (i, j) => 20 - j], ['unten', (i, j) => j], ['alles', () => 9], ['Ecke', (i, j) => 40 - i - j], ['Loch', (i, j) => Math.hypot(i - 15, j - 10)], ['Sattel', (i, j) => (i - 15) * (j - 10)]].forEach(([n, f]) => { const W = raster(f), s = n === 'alles' ? 5 : n === 'Sattel' ? 8 : 10, r = falsch(W, s); wahr(n, r[0] === 0 && r[1] > 100, r); });
    let schlecht = 0, n = 0; for (let q = 0; q < 40; q++) { const z = GS.rng(q + 1), P = GS.range(12).map(() => [z() * 30, z() * 20, z() * 90]), W = raster((i, j) => { let a = 0, b = 0; P.forEach((p) => { const g = Math.exp(-((p[0] - i) ** 2 + (p[1] - j) ** 2) / 30); a += g; b += g * p[2]; }); return b / a; }); [20, 40, 60].forEach((t) => { const r = falsch(W, t); schlecht += r[0]; n += r[1]; }); }
    wahr('40 zufällige Landschaften', schlecht === 0, schlecht + ' von ' + n + ' Zellen falsch');
    /* Startprojekt: Der Hafen (Wert 22) liegt in der Stufe seiner Umgebung, nicht auf der Grundfläche */
    const g = GS.Beispiele.bauen('de').grafiken.find((x) => x.modul === 'topo'); if (g) { const sz = await R.szene(g), p = sz.els.find((e) => e.id === 'pt:Hafen'), st = sz.els.filter((e) => /^topo:[1-9]/.test(e.id)).filter((e) => { const r = []; e.segs.forEach((s) => { if (s[0] === 'M') r.push([]); if (s[0] !== 'Z') r[r.length - 1].push([s[1], s[2]]); }); return innen(r, p.cx + 0.01, p.cy + 0.01); }).length; gleich('Hafen in Stufe', st, 2); }
  }, '8 Randfälle und 40 zufällige Landschaften ohne falsche Zelle');

  await probe('Extreme Werte brechen nicht ab', async (R, gleich, wahr) => {
    const t0 = Date.now();
    let x = await R.bau('mta', { reihen: ['Jan', 'Feb', 'Mär'], zeilen: [['Pilot', 3, 3, 4], ['Vertippt', 5, 202607, 1e12]] }); wahr('mta gemeldet', x.warn.length === 1 && /2/.test(x.warn[0]), x.warn); wahr('mta überschaubar', x.sz.els.length < 2000, x.sz.els.length); wahr('mta zeigt den gültigen Meilenstein', !!x.el('m:0:2'));
    x = await R.bau('mta', { felder: { abstand: 1e7 } }); wahr('Abstand begrenzt', x.sz.els.length < 2000 && x.warn.length === 1, [x.sz.els.length, x.warn]);
    x = await R.bau('migrationswellen', { zeilen: [['A', 1, 'Cloud', 'hoch'], ['B', 1e9, 'Cloud', 'mittel']] }); wahr('Wellen', x.sz.els.length < 2000 && x.warn.length === 1, [x.sz.els.length, x.warn]);
    wahr('unter 5 Sekunden', Date.now() - t0 < 5000, Date.now() - t0);
  }, 'Meilenstein 202607 wird gemeldet');

  await probe('Kapazität 0, Engpässe je Periode, Anteilssummen', async (R, gleich, wahr) => {
    const F = { einheit: '', dec: 0 }, rh = ['kapazitaet', 'A'];
    /* Kapazität 0 bei Bedarf 50: Überlast 50, aber keine Auslastung in Prozent */
    let x = await R.bau('kapazitaet', { reihen: rh, felder: F, zeilen: [['Jan', 0, 50], ['Feb', 100, 120], ['Mär', 100, 80]] });
    gleich('Auslastung', [x.t('a:0'), x.t('a:1'), x.t('a:2')], ['–', '120 %', '80 %']); gleich('Überlast', [x.t('u:0:t'), x.t('u:1:t')], ['+50', '+20']); gleich('Monate', x.t('f:t'), '2 Engpassmonate, zusammen 70 Überlast');
    x = await R.bau('kapazitaet', { reihen: rh, felder: F, zeilen: [['Jan', 0, 0], ['Feb', 100, 80]] }); gleich('nichts zu tun', [x.t('a:0'), x.t('f:t')], ['–', 'Keine Überlast']);
    x = await R.bau('kapazitaet', { reihen: rh, felder: F, zeilen: [['Q1 2026', 100, 120], ['Q2 2026', 100, 130]] }); gleich('Quartale', x.t('f:t'), '2 Engpässe, zusammen 50 Überlast');
    x = await R.bau('kapazitaet', { reihen: rh, felder: F, zeilen: [['KW 1', 100, 120], ['KW 2', 100, 80]] }); gleich('Wochen', x.t('f:t'), '1 Engpass, zusammen 20 Überlast');
    /* 1/1/1 ergibt dreimal 33 %, zusammen 99 */
    x = await R.bau('anteil', { reihen: ['A', 'B', 'C'], felder: { hebe: '', dec: 0 }, zeilen: [['Z', 1, 1, 1]] }); gleich('Rundung', [x.t('b:0:a:t'), x.t('rund')], ['33 %', 'Die Anteile sind gerundet und ergeben deshalb nicht immer genau 100 %.']);
    x = await R.bau('anteil', { reihen: ['A', 'B'], felder: { hebe: '', dec: 0 }, zeilen: [['Z', 1, 1]] }); gleich('ohne Rundungsrest', x.t('rund'), null);
  }, 'Kapazität 0 ohne Prozentwert, Engpassmonate nur bei Monaten, Hinweis bei 99 %');

  await probe('Zinskurve mit Lücken, negative Mengen', async (R, gleich, wahr) => {
    const z0 = GS.neueGrafik('zinskurve').daten.zeilen, per = GS.perioden(GS.neueGrafik('zinskurve')), ohne = (weg) => z0.map((r) => r.map((v, c) => (c === 1 && weg(r) ? '' : v)));
    const lauf = async (weg, plan, periode) => { const g = GS.neueGrafik('zinskurve'); g.daten.zeilen = ohne(weg); g.schrittplan = plan; return GS.resolve(g, { theme: GS.App.p.meta.gestaltung, projekt: GS.App.p, ctx: periode ? { periode } : {} }); };
    for (const plan of GS.MODULE.zinskurve.plaene.map((x) => x[0])) {
      /* erster, mittlerer oder letzter Stichtag ganz leer; einem Stichtag fehlt das lange Ende */
      for (const p of [per[0], per[2], per[per.length - 1]]) { const sz = await lauf((r) => r[2] === p, plan); wahr(plan + ' ohne ' + p, !sz.els.some((e) => e.id === 'fehler') && sz.els.some((e) => e.id === 'kurve') && sz.warn.length === 1, sz.warn); }
      const sz = await lauf((r) => r[2] === per[1] && /^(10|20|30)J$/.test(r[0]), plan); wahr(plan + ' ohne langes Ende', sz.els.some((e) => e.id === 'kurve') && !sz.els.some((e) => e.id === 'fehler'), sz.warn);
    }
    /* der leere Stichtag selbst zeigt keine fremde Kurve */
    const leer = await lauf((r) => r[2] === per[1], 'std', per[1]); wahr('leerer Stichtag gewählt', !leer.els.some((e) => e.id === 'kurve') && leer.warn.length > 0, leer.warn);
    /* Potenzial −2 bis 4: vorsichtiger Teil links der Null, Summe bleibt */
    let x = await R.bau('potenzial', { felder: { einheit: '', dec: 0 }, zeilen: [['A', '', -2, 4], ['B', '', 1, 3]] }); gleich('Summe', x.t('g:v'), '−1 bis 7'); wahr('Balken reicht bis −2', Math.abs(x.el('v:0').w - x.el('v:1').w * 2) < 0.5, [x.el('v:0').w, x.el('v:1').w]);
    for (const [k, z] of [['likert', [['A', 10, 20, -5, 30, 40]]], ['profitpool', [['A', -5, 10], ['B', 20, 10]]], ['horizonte', [[1, 'A', -5], [1, 'B', 10]]], ['portfolio', [['A', 50, 50, -4, '', ''], ['B', 60, 60, 9, '', '']]]]) { x = await R.bau(k, { zeilen: z }); wahr(k + ': negativer Wert gemeldet', x.warn.some((w) => /negativ/.test(w)), x.warn); }
    /* Skala 0 bis 100: −5 und 150 stehen am Rand, gemeldet mit Anzahl; der Rand selbst ist erlaubt */
    x = await R.bau('matrix', { zeilen: [['A', -5, 150, 'X'], ['B', 0, 100, 'X']] }); gleich('Skala', x.warn, ['2 Werte liegen außerhalb der Skala von 0 bis 100 und sind am Rand gezeigt.']);
  }, 'leere Stichtage fallen weg, negative Werte werden gemeldet');

  /* ================================================================ Alle Formen */
  const platz = await p.evaluate(async (formen) => {
    const f = [], R = window.__R, schlecht = /\{[a-zA-Z]{1,12}\d?\}|\bNaN\b|\bundefined\b|\bInfinity\b/;
    const pruefe = async (k, art, g) => {
      let sz; try { sz = await R.szene(g); } catch (e) { f.push(k + ' ' + art + ': Abbruch ' + e.message); return; }
      const t = []; sz.els.forEach((e) => { if (e.t === 'text') t.push(e.text); if (e.tip) t.push(e.tip.titel, ...(e.tip.zeilen || [])); if (e.zahl && !isFinite(e.zahl.wert)) f.push(k + ' ' + art + ': Zählwert ' + e.zahl.wert); if (e.id === 'fehler') f.push(k + ' ' + art + ': ' + e.text); });
      (sz.warn || []).forEach((w) => t.push(typeof w === 'string' ? w : JSON.stringify(w))); sz.steps.forEach((s) => t.push(s.titel));
      const x = t.find((s) => schlecht.test(String(s))); if (x != null) f.push(k + ' ' + art + ': „' + String(x).slice(0, 90) + '“');
      const geo = sz.els.find((e) => ['x', 'y', 'w', 'h', 'cx', 'cy', 'r', 'x1', 'x2', 'y1', 'y2'].some((q) => typeof e[q] === 'number' && !isFinite(e[q])) || (e.pts || []).some((q) => !isFinite(q[0]) || !isFinite(q[1]))); if (geo) f.push(k + ' ' + art + ': Lage von ' + geo.id);
    };
    for (const k of formen) {
      const g0 = GS.neueGrafik(k); await pruefe(k, 'Beispiel', g0); if (!g0.daten || !(g0.daten.zeilen || []).length) continue;
      const mit = (z) => { const g = GS.clone(g0); g.daten.zeilen = z; return g; };
      await pruefe(k, 'leer', mit([])); await pruefe(k, 'eine Zeile', mit([g0.daten.zeilen[0]]));
      for (let c = 0; c < g0.daten.spalten.length; c++) if (g0.daten.spalten[c].typ === 'zahl') {
        const z = GS.clone(g0.daten.zeilen); if (z[1]) { z[1][c] = ''; await pruefe(k, 'Lücke ' + g0.daten.spalten[c].k, mit(z)); }
        await pruefe(k, 'Spalte ' + g0.daten.spalten[c].k + ' leer', mit(g0.daten.zeilen.map((r) => r.map((v, i) => (i === c ? '' : v)))));
        await pruefe(k, 'Spalte ' + g0.daten.spalten[c].k + ' null', mit(g0.daten.zeilen.map((r) => r.map((v, i) => (i === c ? 0 : v)))));
      }
    }
    return f;
  }, FORMEN);
  ok('Keine Platzhalter, kein NaN', !platz.length, platz.length ? platz.slice(0, 25).join(' | ') + (platz.length > 25 ? ' … ' + platz.length : '') : FORMEN.length + ' Formen: Beispiel, leer, eine Zeile, Lücken, leere und genullte Spalten');

  /* Zufallstest mit festem Startwert: Lücken und negative Werte an beliebigen Stellen, dazu ganze Spalten negativ. Keine Form darf abbrechen,
     Elemente ohne gültige Lage oder mit negativer Breite, Höhe oder negativem Radius zeichnen. */
  const zufall = await p.evaluate(async (formen) => {
    const f = new Map(), R = window.__R; let n = 0;
    const merke = (k, was) => { if (!f.has(k)) f.set(k, new Set()); f.get(k).add(was); };
    const pruefe = async (k, art, g) => {
      n++; let sz; try { sz = await R.szene(g); } catch (e) { merke(k, 'Abbruch: ' + e.message); return; }
      const lage = (e, id) => { ['x', 'y', 'w', 'h', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'x2', 'y1', 'y2'].forEach((q) => { if (e[q] === undefined) return; if (typeof e[q] !== 'number' || !isFinite(e[q])) merke(k, art + ' Lage ' + id + '.' + q); else if (['w', 'h', 'r', 'rx', 'ry'].includes(q) && e[q] < -0.01) merke(k, art + ' negativ ' + id + '.' + q); });
        if ((e.pts || []).some((q) => !q || !isFinite(q[0]) || !isFinite(q[1])) || (e.segs || []).some((s) => s.slice(1).some((v) => !isFinite(v)))) merke(k, art + ' Punkte ' + id); };
      sz.els.forEach((e) => { if (e.id === 'fehler') merke(k, art + ' ' + e.text); if (e.t === 'text' && /\b(NaN|undefined|Infinity)\b/.test(e.text)) merke(k, art + ' Text ' + e.text.slice(0, 60)); lage(e, e.id); Object.values(e.zv || {}).forEach((z) => lage(z, e.id + ' (Zustand)')); });
    };
    for (const k of formen) {
      const g0 = GS.neueGrafik(k), zs = g0.daten && (g0.daten.zeilen || []).length ? g0.daten.spalten.map((s, c) => (s.typ === 'zahl' ? c : -1)).filter((c) => c >= 0) : []; if (!zs.length) continue;
      const plaene = GS.MODULE[k].plaene.map((x) => x[0]), rnd = GS.rng('rechnen-2-' + k);
      const neg = (v) => (GS.fehlt(v) ? v : -Math.abs(GS.num(v)));
      const lauf = async (art, fn) => { const g = GS.clone(g0); g.daten.zeilen = g0.daten.zeilen.map((r, i) => r.map((v, c) => (zs.includes(c) ? fn(v, c, i) : v))); for (const pl of plaene) { g.schrittplan = pl; await pruefe(k, art, g); } };
      for (const pl of plaene) { const g = GS.clone(g0); g.schrittplan = pl; await pruefe(k, 'Beispiel', g); }
      await lauf('alles negativ', neg); for (const c0 of zs.slice(0, 6)) await lauf('Spalte ' + g0.daten.spalten[c0].k + ' negativ', (v, c) => (c === c0 ? neg(v) : v));
      for (let i = 0; i < 12; i++) await lauf('Zufall ' + i, (v) => { const q = rnd(); return q < 0.2 ? '' : q < 0.4 ? neg(v) : q < 0.45 ? 0 : v; });
    }
    return { f: Array.from(f, ([k, s]) => k + ': ' + Array.from(s).slice(0, 3).join(', ') + (s.size > 3 ? ' … ' + s.size : '')), n };
  }, FORMEN);
  ok('Lücken und negative Werte: gültige Lage überall', !zufall.f.length, zufall.f.length ? zufall.f.length + ' Formen: ' + zufall.f.join(' | ') : zufall.n + ' Darstellungen');

  const luecken = await p.evaluate(async ([formen, aus]) => {
    const f = [], unnoetig = new Set(Object.keys(aus)), R = window.__R; let n = 0;
    const bild = (sz) => JSON.stringify(sz.els.map((e) => [e.id, e.t, e.text, e.x, e.y, e.w, e.h, e.cx, e.cy, e.r, e.x1, e.y1, e.x2, e.y2, e.pts, e.segs, e.fill, e.stroke, e.sw]));
    for (const k of formen) {
      const g0 = GS.neueGrafik(k); if (!g0.daten || !(g0.daten.zeilen || []).length) continue;
      const normal = await R.szene(g0); if ((normal.warn || []).length) f.push(k + ': Meldung im Beispiel: ' + normal.warn[0]);
      /* die Sprache darf daran nichts ändern: geprüft wird die zweite Zeile, wie sie im Beispiel steht */
      for (let c = 0; c < g0.daten.spalten.length; c++) { const s = g0.daten.spalten[c]; if (s.typ !== 'zahl' || !g0.daten.zeilen[1] || GS.fehlt(g0.daten.zeilen[1][c])) continue;
        const mit = async (v) => { const g = GS.clone(g0); g.daten.zeilen[1][c] = v; return R.szene(g); }, a = await mit(''), z = await mit(0); n++;
        const gleichNull = bild(a) === bild(z) && !(a.warn || []).length, id = [k + '.' + s.k, k + '.*'].find((x) => aus[x]);
        if (gleichNull && !id) f.push(k + '.' + s.k); if (gleichNull && id) unnoetig.delete(id);
        /* andere Zeichen für „fehlt“ gelten genauso */
        const na = await mit('n/a'); if (bild(na) !== bild(a)) f.push(k + '.' + s.k + ' (n/a anders als leer)');
      } }
    unnoetig.forEach((x) => f.push('Ausnahme ohne Fall: ' + x)); return { f, n };
  }, [FORMEN, AUSNAHMEN]);
  ok('Leere Zelle ist keine 0', !luecken.f.length, luecken.f.length ? luecken.f.length + ': ' + luecken.f.join(' | ') : luecken.n + ' Zahlenspalten, ' + Object.keys(AUSNAHMEN).length + ' begründete Ausnahmen');

  /* Negativer Wert: nie still wie 0, sondern gezeichnet oder gemeldet */
  const negativ = await p.evaluate(async ([formen, aus]) => {
    const f = [], unnoetig = new Set(Object.keys(aus)), R = window.__R; let n = 0;
    const bild = (sz) => JSON.stringify(sz.els.map((e) => [e.id, e.t, e.text, e.x, e.y, e.w, e.h, e.cx, e.cy, e.r, e.x1, e.y1, e.x2, e.y2, e.pts, e.segs, e.fill, e.stroke, e.sw]));
    for (const k of formen) {
      const g0 = GS.neueGrafik(k); if (!g0.daten || !(g0.daten.zeilen || []).length) continue;
      for (let c = 0; c < g0.daten.spalten.length; c++) { const s = g0.daten.spalten[c], z = g0.daten.zeilen.findIndex((r, i) => i > 0 && GS.num(r[c]) > 0); if (s.typ !== 'zahl' || z < 0) continue;
        const mit = async (v) => { const g = GS.clone(g0); g.daten.zeilen[z][c] = v; return R.szene(g); }, a = await mit(-GS.num(g0.daten.zeilen[z][c])), b = await mit(0); n++;
        if (bild(a) !== bild(b) || (a.warn || []).length) continue; const id = [k + '.' + s.k, k + '.*'].find((x) => aus[x]); if (id) unnoetig.delete(id); else f.push(k + '.' + s.k);
      } }
    unnoetig.forEach((x) => f.push('Ausnahme ohne Fall: ' + x)); return { f, n };
  }, [FORMEN, NEGATIV]);
  ok('Negativer Wert ist nicht still 0', !negativ.f.length, negativ.f.length ? negativ.f.length + ': ' + negativ.f.join(' | ') : negativ.n + ' Zahlenspalten, ' + Object.keys(NEGATIV).length + ' begründete Ausnahmen');

  /* Englische Fassung der neuen Texte */
  const en = await p.evaluate(async () => {
    /* Texte der Grafik in der Inhaltssprache, Meldungen in der Sprache der Oberfläche */
    const vorher = GS.sprache; GS.sprache = 'en'; GS.inhaltFest('en'); const f = [], R = window.__R, deutsch = /[äöüß]|\b(Keine|Der|Gewichte?|Mittel|Spanne|nicht|sind|ergeben|Werte?)\b/;
    const zeig = async (k, o) => { const x = await R.bau(k, o); x.texte.concat(x.warn).filter((t) => deutsch.test(t)).forEach((t) => f.push(k + ': ' + t)); };
    await zeig('businesscase', { zeilen: [['1', 10, 0, 0], ['2', 0, 0, 1]] }); await zeig('businesscase', { zeilen: [['1', 1, 0, 5], ['2', 0, 0, 1]] }); await zeig('kohorte'); await zeig('konfidenz'); await zeig('kontrollkarte'); await zeig('lorenz');
    await zeig('kontrollkarte', { felder: { basis: '' }, zeilen: [1, 2, 3, 4, 5, 6].map((i) => ['W' + i, 5]) });
    await zeig('kipppunkt', { zeilen: [['Growth', '', -10, 0, 10, 1]] }); await zeig('kipppunkt', { zeilen: [['Growth', '', -10, 0, 10, -1]] });
    await zeig('ziele', { felder: { ziele: [{ text: 'Days', ist: 8, ziel: 4, niedriger: true }] } });
    await zeig('optionen', { felder: { gewichte: '1;2' } });
    await zeig('entscheidungsbaum', { felder: { knoten: [{ id: 'e', text: 'E', art: 'entscheidung' }, { id: 'a', eltern: 'e', text: 'A', art: 'zufall' }, { id: 'a1', eltern: 'a', text: 'A1', art: 'ergebnis', p: 25, wert: 20 }] } });
    await zeig('mta', { zeilen: [['Pilot', 3, 202607, 3, 3, 3, 3, 3, 3, 3]] }); await zeig('mta', { felder: { abstand: 1e7 } }); await zeig('kapazitaet', { zeilen: [['Q1 2026', 100, 90, 20, 5, 5]] }); await zeig('matrix', { zeilen: [['A', -5, 150, 'X'], ['B', 5, 5, 'X']] }); await zeig('annahmen', { zeilen: [['A', -1, 3, '']] }); await zeig('kipppunkt', { zeilen: [['Growth', '', 1, 9, 5, 2]] }); await zeig('horizonte', { zeilen: [[7, 'A', 5], [1, 'B', 5]] }); await zeig('anteil', { zeilen: [['Z', 1, 1, 1]] });
    await zeig('migrationswellen', { zeilen: [['A', 1, 'Cloud', 'high'], ['B', 99, 'Cloud', 'low']] }); await zeig('robustheit', { reihen: ['A', 'B'], zeilen: [['X', 1, ''], ['Y', '', 2]] });
    GS.sprache = vorher; GS.inhaltFest('de'); return f;
  });
  ok('Neue Texte auf Englisch', !en.length, en.slice(0, 8).join(' | '));

  await probe('Korrelation nennt die ausgewerteten Zeitpunkte', async (R, gleich) => {
    const n = async (z) => (await R.bau('korrelation', { reihen: ['A', 'B', 'C'].slice(0, z[0].length - 1), zeilen: z })).t('lg:n').split('. ')[0];
    gleich('ohne Lücke', await n([['1', 1, 2], ['2', 2, 4], ['3', 3, 6], ['4', 4, 8], ['5', 5, 10]]), '5 Zeitpunkte');
    gleich('eine Lücke', await n([['1', 1, 2], ['2', 2, 4], ['3', 3, 6], ['4', 4, ''], ['5', 5, 10]]), '4 Zeitpunkte');
    /* A mit C: 5, B mit A und B mit C: 4 */
    gleich('je Paar verschieden', await n([['1', 1, 2, 5], ['2', 2, 4, 3], ['3', 3, 6, 4], ['4', 4, '', 1], ['5', 5, 10, 2]]), 'Je Paar 4 bis 5 Zeitpunkte');
  }, 'Lücken zählen nicht mit');

  await probe('Business Case: Hinweis ohne Amortisation überdeckt keine Beschriftung', async (R, gleich, wahr) => {
    for (const z of [[['2026', 0, 0, 5], ['2027', 20, 0, 0], ['2028', 0, 0, 2]], [['2026', 0, 0, 5], ['2027', 0, 0, 5]]]) {
      const x = await R.bau('businesscase', { zeilen: z }), h = GS.bboxEl(x.el('be:t'));
      const treffer = x.sz.els.filter((e) => e.t === 'text' && e.id !== 'be:t').filter((e) => { const b = GS.bboxEl(e), w = Math.min(b.w, e.lw || b.w), l = e.align === 'center' ? b.x + (b.w - w) / 2 : b.x; return l < h.x + Math.min(h.w, x.el('be:t').lw || h.w) && l + w > h.x && b.y < h.y + h.h && b.y + b.h > h.y; }).map((e) => e.id + ' „' + e.text + '“');
      gleich(z.length + ' Jahre', treffer, []);
    }
  }, 'zwei Fälle ohne Überschneidung');

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const schlecht = erg.filter((e) => !e.ok).length; console.log(schlecht ? schlecht + ' Fehler' : 'Alle ' + erg.length + ' bestanden'); process.exit(schlecht ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
