/* vizfoo · Module: Verteilungen, Zusammenhänge und Sensitivitäten (10)
   Kohorten, Pareto, Regelkarte, Korrelation, Konfidenzintervalle, Effizienzgrenze, Zwei-Wege-Sensitivität, Sunburst, Polaritätsprofil, Kapazität. */
'use strict';

(() => {
  const S = GS.S;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const dez = (B, vals) => (B.f('dec', '') === '' || B.f('dec', '') == null ? GS.decFor(vals) : B.fn('dec', 0));
  const leer = (v) => v === '' || v == null;
  /* Zahlen in Textfeldern für englische Inhalte: 1.200 als 1,200 und 95 % als 95% zeigen */
  const zahlText = (s) => (GS.inhalt === 'en' ? String(s).replace(/^(\d{1,3})((?:\.\d{3})+)$/, (a, x, y) => x + y.replace(/\./g, ',')).replace(/(\d) %/g, '$1%') : String(s));
  /* Farbe aus einer Stufenpalette für einen Anteil 0 bis 1 */
  const stufe = (pal, f) => { f = GS.clamp(f, 0, 1); const p = f * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(p)); return GS.mix(pal[i], pal[i + 1], p - i); };
  GS.A = { stufe };

  /* ================================================================ 100 Kohortenanalyse */
  GS.modul({
    key: 'kohorte', gruppe: 'verteilung', name: 'Kohortenanalyse mit Verlaufskurven', symbol: 'kennzahl',
    kurz: 'Dreieck aus Kohorten und Perioden mit Farbstufen, Durchschnittszeile und daneben die Verlaufskurve jeder Kohorte gegen den Durchschnitt.',
    daten: { spalten: [{ k: 'kohorte', label: 'Kohorte', typ: 'text' }, { k: 'groesse', label: 'Größe', typ: 'zahl' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'anteil', typ: 'bool', label: 'Werte als Anteil der Größe umrechnen', std: false }, { k: 'einheit', typ: 'text', label: 'Einheit', std: '%' }, F.dec, { k: 'hebe', typ: 'text', label: 'Kohorte hervorheben', std: '' }, { k: 'kurven', typ: 'bool', label: 'Verlaufskurven zeigen', std: true }],
    plaene: [['zeile', 'Kohorte für Kohorte'], ['spalte', 'Periode für Periode'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Neue Beschäftigte melden Phishing nach der Einführungsschulung deutlich länger zuverlässig', untertitel: 'Anteil der Beschäftigten je Einstellungsquartal, die im jeweiligen Quartal nach Eintritt eine Testmail gemeldet haben, in %', quelle: 'Phishing-Simulation, Beispieldaten', felder: { hebe: 'Q1 2026' },
      daten: { spalten: [{ k: 'kohorte', label: 'Eintritt', typ: 'text' }, { k: 'groesse', label: 'Personen', typ: 'zahl' }].concat(GS.range(7).map((i) => ({ k: 'q' + i, label: 'Q+' + i, typ: 'zahl' }))),
        zeilen: [['Q3 2024', 84, 61, 48, 41, 36, 33, 31, 30], ['Q4 2024', 72, 63, 51, 44, 40, 37, 35, ''], ['Q1 2025', 95, 66, 55, 49, 45, 42, '', ''], ['Q2 2025', 88, 70, 61, 55, 52, '', '', ''], ['Q3 2025', 102, 74, 66, 61, '', '', '', ''], ['Q4 2025', 77, 79, 72, '', '', '', '', ''], ['Q1 2026', 110, 83, '', '', '', '', '', '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), P = B.reihen(['groesse']); if (!rows.length || P.length < 2) return B.warnung('Mindestens zwei Perioden nötig.');
      const lab = B.fs('label'), sm = B.fs('klein'), ein = B.f('einheit', '%'), anteil = B.fb('anteil'), hebe = B.f('hebe', ''), kurven = B.fb('kurven', true);
      const V = rows.map((r) => P.map((p) => { const v = GS.zahlLesen(r[p.k]), n = GS.zahlLesen(r.groesse); return v == null ? null : !anteil ? v : n > 0 ? v / n * 100 : null; }));
      /* leere Perioden sind Zukunft und damit keine Lücke; eine fehlende Größe wird gemeldet, wenn andere Zeilen eine haben */
      const ohneG = rows.filter((r) => GS.zahlLesen(r.groesse) == null).length; if (ohneG < rows.length || anteil) B.luecke(ohneG);
      const alle = [].concat(...V).filter((v) => v != null), lo = GS.min(alle), hi = GS.max(alle), d = dez(B, alle);
      if (!alle.length) return B.warnung('Keine Daten.');
      /* Durchschnitt je Periode: nach Größe der Kohorten gewichtet, wenn alle eine Größe haben, sonst einfach */
      const G = rows.map((r) => GS.num(r.groesse)), gewichtet = G.every((x) => x > 0);
      const mittel = P.map((_, j) => { const c = GS.range(rows.length).filter((i) => V[i][j] != null), w = c.map((i) => (gewichtet ? G[i] : 1)); return c.length ? GS.sum(c.map((i, q) => V[i][j] * w[q])) / GS.sum(w) : null; });
      if (hebe && !rows.some((r) => String(r.kohorte) === hebe)) B.warnung('Kohorte „{k}“ kommt in den Daten nicht vor.', { k: hebe });
      const box = B.box, kW = kurven ? box.w * 0.34 : 0, gW = box.w - kW - (kurven ? 60 : 0), labW = 190, nW = 110, kopf = lab * 1.8;
      const cw = (gW - labW - nW) / P.length, rh = Math.min(76, (box.h - kopf - lab * 2.2) / (rows.length + 1)), x0 = box.x + labW + nW, y0 = box.y + kopf;
      const plan = B.plan; if (plan === 'zeile') rows.forEach((r, i) => B.schritt(i + 1, String(r.kohorte))); if (plan === 'spalte') P.forEach((p, j) => B.schritt(j + 1, p.label));
      B.text({ id: 'h:k', x: box.x, y: box.y, text: (B.spalten()[0] || {}).label || B.t('Kohorte'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'h:n', x: box.x + labW, y: box.y, w: nW - 16, text: (B.spalten()[1] || {}).label || B.t('Größe'), size: sm, weight: 700, color: 'muted', align: 'right', st: 0, dim: false });
      P.forEach((p, j) => B.text({ id: 'h:' + j, x: x0 + j * cw, y: box.y, w: cw, text: p.label, size: sm, weight: 700, color: 'muted', align: 'center', st: plan === 'spalte' ? j + 1 : 0, dim: false }));
      const zelle = (id, x, y, v, base, fett) => {
        const f = hi > lo ? (v - lo) / (hi - lo) : 0.5, col = stufe(T.seq.slice(1), f);
        B.rect(Object.assign({}, base, { id, x: x + 2, y: y + 2, w: cw - 4, h: rh - 4, fill: col, rx: 2, ef: 'einblenden' }));
        B.text(Object.assign({}, base, { id: id + ':t', x, y, w: cw, h: rh, text: GS.fmt(v, d), size: sm, weight: fett ? 700 : 400, color: GS.auf(col, T), align: 'center', va: 'middle', dl: 0.1 }));
      };
      rows.forEach((r, i) => {
        const y = y0 + i * rh, k = String(r.kohorte), eigen = hebe === k, stZ = plan === 'zeile' ? i + 1 : 0;
        B.text({ id: 'k:' + i, x: box.x, y, h: rh, w: labW - 10, text: k, size: lab, weight: eigen ? 700 : 400, color: eigen ? 'title' : 'text', va: 'middle', st: stZ, ord: i, bind: GS.D.cellBind(r, B, 'kohorte') });
        B.text({ id: 'n:' + i, x: box.x + labW, y, h: rh, w: nW - 16, text: GS.zahlLesen(r.groesse) == null ? '–' : GS.fmt(GS.num(r.groesse)), size: sm, color: 'muted', align: 'right', va: 'middle', st: stZ, ord: i });
        V[i].forEach((v, j) => { if (v == null) return; zelle('z:' + i + ':' + j, x0 + j * cw, y, v, { st: plan === 'zeile' ? i + 1 : plan === 'spalte' ? j + 1 : 0, ord: i + j * 0.1, grp: 'k' + i, kat: k, tip: GS.tip(k + ', ' + P[j].label, [GS.mitEinheit(GS.fmt(v, d), ein), mittel[j] != null ? B.t(gewichtet ? 'Gewichtetes Mittel: {v}' : 'Durchschnitt: {v}', { v: GS.mitEinheit(GS.fmt(mittel[j], d), ein) }) : null]), bind: GS.D.cellBind(r, B, P[j].k) }, eigen); });
        if (eigen) B.rect({ id: 'k:' + i + ':r', x: box.x - 8, y: y + 1, w: gW + 8, h: rh - 2, fill: null, stroke: 'primary', sw: 3, rx: 4, st: stZ, ord: 99, dim: false });
      });
      const ym = y0 + rows.length * rh + 10;
      B.line({ id: 'm:l', x1: box.x, y1: ym - 5, x2: box.x + gW, y2: ym - 5, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      B.text({ id: 'm:t', x: box.x, y: ym, h: rh, w: labW + nW - 10, text: B.t(gewichtet ? 'Gewichtetes Mittel' : 'Durchschnitt'), size: lab, weight: 700, va: 'middle', st: 0, dim: false });
      mittel.forEach((v, j) => { if (v != null) B.text({ id: 'm:' + j, x: x0 + j * cw, y: ym, w: cw, h: rh, text: GS.fmt(v, d), size: lab, weight: 700, align: 'center', va: 'middle', st: plan === 'spalte' ? j + 1 : 0, dim: false }); });
      if (kurven) {
        const kx0 = box.x + gW + 60 + 40, kx1 = box.x + box.w - 70, ky0 = y0 + 10, ky1 = ym + rh - 10;
        const [klo, khi] = GS.nice(Math.min(0, lo), hi, 4), ys = GS.lin(klo, khi, ky1, ky0), xs = (j) => kx0 + j * (kx1 - kx0) / (P.length - 1);
        B.text({ id: 'kv:t', x: kx0 - 40, y: box.y, text: B.t('Verlauf je Kohorte'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
        GS.wertAchse(B, ys, kx0 - 8, GS.ticks(klo, khi, 4), { id: 'kv:y' });
        B.line({ id: 'kv:b', x1: kx0 - 8, y1: ky1, x2: kx1, y2: ky1, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
        rows.forEach((r, i) => { const pts = V[i].map((v, j) => (v == null ? null : [xs(j), ys(v)])).filter(Boolean); if (pts.length > 1) B.poly({ id: 'kv:' + i, pts, stroke: hebe === String(r.kohorte) ? 'primary' : 'line', sw: hebe === String(r.kohorte) ? 4 : 2, st: plan === 'zeile' ? i + 1 : 0, ord: 50 + i, grp: 'k' + i, ef: 'zeichnen', tip: GS.tip(String(r.kohorte), []) }); });
        const mp = mittel.map((v, j) => (v == null ? null : [xs(j), ys(v)])).filter(Boolean);
        B.poly({ id: 'kv:m', pts: mp, stroke: 'text', sw: 3, dash: 'dash', st: 0, ord: 60, ef: 'zeichnen', dim: false });
        B.text({ id: 'kv:mt', x: mp[mp.length - 1][0] + 8, y: mp[mp.length - 1][1] - sm * 0.65, text: B.t('Mittel'), size: sm, weight: 700, st: 0, dim: false });
        if (hebe) { const i = rows.findIndex((r) => String(r.kohorte) === hebe); const pp = i >= 0 ? V[i].map((v, j) => (v == null ? null : [xs(j), ys(v)])).filter(Boolean) : []; if (pp.length) B.text({ id: 'kv:ht', x: pp[pp.length - 1][0] + 8, y: pp[pp.length - 1][1] - sm * 1.6, text: hebe, size: sm, weight: 700, color: 'primary', st: plan === 'zeile' ? i + 1 : 0 }); }
      }
    }
  });

  /* ================================================================ 101 Pareto mit ABC-Klassen */
  GS.modul({
    key: 'pareto', gruppe: 'verteilung', name: 'Pareto-Analyse mit ABC-Klassen', symbol: 'kennzahl',
    kurz: 'Ursachen absteigend sortiert, kumulierte Linie mit Prozentachse, Schwelle bei 80 % und Einteilung in A-, B- und C-Klasse.',
    daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'grenzeA', typ: 'zahl', label: 'Grenze A-Klasse in %', std: 80 }, { k: 'grenzeB', typ: 'zahl', label: 'Grenze B-Klasse in %', std: 95 }],
    plaene: [['std', 'Balken, Kumulation, Klassen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier von zwölf Ursachen erklären vier Fünftel aller Störungen im Kundenportal', untertitel: 'Störungstickets 2026 nach Ursache, absteigend, mit kumuliertem Anteil', quelle: 'Ticketsystem, Beispieldaten',
      daten: { spalten: [{ k: 'kategorie', label: 'Ursache', typ: 'text' }, { k: 'wert', label: 'Tickets', typ: 'zahl' }],
        zeilen: [['Zertifikat abgelaufen', 214], ['Zugriff falsch gesetzt', 168], ['Kapazität Datenbank', 131], ['Update mit Fehler', 96], ['Netz gestört', 41], ['Abhängiger Dienst', 33], ['Speicher voll', 22], ['Zeitplan Batch', 18], ['DNS', 12], ['Hardware', 9], ['Bedienfehler', 7], ['Sonstiges', 5]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, k: String(r.kategorie), v: Math.max(0, GS.num(r.wert)) })).sort((a, b) => b.v - a.v); if (!rows.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), gA = B.fn('grenzeA', 80), gB = B.fn('grenzeB', 95), d = dez(B, rows.map((x) => x.v));
      const tot = GS.sum(rows.map((x) => x.v)) || 1; let c = 0; rows.forEach((x) => { c += x.v; x.cum = c / tot * 100; x.kl = x.cum - x.v / tot * 100 < gA - 1e-9 ? 'A' : x.cum - x.v / tot * 100 < gB - 1e-9 ? 'B' : 'C'; });
      const kf = { A: T.c.primary, B: T.seq[3], C: T.c.compare };
      B.legende([{ name: B.t('A-Klasse bis {p}', { p: GS.mitEinheit(GS.fmt(gA), '%') }), color: kf.A }, { name: B.t('B-Klasse bis {p}', { p: GS.mitEinheit(GS.fmt(gB), '%') }), color: kf.B }, { name: B.t('C-Klasse'), color: kf.C }, { name: B.t('kumulierter Anteil'), color: T.c.text, marker: 'linie' }]);
      const box = B.box, x0 = box.x + 70, x1 = box.x + box.w - 70, katH = GS.katHoehe(B, rows.map((x) => x.k), (x1 - x0) / rows.length - 6, 3), top = box.y + lab * 2.6, bot = box.y + box.h - katH;
      const [lo, hi] = GS.nice(0, rows[0].v, 5), ys = GS.lin(lo, hi, bot, top), yp = GS.lin(0, 100, bot, top), band = GS.band(rows.length, x0, x1, 0.22);
      const s1 = B.plan === 'std' ? 1 : 0, s2 = B.plan === 'std' ? 2 : 0, s3 = B.plan === 'std' ? 3 : 0;
      if (B.plan === 'std') { B.schritt(0, B.t('Ursachen')); B.schritt(1, B.t('Kumulierter Anteil')); B.schritt(2, B.t('Klassen')); B.schritt(3, B.t('A-Klasse im Fokus')); }
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {});
      GS.range(6).forEach((i) => { const p = i * 20; B.text({ id: 'yp:' + i, x: x1 + 12, y: yp(p), vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(p), '%'), size: sm, color: 'muted', st: s1, dim: false, role: 'achse' }); });
      B.line({ id: 'basis', x1: x0 - 8, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      /* Beschriftung höchstens Säulenabstand minus 6 breit (GS.katAchse nimmt Säulenbreite plus ein Viertel Abstand) */
      GS.katAchse(B, rows.map((x) => x.k), Object.assign({}, band, { bw: band.step * 0.75 - 6 }), bot, { maxLines: 3 });
      rows.forEach((x, i) => {
        const tip = GS.tip(x.k, [GS.mitEinheit(GS.fmt(x.v, d), ein), B.t('{p} des Gesamtwerts', { p: GS.mitEinheit(GS.fmt(x.v / tot * 100, 1), '%') }), B.t('kumuliert {p}', { p: GS.mitEinheit(GS.fmt(x.cum, 1), '%') }), B.t('Klasse {k}', { k: x.kl })]);
        B.rect({ id: 'b:' + i, x: band.pos(i), y: ys(x.v), w: band.bw, h: bot - ys(x.v), fill: B.plan === 'std' || x.kl === 'A' ? 'primary' : kf[x.kl], zv: B.plan === 'std' && x.kl !== 'A' ? { [s2]: { fill: kf[x.kl] } } : undefined, st: 0, ord: i, ef: 'wachsen', ori: 'unten', tip, kat: x.kl, bind: GS.D.cellBind(x.r, B, 'wert') });
        B.text({ id: 'b:' + i + ':t', x: band.pos(i) - 20, y: ys(x.v) - sm * 1.35, w: band.bw + 40, text: GS.fmt(x.v, d), size: sm, align: 'center', st: 0, ord: i, dl: 0.3 });
      });
      const pts = [[band.pos(0), bot]].concat(rows.map((x, i) => [band.pos(i) + band.bw, yp(x.cum)]));
      B.poly({ id: 'kum', pts, stroke: 'text', sw: 3, st: s1, ef: 'zeichnen' });
      rows.forEach((x, i) => B.circle({ id: 'kum:' + i, cx: band.pos(i) + band.bw, cy: yp(x.cum), r: 6, fill: 'bg', stroke: 'text', sw: 2.5, st: s1, ord: 1 + i * 0.01, dl: 0.4 + i * 0.03, ef: 'wachsen', wvon: 0 }));
      const nA = rows.filter((x) => x.kl === 'A').length, nB = rows.filter((x) => x.kl === 'B').length;
      B.line({ id: 'gA', x1: x0, y1: yp(gA), x2: x1, y2: yp(gA), stroke: 'grenze', sw: 2, dash: 'dash', st: s2, role: 'referenz', ef: 'aufdecken', ori: 'links' });
      if (nA) { const xa = band.pos(nA - 1) + band.bw + (band.step - band.bw) / 2; B.line({ id: 'gA:v', x1: xa, y1: top - lab, x2: xa, y2: bot, stroke: 'grenze', sw: 2, dash: 'dash', st: s2, role: 'referenz', ef: 'aufdecken', ori: 'oben' });
        const sA = GS.sum(rows.filter((x) => x.kl === 'A').map((x) => x.v)) / tot * 100;
        B.text({ id: 'gA:t', x: x0 + 12, y: top - lab * 2.4, w: xa - x0 - 24, text: B.t('A-Klasse: {a} von {n} Ursachen, {p}', { a: nA, n: rows.length, p: GS.mitEinheit(GS.fmt(sA, 0), '%') }), size: lab, weight: 700, color: 'title', st: s3, maxLines: 1 });
        if (B.plan === 'std') B.hebe(s3, rows.map((x, i) => (x.kl === 'A' ? 'b:' + i : null)).filter(Boolean).concat(['gA', 'gA:v', 'gA:t', 'kum'])); }
      if (nB) B.text({ id: 'gB:t', x: band.pos(nA) , y: top - lab * 1.1, w: (band.step) * Math.max(2, nB), text: B.tn(nB, 'B: 1 Ursache', 'B: {n} Ursachen'), size: sm, color: 'muted', st: s2, maxLines: 1 });
    }
  });

  /* ================================================================ 102 Regelkarte */
  GS.modul({
    key: 'kontrollkarte', gruppe: 'verteilung', name: 'Regelkarte mit Eingriffsgrenzen', symbol: 'erkennung',
    kurz: 'Verlauf mit Mittellinie, Zonen bei 1, 2 und 3 Standardabweichungen; Ausreißer und Läufe werden nach Regeln markiert und gezählt.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'basis', typ: 'zahl', label: 'Grenzen aus den ersten N Werten', std: '' , hilfe: 'leer = alle Werte' }, { k: 'mittel', typ: 'zahl', label: 'Mittelwert vorgeben', std: '' }, { k: 'sigma', typ: 'zahl', label: 'Standardabweichung vorgeben', std: '', hilfe: 'leer = mittlere gleitende Spannweite geteilt durch 1,128' }, F.einheit, F.dec, { k: 'lauf', typ: 'zahl', label: 'Lauflänge auf einer Seite', std: 7 }],
    plaene: [['std', 'Verlauf, Grenzen, Auffälligkeiten'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Seit Woche 30 liegt die Zahl der Fehlanmeldungen systematisch über dem Mittel', untertitel: 'Fehlgeschlagene Anmeldungen privilegierter Konten je Woche, Grenzen aus den Wochen 1 bis 20', quelle: 'Identitätsplattform, Beispieldaten', felder: { basis: 20, dec: 0 },
      daten: { spalten: [{ k: 'x', label: 'Woche', typ: 'text' }, { k: 'wert', label: 'Fehlanmeldungen', typ: 'zahl' }],
        zeilen: [42, 47, 39, 44, 51, 45, 40, 38, 46, 49, 43, 41, 48, 45, 37, 44, 50, 46, 42, 45, 47, 44, 79, 46, 43, 48, 41, 45, 47, 52, 53, 51, 54, 49, 55, 52, 50, 56, 53, 58].map((v, i) => ['KW ' + (i + 1), v]) }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (rows.length < 5) return B.warnung('Mindestens fünf Werte nötig.');
      const v = rows.map((r) => GS.num(r.wert)), n = v.length, nb = B.fn('basis', 0) >= 2 ? Math.min(n, Math.round(B.fn('basis', 0))) : n, b0 = v.slice(0, nb), ein = B.f('einheit', ''), d = dez(B, v);
      /* Einzelwertkarte: Sigma aus der mittleren gleitenden Spannweite (Abstand benachbarter Werte), geteilt durch d2 = 1,128. Anders als die
         Standardabweichung aller Werte bläht ein Ausreißer die Grenzen damit kaum auf. Konstante Werte: Sigma 0, die Grenzen fallen auf das Mittel. */
      const mu = leer(B.f('mittel', '')) ? GS.sum(b0) / nb : B.fn('mittel', 0), spw = GS.sum(b0.slice(1).map((x, i) => Math.abs(x - b0[i]))) / (nb - 1), sd = leer(B.f('sigma', '')) ? spw / 1.128 : Math.abs(B.fn('sigma', 1)), eps = 1e-9 * Math.max(1, Math.abs(mu));
      const ucl = mu + 3 * sd, lcl = mu - 3 * sd, lauf = Math.max(3, Math.round(B.fn('lauf', 7)));
      const aus = v.map((x) => x > ucl + eps || x < lcl - eps), seite = v.map((x) => (Math.abs(x - mu) <= eps ? 0 : Math.sign(x - mu))), imLauf = v.map(() => false);
      for (let i = 0; i <= n - lauf; i++) { const s0 = seite[i]; if (s0 && seite.slice(i, i + lauf).every((s) => s === s0)) for (let k = i; k < i + lauf; k++) imLauf[k] = true; }
      const lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      /* gleicher Wert überall: Achse um das Mittel herum, damit die Linie in der Mitte liegt */
      const flach = !(sd > 0) && v.every((x) => Math.abs(x - mu) <= eps), rand = flach ? Math.abs(mu) / 2 || 1 : 0, all = v.concat([ucl + rand, lcl - rand]), [lo, hi] = GS.nice(GS.min(all), GS.max(all), 5), endW = 260;
      const tickW = GS.max(GS.ticks(lo, hi, 5).map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24, x0 = box.x + tickW, x1 = box.x + box.w - endW, top = box.y + 10, bot = box.y + box.h - lab * 1.9;
      const ys = GS.lin(lo, hi, bot, top), xp = (i) => x0 + i * (x1 - x0) / (n - 1);
      const s1 = B.plan === 'std' ? 1 : 0, s2 = B.plan === 'std' ? 2 : 0; if (B.plan === 'std') { B.schritt(0, B.t('Verlauf')); B.schritt(1, B.t('Mittel und Grenzen')); B.schritt(2, B.t('Auffälligkeiten')); }
      [[2, 3, 'panel2'], [1, 2, 'panel3']].forEach(([a, b, f], q) => { [1, -1].forEach((sg) => { const ya = ys(mu + sg * a * sd), yb = ys(mu + sg * b * sd); B.rect({ id: 'zone:' + q + ':' + sg, x: x0, y: Math.min(ya, yb), w: x1 - x0, h: Math.abs(yb - ya), fill: f, st: s1, ord: -1, dim: false, role: 'raster' }); }); });
      GS.wertAchse(B, ys, x0 - 10, GS.ticks(lo, hi, 5), {});
      B.line({ id: 'basis', x1: x0 - 10, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      const every = Math.max(1, Math.ceil(n / 12)); rows.forEach((r, i) => { if (i % every === 0 || i === n - 1) B.text({ id: 'xl:' + i, x: xp(i), y: bot + 12, anchor: 'middle', text: String(r.x), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      if (nb < n) { B.line({ id: 'bas', x1: (xp(nb - 1) + xp(nb)) / 2, y1: top, x2: (xp(nb - 1) + xp(nb)) / 2, y2: bot, stroke: 'lineStrong', sw: 1.5, dash: 'fein', st: s1, dim: false, role: 'referenz' }); B.text({ id: 'bas:t', x: (xp(nb - 1) + xp(nb)) / 2 - 10, y: top + 4, anchor: 'end', text: B.t('Grenzen aus {n} Werten', { n: nb }), size: sm, color: 'muted', st: s1, dim: false }); }
      /* Nachkommastellen der Grenzen: so viele, dass ein Wert außerhalb auch gelesen außerhalb liegt (58 über 57,96, nicht über 58,0) */
      let dg = Math.max(1, d); while (dg < 4 && v.some((x, i) => aus[i] && [ucl, lcl].some((y) => GS.fmt(x, dg) === GS.fmt(y, dg)))) dg++;
      const linie = (id, y, col, sw, dash, txt) => { B.line({ id, x1: x0, y1: ys(y), x2: x1, y2: ys(y), stroke: col, sw, dash, st: s1, dim: false, role: 'referenz', ef: 'aufdecken', ori: 'links' }); B.text({ id: id + ':t', x: x1 + 14, y: ys(y), vAnchor: 'middle', w: endW - 14, text: txt + ' ' + GS.fmt(y, col === 'grenze' ? dg : Math.max(1, d)), size: sm, weight: 700, color: col === 'grenze' ? 'negText' : 'text', st: s1, dim: false, maxLines: 1 }); };
      if (sd > 0) { linie('mu', mu, 'text', 2.5, null, B.t('Mittel')); linie('ucl', ucl, 'grenze', 2.5, 'dash', B.t('obere Grenze')); } else linie('mu', mu, 'text', 2.5, null, B.t('Mittel und Grenzen'));
      if (sd > 0 && lcl > lo) linie('lcl', lcl, 'grenze', 2.5, 'dash', B.t('untere Grenze'));
      B.poly({ id: 'l', pts: v.map((x, i) => [xp(i), ys(x)]), stroke: 'primary', sw: 3, st: 0, ef: 'zeichnen' });
      v.forEach((x, i) => {
        const tip = GS.tip(String(rows[i].x), [GS.mitEinheit(GS.fmt(x, d), ein), sd > 0 ? B.t('{v} Standardabweichungen', { v: GS.fmtS((x - mu) / sd, 1) }) : null, aus[i] ? B.t('außerhalb der Eingriffsgrenzen') : null, imLauf[i] ? B.t('{n} Werte in Folge auf einer Seite', { n: lauf }) : null]);
        B.circle({ id: 'p:' + i, cx: xp(i), cy: ys(x), r: 6, fill: 'primary', st: 0, ord: 1 + i * 0.01, dl: 0.5, ef: 'wachsen', wvon: 0, tip, bind: GS.D.cellBind(rows[i], B, 'wert') });
        if (aus[i]) B.rect({ id: 'a:' + i, x: xp(i) - 11, y: ys(x) - 11, w: 22, h: 22, fill: 'neg', st: s2, ord: i, ef: 'wachsen', wvon: 0, tip });
        else if (imLauf[i]) B.circle({ id: 'r:' + i, cx: xp(i), cy: ys(x), r: 12, fill: null, stroke: 'grenze', sw: 3, st: s2, ord: i, ef: 'wachsen', wvon: 0, tip });
      });
      const nA = aus.filter(Boolean).length, nL = imLauf.filter((x, i) => x && !aus[i]).length;
      const lx = x1 + 14, ly = top + 4;
      B.rect({ id: 'leg:a', x: lx, y: ly, w: 20, h: 20, fill: 'neg', st: s2, dim: false }); B.text({ id: 'leg:a:t', x: lx + 30, y: ly + 10, vAnchor: 'middle', w: endW - 44, text: B.t('{n} außerhalb', { n: nA }), size: sm, st: s2, dim: false, maxLines: 1 });
      B.circle({ id: 'leg:r', cx: lx + 10, cy: ly + 46, r: 10, fill: null, stroke: 'grenze', sw: 3, st: s2, dim: false }); B.text({ id: 'leg:r:t', x: lx + 30, y: ly + 46, vAnchor: 'middle', w: endW - 44, text: B.t('{n} im Lauf ab {l}', { n: nL, l: lauf }), size: sm, st: s2, dim: false, maxLines: 1 });
      if (B.plan === 'std') B.hebe(s2, v.map((x, i) => (aus[i] ? 'a:' + i : imLauf[i] ? 'r:' + i : null)).filter(Boolean).concat(['leg:a', 'leg:r', 'ucl', 'lcl']));
    }
  });

  /* ================================================================ 103 Korrelationsmatrix */
  GS.modul({
    key: 'korrelation', gruppe: 'verteilung', name: 'Korrelationsmatrix der Kennzahlen', symbol: 'kennzahl',
    kurz: 'Paarweise Korrelation mehrerer Kennzahlen im unteren Dreieck: Kreisgröße nach Stärke, Farbe und Vorzeichen nach Richtung, stärkstes Paar hervorgehoben.',
    daten: { spalten: [{ k: 'zeitpunkt', label: 'Zeitpunkt', typ: 'text' }], frei: 'zahl', min: 3 },
    felder: [{ k: 'schwelle', typ: 'zahl', label: 'Werte ab |r| beschriften', std: 0.3 }, { k: 'paare', typ: 'zahl', label: 'Stärkste Paare hervorheben', std: 2 }],
    plaene: [['zeile', 'Kennzahl für Kennzahl'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Mehr Schulung geht mit weniger Klicks einher, Fehlalarme hängen an der Regelzahl', untertitel: 'Korrelation nach Pearson aus 24 Monatswerten, 2025 und 2026', quelle: 'Kennzahlensystem, Beispieldaten', kennzeichnung: 'beispiel',
      daten: (() => { const sp = [{ k: 'zeitpunkt', label: 'Monat', typ: 'text' }, { k: 'schulung', label: 'Schulungsquote', typ: 'zahl' }, { k: 'klicks', label: 'Klickrate', typ: 'zahl' }, { k: 'vorfaelle', label: 'Vorfälle', typ: 'zahl' }, { k: 'regeln', label: 'Erkennungsregeln', typ: 'zahl' }, { k: 'alarme', label: 'Fehlalarme', typ: 'zahl' }, { k: 'patch', label: 'Patchquote', typ: 'zahl' }];
        const z = GS.range(24).map((i) => { const r = GS.rng(i * 7 + 3), e = () => (r() + r() + r() - 1.5) * 1.4, s = 62 + 3 * Math.sin(i / 2) + 7 * e(), k = 11 - 0.12 * s + 0.3 * e(), rg = 150 + 22 * e(), al = 40 + 0.45 * rg + 3.5 * e(), p = 86 + 4 * e(), vf = 14 + 2.6 * k - 0.45 * (p - 86) + 0.9 * e(); return ['M' + (i + 1), +s.toFixed(1), +k.toFixed(2), Math.round(vf), Math.round(rg), Math.round(al), +p.toFixed(1)]; });
        return { spalten: sp, zeilen: z }; })()
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), K = B.reihen(); if (rows.length < 3 || K.length < 2) return B.warnung('Mindestens zwei Kennzahlen und drei Zeitpunkte nötig.');
      const X = K.map((k) => rows.map((r) => GS.zahlLesen(r[k.k]))), n = K.length;
      B.luecke(GS.sum(X.map((x) => x.filter((v) => v == null).length)));
      /* je Paar zählen nur Zeitpunkte, an denen beide Werte vorliegen; unter drei gibt es keine Aussage (null) */
      const r = (a0, b0) => { const q = GS.range(a0.length).filter((i) => a0[i] != null && b0[i] != null); if (q.length < 3) return null; const a = q.map((i) => a0[i]), b = q.map((i) => b0[i]); const ma = GS.sum(a) / a.length, mb = GS.sum(b) / b.length; let s = 0, sa = 0, sb = 0; a.forEach((x, i) => { s += (x - ma) * (b[i] - mb); sa += (x - ma) ** 2; sb += (b[i] - mb) ** 2; }); return sa && sb ? s / Math.sqrt(sa * sb) : 0; };
      const R = K.map((_, i) => K.map((__, j) => (i === j ? 1 : r(X[i], X[j]))));
      /* ausgewertete Zeitpunkte je Paar; mit Lücken können sie sich unterscheiden */
      const anz = []; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) anz.push(X[i].filter((v, q) => v != null && X[j][q] != null).length);
      const nMin = GS.min(anz), nMax = GS.max(anz);
      const lab = B.fs('label'), sm = B.fs('klein'), schw = B.fn('schwelle', 0.3), box = B.box, legW = 420;
      const paare = []; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (R[i][j] != null) paare.push([i, j, R[i][j]]); paare.sort((a, b) => Math.abs(b[2]) - Math.abs(a[2]));
      const top = paare.slice(0, Math.max(0, Math.round(B.fn('paare', 2))));
      const labW = Math.min(300, GS.max(K.map((k) => GS.textW(k.label, lab, 400, T))) + 24), cs = Math.min((box.h - lab * 2) / n, (box.w - labW - legW - 40) / n), x0 = box.x + labW, y0 = box.y;
      const farbe = (v) => (v >= 0 ? stufe([GS.mix(T.div[3], T.c.bg, 0.45), T.div[3], T.div[4]], v) : stufe([GS.mix(T.div[1], T.c.bg, 0.45), T.div[1], T.div[0]], -v));
      K.forEach((k, i) => {
        const st = B.plan === 'zeile' ? i + 1 : 0; if (B.plan === 'zeile') B.schritt(i + 1, k.label);
        B.text({ id: 'zl:' + i, x: box.x, y: y0 + i * cs, h: cs, w: labW - 14, text: k.label, size: lab, align: 'right', va: 'middle', maxLines: 2, st, grp: k.k });
        B.text({ id: 'sl:' + i, x: x0 + i * cs, y: y0 + n * cs + 8, w: cs, text: String(i + 1), size: sm, weight: 700, color: 'muted', align: 'center', st: 0, dim: false });
        B.text({ id: 'zn:' + i, x: x0 + i * cs, y: y0 + i * cs, w: cs, h: cs, text: String(i + 1), size: lab, weight: 700, color: 'muted', align: 'center', va: 'middle', st, fill: 'panel3' });
        for (let j = 0; j < i; j++) {
          if (R[i][j] == null) { B.text({ id: 'c:' + i + ':' + j + ':t', x: x0 + j * cs, y: y0 + i * cs, w: cs, h: cs, text: '–', size: sm, color: 'muted', align: 'center', va: 'middle', st, grp: k.k }); continue; }
          const v = R[i][j], cx = x0 + j * cs + cs / 2, cy = y0 + i * cs + cs / 2, col = farbe(Math.abs(v) * Math.sign(v)), rr = Math.max(4, cs * 0.46 * Math.sqrt(Math.abs(v)));
          const base = { st, ord: i + j * 0.05, grp: k.k, tip: GS.tip(B.t('{a} und {b}', { a: k.label, b: K[j].label }), ['r = ' + GS.fmt(v, 2), B.t(GS.korrStaerke(v)), v >= 0 ? B.t('gleichläufig') : B.t('gegenläufig')]) };
          B.rect(Object.assign({}, base, { id: 'c:' + i + ':' + j + ':f', x: x0 + j * cs + 1, y: y0 + i * cs + 1, w: cs - 2, h: cs - 2, fill: 'panel3', dim: false }));
          B.circle(Object.assign({}, base, { id: 'c:' + i + ':' + j, cx, cy, r: rr, fill: col, ef: 'wachsen', wvon: 0 }));
          if (Math.abs(v) >= schw) B.text(Object.assign({}, base, { id: 'c:' + i + ':' + j + ':t', x: x0 + j * cs, y: y0 + i * cs, w: cs, h: cs, text: (v < 0 ? '−' : '+') + GS.fmt(Math.abs(v), 2), size: sm, weight: 700, color: rr < cs * 0.36 || GS.kontrast(col, T.c.text) >= 4.5 ? 'text' : GS.auf(col, T), align: 'center', va: 'middle', dl: 0.2 }));
        }
      });
      const s2 = B.plan === 'zeile' ? n + 1 : 0;
      if (B.plan !== 'alles' && top.length) { B.schritt(s2, B.t('Stärkste Zusammenhänge')); top.forEach(([i, j], q) => B.rect({ id: 'top:' + q, x: x0 + j * cs + 2, y: y0 + i * cs + 2, w: cs - 4, h: cs - 4, fill: null, stroke: 'text', sw: 3, st: s2, ord: q, ef: 'zeichnen' })); B.hebe(s2, top.map(([i, j]) => 'c:' + i + ':' + j).concat(top.map((_, q) => 'top:' + q), ['ls:'])); }
      const lx = Math.min(box.x + box.w - legW + 20, x0 + n * cs + 80); let ly = y0;
      B.text({ id: 'lg:t', x: lx, y: ly, text: B.t('Lesehilfe'), size: lab, weight: 700, color: 'muted', st: 0, dim: false }); ly += lab * 1.6;
      [[1, 'gleichläufig, stark'], [0.5, 'gleichläufig, mittel'], [-0.5, 'gegenläufig, mittel'], [-1, 'gegenläufig, stark']].forEach(([v, t], q) => { B.circle({ id: 'lg:' + q, cx: lx + 18, cy: ly + 18, r: Math.max(4, 18 * Math.sqrt(Math.abs(v))), fill: farbe(v), st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:' + q + ':t', x: lx + 46, y: ly + 18, vAnchor: 'middle', text: (v < 0 ? '−' : '+') + GS.fmt(Math.abs(v), 1) + '  ' + B.t(t), size: sm, st: 0, dim: false, role: 'legende' }); ly += 46; });
      ly += 10;
      top.forEach(([i, j, v], q) => { const t = B.text({ id: 'ls:' + q, x: lx, y: ly, w: box.x + box.w - lx, text: B.t('{q}. {a} und {b}: r = {r}', { q: q + 1, a: K[i].label, b: K[j].label, r: GS.fmt(v, 2) }), size: sm, weight: 700, maxLines: 2, st: s2, ord: q }); ly += t.h + 8; });
      ly += 10; B.text({ id: 'lg:n', x: lx, y: ly, w: box.x + box.w - lx, text: nMin === nMax ? B.t('{n} Zeitpunkte. Korrelation zeigt Zusammenhang, keine Ursache.', { n: nMin }) : B.t('Je Paar {a} bis {b} Zeitpunkte. Korrelation zeigt Zusammenhang, keine Ursache.', { a: nMin, b: nMax }), size: sm, color: 'muted', maxLines: 2, st: 0, dim: false });
    }
  });

  /* ================================================================ 104 Schätzungen mit Konfidenzintervall (Forest Plot) */
  GS.modul({
    key: 'konfidenz', gruppe: 'verteilung', name: 'Schätzungen mit Konfidenzintervall', symbol: 'abwaegung',
    kurz: 'Schätzwert je Gruppe mit Unsicherheitsbereich, Markierung nach Stichprobengröße, Bezugslinie und gewichtetem Gesamtwert als Raute.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'schaetzung', label: 'Schätzung', typ: 'zahl' }, { k: 'unten', label: 'Untergrenze', typ: 'zahl' }, { k: 'oben', label: 'Obergrenze', typ: 'zahl' }, { k: 'n', label: 'Stichprobe', typ: 'zahl' }], pflicht: ['schaetzung', 'unten', 'oben'] },
    felder: [{ k: 'referenz', typ: 'zahl', label: 'Bezugswert', std: '' }, { k: 'referenzText', typ: 'text', label: 'Beschriftung Bezug', std: 'Ziel' }, F.einheit, F.dec, { k: 'gesamt', typ: 'bool', label: 'Gewichteten Gesamtwert zeigen', std: true }, { k: 'niveau', typ: 'text', label: 'Niveau', std: '95 %' }],
    plaene: [['zeile', 'Gruppe für Gruppe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Nur zwei Bereiche verfehlen die Zielzeit sicher, bei vier reicht die Datenlage nicht', untertitel: 'Mittlere Zeit bis zur Eindämmung in Stunden je Bereich mit 95-%-Konfidenzintervall, 2026', quelle: 'Vorfallregister, Beispieldaten', felder: { referenz: 8, referenzText: 'Ziel 8 h', einheit: 'h', dec: 1 },
      daten: { spalten: [{ k: 'gruppe', label: 'Bereich', typ: 'text' }, { k: 'schaetzung', label: 'Mittel', typ: 'zahl' }, { k: 'unten', label: 'Untergrenze', typ: 'zahl' }, { k: 'oben', label: 'Obergrenze', typ: 'zahl' }, { k: 'n', label: 'Vorfälle', typ: 'zahl' }],
        zeilen: [['Handel', 5.2, 4.1, 6.4, 64], ['Logistik', 6.8, 5.2, 8.5, 41], ['Vertrieb', 7.4, 5.0, 10.1, 18], ['Personal', 9.1, 5.8, 12.9, 9], ['Kundenportal', 10.6, 9.0, 12.3, 52], ['Immobilien', 8.8, 4.9, 13.2, 7], ['Rechenzentrum', 11.9, 10.2, 13.8, 37]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), ref = leer(B.f('referenz', '')) ? null : B.fn('referenz', 0);
      const it = rows.map((r) => ({ r, k: String(r.gruppe), m: GS.num(r.schaetzung), a: GS.num(r.unten), b: GS.num(r.oben), n: GS.num(r.n) > 0 ? GS.num(r.n) : null }));
      const d = dez(B, it.map((x) => x.m)), mitG = B.fb('gesamt', true) && it.length > 1;
      /* Gesamt: Mittel nach Stichprobe gewichtet. Die halbe Breite eines Intervalls ist sein Standardfehler mal einem Faktor, der für alle Gruppen gleich ist;
         für unabhängige Gruppen ist die halbe Breite des Gesamtwerts deshalb die Wurzel aus der Summe von (Gewicht × halbe Breite)².
         Gruppen ohne Stichprobe zählen nicht mit und werden gemeldet; hat keine Gruppe eine, sind alle gleich gewichtet. */
      const mitN = it.some((x) => x.n != null), G = mitN ? it.filter((x) => x.n != null) : it, gn = (x) => (mitN ? x.n : 1); if (mitN) B.luecke(it.length - G.length);
      const gw = GS.sum(G.map(gn)), gm = GS.sum(G.map((x) => x.m * gn(x))) / gw, gh = Math.sqrt(GS.sum(G.map((x) => (gn(x) / gw * (x.b - x.a) / 2) ** 2))), ga = gm - gh, gb = gm + gh;
      const box = B.box, labW = Math.min(box.w * 0.28, GS.max(it.map((x) => GS.textW(x.k, txt, 700, T)).concat(mitG ? [GS.textW(B.t('Gesamt'), txt, 700, T)] : [])) + 100), valW = 330;
      const all = it.map((x) => x.a).concat(it.map((x) => x.b), ref != null ? [ref] : []), [lo, hi] = GS.nice(GS.min(all), GS.max(all), 6);
      const x0 = box.x + labW, x1 = box.x + box.w - valW, xs = GS.lin(lo, hi, x0, x1), kopf = sm * 1.8, nZ = it.length + (mitG ? 1.4 : 0), rh = Math.min(84, (box.h - kopf - sm * 5.2 - (ref != null ? sm * 1.5 : 0)) / nZ), nmax = GS.max(it.map((x) => x.n || 1));
      B.text({ id: 'h:w', x: x1 + 30, y: box.y, text: B.t('Schätzung ({n}-Intervall)', { n: zahlText(B.f('niveau', '95 %')) }), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'h:n', x: box.x + labW - 16, y: box.y, anchor: 'end', text: (B.spalten()[4] || {}).label || 'n', size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      const yEnd = box.y + kopf + nZ * rh;
      if (ref != null) { B.line({ id: 'ref', x1: xs(ref), y1: box.y + kopf - 6, x2: xs(ref), y2: yEnd, stroke: 'grenze', sw: 2.5, dash: 'dash', st: 0, dim: false, role: 'referenz' }); B.text({ id: 'ref:t', x: xs(ref), y: yEnd + 8, anchor: 'middle', text: B.f('referenzText', B.t('Ziel')), size: sm, weight: 700, color: 'negText', st: 0, dim: false }); }
      GS.xWertAchse(B, xs, yEnd + (ref != null ? sm * 1.5 : 0) + 4, GS.ticks(lo, hi, 6), {});
      it.forEach((x, i) => {
        const cy = box.y + kopf + i * rh + rh / 2, st = B.plan === 'zeile' ? i + 1 : 0; if (B.plan === 'zeile') B.schritt(i + 1, x.k);
        const ueber = ref != null && x.a > ref, unter = ref != null && x.b < ref, unklar = ref != null && !ueber && !unter;
        const col = ueber ? T.c.neg : unklar ? T.c.lineStrong : T.c.primary, s = 7 + 11 * Math.sqrt((x.n || 0) / nmax);
        const base = { st, ord: i, kat: x.k, tip: GS.tip(x.k, [GS.mitEinheit(GS.fmt(x.m, d), ein), B.t('Intervall {a} bis {b}', { a: GS.fmt(x.a, d), b: GS.fmt(x.b, d) }), x.n == null ? null : 'n = ' + GS.fmt(x.n), ueber ? B.t('sicher über dem Bezug') : unter ? B.t('sicher unter dem Bezug') : unklar ? B.t('nicht eindeutig') : null]) };
        B.text(Object.assign({}, base, { id: 't:' + i, x: box.x, y: cy, vAnchor: 'middle', w: labW - 70, text: x.k, size: txt, weight: 700, maxLines: 1, bind: GS.D.cellBind(x.r, B, 'gruppe') }));
        B.text(Object.assign({}, base, { id: 't:' + i + ':n', x: box.x + labW - 16, y: cy, vAnchor: 'middle', anchor: 'end', text: x.n == null ? '–' : GS.fmt(x.n), size: sm, color: 'muted' }));
        B.line(Object.assign({}, base, { id: 'ci:' + i, x1: xs(x.a), y1: cy, x2: xs(x.b), y2: cy, stroke: col, sw: 3, ef: 'aufdecken', ori: 'links' }));
        [x.a, x.b].forEach((q, k) => B.line(Object.assign({}, base, { id: 'ci:' + i + ':' + k, x1: xs(q), y1: cy - 9, x2: xs(q), y2: cy + 9, stroke: col, sw: 3 })));
        B.rect(Object.assign({}, base, { id: 'm:' + i, x: xs(x.m) - s / 2, y: cy - s / 2, w: s, h: s, fill: col, ef: 'wachsen', wvon: 0, dl: 0.2, bind: GS.D.cellBind(x.r, B, 'schaetzung') }));
        B.text(Object.assign({}, base, { id: 'v:' + i, x: x1 + 30, y: cy, vAnchor: 'middle', text: B.t('{m}  ({a} bis {b})', { m: GS.mitEinheit(GS.fmt(x.m, d), ein), a: GS.fmt(x.a, d), b: GS.fmt(x.b, d) }), size: lab, weight: ueber ? 700 : 400, color: ueber ? 'negText' : 'text', dl: 0.3 }));
      });
      if (mitG) {
        const cy = box.y + kopf + it.length * rh + rh * 0.9, st = B.plan === 'zeile' ? it.length + 1 : 0; if (B.plan === 'zeile') B.schritt(st, B.t('Gesamt'));
        B.line({ id: 'g:l', x1: box.x, y1: cy - rh * 0.7, x2: box.x + box.w, y2: cy - rh * 0.7, stroke: 'line', sw: 1.5, st, dim: false, role: 'tabelle' });
        B.text({ id: 'g:t', x: box.x, y: cy, vAnchor: 'middle', w: labW - 70, text: B.t('Gesamt'), size: txt, weight: 700, st });
        B.poly({ id: 'g:r', pts: [[xs(ga), cy], [xs(gm), cy - 14], [xs(gb), cy], [xs(gm), cy + 14]], closed: true, fill: 'text', st, ef: 'wachsen', wvon: 0 });
        B.text({ id: 'g:v', x: x1 + 30, y: cy, vAnchor: 'middle', text: B.t('{m}  ({a} bis {b})', { m: GS.mitEinheit(GS.fmt(gm, d), ein), a: GS.fmt(ga, d), b: GS.fmt(gb, d) }), size: lab, weight: 700, st });
      }
      B.text({ id: 'lg', x: box.x, y: box.y + box.h - sm * 1.3, w: box.w, text: (!mitG ? '' : mitN ? B.t('Gesamt nach Stichprobe gewichtet, Intervall aus den Gruppenintervallen; Quadratgröße nach Stichprobe.') + ' ' : B.t('Gesamt ungewichtet, Intervall aus den Gruppenintervallen.') + ' ') + (ref != null ? B.t('Rot: ganz über dem Bezug; grau: nicht eindeutig; blau: ganz darunter.') : ''), size: sm, color: 'muted', maxLines: 1, st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 105 Effizienzgrenze */
  GS.modul({
    key: 'effizienz', gruppe: 'verteilung', name: 'Effizienzgrenze aus Kosten und Nutzen', symbol: 'abwaegung',
    kurz: 'Optionen nach Kosten und Nutzen; nicht dominierte Optionen bilden die Effizienzgrenze als Treppe, dominierte treten zurück, Budget und Empfehlung sind markiert.',
    daten: { spalten: [{ k: 'name', label: 'Option', typ: 'text' }, { k: 'kosten', label: 'Kosten', typ: 'zahl' }, { k: 'nutzen', label: 'Nutzen', typ: 'zahl' }], pflicht: ['kosten', 'nutzen'] },
    felder: [{ k: 'xTitel', typ: 'text', label: 'Beschriftung Kosten', std: 'Kosten' }, { k: 'yTitel', typ: 'text', label: 'Beschriftung Nutzen', std: 'Nutzen' }, { k: 'budget', typ: 'zahl', label: 'Budgetgrenze', std: '' }, { k: 'empfehlung', typ: 'text', label: 'Empfohlene Option', std: '' }, F.einheit],
    plaene: [['std', 'Optionen, Grenze, Budget und Empfehlung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Innerhalb des Budgets bringt das Paket „Identität plus Erkennung“ die meiste Risikominderung', untertitel: 'Maßnahmenpakete nach jährlichen Kosten in Mio. Euro und Minderung des erwarteten Schadens in Mio. Euro', quelle: 'Risikomodell nach FAIR, Beispieldaten', kennzeichnung: 'annahme', felder: { xTitel: 'Kosten je Jahr in Mio. Euro', yTitel: 'Risikominderung in Mio. Euro', budget: 3.2, empfehlung: 'Identität plus Erkennung' },
      daten: { spalten: [{ k: 'name', label: 'Paket', typ: 'text' }, { k: 'kosten', label: 'Kosten', typ: 'zahl' }, { k: 'nutzen', label: 'Minderung', typ: 'zahl' }],
        zeilen: [['Nur Schulung', 0.4, 1.1], ['Passkeys', 0.9, 3.2], ['Identität plus Erkennung', 2.6, 6.1], ['Segmentierung', 2.4, 2.9], ['Vollausbau', 4.8, 7.4], ['Neues SIEM', 3.1, 3.4], ['Identität', 1.6, 4.5], ['Externer SOC', 3.8, 5.1], ['Datenklassifizierung', 1.3, 1.8]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (rows.length < 2) return B.warnung('Mindestens zwei Optionen nötig.');
      const it = rows.map((r) => ({ r, k: String(r.name), x: GS.num(r.kosten), y: GS.num(r.nutzen) }));
      it.forEach((a) => { a.dom = it.some((b) => b !== a && b.x <= a.x && b.y >= a.y && (b.x < a.x || b.y > a.y)); });
      const front = it.filter((a) => !a.dom).sort((a, b) => a.x - b.x), emp = B.f('empfehlung', ''), bud = leer(B.f('budget', '')) ? null : B.fn('budget', 0);
      if (emp && !it.some((a) => a.k === emp)) B.warnung('Empfohlene Option „{o}“ kommt nicht vor.', { o: emp });
      const lab = B.fs('label'), sm = B.fs('klein'), box = B.box, legW = 330;
      const [xlo, xhi] = GS.nice(0, GS.max(it.map((a) => a.x).concat(bud != null ? [bud] : [])), 5), [ylo, yhi] = GS.nice(0, GS.max(it.map((a) => a.y)), 5);
      const x0 = box.x + 80, x1 = box.x + box.w - legW - 30, y0 = box.y + 10, y1 = box.y + box.h - sm * 4, xs = GS.lin(xlo, xhi, x0, x1), ys = GS.lin(ylo, yhi, y1, y0);
      const s1 = B.plan === 'std' ? 1 : 0, s2 = B.plan === 'std' ? 2 : 0; if (B.plan === 'std') { B.schritt(0, B.t('Optionen')); B.schritt(1, B.t('Effizienzgrenze')); B.schritt(2, B.t('Budget und Empfehlung')); }
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(ylo, yhi, 5), {}); GS.xWertAchse(B, xs, y1, GS.ticks(xlo, xhi, 5), {});
      B.line({ id: 'ax', x1: x0, y1, x2: x1, y2: y1, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' }); B.line({ id: 'ay', x1: x0, y1, x2: x0, y2: y0, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      B.text({ id: 'ax:t', x: (x0 + x1) / 2, y: y1 + sm * 2.3, anchor: 'middle', text: B.f('xTitel', B.t('Kosten')), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'ay:t', x: x0 + 12, y: y0, text: B.f('yTitel', B.t('Nutzen')), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      if (bud != null) { B.rect({ id: 'bud:f', x: xs(bud), y: y0, w: x1 - xs(bud), h: y1 - y0, fill: 'panel3', st: s2, ord: -1, dim: false }); B.line({ id: 'bud', x1: xs(bud), y1: y0, x2: xs(bud), y2: y1, stroke: 'grenze', sw: 2.5, dash: 'dash', st: s2, dim: false, role: 'referenz' }); B.text({ id: 'bud:t', x: xs(bud) + 10, y: y0 + 4, text: B.t('Budget {v}', { v: GS.mitEinheit(GS.fmt(bud), B.f('einheit', '')) }), size: sm, weight: 700, color: 'negText', st: s2, dim: false }); }
      const stufen = []; front.forEach((a, i) => { if (i) stufen.push([xs(a.x), ys(front[i - 1].y)]); stufen.push([xs(a.x), ys(a.y)]); });
      stufen.unshift([x0, ys(front[0].y)]); stufen.push([x1, ys(front[front.length - 1].y)]);
      B.poly({ id: 'grenze', pts: [[x0, ys(front[0].y)]].concat(stufen.slice(1)), stroke: 'primary', sw: 3, dash: 'fein', st: s1, ef: 'zeichnen', tip: GS.tip(B.t('Effizienzgrenze'), front.map((a) => a.k)) });
      const belegt = it.map((a) => ({ x: xs(a.x) - 14, y: ys(a.y) - 14, w: 28, h: 28 }));
      it.forEach((a, i) => {
        const e = a.k === emp, tip = GS.tip(a.k, [B.f('xTitel', B.t('Kosten')) + ': ' + GS.fmt(a.x), B.f('yTitel', B.t('Nutzen')) + ': ' + GS.fmt(a.y), a.dom ? B.t('dominiert: eine andere Option bringt mehr für weniger') : B.t('auf der Effizienzgrenze'), a.y / Math.max(1e-9, a.x) ? B.t('Nutzen je Kosteneinheit: {v}', { v: GS.fmt(a.y / Math.max(1e-9, a.x), 1) }) : null]);
        B.circle({ id: 'p:' + i, cx: xs(a.x), cy: ys(a.y), r: 12, fill: a.dom ? 'bg' : 'primary', stroke: a.dom ? 'lineStrong' : 'bg', sw: a.dom ? 2.5 : 3, st: 0, ord: i, ef: 'wachsen', wvon: 0, tip, kat: a.dom ? 'dominiert' : 'effizient', bind: GS.D.cellBind(a.r, B, 'name') });
        if (e) B.circle({ id: 'emp', cx: xs(a.x), cy: ys(a.y), r: 22, fill: null, stroke: 'primary', sw: 3.5, st: s2, ef: 'zeichnen' });
        const tw = GS.textW(a.k, sm, e ? 700 : 400, T) + 2, b = S.platziere(belegt, S.umMarke(xs(a.x), ys(a.y), e ? 22 : 12, tw, sm * 1.3, a.dom ? ['r', 'l', 'o', 'u'] : ['l', 'o', 'u', 'r']), { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
        B.text({ id: 'p:' + i + ':t', x: b.x, y: b.y, w: tw, h: sm * 1.3, text: a.k, size: sm, weight: e ? 700 : 400, color: a.dom ? 'muted' : 'text', va: 'middle', st: 0, ord: i, dl: 0.2 });
      });
      const lx = box.x + box.w - legW + 10; let ly = y0;
      B.circle({ id: 'lg:e', cx: lx + 12, cy: ly + 12, r: 11, fill: 'primary', st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:e:t', x: lx + 34, y: ly + 12, vAnchor: 'middle', text: B.t('effizient ({n})', { n: front.length }), size: sm, st: 0, dim: false, role: 'legende' });
      B.circle({ id: 'lg:d', cx: lx + 12, cy: ly + 48, r: 10, fill: 'bg', stroke: 'lineStrong', sw: 2.5, st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:d:t', x: lx + 34, y: ly + 48, vAnchor: 'middle', text: B.t('dominiert ({n})', { n: it.length - front.length }), size: sm, st: 0, dim: false, role: 'legende' });
      ly += 90;
      B.text({ id: 'rk:t', x: lx, y: ly, text: B.t('Nutzen je Kosteneinheit'), size: sm, weight: 700, color: 'muted', st: s1, dim: false }); ly += sm * 1.6;
      const rk = front.slice().sort((a, b) => b.y / Math.max(1e-9, b.x) - a.y / Math.max(1e-9, a.x)), q0 = rk.length ? rk[0].y / Math.max(1e-9, rk[0].x) : 1;
      rk.slice(0, 6).forEach((a, i) => { const q = a.y / Math.max(1e-9, a.x), w = q0 ? (legW - 160) * q / q0 : 0;
        B.text({ id: 'rk:' + i, x: lx, y: ly, w: legW - 30, text: a.k, size: sm, weight: a.k === emp ? 700 : 400, maxLines: 1, st: s1, ord: i });
        B.rect({ id: 'rk:' + i + ':b', x: lx, y: ly + sm * 1.35, w: Math.max(2, w), h: 10, fill: a.k === emp ? 'primary' : 'compare', st: s1, ord: i, ef: 'wachsen', ori: 'links' });
        B.text({ id: 'rk:' + i + ':v', x: lx + Math.max(2, w) + 10, y: ly + sm * 1.35 + 5, vAnchor: 'middle', text: GS.fmt(q, 1), size: sm, st: s1, ord: i }); ly += sm * 1.35 + 30; });
      if (B.plan === 'std' && emp) B.hebe(s2, ['emp', 'p:' + it.findIndex((a) => a.k === emp), 'bud', 'bud:t']);
    }
  });

  /* ================================================================ 106 Zwei-Wege-Sensitivität */
  GS.modul({
    key: 'zweiwege', gruppe: 'verteilung', name: 'Zwei-Wege-Sensitivität mit Gewinnschwelle', symbol: 'abwaegung',
    kurz: 'Ergebnis für jede Kombination zweier Treiber als Farbtabelle; Basisfall gerahmt, Gewinnschwelle als Treppenlinie zwischen den Feldern.',
    daten: { spalten: [{ k: 'zeile', label: 'Zeilentreiber', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'zeilenName', typ: 'text', label: 'Name Zeilentreiber', std: 'Treiber 1' }, { k: 'spaltenName', typ: 'text', label: 'Name Spaltentreiber', std: 'Treiber 2' }, { k: 'schwelle', typ: 'zahl', label: 'Schwellenwert', std: 0 }, { k: 'basisZeile', typ: 'zahl', label: 'Basisfall Zeile (1 bis n)', std: '' }, { k: 'basisSpalte', typ: 'zahl', label: 'Basisfall Spalte (1 bis n)', std: '' }, F.einheit, F.dec],
    plaene: [['zeile', 'Zeile für Zeile'], ['std', 'Werte, dann Schwelle und Basisfall'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der KI-Assistent rechnet sich ab 900 Nutzern, auch wenn nur 10 Minuten je Beratung gespart werden', untertitel: 'Kapitalwert in Mio. Euro nach aktiven Nutzern und Zeitersparnis je Beratung', quelle: 'Business Case KI-Assistent, Beispieldaten', kennzeichnung: 'annahme',
      felder: { zeilenName: 'Aktive Nutzer', spaltenName: 'Zeitersparnis je Beratung', schwelle: 0, basisZeile: 4, basisSpalte: 3, einheit: 'Mio. Euro', dec: 1 },
      daten: { spalten: [{ k: 'zeile', label: 'Nutzer', typ: 'text' }].concat(['5 min', '10 min', '15 min', '20 min', '25 min'].map((t, i) => ({ k: 's' + i, label: t, typ: 'zahl' }))),
        zeilen: [['600', -2.9, -1.6, -0.4, 0.8, 2.0], ['800', -2.3, -0.6, 1.0, 2.6, 4.2], ['900', -2.0, 0.3, 1.8, 3.6, 5.5], ['1.200', -1.0, 1.6, 4.2, 6.8, 9.3], ['1.600', 0.2, 3.7, 7.1, 10.5, 13.9], ['2.000', 1.4, 5.8, 10.0, 14.3, 18.5]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), C = B.reihen(); if (rows.length < 2 || C.length < 2) return B.warnung('Mindestens zwei Zeilen und zwei Spalten nötig.');
      const V = rows.map((r) => C.map((c) => GS.zahlLesen(r[c.k]))), all = [].concat(...V).filter((v) => v != null), schw = B.fn('schwelle', 0), d = dez(B, all), ein = B.f('einheit', '');
      if (!all.length) return B.warnung('Keine Daten.'); B.luecke(rows.length * C.length - all.length);
      const bz = B.fn('basisZeile', 0) - 1, bs = B.fn('basisSpalte', 0) - 1, lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const mo = Math.max(1e-9, GS.max(all) - schw), mu = Math.max(1e-9, schw - GS.min(all)), m = Math.max(mo, mu);
      const farbe = (v) => (v >= schw ? stufe([T.c.panel3, T.div[3], T.div[4]], 0.15 + 0.85 * (v - schw) / mo) : stufe([T.c.panel3, T.div[1], T.div[0]], 0.2 + 0.6 * (schw - v) / mu));
      const legW = 300, rlW = 200, kopf = lab * 3.4, cw = (box.w - rlW - legW - 30) / C.length, rh = Math.min(96, (box.h - kopf) / rows.length), x0 = box.x + rlW, y0 = box.y + kopf;
      B.text({ id: 'sp:n', x: x0, y: box.y, w: cw * C.length, text: B.f('spaltenName', B.t('Treiber 2')) + ' →', size: lab, weight: 700, color: 'title', align: 'center', st: 0, dim: false });
      B.text({ id: 'ze:n', x: box.x, y: box.y + lab * 1.8, w: rlW - 20, text: B.f('zeilenName', B.t('Treiber 1')) + ' ↓', size: lab, weight: 700, color: 'title', align: 'right', st: 0, dim: false });
      C.forEach((c, j) => B.text({ id: 'sp:' + j, x: x0 + j * cw, y: box.y + lab * 1.8, w: cw, text: c.label, size: lab, color: j === bs ? 'text' : 'muted', weight: j === bs ? 700 : 400, align: 'center', st: 0, dim: false }));
      const plan = B.plan, s2 = plan === 'zeile' ? rows.length + 1 : plan === 'std' ? 1 : 0;
      rows.forEach((r, i) => {
        const y = y0 + i * rh, st = plan === 'zeile' ? i + 1 : 0; if (plan === 'zeile') B.schritt(i + 1, B.f('zeilenName', '') + ' ' + zahlText(r.zeile));
        B.text({ id: 'ze:' + i, x: box.x, y, w: rlW - 20, h: rh, text: zahlText(r.zeile), size: lab, color: i === bz ? 'text' : 'muted', weight: i === bz ? 700 : 400, align: 'right', va: 'middle', st, bind: GS.D.cellBind(r, B, 'zeile') });
        C.forEach((c, j) => { const v = V[i][j]; if (v == null) { B.text({ id: 'c:' + i + ':' + j + ':t', x: x0 + j * cw, y, w: cw, h: rh, text: '–', size: lab, color: 'muted', align: 'center', va: 'middle', st, bind: GS.D.cellBind(r, B, c.k) }); return; }
          const col = farbe(v), base = { st, ord: i + j * 0.05, kat: v >= schw ? 'ueber' : 'unter', tip: GS.tip(B.f('zeilenName', '') + ' ' + zahlText(r.zeile) + ', ' + B.f('spaltenName', '') + ' ' + c.label, [GS.mitEinheit(GS.fmt(v, d), ein), v >= schw ? B.t('über der Schwelle') : B.t('unter der Schwelle')]), bind: GS.D.cellBind(r, B, c.k) };
          B.rect(Object.assign({}, base, { id: 'c:' + i + ':' + j, x: x0 + j * cw + 2, y: y + 2, w: cw - 4, h: rh - 4, fill: col, rx: 2, ef: 'einblenden' }));
          B.text(Object.assign({}, base, { id: 'c:' + i + ':' + j + ':t', x: x0 + j * cw, y, w: cw, h: rh, text: GS.fmt(v, d), size: lab, weight: i === bz && j === bs ? 700 : 400, color: GS.auf(col, T), align: 'center', va: 'middle', dl: 0.1 })); });
      });
      /* Treppenlinie entlang der Schwelle: Kanten zwischen Feldern über und unter der Schwelle */
      const seg = []; for (let i = 0; i < rows.length; i++) for (let j = 0; j < C.length; j++) { if (V[i][j] == null) continue; const o = V[i][j] >= schw;
        if (j + 1 < C.length && V[i][j + 1] != null && (V[i][j + 1] >= schw) !== o) seg.push([[x0 + (j + 1) * cw, y0 + i * rh], [x0 + (j + 1) * cw, y0 + (i + 1) * rh]]);
        if (i + 1 < rows.length && V[i + 1][j] != null && (V[i + 1][j] >= schw) !== o) seg.push([[x0 + j * cw, y0 + (i + 1) * rh], [x0 + (j + 1) * cw, y0 + (i + 1) * rh]]); }
      if (plan === 'std') { B.schritt(0, B.t('Ergebnis je Kombination')); B.schritt(1, B.t('Schwelle und Basisfall')); }
      if (plan === 'zeile') B.schritt(s2, B.t('Schwelle und Basisfall'));
      seg.forEach((sg, q) => B.line({ id: 'sw:' + q, x1: sg[0][0], y1: sg[0][1], x2: sg[1][0], y2: sg[1][1], stroke: 'text', sw: 5, cap: 'round', st: s2, ord: q * 0.01, ef: 'zeichnen', dim: false }));
      if (bz >= 0 && bs >= 0 && bz < rows.length && bs < C.length) B.rect({ id: 'basis', x: x0 + bs * cw - 1, y: y0 + bz * rh - 1, w: cw + 2, h: rh + 2, fill: null, stroke: 'primary', sw: 4, rx: 3, st: s2, ef: 'zeichnen', dim: false });
      const lx = box.x + box.w - legW + 20; let ly = y0;
      B.line({ id: 'lg:s', x1: lx, y1: ly + 12, x2: lx + 34, y2: ly + 12, stroke: 'text', sw: 5, st: s2, dim: false }); B.text({ id: 'lg:s:t', x: lx + 46, y: ly + 12, vAnchor: 'middle', w: legW - 66, text: B.t('Schwelle {v}', { v: GS.mitEinheit(GS.fmt(schw, d), ein) }), size: sm, maxLines: 1, st: s2, dim: false });
      ly += 40; B.rect({ id: 'lg:b', x: lx, y: ly, w: 34, h: 24, fill: null, stroke: 'primary', sw: 4, rx: 3, st: s2, dim: false }); B.text({ id: 'lg:b:t', x: lx + 46, y: ly + 12, vAnchor: 'middle', text: B.t('Basisfall'), size: sm, st: s2, dim: false });
      ly += 52; GS.range(9).forEach((q) => { const v = schw - m + q * m / 4; B.rect({ id: 'lg:f' + q, x: lx + q * 26, y: ly, w: 26, h: 18, fill: farbe(v), st: 0, dim: false, role: 'legende' }); });
      B.text({ id: 'lg:f:a', x: lx, y: ly + 24, text: B.t('darunter'), size: sm, color: 'muted', st: 0, dim: false }); B.text({ id: 'lg:f:b', x: lx + 9 * 26, y: ly + 24, anchor: 'end', text: B.t('darüber'), size: sm, color: 'muted', st: 0, dim: false });
      const nU = all.filter((v) => v >= schw).length;
      B.text({ id: 'lg:z', x: lx, y: ly + 70, w: legW - 30, text: B.t('{a} von {n} Kombinationen liegen über der Schwelle.', { a: nU, n: all.length }), size: sm, weight: 700, maxLines: 2, st: s2, dim: false });
    }
  });

  /* ================================================================ 107 Sunburst */
  GS.modul({
    key: 'sunburst', gruppe: 'anteile', name: 'Struktur über drei Ebenen (Sunburst)', symbol: 'kennzahl',
    kurz: 'Hierarchische Anteile als Ringe von innen nach außen; Farbe je Hauptbereich, Summe in der Mitte, Rangliste der größten Positionen daneben.',
    daten: { spalten: [{ k: 'ebene1', label: 'Ebene 1', typ: 'text' }, { k: 'ebene2', label: 'Ebene 2', typ: 'text' }, { k: 'ebene3', label: 'Ebene 3', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'mitteText', typ: 'text', label: 'Beschriftung Mitte', std: 'gesamt' }, { k: 'top', typ: 'zahl', label: 'Größte Positionen auflisten', std: 6 }],
    plaene: [['ebene', 'Ring für Ring'], ['bereich', 'Bereich für Bereich'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Knapp die Hälfte des Sicherheitsbudgets fließt in Erkennung, davon die Hälfte in Lizenzen', untertitel: 'Sicherheitsbudget 2027 nach Bereich, Kostenart und Position, in Mio. Euro', quelle: 'Budgetplanung 2027, Beispieldaten', felder: { einheit: 'Mio. Euro', dec: 1, mitteText: 'Budget 2027' },
      daten: { spalten: [{ k: 'ebene1', label: 'Bereich', typ: 'text' }, { k: 'ebene2', label: 'Kostenart', typ: 'text' }, { k: 'ebene3', label: 'Position', typ: 'text' }, { k: 'wert', label: 'Mio. Euro', typ: 'zahl' }],
        zeilen: [['Erkennung', 'Lizenzen', 'SIEM', 1.9], ['Erkennung', 'Lizenzen', 'EDR', 1.2], ['Erkennung', 'Personal', 'SOC-Team', 2.1], ['Erkennung', 'Dienstleister', 'Bereitschaft', 0.9], ['Identität', 'Lizenzen', 'Verzeichnis', 0.8], ['Identität', 'Projekte', 'Passkeys', 1.1], ['Identität', 'Personal', 'IAM-Team', 1.0], ['Resilienz', 'Projekte', 'Ausweichbetrieb', 1.4], ['Resilienz', 'Dienstleister', 'Tests', 0.6], ['Steuerung', 'Personal', 'ISMS', 0.9], ['Steuerung', 'Dienstleister', 'Prüfungen', 0.5], ['Schulung', 'Dienstleister', 'Kampagnen', 0.4], ['Schulung', 'Personal', 'Awareness', 0.3]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'wert').filter((r) => GS.num(r.wert) > 0); if (!rows.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), d = dez(B, rows.map((r) => GS.num(r.wert))), box = B.box, tot = GS.sum(rows.map((r) => GS.num(r.wert)));
      const baum = []; rows.forEach((r) => { const a = String(r.ebene1 || B.t('Weitere')), b = String(r.ebene2 || ''), c = String(r.ebene3 || ''), v = GS.num(r.wert);
        let n1 = baum.find((x) => x.k === a); if (!n1) { n1 = { k: a, v: 0, kinder: [] }; baum.push(n1); } n1.v += v;
        if (b) { let n2 = n1.kinder.find((x) => x.k === b); if (!n2) { n2 = { k: b, v: 0, kinder: [] }; n1.kinder.push(n2); } n2.v += v; if (c) n2.kinder.push({ k: c, v, kinder: [], r }); } });
      baum.sort((a, b) => b.v - a.v); baum.forEach((n) => { n.kinder.sort((a, b) => b.v - a.v); n.kinder.forEach((m) => m.kinder.sort((a, b) => b.v - a.v)); });
      const listW = Math.min(520, box.w * 0.32), R = Math.min(box.h / 2 - 4, (box.w - listW - 60) / 2), cx = box.x + (box.w - listW) / 2, cy = box.y + box.h / 2, r0 = R * 0.36, rw = (R - r0) / 3;
      const plan = B.plan; if (plan === 'ebene') ['Bereiche', 'Kostenarten', 'Positionen'].forEach((t, i) => B.schritt(i + 1, B.t(t))); if (plan === 'bereich') baum.forEach((n, i) => B.schritt(i + 1, n.k));
      const pos = [];
      const ring = (n, ebene, a0, gi, pfad) => {
        const a1 = a0 + 360 * n.v / tot, ri = r0 + ebene * rw, ra = ri + rw - 3, base = GS.farbe(T, 'reihe' + (gi + 1)) || T.series[gi % T.series.length], col = GS.mix(base, T.c.bg, ebene * 0.28);
        const st = plan === 'ebene' ? ebene + 1 : plan === 'bereich' ? gi + 1 : 0, id = 'sb:' + pfad;
        B.path({ id, segs: GS.P.sektor(cx, cy, ra, ri, a0 + 0.4, a1 - 0.4), fill: col, st, ord: a0 / 360, grp: 'b' + gi, ef: 'einblenden', tip: GS.tip(n.k, [GS.mitEinheit(GS.fmt(n.v, d), ein), B.t('{p} des Gesamtwerts', { p: GS.mitEinheit(GS.fmt(n.v / tot * 100, 1), '%') })]), bind: n.r ? GS.D.cellBind(n.r, B, 'wert') : undefined });
        const am = (a0 + a1) / 2, rm = (ri + ra) / 2, lw = rm * Math.PI * (a1 - a0) / 180;
        const tw = GS.textW(n.k, sm, 700, T) + 10, sa = Math.abs(Math.sin(am * Math.PI / 180)), ca = Math.abs(Math.cos(am * Math.PI / 180));
        if (tw * sa <= rw - 6 && tw * ca <= lw - 4) { const p = [cx + rm * Math.cos((am - 90) * Math.PI / 180), cy + rm * Math.sin((am - 90) * Math.PI / 180)]; B.text({ id: id + ':t', x: p[0] - lw / 2, y: p[1] - sm * 0.65, w: lw, h: sm * 1.3, text: n.k, size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', st, ord: a0 / 360, grp: 'b' + gi, maxLines: 1 }); }
        if (ebene === 2 || !n.kinder.length) pos.push({ n, gi, pfad });
        let a = a0; n.kinder.forEach((k, i) => { ring(k, ebene + 1, a, gi, pfad + '.' + i); a += 360 * k.v / tot; });
      };
      let a = 0; baum.forEach((n, gi) => { ring(n, 0, a, gi, String(gi)); a += 360 * n.v / tot; });
      B.text({ id: 'mitte:v', x: cx - r0, y: cy - lab * 1.2, w: 2 * r0, text: GS.fmt(tot, d), size: B.fs(40), weight: 700, color: 'title', align: 'center', st: 0, dim: false, ef: 'zaehlen', zahl: { wert: tot, dec: d } });
      B.text({ id: 'mitte:t', x: cx - r0 * 0.8, y: cy + lab * 0.8, w: 1.6 * r0, text: B.f('mitteText', B.t('gesamt')) + (ein ? ', ' + ein : ''), size: sm, color: 'muted', align: 'center', maxLines: 2, st: 0, dim: false });
      const lx = box.x + box.w - listW; let ly = box.y;
      B.text({ id: 'l:t', x: lx, y: ly, text: B.t('Bereiche'), size: lab, weight: 700, color: 'muted', st: 0, dim: false }); ly += lab * 1.6;
      baum.forEach((n, gi) => { const st = plan === 'bereich' ? gi + 1 : plan === 'ebene' ? 1 : 0, col = T.series[gi % T.series.length];
        B.rect({ id: 'l:' + gi + ':m', x: lx, y: ly + 3, w: 18, h: 18, fill: col, st, grp: 'b' + gi, role: 'legende' });
        B.text({ id: 'l:' + gi, x: lx + 30, y: ly, w: listW - 200, text: n.k, size: sm, weight: 700, maxLines: 1, st, grp: 'b' + gi });
        B.text({ id: 'l:' + gi + ':v', x: lx + listW, y: ly, anchor: 'end', text: GS.fmt(n.v, d) + '  ·  ' + GS.mitEinheit(GS.fmt(n.v / tot * 100, 0), '%'), size: sm, st, grp: 'b' + gi }); ly += sm * 1.55; });
      ly += sm; const topN = Math.max(0, Math.round(B.fn('top', 6)));
      if (topN) { B.text({ id: 't:t', x: lx, y: ly, text: B.t('Größte Positionen'), size: lab, weight: 700, color: 'muted', st: plan === 'ebene' ? 3 : 0, dim: false }); ly += lab * 1.6;
        pos.slice().sort((p, q) => q.n.v - p.n.v).slice(0, topN).forEach((p, i) => { const st = plan === 'ebene' ? 3 : plan === 'bereich' ? p.gi + 1 : 0, w = (listW - 150) * p.n.v / pos.reduce((m, q) => Math.max(m, q.n.v), 0);
          B.text({ id: 't:' + i, x: lx, y: ly, w: listW, text: p.n.k + ' (' + baum[p.gi].k + ')', size: sm, maxLines: 1, st, grp: 'b' + p.gi });
          B.rect({ id: 't:' + i + ':b', x: lx, y: ly + sm * 1.35, w: Math.max(2, w), h: 10, fill: T.series[p.gi % T.series.length], st, grp: 'b' + p.gi, ef: 'wachsen', ori: 'links' });
          B.text({ id: 't:' + i + ':v', x: lx + Math.max(2, w) + 10, y: ly + sm * 1.35 + 5, vAnchor: 'middle', text: GS.fmt(p.n.v, d), size: sm, st, grp: 'b' + p.gi }); ly += sm * 1.35 + 26; }); }
    }
  });

  /* ================================================================ 108 Polaritätsprofil */
  const MARKEN = ['kreis', 'quadrat', 'raute', 'dreieck'];
  GS.modul({
    key: 'vergleichsprofil', gruppe: 'vergleich', name: 'Polaritätsprofil mehrerer Angebote', symbol: 'abwaegung',
    kurz: 'Gegensatzpaare je Zeile auf einer Siebenerskala, je Angebot ein Profil mit eigener Markenform und Linienart; größte Abstände werden markiert.',
    daten: { spalten: [{ k: 'links', label: 'Pol links', typ: 'text' }, { k: 'rechts', label: 'Pol rechts', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'stufen', typ: 'zahl', label: 'Stufen der Skala', std: 7, grenze: [0, 100] }, { k: 'hebe', typ: 'text', label: 'Eigenes Angebot (Spaltenname)', std: '' }],
    plaene: [['reihe', 'Angebot für Angebot'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das eigene Sicherheitsangebot wirkt verlässlicher, aber schwerfälliger als die Konkurrenz', untertitel: 'Wahrnehmung durch 120 Fachbereichsleitungen, Mittelwerte auf einer Skala von 1 bis 7', quelle: 'Befragung interner Kunden, Beispieldaten', felder: { hebe: 'Eigenes Team' },
      daten: { spalten: [{ k: 'links', label: 'Pol links', typ: 'text' }, { k: 'rechts', label: 'Pol rechts', typ: 'text' }, { k: 'eigen', label: 'Eigenes Team', typ: 'zahl' }, { k: 'mdr', label: 'Externer Dienst', typ: 'zahl' }, { k: 'cloud', label: 'Cloud-Werkzeug', typ: 'zahl' }],
        zeilen: [['verlässlich', 'unberechenbar', 1.8, 3.1, 3.6], ['schnell', 'langsam', 5.1, 2.6, 2.2], ['verständlich', 'voller Fachbegriffe', 3.4, 4.6, 2.5], ['flexibel', 'starr', 5.4, 3.0, 2.8], ['nah am Geschäft', 'fern vom Geschäft', 2.5, 5.6, 5.9], ['günstig', 'teuer', 3.9, 5.2, 3.0], ['vorausschauend', 'reagierend', 4.6, 3.3, 4.4]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = GS.D.reihen(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const n = Math.max(3, Math.round(B.fn('stufen', 7))), hebe = B.f('hebe', ''), hk = hebe ? (R.find((r) => r.label === hebe) || {}).k : null; if (hebe && !hk) B.warnung('Angebot „{a}“ kommt in den Spalten nicht vor.', { a: hebe });
      const lab = B.fs('label'), sm = B.fs('klein'), dashes = [null, 'dash', 'dot', 'fein'];
      const farbe = (s, i) => (hk ? (s.k === hk ? T.c.primary : GS.mix(T.c.lineStrong, T.c.bg, 0.2 * (i % 3))) : s.color);
      const marke = (id, form, x, y, s, col, base) => {
        if (form === 'kreis') B.circle(Object.assign({}, base, { id, cx: x, cy: y, r: s, fill: col, stroke: 'bg', sw: 2, ef: 'wachsen', wvon: 0 }));
        else if (form === 'quadrat') B.rect(Object.assign({}, base, { id, x: x - s, y: y - s, w: 2 * s, h: 2 * s, fill: col, ef: 'wachsen', wvon: 0 }));
        else if (form === 'raute') B.poly(Object.assign({}, base, { id, pts: [[x, y - s * 1.3], [x + s * 1.3, y], [x, y + s * 1.3], [x - s * 1.3, y]], closed: true, fill: col, ef: 'wachsen', wvon: 0 }));
        else B.poly(Object.assign({}, base, { id, pts: [[x, y - s * 1.2], [x + s * 1.2, y + s * 0.9], [x - s * 1.2, y + s * 0.9]], closed: true, fill: col, ef: 'wachsen', wvon: 0 }));
      };
      const box0 = B.box, legH = lab * 2; let lgx = box0.x;
      const ord0 = R.slice().sort((a, b) => (a.k === hk ? -1 : 0) - (b.k === hk ? -1 : 0));
      const box = { x: box0.x, y: box0.y + legH, w: box0.w, h: box0.h - legH }, pw = Math.min(box.w * 0.22, GS.max(rows.map((r) => Math.max(GS.textW(String(r.links), lab, 400, T), GS.textW(String(r.rechts), lab, 400, T)))) + 30);
      const x0 = box.x + pw, x1 = box.x + box.w - pw, xs = (v) => x0 + (GS.clamp(v, 1, n) - 1) / (n - 1) * (x1 - x0), kopf = sm * 1.8, rh = (box.h - kopf) / rows.length;
      GS.range(n).forEach((q) => { B.line({ id: 'g:' + q, x1: xs(q + 1), y1: box.y + kopf - 4, x2: xs(q + 1), y2: box.y + box.h, stroke: q === (n - 1) / 2 ? 'lineStrong' : 'line', sw: q === (n - 1) / 2 ? 2 : 1, st: 0, dim: false, role: 'raster' }); B.text({ id: 'g:' + q + ':t', x: xs(q + 1), y: box.y, anchor: 'middle', text: String(q + 1), size: sm, color: 'muted', st: 0, dim: false }); });
      rows.forEach((r, i) => { const cy = box.y + kopf + (i + 0.5) * rh;
        B.text({ id: 'l:' + i, x: box.x, y: cy, vAnchor: 'middle', w: pw - 20, text: String(r.links), size: lab, align: 'right', maxLines: 1, st: 0, dim: false, bind: GS.D.cellBind(r, B, 'links') });
        B.text({ id: 'r:' + i, x: x1 + 20, y: cy, vAnchor: 'middle', w: pw - 20, text: String(r.rechts), size: lab, maxLines: 1, st: 0, dim: false, bind: GS.D.cellBind(r, B, 'rechts') }); });
      ord0.forEach((s) => { const i = R.indexOf(s), col = farbe(s, i), ly = box0.y + lab * 0.6, eigen = s.k === hk;
        B.line({ id: 'lg:' + s.k, x1: lgx, y1: ly, x2: lgx + 48, y2: ly, stroke: col, sw: eigen ? 5 : 3, dash: dashes[i % 4], st: 0, dim: false, role: 'legende', grp: s.k });
        marke('lg:' + s.k + ':m', MARKEN[i % 4], lgx + 24, ly, eigen ? 10 : 8, col, { st: 0, dim: false, role: 'legende', grp: s.k });
        const t = B.text({ id: 'lg:' + s.k + ':t', x: lgx + 60, y: ly, vAnchor: 'middle', text: s.label, size: lab, weight: eigen ? 700 : 400, st: 0, dim: false, role: 'legende', grp: s.k }); lgx += 60 + t.w + 36; });
      B.luecke(GS.sum(rows.map((r) => R.filter((s) => GS.zahlLesen(r[s.k]) == null).length)));
      GS.D.meldeSkala(B, rows, [...R.map((s) => s.k)], 1, n);
      const ord = R.slice().sort((a, b) => (a.k === hk) - (b.k === hk));
      ord.forEach((s) => { const i = R.indexOf(s), eigen = s.k === hk, col = farbe(s, i), st = B.plan === 'reihe' ? i + 1 : 0; if (B.plan === 'reihe') B.schritt(st, s.label);
        /* fehlende Werte auslassen: keine Marke, die Linie verbindet die vorhandenen */
        const da = GS.range(rows.length).filter((q) => GS.zahlLesen(rows[q][s.k]) != null); if (!da.length) return;
        const pts = da.map((q) => [xs(GS.num(rows[q][s.k])), box.y + kopf + (q + 0.5) * rh]), base = { st, grp: s.k, tip: GS.tip(s.label, da.map((q) => rows[q]).map((r) => B.t('{a} bis {b}: {v}', { a: r.links, b: r.rechts, v: GS.fmt(GS.num(r[s.k]), 1) }))) };
        B.poly(Object.assign({}, base, { id: 'p:' + s.k, pts, stroke: col, sw: eigen ? 5 : 3, dash: dashes[i % 4], ef: 'zeichnen', cap: 'round' }));
        pts.forEach((p, z) => { const q = da[z]; marke('p:' + s.k + ':' + q, MARKEN[i % 4], p[0], p[1], eigen ? 11 : 8, col, Object.assign({}, base, { ord: 1 + q * 0.01, dl: 0.4 + q * 0.04, bind: GS.D.cellBind(rows[q], B, s.k) })); }); });
      if (hk && R.length > 1) {
        const s2 = B.plan === 'reihe' ? R.length + 1 : 0; if (B.plan !== 'alles') B.schritt(s2, B.t('Größte Abstände'));
        const abst = rows.map((r, q) => ({ q, d: GS.zahlLesen(r[hk]) == null ? 0 : GS.max(R.filter((s) => s.k !== hk && GS.zahlLesen(r[s.k]) != null).map((s) => Math.abs(GS.num(r[s.k]) - GS.num(r[hk])))) })).sort((a, b) => b.d - a.d).slice(0, 2);
        abst.forEach((a, z) => { const cy = box.y + kopf + (a.q + 0.5) * rh; B.rect({ id: 'ab:' + z, x: box.x - 6, y: cy - rh * 0.42, w: box.w + 12, h: rh * 0.84, fill: null, stroke: 'text', sw: 2, dash: 'fein', rx: 6, st: s2, ord: z, ef: 'zeichnen', dim: false });
          B.text({ id: 'ab:' + z + ':t', x: box.x + box.w - 300, y: cy - rh * 0.42 - sm * 1.3, w: 300, h: sm * 1.2, text: B.t('größter Abstand {v}', { v: GS.fmt(a.d, 1) }), size: sm, weight: 700, color: 'muted', align: 'right', va: 'middle', st: s2, dim: false }); });
      }
    }
  });

  /* ================================================================ 109 Kapazität und Bedarf */
  GS.modul({
    key: 'kapazitaet', gruppe: 'verteilung', name: 'Kapazität gegen Bedarf mit Engpässen', symbol: 'kennzahl',
    kurz: 'Gestapelter Bedarf je Periode gegen die verfügbare Kapazität als Treppenlinie; Überlast wird je Periode beziffert, Auslastung darunter.',
    daten: { spalten: [{ k: 'monat', label: 'Periode', typ: 'text' }, { k: 'kapazitaet', label: 'Kapazität', typ: 'zahl' }], frei: 'zahl', min: 1 },
    felder: [F.einheit, F.dec, { k: 'grenze', typ: 'zahl', label: 'Zielauslastung in %', std: 85 }],
    plaene: [['reihe', 'Bedarf je Art, dann Kapazität'], ['periode', 'Periode für Periode'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im zweiten Quartal 2027 fehlen dem Sicherheitsteam über 800 Personentage', untertitel: 'Bedarf nach Art und verfügbare Kapazität in Personentagen je Monat, 2027', quelle: 'Ressourcenplanung, Beispieldaten', kennzeichnung: 'annahme', felder: { einheit: 'PT' },
      daten: { spalten: [{ k: 'monat', label: 'Monat', typ: 'text' }, { k: 'kapazitaet', label: 'Kapazität', typ: 'zahl' }, { k: 'betrieb', label: 'Betrieb', typ: 'zahl' }, { k: 'projekte', label: 'Projekte', typ: 'zahl' }, { k: 'pruefung', label: 'Prüfungen', typ: 'zahl' }, { k: 'vorfall', label: 'Vorfälle (Reserve)', typ: 'zahl' }],
        zeilen: [['Jan', 820, 380, 260, 60, 80], ['Feb', 820, 380, 300, 40, 80], ['Mär', 860, 390, 340, 90, 80], ['Apr', 860, 390, 420, 160, 90], ['Mai', 840, 400, 470, 210, 90], ['Jun', 800, 400, 440, 170, 90], ['Jul', 760, 380, 300, 50, 80], ['Aug', 700, 360, 260, 30, 80], ['Sep', 880, 390, 330, 60, 80], ['Okt', 900, 390, 360, 90, 80], ['Nov', 900, 400, 340, 120, 80], ['Dez', 760, 380, 220, 40, 80]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = GS.D.reihen(B, ['kapazitaet']); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), ziel = B.fn('grenze', 85);
      const Mg = GS.D.mengen(B, rows, ['kapazitaet'].concat(R.map((s) => s.k))), kap = Mg[0], bed = rows.map((r, i) => R.map((s, j) => Mg[j + 1][i])), sum = bed.map(GS.sum), d = dez(B, [].concat(kap, sum));
      /* fehlender oder negativer Bedarf zählt nicht mit (GS.D.mengen meldet beides); ohne Kapazität gibt es in dieser Periode weder Linie noch Auslastung */
      B.legende(R.map((s) => ({ name: s.label, color: s.color, grp: s.k })).concat([{ name: B.t('Kapazität'), color: T.c.text, marker: 'linie' }]));
      const box = B.box, x0 = box.x + 80, x1 = box.x + box.w - 220, auslH = sm * 3.2, top = box.y + lab * 1.6, bot = box.y + box.h - lab * 1.8 - auslH;
      const [lo, hi] = GS.nice(0, GS.max(sum.concat(kap)), 5), ys = GS.lin(lo, hi, bot, top), band = GS.band(rows.length, x0, x1, 0.25);
      const plan = B.plan, stK = plan === 'reihe' ? R.length + 1 : 0;
      if (plan === 'reihe') { R.forEach((s, j) => B.schritt(j + 1, s.label)); B.schritt(stK, B.t('Kapazität und Engpässe')); } if (plan === 'periode') rows.forEach((r, i) => B.schritt(i + 1, String(r.monat)));
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {});
      B.line({ id: 'basis', x1: x0 - 8, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      rows.forEach((r, i) => {
        const p = String(r.monat), stP = plan === 'periode' ? i + 1 : 0; let acc = 0;
        B.text({ id: 'x:' + i, x: band.mitte(i) - 60, y: bot + 10, w: 120, text: p, size: lab, color: 'muted', align: 'center', st: 0, dim: false, role: 'achse', bind: GS.D.cellBind(r, B, 'monat') });
        R.forEach((s, j) => { const v = bed[i][j]; if (v == null) return; const st = plan === 'reihe' ? j + 1 : stP;
          B.rect({ id: 'b:' + i + ':' + s.k, x: band.pos(i), y: ys(acc + v), w: band.bw, h: ys(acc) - ys(acc + v), fill: s.color, stroke: 'bg', sw: 1, st, ord: i, grp: s.k, ef: 'wachsen', ori: 'unten', ankerY: bot, tip: GS.tip(p + ': ' + s.label, [GS.mitEinheit(GS.fmt(v, d), ein)]), bind: GS.D.cellBind(r, B, s.k) }); acc += v; });
        if (kap[i] == null) return;
        const ueber = sum[i] - kap[i], ausl = kap[i] > 0 ? sum[i] / kap[i] * 100 : null, st2 = plan === 'periode' ? stP : stK;
        if (ueber > 0) { B.rect({ id: 'u:' + i, x: band.pos(i) - 3, y: ys(sum[i]) - 3, w: band.bw + 6, h: ys(kap[i]) - ys(sum[i]) + 3, fill: null, stroke: 'grenze', sw: 3, st: st2, ord: i, ef: 'zeichnen', tip: GS.tip(B.t('{p}: Überlast', { p }), [B.t('{v} über Kapazität', { v: GS.mitEinheit(GS.fmt(ueber, d), ein) })]) });
          B.text({ id: 'u:' + i + ':t', x: band.mitte(i) - 70, y: ys(sum[i]) - sm * 1.5, w: 140, text: '+' + GS.fmt(ueber, d), size: sm, weight: 700, color: 'negText', align: 'center', st: st2, ord: i, dl: 0.3 }); }
        const ya = bot + lab * 1.6 + 6;
        /* mit einer Lücke im Bedarf wäre die Auslastung zu niedrig, bei Kapazität 0 gibt es keine: Strich statt Prozentwert */
        if (ausl == null || bed[i].includes(null)) { B.text({ id: 'a:' + i, x: band.mitte(i) - 60, y: ya, w: 120, h: sm * 1.4, text: '–', size: sm, color: 'muted', align: 'center', va: 'middle', st: st2, ord: i }); return; }
        B.text({ id: 'a:' + i, x: band.mitte(i) - 60, y: ya, w: 120, h: sm * 1.4, text: GS.mitEinheit(GS.fmt(ausl, 0), '%'), size: sm, weight: ausl > 100 ? 700 : 400, color: ausl > 100 ? '#FFFFFF' : ausl > ziel ? 'text' : 'muted', fill: ausl > 100 ? 'neg' : ausl > ziel ? 'hinweis' : null, rx: 3, align: 'center', va: 'middle', st: st2, ord: i, tip: GS.tip(p, [B.t('Auslastung {p}', { p: GS.mitEinheit(GS.fmt(ausl, 0), '%') }), B.t('Ziel bis {p}', { p: GS.mitEinheit(GS.fmt(ziel, 0), '%') })]) });
      });
      B.text({ id: 'a:t', x: x1 + 20, y: bot + lab * 1.6 + 6, w: 200, h: sm * 1.4, text: B.t('Auslastung'), size: sm, weight: 700, color: 'muted', va: 'middle', st: stK, dim: false });
      /* Treppenlinie je zusammenhängendem Abschnitt mit Kapazität */
      const trs = [[]]; rows.forEach((r, i) => { if (kap[i] == null) { trs.push([]); return; } const xa = band.pos(i) - (band.step - band.bw) / 2; trs[trs.length - 1].push([xa, ys(kap[i])], [xa + band.step, ys(kap[i])]); });
      trs.filter((tr) => tr.length).forEach((tr, q) => B.poly({ id: q ? 'kap:' + q : 'kap', pts: tr, stroke: 'text', sw: 4, st: stK, ef: 'zeichnen', grp: 'kap', tip: GS.tip(B.t('Kapazität'), rows.map((r, i) => (kap[i] == null ? null : r.monat + ': ' + GS.mitEinheit(GS.fmt(kap[i], d), ein)))) }));
      const fehl = GS.sum(sum.map((s, i) => (kap[i] == null ? 0 : Math.max(0, s - kap[i])))), nE = sum.filter((s, i) => kap[i] != null && s > kap[i]).length, letzteK = kap.filter((v) => v != null).pop();
      if (letzteK == null) return;
      B.text({ id: 'k:t', x: x1 + 20, y: ys(letzteK) - lab * 0.7, w: 200, text: B.t('Kapazität'), size: lab, weight: 700, st: stK });
      /* „Engpassmonate“ nur, wenn alle Perioden Monate sind (Jan, März 2027, 03/2027, 2027-03) */
      const monate = rows.every((r) => /^((jan|feb|mär|maer|mar|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|dez|dec)[a-zé]*\.?(\s*'?\d{2,4})?|(0?[1-9]|1[0-2])[./-](20)?\d{2}|\d{4}-(0[1-9]|1[0-2]))$/i.test(String(r.monat).trim()));
      B.text({ id: 'f:t', x: x1 + 20, y: (top + bot) / 2, w: 200, text: nE ? B.tn(nE, monate ? '1 Engpassmonat, zusammen {v} Überlast' : '1 Engpass, zusammen {v} Überlast', monate ? '{n} Engpassmonate, zusammen {v} Überlast' : '{n} Engpässe, zusammen {v} Überlast', { v: GS.mitEinheit(GS.fmt(fehl, d), ein) }) : B.t('Keine Überlast'), size: sm, weight: 700, color: nE ? 'negText' : 'posText', maxLines: 4, st: stK });
    }
  });
})();
