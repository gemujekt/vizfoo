// Erzeugt die Begleitdateien einer Auslieferung aus der gebauten App:
//   p&c/      Anweisung und Modulkatalog für den KI-Assistenten, Deutsch und Englisch
//   examples/ Beispielprojekt als PDF, PowerPoint (Animation und Morph), interaktives HTML und JSON
// Aufruf (im Ordner source):  node ../manual/liefern.js [--edition <ordner>] --ziel <ordner>
const path = require('path'), fs = require('fs');
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), path.join(__dirname, '..', 'source')] }));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ED = path.resolve(arg('--edition', path.join(__dirname, '..', 'editions', 'neutral')));
const edj = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const APP = path.resolve(ED, edj.ausgabe);
const ZIEL = path.resolve(arg('--ziel', path.dirname(APP)));

(async () => {
  const b = require('../source/tests/browser-de')(await chromium.launch()); const p = await b.newPage(); const err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.addInitScript(() => { try { localStorage.setItem('vizfoo-sprache', 'de'); } catch (e) {} });
  await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  const pc = path.join(ZIEL, 'p&c'), bsp = path.join(ZIEL, 'examples');
  fs.mkdirSync(pc, { recursive: true }); fs.mkdirSync(bsp, { recursive: true });
  const cp = await p.evaluate(() => ({ name: GS.NAME, de: { a: GS.CP.anweisung('de'), k: GS.CP.wissensdatei('de') }, en: { a: GS.CP.anweisung('en'), k: GS.CP.wissensdatei('en') } }));
  const N = cp.name;
  const pcDateien = [[N + '-Instructions-DE.md', cp.de.a], [N + '-Module-Catalog-DE.md', cp.de.k], [N + '-Instructions-EN.md', cp.en.a], [N + '-Module-Catalog-EN.md', cp.en.k]];
  pcDateien.forEach(([n, t]) => { fs.writeFileSync(path.join(pc, n), t); console.log('p&c/' + n, t.length, 'Zeichen'); });
  if (cp.de.a.length > 8000 || cp.en.a.length > 8000) err.push('Anweisung über 8.000 Zeichen');

  await p.evaluate(() => { window.__dl = []; GS.App.download = (blob, name) => window.__dl.push({ blob, name }); GS.App.toast = () => {}; });
  const hol = async () => p.evaluate(async () => { const r = []; for (const d of window.__dl) { const u = new Uint8Array(await d.blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); r.push({ name: d.name, b64: btoa(s) }); } window.__dl = []; return r; });
  const speichere = (fl, name) => fl.slice(0, 1).forEach((f) => { fs.writeFileSync(path.join(bsp, name), Buffer.from(f.b64, 'base64')); console.log('examples/' + name); });
  /* englische Dateinamen wie im übrigen Release; Kennung der Inhaltssprache am Ende */
  const titel = 'Example-Project-' + (await p.evaluate(() => GS.inhalt)).toUpperCase();
  await p.evaluate(() => GS.Export.pdf({ welche: 'alle', zustand: 'ende' })); speichere(await hol(), titel + '.pdf');
  await p.evaluate(() => GS.Export.pptx({ welche: 'alle', ablauf: 'anim', pstart: 'klick' })); speichere(await hol(), titel + '-Animation.pptx');
  await p.evaluate(() => GS.Export.pptx({ welche: 'alle', ablauf: 'morph' })); speichere(await hol(), titel + '-Morph.pptx');
  await p.evaluate(() => GS.Export.html({ welche: 'alle', stufe: 'texte', start: 'klick' })); speichere(await hol(), titel + '-Interactive.html');
  await p.evaluate(() => GS.Export.json('alle')); speichere(await hol(), titel + '.json');
  console.log('Fehler:', err.length ? err : 'keine'); await b.close();
  if (err.length) process.exit(1);
})();
