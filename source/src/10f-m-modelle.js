/* vizfoo · Module: Modelle, Tests und Wahrscheinlichkeit (5)
   Modellgüte mit Schwelle (ROC), Ergebnis eines A/B-Tests (Beta-Verteilungen), natürliche Häufigkeiten im Symbolfeld,
   Ähnlichkeitskarte (klassische multidimensionale Skalierung) und Streuung mit Randverteilungen.
   Alle Auswertungen sind deterministisch; Zufall nur über GS.rng mit festem Startwert. */
'use strict';

(() => {
  const D = GS.D, S = GS.S;
  const leer = (v) => v === '' || v == null;
  const pz = (f, d) => GS.fmt(f * 100, d != null ? d : (f * 100 < 10 && f > 0 ? 1 : 0)) + GS.einheitSuffix('%');
  /* Wort im englischen Satz klein (Bezeichnungen wie „Completion“ mitten im Satz), nur wenn das erste Wort schlicht großgeschrieben ist
     (nicht bei Abkürzungen oder Namen wie „PayPal“); im Deutschen unverändert */
  const kleinEn = (s) => (GS.inhalt === 'en' && /^[A-Z][a-z]+$/.test(String(s).split(/\s/)[0]) ? String(s).charAt(0).toLowerCase() + String(s).slice(1) : s);
  const pzS = (f, d) => (f > 0 ? '+' : '') + pz(f, d);
  const F = {
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };

  /* ---------------------------------------------------------------- Rechenhilfen (lokal) */
  const M = {};
  /* Logarithmus der Gammafunktion (Lanczos) */
  M.lgamma = (z) => {
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - M.lgamma(1 - z);
    z -= 1; let x = c[0]; for (let i = 1; i < 9; i++) x += c[i] / (z + i);
    const t = z + 7.5; return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  };
  M.betaPdf = (x, a, b) => (x <= 0 || x >= 1 ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + M.lgamma(a + b) - M.lgamma(a) - M.lgamma(b)));
  M.median = (v) => { const a = v.slice().sort((p, q) => p - q), n = a.length; if (!n) return 0; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; };
  M.mittel = (v) => (v.length ? GS.sum(v) / v.length : 0);
  M.sd = (v) => { const m = M.mittel(v); return Math.sqrt(GS.sum(v.map((x) => (x - m) * (x - m))) / Math.max(1, v.length - 1)); };
  M.pearson = (x, y) => { const mx = M.mittel(x), my = M.mittel(y); let sxy = 0, sxx = 0, syy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) * (v - mx); syy += (y[i] - my) * (y[i] - my); }); return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0; };
  /* Kerndichte (Gauß) mit Bandbreite nach Silverman */
  M.kde = (v, grid) => { const n = v.length; if (!n) return grid.map(() => 0); const s = M.sd(v) || 1, h = 1.06 * s * Math.pow(n, -0.2); return grid.map((g) => GS.sum(v.map((x) => Math.exp(-0.5 * ((g - x) / h) * ((g - x) / h)))) / (n * h * Math.sqrt(2 * Math.PI))); };
  /* Normalverteilte Zufallszahl aus einem festen Zufallsstrom (Box-Muller) */
  M.normal = (rnd) => { const u = Math.max(1e-9, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  M.Phi = (z) => D.normCdf(z);
  /* Konvexe Hülle (monotone Kette) */
  M.huelle = (pts) => {
    const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
    const kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    p.forEach((q) => { while (lo.length >= 2 && kr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length >= 2 && kr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  };
  /* Hülle mit Abstand: jeden Punkt durch einen Kreis ersetzen und davon die Hülle bilden */
  M.weicheHuelle = (pts, r) => { const kr = []; pts.forEach((p) => { for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; kr.push([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]); } }); return M.huelle(kr); };
  /* Zwei größte Eigenwerte und Eigenvektoren einer symmetrischen Matrix (Potenzmethode mit Verschiebung und Abspaltung) */
  M.eigen2 = (A0) => {
    const n = A0.length, A = A0.map((r) => r.slice()), out = [];
    const sh = GS.max(A.map((r) => GS.sum(r.map(Math.abs)))) || 1;
    for (let k = 0; k < 2; k++) {
      let v = GS.range(n).map((i) => 1 + 0.37 * Math.sin(1.7 * i + k * 2.3)); let lam = 0;
      for (let it = 0; it < 700; it++) {
        const w = A.map((r, i) => GS.sum(r.map((a, j) => a * v[j])) + sh * v[i]);
        out.forEach((o) => { const d = GS.sum(w.map((x, i) => x * o.v[i])); w.forEach((x, i) => { w[i] = x - d * o.v[i]; }); });
        const nr = Math.sqrt(GS.sum(w.map((x) => x * x))) || 1; v = w.map((x) => x / nr);
      }
      lam = GS.sum(A.map((r, i) => v[i] * GS.sum(r.map((a, j) => a * v[j]))));
      out.push({ lam, v });
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i][j] -= lam * v[i] * v[j];
    }
    return out;
  };
  /* k-Means mit deterministischem Start (am weitesten entfernte Punkte) */
  M.kmeans = (X, k) => {
    const n = X.length, d2 = (a, b) => GS.sum(a.map((x, i) => (x - b[i]) * (x - b[i])));
    k = Math.max(1, Math.min(k, n)); const mu = X[0].map((_, j) => M.mittel(X.map((x) => x[j])));
    let first = 0; X.forEach((x, i) => { if (d2(x, mu) > d2(X[first], mu)) first = i; });
    const C = [X[first].slice()];
    while (C.length < k) { let bi = 0, bd = -1; X.forEach((x, i) => { const d = GS.min(C.map((c) => d2(x, c))); if (d > bd) { bd = d; bi = i; } }); C.push(X[bi].slice()); }
    let z = X.map(() => 0);
    for (let it = 0; it < 60; it++) {
      const nz = X.map((x) => { let bj = 0; C.forEach((c, j) => { if (d2(x, c) < d2(x, C[bj])) bj = j; }); return bj; });
      C.forEach((c, j) => { const m = X.filter((x, i) => nz[i] === j); if (m.length) C[j] = c.map((_, q) => M.mittel(m.map((x) => x[q]))); });
      const gleich = nz.every((v, i) => v === z[i]); z = nz; if (gleich && it) break;
    }
    return z;
  };
  /* Zwei Wertachsen mit Raster (wie in den Einblick-Modulen) */
  const xyRahmen = (B, xl, xh, yl, yh, opt) => {
    opt = opt || {}; const T = B.T, box = opt.box || B.box, sm = B.fs('klein');
    const yt = opt.yt || GS.ticks(yl, yh, 5), xt = opt.xt || GS.ticks(xl, xh, opt.xn || 6);
    const fy = opt.fy || ((v) => GS.fmt(v, GS.decFor(yt))), fx = opt.fx || ((v) => GS.fmt(v, GS.decFor(xt)));
    const tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
    const x0 = box.x + tickW, x1 = opt.x1 != null ? opt.x1 : box.x + box.w - (opt.rechts || 24), top = box.y + (opt.yTitel ? sm * 1.9 : 10) + (opt.oben || 0), bot = opt.bot != null ? opt.bot : box.y + box.h - sm * 1.7 - (opt.xTitel ? sm * 1.6 : 0) - (opt.unten || 0);
    const xsk = GS.lin(xl, xh, x0, x1), ysk = GS.lin(yl, yh, bot, top);
    if (opt.yTitel) GS.achsTitel(B, opt.yTitel, box.x, box.y + (opt.oben || 0), { id: 'ytitel' });
    if (opt.xTitel) GS.achsTitel(B, opt.xTitel, x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
    yt.forEach((t, i) => B.line({ id: 'gr:' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
    if (opt.xRaster) xt.forEach((t, i) => { if (Math.abs(xsk(t) - x0) > 1) B.line({ id: 'grx:' + i, role: 'achse', x1: xsk(t), y1: top, x2: xsk(t), y2: bot, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }); });
    GS.wertAchse(B, ysk, x0, yt, { fmt: fy, marke: false });
    B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
    if (opt.yLinie) B.line({ id: 'ybasis', role: 'achse', x1: x0, y1: top, x2: x0, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
    GS.xWertAchse(B, xsk, bot, xt, { fmt: fx });
    return { x0, x1, top, bot, xsk, ysk, xt, yt };
  };
  /* Text, der sich je Schritt ändert: Zahl zählt beim Wechsel mit (Morph über zv) */
  const zahlVar = (wert, dec, suffix, praefix) => { const z = { wert, dec, suffix: suffix || '', praefix: praefix || '' }; const s = (praefix || '') + GS.fmt(wert, dec) + (suffix || ''); return { zahl: z, text: s, lines: [s] }; };

  /* ================================================================ 190 Modellgüte mit Schwelle (ROC-Kurve) */
  /* Beispieldaten: Score-Klassen mit Anzahl je tatsächlicher Klasse, aus zwei Normalverteilungen gerechnet */
  const rocBeispiel = (() => {
    const z = [], rnd = GS.rng(4711), npos = 150, nneg = 850;
    for (let s = 0.05; s < 0.96; s += 0.05) {
      const b = Math.round(s * 100) / 100, cdf = (m, sd) => M.Phi((b + 0.025 - m) / sd) - M.Phi((b - 0.025 - m) / sd);
      const p = Math.round(npos * cdf(0.6, 0.17) * (0.9 + 0.2 * rnd())), q = Math.round(nneg * cdf(0.33, 0.15) * (0.9 + 0.2 * rnd()));
      if (p > 0) z.push([b, 1, p]); if (q > 0) z.push([b, 0, q]);
    }
    return z;
  })();
  GS.modul({
    key: 'roc', gruppe: 'verteilung', name: 'Modellgüte mit Schwelle (ROC-Kurve)', symbol: 'abwaegung',
    kurz: 'Wie gut ein Score zwei Klassen trennt: ROC-Kurve aus Score und tatsächlicher Klasse je Fall, Fläche unter der Kurve (AUC) und der beste Ausgleich nach Youden. Eine Vierfeldertafel zeigt Treffer, Fehlalarme und Übersehene für die gewählte Schwelle; zusammengefasste Fälle über die Spalte Anzahl.',
    daten: { spalten: [{ k: 'score', label: 'Score', typ: 'zahl' }, { k: 'klasse', label: 'Tatsächliche Klasse (1 = positiv, 0 = negativ)', typ: 'zahl' }, { k: 'anzahl', label: 'Anzahl Fälle (leer = 1)', typ: 'zahl' }] },
    felder: [{ k: 'schwelle', typ: 'zahl', label: 'Schwelle für die Vierfeldertafel', std: '', hilfe: 'leer = bester Ausgleich (Youden-Index); positiv ab dieser Schwelle' },
      { k: 'positiv', typ: 'text', label: 'Name der positiven Klasse', std: 'positiv' }, { k: 'negativ', typ: 'text', label: 'Name der negativen Klasse', std: 'negativ' },
      { k: 'stufen', typ: 'bool', label: 'Strenge und lockere Schwelle vorab zeigen', std: true }, F.dec],
    plaene: [['std', 'Kurve, dann Schwelle für Schwelle'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Ausfallmodell trennt gut und erkennt beim besten Ausgleich 77 % der Ausfälle', untertitel: 'Kreditanträge 2025 nach Score des Ausfallmodells und tatsächlichem Ausfall nach zwölf Monaten', quelle: 'Kreditrisiko-Validierung, Beispieldaten',
      felder: { positiv: 'Ausfall', negativ: 'kein Ausfall' },
      daten: { spalten: [{ k: 'score', label: 'Score', typ: 'zahl' }, { k: 'klasse', label: 'Ausfall (1 = ja, 0 = nein)', typ: 'zahl' }, { k: 'anzahl', label: 'Anträge', typ: 'zahl' }], zeilen: rocBeispiel }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), big = B.fs(GS.FS.zahl), mid = B.fs(36);
      const Fa = B.zeilen({ pflicht: ['score', 'klasse'] }).map((r) => ({ r, s: GS.num(r.score), y: GS.num(r.klasse) >= 0.5 ? 1 : 0, w: D.fehlt(r.anzahl) ? 1 : Math.max(0, GS.num(r.anzahl)) })).filter((f) => f.w > 0);
      const P = GS.sum(Fa.filter((f) => f.y).map((f) => f.w)), N = GS.sum(Fa.filter((f) => !f.y).map((f) => f.w));
      if (!P || !N) return B.warnung('Mindestens ein positiver und ein negativer Fall nötig (Spalte Klasse: 1 oder 0).');
      const posN = String(B.f('positiv', B.t('positiv'))), negN = String(B.f('negativ', B.t('negativ')));
      /* ROC: Schwellen absteigend, positiv ab Schwelle */
      Fa.sort((a, b) => b.s - a.s);
      const pts = [{ t: Infinity, tp: 0, fp: 0, tpr: 0, fpr: 0, r: null }]; let tp = 0, fp = 0;
      for (let i = 0; i < Fa.length;) { const s = Fa[i].s, r0 = Fa[i].r; while (i < Fa.length && Fa[i].s === s) { if (Fa[i].y) tp += Fa[i].w; else fp += Fa[i].w; i++; } pts.push({ t: s, tp, fp, tpr: tp / P, fpr: fp / N, r: r0 }); }
      let auc = 0; for (let i = 1; i < pts.length; i++) auc += (pts[i].fpr - pts[i - 1].fpr) * (pts[i].tpr + pts[i - 1].tpr) / 2;
      let iy = 1; for (let i = 1; i < pts.length - 1; i++) if (pts[i].tpr - pts[i].fpr > pts[iy].tpr - pts[iy].fpr) iy = i;
      const scores = pts.slice(1).map((p) => p.t), dec = leer(B.f('dec', '')) ? (scores.every((s) => s >= 0 && s <= 1) ? 2 : GS.decFor(scores)) : B.fn('dec', 2), fs = (v) => GS.fmt(v, dec);
      /* Schritte: streng (höchstens 5 % Fehlalarm), locker (mindestens 95 % erkannt), bester Ausgleich, gewählte Schwelle */
      const W = [];
      if (B.fb('stufen', true)) {
        let is = 0; pts.forEach((p, i) => { if (i > 0 && p.fpr <= 0.05 + 1e-9) is = i; }); if (!is) is = 1;
        let il = pts.findIndex((p, i) => i > 0 && p.tpr >= 0.95 - 1e-9); if (il < 0) il = pts.length - 1;
        if (is < iy) W.push({ i: is, name: B.t('streng') }); if (il > iy && il < pts.length - 1) W.push({ i: il, name: B.t('locker') });
      }
      W.push({ i: iy, name: B.t('bester Ausgleich (Youden-Index)') });
      if (!leer(B.f('schwelle', ''))) { const sv = B.fn('schwelle', 0); let ic = pts.length - 1; for (let i = 1; i < pts.length; i++) if (pts[i].t >= sv) ic = i; if (sv > pts[1].t) ic = 0; if (ic !== iy) W.push({ i: ic, name: B.t('gewählt'), wert: sv }); }
      const K = W.length, plan = B.plan === 'std', stW = (j) => (plan ? j + 2 : 0), letzt = W[K - 1];
      if (plan) { B.schritt(1, B.t('Kurve und Fläche')); W.forEach((w, j) => B.schritt(j + 2, B.t('Schwelle {s}: {n}', { s: w.wert != null ? fs(w.wert) : fs(pts[w.i].t), n: w.name }))); }
      /* Diagramm links, quadratisch */
      const tickW = GS.textW('100', sm, 400, T) + 24, top = box.y + sm * 1.9, botMax = box.y + box.h - sm * 1.7 - sm * 1.6;
      const Sz = Math.min(botMax - top, box.w * 0.42), x0 = box.x + tickW, x1 = x0 + Sz, bot = top + Sz, xs = GS.lin(0, 1, x0, x1), ys = GS.lin(0, 1, bot, top);
      const tk = [0, 0.2, 0.4, 0.6, 0.8, 1];
      GS.achsTitel(B, B.t('Erkannt in % (Richtig-Positiv-Rate)'), box.x, box.y, { id: 'ytitel' });
      GS.achsTitel(B, B.t('Fehlalarm in % (Falsch-Positiv-Rate)'), x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
      tk.forEach((t, i) => {
        B.line({ id: 'gy:' + i, role: 'achse', x1: x0, y1: ys(t), x2: x1, y2: ys(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' });
        if (i) B.line({ id: 'gx:' + i, role: 'achse', x1: xs(t), y1: top, x2: xs(t), y2: bot, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' });
      });
      GS.wertAchse(B, ys, x0, tk, { fmt: (v) => GS.fmt(v * 100, 0), marke: false });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      B.line({ id: 'ybasis', role: 'achse', x1: x0, y1: top, x2: x0, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      GS.xWertAchse(B, xs, bot, tk, { fmt: (v) => GS.fmt(v * 100, 0) });
      const C = pts.map((p) => [xs(p.fpr), ys(p.tpr)]), st1 = plan ? 1 : 0;
      B.poly({ id: 'flaeche', pts: C.concat([[xs(1), ys(0)]]), fill: GS.mix(T.c.primary, T.c.bg, 0.86), stroke: null, st: st1, ord: 0, ef: 'aufdecken', ori: 'links', dim: false, tip: GS.tip(B.t('Fläche unter der Kurve (AUC)'), [GS.fmt(auc, 2), B.t('Wahrscheinlichkeit, dass ein zufälliger Fall „{p}“ einen höheren Score hat als ein zufälliger Fall „{n}“', { p: posN, n: negN })]) });
      B.line({ id: 'zufall', x1: xs(0), y1: ys(0), x2: xs(1), y2: ys(1), stroke: 'lineStrong', sw: 2, dash: 'fein', st: 0, dim: false, ef: 'einblenden', tip: GS.tip(B.t('Zufall'), [B.t('Ein Score ohne Trennkraft liegt auf der Diagonalen (AUC 0,5).')]) });
      B.text({ id: 'zufallt', x: xs(0.8) + 12, y: ys(0.8) + 6, text: B.t('Zufall'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      const tpr66 = (() => { for (let i = 1; i < pts.length; i++) if (pts[i].fpr >= 0.66) return pts[i - 1].tpr + (pts[i].tpr - pts[i - 1].tpr) * (0.66 - pts[i - 1].fpr) / ((pts[i].fpr - pts[i - 1].fpr) || 1); return 1; })();
      if (tpr66 > 0.3) B.text({ id: 'flaechet', x: xs(0.66), y: ys(tpr66 * 0.32), anchor: 'middle', vAnchor: 'middle', text: 'AUC ' + GS.fmt(auc, 2), size: lab, weight: 700, color: GS.textFarbe(T.c.primary, T, GS.mix(T.c.primary, T.c.bg, 0.86)), st: st1, ord: 2, ef: 'einblenden', dl: 0.6, dim: false });
      B.poly({ id: 'kurve', pts: C, stroke: 'primary', sw: 5, cap: 'round', st: st1, ord: 1, ef: 'zeichnen', dim: false });
      pts.forEach((p, i) => { if (i === 0) return; B.circle({ id: 'h:' + i, cx: C[i][0], cy: C[i][1], r: 14, hit: true, st: st1, bind: p.r ? D.cellBind(p.r, B, 'score') : undefined, tip: GS.tip(B.t('Positiv ab Score {s}', { s: fs(p.t) }), [B.t('Erkannt: {p} ({a} von {b})', { p: pz(p.tpr), a: GS.fmt(p.tp), b: GS.fmt(P) }), B.t('Fehlalarm: {p} ({a} von {b})', { p: pz(p.fpr), a: GS.fmt(p.fp), b: GS.fmt(N) }), B.t('Youden-Index: {v}', { v: GS.fmt(p.tpr - p.fpr, 2) })]) }); });
      /* Schwellenpunkte: wandern entlang der Kurve */
      const lage = (w) => (w.i > 0 ? C[w.i] : C[0]);
      W.forEach((w, j) => {
        if (!plan && j < K - 1) return;
        const p = pts[w.i], q = lage(w), st = stW(j), aus = plan && j < K - 1 ? st + 1 : undefined;
        const von = plan ? (j ? W[j - 1].i : 0) : w.i, a = Math.min(von, w.i), b = Math.max(von, w.i);
        let pfad = C.slice(a, b + 1); if (von > w.i) pfad = pfad.reverse(); if (pfad.length < 2) pfad = [q, q];
        const base = { st, aus, ord: 0 };
        B.line(Object.assign({ id: 'fx:' + j, x1: q[0], y1: q[1], x2: q[0], y2: bot, stroke: 'muted', sw: 2, dash: 'fein', ef: 'einblenden', dl: plan ? 1.3 : 0, dim: false }, base));
        B.line(Object.assign({ id: 'fy:' + j, x1: x0, y1: q[1], x2: q[0], y2: q[1], stroke: 'muted', sw: 2, dash: 'fein', ef: 'einblenden', dl: plan ? 1.3 : 0, dim: false }, base));
        B.circle(Object.assign({ id: 'mk:' + j, cx: pfad[0][0], cy: pfad[0][1], r: 12, fill: 'accent', stroke: 'bg', sw: 3, ef: plan ? 'pfad' : 'wachsen', pfad: plan ? pfad : undefined, wvon: 0, dim: false, tip: GS.tip(B.t('Schwelle {s}', { s: fs(w.wert != null ? w.wert : p.t) }), [B.t('Erkannt: {p}', { p: pz(p.tpr) }), B.t('Fehlalarm: {p}', { p: pz(p.fpr) })]) }, base));
        const rechts = q[0] < x1 - 170, tt = B.t('Schwelle {s}', { s: fs(w.wert != null ? w.wert : p.t) });
        B.text(Object.assign({ id: 'mt:' + j, x: rechts ? q[0] + 20 : q[0] - 20, y: q[1] + 8, anchor: rechts ? 'start' : 'end', text: tt, size: sm, weight: 700, color: 'text', fill: 'bg', ef: 'einblenden', dl: plan ? 1.4 : 0, dim: false }, base));
      });
      /* Rechte Spalte: Fläche unter der Kurve, Vierfeldertafel, Raten */
      const rx = x1 + 96, rw = box.x + box.w - rx;
      let y = box.y;
      const t1 = B.text({ id: 'auc', x: rx, y, text: GS.fmt(auc, 2), size: big, weight: 700, color: 'title', st: st1, ord: 3, dl: 0.4, ef: 'zaehlen', zahl: { wert: auc, dec: 2 }, dim: false, maxLines: 1 });
      B.text({ id: 'auct', x: rx + t1.w + 20, y: y + big * 0.12, w: rw - t1.w - 20, text: B.t('Fläche unter der Kurve (AUC)'), size: lab, weight: 700, color: 'text', st: st1, ord: 3, dl: 0.5, ef: 'einblenden', dim: false, maxLines: 1 });
      B.text({ id: 'auct2', x: rx + t1.w + 20, y: y + big * 0.12 + lab * 1.3, w: rw - t1.w - 20, text: B.t('Zufall ergäbe 0,5, perfekte Trennung 1,0'), size: sm, color: 'muted', st: st1, ord: 3, dl: 0.5, ef: 'einblenden', dim: false, maxLines: 1 });
      y += big * 1.2 + 4;
      const st3 = B.text({ id: 'aucs', x: rx, y, w: rw, text: B.t('In {n} von 100 zufälligen Paaren erhält der Fall „{p}“ den höheren Score als der Fall „{q}“.', { n: GS.fmt(Math.round(auc * 100)), p: posN, q: negN }), size: sm, color: 'muted', st: st1, ord: 4, dl: 0.6, ef: 'einblenden', dim: false, maxLines: 2 });
      y = st3.y + st3.h + 30;
      /* Überschrift je Schritt */
      W.forEach((w, j) => { if (!plan && j < K - 1) return; const st = stW(j); B.text({ id: 'mh:' + j, x: rx, y, w: rw, text: B.t('Bei Schwelle {s}: {n}', { s: fs(w.wert != null ? w.wert : pts[w.i].t), n: w.name }), size: lab, weight: 700, color: 'title', st, aus: plan && j < K - 1 ? st + 1 : undefined, ord: 1, ef: 'einblenden', dim: false, maxLines: 1 }); });
      y += lab * 1.25 + 18;
      const rhW = Math.min(rw * 0.32, Math.max(GS.textW(B.t('Alarm'), lab, 700, T), GS.textW(B.t('Kein Alarm'), lab, 700, T), GS.textW(B.t('Score ab Schwelle'), sm, 400, T), GS.textW(B.t('Score unter Schwelle'), sm, 400, T)) + 24), cw = Math.min(260, (rw - rhW) / 2), ch = Math.min(132, (box.y + box.h - y - sm * 1.4 - lab * 1.3 - 24 - 2 * (lab * 1.5)) / 2), st2 = plan ? 2 : 0;
      const mx0 = rx + rhW;
      B.text({ id: 'tats', x: mx0, y, w: cw * 2, text: B.t('Tatsächlich'), size: sm, color: 'muted', align: 'center', st: st2, ord: 2, ef: 'einblenden', dim: false });
      y += sm * 1.35;
      [posN, negN].forEach((nm, c) => B.text({ id: 'kopf:' + c, x: mx0 + c * cw, y, w: cw, text: nm, size: lab, weight: 700, color: 'text', align: 'center', st: st2, ord: 2, ef: 'einblenden', dim: false, maxLines: 1 }));
      y += lab * 1.3 + 6;
      const zahlen = (w) => { const p = pts[w.i]; return { tp: p.tp, fp: p.fp, fn: P - p.tp, tn: N - p.fp, sens: p.tpr, spez: 1 - p.fpr }; };
      const Zs = W.map(zahlen), ZE = Zs[K - 1];
      const ZELLE = [['tp', 0, 0, B.t('erkannt'), B.t('richtig positiv'), true], ['fn', 0, 1, B.t('übersehen'), B.t('falsch negativ'), false], ['fp', 1, 0, B.t('Fehlalarm'), B.t('falsch positiv'), false], ['tn', 1, 1, B.t('zu Recht ohne Alarm'), B.t('richtig negativ'), true]];
      [[B.t('Alarm'), B.t('Score ab Schwelle')], [B.t('Kein Alarm'), B.t('Score unter Schwelle')]].forEach((rz, ri) => {
        B.text({ id: 'zk:' + ri, x: rx, y: y + ri * ch + ch / 2 - lab * 0.7, w: rhW - 16, text: rz[0], size: lab, weight: 700, color: 'text', st: st2, ord: 2, ef: 'einblenden', dim: false, maxLines: 1 });
        B.text({ id: 'zs:' + ri, x: rx, y: y + ri * ch + ch / 2 + lab * 0.55, w: rhW - 16, text: rz[1], size: sm, color: 'muted', st: st2, ord: 2, ef: 'einblenden', dim: false, maxLines: 1 });
      });
      ZELLE.forEach(([k, c, ri, wort, fach, gut]) => {
        const fill = gut ? GS.mix(T.c.primary, T.c.bg, 0.84) : GS.mix(T.c.neg, T.c.bg, 0.86), x = mx0 + c * cw, yy = y + ri * ch, fg = GS.auf(fill, T), yv = yy + Math.max(6, (ch - mid * 1.2 - sm * 1.3) / 2);
        const tip = GS.tip(wort + ' (' + fach + ')', W.map((w, j) => B.t('Schwelle {s}: {n}', { s: fs(w.wert != null ? w.wert : pts[w.i].t), n: GS.fmt(Zs[j][k]) })));
        B.rect({ id: 'mz:' + k, x: x + 3, y: yy + 3, w: cw - 6, h: ch - 6, fill, st: st2, ord: 3, ef: 'einblenden', dim: false, tip });
        const zv = {}; if (plan) W.forEach((w, j) => { zv[stW(j)] = zahlVar(Zs[j][k], 0); });
        B.text(Object.assign({ id: 'mv:' + k, x, y: yv, w: cw, text: '0', size: mid, weight: 700, color: fg, align: 'center', st: st2, ord: 4, ef: 'einblenden', dim: false, maxLines: 1, tip }, plan ? { zahl: { wert: 0, dec: 0 }, zv } : zahlVar(ZE[k], 0)));
        B.text({ id: 'ml:' + k, x: x + 8, y: yv + mid * 1.2, w: cw - 16, text: wort, size: sm, color: fg, align: 'center', st: st2, ord: 4, ef: 'einblenden', dim: false, maxLines: 1, tip });
      });
      y += 2 * ch + 22;
      const pzE = GS.einheitSuffix('%'), nW = GS.textW('100' + pzE, lab, 700, T) + 14;
      [['sens', B.t('der Fälle „{p}“ erkannt (Sensitivität)', { p: posN })], ['spez', B.t('der Fälle „{n}“ ohne Alarm (Spezifität)', { n: negN })]].forEach(([k, t], i) => {
        const zv = {}; if (plan) W.forEach((w, j) => { zv[stW(j)] = zahlVar(Zs[j][k] * 100, 0, pzE); });
        B.text(Object.assign({ id: 'rv:' + k, x: rx, y: y + i * lab * 1.5, w: nW, text: '0' + pzE, size: lab, weight: 700, color: 'title', align: 'right', st: st2, ord: 5, ef: 'einblenden', dim: false, maxLines: 1 }, plan ? { zahl: { wert: 0, dec: 0, suffix: pzE }, zv } : zahlVar(ZE[k] * 100, 0, pzE)));
        B.text({ id: 'rt:' + k, x: rx + nW + 12, y: y + i * lab * 1.5 + (lab - sm) * 0.6, w: rw - nW - 12, text: t, size: sm, color: 'text', st: st2, ord: 5, ef: 'einblenden', dim: false, maxLines: 1 });
      });
      void letzt;
    }
  });

  /* ================================================================ 191 Ergebnis eines A/B-Tests */
  GS.modul({
    key: 'abtest', gruppe: 'verteilung', name: 'Ergebnis eines A/B-Tests', symbol: 'abwaegung',
    kurz: 'Varianten mit Besuchern und Konversionen: Für jede Variante zeigt eine Beta-Verteilung, wo die wahre Konversionsrate plausibel liegt. Berechnet werden die Wahrscheinlichkeit, dass eine Variante besser ist als die erste (Kontrolle), und der erwartete relative Zuwachs mit Intervall.',
    daten: { spalten: [{ k: 'variante', label: 'Variante (erste Zeile = Kontrolle)', typ: 'text' }, { k: 'besucher', label: 'Besucher', typ: 'zahl' }, { k: 'konversionen', label: 'Konversionen', typ: 'zahl' }], pflicht: ['besucher', 'konversionen'] },
    felder: [{ k: 'ziel', typ: 'text', label: 'Was zählt als Konversion', std: 'Konversion', hilfe: 'zum Beispiel Abschluss, Anmeldung' }, { k: 'quote', typ: 'text', label: 'Bezeichnung der Quote', std: '', hilfe: 'leer = aus der Konversion gebildet, zum Beispiel Abschlussquote' }, { k: 'schwelle', typ: 'zahl', label: 'Entscheidungsschwelle in %', std: 95 },
      { k: 'intervall', typ: 'auswahl', label: 'Intervall für den Zuwachs', std: '95', opt: [['80', '80 %'], ['90', '90 %'], ['95', '95 %']] }, { k: 'unsicher', typ: 'bool', label: 'Erst die Unsicherheit bei wenigen Besuchern zeigen', std: true }, F.dec],
    plaene: [['std', 'Breite Kurven, scharfe Kurven, Überlappung, Ergebnis'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die neue Antragsstrecke schließt mit hoher Wahrscheinlichkeit besser ab als die bisherige', untertitel: 'Online-Depoteröffnung im Oktober 2026, Anteil abgeschlossener Anträge je Variante', quelle: 'Webanalyse, Beispieldaten',
      felder: { ziel: 'Abschluss', schwelle: 95 },
      daten: { spalten: [{ k: 'variante', label: 'Variante', typ: 'text' }, { k: 'besucher', label: 'Besucher', typ: 'zahl' }, { k: 'konversionen', label: 'Abschlüsse', typ: 'zahl' }],
        zeilen: [['A (bisher)', 12480, 1123], ['B (neu)', 12515, 1228]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), big = B.fs(GS.FS.zahl);
      const V = B.zeilen().filter((r) => !leer(r.variante) && GS.num(r.besucher) > 0).slice(0, 4).map((r, i) => {
        const n = Math.round(GS.num(r.besucher)), c = GS.clamp(Math.round(GS.num(r.konversionen)), 0, n), a = 1 + c, b = 1 + n - c, m = a / (a + b), sd = Math.sqrt(a * b / ((a + b) * (a + b) * (a + b + 1)));
        return { r, i, nm: String(r.variante), n, c, a, b, m, sd, color: B.ser(i) };
      });
      if (V.length < 2) return B.warnung('Mindestens zwei Varianten mit Besuchern nötig; die erste Zeile ist die Kontrolle.');
      const ziel = String(B.f('ziel', B.t('Konversion'))), schw = B.fn('schwelle', 95), iv = +B.f('intervall', '95') || 95, unsicher = B.fb('unsicher', true), plan = B.plan === 'std';
      /* Bezeichnung der Quote: eigenes Feld oder aus der Konversion gebildet (Abschluss → Abschlussquote, Konversion → Konversionsquote, Anmeldung → Anmeldungsquote) */
      const quote = String(B.f('quote', '')).trim() || (GS.inhalt === 'de' ? ziel + (/(ion|ung|heit|keit|schaft|tät|ling|tum)$/.test(ziel) ? 's' : '') + 'quote' : B.t('Quote zu {z}', { z: ziel }));
      /* Numerische Integration auf feinem Raster (deterministisch) */
      const lo0 = Math.max(1e-6, GS.min(V.map((v) => v.m - 9 * v.sd))), hi0 = Math.min(1 - 1e-6, GS.max(V.map((v) => v.m + 9 * v.sd))), G = 4000, dx = (hi0 - lo0) / G, X = GS.range(G + 1).map((i) => lo0 + i * dx);
      V.forEach((v) => { const f = X.map((x) => M.betaPdf(x, v.a, v.b)), s = GS.sum(f) * dx || 1; v.f = f.map((q) => q / s); const cdf = [0]; for (let i = 1; i <= G; i++) cdf.push(cdf[i - 1] + (v.f[i - 1] + v.f[i]) / 2 * dx); const e = cdf[G] || 1; v.F = cdf.map((q) => q / e); });
      const cdfBei = (v, x) => { if (x <= lo0) return 0; if (x >= hi0) return 1; const p = (x - lo0) / dx, i = Math.floor(p); return v.F[i] + (v.F[Math.min(G, i + 1)] - v.F[i]) * (p - i); };
      const ctl = V[0];
      V.slice(1).forEach((v) => {
        let pb = 0; for (let i = 0; i <= G; i++) pb += v.f[i] * ctl.F[i] * dx * (i === 0 || i === G ? 0.5 : 1); v.pBesser = GS.clamp(pb, 0, 1);
        const qRatio = (q) => { let l = 1e-3, h = 1e3; for (let it = 0; it < 60; it++) { const r = Math.sqrt(l * h); let s = 0; for (let i = 0; i <= G; i += 2) s += ctl.f[i] * cdfBei(v, r * X[i]) * dx * 2; if (s < q) l = r; else h = r; } return Math.sqrt(l * h) - 1; };
        const al = (1 - iv / 100) / 2; v.uLo = qRatio(al); v.uHi = qRatio(1 - al);
        /* Erwartungswert von pB / pA bei unabhängigen Beta-Verteilungen: E[pB] · E[1 / pA]; ohne Konversion in der Kontrolle ist E[1 / pA] unendlich, dann gilt der Median */
        v.uplift = ctl.a > 1 ? v.a / (v.a + v.b) * (ctl.a + ctl.b - 1) / (ctl.a - 1) - 1 : qRatio(0.5);
      });
      const best = V.slice(1).reduce((p, q) => (q.pBesser > p.pBesser ? q : p));
      if (ctl.c === 0) B.warnung('Die Kontrolle hat keine Konversion; der relative Zuwachs ist kaum bestimmt und nur grob zu lesen.');
      const dec = leer(B.f('dec', '')) ? 1 : B.fn('dec', 1);
      /* Steps */
      const sU = plan && unsicher ? 1 : 0, sS = plan ? sU + 1 : 0, sO = plan ? sS + 1 : 0, sE = plan ? sO + 1 : 0;
      if (plan) { if (unsicher) B.schritt(sU, B.t('Wenige Besucher: breite Kurven')); B.schritt(sS, B.t('Alle Besucher: scharfe Kurven')); B.schritt(sO, B.t('Überlappung')); B.schritt(sE, B.t('Ergebnis')); }
      /* Diagramm links */
      const rw = Math.min(560, box.w * 0.34), x0 = box.x + 8, x1 = box.x + box.w - rw - 72, labH = lab * 1.3 + sm * 1.3 + 14;
      const top = box.y + labH, bot = box.y + box.h - sm * 1.7 - sm * 1.6;
      const lo = Math.max(0, GS.min(V.map((v) => v.m - 4.6 * v.sd))), hi = GS.max(V.map((v) => v.m + 4.6 * v.sd));
      const xt = GS.ticks(lo * 100, hi * 100, 6).filter((t) => t >= lo * 100 - 1e-9 && t <= hi * 100 + 1e-9), xs = GS.lin(lo, hi, x0, x1);
      const NS = 140, gx = GS.range(NS + 1).map((i) => lo + (hi - lo) * i / NS);
      const phi = 0.16, dens = (v, ff) => { const a = 1 + v.c * ff, b = 1 + (v.n - v.c) * ff; return gx.map((x) => M.betaPdf(x, a, b)); };
      V.forEach((v) => { v.dS = dens(v, 1); v.dU = dens(v, phi); });
      const fmax = GS.max(V.map((v) => GS.max(v.dS))) || 1, ysk = (f) => bot - f / fmax * (bot - top);
      const segs = (d) => [['M', x0, bot]].concat(gx.map((x, i) => ['L', xs(x), ysk(d[i])])).concat([['L', x1, bot], ['Z']]);
      const fx = (v) => (u) => GS.fmt(u, dec) + GS.einheitSuffix('%');
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      GS.xWertAchse(B, (t) => xs(t / 100), bot, xt, { fmt: fx() });
      GS.achsTitel(B, B.t('{q} in %', { q: quote }), x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
      const stA = plan ? (unsicher ? sU : sS) : 0, mitU = plan && unsicher;
      V.forEach((v, j) => {
        const fill = GS.mix(v.color, T.c.bg, 0.72), sA = mitU ? segs(v.dU) : segs(v.dS), sB = segs(v.dS), zv = mitU ? { [sS]: { segs: sB } } : undefined;
        /* Mehrzahl der Konversion nur im Deutschen gebildet (Abschluss, Abschlüsse); die englische Vorlage kommt ohne aus */
        const zMehr = GS.inhalt === 'de' ? (v.c === 1 ? ziel : ziel + 'e').replace(/ee$/, 'e') : ziel;
        const tip = GS.tip(v.nm, [B.t('{c} {z} bei {n} Besuchern', { c: GS.fmt(v.c), z: zMehr, n: GS.fmt(v.n) }), B.t('{q} {p}', { q: quote, p: GS.fmt(v.m * 100, 2) + GS.einheitSuffix('%') }), B.t('Plausibler Bereich (95 %): {a} bis {b}', { a: GS.fmt((v.m - 1.96 * v.sd) * 100, 2), b: GS.fmt((v.m + 1.96 * v.sd) * 100, 2) + GS.einheitSuffix('%') })].concat(j ? [B.t('Wahrscheinlich besser als {k}: {p}', { k: ctl.nm, p: pz(v.pBesser, 1) })] : [B.t('Kontrolle')]));
        B.path({ id: 'd:' + j, segs: sA, fill, stroke: null, st: stA, ord: j, ef: 'wachsen', ori: 'unten', ankerY: bot, zv, zvdl: 0.08 * j, grp: 'v' + j, kat: v.nm, tip, bind: D.cellBind(v.r, B, 'konversionen') });
        v.peak = (d) => { let bi = 0; d.forEach((q, i) => { if (q > d[bi]) bi = i; }); return [xs(gx[bi]), ysk(d[bi])]; };
      });
      /* Überlappung zwischen Kontrolle und bester Variante */
      const ov = gx.map((x, i) => Math.min(ctl.dS[i], best.dS[i])), ovAnteil = (() => { let s = 0; for (let i = 0; i <= G; i++) s += Math.min(ctl.f[i], best.f[i]) * dx; return s; })();
      B.path({ id: 'ueber', segs: segs(ov), fill: GS.mix(T.c.text, T.c.bg, 0.62), stroke: null, st: sO, ord: 0, ef: 'einblenden', grp: 'ueber', tip: GS.tip(B.t('Überlappung (Überlappungskoeffizient)'), [B.t('{p} der Fläche teilen sich {a} und {b}', { p: pz(ovAnteil, 0), a: ctl.nm, b: best.nm }), B.t('In diesem Bereich ist offen, welche Variante besser ist.')]) });
      V.forEach((v, j) => { const sA = mitU ? segs(v.dU) : segs(v.dS); B.path({ id: 'dl:' + j, segs: sA, fill: null, stroke: v.color, sw: 3.5, dash: j === 0 ? 'fein' : undefined, st: stA, ord: j, ef: 'wachsen', ori: 'unten', ankerY: bot, zv: mitU ? { [sS]: { segs: segs(v.dS) } } : undefined, zvdl: 0.08 * j, grp: 'v' + j, dim: false }); });
      /* Beschriftung an den Gipfeln, gleitet mit */
      const pnT = (v) => v.nm + ': ' + GS.fmt(v.m * 100, dec) + GS.einheitSuffix('%'), pcT = (v) => B.t('{a} von {b}', { a: GS.fmt(v.c), b: GS.fmt(v.n) });
      const lw = (v) => Math.max(GS.textW(pnT(v), lab, 700, T), GS.textW(pcT(v), sm, 400, T)) + 12;
      const ord = V.map((v) => ({ v, x: v.peak(v.dS)[0], w: lw(v) })).sort((a, b) => a.x - b.x);
      ord.forEach((o, i) => { o.x = GS.clamp(o.x, x0 + o.w / 2, x1 - o.w / 2); if (i) o.x = Math.max(o.x, ord[i - 1].x + (ord[i - 1].w + o.w) / 2 + 8); });
      for (let i = ord.length - 1; i >= 0; i--) { if (ord[i].x > x1 - ord[i].w / 2) ord[i].x = x1 - ord[i].w / 2; if (i < ord.length - 1) ord[i].x = Math.min(ord[i].x, ord[i + 1].x - (ord[i + 1].w + ord[i].w) / 2 - 8); }
      ord.forEach((o) => {
        const v = o.v, j = v.i, pS = v.peak(v.dS), pU = v.peak(v.dU), yS = pS[1] - labH + 4, yU = pU[1] - labH + 4, c = GS.textFarbe(v.color, T);
        const zv = (y) => (mitU ? { [sS]: { y } } : undefined);
        B.text({ id: 'pn:' + j, x: o.x - o.w / 2, y: mitU ? yU : yS, w: o.w, text: pnT(v), size: lab, weight: 700, color: c, align: 'center', st: stA, ord: 2, dl: 0.4, ef: 'einblenden', zv: zv(yS), zvdl: 0.08 * j, grp: 'v' + j, dim: false, maxLines: 1, bind: D.cellBind(v.r, B, 'variante') });
        B.text({ id: 'pc:' + j, x: o.x - o.w / 2, y: (mitU ? yU : yS) + lab * 1.3, w: o.w, text: pcT(v), size: sm, color: 'muted', align: 'center', st: stA, ord: 2, dl: 0.45, ef: 'einblenden', zv: zv(yS + lab * 1.3), zvdl: 0.08 * j, grp: 'v' + j, dim: false, maxLines: 1 });
      });
      if (mitU) B.text({ id: 'uhinweis', x: (x0 + x1) / 2, y: GS.min(V.map((v) => v.peak(v.dU)[1])) - labH - sm * 3.2, anchor: 'middle', w: Math.min(620, (x1 - x0) * 0.8), text: B.t('Angenommen, erst ein Sechstel der Besucher wäre da: So breit wären die Kurven'), size: sm, weight: 700, color: 'muted', align: 'center', st: sU, aus: sS, ord: 3, dl: 0.6, ef: 'einblenden', maxLines: 2 });
      /* Beschriftung der Überlappung: über dem Bereich, gerader Verbinder */
      let oi = 0; ov.forEach((q, i) => { if (q > ov[oi]) oi = i; });
      if (ov[oi] > fmax * 0.03) {
        const ox = xs(gx[oi]), oy = ysk(ov[oi]), tt = B.t('Überlappung {p}', { p: pz(ovAnteil, 0) }), tw = GS.textW(tt, sm, 700, T), links = ctl.m <= best.m;
        const ly = oy + (bot - oy) * 0.45, ex = links ? ox - 46 : ox + 46;
        B.line({ id: 'uel', x1: links ? ox - 10 : ox + 10, y1: ly, x2: ex, y2: ly, stroke: 'text', sw: 1.5, role: 'connector', st: sO, ord: 1, ef: 'zeichnen', dl: 0.3, grp: 'ueber' });
        B.text({ id: 'uet', x: links ? ex - 6 : ex + 6, y: ly, anchor: links ? 'end' : 'start', vAnchor: 'middle', text: tt, size: sm, weight: 700, color: 'text', fill: 'bg', st: sO, ord: 2, ef: 'einblenden', dl: 0.4, grp: 'ueber' });
        void tw;
      }
      /* Rechte Spalte */
      const rx = x1 + 72; let y = box.y;
      /* Erklärung unten in der Spalte, bündig mit der Grundlinie; das Ergebnis steht oben */
      B.text({ id: 'erkl', x: rx, y: bot, vAnchor: 'bottom', w: rw, text: B.t('Jede Kurve zeigt, wo die wahre {q} nach den Daten plausibel liegt (Beta-Verteilung). Je mehr Besucher, desto schmaler.', { q: kleinEn(quote) }), size: sm, color: 'muted', st: plan ? stA : 0, ord: 4, dl: 0.5, ef: 'einblenden', dim: false, maxLines: 4 });
      const pb = best.pBesser, pbGrenz = pb > 0.999 ? '> ' : pb < 0.001 ? '< ' : '', pbW = pb > 0.999 ? 99.9 : pb < 0.001 ? 0.1 : pb * 100, pbD = pbGrenz || (pb > 0.99 && pb < 0.995) ? 1 : 0;
      const t1 = B.text({ id: 'ergz', x: rx, y, text: pbGrenz + GS.fmt(pbW, pbD) + GS.einheitSuffix('%'), size: big, weight: 700, color: pb * 100 >= schw ? 'title' : 'text', st: sE, ord: 0, ef: 'zaehlen', zahl: { wert: pbW, dec: pbD, suffix: GS.einheitSuffix('%'), praefix: pbGrenz }, dim: false, maxLines: 1 });
      y = t1.y + t1.h + 2;
      const t2 = B.text({ id: 'ergt', x: rx, y, w: rw, text: B.t('Wahrscheinlichkeit, dass {b} besser abschneidet als {k}', { b: best.nm, k: ctl.nm }), size: lab, weight: 700, color: 'text', st: sE, ord: 1, ef: 'einblenden', dim: false, maxLines: 2 });
      y = t2.y + t2.h + 6;
      const erreicht = best.pBesser * 100 >= schw;
      const t3 = B.text({ id: 'ergs', x: rx, y, w: rw, text: (erreicht ? B.t('Die Entscheidungsschwelle von {s} ist erreicht.', { s: GS.fmt(schw) + GS.einheitSuffix('%') }) : B.t('Die Entscheidungsschwelle von {s} ist noch nicht erreicht.', { s: GS.fmt(schw) + GS.einheitSuffix('%') })), size: sm, color: erreicht ? 'posText' : 'muted', st: sE, ord: 2, ef: 'einblenden', dim: false, maxLines: 2 });
      y = t3.y + t3.h + 28;
      const t4 = B.text({ id: 'upz', x: rx, y, w: rw, text: B.t('Erwarteter Zuwachs {p}', { p: pzS(best.uplift, 1) }), size: lab, weight: 700, color: 'title', st: sE, ord: 3, ef: 'einblenden', dim: false, maxLines: 1 });
      y = t4.y + t4.h + 2;
      const t5 = B.text({ id: 'upt', x: rx, y, w: rw, text: B.t('relativ zu {k}, {i}-%-Intervall {a} bis {b}', { k: ctl.nm, i: iv, a: pzS(best.uLo, 1), b: pzS(best.uHi, 1) }), size: sm, color: 'muted', st: sE, ord: 3, ef: 'einblenden', dim: false, maxLines: 2 });
      y = t5.y + t5.h + 22;
      /* kleines Intervall-Diagramm */
      const ulo = Math.min(0, best.uLo), uhi = Math.max(0, best.uHi), pad = (uhi - ulo) * 0.12 || 0.05, us = GS.lin(ulo - pad, uhi + pad, rx + 8, rx + rw - 8), iy = y + 14 + sm * 1.3;
      B.line({ id: 'upa', role: 'achse', x1: rx, y1: iy, x2: rx + rw, y2: iy, stroke: 'line', sw: 2, st: sE, ord: 4, ef: 'einblenden', dim: false });
      B.line({ id: 'up0', x1: us(0), y1: iy - 12, x2: us(0), y2: iy + 20, stroke: 'text', sw: 2, st: sE, ord: 4, ef: 'einblenden', dim: false });
      B.rect({ id: 'upb', x: us(best.uLo), y: iy - 8, w: Math.max(2, us(best.uHi) - us(best.uLo)), h: 16, rx: 8, fill: GS.mix(best.color, T.c.bg, 0.45), st: sE, ord: 5, ef: 'wachsen', ori: 'mitte', wvon: 0.1, dim: false, tip: GS.tip(B.t('Relativer Zuwachs (Uplift)'), [B.t('Erwartet: {p}', { p: pzS(best.uplift, 1) }), B.t('{i}-%-Intervall: {a} bis {b}', { i: iv, a: pzS(best.uLo, 1), b: pzS(best.uHi, 1) })]) });
      B.circle({ id: 'upp', cx: us(best.uplift), cy: iy, r: 10, fill: best.color, stroke: 'bg', sw: 3, st: sE, ord: 6, ef: 'wachsen', wvon: 0, dim: false });
      [['upl', best.uLo], ['uph', best.uHi]].forEach(([id, u]) => { const tt = pzS(u, 1), tw = GS.textW(tt, sm, 700, T), x = GS.clamp(us(u), rx + tw / 2, rx + rw - tw / 2);
        B.text({ id, x, y: iy - 14, anchor: 'middle', vAnchor: 'bottom', text: tt, size: sm, weight: 700, color: 'text', st: sE, ord: 6, ef: 'einblenden', dim: false, maxLines: 1 }); });
      const kuT = B.t('kein Unterschied'), kw = GS.textW(kuT, sm, 400, T), ka = us(0) - rx < kw / 2 ? 'start' : rx + rw - us(0) < kw / 2 ? 'end' : 'middle';
      B.text({ id: 'up0t', x: ka === 'start' ? us(0) - 4 : ka === 'end' ? us(0) + 4 : us(0), y: iy + 26, anchor: ka, text: kuT, size: sm, color: 'muted', st: sE, ord: 6, ef: 'einblenden', dim: false });
      if (V.length > 2) {
        let yy = iy + 26 + sm * 1.8;
        V.slice(1).filter((v) => v !== best).forEach((v, i) => B.text({ id: 'weit:' + i, x: rx, y: yy + i * sm * 1.4, w: rw, text: B.t('{v} besser als {k}: {p}', { v: v.nm, k: ctl.nm, p: pz(v.pBesser, 0) }), size: sm, color: 'muted', st: sE, ord: 7, ef: 'einblenden', dim: false, maxLines: 1 }));
      }
    }
  });

  /* ================================================================ 192 Natürliche Häufigkeiten im Symbolfeld */
  GS.modul({
    key: 'haeufigkeiten', gruppe: 'verteilung', name: 'Wahrscheinlichkeit als natürliche Häufigkeiten (Symbolfeld)', symbol: 'gruppe',
    kurz: 'Ein Testergebnis in ganzen Menschen statt in Prozent: Aus Grundrate, Sensitivität und Spezifität sortieren sich zum Beispiel 1.000 Kreise in richtig positiv, falsch positiv, falsch negativ und richtig negativ. Der positive Vorhersagewert steht als Satz („9 von 98“), nach Gigerenzer und dem Harding-Zentrum für Risikokompetenz.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe (erste Zeile erkrankt, zweite nicht erkrankt)', typ: 'text' }, { k: 'positiv', label: 'Test positiv', typ: 'zahl' }, { k: 'negativ', label: 'Test negativ', typ: 'zahl' }] },
    felder: [{ k: 'grundrate', typ: 'zahl', label: 'Grundrate in %', std: 1, hilfe: 'Anteil der Betroffenen vor dem Test' }, { k: 'sens', typ: 'zahl', label: 'Sensitivität in %', std: 90, hilfe: 'Anteil der Betroffenen mit positivem Test' },
      { k: 'spez', typ: 'zahl', label: 'Spezifität in %', std: 91, hilfe: 'Anteil der Nicht-Betroffenen mit negativem Test' }, { k: 'basis', typ: 'zahl', label: 'Bezugsgröße (Anzahl Menschen)', std: 1000, hilfe: '20 bis 2.000; eine Tabelle mit beobachteten Zahlen ersetzt die drei Raten' },
      { k: 'merkmal', typ: 'text', label: 'Merkmal', std: 'erkrankt', hilfe: 'zum Beispiel erkrankt, betroffen, betrügerisch' }, { k: 'wer', typ: 'text', label: 'Bezeichnung der Gezählten', std: 'Menschen' }],
    plaene: [['std', 'Alle, Betroffene, Positive, sortiert, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Nur jeder elfte positive Befund bedeutet tatsächlich eine Erkrankung', untertitel: 'Früherkennungstest bei 1.000 Menschen ohne Beschwerden, Grundrate 1 %', quelle: 'Gesundheitsinformation, Beispieldaten',
      felder: { grundrate: 1, sens: 90, spez: 91, basis: 1000, merkmal: 'erkrankt', wer: 'Menschen' },
      daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'positiv', label: 'Test positiv', typ: 'zahl' }, { k: 'negativ', label: 'Test negativ', typ: 'zahl' }], zeilen: [] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), big = B.fs(GS.FS.zahl), plan = B.plan === 'std';
      let N = Math.round(B.fn('basis', 1000)); if (N > 2000 || N < 20) { B.warnung('Die Bezugsgröße wurde auf {n} begrenzt.', { n: GS.fmt(GS.clamp(N, 20, 2000)) }); N = GS.clamp(N, 20, 2000); }
      let gr = GS.clamp(B.fn('grundrate', 1), 0, 100) / 100, se = GS.clamp(B.fn('sens', 90), 0, 100) / 100, sp = GS.clamp(B.fn('spez', 91), 0, 100) / 100;
      const rows = B.zeilen().filter((r) => !D.fehlt(r.positiv) || !D.fehlt(r.negativ)), offen = rows.length >= 2 ? D.zellen(rows.slice(0, 2), ['positiv', 'negativ']) : 0;
      if (offen) B.warnung('In der Tabelle fehlt mindestens eine der vier Zahlen; es gelten Grundrate, Sensitivität und Spezifität.');
      else if (rows.length >= 2) {
        const nn = (v) => Math.max(0, GS.num(v)), a = nn(rows[0].positiv), b = nn(rows[0].negativ), c = nn(rows[1].positiv), d = nn(rows[1].negativ), tot = a + b + c + d;
        if (tot > 0 && a + b > 0 && c + d > 0) { gr = (a + b) / tot; se = a / (a + b); sp = d / (c + d); } else B.warnung('Die Tabelle enthält keine verwertbaren Zahlen; es gelten Grundrate, Sensitivität und Spezifität.');
      }
      const mk = String(B.f('merkmal', B.t('erkrankt'))), wer = String(B.f('wer', B.t('Menschen'))), Mk = mk.charAt(0).toUpperCase() + mk.slice(1);
      const krank = Math.round(N * gr), tp = Math.round(krank * se), fn = krank - tp, ges = N - krank, tn = Math.round(ges * sp), fp = ges - tn, pos = tp + fp, ppv = pos ? tp / pos : 0;
      if (plan) [B.t('Alle {n}', { n: GS.fmt(N) }), Mk, B.t('Test positiv'), B.t('Sortiert'), B.t('Vorhersagewert')].forEach((t, i) => B.schritt(i + 1, t));
      /* Raster: Zellen der Vierfeldertafel mit einheitlichem Abstand p */
      const headH = big * 1.15 + 22, rTop = box.y + headH, regionH = box.y + box.h - rTop;
      const zk = [[B.t('Test positiv'), GS.fmt(pos) + ' ' + wer], [B.t('Test negativ'), GS.fmt(fn + tn) + ' ' + wer]], nicht = B.t('Nicht {m}', { m: mk });
      const rhW = GS.max(zk.map((z) => Math.max(GS.textW(z[0], lab, 700, T), GS.textW(z[1], sm, 400, T)))) + 36;
      const colH = lab * 1.3 + sm * 1.3 + 14, cl = sm * 1.45, gapC = 44, gapR = 26;
      const zl = { tp: B.t('richtig positiv: {n}', { n: GS.fmt(tp) }), fn: B.t('falsch negativ: {n}', { n: GS.fmt(fn) }), fp: B.t('falsch positiv: {n}', { n: GS.fmt(fp) }), tn: B.t('richtig negativ: {n}', { n: GS.fmt(tn) }) };
      const lw1 = Math.max(GS.textW(zl.tp, sm, 700, T), GS.textW(zl.fn, sm, 700, T), GS.textW(Mk, lab, 700, T), GS.textW(GS.fmt(krank) + ' ' + wer, sm, 400, T)) + 8;
      const lw2 = Math.max(GS.textW(zl.fp, sm, 700, T), GS.textW(zl.tn, sm, 700, T), GS.textW(nicht, lab, 700, T)) + 8;
      const availW = box.w - rhW, availH = regionH - colH - 2 * cl - gapR;
      let L = null;
      for (let p = 34; p >= 6 && !L; p -= 0.5) {
        let bestL = null;
        for (let C1 = 1; C1 <= 80; C1++) {
          const w1 = Math.max(C1 * p, lw1), C2 = Math.floor((availW - w1 - gapC) / p); if (C2 < 1) break; if (C2 * p < lw2) continue;
          const r1 = Math.max(1, Math.ceil(tp / C1), Math.ceil(fp / C2)), r2 = Math.max(1, Math.ceil(fn / C1), Math.ceil(tn / C2)), h = (r1 + r2) * p;
          if (h <= availH && (!bestL || h < bestL.h || (h === bestL.h && C1 < bestL.C1))) bestL = { p, C1, C2, r1, r2, w1, h };
        }
        L = bestL;
      }
      if (!L) return B.warnung('Zu wenig Platz für das Symbolfeld: Bezugsgröße verkleinern.');
      const p = L.p, rr = p * 0.36, ringW = Math.max(2.5, p * 0.11);
      const cx1 = box.x + rhW, cx2 = cx1 + L.w1 + gapC, ry1 = rTop + colH + cl, ry2 = ry1 + L.r1 * p + gapR + cl;
      const slot = (x0, y0, C, j) => [x0 + (j % C) * p + p / 2, y0 + Math.floor(j / C) * p + p / 2];
      /* Ausgangsfeld: alle gemischt, Betroffene zufällig verteilt (fester Startwert) */
      const cols0 = GS.clamp(Math.ceil(Math.sqrt(N * 2.2)), Math.ceil(N / Math.max(1, Math.floor(regionH / p))), Math.floor(availW / p)), f0x = box.x + Math.max(0, (box.w - cols0 * p) / 2), f0y = rTop + 4;
      const rnd = GS.rng(9173 + N), kat = GS.range(N).map((i) => (i < tp ? 'tp' : i < krank ? 'fn' : i < krank + fp ? 'fp' : 'tn'));
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = kat[i]; kat[i] = kat[j]; kat[j] = t; }
      const neutral = GS.mix(T.c.muted, T.c.bg, 0.62), krankF = T.c.primary, ringF = T.c.text, zaehl = { tp: 0, fn: 0, fp: 0, tn: 0 };
      const ziel = { tp: [cx1, ry1, L.C1], fn: [cx1, ry2, L.C1], fp: [cx2, ry1, L.C2], tn: [cx2, ry2, L.C2] };
      const KT = { tp: [B.t('{M}, Test positiv', { M: Mk }), B.t('richtig positiv')], fn: [B.t('{M}, Test negativ', { M: Mk }), B.t('falsch negativ: übersehen')], fp: [B.t('Nicht {m}, Test positiv', { m: mk }), B.t('falsch positiv: Fehlalarm')], tn: [B.t('Nicht {m}, Test negativ', { m: mk }), B.t('richtig negativ')] };
      kat.forEach((k, i) => {
        const z = ziel[k], q = slot(z[0], z[1], z[2], zaehl[k]++), q0 = [f0x + (i % cols0) * p + p / 2, f0y + Math.floor(i / cols0) * p + p / 2];
        const istK = k === 'tp' || k === 'fn', istP = k === 'tp' || k === 'fp', tip = GS.tip(KT[k][0], [KT[k][1]]);
        if (plan) {
          const zv = { 4: { cx: q[0], cy: q[1] } }; if (istK) zv[2] = { fill: krankF }; if (istP) zv[3] = { sw: ringW };
          B.circle({ id: 'p:' + i, cx: q0[0], cy: q0[1], r: rr, fill: neutral, stroke: ringF, sw: 0, st: 1, ord: 0, dl: 0.9 * (i % cols0) / cols0 + 0.25 * Math.floor(i / cols0) / Math.ceil(N / cols0), ef: 'wachsen', wvon: 0, zv, zvdl: 0.45 * rnd(), grp: k, tip });
        } else B.circle({ id: 'p:' + i, cx: q[0], cy: q[1], r: rr, fill: istK ? krankF : neutral, stroke: ringF, sw: istP ? ringW : 0, st: 0, grp: k, tip });
      });
      /* Kopf und Zeilen der Tafel */
      const s4 = plan ? 4 : 0, s5 = plan ? 5 : 0;
      [[Mk, GS.fmt(krank) + ' ' + wer, cx1], [nicht, GS.fmt(ges) + ' ' + wer, cx2]].forEach((h, c) => {
        B.text({ id: 'sk:' + c, x: h[2], y: rTop, text: h[0], size: lab, weight: 700, color: 'text', st: s4, ord: 1, dl: 0.7, ef: 'einblenden', dim: false });
        B.text({ id: 'sks:' + c, x: h[2], y: rTop + lab * 1.3, text: h[1], size: sm, color: 'muted', st: s4, ord: 1, dl: 0.7, ef: 'einblenden', dim: false });
      });
      zk.forEach((z, r) => { const yy = r ? ry2 - cl : ry1 - cl;
        B.text({ id: 'zk:' + r, x: box.x, y: yy, text: z[0], size: lab, weight: 700, color: 'text', st: s4, ord: 1, dl: 0.7, ef: 'einblenden', dim: false });
        B.text({ id: 'zks:' + r, x: box.x, y: yy + lab * 1.3, text: z[1], size: sm, color: 'muted', st: s4, ord: 1, dl: 0.7, ef: 'einblenden', dim: false }); });
      [['tp', cx1, ry1, 'text'], ['fn', cx1, ry2, 'negText'], ['fp', cx2, ry1, 'negText'], ['tn', cx2, ry2, 'text']].forEach(([k, x, yy, c]) => B.text({ id: 'zl:' + k, x, y: yy - cl, text: zl[k], size: sm, weight: 700, color: c, st: s4, ord: 2, dl: 0.9, ef: 'einblenden', dim: false, tip: GS.tip(KT[k][0], [KT[k][1]]) }));
      /* Rahmen um die positiv Getesteten */
      const fw = cx2 + L.C2 * p - box.x + 24;
      B.rect({ id: 'rahmen', x: box.x - 14, y: ry1 - cl - 10, w: Math.min(box.w + 28, fw), h: L.r1 * p + cl + 18, rx: 6, fill: null, stroke: 'accent', sw: 3, st: s5, ord: 0, ef: 'zeichnen', dim: false });
      /* Erzählung je Schritt und Aussage */
      if (plan) {
        const ez = [B.t('{n} {w} werden getestet', { n: GS.fmt(N), w: wer }), B.t('{a} von {n} sind {m} (Grundrate {p})', { a: GS.fmt(krank), n: GS.fmt(N), m: mk, p: pz(gr) }), B.t('{p} testen positiv: {tp} der {k} Betroffenen und {fp} der {g} Übrigen', { p: GS.fmt(pos), tp: GS.fmt(tp), k: GS.fmt(krank), fp: GS.fmt(fp), g: GS.fmt(ges) }), B.t('Nach Testergebnis und tatsächlichem Zustand sortiert')];
        ez.forEach((t, i) => B.text({ id: 'ez:' + i, x: box.x, y: box.y + (headH - 22 - lab * 1.3) / 2, w: box.w * 0.62, text: t, size: lab, weight: 700, color: 'title', st: i + 1, aus: i + 2, ord: 0, ef: 'einblenden', dl: i ? 0.2 : 0, maxLines: 1 }));
        const kx = box.x + box.w * 0.66, ky = box.y + (headH - 22) / 2 - sm * 0.7;
        B.circle({ id: 'key1', cx: kx + rr, cy: ky, r: rr, fill: krankF, st: 2, aus: 4, ef: 'wachsen', wvon: 0, dl: 0.3 });
        B.text({ id: 'key1t', x: kx + 2 * rr + 12, y: ky, vAnchor: 'middle', text: B.t('gefüllt: {m}', { m: mk }), size: sm, color: 'muted', st: 2, aus: 4, ef: 'einblenden', dl: 0.3 });
        B.circle({ id: 'key2', cx: kx + rr, cy: ky + sm * 1.6, r: rr, fill: neutral, stroke: ringF, sw: ringW, st: 3, aus: 4, ef: 'wachsen', wvon: 0, dl: 0.3 });
        B.text({ id: 'key2t', x: kx + 2 * rr + 12, y: ky + sm * 1.6, vAnchor: 'middle', text: B.t('mit Ring: Test positiv'), size: sm, color: 'muted', st: 3, aus: 4, ef: 'einblenden', dl: 0.3 });
      }
      const t1 = B.text({ id: 'ppvz', x: box.x, y: box.y, text: B.t('{a} von {b}', { a: GS.fmt(tp), b: GS.fmt(pos) }), size: big, weight: 700, color: 'title', st: s5, ord: 1, ef: 'einblenden', dim: false, maxLines: 1 });
      const tx = box.x + t1.w + 24, tw = box.w - t1.w - 24;
      B.text({ id: 'ppvt', x: tx, y: box.y + big * 0.08, w: tw, text: B.t('{w} mit positivem Test sind tatsächlich {m} (positiver Vorhersagewert {p})', { w: wer, m: mk, p: pz(ppv) }), size: lab, weight: 700, color: 'text', st: s5, ord: 2, ef: 'einblenden', dim: false, maxLines: 1 });
      B.text({ id: 'ppvs', x: tx, y: box.y + big * 0.08 + lab * 1.35, w: tw, text: B.tn(fp, 'Der Test erkennt {s} der Betroffenen, doch bei {g} Nicht-Betroffenen gibt es auch {n} Fehlalarm.', 'Der Test erkennt {s} der Betroffenen, doch bei {g} Nicht-Betroffenen gibt es auch {n} Fehlalarme.', { s: pz(se), g: GS.fmt(ges) }) + ' ' + B.tn(fn, 'Übersehen werden 1 von {k}.', 'Übersehen werden {n} von {k}.', { k: GS.fmt(krank) }), size: sm, color: 'muted', st: s5, ord: 3, ef: 'einblenden', dim: false, maxLines: 1, tip: GS.tip(B.t('Kennzahlen'), [B.t('Positiver Vorhersagewert: {p}', { p: pz(ppv, 1) }), B.t('Negativer Vorhersagewert: {p}', { p: pz(tn + fn ? tn / (tn + fn) : 0, 1) }), B.t('Grundrate {g}, Sensitivität {s}, Spezifität {p}', { g: pz(gr, 1), s: pz(se, 1), p: pz(sp, 1) })]) });
    }
  });

  /* ================================================================ 193 Ähnlichkeitskarte (Multidimensionale Skalierung) */
  GS.modul({
    key: 'aehnlichkeit', gruppe: 'verteilung', name: 'Ähnlichkeitskarte (Multidimensionale Skalierung)', symbol: 'netz',
    kurz: 'Objekte mit vielen Merkmalen auf einer Karte: Je näher zwei Punkte, desto ähnlicher sind sie. Merkmale werden standardisiert, die Lage entsteht durch klassische multidimensionale Skalierung; Gruppen aus der Spalte Gruppe oder per k-Means, je Gruppe eine Hülle und das prägende Merkmal. Statt Merkmalen geht auch eine Abstandsmatrix.',
    daten: { spalten: [{ k: 'objekt', label: 'Objekt', typ: 'text' }, { k: 'gruppe', label: 'Gruppe (optional)', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'eingabe', typ: 'auswahl', label: 'Zahlenspalten sind', std: 'auto', opt: [['auto', 'automatisch erkennen'], ['merkmale', 'Merkmale je Objekt'], ['abstaende', 'Abstände (Spalten tragen die Namen der Objekte)']] },
      { k: 'gruppen', typ: 'zahl', label: 'Anzahl Gruppen (ohne Spalte Gruppe)', std: 3, hilfe: '1 = keine Gruppen' }, { k: 'standard', typ: 'bool', label: 'Merkmale standardisieren', std: true }, { k: 'paar', typ: 'bool', label: 'Ähnlichstes Paar markieren', std: true }],
    plaene: [['std', 'Karte, Gruppen, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Fonds bilden drei klar getrennte Familien: Aktien, Mischfonds und Zinsanlagen', untertitel: 'Zwölf Fonds nach Rendite, Schwankung, Kosten, Aktienquote und Nachhaltigkeit', quelle: 'Fondsdaten 2026, Beispieldaten',
      felder: { gruppen: 3 },
      daten: { spalten: [{ k: 'objekt', label: 'Fonds', typ: 'text' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'a', label: 'Rendite', typ: 'zahl' }, { k: 'b', label: 'Schwankung', typ: 'zahl' }, { k: 'c', label: 'Kosten', typ: 'zahl' }, { k: 'd', label: 'Aktienquote', typ: 'zahl' }, { k: 'e', label: 'Nachhaltigkeit', typ: 'zahl' }],
        zeilen: [['Aktien Welt', 'Aktien', 8.9, 15.2, 0.25, 98, 55], ['Aktien Europa', 'Aktien', 7.1, 16.8, 0.3, 97, 62], ['Technologie', 'Aktien', 13.5, 24.1, 0.45, 99, 41], ['Schwellenländer', 'Aktien', 4.2, 19.5, 0.55, 96, 38], ['Nebenwerte', 'Aktien', 6, 21, 0.6, 98, 50],
          ['Mischfonds offensiv', 'Mischfonds', 5.8, 10.9, 1.1, 65, 58], ['Mischfonds ausgewogen', 'Mischfonds', 4.1, 7.8, 1.2, 45, 61], ['Mischfonds defensiv', 'Mischfonds', 2.6, 5.1, 1.05, 25, 64],
          ['Staatsanleihen', 'Zinsanlagen', 0.4, 4.6, 0.15, 0, 70], ['Firmenanleihen', 'Zinsanlagen', 1.8, 5.9, 0.35, 0, 66], ['Geldmarkt', 'Zinsanlagen', 1.9, 0.6, 0.1, 0, 72], ['Pfandbriefe', 'Zinsanlagen', 1.2, 3.9, 0.2, 0, 68]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), big = B.fs(GS.FS.zahl), plan = B.plan === 'std';
      const rows = B.zeilen().filter((r) => !leer(r.objekt)), R = D.reihen(B), n = rows.length;
      if (n < 3 || !R.length) return B.warnung('Mindestens drei Objekte und eine Zahlenspalte nötig.');
      const namen = rows.map((r) => String(r.objekt)), Xr = rows.map((r) => R.map((s) => (D.fehlt(r[s.k]) ? NaN : GS.num(r[s.k]))));
      /* fehlende Werte: bei Merkmalen das Spaltenmittel; bei Abständen der Wert der Gegenrichtung (halb ausgefüllte Matrix), sonst der mittlere Abstand */
      const mitte = R.map((s, c) => { const v = Xr.map((x) => x[c]).filter((q) => !isNaN(q)); return v.length ? M.mittel(v) : 0; });
      const fehlt = Xr.some((x) => x.some((q) => isNaN(q)));
      const art = B.f('eingabe', 'auto'), istMatrix = art === 'abstaende' || (art === 'auto' && R.length === n && R.every((s) => namen.includes(String(s.label))) && Xr.every((x, i) => !(Math.abs(x[R.findIndex((s) => String(s.label) === namen[i])]) >= 1e-9)));
      let Dm, Z = null;
      if (istMatrix) {
        const idx = namen.map((nm, i) => { const c = R.findIndex((s) => String(s.label) === nm); return c >= 0 ? c : i; });
        const paar = (i, j) => { const w = [Xr[i][idx[j]], Xr[j][idx[i]]].filter((q) => isFinite(q)); return i === j ? 0 : w.length ? Math.max(0, M.mittel(w)) : null; };
        Dm = namen.map((_, i) => namen.map((__, j) => paar(i, j)));
        const da = [].concat(...Dm.map((x, i) => x.filter((q, j) => i !== j && q != null))), offen = [].concat(...Dm).filter((q) => q == null).length / 2;
        if (offen) { const m = M.mittel(da); Dm = Dm.map((x) => x.map((q) => (q == null ? m : q))); B.warnung('Fehlende Abstände wurden durch den mittleren Abstand ersetzt.'); }
      } else {
        if (fehlt) { Xr.forEach((x) => x.forEach((q, c) => { if (isNaN(q)) x[c] = mitte[c]; })); B.warnung('Fehlende Werte wurden durch das Mittel der Spalte ersetzt.'); }
        const std = B.fb('standard', true);
        const mu = R.map((s, c) => M.mittel(Xr.map((x) => x[c]))), sd = R.map((s, c) => M.sd(Xr.map((x) => x[c])) || 1);
        Z = Xr.map((x) => x.map((v, c) => (std ? (v - mu[c]) / sd[c] : v - mu[c])));
        Dm = Z.map((a) => Z.map((b) => Math.sqrt(GS.sum(a.map((v, c) => (v - b[c]) * (v - b[c]))))));
      }
      /* Klassische Skalierung: doppelt zentrierte quadrierte Abstände, zwei größte Eigenvektoren */
      const D2 = Dm.map((r) => r.map((d) => d * d)), rm = D2.map((r) => M.mittel(r)), gm = M.mittel(rm);
      const Bm = D2.map((r, i) => r.map((d, j) => -0.5 * (d - rm[i] - rm[j] + gm)));
      if (GS.sum(Bm.map((r, i) => r[i])) < 1e-12) return B.warnung('Die Objekte unterscheiden sich in keinem Merkmal; eine Karte ist nicht möglich.');
      const E = M.eigen2(Bm), spur = GS.sum(Bm.map((r, i) => r[i])) || 1;
      const anteil = GS.clamp((Math.max(0, E[0].lam) + Math.max(0, E[1].lam)) / spur, 0, 1);
      let P = rows.map((r, i) => [E[0].v[i] * Math.sqrt(Math.max(0, E[0].lam)), E[1].v[i] * Math.sqrt(Math.max(0, E[1].lam))]);
      /* stabile Ausrichtung: größte Ausdehnung waagerecht, Vorzeichen so, dass das erste Objekt links oben liegt */
      if (P[0][0] > 0) P = P.map((q) => [-q[0], q[1]]); if (P[0][1] < 0) P = P.map((q) => [q[0], -q[1]]);
      /* Gruppen */
      const gSpalte = rows.map((r) => String(r.gruppe == null ? '' : r.gruppe).trim()), mitSpalte = gSpalte.some(Boolean);
      let gi, gNamen;
      if (mitSpalte) { const ohne = B.t('Ohne Gruppe'); gNamen = []; gSpalte.forEach((x) => { const k = x || ohne; if (!gNamen.includes(k)) gNamen.push(k); }); gi = gSpalte.map((x) => gNamen.indexOf(x || ohne)); }
      else {
        const k = GS.clamp(Math.round(B.fn('gruppen', 3)), 1, Math.min(8, n - 1));
        gi = k > 1 ? M.kmeans(Z || P, k) : rows.map(() => 0);
        /* Gruppen nach Lage von links nach rechts nummerieren */
        const ks = Array.from(new Set(gi)).map((q) => ({ q, x: M.mittel(P.filter((_, i) => gi[i] === q).map((p) => p[0])) })).sort((a, b) => a.x - b.x), um = {}; ks.forEach((o, i) => { um[o.q] = i; }); gi = gi.map((q) => um[q]);
        gNamen = ks.map((o, i) => {
          if (k <= 1) return '';
          if (!Z) return B.t('Gruppe {n}', { n: i + 1 });
          const mitg = R.map((s, c) => M.mittel(Z.filter((_, j) => gi[j] === i).map((z) => z[c]))), c = mitg.reduce((bi, v, ci) => (Math.abs(v) > Math.abs(mitg[bi]) ? ci : bi), 0);
          return mitg[c] >= 0 ? B.t('{m} hoch', { m: kleinEn(R[c].label) }) : B.t('{m} niedrig', { m: kleinEn(R[c].label) });
        });
      }
      const nG = gNamen.length, mitG = nG > 1;
      if (plan) { B.schritt(1, B.t('Objekte nach Ähnlichkeit')); if (mitG) B.schritt(2, B.t('Gruppen')); B.schritt(mitG ? 3 : 2, B.t('Aussage')); }
      const sG = plan ? 2 : 0, sA = plan ? (mitG ? 3 : 2) : 0;
      /* Fläche, Seitenverhältnis 1:1 */
      const r00 = n > 30 ? 8 : 11, hp = r00 + 20, headH = big * 1.15 + 18, pTop = box.y + headH + lab * 1.4 + hp + 14, pBot = box.y + box.h - sm * 1.8 - hp - 6, mxL = 130 + hp, mxR = 130 + hp, pL = box.x + mxL, pR = box.x + box.w - mxR;
      const xsA = P.map((q) => q[0]), ysA = P.map((q) => q[1]), xl = GS.min(xsA), xh = GS.max(xsA), yl = GS.min(ysA), yh = GS.max(ysA);
      const sc = Math.min((pR - pL) / ((xh - xl) || 1), (pBot - pTop) / ((yh - yl) || 1)), cxm = (pL + pR) / 2, cym = (pTop + pBot) / 2;
      const Q = P.map((q) => [cxm + (q[0] - (xl + xh) / 2) * sc, cym - (q[1] - (yl + yh) / 2) * sc]);
      const r0 = r00, neutral = T.c.muted, farbe = (i) => (mitG ? B.ser(gi[i]) : T.c.primary);
      /* Hüllen zuerst (liegen unter den Punkten) */
      const gl = [];
      if (mitG) GS.range(nG).forEach((q) => {
        const pts = Q.filter((_, i) => gi[i] === q); if (!pts.length) return;
        const h = M.weicheHuelle(pts, hp), col = B.ser(q), top = h.reduce((a, b) => (b[1] < a[1] ? b : a)), mxp = M.mittel(pts.map((p) => p[0]));
        B.poly({ id: 'hu:' + q, pts: h, fill: GS.mix(col, T.c.bg, 0.82), stroke: null, st: sG, ord: q, ef: 'einblenden', grp: 'g' + q, kat: gNamen[q], tip: GS.tip(gNamen[q], namen.filter((_, i) => gi[i] === q)) });
        gl.push({ q, x: mxp, y: top[1], col });
      });
      /* Punkte entfalten sich aus der Mitte */
      const belegt = Q.map((q) => ({ x: q[0] - r0 - 2, y: q[1] - r0 - 2, w: 2 * r0 + 4, h: 2 * r0 + 4 })), bereich = { x: box.x, y: box.y + headH, w: box.w, h: box.y + box.h - sm * 1.8 - box.y - headH };
      const dmax = GS.max(Q.map((q) => Math.hypot(q[0] - cxm, q[1] - cym))) || 1;
      rows.forEach((r, i) => {
        const q = Q[i], dd = Math.hypot(q[0] - cxm, q[1] - cym) / dmax, tip = GS.tip(namen[i], (mitG ? [B.t('Gruppe: {g}', { g: gNamen[gi[i]] })] : []).concat(Z ? R.map((s, c) => s.label + ': ' + GS.fmt(Xr[i][c])) : []));
        const base = { id: 'pt:' + i, r: r0, stroke: 'bg', sw: 3, grp: mitG ? 'g' + gi[i] : undefined, kat: namen[i], tip, bind: D.cellBind(r, B, 'objekt') };
        if (plan) B.circle(Object.assign(base, { cx: cxm, cy: cym, fill: neutral, st: 1, ord: 0, ef: 'wachsen', wvon: 0, dl: 0.05 * dd, zv: Object.assign({ 1: { cx: q[0], cy: q[1] } }, mitG ? { [sG]: { fill: farbe(i) } } : {}), zvdl: 0.35 * dd }));
        else B.circle(Object.assign(base, { cx: q[0], cy: q[1], fill: mitG ? farbe(i) : neutral, st: 0 }));
      });
      /* Gruppenbeschriftung über der Hülle, dann Punktbeschriftungen */
      gl.forEach((o) => {
        const tt = mitSpalte ? gNamen[o.q] : B.t('Gruppe {n}: {g}', { n: o.q + 1, g: gNamen[o.q] }), tw = GS.textW(tt, lab, 700, T) + 6, th = lab * 1.3;
        const k = S.platziere(belegt, [{ x: o.x - tw / 2, y: o.y - th - 6, w: tw, h: th }, { x: o.x - tw / 2, y: o.y - th - 6 - th, w: tw, h: th }, { x: o.x - tw / 2, y: o.y + 4, w: tw, h: th }].map((b) => Object.assign(b, { x: GS.clamp(b.x, box.x, box.x + box.w - tw) })), bereich);
        B.text({ id: 'gl:' + o.q, x: k.x, y: k.y, text: tt, size: lab, weight: 700, color: GS.textFarbe(o.col, T), st: sG, ord: nG + o.q, dl: 0.3, ef: 'einblenden', grp: 'g' + o.q, dim: false });
      });
      rows.forEach((r, i) => {
        const q = Q[i], tw = GS.textW(namen[i], sm, 400, T) + 4, th = sm * 1.3, k = S.platziere(belegt, S.umMarke(q[0], q[1], r0, tw, th, ['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu']), bereich);
        B.text({ id: 'pl:' + i, x: k.x, y: k.y, text: namen[i], size: sm, color: 'text', st: plan ? 1 : 0, ord: 1, dl: plan ? 0.9 : 0, ef: 'einblenden', grp: mitG ? 'g' + gi[i] : undefined, kat: namen[i], dim: false });
      });
      /* Aussage: erklärter Anteil, ähnlichstes Paar, eigenständigstes Objekt */
      let pa = [0, 1]; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Dm[i][j] < Dm[pa[0]][pa[1]]) pa = [i, j];
      const md = Dm.map((r) => GS.sum(r) / (n - 1)), aus = md.reduce((bi, v, i) => (v > md[bi] ? i : bi), 0);
      if (B.fb('paar', true)) B.line({ id: 'paar', x1: Q[pa[0]][0], y1: Q[pa[0]][1], x2: Q[pa[1]][0], y2: Q[pa[1]][1], stroke: 'accent', sw: 4, cap: 'round', st: sA, ord: 0, ef: 'zeichnen', dim: false, tip: GS.tip(B.t('Ähnlichstes Paar'), [B.t('{a} und {b}', { a: namen[pa[0]], b: namen[pa[1]] })]) });
      const objSp = B.spalten().find((s) => s.k === 'objekt'), objL = objSp && objSp.label && !/^Objekt/.test(objSp.label) ? String(objSp.label) : '', objWort = GS.inhalt === 'de' ? (objL && objL.length <= 24 && !/\s/.test(objL) && /[ns]$/.test(objL) ? objL : 'Objekten') : (objL && objL.length <= 24 && /s$/.test(objL) ? kleinEn(objL) : B.t('Objekten')); /* Deutsch: nur Wörter, deren Dativ Plural auf n oder s endet; Englisch: Mehrzahl auf s */
      const t1 = B.text({ id: 'antz', x: box.x, y: box.y, text: pz(anteil, 0), size: big, weight: 700, color: 'title', st: sA, ord: 1, ef: 'zaehlen', zahl: { wert: Math.round(anteil * 100), dec: 0, suffix: GS.einheitSuffix('%') }, dim: false, maxLines: 1 });
      const tx = box.x + t1.w + 24, tw = box.w - t1.w - 24;
      B.text({ id: 'antt', x: tx, y: box.y + big * 0.08, w: tw, text: B.t('der Unterschiede zwischen den {n} {o} bildet die Karte in zwei Richtungen ab (erklärte Varianz)', { n: GS.fmt(n), o: objWort }), size: lab, weight: 700, color: 'text', st: sA, ord: 2, ef: 'einblenden', dim: false, maxLines: 1 });
      B.text({ id: 'ants', x: tx, y: box.y + big * 0.08 + lab * 1.35, w: tw, text: B.t('Am ähnlichsten: {a} und {b}. Am eigenständigsten: {c}.', { a: namen[pa[0]], b: namen[pa[1]], c: namen[aus] }), size: sm, color: 'muted', st: sA, ord: 3, ef: 'einblenden', dim: false, maxLines: 1 });
      B.text({ id: 'hinweis', x: box.x + box.w, y: box.y + box.h - sm * 1.25, anchor: 'end', text: B.t('Nah beieinander heißt ähnlich. Die Achsen der Karte haben keine eigene Bedeutung.'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      if (anteil < 0.5) B.warnung('Die Karte gibt nur {p} der Unterschiede wieder; Abstände sind mit Vorsicht zu lesen.', { p: pz(anteil, 0) });
    }
  });

  /* ================================================================ 194 Streuung mit Randverteilungen */
  const randBeispiel = (() => {
    const rnd = GS.rng(2026), z = [];
    for (let i = 0; i < 130; i++) {
      const online = rnd() < 0.5, alter = Math.round(GS.clamp((online ? 36 : 52) + M.normal(rnd) * (online ? 9 : 11), 20, 78));
      const rate = Math.round(GS.clamp(20 + alter * 3.4 + (online ? 25 : 0) + M.normal(rnd) * 48, 25, 420) / 5) * 5;
      z.push([online ? 'Online' : 'Filiale', alter, rate]);
    }
    return z;
  })();
  GS.modul({
    key: 'randverteilung', gruppe: 'verteilung', name: 'Streuung mit Randverteilungen', symbol: 'daten',
    kurz: 'Zwei Merkmale als Punktwolke, an den Rändern die Verteilung jedes Merkmals als Histogramm oder Kerndichte, auf Wunsch je Gruppe. Dazu Korrelation r und Medianlinien. Anders als die Streuung mit Quadranten und die Regression zeigt sie, wie sich beide Merkmale einzeln verteilen.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe (optional)', typ: 'text' }, { k: 'x', label: 'Merkmal waagerecht', typ: 'zahl' }, { k: 'y', label: 'Merkmal senkrecht', typ: 'zahl' }], pflicht: ['x', 'y'] },
    felder: [{ k: 'xTitel', typ: 'text', label: 'Merkmal waagerecht (Name)', std: '' }, { k: 'xEinheit', typ: 'text', label: 'Einheit waagerecht', std: '' }, { k: 'yTitel', typ: 'text', label: 'Merkmal senkrecht (Name)', std: '' }, { k: 'yEinheit', typ: 'text', label: 'Einheit senkrecht', std: '' },
      { k: 'rand', typ: 'auswahl', label: 'Ränder', std: 'auto', opt: [['auto', 'automatisch (Dichte bei Gruppen)'], ['histogramm', 'Histogramm'], ['dichte', 'Kerndichte']] }, { k: 'median', typ: 'bool', label: 'Medianlinien zeigen', std: true }],
    plaene: [['std', 'Ränder, Punkte, Mitte und Zusammenhang'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ältere Kunden sparen mehr, Online-Kunden sind jünger und sparen bei gleichem Alter etwas mehr', untertitel: 'Kundinnen und Kunden mit Sparplan nach Alter und monatlicher Sparrate', quelle: 'Sparplanbestand, Stichprobe, Beispieldaten',
      felder: { xTitel: 'Alter', xEinheit: 'Jahre', yTitel: 'Sparrate', yEinheit: 'Euro' },
      daten: { spalten: [{ k: 'gruppe', label: 'Kanal', typ: 'text' }, { k: 'x', label: 'Alter', typ: 'zahl' }, { k: 'y', label: 'Sparrate', typ: 'zahl' }], zeilen: randBeispiel }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), big = B.fs(GS.FS.zahl), plan = B.plan === 'std';
      const rows = B.zeilen(), n = rows.length; if (n < 3) return B.warnung('Mindestens drei Fälle mit beiden Merkmalen nötig.');
      const X = rows.map((r) => GS.num(r.x)), Y = rows.map((r) => GS.num(r.y)), gs = rows.map((r) => String(r.gruppe == null ? '' : r.gruppe).trim());
      const gNamen = []; gs.forEach((q) => { if (q && !gNamen.includes(q)) gNamen.push(q); }); const mitG = gNamen.length > 1;
      const gIdx = gs.map((q) => Math.max(0, gNamen.indexOf(q))), farbe = (j) => (mitG ? B.ser(j) : T.c.primary);
      if (mitG) B.legende(gNamen.map((nm, j) => ({ name: nm, color: B.ser(j), grp: 'g' + j, marker: ['kreis', undefined, 'ring', 'rahmen'][j % 4], tip: GS.tip(nm, [B.tn(gIdx.filter((q) => q === j).length, '{n} Fall', '{n} Fälle'), 'r = ' + GS.fmt(M.pearson(X.filter((_, i) => gIdx[i] === j), Y.filter((_, i) => gIdx[i] === j)), 2)]) })));
      const box = B.box, xT = B.f('xTitel', '') || B.t('Waagerecht'), yT = B.f('yTitel', '') || B.t('Senkrecht'), xE = B.f('xEinheit', ''), yE = B.f('yEinheit', '');
      const art = B.f('rand', 'auto'), dichte = art === 'dichte' || (art === 'auto' && mitG), mitMed = B.fb('median', true);
      if (plan) [B.t('Verteilung je Merkmal'), B.t('Einzelne Fälle'), B.t('Mitte und Zusammenhang')].forEach((t, i) => B.schritt(i + 1, t));
      const s1 = plan ? 1 : 0, s2 = plan ? 2 : 0, s3 = plan ? 3 : 0;
      const r = M.pearson(X, Y), mX = M.median(X), mY = M.median(Y), decX = GS.decFor(X), decY = GS.decFor(Y);
      /* Geometrie: Kopf (Aussage), Rand oben, Streuung, Rand rechts */
      const headH = big * 1.15 + 16, mH = Math.min(110, box.h * 0.16), mW = Math.min(150, box.w * 0.1);
      const sub = { x: box.x, y: box.y + headH + mH + 12, w: box.w - mW - 16, h: box.h - headH - mH - 12 };
      const pad = (a) => { const lo = GS.min(a), hi = GS.max(a), p = hi > lo ? (hi - lo) * 0.05 : Math.max(1, Math.abs(hi) * 0.1); return GS.nice(lo - p, hi + p, 10); };
      const [xl, xh] = pad(X), [yl, yh] = pad(Y), fE = (e) => (e ? ' (' + e + ')' : '');
      const Zr = xyRahmen(B, xl, xh, yl, yh, { box: sub, xTitel: xT + fE(xE), rechts: 4, oben: 0 });
      GS.achsTitel(B, yT + fE(yE), sub.x, box.y + headH - 2, { id: 'ytitel2' });
      /* Rand oben (x) und rechts (y) */
      const tY = sub.y - 8, tTop = tY - mH, rX = Zr.x1 + 14, rR = rX + mW;
      B.line({ id: 'rlo', role: 'achse', x1: Zr.x0, y1: tY, x2: Zr.x1, y2: tY, stroke: 'line', sw: 1.5, st: 0, dim: false, ef: 'einblenden' });
      B.line({ id: 'rlr', role: 'achse', x1: rX, y1: Zr.top, x2: rX, y2: Zr.bot, stroke: 'line', sw: 1.5, st: 0, dim: false, ef: 'einblenden' });
      const gruppen = mitG ? gNamen.map((_, j) => j) : [0];
      if (dichte) {
        const NG = 90, gxv = GS.range(NG + 1).map((i) => xl + (xh - xl) * i / NG), gyv = GS.range(NG + 1).map((i) => yl + (yh - yl) * i / NG);
        const KX = gruppen.map((j) => { const v = X.filter((_, i) => !mitG || gIdx[i] === j); return M.kde(v, gxv).map((d) => d * v.length / n); }), KY = gruppen.map((j) => { const v = Y.filter((_, i) => !mitG || gIdx[i] === j); return M.kde(v, gyv).map((d) => d * v.length / n); });
        const fx = GS.max(KX.map((k) => GS.max(k))) || 1, fy = GS.max(KY.map((k) => GS.max(k))) || 1, kont = [];
        gruppen.forEach((j) => {
          const col = farbe(j), fill = GS.mix(col, T.c.bg, mitG ? 0.8 : 0.65), base = { st: s1, ord: j, grp: mitG ? 'g' + j : undefined, dim: mitG ? undefined : false };
          const sx = [['M', Zr.x0, tY]].concat(gxv.map((x, i) => ['L', Zr.xsk(x), tY - KX[j][i] / fx * (mH - 6)])).concat([['L', Zr.x1, tY], ['Z']]);
          const sy = [['M', rX, Zr.bot]].concat(gyv.map((y, i) => ['L', rX + KY[j][i] / fy * (mW - 6), Zr.ysk(y)])).concat([['L', rX, Zr.top], ['Z']]);
          kont.push([j, sx, sy, col, base]);
          B.path(Object.assign({ id: 'kx:' + j, segs: sx, fill, stroke: null, ef: 'wachsen', ori: 'unten', ankerY: tY, dl: 0.1 * j, tip: GS.tip((mitG ? gNamen[j] + ': ' : '') + xT, [B.t('Median: {v}', { v: GS.mitEinheit(GS.fmt(M.median(X.filter((_, i) => !mitG || gIdx[i] === j)), decX), xE) })]) }, base));
          B.path(Object.assign({ id: 'ky:' + j, segs: sy, fill, stroke: null, ef: 'wachsen', ori: 'links', ankerX: rX, dl: 0.1 * j + 0.15, tip: GS.tip((mitG ? gNamen[j] + ': ' : '') + yT, [B.t('Median: {v}', { v: GS.mitEinheit(GS.fmt(M.median(Y.filter((_, i) => !mitG || gIdx[i] === j)), decY), yE) })]) }, base));
        });
        /* Umrisse über allen Flächen, damit sich überlagernde Gruppen lesbar bleiben */
        kont.forEach(([j, sx, sy, col, base]) => {
          B.path(Object.assign({ id: 'kxl:' + j, segs: sx.slice(1, -2).map((q, i) => [i ? 'L' : 'M', q[1], q[2]]), fill: null, stroke: col, sw: 3, dash: j % 2 ? 'fein' : undefined, ef: 'wachsen', ori: 'unten', ankerY: tY, dl: 0.1 * j }, base));
          B.path(Object.assign({ id: 'kyl:' + j, segs: sy.slice(1, -2).map((q, i) => [i ? 'L' : 'M', q[1], q[2]]), fill: null, stroke: col, sw: 3, dash: j % 2 ? 'fein' : undefined, ef: 'wachsen', ori: 'links', ankerX: rX, dl: 0.1 * j + 0.15 }, base));
        });
      } else {
        const bins = (lo, hi) => { const t = GS.ticks(lo, hi, 14); const st = t.length > 1 ? t[1] - t[0] : (hi - lo) / 10; const o = []; for (let v = lo; v < hi - 1e-9; v += st) o.push([v, Math.min(hi, v + st)]); return o; };
        const bx = bins(xl, xh), by = bins(yl, yh), cnt = (V, b) => gruppen.map((j) => b.map(([a, c], k) => V.filter((v, i) => (!mitG || gIdx[i] === j) && v >= a && (v < c || (k === b.length - 1 && v <= c))).length));
        const CX = cnt(X, bx), CY = cnt(Y, by), tot = (C, k) => GS.sum(C.map((c) => c[k])), mx = GS.max(bx.map((_, k) => tot(CX, k))) || 1, my = GS.max(by.map((_, k) => tot(CY, k))) || 1;
        bx.forEach(([a, c], k) => { let acc = 0; gruppen.forEach((j) => { const v = CX[j][k]; if (!v) return; const h = v / mx * (mH - 6), x = Zr.xsk(a) + 1, w = Zr.xsk(c) - Zr.xsk(a) - 2;
          B.rect({ id: 'hx:' + k + ':' + j, x, y: tY - (acc + v) / mx * (mH - 6), w, h, fill: farbe(j), st: s1, ord: 0, dl: 0.03 * k, ef: 'wachsen', ori: 'unten', ankerY: tY, grp: mitG ? 'g' + j : undefined, dim: mitG ? undefined : false, tip: GS.tip(B.t('{t} {a} bis unter {b}', { t: xT, a: GS.fmt(a, decX), b: GS.fmt(c, decX) }), [B.tn(v, '{n} Fall', '{n} Fälle') + (mitG ? ' (' + gNamen[j] + ')' : '')]) }); acc += v; void h; }); });
        by.forEach(([a, c], k) => { let acc = 0; gruppen.forEach((j) => { const v = CY[j][k]; if (!v) return; const y = Zr.ysk(c) + 1, h = Zr.ysk(a) - Zr.ysk(c) - 2;
          B.rect({ id: 'hy:' + k + ':' + j, x: rX + acc / my * (mW - 6), y, w: v / my * (mW - 6), h, fill: farbe(j), st: s1, ord: 1, dl: 0.03 * k + 0.15, ef: 'wachsen', ori: 'links', ankerX: rX, grp: mitG ? 'g' + j : undefined, dim: mitG ? undefined : false, tip: GS.tip(B.t('{t} {a} bis unter {b}', { t: yT, a: GS.fmt(a, decY), b: GS.fmt(c, decY) }), [B.tn(v, '{n} Fall', '{n} Fälle') + (mitG ? ' (' + gNamen[j] + ')' : '')]) }); acc += v; }); });
      }
      /* Punkte fallen ein, von links nach rechts */
      const rp = n <= 60 ? 9 : n <= 160 ? 7 : 5, rang = X.map((x, i) => i).sort((a, b) => X[a] - X[b]), rk = []; rang.forEach((i, k) => { rk[i] = k; });
      rows.forEach((row, i) => {
        const j = gIdx[i], form = mitG ? j % 4 : 0, cx = Zr.xsk(X[i]), cy = Zr.ysk(Y[i]), col = farbe(j);
        const base = { id: 'p:' + i, op: form === 2 || form === 3 ? 0.9 : 0.78, st: s2, ord: 0, dl: plan ? 1.1 * rk[i] / n : 0, ef: 'gleiten', ori: 'oben', grp: mitG ? 'g' + j : undefined, bind: D.cellBind(row, B, 'y'), tip: GS.tip((mitG ? gs[i] + ', ' : '') + B.t('Fall {n}', { n: i + 1 }), [xT + ': ' + GS.mitEinheit(GS.fmt(X[i], decX), xE), yT + ': ' + GS.mitEinheit(GS.fmt(Y[i], decY), yE)]) };
        if (form === 0) B.circle(Object.assign(base, { cx, cy, r: rp, fill: col, stroke: 'bg', sw: 1.5 }));
        else if (form === 1) B.rect(Object.assign(base, { x: cx - rp * 0.88, y: cy - rp * 0.88, w: rp * 1.76, h: rp * 1.76, fill: col, stroke: 'bg', sw: 1.5 }));
        else if (form === 2) B.circle(Object.assign(base, { cx, cy, r: rp - 1, fill: 'bg', stroke: col, sw: 2.5 }));
        else B.rect(Object.assign(base, { x: cx - rp * 0.8, y: cy - rp * 0.8, w: rp * 1.6, h: rp * 1.6, fill: 'bg', stroke: col, sw: 2.5 }));
      });
      /* Medianlinien */
      if (mitMed) {
        const vx = Zr.xsk(mX), hy = Zr.ysk(mY), mt = (t, e) => B.t('Median {v}', { v: GS.mitEinheit(t, e) });
        B.line({ id: 'medx', x1: vx, y1: Zr.bot, x2: vx, y2: tTop + 4, stroke: 'text', sw: 2.5, dash: 'fein', st: s3, ord: 0, ef: 'aufdecken', ori: 'oben', dim: false });
        B.line({ id: 'medy', x1: Zr.x0, y1: hy, x2: rR, y2: hy, stroke: 'text', sw: 2.5, dash: 'fein', st: s3, ord: 1, ef: 'aufdecken', ori: 'links', dim: false });
        const tx = mt(GS.fmt(mX, decX), xE), txw = GS.textW(tx, sm, 700, T), links = vx + 10 + txw > Zr.x1;
        B.text({ id: 'medxt', x: links ? vx - 10 : vx + 10, y: Zr.top + 4, anchor: links ? 'end' : 'start', text: tx, size: sm, weight: 700, color: 'text', fill: 'bg', st: s3, ord: 2, ef: 'einblenden', dim: false });
        B.text({ id: 'medyt', x: Zr.x1 - 6, y: hy - sm * 1.4, anchor: 'end', text: mt(GS.fmt(mY, decY), yE), size: sm, weight: 700, color: 'text', fill: 'bg', st: s3, ord: 2, ef: 'einblenden', dim: false, maxLines: 1 });
      }
      /* Aussage */
      /* Stärke nach der gemeinsamen Regel GS.korrStaerke (wie streumatrix und korrelation) */
      const ar = Math.abs(r), ks = GS.korrStaerke(r), satzR = ar < 0.1 ? 'Kein nennenswerter Zusammenhang zwischen {x} und {y} (Korrelation nach Pearson)'
        : r > 0 ? { schwach: 'Schwacher positiver Zusammenhang zwischen {x} und {y} (Korrelation nach Pearson)', mittel: 'Mittlerer positiver Zusammenhang zwischen {x} und {y} (Korrelation nach Pearson)', stark: 'Starker positiver Zusammenhang zwischen {x} und {y} (Korrelation nach Pearson)' }[ks]
        : { schwach: 'Schwacher negativer Zusammenhang zwischen {x} und {y} (Korrelation nach Pearson)', mittel: 'Mittlerer negativer Zusammenhang zwischen {x} und {y} (Korrelation nach Pearson)', stark: 'Starker negativer Zusammenhang zwischen {x} und {y} (Korrelation nach Pearson)' }[ks];
      const t1 = B.text({ id: 'rz', x: box.x, y: box.y, text: 'r = ' + GS.fmt(r, 2), size: big, weight: 700, color: 'title', st: s3, ord: 3, ef: 'zaehlen', zahl: { wert: r, dec: 2, praefix: 'r = ' }, dim: false, maxLines: 1 });
      const tx = box.x + t1.w + 24, tw = box.w - t1.w - 24;
      B.text({ id: 'rt', x: tx, y: box.y + big * 0.08, w: tw, text: B.t(satzR, { x: kleinEn(xT), y: kleinEn(yT) }), size: lab, weight: 700, color: 'text', st: s3, ord: 4, ef: 'einblenden', dim: false, maxLines: 1 });
      const gr = mitG ? ' ' + gNamen.map((nm, j) => { const xs = X.filter((_, i) => gIdx[i] === j); const mv = GS.mitEinheit(GS.fmt(M.median(xs), decX), xE); return j ? nm + ' ' + mv : B.t('{g} im Median {v}', { g: nm, v: mv }); }).join(', ') + '.' : '';
      B.text({ id: 'rs', x: tx, y: box.y + big * 0.08 + lab * 1.35, w: tw, text: B.t('Mitte (Median): {a} und {b} bei {n} Fällen.', { a: GS.mitEinheit(GS.fmt(mX, decX), xE), b: GS.mitEinheit(GS.fmt(mY, decY), yE), n: GS.fmt(n) }) + gr, size: sm, color: 'muted', st: s3, ord: 5, ef: 'einblenden', dim: false, maxLines: 1 });
    }
  });
})();
