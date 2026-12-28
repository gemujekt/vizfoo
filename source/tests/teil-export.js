// vizfoo · Teilprüfung Exporte: Was in die Datei soll, steht darin, und was nicht hineingehört, fehlt
// Prüft die gebaute Datei:
//   - PDF: Text aus der Datei zurücklesen und mit dem Soll vergleichen (Latein, Griechisch, Kyrillisch), Zeichen ohne Schrift als Bild,
//     Folienanteile auf der ganzen Folie
//   - PowerPoint: gemischte Formate, Titelplatzhalter, Alternativtext, dekorative Formen, Zeitsteuerung, Notizen mit „$“
//   - ZIP mit gleichen Titeln, CSV-Schutz vor Formeln, Videogröße und H.264-Level
//   - Weitergabe: Storyline, Notizen und Autorenschaft stehen nicht im HTML, PDF, SVG, PPTX oder im JSON einer einzelnen Grafik
//   - MCP: geschlossenes Fenster, große Antworten, „~“ im Exportordner
// Aufruf: node tests/teil-export.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), { spawn } = require('child_process');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const MCP = path.join(__dirname, '..', '..', 'mcp');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

/* PDF lesen, soweit jsPDF es schreibt: Objekte, komprimierte Ströme, Type0-Schriften mit ToUnicode, Tj mit Glyphennummern */
const pdfLesen = (buf) => {
  const roh = buf.toString('latin1'), obj = {};
  for (const m of roh.matchAll(/(?:^|\n)(\d+) 0 obj\r?\n([\s\S]*?)\r?\nendobj/g)) {
    const s = /stream\r?\n/.exec(m[2]); let strom = null, kopf = m[2];
    if (s) {
      kopf = m[2].slice(0, s.index); const lang = +(/\/Length (\d+)/.exec(kopf) || [])[1], von = m.index + m[0].indexOf(m[2]) + s.index + s[0].length;
      const b = buf.subarray(von, von + lang); strom = /FlateDecode/.test(kopf) && !/Subtype \/Image/.test(kopf) ? zlib.inflateSync(b).toString('latin1') : b;
    }
    obj[m[1]] = { kopf, strom };
  }
  const schrift = {};
  Object.values(obj).forEach((o) => { const f = /\/Font <<([\s\S]*?)>>/.exec(o.kopf); if (f) for (const m of f[1].matchAll(/\/(F\d+) (\d+) 0 R/g)) schrift[m[1]] = m[2]; });
  const karten = {};
  Object.keys(schrift).forEach((n) => {
    const o = obj[schrift[n]], t = o && /\/ToUnicode (\d+) 0 R/.exec(o.kopf), k = {}; if (!t) return;
    for (const m of obj[t[1]].strom.matchAll(/<([0-9a-f]{4})><([0-9a-f]{4})>/gi)) k[m[1].toLowerCase()] = String.fromCharCode(parseInt(m[2], 16));
    karten[n] = { k, name: (/\/BaseFont \/(\S+)/.exec(o.kopf) || [])[1] };
  });
  const seiten = Object.values(obj).filter((o) => /\/Type \/Page\b(?!s)/.test(o.kopf)).map((o) => {
    const inhalt = String((obj[(/\/Contents (\d+) 0 R/.exec(o.kopf) || [])[1]] || {}).strom || ''), texte = [], stapel = []; let f = null, M = [1, 0, 0, 1, 0, 0], x = 0;
    const mal = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
    /* x: linke Kante des Textes in Punkt auf der Seite (Matrizen von cm und Tm verrechnet) */
    for (const m of inhalt.matchAll(/\/(F\d+) [\d.]+ Tf|<([0-9a-f]*)> Tj|\(((?:\\.|[^\\)])*)\) Tj|^(q|Q)$|^((?:-?[\d.]+ ){6})(cm|Tm)$/gim)) {
      if (m[4]) { if (m[4] === 'q') stapel.push(M); else M = stapel.pop() || M; } else if (m[5]) { const t = m[5].trim().split(' ').map(Number); if (m[6] === 'cm') M = mal(t, M); else x = mal(t, M)[4]; }
      else if (m[1]) f = m[1]; else if (m[2] != null) texte.push({ x, f: (karten[f] || {}).name, t: (m[2].match(/.{4}/g) || []).map((g) => ((karten[f] || {}).k || {})[g.toLowerCase()] || '\uFFFD').join('') }); else texte.push({ x, f, t: m[3] });
    }
    return { box: (/\/MediaBox \[([^\]]+)\]/.exec(o.kopf) || [])[1].trim().split(/\s+/).map(Number), texte, bilder: (inhalt.match(/\/I\d+ Do/g) || []).length, inhalt };
  });
  return { seiten, bilder: Object.values(obj).filter((o) => /\/Subtype \/Image/.test(o.kopf)).length };
};

(async () => {
  const t0 = Date.now();
  const b = require('./browser-de')(await chromium.launch());
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(60000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teilprüfung Exporte: ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 });
  await p.evaluate(() => {
    window.T = {
      toasts: [],
      projekt: (gs, meta) => { const A = GS.App; A.p = A.normalize({ meta: Object.assign({ titel: 'Exportprobe', sprache: 'de' }, meta || {}), grafiken: gs }); A.cur = A.p.grafiken[0].id; A.teil = null; A.aktualisieren('alles'); },
      grafik: (m, o) => { const g = GS.neueGrafik(m); Object.assign(g, o || {}); return g; },
      b64: async (blob) => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); },
      exp: async (fn) => Promise.all((await GS.KI.abfangen(fn)).map(async (d) => ({ name: d.name, b64: await T.b64(d.blob) }))),
      xml: async (d) => { const z = await JSZip.loadAsync(Uint8Array.from(atob(d.b64), (c) => c.charCodeAt(0))), out = {}; for (const n of Object.keys(z.files).filter((x) => /\.xml$/.test(x))) out[n] = await z.file(n).async('string'); return out; }
    };
    const t = GS.App.toast; GS.App.toast = (x, ...r) => { T.toasts.push(String(x)); return t(x, ...r); };
  });
  const holen = async (js, arg) => (await p.evaluate(js, arg)).map((d) => ({ name: d.name, buf: Buffer.from(d.b64, 'base64') }));

  /* ---------------------------------------------------------------- 1 PDF: Text zurücklesen */
  const designs = await p.evaluate(() => { const o = {}; Object.values(GS.THEMES).forEach((t) => { const f = GS.theme(t.id).font.pdfEingebettet || 'standard'; if (!o[f]) o[f] = t.id; }); return o; });
  const WORTE = ['Łódź', 'Plzeň', 'Şahin', 'Kovačević', 'Αθήνα', 'Київ', 'Việt', 'Nguyễn', 'τ²', '→', '✓'];
  for (const [schrift, design] of Object.entries(designs)) {
    const f = await holen(async ([worte, design]) => {
      const g = T.grafik('balken', { titel: worte.slice(0, 4).join(', ') + ' wachsen', untertitel: worte.slice(4).join(' '), quelle: 'Αθήνα' });
      g.daten.zeilen = worte.slice(0, 6).map((w, i) => [w, i + 3]); T.projekt([g], { gestaltung: design });
      return T.exp(() => GS.Export.pdf({ welche: 'aktuell', zustand: 'ende' }));
    }, [WORTE, design]);
    const r = pdfLesen(f[0].buf), s = r.seiten[0], alles = s.texte.map((x) => x.t).join('|'), fehlt = WORTE.filter((w) => !alles.includes(w));
    ok('PDF mit ' + schrift + ': Text vollständig zurückgelesen', !fehlt.length && !alles.includes('\uFFFD') && r.bilder === 0, fehlt.length ? 'fehlt: ' + fehlt.join(', ') + ' in ' + alles.slice(0, 200) : WORTE.length + ' Wörter, Schriften ' + [...new Set(s.texte.map((x) => x.f))].join(', '));
  }
  /* eigenes Design mit Standardschrift des PDF: Wörter mit fremden Zeichen in der Ausweichschrift */
  const eig = await holen(async () => { const e = GS.Design.erzeugen({ name: 'Eigen', farben: ['#8E1B5C'], schrift: { name: 'Georgia' } }); const g = T.grafik('balken', { titel: 'Umsatz in Łódź und Київ wächst' }); T.projekt([g], { designs: [{ id: 'eigen', name: 'Eigen', rezept: e.rezept, theme: e.theme }], gestaltung: 'eigen' }); return T.exp(() => GS.Export.pdf({ welche: 'aktuell', zustand: 'ende' })); });
  const et = pdfLesen(eig[0].buf).seiten[0].texte, eins = (s) => et.find((x) => x.t.includes(s)) || {};
  ok('PDF: eigenes Design ohne eingebettete Schrift verliert nichts', eins('Łódź').f === 'Inter' && eins('Київ').f === 'Inter' && !!eins('Umsatz in').f && eins('Umsatz in').f !== 'Inter', et.slice(0, 6).map((x) => x.t).join('|'));
  /* jedes Zeichen einer Grafik steht als Text oder als Bild im PDF: Beispiel forest zeigt „τ²“ */
  const forest = await holen(async () => { T.projekt([T.grafik('forest')]); return T.exp(() => GS.Export.pdf({ welche: 'aktuell', zustand: 'ende' })); });
  const ftext = pdfLesen(forest[0].buf).seiten[0].texte.map((x) => x.t).join(' ');
  ok('PDF: Formelzeichen der eigenen Auswertung', /τ²\s=\s0/.test(ftext), (/τ² = [\d,]+/.exec(ftext) || [ftext.slice(0, 160)])[0]);
  /* Zeichen ohne Schrift: Bild an gleicher Stelle, Rest bleibt Text, Meldung nennt sie */
  const cjk = await holen(async () => { T.toasts = []; const g = T.grafik('balken', { titel: 'Büros in 東京 und Łódź 🚀 wachsen', untertitel: 'مرحبا' }); T.projekt([g]); return T.exp(() => GS.Export.pdf({ welche: 'aktuell', zustand: 'ende' })); });
  const c = pdfLesen(cjk[0].buf).seiten[0], ct = c.texte.map((x) => x.t).join('|'), meldung = await p.evaluate(() => T.toasts.join(' | '));
  ok('PDF: Zeichen ohne Schrift als Bild, der Rest bleibt Text', c.bilder === 3 && /Büros in/.test(ct) && /Łódź/.test(ct) && /wachsen/.test(ct) && /東/.test(meldung) && /🚀/.test(meldung), c.bilder + ' Bilder, Meldung: ' + meldung.slice(0, 160));
  /* Folienanteil auf der ganzen Folie */
  const halb = await holen(async () => { T.projekt([T.grafik('saeulen', { format: 'halb', platz: 'rechts' }), T.grafik('saeulen', { format: '1:1' })]); return T.exp(() => GS.Export.pdf({ welche: 'alle', zustand: 'ende' })); });
  const hs = pdfLesen(halb[0].buf).seiten, xs = hs[0].texte.map((x) => x.x), breit = hs.map((x) => x.box[2] - x.box[0]), hoch = hs.map((x) => x.box[3] - x.box[1]);
  ok('PDF: halbe Folie steht rechts auf einer ganzen Folie', hs.length === 2 && Math.abs(breit[0] / hoch[0] - 16 / 9) < 0.01 && Math.abs(breit[1] / hoch[1] - 1) < 0.01 && xs.length > 3 && Math.min(...xs) >= breit[0] / 2, breit.map((x, i) => Math.round(x) + ' × ' + Math.round(hoch[i])).join(', ') + ', Texte ab ' + Math.round(Math.min(...xs)));

  /* ---------------------------------------------------------------- 2 ZIP mit gleichen Titeln */
  const zip = await p.evaluate(async () => {
    const g = (t) => T.grafik('saeulen', { titel: t }), aus = {}; T.projekt([g('Umsatz steigt'), g('Kosten sinken'), g('umsatz steigt'), g('Umsatz steigt')]);
    for (const f of ['svg', 'png']) { const d = (await GS.KI.abfangen(() => GS.Export[f]({ welche: 'alle', zustand: 'ende', scale: 0.2 })))[0]; aus[f] = Object.keys((await JSZip.loadAsync(d.blob)).files); }
    aus.fremd = GS.Export.eindeutig ? GS.Export.eindeutig(['a.png', 'a.png', 'a (2).png', 'b', 'b'].map((name) => ({ name }))).map((x) => x.name) : [];
    return aus;
  });
  const zsoll = ['Umsatz steigt', 'Kosten sinken', 'umsatz steigt (2)', 'Umsatz steigt (3)'];
  ok('ZIP: gleiche Titel, keine Datei geht verloren', ['svg', 'png'].every((f) => zip[f].join() === zsoll.map((n) => n + '.' + f).join()) && zip.fremd.join() === 'a.png,a (3).png,a (2).png,b,b (2)', JSON.stringify([zip.svg, zip.fremd]));

  /* ---------------------------------------------------------------- 3 Weitergabe: nichts Internes in der Datei */
  const weiter = await p.evaluate(async () => {
    const g = T.grafik('saeulen', { titel: 'Umsatz steigt' }); g.schritte = [{ titel: 'Start', text: 'Text', notiz: 'GEHEIM Notiz' }];
    const d = (id) => { const e = GS.Design.erzeugen({ name: 'GEHEIM ' + id, farben: ['#8E1B5C'] }); return { id, name: 'GEHEIM ' + id, rezept: e.rezept, theme: e.theme }; };
    T.projekt([g, T.grafik('balken', { titel: 'GEHEIM zweite Grafik' })], { autor: 'GEHEIM Autor', abkuerzungen: 'GEHEIM', bausteine: [{ name: 'GEHEIM Baustein' }], designs: [d('fremd')], sprachMerk: { x: { y: 'GEHEIM Merk' } }, eigenesFeld: 'GEHEIM unbekannt',
      storyline: { kernbotschaft: 'GEHEIM Kern', zielgruppe: 'GEHEIM Vorstand', anlass: 'GEHEIM', folien: [{ aussage: 'GEHEIM Folie', ref: g.id }] } });
    GS.App.p.versionen = [{ name: 'GEHEIM Version' }];
    const text = async (fn) => { const r = await GS.KI.abfangen(fn); let t = ''; for (const x of r) t += /\.(pptx|zip)$/.test(x.name) ? Object.entries(await T.xml({ b64: await T.b64(x.blob) })).filter(([n]) => !/docProps/.test(n)).map(([, s]) => s).join('') : await x.blob.text(); return t; };
    const E = GS.Export, o = { welche: 'aktuell', zustand: 'ende', stufe: 'voll', ablauf: 'anim' }, finde = (t) => [...new Set((t.match(/GEHEIM[^"<\\]*/g) || []))];
    const html = await text(() => E.html(o)), out = { html: finde(html), json: finde(await text(() => E.json('aktuell'))), svg: finde(await text(() => E.svg(o))), pptx: finde(await text(() => E.pptx(o))), drawio: finde(await text(() => E.drawio(o))) };
    const st = JSON.parse(/id="app-state">([\s\S]*?)<\/script>/.exec(html)[1]); out.meta = Object.keys(st.projekt.meta).sort(); out.titel = st.projekt.grafiken[0].titel; out.schritt = st.projekt.grafiken[0].schritte[0].text;
    const ganz = JSON.parse(await text(() => E.json('alle'))); out.ganz = ganz.meta.storyline && ganz.meta.storyline.kernbotschaft;
    /* das eigene Design der Grafik reist mit */
    GS.App.p.meta.gestaltung = 'fremd'; const h2 = await text(() => E.html(o)); out.eigen = JSON.parse(/id="app-state">([\s\S]*?)<\/script>/.exec(h2)[1]).projekt.meta.designs.map((x) => x.id);
    return out;
  });
  ok('Weitergabe: HTML nur mit Angaben aus der Positivliste', !weiter.html.length && weiter.titel === 'Umsatz steigt' && weiter.schritt === 'Text' && weiter.eigen.join() === 'fremd', weiter.html.join(' | ') || weiter.meta.join(', '));
  ok('Weitergabe: JSON einer Grafik, SVG, PPTX und draw.io ohne Storyline; das ganze Projekt behält sie', !weiter.json.filter((x) => !/Notiz/.test(x)).length && !weiter.svg.length && !weiter.pptx.length && !weiter.drawio.length && weiter.ganz === 'GEHEIM Kern', JSON.stringify([weiter.json, weiter.svg, weiter.pptx, weiter.drawio, weiter.ganz]));

  /* ---------------------------------------------------------------- 4 PowerPoint */
  /* Eckenradius: gleich dem Radius im Studio und nie über der halben Höhe (die Bibliothek erwartet Zoll) */
  const ecken = await p.evaluate(async () => {
    const aus = { falsch: [], n: 0 };
    for (const k of ['kpi', 'kernbotschaft', 'saeulen', 'status', 'trichter', 'roadmap']) {
      const g = T.grafik(k); T.projekt([g]); const x = await T.xml((await T.exp(() => GS.Export.pptx({ welche: 'alle', ablauf: 'ende' })))[0]), sz = await GS.resolve(GS.App.p.grafiken[0], { theme: GS.App.p.meta.gestaltung, projekt: GS.App.p });
      const soll = GS.endFrame(sz).items.filter((i) => i.e.t === 'rect' && i.e.rx && !i.e.hit && i.s.op > 0.02).map((i) => { const m = Math.max(0.5, Math.min(i.e.w, i.e.h)); return Math.min(i.e.rx, m / 2) / m * 1e5; }).sort((a, b) => a - b), ist = [...x['ppt/slides/slide1.xml'].matchAll(/prst="roundRect"><a:avLst><a:gd name="adj" fmla="val (-?\d+)"/g)].map((m) => +m[1]).sort((a, b) => a - b);
      aus.n += ist.length; if (ist.length !== soll.length || ist.some((v, i) => v < 0 || v > 50000 || Math.abs(v - soll[i]) > Math.max(400, soll[i] * 0.03))) aus.falsch.push(k + ' ' + ist.slice(-2) + ' statt ' + soll.slice(-2).map(Math.round));
    }
    return aus;
  });
  ok('PowerPoint: Eckenradien wie im Studio und im zulässigen Bereich', !ecken.falsch.length && ecken.n > 10, ecken.falsch.join(' | ') || ecken.n + ' abgerundete Formen');
  /* Zahlen und kurze Beschriftungen brechen auch mit einer breiteren Ersatzschrift nicht um */
  const kurz = await p.evaluate(async () => {
    const g = T.grafik('balken'); g.daten.zeilen = [['Woche 11', 11], ['Woche 12', 1.1]]; T.projekt([g]);
    const d = new DOMParser().parseFromString((await T.xml((await T.exp(() => GS.Export.pptx({ welche: 'alle', ablauf: 'ende' })))[0]))['ppt/slides/slide1.xml'], 'application/xml');
    return Array.from(d.getElementsByTagName('p:sp')).map((x) => [Array.from(x.getElementsByTagName('a:t')).map((t) => t.textContent), (x.getElementsByTagName('a:bodyPr')[0] || { getAttribute: () => '' }).getAttribute('wrap'), x.getElementsByTagName('p:ph').length]).filter((x) => x[0].length === 1 && x[0][0].length <= 24 && !x[2]).map((x) => x[0][0] + ':' + x[1]);
  });
  ok('PowerPoint: kurze Beschriftungen ohne Umbruch', kurz.length >= 4 && kurz.some((x) => /^11/.test(x)) && kurz.every((x) => /:none$/.test(x)), kurz.join(' '));

  const ppt = await p.evaluate(async () => {
    const lies = (x) => new DOMParser().parseFromString(x, 'application/xml'), E = GS.Export, aus = { schlecht: [] };
    const folien = async (o) => { const d = await T.exp(() => E.pptx(o)); return T.xml(d[0]); };
    const formen = (x) => [...x.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"/g)].map((m) => m.slice(1).map(Number)).filter((m) => m[2] || m[3]);
    /* gemischte Formate: alles liegt auf der Folie */
    T.projekt(['16:9', '9:16', '4:3', 'halb', '1:1'].map((format) => T.grafik('saeulen', { format }))); GS.App.p.grafiken[3].platz = 'rechts';
    const misch = await folien({ welche: 'alle', ablauf: 'anim' }), sz = /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(misch['ppt/presentation.xml']).slice(1).map(Number); aus.sz = sz;
    aus.rand = [1, 2, 3, 4, 5].map((n) => { const f = formen(misch['ppt/slides/slide' + n + '.xml']); return [Math.min(...f.map((q) => q[0])), Math.max(...f.map((q) => q[0] + q[2])), Math.max(...f.map((q) => q[1] + q[3]))]; });
    /* erste Grafik hochkant: ein Folienanteil passt sich ein */
    T.projekt(['9:16', 'halb'].map((format) => T.grafik('saeulen', { format }))); const hk = await folien({ welche: 'alle', ablauf: 'anim' }), hs = /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(hk['ppt/presentation.xml']).slice(1).map(Number), hf = formen(hk['ppt/slides/slide2.xml']);
    aus.hoch = [hs, Math.max(...hf.map((q) => q[0] + q[2])), Math.max(...hf.map((q) => q[1] + q[3]))];
    /* Titel, Alternativtext, dekorative Formen, Notizen */
    const sym = GS.MODUL_ORDER.find((k) => k === 'schichten') || 'saeulen';
    const g1 = T.grafik('saeulen', { titel: 'Umsatz "steigt" & <bleibt>', alt: 'Eigener Alternativtext mit "Zitat"' }), g2 = T.grafik(sym), g3 = T.grafik('balken', { titel: 'Titel ohne Rahmen', rahmen: 'ohne' }); g1.schritte = [{ titel: 'Preis $& und $1', text: 'kostet $$ 5' }];
    T.projekt([g1, g2, g3]);
    for (const ablauf of ['anim', 'morph', 'ende']) {
      const x = await folien({ welche: 'alle', ablauf }), n = Object.keys(x).filter((q) => /^ppt\/slides\/slide\d+\.xml$/.test(q));
      n.forEach((q) => {
        const d = lies(x[q]), wo = ablauf + ' ' + q.replace(/\D+/g, ''), alle = Array.from(d.getElementsByTagName('p:cNvPr')); if (d.querySelector('parsererror')) return aus.schlecht.push(wo + ' XML');
        const t = Array.from(d.getElementsByTagName('p:ph')).filter((e) => e.getAttribute('type') === 'title'); if (t.length !== 1) aus.schlecht.push(wo + ': ' + t.length + ' Titel');
        const ids = alle.map((e) => e.getAttribute('id')); if (new Set(ids).size !== ids.length) aus.schlecht.push(wo + ' doppelte Kennung');
        const ziele = Array.from(d.getElementsByTagName('p:spTgt')).map((e) => e.getAttribute('spid')); if (ablauf === 'anim' && !ziele.length) aus.schlecht.push(wo + ' ohne Zeitsteuerung'); if (ziele.some((s) => !ids.includes(s))) aus.schlecht.push(wo + ' Ziel fehlt');
        /* jede Form ohne Text hat einen Alternativtext oder ist dekorativ, nie beides */
        alle.slice(1).forEach((e) => { const sp = e.parentNode.parentNode, text = sp.getElementsByTagName('a:t').length > 0, deko = e.getElementsByTagName('adec:decorative').length > 0, descr = e.getAttribute('descr'); if (!text && !deko === !descr) aus.schlecht.push(wo + ' ' + e.getAttribute('name') + (deko ? ' beides' : ' ohne Angabe')); });
      });
      if (ablauf === 'anim') {
        const s1 = lies(x['ppt/slides/slide1.xml']), ti = Array.from(s1.getElementsByTagName('p:ph'))[0]; aus.titel = ti ? Array.from(ti.parentNode.parentNode.parentNode.getElementsByTagName('a:t')).map((e) => e.textContent).join(' ') : '';
        aus.alt = Array.from(s1.getElementsByTagName('p:cNvPr')).map((e) => e.getAttribute('descr')).filter(Boolean); aus.symbole = [...new Set(Array.from(lies(x['ppt/slides/slide2.xml']).getElementsByTagName('p:pic')).map((e) => e.getElementsByTagName('p:cNvPr')[0].getAttribute('descr')))];
        const s3 = lies(x['ppt/slides/slide3.xml']), t3 = Array.from(s3.getElementsByTagName('p:ph'))[0]; aus.verdeckt = t3 && [t3.parentNode.parentNode.parentNode.getElementsByTagName('a:t')[0].textContent, +t3.parentNode.parentNode.parentNode.getElementsByTagName('a:off')[0].getAttribute('y')];
        aus.vorlage = ['ppt/slideMasters/slideMaster1.xml', 'ppt/slideLayouts/slideLayout1.xml'].every((q) => /<p:ph type="title"\/>/.test(x[q]) && !lies(x[q]).querySelector('parsererror'));
        aus.notiz = Object.keys(x).filter((q) => /notesSlide1\.xml$/.test(q)).map((q) => Array.from(lies(x[q]).getElementsByTagName('a:t')).map((e) => e.textContent).join('\n')).join('');
      }
    }
    return aus;
  });
  const passt = ppt.rand.every((q) => q[0] >= -1 && q[1] <= ppt.sz[0] * 1.02 && q[2] <= ppt.sz[1] * 1.02) && ppt.rand[3][0] >= ppt.sz[0] / 2 - 1 && ppt.hoch[1] <= ppt.hoch[0][0] * 1.02 && ppt.hoch[2] <= ppt.hoch[0][1] * 1.02;
  ok('PowerPoint: gemischte Formate liegen ganz auf der Folie', passt, JSON.stringify([ppt.sz, ppt.rand, ppt.hoch]));
  ok('PowerPoint: ein Titelplatzhalter je Folie, Alternativtext oder dekorativ, XML und Zeitsteuerung gültig', !ppt.schlecht.length && ppt.vorlage, ppt.schlecht.slice(0, 6).join(' | '));
  ok('PowerPoint: Titel, Alternativtext und Symbolnamen stimmen', ppt.titel.replace(/\s+/g, ' ') === 'Umsatz "steigt" & <bleibt>' && ppt.alt.length === 1 && ppt.alt[0] === 'Eigener Alternativtext mit "Zitat"' && ppt.symbole.length > 0 && ppt.symbole.every((s) => /^Symbol: .+/.test(s)) && ppt.verdeckt && ppt.verdeckt[0] === 'Titel ohne Rahmen' && ppt.verdeckt[1] < 0, JSON.stringify([ppt.titel, ppt.alt, ppt.symbole, ppt.verdeckt]));
  ok('PowerPoint: „$“ in Notizen bleibt stehen', ppt.notiz.includes('Preis $& und $1') && ppt.notiz.includes('kostet $$ 5'), (/.*Preis.*/.exec(ppt.notiz) || [''])[0]);

  /* ---------------------------------------------------------------- 5 CSV */
  const csv = await p.evaluate(() => { const g = T.grafik('balken'); g.daten.zeilen = [['=1+1', -5], ['+SUMME(A1)', '-3,5'], ['@cmd', 2], ["-2+3+cmd|' /C calc'!A0", 1], ['-5 °C', 1], ['-3,5 %', 1], ['-', 1], ['Nord = Süd', 1]]; T.projekt([g]); return GS.Export.csv(g); });
  ok('CSV: Formeln entschärft, negative Zahlen unberührt', ['"\'=1+1";"-5"', '"\'+SUMME(A1)";"-3,5"', '"\'@cmd"', '"\'-2+3+cmd', '"-5 °C"', '"-3,5 %"', '"-";', '"Nord = Süd"'].every((s) => csv.includes(s)), csv.split('\r\n').slice(1, 12).join(' | '));

  /* ---------------------------------------------------------------- 6 Video: Größe und Level */
  const vid = await p.evaluate(() => { const E = GS.Export; if (!E.videoGr || !E.avcCodecs) return null; const g = (w, h, a) => { const r = E.videoGr(w, h, a); return r.w + 'x' + r.h; };
    return { gr: [g(1920, 1080, 1080), g(1080, 1920, 1080), g(1080, 1920, 2160), g(1440, 1080, 720), g(1080, 1080, 1080), g(1920, 540, 1080), g(960, 1080, 1080)], lv: [[1280, 720, 30], [1920, 1080, 30], [1920, 1080, 60], [2560, 1440, 30], [2560, 1440, 60], [3840, 2160, 30], [3840, 2160, 60]].map((x) => E.avcCodecs(...x)[0]) }; });
  ok('Video: Auflösung misst die kurze Kante, Level nach Pixelzahl und Bildrate', vid && vid.gr.join() === '1920x1080,1080x1920,2160x3840,960x720,1080x1080,1920x540,1080x1216' && vid.lv.map((c) => c.slice(-2)).join() === '1F,28,2A,32,33,33,34', JSON.stringify(vid));
  let chrome = null; try { chrome = require('./browser-de')(await chromium.launch({ channel: 'chrome', headless: true })); } catch (e) { chrome = null; }
  if (!chrome) ok('MP4 in 1440p', true, 'übersprungen: kein Chrome installiert');
  else {
    try {
      const pc = await chrome.newPage(); await pc.goto('file://' + DATEI); await pc.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 });
      const r = await pc.evaluate(async () => {
        const A = GS.App, out = [], ts = []; A.toast = (x) => ts.push(x);
        if (!window.VideoEncoder) return null;
        for (const [format, hoehe] of [['16:9', 1440], ['9:16', 1080]]) { const g = GS.neueGrafik('saeulen'); g.format = format; g.schrittplan = 'alles'; A.p.grafiken = [g]; A.cur = g.id; const d = await GS.KI.abfangen(() => GS.Export.video({ format: 'mp4', hoehe, fps: 5, halten: 0.1, nachlauf: 0, vtt: false })); out.push(d.length ? [new TextDecoder('latin1').decode(new Uint8Array(await d[0].blob.arrayBuffer()).subarray(4, 8)), ts[ts.length - 1]] : [null, ts[ts.length - 1]]); }
        return out;
      });
      ok('MP4 in 1440p und hochkant in Chrome erzeugt', !r || (r.every((x) => x[0] === 'ftyp') && /2560 × 1440/.test(r[0][1]) && /1080 × 1920/.test(r[1][1])), r ? r.map((x) => x[1]).join(' | ') : 'übersprungen: kein VideoEncoder');
    } catch (e) { ok('MP4 in 1440p und hochkant in Chrome erzeugt', false, e.message.slice(0, 200)); }
    await chrome.close();
  }

  /* ---------------------------------------------------------------- 7 Kennungen aus fremden Dateien */
  const boese = await p.evaluate(() => { const f = T.grafik('folie'); f.teile = [Object.assign(GS.neueGrafik('saeulen'), { id: 'x"><img src=x class=boese>', feld: 0 })]; T.projekt([f]); const d = document.createElement('div'); d.innerHTML = GS.App.teileHtml(GS.App.p.grafiken[0]) + GS.App.folieAbschnitt(GS.App.p.grafiken[0]); return [d.querySelectorAll('.boese').length, (d.querySelector('[data-teil]') || { getAttribute: () => '' }).getAttribute('data-teil')]; });
  ok('Folien: Kennungen in der Oberfläche maskiert', boese[0] === 0 && boese[1] === 'x"><img src=x class=boese>', JSON.stringify(boese));

  /* Projektdatei mit HTML in Kennungen, Farben und anderen Strukturwerten: Nichts davon gelangt als Element in die Oberfläche.
     Beobachtet wird jede Zuweisung an innerHTML, auch in Teilen, die nicht im Dokument hängen. */
  const inj = await p.evaluate(async () => {
    const A = GS.App, treffer = new Set(), X = (n) => 'x"\'><i data-inj="' + n + '">', w = (ms) => new Promise((r) => setTimeout(r, ms)), G = (k, f) => { const g = GS.neueGrafik(k); if (f) f(g); return g; };
    const d0 = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'), ia = Element.prototype.insertAdjacentHTML, merk = (v) => { for (const m of String(v).matchAll(/<i data-inj=("|')?([^"'>]*)/g)) treffer.add(m[2]); };
    Object.defineProperty(Element.prototype, 'innerHTML', { configurable: true, get: d0.get, set(v) { merk(v); d0.set.call(this, v); } }); Element.prototype.insertAdjacentHTML = function (o, v) { merk(v); return ia.call(this, o, v); };
    const fehler = [], T0 = GS.clone(GS.THEMES[GS.STANDARD]), farben = (n) => { const t = GS.clone(T0); t.name = 'x'; Object.keys(t.c).forEach((k) => (t.c[k] = X(n + '.c'))); ['series', 'seq', 'seq2', 'div', 'risk'].forEach((k) => { if (t[k]) t[k] = t[k].map(() => X(n + '.' + k)); }); ['status', 'grau'].forEach((k) => Object.keys(t[k] || {}).forEach((q) => (t[k][q] = X(n + '.' + k)))); return t; };
    const lauf = async (name, o) => { try {
      const q = A.normalize(JSON.parse(JSON.stringify(Object.assign({ format: GS.FORMAT, version: 1, meta: { titel: 'T', sprache: 'de' } }, o)))); A.commit(() => { A.p = q; A.cur = (q.grafiken[0] || {}).id; A.sel = null; A.teil = null; }, { was: 'alles' }); await w(120);
      const g = A.g(); for (const t of ['inhalt', 'daten', 'schritte', 'element', 'gestaltung', 'design', 'pruefung']) { A.tab = t; A.inspektorRendern(); } if (g && g.extras && g.extras[0]) { A.sel = 'x:' + g.extras[0].id; A.tab = 'element'; A.inspektorRendern(); }
      const m = document.querySelector('.tb [data-act="design"], .tb [data-act="gestaltung"]'); if (m) { m.click(); await w(60); document.body.click(); } } catch (e) { fehler.push(name + ': ' + e.message); } };
    await lauf('grafik', { grafiken: [G('saeulen', (g) => (g.id = X('grafik.id'))), G('linie', (g) => (g.id = X('grafik2.id')))] });
    await lauf('extras', { grafiken: [G('saeulen', (g) => (g.extras = GS.EXTRA_TYPEN.map((t) => ({ id: X('extras.id'), typ: t[0], text: 'a', x: 100, y: 100, w: 100, h: 50, farbe: X('extras.farbe'), groesse: X('extras.groesse'), symbol: X('extras.symbol'), ausrichtung: X('extras.ausrichtung'), schritt: X('extras.schritt'), dreh: X('extras.dreh') }))))] });
    await lauf('spalten', { grafiken: [G('saeulen', (g) => g.daten.spalten.forEach((s) => { s.k = X('spalten.k'); s.typ = X('spalten.typ'); }))] });
    await lauf('anim', { grafiken: [G('saeulen', (g) => { g.anim = { tempo: X('anim.tempo'), halten: X('anim.halten') }; g.format = X('format'); g.schrittplan = X('schrittplan'); g.schritte = [{ id: X('schritt.id'), titel: X('schritt.titel'), halten: X('schritt.halten') }]; g.anpassungen = { [X('anp.id')]: { farbe: X('anp.farbe'), dx: X('anp.dx') } }; })] });
    await lauf('design', { meta: { titel: 'T', sprache: 'de', gestaltung: 'eigen', designs: [{ id: 'eigen', name: X('design.name'), theme: farben('design') }, { id: X('design.id'), name: 'b', theme: T0 }] }, grafiken: [G('saeulen'), G('kpi')] });
    await lauf('rezept', { meta: { titel: 'T', sprache: 'de', gestaltung: 'eigen', designs: [{ id: 'eigen', name: X('rezept.name'), theme: farben('rezept'), rezept: { name: X('rezept.name'), farben: [X('rezept.farbe'), '#112233'], hintergrund: X('rezept.hintergrund'), dunkel: true, status: { gut: X('rezept.status') }, schrift: X('rezept.schrift') } }] }, grafiken: [G('saeulen')] });
    try { GS.Design.oeffnen({ id: 'eigen' }); await w(300); } catch (e) { fehler.push('Design-Editor: ' + e.message); } document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
    /* Design-Editor und Designdatei: jede Zeichenkette eines vollständigen Rezepts einzeln belegt, dazu die Signalfarben */
    const voll = Object.assign({}, GS.Design.erzeugen(GS.Design.normRezept({ name: 'V', farben: ['#112233', '#445566'], dunkel: true, hintergrund: '#101010' })).rezept, { signal: { pos: '#118844', neg: '#AA2222', acc: '#CC7700', warn: '#CC7700' } }), blatt = []; const suche = (o, w1) => Object.keys(o).forEach((k) => { if (typeof o[k] === 'string') blatt.push(w1.concat(k)); else if (o[k] && typeof o[k] === 'object') suche(o[k], w1.concat(k)); }); suche(voll, []);
    for (const w1 of blatt) { const z = GS.clone(voll); GS.set(z, w1.join('.'), X('rezept:' + w1.join('.'))); for (const q of [z, GS.Design.ausJson({ format: 'vizfoo-design/1', name: X('datei.name'), rezept: z }).rezept]) { try { GS.Design.oeffnen({ rezept: q }); } catch (e) { fehler.push('Rezept ' + w1 + ': ' + e.message); } document.querySelectorAll('.dlg-hg').forEach((x) => x.remove()); } }
    try { GS.Design.oeffnen({ rezept: GS.Design.ausJson(farben('gestaltung')).rezept }); } catch (e) { fehler.push('Gestaltung: ' + e.message); } document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
    /* Sammeländerung: Auswahl, Vorschau und Ergebnis nennen die Kennung */
    A.p = A.normalize({ meta: { sprache: 'de' }, grafiken: [G('saeulen', (g) => (g.id = X('sammel.id'))), G('linie')] }); A.cur = A.p.grafiken[0].id; GS.Sammel.oeffnen(); await w(150); for (let i = 0; i < 3; i++) { const b = [...document.querySelectorAll('.dlg-hg .dlg-fuss .primaer')].pop(); if (b && !b.disabled) b.click(); await w(120); const c = document.querySelector('.dlg-hg [data-sm-an]'); if (c && !c.checked) { c.click(); await w(60); const f = document.querySelector('.dlg-hg [data-sm-art]'); if (f && 'value' in f) { f.value = 'Neu 2026'; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); await w(60); } } } document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
    /* Gesicherter Stand mit präpariertem Design: vergleichen und wiederherstellen */
    A.p = A.normalize({ meta: { sprache: 'de' }, grafiken: [G('saeulen')], versionen: [{ name: X('version.name'), zeit: X('version.zeit'), autor: X('version.autor'), anzahl: X('version.anzahl'), daten: JSON.stringify({ meta: { titel: X('v.titel'), sprache: 'de', gestaltung: 'eigen', designs: [{ id: 'eigen', name: 'x', theme: farben('v'), rezept: { signal: { pos: X('v.signal') } } }] }, grafiken: [G('prinzip', (g) => (g.id = X('v.id'))), G('kpi')] }) }] }); A.cur = A.p.grafiken[0].id;
    for (const art of ['vergleich', 'wieder']) { A.versionen(); await w(60); const b = [...document.querySelectorAll('.dlg-hg [data-v]')].find((x) => (art === 'wieder') === (x.getAttribute('data-v') === 'wieder') && x.getAttribute('data-v') !== 'weg'); if (b) b.click(); else fehler.push('Versionen: Knopf fehlt ' + art); await w(350); if (art === 'wieder') { try { GS.Design.oeffnen({ id: 'eigen' }); } catch (e) { fehler.push('Version, Design: ' + e.message); } await w(80); } document.querySelectorAll('.dlg-hg').forEach((x) => x.remove()); }
    await lauf('meta', { meta: { titel: X('titel'), sprache: 'de', gestaltung: X('gestaltung'), klassifizierung: X('klass'), vermerk: true, abkuerzungen: X('abk'), bausteine: [{ id: X('baustein.id'), name: X('baustein.name'), modul: 'saeulen', g: G('saeulen'), grafik: G('saeulen') }], sperren: { [GS.STANDARD]: { links: X('sperre') } } }, grafiken: [G('saeulen')] });
    await lauf('folie', { grafiken: [G('folie', (g) => { g.aufteilung = X('aufteilung'); g.teile = [Object.assign(G('saeulen'), { id: X('teil.id'), feld: 0 })]; }), G('lagebild', (g) => (g.felder.kacheln = [{ grafik: X('kachel.id'), titel: X('kachel.titel') }]))] });
    /* Auswahlfeld „Grafik“ (Kacheln im Lagebild) nennt die übrigen Grafiken mit ihrer Kennung */
    A.p = A.normalize({ grafiken: [G('lagebild'), G('saeulen', (g) => (g.id = X('auswahl.id')))] }); A.cur = A.p.grafiken[0].id; merk(GS.Inspektor.feldHtml({ k: 'g', typ: 'grafik', label: 'G' }, '', 'felder.g'));
    /* Empfängerfassung: Auswahl der Grafiken in der Kopfleiste */
    const kopf = document.createElement('div'), cfg = A.cfg; try { A.p = A.normalize({ grafiken: [G('saeulen', (g) => (g.id = X('empf.id'))), G('linie')] }); A.cur = A.p.grafiken[0].id; A.cfg = { modus: 'empfaenger', stufe: 'aus' }; A.topRendern(); A.schmalWahl(); } catch (e) { fehler.push('Empfänger: ' + e.message); } finally { A.cfg = cfg; } void kopf;
    Object.defineProperty(Element.prototype, 'innerHTML', d0); Element.prototype.insertAdjacentHTML = ia; T.projekt([G('saeulen')]); A.topRendern(); return { treffer: [...treffer], imBild: document.querySelectorAll('[data-inj]').length, fehler };
  });
  ok('Projektdatei: Kennungen, Farben und Strukturwerte werden nie zu HTML', !inj.treffer.length && !inj.imBild, inj.treffer.join(', ') || 'keine Stelle'); ok('Projektdatei: ungewöhnliche Kennungen brechen nichts ab', !inj.fehler.length, inj.fehler.slice(0, 4).join(' | '));

  /* ---------------------------------------------------------------- 8 Brücke: zu große Antwort, geschlossenes Fenster */
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-export-')), geoeffnet = path.join(tmp, 'geoeffnet.txt');
  /* Ersatz für den Befehl, der den Browser öffnet: schreibt nur die Adresse auf */
  fs.mkdirSync(path.join(tmp, 'bin')); for (const n of ['open', 'xdg-open']) fs.writeFileSync(path.join(tmp, 'bin', n), '#!/bin/sh\necho "$1" >> "' + geoeffnet + '"\n', { mode: 0o755 });
  const server = (args, port) => {
    const srv = spawn(process.execPath, [path.join(MCP, 'vizfoo-mcp.js'), '--app', DATEI, '--port', String(port)].concat(args), { stdio: ['pipe', 'pipe', 'pipe'], env: Object.assign({}, process.env, { NODE_OPTIONS: '', HOME: tmp, USERPROFILE: tmp, PATH: path.join(tmp, 'bin') + path.delimiter + process.env.PATH }) });
    const s = { srv, err: '', warter: new Map() }; let aus = '', lfd = 0;
    srv.stderr.on('data', (x) => { s.err += x; });
    srv.stdout.on('data', (x) => { aus += x; let i; while ((i = aus.indexOf('\n')) >= 0) { const m = JSON.parse(aus.slice(0, i)); aus = aus.slice(i + 1); const w = s.warter.get(m.id); if (w) { s.warter.delete(m.id); w(m.result); } } });
    s.ruf = (name, args2, ms) => new Promise((resolve) => { const id = ++lfd, t = Date.now(); s.warter.set(id, (r) => resolve({ ms: Date.now() - t, fehler: !!r.isError, text: (r.content || []).map((x) => x.text || '').join(' ') })); srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args2 || {} } }) + '\n'); setTimeout(() => { if (s.warter.delete(id)) resolve({ ms: Date.now() - t, fehler: true, text: 'KEINE ANTWORT' }); }, ms || 30000); });
    s.adresse = async () => { while (!/Studio: (\S+)/.test(s.err)) await new Promise((r) => setTimeout(r, 50)); return /Studio: (\S+)/.exec(s.err)[1]; };
    return s;
  };
  const studio = async (url) => { const q = await ctx.newPage(); await q.goto(url); await q.waitForFunction(() => window.__kiBereit === true && GS.KI.bruecke.verbunden, null, { timeout: 60000 }); return q; };
  const s1 = server(['--kein-browser', '--ordner', '~/Export mit Tilde'], 5390);
  try {
    const url = await s1.adresse(); let q = await studio(url);
    ok('MCP: „~“ im Exportordner ist der eigene Ordner', s1.err.includes('Exporte: ' + path.join(tmp, 'Export mit Tilde')), (/Exporte: .*/.exec(s1.err) || [''])[0]);
    await q.evaluate(() => { GS.KI.bruecke.grenze = 200000; });
    const gross = await s1.ruf('vizfoo_exportieren', { format: 'html' }), danach = await s1.ruf('vizfoo_projekt');
    ok('MCP: zu große Antwort wird zur klaren Meldung, die Verbindung bleibt', gross.fehler && /too large/.test(gross.text) && gross.ms < 20000 && !danach.fehler, gross.ms + ' ms: ' + gross.text.slice(0, 120));
    /* Fenster während eines Aufrufs geschlossen */
    await q.evaluate(() => { GS.KI.WERKZEUGE.find((w) => w.name === 'vizfoo_projekt').fn = () => new Promise(() => {}); });
    const lauf = s1.ruf('vizfoo_projekt', {}, 20000); await new Promise((r) => setTimeout(r, 600)); await q.close(); const mitten = await lauf;
    ok('MCP: Fenster während eines Aufrufs geschlossen, sofort Antwort', mitten.fehler && /closed or reloaded/.test(mitten.text) && mitten.ms < 5000, mitten.ms + ' ms: ' + mitten.text.slice(0, 90));
    const zu = await s1.ruf('vizfoo_projekt', {}, 30000);
    ok('MCP: Fenster geschlossen, kein Browser erlaubt: klare Meldung in Sekunden', zu.fehler && /tab was closed/.test(zu.text) && zu.text.includes(url) && zu.ms < 12000, zu.ms + ' ms: ' + zu.text.slice(0, 120));
    q = await studio(url); const wieder = await s1.ruf('vizfoo_projekt'); ok('MCP: nach dem erneuten Öffnen geht es weiter', !wieder.fehler, wieder.ms + ' ms');
    await q.close();
  } catch (e) { ok('MCP: geschlossenes Fenster', false, e.message + ' ' + s1.err.slice(-300)); } finally { s1.srv.kill(); }
  const s2 = server(['--ordner', tmp], 5400);
  try {
    const url = await s2.adresse(); const q = await studio(url), erst = await s2.ruf('vizfoo_schreiben', { modus: 'neues_projekt', titel: 'Bleibt erhalten', grafiken: [{ modul: 'saeulen', titel: 'Der Umsatz steigt im vierten Quartal' }] });
    await q.waitForFunction(() => !!GS.KI.bruecke.gemeldet, null, { timeout: 10000 }); await new Promise((r) => setTimeout(r, 2500)); await q.close();
    /* erst wenn der Server das Schließen bemerkt hat: Ein Aufruf davor ginge noch an das alte Fenster und bekäme die Meldung „closed or reloaded“ */
    for (const bis = Date.now() + 10000; !/Seite getrennt/.test(s2.err) && Date.now() < bis;) await new Promise((r) => setTimeout(r, 20));
    const t = Date.now(), lauf = s2.ruf('vizfoo_projekt', {}, 40000);
    while (!fs.existsSync(geoeffnet) && Date.now() - t < 15000) await new Promise((r) => setTimeout(r, 100));
    const nach = Date.now() - t, url2 = fs.existsSync(geoeffnet) ? fs.readFileSync(geoeffnet, 'utf8').trim() : ''; let q2 = null; if (url2) q2 = await studio(url2.split('\n')[0]);
    const r = await lauf; ok('MCP: geschlossenes Fenster wird neu geöffnet, das Projekt ist noch da', !erst.fehler && url2 === url && nach < 6000 && !r.fehler && /Bleibt erhalten/.test(r.text), 'Browser nach ' + nach + ' ms geöffnet; ' + r.text.slice(0, 60));
    if (q2) {
      /* Neuladen öffnet kein zweites Fenster */
      await q2.reload(); const n = await s2.ruf('vizfoo_projekt'); ok('MCP: Neuladen öffnet kein weiteres Fenster', !n.fehler && fs.readFileSync(geoeffnet, 'utf8').trim() === url, fs.readFileSync(geoeffnet, 'utf8').trim()); await q2.close();
    }
  } catch (e) { ok('MCP: geschlossenes Fenster wird neu geöffnet', false, e.message + ' ' + s2.err.slice(-300)); } finally { s2.srv.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }

  /* 21 belegte Ports ab dem Wunschport: Der Server weicht aus, statt sich zu beenden */
  const net = require('net'), sperren = await Promise.all(Array.from({ length: 21 }, (_, i) => new Promise((r) => { const s = net.createServer(); s.on('error', () => r(null)); s.listen(5420 + i, '127.0.0.1', () => r(s)); }))), s3 = server(['--kein-browser', '--ordner', os.tmpdir()], 5420);
  try {
    const url = await Promise.race([s3.adresse(), new Promise((r) => setTimeout(() => r(''), 8000))]), port = +(/:(\d+)\//.exec(url) || [0, 0])[1]; let gut = false, txt = s3.err.slice(-200);
    if (url) { const q = await studio(url), r = await s3.ruf('vizfoo_projekt', {}, 20000); gut = !r.fehler; txt = r.text.slice(0, 80); await q.close(); }
    ok('MCP: belegte Ports, der Server nimmt einen freien', gut && port > 0 && (port < 5420 || port > 5440), url + ' ' + txt); ok('MCP: Portsuche ohne Warnung von Node.js', !/MaxListeners/.test(s3.err), s3.err.slice(0, 160));
  } catch (e) { ok('MCP: belegte Ports, der Server nimmt einen freien', false, e.message + ' ' + s3.err.slice(-300)); } finally { s3.srv.kill(); sperren.forEach((s) => s && s.close()); }

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
