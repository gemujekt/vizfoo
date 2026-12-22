// vizfoo · Testsuite (ein Befehl: npm test)
// Prüft die gebaute Datei einer Edition in einem Chromium ohne Bildschirm:
//   Laden ohne Fehler, alle Module in allen Gestaltungen, Bildvergleich gegen Referenz, alle Exporte mit Dateisignatur,
//   Empfänger-HTML offline unter strenger Sicherheitsrichtlinie, Speichern in place, Copilot-Übernahme, Excel-Import, Prüfung.
// Aufruf: node tests/testsuite.js [--edition ORDNER] [--referenz] [--schnell]
//   --edition   Edition (Standard: ../editions/neutral); Referenzbilder liegen in ORDNER/tests/referenz.json
//   --referenz  Referenzbilder neu anlegen (nach gewollten Gestaltungsänderungen)
//   --schnell   ohne Video, GIF und Bildvergleich
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2), ARG = new Set(ARGV);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const REF = path.join(ED, 'tests', 'referenz.json'), REF_EL = path.join(ED, 'tests', 'elemente.json'); fs.mkdirSync(path.dirname(REF), { recursive: true });
const OUT = path.join(__dirname, 'output'); fs.mkdirSync(OUT, { recursive: true });
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden, info: info || '' }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const t0 = Date.now();
  const b = require('./browser-de')(await chromium.launch());
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('vizfoo-Testsuite: Edition ' + EDI.id + ', ' + DATEI);

  // 1 Laden
  const tl = Date.now(); await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  const info = await p.evaluate(() => ({ v: GS.VERSION, n: GS.MODUL_ORDER.length, t: Object.keys(GS.THEMES).length, csp: !!document.querySelector('meta[http-equiv="Content-Security-Policy"]') }));
  ok('Studio lädt', true, (Date.now() - tl) + ' ms, Version ' + info.v + ', ' + info.n + ' Module, CSP ' + (info.csp ? 'aktiv' : 'fehlt'));
  ok('Sicherheitsrichtlinie im Studio', info.csp);
  await p.evaluate(() => { window.__dl = []; GS.App.download = (blob, name) => window.__dl.push({ blob, name }); });
  const dateien = async () => p.evaluate(async () => { const r = []; for (const d of window.__dl) { const u = new Uint8Array(await d.blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); r.push({ name: d.name, b64: btoa(s) }); } window.__dl = []; return r; });

  // 2 Module in allen Gestaltungen, Bildvergleich
  const ref = fs.existsSync(REF) && !ARG.has('--referenz') ? JSON.parse(fs.readFileSync(REF, 'utf8')) : null;
  const mod = await p.evaluate(async ([ref, schnell]) => {
    const out = { fehler: [], warn: [], abw: [], bilder: {} };
    const W = 96, H = 54;
    for (const th of Object.keys(GS.THEMES)) for (const k of GS.MODUL_ORDER) {
      try {
        const g = GS.neueGrafik(k); if (k === 'lagebild') g.felder.kacheln = [];
        const sz = await GS.resolve(g, { theme: th, projekt: GS.App.p });
        sz.warn.forEach((w) => out.warn.push(th + '/' + k + ': ' + w));
        sz.els.filter((e) => e.t === 'text' && e.overflow).forEach((e) => out.warn.push(th + '/' + k + ': Überlauf ' + e.id));
        if (schnell) continue;
        const fr = GS.endFrame(sz), c = document.createElement('canvas'); c.width = W; c.height = H;
        const icons = await GS.iconBilder([fr], GS.theme(th), W / sz.W);
        GS.canvasFrame(c.getContext('2d'), fr, GS.theme(th), { scale: W / sz.W, icons });
        const d = c.getContext('2d').getImageData(0, 0, W, H).data, grau = [];
        for (let i = 0; i < d.length; i += 4) grau.push(Math.round(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11));
        out.bilder[th + '/' + k] = grau.join(',');
        if (ref && ref[th + '/' + k]) { const r = ref[th + '/' + k].split(',').map(Number); let s = 0; for (let i = 0; i < r.length; i++) s += Math.abs(r[i] - grau[i]); const m = s / r.length; if (m > 4) out.abw.push(th + '/' + k + ' (' + m.toFixed(1) + ')'); }
      } catch (e) { out.fehler.push(th + '/' + k + ': ' + e.message); }
    }
    return out;
  }, [ref, ARG.has('--schnell')]);
  ok('Alle Module in allen Gestaltungen aufbaubar', !mod.fehler.length, mod.fehler.slice(0, 5).join(' | ') || (info.n * info.t) + ' Darstellungen');
  // 2b Werte steuern die Darstellung (nicht nur den Text)
  const wb = await p.evaluate(async () => {
    const T = GS.STANDARD, P = GS.theme(T).c.primary, f = [];
    const els = async (g) => (await GS.resolve(g, { theme: T, projekt: GS.App.p })).els;
    let g = GS.neueGrafik('waffel'); g.felder.anteile[0].wert = 68;
    const voll = (await els(g)).filter((e) => /^w:0:\d+$/.test(e.id) && e.fill === P).length; if (voll !== 68) f.push('Waffel: ' + voll + ' statt 68 Felder');
    g = GS.neueGrafik('kpi'); const k0 = await els(g); g.felder.kacheln[0].wert = 68; const k1 = await els(g);
    const sp0 = k0.find((e) => e.id === 'k:0:sp'), sp1 = k1.find((e) => e.id === 'k:0:sp'), d1 = k1.find((e) => e.id === 'k:0:d');
    if (!(sp1.cy < sp0.cy)) f.push('Kennzahl: Verlauf folgt dem Wert nicht'); if (!/▲/.test(d1.text || '')) f.push('Kennzahl: Veränderung folgt dem Wert nicht');
    g = GS.neueGrafik('risikomatrix'); const r0 = (await els(g)).filter((e) => /^ap:/.test(e.id)).map((e) => e.id).join(); g.felder.appetit = 12; const r1 = (await els(g)).filter((e) => /^ap:/.test(e.id)).map((e) => e.id).join();
    if (!r0 || r0 === r1) f.push('Risiko-Heatmap: Appetit verschiebt die Grenzlinie nicht');
    return f;
  });
  ok('Werte steuern die Darstellung', !wb.length, wb.join(' | ') || 'Waffel, Kennzahlkachel, Risikoappetit');
  // 2c Mehrere Grafiken ändern: ein Rückgängig-Schritt, Symbole bleiben unberührt
  const sm = await p.evaluate(() => {
    const A = GS.App, f = [], vorher = JSON.stringify(A.p), stapel = A.undoS.length;
    const ids = A.p.grafiken.slice(0, 3).map((g) => g.id);
    const plan = GS.Sammel.anwenden(ids, { quelle: 'Testquelle', tempo: 'zuegig', suchen: { von: 'Beispiel', nach: 'Muster', gross: false, wort: false, bereiche: { titel: true, angaben: true, inhalt: true, daten: true } } });
    const gs = A.p.grafiken.filter((g) => ids.includes(g.id));
    if (plan.anzahl !== 3) f.push(plan.anzahl + ' statt 3 Grafiken geändert');
    if (!gs.every((g) => g.quelle === 'Testquelle' && g.anim.tempo === 'zuegig')) f.push('Quelle oder Tempo nicht gesetzt');
    if (A.p.grafiken.slice(3).some((g) => g.quelle === 'Testquelle')) f.push('nicht ausgewählte Grafik geändert');
    if (A.undoS.length !== stapel + 1) f.push((A.undoS.length - stapel) + ' Rückgängig-Schritte statt 1');
    A.undo(); if (JSON.stringify(A.p) !== vorher) f.push('Rückgängig stellt den Stand nicht wieder her');
    const g = GS.neueGrafik('schichten'), sym = g.felder.kernSymbol, r = GS.Sammel.wende(g, { suchen: { von: sym, nach: 'XX', bereiche: { titel: true, angaben: true, inhalt: true, daten: true } } });
    if (g.felder.kernSymbol !== sym) f.push('Suchen und Ersetzen hat ein Symbolfeld geändert');
    if (!r.ersetzt.length) f.push('Suchen und Ersetzen findet keine Texte');
    return f;
  });
  ok('Mehrere Grafiken ändern', !sm.length, sm.join(' | ') || 'drei Grafiken, ein Rückgängig-Schritt, Symbole unberührt');
  // 2d Eigene Designs: Generator, Prüfung, Import, Projekt, Rückgängig
  const de = await p.evaluate(async () => {
    const D = GS.Design, A = GS.App, f = [];
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const farbe = () => GS.hex([rnd() * 255, rnd() * 255, rnd() * 255]);
    for (let i = 0; i < 40; i++) for (const dunkel of [false, true]) {
      const e = D.erzeugen({ farben: [farbe(), farbe(), farbe()], dunkel, grau: ['kuehl', 'neutral', 'warm'][i % 3] });
      const w = D.pruefen(e.theme).filter((x) => x.art === 'warnung'); if (w.length) f.push((dunkel ? 'dunkel ' : 'hell ') + e.rezept.farben.join('/') + ': ' + w.map((x) => x.text).join('; '));
      if (e.theme.series.length < 7) f.push('zu wenige Reihen');
    }
    const t = D.farbenAusText('Primär #00457D, Akzent rgb(243, 146, 0), Grün RGB 0/145/110, hsl(200, 60%, 40%), Weiß #FFFFFF');
    if (t.farben.join() !== '#00457D,#F39200,#00916E,#297AA3' || t.verworfen.length !== 1) f.push('Farbcodes: ' + t.farben.join());
    const z = new JSZip(); z.file('ppt/theme/theme1.xml', '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="T"><a:themeElements><a:clrScheme name="Hausfarben"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2A44"/></a:dk2><a:lt2><a:srgbClr val="EEEEEE"/></a:lt2><a:accent1><a:srgbClr val="C8102E"/></a:accent1><a:accent2><a:srgbClr val="0072CE"/></a:accent2><a:accent3><a:srgbClr val="FFB81C"/></a:accent3><a:accent4><a:srgbClr val="00843D"/></a:accent4><a:accent5><a:srgbClr val="6D2077"/></a:accent5><a:accent6><a:srgbClr val="FFFFFF"/></a:accent6><a:hlink><a:srgbClr val="0072CE"/></a:hlink><a:folHlink><a:srgbClr val="6D2077"/></a:folHlink></a:clrScheme><a:fontScheme name="F"><a:majorFont><a:latin typeface="Georgia"/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/></a:minorFont></a:fontScheme></a:themeElements></a:theme>');
    const pp = await D.ausPptx(await z.generateAsync({ type: 'blob' }));
    if (pp.farben.slice(0, 5).join() !== '#C8102E,#0072CE,#FFB81C,#00843D,#6D2077' || pp.schrift !== 'Calibri' || pp.name !== 'Hausfarben') f.push('PowerPoint: ' + JSON.stringify(pp));
    const vor = JSON.stringify(A.p), stapel = A.undoS.length;
    const e = D.erzeugen({ name: 'Testmarke', farben: ['#C8102E', '#0072CE'], schrift: { name: 'Calibri' } });
    A.commit(() => { A.p.meta.designs.push({ id: 'dtest', name: 'Testmarke', rezept: e.rezept, theme: e.theme }); A.p.meta.gestaltung = 'dtest'; }, { was: 'alles' });
    const T = A.T(); if (T.id !== 'dtest' || T.c.primary !== e.theme.c.primary || T.font.face(400) !== 'Calibri') f.push('Design nicht aktiv');
    const sz = await GS.resolve(A.p.grafiken[0], { theme: 'dtest', projekt: A.p }), svg = GS.SVG.string(GS.endFrame(sz), T, {}).toUpperCase();
    if (svg.indexOf(e.theme.series[0]) < 0) f.push('Reihenfarbe fehlt in der Grafik');
    if (!A.normalize(JSON.parse(JSON.stringify(A.p))).meta.designs.length) f.push('Design geht beim Laden verloren');
    if (A.undoS.length !== stapel + 1) f.push((A.undoS.length - stapel) + ' Rückgängig-Schritte statt 1');
    A.undo(); if (JSON.stringify(A.p) !== vor) f.push('Rückgängig stellt nicht wieder her');
    return f;
  });
  ok('Eigene Designs', !de.length, de.slice(0, 4).join(' | ') || '80 erzeugte Gestaltungen ohne Warnung, Farbcodes, PowerPoint-Vorlage, Projekt, Rückgängig');
  ok('Keine Überläufe in den Beispielen', !mod.warn.some((w) => /Überlauf/.test(w)), mod.warn.filter((w) => /Überlauf/.test(w)).slice(0, 5).join(' | '));
  if (!ARG.has('--schnell')) {
    if (ARG.has('--referenz') || !ref) { fs.writeFileSync(REF, JSON.stringify(mod.bilder)); ok('Referenzbilder angelegt', true, Object.keys(mod.bilder).length + ' Bilder'); }
    else ok('Bildvergleich gegen Referenz', !mod.abw.length, mod.abw.length ? mod.abw.length + ' verändert: ' + mod.abw.slice(0, 6).join(', ') : Object.keys(mod.bilder).length + ' Bilder unverändert');
    /* Genauer als das verkleinerte Graubild: Texte und Lagen aller Elemente der Beispiele, deutsch und englisch, in der Standardgestaltung.
       Eine Abweichung nennt den ersten geänderten Text; gewollte Änderungen mit --referenz übernehmen. */
    const el = await p.evaluate(async () => {
      const aus = {}, r4 = (v) => Math.round((+v || 0) / 4);
      for (const l of ['de', 'en']) {
        GS.inhaltFest(l);
        for (const k of GS.MODUL_ORDER) {
          const g = GS.neueGrafik(k); if (k === 'lagebild') g.felder.kacheln = [];
          const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p });
          aus[l + '/' + k] = { t: sz.els.filter((e) => e.text != null && e.text !== '').map((e) => String(e.text)), l: GS.hash(JSON.stringify(sz.els.map((e) => [e.id, e.t, r4(e.x), r4(e.y), r4(e.w), r4(e.h), r4(e.x1), r4(e.y1), r4(e.x2), r4(e.y2), r4(e.cx), r4(e.cy), r4(e.r), e.d ? String(e.d).replace(/-?\d+(\.\d+)?/g, (z) => r4(z)) : 0]))) };
        }
      }
      GS.inhaltFest(null); return aus;
    });
    const alt = fs.existsSync(REF_EL) && !ARG.has('--referenz') ? JSON.parse(fs.readFileSync(REF_EL, 'utf8')) : null;
    if (!alt) { fs.writeFileSync(REF_EL, '{\n' + Object.keys(el).map((k) => JSON.stringify(k) + ': ' + JSON.stringify(el[k])).join(',\n') + '\n}\n'); ok('Referenz der Texte und Lagen angelegt', true, Object.keys(el).length + ' Beispiele'); }
    else {
      const ab = Object.keys(el).filter((k) => JSON.stringify(el[k]) !== JSON.stringify(alt[k])).map((k) => { if (!alt[k]) return k + ' neu'; const i = el[k].t.findIndex((t, j) => t !== alt[k].t[j]); return k + (i >= 0 ? ' „' + (alt[k].t[i] || '') + '“ → „' + el[k].t[i] + '“' : el[k].t.length !== alt[k].t.length ? ' weniger Texte' : ' Lage'); });
      ok('Texte und Lagen der Beispiele', !ab.length, ab.length ? ab.length + ' verändert: ' + ab.slice(0, 40).join(' | ') : Object.keys(el).length + ' Beispiele unverändert');
    }
  }

  // 3 Exporte mit Dateisignatur
  const SIG = { svg: (b) => /<svg/.test(b.slice(0, 400).toString()), png: (b) => b.slice(1, 4).toString() === 'PNG', pdf: (b) => b.slice(0, 4).toString() === '%PDF', pptx: (b) => b.slice(0, 2).toString() === 'PK', drawio: (b) => /<mxfile/.test(b.slice(0, 300).toString()), csv: (b) => b.length > 3, xls: (b) => b.slice(0, 2).toString() === 'PK', json: (b) => !!JSON.parse(b.toString()).grafiken, html: (b) => /x-gs-gzip|gs-core/.test(b.toString()), gif: (b) => b.slice(0, 6).toString() === 'GIF89a', webm: (b) => b.readUInt32BE(0) === 0x1A45DFA3, mp4: (b) => b.slice(4, 8).toString() === 'ftyp', vtt: (b) => b.slice(0, 6).toString() === 'WEBVTT' };
  const exp = async (fmt, o, modul) => {
    await p.evaluate(async ([fmt, o, modul]) => { const A = GS.App; if (modul) { A.cur = A.p.grafiken.find((x) => x.modul === modul).id; await A.ladeGrafik({ neu: true, morph: false }); } await GS.Export.ausfuehren(fmt, Object.assign({ welche: 'aktuell', zustand: 'ende', scale: 1, schritte: true, morph: true, stufe: 'texte', start: 'klick', hoehe: 360, fps: 12, untertitel: true, vtt: true, modus: 'schritte', breite: 320, halten: 0.5 }, o || {})); document.querySelectorAll('.dlg-hg').forEach((d) => d.remove()); }, [fmt, o || {}, modul || null]);
    return (await dateien()).map((d) => ({ name: d.name, buf: Buffer.from(d.b64, 'base64') }));
  };
  const formate = [['svg'], ['png'], ['pdf'], ['pptx'], ['drawio'], ['csv'], ['xls'], ['json'], ['html', {}, 'chord']].concat(ARG.has('--schnell') ? [] : [['gif', {}, 'alluvial'], ['webm', {}, 'alluvial'], ['mp4', {}, 'alluvial']]);
  let empfDatei = null;
  for (const [fmt, o, modul] of formate) {
    try {
      const fs2 = await exp(fmt, o, modul);
      const haupt = fs2.find((f) => f.name.endsWith('.' + (fmt === 'xls' ? 'xlsx' : fmt))) || fs2[0];
      const passt = haupt && SIG[fmt](haupt.buf);
      fs2.forEach((f) => fs.writeFileSync(path.join(OUT, f.name), f.buf));
      if (fmt === 'html' && haupt) empfDatei = path.join(OUT, haupt.name);
      const extra = fs2.filter((f) => f !== haupt).map((f) => f.name.split('.').pop() + (SIG[f.name.split('.').pop()] ? (SIG[f.name.split('.').pop()](f.buf) ? ' ok' : ' FEHLERHAFT') : '')).join(', ');
      ok('Export ' + fmt.toUpperCase(), passt, haupt ? Math.round(haupt.buf.length / 1024) + ' KB' + (extra ? ' + ' + extra : '') : 'keine Datei');
    } catch (e) { ok('Export ' + fmt.toUpperCase(), false, e.message.split('\n')[0]); }
  }
  // PowerPoint: Animation auf einer Folie über alle Grafiken, Zeitsteuerung prüfen
  try {
    const f = (await exp('pptx', { welche: 'alle', ablauf: 'anim', pstart: 'klick' }))[0]; fs.writeFileSync(path.join(OUT, f.name), f.buf);
    const pr = await p.evaluate(async (b64) => {
      const z = await JSZip.loadAsync(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))); const out = { folien: 0, mitZeit: 0, effekte: 0, fehler: [] };
      for (const n of Object.keys(z.files).filter((x) => /^ppt\/slides\/slide\d+\.xml$/.test(x))) {
        const x = await z.file(n).async('string'); out.folien++;
        const d = new DOMParser().parseFromString(x, 'application/xml'); if (d.querySelector('parsererror')) { out.fehler.push(n + ' kein gültiges XML'); continue; }
        const ids = new Set(Array.from(d.getElementsByTagName('p:cNvPr')).map((e) => e.getAttribute('id')));
        const ziele = Array.from(d.getElementsByTagName('p:spTgt')).map((e) => e.getAttribute('spid'));
        if (ziele.length) { out.mitZeit++; out.effekte += d.querySelectorAll('[presetClass]').length; }
        ziele.filter((sp) => !ids.has(sp)).slice(0, 2).forEach((sp) => out.fehler.push(n + ' Ziel ' + sp + ' fehlt'));
        const cts = Array.from(d.getElementsByTagName('p:cTn')).map((e) => e.getAttribute('id')); if (new Set(cts).size !== cts.length) out.fehler.push(n + ' doppelte Kennungen in der Zeitsteuerung');
      }
      return out;
    }, f.buf.toString('base64'));
    const lz = await p.evaluate(() => GS.Export._letzte);
    ok('PowerPoint aller Grafiken mit Animation', SIG.pptx(f.buf) && !pr.fehler.length && pr.mitZeit === lz.anim && lz.anim > 0, Math.round(f.buf.length / 1024) + ' KB, ' + pr.folien + ' Folien, ' + pr.mitZeit + ' mit Klickfolge, ' + pr.effekte + ' Effekte' + (lz.morph ? ', ' + (pr.folien - lz.anim) + ' Folgefolien mit Morph' : '') + (pr.fehler.length ? ' | ' + pr.fehler.slice(0, 3).join(' | ') : ''));
  } catch (e) { ok('PowerPoint aller Grafiken mit Animation', false, e.message); }
  // Klickfolge jedes Moduls nachspielen und mit den Schrittbildern des Studios vergleichen
  const sim = await p.evaluate(async () => {
    const E = GS.Export, abw = [];
    const spiele = (sz, plan, soll) => {
      const st = new Map(), mitEin = new Set(plan.an.filter((a) => a.klasse === 'entr').map((a) => a.name)); let f = 0;
      plan.items.forEach((it) => st.set(it.e._pname, { e: it.e, vis: !mitEin.has(it.e._pname), off: [0, 0], sk: [1, 1], op: it.e.op == null ? 1 : it.e.op }));
      for (let k = 0; k < plan.N; k++) {
        plan.an.filter((a) => a.k === k).forEach((a) => { const q = st.get(a.name); if (!q) return; if (a.klasse === 'entr') { q.vis = true; if (a.pfad) q.off = a.pfad[a.pfad.length - 1]; } else if (a.klasse === 'exit') q.vis = false; else if (a.art === 'bewegen') q.off = a.nach; else if (a.art === 'skalieren') q.sk = a.nach; else if (a.art === 'deckkraft') q.op = a.wert; });
        const fr = soll(k), ist = new Map(); st.forEach((q) => { if (q.vis) { if (ist.has(q.e._orig)) f++; ist.set(q.e._orig, q); } });
        const n0 = new Set();
        fr.items.forEach((it) => { if (it.e.hit || it.s.op <= 0.02) return; n0.add(it.e.id); const q = ist.get(it.e.id); if (!q) { f++; return; } const b0 = GS.bboxEl(q.e), eb = GS.bboxEl(it.e);
          if (Math.abs(b0.x + b0.w / 2 + q.off[0] * sz.W - eb.x - eb.w / 2 - (it.s.tx || 0)) > 1.5 || Math.abs(b0.y + b0.h / 2 + q.off[1] * sz.H - eb.y - eb.h / 2 - (it.s.ty || 0)) > 1.5 || Math.abs(b0.w * q.sk[0] - eb.w) > 1.5 || Math.abs(q.op - it.s.op) > 0.06) f++; });
        ist.forEach((q, id) => { if (!n0.has(id)) f++; });
      }
      return f;
    };
    let n = 0, folge = 0;
    for (const k of GS.MODUL_ORDER) {
      if (k === 'lagebild') continue;
      const g = GS.neueGrafik(k), sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p });
      if (sz.steps.some((s) => s.kamera) || Object.keys(sz.clips || {}).some((c) => sz.clips[c].zv)) { folge++; continue; }
      const plan = E.animPlan(sz, g, { start: 'klick' }); n++;
      const f = spiele(sz, plan, (s) => GS.schrittFrame(sz, s)); if (f) abw.push(k + ' (' + f + ')');
    }
    for (const g of GS.App.p.grafiken.filter((x) => GS.perioden(x).length > 1)) {
      const P = await GS.resolvePerioden(g, { theme: GS.STANDARD, projekt: GS.App.p }), sz = E.periodenAlsSzene(P), plan = E.animPlan(sz, g, { start: 'klick' }); n++;
      const f = spiele(sz, plan, (s) => GS.endFrame(P[s].szene)); if (f) abw.push(g.modul + ' Zeitregler (' + f + ')');
    }
    return { n, folge, abw };
  });
  ok('PowerPoint-Klickfolge entspricht den Schritten', !sim.abw.length, sim.abw.length ? sim.abw.slice(0, 5).join(', ') : sim.n + ' Abläufe nachgespielt, ' + sim.folge + ' mit Kamerafahrt als Folgefolien');
  // PowerPoint mit Morph (je Schritt eine Folie)
  try { const f = (await exp('pptx', { welche: 'aktuell', ablauf: 'morph' }))[0]; const x = f.buf.toString('latin1'); ok('PowerPoint je Schritt mit Morph', SIG.pptx(f.buf), Math.round(f.buf.length / 1024) + ' KB'); void x; } catch (e) { ok('PowerPoint je Schritt mit Morph', false, e.message); }

  // 4 Empfänger-HTML offline
  if (empfDatei) {
    const q = await ctx.newPage(); const ef = []; q.on('pageerror', (e) => ef.push(e.message)); q.on('console', (m) => { if (m.type() === 'error') ef.push(m.text()); });
    await q.goto('file://' + empfDatei); const bereit = await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 }).then(() => true).catch(() => false);
    const em = bereit ? await q.evaluate(() => ({ modus: GS.App.cfg.modus, n: GS.App.p.grafiken.length })) : {};
    ok('Empfänger-HTML offline unter Sicherheitsrichtlinie', bereit && em.modus === 'empfaenger' && !ef.length, ef.slice(0, 3).join(' | ') || em.n + ' Grafik(en)');
    await q.close();
  }
  // 4b Eigenes Design reist im Empfänger-HTML mit
  {
    const html = await p.evaluate(async () => {
      const A = GS.App, e = GS.Design.erzeugen({ name: 'Reisetest', farben: ['#8E1B5C', '#2C7DA0'] });
      const vor = JSON.stringify(A.p); A.p.meta.designs.push({ id: 'dreise', name: 'Reisetest', rezept: e.rezept, theme: e.theme }); A.p.meta.gestaltung = 'dreise';
      const h = await GS.Export.html({ welche: 'alle', stufe: 'texte' }); A.p = A.normalize(JSON.parse(vor)); return h;
    });
    const df = path.join(OUT, 'design-empfaenger.html'); fs.writeFileSync(df, html);
    const q = await ctx.newPage(); const ef = []; q.on('pageerror', (e) => ef.push(e.message));
    await q.goto('file://' + df); const bereit = await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 }).then(() => true).catch(() => false);
    const r = bereit ? await q.evaluate(() => ({ id: GS.App.T().id, farbe: document.querySelector('.buehne svg, svg') ? document.body.innerHTML.toUpperCase().includes(GS.App.T().series[0]) : false })) : {};
    ok('Eigenes Design im Empfänger-HTML', bereit && r.id === 'dreise' && r.farbe && !ef.length, ef.slice(0, 2).join(' | ') || (r.id === 'dreise' ? 'Design aktiv, Farben in der Grafik' : 'Design fehlt: ' + r.id));
    await q.close();
  }

  // 5 Speichern in place
  const html = await p.evaluate(() => GS.App.serialisieren());
  fs.writeFileSync(path.join(OUT, 'gespeichert.html'), html);
  const anz = await p.evaluate(() => GS.App.p.grafiken.length);
  const q2 = await ctx.newPage(); const f2 = []; q2.on('pageerror', (e) => f2.push(e.message));
  await q2.goto('file://' + path.join(OUT, 'gespeichert.html')); await q2.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 });
  const anz2 = await q2.evaluate(() => GS.App.p.grafiken.length); await q2.close();
  ok('Speichern in place und Wiederladen', anz === anz2 && !f2.length, Math.round(html.length / 1024) + ' KB, ' + anz2 + ' Grafiken');
  ok('Gespeicherte Datei enthält keine entpackten Teile', !/data-z=""/.test(html));

  // 6 Copilot-Übernahme
  const cp = await p.evaluate(() => {
    const t = 'Antwort:\n```json\n{ "format": "' + GS.FORMAT + '", "auftrag": "VP-TEST", "grafiken": [ { "modul": "balkendiagramm", "titel": "Drei von fünf Bereichen erreichen die Patchquote von 95 %", "quelle": "Test", "felder": { "einheit": "%" }, "daten": [ {"Bereich":"A","Quote":97.5}, {"Bereich":"B","Quote":81} ] }, { "modul": "szene", "titel": "Eine freie Szene mit zwei Knoten und einer Kante", "szene": { "layout": { "art": "graph" }, "elemente": [ {"id":"a","typ":"knoten","text":"A"}, {"id":"b","typ":"knoten","text":"B"}, {"id":"k","typ":"kante","von":"a","nach":"b"} ] } }, { "modul": "gibtsnicht" } ] }\n```';
    const r = GS.CP.lesen(t, 'VP-TEST'); return { n: r.list.length, abgelehnt: r.bericht.length, rep: GS.CP.reparaturAuftrag(r).length, an: GS.CP.anweisung().length };
  });
  ok('Copilot: Antwort lesen und prüfen', cp.n === 2 && cp.abgelehnt === 1, cp.n + ' Grafiken übernommen, ' + cp.abgelehnt + ' abgelehnt');
  ok('Copilot: Anweisung unter 8.000 Zeichen', cp.an < 8000, cp.an + ' Zeichen');
  ok('Copilot: Reparaturauftrag aus Bericht', cp.rep > 200);

  // 7 Excel-Import (Arbeitsmappe im Browser erzeugen und lesen)
  const xl = await p.evaluate(async () => {
    const z = new JSZip();
    z.file('[Content_Types].xml', '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
    z.file('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Quote" sheetId="1" r:id="rId1"/></sheets></workbook>');
    z.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>');
    z.file('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>Bereich</t></si><si><t>Quote</t></si><si><t>Handel</t></si></sst>');
    z.file('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>97.5</v></c></row></sheetData></worksheet>');
    const buf = await z.generateAsync({ type: 'arraybuffer' });
    const bl = await GS.Inspektor.xlsxLesen(buf); return JSON.stringify(bl);
  }).catch((e) => 'FEHLER ' + e.message);
  ok('Excel-Datei lesen', /"Handel","97,5"/.test(xl), xl.slice(0, 80));

  // 8 Prüfung des Beispielprojekts
  const pr = await p.evaluate(async () => { await GS.App.ladeGrafik({ neu: true }); GS.Pruefung.befunde = null; const r = await GS.Pruefung.laufen(); return { f: r.filter((x) => x.sev === 'fehler').map((x) => x.msg), w: r.filter((x) => x.sev === 'warnung').map((x) => x.msg) }; });
  ok('Beispielprojekt ohne Prüffehler', !pr.f.length, pr.f.length ? pr.f.slice(0, 3).join(' | ') : pr.w.length + ' Warnungen');

  // 9 Englisch: alle Module mit englischem Beispiel, Zahlenformat, Sprachwechsel hin und zurück
  const en = await p.evaluate(async () => {
    const A = GS.App, f = [], ovs = []; let n = 0;
    GS.I18N.fehlend.clear(); const altS = GS.sprache; GS.spracheSetzen('en', false); GS.inhaltFest('en');
    try {
      for (const k of GS.MODUL_ORDER) {
        try { const g = GS.neueGrafik(k); if (k === 'lagebild') g.felder.kacheln = []; const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: A.p }); n++; if (sz.els.some((e) => e.t === 'text' && e.overflow)) ovs.push(k); } catch (e) { f.push(k + ': ' + e.message); }
      }
      const fl = GS.I18N.fehlendListe('en');
      return { f, n, ovs, fehlend: fl.length, beispiele: fl.slice(0, 4).map((x) => (x.key ? x.key + ': ' : '') + x.s), fehlMod: new Set(fl.map((x) => x.key).filter(Boolean)).size, zahl: GS.fmt(1234.5, 1) + ' ' + GS.mitEinheit(GS.fmt(12.5, 1), '%') };
    } finally { GS.inhaltFest(null); GS.spracheSetzen(altS, false); }
  });
  ok('Englisch: alle Module mit englischem Beispiel aufbaubar', !en.f.length, en.f.slice(0, 3).join(' | ') || en.n + ' Module');
  ok('Englisch: keine Überläufe in den Beispielen', !en.ovs.length, en.ovs.slice(0, 8).join(', '));
  ok('Englisch: Wörterbuch der Module vollständig', !en.fehlend, en.fehlend ? en.fehlend + ' fehlende Einträge in ' + en.fehlMod + ' Modulen, zum Beispiel ' + en.beispiele.join(' | ') : 'alle Texte übersetzt');
  ok('Englisch: Zahlenformat', en.zahl === '1,234.5 12.5%', en.zahl);
  const sw = await p.evaluate(async () => {
    const A = GS.App, f = [];
    /* eigene Texte bleiben, auch wenn ein Wörterbuch sie kennt („Ziel“ in Oberfläche und Modulen); Beispieltexte, Standardschritte
       und Einheiten des Glossars werden übersetzt */
    const gs = A.p.grafiken.find((x) => x.modul === 'alluvial'), gl = A.p.grafiken.find((x) => x.modul === 'zeitprofil'), eigen = [gs.untertitel, gl.untertitel, gl.fussnote];
    gs.untertitel = 'Ziel'; gl.untertitel = 'Ziel'; gl.fussnote = 'Neue Grafik';
    const vorher = JSON.stringify(A.p), stapel = A.undoS.length;
    const I = GS.I18N; if (I.text('Ausgangslage', 'de', 'en', 'saeulen') !== 'Starting point' || I.text('Mio. Euro', 'de', 'en', 'saeulen') !== 'EUR m' || I.text('Ziel', 'de', 'en', 'saeulen') !== 'Ziel') f.push('Freigaben des Wörterbuchs für Inhalte');
    A.spracheWechseln('en'); await new Promise((r) => setTimeout(r, 400));
    const ns = A.p.grafiken.find((x) => x.modul === 'alluvial'), nl = A.p.grafiken.find((x) => x.modul === 'zeitprofil');
    if (ns.untertitel !== 'Ziel' || nl.untertitel !== 'Ziel' || nl.fussnote !== 'Neue Grafik') f.push('eigene Texte übersetzt: ' + [ns.untertitel, nl.untertitel, nl.fussnote].join(', '));
    if (!/caught up/.test(ns.titel || '')) f.push('Beispieltitel nicht übersetzt: ' + ns.titel);
    if (GS.sprache !== 'en' || GS.inhalt !== 'en') f.push('Sprache nicht umgestellt');
    if (A.undoS.length !== stapel + 1) f.push((A.undoS.length - stapel) + ' Rückgängig-Schritte statt 1');
    const top = (document.querySelector('.tb') || {}).textContent || '';
    if (!/Save/.test(top) || /Speichern/.test(top)) f.push('Kopfleiste nicht englisch');
    A.undo(); A.spracheWechseln('de', { inhalt: false }); await new Promise((r) => setTimeout(r, 300));
    if (JSON.stringify(A.p) !== vorher) f.push('Rückgängig stellt das deutsche Projekt nicht wieder her');
    if (!/Speichern/.test((document.querySelector('.tb') || {}).textContent || '')) f.push('Kopfleiste nicht wieder deutsch');
    const zs = A.p.grafiken.find((x) => x.modul === 'alluvial'), zl = A.p.grafiken.find((x) => x.modul === 'zeitprofil');
    zs.untertitel = eigen[0]; zl.untertitel = eigen[1]; zl.fussnote = eigen[2];
    return f;
  });
  ok('Sprachwechsel hin und zurück', !sw.length, sw.join(' | ') || 'ein Rückgängig-Schritt, Projekt und Oberfläche wiederhergestellt, eigene Texte bleiben');

  ok('Keine Laufzeitfehler im Studio', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();

  // Teilprüfungen der Bereiche (tests/teil-*.js), je eigener Prozess
  const { spawnSync } = require('child_process');
  if (!ARG.has('--ohne-teile')) fs.readdirSync(__dirname).filter((f) => /^teil-.*\.js$/.test(f)).sort().forEach((f) => {
    const r = spawnSync(process.execPath, [path.join(__dirname, f)].concat(ARGV.includes('--edition') ? ['--edition', ED] : []), { encoding: 'utf8', timeout: 300000 });
    const zeilen = String(r.stdout || '').trim().split('\n').filter(Boolean), feh = zeilen.filter((z) => /FEHLER/.test(z));
    ok('Teilprüfung ' + f.replace(/^teil-|\.js$/g, ''), r.status === 0, feh.length ? feh.slice(0, 3).map((z) => z.trim()).join(' | ') : (zeilen.length + ' Zeilen' + (r.status ? ', Code ' + r.status + ' ' + String(r.stderr || '').split('\n')[0] : '')));
  });
  const n = erg.filter((e) => !e.ok).length;
  fs.writeFileSync(path.join(__dirname, 'bericht.json'), JSON.stringify({ datum: new Date().toISOString(), version: info.v, dauer_s: Math.round((Date.now() - t0) / 1000), ergebnisse: erg }, null, 1));
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s. Bericht: tests/bericht.json');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
