// vizfoo · Teilprüfung p&c: Übernahme von Assistentenantworten messen
// Liest jeden Fall aus tests/pc-cases/ (Antwort als .txt, Erwartung als .json) mit GS.CP.lesen, baut jede Grafik mit
// GS.resolve und vergibt Punkte: Grafiken erkannt, Modul richtig, Felder, Listen, Datenzeilen, Spalten und Werte erhalten,
// Schritte und Pläne übernommen, keine leere Darstellung, kein Überlauf. Dazu feste Prüfungen: keine Abstürze bei
// beliebigen Eingaben, Anweisung in beiden Sprachen unter 7.900 Zeichen, englische Beispiele der Wissensdatei ohne deutsche
// Texte, Dialog auf Englisch ohne deutsche Texte. Erwartungen je Fall: felder, listen, unterfelder (Pfad), spalten, zeilen,
// reihen, werte („Zeile.Spalte“), titel/untertitel/quelle (enthält), texteGenau, schritte, plan, tempo, szene, befunde, abgelehnt.
// Aufruf: node tests/teil-pc.js [--edition ORDNER] [--fall NAME] [--nur-punkte] [--json] [--min 95]
//   --nur-punkte  nur die Punktwertung (ohne feste Prüfungen), etwa für einen Vergleich mit einem älteren Stand
//   --min         Mindestpunktzahl in Prozent (Standard 95); darunter endet die Prüfung mit Fehlercode 1
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2), ARG = new Set(ARGV);
const opt = (n, d) => (ARGV.includes(n) ? ARGV[ARGV.indexOf(n) + 1] : d);
const ED = path.resolve(opt('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const MIN = +opt('--min', 95), NUR = opt('--fall', ''), FAELLE = path.join(__dirname, 'pc-cases');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden, info: info || '' }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
/* wie tools/sprache.js: Texte, die deutsch aussehen; ohne “, das auch im Englischen öffnet (deutsch ist „…“) */
const DE_RE = /[äöüßÄÖÜ„]|\b(und|oder|der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|mit|für|von|vom|zum|zur|nicht|ist|sind|wird|werden|wurde|auf|bei|nach|aus|über|unter|noch|nur|auch|als|wie|im|bis|seit|ohne|gegen|je|Quelle|Ziel|Ziele|Summe|Gesamt|Anteil|Jahr|Jahre|Monat|Monate|Woche|Wochen|Tage|Mio|Mrd|Kosten|Nutzen|Risiko|Risiken|Kunden|Prozent|Wert|Werte|Schritt|Abweichung|Vorjahr|Vormonat|Anzahl|Beispiel|Bereich|Leistung)\b/;

const faelle = fs.readdirSync(FAELLE).filter((f) => f.endsWith('.txt') && (!NUR || f.includes(NUR))).sort().map((f) => {
  const name = f.replace(/\.txt$/, '');
  return { name, text: fs.readFileSync(path.join(FAELLE, f), 'utf8'), erw: JSON.parse(fs.readFileSync(path.join(FAELLE, name + '.json'), 'utf8')) };
});

/* Texte der Modulwörterbücher (Name, Felder, Auswahl, Pläne, Spalten) ohne englische Fassung: gehören nicht zur KI-Brücke */
const FREMD = () => { const out = new Set(); GS.MODUL_ORDER.forEach((k) => { const m = GS.MODULE[k], add = (s) => { if (s && !GS.I18N.hat('en', s, k)) out.add(s); };
  add(m.name); const fw = (defs) => (defs || []).forEach((d) => { add(d.label); (d.opt || []).forEach((o) => add(o[1])); fw(d.sub); }); fw(m.felder);
  (m.plaene || []).forEach((p) => add(p[1])); ((m.daten && m.daten.spalten) || []).forEach((c) => add(c.label)); });
  return [...out].sort((a, b) => b.length - a.length); };

/* ---------------------------------------------------------------- Bewertung eines Falls */
const gleich = (a, b) => {
  if (typeof b === 'number') return typeof a === 'number' && Math.abs(a - b) < 1e-6;
  if (typeof b === 'boolean') return a === b;
  return String(a == null ? '' : a).trim() === String(b).trim();
};
const hol = (o, p) => String(p).split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
const enthaelt = (s, t) => String(s || '').toLowerCase().includes(String(t).toLowerCase());
function bewerten(f, ist) {
  const P = []; const pr = (bereich, name, bestanden, info) => P.push({ bereich, name, ok: !!bestanden, info: info || '' });
  const e = f.erw;
  if (e.fehler) { pr('erkannt', 'Fehlermeldung „' + e.fehler + '“', ist.fehlerCode === e.fehler, ist.fehlerCode ? 'Code ' + ist.fehlerCode : 'kein Fehler'); return P; }
  pr('robust', 'Antwort lesbar', !ist.fehlerCode, ist.fehlerMsg ? ist.fehlerMsg.slice(0, 90) : '');
  /* nicht erkannte Grafiken zählen mit allen erwarteten Punkten als verfehlt */
  const LEER = { modul: null, felder: {}, daten: null, schritte: [], issues: [], leer: 'nicht erkannt', fehlt: true };
  const list = ist.fehlerCode ? [] : ist.list, frei = list.map(() => true);
  pr('erkannt', 'Anzahl Grafiken ' + (e.grafiken || []).length, !ist.fehlerCode && list.length === (e.grafiken || []).length, list.length + ' erkannt');
  (e.grafiken || []).forEach((x, i) => {
    let j = list.findIndex((g, k) => frei[k] && g.modul === x.modul); if (j < 0) j = frei.indexOf(true);
    const n = 'G' + (i + 1) + ' ';
    if (j >= 0) frei[j] = false;
    const g = j >= 0 ? list[j] : LEER;
    pr('erkannt', n + 'erkannt', !g.fehlt);
    pr('modul', n + 'Modul ' + x.modul, g.modul === x.modul, g.modul);
    const sub = g.modul === x.modul;
    ['titel', 'untertitel', 'quelle'].forEach((k) => { if (x[k] === undefined) return; pr('texte', n + k, x[k] === true ? !!g[k] : enthaelt(g[k], x[k]), String(g[k] || '').slice(0, 50)); });
    Object.keys(x.texteGenau || {}).forEach((k) => pr('texte', n + k + ' genau', gleich(g[k], x.texteGenau[k]), String(g[k] || '').slice(0, 60)));
    if (x.kennzeichnung !== undefined) pr('texte', n + 'Kennzeichnung', g.kennzeichnung === x.kennzeichnung, g.kennzeichnung);
    Object.keys(x.felder || {}).forEach((k) => pr('felder', n + 'Feld ' + k, sub && gleich(g.felder[k], x.felder[k]), JSON.stringify(g.felder[k])));
    Object.keys(x.listen || {}).forEach((k) => pr('felder', n + 'Liste ' + k + ' (' + x.listen[k] + ')', sub && Array.isArray(g.felder[k]) && g.felder[k].length === x.listen[k], Array.isArray(g.felder[k]) ? g.felder[k].length + ' Einträge' : typeof g.felder[k]));
    Object.keys(x.unterfelder || {}).forEach((k) => pr('felder', n + k, sub && gleich(hol(g.felder, k), x.unterfelder[k]), JSON.stringify(hol(g.felder, k))));
    const d = g.daten || { spalten: [], zeilen: [] }, keys = (d.spalten || []).map((s) => s.k);
    (x.spalten || []).forEach((k) => pr('daten', n + 'Spalte ' + k, keys.includes(k), keys.join(',')));
    if (x.zeilen !== undefined) pr('daten', n + 'Zeilen ' + x.zeilen, (d.zeilen || []).length === x.zeilen, (d.zeilen || []).length + '');
    if (x.reihen !== undefined) { const r = (d.spalten || []).filter((s) => s.typ === 'zahl').length; pr('daten', n + 'Reihen ' + x.reihen, r === x.reihen, r + ''); }
    Object.keys(x.werte || {}).forEach((k) => { const [z, s] = [k.slice(0, k.indexOf('.')), k.slice(k.indexOf('.') + 1)], si = keys.indexOf(s); const v = si >= 0 && d.zeilen[+z] ? d.zeilen[+z][si] : undefined; pr('daten', n + 'Wert ' + k, gleich(v, x.werte[k]), JSON.stringify(v)); });
    if (x.schritte !== undefined) pr('schritte', n + 'Schritte ' + x.schritte, (g.schritte || []).length === x.schritte, (g.schritte || []).length + '');
    Object.keys(x).filter((k) => /^schritt(Titel)?\d+$/.test(k)).forEach((k) => { const i2 = +k.replace(/\D/g, ''), s = (g.schritte || [])[i2] || {}; pr('schritte', n + k, enthaelt(/Titel/.test(k) ? s.titel : s.text, x[k]), String((/Titel/.test(k) ? s.titel : s.text) || '').slice(0, 40)); });
    if (x.plan !== undefined) pr('schritte', n + 'Plan ' + x.plan, g.schrittplan === x.plan, g.schrittplan);
    if (x.tempo !== undefined) pr('schritte', n + 'Tempo ' + x.tempo, g.anim && g.anim.tempo === x.tempo, g.anim && g.anim.tempo);
    if (x.halten !== undefined) pr('schritte', n + 'Halten ' + x.halten, g.anim && g.anim.halten === x.halten, g.anim && String(g.anim.halten));
    if (x.szene) {
      const s = g.szene || { elemente: [], schritte: [], layout: {} }, by = new Map((s.elemente || []).map((el) => [el.id, el]));
      if (x.szene.elemente !== undefined) pr('szene', n + 'Elemente ' + x.szene.elemente, (s.elemente || []).length === x.szene.elemente, (s.elemente || []).length + '');
      if (x.szene.schritte !== undefined) pr('szene', n + 'Szenenschritte ' + x.szene.schritte, (s.schritte || []).length === x.szene.schritte, (s.schritte || []).length + '');
      if (x.szene.layout) pr('szene', n + 'Anordnung ' + x.szene.layout, s.layout && s.layout.art === x.szene.layout, s.layout && s.layout.art);
      Object.keys(x.szene.typen || {}).forEach((id) => pr('szene', n + 'Baustein ' + id, by.has(id) && by.get(id).typ === x.szene.typen[id], by.has(id) ? by.get(id).typ : 'fehlt'));
      Object.keys(x.szene.symbole || {}).forEach((id) => pr('szene', n + 'Symbol ' + id, by.has(id) && by.get(id).symbol === x.szene.symbole[id], by.has(id) ? String(by.get(id).symbol) : 'fehlt'));
      Object.keys(x.szene.zeige || {}).forEach((i2) => { const z = ((s.schritte || [])[+i2] || {}).zeige || []; pr('szene', n + 'Schritt ' + i2 + ' zeigt', x.szene.zeige[i2].every((id) => z.includes(id)), z.join(',')); });
    }
    pr('darstellung', n + 'baut ohne Fehler', !g.fehlt && !g.absturz, g.absturz || '');
    pr('darstellung', n + 'nicht leer', !g.fehlt && !g.leer, g.leer || '');
    pr('darstellung', n + 'ohne Überlauf', !g.fehlt && !g.ueberlauf, g.ueberlauf ? g.ueberlauf + ' Texte' : '');
  });
  if (e.abgelehnt !== undefined) pr('erkannt', 'abgelehnt ' + e.abgelehnt, ist.abgelehnt === e.abgelehnt, ist.abgelehnt + '');
  (e.befunde || []).forEach((w) => pr('bericht', 'Befund zu „' + w + '“', list.some((g) => g.issues.some((i) => enthaelt(i.msg, w))) || (ist.allg || []).some((i) => enthaelt(i.msg, w)), ''));
  return P;
}

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true });
  const p = await ctx.newPage(); p.setDefaultTimeout(30000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
  console.log('vizfoo · p&c-Übernahme: ' + faelle.length + ' Fälle, ' + DATEI);

  /* 1 Fälle lesen und bauen (Oberfläche und Grafiken auf Deutsch) */
  const roh = await p.evaluate(async (faelle) => {
    const out = [], A = GS.App;
    const LEER = /^(Keine |Mindestens |Zwei Zahlenspalten|Zeitpunkte und Linien)|nötig\.?$|^No |at least|required/i;
    for (const f of faelle) {
      const r = { name: f.name, list: [], allg: [], abgelehnt: 0 };
      try {
        const x = GS.CP.lesen(f.text, 'VP-TEST');
        r.allg = (x.allg || []).map((i) => ({ sev: i.sev, msg: i.msg })); r.abgelehnt = (x.bericht || []).length;
        for (const it of x.list) {
          const g = it.g, e = { modul: g.modul, titel: g.titel, untertitel: g.untertitel, quelle: g.quelle, kennzeichnung: g.kennzeichnung, felder: g.felder || {}, daten: g.daten, schritte: g.schritte, schrittplan: g.schrittplan, anim: g.anim, issues: (it.issues || []).map((i) => ({ sev: i.sev, msg: i.msg })) };
          if (g.modul === 'szene') { try { e.szene = GS.SZENE.pruefen(g.szene || {}).szene; } catch (x2) { e.szene = null; } }
          try {
            const sz = await GS.resolve(g, { theme: GS.STANDARD, projekt: A.p });
            e.warn = sz.warn.slice(); e.ueberlauf = sz.els.filter((el) => el.t === 'text' && el.overflow).length;
            const leer = sz.warn.find((w) => LEER.test(w)); const m = GS.MODULE[g.modul];
            e.leer = leer || (m && m.daten && !m.daten.optional && !(g.daten && g.daten.zeilen.length) ? 'keine Datenzeilen' : '') || (g.modul === 'szene' && !(e.szene && e.szene.elemente.length) ? 'Szene ohne Elemente' : '');
            const ab = sz.warn.find((w) => /Fehler beim Aufbau|Build error/.test(w)); if (ab) e.absturz = ab;
          } catch (x3) { e.absturz = x3.message; }
          r.list.push(e);
        }
      } catch (x) { r.fehlerCode = x.code || 'absturz'; r.fehlerMsg = x.message + (x.code ? '' : ' ' + String(x.stack || '').split('\n')[1]); }
      out.push(r);
    }
    return out;
  }, faelle);

  /* 2 Punkte */
  const alle = [], je = {};
  faelle.forEach((f, i) => {
    const P = bewerten(f, roh[i]); alle.push(...P);
    const n = P.filter((x) => x.ok).length;
    je[f.name] = { n, von: P.length };
    const fe = P.filter((x) => !x.ok);
    console.log((fe.length ? '  ·     ' : '  ok    ') + '  ' + f.name.padEnd(34) + String(n).padStart(3) + ' / ' + String(P.length).padEnd(3) + (fe.length ? '  ' + fe.slice(0, ARG.has('--json') ? 99 : 6).map((x) => x.name + (x.info ? ' [' + x.info + ']' : '')).join('; ') : ''));
  });
  const bereich = (b2) => { const x = alle.filter((y) => y.bereich === b2); return x.filter((y) => y.ok).length + ' / ' + x.length; };
  const nOk = alle.filter((x) => x.ok).length, punkte = Math.round(nOk / alle.length * 1000) / 10;
  const gr = roh.reduce((s, r) => s + r.list.length, 0), erwGr = faelle.reduce((s, f) => s + (f.erw.grafiken || []).length, 0);
  const warn = roh.reduce((s, r) => s + r.list.reduce((t, g) => t + g.issues.filter((i) => i.sev === 'warnung').length, 0), 0);
  const hinw = roh.reduce((s, r) => s + r.list.reduce((t, g) => t + g.issues.filter((i) => i.sev === 'hinweis').length, 0), 0);
  const leer = roh.reduce((s, r) => s + r.list.filter((g) => g.leer).length, 0), ueb = roh.reduce((s, r) => s + r.list.filter((g) => g.ueberlauf).length, 0);
  const abst = roh.filter((r) => r.fehlerCode === 'absturz').length + roh.reduce((s, r) => s + r.list.filter((g) => g.absturz).length, 0);
  console.log('\nWertung');
  console.log('  Grafiken erkannt           ' + bereich('erkannt') + '   (' + gr + ' übernommen, ' + erwGr + ' erwartet)');
  console.log('  Modul richtig              ' + bereich('modul'));
  console.log('  Felder und Listen          ' + bereich('felder'));
  console.log('  Daten (Spalten, Werte)     ' + bereich('daten'));
  console.log('  Schritte, Plan, Tempo      ' + bereich('schritte'));
  console.log('  Texte und Kennzeichnung    ' + bereich('texte'));
  console.log('  Freie Szene                ' + bereich('szene'));
  console.log('  Darstellung                ' + bereich('darstellung') + '   (' + leer + ' leer, ' + ueb + ' mit Überlauf, ' + abst + ' Abstürze)');
  console.log('  Bericht und Lesbarkeit     ' + bereich('bericht') + ', ' + bereich('robust') + '   (' + warn + ' Warnungen, ' + hinw + ' Hinweise im Übernahmebericht)');
  console.log('  Punkte                     ' + nOk + ' / ' + alle.length + ' = ' + punkte + ' %');
  if (ARG.has('--json')) fs.writeFileSync(path.join(__dirname, 'output', 'teil-pc.json'), JSON.stringify({ punkte, je, roh }, null, 1));
  if (ARG.has('--nur-punkte')) { await b.close(); return; }

  console.log('\nFeste Prüfungen');
  ok('Wertung mindestens ' + MIN + ' %', punkte >= MIN, punkte + ' %');
  ok('Kein Absturz in den Fällen', !abst, abst ? abst + ' Abstürze' : faelle.length + ' Fälle');

  /* 3 Beliebige Eingaben: abgeschnittene, verstümmelte und zufällige Texte führen nie zu einem Absturz */
  const robust = await p.evaluate((texte) => {
    let s = 11; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const zeichen = '{}[]",:\n \\“”„\'0123456789.,-abcdeäöü';
    const proben = ['', ' ', '{', '[', '"', '{}', '[]', '{"grafiken":null}', '{"grafiken":{}}', '{"grafiken":[null,1,"x",[]]}', '{"modul":{}}', '{"modul":"balken","daten":{"spalten":null,"zeilen":"x"}}', '{"modul":"kpi","felder":{"kacheln":"abc"}}', '{"modul":"szene","szene":{"elemente":"x"}}', '{"modul":"szene","szene":{"elemente":[null,1,{"typ":{}}],"schritte":[1,null]}}', '[[[[[[[[]]]]]]]]', 'null', '1e999', '{"modul":"balken","daten":[[],[1],[null,null]]}', '{"modul":"balken","daten":{"labels":[1],"values":null}}', '{"modul":"linie","daten":{"a":[1,2],"b":3}}', '{"modul":"status","felder":{"eintraege":[{"status":{}},{"text":[1,2]}]}}'];
    texte.forEach((t) => { for (let k = 0; k < 6; k++) proben.push(t.slice(0, Math.floor(rnd() * t.length))); for (let k = 0; k < 4; k++) { const a = t.split(''); for (let m = 0; m < 12; m++) a[Math.floor(rnd() * a.length)] = zeichen[Math.floor(rnd() * zeichen.length)]; proben.push(a.join('')); } });
    for (let k = 0; k < 40; k++) { let x = ''; for (let m = 0; m < 200; m++) x += zeichen[Math.floor(rnd() * zeichen.length)]; proben.push(x); }
    const fehler = [];
    for (const t of proben) { try { const r = GS.CP.lesen(t, 'VP-TEST'); if (!r || !Array.isArray(r.list)) fehler.push('kein Ergebnis'); r.list.forEach((it) => { if (!it.g || !GS.MODULE[it.g.modul]) fehler.push('ungültige Grafik'); }); } catch (e) { if (!e.code) fehler.push(e.message + ' bei ' + JSON.stringify(t.slice(0, 60))); } }
    return { n: proben.length, fehler };
  }, faelle.map((f) => f.text));
  ok('Beliebige Eingaben ohne Absturz', !robust.fehler.length, robust.fehler.length ? robust.fehler.slice(0, 3).join(' | ') : robust.n + ' Proben');

  /* 3b Beispiele aller Module, wie der Assistent sie liefern würde: Felder, Daten und Szenen bleiben unverändert, ohne Korrekturen.
     Ausnahme: Symbole, die diese Edition nicht kennt, werden auf einen bekannten Begriff gelesen. */
  const bsp = await p.evaluate(() => {
    const abw = [], ohneOpt = (x) => JSON.parse(JSON.stringify(x == null ? null : x, (k, v) => (k === 'opt' ? undefined : v)));
    /* Symbole, die im Beispiel unbekannt sind, in beiden Fassungen aus dem Vergleich nehmen */
    const symFrei = (defs, x, y) => { if (x == null || typeof x !== 'object' || y == null || typeof y !== 'object') return [x, y]; const o = Object.assign({}, x), q = Object.assign({}, y);
      (defs || []).forEach((d) => { if (d.typ === 'symbol' && o[d.k] && !GS.iconBekannt(String(o[d.k]))) { delete o[d.k]; delete q[d.k]; } if (d.typ === 'liste' && Array.isArray(o[d.k]) && Array.isArray(q[d.k])) { const p2 = o[d.k].map((it, i) => symFrei(d.sub, it, q[d.k][i])); o[d.k] = p2.map((z) => z[0]); q[d.k] = p2.map((z) => z[1]); } });
      return [o, q]; };
    let n = 0;
    for (const lang of ['de', 'en']) {
      GS.inhaltFest(lang);
      try {
        for (const k of GS.MODUL_ORDER) {
          if (k === 'lagebild') continue;
          const b = GS.CP.beispiel(k, lang), m = GS.MODULE[k]; n++;
          let r; try { r = GS.CP.grafikLesen(JSON.parse(JSON.stringify(b)), 0, { format: lang, sprache: lang }); } catch (e) { abw.push(lang + '/' + k + ': ' + e.message); continue; }
          if (!r || !r.g) { abw.push(lang + '/' + k + ': nicht übernommen'); continue; }
          const g = r.g, [bf, gf] = symFrei(m.felder, b.felder || {}, g.felder);
          Object.keys(bf).forEach((f) => { if (JSON.stringify(ohneOpt(bf[f])) !== JSON.stringify(ohneOpt(gf[f]))) abw.push(lang + '/' + k + ' Feld ' + f); });
          if (b.daten) { const a = (d) => JSON.stringify({ s: d.spalten.map((x) => [x.k, x.label, x.typ || 'text']), z: d.zeilen }); if (a(b.daten) !== a(g.daten)) abw.push(lang + '/' + k + ' Daten'); }
          if (b.szene && JSON.stringify(GS.SZENE.pruefen(b.szene).szene) !== JSON.stringify(GS.SZENE.pruefen(g.szene).szene)) abw.push(lang + '/' + k + ' Szene');
          r.issues.filter((i) => (i.sev !== 'hinweis' || ['name', 'ignoriert', 'wert', 'form'].includes(i.art)) && !/Symbol|Icon/.test(i.msg)).forEach((i) => abw.push(lang + '/' + k + ': ' + i.msg));
        }
      } finally { GS.inhaltFest(null); }
    }
    return { n, abw };
  });
  ok('Beispiele aller Module bleiben bei der Übernahme unverändert', !bsp.abw.length, bsp.abw.length ? bsp.abw.length + ': ' + bsp.abw.slice(0, 5).join(' | ') : bsp.n + ' Beispiele (Deutsch und Englisch) ohne Korrektur');

  /* 4 Anweisung, Wissensdatei und Aufträge in beiden Sprachen */
  const fremdListe = await p.evaluate(FREMD);
  const texte = await p.evaluate(([DE, FR]) => {
    const re = new RegExp(DE.src, DE.fl), out = {}, CP = GS.CP;
    /* zitierte Angaben aus der Antwort und Modulnamen ohne englische Fassung (Modulwörterbücher) zählen nicht */
    const namen = FR;
    const ohne = (z) => (/^\d+\. (\{"ref"|[a-z0-9]+: )/.test(z) ? '' : namen.reduce((x, n) => x.split(n).join(''), String(z).replace(/“[^”]*”/g, '')));
    const r = CP.lesen('```json\n{"grafiken":[{"modul":"balken","titel":"Test","felder":{"Einheit":"%","foo":1},"daten":[{"a":"x","b":"1,5"}]},{"modul":"gibtsnicht"}]}\n```', 'VP-TEST');
    ['de', 'en'].forEach((l) => {
      GS.inhaltFest(l);
      try {
        const an = CP.anweisung(), wi = CP.wissensdatei(), rep = CP.reparaturAuftrag(r);
        const auf = CP.AUFTRAEGE.map((a) => CP.auftragText(a, {}, 'VP-TEST'));
        out[l] = { an: an.length, wi: wi.length, rep: rep.length, anDe: l === 'en' ? an.split('\n').filter((z) => re.test(z) && !/„|“/.test(z)).slice(0, 4) : [], repDe: l === 'en' ? rep.split('\n').filter((z) => re.test(ohne(z))).slice(0, 4) : [], aufDe: l === 'en' ? auf.map((t, i) => t.split('\n').filter((z) => re.test(ohne(z)) && !/\{|\[/.test(z)).slice(0, 2).map((z) => CP.AUFTRAEGE[i].id + ': ' + z)).flat().slice(0, 4) : [] };
      } finally { GS.inhaltFest(null); }
    });
    return out;
  }, [{ src: DE_RE.source, fl: DE_RE.flags }, fremdListe]);
  ok('Anweisung Deutsch unter 7.900 Zeichen', texte.de.an < 7900, texte.de.an + ' Zeichen');
  ok('Anweisung Englisch unter 7.900 Zeichen', texte.en.an < 7900, texte.en.an + ' Zeichen');
  ok('Anweisung Englisch ohne deutsche Sätze', !texte.en.anDe.length, texte.en.anDe.join(' | '));
  ok('Reparaturauftrag in beiden Sprachen', texte.de.rep > 200 && texte.en.rep > 200 && !texte.en.repDe.length, texte.de.rep + ' und ' + texte.en.rep + ' Zeichen' + (texte.en.repDe.length ? ' | ' + texte.en.repDe.join(' | ') : ''));
  ok('Aufträge auf Englisch ohne deutsche Sätze', !texte.en.aufDe.length, texte.en.aufDe.join(' | '));
  /* 4b Auftrag „Storyline“: Antwort mit Kennungen (ref) bestehender Grafiken ordnet um und übernimmt nur Texte; Modul, Felder und Daten
     bleiben; eine neue Grafik ohne ref erscheint vollständig an ihrer Stelle; ein Rückgängig-Schritt */
  const sto = await p.evaluate(() => {
    const A = GS.App, CP = GS.CP, f = [], vor = JSON.stringify(A.p), stapel = A.undoS.length, alt = A.p.grafiken.map((g) => g.id);
    const gs = A.p.grafiken.slice(0, 3), a = CP.AUFTRAEGE.find((x) => x.id === 'storyline');
    const txt = CP.auftragText(a, { ziel: 'Test', zielgruppe: 'Vorstand' }, 'GS-STORY');
    if (!gs.every((g) => txt.includes('"ref":"' + g.id + '"'))) f.push('Auftrag ohne Kennungen');
    const sig = (g) => JSON.stringify([g.modul, g.felder, g.daten, g.szene || null]), daten0 = gs.map(sig);
    const antwort = '```json\n' + JSON.stringify({ format: GS.FORMAT, auftrag: 'GS-STORY', grafiken: [
      { ref: gs[2].id, titel: 'Die dritte Grafik zeigt jetzt die Ausgangslage', untertitel: 'Neu 3', schritte: [{ titel: 'S1', text: 'Text 1' }] },
      { modul: 'balken', titel: 'Eine neue Grafik ergänzt die fehlende Begründung', quelle: 'Test', daten: [{ Bereich: 'A', Wert: 3 }, { Bereich: 'B', Wert: 5 }] },
      { ref: gs[0].id, title: 'Die erste Grafik folgt als Komplikation an dritter Stelle', felder: { foo: 1 }, daten: [[1, 2]] },
      { ref: gs[1].id, titel: 'Die zweite Grafik schließt mit der Antwort ab' }] }) + '\n```';
    const r = CP.lesen(antwort, 'GS-STORY');
    if (r.list.length !== 4 || r.list.filter((it) => it.bezug).length !== 3) f.push('gelesen: ' + r.list.length + ', davon ' + r.list.filter((it) => it.bezug).length + ' mit Kennung');
    if (!r.list[2].issues.some((i) => /Felder und Daten bleiben/.test(i.msg))) f.push('kein Hinweis zu Felder und Daten');
    CP.uebernehmen(r, 'storyline', null, r.list.map(() => true));
    const n = A.p.grafiken;
    if (n.length !== alt.length + 1) f.push(n.length + ' statt ' + (alt.length + 1) + ' Grafiken');
    if (n[0].id !== gs[2].id || alt.includes(n[1].id) || n[1].modul !== 'balken' || n[2].id !== gs[0].id || n[3].id !== gs[1].id || n.slice(4).map((g) => g.id).join() !== alt.slice(3).join()) f.push('Reihenfolge ' + n.slice(0, 5).map((g) => g.modul).join());
    if (n[0].titel !== 'Die dritte Grafik zeigt jetzt die Ausgangslage' || n[0].untertitel !== 'Neu 3' || (n[0].schritte[0] || {}).text !== 'Text 1') f.push('Texte nicht übernommen');
    if (n[2].titel !== 'Die erste Grafik folgt als Komplikation an dritter Stelle' || n[3].titel !== 'Die zweite Grafik schließt mit der Antwort ab') f.push('Titel nicht übernommen');
    [[n[2], 0], [n[3], 1], [n[0], 2]].forEach(([g, i]) => { if (sig(g) !== daten0[i]) f.push('Modul, Felder oder Daten verändert: ' + g.modul); });
    if (!(n[1].daten && n[1].daten.zeilen.length === 2)) f.push('neue Grafik ohne Daten');
    if (A.undoS.length !== stapel + 1) f.push((A.undoS.length - stapel) + ' Rückgängig-Schritte statt 1');
    A.undo(); if (JSON.stringify(A.p) !== vor) f.push('Rückgängig stellt nicht wieder her');
    return f;
  });
  const stoEn = await p.evaluate(async ([DE, FR]) => {
    const re = new RegExp(DE.src, DE.fl), A = GS.App, CP = GS.CP, out = [], vorher = GS.sprache;
    const ohne = (z) => FR.reduce((x, n) => x.split(n).join(''), String(z).replace(/“[^”]*”/g, ''));
    GS.spracheSetzen('en', false);
    try {
      const g = A.p.grafiken[0], r = CP.lesen('```json\n' + JSON.stringify({ grafiken: [{ ref: g.id, modul: 'gibtsnicht', titel: 'Kurz', quelle: 'X', schritte: ['Eins'] }, { ref: g.id, titel: 'Doppelt' }] }) + '\n```');
      if (!r.allg.length || !r.list[0].issues.length) out.push('Hinweise fehlen');
      const box = document.createElement('div'); box.innerHTML = await CP.berichtHtml(r);
      if (!box.querySelector('[data-u="storyline"]')) out.push('Knopf „Texte und Reihenfolge übernehmen“ fehlt');
      box.querySelectorAll('svg, [data-inhalt]').forEach((x) => x.remove());
      const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(); if (t && re.test(ohne(t))) out.push(t.slice(0, 90)); }
      box.querySelectorAll('[title]').forEach((x) => { const t = x.getAttribute('title'); if (re.test(ohne(t))) out.push(t.slice(0, 90)); });
    } finally { GS.spracheSetzen(vorher, false); }
    return out;
  }, [{ src: DE_RE.source, fl: DE_RE.flags }, fremdListe]);
  sto.push(...stoEn.map((x) => 'Englisch: ' + x));
  ok('Storyline: Texte und Reihenfolge zu bestehenden Grafiken', !sto.length, sto.join(' | ') || 'Kennungen im Auftrag, drei Grafiken umgeordnet, Daten unverändert, neue Grafik an ihrer Stelle, ein Rückgängig-Schritt');
  ok('Wissensdatei in beiden Sprachen', texte.de.wi > 20000 && texte.en.wi > 20000, Math.round(texte.de.wi / 1024) + ' und ' + Math.round(texte.en.wi / 1024) + ' KB');
  /* englische Beispiele der Wissensdatei: Texte (auch Vorgaben und Bezeichnungen von Auswahlwerten) ohne deutsche Reste;
     Eigennamen wie Städte stehen in ERLAUBT */
  const bspDe = await p.evaluate(([DE, ERLAUBT]) => {
    const re = new RegExp(DE.src, DE.fl), out = [];
    GS.inhaltFest('en');
    try {
      GS.MODUL_ORDER.forEach((k) => {
        const b2 = GS.CP.beispiel(k, 'en'), t = GS.I18N.liste(k, b2);
        ((b2.daten && b2.daten.spalten) || []).forEach((s) => (s.opt || []).forEach((o) => { if (typeof o[1] === 'string') t.push(o[1]); }));
        t.filter((x) => !ERLAUBT.includes(x) && re.test(x)).slice(0, 2).forEach((x) => out.push(k + ': ' + String(x).replace(/\n/g, ' / ').slice(0, 50)));
      });
    } finally { GS.inhaltFest(null); }
    return out;
  }, [{ src: DE_RE.source, fl: DE_RE.flags }, ['Münster', 'Türkiye', 'Baden-Württemberg']]);
  ok('Englische Beispiele der Wissensdatei ohne deutsche Texte', !bspDe.length, bspDe.length ? bspDe.length + ': ' + bspDe.slice(0, 6).join(' | ') : 'Texte, Vorgaben und Auswahlbezeichnungen aller Module');

  /* 5 Dialog: Englisch ohne deutsche Texte, Auswahl je Grafik, Übernahme, Fehlerzustand mit Reparaturauftrag */
  const fallText = (n) => (faelle.find((f) => f.name.startsWith(n)) || {}).text || '';
  const dlg = await p.evaluate(async ([DE, FR, gut, kein, offen]) => {
    const re = new RegExp(DE.src, DE.fl), A = GS.App, f = [], de = [];
    const warte = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 8000)) { if (fn()) return true; await new Promise((r) => setTimeout(r, 40)); } return false; };
    /* Modulnamen ohne englische Fassung gehören zu den Modulwörterbüchern, nicht zum Dialog */
    const fremd = FR, ohne = (z) => fremd.reduce((x, n) => x.split(n).join(''), String(z).replace(/“[^”]*”/g, ''));
    const scan = (name) => {
      const box = document.querySelector('.dlg'); if (!box) { f.push(name + ': Dialog fehlt'); return; }
      /* Kopf des Dialogs (Schließen) gehört zu A.dialog in 21-app.js */
      const raus = (n) => n.closest && n.closest('svg, textarea.code, .cp-vorschau, [data-inhalt], [data-zu]');
      const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { const el = n.parentElement; if (!el || raus(el)) continue; const s = n.textContent.trim(); if (s && re.test(ohne(s))) de.push(name + ': ' + s.slice(0, 100)); }
      box.querySelectorAll('[title],[aria-label],[placeholder]').forEach((el) => { if (raus(el)) return; ['title', 'aria-label', 'placeholder'].forEach((a) => { const s = el.getAttribute(a); if (s && re.test(ohne(s))) de.push(name + ' @' + a + ': ' + s.slice(0, 100)); }); });
    };
    const zu = () => document.querySelectorAll('.dlg-hg').forEach((x) => x.remove());
    const vorher = GS.sprache, inhaltVorher = GS.inhalt;
    GS.spracheSetzen('en', false); GS.inhaltFest('en');
    try {
      GS.CP.zustand.text = ''; GS.CP.zustand.reiter = 'auftrag';
      GS.Copilot.oeffnen(); scan('Brief');
      document.querySelector('.cp [data-r=einrichten]').click(); scan('Setup');
      document.querySelector('.cp [data-r=antwort]').click(); scan('Import');
      const ta = document.querySelector('#cp-antwort'); ta.value = gut; ta.dispatchEvent(new Event('input'));
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }));
      if (!(await warte(() => document.querySelectorAll('.cp-karte').length >= 2))) f.push('Strg+Eingabe prüft nicht oder keine Karten');
      scan('Result');
      const karten = [...document.querySelectorAll('.cp-karte')], boxen = karten.map((k) => k.querySelector('input[type=checkbox]'));
      if (boxen.some((x) => !x || !x.checked)) f.push('nicht alle Grafiken vorausgewählt');
      if (karten.some((k) => !k.querySelector('.cp-zuordnung'))) f.push('Zusammenfassung der Zuordnung fehlt');
      boxen[0].click(); await new Promise((r) => setTimeout(r, 30));
      const neu = document.querySelector('[data-u="neu"]'); if (!neu || !/\b1\b/.test(neu.textContent)) f.push('Knopf nennt die Auswahl nicht: ' + (neu && neu.textContent));
      const n0 = A.p.grafiken.length; neu.click(); await new Promise((r) => setTimeout(r, 60));
      if (A.p.grafiken.length !== n0 + 1) f.push((A.p.grafiken.length - n0) + ' statt 1 Grafik übernommen');
      else A.undo();
      zu();
      GS.Copilot.oeffnen(); document.querySelector('.cp [data-r=antwort]').click();
      for (const [t, code] of [[kein, 'kein'], [offen, 'offen'], ['{"grafiken": [ { modul balken titel x } ] }', 'fehler']]) {
        const ta2 = document.querySelector('#cp-antwort'); ta2.value = t; ta2.dispatchEvent(new Event('input'));
        document.querySelector('[data-x="pruefen"]').click(); await warte(() => document.querySelector('.cp-bericht .befund'));
        scan('Error ' + code);
        const rep = document.querySelector('.cp-bericht [data-x="reparatur"]'); if (!rep) f.push('Fehler ' + code + ': Reparaturauftrag fehlt');
        else if (rep.getAttribute('data-auftrag') !== ({ kein: 'reparieren', offen: 'fortsetzen', fehler: 'reparieren' })[code]) f.push('Fehler ' + code + ': falscher Auftrag ' + rep.getAttribute('data-auftrag'));
      }
      zu();
      if (GS.CP.zustand.text.indexOf('balken') < 0) f.push('Dialog merkt sich die Antwort nicht');
    } catch (e) { f.push(e.message); }
    finally { zu(); GS.spracheSetzen(vorher, false); GS.inhaltFest(null); void inhaltVorher; GS.CP.zustand.text = ''; }
    return { f, de };
  }, [{ src: DE_RE.source, fl: DE_RE.flags }, fremdListe, fallText('20-'), fallText('35-'), '```json\n{"format": "vizfoo", "grafiken": [ { "modul": "kpi", "titel": "Das SOC erk']);
  ok('Dialog: Auswahl, Übernahme, Fehlerzustände', !dlg.f.length, dlg.f.slice(0, 4).join(' | ') || 'Strg+Eingabe, Vorauswahl, eine von zwei Grafiken übernommen, drei Fehlerarten mit Auftrag');
  ok('Dialog auf Englisch ohne deutsche Texte', !dlg.de.length, dlg.de.length ? dlg.de.length + ': ' + dlg.de.slice(0, 6).join(' | ') : 'drei Reiter, Ergebnis, Fehlerzustände');
  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log('\n' + (n ? n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : 'Alle ' + erg.length + ' Prüfungen bestanden') + '; Wertung ' + punkte + ' %');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
