// vizfoo · Teilprüfung Formseiten: Katalog (tools/catalog.js) und statische Seiten je Form (tools/form-pages.js)
// Aufruf: node tests/teil-formseiten.js [--edition ORDNER]   (vorher: python3 build.py)
//   - Katalog: so viele Formen wie GS.MODUL_ORDER, Name, Kurztext und Gruppe in Deutsch und Englisch
//   - drei Formen in einen Ordner unter TMPDIR: Seiten in beiden Sprachen, Übersichten, Sitemap, CSS
//   - Pflicht-Metadaten (title, description, canonical, hreflang, og:*, twitter:card, JSON-LD), lang-Attribut, eine h1
//   - kein JavaScript außer JSON-LD, keine fremden Adressen, keine absoluten Quellen für Bilder, CSS und Symbol
//   - alle relativen Links und Bilder lösen sich auf, Bilder sind echte WebP und JPEG
//   - der Knopf „Open in vizfoo“ öffnet in der App genau diese Form in der Sprache der Seite
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const NUR = ['alluvial', 'wardley', 'marey'];
const SITE = 'https://gemujekt.github.io/vizfoo/';
const ERLAUBT = /^https:\/\/(gemujekt\.github\.io\/vizfoo\/|github\.com\/gemujekt\/vizfoo(\/|$))/;
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden, info: info || '' }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const t0 = Date.now();
  console.log('vizfoo · Teilprüfung Formseiten: ' + DATEI);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-formseiten-'));
  const katDatei = path.join(tmp, 'catalog.json'), ziel = path.join(tmp, 'site');
  const lauf = (skript, args) => spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', skript), '--edition', ED].concat(args), { encoding: 'utf8', timeout: 180000 });

  /* ---------------------------------------------------------------- 1 Katalog */
  const k1 = lauf('catalog.js', ['--ziel', katDatei]);
  ok('Katalog erzeugt', k1.status === 0 && fs.existsSync(katDatei), (k1.stdout || '').trim().split('\n')[0] + (k1.status ? ' ' + String(k1.stderr).slice(0, 300) : ''));
  if (k1.status) { await ende(); return; }
  const kat = JSON.parse(fs.readFileSync(katDatei, 'utf8'));
  const b = require('./browser-de')(await chromium.launch());
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, offline: true });
  const p = await ctx.newPage(); const fehler = [];
  p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  const order = await p.evaluate(() => GS.MODUL_ORDER.slice());
  ok('Katalog hat so viele Formen wie GS.MODUL_ORDER, in derselben Reihenfolge', kat.count === order.length && kat.forms.map((f) => f.key).join() === order.join(), kat.count + ' von ' + order.length);
  const zweisprachig = kat.forms.filter((f) => !(f.name.de && f.name.en && f.kurz.de && f.kurz.en && f.group.name.de && f.group.name.en));
  const gleich = kat.forms.filter((f) => f.kurz.de === f.kurz.en);
  ok('Name, Kurztext und Gruppe in Deutsch und Englisch', !zweisprachig.length && !gleich.length, zweisprachig.concat(gleich).slice(0, 5).map((f) => f.key).join(', ') || kat.groups.length + ' Gruppen');
  const felderOhne = kat.forms.filter((f) => f.data && f.data.columns.some((c) => !c.label.de || !c.label.en));
  ok('Datenspalten mit Bezeichnung in beiden Sprachen', !felderOhne.length, kat.forms.filter((f) => f.data).length + ' Formen mit Datentabelle');

  /* ---------------------------------------------------------------- 2 Seiten */
  const f1 = lauf('form-pages.js', ['--katalog', katDatei, '--ziel', ziel, '--nur', NUR.join(','), '--app']);
  ok('Formseiten erzeugt', f1.status === 0, (f1.stdout || '').trim().split('\n').pop() + (f1.status ? ' ' + String(f1.stderr).slice(0, 300) : ''));
  const seiten = [];
  NUR.forEach((k) => { seiten.push(['en', 'forms/' + k + '/index.html', k], ['de', 'de/forms/' + k + '/index.html', k]); });
  seiten.push(['en', 'forms/index.html', ''], ['de', 'de/forms/index.html', '']);
  const fehlt = seiten.filter((s) => !fs.existsSync(path.join(ziel, s[1]))).concat(['sitemap.xml', 'forms/forms.css', 'forms/favicon.svg'].filter((d) => !fs.existsSync(path.join(ziel, d))));
  ok('Seiten in beiden Sprachen, Übersichten, Sitemap und CSS vorhanden', !fehlt.length, fehlt.join(', ') || seiten.length + ' Seiten');
  if (fehlt.length) { await b.close(); await ende(); return; }

  /* ---------------------------------------------------------------- 3 Metadaten, Skripte, Adressen */
  const meta = [], skripte = [], fremd = [], absolutQuelle = [], ldFehler = [];
  const attr = (html, re) => { const m = re.exec(html); return m ? m[1] : ''; };
  for (const [lang, datei, key] of seiten) {
    const html = fs.readFileSync(path.join(ziel, datei), 'utf8');
    const url = SITE + datei.replace(/index\.html$/, '');
    const pf = [
      ['lang', new RegExp('<html lang="' + lang + '">').test(html)],
      ['title', /<title>[^<]{10,}<\/title>/.test(html) && (!key || /vizfoo<\/title>/.test(html))],
      ['description', /<meta name="description" content="[^"]{50,}">/.test(html)],
      ['canonical', attr(html, /<link rel="canonical" href="([^"]+)">/) === url],
      ['hreflang', ['en', 'de', 'x-default'].every((l) => new RegExp('<link rel="alternate" hreflang="' + l + '" href="https://gemujekt\\.github\\.io/vizfoo/').test(html))],
      ['og:title', /<meta property="og:title" content="[^"]+">/.test(html)],
      ['og:description', /<meta property="og:description" content="[^"]+">/.test(html)],
      ['og:image', /<meta property="og:image" content="https:\/\/gemujekt\.github\.io\/vizfoo\/[^"]+\.jpg">/.test(html)],
      ['twitter:card', /<meta name="twitter:card" content="summary_large_image">/.test(html)],
      ['h1', (html.match(/<h1[ >]/g) || []).length === 1],
      ['Knopf', !key || html.includes('href="' + (lang === 'de' ? '../../../' : '../../') + '?lang=' + lang + '#module=' + key + '"')]
    ].filter((x) => !x[1]).map((x) => x[0]);
    if (pf.length) meta.push(datei + ': ' + pf.join(', '));
    const tags = html.match(/<script\b[^>]*>/gi) || [];
    if (tags.length !== 1 || tags[0] !== '<script type="application/ld+json">') skripte.push(datei + ': ' + tags.join(' '));
    const ldText = attr(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    try { const ld = JSON.parse(ldText); if (ld['@type'] !== 'SoftwareApplication' || !ld.offers || ld.offers.price !== '0') ldFehler.push(datei + ': Inhalt'); } catch (e) { ldFehler.push(datei + ': ' + e.message); }
    const ohneLd = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script\s*>/i, '');
    (ohneLd.match(/https?:\/\/[^"'<>\s)]+/g) || []).filter((u) => !ERLAUBT.test(u)).forEach((u) => fremd.push(datei + ': ' + u));
    /* Ressourcen, die der Browser lädt, müssen relativ sein */
    (ohneLd.match(/<(?:img|source|script|iframe|video|audio)\b[^>]*\bsrc="([^"]+)"/g) || []).concat(ohneLd.match(/<link\b[^>]*rel="(?:stylesheet|icon|preload|manifest)"[^>]*>/g) || [])
      .filter((t) => /(?:src|href)="(?:https?:)?\/\//.test(t)).forEach((t) => absolutQuelle.push(datei + ': ' + t.slice(0, 80)));
  }
  ok('Pflicht-Metadaten auf allen Seiten', !meta.length, meta.slice(0, 3).join(' | ') || 'title, description, canonical, hreflang, og:*, twitter:card, lang, h1, Knopf');
  ok('Kein JavaScript außer JSON-LD', !skripte.length, skripte.slice(0, 2).join(' | '));
  ok('JSON-LD gültig (SoftwareApplication, kostenlos)', !ldFehler.length, ldFehler.slice(0, 2).join(' | '));
  ok('Keine fremden Adressen (nur gemujekt.github.io und github.com)', !fremd.length, fremd.slice(0, 3).join(' | '));
  ok('Bilder, CSS und Symbol werden nur relativ geladen', !absolutQuelle.length, absolutQuelle.slice(0, 3).join(' | '));
  const css = fs.readFileSync(path.join(ziel, 'forms', 'forms.css'), 'utf8');
  ok('CSS ohne externe Ressourcen und ohne Balken am linken Rand', !/url\(|@import|https?:/.test(css) && !/border-left\s*:/.test(css), css.length + ' Zeichen');

  /* ---------------------------------------------------------------- 4 Relative Links und Bilder */
  const kaputt = [], bilder = new Set();
  for (const [, datei] of seiten) {
    const html = fs.readFileSync(path.join(ziel, datei), 'utf8').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script\s*>/i, '');
    const refs = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|mailto:|#)/.test(u));
    for (const u of refs) {
      const roh = u.replace(/[?#].*$/, '');
      let ziel2 = path.resolve(path.dirname(path.join(ziel, datei)), roh || '.');
      if (!roh || roh.endsWith('/') || (fs.existsSync(ziel2) && fs.statSync(ziel2).isDirectory())) ziel2 = path.join(ziel2, 'index.html');
      if (!ziel2.startsWith(ziel + path.sep) || !fs.existsSync(ziel2)) kaputt.push(datei + ' -> ' + u);
      if (/\.(webp|jpg)$/.test(roh)) bilder.add(ziel2);
    }
    const anker = [...html.matchAll(/href="(?:\.\.\/)?#([\w-]+)"/g)].map((m) => m[1]);
    if (anker.length) {
      const ue = fs.readFileSync(path.join(ziel, /^(de\/)?forms\/[^/]+\/index\.html$/.test(datei) ? path.join(path.dirname(datei), '..', 'index.html') : datei), 'utf8');
      anker.filter((a) => !ue.includes('id="' + a + '"')).forEach((a) => kaputt.push(datei + ' -> #' + a));
    }
  }
  ok('Alle relativen Links und Bilder lösen sich auf', !kaputt.length, kaputt.slice(0, 4).join(' | ') || bilder.size + ' Bilder');
  const leer = [];
  for (const l of ['forms', 'de/forms']) for (const k of NUR) for (const [n, magie] of [[k + '.webp', 'WEBP'], [k + '.jpg', 'JPEG'], [k + '-small.webp', 'WEBP']]) {
    const d = path.join(ziel, l, k, n), buf = fs.existsSync(d) ? fs.readFileSync(d) : Buffer.alloc(0);
    const echt = magie === 'WEBP' ? buf.slice(8, 12).toString('latin1') === 'WEBP' : buf[0] === 0xFF && buf[1] === 0xD8;
    if (buf.length < 4000 || !echt) leer.push(l + '/' + k + '/' + n + ' ' + buf.length + ' B');
  }
  ok('Bilder vorhanden und nicht leer (WebP und JPEG je Sprache)', !leer.length, leer.slice(0, 3).join(' | ') || NUR.length * 6 + ' Bilder');
  const sitemap = fs.readFileSync(path.join(ziel, 'sitemap.xml'), 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const sollLocs = seiten.map((s) => SITE + s[1].replace(/index\.html$/, ''));
  ok('Sitemap nennt alle Seiten mit Sprachfassungen', sollLocs.every((u) => locs.includes(u)) && /xhtml:link rel="alternate" hreflang="de"/.test(sitemap), locs.length + ' Adressen');

  /* ---------------------------------------------------------------- 5 Knopf öffnet die Form in der App */
  const offen = [];
  for (const k of NUR) for (const lang of ['en', 'de']) {
    const q = await ctx.newPage(); q.on('pageerror', (e) => fehler.push(e.message));
    await q.goto('file://' + path.join(ziel, 'index.html') + '?lang=' + lang + '#module=' + k); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
    const r = await q.evaluate(() => ({ modul: (GS.App.g() || {}).modul, sprache: GS.sprache, hash: location.hash }));
    if (r.modul !== k || r.sprache !== lang || r.hash) offen.push(k + '/' + lang + ': ' + JSON.stringify(r));
    await q.close();
  }
  ok('#module=<key> öffnet in der App genau diese Form in der Sprache der Seite', !offen.length, offen.join(' | ') || NUR.length * 2 + ' Aufrufe');
  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  await ende();

  async function ende() {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* Aufräumen ist nicht wesentlich */ }
    const n = erg.filter((e) => !e.ok).length;
    console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
    process.exit(n ? 1 : 0);
  }
})().catch((e) => { console.error(e); process.exit(2); });
