// Liest den Modulkatalog aus der gebauten App und schreibt ihn als JSON (Grundlage der Formseiten, tools/form-pages.js).
// Aufruf: node tools/catalog.js [--edition ORDNER] [--ziel DATEI]   (vorher: python3 build.py)
//   Standardziel: dist/catalog.json neben der App. Je Form: Schlüssel, Reihenfolge, Gruppe, Name, Kurztext, Datenspalten,
//   Felder (mit Unterfeldern von Listen), Animationspläne und Titel des Beispiels, jeweils Deutsch und Englisch.
//   Fehlende englische Texte werden gemeldet (dann steht dort der deutsche Text).
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const argv = process.argv.slice(2);
const opt = (n, std) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : std);
const ED = path.resolve(opt('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const APP = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const ZIEL = path.resolve(opt('--ziel', path.join(path.dirname(APP), 'catalog.json')));

(async () => {
  const t0 = Date.now();
  if (!fs.existsSync(APP)) { console.error('App fehlt: ' + APP + ' (vorher python3 build.py)'); process.exit(1); }
  const b = require('../tests/browser-de')(await chromium.launch());
  const p = await b.newPage(); const err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  const kat = await p.evaluate(() => {
    const fehlend = [];
    const en = (s, key) => {
      if (typeof s !== 'string' || !s) return s || '';
      const v = GS.tl('en', s, null, key);
      if (v === s && /[äöüÄÖÜß]/.test(s)) fehlend.push((key || '-') + ': ' + s);
      return v;
    };
    const zwei = (s, key) => ({ de: s || '', en: en(s, key) });
    const gruppen = GS.GRUPPEN.map(([k, n]) => ({ key: k, name: zwei(n) }));
    const gname = Object.fromEntries(gruppen.map((g) => [g.key, g.name]));
    const feld = (f, key) => {
      const o = { k: f.k, typ: f.typ || 'text', label: zwei(f.label, key) };
      if (f.typ === 'liste' && Array.isArray(f.sub)) o.sub = f.sub.map((s) => feld(s, key));
      return o;
    };
    const titel = (key, lang) => { try { const b = GS.beispielVon(key, lang); return (b && b.titel) || ''; } catch (e) { return ''; } };
    const formen = GS.MODUL_ORDER.map((key, i) => {
      const m = GS.MODULE[key];
      return {
        key, order: i + 1,
        group: { key: m.gruppe, name: gname[m.gruppe] || { de: m.gruppe, en: m.gruppe } },
        name: zwei(m.name, key), kurz: zwei(m.kurz, key),
        data: m.daten ? { columns: (m.daten.spalten || []).map((s) => ({ k: s.k, typ: s.typ || 'text', label: zwei(s.label, key) })), free: m.daten.frei || '', min: m.daten.min || 0 } : null,
        fields: (m.felder || []).map((f) => feld(f, key)),
        plans: (m.plaene || []).map(([k, n]) => ({ k, name: zwei(n, key) })),
        example: { de: titel(key, 'de'), en: titel(key, 'en') }
      };
    });
    return { order: GS.MODUL_ORDER.length, groups: gruppen, forms: formen, standardDesign: GS.STANDARD, version: GS.VERSION || '', fehlend };
  });
  await b.close();
  if (kat.forms.length !== kat.order) { console.error('Anzahl stimmt nicht: ' + kat.forms.length + ' statt ' + kat.order); process.exit(1); }
  const fehlend = kat.fehlend; delete kat.fehlend; delete kat.order;
  kat.count = kat.forms.length;
  fs.mkdirSync(path.dirname(ZIEL), { recursive: true });
  fs.writeFileSync(ZIEL, JSON.stringify(kat, null, 1) + '\n');
  console.log('Katalog: ' + kat.count + ' Formen in ' + kat.groups.length + ' Gruppen -> ' + ZIEL + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  if (fehlend.length) console.log('Ohne englischen Text (' + fehlend.length + '): ' + fehlend.slice(0, 8).join(' | '));
  if (err.length) { console.error('Laufzeitfehler: ' + err.slice(0, 3).join(' | ')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
