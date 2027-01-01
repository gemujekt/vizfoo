/* vizfoo · Module: Projekte, Risiko und Strategie (Teil 1)
   Earned Value, Meilensteintrend, Netzplan, Programmstatus, OKR, Szenariomatrix, SWOT mit TOWS, Umfeldanalyse. */
'use strict';

(() => {
  const S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const STW = { gut: 'im Plan', warnung: 'gefährdet', kritisch: 'kritisch', offen: 'offen' };
  const STOPT = [['gut', 'im Plan'], ['warnung', 'gefährdet'], ['kritisch', 'kritisch'], ['offen', 'offen']];
  const st3 = (v, gut, warn, hoch) => (hoch === false ? (v <= gut ? 'gut' : v <= warn ? 'warnung' : 'kritisch') : (v >= gut ? 'gut' : v >= warn ? 'warnung' : 'kritisch'));
  /* Markenformen als zweites Unterscheidungsmerkmal */
  const FORMEN = ['kreis', 'quadrat', 'raute', 'dreieck'];
  const marke = (B, id, form, x, y, s, col, base, hohl) => {
    const f = hohl ? 'bg' : col, st = hohl ? col : 'bg', sw = hohl ? 3 : 1.5, b = Object.assign({ ef: 'wachsen', wvon: 0 }, base);
    if (form === 'kreis') B.circle(Object.assign({}, b, { id, cx: x, cy: y, r: s, fill: f, stroke: st, sw }));
    else if (form === 'quadrat') B.rect(Object.assign({}, b, { id, x: x - s * 0.9, y: y - s * 0.9, w: s * 1.8, h: s * 1.8, fill: f, stroke: st, sw }));
    else if (form === 'raute') B.poly(Object.assign({}, b, { id, pts: [[x, y - s * 1.25], [x + s * 1.25, y], [x, y + s * 1.25], [x - s * 1.25, y]], closed: true, fill: f, stroke: st, sw }));
    else B.poly(Object.assign({}, b, { id, pts: [[x, y - s * 1.2], [x + s * 1.2, y + s * 0.9], [x - s * 1.2, y + s * 0.9]], closed: true, fill: f, stroke: st, sw }));
  };
  GS.A.marke = marke; GS.A.FORMEN = FORMEN;

  /* ================================================================ 110 Earned Value */
  GS.modul({
    key: 'earnedvalue', gruppe: 'plan', name: 'Earned-Value-Analyse mit Prognose', symbol: 'kennzahl',
    kurz: 'Plan-, Fertigstellungs- und Istkosten kumuliert, Abweichungen am Stichtag als Klammern, Prognose der Gesamtkosten und des Endtermins, Kennzahlen CPI, SPI, EAC und VAC.',
    daten: { spalten: [{ k: 'monat', label: 'Monat', typ: 'text' }, { k: 'pv', label: 'Plankosten (PV)', typ: 'zahl' }, { k: 'ev', label: 'Fertigstellungswert (EV)', typ: 'zahl' }, { k: 'ac', label: 'Istkosten (AC)', typ: 'zahl' }] },
    felder: [{ k: 'bac', typ: 'zahl', label: 'Gesamtbudget (BAC)', std: '', hilfe: 'leer = letzter Planwert' }, { k: 'einheit', typ: 'text', label: 'Einheit', std: 'Mio. Euro' }, { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: 1 }],
    plaene: [['std', 'Plan, Leistung, Kosten, Abweichung, Prognose'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Bei gleicher Effizienz kostet das Programm 5,6 statt 4,8 Mio. Euro und endet zweieinhalb Monate später', untertitel: 'Programm Zero Trust, kumulierte Werte in Mio. Euro, Stichtag Ende Juli 2026', quelle: 'Projektcontrolling, Beispieldaten', felder: { bac: 4.8 },
      daten: { spalten: [{ k: 'monat', label: 'Monat', typ: 'text' }, { k: 'pv', label: 'Plankosten (PV)', typ: 'zahl' }, { k: 'ev', label: 'Fertigstellungswert (EV)', typ: 'zahl' }, { k: 'ac', label: 'Istkosten (AC)', typ: 'zahl' }],
        zeilen: [['Jan', 0.15, 0.12, 0.14], ['Feb', 0.4, 0.33, 0.4], ['Mär', 0.75, 0.62, 0.74], ['Apr', 1.2, 1.0, 1.17], ['Mai', 1.7, 1.42, 1.65], ['Jun', 2.25, 1.88, 2.17], ['Jul', 2.8, 2.32, 2.71], ['Aug', 3.3, '', ''], ['Sep', 3.8, '', ''], ['Okt', 4.2, '', ''], ['Nov', 4.55, '', ''], ['Dez', 4.8, '', '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), n = rows.length; if (n < 2) return B.warnung('Mindestens zwei Perioden nötig.');
      const num = (k) => rows.map((r) => GS.zahlLesen(r[k])), PV = num('pv'), EV = num('ev'), AC = num('ac');
      let t = -1; rows.forEach((_, i) => { if (EV[i] != null && AC[i] != null) t = i; }); if (t < 0) return B.warnung('Kein Stichtag: Fertigstellungswert und Istkosten fehlen.');
      if (PV[t] == null) return B.warnung('Am Stichtag fehlt der Planwert.');
      const ein = B.f('einheit', ''), d = B.fn('dec', 1), lab = B.fs('label'), sm = B.fs('klein'), F = (v) => GS.fmt(v, d), FS = (v) => GS.fmtS(v, d);
      const bac = leer(B.f('bac', '')) ? GS.max(PV.filter((v) => v != null)) : B.fn('bac', 0);
      const cpi = EV[t] / Math.max(1e-9, AC[t]), spi = EV[t] / Math.max(1e-9, PV[t]), eac = bac / Math.max(1e-9, cpi), vac = bac - eac, cv = EV[t] - AC[t], sv = EV[t] - PV[t];
      const nEnd = n - 1, tE = Math.max(nEnd, (nEnd + 1) / Math.max(0.05, spi) - 1), xMax = Math.ceil(tE);
      B.legende([{ name: B.t('Plan (PV)'), color: T.c.lineStrong, marker: 'linie' }, { name: B.t('Fertigstellungswert (EV)'), color: T.c.primary, marker: 'kreis' }, { name: B.t('Istkosten (AC)'), color: T.c.text, marker: 'rahmen' }, { name: B.t('Prognose'), color: T.c.neg, marker: 'linie' }]);
      const box = B.box, panelW = 340, x0 = box.x + 70, x1 = box.x + box.w - panelW - 230, top = box.y + lab * 1.6, bot = box.y + box.h - lab * 1.8;
      const [lo, hi] = GS.nice(0, Math.max(bac, eac, GS.max(AC.filter((v) => v != null))), 5), ys = GS.lin(lo, hi, bot, top), xs = GS.lin(0, xMax, x0, x1);
      const plan = B.plan === 'std', s = (k) => (plan ? k : 0);
      if (plan) ['Plan', 'Fertigstellungswert', 'Istkosten', 'Abweichungen', 'Prognose'].forEach((x, i) => B.schritt(i, B.t(x)));
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {});
      B.line({ id: 'ax', x1: x0 - 8, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      rows.forEach((r, i) => B.text({ id: 'x:' + i, x: xs(i), y: bot + 10, anchor: 'middle', text: String(r.monat), size: sm, color: i === t ? 'text' : 'muted', weight: i === t ? 700 : 400, st: 0, dim: false, role: 'achse', bind: GS.D.cellBind(r, B, 'monat') }));
      const ref = (id, y, col, txt, st) => { B.line({ id, x1: x0, y1: ys(y), x2: x1 + 20, y2: ys(y), stroke: col, sw: 2, dash: 'fein', st, dim: false, role: 'referenz', ef: 'aufdecken', ori: 'links' }); B.text({ id: id + ':t', x: x1 + 28, y: ys(y), vAnchor: 'middle', w: 200, text: txt, size: sm, weight: 700, color: col === 'grenze' ? 'negText' : 'muted', maxLines: 2, st, dim: false }); };
      ref('bac', bac, 'lineStrong', B.t('Budget (BAC) {v}', { v: F(bac) }), 0);
      const kurve = (id, V, bis, col, sw, dash, form, st, name) => {
        const pts = V.map((v, i) => (v == null || i > bis ? null : [xs(i), ys(v)])).filter(Boolean);
        B.poly({ id, pts, stroke: col, sw, dash, st, ef: 'zeichnen', grp: id, tip: GS.tip(name, V.map((v, i) => (v == null || i > bis ? null : rows[i].monat + ': ' + GS.mitEinheit(F(v), ein)))) });
        if (form) pts.forEach((p, i) => marke(B, id + ':' + i, form, p[0], p[1], 6, GS.farbe(T, col), { st, ord: 1 + i * 0.01, dl: 0.5, grp: id, bind: GS.D.cellBind(rows[i], B, id) }));
        return pts[pts.length - 1];
      };
      const pE = kurve('pv', PV, n - 1, 'lineStrong', 3, 'dash', null, 0, B.t('Plankosten (PV)'));
      const eE = kurve('ev', EV, t, 'primary', 4, null, 'kreis', s(1), B.t('Fertigstellungswert (EV)'));
      const aE = kurve('ac', AC, t, 'text', 3, null, 'quadrat', s(2), B.t('Istkosten (AC)'));
      /* Stichtag und Abweichungsklammern */
      B.line({ id: 'tag', x1: xs(t), y1: top - lab * 0.4, x2: xs(t), y2: bot, stroke: 'lineStrong', sw: 1.5, dash: 'fein', st: s(1), dim: false, role: 'referenz' });
      B.text({ id: 'tag:t', x: xs(t), y: top - lab * 1.5, anchor: 'middle', text: B.t('Stichtag {m}', { m: rows[t].monat }), size: sm, weight: 700, st: s(1), dim: false });
      const klammer = (id, xk, ya, yb, txt, rechts, col, st) => {
        B.line({ id, x1: xk, y1: ys(ya), x2: xk, y2: ys(yb), stroke: col, sw: 3, st, ef: 'aufdecken', ori: 'oben' });
        [ya, yb].forEach((v, q) => B.line({ id: id + ':' + q, x1: xk - 7, y1: ys(v), x2: xk + 7, y2: ys(v), stroke: col, sw: 3, st }));
        B.text({ id: id + ':t', x: rechts ? xk + 14 : xk - 14, y: (ys(ya) + ys(yb)) / 2, vAnchor: 'middle', anchor: rechts ? 'start' : 'end', text: txt, size: sm, weight: 700, color: col === 'grenze' ? 'negText' : 'text', st, fill: 'bg' });
      };
      klammer('cv', xs(t) + 22, EV[t], AC[t], B.t('Kosten {v}', { v: FS(cv) }), true, cv < 0 ? 'grenze' : 'text', s(3));
      klammer('sv', xs(t) - 22, EV[t], PV[t], B.t('Plan {v}', { v: FS(sv) }), false, sv < 0 ? 'grenze' : 'text', s(3));
      /* Prognose */
      ref('eac', eac, 'grenze', B.t('Prognose (EAC) {v}', { v: F(eac) }), s(4));
      B.line({ id: 'prog', x1: xs(t), y1: ys(AC[t]), x2: xs(tE), y2: ys(eac), stroke: 'text', sw: 3, dash: 'dash', st: s(4), ef: 'zeichnen' });
      marke(B, 'prog:e', 'raute', xs(tE), ys(eac), 9, T.c.neg, { st: s(4), dl: 0.6 });
      if (tE > nEnd + 0.05) { B.line({ id: 'ende', x1: xs(tE), y1: ys(eac) + 14, x2: xs(tE), y2: bot, stroke: 'grenze', sw: 1.5, dash: 'fein', st: s(4), dim: false }); B.text({ id: 'ende:t', x: xs(tE), y: bot + sm * 1.4 + 10, anchor: 'middle', text: B.t('Ende {v} Mon.', { v: GS.fmtS(tE - nEnd, 1) }), size: sm, weight: 700, color: 'negText', st: s(4), dim: false }); }
      /* Kennzahlpanel */
      const px = box.x + box.w - panelW, ph = (box.h - 3 * 14) / 4;
      [[B.t('Kosteneffizienz (CPI)'), GS.fmt(cpi, 2), st3(cpi, 1, 0.95), B.t('Wert je Euro'), 3],
       [B.t('Termintreue (SPI)'), GS.fmt(spi, 2), st3(spi, 1, 0.95), spi < 1 ? B.t('{p} Leistung fehlen', { p: GS.mitEinheit(GS.fmt((1 - spi) * 100, 0), '%') }) : B.t('Leistung im Plan'), 3],
       [B.t('Prognose Gesamtkosten (EAC)'), GS.mitEinheit(F(eac), ein), st3(eac / bac, 1, 1.05, false), B.t('statt {v}', { v: GS.mitEinheit(F(bac), ein) }), 4],
       [B.t('Abweichung am Ende (VAC)'), GS.mitEinheit(FS(vac), ein), st3(vac / bac, 0, -0.05), B.t('{p} des Budgets', { p: GS.mitEinheit(GS.fmtS(vac / bac * 100, 0), '%') }), 4]].forEach(([tt, v, stt, sub, sk], i) => {
        const y = box.y + i * (ph + 14), base = { st: s(sk), ord: i };
        B.rect(Object.assign({}, base, { id: 'k:' + i, x: px, y, w: panelW, h: ph, fill: 'panel2', rx: 4 }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':t', x: px + 16, y: y + 10, w: panelW - 32, text: tt, size: sm, color: 'muted', maxLines: 1 }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':v', x: px + 16, y: y + 10 + sm * 1.3, w: panelW - 80, text: v, size: B.fs(34), weight: 700, color: 'title', maxLines: 1, dl: 0.1 }));
        GS.statusMarke(B, 'k:' + i + ':s', px + panelW - 32, y + 10 + sm * 1.3 + 20, stt, Object.assign({}, base, { dl: 0.2 }), 12);
        B.text(Object.assign({}, base, { id: 'k:' + i + ':u', x: px + 16, y: y + ph - sm * 1.5, w: panelW - 130, text: sub, size: sm, maxLines: 1, dl: 0.2 }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':w', x: px + panelW - 16, y: y + ph - sm * 1.5, anchor: 'end', text: B.t(STW[stt]), size: sm, weight: 700, color: stt === 'kritisch' ? 'negText' : 'text', dl: 0.2 }));
      });
      if (plan) B.hebe(3, ['cv', 'sv', 'cv:t', 'sv:t', 'k:0', 'k:1']); if (plan) B.hebe(4, ['eac', 'prog', 'prog:e', 'k:2', 'k:3']);
    }
  });

  /* ================================================================ 111 Meilensteintrendanalyse */
  GS.modul({
    key: 'mta', gruppe: 'plan', name: 'Meilensteintrendanalyse', symbol: 'roadmap',
    kurz: 'Prognostizierte Termine je Berichtszeitpunkt im Dreieck mit Diagonale; steigende Linien zeigen Verschiebungen, erreichte Meilensteine enden auf der Diagonale.',
    daten: { spalten: [{ k: 'meilenstein', label: 'Meilenstein', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'startMonat', typ: 'zahl', label: 'Erster Monat (1 bis 12)', std: 1 }, { k: 'startJahr', typ: 'zahl', label: 'Jahr des ersten Monats', std: 2026 }, { k: 'berichtStart', typ: 'zahl', label: 'Erster Bericht in Monat', std: 1 }, { k: 'abstand', typ: 'zahl', label: 'Abstand der Berichte in Monaten', std: 1 }, { k: 'hinweis', typ: 'text', label: 'Lesehinweis', std: 'Waagerecht: Termin stabil. Steigend: Termin rutscht.' }],
    plaene: [['bericht', 'Bericht für Bericht'], ['meilenstein', 'Meilenstein für Meilenstein'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Rollout und Abschaltung rutschen seit dem Frühjahr Monat für Monat, die Prüfung bleibt stabil', untertitel: 'Prognostizierter Termin je Meilenstein zu den monatlichen Statusberichten, Programm Identität 2026', quelle: 'Statusberichte, Beispieldaten',
      daten: { spalten: [{ k: 'meilenstein', label: 'Meilenstein', typ: 'text' }].concat(MON.slice(0, 9).map((m, i) => ({ k: 'b' + i, label: m, typ: 'zahl' }))),
        zeilen: [['Konzept abgenommen', 3, 3, 3, '', '', '', '', '', ''], ['Pilot gestartet', 5, 5, 6, 6, 6, 6, '', '', ''], ['Rollout Standorte', 8, 8, 9, 9, 10, 10, 11, 11, 12], ['Altverfahren abgeschaltet', 11, 11, 11, 12, 12, 13, 14, 14, 15], ['Prüfung bestanden', 13, 13, 13, 13, 13, 13, 13, 13, 13]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), C = B.reihen(); if (!rows.length || C.length < 2) return B.warnung('Mindestens zwei Berichte nötig.');
      const sm = B.fs('klein'), lab = B.fs('label'), m0 = B.fn('startMonat', 1) - 1, j0 = B.fn('startJahr', 2026), MAX = 240, b0 = GS.clamp(B.fn('berichtStart', 1), 1, MAX), abMax = Math.max(1, (MAX - b0) / (C.length - 1)), abW = Math.max(1, B.fn('abstand', 1)), ab = Math.min(abMax, abW);
      if (abW > abMax) B.warnung('Der Berichtszeitraum ist auf {n} Monate begrenzt: Abstand der Berichte prüfen.', { n: MAX });
      const mName = (m) => { const k = m0 + Math.round(m) - 1; return B.t('{m} {j}', { m: B.t(MON[((k % 12) + 12) % 12]), j: String(j0 + Math.floor(k / 12)).slice(2) }); };
      const bx = C.map((_, j) => b0 + j * ab), V = rows.map((r) => C.map((c) => GS.zahlLesen(r[c.k])));
      /* Termine sind Monatsnummern; 202607 oder eine Jahreszahl ist ein Eingabefehler und würde das Raster sprengen */
      let fern = 0; V.forEach((v) => v.forEach((x, j) => { if (x != null && (x > MAX || x < -MAX)) { v[j] = null; fern++; } }));
      if (fern) B.warnung(fern === 1 ? 'Ein Termin liegt mehr als {m} Monate entfernt und ist nicht dargestellt: Gemeint ist die Nummer des Monats ab dem Start.' : '{n} Termine liegen mehr als {m} Monate entfernt und sind nicht dargestellt: Gemeint ist die Nummer des Monats ab dem Start.', { n: fern, m: MAX });
      const M = Math.ceil(Math.max(GS.max([].concat(...V).filter((v) => v != null)), bx[bx.length - 1])) + 1;
      const box = B.box, listW = Math.max(440, box.w - box.h - 160), seite = Math.min(box.h - sm * 3, box.w - listW - 120), x0 = box.x + 90, y1 = box.y + seite, xs = GS.lin(1, M, x0, x0 + seite), ys = GS.lin(1, M, y1, box.y);
      const every = Math.max(1, Math.ceil(M / 9));
      for (let m = 1; m <= M; m++) { const on = (m - 1) % every === 0;
        B.line({ id: 'gh:' + m, x1: x0, y1: ys(m), x2: xs(m), y2: ys(m), stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' });
        B.line({ id: 'gv:' + m, x1: xs(m), y1: ys(m), x2: xs(m), y2: y1, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' });
        if (on) { B.text({ id: 'yl:' + m, x: x0 - 10, y: ys(m), vAnchor: 'middle', anchor: 'end', text: mName(m), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); B.text({ id: 'xl:' + m, x: xs(m), y: y1 + 8, anchor: 'middle', text: mName(m), size: sm, color: bx.includes(m) ? 'text' : 'muted', st: 0, dim: false, role: 'achse' }); } }
      B.line({ id: 'diag', x1: x0, y1, x2: xs(M), y2: ys(M), stroke: 'text', sw: 2.5, st: 0, dim: false, role: 'referenz' });
      B.line({ id: 'ax', x1: x0, y1, x2: xs(M), y2: y1, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' }); B.line({ id: 'ay', x1: x0, y1, x2: x0, y2: box.y, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      B.text({ id: 'ay:t', x: x0 + 12, y: box.y, text: B.t('Prognostizierter Termin'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'ax:t', x: xs(M), y: y1 + sm * 1.4 + 10, anchor: 'end', text: B.t('Berichtszeitpunkt'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      const plan = B.plan; if (plan === 'bericht') C.forEach((c, j) => B.schritt(j + 1, B.t('Bericht {b}', { b: c.label }))); if (plan === 'meilenstein') rows.forEach((r, i) => B.schritt(i + 1, String(r.meilenstein)));
      const lx = box.x + box.w - listW + 40, lh = Math.min(96, (box.h - sm * 4) / rows.length);
      B.text({ id: 'l:k', x: lx, y: box.y, text: B.t('Meilenstein'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'l:v', x: box.x + box.w, y: box.y, anchor: 'end', text: B.t('Verschiebung'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      rows.forEach((r, i) => {
        const col = B.ser(i), form = FORMEN[i % 4], name = String(r.meilenstein), idx = V[i].map((v, j) => (v == null ? null : j)).filter((j) => j != null); if (!idx.length) return;
        const first = V[i][idx[0]], last = V[i][idx[idx.length - 1]], erreicht = last <= bx[idx[idx.length - 1]] + 1e-9, shift = last - first;
        const stM = plan === 'meilenstein' ? i + 1 : 0, base = { grp: 'm' + i, kat: name };
        const pts = idx.map((j) => [xs(bx[j]), ys(V[i][j])]);
        if (plan === 'bericht') { for (let q = 1; q < idx.length; q++) B.line(Object.assign({}, base, { id: 'm:' + i + ':l' + q, x1: pts[q - 1][0], y1: pts[q - 1][1], x2: pts[q][0], y2: pts[q][1], stroke: col, sw: 3, st: idx[q] + 1, ef: 'zeichnen' })); }
        else B.poly(Object.assign({}, base, { id: 'm:' + i + ':l', pts, stroke: col, sw: 3, st: stM, ef: 'zeichnen' }));
        idx.forEach((j, q) => marke(B, 'm:' + i + ':' + j, form, pts[q][0], pts[q][1], 8, col, Object.assign({}, base, { st: plan === 'bericht' ? j + 1 : stM, ord: q * 0.01, dl: plan === 'bericht' ? 0.3 : 0.4 + q * 0.05, tip: GS.tip(name, [B.t('Bericht {b}: {m}', { b: C[j].label, m: mName(V[i][j]) })]), bind: GS.D.cellBind(r, B, C[j].k) }), !(erreicht && q === idx.length - 1)));
        const ly = box.y + sm * 1.8 + i * lh, stL = plan === 'bericht' ? idx[idx.length - 1] + 1 : stM;
        marke(B, 'l:' + i + ':m', form, lx + 12, ly + lab * 0.65, 9, col, Object.assign({}, base, { st: stL }), !erreicht);
        B.text(Object.assign({}, base, { id: 'l:' + i, x: lx + 34, y: ly, w: listW - 230, text: name, size: lab, weight: 700, maxLines: 1, st: stL, bind: GS.D.cellBind(r, B, 'meilenstein') }));
        B.text(Object.assign({}, base, { id: 'l:' + i + ':s', x: lx + 34, y: ly + lab * 1.35, w: listW - 230, text: B.t(erreicht ? (shift ? 'erreicht {a}, ursprünglich {b}' : 'erreicht {a}') : (shift ? 'Prognose {a}, ursprünglich {b}' : 'Prognose {a}'), { a: mName(last), b: mName(first) }), size: sm, color: 'muted', maxLines: 1, st: stL }));
        B.text(Object.assign({}, base, { id: 'l:' + i + ':v', x: box.x + box.w, y: ly, anchor: 'end', text: shift > 0 ? B.t('{v} Mon.', { v: '+' + GS.fmt(shift) }) : shift < 0 ? B.t('{v} Mon.', { v: GS.fmtS(shift) }) : B.t('stabil'), size: lab, weight: 700, color: shift > 0 ? 'negText' : 'text', st: stL }));
      });
      B.text({ id: 'hinw', x: lx, y: box.y + box.h - sm * 2.6, w: listW - 40, text: B.f('hinweis', '') + ' ' + B.t('Gefüllte Marke: erreicht.'), size: sm, color: 'muted', maxLines: 2, st: 0, dim: false });
    }
  });

  /* ================================================================ 112 Netzplan mit kritischem Pfad */
  GS.modul({
    key: 'netzplan', gruppe: 'plan', name: 'Netzplan mit kritischem Pfad', symbol: 'ablauf',
    kurz: 'Vorgangsknoten mit frühesten und spätesten Terminen und Puffer, berechnet aus Dauer und Vorgängern; der kritische Pfad wird hervorgehoben.',
    felder: [{ k: 'vorgaenge', typ: 'liste', label: 'Vorgänge', sub: [{ k: 'id', typ: 'text', label: 'Kürzel' }, { k: 'name', typ: 'text', label: 'Vorgang' }, { k: 'dauer', typ: 'zahl', label: 'Dauer' }, { k: 'vor', typ: 'text', label: 'Vorgänger (Kürzel ; getrennt)' }] }, { k: 'einheit', typ: 'text', label: 'Zeiteinheit', std: 'Wochen' }],
    plaene: [['pfad', 'Netz, dann kritischer Pfad'], ['ebene', 'Stufe für Stufe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Entwicklung und Integration bestimmen den Termin, Beschaffung hat drei Wochen Puffer', untertitel: 'Netzplan Einführung Privileged Access Management, Dauer in Wochen', quelle: 'Projektplanung, Beispieldaten',
      felder: { vorgaenge: [{ id: 'A', name: 'Anforderungen', dauer: 3, vor: '' }, { id: 'B', name: 'Architektur', dauer: 4, vor: 'A' }, { id: 'C', name: 'Beschaffung', dauer: 6, vor: 'A' }, { id: 'D', name: 'Entwicklung', dauer: 8, vor: 'B' }, { id: 'E', name: 'Testumgebung', dauer: 3, vor: 'C' }, { id: 'G', name: 'Schulung', dauer: 3, vor: 'B' }, { id: 'F', name: 'Integration', dauer: 4, vor: 'D; E' }, { id: 'H', name: 'Pilot', dauer: 3, vor: 'F; G' }, { id: 'I', name: 'Rollout', dauer: 5, vor: 'H' }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('vorgaenge'); if (!L.length) return B.warnung('Keine Vorgänge.');
      const ids = GS.listeIds(L, 'V'), V = L.map((v, i) => ({ v, i, id: ids[i], d: Math.max(0, GS.num(v.dauer)), vor: GS.strs(v.vor).filter((x) => { const ok = ids.includes(x); if (!ok) B.warnung('Vorgänger „{x}“ von {v} unbekannt.', { x, v: ids[i] }); return ok; }) }));
      const by = new Map(V.map((x) => [x.id, x])); V.forEach((x) => { x.nach = V.filter((y) => y.vor.includes(x.id)).map((y) => y.id); });
      const lvl = new Map(), besuch = new Set(); let zyklus = false;
      const ebene = (x) => { if (lvl.has(x.id)) return lvl.get(x.id); if (besuch.has(x.id)) { zyklus = true; return 0; } besuch.add(x.id); const e = x.vor.length ? 1 + GS.max(x.vor.map((p) => ebene(by.get(p)))) : 0; lvl.set(x.id, e); return e; };
      V.forEach(ebene); if (zyklus) return B.warnung('Die Vorgänger bilden einen Kreis.');
      const ord = V.slice().sort((a, b) => lvl.get(a.id) - lvl.get(b.id));
      ord.forEach((x) => { x.faz = x.vor.length ? GS.max(x.vor.map((p) => by.get(p).fez)) : 0; x.fez = x.faz + x.d; });
      const E = GS.max(V.map((x) => x.fez));
      ord.slice().reverse().forEach((x) => { x.sez = x.nach.length ? GS.min(x.nach.map((p) => by.get(p).saz)) : E; x.saz = x.sez - x.d; x.gp = x.saz - x.faz; x.krit = Math.abs(x.gp) < 1e-9; });
      const nL = GS.max(V.map((x) => lvl.get(x.id))) + 1, sm = B.fs('klein'), lab = B.fs('label'), box = B.box, ein = B.f('einheit', '');
      const fussH = sm * 3.4, colW = box.w / nL, nw = Math.min(260, colW - 56), rT = sm * 1.55, rM = lab * 2.5, nh = 2 * rT + rM;
      const pro = GS.range(nL).map((l) => V.filter((x) => lvl.get(x.id) === l));
      pro.forEach((arr, l) => { const avail = box.h - fussH, gap = (avail - arr.length * nh) / (arr.length + 1); arr.forEach((x, k) => { x.x = box.x + l * colW + (colW - nw) / 2; x.y = box.y + gap + k * (nh + gap); }); });
      const plan = B.plan, sK = plan === 'pfad' ? 1 : 0, kp = T.c.primary;
      if (plan === 'ebene') GS.range(nL).forEach((l) => B.schritt(l + 1, B.t('Stufe {n}', { n: l + 1 }))); if (plan === 'pfad') { B.schritt(0, B.t('Vorgänge und Abhängigkeiten')); B.schritt(1, B.t('Kritischer Pfad')); }
      const stOf = (x) => (plan === 'ebene' ? lvl.get(x.id) + 1 : 0), F = (v) => GS.fmt(v, GS.decFor([v]));
      V.forEach((x) => {
        const base = { st: stOf(x), ord: x.y / 1000, grp: x.id, kat: x.krit ? 'kritisch' : 'Puffer', tip: GS.tip(x.id + ' ' + (x.v.name || ''), [B.t('Dauer {v}', { v: GS.mitEinheit(F(x.d), ein) }), B.t('frühester Beginn {a}, spätestes Ende {b}', { a: F(x.faz), b: F(x.sez) }), x.krit ? B.t('kritisch, kein Puffer') : B.t('Puffer {v}', { v: GS.mitEinheit(F(x.gp), ein) })]) };
        const kritZ = x.krit && sK ? { [sK]: { stroke: kp, sw: 4 } } : undefined;
        B.rect(Object.assign({}, base, { id: 'n:' + x.id, x: x.x, y: x.y, w: nw, h: nh, fill: 'bg', stroke: x.krit && !sK ? 'primary' : 'lineStrong', sw: x.krit && !sK ? 4 : 2, rx: 3, zv: kritZ, ef: 'einblenden' }));
        [x.y + rT, x.y + rT + rM].forEach((yy, q) => B.line(Object.assign({}, base, { id: 'n:' + x.id + ':h' + q, x1: x.x, y1: yy, x2: x.x + nw, y2: yy, stroke: 'line', sw: 1.5 })));
        [1, 2].forEach((q) => { B.line(Object.assign({}, base, { id: 'n:' + x.id + ':o' + q, x1: x.x + nw * q / 3, y1: x.y, x2: x.x + nw * q / 3, y2: x.y + rT, stroke: 'line', sw: 1.5 })); B.line(Object.assign({}, base, { id: 'n:' + x.id + ':u' + q, x1: x.x + nw * q / 3, y1: x.y + rT + rM, x2: x.x + nw * q / 3, y2: x.y + nh, stroke: 'line', sw: 1.5 })); });
        [[F(x.faz), 0, 0], [F(x.d), 1, 0], [F(x.fez), 2, 0], [F(x.saz), 0, 1], [F(x.gp), 1, 1], [F(x.sez), 2, 1]].forEach(([tx, c, r]) => B.text(Object.assign({}, base, { id: 'n:' + x.id + ':z' + c + r, x: x.x + c * nw / 3, y: r ? x.y + rT + rM : x.y, w: nw / 3, h: rT, text: tx, size: sm, weight: c === 1 && r === 1 && x.krit ? 700 : 400, color: c === 1 && r === 1 ? (x.krit ? 'title' : 'text') : 'muted', align: 'center', va: 'middle', dl: 0.1 })));
        B.text(Object.assign({}, base, { id: 'n:' + x.id + ':t', x: x.x + 8, y: x.y + rT, w: nw - 16, h: rM, text: x.id + '  ' + (x.v.name || ''), size: lab, weight: 700, align: 'center', va: 'middle', maxLines: 2, dl: 0.05, bind: 'felder.vorgaenge.' + x.i + '.name' }));
      });
      /* Kanten: gemeinsamer senkrechter Abschnitt je Ziel */
      V.forEach((b) => b.vor.forEach((pid, q) => { const a = by.get(pid), mx = b.x - (colW - nw) / 2, ya = a.y + nh / 2, yb = b.y + nh / 2, krit = a.krit && b.krit && Math.abs(a.fez - b.faz) < 1e-9;
        const pts = Math.abs(ya - yb) < 1 ? [[a.x + nw, ya], [b.x, yb]] : [[a.x + nw, ya], [mx, ya], [mx, yb], [b.x, yb]];
        B.poly({ id: 'e:' + a.id + '>' + b.id, pts, stroke: krit && !sK ? 'primary' : 'lineStrong', sw: krit && !sK ? 4 : 2, arrow: 'end', role: 'connector', st: plan === 'ebene' ? lvl.get(b.id) + 1 : 0, ord: 0.5 + q * 0.01, ef: 'zeichnen', zv: krit && sK ? { [sK]: { stroke: kp, sw: 4 } } : undefined, grp: b.id }); }));
      const pfad = []; let cur = V.filter((x) => x.krit && !x.vor.length)[0]; while (cur) { pfad.push(cur.id); cur = cur.nach.map((p) => by.get(p)).find((y) => y.krit && Math.abs(y.faz - cur.fez) < 1e-9); }
      const yF = box.y + box.h - fussH + 12;
      B.text({ id: 'f:t', x: box.x, y: yF, w: box.w * 0.58, text: B.t('Projektdauer {d}. Kritischer Pfad: {p}', { d: GS.mitEinheit(F(E), ein), p: pfad.join(' → ') }), size: lab, weight: 700, color: 'title', maxLines: 2, st: sK, dim: false });
      if (sK) B.hebe(sK, V.filter((x) => x.krit).map((x) => 'n:' + x.id).concat(['f:t']));
      /* Leselegende des Knotens */
      const lw = Math.min(480, box.w * 0.36), lx = box.x + box.w - lw, lr = sm * 1.25;
      B.rect({ id: 'lg', x: lx, y: yF - 4, w: lw, h: 3 * lr, fill: 'panel3', stroke: 'line', sw: 1.5, rx: 3, st: 0, dim: false, role: 'legende' });
      [['Beginn früh', 'Dauer', 'Ende früh'], ['Vorgang', null, null], ['Beginn spät', 'Puffer', 'Ende spät']].forEach((z, r) => {
        if (z[1] == null) B.text({ id: 'lg:m', x: lx, y: yF - 4 + r * lr, w: lw, h: lr, text: B.t(z[0]), size: sm, weight: 700, align: 'center', va: 'middle', st: 0, dim: false, role: 'legende' });
        else z.forEach((tx, c) => B.text({ id: 'lg:' + r + c, x: lx + c * lw / 3, y: yF - 4 + r * lr, w: lw / 3, h: lr, text: B.t(tx), size: sm, color: 'muted', align: 'center', va: 'middle', maxLines: 1, st: 0, dim: false, role: 'legende' })); });
    }
  });

  /* ================================================================ 113 Programmstatus */
  const DIM = [['zeit', 'Zeit'], ['budget', 'Budget'], ['qualitaet', 'Qualität'], ['risiko', 'Risiko']];
  GS.modul({
    key: 'programmstatus', gruppe: 'plan', name: 'Programmstatus über alle Projekte', symbol: 'ampel',
    kurz: 'Projekte mit Gesamtstatus und vier Dimensionen als Formen, Fortschritt gegen Soll, Trend und Kommentar; die Summenzeile zählt gefährdete und kritische Werte.',
    felder: [{ k: 'projekte', typ: 'liste', label: 'Projekte', sub: [{ k: 'name', typ: 'text', label: 'Projekt' }, { k: 'gesamt', typ: 'auswahl', label: 'Gesamt', opt: STOPT }].concat(DIM.map(([k, l]) => ({ k, typ: 'auswahl', label: l, opt: STOPT })), [{ k: 'fortschritt', typ: 'zahl', label: 'Fortschritt in %' }, { k: 'soll', typ: 'zahl', label: 'Soll in %' }, { k: 'trend', typ: 'auswahl', label: 'Trend', opt: [['auf', 'besser'], ['gleich', 'gleich'], ['ab', 'schlechter']] }, { k: 'kommentar', typ: 'text', label: 'Kommentar' }]) }],
    plaene: [['zeile', 'Projekt für Projekt'], ['spalte', 'Dimension für Dimension'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei von sieben Projekten sind kritisch, beide wegen fehlender Fachkräfte', untertitel: 'Statusbericht Sicherheitsprogramm 2026, Stand Oktober', quelle: 'Programmbüro, Beispieldaten',
      felder: { projekte: [
        { name: 'Passkeys für alle', gesamt: 'gut', zeit: 'gut', budget: 'gut', qualitaet: 'gut', risiko: 'warnung', fortschritt: 72, soll: 70, trend: 'gleich', kommentar: 'Rollout zweite Welle gestartet' },
        { name: 'Privileged Access', gesamt: 'kritisch', zeit: 'kritisch', budget: 'warnung', qualitaet: 'gut', risiko: 'kritisch', fortschritt: 38, soll: 60, trend: 'ab', kommentar: 'Zwei Architekturstellen unbesetzt' },
        { name: 'SIEM-Migration', gesamt: 'warnung', zeit: 'warnung', budget: 'gut', qualitaet: 'warnung', risiko: 'warnung', fortschritt: 55, soll: 62, trend: 'auf', kommentar: 'Regelübernahme zu 80 % geprüft' },
        { name: 'Netzsegmentierung', gesamt: 'kritisch', zeit: 'kritisch', budget: 'kritisch', qualitaet: 'warnung', risiko: 'warnung', fortschritt: 21, soll: 45, trend: 'ab', kommentar: 'Dienstleister fällt aus, Nachbesetzung' },
        { name: 'Notfallübung Lieferkette', gesamt: 'gut', zeit: 'gut', budget: 'gut', qualitaet: 'gut', risiko: 'gut', fortschritt: 90, soll: 85, trend: 'gleich', kommentar: 'Übung am 12. November' },
        { name: 'Datenklassifizierung', gesamt: 'warnung', zeit: 'gut', budget: 'warnung', qualitaet: 'gut', risiko: 'warnung', fortschritt: 48, soll: 50, trend: 'auf', kommentar: 'Lizenzkosten höher als geplant' },
        { name: 'Lieferantenprüfung', gesamt: 'gut', zeit: 'gut', budget: 'gut', qualitaet: 'warnung', risiko: 'gut', fortschritt: 64, soll: 60, trend: 'auf', kommentar: '41 von 60 Lieferanten bewertet' }] }
    },
    build(g, B) {
      const T = B.T, P = B.liste('projekte'); if (!P.length) return B.warnung('Keine Projekte.');
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, cols = [['gesamt', 'Gesamt']].concat(DIM);
      const nameW = Math.min(340, GS.max(P.map((p) => GS.textW(String(p.name || ''), lab, 700, T))) + 30), stW = 104, fW = 230, trW = 80, x0 = box.x + nameW, xf = x0 + cols.length * stW + 20, xt = xf + fW + 20, xk = xt + trW;
      const kopf = sm * 2, sumH = lab * 2.2, legH = sm * 1.8, rh = Math.min(80, (box.h - kopf - sumH - legH) / P.length), plan = B.plan;
      if (plan === 'zeile') P.forEach((p, i) => B.schritt(i + 1, String(p.name || ''))); if (plan === 'spalte') { cols.forEach((c, j) => B.schritt(j + 1, B.t(c[1]))); B.schritt(cols.length + 1, B.t('Fortschritt und Trend')); }
      const stC = (j) => (plan === 'spalte' ? j + 1 : 0), stR = (i) => (plan === 'zeile' ? i + 1 : 0), stFT = plan === 'spalte' ? cols.length + 1 : 0;
      B.text({ id: 'h:n', x: box.x, y: box.y, text: B.t('Projekt'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      cols.forEach(([k, l], j) => B.text({ id: 'h:' + k, x: x0 + j * stW, y: box.y, w: stW, text: B.t(l), size: sm, weight: 700, color: 'muted', align: 'center', st: stC(j), dim: false }));
      B.text({ id: 'h:f', x: xf, y: box.y, w: fW, text: B.t('Fortschritt gegen Soll'), size: sm, weight: 700, color: 'muted', st: stFT, dim: false, maxLines: 1 });
      B.text({ id: 'h:t', x: xt, y: box.y, w: trW, text: B.t('Trend'), size: sm, weight: 700, color: 'muted', align: 'center', st: stFT, dim: false });
      B.text({ id: 'h:k', x: xk + 10, y: box.y, text: B.t('Kommentar'), size: sm, weight: 700, color: 'muted', st: stFT, dim: false });
      B.line({ id: 'h:l', x1: box.x, y1: box.y + kopf - 4, x2: box.x + box.w, y2: box.y + kopf - 4, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      const zaehl = cols.map(() => ({ warnung: 0, kritisch: 0 }));
      P.forEach((p, i) => {
        const y = box.y + kopf + i * rh, cy = y + rh / 2, name = String(p.name || ''), base = { grp: 'p' + i, kat: name };
        if (i) B.line({ id: 'r:' + i, x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1, st: 0, dim: false, role: 'tabelle' });
        B.text(Object.assign({}, base, { id: 'n:' + i, x: box.x, y: cy, vAnchor: 'middle', w: nameW - 20, text: name, size: lab, weight: 700, maxLines: 2, st: stR(i), bind: 'felder.projekte.' + i + '.name' }));
        cols.forEach(([k, l], j) => { const s = p[k] || 'offen'; if (zaehl[j][s] != null) zaehl[j][s]++;
          GS.statusMarke(B, 's:' + i + ':' + k, x0 + j * stW + stW / 2, cy, s, Object.assign({}, base, { st: plan === 'zeile' ? stR(i) : stC(j), ord: i * 0.01 + j * 0.001, tip: GS.tip(name + ': ' + B.t(l), [STW[s] ? B.t(STW[s]) : s]), bind: 'felder.projekte.' + i + '.' + k }), j === 0 ? 15 : 12); });
        const f = GS.clamp(GS.num(p.fortschritt), 0, 100), so = leer(p.soll) ? null : GS.clamp(GS.num(p.soll), 0, 100), stF = plan === 'zeile' ? stR(i) : stFT, bw = fW - 70;
        B.rect(Object.assign({}, base, { id: 'f:' + i + ':b', x: xf, y: cy - 9, w: bw, h: 18, fill: 'panel2', st: stF, dim: false }));
        B.rect(Object.assign({}, base, { id: 'f:' + i, x: xf, y: cy - 9, w: bw * f / 100, h: 18, fill: so != null && f < so - 10 ? 'neg' : 'primary', st: stF, ef: 'wachsen', ori: 'links', tip: GS.tip(name, [B.t('Fortschritt {p}', { p: GS.mitEinheit(GS.fmt(f), '%') }), so != null ? B.t('Soll {p}', { p: GS.mitEinheit(GS.fmt(so), '%') }) : null]), bind: 'felder.projekte.' + i + '.fortschritt' }));
        if (so != null) B.line(Object.assign({}, base, { id: 'f:' + i + ':s', x1: xf + bw * so / 100, y1: cy - 15, x2: xf + bw * so / 100, y2: cy + 15, stroke: 'text', sw: 3, st: stF, dl: 0.3 }));
        B.text(Object.assign({}, base, { id: 'f:' + i + ':t', x: xf + bw + 10, y: cy, vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(f), '%'), size: sm, weight: so != null && f < so - 10 ? 700 : 400, color: so != null && f < so - 10 ? 'negText' : 'text', st: stF }));
        const tr = p.trend || 'gleich', tx = xt + trW / 2, a = 16, tp = tr === 'auf' ? [[tx, cy + a], [tx, cy - a]] : tr === 'ab' ? [[tx, cy - a], [tx, cy + a]] : [[tx - a, cy], [tx + a, cy]];
        B.line(Object.assign({}, base, { id: 't:' + i, x1: tp[0][0], y1: tp[0][1], x2: tp[1][0], y2: tp[1][1], stroke: tr === 'ab' ? 'grenze' : 'text', sw: 3.5, arrow: 'end', st: stF, dl: 0.3, tip: GS.tip(name, [B.t('Trend: {t}', { t: ({ auf: B.t('besser'), ab: B.t('schlechter'), gleich: B.t('gleich') }[tr] || tr) })]) }));
        B.text(Object.assign({}, base, { id: 'k:' + i, x: xk + 10, y: cy, vAnchor: 'middle', w: box.x + box.w - xk - 10, text: String(p.kommentar || ''), size: sm, maxLines: 2, st: stF, bind: 'felder.projekte.' + i + '.kommentar' }));
      });
      const ys = box.y + kopf + P.length * rh;
      B.line({ id: 'z:l', x1: box.x, y1: ys, x2: box.x + box.w, y2: ys, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      B.text({ id: 'z:t', x: box.x, y: ys + sumH / 2, vAnchor: 'middle', text: B.t('Gefährdet · kritisch'), size: sm, weight: 700, st: 0, dim: false });
      cols.forEach(([k], j) => B.text({ id: 'z:' + k, x: x0 + j * stW, y: ys + sumH / 2, vAnchor: 'middle', w: stW, text: zaehl[j].warnung + ' · ' + zaehl[j].kritisch, size: lab, weight: 700, color: zaehl[j].kritisch ? 'negText' : 'text', align: 'center', st: stC(j), dim: false }));
      const mitt = P.length ? GS.sum(P.map((p) => GS.num(p.fortschritt))) / P.length : 0;
      B.text({ id: 'z:f', x: xf, y: ys + sumH / 2, vAnchor: 'middle', text: B.t('Mittel {p}', { p: GS.mitEinheit(GS.fmt(mitt, 0), '%') }), size: sm, weight: 700, st: stFT, dim: false });
      let lx = box.x; const ly = box.y + box.h - legH / 2;
      STOPT.forEach(([s, w]) => { GS.statusMarke(B, 'lg:' + s, lx + 12, ly, s, { st: 0, dim: false, role: 'legende' }, 10); const t = B.text({ id: 'lg:' + s + ':t', x: lx + 30, y: ly, vAnchor: 'middle', text: B.t(w), size: sm, st: 0, dim: false, role: 'legende' }); lx += 30 + t.w + 30; });
      B.line({ id: 'lg:s', x1: lx + 6, y1: ly - 12, x2: lx + 6, y2: ly + 12, stroke: 'text', sw: 3, st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:s:t', x: lx + 20, y: ly, vAnchor: 'middle', text: B.t('Soll-Fortschritt'), size: sm, st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 114 OKR-Baum */
  GS.modul({
    key: 'okr', gruppe: 'plan', name: 'Ziele und Schlüsselergebnisse (OKR)', symbol: 'ziel',
    kurz: 'Leitziel oben, darunter Objectives als Spalten mit ihren Schlüsselergebnissen: Fortschritt von Start zu Ziel, Zuversicht als Form und Zahl, Verantwortung.',
    daten: { spalten: [{ k: 'objective', label: 'Objective', typ: 'text' }, { k: 'ergebnis', label: 'Schlüsselergebnis', typ: 'text' }, { k: 'start', label: 'Start', typ: 'zahl' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'ziel', label: 'Ziel', typ: 'zahl' }, { k: 'vertrauen', label: 'Zuversicht 0 bis 10', typ: 'zahl' }, { k: 'wer', label: 'Verantwortlich', typ: 'text' }] },
    felder: [{ k: 'leitziel', typ: 'text', label: 'Leitziel', std: '' }, { k: 'zeitraum', typ: 'text', label: 'Zeitraum', std: '' }],
    plaene: [['objective', 'Objective für Objective'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Ziele zur Erkennung sind auf Kurs, bei der Identität fehlt noch die Hälfte des Wegs', untertitel: 'Objectives und Schlüsselergebnisse der Informationssicherheit, Stand Ende des dritten Quartals', quelle: 'OKR-Rückblick, Beispieldaten',
      felder: { leitziel: 'Angriffe werden früher erkannt und richten weniger Schaden an', zeitraum: '2026' },
      daten: { spalten: [{ k: 'objective', label: 'Objective', typ: 'text' }, { k: 'ergebnis', label: 'Schlüsselergebnis', typ: 'text' }, { k: 'start', label: 'Start', typ: 'zahl' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'ziel', label: 'Ziel', typ: 'zahl' }, { k: 'vertrauen', label: 'Zuversicht', typ: 'zahl' }, { k: 'wer', label: 'Verantwortlich', typ: 'text' }],
        zeilen: [['Angriffe schneller erkennen', 'Zeit bis zur Erkennung in Minuten', 45, 18, 15, 8, 'SOC'], ['Angriffe schneller erkennen', 'Abdeckung der Angriffstechniken in %', 52, 71, 80, 7, 'Detection Engineering'], ['Angriffe schneller erkennen', 'Automatisch geschlossene Fälle in %', 60, 86, 90, 9, 'SOC'],
          ['Identitäten absichern', 'Konten mit Passkey in %', 12, 46, 90, 4, 'IAM'], ['Identitäten absichern', 'Privilegierte Konten im Tresor in %', 30, 51, 100, 3, 'IAM'], ['Identitäten absichern', 'Verwaiste Konten', 840, 310, 0, 6, 'Personal und IAM'],
          ['Schaden begrenzen', 'Kritische Dienste mit Ausweichbetrieb', 4, 9, 12, 7, 'Betrieb'], ['Schaden begrenzen', 'Wiederanlaufzeit getestet in Stunden', 48, 20, 8, 5, 'Betrieb'], ['Schaden begrenzen', 'Geübte Szenarien', 1, 3, 4, 8, 'Krisenstab']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Schlüsselergebnisse.');
      const O = []; rows.forEach((r) => { const k = String(r.objective || B.t('Objective')); let o = O.find((x) => x.k === k); if (!o) { o = { k, kr: [] }; O.push(o); } o.kr.push(r); });
      const sm = B.fs('klein'), lab = B.fs('label'), txt = B.fs('text'), box = B.box, gap = 28, leit = B.f('leitziel', ''), plan = B.plan;
      /* ohne Ist oder Ziel gibt es keinen Fortschritt (null); ein fehlender Start zählt nur dann als 0, wenn kein Ergebnis einen Start hat */
      const zl = GS.zahlLesen, mitStart = rows.some((r) => zl(r.start) != null), wt = (v) => (zl(v) == null ? '–' : GS.fmt(zl(v)));
      B.luecke(GS.sum(rows.map((r) => ['ist', 'ziel', 'vertrauen'].concat(mitStart ? ['start'] : []).filter((q) => zl(r[q]) == null).length)));
      const fort = (r) => { if (zl(r.ist) == null || zl(r.ziel) == null || (mitStart && zl(r.start) == null)) return null; const s = GS.num(r.start), z = GS.num(r.ziel), i = GS.num(r.ist); return z === s ? 1 : GS.clamp((i - s) / (z - s), 0, 1); };
      let y = box.y;
      if (leit) { const lh = Math.min(2, B.mass(leit, txt, 700, box.w - 48).lines) * txt * T.font.lh; B.rect({ id: 'leit:f', x: box.x, y, w: box.w, h: lh + 28, fill: 'primary', rx: 4, st: 0, dim: false }); B.text({ id: 'leit', x: box.x + 24, y: y + 14, w: box.w - 48, h: lh, text: leit, size: txt, weight: 700, color: GS.auf(T.c.primary, T), align: 'center', va: 'middle', maxLines: 2, st: 0, dim: false, bind: 'felder.leitziel' }); y += lh + 28; }
      const cw = (box.w - gap * (O.length - 1)) / O.length, yBus = y + 24, yO = y + 48;
      if (leit) S.busNachUnten(B, 'bus', box.x + box.w / 2, y, O.map((o, j) => [box.x + j * (cw + gap) + cw / 2, yO]), yBus, { st: 0, dim: false });
      const oh = txt * 2.6 + sm * 1.6, maxK = GS.max(O.map((o) => o.kr.length)), kh = Math.min(170, (box.y + box.h - yO - oh - 14 - (maxK - 1) * 12) / maxK);
      O.forEach((o, j) => {
        const x = box.x + j * (cw + gap), st = plan === 'objective' ? j + 1 : 0, base = { st, grp: 'o' + j, kat: o.k }; if (plan === 'objective') B.schritt(st, o.k);
        const fo = o.kr.map(fort).filter((v) => v != null), mf = fo.length ? GS.sum(fo) / fo.length : null, pf = (v) => (v == null ? '–' : GS.mitEinheit(GS.fmt(v * 100, 0), '%'));
        B.rect(Object.assign({}, base, { id: 'o:' + j, x, y: yO, w: cw, h: oh, fill: 'panel2', stroke: 'primary', sw: 2, rx: 4 }));
        B.text(Object.assign({}, base, { id: 'o:' + j + ':t', x: x + 16, y: yO + 12, w: cw - 120, text: o.k, size: txt, weight: 700, color: 'title', maxLines: 2 }));
        B.text(Object.assign({}, base, { id: 'o:' + j + ':p', x: x + cw - 16, y: yO + 10, anchor: 'end', text: pf(mf), size: B.fs(36), weight: 700, color: 'title', dl: 0.1 }));
        B.text(Object.assign({}, base, { id: 'o:' + j + ':s', x: x + 16, y: yO + oh - sm * 1.45, w: cw - 32, text: B.tn(o.kr.length, '1 Schlüsselergebnis, mittlerer Fortschritt', '{n} Schlüsselergebnisse, mittlerer Fortschritt'), size: sm, color: 'muted', maxLines: 1 }));
        o.kr.forEach((r, q) => {
          const ky = yO + oh + 14 + q * (kh + 12), f = fort(r), v = zl(r.vertrauen), sv = v >= 7 ? 'gut' : v >= 4 ? 'warnung' : 'kritisch', b2 = Object.assign({}, base, { ord: 1 + q, tip: GS.tip(String(r.ergebnis), [B.t('Start {s}, Ist {i}, Ziel {z}', { s: wt(r.start), i: wt(r.ist), z: wt(r.ziel) }), f == null ? null : B.t('Fortschritt {p}', { p: pf(f) }), v == null ? null : B.t('Zuversicht {v} von 10', { v: GS.fmt(v) }), r.wer ? B.t('Verantwortlich: {w}', { w: r.wer }) : null]) });
          B.rect(Object.assign({}, b2, { id: 'k:' + j + ':' + q, x: x + 14, y: ky, w: cw - 14, h: kh, fill: 'bg', stroke: 'line', sw: 1.5, rx: 3 }));
          B.line(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':v', x1: x + 4, y1: yO + oh, x2: x + 4, y2: ky + kh / 2, stroke: 'lineStrong', sw: 2, role: 'connector' }));
          B.line(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':h', x1: x + 4, y1: ky + kh / 2, x2: x + 14, y2: ky + kh / 2, stroke: 'lineStrong', sw: 2, role: 'connector' }));
          const t = B.text(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':t', x: x + 28, y: ky + 10, w: cw - 100, text: String(r.ergebnis || ''), size: lab, weight: 700, maxLines: 2, bind: GS.D.cellBind(r, B, 'ergebnis') }));
          if (v != null) GS.statusMarke(B, 'k:' + j + ':' + q + ':z', x + cw - 40, ky + 24, sv, Object.assign({}, b2, { dl: 0.3 }), 13);
          B.text(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':zt', x: x + cw - 40, y: ky + 42, anchor: 'middle', text: v == null ? '–' : GS.fmt(v) + '/10', size: sm, weight: 700, dl: 0.3, bind: GS.D.cellBind(r, B, 'vertrauen') }));
          const by = Math.min(ky + kh - sm * 2.9, t.y + t.h + 10), bw = cw - 190;
          B.rect(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':bb', x: x + 28, y: by, w: bw, h: 14, fill: 'panel2', dim: false }));
          if (f != null) B.rect(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':b', x: x + 28, y: by, w: Math.max(2, bw * f), h: 14, fill: 'primary', ef: 'wachsen', ori: 'links', dl: 0.2 }));
          B.text(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':p', x: x + 28 + bw + 10, y: by + 7, vAnchor: 'middle', text: pf(f), size: sm, weight: 700, dl: 0.3 }));
          B.text(Object.assign({}, b2, { id: 'k:' + j + ':' + q + ':w', x: x + 28, y: by + 22, w: cw - 56, text: B.t('Ist {i}, Ziel {z}', { i: wt(r.ist), z: wt(r.ziel) }) + (r.wer ? '  ·  ' + r.wer : ''), size: sm, color: 'muted', maxLines: 1, dl: 0.3 }));
        });
      });
    }
  });

  /* ================================================================ 115 Szenariomatrix */
  GS.modul({
    key: 'szenariomatrix', gruppe: 'risiko', name: 'Szenariomatrix mit Frühindikatoren', symbol: 'abwaegung',
    kurz: 'Zwei kritische Unsicherheiten spannen vier Zukunftsbilder auf; jedes mit Erzählung und Frühindikatoren, in der Mitte die Strategie, die in allen trägt.',
    felder: [{ k: 'xName', typ: 'text', label: 'Unsicherheit waagerecht', std: '' }, { k: 'xLinks', typ: 'text', label: 'Pol links', std: '' }, { k: 'xRechts', typ: 'text', label: 'Pol rechts', std: '' }, { k: 'yName', typ: 'text', label: 'Unsicherheit senkrecht', std: '' }, { k: 'yOben', typ: 'text', label: 'Pol oben', std: '' }, { k: 'yUnten', typ: 'text', label: 'Pol unten', std: '' },
      { k: 'szenarien', typ: 'liste', label: 'Szenarien (oben links, oben rechts, unten links, unten rechts)', sub: [{ k: 'titel', typ: 'text', label: 'Titel' }, { k: 'text', typ: 'area', label: 'Erzählung' }, { k: 'indikatoren', typ: 'area', label: 'Frühindikatoren (je Zeile einer)' }] },
      { k: 'mitteTitel', typ: 'text', label: 'Titel Mitte', std: 'Robuste Strategie' }, { k: 'mitteText', typ: 'area', label: 'Text Mitte', std: '' }],
    plaene: [['std', 'Achsen, Szenarien, Strategie'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In allen vier Zukunftsbildern trägt eine Strategie: eigene Erkennung plus geprüfte Partner', untertitel: 'Szenarien für die Sicherheitsorganisation 2030 aus zwei kritischen Unsicherheiten', quelle: 'Strategieworkshop, Beispielinhalte',
      felder: { xName: 'Verfügbarkeit von Fachkräften', xLinks: 'knapp', xRechts: 'ausreichend', yName: 'Bedrohungslage', yOben: 'verschärft', yUnten: 'stabil',
        szenarien: [{ titel: 'Dauerdruck', text: 'Gut ausgestattete Gruppen greifen dauerhaft an, das eigene Team ist zu klein.', indikatoren: 'Angriffe auf Branchenkollegen\nOffene Stellen über 6 Monate' },
          { titel: 'Wettlauf', text: 'Hoher Druck, aber starke eigene Teams; Vorsprung entsteht durch Tempo.', indikatoren: 'Neue Angriffstechniken je Quartal\nBewerbungen je Stelle' },
          { titel: 'Verwaltung des Mangels', text: 'Ruhige Lage, aber Wissen geht verloren; Abhängigkeit von Dienstleistern wächst.', indikatoren: 'Fluktuation im Team\nAnteil externer Leistungen' },
          { titel: 'Ruhiges Fahrwasser', text: 'Gute Besetzung und stabile Lage erlauben Ausbau und Innovation.', indikatoren: 'Budget je Mitarbeitenden\nGemeldete Vorfälle der Branche' }],
        mitteTitel: 'Robuste Strategie', mitteText: 'Eigene Erkennung, automatisierte Abläufe, zwei geprüfte Partner' }
    },
    build(g, B) {
      const T = B.T, Z = B.liste('szenarien').slice(0, 4); if (Z.length < 4) B.warnung('Vier Szenarien erwartet, {n} vorhanden.', { n: Z.length });
      const sm = B.fs('klein'), lab = B.fs('label'), txt = B.fs('text'), box = B.box, plan = B.plan === 'std';
      const top = box.y + sm * 1.6, bot = box.y + box.h - sm * 1.6, cx = box.x + box.w / 2, cy = (top + bot) / 2, g2 = 14;
      if (plan) { B.schritt(0, B.t('Unsicherheiten')); Z.forEach((z, i) => B.schritt(i + 1, z.titel || B.t('Szenario {n}', { n: i + 1 }))); B.schritt(Z.length + 1, B.t('Robuste Strategie')); }
      B.text({ id: 'yo', x: cx, y: box.y, anchor: 'middle', text: B.f('yName', '') + ': ' + B.f('yOben', ''), size: sm, weight: 700, color: 'title', st: 0, dim: false, bind: 'felder.yOben' });
      B.text({ id: 'yu', x: cx, y: bot + 6, anchor: 'middle', text: B.f('yUnten', ''), size: sm, weight: 700, color: 'title', st: 0, dim: false, bind: 'felder.yUnten' });
      const qw = (box.w - g2) / 2, qh = (bot - top - g2) / 2, mw = Math.min(420, box.w * 0.3), mh = Math.min(170, qh * 0.62);
      Z.forEach((z, i) => {
        const qx = box.x + (i % 2) * (qw + g2), qy = top + Math.floor(i / 2) * (qh + g2), st = plan ? i + 1 : 0, base = { st, grp: 's' + i, kat: z.titel }, rechts = i % 2 === 1, unten = i > 1;
        B.rect(Object.assign({}, base, { id: 'q:' + i, x: qx, y: qy, w: qw, h: qh, fill: 'panel2', rx: 4 }));
        const pad = 22, innerW = qw - pad * 2 - mw / 2 + 10, tx = rechts ? qx + qw - pad - innerW : qx + pad;
        let y = unten ? qy + mh / 2 + 4 : qy + pad;
        const yEnd = unten ? qy + qh - pad : qy + qh - mh / 2 - 4;
        S.nummer(B, 'q:' + i, tx, y, i + 1, base, { s: 40 });
        const t1 = B.text(Object.assign({}, base, { id: 'q:' + i + ':t', x: tx + 54, y: y + 4, w: innerW - 54, text: String(z.titel || ''), size: txt, weight: 700, color: 'title', maxLines: 1, bind: 'felder.szenarien.' + i + '.titel' }));
        y = Math.max(y + 48, t1.y + t1.h + 8);
        const ind = GS.strs(z.indikatoren), indH = ind.length ? sm * 1.35 * (ind.length + 1) + 6 : 0;
        const t2 = B.text(Object.assign({}, base, { id: 'q:' + i + ':x', x: tx, y, w: innerW, h: Math.max(lab * 1.3, yEnd - y - indH), text: String(z.text || ''), size: lab, dl: 0.1, bind: 'felder.szenarien.' + i + '.text' }));
        if (ind.length) { const yi = yEnd - indH + 6; B.text(Object.assign({}, base, { id: 'q:' + i + ':ih', x: tx, y: yi, w: innerW, text: B.t('Frühindikatoren'), size: sm, weight: 700, color: 'muted', dl: 0.2 }));
          B.text(Object.assign({}, base, { id: 'q:' + i + ':i', x: tx, y: yi + sm * 1.35, w: innerW, h: sm * 1.35 * ind.length, text: S.punkte(ind), size: sm, dl: 0.25, bind: 'felder.szenarien.' + i + '.indikatoren' })); }
      });
      B.line({ id: 'ax', x1: box.x - 4, y1: cy, x2: box.x + box.w + 4, y2: cy, stroke: 'text', sw: 2.5, arrow: 'both', st: 0, dim: false, role: 'achse' });
      B.line({ id: 'ay', x1: cx, y1: top - 4, x2: cx, y2: bot + 4, stroke: 'text', sw: 2.5, arrow: 'both', st: 0, dim: false, role: 'achse' });
      [[B.f('xLinks', ''), box.x + 12, 'start'], [B.f('xRechts', ''), box.x + box.w - 12, 'end']].forEach(([tx, x, a], q) => B.text({ id: 'xp:' + q, x, y: cy - sm * 1.5, anchor: a, text: (q ? '' : B.f('xName', '') + ': ') + tx, size: sm, weight: 700, color: 'title', fill: 'panel2', st: 0, dim: false }));
      const sM = plan ? Z.length + 1 : 0, mx = cx - mw / 2, my = cy - mh / 2;
      B.rect({ id: 'm', x: mx, y: my, w: mw, h: mh, fill: 'bg', stroke: 'primary', sw: 4, rx: 6, st: sM, ef: 'wachsen', ori: 'mitte', wvon: 0.6 });
      const mt = B.text({ id: 'm:t', x: mx + 18, y: my + 14, w: mw - 36, text: B.f('mitteTitel', B.t('Robuste Strategie')), size: lab, weight: 700, color: 'title', align: 'center', maxLines: 1, st: sM, dl: 0.2, bind: 'felder.mitteTitel' });
      B.text({ id: 'm:x', x: mx + 18, y: mt.y + mt.h + 6, w: mw - 36, h: my + mh - 12 - (mt.y + mt.h + 6), text: B.f('mitteText', ''), size: sm, align: 'center', st: sM, dl: 0.3, bind: 'felder.mitteText' });
      if (plan) B.hebe(sM, ['m', 'm:t', 'm:x']);
    }
  });

  /* ================================================================ 116 SWOT mit TOWS-Strategien */
  GS.modul({
    key: 'swot', gruppe: 'strategie', name: 'SWOT mit abgeleiteten Strategien', symbol: 'abwaegung',
    kurz: 'Stärken und Schwächen gegen Chancen und Risiken; in den vier Feldern stehen die daraus abgeleiteten Strategien mit Verweis auf die nummerierten Punkte.',
    felder: [{ k: 'staerken', typ: 'strs', label: 'Stärken', std: '' }, { k: 'schwaechen', typ: 'strs', label: 'Schwächen', std: '' }, { k: 'chancen', typ: 'strs', label: 'Chancen', std: '' }, { k: 'risiken', typ: 'strs', label: 'Risiken', std: '' },
      { k: 'so', typ: 'area', label: 'Strategien SO (je Zeile eine)', std: '' }, { k: 'wo', typ: 'area', label: 'Strategien WO', std: '' }, { k: 'st', typ: 'area', label: 'Strategien ST', std: '' }, { k: 'wt', typ: 'area', label: 'Strategien WT', std: '' }],
    plaene: [['std', 'Analyse, dann Strategien'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Aus der Lage folgen vier Stoßrichtungen, Vorrang hat der Ausbau der eigenen Erkennung', untertitel: 'SWOT der Informationssicherheit mit abgeleiteten Strategien, 2027', quelle: 'Strategieklausur, Beispielinhalte',
      felder: { staerken: 'Erfahrenes SOC-Team\nHohe Akzeptanz im Vorstand\nModerne Identitätsplattform', schwaechen: 'Lücken in der Cloud-Erkennung\nAbhängigkeit von zwei Schlüsselpersonen\nAltsysteme im Handel', chancen: 'KI-gestützte Analyse\nNIS2 schafft Budgetdruck nach oben\nBranchenweite Austauschgruppe', risiken: 'Professionelle Erpressergruppen\nFachkräftemangel\nLieferkette als Einfallstor',
        so: 'KI-Assistenz im SOC einführen (S1, O1)\nNIS2-Budget für Erkennung nutzen (S2, O2)', wo: 'Cloud-Erkennung über Partner aufbauen (W1, O3)\nWissen in Abläufen festhalten (W2, O1)', st: 'Übungen gegen Erpressung ausweiten (S1, T1)\nLieferanten mit Plattform prüfen (S3, T3)', wt: 'Altsysteme abschotten (W3, T1)\nNachfolge für Schlüsselrollen sichern (W2, T2)' }
    },
    build(g, B) {
      const T = B.T, sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan === 'std', gp = 10;
      const L = { S: GS.strs(B.f('staerken', '')), W: GS.strs(B.f('schwaechen', '')), O: GS.strs(B.f('chancen', '')), T: GS.strs(B.f('risiken', '')) };
      const num = (k) => L[k].map((x, i) => k + (i + 1) + '  ' + x).join('\n');
      const rw = Math.min(box.w * 0.28, 420), cw = (box.w - rw - 2 * gp) / 2;
      const hH = (k) => B.mass(num(k), lab, 400, cw - 36).h + lab * 1.6 + 30, kopf = Math.min(box.h * 0.38, Math.max(hH('S'), hH('W'))), zh = (box.h - kopf - 2 * gp) / 2;
      if (plan) ['Interne Analyse', 'Externe Analyse', 'SO: Stärken nutzen, Chancen ergreifen', 'WO: Schwächen abbauen, Chancen nutzen', 'ST: Stärken gegen Risiken einsetzen', 'WT: Schwächen und Risiken begrenzen'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      B.text({ id: 'ecke', x: box.x, y: box.y + kopf - lab * 2.6, w: rw - 20, text: B.t('intern →\nextern ↓'), size: sm, weight: 700, color: 'muted', align: 'right', st: 0, dim: false });
      const zelle = (id, x, y, w, h, k, titel, liste, st, fill, akzent, bind) => {
        const base = { st, grp: k, kat: titel };
        B.rect(Object.assign({}, base, { id, x, y, w, h, fill, rx: 4 }));
        if (akzent) B.rect(Object.assign({}, base, { id: id + ':a', x, y, w, h: 6, fill: akzent }));
        const t = B.text(Object.assign({}, base, { id: id + ':t', x: x + 18, y: y + 16, w: w - 36, text: titel, size: lab, weight: 700, color: 'title', maxLines: 2 }));
        B.text(Object.assign({}, base, { id: id + ':x', x: x + 18, y: t.y + t.h + 8, w: w - 36, h: y + h - 14 - (t.y + t.h + 8), text: liste, size: lab, min: sm, dl: 0.1, bind }));
      };
      zelle('S', box.x + rw + gp, box.y, cw, kopf, 'S', B.t('Stärken (S)'), num('S'), plan ? 1 : 0, 'panel2', 'primary', 'felder.staerken');
      zelle('W', box.x + rw + cw + 2 * gp, box.y, cw, kopf, 'W', B.t('Schwächen (W)'), num('W'), plan ? 1 : 0, 'panel2', 'lineStrong', 'felder.schwaechen');
      zelle('O', box.x, box.y + kopf + gp, rw, zh, 'O', B.t('Chancen (O)'), num('O'), plan ? 2 : 0, 'panel2', 'primary', 'felder.chancen');
      zelle('T', box.x, box.y + kopf + zh + 2 * gp, rw, zh, 'T', B.t('Risiken (T)'), num('T'), plan ? 2 : 0, 'panel2', 'grenze', 'felder.risiken');
      [['so', 'SO: Stärken nutzen, Chancen ergreifen', 0, 0], ['wo', 'WO: Schwächen abbauen, Chancen nutzen', 1, 0], ['st', 'ST: Stärken gegen Risiken einsetzen', 0, 1], ['wt', 'WT: Schwächen und Risiken begrenzen', 1, 1]].forEach(([k, t, c, r], i) => {
        const x = box.x + rw + gp + c * (cw + gp), y = box.y + kopf + gp + r * (zh + gp);
        B.rect({ id: k + ':r', x, y, w: cw, h: zh, fill: null, stroke: c === 0 && r === 0 ? 'primary' : 'line', sw: c === 0 && r === 0 ? 3 : 1.5, rx: 4, st: plan ? i + 3 : 0, grp: k });
        zelle(k, x + 3, y + 3, cw - 6, zh - 6, k, B.t(t), S.punkte(B.f(k, '')), plan ? i + 3 : 0, 'bg', null, 'felder.' + k);
      });
    }
  });

  /* ================================================================ 117 Umfeldanalyse PESTEL */
  GS.modul({
    key: 'umfeld', gruppe: 'strategie', name: 'Umfeldanalyse nach PESTEL', symbol: 'lage',
    kurz: 'Sechs Spalten für Politik, Wirtschaft, Gesellschaft, Technologie, Umwelt und Recht; jeder Faktor mit Wirkungsstärke, Zeithorizont und Einordnung als Chance oder Risiko.',
    daten: { spalten: [{ k: 'dimension', label: 'Dimension', typ: 'text' }, { k: 'faktor', label: 'Faktor', typ: 'text' }, { k: 'wirkung', label: 'Wirkung 1 bis 5', typ: 'zahl' }, { k: 'zeit', label: 'Zeithorizont', typ: 'text' }, { k: 'art', label: 'Chance oder Risiko', typ: 'text' }] },
    felder: [{ k: 'dimensionen', typ: 'strs', label: 'Dimensionen (Reihenfolge)', std: 'Politik\nWirtschaft\nGesellschaft\nTechnologie\nUmwelt\nRecht' }],
    plaene: [['spalte', 'Dimension für Dimension'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Regulierung und Technologie prägen das Umfeld, die stärksten Risiken kommen aus dem Recht', untertitel: 'Einflussfaktoren auf die Sicherheitsstrategie bis 2030 mit Wirkung von 1 (gering) bis 5 (sehr hoch)', quelle: 'Umfeldanalyse, Beispielinhalte',
      daten: { spalten: [{ k: 'dimension', label: 'Dimension', typ: 'text' }, { k: 'faktor', label: 'Faktor', typ: 'text' }, { k: 'wirkung', label: 'Wirkung', typ: 'zahl' }, { k: 'zeit', label: 'Zeithorizont', typ: 'text' }, { k: 'art', label: 'Art', typ: 'text' }],
        zeilen: [['Politik', 'Geopolitische Spannungen', 5, 'kurz', 'Risiko'], ['Politik', 'Förderung europäischer Cloud', 3, 'mittel', 'Chance'], ['Wirtschaft', 'Kostendruck im Betrieb', 4, 'kurz', 'Risiko'], ['Wirtschaft', 'Konsolidierung der Anbieter', 3, 'mittel', 'Risiko'],
          ['Gesellschaft', 'Fachkräftemangel', 5, 'lang', 'Risiko'], ['Gesellschaft', 'Vertrauen als Kaufgrund', 3, 'mittel', 'Chance'], ['Technologie', 'KI in Angriff und Abwehr', 5, 'kurz', 'beides'], ['Technologie', 'Passwortlose Anmeldung', 4, 'mittel', 'Chance'], ['Technologie', 'Quantensichere Verfahren', 3, 'lang', 'Risiko'],
          ['Umwelt', 'Energiebedarf der Rechenzentren', 2, 'mittel', 'Risiko'], ['Umwelt', 'Klimafolgen für Standorte', 2, 'lang', 'Risiko'], ['Recht', 'NIS2-Aufsicht', 5, 'kurz', 'Risiko'], ['Recht', 'EU AI Act', 4, 'mittel', 'beides'], ['Recht', 'NIS2-Umsetzung', 4, 'kurz', 'Chance']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Faktoren.');
      const dims = GS.strs(B.f('dimensionen', '')), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, gap = 14;
      rows.forEach((r) => { if (!dims.includes(String(r.dimension))) { dims.push(String(r.dimension)); } });
      const cw = (box.w - gap * (dims.length - 1)) / dims.length, kopf = lab * 3.2, legH = sm * 2, plan = B.plan;
      /* Art in beiden Sprachen erkennen: Chance/opportunity, Risiko/risk/threat */
      const art = (a) => { a = String(a || '').toLowerCase(); return a.startsWith('ch') || a.startsWith('op') ? 'Chance' : a.startsWith('ri') || a.startsWith('th') ? 'Risiko' : 'beides'; };
      /* Kennzeichen passt nicht neben den Zeithorizont (lange Wörter, etwa im Englischen): dann alle Kennzeichen eine Zeile höher, damit sie einheitlich stehen */
      const chipW = (r) => GS.textW(B.t(art(r.art)), sm, 700, T) + 16, hcAlle = rows.some((r) => 16 + 5 * 14 + 8 + GS.textW(String(r.zeit || ''), sm, 400, T) + 8 > cw - 10 - chipW(r)) ? sm * 1.6 : 0;
      const maxN = GS.max(dims.map((d) => rows.filter((r) => String(r.dimension) === d).length)), kh = Math.min(170, (box.h - kopf - legH - (maxN - 1) * 10) / Math.max(1, maxN));
      /* ohne Bewertung bleibt der Faktor stehen, aber ohne Wirkungsskala */
      const hatW = (r) => GS.zahlLesen(r.wirkung) != null; B.luecke(rows.filter((r) => !hatW(r)).length);
      GS.D.meldeSkala(B, rows, ['wirkung'], 0, 5);
      dims.forEach((d, j) => {
        const x = box.x + j * (cw + gap), st = plan === 'spalte' ? j + 1 : 0, base = { st, grp: 'd' + j, kat: d }; if (plan === 'spalte') B.schritt(st, d);
        const arr = rows.filter((r) => String(r.dimension) === d).sort((a, b) => GS.num(b.wirkung) - GS.num(a.wirkung));
        S.nummer(B, 'd:' + j, x, box.y, d.charAt(0), base, { s: 44 });
        B.text(Object.assign({}, base, { id: 'd:' + j + ':t', x: x + 54, y: box.y, h: 44, w: cw - 54, text: d, size: lab, weight: 700, color: 'title', va: 'middle', maxLines: 1 }));
        B.text(Object.assign({}, base, { id: 'd:' + j + ':n', x: x, y: box.y + 52, w: cw, text: B.tn(arr.length, '1 Faktor', '{n} Faktoren'), size: sm, color: 'muted' }));
        arr.forEach((r, q) => {
          const y = box.y + kopf + q * (kh + 10), a = art(r.art), w = GS.clamp(Math.round(GS.num(r.wirkung)), 0, 5), b2 = Object.assign({}, base, { ord: q, tip: GS.tip(String(r.faktor), [!hatW(r) ? null : w ? B.t('Wirkung {w} von 5 ({s})', { w, s: B.t(S.STAERKE[w - 1]) }) : B.t('Wirkung {w} von 5', { w }), B.t('Zeithorizont: {z}', { z: r.zeit || '' }), B.t(a)]) });
          B.rect(Object.assign({}, b2, { id: 'f:' + j + ':' + q, x, y, w: cw, h: kh, fill: 'panel2', stroke: w >= 5 ? 'primary' : null, sw: w >= 5 ? 2 : 0, rx: 4 }));
          const s = 11, chip = B.t(a === 'Risiko' ? 'Risiko' : a === 'Chance' ? 'Chance' : 'beides'), cwid = GS.textW(chip, sm, 700, T) + 16;
          const hc = hcAlle;
          B.text(Object.assign({}, b2, { id: 'f:' + j + ':' + q + ':t', x: x + 16, y: y + 12, w: cw - 28, h: kh - 12 - sm * 2.6 - hc, text: String(r.faktor || ''), size: sm, weight: 700, bind: GS.D.cellBind(r, B, 'faktor') }));
          const yb = y + kh - sm * 1.9;
          if (hatW(r)) GS.range(5).forEach((i) => B.rect(Object.assign({}, b2, { id: 'f:' + j + ':' + q + ':w' + i, x: x + 16 + i * (s + 3), y: yb + 4, w: s, h: s, fill: i < w ? 'primary' : null, stroke: i < w ? null : 'lineStrong', sw: 1.2, dl: 0.1 })));
          B.text(Object.assign({}, b2, { id: 'f:' + j + ':' + q + ':z', x: x + 16 + 5 * (s + 3) + 8, y: yb + 4 + s / 2, vAnchor: 'middle', text: String(r.zeit || ''), size: sm, color: 'muted', dl: 0.15, bind: GS.D.cellBind(r, B, 'zeit') }));
          B.text(Object.assign({}, b2, { id: 'f:' + j + ':' + q + ':c', x: x + cw - 10 - cwid, y: yb - hc, w: cwid, h: sm * 1.35, text: chip, size: sm, weight: 700, color: a === 'Risiko' ? '#FFFFFF' : a === 'Chance' ? '#FFFFFF' : 'text', fill: a === 'Risiko' ? 'neg' : a === 'Chance' ? 'primary' : 'bg', rx: 3, align: 'center', va: 'middle', dl: 0.2, bind: GS.D.cellBind(r, B, 'art') }));
        });
      });
      const ly = box.y + box.h - legH / 2; let lx = box.x;
      GS.range(5).forEach((i) => B.rect({ id: 'lg:w' + i, x: lx + i * 14, y: ly - 5, w: 11, h: 11, fill: i < 3 ? 'primary' : null, stroke: i < 3 ? null : 'lineStrong', sw: 1.2, st: 0, dim: false, role: 'legende' }));
      lx += 80; const t1 = B.text({ id: 'lg:wt', x: lx, y: ly, vAnchor: 'middle', text: B.t('Wirkung von 1 bis 5, Zeithorizont kurz, mittel oder lang. Farbige Kante: Wirkung 5.'), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
    }
  });
})();
