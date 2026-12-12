// vizfoo · Sprachwerkzeug: Wörterbuchvorlagen erzeugen und die englische Fassung prüfen.
//
//   node tools/sprache.js vorlage <datei.js> [<datei.js> …]
//       Legt src/i18n/en-<datei>.js an oder ergänzt sie: je Modul der Datei alle übersetzbaren Texte
//       (Name, Kurztext, Feldbezeichnungen, Hilfen, Auswahltexte, Pläne, Spalten, Vorgaben, Beispielinhalt) mit "" als Platzhalter.
//       Vorhandene Übersetzungen und von Hand ergänzte Einträge (etwa Texte aus B.t im Aufbau) bleiben erhalten.
//       Neue Formen (forms/<key>.js) bekommen ihr Wörterbuch daneben: src/forms/<key>.en.js.
//
//   node tools/sprache.js vorlage --lang xx
//       Übersetzervorlage für eine weitere Sprache (ohne Browser): zu jedem englischen Wörterbuch src/i18n/en-<bereich>.js
//       eine Datei src/i18n/xx-<bereich>.js, zu src/forms/<key>.en.js eine Datei src/forms/<key>.xx.js. Schlüssel ist der deutsche
//       Text, dahinter steht als Kommentar die englische Fassung; "" = noch nicht übersetzt. Erneut aufrufen ist gefahrlos:
//       vorhandene Übersetzungen bleiben, neue Schlüssel kommen hinzu. Meldet den Stand je Datei. Siehe LANGUAGES.md.
//
//   node tools/sprache.js pruefen <datei.js|schluessel,schluessel|alle> [--gestaltung ID] [--bilder] [--breite 1280] [--json]
//       Baut jedes Modul mit englischem Beispiel in englischer Inhaltssprache und meldet je Modul:
//       fehlende Übersetzungen (Bezeichnungen, Beispiel, Texte im Aufbau), Texte in der Grafik, die deutsch aussehen,
//       Textüberläufe, Warnungen und Fehler. --bilder schreibt PNGs nach module-images/en/<schluessel>.png.
//
//   node tools/sprache.js ui [--json]
//       Stellt das Studio auf Englisch, öffnet Hauptansicht, alle Reiter, Menüs und Dialoge und meldet deutsch aussehende
//       Texte der Oberfläche (Text, title, aria-label, placeholder) sowie fehlende Wörterbucheinträge.
//
//   Gemeinsame Option: --edition ORDNER (Standard ../editions/neutral). Vorher bauen: python3 build.py
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), SPR = path.join(SRC, 'i18n'), FORMS = path.join(SRC, 'forms');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const flag = (n) => { const i = argv.indexOf(n); if (i < 0) return false; argv.splice(i, 1); return true; };
const ED = path.resolve(opt('--edition', path.join(ROOT, '..', 'editions', 'neutral')));
const LANG = opt('--lang', 'en'), THEME = opt('--gestaltung', ''), BREITE = +opt('--breite', 1280), BILDER = flag('--bilder'), JSONOUT = flag('--json');
const cmd = argv.shift();

/* Module je Quelldatei; neue Formen unter dem Namen forms/<key>.js */
const modulDateien = () => {
  const out = {};
  const lies = (dir, pre, re0) => { if (!fs.existsSync(dir)) return; fs.readdirSync(dir).filter((f) => re0.test(f)).forEach((f) => {
    const t = fs.readFileSync(path.join(dir, f), 'utf8'); const re = /GS\.modul\(\{\s*key:\s*'([a-z0-9_]+)'/g; let m;
    while ((m = re.exec(t))) (out[pre + f] = out[pre + f] || []).push(m[1]);
  }); };
  lies(SRC, '', /\.js$/); lies(FORMS, 'forms/', /^[a-z][a-z0-9_]*\.js$/);
  return out;
};
/* Dateiangabe vereinheitlichen: src/forms/x.js, forms/x.js → forms/x.js; sonst der Dateiname */
const dateiName = (f) => { const n = String(f).replace(/\\/g, '/').replace(/^(\.\/)?(source\/)?(src\/)?/, ''); return n.startsWith('forms/') ? n : path.basename(n); };
const DE_RE = /[äöüßÄÖÜ„]|\b(und|oder|der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|mit|für|von|vom|zum|zur|nicht|ist|sind|wird|werden|wurde|auf|bei|nach|aus|über|unter|noch|nur|auch|als|wie|im|bis|seit|ohne|gegen|je|Quelle|Ziel|Ziele|Summe|Gesamt|Anteil|Jahr|Jahre|Monat|Monate|Woche|Wochen|Tage|Mio|Mrd|Kosten|Nutzen|Risiko|Risiken|Kunden|Prozent|Wert|Werte|Schritt|Abweichung|Vorjahr|Vormonat|Anzahl|Beispiel|Bereich|Leistung)\b/;
const deutsch = (s) => typeof s === 'string' && DE_RE.test(s);

async function seite() {
  const edi = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
  const datei = path.resolve(ED, edi.ausgabe || 'dist/vizfoo.html');
  const b = require('../tests/browser-de')(await chromium.launch()); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); p.setDefaultTimeout(30000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await p.goto('file://' + datei); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  return { b, p, fehler };
}

/* bestehendes Wörterbuch lesen (ohne den Rest des Studios) */
function lesen(datei) {
  const erg = { add: {}, module: {} };
  if (!fs.existsSync(datei)) return erg;
  const GS = { I18N: { add: (l, m) => { if (l === 'en') Object.assign(erg.add, m); }, module: (l, maps) => { if (l !== 'en') return; Object.keys(maps).forEach((k) => { erg.module[k] = Object.assign(erg.module[k] || {}, maps[k]); }); } } };
  vm.runInNewContext(fs.readFileSync(datei, 'utf8'), { GS, window: {} }, { filename: datei });
  return erg;
}
const J = (s) => JSON.stringify(s);
function schreiben(datei, quelle, erg, reihen) {
  /* neue Formen: Kopf wie in der Vorlage von tools/new-form.js (englisch, für Mitwirkende) */
  const kopf = () => fs.readFileSync(path.join(__dirname, 'form-template', 'form.en.js'), 'utf8').split('*/')[0].split('__KEY__').join(path.basename(quelle, '.js')) + '*/\n\'use strict\';\n';
  let t = quelle.startsWith('forms/') ? kopf()
    : '/* vizfoo · Englisch für ' + quelle + ': Bezeichnungen, Beispielinhalte und Texte der Module.\n   Vorlage aus tools/sprache.js; Schlüssel ist der deutsche Text, "" = noch nicht übersetzt (bleibt deutsch). */\n\'use strict\';\n';
  const g = Object.keys(erg.add);
  if (g.length) t += 'GS.I18N.add(\'en\', {\n' + g.map((k) => '  ' + J(k) + ': ' + J(erg.add[k] || '')).join(',\n') + '\n});\n';
  t += 'GS.I18N.module(\'en\', {\n' + reihen.map((key) => {
    const m = erg.module[key] || {};
    return '  ' + key + ': {\n' + Object.keys(m).map((k) => '    ' + J(k) + ': ' + J(m[k] || '')).join(',\n') + '\n  }';
  }).join(',\n') + '\n});\n';
  fs.writeFileSync(datei, t);
}

/* alle Einträge einer Wörterbuchdatei je Sprache: { w: { lang: {…} }, m: { lang: { key: {…} } } } (auch direkt in GS.I18N.w geschriebene) */
function woerter(datei) {
  const I = { w: {}, m: {}, _bsp: {}, _std: {} };
  I.add = (l, map) => { const z = (I.w[l] = I.w[l] || {}); Object.keys(map || {}).forEach((k) => { z[k] = map[k]; }); };
  I.module = (l, maps) => { const z = (I.m[l] = I.m[l] || {}); Object.keys(maps || {}).forEach((key) => { z[key] = Object.assign(z[key] || {}, maps[key]); }); };
  I.inhaltErlauben = () => {};
  if (fs.existsSync(datei)) vm.runInNewContext(fs.readFileSync(datei, 'utf8'), { GS: { I18N: I }, window: {} }, { filename: datei });
  return I;
}
/* Übersetzervorlage für eine weitere Sprache aus den englischen Wörterbüchern */
function uebersetzerVorlage(lang) {
  if (!/^[a-z]{2}$/.test(lang) || lang === 'de' || lang === 'en') { console.log('--lang needs a two-letter language code other than de and en, for example: node tools/sprache.js vorlage --lang fr'); process.exit(1); }
  const paare = fs.readdirSync(SPR).filter((f) => /^en-.+\.js$/.test(f)).sort().map((f) => [path.join(SPR, f), path.join(SPR, lang + f.slice(2)), 'i18n/' + f])
    .concat(fs.existsSync(FORMS) ? fs.readdirSync(FORMS).filter((f) => /^[a-z][a-z0-9_]*\.en\.js$/.test(f)).sort().map((f) => [path.join(FORMS, f), path.join(FORMS, f.replace(/\.en\.js$/, '.' + lang + '.js')), 'forms/' + f]) : []);
  const zeile = (k, v, en, ein) => ein + J(k) + ': ' + J(v || '') + ', // en: ' + J(en);
  let summe = 0, fertig = 0;
  paare.forEach(([quelle, ziel, name]) => {
    const Q = woerter(quelle), Z = woerter(ziel), qw = Q.w.en || {}, qm = Q.m.en || {}, zw = Z.w[lang] || {}, zm = Z.m[lang] || {};
    let n = 0, voll = 0; const zaehl = (v) => { n++; if (v) voll++; };
    let t = '/* vizfoo · ' + lang + ' translation of src/' + name + ' (template from: node tools/sprache.js vorlage --lang ' + lang + ').\n' +
      '   Key: the German text, never change it. Value: your translation; "" = not translated yet. The comment shows the English version.\n' +
      '   Run the command again after updates: your translations stay, new keys are added. Rules: LANGUAGES.md, "Add a language". */\n\'use strict\';\n';
    const wk = Object.keys(qw).concat(Object.keys(zw).filter((k) => !(k in qw)));
    if (wk.length) t += 'GS.I18N.add(' + J(lang) + ', {\n' + wk.map((k) => { zaehl(zw[k]); return zeile(k, zw[k], qw[k] || '', '  '); }).join('\n') + '\n});\n';
    const mk = Object.keys(qm).concat(Object.keys(zm).filter((k) => !(k in qm)));
    if (mk.length) t += 'GS.I18N.module(' + J(lang) + ', {\n' + mk.map((key) => { const a = qm[key] || {}, b = zm[key] || {};
      const ks = Object.keys(a).concat(Object.keys(b).filter((k) => !(k in a)));
      return '  ' + J(key) + ': {\n' + ks.map((k) => { zaehl(b[k]); return zeile(k, b[k], a[k] || '', '    '); }).join('\n') + '\n  },'; }).join('\n') + '\n});\n';
    fs.writeFileSync(ziel, t); summe += n; fertig += voll;
    console.log(path.relative(ROOT, ziel).padEnd(44) + String(voll).padStart(6) + ' of ' + String(n).padStart(5) + ' translated');
  });
  console.log('\n' + paare.length + ' files, ' + fertig + ' of ' + summe + ' texts translated (' + (summe ? Math.round(fertig / summe * 1000) / 10 : 0) + ' %)');
}

(async () => {
  if (cmd === 'vorlage' && LANG !== 'en') { uebersetzerVorlage(LANG); return; }
  if (cmd === 'vorlage') {
    const md = modulDateien(); const dateien = argv.filter(Boolean).map(dateiName);
    if (!dateien.length) { console.log('Dateien angeben, zum Beispiel: node tools/sprache.js vorlage 10-m-daten.js'); process.exit(1); }
    const { b, p } = await seite();
    for (const f of dateien) {
      const keys = md[f] || []; if (!keys.length) { console.log(f + ': keine Module gefunden'); continue; }
      const texte = await p.evaluate((keys) => {
        GS.inhaltFest('de'); const out = {};
        const nur = (s) => typeof s === 'string' && s.trim() && /[A-Za-zÄÖÜäöüß]/.test(s);
        keys.forEach((k) => {
          const m = GS.MODULE[k], l = []; const add = (s) => { if (nur(s) && !l.includes(s)) l.push(s); };
          add(m.name); add(m.kurz);
          const fw = (defs) => (defs || []).forEach((d) => { add(d.label); add(d.hilfe); add(d.ph); (d.opt || []).forEach((o) => add(o[1])); if (d.sub) fw(d.sub); });
          fw(m.felder); (m.plaene || []).forEach((x) => add(x[1])); ((m.daten && m.daten.spalten) || []).forEach((s) => add(s.label));
          GS.I18N.liste(k, GS.neueGrafik(k, false)).forEach(add);
          if (m.beispiel) GS.I18N.liste(k, m.beispiel).forEach(add);
          out[k] = l;
        });
        return out;
      }, keys);
      const ziel = f.startsWith('forms/') ? path.join(FORMS, path.basename(f, '.js') + '.en.js') : path.join(SPR, 'en-' + path.basename(f));
      const alt = lesen(ziel), neu = { add: alt.add, module: {} };
      let n = 0, offen = 0;
      keys.forEach((k) => {
        const a = alt.module[k] || {}, m = {};
        texte[k].forEach((s) => { m[s] = a[s] || ''; n++; if (!m[s]) offen++; });
        Object.keys(a).forEach((s) => { if (!(s in m)) { m[s] = a[s]; n++; if (!m[s]) offen++; } });
        neu.module[k] = m;
      });
      fs.mkdirSync(path.dirname(ziel), { recursive: true }); schreiben(ziel, f, neu, keys);
      console.log(path.relative(ROOT, ziel) + ': ' + keys.length + ' Module, ' + n + ' Texte, davon ' + offen + ' offen');
    }
    await b.close(); return;
  }

  if (cmd === 'pruefen') {
    const md = modulDateien(); const ziel = (argv[0] || 'alle');
    let keys = [];
    if (ziel === 'alle') keys = null; else ziel.split(',').forEach((z) => { const d = dateiName(z); if (md[d]) keys.push(...md[d]); else if (md[d + '.js']) keys.push(...md[d + '.js']); else keys.push(z); });
    const { b, p, fehler } = await seite();
    const r = await p.evaluate(async ([keys, theme, breite, bilder, DE]) => {
      const re = new RegExp(DE.src, DE.fl); const deutsch = (s) => typeof s === 'string' && re.test(s);
      GS.spracheSetzen('en', false); GS.inhaltFest('en');
      theme = theme || GS.STANDARD; const out = [];
      for (const k of (keys || GS.MODUL_ORDER)) {
        const m = GS.MODULE[k]; if (!m) { out.push({ k, fehler: 'unbekanntes Modul' }); continue; }
        GS.I18N.fehlend.clear(); GS.I18N._bsp = {};
        const e = { k, fehlend: [], deutsch: [], ov: [], warn: [], schritte: [] };
        try {
          GS.tm(k, m.name); GS.tm(k, m.kurz);
          const fw = (defs) => (defs || []).forEach((d) => { if (d.label) GS.tm(k, d.label); if (d.hilfe) GS.tm(k, d.hilfe); if (d.ph) GS.tm(k, d.ph); (d.opt || []).forEach((o) => o[1] && GS.tm(k, o[1])); if (d.sub) fw(d.sub); });
          fw(m.felder); (m.plaene || []).forEach((x) => GS.tm(k, x[1])); ((m.daten && m.daten.spalten) || []).forEach((s) => s.label && GS.tm(k, s.label));
          GS.neueGrafik(k, false);
          const g = GS.neueGrafik(k, true); if (k === 'lagebild') g.felder.kacheln = [];
          const sz = await GS.resolve(g, { theme, projekt: GS.App.p });
          e.warn = sz.warn.slice(); e.ov = sz.els.filter((x) => x.t === 'text' && x.overflow).map((x) => x.id);
          const tx = new Set(); sz.els.forEach((x) => { if (x.t === 'text' && typeof x.text === 'string' && x.text.trim()) tx.add(x.text); if (x.tip) { const t = typeof x.tip === 'string' ? x.tip : JSON.stringify(x.tip); if (deutsch(t)) tx.add('[tooltip] ' + t.slice(0, 120)); } });
          sz.steps.forEach((s) => { if (s.titel) tx.add('[step] ' + s.titel); if (s.text) tx.add('[caption] ' + s.text); });
          sz.legende && (sz.legende.items || sz.legende).forEach && (sz.legende.items || sz.legende).forEach((l) => { if (l && l.name) tx.add('[legend] ' + l.name); });
          e.deutsch = [...tx].filter(deutsch).concat(e.warn.filter(deutsch).map((w) => '[warning] ' + w));
          e.fehlend = GS.I18N.fehlendListe('en').filter((x) => x.key === k || x.key === '').map((x) => x.s);
          e.schritte = sz.steps.length;
          if (bilder) { const fr = GS.endFrame(sz), sc = breite / sz.W, c = document.createElement('canvas'); c.width = breite; c.height = Math.round(sz.H * sc); const icons = await GS.iconBilder([fr], GS.theme(theme), sc); GS.canvasFrame(c.getContext('2d'), fr, GS.theme(theme), { scale: sc, icons }); e.png = c.toDataURL('image/png'); }
        } catch (x) { e.fehler = x.message + ' ' + String(x.stack || '').split('\n')[1]; }
        out.push(e);
      }
      return out;
    }, [keys, THEME, BREITE, BILDER, { src: DE_RE.source, fl: DE_RE.flags }]);
    if (BILDER) { const d = path.join(ROOT, 'module-images', 'en'); fs.mkdirSync(d, { recursive: true }); r.forEach((x) => { if (x.png) { fs.writeFileSync(path.join(d, x.k + '.png'), Buffer.from(x.png.split(',')[1], 'base64')); delete x.png; } }); }
    if (JSONOUT) { console.log(JSON.stringify({ module: r, laufzeitfehler: fehler }, null, 1)); await b.close(); return; }
    let sf = 0, sd = 0, so = 0, se = 0;
    r.forEach((x) => {
      if (x.fehler) { se++; console.log(x.k.padEnd(20) + 'FEHLER ' + x.fehler); return; }
      sf += x.fehlend.length; sd += x.deutsch.length; so += x.ov.length;
      const ok = !x.fehlend.length && !x.deutsch.length && !x.ov.length;
      console.log(x.k.padEnd(20) + (ok ? 'ok' : (x.fehlend.length ? x.fehlend.length + ' fehlend  ' : '') + (x.deutsch.length ? x.deutsch.length + ' deutsch  ' : '') + (x.ov.length ? x.ov.length + ' Überlauf' : '')));
      x.fehlend.slice(0, 40).forEach((s) => console.log('    fehlt:    ' + s));
      x.deutsch.slice(0, 25).forEach((s) => console.log('    deutsch:  ' + s));
      if (x.ov.length) console.log('    Überlauf: ' + x.ov.slice(0, 12).join(', '));
      x.warn.filter((w) => !deutsch(w)).slice(0, 5).forEach((w) => console.log('    Warnung:  ' + w));
    });
    console.log('\n' + r.length + ' Module: ' + sf + ' fehlende Übersetzungen, ' + sd + ' deutsch aussehende Texte, ' + so + ' Überläufe, ' + se + ' Fehler');
    console.log('Laufzeitfehler:', fehler.length ? fehler.slice(0, 5) : 'keine');
    await b.close(); return;
  }

  if (cmd === 'ui') {
    const { b, p, fehler } = await seite();
    const schritte = [];
    const scan = async (name) => {
      const r = await p.evaluate(([DE]) => {
        const re = new RegExp(DE.src, DE.fl), out = new Set();
        const raus = (n) => n.closest && n.closest('.buehne, .vorschau, svg, canvas, textarea.code, .karte-g .t, [data-kein-scan]');
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n; while ((n = w.nextNode())) { const el = n.parentElement; if (!el || raus(el) || el.closest('script,style')) continue; const s = n.textContent.trim(); if (s && re.test(s)) out.add(s.slice(0, 160)); }
        document.querySelectorAll('[title],[aria-label],[placeholder]').forEach((el) => { if (raus(el)) return; ['title', 'aria-label', 'placeholder'].forEach((a) => { const s = el.getAttribute(a); if (s && re.test(s)) out.add('@' + a + ': ' + s.slice(0, 160)); }); });
        document.querySelectorAll('input[type=text],input:not([type]),select option').forEach((el) => { if (raus(el)) return; const s = el.tagName === 'OPTION' ? el.textContent : ''; if (s && re.test(s)) out.add('option: ' + s.slice(0, 120)); });
        return [...out];
      }, [{ src: DE_RE.source, fl: DE_RE.flags }]);
      /* nach der Hauptansicht nur neue Texte melden, damit jeder Dialog seine eigenen Befunde zeigt */
      const basis = schritte.length ? new Set(schritte[0].deutsch) : null;
      schritte.push({ name, deutsch: basis ? r.filter((x) => !basis.has(x)) : r });
    };
    const zu = async () => { await p.evaluate(() => { document.querySelectorAll('.dlg-hg, .menu').forEach((x) => x.remove()); }); await p.waitForTimeout(80); };
    const tu = async (name, fn, arg) => { try { await (arg === undefined ? p.evaluate(fn) : p.evaluate(fn, arg)); await p.waitForTimeout(450); await scan(name); } catch (e) { schritte.push({ name, fehler: e.message.split('\n')[0] }); } await zu(); };
    await p.evaluate(() => { GS.I18N.fehlend.clear(); const A = GS.App; if (A.spracheWechseln) A.spracheWechseln('en'); else { GS.spracheSetzen('en', false); A.topRendern(); A.inspektorRendern(); } });
    await p.waitForTimeout(900); await scan('Hauptansicht');
    const tabs = await p.evaluate(() => [...document.querySelectorAll('.reiter [role=tab], .reiter button')].map((x) => x.getAttribute('data-tab') || x.getAttribute('data-r') || '').filter(Boolean));
    for (const t of ['inhalt', 'daten', 'schritte', 'element', 'grafik', 'pruefung'].concat(tabs)) await tu('Reiter ' + t, (tab) => { GS.App.tab = tab; GS.App.inspektorRendern(); }, t);
    await tu('Element ausgewählt', '(() => { const A = GS.App, e = A.player.fr && A.player.fr.items.find((x) => x.e.t === "text" && x.e.bind); if (e) { A.sel = A.wurzel(e.e.id); A.tab = "element"; A.auswahlZeichnen(); A.inspektorRendern(); } })()');
    const knoepfe = ['neu', 'copilot', 'ansicht', 'design-menu', 'export', 'mehr', 'auswahl-modus', 'sprache'];
    for (const k of knoepfe) await tu('Knopf ' + k, `(() => { const b = document.querySelector('[data-act="${k}"]'); if (!b) throw new Error('Knopf fehlt'); b.click(); })()`);
    await tu('p&c Antwort', '(() => { GS.Copilot.oeffnen(); document.querySelector(".cp [data-r=antwort]").click(); })()');
    await tu('p&c Einrichten', '(() => { GS.Copilot.oeffnen(); document.querySelector(".cp [data-r=einrichten]").click(); })()');
    await tu('Projektvorlagen', '(() => GS.App.projektVorlagen())()');
    await tu('Einstellungen', '(() => GS.App.einstellungen())()');
    await tu('Versionen', '(() => GS.App.versionen())()');
    await tu('Kurzanleitung', '(() => GS.App.hilfe())()');
    await tu('Mehrere Grafiken ändern', '(() => { const A = GS.App; GS.Sammel.oeffnen(A.p.grafiken.slice(0, 2).map((g) => g.id)); })()');
    await tu('Auswahl in der Liste', '(() => { const A = GS.App; A.p.grafiken.slice(0, 2).forEach((g) => A.auswahl.add(g.id)); A.auswahlZeigen(true); })()');
    await tu('Befehlszeile', '(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })); })()');
    const fl = await p.evaluate(() => GS.I18N.fehlendListe('en').filter((x) => !x.key).map((x) => x.s));
    if (JSONOUT) { console.log(JSON.stringify({ schritte, fehlend: fl, laufzeitfehler: fehler }, null, 1)); await b.close(); return; }
    let n = 0;
    schritte.forEach((s) => { if (s.fehler) { console.log(s.name + ': nicht ausführbar (' + s.fehler + ')'); return; } n += s.deutsch.length; console.log(s.name + ': ' + (s.deutsch.length ? s.deutsch.length + ' deutsch' : 'ok')); s.deutsch.slice(0, 40).forEach((x) => console.log('    ' + x)); });
    console.log('\nFehlende Einträge im allgemeinen Wörterbuch (' + fl.length + '):'); fl.slice(0, 120).forEach((s) => console.log('    ' + s));
    console.log('\n' + n + ' deutsch aussehende Texte in ' + schritte.length + ' Ansichten; Laufzeitfehler:', fehler.length ? fehler.slice(0, 5) : 'keine');
    await b.close(); return;
  }
  console.log('Aufruf: node tools/sprache.js vorlage|pruefen|ui …  (siehe Kopf der Datei)'); process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
