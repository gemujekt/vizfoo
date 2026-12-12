// vizfoo · Teilprüfung neue Form: Generator tools/new-form.js und Formenordner src/forms/
// Prüft: Ablehnung ungültiger Schlüssel, vergebener Schlüssel und unbekannter Gruppen; Anlegen einer Testform aus der Vorlage;
// Build mit der Form in eine Ausgabe unter TMPDIR (build.py --ausgabe); im Browser: Form in GS.MODUL_ORDER direkt vor der freien
// Szene, richtige Gruppe, Aufbau in allen Plänen auf Deutsch und Englisch ohne Fehler, Warnung und Überlauf, keine fehlende
// Übersetzung, Fundstelle in der Bibliothekssuche, Schlüssel in der p&c-Anweisung, Beispiel übersteht die Übernahme aus p&c,
// keine Prüffehler; Entfernen mit --remove (auch bei Fehlern im finally); danach bitgleiche Ausgabe wie vor dem Anlegen und
// keine Reste im Arbeitsbaum.
// Aufruf: node tests/teil-neue-form.js   (TMPDIR auf einen eigenen Ordner setzen; baut selbst, dist/ bleibt unberührt)
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), FORMS = path.join(ROOT, 'src', 'forms');
const KEY = 'testformgen', GRUPPE = 'verteilung';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-neue-form-'));
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
const lauf = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', env: process.env });
const gen = (...a) => lauf('node', ['tools/new-form.js', ...a]);
const bauen = (datei) => { const r = lauf('python3', ['build.py', '--ausgabe', datei]); if (r.status) throw new Error('Build fehlgeschlagen: ' + (r.stderr || r.stdout)); };
const sha = (datei) => crypto.createHash('sha256').update(fs.readFileSync(datei)).digest('hex');
const reste = () => (fs.existsSync(FORMS) ? fs.readdirSync(FORMS).filter((f) => f === KEY + '.js' || f.startsWith(KEY + '.')) : []);
const gitStatus = () => { const r = lauf('git', ['status', '--porcelain', '--untracked-files=all', '--', 'src', 'tools', 'tests', 'module-images']); return r.status ? null : r.stdout.trim(); };

(async () => {
  console.log('Teilprüfung neue Form: ' + KEY + ', Ausgabe in ' + TMP);
  if (reste().length) gen('--remove', KEY, '--no-build');          // Reste eines abgebrochenen Laufs
  const status0 = gitStatus();
  let b = null;
  try {
    // 1 Generator lehnt Ungültiges ab, ohne Dateien zu schreiben
    const abl = [gen('Ab'), gen('saeulen', '--no-build'), gen(KEY, '--group', 'gibtsnicht', '--no-build'), gen(KEY, '--group', 'frei', '--no-build'), gen('--remove', 'saeulen', '--no-build')];
    ok('Generator lehnt ungültige Schlüssel, vergebene Schlüssel, unbekannte Gruppen und eingebaute Module ab', abl.every((r) => r.status === 1) && !reste().length, abl.map((r) => (r.stderr || '').trim().replace(/^new:form: /, '').slice(0, 40)).join(' | '));

    // 2 Bitgleich vorher, dann Form anlegen und bauen
    const vorher = path.join(TMP, 'vorher.html'), mit = path.join(TMP, 'mit-form.html'), nachher = path.join(TMP, 'nachher.html');
    bauen(vorher);
    const r = gen(KEY, '--group', GRUPPE, '--no-build');
    ok('Testform angelegt', r.status === 0 && fs.existsSync(path.join(FORMS, KEY + '.js')) && fs.existsSync(path.join(FORMS, KEY + '.en.js')), (r.stdout || r.stderr).trim().split('\n')[0]);
    const doppelt = gen(KEY, '--group', GRUPPE, '--no-build');
    ok('Zweites Anlegen desselben Schlüssels abgelehnt', doppelt.status === 1, (doppelt.stderr || '').trim().replace(/^new:form: /, ''));
    bauen(mit);

    // 3 Im Browser
    b = require('./browser-de')(await chromium.launch());
    const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(30000);
    const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    await p.goto('file://' + mit); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
    const x = await p.evaluate(async ([K]) => {
      const o = { aufbau: [], fehlend: [] }, m = GS.MODULE[K], ord = GS.MODUL_ORDER, i = ord.indexOf(K);
      o.inOrder = i >= 0; o.vorSzene = ord[i + 1] === 'szene'; o.n = ord.length; o.gruppe = m && m.gruppe;
      if (!m) return o;
      const alt = GS.sprache;
      for (const lang of ['de', 'en']) {
        GS.spracheSetzen(lang, false); GS.inhaltFest(lang); GS.I18N.fehlend.clear(); GS.I18N._bsp = {};
        try {
          [m.name, m.kurz].forEach((s) => GS.tm(K, s));
          m.felder.forEach((d) => [d.label, d.hilfe].forEach((s) => s && GS.tm(K, s))); m.plaene.forEach((x) => GS.tm(K, x[1])); m.daten.spalten.forEach((s) => GS.tm(K, s.label));
          for (const plan of m.plaene.map((x) => x[0])) {
            const g = GS.neueGrafik(K, true); g.schrittplan = plan;
            const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p });
            const ov = sz.els.filter((e) => e.t === 'text' && e.overflow).map((e) => e.id), klein = sz.els.filter((e) => e.t === 'text' && e.size < 19.5 && !e.hit).length;
            o.aufbau.push({ lang, plan, n: sz.els.length, steps: sz.steps.length, warn: sz.warn, ov, klein, titel: g.titel });
          }
          const leer = await GS.resolve(GS.neueGrafik(K, false), { theme: GS.STANDARD, projekt: GS.App.p });
          o['leer_' + lang] = leer.warn.slice();
          if (lang === 'en') o.fehlend = GS.I18N.fehlendListe('en').filter((x) => x.key === K || x.key === '').map((x) => x.s);
          o['name_' + lang] = GS.tm(K, m.name);
          /* Übernahme aus p&c: Beispiel bleibt unverändert, ohne Korrektur */
          const bsp = GS.CP.beispiel(K, lang), r = GS.CP.grafikLesen(JSON.parse(JSON.stringify(bsp)), 0, { format: lang, sprache: lang });
          o['pc_' + lang] = !!(r && r.g) && JSON.stringify(bsp.felder || {}) === JSON.stringify(Object.keys(bsp.felder || {}).reduce((a, k) => Object.assign(a, { [k]: r.g.felder[k] }), {})) &&
            JSON.stringify(bsp.daten) === JSON.stringify({ spalten: r.g.daten.spalten.map((s) => Object.assign({}, s)), zeilen: r.g.daten.zeilen }) && !r.issues.some((i) => i.sev !== 'hinweis');
          /* Prüfung des Beispiels */
          const proj = Object.assign({}, GS.App.p, { meta: Object.assign({}, GS.App.p.meta, { sprache: lang }) });
          o['pruef_' + lang] = (await GS.Pruefung.grafik(GS.neueGrafik(K, true), 0, proj)).filter((x) => x.sev === 'fehler').map((x) => x.msg);
          o['pc_an_' + lang] = GS.CP.anweisung().includes(K);
        } finally { GS.inhaltFest(null); GS.spracheSetzen(alt, false); }
      }
      return o;
    }, [KEY]);
    ok('Form steht in GS.MODUL_ORDER direkt vor der freien Szene', x.inOrder && x.vorSzene, x.n + ' Module');
    ok('Form in der gewählten Gruppe', x.gruppe === GRUPPE, x.gruppe);
    const schlecht = x.aufbau.filter((a) => a.warn.length || a.ov.length || a.klein || !a.n || (a.plan === 'std' ? a.steps < 4 : a.steps !== 1));
    ok('Aufbau in allen Plänen, Deutsch und Englisch, ohne Warnung, Überlauf und kleine Schrift', x.aufbau.length === 4 && !schlecht.length, x.aufbau.map((a) => a.lang + '/' + a.plan + ' ' + a.n + ' Elemente, ' + a.steps + ' Schritte').join(', ') + (schlecht.length ? ' | ' + JSON.stringify(schlecht).slice(0, 300) : ''));
    ok('Englische Texte vollständig', !x.fehlend.length && x.name_en !== x.name_de && x.aufbau.some((a) => a.lang === 'en' && a.titel === 'Five of seven sites reach the target'), x.fehlend.length ? x.fehlend.slice(0, 5).join(' | ') : x.name_de + ' / ' + x.name_en);
    ok('Leere Grafik meldet „Keine Daten.“ in beiden Sprachen', (x.leer_de || []).join() === 'Keine Daten.' && (x.leer_en || []).join() === 'No data.', (x.leer_de || []).concat(x.leer_en || []).join(' / '));
    ok('Beispiel übersteht die Übernahme aus p&c unverändert', x.pc_de && x.pc_en);
    ok('Schlüssel in der p&c-Anweisung beider Sprachen', x.pc_an_de && x.pc_an_en);
    ok('Beispiel ohne Prüffehler', !x.pruef_de.length && !x.pruef_en.length, x.pruef_de.concat(x.pruef_en).slice(0, 3).join(' | '));
    /* Bibliothek: Suche nach dem Schlüssel findet die Form */
    const such = await p.evaluate(async ([K]) => {
      GS.App.galerie(); await new Promise((r) => setTimeout(r, 300));
      const inp = document.querySelector('input.gal-such'); if (!inp) return 'kein Suchfeld';
      inp.value = K; inp.oninput(); await new Promise((r) => setTimeout(r, 300));
      const k = [...document.querySelectorAll('.gkarte[data-k]')].map((e) => e.getAttribute('data-k')).join(',');
      document.querySelectorAll('.dlg-hg').forEach((x) => x.remove()); return k;
    }, [KEY]);
    ok('Bibliothekssuche findet die Form', such.includes(KEY), such.slice(0, 80));
    ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
    await b.close(); b = null;

    // 4 Entfernen, bitgleich wie vorher
    const w = gen('--remove', KEY, '--no-build');
    ok('Entfernen mit --remove', w.status === 0 && !reste().length, (w.stdout || w.stderr).trim().split('\n').join(', '));
    bauen(nachher);
    ok('Nach dem Entfernen bitgleiche Ausgabe wie vor dem Anlegen', sha(vorher) === sha(nachher), sha(nachher).slice(0, 16));
  } catch (e) {
    ok('Ablauf ohne Ausnahme', false, e.message);
  } finally {
    if (b) await b.close().catch(() => {});
    if (reste().length) gen('--remove', KEY, '--no-build');
    fs.rmSync(TMP, { recursive: true, force: true });
  }
  const status1 = gitStatus();
  ok('Keine Reste im Arbeitsbaum', !reste().length && status1 === status0, status1 === status0 ? 'git status unverändert' : status1);
  const f = erg.filter((x) => !x.ok).length;
  console.log(f ? '\n' + f + ' von ' + erg.length + ' Prüfungen fehlgeschlagen.' : '\nAlle ' + erg.length + ' Prüfungen bestanden.');
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); if (reste().length) gen('--remove', KEY, '--no-build'); process.exit(1); });
