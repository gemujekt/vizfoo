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
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), crypto = require('crypto'), { spawnSync } = require('child_process');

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

/* ---------------------------------------------------------------- ZIP ohne Abhängigkeiten
   Einträge in fester Reihenfolge, feste Zeit (DOS-Format, Ortszeit-unabhängig aus UTC), Rechte 0644, Deflate. */
function zip(liste, epoche) {
  const d = epoche ? new Date(epoche * 1000) : new Date(Date.UTC(1980, 0, 1));
  const zeit = (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1);
  const datum = ((Math.max(d.getUTCFullYear(), 1980) - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate();
  const teile = [], zentral = []; let pos = 0;
  for (const [name, daten] of liste) {
    const n = Buffer.from(name, 'utf8'), roh = zlib.deflateRawSync(daten, { level: 9 }), c = crc32(daten);
    const kopf = Buffer.alloc(30);
    kopf.writeUInt32LE(0x04034b50, 0); kopf.writeUInt16LE(20, 4); kopf.writeUInt16LE(0x0800, 6); kopf.writeUInt16LE(8, 8);
    kopf.writeUInt16LE(zeit, 10); kopf.writeUInt16LE(datum, 12); kopf.writeUInt32LE(c, 14); kopf.writeUInt32LE(roh.length, 18); kopf.writeUInt32LE(daten.length, 22);
    kopf.writeUInt16LE(n.length, 26); kopf.writeUInt16LE(0, 28);
    const z = Buffer.alloc(46);
    z.writeUInt32LE(0x02014b50, 0); z.writeUInt16LE(0x0314, 4); z.writeUInt16LE(20, 6); z.writeUInt16LE(0x0800, 8); z.writeUInt16LE(8, 10);
    z.writeUInt16LE(zeit, 12); z.writeUInt16LE(datum, 14); z.writeUInt32LE(c, 16); z.writeUInt32LE(roh.length, 20); z.writeUInt32LE(daten.length, 24);
    z.writeUInt16LE(n.length, 28); z.writeUInt16LE(0, 30); z.writeUInt16LE(0, 32); z.writeUInt16LE(0, 34); z.writeUInt16LE(0, 36);
    z.writeUInt32LE((0o100644 << 16) >>> 0, 38); z.writeUInt32LE(pos, 42);
    teile.push(kopf, n, roh); zentral.push(z, n); pos += kopf.length + n.length + roh.length;
  }
  const zl = zentral.reduce((s, b) => s + b.length, 0), ende = Buffer.alloc(22);
  ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(liste.length, 8); ende.writeUInt16LE(liste.length, 10); ende.writeUInt32LE(zl, 12); ende.writeUInt32LE(pos, 16);
  return Buffer.concat([...teile, ...zentral, ende]);
}
function crc32(b) {
  const t = crc32.t || (crc32.t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
