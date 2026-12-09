// vizfoo · Teilprüfung m1: Module der Dateien 10-m-daten, 10b-m-verlaeufe, 10c-m-anteile, 10d-m-einblicke, 10j-m-maerkte, 10k-m-zeitraffer, 10l-m-karten, 10m-m-zeit auf Englisch und Deutsch
// Prüft: Zahlenhilfen (D.zahl, D.zahlIn, D.pz) je Sprache, Währungen im Englischen vorangestellt (EUR 18.6m) in Text und Zählwert,
// alle Module in allen Plänen auf Englisch ohne fehlende Übersetzungen, ohne deutsch aussehende Texte und ohne Überlauf,
// Hin- und Rückweg der Beispieltexte (de → en → de), Bilanz mit englischen Arten, Datumsformat im Kalender, Warnungen in der
// Sprache der Oberfläche, Zielbeschriftung des Tachos in der Zelle des Instruments, Prozentpunkte bei Differenzen von Prozentwerten,
// Kreispackung ohne verdeckte Kreise, Zeiteinheit in Burn-down und kumuliertem Fluss.
// Aufruf: node tests/teil-m1.js [--edition ORDNER]   (vorher: python3 build.py)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ARGV = process.argv.slice(2);
const ED = path.resolve(ARGV.includes('--edition') ? ARGV[ARGV.indexOf('--edition') + 1] : path.join(__dirname, '..', '..', 'editions', 'neutral'));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const DATEI = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const erg = []; const ok = (name, bestanden, info) => { erg.push({ name, ok: !!bestanden }); console.log((bestanden ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
/* Module dieser Dateien, aus den Quellen gelesen */
const KEYS = [];
['10-m-daten.js', '10b-m-verlaeufe.js', '10c-m-anteile.js', '10d-m-einblicke.js', '10j-m-maerkte.js', '10k-m-zeitraffer.js', '10l-m-karten.js', '10m-m-zeit.js'].forEach((f) => { const t = fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'); const re = /GS\.modul\(\{\s*key:\s*'([a-z0-9_]+)'/g; let m; while ((m = re.exec(t))) KEYS.push(m[1]); });
/* wie tools/sprache.js; Eigennamen mit Umlaut (Münster) sind zulässig */
const DE_RE = /[äöüßÄÖÜ„]|\b(und|oder|der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|mit|für|von|vom|zum|zur|nicht|ist|sind|wird|werden|wurde|auf|bei|nach|aus|über|unter|noch|nur|auch|als|wie|im|bis|seit|ohne|gegen|je|Quelle|Ziel|Ziele|Summe|Gesamt|Anteil|Jahr|Jahre|Monat|Monate|Woche|Wochen|Tage|Mio|Mrd|Kosten|Nutzen|Risiko|Risiken|Kunden|Prozent|Wert|Werte|Schritt|Abweichung|Vorjahr|Vormonat|Anzahl|Beispiel|Bereich|Leistung)\b/;
const ERLAUBT = ['Münster', 'Baden-Württemberg'];

(async () => {
  const b = require('./browser-de')(await chromium.launch());
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, offline: true })).newPage(); p.setDefaultTimeout(30000);
  const fehler = []; p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  console.log('Teilprüfung m1: ' + KEYS.length + ' Module, ' + DATEI);
  await p.goto('file://' + DATEI); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });

  // 1 Zahlenhilfen je Inhaltssprache
  const z = await p.evaluate(() => {
    const D = GS.D, B = new GS.B({ g: { modul: 'flaeche', felder: {} }, T: GS.theme(), W: 1920, H: 1080, root: { warn: [] } });
    const lauf = (l) => { GS.inhaltFest(l); const zi = D.zahlIn(B, 'Summe {v}', 32.8, 1, 'Tsd.'), zw = D.zahlIn(B, '{v} am {x}', 12, 0, '', false, { x: 'W12' });
      return { pz: D.pz(12.5, 1), pzs: D.pz(3, 0, true), suf: D.zahl(3, 0, '%').suffix, sufh: D.zahl(3, 0, 'h').suffix, zi: zi.text + '|' + GS.zahlText({ zahl: zi.zahl }, 32.8), zw: zw.text + '|' + GS.zahlText({ zahl: zw.zahl }, 12) }; };
    const r = { de: lauf('de'), en: lauf('en') }; GS.inhaltFest(null); return r;
  });
  ok('Zahlenhilfen auf Deutsch', z.de.pz === '12,5 %' && z.de.pzs === '+3 %' && z.de.suf === ' %' && z.de.sufh === ' h' && z.de.zi === 'Summe 32,8 Tsd.|Summe 32,8 Tsd.' && z.de.zw === '12 am W12|12 am W12', JSON.stringify(z.de));
  ok('Zahlenhilfen auf Englisch', z.en.pz === '12.5%' && z.en.pzs === '+3%' && z.en.suf === '%' && z.en.sufh === ' h' && /^Total 32\.8 Tsd\.\|Total 32\.8 Tsd\.$/.test(z.en.zi), JSON.stringify(z.en));
  // 1b Währungen: im Englischen vor der Zahl, Zählwert und Text gleich
  const zw = await p.evaluate(() => {
    const D = GS.D, B = new GS.B({ g: { modul: 'flaeche', felder: {} }, T: GS.theme(), W: 1920, H: 1080, root: { warn: [] } });
    const lauf = (l, ein) => { GS.inhaltFest(l); const z = D.zahl(-4.2, 1, ein, true), t = D.ztext(-4.2, 1, ein, true), zi = D.zahlIn(B, 'Summe {v}', 9.4, 1, ein);
      return t + '|' + GS.zahlText({ zahl: z }, -4.2) + '|' + zi.text + '|' + GS.zahlText({ zahl: zi.zahl }, 9.4); };
    const r = { en: lauf('en', 'EUR m'), enk: lauf('en', 'k'), de: lauf('de', 'Mio. Euro') }; GS.inhaltFest(null); return r;
  });
  ok('Währung im Englischen vorangestellt, Zählwert gleich Text', zw.en.replace(/\u00A0/g, ' ') === '−EUR 4.2m|−EUR 4.2m|Total EUR 9.4m|Total EUR 9.4m' && zw.enk === '−4.2k|−4.2k|Total 9.4k|Total 9.4k' && zw.de === '−4,2 Mio. Euro|−4,2 Mio. Euro|Summe 9,4 Mio. Euro|Summe 9,4 Mio. Euro', JSON.stringify(zw));

  // 2 alle Module in allen Plänen auf Englisch
  const en = await p.evaluate(async ([KEYS, DE, ERLAUBT]) => {
    const re = new RegExp(DE.src, DE.fl), deutsch = (s) => typeof s === 'string' && re.test(ERLAUBT.reduce((a, w) => a.split(w).join(''), s));
    GS.spracheSetzen('en', false); GS.inhaltFest('en'); GS.I18N._bsp = {};
    const out = { fehlend: [], deutsch: [], ov: [], warn: [], rand: [], n: 0 };
    for (const k of KEYS) {
      const m = GS.MODULE[k]; GS.I18N.fehlend.clear();
      GS.tm(k, m.name); GS.tm(k, m.kurz);
      const fw = (defs) => (defs || []).forEach((d) => { [d.label, d.hilfe, d.ph].forEach((s) => s && GS.tm(k, s)); (d.opt || []).forEach((o) => o[1] && GS.tm(k, o[1])); if (d.sub) fw(d.sub); });
      fw(m.felder); m.plaene.forEach((x) => GS.tm(k, x[1])); ((m.daten && m.daten.spalten) || []).forEach((s) => s.label && GS.tm(k, s.label));
      for (const plan of m.plaene.map((x) => x[0])) {
        const g = GS.neueGrafik(k, true); g.schrittplan = plan; const sz = await GS.resolve(g, { projekt: GS.App.p }); out.n++;
        sz.warn.forEach((w) => out.warn.push(k + '/' + plan + ': ' + w));
        sz.els.forEach((e) => {
          if (e.t === 'text' && e.overflow) out.ov.push(k + '/' + plan + ': ' + e.id);
          if (e.t === 'text' && e.id !== 'quelle' && deutsch(e.text)) out.deutsch.push(k + '/' + plan + ': ' + e.text);
          if (e.tip && deutsch(JSON.stringify(e.tip))) out.deutsch.push(k + '/' + plan + ' [Tooltip]: ' + JSON.stringify(e.tip).slice(0, 120));
          if (e.t === 'text' && e.text) { const bb = GS.bboxEl(e); if (bb.x < -1 || bb.x + bb.w > sz.W + 1) out.rand.push(k + '/' + plan + ': ' + e.id); }
        });
        sz.steps.forEach((s) => { if (deutsch(s.titel) || deutsch(s.text)) out.deutsch.push(k + '/' + plan + ' [Schritt]: ' + s.titel); });
        (sz.legende || []).forEach((l) => { if (l && deutsch(l.name)) out.deutsch.push(k + '/' + plan + ' [Legende]: ' + l.name); });
      }
      GS.I18N.fehlendListe('en').filter((x) => x.key === k || x.key === '').forEach((x) => { if (!out.fehlend.includes(k + ': ' + x.s)) out.fehlend.push(k + ': ' + x.s); });
    }
    GS.spracheSetzen('de', false); GS.inhaltFest(null);
    return out;
  }, [KEYS, { src: DE_RE.source, fl: DE_RE.flags }, ERLAUBT]);
  ok('Englisch: keine fehlenden Übersetzungen', !en.fehlend.length, en.fehlend.slice(0, 5).join(' | ') || en.n + ' Modul/Plan-Kombinationen');
  ok('Englisch: keine deutsch aussehenden Texte (Tooltips, Schritte, Legenden)', !en.deutsch.length, en.deutsch.slice(0, 5).join(' | '));
  ok('Englisch: kein Textüberlauf', !en.ov.length, en.ov.slice(0, 5).join(' | '));
  ok('Englisch: keine Warnungen im Beispiel', !en.warn.length, en.warn.slice(0, 5).join(' | '));
  ok('Englisch: Texte innerhalb der Fläche', !en.rand.length, en.rand.slice(0, 5).join(' | '));

  // 3 Hin- und Rückweg der Beispieltexte, Kennungen und Zahlen bleiben
  const rt = await p.evaluate(([KEYS]) => {
    const out = [];
    KEYS.forEach((k) => {
      GS.inhaltFest('de'); const g0 = GS.neueGrafik(k, true); GS.inhaltFest(null);
      const g1 = GS.clone(g0); GS.I18N.grafikUebersetzen(g1, 'de', 'en'); const en = GS.I18N.liste(k, g1); GS.I18N.grafikUebersetzen(g1, 'en', 'de');
      const a = JSON.stringify(GS.I18N.liste(k, g0)), c = JSON.stringify(GS.I18N.liste(k, g1));
      if (a !== c) out.push(k + ': Rückweg weicht ab');
      if (JSON.stringify(en) === a) out.push(k + ': keine Übersetzung');
      if (JSON.stringify(g0.daten && g0.daten.zeilen.map((z) => z.filter((v) => typeof v === 'number'))) !== JSON.stringify(g1.daten && g1.daten.zeilen.map((z) => z.filter((v) => typeof v === 'number')))) out.push(k + ': Zahlen verändert');
    });
    return out;
  }, [KEYS]);
  ok('Beispieltexte de → en → de unverändert', !rt.length, rt.slice(0, 5).join(' | ') || KEYS.length + ' Module');

  // 4 Einzelfälle
  const ef = await p.evaluate(async () => {
    const r = {};
    /* Bilanz: englische und deutsche Arten werden erkannt, Aktiva/Assets an der Seite */
    GS.inhaltFest('en'); let g = GS.neueGrafik('bilanz', true); let sz = await GS.resolve(g, { projekt: GS.App.p });
    r.bilanzEn = (sz.legende || []).map((l) => l.name).join(',');
    r.bilanzSeiten = sz.els.filter((e) => /^kopf:0:/.test(e.id)).map((e) => e.text).join(',');
    GS.inhaltFest('de'); g = GS.neueGrafik('bilanz', true); g.daten.zeilen.forEach((z) => { z[2] = { lang: 'langfristig', kurz: 'kurzfristig', eigen: 'Eigenkapital' }[z[2]]; });
    sz = await GS.resolve(g, { projekt: GS.App.p }); r.bilanzDe = (sz.legende || []).map((l) => l.name).join(',');
    /* Kalender: Datum im Tooltip je Sprache */
    GS.inhaltFest('en'); sz = await GS.resolve(GS.neueGrafik('kalender', true), { projekt: GS.App.p }); const tEn = sz.els.find((e) => e.id === 'd:2026-04-01');
    GS.inhaltFest('de'); sz = await GS.resolve(GS.neueGrafik('kalender', true), { projekt: GS.App.p }); const tDe = sz.els.find((e) => e.id === 'd:2026-04-01');
    r.datum = (tEn && tEn.tip.titel) + '|' + (tDe && tDe.tip.titel);
    /* Warnung in der Sprache der Oberfläche, unabhängig von der Inhaltssprache */
    GS.inhaltFest('de'); GS.spracheSetzen('en', false); g = GS.neueGrafik('balken', true); g.felder.hebe = 'Gibt es nicht'; sz = await GS.resolve(g, { projekt: GS.App.p });
    r.warnEn = sz.warn.join(' | '); GS.spracheSetzen('de', false); sz = await GS.resolve(g, { projekt: GS.App.p }); r.warnDe = sz.warn.join(' | ');
    /* Spanne: Einzahl und Mehrzahl im Fazit */
    g = GS.neueGrafik('spanne', true); g.daten.zeilen.forEach((z, i) => { if (z[4] !== '') z[4] = i === 9 ? 999 : z[2]; }); sz = await GS.resolve(g, { projekt: GS.App.p });
    r.fazit1 = (sz.els.find((e) => e.id === 'fazit') || {}).text;
    /* Tacho: lange Zielbeschriftung bleibt in der Fläche */
    GS.inhaltFest('en'); g = GS.neueGrafik('tacho', true); g.felder.anzeigen[2].einheit = 'EUR thousand'; g.felder.anzeigen[2].ziel = 99; sz = await GS.resolve(g, { projekt: GS.App.p });
    const zt = sz.els.find((e) => e.id === 'ziel:2:t'), bb = zt && GS.bboxEl(zt); r.tacho = bb ? Math.round(bb.x + bb.w) + '/' + sz.W : 'fehlt';
    /* Tacho im Beispiel: jede Zielbeschriftung in ihrer Zelle, ganze Ziele ohne Nachkommastelle */
    for (const l of ['en', 'de']) { GS.inhaltFest(l); g = GS.neueGrafik('tacho', true); sz = await GS.resolve(g, { projekt: GS.App.p }); const n = g.felder.anzeigen.length;
      const zs = sz.els.filter((e) => /^ziel:\d+:t$/.test(e.id)), bx = sz.inhalt, cw = bx.w / n;
      r['tachoZelle' + l] = zs.map((e) => { const i = +e.id.split(':')[1], q = GS.bboxEl(e), lo = bx.x + cw * i, hi = lo + cw; return q.x >= lo - 1 && q.x + q.w <= hi + 1 ? 'ok' : e.id + ' ' + Math.round(q.x) + '–' + Math.round(q.x + q.w) + ' außerhalb ' + Math.round(lo) + '–' + Math.round(hi); }).join(',');
      r['tachoText' + l] = zs.map((e) => e.text).join(' | '); }
    /* Prozentpunkte bei der Differenz zweier Prozentwerte */
    GS.inhaltFest('en'); sz = await GS.resolve(GS.neueGrafik('neigung', true), { projekt: GS.App.p }); r.neigungEn = (sz.els.find((e) => e.id === 'lb:IT') || {}).text;
    GS.inhaltFest('de'); sz = await GS.resolve(GS.neueGrafik('neigung', true), { projekt: GS.App.p }); r.neigungDe = (sz.els.find((e) => e.id === 'lb:IT') || {}).text;
    /* Kreispackung: keine Beschriftung außen verdeckt einen anderen Kreis */
    r.kreis = [];
    for (const l of ['en', 'de']) { GS.inhaltFest(l); sz = await GS.resolve(GS.neueGrafik('kreispackung', true), { projekt: GS.App.p });
      const kr = sz.els.filter((e) => e.t === 'circle' && /^k:/.test(e.id)), lb = sz.els.filter((e) => e.t === 'text' && /^k:.*:t$/.test(e.id) && e.fill);
      lb.forEach((e) => { const q = GS.bboxEl(e); kr.forEach((c) => { if ('k:' + e.id.slice(2, -2) === c.id) return; const dx = GS.clamp(c.cx, q.x, q.x + q.w) - c.cx, dy = GS.clamp(c.cy, q.y, q.y + q.h) - c.cy; if (dx * dx + dy * dy < (c.r - 3) * (c.r - 3)) r.kreis.push(l + ': ' + e.text + ' über ' + c.id); }); });
      r['kreisN' + l] = lb.length + sz.els.filter((e) => e.t === 'text' && /^k:.*:t$/.test(e.id) && !e.fill).length; }
    /* Zeiteinheit im Burn-down und im kumulierten Fluss */
    GS.inhaltFest('en'); sz = await GS.resolve(GS.neueGrafik('burndown', true), { projekt: GS.App.p }); r.burnEn = (sz.els.find((e) => e.id === 'prog:t') || {}).text;
    sz = await GS.resolve(GS.neueGrafik('kumuliert', true), { projekt: GS.App.p }); r.kumEn = (sz.els.find((e) => e.id === 'dlz:t') || {}).text;
    GS.inhaltFest('de'); sz = await GS.resolve(GS.neueGrafik('burndown', true), { projekt: GS.App.p }); r.burnDe = (sz.els.find((e) => e.id === 'prog:t') || {}).text;
    g = GS.neueGrafik('kumuliert', true); g.felder.zeiteinheit = ''; sz = await GS.resolve(g, { projekt: GS.App.p }); r.kumDe = (sz.els.find((e) => e.id === 'dlz:t') || {}).text;
    GS.inhaltFest(null); return r;
  });
  ok('Bilanz erkennt englische Arten', ef.bilanzEn === 'Equity,Long-term,Short-term' && ef.bilanzSeiten === 'Assets,Equity and liabilities', ef.bilanzEn + ' · ' + ef.bilanzSeiten);
  ok('Bilanz erkennt deutsche Arten', ef.bilanzDe === 'Eigenkapital,Langfristig gebunden,Kurzfristig', ef.bilanzDe);
  ok('Kalender: Datum je Sprache', ef.datum === 'April 1, 2026|1. April 2026', ef.datum);
  ok('Warnung folgt der Oberfläche', /does not occur in the data/.test(ef.warnEn) && /kommt in den Daten nicht vor/.test(ef.warnDe), ef.warnEn);
  ok('Spanne: Einzahl im Fazit', ef.fazit1 === '1 von 11 Ist-Werten liegt außerhalb der Spanne.', ef.fazit1);
  ok('Tacho: Zielbeschriftungen in der Zelle des Instruments', /^(ok,)*ok$/.test(ef.tachoZelleen) && /^(ok,)*ok$/.test(ef.tachoZellede), ef.tachoZelleen + ' · ' + ef.tachoZellede);
  ok('Tacho: ganze Ziele ohne Nachkommastelle', ef.tachoTexten === 'Target 95% | Target 8 h | Target 98%' && ef.tachoTextde === 'Ziel 95 % | Ziel 8 h | Ziel 98 %', ef.tachoTexten + ' · ' + ef.tachoTextde);
  ok('Steigungslinien: Differenz von Prozentwerten in Prozentpunkten', ef.neigungEn === '92%  ▲ +61 pp' && ef.neigungDe === '92 %  ▲ +61 Pkt.', ef.neigungEn + ' · ' + ef.neigungDe);
  ok('Kreispackung: Beschriftungen verdecken keine anderen Kreise', !ef.kreis.length && ef.kreisNen >= 11 && ef.kreisNde >= 11, ef.kreis.slice(0, 3).join(' | ') || ef.kreisNen + '/' + ef.kreisNde + ' Beschriftungen');
  ok('Burn-down und kumulierter Fluss: Zeiteinheit', /4\.8 sprints after target$/.test(ef.burnEn) && /4,8 Sprints nach Ziel$/.test(ef.burnDe) && ef.kumEn === 'Cycle time about 4 weeks' && ef.kumDe === 'Durchlaufzeit etwa 4 Zeitpunkte', [ef.burnEn, ef.burnDe, ef.kumEn, ef.kumDe].join(' · '));
  ok('Tacho: Zielbeschriftung innerhalb der Fläche', /^\d+\/\d+$/.test(ef.tacho) && +ef.tacho.split('/')[0] <= +ef.tacho.split('/')[1] - 12, ef.tacho);

  ok('Keine Laufzeitfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
  await b.close();
  const n = erg.filter((e) => !e.ok).length;
  console.log(n ? '\n' + n + ' von ' + erg.length + ' Prüfungen fehlgeschlagen.' : '\nAlle ' + erg.length + ' Prüfungen bestanden.');
  process.exit(n ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
