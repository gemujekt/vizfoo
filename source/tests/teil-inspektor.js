// Vizfoo · Teilprüfung Eigenschaften, Mehrere Grafiken ändern, Bühne (Deutsch und Englisch)
// Prüft die gebaute Datei: Zahlen je Grafiksprache (Einfügen, Eingabe, Anzeige, Excel), leere Zellen, Zeilen verschieben,
// Schritte ergänzen und entfernen, Bearbeiten an Ort und Stelle (Esc ohne Spur, ein Rückgängig-Schritt, IME),
// Befehlszeile (Befehle, Tastatur), Mehrere Grafiken ändern (ein Rückgängig-Schritt, Zählung), offene Stellen mit
// englischem Beispiel, Oberfläche auf Englisch und Deutsch.
// Aufruf: node tests/teil-inspektor.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(20000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teilprüfung Eigenschaften und Bühne: ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  /* gemeinsame Hilfen in der Seite */
  await p.evaluate(() => {
    window.__w = (ms) => new Promise((r) => setTimeout(r, ms));
    window.__start = async (lang, inhalt) => { const A = GS.App; GS.spracheSetzen(lang || 'de', false); GS.inhaltFest(inhalt || null); if (!A.p.grafiken.some((g) => g.modul === 'saeulen')) { A.p.grafiken.unshift(GS.neueGrafik('saeulen')); A.p = A.normalize(A.p); } /* Säulen mit Modulbeispiel: Zahlen in Spalte 1 */ A.cur = A.p.grafiken.find((g) => g.modul === 'saeulen').id; A.sel = null; A.tab = 'inhalt'; await A.ladeGrafik({ morph: false }); A.player.zuSchritt(A.player.zp.N - 1, false); A.inspektorRendern(); };
    window.__ende = () => { GS.spracheSetzen('de', false); GS.inhaltFest(null); document.querySelectorAll('.dlg-hg, .menu, .bz-pal-hg').forEach((x) => x.remove()); if (GS.Buehne.ed) GS.Buehne.editorZu(false); };
    window.__paste = (el, txt) => { const dt = new DataTransfer(); dt.setData('text/plain', txt); el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); };
  });

  // 1 Zahlen je Grafiksprache: Anzeige, Einfügen aus Excel, Eingabe in Zellen
  const zahlen = await p.evaluate(async () => {
    const A = GS.App, N = GS.Inspektor, f = [];
    for (const lang of ['de', 'en']) {
      await __start(lang, lang);
      const g = A.g(), vorher = JSON.stringify(A.p), n0 = A.undoS.length;
      if (N.zahlText(1.5) !== (lang === 'en' ? '1.5' : '1,5')) f.push(lang + ': Anzeige ' + N.zahlText(1.5));
      A.tab = 'daten'; A.inspektorRendern();
      const ziel = document.querySelector('.inspektor table.daten input[data-r="0"][data-c="1"]');
      if (!ziel) { f.push(lang + ': Zelle fehlt'); continue; }
      __paste(ziel, lang === 'en' ? 'Kritisch\tHoch\n1,234.5\t2.5\n1,234\t\n' : 'Kritisch\tHoch\n1.234,5\t2,5\n1,234\t\n');
      await __w(80);
      const z = g.daten.zeilen;
      if (z[0][1] !== 1234.5 || z[0][2] !== 2.5) f.push(lang + ': eingefügt ' + JSON.stringify(z[0]));
      if (z[1][1] !== (lang === 'en' ? 1234 : 1.234)) f.push(lang + ': mehrdeutige Zahl 1,234 als ' + z[1][1]);
      if (z[1][2] !== '') f.push(lang + ': leere Zelle als ' + JSON.stringify(z[1][2]));
      if (A.undoS.length !== n0 + 1) f.push(lang + ': ' + (A.undoS.length - n0) + ' Rückgängig-Schritte beim Einfügen');
      A.undo(); if (JSON.stringify(A.p) !== vorher) f.push(lang + ': Rückgängig nach Einfügen unvollständig');
      /* Eingabe in einer Zahlenzelle */
      A.tab = 'daten'; A.inspektorRendern();
      const inp = document.querySelector('.inspektor table.daten input[data-r="2"][data-c="1"]'), alt = A.g().daten.zeilen[2][1];
      inp.value = lang === 'en' ? '2,500.75' : '2.500,75'; inp.dispatchEvent(new Event('input', { bubbles: true }));
      if (A.g().daten.zeilen[2][1] !== 2500.75) f.push(lang + ': Eingabe als ' + A.g().daten.zeilen[2][1]);
      inp.value = 'abc'; inp.dispatchEvent(new Event('input', { bubbles: true }));
      if (A.g().daten.zeilen[2][1] !== 2500.75) f.push(lang + ': ungültige Eingabe gespeichert als ' + A.g().daten.zeilen[2][1]);
      if (inp.getAttribute('aria-invalid') !== 'true') f.push(lang + ': ungültige Eingabe nicht markiert');
      inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true }));
      if (A.g().daten.zeilen[2][1] !== '') f.push(lang + ': leere Eingabe als ' + A.g().daten.zeilen[2][1]);
      A.g().daten.zeilen[2][1] = alt; A.inspektorRendern();
    }
    __ende(); return f;
  });
  ok('Zahlen je Grafiksprache (Anzeige, Einfügen, Eingabe)', !zahlen.length, zahlen.join(' | ') || '1.234,5 und 1,234.5, leere Zellen bleiben leer, ungültige Zahl markiert');

  // 2 Daten übernehmen (Dialog), Auswahlspalten, Zeilen verschieben, Excel-Zahlen
  const daten = await p.evaluate(async () => {
    const A = GS.App, N = GS.Inspektor, f = [];
    await __start('de', 'de');
    const g = A.g(), n = g.daten.zeilen.length;
    A.commit(() => N.datenUebernehmen(g, [['Q9 2026', '', '7']], false, false));
    const z = g.daten.zeilen[n]; if (!z || z[0] !== 'Q9 2026' || z[1] !== '' || z[2] !== 7) f.push('angehängt: ' + JSON.stringify(z));
    A.undo();
    const g2 = A.g(), a = g2.daten.zeilen[0].slice(), c = g2.daten.zeilen[1].slice(), s0 = A.undoS.length;
    N.zeileVerschieben(g2, 0, 1); await __w(30);
    if (JSON.stringify(A.g().daten.zeilen[0]) !== JSON.stringify(c) || JSON.stringify(A.g().daten.zeilen[1]) !== JSON.stringify(a)) f.push('Zeile nicht verschoben');
    if (A.undoS.length !== s0 + 1) f.push('Verschieben ist nicht ein Rückgängig-Schritt');
    if (N.zeileVerschieben(A.g(), 0, -1)) f.push('Verschieben über den Rand möglich');
    A.undo(); await __w(30);
    const opt = [['gut', 'Gut'], ['schlecht', 'Schlecht']], sp = { k: 's', typ: 'auswahl', opt };
    if (N.zellWert(g2, sp, ' gut ') !== 'gut' || N.zellWert(g2, sp, 'Schlecht') !== 'schlecht' || N.zellWert(g2, sp, 'anders') !== 'anders') f.push('Auswahlwerte nicht zugeordnet');
    /* Excel: Dezimalzeichen der Grafiksprache */
    const mappe = async () => { const z = new JSZip();
      z.file('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="T" sheetId="1" r:id="rId1"/></sheets></workbook>');
      z.file('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>');
      z.file('xl/worksheets/sheet1.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>A</t></is></c><c r="B1"><v>1234.5</v></c></row></sheetData></worksheet>');
      return N.xlsxLesen(await z.generateAsync({ type: 'arraybuffer' })); };
    const de = await mappe(); GS.inhaltFest('en'); const en = await mappe(); GS.inhaltFest(null);
    if (de[0].zeilen[0][1] !== '1234,5' || en[0].zeilen[0][1] !== '1234.5') f.push('Excel-Zahlen ' + de[0].zeilen[0][1] + ' / ' + en[0].zeilen[0][1]);
    GS.inhaltFest('en'); if (GS.num(en[0].zeilen[0][1]) !== 1234.5) f.push('Excel-Zahl englisch falsch gelesen'); GS.inhaltFest(null);
    if (GS.num(de[0].zeilen[0][1]) !== 1234.5) f.push('Excel-Zahl deutsch falsch gelesen');
    __ende(); return f;
  });
  ok('Daten übernehmen, Auswahlspalten, Zeilen verschieben, Excel-Zahlen', !daten.length, daten.join(' | ') || 'leere Zellen leer, ein Rückgängig-Schritt, 1234,5 und 1234.5');

  // 3 Schritte ergänzen und entfernen (Reiter zeigt den neuen Aufbau)
  const schritte = await p.evaluate(async () => {
    const A = GS.App, f = [];
    await __start('de', 'de');
    A.tab = 'schritte'; A.inspektorRendern();
    const n0 = document.querySelectorAll('.inspektor .schritt-ed').length, vorher = JSON.stringify(A.g());
    document.querySelector('.inspektor [data-act="schritt-neu"]').click(); await __w(700);
    const n1 = document.querySelectorAll('.inspektor .schritt-ed').length;
    if (n1 !== n0 + 1) f.push('nach „Schritt“ ' + n1 + ' statt ' + (n0 + 1) + ' Schritte im Reiter');
    const weg = document.querySelector('.inspektor [data-act="schritt-weg"][data-k="' + n0 + '"]');
    if (!weg) f.push('ergänzter Schritt ohne Entfernen-Knopf'); else { weg.click(); await __w(700); }
    const n2 = document.querySelectorAll('.inspektor .schritt-ed').length;
    if (n2 !== n0) f.push('nach Entfernen ' + n2 + ' statt ' + n0 + ' Schritte');
    const g = A.g(); if (JSON.stringify(g.schritte || []) !== JSON.stringify(JSON.parse(vorher).schritte || [])) f.push('Schritte nach Entfernen nicht wie vorher');
    __ende(); return f;
  });
  ok('Schritte ergänzen und entfernen', !schritte.length, schritte.join(' | ') || 'Reiter aktualisiert sich nach dem Neuaufbau');

  // 4 Bearbeiten an Ort und Stelle
  const editor = await p.evaluate(async () => {
    const A = GS.App, Z = GS.Buehne, f = [];
    await __start('de', 'de');
    const g = A.g(), t0 = g.titel, n0 = A.undoS.length;
    A.setDirty(false);
    const tipp = (ed, v, o) => { ed.value = v; ed.dispatchEvent(new InputEvent('input', Object.assign({ bubbles: true }, o || {}))); };
    const taste = (ed, key, o) => ed.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {})));
    /* Esc verwirft ohne Spur */
    if (!Z.editor('titel')) { f.push('Editor öffnet nicht'); return f; }
    let ed = document.querySelector('.bz-ed'); tipp(ed, t0 + ' X'); await __w(50);
    if (A.g().titel !== t0 + ' X') f.push('Tippen ändert die Grafik nicht');
    taste(ed, 'Escape'); await __w(50);
    if (A.g().titel !== t0) f.push('Esc stellt den Titel nicht wieder her');
    if (A.undoS.length !== n0) f.push('Esc hinterlässt ' + (A.undoS.length - n0) + ' Rückgängig-Schritte');
    if (A.dirty) f.push('Esc lässt die Datei als geändert stehen');
    /* Enter: eine Sitzung ist ein Rückgängig-Schritt, auch nach einer Pause */
    Z.editor('titel'); ed = document.querySelector('.bz-ed');
    tipp(ed, 'Neuer Titel A'); A.undoS[A.undoS.length - 1].zeit -= 5000; tipp(ed, 'Neuer Titel AB'); await __w(50);
    taste(ed, 'Enter'); await __w(80);
    if (A.g().titel !== 'Neuer Titel AB') f.push('Enter übernimmt nicht: ' + A.g().titel);
    if (A.undoS.length !== n0 + 1) f.push('Sitzung ergibt ' + (A.undoS.length - n0) + ' Rückgängig-Schritte');
    A.undo(); await __w(50);
    if (A.g().titel !== t0) f.push('Rückgängig stellt den Titel nicht her');
    /* Eingabehilfe (IME): während der Zeichenfolge nichts schreiben */
    const n1 = A.undoS.length; Z.editor('titel'); ed = document.querySelector('.bz-ed');
    tipp(ed, t0 + ' か', { isComposing: true }); await __w(30);
    if (A.undoS.length !== n1 || A.g().titel !== t0) f.push('schreibt während der Eingabehilfe');
    taste(ed, 'Enter', { isComposing: true, keyCode: 229 });
    if (!Z.ed) f.push('Enter während der Eingabehilfe schließt den Editor');
    ed.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'か' })); await __w(30);
    if (A.g().titel !== t0 + ' か') f.push('nach der Eingabehilfe nicht geschrieben');
    taste(ed, 'Escape'); await __w(30);
    if (A.g().titel !== t0 || A.undoS.length !== n1) f.push('Esc nach Eingabehilfe unvollständig');
    /* Tab-Reihenfolge */
    const nb = Z.nachbar('titel', 1); if (!nb || nb === 'titel' || Z.nachbar(nb, -1) !== 'titel') f.push('Tab und Umschalt+Tab passen nicht zusammen');
    /* Zahl im Editor: Dezimalzeichen der Grafiksprache, ungültige Zahl wird nicht geschrieben */
    for (const lang of ['de', 'en']) {
      GS.inhaltFest(lang); A.g().daten.zeilen[0][1] = 1.5; await A.ladeGrafik({ morph: false });
      const n2 = A.undoS.length;
      if (!Z.editor('daten.0.1')) { f.push(lang + ': Zahleneditor öffnet nicht'); continue; }
      ed = document.querySelector('.bz-ed');
      if (ed.value !== (lang === 'en' ? '1.5' : '1,5')) f.push(lang + ': Editor zeigt ' + ed.value);
      tipp(ed, lang === 'en' ? '1,234.5' : '1.234,5'); await __w(30);
      if (A.g().daten.zeilen[0][1] !== 1234.5) f.push(lang + ': geschrieben ' + A.g().daten.zeilen[0][1]);
      tipp(ed, '12x'); await __w(30);
      if (A.g().daten.zeilen[0][1] !== 1234.5 || ed.getAttribute('aria-invalid') !== 'true') f.push(lang + ': ungültige Zahl geschrieben oder nicht markiert');
      taste(ed, 'Escape'); await __w(30);
      if (A.g().daten.zeilen[0][1] !== 1.5 || A.undoS.length !== n2) f.push(lang + ': Esc stellt die Zahl nicht her');
    }
    /* während die Animation läuft */
    GS.inhaltFest(null); A.player.zuSchritt(0, false); A.player.abspielen();
    if (!Z.editor('titel')) f.push('Editor öffnet nicht während der Animation'); else { if (A.player.playing) f.push('Animation läuft beim Bearbeiten weiter'); taste(document.querySelector('.bz-ed'), 'Escape'); }
    __ende(); return f;
  });
  ok('Bearbeiten an Ort und Stelle', !editor.length, editor.join(' | ') || 'Esc ohne Spur, ein Rückgängig-Schritt, Eingabehilfe, Zahlen je Sprache');

  // 5 Befehlszeile
  const befehle = await p.evaluate(async () => {
    const A = GS.App, Z = GS.Buehne, f = [];
    for (const lang of ['de', 'en']) {
      await __start(lang, lang);
      const g = A.g(), vorher = JSON.stringify(A.p);
      const b1 = Z.befehle(lang === 'en' ? 'unit EUR m' : 'Einheit Mio. Euro')[0];
      if (!b1) { f.push(lang + ': kein Befehl für die Einheit'); continue; }
      b1.f(); await __w(30);
      if (A.g().felder.einheit !== (lang === 'en' ? 'EUR m' : 'Mio. Euro')) f.push(lang + ': Einheit ' + A.g().felder.einheit);
      A.undo(); await __w(30);
      const zeile = A.g().daten.zeilen[3][0], b2 = Z.befehle(zeile + ' = ' + (lang === 'en' ? '1,234.5' : '1.234,5'))[0];
      if (!b2) f.push(lang + ': kein Befehl für „=“'); else { b2.f(); await __w(30); if (A.g().daten.zeilen[3][1] !== 1234.5) f.push(lang + ': Wert ' + A.g().daten.zeilen[3][1]); A.undo(); await __w(30); }
      const b3 = Z.befehle(lang === 'en' ? 'add Z9' : 'Z9 anfügen').find((x) => x.k);
      if (!b3) f.push(lang + ': kein Befehl zum Anfügen');
      if (JSON.stringify(A.p) !== vorher) f.push(lang + ': Rückgängig nach Befehlen unvollständig');
      /* Tastatur */
      Z.palette(); await __w(30);
      const inp = document.querySelector('.bz-pal input'), taste = (key, o) => inp.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key, bubbles: true, cancelable: true }, o || {})));
      const n = document.querySelectorAll('.bz-pal-liste [role=option]').length, akt = () => inp.getAttribute('aria-activedescendant');
      if (akt() !== 'bz-pal-o0') f.push(lang + ': erste Zeile nicht aktiv');
      taste('ArrowUp'); if (akt() !== 'bz-pal-o' + (n - 1)) f.push(lang + ': Pfeil hoch springt nicht ans Ende');
      taste('ArrowDown'); if (akt() !== 'bz-pal-o0') f.push(lang + ': Pfeil runter springt nicht an den Anfang');
      taste('Tab'); if (akt() !== 'bz-pal-o1') f.push(lang + ': Tab wählt nicht die nächste Zeile');
      if (document.activeElement !== inp) f.push(lang + ': Fokus verlässt die Eingabe');
      taste('Escape'); if (document.querySelector('.bz-pal-hg')) f.push(lang + ': Esc schließt nicht');
    }
    __ende(); return f;
  });
  ok('Befehlszeile', !befehle.length, befehle.join(' | ') || 'Einheit, Wert mit „=“, Anfügen, Pfeile, Tab, Esc in beiden Sprachen');

  // 6 Mehrere Grafiken ändern
  const sammel = await p.evaluate(async () => {
    const A = GS.App, S = GS.Sammel, f = [];
    await __start('de', 'de');
    const ids = A.p.grafiken.slice(0, 4).map((g) => g.id), vorher = JSON.stringify(A.p), n0 = A.undoS.length;
    const ae = { dec: '1', tempo: 'zuegig', suchen: { von: 'Q1', nach: 'Q 1', gross: true, wort: false, bereiche: { titel: true, angaben: true, inhalt: true, daten: true } } };
    const plan = S.planen(ids, ae), json0 = A.p.grafiken.map((g) => JSON.stringify(g));
    S.anwenden(ids, ae);
    const geaendert = A.p.grafiken.filter((g, i) => JSON.stringify(g) !== json0[i]).length;
    if (geaendert !== plan.anzahl) f.push('Vorschau ' + plan.anzahl + ', geändert ' + geaendert);
    if (A.undoS.length !== n0 + 1) f.push((A.undoS.length - n0) + ' Rückgängig-Schritte');
    const mitDec = A.p.grafiken.filter((g) => ids.includes(g.id) && (GS.MODULE[g.modul].felder || []).some((x) => x.k === 'dec'));
    if (mitDec.some((g) => g.felder.dec !== 1)) f.push('Nachkommastellen nicht als Zahl: ' + mitDec.map((g) => JSON.stringify(g.felder.dec)).join(','));
    if ((plan.proArt.dec || {}).passt !== ids.length - mitDec.length) f.push('Zählung „passt nicht“ falsch');
    A.undo(); if (JSON.stringify(A.p) !== vorher) f.push('Rückgängig stellt den Stand nicht wieder her');
    const n1 = A.undoS.length, leer = S.anwenden(ids, { tempo: A.p.grafiken[0].anim.tempo === 'zuegig' ? 'zuegig' : A.p.grafiken[0].anim.tempo, kennzeichnung: A.p.grafiken[0].kennzeichnung || '' });
    if (leer.anzahl && A.undoS.length === n1) f.push('Änderung ohne Rückgängig-Schritt');
    if (!leer.anzahl && A.undoS.length !== n1) f.push('Rückgängig-Schritt ohne Änderung');
    /* Assistent auf Englisch und Deutsch */
    for (const lang of ['en', 'de']) {
      GS.spracheSetzen(lang, false);
      const d = S.oeffnen(ids.slice(0, 3)); await __w(50);
      const titel = d.querySelector('h2').textContent, fuss = d.querySelector('.links-t').textContent;
      if (titel !== (lang === 'en' ? 'Edit multiple graphics' : 'Mehrere Grafiken ändern')) f.push(lang + ': Titel ' + titel);
      if (fuss !== (lang === 'en' ? '3 of ' + A.p.grafiken.length + ' graphics selected' : '3 von ' + A.p.grafiken.length + ' Grafiken ausgewählt')) f.push(lang + ': Fuß ' + fuss);
      /* ungültige Zahl sperrt „Prüfen und anwenden“ */
      d.querySelector('.dlg-fuss .btn.primaer').click(); await __w(50);
      const h = d.querySelector('[data-sm-art="halten"]'); h.value = 'abc'; h.dispatchEvent(new Event('input', { bubbles: true })); await __w(350);
      if (!d.querySelector('.dlg-fuss .btn.primaer').disabled) f.push(lang + ': ungültige Haltezeit lässt sich anwenden');
      const h2 = d.querySelector('[data-sm-art="halten"]'); h2.value = lang === 'en' ? '2.5' : '2,5'; h2.dispatchEvent(new Event('input', { bubbles: true })); await __w(350);
      if (d.querySelector('.dlg-fuss .btn.primaer').disabled) f.push(lang + ': gültige Haltezeit gesperrt');
      if (S.planen(ids.slice(0, 1), { halten: lang === 'en' ? '2.5' : '2,5' }).grafiken[0].nachher.anim.halten !== 2.5) f.push(lang + ': Haltezeit nicht als 2,5 gelesen');
      d.zu();
    }
    __ende(); return f;
  });
  ok('Mehrere Grafiken ändern', !sammel.length, sammel.join(' | ') || 'Vorschau entspricht Ergebnis, ein Rückgängig-Schritt, Nachkommastellen als Zahl, Assistent in beiden Sprachen');

  // 7 Offene Stellen der Vorlage mit englischem Beispiel
  const offen = await p.evaluate(async () => {
    const A = GS.App, Z = GS.Buehne, f = [], key = 'saeulen', m = GS.MODULE[key];
    const enTitel = 'Critical vulnerabilities are closed faster (test)', enKat = 'Q1 test';
    const k0 = m.beispiel.daten.zeilen[0][0];
    /* eigene Testübersetzung, damit das englische Beispiel sicher vom deutschen abweicht */
    const alt = Object.assign({}, (GS.I18N.m.en || {})[key]);
    GS.I18N.module('en', { [key]: { [m.beispiel.titel]: enTitel, [k0]: enKat } });
    GS.inhaltFest('en');
    const bsp = GS.beispielVon(key);
    if (bsp.titel !== enTitel) f.push('englisches Beispiel nicht übersetzt');
    const g = GS.clone(Object.assign(GS.neueGrafik(key, false), bsp, { id: 'test', modul: key }));
    const o1 = Z.offen(g), titel = o1.find((x) => x.bind === 'titel');
    if (!titel || !titel.offen) f.push('englischer Beispieltitel nicht als offen erkannt');
    if (!o1.some((x) => /^daten\./.test(x.bind) && x.offen)) f.push('englische Beispielbeschriftung nicht als offen erkannt');
    const gde = GS.clone(Object.assign({}, g, { titel: m.beispiel.titel }));
    if (!(Z.offen(gde).find((x) => x.bind === 'titel') || {}).offen) f.push('deutscher Beispieltitel in englischem Projekt nicht als offen erkannt');
    g.titel = 'Own title'; if ((Z.offen(g).find((x) => x.bind === 'titel') || {}).offen) f.push('eigener Titel als offen gemeldet');
    GS.inhaltFest('de');
    const gd = GS.clone(Object.assign(GS.neueGrafik(key, false), m.beispiel, { id: 'test2', modul: key }));
    if (!(Z.offen(gd).find((x) => x.bind === 'titel') || {}).offen) f.push('deutscher Beispieltitel nicht als offen erkannt');
    GS.I18N.m.en[key] = alt; GS.I18N._bsp = {}; GS.I18N._std = {};
    __ende(); return f;
  });
  ok('Offene Stellen mit englischem Beispiel', !offen.length, offen.join(' | ') || 'GS.beispielVon und deutsches Original');

  // 8 Oberfläche auf Englisch und Deutsch
  const ui = await p.evaluate(async () => {
    const A = GS.App, f = [];
    GS.I18N.fehlend.clear();
    await __start('en', 'en');
    const reiter = () => [...document.querySelectorAll('.reiter [data-t]')].map((x) => x.textContent.replace(/\d+$/, '').trim());
    const r = reiter(); ['Content', 'Data', 'Steps', 'Element', 'Graphic'].forEach((t) => { if (!r.includes(t)) f.push('Reiter fehlt: ' + t + ' (' + r.join(', ') + ')'); });
    for (const t of ['inhalt', 'daten', 'schritte', 'element', 'grafik']) { A.tab = t; A.inspektorRendern(); await __w(20); }
    A.tab = 'daten'; A.inspektorRendern();
    if (!/Data table/.test(document.querySelector('.inspektor h3').textContent)) f.push('Datentabelle nicht englisch');
    const it = A.player.fr.items.find((x) => x.e.t === 'rect' && x.e.bind); A.sel = A.wurzel(it.e.id); A.tab = 'element'; A.auswahlZeichnen(); A.inspektorRendern(); GS.Buehne.dekoJetzt(); await __w(30);
    const leiste = document.querySelector('.bz-leiste'); if (!leiste || leiste.hidden || !/Duplicate/.test(leiste.textContent)) f.push('Leiste am Element nicht englisch');
    A.sel = null; A.auswahlZeichnen();
    GS.Inspektor.symbolWahl('cloud', () => {}); await __w(30);
    if (!/Cloud, cloud service/.test(document.querySelector('.dlg').textContent)) f.push('Symbolbegriffe nicht englisch');
    document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
    A.aktion('bz-blatt'); await __w(50); if (!/Cell and element highlight each other/.test((document.querySelector('.bz-blatt') || {}).textContent || '')) f.push('Datenblatt nicht englisch'); A.aktion('bz-blatt');
    GS.Buehne.palette(); await __w(30); document.querySelector('.bz-pal-hg').remove();
    const kontext = GS.I18N.fehlendListe('en', '#inspektor').map((x) => x.s);
    if (kontext.length) f.push('fehlend im Zusammenhang #inspektor: ' + kontext.slice(0, 5).join('; '));
    __ende();
    await __start('de', 'de');
    const rd = reiter(); ['Inhalt', 'Daten', 'Schritte', 'Element', 'Grafik'].forEach((t) => { if (!rd.includes(t)) f.push('deutscher Reiter fehlt: ' + t); });
    A.tab = 'daten'; A.inspektorRendern();
    if (!/Datentabelle/.test(document.querySelector('.inspektor h3').textContent)) f.push('Datentabelle nicht deutsch');
    __ende(); return f;
  });
  ok('Oberfläche auf Englisch und Deutsch', !ui.length, ui.join(' | ') || 'Reiter, Datentabelle, Leiste, Symbolbegriffe, Datenblatt');

  // 9 Reiter „Schritte“ und „Element“ nach dem Wechsel der Grafik: keine Schritte der vorigen Grafik, kein Schreiben jenseits des Endes
  const wechsel = await p.evaluate(async () => {
    const A = GS.App, N = GS.Inspektor, f = [];
    for (const lang of ['de', 'en']) {
      await __start(lang, lang);
      /* Paare mit unterschiedlicher Schrittzahl, auch die Folge aus dem Prüfbericht (freie Szene → Lagebild) */
      const nach = (k) => A.p.grafiken.find((g) => g.modul === k);
      const paare = [['szene', 'lagebild'], ['lagebild', 'netzplan'], ['netzplan', 'topo'], ['topo', 'alluvial'], ['alluvial', 'blasenzeit']].map(([a, b]) => [nach(a), nach(b)]).filter(([a, b]) => a && b);
      if (paare.length < 4) f.push(lang + ': Beispielprojekt ohne passende Grafiken');
      for (const [ga, gb] of paare) {
        A.waehle(ga.id); await __w(400);
        A.tab = 'schritte'; A.inspektorRendern();
        A.waehle(gb.id);
        /* sofort: Zeilen der vorigen Grafik dürfen nicht erscheinen */
        const fremd = [...document.querySelectorAll('.inspektor .schritt-ed')].filter((x) => x.getAttribute('data-gid') !== gb.id).length;
        if (fremd) f.push(lang + ': ' + gb.modul + ' zeigt sofort ' + fremd + ' Schritte von ' + ga.modul);
        await __w(500);
        const soll = A.player.sz && A.player.sz.gid === gb.id ? A.player.sz.steps.length : -1;
        const ist = document.querySelectorAll('.inspektor .schritt-ed').length, kopf = document.querySelectorAll('.inspektor h3')[1].textContent;
        if (soll < 1 || ist !== soll) f.push(lang + ': ' + ga.modul + ' → ' + gb.modul + ': ' + ist + ' Zeilen statt ' + soll);
        if (!new RegExp('\\(' + soll + '\\)').test(kopf)) f.push(lang + ': Überschrift „' + kopf.trim() + '“ statt ' + soll + ' Schritte');
        if ([...document.querySelectorAll('.inspektor .schritt-ed')].some((x) => x.getAttribute('data-gid') !== gb.id)) f.push(lang + ': Zeilen gehören nicht zu ' + gb.modul);
      }
      /* Schreiben: Zeile einer anderen Grafik oder jenseits des Endes verändert g.schritte nicht */
      const g = A.g(), n = A.player.sz.steps.length, vorher = JSON.stringify(g.schritte || []), u0 = A.undoS.length;
      const zeile = document.createElement('div'); zeile.className = 'schritt-ed'; zeile.setAttribute('data-gid', 'fremd');
      const inp = document.createElement('input'); inp.setAttribute('data-act-input', 'schritt'); inp.setAttribute('data-f', 'titel'); inp.setAttribute('data-k', String(n + 1)); inp.value = 'EDITED'; zeile.appendChild(inp);
      document.querySelector('.inspektor').appendChild(zeile);
      N.eingabe('schritt', inp); zeile.setAttribute('data-gid', g.id); N.eingabe('schritt', inp);
      inp.setAttribute('data-k', String(n)); N.eingabe('schritt', inp); zeile.remove();
      if (JSON.stringify(g.schritte || []) !== vorher || A.undoS.length !== u0) f.push(lang + ': Schreiben jenseits von ' + n + ' Schritten oder in fremder Zeile verändert g.schritte: ' + JSON.stringify(g.schritte));
      /* gültige Zeile schreibt weiter */
      const echt = document.querySelector('.inspektor .schritt-ed input[data-act-input="schritt"][data-f="titel"][data-k="0"]');
      if (!echt) f.push(lang + ': erste Schrittzeile fehlt'); else { echt.value = 'Neu 1'; echt.dispatchEvent(new Event('input', { bubbles: true })); if ((A.g().schritte[0] || {}).titel !== 'Neu 1') f.push(lang + ': gültige Schrittzeile schreibt nicht'); A.undo(); await __w(50); }
      /* Element: Schrittliste aus dem Aufbau der eigenen Grafik, lesbarer Name statt Kennung */
      const gs = nach('saeulen') || (A.p.grafiken.push(GS.neueGrafik('saeulen')), A.p.grafiken[A.p.grafiken.length - 1]), gz = nach('szene');
      A.waehle(gz.id); await __w(400);
      A.waehle(gs.id); A.tab = 'element'; A.inspektorRendern(); await __w(500);
      const it = A.player.fr.items.find((x) => x.e.t === 'rect' && x.e.bind && x.e.kat != null);
      A.sel = A.wurzel(it.e.id); A.auswahlZeichnen(); A.inspektorRendern();
      const opt = document.querySelectorAll('#e-schritt option').length - 1;
      if (opt !== A.player.sz.steps.length) f.push(lang + ': Element zeigt ' + opt + ' Schritte statt ' + A.player.sz.steps.length);
      const h = document.querySelector('.inspektor h3'), name = (h.querySelector('.el-name') || {}).textContent || '';
      if (!name || name.indexOf(':') >= 0 || name.indexOf(String(it.e.kat)) < 0) f.push(lang + ': Elementname „' + name + '“');
      if (h.getAttribute('title') !== A.sel) f.push(lang + ': Kennung nicht im Tooltip');
      A.sel = 'quelle'; A.inspektorRendern();
      const nq = (document.querySelector('.inspektor h3 .el-name') || {}).textContent;
      if (nq !== (lang === 'en' ? 'Source' : 'Quelle')) f.push(lang + ': Name der Quelle „' + nq + '“');
      A.sel = null; A.auswahlZeichnen();
      /* Kacheln im Lagebild: Titel der verwiesenen Grafik statt Kennung */
      const gl = nach('lagebild'); A.waehle(gl.id); A.tab = 'inhalt'; A.inspektorRendern(); await __w(100);
      const titel = [...document.querySelectorAll('.inspektor .liste-ed .et')].map((x) => x.textContent);
      if (!titel.length || titel.some((t) => /^g[0-9a-z]{6,}$/.test(t) || !/^\d+ {2}\S/.test(t))) f.push(lang + ': Kacheln heißen ' + titel.join(', '));
    }
    __ende(); return f;
  });
  ok('Schritte und Element nach dem Wechsel der Grafik', !wechsel.length, wechsel.join(' | ') || 'eigene Schritte nach dem Aufbau, kein Schreiben jenseits des Endes, lesbare Namen');

  // 10 Befehlszeile „Add row“ / „Zeile anfügen“ und Kürzel je System
  const zeileBefehl = await p.evaluate(async () => {
    const A = GS.App, Z = GS.Buehne, N = GS.Inspektor, f = [];
    for (const lang of ['de', 'en']) {
      await __start(lang, lang);
      const g = A.g(), kc = g.daten.spalten.findIndex((s) => s.typ === 'text'), n0 = g.daten.zeilen.length;
      for (const q of lang === 'en' ? ['Add row', 'add a new row', 'append row'] : ['Zeile anfügen', 'neue Zeile hinzufügen', 'eine Zeile anfügen']) {
        const l = Z.befehle(q);
        const allgemein = l.find((x) => { const m = /[“„]([^“”]*)[“”]/.exec(x.t); return m && /^(?:(?:a|an|new|neue?|eine?)\s+)*(?:rows?|zeilen?)$/i.test(m[1].trim()); });
        if (allgemein) f.push(lang + ': „' + q + '“ bietet ' + allgemein.t);
        if (!l.length || !/: /.test(l[0].t)) f.push(lang + ': „' + q + '“ zuerst ' + (l[0] ? l[0].t : 'nichts'));
      }
      const b = Z.befehle(lang === 'en' ? 'Add row' : 'Zeile anfügen')[0]; b.f(); await __w(60);
      const neu = A.g().daten.zeilen[n0];
      if (!neu || /^(row|zeile)$/i.test(String(neu[kc]))) f.push(lang + ': neue Zeile heißt ' + (neu && neu[kc]));
      A.undo(); await __w(30);
      const b2 = Z.befehle(lang === 'en' ? 'add row Q9 2030' : 'Zeile Q9 2030 anfügen')[0];
      if (!b2 || b2.t.indexOf('Q9 2030') < 0) f.push(lang + ': Beschriftung nach „Zeile“ nicht übernommen'); else { b2.f(); await __w(60); if (A.g().daten.zeilen[n0][kc] !== 'Q9 2030') f.push(lang + ': Zeile heißt ' + A.g().daten.zeilen[n0][kc]); A.undo(); await __w(30); }
      if (A.g().daten.zeilen.length !== n0) f.push(lang + ': Rückgängig unvollständig');
    }
    /* Kürzel: ⌘ auf dem Mac, sonst Strg/Ctrl (Bühnenleiste, Kurzanleitung, Einfügen) */
    const istMac = N.istMac;
    for (const mac of [true, false]) {
      N.istMac = () => mac;
      for (const lang of ['de', 'en']) {
        GS.spracheSetzen(lang, false);
        const k = N.strg(), soll = mac ? '⌘' : (lang === 'en' ? 'Ctrl' : 'Strg');
        if (k !== soll) f.push(lang + (mac ? ' Mac' : '') + ': Kürzel ' + k);
        const d = A.hilfe(), txt = d.textContent; document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
        if (txt.indexOf(soll + '+V') < 0 || txt.indexOf(soll + '+K') < 0) f.push(lang + (mac ? ' Mac' : '') + ': Kurzanleitung ohne ' + soll + '+V/K');
        if (mac && /\b(Strg|Ctrl)\+[VK]\b/.test(txt.slice(0, 600))) f.push(lang + ' Mac: Kurzanleitung zeigt noch Strg/Ctrl');
      }
    }
    N.istMac = istMac;
    __ende(); return f;
  });
  ok('Befehlszeile „Zeile anfügen“ und Kürzel je System', !zeileBefehl.length, zeileBefehl.join(' | ') || '„Add row“ und „Zeile anfügen“ legen keine Zeile „row“ an, ⌘ auf dem Mac');

  // 11 Mehrere Grafiken ändern: Namen der Schalter ohne zusammengesetzte Sätze
  const namen = await p.evaluate(async () => {
    const A = GS.App, S = GS.Sammel, f = [];
    await __start('de', 'de');
    for (const lang of ['de', 'en']) {
      GS.spracheSetzen(lang, false);
      const d = S.oeffnen(A.p.grafiken.slice(0, 2).map((g) => g.id)); await __w(30);
      d.querySelector('.dlg-fuss .btn.primaer').click(); await __w(30);
      const a = d.querySelector('[data-sm-an="anpassungen"]'), q = d.querySelector('[data-sm-an="quelle"]');
      const soll = lang === 'en' ? ['Remove manual adjustments to elements', 'Change source'] : ['Manuelle Anpassungen an Elementen entfernen', 'Quelle ändern'];
      if (!a || a.getAttribute('aria-label') !== soll[0]) f.push(lang + ': ' + (a && a.getAttribute('aria-label')));
      if (!q || q.getAttribute('aria-label') !== soll[1]) f.push(lang + ': ' + (q && q.getAttribute('aria-label')));
      d.zu();
    }
    __ende(); return f;
  });
  ok('Mehrere Grafiken ändern: Namen der Schalter', !namen.length, namen.join(' | ') || 'Aufräumen heißt wie seine Bezeichnung, sonst „{l} ändern“');

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden'));
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
