// vizfoo · Teilprüfung m3: Module aus 10f, 10g, 15, 15b, 16 und 17c in Englisch und Deutsch
// Prüft je Modul und Animationsplan: keine fehlenden Übersetzungen, keine deutsch aussehenden Texte in der Grafik
// (Beschriftungen, Hinweise, Schritte, Warnungen), keine Überläufe, erzeugte Prozentangaben ohne Leerzeichen, Sprachwechsel hin und zurück,
// Warnungen in der Sprache der Oberfläche, kein Englisch in der deutschen Fassung, Währungen im Englischen vorangestellt.
// Aufruf: node tests/teil-m3.js [--edition ORDNER]   (vorher python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const SRC = path.join(__dirname, '..', 'src');
const DATEIEN = ['15-m-strategie.js', '15b-m-strategie.js', '16-m-sonderformen.js', '10f-m-modelle.js', '10g-m-erklaeren.js', '17c-m-muster.js'];
const KEYS = [];
DATEIEN.forEach((f) => { const t = fs.readFileSync(path.join(SRC, f), 'utf8'), re = /GS\.modul\(\{\s*key:\s*'([a-z0-9_]+)'/g; let m; while ((m = re.exec(t))) KEYS.push(m[1]); });
/* wie tools/sprache.js, aber ohne „“ als Zeichen: “ ist im Englischen das öffnende Anführungszeichen */
const DE_RE = /[äöüßÄÖÜ„]|\b(und|oder|der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|mit|für|von|vom|zum|zur|nicht|ist|sind|wird|werden|wurde|auf|bei|nach|aus|über|unter|noch|nur|auch|als|wie|im|bis|seit|ohne|gegen|je|Quelle|Ziel|Ziele|Summe|Gesamt|Anteil|Jahr|Jahre|Monat|Monate|Woche|Wochen|Tage|Mio|Mrd|Kosten|Nutzen|Risiko|Risiken|Kunden|Prozent|Wert|Werte|Schritt|Abweichung|Vorjahr|Vormonat|Anzahl|Beispiel|Bereich|Leistung)\b/;
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const b = require('./browser-de')(await chromium.launch()); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage();
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  console.log('Teilprüfung m3: ' + KEYS.length + ' Module');

  const r = await p.evaluate(async ([KEYS, DE]) => {
    const re = new RegExp(DE.src, DE.fl), deutsch = (s) => typeof s === 'string' && re.test(s);
    const out = { fehlend: [], deutsch: [], ov: [], prozent: [], fehler: [], wechsel: [], leck: [], faelle: 0 };
    const bau = async (g) => GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p });
    const texte = (sz) => {
      const t = [];
      sz.els.forEach((e) => {
        if (e.t === 'text' && typeof e.text === 'string' && e.text.trim() && e.role !== 'quelle' && e.role !== 'vermerk') t.push({ s: e.text, id: e.id, bind: e.bind });
        if (e.tip) [e.tip.titel].concat(e.tip.zeilen || []).forEach((z) => { if (typeof z === 'string' && z.trim()) t.push({ s: z, id: e.id + ' (Hinweis)', bind: e.bind }); });
      });
      sz.steps.forEach((s, i) => { if (s.titel) t.push({ s: s.titel, id: 'Schritt ' + i }); if (s.text) t.push({ s: s.text, id: 'Bildunterschrift ' + i }); });
      sz.warn.forEach((w) => t.push({ s: w, id: 'Warnung' }));
      return t;
    };
    /* Englisch: alle Pläne mit Beispiel, dazu die leere Vorlage (Vorgaben und Warnungen) */
    GS.spracheSetzen('en', false); GS.inhaltFest('en');
    for (const k of KEYS) {
      const m = GS.MODULE[k];
      GS.I18N.fehlend.clear(); GS.I18N._bsp = {};
      GS.tm(k, m.name); GS.tm(k, m.kurz);
      const fw = (defs) => (defs || []).forEach((d) => { if (d.label) GS.tm(k, d.label); if (d.hilfe) GS.tm(k, d.hilfe); if (d.ph) GS.tm(k, d.ph); (d.opt || []).forEach((o) => o[1] && GS.tm(k, o[1])); if (d.sub) fw(d.sub); });
      fw(m.felder); (m.plaene || []).forEach((x) => GS.tm(k, x[1])); ((m.daten && m.daten.spalten) || []).forEach((s) => s.label && GS.tm(k, s.label));
      for (const [pl, mit] of m.plaene.map((x) => [x, true]).concat([[m.plaene[0], false]])) {
        out.faelle++;
        try {
          const g = GS.neueGrafik(k, mit); g.schrittplan = pl[0];
          const sz = await bau(g);
          texte(sz).forEach((x) => { if (deutsch(x.s)) out.deutsch.push(k + '/' + pl[0] + ' ' + x.id + ': ' + x.s.slice(0, 90)); if (!x.bind && !/Hinweis/.test(x.id) && /\d %/.test(x.s)) out.prozent.push(k + '/' + pl[0] + ' ' + x.id + ': ' + x.s.slice(0, 90)); });
          sz.els.filter((e) => e.t === 'text' && e.overflow).forEach((e) => out.ov.push(k + '/' + pl[0] + ' ' + e.id));
        } catch (e) { out.fehler.push(k + '/' + pl[0] + ': ' + e.message); }
      }
      GS.I18N.fehlendListe('en').filter((x) => x.key === k || x.key === '').forEach((x) => out.fehlend.push(k + ': ' + x.s));
    }
    /* Sprachwechsel des Beispiels: Deutsch nach Englisch ergibt das englische Beispiel, zurück das deutsche Original */
    for (const k of KEYS) {
      GS.inhaltFest('de'); const g = GS.neueGrafik(k, true), de = GS.I18N.liste(k, g);
      const h = GS.clone(g); GS.I18N.grafikUebersetzen(h, 'de', 'en');
      GS.inhaltFest('en'); const soll = GS.I18N.liste(k, GS.neueGrafik(k, true)), en = GS.I18N.liste(k, h);
      GS.I18N.grafikUebersetzen(h, 'en', 'de'); const zurueck = GS.I18N.liste(k, h);
      if (JSON.stringify(en) !== JSON.stringify(soll)) { const i = en.findIndex((s, j) => s !== soll[j]); out.wechsel.push(k + ': Englisch weicht von der englischen Vorlage ab („' + en[i] + '“ statt „' + soll[i] + '“)'); }
      if (JSON.stringify(zurueck) !== JSON.stringify(de)) { const i = zurueck.findIndex((s, j) => s !== de[j]); out.wechsel.push(k + ': zurück nicht gleich („' + de[i] + '“ → „' + zurueck[i] + '“)'); }
    }
    /* Deutsch: keine englischen Wörterbuchtexte in der Grafik */
    GS.spracheSetzen('de', false); GS.inhaltFest('de');
    for (const k of KEYS) {
      const map = (GS.I18N.m.en || {})[k] || {}, eng = Object.keys(map).map((d) => map[d]).filter((v, i) => v !== Object.keys(map)[i] && /\s/.test(v) && v.length > 12 && !/[{}]/.test(v));
      for (const pl of GS.MODULE[k].plaene) {
        try {
          const g = GS.neueGrafik(k, true); g.schrittplan = pl[0];
          const t = texte(await bau(g)).map((x) => x.s).join('\n');
          eng.forEach((v) => { if (t.includes(v)) out.leck.push(k + '/' + pl[0] + ': ' + v.slice(0, 60)); });
        } catch (e) { out.fehler.push('de ' + k + '/' + pl[0] + ': ' + e.message); }
      }
    }
    GS.inhaltFest(null);
    return out;
  }, [KEYS, { src: DE_RE.source, fl: DE_RE.flags }]);

  ok('Englisch: alle Bezeichnungen, Beispiele und Texte im Aufbau übersetzt', !r.fehlend.length, r.fehlend.slice(0, 6).join(' | ') || r.faelle + ' Fälle');
  ok('Englisch: keine deutsch aussehenden Texte in Grafik, Hinweisen, Schritten und Warnungen', !r.deutsch.length, r.deutsch.slice(0, 6).join(' | '));
  ok('Englisch: keine Überläufe in allen Plänen', !r.ov.length, r.ov.slice(0, 8).join(', '));
  ok('Englisch: erzeugte Prozentangaben ohne Leerzeichen', !r.prozent.length, r.prozent.slice(0, 6).join(' | '));
  ok('Sprachwechsel der Beispiele hin und zurück verlustfrei', !r.wechsel.length, r.wechsel.slice(0, 6).join(' | '));
  ok('Deutsch: keine englischen Texte in der Grafik', !r.leck.length, r.leck.slice(0, 6).join(' | '));
  ok('Alle Module in beiden Sprachen aufbaubar', !r.fehler.length, r.fehler.slice(0, 5).join(' | '));

  /* Warnungen folgen der Oberfläche, Platzhalter sind eingesetzt */
  const w = await p.evaluate(async () => {
    const fall = async (k, fn) => { const g = GS.neueGrafik(k, true); fn(g); return (await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p })).warn; };
    const out = {};
    for (const l of ['de', 'en']) {
      GS.spracheSetzen(l, false); GS.inhaltFest(l);
      out[l] = [].concat(
        await fall('optionen', (g) => { g.felder.empfehlung = 'Option X'; }),
        await fall('mekko', (g) => { g.felder.hebe = 'Anbieter X'; }),
        await fall('raci', (g) => { g.daten.zeilen[0] = g.daten.zeilen[0].map((v, i) => (i ? '' : v)); }),
        await fall('zerlegung', (g) => { g.daten.zeilen = g.daten.zeilen.slice(0, 10); }),
        await fall('ereignisse', (g) => { g.felder.ereignisse[0].bei = 'KW 99'; })
      );
    }
    GS.spracheSetzen('de', false); GS.inhaltFest(null);
    return out;
  });
  const wDe = w.de.join(' | '), wEn = w.en.join(' | ');
  ok('Warnungen auf Deutsch mit eingesetzten Werten', w.de.length === 5 && /Option X/.test(wDe) && /Anbieter X/.test(wDe) && /keine rechenschaftspflichtige Rolle/.test(wDe) && /mindestens zwei volle Zyklen/.test(wDe) && /KW 99/.test(wDe) && !/\{\w+\}/.test(wDe), wDe.slice(0, 160));
  ok('Warnungen auf Englisch mit eingesetzten Werten', w.en.length === 5 && /Recommended option “Option X”/.test(wEn) && /Provider “Anbieter X”/.test(wEn) && /no accountable role/.test(wEn) && /two full cycles/.test(wEn) && /“KW 99”/.test(wEn) && !/\{\w+\}/.test(wEn) && !DE_RE.test(wEn.replace(/Anbieter X|KW 99/g, '')), wEn.slice(0, 160));
  /* Währungen im Englischen vor der Zahl, Zählwert gleich Text; große Zahl mit Währung als Vor- und Nachsatz */
  const z = await p.evaluate(async () => {
    const out = { abw: [] }, bau = async (g) => GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p });
    GS.inhaltFest('en');
    for (const k of ['werttreiber', 'marktgroesse', 'mekko', 'benchmark', 'faecher', 'sparktabelle']) {
      const sz = await bau(GS.neueGrafik(k, true));
      sz.els.filter((e) => e.t === 'text' && e.zahl && /EUR|USD/.test(e.text)).forEach((e) => { const zt = GS.zahlText(e, e.zahl.wert); if (zt !== e.text) out.abw.push(k + ' ' + e.id + ': ' + e.text + ' ≠ ' + zt); });
      sz.els.filter((e) => e.t === 'text' && /\d(\.\d+)? EUR/.test(e.text || '')).forEach((e) => out.abw.push(k + ' ' + e.id + ': Währung nachgestellt: ' + e.text));
    }
    const gz = async (l, ein) => { GS.inhaltFest(l); const g = GS.neueGrafik('grosszahl', true); g.felder.einheit = ein; g.felder.zahl = 1.2; g.felder.dec = 1; const sz = await bau(g);
      return ['z:p', 'z', 'z:e'].map((id) => (sz.els.find((e) => e.id === id) || {}).text || '–').join(' '); };
    out.gzEn = await gz('en', 'EUR m'); out.gzMin = await gz('en', 'min'); out.gzDe = await gz('de', 'Mio. Euro');
    GS.spracheSetzen('en', false); out.aussage = [GS.tm('grosszahl', 'Aussage'), GS.tm('likert', 'Aussage')].join(' | ');
    GS.spracheSetzen('de', false); GS.inhaltFest(null); return out;
  });
  ok('Währung im Englischen vorangestellt, Zählwert gleich Text', !z.abw.length, z.abw.slice(0, 5).join(' | ') || 'werttreiber, marktgroesse, mekko, benchmark, faecher, sparktabelle');
  ok('Große Zahl: Währung als Vor- und Nachsatz', z.gzEn === 'EUR 1.2 m' && z.gzMin === '– 1.2 min' && z.gzDe === '– 1,2 Mio. Euro', [z.gzEn, z.gzMin, z.gzDe].join(' · '));
  ok('Aussage als Kernaussage, Befragungsaussage als Statement', z.aussage === 'Key message | Statement', z.aussage);
  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((x) => !x.ok).length;
  console.log(n ? '\n' + n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : '\nAlle ' + erg.length + ' Prüfungen bestanden');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
