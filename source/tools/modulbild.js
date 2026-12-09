// Rendert Module als PNG (Endzustand) und meldet Warnungen, Überläufe, kleine Schrift und Fehler.
// Aufruf: node tools/modulbild.js [--edition ORDNER] [schluessel,schluessel] [gestaltung] [breite]  ->  module-images/<schluessel>[-gestaltung].png
//   ohne Gestaltung: Standardgestaltung der Edition
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'module-images'); fs.mkdirSync(OUT, { recursive: true });
const argv = process.argv.slice(2); let ed = path.join(__dirname, '..', '..', 'editions', 'neutral');
if (argv[0] === '--edition') { ed = path.resolve(argv[1]); argv.splice(0, 2); }
const edi = JSON.parse(fs.readFileSync(path.join(ed, 'edition.json'), 'utf8'));
const nur = (argv[0] || '').split(',').filter(Boolean), breite = +(argv[2] || 1280); let theme = argv[1] || '';
(async () => {
  const b = require('../tests/browser-de')(await chromium.launch()); const p = await b.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  await p.goto('file://' + path.resolve(ed, edi.ausgabe || 'dist/vizfoo.html')); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  const std = await p.evaluate(() => GS.STANDARD); if (!theme) theme = std;
  const r = await p.evaluate(async ([nur, theme, breite]) => {
    const out = [];
    const keys = nur.length ? nur : GS.MODUL_ORDER.slice();
    for (const k of keys) {
      try {
        const g = GS.neueGrafik(k); const sz = await GS.resolve(g, { theme, projekt: GS.App.p });
        const ov = sz.els.filter((e) => e.t === 'text' && e.overflow).map((e) => e.id);
        const klein = sz.els.filter((e) => e.t === 'text' && e.size < 19.5 && !e.hit).length;
        const fr = GS.endFrame(sz), sc = breite / sz.W, c = document.createElement('canvas'); c.width = breite; c.height = Math.round(sz.H * sc);
        const icons = await GS.iconBilder([fr], GS.theme(theme), sc);
        GS.canvasFrame(c.getContext('2d'), fr, GS.theme(theme), { scale: sc, icons });
        out.push({ k, n: sz.els.length, steps: sz.steps.length, warn: sz.warn, ov, klein, png: c.toDataURL('image/png') });
      } catch (e) { out.push({ k, fehler: e.message + ' ' + (e.stack || '').split('\n')[1] }); }
    }
    return out;
  }, [nur, theme, breite]);
  r.forEach((x) => { if (x.png) fs.writeFileSync(path.join(OUT, x.k + (theme !== std ? '-' + theme : '') + '.png'), Buffer.from(x.png.split(',')[1], 'base64'));
    console.log(x.k.padEnd(18), x.fehler ? 'FEHLER ' + x.fehler : (x.n + ' Elemente, ' + x.steps + ' Schritte' + (x.warn.length ? ' | Warn: ' + x.warn.join(' / ') : '') + (x.ov.length ? ' | Überlauf: ' + x.ov.slice(0, 6).join(', ') : '') + (x.klein ? ' | klein: ' + x.klein : ''))); });
  console.log('Laufzeitfehler:', err.length ? err.slice(0, 5) : 'keine'); await b.close();
})();
