// Vizfoo · Teilprüfung Werkzeuge: Prüfung, Exporte, Designs und Rahmen in Deutsch und Englisch
// Aufruf: node tests/teil-werkzeuge.js [--edition ORDNER]   (vorher: python3 build.py)
//   - Prüfung: Kacheln ohne Grafik, kein Fehlalarm bei bauartbedingt schrägen Linien, Orte statt interner Pfade; JSON einer Grafik mit Klassifizierung
//   - deutsche Prüfregeln liefern unverändert dieselben Befunde und Texte
//   - englische Inhalte: korrekte Texte ohne Fehlalarm (gleich viele Befunde wie die deutsche Fassung), typische Fehler erkannt
//   - englisches Projekt: SVG und HTML mit „Source:“, Sprache des Dokuments, meta.sprache in der Empfängerfassung
//   - Oberfläche auf Englisch: Prüfung, Exportdialog, Designmenü und Designeditor ohne deutsche Texte
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const OUT = path.join(__dirname, 'output'); fs.mkdirSync(OUT, { recursive: true });
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden, info: info || '' }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

/* Befunde der deutschen Regeln vor der Umstellung (Texte wörtlich); Quelle und Alternativtext der Verbindungen sind gewollt neu,
   ebenso die Warnung zu mitten getrennten Wörtern */
const DE_SOLL = [
  [['fehler', 'geviert', 'Geviertstrich: Doppelpunkt, Komma, Klammern oder Mitteltrennpunkt verwenden.'],
    ['warnung', 'versal', 'Versalschreibung „WICHTIG“: Hervorhebung nur fett. Abkürzungen ggf. in den Projekt-Einstellungen ergänzen.'],
    ['warnung', 'prozent', 'Prozentzeichen ohne Leerzeichen („12 %“ statt „12%“).'],
    ['hinweis', 'minus', 'Bindestrich als Minuszeichen: typografisches Minus „−“ verwenden.'],
    ['warnung', 'zahl', 'Englisches Zahlenformat vermutet: Dezimalkomma verwenden („3,5“).'],
    ['hinweis', 'strich', 'Freistehender Bindestrich als Gedankenstrich: Doppelpunkt, Komma oder Klammern verwenden.'],
    ['warnung', 'titel', 'Titel wirkt wie eine Themenüberschrift: Kernaussage als vollständigen Satz formulieren.'],
    ['warnung', 'quelle', 'Datendiagramm ohne Quelle oder Kennzeichnung.'],
    ['hinweis', 'alt', 'Kein eigener Alternativtext; der automatische Text wird verwendet.'],
    ['hinweis', 'bildunterschrift', '3 von 3 Schritten ohne Bildunterschrift: für Video, Präsentation mit Untertiteln und Lesefassung im Reiter „Schritte“ ergänzen.']],
  [['hinweis', 'bildunterschrift', '3 von 3 Schritten ohne Bildunterschrift: für Video, Präsentation mit Untertiteln und Lesefassung im Reiter „Schritte“ ergänzen.']],
  [['warnung', 'kennung', 'Verbindungen 1: Kennung „gibtsnicht“ gibt es nicht; die Verbindung wird nicht gezeichnet.'],
    ['hinweis', 'alt', 'Kein eigener Alternativtext; der automatische Text wird verwendet.'],
    ['hinweis', 'bildunterschrift', '5 von 5 Schritten ohne Bildunterschrift: für Video, Präsentation mit Untertiteln und Lesefassung im Reiter „Schritte“ ergänzen.']]
];
const SCHREIB = ['geviert', 'versal', 'prozent', 'minus', 'zahl', 'strich', 'titel', 'anfuehrung', 'titelschreibung', 'laenge', 'quelle'];

(async () => {
  const t0 = Date.now();
  const b = require('./browser-de')(await chromium.launch());
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(30000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Vizfoo · Teilprüfung Werkzeuge: ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  await p.evaluate(() => { window.__dl = []; GS.App.download = (blob, name) => window.__dl.push({ blob, name }); GS.spracheSetzen('de', false); });
  const dateien = async () => p.evaluate(async () => { const r = []; for (const d of window.__dl) r.push({ name: d.name, text: await d.blob.text() }); window.__dl = []; return r; });

  /* ---------------------------------------------------------------- 1 Deutsche Regeln unverändert */
  const de = await p.evaluate(async () => {
    const P = GS.Pruefung, A = GS.App;
    const g1 = GS.neueGrafik('saeulen'); g1.titel = 'Umsatz — Übersicht'; g1.untertitel = 'WICHTIG: Anteil 12% und -5 Punkte, Wachstum 3.5 % - stark'; g1.quelle = ''; g1.kennzeichnung = '';
    const g2 = GS.neueGrafik('linie'); g2.titel = 'Die Kosten sinken seit Juli um 12 % unter den Zielwert'; g2.quelle = 'Controlling, eigene Auswertung'; g2.alt = 'Eigener Text';
    const g3 = GS.neueGrafik('c4'); g3.felder.kanten[0].von = 'gibtsnicht';
    const proj = Object.assign({}, A.p, { meta: Object.assign({}, A.p.meta, { sprache: 'de' }) });
    const out = [];
    for (const [i, g] of [g1, g2, g3].entries()) out.push((await P.grafik(g, i, proj)).filter((x) => x.regel !== 'beispieltext' && x.regel !== 'trennung').map((x) => [x.sev, x.regel || '', x.msg]));   /* Trennung hängt von Schrift und Design der Edition ab */
    const alt = GS.altText(Object.assign({}, g3, { alt: '' }));
    return { out, alt };
  });
  const deText = JSON.stringify(de.out), deSoll = JSON.stringify(DE_SOLL);
  ok('Deutsche Prüfregeln liefern dieselben Befunde und Texte', deText === deSoll, deText === deSoll ? DE_SOLL.reduce((s, l) => s + l.length, 0) + ' Befunde wörtlich gleich' : deText.slice(0, 400));
  ok('Alternativtext nennt Beschriftungen der Verbindungen', /Verbindungen: nutzt \(HTTPS\)/.test(de.alt) && /Quelle: /.test(de.alt), de.alt.slice(-140));

  /* ---------------------------------------------------------------- 2 Englische Regeln: kein Fehlalarm, typische Fehler erkannt */
  const en = await p.evaluate(async (SCHREIB) => {
    const P = GS.Pruefung, A = GS.App;
    const projVon = (l) => Object.assign({}, A.p, { meta: Object.assign({}, A.p.meta, { sprache: l, abkuerzungen: '' }) });
    const bau = (key, t) => { const g = GS.neueGrafik(key); Object.assign(g, { titel: t.titel, untertitel: t.untertitel, quelle: t.quelle, kennzeichnung: '', alt: t.alt || '', schritte: t.schritte || [] }); Object.assign(g.felder, t.felder || {}); if (t.zeilen) g.daten.zeilen = t.zeilen; return g; };
    /* gleiche Grafiken mit korrekten Texten in beiden Sprachen */
    const paare = [
      { de: { titel: 'Kritische Schwachstellen werden seit dem zweiten Quartal schneller geschlossen', untertitel: 'Offene Befunde nach Schweregrad, Q1 bis Q4 2026, Anzahl', quelle: 'Schwachstellenscanner, Beispieldaten', zeilen: [['Q1 2026', 42, 118], ['Q2 2026', 57, 131], ['Q3 2026', 71, 140], ['Q4 2026', 78, 152]], alt: 'Säulen je Quartal.' },
        en: { titel: 'Critical vulnerabilities are closed faster since the second quarter', untertitel: 'Open findings by severity, Q1 to Q4 2026, number', quelle: 'Vulnerability scanner, sample data', zeilen: [['Q1 2026', 42, 118], ['Q2 2026', 57, 131], ['Q3 2026', 71, 140], ['Q4 2026', 78, 152]], alt: 'Columns per quarter.' }, key: 'saeulen' },
      { de: { titel: 'Die Eindämmung dauert seit Juli kürzer als der Zielwert von 8 Stunden', untertitel: 'Mittlere Zeit bis zur Eindämmung (MTTC) in Stunden, 2026', quelle: 'Vorfallsystem, eigene Auswertung', felder: { zielText: 'Ziel 8 Stunden', schwelleText: 'Eskalation ab 12 Stunden', einheit: 'h' }, alt: 'Linie.' },
        en: { titel: 'Containment has stayed below the 8-hour target since July', untertitel: 'Mean time to contain (MTTC) in hours, 2026', quelle: 'Incident system, own analysis', felder: { zielText: 'Target 8 hours', schwelleText: 'Escalation from 12 hours', einheit: 'h' }, alt: 'Line.' }, key: 'linie' },
      { de: { titel: 'Phishing bleibt mit 148 Fällen der häufigste Einstieg für Angriffe', untertitel: 'Bestätigte Vorfälle nach Einstiegsvektor, 2026, Anteil 38,5 % und Kosten 1.234,5 Tsd. Euro', quelle: 'Lagebild „Sicherheit“, Stand Juni', felder: { hebe: 'Phishing' }, zeilen: [['Phishing', 148], ['Gestohlene Zugangsdaten', 96], ['Fehlkonfiguration', 54]], alt: 'Balken.' },
        en: { titel: 'Phishing remains the most common way in, with 148 cases', untertitel: 'Confirmed incidents by entry vector, 2026, share 38.5% and cost USD 1,234.5 thousand, EBITDA impact −3%', quelle: 'Security report “Status”, as of June', felder: { hebe: 'Phishing' }, zeilen: [['Phishing', 148], ['Stolen credentials', 96], ['Misconfiguration', 54]], alt: 'Bars.' }, key: 'balken' },
      { de: { titel: 'Kosten sinken um 8 %', untertitel: 'Betriebskosten je Monat in Mio. Euro', quelle: 'Controlling', schritte: [{ titel: 'Ausgangslage', text: 'Die Kosten lagen im Januar bei 3,2 Mio. Euro.' }] },
        en: { titel: 'Costs fell 8%', untertitel: 'Operating costs per month in USD million', quelle: 'Controlling', schritte: [{ titel: 'Starting point', text: 'Costs stood at USD 3.2 million in January.' }] }, key: 'saeulen' }
    ];
    const zaehle = async (l) => { const proj = projVon(l), r = []; for (const [i, x] of paare.entries()) r.push(...(await P.grafik(bau(x.key, x[l]), i, proj))); return r.filter((x) => SCHREIB.includes(x.regel)); };
    const deB = await zaehle('de'), enB = await zaehle('en');
    /* typische Fehler in englischem Text */
    const fall = async (t, l) => (await P.grafik(bau('saeulen', Object.assign({ untertitel: '', quelle: 'Source', alt: 'x' }, t)), 0, projVon(l || 'en'))).map((x) => x.regel);
    const faelle = {
      zahlProzent: await fall({ titel: 'Revenue grew by 12,5 % in the third quarter', untertitel: 'Cost of 1.234,5 units and 3,5 Mio' }),
      anfuehrung: await fall({ titel: 'The „Phoenix“ program cuts response times in half' }),
      titleCase: await fall({ titel: 'Revenue Grows Faster Than Costs In All Regions' }),
      geviert: await fall({ titel: 'Revenue grows in all regions — costs stay flat' }),
      thema: await fall({ titel: 'Revenue by region' }),
      verb: await fall({ titel: 'Costs fell 8%' }),
      eigennamen: await fall({ titel: 'Microsoft Azure and Google Cloud lead the European market' }),
      versalEn: await fall({ titel: 'EBITDA and CAGR improve while EMEA stays flat in 2026' }),
      deProzent: await fall({ titel: 'Die Kosten sinken seit Juli um 12% unter den Zielwert', untertitel: 'Wachstum 3.5 %' }, 'de'),
      enOhne: await fall({ titel: 'Costs have fallen 12% below the target since July', untertitel: 'Growth 3.5% and 1,234.5 units' })
    };
    /* Korrekturen */
    const fix = (regel, v, l) => { const x = null; void x; const t = { titel: v }; return P.grafik(bau('saeulen', Object.assign({ untertitel: '', quelle: 'Source', alt: 'x' }, t)), 0, projVon(l || 'en')).then((r) => { const f = r.find((y) => y.regel === regel && y.fix); return f ? f.fix(v) : null; }); };
    const korr = {
      zahl: await fix('zahl', 'Revenue grew by 12,5 % and 1.234,5 units in the quarter'),
      prozent: await fix('prozent', 'Revenue grew by 12.5 % in the third quarter'),
      anfuehrung: await fix('anfuehrung', 'The „Phoenix“ program cuts response times in half')
    };
    return { de: deB.map((x) => x.regel + ': ' + x.msg), en: enB.map((x) => x.regel + ': ' + x.msg), faelle, korr };
  }, SCHREIB);
  ok('Korrekte englische Texte ohne Fehlalarm', en.en.length === 0 && en.en.length === en.de.length, 'Englisch ' + en.en.length + ', Deutsch ' + en.de.length + ' Schreibbefunde' + (en.en.length ? ': ' + en.en.join(' | ') : '') + (en.de.length ? ' | DE: ' + en.de.join(' | ') : ''));
  const F = en.faelle, hat = (l, r) => l.includes(r);
  const faelleOk = hat(F.zahlProzent, 'zahl') && hat(F.zahlProzent, 'prozent') && hat(F.anfuehrung, 'anfuehrung') && hat(F.titleCase, 'titelschreibung') && hat(F.geviert, 'geviert') && hat(F.thema, 'titel') &&
    !hat(F.verb, 'titel') && !hat(F.verb, 'prozent') && !hat(F.eigennamen, 'titelschreibung') && !hat(F.versalEn, 'versal') && hat(F.deProzent, 'prozent') && hat(F.deProzent, 'zahl') && !F.enOhne.some((r) => ['zahl', 'prozent', 'titel', 'versal'].includes(r));
  ok('Englische Regeln erkennen typische Fehler', faelleOk, faelleOk ? 'Zahlenformat, Prozent, Anführungszeichen, Title Case, Geviertstrich, Thema statt Aussage' : JSON.stringify(F));
  const korrOk = en.korr.zahl === 'Revenue grew by 12.5 % and 1,234.5 units in the quarter' && en.korr.prozent === 'Revenue grew by 12.5% in the third quarter' && en.korr.anfuehrung === 'The “Phoenix” program cuts response times in half';
  ok('Englische Korrekturen', korrOk, korrOk ? '12,5 → 12.5, 1.234,5 → 1,234.5, 12.5 % → 12.5%, „…“ → “…”' : JSON.stringify(en.korr));

  /* ---------------------------------------------------------------- 3 Befundtexte in der Sprache der Oberfläche */
  const tx = await p.evaluate(() => {
    const P = GS.Pruefung;
    const x = { sev: 'warnung', vorlage: 'Versalschreibung {w}: Hervorhebung nur fett. Abkürzungen ggf. in den Projekt-Einstellungen ergänzen.', werte: { w: ['WICHTIG', 'ACHTUNG'] } };
    const k = { sev: 'warnung', vorlage: '{f} {i}: Kennung {k} gibt es nicht; die Verbindung wird nicht gezeichnet.', werte: { f: { modul: 'c4', text: 'Verbindungen' }, i: 2, k: ['x'] } };
    return { de: P.text(x, 'de'), en: P.text(x, 'en'), kEn: P.text(k, 'en'), fremd1: P.text({ msg: 'An 7 Stellen steht noch der Beispieltext der Vorlage: ersetzen oder löschen.' }, 'en'), fremd2: P.text({ msg: 'Unbekannte Meldung ohne Eintrag' }, 'en') };
  });
  const txOk = tx.de === 'Versalschreibung „WICHTIG“, „ACHTUNG“: Hervorhebung nur fett. Abkürzungen ggf. in den Projekt-Einstellungen ergänzen.' && tx.en === 'All caps “WICHTIG”, “ACHTUNG”: use bold for emphasis. Add abbreviations in the project settings if needed.' &&
    /^.+ 2: ID “x” does not exist/.test(tx.kEn) && /^7 places still contain/.test(tx.fremd1) && tx.fremd2 === 'Unbekannte Meldung ohne Eintrag';
  ok('Befundtexte je Sprache (Vorlage, Listen, fremde Meldungen)', txOk, txOk ? tx.en.slice(0, 60) + ' …' : JSON.stringify(tx));

  /* ---------------------------------------------------------------- 4 Englisches Projekt: Rahmen, SVG, HTML, CSV, Dateinamen */
  const ex = await p.evaluate(async () => {
    const A = GS.App, E = GS.Export, r = {};
    const vor = JSON.stringify(A.p);
    A.p.meta.sprache = 'en'; A.p.meta.vermerk = true; A.p.meta.klassifizierung = 'intern';
    /* Säulen und Linie mit ihrem Modulbeispiel (nicht im Beispielprojekt); der Stand wird am Ende zurückgesetzt */
    const hole = (k) => A.p.grafiken.find((x) => x.modul === k) || (A.p.grafiken.push(GS.neueGrafik(k)), A.p.grafiken[A.p.grafiken.length - 1]); const g = hole('saeulen'); g.quelle = 'Quelle: Vulnerability scanner'; g.alt = ''; A.cur = g.id; await A.ladeGrafik({ neu: true, morph: false });
    const lin = hole('linie');
    const sz = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p });
    r.quelle = (sz.els.find((e) => e.id === 'quelle') || {}).text; r.vermerk = (sz.els.find((e) => e.id === 'vermerk') || {}).text;
    await E.ausfuehren('svg', { welche: 'aktuell', zustand: 'ende' });
    r.csvEn = E.csv(lin);
    await E.ausfuehren('html', { welche: 'aktuell', stufe: 'texte', start: 'klick' });
    r.namen = { con: E.dname('CON', '.svg'), steuer: E.dname('Revenue\u0000 grew‮ …. ', '.png'), leer: E.dname('  ', '.pdf'), lang: E.dname('x'.repeat(120), '.svg').length };
    r.blatt = E.blattNamen(['Data', 'data', 'x'.repeat(40), 'a:b/c']);
    /* Deutsch zum Vergleich */
    A.p.meta.sprache = 'de';
    const sz2 = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p }); r.quelleDe = (sz2.els.find((e) => e.id === 'quelle') || {}).text; r.vermerkDe = (sz2.els.find((e) => e.id === 'vermerk') || {}).text;
    r.csvDe = E.csv(lin);
    A.p = A.normalize(JSON.parse(vor)); await A.ladeGrafik({ neu: true, morph: false });
    return r;
  });
  const fl = await dateien();
  const svg = fl.find((f) => f.name.endsWith('.svg')), csvs = fl.filter((f) => f.name.endsWith('.csv')), html = fl.find((f) => f.name.endsWith('.html'));
  const zeilen = (t) => String(t || '').replace(/^\uFEFF/, '').split('\r\n');
  ok('Rahmen in der Sprache der Grafiken', ex.quelle === 'Source: Vulnerability scanner' && ex.vermerk === 'Classification: internal' && ex.quelleDe === 'Quelle: Vulnerability scanner' && ex.vermerkDe === 'Klassifizierung: intern', [ex.quelle, ex.vermerk, ex.quelleDe, ex.vermerkDe].join(' | '));
  ok('SVG-Export eines englischen Projekts', !!svg && /Source: Vulnerability scanner/.test(svg.text) && /xml:lang="en"/.test(svg.text) && !/Quelle:/.test(svg.text), svg ? svg.name + ', ' + Math.round(svg.text.length / 1024) + ' KB' : 'keine Datei');
  const st = html && /<script type="application\/json" id="app-state">([\s\S]*?)<\/script>/.exec(html.text), state = st ? JSON.parse(st[1].replace(/\\u003c/g, '<')) : null;
  ok('Empfänger-HTML eines englischen Projekts', !!html && /<html lang="en">/.test(html.text) && /Loading …/.test(html.text) && state && state.projekt.meta.sprache === 'en', html ? html.name + ', meta.sprache ' + (state && state.projekt.meta.sprache) : 'keine Datei');
  const en2 = zeilen(ex.csvEn), de2 = zeilen(ex.csvDe);
  const csvOk = en2[0] === '"Data"' && en2[2] === '"Jan","14.2","9.1"' && de2[0] === '"Daten"' && de2[2] === '"Jan";"14,2";"9,1"' && csvs.length === 2 && /- Data\.csv$/.test(csvs[0].name) && /- Daten\.csv$/.test(csvs[1].name);
  ok('CSV je Sprache', csvOk, csvOk ? 'Englisch Komma und Dezimalpunkt, Deutsch Semikolon und Dezimalkomma' : JSON.stringify([en2.slice(0, 3), de2.slice(0, 3), csvs.map((c) => c.name)]));
  const nOk = ex.namen.con === '_CON.svg' && ex.namen.steuer === 'Revenue grew ….png' && ex.namen.leer === 'Graphic.pdf' && ex.namen.lang <= 84 && JSON.stringify(ex.blatt) === JSON.stringify(['Data', 'data 2', 'x'.repeat(31), 'a b c']);
  ok('Dateinamen und Blattnamen bereinigt', nOk, nOk ? 'reservierte Namen, Steuerzeichen, Punkte am Rand, Länge, doppelte Blätter' : JSON.stringify(ex.namen) + ' ' + JSON.stringify(ex.blatt));
  if (html) {
    const df = path.join(OUT, 'werkzeuge-empfaenger-en.html'); fs.writeFileSync(df, html.text);
    const q = await ctx.newPage(); const ef = []; q.on('pageerror', (e) => ef.push(e.message));
    await q.goto('file://' + df); const bereit = await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 }).then(() => true).catch(() => false);
    const em = bereit ? await q.evaluate(async () => { const A = GS.App, sz = await GS.resolve(A.g(), { theme: A.p.meta.gestaltung, projekt: A.p }); return { inhalt: GS.inhalt, modus: A.cfg.modus, lang: document.documentElement.lang, quelle: (sz.els.find((e) => e.id === 'quelle') || {}).text || '' }; }) : {};
    ok('Empfängerfassung öffnet in der Sprache des Projekts', bereit && em.inhalt === 'en' && em.modus === 'empfaenger' && /^Source: /.test(em.quelle) && !ef.length, ef.slice(0, 2).join(' | ') || ('Inhalt ' + em.inhalt + ', „' + em.quelle + '“'));
    await q.close();
  }

  /* ---------------------------------------------------------------- 4b Excel und Breite der PNG-Datei
     Excel: echte Arbeitsmappe (.xlsx, ZIP mit PK), ein Blatt je Tabelle, Kopfzeile fett, Zahlen als Zahlen, Schalter als Ja/Nein bzw. Yes/No;
     der eigene Import liest dieselben Werte. PNG: Breite im Exportdialog nach dem Format der Grafik. */
  const xl = await p.evaluate(async () => {
    const A = GS.App, E = GS.Export, r = { f: [] }, vor = JSON.stringify(A.p);
    for (const l of ['de', 'en']) {
      A.p.meta.sprache = l;
      const g = GS.neueGrafik('saeulen', true); g.felder.stapeln = true; g.felder.summe = false;
      window.__dl = []; const blob = await E.excel(g); const d = window.__dl[0]; window.__dl = [];
      const buf = await blob.arrayBuffer(), u = new Uint8Array(buf);
      if (!d || !/\.xlsx$/.test(d.name) || String.fromCharCode(u[0], u[1]) !== 'PK') { r.f.push(l + ': keine xlsx-Datei ' + (d && d.name)); continue; }
      const z = await JSZip.loadAsync(buf), s1 = await z.file('xl/worksheets/sheet1.xml').async('string');
      if (!/<c r="A1" t="inlineStr" s="1">/.test(s1)) r.f.push(l + ': Kopfzeile nicht fett');
      if (!/<c r="B2"><v>42<\/v><\/c>/.test(s1)) r.f.push(l + ': Zahl nicht als Zahl');
      const soll = E.tabellen(g), ist = await GS.Inspektor.xlsxLesen(buf);
      if (ist.map((b) => b.name).join() !== E.blattNamen(soll.map((b) => b.name)).join()) r.f.push(l + ': Blätter ' + ist.map((b) => b.name).join());
      const text = (v) => (typeof v === 'number' ? (l === 'en' ? String(v) : String(v).replace('.', ',')) : String(v == null ? '' : v));
      soll.forEach((b, i) => { const s = JSON.stringify([b.kopf].concat(b.zeilen).map((z2) => z2.map(text))), x = JSON.stringify((ist[i] || {}).zeilen); if (s !== x) r.f.push(l + ' ' + b.name + ': ' + x.slice(0, 120)); });
      const ein = soll.find((b) => b.zeilen.some((z2) => z2[1] === (l === 'en' ? 'Yes' : 'Ja')) && b.zeilen.some((z2) => z2[1] === (l === 'en' ? 'No' : 'Nein')));
      if (!ein) r.f.push(l + ': Schalter nicht als Ja/Nein');
      if (/(^|[;,])"(true|false)"/m.test(E.csv(g))) r.f.push(l + ': CSV mit true/false');
      window.__dl = [];
    }
    A.p = A.normalize(JSON.parse(vor));
    /* PNG: Breite je Format */
    const hole = (k) => A.p.grafiken.find((x) => x.modul === k) || (A.p.grafiken.push(GS.neueGrafik(k)), A.p.grafiken[A.p.grafiken.length - 1]); const g = hole('saeulen'); A.cur = g.id;
    const breiten = []; for (const fm of ['16:9', '4:3', 'A4']) { g.format = fm; E.dialog(); document.querySelector('.ex-dlg [data-f="png"]').click(); breiten.push([...document.querySelectorAll('#ex-o-scale option')].map((o) => o.textContent)); document.querySelectorAll('.dlg-hg').forEach((x) => x.remove()); }
    A.p = A.normalize(JSON.parse(vor)); await A.ladeGrafik({ neu: true, morph: false });
    r.png = breiten.map((b) => b[0] + ' / ' + b[1]);
    return r;
  });
  ok('Excel-Arbeitsmappe (xlsx) lässt sich wieder einlesen', !xl.f.length, xl.f.slice(0, 4).join(' | ') || 'PK, Blätter, Kopfzeile fett, Zahlen als Zahlen, Ja/Nein und Yes/No, Import liest dieselben Werte');
  const pngOk = xl.png.join(' | ') === '1-fach (1.920 Pixel breit) / 2-fach (3.840 Pixel breit) | 1-fach (1.440 Pixel breit) / 2-fach (2.880 Pixel breit) | 1-fach (1.754 Pixel breit) / 2-fach (3.508 Pixel breit)';
  ok('PNG-Auflösung nennt die Breite nach dem Format', pngOk, xl.png.join(' | '));

  /* ---------------------------------------------------------------- 5 Oberfläche auf Englisch */
  const DE_RE = /[äöüßÄÖÜ„]|\b(und|oder|der|die|das|den|dem|des|ein|eine|einen|mit|für|von|nicht|ist|sind|wird|werden|auf|bei|nach|aus|über|unter|nur|auch|als|wie|im|bis|ohne|je|Wert|Schritt|Grafik|Grafiken|Befunde|Quelle)\b/;
  const ui = await p.evaluate(async (src) => {
    const re = new RegExp(src), A = GS.App, out = {};
    const deutsch = (el) => { const f = []; if (!el) return ['(fehlt)']; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const s = n.textContent.trim(); if (s && re.test(s) && !n.parentElement.closest('svg, .vorschau, .de-bild')) f.push(s.slice(0, 80)); } el.querySelectorAll('[title],[aria-label],[placeholder]').forEach((x) => ['title', 'aria-label', 'placeholder'].forEach((a) => { const s = x.getAttribute(a); if (s && re.test(s)) f.push('@' + a + ': ' + s.slice(0, 80)); })); return f; };
    GS.spracheSetzen('en', false);
    try {
      /* Prüfung mit eigenen englischen Grafiken (Beispielprojekt bleibt unberührt) */
      const vor = JSON.stringify(A.p);
      A.p.meta.sprache = 'en';
      const g = GS.neueGrafik('saeulen'); Object.assign(g, { titel: 'Revenue by region', untertitel: 'Growth of 12,5 % — „Phoenix“', quelle: '', kennzeichnung: '' }); A.p.grafiken = [g]; A.cur = g.id;
      GS.Pruefung.befunde = null; A.tab = 'pruefung'; A.inspektorRendern(); await GS.Pruefung.rendern(document.querySelector('.inspektor'));
      const pb = document.querySelector('.pruef-box'); out.pruefung = deutsch(pb); out.pruefText = pb ? pb.textContent.slice(0, 200) : '';
      A.p = A.normalize(JSON.parse(vor)); GS.Pruefung.befunde = null; GS.Pruefung.cache.clear();
      /* Exportdialog: alle Formate durchklicken */
      GS.Export.dialog(); out.export = [];
      for (const f of GS.Export.FORMATE.map((x) => x[0])) { const btn = document.querySelector('.dlg [data-f="' + f + '"]'); if (btn) btn.click(); out.export.push(...deutsch(document.querySelector('.dlg .ex-dlg')).map((s) => f + ': ' + s)); }
      const kopf = document.querySelector('.dlg-kopf h2'); out.exportTitel = kopf ? kopf.textContent : '';
      out.export.push(...[...document.querySelectorAll('.dlg-fuss button')].map((x) => x.textContent).filter((s) => re.test(s)));
      document.querySelectorAll('.dlg-hg').forEach((d) => d.remove());
      /* Designmenü und Designeditor */
      const anker = document.querySelector('[data-act="design-menu"]') || document.body;
      GS.Design.menu(anker); out.menu = deutsch(document.querySelector('.design-menu')); document.querySelectorAll('.menu').forEach((m) => m.remove());
      GS.Design.oeffnen({}); await new Promise((r) => setTimeout(r, 400));
      const fein = document.querySelector('.de details.de-fein'); if (fein) fein.open = true;
      out.editor = deutsch(document.querySelector('.dlg.de-dlg')); out.editorTitel = (document.querySelector('.dlg.de-dlg h2') || {}).textContent;
      document.querySelectorAll('.dlg-hg').forEach((d) => d.remove()); GS.Design._vorschau = null;
      out.design = GS.Design.pruefen(GS.Design.erzeugen({ farben: ['#FFE600'], exakt: true }).theme).map((x) => x.text);
    } finally { GS.spracheSetzen('de', false); A.inspektorRendern(); }
    return out;
  }, DE_RE.source);
  /* „Schließen“ (Kreuz im Dialogkopf) liefert die Anwendung, nicht dieser Bereich */
  const frei = (l) => l.filter((s) => !/^@aria-label: Schließen$/.test(s));
  ok('Prüfung auf Englisch', !frei(ui.pruefung).length && /findings? in 1 graphic/.test(ui.pruefText), frei(ui.pruefung).slice(0, 4).join(' | ') || ui.pruefText.slice(0, 90));
  ok('Exportdialog auf Englisch (alle Formate)', !frei(ui.export).length && ui.exportTitel === 'Export', frei(ui.export).slice(0, 4).join(' | ') || 'Titel „' + ui.exportTitel + '“, ' + 12 + ' Formate');
  ok('Designmenü auf Englisch', !frei(ui.menu).length, frei(ui.menu).slice(0, 4).join(' | '));
  ok('Designeditor auf Englisch', !frei(ui.editor).length && ui.editorTitel === 'Custom design', frei(ui.editor).slice(0, 4).join(' | ') || ui.editorTitel);
  ok('Designprüfung auf Englisch', ui.design.length && !ui.design.some((s) => DE_RE.test(s)) && ui.design.some((s) => /4\.5:1/.test(s)), ui.design.slice(0, 2).join(' | '));

  /* ---------------------------------------------------------------- 6 Prüfung: Kacheln, schräge Linien, Orte; JSON-Export einer Grafik */
  const pr = await p.evaluate(async () => {
    const P = GS.Pruefung, A = GS.App, r = {};
    /* Kachel ohne Grafik im Projekt */
    const lb = GS.clone(A.p.grafiken.find((g) => g.modul === 'lagebild')); lb.felder.kacheln[1].grafik = 'gibtsnicht';
    const kb = (await P.grafik(lb, 0, A.p)).filter((x) => x.regel === 'kachelverweis');
    r.kachel = kb.map((x) => [x.sev, P.text(x, 'de'), P.text(x, 'en'), x.pfad]);
    /* Regel „Schräger Verbinder“: kein Fehlalarm in den eingebauten Beispielen, in beiden Sprachen */
    r.schraeg = [];
    for (const l of ['de', 'en']) {
      const proj = Object.assign({}, A.p, { meta: Object.assign({}, A.p.meta, { sprache: l }) });
      GS.inhaltFest(l);
      try { for (const k of GS.MODUL_ORDER) { if (k === 'lagebild') continue; const n = (await P.grafik(GS.neueGrafik(k, true), 0, proj)).filter((x) => x.regel === 'linie').length; if (n) r.schraeg.push(l + ':' + k + ' ' + n); } } finally { GS.inhaltFest(null); }
    }
    const dn = GS.neueGrafik('donut', true); dn.id = 'gdonut';
    const lb2 = { modul: 'lagebild', felder: { kacheln: [{ grafik: 'gdonut' }] } }, pj = { grafiken: [dn] };
    r.ausnahme = [P.schraegErlaubt({ modul: 'c4' }, {}, pj), P.schraegErlaubt({ modul: 'radialbaum' }, {}, pj), P.schraegErlaubt(lb2, { kachel: 0 }, pj), P.schraegErlaubt(lb2, {}, pj)];
    /* Orte statt interner Pfade */
    const c4 = GS.neueGrafik('c4'), orte = ['titel', 'daten.2.1', 'felder.kanten.0.von', 'schritte.1.text', 'extras.x1.text', 'felder.gibtsnicht', 'unbekannt'];
    r.ortDe = orte.map((x) => P.ort(c4, x));
    GS.spracheSetzen('en', false); try { r.ortEn = orte.map((x) => P.ort(c4, x)); r.ortLb = P.ort(lb, 'felder.kacheln.1'); } finally { GS.spracheSetzen('de', false); }
    /* JSON-Export der aktuellen Grafik behält Klassifizierung, Vermerk und Gestaltung; „Projekt ersetzen“ übernimmt sie */
    const vor = JSON.stringify(A.p), m = A.p.meta;
    m.klassifizierung = 'vertraulich'; m.vermerk = false;
    const eigen = GS.Design.erzeugen({ farben: ['#2A6F97'], exakt: true }); m.designs = [{ id: 'eigen-test', name: 'Test', rezept: eigen.rezept, theme: eigen.theme }]; m.gestaltung = 'eigen-test';
    const o = GS.Export.json('aktuell');
    r.meta = { k: o.meta.klassifizierung, v: o.meta.vermerk, g: o.meta.gestaltung, d: (o.meta.designs || []).map((d) => d.id).join(','), n: o.grafiken.length };
    A.auswahl = new Set(A.p.grafiken.slice(0, 3).map((g) => g.id)); r.auswahl = GS.Export.json('auswahl').grafiken.length; A.auswahl.clear();
    A.p = A.normalize(JSON.parse(vor));
    A.jsonUebernehmen(JSON.parse(JSON.stringify(o)));
    const knopf = [...document.querySelectorAll('.dlg-fuss .btn')].find((x) => x.classList.contains('primaer')); if (knopf) knopf.click();
    r.ersetzt = { k: A.p.meta.klassifizierung, v: A.p.meta.vermerk, g: A.p.meta.gestaltung, n: A.p.grafiken.length };
    A.undo(); r.zurueck = JSON.stringify(A.p) === vor;
    window.__dl = [];
    return r;
  });
  const kOk = pr.kachel.length === 1 && pr.kachel[0][0] === 'warnung' && pr.kachel[0][1] === 'Kachel 2 zeigt auf keine Grafik im Projekt.' && pr.kachel[0][2] === 'Tile 2 does not point to a graphic in this project.';
  ok('Prüfung: Kachel im Lagebild ohne Grafik im Projekt', kOk, kOk ? pr.kachel[0][2] : JSON.stringify(pr.kachel));
  const sOk = !pr.schraeg.length && JSON.stringify(pr.ausnahme) === JSON.stringify([false, true, true, false]);
  ok('Prüfung: kein Fehlalarm „Schräger Verbinder“ in den Beispielen der Module', sOk, sOk ? 'alle Module, Deutsch und Englisch; Ausnahme auch für Kacheln im Lagebild' : pr.schraeg.slice(0, 8).join(' | ') + ' ' + JSON.stringify(pr.ausnahme));
  const oOk = JSON.stringify(pr.ortDe) === JSON.stringify(['Aussage-Titel', 'Daten, Zeile 3, Spalte 2', 'Verbindungen, Eintrag 1: Von', 'Schritt 2, Bildunterschrift', 'Zusatzelement', '', '']) &&
    JSON.stringify(pr.ortEn) === JSON.stringify(['Action title', 'Data, row 3, column 2', 'Connections, item 1: From', 'Step 2, caption', 'Additional element', '', '']) && pr.ortLb === 'Tiles, item 2';
  ok('Prüfung: Orte als Bezeichnungen der Oberfläche statt interner Pfade', oOk, oOk ? pr.ortEn.slice(0, 3).join(' · ') : JSON.stringify([pr.ortDe, pr.ortEn, pr.ortLb]));
  const jOk = pr.meta.k === 'vertraulich' && pr.meta.v === false && pr.meta.g === 'eigen-test' && pr.meta.d === 'eigen-test' && pr.meta.n === 1 && pr.auswahl === 3 &&
    pr.ersetzt.k === 'vertraulich' && pr.ersetzt.v === false && pr.ersetzt.g === 'eigen-test' && pr.ersetzt.n === 1 && pr.zurueck;
  ok('JSON einer Grafik behält Klassifizierung, Vermerk und Gestaltung', jOk, jOk ? 'auch nach „Projekt ersetzen“; Umfang „Ausgewählte Grafiken“ exportiert 3' : JSON.stringify(pr.meta) + ' ' + JSON.stringify(pr.ersetzt) + ' ' + pr.auswahl + ' ' + pr.zurueck);
  /* Prüfung in englischer Oberfläche zeigt keine internen Pfade */
  const pfade = await p.evaluate(async () => {
    const A = GS.App; GS.spracheSetzen('en', false);
    try {
      const vor = JSON.stringify(A.p); A.p.meta.sprache = 'en';
      const g = GS.neueGrafik('saeulen'); Object.assign(g, { titel: 'Revenue by region', untertitel: 'Growth of 12,5 % — „Phoenix“', quelle: '', kennzeichnung: '' }); g.daten.zeilen[1][0] = 'Q2 — 2026'; A.p.grafiken = [g]; A.cur = g.id;
      GS.Pruefung.befunde = null; A.tab = 'pruefung'; A.inspektorRendern(); await GS.Pruefung.rendern(document.querySelector('.inspektor'));
      const orte = [...document.querySelectorAll('.pr-pfad')].map((x) => x.textContent);
      A.p = A.normalize(JSON.parse(vor)); GS.Pruefung.befunde = null; GS.Pruefung.cache.clear();
      return orte;
    } finally { GS.spracheSetzen('de', false); A.inspektorRendern(); }
  });
  const pOk = pfade.length > 0 && !pfade.some((x) => /^(titel|untertitel|quelle|fussnote|alt)$|^(felder|daten|schritte|extras)\./.test(x)) && pfade.includes('Action title') && pfade.some((x) => /^Data, row 2, column 1$/.test(x));
  ok('Prüfung auf Englisch ohne interne Pfade', pOk, [...new Set(pfade)].join(' · '));

  /* ---------------------------------------------------------------- 8 Befunde aus dem p&c-Test: Knotenüberlauf, Zufallstreffer, Annahme, Folienzahl, neues Projekt */
  const pc = await p.evaluate(async () => {
    const P = GS.Pruefung, A = GS.App, Z = GS.Buehne, E = GS.Export, r = {};
    const vor = JSON.stringify(A.p), reg = (l, k) => l.filter((x) => x.regel === k);
    /* Knoten einer freien Szene: zu langer Text wird als Überlauf gemeldet, das Beispiel bleibt ohne Befund */
    const sz = GS.neueGrafik('szene'); r.szOhne = reg(await P.grafik(sz, 0, A.p), 'ueberlauf').length;
    const kn = sz.szene.elemente.find((e) => e.typ === 'knoten'); sz.szene.layout = { art: 'raster', spalten: 6, zeilen: 5 }; kn.text = 'Kopie der Daten, getrennt gesichert und regelmäßig auf Wiederherstellbarkeit geprüft'; kn.untertext = 'außerhalb des Netzes, mit eigener Anmeldung und eigenem Schlüssel';
    r.szMit = reg(await P.grafik(sz, 0, A.p), 'ueberlauf').map((x) => x.el);
    /* Standortschema: zweizeilige Namen samt Statuszeile bleiben im Kasten */
    const so = GS.neueGrafik('standorte'); so.felder.standorte[0].text = 'Rechenzentrum Nordwest Ausweichstandort';
    r.standorte = reg(await P.grafik(so, 0, A.p), 'ueberlauf').length;
    /* Beispieltext: ein einzelnes gleiches Wort in einem sonst eigenen Eintrag ist kein Beispieltext */
    const ph = GS.neueGrafik('phasen'); r.phVoll = Z.offen(ph).filter((x) => x.offen).length;
    ph.titel = 'Eigener Titel als Satz'; ph.untertitel = 'Eigener Untertitel'; ph.quelle = 'Eigene Quelle';
    ph.felder.phasen.forEach((f, i) => { if (i !== 3) f.titel = 'Schritt ' + (i + 1); f.zeitraum = 'Quartal ' + (i + 1); f.ergebnis = 'Eigenes Ergebnis ' + (i + 1); f.inhalte = 'eigener Inhalt'; });
    r.phZufall = Z.offen(ph).filter((x) => x.offen).map((x) => x.bind);
    const ph2 = GS.neueGrafik('phasen'); ph2.felder.phasen[3].zeitraum = 'Quartal 4';
    r.phRest = Z.offen(ph2).some((x) => x.offen && x.bind === 'felder.phasen.3.titel');
    /* Annahme: Hinweis in der Prüfung, in beiden Sprachen */
    const an = GS.neueGrafik('saeulen'); an.kennzeichnung = 'annahme';
    r.annahme = reg(await P.grafik(an, 0, A.p), 'annahme').map((x) => [x.sev, x.pfad, P.text(x, 'de'), P.text(x, 'en')]);
    an.kennzeichnung = ''; r.annahmeOhne = reg(await P.grafik(an, 0, A.p), 'annahme').length;
    /* Folienzahl vorab entspricht der exportierten Datei, je Ablauf */
    A.p.grafiken = ['saeulen', 'phasen', 'szene', 'kamerafahrt'].filter((k) => GS.MODULE[k]).map((k) => GS.neueGrafik(k)); A.cur = A.p.grafiken[0].id;
    r.folien = [];
    for (const ablauf of ['anim', 'morph', 'ende']) {
      const o = { welche: 'alle', ablauf }, v = await E.pptxFolien(o);
      let ist = -1; try { const blob = await E.pptx(o); const zip = await JSZip.loadAsync(blob); ist = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length; } catch (e) { ist = String(e); }
      r.folien.push([ablauf, v.grafiken, v.folien, ist]);
    }
    /* Neues Projekt: ersetzt die Grafiken in einem Rückgängig-Schritt, Design bleibt */
    A.p = A.normalize(JSON.parse(vor)); A.aktualisieren('alles');
    const n0 = A.p.grafiken.length, t0 = A.p.meta.titel, d0 = A.p.meta.gestaltung;
    A.projektNeu([GS.neueGrafik('saeulen'), GS.neueGrafik('kpi')]);
    r.neu = { n: A.p.grafiken.length, titel: A.p.meta.titel, design: A.p.meta.gestaltung === d0, menue: A.mehrMenu()[0][0] };
    A.undo(); r.zurueck = { n: A.p.grafiken.length === n0, titel: A.p.meta.titel === t0 };
    r.leer = A.projektNeu([]).length;
    A.p = A.normalize(JSON.parse(vor)); P.befunde = null; P.cache.clear(); A.aktualisieren('alles');
    return r;
  });
  ok('Knoten: zu langer Text wird als Überlauf gemeldet', pc.szOhne === 0 && pc.szMit.some((x) => /^kn:/.test(x) || /:t$|:u$/.test(x)), 'Beispiel ' + pc.szOhne + ', lang: ' + pc.szMit.join(' '));
  ok('Standortschema: lange Namen bleiben im Kasten', pc.standorte === 0, pc.standorte + ' Überläufe');
  ok('Beispieltext: einzelnes gleiches Wort ist kein Fehlalarm', pc.phVoll > 5 && pc.phZufall.length === 0 && pc.phRest, 'Beispiel ' + pc.phVoll + ' offen, eigener Inhalt: ' + (pc.phZufall.join(' ') || 'keine') + ', überwiegend Beispiel bleibt offen: ' + pc.phRest);
  ok('Annahme: Hinweis in der Prüfung', pc.annahme.length === 1 && pc.annahme[0][0] === 'hinweis' && pc.annahme[0][1] === 'kennzeichnung' && /^Als Annahme gekennzeichnet/.test(pc.annahme[0][2]) && /assumption/i.test(pc.annahme[0][3]) && !/Annahme|Weitergabe/.test(pc.annahme[0][3]) && pc.annahmeOhne === 0, (pc.annahme[0] || []).slice(2).join(' | '));
  ok('PowerPoint: Folienzahl vorab entspricht dem Export', pc.folien.length === 3 && pc.folien.every((f) => f[2] === f[3] && f[2] >= f[1]), pc.folien.map((f) => f[0] + ': ' + f[1] + ' Grafiken, ' + f[2] + ' vorab, ' + f[3] + ' exportiert').join(' · '));
  ok('Neues Projekt: ersetzt Grafiken, ein Rückgängig-Schritt', pc.neu.n === 2 && pc.neu.titel === 'Neues Grafikprojekt' && pc.neu.design && pc.neu.menue === 'Neues Projekt …' && pc.zurueck.n && pc.zurueck.titel && pc.leer === 0, JSON.stringify(pc.neu));

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
