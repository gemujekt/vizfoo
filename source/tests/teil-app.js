// vizfoo · Teilprüfung der Anwendung (Galerie, Projektvorlagen, Sprachwechsel, Beispielprojekt, Empfängerfassung, Tastatur,
//   Wiedergabe beim Sprachwechsel, Direkt-Editor der Empfängerfassung, Rückgängig in Meldungen, Lagebild-Kacheln, Startsprache)
// Prüft die gebaute Datei einer Edition in einem Chromium ohne Bildschirm, wie tests/testsuite.js.
// Aufruf: node tests/teil-app.js [--edition ORDNER]     (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
const MOD = 'ControlOrMeta';

(async () => {
  const t0 = Date.now();
  const b = require('./browser-de')(await chromium.launch());
  const neu = async (sprache) => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
    if (sprache) await ctx.addInitScript((l) => { try { localStorage.setItem('vizfoo-sprache', l); } catch (e) { /* ohne Speicher */ } }, sprache);
    const p = await ctx.newPage(); p.setDefaultTimeout(20000);
    const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
    await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
    await p.evaluate(() => { window.__dl = []; GS.App.download = (blob, name) => window.__dl.push({ blob, name }); });
    return { ctx, p, fehler };
  };
  const pruefe = async (name, fn) => { try { const r = await fn(); ok(name, r === true || (r && r.ok), r && r.info); } catch (e) { ok(name, false, e.message.split('\n')[0]); } };
  console.log('vizfoo-Teilprüfung Anwendung: Edition ' + EDI.id + ', ' + DATEI);

  const { ctx, p, fehler } = await neu('de');
  const zustand = () => p.evaluate(() => ({ json: JSON.stringify(GS.App.p), n: GS.App.p.grafiken.length, cur: GS.App.cur, idx: GS.App.p.grafiken.findIndex((g) => g.id === GS.App.cur), undo: GS.App.undoS.length }));
  const galerieAuf = async () => { await p.click('[data-act="neu"]'); await p.waitForSelector('.dlg .gkarte'); await p.waitForTimeout(150); return p.$$('.dlg .gkarte'); };

  // 1 Galerie: mehrere Vorlagen, Reihenfolge der Auswahl, ein Rückgängig-Schritt
  await pruefe('Galerie: drei Vorlagen per Strg-/⌘-Klick als ein Rückgängig-Schritt in Auswahlreihenfolge', async () => {
    const v = await zustand();
    const k = await galerieAuf();
    const keys = await Promise.all([4, 1, 7].map((i) => k[i].getAttribute('data-k')));
    await k[4].click({ modifiers: [MOD] }); await k[1].click({ modifiers: [MOD] });
    await k[7].click();   // mit Auswahl schaltet ein einfacher Klick um, statt sofort einzufügen
    const fuss = await p.evaluate(() => document.querySelector('.dlg-fuss').innerText);
    await p.click('.dlg-fuss .btn.primaer');
    const n = await zustand();
    const r = await p.evaluate(([i]) => ({ module: GS.App.p.grafiken.slice(i + 1, i + 4).map((g) => g.modul), erste: GS.App.p.grafiken[i + 1].id, cur: GS.App.cur, offen: !!document.querySelector('.dlg-hg') }), [v.idx]);
    await p.evaluate(() => GS.App.undo());
    const z = await zustand();
    const gut = /3/.test(fuss) && n.n === v.n + 3 && JSON.stringify(r.module) === JSON.stringify(keys) && r.cur === r.erste && n.undo === v.undo + 1 && !r.offen && z.json === v.json;
    return { ok: gut, info: r.module.join(', ') + (z.json === v.json ? '; Rückgängig stellt genau her' : '; Rückgängig weicht ab') };
  });

  // 2 Galerie: Bereich, Leertaste, Esc
  await pruefe('Galerie: Umschalt-Klick wählt einen Bereich, Leertaste schaltet um, Esc hebt erst die Auswahl auf', async () => {
    const v = await zustand();
    const k = await galerieAuf();
    await k[2].click({ modifiers: [MOD] }); await k[5].click({ modifiers: ['Shift'] });
    const a = await p.$$eval('.dlg .gkarte[aria-pressed="true"]', (x) => x.length);
    await k[8].focus(); await p.keyboard.press('Space');
    const c = await p.$$eval('.dlg .gkarte[aria-pressed="true"]', (x) => x.length);
    await p.keyboard.press('Escape');
    const d = await p.evaluate(() => ({ offen: !!document.querySelector('.dlg-hg'), n: document.querySelectorAll('.dlg .gkarte.gewaehlt').length }));
    await p.keyboard.press('Escape');
    const e = await p.evaluate(() => !!document.querySelector('.dlg-hg'));
    const z = await zustand();
    return { ok: a === 4 && c === 5 && d.offen && d.n === 0 && !e && z.json === v.json, info: 'Bereich ' + a + ', mit Leertaste ' + c };
  });

  // 3 Galerie: schneller Weg und Erhalt der Auswahl beim Wechsel von Gruppe und Suche
  await pruefe('Galerie: Einzelklick ohne Auswahl fügt sofort ein; Gruppe und Suche behalten die Auswahl', async () => {
    const v = await zustand();
    let k = await galerieAuf();
    await k[0].click();
    const n1 = await zustand();
    const sofort = n1.n === v.n + 1 && !(await p.$('.dlg-hg'));
    await p.evaluate(() => GS.App.undo());
    k = await galerieAuf();
    await k[0].click({ modifiers: [MOD] }); await k[3].click({ modifiers: [MOD] });
    const gruppe = await p.evaluate(() => document.querySelectorAll('.dlg .galerie-reiter [data-g]')[2].getAttribute('data-g'));
    await p.click('.dlg [data-g="' + gruppe + '"]');
    await p.fill('.dlg input.gal-such', 'zzzz-nichts');
    const leer = await p.evaluate(() => !!document.querySelector('.dlg .galerie .leer'));
    await p.fill('.dlg input.gal-such', '');
    await p.click('.dlg [data-g="alle"]');
    const r = await p.evaluate(() => ({ n: document.querySelectorAll('.dlg .gkarte.gewaehlt').length, badge: (document.querySelector('.dlg [data-g="alle"] .gz-n') || {}).textContent }));
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    const z = await zustand();
    return { ok: sofort && leer && r.n === 2 && r.badge === '2' && z.json === v.json, info: 'nach Gruppe und Suche ' + r.n + ' ausgewählt' };
  });

  await pruefe('Galerie: eigene Bausteine lassen sich mitwählen; „Darstellung wechseln“ bleibt Einzelwahl', async () => {
    await p.evaluate(() => { const A = GS.App, c = GS.clone(A.g()); c.id = undefined; c.titel = 'Baustein-Test'; A.p.meta.bausteine = [{ id: 'btest', name: 'Testbaustein', grafik: c }]; });
    const v = await zustand();
    await galerieAuf();
    await p.click('.dlg [data-g="eigene"]');
    await p.click('.dlg .gkarte[data-b="btest"]', { modifiers: [MOD] });
    await p.click('.dlg [data-g="alle"]');
    const k0 = await p.$eval('.dlg .gkarte[data-k]', (x) => x.getAttribute('data-k'));
    await p.click('.dlg .gkarte[data-k="' + k0 + '"]', { modifiers: [MOD] });
    await p.click('.dlg-fuss .btn.primaer');
    const r = await p.evaluate(([i]) => GS.App.p.grafiken.slice(i + 1, i + 3).map((g) => (g.titel === 'Baustein-Test' ? 'baustein' : g.modul)), [v.idx]);
    await p.evaluate(() => GS.App.undo());
    const z = await zustand();
    await p.evaluate(() => GS.App.galerie({ ersetzen: true }));
    await p.waitForSelector('.dlg .gkarte');
    const ohneKnopf = !(await p.$('.dlg .gal-mehr'));
    const ziel = await p.$eval('.dlg .gkarte:nth-of-type(3)', (x) => x.getAttribute('data-k'));
    await p.click('.dlg .gkarte:nth-of-type(3)', { modifiers: [MOD] });
    const e = await p.evaluate(() => ({ offen: !!document.querySelector('.dlg-hg'), modul: GS.App.g().modul, n: GS.App.p.grafiken.length }));
    await p.evaluate(() => { GS.App.undo(); GS.App.p.meta.bausteine = []; });
    return { ok: JSON.stringify(r) === JSON.stringify(['baustein', k0]) && z.json === v.json && ohneKnopf && !e.offen && e.modul === ziel && e.n === v.n, info: r.join(', ') + '; ersetzt durch ' + e.modul };
  });

  // 4 Projektvorlagen: Teilauswahl, Kacheln nur auf angelegte Grafiken
  await pruefe('Projektvorlagen: Teilauswahl legt nur die gewählten Grafiken an, Lagebild-Kacheln gültig', async () => {
    const v = await zustand();
    await p.evaluate(() => GS.App.projektVorlagen());
    await p.click('.dlg [data-pv="lagebild"]');
    await p.click('.dlg [data-auf="lagebild"]');
    await p.click('.dlg [data-pm="lagebild"][data-t="0"]');   // Kennzahlen abwählen (Kachel 1)
    await p.click('.dlg [data-pm="lagebild"][data-t="3"]');   // Risiken abwählen
    const fuss = await p.evaluate(() => document.querySelector('.dlg-fuss').innerText);
    await p.click('.dlg-fuss .btn.primaer');
    const r = await p.evaluate(([i]) => {
      const gs = GS.App.p.grafiken.slice(i + 1, i + 5), ids = new Set(gs.map((g) => g.id)), lb = gs.find((g) => g.modul === 'lagebild');
      return { module: gs.map((g) => g.modul), kacheln: lb ? lb.felder.kacheln.map((k) => k.grafik) : null, alleDa: lb ? lb.felder.kacheln.every((k) => ids.has(k.grafik)) : false };
    }, [v.idx]);
    const n = await zustand();
    await p.evaluate(() => GS.App.undo());
    const z = await zustand();
    const gut = /4/.test(fuss) && JSON.stringify(r.module) === JSON.stringify(['status', 'ziele', 'linie', 'lagebild']) && r.kacheln && r.kacheln.length === 2 && r.alleDa && n.undo === v.undo + 1 && z.json === v.json;
    return { ok: gut, info: r.module.join(', ') + '; ' + (r.kacheln || []).length + ' Kacheln' };
  });
  await pruefe('Projektvorlagen: zwei Vorlagen als neues Projekt in einem Schritt', async () => {
    const v = await zustand();
    await p.evaluate(() => GS.App.projektVorlagen());
    await p.click('.dlg [data-pv="vorfall"]'); await p.click('.dlg [data-pv="architektur"]');
    await p.click('.dlg input[name="pv-ziel"][value="neu"]');
    await p.click('.dlg-fuss .btn.primaer');
    const r = await p.evaluate(() => ({ n: GS.App.p.grafiken.length, sprache: GS.App.p.meta.sprache, titel: GS.App.p.meta.titel, cur: GS.App.p.grafiken.some((g) => g.id === GS.App.cur), erste: GS.App.p.grafiken[0].modul }));
    const n = await zustand();
    await p.evaluate(() => GS.App.undo());
    const z = await zustand();
    return { ok: r.n === 10 && r.sprache === 'de' && r.titel === 'Neues Grafikprojekt' && r.cur && r.erste === 'c4' && n.undo === v.undo + 1 && z.json === v.json, info: r.n + ' Grafiken, erste ' + r.erste };
  });

  // 5 Sprachwechsel mit Rückgängig
  await pruefe('Sprachwechsel Deutsch → Englisch → Rückgängig stellt das deutsche Projekt genau wieder her', async () => {
    const v = await zustand();
    await p.click('[data-act="sprache"]');
    await p.click('.menu button[lang="en"]');
    await p.waitForTimeout(300);
    const en = await p.evaluate(() => ({ ui: GS.sprache, inhalt: GS.App.p.meta.sprache, lang: document.documentElement.lang, knopf: document.querySelector('[data-act="speichern"]').textContent.trim(), titel: GS.App.p.meta.titel, rang: (GS.App.p.grafiken.find((g) => g.modul === 'chord') || {}).titel, code: document.querySelector('[data-act="sprache"] .sp-code').textContent, skip: document.querySelector('.sprung').textContent, menue: !!document.querySelector('.menu') }));
    await p.evaluate(() => document.body.focus());
    await p.keyboard.press(MOD + '+z');
    await p.waitForTimeout(300);
    const de = await p.evaluate(() => ({ ui: GS.sprache, lang: document.documentElement.lang, knopf: document.querySelector('[data-act="speichern"]').textContent.trim(), skip: document.querySelector('.sprung').textContent }));
    const z = await zustand();
    await p.evaluate(() => GS.App.redo());
    const wieder = await p.evaluate(() => ({ ui: GS.sprache, inhalt: GS.App.p.meta.sprache }));
    await p.evaluate(() => GS.App.undo());
    const z2 = await zustand();
    const gut = en.ui === 'en' && en.inhalt === 'en' && en.lang === 'en' && en.knopf === 'Save' && en.titel === 'Urban mobility sample project' && /Station Quarter/.test(en.rang || '') && en.code === 'EN' && en.skip === 'Skip to graphic' && !en.menue &&
      de.ui === 'de' && de.lang === 'de' && de.knopf === 'Speichern' && de.skip === 'Zur Grafik springen' && z.json === v.json && wieder.ui === 'en' && wieder.inhalt === 'en' && z2.json === v.json;
    return { ok: gut, info: en.knopf + ' / ' + de.knopf + (z.json === v.json ? ', Projekt identisch' : ', Projekt weicht ab') };
  });

  // 6 Empfängerfassung in der Sprache des Projekts
  await pruefe('Empfängerfassung zeigt die Oberfläche in der Sprache des Projekts', async () => {
    const html = await p.evaluate(async () => { GS.App.inhaltWechseln('en', { still: true }); const h = await GS.Export.html({ welche: 'alle', stufe: 'texte' }); GS.App.undo(); return h; });
    const df = path.join(os.tmpdir(), 'vizfoo-teil-app-empfaenger.html'); fs.writeFileSync(df, html);
    const q = await ctx.newPage(); const ef = []; q.on('pageerror', (e) => ef.push(e.message));
    await q.goto('file://' + df); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 });
    const r = await q.evaluate(() => ({ modus: GS.App.cfg.modus, ui: GS.sprache, lang: document.documentElement.lang, praes: (document.querySelector('[data-act="praes"]') || {}).textContent, sprache: !!document.querySelector('[data-act="sprache"]') }));
    await q.close(); fs.unlinkSync(df);
    const ui = await p.evaluate(() => GS.sprache);
    return { ok: r.modus === 'empfaenger' && r.ui === 'en' && r.lang === 'en' && /Present/.test(r.praes || '') && r.sprache && ui === 'de' && !ef.length, info: ef.slice(0, 2).join(' | ') || 'Oberfläche ' + r.ui };
  });

  // 7 Tastatur: keine Kürzel beim Tippen, Menüs und Dialoge
  await pruefe('Tastenkürzel greifen nicht beim Tippen im Projekttitel', async () => {
    /* Grafik ohne Zeitregler: dort bewegen die Pfeiltasten die Schritte */
    await p.evaluate(async () => { const A = GS.App; A.waehle(A.p.grafiken.find((g) => g.modul === 'alluvial').id); await new Promise((r) => setTimeout(r, 300)); A.player.zuSchritt(0, false); });
    await p.focus('.titel-ein'); await p.keyboard.press('End'); await p.keyboard.press('ArrowRight');
    const imFeld = await p.evaluate(() => GS.App.player.k);
    await p.evaluate(() => { document.activeElement.blur(); document.body.focus(); });
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(50);
    const aussen = await p.evaluate(() => GS.App.player.k);
    return { ok: imFeld === 0 && aussen === 1, info: 'im Feld ' + imFeld + ', außerhalb ' + aussen };
  });
  await pruefe('Menü: Pfeiltasten bewegen, Esc schließt und gibt den Fokus zurück, zweiter Klick schließt', async () => {
    await p.click('[data-act="mehr"]');
    const erst = await p.evaluate(() => [...document.querySelectorAll('.menu button')].indexOf(document.activeElement));
    await p.keyboard.press('ArrowDown');
    const zweit = await p.evaluate(() => [...document.querySelectorAll('.menu button')].indexOf(document.activeElement));
    await p.keyboard.press('Escape');
    const r = await p.evaluate(() => ({ zu: !document.querySelector('.menu'), fokus: document.activeElement && document.activeElement.getAttribute('data-act') }));
    await p.click('[data-act="mehr"]'); await p.click('[data-act="mehr"]');
    const toggle = await p.evaluate(() => !document.querySelector('.menu'));
    return { ok: erst === 0 && zweit === 1 && r.zu && r.fokus === 'mehr' && toggle, info: 'Fokus ' + r.fokus };
  });
  await pruefe('Dialog: Tab bleibt im Dialog, Esc schließt und gibt den Fokus zurück', async () => {
    await p.click('[data-act="mehr"]');
    await p.click('.menu button:nth-of-type(3)');   // Projekt-Einstellungen
    await p.waitForSelector('.dlg'); await p.waitForTimeout(80);
    let drin = true; for (let i = 0; i < 14; i++) { await p.keyboard.press('Tab'); drin = drin && await p.evaluate(() => !!document.activeElement.closest('.dlg')); }
    await p.keyboard.press('Shift+Tab'); drin = drin && await p.evaluate(() => !!document.activeElement.closest('.dlg'));
    await p.keyboard.press('Escape');
    const r = await p.evaluate(() => ({ zu: !document.querySelector('.dlg-hg'), fokus: document.activeElement && document.activeElement.getAttribute('data-act') }));
    return { ok: drin && r.zu && r.fokus === 'mehr', info: 'Fokus ' + r.fokus };
  });

  // 8 Liste und Rückgängig
  await pruefe('Liste: gleichzeitiges Neuzeichnen endet mit vollständigen Vorschaubildern', async () => {
    const r = await p.evaluate(async () => { const A = GS.App; A.thumbCache.clear(); await Promise.all([A.listeRendern(), A.listeRendern(), A.listeRendern()]); const v = [...document.querySelectorAll('.liste .karte-g .vorschau')]; return { n: v.length, svg: v.filter((x) => /^<svg/.test(x.innerHTML.trim())).length, soll: A.p.grafiken.length }; });
    return { ok: r.n === r.soll && r.svg === r.soll, info: r.svg + ' von ' + r.soll };
  });
  await pruefe('Rückgängig und Wiederholen halten die aktuelle Grafik gültig', async () => {
    const v = await zustand();
    const r = await p.evaluate(() => {
      const A = GS.App, id = A.cur;
      document.querySelector('.karte-g[data-id="' + id + '"] [data-act="g-loeschen"]').click();
      const weg = !A.p.grafiken.some((g) => g.id === id) && A.p.grafiken.some((g) => g.id === A.cur);
      A.undo(); const zurueck = A.cur === id;
      A.redo(); const gueltig = A.p.grafiken.some((g) => g.id === A.cur) && !A.p.grafiken.some((g) => g.id === id);
      A.undo();
      return weg && zurueck && gueltig;
    });
    const z = await zustand();
    return { ok: r && z.json === v.json };
  });
  // 10 Wiedergabe: Sprachwechsel und Rückgängig während die Animation läuft zeichnen den neuen Stand (nicht das alte Endbild)
  await pruefe('Sprachwechsel und Rückgängig während der Wiedergabe: die Bühne zeigt danach die neue Sprache', async () => {
    const v = await zustand();
    const svgText = () => p.evaluate(() => [...document.querySelectorAll('.buehne .gs-flaeche svg text')].map((t) => t.textContent).join(' | '));
    await p.evaluate(() => { const A = GS.App; A.player.opt.rate = () => 4; A.waehle(A.p.grafiken.find((g) => g.modul === 'alluvial').id); });
    await p.waitForTimeout(300);
    await p.evaluate(() => GS.App.player.abspielen()); await p.waitForTimeout(250);
    await p.evaluate(() => GS.App.spracheWechseln('en')); await p.waitForTimeout(150);
    const weiter = await p.evaluate(() => GS.App.player.playing);
    await p.waitForFunction(() => !GS.App.player.playing, null, { timeout: 15000 }); await p.waitForTimeout(100);
    const en = await svgText();
    await p.evaluate(() => GS.App.player.abspielen()); await p.waitForTimeout(250);
    await p.evaluate(() => GS.App.undo());
    await p.waitForFunction(() => !GS.App.player.playing, null, { timeout: 15000 }); await p.waitForTimeout(100);
    const de = await svgText();
    await p.evaluate(() => { GS.App.player.opt.rate = null; });
    const z = await zustand();
    const gut = weiter && /Bus and rail/.test(en) && !/Bus und Bahn/.test(en) && /Bus und Bahn/.test(de) && !/Bus and rail/.test(de) && z.json === v.json;
    return { ok: gut, info: gut ? 'läuft nach dem Wechsel weiter, Endbild in der neuen Sprache' : en.slice(0, 80) + ' / ' + de.slice(0, 80) };
  });

  // 11 Empfängerfassung, Stufe „Texte und Daten“: alter Direkt-Editor mit Zahlen der Grafiksprache
  await pruefe('Empfängerfassung „Texte und Daten“: Doppelklick und Enter lassen Zahlen unverändert, ungültige Zahlen werden nicht geschrieben', async () => {
    const out = {};
    for (const l of ['en', 'de']) {
      const html = await p.evaluate(async (l) => { const A = GS.App; if (l !== GS.inhalt) A.inhaltWechseln(l, { still: true }); let g = A.p.grafiken.find((x) => x.modul === 'saeulen'); const dazu = !g; if (dazu) { g = GS.neueGrafik('saeulen'); A.p.grafiken.push(g); } const alt = g.daten.zeilen[0][1]; g.daten.zeilen[0][1] = 42.125; const h = await GS.Export.html({ welche: 'alle', stufe: 'texte' }); g.daten.zeilen[0][1] = alt; if (dazu) A.p.grafiken.pop(); if (A.p.meta.sprache !== 'de') A.undo(); return h; }, l);
      const df = path.join(os.tmpdir(), 'vizfoo-teil-app-direkt-' + l + '.html'); fs.writeFileSync(df, html);
      const q = await ctx.newPage(); const ef = []; q.on('pageerror', (e) => ef.push(e.message));
      await q.goto('file://' + df); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 });
      await q.click('[data-act="bearbeiten"]');
      const box = await q.evaluate(async () => { const A = GS.App, pl = A.player; A.waehle(A.p.grafiken.find((x) => x.modul === 'saeulen').id); await new Promise((r) => setTimeout(r, 300)); pl.zuSchritt(pl.zp.N - 1, false); await new Promise((r) => setTimeout(r, 200)); const els = pl.fr.items.map((x) => x.e), e = els.find((x) => x.bind === 'daten.0.1' && x.t === 'rect') || els.find((x) => x.bind === 'daten.0.1'); const n = e && document.querySelector('.buehne [data-id="' + CSS.escape(e.id) + '"]'); if (!n) return null; const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.max(4, r.height / 2), u: A.undoS.length }; });
      if (!box) { out[l] = { fehlt: true }; await q.close(); continue; }
      await q.mouse.dblclick(box.x, box.y); await q.waitForSelector('.direkt');
      const feld = await q.$eval('.direkt', (x) => x.value);
      await q.keyboard.press('Enter'); await q.waitForTimeout(250);
      const nach = await q.evaluate(() => { const A = GS.App, g = A.p.grafiken.find((x) => x.modul === 'saeulen'); return { v: g.daten.zeilen[0][1], u: A.undoS.length, dirty: !!A.dirty }; });
      await q.mouse.dblclick(box.x, box.y); await q.waitForSelector('.direkt');
      await q.fill('.direkt', 'abc'); await q.keyboard.press('Enter');
      const offen = await q.evaluate(() => { const d = document.querySelector('.direkt'); return !!d && d.getAttribute('aria-invalid') === 'true'; });
      await q.keyboard.press('Escape'); await q.waitForTimeout(150);
      const end = await q.evaluate(() => { const A = GS.App, g = A.p.grafiken.find((x) => x.modul === 'saeulen'); return { v: g.daten.zeilen[0][1], u: A.undoS.length, zu: !document.querySelector('.direkt') }; });
      out[l] = { feld, nach, offen, end, u0: box.u, ef };
      await q.close(); fs.unlinkSync(df);
    }
    const gut = ['en', 'de'].every((l) => { const r = out[l]; return r && !r.fehlt && r.feld === (l === 'en' ? '42.125' : '42,125') && r.nach.v === 42.125 && r.nach.u === r.u0 && !r.nach.dirty && r.offen && r.end.v === 42.125 && r.end.u === r.u0 && r.end.zu && !r.ef.length; });
    return { ok: gut, info: gut ? 'Feld „42.125“ (en) und „42,125“ (de), kein Rückgängig-Schritt, „abc“ bleibt markiert' : JSON.stringify(out).slice(0, 300) };
  });

  // 12 Rückgängig in der Meldung gilt nur für den eigenen Schritt
  await pruefe('Rückgängig-Knopf der Meldung: nach Strg+Z ausgeblendet und ohne Wirkung, sonst nimmt er genau seinen Schritt zurück', async () => {
    const v = await zustand();
    const r = await p.evaluate(() => {
      const A = GS.App, t = document.querySelector('.toast'), vor = JSON.stringify(A.p);
      A.grafikenEinfuegen(['k:saeulen', 'k:linie'], true);
      const knopf = t.querySelector('button'), sicht = t.classList.contains('zeigen');
      return { sicht, knopf: !!knopf, vor };
    });
    await p.evaluate(() => document.body.focus());
    await p.keyboard.press(MOD + '+z');
    const nachZ = await p.evaluate(() => ({ sicht: document.querySelector('.toast').classList.contains('zeigen'), json: JSON.stringify(GS.App.p) }));
    const klick = await p.evaluate(() => { const A = GS.App, b = document.querySelector('.toast button'); const u = A.undoS.length; if (b) b.click(); return { u: A.undoS.length - u, json: JSON.stringify(A.p) }; });
    /* Gegenprobe: ohne Strg+Z nimmt der Knopf den Schritt zurück; eine neue Änderung blendet die Meldung aus */
    const gegen = await p.evaluate(() => {
      const A = GS.App, vor = JSON.stringify(A.p); A.grafikenEinfuegen(['k:saeulen', 'k:linie'], true);
      document.querySelector('.toast button').click(); const zurueck = JSON.stringify(A.p) === vor;
      A.grafikenEinfuegen(['k:saeulen', 'k:linie'], true); A.commit(() => { A.p.meta.titel += ' x'; }, { was: 'keine' });
      const weg = !document.querySelector('.toast').classList.contains('zeigen'); A.undo(); A.undo();
      return { zurueck, weg, gleich: JSON.stringify(A.p) === vor };
    });
    const z = await zustand();
    const gut = r.sicht && r.knopf && !nachZ.sicht && nachZ.json === r.vor && klick.u === 0 && klick.json === r.vor && gegen.zurueck && gegen.weg && gegen.gleich && z.json === v.json;
    return { ok: gut, info: gut ? 'Strg+Z blendet aus, Knopf ohne fremde Wirkung' : JSON.stringify({ r: { sicht: r.sicht, knopf: r.knopf }, nachZ: nachZ.sicht, klick: klick.u, gegen }) };
  });

  // 13 Projektvorlage: Lagebild ohne gewählte Kachelgrafik und Beschreibung passend zu den Kacheln
  await pruefe('Projektvorlagen: Lagebild ohne seine Kachelgrafiken nimmt die gewählten Grafiken; Hinweis, wenn keine Kachel gefüllt werden kann', async () => {
    const v = await zustand();
    const r = await p.evaluate(() => {
      const A = GS.App, vl = A.VORLAGEN.find((x) => x.id === 'lagebild');
      const gs = A.vorlagenAnlegen([{ v: vl, teile: ['4', 'lb'] }], {}), lb = gs.find((g) => g.modul === 'lagebild');
      const r = { module: gs.map((g) => g.modul), kacheln: lb.felder.kacheln.map((k) => (gs.find((g) => g.id === k.grafik) || {}).modul || '?') };
      A.undo();
      r.beschreibung = /drei Kacheln/.test(vl.kurz) && vl.lagebild.length === 3 && /three tiles/.test(GS.tl('en', vl.kurz));
      return r;
    });
    await p.evaluate(() => GS.App.projektVorlagen());
    await p.click('.dlg [data-auf="lagebild"]'); await p.click('.dlg [data-pm="lagebild"][data-t="lb"]');
    await p.click('.dlg input[name="pv-ziel"][value="neu"]');
    const hinweis = await p.$eval('.dlg-fuss .links-t', (x) => x.textContent);
    await p.click('.dlg [data-pm="lagebild"][data-t="4"]');
    const ohne = await p.$eval('.dlg-fuss .links-t', (x) => x.textContent);
    await p.keyboard.press('Escape'); await p.waitForTimeout(80);
    const z = await zustand();
    const gut = JSON.stringify(r.module) === JSON.stringify(['linie', 'lagebild']) && JSON.stringify(r.kacheln) === JSON.stringify(['linie']) && r.beschreibung && /bleibt leer/.test(hinweis) && !/bleibt leer/.test(ohne) && !(await p.$('.dlg-hg')) && z.json === v.json;
    return { ok: gut, info: gut ? 'Kachel aus der Linie, Hinweis bei leerem Lagebild, „drei Kacheln“' : JSON.stringify({ r, hinweis, ohne }) };
  });

  // 14 Grafik löschen, die als Kachel im Lagebild steht
  await pruefe('Löschen einer Kachelgrafik entfernt die Kachel im selben Schritt; die Auswahl-Löschung nennt es vorher', async () => {
    const v = await zustand();
    const r = await p.evaluate(async () => {
      const A = GS.App, lb = () => A.p.grafiken.find((g) => g.modul === 'lagebild'), kpi = lb().felder.kacheln[0].grafik, u0 = A.undoS.length;
      document.querySelector('.karte-g[data-id="' + kpi + '"] [data-act="g-loeschen"]').click();
      const f = lb().felder, r = { n: f.kacheln.length, zeilen: f.zeilen, pos: f.kacheln.map((k) => k.spalte + '/' + k.zeile).join(' '), alle: f.kacheln.every((k) => A.p.grafiken.some((g) => g.id === k.grafik)), schritte: A.undoS.length - u0, toast: document.querySelector('.toast span').textContent, titel: (lb().schritte || []).map((x) => x.titel).join('|') };
      A.undo();
      const ids = lb().felder.kacheln.slice(0, 2).map((k) => k.grafik); A.auswahl = new Set(ids); A.auswahlLoeschen();
      r.hinweis = /Kacheln im Lagebild/.test(document.querySelector('.dlg').textContent);
      [...document.querySelectorAll('.dlg-fuss .btn')].find((b) => b.classList.contains('primaer')).click();
      r.n2 = lb().felder.kacheln.length; r.toast2 = document.querySelector('.toast span').textContent;
      A.undo();
      return r;
    });
    const z = await zustand();
    const gut = r.n === 2 && r.zeilen === 1 && r.pos === '1/1 2/1' && r.alle && r.schritte === 1 && r.titel === 'Überblick|Verkehrsmittel|Pendelwege' && /1 Kachel/.test(r.toast) && r.hinweis && r.n2 === 1 && /2 Grafiken gelöscht, 2 Kacheln/.test(r.toast2) && z.json === v.json;
    return { ok: gut, info: gut ? r.toast + ' · ' + r.toast2 : JSON.stringify(r) };
  });

  // 15 Gespeicherte Studio-Datei eines englischen Projekts in einem frischen Browser
  await pruefe('Studio-Datei eines englischen Projekts öffnet ohne gemerkte Wahl auf Englisch, mit gemerkter Wahl wie gemerkt', async () => {
    const html = await p.evaluate(() => { const A = GS.App; A.inhaltWechseln('en', { still: true }); const h = A.serialisieren(); A.undo(); return h; });
    const df = path.join(os.tmpdir(), 'vizfoo-teil-app-studio-en.html'); fs.writeFileSync(df, html);
    const r = {};
    for (const [name, l] of [['frisch', null], ['gemerkt', 'de']]) {
      const c = await b.newContext({ viewport: { width: 1200, height: 800 }, offline: true });
      if (l) await c.addInitScript((x) => { try { localStorage.setItem('vizfoo-sprache', x); } catch (e) { /* ohne Speicher */ } }, l);
      const q = await c.newPage(); await q.goto('file://' + df); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
      r[name] = await q.evaluate(() => ({ ui: GS.sprache, inhalt: GS.inhalt, knopf: document.querySelector('[data-act="speichern"]').textContent.trim(), gemerkt: localStorage.getItem('vizfoo-sprache') }));
      await c.close();
    }
    fs.unlinkSync(df);
    const gut = r.frisch.ui === 'en' && r.frisch.inhalt === 'en' && r.frisch.knopf === 'Save' && r.frisch.gemerkt === null && r.gemerkt.ui === 'de' && r.gemerkt.inhalt === 'en';
    return { ok: gut, info: JSON.stringify(r) };
  });

  // Einstiegslinks aus README und Website: #module=, #example=, #gallery; unbekannte Anker ändern nichts
  await pruefe('Einstiegslinks: #module= legt die Form an, #example= öffnet das Beispiel, #gallery die Galerie', async () => {
    const r = {};
    for (const [anker, art] of [['#module=rose', 'modul'], ['#example=klima', 'beispiel'], ['#gallery', 'galerie'], ['#module=gibtsnicht', 'nichts']]) {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      const q = await c.newPage(); const f = []; q.on('pageerror', (e) => f.push(e.message));
      await q.goto('file://' + DATEI + anker); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
      await q.waitForTimeout(300);
      r[art] = await q.evaluate(() => ({ modul: (GS.App.g() || {}).modul, titel: GS.App.p.meta.titel, n: GS.App.p.grafiken.length, galerie: !!document.querySelector('.dlg .gkarte'), anker: location.hash }));
      r[art].fehler = f.length;
      await c.close();
    }
    const gut = r.modul.modul === 'rose' && r.modul.anker === '' && /Klima|Climate/.test(r.beispiel.titel) && r.beispiel.anker === '' && r.galerie.galerie && r.nichts.modul !== 'gibtsnicht' && r.nichts.anker === '#module=gibtsnicht' && !r.nichts.galerie && Object.values(r).every((x) => !x.fehler);
    return { ok: gut, info: JSON.stringify(r) };
  });

  ok('Keine Laufzeitfehler (Deutsch)', !fehler.length, fehler.slice(0, 3).join(' | '));
  await ctx.close();

  // ?lang= in der Adresse (englische Links der README): gilt für diesen Aufruf, wird nicht gemerkt, schlägt die gemerkte Wahl
  await pruefe('?lang=en öffnet auf Englisch, auch mit gemerktem Deutsch, und merkt nichts; zusammen mit #module=', async () => {
    const r = {};
    for (const [name, l] of [['frisch', null], ['gemerkt', 'de']]) {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
      if (l) await c.addInitScript((x) => { try { localStorage.setItem('vizfoo-sprache', x); } catch (e) { /* ohne Speicher */ } }, l);
      const q = await c.newPage(); await q.goto('file://' + DATEI + '?lang=en#module=rose'); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
      await q.waitForTimeout(300);
      r[name] = await q.evaluate(() => ({ ui: GS.sprache, modul: (GS.App.g() || {}).modul, knopf: document.querySelector('[data-act="speichern"]').textContent.trim(), gemerkt: localStorage.getItem('vizfoo-sprache'), suche: location.search }));
      await c.close();
    }
    const gut = r.frisch.ui === 'en' && r.frisch.knopf === 'Save' && r.frisch.modul === 'rose' && r.frisch.gemerkt === null && r.gemerkt.ui === 'en' && r.gemerkt.gemerkt === 'de';
    return { ok: gut, info: JSON.stringify(r) };
  });

  // Ohne gemerkte Wahl und ohne Vorgabe der Edition gilt die Sprache des Browsers (de* Deutsch, sonst Englisch)
  await pruefe('Startsprache folgt dem Browser, wenn weder Wahl noch Vorgabe der Edition vorliegt', async () => {
    const r = {};
    for (const loc of ['en-US', 'fr-FR', 'de-AT']) {
      const c = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true, locale: loc });
      const q = await c.newPage(); await q.goto('file://' + DATEI); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
      r[loc] = await q.evaluate(() => ({ ui: GS.sprache, vorgabe: (GS.EDITION.vorgaben || {}).sprache || null, knopf: document.querySelector('[data-act="speichern"]').textContent.trim(), gemerkt: localStorage.getItem('vizfoo-sprache') }));
      await c.close();
    }
    const soll = (loc) => r[loc].vorgabe || (/^de/.test(loc) ? 'de' : 'en');
    const gut = Object.keys(r).every((loc) => r[loc].ui === soll(loc) && r[loc].gemerkt === null);
    return { ok: gut, info: JSON.stringify(r) };
  });

  // 9 Beispielprojekt auf Englisch
  {
    const { ctx: c2, p: q, fehler: f2 } = await neu('en');
    await pruefe('Beispielprojekt auf Englisch: meta.sprache „en“, eigene Texte englisch, Oberfläche englisch', async () => {
      const r = await q.evaluate(() => {
        const A = GS.App, gs = A.p.grafiken, lb = gs.find((g) => g.modul === 'lagebild'), rn = gs.find((g) => g.modul === 'alluvial'), sa = gs.find((g) => g.modul === 'blasenzeit');
        return { sprache: A.p.meta.sprache, ui: GS.sprache, lang: document.documentElement.lang, titel: A.p.meta.titel, lb: lb.titel, spalte: rn.daten.spalten[3].label, monat: rn.daten.zeilen[0][1], ut: sa.schritte[1].text, knopf: document.querySelector('[data-act="speichern"]').textContent.trim(), n: gs.length, kacheln: lb.felder.kacheln.every((k) => gs.some((g) => g.id === k.grafik)) };
      });
      const gut = r.sprache === 'en' && r.ui === 'en' && r.lang === 'en' && r.titel === 'Urban mobility sample project' && /^Mobility situation report/.test(r.lb) && r.spalte === 'Commuters in k' && r.monat === 'Car' && /^The inner city leads/.test(r.ut) && r.knopf === 'Save' && r.n === 10 && r.kacheln;
      return { ok: gut, info: r.titel + ', ' + r.n + ' Grafiken' };
    });
    await pruefe('Englisch: Galerie, Menüs und Kurzanleitung ohne fehlende Einträge im Wörterbuch der Anwendung', async () => {
      const r = await q.evaluate(async () => {
        GS.I18N.fehlend.clear(); const A = GS.App;
        A.galerie(); document.querySelectorAll('.dlg .gkarte')[1].click({}); A.allesSchliessen();
        A.menu(document.querySelector('[data-act="mehr"]'), A.mehrMenu()); A.menuZu();
        A.menu(document.querySelector('[data-act="ansicht"]'), A.ansichtMenu()); A.menuZu();
        A.projektVorlagen(); A.allesSchliessen(); A.einstellungen(); A.allesSchliessen(); A.versionen(); A.allesSchliessen(); A.hilfe(); A.allesSchliessen();
        A.datentabelle(); A.allesSchliessen(); A.lesefassung(); document.querySelector('.praes.lese [data-zu]').click();
        return GS.I18N.fehlendListe('en').filter((x) => !x.key).map((x) => x.s);
      });
      /* streng nur für Texte aus den Dateien der Anwendung; fehlende Einträge anderer Bereiche werden nur genannt */
      const quelle = ['20-player.js', '21-app.js', '21b-sprache.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
      const eigen = r.filter((x) => quelle.indexOf("'" + x + "'") >= 0), fremd = r.filter((x) => !eigen.includes(x));
      return { ok: !eigen.length, info: eigen.length ? 'fehlt: ' + eigen.slice(0, 6).join(' | ') : 'keine' + (fremd.length ? ' (andere Bereiche: ' + fremd.length + ')' : '') };
    });
    await pruefe('Englisch: Schrittnamen des Beispielprojekts heißen wie die Begriffe der Module (Delay, Check, Monday)', async () => {
      const r = await q.evaluate(() => { const gs = GS.App.p.grafiken, s = (k, i) => ((gs.find((g) => g.modul === k) || {}).schritte || [])[i] || {}; return { tag: s('zeitprofil', 1).titel, stufe: s('alluvial', 1).titel, szene: s('szene', 0).titel, pruef: s('szene', 1).titel, begriff: GS.tmg('szene', 'Prüfung') }; });
      const gut = r.tag === 'Monday' && r.stufe === '2020 to 2023' && r.szene === 'Delay' && r.pruef === 'Check' && r.pruef === r.begriff;
      return { ok: gut, info: JSON.stringify(r) };
    });
    await pruefe('Englisch: Meldungen beim Löschen von Kachelgrafiken und Hinweis der Projektvorlagen übersetzt', async () => {
      const r = await q.evaluate(async () => {
        /* Vergleich der normalisierten Stände: Eine eben aus der Galerie eingefügte Grafik ist noch nicht normalisiert */
        GS.I18N.fehlend.clear(); const A = GS.App, lb = () => A.p.grafiken.find((g) => g.modul === 'lagebild'), vor = JSON.stringify(A.normalize(JSON.parse(JSON.stringify(A.p)))), out = {};
        const kpi = lb().felder.kacheln[0].grafik; document.querySelector('.karte-g[data-id="' + kpi + '"] [data-act="g-loeschen"]').click();
        out.toast = document.querySelector('.toast span').textContent; A.undo();
        A.auswahl = new Set(lb().felder.kacheln.slice(0, 2).map((k) => k.grafik)); A.auswahlLoeschen(); out.dlg = document.querySelector('.dlg .dlg-inhalt').textContent;
        [...document.querySelectorAll('.dlg-fuss .btn')].find((b) => b.classList.contains('primaer')).click(); out.toast2 = document.querySelector('.toast span').textContent; A.undo();
        A.projektVorlagen(); const d = document.querySelector('.dlg'); d.querySelector('input[name="pv-ziel"][value="neu"]').click(); d.querySelector('[data-pm="lagebild"][data-t="lb"]').click(); out.hinweis = d.querySelector('.dlg-fuss .links-t').textContent; A.allesSchliessen();
        out.fehlt = GS.I18N.fehlendListe('en').filter((x) => !x.key).map((x) => x.s); out.gleich = JSON.stringify(A.normalize(JSON.parse(JSON.stringify(A.p)))) === vor;
        return out;
      });
      const gut = r.toast === 'Graphic deleted, 1 tile removed from the situation report' && /Tiles in situation reports/.test(r.dlg) && r.toast2 === '2 graphics deleted, 2 tiles removed from the situation report' && /stays empty/.test(r.hinweis) && !r.fehlt.length && r.gleich;
      return { ok: gut, info: gut ? r.toast2 : JSON.stringify(r) };
    });
    ok('Keine Laufzeitfehler (Englisch)', !f2.length, f2.slice(0, 3).join(' | '));
    await c2.close();
  }

  // 15b Beispielprojekte: Menüpunkt, Auswahl, Öffnen in einem Rückgängig-Schritt; jedes Projekt mit zehn Grafiken in beiden Sprachen
  {
  const { ctx: c3, p: q } = await neu('de');
  const zq = () => q.evaluate(() => ({ json: JSON.stringify(GS.App.p), undo: GS.App.undoS.length }));
  await pruefe('Beispielprojekte: Menü „Mehr“, Dialog mit allen Projekten, Öffnen und Rückgängig', async () => {
    const v = await zq();
    await q.click('[data-act="mehr"]'); await q.waitForTimeout(150);
    const eintrag = await q.evaluate(() => [...document.querySelectorAll('.menu button')].some((b) => /Beispielprojekte/.test(b.textContent)));
    await q.evaluate(() => GS.App.menuZu());
    await q.evaluate(() => GS.App.beispielWahl()); await q.waitForTimeout(200);
    const karten = await q.evaluate(() => [...document.querySelectorAll('.bp-karte')].map((k) => k.getAttribute('data-bp')));
    const letzte = karten[karten.length - 1];
    await q.click('.bp-karte[data-bp="' + letzte + '"]'); await q.waitForTimeout(400);
    const r = await q.evaluate((id) => ({ n: GS.App.p.grafiken.length, titel: GS.App.p.meta.titel, soll: GS.Beispiele.bauen('de', id).meta.titel, dlg: !!document.querySelector('.bp-dlg') }), letzte);
    const n = await zq();
    await q.evaluate(() => GS.App.undo());
    const z = await zq();
    const gut = eintrag && karten.length === (await q.evaluate(() => GS.Beispiele.liste.length)) && karten.length >= 1 && r.n === 10 && r.titel === r.soll && !r.dlg && n.undo === v.undo + 1 && z.json === v.json;
    return { ok: gut, info: karten.length + ' Projekte (' + karten.join(', ') + '), geöffnet: ' + r.titel };
  });
  await pruefe('Beispielprojekte: je zehn Grafiken, auf Englisch ohne fehlende Einträge, ohne Überläufe und Warnungen', async () => {
    const r = await q.evaluate(async () => {
      const f = [];
      for (const b of GS.Beispiele.liste) for (const lang of ['de', 'en']) {
        GS.I18N.fehlend.clear(); const pj = GS.Beispiele.bauen(lang, b.id);
        if (pj.grafiken.length !== 10) f.push(b.id + ': ' + pj.grafiken.length + ' Grafiken');
        GS.inhaltFest(lang);
        try {
          for (const g of pj.grafiken) {
            const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: pj });
            if (sz.warn.length) f.push(b.id + '/' + lang + '/' + g.modul + ': Warnung ' + sz.warn[0]);
            const ov = sz.els.filter((e) => e.t === 'text' && e.overflow); if (ov.length) f.push(b.id + '/' + lang + '/' + g.modul + ': Überlauf ' + ov[0].id);
            if ((g.schritte || []).length && g.schritte.length !== sz.steps.length) f.push(b.id + '/' + g.modul + ': ' + g.schritte.length + ' Bildunterschriften für ' + sz.steps.length + ' Schritte');
          }
        } finally { GS.inhaltFest(null); }
        if (lang === 'en') { const fl = GS.I18N.fehlendListe('en'); if (fl.length) f.push(b.id + ': ' + fl.length + ' fehlende Einträge, etwa ' + (fl[0].key || '') + ': ' + fl[0].s); }
      }
      return f;
    });
    return { ok: !r.length, info: r.slice(0, 4).join(' | ') || 'alle Projekte in Deutsch und Englisch' };
  });
  await c3.close();
  }

  // 16 Wörterbuch der Anwendung (eigene Texte des Beispielprojekts) überschreibt keine Einträge der Modulwörterbücher
  {
    const dir = path.join(__dirname, '..', 'src', 'i18n'), quelle = {};
    let datei = '';
    const merke = (l, maps) => Object.keys(maps || {}).forEach((k) => Object.keys(maps[k] || {}).forEach((s) => { ((quelle[k] = quelle[k] || {})[s] = quelle[k][s] || []).push({ datei, v: maps[k][s] }); }));
    const GSx = { EDITION: {}, I18N: { w: { en: {} }, m: { en: {} }, _bsp: {}, _std: {}, add: () => {}, module: merke } };
    fs.readdirSync(dir).filter((f) => /\.js$/.test(f)).sort().forEach((f) => { datei = f; try { new Function('GS', fs.readFileSync(path.join(dir, f), 'utf8'))(GSx); } catch (e) { /* Datei braucht mehr als die Wörterbuch-Aufrufe */ } });
    const doppelt = [];
    Object.keys(quelle).filter((k) => k[0] !== '#').forEach((k) => Object.keys(quelle[k]).forEach((s) => { const l = quelle[k][s], app = l.find((x) => x.datei === 'en-ui-app.js'), mod = l.find((x) => x.datei !== 'en-ui-app.js' && x.v); if (app && mod) doppelt.push(k + ' „' + s + '“: ' + app.v + ' / ' + mod.v); }));
    ok('Wörterbuch der Anwendung überschreibt keine Begriffe der Module', !doppelt.length, doppelt.slice(0, 4).join(' | ') || 'Begriffe der Module nur in ihren Wörterbüchern');
  }

  // Grafikliste: Reihenfolge durch Ziehen ändern (echte Maus und Tastatur)
  await pruefe('Grafikliste: Ziehen verschiebt eine Grafik (ein Rückgängig-Schritt), Mehrfachauswahl wandert mit, Esc bricht ab, Klick wählt weiter aus, Alt+Pfeil verschiebt', async () => {
    const { ctx: c2, p: q, fehler: f2 } = await neu('de');
    await q.setViewportSize({ width: 1440, height: 1500 }); await q.waitForTimeout(400);
    const ord = () => q.evaluate(() => GS.App.p.grafiken.map((g) => g.id));
    const mitte = (id) => q.$eval('.karte-g[data-id="' + id + '"] .vorschau', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const unten = (id) => q.$eval('.karte-g[data-id="' + id + '"]', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 6 }; });
    const zieh = async (von, nach, esc) => {
      await q.mouse.move(von.x, von.y); await q.mouse.down(); await q.mouse.move(von.x, von.y + 10, { steps: 3 }); await q.mouse.move(nach.x, nach.y, { steps: 14 }); await q.waitForTimeout(80);
      const marke = !!(await q.$('.zieh-marke')); if (esc) await q.keyboard.press('Escape'); await q.mouse.up(); await q.waitForTimeout(450); return marke;
    };
    const o0 = await ord(), u0 = await q.evaluate(() => GS.App.undoS.length);
    const m1 = await zieh(await mitte(o0[0]), await unten(o0[2]));
    const o1 = await ord(), u1 = await q.evaluate(() => GS.App.undoS.length);
    const einzeln = m1 && o1[0] === o0[1] && o1[1] === o0[2] && o1[2] === o0[0] && u1 === u0 + 1;
    await q.evaluate(() => GS.App.undo()); await q.waitForTimeout(400); const zurueck = (await ord()).join() === o0.join();
    await q.click('.karte-g[data-id="' + o0[1] + '"] .vorschau', { modifiers: ['ControlOrMeta'] }); await q.click('.karte-g[data-id="' + o0[3] + '"] .vorschau', { modifiers: ['ControlOrMeta'] });
    await zieh(await mitte(o0[1]), await unten(o0[5]));
    const o3 = await ord(), mehr = o3.join() === [o0[0], o0[2], o0[4], o0[5], o0[1], o0[3]].concat(o0.slice(6)).join();
    await q.evaluate(() => GS.App.auswahlLeeren()); await q.waitForTimeout(200);
    const o4a = await ord(); await zieh(await mitte(o4a[0]), await unten(o4a[3]), true);
    const o4 = await ord(), abbruch = o4.join() === o4a.join() && !(await q.$('.zieh-marke')) && !(await q.$('.zieh-geist'));
    await q.click('.karte-g[data-id="' + o4[2] + '"] .vorschau'); await q.waitForTimeout(300); const klick = await q.evaluate((id) => GS.App.cur === id, o4[2]);
    await q.focus('.karte-g[data-id="' + o4[0] + '"]'); await q.keyboard.press('Alt+ArrowDown'); await q.waitForTimeout(400); const o6 = await ord(), tast = o6[1] === o4[0] && o6[0] === o4[1];
    const r = { einzeln, zurueck, mehr, abbruch, klick, tast, fehler: f2.slice(0, 2) };
    await c2.close();
    return { ok: einzeln && zurueck && mehr && abbruch && klick && tast && !f2.length, info: JSON.stringify(r) };
  });

  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
