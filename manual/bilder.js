// Nimmt alle Abbildungen des Benutzerhandbuchs auf, für die gebaute App einer Edition.
// Aufruf (im Ordner source, damit Playwright gefunden wird):
//   node ../manual/bilder.js                          neutrale Edition (dist/vizfoo.html)
//   node ../manual/bilder.js --edition ../../meine    andere Edition (ihre gebaute HTML-Datei)
//   node ../manual/bilder.js --nur 03-galerie,41-design-editor
//   node ../manual/bilder.js --sprache en             Abbildungen für das englische Handbuch (Oberfläche und Beispiel auf Englisch)
// Ergebnis: <edition>/manual/images/*.png (englisch: images-en/), module.json und protokoll.txt
const path = require('path'), fs = require('fs');
const { chromium } = require(require.resolve('playwright', { paths: [process.cwd(), path.join(__dirname, '..', 'source')] }));

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const KERN = path.resolve(__dirname, '..');
const ED = path.resolve(arg('--edition', path.join(KERN, 'editions', 'neutral')));
const edJson = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const APP = path.resolve(ED, edJson.ausgabe || 'dist/app.html');
const SPRACHE = arg('--sprache', 'de');
const OUT = path.join(ED, 'manual', SPRACHE === 'de' ? 'images' : 'images-' + SPRACHE); fs.mkdirSync(OUT, { recursive: true });
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'vizfoo-hb-'));
const NUR = (arg('--nur', '') || '').split(',').filter(Boolean);
const W = 1440, H = 900;
/* Texte, die das Skript klickt oder eintippt, in der Sprache der Aufnahme */
const D = (de, en) => (SPRACHE === 'de' ? de : en);

(async () => {
  if (!fs.existsSync(APP)) { console.error('Gebaute App fehlt: ' + APP + '\nZuerst: python3 build.py' + (ED.includes('editions/neutral') ? '' : ' --edition ' + ED)); process.exit(1); }
  const b = SPRACHE === 'de' ? require('../source/tests/browser-de')(await chromium.launch()) : await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, acceptDownloads: true });
  const log = [], fehler = [];
  const neueSeite = async (c = ctx, sprache = SPRACHE) => {
    const p = await c.newPage(); p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => fehler.push('Seitenfehler: ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') fehler.push('Konsole: ' + m.text()); });
    await p.addInitScript((s) => { try { localStorage.setItem('vizfoo-sprache', s); } catch (e) {} }, sprache);
    await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
    await p.evaluate(() => { GS.App.download = () => {}; });
    await p.waitForTimeout(400);
    return p;
  };
  let p = await neueSeite();

  const zu = (q = p) => q.evaluate(() => { document.querySelectorAll('.dlg-hg,.menu,.design-menu,.bz-pal-hg,.toast').forEach((d) => d.remove()); });
  const esc = async (q = p, n = 2) => { for (let i = 0; i < n; i++) { await q.keyboard.press('Escape'); await q.waitForTimeout(120); } };
  /* Grafik eines Moduls wählen; fehlt sie im Beispielprojekt (etwa Säulen für Datentabelle und Excel), wird sie mit Modulbeispiel angehängt */
  const waehle = (k, q = p) => q.evaluate(async (k) => { const A = GS.App; let g = A.p.grafiken.find((x) => x.modul === k); if (!g) { A.p.grafiken.push(GS.neueGrafik(k)); A.p = A.normalize(A.p); g = A.p.grafiken[A.p.grafiken.length - 1]; await A.listeRendern(); } A.waehle(g.id); }, k).then(() => q.waitForTimeout(800));
  const tab = (t) => p.click('[data-act="tab"][data-t="' + t + '"]').then(() => p.waitForTimeout(350));
  const shot = async (n, sel, q = p, opt = {}) => {
    await q.waitForTimeout(opt.warte || 450);
    const datei = path.join(OUT, n + '.png');
    if (sel) { const el = typeof sel === 'string' ? await q.$(sel) : sel; if (!el) throw new Error('Ausschnitt fehlt: ' + sel); return el.screenshot({ path: datei }); }
    return q.screenshot({ path: datei, clip: opt.clip });
  };
  const schritt = async (n, fn) => {
    if (NUR.length && !NUR.includes(n)) return;
    const f0 = fehler.length, t = Date.now();
    try { await fn(); log.push('ok  ' + n + ' (' + (Date.now() - t) + ' ms)' + (fehler.length > f0 ? '  Fehler: ' + fehler.slice(f0).join(' | ') : '')); console.log('ok', n); }
    catch (e) { log.push('XX  ' + n + ': ' + e.message.split('\n')[0]); console.log('XX', n, e.message.split('\n')[0]); }
    await zu().catch(() => {});
  };
  // Nummernmarken für die Übersicht
  const marken = (liste) => p.evaluate((liste) => {
    liste.forEach(([nr, sel, pos]) => {
      const el = document.querySelector(sel); if (!el) return;
      const r = el.getBoundingClientRect(), m = document.createElement('div');
      m.className = 'hb-marke'; m.textContent = nr;
      const x = pos === 'r' ? r.right - 30 : pos === 'm' ? r.left + r.width / 2 - 13 : r.left + 4, y = pos === 'u' ? r.bottom - 30 : r.top + 4;
      Object.assign(m.style, { position: 'fixed', left: x + 'px', top: y + 'px', width: '26px', height: '26px', borderRadius: '50%', background: '#C8102E', color: '#fff', font: '700 14px/26px Arial, sans-serif', textAlign: 'center', zIndex: 99999, boxShadow: '0 0 0 2px #fff', pointerEvents: 'none' });
      document.body.appendChild(m);
    });
  }, liste);
  const balken = () => p.evaluate(() => { const el = [...document.querySelectorAll('.buehne svg [data-id^="bar:"]')].sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[1]; if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  const markenWeg = () => p.evaluate(() => document.querySelectorAll('.hb-marke').forEach((m) => m.remove()));

  // Modulliste für die Tabelle im Handbuch
  const mods = await p.evaluate(() => GS.GRUPPEN.map((gr) => ({ id: gr[0], gruppe: GS.t(gr[1]), module: GS.MODUL_ORDER.filter((k) => GS.MODULE[k].gruppe === gr[0]).map((k) => ({ key: k, name: GS.tm(k, GS.MODULE[k].name), kurz: GS.MODULE[k].kurz ? GS.tm(k, GS.MODULE[k].kurz) : GS.MODULE[k].kurz, plaene: (GS.MODULE[k].plaene || []).map((x) => GS.tm(k, x[1])), perioden: !!GS.MODULE[k].perioden })) })).filter((g) => g.module.length));
  const fakten = await p.evaluate(() => ({ version: GS.VERSION, module: GS.MODUL_ORDER.length, gruppen: GS.GRUPPEN.length, vorlagen: GS.App.VORLAGEN.map((v) => ({ id: v.id, name: GS.t(v.name), kurz: GS.t(v.kurz), n: v.module.length })), gestaltungen: Object.keys(GS.THEMES).map((k) => ({ id: k, name: GS.t(GS.THEMES[k].name), kurz: GS.THEMES[k].kurz ? GS.t(GS.THEMES[k].kurz) : GS.THEMES[k].kurz, dunkel: !!GS.THEMES[k].dark })), standard: GS.App.p.meta.gestaltung, zeitregler: GS.MODUL_ORDER.filter((k) => GS.MODULE[k].perioden).length }));
  fs.writeFileSync(path.join(OUT, 'module.json'), JSON.stringify({ fakten, gruppen: mods }, null, 1));

  await schritt('01-uebersicht-nr', async () => {
    await waehle('blasenzeit'); await p.evaluate(() => GS.App.player.zuSchritt(2, false)); await tab('inhalt'); await p.waitForTimeout(700);
    await marken([[1, '.tb .titel-ein', 'l'], [2, '.tb [data-act="neu"]', 'l'], [3, '.tb [data-act="undo"]', 'l'], [4, '.tb [data-act="ansicht"]', 'l'], [5, '.tb [data-act="pruefung"]', 'l'], [6, '.tb [data-act="export"]', 'l'], [7, '.tb .sp-knopf', 'l'], [8, '.links-kopf', 'l'], [9, '.buehne-leiste', 'l'], [10, '.buehne', 'm'], [11, '.mitte .leiste', 'l'], [12, '.rechts .reiter', 'r']]);
    await shot('01-uebersicht-nr'); await markenWeg();
  });
  await schritt('02-ansicht-menu', async () => { await p.click('[data-act="ansicht"]'); await shot('02-ansicht-menu'); });
  await schritt('03-galerie', async () => { await p.click('[data-act="neu"]'); await shot('03-galerie', null, p, { warte: 900 }); });
  await schritt('04-galerie-mehrfach', async () => {
    await p.click('[data-act="neu"]'); await p.waitForTimeout(700); await p.click('.dlg .gal-mehr');
    const karten = await p.$$('.dlg .gkarte');
    for (const i of [0, 2, 3]) if (karten[i]) await karten[i].click();
    await shot('04-galerie-mehrfach', null, p, { warte: 700 });
  });
  await schritt('05-projektvorlagen', async () => {
    await p.evaluate(() => GS.App.projektVorlagen()); await p.waitForTimeout(600);
    await p.click('.dlg [data-pv="vorstand"]'); await p.click('.dlg [data-pv="lenkungskreis"]');
    await p.click('.dlg [data-auf="lenkungskreis"]').catch(() => {}); await p.waitForTimeout(300);
    const m = await p.$$('.dlg [data-pm="lenkungskreis"]'); if (m[4]) await m[4].click();
    await shot('05-projektvorlagen');
  });
  await schritt('06-bausteine', async () => {
    await waehle('zeitprofil'); await tab('grafik'); await p.click('[data-act="baustein-sichern"]'); await p.waitForTimeout(300);
    await p.fill('#bs-name', D('Fahrgäste je Stunde, monatlich', 'Passengers per hour, monthly')); await p.click('.dlg button:has-text("' + D('Speichern', 'Save') + '")'); await p.waitForTimeout(400); await zu();
    await p.click('[data-act="neu"]'); await p.waitForTimeout(600); await p.click('.dlg [data-g="eigene"]'); await shot('06-bausteine', null, p, { warte: 800 });
  });
  await schritt('07-liste-ziehen', async () => {
    await p.evaluate(() => { document.querySelector('.liste').scrollTop = 0; }); await p.waitForTimeout(200);
    const ids = await p.evaluate(() => GS.App.p.grafiken.map((g) => g.id));
    const mitte = (id) => p.$eval('.karte-g[data-id="' + id + '"] .vorschau', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const unten = (id) => p.$eval('.karte-g[data-id="' + id + '"]', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 6 }; });
    const a = await mitte(ids[0]), z = await unten(ids[2]);
    await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x, a.y + 10, { steps: 3 }); await p.mouse.move(z.x, z.y, { steps: 14 }); await p.waitForTimeout(250);
    if (!(await p.$('.zieh-marke'))) throw new Error('keine Einfügelinie');
    const box = await p.$eval('.liste', (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width + 260, height: Math.min(r.height, 640) }; });
    await shot('07-liste-ziehen', null, p, { clip: box, warte: 100 });
    await p.keyboard.press('Escape'); await p.mouse.up(); await p.waitForTimeout(400);
  });
  await schritt('08-sammel', async () => {
    await p.evaluate(() => { const A = GS.App; A.p.grafiken.slice(0, 4).forEach((g) => A.auswahl.add(g.id)); A.auswahlZeigen(true); });
    await p.click('[data-act="sammel"]'); await p.waitForTimeout(700); await shot('08-sammel');
    await p.evaluate(() => GS.App.auswahlLeeren());
  });

  await schritt('x-liste-auswahl', async () => {
    await p.evaluate(() => { document.querySelector('.liste').scrollTop = 0; });
    await p.click('[data-act="auswahl-modus"]'); await p.waitForTimeout(300);
    const ids = await p.evaluate(() => GS.App.p.grafiken.map((g) => g.id));
    for (const i of [1, 2, 4]) { await p.click('.karte-g[data-id="' + ids[i] + '"] .vorschau'); await p.waitForTimeout(150); }
    await p.evaluate((id) => { const k = document.querySelector('.karte-g[data-id="' + id + '"]'); k.scrollIntoView({ block: 'center' }); }, ids[2]); await p.waitForTimeout(300);
    await shot('x-liste-auswahl', '.links');
    await p.evaluate(() => { GS.App.auswahlModus = false; GS.App.auswahlLeeren(); });
  });
  await schritt('x-sammel-aenderungen', async () => {
    await p.evaluate(() => { const A = GS.App; A.p.grafiken.slice(0, 4).forEach((g) => A.auswahl.add(g.id)); A.auswahlZeigen(true); });
    await p.click('[data-act="sammel"]'); await p.waitForTimeout(600);
    await p.click('.dlg button:has-text("' + D('Weiter', 'Next') + '")'); await p.waitForTimeout(500);
    await p.click('.dlg [data-sm-an="quelle"]'); await p.waitForTimeout(200);
    await p.fill('.dlg [data-sm-art="quelle"]', D('Controlling, Stand November 2026', 'Controlling, as of November 2026')); await p.waitForTimeout(200);
    const fmt = await p.$('.dlg select[data-sm-art="format"]'); if (fmt) { const v = await fmt.evaluate((e) => (e.options[1] || {}).value); if (v) await fmt.selectOption(v); }
    await p.fill('#sm-von', '2026'); await p.fill('#sm-nach', '2027'); await p.keyboard.press('Tab'); await p.waitForTimeout(500);
    await shot('x-sammel-aenderungen', '.dlg');
    await p.evaluate(() => GS.App.auswahlLeeren());
  });

  await schritt('10-inhalt', async () => { await waehle('netzplan'); await tab('inhalt'); await shot('10-inhalt', '.rechts'); });
  await schritt('11-direkt', async () => {
    await waehle('alluvial');
    const pos = await p.evaluate(() => { const el = [...document.querySelectorAll('.buehne svg text')].find((t) => t.textContent.length > 30); const r = el.getBoundingClientRect(); return { x: r.x + 60, y: r.y + r.height / 2 }; });
    await p.mouse.dblclick(pos.x, pos.y); await shot('11-direkt'); await p.keyboard.press('Escape');
  });
  await schritt('12-element-leiste', async () => {
    await waehle('saeulen'); await p.evaluate(() => GS.App.player.zuEnde ? GS.App.player.zuEnde() : GS.App.player.zuSchritt(99, false)); await p.waitForTimeout(500);
    const box = await balken();
    if (!box) throw new Error('kein Balken'); await p.mouse.click(box.x, box.y); await p.waitForTimeout(500); await shot('12-element-leiste');
  });
  await schritt('13-einfuegen-vorschau', async () => {
    await waehle('saeulen'); await p.evaluate(() => { const A = GS.App; A.selEl && A.selEl(null); });
    await p.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'Linie\tQ1\tQ2\nTram 4\t91\t95\nBus 12\t88\t93\nTram 5\t80\t92\n'); const z = document.querySelector('.buehne'); z.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
    await shot('13-einfuegen-vorschau', null, p, { warte: 800 });
  });
  await schritt('14-befehlszeile', async () => {
    await waehle('saeulen'); await p.click('.buehne'); await p.keyboard.press('Escape');
    await p.evaluate(() => GS.Buehne && GS.Buehne.palette ? GS.Buehne.palette() : null); await p.waitForTimeout(300);
    if (!(await p.$('.bz-pal-hg'))) await p.keyboard.press('ControlOrMeta+k');
    await p.waitForTimeout(300); await p.keyboard.type(D('Einheit Mio. Euro', 'Unit EUR million'), { delay: 20 }); await shot('14-befehlszeile', null, p, { warte: 500 });
  });

  await schritt('20-daten', async () => { await waehle('saeulen'); await tab('daten'); await shot('20-daten'); });
  await schritt('21-datenblatt', async () => { await waehle('saeulen'); await p.evaluate(() => GS.App.aktion('bz-blatt')); await shot('21-datenblatt', null, p, { warte: 800 }); await p.evaluate(() => GS.App.aktion('bz-blatt')); });
  await schritt('22-andere-form', async () => { await waehle('saeulen'); await p.evaluate(() => GS.App.aktion('bz-formen')); await shot('22-andere-form', null, p, { warte: 1800 }); await p.evaluate(() => GS.App.aktion('bz-formen')); });
  await schritt('23-excel-blatt', async () => {
    const xlsx = path.join(__dirname, 'beispiel-patchquote.xlsx');
    await waehle('saeulen'); await tab('daten');
    const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-act="csv-import"]')]); await fc.setFiles(xlsx); await p.waitForTimeout(900);
    await shot('23-excel-blatt');
    const weiter = await p.$('.dlg button:has-text("' + D('Weiter', 'Next') + '")'); if (weiter) { await weiter.click(); await p.waitForTimeout(700); }
    await shot('24-excel-einfuegen');
  });
  await schritt('25-zeitregler', async () => {
    await waehle('blasenzeit'); await p.waitForTimeout(400);
    await p.selectOption('select[data-act-change="modus"]', 'perioden').catch(() => {}); await p.waitForTimeout(500);
    await p.click('[data-act="p-play"]'); await p.waitForTimeout(3400); await shot('25-zeitregler', null, p, { warte: 50 }); await p.click('[data-act="p-play"]').catch(() => {});
  });

  await schritt('30-schritte', async () => { await waehle('szene'); await tab('schritte'); await shot('30-schritte', '.rechts'); });
  await schritt('31-element', async () => {
    await waehle('saeulen');
    const box = await balken();
    await p.mouse.click(box.x, box.y); await tab('element'); await shot('31-element');
  });
  await schritt('32-extra', async () => { await waehle('alluvial'); await p.click('.buehne-leiste button:has-text("' + D('Hinweisfeld', 'Callout') + '")'); await shot('32-extra'); await p.evaluate(() => GS.App.undo()); });
  await schritt('33-grafik', async () => { await waehle('topo'); await tab('grafik'); await shot('33-grafik', '.rechts'); });
  /* Folie aus mehreren Teilen: Diagramm, Textblock und ein freies Feld; der Textblock ist zum Bearbeiten gewählt */
  await schritt('34-folie', async () => {
    await p.evaluate(async () => {
      const A = GS.App, en = GS.inhalt === 'en', f = GS.neueGrafik('folie');
      f.titel = en ? 'The budget is slightly above plan at EUR 1.25 million' : 'Das Budget liegt mit 1,25 Mio. Euro leicht über dem Plan'; f.untertitel = ''; f.quelle = en ? 'Controlling, sample data' : 'Controlling, Beispieldaten'; f.felder.aufteilung = '1+2';
      const s = GS.neueGrafik('saeulen'); s.titel = en ? 'Spending per quarter' : 'Verbrauch je Quartal'; s.feld = 0;
      const t = GS.neueGrafik('textblock'); t.titel = en ? 'Assessment' : 'Einordnung'; t.feld = 1;
      f.teile = [s, t]; A.p.grafiken.push(f); A.p = A.normalize(A.p); A.listeRendern();
      A.waehle(A.p.grafiken[A.p.grafiken.length - 1].teile[1].id); await new Promise((r) => setTimeout(r, 900));
      const k = document.querySelector('.karte-g.aktiv, .karte-g.sel'); if (k) k.scrollIntoView({ block: 'center' });
    });
    await tab('inhalt'); await shot('34-folie');
    await p.evaluate(() => { const A = GS.App; A.p.grafiken.pop(); A.p = A.normalize(A.p); A.waehle(A.p.grafiken[0].id); A.listeRendern(); });
  });

  await schritt('40-gestaltung-menu', async () => { await p.click('[data-act="design-menu"]'); await shot('40-gestaltung-menu'); });
  await schritt('41-design-editor', async () => {
    await p.click('[data-act="design-menu"]'); await p.click('.design-menu [data-dm="neu"]'); await p.waitForTimeout(900);
    await p.fill('#de-name', D('Hausfarben', 'House colors')); for (const [i, f] of [[0, '#7A1F5C'], [1, '#E0A100']]) { const h = p.locator('.dlg .de-hex').nth(i); if (await h.count()) { await h.fill(f); await h.press('Tab'); await p.waitForTimeout(300); } }
    await shot('41-design-editor', null, p, { warte: 1200 });
  });
  await schritt('42-dunkel', async () => {
    await waehle('lagebild'); const dk = await p.evaluate(() => Object.keys(GS.THEMES).find((k) => GS.THEMES[k].dark));
    await p.evaluate((dk) => { const A = GS.App, alt = A.p.meta.gestaltung; window.__altG = alt; A.p.meta.gestaltung = dk; A.aktualisieren('alles'); }, dk);
    await shot('42-dunkel', null, p, { warte: 1500 });
    await p.evaluate(() => { const A = GS.App; A.p.meta.gestaltung = window.__altG; A.aktualisieren('alles'); }); await p.waitForTimeout(600);
  });
  await schritt('43-pruefung', async () => { await waehle('netzplan'); await tab('pruefung'); await shot('43-pruefung', '.rechts', p, { warte: 1500 }); });
  await schritt('44-praesentation', async () => {
    await waehle('szene'); await p.click('[data-act="praes"]'); await p.waitForTimeout(500); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(1600);
    await shot('44-praesentation'); await p.keyboard.press('Escape');
  });
  await schritt('45-lesefassung', async () => {
    await p.click('[data-act="lesefassung"]'); await p.waitForTimeout(1000);
    for (let i = 0; i < 2; i++) { await p.mouse.move(300, 500); await p.mouse.wheel(0, 650); await p.waitForTimeout(2400); }
    await shot('45-lesefassung'); await p.keyboard.press('Escape');
  });

  await schritt('50-sprache-menu', async () => { await p.click('[data-act="sprache"]'); await shot('50-sprache-menu'); });
  /* 51: dasselbe Projekt in der jeweils anderen Sprache (im englischen Handbuch also deutsch) */
  await schritt('51-englisch', async () => {
    const andere = SPRACHE === 'de' ? 'en' : 'de';
    const q = await neueSeite(ctx, andere); await q.evaluate(async (s) => { const A = GS.App; if (A.inhaltWechseln) await A.inhaltWechseln(s); }, andere);
    await waehle('blasenzeit', q); await q.evaluate(() => GS.App.player.zuSchritt(2, false)); await q.waitForTimeout(800); await shot('51-englisch', null, q); await q.close();
  });
  await schritt('52-sprache-de', async () => {
    const bildVon = async (q, n) => { const png = await q.evaluate(async () => { const A = GS.App, g = A.p.grafiken.find((x) => x.modul === 'alluvial'); const sz = await GS.resolve(g, { theme: A.p.meta.gestaltung, projekt: A.p }); const fr = GS.endFrame(sz), sc = 1280 / sz.W, c = document.createElement('canvas'); c.width = 1280; c.height = Math.round(sz.H * sc); const icons = await GS.iconBilder([fr], GS.theme(A.p.meta.gestaltung), sc); GS.canvasFrame(c.getContext('2d'), fr, GS.theme(A.p.meta.gestaltung), { scale: sc, icons }); return c.toDataURL('image/png'); }); fs.writeFileSync(path.join(OUT, n + '.png'), Buffer.from(png.split(',')[1], 'base64')); };
    const pd = SPRACHE === 'de' ? p : await neueSeite(ctx, 'de');
    await pd.evaluate(async () => { const A = GS.App; if (A.inhaltWechseln && GS.inhalt !== 'de') await A.inhaltWechseln('de'); }); await pd.waitForTimeout(300);
    await bildVon(pd, '52-sprache-de'); if (pd !== p) await pd.close();
    const q = await neueSeite(ctx, 'en'); await q.evaluate(async () => { const A = GS.App; if (A.inhaltWechseln) await A.inhaltWechseln('en'); }); await q.waitForTimeout(500); await bildVon(q, '53-sprache-en'); await q.close();
  });
  await schritt('54-einstellungen', async () => { await p.click('[data-act="mehr"]'); await p.click('.menu button:has-text("' + D('Projekt-Einstellungen', 'Project settings') + '")'); await shot('54-einstellungen', null, p, { warte: 600 }); });
  await schritt('55-versionen', async () => { await p.click('[data-act="mehr"]'); await p.click('.menu button:has-text("' + D('Versionen', 'Versions') + '")'); await shot('55-versionen', null, p, { warte: 600 }); });
  await schritt('56-mehr-menu', async () => { await p.click('[data-act="mehr"]'); await shot('56-mehr-menu'); });
  await schritt('57-storyline', async () => {
    await zu();
    await p.evaluate(() => { const A = GS.App; A.p.meta.storyline = { kernbotschaft: A.p.meta.titel, zielgruppe: '', anlass: '', folien: A.p.grafiken.slice(0, 5).map((g, i) => ({ aussage: g.titel, rolle: i ? 'argument' : 'zusammenfassung', beleg: g.quelle || '', darstellung: g.modul, ref: i < 3 ? g.id : '' })) }; GS.KI.storyDialog(); });
    await p.waitForTimeout(400); await shot('57-storyline', '.dlg');
    await p.evaluate(() => { GS.App.allesSchliessen(); delete GS.App.p.meta.storyline; });
  });
  /* Zwei Fassungen: eine zweite Datei derselben Präsentation mit anderem Titel einarbeiten, danach alles zurücknehmen */
  await schritt('58-zwei-fassungen', async () => {
    await waehle('saeulen');
    const n = await p.evaluate(([hier, dort]) => {
      const A = GS.App, R = GS.Regelwerk, D = GS.Datei, n = A.undoS.length, id = A.cur;
      const l = D.ausStand(JSON.parse(JSON.stringify(A.standDatei()))), q = R.klon(l.buch.S.p); q.grafiken.find((g) => g.id === id).titel = dort;
      GS.Buch.anhaengen(l.buch, GS.Buch.neuesFenster(), R.jklon(R.ableiten(l.buch.S.p, q)));
      A.commit(() => { A.g().titel = hier; });
      D.uebernehmen(D.pruefe(l), l); GS.Fassungen.oeffnen({ gid: id }); return n;
    }, D(['Das Team schließt jetzt 78 kritische Schwachstellen im Quartal', 'Kritische Schwachstellen: Im vierten Quartal wurden fast doppelt so viele geschlossen wie im ersten'],
      ['The team now closes 78 critical vulnerabilities per quarter', 'Critical vulnerabilities: almost twice as many were closed in the fourth quarter as in the first']));
    await shot('58-zwei-fassungen', '.dlg', p, { warte: 1500 });
    await p.evaluate((n) => { GS.App.allesSchliessen(); while (GS.App.undoS.length > n) GS.App.undo(); }, n);
  });

  await schritt('60-pc-auftrag', async () => { await waehle('alluvial'); await p.click('[data-act="copilot"]'); await p.waitForTimeout(500); await shot('60-pc-auftrag'); });
  await schritt('61-pc-antwort', async () => {
    await p.click('[data-act="copilot"]'); await p.click('.cp [data-r="antwort"]');
    const antwortDe = 'Hier ist der Entwurf:\n```json\n{ "format": "' + (await p.evaluate(() => GS.EDITION.format || 'vizfoo')) + '", "grafiken": [ { "modul": "status", "titel": "Zwei von fünf Handlungsfeldern sind gefährdet, beide wegen fehlender Kapazität", "untertitel": "Status der Handlungsfelder Informationssicherheit, Oktober 2026", "quelle": "Programmbericht", "kennzeichnung": "annahme" }, { "modul": "Balkendiagramm", "title": "Drei von fünf Bereichen erreichen die Patchquote von 95 %", "subtitle": "Patchquote je Bereich in %", "source": "Patchmanagement", "felder": { "einheit": "%", "farbe": "rot" }, "data": [ {"Bereich":"Handel","Quote":"97,5 %"}, {"Bereich":"Depot","Quote":"96 %"}, {"Bereich":"Portal","Quote":"95,2 %"}, {"Bereich":"CRM","Quote":"88 %"}, {"Bereich":"HR","Quote":"81 %"} ] } ] }\n```';
    const antwortEn = 'Here is the draft:\n```json\n{ "format": "' + (await p.evaluate(() => GS.EDITION.format || 'vizfoo')) + '", "grafiken": [ { "modul": "status", "titel": "Two of five fields of action are at risk, both for lack of capacity", "untertitel": "Status of the information security fields of action, October 2026", "quelle": "Program report", "kennzeichnung": "annahme" }, { "modul": "Balkendiagramm", "title": "Three of five areas reach the patch rate of 95%", "subtitle": "Patch rate per area in %", "source": "Patch management", "felder": { "einheit": "%", "farbe": "red" }, "data": [ {"Area":"Trading","Rate":"97.5%"}, {"Area":"Custody","Rate":"96%"}, {"Area":"Portal","Rate":"95.2%"}, {"Area":"CRM","Rate":"88%"}, {"Area":"HR","Rate":"81%"} ] } ] }\n```';
    const antwort = D(antwortDe, antwortEn);
    await p.fill('#cp-antwort', antwort); await p.click('.cp [data-x="pruefen"]'); await p.waitForTimeout(1600);
    await p.evaluate(() => document.querySelectorAll('.cp details').forEach((d) => (d.open = true)));
    await shot('61-pc-antwort');
  });
  const pcPruefen = async (text) => {
    await p.click('[data-act="copilot"]'); await p.click('.cp [data-r="antwort"]');
    await p.fill('#cp-antwort', text); await p.click('.cp [data-x="pruefen"]'); await p.waitForTimeout(1400);
  };
  const pcAusschnitt = async (n, hoehe) => {
    const box = await p.evaluate((h) => { const a = document.querySelector('#cp-antwort').getBoundingClientRect(), b = document.querySelector('.cp-bericht').getBoundingClientRect(); const top = a.top - 30; return { x: Math.min(a.left, b.left) - 8, y: top, width: Math.max(a.width, b.width) + 16, height: Math.min(h, b.bottom - top + 8) }; }, hoehe);
    await shot(n, null, p, { clip: box, warte: 200 });
  };
  await schritt('x-pc-fehler', async () => {
    await pcPruefen(D('Gern erstelle ich die Grafik. Vorher zwei Rückfragen: Welchen Zeitraum soll die Patchquote zeigen, und sollen alle fünf Bereiche hinein oder nur die mit Abweichung?', 'Happy to create the graphic. Two questions first: which period should the patch rate show, and should all five areas be included or only those that deviate?'));
    await pcAusschnitt('x-pc-fehler', 620);
  });
  await schritt('x-pc-sprachhinweis', async () => {
    await pcPruefen(fs.readFileSync(path.join(KERN, 'source', 'tests', 'pc-cases', '05-englische-schluessel.txt'), 'utf8'));
    await pcAusschnitt('x-pc-sprachhinweis', 560);
  });
  await schritt('62-pc-einrichten', async () => { await p.click('[data-act="copilot"]'); await p.click('.cp [data-r="einrichten"]'); await shot('62-pc-einrichten'); });

  await schritt('70-export', async () => { await p.click('[data-act="export"]'); await p.click('.option[data-f="pptx"]'); await shot('70-export'); });
  await schritt('71-export-video', async () => { await waehle('alluvial'); await p.click('[data-act="export"]'); await p.click('.option[data-f="mp4"]'); await shot('71-export-video'); });

  // Empfänger: interaktives HTML mit Bearbeitungsstufe „Texte und Daten“ erzeugen
  await schritt('80-empfaenger', async () => {
    const html = await p.evaluate(async () => { const A = GS.App; let blob = null; A.download = (b) => { blob = b; }; const g = A.p.grafiken.find((x) => x.modul === 'szene'); A.waehle(g.id); await new Promise((r) => setTimeout(r, 500)); await GS.Export.html({ welche: 'aktuell', stufe: 'texte', start: 'klick' }); A.download = () => {}; return blob ? await blob.text() : null; });
    if (!html) throw new Error('kein HTML-Export');
    const datei = path.join(TMP, 'empfaenger.html'); fs.writeFileSync(datei, html);
    const q = await ctx.newPage(); q.on('pageerror', (e) => fehler.push('Empfänger: ' + e.message));
    await q.goto('file://' + datei); await q.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 });
    await q.evaluate(() => GS.App.player.zuSchritt(4, false)); await q.waitForTimeout(700); await shot('80-empfaenger', null, q);
    await q.click('[data-act="bearbeiten"]'); await q.waitForTimeout(700); await shot('81-empfaenger-bearbeiten', null, q); await q.close();
    const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const r = await m.newPage();
    await r.goto('file://' + datei); await r.waitForFunction(() => window.__gsBereit === true, null, { timeout: 30000 }); await r.waitForTimeout(900);
    await r.screenshot({ path: path.join(OUT, '82-mobil-ansicht.png') });
    await r.click('[data-act="bearbeiten"]'); await r.waitForTimeout(700); await r.screenshot({ path: path.join(OUT, '83-mobil-bearbeiten.png') }); await m.close();
  });
  await schritt('90-kurzanleitung', async () => { await p.evaluate(() => GS.App.hilfe()); await shot('90-kurzanleitung', null, p, { warte: 500 }); });

  // Modulbilder für die Vorstellung der Gruppen
  const MB = (arg('--module', '') || 'kernbotschaft,optionen,topo,earnedvalue').split(',');
  await schritt('m-module', async () => {
    const r = await p.evaluate(async ([keys]) => { const out = []; const T = GS.App.p.meta.gestaltung; for (const k of keys) { if (!GS.MODULE[k]) continue; const g = GS.neueGrafik(k); const sz = await GS.resolve(g, { theme: T, projekt: GS.App.p }); const fr = GS.endFrame(sz), sc = 1200 / sz.W, c = document.createElement('canvas'); c.width = 1200; c.height = Math.round(sz.H * sc); const icons = await GS.iconBilder([fr], GS.theme(T), sc); GS.canvasFrame(c.getContext('2d'), fr, GS.theme(T), { scale: sc, icons }); out.push([k, c.toDataURL('image/png')]); } return out; }, [MB]);
    r.forEach(([k, png]) => fs.writeFileSync(path.join(OUT, 'm-' + k + '.png'), Buffer.from(png.split(',')[1], 'base64')));
  });

  fs.writeFileSync(path.join(OUT, 'protokoll.txt'), log.join('\n') + '\n\nFehler:\n' + (fehler.join('\n') || 'keine') + '\n');
  console.log('\n' + log.filter((l) => l.startsWith('XX')).join('\n')); console.log('Fehler:', fehler.length ? fehler.slice(0, 8) : 'keine');
  console.log('Bilder in', OUT);
  await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
})();
