// vizfoo · Teilprüfung Schutz: Dateien mit riesigen Zahlen, fremden Formen und fremden Texten bringen vizfoo nicht zum Stehen
//   - Zeichenschutz: alle Formen mit extremen Zahlen in jedem Feld und jeder Spalte, 5.000 Zeilen, 3.000 Listeneinträgen und langen Texten
//     zeichnen in unter einer Sekunde; das Projekt selbst bleibt unverändert, gewöhnliche Grafiken gehen unangetastet durch
//   - Merker: Nach einem Hänger zeigt das nächste Laden einen Platzhalter mit „Trotzdem zeichnen“; gewöhnliches Neuladen nicht
//   - unbekannte Formen bleiben in der Datei und erscheinen als Platzhalter, überall in der Oberfläche und in allen Exporten
//   - Farben in Symbolen, Namen wie „constructor“, Auswahl „Freizuhaltende Flächen“, im KI-Server gespeicherte Dateien, Breite der Kopfleiste
// Aufruf: node tests/teil-schutz.js [Pfad zur App] [--edition ORDNER] [--nur text]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { spawn } = require('child_process');
const ARGV = process.argv.slice(2), wahl = (n) => (ARGV.includes(n) ? ARGV[ARGV.indexOf(n) + 1] : null);
const ED = path.resolve(wahl('--edition') || path.join(__dirname, '..', '..', 'editions', 'neutral'));
const APP = ARGV[0] && !ARGV[0].startsWith('--') ? path.resolve(ARGV[0]) : path.resolve(ED, JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8')).ausgabe || 'dist/vizfoo.html');
const NUR = wahl('--nur'); // nur Prüfungen, deren Name diesen Text enthält
/* gemeinsam genutzte Rechner in der CI sind langsamer und schwanken stärker */
const GRENZE = process.env.CI ? 3000 : 1000, HAENGT = 10000, FENSTER = 4;
let fehler = 0, gelaufen = 0; const ok = (n, b, d) => { console.log((b ? '  ok      ' : '  FEHLER  ') + n + (d ? '  ·  ' + d : '')); if (!b) fehler++; };
const js = (x) => JSON.stringify(x);
const teil = async (name, fn) => { if (NUR && !name.includes(NUR)) return; gelaufen++; try { await fn(); } catch (e) { ok(name, false, String((e && e.message) || e).split('\n')[0].slice(0, 300)); } };

const starten = async () => require('./browser-de')(await chromium.launch());
const seite = async (b, datei, o) => {
  const p = await b.newPage(Object.assign({ viewport: { width: 1440, height: 900 } }, o)); p.setDefaultTimeout(20000); p.meldungen = [];
  p.on('pageerror', (e) => p.meldungen.push(e.message));
  await p.goto('file://' + (datei || APP)); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  return p;
};
const zu = (b) => Promise.race([b.close().catch(() => {}), new Promise((g) => setTimeout(g, 1500))]);

/* ---------------------------------------------------------------- im Browser: extreme Grafiken bauen und die Zeichnung messen */
const GIFT = () => {
  const zahl = (x, defs, k, w) => { let n = 0; (Array.isArray(x) ? x : [x]).forEach((o) => { if (!o || typeof o !== 'object') return; (defs || []).forEach((d) => {
    if (d.typ === 'zahl' && (!k || d.k === k)) { o[d.k] = w; n++; } else if (d.typ === 'liste' && Array.isArray(o[d.k])) n += zahl(o[d.k], d.sub, k, w); }); }); return n; };
  const felder = (defs) => [].concat(...(defs || []).map((d) => (d.typ === 'zahl' ? [d.k] : d.typ === 'liste' ? felder(d.sub) : [])));
  const lang = (t, zeichen, trenn) => (t + trenn).repeat(Math.ceil(zeichen / (t.length + trenn.length)));
  window.__gift = {
    faelle: (key) => {
      const m = GS.MODULE[key], g = GS.neueGrafik(key), F = [], W = [1e6, 1e9, -1e9, 1e308, 'NaN', '1e308'];
      const fk = Array.from(new Set(felder(m.felder))); if (fk.length) W.forEach((w) => F.push(['felder', null, w])); if (fk.length > 1) fk.forEach((k) => [1e6, -1e9, 1e308].forEach((w) => F.push(['felder', k, w])));
      if (g.daten && g.daten.zeilen.length) {
        const zs = g.daten.spalten.map((s, i) => (s.typ === 'zahl' ? i : -1)).filter((i) => i >= 0);
        if (zs.length) W.forEach((w) => F.push(['spalte', -1, w])); if (zs.length > 1) zs.forEach((i) => [1e9, -1e9].forEach((w) => F.push(['spalte', i, w]))); if (zs.length) F.push(['zelle', 0, 1e9], ['zelle', 0, 1e308]);
        F.push(['zeilen', null, 5000]);
      }
      if (Object.values(g.felder).some((l) => Array.isArray(l) && l.length && typeof l[0] === 'object')) F.push(['listen', null, 3000]);
      F.push(['text', ' ', 50000], ['text', ';', 50000]);
      return F;
    },
    bauen: (key, [art, k, w]) => {
      const g = GS.neueGrafik(key), m = GS.MODULE[key], d = g.daten;
      if (art === 'felder') zahl(g.felder, m.felder, k, w);
      if (art === 'spalte' || art === 'zelle') d.zeilen.forEach((z, r) => d.spalten.forEach((s, i) => { if (s.typ === 'zahl' && (art === 'zelle' ? r === 0 : k < 0 || k === i)) z[i] = w; }));
      if (art === 'zeilen') { const z = d.zeilen.slice(); while (d.zeilen.length < w) d.zeilen.push(z[d.zeilen.length % z.length].map((c, i) => (i === 0 && typeof c === 'string' ? c + ' ' + d.zeilen.length : c))); }
      if (art === 'listen') Object.keys(g.felder).forEach((q) => { const l = g.felder[q]; if (!Array.isArray(l) || !l.length || typeof l[0] !== 'object') return; const o = GS.clone(l); while (l.length < w) { const y = GS.clone(o[l.length % o.length]); if (y.id) y.id += '_' + l.length; l.push(y); } });
      if (art === 'text') { g.titel = lang('Wort', w, ' '); m.felder.forEach((f) => { if ((f.typ === 'text' || f.typ === 'area' || f.typ === 'strs') && typeof g.felder[f.k] === 'string') g.felder[f.k] = lang(g.felder[f.k] || 'Wort', w, k); }); if (d && d.zeilen[0]) d.zeilen[0] = d.zeilen[0].map((c) => (typeof c === 'string' ? lang(c || 'Wort', w, k) : c)); }
      return g;
    },
    messen: async (key, fall) => {
      const A = GS.App, g = __gift.bauen(key, fall), vorher = JSON.stringify(g); let best = null;
      for (let i = 0; i < 3 && (!best || best.ms > window.__grenze * 0.7); i++) {
        const t = performance.now(), sz = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: { meta: A.p.meta, grafiken: [g] } }), svg = GS.SVG.string(GS.endFrame(sz), A.T(), {});
        const ms = performance.now() - t; if (!best || ms < best.ms) best = { ms, n: sz.els.length, svg: svg.length };
      }
      return Object.assign(best, { gleich: JSON.stringify(g) === vorher });
    }
  };
};
const messreihe = async (nr, alle) => {
  let b, p; const F = [], stat = { n: 0, max: 0, wo: '' };
  const auf = async () => { b = await starten(); p = await seite(b); await p.evaluate(GIFT); await p.evaluate((g) => { window.__grenze = g; console.error = () => {}; }, GRENZE); };
  await auf();
  for (const key of alle.filter((_, i) => i % FENSTER === nr)) for (const fall of await p.evaluate((k) => __gift.faelle(k), key)) {
    let r = null, uhr = null;
    try { r = await Promise.race([p.evaluate(([k, f]) => __gift.messen(k, f), [key, fall]), new Promise((_, x) => { uhr = setTimeout(() => x(new Error('hängt')), HAENGT); })]); }
    catch (e) { F.push(key + ' ' + js(fall) + ': ' + e.message.split('\n')[0].slice(0, 120)); await zu(b); await auf(); }
    clearTimeout(uhr); if (!r) continue;
    stat.n++; if (r.ms > stat.max) { stat.max = r.ms; stat.wo = key + ' ' + js(fall); }
    if (r.ms > GRENZE) F.push(key + ' ' + js(fall) + ': ' + Math.round(r.ms) + ' ms, ' + r.n + ' Elemente'); if (!r.gleich) F.push(key + ' ' + js(fall) + ': Projekt verändert'); if (!(r.n > 0)) F.push(key + ' ' + js(fall) + ': leer');
  }
  if (p.meldungen.length) F.push('unbehandelt: ' + p.meldungen[0]);
  await zu(b); return { F, stat };
};

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-schutz-'));
  const b = await starten();

  /* ================================================================ 1 Zeichenschutz */
  await teil('Zeichenschutz: gewöhnliche Grafiken unberührt', async () => {
    const p = await seite(b), r = await p.evaluate(() => { const f = []; let n = 0; ['de', 'en'].forEach((l) => { GS.inhaltFest(l); GS.MODUL_ORDER.forEach((k) => { const g = GS.neueGrafik(k); n++; if (GS.Zeichenschutz.begrenze(g).g !== g) f.push(l + '/' + k); }); }); GS.inhaltFest(null); return { f, n }; });
    ok('Zeichenschutz: gewöhnliche Grafiken unberührt', !r.f.length, r.f.slice(0, 5).join(', ') || r.n + ' Beispiele'); await p.close();
  });
  await teil('Zeichenschutz: extreme Werte', async () => {
    const p = await seite(b), alle = await p.evaluate(() => GS.MODUL_ORDER.slice()); await p.close();
    const E = await Promise.all(Array.from({ length: FENSTER }, (_, i) => messreihe(i, alle))), F = [].concat(...E.map((e) => e.F)), S = E.map((e) => e.stat), top = S.reduce((m, s) => (s.max > m.max ? s : m), S[0]);
    ok('Zeichenschutz: extreme Werte', !F.length, F.length ? F.length + ' Fälle: ' + F.slice(0, 6).join(' | ') : alle.length + ' Formen, ' + S.reduce((s, x) => s + x.n, 0) + ' Zeichnungen, längste ' + Math.round(top.max) + ' ms (' + top.wo + ')');
  });
  await teil('Zeichenschutz: große Skala bleibt richtig', async () => {
    const p = await seite(b), r = await p.evaluate(async () => { const g = GS.neueGrafik('spinne'); g.felder.max = 1e6; const sz = await GS.resolve(g, { projekt: { meta: {}, grafiken: [g] } }); return { ringe: sz.els.filter((e) => /^ring:/.test(e.id)).length, text: sz.els.filter((e) => /^rl:/.test(e.id)).map((e) => e.text), warn: sz.warn }; });
    ok('Zeichenschutz: große Skala bleibt richtig', r.ringe >= 3 && r.ringe <= 12 && r.text.includes('1000000'), js(r)); await p.close();
  });
  await teil('Zeichenschutz: Kürzung wird gemeldet', async () => {
    const p = await seite(b), r = await p.evaluate(async () => { const g = GS.neueGrafik('balken'); while (g.daten.zeilen.length < 6000) g.daten.zeilen.push(['Z' + g.daten.zeilen.length, 1]); const sz = await GS.resolve(g, { projekt: { meta: {}, grafiken: [g] } }); return sz.warn; });
    ok('Zeichenschutz: Kürzung wird gemeldet', r.some((w) => /von 6\.000 Zeilen/.test(w)), js(r)); await p.close();
  });
  await teil('Zeichenschutz: Bühne, Teil einer Folie, Lagebild', async () => {
    const p = await seite(b), r = await Promise.race([p.evaluate(async () => {
      const A = GS.App, o = {}, gift = GS.neueGrafik('spinne'); gift.felder.max = 1e6; const t = performance.now();
      A.commit(() => { A.p.grafiken = [gift]; A.cur = gift.id; }, { was: 'alles' }); await A.ladeGrafik({ neu: true }); o.buehne = document.querySelectorAll('.gs-flaeche svg [data-id]').length > 5;
      const f = GS.neueGrafik('folie'), s = GS.clone(gift); s.id = 'teil1'; s.feld = 0; f.teile = [s]; o.folie = (await GS.resolve(f, { projekt: { meta: {}, grafiken: [f] } })).els.length;
      /* viele Zeilen mal viele Hinweiszeilen: Hier stand die Bühne, obwohl die Zeichnung selbst schnell war */
      const v = GS.neueGrafik('vergleichsprofil'), z = v.daten.zeilen.slice(); while (v.daten.zeilen.length < 5000) v.daten.zeilen.push(z[v.daten.zeilen.length % z.length].slice()); A.p.grafiken = [v]; A.cur = v.id; await A.ladeGrafik({ neu: true, morph: false }); o.profil = document.querySelectorAll('.gs-flaeche svg [data-id]').length > 1000;
      const l = GS.neueGrafik('lagebild'); l.felder.kacheln = [{ grafik: gift.id }]; o.lage = (await GS.resolve(l, { projekt: { meta: {}, grafiken: [l, gift] } })).els.length; o.ms = performance.now() - t; return o;
    }), new Promise((_, x) => setTimeout(() => x(new Error('hängt')), HAENGT))]);
    ok('Zeichenschutz: Bühne, Teil einer Folie, Lagebild', r.buehne && r.folie > 10 && r.lage > 10 && r.profil && r.ms < 5 * GRENZE, js(r)); await p.close();
  });

  /* ================================================================ 2 Merker nach einem Hänger */
  await teil('Merker', async () => {
    const p0 = await seite(b), datei = path.join(tmp, 'merker.html');
    fs.writeFileSync(datei, await p0.evaluate(() => { const A = GS.App; A.p = A.normalize({ meta: { sprache: 'de' }, grafiken: [GS.neueGrafik('balken'), GS.neueGrafik('linie')] }); A.cur = A.p.grafiken[0].id; return A.serialisieren(); })); await p0.close();
    const p = await seite(b, datei), lage = () => p.evaluate(async () => { await new Promise((w) => setTimeout(w, 300)); const k = document.querySelector('.gs-trotzdem'); return { schutz: (GS.App.player.sz || {}).platzhalter || '', knopf: k ? k.textContent : '', rest: sessionStorage.getItem(GS.PRODUKT + '-zeichnet') }; });
    const frisch = await lage();
    await p.evaluate(() => { GS.Zeichenschutz.merken(GS.App.p.grafiken[0]); }); await p.reload(); await p.waitForFunction(() => window.__gsBereit === true); const neuGeladen = await lage();
    /* Hänger nachstellen: Der Merker steht, und das Fenster kommt nicht mehr dazu, ihn beim Verlassen wegzunehmen */
    await p.evaluate(() => { GS.Zeichenschutz.merken(GS.App.p.grafiken[0]); const k = GS.PRODUKT + '-zeichnet', v = sessionStorage.getItem(k); window.addEventListener('pagehide', () => sessionStorage.setItem(k, v)); }); await p.reload(); await p.waitForFunction(() => window.__gsBereit === true); const nachHaenger = await lage();
    const andere = await p.evaluate(async () => (await GS.resolve(GS.App.p.grafiken[1], { projekt: GS.App.p })).platzhalter || '');
    const geaendert = await p.evaluate(async () => { const g = GS.clone(GS.App.p.grafiken[0]); g.titel = 'Anders'; return (await GS.resolve(g, { projekt: GS.App.p })).platzhalter || ''; });
    if (nachHaenger.knopf) await p.click('.gs-trotzdem'); const danach = await lage();
    ok('Merker: normale Nutzung und Neuladen bleiben ungestört', !frisch.schutz && !frisch.knopf && !frisch.rest && !neuGeladen.schutz && !neuGeladen.rest, js([frisch, neuGeladen]));
    ok('Merker: nach einem Hänger Platzhalter mit „Trotzdem zeichnen“', nachHaenger.schutz === 'gesperrt' && nachHaenger.knopf === 'Trotzdem zeichnen' && !andere && !geaendert, js([nachHaenger, andere, geaendert]));
    ok('Merker: „Trotzdem zeichnen“ zeichnet', !danach.schutz && !danach.knopf && !danach.rest, js(danach)); await p.close();
  });

  /* ================================================================ 3 Unbekannte Formen */
  const FREMD = { id: 'fremd1', modul: 'hologramm', titel: 'Aus der Zukunft', felder: { tiefe: 3, liste: [{ a: 1 }] }, daten: { spalten: [{ k: 'x', label: 'X', typ: 'text' }, { k: 'w', label: 'W', typ: 'zahl' }], zeilen: [['a', 1]] }, neuesFeld: { bleibt: true } };
  await teil('Unbekannte Form', async () => {
    const p = await seite(b); await p.evaluate(() => { window.__dl = []; GS.App.download = (blob, name) => window.__dl.push(name + ':' + blob.size); });
    const n = await p.evaluate((F) => {
      const A = GS.App, f = GS.neueGrafik('folie', false); f.teile = [Object.assign(GS.clone(F), { id: 'fremdteil', feld: 0 }), Object.assign(GS.neueGrafik('textblock'), { feld: 1 })];
      const q = A.normalize({ meta: { sprache: 'de' }, grafiken: [GS.clone(F), GS.neueGrafik('balken'), f, { modul: 7 }, { titel: 'ohne Form' }, null, { modul: '' }, { modul: '  ' }] }), g = q.grafiken[0];
      const zwei = A.normalize(GS.clone(q)); A.commit(() => { A.p = q; A.cur = 'fremd1'; }, { was: 'alles' });
      return { n: q.grafiken.length, felder: g && g.felder, daten: g && g.daten, neu: g && g.neuesFeld, teile: (q.grafiken[2] || {}).teile && q.grafiken[2].teile.length, stabil: JSON.stringify(zwei.grafiken) === JSON.stringify(q.grafiken) };
    }, FREMD);
    ok('Unbekannte Form bleibt mit allen Angaben, Unbrauchbares entfällt', n.n === 3 && js(n.felder) === js(FREMD.felder) && js(n.daten) === js(FREMD.daten) && js(n.neu) === js(FREMD.neuesFeld) && n.teile === 2 && n.stabil, js(n));
    const bild = await p.evaluate(async () => { const A = GS.App, sz = await GS.resolve(A.p.grafiken[0], { projekt: A.p }), fo = await GS.resolve(A.p.grafiken[2], { projekt: A.p }), direkt = GS.Zeichenschutz.platzhalter(A.p.grafiken[0]); return { art: sz.platzhalter, texte: sz.els.filter((e) => e.t === 'text').map((e) => e.text), folie: fo.els.filter((e) => e.t === 'text').map((e) => e.text), direkt: direkt.els.length }; });
    ok('Unbekannte Form erscheint als Platzhalter, auch als Teil einer Folie', bild.art === 'unbekannt' && bild.texte.includes('Aus der Zukunft') && bild.texte.some((t) => /^Diese Form kennt Ihre Fassung von vizfoo noch nicht\./.test(t)) && bild.folie.some((t) => /^Diese Form kennt/.test(t)) && bild.direkt > 2, js(bild));
    const ui = await p.evaluate(async () => {
      const A = GS.App, w = (ms) => new Promise((r) => setTimeout(r, ms)), f = [], mach = async (name, fn) => { try { await fn(); await w(60); } catch (e) { f.push(name + ': ' + e.message); } }, weg = () => document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
      for (const id of ['fremd1', 'fremdteil']) {
        await mach('wählen', async () => { A.waehle('fremd1' === id ? id : A.p.grafiken[2].id); if (id !== 'fremd1') { A.teil = id; A.aktualisieren('alles'); } await w(200); });
        for (const t of GS.Inspektor.tabs().map((x) => x[0])) await mach('Reiter ' + t, () => { A.tab = t; A.inspektorRendern(); });
        await mach('Klick auf den Platzhalter', () => { const r = document.querySelector('.gs-flaeche').getBoundingClientRect(); ['pointermove', 'pointerdown', 'pointerup', 'click', 'dblclick'].forEach((k) => { const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); el.dispatchEvent(new (/^pointer/.test(k) ? PointerEvent : MouseEvent)(k, { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); }); });
        await mach('Datentabelle', () => { A.datentabelle(); weg(); });
        await mach('Befehlszeile', () => ['Titel Neu', 'zeile a 3', 'einheit %', 'linie', '12'].forEach((q) => GS.Buehne.befehle(q)));
        await mach('Kopilot', () => { GS.CP.AUFTRAEGE.forEach((a) => GS.CP.auftragText(a, {}, 'TEST-1')); GS.Copilot.oeffnen({}); weg(); });
        await mach('Tabelle ersetzen', async () => { const t = GS.Buehne.nachKopf(A.g(), [['X', 'W'], ['a', 2]]); if (!t) throw new Error('leer'); GS.Buehne.vorgaben(A.g()); GS.Buehne.ohneBeispielangaben(A.g()); });
      }
      A.teil = null; A.waehle('fremd1'); await w(150);
      await mach('Prüfung', async () => { GS.Pruefung.befunde = null; const r = await GS.Pruefung.laufen(); if (!r.some((x) => x.gid === 'fremd1' && /kennt Ihre Fassung/.test(x.msg || GS.Pruefung.text(x)))) f.push('Prüfung nennt die Form nicht'); });
      const ids = A.p.grafiken.map((g) => g.id), vor = JSON.stringify(A.p.grafiken[0].felder) + A.p.grafiken[0].schrittplan;
      await mach('Sammeländerung', async () => { GS.Sammel.oeffnen(); await w(150); weg(); GS.Sammel.anwenden(ids, { quelle: 'Q', einheit: '%', dec: 1, aufbau: 'alles', suchen: { von: 'Zukunft', nach: 'Zukunft', bereiche: { titel: true, angaben: true, inhalt: true, daten: true } } }); if (JSON.stringify(A.p.grafiken[0].felder) + A.p.grafiken[0].schrittplan !== vor) f.push('Sammeländerung greift in fremde Felder'); });
      await mach('Vorschaubilder', async () => { const s = await A.thumb(A.p.grafiken[0]); if (!/<svg/.test(s)) f.push('kein Vorschaubild'); });
      await mach('Präsentation', async () => { A.praesentieren('fremd1'); await w(300); if (!document.querySelector('.praes svg')) f.push('Präsentation leer'); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(100); document.querySelectorAll('.praes').forEach((x) => x.remove()); });
      await mach('Design', async () => { GS.Design.oeffnen({ rezept: GS.Design.rezeptAus(A.T()) }); await w(300); weg(); });
      await mach('Sprachwechsel', async () => { GS.I18N.grafikUebersetzen(GS.clone(A.p.grafiken[0]), 'de', 'en'); });
      await mach('Rückgängig', async () => { A.undo(); await w(200); if (!A.p.grafiken.some((g) => g.id === 'fremd1')) f.push('nach Rückgängig weg'); });
      for (const fmt of ['svg', 'png', 'pdf', 'pptx', 'drawio', 'csv', 'xls', 'json', 'html']) await mach('Export ' + fmt, async () => { const n = window.__dl.length; A.cur = 'fremd1'; await GS.Export.ausfuehren(fmt, { welche: 'alle', zustand: 'ende' }); if (window.__dl.length === n) f.push('Export ' + fmt + ' ohne Datei'); });
      return f;
    });
    ok('Unbekannte Form: Reiter, Prüfung, Sammeländerung, Präsentation, Exporte', !ui.length && !p.meldungen.length, ui.concat(p.meldungen).slice(0, 8).join(' | ') || 'neun Formate');
    const html = await p.evaluate(() => GS.App.serialisieren()), d2 = path.join(tmp, 'fremd.html'); fs.writeFileSync(d2, html);
    const p2 = await seite(b, d2), wieder = await p2.evaluate(() => { const g = GS.App.p.grafiken.find((x) => x.id === 'fremd1'); return g && [g.modul, g.felder, g.neuesFeld]; });
    ok('Unbekannte Form übersteht Speichern und Öffnen', js(wieder) === js(['hologramm', FREMD.felder, FREMD.neuesFeld]), js(wieder)); await p2.close(); await p.close();
  });

  /* ================================================================ 4 Farben in Symbolen */
  await teil('Symbolfarben', async () => {
    const p = await seite(b), r = await p.evaluate(() => {
      const T = GS.theme(GS.STANDARD), boese = ['"/><script>x</script>', 'red" onload="x', 'url(http://x.example/a)', '#12', '#12345', 'var(--a);x', 'expression(1)', {}, 5], gut = ['#1A2B3C', '#abc', '#11223344', 'red', 'currentColor', 'var(--leit)'], f = [], arten = { linie: 0, flaeche: 0 };
      GS.SATZ_ORDER.forEach((set) => { const key = Object.keys(GS.icons[set].svg)[0]; if (!key) return; const roh = { set, key, svg: GS.icons[set].svg[key] }, art = GS.SATZ[set].art === 'linie' ? 'linie' : 'flaeche'; arten[art]++;
        boese.forEach((c) => { const s = GS.iconColored(roh, T, c, c) + GS.iconParts(set + ':' + key, T, c, c).rootAttr; if (/script|onload|example|expression|\[object|"5"|#12"|#12345"|;x/.test(s)) f.push(set + ' ' + String(c)); });
        if (art === 'linie') gut.forEach((c) => { if (GS.iconColored(roh, T, c).indexOf(c) < 0 && /currentColor/.test(roh.svg)) f.push(set + ' lehnt ' + c + ' ab'); });
        const T2 = Object.assign({}, T, { c: Object.assign({}, T.c, { primary: '"><script>', accent: '"><script>', text: '"><script>' }) }); if (/script/.test(GS.iconColored(roh, T2) + GS.iconParts(set + ':' + key, T2).rootAttr)) f.push(set + ' Farbe des Designs'); });
      return { f, arten };
    });
    ok('Symbolfarben: nur Farbcodes gelangen in das SVG', !r.f.length && r.arten.linie + r.arten.flaeche > 0, r.f.slice(0, 5).join(' | ') || js(r.arten)); await p.close();
  });

  /* ================================================================ 5 Namen, die jedes Objekt erbt */
  await teil('Geerbte Namen', async () => {
    const p = await seite(b), r = await p.evaluate(async () => {
      const A = GS.App, f = []; for (const n of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']) {
        const g = GS.neueGrafik('balken'), felder = JSON.parse('{"farbe":"' + n + '"}'), un = { modul: n, titel: 'Form ' + n, felder: {} };
        const q = A.normalize({ meta: { sprache: 'de', gestaltung: n }, grafiken: [un, Object.assign(g, { format: n, rahmen: n, schrittplan: n, kennzeichnung: n, anim: { tempo: n } }), Object.assign(GS.neueGrafik('folie'), { felder: { aufteilung: n } }), Object.assign(GS.neueGrafik('schichten'), { extras: [{ id: 'x1', typ: 'symbol', symbol: n, farbe: n, x: 10, y: 10, b: 50, h: 50, groesse: n }] })] });
        void felder; if (q.grafiken.length !== 4) f.push(n + ': ' + q.grafiken.length + ' statt 4 Grafiken');
        A.p = q; A.cur = q.grafiken[0].id; A.aktualisieren('alles');
        for (const x of q.grafiken) { try { const sz = await GS.resolve(x, { theme: n, projekt: q }); const s = GS.SVG.string(GS.endFrame(sz), GS.theme(n), {}); if (/native code|\[object/.test(s)) f.push(n + '/' + x.modul + ': Quelltext im Bild'); if (x.modul !== n && sz.platzhalter) f.push(n + '/' + x.modul + ': ' + sz.warn.join()); } catch (e) { f.push(n + '/' + x.modul + ': ' + e.message); } }
        if (GS.iconRef(n, A.T())) f.push(n + ': Symbol'); GS.spracheSetzen('en', false); if (GS.t(n) !== n) f.push(n + ': Wörterbuch'); GS.spracheSetzen('de', false);
      }
      return f;
    });
    const datei = path.join(tmp, 'constructor.html'); fs.writeFileSync(datei, await p.evaluate(() => { const A = GS.App; return A.pristine.replace(/(<script type="application\/json" id="app-state">)[\s\S]*?(<\/script>)/, (_, a, c) => a + JSON.stringify({ cfg: { modus: 'studio' }, projekt: { format: GS.FORMAT, version: 1, meta: { titel: 'T' }, grafiken: [{ id: 'c1', modul: 'constructor', titel: 'Seltsam' }, GS.neueGrafik('balken')] } }) + c); }));
    let offen = false; try { const p2 = await b.newPage(); await p2.goto('file://' + datei); await p2.waitForFunction(() => window.__gsBereit === true, null, { timeout: 8000 }); offen = await p2.evaluate(() => GS.App.p.grafiken.length === 2); await p2.close(); } catch (e) { offen = false; }
    ok('Datei mit der Form „constructor“ öffnet sich', offen); ok('Geerbte Namen in Form, Design, Format, Symbol und Aufteilung', !r.length, r.slice(0, 6).join(' | ')); await p.close();
  });

  /* ================================================================ 6 Auswahl „Freizuhaltende Flächen“ */
  await teil('Freizuhaltende Flächen', async () => {
    const p = await seite(b); await p.evaluate(async () => { const A = GS.App, g = GS.neueGrafik('balken'); A.commit(() => { A.p.grafiken = [g]; A.cur = g.id; A.p.meta.sperren = { [A.p.meta.gestaltung]: GS.sperreNorm({ unten: 120 }) }; }, { was: 'alles' }); A.tab = 'grafik'; A.inspektorRendern(); });
    const st = () => p.evaluate(() => ({ s: GS.App.g().sperre === undefined ? 'design' : GS.App.g().sperre, w: document.querySelector('#gf-s').value, dlg: !!document.querySelector('.dlg #sp-unten') }));
    await p.selectOption('#gf-s', 'keine'); await p.waitForTimeout(250); const keine = await st(); await p.selectOption('#gf-s', 'design'); await p.waitForTimeout(250); const design = await st(); await p.selectOption('#gf-s', 'eigen'); await p.waitForTimeout(250); const eigen = await st();
    if (eigen.dlg) { await p.fill('#sp-unten', '200'); await p.click('.dlg .btn.primaer'); await p.waitForTimeout(250); } const fertig = await st();
    ok('Freizuhaltende Flächen: Auswahl im Reiter „Grafik“ wirkt', keine.s === 'keine' && keine.w === 'keine' && design.s === 'design' && eigen.dlg && fertig.s && fertig.s.unten === 200 && fertig.w === 'eigen', js([keine, design, eigen, fertig])); await p.close();
  });

  /* ================================================================ 7 Im KI-Server gespeicherte Datei */
  await teil('KI-Server', async () => {
    const ordner = fs.mkdtempSync(path.join(tmp, 'ki-')), srv = spawn(process.execPath, [path.join(__dirname, '..', '..', 'mcp', 'vizfoo-mcp.js'), '--app', APP, '--port', '47630', '--ordner', ordner, '--kein-browser'], { stdio: ['pipe', 'pipe', 'pipe'] }); let err = ''; srv.stderr.on('data', (c) => { err += c; });
    try {
      let adr = null; for (let i = 0; i < 80 && !adr; i++) { adr = /http:\/\/127\.0\.0\.1:\d+\//.exec(err); if (!adr) await new Promise((w) => setTimeout(w, 100)); }
      const p = await b.newPage(); await p.goto(adr[0]); await p.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 });
      const r = await p.evaluate(() => ({ html: GS.App.serialisieren(), pristine: GS.App.pristine, verbunden: !!document.querySelector('meta[name="vizfoo-bruecke"]') })); await p.close();
      const pg = await seite(b), gewoehnlich = await pg.evaluate(() => GS.App.pristine); await pg.close();
      const ohneStand = (h) => h.replace(/(<script type="application\/json" id="app-state">)[\s\S]*?(<\/script>)/, '$1$2');
      ok('KI-Server: gespeicherte Datei ohne Brücke und mit gewöhnlicher Richtlinie', r.verbunden && !/<meta name="vizfoo-bruecke"/.test(r.html) && !/<meta http-equiv="Content-Security-Policy"[^>]*connect-src 'self'/.test(r.html) && ohneStand(r.pristine) === ohneStand(gewoehnlich), js([r.verbunden, r.pristine.length, gewoehnlich.length]));
      const datei = path.join(tmp, 'ki.html'), alt = path.join(tmp, 'ki-alt.html'); fs.writeFileSync(datei, r.html); fs.writeFileSync(alt, r.html.replace('<meta name="viewport"', '<meta name="vizfoo-bruecke" content="/bruecke/abcdefghijklmnopqrstuvwxyz012345">\n<meta name="viewport"'));
      const an = []; for (const d of [datei, alt]) { const q = await seite(b, d); an.push(await q.evaluate(() => GS.Sicherung.an())); if (d === alt) an.push(await q.evaluate(() => !/<meta name="vizfoo-bruecke"/.test(GS.App.pristine))); await q.close(); }
      ok('KI-Server: automatische Sicherung der gespeicherten Datei ist an, auch bei älteren Dateien', an.every(Boolean), js(an));
    } finally { srv.kill(); }
  });

  /* ================================================================ 8 Kopfleiste */
  await teil('Kopfleiste', async () => {
    const F = [];
    for (const lang of ['de', 'en']) {
      const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); await p.goto('file://' + APP + '?lang=' + lang); await p.waitForFunction(() => window.__gsBereit === true); await p.waitForTimeout(300);
      for (let w = 1024; w <= 1600; w += w === 1024 ? 6 : 10) {
        await p.setViewportSize({ width: w, height: 900 });
        const r = await p.evaluate(() => { GS.App.pruefZahl = { f: 8, w: 88 }; GS.App.topRendern(); document.body.classList.add('ist-dirty'); const t = document.querySelector('.tb'); return { ueber: t.scrollWidth - t.clientWidth, rechts: Math.max(...[...t.children].map((x) => x.getBoundingClientRect().right)) - t.getBoundingClientRect().right, doc: document.documentElement.scrollWidth - innerWidth }; });
        if (r.ueber > 0 || r.rechts > 0 || r.doc > 0) F.push(lang + ' ' + w + ': ' + Math.round(Math.max(r.ueber, r.rechts, r.doc)));
      }
      await p.close();
    }
    ok('Kopfleiste passt von 1024 bis 1600 Pixeln, deutsch und englisch', !F.length, F.slice(0, 8).join(' | '));
  });

  await zu(b); fs.rmSync(tmp, { recursive: true, force: true });
  if (!gelaufen) ok('Auswahl mit --nur', false, 'keine Prüfung enthält „' + NUR + '“');
  console.log(fehler ? fehler + ' Fehler' : 'alles in Ordnung'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
