/* vizfoo · Module: Zeit anschaulich machen (5)
   Prognosen im Rückblick gegen das Ist (Igeldiagramm), wie oft etwas passiert (Takt), lange Zeiträume auf einen Tag verdichtet,
   Besetzung, Lücken und Ereignisse auf einer 24-Stunden-Uhr, Ereignisse nach Datum und Größe (Blasenleiste). */
'use strict';

(() => {
  const D = GS.D, S = GS.S;
  const leer = (v) => v === '' || v == null;
  const klein = (s) => String(s == null ? '' : s).trim().toLowerCase();
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const zweistellig = (n) => (n < 10 ? '0' : '') + n;
  /* Stunden (auch über 24 oder negativ) als hh:mm */
  const uhr = (h) => { let m = Math.round(((h % 24) + 24) % 24 * 60); if (m >= 1440) m -= 1440; return zweistellig(Math.floor(m / 60)) + ':' + zweistellig(m % 60); };
  /* Uhrzeit aus 07:30, 7.5, 7,5 oder 7 */
  const stunden = (v) => {
    if (leer(v)) return null; if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = String(v).trim(), m = /^(\d{1,2})[:.h](\d{2})/.exec(s); if (m) return +m[1] + +m[2] / 60;
    return GS.zahlLesen(s);
  };
  /* Datum aus JJJJ-MM-TT, JJJJ-MM oder JJJJ als Millisekunden (UTC) */
  const datum = (v) => {
    if (leer(v)) return null; const s = String(v).trim();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s); if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]);
    m = /^(\d{4})-(\d{1,2})$/.exec(s); if (m) return Date.UTC(+m[1], +m[2] - 1, 15);
    m = /^(\d{4})$/.exec(s); if (m) return Date.UTC(+m[1], 6, 1);
    return null;
  };
  const grossAnfang = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  /* zwei gültige Ziffern für kleine Werte: 0,011 oder 0,00046 */
  const sig = (v) => GS.fmt(v, v >= 10 ? 0 : v >= 1 ? 1 : Math.min(6, 1 - Math.floor(Math.log10(v))));
  const jahrText = (t) => (Math.abs(t - Math.round(t)) < 1e-9 ? String(Math.round(t)) : GS.fmt(t, 2));

  /* ================================================================ Prognosen im Rückblick gegen das Ist */
  GS.modul({
    key: 'prognosen', gruppe: 'zahlen', name: 'Prognosen im Rückblick gegen das Ist (Igeldiagramm)', symbol: 'kennzahl',
    kurz: 'Die tatsächliche Entwicklung als kräftige Linie, daran setzen die Prognosen der einzelnen Jahrgänge an wie Stacheln. Abweichungen werden je Vorlauf ausgewertet: wie oft zu niedrig oder zu hoch, im Mittel um wie viel. Zeigt systematische Fehleinschätzung, anders als Szenariofächer (eine Prognose mit Bandbreite), Meilensteintrend (Termine) oder Kalibrierung (Wahrscheinlichkeiten).',
    daten: { spalten: [{ k: 'reihe', label: 'Reihe (Ist oder Prognosejahrgang)', typ: 'text' }, { k: 'zeit', label: 'Zeitpunkt (Jahr)', typ: 'zahl' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['zeit', 'wert'] },
    felder: [{ k: 'ist', typ: 'text', label: 'Name der Ist-Reihe', std: 'Ist' }, F.einheit, F.dec,
      { k: 'vorlauf', typ: 'auswahl', label: 'Zeiteinheit des Vorlaufs', std: 'jahr', opt: [['jahr', 'Jahre'], ['quartal', 'Quartale'], ['monat', 'Monate'], ['schritt', 'Schritte']] },
      { k: 'fehler', typ: 'bool', label: 'Abweichung nach Vorlauf auswerten', std: true }, { k: 'fehlerArt', typ: 'auswahl', label: 'Abweichung als', std: 'absolut', opt: [['absolut', 'Differenz in der Einheit'], ['prozent', 'Prozent vom Ist']] },
      { k: 'anschluss', typ: 'bool', label: 'Prognosen am Ist anschließen', std: true, hilfe: 'beginnt eine Prognose nach dem letzten Ist-Wert, wird sie mit ihm verbunden' },
      { k: 'hebe', typ: 'text', label: 'Prognosejahrgang hervorheben', std: '' }],
    plaene: [['std', 'Ist, alle Prognosen, Abweichung'], ['einzeln', 'Ist, Prognosen einzeln, Abweichung'], ['alles', 'Alles auf einmal']],
    beispiel: (() => {
      const ist = [[2018, 41], [2019, 43.5], [2020, 46], [2021, 49], [2022, 51.5], [2023, 55], [2024, 58], [2025, 61.5], [2026, 64]];
      const p = { 2018: [40.4, 39.9, 39.4], 2019: [42.8, 42.3, 41.8], 2020: [45.3, 44.7, 44.2], 2021: [48.3, 47.6, 47], 2022: [50.7, 50.1, 49.4], 2023: [54.2, 53.5, 52.8], 2024: [57.1, 56.4, 55.7], 2025: [60.6, 59.8, 59], 2026: [63, 62.2, 61.4] };
      const z = ist.map(([t, v]) => ['Ist', t, v]);
      ist.forEach(([t, v]) => { z.push(['Planung ' + t, t, v]); p[t].forEach((w, k) => z.push(['Planung ' + t, t + k + 1, w])); });
      return { titel: 'Seit 2018 versprach jede Planung sinkende Betriebskosten, tatsächlich stiegen sie um fast sechs Prozent im Jahr',
        untertitel: 'Betriebskosten der Fondsverwaltung in Mio. Euro: Ist und Planungen der Jahre 2018 bis 2026 für die drei Folgejahre',
        quelle: 'Controlling, Beispieldaten', felder: { ist: 'Ist', einheit: 'Mio. Euro', vorlauf: 'jahr', fehler: true, hebe: 'Planung 2023' },
        daten: { spalten: [{ k: 'reihe', label: 'Reihe', typ: 'text' }, { k: 'zeit', label: 'Jahr', typ: 'zahl' }, { k: 'wert', label: 'Mio. Euro', typ: 'zahl' }], zeilen: z } };

    })(),
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, ein = D.einheit(B), istN = klein(B.f('ist', 'Ist') || 'Ist');
      const rows = B.zeilen().map((r) => ({ r, n: String(r.reihe == null ? '' : r.reihe).trim(), t: GS.num(r.zeit), v: GS.num(r.wert) })).filter((x) => x.n && isFinite(x.t) && isFinite(x.v));
      if (!rows.length) return B.warnung('Keine Daten.');
      const ist = rows.filter((x) => klein(x.n) === istN).sort((a, b) => a.t - b.t);
      if (ist.length < 2) return B.warnung('Die Ist-Reihe „{n}“ fehlt oder hat weniger als zwei Werte: Feld „Name der Ist-Reihe“ prüfen.', { n: B.f('ist', 'Ist') });
      const istBei = new Map(ist.map((x) => [GS.round(x.t, 6), x.v])), istV = (t) => istBei.get(GS.round(t, 6));
      const schritt = GS.min(ist.slice(1).map((x, i) => x.t - ist[i].t).filter((d) => d > 1e-9)) || 1, tLetzt = ist[ist.length - 1].t;
      const namen = []; rows.forEach((x) => { if (klein(x.n) !== istN && !namen.includes(x.n)) namen.push(x.n); });
      if (!namen.length) return B.warnung('Neben dem Ist gibt es keine Prognosereihe.');
      const hebe = D.hebeTreffer(B, B.f('hebe', ''), namen), anschluss = B.f('anschluss', true) !== false, proz = B.f('fehlerArt', 'absolut') === 'prozent';
      /* Jahrgänge: Basis ist der letzte Ist-Zeitpunkt, an dem die Prognose ansetzt */
      const P = namen.map((n, i) => {
        const pts = rows.filter((x) => x.n === n).sort((a, b) => a.t - b.t).map((x) => ({ t: x.t, v: x.v, r: x.r }));
        const v0 = istV(pts[0].t), amIst = v0 != null && Math.abs(pts[0].v - v0) <= 1e-9 * Math.max(1, Math.abs(v0));
        let basis = pts[0].t;
        if (!amIst) { const vor = ist.filter((x) => x.t < pts[0].t - 1e-9).pop(); basis = vor ? vor.t : pts[0].t - schritt; if (vor && anschluss) pts.unshift({ t: vor.t, v: vor.v, anker: true }); }
        else pts[0].anker = true;
        const fehler = pts.filter((p) => !p.anker && p.t > basis + 1e-9 && istV(p.t) != null).map((p) => { const iv = istV(p.t), e = p.v - iv; return { h: Math.round((p.t - basis) / schritt), e: proz ? (iv ? e / Math.abs(iv) * 100 : 0) : e, t: p.t, p }; });
        return { n, i, pts, basis, fehler };
      });
      const alleF = P.flatMap((p) => p.fehler), dec = D.dec(B, rows.map((x) => x.v)), decF = proz ? 1 : Math.max(dec, 1);
      const mitF = B.f('fehler', true) !== false && alleF.length > 0;
      /* Aufbau */
      const nP = P.length, einzeln = plan === 'einzeln', alles = plan === 'alles';
      const stP = (i) => (alles ? 0 : einzeln ? 2 + i : 2), stF = alles ? 0 : einzeln ? 2 + nP : 3;
      if (!alles) { B.schritt(1, B.t('Tatsächliche Entwicklung')); if (einzeln) P.forEach((p, i) => B.schritt(2 + i, p.n)); else B.schritt(2, B.t('Prognosen der einzelnen Jahrgänge')); if (mitF) B.schritt(stF, B.t('Abweichung vom Ist')); }
      const panelW = mitF ? Math.min(560, box.w * 0.32) : 0, satzH = mitF ? 0 : 0;
      const alleT = rows.map((x) => x.t), alleV = rows.map((x) => x.v), t0 = GS.min(alleT), t1 = GS.max(alleT);
      const [y0, y1] = GS.nice(GS.min(alleV), GS.max(alleV), 5), ticks = GS.ticks(y0, y1, 5);
      const decT = GS.decFor(ticks), tickW = GS.max(ticks.map((t) => GS.textW(GS.fmt(t, decT), sm, 400, T))) + 24;
      const cx0 = box.x + tickW, cx1 = box.x + box.w - panelW - (mitF ? 64 : 0) - 150, cy0 = box.y + sm * 1.6, cy1 = box.y + box.h - sm * 2.4 - satzH;
      const X = GS.lin(t0, t1, cx0, cx1), Y = GS.lin(y0, y1, cy1, cy0);
      /* Raster, Achsen, noch offener Zeitraum */
      if (t1 > tLetzt + 1e-9) {
        B.rect({ id: 'offen', x: X(tLetzt), y: cy0, w: X(t1) - X(tLetzt) + 20, h: cy1 - cy0, fill: GS.mix(T.c.line, T.c.bg, 0.55), st: 0, dim: false, role: 'raster', ef: 'einblenden' });
        B.text({ id: 'offen:t', x: X(tLetzt) + 10, y: cy1 - sm * 1.45, w: X(t1) - X(tLetzt) + 10, text: B.t('noch kein Ist'), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1, ef: 'einblenden' });
      }
      ticks.forEach((t, i) => B.line({ id: 'gy:' + i, x1: cx0, y1: Y(t), x2: cx1 + 20, y2: Y(t), stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' }));
      GS.wertAchse(B, Y, cx0, ticks, { dec: decT, marke: false });
      if (ein) GS.achsTitel(B, ein, box.x, box.y - 2, { id: 'yein' });
      const jahre = []; for (let t = Math.ceil(t0 - 1e-9); t <= t1 + 1e-9; t++) jahre.push(t);
      const jt = jahre.length ? jahre : [t0, t1], jab = Math.max(1, Math.ceil(jt.length * GS.textW('2000', sm, 400, T) * 1.6 / Math.max(1, cx1 - cx0)));
      jt.forEach((t, i) => { if (i % jab === 0) B.text({ id: 'xj:' + i, role: 'achse', x: X(t), y: cy1 + 10, anchor: 'middle', text: jahrText(t), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' }); });
      B.line({ id: 'xa', x1: cx0, y1: cy1, x2: cx1 + 20, y2: cy1, stroke: 'lineStrong', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
      /* Prognosen: ältere heller, der hervorgehobene Jahrgang in Akzentfarbe; Teile nach dem letzten Ist gestrichelt */
      const belegt = [];
      ist.forEach((x) => belegt.push({ x: X(x.t) - 10, y: Y(x.v) - 10, w: 20, h: 20 }));
      const endLab = [];
      P.forEach((p, i) => {
        const hl = hebe === p.n, col = hl ? T.c.accent : GS.mix(T.c.primary, T.c.bg, hebe ? 0.5 : 0.42 * (1 - i / Math.max(1, nP - 1))), st = stP(i);
        const tip = GS.tip(p.n, p.pts.filter((q) => !q.anker).map((q) => jahrText(q.t) + ': ' + fz(q.v, dec, ein) + (istV(q.t) != null ? ' · ' + B.t('Ist {v}', { v: fz(istV(q.t), dec, ein) }) : '')));
        const base = { st, ord: einzeln ? 0 : i, grp: 'p' + i, kat: p.n, tip };
        const bek = p.pts.filter((q) => q.t <= tLetzt + 1e-9), off = p.pts.filter((q) => q.t >= tLetzt - 1e-9);
        if (bek.length > 1) B.path(Object.assign({ id: 'pl:' + i, segs: GS.P.fromPts(bek.map((q) => [X(q.t), Y(q.v)])), fill: null, stroke: col, sw: hl ? 5 : 3.5, ef: 'zeichnen' }, base));
        if (off.length > 1) B.path(Object.assign({ id: 'pl:' + i + ':o', segs: GS.P.fromPts(off.map((q) => [X(q.t), Y(q.v)])), fill: null, stroke: col, sw: hl ? 5 : 3.5, dash: 'fein', ef: 'zeichnen', dl: 0.3 }, base));
        p.pts.forEach((q, k) => { if (q.anker) return; B.circle(Object.assign({ id: 'pp:' + i + ':' + k, cx: X(q.t), cy: Y(q.v), r: hl ? 7 : 5.5, fill: T.c.bg, stroke: col, sw: 3, ef: 'wachsen', wvon: 0, dl: 0.4, bind: q.r ? D.cellBind(q.r, B, 'wert') : undefined }, base)); });
        p.pts.forEach((q, k) => { if (k) { const a = p.pts[k - 1]; GS.range(5).forEach((j) => { const f = (j + 0.5) / 5, xx = X(a.t + (q.t - a.t) * f), yy = Y(a.v + (q.v - a.v) * f); belegt.push({ x: xx - 5, y: yy - 5, w: 10, h: 10 }); }); } });
        const e = p.pts[p.pts.length - 1]; endLab.push({ p, i, e, hl, col, base });
      });
      /* Ist obenauf */
      const istTip = GS.tip(B.f('ist', 'Ist') || 'Ist', ist.map((x) => jahrText(x.t) + ': ' + fz(x.v, dec, ein)));
      B.path({ id: 'ist', segs: GS.P.fromPts(ist.map((x) => [X(x.t), Y(x.v)])), fill: null, stroke: 'text', sw: 6, st: alles ? 0 : 1, ef: 'zeichnen', kat: 'Ist', tip: istTip });
      ist.forEach((x, k) => B.circle({ id: 'ip:' + k, cx: X(x.t), cy: Y(x.v), r: 7, fill: 'text', st: alles ? 0 : 1, ord: k * 0.1, ef: 'wachsen', wvon: 0, kat: 'Ist', tip: GS.tip(jahrText(x.t), [B.t('Ist {v}', { v: fz(x.v, dec, ein) })]), bind: D.cellBind(x.r, B, 'wert') }));
      { const x = ist[ist.length - 1], t = B.f('ist', 'Ist') || 'Ist', tw = GS.textW(t, lab, 700, T) + 8, b = S.platziere(belegt, [{ x: X(x.t) + 14, y: Y(x.v) - lab * 1.6, w: tw, h: lab * 1.3 }, { x: X(x.t) - tw / 2, y: Y(x.v) - lab * 2.2, w: tw, h: lab * 1.3 }, { x: X(x.t) + 14, y: Y(x.v) - lab * 0.65, w: tw, h: lab * 1.3 }], null);
        B.text({ id: 'ist:t', x: b.x, y: b.y, w: tw, text: t, size: lab, weight: 700, color: 'text', fill: T.c.bg, rx: 3, st: alles ? 0 : 1, ef: 'einblenden', maxLines: 1 }); }
      /* Namen der Jahrgänge am Ende ihrer Linie, wo Platz ist; der hervorgehobene immer */
      endLab.sort((a, b) => (b.hl ? 1 : 0) - (a.hl ? 1 : 0)).forEach((l) => {
        const t = l.p.n, tw = GS.textW(t, sm, l.hl ? 700 : 400, T) + 8, th = sm * 1.3, px = X(l.e.t), py = Y(l.e.v);
        const kand = S.umMarke(px, py, 8, tw, th, ['u', 'ru', 'r', 'lu', 'o']).concat(S.umMarke(px, py, 8 + sm, tw, th, ['u', 'ru', 'r']));
        const b = kand.find((bb) => bb.x >= box.x && bb.x + bb.w <= cx1 + 150 && bb.y >= cy0 && bb.y + bb.h <= cy1 && S.frei(belegt, bb)) || (l.hl ? kand[0] : null); if (!b) return; belegt.push(b);
        B.text(Object.assign({ id: 'pn:' + l.i, x: b.x, y: b.y, w: tw, text: t, size: sm, weight: l.hl ? 700 : 400, color: l.hl ? 'accentText' : 'muted', fill: T.c.bg, rx: 3, align: 'center', ef: 'einblenden', dl: 0.45, maxLines: 1 }, l.base));
      });
      if (!mitF) return;
      /* Abweichungen als Linien zwischen Prognose und Ist */
      const fIds = [];
      P.forEach((p) => p.fehler.forEach((f, k) => {
        const id = 'fe:' + p.i + ':' + k; fIds.push(id);
        B.line({ id, x1: X(f.t), y1: Y(f.p.v), x2: X(f.t), y2: Y(istV(f.t)), stroke: hebe === p.n ? 'accent' : 'lineStrong', sw: 2.5, dash: 'dot', st: stF, ord: f.h, ef: 'zeichnen', grp: 'p' + p.i, tip: GS.tip(p.n, [B.t('Prognose für {t}: {v}', { t: jahrText(f.t), v: fz(f.p.v, dec, ein) }), B.t('Ist: {v}', { v: fz(istV(f.t), dec, ein) }), B.t('Abweichung: {v}', { v: proz ? D.pz(f.e, 1, true) : GS.mitEinheit(GS.fmtS(f.e, decF), ein) })]) });
      }));
      /* Auswertung nach Vorlauf rechts */
      const fmtE = (v) => (proz ? D.pz(v, 1, true) : GS.mitEinheit(GS.fmtS(v, decF), ein));
      const vl = B.f('vorlauf', 'jahr'), vorT = (h) => (vl === 'quartal' ? B.tn(h, '{n} Quartal voraus', '{n} Quartale voraus') : vl === 'monat' ? B.tn(h, '{n} Monat voraus', '{n} Monate voraus') : vl === 'schritt' ? B.tn(h, '{n} Schritt voraus', '{n} Schritte voraus') : B.tn(h, '{n} Jahr voraus', '{n} Jahre voraus'));
      const hs = Array.from(new Set(alleF.map((f) => f.h))).sort((a, b) => a - b).slice(0, 8);
      const H = hs.map((h) => { const L = alleF.filter((f) => f.h === h); return { h, n: L.length, m: GS.sum(L.map((f) => f.e)) / L.length, mae: GS.sum(L.map((f) => Math.abs(f.e))) / L.length }; });
      const px0 = box.x + box.w - panelW; let y = box.y + 4;
      B.text({ id: 'ft:k', x: px0, y, w: panelW, text: proz ? B.t('Mittlere Abweichung vom Ist in %') : B.t('Mittlere Abweichung vom Ist'), size: sm, weight: 700, color: 'muted', st: stF, ef: 'einblenden', maxLines: 2 }); y += sm * 1.35 * Math.min(2, Math.ceil(GS.textW(proz ? B.t('Mittlere Abweichung vom Ist in %') : B.t('Mittlere Abweichung vom Ist'), sm, 700, T) / panelW)) + 4;
      B.text({ id: 'ft:u', x: px0, y, w: panelW, text: B.t('Prognose minus Ist, nach Vorlauf'), size: sm, color: 'muted', st: stF, ef: 'einblenden', maxLines: 1 }); y += sm * 1.35 + 18;
      const mMax = GS.max(H.map((x) => Math.abs(x.m))) || 1, barMax = panelW - 10, rowH = Math.min(lab * 1.3 + 26 + 18, (box.y + box.h * 0.62 - y) / Math.max(1, H.length));
      H.forEach((x, k) => {
        const bw = Math.max(3, barMax * Math.abs(x.m) / mMax), base = { st: stF, ord: 1 + k, kat: vorT(x.h), tip: GS.tip(vorT(x.h), [B.t('mittlere Abweichung {v}', { v: fmtE(x.m) }), B.t('mittlerer absoluter Fehler {v}', { v: proz ? D.pz(x.mae, 1) : GS.mitEinheit(GS.fmt(x.mae, decF), ein) }), B.tn(x.n, '{n} Prognose', '{n} Prognosen')]) };
        const lt = vorT(x.h) + ' · ' + B.tn(x.n, '{n} Prognose', '{n} Prognosen');
        B.text(Object.assign({ id: 'fh:' + k, x: px0, y, w: panelW, text: lt, size: sm, color: 'text', ef: 'einblenden', maxLines: 1 }, base));
        B.rect(Object.assign({ id: 'fb:' + k, x: px0, y: y + sm * 1.35, w: bw, h: 22, fill: x.m < 0 ? T.c.primary : T.c.accent, ef: 'wachsen', ori: 'links' }, base));
        const vt = fmtE(x.m), vw = GS.textW(vt, lab, 700, T) + 8, innen = bw > vw + 16;
        B.text(Object.assign({ id: 'fv:' + k, x: innen ? px0 + bw - vw - 4 : px0 + bw + 10, y: y + sm * 1.35 + 11, vAnchor: 'middle', w: vw, text: vt, size: lab, weight: 700, color: innen ? GS.auf(x.m < 0 ? T.c.primary : T.c.accent, T) : 'title', align: innen ? 'right' : 'left', ef: 'einblenden', dl: 0.3, maxLines: 1 }, base));
        y += rowH;
      });
      const nUnter = alleF.filter((f) => f.e < 0).length, nUeber = alleF.filter((f) => f.e > 0).length, mAll = GS.sum(alleF.map((f) => f.e)) / alleF.length;
      /* liegen alle auf derselben Seite, nennt der Satz ihren mittleren Abstand; sonst die mittlere Abweichung mit Vorzeichen */
      const einig = Math.max(nUnter, nUeber) === alleF.length;
      const satz = !einig ? B.t(nUnter >= nUeber ? '{k} von {n} überprüfbaren Prognosen lagen unter dem Ist. Im Mittel über alle beträgt die Abweichung {v}.' : '{k} von {n} überprüfbaren Prognosen lagen über dem Ist. Im Mittel über alle beträgt die Abweichung {v}.', { k: GS.fmt(Math.max(nUnter, nUeber), 0), n: GS.fmt(alleF.length, 0), v: fmtE(mAll) })
        : nUnter >= nUeber ? B.t('{k} von {n} überprüfbaren Prognosen lagen unter dem Ist, im Mittel um {v}.', { k: GS.fmt(nUnter, 0), n: GS.fmt(alleF.length, 0), v: fmtE(Math.abs(mAll)).replace(/^\+/, '') })
        : B.t('{k} von {n} überprüfbaren Prognosen lagen über dem Ist, im Mittel um {v}.', { k: GS.fmt(nUeber, 0), n: GS.fmt(alleF.length, 0), v: fmtE(Math.abs(mAll)).replace(/^\+/, '') });
      const wuchs = H.length > 1 && Math.abs(H[H.length - 1].m) > Math.abs(H[0].m) * 1.3 ? ' ' + B.t('Je weiter voraus, desto größer der Fehler.') : '';
      B.text({ id: 'fs', x: px0, y: y + 10, w: panelW, text: satz + wuchs, size: sm, color: 'text', st: stF, ord: 2 + H.length, ef: 'einblenden', maxLines: 4 });
      /* Zeichenerklärung */
      let ly = Math.max(y + 10 + sm * 1.35 * 4 + 24, box.y + box.h * 0.66); const lgS = alles ? 0 : 1;
      [[B.t('Ist'), 'text', 6, null, null], [B.t('Prognose eines Jahrgangs'), T.c.primary, 3.5, null, true], [B.t('Prognose ohne Ist zum Vergleich'), T.c.primary, 3.5, 'fein', null], [B.t('Abweichung'), 'lineStrong', 2.5, 'dot', null]].forEach(([t, c, w, da, pkt], k) => {
        const yy = ly + sm * 0.62; B.line({ id: 'lg:' + k, x1: px0, y1: yy, x2: px0 + 46, y2: yy, stroke: c, sw: w, dash: da || undefined, st: k === 3 ? stF : lgS, dim: false, role: 'legende' });
        if (pkt) B.circle({ id: 'lg:p' + k, cx: px0 + 46, cy: yy, r: 5.5, fill: T.c.bg, stroke: c, sw: 3, st: lgS, dim: false, role: 'legende' });
        B.text({ id: 'lg:t' + k, x: px0 + 60, y: ly, w: panelW - 60, text: t, size: sm, color: 'muted', st: k === 3 ? stF : lgS, dim: false, role: 'legende', maxLines: 1 }); ly += sm * 1.45;
      });
      if (!alles) B.hebe(stF, fIds.concat(['ist'], ist.map((x, k) => 'ip:' + k)));
    }
  });

  /* ================================================================ Takt: wie oft etwas passiert */
  const SEK = { sekunde: 1, minute: 60, stunde: 3600, tag: 86400, woche: 604800, monat: 2629800, quartal: 7889400, jahr: 31557600 };
  const ZR = [['sekunde', ['sekunde', 'sek', 's', 'second']], ['minute', ['minute', 'min', 'minuten']], ['stunde', ['stunde', 'std', 'h', 'hour', 'stündlich']], ['tag', ['tag', 'tage', 'day', 'täglich', 'd']],
    ['woche', ['woche', 'wochen', 'week', 'wöchentlich']], ['monat', ['monat', 'monate', 'month', 'monatlich']], ['quartal', ['quartal', 'quarter', 'quartale']], ['jahr', ['jahr', 'jahre', 'year', 'jährlich', 'a', 'p.a.']]];
  const zeitraumAus = (v, std) => { const s = klein(v).replace(/^(pro|je|per|im|in einem|a)\s+/, ''); if (!s) return std; const f = ZR.find(([, al]) => al.includes(s)); return f ? f[0] : std; };
  GS.modul({
    key: 'takt', gruppe: 'zahlen', name: 'Wie oft etwas passiert (Takt)', symbol: 'frist',
    kurz: 'Jahres- oder Monatsmengen werden zum Takt: „alle 3 Sekunden“, „alle 3 Monate“. Jede Zeile zeigt dasselbe Zeitfenster (etwa einen Tag) mit einem Strich je Ereignis; zu dichte Folgen werden zur Fläche mit Zahl, seltene Ereignisse zeigen, wie viel davon auf ein Fenster kommt.',
    daten: { spalten: [{ k: 'name', label: 'Was passiert', typ: 'text' }, { k: 'anzahl', label: 'Anzahl', typ: 'zahl' }, { k: 'zeitraum', label: 'Zeitraum (Jahr, Monat, Tag …)', typ: 'text' }], pflicht: ['anzahl'] },
    felder: [{ k: 'zeitraum', typ: 'auswahl', label: 'Zeitraum der Anzahl, wenn die Spalte leer ist', std: 'jahr', opt: [['jahr', 'Jahr'], ['quartal', 'Quartal'], ['monat', 'Monat'], ['woche', 'Woche'], ['tag', 'Tag'], ['stunde', 'Stunde']] },
      { k: 'fenster', typ: 'auswahl', label: 'Gemeinsames Zeitfenster', std: 'auto', opt: [['auto', 'Automatisch'], ['minute', 'Eine Minute'], ['stunde', 'Eine Stunde'], ['tag', 'Ein Tag'], ['woche', 'Eine Woche'], ['monat', 'Ein Monat'], ['jahr', 'Ein Jahr']] },
      { k: 'einheit', typ: 'text', label: 'Einheit der Anzahl', std: '', hilfe: 'zum Beispiel Mio.' }, { k: 'hebe', typ: 'text', label: 'Zeile hervorheben', std: '' }],
    plaene: [['std', 'Mengen, Takt im Fenster, Abstände'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Alle drei Sekunden wird ein Angriff abgewehrt, ein schwerer Vorfall kommt nur etwa alle drei Monate vor',
      untertitel: 'Sicherheitsereignisse im Jahr 2026, gleichmäßig auf einen Tag verteilt',
      quelle: 'Sicherheitslagebild, Beispieldaten',
      felder: { zeitraum: 'jahr', fenster: 'auto', hebe: 'Schwere Sicherheitsvorfälle' },
      daten: { spalten: [{ k: 'name', label: 'Ereignis', typ: 'text' }, { k: 'anzahl', label: 'Anzahl', typ: 'zahl' }, { k: 'zeitraum', label: 'Zeitraum', typ: 'text' }],
        zeilen: [['Abgewehrte Angriffe am Perimeter', 9500000, 'Jahr'], ['Herausgefilterte Phishing-Mails', 1200000, 'Jahr'], ['Meldungen verdächtiger E-Mails', 14600, 'Jahr'], ['Bearbeitete Sicherheitsvorfälle', 380, 'Jahr'], ['Schwere Sicherheitsvorfälle', 4, 'Jahr']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), gross = B.fs('text'), plan = B.plan, ein = D.einheit(B), std = B.f('zeitraum', 'jahr');
      const rows = B.zeilen().map((r) => { const zr = zeitraumAus(r.zeitraum, std), n = GS.num(r.anzahl); return { r, name: String(r.name || ''), n, zr, rate: n / SEK[zr] }; }).filter((x) => isFinite(x.n) && x.n > 0);
      if (!rows.length) return B.warnung('Keine Daten mit einer Anzahl über null.');
      rows.sort((a, b) => b.rate - a.rate);
      const hebe = D.hebeTreffer(B, B.f('hebe', ''), rows.map((x) => x.name)), alles = plan === 'alles';
      /* Fenster: das kleinste, in dem die mittlere Zeile mindestens drei Ereignisse hat */
      const FEN = ['minute', 'stunde', 'tag', 'woche', 'monat', 'jahr'], med = rows[Math.floor((rows.length - 1) / 2)].rate;
      let fen = B.f('fenster', 'auto'); if (!SEK[fen]) fen = FEN.find((f) => med * SEK[f] >= 3) || 'jahr';
      const W = SEK[fen], FN = { minute: B.t('Eine Minute'), stunde: B.t('Eine Stunde'), tag: B.t('Ein Tag'), woche: B.t('Eine Woche'), monat: B.t('Ein Monat'), jahr: B.t('Ein Jahr') };
      const JE = { minute: B.t('je Minute'), stunde: B.t('je Stunde'), tag: B.t('je Tag'), woche: B.t('je Woche'), monat: B.t('je Monat'), jahr: B.t('je Jahr') };
      const ZRT = { sekunde: B.t('je Sekunde'), minute: B.t('je Minute'), stunde: B.t('je Stunde'), tag: B.t('je Tag'), woche: B.t('je Woche'), monat: B.t('je Monat'), quartal: B.t('je Quartal'), jahr: B.t('im Jahr') };
      const ACHSE = { minute: [[0, '0 s'], [0.25, '15 s'], [0.5, '30 s'], [0.75, '45 s'], [1, '60 s']], stunde: [[0, '0 min'], [0.25, '15 min'], [0.5, '30 min'], [0.75, '45 min'], [1, '60 min']],
        tag: [[0, B.t('0 Uhr')], [0.25, B.t('6 Uhr')], [0.5, B.t('12 Uhr')], [0.75, B.t('18 Uhr')], [1, B.t('24 Uhr')]], woche: [[1 / 14, B.t('Mo')], [3 / 14, B.t('Di')], [5 / 14, B.t('Mi')], [7 / 14, B.t('Do')], [9 / 14, B.t('Fr')], [11 / 14, B.t('Sa')], [13 / 14, B.t('So')]],
        monat: [[0, B.t('1.')], [7 / 30.4, B.t('8.')], [14 / 30.4, B.t('15.')], [21 / 30.4, B.t('22.')], [1, B.t('Monatsende')]], jahr: [[0, B.t('Jan')], [0.25, B.t('Apr')], [0.5, B.t('Jul')], [0.75, B.t('Okt')], [1, B.t('Dez')]] };
      /* Abstand als Text: alle 3,3 Sekunden, etwa jede Stunde, alle 3 Monate */
      const EIN = [[1, 90, 'alle {n} Sekunden', 'etwa jede Sekunde'], [60, 5400, 'alle {n} Minuten', 'etwa jede Minute'], [3600, 129600, 'alle {n} Stunden', 'etwa jede Stunde'], [86400, 1209600, 'alle {n} Tage', 'etwa jeden Tag'],
        [604800, 4838400, 'alle {n} Wochen', 'etwa jede Woche'], [2629800, 47336400, 'alle {n} Monate', 'etwa jeden Monat'], [31557600, Infinity, 'alle {n} Jahre', 'etwa jedes Jahr']];
      const abstand = (s) => { const u = EIN.find((e) => s < e[1]), x = s / u[0], d = x < 9.95 ? 1 : 0, r = GS.round(x, d); return Math.abs(r - 1) < 0.051 ? B.t(u[3]) : B.t(u[2], { n: GS.fmt(r, Math.abs(r - Math.round(r)) < 1e-9 ? 0 : d) }); };
      const mengeT = (x) => { const v = x.n, e = ein; const t = v >= 1e9 ? GS.mitEinheit(GS.fmt(v / 1e9, 1), B.t('Mrd.')) : v >= 1e6 ? GS.mitEinheit(GS.fmt(v / 1e6, 1), B.t('Mio.')) : GS.fmt(v, 0); return (e ? t + ' ' + e : t) + ' ' + ZRT[x.zr]; };
      const nameW = Math.min(440, box.w * 0.27), rechtsW = Math.min(400, box.w * 0.24), sx0 = box.x + nameW + 30, sx1 = box.x + box.w - rechtsW - 30, sw = sx1 - sx0;
      const kopfH = sm * 3.2, rowH = Math.min(150, (box.h - kopfH - sm * 1.6) / rows.length), y0 = box.y + kopfH;
      if (!alles) { B.schritt(1, B.t('Wie viele im Jahr')); B.schritt(2, B.t('{f} im Takt', { f: FN[fen] })); B.schritt(3, B.t('Abstand zwischen zwei Ereignissen')); }
      const st1 = alles ? 0 : 1, st2 = alles ? 0 : 2, st3 = alles ? 0 : 3;
      /* Kopf: Fenster mit Zeitmarken */
      B.text({ id: 'kopf', x: sx0, y: box.y, w: sw, text: B.t('{f}, gleichmäßig verteilt', { f: FN[fen] }), size: sm, weight: 700, color: 'muted', st: 0, dim: false, maxLines: 1 });
      ACHSE[fen].forEach(([f, t], i) => {
        const x = sx0 + f * sw, tw = GS.textW(t, sm, 400, T) + 4, xa = GS.clamp(x - tw / 2, sx0 - 4, sx1 - tw + 4);
        B.text({ id: 'ka:' + i, x: xa, y: box.y + sm * 1.45, w: tw, text: t, size: sm, color: 'muted', align: 'center', st: 0, dim: false, maxLines: 1, role: 'achse' });
        B.line({ id: 'kl:' + i, x1: x, y1: y0 - 6, x2: x, y2: y0 + rows.length * rowH - 8, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster' });
      });
      B.text({ id: 'kr', x: sx1 + 30, y: box.y + sm * 1.45, w: rechtsW, text: B.t('im Mittel'), size: sm, weight: 700, color: 'muted', st: 0, dim: false, maxLines: 1 });
      rows.forEach((x, i) => {
        const y = y0 + i * rowH, ym = y + rowH / 2 - 4, hl = hebe === x.name, col = hl ? T.c.accent : T.c.primary, c = x.rate * W, s = 1 / x.rate;
        const tip = GS.tip(x.name, [mengeT(x), abstand(s), B.t('{v} {je}', { v: GS.fmt(c, c < 10 ? 2 : 0), je: JE[fen] })]);
        const base = { kat: x.name, grp: 't' + i, tip };
        if (i) B.line({ id: 'tr:' + i, x1: box.x, y1: y - 4, x2: box.x + box.w, y2: y - 4, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' });
        B.text(Object.assign({ id: 'tn:' + i, x: box.x, y: ym - lab * 1.15, w: nameW, text: x.name, size: lab, weight: hl ? 700 : 400, color: hl ? 'accentText' : 'text', st: st1, ord: i, ef: 'einblenden', maxLines: 1, bind: D.cellBind(x.r, B, 'name') }, base));
        B.text(Object.assign({ id: 'tm:' + i, x: box.x, y: ym + 4, w: nameW, text: mengeT(x), size: sm, color: 'muted', st: st1, ord: i, ef: 'einblenden', maxLines: 1, bind: D.cellBind(x.r, B, 'anzahl') }, base));
        const hS = Math.min(rowH * 0.62, 56), yS = ym - hS / 2, sp = sw / c;
        B.line({ id: 'tb:' + i, x1: sx0, y1: ym, x2: sx1, y2: ym, stroke: 'line', sw: 2, st: st1, dim: false, role: 'raster' });
        if (sp < 7) {
          /* zu dicht für einzelne Striche: Fläche mit Anzahl je Fenster */
          B.rect(Object.assign({ id: 'td:' + i, x: sx0, y: yS, w: sw, h: hS, fill: col, st: st2, ord: i, ef: 'aufdecken', ori: 'links' }, base));
          const t = B.t('{v} {je}, zu dicht für einzelne Striche', { v: GS.fmt(c, 0), je: JE[fen] });
          B.text(Object.assign({ id: 'tdt:' + i, x: sx0 + 14, y: ym, vAnchor: 'middle', w: sw - 28, text: t, size: sm, weight: 700, color: GS.auf(col, T), st: st2, ord: i + 0.5, ef: 'einblenden', dl: 0.4, maxLines: 1 }, base));
        } else if (c >= 1) {
          const n = Math.floor(c + 1e-9);
          GS.range(n).forEach((k) => B.line(Object.assign({ id: 'tt:' + i + ':' + k, x1: sx0 + (k + 0.5) * sp, y1: yS, x2: sx0 + (k + 0.5) * sp, y2: yS + hS, stroke: col, sw: sp > 30 ? 5 : 3.5, st: st2, ord: i * 1000 + k, ef: 'einblenden' }, base)));
          if (n <= 3) { const t = B.t('{v} {je}', { v: GS.fmt(c, 1), je: JE[fen] }), tw = GS.textW(t, sm, 400, T) + 12, xl = sx0 + (n - 0.5) * sp, rechts = xl + 14 + tw <= sx1; B.text(Object.assign({ id: 'ttz:' + i, x: rechts ? xl + 14 : xl - 14 - tw, y: ym, vAnchor: 'middle', w: tw, text: t, size: sm, color: 'muted', align: rechts ? 'left' : 'right', st: st2, ord: i * 1000 + n, ef: 'einblenden', maxLines: 1, fill: T.c.bg }, base)); }
          else if (Math.abs(c - n) > 0.05) { const t = B.t('{v} {je}', { v: GS.fmt(c, c < 10 ? 1 : 0), je: JE[fen] }), tw = GS.textW(t, sm, 400, T) + 12; B.text(Object.assign({ id: 'ttz:' + i, x: sx1 - tw, y: yS - sm * 1.25, w: tw, text: t, size: sm, color: 'muted', align: 'right', st: st2, ord: i * 1000 + n, ef: 'einblenden', maxLines: 1, fill: T.c.bg }, base)); }
        } else {
          /* seltener als einmal je Fenster: Anteil eines Ereignisses als kurzer Balken */
          B.rect(Object.assign({ id: 'tf:' + i, x: sx0, y: yS + hS * 0.3, w: Math.max(6, c * sw), h: hS * 0.4, fill: col, st: st2, ord: i, ef: 'aufdecken', ori: 'links' }, base));
          const FP = { minute: B.t('Minuten'), stunde: B.t('Stunden'), tag: B.t('Tage'), woche: B.t('Wochen'), monat: B.t('Monate'), jahr: B.t('Jahre') }, p1 = (1 - Math.exp(-c)) * 100;
          const t = B.t('im Mittel {v} {je}: nur rund {p} der {fp} mit Ereignis', { v: sig(c), je: JE[fen], p: GS.mitEinheit(sig(p1), '%'), fp: FP[fen] });
          B.text(Object.assign({ id: 'tft:' + i, x: sx0 + Math.max(6, c * sw) + 14, y: ym, vAnchor: 'middle', w: sw - Math.max(6, c * sw) - 20, text: t, size: sm, color: 'text', st: st2, ord: i + 0.5, ef: 'einblenden', maxLines: 1 }, base));
        }
        B.text(Object.assign({ id: 'ta:' + i, x: sx1 + 30, y: ym, vAnchor: 'middle', w: rechtsW, text: abstand(s), size: gross, weight: 700, color: hl ? 'accentText' : 'title', st: st3, ord: i, ef: 'einblenden', maxLines: 1 }, base));
      });
      const ver = rows.length > 1 ? rows[0].rate / rows[rows.length - 1].rate : 0;
      if (ver >= 10) B.text({ id: 'satz', x: box.x, y: box.y + box.h - sm * 1.3, w: box.w, text: B.t('Zwischen häufigstem und seltenstem Ereignis liegt der Faktor {f}.', { f: ver >= 1e6 ? GS.mitEinheit(GS.fmt(ver / 1e6, 1), B.t('Mio.')) : GS.fmt(ver, 0) }).replace(/\.\.$/, '.'), size: sm, color: 'muted', st: st3, ord: rows.length, dim: false, ef: 'einblenden', maxLines: 1 });
      if (!alles && hebe) B.hebe(3, ['tn:', 'tm:', 'td:', 'tdt:', 'tf:', 'tft:', 'ta:', 'ttz:'].map((p) => p + rows.findIndex((x) => x.name === hebe)).concat(GS.range(Math.max(0, Math.floor(rows.find((x) => x.name === hebe).rate * W + 1e-9))).map((k) => 'tt:' + rows.findIndex((x) => x.name === hebe) + ':' + k), ['satz']));
    }
  });

  /* ================================================================ Lange Zeiträume auf einen Tag verdichtet */
  const MSTART = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365].map((d) => d / 365);
  const MON = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'], MTAGE = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  GS.modul({
    key: 'eintag', gruppe: 'vergleich', name: 'Lange Zeiträume auf einen Tag verdichtet', symbol: 'frist', schraegErlaubt: true,
    kurz: 'Jahrhunderte oder Jahrzehnte als ein einziger Tag (oder ein Jahr): Jedes Ereignis bekommt eine Uhrzeit, etwa „der DAX entsteht um 21:56 Uhr“. Wo sich die jüngsten Ereignisse am Ende drängen, vergrößert eine Lupe die letzten Stunden; dazu der Maßstab, wie viele Jahre eine Stunde oder eine Minute sind.',
    daten: { spalten: [{ k: 'ereignis', label: 'Ereignis', typ: 'text' }, { k: 'jahr', label: 'Jahr', typ: 'zahl' }], pflicht: ['jahr'] },
    felder: [{ k: 'skala', typ: 'auswahl', label: 'Verdichten auf', std: 'tag', opt: [['tag', 'Einen Tag (24 Stunden)'], ['jahr', 'Ein Jahr (12 Monate)']] },
      { k: 'start', typ: 'zahl', label: 'Beginn (Jahr)', std: '', hilfe: 'leer = frühestes Ereignis' }, { k: 'ende', typ: 'zahl', label: 'Ende (Jahr)', std: '', hilfe: 'leer = spätestes Ereignis' },
      { k: 'endeName', typ: 'text', label: 'Name des Endpunkts', std: 'heute' },
      { k: 'lupe', typ: 'bool', label: 'Lupe auf das gedrängte Ende', std: true }, { k: 'lupeAb', typ: 'zahl', label: 'Lupe ab (Jahr)', std: '', hilfe: 'leer = automatisch' },
      { k: 'hebe', typ: 'text', label: 'Ereignis hervorheben', std: '' }],
    plaene: [['std', 'Tag, frühe Ereignisse, Lupe, jüngste Ereignisse'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Wäre die Geschichte der Frankfurter Börse ein einziger Tag, käme der DAX erst um 21:56 Uhr und Bitcoin um 23:04 Uhr',
      untertitel: 'Ereignisse der Börsen- und Fondsgeschichte von 1585 bis 2026, verdichtet auf 24 Stunden',
      quelle: 'Eigene Zusammenstellung, Jahreszahlen gerundet',
      felder: { skala: 'tag', start: 1585, ende: 2026, endeName: 'heute', lupe: true, hebe: 'Start des DAX' },
      daten: { spalten: [{ k: 'ereignis', label: 'Ereignis', typ: 'text' }, { k: 'jahr', label: 'Jahr', typ: 'zahl' }],
        zeilen: [['Gründung der Frankfurter Börse', 1585], ['Erster Investmentfonds in Amsterdam', 1774], ['Erstes deutsches Börsengesetz', 1896], ['Erster deutscher Investmentfonds', 1950], ['Start des DAX', 1988],
          ['Elektronischer Handel mit Xetra', 1997], ['Euro als Buchgeld', 1999], ['Erster ETF in Deutschland', 2000], ['Pleite von Lehman Brothers', 2008], ['Bitcoin', 2009], ['Kurssturz zu Beginn der Pandemie', 2020]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, alles = plan === 'alles', tag = B.f('skala', 'tag') !== 'jahr';
      const rows = B.zeilen().map((r) => ({ r, name: String(r.ereignis || ''), j: GS.num(r.jahr) })).filter((x) => isFinite(x.j)).sort((a, b) => a.j - b.j);
      if (rows.length < 2) return B.warnung('Mindestens zwei Ereignisse mit Jahr nötig.');
      const j0 = leer(B.f('start', '')) ? rows[0].j : B.fn('start', rows[0].j), j1 = leer(B.f('ende', '')) ? rows[rows.length - 1].j : B.fn('ende', rows[rows.length - 1].j);
      if (!(j1 > j0)) return B.warnung('Das Ende muss nach dem Beginn liegen.');
      const hebe = D.hebeTreffer(B, B.f('hebe', ''), rows.map((x) => x.name)), span = j1 - j0;
      const aussen = rows.filter((x) => x.j < j0 || x.j > j1); if (aussen.length) B.warnung('{n} Ereignisse liegen außerhalb von Beginn und Ende und fehlen.', { n: aussen.length });
      const E = rows.filter((x) => x.j >= j0 && x.j <= j1).map((x, i) => Object.assign(x, { i, f: (x.j - j0) / span }));
      /* Zeitangabe im verdichteten Maßstab */
      const zeitT = (f) => {
        if (tag) return B.t('{u} Uhr', { u: f >= 1 - 1e-9 ? '24:00' : uhr(f * 24) });
        const d = f * 365; let m = 0, rest = d; while (m < 11 && rest >= MTAGE[m]) { rest -= MTAGE[m]; m++; }
        const t = Math.floor(rest) + 1 + '. ' + B.t(MON[m]); return d > 364 ? t + ', ' + B.t('{u} Uhr', { u: uhr((d - 364) * 24) }) : t;
      };
      const proStunde = span / 24, proMinute = span / 1440, proTag = span / 365;
      const dauerT = (jahre) => (jahre >= 1 ? B.t('{n} Jahren', { n: GS.fmt(jahre, jahre < 10 ? 1 : 0) }) : jahre * 365.25 >= 2 ? B.t('{n} Tagen', { n: GS.fmt(jahre * 365.25, 0) }) : B.t('{n} Stunden', { n: GS.fmt(jahre * 8766, 0) }));
      const mass = tag ? B.t('1 Stunde entspricht {a}, 1 Minute {b}.', { a: dauerT(proStunde), b: dauerT(proMinute) }) : B.t('1 Tag entspricht {a}, 1 Stunde {b}.', { a: dauerT(proTag), b: dauerT(proTag / 24) });
      /* Lupe: ab der vollen Stunde (oder dem Monatsanfang), ab der die jüngere Hälfte der Ereignisse liegt */
      const einheiten = tag ? 24 : 12, nachEinheit = (f) => (tag ? Math.floor(f * 24 + 1e-9) / 24 : MSTART.filter((m) => m <= f + 1e-9).pop());
      let lupeF = null;
      if (B.f('lupe', true) !== false && E.length >= 4) {
        if (!leer(B.f('lupeAb', ''))) lupeF = GS.clamp((B.fn('lupeAb', j1) - j0) / span, 0, 0.95);
        else { const h = E[Math.floor(E.length / 2)]; const f = nachEinheit(h.f); if (1 - f <= 0.2 && E.filter((x) => x.f >= f).length >= 3) lupeF = f; }
        if (lupeF != null && E.filter((x) => x.f >= lupeF).length < 2) lupeF = null;
      }
      const nOben = E.filter((x) => lupeF == null || x.f < lupeF).length, nUnten = E.length - nOben;
      if (!alles) { B.schritt(1, tag ? B.t('Ein Tag') : B.t('Ein Jahr')); B.schritt(2, lupeF != null ? B.t('Frühe Ereignisse') : B.t('Ereignisse')); if (lupeF != null) { B.schritt(3, B.t('Lupe auf das Ende')); B.schritt(4, B.t('Die jüngsten Ereignisse')); } }
      const st = (k) => (alles ? 0 : k);
      /* Höhen: Beschriftungen über dem Tagesbalken, Lupe darunter mit Beschriftungen darunter */
      const zH = sm * 1.3 * 2 + 10, barH = 34, lx0 = box.x, lx1 = box.x + box.w;
      const ebenen = (L, x0, x1, maxE) => { const bel = []; L.forEach((l) => { l.w = Math.max(GS.textW(l.z1, sm, 700, T), GS.textW(l.z2, sm, 400, T)) + 12; l.x = l.px + l.w + 6 > x1 ? l.px - l.w : l.px - 6; l.x = GS.clamp(l.x, x0, x1 - l.w); let e = 0; while (e < maxE - 1 && bel.some((b) => b.e === e && !(l.x >= b.x + b.w + 10 || l.x + l.w + 10 <= b.x))) e++; l.e = e; bel.push(l); }); return Math.max(0, ...L.map((l) => l.e)) + 1; };
      const lab1 = (x) => ({ x0: x, px: 0, z1: zeitT(x.f) + ' · ' + jahrText(x.j), z2: x.name, hl: hebe === x.name });
      const OL = E.filter((x) => lupeF == null || x.f < lupeF).map(lab1), UL = E.filter((x) => lupeF != null && x.f >= lupeF).map(lab1);
      OL.forEach((l) => { l.px = lx0 + l.x0.f * (lx1 - lx0); }); const eO = Math.min(5, ebenen(OL, lx0, lx1, 5));
      const achsH = sm * 1.5, yBar = box.y + eO * (zH + 8) + 26, yAchse = yBar + barH + 8;
      const yLupe = lupeF != null ? yAchse + achsH + Math.max(60, Math.min(120, box.h * 0.12)) : 0;
      if (lupeF != null) { const X2 = (f) => lx0 + (f - lupeF) / (1 - lupeF) * (lx1 - lx0); UL.forEach((l) => { l.px = X2(l.x0.f); }); ebenen(UL, lx0, lx1, 6); }
      /* Tagesbalken mit Stunden oder Monaten */
      const balken = (id, y, fa, fb, stx) => {
        const X = (f) => lx0 + (f - fa) / (fb - fa) * (lx1 - lx0);
        const tagesteile = tag ? [[0, 6 / 24], [6 / 24, 18 / 24], [18 / 24, 1]] : null;
        B.rect({ id: id + ':b', x: lx0, y, w: lx1 - lx0, h: barH, fill: GS.mix(T.c.primary, T.c.bg, 0.82), stroke: 'lineStrong', sw: 2, st: stx, dim: false, ef: 'aufdecken', ori: 'links', role: 'flaeche' });
        if (tagesteile) tagesteile.forEach(([a, b], k) => { if (k === 1 || b <= fa || a >= fb) return; const xa = X(Math.max(a, fa)), xb = X(Math.min(b, fb)); B.rect({ id: id + ':n' + k, x: xa, y: y + 2, w: xb - xa, h: barH - 4, fill: GS.mix(T.c.primary, T.c.bg, 0.6), st: stx, dim: false, ef: 'einblenden', role: 'flaeche' }); });
        const n = tag ? 24 : 12, ab = Math.max(1, Math.ceil((n * (fb - fa)) * GS.textW(tag ? '00 Uhr' : 'Sep.', sm, 400, T) * 1.5 / (lx1 - lx0)));
        for (let k = 0; k <= n; k++) {
          const f = tag ? k / n : MSTART[k]; if (f < fa - 1e-9 || f > fb + 1e-9) continue; const x = X(f); B.line({ id: id + ':m' + k, x1: x, y1: y + barH, x2: x, y2: y + barH + 8, stroke: 'lineStrong', sw: 2, st: stx, dim: false, role: 'achse' });
          const nur = (fb - fa) < 0.25, schreib = k % ab === 0 || nur;
          if (schreib && (tag || fb - fa > 2 / 12 + 1e-9)) { const t = tag ? B.t('{u} Uhr', { u: zweistellig(k) + (nur ? ':00' : '') }).replace(':00:00', ':00') : (k < 12 ? B.t(MON[k]) : ''); if (t) { const tw = GS.textW(t, sm, 400, T) + 4; B.text({ id: id + ':t' + k, x: GS.clamp(x - tw / 2, lx0 - 4, lx1 - tw + 4), y: y + barH + 10, w: tw, text: t, size: sm, color: 'muted', align: 'center', st: stx, dim: false, role: 'achse', maxLines: 1 }); } }
        }
        /* im Jahresmaßstab zeigt eine Lupe von höchstens zwei Monaten die Tage 1, 8, 15 und 22 */
        if (!tag && fb - fa <= 2 / 12 + 1e-9) {
          let tg = 0; for (let m = 0; m < 12; m++) { [1, 8, 15, 22].forEach((d) => { const f = (tg + d - 1) / 365; if (f < fa - 1e-9 || f > fb + 1e-9) return;
            const x = X(f); B.line({ id: id + ':d' + m + '_' + d, x1: x, y1: y + barH, x2: x, y2: y + barH + 8, stroke: 'lineStrong', sw: 2, st: stx, dim: false, role: 'achse' });
            const t = d + '. ' + B.t(MON[m]), tw = GS.textW(t, sm, 400, T) + 4; B.text({ id: id + ':dt' + m + '_' + d, x: GS.clamp(x - tw / 2, lx0 - 4, lx1 - tw + 4), y: y + barH + 10, w: tw, text: t, size: sm, color: 'muted', align: 'center', st: stx, dim: false, role: 'achse', maxLines: 1 }); }); tg += MTAGE[m]; }
        }
        return X;
      };
      const X1 = balken('tb', yBar, 0, 1, st(1));
      B.text({ id: 'mass', x: lx0, y: box.y + box.h - sm * 1.3, w: box.w, text: mass, size: sm, color: 'muted', st: st(1), dim: false, ef: 'einblenden', maxLines: 1 });
      /* Ende benennen */
      { const t = (B.f('endeName', 'heute') || '') + ' (' + jahrText(j1) + ')', tw = GS.textW(t, sm, 700, T) + 8; B.text({ id: 'ende', x: lx1 - tw, y: yBar - sm * 1.35 - 4, w: tw, text: t, size: sm, weight: 700, color: 'muted', align: 'right', st: st(1), dim: false, maxLines: 1 }); }
      const marke = (l, y, X, stx, ord, idp, unten) => {
        const x = l.x0, px = X(x.f), col = l.hl ? T.c.accent : T.c.title, base = { st: stx, ord, kat: x.name, grp: 'e' + x.i, tip: GS.tip(x.name, [jahrText(x.j), zeitT(x.f)]) };
        const ly = unten ? y + barH + achsH + 12 + l.e * (zH + 8) : y - 14 - (l.e + 1) * (zH + 8) + 8;
        if (l.nurText !== true) { B.line(Object.assign({ id: idp + ':s' + x.i, x1: px, y1: unten ? y + barH : y, x2: px, y2: unten ? ly : ly + zH, stroke: l.hl ? 'accent' : 'lineStrong', sw: 2, ef: 'zeichnen', role: 'connector' }, base));
          B.circle(Object.assign({ id: idp + ':p' + x.i, cx: px, cy: y + barH / 2, r: l.hl ? 9 : 7, fill: col, stroke: T.c.bg, sw: 2, ef: 'wachsen', wvon: 0 }, base)); }
        if (l.nurLinie) return;
        B.text(Object.assign({ id: idp + ':z' + x.i, x: l.x, y: ly, w: l.w, text: l.z1, size: sm, weight: 700, color: l.hl ? 'accentText' : 'title', fill: T.c.bg, ef: 'einblenden', dl: 0.2, maxLines: 1, align: l.x < px - 10 ? 'right' : 'left' }, base));
        B.text(Object.assign({ id: idp + ':n' + x.i, x: l.x, y: ly + sm * 1.3, w: l.w, text: l.z2, size: sm, color: 'text', fill: T.c.bg, ef: 'einblenden', dl: 0.25, maxLines: 1, align: l.x < px - 10 ? 'right' : 'left', bind: D.cellBind(x.r, B, 'ereignis') }, base));
      };
      const marken = (L, y, X, stx, idp, unten) => { L.forEach((l, k) => { l.nurLinie = true; l.nurText = false; marke(l, y, X, stx, k, idp, unten); }); L.forEach((l, k) => { l.nurLinie = false; l.nurText = true; marke(l, y, X, stx, k, idp, unten); }); };
      marken(OL, yBar, X1, st(2), 'eo', false);
      if (lupeF != null) {
        /* nur Punkte im gedrängten Teil des großen Balkens, dann die Lupe */
        UL.forEach((l, k) => B.circle({ id: 'eu:q' + l.x0.i, cx: X1(l.x0.f), cy: yBar + barH / 2, r: 6, fill: l.hl ? T.c.accent : T.c.title, stroke: T.c.bg, sw: 2, st: st(2), ord: nOben + k, ef: 'wachsen', wvon: 0, kat: l.x0.name }));
        const xa = X1(lupeF), yb = yAchse + achsH - 6;
        B.rect({ id: 'lu:r', x: xa, y: yBar - 6, w: lx1 - xa, h: barH + 12, fill: null, stroke: 'text', sw: 3, st: st(3), ef: 'zeichnen' });
        B.line({ id: 'lu:v', x1: xa, y1: yBar + barH + 6, x2: xa, y2: yb + 6, stroke: 'lineStrong', sw: 2, st: st(3), ef: 'zeichnen' });
        B.poly({ id: 'lu:k', pts: [[xa, yb + 6], [lx0, yLupe - 4], [lx1, yLupe - 4], [lx1, yb + 6]], closed: true, fill: GS.mix(T.c.line, T.c.bg, 0.5), stroke: null, st: st(3), ef: 'einblenden', role: 'flaeche', dim: false });
        B.line({ id: 'lu:l', x1: xa, y1: yb + 6, x2: lx0, y2: yLupe - 4, stroke: 'lineStrong', sw: 2, st: st(3), ef: 'zeichnen' });
        B.line({ id: 'lu:rr', x1: lx1, y1: yBar + barH + 6, x2: lx1, y2: yLupe - 4, stroke: 'lineStrong', sw: 2, st: st(3), ef: 'zeichnen' });
        const X2 = balken('lb', yLupe, lupeF, 1, st(3));
        const dauer = (1 - lupeF) * einheiten, lt = tag ? B.tn(Math.round(dauer), 'Die letzte Stunde vergrößert', 'Die letzten {n} Stunden vergrößert') : B.tn(Math.round(dauer), 'Der letzte Monat vergrößert', 'Die letzten {n} Monate vergrößert');
        const lt2 = lt + ': ' + B.t('{a} bis {b}', { a: jahrText(GS.round(j0 + lupeF * span, 0)), b: jahrText(j1) }), ltw = Math.min(box.w * 0.6, GS.textW(lt2, sm, 700, T) + 16);
        B.text({ id: 'lu:t', x: (lx0 + lx1) / 2 - ltw / 2, y: (yb + yLupe) / 2 - sm * 0.6 + 6, w: ltw, text: lt2, size: sm, weight: 700, color: 'text', fill: GS.mix(T.c.line, T.c.bg, 0.5), align: 'center', st: st(3), ef: 'einblenden', dl: 0.3, maxLines: 1 });
        marken(UL, yLupe, X2, st(4), 'eu', true);
      }
      if (!alles && hebe) { const x = E.find((e) => e.name === hebe); if (x) { const p = lupeF != null && x.f >= lupeF ? 'eu' : 'eo'; B.hebe(lupeF != null ? 4 : 2, [p + ':s' + x.i, p + ':p' + x.i, p + ':z' + x.i, p + ':n' + x.i]); } }
    }
  });

  /* ================================================================ 24-Stunden-Uhr: Besetzung, Lücken, Ereignisse */
  GS.modul({
    key: 'tagesuhr', gruppe: 'plan', name: 'Besetzung, Lücken und Ereignisse auf einer 24-Stunden-Uhr', symbol: 'frist',
    kurz: 'Ein Zifferblatt über 24 Stunden mit einer Bahn je Schicht, Team oder Dienst (auch über Mitternacht und aus anderen Zeitzonen umgerechnet). Außen die gemeinsame Abdeckung mit den Lücken, darauf Ereignisse nach Uhrzeit; gezählt wird, wie viele in eine Lücke fallen.',
    daten: { spalten: [{ k: 'name', label: 'Schicht oder Team', typ: 'text' }, { k: 'von', label: 'Von (hh:mm)', typ: 'text' }, { k: 'bis', label: 'Bis (hh:mm)', typ: 'text' }, { k: 'versatz', label: 'Zeitversatz in Stunden', typ: 'zahl' }] },
    felder: [{ k: 'zeitzone', typ: 'text', label: 'Bezugszeit', std: '', hilfe: 'zum Beispiel Frankfurter Zeit; Versatz wird darauf umgerechnet' },
      { k: 'ereignisse', typ: 'liste', label: 'Ereignisse', sub: [{ k: 'name', typ: 'text', label: 'Ereignis' }, { k: 'zeit', typ: 'text', label: 'Uhrzeit (hh:mm)' }] },
      { k: 'ereignisName', typ: 'text', label: 'Bezeichnung der Ereignisse (Mehrzahl)', std: 'Ereignisse' },
      { k: 'hebe', typ: 'text', label: 'Schicht hervorheben', std: '' }],
    plaene: [['std', 'Zifferblatt, Schichten, Abdeckung, Ereignisse'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Hälfte der kritischen Alarme fällt in die fünf Nachtstunden, in denen niemand Dienst hat',
      untertitel: 'Besetzung der Sicherheitsleitstellen und kritische Alarme im November 2026 nach Uhrzeit (Frankfurter Zeit)',
      quelle: 'Dienstplan und Alarmprotokoll, Beispieldaten',
      felder: { zeitzone: 'Frankfurter Zeit', ereignisName: 'kritische Alarme',
        ereignisse: [['Alarm', '02:40'], ['Alarm', '03:15'], ['Alarm', '03:50'], ['Alarm', '04:30'], ['Alarm', '05:10'], ['Alarm', '06:20'], ['Alarm', '09:05'], ['Alarm', '11:30'], ['Alarm', '14:45'], ['Alarm', '17:20'], ['Alarm', '20:10'], ['Alarm', '23:40']].map(([n, z]) => ({ name: n, zeit: z })) },
      daten: { spalten: [{ k: 'name', label: 'Leitstelle', typ: 'text' }, { k: 'von', label: 'Von', typ: 'text' }, { k: 'bis', label: 'Bis', typ: 'text' }, { k: 'versatz', label: 'Versatz (h)', typ: 'zahl' }],
        zeilen: [['Leitstelle Frankfurt', '07:00', '19:00', 0], ['Leitstelle Austin', '08:00', '16:00', 7], ['Rufbereitschaft', '23:00', '02:00', 0]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), gross = B.fs('zahl'), plan = B.plan, alles = plan === 'alles';
      const alle = B.zeilen(), rows = alle.map((r) => { const v = stunden(r.von), b = stunden(r.bis), o = GS.isNum(r.versatz) ? GS.num(r.versatz) : 0; return { r, name: String(r.name || ''), v, b, o }; }).filter((x) => x.v != null && x.b != null);
      B.luecke(alle.length - rows.length); /* ohne Von oder Bis; ein leerer Versatz heißt: kein Zeitversatz */
      if (!rows.length) return B.warnung('Keine Zeile mit gültigem Von und Bis (hh:mm).');
      const hebe = D.hebeTreffer(B, B.f('hebe', ''), rows.map((x) => x.name)), zz = B.f('zeitzone', ''), evN = B.f('ereignisName', 'Ereignisse') || B.t('Ereignisse');
      /* Intervalle in Bezugszeit, über Mitternacht in zwei Teile */
      rows.forEach((x) => { const a = ((x.v + x.o) % 24 + 24) % 24; let d = ((x.b - x.v) % 24 + 24) % 24; if (d === 0) d = 24; x.a = a; x.d = d; x.teile = a + d <= 24 ? [[a, a + d]] : [[a, 24], [0, a + d - 24]]; });
      const minuten = new Array(1440).fill(false); rows.forEach((x) => x.teile.forEach(([a, b]) => { for (let m = Math.round(a * 60); m < Math.round(b * 60); m++) minuten[m] = true; }));
      const segs = (wert) => { const out = []; let s = null; for (let m = 0; m <= 1440; m++) { const on = m < 1440 && minuten[m] === wert; if (on && s == null) s = m; if (!on && s != null) { out.push([s / 60, m / 60]); s = null; } } if (out.length > 1 && out[0][0] === 0 && out[out.length - 1][1] === 24) { const l = out.pop(); out[0] = [l[0] - 24, out[0][1]]; } return out; };
      const deck = segs(true), luecken = segs(false), stdDeck = minuten.filter(Boolean).length / 60;
      const EV = B.liste('ereignisse').map((e, i) => ({ i, name: String(e.name || ''), h: stunden(e.zeit) })).filter((e) => e.h != null).map((e) => Object.assign(e, { h: ((e.h % 24) + 24) % 24 }));
      EV.forEach((e) => { e.luecke = !minuten[Math.floor(e.h * 60) % 1440]; });
      const nL = EV.filter((e) => e.luecke).length;
      const listW = Math.min(620, box.w * 0.4), R = Math.min((box.h - 2 * sm * 1.6) / 2 - 4, (box.w - listW - 80) / 2), cx = box.x + (box.w - listW - 40) / 2, cy = box.y + box.h / 2;
      const ang = (h) => h * 15, pol = (h, r) => { const a = (h * 15 - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
      const rT = R - sm * 1.5, rE = rT - 18, rC = rE - 26, wC = 16, laneW = Math.max(14, Math.min(30, (rC - wC - R * 0.34) / Math.max(1, rows.length) - 8)), r0 = rC - wC / 2 - 14 - laneW / 2;
      const st1 = alles ? 0 : 1, stS = (i) => (alles ? 0 : 2), stC = alles ? 0 : 3, stE = alles ? 0 : 4, stL = alles ? 0 : 5;
      if (!alles) { B.schritt(1, B.t('24 Stunden')); B.schritt(2, B.t('Besetzung')); B.schritt(3, B.t('Abdeckung und Lücken')); if (EV.length) { B.schritt(4, evN); if (luecken.length) B.schritt(5, B.t('{e} in der Lücke', { e: evN })); } }
      /* Zifferblatt */
      B.circle({ id: 'zb', cx, cy, r: rT - 6, fill: null, stroke: 'line', sw: 2, st: 0, dim: false, role: 'raster' });
      for (let h = 0; h < 24; h++) {
        const p0 = pol(h, rT - 6), p1 = pol(h, rT - (h % 3 === 0 ? 20 : 13)); B.line({ id: 'zm:' + h, x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: h % 3 === 0 ? 'lineStrong' : 'line', sw: h % 3 === 0 ? 3 : 2, st: 0, dim: false, role: 'raster' });
        if (h % 3 === 0) { const q = pol(h, rT + sm * 0.75), t = zweistellig(h); B.text({ id: 'zt:' + h, x: q[0] - 30, y: q[1], vAnchor: 'middle', w: 60, text: t, size: sm, weight: h % 6 === 0 ? 700 : 400, color: 'muted', align: 'center', st: 0, dim: false, role: 'achse', maxLines: 1 }); }
      }
      /* Bahnen je Schicht */
      const ringBogen = (id, r, a, b, col, sw, extra) => B.path(Object.assign({ id, segs: GS.P.arc(cx, cy, r, ang(a), ang(b)), fill: null, stroke: col, sw, cap: 'butt', ef: 'zeichnen' }, extra));
      rows.forEach((x, i) => {
        const r = r0 - i * (laneW + 8), hl = hebe === x.name, col = hl ? T.c.accent : GS.mix(T.c.primary, T.c.bg, hebe ? 0.45 : 0.12 * i);
        B.circle({ id: 'sb:' + i, cx, cy, r, fill: null, stroke: GS.mix(T.c.line, T.c.bg, 0.4), sw: laneW, st: 0, dim: false, role: 'raster' });
        const zeit = uhr(x.v) + '–' + uhr(x.b), tip = GS.tip(x.name, [x.o ? B.t('{z} Ortszeit, {b} {zz}', { z: zeit, b: uhr(x.a) + '–' + uhr(x.a + x.d), zz: zz || B.t('Bezugszeit') }) : zeit, B.tn(GS.round(x.d, 1), '{n} Stunde', '{n} Stunden')]);
        ringBogen('sl:' + i, r, x.a, x.a + x.d, col, laneW, { st: stS(i), ord: i, kat: x.name, grp: 's' + i, tip, bind: D.cellBind(x.r, B, 'von') });
        const p = pol(x.a + Math.min(0.5, x.d / 2) * 0 + 0.0, r), q = pol(x.a, r), nr = String(i + 1);
        B.circle({ id: 'sn:' + i, cx: q[0], cy: q[1], r: Math.max(13, laneW / 2 + 2), fill: T.c.bg, stroke: col, sw: 3, st: stS(i), ord: i + 0.5, ef: 'wachsen', wvon: 0, kat: x.name, grp: 's' + i, tip });
        B.text({ id: 'snt:' + i, x: q[0] - 14, y: q[1], vAnchor: 'middle', w: 28, text: nr, size: sm, weight: 700, color: hl ? 'accentText' : 'title', align: 'center', st: stS(i), ord: i + 0.6, ef: 'einblenden', kat: x.name, grp: 's' + i, maxLines: 1 });
        void p;
      });
      /* Abdeckung außen, Lücken kritisch gestrichelt */
      const kr = T.status.kritisch;
      deck.forEach(([a, b], k) => ringBogen('ab:' + k, rC, a, b, T.c.text, wC, { st: stC, ord: k, tip: GS.tip(B.t('abgedeckt'), [uhr(a) + '–' + uhr(b)]) }));
      luecken.forEach(([a, b], k) => {
        ringBogen('lk:' + k, rC, a, b, kr, wC * 0.7, { st: stC, ord: 10 + k, dash: 'fein', tip: GS.tip(B.t('Lücke'), [uhr(a) + '–' + uhr(b), B.tn(GS.round(b - a, 1), '{n} Stunde', '{n} Stunden')]) });
      });
      /* Mitte: abgedeckte Stunden */
      const mt = GS.fmt(GS.round(stdDeck, 1), stdDeck % 1 ? 1 : 0) + ' h', mw = R * 0.62;
      const mg = Math.min(gross, R * 0.3);
      B.text({ id: 'mz', x: cx - mw, y: cy - mg * 0.98, w: mw * 2, text: mt, size: mg, weight: 700, color: 'title', align: 'center', st: stC, ef: 'einblenden', maxLines: 1 });
      B.text({ id: 'mzt', x: cx - mw, y: cy + mg * 0.32, w: mw * 2, text: B.t('von 24 Stunden abgedeckt'), size: sm, color: 'muted', align: 'center', st: stC, ef: 'einblenden', maxLines: 2 });
      /* Ereignisse auf dem Ring zwischen Ziffern und Abdeckung */
      const evIds = [], lIds = [];
      EV.forEach((e, k) => { const p = pol(e.h, rE), id = 'ev:' + k; (e.luecke ? lIds : evIds).push(id); B.circle({ id, cx: p[0], cy: p[1], r: 8, fill: e.luecke ? kr : T.c.title, stroke: T.c.bg, sw: 2.5, st: stE, ord: e.h, ef: 'wachsen', wvon: 0, tip: GS.tip(e.name || evN, [uhr(e.h) + (zz ? ' ' + zz : ''), e.luecke ? B.t('in einer Lücke') : B.t('in besetzter Zeit')]) }); });
      /* Liste rechts */
      const lx = box.x + box.w - listW; let y = box.y + 4;
      B.text({ id: 'lt', x: lx, y, w: listW, text: zz ? B.t('Besetzung in {z}', { z: zz }) : B.t('Besetzung'), size: sm, weight: 700, color: 'muted', st: alles ? 0 : 2, ef: 'einblenden', maxLines: 1 }); y += sm * 1.7;
      rows.forEach((x, i) => {
        const hl = hebe === x.name, col = hl ? T.c.accent : GS.mix(T.c.primary, T.c.bg, hebe ? 0.45 : 0.12 * i), zt = uhr(x.a) + '–' + uhr(x.a + x.d);
        B.circle({ id: 'ln:' + i, cx: lx + 14, cy: y + lab * 0.62, r: 13, fill: T.c.bg, stroke: col, sw: 3, st: stS(i), ord: i, ef: 'wachsen', wvon: 0 });
        B.text({ id: 'lnt:' + i, x: lx, y: y + lab * 0.62, vAnchor: 'middle', w: 28, text: String(i + 1), size: sm, weight: 700, color: hl ? 'accentText' : 'title', align: 'center', st: stS(i), ord: i, ef: 'einblenden', maxLines: 1 });
        B.text({ id: 'lr:' + i, x: lx + 40, y, w: listW - 40 - GS.textW(zt, lab, 700, T) - 16, text: x.name, size: lab, weight: hl ? 700 : 400, color: hl ? 'accentText' : 'text', st: stS(i), ord: i, ef: 'einblenden', maxLines: 1, bind: D.cellBind(x.r, B, 'name') });
        B.text({ id: 'lz:' + i, x: lx, y, w: listW, text: zt, size: lab, weight: 700, color: 'title', align: 'right', st: stS(i), ord: i, ef: 'einblenden', maxLines: 1 });
        y += lab * 1.35;
        if (x.o) { B.text({ id: 'lo:' + i, x: lx + 40, y, w: listW - 40, text: B.t('vor Ort {z}, Versatz {o} Stunden', { z: uhr(x.v) + '–' + uhr(x.b), o: GS.fmtS(x.o, x.o % 1 ? 1 : 0) }), size: sm, color: 'muted', st: stS(i), ord: i, ef: 'einblenden', maxLines: 1 }); y += sm * 1.35; }
        y += 10;
      });
      y += 14;
      if (luecken.length) {
        const lt = luecken.map(([a, b]) => uhr(a) + '–' + uhr(b)).join(', '), lh = GS.sum(luecken.map(([a, b]) => b - a));
        B.text({ id: 'll', x: lx, y, w: listW, text: B.tn(luecken.length, 'Lücke: {l}', 'Lücken: {l}', { l: lt }) + ' (' + B.tn(GS.round(lh, 1), '{n} Stunde', '{n} Stunden') + ')', size: lab, weight: 700, color: 'negText', st: stC, ef: 'einblenden', maxLines: 2 }); y += lab * 1.35 * (GS.textW(lt, lab, 700, T) > listW * 0.6 ? 2 : 1) + 14;
      } else { B.text({ id: 'll', x: lx, y, w: listW, text: B.t('Rund um die Uhr abgedeckt.'), size: lab, weight: 700, color: 'posText', st: stC, ef: 'einblenden', maxLines: 1 }); y += lab * 1.35 + 14; }
      if (EV.length) {
        B.text({ id: 'le', x: lx, y, w: listW, text: luecken.length ? B.t('{e}: {k} von {n} fielen in eine Lücke.', { k: GS.fmt(nL, 0), n: GS.fmt(EV.length, 0), e: grossAnfang(evN) }) : B.t('{e}: alle {n} in besetzter Zeit.', { n: GS.fmt(EV.length, 0), e: grossAnfang(evN) }), size: lab, color: 'text', st: luecken.length ? stL : stE, ef: 'einblenden', maxLines: 3 });
        const lg = y + lab * 1.35 * Math.min(3, Math.ceil(GS.textW(B.t('{e}: {k} von {n} fielen in eine Lücke.', { k: '00', n: '00', e: evN }), lab, 400, T) / listW)) + 16;
        B.circle({ id: 'lg:e', cx: lx + 9, cy: lg + sm * 0.62, r: 8, fill: T.c.title, st: stE, dim: false, role: 'legende' });
        B.text({ id: 'lg:et', x: lx + 26, y: lg, w: listW / 2 - 30, text: B.t('in besetzter Zeit'), size: sm, color: 'muted', st: stE, dim: false, role: 'legende', maxLines: 1 });
        if (luecken.length) { B.circle({ id: 'lg:l', cx: lx + listW / 2 + 9, cy: lg + sm * 0.62, r: 8, fill: kr, st: stE, dim: false, role: 'legende' }); B.text({ id: 'lg:lt', x: lx + listW / 2 + 26, y: lg, w: listW / 2 - 30, text: B.t('in einer Lücke'), size: sm, color: 'muted', st: stE, dim: false, role: 'legende', maxLines: 1 }); }
      }
      if (!alles && luecken.length && EV.length) B.hebe(5, lIds.concat(luecken.map((l, k) => 'lk:' + k), ['ll', 'le']));
      if (!alles && hebe) B.hebe(2, ['sl:', 'sn:', 'snt:', 'ln:', 'lnt:', 'lr:', 'lz:', 'lo:'].map((p) => p + rows.findIndex((x) => x.name === hebe)));
    }
  });

  /* ================================================================ Ereignisse nach Datum und Größe (Blasenleiste) */
  GS.modul({
    key: 'blasenleiste', gruppe: 'verteilung', name: 'Ereignisse nach Datum und Größe (Blasenleiste)', symbol: 'vorfall',
    kurz: 'Jedes Ereignis ist ein Kreis an seinem Datum, die Fläche zeigt die Größe; Kreise weichen einander aus, wahlweise in Bahnen je Gruppe. Die größten werden benannt, darüber läuft auf Wunsch die aufsummierte Menge, die zeigt, welche Einzelereignisse das Gesamtbild bestimmen.',
    daten: { spalten: [{ k: 'name', label: 'Ereignis', typ: 'text' }, { k: 'datum', label: 'Datum (JJJJ-MM-TT)', typ: 'text' }, { k: 'wert', label: 'Größe', typ: 'zahl' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'anordnung', typ: 'auswahl', label: 'Anordnung', std: 'auto', opt: [['auto', 'Automatisch'], ['bahnen', 'Eine Bahn je Gruppe'], ['gemeinsam', 'Alle auf einer Achse']] },
      { k: 'top', typ: 'zahl', label: 'Größte benennen', std: 5 }, { k: 'kumuliert', typ: 'bool', label: 'Aufsummierte Menge zeigen', std: true },
      { k: 'hebe', typ: 'text', label: 'Ereignis oder Gruppe hervorheben', std: '' }],
    plaene: [['std', 'Achse, Ereignisse nach Datum, größte, Summe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Lecks bei Dienstleistern machen zwei Drittel aller betroffenen Datensätze seit 2023 aus',
      untertitel: 'Gemeldete Datenlecks bei Dienstleistern nach Bekanntwerden und Bereich, Größe nach betroffenen Datensätzen in Mio.',
      quelle: 'Meldungen der Dienstleister, Beispieldaten',
      felder: { einheit: 'Mio.', anordnung: 'auto', top: 3, kumuliert: true },
      daten: { spalten: [{ k: 'name', label: 'Dienstleister', typ: 'text' }, { k: 'datum', label: 'Bekannt seit', typ: 'text' }, { k: 'wert', label: 'Mio. Datensätze', typ: 'zahl' }, { k: 'gruppe', label: 'Bereich', typ: 'text' }],
        zeilen: [['Hosting-Anbieter', '2024-05-14', 420, 'Cloud und Hosting'], ['Messenger-Dienst', '2025-02-03', 260, 'Kommunikation'], ['Zahlungsabwickler', '2023-09-21', 180, 'Zahlungsverkehr'],
          ['E-Mail-Anbieter', '2023-03-08', 64, 'Kommunikation'], ['Backup-Dienst', '2025-10-27', 52, 'Cloud und Hosting'], ['Kartenterminal-Betreiber', '2024-11-12', 45, 'Zahlungsverkehr'],
          ['Lohnbuchhaltung', '2024-02-19', 38, 'Personal'], ['Videokonferenz-Dienst', '2023-12-05', 33, 'Kommunikation'], ['Bewerberportal', '2025-06-16', 30, 'Personal'], ['Archivdienst', '2023-06-28', 28, 'Cloud und Hosting'],
          ['Inkasso-Dienst', '2026-03-09', 25, 'Zahlungsverkehr'], ['Newsletter-Dienst', '2024-08-22', 22, 'Kommunikation'], ['Reisebuchung', '2025-04-02', 20, 'Personal'], ['Ticketsystem', '2026-01-20', 18, 'Cloud und Hosting'],
          ['Abrechnungsdienst', '2023-01-17', 17, 'Zahlungsverkehr'], ['Callcenter', '2026-06-11', 15, 'Kommunikation'], ['Zeiterfassung', '2025-12-01', 13, 'Personal'], ['Druckdienstleister', '2026-08-25', 10, 'Cloud und Hosting']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, alles = plan === 'alles', ein = D.einheit(B);
      const rows = D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, name: String(r.name || ''), t: datum(r.datum), v: GS.num(r.wert), gr: String(r.gruppe == null ? '' : r.gruppe).trim() })).filter((x) => x.t != null && isFinite(x.v) && x.v > 0);
      if (!rows.length) return B.warnung('Keine Ereignisse mit gültigem Datum (JJJJ-MM-TT) und Größe über null.');
      const gruppen = []; rows.forEach((x) => { if (x.gr && !gruppen.includes(x.gr)) gruppen.push(x.gr); });
      const anord = B.f('anordnung', 'auto'), bahnen = anord === 'bahnen' ? gruppen.length > 0 : anord === 'auto' ? gruppen.length >= 2 && gruppen.length <= 6 : false;
      const hebeRoh = B.f('hebe', ''), hebeG = hebeRoh && gruppen.includes(hebeRoh) ? hebeRoh : '', hebe = hebeG ? '' : D.hebeTreffer(B, hebeRoh, rows.map((x) => x.name));
      const dec = D.dec(B, rows.map((x) => x.v)), kum = B.f('kumuliert', true) !== false, nTop = GS.clamp(Math.round(B.fn('top', 5)), 0, rows.length), summe = GS.sum(rows.map((x) => x.v));
      const tMin = GS.min(rows.map((x) => x.t)), tMax = GS.max(rows.map((x) => x.t)), j0 = new Date(tMin).getUTCFullYear(), j1 = new Date(tMax).getUTCFullYear() + 1;
      const tA = Date.UTC(j0, 0, 1), tB = Date.UTC(j1, 0, 1);
      const linksW = bahnen ? Math.min(300, Math.max(...gruppen.map((gn) => GS.textW(gn, lab, 700, T))) + 24) : 0;
      const kumH = kum ? Math.min(150, box.h * 0.2) : 0, achsH = sm * 1.6 + 10, legH = 52;
      const x0 = box.x + linksW, x1 = box.x + box.w - (kum ? 30 : 10), X = GS.lin(tA, tB, x0, x1);
      const yS0 = box.y + kumH + (kum ? 26 : 0), yS1 = box.y + box.h - achsH - sm * 1.5 - legH;
      const nB = bahnen ? gruppen.length : 1, bH = (yS1 - yS0) / nB, vmax = GS.max(rows.map((x) => x.v));
      const rMax = Math.max(14, Math.min(bH * (bahnen ? 0.62 : 0.3), (x1 - x0) * 0.06, 110)), R = (v) => Math.max(5, rMax * Math.sqrt(v / vmax));
      const st1 = alles ? 0 : 1, st2 = alles ? 0 : 2, st3 = alles ? 0 : 3, st4 = alles ? 0 : 4;
      if (!alles) { B.schritt(1, B.t('Zeitachse')); B.schritt(2, B.t('Ereignisse nach Datum')); if (nTop) B.schritt(3, B.tn(nTop, 'Das größte', 'Die {n} größten')); if (kum) B.schritt(4, B.t('Aufsummiert')); }
      /* Achse mit Jahren, Bahnen */
      for (let j = j0; j <= j1; j++) { const x = X(Date.UTC(j, 0, 1)); B.line({ id: 'gj:' + j, x1: x, y1: yS0 - 6, x2: x, y2: yS1 + 6, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster' }); if (j < j1) { const xm = X(Date.UTC(j, 6, 1)); B.text({ id: 'xj:' + j, x: xm - 40, y: yS1 + 14, w: 80, text: String(j), size: sm, weight: 700, color: 'muted', align: 'center', st: 0, dim: false, role: 'achse', maxLines: 1 }); } }
      B.line({ id: 'xa', x1: x0, y1: yS1 + 6, x2: x1, y2: yS1 + 6, stroke: 'lineStrong', sw: 2, st: 0, dim: false, role: 'achse' });
      const bahnY = (gr) => (bahnen ? yS0 + (gruppen.indexOf(gr) + 0.5) * bH : (yS0 + yS1) / 2);
      if (bahnen) gruppen.forEach((gn, k) => {
        const hl = hebeG === gn; if (k) B.line({ id: 'bl:' + k, x1: box.x, y1: yS0 + k * bH, x2: x1, y2: yS0 + k * bH, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' });
        B.text({ id: 'bn:' + k, x: box.x, y: yS0 + (k + 0.5) * bH, vAnchor: 'middle', w: linksW - 16, text: gn, size: lab, weight: 700, color: hl ? 'accentText' : 'text', st: st1, ord: k, ef: 'einblenden', maxLines: 2 });
        B.line({ id: 'bm:' + k, x1: x0, y1: yS0 + (k + 0.5) * bH, x2: x1, y2: yS0 + (k + 0.5) * bH, stroke: 'line', sw: 2, st: st1, dim: false, role: 'raster' });
      });
      /* Kreise ausweichen lassen: große zuerst, jeweils so nah an der Mittellinie wie möglich */
      const plaziert = [];
      rows.slice().sort((a, b) => b.v - a.v).forEach((x) => {
        x.r = R(x.v); x.cx = X(x.t); const m = bahnY(x.gr), lo = bahnen ? yS0 + gruppen.indexOf(x.gr) * bH : yS0, hi = lo + (bahnen ? bH : yS1 - yS0);
        const frei = (cy) => plaziert.every((p) => Math.hypot(p.cx - x.cx, p.cy - cy) >= p.r + x.r + 3);
        let best = m; for (let d = 0; d < (hi - lo); d += 2) { const c = [m - d, m + d].find((cy) => cy - x.r >= lo - 2 && cy + x.r <= hi + 2 && frei(cy)); if (c != null) { best = c; break; } }
        x.cy = best; plaziert.push(x);
      });
      const top = rows.slice().sort((a, b) => b.v - a.v).slice(0, nTop), anteilTop = GS.sum(top.map((x) => x.v)) / summe;
      const col = (x) => (hebe === x.name || (hebeG && hebeG === x.gr) ? T.c.accent : top.includes(x) ? T.c.primary : GS.mix(T.c.primary, T.c.bg, 0.45));
      rows.slice().sort((a, b) => a.t - b.t).forEach((x, k) => {
        const i = rows.indexOf(x), dt = new Date(x.t), ds = GS.fmt(dt.getUTCDate(), 0) + '.' + GS.fmt(dt.getUTCMonth() + 1, 0) + '.' + dt.getUTCFullYear();
        B.circle({ id: 'bk:' + i, cx: x.cx, cy: x.cy, r: x.r, fill: col(x), stroke: T.c.bg, sw: 2, op: 0.92, st: st2, ord: k, ef: 'wachsen', wvon: 0, kat: x.gr || x.name, grp: 'b' + i, tip: GS.tip(x.name, [ds, fz(x.v, dec, ein), x.gr, B.t('Anteil an allen: {p}', { p: D.pz(x.v / summe * 100, 1) })]), bind: D.cellBind(x.r, B, 'wert') });
      });
      /* Namen der größten mit Wert, frei neben dem Kreis */
      const belegt = rows.map((x) => ({ x: x.cx - x.r, y: x.cy - x.r, w: 2 * x.r, h: 2 * x.r })), lIds = [];
      const bereich = { x: box.x + linksW - 10, y: yS0 - 10, w: box.w - linksW + 10, h: yS1 - yS0 + 16 };
      top.forEach((x, k) => {
        const i = rows.indexOf(x), t1 = x.name, t2 = fz(x.v, dec, ein), tw = Math.max(GS.textW(t1, sm, 700, T), GS.textW(t2, sm, 400, T)) + 10, th = sm * 1.3 * 2, sei = ['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu'];
        const eig = belegt.findIndex((b) => Math.abs(b.x + b.w / 2 - x.cx) < 0.01 && Math.abs(b.y + b.h / 2 - x.cy) < 0.01); const ohne = belegt.filter((b, j) => j !== eig);
        const kand = S.umMarke(x.cx, x.cy, x.r + 4, tw, th, sei).concat(S.umMarke(x.cx, x.cy, x.r + 4 + sm * 1.4, tw, th, sei));
        const b = kand.find((bb) => bb.x >= bereich.x && bb.y >= bereich.y && bb.x + bb.w <= bereich.x + bereich.w && bb.y + bb.h <= bereich.y + bereich.h && S.frei(ohne, bb)); if (!b) return; belegt.push(b);
        const base = { st: st3, ord: k, kat: x.gr || x.name, grp: 'b' + i };
        B.text(Object.assign({ id: 'bt:' + i, x: b.x, y: b.y, w: tw, text: t1, size: sm, weight: 700, color: hebe === x.name ? 'accentText' : 'title', fill: T.c.bg, rx: 3, ef: 'einblenden', maxLines: 1, align: b.x + tw <= x.cx ? 'right' : b.x >= x.cx ? 'left' : 'center' }, base));
        B.text(Object.assign({ id: 'bv:' + i, x: b.x, y: b.y + sm * 1.3, w: tw, text: t2, size: sm, color: 'text', fill: T.c.bg, rx: 3, ef: 'einblenden', maxLines: 1, align: b.x + tw <= x.cx ? 'right' : b.x >= x.cx ? 'left' : 'center' }, base));
        lIds.push('bk:' + i, 'bt:' + i, 'bv:' + i);
      });
      if (nTop && !alles) B.hebe(3, lIds);
      /* Größenlegende und Aussage unten */
      /* Legendenkreis höchstens 22 Pixel Radius, Wert gerundet nach unten */
      const lvRoh = vmax * Math.min(0.5, Math.pow(22 / rMax, 2)), lvE = Math.pow(10, Math.floor(Math.log10(lvRoh))), lv = [5, 2, 1].map((m) => m * lvE).find((v) => v <= lvRoh) || lvE, lr = R(lv);
      const lyM = box.y + box.h - legH / 2, ly = lyM - sm * 0.65;
      B.circle({ id: 'lg:k', cx: box.x + 24, cy: lyM, r: lr, fill: GS.mix(T.c.primary, T.c.bg, 0.45), stroke: null, st: 0, dim: false, role: 'legende' });
      const lt = B.t('Kreisfläche nach Größe: dieser Kreis entspricht {v}', { v: fz(lv, 0, ein) }), ltw = GS.textW(lt, sm, 400, T) + 8, lr2 = 24;
      B.text({ id: 'lg:t', x: box.x + 24 + lr2 + 14, y: ly, w: ltw, text: lt, size: sm, color: 'muted', st: 0, dim: false, role: 'legende', maxLines: 1 });
      if (nTop) B.text({ id: 'satz', x: box.x + 24 + lr2 + 14 + ltw + 30, y: ly, w: box.w - 24 - lr2 - 14 - ltw - 30, text: B.tn(nTop, 'Das größte Ereignis steht für {p} der Gesamtmenge.', 'Die {n} größten Ereignisse stehen für {p} der Gesamtmenge.', { p: D.pz(anteilTop * 100, 0) }), size: sm, weight: 700, color: 'text', st: st3, ord: nTop, ef: 'einblenden', maxLines: 1 });
      /* Aufsummierte Menge als Treppe über allem */
      if (kum) {
        const S0 = rows.slice().sort((a, b) => a.t - b.t), Yk = GS.lin(0, summe, box.y + kumH, box.y + sm * 1.6);
        let acc = 0; const pts = [[x0, Yk(0)]]; S0.forEach((x) => { pts.push([X(x.t), Yk(acc)]); acc += x.v; pts.push([X(x.t), Yk(acc)]); }); pts.push([x1, Yk(acc)]);
        B.poly({ id: 'ku:f', pts: pts.concat([[x1, Yk(0)], [x0, Yk(0)]]), closed: true, fill: GS.mix(T.c.primary, T.c.bg, 0.85), stroke: null, st: st4, ef: 'aufdecken', ori: 'links', role: 'flaeche' });
        B.poly({ id: 'ku:l', pts, closed: false, fill: null, stroke: 'primary', sw: 3.5, st: st4, ef: 'zeichnen' });
        B.line({ id: 'ku:0', x1: x0, y1: Yk(0), x2: x1, y2: Yk(0), stroke: 'line', sw: 1.5, st: st4, dim: false, role: 'raster' });
        const et = B.t('zusammen {v}', { v: fz(summe, dec, ein) }), ew = GS.textW(et, sm, 700, T) + 10;
        B.text({ id: 'ku:t', x: x1 - ew, y: Yk(summe) - sm * 1.45, w: ew, text: et, size: sm, weight: 700, color: 'title', align: 'right', st: st4, ef: 'einblenden', dl: 0.5, maxLines: 1 });
        B.text({ id: 'ku:k', x: x0, y: box.y, w: Math.max(200, x1 - x0 - ew - 30), text: B.t('Aufsummiert seit {j}', { j: String(j0) }), size: sm, weight: 700, color: 'muted', st: st4, ef: 'einblenden', maxLines: 1 });
        /* größte Sprünge markieren */
        top.slice(0, 3).forEach((x, k) => { const i = rows.indexOf(x); let a2 = 0; S0.forEach((y2) => { if (y2.t < x.t || (y2.t === x.t && rows.indexOf(y2) < i)) a2 += y2.v; }); B.line({ id: 'ku:s' + k, x1: X(x.t), y1: Yk(a2), x2: X(x.t), y2: Yk(a2 + x.v), stroke: 'accent', sw: 5, st: st4, ord: 1 + k, ef: 'zeichnen', dim: false, tip: GS.tip(x.name, [fz(x.v, dec, ein)]) }); });
      }
    }
  });
})();
