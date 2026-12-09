// Rendert die Grafiken eines Beispielprojekts als PNG (Endzustand) und meldet Schritte, Warnungen, Überläufe, kleine Schrift,
// fehlende englische Übersetzungen und Laufzeitfehler.
// Aufruf: node tools/beispielbild.js <id> [de,en] [ausgabeordner] [html-datei]
//   ausgabeordner: Standard module-images/beispiele;  html-datei: Standard ../dist/vizfoo.html
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const id = process.argv[2], langs = (process.argv[3] || 'de,en').split(','), OUT = path.resolve(process.argv[4] || path.join(__dirname, '..', 'module-images', 'examples'));
const html = path.resolve(process.argv[5] || path.join(__dirname, '..', '..', 'dist', 'vizfoo.html'));
if (!id) { console.log('Aufruf: node tools/beispielbild.js <id> [de,en] [ausgabeordner] [html-datei]'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = require('../tests/browser-de')(await chromium.launch()); const p = await b.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  await p.goto('file://' + html); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  let probleme = 0;
  for (const lang of langs) {
    const r = await p.evaluate(async ([lang, id]) => {
      if (!GS.Beispiele.liste.some((x) => x.id === id)) return { fehler: 'Beispielprojekt „' + id + '“ nicht eingebaut: ' + GS.Beispiele.liste.map((x) => x.id).join(', ') };
      GS.I18N.fehlend.clear();
      const pj = GS.App.beispielProjekt(lang, id), out = [], theme = GS.STANDARD;
      GS.inhaltFest(lang);
      try {
        for (const g of pj.grafiken) {
          try {
            const sz = await GS.resolve(g, { theme, projekt: pj });
            const ov = sz.els.filter((e) => e.t === 'text' && e.overflow).map((e) => e.id + ': ' + String(e.text).slice(0, 40));
            const klein = sz.els.filter((e) => e.t === 'text' && e.size < 19.5 && !e.hit).length;
            const fr = GS.endFrame(sz), sc = 1400 / sz.W, c = document.createElement('canvas'); c.width = 1400; c.height = Math.round(sz.H * sc);
            const icons = await GS.iconBilder([fr], GS.theme(theme), sc); GS.canvasFrame(c.getContext('2d'), fr, GS.theme(theme), { scale: sc, icons });
            out.push({ k: g.modul, titel: g.titel, steps: sz.steps.map((s) => s.titel || ''), ut: (g.schritte || []).length, warn: sz.warn, ov, klein, png: c.toDataURL('image/png') });
          } catch (e) { out.push({ k: g.modul, fehler: e.message + ' ' + (e.stack || '').split('\n')[1] }); }
        }
      } finally { GS.inhaltFest(null); }
      return { out, fehlt: GS.I18N.fehlendListe(lang).map((x) => (x.key || '(allgemein)') + ': ' + x.s), titel: pj.meta.titel, n: pj.grafiken.length };
    }, [lang, id]);
    if (r.fehler) { console.log(r.fehler); process.exit(1); }
    console.log('=== ' + lang + ': ' + r.titel + ' (' + r.n + ' Grafiken)');
    r.out.forEach((x, i) => {
      if (x.png) fs.writeFileSync(path.join(OUT, id + '-' + lang + '-' + String(i + 1).padStart(2, '0') + '-' + x.k + '.png'), Buffer.from(x.png.split(',')[1], 'base64'));
      if (x.fehler) { probleme++; console.log(String(i + 1).padStart(2) + ' ' + x.k + '  FEHLER ' + x.fehler); return; }
      const utFalsch = x.ut && x.ut !== x.steps.length;
      probleme += x.warn.length + x.ov.length + (utFalsch ? 1 : 0);
      console.log(String(i + 1).padStart(2) + ' ' + x.k.padEnd(18) + x.steps.length + ' Schritte [' + x.steps.join(' | ') + ']' + (x.ut ? ', ' + x.ut + ' Bildunterschriften' + (utFalsch ? '  ANZAHL PASST NICHT' : '') : ', keine Bildunterschriften') +
        (x.warn.length ? '\n     Warnung: ' + x.warn.join(' / ') : '') + (x.ov.length ? '\n     Überlauf: ' + x.ov.join(' / ') : '') + (x.klein ? '\n     kleine Schrift: ' + x.klein : ''));
    });
    if (lang !== 'de') { probleme += r.fehlt.length; console.log('fehlende Übersetzungen (' + lang + '): ' + (r.fehlt.length ? r.fehlt.length + '\n  ' + r.fehlt.join('\n  ') : 'keine')); }
  }
  probleme += err.length;
  console.log('Laufzeitfehler: ' + (err.length ? err.slice(0, 5).join(' | ') : 'keine'));
  console.log(probleme ? probleme + ' Probleme' : 'Keine Probleme. Bilder: ' + OUT);
  await b.close(); process.exit(probleme ? 2 : 0);
})();
