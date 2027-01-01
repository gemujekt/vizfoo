// Packt den MCP-Server als npm-Paket (vizfoo-mcp-<version>.tgz) und als MCP Bundle für Claude Desktop (vizfoo-mcp-<version>.mcpb).
// Beide enthalten die gebaute Anwendung (dist/vizfoo.html), damit `npx -y vizfoo-mcp` ohne Klonen und ohne Pfad startet.
// Die Dateien werden in einem Arbeitsordner unter TMPDIR zusammengestellt; mcp/ bleibt unverändert, vizfoo.html liegt nie im Repo.
// Beide Ergebnisse sind reproduzierbar: npm pack setzt feste Zeitstempel, das Bundle bekommt sie hier (SOURCE_DATE_EPOCH oder 1980-01-01).
//
// Aufruf (in source/): npm run mcp:pack [-- --out <ordner>] [-- --app <datei.html>]
//   --out          Zielordner (Standard: dist/)
//   --app          Anwendungsdatei (Standard: dist/vizfoo.html)
//   --set-version  schreibt die Version aus source/package.json in mcp/package.json, mcp/server.json und mcp/manifest.json und endet
//   --check        prüft nur, ob die Versionen übereinstimmen (Fehlercode 1 bei Abweichung)
// Ausgabe: je Datei eine Zeile „<sha256>  <pfad>“, mit --json ein Objekt { version, tgz, mcpb, sha256 }.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { spawnSync } = require('child_process'), { zip } = require('./zip.js');

const WURZEL = path.join(__dirname, '..', '..'), MCP = path.join(WURZEL, 'mcp');
const argv = process.argv.slice(2), opt = (n, std) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? path.resolve(argv[i + 1]) : std; };
const APP = opt('--app', path.join(WURZEL, 'dist', 'vizfoo.html')), ZIEL = opt('--out', path.join(WURZEL, 'dist'));
const lesen = (d) => JSON.parse(fs.readFileSync(d, 'utf8'));
const schreiben = (d, o) => fs.writeFileSync(d, JSON.stringify(o, null, 2) + '\n');
const fehler = (t) => { console.error('mcp-paket: ' + t); process.exit(1); };

/* ---------------------------------------------------------------- Versionen */
const V = lesen(path.join(WURZEL, 'source', 'package.json')).version;
const DATEIEN = { paket: path.join(MCP, 'package.json'), server: path.join(MCP, 'server.json'), manifest: path.join(MCP, 'manifest.json'), werkzeuge: path.join(MCP, 'werkzeuge.json') };
const versionen = () => {
  const p = lesen(DATEIEN.paket), s = lesen(DATEIEN.server), m = lesen(DATEIEN.manifest), w = lesen(DATEIEN.werkzeuge);
  return { 'source/package.json': V, 'mcp/package.json': p.version, 'mcp/server.json': s.version, 'mcp/server.json packages[npm]': (s.packages.find((x) => x.registryType === 'npm') || {}).version, 'mcp/manifest.json': m.version, 'mcp/werkzeuge.json': w.version };
};
if (argv.includes('--set-version')) {
  const p = lesen(DATEIEN.paket), s = lesen(DATEIEN.server), m = lesen(DATEIEN.manifest);
  p.version = V; s.version = V; s.packages.forEach((x) => { if (x.registryType === 'npm') x.version = V; }); m.version = V;
  schreiben(DATEIEN.paket, p); schreiben(DATEIEN.server, s); schreiben(DATEIEN.manifest, m);
  console.log('Version ' + V + ' in mcp/package.json, mcp/server.json, mcp/manifest.json (mcp/werkzeuge.json: node tools/ki-werkzeuge.js)');
  process.exit(0);
}
const abweichend = Object.entries(versionen()).filter(([, v]) => v !== V);
if (abweichend.length) fehler('Versionen weichen von source/package.json (' + V + ') ab: ' + abweichend.map(([k, v]) => k + ' ' + v).join(', ') + '. Abhilfe: npm run mcp:pack -- --set-version, für werkzeuge.json node tools/ki-werkzeuge.js');
if (argv.includes('--check')) { console.log('Versionen stimmen überein: ' + V); process.exit(0); }

/* ---------------------------------------------------------------- Anwendungsdatei */
if (!fs.existsSync(APP)) fehler('Anwendungsdatei fehlt: ' + APP + ' (vorher: python3 build.py)');
const html = fs.readFileSync(APP, 'utf8');
if (!/<meta http-equiv="Content-Security-Policy"/.test(html) || html.indexOf('connect-src data: blob:') < 0) fehler('keine vizfoo-Anwendungsdatei (Sicherheitsrichtlinie fehlt): ' + APP);

/* ---------------------------------------------------------------- npm-Paket */
fs.mkdirSync(ZIEL, { recursive: true });
const arbeit = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-mcp-'));
const paket = lesen(DATEIEN.paket);
if (paket.dependencies || paket.optionalDependencies || paket.peerDependencies || paket.bundleDependencies) fehler('mcp/package.json darf keine Abhängigkeiten haben');
if (paket.scripts && Object.keys(paket.scripts).length) fehler('mcp/package.json darf keine Skripte haben');
const inhalt = { 'vizfoo-mcp.js': path.join(MCP, 'vizfoo-mcp.js'), 'werkzeuge.json': DATEIEN.werkzeuge, 'vizfoo.html': APP, 'README.md': path.join(MCP, 'README.md'), 'LICENSE': path.join(WURZEL, 'LICENSE'), 'package.json': DATEIEN.paket };
for (const [n, q] of Object.entries(inhalt)) fs.copyFileSync(q, path.join(arbeit, n));
fs.chmodSync(path.join(arbeit, 'vizfoo-mcp.js'), 0o755);
const npm = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['pack', '--json', '--pack-destination', ZIEL], { cwd: arbeit, encoding: 'utf8', shell: process.platform === 'win32', env: Object.assign({}, process.env, { npm_config_ignore_scripts: 'true', npm_config_update_notifier: 'false', npm_config_fund: 'false', npm_config_audit: 'false' }) });
if (npm.status !== 0) fehler('npm pack fehlgeschlagen: ' + (npm.stderr || npm.stdout || npm.error));
const packJson = JSON.parse(npm.stdout.slice(npm.stdout.indexOf('[')))[0];
const tgz = path.join(ZIEL, packJson.filename);
const erlaubt = new Set(['package.json', 'vizfoo-mcp.js', 'werkzeuge.json', 'vizfoo.html', 'README.md', 'LICENSE']), ist = packJson.files.map((f) => f.path);
const fremd = ist.filter((f) => !erlaubt.has(f)), fehlt = [...erlaubt].filter((f) => !ist.includes(f));
if (fremd.length || fehlt.length) fehler('unerwarteter Paketinhalt: zu viel ' + JSON.stringify(fremd) + ', fehlt ' + JSON.stringify(fehlt));

/* ---------------------------------------------------------------- MCP Bundle (.mcpb, ein ZIP mit manifest.json) */
const manifest = lesen(DATEIEN.manifest), werkzeuge = lesen(DATEIEN.werkzeuge).werkzeuge;
manifest.tools = werkzeuge.map((w) => ({ name: w.name, description: w.description }));
const eintraege = [
  ['manifest.json', Buffer.from(JSON.stringify(manifest, null, 2) + '\n')],
  ['icon.png', fs.readFileSync(path.join(MCP, 'icon.png'))],
  ['README.md', fs.readFileSync(inhalt['README.md'])],
  ['LICENSE', fs.readFileSync(inhalt.LICENSE)],
  ['server/vizfoo-mcp.js', fs.readFileSync(inhalt['vizfoo-mcp.js'])],
  ['server/werkzeuge.json', fs.readFileSync(DATEIEN.werkzeuge)],
  ['server/vizfoo.html', fs.readFileSync(APP)]
];
const mcpb = path.join(ZIEL, 'vizfoo-mcp-' + V + '.mcpb');
fs.writeFileSync(mcpb, zip(eintraege, +process.env.SOURCE_DATE_EPOCH || 0));
fs.rmSync(arbeit, { recursive: true, force: true });

const pruef = (d) => crypto.createHash('sha256').update(fs.readFileSync(d)).digest('hex');
const erg = { version: V, tgz, mcpb, sha256: { [path.basename(tgz)]: pruef(tgz), [path.basename(mcpb)]: pruef(mcpb) } };
if (argv.includes('--json')) console.log(JSON.stringify(erg));
else { console.log(erg.sha256[path.basename(tgz)] + '  ' + tgz); console.log(erg.sha256[path.basename(mcpb)] + '  ' + mcpb); }
