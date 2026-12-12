// vizfoo · Teilprüfung npm-Paket und MCP Bundle des MCP-Servers
// Aufruf: node tests/teil-mcp-paket.js [--edition ORDNER]   (vorher: python3 build.py)
//   - npm run mcp:pack baut vizfoo-mcp-<version>.tgz und vizfoo-mcp-<version>.mcpb im Temp-Ordner, zweimal mit gleichem Ergebnis
//   - das Paket enthält genau die erlaubten Dateien, keine Abhängigkeiten und keine Installationsskripte
//   - die Versionen von source/package.json, mcp/package.json, mcp/server.json, mcp/manifest.json und mcp/werkzeuge.json stimmen überein
//   - der Server startet aus dem entpackten Paket (wie nach npx -y vizfoo-mcp) ohne Pfadangabe und findet die mitgelieferte App:
//     Anmeldung (serverInfo vizfoo), 14 Werkzeuge, die Seite wird ausgeliefert; ebenso aus dem entpackten Bundle
//   - npx --offline mit der .tgz-Datei, wenn npx vorhanden ist (sonst übersprungen)
// Ohne Netz, ohne Browser.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib'), http = require('http'), net = require('net'), { spawn, spawnSync } = require('child_process');
const ARGV = process.argv.slice(2);
const WURZEL = path.join(__dirname, '..', '..'), MCP = path.join(WURZEL, 'mcp');
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(WURZEL, 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden, info: info || '' }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
const lesen = (d) => JSON.parse(fs.readFileSync(d, 'utf8'));
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-mcp-paket-')));
const echt = (d) => { try { return fs.realpathSync(d); } catch (e) { return path.resolve(d); } };

/* tar aus npm pack lesen (ustar, nur reguläre Dateien) */
const tarLesen = (tgz) => {
  const b = zlib.gunzipSync(fs.readFileSync(tgz)), aus = {};
  for (let i = 0; i + 512 <= b.length;) {
    const kopf = b.subarray(i, i + 512); if (kopf.every((x) => x === 0)) break;
    const str = (a, n) => kopf.subarray(a, a + n).toString('utf8').replace(/\0.*$/s, '');
    const name = (str(345, 155) ? str(345, 155) + '/' : '') + str(0, 100), groesse = parseInt(str(124, 12).trim() || '0', 8), typ = str(156, 1);
    if (typ === '0' || typ === '') aus[name] = { daten: b.subarray(i + 512, i + 512 + groesse), modus: parseInt(str(100, 8).trim() || '0', 8) };
    i += 512 + Math.ceil(groesse / 512) * 512;
  }
  return aus;
};
/* ZIP lesen (zentrales Verzeichnis, gespeichert oder Deflate) */
const zipLesen = (datei) => {
  const b = fs.readFileSync(datei), e = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])), aus = {};
  let p = b.readUInt32LE(e + 16);
  for (let n = b.readUInt16LE(e + 10); n > 0; n--) {
    const methode = b.readUInt16LE(p + 10), roh = b.readUInt32LE(p + 20), nl = b.readUInt16LE(p + 28), xl = b.readUInt16LE(p + 30), kl = b.readUInt16LE(p + 32), off = b.readUInt32LE(p + 42);
    const name = b.subarray(p + 46, p + 46 + nl).toString('utf8'), start = off + 30 + b.readUInt16LE(off + 26) + b.readUInt16LE(off + 28), d = b.subarray(start, start + roh);
    aus[name] = methode === 8 ? zlib.inflateRawSync(d) : Buffer.from(d);
    p += 46 + nl + xl + kl;
  }
  return aus;
};
const auspacken = (dateien, ziel, abschneiden) => {
  for (const [n, f] of Object.entries(dateien)) {
    const d = path.join(ziel, abschneiden ? n.replace(/^package\//, '') : n);
    fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, f.daten || f);
  }
};
const freierPort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const holen = (url) => new Promise((resolve) => { http.get(url, (res) => { let t = ''; res.setEncoding('utf8'); res.on('data', (c) => { t += c; }); res.on('end', () => resolve({ status: res.statusCode, text: t })); }).on('error', (e) => resolve({ status: 0, text: e.message })); });

/* Server starten, anmelden, Werkzeuge holen, Seite abrufen */
const serverPruefen = async (befehl, args) => {
  const ordner = path.join(TMP, 'export'), port = await freierPort();
  const srv = spawn(befehl, args.concat(['--port', String(port), '--ordner', ordner, '--kein-browser']), { stdio: ['pipe', 'pipe', 'pipe'], env: Object.assign({}, process.env, { VIZFOO_APP: '', npm_config_cache: path.join(TMP, 'npm-cache'), npm_config_update_notifier: 'false' }) });
  let puffer = '', fehler = ''; const warter = new Map();
  srv.stdout.on('data', (c) => { puffer += c; let i; while ((i = puffer.indexOf('\n')) >= 0) { const z = puffer.slice(0, i); puffer = puffer.slice(i + 1); try { const m = JSON.parse(z); if (warter.has(m.id)) { warter.get(m.id)(m); warter.delete(m.id); } } catch (e) { /* keine JSON-Zeile */ } } });
  srv.stderr.on('data', (c) => { fehler += c; });
  let lfd = 0; const rpc = (method, params) => new Promise((resolve, reject) => { const id = ++lfd; warter.set(id, resolve); srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); setTimeout(() => { if (warter.has(id)) { warter.delete(id); reject(new Error('Zeitüberschreitung ' + method + ' ' + fehler.slice(0, 300))); } }, 20000); });
  try {
    const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    srv.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const liste = await rpc('tools/list', {});
    const echt = (/127\.0\.0\.1:(\d+)/.exec(init.result.instructions) || [])[1] || port;
    const seite = await holen('http://127.0.0.1:' + echt + '/');
    const app = (/Datei: (.+?) · Exporte/.exec(fehler) || [])[1] || '';
    return { name: init.result.serverInfo.name, version: init.result.serverInfo.version, n: liste.result.tools.length, seite: seite.status === 200 && /<meta name="vizfoo-bruecke"/.test(seite.text), app };
  } finally { srv.stdin.end(); srv.kill(); }
};

(async () => {
  const t0 = Date.now();
  /* ---------------------------------------------------------------- packen, zweimal */
  const packen = (ziel) => {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'mcp-paket.js'), '--app', DATEI, '--out', ziel, '--json'], { encoding: 'utf8', timeout: 120000 });
    if (r.status !== 0) throw new Error('mcp:pack: ' + (r.stderr || r.stdout));
    return JSON.parse(r.stdout.trim().split('\n').pop());
  };
  const a = packen(path.join(TMP, 'a')), b = packen(path.join(TMP, 'b'));
  const V = lesen(path.join(WURZEL, 'source', 'package.json')).version;
  ok('Packen: npm-Paket und Bundle, reproduzierbar', path.basename(a.tgz) === 'vizfoo-mcp-' + V + '.tgz' && path.basename(a.mcpb) === 'vizfoo-mcp-' + V + '.mcpb' && JSON.stringify(a.sha256) === JSON.stringify(b.sha256),
    Object.entries(a.sha256).map(([n, h]) => n + ' ' + h.slice(0, 12)).join(', '));

  /* ---------------------------------------------------------------- Inhalt des npm-Pakets */
  const tar = tarLesen(a.tgz), namen = Object.keys(tar).sort();
  const soll = ['package/LICENSE', 'package/README.md', 'package/package.json', 'package/vizfoo-mcp.js', 'package/vizfoo.html', 'package/werkzeuge.json'];
  ok('npm-Paket enthält genau die erlaubten Dateien', JSON.stringify(namen) === JSON.stringify(soll), namen.join(', '));
  const pj = JSON.parse(tar['package/package.json'].daten.toString('utf8'));
  const skripte = Object.keys(pj.scripts || {}), abh = ['dependencies', 'optionalDependencies', 'peerDependencies', 'bundleDependencies', 'bundledDependencies'].filter((k) => pj[k] && Object.keys(pj[k]).length);
  ok('npm-Paket ohne Abhängigkeiten und ohne Installationsskripte', !abh.length && !skripte.length && !pj.gypfile, abh.concat(skripte).join(', ') || 'keine');
  const server = lesen(path.join(MCP, 'server.json'));
  ok('package.json: Name, Befehl, Node-Version, mcpName passend zu server.json', pj.name === 'vizfoo-mcp' && pj.bin && pj.bin['vizfoo-mcp'] === 'vizfoo-mcp.js' && /^>=\s*18/.test((pj.engines || {}).node || '') && pj.mcpName === server.name && pj.license === 'MIT' && /^#!\/usr\/bin\/env node/.test(tar['package/vizfoo-mcp.js'].daten.toString('utf8')),
    pj.mcpName + ', bin ' + JSON.stringify(pj.bin));
  ok('npm-Paket: mitgelieferte App ist die gebaute Datei', Buffer.compare(tar['package/vizfoo.html'].daten, fs.readFileSync(DATEI)) === 0, Math.round(tar['package/vizfoo.html'].daten.length / 1024) + ' KB');

  /* ---------------------------------------------------------------- Bundle */
  const zip = zipLesen(a.mcpb), znamen = Object.keys(zip).sort();
  const zsoll = ['LICENSE', 'README.md', 'icon.png', 'manifest.json', 'server/vizfoo-mcp.js', 'server/vizfoo.html', 'server/werkzeuge.json'];
  const man = JSON.parse(zip['manifest.json'].toString('utf8')), wz = lesen(path.join(MCP, 'werkzeuge.json'));
  const mOk = JSON.stringify(znamen) === JSON.stringify(zsoll) && man.manifest_version === '0.3' && man.name === 'vizfoo' && man.server && man.server.type === 'node' && zip[man.server.entry_point] &&
    man.server.mcp_config.command === 'node' && man.server.mcp_config.args[0] === '${__dirname}/' + man.server.entry_point && man.author && man.author.name && man.description &&
    JSON.stringify((man.tools || []).map((t) => t.name)) === JSON.stringify(wz.werkzeuge.map((w) => w.name)) && zip[man.icon];
  ok('Bundle: Dateien und Manifest (Version 0.3, Node, Werkzeuge wie werkzeuge.json)', mOk, mOk ? znamen.length + ' Dateien, ' + man.tools.length + ' Werkzeuge' : JSON.stringify([znamen, man.server, (man.tools || []).length]).slice(0, 300));

  /* ---------------------------------------------------------------- Versionen */
  const mpj = lesen(path.join(MCP, 'package.json')), npmPaket = (server.packages || []).find((p) => p.registryType === 'npm') || {};
  const vs = { source: V, 'mcp/package.json': mpj.version, 'Paket package.json': pj.version, 'server.json': server.version, 'server.json npm': npmPaket.version, 'manifest.json': man.version, 'werkzeuge.json': wz.version };
  const vOk = Object.values(vs).every((v) => v === V) && npmPaket.identifier === pj.name && npmPaket.transport && npmPaket.transport.type === 'stdio';
  ok('Versionen stimmen überein (source, mcp/package.json, server.json, manifest.json, werkzeuge.json)', vOk, vOk ? V : JSON.stringify(vs));

  /* ---------------------------------------------------------------- Server aus dem entpackten Paket, wie nach npx */
  const inst = path.join(TMP, 'inst', 'node_modules', 'vizfoo-mcp'); auspacken(tar, inst, true);
  try {
    const s = await serverPruefen(process.execPath, [path.join(inst, 'vizfoo-mcp.js')]);
    const sOk = s.name === 'vizfoo' && s.version === V && s.n === 14 && s.seite && echt(s.app) === path.join(inst, 'vizfoo.html');
    ok('Server startet aus dem entpackten Paket und findet die mitgelieferte App', sOk, sOk ? s.n + ' Werkzeuge, Version ' + s.version : JSON.stringify(s));
  } catch (e) { ok('Server startet aus dem entpackten Paket und findet die mitgelieferte App', false, e.message.slice(0, 300)); }
  const ver = spawnSync(process.execPath, [path.join(inst, 'vizfoo-mcp.js'), '--version'], { encoding: 'utf8', timeout: 10000 }), hilfe = spawnSync(process.execPath, [path.join(inst, 'vizfoo-mcp.js'), '--help'], { encoding: 'utf8', timeout: 10000 });
  ok('--version und --help', ver.stdout.trim() === V && /npx -y vizfoo-mcp/.test(hilfe.stdout) && ver.status === 0 && hilfe.status === 0, ver.stdout.trim());

  /* ---------------------------------------------------------------- Server aus dem entpackten Bundle */
  const bund = path.join(TMP, 'bundle'); auspacken(zip, bund, false);
  try {
    const s = await serverPruefen(process.execPath, [man.server.mcp_config.args[0].replace('${__dirname}', bund)]);
    const sOk = s.name === 'vizfoo' && s.n === 14 && s.seite && echt(s.app) === path.join(bund, 'server', 'vizfoo.html');
    ok('Server startet aus dem entpackten Bundle', sOk, sOk ? s.n + ' Werkzeuge' : JSON.stringify(s));
  } catch (e) { ok('Server startet aus dem entpackten Bundle', false, e.message.slice(0, 300)); }

  /* ---------------------------------------------------------------- npx mit der .tgz-Datei, ohne Netz */
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  if (spawnSync(npx, ['--version'], { encoding: 'utf8', shell: process.platform === 'win32' }).status !== 0) ok('npx --offline mit der .tgz-Datei', true, 'übersprungen: kein npx');
  else {
    try {
      const s = await serverPruefen(npx, ['--yes', '--offline', '--package', a.tgz, 'vizfoo-mcp']);
      const sOk = s.name === 'vizfoo' && s.n === 14 && s.seite && /node_modules[\\/]vizfoo-mcp[\\/]vizfoo\.html$/.test(s.app);
      ok('npx --offline mit der .tgz-Datei', sOk, sOk ? 'App aus ' + path.basename(path.dirname(path.dirname(path.dirname(s.app)))) : JSON.stringify(s));
    } catch (e) { ok('npx --offline mit der .tgz-Datei', false, e.message.slice(0, 300)); }
  }

  fs.rmSync(TMP, { recursive: true, force: true });
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
