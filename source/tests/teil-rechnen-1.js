// vizfoo · Teilprüfung Rechenproben, Teil 1 (Formen aus src/10-m-daten.js bis src/10m-m-zeit.js)
// Prüft die gebaute Datei mit kleinen, von Hand gerechneten Fällen: negative Werte, gleiche Zeitpunkte, Null als Bezug, gerade Anzahl,
// steigende Stufen, sehr kleine Gruppen. Dazu allgemein für jede Form dieser Dateien: eine leere Zelle wird nie wie eine 0 behandelt,
// und in keinem Text steht ein unausgefüllter Platzhalter, „NaN“, „undefined“ oder „Infinity“.
// Aufruf: node tests/teil-rechnen-1.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

/* Formen der Quelldateien 10*-m-*.js */
const SRC = path.join(__dirname, '..', 'src');
const FORMEN = fs.readdirSync(SRC).filter((f) => /^10[a-z]?-m-.*\.js$/.test(f)).sort().flatMap((f) => [...fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/GS\.modul\(\{\s*key: '([^']+)'/g)].map((m) => m[1]));

/* Leere Zelle heißt hier fachlich 0 oder ist ausdrücklich freigestellt; die Darstellung darf der mit 0 (oder dem Beispiel) gleichen */
const AUSNAHMEN = {
  'alluvial.schritt': 'leer = erster Übergang (1), so beschriftet; bei nur zwei Stufen bleibt die Spalte leer',
  'verweildauer.abgaenge': 'leer = keine Abgänge zu diesem Zeitpunkt, solange die Spalte „laufend“ etwas nennt; sind beide leer, wird gemeldet',
  'verweildauer.laufend': 'leer = niemand ist noch laufend ausgeschieden',
  'bullet.max': 'leer oder 0 = das Skalenende ergibt sich aus den Werten',
  'hops.unten': 'Quantile ersetzen die Streuung und sind freigestellt', 'hops.oben': 'Quantile ersetzen die Streuung und sind freigestellt',
  'entfernung.breite': 'freigestellt: sonst gilt der Ortsname', 'entfernung.laenge': 'freigestellt: sonst gilt der Ortsname', 'entfernung.entfernung': 'freigestellt: sonst wird sie berechnet',
  'tagesuhr.versatz': 'leer = kein Zeitversatz (0 Stunden)'
};
/* Beispiele ohne Tabelle: hier mit einer kleinen eigenen */
const EIGENE = {
  quantilpunkte: [[80], [95], [101], [104], [110], [121]],
  pfadbuendel: [['A', 0, 100], ['A', 1, 90], ['A', 2, 95], ['B', 0, 100], ['B', 1, 104], ['B', 2, 108]],
  haeufigkeiten: [['erkrankt', 18, 2], ['nicht erkrankt', 98, 882]]
};

/* Hilfen im Browser */
const HILFEN = () => {
  const R = window.__R = {};
  R.bau = async (key, zeilen, felder, opt) => {
    const g = GS.neueGrafik(key); if (zeilen) g.daten.zeilen = zeilen; if (opt && opt.spalten) g.daten.spalten = opt.spalten;
    if (felder) Object.assign(g.felder, felder); g.schrittplan = (opt && opt.plan) || 'alles';
    const sz = await GS.resolve(g, { theme: 'petrol', projekt: GS.App.p });
    const e = (id) => sz.els.find((x) => x.id === id);
    return { sz, e, els: (re) => sz.els.filter((x) => re.test(x.id)), t: (id) => { const x = e(id); return x ? x.text : null; }, warn: sz.warn.join(' | '), alle: sz.els.filter((x) => x.t === 'text').map((x) => x.text).join(' | ') };
  };
  R.tip = (x) => (x && x.tip ? [x.tip.titel].concat(x.tip.zeilen || x.tip.text || []).join(' | ') : '');
  R.nah = (a, b, d) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= (d == null ? 0.01 : d);
  R.flaeche = (pts) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  /* alle sichtbaren Texte einer Szene, mit Hinweisen, Schritten, Übergängen und Meldungen */
  R.texte = (sz) => { const out = []; const lauf = (v, tief) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object' && tief < 6) Object.values(v).forEach((x) => lauf(x, tief + 1)); };
    sz.els.forEach((x) => { if (x.t === 'text') out.push(x.text); lauf(x.tip, 0); lauf(x.zahl, 0); if (x.zv) Object.values(x.zv).forEach((z) => { if (z.text != null) out.push(z.text); }); }); sz.steps.forEach((s) => out.push(s.titel)); return out.concat(sz.warn); };
};

/* Rechenproben: Name, Prüfung im Browser; liefert eine Liste von Abweichungen */
const PROBEN = [
  ['Balken: negative Werte nach links, Achse bei null', async () => {
    const f = [], x = await __R.bau('balken', [['A', 50], ['B', -80], ['C', 20]], { hebe: '' }), n = x.e('basis').x1, a = x.e('bar:A'), b = x.e('bar:B'), c = x.e('bar:C'), I = x.sz.inhalt;
    if (!__R.nah(a.x, n) || !__R.nah(c.x, n)) f.push('positive Balken beginnen nicht an der Null');
    if (!__R.nah(b.x + b.w, n) || !(b.w > 0)) f.push('−80 endet nicht an der Null: ' + b.x + '+' + b.w + ' statt ' + n);
    if (!__R.nah(b.w / a.w, 1.6, 0.001) || !__R.nah(c.w / a.w, 0.4, 0.001)) f.push('Längen: ' + [a.w, b.w, c.w].join(' / '));
    const v = x.e('val:B'), l = x.e('lab:B'); if (!(v.x + v.w <= b.x) || !(v.x >= l.x + l.w)) f.push('Zahl von B liegt nicht zwischen Name und Balken');
    if (!(b.y > c.y && c.y > a.y)) f.push('Reihenfolge nicht 50, 20, −80'); if (x.e('val:A').x + x.e('val:A').w > I.x + I.w + 1) f.push('Zahl von A ragt hinaus');
    const y = await __R.bau('balken', [['A', -10], ['B', -20]], { hebe: '' }); if (!__R.nah(y.e('bar:B').w / y.e('bar:A').w, 2, 0.001)) f.push('nur negative Werte: Längen');
    return f;
  }],
  ['Säulen: fehlender Wert ohne Säule, Zahl und Summe', async () => {
    const f = [], x = await __R.bau('saeulen', [['Q1', 10, 20], ['Q2', '', 30], ['Q3', 0, 40]], { stapeln: true });
    if (x.e('bar:Q2:kritisch') || x.e('val:Q2:kritisch')) f.push('Säule für die leere Zelle'); if (!x.e('bar:Q3:kritisch')) f.push('die echte 0 fehlt'); if (x.e('sum:Q2')) f.push('Summe trotz Lücke: ' + x.t('sum:Q2'));
    if (x.t('sum:Q1') !== '30') f.push('Summe Q1: ' + x.t('sum:Q1')); if (!/Ein Wert fehlt/.test(x.warn)) f.push('keine Meldung'); return f;
  }],
  ['Linie und Fläche: an der Lücke unterbrochen', async () => {
    const f = [], z = [['1', 5, 1], ['2', 6, 1], ['3', '', 1], ['4', 8, 1], ['5', 9, 1]], x = await __R.bau('linie', z, {}), l = x.els(/^linie:kritisch/);
    if (l.length !== 2 || l.some((e) => e.pts.length !== 2)) f.push('Linie: ' + l.length + ' Teile'); if (!/Ein Wert fehlt/.test(x.warn)) f.push('Linie ohne Meldung');
    const e = await __R.bau('linie', [['1', 5, 1], ['2', 6, 1], ['3', '', 1]], {}); if (e.warn) f.push('Reihe endet früher: ' + e.warn); if (e.t('endv:kritisch') !== '6 h') f.push('letzter Wert: ' + e.t('endv:kritisch'));
    const y = await __R.bau('flaeche', z.map((r) => r.concat([1])), {}); if (y.els(/^fl:mensch/).length !== 2) f.push('Fläche: ' + y.els(/^fl:mensch/).length + ' Teile'); if (!/Ein Wert fehlt/.test(y.warn)) f.push('Fläche ohne Meldung');
    return f;
  }],
  ['Wasserfall: Farbsinn und unpassender Endwert', async () => {
    const f = [], z = (e) => [['Start', 50, 'start'], ['Plus', 20, 'delta'], ['Ende', e, 'ende']], T = GS.theme('petrol').c;
    const a = await __R.bau('wasserfall', z(0), {}), b = await __R.bau('wasserfall', z(100), { mehrIstGut: true }), c = await __R.bau('wasserfall', z(70), {}), d = await __R.bau('wasserfall', z(''), {});
    if (a.e('bar:1').fill !== T.neg) f.push('Standard: Zuwachs nicht wie bisher'); if (b.e('bar:1').fill !== T.pos) f.push('„Mehr ist besser“ färbt den Zuwachs nicht als gut');
    if (!/100/.test(b.warn) || !/70/.test(b.warn)) f.push('Endwert 100 statt 70 nicht gemeldet: ' + b.warn); if (a.warn || c.warn || d.warn) f.push('Meldung ohne Anlass: ' + [a.warn, c.warn, d.warn].join('/'));
    if (!/^70/.test(d.t('val:2'))) f.push('Ergebnis: ' + d.t('val:2')); return f;
  }],
  ['Plan-Ist: negativer Plan und Plan 0', async () => {
    const f = [], x = await __R.bau('planist', [['A', -100, -50], ['B', 0, 10], ['C', 200, 150]], { summe: true });
    if (x.t('pinv:0') !== '+50,0 %') f.push('−100 → −50: ' + x.t('pinv:0')); if (x.t('abwv:0') !== '+50') f.push('Abweichung: ' + x.t('abwv:0')); if (/%/.test(x.t('pinv:1') || '')) f.push('Plan 0: ' + x.t('pinv:1')); if (x.e('pinkopf:1')) f.push('Plan 0 mit Nadel');
    if (x.t('pinv:2') !== '−25,0 %') f.push('200 → 150: ' + x.t('pinv:2')); if (x.t('sumr') !== '+10,0 %') f.push('Summe 100 → 110: ' + x.t('sumr'));
    const n = x.e('achseP').x1, p = x.e('plan:0'), i = x.e('ist:0'); if (!(i.w > 0) || !__R.nah(i.x + i.w, n) || !__R.nah((p.w) / i.w, 2, 0.02)) f.push('negative Balken: ' + [n, i.x, i.w, p.w].join('/'));
    return f;
  }],
  ['Index: Basis leer oder 0, eigener Basiswert', async () => {
    const f = [], sp = [{ k: 'x', label: 'x', typ: 'text' }, { k: 'a', label: 'Leer', typ: 'zahl' }, { k: 'b', label: 'Gut', typ: 'zahl' }, { k: 'c', label: 'Null', typ: 'zahl' }];
    const x = await __R.bau('index', [['1', '', 10, 0], ['2', 50, 20, 7]], { hebe: '', basiswert: 1000 }, { spalten: sp });
    if (x.e('li:a') || x.e('li:c')) f.push('Reihe ohne Basis gezeichnet'); if (!/Leer/.test(x.warn) || !/Null/.test(x.warn)) f.push('nicht gemeldet: ' + x.warn);
    if (x.t('endv:b') !== '2.000') f.push('Index: ' + x.t('endv:b')); if (!/\+100 %/.test(x.t('endn:b')) || !/\+100 %/.test(__R.tip(x.e('hit:b:1')))) f.push('Veränderung: ' + x.t('endn:b') + ' / ' + __R.tip(x.e('hit:b:1')));
    return f;
  }],
  ['Heatmap zweiseitig: neutrale Farbe bei 0', async () => {
    const f = [], pal = GS.theme('petrol').div, z = (a, b, c) => [['Z', 'a', a], ['Z', 'b', b], ['Z', 'c', c]];
    const x = await __R.bau('heatmap', z(-15, 0, 30), { skala: 'div' }), farbe = (s) => pal.indexOf(x.e('z:Z|' + s).fill);
    if ([farbe('a'), farbe('b'), farbe('c')].join() !== '1,2,4') f.push('Stufen ' + [farbe('a'), farbe('b'), farbe('c')].join() + ' statt 1,2,4'); if (x.t('leg:lo') !== '−30' || x.t('leg:hi') !== '30') f.push('Legende ' + x.t('leg:lo') + ' bis ' + x.t('leg:hi'));
    const y = await __R.bau('heatmap', z(10, 20, 30), { skala: 'div' }); if (pal.indexOf(y.e('z:Z|b').fill) !== 2 || y.t('leg:lo') !== '10') f.push('nur positive Werte: Mitte der Daten gilt weiter');
    return f;
  }],
  ['Füllform: Fläche entspricht dem Anteil', async () => {
    const f = []; for (const form of ['muenze', 'glas', 'tropfen', 'person', 'server']) {
      const x = await __R.bau('fuellform', [['A', 10], ['B', 90]], { form, hebe: '' }), s = (i) => x.els(new RegExp('^sch:' + i + ':\\d+$')).reduce((q, e) => q + __R.flaeche(e.pts), 0), a = s(0) / (s(0) + s(1)); if (!__R.nah(a, 0.1, 0.002)) f.push(form + ': ' + (a * 100).toFixed(1) + ' % statt 10 %');
      const y = await __R.bau('fuellform', [['A', 25]], { modus: 'pegel', form, maximum: 100, hebe: '', ziel: '', warnAb: '' }), voll = await __R.bau('fuellform', [['A', 100]], { modus: 'pegel', form, maximum: 100, hebe: '', ziel: '', warnAb: '' });
      const q = (z) => z.els(/^pf:0:\d+$/).reduce((p, e) => p + __R.flaeche(e.pts), 0), b = q(y) / q(voll); if (!__R.nah(b, 0.25, 0.003)) f.push(form + ' Füllstand: ' + (b * 100).toFixed(1) + ' % statt 25 %');
    } return f;
  }],
  ['Verteilung: Median und Klassengrenzen', async () => {
    const f = [], x = await __R.bau('verteilung', [[4], [1], [2], [3]], { klassen: 3, grenze: '', einheit: '' }); if (!/2,5/.test(x.t('median:t'))) f.push('Median von 1, 2, 3, 4: ' + x.t('median:t'));
    const y = await __R.bau('verteilung', [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => [v]), { klassen: 10, grenze: '', einheit: '' }), n = GS.range(10).map((i) => y.t('binv:' + i) || '0').join();
    if (n !== '1,1,1,1,1,1,1,1,1,2') f.push('Klassen: ' + n);
    const z = await __R.bau('verteilung', [[0], [0.25], [0.5]], { klassen: 10, grenze: '', einheit: '' }); if (z.t('xt:1') !== '0,05') f.push('Klassengrenze 0,05 beschriftet als ' + z.t('xt:1'));
    return f;
  }],
  ['Verteilung: Beispieltitel stimmt mit den Daten', async () => {
    const f = []; for (const l of ['de', 'en']) { GS.inhaltFest(l); const g = GS.neueGrafik('verteilung'), v = g.daten.zeilen.map((z) => +z[0]), t = g.titel, mehr = /länger als 30|more than 30/.test(t), a = v.filter((x) => (mehr ? x > 30 : x >= 30)).length / v.length; if (!/Jede achte|One in eight/.test(t) || Math.abs(1 / a - 8) >= 0.5) f.push(l + ': „' + t + '“, Anteil ' + (a * 100).toFixed(1) + ' %'); } GS.inhaltFest(null); return f;
  }],
  ['Verweildauer: gleiche Zeitpunkte unabhängig von der Reihenfolge', async () => {
    const f = [], a = ['G', 5, 1, 0], b = ['G', 5, 0, 5], c = ['G', 8, 0, 4];
    for (const z of [[a, b, c], [b, a, c]]) { const x = await __R.bau('verweildauer', z, {}); if (x.t('ev:0') !== '90 %') f.push('1 Abgang unter 10: ' + x.t('ev:0') + ' statt 90 %'); }
    const y = await __R.bau('verweildauer', [['G', 5, '', ''], a, c], {}); if (!/Ein Wert fehlt/.test(y.warn)) f.push('Zeile ohne Abgänge und Laufende nicht gemeldet'); if (y.t('ev:0') !== '80 %') f.push('1 Abgang unter 5: ' + y.t('ev:0'));
    const z = await __R.bau('verweildauer', null, {}); if (!/Zeit in Monaten/.test(z.alle)) f.push('Achsentitel nicht „Zeit in Monaten“');
    return f;
  }],
  ['Prognosen: Satz nennt das Vorzeichen', async () => {
    const f = [], ist = [2020, 2021, 2022, 2023].map((t) => ['Ist', t, 100]), x = await __R.bau('prognosen', ist.concat([['P', 2020, 100], ['P', 2021, 95], ['P', 2022, 95], ['P', 2023, 140]]), { hebe: '', einheit: '' }), t = x.t('fs');
    if (!/2 von 3/.test(t) || !/\+10/.test(t) || /im Mittel um/.test(t)) f.push('Fehler −5, −5, +40: „' + t + '“');
    const y = await __R.bau('prognosen', ist.concat([['P', 2020, 100], ['P', 2021, 90], ['P', 2022, 80]]), { hebe: '', einheit: '' }); if (!/2 von 2.*unter dem Ist, im Mittel um 15/.test(y.t('fs'))) f.push('alle darunter: „' + y.t('fs') + '“');
    return f;
  }],
  ['Schätzplot: kleine Gruppen vorsichtig, große wie bisher', async () => {
    const f = [], x = await __R.bau('schaetzplot', [['A', 10], ['A', 11], ['B', 20], ['B', 21]], { referenz: 'A' }), y = await __R.bau('schaetzplot', null, {}); if (/ist belastbar/.test(x.alle) || !/Hinweis/.test(x.t('ks:s'))) f.push('je zwei Werte: „' + x.t('ks:s') + '“'); if (!/ist belastbar/.test(y.t('ks:s'))) f.push('je 20 Werte: „' + y.t('ks:s') + '“'); if (x.e('ks:s').overflow) f.push('Satz läuft über'); return f;
  }],
  ['Zerlegung: unter drei Zyklen gewarnt', async () => {
    const f = [], r = GS.rng(5), z = GS.range(36).map((i) => ['M' + i, Math.round(1000 * r()) / 10]), x = await __R.bau('zerlegung', z.slice(0, 30), { saison: 12 }), y = await __R.bau('zerlegung', z, { saison: 12 });
    if (!/drei volle Zyklen/.test(x.warn)) f.push('30 Werte: keine Warnung'); if (/Die Saison erklärt/.test(x.alle) || !/nicht belastbar/.test(x.t('aus:t'))) f.push('30 Werte: „' + x.t('aus:t') + '“'); if (/drei volle Zyklen/.test(y.warn) || !/Die Saison erklärt/.test(y.t('aus:t'))) f.push('36 Werte: ' + y.warn + ' „' + y.t('aus:t') + '“'); return f;
  }],
  ['Flächenformen: negative Werte ausgelassen und gemeldet', async () => {
    const f = [], x = await __R.bau('treemap', [['G', 'a', 100], ['H', 'b', -20], ['H', 'c', 25]], {}); if (!/80 %/.test(x.t('gt:G')) || !/20 %/.test(x.t('gt:H'))) f.push('Treemap 100, −20, 25: ' + x.t('gt:G') + ' / ' + x.t('gt:H')); if (x.e('tm:H:b')) f.push('Fläche für −20');
    const F = { treemap: [['G', 'a', 100], ['G', 'b', -20]], donut: [['a', 100], ['b', -20], ['c', 50]], radialbalken: [['a', 100], ['b', -20]], icicle: [['a', 100], ['b', -20]], kreispackung: [['G', 'a', 100], ['G', 'b', -20]], sankey: [['a', 'b', 100], ['c', 'b', -20]], alluvial: [[1, 'a', 'b', 100], [1, 'a', 'c', -20]], upset: [['A', 100], ['B', -20], ['A + B', 5]], stroeme: [['Berlin', 'Köln', 100], ['Berlin', 'Hamburg', -20]], fuellform: [['a', 100], ['b', -20]], blasenleiste: [['a', '2025-01-01', 100], ['b', '2025-05-01', -20]],
      flaeche: [['1', 1, 2, 3], ['2', 1, -2, 3], ['3', 1, 2, 3]], kumuliert: [['1', 1, 2, 3, 4], ['2', 1, -2, 3, 4], ['3', 1, 2, 3, 4]], themenfluss: [['1', 1, 2, 3, 4, 5], ['2', 1, -2, 3, 4, 5], ['3', 1, 2, 3, 4, 5]], konversion: [['1', 9, 9], ['2', 8, -5], ['3', 7, 4]], bilanz: [['Aktiva', 'a', 'lang', 5, 5], ['Aktiva', 'b', 'kurz', 5, 5], ['Passiva', 'c', 'eigen', -5, 5], ['Passiva', 'd', 'lang', 5, 5]], kohortenschicht: [['A', '1', 5], ['A', '2', -5], ['A', '3', 5]] };
    for (const k of Object.keys(F)) { const y = await __R.bau(k, F[k], { hebe: '' }); if (!/negativer Wert/.test(y.warn)) f.push(k + ' ohne Meldung'); } return f;
  }],
  ['Konversion: steigende Stufen ohne „größten Verlust“', async () => {
    const f = [], sp = [{ k: 'stufe', label: 'Stufe', typ: 'text' }, { k: 'a', label: 'A', typ: 'zahl' }], x = await __R.bau('konversion', [['1', 100], ['2', 120], ['3', 60]], {}, { spalten: sp }), y = await __R.bau('konversion', [['1', 100], ['2', 120]], {}, { spalten: sp });
    if (/[−-]{2}|−−/.test(x.alle + y.alle)) f.push('doppeltes Minus'); if (!/−60/.test(x.t('tv:a') || '')) f.push('größter Verlust 120 → 60: ' + x.t('tv:a')); if (y.e('tv:a')) f.push('nur Zuwachs, trotzdem: ' + y.t('tv:a')); if (/weiter/.test(y.t('tq:a:1')) || !/120 %/.test(y.t('tq:a:1'))) f.push('100 → 120: ' + y.t('tq:a:1')); if (/verloren/.test(__R.tip(y.e('tr:a:1')))) f.push('Hinweis nennt Verlust');
    const b = (i) => x.e('b:a:' + i).w; if (!__R.nah(b(1) / b(0), 1.2, 0.001) || !__R.nah(b(2) / b(0), 0.6, 0.001)) f.push('Breiten'); if (!/größer als die vorige/.test(y.warn)) f.push('steigende Stufe nicht gemeldet'); return f;
  }],
  ['Log-Skala: Werte bis null ausgelassen und gemeldet', async () => {
    const f = [], x = await __R.bau('logskala', [['A', 0], ['B', 10], ['C', -5], ['D', 1000]], {}); if (/\bA\b|\bC\b/.test(x.els(/^n:/).map((e) => e.text).join(' '))) f.push('A oder C gezeichnet'); if (x.els(/^pt:/).length !== 2) f.push(x.els(/^pt:/).length + ' Punkte'); if (!/2 Werte/.test(x.warn)) f.push('Meldung: ' + x.warn); return f;
  }],
  ['Bivariat: beide Sprachen nennen dasselbe Lagemaß', async () => { const t = GS.beispielVon('bivariat', 'en').untertitel; return /median/i.test(t) || !/^Average|^Mean/.test(t) ? [t] : []; }],
  ['Abstände: leere Gegenrichtung halbiert den Abstand nicht', async () => {
    const f = [], sp = [{ k: 'objekt', label: 'Objekt', typ: 'text' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'a', label: 'A', typ: 'zahl' }, { k: 'b', label: 'B', typ: 'zahl' }, { k: 'c', label: 'C', typ: 'zahl' }], o = { spalten: sp };
    const x = await __R.bau('aehnlichkeit', [['A', '', 0, 3, 4], ['B', '', '', 0, 5], ['C', '', 4, 5, 0]], { eingabe: 'abstaende' }, o), y = await __R.bau('aehnlichkeit', [['A', '', 0, 3, 4], ['B', '', 3, 0, 5], ['C', '', 4, 5, 0]], { eingabe: 'abstaende' }, o), d = (z, i, j) => Math.hypot(z.e('pt:' + i).cx - z.e('pt:' + j).cx, z.e('pt:' + i).cy - z.e('pt:' + j).cy);
    if (!__R.nah(d(x, 0, 1) / d(x, 1, 2), 0.6, 0.01) || !__R.nah(d(y, 0, 1) / d(y, 1, 2), 0.6, 0.01)) f.push('3 zu 5: ' + (d(x, 0, 1) / d(x, 1, 2)).toFixed(2)); if (x.warn) f.push(x.warn); return f;
  }],
  ['Rangrennen: letzter Zeitpunkt ohne Werte', async () => {
    const f = [], g = GS.neueGrafik('rangrennen'), z = g.daten.zeilen.map((r) => r.slice(0, -1).concat([''])), x = await __R.bau('rangrennen', z, {}); if (/konnte nicht|Fehler/.test(x.warn + x.alle)) f.push(x.warn); if (/2025/.test(x.els(/^(?!titel|untertitel|quelle)/).filter((e) => e.t === 'text').map((e) => e.text).join(' '))) f.push('leeres Jahr 2025 wird gezeigt'); return f;
  }],
  ['Wasserstand: fehlender Monat zählt bei der Dauer mit', async () => {
    const z = [100, 90, '', 80, 95, 100, 110].map((v, i) => ['M' + (i + 1), v]), x = await __R.bau('unterwasser', z, {}); return /5 Monate unter Höchststand/.test(x.t('ph:gross:t') || '') ? [] : ['M1 bis M6: ' + x.t('ph:gross:t')];
  }]
];

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(120000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teilprüfung Rechenproben 1: ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  await p.evaluate(HILFEN);

  // 1 Rechenproben mit bekannter Lösung
  for (const [name, fn] of PROBEN) {
    let f; try { f = await p.evaluate(fn); } catch (e) { f = [String(e.message).split('\n')[0]]; }
    ok(name, !f.length, f.join(' | '));
  }

  // 2 Leere Zelle je Zahlenspalte: anders als 0 oder gemeldet; die Beispiele selbst melden nichts
  const L = await p.evaluate(async ([formen, eigene, ausn]) => {
    const f = [], unnoetig = Object.assign({}, ausn); let n = 0;
    const bau = (g) => GS.resolve(g, { theme: 'petrol', projekt: GS.App.p }), sig = (sz) => JSON.stringify(sz.els);
    for (const k of formen) {
      const g = GS.neueGrafik(k), sp = (g.daten && g.daten.spalten) || []; if (eigene[k]) g.daten.zeilen = eigene[k];
      if (!sp.length) continue; if (!g.daten.zeilen.length) { f.push(k + ': keine Zeilen für die Probe'); continue; }
      const sz0 = await bau(g); if (sz0.warn.length) f.push(k + ' (Beispiel): ' + sz0.warn[0]);
      const per = sp.findIndex((s) => s.typ === 'periode' || s.k === 'periode'), ps = GS.perioden(g), idx = g.daten.zeilen.map((z, i) => i).filter((i) => per < 0 || String(g.daten.zeilen[i][per]) === ps[ps.length - 1]), zi = idx[1];
      for (let c = 0; c < sp.length; c++) {
        if (sp[c].typ !== 'zahl') continue; n++;
        const lauf = async (v) => { const h = GS.clone(g); h.daten.zeilen[zi][c] = v; return bau(h); }, leer = await lauf(''), null0 = await lauf(0), gleich = sig(leer) === sig(null0), id = k + '.' + sp[c].k;
        /* „k. A.“ ist eine leere Zelle; nur in einer Tabelle mit einer einzigen Spalte ist eine leere Zelle eine leere Zeile und zählt nicht */
        const strich = sp.length > 1 ? await lauf('k. A.') : leer; if (sig(strich) !== sig(leer) || strich.warn.join() !== leer.warn.join()) f.push(id + ': „k. A.“ wirkt anders als leer');
        if (gleich && !leer.warn.length) { if (ausn[id]) delete unnoetig[id]; else f.push(id + ': leer wie 0'); } else if (/^entfernung\.entfernung$/.test(id)) delete unnoetig[id];
      }
    }
    Object.keys(unnoetig).forEach((id) => f.push('Ausnahme ' + id + ' ist nicht nötig')); return { f, n };
  }, [FORMEN, EIGENE, AUSNAHMEN]);
  ok('Leere Zellen nie wie 0', !L.f.length, L.f.length ? L.f.slice(0, 20).join(' | ') + (L.f.length > 20 ? ' … ' + L.f.length : '') : L.n + ' Zahlenspalten in ' + FORMEN.length + ' Formen, ' + Object.keys(AUSNAHMEN).length + ' begründete Ausnahmen');

  // 3 Platzhalter und Rechenreste in Texten: Beispiel, leere Daten, eine Zeile, Lücke, beide Sprachen
  const P = await p.evaluate(async ([formen, eigene]) => {
    const f = [], boese = /\{[A-Za-z]\w*\}|NaN|(?<!are )undefined|Infinity|∞/; let n = 0;
    for (const l of ['de', 'en']) { GS.inhaltFest(l); for (const k of formen) for (const fall of ['Beispiel', 'leer', 'eine Zeile', 'Lücke', 'nur Nullen']) for (const plan of ['alles', null]) {
      const g = GS.neueGrafik(k); if (eigene[k] && fall !== 'Beispiel') g.daten.zeilen = GS.clone(eigene[k]); if (fall !== 'Beispiel' && !(g.daten && g.daten.spalten)) continue; if (plan) g.schrittplan = plan;
      if (fall === 'leer') g.daten.zeilen = []; if (fall === 'eine Zeile') g.daten.zeilen = g.daten.zeilen.slice(0, 1);
      if (fall === 'Lücke' || fall === 'nur Nullen') g.daten.zeilen.forEach((z, i) => g.daten.spalten.forEach((s, c) => { if (s.typ === 'zahl' && (fall === 'Lücke' ? i === 1 : true)) z[c] = fall === 'Lücke' ? '' : 0; }));
      let sz; try { sz = await GS.resolve(g, { theme: 'petrol', projekt: GS.App.p }); } catch (e) { f.push(k + ' (' + fall + '): ' + e.message); continue; } n++;
      const t = __R.texte(sz).find((x) => boese.test(x) || /Fehler beim Aufbau|Build error/.test(x)); if (t) f.push(l + ' ' + k + ' (' + fall + '): ' + t.slice(0, 120));
      const geo = sz.els.find((e) => /NaN|null,null/.test(JSON.stringify([e.x, e.y, e.w, e.h, e.cx, e.cy, e.r, e.x1, e.x2, e.y1, e.y2].filter((v) => v !== undefined))) || [e.x, e.y, e.w, e.h, e.cx, e.cy, e.r, e.x1, e.x2, e.y1, e.y2].some((v) => v !== undefined && !isFinite(v))); if (geo) f.push(l + ' ' + k + ' (' + fall + '): Element ' + geo.id + ' ohne gültige Lage');
    } } GS.inhaltFest(null); return { f: [...new Set(f)], n };
  }, [FORMEN, EIGENE]);
  ok('Keine Platzhalter und Rechenreste in Texten', !P.f.length, P.f.length ? P.f.slice(0, 20).join(' | ') + (P.f.length > 20 ? ' … ' + P.f.length : '') : P.n + ' Darstellungen');

  // 4 Neue Texte haben eine englische Fassung
  const en = await p.evaluate(() => [...new Set(GS.I18N.fehlendListe('en').map((x) => x.key + ': ' + x.s))]);
  ok('Texte vollständig übersetzt', !en.length, en.slice(0, 8).join(' | '));

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const schlecht = erg.filter((e) => !e.ok).length; console.log(schlecht ? schlecht + ' Fehler' : 'Alle ' + erg.length + ' bestanden'); process.exit(schlecht ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
