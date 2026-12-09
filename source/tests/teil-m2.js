// Vizfoo · Teilprüfung m2: englische Fassung der Module aus 10e-m-evidenz, 11-m-schaubild, 12-m-erklaer, 13-m-lage
// Baut jedes Modul in jedem Animationsplan mit Beispiel und als leere Grafik auf Englisch und prüft (dazu Prozentpunkte und Währung
// in der Kennzahlkachel, freie Beschriftungen im Standortschema, Währung im Entscheidungsbaum, Jahre im Ereignisbaum):
//   keine fehlenden Einträge im Wörterbuch des Moduls, keine deutsch aussehenden Texte in Grafik und Schritten,
//   gleich viele Elemente und Warnungen wie auf Deutsch (Übersetzen ändert den Aufbau nicht), keine Überläufe im Beispiel,
//   dazu einzelne Stellen, an denen Code Texte auswertet (Kennungen, Zahlen, Zeiten).
// Aufruf (nach python3 build.py): node tests/teil-m2.js [--edition ORDNER]; Ladeweise wie tests/testsuite.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const DATEIEN = ['10e-m-evidenz.js', '11-m-schaubild.js', '12-m-erklaer.js', '13-m-lage.js'];
const KEYS = [];
DATEIEN.forEach((f) => { const t = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'); const re = /GS\.modul\(\{\s*key:\s*'([a-z0-9_]+)'/g; let m; while ((m = re.exec(t))) KEYS.push(m[1]); });
/* wie tools/sprache.js, aber ohne Anführungszeichen (englische “ ” sind kein Hinweis auf Deutsch) */
const DE = /[äöüßÄÖÜ„]|\b(und|oder|der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|mit|für|von|vom|zum|zur|nicht|ist|sind|wird|werden|wurde|auf|bei|nach|aus|über|unter|noch|nur|auch|als|wie|im|bis|seit|ohne|gegen|je|Quelle|Ziel|Ziele|Summe|Gesamt|Anteil|Jahr|Jahre|Monat|Monate|Woche|Wochen|Tage|Mio|Mrd|Kosten|Nutzen|Risiko|Risiken|Kunden|Prozent|Wert|Werte|Schritt|Abweichung|Vorjahr|Vormonat|Anzahl|Beispiel|Bereich|Leistung)\b/;
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(30000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Vizfoo-Teilprüfung m2: ' + KEYS.length + ' Module, ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });

  /* 1 alle Module, alle Pläne, Beispiel und leere Grafik: Deutsch und Englisch nebeneinander */
  const r = await p.evaluate(async ([keys, deSrc]) => {
    const de = new RegExp(deSrc);
    const kern = (s) => /^(Quelle|Klassifizierung)\b/.test(s); // Fußzeile kommt aus dem Kern
    const bau = async (k, mit, pl, lang) => {
      GS.spracheSetzen(lang, false); GS.inhaltFest(lang); GS.I18N.fehlend.clear();
      const g = GS.neueGrafik(k, mit); g.schrittplan = pl;
      if (k === 'lagebild' && mit) { const lb0 = GS.App.p.grafiken.find((x) => x.modul === 'lagebild'); g.felder = Object.assign({}, g.felder, JSON.parse(JSON.stringify(lb0.felder))); }
      const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p });
      return { sz, fehlend: GS.I18N.fehlendListe(lang).filter((x) => x.key === k).map((x) => x.s) };
    };
    const out = { faelle: 0, fehlend: [], deutsch: [], anzahl: [], ueberlauf: [], fehler: [] };
    for (const k of keys) {
      for (const mit of [true, false]) for (const pl of (GS.MODULE[k].plaene || [['std']]).map((x) => x[0])) {
        const fall = k + (mit ? '' : ' (leer)') + ' / ' + pl; out.faelle++;
        try {
          const D = await bau(k, mit, pl, 'de'), E = await bau(k, mit, pl, 'en');
          E.fehlend.forEach((s) => out.fehlend.push(fall + ': ' + s));
          const tx = [];
          E.sz.els.forEach((e) => { if (e.t === 'text' && typeof e.text === 'string' && !kern(e.text)) tx.push(e.text); if (e.tip) tx.push('[tip] ' + e.tip.titel + ' ' + (e.tip.zeilen || []).join(' ')); });
          E.sz.steps.forEach((s) => { if (s.titel) tx.push('[step] ' + s.titel); });
          E.sz.warn.forEach((w) => tx.push('[warning] ' + w));
          /* Kacheln des Lagebilds zeigen Grafiken des (deutschen) Beispielprojekts: eigene Inhalte, nicht prüfen */
          if (!(k === 'lagebild' && mit)) tx.filter((s) => de.test(s)).forEach((s) => out.deutsch.push(fall + ': ' + s.slice(0, 140)));
          if (D.sz.els.length !== E.sz.els.length || D.sz.warn.length !== E.sz.warn.length || (D.sz.steps.length !== E.sz.steps.length && pl !== 'ebene')) out.anzahl.push(fall + ': Elemente ' + D.sz.els.length + '/' + E.sz.els.length + ', Warnungen ' + D.sz.warn.length + '/' + E.sz.warn.length + ', Schritte ' + D.sz.steps.length + '/' + E.sz.steps.length);
          if (mit) E.sz.els.filter((e) => e.t === 'text' && e.overflow).forEach((e) => out.ueberlauf.push(fall + ': ' + e.id));
        } catch (e) { out.fehler.push(fall + ': ' + e.message); }
      }
    }
    GS.spracheSetzen('de', false); GS.inhaltFest(null);
    return out;
  }, [KEYS, DE.source]);
  ok('Alle Fälle aufbaubar', !r.fehler.length, r.fehler.slice(0, 4).join(' | ') || r.faelle + ' Fälle (Module × Pläne × Beispiel/leer)');
  ok('Keine fehlenden Übersetzungen', !r.fehlend.length, r.fehlend.slice(0, 6).join(' | '));
  ok('Keine deutsch aussehenden Texte auf Englisch', !r.deutsch.length, r.deutsch.slice(0, 6).join(' | '));
  ok('Gleicher Aufbau auf Deutsch und Englisch', !r.anzahl.length, r.anzahl.slice(0, 6).join(' | '));
  ok('Keine Überläufe im englischen Beispiel', !r.ueberlauf.length, r.ueberlauf.slice(0, 6).join(' | '));

  /* 2 Stellen, an denen Code Texte auswertet */
  const s = await p.evaluate(async () => {
    const res = {};
    const en = async (k, f) => { GS.spracheSetzen('en', false); GS.inhaltFest('en'); const g = GS.neueGrafik(k, true); if (f) f(g); return GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p }); };
    const txt = (sz, id) => { const e = sz.els.find((x) => x.id === id); return e ? e.text : null; };
    /* Warnung mit Platzhalter in der Sprache der Oberfläche */
    let sz = await en('hops', (g) => { g.felder.a = 'Unknown'; });
    res.warnung = sz.warn.join(' | ');
    /* Rangliste: Platzwechsel ohne deutsche Abkürzung */
    sz = await en('rangliste'); res.platz = sz.els.filter((e) => /^dv:/.test(e.id)).map((e) => e.text).join(' | ');
    /* Rechenweg: Nullen am Ende mit englischem Dezimalpunkt gekürzt */
    sz = await en('rechenweg'); res.term = [0, 1, 2, 3].map((i) => txt(sz, 'term:' + i + ':v')).join(' ');
    /* Tabelle: Spaltenkennungen bleiben gültig (Balken und Status gezeichnet) */
    sz = await en('tabelle'); res.tabelle = sz.els.filter((e) => /^z:\d+:\d+:b$/.test(e.id)).length + '/' + sz.els.filter((e) => /^z:\d+:\d+:m$/.test(e.id)).length;
    /* Standorte, Wirkungsgefüge, Prozess in Bahnen, Liniennetz: Verweise über Kennungen bleiben gültig */
    sz = await en('standorte'); res.standorte = sz.els.filter((e) => /^ka:vb/.test(e.id) && e.t !== 'text').length;
    sz = await en('wirkung'); res.wirkung = sz.els.filter((e) => /^wk:\d+$/.test(e.id)).length + '/' + sz.els.filter((e) => /^loop:\d+:t$/.test(e.id)).length;
    sz = await en('bahnen'); res.bahnen = sz.els.filter((e) => /^ka:.*:t$/.test(e.id)).map((e) => e.text).join(',');
    sz = await en('liniennetz'); res.liniennetz = sz.els.filter((e) => /^stn:\d+$/.test(e.id)).length + '/' + sz.els.filter((e) => /^ums:[^:]+$/.test(e.id)).length;
    sz = await en('angriffspfad'); res.pfad = sz.els.filter((e) => /^krit:/.test(e.id)).length;
    /* Zeitangaben auf Englisch lesbar */
    res.zeit = GS.zeitWert('Day 2 09:00') + '/' + GS.zeitWert('Tag 2 09:00');
    /* Zahlen und Prozent im englischen Format */
    sz = await en('forest'); res.forest = txt(sz, 'pe') + ' | ' + txt(sz, 'pw');
    sz = await en('ziele'); res.ziele = txt(sz, 'p:0') + ' | ' + txt(sz, 'v:0');
    /* Kennzahlkachel: Veränderung eines Prozentwerts in Prozentpunkten (Text und Tooltip), Währung vor der Zahl ohne eigene Einheitenzeile */
    const kd = async (l) => { GS.inhaltFest(l); const g = GS.neueGrafik('kpi', true); g.felder.kacheln[2].einheit = l === 'en' ? 'EUR m' : 'Mio. Euro'; g.felder.kacheln[2].wert = 8.4;
      const z = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p }), v = z.els.find((e) => e.id === 'k:2:v'), d = z.els.find((e) => e.id === 'k:1:d');
      return [d.text, (d.tip.zeilen || []).join(' / '), v.text, GS.zahlText(v, v.zahl.wert), z.els.some((e) => e.id === 'k:2:e') ? 'Einheit' : 'ohne'].join(' | '); };
    res.kpiEn = await kd('en'); res.kpiDe = await kd('de');
    /* Standorte: keine Beschriftung einer Verbindung über einem Standort */
    res.orte = [];
    for (const l of ['de', 'en']) { GS.inhaltFest(l); const z = await GS.resolve(GS.neueGrafik('standorte', true), { theme: GS.STANDARD, projekt: GS.App.p });
      const kn = z.els.filter((e) => e.t === 'rect' && /^kn:[^:]+$/.test(e.id)), lb = z.els.filter((e) => e.t === 'text' && /^ka:vb\d+:t$/.test(e.id));
      lb.forEach((e) => { const q = GS.bboxEl(e); kn.forEach((k) => { if (q.x < k.x + k.w && q.x + q.w > k.x && q.y < k.y + k.h && q.y + q.h > k.y) res.orte.push(l + ': ' + e.text + ' über ' + k.id); }); });
      res['orteN' + l] = lb.length; }
    /* Entscheidungsbaum und Ereignisbaum: Währung vorangestellt, Zählwert gleich Text, Jahre ab 10 ohne Nachkommastelle */
    GS.inhaltFest('en'); sz = await GS.resolve(GS.neueGrafik('entscheidungsbaum', true), { theme: GS.STANDARD, projekt: GS.App.p });
    res.baum = sz.els.filter((e) => /^kn:[a-z0-9]+:(ev|w)$/.test(e.id)).map((e) => e.text + (e.zahl && GS.zahlText(e, e.zahl.wert) !== e.text ? ' ≠ ' + GS.zahlText(e, e.zahl.wert) : '')).join(' | ');
    sz = await GS.resolve(GS.neueGrafik('ereignisbaum', true), { theme: GS.STANDARD, projekt: GS.App.p }); res.ereignisEn = sz.els.filter((e) => /^aus:\d+:f$/.test(e.id)).map((e) => e.text).join(' | ');
    GS.inhaltFest('de'); sz = await GS.resolve(GS.neueGrafik('ereignisbaum', true), { theme: GS.STANDARD, projekt: GS.App.p }); res.ereignisDe = sz.els.filter((e) => /^aus:\d+:f$/.test(e.id)).map((e) => e.text).join(' | ');
    GS.spracheSetzen('de', false); GS.inhaltFest(null);
    return res;
  });
  ok('Warnung mit Wert auf Englisch', /^Measure A “Unknown” does not appear/.test(s.warnung), s.warnung);
  ok('Platzwechsel in der Rangliste', /rank ↑1/.test(s.platz) && !/Pl\./.test(s.platz), s.platz);
  ok('Rechenweg kürzt Nullen mit Dezimalpunkt', s.term === '0.15 4 1.6 0.24', s.term);
  ok('Tabelle findet Spalten über Kennungen', s.tabelle === '5/5', s.tabelle);
  ok('Verweise über Kennungen bleiben gültig', s.standorte === 6 && s.wirkung === '6/2' && s.bahnen === 'yes,no' && s.liniennetz === '11/1' && s.pfad === 4, [s.standorte, s.wirkung, s.bahnen, s.liniennetz, s.pfad].join(' · '));
  ok('Zeitstrahl liest „Day“ und „Tag“', s.zeit === '3420/3420', s.zeit);
  ok('Zahlenformat englisch', s.forest === '0.75 [0.68; 0.83] | 100%' && s.ziele === '85% | 3,400 of 4,000', s.forest + ' · ' + s.ziele);
  ok('Kennzahlkachel: Prozentpunkte und Währung', /^▲ \+4 pp {2}vs\. prior month \| .*Change: \+4 pp vs\. prior month.* \| EUR 8\.4m \| EUR 8\.4m \| ohne$/.test(s.kpiEn.replace(/\u00A0/g, ' ')) && /^▲ \+4 Pkt\. {2}ggü\. Vormonat \| .*Veränderung: \+4 Pkt\. ggü\. Vormonat.* \| 8,4 \| 8,4 \| Einheit$/.test(s.kpiDe), s.kpiEn + ' · ' + s.kpiDe);
  ok('Standorte: Beschriftungen der Verbindungen frei', !s.orte.length && s.orteNde === 4 && s.orteNen === 4, s.orte.slice(0, 3).join(' | ') || s.orteNde + '/' + s.orteNen + ' Beschriftungen');
  ok('Entscheidungsbaum: Währung vorangestellt, Zählwert gleich Text', !/≠/.test(s.baum) && /^EV EUR 1\.0m/.test(s.baum.replace(/\u00A0/g, ' ')) && /EUR 31\.0m/.test(s.baum.replace(/\u00A0/g, ' ')), s.baum);
  ok('Ereignisbaum: Jahre ab 10 ohne Nachkommastelle', s.ereignisEn === '3.0 per year | every 1.3 years | every 6.2 years | every 25 years' && s.ereignisDe === '3,0 je Jahr | alle 1,3 Jahre | alle 6,2 Jahre | alle 25 Jahre', s.ereignisEn + ' · ' + s.ereignisDe);
  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log(n ? '\n' + n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen.' : '\nAlle ' + erg.length + ' Prüfungen bestanden.');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
