// vizfoo · Teilprüfung Import und Sicherung
// Prüft die gebaute Datei: Kopfzeilen mit Jahren, Dezimalzeichen je Spalte, Lücken, Kodierung von CSV-Dateien, Prozent und Uhrzeit aus
// Excel, Einfügen auf der Bühne ohne fremde Titel und Quellen, automatische Sicherung und Wiederherstellung, beschädigter Stand,
// Änderungen während des Speicherns, unbekannte Formen, Vorlesetext der Grafik, Tastatur in der Grafikliste, schmale Fenster.
// Aufruf: node tests/teil-import.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const fehler = [];
  const seite = async (opt, datei) => {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1440, height: 900 }, offline: true, acceptDownloads: true }, opt)), p = await ctx.newPage(); p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    await laden(p, datei); return p;
  };
  const laden = async (p, datei) => { await p.goto('file://' + (datei || DATEI)); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 }); };
  console.log('Teilprüfung Import und Sicherung: ' + DATEI);
  let p = await seite();
  await p.evaluate(() => {
    window.__w = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__paste = (el, txt) => { const dt = new DataTransfer(); dt.setData('text/plain', txt); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); };
    window.__neu = (k) => { const A = GS.App, g = GS.neueGrafik(k); A.commit(() => { A.p.grafiken.push(g); }, { was: 'liste' }); A.waehle(g.id); return g; };
  });

  // 1 Einfügen in die Datentabelle: Jahre als Kopfzeile, Punkt als Dezimalzeichen
  const tab = await p.evaluate(async () => {
    const A = GS.App, g = __neu('saeulen'); await __w(150); A.tab = 'daten'; A.inspektorRendern();
    __paste(document.querySelector('.inspektor table.daten input[data-r="0"][data-c="0"]'), 'Region\t2023\t2024\nNord\t0.125\t1.250\nSüd\t0.500\tn/a\n'); await __w(80);
    return { sp: g.daten.spalten.map((s) => s.label), z: g.daten.zeilen.slice(0, 2) };
  });
  ok('Tabelle: Jahre als Kopfzeile, 0.125 bleibt 0,125, n/a ist eine Lücke', gleich(tab, { sp: ['Region', '2023', '2024'], z: [['Nord', 0.125, 1.25], ['Süd', 0.5, '']] }), JSON.stringify(tab));

  // 2 Erkennung auf der Bühne
  const erk = await p.evaluate(() => {
    const E = (t) => { const r = GS.Buehne.erkennen(t); return r && { art: r.art, r: (r.reihen || []).map((x) => x.label), z: r.zeilen }; };
    return [E('Region\tWert\nA\t0.125\nB\t1.250\nC\tk. A.'), E('Region\tQ1 2026\tQ2 2026\tQ3 2026\nNord\t1.250,5\t1.310,0\t1.405,2\nSüd\t980,0\t\t870,4\nWest\t1.100\t1.150\t1.190'), E('Tag\tWert\n12.03.2024\t5\n13.03.2024\t7')];
  });
  ok('Bühne: Dezimalpunkt und Lücke', erk[0] && gleich(erk[0].z, [['A', 0.125], ['B', 1.25], ['C', '']]), JSON.stringify(erk[0]));
  ok('Bühne: Zeit in den Spaltenköpfen liegt auf der Achse', erk[1] && gleich(erk[1].r, ['Nord', 'Süd', 'West']) && gleich(erk[1].z[1], ['Q2 2026', 1310, '', 1150]), JSON.stringify(erk[1]));
  ok('Bühne: Datum bleibt Text', erk[2] && gleich(erk[2].z, [['12.03.2024', 5], ['13.03.2024', 7]]), JSON.stringify(erk[2]));

  // 3 Einfügen auf einer Beispielgrafik: neue Grafik, kein fremder Titel, keine fremde Quelle; bei eigener Grafik bleibt der Titel
  const einf = await p.evaluate(async () => {
    const A = GS.App, B = GS.Buehne, txt = 'Region\tUmsatz\nNord\t62\nSüd\t19\nWest\t31'; const g = __neu('balken'); await __w(150); const alt = GS.clone(g), n0 = A.p.grafiken.length;
    const los = async () => { await B.einfuegen(txt); await __w(50); const k = [...document.querySelectorAll('.dlg-hg .dlg-fuss button, .dlg-hg button')].pop(); k.click(); await __w(200); };
    await los(); const neu = A.g(), eins = { mehr: A.p.grafiken.length - n0, titel: neu.titel === alt.titel, quelle: neu.quelle || '', unter: neu.untertitel || '', kenn: neu.kennzeichnung || '', schritte: (neu.schritte || []).length, altBleibt: JSON.stringify(A.p.grafiken.find((x) => x.id === alt.id)) === JSON.stringify(alt), werte: neu.daten.zeilen.map((z) => z[1]) };
    A.commit(() => { neu.titel = 'Der Norden liegt vorn'; neu.quelle = 'Eigene Zahlen'; }, { sofort: true }); const n1 = A.p.grafiken.length;
    await los(); const zwei = { mehr: A.p.grafiken.length - n1, titel: A.g().titel, quelle: A.g().quelle, toast: (document.querySelector('.toast') || {}).textContent };
    return { eins, zwei };
  });
  ok('Einfügen auf Beispielgrafik legt neu an, ohne fremden Titel und Quelle', einf.eins.mehr === 1 && !einf.eins.titel && !einf.eins.quelle && !einf.eins.unter && !einf.eins.kenn && !einf.eins.schritte && einf.eins.altBleibt && einf.eins.werte.includes(62), JSON.stringify(einf.eins));
  ok('Einfügen auf eigener Grafik behält Titel und Quelle und bittet um Prüfung', einf.zwei.mehr === 0 && einf.zwei.titel === 'Der Norden liegt vorn' && einf.zwei.quelle === 'Eigene Zahlen' && /Titel und Quelle/.test(einf.zwei.toast || ''), JSON.stringify(einf.zwei));

  const zeit = await p.evaluate(() => { const g = GS.neueGrafik('saeulen'), off = () => GS.Buehne.offen(g).filter((x) => x.offen && /^daten/.test(x.bind)).length, vorher = off(); g.daten.zeilen = g.daten.zeilen.map((z) => [z[0], 1.5, 2.5]); const h = GS.neueGrafik('balken'); h.daten.zeilen.forEach((z) => { z[1] += 1000; }); return [vorher, off(), GS.Buehne.offen(h).filter((x) => x.offen && /^daten/.test(x.bind)).length]; });
  ok('Zeitangaben mit eigenen Zahlen gelten nicht als Beispieltext, fremde Namen schon', zeit[0] === 4 && zeit[1] === 0 && zeit[2] === 6, zeit.join('/'));

  // 4 Kodierung von Textdateien
  const kod = await p.evaluate(() => {
    const N = GS.Inspektor; if (!N.textAusBytes) return ['N.textAusBytes fehlt'];
    const u8 = new TextEncoder().encode('Straße;München'), ansi = new Uint8Array([...'Straße;München €'].map((c) => (c === '€' ? 0x80 : c.charCodeAt(0)))), bom = new Uint8Array([0xef, 0xbb, 0xbf, ...u8]);
    const u16 = new Uint8Array([0xff, 0xfe, ...[...'Straße'].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8])]);
    return [u8, ansi, bom, u16].map((x) => N.textAusBytes(x.buffer));
  });
  ok('CSV in UTF-8, Windows-1252 und UTF-16', gleich(kod, ['Straße;München', 'Straße;München €', 'Straße;München', 'Straße']), JSON.stringify(kod));

  const rund = await p.evaluate(() => {
    const N = GS.Inspektor, g = GS.neueGrafik('saeulen'), aus = {}; g.daten.zeilen = [['Q1', 0.125, 1250.5], ['Q2', '', -3]]; g.felder.einheit = 'a;b, "c"';
    const dl = GS.App.download; GS.App.download = () => {};
    for (const l of ['de', 'en']) { GS.inhaltFest(l); const h = { modul: 'saeulen', felder: {}, daten: { spalten: [], zeilen: [] } }; N.datenUebernehmen(h, N.parseTabelle(GS.Export.csv(g)), true, true); aus[l] = h.daten.zeilen; } GS.inhaltFest(null); GS.App.download = dl;
    return [aus, N.parseTabelle('Name,Wert\n"Müller, GmbH",3\nMeier;Co,4'), N.parseTabelle('a;b\n1,5;2,5')];
  });
  ok('Eigene CSV-Datei lässt sich wieder einlesen, Trennzeichen erkannt', gleich(rund, [{ de: [['Q1', 0.125, 1250.5], ['Q2', '', -3]], en: [['Q1', 0.125, 1250.5], ['Q2', '', -3]] }, [['Name', 'Wert'], ['Müller, GmbH', '3'], ['Meier;Co', '4']], [['a', 'b'], ['1,5', '2,5']]]), JSON.stringify(rund));
  /* Eine einzelne Spalte aus Excel hat keinen Tabulator: Das Komma ist dann ein Dezimalkomma und kein Trennzeichen */
  const spalte = await p.evaluate(() => { const P = (t) => GS.Inspektor.parseTabelle(t).map((r) => r.join('|')).join(' / '); return {
    einzeln: P('40,5\n41,25\n'), spaet: P('10\n20\n30\n40\n50\n60,5'), kopf: P('Umsatz\n40,5\n50'), prozent: P('-3,5 %\n4,25 %'), tausend: P('1.234,56\n7,5'), lang: P('1,234\n5,678,901'),
    csv: P('Land,Wert\nKenia,5\nGhana,7'), jahr: P('Jahr,Wert\n2024,5\n2025,7'), punkt: P('a;b\n1,5;2,5') }; });
  ok('Einzelne Spalte: Dezimalkomma bleibt erhalten, echte CSV-Spalten bleiben getrennt', gleich(spalte, { einzeln: '40,5 / 41,25', spaet: '10 / 20 / 30 / 40 / 50 / 60,5', kopf: 'Umsatz / 40,5 / 50', prozent: '-3,5 % / 4,25 %', tausend: '1.234,56 / 7,5', lang: '1,234 / 5,678,901', csv: 'Land|Wert / Kenia|5 / Ghana|7', jahr: 'Jahr|Wert / 2024|5 / 2025|7', punkt: 'a|b / 1,5|2,5' }), JSON.stringify(spalte));
  /* derselbe Weg wie ein Anwender: Zelle anklicken, einfügen; Excel legt zusätzlich eine HTML-Tabelle in die Zwischenablage */
  const zelle = await p.evaluate(async () => {
    const A = GS.App, aus = [], warte = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [text, html] of [['12,5\n20\n30,75\n', ''], ['Umsatz, Mio. Euro\n12,5\n20\n30,75\n', '<table><tr><td>x</td></tr></table>'], ['12,5 Mio.\n20\n', '<table><tr><td>x</td></tr></table>'], ['n/a\n20\n30\n', '']]) {
      const g = GS.neueGrafik('balken'); A.commit(() => { A.p.grafiken = [g]; A.cur = g.id; A.tab = 'daten'; }, { was: 'alles' }); await warte(350);
      const c = g.daten.spalten.findIndex((s) => s.typ === 'zahl'), ziel = document.querySelector('.inspektor table.daten [data-r="0"][data-c="' + c + '"]'); if (!ziel) { aus.push('Zelle fehlt'); continue; }
      const dt = new DataTransfer(); dt.setData('text/plain', text); if (html) dt.setData('text/html', html); ziel.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); await warte(250);
      const h = A.g(); aus.push(h.daten.zeilen.slice(0, 3).map((z) => z[c]).join('|') + ' ' + h.daten.spalten[c].label);
    }
    return aus;
  });
  ok('Spalte mit Dezimalkomma in eine Zelle einfügen, auch mit Komma in der Überschrift', /^12\.5\|20\|30\.75 /.test(zelle[0]) && zelle[1] === '12.5|20|30.75 Umsatz, Mio. Euro' && /^12\.5\|20\|/.test(zelle[2]) && /^\|20\|30 /.test(zelle[3]), JSON.stringify(zelle));
  /* derselbe Inhalt im Dialog „Daten aus Excel einfügen“; ohne HTML-Tabelle bleibt es bei CSV */
  const imDialog = await p.evaluate(async () => {
    const A = GS.App, aus = [], warte = (ms) => new Promise((r) => setTimeout(r, ms));
    for (const [text, html] of [['Umsatz, Mio. Euro\n12,5\n20\n', '<table><tr><td>x</td></tr></table>'], ['Land,Wert\nKenia,5\nGhana,7\n', '']]) {
      const g = GS.neueGrafik('balken'); A.commit(() => { A.p.grafiken = [g]; A.cur = g.id; A.tab = 'daten'; }, { was: 'alles' }); await warte(300);
      GS.Inspektor.datenDialog(A.g()); await warte(100); const f = document.querySelector('#dx-txt'), dt = new DataTransfer(); dt.setData('text/plain', text); if (html) dt.setData('text/html', html);
      f.focus(); f.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); f.value = text; f.dispatchEvent(new Event('input', { bubbles: true }));
      [...f.closest('dialog, .dialog, [role=dialog]').querySelectorAll('button')].find((b) => /Übernehmen/.test(b.textContent)).click(); await warte(200);
      const h = A.g(); aus.push(h.daten.spalten.map((s) => s.label).join('|') + ' / ' + h.daten.zeilen.map((z) => z.join('|')).join(' / '));
    }
    return aus;
  });
  ok('Dialog: Überschrift mit Komma bleibt eine Spalte, CSV bleibt getrennt', imDialog[0] === 'Umsatz, Mio. Euro|Wert / 12,5| / 20|' && imDialog[1] === 'Land|Wert / Kenia|5 / Ghana|7', JSON.stringify(imDialog));
  const hk = await p.evaluate(() => ["'=SUMME(A1)", "'-Nord", "'n Haus"].map((x) => GS.Inspektor.zellWert({}, { typ: 'text' }, x)));
  ok('CSV: schützendes Hochkomma des Exports fällt beim Einlesen weg', gleich(hk, ['=SUMME(A1)', '-Nord', "'n Haus"]), JSON.stringify(hk));

  // 5 Excel: Prozent, Uhrzeit, Datum mit Uhrzeit, sehr kleine Zahl
  const xl = await p.evaluate(async () => {
    const z = new JSZip(), ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
    z.file('xl/workbook.xml', '<workbook ' + ns + ' xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="A" sheetId="1" r:id="r1"/></sheets></workbook>');
    z.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>');
    z.file('xl/styles.xml', '<styleSheet ' + ns + '><numFmts><numFmt numFmtId="170" formatCode="0.0%"/><numFmt numFmtId="171" formatCode="hh:mm"/><numFmt numFmtId="172" formatCode="dd/mm/yyyy"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="170"/><xf numFmtId="171"/><xf numFmtId="172"/><xf numFmtId="9"/></cellXfs></styleSheet>');
    const c = (r, v, s) => '<c r="' + r + '1" s="' + s + '"><v>' + v + '</v></c>';
    z.file('xl/worksheets/sheet1.xml', '<worksheet ' + ns + '><sheetData><row r="1">' + c('A', 0.125, 1) + c('B', 0.5, 2) + c('C', 45363, 3) + c('D', 0.07, 4) + c('E', 0.00000001, 0) + c('F', 1.234, 0) + c('G', 1234.5, 0) + '</row></sheetData></worksheet>');
    const buf = await z.generateAsync({ type: 'arraybuffer' }), aus = {};
    for (const l of ['de', 'en']) { GS.inhaltFest(l); const r = (await GS.Inspektor.xlsxLesen(buf))[0].zeilen[0]; aus[l] = { r, n: r.map((x) => GS.zahlLesen(x)) }; } GS.inhaltFest(null); return aus;
  });
  const soll = [12.5, null, null, 7, 1e-8, 1.234, 1234.5];
  ok('Excel: Prozent, Uhrzeit und kleine Zahlen', gleich(xl.de.n, soll) && gleich(xl.en.n, soll) && xl.de.r[1] === '12:00' && xl.de.r[2] === '12.03.2024' && xl.en.r[2] === '2024-03-12', JSON.stringify(xl));

  // 6 Unbekannte Formen beim Laden eines Projekts werden genannt
  const unb = await p.evaluate(async () => {
    const A = GS.App; A.jsonUebernehmen({ format: GS.FORMAT, meta: { sprache: 'de' }, grafiken: [GS.clone(GS.neueGrafik('balken')), { modul: 'hologramm', titel: 'Aus der Zukunft' }] }); await __w(80);
    const t = (document.querySelector('.dlg-hg') || {}).textContent || ''; document.querySelectorAll('.dlg-hg').forEach((x) => x.remove()); return t;
  });
  ok('Unbekannte Form beim Laden gemeldet', /Aus der Zukunft/.test(unb), unb.slice(0, 220));

  // 7 Änderung während des Speicherns bleibt als ungespeichert erkennbar
  const lauf = await p.evaluate(async () => {
    const A = GS.App; let fertig; A.handle = { name: 'x.html', createWritable: async () => ({ write: () => new Promise((r) => { fertig = r; }), close: async () => {} }) };
    A.commit(() => { A.p.meta.titel = 'Eins'; }); A.speichern(false); await __w(30); A.commit(() => { A.p.meta.titel = 'Zwei'; }); fertig(); await __w(60); const waehrend = A.dirty;
    A.speichern(false); await __w(30); fertig(); await __w(60); const danach = A.dirty; A.handle = null; return { waehrend, danach };
  });
  ok('Änderung während des Speicherns bleibt ungespeichert', lauf.waehrend === true && lauf.danach === false, JSON.stringify(lauf));

  // 8 Vorlesetext und Rollen der Grafik; Tastatur in der Liste
  const a11y = await p.evaluate(async () => {
    const g = __neu('balken'); await __w(400); const s = document.querySelector('.buehne svg.gs-svg'), d = document.getElementById(s.getAttribute('aria-describedby') || '-');
    const ohneRolle = [...s.querySelectorAll('[tabindex]')].filter((n) => !n.getAttribute('role') || !n.getAttribute('aria-label')).length;
    return { rolle: s.getAttribute('role'), text: d ? d.textContent : '', n: s.querySelectorAll('[tabindex]').length, ohneRolle, wert: String(GS.fmt(g.daten.zeilen[0][1])) };
  });
  ok('Grafik für Vorleseprogramme: Gruppe, Werte und benannte Elemente', a11y.rolle === 'group' && a11y.text.includes(a11y.wert) && a11y.n > 0 && a11y.ohneRolle === 0, JSON.stringify(a11y).slice(0, 260));
  await p.evaluate(() => { const A = GS.App; A.waehle(A.p.grafiken[0].id); });
  await p.waitForTimeout(200); await p.focus('.karte-g'); await p.keyboard.press('ArrowDown'); const fok = await p.evaluate(() => document.activeElement.getAttribute('data-id') === GS.App.p.grafiken[1].id);
  await p.keyboard.press('End'); const fokEnde = await p.evaluate(() => document.activeElement.getAttribute('data-id') === GS.App.p.grafiken[GS.App.p.grafiken.length - 1].id);
  ok('Pfeiltasten und Ende in der Grafikliste', fok && fokEnde);
  await p.context().close();

  // 9 Automatische Sicherung: Änderung überlebt das Neuladen, Wiederherstellen und Verwerfen
  p = await seite(); p.on('dialog', (d) => d.accept());
  /* auf Ereignisse warten statt auf feste Zeiten: der Stand ist geschrieben, der Dialog ist da oder die Suche danach ist abgeschlossen */
  const geschrieben = async (t) => { for (let k = 0; k < 200 && !(await p.evaluate(async (t) => (await GS.Sicherung.alle()).some((x) => x.titel === t), t)); k++) await p.waitForTimeout(100); };
  const dialogDa = () => p.waitForSelector('.dlg-hg', { timeout: 15000 }).then(() => true, () => false);
  await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.meta.titel = 'Nicht gespeichert'; }); }); await geschrieben('Nicht gespeichert');
  await laden(p); await dialogDa();
  const angebot = await p.evaluate(() => (document.querySelector('.dlg-hg') || {}).textContent || '');
  ok('Sicherung wird nach dem Neuladen angeboten', /Nicht gespeichert/.test(angebot), angebot.slice(0, 200));
  await p.getByRole('button', { name: 'Wiederherstellen' }).click().catch(() => {}); await p.waitForTimeout(400);
  ok('Wiederherstellen bringt den Stand zurück', await p.evaluate(() => GS.App.p.meta.titel === 'Nicht gespeichert' && GS.App.dirty === true));
  await p.evaluate(() => { GS.App.handle = { name: 'x.html', createWritable: async () => ({ write: async () => {}, close: async () => {} }) }; GS.App.speichern(false); }); await p.waitForTimeout(500);
  await laden(p); await p.waitForTimeout(400);
  ok('Nach dem Speichern kein Angebot mehr', await p.evaluate(() => !document.querySelector('.dlg-hg')));
  await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.meta.titel = 'Weg damit'; }); }); await geschrieben('Weg damit'); await laden(p); await dialogDa();
  await p.getByRole('button', { name: 'Verwerfen' }).click().catch(() => {}); await p.waitForTimeout(300); await laden(p); await p.waitForTimeout(400);
  ok('Verworfener Stand kommt nicht wieder', await p.evaluate(() => !document.querySelector('.dlg-hg') && GS.App.p.meta.titel !== 'Weg damit'));
  await p.context().close();

  // 9b Zwei Fenster mit verschiedenen Änderungen stürzen ab: beide Stände stehen zur Wahl, keiner geht verloren
  p = await seite(); { const c = p.context(), q = await c.newPage(); await laden(q); for (const [s, t] of [[p, 'Fenster A'], [q, 'Fenster B']]) { await s.evaluate((t) => { const A = GS.App; A.commit(() => { A.p.meta.titel = t; }); }, t); for (let k = 0; k < 200 && !(await s.evaluate(async (t) => (await GS.Sicherung.alle()).some((x) => x.titel === t), t)); k++) await s.waitForTimeout(50); await s.waitForTimeout(20); }
    const titel = (s) => s.evaluate(async () => (await GS.Sicherung.alle()).map((x) => x.titel).sort());
    await q.close(); await p.close(); const n = await c.newPage(); await laden(n); await n.waitForSelector('.dlg-hg', { timeout: 15000 }).catch(() => {}); const d = await n.evaluate(() => (document.querySelector('.dlg-hg') || {}).textContent || '');
    ok('Zwei abgestürzte Fenster: beide Stände werden angeboten', /Fenster A/.test(d) && /Fenster B/.test(d), d.slice(0, 260));
    await n.getByRole('button', { name: /Fenster A/ }).click({ timeout: 3000 }).catch(() => {}); await n.waitForTimeout(600); const l = await titel(n);
    ok('Der gewählte Stand ist da, der andere bleibt gesichert', await n.evaluate(() => GS.App.p.meta.titel === 'Fenster A') && l.includes('Fenster B') && l.filter((x) => x === 'Fenster A').length === 1, l.join(', '));
    await n.evaluate(() => { GS.App.handle = { name: 'x.html', createWritable: async () => ({ write: async () => {}, close: async () => {} }) }; GS.App.speichern(false); }); await n.waitForTimeout(400); await n.close();
    const m = await c.newPage(); await laden(m); await m.waitForSelector('.dlg-hg', { timeout: 15000 }).catch(() => {}); const d2 = await m.evaluate(() => (document.querySelector('.dlg-hg') || {}).textContent || ''); ok('Der andere Stand kommt beim nächsten Öffnen wieder', /Fenster B/.test(d2) && !/Fenster A/.test(d2), d2.slice(0, 200));
    await m.getByRole('button', { name: 'Verwerfen' }).click({ timeout: 3000 }).catch(() => {}); await m.waitForTimeout(300); 
    /* der gespeicherte Stand bleibt als Rückhalt, bis die Datei wieder geöffnet wird; angeboten wird er hier nicht */
    const offen = await m.evaluate(async () => (await GS.Sicherung.alle()).filter((x) => !x.gespeichert).map((x) => x.titel)); ok('Verwerfen räumt auf', !offen.length, offen.join(', ')); await c.close(); }

  // 9c Viele Stände: sieben geschlossene Fenster, daneben offene Fenster und eine andere Datei mit neueren Ständen
  p = await seite(); { const viele = await p.evaluate(async () => {
      const C = GS.Sicherung; await C.alle(); const d = await new Promise((r) => { const q = indexedDB.open(GS.PRODUKT + '-sicherung', 1); q.onsuccess = () => r(q.result); }), jetzt = Date.now(), p0 = JSON.stringify({ projekt: GS.App.p }), put = (id, ort, zeit, titel) => new Promise((r) => { const t = d.transaction('staende', 'readwrite'); t.objectStore('staende').put({ id, ort, zeit, titel, stand: p0 }); t.oncomplete = r; });
      for (let i = 0; i < 7; i++) await put('zu' + i, C.ort(), jetzt - 60000 * (i + 10), 'Zu ' + i); for (let i = 0; i < 6; i++) { await put('auf' + i, C.ort(), jetzt - i, 'Offen ' + i); navigator.locks.request(GS.PRODUKT + '-auf' + i, () => new Promise(() => {})); await put('fremd' + i, 'file:///andere.html', jetzt - i, 'Andere ' + i); }
      await new Promise((r) => setTimeout(r, 100)); await C.start(); await new Promise((r) => setTimeout(r, 300)); const t = (document.querySelector('.dlg-hg') || {}).textContent || ''; return { da: (await C.alle()).length, zu: [0, 1, 2, 3, 4, 5, 6].filter((i) => t.includes('Zu ' + i)).length, offen: /Offen|Andere/.test(t) }; });
    ok('Sieben geschlossene Fenster: alle Stände zur Wahl, nichts verdrängt', viele.da === 19 && viele.zu === 7 && !viele.offen, JSON.stringify(viele)); await p.context().close(); }

  // 10 Beschädigter Stand in der Datei: Meldung mit Rohdaten statt stillem Beispielprojekt
  const kaputt = path.join(os.tmpdir(), 'vizfoo-kaputt-' + process.pid + '.html');
  fs.writeFileSync(kaputt, fs.readFileSync(DATEI, 'utf8').replace('<script type="application/json" id="app-state"></script>', '<script type="application/json" id="app-state">{"cfg":{},"projekt":{"meta":{"titel":"Wertvoll"},"grafi</script>'));
  p = await seite({}, kaputt); await p.waitForTimeout(400);
  const kt = await p.evaluate(() => (document.querySelector('.dlg-hg') || {}).textContent || '');
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 4000 }).catch(() => null), p.getByRole('button', { name: 'Rohdaten sichern' }).click({ timeout: 3000 }).catch(() => {})]);
  ok('Beschädigter Stand wird gemeldet, Rohdaten lassen sich sichern', /nicht lesbar/.test(kt) && dl && /Wertvoll/.test(fs.readFileSync(await dl.path(), 'utf8')), kt.slice(0, 200));
  fs.unlinkSync(kaputt); await p.context().close();

  // 11 Schmale Fenster: alles in der Kopfleiste erreichbar, Bühne nutzbar, Grafik wechselbar
  for (const [w, h] of [[768, 1024], [390, 844]]) {
    p = await seite({ viewport: { width: w, height: h } }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const sicht = (n) => { const q = n.getBoundingClientRect(); return q.width > 0 && q.left >= -1 && q.right <= innerWidth + 1; }; return { aussen: [...document.querySelectorAll('.tb button, .tb select')].filter((n) => n.offsetParent && !sicht(n)).map((n) => n.getAttribute('aria-label')), buehne: Math.round(document.querySelector('.buehne').getBoundingClientRect().width), breit: document.documentElement.scrollWidth, wahl: !!document.querySelector('.schmal-wahl') && document.querySelector('.schmal-wahl').offsetParent !== null }; });
    ok(w + ' px: Kopfleiste vollständig, Bühne breit genug, Grafik wechselbar', !r.aussen.length && r.buehne >= Math.min(w - 40, 480) && r.breit <= w && r.wahl, JSON.stringify(r));
    if (r.wahl) { await p.selectOption('.schmal-wahl', { index: 1 }); await p.waitForTimeout(300); ok(w + ' px: Auswahl wechselt die Grafik', await p.evaluate(() => GS.App.cur === GS.App.p.grafiken[1].id)); }
    await p.context().close();
  }

  // 12 Kopfangaben und Benennung des KI-Zugangs
  const kopf = fs.readFileSync(DATEI, 'utf8').slice(0, 9000);
  if (EDI.id === 'neutral') ok('Linkvorschau und englische Beschreibung', /property="og:title"/.test(kopf) && /property="og:image" content="https:\/\//.test(kopf) && /<meta name="description" content="[^"]*animated/i.test(kopf) && !/p&amp;c/.test((/<meta name="description"[^>]*>/.exec(kopf) || [''])[0]));
  p = await seite(); const knopf = await p.evaluate(() => { const b = document.querySelector('.tb [data-act="copilot"]'); const de = b.textContent.trim(); GS.spracheSetzen('en', false); GS.App.topRendern(); return [de, document.querySelector('.tb [data-act="copilot"]').textContent.trim()]; });
  ok('Knopf heißt KI-Assistent', gleich(knopf, ['KI-Assistent', 'AI assistant']), knopf.join(' / '));

  /* Klassifizierung in der Fußzeile nur, wenn die Edition sie vorgibt; Projekte mit eigener Angabe behalten sie */
  const kl = await p.evaluate(async () => { const A = GS.App, t = async (m) => { const q = A.normalize({ meta: m, grafiken: [GS.neueGrafik('balken')] }); return (await GS.resolve(q.grafiken[0], { theme: GS.STANDARD, projekt: q })).els.some((e) => /^(Klassifizierung|Classification)/.test(e.text || '')); }; return [await t({}), await t({ vermerk: true, klassifizierung: 'vertraulich' })]; });
  ok('Klassifizierung nur nach Vorgabe oder Wahl', kl[0] === !!(EDI.vorgaben && EDI.vorgaben.klassifizierung) && kl[1] === true, kl.join(' / '));

  ok('Keine Laufzeitfehler', !fehler.filter((f) => !/Gespeicherter Stand/.test(f)).length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const schlecht = erg.filter((e) => !e.ok).length; console.log(schlecht ? schlecht + ' Fehler' : 'Alle ' + erg.length + ' bestanden'); process.exit(schlecht ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
