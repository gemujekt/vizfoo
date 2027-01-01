// vizfoo · Teilprüfung Speichern mit Zusammenführen, zwei Fassungen, Entferntes, bereinigte Kopie, Sicherung (src/29-fassungen.js, 29b-datei.js)
// Echte Fenster mit echten Dateien in einem Ordner. Die Dateidialoge sind nachgestellt: window.showOpenFilePicker und showSaveFilePicker
// liefern Attrappen mit Inhalt, Änderungszeit und Rechten; gelesen und geschrieben wird über Node.
// Aufruf: node tests/teil-fassungen.js [--edition ORDNER] [--bilder ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ED = path.resolve(arg('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const DATEI = path.resolve(ED, JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8')).ausgabe || 'dist/vizfoo.html');
const BILDER = arg('--bilder', ''), ORDNER = fs.mkdtempSync(path.join(os.tmpdir(), 'vizfoo-fassungen-'));
let gut = 0; const schlecht = [];
const ok = (name, b, info) => { if (b) gut++; else schlecht.push(name); console.log((b ? '  ok    ' : '  FEHLER') + '  ' + name + (info && !b ? '  ·  ' + String(info).slice(0, 700) : '')); };
const J = JSON.stringify;

(async () => {
  const b = require('./browser-de')(await chromium.launch()), fehler = [];
  const ROH = fs.readFileSync(DATEI, 'utf8'), LEER = '<script type="application/json" id="app-state"></script>';
  const wo = (n) => path.join(ORDNER, n);
  let zeit = Date.now(); const spur = [];
  const schreib = (n, t) => { fs.writeFileSync(wo(n), t); zeit += 1000; fs.utimesSync(wo(n), zeit / 1000, zeit / 1000); };
  const standIn = (n) => { const m = /id="app-state">([\s\S]*?)<\/script>/.exec(fs.readFileSync(wo(n), 'utf8')); return m && m[1] ? JSON.parse(m[1]) : null; };
  const mitStand = (st) => ROH.replace(LEER, () => LEER.slice(0, -9) + J(st).replace(/</g, '\\u003c') + '</script>');
  let danach = null;                     /* läuft einmal nach dem nächsten Schreiben: jemand anderes überschreibt */
  const kontext = async (opt, sicherung) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }, opt));
    await c.exposeFunction('__platte', (was, n, t) => {
      spur.push(was + ' ' + n);
      if (was === 'lies') return fs.existsSync(wo(n)) ? { text: fs.readFileSync(wo(n), 'utf8'), zeit: Math.round(fs.statSync(wo(n)).mtimeMs) } : null;
      schreib(n, t); const f = danach; danach = null; if (f) f(n); return true;
    });
    /* die automatische Sicherung nur dort, wo sie geprüft wird: sonst bieten geschlossene Fenster ihren Stand an */
    if (!sicherung) await c.addInitScript(() => { try { localStorage.setItem('vizfoo-sicherung', 'aus'); } catch (e) { /* ohne Speicher */ } });
    await c.addInitScript(() => {
      window.__recht = 'granted'; window.__frage = 'granted'; window.__wahl = null;
      const weg = (n) => new DOMException(n, n);
      window.__griff = (name) => ({ kind: 'file', name,
        queryPermission: async () => window.__recht, requestPermission: async () => { window.__gefragt = (window.__gefragt || 0) + 1; window.__recht = window.__frage; return window.__recht; },
        getFile: async () => { const d = await __platte('lies', name); if (!d) throw weg('NotFoundError'); return new File([d.text], name, { lastModified: d.zeit, type: 'text/html' }); },
        createWritable: async () => { if (window.__recht !== 'granted') throw weg('NotAllowedError'); let t = ''; return { write: async (x) => { t += await x.text(); }, close: async () => { await __platte('schreib', name, t); }, abort: async () => {} }; } });
      const waehle = (art) => async (o) => { window.__dialog = { art, vorschlag: o && o.suggestedName }; const n = window.__wahl; if (!n) throw weg('AbortError'); if (art === 'neu') await __platte('schreib', n, ''); return art === 'neu' ? __griff(n) : [__griff(n)]; };
      window.showOpenFilePicker = waehle('oeffnen'); window.showSaveFilePicker = waehle('neu');
    });
    return c;
  };
  const auf = async (c, n) => {
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('dialog', (d) => d.accept().catch(() => {}));
    p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    await p.goto('file://' + (n ? wo(n) : DATEI)); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
    await p.evaluate(() => { GS.Datei.TAKT = 1e9; window.__w = (ms) => new Promise((r) => setTimeout(r, ms)); window.__knopf = (t) => { const k = [...document.querySelectorAll('.dlg-hg:last-of-type button, .toast button, .datei-zeile button')].filter((x) => x.textContent.trim() === t).pop(); if (!k) throw new Error('Knopf fehlt: ' + t); k.click(); }; });
    return p;
  };
  const wahl = (p, n) => p.evaluate((n) => { window.__wahl = n; }, n);
  const ruhe = (p) => p.evaluate(async () => { for (let i = 0; i < 400 && GS.Datei.laeuft; i++) await __w(10); await __w(120); });
  /* erstes Speichern in einem Fenster: Erklärung, Dialog „Öffnen“, lesen, schreiben */
  const erst = async (p, n) => { await wahl(p, n); await p.keyboard.press('ControlOrMeta+s'); const k = p.getByRole('button', { name: 'Datei auswählen' }); if (await k.count()) await k.click(); await ruhe(p); };
  const speichern = async (p) => { await p.locator('.tb [data-act="speichern"]').click(); await ruhe(p); };
  const bild = async (p, n) => { if (BILDER) { fs.mkdirSync(BILDER, { recursive: true }); await p.waitForTimeout(700); await p.screenshot({ path: path.join(BILDER, n + '.png') }); } };
  const meldung = (p) => p.evaluate(() => (document.querySelector('.toast') || {}).textContent || '');
  const dlg = (p) => p.evaluate(() => { const l = [...document.querySelectorAll('.dlg-hg')].pop(); return l ? l.textContent : ''; });
  const zu = (p) => p.evaluate(() => GS.App.allesSchliessen());
  const titel = (p, i) => p.evaluate((i) => GS.App.p.grafiken[i].titel, i);
  const setze = (p, i, t) => p.evaluate(([i, t]) => { const A = GS.App; A.commit(() => { A.p.grafiken[i].titel = t; }); }, [i, t]);
  const leiste = (p) => p.evaluate(() => (document.querySelector('.datei-zeile') || {}).textContent || '');
  const inDatei = (n) => standIn(n).projekt.grafiken.map((g) => g.titel);

  /* ---------------------------------------------------------------- Ausgangsdatei mit fünf Folien, einmal mit Buch, einmal wie aus 2.8.1 */
  let c = await kontext(), p = await auf(c);
  const grund = await p.evaluate(() => {
    const A = GS.App, gs = ['balken', 'saeulen', 'linie', 'donut'].map((k, i) => { const g = GS.neueGrafik(k); g.id = 'g' + (i + 1); g.titel = 'Titel ' + (i + 1); return g; });
    const f = GS.neueGrafik('folie'); f.id = 'fo'; f.titel = 'Titel 5'; f.teile = ['balken', 'textblock'].map((k, i) => { const t = GS.neueGrafik(k); t.id = 't' + (i + 1); t.feld = i; t.titel = 'Teil ' + (i + 1); return t; }); gs.push(f);
    A.projektNeu(gs, 'Strategie'); A.p.grafiken[0].schritte = [{ titel: 'Anfang', notiz: 'GEHEIME NOTIZ' }]; A.commit(() => { A.p.meta.storyline = { kernbotschaft: 'GEHEIMER PLAN', folien: [] }; });
    return JSON.parse(JSON.stringify(A.standDatei()));
  });
  const mitBuch = mitStand(grund), alt281 = mitStand({ cfg: grund.cfg, projekt: grund.projekt, ansicht: grund.ansicht });
  const kennung = grund.buch.id;
  await c.close();

  /* ---------------------------------------------------------------- 1 Zwei Fenster, dieselbe Datei */
  for (const [art, inhalt] of [['Datei mit Buch', mitBuch], ['Datei aus vizfoo 2.8.1', alt281]]) {
    c = await kontext(); schreib('gem.html', inhalt);
    const a = await auf(c, 'gem.html'), q = await auf(c, 'gem.html');
    await setze(a, 0, 'JANA'); await wahl(a, 'gem.html'); await a.keyboard.press('ControlOrMeta+s');
    const erkl = await dlg(a); await bild(a, art.includes('Buch') ? '1-erstes-speichern' : '1b');
    await a.getByRole('button', { name: 'Datei auswählen' }).click(); await ruhe(a);
    ok(art + ': erstes Speichern erklärt den Weg und nennt den Dateinamen', /„gem\.html“/.test(erkl) && /Als neue Datei speichern/.test(erkl), erkl);
    ok(art + ': gespeichert, nachgelesen, nichts mehr offen', /Gespeichert: gem\.html/.test(await meldung(a)) && !(await a.evaluate(() => GS.App.dirty)) && inDatei('gem.html')[0] === 'JANA', await meldung(a));
    await q.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[1].daten.zeilen[0][1] = 777; }); A.commit(() => { A.p.grafiken.splice(3, 1); }, { was: 'alles' }); });
    await erst(q, 'gem.html'); const m = await meldung(q); if (art.includes('Buch')) await bild(q, '2-meldung-uebernommen');
    const d = standIn('gem.html').projekt.grafiken;
    ok(art + ': zweites Fenster vereint statt zu überschreiben', d.length === 4 && d[0].titel === 'JANA' && d[1].daten.zeilen[0][1] === 777 && await titel(q, 0) === 'JANA', m);
    ok(art + ': Meldung nennt das Übernommene mit „Ansehen“ und „Zurücknehmen“', /Aus der Datei übernommen: 1 Änderung\./.test(m) && /Ansehen/.test(m) && /Zurücknehmen/.test(m), m);
    await setze(a, 2, 'JANA ZWEI'); await speichern(a);
    ok(art + ': bekannte Datei ohne weiteren Dialog; fremdes Entfernen kommt an, Tabellen bleiben ganz', (await a.evaluate(() => [GS.App.p.grafiken.length, GS.App.p.grafiken[1].daten.zeilen[0][1], GS.App.p.grafiken[0].daten.zeilen.length > 2].join())) === '4,777,true' && !(await dlg(a)) && inDatei('gem.html')[2] === 'JANA ZWEI', J(inDatei('gem.html')));
    ok(art + ': Entferntes steht in beiden Fenstern unter „Entfernt“', /Entfernt \(1\)/.test(await a.locator('.entfernt').textContent()) && /Entfernt \(1\)/.test(await q.locator('.entfernt').textContent()));
    if (art.includes('Buch')) {
      await a.evaluate(() => __knopf('Ansehen')); const ue = await dlg(a); await bild(a, '3-ansehen'); await zu(a);
      ok('„Ansehen“ zeigt Entferntes und Geändertes mit Ort', /Entfernt.*Folie 4: Titel 4/.test(ue) && /Geändert.*Folie 2: Titel 2.*Daten, Zeile 1/.test(ue), ue);
      await a.evaluate(() => GS.App.undo()); await a.waitForTimeout(100); ok('Ein Rückgängig-Schritt nimmt alles aus der Datei zurück', (await a.evaluate(() => GS.App.p.grafiken.length + ' ' + GS.App.p.grafiken[2].titel + ' ' + (GS.App.p.grafiken[1].daten.zeilen[0][1] !== 777))) === '5 JANA ZWEI true' && !(await a.locator('.entfernt').count()));
      await a.evaluate(() => GS.App.redo()); ok('Wiederholen bringt es zurück', (await a.evaluate(() => GS.App.p.grafiken.length + ' ' + GS.App.p.grafiken[1].daten.zeilen[0][1])) === '4 777');
    }
    ok(art + ': der Verweis auf die Datei liegt nicht im Browser', await a.evaluate(() => Object.keys(localStorage).every((k) => !/gem\.html|griff|handle/.test(k + localStorage.getItem(k)))));
    await c.close();
  }

  /* ---------------------------------------------------------------- 2 Hindernisse */
  c = await kontext(); schreib('gem.html', mitBuch);
  const fremd = JSON.parse(J(grund)); delete fremd.buch; fremd.projekt.meta.titel = 'Fremdes Projekt'; fremd.projekt.grafiken.forEach((g) => { g.id = 'z' + g.id; }); schreib('fremd.html', mitStand(fremd));
  p = await auf(c, 'gem.html'); await setze(p, 0, 'MEINE'); const vorher = fs.readFileSync(wo('fremd.html'), 'utf8');
  await erst(p, 'fremd.html'); let t = await dlg(p); await bild(p, '4-falsche-datei');
  ok('Falsche Datei: nichts geschrieben, Meldung nennt sie', /andere Präsentation/.test(t) && /Fremdes Projekt/.test(t) && fs.readFileSync(wo('fremd.html'), 'utf8') === vorher && await p.evaluate(() => GS.App.dirty && !GS.App.handle), t); await zu(p);
  schreib('text.html', '<html><body>Hallo</body></html>'); await erst(p, 'text.html'); t = await dlg(p); ok('Datei ohne Präsentation bleibt unverändert', /keine vizfoo-Präsentation/.test(t) && /Hallo/.test(fs.readFileSync(wo('text.html'), 'utf8')), t); await zu(p);
  await p.evaluate(() => { window.__recht = 'prompt'; window.__frage = 'denied'; }); await erst(p, 'gem.html'); t = await dlg(p);
  ok('Rechte verweigert: nichts geschrieben, Ausweg angeboten', /nicht ändern/.test(t) && /Als neue Datei speichern/.test(t) && inDatei('gem.html')[0] === 'Titel 1' && await p.evaluate(() => GS.App.dirty), t); await zu(p);
  await p.evaluate(() => { window.__recht = 'prompt'; window.__frage = 'granted'; }); await erst(p, 'gem.html'); ok('Beim nächsten Versuch erlaubt: gespeichert', inDatei('gem.html')[0] === 'MEINE');
  const neuer = standIn('gem.html'); neuer.buch.v = 99; schreib('gem.html', mitStand(neuer)); await setze(p, 0, 'NACHHER'); await speichern(p); t = await dlg(p);
  ok('Neuere Fassung: schreibt nicht hinein und erklärt den Weg', /neueren Fassung/.test(t) && standIn('gem.html').buch.v === 99, t); await zu(p);
  fs.unlinkSync(wo('gem.html')); await speichern(p); t = await dlg(p); ok('Datei verschwunden: „Als neue Datei speichern“', /nicht mehr da/.test(t), t);
  await wahl(p, 'neu.html'); await p.getByRole('button', { name: 'Als neue Datei speichern' }).click(); await ruhe(p);
  ok('Speichern unter: neue Datei, dieselbe Kennung', standIn('neu.html').buch.id === kennung && inDatei('neu.html')[0] === 'NACHHER' && await p.evaluate(() => GS.App.handle.name === 'neu.html' && !GS.App.dirty));
  await wahl(p, null); await p.evaluate(() => { GS.App.handle = null; }); await setze(p, 1, 'X'); await p.keyboard.press('ControlOrMeta+s'); await ruhe(p);
  ok('Abgebrochener Dialog: Hinweis mit Ausweg, Arbeit bleibt offen', /Noch nicht gespeichert/.test(await meldung(p)) && await p.evaluate(() => GS.App.dirty), await meldung(p));
  await wahl(p, 'eigen.html'); await p.evaluate(() => GS.Datei.alsEigene()); await ruhe(p);
  ok('Als eigene Präsentation: neue Kennung in Datei und Fenster', standIn('eigen.html').buch.id !== kennung && await p.evaluate(() => GS.App.buch.id) === standIn('eigen.html').buch.id);
  await c.close();

  /* ---------------------------------------------------------------- 3 Gleichzeitig */
  c = await kontext(); schreib('gem.html', mitBuch);
  { const a = await auf(c, 'gem.html'), q = await auf(c, 'gem.html'); await setze(a, 0, 'JANA'); await setze(q, 1, 'PAUL'); await erst(a, 'gem.html');
    const nurPaul = await q.evaluate(() => GS.App.serialisieren());
    await setze(a, 2, 'JANA DREI'); danach = () => schreib('gem.html', nurPaul); await speichern(a);
    ok('Überschrieben vor dem Nachlesen: vizfoo merkt es und vereint erneut', J(inDatei('gem.html').slice(0, 3)) === J(['JANA', 'PAUL', 'JANA DREI']) && /Gespeichert/.test(await meldung(a)), J(inDatei('gem.html')));
    schreib('gem.html', nurPaul); await a.evaluate(() => GS.Datei.schauen()); const z = await leiste(a); await bild(a, '5-arbeit-fehlt');
    ok('Überschrieben nach dem Nachlesen: Zeile meldet fehlende eigene Arbeit', /fehlt Arbeit/.test(z) && /Erneut speichern/.test(z), z);
    await a.evaluate(() => __knopf('Erneut speichern')); await ruhe(a); ok('Erneut speichern stellt alles her', J(inDatei('gem.html').slice(0, 3)) === J(['JANA', 'PAUL', 'JANA DREI']) && !(await leiste(a)));
    await erst(q, 'gem.html'); await setze(q, 1, 'PAUL ZWEI'); await speichern(q); await a.evaluate(() => GS.Datei.schauen()); const h = await leiste(a); await bild(a, '6-datei-geaendert');
    ok('Gemeinsame Datei: ruhiger Hinweis, noch nichts verändert', /Die Datei hat sich geändert\./.test(h) && await titel(a, 1) === 'PAUL', h);
    await a.evaluate(() => __knopf('Einarbeiten')); await ruhe(a); ok('Einarbeiten übernimmt; ohne eigene Änderung ist nichts zu speichern', await titel(a, 1) === 'PAUL ZWEI' && !(await a.evaluate(() => GS.App.dirty)));
    await a.evaluate(() => GS.Datei.schauen()); ok('Danach bleibt es ruhig', !(await leiste(a)));
    /* Schreiben im Feld: Strg+S schließt die Eingabe ab und behält den Fokus */
    await a.evaluate(() => { GS.App.waehle('g1'); }); await a.locator('#i-titel').click(); await a.keyboard.press('ControlOrMeta+a'); await a.keyboard.type('AUS DEM FELD'); await a.keyboard.press('ControlOrMeta+s'); await ruhe(a);
    ok('Speichern aus dem Schreibfeld: Text ist drin, Fokus bleibt', inDatei('gem.html')[0] === 'AUS DEM FELD' && await a.evaluate(() => document.activeElement.id === 'i-titel'), J(inDatei('gem.html'))); }
  await c.close();

  /* ---------------------------------------------------------------- 4 Neues Projekt vergisst die Datei */
  c = await kontext(); schreib('gem.html', mitBuch); p = await auf(c, 'gem.html'); await setze(p, 0, 'ALT'); await erst(p, 'gem.html');
  for (const [name, tu] of [['Neues Projekt', () => { GS.App.projektNeu([GS.neueGrafik('balken')]); }], ['Beispielprojekt', () => { GS.App.beispielLaden(GS.Beispiele.liste[0].id); }],
    ['Projektvorlage', () => { const A = GS.App; A.vorlageAnlegen(A.VORLAGEN[0]); }], ['Projekt ersetzen', () => { const A = GS.App; A.jsonUebernehmen({ format: GS.FORMAT, meta: { sprache: 'de' }, grafiken: [GS.clone(GS.neueGrafik('balken'))] }); __knopf('Projekt ersetzen'); }],
    ['KI neues_projekt', () => window.vizfoo.aufruf('vizfoo_schreiben', { modus: 'neues_projekt', titel: 'T', grafiken: [{ modul: 'balken', titel: 'Der Umsatz steigt', daten: { zeilen: [['A', 1], ['B', 2]] } }] })]]) {
    await p.waitForFunction(() => !!window.vizfoo); await p.evaluate(tu);
    const n = await p.evaluate(() => ({ id: GS.App.buch.id, h: !!GS.App.handle, aus: GS.App.ausDatei, alt: JSON.stringify(GS.Buch.packen(GS.App.buch)).includes('Titel 2') }));
    await p.evaluate(() => GS.App.undo()); const r = await p.evaluate(() => [GS.App.buch.id, GS.App.handle && GS.App.handle.name, GS.App.ausDatei, GS.App.p.grafiken[0].titel]);
    ok(name + ': neue Kennung, Datei vergessen, nichts Altes im Buch; Rückgängig stellt beides her', n.id !== kennung && !n.h && !n.aus && !n.alt && J(r) === J([kennung, 'gem.html', true, 'ALT']), J([n, r]));
  }
  await p.evaluate(() => { GS.App.redo(); }); ok('Wiederholen wechselt wieder', await p.evaluate((k) => GS.App.buch.id !== k && !GS.App.handle, kennung)); await p.evaluate(() => GS.App.undo());
  await setze(p, 1, 'WEITER'); await speichern(p); ok('Danach speichert die alte Datei weiter wie vorher', inDatei('gem.html')[1] === 'WEITER' && inDatei('gem.html').length === 5);
  await c.close();

  /* ---------------------------------------------------------------- 5 Fassung einarbeiten durch Ablegen; Fassungen entscheiden */
  c = await kontext(); schreib('gem.html', mitBuch);
  p = await auf(c, 'gem.html');
  { const q = await auf(c, 'gem.html');
    await q.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[0].titel = 'Kosten sinken um 12 Prozent'; A.p.grafiken[1].daten.zeilen[0][1] = 11; A.p.grafiken[2].titel = 'Andere Linie'; A.p.grafiken.splice(3, 1); }, { was: 'alles' }); });
    schreib('kopie.html', await q.evaluate(() => GS.App.serialisieren())); await q.close();
    await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[0].titel = 'Kosten sinken deutlich'; A.p.grafiken[1].daten.zeilen[0][1] = 22; }, { was: 'alles' }); });
    const ablegen = (n) => p.evaluate(async (n) => { const d = await __platte('lies', n), dt = new DataTransfer(); document.querySelector('.toast').classList.remove('zeigen'); dt.items.add(new File([d.text], n, { type: /json$/.test(n) ? 'application/json' : 'text/html' })); const o = { dataTransfer: dt, bubbles: true, cancelable: true }, ziel = document.querySelector('.links'); ziel.dispatchEvent(new DragEvent('dragover', o)); window.__zone = document.body.classList.contains('fassung-ablegen'); ziel.dispatchEvent(new DragEvent('drop', o)); for (let i = 0; i < 100 && !document.querySelector('.dlg-hg') && !document.querySelector('.toast.zeigen'); i++) await __w(20); }, n);
    await ablegen('kopie.html'); const ue = await dlg(p); await bild(p, '7-einarbeiten');
    ok('Ablegen im ganzen Fenster: Überblick vorher, noch nichts verändert', await p.evaluate(() => window.__zone) && /Aus „kopie\.html“ kommen: .*1 Folie entfernt.*2 offene Fassungen/.test(ue) && /zwei Fassungen/.test(ue) && await p.evaluate(() => GS.App.p.grafiken.length === 5 && !GS.Fassungen.anzahl()), ue);
    await p.evaluate(() => __knopf('Abbrechen')); await p.waitForTimeout(60); ok('Abbrechen lässt alles, wie es ist', await p.evaluate(() => GS.App.p.grafiken.length === 5 && !GS.Fassungen.anzahl()));
    await ablegen('kopie.html'); await p.evaluate(() => __knopf('Einarbeiten')); await p.waitForTimeout(300); const m = await meldung(p);
    ok('Eingearbeitet: neue Werte da, Streitfälle als zwei Fassungen, kein Dialog von selbst', await p.evaluate(() => GS.App.p.grafiken.length === 4 && GS.Fassungen.anzahl() === 2 && GS.App.p.grafiken[2].titel === 'Andere Linie' && !document.querySelector('.dlg-hg')) && /Eingearbeitet/.test(m), m);
    const zeichen = await p.evaluate(async () => { await __w(200); return { karten: [...document.querySelectorAll('.karte-g')].map((k) => !!k.querySelector('.fa-marke')).join(), feld: !!document.querySelector('.inspektor .fa-feld'), rand: !!document.querySelector('#i-titel.fa-offen') }; });
    ok('Kleines Zeichen an der Karte und am betroffenen Feld', zeichen.karten === 'true,true,false,false' && zeichen.feld && zeichen.rand, J(zeichen)); await bild(p, '8-zeichen');
    await p.evaluate(() => GS.App.undo()); ok('Ein Schritt nimmt das ganze Einarbeiten zurück', await p.evaluate(() => GS.App.p.grafiken.length === 5 && !GS.Fassungen.anzahl() && GS.App.p.grafiken[0].titel === 'Kosten sinken deutlich'));
    await p.evaluate(() => GS.App.redo()); ok('Wiederholen bringt Werte und Fassungen zurück', await p.evaluate(() => GS.App.p.grafiken.length === 4 && GS.Fassungen.anzahl() === 2), await p.evaluate(() => GS.Fassungen.anzahl() + ' ' + GS.App.p.grafiken.length));
    /* Dialog, nur mit der Tastatur */
    await p.locator('.karte-g[data-id="g1"] .fa-marke').focus(); await p.keyboard.press('Enter'); await p.waitForFunction(() => document.querySelectorAll('.fa-bild svg').length === 2); const fd = await dlg(p); await bild(p, '9-zwei-fassungen');
    ok('Dialog zeigt beide Folien, Bezeichnungen, 1 / 2 und beide Texte', /Zwei Fassungen: Aussage-Titel, Folie 1/.test(fd) && /Ihre Fassung/.test(fd) && /Fassung aus der Datei/.test(fd) && /1 \/ 2/.test(fd) && /sinken deutlich/.test(fd) && /um 12 Prozent/.test(fd) && await p.evaluate(() => document.querySelectorAll('.fa-rahmen').length === 2), fd);
    const jetzt = await titel(p, 0), andere = jetzt === 'Kosten sinken deutlich' ? 'Kosten sinken um 12 Prozent' : 'Kosten sinken deutlich';
    ok('Fokus steht auf „Diese behalten“', await p.evaluate(() => new Promise((r) => setTimeout(() => r(document.activeElement.textContent), 80))) === 'Diese behalten');
    await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    ok('„Andere nehmen“ setzt den Wert und blättert weiter', await titel(p, 0) === andere && /Folie 2/.test(await dlg(p)) && await p.evaluate(() => GS.Fassungen.anzahl() === 1), await dlg(p));
    await p.getByRole('button', { name: 'Beide als Folien behalten' }).click(); await p.waitForTimeout(300);
    const beide = await p.evaluate(() => GS.App.p.grafiken.map((g) => (g.daten ? g.daten.zeilen[0][1] : '')).slice(1, 3).sort().join());
    ok('„Beide als Folien behalten“ stellt eine Kopie daneben und schließt nach der letzten', beide === '11,22' && !(await dlg(p)) && await p.evaluate(() => GS.App.p.grafiken.length === 5 && !GS.Fassungen.anzahl() && !document.querySelector('.fa-marke, .fa-feld')), beide);
    await p.evaluate(() => { GS.App.undo(); GS.App.undo(); }); ok('Entscheidungen lassen sich einzeln zurücknehmen; die zurückgenommene Kopie gilt nicht als entfernt', await p.evaluate(() => GS.Fassungen.entfernt().length === 1) && await titel(p, 0) === jetzt && await p.evaluate(() => GS.Fassungen.anzahl() === 2 && GS.App.p.grafiken.length === 4));
    await p.evaluate(() => { GS.Fassungen.oeffnen(); __knopf('Diese behalten'); }); await zu(p); ok('„Diese behalten“ lässt den Wert und schließt die Frage', await titel(p, 0) === jetzt && await p.evaluate(() => GS.Fassungen.anzahl() === 1));
    /* Ort verschwindet */
    await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken.splice(1, 1); }, { was: 'alles' }); }); await p.evaluate(() => GS.Fassungen.oeffnen()); const oo = await dlg(p); await bild(p, '10-ohne-platz');
    ok('Fassung einer entfernten Folie: zurückholen, kopieren oder verwerfen', /wurde entfernt/.test(oo) && /Text kopieren/.test(oo) && /Verwerfen/.test(oo) && !/Andere nehmen/.test(oo), oo);
    await p.evaluate(() => __knopf('Folie zurückholen')); await p.waitForTimeout(200); ok('Folie von dort zurückholen: Die Frage steht wieder an ihrer Stelle', /Zwei Fassungen: Daten, Zeile 1/.test(await dlg(p)) && await p.evaluate(() => GS.App.p.grafiken.length === 4), await dlg(p));
    await zu(p); await p.evaluate(() => { GS.App.undo(); GS.Fassungen.oeffnen(); });
    await p.evaluate(() => __knopf('Verwerfen')); await p.waitForTimeout(100); ok('Verwerfen räumt sie weg', await p.evaluate(() => !GS.Fassungen.anzahl()) && !(await dlg(p)));
    await ablegen('kopie.html'); ok('Dieselbe Datei noch einmal: nichts Neues', /nichts Neues/.test(await meldung(p)) && !(await dlg(p)), await meldung(p)); }
  /* ganze Folie als Fassung: ältere Fassung hat ohne Buch gespeichert; JSON; bearbeitete Empfängerfassung */
  { const st = standIn('gem.html'); delete st.buch; st.projekt.grafiken[2].titel = 'Von 2.8.1'; st.projekt.grafiken[2].daten.zeilen[0][1] = 5; st.projekt.grafiken.splice(0, 1);
    for (const [name, datei, text] of [['Datei ohne Buch', 'alt.html', mitStand(st)], ['JSON', 'projekt.json', J(Object.assign({ format: 'vizfoo' }, st.projekt))], ['Bearbeitete Empfängerfassung', 'empf.html', mitStand({ cfg: { modus: 'empfaenger', stufe: 'voll' }, projekt: st.projekt })]]) {
      const q = await auf(c, 'gem.html'); schreib(datei, text);
      await q.evaluate(async (n) => { const d = await __platte('lies', n); GS.Datei.einarbeiten(new File([d.text], n)); for (let i = 0; i < 100 && !document.querySelector('.dlg-hg'); i++) await __w(20); }, datei);
      const d = await dlg(q); if (name[0] === 'B') await bild(q, '11-empfaenger'); await q.evaluate(() => __knopf('Einarbeiten')); await q.waitForTimeout(200);
      const r = await q.evaluate(() => ({ n: GS.App.p.grafiken.length, titel: GS.App.p.grafiken[2].titel, f: GS.Fassungen.liste().map((x) => x.art + x.nr).join(), notiz: GS.App.p.grafiken[0].schritte[0].notiz }));
      ok(name + ': Fehlendes gilt nicht als gelöscht, Abweichendes steht als ganze Folie daneben', /gilt nicht als gelöscht/.test(d) && J(r) === J({ n: 5, titel: 'Titel 3', f: 'folie3', notiz: 'GEHEIME NOTIZ' }), J(r) + d);
      if (name === 'Datei ohne Buch') {
        await q.evaluate(() => GS.Fassungen.oeffnen()); await q.waitForFunction(() => document.querySelectorAll('.fa-bild svg').length === 2); const f = await dlg(q); await bild(q, '12-ganze-folie'); ok('Ganze Folie als Fassung nennt die Unterschiede', /Unterschiede:.*Aussage-Titel.*Daten, Zeile 1/.test(f), f);
        await q.evaluate(() => __knopf('Andere nehmen')); await q.waitForTimeout(100); ok('Andere Folie nehmen', await q.evaluate(() => GS.App.p.grafiken[2].titel === 'Von 2.8.1' && GS.App.p.grafiken[2].id === 'g3' && GS.App.p.grafiken[2].daten.zeilen[0][1] === 5 && !GS.Fassungen.anzahl()));
        await q.evaluate(() => GS.App.undo()); ok('und zurück', await q.evaluate(() => GS.App.p.grafiken[2].titel === 'Titel 3' && GS.Fassungen.anzahl() === 1), await q.evaluate(() => GS.App.p.grafiken[2].titel + GS.Fassungen.anzahl()));
        await q.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken.splice(2, 1); }, { was: 'alles' }); GS.Fassungen.oeffnen(); __knopf('Als Folie einfügen'); }); ok('Fassung einer entfernten Folie als eigene Folie einfügen', await q.evaluate(() => GS.App.p.grafiken.length === 5 && GS.App.p.grafiken[4].titel === 'Von 2.8.1' && !GS.Fassungen.anzahl()));
      }
      await q.close();
    }
    schreib('fremd.html', mitStand(fremd)); await p.evaluate(async () => { const d = await __platte('lies', 'fremd.html'); await GS.Datei.einarbeiten(new File([d.text], 'fremd.html')); }); const f = await dlg(p); ok('Andere Präsentation: Einarbeiten abgelehnt, Übernahme angeboten', /andere Präsentation/.test(f) && /Inhalte übernehmen/.test(f), f); await zu(p); }
  { const q = await auf(c, 'gem.html'); const r = await q.evaluate(async () => { const d = await __platte('lies', 'gem.html'); await GS.Datei.einarbeiten(new File([d.text], 'gem.html'), Promise.resolve(__griff('gem.html'))); const a = GS.App.handle && GS.App.handle.name; GS.App.handle = null; await GS.Datei.einarbeiten(new File([d.text], 'gem (Konflikt).html'), Promise.resolve(__griff('gem (Konflikt).html'))); return [a, GS.App.handle]; });
    ok('Hineingezogene eigene Datei wird Speicherziel, eine Konfliktkopie nie', r[0] === 'gem.html' && r[1] === null, J(r)); }
  await c.close();

  /* ---------------------------------------------------------------- 6 Entferntes */
  c = await kontext(); schreib('gem.html', mitBuch); p = await auf(c, 'gem.html');
  ok('Solange nichts entfernt ist, ist nichts zu sehen', !(await p.locator('.entfernt').count()));
  await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken.push(GS.neueGrafik('balken')); }, { was: 'alles' }); A.undo(); }); await p.waitForTimeout(120);
  ok('Einfügen und Rückgängig gilt nicht als „Entfernt“', !(await p.locator('.entfernt').count()) && await p.evaluate(() => GS.App.p.grafiken.length === 5));
  await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken.splice(1, 1); }, { was: 'alles' }); A.undo(); A.redo(); }); await p.waitForTimeout(120);
  ok('Entfernen, Rückgängig, Wiederholen: Es steht wieder unter „Entfernt“', /Entfernt \(1\)/.test(await p.locator('.entfernt').textContent())); await p.evaluate(() => GS.App.undo());
  { const vor = await p.evaluate(() => JSON.stringify(GS.App.p.grafiken.map((g) => g)));
    await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken.splice(1, 1); }, { was: 'alles' }); A.commit(() => { A.p.grafiken[3].teile.splice(0, 1); }, { was: 'alles' }); });
    await p.locator('.en-kopf').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400); const l = await p.locator('.entfernt').textContent(); await bild(p, '13-entfernt');
    ok('Folie und Teil stehen unter „Entfernt (2)“, mit der Tastatur aufklappbar', /Entfernt \(2\)/.test(l) && /Titel 2.*Folie/.test(l) && /Teil 1.*Teil einer Folie/.test(l) && await p.evaluate(() => document.activeElement.classList.contains('en-kopf')), l);
    await p.locator('.entfernt li', { hasText: 'Titel 2' }).getByRole('button', { name: 'Zurückholen' }).click(); await p.waitForTimeout(150);
    await p.locator('.entfernt li', { hasText: 'Teil 1' }).getByRole('button', { name: 'Zurückholen' }).click(); await p.waitForTimeout(150);
    ok('Zurückholen: vollständig und an derselben Stelle', await p.evaluate(() => JSON.stringify(GS.App.p.grafiken)) === vor && !(await p.locator('.entfernt').count()));
    await p.evaluate(() => GS.App.undo()); await p.waitForTimeout(100); ok('Zurückholen ist ein Rückgängig-Schritt', await p.evaluate(() => GS.App.p.grafiken[4].teile.length === 1) && /Entfernt \(1\)/.test(await p.locator('.entfernt').textContent()));
    /* Feld inzwischen belegt: als eigene Folie */
    await p.evaluate(() => { const A = GS.App; A.commit(() => { const t = GS.neueGrafik('textblock'); t.feld = 0; A.p.grafiken[4].teile.push(t); }, { was: 'alles' }); }); await p.waitForTimeout(100);
    ok('Teil ohne freien Platz: „Als eigene Folie einfügen“', /Als eigene Folie einfügen/.test(await p.locator('.entfernt').textContent())); await p.getByRole('button', { name: 'Als eigene Folie einfügen' }).click(); await p.waitForTimeout(100);
    ok('und er steht als Folie dahinter', await p.evaluate(() => GS.App.p.grafiken.length === 6 && GS.App.p.grafiken[5].titel === 'Teil 1' && GS.App.p.grafiken[5].feld === undefined) && !(await p.locator('.entfernt').count())); }
  { /* zwei Personen füllen dasselbe Feld */
    const [q, r] = [await auf(c, 'gem.html'), await auf(c, 'gem.html')];
    for (const [s, t] of [[q, 'VON JANA'], [r, 'VON PAUL']]) await s.evaluate((t) => { const A = GS.App; A.commit(() => { const f = A.p.grafiken[4]; f.teile = f.teile.filter((x) => x.feld !== 0); const n = GS.neueGrafik('textblock'); n.feld = 0; n.titel = t; f.teile.push(n); }, { was: 'alles' }); }, t);
    schreib('teil.html', await q.evaluate(() => GS.App.serialisieren())); await q.close();
    await r.evaluate(async () => { const d = await __platte('lies', 'teil.html'), l = GS.Datei.lesen(d.text); GS.Datei.uebernehmen(GS.Datei.pruefe(l), l); await __w(150); });
    const l = await r.evaluate(() => GS.Fassungen.entfernt().filter((x) => x.weg).map((x) => x.art + ' ' + x.titel + ' ' + x.knopf));
    ok('Zwei Teile für dasselbe Feld: der zweite steht unter „Entfernt“ mit „Als eigene Folie einfügen“', l.length === 1 && /Teil ohne Platz, Folie 5 VON (JANA|PAUL) Als eigene Folie/.test(l[0]), J(l));
    await r.evaluate(() => { const F = GS.Fassungen; F.zurueckholen(F.entfernt().find((x) => x.weg)); }); ok('Beide sind danach zu sehen', await r.evaluate(() => { const g = GS.App.p.grafiken; return g.length === 6 && /VON/.test(g[5].titel) && g[4].teile.filter((t) => t.feld === 0).length === 1 && !GS.Fassungen.entfernt().some((x) => x.weg); })); await r.close(); }
  { /* Zeile mit später Arbeit und abgelöste Form, aus einer zweiten Fassung */
    const q = await auf(c, 'gem.html'), r = await auf(c, 'gem.html');
    await q.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[0].daten.zeilen[1][1] = 4711; A.p.grafiken[2].titel = 'SPAET'; A.p.grafiken[2].daten.zeilen.push(['Neu', 1, 2, 3].slice(0, A.p.grafiken[2].daten.spalten.length)); }, { was: 'alles' }); }); schreib('spaet.html', await q.evaluate(() => GS.App.serialisieren())); await q.close();
    await r.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[0].daten.zeilen.splice(1, 1); }, { was: 'alles' }); const n = GS.neueGrafik('donut'); n.id = 'g3'; A.commit(() => { A.p.grafiken[2] = n; }, { was: 'alles' }); }); await r.waitForTimeout(100);
    ok('Eigene Zeile gelöscht, Form gewechselt: allein noch kein Eintrag', !(await r.locator('.entfernt').count()));
    await r.evaluate(async () => { const d = await __platte('lies', 'spaet.html'); GS.Datei.einarbeiten(new File([d.text], 'spaet.html')); for (let i = 0; i < 100 && !document.querySelector('.dlg-hg, .toast.zeigen'); i++) await __w(20); if (document.querySelector('.dlg-hg')) __knopf('Einarbeiten'); await __w(200); });
    const l = await r.evaluate(() => GS.Fassungen.entfernt().map((x) => x.art + ': ' + x.titel)); ok('Späte Arbeit an Zeile und früherer Darstellung erscheint', l.length === 2 && l.some((x) => /^Zeile, Folie 1: .*4711/.test(x)) && l.some((x) => /^Frühere Darstellung von Folie 3/.test(x)), J(l));
    await r.evaluate(() => { const F = GS.Fassungen; F.zurueckholen(F.entfernt().find((x) => /^Zeile/.test(x.art))); F.zurueckholen(F.entfernt().find((x) => /^Frühere/.test(x.art))); });
    ok('Beides vollständig zurückgeholt', await r.evaluate(() => { const g = GS.App.p.grafiken; return g[0].daten.zeilen.some((z) => z[1] === 4711) && g[2].modul === 'linie' && g[2].daten.zeilen.some((z) => z[0] === 'Neu') && !GS.Fassungen.entfernt().length; }), await r.evaluate(() => JSON.stringify([GS.App.p.grafiken[2].modul, GS.App.p.grafiken[0].daten.zeilen, GS.Fassungen.entfernt().map((x) => x.art)]))); await r.close(); }
  { await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[2].titel = 'STRENG GEHEIM'; }); A.commit(() => { A.p.grafiken.splice(2, 1); }, { was: 'alles' }); }); await p.waitForTimeout(150);
    await p.locator('.entfernt [aria-label^="Endgültig entfernen"]').click(); const d = await dlg(p); await bild(p, '14-endgueltig'); ok('Endgültig entfernen fragt nach', /nicht mehr zurückholen/.test(d), d);
    await p.getByRole('dialog').getByRole('button', { name: 'Endgültig entfernen' }).click(); await p.waitForTimeout(150); ok('Endgültig heißt auch: nicht mehr in der Datei', !(await p.locator('.entfernt').count()) && !/STRENG GEHEIM/.test(await p.evaluate(() => JSON.stringify(GS.App.standDatei())))); }
  await c.close();

  /* ---------------------------------------------------------------- 7 Weitergeben: bereinigte Kopie, Empfängerfassung, Exporte */
  c = await kontext(); schreib('gem.html', mitBuch); p = await auf(c, 'gem.html');
  { await p.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[1].titel = 'FRUEHERER TITEL'; }); A.commit(() => { A.p.grafiken[1].titel = 'Heutiger Titel'; A.p.meta.bausteine = [{ id: 'b1', name: 'GEHEIMER BAUSTEIN', grafik: GS.neueGrafik('balken') }]; }); A.commit(() => { A.p.versionen.push({ name: 'GEHEIMER STAND', zeit: A.zeitpunkt(), anzahl: 1, daten: '{}' }); }, { was: 'keine' }); A.commit(() => { A.p.grafiken[3].titel = 'WEGGEWORFEN'; }); A.commit(() => { A.p.grafiken.splice(3, 1); }, { was: 'alles' }); });
    await erst(p, 'gem.html'); const m = await meldung(p); await bild(p, '15-reste');
    ok('Meldung nach dem Speichern nennt Reste und die bereinigte Kopie', /enthält noch 1 entfernte Folie\./.test(m) && /Bereinigte Kopie speichern/.test(m), m);
    await setze(p, 0, 'Noch einmal'); await speichern(p); ok('Beim nächsten Speichern wird das nicht wiederholt', /^Gespeichert: gem\.html/.test(await meldung(p)), await meldung(p));
    await p.evaluate(() => GS.Datei.kopieDialog()); const d = await dlg(p); await bild(p, '16-bereinigt'); ok('Vier Häkchen, alle gesetzt', (await p.locator('.ko-wahl input:checked').count()) === 4, d);
    await wahl(p, 'kopie.html'); await p.getByRole('button', { name: 'Kopie speichern …' }).click(); await ruhe(p); const t2 = fs.readFileSync(wo('kopie.html'), 'utf8').replace(/<script type="application\/x-gs-gzip"[\s\S]*?<\/script>/g, '');
    ok('Bereinigte Kopie enthält nichts von früher', !/FRUEHERER TITEL|WEGGEWORFEN|GEHEIM|Titel 2/.test(t2) && inDatei('kopie.html').length === 4 && standIn('kopie.html').buch.ueb, (/.{40}(FRUEHERER TITEL|WEGGEWORFEN|GEHEIM|Titel 2).{40}/.exec(t2) || [''])[0]);
    ok('Meldung bittet, auch die eigene Datei zu speichern; das Speicherziel bleibt', /Speichern Sie auch Ihre eigene Datei/.test(await meldung(p)) && await p.evaluate(() => GS.App.dirty && GS.App.handle.name === 'gem.html')); await bild(p, '17-kopie-gespeichert');
    await p.evaluate(() => __knopf('Eigene Datei speichern')); await ruhe(p);
    const q = await auf(c, 'kopie.html'); await q.evaluate(() => { const A = GS.App; A.commit(() => { A.p.grafiken[1].titel = 'EXTERN'; }); A.commit(() => { A.p.grafiken.splice(2, 1); }, { was: 'alles' }); }); schreib('zurueck.html', await q.evaluate(() => GS.App.serialisieren())); await q.close();
    const n = await auf(c, 'gem.html'); await n.evaluate(async () => { const x = await __platte('lies', 'zurueck.html'); GS.Datei.einarbeiten(new File([x.text], 'zurueck.html')); for (let i = 0; i < 100 && !document.querySelector('.dlg-hg'); i++) await __w(20); __knopf('Einarbeiten'); await __w(200); });
    ok('Bearbeitete Kopie kommt zurück: sauber eingearbeitet, Notizen und Plan bleiben', await n.evaluate(() => { const g = GS.App.p.grafiken; return g.length === 3 && g[1].titel === 'EXTERN' && g[0].schritte[0].notiz === 'GEHEIME NOTIZ' && !!GS.App.p.meta.storyline && !GS.Fassungen.anzahl(); }), await n.evaluate(() => JSON.stringify(GS.App.p.grafiken.map((g) => g.titel)) + GS.Fassungen.anzahl())); await n.close();
    /* Exporte */
    await setze(p, 0, 'FRUEHER EINS'); await setze(p, 0, 'Jetzt');
    const ex = await p.evaluate(async () => { const A = GS.App, alt = A.download, out = {}; let bl = null; A.download = (x) => { bl = x; }; const nimm = async (n, f) => { bl = null; const r = await f(); out[n] = bl ? await bl.text() : String(r || ''); }; await nimm('html', () => GS.Export.html({ welche: 'alle', stufe: 'voll' })); await nimm('json', () => GS.Export.json(true)); await nimm('csv', () => GS.Export.csv(A.p.grafiken[0])); A.download = alt; return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [v.length, /WEGGEWORFEN|FRUEHER|"buch"|"\$o"|"korb"/.test(v.replace(/<script type="application\/x-gs-gzip"[\s\S]*?<\/script>/g, ''))]])); });
    ok('Empfängerfassung und Exporte enthalten weder Buch noch Früheres', Object.values(ex).every(([l, x]) => l > 50 && !x), J(ex));
    const empf = await p.evaluate(() => GS.Export.html({ welche: 'alle', stufe: 'voll' })); schreib('e.html', empf); const e = await auf(c, 'e.html'); await wahl(e, 'e-neu.html');
    await e.evaluate(async () => { const A = GS.App; A.bearbeiten = true; A.commit(() => { A.p.grafiken[0].titel = 'VOM EMPFAENGER'; }); A.speichern(false); await __w(400); }); const se = standIn('e-neu.html');
    ok('Bearbeitete Empfängerfassung: immer neue Datei, ohne Buch', se && !se.buch && se.projekt.grafiken[0].titel === 'VOM EMPFAENGER' && se.cfg.modus === 'empfaenger', J(se && Object.keys(se))); }
  await c.close();

  /* ---------------------------------------------------------------- 8 Gesicherte Stände */
  c = await kontext(); schreib('gem.html', mitBuch);
  { const a = await auf(c, 'gem.html'), q = await auf(c, 'gem.html'), st = (p, n) => p.evaluate((n) => { const A = GS.App; A.commit(() => A.p.versionen.push({ name: n, zeit: A.zeitpunkt(), anzahl: 1, daten: '{"n":"' + n + '"}' }), { was: 'keine' }); }, n), namen = () => standIn('gem.html').projekt.versionen.map((v) => v.name).join();
    await st(a, 'eins'); await erst(a, 'gem.html'); await st(q, 'zwei'); await erst(q, 'gem.html'); await setze(a, 0, 'x'); await speichern(a); ok('Gesicherte Stände beider Fenster gesammelt, ohne Doppel', namen() === 'eins,zwei', namen());
    await a.evaluate(() => GS.App.commit(() => GS.App.p.versionen.splice(0, 1), { was: 'keine' })); await speichern(a); await setze(a, 0, 'y'); await speichern(a); ok('Ein gelöschter Stand kommt nicht zurück', namen() === 'zwei', namen()); }
  await c.close();

  /* ---------------------------------------------------------------- 9 Automatische Sicherung */
  c = await kontext({}, true); schreib('gem.html', mitBuch);
  { const staende = (p) => p.evaluate(async () => (await GS.Sicherung.alle()).map((x) => (x.gespeichert ? 'gespeichert ' : 'offen ') + x.kennung)), warteDialog = (p) => p.waitForSelector('.dlg-hg', { timeout: 4000 }).then(() => true, () => false);
    let a = await auf(c, 'gem.html'); await setze(a, 0, 'GESPEICHERT'); await erst(a, 'gem.html'); await a.waitForTimeout(200);
    ok('Nach dem Speichern bleibt die Sicherung', J(await staende(a)) === J(['gespeichert ' + kennung]), J(await staende(a))); await a.close();
    a = await auf(c, 'gem.html'); await a.waitForTimeout(500); ok('Alles steht in der Datei: kein Angebot, Sicherung aufgeräumt', !(await dlg(a)) && !(await staende(a)).length, await dlg(a) + J(await staende(a)));
    await setze(a, 1, 'ZWEITE ARBEIT'); await erst(a, 'gem.html'); await a.waitForTimeout(200); await a.close();
    schreib('kopie2.html', mitBuch); a = await auf(c, 'kopie2.html'); await a.waitForTimeout(400); ok('Eine andere Kopie derselben Präsentation: kein Angebot', !(await dlg(a)), await dlg(a)); await a.close();
    schreib('gem.html', mitBuch); a = await auf(c, 'gem.html'); await warteDialog(a); let d = await dlg(a); await bild(a, '18-sicherung-fehlt'); ok('Fehlt gespeicherte Arbeit in der Datei, bietet vizfoo sie an', /fehlt Ihre Arbeit/.test(d), d);
    await a.evaluate(() => { __knopf('Einarbeiten'); }); await a.waitForTimeout(200); ok('Einarbeiten holt sie zurück', J(await a.evaluate(() => GS.App.p.grafiken.slice(0, 2).map((g) => g.titel))) === J(['GESPEICHERT', 'ZWEITE ARBEIT']) && await a.evaluate(() => GS.App.dirty)); await erst(a, 'gem.html');
    /* nicht gespeicherte Arbeit, während sich die Datei weiterentwickelt */
    await setze(a, 2, 'UNGESICHERT'); await a.waitForTimeout(1700); await a.close();
    const q = await auf(c, 'kopie2.html'); await q.waitForTimeout(300); d = await dlg(q); await zu(q); await q.evaluate(async () => { const x = await __platte('lies', 'gem.html'); const l = GS.Datei.lesen(x.text); GS.Datei.uebernehmen(GS.Datei.pruefe(l), l); const A = GS.App; A.commit(() => { A.p.grafiken[3].titel = 'VON PAUL'; }); }); schreib('gem.html', await q.evaluate(() => GS.App.serialisieren())); await q.evaluate(() => GS.Sicherung.erledigt()); await q.close();
    a = await auf(c, 'gem.html'); await warteDialog(a); d = await dlg(a); ok('Nicht gespeicherte Änderungen werden angeboten', /nicht in der Datei stehen/.test(d), d);
    await a.evaluate(() => __knopf('Wiederherstellen')); await a.waitForTimeout(300); ok('Wiederherstellen arbeitet ein, statt zu ersetzen', J(await a.evaluate(() => GS.App.p.grafiken.slice(2, 4).map((g) => g.titel))) === J(['UNGESICHERT', 'VON PAUL']) && await a.evaluate(() => GS.App.buch.id) === kennung, J(await a.evaluate(() => GS.App.p.grafiken.map((g) => g.titel))));
    ok('Eigene frühere Eingaben heißen weiter „Ihre Fassung“', await a.evaluate(() => GS.Fassungen.eigene.size > 1)); await a.close(); }
  await c.close();

  /* ---------------------------------------------------------------- 9b Während einer Runde (nachgestellt): Speichern schreibt eine Kopie */
  c = await kontext(); schreib('gem.html', mitBuch);
  { const a = await auf(c, 'gem.html'), q = await auf(c, 'gem.html'); await setze(q, 1, 'PAUL OHNE RUNDE'); await erst(q, 'gem.html'); await setze(a, 2, 'VOR DER RUNDE');
    const buchVor = await a.evaluate(() => {
      const A = GS.App, N = GS.Anschluss, B = GS.Buch, R = GS.Regelwerk; N.abgeben(null); const k = B.uebergeben(A.buch), start = R.klon(k.S.p), S = R.klonStand(k.S); let n = 0;
      N.runde = { S, wer: 'ich', eigenes: (p) => { R.anwenden(S, { ...p, f: 'fr', n: ++n, wer: 'ich' }); return p; } };
      GS.Runde = { aktiv: true, id: k.id, ueb: k.ueb, S, alsBuch: () => B.ausRunde({ id: k.id, ueb: k.ueb, start, uhr: k.uhr, nr: n, S }), einarbeiten: (b) => { window.__gerufen = b.id; const x = B.vergleichsOps({ S }, b); N.handeln(x); return { art: 'vergleich' }; } };
      A.commit(() => { A.p.grafiken[0].titel = 'IN DER RUNDE'; }); return A.buch.pakete.length;
    });
    await erst(a, 'gem.html'); ok('Runde: Datei enthält die Runde und die Arbeit von außen, ohne Fassungen', J(inDatei('gem.html').slice(0, 3)) === J(['IN DER RUNDE', 'PAUL OHNE RUNDE', 'VOR DER RUNDE']) && !Object.keys(standIn('gem.html').buch.basis.fass).length && !/"g",\["grafiken"/.test(J(standIn('gem.html').buch.pakete)), J(inDatei('gem.html')) + await meldung(a));
    ok('Runde: A.buch und der gemeinsame Stand bleiben unberührt', await a.evaluate(() => GS.App.buch.pakete.length) === buchVor && await titel(a, 1) === 'Titel 2');
    await setze(q, 1, 'PAUL ZWEI'); await speichern(q); await a.evaluate(() => GS.Datei.schauen()); ok('Runde: die Datei wird nicht beobachtet', !(await leiste(a)));
    await a.evaluate(async () => { const d = await __platte('lies', 'gem.html'); GS.Datei.einarbeiten(new File([d.text], 'gem.html')); for (let i = 0; i < 100 && !document.querySelector('.dlg-hg'); i++) await __w(20); __knopf('Einarbeiten'); await __w(150); }); ok('Runde: „Fassung einarbeiten“ geht an GS.Runde.einarbeiten', await a.evaluate(() => window.__gerufen) === kennung); }
  await c.close();

  /* ---------------------------------------------------------------- 10 Menü, Englisch, schmale Fenster */
  for (const [lang, breite] of [['de', 1280], ['en', 1440], ['en', 1280]]) {
    c = await kontext({ viewport: { width: breite, height: 860 } }); schreib('gem.html', mitBuch); p = await auf(c, 'gem.html');
    const r = await p.evaluate(async (lang) => {
      const A = GS.App, F = GS.Fassungen, D = GS.Datei, fehlt = () => GS.I18N.fehlendListe('en').filter((x) => !x.key).map((x) => x.s);
      if (lang === 'en') A.spracheWechseln('en', { still: true }); GS.I18N.fehlend.clear();
      const S = A.buch, l = { p: null }, st = JSON.parse(JSON.stringify(A.standDatei())), B = GS.Buch, R = GS.Regelwerk; void l; void S;
      const x = B.lesen(st.buch, st.projekt), pp = R.klon(x.S.p); pp.grafiken[0].titel = 'Costs fall by 12 percent'; pp.grafiken[0].daten.zeilen[0][1] = 99; pp.grafiken.splice(3, 1); B.anhaengen(x, 'fremd1', R.jklon(R.ableiten(x.S.p, pp)));
      A.commit(() => { A.p.grafiken[0].titel = 'Costs fall considerably'; A.p.grafiken[0].daten.zeilen[0][1] = 98; }, { was: 'alles' });
      const li = D.ausStand({ projekt: x.S.p, buch: B.packen(x) }), e = D.pruefe(li); D.ansehen(e.u, 'x'); A.allesSchliessen();
      const schritt = D.uebernehmen(e, li); D.melden('gem.html', { schritt, u: e.u }); await __w(200); F.offen = true; F.entferntZeichnen(); await __w(300); window.__fehlt = fehlt; return { leiste: getComputedStyle(document.querySelector('.entfernt')).display, breit: document.documentElement.scrollWidth };
    }, lang);
    await bild(p, '20-haupt-' + lang + '-' + breite);
    await p.evaluate(() => GS.Fassungen.oeffnen()); await p.waitForFunction(() => document.querySelectorAll('.fa-bild svg').length === 2); await bild(p, '21-fassungen-' + lang + '-' + breite);
    const passt = await p.evaluate(() => { const d = document.querySelector('.dlg').getBoundingClientRect(); return d.left >= 0 && d.right <= innerWidth && d.bottom <= innerHeight; }); await zu(p);
    await p.evaluate(() => { const D = GS.Datei; D.kopieDialog(); GS.App.allesSchliessen(); ['fremd', 'neuer', 'keine', 'weg', 'recht'].forEach((a) => { D.hindernis(a, 'x.html', { projekt: { meta: {} } }); GS.App.allesSchliessen(); }); const F = GS.Fassungen; F.endgueltig(F.entfernt()); GS.App.allesSchliessen(); });
    await p.locator('.tb [data-act="mehr"]').click(); const menu = await p.locator('.menu').textContent(); await bild(p, '22-menu-' + lang + '-' + breite); const hoch = await p.evaluate(() => { const m = document.querySelector('.menu'); return m.scrollHeight <= m.clientHeight + 2; });
    const f = await p.evaluate(() => window.__fehlt());
    ok(lang + ' ' + breite + ': Oberfläche übersetzt, Dialog passt, Menü ohne Rollen', !f.length && passt && r.breit <= breite && (lang === 'de' ? /Datei.*Fassung einarbeiten/ : /File.*Merge a version/).test(menu) && hoch, J([f, passt, r, hoch]));
    await c.close();
  }

  ok('Keine Fehler in der Konsole', !fehler.length, J(fehler.slice(0, 5)));
  await b.close(); fs.rmSync(ORDNER, { recursive: true, force: true });
  console.log('\n' + (schlecht.length ? schlecht.length + ' Fehler: ' + schlecht.join(' | ') : 'Alle ' + gut + ' Prüfungen bestanden')); process.exit(schlecht.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
