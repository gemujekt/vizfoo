// vizfoo · Teilprüfung Anschluss (src/21d-anschluss.js): jede Änderung in der Anwendung wird zum Paket, das Buch gibt das Projekt genau wieder
// Aufruf: node tests/teil-anschluss.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, gut, info) => { erg.push(!!gut); console.log((gut ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + String(info).slice(0, 700) : '')); };
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ locale: 'de-DE', viewport: { width: 1440, height: 900 } })).newPage(), fehler = [];
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'warning' && /außerhalb der Regeln/.test(m.text())) fehler.push(m.text()); });
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true);
  await p.evaluate(() => { window.__gl = () => { const A = GS.App, R = GS.Regelwerk; return R.text(R.teilText(A.p)) === R.text(R.teilText(A.buch.S.p)); }; });

  const r = await p.evaluate(() => {
    const A = GS.App, R = GS.Regelwerk, f = [], keys = Object.keys(GS.MODULE); let n = 0;
    A.commit(() => { A.p.grafiken = A.p.grafiken.slice(0, 1); }, { was: 'keine' });
    keys.forEach((k) => {
      A.undoS = []; const u0 = 0; let g = A.normalize({ grafiken: [GS.neueGrafik(k)], meta: { sprache: 'de' } }).grafiken[0];
      A.commit(() => A.p.grafiken.push(g), { was: 'keine' });
      const vor = JSON.stringify(A.p); g = A.p.grafiken[A.p.grafiken.length - 1]; A.cur = g.id;
      const tu = [() => { g.titel = 'T ' + k; }, () => { if (g.daten && g.daten.zeilen.length) { g.daten.zeilen.push(g.daten.zeilen[0].slice()); g.daten.zeilen.splice(0, 1); } }, () => { g.schritte = [{ titel: 'A' }, { titel: 'B', notiz: 'n' }]; g.anpassungen['x:1'] = { dx: 4, color: 'accent' }; g.extras.push({ id: GS.uid('x'), typ: 'text', x: 1, y: 2, w: 3, h: 4, text: 'x' }); },
        () => { Object.keys(g.felder).forEach((q) => { const v = g.felder[q]; if (Array.isArray(v) && v.length) v.push(GS.clone(v[0])); else if (typeof v === 'string') g.felder[q] = v + ' x'; else if (typeof v === 'number') g.felder[q] = v + 1; }); }];
      tu.forEach((h) => A.commit(h, { was: 'keine' })); n += tu.length;
      if (!__gl()) f.push(k + ': Buch weicht ab');
      while (A.undoS.length > u0 + 1) { const j = A.aktualisieren; A.aktualisieren = () => {}; A.undo(); A.aktualisieren = j; }
      const nach = JSON.stringify(A.p); if (nach !== vor) { let i = 0; while (nach[i] === vor[i]) i++; f.push(k + ': Rückgängig unvollständig: ' + vor.slice(i - 40, i + 60) + ' ≠ ' + nach.slice(i - 40, i + 60)); } if (!__gl()) f.push(k + ': Buch nach Rückgängig');
      A.commit(() => A.p.grafiken.pop(), { was: 'keine' });
    });
    return { f, n, formen: keys.length };
  });
  ok('Alle Formen: anlegen, ändern, zurücknehmen; Buch und Projekt bleiben gleich', !r.f.length, r.f.length ? r.f.slice(0, 6).join(' | ') : r.formen + ' Formen, ' + r.n + ' Änderungen');

  const w = await p.evaluate(async () => {
    const A = GS.App, f = [], pr = (n) => { if (!__gl()) f.push(n); };
    A.inhaltWechseln('en', { still: true }); pr('Sprachwechsel'); A.undo(); pr('Sprachwechsel zurück');
    A.commit(() => { const x = A.p.grafiken[0]; A.p = A.normalize({ meta: A.p.meta, grafiken: [x, GS.neueGrafik('balken'), GS.neueGrafik('linie')] }); }, { was: 'alles' }); pr('Projekt ersetzt'); A.undo(); pr('ersetzt zurück'); A.redo(); pr('wiederholt');
    const g = A.p.grafiken[1]; A.waehle(g.id); A.extraEinfuegen('text'); pr('Zusatzelement');
    const html = A.serialisieren(), st = JSON.parse(/id="app-state">([\s\S]*?)<\/script>/.exec(html)[1]), buch = GS.Buch.lesen(st.buch, A.normalize(st.projekt));
    if (GS.Regelwerk.textStand(buch.S) !== GS.Regelwerk.textStand(A.buch.S)) f.push('gelesene Datei weicht ab'); if (buch.herkunft) f.push('Herkunft ' + buch.herkunft);
    return { f, kb: Math.round(JSON.stringify(st.buch).length / 1024) };
  });
  ok('Sprachwechsel, Ersetzen, Wiederholen, Speichern und Lesen', !w.f.length, w.f.join(' | ') || 'Buch ' + w.kb + ' KB');

  const e = await p.evaluate(async () => { const h = await GS.Export.html({ welche: 'alle', stufe: 'voll' }); return typeof h === 'string' ? h : ''; });
  ok('Empfängerfassung enthält kein Buch', e.length > 1000 && !/"buch":|"pakete":/.test(e));

  /* fremde Änderung während einer Eingabe: Datei-Modus mit nachgestelltem fremdem Paket */
  const t = await p.evaluate(async () => {
    const A = GS.App, R = GS.Regelwerk, N = GS.Anschluss, B = GS.Buch, warte = (ms) => new Promise((z) => setTimeout(z, ms)), f = [];
    const fremd = (fn) => { const q = R.klon(N.S().p); fn(q); B.anhaengen(A.buch, 'fremd', R.jklon(R.ableiten(N.S().p, q))); N.fremdes(); };
    A.tab = 'inhalt'; A.waehle(A.p.grafiken[1].id); await warte(400);
    const ein = document.querySelector('.inspektor [data-act-input="feld"][data-pfad="titel"]'); ein.focus();
    const tippe = (s) => { const z = document.activeElement; z.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })); z.value += s; z.dispatchEvent(new Event('input', { bubbles: true })); };
    const v0 = ein.value; tippe('AB'); fremd((q) => { q.grafiken[1].untertitel = 'FREMD'; q.grafiken[0].titel = 'FREMD0'; q.grafiken[1].daten.zeilen.splice(0, 1); }); tippe('CD');
    if (document.activeElement !== ein) f.push('Fokus verloren'); if (A.p.grafiken[0].titel !== 'FREMD0') f.push('andere Folie nicht nachgeführt'); if (A.p.grafiken[1].untertitel === 'FREMD') f.push('Folie unter den Fingern geändert');
    ein.blur(); await warte(3200); const g = A.p.grafiken[1];
    if (g.titel !== v0 + 'ABCD') f.push('Titel ' + g.titel); if (g.untertitel !== 'FREMD') f.push('Untertitel nicht nachgeholt'); if (!__gl()) f.push('Buch weicht ab');
    A.undo(); if (A.p.grafiken[1].titel !== v0 || A.p.grafiken[1].untertitel !== 'FREMD') f.push('Rückgängig nahm Fremdes mit: ' + A.p.grafiken[1].titel + ' / ' + A.p.grafiken[1].untertitel);
    return f;
  });
  ok('Tippen, während andere dieselbe Folie ändern: nichts geht verloren, Rückgängig trifft nur Eigenes', !t.length, t.join(' | '));
  /* Datei-Modus: Fremdes kommt an, während die Schreibmarke ruht; spätere eigene Schritte nehmen es beim Rückgängig nicht mit */
  const ru = await p.evaluate(async () => {
    const A = GS.App, R = GS.Regelwerk, N = GS.Anschluss, B = GS.Buch, warte = (ms) => new Promise((z) => setTimeout(z, ms)), f = [];
    const fremd = (fn) => { const q = R.klon(N.S().p); fn(q); B.anhaengen(A.buch, 'fremd', R.jklon(R.ableiten(N.S().p, q))); N.fremdes(); };
    A.tab = 'inhalt'; A.waehle(A.p.grafiken[1].id); await warte(400); document.querySelector('.inspektor [data-act-input="feld"][data-pfad="titel"]').focus();
    const tippe = (s) => { const z = document.activeElement; z.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true })); z.value += s; z.dispatchEvent(new Event('input', { bubbles: true })); };
    const v0 = document.activeElement.value; tippe('EINS'); fremd((q) => { q.grafiken[1].untertitel = 'RUHE'; }); await warte(1700); tippe('ZWEI'); await warte(4500);
    const g = A.p.grafiken[1], e = document.activeElement; if (g.untertitel !== 'RUHE') f.push('nicht angekommen'); if (e.getAttribute('data-pfad') !== 'titel' || e.value !== v0 + 'EINSZWEI') f.push('Feld ' + e.tagName + ' ' + e.value);
    A.undo(); const h = A.p.grafiken[1]; if (h.titel !== v0 + 'EINS' || h.untertitel !== 'RUHE') f.push('Rückgängig: ' + h.titel + ' / ' + h.untertitel); if (!__gl()) f.push('Buch weicht ab');
    return f;
  });
  ok('Ruhende Schreibmarke: Fremdes kommt an, Rückgängig lässt es stehen', !ru.length, ru.join(' | '));
  ok('Keine Laufzeitfehler, keine abgelehnten eigenen Änderungen', !fehler.length, fehler.slice(0, 4).join(' | '));
  await b.close();
  const n = erg.filter((x) => !x).length; console.log(n ? '\n' + n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : '\nAlle ' + erg.length + ' Prüfungen bestanden'); process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
