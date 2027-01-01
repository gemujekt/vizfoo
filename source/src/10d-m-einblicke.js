/* vizfoo · Module: Einblicke mit Finesse, Teil 1 (9)
   Themenfluss, Renditedreieck, Schnittmengen vieler Gruppen (UpSet), Konversionstrichter, Bilanzstruktur,
   Unsicherheit als Punkte, Verweildauer, verbundene Streuung, geordnete Farbmatrix mit Gruppenbaum. */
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
  const pz = (f, d) => GS.mitEinheit(GS.fmt(f * 100, d != null ? d : (f * 100 < 10 && f > 0 ? 1 : 0)), '%');
  /* Rahmen mit zwei Wertachsen */
  const xyRahmen = (B, xl, xh, yl, yh, opt) => {
    opt = opt || {}; const T = B.T, box = B.box, sm = B.fs('klein');
    const yt = GS.ticks(yl, yh, 5), xt = GS.ticks(xl, xh, opt.xn || 6);
    const fy = opt.fy || ((v) => GS.fmt(v, GS.decFor(yt))), fx = opt.fx || ((v) => GS.fmt(v, GS.decFor(xt)));
    const tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
    const x0 = box.x + tickW, x1 = box.x + box.w - (opt.rechts || 24), top = box.y + (opt.yTitel ? sm * 1.9 : 10) + (opt.oben || 0), bot = box.y + box.h - sm * 1.7 - (opt.xTitel ? sm * 1.6 : 0) - (opt.unten || 0);
    const xsk = GS.lin(xl, xh, x0, x1), ysk = GS.lin(yl, yh, bot, top);
    if (opt.yTitel) GS.achsTitel(B, opt.yTitel, box.x, box.y, { id: 'ytitel' });
    if (opt.xTitel) GS.achsTitel(B, opt.xTitel, x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
    if (opt.raster !== false) yt.forEach((t, i) => B.line({ id: 'gr:' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
    GS.wertAchse(B, ysk, x0, yt, { fmt: fy, marke: false });
    B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
    if (opt.xAchse !== false) GS.xWertAchse(B, xsk, bot, xt, { fmt: fx });
    return { x0, x1, top, bot, xsk, ysk, xt, yt };
  };
  /* Beschriftung der Zeitpunkte mit automatischer Ausdünnung */
  const zeitLabels = (B, xs, xp, y, breite) => {
    const lab = B.fs('label'), every = Math.max(1, Math.ceil(xs.length / Math.max(2, Math.floor(breite / (GS.max(xs.map((x) => GS.textW(x, lab, 400, B.T))) + 24)))));
    xs.forEach((x, i) => { if (i % every === 0 || i === xs.length - 1) B.text({ id: 'xl:' + i, role: 'achse', x: xp(i), y, anchor: i === 0 ? 'start' : i === xs.length - 1 ? 'end' : 'middle', text: x, size: lab, color: 'muted', st: 0, ef: 'einblenden', dim: false }); });
  };
  /* Beschriftungen ohne Überlappung stapeln: erst nach unten schieben, dann vom unteren Rand zurück */
  const stapeln = (items, lo, hi) => {
    const a = items.slice().sort((p, q) => p.y - q.y);
    a.forEach((p, i) => { p.y = Math.max(p.y, i ? a[i - 1].y + (a[i - 1].h + p.h) / 2 : lo + p.h / 2); });
    for (let i = a.length - 1; i >= 0; i--) a[i].y = Math.min(a[i].y, i === a.length - 1 ? hi - a[i].h / 2 : a[i + 1].y - (a[i + 1].h + a[i].h) / 2);
    return items;
  };
  /* Umkehrfunktion der Normalverteilung (Acklam) */
  const normInv = (p) => {
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.3577518672690, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const schwanz = (q) => (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    if (p < 0.02425) return schwanz(Math.sqrt(-2 * Math.log(p)));
    if (p > 1 - 0.02425) return -schwanz(Math.sqrt(-2 * Math.log(1 - p)));
    const q = p - 0.5, r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };
  /* Hierarchische Gruppierung (mittlerer Abstand); liefert Baum { i } oder { l, r, h } */
  const gruppiere = (V) => {
    const dist = (a, b) => Math.sqrt(GS.sum(a.map((x, k) => (x - b[k]) * (x - b[k]))));
    const Dm = V.map((a) => V.map((b) => dist(a, b)));
    let cl = V.map((v, i) => ({ ids: [i], node: { i, h: 0 } }));
    while (cl.length > 1) {
      let bi = 0, bj = 1, bd = Infinity;
      for (let i = 0; i < cl.length; i++) for (let j = i + 1; j < cl.length; j++) { let s = 0; cl[i].ids.forEach((p) => cl[j].ids.forEach((q) => { s += Dm[p][q]; })); const d = s / (cl[i].ids.length * cl[j].ids.length); if (d < bd) { bd = d; bi = i; bj = j; } }
      const a = cl[bi], b = cl[bj], m = { ids: a.ids.concat(b.ids), node: { l: a.node, r: b.node, h: Math.max(bd, a.node.h, b.node.h) } };
      cl.splice(bj, 1); cl.splice(bi, 1, m);
    }
    return cl[0].node;
  };
  const blaetter = (n) => (n.l ? blaetter(n.l).concat(blaetter(n.r)) : [n.i]);
  const schneide = (root, k) => { const gs = [root]; while (gs.length < k) { let bi = -1, bh = -1; gs.forEach((n, i) => { if (n.l && n.h > bh) { bh = n.h; bi = i; } }); if (bi < 0) break; const n = gs[bi]; gs.splice(bi, 1, n.l, n.r); } return gs; };

  /* ================================================================ 175 Themenfluss (Streamgraph) */
  GS.modul({
    key: 'themenfluss', gruppe: 'zahlen', name: 'Themen im Zeitverlauf (Themenfluss)', symbol: 'kennzahl',
    kurz: 'Fließende Bänder um eine Mittelachse zeigen, wie sich die Gewichte vieler Themen über die Zeit verschieben. Beschriftung im breitesten Abschnitt jedes Bandes, ein Thema lässt sich hervorheben.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [F.einheit, F.dec, { k: 'hebe', typ: 'text', label: 'Thema hervorheben', std: '' }, { k: 'summen', typ: 'bool', label: 'Summe am Anfang und Ende zeigen', std: true }],
    plaene: [['std', 'Fluss, dann Hervorhebung'], ['reihe', 'Je Thema ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Identitätsdiebstahl verdrängt Schadsoftware als häufigste Ursache von Vorfällen', untertitel: 'Gemeldete Sicherheitsvorfälle je Quartal nach Ursache', quelle: 'Vorfallregister, Beispieldaten',
      felder: { hebe: 'Identitätsdiebstahl', einheit: 'Vorfälle' },
      daten: { spalten: [{ k: 'x', label: 'Quartal', typ: 'text' }, { k: 'a', label: 'Schadsoftware', typ: 'zahl' }, { k: 'b', label: 'Identitätsdiebstahl', typ: 'zahl' }, { k: 'c', label: 'Fehlkonfiguration', typ: 'zahl' }, { k: 'd', label: 'Dienstleister', typ: 'zahl' }, { k: 'e', label: 'Innentäter', typ: 'zahl' }],
        zeilen: [['Q1 24', 62, 18, 24, 9, 6], ['Q2 24', 58, 24, 27, 11, 5], ['Q3 24', 51, 33, 26, 14, 7], ['Q4 24', 47, 41, 30, 13, 6], ['Q1 25', 40, 52, 29, 17, 5], ['Q2 25', 36, 61, 33, 19, 8], ['Q3 25', 31, 72, 31, 22, 6], ['Q4 25', 27, 80, 34, 21, 7], ['Q1 26', 24, 91, 32, 25, 6], ['Q2 26', 21, 97, 35, 24, 5]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B), ein = D.einheit(B); if (rows.length < 2 || !R.length) return B.warnung('Mindestens zwei Zeitpunkte und eine Reihe nötig.');
      D.legendeReihen(B, R);
      const xs = rows.map((r) => String(r.x)), n = xs.length, V = D.mengen(B, rows, R.map((s) => s.k)), dec = D.dec(B, [].concat(...V).filter((v) => v != null));
      const hebe = D.hebeTreffer(B, B.f('hebe', ''), R.map((s) => s.label)), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      /* fehlt ein Thema, ist die Summe dort unbekannt: der Fluss ist an diesem Zeitpunkt unterbrochen */
      const tot = GS.range(n).map((i) => (V.some((v) => v[i] == null) ? null : GS.sum(V.map((v) => v[i])))), teile = D.abschnitte(tot); if (!teile.length) return B.warnung('Mindestens zwei Zeitpunkte und eine Reihe nötig.');
      const tmax = GS.max(tot.filter((v) => v != null)) || 1, mitSum = B.fb('summen', true);
      const x0 = box.x + 6, x1 = box.x + box.w - 6, top = box.y + (mitSum ? sm * 1.7 : 6), bot = box.y + box.h - lab * 1.9, mid = (top + bot) / 2, sc = (bot - top) / tmax, xp = (i) => x0 + i * (x1 - x0) / (n - 1);
      /* größte Themen in die Mitte: ruhigere Ränder */
      const folge = []; R.map((s, j) => ({ j, sum: GS.sum(V[j]) })).sort((a, b) => b.sum - a.sum).forEach((o, i) => { if (i % 2) folge.push(o.j); else folge.unshift(o.j); });
      const y0 = folge.map(() => []), y1 = folge.map(() => []);
      for (let i = 0; i < n; i++) { if (tot[i] == null) continue; let y = mid - tot[i] * sc / 2; folge.forEach((j, k) => { y0[k][i] = y; y += V[j][i] * sc; y1[k][i] = y; }); }
      xs.forEach((x, i) => B.line({ id: 'vr:' + i, role: 'achse', x1: xp(i), y1: top, x2: xp(i), y2: bot + 6, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
      zeitLabels(B, xs, xp, bot + 12, x1 - x0);
      if (B.plan === 'std') { B.schritt(1, B.t('Alle Themen')); if (hebe) B.schritt(2, hebe); }
      folge.forEach((j, k) => {
        const s = R[j], hl = !hebe || hebe === s.label, col = hl ? s.color : GS.mix(s.color, T.c.bg, 0.68), st = B.plan === 'reihe' ? k + 1 : (B.plan === 'std' ? 1 : 0); if (B.plan === 'reihe') B.schritt(k + 1, s.label);
        const segs = [];
        teile.forEach((t) => {
          const p = D.stuetzen(t, xp, n), m = p.length;
          segs.push(['M', p[0][1], y0[k][p[0][0]]]);
          for (let i = 1; i < m; i++) { const xm = (p[i - 1][1] + p[i][1]) / 2; segs.push(['C', xm, y0[k][p[i - 1][0]], xm, y0[k][p[i][0]], p[i][1], y0[k][p[i][0]]]); }
          segs.push(['L', p[m - 1][1], y1[k][p[m - 1][0]]]);
          for (let i = m - 2; i >= 0; i--) { const xm = (p[i + 1][1] + p[i][1]) / 2; segs.push(['C', xm, y1[k][p[i + 1][0]], xm, y1[k][p[i][0]], p[i][1], y1[k][p[i][0]]]); }
          segs.push(['Z']);
        });
        const base = { st, ord: k, grp: s.k, kat: s.label };
        B.path(Object.assign({ id: 'fl:' + s.k, segs, fill: col, stroke: T.c.bg, sw: 1.5, ef: 'einblenden', dl: 0.06 * k, tip: GS.tip(s.label, [0, n - 1].map((i) => (V[j][i] == null ? null : xs[i] + ': ' + fz(V[j][i], dec, ein))).concat(V[j][0] == null || V[j][n - 1] == null ? [] : [B.t('Veränderung: {v}', { v: GS.fmtS(V[j][n - 1] - V[j][0], dec) })])) }, base));
        if (hebe === s.label && B.plan === 'std') B.hebe(2, ['fl:' + s.k, 'fn:' + s.k]);
        /* Beschriftung im breitesten Abschnitt, bevorzugt nicht am Rand */
        let bi = -1, bd = 0; for (let i = 0; i < n; i++) { if (tot[i] == null) continue; const d = V[j][i] * sc * (i === 0 || i === n - 1 ? 0.6 : 1); if (d > bd) { bd = d; bi = i; } }
        const tw = GS.textW(s.label, lab, 700, T);
        if (bi >= 0 && V[j][bi] * sc >= lab * 1.35 && tw < (x1 - x0) * 0.5) {
          const cx = GS.clamp(xp(bi), x0 + tw / 2 + 10, x1 - tw / 2 - 10);
          B.text(Object.assign({ id: 'fn:' + s.k, x: cx, y: (y0[k][bi] + y1[k][bi]) / 2, anchor: 'middle', vAnchor: 'middle', text: s.label, size: lab, weight: 700, color: GS.auf(col, T), ef: 'einblenden', dl: 0.3 + 0.06 * k, maxLines: 1 }, base));
        }
      });
      if (mitSum) [0, n - 1].forEach((i) => tot[i] != null && B.text({ id: 'sum:' + i, x: xp(i), y: box.y, anchor: i ? 'end' : 'start', text: B.t('{x} gesamt {v}', { x: xs[i], v: fz(tot[i], dec, ein) }), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' }));
      xs.forEach((x, i) => { const w = (x1 - x0) / (n - 1); B.rect({ id: 'hit:' + i, x: xp(i) - w / 2, y: top, w, h: bot - top, hit: true, st: 0, tip: GS.tip(x, R.map((s, j) => (V[j][i] == null ? null : s.label + ': ' + fz(V[j][i], dec, ein))).concat([tot[i] == null ? null : B.t('Gesamt: {v}', { v: fz(tot[i], dec, ein) })])) }); });
    }
  });

  /* ================================================================ 176 Renditedreieck */
  GS.modul({
    key: 'renditedreieck', gruppe: 'zahlen', name: 'Rendite je Kauf- und Verkaufsjahr (Renditedreieck)', symbol: 'kennzahl',
    kurz: 'Durchschnittliche Jahresrendite für jede Kombination aus Kauf- und Verkaufsjahr, berechnet aus den Jahresrenditen. Farbskala um null, ein Zeitraum wird hervorgehoben, dazu die Haltedauer, ab der jede Anlage im Plus lag.',
    daten: { spalten: [{ k: 'jahr', label: 'Jahr', typ: 'text' }, { k: 'rendite', label: 'Jahresrendite in %', typ: 'zahl' }] },
    felder: [{ k: 'kauf', typ: 'text', label: 'Hervorheben: Kauf Anfang des Jahres', std: '', hilfe: 'leer = erstes Jahr' }, { k: 'verkauf', typ: 'text', label: 'Hervorheben: Verkauf Ende des Jahres', std: '', hilfe: 'leer = letztes Jahr' }, { k: 'haltedauer', typ: 'zahl', label: 'Haltedauer umranden (Jahre)', std: '' }, { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }],
    plaene: [['std', 'Einzeljahre, alle Zeiträume, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Wer mindestens vier Jahre investiert blieb, lag in jedem Zeitraum im Plus', untertitel: 'Durchschnittliche Rendite pro Jahr in % je Kauf- und Verkaufsjahr, Aktienfonds weltweit', quelle: 'Eigene Berechnung aus Jahresrenditen, Beispieldaten',
      felder: { kauf: '2015', verkauf: '2025' },
      daten: { spalten: [{ k: 'jahr', label: 'Jahr', typ: 'text' }, { k: 'rendite', label: 'Jahresrendite in %', typ: 'zahl' }],
        zeilen: [['2014', 17.2], ['2015', 9.4], ['2016', -3.1], ['2017', 8.6], ['2018', -11.8], ['2019', 27.3], ['2020', 5.9], ['2021', 24.1], ['2022', -14.6], ['2023', 18.7], ['2024', 21.4], ['2025', 6.2]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen().filter((r) => !leer(r.jahr)), n = rows.length; if (n < 2) return B.warnung('Mindestens zwei Jahre nötig.');
      const J = rows.map((r) => String(r.jahr)), r1 = rows.map((r) => (D.fehlt(r.rendite) ? null : 1 + GS.num(r.rendite) / 100)), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      /* fehlt eine Jahresrendite, ist kein Zeitraum berechenbar, der dieses Jahr enthält: diese Felder bleiben frei */
      B.luecke(r1.filter((v) => v == null).length); if (r1.every((v) => v == null)) return;
      const ann = (i, j) => { let p = 1; for (let k = i; k <= j; k++) if (r1[k] == null) return null; else p *= Math.max(0.0001, r1[k]); return (Math.pow(p, 1 / (j - i + 1)) - 1) * 100; };
      const lw = GS.max(J.map((x) => GS.textW(x, sm, 400, T))) + 16, th = sm * 1.7, bh = sm * 3.1;
      const cw = Math.min(124, (box.w - lw) / n), ch = Math.min(cw, (box.h - th - bh) / n), gx = box.x + lw, gy = box.y + th;
      const alle = []; for (let j = 0; j < n; j++) for (let i = 0; i <= j; i++) alle.push(ann(i, j));
      const m = Math.max(1, GS.max(alle.filter((v) => v != null).map(Math.abs))), dec = leer(B.f('dec', '')) ? (cw >= 68 ? 1 : 0) : B.fn('dec', 1), zeigen = ch >= sm * 1.25 && cw >= GS.textW(GS.fmt(-m, dec), sm, 400, T) + 6;
      let ki = J.indexOf(String(B.f('kauf', ''))), vi = J.indexOf(String(B.f('verkauf', ''))); if (ki < 0) ki = 0; if (vi < 0 || vi < ki) vi = n - 1;
      const hd = B.fn('haltedauer', 0), plan = B.plan === 'std';
      if (plan) ['Einzelne Jahre', 'Alle Zeiträume', 'Aussage'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      GS.achsTitel(B, B.t('Verkauf Ende des Jahres'), box.x, box.y, { id: 'ytitel' });
      for (let j = 0; j < n; j++) {
        if (ch >= sm * 1.05 || j % 2 === 0 || j === n - 1) B.text({ id: 'vj:' + j, role: 'achse', x: gx - 10, y: gy + j * ch + ch / 2, anchor: 'end', vAnchor: 'middle', text: J[j], size: sm, color: j === vi ? 'text' : 'muted', weight: j === vi ? 700 : 400, st: 0, dim: false, ef: 'einblenden' });
        for (let i = 0; i <= j; i++) {
          const v = ann(i, j); if (v == null) continue; const fill = stufe(T.div, 0.5 + v / (2 * m)), st = plan ? (i === j ? 1 : 2) : 0, sel = i === ki && j === vi, umr = hd > 0 && j - i + 1 === hd;
          const base = { st, ord: j - i, tip: GS.tip(B.t('Kauf Anfang {a}, Verkauf Ende {b}', { a: J[i], b: J[j] }), [B.t('{p} pro Jahr', { p: GS.mitEinheit(GS.fmtS(v, 1), '%') }), B.tn(j - i + 1, 'Haltedauer: {n} Jahr', 'Haltedauer: {n} Jahre')]) };
          B.rect(Object.assign({ id: 'z:' + i + ':' + j, x: gx + i * cw + 1, y: gy + j * ch + 1, w: cw - 2, h: ch - 2, fill, stroke: umr ? 'text' : null, sw: umr ? 2 : 0, ef: 'einblenden', dl: 0.02 * (j - i), bind: i === j ? D.cellBind(rows[i], B, 'rendite') : undefined }, base));
          if (zeigen) B.text(Object.assign({ id: 'zt:' + i + ':' + j, x: gx + i * cw, y: gy + j * ch, w: cw, h: ch, text: GS.fmt(v, dec), size: sm, weight: sel ? 700 : 400, color: GS.auf(fill, T), align: 'center', va: 'middle', ef: 'einblenden', dl: 0.02 * (j - i) + 0.05, maxLines: 1 }, base));
          void sel;
        }
      }
      const jedes = cw >= GS.textW(J[0], sm, 400, T) + 6;
      J.forEach((x, i) => { if (jedes || i % 2 === 0) B.text({ id: 'kj:' + i, role: 'achse', x: gx + i * cw + cw / 2, y: gy + n * ch + 8, anchor: 'middle', text: x, size: sm, color: i === ki ? 'text' : 'muted', weight: i === ki ? 700 : 400, st: 0, dim: false, ef: 'einblenden' }); });
      GS.achsTitel(B, B.t('Kauf Anfang des Jahres'), gx, gy + n * ch + 8 + sm * 1.45, { id: 'xtitel' });
      /* Aussage im freien Feld rechts oben */
      const st3 = plan ? 3 : 0, wahl = ann(ki, vi), big = B.fs(GS.FS.zahl), blockH = big * 1.25 + lab * 3.2 + sm * 4.4;
      const xMin = gx + Math.min(n, Math.ceil(blockH / ch) + 1) * cw + 28, xR = box.x + box.w, aw = xR - xMin;
      B.rect({ id: 'wahl', x: gx + ki * cw - 1, y: gy + vi * ch - 1, w: cw + 2, h: ch + 2, fill: null, stroke: 'text', sw: 4, st: st3, ord: 0, ef: 'einblenden', dim: false });
      if (aw >= 300 && wahl == null) B.text({ id: 'aus:t', x: xMin, y: gy, w: aw, text: B.t('Kauf Anfang {a}, Verkauf Ende {b}: Für diesen Zeitraum fehlt eine Jahresrendite.', { a: J[ki], b: J[vi] }), size: lab, color: 'text', st: st3, ord: 2, dim: false, ef: 'einblenden', maxLines: 3 });
      else if (aw >= 300) {
        let y = gy;
        const pj = D.zahlIn(B, '{v} pro Jahr', wahl, 1, '%', true);
        const t1 = B.text({ id: 'aus:v', x: xMin, y, w: aw, text: pj.text, size: big, weight: 700, color: wahl >= 0 ? 'title' : 'negText', st: st3, ord: 1, dim: false, ef: 'zaehlen', zahl: pj.zahl, maxLines: 1, min: 36 }); y = t1.y + t1.h + 6;
        const t2 = B.text({ id: 'aus:t', x: xMin, y, w: aw, text: B.tn(vi - ki + 1, 'Kauf Anfang {a}, Verkauf Ende {b} ({n} Jahr)', 'Kauf Anfang {a}, Verkauf Ende {b} ({n} Jahre)', { a: J[ki], b: J[vi] }), size: lab, color: 'text', st: st3, ord: 2, dim: false, ef: 'einblenden', maxLines: 2 }); y = t2.y + t2.h + 14;
        let hMin = 0; for (let h = 1; h <= n; h++) { let ok = true, belegt = false; for (let i = 0; i + h - 1 < n && ok; i++) for (let j = i + h - 1; j < n; j++) { const a = ann(i, j); if (a == null) continue; if (j === i + h - 1) belegt = true; if (a <= 0) { ok = false; break; } } if (ok && belegt) { hMin = h; break; } }
        const satz = hMin === 1 ? B.t('Jedes einzelne Jahr lag im Plus.') : hMin ? B.t('Ab {n} Jahren Haltedauer lag jeder Zeitraum im Plus.', { n: hMin }) : B.t('Auch die längsten Zeiträume lagen teils im Minus.');
        const t3 = B.text({ id: 'aus:h', x: xMin, y, w: aw, text: satz, size: sm, color: 'muted', st: st3, ord: 3, dim: false, ef: 'einblenden', maxLines: 2 }); y = t3.y + t3.h + 18;
        /* Farbskala */
        const ns = 9, sw = Math.min(44, aw / ns), sy = y;
        GS.range(ns).forEach((i) => B.rect({ id: 'sk:' + i, x: xMin + i * sw, y: sy, w: sw - 1, h: 16, fill: stufe(T.div, i / (ns - 1)), st: 0, dim: false, ef: 'einblenden' }));
        [[0, GS.mitEinheit(GS.fmt(-m, 0), '%'), 'start'], [ns * sw / 2, '0', 'middle'], [ns * sw, GS.mitEinheit('+' + GS.fmt(m, 0), '%'), 'end']].forEach((q, i) => B.text({ id: 'skt:' + i, x: xMin + q[0], y: sy + 22, anchor: q[2], text: q[1], size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' }));
        if (hd > 0) B.text({ id: 'skh', x: xMin, y: sy + 22 + sm * 1.5, w: aw, text: B.t(hd === 1 ? 'Umrandet: Haltedauer {n} Jahr' : 'Umrandet: Haltedauer {n} Jahre', { n: GS.fmt(hd) }), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
      }
    }
  });

  /* ================================================================ 177 Schnittmengen vieler Gruppen (UpSet) */
  GS.modul({
    key: 'upset', gruppe: 'anteile', name: 'Schnittmengen vieler Gruppen (UpSet)', symbol: 'gruppe',
    kurz: 'Überschneidungen von drei und mehr Mengen: unten eine Punktmatrix der Kombinationen, darüber Balken mit ihrer Größe, links die Gesamtgröße je Menge. Ersetzt das Venn-Diagramm, sobald es unübersichtlich wird.',
    daten: { spalten: [{ k: 'kombination', label: 'Kombination (Mengen mit + verbunden)', typ: 'text' }, { k: 'wert', label: 'Anzahl', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'maxK', typ: 'zahl', label: 'Höchstens so viele Kombinationen', std: 10 }, { k: 'hebe', typ: 'text', label: 'Menge hervorheben', std: '' }],
    plaene: [['std', 'Mengen, Kombinationen, größte Schnittmenge'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Jeder dritte Kunde nutzt Konto und Depot zusammen, alle vier Produkte nur wenige', untertitel: 'Kundinnen und Kunden nach genutzten Produkten, in Tausend', quelle: 'Kundenbestand, Beispieldaten',
      felder: { einheit: 'Tsd.' },
      daten: { spalten: [{ k: 'kombination', label: 'Kombination', typ: 'text' }, { k: 'wert', label: 'Kunden', typ: 'zahl' }],
        zeilen: [['Konto', 410], ['Konto + Depot', 520], ['Konto + Kredit', 180], ['Konto + Depot + Vorsorge', 240], ['Depot', 95], ['Konto + Vorsorge', 130], ['Konto + Depot + Kredit', 70], ['Konto + Depot + Kredit + Vorsorge', 45], ['Vorsorge', 30], ['Depot + Vorsorge', 60]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      let K = D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, sets: String(r.kombination || '').split(/\s*[+&,]\s*/).map((x) => x.trim()).filter(Boolean), v: Math.max(0, GS.num(r.wert)) })).filter((x) => x.sets.length && x.v > 0); if (!K.length) return B.warnung('Keine Daten.');
      const tot = GS.sum(K.map((x) => x.v)), namen = []; K.forEach((x) => x.sets.forEach((s) => { if (!namen.includes(s)) namen.push(s); }));
      const groesse = {}; namen.forEach((s) => { groesse[s] = GS.sum(K.filter((x) => x.sets.includes(s)).map((x) => x.v)); }); namen.sort((a, b) => groesse[b] - groesse[a]);
      K.sort((a, b) => b.v - a.v); const maxK = Math.max(2, B.fn('maxK', 10)), rest = K.slice(maxK); K = K.slice(0, maxK);
      const dec = D.dec(B, K.map((x) => x.v)), hebe = D.hebeTreffer(B, B.f('hebe', ''), namen), plan = B.plan === 'std';
      if (plan) ['Mengen', 'Kombinationen', 'Größte Schnittmenge'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const nameW = Math.min(box.w * 0.2, GS.max(namen.map((s) => GS.textW(s, lab, 700, T))) + 12), barW = Math.min(190, box.w * 0.12), valW = GS.max(namen.map((s) => GS.textW(fz(groesse[s], dec, ''), sm, 400, T))) + 14;
      const leftW = nameW + barW + valW + 16, rh = GS.clamp((box.h * 0.42) / namen.length, lab * 1.7, 64), mh = rh * namen.length, restH = rest.length ? sm * 1.6 : 0;
      const my = box.y + box.h - mh - restH, bTop = box.y + sm * 1.8, bBot = my - 18, cw = Math.min(150, (box.w - leftW) / K.length), mx = box.x + leftW, vmax = K[0].v, smax = groesse[namen[0]];
      const beste = K.find((x) => x.sets.length > 1);
      namen.forEach((s, i) => {
        const y = my + i * rh, hl = !hebe || hebe === s, base = { st: plan ? 1 : 0, ord: i, kat: s, tip: GS.tip(s, [fz(groesse[s], dec, ein), B.t('{p} aller Fälle', { p: pz(groesse[s] / tot) })]) };
        if (i % 2 === 0) B.rect({ id: 'zb:' + i, x: box.x, y, w: leftW + cw * K.length, h: rh, fill: 'panel2', st: 0, dim: false, ef: 'einblenden' });
        B.text(Object.assign({ id: 'sn:' + i, x: box.x + 6, y: y + rh / 2, vAnchor: 'middle', maxW: nameW, text: s, size: lab, weight: 700, color: hl ? 'text' : 'muted', ef: 'einblenden', maxLines: 1 }, base));
        const bw = barW * groesse[s] / smax;
        B.rect(Object.assign({ id: 'sb:' + i, x: mx - 16 - bw, y: y + rh * 0.24, w: bw, h: rh * 0.52, fill: hl ? 'primary' : 'compare', ef: 'wachsen', ori: 'links', dl: 0.06 * i }, base));
        B.text(Object.assign({ id: 'sv:' + i, x: mx - 16 - bw - 8, y: y + rh / 2, anchor: 'end', vAnchor: 'middle', text: GS.fmt(groesse[s], dec), size: sm, color: 'muted', ef: 'einblenden', dl: 0.2 }, base));
      });
      GS.achsTitel(B, ein ? B.t('Größe der Kombination in {e}', { e: ein }) : B.t('Größe der Kombination'), mx, box.y, { id: 'ytitel' });
      B.line({ id: 'basis', role: 'achse', x1: mx, y1: bBot, x2: mx + cw * K.length, y2: bBot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      K.forEach((x, k) => {
        const cx = mx + k * cw + cw / 2, hl = !hebe || x.sets.includes(hebe), col = hl ? T.c.primary : T.c.compare, base = { st: plan ? 2 : 0, ord: k, kat: x.sets.join(' + '), tip: GS.tip(x.sets.join(' + '), [fz(x.v, dec, ein), B.t('{p} aller Fälle', { p: pz(x.v / tot) }), x.sets.length === 1 ? B.t('nur diese Menge') : B.t('{n} Mengen zugleich', { n: x.sets.length })]) };
        const bh = (bBot - bTop - sm * 1.5) * x.v / vmax, bw = Math.min(cw * 0.62, 84);
        B.rect(Object.assign({ id: 'kb:' + k, x: cx - bw / 2, y: bBot - bh, w: bw, h: bh, fill: col, ef: 'wachsen', ori: 'unten', dl: 0.05 * k, bind: D.cellBind(x.r, B, 'wert') }, base));
        B.text(Object.assign({ id: 'kv:' + k, x: cx, y: bBot - bh - sm * 1.35, anchor: 'middle', text: GS.fmt(x.v, dec), size: sm, weight: 700, color: hl ? 'text' : 'muted', ef: 'zaehlen', zahl: D.zahl(x.v, dec, ''), dl: 0.05 * k + 0.2 }, base));
        const idx = x.sets.map((s) => namen.indexOf(s)), r = Math.min(rh, cw) * 0.27;
        if (idx.length > 1) B.line(Object.assign({ id: 'kl:' + k, x1: cx, y1: my + GS.min(idx) * rh + rh / 2, x2: cx, y2: my + GS.max(idx) * rh + rh / 2, stroke: hl ? 'text' : 'compare', sw: 4, ef: 'zeichnen', dl: 0.05 * k + 0.1 }, base));
        namen.forEach((s, i) => { const an = idx.includes(i); B.circle(Object.assign({ id: 'kp:' + k + ':' + i, cx, cy: my + i * rh + rh / 2, r: an ? r : r * 0.55, fill: an ? (hl ? 'text' : 'compare') : 'line', ef: 'wachsen', wvon: 0, dl: 0.05 * k + 0.02 * i }, base, an ? {} : { tip: undefined })); });
        if (plan && beste === x) B.hebe(3, ['kb:' + k, 'kv:' + k, 'kl:' + k].concat(namen.map((s, i) => 'kp:' + k + ':' + i)));
      });
      if (rest.length) B.text({ id: 'rest', x: mx, y: my + mh + 6, w: cw * K.length, text: B.tn(rest.length, '{n} weitere Kombination mit zusammen {v} nicht gezeigt', '{n} weitere Kombinationen mit zusammen {v} nicht gezeigt', { v: fz(GS.sum(rest.map((x) => x.v)), dec, ein) }), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
    }
  });

  /* ================================================================ 178 Konversionstrichter mit Abbruchquoten */
  GS.modul({
    key: 'konversion', gruppe: 'anteile', name: 'Konversionstrichter mit Abbruchquoten', symbol: 'prozess',
    kurz: 'Wie viele je Stufe übrig bleiben: Balken in wahrer Größe, Quote je Übergang und Anteil gegenüber dem Start. Der größte Verlust wird markiert; bis zu drei Segmente stehen nebeneinander.',
    daten: { spalten: [{ k: 'stufe', label: 'Stufe', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [F.einheit, F.dec, { k: 'markiere', typ: 'bool', label: 'Größten Verlust markieren', std: true }],
    plaene: [['stufe', 'Stufe für Stufe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die meisten Interessenten gehen bei der Legitimation verloren, am Smartphone noch mehr', untertitel: 'Depoteröffnung online im ersten Halbjahr 2026 nach Endgerät', quelle: 'Webanalyse, Beispieldaten',
      felder: {},
      daten: { spalten: [{ k: 'stufe', label: 'Stufe', typ: 'text' }, { k: 'a', label: 'Rechner', typ: 'zahl' }, { k: 'b', label: 'Smartphone', typ: 'zahl' }],
        zeilen: [['Seite besucht', 18400, 26900], ['Antrag begonnen', 7900, 9800], ['Daten vollständig', 6100, 6400], ['Legitimation bestanden', 3300, 2500], ['Depot eröffnet', 2900, 2100]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B).slice(0, 3), ein = D.einheit(B), n = rows.length; if (n < 2 || !R.length) return B.warnung('Mindestens zwei Stufen nötig.');
      const V = D.mengen(B, rows, R.map((s) => s.k)), alleV = [].concat(...V).filter((v) => v != null), dec = D.dec(B, alleV), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const lw = Math.min(box.w * 0.2, GS.max(rows.map((r) => GS.textW(String(r.stufe), lab, 700, T))) + 24), kopfH = R.length > 1 ? lab * 1.9 : 0, rh = (box.h - kopfH) / n, bh = Math.min(rh * 0.56, 76);
      const vomStart = (p) => B.t('{p} vom Start', { p }), vs100 = vomStart(pz(1));
      const cwid = (box.w - lw) / R.length, valW = Math.min(cwid * 0.36, GS.max(alleV.map((v) => GS.textW(fz(v, dec, ein), lab, 700, T))) + 20 + GS.textW(vs100, sm, 400, T) * 0), vmax = GS.max(alleV) || 1;
      const hoch = rows.findIndex((r, i) => i && V.some((v) => v[i - 1] != null && v[i] > v[i - 1])); if (hoch > 0) B.warnung('Stufe „{s}“ ist größer als die vorige: In einem Trichter bleiben von Stufe zu Stufe höchstens gleich viele übrig.', { s: String(rows[hoch].stufe) });
      const txtW = Math.max(GS.textW(vs100, sm, 400, T), GS.max(alleV.map((v) => GS.textW(fz(v, dec, ein), lab, 700, T)))) + 12, bwMax = Math.max(120, cwid - txtW - 40); void valW;
      const mark = B.fb('markiere', true), plan = B.plan === 'stufe';
      rows.forEach((r, i) => { const st = plan ? i + 1 : 0; if (plan) B.schritt(i + 1, String(r.stufe));
        B.text({ id: 'sn:' + i, x: box.x, y: box.y + kopfH + i * rh + bh / 2, vAnchor: 'middle', w: lw - 16, text: String(r.stufe), size: lab, weight: 700, color: 'text', st, ord: i, ef: 'einblenden', maxLines: 2, bind: D.cellBind(r, B, 'stufe') }); });
      R.forEach((s, j) => {
        const xL = box.x + lw + j * cwid, cx = xL + bwMax / 2, tx = xL + bwMax + 18, v = V[j], bw = (i) => Math.max(4, bwMax * v[i] / vmax);
        if (R.length > 1) B.text({ id: 'kopf:' + s.k, x: cx, y: box.y, anchor: 'middle', text: s.label, size: lab, weight: 700, color: GS.textFarbe(s.color, T), st: 0, dim: false, ef: 'einblenden', grp: s.k });
        /* größter Verlust: nur, wo tatsächlich weniger übrig bleiben */
        let wi = -1, wq = 1; for (let i = 1; i < n; i++) { const q = v[i - 1] && v[i] != null ? v[i] / v[i - 1] : 1; if (q < wq) { wq = q; wi = i; } }
        rows.forEach((r, i) => {
          const y = box.y + kopfH + i * rh, st = plan ? i + 1 : 0, base = { st, ord: i, grp: s.k, kat: String(r.stufe) };
          if (v[i] == null) return;
          if (i > 0 && v[i - 1] != null) {
            const y0 = y - rh + bh, q = v[i - 1] ? v[i] / v[i - 1] : 0, mehr = v[i] > v[i - 1], qt = mehr ? (v[i - 1] ? B.t('{p} der Vorstufe', { p: pz(q) }) : '') : '', schlimm = mark && i === wi, f = schlimm ? GS.mix(T.c.neg, T.c.bg, 0.72) : GS.mix(s.color, T.c.bg, 0.8);
            B.poly(Object.assign({ id: 'tr:' + s.k + ':' + i, pts: [[cx - bw(i - 1) / 2, y0], [cx + bw(i - 1) / 2, y0], [cx + bw(i) / 2, y], [cx - bw(i) / 2, y]], fill: f, stroke: null, ef: 'einblenden', tip: GS.tip(String(rows[i - 1].stufe) + ' → ' + String(r.stufe), mehr ? [qt, B.t('{v} kommen hinzu', { v: fz(v[i] - v[i - 1], dec, ein) })] : [B.t('{p} gehen weiter', { p: pz(q) }), B.t('{v} gehen verloren', { v: fz(v[i - 1] - v[i], dec, ein) })]) }, base));
            B.text(Object.assign({ id: 'tq:' + s.k + ':' + i, x: cx, y: (y0 + y) / 2, anchor: 'middle', vAnchor: 'middle', text: mehr ? qt : B.t('{p} weiter', { p: pz(q) }), size: sm, weight: schlimm ? 700 : 400, color: schlimm ? 'negText' : 'muted', ef: 'einblenden', dl: 0.2 }, base));
            if (schlimm) B.text(Object.assign({ id: 'tv:' + s.k, x: tx, y: (y0 + y) / 2, vAnchor: 'middle', w: cwid - bwMax - 30, text: B.t('{v} größter Verlust', { v: '−' + GS.fmt(v[i - 1] - v[i], dec) }), size: sm, weight: 700, color: 'negText', ef: 'einblenden', dl: 0.3, maxLines: 2 }, base));
          }
          B.rect(Object.assign({ id: 'b:' + s.k + ':' + i, x: cx - bw(i) / 2, y, w: bw(i), h: bh, fill: s.color, rx: 2, ef: 'wachsen', ori: 'mitte', bind: D.cellBind(r, B, s.k), tip: GS.tip(String(r.stufe), [s.label + ': ' + fz(v[i], dec, ein), v[0] == null ? null : vomStart(pz(v[0] ? v[i] / v[0] : 0))]) }, base));
          B.text(Object.assign({ id: 'v:' + s.k + ':' + i, x: tx, y: y + bh / 2 - (i ? lab * 0.62 : 0), vAnchor: 'middle', text: fz(v[i], dec, ein), size: lab, weight: 700, color: 'text', ef: 'zaehlen', zahl: D.zahl(v[i], dec, ein), dl: 0.15 }, base));
          if (i && v[0] != null) B.text(Object.assign({ id: 'p:' + s.k + ':' + i, x: tx, y: y + bh / 2 + lab * 0.62, vAnchor: 'middle', text: vomStart(pz(v[0] ? v[i] / v[0] : 0)), size: sm, color: 'muted', ef: 'einblenden', dl: 0.2 }, base));
        });
      });
    }
  });

  /* ================================================================ 179 Bilanzstruktur */
  GS.modul({
    key: 'bilanz', gruppe: 'anteile', name: 'Bilanzstruktur (Vermögen und Kapital)', symbol: 'kennzahl',
    kurz: 'Aktiva und Passiva als zwei gleich hohe Säulen, Positionen nach Fristigkeit gefärbt, wahlweise zwei Stichtage. Eigenkapitalquote, Anlagendeckung und Liquidität werden aus den Daten berechnet.',
    daten: { spalten: [{ k: 'seite', label: 'Seite (Aktiva oder Passiva)', typ: 'text' }, { k: 'position', label: 'Position', typ: 'text' }, { k: 'art', label: 'Art (lang, kurz, eigen)', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [F.einheit, F.dec, { k: 'kennzahlen', typ: 'bool', label: 'Kennzahlen berechnen und zeigen', std: true }],
    plaene: [['std', 'Aktiva, Passiva, Kennzahlen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Eigenkapitalquote steigt auf 38 %, das Anlagevermögen bleibt langfristig gedeckt', untertitel: 'Bilanzstruktur zum Jahresende in Mio. Euro', quelle: 'Jahresabschluss, Beispieldaten',
      felder: { einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'seite', label: 'Seite', typ: 'text' }, { k: 'position', label: 'Position', typ: 'text' }, { k: 'art', label: 'Art', typ: 'text' }, { k: 'a', label: '2024', typ: 'zahl' }, { k: 'b', label: '2025', typ: 'zahl' }],
        zeilen: [['Aktiva', 'Sachanlagen', 'lang', 820, 860], ['Aktiva', 'Finanzanlagen', 'lang', 310, 340], ['Aktiva', 'Vorräte', 'kurz', 260, 240], ['Aktiva', 'Forderungen', 'kurz', 390, 420], ['Aktiva', 'Flüssige Mittel', 'kurz', 120, 190],
          ['Passiva', 'Eigenkapital', 'eigen', 640, 780], ['Passiva', 'Rückstellungen', 'lang', 280, 290], ['Passiva', 'Langfristige Darlehen', 'lang', 520, 470], ['Passiva', 'Lieferanten', 'kurz', 310, 330], ['Passiva', 'Kurzfristige Kredite', 'kurz', 150, 180]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), P = D.reihen(B, ['seite', 'position', 'art']).slice(-2), ein = D.einheit(B); if (!rows.length || !P.length) return B.warnung('Keine Daten.');
      /* Art und Seite in beiden Sprachen: eigen/equity, kurz/short/current, sonst langfristig; Aktiva/Assets beginnen mit A */
      const artVon = (r) => { const a = String(r.art || '').toLowerCase(); return /eig|equ/.test(a) ? 'eigen' : /kurz|short|curr/.test(a) ? 'kurz' : 'lang'; }, istA = (r) => /^a/i.test(String(r.seite || ''));
      const ART = { lang: [B.t('Langfristig gebunden'), T.series[0]], kurz: [B.t('Kurzfristig'), T.series[1]], eigen: [B.t('Eigenkapital'), T.series[2]] };
      const arten = ['eigen', 'lang', 'kurz'].filter((a) => rows.some((r) => artVon(r) === a));
      B.legende(arten.map((a) => ({ name: ART[a][0], color: ART[a][1], grp: a })));
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), np = P.length, mitK = B.fb('kennzahlen', true), plan = B.plan === 'std';
      if (plan) ['Aktiva', 'Passiva'].concat(mitK ? ['Kennzahlen'] : []).forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const all = [].concat(...P.map((p) => rows.map((r) => GS.num(r[p.k])))), dec = D.dec(B, all), lueck = (p) => D.zellen(rows, [p.k]) > 0; B.luecke(D.zellen(rows, P.map((p) => p.k))); D.meldeNegative(B, all.filter((v) => v < 0).length);
      const sum = (p, f) => GS.sum(rows.filter(f).map((r) => Math.max(0, GS.num(r[p.k])))), tmax = GS.max(P.map((p) => Math.max(sum(p, istA), sum(p, (r) => !istA(r))))) || 1;
      const kopfH = lab * 1.7 * (np > 1 ? 2 : 1), kH = mitK ? sm * 3.2 : 0, H = box.h - kopfH - kH - 8, sc = H / tmax, w = box.w / np, colW = Math.min(200, w * 0.2), top = box.y + kopfH;
      P.forEach((p, pi) => {
        const x0 = box.x + pi * w, xa = x0 + w / 2 - colW - 6, xp = x0 + w / 2 + 6, labW = w / 2 - colW - 6 - 44;
        if (np > 1) B.text({ id: 'per:' + pi, x: x0 + w / 2, y: box.y, anchor: 'middle', text: p.label, size: lab, weight: 700, color: 'title', st: 0, dim: false, ef: 'einblenden' });
        [[true, xa, 'Aktiva', 1], [false, xp, 'Passiva', 2]].forEach(([aktiv, x, name, stN]) => {
          const L = rows.filter((r) => istA(r) === aktiv && GS.num(r[p.k]) > 0), tot = GS.sum(L.map((r) => GS.num(r[p.k]))), st = plan ? stN : 0, zaehler = {}, labs = [], ganz = !rows.some((r) => istA(r) === aktiv && D.fehlt(r[p.k])); /* Anteile nur, wenn die Seite vollständig ist */
          B.text({ id: 'kopf:' + pi + ':' + name, x: x + colW / 2, y: top - lab * 1.5, anchor: 'middle', text: B.t(name), size: lab, weight: 700, color: 'text', st, ord: 0, ef: 'einblenden' });
          let y = top + (tmax - tot) * sc;
          L.forEach((r, i) => {
            const v = GS.num(r[p.k]), a = artVon(r), k = zaehler[a] = (zaehler[a] || 0) + 1, col = GS.mix(ART[a][1], T.c.bg, Math.min(0.6, (k - 1) * 0.22)), h = v * sc, nm = String(r.position);
            const base = { st, ord: i + 1, grp: a, kat: nm, tip: GS.tip(nm + ' (' + p.label + ')', [fz(v, dec, ein), ganz ? B.t(aktiv ? '{p} der Aktiva' : '{p} der Passiva', { p: pz(v / tot) }) : null, ART[a][0]]) };
            B.rect(Object.assign({ id: 's:' + pi + ':' + name + ':' + i, x, y, w: colW, h: Math.max(1, h - 2), fill: col, ef: 'wachsen', ori: 'oben', dl: 0.06 * i, bind: D.cellBind(r, B, p.k) }, base));
            if (h >= sm * 1.4) B.text(Object.assign({ id: 'sv:' + pi + ':' + name + ':' + i, x, y, w: colW, h: h - 2, text: GS.fmt(v, dec), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', ef: 'einblenden', dl: 0.06 * i + 0.15, maxLines: 1 }, base));
            labs.push({ nm, v, y: y + h / 2, cy: y + h / 2, h: lab * 1.25 + sm * 1.3 + 8, base, i });
            y += h;
          });
          stapeln(labs, top - 6, top + H + 10);
          labs.forEach((e) => {
            const tx = aktiv ? x - 30 : x + colW + 30, anchor = aktiv ? 'end' : 'start';
            B.line(Object.assign({ id: 'sl:' + pi + ':' + name + ':' + e.i, x1: aktiv ? x - 4 : x + colW + 4, y1: e.cy, x2: aktiv ? x - 24 : x + colW + 24, y2: e.y, stroke: 'line', sw: 1.5, role: 'connector', ef: 'einblenden', dl: 0.2 }, e.base));
            B.text(Object.assign({ id: 'sn:' + pi + ':' + name + ':' + e.i, x: tx, y: e.y - lab * 1.2, anchor, maxW: labW, text: e.nm, size: lab, color: 'text', ef: 'einblenden', dl: 0.2, maxLines: 1 }, e.base));
            if (ganz) B.text(Object.assign({ id: 'sp:' + pi + ':' + name + ':' + e.i, x: tx, y: e.y + 2, anchor, text: pz(e.v / tot), size: sm, color: 'muted', ef: 'einblenden', dl: 0.25 }, e.base));
          });
        });
        /* mit einer Lücke wären Bilanzsumme und Kennzahlen falsch: dann entfallen sie für diesen Stichtag */
        if (mitK && !lueck(p)) {
          const eig = sum(p, (r) => !istA(r) && artVon(r) === 'eigen'), pas = sum(p, (r) => !istA(r)), langP = sum(p, (r) => !istA(r) && artVon(r) === 'lang'), anl = sum(p, (r) => istA(r) && artVon(r) === 'lang'), uml = sum(p, (r) => istA(r) && artVon(r) === 'kurz'), kurzP = sum(p, (r) => !istA(r) && artVon(r) === 'kurz');
          const teile = [pas ? B.t('Eigenkapitalquote {p}', { p: pz(eig / pas, 0) }) : '', anl ? B.t('Anlagendeckung {p}', { p: pz((eig + langP) / anl, 0) }) : '', kurzP ? B.t('Liquidität dritten Grades {p}', { p: pz(uml / kurzP, 0) }) : ''].filter(Boolean);
          B.text({ id: 'kz:' + pi, x: x0 + 20, y: top + H + 14, w: w - 40, text: teile.join('  ·  '), size: sm, weight: 700, color: 'title', align: 'center', st: plan ? 3 : 0, ord: 0, ef: 'einblenden', maxLines: 2, tip: GS.tip(B.t('Kennzahlen {p}', { p: p.label }), [B.t('Bilanzsumme: {v}', { v: fz(pas, dec, ein) }), B.t('Anlagendeckung: Eigenkapital und langfristiges Fremdkapital im Verhältnis zum Anlagevermögen'), B.t('Liquidität dritten Grades: Umlaufvermögen im Verhältnis zu kurzfristigen Schulden')]) });
          const sa = sum(p, istA); if (Math.abs(sa - pas) > Math.max(sa, pas) * 0.005) B.warnung('Aktiva ({a}) und Passiva ({b}) sind für {p} nicht gleich groß.', { a: GS.fmt(sa, dec), b: GS.fmt(pas, dec), p: p.label });
        }
      });
    }
  });

  /* ================================================================ 180 Unsicherheit als Punkte (Quantil-Punktdiagramm) */
  GS.modul({
    key: 'quantilpunkte', gruppe: 'verteilung', name: 'Unsicherheit als Punkte (Quantil-Punktdiagramm)', symbol: 'abwaegung',
    kurz: 'Eine Prognose als 20, 50 oder 100 gleich wahrscheinliche Ausgänge. Wie oft ein Ziel verfehlt wird, lässt sich abzählen: „In 4 von 20 Fällen liegen wir darunter“. Aus Erwartungswert und Streuung oder aus eigenen Werten.',
    daten: { spalten: [{ k: 'wert', label: 'Eigene Werte (optional, ersetzt Erwartung und Streuung)', typ: 'zahl' }] },
    felder: [{ k: 'mittel', typ: 'zahl', label: 'Erwartungswert', std: 100 }, { k: 'streuung', typ: 'zahl', label: 'Streuung (Standardabweichung)', std: 15 }, { k: 'anzahl', typ: 'auswahl', label: 'Anzahl der Punkte', std: '20', opt: [['20', '20 Ausgänge'], ['50', '50 Ausgänge'], ['100', '100 Ausgänge']] },
      { k: 'ziel', typ: 'zahl', label: 'Zielwert oder Schwelle', std: '' }, { k: 'zielText', typ: 'text', label: 'Bezeichnung der Schwelle', std: 'dem Ziel' }, { k: 'richtung', typ: 'auswahl', label: 'Kritisch ist', std: 'unter', opt: [['unter', 'ein Wert unter der Schwelle'], ['ueber', 'ein Wert über der Schwelle']] }, F.einheit, F.dec],
    plaene: [['std', 'Ausgänge, Schwelle, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In vier von zwanzig Fällen verfehlen wir das Ergebnisziel von 90 Mio. Euro', untertitel: 'Ergebnisprognose 2027 als zwanzig gleich wahrscheinliche Ausgänge, in Mio. Euro', quelle: 'Planungsrechnung, Beispieldaten',
      felder: { mittel: 104, streuung: 16, ziel: 90, einheit: 'Mio. Euro', anzahl: '20' },
      daten: { spalten: [{ k: 'wert', label: 'Eigene Werte (optional)', typ: 'zahl' }], zeilen: [] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), n = +B.f('anzahl', '20') || 20, eig = B.zeilen({ pflicht: ['wert'] }).map((r) => GS.num(r.wert)).sort((a, b) => a - b), box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const mu = B.fn('mittel', 100), sd = Math.max(1e-9, Math.abs(B.fn('streuung', 15)));
      const Q = GS.range(n).map((i) => { const p = (i + 0.5) / n; if (eig.length >= 5) { const pos = p * (eig.length - 1), a = Math.floor(pos); return eig[a] + (eig[Math.min(eig.length - 1, a + 1)] - eig[a]) * (pos - a); } return mu + sd * normInv(p); });
      const hatZiel = !leer(B.f('ziel', '')), ziel = B.fn('ziel', 0), unter = B.f('richtung', 'unter') !== 'ueber', krit = (q) => hatZiel && (unter ? q < ziel : q > ziel), nk = Q.filter(krit).length, dec = D.dec(B, [mu, hatZiel ? ziel : mu].concat(eig.length >= 5 ? eig : []));
      let [lo, hi] = GS.nice(Math.min(Q[0], hatZiel ? ziel : Q[0]), Math.max(Q[n - 1], hatZiel ? ziel : Q[n - 1]), 6);
      const plan = B.plan === 'std'; if (plan) ['Mögliche Ausgänge'].concat(hatZiel ? ['Schwelle', 'Aussage'] : []).forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const zt = B.f('zielText', B.t('dem Ziel'));
      const big = B.fs(GS.FS.zahl), ausH = hatZiel ? big * 1.2 + sm * 1.7 : sm * 1.7, x0 = box.x + 30, x1 = box.x + box.w - 30, top = box.y + ausH + 24, bot = box.y + box.h - sm * 1.9, xsk = GS.lin(lo, hi, x0, x1);
      /* Klassen so legen, dass die Schwelle auf einer Klassengrenze liegt: kritische Punkte stehen sicher auf ihrer Seite */
      const bwV = (Q[n - 1] - Q[0] || 1) / (n <= 20 ? 8 : n <= 50 ? 12 : 17), l0 = hatZiel ? ziel - Math.ceil((ziel - lo) / bwV) * bwV : lo, /* weit entfernte Schwelle: nicht mehr als 2.000 Klassen */ nb = GS.clamp(Math.ceil((hi - l0) / bwV), 1, 2000);
      const cnt = GS.range(nb).map(() => 0), wo = Q.map((q) => { const b = GS.clamp(Math.floor((q - l0) / bwV + (hatZiel && Math.abs(q - ziel) < 1e-9 ? (unter ? 0 : -1e-6) : 0)), 0, nb - 1); return [b, cnt[b]++]; });
      const d = Math.min(xsk(lo + bwV) - xsk(lo), (bot - top - 10) / GS.max(cnt), 110);
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      GS.xWertAchse(B, xsk, bot, GS.ticks(lo, hi, 6), {});
      Q.forEach((q, i) => {
        const cx = xsk(l0 + (wo[i][0] + 0.5) * bwV), cy = bot - d / 2 - 3 - wo[i][1] * d, k = krit(q), base = { ord: i, tip: GS.tip(B.t('Ausgang {i} von {n}', { i: i + 1, n }), [fz(q, Math.max(dec, 1), ein)].concat(k ? [B.t(unter ? 'unter {z}' : 'über {z}', { z: zt })] : [])) };
        B.circle(Object.assign({ id: 'p:' + i, cx, cy, r: d * 0.44, fill: 'primary', st: plan ? 1 : 0, ef: 'wachsen', wvon: 0, dl: 0.6 * i / n }, base));
        if (k) B.circle(Object.assign({ id: 'pk:' + i, cx, cy, r: d * 0.44, fill: T.status.kritisch, stroke: 'text', sw: 2.5, st: plan ? 2 : 0, ef: 'einblenden', dl: 0.3 }, base));
      });
      if (hatZiel) {
        const zx = xsk(ziel), st2 = plan ? 2 : 0, st3 = plan ? 3 : 0;
        B.line({ id: 'ziel', x1: zx, y1: top - 6, x2: zx, y2: bot, stroke: 'text', sw: 3, dash: 'fein', st: st2, ord: 0, ef: 'zeichnen', dim: false });
        B.text({ id: 'zielt', x: zx + (unter ? 10 : -10), y: top - 6, anchor: unter ? 'start' : 'end', text: B.t('Schwelle {v}', { v: fz(ziel, dec, ein) }), size: sm, weight: 700, color: 'text', st: st2, ord: 1, ef: 'einblenden', dim: false });
        const t1 = B.text({ id: 'aus:n', x: box.x, y: box.y, text: B.t('{a} von {n}', { a: nk, n }), size: big, weight: 700, color: nk ? 'negText' : 'posText', st: st3, ord: 0, dim: false, ef: 'einblenden', maxLines: 1 });
        B.text({ id: 'aus:t', x: t1.x + t1.w + 20, y: box.y + big * 0.28, w: box.w - t1.w - 20, text: B.t(nk === 1 ? (unter ? 'Ausgang liegt unter {z} von {v}' : 'Ausgang liegt über {z} von {v}') : (unter ? 'Ausgängen liegen unter {z} von {v}' : 'Ausgängen liegen über {z} von {v}'), { z: zt, v: fz(ziel, dec, ein) }), size: lab, color: 'text', st: st3, ord: 1, dim: false, ef: 'einblenden', maxLines: 2 });
      }
      const q5 = Q[Math.max(0, Math.round(n * 0.05) - 1 + (n >= 20 ? 1 : 0))], q95 = Q[Math.min(n - 1, Math.round(n * 0.95) - 1)], med = n % 2 ? Q[(n - 1) / 2] : (Q[n / 2 - 1] + Q[n / 2]) / 2;
      B.text({ id: 'aus:s', x: box.x, y: box.y + (hatZiel ? big * 1.2 : 0), w: box.w, text: B.t('Mittlerer Ausgang {m}, neun von zehn Ausgängen zwischen {a} und {b}. Jeder Punkt ist gleich wahrscheinlich.', { m: fz(med, dec, ein), a: GS.fmt(q5, dec), b: GS.fmt(q95, dec) }), size: sm, color: 'muted', st: plan && hatZiel ? 3 : 0, ord: 2, dim: false, ef: 'einblenden', maxLines: 1 });
    }
  });

  /* ================================================================ 181 Verweildauer (Überlebenskurve) */
  GS.modul({
    key: 'verweildauer', gruppe: 'verteilung', name: 'Verweildauer je Gruppe (Überlebenskurve)', symbol: 'frist',
    kurz: 'Welcher Anteil nach welcher Zeit noch dabei ist: Treppenkurve nach Kaplan-Meier je Gruppe, Median als Markierung, noch laufende Fälle als Striche und die Zahl der Beobachteten unter der Achse.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'zeit', label: 'Zeit', typ: 'zahl' }, { k: 'abgaenge', label: 'Abgänge zu dieser Zeit', typ: 'zahl' }, { k: 'laufend', label: 'Noch laufend ausgeschieden', typ: 'zahl' }] },
    felder: [{ k: 'zeitEinheit', typ: 'text', label: 'Zeiteinheit', std: 'Monate' }, { k: 'tabelle', typ: 'bool', label: 'Zahl der noch Beobachteten zeigen', std: true }, { k: 'median', typ: 'bool', label: 'Median markieren', std: true }],
    plaene: [['reihe', 'Je Gruppe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Kunden mit Beratungsgespräch bleiben im Mittel doppelt so lange wie Kunden ohne', untertitel: 'Anteil der Sparpläne, die nach Abschluss noch laufen, in %', quelle: 'Vertragsbestand, Beispieldaten',
      felder: { zeitEinheit: 'Monate' },
      daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'zeit', label: 'Monat', typ: 'zahl' }, { k: 'abgaenge', label: 'Kündigungen', typ: 'zahl' }, { k: 'laufend', label: 'Noch laufend', typ: 'zahl' }],
        zeilen: [['Mit Beratung', 3, 14, 0], ['Mit Beratung', 6, 22, 6], ['Mit Beratung', 12, 38, 12], ['Mit Beratung', 18, 31, 18], ['Mit Beratung', 24, 40, 25], ['Mit Beratung', 30, 28, 30], ['Mit Beratung', 36, 22, 114],
          ['Ohne Beratung', 3, 52, 0], ['Ohne Beratung', 6, 61, 8], ['Ohne Beratung', 12, 74, 14], ['Ohne Beratung', 18, 48, 16], ['Ohne Beratung', 24, 35, 20], ['Ohne Beratung', 30, 20, 18], ['Ohne Beratung', 36, 12, 22]] }
    },
    build(g, B) {
      const T = B.T, alleZ = B.zeilen(), rows = alleZ.filter((r) => !D.fehlt(r.zeit) && !(D.fehlt(r.abgaenge) && D.fehlt(r.laufend))), lab = B.fs('label'), sm = B.fs('klein'); if (!rows.length) return B.warnung('Keine Daten.');
      /* Abgänge oder Laufende allein dürfen leer bleiben (niemand); ohne Zeit oder ohne beides sagt die Zeile nichts */
      B.luecke(alleZ.length - rows.length);
      const alle = B.t('Alle'), namen = []; rows.forEach((r) => { const k = String(r.gruppe || alle); if (!namen.includes(k)) namen.push(k); });
      const G = namen.map((nm, j) => {
        const L = rows.filter((r) => String(r.gruppe || alle) === nm).map((r) => ({ t: GS.num(r.zeit), d: Math.max(0, GS.num(r.abgaenge)), c: Math.max(0, GS.num(r.laufend)), r })).sort((a, b) => a.t - b.t)
          /* gleicher Zeitpunkt: ein gemeinsamer Schritt, alle zählen noch als beobachtet, Abgänge vor Ausgeschiedenen */
          .reduce((o, x) => { const l = o[o.length - 1]; if (l && l.t === x.t) { l.d += x.d; l.c += x.c; } else o.push(x); return o; }, []);
        const n0 = GS.sum(L.map((x) => x.d + x.c)); let n = n0, s = 1; const P = [];
        L.forEach((x) => { const vor = s; if (n > 0 && x.d > 0) s *= 1 - x.d / n; P.push({ t: x.t, vor, s, n, d: x.d, c: x.c, r: x.r }); n -= x.d + x.c; });
        const m = P.find((p) => p.s <= 0.5);
        return { nm, j, color: B.ser(j), P, n0, med: m ? m.t : null, risiko: (t) => n0 - GS.sum(L.filter((x) => x.t < t).map((x) => x.d + x.c)) };
      });
      if (G.length > 1) B.legende(G.map((q) => ({ name: q.nm, color: q.color, grp: q.nm, marker: 'linie' })));
      const tmax = GS.max(rows.map((r) => GS.num(r.zeit))), [, hi] = GS.nice(0, tmax, 6), ze = String(B.f('zeitEinheit', B.t('Monate'))), zeD = GS.inhalt === 'de' && /e$/.test(ze) ? ze + 'n' : ze, mitTab = B.fb('tabelle', true), tabH = mitTab ? sm * 1.5 * (G.length + 1) + 6 : 0;
      const endW = Math.min(B.box.w * 0.2, GS.max(G.map((q) => GS.textW(q.nm, sm, 400, T))) + 40);
      const Z = xyRahmen(B, 0, hi, 0, 100, { yTitel: B.t('Anteil noch dabei in %'), xTitel: B.t('Zeit in {e}', { e: zeD }), rechts: endW, unten: tabH }), plan = B.plan === 'reihe', ends = [];
      G.forEach((q, j) => {
        const st = plan ? j + 1 : 0, base = { st, ord: j, grp: q.nm, kat: q.nm }; if (plan) B.schritt(j + 1, q.nm);
        const pts = [[Z.xsk(0), Z.ysk(100)]]; q.P.forEach((p) => { pts.push([Z.xsk(p.t), Z.ysk(p.vor * 100)], [Z.xsk(p.t), Z.ysk(p.s * 100)]); });
        const letzt = q.P[q.P.length - 1];
        B.poly(Object.assign({ id: 'k:' + j, pts, stroke: q.color, sw: 5, ef: 'zeichnen', cap: 'round', tip: GS.tip(q.nm, [B.t('{n} beobachtet', { n: GS.fmt(q.n0) }), q.med != null ? B.t('Median: {v} {e}', { v: GS.fmt(q.med), e: ze }) : B.t('Median nicht erreicht')]) }, base));
        q.P.forEach((p, i) => {
          if (p.c > 0) B.line(Object.assign({ id: 'c:' + j + ':' + i, x1: Z.xsk(p.t), y1: Z.ysk(p.s * 100) - 11, x2: Z.xsk(p.t), y2: Z.ysk(p.s * 100) + 11, stroke: q.color, sw: 2.5, ef: 'einblenden', dl: 0.6 }, base));
          B.circle(Object.assign({ id: 'h:' + j + ':' + i, cx: Z.xsk(p.t), cy: Z.ysk(p.s * 100), r: 16, hit: true, bind: D.cellBind(p.r, B, 'abgaenge'), tip: GS.tip(B.t('{g} nach {t} {e}', { g: q.nm, t: GS.fmt(p.t), e: zeD }), [B.t('{p} noch dabei', { p: pz(p.s) }), B.t('{d} Abgänge bei {n} Beobachteten', { d: GS.fmt(p.d), n: GS.fmt(p.n) })].concat(p.c ? [B.t('{c} noch laufend ausgeschieden', { c: GS.fmt(p.c) })] : [])) }, base));
        });
        if (B.fb('median', true) && q.med != null) {
          const mx = Z.xsk(q.med), my = Z.ysk(50);
          B.poly(Object.assign({ id: 'm:' + j, pts: [[Z.x0, my], [mx, my], [mx, Z.bot]], stroke: q.color, sw: 2, dash: 'fein', ef: 'zeichnen', dl: 0.7 }, base));
          const nahRand = mx > Z.x1 - 240;
          B.text(Object.assign({ id: 'mt:' + j, x: mx + (nahRand ? -8 : 8), anchor: nahRand ? 'end' : 'start', y: Z.bot - sm * 1.5 - j * sm * 1.35, text: B.t('Median {v} {e}', { v: GS.fmt(q.med), e: ze }), size: sm, weight: 700, color: GS.textFarbe(q.color, T), ef: 'einblenden', dl: 0.9 }, base));
        }
        ends.push({ q, st, y: Z.ysk(letzt.s * 100), cy: Z.ysk(letzt.s * 100), h: lab * 1.3 + sm * 1.3, x: Z.xsk(letzt.t), s: letzt.s });
      });
      GS.entzerren(ends, Z.top, Z.bot);
      ends.forEach((e) => { const c = GS.textFarbe(e.q.color, T), base = { st: e.st, ord: 3, grp: e.q.nm };
        B.circle(Object.assign({ id: 'e:' + e.q.j, cx: e.x, cy: e.cy, r: 8, fill: e.q.color, ef: 'wachsen', wvon: 0, dl: 0.8 }, base));
        B.text(Object.assign({ id: 'ev:' + e.q.j, x: e.x + 16, y: e.y - lab * 1.15, text: pz(e.s, 0), size: lab, weight: 700, color: c, ef: 'einblenden', dl: 0.85 }, base));
        B.text(Object.assign({ id: 'en:' + e.q.j, x: e.x + 16, y: e.y + 2, w: endW - 20, text: e.q.nm, size: sm, color: c, ef: 'einblenden', dl: 0.9, maxLines: 2 }, base)); });
      if (mitTab) {
        const ty = Z.bot + sm * 1.7 + sm * 1.75;
        const nb = B.t('Noch beobachtet');
        B.text({ id: 'tabk', x: Z.x0, y: ty, text: nb, size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
        const kw = GS.textW(nb, sm, 400, T) + 20;
        G.forEach((q, j) => Z.xt.forEach((t, i) => { const x = Z.xsk(t); if (x < Z.x0 + kw && j === 0 && false) return; B.text({ id: 'tab:' + j + ':' + i, x, y: ty + (j + 1) * sm * 1.5, anchor: i === 0 ? 'start' : 'middle', text: GS.fmt(Math.max(0, q.risiko(t)), 0), size: sm, color: GS.textFarbe(q.color, T), st: plan ? j + 1 : 0, ord: 4, grp: q.nm, ef: 'einblenden', dl: 0.5 }); }));
      }
    }
  });

  /* ================================================================ 182 Verbundene Streuung */
  GS.modul({
    key: 'pfadstreuung', gruppe: 'verteilung', name: 'Weg zweier Kennzahlen durch die Zeit (verbundene Streuung)', symbol: 'kennzahl',
    kurz: 'Zwei Kennzahlen als Punkt je Zeitpunkt, in zeitlicher Folge verbunden: zeigt Schleifen, Umkehrungen und Phasen, die zwei getrennte Linien verbergen. Richtungspfeile, Wendepunkte beschriftet, baut sich Punkt für Punkt auf.',
    daten: { spalten: [{ k: 'label', label: 'Zeitpunkt', typ: 'text' }, { k: 'x', label: 'Kennzahl waagerecht', typ: 'zahl' }, { k: 'y', label: 'Kennzahl senkrecht', typ: 'zahl' }], pflicht: ['x', 'y'] },
    felder: [{ k: 'xTitel', typ: 'text', label: 'Titel der waagerechten Achse', std: '' }, { k: 'yTitel', typ: 'text', label: 'Titel der senkrechten Achse', std: '' }, { k: 'beschriftung', typ: 'auswahl', label: 'Beschriften', std: 'wende', opt: [['wende', 'Anfang, Ende und Wendepunkte'], ['alle', 'Alle Punkte'], ['enden', 'Nur Anfang und Ende']] }, { k: 'null', typ: 'bool', label: 'Achsen bei null beginnen', std: false }],
    plaene: [['punkt', 'Punkt für Punkt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Erst stiegen die Kosten ohne Wirkung, seit 2023 sinken Kosten und Ausfälle zugleich', untertitel: 'Betriebskosten und Ausfallzeit der Kernsysteme je Jahr', quelle: 'IT-Controlling, Beispieldaten',
      felder: { xTitel: 'Betriebskosten in Mio. Euro', yTitel: 'Ausfallzeit in Stunden' },
      daten: { spalten: [{ k: 'label', label: 'Jahr', typ: 'text' }, { k: 'x', label: 'Betriebskosten', typ: 'zahl' }, { k: 'y', label: 'Ausfallzeit', typ: 'zahl' }],
        zeilen: [['2018', 41, 62], ['2019', 44, 66], ['2020', 49, 64], ['2021', 55, 58], ['2022', 60, 49], ['2023', 61, 37], ['2024', 57, 28], ['2025', 52, 21], ['2026', 48, 17]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), n = rows.length, lab = B.fs('label'), sm = B.fs('klein'); if (n < 2) return B.warnung('Mindestens zwei Punkte nötig.');
      const X = rows.map((r) => GS.num(r.x)), Y = rows.map((r) => GS.num(r.y)), L = rows.map((r) => String(r.label == null ? '' : r.label)), nul = B.fb('null', false);
      const rand = (a) => { const lo = GS.min(a), hi = GS.max(a), p = (hi - lo || 1) * 0.1; return GS.nice(nul ? Math.min(0, lo) : lo - p, hi + p, 6); };
      const [xl, xh] = rand(X), [yl, yh] = rand(Y), Z = xyRahmen(B, xl, xh, yl, yh, { xTitel: B.f('xTitel', ''), yTitel: B.f('yTitel', ''), rechts: 30 }), plan = B.plan === 'punkt';
      const P = rows.map((r, i) => [Z.xsk(X[i]), Z.ysk(Y[i])]), hell = GS.mix(T.c.primary, T.c.bg, 0.62), farbe = (i) => GS.mix(hell, T.c.primary, n > 1 ? i / (n - 1) : 1);
      const art = B.f('beschriftung', 'wende'), zeige = (i) => { if (i === 0 || i === n - 1 || art === 'alle') return true; if (art === 'enden') return false; const vx = Math.sign(X[i] - X[i - 1]), nx = Math.sign(X[i + 1] - X[i]), vy = Math.sign(Y[i] - Y[i - 1]), ny = Math.sign(Y[i + 1] - Y[i]); return (vx && nx && vx !== nx) || (vy && ny && vy !== ny); };
      for (let i = 1; i < n; i++) {
        const a = P[i - 1], b = P[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), st = plan ? i + 1 : 0, base = { st, ord: i };
        B.line(Object.assign({ id: 'seg:' + i, x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: farbe(i), sw: 4, cap: 'round', ef: 'zeichnen' }, base));
        if (len >= 64) { const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, mx = (a[0] + b[0]) / 2 + ux * 9, my = (a[1] + b[1]) / 2 + uy * 9, s = 11;
          B.poly(Object.assign({ id: 'pf:' + i, pts: [[mx, my], [mx - ux * s * 1.7 - uy * s, my - uy * s * 1.7 + ux * s], [mx - ux * s * 1.7 + uy * s, my - uy * s * 1.7 - ux * s]], fill: farbe(i), stroke: null, ef: 'einblenden', dl: 0.35 }, base)); }
      }
      const belegt = P.map((p) => ({ x: p[0] - 14, y: p[1] - 14, w: 28, h: 28 })), bereich = { x: Z.x0, y: Z.top - sm, w: Z.x1 - Z.x0 + 24, h: Z.bot - Z.top + sm };
      rows.forEach((r, i) => {
        const p = P[i], ende = i === n - 1, st = plan ? i + 1 : 0, base = { st, ord: i + 0.5, kat: L[i], tip: GS.tip(L[i], [(B.f('xTitel', '') || B.t('Waagerecht')) + ': ' + GS.fmt(X[i]), (B.f('yTitel', '') || B.t('Senkrecht')) + ': ' + GS.fmt(Y[i])]) }; if (plan) B.schritt(i + 1, L[i]);
        B.circle(Object.assign({ id: 'p:' + i, cx: p[0], cy: p[1], r: ende ? 13 : 9, fill: i === 0 ? 'bg' : farbe(i), stroke: farbe(i), sw: 3.5, ef: 'wachsen', wvon: 0, dl: 0.25, bind: D.cellBind(r, B, 'y') }, base));
        if (zeige(i) && L[i]) { const fett = i === 0 || ende, tw = GS.textW(L[i], fett ? lab : sm, fett ? 700 : 400, T) + 4, th = (fett ? lab : sm) * 1.25, k = S.platziere(belegt, S.umMarke(p[0], p[1], ende ? 13 : 9, tw, th, ['o', 'r', 'l', 'u']), bereich);
          B.text(Object.assign({ id: 'pt:' + i, x: k.x, y: k.y, text: L[i], size: fett ? lab : sm, weight: fett ? 700 : 400, color: fett ? 'text' : 'muted', ef: 'einblenden', dl: 0.35 }, base)); }
      });
    }
  });

  /* ================================================================ 183 Geordnete Farbmatrix mit Gruppenbaum */
  GS.modul({
    key: 'clustermatrix', gruppe: 'verteilung', name: 'Geordnete Farbmatrix mit Gruppenbaum (Cluster-Heatmap)', symbol: 'daten',
    kurz: 'Zeilen und Spalten einer Tabelle werden automatisch nach Ähnlichkeit sortiert; der Baum am Rand zeigt, was zusammengehört. Macht Muster in großen Tabellen sichtbar, die in der Ausgangsreihenfolge verborgen bleiben.',
    daten: { spalten: [{ k: 'zeile', label: 'Zeile', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'gruppen', typ: 'zahl', label: 'Anzahl der Gruppen', std: 3 }, { k: 'normiere', typ: 'bool', label: 'Je Spalte vergleichen (Spalten angleichen)', std: true }, { k: 'spaltenbaum', typ: 'bool', label: 'Auch Spalten sortieren', std: true }, F.einheit, F.dec],
    plaene: [['std', 'Werte, Baum, Gruppen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Gruppen von Standorten: digital stark, im Service stark und mit Nachholbedarf', untertitel: 'Bewertung der Standorte je Kriterium von 0 bis 100, nach Ähnlichkeit sortiert', quelle: 'Standortvergleich, Beispieldaten',
      felder: { gruppen: 3 },
      daten: { spalten: [{ k: 'zeile', label: 'Standort', typ: 'text' }, { k: 'a', label: 'Onlinequote', typ: 'zahl' }, { k: 'b', label: 'App-Nutzung', typ: 'zahl' }, { k: 'c', label: 'Beratung', typ: 'zahl' }, { k: 'd', label: 'Erreichbarkeit', typ: 'zahl' }, { k: 'e', label: 'Zufriedenheit', typ: 'zahl' }, { k: 'f', label: 'Kosten­quote', typ: 'zahl' }],
        zeilen: [['Hamburg', 82, 78, 55, 60, 71, 48], ['Kassel', 41, 38, 52, 49, 50, 44], ['München', 85, 81, 61, 58, 74, 52], ['Leipzig', 52, 49, 84, 88, 86, 63], ['Bremen', 38, 35, 47, 52, 46, 41], ['Köln', 79, 83, 58, 62, 70, 50], ['Dresden', 48, 51, 86, 82, 84, 66], ['Erfurt', 44, 40, 50, 45, 49, 39], ['Münster', 55, 53, 80, 85, 88, 61], ['Berlin', 88, 86, 52, 55, 69, 54]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.reihen(B), nr = rows.length, nc = R.length, ein = D.einheit(B); if (nr < 3 || nc < 2) return B.warnung('Mindestens drei Zeilen und zwei Zahlenspalten nötig.');
      const M = rows.map((r) => R.map((s) => GS.zahlLesen(r[s.k]))), alleM = [].concat(...M).filter((v) => v != null), dec = D.dec(B, alleM), norm = B.fb('normiere', true), sm = B.fs('klein'), lab = B.fs('label');
      /* leere Zelle: das Feld bleibt frei; für die Ähnlichkeit gilt dort der Durchschnitt der Spalte */
      B.luecke(nr * nc - alleM.length); if (!alleM.length) return;
      const sp = R.map((s, c) => { const v = M.map((m) => m[c]).filter((x) => x != null), mu = v.length ? GS.sum(v) / v.length : 0, sd = Math.sqrt(GS.sum(v.map((x) => (x - mu) * (x - mu))) / (v.length || 1)) || 1; return { mu, sd, lo: GS.min(v), hi: GS.max(v) }; });
      const gl = GS.min(alleM), gh = GS.max(alleM), Zm = M.map((m) => m.map((w, c) => [w == null ? sp[c].mu : w, c]).map(([v, c]) => (norm ? (v - sp[c].mu) / sp[c].sd : (gh > gl ? (v - gl) / (gh - gl) * 4 - 2 : 0))));
      const baumZ = gruppiere(Zm), ordZ = blaetter(baumZ), mitSp = B.fb('spaltenbaum', true) && nc > 2, baumS = mitSp ? gruppiere(R.map((s, c) => Zm.map((z) => z[c]))) : null, ordS = baumS ? blaetter(baumS) : GS.range(nc);
      const k = GS.clamp(Math.round(B.fn('gruppen', 3)), 1, Math.min(8, nr)), gruppen = schneide(baumZ, k), gVon = {}; gruppen.forEach((n, gi) => blaetter(n).forEach((i) => { gVon[i] = gi; }));
      if (k > 1) B.legende(gruppen.map((n, gi) => ({ name: B.t('Gruppe {n} ({m})', { n: gi + 1, m: blaetter(n).length }), color: B.ser(gi), grp: 'g' + gi })));
      const box = B.box, plan = B.plan === 'std'; if (plan) ['Werte', 'Ähnlichkeit', 'Gruppen'].slice(0, k > 1 ? 3 : 2).forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const dw = Math.min(170, box.w * 0.11), nameW = Math.min(box.w * 0.2, GS.max(rows.map((r) => GS.textW(String(r.zeile), sm, 400, T))) + 18), dh = mitSp ? 64 : 0, gap = k > 1 ? 10 : 0;
      const katH = GS.max(R.map((s) => B.mass(s.label, sm, 400, Math.max(60, (box.w - dw - nameW - 16) / nc - 8)).h)) + 12, skH = sm * 1.9;
      const hx = box.x + dw + 16, hy = box.y + dh, hw = box.w - dw - 16 - nameW, hh = box.h - dh - katH - skH, cw = hw / nc, ch = (hh - gap * (k - 1)) / nr;
      const yPos = {}; let y = hy, vg = gVon[ordZ[0]]; ordZ.forEach((i) => { if (gVon[i] !== vg) { y += gap; vg = gVon[i]; } yPos[i] = y; y += ch; });
      const zeigen = ch >= sm * 1.2 && cw >= GS.max(alleM.map((v) => GS.textW(GS.fmt(v, dec), sm, 400, T))) + 8;
      ordZ.forEach((i, oi) => {
        const r = rows[i], gi = gVon[i], nm = String(r.zeile);
        ordS.forEach((c, oc) => { if (M[i][c] == null) return; const f = GS.clamp((Zm[i][c] + 2) / 4, 0, 1), fill = stufe(T.seq, f), base = { st: plan ? 1 : 0, ord: oi + oc * 0.1, kat: nm, tip: GS.tip(nm, [R[c].label + ': ' + fz(M[i][c], dec, ein), norm ? B.t(Zm[i][c] >= 0 ? 'über dem Durchschnitt der Spalte ({v})' : 'unter dem Durchschnitt der Spalte ({v})', { v: GS.fmt(sp[c].mu, dec) }) : '', k > 1 ? B.t('Gruppe {n}', { n: gi + 1 }) : '']) };
          B.rect(Object.assign({ id: 'z:' + i + ':' + c, x: hx + oc * cw + 1, y: yPos[i] + 1, w: cw - 2, h: ch - 2, fill, ef: 'einblenden', dl: 0.015 * (oi + oc), bind: D.cellBind(r, B, R[c].k) }, base));
          if (zeigen) B.text(Object.assign({ id: 'zt:' + i + ':' + c, x: hx + oc * cw, y: yPos[i], w: cw, h: ch, text: GS.fmt(M[i][c], dec), size: sm, color: GS.auf(fill, T), align: 'center', va: 'middle', ef: 'einblenden', dl: 0.015 * (oi + oc) + 0.05, maxLines: 1 }, base)); });
        B.text({ id: 'zn:' + i, x: hx + hw + 12, y: yPos[i] + ch / 2, vAnchor: 'middle', maxW: nameW - 12, text: nm, size: sm, color: 'text', st: plan ? 1 : 0, ord: oi, kat: nm, ef: 'einblenden', maxLines: 1, bind: D.cellBind(r, B, 'zeile') });
        if (k > 1) B.rect({ id: 'gb:' + i, x: hx - 12, y: yPos[i] + 1, w: 7, h: ch - 2, fill: B.ser(gi), st: plan ? 3 : 0, ord: gi, grp: 'g' + gi, ef: 'einblenden', tip: GS.tip(B.t('Gruppe {n}', { n: gi + 1 }), blaetter(gruppen[gi]).map((q) => String(rows[q].zeile))) });
      });
      ordS.forEach((c, oc) => B.text({ id: 'sn:' + c, role: 'achse', x: hx + oc * cw + 4, y: hy + hh + 8, w: cw - 8, text: R[c].label, size: sm, color: 'muted', align: 'center', st: plan ? 1 : 0, ord: oc, ef: 'einblenden', maxLines: 2 }));
      /* Bäume: Zeilen links, Spalten oben */
      const hmaxZ = baumZ.h || 1, st2 = plan ? 2 : 0;
      const zeichne = (nd, tiefe) => {
        if (!nd.l) return { p: yPos[nd.i] + ch / 2, q: hx - 16 - (k > 1 ? 0 : 0) };
        const a = zeichne(nd.l, tiefe + 1), b = zeichne(nd.r, tiefe + 1), q = hx - 16 - dw * 0.94 * nd.h / hmaxZ, gi = gruppen.findIndex((gr) => { const bl = blaetter(gr), me = blaetter(nd); return me.every((i) => bl.includes(i)); });
        B.poly({ id: 'bz:' + (zeichne.n = (zeichne.n || 0) + 1), pts: [[a.q, a.p], [q, a.p], [q, b.p], [b.q, b.p]], stroke: gi >= 0 && k > 1 ? GS.textFarbe(B.ser(gi), T) : 'lineStrong', sw: 2, st: st2, ord: tiefe, ef: 'zeichnen', dl: Math.max(0, 0.5 - tiefe * 0.08), role: 'connector' });
        return { p: (a.p + b.p) / 2, q };
      };
      zeichne(baumZ, 0);
      if (baumS) { const hmaxS = baumS.h || 1, xPos = {}; ordS.forEach((c, oc) => { xPos[c] = hx + oc * cw + cw / 2; });
        const zs = (nd, tiefe) => { if (!nd.l) return { p: xPos[nd.i], q: hy - 6 }; const a = zs(nd.l, tiefe + 1), b = zs(nd.r, tiefe + 1), q = hy - 6 - (dh - 12) * nd.h / hmaxS;
          B.poly({ id: 'bs:' + (zs.n = (zs.n || 0) + 1), pts: [[a.p, a.q], [a.p, q], [b.p, q], [b.p, b.q]], stroke: 'lineStrong', sw: 2, st: st2, ord: tiefe, ef: 'zeichnen', dl: Math.max(0, 0.5 - tiefe * 0.08), role: 'connector' }); return { p: (a.p + b.p) / 2, q }; };
        zs(baumS, 0); }
      /* Farbskala */
      const sy = hy + hh + katH + 6, sw0 = 34;
      const skl = norm ? B.t('niedrig in der Spalte') : B.t('niedrig');
      B.text({ id: 'skl', x: hx, y: sy + 8, vAnchor: 'middle', text: skl, size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      const sx = hx + GS.textW(skl, sm, 400, T) + 12;
      GS.range(7).forEach((i) => B.rect({ id: 'sk:' + i, x: sx + i * sw0, y: sy, w: sw0 - 1, h: 16, fill: stufe(T.seq, i / 6), st: 0, dim: false, ef: 'einblenden' }));
      B.text({ id: 'skh', x: sx + 7 * sw0 + 12, y: sy + 8, vAnchor: 'middle', text: B.t('hoch'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      void lab;
    }
  });
})();
