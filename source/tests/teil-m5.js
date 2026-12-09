// Vizfoo · Teiltest m5: Module aus 19-m-vorlagen bis 19h-m-beschliessen, 19j-m-netze und 19k-m-steuern auf Englisch
// Prüft je Modul und Schrittplan: keine fehlenden Übersetzungen, kein deutscher Text in der englischen Grafik
// (Beschriftungen, Hinweise, Schrittnamen, Bildunterschriften), gleiche Formen und Farben in beiden Sprachen
// (Vergleiche mit Statuswörtern greifen auch auf Englisch), Warnungen leerer Grafiken auf Englisch und
// Hin- und Rückübersetzung eines Projekts über GS.I18N.grafikUebersetzen; dazu Befunde der Grafikprüfung (Waage, Mitzeichnung,
// Wertstrom, Durchlaufzeit, Horizonte, Bogen, Spannen mit Einheit).
// Aufruf: erst python3 build.py, dann node tests/teil-m5.js [--edition ORDNER]; Exitcode 1 bei Fehlern
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const SRC = path.join(__dirname, '..', 'src');
const DATEIEN = ['19-m-vorlagen.js', '19b-m-vorlagen.js', '19c-m-vorlagen.js', '19d-m-einblicke.js', '19e-m-entscheiden.js', '19f-m-entscheiden.js', '19g-m-abwaegen.js', '19h-m-beschliessen.js', '19j-m-netze.js', '19k-m-steuern.js'];
const KEYS = []; DATEIEN.forEach((f) => { const t = fs.readFileSync(path.join(SRC, f), 'utf8'), re = /GS\.modul\(\{\s*key:\s*'([a-z0-9_]+)'/g; let m; while ((m = re.exec(t))) KEYS.push(m[1]); });
/* Eigennamen und Fachbegriffe, die im Englischen gleich bleiben und Umlaute enthalten */
const ERLAUBT = ['Baden-Württemberg'];
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(60000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teiltest m5: ' + KEYS.length + ' Module, ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });

  const r = await p.evaluate(async ([KEYS, ERLAUBT]) => {
    const out = { fehlend: [], deutsch: [], formen: [], warn: [], hin: [], fehler: [], n: 0 };
    const theme = GS.STANDARD, proj = GS.App.p, alt = GS.sprache;
    const deutschZeichen = (s) => /[äöüßÄÖÜ„]/.test(ERLAUBT.reduce((a, e) => a.split(e).join(''), s));
    /* alle Texte einer Szene: Beschriftungen, Hinweise, Schrittnamen und Bildunterschriften */
    const texte = (sz) => {
      const t = [];
      sz.els.forEach((e) => { if (e.t === 'text' && typeof e.text === 'string' && e.text.trim()) t.push(['text', e.id, e.text]); if (e.tip) { if (e.tip.titel) t.push(['tip', e.id, e.tip.titel]); (e.tip.zeilen || []).forEach((z) => t.push(['tip', e.id, String(z)])); } });
      sz.steps.forEach((s, i) => { if (s.titel) t.push(['schritt', i, s.titel]); if (s.text) t.push(['unterschrift', i, s.text]); });
      (sz.warn || []).forEach((w) => t.push(['warnung', '', w]));
      return t;
    };
    const bauen = async (g) => GS.resolve(g, { theme, projekt: proj });
    const mitSprache = async (lang, fn) => { GS.spracheSetzen(lang, false); GS.inhaltFest(lang); try { return await fn(); } finally { GS.inhaltFest(null); GS.spracheSetzen(alt, false); } };
    /* Formen in Bauordnung (Kennungen können Texte enthalten, etwa Namen im Chord) */
    const formen = (sz) => sz.els.filter((e) => e.t !== 'text').map((e) => ({ id: e.id, v: [e.t, e.fill || '', e.stroke || '', e.dash || ''].join('|') }));
    for (const k of KEYS) {
      const m = GS.MODULE[k]; if (!m) { out.fehler.push(k + ': unbekannt'); continue; }
      const wb = (GS.I18N.m.en || {})[k] || {}, wa = GS.I18N.w.en || {};
      const deutschKey = (s) => (wb[s] && wb[s] !== s) || (wa[s] && wa[s] !== s);
      for (const [plan] of m.plaene) {
        try {
          out.n++;
          GS.I18N.fehlend.clear();
          const de = await mitSprache('de', async () => { const g = GS.neueGrafik(k, true); g.schrittplan = plan; return bauen(g); });
          const en = await mitSprache('en', async () => { const g = GS.neueGrafik(k, true); g.schrittplan = plan; return bauen(g); });
          GS.I18N.fehlendListe('en').filter((x) => x.key === k || x.key === '').forEach((x) => out.fehlend.push(k + '/' + plan + ': ' + x.s));
          texte(en).forEach(([art, id, s]) => { if (deutschKey(s) || deutschZeichen(s)) out.deutsch.push(k + '/' + plan + ' ' + art + ' ' + id + ': ' + s.slice(0, 90)); });
          if (plan === m.planStd) {
            const fd = formen(de), fe = formen(en);
            if (fd.length !== fe.length) out.formen.push(k + ': ' + fd.length + ' Formen auf Deutsch, ' + fe.length + ' auf Englisch');
            else { const i = fd.findIndex((x, j) => x.v !== fe[j].v); if (i >= 0) out.formen.push(k + ': ' + fd[i].id + ' ' + fd[i].v + ' / ' + fe[i].id + ' ' + fe[i].v); }
            /* Projekt hin und zurück übersetzen */
            const gDe = await mitSprache('de', async () => GS.neueGrafik(k, true)), gEn = await mitSprache('en', async () => GS.neueGrafik(k, true));
            const hin = GS.I18N.grafikUebersetzen(GS.clone(gDe), 'de', 'en'), zur = GS.I18N.grafikUebersetzen(GS.clone(hin), 'en', 'de');
            const a = GS.I18N.liste(k, hin), e = GS.I18N.liste(k, gEn), z = GS.I18N.liste(k, zur), d = GS.I18N.liste(k, gDe);
            a.forEach((s, i) => { if (s !== e[i]) out.hin.push(k + ' nach Englisch: ' + s.slice(0, 60) + ' / ' + String(e[i]).slice(0, 60)); });
            z.forEach((s, i) => { if (s !== d[i]) out.hin.push(k + ' zurück: ' + s.slice(0, 60) + ' / ' + String(d[i]).slice(0, 60)); });
          }
        } catch (x) { out.fehler.push(k + '/' + plan + ': ' + x.message); }
      }
      /* leere Grafik: Warnungen in der Sprache der Oberfläche */
      try {
        GS.I18N.fehlend.clear();
        const sz = await mitSprache('en', async () => bauen(GS.neueGrafik(k, false)));
        (sz.warn || []).forEach((w) => { if (deutschZeichen(w) || deutschKey(w)) out.warn.push(k + ': ' + w); });
        GS.I18N.fehlendListe('en').filter((x) => x.key === k).forEach((x) => out.warn.push(k + ' fehlt: ' + x.s));
      } catch (x) { out.fehler.push(k + ' leer: ' + x.message); }
    }
    return out;
  }, [KEYS, ERLAUBT]);

  const zeig = (l) => l.slice(0, 12).join(' | ') + (l.length > 12 ? ' … (' + l.length + ')' : '');
  ok('Englisch: alle Schrittpläne ohne fehlende Übersetzung', !r.fehlend.length, r.n + ' Aufbauten' + (r.fehlend.length ? ': ' + zeig(r.fehlend) : ''));
  ok('Englisch: kein deutscher Text in Grafik, Hinweisen, Schritten', !r.deutsch.length, r.deutsch.length ? zeig(r.deutsch) : '');
  ok('Gleiche Formen und Farben in beiden Sprachen', !r.formen.length, r.formen.length ? zeig(r.formen) : KEYS.length + ' Module');
  ok('Leere Grafiken: Warnungen auf Englisch', !r.warn.length, r.warn.length ? zeig(r.warn) : '');
  ok('Projekt hin und zurück übersetzt', !r.hin.length, r.hin.length ? zeig(r.hin) : '');
  ok('Keine Fehler beim Aufbau', !r.fehler.length && !fehler.length, zeig(r.fehler.concat(fehler)));

  /* Befunde der Grafikprüfung */
  const v = await p.evaluate(async () => {
    const o = {}, alt = GS.sprache;
    const bau = async (lang, k, fn) => { GS.spracheSetzen(lang, false); GS.inhaltFest(lang); try { const g = GS.neueGrafik(k, true); if (fn) fn(g); return await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p }); } finally { GS.inhaltFest(null); GS.spracheSetzen(alt, false); } };
    const el = (sz, id) => sz.els.find((e) => e.id === id) || {};
    /* Waage neigt sich zur schwereren Seite (y wächst nach unten), auch umgekehrt */
    let sz = await bau('de', 'waage'); o.waage = [el(sz, 'balken').y1 > el(sz, 'balken').y2];
    sz = await bau('de', 'waage', (g) => { g.felder.argumente.forEach((a) => { a.seite = a.seite === 'kontra' ? 'pro' : 'kontra'; }); }); o.waage.push(el(sz, 'balken').y1 < el(sz, 'balken').y2);
    sz = await bau('en', 'mitzeichnung'); o.mitz = ['zustimmung', 'auflage', 'offen'].map((k) => el(sz, 'l:' + k + ':t').text);
    sz = await bau('en', 'bogen'); o.bogen = sz.els.filter((e) => /^n:.*:g$/.test(e.id)).map((e) => e.text);
    sz = await bau('de', 'wertstrom'); o.wert = [el(sz, 'm1').text, sz.steps[sz.steps.length - 1].titel];
    sz = await bau('en', 'wertstrom'); o.wert.push(sz.steps[sz.steps.length - 1].titel);
    sz = await bau('de', 'durchlaufzeit'); o.dlz = [el(sz, 'pt:0').text, el(sz, 'ytitel').text];
    sz = await bau('en', 'horizonte'); o.hor = [0, 1].map((i) => el(sz, 'a:' + i + ':t').x + el(sz, 'a:' + i + ':t').w <= el(sz, 'c:' + (i + 1)).x - 4);
    sz = await bau('en', 'kipppunkt'); o.kipp = (el(sz, 'r:2:t').tip || { zeilen: [] }).zeilen[0];
    return o;
  });
  ok('Waage neigt sich zur schwereren Seite', v.waage.every(Boolean), v.waage.join(', '));
  ok('Mitzeichnung und Bogen: Einzahl und Mehrzahl im Englischen', v.mitz.join('|') === '4 approvals|2 with conditions|1 open' && v.bogen.includes('1 link') && v.bogen.some((t) => /^\d+ links$/.test(t)), v.mitz.join(', ') + ' · ' + v.bogen.join(', '));
  ok('Wertstrom und Durchlaufzeit: Dativ und benannter Bilanzschritt', v.wert[0] === 'nach 23 Tagen' && v.wert[1] === 'Bilanz' && v.wert[2] === 'Summary' && v.dlz[0] === '50 % in höchstens 6 Tagen' && v.dlz[1] === 'Dauer in Tagen', v.wert.concat(v.dlz).join(' · '));
  ok('Horizonte: Anteil gegen Ziel bleibt in der eigenen Spalte', v.hor.every(Boolean), v.hor.join(', '));
  ok('Kipppunkt: Spanne mit vorangestellter Währung und Zusatz', v.kipp.replace(/\u00A0/g, ' ') === 'Range EUR 1.0m to EUR 1.8m per year', v.kipp);
  await b.close();
  const f = erg.filter((x) => !x.ok).length;
  console.log(f ? '\n' + f + ' von ' + erg.length + ' Prüfungen fehlgeschlagen.' : '\nAlle ' + erg.length + ' Prüfungen bestanden.');
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
