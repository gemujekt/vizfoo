/* vizfoo · Module: Verläufe und Vergleiche im Detail (11)
   Horizontgraph, Radialverlauf, Differenzfläche, Indexverlauf, Stufenverlauf, Spannenband, Tages- und Wochenprofil, Tacho,
   parallele Koordinaten, Punktmatrix, Radialbalken. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    hebe: { k: 'hebe', typ: 'text', label: 'Hervorheben', std: '' }
  };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  /* Zeitrahmen: Wertachse links, Grundlinie, Zeitpunkte unten, Platz für Endbeschriftung rechts */
  const zeitRahmen = (B, xs, lo, hi, opt) => {
    opt = opt || {}; const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein');
    const ticks = GS.ticks(lo, hi, 5), tickW = GS.max(ticks.map((t) => GS.textW(GS.fmt(t, GS.decFor(ticks)), sm, 400, T))) + 24;
    const x0 = box.x + tickW, x1 = box.x + box.w - (opt.endW || 20), top = box.y + (opt.yTitel ? sm * 1.8 : 8), bot = box.y + box.h - lab * 1.9;
    const ysk = GS.lin(lo, hi, bot, top), xp = (i) => (xs.length === 1 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (xs.length - 1));
    if (opt.yTitel) GS.achsTitel(B, opt.yTitel, box.x, box.y);
    GS.wertAchse(B, ysk, x0 - 10, ticks, {});
    B.line({ id: 'basis', role: 'achse', x1: x0 - 10, y1: opt.basisY != null ? opt.basisY : bot, x2: x1, y2: opt.basisY != null ? opt.basisY : bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
    const every = Math.max(1, Math.ceil(xs.length / Math.max(2, Math.floor((x1 - x0) / (GS.max(xs.map((x) => GS.textW(x, lab, 400, T))) + 24)))));
    xs.forEach((x, i) => { if (i % every === 0 || i === xs.length - 1) B.text({ id: 'xl:' + i, role: 'achse', x: xp(i), y: bot + 12, anchor: 'middle', text: x, size: lab, color: 'muted', st: 0, ef: 'einblenden', dim: false }); });
    return { x0, x1, top, bot, ysk, xp, ticks };
  };
  const endBeschriftung = (B, ends, top, bot, dec, ein, opt) => {
    opt = opt || {}; const T = B.T, lab = B.fs('label');
    GS.entzerren(ends, top, bot);
    ends.forEach((e) => {
      const c = GS.textFarbe(e.color, T), xl = e.x + 16;
      B.circle({ id: 'end:' + e.k, cx: e.x, cy: e.cy, r: 8, fill: e.color, st: e.st, ord: 2, dl: 0.8, grp: e.k, ef: 'wachsen', wvon: 0 });
      B.text({ id: 'endv:' + e.k, x: xl, y: e.y - lab * 1.2, text: e.text != null ? e.text : fz(e.v, dec, ein), size: lab, weight: 700, color: c, st: e.st, ord: 2, dl: 0.85, grp: e.k, ef: e.text != null ? 'einblenden' : 'zaehlen', zahl: e.text != null ? undefined : D.zahl(e.v, dec, ein), maxLines: 1 });
      B.text({ id: 'endn:' + e.k, x: xl, y: e.y + 2, w: opt.endW - 20, text: e.label, size: B.fs('klein'), color: c, st: e.st, ord: 2, dl: 0.9, grp: e.k, ef: 'einblenden', maxLines: 2 });
    });
  };

  /* ================================================================ 148 Horizontgraph */
  GS.modul({
    key: 'horizont', gruppe: 'zahlen', name: 'Viele Verläufe kompakt (Horizontgraph)', symbol: 'kennzahl',
    kurz: 'Je Reihe ein schmales Band: Der Wert wird in drei Farbstufen gefaltet, dunkler heißt höher; negative Werte erscheinen gespiegelt in der Gegenfarbe. Viele Reihen passen untereinander.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [F.einheit, F.dec, { k: 'baender', typ: 'zahl', label: 'Farbstufen je Band', std: 3 }, { k: 'gemeinsam', typ: 'bool', label: 'Gemeinsame Skala für alle Reihen', std: false }],
    plaene: [['reihe', 'Je Reihe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Last der Alarmbearbeitung verlagert sich vom Netz zur Identität, Cloud wächst stetig', untertitel: 'Alarme je Woche nach Quelle, Januar bis Dezember 2026; dunkler = mehr Alarme, drei Stufen je Band', quelle: 'SIEM, Beispieldaten',
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'netz', label: 'Netz', typ: 'zahl' }, { k: 'identitaet', label: 'Identität', typ: 'zahl' }, { k: 'cloud', label: 'Cloud', typ: 'zahl' }, { k: 'endgeraet', label: 'Endgeräte', typ: 'zahl' }, { k: 'mail', label: 'E-Mail', typ: 'zahl' }, { k: 'anwendung', label: 'Anwendungen', typ: 'zahl' }],
        zeilen: MON.map((m, i) => [m, Math.round(420 - i * 28 + 40 * Math.sin(i)), Math.round(120 + i * 34 + 30 * Math.cos(i * 1.3)), Math.round(60 + i * i * 2.6), Math.round(210 + 60 * Math.sin(i * 0.9)), Math.round(300 + (i === 7 ? 260 : 0) + 20 * Math.cos(i)), Math.round(90 + 25 * Math.sin(i * 2))]) }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B), ein = D.einheit(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const xs = rows.map((r) => String(r.x)), n = xs.length, nB = GS.clamp(Math.round(B.fn('baender', 3)), 2, 5), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const V = R.map((s) => rows.map((r) => GS.zahlLesen(r[s.k]))), da = (v) => v.filter((x) => x != null), alle = da([].concat(...V)), dec = D.dec(B, alle); B.luecke(D.zellen(rows, R.map((s) => s.k)));
      const labW = Math.min(box.w * 0.22, GS.max(R.map((s) => GS.textW(s.label, lab, 700, T))) + 24), valW = GS.max(alle.map((v) => GS.textW(fz(v, dec, ein), lab, 700, T))) + 28;
      const x0 = box.x + labW, x1 = box.x + box.w - valW, bodenH = lab * 1.9, rowH = Math.min(120, (box.h - bodenH) / R.length), bandH = rowH * 0.86;
      const xp = (i) => (n === 1 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (n - 1));
      const amaxAll = GS.max(alle.map(Math.abs)) || 1;
      const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((x1 - x0) / (GS.max(xs.map((x) => GS.textW(x, sm, 400, T))) + 20)))));
      const yb0 = box.y + R.length * rowH;
      xs.forEach((x, i) => { if (i % every === 0 || i === n - 1) B.text({ id: 'xl:' + i, role: 'achse', x: xp(i), y: yb0 + 10, anchor: 'middle', text: x, size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' }); });
      R.forEach((s, j) => {
        const st = B.plan === 'reihe' ? j + 1 : 0; if (B.plan === 'reihe') B.schritt(j + 1, s.label);
        const yb = box.y + (j + 1) * rowH - (rowH - bandH) / 2, amax = B.fb('gemeinsam') ? amaxAll : (GS.max(da(V[j]).map(Math.abs)) || 1), bandV = amax / nB;
        const base = { st, ord: j, grp: s.k, kat: s.label, tip: GS.tip(s.label, [B.t('Maximum {v}', { v: fz(GS.max(da(V[j])), dec, ein) }), B.t('eine Stufe = {v}', { v: fz(bandV, dec, ein) })]) };
        B.line(Object.assign({ id: 'h:' + s.k + ':b', x1: x0, y1: yb, x2: x1, y2: yb, stroke: 'line', sw: 1, role: 'raster', dim: false }, base));
        [1, -1].forEach((sg) => GS.range(nB).forEach((b) => {
          D.abschnitte(V[j]).forEach((t, q) => {
          const st0 = D.stuetzen(t, xp, n), top = st0.map(([i, x]) => [x, yb - GS.clamp((Math.max(0, sg * V[j][i]) - b * bandV) / bandV, 0, 1) * bandH]);
          if (!top.some((p) => p[1] < yb - 0.5)) return;
          const col = sg > 0 ? stufe(T.seq.slice(2), b / Math.max(1, nB - 1)) : GS.mix(T.c.neg, T.c.bg, 0.6 - 0.45 * b / Math.max(1, nB - 1));
          B.poly(Object.assign({ id: 'h:' + s.k + ':' + (sg > 0 ? 'p' : 'n') + b + (q ? '~' + (q + 1) : ''), pts: [[t[0] ? top[0][0] : x0, yb]].concat(top, [[t[1] < n - 1 ? top[top.length - 1][0] : x1, yb]]), closed: true, fill: col, stroke: null, ef: 'aufdecken', ori: 'links', dl: 0.15 * b }, base)); });
        }));
        V[j].forEach((v, i) => v != null && B.circle(Object.assign({ id: 'hit:' + s.k + ':' + i, cx: xp(i), cy: yb - bandH / 2, r: Math.min(18, (x1 - x0) / n / 2), hit: true, tip: GS.tip(xs[i], [s.label + ': ' + fz(v, dec, ein)]), bind: D.cellBind(rows[i], B, s.k) }, base)));
        B.text(Object.assign({ id: 'h:' + s.k + ':l', x: box.x, y: yb - bandH / 2, vAnchor: 'middle', w: labW - 16, text: s.label, size: lab, weight: 700, align: 'right', maxLines: 2, ef: 'einblenden' }, base));
        const last = da(V[j]).pop(); if (last == null) return;
        B.text(Object.assign({ id: 'h:' + s.k + ':v', x: x1 + 12, y: yb - bandH / 2, vAnchor: 'middle', text: fz(last, dec, ein), size: lab, weight: 700, color: 'text', ef: 'zaehlen', zahl: D.zahl(last, dec, ein), dl: 0.5 }, base));
      });
      B.text({ id: 'hinweis', x: x0, y: yb0 + 10 + sm * 1.4, w: x1 - x0, text: B.fb('gemeinsam') ? B.t('{n} Stufen je Band, gemeinsame Skala bis {v}; rechts der letzte Wert.', { n: nB, v: fz(amaxAll, dec, ein) }) : B.t('{n} Stufen je Band, Skala je Reihe bis zu ihrem Maximum; rechts der letzte Wert.', { n: nB }), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1 });
    }
  });

  /* ================================================================ 149 Jahreszyklus im Kreis (Radialverlauf) */
  GS.modul({
    key: 'zyklus', gruppe: 'zahlen', name: 'Jahreszyklus im Kreis (Radialverlauf)', symbol: 'lebenszyklus',
    kurz: 'Monate oder Phasen im Kreis, jede Reihe ein geschlossener Verlauf von innen (niedrig) nach außen (hoch). Saisonale Muster und Jahresvergleiche auf einen Blick.',
    daten: { spalten: [{ k: 'x', label: 'Phase', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [F.einheit, F.dec, { k: 'punkte', typ: 'bool', label: 'Punkte zeigen', std: true }, { k: 'flaeche', typ: 'bool', label: 'Erste Reihe als Fläche', std: false }],
    plaene: [['reihe', 'Je Reihe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Phishing-Wellen kehren jedes Jahr im Frühjahr und vor Weihnachten wieder, 2026 liegt durchgehend höher', untertitel: 'Gemeldete Phishing-Mails je Monat in Tausend, 2024 bis 2026', quelle: 'Mail-Gateway, Beispieldaten',
      felder: { einheit: 'Tsd.', punkte: true },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'j24', label: '2024', typ: 'zahl' }, { k: 'j25', label: '2025', typ: 'zahl' }, { k: 'j26', label: '2026', typ: 'zahl' }],
        zeilen: [['Jan', 8.1, 9.4, 11.2], ['Feb', 8.6, 10.1, 12.0], ['Mär', 11.9, 13.2, 15.8], ['Apr', 12.4, 13.8, 16.1], ['Mai', 9.2, 10.3, 12.9], ['Jun', 7.8, 8.9, 11.0], ['Jul', 7.1, 8.2, 10.4], ['Aug', 7.4, 8.6, 10.9], ['Sep', 9.0, 10.5, 12.6], ['Okt', 10.2, 11.9, 14.0], ['Nov', 13.1, 15.0, 17.9], ['Dez', 14.6, 16.8, 19.7]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B), ein = D.einheit(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      D.legendeReihen(B, R, 'linie');
      const xs = rows.map((r) => String(r.x)), n = xs.length, V = R.map((s) => rows.map((r) => GS.zahlLesen(r[s.k]))), da = (v) => v.filter((x) => x != null), all = da([].concat(...V)), dec = D.dec(B, all);
      const [lo, hi] = GS.nice(Math.min(0, GS.min(all)), GS.max(all), 4), ticks = GS.ticks(lo, hi, 4), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const cx = box.x + box.w / 2, cy = box.y + box.h / 2, Rm = Math.min(box.w, box.h) / 2 - lab * 2.4, r0 = Rm * 0.2, rs = GS.lin(lo, hi, r0, Rm);
      const ang = (i) => (i / n) * 2 * Math.PI, pt = (i, r) => [cx + r * Math.sin(ang(i)), cy - r * Math.cos(ang(i))];
      ticks.forEach((t, i) => { if (t <= lo) return; B.circle({ id: 'ring:' + i, cx, cy, r: rs(t), fill: null, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' }); const a = Math.PI / n, q = [cx + rs(t) * Math.sin(a) + 6, cy - rs(t) * Math.cos(a)]; B.text({ id: 'ring:' + i + ':t', x: q[0], y: q[1], vAnchor: 'middle', text: fz(t, GS.decFor(ticks), ''), size: sm, color: 'muted', fill: T.c.bg, st: 0, dim: false, role: 'achse' }); });
      xs.forEach((x, i) => {
        const p = pt(i, Rm), q = pt(i, Rm + lab * 0.7), a = ang(i), ca = Math.cos(a), sa = Math.sin(a);
        B.line({ id: 'sp:' + i, x1: cx + r0 * sa, y1: cy - r0 * ca, x2: p[0], y2: p[1], stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
        B.text({ id: 'kat:' + i, x: q[0], y: q[1], anchor: Math.abs(sa) < 0.15 ? 'middle' : sa > 0 ? 'start' : 'end', vAnchor: 'middle', text: x, size: lab, color: 'muted', st: 0, dim: false, role: 'achse', kat: x, bind: D.cellBind(rows[i], B, 'x') });
      });
      B.luecke(D.zellen(rows, R.map((s) => s.k)));
      R.forEach((s, j) => {
        const st = B.plan === 'reihe' ? j + 1 : 0; if (B.plan === 'reihe') B.schritt(j + 1, s.label);
        const W = da(V[j]); if (!W.length) return; const voll = W.length === n, vmax = GS.max(W), vmin = GS.min(W);
        const pts = V[j].map((v, i) => (v == null ? null : pt(i, rs(v)))), base = { st, ord: j, grp: s.k, kat: s.label };
        if (j === 0 && voll && B.fb('flaeche')) B.poly(Object.assign({ id: 'fl:' + s.k, pts, closed: true, fill: GS.mix(s.color, T.c.bg, 0.75), stroke: null, ef: 'einblenden' }, base));
        D.linienzug(B, Object.assign({ id: 'li:' + s.k, stroke: s.color, sw: j === R.length - 1 ? 5 : 3.5, fill: null, ef: 'zeichnen', cap: 'round', tip: GS.tip(s.label, [B.t('Maximum {v} ({x})', { v: fz(vmax, dec, ein), x: xs[V[j].indexOf(vmax)] }), B.t('Minimum {v} ({x})', { v: fz(vmin, dec, ein), x: xs[V[j].indexOf(vmin)] })]) }, base), pts.concat([pts[0]]));
        V[j].forEach((v, i) => { if (v == null) return; const p = pts[i], tip = GS.tip(xs[i], [s.label + ': ' + fz(v, dec, ein)]);
          if (B.fb('punkte', true)) B.circle(Object.assign({ id: 'pt:' + s.k + ':' + i, cx: p[0], cy: p[1], r: 6, fill: 'bg', stroke: s.color, sw: 2.5, ef: 'wachsen', wvon: 0, dl: 0.5 + i * 0.04, tip }, base));
          B.circle(Object.assign({ id: 'hit:' + s.k + ':' + i, cx: p[0], cy: p[1], r: 16, hit: true, tip, bind: D.cellBind(rows[i], B, s.k) }, base)); });
        const im = V[j].indexOf(vmax), pm = pt(im, rs(V[j][im]) - 22);
        if (j === R.length - 1) B.text(Object.assign({ id: 'max:' + s.k, x: pm[0], y: pm[1], anchor: 'middle', vAnchor: 'middle', text: fz(V[j][im], dec, ein), size: sm, weight: 700, color: GS.textFarbe(s.color, T), fill: T.c.bg, rx: 2, ef: 'einblenden', dl: 0.9 }, base));
      });
      B.text({ id: 'mitte', x: cx - r0, y: cy - sm * 0.7, w: 2 * r0, text: fz(lo, GS.decFor(ticks), ''), size: sm, color: 'muted', align: 'center', st: 0, dim: false, role: 'achse' });
    }
  });

  /* ================================================================ 150 Zwei Verläufe mit Differenzfläche */
  GS.modul({
    key: 'differenz', gruppe: 'zahlen', name: 'Zwei Verläufe mit Differenzfläche', symbol: 'kennzahl',
    kurz: 'Zwei Linien, die Fläche dazwischen eingefärbt: positiv, wo die erste über der zweiten liegt, negativ darunter; Schnittpunkte werden berechnet. Zeigt, wann sich ein Verhältnis dreht.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'a', label: 'Reihe A', typ: 'zahl' }, { k: 'b', label: 'Reihe B', typ: 'zahl' }] },
    felder: [F.einheit, F.dec, { k: 'null', typ: 'bool', label: 'Achse bei null beginnen', std: true }, { k: 'posText', typ: 'text', label: 'Wort für A über B', std: 'Überschuss' }, { k: 'negText', typ: 'text', label: 'Wort für A unter B', std: 'Rückstand' }],
    plaene: [['std', 'Linie A, Linie B, Differenz'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Seit Juni werden mehr Schwachstellen geschlossen als neu gemeldet, der Rückstand schmilzt', untertitel: 'Neu gemeldete und geschlossene kritische Schwachstellen je Monat 2026', quelle: 'Schwachstellenmanagement, Beispieldaten',
      felder: { posText: 'Abbau des Rückstands', negText: 'Rückstand wächst' },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'a', label: 'Geschlossen', typ: 'zahl' }, { k: 'b', label: 'Neu gemeldet', typ: 'zahl' }],
        zeilen: [['Jan', 38, 61], ['Feb', 41, 58], ['Mär', 47, 63], ['Apr', 52, 60], ['Mai', 58, 59], ['Jun', 66, 57], ['Jul', 71, 54], ['Aug', 69, 52], ['Sep', 78, 56], ['Okt', 82, 55]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.alleReihen(B).slice(0, 2), ein = D.einheit(B); if (!rows.length || R.length < 2) return B.warnung('Zwei Zahlenspalten nötig.');
      const xs = rows.map((r) => String(r.x)), n = xs.length, A = rows.map((r) => GS.zahlLesen(r[R[0].k])), Bv = rows.map((r) => GS.zahlLesen(r[R[1].k])), alle = A.concat(Bv).filter((v) => v != null), dec = D.dec(B, alle);
      if (A.every((v) => v == null) || Bv.every((v) => v == null)) return B.warnung('Zwei Zahlenspalten nötig.'); B.luecke(D.zellen(rows, [R[0].k, R[1].k]));
      const paar = (i) => A[i] != null && Bv[i] != null;
      let lo = GS.min(alle), hi = GS.max(alle); if (B.fb('null', true)) lo = Math.min(0, lo); [lo, hi] = GS.nice(lo, hi, 5);
      const lab = B.fs('label'), sm = B.fs('klein'), endW = Math.min(B.box.w * 0.28, GS.max(R.map((s) => GS.textW(s.label, sm, 400, T))) + 60);
      const Z = zeitRahmen(B, xs, lo, hi, { endW });
      const punkte = (W) => W.map((v, i) => (v == null ? null : [Z.xp(i), Z.ysk(v)])), pa = punkte(A), pb = punkte(Bv);
      const plan = B.plan === 'std'; if (plan) { B.schritt(1, R[0].label); B.schritt(2, R[1].label); B.schritt(3, B.t('Differenz')); }
      const posT = B.f('posText', B.t('Überschuss')), negT = B.f('negText', B.t('Rückstand'));
      /* Flächen zwischen den Linien, an Schnittpunkten geteilt */
      const pos = [], neg = []; let cur = [], curSg = 0;
      const flush = () => { if (cur.length >= 2) { const poly = cur.map((q) => q[0]).concat(cur.slice().reverse().map((q) => q[1])); (curSg > 0 ? pos : neg).push(poly); } cur = []; };
      for (let i = 0; i < n; i++) {
        if (!paar(i)) { flush(); curSg = 0; continue; } /* ohne einen der beiden Werte gibt es keine Differenz */
        const d = A[i] - Bv[i], sg = d > 0 ? 1 : d < 0 ? -1 : curSg;
        if (cur.length && sg !== curSg && sg !== 0) { /* Schnittpunkt zwischen i-1 und i */
          const d0 = A[i - 1] - Bv[i - 1], t = d0 / (d0 - d), xm = Z.xp(i - 1) + t * (Z.xp(i) - Z.xp(i - 1)), ym = Z.ysk(A[i - 1] + t * (A[i] - A[i - 1]));
          cur.push([[xm, ym], [xm, ym]]); flush(); cur.push([[xm, ym], [xm, ym]]);
        }
        if (sg !== 0) curSg = sg; cur.push([pa[i], pb[i]]);
      }
      flush();
      const segsVon = (polys) => { const out = []; polys.forEach((p) => { p.forEach((q, i) => out.push([i ? 'L' : 'M', q[0], q[1]])); out.push(['Z']); }); return out; };
      const sumPos = GS.sum(A.map((v, i) => (paar(i) ? Math.max(0, v - Bv[i]) : 0))), sumNeg = GS.sum(A.map((v, i) => (paar(i) ? Math.max(0, Bv[i] - v) : 0)));
      if (pos.length) B.path({ id: 'diff:pos', segs: segsVon(pos), fill: GS.mix(T.c.pos, T.c.bg, 0.55), st: plan ? 3 : 0, ord: 0, kat: posT, ef: 'einblenden', tip: GS.tip(posT, [B.t('{a} über {b}', { a: R[0].label, b: R[1].label }), B.t('Summe {v}', { v: fz(sumPos, dec, ein) })]) });
      if (neg.length) B.path({ id: 'diff:neg', segs: segsVon(neg), fill: GS.mix(T.c.neg, T.c.bg, 0.6), st: plan ? 3 : 0, ord: 0, kat: negT, ef: 'einblenden', tip: GS.tip(negT, [B.t('{a} unter {b}', { a: R[0].label, b: R[1].label }), B.t('Summe {v}', { v: fz(sumNeg, dec, ein) })]) });
      [[R[0], pa, A, 1, 'primary', 5], [R[1], pb, Bv, 2, 'muted', 3.5]].forEach(([s, p, v, stp, col, sw]) => {
        const st = plan ? stp : 0, base = { st, ord: 1, grp: s.k, kat: s.label };
        D.linienzug(B, Object.assign({ id: 'li:' + s.k, stroke: col, sw, dash: stp === 2 ? 'dash' : null, ef: 'zeichnen', cap: 'round', tip: GS.tip(s.label, []) }, base), p);
        v.forEach((val, i) => val != null && B.circle(Object.assign({ id: 'hit:' + s.k + ':' + i, cx: p[i][0], cy: p[i][1], r: 16, hit: true, tip: GS.tip(xs[i], !paar(i) ? [s.label + ': ' + fz(val, dec, ein)] : [R[0].label + ': ' + fz(A[i], dec, ein), R[1].label + ': ' + fz(Bv[i], dec, ein), B.t('Differenz {v}', { v: GS.mitEinheit(GS.fmtS(A[i] - Bv[i], dec), ein) })]), bind: D.cellBind(rows[i], B, s.k) }, base)));
      });
      const ende = (s, W, p, st, color) => { const i = n - 1 - W.slice().reverse().findIndex((v) => v != null); return { k: s.k, label: s.label, v: W[i], x: p[i][0], cy: p[i][1], y: p[i][1], h: lab * 2.5, st: plan ? st : 0, color }; };
      const ends = [ende(R[0], A, pa, 1, T.c.primary), ende(R[1], Bv, pb, 2, T.c.muted)];
      endBeschriftung(B, ends, Z.top, Z.bot, dec, ein, { endW });
      /* Legende der Flächen unten rechts im Zeichenbereich */
      const lx = Z.x0 + 8, ly = Z.top + 4; let xx = lx;
      [[posT, GS.mix(T.c.pos, T.c.bg, 0.55), sumPos], [negT, GS.mix(T.c.neg, T.c.bg, 0.6), sumNeg]].forEach(([w, c, sum], i) => {
        B.rect({ id: 'lg:' + i, x: xx, y: ly, w: sm * 0.9, h: sm * 0.9, fill: c, st: plan ? 3 : 0, dim: false, role: 'legende' });
        const t = B.text({ id: 'lg:' + i + ':t', x: xx + sm * 0.9 + 8, y: ly + sm * 0.45, vAnchor: 'middle', text: B.t('{w} (Summe {v})', { w, v: fz(sum, dec, ein) }), size: sm, color: 'muted', st: plan ? 3 : 0, dim: false, role: 'legende' });
        xx += sm * 0.9 + 8 + t.w + 30;
      });
    }
  });

  /* ================================================================ 151 Indexierter Verlauf (Basis 100) */
  GS.modul({
    key: 'index', gruppe: 'zahlen', name: 'Indexierter Verlauf (Basis 100)', symbol: 'kennzahl',
    kurz: 'Alle Reihen auf eine Basisperiode normiert (Basis = 100), damit Verläufe unterschiedlicher Größenordnung vergleichbar werden; Endwerte als Index und Veränderung in Prozent.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'basis', typ: 'zahl', label: 'Basisperiode (Zeile, 1 = erste)', std: 1 }, { k: 'basiswert', typ: 'zahl', label: 'Basiswert', std: 100 }, F.hebe],
    plaene: [['reihe', 'Je Reihe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Zahl der KI-Agenten hat sich seit 2024 versiebenfacht, die Belegschaft ist nahezu konstant', untertitel: 'Identitäten im Verzeichnis nach Art, indexiert auf 2024 = 100', quelle: 'Identitätsverzeichnis, Beispieldaten',
      felder: { basis: 1, basiswert: 100, hebe: 'KI-Agenten' },
      daten: { spalten: [{ k: 'x', label: 'Jahr', typ: 'text' }, { k: 'mensch', label: 'Mitarbeitende', typ: 'zahl' }, { k: 'dienst', label: 'Dienstkonten', typ: 'zahl' }, { k: 'agenten', label: 'KI-Agenten', typ: 'zahl' }],
        zeilen: [['2024', 4300, 12400, 1100], ['Q2 2025', 4320, 14100, 1900], ['2025', 4300, 16200, 3800], ['Q2 2026', 4350, 18100, 6200], ['2026', 4400, 19800, 8600]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); let R = D.reihen(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const xs = rows.map((r) => String(r.x)), n = xs.length, bi = GS.clamp(Math.round(B.fn('basis', 1)) - 1, 0, n - 1), bw = B.fn('basiswert', 100) || 100;
      const hebe = B.f('hebe', '');
      /* ohne Wert über null in der Basisperiode gibt es keinen Index: Reihe auslassen und nennen */
      R = R.filter((s) => { const gut = GS.num(rows[bi][s.k]) > 0; if (!gut) B.warnung('„{s}“ ist ausgelassen: In der Basisperiode {x} steht kein Wert über null.', { s: s.label, x: xs[bi] }); return gut; }); if (!R.length) return;
      const V = R.map((s) => { const b = GS.num(rows[bi][s.k]); return rows.map((r) => { const v = GS.zahlLesen(r[s.k]); return v == null ? null : v / b * bw; }); }), all = [].concat(...V).filter((v) => v != null);
      /* davor und danach leer: Die Reihe beginnt später oder endet früher; nur Lücken dazwischen werden gemeldet */
      B.luecke(GS.sum(V.map(D.innen)));
      const [lo, hi] = GS.nice(Math.min(bw * 0.9, GS.min(all)), GS.max(all), 5), lab = B.fs('label'), sm = B.fs('klein');
      const endW = Math.min(B.box.w * 0.3, GS.max(R.map((s) => GS.textW(s.label, sm, 400, T))) + 70);
      const Z = zeitRahmen(B, xs, lo, hi, { endW, basisY: null });
      B.line({ id: 'basislinie', x1: Z.x0, y1: Z.ysk(bw), x2: Z.x1, y2: Z.ysk(bw), stroke: 'text', sw: 2, dash: 'dash', st: 0, dim: false, role: 'referenz', ef: 'aufdecken' });
      B.text({ id: 'basislinie:t', x: Z.x0 + 8, y: Z.ysk(bw) + 8, text: B.t('Basis {x} = {v}', { x: xs[bi], v: GS.fmt(bw, 0) }), size: sm, color: 'text', st: 0, dim: false, role: 'referenz' });
      const ends = [];
      R.forEach((s, j) => {
        const st = B.plan === 'reihe' ? j + 1 : 0; if (B.plan === 'reihe') B.schritt(j + 1, s.label);
        const hl = hebe ? hebe === s.label : true, col = hl ? s.color : D.hell(B, s.color, 0.55), pts = V[j].map((v, i) => (v == null ? null : [Z.xp(i), Z.ysk(v)])), li = n - 1 - V[j].slice().reverse().findIndex((v) => v != null), base = { st, ord: j, grp: s.k, kat: s.label };
        D.linienzug(B, Object.assign({ id: 'li:' + s.k, stroke: col, sw: hl && hebe ? 6 : 4, ef: 'zeichnen', cap: 'round', tip: GS.tip(s.label, [B.t('Index {v} am Ende', { v: GS.fmt(V[j][li], 0) })]) }, base), pts);
        V[j].forEach((v, i) => v != null && B.circle(Object.assign({ id: 'hit:' + s.k + ':' + i, cx: pts[i][0], cy: pts[i][1], r: 16, hit: true, tip: GS.tip(xs[i], [B.t('{s}: Index {v} ({w})', { s: s.label, v: GS.fmt(v, 0), w: GS.fmt(GS.num(rows[i][s.k])) }), B.t('Veränderung {p} zur Basis', { p: D.pz((v / bw - 1) * 100, 0, true) })]), bind: D.cellBind(rows[i], B, s.k) }, base)));
        ends.push({ k: s.k, label: s.label + ' (' + D.pz((V[j][li] / bw - 1) * 100, 0, true) + ')', v: V[j][li], text: GS.fmt(V[j][li], 0), x: pts[li][0], cy: pts[li][1], y: pts[li][1], h: lab * 3.7, st, color: col });
      });
      endBeschriftung(B, ends, Z.top, Z.bot, 0, '', { endW });
    }
  });

  /* ================================================================ 152 Stufenverlauf (Treppe) */
  GS.modul({
    key: 'stufen', gruppe: 'zahlen', name: 'Stufenverlauf (Treppe)', symbol: 'kennzahl',
    kurz: 'Werte, die bis zur nächsten Änderung gelten: Zinssätze, Schwellen, Preise, Bestände. Jede Änderung wird als Stufe mit Beschriftung sichtbar.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [F.einheit, F.dec, { k: 'null', typ: 'bool', label: 'Achse bei null beginnen', std: true }, { k: 'aenderungen', typ: 'bool', label: 'Änderungen beschriften', std: true }],
    plaene: [['reihe', 'Je Reihe ein Schritt'], ['stufe', 'Stufe für Stufe (erste Reihe)'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Meldefrist wurde zweimal verkürzt, von 72 auf 24 Stunden', untertitel: 'Regulatorische Vorgaben für Vorfallmeldungen, Stand je Quartal 2024 bis 2026', quelle: 'Regulatorik-Monitoring, Beispieldaten',
      felder: { einheit: 'h' },
      daten: { spalten: [{ k: 'x', label: 'Quartal', typ: 'text' }, { k: 'frist', label: 'Meldefrist in Stunden', typ: 'zahl' }],
        zeilen: [['Q1 24', 72], ['Q2 24', 72], ['Q3 24', 72], ['Q4 24', 48], ['Q1 25', 48], ['Q2 25', 48], ['Q3 25', 48], ['Q4 25', 24], ['Q1 26', 24], ['Q2 26', 24], ['Q3 26', 24], ['Q4 26', 24]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B), ein = D.einheit(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      D.legendeReihen(B, R, 'linie');
      const xs = rows.map((r) => String(r.x)), n = xs.length, V = R.map((s) => rows.map((r) => GS.zahlLesen(r[s.k]))), all = [].concat(...V).filter((v) => v != null), dec = D.dec(B, all);
      /* leer heißt nicht „unverändert“: Die Treppe ist dort unterbrochen */
      B.luecke(D.zellen(rows, R.map((s) => s.k)));
      let lo = GS.min(all), hi = GS.max(all); if (B.fb('null', true)) lo = Math.min(0, lo); [lo, hi] = GS.nice(lo, hi * 1.08, 5);
      const lab = B.fs('label'), sm = B.fs('klein'), endW = Math.min(B.box.w * 0.26, GS.max(R.map((s) => GS.textW(s.label, sm, 400, T))) + 60);
      const Z = zeitRahmen(B, xs, lo, hi, { endW }), stepW = n > 1 ? (Z.x1 - Z.x0) / (n - 1) : Z.x1 - Z.x0;
      const ends = [];
      R.forEach((s, j) => {
        const base0 = { grp: s.k, kat: s.label }, li = n - 1 - V[j].slice().reverse().findIndex((v) => v != null); let stufeNr = 0; if (li >= n) return;
        const zuege = D.abschnitte(V[j]).map(([a, b]) => { const pts = []; for (let i = a; i <= b; i++) { const v = V[j][i], x = Z.xp(i) - (n > 1 ? stepW / 2 : 0), xe = Z.xp(i) + (n > 1 ? stepW / 2 : 0); if (i === a) pts.push([Math.max(Z.x0, x), Z.ysk(v)]); else pts.push([x, Z.ysk(V[j][i - 1])], [x, Z.ysk(v)]); if (i === b) pts.push([Math.min(Z.x1, xe), Z.ysk(v)]); } return pts; });
        if (B.plan === 'reihe') { B.schritt(j + 1, s.label); }
        if (B.plan === 'stufe' && j === 0) {
          /* jede Stufe ein eigener Abschnitt */
          let start = 0;
          for (let i = 1; i <= n; i++) if (i === n || V[j][i] !== V[j][i - 1]) { if (V[j][start] == null) { start = i; continue; } stufeNr++; const st = stufeNr; B.schritt(st, xs[start] + ': ' + fz(V[j][start], dec, ein));
            const xa = Math.max(Z.x0, Z.xp(start) - stepW / 2), xb = Math.min(Z.x1, Z.xp(i - 1) + stepW / 2), y = Z.ysk(V[j][start]);
            B.line(Object.assign({ id: 'st:' + s.k + ':' + st, x1: xa, y1: y, x2: xb, y2: y, stroke: s.color, sw: 5, cap: 'round', st, ord: st, ef: 'aufdecken', ori: 'links', tip: GS.tip(i - 1 > start ? B.t('{a} bis {b}', { a: xs[start], b: xs[i - 1] }) : xs[start], [s.label + ': ' + fz(V[j][start], dec, ein)]) }, base0));
            if (start > 0 && V[j][start - 1] != null) B.line(Object.assign({ id: 'sv:' + s.k + ':' + st, x1: xa, y1: Z.ysk(V[j][start - 1]), x2: xa, y2: y, stroke: s.color, sw: 2.5, dash: 'fein', st, ord: st, ef: 'zeichnen' }, base0));
            start = i; }
        } else {
          const st = B.plan === 'reihe' ? j + 1 : 0;
          zuege.forEach((pts, q) => B.poly(Object.assign({ id: 'li:' + s.k + (q ? '~' + (q + 1) : ''), pts, stroke: s.color, sw: j === 0 ? 5 : 3.5, st, ord: j, ef: 'zeichnen', cap: 'round', tip: GS.tip(s.label, []) }, base0)));
        }
        const stAll = B.plan === 'reihe' ? j + 1 : 0;
        V[j].forEach((v, i) => {
          if (v == null) return;
          const chg = i === 0 || v !== V[j][i - 1], st = B.plan === 'stufe' && j === 0 ? (V[j].slice(0, i + 1).filter((q, k) => q != null && (k === 0 || q !== V[j][k - 1])).length) : stAll;
          B.rect(Object.assign({ id: 'hit:' + s.k + ':' + i, x: Z.xp(i) - stepW / 2, y: Z.top, w: stepW, h: Z.bot - Z.top, hit: true, st, tip: GS.tip(xs[i], [s.label + ': ' + fz(v, dec, ein)]), bind: D.cellBind(rows[i], B, s.k) }, base0));
          if (chg && B.fb('aenderungen', true) && (i > 0 || R.length === 1)) B.text(Object.assign({ id: 'chg:' + s.k + ':' + i, x: Z.xp(i) - (n > 1 ? stepW / 2 : 0) + 6, y: Z.ysk(v) - lab * 1.35, text: (i > 0 && V[j][i - 1] != null ? GS.fmtS(v - V[j][i - 1], dec) + ' → ' : '') + fz(v, dec, ein), size: sm, weight: 700, color: GS.textFarbe(s.color, T), st, ord: j, ef: 'einblenden', dl: 0.5 }, base0));
        });
        ends.push({ k: s.k, label: s.label, v: V[j][li], x: li === n - 1 ? Z.x1 : Z.xp(li) + stepW / 2, cy: Z.ysk(V[j][li]), y: Z.ysk(V[j][li]), h: lab * 2.5, st: B.plan === 'stufe' && j === 0 ? stufeNr : stAll, color: s.color });
      });
      endBeschriftung(B, ends, Z.top, Z.bot, dec, ein, { endW });
    }
  });

  /* ================================================================ 153 Verlauf mit Spanne und Mittelwert */
  GS.modul({
    key: 'spanne', gruppe: 'zahlen', name: 'Verlauf mit Spanne und Mittelwert', symbol: 'kennzahl',
    kurz: 'Band von Minimum bis Maximum je Zeitpunkt, Mittel oder Median als Linie, der Ist-Wert darüber. Zeigt, ob ein Wert im üblichen Korridor liegt oder ausbricht.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'min', label: 'Minimum', typ: 'zahl' }, { k: 'mitte', label: 'Mittel', typ: 'zahl' }, { k: 'max', label: 'Maximum', typ: 'zahl' }, { k: 'ist', label: 'Ist', typ: 'zahl' }] },
    felder: [F.einheit, F.dec, { k: 'spanneText', typ: 'text', label: 'Beschriftung Spanne', std: 'Spanne der Vorjahre' }, { k: 'mitteText', typ: 'text', label: 'Beschriftung Mittel', std: 'Mittel der Vorjahre' }, { k: 'istText', typ: 'text', label: 'Beschriftung Ist', std: 'Ist' }, { k: 'null', typ: 'bool', label: 'Achse bei null beginnen', std: true }],
    plaene: [['std', 'Spanne, Mittel, Ist'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Seit September liegt die Alarmzahl über allem, was die Vorjahre je gezeigt haben', untertitel: 'Sicherheitsalarme je Woche im Monatsmittel; Band = Spanne 2022 bis 2025, Linie = Mittel, Punkte = 2026', quelle: 'SIEM, Beispieldaten',
      felder: { spanneText: 'Spanne 2022 bis 2025', mitteText: 'Mittel 2022 bis 2025', istText: '2026' },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'min', label: 'Minimum', typ: 'zahl' }, { k: 'mitte', label: 'Mittel', typ: 'zahl' }, { k: 'max', label: 'Maximum', typ: 'zahl' }, { k: 'ist', label: '2026', typ: 'zahl' }],
        zeilen: [['Jan', 310, 380, 450, 402], ['Feb', 300, 372, 440, 395], ['Mär', 330, 410, 500, 430], ['Apr', 320, 405, 480, 440], ['Mai', 290, 360, 430, 410], ['Jun', 280, 350, 420, 415], ['Jul', 270, 340, 400, 398], ['Aug', 280, 352, 410, 418], ['Sep', 300, 380, 450, 488], ['Okt', 320, 400, 470, 536], ['Nov', 340, 420, 500, 571], ['Dez', 350, 430, 510, '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const xs = rows.map((r) => String(r.x)), n = xs.length, z = (k) => rows.map((r) => GS.zahlLesen(r[k])), mn = z('min'), mx = z('max'), mi = z('mitte').map((v, i) => (v != null ? v : mn[i] == null || mx[i] == null ? null : (mn[i] + mx[i]) / 2)), ist = z('ist');
      /* Mittel leer: Mitte der Spanne. Ist leer: noch kein Wert, etwa künftige Monate. Ohne Minimum oder Maximum ist das Band unterbrochen */
      const spanne = (i) => mn[i] != null && mx[i] != null; B.luecke(D.zellen(rows, ['min', 'max']) + D.innen(ist));
      const all = mn.concat(mx, mi, ist).filter((v) => v != null), dec = D.dec(B, all), letzt = (a) => n - 1 - a.slice().reverse().findIndex((v) => v != null); if (!all.length) return B.warnung('Keine Daten.');
      let lo = GS.min(all), hi = GS.max(all); if (B.fb('null', true)) lo = Math.min(0, lo); [lo, hi] = GS.nice(lo, hi, 5);
      const lab = B.fs('label'), sm = B.fs('klein'), endW = Math.min(B.box.w * 0.28, GS.max([B.f('istText', B.t('Ist')), B.f('mitteText', B.t('Mittel')), B.t('Maximum')].map((s) => GS.textW(s, sm, 400, T))) + 60);
      const spT = B.f('spanneText', B.t('Spanne')), miT = B.f('mitteText', B.t('Mittel')), isT = B.f('istText', B.t('Ist')), bis = (a, b) => B.t('{a} bis {b}', { a, b });
      B.legende([{ name: spT, color: GS.mix(T.c.primary, T.c.bg, 0.72), grp: 'spanne' }, { name: miT, color: T.c.primary, grp: 'mitte', marker: 'linie' }].concat(ist.some((v) => v != null) ? [{ name: isT, color: T.c.accent, grp: 'ist', marker: 'kreis' }] : []));
      const Z = zeitRahmen(B, xs, lo, hi, { endW });
      const plan = B.plan === 'std'; if (plan) { B.schritt(1, spT); B.schritt(2, miT); if (ist.some((v) => v != null)) B.schritt(3, isT); }
      D.abschnitte(mx.map((v, i) => (spanne(i) ? v : null))).forEach((t, q) => { const p = D.stuetzen(t, Z.xp, n), band = p.map(([i, x]) => [x, Z.ysk(mx[i])]).concat(p.map(([i, x]) => [x, Z.ysk(mn[i])]).reverse());
      B.poly({ id: 'band' + (q ? '~' + (q + 1) : ''), pts: band, closed: true, fill: GS.mix(T.c.primary, T.c.bg, 0.72), stroke: null, st: plan ? 1 : 0, grp: 'spanne', kat: spT, ef: 'einblenden', tip: GS.tip(spT, [B.t('Minimum bis Maximum je Zeitpunkt')]) }); });
      const punkte = (W) => W.map((v, i) => (v == null ? null : [Z.xp(i), Z.ysk(v)]));
      D.linienzug(B, { id: 'mitte', stroke: 'primary', sw: 3.5, st: plan ? 2 : 0, grp: 'mitte', kat: miT, ef: 'zeichnen', cap: 'round', tip: GS.tip(miT, []) }, punkte(mi));
      if (ist.filter((v) => v != null).length > 1) D.linienzug(B, { id: 'ist', stroke: 'accent', sw: 5, st: plan ? 3 : 0, grp: 'ist', kat: isT, ef: 'zeichnen', cap: 'round', tip: GS.tip(isT, []) }, punkte(ist));
      ist.forEach((v, i) => { if (v == null) return; const sp = spanne(i), aus = sp && (v > mx[i] || v < mn[i]);
        B.circle({ id: 'istp:' + i, cx: Z.xp(i), cy: Z.ysk(v), r: aus ? 9 : 6, fill: aus ? T.c.accent : T.c.bg, stroke: 'accent', sw: 3, st: plan ? 3 : 0, ord: i, grp: 'ist', kat: aus ? B.t('außerhalb der Spanne') : sp ? B.t('innerhalb') : isT, ef: 'wachsen', wvon: 0, dl: 0.4 + i * 0.05, tip: GS.tip(xs[i], [isT + ': ' + fz(v, dec, ein), mi[i] == null ? null : miT + ': ' + fz(mi[i], dec, ein), !sp ? null : spT + ': ' + bis(fz(mn[i], dec, ein), fz(mx[i], dec, ein)), !sp ? null : aus ? (v > mx[i] ? B.t('über dem Maximum') : B.t('unter dem Minimum')) : B.t('innerhalb der Spanne')]), bind: D.cellBind(rows[i], B, 'ist') }); });
      rows.forEach((r, i) => B.rect({ id: 'hit:' + i, x: Z.xp(i) - (Z.x1 - Z.x0) / Math.max(1, n - 1) / 2, y: Z.top, w: (Z.x1 - Z.x0) / Math.max(1, n - 1), h: Z.bot - Z.top, hit: true, st: 0, tip: GS.tip(xs[i], [!spanne(i) ? null : spT + ': ' + bis(fz(mn[i], dec, ein), fz(mx[i], dec, ein)), mi[i] == null ? null : miT + ': ' + fz(mi[i], dec, ein), ist[i] != null ? isT + ': ' + fz(ist[i], dec, ein) : null]) }));
      const li = ist.map((v, i) => [v, i]).filter((p) => p[0] != null).pop();
      const ends = [['mitte', miT, mi, 2, T.c.primary], ['max', B.t('Maximum'), mx, 1, GS.mix(T.c.primary, T.c.text, 0.3)]].filter((e) => e[2].some((v) => v != null)).map(([k, label, W, st, color]) => { const i = letzt(W); return { k, label, v: W[i], x: Z.xp(i), cy: Z.ysk(W[i]), y: Z.ysk(W[i]), h: lab * 2.5, st: plan ? st : 0, color }; });
      if (li) ends.push({ k: 'ist', label: isT + ' (' + xs[li[1]] + ')', v: li[0], x: Z.xp(li[1]), cy: Z.ysk(li[0]), y: Z.ysk(li[0]), h: lab * 2.5, st: plan ? 3 : 0, color: T.c.accent });
      endBeschriftung(B, ends, Z.top, Z.bot, dec, ein, { endW });
      const verglichen = ist.filter((v, i) => v != null && spanne(i)).length, aus = ist.filter((v, i) => v != null && spanne(i) && (v > mx[i] || v < mn[i])).length;
      if (verglichen) B.text({ id: 'fazit', x: Z.x0, y: Z.top - 2, w: Z.x1 - Z.x0, text: aus ? B.tn(aus, '{n} von {m} Ist-Werten liegt außerhalb der Spanne.', '{n} von {m} Ist-Werten liegen außerhalb der Spanne.', { m: verglichen }) : B.t('Alle Ist-Werte liegen innerhalb der Spanne.'), size: sm, color: 'muted', st: plan ? 3 : 0, dim: false, maxLines: 1 });
    }
  });

  /* ================================================================ 154 Tages- und Wochenprofil */
  const ZPBEISPIEL = (() => { const z = []; const TAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], rng = GS.rng(GS.FRUEHER + '-zeitprofil');
    TAGE.forEach((t, d) => GS.range(24).forEach((h) => { const we = d >= 5; const kurve = we ? 2 + 2 * Math.exp(-Math.pow((h - 14) / 5, 2)) : 3 + 26 * Math.exp(-Math.pow((h - 10.5) / 2.2, 2)) + 34 * Math.exp(-Math.pow((h - 16) / 1.8, 2)) + (h >= 1 && h <= 4 ? 9 : 0); z.push([t, h, Math.round(kurve * (0.8 + 0.4 * rng()))]); })); return z; })();
  GS.modul({
    key: 'zeitprofil', gruppe: 'zahlen', name: 'Tages- und Wochenprofil (Stunde × Wochentag)', symbol: 'frist',
    kurz: 'Wochentage als Zeilen, Stunden als Spalten, Werte als Farbstufen mit Zahl in dichten Feldern; rechts die Summe je Tag. Zeigt wiederkehrende Muster wie Lastspitzen oder Nachtaktivität.',
    daten: { spalten: [{ k: 'tag', label: 'Wochentag', typ: 'text' }, { k: 'stunde', label: 'Stunde (0 bis 23)', typ: 'zahl' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['stunde', 'wert'] },
    felder: [F.einheit, F.dec, { k: 'zahlen', typ: 'bool', label: 'Zahlen in den Feldern', std: true }, { k: 'schwelle', typ: 'zahl', label: 'Zahlen ab Wert', std: '' }],
    plaene: [['tag', 'Tag für Tag'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Alarmlast hat zwei Spitzen am Werktag, nachts zwischen eins und vier läuft die Datensicherung auf', untertitel: 'Sicherheitsalarme je Stunde und Wochentag, Mittel über 12 Wochen 2026', quelle: 'SIEM, Beispieldaten',
      felder: { schwelle: 30 },
      daten: { spalten: [{ k: 'tag', label: 'Wochentag', typ: 'text' }, { k: 'stunde', label: 'Stunde', typ: 'zahl' }, { k: 'wert', label: 'Alarme', typ: 'zahl' }], zeilen: ZPBEISPIEL }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), ein = D.einheit(B); if (!rows.length) return B.warnung('Keine Daten.');
      const tage = []; rows.forEach((r) => { const t = String(r.tag || ''); if (!tage.includes(t)) tage.push(t); });
      const std = Array.from(new Set(rows.map((r) => Math.round(GS.num(r.stunde))))).sort((a, b) => a - b), ns = std.length;
      const M = new Map(); rows.forEach((r) => { M.set(String(r.tag) + '|' + Math.round(GS.num(r.stunde)), r); });
      const vals = rows.map((r) => GS.num(r.wert)), vmin = GS.min(vals), vmax = GS.max(vals), dec = D.dec(B, vals), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      const schw = leer(B.f('schwelle', '')) ? vmin + (vmax - vmin) * 0.6 : B.fn('schwelle', 0);
      const labW = GS.max(tage.map((t) => GS.textW(t, lab, 700, T))) + 24, sumW = GS.textW(fz(GS.sum(vals), dec, ein), lab, 700, T) + 36, legH = sm * 2.4;
      const x0 = box.x + labW, x1 = box.x + box.w - sumW, top = box.y + sm * 1.8, bot = box.y + box.h - legH - 10;
      const cw = (x1 - x0) / ns, ch = (bot - top) / tage.length, gap = 3;
      std.forEach((h, i) => { if (ns <= 12 || i % 3 === 0) B.text({ id: 'st:' + i, x: x0 + i * cw, y: box.y, w: cw, text: String(h), size: sm, color: 'muted', align: 'center', st: 0, dim: false, role: 'achse' }); });
      tage.forEach((t, d) => {
        const st = B.plan === 'tag' ? d + 1 : 0; if (B.plan === 'tag') B.schritt(d + 1, t);
        const y = top + d * ch, base = { st, ord: d, grp: 't' + d, kat: t };
        B.text(Object.assign({ id: 'tag:' + d, x: box.x, y: y + ch / 2, vAnchor: 'middle', w: labW - 16, text: t, size: lab, weight: 700, align: 'right', maxLines: 1 }, base));
        let sum = 0;
        std.forEach((h, i) => {
          const r = M.get(t + '|' + h); if (!r) return; const v = GS.num(r.wert); sum += v;
          const f = vmax > vmin ? (v - vmin) / (vmax - vmin) : 0.5, col = stufe(T.seq.slice(1), f);
          B.rect(Object.assign({ id: 'z:' + d + ':' + i, x: x0 + i * cw + gap / 2, y: y + gap / 2, w: cw - gap, h: ch - gap, fill: col, rx: 2, ef: 'einblenden', dl: i * 0.015, tip: GS.tip(B.t('{t}, {h} Uhr', { t, h }), [fz(v, dec, ein)]), bind: D.cellBind(r, B, 'wert') }, base));
          if (B.fb('zahlen', true) && v >= schw && cw >= sm * 1.6 && ch >= sm * 1.3) B.text(Object.assign({ id: 'z:' + d + ':' + i + ':t', x: x0 + i * cw, y, w: cw, h: ch, text: GS.fmt(v, dec), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', ef: 'einblenden', dl: 0.2 }, base));
        });
        B.text(Object.assign({ id: 'sum:' + d, x: x1 + 14, y: y + ch / 2, vAnchor: 'middle', text: fz(sum, dec, ein), size: lab, weight: 700, color: 'text', ef: 'zaehlen', zahl: D.zahl(sum, dec, ein), dl: 0.3, tip: GS.tip(t, [B.t('Summe {v}', { v: fz(sum, dec, ein) })]) }, base));
      });
      B.text({ id: 'sum:h', x: x1 + 14, y: box.y, text: B.t('Summe'), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' });
      /* Farbskala */
      const lx = x0, ly = bot + 14, lw = Math.min(360, x1 - x0), nst = 6;
      GS.range(nst).forEach((k) => B.rect({ id: 'sk:' + k, x: lx + k * lw / nst, y: ly, w: lw / nst - 2, h: sm * 0.9, fill: stufe(T.seq.slice(1), (k + 0.5) / nst), st: 0, dim: false, role: 'legende' }));
      B.text({ id: 'sk:lo', x: lx, y: ly + sm * 1.1, text: fz(vmin, dec, ein), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
      B.text({ id: 'sk:hi', x: lx + lw, y: ly + sm * 1.1, anchor: 'end', text: fz(vmax, dec, ein), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
      B.text({ id: 'sk:t', x: lx + lw + 24, y: ly, w: x1 - lx - lw - 24, text: B.t('Zahlen ab {v}; Stunden von {a} bis {b} Uhr', { v: fz(schw, dec, ein), a: std[0], b: std[ns - 1] }), size: sm, color: 'muted', st: 0, dim: false, role: 'legende', maxLines: 2 });
    }
  });

  /* ================================================================ 155 Zielerreichung als Tacho */
  GS.modul({
    key: 'tacho', gruppe: 'zahlen', name: 'Zielerreichung als Tacho', symbol: 'ziel',
    kurz: 'Halbkreis mit Bereichen kritisch, Warnung und gut, Zeiger auf dem Ist-Wert, Zielmarke und Wert in Zahl und Wort; bis zu drei Anzeigen nebeneinander.',
    felder: [{ k: 'anzeigen', typ: 'liste', label: 'Anzeigen (bis zu drei)', sub: [{ k: 'titel', typ: 'text', label: 'Titel' }, { k: 'wert', typ: 'zahl', label: 'Ist' }, { k: 'min', typ: 'zahl', label: 'Skala von' }, { k: 'max', typ: 'zahl', label: 'Skala bis' }, { k: 'ziel', typ: 'zahl', label: 'Ziel' }, { k: 'warn', typ: 'zahl', label: 'Warnung ab' }, { k: 'gut', typ: 'zahl', label: 'Gut ab' }, { k: 'hoch', typ: 'bool', label: 'Höher ist besser' }, { k: 'einheit', typ: 'text', label: 'Einheit' }, { k: 'text', typ: 'text', label: 'Erläuterung' }] }],
    plaene: [['einzeln', 'Eine Anzeige je Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei von drei Kennzahlen erreichen den grünen Bereich, die Patchquote bleibt knapp unter dem Ziel', untertitel: 'Stand Oktober 2026; Zeiger = Ist, Strich = Ziel', quelle: 'Sicherheitskennzahlen, Beispieldaten',
      felder: { anzeigen: [
        { titel: 'Patchquote kritischer Systeme', wert: 91.5, min: 60, max: 100, ziel: 95, warn: 85, gut: 95, hoch: true, einheit: '%', text: 'Ziel 95 % bis Dezember' },
        { titel: 'Zeit bis zur Eindämmung', wert: 6.4, min: 0, max: 24, ziel: 8, warn: 12, gut: 8, hoch: false, einheit: 'h', text: 'Ziel unter 8 Stunden' },
        { titel: 'Starke Anmeldung', wert: 98.2, min: 80, max: 100, ziel: 98, warn: 95, gut: 98, hoch: true, einheit: '%', text: 'Alle Konten mit zweitem Faktor' }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('anzeigen').slice(0, 3); if (!L.length) return B.warnung('Keine Anzeigen.');
      const n = L.length, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), big = B.fs(n > 2 ? 'zahl' : 'gross');
      const cw = box.w / n, R = Math.min(cw * 0.42, box.h * 0.52), dicke = R * 0.26;
      const STW = { gut: B.t('im Ziel'), warnung: B.t('gefährdet'), kritisch: B.t('kritisch') };
      L.forEach((a, i) => {
        const st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, String(a.titel || B.t('Anzeige {n}', { n: i + 1 })));
        const mn = GS.num(a.min), mx = leer(a.max) ? 100 : GS.num(a.max), v = GS.clamp(GS.num(a.wert), mn, mx), hoch = S.ja(a.hoch) || leer(a.hoch), ein = a.einheit || '', dec = GS.decFor([GS.num(a.wert)]);
          const warn = leer(a.warn) ? null : GS.num(a.warn), gut = leer(a.gut) ? null : GS.num(a.gut), ziel = leer(a.ziel) ? null : GS.num(a.ziel);
        const cx = box.x + cw * (i + 0.5), cy = box.y + lab * 2.6 + R + 10, A = GS.lin(mn, mx, -90, 90);
        const status = (val) => { if (gut == null && warn == null) return 'gut'; if (hoch) return gut != null && val >= gut ? 'gut' : warn != null && val >= warn ? 'warnung' : (gut != null && warn == null ? 'warnung' : 'kritisch'); return gut != null && val <= gut ? 'gut' : warn != null && val <= warn ? 'warnung' : (gut != null && warn == null ? 'warnung' : 'kritisch'); };
        const s = status(GS.num(a.wert)), base = { st, ord: i, grp: 'a' + i, kat: STW[s] };
        /* Bereiche */
        const grenzen = [mn].concat([warn, gut].filter((x) => x != null).sort((p, q) => p - q), [mx]);
        for (let k = 0; k + 1 < grenzen.length; k++) { const a0 = A(grenzen[k]), a1 = A(grenzen[k + 1]); if (a1 - a0 < 0.5) continue; const sts = status((grenzen[k] + grenzen[k + 1]) / 2);
          B.path(Object.assign({ id: 'b:' + i + ':' + k, segs: GS.P.sektor(cx, cy, R, R - dicke, a0, a1), fill: GS.mix(T.status[sts], T.c.bg, T.dark ? 0.45 : 0.55), ef: 'einblenden', dl: 0.1 * k, tip: GS.tip(STW[sts], [B.t('{a} bis {b}', { a: fz(grenzen[k], dec, ein), b: fz(grenzen[k + 1], dec, ein) })]) }, base)); }
        B.path(Object.assign({ id: 'rand:' + i, segs: GS.P.arc(cx, cy, R, -90, 90), fill: null, stroke: 'lineStrong', sw: 2, ef: 'zeichnen' }, base));
        /* Zielmarke */
        if (ziel != null) { const az = (A(GS.clamp(ziel, mn, mx)) - 90) * Math.PI / 180, p0 = [cx + (R - dicke - 6) * Math.cos(az), cy + (R - dicke - 6) * Math.sin(az)], p1 = [cx + (R + 8) * Math.cos(az), cy + (R + 8) * Math.sin(az)];
          /* ganze Zielwerte ohne Nachkommastelle (Ziel 95 %) */
          const zd = Math.abs(ziel % 1) < 1e-9 ? 0 : GS.decFor([ziel]);
          B.line(Object.assign({ id: 'ziel:' + i, x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: 'text', sw: 4, role: 'referenz', dl: 0.3, tip: GS.tip(B.t('Ziel'), [fz(ziel, zd, ein)]) }, base));
          const pz = [cx + (R + 14) * Math.cos(az), cy + (R + 14) * Math.sin(az)];
          /* Beschriftung der Zielmarke bleibt in der Zelle des Instruments und im Satzspiegel; reicht der Platz neben der Marke nicht,
             rückt sie nach innen und so weit nach oben, dass sie den Bogen nicht verdeckt (dann mit Hinweislinie zur Marke) */
          const zt = B.t('Ziel {v}', { v: fz(ziel, zd, ein) }), zan = Math.cos(az) > 0.2 ? 'start' : Math.cos(az) < -0.2 ? 'end' : 'middle', ztw = GS.textW(zt, sm, 700, T);
          const limL = box.x + cw * i + (i ? 8 : 0), limR = box.x + cw * (i + 1) - (i < n - 1 ? 8 : 0);
          const x0 = GS.clamp(zan === 'start' ? pz[0] : zan === 'end' ? pz[0] - ztw : pz[0] - ztw / 2, limL, Math.max(limL, limR - ztw));
          const nx = GS.clamp(cx, x0, x0 + ztw) - cx, rr = R + 8, frei = Math.abs(nx) < rr ? cy - Math.sqrt(rr * rr - nx * nx) - 4 : cy;
          const yb = Math.max(box.y + lab * 2.5 + sm * 1.2, Math.min(pz[1], frei)), zx = zan === 'start' ? x0 : zan === 'end' ? x0 + ztw : x0 + ztw / 2;
          if (pz[1] - yb > sm * 0.8) B.line(Object.assign({ id: 'ziel:' + i + ':l', x1: p1[0], y1: p1[1], x2: GS.clamp(p1[0], x0 + 6, x0 + ztw - 6), y2: yb + 2, stroke: 'text', sw: 1.5, role: 'connector', dl: 0.3 }, base));
          B.text(Object.assign({ id: 'ziel:' + i + ':t', x: zx, y: yb - sm * 1.2, anchor: zan, text: zt, size: sm, weight: 700, color: 'text', role: 'referenz', dl: 0.3 }, base)); }
        /* Zeiger */
        const av = (A(v) - 90) * Math.PI / 180, tipP = [cx + (R - dicke / 2) * Math.cos(av), cy + (R - dicke / 2) * Math.sin(av)], w = 9;
        B.poly(Object.assign({ id: 'z:' + i, pts: [tipP, [cx - w * Math.sin(av), cy + w * Math.cos(av)], [cx + w * Math.sin(av), cy - w * Math.cos(av)]], closed: true, fill: T.c.text, stroke: null, ef: 'wachsen', ori: 'mitte', dl: 0.4, tip: GS.tip(String(a.titel || ''), [fz(GS.num(a.wert), dec, ein), STW[s]]), bind: 'felder.anzeigen.' + i + '.wert' }, base));
        B.circle(Object.assign({ id: 'z:' + i + ':n', cx, cy, r: 12, fill: T.c.bg, stroke: T.c.text, sw: 4, ef: 'wachsen', wvon: 0, dl: 0.4 }, base));
        B.text(Object.assign({ id: 'mn:' + i, x: cx - R + 4, y: cy + 8, text: fz(mn, 0, ein), size: sm, color: 'muted', role: 'achse' }, base));
        B.text(Object.assign({ id: 'mx:' + i, x: cx + R - 4, y: cy + 8, anchor: 'end', text: fz(mx, 0, ein), size: sm, color: 'muted', role: 'achse' }, base));
        /* Titel, Wert, Status */
        B.text(Object.assign({ id: 't:' + i, x: cx - cw / 2 + 12, y: box.y, w: cw - 24, h: lab * 2.5, text: String(a.titel || ''), size: lab, weight: 700, color: 'title', align: 'center', va: 'bottom', maxLines: 2, bind: 'felder.anzeigen.' + i + '.titel' }, base));
        const vy = cy + sm * 1.8;
        B.text(Object.assign({ id: 'v:' + i, x: cx - cw / 2, y: vy, w: cw, text: fz(GS.num(a.wert), dec, ein), size: big, weight: 700, color: GS.textFarbe(T.status[s], T), align: 'center', ef: 'zaehlen', zahl: D.zahl(GS.num(a.wert), dec, ein), dl: 0.5, maxLines: 1 }, base));
        GS.statusMarke(B, 'sm:' + i, cx - GS.textW(STW[s], txt, 700, T) / 2 - 20, vy + big * 1.25 + txt * 0.65, s, Object.assign({}, base, { dl: 0.6 }), 11);
        B.text(Object.assign({ id: 's:' + i, x: cx - GS.textW(STW[s], txt, 700, T) / 2, y: vy + big * 1.25, text: STW[s], size: txt, weight: 700, color: 'text', dl: 0.6 }, base));
        if (a.text) B.text(Object.assign({ id: 'e:' + i, x: cx - cw / 2 + 12, y: vy + big * 1.25 + txt * 1.5, w: cw - 24, text: String(a.text), size: sm, color: 'muted', align: 'center', maxLines: 2, dl: 0.7, bind: 'felder.anzeigen.' + i + '.text' }, base));
      });
    }
  });

  /* ================================================================ 156 Parallele Koordinaten */
  GS.modul({
    key: 'parallel', gruppe: 'vergleich', name: 'Mehrere Merkmale je Option (Parallele Koordinaten)', symbol: 'abwaegung',
    kurz: 'Jedes Merkmal eine senkrechte Achse von Minimum bis Maximum, jede Option ein Linienzug über alle Achsen; eine Option hervorgehoben. Zeigt Profile und Zielkonflikte über viele Merkmale.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [F.hebe, { k: 'umkehren', typ: 'strs', label: 'Achsen umkehren (Spaltenschlüssel; niedriger ist besser)', std: '' }, { k: 'beschriften', typ: 'bool', label: 'Optionen am Ende beschriften', std: true }],
    plaene: [['einzeln', 'Eine Option je Schritt'], ['std', 'Alle, dann Hervorhebung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Nur die Plattformlösung liegt in allen fünf Merkmalen unter den ersten drei', untertitel: 'Vier Angebote und Eigenbau für die Sicherheitsplattform nach Bewertungskriterien; oben = besser', quelle: 'Ausschreibung, Beispieldaten',
      felder: { hebe: 'Plattform A', umkehren: 'kosten;dauer' },
      daten: { spalten: [{ k: 'name', label: 'Angebot', typ: 'text' }, { k: 'funktion', label: 'Funktionsumfang (Punkte)', typ: 'zahl' }, { k: 'kosten', label: 'Kosten in Tsd. Euro je Jahr', typ: 'zahl' }, { k: 'dauer', label: 'Einführung in Monaten', typ: 'zahl' }, { k: 'reife', label: 'Reifegrad (Punkte)', typ: 'zahl' }, { k: 'betrieb', label: 'Betriebsaufwand (Punkte)', typ: 'zahl' }],
        zeilen: [['Plattform A', 88, 640, 9, 82, 78], ['Suite B', 92, 910, 14, 74, 61], ['Baukasten C', 71, 380, 6, 58, 44], ['Eigenbau', 64, 420, 18, 40, 52], ['Managed D', 79, 760, 7, 86, 90]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B); if (!rows.length || R.length < 2) return B.warnung('Mindestens zwei Zahlenspalten nötig.');
      const k = R.length, umk = GS.strs(B.f('umkehren', '')), hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), rows.map((r) => String(r.name || ''))), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const nameW = B.fb('beschriften', true) ? Math.min(box.w * 0.2, GS.max(rows.map((r) => GS.textW(String(r.name || ''), sm, 700, T))) + 30) : 10;
      const x0 = box.x + GS.textW('0.000', sm, 400, T) + 12, x1 = box.x + box.w - nameW, top = box.y + lab * 3.2, bot = box.y + box.h - sm * 1.6;
      const ax = (j) => x0 + j * (x1 - x0) / (k - 1);
      const SK = R.map((s, j) => { const v = rows.map((r) => GS.zahlLesen(r[s.k])).filter((q) => q != null); const [lo, hi] = GS.nice(GS.min(v), GS.max(v), 4); const inv = umk.includes(s.k); return { lo, hi, inv, y: GS.lin(inv ? hi : lo, inv ? lo : hi, bot, top) }; });
      R.forEach((s, j) => {
        const x = ax(j), base = { st: 0, dim: false, role: 'achse' };
        B.line(Object.assign({ id: 'ax:' + j, x1: x, y1: top, x2: x, y2: bot, stroke: 'achse', sw: 2, ef: 'zeichnen' }, base));
        B.text(Object.assign({ id: 'ax:' + j + ':t', x: x - 110, y: box.y, w: 220, h: lab * 2.6, text: s.label + (SK[j].inv ? ' ↓' : ''), size: sm, weight: 700, color: 'title', align: 'center', va: 'bottom', maxLines: 2 }, base));
        B.text(Object.assign({ id: 'ax:' + j + ':hi', x: x - 8, anchor: 'end', y: top - 4, text: GS.fmt(SK[j].inv ? SK[j].lo : SK[j].hi), size: sm, color: 'muted' }, base));
        B.text(Object.assign({ id: 'ax:' + j + ':lo', x: x - 8, anchor: 'end', y: bot - sm * 1.1, text: GS.fmt(SK[j].inv ? SK[j].hi : SK[j].lo), size: sm, color: 'muted' }, base));
      });
      if (B.plan === 'std') { B.schritt(1, B.t('Alle Optionen')); if (hebe) B.schritt(2, hebe); }
      const ends = []; B.luecke(D.zellen(rows, R.map((s) => s.k)));
      rows.forEach((r, i) => {
        const name = String(r.name || ''), hl = hebe ? hebe === name : true, st = B.plan === 'einzeln' ? i + 1 : (B.plan === 'std' ? 1 : 0); if (B.plan === 'einzeln') B.schritt(i + 1, name);
        const pts = R.map((s, j) => (D.fehlt(r[s.k]) ? null : [ax(j), SK[j].y(GS.num(r[s.k]))])), jl = k - 1 - pts.slice().reverse().findIndex(Boolean), col = hl ? (hebe ? T.c.accent : B.ser(i)) : GS.mix(T.c.primary, T.c.bg, 0.5);
        const base = { st, ord: hl ? 50 + i : i, grp: 'o' + i, kat: name, tip: GS.tip(name, R.map((s) => (D.fehlt(r[s.k]) ? null : s.label + ': ' + GS.fmt(GS.num(r[s.k]))))), bind: D.cellBind(r, B, 'name') };
        D.linienzug(B, Object.assign({ id: 'li:' + name, stroke: col, sw: hl && hebe ? 6 : 3.5, ef: 'zeichnen', cap: 'round' }, base), pts);
        pts.forEach((p, j) => p && B.circle(Object.assign({ id: 'pt:' + name + ':' + j, cx: p[0], cy: p[1], r: hl && hebe ? 8 : 5, fill: col, stroke: 'bg', sw: 1.5, ef: 'wachsen', wvon: 0, dl: 0.3 + j * 0.08, tip: GS.tip(name, [R[j].label + ': ' + GS.fmt(GS.num(r[R[j].k]))]) }, base, { bind: D.cellBind(r, B, R[j].k) })));
        /* endet die Linie vor der letzten Achse, steht der Name dort */
        if (B.fb('beschriften', true) && jl < k) ends.push({ name, jl, y: pts[jl][1], h: sm * 1.3, col, st, hl });
        if (hebe && hl && B.plan === 'std') B.hebe(2, ['li:' + name].concat(pts.map((p, j) => 'pt:' + name + ':' + j)));
      });
      GS.entzerren(ends.filter((e) => e.jl === k - 1), top, bot);
      ends.forEach((e) => B.text({ id: 'nm:' + e.name, x: ax(e.jl) + 14, y: e.y, vAnchor: 'middle', w: nameW - 20, text: e.name, size: sm, weight: e.hl && hebe ? 700 : 400, color: e.hl ? GS.textFarbe(e.col, T) : 'muted', st: e.st, grp: 'o' + e.name, maxLines: 1, ef: 'einblenden', dl: 0.6 }));
      if (umk.length) B.text({ id: 'hinweis', x: box.x, y: box.y + box.h - sm * 1.3, w: box.w, text: B.t('Achsen mit ↓ sind umgekehrt: niedriger ist besser, oben liegt der beste Wert.'), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1 });
    }
  });

  /* ================================================================ 157 Punktmatrix */
  GS.modul({
    key: 'punktmatrix', gruppe: 'vergleich', name: 'Werte als Punktmatrix (Größe je Spalte)', symbol: 'kennzahl',
    kurz: 'Zeilen gegen Kennzahlen: Kreisgröße nach Wert, bezogen auf das Maximum der Spalte, Zahl im Kreis. Mehrere Kennzahlen je Einheit auf einen Blick, ohne gemeinsame Skala.',
    daten: { spalten: [{ k: 'zeile', label: 'Zeile', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [F.dec, { k: 'bezug', typ: 'auswahl', label: 'Größe bezogen auf', std: 'spalte', opt: [['spalte', 'Maximum der Spalte'], ['gesamt', 'Maximum der ganzen Tabelle']] }, F.hebe],
    plaene: [['spalte', 'Spalte für Spalte'], ['zeile', 'Zeile für Zeile'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Kundenportal führt bei Nutzern und Vorfällen, die Auftragsverwaltung bei Schwachstellen und Betriebskosten', untertitel: 'Anwendungen nach fünf Kennzahlen; Kreisgröße relativ zum Spaltenmaximum', quelle: 'Anwendungsinventar, Beispieldaten',
      felder: { hebe: 'Kundenportal' },
      daten: { spalten: [{ k: 'zeile', label: 'Anwendung', typ: 'text' }, { k: 'nutzer', label: 'Nutzer in Tsd.', typ: 'zahl' }, { k: 'vorfaelle', label: 'Vorfälle', typ: 'zahl' }, { k: 'schwach', label: 'Offene Schwachstellen', typ: 'zahl' }, { k: 'alter', label: 'Alter in Jahren', typ: 'zahl' }, { k: 'kosten', label: 'Betrieb in Tsd. Euro', typ: 'zahl' }],
        zeilen: [['Kundenportal', 9.0, 14, 23, 4, 820], ['Auftragsverwaltung', 2.4, 11, 61, 14, 1240], ['Lagersystem', 0.3, 6, 18, 11, 980], ['Datenplattform', 0.6, 7, 34, 3, 610], ['Personalsystem', 1.8, 2, 9, 9, 240], ['CRM', 1.5, 9, 27, 7, 530], ['Zahlungsverkehr', 0.4, 8, 15, 16, 1120], ['Intranet', 4.1, 3, 12, 5, 160]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const k = R.length, n = rows.length, sm = B.fs('klein'), lab = B.fs('label'), box = B.box, hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), rows.map((r) => String(r.zeile || '')));
      const V = R.map((s) => rows.map((r) => (D.fehlt(r[s.k]) ? null : GS.num(r[s.k])))), da = (v) => v.filter((x) => x != null), decJ = R.map((s, j) => (leer(B.f('dec', '')) ? GS.decFor(da(V[j])) : B.fn('dec', 0))), gesamt = B.f('bezug', 'spalte') === 'gesamt', gmax = GS.max(da([].concat(...V)).map(Math.abs)) || 1; B.luecke(D.zellen(rows, R.map((s) => s.k)));
      const labW = Math.min(box.w * 0.24, GS.max(rows.map((r) => GS.textW(String(r.zeile || ''), lab, 700, T))) + 24), headH = lab * 2.8;
      const x0 = box.x + labW, cw = (box.w - labW) / k, ch = (box.h - headH) / n, rmax = Math.min(cw, ch) * 0.46;
      R.forEach((s, j) => { const st = B.plan === 'spalte' ? j + 1 : 0; if (B.plan === 'spalte') B.schritt(j + 1, s.label);
        B.text({ id: 'kopf:' + j, x: x0 + j * cw + 6, y: box.y, w: cw - 12, h: headH - 10, text: s.label, size: sm, weight: 700, color: 'title', align: 'center', va: 'bottom', maxLines: 2, st, dim: false, grp: 'c' + j });
        B.line({ id: 'kopf:' + j + ':l', x1: x0 + j * cw + 8, y1: box.y + headH - 4, x2: x0 + (j + 1) * cw - 8, y2: box.y + headH - 4, stroke: s.color, sw: 3, st, dim: false, role: 'tabelle' }); });
      rows.forEach((r, i) => {
        const name = String(r.zeile || ''), hl = hebe ? hebe === name : true, y = box.y + headH + i * ch, stZ = B.plan === 'zeile' ? i + 1 : 0; if (B.plan === 'zeile') B.schritt(i + 1, name);
        if (i % 2 === 1) B.rect({ id: 'zb:' + i, x: box.x, y, w: box.w, h: ch, fill: 'panel3', st: 0, dim: false, role: 'raster' });
        B.text({ id: 'z:' + i, x: box.x, y: y + ch / 2, vAnchor: 'middle', w: labW - 16, text: name, size: lab, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', align: 'right', maxLines: 2, st: stZ, grp: 'r' + i, kat: name, bind: D.cellBind(r, B, 'zeile') });
        R.forEach((s, j) => {
          const v = V[j][i]; if (v == null) return; const mx = gesamt ? gmax : (GS.max(da(V[j]).map(Math.abs)) || 1), rr = Math.max(4, Math.sqrt(Math.abs(v) / mx) * rmax), cx = x0 + j * cw + cw / 2, cy = y + ch / 2;
          const dec = decJ[j], st = B.plan === 'spalte' ? j + 1 : stZ, col = hl ? s.color : GS.mix(s.color, T.c.bg, 0.6), txtIn = rr >= sm * 1.05 && GS.textW(GS.fmt(v, dec), sm, 700, T) <= rr * 1.7;
          const base = { st, ord: i * k + j, grp: 'r' + i, kat: name, tip: GS.tip(name, [s.label + ': ' + GS.fmt(v, dec), B.t(gesamt ? '{p} des Maximums' : '{p} des Maximums der Spalte', { p: D.pz(Math.abs(v) / mx * 100, 0) })]), bind: D.cellBind(r, B, s.k) };
          B.circle(Object.assign({ id: 'p:' + i + ':' + j, cx, cy, r: rr, fill: col, ef: 'wachsen', wvon: 0, dl: j * 0.05 }, base));
          B.text(Object.assign({ id: 'p:' + i + ':' + j + ':t', x: txtIn ? cx - rr : cx + rr + 6, y: cy, vAnchor: 'middle', w: txtIn ? 2 * rr : undefined, text: GS.fmt(v, dec), size: sm, weight: txtIn ? 700 : 400, color: txtIn ? GS.auf(col, T) : (hl ? 'text' : 'muted'), align: txtIn ? 'center' : 'left', ef: 'zaehlen', zahl: D.zahl(v, dec, ''), dl: 0.3 }, base));
        });
      });
    }
  });

  /* ================================================================ 158 Rangfolge als Radialbalken */
  GS.modul({
    key: 'radialbalken', gruppe: 'vergleich', name: 'Rangfolge als Radialbalken', symbol: 'kennzahl',
    kurz: 'Konzentrische Bögen, außen der größte Wert; Bogenlänge proportional zum Wert, Beschriftung am Anfang, Zahl am Ende. Kompakte Rangfolge mit Blickfang.',
    daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'sortieren', typ: 'bool', label: 'Absteigend sortieren', std: true }, { k: 'winkel', typ: 'zahl', label: 'Größter Bogen in Grad', std: 270 }, { k: 'maxWert', typ: 'zahl', label: 'Bezugswert für den vollen Bogen (leer = Maximum)', std: '' }, F.hebe],
    plaene: [['einzeln', 'Ein Bogen je Schritt'], ['std', 'Gemeinsamer Aufbau'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Identität und Zugriff bindet ein Drittel des Sicherheitsbudgets, Awareness nur ein Zwanzigstel', untertitel: 'Sicherheitsbudget 2027 nach Handlungsfeld in Mio. Euro', quelle: 'Budgetplanung, Beispieldaten',
      felder: { einheit: 'Mio. Euro', hebe: 'Identität und Zugriff' },
      daten: { spalten: [{ k: 'kategorie', label: 'Handlungsfeld', typ: 'text' }, { k: 'wert', label: 'Budget', typ: 'zahl' }],
        zeilen: [['Identität und Zugriff', 8.4], ['SOC und Erkennung', 6.9], ['Cloud-Sicherheit', 5.2], ['Anwendungssicherheit', 3.1], ['Lieferkette', 1.8], ['Awareness', 1.2]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B); let rows = D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, k: String(r.kategorie || ''), v: Math.max(0, GS.num(r.wert)) })); if (!rows.length) return B.warnung('Keine Daten.');
      if (B.fb('sortieren', true)) rows.sort((a, b) => b.v - a.v);
      const n = rows.length, dec = D.dec(B, rows.map((x) => x.v)), hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), rows.map((x) => x.k)), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const maxW = GS.clamp(B.fn('winkel', 270), 90, 350), bezug = leer(B.f('maxWert', '')) ? GS.max(rows.map((x) => x.v)) || 1 : B.fn('maxWert', 1);
      const valW = GS.max(rows.map((x) => GS.textW(fz(x.v, dec, ein), lab, 700, T))) + 16, labW = Math.min(box.w * 0.34, GS.max(rows.map((x) => GS.textW(x.k, lab, 700, T))) + 20 + valW + 12);
      const Rm = Math.min(box.h / 2 - 10, (box.w - labW) / 2 - 20), cx = box.x + labW + Rm + 10, cy = box.y + box.h / 2, r0 = Math.max(30, Rm * 0.22), dicke = (Rm - r0) / n, gap = Math.min(10, dicke * 0.25);
      const tot = GS.sum(rows.map((x) => x.v));
      rows.forEach((x, i) => {
        const ro = Rm - i * dicke, ri = ro - dicke + gap, rm = (ro + ri) / 2, ang = GS.clamp(x.v / bezug, 0, 1) * maxW, hl = hebe ? hebe === x.k : true;
        const st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, x.k);
        const base = { st, ord: i, grp: 'b' + i, kat: x.k, filt: { feld: 'kategorie', wert: x.k }, tip: GS.tip(x.k, [fz(x.v, dec, ein), tot ? B.t('{p} der Summe', { p: D.pz(x.v / tot * 100, 0) }) : null]) };
        B.path(Object.assign({ id: 'spur:' + i, segs: GS.P.sektor(cx, cy, ro, ri, 0, maxW), fill: 'panel3', role: 'raster', dim: false }, base, { st: B.plan === 'einzeln' ? 0 : st }));
        if (ang > 0.5) B.path(Object.assign({ id: 'bogen:' + i, segs: GS.P.sektor(cx, cy, ro, ri, 0, ang), fill: hl ? (hebe ? T.c.accent : T.c.primary) : GS.mix(T.c.primary, T.c.bg, 0.5), ef: 'einblenden', dl: 0.1 * i, bind: D.cellBind(x.r, B, 'wert') }, base));
        B.text(Object.assign({ id: 'val:' + i, x: cx - 12, y: cy - rm, anchor: 'end', vAnchor: 'middle', text: fz(x.v, dec, ein), size: dicke >= lab * 1.3 ? lab : sm, weight: 700, color: hl ? 'text' : 'muted', ef: 'zaehlen', zahl: D.zahl(x.v, dec, ein), dl: 0.4 + 0.1 * i }, base));
        B.text(Object.assign({ id: 'lab:' + i, x: cx - 12 - valW - 12, y: cy - rm, anchor: 'end', vAnchor: 'middle', maxW: labW + Rm - valW - 40, text: x.k, size: dicke >= lab * 1.3 ? lab : sm, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', maxLines: 1, ef: 'einblenden', bind: D.cellBind(x.r, B, 'kategorie') }, base));
      });
      B.text({ id: 'mitte', x: cx - r0 + 4, y: cy - sm * 0.7, w: 2 * r0 - 8, text: tot ? fz(tot, dec, ein) : '', size: sm, weight: 700, align: 'center', st: 0, dim: false, maxLines: 2 });
      B.text({ id: 'mitte:l', x: cx - r0 + 4, y: cy + sm * 0.8, w: 2 * r0 - 8, text: B.t('Summe'), size: sm, color: 'muted', align: 'center', st: 0, dim: false, maxLines: 1 });
    }
  });
})();
