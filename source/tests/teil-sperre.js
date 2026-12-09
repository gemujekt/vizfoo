// Teilprüfung: freizuhaltende Flächen (Design, je Folie, Prüfregel, KI-Werkzeuge, Speichern)
//   node tests/teil-sperre.js [Pfad zur App] [--edition <ordner>]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ED = path.resolve(arg('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const APP = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : path.resolve(ED, JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8')).ausgabe);
let fehler = 0; const ok = (n, b, d) => { console.log((b ? '  ok      ' : '  FEHLER  ') + n + (d ? '  ·  ' + d : '')); if (!b) fehler++; };
(async () => {
  const b = require('./browser-de')(await chromium.launch()); const p = await b.newPage({ viewport: { width: 1500, height: 950 } }); const err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('vizfoo-sprache', 'de'); } catch (e) {} });
  await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true && window.__kiBereit, null, { timeout: 60000 });
  const r = await p.evaluate(async () => {
    const A = GS.App, V = window.vizfoo, o = {};
    const el = async (g) => { const sz = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p }); const f = (id) => sz.els.find((e) => e.id === id); return { sz, titel: f('titel'), quelle: f('quelle'), kennz: f('kennz'), inhalt: sz.inhalt }; };
    const n = await V.aufruf('vizfoo_schreiben', { modus: 'neues_projekt', titel: 'T', grafiken: [
      { modul: 'saeulen', titel: 'Der Umsatz steigt im dritten Jahr in Folge und erreicht einen neuen Höchstwert im Konzern', quelle: 'Controlling', kennzeichnung: 'annahme', daten: { spalten: [{ k: 'kategorie', label: 'Jahr', typ: 'text' }, { k: 'wert', label: 'Umsatz', typ: 'zahl' }], zeilen: [['2023', 10], ['2024', 12], ['2025', 15]] } },
      { modul: 'folie', titel: 'Zwei Teile nebeneinander', quelle: 'x', aufteilung: '1-1', teile: [{ feld: 1, modul: 'textblock', felder: { text: 'Links' } }, { feld: 2, modul: 'textblock', felder: { text: 'Rechts' } }] }] });
    const g = A.p.grafiken[0], fo = A.p.grafiken[1];
    const v0 = await el(g); o.ohne = { sperre: v0.sz.sperre, x: v0.inhalt.x, w: v0.inhalt.w, y: v0.inhalt.y, b: v0.inhalt.y + v0.inhalt.h, tw: v0.titel.w, qy: v0.quelle.y };
    /* Design: Ränder, Ecke oben rechts, Kennzeichnung schreibt die Vorlage */
    o.setzen = (await V.aufruf('vizfoo_einstellen', { freiflaechen: { unten: 120, links: 200, ecken: { 'oben-rechts': { b: 400, h: 150 } }, ohne: ['kennzeichnung'] } })).daten.freiflaechen;
    const v1 = await el(g);
    o.mit = { n: v1.sz.sperre.length, x: v1.inhalt.x, y: v1.inhalt.y, b: v1.inhalt.y + v1.inhalt.h, tr: v1.titel.x + v1.titel.w, qy: v1.quelle.y, qx: v1.quelle.x, kennz: !!v1.kennz };
    o.frei = v1.sz.els.filter((e) => { const bb = GS.bboxEl(e); return bb && v1.sz.sperre.some((q) => Math.min(bb.x + bb.w, q.x + q.w) - Math.max(bb.x, q.x) > 4 && Math.min(bb.y + bb.h, q.y + q.h) - Math.max(bb.y, q.y) > 4); }).map((e) => e.id);
    o.pruef0 = GS.Pruefung ? null : null;
    o.befunde1 = (await V.aufruf('vizfoo_pruefen', { ref: g.id })).daten;
    /* Folie aus Teilen folgt der Fläche */
    const vf = await el(fo); o.folie = { x: vf.inhalt.x, felder: GS.folienFelder(fo, vf.inhalt).map((f) => Math.round(f.x)) };
    /* je Folie: keine, eigene, zurück zum Design */
    o.keine = (await V.aufruf('vizfoo_aendern', { ref: g.id, freiflaechen: 'keine' })).daten.geaendert; const v2 = await el(g); o.keineX = v2.inhalt.x; o.keineSp = v2.sz.sperre;
    o.eigen = (await V.aufruf('vizfoo_aendern', { ref: g.id, freiflaechen: { oben: 200 } })).daten.geaendert; const v3 = await el(g); o.eigenTitelY = v3.titel.y; o.eigenX = v3.inhalt.x;
    o.grafik = (await V.aufruf('vizfoo_grafik', { ref: g.id })).daten.freiflaechen;
    o.design = (await V.aufruf('vizfoo_aendern', { ref: g.id, freiflaechen: 'design' })).daten.geaendert; o.designWeg = g.sperre === undefined;
    o.gleich = (await V.aufruf('vizfoo_aendern', { ref: g.id, freiflaechen: 'design' })).fehler || '';
    /* Prüfregel: frei platzierter Zusatz in der Fläche */
    const sz = (await el(g)).sz; const e0 = sz.els.find((e) => e.id === 'titel');
    A.commit(() => { g.anpassungen = Object.assign({}, g.anpassungen || {}, { quelle: { dx: -180, dy: 0 } }); });
    const R = (GS.Pruefung || GS.Check || {});
    o.regeln = (await V.aufruf('vizfoo_pruefen', { ref: g.id })).daten;
    A.undo();
    /* Speichern und Laden; anderes Design hat keine Flächen */
    const js = JSON.parse(JSON.stringify(A.p)); o.gespeichert = js.meta.sperren && Object.keys(js.meta.sperren).length;
    o.projekt = (await V.aufruf('vizfoo_projekt', {})).daten.freiflaechen;
    const andere = Object.keys(GS.THEMES).find((k) => k !== A.p.meta.gestaltung);
    if (andere) { await V.aufruf('vizfoo_einstellen', { gestaltung: andere }); o.andere = (await el(g)).sz.sperre || null; await V.aufruf('vizfoo_rueckgaengig', {}); }
    /* Folienanteil: ohne Flächen */
    o.anteil = GS.sperreVon(Object.assign({}, g, { format: 'halb' }), GS.theme(A.p.meta.gestaltung), A.p);
    /* Dialog und Inspektor */
    A.sperreDesignDialog(); const d = document.querySelector('.dlg'); o.dialog = { da: !!d, unten: d && d.querySelector('#sp-unten').value, ecke: d && d.querySelector('#sp-oben-rechts-b').value, ohne: d && d.querySelector('#sp-ohne-kennzeichnung').checked };
    d.querySelector('#sp-unten').value = '90'; Array.from(d.querySelectorAll('.dlg-fuss button')).pop().click();
    o.nachDialog = GS.sperreDesign(GS.theme(A.p.meta.gestaltung), A.p).unten;
    A.zeige ? 0 : 0; o.feld = A.sperreFeld(g).indexOf('gf-s') > 0; o.text = A.sperreText(GS.sperreDesign(GS.theme(A.p.meta.gestaltung), A.p));
    /* Englisch: Dialogtexte übersetzt */
    o.keineAlle = (await V.aufruf('vizfoo_einstellen', { freiflaechen: 'keine' })).daten.freiflaechen;
    return o;
  });
  ok('ohne Angabe unverändert', !r.ohne.sperre && r.ohne.x === 96, JSON.stringify(r.ohne));
  ok('Design: Angabe gespeichert', r.setzen && r.setzen.unten === 120 && r.setzen.ecken['oben-rechts'].b === 400 && r.setzen.ohne[0] === 'kennzeichnung');
  ok('linker Rand rückt ein', r.mit.x >= 224 && r.mit.qx >= 224, 'x ' + r.mit.x);
  ok('Titel weicht der Ecke aus', r.mit.tr <= 1920 - 400 - 20, 'rechts ' + r.mit.tr);
  ok('Inhalt beginnt unter der Ecke', r.mit.y >= 174, 'y ' + r.mit.y);
  ok('Fußzeile über dem unteren Streifen', r.mit.qy + 28 <= 1080 - 120 && r.mit.b < r.mit.qy, 'Quelle y ' + r.mit.qy + ', Inhalt bis ' + r.mit.b);
  ok('Kennzeichnung entfällt', r.mit.kennz === false);
  ok('nichts liegt in den Flächen', r.frei.length === 0, r.frei.join(', '));
  ok('Prüfung ohne Befund zur Fläche', !JSON.stringify(r.befunde1).includes('freizuhaltende'));
  ok('Folie aus Teilen nutzt die übrige Fläche', r.folie.x >= 224 && r.folie.felder[0] >= 224, JSON.stringify(r.folie));
  ok('je Folie: keine', r.keine.includes('freiflaechen') && r.keineX === 96 && !r.keineSp);
  ok('je Folie: eigene Angabe', r.eigen.includes('freiflaechen') && r.eigenTitelY >= 224 && r.eigenX === 96 && r.grafik && r.grafik.oben === 200, 'Titel y ' + r.eigenTitelY);
  ok('je Folie: zurück zum Design', r.design.includes('freiflaechen') && r.designWeg && /Nothing to change/.test(r.gleich));
  ok('Prüfung meldet Element in der Fläche', JSON.stringify(r.regeln).includes('freizuhaltende Fläche'), JSON.stringify(r.regeln).slice(0, 200));
  ok('im Projekt gespeichert und gemeldet', r.gespeichert === 1 && r.projekt && r.projekt.links === 200);
  ok('anderes Design ohne Flächen', r.andere === null);
  ok('Folienanteil ohne Flächen', r.anteil === null);
  ok('Dialog zeigt und übernimmt die Werte', r.dialog.da && r.dialog.unten === '120' && r.dialog.ecke === '400' && r.dialog.ohne === true && r.nachDialog === 90, JSON.stringify(r.dialog));
  ok('Auswahl im Reiter Grafik und Kurztext', r.feld && /unten 90/.test(r.text) && /links 200/.test(r.text), r.text);
  ok('Flächen entfernen', r.keineAlle === 'keine');
  ok('keine Seitenfehler', err.length === 0, err.join(' | '));
  await b.close(); process.exit(fehler ? 1 : 0);
})();
