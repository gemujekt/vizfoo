// Vizfoo · Teilprüfung Folien aus mehreren Teilen, Textblock und Storyline
// Aufruf: node tests/teil-folien.js [--edition ORDNER]   (vorher: python3 build.py)
//   - Szene: gemeinsamer Titel, Felder nach Aufteilung, Schritte Teil für Teil; ein Teil zeigt die ganze Folie und bleibt bearbeitbar
//   - Oberfläche: Grafik zur Folie machen, Feld füllen, Teil in der Bühne wählen, Feld tauschen, lösen, Rückgängig
//   - Prüfung je Teil, PowerPoint mit allen Teilen auf einer Folie
//   - Werkzeuge: Folie mit Teilen schreiben, Teil ändern, einsetzen, lösen, Bild; Storyline planen, zuordnen, lesen
//   - Dialog „Storyline“, auf Englisch ohne deutsche Texte
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden, info: info || '' }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };

(async () => {
  const t0 = Date.now();
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); p.setDefaultTimeout(30000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__kiBereit === true, null, { timeout: 60000 });
  await p.evaluate(() => { window.__w = (ms) => new Promise((r) => setTimeout(r, ms)); });

  /* ---------------------------------------------------------------- Szene */
  const sz = await p.evaluate(async () => {
    const A = GS.App, out = {}, opt = () => ({ theme: A.p.meta.gestaltung, projekt: A.p });
    const f = GS.neueGrafik('folie', false); f.titel = 'Das Budget liegt leicht über Plan, drei Punkte sichern den Start'; f.kennzeichnung = '';
    const s = GS.neueGrafik('saeulen'); s.titel = 'Verbrauch je Quartal'; s.feld = 0; s.quelle = 'Controlling';
    const t = GS.neueGrafik('textblock'); t.titel = 'Einordnung'; t.feld = 1; t.quelle = '';
    f.teile = [s, t]; A.p.grafiken = [f]; A.p = A.normalize(A.p); A.cur = f.id; A.teil = null;
    const F = A.p.grafiken[0], S = F.teile[0], T = F.teile[1];
    const a = await GS.resolve(F, opt()), box = (els) => { const bs = els.map(GS.bboxEl); return [Math.min(...bs.map((q) => q.x)), Math.max(...bs.map((q) => q.x + q.w))].map(Math.round); };
    out.folie = { W: a.W, steps: a.steps.map((x) => x.titel), titel: a.els.filter((e) => e.id === 'titel').length, quelle: (a.els.find((e) => e.id === 'quelle') || {}).text,
      links: box(a.els.filter((e) => e.teil === S.id)), rechts: box(a.els.filter((e) => e.teil === T.id)), bind: a.els.filter((e) => e.teil && e.bind).length, platzhalter: a.els.filter((e) => e.role === 'platzhalter').length,
      zweiterAb: Math.min(...a.els.filter((e) => e.teil === T.id).map((e) => e.st)) };
    const c = await GS.resolve(T, opt());
    out.teil = { gid: c.gid, folie: c.folie === F.id, steps: c.steps.length, eigene: c.els.filter((e) => !e.kontext && !e.teil).length, bind: c.els.filter((e) => e.bind).map((e) => e.bind).slice(0, 3), kontext: c.els.filter((e) => e.kontext).length,
      nachbarFertig: c.els.filter((e) => e.teil === S.id).every((e) => e.st === 0), rahmenOhneBind: c.els.filter((e) => /^f:/.test(e.id)).every((e) => !e.bind) };
    /* freies Feld: Platzhalter nur im Studio; Aufteilung mit drei Feldern; Größe der Inhalte */
    F.felder.aufteilung = '1-1-1';
    const d = await GS.resolve(F, Object.assign(opt(), { ctx: { platzhalter: true } })), e0 = await GS.resolve(F, opt());
    out.frei = [d.els.filter((e) => e.role === 'platzhalter').length, e0.els.filter((e) => e.role === 'platzhalter').length, GS.folienFelder(F, d.inhalt).length];
    F.felder.aufteilung = '1-1'; T.massstab = 0.75;
    const k = await GS.resolve(F, opt()), txt = k.els.filter((e) => e.teil === T.id && e.t === 'text' && /^t1:a:/.test(e.id))[0];
    out.klein = [Math.round(txt.size * 10) / 10, txt.skaliert, box(k.els.filter((e) => e.teil === T.id))[0] >= out.folie.rechts[0] - 2];
    T.massstab = 1;
    out.plaene = [];
    for (const pl of ['teil', 'schritte', 'alles']) { F.schrittplan = pl; out.plaene.push((await GS.resolve(F, opt())).steps.length); }
    F.schrittplan = 'teil';
    out.thumb = (await A.thumb(F)).length > 2000;
    return out;
  });
  const szOk = sz.folie.W === 1920 && sz.folie.titel === 1 && /Controlling/.test(sz.folie.quelle || '') && sz.folie.links[1] < sz.folie.rechts[0] && sz.folie.rechts[1] <= 1840 && sz.folie.bind === 0 && sz.folie.platzhalter === 0 && sz.folie.steps.length === 2 && sz.folie.zweiterAb === 1;
  ok('Folie: ein Titel, Teile nebeneinander in ihren Feldern, Quelle gesammelt, Aufbau Teil für Teil', szOk, szOk ? 'links bis ' + sz.folie.links[1] + ', rechts ab ' + sz.folie.rechts[0] + ', Schritte: ' + sz.folie.steps.join(' / ') : JSON.stringify(sz.folie));
  const tOk = sz.teil.folie && sz.teil.steps >= 2 && sz.teil.eigene > 3 && sz.teil.bind.length > 0 && sz.teil.kontext > 5 && sz.teil.nachbarFertig && sz.teil.rahmenOhneBind;
  ok('Teil: Szene zeigt die ganze Folie, der Teil behält Bindungen und eigene Schritte, Nachbarn stehen fertig', tOk, JSON.stringify(sz.teil).slice(0, 300));
  const fOk = sz.frei[0] === 2 && sz.frei[1] === 0 && sz.frei[2] === 3 && sz.klein[1] === 0.75 && sz.klein[2] && sz.plaene[0] === 2 && sz.plaene[1] > 2 && sz.plaene[2] === 1 && sz.thumb;
  ok('Freies Feld nur im Studio sichtbar, Größe der Inhalte je Teil, drei Animationspläne', fOk, JSON.stringify([sz.frei, sz.klein, sz.plaene]));

  /* ---------------------------------------------------------------- Oberfläche */
  const ui = await p.evaluate(async () => {
    const A = GS.App, out = {}, $ = (q) => document.querySelector(q);
    const g = GS.neueGrafik('saeulen'); g.titel = 'Der Umsatz wächst im vierten Quartal am stärksten'; g.format = 'halb'; g.platz = 'rechts';
    const g2 = GS.neueGrafik('status'), g3 = GS.neueGrafik('kpi');
    A.commit(() => { A.p.grafiken = [g, g2, g3]; A.p = A.normalize(A.p); }, { was: 'alles' }); A.waehle(g.id); A.listeRendern(); await __w(300);
    A.tab = 'grafik'; A.inspektorRendern(); out.knopf = !!$('[data-act="zu-folie"]');
    $('[data-act="zu-folie"]').click(); await __w(500);
    const F = () => A.p.grafiken[0];
    out.zu = [F().modul, F().felder.aufteilung, F().teile[0].feld, F().titel.slice(0, 10), F().teile[0].titel, F().teile[0].id === g.id, A.p.grafiken.length, A.g().id === F().id];
    out.chips = [...document.querySelectorAll('.karte-g.aktiv .teil-chip')].map((c) => c.className.replace('teil-chip', '').trim() + ':' + c.textContent.trim().slice(0, 12));
    /* freies Feld über den Chip in der Liste füllen: Textblock */
    $('.karte-g.aktiv .teil-chip.frei').click(); await __w(200);
    out.menu = [...document.querySelectorAll('.menu button')].length;
    document.querySelector('.menu button').click(); await __w(600);
    out.text = [F().teile.map((t) => t.modul + '@' + t.feld).join(), A.g().modul, A.player.sz.gid === A.g().id, !!$('[data-act="teil-feld"]'), ($('.inspektor').textContent.match(/Teil einer Folie/) || []).length];
    /* Klick auf den Nachbarn in der Bühne wählt ihn; Klick auf den Titel der Folie wählt die Folie */
    A.buehneKlick(A.player.sz.els.find((e) => e.teil === g.id), {}); await __w(500); out.klick = A.g().id === g.id;
    A.buehneKlick(A.player.sz.els.find((e) => e.id === 'f:titel'), {}); await __w(500); out.klickTitel = A.g().id === F().id;
    /* Feld tauschen, Darstellung des Teils wechseln, Titel des Teils im Inspektor */
    A.waehle(g.id); await __w(400); A.tab = 'grafik'; A.inspektorRendern();
    document.querySelector('[data-act="teil-feld"][data-feld="0"]').click(); await __w(400);
    out.tausch = F().teile.map((t) => t.modul + '@' + t.feld).sort().join();
    A.neueGrafik('balken', false, true); await __w(500);
    out.wechsel = [F().modul, F().teile.map((t) => t.modul).sort().join(), A.g().modul, A.g().feld];
    A.tab = 'inhalt'; A.inspektorRendern(); out.label = /Zwischenüberschrift/.test($('.inspektor').textContent);
    /* Grafik des Projekts in ein Feld verschieben, dann lösen */
    A.waehle(F().id); A.commit(() => { F().felder.aufteilung = '1-1-1'; }, { was: 'alles' });
    A.teilVerschieben(F().id, 2, g2.id); await __w(500);
    out.verschoben = [A.p.grafiken.length, F().teile.length, A.g().id === g2.id];
    A.teilLoesen(g2.id); await __w(500);
    out.geloest = [A.p.grafiken.length, A.p.grafiken[1].id === g2.id, F().teile.length, A.g().id === g2.id];
    /* Galerie für ein Feld: die gewählte Darstellung landet im Feld, nicht in der Liste */
    A.zielFeld = { folie: F().id, feld: 2 }; A.grafikenEinfuegen(['k:donut'], true); await __w(500);
    out.galerie = [A.p.grafiken.length, F().teile.map((t) => t.modul + '@' + t.feld).sort().join(), A.zielFeld];
    A.teilEntfernen(A.g().id); await __w(400); out.entfernt = F().teile.length;
    let n = 0; while (A.undoS.length && A.p.grafiken[0].modul === 'folie' && n < 30) { A.undo(); n++; } await __w(400);
    out.undo = [A.p.grafiken[0].modul, A.p.grafiken[0].format, A.g().modul];
    return out;
  });
  const u1 = ui.knopf && JSON.stringify(ui.zu) === JSON.stringify(['folie', '1-1', 1, 'Der Umsatz', '', true, 3, true]) && ui.chips.length === 2 && /^frei/.test(ui.chips[0]) && ui.menu >= 4 && ui.text[0] === 'saeulen@1,textblock@0' && ui.text[1] === 'textblock' && ui.text[2] && ui.text[3] && ui.text[4] === 1;
  ok('Oberfläche: halbe Folie rechts wird zur Folie, freies Feld links über die Liste mit Textblock gefüllt', u1, JSON.stringify([ui.zu, ui.chips, ui.menu, ui.text]).slice(0, 400));
  const u2 = ui.klick && ui.klickTitel && ui.tausch === 'saeulen@0,textblock@1' && JSON.stringify(ui.wechsel) === JSON.stringify(['folie', 'balken,textblock', 'balken', 0]) && ui.label;
  ok('Bühne wählt Teil und Folie, Felder tauschen, Darstellung eines Teils wechseln', u2, JSON.stringify([ui.klick, ui.klickTitel, ui.tausch, ui.wechsel, ui.label]));
  const u3 = JSON.stringify(ui.verschoben) === JSON.stringify([2, 3, true]) && JSON.stringify(ui.geloest) === JSON.stringify([3, true, 2, true]) && ui.galerie[0] === 3 && /donut@2/.test(ui.galerie[1]) && ui.galerie[2] === null && ui.entfernt === 2 && JSON.stringify(ui.undo) === JSON.stringify(['saeulen', 'halb', 'saeulen']);
  ok('Grafik in ein Feld verschieben, lösen, Galerie füllt das Feld, entfernen, Rückgängig bis zum Anfang', u3, JSON.stringify([ui.verschoben, ui.geloest, ui.galerie, ui.entfernt, ui.undo]));

  /* ---------------------------------------------------------------- Prüfung und PowerPoint */
  const pr = await p.evaluate(async () => {
    const A = GS.App, out = {};
    const f = GS.neueGrafik('folie', false); f.titel = 'Die Folie zeigt Verlauf und Einordnung nebeneinander'; f.kennzeichnung = '';
    const s = GS.neueGrafik('saeulen'); s.titel = ''; s.feld = 0; s.quelle = ''; s.kennzeichnung = '';
    const t = GS.neueGrafik('textblock'); t.titel = ''; t.feld = 1; t.kennzeichnung = ''; t.felder.text = 'KURZ UND LAUT geschrieben';
    f.teile = [s, t]; A.p.grafiken = [f]; A.p = A.normalize(A.p); A.cur = f.id; A.teil = null;
    const F = A.p.grafiken[0];
    await GS.Pruefung.laufen(); const all = GS.Pruefung.befunde;
    out.regeln = all.map((x) => (x.gid === F.id ? 'F' : x.gid === F.teile[0].id ? 'S' : 'T') + ':' + x.regel).sort().join(',');
    F.quelle = 'Controlling'; await GS.Pruefung.laufen(); out.mitQuelle = GS.Pruefung.befunde.filter((x) => x.regel === 'quelle').length;
    F.felder.aufteilung = '1-1'; F.teile[1].feld = 5; await GS.Pruefung.laufen(); out.ohneFeld = GS.Pruefung.befunde.filter((x) => x.regel === 'folie').length; F.teile[1].feld = 1;
    const dl = A.download; let blob = null; A.download = (bl) => { blob = bl; };
    try { await GS.Export.pptx({ welche: 'alle' }); } finally { A.download = dl; }
    const zip = await JSZip.loadAsync(await blob.arrayBuffer()), sl = await zip.file('ppt/slides/slide1.xml').async('string');
    const xs = [...sl.matchAll(/<a:off x="(\d+)" y="(\d+)"\/>/g)].map((m) => +m[1]);
    out.pptx = { folien: Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, links: xs.filter((x) => x < 6000000).length, rechts: xs.filter((x) => x > 6200000).length, text: /KURZ UND LAUT/.test(sl), anim: /<p:timing>/.test(sl) };
    /* aktueller Teil: Export gibt die ganze Folie aus */
    A.waehle(F.teile[1].id); await __w(300); out.aktuell = GS.Export.ausgewaehlt('aktuell').map((g) => g.modul).join();
    return out;
  });
  const prOk = /S:quelle/.test(pr.regeln) && /T:versal/.test(pr.regeln) && !/[ST]:titel/.test(pr.regeln) && !/[ST]:alt/.test(pr.regeln) && /F:alt/.test(pr.regeln) && pr.mitQuelle === 0 && pr.ohneFeld === 1;
  ok('Prüfung: Befunde stehen beim Teil, Titel und Quelle trägt die Folie, Teil ohne Feld wird gemeldet', prOk, pr.regeln + ' | ' + pr.mitQuelle + ' | ' + pr.ohneFeld);
  const ppOk = pr.pptx.folien === 1 && pr.pptx.links > 5 && pr.pptx.rechts >= 1 && pr.pptx.text && pr.pptx.anim && pr.aktuell === 'folie';
  ok('PowerPoint: alle Teile auf einer Folie mit Animation; Export des aktuellen Teils gibt die Folie aus', ppOk, JSON.stringify(pr.pptx) + ' ' + pr.aktuell);

  /* ---------------------------------------------------------------- Werkzeuge */
  const wz = await p.evaluate(async () => {
    const V = window.vizfoo, A = GS.App, out = {};
    const daten = { spalten: [{ k: 'kategorie', label: 'Quartal', typ: 'text' }, { k: 'wert', label: 'Umsatz', typ: 'zahl' }], zeilen: [['Q1', 12], ['Q2', 14], ['Q3', 15], ['Q4', 21]] };
    out.modul = (await V.aufruf('vizfoo_modul', { modul: 'folie' })).daten;
    out.story0 = (await V.aufruf('vizfoo_storyline')).daten;
    out.anl = (await V.aufruf('vizfoo_anleitung', { thema: 'storyline' })).text;
    out.plan = (await V.aufruf('vizfoo_storyline', { plan: { kernbotschaft: 'Das Kundenportal startet im Mai, wenn drei Voraussetzungen bis März erfüllt sind', zielgruppe: 'Steering Committee',
      folien: [{ aussage: 'Der Umsatz wächst im vierten Quartal am stärksten', rolle: 'argument', darstellung: 'folie: saeulen + textblock' }, { aussage: 'Budget', rolle: 'argument', darstellung: 'wasserfall' }] } })).daten;
    const neu = await V.aufruf('vizfoo_schreiben', { modus: 'neues_projekt', titel: 'Kundenportal', grafiken: [{ modul: 'folie', story: 1, titel: 'Der Umsatz wächst im vierten Quartal am stärksten', untertitel: 'Kundenportal, Stand Dezember', quelle: 'Controlling', kennzeichnung: '', aufteilung: '2-1',
      teile: [{ feld: 1, modul: 'saeulen', titel: 'Umsatz je Quartal in Mio. Euro', felder: { einheit: '' }, daten }, { feld: 2, modul: 'textblock', titel: 'Einordnung', felder: { text: 'Das vierte Quartal trägt das Jahr.\n\n- Neukunden aus der Herbstkampagne\n- Preisanpassung seit Oktober' } }, { feld: 2, modul: 'kpi' }, { feld: 1, modul: 'folie' }] }] });
    out.neu = neu.daten; const fRef = neu.daten.grafiken[0].ref, F = () => A.p.grafiken.find((x) => x.id === fRef);
    out.inSeite = [A.p.grafiken.length, F().modul, F().felder.aufteilung, F().teile.map((t) => t.modul + '@' + t.feld).join(), F().teile[0].daten.zeilen.length];
    out.projekt = (await V.aufruf('vizfoo_projekt')).daten;
    const tRef = F().teile[1].id, sRef = F().teile[0].id;
    out.grafik = (await V.aufruf('vizfoo_grafik', { ref: fRef })).daten; out.grafikTeil = (await V.aufruf('vizfoo_grafik', { ref: tRef })).daten;
    out.aendern = (await V.aufruf('vizfoo_aendern', { ref: tRef, massstab: 0.85, felder: { text: 'Neuer Text im Teil.' }, titel: 'Was das heißt' })).daten;
    out.nachAendern = [F().teile[1].massstab, F().teile[1].felder.text, F().teile[1].titel];
    out.formatFalsch = (await V.aufruf('vizfoo_aendern', { ref: tRef, format: 'halb' })).fehler;
    out.feld = (await V.aufruf('vizfoo_aendern', { ref: tRef, feld: 1 })).daten; out.nachFeld = F().teile.map((t) => t.modul + '@' + t.feld).sort().join();
    out.auf = (await V.aufruf('vizfoo_aendern', { ref: fRef, aufteilung: '1-1-1' })).daten;
    /* neuer Teil in ein Feld, Text-only für einen Teil, Teil ersetzen */
    out.dazu = (await V.aufruf('vizfoo_schreiben', { grafiken: [{ folie: fRef, feld: 3, modul: 'kpi' }] })).daten;
    out.nurText = (await V.aufruf('vizfoo_schreiben', { grafiken: [{ ref: sRef, titel: 'Umsatz in Mio. Euro' }] })).daten; out.nachNurText = [F().teile.find((t) => t.id === sRef).titel, F().teile.find((t) => t.id === sRef).daten.zeilen.length];
    out.ersetzt = (await V.aufruf('vizfoo_schreiben', { grafiken: [{ ref: sRef, modul: 'balken', titel: 'Umsatz je Quartal', daten }] })).daten; out.nachErsetzt = [F().teile.find((t) => t.id === sRef).modul, F().teile.find((t) => t.id === sRef).feld, F().teile.length];
    out.bild = await V.aufruf('vizfoo_bild', { ref: tRef, breite: 480 });
    out.pruefen = (await V.aufruf('vizfoo_pruefen', { alle: true })).daten;
    /* eigenständige Grafik anlegen, in die Folie setzen, wieder lösen, Teil löschen */
    const solo = (await V.aufruf('vizfoo_schreiben', { grafiken: [{ modul: 'donut', story: 2 }] })).daten.grafiken[0].ref;
    out.storyNach = (await V.aufruf('vizfoo_storyline')).daten;
    out.ein = (await V.aufruf('vizfoo_ordnen', { einsetzen: { ref: solo, folie: fRef, feld: 3 } })).daten; out.nachEin = [A.p.grafiken.length, F().teile.map((t) => t.modul + '@' + t.feld).sort().join()];
    out.los = (await V.aufruf('vizfoo_ordnen', { loesen: [solo] })).daten; out.nachLos = [A.p.grafiken.length, F().teile.length];
    out.weg = (await V.aufruf('vizfoo_ordnen', { loeschen: [tRef] })).daten; out.nachWeg = [A.p.grafiken.length, F().teile.length];
    out.zuordnen = (await V.aufruf('vizfoo_storyline', { zuordnen: [{ nr: 2, ref: '' }] })).daten;
    out.falsch = [(await V.aufruf('vizfoo_schreiben', { grafiken: [{ folie: solo, feld: 1, modul: 'kpi' }] })).daten.grafiken[0].meldungen[0].text, (await V.aufruf('vizfoo_schreiben', { grafiken: [{ folie: fRef, feld: 9, modul: 'kpi' }] })).daten.grafiken[0].meldungen[0].text, (await V.aufruf('vizfoo_ordnen', { loesen: [solo] })).fehler];
    out.exp = await GS.KI.abfangen(() => GS.Export.pptx({ welche: 'alle', zustand: 'ende', ablauf: 'anim' }));
    out.expInfo = out.exp.map((d) => d.name + ' ' + d.blob.size); out.exp = out.exp.length > 0 && out.exp[0].blob.size > 5000;
    return out;
  });
  const m1 = /fields/.test(wz.modul.aufteilungen.join()) && wz.modul.beispiel.teile.length === 2 && wz.modul.beispiel.teile[0].feld === 1 && wz.story0.storyline === null && /titelfolge/.test(JSON.stringify(wz.story0)) && /governing message/.test(wz.anl) && /vizfoo_storyline/.test(wz.anl) && /textblock/.test(wz.anl) && wz.anl.length > 2500;
  ok('Werkzeuge: Modul folie mit Beispiel aus Teilen, Anleitung zum Thema Storyline', m1, m1 ? wz.anl.length + ' Zeichen' : JSON.stringify([wz.modul, wz.story0]).slice(0, 400));
  const n0 = wz.neu.grafiken[0];
  const m2 = n0.uebernommen && n0.teile.length === 2 && n0.meldungen.filter((x) => x.stufe === 'fehler').length === 2 && /already taken/.test(JSON.stringify(n0.meldungen)) && /cannot be part/.test(JSON.stringify(n0.meldungen)) && JSON.stringify(wz.inSeite) === JSON.stringify([1, 'folie', '2-1', 'saeulen@0,textblock@1', 4]) &&
    wz.projekt.grafiken[0].teile.length === 2 && wz.projekt.grafiken[0].teile[0].feld === 1 && wz.projekt.aufteilungen.length === 7 && wz.grafik.teile.length === 2 && wz.grafik.teile[1].felder.text && wz.grafikTeil.feld === 2 && wz.grafikTeil.folie === n0.ref;
  ok('Schreiben: Folie mit Teilen als ein Eintrag, doppeltes Feld und Folie als Teil werden gemeldet; Lesen nennt die Teile', m2, m2 ? n0.teile.map((t) => t.modul + '@' + t.feld).join(', ') : JSON.stringify([n0, wz.inSeite]).slice(0, 500));
  const m3 = JSON.stringify(wz.nachAendern) === JSON.stringify([0.85, 'Neuer Text im Teil.', 'Was das heißt']) && /no format/.test(wz.formatFalsch || '') && wz.feld.geaendert.includes('feld') && wz.nachFeld === 'saeulen@1,textblock@0' && wz.auf.geaendert.includes('aufteilung') &&
    wz.dazu.grafiken[0].uebernommen && wz.dazu.grafiken[0].feld === 3 && JSON.stringify(wz.nachNurText) === JSON.stringify(['Umsatz in Mio. Euro', 4]) && JSON.stringify(wz.nachErsetzt) === JSON.stringify(['balken', 1, 3]) && wz.bild.bild && /part in field/.test(wz.bild.text) && wz.pruefen.grafiken.length === 1 && wz.pruefen.grafiken[0].befunde.some((x) => x.teil);
  ok('Ändern: Teil mit Feld, Größe und Text; neuer Teil in ein Feld, nur Texte, ersetzen; Bild und Prüfung je Teil', m3, m3 ? wz.bild.text : JSON.stringify([wz.nachAendern, wz.formatFalsch, wz.nachFeld, wz.dazu, wz.nachNurText, wz.nachErsetzt, wz.bild.text, wz.pruefen]).slice(0, 700));
  const m4 = JSON.stringify(wz.nachEin) === JSON.stringify([1, 'balken@1,donut@2,textblock@0']) && JSON.stringify(wz.nachLos) === JSON.stringify([2, 2]) && JSON.stringify(wz.nachWeg) === JSON.stringify([2, 1]) && /must be the ref of a slide/.test(wz.falsch[0]) && /must be 1 to 3/.test(wz.falsch[1]) && /not a part/.test(wz.falsch[2] || '') && wz.exp;
  ok('Ordnen: Grafik in eine Folie setzen, lösen, Teil löschen; falsche Ziele werden gemeldet', m4, JSON.stringify([wz.nachEin, wz.nachLos, wz.nachWeg, wz.falsch, wz.expInfo]).slice(0, 400));
  const sp = wz.plan.storyline, sn = wz.storyNach.storyline;
  const m5 = sp.folien.length === 2 && sp.folien[0].stand === 'geplant' && wz.plan.offen.some((x) => /Slide 2: the statement reads like a topic/.test(x)) && sn.folien[0].stand === 'umgesetzt' && sn.folien[0].ref === n0.ref && sn.folien[1].stand === 'umgesetzt' && wz.zuordnen.storyline.folien[1].stand === 'geplant' && wz.storyNach.titelfolge.length === 2 && wz.projekt.storyline.folien === 2;
  ok('Storyline: Plan speichern, Einträge mit "story" verknüpfen, Stand und offene Punkte lesen, Zuordnung lösen', m5, m5 ? wz.plan.offen.slice(0, 2).join(' | ') : JSON.stringify([wz.plan, wz.storyNach, wz.zuordnen]).slice(0, 700));

  /* ---------------------------------------------------------------- Dialog „Storyline“ */
  const dl = await p.evaluate(async () => {
    const A = GS.App, out = {}, deutsch = (el) => [...el.querySelectorAll('h2, h3, p, label, button, th')].map((x) => x.textContent.trim()).filter((t) => /\b(und|der|die|das|Sie|für|nicht|mit|Folie|Aussage|Stand|geplant|umgesetzt|Zeile|Titel)\b/.test(t));
    out.menu = A.mehrMenu().some((x) => Array.isArray(x) && /Storyline/.test(x[0]));
    GS.KI.storyDialog(); const d = () => document.querySelector('.ki-story');
    out.zeilen = d().querySelectorAll('.ki-plan tbody tr').length; out.kern = d().querySelector('#st-k').value.slice(0, 20);
    const ta = d().querySelector('.ki-plan textarea[data-i="1"]'); ta.value = 'Das Budget reicht bis zum Start im Mai'; ta.dispatchEvent(new Event('change', { bubbles: true }));
    out.geaendert = A.p.meta.storyline.folien[1].aussage;
    d().querySelector('[data-s="zeile"]').click(); out.plus = A.p.meta.storyline.folien.length;
    d().querySelector('[data-s="weg"][data-i="2"]').click(); out.minus = A.p.meta.storyline.folien.length;
    out.titel = d().querySelectorAll('.ki-titel li').length;
    d().querySelector('[data-s="entfernen"]').click(); out.weg = !A.p.meta.storyline; A.undo(); out.zurueck = !!A.p.meta.storyline;
    A.allesSchliessen();
    GS.spracheSetzen('en', false);
    try { GS.KI.storyDialog(); out.en = deutsch(document.querySelector('.dlg')).filter((t) => !/Kundenportal|Umsatz|Budget/.test(t)); out.enTitel = document.querySelector('.dlg h2').textContent; A.allesSchliessen();
      A.waehle(A.p.grafiken[0].id); A.tab = 'grafik'; A.inspektorRendern(); out.enInsp = /Parts of the slide/.test(document.querySelector('.inspektor').textContent); out.enModul = GS.tm('folie', GS.MODULE.folie.name) + ' / ' + GS.tm('textblock', GS.MODULE.textblock.name); }
    finally { GS.spracheSetzen('de', false); }
    /* gespeichert und wieder geladen: Teile und Storyline bleiben */
    const kopie = A.normalize(JSON.parse(JSON.stringify(A.p)));
    out.bleibt = [kopie.grafiken[0].teile.length, !!kopie.meta.storyline, kopie.grafiken[0].teile[0].feld];
    return out;
  });
  const dOk = dl.menu && dl.zeilen === 2 && dl.kern === 'Das Kundenportal sta' && dl.geaendert === 'Das Budget reicht bis zum Start im Mai' && dl.plus === 3 && dl.minus === 2 && dl.titel === 2 && dl.weg && dl.zurueck && dl.en.length === 0 && dl.enTitel === 'Storyline' && dl.enInsp && /Slide with several parts \/ Text block/.test(dl.enModul) && dl.bleibt[0] === 1 && dl.bleibt[1];
  ok('Dialog „Storyline“: Plan ändern, Zeilen, entfernen und zurückholen; englische Fassung; Speichern behält Teile und Plan', dOk, JSON.stringify(dl).slice(0, 500));

  /* ---------------------------------------------------------------- Nachbesserungen: Status, Kennzahlkachel, Prüfung, Sprache, Ziehen, p&c */
  const nb = await p.evaluate(async () => {
    const A = GS.App, V = window.vizfoo, CP = GS.CP, out = {}, texte = async (g) => (await GS.resolve(g, { theme: A.T().id, projekt: A.p })).els.filter((e) => e.t === 'text').map((e) => e.text);
    const tab = { spalten: [{ k: 'name', label: 'Risiko', typ: 'text' }, { k: 'bew', label: 'Bewertung', typ: 'text' }, { k: 'st', label: 'Stand', typ: 'auswahl', opt: [['kritisch', 'blockiert'], ['warnung', 'in Klärung'], ['gut', 'erledigt']] }], zeilen: [['Schnittstelle', 'hoch', 'kritisch'], ['Testkapazität', 'mittel', 'in Klärung'], ['Datenschutz', 'lila', 'gut']] };
    const n = (await V.aufruf('vizfoo_schreiben', { modus: 'neues_projekt', titel: 'Nachbesserung', grafiken: [
      { modul: 'tabelle', titel: 'Das größte Risiko liegt in der Schnittstelle zum Bestandssystem', quelle: 'Controlling', kennzeichnung: '', felder: { statusSpalte: 'bew' }, daten: tab },
      { modul: 'tabelle', titel: 'Der Stand der Risiken ist in zwei Fällen noch nicht geklärt', quelle: 'Controlling', kennzeichnung: '', felder: { statusSpalte: 'st' }, daten: tab },
      { modul: 'kpi', titel: 'Der Pilot zeigt eine hohe Annahme des neuen Portals', quelle: 'Controlling', kennzeichnung: '', felder: { kacheln: [{ titel: 'Anmeldequote', wert: 62, einheit: '%', deltaText: 'von 400 Pilotkunden' }] } },
      { modul: 'status', titel: 'Ein Risiko ist hoch bewertet, eines ist beherrschbar', quelle: 'Controlling', kennzeichnung: '', felder: { eintraege: [{ text: 'Schnittstelle', status: 'kritisch', wort: 'hoch' }, { text: 'Datenschutz', status: 'gut' }] } },
      { modul: 'folie', titel: 'Die Folie nutzt ihre Fläche nur zu einem kleinen Teil aus', quelle: 'Controlling', kennzeichnung: '', aufteilung: '1-1-1', teile: [{ feld: 1, modul: 'textblock', titel: 'Kurz', felder: { text: 'Ein Satz.' } }, { feld: 2, modul: 'planist', titel: 'Budget', massstab: 0.5, daten: { spalten: [{ k: 'kategorie', label: 'Position', typ: 'text' }, { k: 'plan', label: 'Plan', typ: 'zahl' }, { k: 'ist', label: 'Ist', typ: 'zahl' }], zeilen: [['Budget', 1.2, 1.25]] }, felder: { dec: 2, summe: false } }] }] })).daten;
    const G = A.p.grafiken;
    out.status1 = (await texte(G[0])).filter((t) => ['hoch', 'mittel', 'lila', 'offen'].includes(t)); out.warn1 = JSON.stringify(n.grafiken[0]).includes('lila');
    out.status2 = (await texte(G[1])).filter((t) => ['blockiert', 'in Klärung', 'erledigt', 'kritisch', 'im Plan'].includes(t));
    out.kpi = (await texte(G[2])).includes('von 400 Pilotkunden');
    out.wort = (await texte(G[3])).filter((t) => ['hoch', 'im Plan', 'kritisch'].includes(t));
    /* Plan/Ist im schmalen Feld: Köpfe einzeilig, kein Text über den Rand des Feldes */
    const szF = await GS.resolve(G[4], { theme: A.T().id, projekt: A.p }), fl = GS.folienFelder(G[4], szF.inhalt), tid = G[4].teile[1].id;
    out.planist = szF.els.filter((e) => e.teil === tid && e.t === 'text').every((e) => !e.overflow && GS.bboxEl(e).x + GS.bboxEl(e).w <= fl[1].x + fl[1].w + 2);
    const pr = (await V.aufruf('vizfoo_pruefen', { ref: 5 })).daten; out.leer = JSON.stringify(pr).match(/Feld \d[^"]{0,40}(frei|füllt nur)/g) || [];
    /* Ziehen im verkleinerten Teil: die Verschiebung zählt in der Größe vor dem Verkleinern */
    A.waehle(tid); await new Promise((q) => setTimeout(q, 700));
    const ziel = [...document.querySelectorAll('.buehne [data-id]')].map((x) => x.getAttribute('data-id')).find((i) => /^lab:0$/.test(i));
    out.mass = A.teilMass(A.g());
    if (ziel) { A.sel = ziel; const nd = document.querySelector('.buehne [data-id="' + ziel + '"]'), r = nd.getBoundingClientRect(), e0 = A.player.frameEl(ziel), k = 100 / (A.player.svgPunkt(100, 0)[0] - A.player.svgPunkt(0, 0)[0]);
      const ev = (t, x, y) => new PointerEvent(t, { clientX: x, clientY: y, button: 0, bubbles: true });
      A.ziehenStart(e0, ev('pointerdown', r.left + 4, r.top + 4)); window.dispatchEvent(ev('pointermove', r.left + 4 + 40 * k, r.top + 4)); window.dispatchEvent(ev('pointerup', r.left + 4 + 40 * k, r.top + 4));
      out.zug = (A.g().anpassungen[ziel] || {}).dx; }
    /* Sprachwechsel übersetzt die Teile mit */
    const bsp = GS.neueGrafik('status', true); G[4].teile.push(Object.assign(bsp, { id: GS.uid('g'), feld: 2 }));
    const kopie = JSON.parse(JSON.stringify(A.p)); GS.I18N.projektUebersetzen(kopie, 'de', 'en'); out.en = kopie.grafiken[4].teile[2].titel.slice(0, 22);
    /* p&c: Folie mit Teilen lesen, Katalog nennt die Teile, Anweisung bleibt kurz */
    const l = CP.lesen(JSON.stringify({ grafiken: [{ modul: 'folie', titel: 'Das Budget liegt mit 1,25 Mio. Euro leicht über dem Plan', quelle: 'Controlling', kennzeichnung: '', felder: { aufteilung: '2-1' }, teile: [
      { feld: 1, modul: 'saeulen', titel: 'Verbrauch', daten: { spalten: ['Quartal', 'Verbrauch'], zeilen: [['Q1', 0.2], ['Q2', 0.3]] } }, { feld: 1, modul: 'textblock', titel: 'Einordnung', felder: { text: 'Ein Satz.' } }, { feld: 5, modul: 'kpi' }] }] }));
    const g = l.list[0].g; out.pc = [g.teile.map((t) => t.modul + '@' + t.feld).join(','), l.list[0].issues.filter((x) => x.sev === 'warnung').length, l.list[0].issues.some((x) => /Titel|Quelle/.test(x.msg))];
    out.katalog = /teile\[\]/.test(CP.signatur('folie', 'de')) && CP.beispiel('folie', 'en').teile.length === 2 && CP.modulFinden('folie') === 'folie';
    out.laenge = [CP.anweisung('de').length, CP.anweisung('en').length];
    return out;
  });
  const nbOk = JSON.stringify(nb.status1) === JSON.stringify(['hoch', 'mittel', 'lila']) && nb.warn1 && JSON.stringify(nb.status2) === JSON.stringify(['blockiert', 'in Klärung', 'erledigt']) && nb.kpi && JSON.stringify(nb.wort) === JSON.stringify(['hoch', 'im Plan']) && nb.planist;
  ok('Module: Statuswörter hoch, mittel, niedrig und eigene Beschriftungen; Zusatztext der Kachel ohne Veränderung; Plan/Ist im schmalen Feld', nbOk, JSON.stringify([nb.status1, nb.warn1, nb.status2, nb.kpi, nb.wort, nb.planist]));
  const nb2 = nb.leer.length >= 2 && nb.leer.some((x) => /frei/.test(x)) && nb.leer.some((x) => /füllt nur/.test(x)) && nb.mass === 0.5 && nb.zug >= 76 && nb.zug <= 84 && /^Two of six DORA/.test(nb.en);
  ok('Prüfung nennt freie und kaum gefüllte Felder; Ziehen im verkleinerten Teil; Sprachwechsel übersetzt Teile', nb2, JSON.stringify([nb.leer, nb.mass, nb.zug, nb.en]));
  const nb3 = nb.pc[0] === 'saeulen@0,textblock@1' && nb.pc[1] === 1 && !nb.pc[2] && nb.katalog && nb.laenge.every((x) => x < 7900);
  ok('p&c: Folie mit Teilen lesen (doppeltes Feld ausweichen, fremdes Feld melden), Katalog mit Teilen, Anweisung unter 7.900 Zeichen', nb3, JSON.stringify([nb.pc, nb.katalog, nb.laenge]));

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + ' in ' + Math.round((Date.now() - t0) / 1000) + ' s.');
  process.exit(n ? 1 : 0);
})();
