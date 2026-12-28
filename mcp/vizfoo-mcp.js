#!/usr/bin/env node
/* vizfoo · lokaler MCP-Server (Model Context Protocol, stdio)
   Verbindet eine KI-Anwendung (Claude, Cursor, VS Code, Codex …) mit dem Studio im Browser des Anwenders.

   Aufbau: Die KI-Anwendung startet diesen Server und spricht mit ihm über stdin/stdout (JSON-RPC, eine Nachricht je Zeile).
   Der Server liefert die Anwendungsdatei über http://127.0.0.1:<port>/ aus; die Seite holt Aufrufe über eine Langabfrage ab,
   führt sie im Studio aus (source/src/41-ki.js) und sendet das Ergebnis zurück. Alle Arbeit geschieht sichtbar im Browser,
   der Anwender kann jederzeit eingreifen und jeden Schritt rückgängig machen.

   Ohne Abhängigkeiten, Node.js ab Version 18.

   Aufruf:  node vizfoo-mcp.js [--app <datei.html>] [--port 4747] [--ordner <exportordner>] [--kein-browser] [--help] [--version]
            als npm-Paket: npx -y vizfoo-mcp [Optionen]
     --app          Anwendungsdatei (Standard: dist/vizfoo.html neben diesem Ordner, sonst vizfoo.html daneben; im npm-Paket die
                    mitgelieferte vizfoo.html); auch VIZFOO_APP
     --port         bevorzugter Port; ist er belegt, wird einer der nächsten 20 oder ein beliebiger freier genommen; auch VIZFOO_PORT
     --ordner       Ordner für exportierte Dateien (Standard: ~/vizfoo-Export); auch VIZFOO_EXPORT
     --kein-browser den Browser nicht selbst öffnen, nur die Adresse nennen

   Die Adresse des Studios steht in der Anmeldung (instructions) und im ersten Ergebnis; weicht der Stand der geöffneten Seite
   von dem der Werkzeugliste ab, steht das in jedem Ergebnis.

   Sicherheit: Der Server lauscht nur auf 127.0.0.1, prüft Host und Origin jeder Anfrage (Schutz vor fremden Webseiten und
   DNS-Rebinding), nimmt Aufrufe nur von der eigenen Seite an und schreibt Dateien nur in den Exportordner. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { spawn } = require('child_process');

const argv = process.argv.slice(2);
const opt = (n, env, std) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] ? argv[i + 1] : process.env[env] || std; };
/* „~“ am Anfang eines Pfads: Die KI-Anwendung startet den Server ohne Shell, die es sonst auflöst */
const heim = (p) => String(p).replace(/^~(?=$|[\\/])/, () => os.homedir());
const log = (...a) => process.stderr.write('[vizfoo-mcp] ' + a.join(' ') + '\n');

const APP = (() => {
  const w = heim(opt('--app', 'VIZFOO_APP', ''));
  /* als npm-Paket installiert (npx -y vizfoo-mcp): zuerst die mitgelieferte Datei, nie eine fremde aus node_modules/dist */
  const paket = __dirname.split(path.sep).includes('node_modules');
  const kandidaten = w ? [path.resolve(w)] : paket ? [path.join(__dirname, 'vizfoo.html')] : [path.join(__dirname, '..', 'dist', 'vizfoo.html'), path.join(__dirname, 'vizfoo.html'), path.join(__dirname, '..', 'vizfoo.html')];
  return kandidaten.find((p) => fs.existsSync(p)) || kandidaten[0];
})();
const PORT0 = +opt('--port', 'VIZFOO_PORT', 4747) || 4747;
const ORDNER = path.resolve(heim(opt('--ordner', 'VIZFOO_EXPORT', path.join(os.homedir(), 'vizfoo-Export'))));
const BROWSER = !argv.includes('--kein-browser');
const WERKZEUGE = JSON.parse(fs.readFileSync(path.join(__dirname, 'werkzeuge.json'), 'utf8'));
const VERSION = WERKZEUGE.version || '0';
/* WARTEN_NEU: so lange darf ein geschlossenes Fenster neu laden, bevor der Server den Browser wieder öffnet; WARTEN_ZU: Wartezeit auf ein
   geschlossenes Fenster, wenn der Server keinen Browser öffnen darf; WARTEN_HOLEN: So schnell holt eine offene Seite einen Auftrag ab */
const WARTEN_SEITE = 45000, WARTEN_AUFRUF = 180000, ABFRAGE = 25000, WARTEN_NEU = 3000, WARTEN_ZU = 8000, WARTEN_HOLEN = 10000;
const MAX_SENDUNG = 96 * 1024 * 1024;   /* größte Sendung der Seite; die Seite prüft vorher (41-ki.js, KI.bruecke.grenze) */

let port = PORT0, schluessel = '';
const adresse = () => 'http://127.0.0.1:' + port + '/';

/* ---------------------------------------------------------------- Brücke zur Seite */
const B = { seite: null, zuletzt: 0, wartend: null, schlange: [], offen: new Map(), lfd: 0, info: null, geoeffnet: 0, getrennt: 0, aufVerbindung: [], abgeloest: new Set(), stand: '', mitgegeben: false };
/* Stand des Projekts, wie ihn das verbundene Fenster meldet (cfg, projekt, ansicht): Ein neu geöffnetes oder neu geladenes Fenster
   bekommt ihn mit der Seite und zeigt dieselbe Arbeit. Er liegt nur im Speicher dieses Servers. */
const standMerken = (s) => {
  if (typeof s !== 'string' || !s) return false;
  try { const o = JSON.parse(s); if (!o || !o.projekt || !Array.isArray(o.projekt.grafiken) || !o.projekt.grafiken.length) return false; } catch (e) { return false; }
  B.stand = s; return true;
};
const verbunden = () => B.seite && !B.getrennt && Date.now() - B.zuletzt < ABFRAGE + 15000;
/* Die Seite ist weg (Fenster geschlossen, neu geladen, abgestürzt): nicht bis zum Ende der Wartezeit an ihr hängen bleiben. Ein Auftrag,
   den sie schon hatte, bekommt gleich Antwort, denn sein Ergebnis kommt nicht mehr. Aufträge in der Schlange gehen an das nächste
   Fenster. */
const trennen = (grund) => {
  if (B.getrennt) return;
  B.getrennt = Date.now(); B.geoeffnet = 0; log('Seite getrennt:', grund);
  const wartet = new Set(B.schlange.map((a) => a.id));
  B.offen.forEach((o, id) => { if (wartet.has(id)) return; clearTimeout(o.zeit); B.offen.delete(id); o.resolve({ fehler: 'The studio tab was closed or reloaded while this call was running, so its result is lost. The change may or may not have been made: check with vizfoo_projekt before you repeat it. The next call opens the studio again with the last reported state of the project.' }); });
  if (B.schlange.length) seiteHolen().catch((e) => B.schlange.splice(0).forEach((a) => { const o = B.offen.get(a.id); if (o) { clearTimeout(o.zeit); B.offen.delete(a.id); o.resolve({ fehler: e.message }); } }));
};
/* einer Seite den nächsten Auftrag geben; ohne Auftrag bleibt die Abfrage bis zu 25 s offen */
const zustellen = () => {
  if (!B.wartend || !B.schlange.length) return;
  const a = B.schlange.shift(), w = B.wartend; B.wartend = null; clearTimeout(w.zeit);
  json(w.res, 200, { id: a.id, werkzeug: a.werkzeug, argumente: a.argumente });
};
const json = (res, status, o) => { const t = o == null ? '' : JSON.stringify(o); res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(t); };

const aufruf = async (werkzeug, argumente) => {
  if (B.ohnePort) throw new Error(B.ohnePort);
  if (!verbunden()) await seiteHolen();
  return new Promise((resolve) => {
    const id = ++B.lfd, zeit = setTimeout(() => { B.offen.delete(id); B.schlange = B.schlange.filter((x) => x.id !== id); resolve({ fehler: 'The studio did not answer within ' + WARTEN_AUFRUF / 1000 + ' s. Is the browser tab at ' + adresse() + ' still open?' }); }, WARTEN_AUFRUF);
    B.offen.set(id, { resolve, zeit });
    B.schlange.push({ id, werkzeug, argumente });
    zustellen();
    /* Holt niemand den Auftrag ab, obwohl die Seite nichts anderes zu tun hat, ist sie nicht mehr da (etwa abgestürzt) */
    setTimeout(() => { if (B.schlange.some((x) => x.id === id) && B.offen.size === B.schlange.length) trennen('holt keine Aufträge mehr ab'); }, WARTEN_HOLEN).unref();
  });
};
/* Wo das Studio läuft und welchen Stand es hat: Die KI-Anwendung erfährt es mit dem ersten Ergebnis, nach einem Wechsel des
   Fensters und solange die Seite einen anderen Stand hat als die Werkzeugliste. Ohne diese Angabe kann sie dem Anwender nicht
   sagen, in welchem Fenster die Arbeit erscheint (eine direkt geöffnete Datei oder ein anderer Port zeigt sie nicht). */
const S = { seite: null };
const studioHinweis = () => {
  const i = B.info || {}, t = [], stand = [i.produkt, i.version].filter(Boolean).join(' ');
  if (B.seite && S.seite !== B.seite) {
    t.push((S.seite ? 'Another browser tab took over the connection' + (B.mitgegeben ? ' and shows the same project (the server handed it over)' : '') + '. Studio: ' : 'Studio: ') + adresse() + (stand ? ' (' + stand + (i.titel ? ', project "' + i.titel + '"' : '') + ')' : '') + '. The work appears only in the browser tab at this address, not in other copies of the application (a file opened directly, another port). Tell the user this address.'
      + (S.seite || !BROWSER ? '' : B.selbstGeoeffnet ? ' The server opened it in the default browser.' : ' A tab that was already open answered, so no window came to the front.'));
    S.seite = B.seite;
  }
  if (i.version && i.version !== VERSION) t.push('Version mismatch: the studio page runs ' + i.version + ', these tools describe ' + VERSION + '. Tools, modules or arguments may be missing or ignored. If the tab was opened before an update, ask the user to reload it (export the open project as json first, a reload discards it). Otherwise the application file is outdated: ' + APP + ' (replace it with the build that belongs to these tools or start the server with --app).');
  return t.join(' ');
};
/* Browser öffnen (einmal je 60 s) und auf die Verbindung der Seite warten */
const seiteHolen = () => new Promise((resolve, reject) => {
  const oeffnen = () => { if (BROWSER && !verbunden() && Date.now() - B.geoeffnet > 60000) { B.geoeffnet = Date.now(); browserOeffnen(adresse()); } };
  /* eben getrennt: Vielleicht lädt der Anwender die Seite nur neu */
  const rest = B.getrennt ? B.getrennt + WARTEN_NEU - Date.now() : 0;
  if (rest > 0) setTimeout(oeffnen, rest); else oeffnen();
  const zeit = setTimeout(() => { B.aufVerbindung = B.aufVerbindung.filter((f) => f !== fertig); reject(new Error((B.getrennt ? 'The studio tab was closed.' : 'The studio is not open in a browser.') + ' Ask the user to open ' + adresse() + ' and keep the tab open, then try again.' + (B.getrennt && B.stand ? ' The project is still there: the server hands its last reported state to the new tab.' : ''))); }, !BROWSER && B.getrennt ? WARTEN_ZU : WARTEN_SEITE);
  const fertig = () => { clearTimeout(zeit); resolve(); };
  B.aufVerbindung.push(fertig);
});
const browserOeffnen = (url) => {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  try { const k = spawn(cmd, args, { stdio: 'ignore', detached: true }); k.on('error', (e) => log('Browser konnte nicht geöffnet werden:', e.message)); k.unref(); } catch (e) { log('Browser konnte nicht geöffnet werden:', e.message); }
};

/* ---------------------------------------------------------------- HTTP: Anwendungsdatei und Brücke */
/* Die ausgelieferte Seite bekommt den Pfad der Brücke als Meta-Element und darf nur mit diesem Server sprechen (connect-src 'self');
   die Skripte bleiben unverändert, ihre Prüfsummen in der Sicherheitsrichtlinie gelten weiter. */
const seiteHtml = () => {
  let h = fs.readFileSync(APP, 'utf8');
  if (!/<meta http-equiv="Content-Security-Policy"/.test(h) || h.indexOf('connect-src data: blob:') < 0) throw new Error('Unexpected application file (no vizfoo content security policy): ' + APP);
  h = h.replace('connect-src data: blob:', "connect-src 'self' data: blob:");
  /* gemerkter Stand an die Stelle, an der auch „Speichern“ ihn ablegt; die Seite liest ihn beim Start */
  B.mitgegeben = false;
  if (B.stand) { const z = '<script type="application/json" id="app-state"></script>'; if (h.indexOf(z) >= 0) { h = h.replace(z, () => z.slice(0, -9) + B.stand.replace(/</g, '\\u003c') + '</script>'); B.mitgegeben = true; } }
  return h.replace('<meta name="viewport"', '<meta name="vizfoo-bruecke" content="/bruecke/' + schluessel + '">\n<meta name="viewport"');
};
const lies = (req, max) => new Promise((resolve, reject) => {
  const teile = []; let n = 0;
  /* zu groß: den Rest verwerfen, aber zu Ende lesen, sonst sähe die Seite nur eine abgebrochene Verbindung statt der Antwort 413 */
  req.on('data', (c) => { n += c.length; if (n > max) teile.length = 0; else teile.push(c); });
  req.on('end', () => (n > max ? reject(Object.assign(new Error('Sendung zu groß: ' + n + ' Byte'), { status: 413 })) : resolve(Buffer.concat(teile).toString('utf8')))); req.on('error', reject);
});
const server = http.createServer(async (req, res) => {
  try {
    const host = String(req.headers.host || ''), erlaubt = ['127.0.0.1:' + port, 'localhost:' + port];
    if (!erlaubt.includes(host)) { res.writeHead(403); return res.end('Forbidden'); }
    const origin = req.headers.origin;
    if (origin && !erlaubt.some((h) => origin === 'http://' + h)) { res.writeHead(403); return res.end('Forbidden'); }
    const url = req.url.split('?')[0];
    if (req.method === 'GET' && (url === '/' || url === '/index.html')) {
      const h = seiteHtml();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin' });
      return res.end(h);
    }
    if (req.method === 'POST' && url === '/bruecke/' + schluessel + '/abholen') {
      const body = JSON.parse((await lies(req, MAX_SENDUNG)) || '{}');
      const seite = String(body.seite || '').slice(0, 40); if (!seite) return json(res, 400, { fehler: 'seite fehlt' });
      /* die zuletzt geöffnete Seite gilt; eine ältere erfährt es mit 409 */
      if (B.abgeloest.has(seite)) return json(res, 409, { fehler: 'abgelöst' });
      if (B.seite !== seite) {
        if (B.seite) { B.abgeloest.add(B.seite); if (B.wartend) { clearTimeout(B.wartend.zeit); json(B.wartend.res, 409, { fehler: 'abgelöst' }); B.wartend = null; } }
        B.seite = seite; B.getrennt = 0; standMerken(body.stand); B.info = { produkt: body.produkt, version: body.version, titel: body.titel }; B.selbstGeoeffnet = B.geoeffnet > 0 && Date.now() - B.geoeffnet < WARTEN_SEITE + 5000;
        log('Seite verbunden:', body.produkt || '', body.version || '', '·', body.titel || '');
        /* die erste Abfrage einer Seite sofort beantworten: so zeigt sie die Verbindung gleich an */
        B.zuletzt = Date.now(); B.aufVerbindung.splice(0).forEach((f) => f());
        return json(res, 204);
      }
      B.zuletzt = Date.now(); B.getrennt = 0; B.info = { produkt: body.produkt, version: body.version, titel: body.titel }; standMerken(body.stand);
      B.aufVerbindung.splice(0).forEach((f) => f());
      if (body.antwort && body.antwort.id != null) { const o = B.offen.get(body.antwort.id); if (o) { clearTimeout(o.zeit); B.offen.delete(body.antwort.id); o.resolve(body.antwort.ergebnis || { fehler: 'Empty answer from the studio.' }); } }
      if (B.wartend) { clearTimeout(B.wartend.zeit); json(B.wartend.res, 204); }
      B.wartend = { res, zeit: setTimeout(() => { if (B.wartend && B.wartend.res === res) { B.wartend = null; B.zuletzt = Date.now(); json(res, 204); } }, ABFRAGE) };
      /* res, nicht req: „close“ der Anfrage kommt schon, wenn ihr Inhalt gelesen ist, und meldet das Schließen des Fensters nie */
      res.on('close', () => { if (B.wartend && B.wartend.res === res) { clearTimeout(B.wartend.zeit); B.wartend = null; trennen('Verbindung geschlossen'); } });
      return zustellen();
    }
    /* letzte Meldung eines Fensters, das geschlossen oder neu geladen wird */
    if (req.method === 'POST' && url === '/bruecke/' + schluessel + '/stand') {
      const body = JSON.parse((await lies(req, MAX_SENDUNG)) || '{}');
      if (String(body.seite || '') === B.seite) { standMerken(body.stand); if (body.ende) trennen('Fenster verlassen'); }
      return json(res, 204);
    }
    res.writeHead(404); res.end('Not found');
  } catch (e) { log('HTTP-Fehler:', e.message); if (!res.headersSent) res.writeHead(e.status || 500); res.end('Error'); }
});
/* Wunschport, sonst einer der nächsten 20. Offene KI-Sitzungen halten ihren Port, solange sie laufen; sind alle belegt, wählt das
   Betriebssystem einen freien (Port 0). Der Server beendet sich deshalb nicht mehr, wenn viele Sitzungen offen sind. */
const lauschen = async () => {
  const versuche = Array.from({ length: 21 }, (_, i) => PORT0 + i).filter((p) => p < 65536).concat(0);
  for (const p of versuche) {
    const e = await new Promise((fertig) => {
      const schlecht = (x) => { server.removeListener('listening', gut); fertig(x); }, gut = () => { server.removeListener('error', schlecht); fertig(null); };
      server.once('error', schlecht); server.once('listening', gut); server.listen(p, '127.0.0.1');
    });
    if (!e) { port = server.address().port; return; }
    if (p === 0 || (e.code !== 'EADDRINUSE' && e.code !== 'EACCES')) throw e;
  }
};

/* ---------------------------------------------------------------- Dateien */
const ablegen = (datei) => {
  fs.mkdirSync(ORDNER, { recursive: true });
  const roh = path.basename(String(datei.name || 'export')).replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_').replace(/^\.+/, '').slice(0, 150) || 'export';
  const ext = path.extname(roh), stamm = roh.slice(0, roh.length - ext.length);
  let ziel = path.join(ORDNER, roh);
  for (let i = 2; fs.existsSync(ziel); i++) ziel = path.join(ORDNER, stamm + ' (' + i + ')' + ext);
  if (path.dirname(ziel) !== ORDNER) throw new Error('Unzulässiger Dateiname');
  fs.writeFileSync(ziel, Buffer.from(String(datei.base64 || ''), 'base64'));
  return ziel;
};

/* ---------------------------------------------------------------- MCP über stdio */
const PROTOKOLLE = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const HINWEIS = 'vizfoo creates designed, animated graphics and slides (charts, diagrams, consulting slides) in the user\'s browser. Call vizfoo_anleitung first, then vizfoo_projekt. For a deck or a story of several slides, plan it first with vizfoo_storyline (method: vizfoo_anleitung with thema "storyline"). Create graphics with vizfoo_schreiben; a slide can combine several parts side by side (modul "folie" with teile: charts, diagrams, text blocks); look at them with vizfoo_bild, fix findings from vizfoo_pruefen, export with vizfoo_exportieren. The studio opens at a local address in the user\'s browser on the first call; every change is visible there and can be undone by the user.';
const senden = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const inhalt = (r) => {
  if (!r || typeof r !== 'object') return { content: [{ type: 'text', text: 'Empty result.' }], isError: true };
  if (r.fehler) return { content: [{ type: 'text', text: String(r.fehler) }], isError: true };
  const c = [];
  if (r.bild) c.push({ type: 'image', data: r.bild.base64, mimeType: r.bild.mime || 'image/png' });
  if (r.datei) { const ziel = ablegen(r.datei); c.push({ type: 'text', text: 'Saved: ' + ziel }); }
  if (r.daten !== undefined) c.push({ type: 'text', text: JSON.stringify(r.daten) });
  if (r.text && !r.datei) c.push({ type: 'text', text: String(r.text) });
  if (r.hinweis) c.push({ type: 'text', text: String(r.hinweis) });
  return { content: c.length ? c : [{ type: 'text', text: 'ok' }] };
};
const behandeln = async (m) => {
  const antworten = m.id !== undefined && m.id !== null;
  const ok = (result) => antworten && senden({ jsonrpc: '2.0', id: m.id, result });
  const err = (code, message) => antworten && senden({ jsonrpc: '2.0', id: m.id, error: { code, message } });
  switch (m.method) {
    case 'initialize': {
      const v = m.params && PROTOKOLLE.includes(m.params.protocolVersion) ? m.params.protocolVersion : PROTOKOLLE[0];
      return ok({ protocolVersion: v, capabilities: { tools: {} }, serverInfo: { name: 'vizfoo', title: 'vizfoo', version: VERSION }, instructions: HINWEIS + (B.ohnePort ? ' ' + B.ohnePort : ' The studio of this session is at ' + adresse() + '; tell the user this address when you start working, the work appears only there.') });
    }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: WERKZEUGE.werkzeuge.map((w) => ({ name: w.name, description: w.description, inputSchema: w.inputSchema, annotations: { readOnlyHint: !!w.readOnly, openWorldHint: false } })) });
    case 'tools/call': {
      const p = m.params || {}, w = WERKZEUGE.werkzeuge.find((x) => x.name === p.name);
      if (!w) return err(-32602, 'Unknown tool: ' + p.name);
      try { const r = inhalt(await aufruf(p.name, p.arguments || {})), h = studioHinweis(); if (h) r.content.push({ type: 'text', text: h }); return ok(r); }
      catch (e) { return ok({ content: [{ type: 'text', text: e.message }], isError: true }); }
    }
    case 'resources/list': return ok({ resources: [] });
    case 'prompts/list': return ok({ prompts: [] });
    default: if (antworten) err(-32601, 'Method not found: ' + m.method);
  }
};

const start = async () => {
  if (!fs.existsSync(APP)) { log('Anwendungsdatei nicht gefunden:', APP, '(mit --app angeben)'); process.exit(1); }
  /* Ohne Port läuft das Protokoll trotzdem: Die KI-Anwendung bekommt den Grund als Ergebnis statt einer abgebrochenen Verbindung */
  try { await lauschen(); } catch (e) { B.ohnePort = 'The local studio server could not open a port on 127.0.0.1 (' + e.message + '). Check whether a firewall or sandbox blocks local connections, or set another port with --port, then restart the server.'; log(B.ohnePort); }
  /* fester Schlüssel je Benutzer, Datei und Port: eine offene Seite verbindet sich nach einem Neustart des Servers wieder */
  schluessel = crypto.createHash('sha256').update([os.userInfo().username, os.homedir(), APP, port].join('\n')).digest('base64url').slice(0, 32);
  if (!B.ohnePort) log('Studio:', adresse(), '· Datei:', APP, '· Exporte:', ORDNER);
  let puffer = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => {
    puffer += c; let i;
    while ((i = puffer.indexOf('\n')) >= 0) {
      const zeile = puffer.slice(0, i).trim(); puffer = puffer.slice(i + 1);
      if (!zeile) continue;
      let m = null; try { m = JSON.parse(zeile); } catch (e) { senden({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); continue; }
      (Array.isArray(m) ? m : [m]).forEach((x) => { if (x && typeof x === 'object' && x.method) behandeln(x).catch((e) => log('Fehler:', e.message)); });
    }
  });
  process.stdin.on('end', () => process.exit(0));
};
/* kurze Hilfe und Version für den Aufruf von Hand (npx -y vizfoo-mcp --help); im Betrieb startet die KI-Anwendung den Server ohne diese Schalter */
const HILFE = 'vizfoo-mcp ' + VERSION + ': MCP server for vizfoo (stdio). Your AI application starts it; it serves the studio at http://127.0.0.1:' + PORT0 + '/ and opens it in your browser.\n\n'
  + 'Usage: vizfoo-mcp [--app <file.html>] [--port <n>] [--ordner <folder>] [--kein-browser]\n'
  + '  --app <file.html>  application file (VIZFOO_APP); default: the vizfoo.html that comes with the package, in a clone dist/vizfoo.html\n'
  + '  --port <n>         preferred port (VIZFOO_PORT), default 4747; if it is taken, one of the next 20 or any free port is used\n'
  + '  --ordner <folder>  folder for exported files (VIZFOO_EXPORT), default ~/vizfoo-Export\n'
  + '  --kein-browser     do not open the browser\n'
  + '  --version          print the version\n\n'
  + 'Example for Claude Code: claude mcp add vizfoo -- npx -y vizfoo-mcp\n'
  + 'Guide: https://github.com/gemujekt/vizfoo/blob/main/mcp/README.md\n';
if (require.main === module) {
  if (argv.includes('--help') || argv.includes('-h')) { process.stdout.write(HILFE); process.exit(0); }
  if (argv.includes('--version') || argv.includes('-v')) { process.stdout.write(VERSION + '\n'); process.exit(0); }
  start().catch((e) => { log(e.message); process.exit(1); });
}
module.exports = { heim, ablegen, inhalt, studioHinweis, standMerken, seiteHtml, B, S };
