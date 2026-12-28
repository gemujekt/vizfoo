// vizfoo · Teilprüfung Einfügen eigener Zahlen
// Prüft die gebaute Datei: Rundlauf aller Formen (Beispiel kopieren, wieder einfügen, vergleichen), Spaltenrollen nach Überschrift und
// Reihenfolge, Jahre und Kennungen als Beschriftung, Titelvorschlag bei Lücken, Einheit und Rechengrößen des Beispiels, Hinweise im Dialog.
// Eingefügt wird wie von Hand: Einfüge-Ereignis auf der Seite, Dialog, „Übernehmen“.
// Aufruf: node tests/teil-einfuegen.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
const js = JSON.stringify, gleich = (a, b) => js(a) === js(b);

(async () => {
  const b = require('./browser-de')(await chromium.launch()), fehler = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teilprüfung Einfügen eigener Zahlen: ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true);
  await p.evaluate(() => {
    const A = GS.App, w = (ms) => new Promise((r) => setTimeout(r, ms)), bis = async (f, ms) => { for (let t = 0; t < (ms || 8000); t += 25) { const x = f(); if (x) return x; await w(25); } return null; };
    /* Text auf der Bühne einfügen und übernehmen; Ergebnis: Grafik, Dialogtext, Meldungen */
    window.__ein = async (modul, text, opt) => {
      opt = opt || {}; document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
      const g = GS.neueGrafik(modul); if (opt.vorher) opt.vorher(g); A.commit(() => { A.p.grafiken = [g]; A.cur = g.id; }, { was: 'alles' }); await w(60);
      if (document.activeElement) document.activeElement.blur();
      const dt = new DataTransfer(); dt.setData('text/plain', text); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      const d = await bis(() => document.querySelector('.dlg-hg .bz-einf')); if (!d) return { fehlt: (document.querySelector('.toast') || {}).textContent || 'kein Dialog' };
      const erste = (d.querySelector('.bz-form b') || {}).textContent; if (opt.form) { const k = [...d.querySelectorAll('.bz-form')].find((x) => x.textContent.includes(opt.form)); if (!k) return { fehlt: 'Form nicht angeboten: ' + [...d.querySelectorAll('.bz-form b')].map((x) => x.textContent).join(', ') }; k.click(); await w(30); }
      if (opt.warte) await w(opt.warte);
      const dialog = document.querySelector('.dlg-hg').textContent.replace(/\s+/g, ' '), fokus = !!document.activeElement && document.activeElement.classList.contains('aktiv');
      [...document.querySelectorAll('.dlg-hg button')].pop().click(); await w(60);
      const n = A.g(), sz = await GS.resolve(n, { theme: GS.STANDARD, projekt: A.p }), t = {}; sz.els.forEach((e) => { if (e.t === 'text' && !e.hit) t[e.id] = String(e.text).replace(/\u00a0/g, ' '); });
      return { modul: n.modul, erste, fokus, dialog, titel: n.titel, sp: n.daten.spalten.map((s) => s.label), z: n.daten.zeilen, f: n.felder, t, texte: Object.values(t), warn: sz.warn, toast: (document.querySelector('.toast') || {}).textContent || '' };
    };
  });

  /* ================================================================ 1 Rundlauf */
  /* Jede Form mit Tabelle: das eigene Beispiel als Text aus einer Tabellenkalkulation, eingefügt auf derselben Form, ergibt dieselbe Tabelle */
  const rund = await p.evaluate(() => {
    const N = GS.Inspektor, Z = GS.Buehne, ab = [], aus = []; let n = 0;
    const text = (g, kopf) => (kopf ? [g.daten.spalten.map((s) => s.label || s.k)] : []).concat(g.daten.zeilen.map((z) => g.daten.spalten.map((s, i) => (typeof z[i] === 'number' ? N.zahlText(z[i]) : String(z[i] == null ? '' : z[i]))))).map((r) => r.map((c) => (/[\t\n"]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c)).join('\t')).join('\n');
    /* leere Zellen am Zeilenende stehen für freigestellte Spalten, die das Beispiel weglässt */
    const leer = (z) => { const r = z.map((v) => (v == null ? '' : v)); while (r.length && r[r.length - 1] === '') r.pop(); return r; }, norm = (g) => JSON.stringify(g.daten.zeilen.map(leer));
    for (const l of ['de', 'en']) { GS.inhaltFest(l);
      for (const k of GS.MODUL_ORDER) {
        const g = GS.neueGrafik(k); if (!g.daten || !g.daten.spalten || !g.daten.zeilen.length) continue; n++;
        const t = Z.erkennen(text(g, true)); if (!t || t.art !== 'tabelle') { aus.push(l + ' ' + k); continue; }
        const e = Z.eigene ? Z.eigene(g, t) : Z.alsModul(k, t, g); if (!e) { ab.push(l + ' ' + k + ': nicht angeboten'); continue; }
        if (norm(e) !== norm(g)) { const i = g.daten.zeilen.findIndex((z, i) => JSON.stringify(leer(z)) !== JSON.stringify(leer(e.daten.zeilen[i] || []))); ab.push(l + ' ' + k + ' Zeile ' + (i + 1) + ': ' + JSON.stringify(e.daten.zeilen[i]) + ' statt ' + JSON.stringify(g.daten.zeilen[i])); }
        else if (e.daten.spalten.some((s, i) => g.daten.spalten[i] && s.k !== g.daten.spalten[i].k && (GS.MODULE[k].daten.spalten || [])[i])) ab.push(l + ' ' + k + ': Spaltenschlüssel ' + e.daten.spalten.map((s) => s.k));
      } } GS.inhaltFest(null); return { n, ab, aus };
  });
  ok('Rundlauf: Beispiel kopiert und wieder eingefügt ergibt dieselbe Tabelle', !rund.ab.length, rund.ab.length ? rund.ab.length + ' von ' + rund.n + ': ' + rund.ab.slice(0, 12).join(' | ') : rund.n + ' Tabellen in zwei Sprachen');
  /* reine Texttabellen sind keine Zahlentabelle und kommen über den Reiter „Daten“; die Liste ist fest, damit keine Form still herausfällt */
  const TEXT = ['abdeckung', 'entfernung', 'ampelband', 'marey', 'morphkasten', 'paarvergleich', 'prozessvarianten', 'raci', 'strategielandkarte', 'technologiestandards', 'zielarchitektur', 'attack', 'optionssteckbrief', 'kokriterien', 'technologieradar'];
  const fremd = rund.aus.map((x) => x.split(' ')[1]).filter((k) => !TEXT.includes(k)); ok('Rundlauf: nur Texttabellen bleiben außen vor', !fremd.length, fremd.join(', ') || rund.aus.length / 2 + ' Formen');

  /* ================================================================ 2 Spaltenrollen */
  let r = await p.evaluate(() => __ein('sankey', 'Von\tNach\tMenge\nWerk A\tLager\t50\nWerk B\tLager\t30\nLager\tKunde\t80'));
  ok('Sankey: Von, Nach und Menge bleiben, was sie sind', gleich(r.z, [['Werk A', 'Lager', 50], ['Werk B', 'Lager', 30], ['Lager', 'Kunde', 80]]) && r.erste === 'Diese Darstellung', js(r.z || r));
  r = await p.evaluate(() => __ein('sankey', 'Menge\tNach\tVon\n50\tLager\tWerk A\n30\tLager\tWerk B\n80\tKunde\tLager'));
  ok('Sankey: andere Spaltenfolge wird an den Überschriften erkannt', gleich(r.z, [['Werk A', 'Lager', 50], ['Werk B', 'Lager', 30], ['Lager', 'Kunde', 80]]), js(r.z || r));
  /* 200 + 50 − 20 = 230: Die Schlusssumme ist eine Summe, keine weitere Erhöhung */
  r = await p.evaluate(() => __ein('wasserfall', 'Schritt\tWert\tArt\nStart\t200\tstart\nPlus\t50\t\nMinus\t-20\t\nEnde\t230\tSumme'));
  ok('Wasserfall: die Spalte Art bleibt erhalten, „Summe“ ist die Schlusssumme', gleich(r.z, [['Start', 200, 'start'], ['Plus', 50, ''], ['Minus', -20, ''], ['Ende', 230, 'ende']]) && !(r.texte || []).some((x) => /^\+230/.test(x)), js(r.z || r) + ' ' + (r.texte || []).filter((x) => /230/.test(x)).join(', '));
  r = await p.evaluate(() => __ein('wasserfall', 'Schritt\tWert\tArt\nStart\t200\tstart\nPlus\t50\tBonus\nEnde\t250\tende'));
  ok('Wasserfall: Eine unbekannte Art nennt der Dialog', /Bonus/.test(r.dialog || '') && /Veränderung, Ausgangswert/.test(r.dialog || ''), (r.dialog || js(r)).slice(-300));
  r = await p.evaluate(() => __ein('heatmap', 'Tag\tZeit\tFälle\nMo\tfrüh\t5\nMo\tspät\t7\nDi\tfrüh\t9'));
  ok('Heatmap: Zeile, Spalte, Wert', gleich(r.z, [['Mo', 'früh', 5], ['Mo', 'spät', 7], ['Di', 'früh', 9]]), js(r.z || r));
  r = await p.evaluate(() => __ein('treemap', 'Bereich\tPosten\tBetrag\nVertrieb\tReisen\t40\nVertrieb\tMessen\t60\nIT\tLizenzen\t100'));
  ok('Treemap: Gruppe und Element', gleich(r.z, [['Vertrieb', 'Reisen', 40], ['Vertrieb', 'Messen', 60], ['IT', 'Lizenzen', 100]]), js(r.z || r));
  /* Fixkosten 10.000 + 20.000 = 30.000; Preis 49 − 9 = 40 Deckungsbeitrag; 30.000 / 40 = 750 Stück */
  r = await p.evaluate(() => __ein('gewinnschwelle', 'Position\tArt\tBetrag\nMiete\tfix\t10000\nLohn\tfix\t20000\nMaterial\tvariabel\t9'));
  ok('Gewinnschwelle: variable Kosten bleiben variabel', gleich(r.z, [['Miete', 'fix', 10000], ['Lohn', 'fix', 20000], ['Material', 'variabel', 9]]) && (r.texte || []).includes('750') && (r.texte || []).includes('40 Euro'), js(r.z || r) + ' ' + (r.texte || []).filter((x) => /^\d/.test(x)).slice(0, 4).join(', '));
  /* auf einer Form mit nur einer Beschriftung: Region und Produkt ergeben zusammen eindeutige Säulen, nicht zweimal „Nord“ */
  r = await p.evaluate(() => __ein('saeulen', 'Region\tProdukt\tUmsatz\nNord\tA\t10\nNord\tB\t20\nSüd\tA\t30\nSüd\tB\t40'));
  ok('Säulen: zwei Textspalten werden zur Kreuztabelle', gleich(r.sp, ['Produkt', 'Nord', 'Süd']) && gleich(r.z, [['A', 10, 30], ['B', 20, 40]]), js([r.sp, r.z]));
  r = await p.evaluate(() => __ein('balken', 'Position\tArt\tBetrag\nMiete\tfix\t100\nLohn\tfix\t200'));
  ok('Balken: Der Dialog nennt die Spalte, die keinen Platz hat', gleich(r.z, [['Miete', 100], ['Lohn', 200]]) && /Nicht enthalten: Art/.test(r.dialog || ''), (r.dialog || js(r)).slice(0, 200));
  r = await p.evaluate(() => __ein('balken', 'Quartal\tNord\tSüd\tWest\nQ1\t10\t20\t30\nQ2\t11\t21\t31'));
  ok('Balken: Der Dialog nennt Reihen, die keinen Platz haben', /Nicht enthalten: Süd, West/.test(r.dialog || ''), (r.dialog || js(r)).slice(0, 160));
  r = await p.evaluate(() => __ein('verlaufkarte', 'Land\t2010\t2015\t2020\nKenia\t10\t20\t30\nGhana\t5\t6\t7'));
  ok('Verlaufkarte: Jahre in den Überschriften bleiben Spalten', gleich(r.sp, ['Land', '2010', '2015', '2020']) && gleich(r.z, [['Kenia', 10, 20, 30], ['Ghana', 5, 6, 7]]), js([r.sp, r.z || r]));

  /* ================================================================ 3 Jahre und Kennungen als Beschriftung */
  r = await p.evaluate(() => __ein('saeulen', 'Jahr\tUmsatz\n2021\t310\n2022\t345\n2023\t290\n2024\t402'));
  ok('Jahre stehen auf der Achse, nicht als Säulen', gleich(r.sp, ['Jahr', 'Umsatz']) && gleich(r.z, [['2021', 310], ['2022', 345], ['2023', 290], ['2024', 402]]) && /^Umsatz steigt von 2021 bis 2024 um 30 Prozent auf 402$/.test(r.titel), js([r.sp, r.z, r.titel]));
  r = await p.evaluate(() => __ein('businesscase', 'Jahr\tInvestition\tBetrieb\tNutzen\n2026\t5\t1\t0\n2027\t0\t1\t4\n2028\t0\t1\t5'));
  ok('Business Case: Das Jahr ist keine Investition', gleich(r.z, [['2026', 5, 1, 0], ['2027', 0, 1, 4], ['2028', 0, 1, 5]]), js(r.z || r));
  const erk = await p.evaluate(() => { const E = (t) => { const x = GS.Buehne.erkennen(t); return x && [x.katLabel, (x.reihen || []).map((y) => y.label), x.zeilen]; }; return { ohneKopf: E('2021\t5\n2022\t7'), liste: E('2021 310\n2022 345'), plz: E('PLZ\tKunden\n01067\t12\n80331\t30'), nr: E('Nr.\tRegion\tUmsatz\n1\tNord\t10\n2\tSüd\t20'), jr: E('Jahr\tRegion\tUmsatz\n2025\tNord\t10\n2025\tSüd\t20\n2026\tNord\t30\n2026\tSüd\t40'), werte: E('Umsatz\tKosten\n1950\t800\n2080\t900\n2010\t950'), region: E('Region\t2023\t2024\nNord\t5\t6\nSüd\t7\t8') }; });
  ok('Jahre ohne Überschrift und als Liste', gleich(erk.ohneKopf[2], [['2021', 5], ['2022', 7]]) && gleich(erk.liste[2], [['2021', 310], ['2022', 345]]), js([erk.ohneKopf, erk.liste]));
  ok('Postleitzahl behält die führende Null und ist Beschriftung', gleich(erk.plz, ['PLZ', ['Kunden'], [['01067', 12], ['80331', 30]]]), js(erk.plz));
  ok('Laufende Nummer neben einem Namen ist keine Reihe', gleich(erk.nr, ['Region', ['Umsatz'], [['Nord', 10], ['Süd', 20]]]), js(erk.nr));
  ok('Jahr und Region: Das Jahr liegt auf der Achse, Regionen sind Reihen', gleich(erk.jr, ['Jahr', ['Nord', 'Süd'], [['2025', 10, 20], ['2026', 30, 40]]]), js(erk.jr));
  ok('Beträge um 2.000 bleiben Werte', gleich(erk.werte[1], ['Umsatz', 'Kosten']) && gleich(erk.werte[2][0].slice(1), [1950, 800]), js(erk.werte));
  ok('Jahre in den Überschriften bleiben Reihen', gleich(erk.region[1], ['2023', '2024']), js(erk.region));

  /* ================================================================ 4 Titelvorschlag */
  /* 200 auf 260 sind 30 Prozent; der leere April zählt nicht als 0 */
  r = await p.evaluate(() => __ein('saeulen', 'Monat\tUmsatz\nJan 2026\t200\nFeb 2026\t230\nMrz 2026\t260\nApr 2026\t'));
  ok('Titel: Der leere letzte Monat zählt nicht als 0', r.titel === 'Umsatz steigt von Jan 2026 bis Mrz 2026 um 30 Prozent auf 260', r.titel);
  const tit = await p.evaluate(() => { const T = (z, f) => { const g = GS.neueGrafik('balken'); g.daten = { spalten: [{ k: 'kategorie', label: 'Monat', typ: 'text' }, { k: 'wert', label: 'Saldo', typ: 'zahl' }], zeilen: z }; Object.assign(g.felder, { einheit: '' }, f || {}); return GS.Buehne.titelVorschlaege(g)[0] || ''; }; const o = { vorn: T([['Jan 2026', ''], ['Feb 2026', 50], ['Mrz 2026', 75]]), ab: T([['2024', 150], ['2023', 120], ['2022', 100]]), minus: T([['2022', -20], ['2023', 5], ['2024', 30]]), einer: T([['2022', 20], ['2023', '']]), rang: T([['Nord', -5], ['Süd', ''], ['West', -9]]) }; GS.inhaltFest('en'); o.en = T([['2022', -20], ['2024', 30]]); GS.inhaltFest(null); return o; });
  ok('Titel: leerer erster Monat, absteigende Jahre', tit.vorn === 'Saldo steigt von Feb 2026 bis Mrz 2026 um 50 Prozent auf 75' && tit.ab === 'Saldo steigt von 2022 bis 2024 um 50 Prozent auf 150', js(tit));
  ok('Titel: negativer Ausgangswert ohne Prozent, ein einzelner Wert ohne Titel', tit.minus === 'Saldo steigt von 2022 bis 2024 auf 30' && tit.einer === '' && tit.en === 'Saldo rises from 2022 to 2024, reaching 30', js(tit));
  ok('Titel: Rangfolge ohne leere Zeilen', tit.rang === 'Nord liegt mit −5 vor West mit −9', tit.rang);

  /* ================================================================ 5 Einheit und Rechengrößen des Beispiels */
  r = await p.evaluate(() => __ein('treemap', 'Region\tKunden\nNord\t1200\nSüd\t900\nWest\t700'));
  ok('Einheit des Beispiels bleibt nicht stehen', !r.f.einheit && !(r.texte || []).some((x) => /Euro/.test(x)) && !/Euro/.test(r.titel) && !/Euro/.test(r.dialog), js([r.f, r.titel, (r.texte || []).slice(0, 5)]));
  const ein = await p.evaluate(async () => { const o = {}; for (const [n, t] of [['kopf', 'Region\tUmsatz in Mio. Euro\nNord\t12\nSüd\t9'], ['klammer', 'Region\tQuote (%)\nNord\t12\nSüd\t9'], ['zelle', 'Region\tUmsatz\nNord\t1.200 €\nSüd\t900 €'], ['komma', 'Region\tUmsatz, Tsd. Euro\nNord\t12\nSüd\t9'], ['ort', 'Region\tFilialen in Berlin\nNord\t12\nSüd\t9'], ['gemischt', 'Region\tUmsatz in Mio. Euro\tQuote in %\nNord\t12\t5\nSüd\t9\t6']]) { const x = await __ein('radialbalken', t); o[n] = [x.f && x.f.einheit, x.titel]; } return o; });
  ok('Einheit aus Überschrift und Zellen', ein.kopf[0] === 'Mio. Euro' && ein.klammer[0] === '%' && ein.zelle[0] === '€' && ein.komma[0] === 'Tsd. Euro' && ein.kopf[1] === 'Nord liegt mit 12 Mio. Euro vor Süd mit 9 Mio. Euro', js(ein));
  ok('Keine Einheit erfinden', !ein.ort[0] && !ein.gemischt[0], js([ein.ort, ein.gemischt]));
  /* Budget = letzter Planwert 40; CPI = 17 / 22 = 0,77; 40 / 0,7727 = 51,8 */
  r = await p.evaluate(() => __ein('earnedvalue', 'Monat\tPlan\tEV\tAC\nJan\t10\t9\t11\nFeb\t20\t17\t22\nMrz\t30\t\t\nApr\t40\t\t'));
  ok('Earned Value rechnet nicht mit dem Budget des Beispiels', (r.texte || []).includes('Budget (BAC) 40,0') && (r.texte || []).includes('Prognose (EAC) 51,8') && !(r.texte || []).some((x) => /Mio/.test(x)), js((r.texte || []).filter((x) => /BAC|EAC|Mio/.test(x))));
  r = await p.evaluate(() => __ein('linie', 'Monat\tStunden\nJan\t30\nFeb\t40\nMrz\t35'));
  ok('Linie: Ziel und Schwelle des Beispiels entfallen', !(r.texte || []).some((x) => /Ziel|Eskalation/.test(x)), js((r.texte || []).slice(0, 12)));
  r = await p.evaluate(() => __ein('gewinnschwelle', 'Position\tArt\tBetrag\nMiete\tfix\t10000\nMaterial\tvariabel\t9'));
  ok('Vorgaben, die nicht aus der Tabelle stammen, nennt der Dialog', /Preis je Stück 49/.test(r.dialog || '') && /Geplante Menge 30\.000/.test(r.dialog || '') && /Preis je Stück/.test(r.toast), (r.dialog || js(r)).slice(-420) + ' ## ' + r.toast);
  r = await p.evaluate(() => __ein('prozessfaehigkeit', 'Maß\n' + Array.from({ length: 20 }, (_, i) => '12,0' + (i % 5)).join('\n')));
  ok('Eine Form, die ohne Angaben nichts zeichnet, behält sie und nennt sie', r.erste === 'Diese Darstellung' && r.modul === 'prozessfaehigkeit' && r.z.length === 20 && /Nicht aus Ihrer Tabelle:.*Untere Toleranzgrenze 11,9.*Obere Toleranzgrenze 12,1/.test(r.dialog || ''), (r.dialog || js(r)).slice(-420));
  /* eigene Grafik (nicht als Beispiel gekennzeichnet): Angaben des Nutzers bleiben */
  r = await p.evaluate(() => __ein('radialbalken', 'Region\tUmsatz\nNord\t12\nSüd\t9', { vorher: (g) => { g.kennzeichnung = ''; g.felder.einheit = 'Kisten'; } }));
  ok('Eigene Einheit einer eigenen Grafik bleibt', r.f && r.f.einheit === 'Kisten', js(r.f || r));
  /* Dialog „Aus Excel einfügen“ im Reiter Daten: derselbe Grundsatz für die Einheit */
  const dlg = await p.evaluate(async () => { const A = GS.App, w = (ms) => new Promise((r) => setTimeout(r, ms)), o = []; for (const t of ['Region\tElement\tKunden\nNord\tA\t1200\nSüd\tB\t900', 'Region\tElement\tUmsatz in Mio. Euro\nNord\tA\t12\nSüd\tB\t9']) { const g = GS.neueGrafik('treemap'); A.commit(() => { A.p.grafiken = [g]; A.cur = g.id; A.tab = 'daten'; }, { was: 'alles' }); await w(150); GS.Inspektor.datenDialog(A.g()); await w(60); const f = document.querySelector('#dx-txt'); f.value = t; f.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('.dlg-hg button')].find((x) => /Übernehmen/.test(x.textContent)).click(); await w(80); o.push(A.g().felder.einheit || ''); } return o; });
  ok('Dialog im Reiter Daten: Einheit des Beispiels bleibt nicht stehen', gleich(dlg, ['', 'Mio. Euro']), js(dlg));

  /* ================================================================ 6 Tabellen aus dem Alltag (Gegenprüfung vom 28.12.2026) */
  const fall = async (name, modul, text, pruef, opt) => { const x = await p.evaluate(([m, t, o]) => __ein(m, t, o), [modul, text, opt || {}]); let gut = false; try { gut = pruef(x); } catch (e) { gut = false; } ok(name, gut, js({ m: x.modul, sp: x.sp, z: x.z && x.z.slice(0, 5), titel: x.titel, f: x.fehlt, dazu: String(x.dialog || '').slice(-230) })); };
  /* Vorjahr, KW 1, Jahr 1 und No sind Messwerte, keine Beschriftung */
  await fall('Vorjahr ist eine Reihe', 'saeulen', 'Region\tUmsatz\tUmsatz Vorjahr\nNord\t100\t120\nSüd\t90\t80', (x) => gleich(x.sp, ['Region', 'Umsatz', 'Umsatz Vorjahr']) && gleich(x.z, [['Nord', 100, 120], ['Süd', 90, 80]]));
  await fall('Hantel mit Vorjahr und Aktuell', 'hantel', 'Region\tVorjahr\tAktuell\nNord\t100\t120\nSüd\t90\t80\nWest\t70\t75', (x) => x.modul === 'hantel' && gleich(x.z, [['Nord', 100, 120], ['Süd', 90, 80], ['West', 70, 75]]));
  await fall('Kalenderwochen in den Überschriften liegen auf der Achse', 'linie', 'Team\tKW 1\tKW 2\tKW 3\tKW 4\nA\t5\t6\t7\t8\nB\t8\t8\t9\t9', (x) => gleich(x.z[0], ['KW 1', 5, 8]) && /A steigt von KW 1 bis KW 4 um 60 Prozent auf 8/.test(x.titel));
  await fall('Yes und No sind Werte', 'hantel', 'Question\tYes\tNo\nA\t60\t40\nB\t30\t70\nC\t55\t45', (x) => x.modul === 'hantel' && gleich(x.z[0], ['A', 60, 40]));
  for (const k of ['Jahr 1', 'Kosten pro Jahr', 'Jahresumsatz', 'Alter in Jahren', 'Yearly price', 'Sales last year', 'Day shift', 'Quartal 1']) await fall('„' + k + '“ ist eine Reihe', 'balken', 'Region\t' + k + '\nNord\t12\nSüd\t9\nWest\t7', (x) => gleich(x.z, [['Nord', 12], ['Süd', 9], ['West', 7]]));
  /* Jahre, Kundennummern, Postleitzahlen neben einem Namen, auch auf Formen mit freien Reihen */
  await fall('Region, Jahr, Umsatz auf Säulen', 'saeulen', 'Region\tJahr\tUmsatz\nNord\t2024\t10\nNord\t2025\t12\nSüd\t2024\t14\nSüd\t2025\t11', (x) => gleich(x.sp, ['Jahr', 'Nord', 'Süd']) && gleich(x.z, [['2024', 10, 14], ['2025', 12, 11]]) && /Nord steigt von 2024 bis 2025/.test(x.titel));
  await fall('Kundennummer neben dem Namen', 'saeulen', 'Kunde\tKundennr.\tUmsatz\nWeber\t1003\t50\nKlein\t1001\t40\nGroß\t1002\t30', (x) => gleich(x.z, [['Weber', 50], ['Klein', 40], ['Groß', 30]]) && /Nicht enthalten: Kundennr\.(?!\.)/.test(x.dialog) && /^Weber liegt mit 50 vor Klein/.test(x.titel));
  for (const k of ['Customer ID', 'Order number', 'Art. Nr.', 'Kostenstelle']) await fall('„' + k + '“ ist eine Kennung', 'balken', k + '\tRevenue\n10023\t50\n10024\t40\n10031\t30', (x) => gleich(x.z, [['10023', 50], ['10024', 40], ['10031', 30]]));
  /* eine Spalte zu viel: Die Zuordnung nach Überschrift bleibt, der Dialog nennt den Rest */
  await fall('Plan und Ist mit Abweichung', 'planist', 'Bereich\tIst\tPlan\tAbweichung\nA\t90\t100\t-10\nB\t120\t110\t10\nC\t80\t80\t0', (x) => { const i = x.sp.findIndex((s) => /^Ist/.test(s)), q = x.sp.findIndex((s) => /^Plan/.test(s)); return x.modul === 'planist' && x.z[0][i] === 90 && x.z[0][q] === 100 && /Nicht enthalten: Abweichung/.test(x.dialog); });
  await fall('Wasserfall mit Kommentar', 'wasserfall', 'Position\tArt\tWert\tKommentar\nStart\tstart\t200\ta\nPlus\t\t50\tb\nEnde\tende\t250\tc', (x) => gleich(x.z, [['Start', 200, 'start'], ['Plus', 50, ''], ['Ende', 250, 'ende']]) && /Nicht enthalten: Kommentar/.test(x.dialog));
  await fall('Sankey mit Nummer und Anteil', 'sankey', 'Nr.\tVon\tNach\tMenge\tAnteil\n1\tA\tB\t50\t60\n2\tA\tC\t30\t40', (x) => x.modul === 'sankey' && gleich(x.z, [['A', 'B', 50], ['A', 'C', 30]]) && /Nicht enthalten:.*Anteil/.test(x.dialog));
  await fall('Sankey: Ziel vor Quelle', 'sankey', 'Target\tSource\tValue\nB\tA\t50\nC\tA\t30', (x) => gleich(x.z, [['A', 'B', 50], ['A', 'C', 30]]));
  await fall('Earned Value: Überschriften ohne Kürzel, andere Folge', 'earnedvalue', 'Monat\tIstkosten\tPlankosten\tFertigstellungswert\nJan\t11\t10\t9\nFeb\t22\t20\t17\nMrz\t\t30\t', (x) => gleich(x.z[1], ['Feb', 20, 17, 22]));
  await fall('Business Case: Erlöse sind der Nutzen, die fehlende Investition wird genannt', 'businesscase', 'Jahr\tErlöse\tKosten\tMarge\n2026\t5\t1\t4\n2027\t6\t1\t5\n2028\t7\t1\t6', (x) => gleich(x.z[0], ['2026', '', 1, 5]) && /Nicht enthalten: Marge/.test(x.dialog) && /Ohne Angabe: Investition/.test(x.dialog));
  await fall('Business Case: fremde Überschriften nennt der Dialog mit ihrer Rolle', 'businesscase', 'Jahr\tAlpha\tBeta\n2026\t5\t1\n2027\t6\t1\n2028\t7\t1', (x) => /Der Reihe nach zugeordnet: Alpha als „Investition/.test(x.dialog) && /Ohne Angabe: Nutzen/.test(x.dialog));
  await fall('Tornado ohne Spalte Einheit bleibt Tornado', 'tornado', 'Treiber\tNiedrig\tHoch\nPreis\t80\t130\nMenge\t90\t115', (x) => x.modul === 'tornado' && gleich(x.z[0], ['Preis', '', 80, 130]));
  await fall('Sankey ohne Ziel wird kein Sankey', 'sankey', 'Von\tMenge\nA\t50\nB\t30', (x) => x.modul !== 'sankey');
  await fall('Beschriftung hinten, Jahre vorn', 'balken', '2025\t2026\tRegion\n10\t20\tNord\n30\t40\tSüd', (x) => gleich(x.sp.slice(0, 1), ['Region']) && !/Region liegt|Region steigt/.test(x.titel) && !x.z.some((z) => z.includes('Region')));
  /* Formen, deren Beispiel nicht „Beispielwerte“ heißt, sind trotzdem Beispiele */
  await fall('Business Case: Titel, Quelle und Einheit des Beispiels entfallen', 'businesscase', 'Jahr\tInvestition\tBetriebskosten\tNutzen\n2026\t5\t1\t0\n2027\t0\t1\t4\n2028\t0\t1\t5', (x) => !/SOC/.test(x.titel) && !x.texte.some((q) => /Mio|SOC/.test(q)));
  await fall('Tornado: Basisfall des Beispiels entfällt', 'tornado', 'Treiber\tEinheit\tNiedrig\tHoch\nPreis\t%\t80\t130\nMenge\t%\t90\t115', (x) => !x.texte.some((q) => /4,2|Mio/.test(q)));
  /* Reste des Beispiels bei einer Form, die noch nicht zeichnen kann */
  await fall('Kerzen: Ereignisse des Beispiels erscheinen nicht im eigenen Verlauf', 'kerzen', 'Datum\tEröffnung\tHoch\tTief\tSchluss\n' + Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.UTC(2026, 2, 16 + i)); return [d.getUTCDate(), d.getUTCMonth() + 1].map((v) => String(v).padStart(2, '0')).join('.') + '.2026\t' + [100 + i, 103 + i, 98 + i, 101 + i].join('\t'); }).join('\n'), (x) => x.modul !== 'kerzen' || !x.texte.some((q) => /Leitzins/.test(q)));
  await fall('Regelkarte mit vier Werten: nicht vorausgewählt, Grund genannt', 'kontrollkarte', 'Tag\tWert\nMo\t5\nDi\t6\nMi\t7\nDo\t6', (x) => x.modul !== 'kontrollkarte' && /„Diese Darstellung“ bleibt leer: Mindestens fünf Werte nötig/.test(x.dialog) && x.fokus, { warte: 120 });
  await fall('Fokus liegt auf der ausgewählten Darstellung, auch nach dem Wechsel', 'balken', 'Region\tUmsatz\nNord\t12\nSüd\t9', (x) => x.fokus && x.modul === 'donut', { form: 'Donut' });
  /* Summen sind kein Zeitpunkt und kein Rang. 10 + 20 + 30 = 60 */
  await fall('Spalte Gesamt neben Jahren', 'linie', 'Region\t2023\t2024\t2025\tGesamt\nNord\t10\t20\t30\t60\nSüd\t5\t6\t7\t18', (x) => gleich(x.z.map((z) => z[0]), ['2023', '2024', '2025']) && /Nord steigt von 2023 bis 2025 um 200 Prozent auf 30/.test(x.titel) && /Nicht enthalten: Gesamt/.test(x.dialog));
  await fall('Zeile Summe unter Monaten', 'saeulen', 'Monat\tUmsatz\nJan\t20\nFeb\t22\nMrz\t27\nSumme\t69', (x) => x.z.length === 3 && /von Jan bis Mrz um 35 Prozent auf 27/.test(x.titel) && /Nicht enthalten: Summe/.test(x.dialog));
  await fall('Zeile Gesamt im Donut', 'donut', 'Region\tUmsatz\nNord\t300\nSüd\t390\nGesamt\t690', (x) => gleich(x.z, [['Nord', 300], ['Süd', 390]]) && x.texte.some((q) => /^690/.test(q)));
  await fall('Wasserfall ohne Art: die Schlusssumme wird erkannt', 'wasserfall', 'Position\tWert\nUmsatz 2024\t200\nPreis\t50\nMenge\t-20\nUmsatz 2025\t230', (x) => gleich(x.z, [['Umsatz 2024', 200, 'start'], ['Preis', 50, ''], ['Menge', -20, ''], ['Umsatz 2025', 230, 'ende']]) && /Umsatz 2025/.test(x.dialog.slice(-300)));
  /* Zeitpunkte: absteigend, unsortiert, als Zahl */
  for (const [l, von, bis] of [[['Dez 25', 'Nov 25', 'Okt 25'], 'Okt 25', 'Dez 25'], [['Mar-26', 'Feb-26', 'Jan-26'], 'Jan-26', 'Mar-26'], [['KW 03/2026', 'KW 02/2026', 'KW 01/2026'], 'KW 01/2026', 'KW 03/2026'], [['2025-Q4', '2025-Q3', '2025-Q2'], '2025-Q2', '2025-Q4'], [['3/31/2026', '2/28/2026', '1/31/2026'], '1/31/2026', '3/31/2026'], [['2025 (Prognose)', '2024', '2023'], '2023', '2025 (Prognose)'], [['Dezember', 'November', 'Oktober'], 'Oktober', 'Dezember'], [['2023', '2025', '2022'], '2022', '2025']]) { const v = l[0] === '2023' ? [120, 150, 100] : [150, 120, 100]; await fall('Titel von ' + von + ' bis ' + bis, 'balken', 'Zeit\tUmsatz\n' + l.map((q, i) => q + '\t' + v[i]).join('\n'), (x) => x.titel === 'Umsatz steigt von ' + von + ' bis ' + bis + ' um 50 Prozent auf 150'); }
  await fall('Monate als Zahlen: Verlauf', 'saeulen', 'Monat\tUmsatz\n1\t200\n2\t230\n3\t260', (x) => gleich(x.z[0], ['1', 200]) && x.titel === 'Umsatz steigt von Monat 1 bis Monat 3 um 30 Prozent auf 260');
  await fall('Namen sind keine Monate', 'balken', 'Name\tAbschlüsse\nMartin\t12\nJan\t9\nAugust\t7\nMaika\t5', (x) => x.titel === 'Martin liegt mit 12 vor Jan mit 9');
  /* leere Spalten, Titelzeile, ohne Überschrift */
  await fall('Leere Zwischenspalte', 'saeulen', 'Region\t\tUmsatz\nNord\t\t12\nSüd\t\t9', (x) => gleich(x.sp, ['Region', 'Umsatz']) && /Nord liegt/.test(x.titel));
  await fall('Leere Spalte mit Überschrift wird genannt', 'saeulen', 'Region\tPlan\tIst\nNord\t12\t\nSüd\t9\t', (x) => /Nicht enthalten: Ist/.test(x.dialog));
  await fall('Titelzeile über der Tabelle', 'saeulen', 'Umsatz nach Region\t\t\nRegion\t2024\t2025\nNord\t10\t20\nSüd\t30\t40', (x) => gleich(x.sp, ['Region', '2024', '2025']) && gleich(x.z, [['Nord', 10, 20], ['Süd', 30, 40]]));
  await fall('Ohne Überschrift heißt die Reihe Wert', 'saeulen', 'Januar\t10\nFebruar\t12\nMärz\t15', (x) => x.sp[1] === 'Wert' && /^Wert steigt von Januar bis März/.test(x.titel));
  /* Einheiten */
  await fall('„(m)“ ist keine Einheit', 'radialbalken', 'Verein\tMitglieder (m)\nA\t300\nB\t200\nC\t100', (x) => !x.f.einheit);
  await fall('„in Jahren“ wird zu Jahre', 'radialbalken', 'Name\tAlter in Jahren\nA\t30\nB\t20\nC\t10', (x) => x.f.einheit === 'Jahre');
  for (const [k, e] of [['Umsatz Mio. €', 'Mio. €'], ['Umsatz in TEUR', 'TEUR'], ['Umsatz (T€)', 'T€']]) await fall('Einheit aus „' + k + '“', 'radialbalken', 'Region\t' + k + '\nA\t30\nB\t20\nC\t10', (x) => x.f.einheit === e);
  /* Kreuztabelle auf einer Form mit einer Reihe: zusammengesetzte Namen statt nur der ersten Reihe */
  await fall('Balken mit zwei Beschriftungen', 'balken', 'Region\tProdukt\tUmsatz\nNord\tA\t10\nNord\tB\t20\nSüd\tA\t30\nSüd\tB\t40', (x) => x.z.length === 4 && x.z.some((z) => gleich(z, ['Süd, B', 40])));
  /* Reiter Daten: eigene Einheit bleibt beim zweiten Einfügen, Spalten nach Überschrift */
  const rd = await p.evaluate(async () => { const A = GS.App, w = (ms) => new Promise((r) => setTimeout(r, ms)), ein = async (t) => { GS.Inspektor.datenDialog(A.g()); await w(60); const f = document.querySelector('#dx-txt'); f.value = t; f.dispatchEvent(new Event('input', { bubbles: true })); [...document.querySelectorAll('.dlg-hg button')].find((x) => /Übernehmen/.test(x.textContent)).click(); await w(80); }, neu = async (k) => { const g = GS.neueGrafik(k); A.commit(() => { A.p.grafiken = [g]; A.cur = g.id; A.tab = 'daten'; }, { was: 'alles' }); await w(120); };
    await neu('treemap'); const o = {}; await ein('G\tE\tW\nN\tA\t12\nS\tB\t9'); A.commit(() => { A.g().felder.einheit = 'Tsd. Euro'; }); await ein('G\tE\tW\nN\tA\t13\nS\tB\t10'); o.einheit = A.g().felder.einheit;
    await neu('kerzen'); await ein('Datum\tSchluss\tEröffnung\tHoch\tTief\n01.06.2026\t101\t100\t103\t98\n02.06.2026\t102\t101\t104\t99'); o.kerze = A.g().daten.zeilen[0]; o.sp = A.g().daten.spalten.map((s) => s.k); return o; });
  ok('Reiter Daten: eigene Einheit bleibt beim Aktualisieren', rd.einheit === 'Tsd. Euro', js(rd)); ok('Reiter Daten: Spalten nach Überschrift', gleich(rd.kerze.slice(0, 5), ['01.06.2026', 100, 103, 98, 101]), js(rd));
  /* Reihenlauf: jede Form mit eigenen Überschriften, dazu eine fremde Spalte an verschiedenen Stellen und umgekehrte Spaltenfolge */
  const reihe = await p.evaluate(() => { const N = GS.Inspektor, Z = GS.Buehne, o = {}, ab = {}; const txt = (r) => r.map((c) => (/[\t\n"]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c)).join('\t'), j = (z) => JSON.stringify(z.map((v) => { const r = v.map((x) => (x == null ? '' : x)); while (r.length && r[r.length - 1] === '') r.pop(); return r; }));
    for (const [art, f] of [['Zahl hinten', (r, i) => r.concat(i ? String(i * 7) : 'Fremdzahl')], ['Zahl vorn', (r, i) => [i ? String(i * 7) : 'Fremdzahl'].concat(r)], ['Text hinten', (r, i) => r.concat(i ? 'Notiz ' + i : 'Bemerkung')], ['umgekehrt', (r) => r.slice().reverse()]]) { o[art] = [0, 0]; ab[art] = [];
      for (const k of GS.MODUL_ORDER) { const m = GS.MODULE[k], g = GS.neueGrafik(k); if (!g.daten || !g.daten.zeilen.length || m.daten.frei) continue; const zl = [g.daten.spalten.map((s) => s.label || s.k)].concat(g.daten.zeilen.map((z) => g.daten.spalten.map((s, i) => (typeof z[i] === 'number' ? N.zahlText(z[i]) : String(z[i] == null ? '' : z[i]))))), t = Z.erkennen(zl.map((r, i) => txt(f(r, i))).join('\n')); if (!t || t.art !== 'tabelle' || !Z.erkennen(zl.map(txt).join('\n')).roh) continue; o[art][1]++; const e = Z.eigene(g, t); if (e && j(e.daten.zeilen) === j(g.daten.zeilen)) o[art][0]++; else ab[art].push(k); } } return { o, ab }; });
  for (const a of Object.keys(reihe.o)) ok('Reihenlauf ' + a + ': Zuordnung nach Überschrift', reihe.o[a][0] >= reihe.o[a][1] * 0.97, reihe.o[a].join(' von ') + (reihe.ab[a].length ? ', abweichend: ' + reihe.ab[a].slice(0, 12).join(', ') : ''));

  /* ================================================================ 7 Fremde Überschriften, Zeit neben Namen, Summen */
  /* Trifft eine Überschrift, behalten die übrigen Zahlenspalten ihren Platz der Reihe nach */
  const spalte = (x, i) => x.z.map((z) => z[i]);
  await fall('Zustimmungsskala mit anderen Bezeichnungen: alle fünf Stufen', 'likert', 'Aussage\tstimme gar nicht zu\tstimme nicht zu\tteils/teils\tstimme zu\tstimme voll zu\nFührung\t5\t15\t20\t30\t30\nTeam\t10\t10\t20\t40\t20', (x) => x.modul === 'likert' && gleich(x.z[0], ['Führung', 5, 15, 20, 30, 30]));
  await fall('Zustimmungsskala absteigend', 'likert', 'Aussage\tstimme voll zu\tstimme zu\tteils/teils\tstimme nicht zu\tstimme gar nicht zu\nFührung\t30\t35\t20\t10\t5', (x) => gleich(x.z[0], ['Führung', 5, 10, 20, 35, 30]));
  await fall('Zustimmungsskala englisch, absteigend', 'likert', 'Statement\tStrongly agree\tAgree\tNeutral\tDisagree\tStrongly disagree\nLeadership\t30\t35\t20\t10\t5', (x) => gleich(x.z[0], ['Leadership', 5, 10, 20, 35, 30]));
  for (const [m, text, soll] of [
    ['spinne', 'Kriterium\tIst\tZiel\nA\t3\t4\nB\t2\t5\nC\t4\t4', ['A', 3, 4]], ['reifegrad', 'Dimension\tIst\tSoll\nA\t2\t4\nB\t3\t5\nC\t3\t4', ['A', 2, 4, '']],
    ['wertstrom', 'Schritt\tBearbeitungszeit\tWartezeit\nA\t5\t60\nB\t8\t120\nC\t4\t30', ['A', 5, 60]], ['residuallast', 'Stunde\tVerbrauch\tWind\tSolar\n0\t50\t20\t0\n6\t55\t18\t5\n12\t70\t15\t30\n18\t65\t22\t4\n21\t60\t20\t0', ['0', 50, 20, 0]],
    ['alter', 'Altersklasse\tSehr hoch\tHoch\tMittel\tGering\n0 bis 30 Tage\t2\t5\t9\t12\nüber 30 Tage\t1\t3\t4\t6', ['0 bis 30 Tage', 2, 5, 9, 12]],
    ['pvm', 'Produkt\tMenge 2024\tPreis 2024\tMenge aktuell\tPreis aktuell\nA\t100\t10\t120\t11\nB\t50\t20\t45\t22', ['A', 100, 10, 120, 11]],
    ['forest', 'Studie\tEffekt\tKI unten\tKI oben\nA\t0,8\t0,6\t1,1\nB\t0,7\t0,5\t0,9', ['A', 0.8, 0.6, 1.1]], ['rangliste', 'Name\tWert\tVorjahr\nA\t12\t10\nB\t9\t11', ['A', 12, 10]],
    ['bullet', 'Kennzahl\tIst\tPlan\nA\t80\t90\nB\t60\t50', ['A', 80, 90]], ['businesscase', 'Jahr\tInvestitionskosten\tLaufende Kosten\tNutzen\n2026\t5\t1\t0\n2027\t0\t1\t4\n2028\t0\t1\t5', ['2026', 5, 1, 0]],
    ['faecher', 'Zeitpunkt\tIst\tBasis\tOptimistisch\tPessimistisch\nJan\t10\t\t\t\nFeb\t12\t12\t12\t12\nMrz\t\t14\t16\t11', ['Mrz', '', 14, 16, 11]],
    ['gebaeudepfad', 'Gebäude\tkg CO₂/m²\tFläche (m²)\tSanierungsjahr\tnach Sanierung\nHaus A\t60\t1000\t2030\t10\nHaus B\t40\t2000\t2035\t12\nHaus C\t25\t1500\t2032\t8', ['Haus A', 60, 1000, 2030, 10]],
    ['minderungspfad', 'Maßnahme\tStartjahr\tZieljahr\tMinderung in t\nWärmepumpe\t2026\t2030\t120\nPhotovoltaik\t2027\t2029\t80', ['Wärmepumpe', 2026, 2030, 120]],
    ['prognosen', 'Reihe\tPrognosejahr\tWert\nIst\t2023\t10\nIst\t2024\t12\nPrognose 2023\t2025\t15\nPrognose 2023\t2026\t18', ['Ist', 2023, 10]],
    ['zeitprofil', 'Tag\tZeit\tAnrufe\nMo\t8\t12\nMo\t9\t20\nDi\t8\t10\nDi\t9\t25', ['Mo', 8, 12]], ['regression', 'Jahr\tTemperatur\n2020\t9,1\n2021\t9,4\n2022\t9,3\n2023\t9,8\n2024\t10,1', ['1', 2020, 9.1]],
  ]) await fall('Der Reihe nach vollständig: ' + m, m, text, (x) => x.modul === m && x.z.some((z) => gleich(z.slice(0, soll.length), soll)));
  /* Messwerte sind keine Zeit, und Namen bleiben auf der Achse */
  for (const [m, text, namen, wert] of [
    ['saeulen', 'Land\tArbeitsstunden pro Jahr\tUrlaubstage\nDeutschland\t1850\t30\nUSA\t2080\t10\nJapan\t1950\t20', ['Deutschland', 'USA', 'Japan'], 1850], ['balken', 'Tarif\tKosten pro Jahr\tKosten pro Monat\nA\t1920\t160\nB\t2040\t170', ['A', 'B'], 1920],
    ['saeulen', 'Prozessschritt\tZeit\tKosten\nRüsten\t45\t120\nFräsen\t30\t300\nPrüfen\t12\t60', ['Rüsten', 'Fräsen', 'Prüfen'], 45], ['saeulen', 'Step\tTime\tCost\nCut\t45\t120\nMill\t30\t300\nTest\t12\t60', ['Cut', 'Mill', 'Test'], 45],
    ['saeulen', 'Person\tWoche\tStunden\nAnna\t38\t5\nBen\t40\t7\nCem\t35\t3', ['Anna', 'Ben', 'Cem'], 38], ['saeulen', 'Maschine\tBaujahr\tLaufstunden\nFräse\t2021\t1200\nPresse\t2009\t5800\nSäge\t2015\t3100', ['Fräse', 'Presse', 'Säge'], 1200],
    ['saeulen', 'Filiale\tEröffnungsjahr\tUmsatz\nBonn\t2001\t12\nKöln\t2011\t30\nAachen\t2018\t9', ['Bonn', 'Köln', 'Aachen'], 12], ['saeulen', 'Abteilung\tJahresumsatz\tMitarbeitende\nA\t1900\t12\nB\t2100\t14', ['A', 'B'], 1900],
  ]) await fall('Namen bleiben: ' + text.split('\n')[0].replace(/\t/g, ', '), m, text, (x) => gleich(spalte(x, 0), namen) && x.z[0][1] === wert && !/ von \S.* bis /.test(x.titel));
  await fall('Parallele Koordinaten behalten Name und Baujahr', 'parallel', 'Auto\tBaujahr\tPS\tVerbrauch\nA\t2019\t110\t5,4\nB\t2021\t150\t6,1\nC\t2015\t90\t4,9', (x) => x.modul === 'parallel' && gleich(x.z[0], ['A', 2019, 110, 5.4]));
  /* Summe, Nummer oder Zusatz neben einer Matrix */
  for (const [m, text] of [['heatmap', 'Abteilung\tJan\tFeb\tMrz\tSumme\nA\t1\t2\t3\t6\nB\t4\t5\t6\t15'], ['heatmap', 'Nr.\tTeam\tMo\tDi\tMi\tSumme\n1\tA\t1\t2\t3\t6\n2\tB\t4\t5\t6\t15'], ['heatmap', 'Abteilung\tLeitung\tJan\tFeb\tMrz\nA\tKim\t1\t2\t3\nB\tLee\t4\t5\t6'], ['treemap', 'Region\tHardware\tSoftware\tGesamt\nNord\t10\t20\t30\nSüd\t30\t5\t35'], ['vielfache', 'Region\tJan\tFeb\tMrz\tSumme\nNord\t1\t2\t3\t6\nSüd\t4\t5\t6\t15']])
    await fall('Matrix bleibt ' + m + ': ' + text.split('\n')[0].replace(/\t/g, ', '), m, text, (x) => x.modul === m && x.z.length === (m === 'treemap' ? 4 : 6) && !js(x.z).match(/Summe|Gesamt|Kim/) && /Nicht enthalten: /.test(x.dialog));
  /* Jahr und Monat in zwei Spalten: eine durchgehende Zeitachse */
  await fall('Jahr und Monat, ein Jahr', 'linie', 'Jahr\tMonat\tUmsatz\n2025\tJan\t100\n2025\tFeb\t120\n2025\tMrz\t155', (x) => x.z.length === 3 && x.z[0].length === 2 && /Umsatz steigt von Jan 2025 bis Mrz 2025 um 55 Prozent auf 155/.test(x.titel));
  await fall('Jahr und Monat, zwei Jahre, Monate als Zahl', 'saeulen', 'Jahr\tMonat\tUmsatz\n2024\t11\t100\n2024\t12\t120\n2025\t1\t130\n2025\t2\t150', (x) => x.z.length === 4 && x.z[0].length === 2 && / steigt von 11\.2024 bis 02\.2025 um 50 Prozent/.test(x.titel));
  await fall('Monat vor Jahr, zwei Werte', 'linie', 'Monat\tJahr\tUmsatz\tKosten\nNov\t2024\t10\t5\nDez\t2024\t11\t5\nJan\t2025\t12\t6', (x) => x.z.length === 3 && x.z[0].length === 3 && / von Nov 2024 bis Jan 2025 /.test(x.titel));
  await fall('Jahr, Quartal und Region', 'linie', 'Jahr\tQuartal\tRegion\tUmsatz\n2024\t4\tNord\t10\n2024\t4\tSüd\t5\n2025\t1\tNord\t12\n2025\t1\tSüd\t6', (x) => gleich(x.sp.slice(1), ['Nord', 'Süd']) && gleich(x.z, [['Q4 2024', 10, 5], ['Q1 2025', 12, 6]]));
  /* Zeit rückwärts */
  await fall('Kalenderwochen rückwärts', 'saeulen', 'KW\tTickets\n14\t80\n13\t60\n12\t50\n11\t40', (x) => /steigt von KW 11 bis KW 14 um 100 Prozent/.test(x.titel));
  await fall('Zeitstempel rückwärts', 'linie', 'Zeitpunkt\tLast\n03.12.2025 10:00\t30\n02.12.2025 10:00\t20\n01.12.2025 10:00\t10', (x) => /steigt von 01\.12\.2025 10:00 bis 03\.12\.2025 10:00/.test(x.titel));
  /* Rollen mit Zusatz in der Überschrift */
  for (const h of ['Ist 2025\tPlan 2025', 'Umsatz Ist\tUmsatz Plan', 'Ist-Stunden\tSoll-Stunden', 'Actual 2025\tBudget 2025', 'Ist\tZiel']) await fall('Plan und Ist aus „' + h.replace(/\t/g, ', ') + '“', 'planist', 'Bereich\t' + h + '\nA\t90\t100\nB\t120\t110\nC\t80\t85', (x) => x.modul === 'planist' && gleich(x.z[0], ['A', 100, 90]));
  /* Nummern und Ränge */
  await fall('Wiederholte Kostenstellen sind keine Werte', 'linie', 'Kostenstelle\tMonat\tBetrag\n4711\tJan\t10\n4711\tFeb\t12\n4712\tJan\t20\n4712\tFeb\t18', (x) => gleich(x.sp.slice(1), ['4711', '4712']) && gleich(x.z, [['Jan', 10, 20], ['Feb', 12, 18]]));
  await fall('Rang ist keine Größe', 'balken', 'Rang\tName\tUmsatz\n1\tWeber\t50\n2\tKlein\t40\n3\tGroß\t30', (x) => gleich(x.z, [['Weber', 50], ['Klein', 40], ['Groß', 30]]) && /Nicht enthalten: Rang/.test(x.dialog));
  /* Summen in der Zeitachse */
  await fall('Jahressumme neben Quartalen', 'linie', 'Region\tQ1\tQ2\tQ3\tQ4\t2025\nNord\t10\t11\t12\t13\t46\nSüd\t5\t6\t7\t8\t26', (x) => x.z.length === 4 && /von Q1 bis Q4 um 30 Prozent auf 13/.test(x.titel) && /Nicht enthalten: 2025/.test(x.dialog));
  await fall('Quartale zwischen Monaten', 'saeulen', 'Monat\tUmsatz\nJan\t10\nFeb\t11\nMrz\t12\nQ1\t33\nApr\t13\nMai\t14\nJun\t15\nQ2\t42', (x) => x.z.length === 6 && /von Jan bis Jun um 50 Prozent auf 15/.test(x.titel));
  await fall('Zwischensumme ist kein Posten', 'balken', 'Posten\tBetrag\nMiete\t10\nStrom\t5\nZwischensumme\t15\nPersonal\t40\nReisen\t8', (x) => !js(x.z).includes('Zwischensumme') && /Personal liegt mit 40 vor Miete mit 10/.test(x.titel));
  /* Überschriften aus Zahlen */
  await fall('Kalenderwochen als Zahlen in der Überschrift', 'linie', 'KW\t1\t2\t3\t4\nNord\t5\t6\t7\t8\nSüd\t8\t8\t9\t9', (x) => gleich(x.sp.slice(1), ['Nord', 'Süd']) && /von KW 1 bis KW 4/.test(x.titel));
  await fall('Jahre über Werten um 2000', 'balken', 'Region\t2023\t2024\nNord\t1950\t2010\nSüd\t1900\t1980', (x) => !js(x.z).includes('Region') && x.z.length === 2);
  await fall('Zusammengesetzte Zeilen sind kein Verlauf', 'saeulen', 'Jahr\tRegion\tUmsatz\tKosten\n2024\tNord\t10\t5\n2024\tSüd\t20\t9\n2025\tNord\t14\t6\n2025\tSüd\t28\t11', (x) => !/ von .* bis /.test(x.titel));
  /* Pflichtspalten zuerst, Vergleiche nie der Reihe nach */
  await fall('Portfolio: Attraktivität vor Stärke, fremde Größe', 'portfolio', 'Geschäftsfeld\tAttraktivität\tWettbewerbsstärke\tUmsatz\nA\t70\t30\t12\nB\t40\t80\t30\nC\t55\t60\t18', (x) => gleich(x.z[0].slice(0, 4), ['A', 30, 70, 12]));
  await fall('Emissionsquellen: Menge vor der Kategorienummer', 'emissionsquellen', 'Quelle\tScope\tt CO2e\tVorjahr\nErdgas\t1\t120\t130\nStrom\t2\t300\t320\nReisen\t3 vor\t80\t60', (x) => x.modul === 'emissionsquellen' && gleich(x.z[0], ['Erdgas', '1', '', 120, 130]));
  await fall('Abweichung ist keine Grenze', 'bullet', 'Kennzahl\tZiel\tIst\tAbweichung\nA\t90\t80\t-10\nB\t50\t60\t10', (x) => gleich(x.z[0].slice(0, 4), ['A', 80, 90, '']) && /Nicht enthalten: Abweichung/.test(x.dialog));
  await fall('Monat und Jahr gemischt: zeitlich sortiert', 'linie', 'Monat\tJahr\tUmsatz\nJan\t2024\t100\nJan\t2025\t120\nFeb\t2024\t101\nFeb\t2025\t122', (x) => gleich(x.z.map((z) => z[0]), ['Jan 2024', 'Feb 2024', 'Jan 2025', 'Feb 2025']) && /von Jan 2024 bis Feb 2025 um 22 Prozent/.test(x.titel));
  await fall('Titel vergleicht keine Jahreszahlen', 'minderungspfad', 'Maßnahme\tStartjahr\tZieljahr\tMinderung\nWärmepumpe\t2026\t2030\t120\nPhotovoltaik\t2027\t2029\t80', (x) => /Wärmepumpe liegt mit 120 vor Photovoltaik mit 80/.test(x.titel));
  await fall('Titel: Ein Preis je Jahr ist eine Größe', 'saeulen', 'Tarif\tPreis pro Jahr\tPlätze\nKlein\t1900\t5\nGroß\t2100\t50', (x) => /Groß liegt mit 2\.100 vor Klein mit 1\.900/.test(x.titel));
  await fall('Titel vergleicht eine Reihe nicht mit sich selbst', 'prognosen', 'Reihe\tPrognosejahr\tWert\nIst\t2022\t9\nIst\t2023\t10\nPrognose 2023\t2025\t15\nPrognose 2023\t2026\t18', (x) => x.modul === 'prognosen' && !/Prognose 2023 liegt/.test(x.titel));
  await fall('Titel vergleicht keine Zeilennummern', 'balken', 'Umsatz pro Jahr\tKunden\n1950\t12\n2010\t15\n2080\t18', (x) => x.titel === '');
  await fall('Eine Einheit, die nur die Form vorgibt, nennt der Dialog', 'wertstrom', 'Schritt\tBearbeitungszeit\tWartezeit\nA\t5\t60\nB\t8\t120\nC\t4\t30', (x) => /Nicht aus Ihrer Tabelle:.*Tage/.test(x.dialog));
  await fall('Eine Einheit aus der Überschrift gehört zur Tabelle', 'wertstrom', 'Schritt\tBearbeitungszeit (Tage)\tWartezeit (Tage)\nA\t5\t60\nB\t8\t120\nC\t4\t30', (x) => x.modul === 'wertstrom' && !/Nicht aus Ihrer Tabelle:.*Tage/.test(x.dialog));
  /* Reiter Daten: überzählige und fremde Spalten vertauschen nichts */
  const rx = await p.evaluate(async () => { const w = (n) => new Promise((r) => setTimeout(r, n)), A = GS.App, o = {}; for (const [n, m, text] of [['sankey', 'sankey', 'Nach\tVon\tMenge\tAnteil\nB\tA\t50\t60\nC\tA\t30\t40'], ['planist', 'planist', 'Bereich\tIst\tZiel\nA\t90\t100\nB\t80\t85'], ['rang', 'rangliste', 'Name\tVorjahr\tWert\nA\t10\t12\nB\t11\t9']]) {
    const g = GS.neueGrafik(m); A.commit(() => { A.p.grafiken = [g]; A.cur = g.id; }, { was: 'alles' }); await w(30); GS.Inspektor.datenDialog(A.g()); const d = [...document.querySelectorAll('.dlg-hg')].pop(); d.querySelector('#dx-txt').value = text; d.querySelector('#dx-kopf').checked = true; d.querySelector('#dx-ersetzen').checked = true; [...d.querySelectorAll('button')].pop().click(); await w(40); o[n] = { z: A.g().daten.zeilen[0], t: (document.querySelector('.toast') || {}).textContent }; } return o; });
  ok('Reiter Daten: Flussrichtung stimmt auch mit einer Spalte zu viel', gleich(rx.sankey.z.slice(0, 3), ['A', 'B', 50]) && /Nicht enthalten: Anteil/.test(rx.sankey.t), js(rx.sankey)); ok('Reiter Daten: Ziel ist Plan', gleich(rx.planist.z, ['A', 100, 90]), js(rx.planist)); ok('Reiter Daten: Wert vor Vorjahr', gleich(rx.rang.z, ['A', 12, 10]), js(rx.rang));
  /* Überschriftenlauf: je Form nacheinander eine Überschrift durch eine fremde ersetzt, gleiche Reihenfolge */
  const lauf1 = await p.evaluate(() => { const N = GS.Inspektor, Z = GS.Buehne, ab = []; let n = 0, gut = 0; const q = (c) => (/[\t\n"]/.test(c) ? '"' + String(c).replace(/"/g, '""') + '"' : c), j = (z) => JSON.stringify(z.map((v) => { const r = v.map((x) => (x == null ? '' : x)); while (r.length && r[r.length - 1] === '') r.pop(); return r; }));
    for (const k of GS.MODUL_ORDER) { const m = GS.MODULE[k], g = GS.neueGrafik(k); if (!g.daten || !g.daten.zeilen.length || !m.daten || !m.daten.spalten) continue; const sp = g.daten.spalten, body = g.daten.zeilen.map((z) => sp.map((s, i) => (typeof z[i] === 'number' ? N.zahlText(z[i]) : String(z[i] == null ? '' : z[i])))), kopf = sp.map((s) => s.label || s.k), lauf = (kf) => { const t = Z.erkennen([kf].concat(body).map((r) => r.map(q).join('\t')).join('\n')), e = t && t.art === 'tabelle' ? Z.eigene(g, t) : null; return !!e && j(e.daten.zeilen) === j(g.daten.zeilen); };
      if (!lauf(kopf)) continue; m.daten.spalten.forEach((s, i) => { if (i >= kopf.length) return; n++; if (lauf(kopf.map((x, u) => (u === i ? 'Eigene Angabe' : x)))) gut++; else ab.push(k + ': ' + kopf[i]); }); } return { n, gut, ab }; });
  ok('Überschriftenlauf: Eine fremde Überschrift kostet keine Spalte', lauf1.n > 400 && lauf1.gut >= lauf1.n * 0.98, lauf1.gut + ' von ' + lauf1.n + ', abweichend: ' + lauf1.ab.slice(0, 40).join('; '));
  const lang = await p.evaluate(() => { try { return GS.Buehne.erkennen('Datum\tUmsatz\n' + Array.from({ length: 100000 }, (_, i) => 'K' + i + '\t' + (i % 97)).join('\n')).zeilen.length; } catch (e) { return String(e); } });
  ok('Sehr lange Tabelle: 100.000 Zeilen', lang === 100000, lang);

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const schlecht = erg.filter((e) => !e.ok).length; console.log(schlecht ? schlecht + ' Fehler' : 'Alle ' + erg.length + ' bestanden'); process.exit(schlecht ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
