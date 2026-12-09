// Schreibt mcp/werkzeuge.json: die Werkzeuge der KI-Anbindung (src/41-ki.js) als Liste für den lokalen MCP-Server.
// Der Server braucht die Liste, bevor das Studio im Browser geöffnet ist. Nach Änderungen an den Werkzeugen: bauen, dann dieses Skript.
// Aufruf: node tools/ki-werkzeuge.js [--pruefen] [--app datei.html]   (--pruefen: nur vergleichen, Fehlercode 1 bei Abweichung)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2), i = argv.indexOf('--app');
const APP = path.resolve(i >= 0 ? argv[i + 1] : path.join(__dirname, '..', '..', 'dist', 'vizfoo.html')), ZIEL = path.join(__dirname, '..', '..', 'mcp', 'werkzeuge.json');
(async () => {
  const b = require('../tests/browser-de')(await chromium.launch()), p = await b.newPage();
  await p.goto('file://' + APP); await p.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 });
  const o = await p.evaluate(() => ({ version: window.vizfoo.version, werkzeuge: window.vizfoo.werkzeuge() }));
  await b.close();
  const neu = JSON.stringify(o, null, 2) + '\n', alt = fs.existsSync(ZIEL) ? fs.readFileSync(ZIEL, 'utf8') : '';
  if (argv.includes('--pruefen')) { if (neu !== alt) { console.error('mcp/werkzeuge.json ist nicht aktuell: node tools/ki-werkzeuge.js'); process.exit(1); } console.log('mcp/werkzeuge.json aktuell,', o.werkzeuge.length, 'Werkzeuge'); return; }
  fs.writeFileSync(ZIEL, neu); console.log(ZIEL, o.werkzeuge.length, 'Werkzeuge', neu === alt ? '(unverändert)' : '(aktualisiert)');
})();
