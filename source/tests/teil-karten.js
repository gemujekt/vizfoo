// Teilprüfung: Länder und Kontinente (Geodaten, alle Gebiete, Formate und Designs, schwierige Daten, Bedienung mit Klicks und Tastatur, Empfängerfassung)
//   node tests/teil-karten.js [Pfad zur App] [--edition <ordner>] [--alles]   --alles: jedes Gebiet in jeder Form (rund 1.300 Darstellungen)
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ED = path.resolve(arg('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const APP = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : path.resolve(ED, JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8')).ausgabe);
const ALLES = process.argv.includes('--alles');
let fehler = 0; const ok = (n, b, d) => { console.log((b ? '  ok      ' : '  FEHLER  ') + n + (d ? '  ·  ' + d : '')); if (!b) fehler++; };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-karten-'));

/* läuft in der Seite: Darstellungen bauen und auf Fehler prüfen */
const pruefer = () => {
  const G = GS.GEO; let s = 11; const z = () => (s = (s * 16807) % 2147483647) / 2147483647; window.__K = { n: 0, bef: [] };
  const zahl = (v) => typeof v !== 'number' || isFinite(v);
  __K.pruef = (sz, wer, ohneRahmen) => {
    __K.n++; const P = new Set();
    for (const e of sz.els) {
      if (['x', 'y', 'w', 'h', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'size'].some((k) => !zahl(e[k])) || (e.t === 'path' && e.segs.some((q) => q.slice(1).some((v) => !isFinite(v))))) P.add('keine Zahl ' + e.id);
      if (e.w < 0 || e.h < 0 || e.r < 0) P.add('negativ ' + e.id); if (/~\d+$/.test(e.id) && !/^v:l:/.test(e.id)) P.add('Kennung doppelt ' + e.id); if (e.id === 'fehler') P.add('Aufbau ' + e.text);
      const q = GS.bboxEl(e), rahmen = ohneRahmen && ['titel', 'untertitel', 'quelle'].includes(e.id); if (!rahmen && (q.x < -2 || q.y < -2 || q.x + q.w > sz.W + 2 || q.y + q.h > sz.H + 2)) P.add('außerhalb ' + e.id);
    }
    const T = sz.els.filter((e) => e.t === 'text' && !e.hit && e.text && !(ohneRahmen && ['titel', 'untertitel', 'quelle'].includes(e.id))); T.forEach((e) => { if (e.overflow) P.add('Überlauf ' + e.id); if (e.size < 19.5) P.add('kleine Schrift ' + e.id); });
    const K = T.map((e) => { const w = e.lw || e.w, h = e.size * (e.lines ? e.lines.length : 1) * 0.8; return { id: e.id, w, h, x: e.align === 'center' ? e.x + (e.w - w) / 2 : e.align === 'right' ? e.x + e.w - w : e.x, y: e.va === 'middle' ? e.y + (e.h - h) / 2 : e.y + e.size * 0.2 }; });
    for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) { const a = K[i], c = K[j]; if (Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 3 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 3) P.add('Text auf Text ' + a.id + ' und ' + c.id); }
    if (P.size) __K.bef.push(wer + ': ' + Array.from(P).slice(0, 2).join(', '));
  };
  const wert = (art) => { const v = 20 + 980 * z() ** 2; return art === 'gross' ? 1e9 * z() : art === 'klein' ? z() / 1e4 : art === 'gleich' ? 5 : art === 'null' ? 0 : art === 'negativ' ? Math.round((z() - 0.5) * 200) : art === 'luecken' && z() < 0.4 ? '' : Math.round(v); };
  __K.bau = async (k, gebiet, o) => { o = o || {}; const g = GS.neueGrafik(k), geb = G.gebiet(gebiet); if (k !== 'umrisse') { Object.assign(g.felder, { gebiet, gesamt: '', grenzen: '' }); if (k === 'flaechenkarte') g.felder.einteilung = 'quantil'; g.daten.zeilen = o.zeilen || G.mitglieder(geb || G.gebiet('Welt')).map((x) => [G.name(x)].concat(g.daten.spalten.slice(1).map(() => wert(o.art)))); } else if (o.zeilen) g.daten.zeilen = o.zeilen; Object.assign(g.felder, o.felder || {}); if (o.format) g.format = o.format;
    const sz = await GS.resolve(g, { theme: o.theme || GS.STANDARD, projekt: GS.App.p }); __K.pruef(sz, [k, gebiet, o.art, o.format, o.theme, o.name].filter(Boolean).join(' '), !!o.format); return sz; };
};

(async () => {
  const b = require('./browser-de')(await chromium.launch()), err = [];
  const neu = async (sprache) => { const c = await b.newContext({ viewport: { width: 1500, height: 950 }, acceptDownloads: true }), p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 200)); }); await p.addInitScript((l) => { try { localStorage.setItem('vizfoo-sprache', l); } catch (e) {} }, sprache || 'de'); await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true && window.__kiBereit, null, { timeout: 60000 }); return p; };
  const p = await neu(); await p.evaluate(pruefer);

  /* ------------------------------------------------ Geodaten: unabhängig bekannte Orte liegen im richtigen Land und Bundesland */
  const geo = await p.evaluate(() => {
    const G = GS.GEO, inR = (q, segs) => { let c = false, r = []; const ring = () => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > q[1]) !== (r[j][1] > q[1]) && q[0] < (r[j][0] - r[i][0]) * (q[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; r = []; }; segs.forEach((s) => (s[0] === 'Z' ? ring() : r.push([s[1], s[2]]))); return c; };
    const wo = (geb, lon, lat) => { const K = G.karte(G.gebiet(geb), { x: 0, y: 0, w: 1600, h: 900 }), q = K.P(lon, lat); return K.F.filter((f) => !f.neben && inR(q, f.segs)).map((f) => f.o.code || f.o.iso).join(); };
    const O = [['Afrika', 36.82, -1.29, 'KE'], ['Afrika', 7.49, 9.06, 'NG'], ['Afrika', 38.75, 9.02, 'ET'], ['Afrika', 28.19, -25.75, 'ZA'], ['Afrika', -13.2, 25, 'EH'], ['Europa', 13.4, 52.52, 'DE'], ['Europa', 2.35, 48.86, 'FR'], ['Europa', 34.3, 45.2, 'UA'], ['Europa', 21, 42.6, 'XK'], ['Europa', 37.62, 55.76, 'RU'], ['Asien', 116.4, 39.9, 'CN'], ['Asien', 121, 23.8, 'TW'], ['Asien', 77.2, 28.6, 'IN'], ['Asien', 35.2, 32, 'PS'], ['Südamerika', -47.9, -15.8, 'BR'], ['Nordamerika', -99.13, 19.43, 'MX'], ['Ozeanien', 149.13, -35.28, 'AU'],
      ['Deutschland', 11.58, 48.14, 'BY'], ['Deutschland', 6.96, 50.94, 'NW'], ['Deutschland', 13.4, 52.52, 'BE'], ['Deutschland', 9.99, 53.55, 'HH'], ['Deutschland', 13.07, 52.39, 'BB'], ['Deutschland', 8.68, 50.11, 'HE'], ['USA', -97.74, 30.27, 'TX'], ['USA', -84.39, 33.75, 'GA'], ['USA', -104.99, 39.74, 'CO'], ['Schweiz', 8.54, 47.37, 'ZH'], ['Österreich', 11.39, 47.26, '7'], ['Italien', 9.19, 45.46, '25'], ['Frankreich', 2.35, 48.86, 'IDF'], ['Kanada', -79.38, 43.65, 'ON'], ['Australien', 144.96, -37.81, 'VIC'], ['Brasilien', -46.63, -23.55, 'SP']];
    const falsch = O.map(([g, x, y, k]) => [g, k, wo(g, x, y)]).filter((r) => r[1] !== r[2]), A = G.vorschlaege(), N = (n) => G.mitglieder(G.gebiet(n)).length;
    const dopp = []; G.laender().forEach((l) => { if (!l.regionen) return; ['de', 'code'].forEach((f) => { const v = l.regionen.map((r) => r[f]).filter((x) => x && !/~$/.test(x)); if (new Set(v).size !== v.length) dopp.push(l.iso + ' ' + f); }); });
    return { n: O.length, falsch, laender: G.laender().length, regionen: G.laender().reduce((s, l) => s + (l.regionen ? l.regionen.length : 0), 0), eu: N('EU'), dach: N('DACH'), unklar: A.filter((v) => { const g = G.gebiet(v); return !g || G.name(g) !== v; }), dopp, gebiete: A.length,
      namen: [['Germany', 'DE'], ['DEU', 'DE'], ['de', 'DE'], ['USA', 'US'], ['Côte d’Ivoire', 'CI'], ['Tschechische Republik', 'CZ'], ['Türkiye', 'TR'], ['Holland', 'NL'], ['ÖSTERREICH', 'AT'], ['south korea', 'KR']].filter(([n, k]) => (G.finder(G.gebiet('Welt'))(n) || {}).iso !== k).map((x) => x[0]) };
  });
  ok('Geodaten: Orte im richtigen Land und in der richtigen Region', !geo.falsch.length, geo.falsch.length ? JSON.stringify(geo.falsch) : geo.n + ' Orte');
  ok('Geodaten: Umfang und Gruppen', geo.laender === 236 && geo.regionen > 3300 && geo.eu === 27 && geo.dach === 3, geo.laender + ' Länder und Gebiete, ' + geo.regionen + ' Regionen');
  ok('Geodaten: Namen und Kürzel je Land eindeutig, jeder Vorschlag führt zum gleichnamigen Gebiet', !geo.dopp.length && !geo.unklar.length, geo.dopp.concat(geo.unklar).join(', ') || geo.gebiete + ' Gebiete');
  ok('Namen: deutsch, englisch, ISO-Kürzel und übliche Nebenformen erkannt', !geo.namen.length, geo.namen.join(', '));

  /* Verschmolzene Umrisse: Fläche gleich der Summe der Länder, keine verlorenen Teile */
  const um = await p.evaluate(() => { const G = GS.GEO, A = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; }, fl = (g, u) => Math.abs(GS.sum(G.umriss(g, u).ringe.map(A))), aus = []; let n = 0; G.vorschlaege().map(G.gebiet).filter((g) => g.art !== 'land' && g.kont !== 'AN').forEach((g) => { n++; const soll = GS.sum(G.mitglieder(g).map((l) => fl({ id: 'l-' + l.iso, art: 'land', land: l }))); if (Math.abs(fl(g) / soll - 1) > 0.03) aus.push(G.name(g)); }); const e = G.gebiet('Europa'), a = G.gebiet('Asien'); return { n, aus, ural: +((fl(e, true) + fl(a, true)) / (fl(e) + fl(a))).toFixed(2) }; });
  ok('Umrisse: Fläche entspricht der Summe der Länder, Trennung am Ural verliert nichts', !um.aus.length && Math.abs(um.ural - 1) < 0.03, um.aus.join(', ') || um.n + ' Gebiete, Verhältnis ' + um.ural);

  /* ------------------------------------------------ Darstellungen */
  const bilder = await p.evaluate(async (alles) => {
    const G = GS.GEO, F = ['flaechenkarte', 'mengenkarte', 'anteilkarte', 'verlaufkarte', 'landprofil'], out = {}, teil = async (name, f) => { __K.n = 0; __K.bef = []; await f(); out[name] = { n: __K.n, bef: __K.bef.slice(0, 6), z: __K.bef.length }; };
    const A = G.vorschlaege(), wahl = alles ? A : A.filter((v, i) => G.gebiet(v).art !== 'land' || i % 9 === 0);
    await teil('gebiete', async () => { for (const v of wahl) for (const k of alles || G.gebiet(v).art !== 'land' ? F : ['flaechenkarte', 'landprofil']) if (k !== 'landprofil' || G.gebiet(v).art === 'land') await __K.bau(k, v); });
    await teil('formate', async () => { for (const f of Object.keys(GS.FORMATE)) for (const k of F.concat('umrisse')) await __K.bau(k, k === 'landprofil' ? 'Deutschland' : 'Europa', { format: f }); });
    await teil('designs', async () => { for (const t of Object.keys(GS.THEMES)) for (const k of F.concat('umrisse')) await __K.bau(k, k === 'landprofil' ? 'Frankreich' : 'Asien', { theme: t }); });
    await teil('daten', async () => { for (const art of ['gross', 'klein', 'gleich', 'null', 'negativ', 'luecken']) for (const k of F) await __K.bau(k, k === 'landprofil' ? 'Italien' : 'Europa', { art });
      for (const k of F) { await __K.bau(k, 'Italien', { zeilen: [], name: 'leer' }); await __K.bau(k, 'Italien', { zeilen: [['Sizilien', 5, 5, 5, 5, 5, 5, 5]], name: 'eine Zeile' }); await __K.bau(k, 'Italien', { zeilen: [['Unbekannt', 5, 5, 5], ['', 1, 1], ['Deutschland', 4, 4, 4]], name: 'unbekannt' }); await __K.bau(k, 'Atlantis', { name: 'Gebiet unbekannt' }); }
      await __K.bau('umrisse', 'Welt', { zeilen: [['EU', 5, '', 2], ['Atlantis', 1, 1, 1], ['Kenia', -5, 3, 3]], name: 'gemischt' }); await __K.bau('umrisse', 'Welt', { zeilen: ['Monaco', 'Russland', 'Kiribati', 'USA', 'Chile', 'Vatikanstadt', 'Welt', 'Antarktis'].map((x) => [x, 1, 2, 3]), name: 'extrem' }); });
    return out;
  }, ALLES);
  Object.entries({ gebiete: 'Gebiete: Aufbau ohne Überlauf und Überdeckung', formate: 'Formate und Folienanteile', designs: 'alle Designs der Edition', daten: 'schwierige Daten: leer, null, negativ, riesig, Lücken, unbekannte Namen' }).forEach(([k, n]) => ok('Darstellungen, ' + n, !bilder[k].z, bilder[k].z ? bilder[k].z + ' mit Befund: ' + bilder[k].bef.join(' | ') : bilder[k].n + ' Darstellungen'));

  /* Rechnen: Klassen, Anteile, Veränderung, Umrechnung */
  const re = await p.evaluate(async () => {
    const o = {}, sp = [{ k: 'land', label: 'Land', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], txt = (sz, id) => (sz.els.find((e) => e.id === id) || {}).text;
    let sz = await __K.bau('flaechenkarte', 'Benelux', { zeilen: [['Belgien', 10], ['Niederlande', 20], ['Luxemburg', 30]], felder: { einteilung: 'eigene', grenzen: '15; 25', einheit: '%', dec: 0 } }); o.klassen = [0, 1, 2].map((i) => txt(sz, 'lk:n' + i)).join(); o.farben = new Set(['BE', 'NL', 'LU'].map((k) => sz.els.find((e) => e.id === 'l:' + k).fill)).size; o.median = txt(sz, 'rl:k');
    sz = await __K.bau('flaechenkarte', 'DACH', { zeilen: [['Deutschland', 83132.799]], felder: { bezug: 'einwohner', dec: 2, einheit: '' } }); o.jeEinwohner = txt(sz, 'rl:w:DE');
    sz = await __K.bau('mengenkarte', 'DACH', { zeilen: [['Deutschland', 60, 50], ['Österreich', 30, 40], ['Schweiz', 10, 0]], felder: { top: 1, einheit: '' } }); o.anteil = txt(sz, 'kern'); o.zeile = ['DE', 'AT', 'CH'].map((k) => txt(sz, 'rl:w:' + k)).join(' | '); const r = (k) => sz.els.find((e) => e.id === 'k:' + k).r; o.flaeche = +(r('DE') ** 2 / r('AT') ** 2).toFixed(2);
    sz = await __K.bau('anteilkarte', 'DACH', { zeilen: [['Deutschland', 50, 30, 20], ['Schweiz', 1, 1, 2]] }); o.ringe = txt(sz, 'b:p:DE:online') + ' ' + txt(sz, 'b:p:CH:direkt');
    sz = await __K.bau('verlaufkarte', 'DACH', { zeilen: [['Deutschland', 100, '', 120, 130, 140, 150, 150], ['Schweiz', 200, 190, 180, 170, 160, 150, 100]] }); o.verlauf = txt(sz, 'v:d:DE') + ' ' + txt(sz, 'v:d:CH') + ' ' + txt(sz, 'v:s:DE');
    sz = await __K.bau('flaechenkarte', 'Italien', { zeilen: [['Sizilen', 5], ['Kenia', 3], ['Toskana', 4]] }); o.warn = sz.warn.join(' ');
    /* Zeitregler */
    const g = GS.neueGrafik('flaechenkarte'); g.felder.gebiet = 'Benelux'; g.daten = { spalten: [sp[0], { k: 'periode', label: 'Jahr', typ: 'periode' }, sp[1]], zeilen: [['Belgien', '2025', 1], ['Belgien', '2026', 9]] }; o.perioden = (await GS.resolvePerioden(g, { theme: GS.STANDARD, projekt: GS.App.p })).map((x) => x.periode + '=' + txt(x.szene, 'rl:w:BE')).join();
    return o;
  });
  ok('Rechnen: Klassen, Farben und Median', re.klassen === '1,1,1' && re.farben === 3 && /Median 20 %, 3 Länder/.test(re.median), JSON.stringify([re.klassen, re.farben, re.median]));
  ok('Rechnen: je 1.000 Einwohner', /^1,00/.test(re.jeEinwohner), re.jeEinwohner);
  ok('Rechnen: Anteile, Veränderung zum Vorjahr, Kreisfläche', re.anteil === '60 %' && /60 \(60 %\)\s+▲ 20 %/.test(re.zeile) && /30 \(30 %\)\s+▼ 25 %/.test(re.zeile) && /10 \(10 %\)\s+▲ neu/.test(re.zeile) && Math.abs(re.flaeche - 2) < 0.03, JSON.stringify([re.anteil, re.zeile, re.flaeche]));
  ok('Rechnen: Anteile im Ring und Verlauf mit Lücke', re.ringe === '50 % 50 %' && re.verlauf === '▲ 50 % ▼ 50 % 100', re.ringe + '; ' + re.verlauf);
  ok('Hinweise: Tippfehler mit Vorschlag, Name außerhalb des Gebiets', /Sizilen \(gemeint: Sizilien\?\)/.test(re.warn) && /Kenia/.test(re.warn), re.warn);
  ok('Zeitregler: Werte je Periode', re.perioden === '2025=1,2026=9' || /2025=1\D.*2026=9/.test(re.perioden), re.perioden);

  /* ------------------------------------------------ Bedienung: Klicks und Tastatur wie ein Anwender */
  const st = (f, a) => p.evaluate(f, a), warte = (ms) => p.waitForTimeout(ms);
  await st(() => GS.App.projektVorlagen()); await p.waitForSelector('.pv [data-pv="laender"]'); await p.click('.pv input[value="neu"]'); await p.click('.pv [data-pv="laender"]'); await p.click('.dlg-fuss .btn.primaer'); await warte(900);
  ok('Projektvorlage „Länder und Kontinente“ legt sechs Grafiken an', (await st(() => GS.App.p.grafiken.map((g) => g.modul).join())) === 'flaechenkarte,mengenkarte,anteilkarte,verlaufkarte,umrisse,landprofil');
  await p.click('[data-act="tab"][data-t="inhalt"]'); const feld = p.locator('.inspektor input[data-pfad="felder.gebiet"]'); await feld.waitFor();
  const liste = await feld.evaluate((e) => ({ n: e.list ? e.list.options.length : 0, kenia: e.list && Array.from(e.list.options).some((o) => o.value === 'Kenia') }));
  await feld.fill('Kenia'); await p.keyboard.press('Tab'); await warte(700);
  ok('Feld „Gebiet“: Vorschlagsliste und Wechsel per Tastatur', liste.n > 260 && liste.kenia && (await st(() => GS.App.g().felder.gebiet)) === 'Kenia' && (await p.locator('.buehne [data-id^="gr:KE-"], [data-id^="gr:KE-"]').count()) >= 8, liste.n + ' Vorschläge');
  await p.click('[data-act="tab"][data-t="daten"]'); await p.click('[data-act="orte-eintragen"]'); await warte(700);
  const nach = await st(() => GS.App.g().daten.zeilen.map((z) => z[0])); await p.click('[data-act="undo"]'); await warte(500); const zurueck = await st(() => GS.App.g().daten.zeilen.length); await p.click('[data-act="redo"]'); await warte(500);
  ok('„Länder eintragen“: alle Regionen, rückgängig und wiederholen', nach.length === 8 && nach.includes('Nairobi') && zurueck === 41 && (await st(() => GS.App.g().daten.zeilen.length)) === 8, nach.length + ' Zeilen, rückgängig ' + zurueck);
  /* Werte tippen, danach einen Block aus Excel einfügen */
  const zelle = (r, c) => p.locator('.inspektor table.daten [data-act-input="zelle"][data-r="' + r + '"][data-c="' + c + '"]');
  await zelle(3, 1).fill('12,5'); await warte(400); const getippt = await st(() => GS.App.g().daten.zeilen[3][1]);
  await zelle(0, 1).focus(); await st(() => { const e = document.activeElement, dt = new DataTransfer(); dt.setData('text/plain', '10\n20\n30\n40,5\n50\n60\n70\n80\n'); e.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }); await warte(800);
  const werte = await st(() => GS.App.g().daten.zeilen.map((z) => z[1]).join()); ok('Werte tippen und aus Excel einfügen', getippt === 12.5 && werte === '10,20,30,40.5,50,60,70,80', getippt + ' / ' + werte);
  await p.click('[data-act="p-ende"]'); await warte(600);
  const ziel = p.locator('[data-id^="l:KE-"]').first(); const bx = await ziel.boundingBox(); let tip = '';
  for (const [fx, fy] of [[0.5, 0.5], [0.4, 0.4], [0.6, 0.6], [0.5, 0.3]]) { await p.mouse.move(bx.x + bx.width * fx, bx.y + bx.height * fy); await warte(120); tip = await st(() => { const t = document.querySelector('.gs-tip:not([hidden])'); return t ? t.innerText.replace(/\n/g, ' ') : ''; }); if (tip) break; }
  ok('Hinweis beim Darüberfahren nennt Region, Wert und Rang', /Rang \d von 8/.test(tip), tip);
  /* unbekanntes Gebiet: verständliche Meldung statt leerer Fläche */
  await p.click('[data-act="tab"][data-t="inhalt"]'); await feld.fill('Atlantis'); await p.keyboard.press('Tab'); await warte(700);
  const meld = await st(async () => (await GS.resolve(GS.App.g(), { theme: GS.STANDARD, projekt: GS.App.p })).warn.join(' ')); ok('Unbekanntes Gebiet: verständliche Meldung', /Atlantis/.test(meld) && /Kontinente/.test(meld), meld.slice(0, 90)); await feld.fill('Kenia'); await p.keyboard.press('Tab'); await warte(500);
  /* Abspielen: jeder Schritt zeigt etwas Neues */
  const schritte = await st(async () => { const A = GS.App, aus = []; for (const g of A.p.grafiken) { const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: A.p }); const n = sz.steps.map((_, k) => sz.els.filter((e) => e.st === k).length); if (n.slice(0, -1).some((x) => !x) || sz.steps.some((s) => !s.titel)) aus.push(g.modul + ' ' + n.join('/')); } return aus; }); ok('Animation: jeder Schritt hat Titel und neue Elemente', !schritte.length, schritte.join(', '));
  /* Speichern und Wiederöffnen */
  const datei = path.join(TMP, 'gespeichert.html'); fs.writeFileSync(datei, await st(() => GS.App.serialisieren())); const p2 = await b.newPage(); p2.on('pageerror', (e) => err.push(e.message)); await p2.goto('file://' + datei); await p2.waitForFunction(() => window.__gsBereit === true);
  ok('Speichern und Wiederöffnen erhält Gebiet und Werte', (await p2.evaluate(() => [GS.App.p.grafiken[0].felder.gebiet, GS.App.p.grafiken[0].daten.zeilen.length, GS.App.p.grafiken.length].join())) === 'Kenia,8,6'); await p2.close();
  /* Empfängerfassung unter ihrer Sicherheitsrichtlinie */
  const html = await st(async () => { const A = GS.App, alt = A.download; let t = ''; A.download = (x) => { t = x; }; try { await GS.Export.html({ welche: 'alle', stufe: 'texte', start: 'klick' }); } finally { A.download = alt; } return t ? await t.text() : ''; }); const emp = path.join(TMP, 'empfaenger.html'); fs.writeFileSync(emp, html);
  const ev = err.length, p3 = await b.newPage({ viewport: { width: 1400, height: 900 } }); p3.on('pageerror', (e) => err.push('Empfänger: ' + e.message)); p3.on('console', (m) => { if (m.type() === 'error') err.push('Empfänger: ' + m.text().slice(0, 160)); }); await p3.goto('file://' + emp); await p3.waitForFunction(() => window.__gsBereit === true); await p3.waitForTimeout(800);
  ok('Empfängerfassung zeigt die Karte ohne Fehler', html.length > 1e6 && err.length === ev && (await p3.locator('[data-id^="gr:KE-"]').count()) >= 8, Math.round(html.length / 1024) + ' KB'); await p3.close();
  /* PowerPoint: eine Form je Land, Eckenradien im zulässigen Bereich, keine unlesbaren Zahlen */
  const pp = await st(async () => { const A = GS.App, alt = A.download; let x = null; A.download = (q) => { x = q; }; try { await GS.Export.pptx({ welche: 'alle', ablauf: 'anim', pstart: 'klick', scale: 1 }); } finally { A.download = alt; } const z = await JSZip.loadAsync(x), n = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)); let radius = 0, formen = 0, nan = 0; for (const f of n) { const t = await z.file(f).async('string'); (t.match(/name="adj" fmla="val -?\d+"/g) || []).forEach((q) => { const v = +/-?\d+/.exec(q.slice(16))[0]; if (v < 0 || v > 50000) radius++; }); formen += (t.match(/<a:custGeom>/g) || []).length; nan += (t.match(/NaN|undefined/g) || []).length; } return { n: n.length, radius, formen, nan }; });
  ok('PowerPoint: Form je Land, zulässige Eckenradien, keine unlesbaren Zahlen', pp.n >= 6 && !pp.radius && !pp.nan && pp.formen > 200, JSON.stringify(pp));
  /* KI-Anbindung: Beschreibung, Schreiben, Prüfen */
  const ki = await st(async () => { const V = window.vizfoo, o = {}; o.modul = JSON.stringify((await V.aufruf('vizfoo_modul', { modul: 'flaechenkarte' })).daten || {}); const r = await V.aufruf('vizfoo_schreiben', { modus: 'anhaengen', grafiken: [{ modul: 'folie', titel: 'Kenia liegt vor Uganda', quelle: 'Test', kennzeichnung: '', aufteilung: '1-1', teile: [{ feld: 1, modul: 'flaechenkarte', titel: 'Karte', felder: { gebiet: 'Ostafrika', einheit: '%' }, daten: { spalten: [{ k: 'land', label: 'Land', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], zeilen: [['Kenya', 7], ['Uganda', 5], ['TZ', 3]] } }, { feld: 2, modul: 'textblock', titel: 'Text', felder: { text: 'Neben der Karte.' } }] }] }); o.fehler = r.fehler || ''; const g = GS.App.p.grafiken[GS.App.p.grafiken.length - 1], sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p }); o.formen = sz.els.filter((e) => /:l:(KE|UG|TZ)$/.test(e.id)).length; o.warn = sz.warn.join(' '); return o; });
  ok('KI-Anbindung: Modul beschrieben, Karte als Teil einer Folie geschrieben', /gebiet/.test(ki.modul) && !ki.fehler && ki.formen === 3 && !ki.warn, [ki.fehler, ki.formen, ki.warn].join(' '));

  /* ------------------------------------------------ Englisch */
  const pe = await neu('en'); await pe.evaluate(pruefer);
  const en = await pe.evaluate(async () => { const G = GS.GEO, o = {}; o.namen = [G.name(G.land('DE')), G.name(G.gebiet('Europa')), G.name(G.land('DE').regionen.find((r) => r.code === 'BY'))].join(); GS.I18N.protokoll = true; GS.I18N.fehlend = new Map(); for (const k of ['flaechenkarte', 'mengenkarte', 'anteilkarte', 'verlaufkarte', 'umrisse', 'landprofil']) { const g = GS.neueGrafik(k), sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: GS.App.p }); __K.pruef(sz, k); if (sz.warn.length) __K.bef.push(k + ': ' + sz.warn[0]); } o.bef = __K.bef; o.fehlend = Array.from(GS.I18N.fehlend.keys()).map((x) => x.split('\u0001').slice(1).join(': ')); return o; });
  ok('Englisch: Namen, Beispiele ohne Überlauf und ohne fehlende Übersetzung', en.namen === 'Germany,Europe,Bavaria' && !en.bef.length && !en.fehlend.length, [en.namen].concat(en.bef, en.fehlend.slice(0, 5)).join(' | '));
  ok('Keine Laufzeitfehler', !err.length, Array.from(new Set(err)).slice(0, 3).join(' | '));
  await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(fehler ? fehler + ' Fehler' : 'alles in Ordnung'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
