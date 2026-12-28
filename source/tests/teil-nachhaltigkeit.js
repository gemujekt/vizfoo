// Teilprüfung: Nachhaltigkeit und Energie (15 Formen): Rechenproben von Hand, Schrittpläne, Designs, Formate, Folienteile, schwierige Daten, Englisch, PowerPoint
//   node tests/teil-nachhaltigkeit.js [Pfad zur App] [--edition <ordner>]
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ED = path.resolve(arg('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const APP = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : path.resolve(ED, JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8')).ausgabe);
/* Titel und Quelle in halber Breite: nur in der neutralen Edition streng; Editionen mit breiterer Schrift kürzen die Quelle dort auch bei vielen bestehenden Formen */
const STRENG = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8')).id === 'neutral';
let fehler = 0; const ok = (n, b, d) => { console.log((b ? '  ok      ' : '  FEHLER  ') + n + (d ? '  ·  ' + d : '')); if (!b) fehler++; };

/* läuft in der Seite: Darstellungen bauen und auf Fehler prüfen */
const pruefer = () => {
  const zahl = (v) => typeof v !== 'number' || isFinite(v), rahmen = ['titel', 'untertitel', 'quelle', 'kennz'];
  const R = window.__R = { K: GS.MODUL_ORDER.filter((k) => GS.MODULE[k].gruppe === 'nachhaltigkeit') };
  R.szene = (g, theme) => GS.resolve(g, { theme: theme || GS.STANDARD, projekt: GS.App.p });
  /* Befunde einer Szene; Titel, Untertitel und Quelle des langen Beispiels zählen nur auf Wunsch */
  R.befund = (sz, mitRahmen) => {
    const P = new Set(), E = sz.els.filter((e) => mitRahmen || !rahmen.includes(e.id));
    E.forEach((e) => {
      if (['x', 'y', 'w', 'h', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'size'].some((k) => !zahl(e[k])) || (e.segs || []).some((q) => q.slice(1).some((v) => !isFinite(v))) || (e.pts || []).some((q) => !isFinite(q[0]) || !isFinite(q[1]))) P.add('keine Zahl ' + e.id);
      if (e.w < 0 || e.h < 0 || e.r < 0) P.add('negativ ' + e.id); if (/~\d+$/.test(e.id)) P.add('Kennung doppelt ' + e.id); if (e.id === 'fehler') P.add('Aufbau ' + e.text);
      const q = GS.bboxEl(e); if (q.x < -2 || q.y < -2 || q.x + q.w > sz.W + 2 || q.y + q.h > sz.H + 2) P.add('außerhalb ' + e.id); if (e.t === 'text' && /\b(NaN|undefined|Infinity)\b|\{[a-z]+\}/.test(e.text || '')) P.add('unlesbar ' + e.id);
    });
    const T = E.filter((e) => e.t === 'text' && e.text); T.forEach((e) => { if (e.overflow) P.add('Überlauf ' + e.id); if (e.hart) P.add('Silbe getrennt ' + e.id); if (e.size < 19.5) P.add('kleine Schrift ' + e.id); });
    const B = T.map((e) => { const w = e.lw || e.w, h = e.size * (e.lines ? e.lines.length : 1) * 0.8; return { id: e.id, w, h, x: e.align === 'center' ? e.x + (e.w - w) / 2 : e.align === 'right' ? e.x + e.w - w : e.x, y: e.va === 'middle' ? e.y + (e.h - h) / 2 : e.y + e.size * 0.2 }; });
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], c = B[j]; if (Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 3 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 3) P.add('Text auf Text ' + a.id + ' und ' + c.id); }
    return Array.from(P).slice(0, 3);
  };
  /* Form mit eigenen Zeilen und Feldern bauen; reihen: Namen freier Zahlenspalten. Texte ohne geschützte Leerzeichen */
  R.bau = async (k, zeilen, felder, o) => {
    o = o || {}; const g = GS.neueGrafik(k); g.titel = 'T'; g.untertitel = ''; if (o.format) g.format = o.format;
    if (o.reihen) { const s0 = g.daten.spalten.filter((s) => s.typ !== 'zahl'); g.daten.spalten = s0.concat(o.reihen.map((n, i) => ({ k: 'r' + i, label: n, typ: 'zahl' }))); }
    g.daten.zeilen = zeilen; Object.assign(g.felder, felder || {}); const sz = await R.szene(g), el = (id) => sz.els.find((e) => e.id === id);
    return { sz, el, warn: sz.warn, t: (id) => String((el(id) || {}).text || '').replace(/\u00A0/g, ' '), texte: sz.els.filter((e) => e.t === 'text').map((e) => String(e.text).replace(/\u00A0/g, ' ')) };
  };
};

(async () => {
  const b = require('./browser-de')(await chromium.launch()), err = [], t0 = Date.now();
  const neu = async (sprache) => { const c = await b.newContext({ viewport: { width: 1500, height: 950 } }), p = await c.newPage(); p.on('pageerror', (e) => err.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 200)); }); await p.addInitScript((l) => { try { localStorage.setItem('vizfoo-sprache', l); } catch (e) {} }, sprache || 'de'); await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 }); await p.evaluate(pruefer); await p.evaluate((l) => { GS.inhaltFest(l); }, sprache || 'de'); return p; };
  const [p, p2, p3, pe] = await Promise.all([neu(), neu(), neu(), neu('en')]);

  /* ------------------------------------------------ Rechenproben: Sollwerte von Hand gerechnet, nicht mit der Formel des Moduls */
  const rechne = async (name, fn) => { const r = await p.evaluate('(async()=>{const F=[],gleich=(n,ist,soll)=>{const g=typeof soll==="number"?Math.abs(ist-soll)<=Math.max(0.02,Math.abs(soll)*0.004):ist===soll;if(!g)F.push(n+": "+ist+" statt "+soll)},hat=(n,text,teil)=>{if(!String(text).includes(teil))F.push(n+": „"+teil+"“ fehlt in „"+text+"“")};await (' + fn.toString() + ')(window.__R,gleich,hat);return F})()').catch((e) => ['Abbruch: ' + e.message.slice(0, 200)]); ok(name, !r.length, r.join(' | ')); };

  /* Schwellen 3 und 3. A (4|4) beide; B (3|1) genau auf der Schwelle zählt schon; C (1|5) nur finanziell; D (2,9|2,9) knapp darunter */
  await rechne('Wesentlichkeit: eine der beiden Schwellen genügt, die Schwelle selbst zählt', async (R, gleich, hat) => {
    const r = await R.bau('wesentlichkeit', [['A', 'E1', 'Umwelt', 4, 4], ['B', 'E2', 'Umwelt', 3, 1], ['C', 'S1', 'Soziales', 1, 5], ['D', 'G1', 'Führung', 2.9, 2.9]], { sw: 3, sf: 3, max: 5 });
    hat('Kernsatz', r.t('kern'), '3 von 4 Themen sind wesentlich: 1 in beide Richtungen, 1 nur wegen ihrer Auswirkung, 1 nur finanziell.'); hat('knapp', r.t('kern'), 'Knapp darunter und zu begründen: D.'); hat('Kürzel', r.t('pt:0'), 'E1 A');
  });
  /* 60 + 20 + 10 + 10 = 100, Vorjahr 80 + 20 + 10 + 10 = 120: 100/120 = −16,7 %. Scope 3 = 60 + 10 = 70 %. Kategorie 11 liegt nachgelagert, auch wenn „3 vor“ dabeisteht */
  await rechne('Emissionen: Anteile, Vorjahr, Kategorie entscheidet über vor- und nachgelagert, zweiter Scope-2-Wert getrennt', async (R, gleich, hat) => {
    const r = await R.bau('emissionsquellen', [['Waren', '3 vor', 1, 60, 80], ['Gas', '1', '', 20, 20], ['Strom', '2', '', 10, 10], ['Nutzung', '3 vor', 11, 10, 10]], { einheit: 't', dec: 0, s2art: 'markt', s2wert: 15 });
    hat('Summe', r.t('kern'), 'Zusammen 100 t, −16,7 % zum Vorjahr.'); hat('Scope 3', r.t('kern'), '70 % entfallen auf Scope 3'); gleich('Block nachgelagert', r.t('n:2:0'), '3.11 Nutzung'); hat('Meldung', r.warn.join(), 'es gilt die Nummer: Nutzung'); gleich('Scope 2', r.t('s2'), 'Scope 2 standortbezogen: 15 t');
    const f = r.el('a:0').w + 4, s = f + r.el('a:1').w + 4 + r.el('a:2').w + 4; gleich('Breite Lieferkette', f / s, 0.6); gleich('Balken Strom zu Waren', r.el('b:1:1').w / r.el('b:0:0').w, 10 / 60);
    const l = await R.bau('emissionsquellen', [['Waren', '3 vor', 1, 60, ''], ['Gas', '1', '', 40, 50]], { einheit: 't', dec: 0 }); hat('Lücke im Vorjahr zählt nicht als null', l.t('kern'), '−20,0 % zum Vorjahr'); /* nur Gas vergleichbar: 40/50 */
  });
  /* 100 ohne Wachstum; M1 −20 (2026 bis 2028), M2 −10 (2028 bis 2030). 2030: 100 − 30 = 70, Ziel 60: Lücke 10, −30 %. 2028: 100 − 20 = 80 unter dem Zwischenziel 85. Zertifikate über 10 ändern nichts */
  await rechne('Minderungspfad: Lücke brutto, Zwischenziel, Zertifikate zählen nicht', async (R, gleich, hat) => {
    const F = { j0: 2026, j1: 2030, start: 100, trend: 0, ziel: 60, einheit: 't', basis: '', zwischen: '2028: 85', zert: 10 }, r = await R.bau('minderungspfad', [['M1', 2026, 2028, 20], ['M2', 2028, 2030, 10]], F), s = r.t('kern');
    hat('Ergebnis', s, 'auf 70 t (−30 % gegenüber 2026)'); hat('Lücke', s, 'Zum Ziel von 60 fehlen 10 t'); hat('Zwischenziel', s, 'Das Zwischenziel für 2028 wird mit 80 erreicht.'); hat('Zertifikate', s, 'Zertifikate über 10 t sind nicht angerechnet');
    const o = await R.bau('minderungspfad', [['M1', 2026, 2028, 20], ['M2', 2028, 2030, 10]], Object.assign({}, F, { basis: '2020: 140', zert: '' })); hat('Basisjahr', o.t('kern'), '(−50 % gegenüber 2020)'); /* 70 von 140 */
  });
  /* 100 je Jahr, Budget 250: nach zwei Jahren 200, im dritten Jahr (2028) verbraucht. Mit 200 ebenfalls 2028, mit 300 erst 2029. Geradlinig reicht 100 + 75 + 50 + 25 = 250: 25 weniger je Jahr, ab 2030 null */
  await rechne('Restbudget: Jahr, Unsicherheit und reichender Pfad', async (R, gleich, hat) => {
    const r = await R.bau('restbudget', [2026, 2027, 2028, 2029, 2030].map((j) => [String(j), 100]), { budget: 250, spanne: 50, einheit: 't', herkunft: 'Test' }, { reihen: ['Heute'] });
    hat('Jahr', r.t('kern'), 'Heute: Das Budget ist 2028 verbraucht, mit Unsicherheit 2028 bis 2029.'); hat('Pfad', r.t('kern'), 'jedes Jahr 25 t einspart und ab 2030 nichts mehr ausstößt'); gleich('Herkunft', r.t('her'), 'Budget: Test');
    /* Stützjahre 2025, 2030, 2035, 2040 mit je 120: Budget 900 ist nach 7,5 Jahren verbraucht, also 2032. Pfad 120, 90, 40, 0 geradlinig aufgefüllt: 120+114+108+102+96+90+80+70+60 = 840 bis 2033, + 50 = 890, + 40 = 930: 2035 */
    const f5 = await R.bau('restbudget', [['2025', 120, 120], ['2030', 120, 90], ['2035', 120, 40], ['2040', 120, 0]], { budget: 900, spanne: '', einheit: 't', herkunft: '' }, { reihen: ['Heute', 'Plan'] }); hat('Fünfjahresschritte', f5.t('kern'), 'Heute: Das Budget ist 2032 verbraucht. Plan: Das Budget ist 2035 verbraucht.'); hat('Fünfjahresschritte: Meldung', f5.warn.join(), '12 fehlende Jahre'); gleich('nur eingetragene Jahre als Punkte', f5.el('v:1').pts.length, 4);
    const ab = await R.bau('restbudget', [['2030', 100], ['2029', 100], ['2028', 100]], { budget: 250, spanne: '', einheit: 't' }, { reihen: ['Heute'] }); hat('absteigende Jahre', ab.t('kern'), 'ist 2030 verbraucht');
    /* Schreibweisen: Zwischenjahre heißen wie ihre Nachbarn, Zusätze an einzelnen Jahren wandern nicht mit. 100 je Jahr, Budget 250: im dritten Jahr verbraucht */
    for (const [z, soll] of [[['2025/26', '2028/29', '2030/31'], '2027/28'], [['FY05', 'FY08', 'FY10'], 'FY07'], [['FY25', 'FY28', 'FY30'], 'FY27'], [['2025 (Ist)', '2028e', '2030*'], '2027'], [['Ist 2025', 'Plan 2028', 'Plan 2030'], '2027'], [['Jahr 1', 'Jahr 4', 'Jahr 5'], 'Jahr 3']]) { const q = await R.bau('restbudget', z.map((j) => [j, 100]), { budget: 250, spanne: '', einheit: 't' }, { reihen: ['Heute'] }); hat('Jahre ' + z[0], q.t('kern'), 'Das Budget ist ' + soll + ' verbraucht'); if (/lesbar/.test(q.warn.join())) F.push('unnötige Meldung ' + z[0]); }
    const wort = await R.bau('restbudget', [['erstes', 100], ['zweites', 100], ['drittes', 100]], { budget: 250, spanne: '', einheit: 't' }, { reihen: ['Heute'] }); hat('nicht lesbare Jahre: Meldung', wort.warn.join(), 'jede Zeile als ein Jahr');
    const l = await R.bau('restbudget', [['2026', 100], ['2027', ''], ['2028', 100], ['2029', 100]], { budget: 250, einheit: 't', spanne: '' }, { reihen: ['Heute'] }); hat('fehlendes Jahr wird nicht als null gezählt', l.t('kern'), 'ist 2028 verbraucht'); hat('Meldung', l.warn.join(), 'Ein fehlendes Jahr');
  });
  /* Pfad geradlinig 40 (2026) auf 20 (2030): 40, 35, 30, 25, 20. A 45: heute. B 32: 2027 noch darunter, 2028 (30) darüber. C 33, ab 2028 nur 10: nie. Mit 10 % Rückgang: B 32 · 0,9² = 25,9 (30), · 0,9³ = 23,3 (25), · 0,9⁴ = 21,0 (20): erst 2030 */
  await rechne('Gebäudepfad: erstes Jahr über dem Pfad, Sanierung, jährlicher Rückgang', async (R, gleich, hat) => {
    const Z = [['A', 45, 100, '', ''], ['B', 32, 300, '', ''], ['C', 33, 600, 2028, 10]], F = { j0: 2026, j1: 2030, pfad: '2026: 40; 2030: 20', rueck: '', stich: 2029, einheit: 'kg' }, r = await R.bau('gebaeudepfad', Z, F);
    gleich('A', r.t('zj:0'), 'heute'); gleich('B', r.t('zj:1'), '2028'); gleich('C', r.t('zj:2'), 'nicht bis 2030'); hat('Kernsatz', r.t('kern'), '2 von 3 Gebäuden liegen vor 2029 über dem Pfad, das sind 40 % der Fläche.'); /* 100 + 300 von 1000 */
    const q = await R.bau('gebaeudepfad', Z, Object.assign({}, F, { rueck: 10 })); hat('B mit Rückgang', q.t('zn:1') + ' ' + q.t('zj:1'), 'B 2030');
  });
  /* zehn Werte zu je 10 Stunden: 100 und neunmal 50 kW. Arbeit (100 + 450) · 10 = 5.500 kWh = 5,5 MWh; / 100 kW = 55 Stunden. Kappung auf 80: 20 kW · 10 Euro = 200 Euro; 200 von 5.500 kWh = 3,6 % */
  await rechne('Dauerlinie: Vollbenutzungsstunden, Arbeit, Ersparnis der Kappung', async (R, gleich, hat) => {
    const r = await R.bau('dauerlinie', [[50], [100]].concat(Array.from({ length: 8 }, () => [50])), { stunden: 100, kappen: 80, preis: 10, einheit: 'kW' });
    gleich('Stunden', r.t('rv:0'), '55'); gleich('Arbeit', r.t('rv:1'), '5,5 MWh'); gleich('Ersparnis', r.t('rv:2'), '200 Euro'); hat('Kernsatz', r.t('kern'), 'nur in 10 Stunden (10,0 % des Jahres). Eine Kappung um 20 kW spart 200 Euro'); hat('Energie', r.t('kern'), 'nur 3,6 % der Energie');
    const m = await R.bau('dauerlinie', Array.from({ length: 10 }, () => [2]), { stunden: 1000, kappen: '', preis: 0, einheit: 'MW' }); gleich('MW ergibt GWh', m.t('rv:1'), '2,0 GWh');
    /* dieselbe Last in MW, GW und in Kleinschreibung: 20 kW · 10 Euro bleiben 200 Euro */
    for (const [e, t] of [['MW', 1000], ['mw', 1000], ['GW', 1e6]]) { const q = await R.bau('dauerlinie', [[50], [100]].concat(Array.from({ length: 8 }, () => [50])).map((z) => [z[0] / t]), { stunden: 100, kappen: 80 / t, preis: 10, einheit: e }); gleich('Ersparnis in ' + e, q.t('rv:2'), '200 Euro'); hat('Kernsatz in ' + e, q.t('kern'), 'spart 200 Euro'); if (/kappung um 0 /i.test(q.t('kern')) || /Last 0 |Grundlast 0 /.test(q.t('kern'))) F.push(e + ' auf 0 gerundet: ' + q.t('kern')); if (e === 'mw') gleich('mw ergibt MWh-Staffel', q.t('rv:1'), '0,0 GWh'); }
    const mw = await R.bau('dauerlinie', [[1.95], [1.2]].concat(Array.from({ length: 8 }, () => [0.8])), { stunden: 100, kappen: 1.7, preis: 100, einheit: 'MW' }); hat('MW mit Nachkommastellen', mw.t('kern'), 'Höchste Last 1,95 MW, Grundlast 0,8 MW'); hat('250 kW · 100 Euro', mw.t('kern'), 'um 0,25 MW spart 25.000 Euro');
    for (const e of ['', 'Kilowatt', 'kW (el.)', 'kWh/h']) { const q = await R.bau('dauerlinie', [[50], [100]].concat(Array.from({ length: 8 }, () => [50])), { stunden: 100, kappen: 80, preis: 10, einheit: e }); gleich('Ersparnis bei Einheit „' + e + '“', q.t('rv:2'), '200 Euro'); }
    const ps = await R.bau('dauerlinie', [[50], [100]].concat(Array.from({ length: 8 }, () => [50])), { stunden: 100, kappen: 80, preis: 10, einheit: 'PS' }); hat('unbekannte Einheit: Meldung', ps.warn.join(), 'je kW'); if (ps.el('rv:2')) F.push('Ersparnis trotz unbekannter Einheit');
  });
  /* Nachfrage 70. Lage 1: A 50, B bis 80: B setzt 50. Lage 2: A 10, B bis 40, C bis 80: C setzt 100, Faktor 2. Bei Nachfrage 40 in Lage 2 reicht B */
  await rechne('Einsatzreihenfolge: letztes benötigtes Kraftwerk setzt den Preis, Nachfrage je Lage', async (R, gleich, hat) => {
    const Z = [['C', 100, 40, 40], ['A', 5, 50, 10], ['B', 50, 30, 30]], F = { nachfrage: 70, nachfrage2: '', n1: 'Eins', n2: 'Zwei', einheit: 'Euro/MWh', einheitL: 'GW' }, r = await R.bau('einsatzreihenfolge', Z, F);
    hat('Lage 1', r.t('kern'), 'Eins: B setzt den Preis von 50 Euro/MWh.'); hat('Lage 2', r.t('kern'), 'Zwei: C setzt den Preis von 100 Euro/MWh.'); hat('Faktor', r.t('kern'), 'um den Faktor 2,0'); gleich('Breite A zu B', (r.el('b:0:0').w + 2) / (r.el('b:0:1').w + 2), 50 / 30);
    const q = await R.bau('einsatzreihenfolge', Z, Object.assign({}, F, { nachfrage2: 40 })); hat('zweite Nachfrage', q.t('kern'), 'Der Preis ist in beiden Lagen gleich.');
  });
  /* Verbrauch 10; Sonne 0, 0, 14, 6, 0, 0, 0, 0 (Summe 20 von 80 = 25 %). Residuallast 10, 10, −4, 4, 10 …: Überschuss 4 MWh in einer Stunde; Anstieg über zwei Stunden 10 − (−4) = 14 ab 2 Uhr; danach vier Stunden zu 10: 4 von 40 = 10 % */
  await rechne('Residuallast: Überschuss, steilster Anstieg, Viertelstunden', async (R, gleich, hat) => {
    const Z = [0, 0, 14, 6, 0, 0, 0, 0].map((s, i) => [String(i), 10, 0, s]), r = await R.bau('residuallast', Z, { spanne: 2, takt: 60, einheit: 'MW' }), s = r.t('kern');
    hat('Anteil', s, 'erzeugen 25 % des Verbrauchs'); hat('Überschuss', s, 'In einer Stunde sind zusammen 4 MWh zu viel da.'); hat('Anstieg', s, 'beginnt um 2 Uhr: 14 MW in 2 Stunden'); hat('Speicher', s, 'deckte der Überschuss 10 % der vier Stunden danach');
    const v = await R.bau('residuallast', Z, { spanne: 0.5, takt: 15, einheit: 'MW' }); gleich('Viertelstunden: 4 MW · 0,25 h', v.t('ubt'), 'Überschuss 1 MWh');
  });
  /* Erzeugung 20 in der ersten Stunde, Verbrauch 4 und 10 danach; Speicher 10, Wirkungsgrad 50 %: 20 geladen ergeben 10, davon 4 und 6 entladen. Autarkiegrad 10/14 = 71 %, Eigenverbrauchsanteil 20/20 = 100 %, ohne Speicher je 0. Mit höchstens 5 je Stunde: 5 geladen, 2,5 nutzbar: 2,5/14 = 18 %, 5/20 = 25 % */
  await rechne('Eigenverbrauch: Autarkiegrad aus der Entladung, Eigenverbrauchsanteil aus der Ladung, Leistungsgrenze', async (R, gleich) => {
    const Z = [['0', 20, 0], ['1', 0, 4], ['2', 0, 0], ['3', 0, 10]], F = { kap: 10, wirk: 50, leist: '', einheit: 'kWh' }, r = await R.bau('eigenverbrauch', Z, F); gleich('Autarkie ohne', r.t('rv:0:0'), '0 %'); gleich('Autarkie mit', r.t('rv:0:1'), '71 %'); gleich('Eigenverbrauch mit', r.t('rv:1:1'), '100 %');
    const q = await R.bau('eigenverbrauch', Z, Object.assign({}, F, { leist: 5 })); gleich('Autarkie begrenzt', q.t('rv:0:1'), '18 %'); gleich('Eigenverbrauch begrenzt', q.t('rv:1:1'), '25 %');
  });
  /* neu 60 + zurück 40 = 100: 40 %. Verluste 10 + 30 + 10 + 10 = 60. Größtes Leck 30; die Hälfte zurück: (40 + 15)/100 = 55 % */
  await rechne('Materialkreislauf: Anteil aus dem Kreislauf und größtes Leck', async (R, gleich, hat) => {
    const r = await R.bau('materialkreislauf', [['Neu', 60], ['Zurück', 40], ['V1', 10], ['V2', 30], ['V3', 10], ['V4', 10]], { einheit: 't', dec: 0 }); hat('Anteil', r.t('kern'), '40 % des Einsatzes stammen aus dem Kreislauf: 40 von 100 t.'); hat('Leck', r.t('kern'), 'Größtes Leck: V2 mit 30 t.'); hat('Hälfte', r.t('kern'), 'stiege der Anteil auf 55 %'); gleich('Nutzung', r.t('sv:1'), '90 t'); gleich('Aufbereitung', r.t('sv:3'), '50 t');
  });
  /* Flächen: 36 % haben die Kante 0,6, 25 % die Kante 0,5, 16 % die Kante 0,4. 9,75 % ungeprüft lassen die Kante √0,9025 = 0,95 übrig, der Rand ist 0,05 breit. 10 % sind nicht mehr zulässig */
  await rechne('Taxonomie: Flächen entsprechen den Anteilen, Grenze von 10 % für Ungeprüftes', async (R, gleich, hat) => {
    const r = await R.bau('taxonomie', [['Umsatz', 100, 36, 25, 16, 9.75]], {}), q = r.el('g:0').w; gleich('fähig', r.el('f:0').w / q, 0.6); gleich('konform', r.el('k:0').w / q, 0.5); gleich('Vorjahr', r.el('v:0').w / q, 0.4); gleich('Rand', r.el('oo:0:r').h / q, 0.05); gleich('Zuwachs', r.t('lz:0'), '+9 Punkte'); if (r.warn.length) gleich('Meldung', r.warn[0], '');
    const z = await R.bau('taxonomie', [['Umsatz', 100, 36, 25, 16, 10]], {}); hat('10 %', z.warn.join(), 'zusammen unter 10 %');
  });
  /* A bis C: 50 + 10 = 60 gegen 20 + 5 = 25: 58 % weniger. Modul D (−20) bleibt draußen; eingerechnet wären es 40 und 5 */
  await rechne('Ökobilanz: Modul D zählt nicht zur Summe, auch ohne Angabe des Moduls erkannt', async (R, gleich, hat) => {
    const r = await R.bau('oekobilanz', [['Rohstoffe', 'A1', 50, 20], ['Entsorgung', 'C', 10, 5], ['Rückgewinnung', 'D', -20, -20]], { einheit: 'kg', dec: 0 }, { reihen: ['Neu', 'Alt'] }); gleich('Neu', r.t('sv:0'), '60'); gleich('Alt', r.t('sv:1'), '25'); gleich('D', r.t('sd:0'), 'Modul D: −20'); hat('Kernsatz', r.t('kern'), '58 % weniger'); hat('Hinweis', r.t('kern'), 'Modul D sind nicht eingerechnet');
    const o = await R.bau('oekobilanz', [['Rohstoffe', '', 50, 20], ['Gutschrift', '', -20, -20]], { einheit: 'kg', dec: 0 }, { reihen: ['Neu', 'Alt'] }); gleich('nach Namen', o.t('sv:0'), '50');
    const l = await R.bau('oekobilanz', [['Rohstoffe', 'A1', 50, 20], ['Transport', 'A4', 5, '']], { einheit: 'kg', dec: 0 }, { reihen: ['Neu', 'Alt'] }); gleich('Phase mit Lücke fehlt bei beiden', l.t('sv:0'), '50'); hat('Meldung', l.warn.join(), 'Transport');
  });
  /* Vermögen 30 und 70. Heute hoch (ab 4): nur X mit 30 %; später beide: 100 %. Zunahme Hitze: 1 + 2 = 3 Stufen, Dürre 0 */
  await rechne('Klimarisiken: Vermögen an Standorten mit hohem Risiko, Szenario genannt', async (R, gleich, hat) => {
    const r = await R.bau('klimarisiken', [['X', 30, 'Hitze', 4, 5], ['X', 30, 'Dürre', 1, 1], ['Y', 70, 'Hitze', 2, 4], ['Y', 70, 'Dürre', 1, 1]], { jahr: '2050', grenze: 4, einheit: 'Mio. Euro', szenario: 'SSP3-7.0' }); hat('Anteile', r.t('kern'), 'Heute stehen 30 % des Vermögens an Standorten mit hohem Risiko, 2050 sind es 100 %.'); hat('Zunahme', r.t('kern'), 'Am stärksten steigt: Hitze.'); gleich('Szenario', r.t('lsz'), 'Szenario: SSP3-7.0');
  });
  /* Wohngebäude: A bis 50, B bis 75 (Klassenmitten 25 und 62,5): (30 · 25 + 10 · 62,5)/40 = 34,4. Nichtwohngebäude: A bis 1, B bis 1,48: Mitten 0,5 und 1,24, je zur Hälfte 0,87 */
  await rechne('Energieklassen: Grenzen aus der Skala, Anteil ab Klasse, überschlägiger Mittelwert', async (R, gleich, hat) => {
    const r = await R.bau('energieklassen', [['A', '', 30, 40], ['B', '', 10, 0], ['C', '', 0, 0]], { skala: 'wohn', ab: 'B', einheit: 'm²', n1: 'Heute', n2: 'Plan' }); hat('Anteil', r.t('kern'), 'Klasse B und schlechter: 25 % der Fläche, danach 0 %.'); hat('Mittel', r.t('kern'), 'von 34 auf 25 kWh'); gleich('Spanne', r.t('pb:1'), '50 bis 75');
    const w = await R.bau('energieklassen', [['A', '', 10, 10], ['B', '', 10, 0], ['G', '', 0, 0]], { skala: 'nichtwohn', ab: 'B', einheit: 'm²', n1: 'Heute', n2: 'Plan' }); gleich('Verhältnis', w.t('pb:1'), '1,00 bis 1,48'); hat('Mittel', w.t('kern'), 'von 0,87 auf 0,50'); gleich('Achse', w.t('k0'), 'Primärenergiebedarf im Verhältnis zum Referenzgebäude');
    const o = await R.bau('energieklassen', [['A', '', 10, 10], ['B', '', 10, 0]], { skala: 'wohn', ab: 'F', einheit: 'm²' }); hat('Klasse fehlt', o.warn.join(), 'Die Klasse F steht nicht in der Tabelle');
  });
  /* exakte Geraden: vorher 5 + 2 je Grad unter 15 °C bei 0 bis 20 °C, nachher 4 + 1 je Grad in einem wärmeren Zeitraum mit 5 bis 20 °C. Verglichen wird bei allen 37 Temperaturen zusammen:
     Grad unter 15 in Summe 120 + 55 = 175, im Mittel 4,73. Vorher 5 + 9,46 = 14,46, nachher 4 + 4,73 = 8,73: −40 %. Ohne Bereinigung (16,43 gegen 7,44) wären es −55 % */
  await rechne('Energiesignatur: Heizgrenze, Steigung, Grundlast, Vergleich bei gleichem Wetter', async (R, gleich, hat) => {
    const Z = []; for (let t = 0; t <= 20; t++) { Z.push(['Vorher', t, 5 + 2 * Math.max(0, 15 - t)]); if (t >= 5) Z.push(['Nachher', t, 4 + Math.max(0, 15 - t)]); } const r = await R.bau('energiesignatur', Z, { einheit: 'MWh', takt: 'Woche' });
    gleich('Steigung', r.t('qv:0:0'), '2,00 MWh'); gleich('Heizgrenze', r.t('qv:1:0'), '15,0 °C'); gleich('Grundlast', r.t('qv:2:1'), '4,0 MWh'); gleich('Güte', r.t('qv:3:0'), '1,00'); gleich('Wirkung', r.t('zv'), '−40 %'); hat('Kernsatz', r.t('kern'), 'sinkt der Verbrauch um 40 %');
  });

  /* ------------------------------------------------ Endbild je Schrittplan, leere Schritte, Designs, Formate */
  const plaene = await p2.evaluate(async () => { const R = window.__R, bef = []; let n = 0; for (const k of R.K) { const bild = async (pl) => { n++; const g = GS.neueGrafik(k); g.schrittplan = pl; const m = new Map(), sz = await R.szene(g); if (sz.steps.map((_, i) => sz.els.some((e) => e.st === i)).slice(0, -1).some((x) => !x)) bef.push(k + ' ' + pl + ': leerer Schritt'); if (sz.warn.length) bef.push(k + ': Meldung im Beispiel: ' + sz.warn[0]);
    GS.endFrame(sz).items.forEach((i) => { if (i.s.op > 0.02) m.set(i.e.id, JSON.stringify([i.e.t, i.s.fill || i.e.fill, i.s.stroke || i.e.stroke, i.s.color || i.e.color, i.e.text, ...['x', 'y', 'w', 'h', 'cx', 'cy', 'r'].map((q) => Math.round((i.s[q] != null ? i.s[q] : i.e[q]) || 0)), Math.round((i.s.op || 1) * 20)])); }); return m; }; const P = GS.MODULE[k].plaene.map((x) => x[0]), a = await bild(P[0]); for (const pl of P.slice(1)) { const c = await bild(pl), d = [...new Set([...a.keys(), ...c.keys()])].filter((id) => a.get(id) !== c.get(id)); if (d.length) bef.push(k + ' ' + pl + ': ' + d.slice(0, 3)); } } return { n, bef, formen: R.K.length }; });
  ok('Schrittpläne: gleiches Endbild, keine leeren Schritte, keine Meldung im Beispiel', plaene.formen === 15 && !plaene.bef.length, plaene.bef.slice(0, 4).join(' | ') || plaene.n + ' Darstellungen');
  const bilder = Promise.all([p2.evaluate(async (streng) => { const R = window.__R, bef = []; let n = 0; for (const t of Object.keys(GS.THEMES)) for (const k of R.K) for (const f of ['16:9', 'halb']) { const g = GS.neueGrafik(k); g.format = f; n++; const b = R.befund(await R.szene(g, t), streng || f === '16:9'); if (b.length) bef.push([t, k, f, b.join(', ')].join(' ')); } return { n, d: Object.keys(GS.THEMES).length, bef }; }, STRENG),
    p3.evaluate(async () => { const R = window.__R, bef = []; let n = 0; for (const k of R.K) for (const f of Object.keys(GS.FORMATE)) for (const art of ['voll', 'kurz', 'ohne']) { const g = GS.neueGrafik(k); g.format = f; if (art === 'kurz') { g.titel = 'Kurzer Titel als Aussage'; g.untertitel = ''; } else if (art === 'ohne') g.rahmen = 'ohne'; n++; const b = R.befund(await R.szene(g), false); if (b.length) bef.push([k, f, art, b.join(', ')].join(' ')); } return { n, bef }; })]);
  const [designs, formate] = await bilder; ok('Alle Designs: 16:9 und halbe Folie ohne Befund', !designs.bef.length, designs.bef.slice(0, 4).join(' | ') || designs.n + ' Darstellungen, ' + designs.d + ' Designs'); ok('Alle Formate, mit langem Titel, kurzem Titel und ohne Rahmen', !formate.bef.length, formate.bef.slice(0, 5).join(' | ') || formate.n + ' Darstellungen');

  /* ------------------------------------------------ Folienteile und schwierige Daten */
  const teile = async (seite) => seite.evaluate(async () => { const R = window.__R, bef = []; let n = 0; for (const k of R.K) for (const a of ['1-1', '2-1', '1-1-1']) { const g = GS.neueGrafik('folie'), z = a.split('-').length; g.titel = 'Titel der Folie'; g.untertitel = ''; g.felder.aufteilung = a; g.teile = Array.from({ length: z }, (_, i) => Object.assign(GS.neueGrafik(k), { feld: i, titel: 'Teil ' + (i + 1) })); n++; const sz = await R.szene(g), b = R.befund(sz, false); if (sz.els.filter((e) => /^t\d+:/.test(e.id)).length < 10) b.push('Teile fehlen'); if (b.length) bef.push(k + ' ' + a + ' ' + b.join(', ')); } return { n, bef }; });
  const daten = p2.evaluate(async () => {
    const R = window.__R, bef = []; let n = 0, s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647, neg = (v) => (typeof v === 'number' ? -Math.abs(v) : v);
    const V = { 'halb so viele Zeilen': (Z) => Z.slice(0, Math.ceil(Z.length / 2)), 'doppelt so viele Zeilen': (Z, S) => Z.concat(Z.map((r) => r.map((v, i) => (S[i].typ === 'text' && !i ? v + ' b' : v)))), 'lange Namen': (Z, S) => Z.map((r) => r.map((v, i) => (!i && S[i].typ === 'text' && String(v).length > 4 ? v + ' und weitere Bereiche' : v))), Lücken: (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' && z() < 0.3 ? '' : v))), 'einzelne negativ': (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' && z() < 0.2 ? neg(v) : v))), 'alles negativ': (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' ? neg(v) : v))), tausendfach: (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' && typeof v === 'number' ? v * 1000 : v))), 'alles null': (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' ? 0 : v))), 'eine Zeile': (Z) => Z.slice(0, 1), leer: () => [], 'leere Zellen': (Z, S) => Z.map((r) => r.map((v, i) => (S[i].typ === 'zahl' ? '' : v))) };
    for (const k of R.K) for (const [name, f] of Object.entries(V)) for (const format of ['16:9', '1:1', 'halb']) { const g = GS.neueGrafik(k); g.format = format; g.daten.zeilen = f(g.daten.zeilen, g.daten.spalten); n++; try { const sz = await R.szene(g), b = R.befund(sz, false); if (['alles null', 'leer', 'leere Zellen'].includes(name) && !sz.warn.length) b.push('keine Meldung'); if (b.length) bef.push([k, name, format, b.join(', ')].join(' ')); } catch (e) { bef.push(k + ' ' + name + ' Abbruch ' + e.message); } } return { n, bef };
  });
  const [ft, dt] = await Promise.all([teile(p3), daten]); ok('Folienteile: halbe, zwei Drittel und ein Drittel Breite', !ft.bef.length, ft.bef.slice(0, 4).join(' | ') || ft.n + ' Folien'); ok('Schwierige Daten: kein Abbruch, nichts außerhalb, Meldung statt leerer Zeichnung', !dt.bef.length, dt.bef.slice(0, 5).join(' | ') || dt.n + ' Darstellungen');

  /* ------------------------------------------------ Englisch */
  const en = await pe.evaluate(async (streng) => { const R = window.__R, bef = []; let n = 0; GS.I18N.protokoll = true; GS.I18N.fehlend = new Map(); const deutsch = /[äöüßÄÖÜ„]|\b(und|der|die|das|von|bis|ist|sind|nicht|je|Uhr|Stunden|Euro|Anteil|Summe)\b/; for (const k of R.K) for (const f of ['16:9', 'halb', 'drittel', 'viertel']) { const g = GS.neueGrafik(k); g.format = f; n++; const sz = await R.szene(g), b = R.befund(sz, f === '16:9' || (streng && f === 'halb')).concat(sz.els.filter((e) => e.t === 'text' && deutsch.test(e.text)).map((e) => 'deutsch: ' + e.text.slice(0, 40)), f === 'viertel' ? [] : sz.warn); if (b.length) bef.push([k, f, b.slice(0, 2).join(', ')].join(' ')); } return { n, bef, fehlend: Array.from(GS.I18N.fehlend.keys()).map((x) => x.split('\u0001').slice(1).join(': ')) }; }, STRENG);
  ok('Englisch: Beispiele ohne deutsche Reste, ohne Überlauf, ohne fehlende Übersetzung', !en.bef.length && !en.fehlend.length, en.bef.concat(en.fehlend).slice(0, 5).join(' | ') || en.n + ' Darstellungen');
  const et = await teile(pe); ok('Englisch: Folienteile', !et.bef.length, et.bef.slice(0, 4).join(' | ') || et.n + ' Folien');

  /* ------------------------------------------------ PowerPoint: fünf Formen mit Flächen, Linien, Schraffur, Pfeilen und Tabelle */
  const pp = await p.evaluate(async () => { const A = GS.App, alt = A.download, G = A.p.grafiken, cur = A.cur; let x = null; A.p.grafiken = ['minderungspfad', 'materialkreislauf', 'taxonomie', 'oekobilanz', 'energieklassen'].map((k) => GS.neueGrafik(k)); A.cur = A.p.grafiken[0].id; A.download = (q) => { x = q; }; try { await GS.Export.pptx({ welche: 'alle', ablauf: 'ende' }); } finally { A.download = alt; A.p.grafiken = G; A.cur = cur; } const z = await JSZip.loadAsync(x), S = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)); let nan = 0, xml = 0, formen = 0, radius = 0; for (const f of S) { const t = await z.file(f).async('string'); nan += (t.match(/NaN|Infinity|undefined/g) || []).length; formen += (t.match(/<p:sp>/g) || []).length; (t.match(/name="adj" fmla="val -?\d+"/g) || []).forEach((q) => { const v = +/-?\d+/.exec(q.slice(16))[0]; if (v < 0 || v > 50000) radius++; }); if (new DOMParser().parseFromString(t, 'application/xml').querySelector('parsererror')) xml++; } return { n: S.length, nan, xml, formen, radius }; });
  ok('PowerPoint: lesbare Folien ohne ungültige Zahlen', pp.n === 5 && !pp.nan && !pp.xml && !pp.radius && pp.formen > 150, JSON.stringify(pp));
  ok('Keine Laufzeitfehler', !err.length, Array.from(new Set(err)).slice(0, 3).join(' | '));
  await b.close(); console.log((fehler ? fehler + ' Fehler' : 'alles in Ordnung') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
