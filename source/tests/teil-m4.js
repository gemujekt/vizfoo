// vizfoo · Teilprüfung m4: 43 Module aus 10h, 10i, 17, 17b, 18, 18b auf Deutsch und Englisch
// Baut jedes Modul in allen Plänen und einigen Feldvarianten in beiden Inhaltssprachen und prüft:
//   kein Aufbaufehler, keine fehlenden englischen Einträge in den Modulwörterbüchern, Vergleiche mit Datenwerten in beiden Sprachen
//   (Technologieradar, Abdeckung, Strategielandkarte, Umfeldanalyse), Zahlen in Textfeldern im englischen Format,
//   Befunde der Grafikprüfung (Lorenz, Wabenraster, Meilensteintrend, Regression, Korrelationsstärke, Radar mit Auswahl- und Textwerten).
// Aufruf nach python3 build.py:  node tests/teil-m4.js [--edition ORDNER]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const KEYS = 'kohorte,pareto,kontrollkarte,korrelation,konfidenz,effizienz,zweiwege,sunburst,vergleichsprofil,kapazitaet,topo,hexbin,violine,schwarm,lorenz,streumatrix,dreieck,regression,earnedvalue,mta,netzplan,programmstatus,okr,szenariomatrix,swot,umfeld,bowtie,strategielandkarte,technologieradar,kundenreise,abdeckung,dsm,risikoappetit,leistungskurve,skurve,kano,gewinnschwelle,sensitivitaet,kohortenschicht,wachstumsbilanz,blasenzeit,unterwasser,eventstudie'.split(',');
let fehlerZahl = 0;
const ok = (name, bestanden, info) => { if (!bestanden) fehlerZahl++; console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(30000);
  const lauf = []; p.on('pageerror', (e) => lauf.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') lauf.push(m.text()); });
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });

  /* 1 alle Pläne und Varianten in beiden Sprachen */
  const r = await p.evaluate(async (KEYS) => {
    const out = { de: { n: 0, fehler: [] }, en: { n: 0, fehler: [], fehlend: new Set() } };
    for (const lang of ['de', 'en']) {
      GS.inhaltFest(lang); GS.spracheSetzen(lang, false); GS.I18N.fehlend.clear(); GS.I18N._bsp = {};
      for (const k of KEYS) {
        const m = GS.MODULE[k], plaene = m.plaene.map((x) => x[0]);
        const varianten = [['Beispiel', (g) => g]];
        m.felder.filter((f) => f.typ === 'bool').forEach((f) => varianten.push(['Schalter ' + f.k, (g) => { g.felder[f.k] = !(g.felder[f.k] !== undefined ? g.felder[f.k] : f.std); return g; }]));
        varianten.push(['eine Zeile', (g) => { if (g.daten && g.daten.zeilen) g.daten.zeilen = g.daten.zeilen.slice(0, 1); Object.keys(g.felder).forEach((x) => { if (Array.isArray(g.felder[x])) g.felder[x] = g.felder[x].slice(0, 1); }); return g; }]);
        varianten.push(['unbekannte Hervorhebung', (g) => { g.felder.hebe = 'X'; g.felder.empfehlung = 'X'; return g; }]);
        varianten.push(['ohne Daten', (g) => { if (g.daten) g.daten.zeilen = []; return g; }]);
        for (const [vn, fn] of varianten) for (const pl of plaene) {
          out[lang].n++;
          try {
            const g = fn(GS.neueGrafik(k, true)); g.schrittplan = pl;
            const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p });
            const f = sz.warn.find((w) => /Fehler beim Aufbau|Build error/.test(w)); if (f) out[lang].fehler.push(k + ' / ' + vn + ' / ' + pl + ': ' + f);
          } catch (e) { out[lang].fehler.push(k + ' / ' + vn + ' / ' + pl + ': ' + e.message); }
        }
      }
      /* Warnungen gemeinsamer Helfer aus anderen Dateien (GS.D.hebeTreffer) zählen hier nicht */
      if (lang === 'en') GS.I18N.fehlendListe('en').filter((x) => KEYS.includes(x.key) && !/^Hervorhebung „/.test(x.s)).forEach((x) => out.en.fehlend.add(x.key + ': ' + x.s));
    }
    out.en.fehlend = [...out.en.fehlend];
    GS.inhaltFest(null); GS.spracheSetzen('de', false);
    return out;
  }, KEYS);
  ok('Alle Pläne und Varianten auf Deutsch ohne Aufbaufehler', !r.de.fehler.length, r.de.n + ' Aufbauten' + (r.de.fehler.length ? ': ' + r.de.fehler.slice(0, 3).join('; ') : ''));
  ok('Alle Pläne und Varianten auf Englisch ohne Aufbaufehler', !r.en.fehler.length, r.en.n + ' Aufbauten' + (r.en.fehler.length ? ': ' + r.en.fehler.slice(0, 3).join('; ') : ''));
  ok('Keine fehlenden englischen Einträge in den Modulwörterbüchern', !r.en.fehlend.length, r.en.fehlend.slice(0, 8).join(' | '));

  /* 2 Vergleiche mit Datenwerten in englischen Beispielen */
  const v = await p.evaluate(async () => {
    GS.inhaltFest('en'); GS.spracheSetzen('en', false); GS.I18N._bsp = {};
    const bau = async (k, fn) => { const g = GS.neueGrafik(k, true); if (fn) fn(g); return GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p }); };
    const o = {};
    let sz = await bau('technologieradar'); const g1 = GS.neueGrafik('technologieradar', true);
    o.radar = [sz.els.filter((e) => /^b:\d+$/.test(e.id)).length, g1.daten.zeilen.length, sz.els.filter((e) => /^b:\d+:n$/.test(e.id)).length, sz.els.filter((e) => /^b:\d+$/.test(e.id) && e.t === 'poly').length];
    sz = await bau('abdeckung'); o.abdeckung = [sz.els.filter((e) => /^c:\d+:\d+$/.test(e.id) && e.t === 'line').length, sz.els.filter((e) => /^q:\d+:t$/.test(e.id)).map((e) => e.text).join(' ')];
    sz = await bau('strategielandkarte'); o.status = ['P2', 'F1', 'F2'].map((id) => { const e = sz.els.find((x) => x.id === 'z:' + id + ':s'); return e ? e.t : null; });
    sz = await bau('umfeld'); o.umfeld = sz.els.filter((e) => /^f:\d+:\d+:c$/.test(e.id)).map((e) => e.text);
    sz = await bau('zweiwege'); o.zweiwege = sz.els.filter((e) => /^ze:\d+$/.test(e.id)).map((e) => e.text);
    sz = await bau('strategielandkarte'); o.kpi = (sz.els.find((e) => e.id === 'z:F1:k') || {}).text;
    sz = await bau('konfidenz'); o.niveau = (sz.els.find((e) => e.id === 'h:w') || {}).text;
    /* Befunde der Grafikprüfung */
    const idx = (sz, id) => sz.els.findIndex((e) => e.id === id), txt = (sz, id) => (sz.els.find((e) => e.id === id) || {}).text;
    sz = await bau('lorenz'); o.lorenz = idx(sz, 'top:f') >= 0 && idx(sz, 'top:f') < idx(sz, 'flaeche') && idx(sz, 'top:f') < idx(sz, 'kurve') && idx(sz, 'top:f') < idx(sz, 'gleich');
    sz = await bau('hexbin'); o.hexbin = GS.max(sz.els.filter((e) => /^xt:/.test(e.id)).map((e) => GS.num(e.text)));
    sz = await bau('mta'); o.mta = sz.els.filter((e) => /^yl:/.test(e.id)).map((e) => e.text);
    sz = await bau('regression'); o.regr = [txt(sz, 'gl:e'), txt(sz, 'se:v'), txt(sz, 'r2:e')];
    sz = await bau('streumatrix'); o.korr = sz.els.filter((e) => /^r:\d\d:w$/.test(e.id)).map((e) => e.text);
    /* Technologieradar: Auswahlwerte, frühere Textwerte (deutsch, englisch) und englische Bezeichnungen, auch in einer deutschen Grafik */
    const radar = async (ring, bew, lang) => {
      GS.inhaltFest(lang); const g = GS.neueGrafik('technologieradar', true);
      if (ring) { g.daten.spalten.forEach((s) => { if (s.k === 'ring' || s.k === 'bewegung') s.typ = 'text'; }); g.daten.zeilen.forEach((z, i) => { z[2] = ring[i % 4]; z[3] = bew[i % 4]; }); }
      const r = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p }); GS.inhaltFest('en');
      const ist = [r.els.filter((e) => /^b:\d+$/.test(e.id)).length, r.els.filter((e) => /^b:\d+:n$/.test(e.id)).length, r.els.filter((e) => /^b:\d+$/.test(e.id) && e.t === 'poly').length].join('/');
      const soll = ring ? '16/4/8' : [g.daten.zeilen.length, g.daten.zeilen.filter((z) => z[3] === 'neu').length, g.daten.zeilen.filter((z) => z[3] === 'rein' || z[3] === 'raus').length].join('/');
      return ist === soll ? 'ok ' + ist : ist + ' statt ' + soll;
    };
    o.radarWerte = [await radar(null, null, 'de'), await radar(['einsetzen', 'erproben', 'prüfen', 'zurückstellen'], ['neu', 'rein', 'raus', 'gleich'], 'de'), await radar(['adopt', 'trial', 'assess', 'hold'], ['new', 'in', 'out', 'unchanged'], 'en'), await radar(['Adopt', 'Trial', 'Assess', 'Hold'], ['New', 'moved in', 'moved out', 'Unchanged'], 'de')];
    o.radarSpalten = GS.MODULE.technologieradar.daten.spalten.filter((s) => s.typ === 'auswahl').map((s) => s.k + ':' + s.opt.map((q) => q[0]).join('|')).join(' ');
    GS.inhaltFest('de'); GS.spracheSetzen('de', false);
    sz = await bau('regression'); o.regrDe = txt(sz, 'gl:e');
    sz = await bau('umfeld'); o.umfeldDe = sz.els.filter((e) => /^f:\d+:\d+:c$/.test(e.id)).map((e) => e.text);
    sz = await bau('zweiwege'); o.zweiwegeDe = sz.els.filter((e) => /^ze:\d+$/.test(e.id)).map((e) => e.text);
    GS.inhaltFest(null);
    return o;
  });
  ok('Technologieradar: Ringe und Bewegungen aus englischen Daten', v.radar[0] === v.radar[1] && v.radar[2] > 0 && v.radar[3] > 0, v.radar[0] + ' von ' + v.radar[1] + ' Punkten, ' + v.radar[2] + ' neu, ' + v.radar[3] + ' bewegt');
  ok('Abdeckung: full/partial werden erkannt', v.abdeckung[0] < 15 && /90%/.test(v.abdeckung[1]), v.abdeckung[0] + ' Lücken, Quoten ' + v.abdeckung[1].slice(0, 40));
  ok('Strategielandkarte: Status aus englischen Daten', v.status[0] === 'rect' && v.status[1] === 'poly' && v.status[2] === 'circle', v.status.join(', '));
  ok('Umfeldanalyse: Chance und Risiko auf Englisch', v.umfeld.includes('Opportunity') && v.umfeld.includes('Risk') && v.umfeldDe.includes('Chance') && v.umfeldDe.includes('Risiko'), [...new Set(v.umfeld)].join(', '));
  ok('Zahlen in Textfeldern im englischen Format', v.zweiwege.includes('1,200') && v.zweiwegeDe.includes('1.200') && /6\.1 \(target 4\.0\)/.test(v.kpi || '') && /95%/.test(v.niveau || ''), v.zweiwege.join(' ') + ' · ' + v.kpi + ' · ' + v.niveau);
  ok('Lorenzkurve: Hervorhebung unter Fläche, Kurve und Gleichverteilung', v.lorenz);
  ok('Wabenraster: Uhrzeitachse endet bei 24', v.hexbin === 24, 'größter Strich ' + v.hexbin);
  ok('Meilensteintrend: Monat und Jahr englisch mit Apostroph', v.mta.length > 2 && v.mta.every((t) => /^[A-Z][a-z]{2} ’\d\d$/.test(t)), v.mta.slice(0, 3).join(', '));
  ok('Regression: Steigung und Streuung in Prozentpunkten, Bezeichnungen ohne „in %“', /percentage points\.$/.test(v.regr[0] || '') && /pp,/.test(v.regr[1] || '') && !/in %/.test((v.regr[0] || '') + (v.regr[2] || '')) && /Prozentpunkte je Prozentpunkt/.test(v.regrDe || ''), v.regr.join(' · '));
  ok('Korrelationsstärke nach GS.korrStaerke (0,3 und 0,7)', v.korr.filter((t) => /^moderate/.test(t)).length === 5 && v.korr.filter((t) => /^strong/.test(t)).length === 1, v.korr.join(', '));
  ok('Technologieradar: Ring und Bewegung als Auswahl, alle Wertformen erkannt', v.radarWerte.every((x) => /^ok /.test(x)) && /ring:einsetzen\|erproben\|pruefen\|zurueckstellen/.test(v.radarSpalten) && /bewegung:neu\|rein\|raus\|gleich/.test(v.radarSpalten), v.radarWerte.join(' · '));
  /* 3 Sprachwechsel einer Grafik: Deutsch → Englisch entspricht dem englischen Beispiel, zurück ergibt das Original */
  const w = await p.evaluate((KEYS) => {
    const out = [];
    KEYS.forEach((k) => {
      GS.inhaltFest('de'); const de = GS.neueGrafik(k, true), orig = JSON.stringify(GS.I18N.liste(k, de));
      GS.inhaltFest('en'); const en = JSON.stringify(GS.I18N.liste(k, GS.neueGrafik(k, true)));
      const g = GS.clone(de); GS.I18N.grafikUebersetzen(g, 'de', 'en'); const hin = JSON.stringify(GS.I18N.liste(k, g));
      GS.I18N.grafikUebersetzen(g, 'en', 'de'); const zur = JSON.stringify(GS.I18N.liste(k, g));
      if (hin !== en) out.push(k + ' hin'); if (zur !== orig) out.push(k + ' zurück');
    });
    GS.inhaltFest(null); return out;
  }, KEYS);
  ok('Sprachwechsel der Grafiken hin und zurück', !w.length, w.slice(0, 8).join(', '));
  ok('Keine Laufzeitfehler', !lauf.length, lauf.slice(0, 3).join(' | '));
  await b.close();
  console.log(fehlerZahl ? '\n' + fehlerZahl + ' Prüfungen fehlgeschlagen' : '\nAlle Prüfungen bestanden');
  process.exit(fehlerZahl ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
