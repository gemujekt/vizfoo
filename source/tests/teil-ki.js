// vizfoo · Teilprüfung KI-Anbindung und Folienanteile
// Aufruf: node tests/teil-ki.js [--edition ORDNER]   (vorher: python3 build.py)
//   - Folienanteile: Fläche, Platz und Maßstab; PowerPoint setzt die Grafik an ihren Platz auf der ganzen Folie; Prüfhinweis
//   - Werkzeuge in der Seite (window.vizfoo): lesen, schreiben, ändern, ordnen, prüfen, Bild, Rückgängig; Fehler als Text
//   - Dialog „KI-Anbindung“: Aufruf als Text, auf Englisch ohne deutsche Texte
//   - mcp/werkzeuge.json stimmt mit den Werkzeugen der Seite überein
//   - lokaler MCP-Server: Anmeldung, Werkzeugliste, Aufrufe über die Brücke bis in die Seite, Bild und Export als Datei,
//     fremde Anfragen (Host, Origin, Schlüssel) werden abgewiesen
//   - WebMCP in einem installierten Chrome (sonst übersprungen)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), { spawn } = require('child_process');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const MCP = path.join(__dirname, '..', '..', 'mcp');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden, info: info || '' }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const t0 = Date.now();
  const b = require('./browser-de')(await chromium.launch());
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(30000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 });

  /* ---------------------------------------------------------------- Folienanteile */
  const fa = await p.evaluate(async () => {
    const A = GS.App, vor = JSON.stringify(A.p), out = {};
    const g = GS.neueGrafik('saeulen'); A.p.grafiken = [g]; A.cur = g.id;
    out.voll = GS.folienPlatz(g);
    g.format = 'halb'; out.halb = [GS.formatGr(g), GS.folienPlatz(g)];
    g.platz = 'rechts'; g.massstab = 0.75; out.rechts = [GS.formatGr(g), GS.folienPlatz(g)];
    g.format = 'viertel'; g.platz = 'unten-rechts'; g.massstab = 1; out.viertel = GS.folienPlatz(g);
    g.format = '16:9'; g.massstab = 0.5; out.ohneAnteil = [GS.formatGr(g), GS.massstab(g)];
    /* PowerPoint: ganze Folie, alle Formen in der rechten Hälfte, Animation erhalten */
    g.format = 'halb'; g.platz = 'rechts'; g.massstab = 0.75;
    const dl = A.download; let blob = null; A.download = (bl) => { blob = bl; };
    try { await GS.Export.pptx({ welche: 'aktuell' }); } finally { A.download = dl; }
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    const pres = await zip.file('ppt/presentation.xml').async('string'), sl = await zip.file('ppt/slides/slide1.xml').async('string');
    const formen = [...sl.matchAll(/<p:cNvPr id="\d+" name="([^"]+)"[\s\S]*?<a:off x="(\d+)" y="(\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"/g)].map((m) => ({ x: +m[2], r: +m[2] + +m[4], u: +m[3] + +m[5] }));
    out.pptx = { sld: /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(pres).slice(1).map(Number), n: formen.length, minX: Math.min(...formen.map((f) => f.x)), maxR: Math.max(...formen.map((f) => f.r)), maxU: Math.max(...formen.map((f) => f.u)), anim: /<p:timing>/.test(sl) };
    out.befund = (await GS.Pruefung.grafik(g, 0, A.p)).filter((x) => x.regel === 'massstab').map((x) => x.msg);
    /* Inspektor zeigt Platz und Größe nur bei Folienanteilen */
    A.tab = 'grafik'; A.inspektorRendern(); out.inspektor = [!!document.querySelector('#gf-p'), !!document.querySelector('#gf-ms'), [...document.querySelectorAll('#gf-f option')].length];
    g.format = '16:9'; A.inspektorRendern(); out.inspektorVoll = [!!document.querySelector('#gf-p'), !!document.querySelector('#gf-ms')];
    A.p = A.normalize(JSON.parse(vor)); A.cur = A.p.grafiken[0].id; A.tab = 'inhalt'; A.aktualisieren('alles');
    return out;
  });
  const fOk = fa.voll === null && fa.halb[0].w === 960 && fa.halb[0].h === 1080 && fa.halb[1].x === 0 && fa.halb[1].platz === 'links' && fa.rechts[0].w === 1280 && fa.rechts[0].h === 1440 && fa.rechts[1].x === 960 && fa.rechts[1].s === 0.75 &&
    fa.viertel.x === 960 && fa.viertel.y === 540 && fa.ohneAnteil[0].w === 1920 && fa.ohneAnteil[1] === 1;
  ok('Folienanteile: Fläche, Platz und Maßstab', fOk, fOk ? 'halb 960 × 1080, bei 75 % aufgebaut auf 1280 × 1440, Viertel unten rechts ab 960/540' : JSON.stringify(fa));
  const px = fa.pptx, mitte = px.sld[0] / 2;
  const pOk = Math.abs(px.sld[0] / px.sld[1] - 16 / 9) < 0.01 && px.n > 10 && px.minX >= mitte - 1 && px.maxR <= px.sld[0] * 1.02 && px.maxU <= px.sld[1] * 1.02 && px.anim;
  ok('PowerPoint: halbe Folie rechts auf ganzer 16:9-Folie, linke Hälfte frei', pOk, JSON.stringify(px));
  ok('Prüfung nennt den Maßstab, Inspektor zeigt Platz und Größe nur bei Folienanteilen', fa.befund.length === 1 && /75 %/.test(fa.befund[0]) && fa.inspektor[0] && fa.inspektor[1] && fa.inspektor[2] >= 10 && !fa.inspektorVoll[0] && !fa.inspektorVoll[1], fa.befund[0] || JSON.stringify(fa));

  /* ---------------------------------------------------------------- Werkzeuge in der Seite */
  const wz = await p.evaluate(async () => {
    const V = window.vizfoo, A = GS.App, out = {}, vor = JSON.stringify(A.p), n0 = A.p.grafiken.length;
    out.liste = V.werkzeuge().map((w) => w.name); out.schemata = V.werkzeuge().every((w) => w.description.length > 30 && w.inputSchema.type === 'object');
    out.anleitung = (await V.aufruf('vizfoo_anleitung')).text;
    out.katalog = (await V.aufruf('vizfoo_katalog', { suche: 'wasserfall' })).daten;
    out.suche = (await V.aufruf('vizfoo_katalog', { suche: 'Maßnahmen verantwortlich Termin' })).daten;
    out.modul = (await V.aufruf('vizfoo_modul', { modul: 'saeulen' })).daten;
    out.projekt = (await V.aufruf('vizfoo_projekt')).daten;
    const neu = await V.aufruf('vizfoo_schreiben', { grafiken: [
      { modul: 'saeulen', titel: 'Der Umsatz wächst im vierten Quartal am stärksten', untertitel: 'Umsatz je Quartal in Mio. Euro', quelle: 'Controlling', format: 'halb', platz: 'rechts', felder: { einheit: 'Mio. Euro' },
        daten: { spalten: [{ k: 'kategorie', label: 'Quartal', typ: 'text' }, { k: 'wert', label: 'Umsatz', typ: 'zahl' }], zeilen: [['Q1', 12], ['Q2', 14], ['Q3', 15], ['Q4', 21]] } },
      { modul: 'gibtesnicht_xyz', titel: 'Unbekannt' }] });
    out.neu = neu.daten; const ref = neu.daten.grafiken[0].ref, g = () => A.p.grafiken.find((x) => x.id === ref);
    out.angelegt = g() && [g().modul, g().format, g().platz, g().daten.zeilen.length, A.p.grafiken.length - n0, A.cur === ref];
    out.lesen = (await V.aufruf('vizfoo_grafik', { ref })).daten;
    out.aendern = (await V.aufruf('vizfoo_aendern', { ref, format: 'zweidrittel', platz: 'links', massstab: 0.85, titel: 'Neuer Titel mit einer klaren Aussage zum Umsatz' })).daten;
    out.geaendert = [g().format, g().platz, g().massstab, g().titel];
    out.datenNeu = (await V.aufruf('vizfoo_aendern', { ref, daten: { spalten: [{ k: 'kategorie', label: 'Quartal', typ: 'text' }, { k: 'wert', label: 'Umsatz', typ: 'zahl' }], zeilen: [['Q1', 1], ['Q2', 2], ['Q3', 3], ['Q4', 4]] } })).daten; out.nachDaten = g().daten.zeilen.map((z) => z[1]).join();
    const fb = await V.aufruf('vizfoo_bild', { ref, folie: true, breite: 640 }); out.folie = fb.text;
    out.platzFalsch = await V.aufruf('vizfoo_aendern', { ref, platz: 'oben' });
    out.leeren = (await V.aufruf('vizfoo_aendern', { ref, felder: { einheit: '' } })).daten; out.nachLeeren = g().felder.einheit; out.feldFalsch = await V.aufruf('vizfoo_aendern', { ref, felder: { gibtsnicht: 1 } }); out.kat = (await V.aufruf('vizfoo_katalog', { suche: 'anteil zeit verlauf' })).daten;
    out.zielAnders = (await V.aufruf('vizfoo_grafik', { nr: 1 })).daten.ref === GS.App.p.grafiken[0].id && (await V.aufruf('vizfoo_grafik', { grafik: ref })).daten.ref === ref;
    out.texte = (await V.aufruf('vizfoo_schreiben', { grafiken: [{ ref, untertitel: 'Nur der Untertitel ist neu' }] })).daten;
    out.nachTexte = [g().untertitel, g().daten.zeilen.length, g().format];
    out.ersetzt = (await V.aufruf('vizfoo_schreiben', { grafiken: [{ ref, modul: 'balken', titel: 'Ersetzt durch Balken mit gleicher Aussage', daten: { spalten: [{ k: 'kategorie', label: 'Bereich', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], zeilen: [['A', 1], ['B', 2]] } }] })).daten;
    out.nachErsetzt = [g().modul, g().format, g().platz, A.p.grafiken.length - n0];
    out.pruefen = (await V.aufruf('vizfoo_pruefen', { ref })).daten;
    const bild = await V.aufruf('vizfoo_bild', { ref, breite: 640 }); out.bild = bild.bild && [bild.bild.mime, bild.bild.base64.slice(0, 11), bild.bild.base64.length > 3000];
    out.ordnen = (await V.aufruf('vizfoo_ordnen', { reihenfolge: [ref] })).daten.grafiken[0].ref === ref;
    out.loeschen = (await V.aufruf('vizfoo_ordnen', { loeschen: [ref] })).daten.grafiken.length - n0;
    out.undo = (await V.aufruf('vizfoo_rueckgaengig')).daten.grafiken.length - n0;
    out.unbekannt = await V.aufruf('vizfoo_gibtsnicht'); out.fehlt = await V.aufruf('vizfoo_modul', {}); out.refFalsch = await V.aufruf('vizfoo_grafik', { ref: 'nix' });
    out.einstellen = (await V.aufruf('vizfoo_einstellen', { titel: 'KI-Test' })).daten.titel;
    out.neuesProjekt = (await V.aufruf('vizfoo_schreiben', { modus: 'neues_projekt', titel: 'Frisch', grafiken: [{ modul: 'kennzahlen', titel: 'Drei Kennzahlen zeigen die Lage auf einen Blick' }] })).daten;
    out.nachNeu = [A.p.grafiken.length, A.p.meta.titel];
    /* Aufrufe ändern das Projekt nur über Rückgängig-Schritte */
    while (A.undoS.length) A.undo();
    out.zurueck = JSON.stringify(A.p.grafiken.map((x) => x.id)) === JSON.stringify(JSON.parse(vor).grafiken.map((x) => x.id));
    A.p = A.normalize(JSON.parse(vor)); A.cur = A.p.grafiken[0].id; A.aktualisieren('alles');
    return out;
  });
  ok('window.vizfoo: 14 Werkzeuge mit Beschreibung und Schema', wz.liste.length === 14 && wz.schemata && /vizfoo_schreiben/.test(wz.liste.join()), wz.liste.join(', '));
  const lOk = /WORKFLOW/.test(wz.anleitung) && /"modul":"saeulen"/.test(wz.anleitung) && !/Codeblock|Auftragskennung/.test(wz.anleitung) && /halb/.test(wz.anleitung) && wz.suche.module[0].modul === 'status' && wz.lesen.schrittfolge.length >= 1 && wz.katalog.anzahl >= 1 && wz.katalog.module.some((m) => m.modul === 'wasserfall') && wz.modul.beispiel.modul === 'saeulen' && /daten\.spalten/.test(wz.modul.signatur) &&
    wz.projekt.grafiken.length > 0 && wz.projekt.formate.some((f) => f.format === 'halb' && f.folienanteil) && wz.projekt.gestaltungen.length > 0;
  ok('Lesen: Anleitung, Katalog, Modul, Projekt', lOk, lOk ? wz.projekt.grafiken.length + ' Grafiken, ' + wz.projekt.formate.length + ' Formate' : JSON.stringify(wz.katalog).slice(0, 200));
  const sOk = wz.neu.uebernommen === 1 && wz.neu.von === 2 && wz.neu.grafiken[1].uebernommen === false && wz.neu.grafiken[1].meldungen.length > 0 && JSON.stringify(wz.angelegt) === JSON.stringify(['saeulen', 'halb', 'rechts', 4, 1, true]) && wz.lesen.format === 'halb' && wz.lesen.platz === 'rechts';
  ok('Schreiben: neue Grafik mit Daten und Folienanteil, unbekanntes Modul wird gemeldet', sOk, sOk ? wz.neu.grafiken[1].meldungen[0].text.slice(0, 80) : JSON.stringify(wz.neu).slice(0, 400));
  const aOk = wz.nachDaten === '1,2,3,4' && wz.datenNeu.geaendert.includes('daten') && typeof wz.aendern.hinweise === 'number' && /whole slide/.test(wz.folie) && JSON.stringify(wz.geaendert) === JSON.stringify(['zweidrittel', 'links', 0.85, 'Neuer Titel mit einer klaren Aussage zum Umsatz']) && /platz for format/.test(wz.platzFalsch.fehler || '') &&
    JSON.stringify(wz.nachTexte) === JSON.stringify(['Nur der Untertitel ist neu', 4, 'zweidrittel']) && JSON.stringify(wz.nachErsetzt) === JSON.stringify(['balken', 'zweidrittel', 'links', 1]);
  ok('Ändern: Eigenschaften, nur Texte, Ersetzen behält Kennung und Fläche', aOk, aOk ? wz.platzFalsch.fehler : JSON.stringify([wz.geaendert, wz.platzFalsch, wz.nachTexte, wz.nachErsetzt]));
  const bOk = wz.bild && wz.bild[0] === 'image/png' && wz.bild[1] === 'iVBORw0KGgo' && wz.bild[2] && wz.pruefen.grafiken.length === 1 && Array.isArray(wz.pruefen.grafiken[0].befunde);
  ok('Bild als PNG und Prüfung je Grafik', bOk, bOk ? wz.pruefen.grafiken[0].befunde.length + ' Befunde' : JSON.stringify(wz.bild));
  const oOk = wz.ordnen && wz.loeschen === 0 && wz.undo === 1 && wz.einstellen === 'KI-Test' && wz.neuesProjekt.uebernommen === 1 && wz.nachNeu[0] === 1 && wz.nachNeu[1] === 'Frisch' && wz.zurueck;
  ok('Ordnen, Löschen, Rückgängig, neues Projekt; alles über Rückgängig-Schritte', oOk, JSON.stringify([wz.ordnen, wz.loeschen, wz.undo, wz.nachNeu, wz.zurueck]));
  const eOk = /Unknown tool/.test(wz.unbekannt.fehler || '') && /Missing argument: modul/.test(wz.fehlt.fehler || '') && /Unknown graphic/.test(wz.refFalsch.fehler || '');
  ok('Ziel auch als nr oder grafik statt ref', wz.zielAnders === true, String(wz.zielAnders));
  ok('Ändern: Feld leeren, unbekanntes Feld gemeldet, keine fremden Meldungen; Katalog begrenzt', wz.nachLeeren === '' && wz.leeren.geaendert.join() === 'felder.einheit' && !wz.leeren.meldungen.length && /no such field/.test(wz.feldFalsch.fehler || '') && wz.kat.module.length <= 8, JSON.stringify([wz.leeren, wz.nachLeeren, wz.feldFalsch, wz.kat.module.length]).slice(0, 400));
  ok('Fehler kommen als Text zurück', eOk, [wz.unbekannt.fehler, wz.fehlt.fehler, wz.refFalsch.fehler].map((x) => String(x).slice(0, 40)).join(' | '));

  /* Katalog ohne Suche kurz, Export mit ref nur diese Grafik, Meldungen mit richtiger Nummer und in einer Sprache */
  const kz = await p.evaluate(async () => {
    const V = window.vizfoo, A = GS.App, vor = JSON.stringify(A.p), out = {}, laenge = async () => JSON.stringify((await V.aufruf('vizfoo_katalog', {})).daten).length;
    const k = (await V.aufruf('vizfoo_katalog', {})).daten; out.laenge = [await laenge()]; out.alle = GS.MODUL_ORDER.every((m) => k.gruppen.some((g) => ('; ' + g.module).includes('; ' + m + '='))); out.hinweis = /suche/.test(k.hinweis);
    GS.inhaltFest('en'); try { out.laenge.push(await laenge()); } finally { GS.inhaltFest(null); }
    const gr = (await V.aufruf('vizfoo_katalog', { gruppe: 'anteile' })).daten; out.gruppe = gr.module.length > 3 && gr.module.every((m) => m.zweck && GS.MODULE[m.modul].gruppe === 'anteile'); out.falsch = (await V.aufruf('vizfoo_katalog', { gruppe: 'xyz' })).fehler;
    const ref = A.p.grafiken[1].id, exp = async (o) => { const alt = A.download; let blob = null; A.download = (b) => { blob = b; }; try { await V.aufruf('vizfoo_exportieren', Object.assign({ format: 'json' }, o)); } finally { A.download = alt; } return JSON.parse(await blob.text()).grafiken.map((g) => g.id).join(); };
    out.export = [await exp({ ref }) === ref, (await exp({ ref, umfang: 'alle' })).split(',').length === A.p.grafiken.length, (await exp({})).split(',').length === A.p.grafiken.length, await exp({ ref: 3 }) === A.p.grafiken[2].id];
    const gut = { modul: 'textblock', titel: 'Ein Satz mit klarer Aussage' }, balken = { modul: 'balken', titel: 'Werte', daten: { spalten: [{ k: 'kategorie', label: 'K', typ: 'text' }, { k: 'wert', label: 'W', typ: 'zahl' }], zeilen: [['A', 1], ['B', 2]] } };
    const m = async () => (await V.aufruf('vizfoo_schreiben', { grafiken: [gut, gut, gut, { modul: 'gibtesnicht_xyz' }, { modul: 'folie', titel: 'Zwei Teile zeigen dieselbe Entwicklung', aufteilung: '1-1', teile: [balken, Object.assign({ feld: 5 }, balken)] }] })).daten.grafiken;
    const de = await m(); out.nummer = de[3].meldungen.map((x) => x.text).join(' '); out.teil = de[4].meldungen.map((x) => x.text);
    GS.spracheSetzen('en', false); try { const en = await m(); out.en = en[3].meldungen.concat(en[4].meldungen).map((x) => x.text); } finally { GS.spracheSetzen('de', false); }
    A.p = A.normalize(JSON.parse(vor)); A.cur = A.p.grafiken[0].id; A.aktualisieren('alles');
    return out;
  });
  ok('Katalog ohne Suche unter 12.000 Zeichen mit allen Formen; Einzelheiten je Gruppe', kz.laenge.every((n) => n < 12000) && kz.alle && kz.hinweis && kz.gruppe && /Unknown gruppe/.test(kz.falsch || ''), JSON.stringify([kz.laenge, kz.alle, kz.gruppe, kz.falsch]));
  ok('Export mit ref liefert nur diese Grafik, sonst das Projekt', kz.export.every(Boolean), JSON.stringify(kz.export));
  const mOk = /Grafik 4 /.test(kz.nummer) && kz.teil.some((t) => /^Teil in Feld 1: /.test(t)) && kz.teil.some((t) => /^Part in field 5: feld 5 does not exist/.test(t)) && kz.teil.every((t) => !/^Part/.test(t) || !/[äöüß]|\b(fehlt|nicht|die)\b/.test(t)) && kz.en.some((t) => /^Part in field 1: /.test(t)) && !/[äöüß]|\b(fehlt|nicht|Teil|wurde)\b/.test(kz.en.join(' '));
  ok('Meldungen beim Schreiben: Nummer des Eintrags, eine Sprache', mOk, JSON.stringify([kz.nummer, kz.teil, kz.en]).slice(0, 700));

  /* Katalog findet Galerie-Aliasse in beiden Sprachen, direkte Namen bleiben vorn, Gruppe und Limit greifen */
  const ka = await p.evaluate(async () => {
    const V = window.vizfoo, syn = GS.App.SUCH_SYN, paare = [];
    Object.keys(syn).forEach((k) => syn[k].trim().split(/\s+/).forEach((w) => paare.push([k, w])));
    const woerter = [...new Set(paare.map((x) => x[1]))];
    const suche = async (q, extra) => (await V.aufruf('vizfoo_katalog', Object.assign({ suche: q }, extra || {}))).daten.module.map((m) => m.modul);
    const out = { langs: {}, fehlt: [] };
    for (const lang of ['de', 'en']) {
      GS.inhaltFest(lang);
      try {
        for (const w of woerter) {
          const ziele = paare.filter((x) => x[1] === w).map((x) => x[0]), hit = await suche(w, { limit: 40 });
          if (!ziele.some((k) => hit.includes(k))) out.fehlt.push(lang + ':' + w);
        }
        const gantt = await suche('gantt'), mindMap = await suche('mind map');
        const filter = await suche('gantt', { gruppe: GS.MODULE.roadmap.gruppe, limit: 1 });
        out.langs[lang] = {
          mindmap: (await suche('mindmap'))[0], speedometer: (await suche('speedometer'))[0], orgchart: (await suche('orgchart'))[0],
          chronology: (await suche('chronology'))[0], swimlane: (await suche('swimlane'))[0], trafficLight: (await suche('traffic light'))[0],
          pie: (await suche('pie'))[0], gantt: gantt.includes('roadmap') && gantt.includes('liniennetz'), mindMap: mindMap[0],
          rangliste: (await suche('rangliste'))[0], topN: (await suche('Top N ranking'))[0], line: (await suche('line'))[0],
          filter, filterOk: filter.length === 1 && GS.MODULE[filter[0]].gruppe === GS.MODULE.roadmap.gruppe,
          filterFremd: await suche('mindmap', { gruppe: GS.MODULE.donut.gruppe })
        };
      } finally { GS.inhaltFest(null); }
    }
    out.woerter = woerter.length;
    return out;
  });
  const kaOk = !ka.fehlt.length && ['de', 'en'].every((l) => {
    const r = ka.langs[l];
    return r.mindmap === 'themenbaum' && r.speedometer === 'tacho' && r.orgchart === 'hierarchie' && r.chronology === 'zeitstrahl' &&
      r.swimlane === 'bahnen' && r.trafficLight === 'status' && r.gantt && r.mindMap === 'themenbaum' && r.rangliste === 'rangliste' &&
      r.filterOk && r.filterFremd.length === 0;
  }) && ka.langs.en.pie === 'donut' && ka.langs.en.topN === 'rangliste' && ka.langs.en.line === 'linie';
  ok('Katalog: alle Galerie-Aliasse in Deutsch und Englisch, eigene Namen bleiben vorn, Gruppe und Limit gelten', kaOk, kaOk ? ka.woerter + ' Wörter in DE und EN, rangliste bleibt vorn' : JSON.stringify(ka).slice(0, 700));

  /* ---------------------------------------------------------------- Dialog */
  const dl = await p.evaluate(async () => {
    const out = {}, deutsch = (el) => [...el.querySelectorAll('h2, h3, p, label, button, small')].map((x) => x.textContent.trim()).filter((t) => /\b(und|der|die|das|Sie|für|nicht|mit|Werkzeuge|Aufruf|Ergebnis|Ausführen|Eintrag)\b/.test(t));
    out.menu = GS.App.mehrMenu().some((x) => Array.isArray(x) && /KI-Anbindung/.test(x[0]));
    let d = GS.KI.dialog();
    document.querySelector('#ki-ein').value = JSON.stringify({ werkzeug: 'vizfoo_projekt', argumente: {} }); document.querySelector('[data-ki="los"]').click();
    await new Promise((r) => setTimeout(r, 300)); out.ergebnis = document.querySelector('#ki-aus').value;
    document.querySelector('#ki-ein').value = JSON.stringify({ werkzeug: 'vizfoo_bild', argumente: { breite: 400 } }); document.querySelector('[data-ki="los"]').click();
    await new Promise((r) => setTimeout(r, 800)); out.bild = !!document.querySelector('.ki-bild img');
    document.querySelector('#ki-ein').value = '{kaputt'; document.querySelector('[data-ki="los"]').click(); await new Promise((r) => setTimeout(r, 100)); out.kaputt = document.querySelector('#ki-aus').value;
    out.status = document.querySelector('.ki-status').textContent;
    GS.App.allesSchliessen();
    GS.spracheSetzen('en', false);
    try { d = GS.KI.dialog(); out.en = deutsch(d); out.enTitel = d.querySelector('h2').textContent; out.enMenu = GS.App.mehrMenu().filter((x) => Array.isArray(x)).map((x) => x[0]).pop(); GS.App.allesSchliessen(); }
    finally { GS.spracheSetzen('de', false); }
    return out;
  });
  const dOk = dl.menu && /"grafiken":\[/.test(dl.ergebnis) && dl.bild && /Not valid JSON/.test(dl.kaputt) && dl.status.length > 20 && dl.en.length === 0 && dl.enTitel === 'AI connection' && /AI connection/.test(dl.enMenu);
  ok('Dialog „KI-Anbindung“: Aufruf als Text, Bild, englische Fassung', dOk, dOk ? dl.status.slice(0, 70) : JSON.stringify(dl).slice(0, 500));

  /* ---------------------------------------------------------------- Werkzeugliste des Servers */
  const soll = await p.evaluate(() => ({ version: window.vizfoo.version, werkzeuge: window.vizfoo.werkzeuge() }));
  const ist = JSON.parse(fs.readFileSync(path.join(MCP, 'werkzeuge.json'), 'utf8'));
  ok('mcp/werkzeuge.json stimmt mit den Werkzeugen der Seite überein', JSON.stringify(soll) === JSON.stringify(ist), JSON.stringify(soll) === JSON.stringify(ist) ? ist.werkzeuge.length + ' Werkzeuge, Version ' + ist.version : 'node tools/ki-werkzeuge.js ausführen');

  /* ---------------------------------------------------------------- MCP-Server */
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-ki-'));
  const srv = spawn(process.execPath, [path.join(MCP, 'vizfoo-mcp.js'), '--app', DATEI, '--port', '47610', '--ordner', ordner, '--kein-browser'], { stdio: ['pipe', 'pipe', 'pipe'] });
  let aus = '', err = ''; const warter = new Map();
  srv.stdout.on('data', (c) => { aus += c; let i; while ((i = aus.indexOf('\n')) >= 0) { const z = aus.slice(0, i); aus = aus.slice(i + 1); if (!z.trim()) continue; const m = JSON.parse(z); const w = warter.get(m.id); if (w) { warter.delete(m.id); w(m); } } });
  srv.stderr.on('data', (c) => { err += c; });
  let lfd = 0; const rpc = (method, params) => new Promise((resolve, reject) => { const id = ++lfd; warter.set(id, resolve); srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); setTimeout(() => { if (warter.has(id)) { warter.delete(id); reject(new Error('Zeitüberschreitung ' + method)); } }, 60000); });
  const text = (r) => (r.result.content.find((c) => c.type === 'text') || {}).text || '';
  const hole = (o, body) => new Promise((resolve) => { const r = http.request(Object.assign({ host: '127.0.0.1' }, o), (res) => { let t = ''; res.on('data', (c) => { t += c; }); res.on('end', () => resolve({ status: res.statusCode, text: t })); }); r.on('error', () => resolve({ status: 0 })); if (body) r.write(body); r.end(); });
  let p2 = null;
  try {
    const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const liste = await rpc('tools/list', {});
    const port = +(/http:\/\/127\.0\.0\.1:(\d+)\//.exec(err) || [])[1];
    const iOk = init.result.protocolVersion === '2025-06-18' && init.result.serverInfo.name === 'vizfoo' && init.result.capabilities.tools && liste.result.tools.length === 14 && liste.result.tools.every((t) => t.inputSchema && t.description) && port > 0 && init.result.instructions.includes('http://127.0.0.1:' + port + '/');
    ok('MCP: Anmeldung und Werkzeugliste ohne geöffnetes Studio', iOk, iOk ? 'Protokoll ' + init.result.protocolVersion + ', Port ' + port : JSON.stringify(init).slice(0, 300) + err);
    /* Abwehr: fremder Host (DNS-Rebinding), fremde Origin, falscher Schlüssel */
    const seite = await hole({ port, path: '/' });
    const schl = (/name="vizfoo-bruecke" content="([^"]+)"/.exec(seite.text) || [])[1] || '';
    const fremdHost = await hole({ port, path: '/', headers: { Host: 'boese.example:' + port } });
    const fremdOrigin = await hole({ port, path: schl + '/abholen', method: 'POST', headers: { Origin: 'https://boese.example', 'Content-Type': 'application/json' } }, '{"seite":"x"}');
    const falsch = await hole({ port, path: '/bruecke/falsch/abholen', method: 'POST', headers: { 'Content-Type': 'application/json' } }, '{"seite":"x"}');
    const aOk2 = seite.status === 200 && /^\/bruecke\/[A-Za-z0-9_-]{32}$/.test(schl) && /connect-src 'self' data: blob:/.test(seite.text) && fremdHost.status === 403 && fremdOrigin.status === 403 && falsch.status === 404;
    ok('MCP: nur die eigene Seite erreicht die Brücke', aOk2, JSON.stringify([seite.status, fremdHost.status, fremdOrigin.status, falsch.status]));
    /* Studio im Browser öffnen (im Betrieb öffnet der Server den Browser selbst) und über MCP arbeiten */
    p2 = await ctx.newPage(); const f2 = []; p2.on('pageerror', (e) => f2.push(e.message)); p2.on('console', (m) => { if (m.type() === 'error' && !/status of 409/.test(m.text())) f2.push(m.text()); });   /* 409: das Fenster wurde abgelöst (unten gewollt) */
    const ersterAufruf = rpc('tools/call', { name: 'vizfoo_projekt', arguments: {} });
    await p2.goto('http://127.0.0.1:' + port + '/'); await p2.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 });
    const erster = await ersterAufruf, proj = JSON.parse(text(erster));
    const schr = await rpc('tools/call', { name: 'vizfoo_schreiben', arguments: { grafiken: [{ modul: 'linie', titel: 'Die Quote steigt seit dem Frühjahr stetig an', format: 'halb', daten: { spalten: [{ k: 'kategorie', label: 'Monat', typ: 'text' }, { k: 'wert', label: 'Quote', typ: 'zahl' }], zeilen: [['Jan', 1], ['Feb', 2], ['Mrz', 4]] } }] } });
    const sd = JSON.parse(text(schr)), inSeite = await p2.evaluate((ref) => { const g = GS.App.p.grafiken.find((x) => x.id === ref); return g && [g.modul, g.format, GS.App.cur === ref, GS.KI.bruecke.verbunden]; }, sd.grafiken[0].ref);
    const bOk2 = proj.grafiken.length > 0 && sd.uebernommen === 1 && JSON.stringify(inSeite) === JSON.stringify(['linie', 'halb', true, true]);
    ok('MCP: Aufruf wartet auf das Studio, Grafik erscheint in der geöffneten Seite', bOk2, bOk2 ? 'Projekt „' + proj.titel + '“, neue Grafik ' + sd.grafiken[0].nr : JSON.stringify([proj, sd, inSeite]).slice(0, 400));
    /* die Adresse des Studios steht im ersten Ergebnis, danach nicht mehr */
    const zusatz = (r) => r.result.content.filter((c) => c.type === 'text').slice(1).map((c) => c.text).join(' ');
    const hOk = zusatz(erster).includes('Studio: http://127.0.0.1:' + port + '/') && zusatz(erster).includes(proj.version) && !/Version mismatch/.test(zusatz(erster)) && zusatz(schr) === '';
    ok('MCP: das erste Ergebnis nennt die Adresse des Studios', hOk, hOk ? zusatz(erster).slice(0, 90) : JSON.stringify([zusatz(erster), zusatz(schr)]).slice(0, 400));
    const bild = await rpc('tools/call', { name: 'vizfoo_bild', arguments: { breite: 480 } }), bi = bild.result.content.find((c) => c.type === 'image');
    const exp = await rpc('tools/call', { name: 'vizfoo_exportieren', arguments: { format: 'pptx', umfang: 'aktuell' } }), ziel = (/Saved: (.+)$/.exec(text(exp)) || [])[1] || '';
    const sig = ziel && fs.existsSync(ziel) ? fs.readFileSync(ziel).slice(0, 2).toString() : '';
    const exj = await rpc('tools/call', { name: 'vizfoo_exportieren', arguments: { format: 'json' } }), zj = (/Saved: (.+)$/.exec(text(exj)) || [])[1] || '';
    const fehl = await rpc('tools/call', { name: 'vizfoo_grafik', arguments: { ref: 'nix' } }), unb = await rpc('tools/call', { name: 'gibtsnicht', arguments: {} });
    const xOk = bi && bi.mimeType === 'image/png' && bi.data.length > 3000 && sig === 'PK' && path.dirname(ziel) === ordner && zj && JSON.parse(fs.readFileSync(zj, 'utf8')).grafiken.length === proj.grafiken.length + 1 && fehl.result.isError === true && unb.error && unb.error.code === -32602;
    ok('MCP: Bild als Inhalt, Export als Datei im Exportordner, Fehler gekennzeichnet', xOk, xOk ? path.basename(ziel) + ', ' + path.basename(zj) : JSON.stringify([text(exp), text(exj), fehl.result, unb.error]).slice(0, 400));
    /* ein zweites Fenster übernimmt, das erste erfährt es */
    const p3 = await ctx.newPage(); await p3.goto('http://127.0.0.1:' + port + '/'); await p3.waitForFunction(() => window.__kiBereit === true && GS.KI.bruecke.verbunden, null, { timeout: 60000 });
    await p2.waitForFunction(() => GS.KI.bruecke.abgeloest === true, null, { timeout: 40000 });
    const nachR = await rpc('tools/call', { name: 'vizfoo_projekt', arguments: {} }), nach = JSON.parse(text(nachR));
    /* das neue Fenster zeigt dieselbe Arbeit: Der Server gibt ihm den gemeldeten Stand des Projekts mit */
    const uOk = nach.grafiken.length === proj.grafiken.length + 1 && nach.grafiken.some((g) => g.ref === sd.grafiken[0].ref && g.aktuell) && /took over the connection and shows the same project/.test(zusatz(nachR));
    ok('MCP: das zuletzt geöffnete Fenster gilt und übernimmt das Projekt, das ältere wird abgelöst', uOk, uOk ? nach.grafiken.length + ' Grafiken im neuen Fenster, Wechsel gemeldet' : JSON.stringify([nach.grafiken.length, zusatz(nachR)]).slice(0, 300));
    /* von Hand geändert und neu geladen: Die Änderung ist noch da (Meldung beim Verlassen der Seite) */
    await p3.evaluate(() => { GS.App.commit(() => { GS.App.p.meta.titel = 'Von Hand $& geändert </script>'; }, { was: 'alles' }); });
    const vorher = await p3.evaluate(() => GS.KI.bruecke.gemeldet || 0); await p3.waitForFunction((v) => (GS.KI.bruecke.gemeldet || 0) > v, vorher, { timeout: 20000 });
    await p3.reload(); await p3.waitForFunction(() => window.__kiBereit === true && GS.KI.bruecke.verbunden, null, { timeout: 60000 });
    const neuG = JSON.parse(text(await rpc('tools/call', { name: 'vizfoo_projekt', arguments: {} })));
    const rOk = neuG.titel === 'Von Hand $& geändert </script>' && neuG.grafiken.length === nach.grafiken.length;
    ok('MCP: nach dem Neuladen steht der letzte Stand wieder da', rOk, rOk ? neuG.grafiken.length + ' Grafiken, Titel erhalten' : JSON.stringify([neuG.titel, neuG.grafiken.length]));
    /* die direkt geöffnete Datei meldet nichts und bekommt nichts */
    const direkt = await p.evaluate(() => [GS.KI.bruecke.pfad, !!document.querySelector('meta[name="vizfoo-bruecke"]'), (document.getElementById('app-state').textContent || '').length]);
    ok('Direkt geöffnete Datei: keine Brücke, kein fremder Stand', direkt[0] === null && direkt[1] === false && direkt[2] === 0, JSON.stringify(direkt));
    /* ein anderer Stand der Seite als der Werkzeugliste wird in jedem Ergebnis gemeldet */
    const sm = require(path.join(MCP, 'vizfoo-mcp.js')); sm.B.seite = 's1'; sm.B.info = { produkt: 'vizfoo', version: '0.0.1', titel: 'Alt' };
    const h1 = sm.studioHinweis(), h2 = sm.studioHinweis(); sm.B.info.version = JSON.parse(fs.readFileSync(path.join(MCP, 'werkzeuge.json'), 'utf8')).version; const h3 = sm.studioHinweis();
    const vOk = /Studio: /.test(h1) && /Version mismatch: the studio page runs 0\.0\.1/.test(h1) && /Version mismatch/.test(h2) && !/Studio: /.test(h2) && h3 === '';
    ok('MCP: veralteter Stand der Seite wird gemeldet', vOk, vOk ? 'Hinweis in jedem Ergebnis, bis der Stand passt' : JSON.stringify([h1, h2, h3]).slice(0, 400));
    ok('MCP: keine Laufzeitfehler in der ausgelieferten Seite', !f2.length, f2.slice(0, 3).join(' | '));
  } catch (e) { ok('MCP-Server', false, e.message + ' ' + err.slice(0, 300)); }
  finally { srv.kill(); fs.rmSync(ordner, { recursive: true, force: true }); }

  /* ---------------------------------------------------------------- WebMCP (nur mit installiertem Chrome, sonst übersprungen) */
  /* Der mitgelieferte Testbrowser kennt document.modelContext nicht; ein installierter Chrome bietet es hinter Schaltern an. */
  let chrome = null;
  try { chrome = require('./browser-de')(await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-features=WebMCP,WebMCPTesting', '--enable-blink-features=WebMCP'] })); } catch (e) { chrome = null; }
  if (!chrome) ok('WebMCP: Werkzeuge in Chrome angemeldet und aufrufbar', true, 'übersprungen: kein Chrome installiert');
  else {
    const html = fs.readFileSync(DATEI), web = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(html); });
    await new Promise((r) => web.listen(47611, '127.0.0.1', r));
    try {
      const pw = await chrome.newPage(); await pw.goto('http://127.0.0.1:47611/'); await pw.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 }); await pw.waitForTimeout(600);
      const wm = await pw.evaluate(async () => {
        const mc = document.modelContext; if (!mc || !mc.getTools) return { da: false };
        const ts = await mc.getTools(), t = ts.find((x) => x.name === 'vizfoo_projekt'); let antwort = '';
        try { antwort = String(await mc.executeTool(t, {})); } catch (e) { antwort = 'FEHLER ' + e.message; }
        return { da: true, n: ts.length, angemeldet: GS.KI.webmcp.angemeldet, antwort: antwort.slice(0, 200) };
      });
      if (!wm.da) ok('WebMCP: Werkzeuge in Chrome angemeldet und aufrufbar', true, 'übersprungen: dieser Chrome bietet document.modelContext nicht an');
      else ok('WebMCP: Werkzeuge in Chrome angemeldet und aufrufbar', wm.n === 14 && wm.angemeldet === 14 && /"produkt":/.test(wm.antwort), wm.n + ' Werkzeuge, Antwort ' + wm.antwort.slice(0, 60));
    } catch (e) { ok('WebMCP: Werkzeuge in Chrome angemeldet und aufrufbar', false, e.message.slice(0, 200)); }
    finally { web.close(); await chrome.close(); }
  }

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
