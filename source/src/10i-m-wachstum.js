/* vizfoo · Module: Wachstum und Märkte
   Umsatz nach Kundenjahrgängen (Kohortenschichtung), Wachstumsbilanz mit Quick Ratio, bewegte Blasen über die Zeit,
   Wertverluste vom Höchststand (Unterwasserkurve), Wirkung eines Ereignisses (Ereignisstudie mit Marktmodell). */
'use strict';

(() => {
  const D = GS.D, S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const pz = (f, d) => GS.mitEinheit(GS.fmt(f * 100, d != null ? d : 0), '%');
  const pzS = (f, d) => GS.mitEinheit(GS.fmtS(f * 100, d != null ? d : 1), '%');
  /* Wort im englischen Satz klein (Bezeichnungen wie „New customers“ mitten im Satz), nur wenn das erste Wort schlicht großgeschrieben ist; im Deutschen unverändert */
  const kleinEn = (s) => (GS.inhalt === 'en' && /^[A-Z][a-z]+$/.test(String(s).split(/\s/)[0]) ? String(s).charAt(0).toLowerCase() + String(s).slice(1) : s);
  /* Ausgangswert: steht die Einheit vor der Zahl (englische Währung), bekommt auch er die Einheit („from USD 3.5k to USD 21.0k“) */
  const vonWert = (v, dec, ein) => (GS.einheitTeile(ein).praefix ? GS.mitEinheit(GS.fmt(v, dec), ein) : GS.fmt(v, dec));
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel Mio. Euro, Tsd. Euro' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  /* kleiner Pseudozufall mit festem Startwert (für die Beispieldaten), dazu normalverteilte Werte */
  const zufall = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = (rnd) => () => { const u = Math.max(1e-9, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const spLabel = (B, k, std) => { const s = B.spalten().find((x) => x.k === k); return (s && s.label) || std; };
  /* Kernsatz über der Grafik: große Zahl, daneben der Satz; verkleinert die Inhaltsfläche */
  const kopf = (B, o) => {
    const T = B.T, box = B.box, big = B.fs('zahl'), lab = B.fs('label'), base = { st: o.st || 0, dim: false };
    const zw = GS.textW(o.zahlText, big, 700, T) + 30, th = Math.round(big * 1.22);
    B.text(Object.assign({ id: 'kern:z', x: box.x, y: box.y, text: o.zahlText, size: big, weight: 700, color: o.farbe || 'title', ord: 0, ef: o.zahl ? 'zaehlen' : 'einblenden', zahl: o.zahl, maxLines: 1 }, base));
    B.text(Object.assign({ id: 'kern:t', x: box.x + zw, y: box.y, w: box.w - zw, h: th, va: 'middle', text: o.text, size: lab, color: 'text', ord: 1, ef: 'einblenden', dl: 0.25, maxLines: 2 }, base));
    B.line(Object.assign({ id: 'kern:l', role: 'achse', x1: box.x, y1: box.y + th + 14, x2: box.x + box.w, y2: box.y + th + 14, stroke: 'line', sw: 1, ef: 'einblenden' }, { st: 0, dim: false }));
    const used = th + 40; B.box = { x: box.x, y: box.y + used, w: box.w, h: box.h - used };
  };
  /* waagerechte Rasterlinien mit Beschriftung links */
  const yRaster = (B, ysk, x0, x1, ticks, fmt, pre) => {
    ticks.forEach((t, i) => B.line({ id: (pre || 'gr') + ':' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
    GS.wertAchse(B, ysk, x0, ticks, { fmt, marke: false, id: (pre || 'gr') + 't' });
  };
  /* Beschriftung von Zeitpunkten mit Ausdünnung */
  const zeitLabels = (B, xs, xp, y, breite, pre) => {
    const lab = B.fs('klein'), mw = GS.max(xs.map((x) => GS.textW(x, lab, 400, B.T))) + 22, every = Math.max(1, Math.ceil(xs.length / Math.max(2, Math.floor(breite / mw))));
    xs.forEach((x, i) => { if (i % every === 0 || (i === xs.length - 1 && (i % every) >= every / 2)) B.text({ id: (pre || 'xl') + ':' + i, role: 'achse', x: xp(i), y, anchor: 'middle', text: x, size: lab, color: 'muted', st: 0, ef: 'einblenden', dim: false }); });
  };
  /* Legende in einer Zeile rechtsbündig (spart die eigene Legendenzeile); false, wenn sie nicht passt */
  const legendeZeile = (B, items, xl, xr, y) => {
    const T = B.T, size = B.fs('klein'), mk = Math.round(size * 0.8), gap = 28, ws = items.map((it) => mk + 8 + GS.textW(it.name, size, 400, T)), tot = GS.sum(ws) + gap * (items.length - 1);
    if (xr - tot < xl) return false;
    let x = xr - tot;
    items.forEach((it, i) => {
      const cy = y + size * 0.62, base = { st: 0, role: 'legende', grp: it.grp, legende: it.grp, ord: 0, dim: false, ef: 'einblenden' };
      B.circle(Object.assign({ id: 'leg:' + i + ':m', cx: x + mk / 2, cy, r: mk / 2, fill: it.color }, base));
      B.text(Object.assign({ id: 'leg:' + i + ':t', x: x + mk + 8, y: cy, vAnchor: 'middle', text: it.name, size, color: 'muted' }, base));
      x += ws[i] + gap;
    });
    B.root.legende0 = items; return true;
  };
  const einheitZahl = (L, ein) => { const eins = { Monate: 'Monat', Tage: 'Tag', Wochen: 'Woche', Jahre: 'Jahr', Quartale: 'Quartal', Handelstage: 'Handelstag', months: 'month', days: 'day', weeks: 'week', years: 'year', quarters: 'quarter', 'trading days': 'trading day' }; return GS.fmt(L) + ' ' + (L === 1 && eins[ein] ? eins[ein] : ein); };
  const einheitDativ = (L, ein) => { const eins = { Monate: 'Monat', Tage: 'Tag', Wochen: 'Woche', Jahre: 'Jahr', Quartale: 'Quartal', Handelstage: 'Handelstag' }; return GS.fmt(L) + ' ' + (L === 1 && eins[ein] ? eins[ein] : (/e$/.test(ein) ? ein + 'n' : ein)); };

  /* ================================================================ Kohortenschichtung */
  const KOH = { j: ['2019', '2020', '2021', '2022', '2023', '2024', '2025'],
    v: [[4.0, 4.6, 5.0, 5.2, 5.3, 5.2, 5.1], [3.5, 3.7, 3.9, 4.0, 4.0, 3.9], [4.8, 5.6, 6.0, 6.2, 6.3], [5.5, 6.3, 6.8, 7.0], [6.2, 6.6, 7.0], [6.8, 8.0], [7.4]] };
  const kohZeilen = []; KOH.j.forEach((k, c) => KOH.v[c].forEach((v, i) => kohZeilen.push([k, KOH.j[c + i], v])));
  GS.modul({
    key: 'kohortenschicht', gruppe: 'anteile', name: 'Umsatz nach Kundenjahrgängen (Kohortenschichtung)', symbol: 'kennzahl',
    kurz: 'Umsatz je Zeitpunkt als gestapelte Schichten der Kundenjahrgänge, der älteste unten. Berechnet die Bindung jedes Jahrgangs nach einem Jahr (Net Revenue Retention) und den Anteil des Umsatzes aus Bestandskunden im letzten Zeitpunkt.',
    daten: { spalten: [{ k: 'kohorte', label: 'Jahrgang', typ: 'text' }, { k: 'zeitpunkt', label: 'Zeitpunkt', typ: 'text' }, { k: 'umsatz', label: 'Umsatz', typ: 'zahl' }] },
    felder: [F.einheit, F.dec, { k: 'abstand', typ: 'zahl', label: 'Zeitpunkte je Jahr (für die Bindung nach einem Jahr)', std: 1, hilfe: '1 bei Jahren, 4 bei Quartalen, 12 bei Monaten' }],
    plaene: [['std', 'Schichten, Bindung, Bestandskunden'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Gut vier Fünftel des Umsatzes 2025 kommen von Bestandskunden', untertitel: 'Umsatz nach Jahr des Vertragsbeginns in Mio. Euro', quelle: 'Vertriebscontrolling, Beispieldaten',
      felder: { einheit: 'Mio. Euro', abstand: 1 },
      daten: { spalten: [{ k: 'kohorte', label: 'Jahrgang', typ: 'text' }, { k: 'zeitpunkt', label: 'Jahr', typ: 'text' }, { k: 'umsatz', label: 'Umsatz', typ: 'zahl' }], zeilen: kohZeilen }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const rows = B.zeilen().filter((r) => !leer(r.kohorte) && !leer(r.zeitpunkt));
      const zp = []; rows.forEach((r) => { const z = String(r.zeitpunkt); if (!zp.includes(z)) zp.push(z); });
      if (zp.every((z) => GS.isNum(z))) zp.sort((a, b) => GS.num(a) - GS.num(b));
      let n = zp.length; if (n < 2) return B.warnung('Mindestens zwei Zeitpunkte nötig.');
      const namen = [], map = {};
      /* leere Zelle: Die Schicht und damit die Summe sind an diesem Zeitpunkt unbekannt, der Stapel ist dort unterbrochen; am Ende endet er früher.
         Eine Kombination ohne Zeile heißt dagegen: Den Jahrgang gab es da noch nicht oder nicht mehr */
      const offen = zp.map(() => false); D.mengen(B, rows, ['umsatz']);
      rows.forEach((r) => { const k = String(r.kohorte), i = zp.indexOf(String(r.zeitpunkt)); if (!map[k]) { map[k] = { k, v: zp.map(() => 0), r: zp.map(() => null), f: zp.map(() => false) }; namen.push(k); } if (D.fehlt(r.umsatz) || GS.num(r.umsatz) < 0) { offen[i] = map[k].f[i] = true; return; } map[k].v[i] += GS.num(r.umsatz); if (!map[k].r[i]) map[k].r[i] = r; });
      while (n && offen[n - 1]) n--; zp.length = n; if (n < 2) return B.warnung('Mindestens zwei Zeitpunkte nötig.');
      const K = namen.map((k, o) => Object.assign(map[k], { o, s: map[k].v.findIndex((v, i) => v > 0 || map[k].f[i]) })).filter((c) => c.s >= 0 && c.s < n).sort((a, b) => a.s - b.s || a.o - b.o), nk = K.length;
      if (!nk) return B.warnung('Keine Umsätze.');
      const a = Math.max(1, Math.round(B.fn('abstand', 1))), dec = D.dec(B, [].concat(...K.map((c) => c.v.slice(0, n))));
      K.forEach((c) => { c.nrr = c.s + a < n && c.v[c.s] > 0 && !c.f[c.s + a] ? c.v[c.s + a] / c.v[c.s] : null; });
      const mitN = K.filter((c) => c.nrr != null), nrrW = mitN.length ? GS.sum(mitN.map((c) => c.v[c.s + a])) / GS.sum(mitN.map((c) => c.v[c.s])) : null;
      const tot = zp.map((z, i) => (offen[i] ? 0 : GS.sum(K.map((c) => c.v[i])))), neuL = GS.sum(K.filter((c) => c.s === n - 1).map((c) => c.v[n - 1])), anteil = tot[n - 1] > 0 ? 1 - neuL / tot[n - 1] : 0;
      const neuAlle = K.filter((c) => c.s === n - 1), neu = neuAlle.length === 1 ? neuAlle[0] : null, st = (k) => (plan ? k : 0);
      if (plan) ['Jahrgänge von unten nach oben', 'Bindung nach einem Jahr', 'Anteil der Bestandskunden'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      kopf(B, { zahlText: pz(anteil), zahl: { wert: anteil * 100, dec: 0, suffix: GS.einheitSuffix('%') }, st: st(3),
        text: (neu ? B.t('des Umsatzes {z} stammen von Bestandskunden früherer Jahrgänge, {p} vom Jahrgang {k}.', { z: zp[n - 1], p: pz(1 - anteil), k: neu.k }) : neuAlle.length > 1 ? B.t('des Umsatzes {z} stammen von Bestandskunden früherer Jahrgänge, {p} von {n} neuen Jahrgängen.', { z: zp[n - 1], p: pz(1 - anteil), n: neuAlle.length }) : B.t('des Umsatzes {z} stammen von Bestandskunden früherer Jahrgänge.', { z: zp[n - 1] }))
          + (nrrW != null ? ' ' + B.t('Nach einem Jahr erzielten die Jahrgänge im Mittel {p} ihres Startumsatzes.', { p: pz(nrrW) }) : '') });
      const box = B.box;
      /* Stapel: ältester Jahrgang unten */
      const Y0 = [], Y1 = []; for (let k = 0; k < nk; k++) { Y0.push([]); Y1.push([]); }
      for (let i = 0; i < n; i++) { let y = 0; K.forEach((c, k) => { Y0[k][i] = y; y += c.v[i]; Y1[k][i] = y; }); }
      const [, hi] = GS.nice(0, GS.max(tot) || 1, 5), yt = GS.ticks(0, hi, 5), fy = (v) => GS.fmt(v, GS.decFor(yt));
      const tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
      const nameW = GS.max(K.map((c) => GS.textW(c.k, lab, 700, T))), valW = Math.max(GS.textW(B.t('Bindung (NRR)'), sm, 400, T), GS.textW(GS.mitEinheit('100', '%'), lab, 400, T), GS.textW(B.t('offen'), lab, 400, T));
      const colW = 30 + Math.max(nameW, GS.textW(spLabel(B, 'kohorte', B.t('Jahrgang')), sm, 400, T)) + 22 + valW;
      const x0 = box.x + tickW, x1 = box.x + box.w - colW, top = box.y + sm * 2, bot = box.y + box.h - sm * 1.9, xp = (i) => x0 + i * (x1 - x0) / (n - 1), ysk = GS.lin(0, hi, bot, top);
      GS.achsTitel(B, ein ? B.t('Umsatz in {e}', { e: ein }) : B.t('Umsatz'), box.x, box.y, { id: 'ytitel' });
      yRaster(B, ysk, x0, x1, yt, fy);
      zeitLabels(B, zp, xp, bot + 6, x1 - x0);
      const fills = K.map((c, k) => stufe(T.seq, nk > 1 ? 0.97 - 0.62 * k / (nk - 1) : 0.85));
      K.forEach((c, k) => {
        const i0 = Math.max(0, c.s - 1), segs = [];
        D.abschnitte(zp.map((z, i) => (i < i0 || offen[i] ? null : i))).forEach((t) => {
          const p = D.stuetzen(t, xp, n);
          p.forEach(([i, x], q) => segs.push([q ? 'L' : 'M', x, ysk(Y1[k][i])]));
          p.slice().reverse().forEach(([i, x]) => segs.push(['L', x, ysk(Y0[k][i])]));
          segs.push(['Z']);
        });
        const istNeu = c.s === n - 1, fill = istNeu && !plan ? T.c.accent : fills[k];
        B.path({ id: 'sch:' + k, segs, fill, stroke: 'bg', sw: 2, st: st(1), ord: k, ef: 'aufdecken', ori: 'unten', dl: 0.12 * k, grp: c.k, kat: c.k, zv: istNeu && plan ? { 3: { fill: T.c.accent } } : undefined,
          tip: GS.tip(spLabel(B, 'kohorte', B.t('Jahrgang')) + ' ' + c.k, [c.f[c.s] ? null : zp[c.s] + ': ' + fz(c.v[c.s], dec, ein), zp[n - 1] + ': ' + fz(c.v[n - 1], dec, ein), c.nrr != null ? B.t('Bindung nach einem Jahr: {p}', { p: pz(c.nrr) }) : null]) });
        /* Trefferflächen je Zelle */
        for (let i = c.s; i < n; i++) if (c.v[i] > 0 && !offen[i]) {
          const dx = (x1 - x0) / (n - 1), xa = Math.max(x0, xp(i) - dx / 2), xb = Math.min(x1, xp(i) + dx / 2);
          B.rect({ id: 'hit:' + k + ':' + i, x: xa, y: ysk(Y1[k][i]), w: xb - xa, h: Math.max(4, ysk(Y0[k][i]) - ysk(Y1[k][i])), hit: true, st: st(1), grp: c.k, bind: c.r[i] ? D.cellBind(c.r[i], B, 'umsatz') : undefined,
            tip: GS.tip(spLabel(B, 'kohorte', B.t('Jahrgang')) + ' ' + c.k + ', ' + zp[i], [fz(c.v[i], dec, ein), B.t('{p} des Umsatzes', { p: pz(tot[i] ? c.v[i] / tot[i] : 0, 1) }), i > c.s && c.v[c.s] > 0 ? B.t('{p} des Startumsatzes', { p: pz(c.v[i] / c.v[c.s]) }) : null]) });
        }
      });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      /* Beschriftung rechts, entzerrt */
      const items = K.map((c, k) => ({ k, c, y: ysk((Y0[k][n - 1] + Y1[k][n - 1]) / 2), ly: ysk((Y0[k][n - 1] + Y1[k][n - 1]) / 2), h: lab * 1.3 }));
      GS.entzerren(items, top, bot);
      const xn = x1 + 30, xr = box.x + box.w;
      B.text({ id: 'kh:n', x: xn, y: box.y, text: spLabel(B, 'kohorte', B.t('Jahrgang')), size: sm, color: 'muted', st: st(1), dim: false, ef: 'einblenden' });
      B.text({ id: 'kh:v', x: xr, y: box.y, anchor: 'end', text: B.t('Bindung (NRR)'), size: sm, color: 'muted', st: st(2), dim: false, ef: 'einblenden' });
      items.forEach((it) => {
        const c = it.c, k = it.k, istNeu = c.s === n - 1, base = { st: st(1), ord: k, dl: 0.12 * k + 0.3, grp: c.k };
        const pts = Math.abs(it.y - it.ly) < 1.5 ? [[x1 + 4, it.ly], [x1 + 22, it.ly]] : [[x1 + 4, it.ly], [x1 + 12, it.ly], [x1 + 12, it.y], [x1 + 22, it.y]];
        B.poly(Object.assign({ id: 'kl:' + k, pts, stroke: 'lineStrong', sw: 1.5, role: 'connector', ef: 'einblenden' }, base));
        const nc = istNeu && !plan ? GS.textFarbe(T.c.accent, T) : T.c.text;
        B.text(Object.assign({ id: 'kn:' + k, x: xn, y: it.y, vAnchor: 'middle', text: c.k, size: lab, weight: 700, color: nc, ef: 'einblenden', zv: istNeu && plan ? { 3: { color: GS.textFarbe(T.c.accent, T) } } : undefined }, base));
        const vt = c.nrr != null ? pz(c.nrr) : istNeu ? B.t('neu') : B.t('offen');
        B.text(Object.assign({ id: 'kv:' + k, x: xr, y: it.y, vAnchor: 'middle', anchor: 'end', text: vt, size: lab, color: c.nrr != null ? 'text' : 'muted', ef: c.nrr != null ? 'zaehlen' : 'einblenden', zahl: c.nrr != null ? { wert: c.nrr * 100, dec: 0, suffix: GS.einheitSuffix('%') } : undefined }, base, { st: st(2), dl: 0.08 * k + 0.2 }));
      });
    }
  });

  /* ================================================================ Wachstumsbilanz */
  GS.modul({
    key: 'wachstumsbilanz', gruppe: 'zahlen', name: 'Wachstumsbilanz (neu, Ausbau, Rückgang, Abgang)', symbol: 'kennzahl',
    kurz: 'Je Zeitraum Zugewinne aus Neukunden und Ausbau über der Nulllinie, Verluste aus Rückgang und Abgang darunter, dazu die Nettoveränderung als Linie. Die Quick Ratio (Zugewinne geteilt durch Verluste) wird je Zeitraum berechnet und am Ziel gemessen.',
    daten: { spalten: [{ k: 'zeitraum', label: 'Zeitraum', typ: 'text' }, { k: 'neu', label: 'Neu', typ: 'zahl' }, { k: 'ausbau', label: 'Ausbau', typ: 'zahl' }, { k: 'rueckgang', label: 'Rückgang', typ: 'zahl' }, { k: 'abgang', label: 'Abgang', typ: 'zahl' }], pflicht: ['neu', 'ausbau', 'rueckgang', 'abgang'] },
    felder: [F.einheit, F.dec, { k: 'ziel', typ: 'zahl', label: 'Ziel für die Quick Ratio', std: 4, hilfe: 'leer = ohne Ziel' }, { k: 'netto', typ: 'bool', label: 'Nettolinie zeigen', std: true }],
    plaene: [['std', 'Zugewinne, Verluste, Netto, Quick Ratio'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Weniger Abgänge heben die Quick Ratio erstmals über 4', untertitel: 'Veränderung des wiederkehrenden Monatsumsatzes je Quartal in Tsd. Euro', quelle: 'Abrechnungssystem, Beispieldaten',
      felder: { einheit: 'Tsd. Euro', ziel: 4 },
      daten: { spalten: [{ k: 'zeitraum', label: 'Quartal', typ: 'text' }, { k: 'neu', label: 'Neukunden', typ: 'zahl' }, { k: 'ausbau', label: 'Ausbau', typ: 'zahl' }, { k: 'rueckgang', label: 'Rückgang', typ: 'zahl' }, { k: 'abgang', label: 'Abgang', typ: 'zahl' }],
        zeilen: [['Q1 24', 120, 40, 18, 52], ['Q2 24', 135, 46, 22, 60], ['Q3 24', 128, 52, 25, 58], ['Q4 24', 150, 55, 22, 55], ['Q1 25', 142, 61, 20, 50], ['Q2 25', 160, 66, 19, 47], ['Q3 25', 171, 70, 18, 44], ['Q4 25', 180, 78, 16, 40]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', st = (k) => (plan ? k : 0);
      const rows = B.zeilen().filter((r) => !leer(r.zeitraum)), n = rows.length; if (!n) return B.warnung('Keine Daten.');
      const TEIL = [['neu', 1, T.c.primary], ['ausbau', 1, GS.mix(T.c.primary, T.c.bg, 0.5)], ['rueckgang', -1, GS.mix(T.c.neg, T.c.bg, 0.5)], ['abgang', -1, T.c.neg]].map(([k, s, c]) => ({ k, s, c, label: spLabel(B, k, k) }));
      const V = TEIL.map((t) => rows.map((r) => Math.abs(GS.num(r[t.k])))), dec = D.dec(B, [].concat(...V));
      const pos = rows.map((r, i) => V[0][i] + V[1][i]), neg = rows.map((r, i) => V[2][i] + V[3][i]), net = pos.map((p, i) => p - neg[i]), qr = pos.map((p, i) => (neg[i] > 0 ? p / neg[i] : null));
      const zielRoh = B.f('ziel', ''), ziel = leer(zielRoh) ? null : GS.num(zielRoh), mitNetto = B.fb('netto', true), zr = rows.map((r) => String(r.zeitraum));
      if (plan) ['Zugewinne', 'Verluste', 'Nettoveränderung', 'Quick Ratio'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const zf = ziel != null ? GS.fmt(ziel, GS.decFor([ziel])) : '', ql = qr[n - 1], gueltig = qr.filter((q) => q != null), treffer = ziel != null ? gueltig.filter((q) => q >= ziel).length : 0;
      const satz = ql == null ? B.t('{z}: keine Verluste.', { z: zr[n - 1] }) : B.t('Quick Ratio {z}: {a} und {b} sind {q}-mal so groß wie {c} und {d}.', { z: zr[n - 1], a: kleinEn(TEIL[0].label), b: kleinEn(TEIL[1].label), q: GS.fmt(ql, 1), c: kleinEn(TEIL[2].label), d: kleinEn(TEIL[3].label) }) +
        (ziel != null ? ' ' + (ql != null && ql >= ziel && treffer === 1 ? B.t('Ziel von {z} erstmals erreicht.', { z: zf }) : treffer === 0 ? B.t('Kein Zeitraum erreicht das Ziel von {z}.', { z: zf }) : treffer === gueltig.length ? B.t('Alle Zeiträume erreichen das Ziel von {z}.', { z: zf }) : treffer === 1 ? B.t('Ein Zeitraum erreicht das Ziel von {z}.', { z: zf }) : B.t('{t} von {n} Zeiträumen erreichen das Ziel von {z}.', { t: treffer, n: gueltig.length, z: zf })) : '');
      kopf(B, { zahlText: ql == null ? B.t('ohne Verluste') : GS.fmt(ql, 1), zahl: ql == null ? undefined : { wert: ql, dec: 1 }, st: st(4), text: satz, farbe: ql != null && ziel != null && ql >= ziel ? 'posText' : 'title' });
      const box = B.box;
      const yt0 = GS.ticks(0, GS.nice(0, GS.max(pos) || 1, 5)[1], 5), schr = yt0.length > 1 ? yt0[1] - yt0[0] : 1, hi = yt0[yt0.length - 1], lo = -Math.ceil((GS.max(neg) || 0) / schr - 1e-9) * schr;
      const yt = GS.range(Math.round((hi - lo) / schr) + 1).map((i) => lo + i * schr), fy = (v) => GS.fmt(v, GS.decFor(yt));
      const tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
      const qrLabel = B.t('Quick Ratio'), zielLabel = ziel != null ? B.t('Ziel {z}', { z: GS.fmt(ziel, GS.decFor([ziel])) }) : '';
      const colW = Math.max(GS.max(TEIL.map((t) => GS.textW(t.label, lab, 700, T))), GS.textW(B.t('Netto'), lab, 700, T) + 12 + GS.textW(GS.fmtS(net[n - 1], dec), lab, 400, T), GS.textW(qrLabel, lab, 700, T), GS.textW(zielLabel, sm, 400, T)) + 40;
      const rowH = lab * 1.5, x0 = box.x + tickW, x1 = box.x + box.w - colW, top = box.y + sm * 2, bot = box.y + box.h - lab * 1.6 - rowH * 1.9 - 6;
      const ysk = GS.lin(lo, hi, bot, top), band = GS.band(n, x0, x1, 0.38);
      GS.achsTitel(B, ein ? B.t('Veränderung in {e}', { e: ein }) : B.t('Veränderung'), box.x, box.y, { id: 'ytitel' });
      yRaster(B, ysk, x0, x1, yt, fy);
      zr.forEach((z, i) => B.text({ id: 'zl:' + i, role: 'achse', x: band.mitte(i), y: bot + 10, anchor: 'middle', text: z, size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxW: band.step, bind: D.cellBind(rows[i], B, 'zeitraum') }));
      const labs = [];
      rows.forEach((r, i) => {
        let yp = 0, yn = 0;
        TEIL.forEach((t, j) => {
          const v = V[j][i]; if (v <= 0) return;
          const a0 = t.s > 0 ? yp : yn, a1 = t.s > 0 ? yp + v : yn - v; if (t.s > 0) yp = a1; else yn = a1;
          const yA = ysk(Math.max(a0, a1)), yB = ysk(Math.min(a0, a1));
          B.rect({ id: 'b:' + t.k + ':' + i, x: band.pos(i), y: yA, w: band.bw, h: Math.max(1, yB - yA), fill: t.c, stroke: 'bg', sw: 1.5, st: st(t.s > 0 ? 1 : 2), ord: i, dl: j % 2 ? 0.32 : 0, ef: 'wachsen', ori: t.s > 0 ? 'unten' : 'oben', grp: t.k, kat: t.label,
            bind: D.cellBind(r, B, t.k), tip: GS.tip(zr[i] + ': ' + t.label, [(t.s > 0 ? '+' : '−') + fz(v, dec, ein), B.t(t.s > 0 ? '{p} der Zugewinne' : '{p} der Verluste', { p: pz(v / (t.s > 0 ? pos[i] : neg[i])) })]) });
          if (i === n - 1) labs.push({ id: 'tl:' + t.k, ly: (yA + yB) / 2, y: (yA + yB) / 2, h: lab * 1.3, text: t.label, color: GS.textFarbe(t.c, T), st: st(t.s > 0 ? 1 : 2), w: false });
        });
      });
      B.line({ id: 'null', role: 'achse', x1: x0, y1: ysk(0), x2: x1, y2: ysk(0), stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      if (mitNetto) {
        const pts = rows.map((r, i) => [band.mitte(i), ysk(net[i])]);
        B.poly({ id: 'netto', pts, stroke: 'text', sw: 3.5, st: st(3), ord: 0, ef: 'zeichnen', grp: 'netto', cap: 'round' });
        pts.forEach((p, i) => B.circle({ id: 'nd:' + i, cx: p[0], cy: p[1], r: 8, fill: 'text', stroke: 'bg', sw: 2.5, st: st(3), ord: 1, dl: 0.07 * i, ef: 'wachsen', wvon: 0, grp: 'netto',
          tip: GS.tip(B.t('{z}: Netto', { z: zr[i] }), [GS.mitEinheit(GS.fmtS(net[i], dec), ein), B.t('Zugewinne {a}, Verluste {b}', { a: fz(pos[i], dec, ein), b: fz(neg[i], dec, ein) })]) }));
        labs.push({ id: 'tl:netto', ly: pts[n - 1][1], y: pts[n - 1][1], h: lab * 1.3, text: B.t('Netto'), wert: GS.fmtS(net[n - 1], dec), color: T.c.text, st: st(3) });
      }
      GS.entzerren(labs, top, bot);
      const xr = band.pos(n - 1) + band.bw, xl = x1 + 22;
      labs.forEach((l) => {
        const pts = Math.abs(l.y - l.ly) < 1.5 ? [[xr + 4, l.ly], [xl - 6, l.ly]] : [[xr + 4, l.ly], [xl - 14, l.ly], [xl - 14, l.y], [xl - 6, l.y]];
        B.poly({ id: l.id + ':v', pts, stroke: 'lineStrong', sw: 1.5, role: 'connector', st: l.st, ord: 2, dl: 0.4, ef: 'einblenden' });
        const t = B.text({ id: l.id, x: xl, y: l.y, vAnchor: 'middle', text: l.text, size: lab, weight: 700, color: l.color, st: l.st, ord: 2, dl: 0.4, ef: 'einblenden' });
        if (l.wert) B.text({ id: l.id + ':w', x: t.x + t.w + 10, y: l.y, vAnchor: 'middle', text: l.wert, size: lab, color: 'text', st: l.st, ord: 2, dl: 0.45, ef: 'einblenden' });
      });
      /* Zeile mit der Quick Ratio */
      const qy = bot + lab * 1.6 + 10;
      B.line({ id: 'qr:l', role: 'achse', x1: box.x, y1: qy - 8, x2: box.x + box.w, y2: qy - 8, stroke: 'line', sw: 1, st: st(4), dim: false, ef: 'einblenden' });
      B.text({ id: 'qr:k', x: xl, y: qy, text: qrLabel, size: lab, weight: 700, color: 'text', st: st(4), ord: 0, ef: 'einblenden' });
      if (zielLabel) B.text({ id: 'qr:z', x: xl, y: qy + lab * 1.25, text: zielLabel, size: sm, color: 'muted', st: st(4), ord: 0, ef: 'einblenden' });
      qr.forEach((q, i) => {
        const gut = q != null && ziel != null && q >= ziel, schwach = q != null && q < 1;
        B.text({ id: 'qr:' + i, x: band.mitte(i), y: qy, anchor: 'middle', text: q == null ? B.t('ohne Verlust') : GS.fmt(q, 1), maxW: band.step, size: lab, weight: gut ? 700 : 400, color: gut ? 'posText' : schwach ? 'negText' : 'text', st: st(4), ord: i, ef: q == null ? 'einblenden' : 'zaehlen', zahl: q == null ? undefined : { wert: q, dec: 1 },
          tip: GS.tip(B.t('{z}: Quick Ratio', { z: zr[i] }), [q == null ? B.t('keine Verluste') : GS.fmt(q, 2), B.t('Zugewinne {v}', { v: fz(pos[i], dec, ein) }), B.t('Verluste {v}', { v: fz(neg[i], dec, ein) }), gut ? B.t('Ziel erreicht') : ziel != null ? B.t('unter dem Ziel') : null]) });
        if (gut) B.line({ id: 'qr:u:' + i, x1: band.mitte(i) - 20, y1: qy + lab * 1.28, x2: band.mitte(i) + 20, y2: qy + lab * 1.28, stroke: 'posText', sw: 3, st: st(4), ord: i, ef: 'zeichnen', dl: 0.5 });
      });
    }
  });

  /* ================================================================ Bewegte Blasen über die Zeit */
  const BL = {
    jahre: ['2000', '2005', '2010', '2015', '2020', '2025'],
    l: [['China', 'Asien', [[3.5, 72.0, 1263], [5.6, 73.5, 1304], [9.3, 75.0, 1338], [13.2, 76.1, 1371], [16.3, 77.4, 1411], [21.0, 78.6, 1410]]],
      ['Indien', 'Asien', [[2.3, 62.5, 1057], [2.9, 64.5, 1147], [4.0, 66.7, 1234], [5.2, 68.6, 1311], [6.1, 69.7, 1396], [8.4, 72.0, 1450]]],
      ['Indonesien', 'Asien', [[6.1, 66.0, 214], [6.9, 67.0, 227], [8.4, 68.3, 242], [10.0, 69.6, 258], [11.4, 69.0, 272], [13.5, 71.5, 283]]],
      ['Brasilien', 'Amerika', [[11.4, 70.1, 175], [12.3, 71.9, 186], [14.6, 73.6, 196], [15.1, 75.0, 204], [14.1, 74.0, 213], [15.6, 76.0, 212]]],
      ['USA', 'Amerika', [[52.0, 76.6, 282], [56.0, 77.5, 296], [56.8, 78.5, 309], [60.3, 78.8, 320], [62.6, 77.0, 331], [70.0, 79.3, 341]]],
      ['Deutschland', 'Europa', [[44.5, 78.0, 82], [45.9, 79.0, 82], [48.4, 80.0, 81], [51.0, 80.8, 82], [51.3, 81.0, 83], [53.0, 81.3, 84]]],
      ['Polen', 'Europa', [[13.6, 73.8, 38], [16.0, 75.0, 38], [20.9, 76.3, 38], [24.6, 77.6, 38], [31.0, 76.6, 38], [37.0, 78.5, 37]]],
      ['Nigeria', 'Afrika', [[3.4, 46.0, 123], [4.0, 48.5, 138], [4.8, 50.9, 158], [5.2, 52.6, 180], [4.9, 53.5, 208], [5.0, 54.5, 232]]]]
  };
  const blZeilen = []; BL.jahre.forEach((j, i) => BL.l.forEach(([nm, gr, w]) => blZeilen.push([nm, j, w[i][0], w[i][1], w[i][2], gr])));
  const logTicks = (lo, hi) => { const o = []; for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) [1, 2, 5].forEach((m) => { const v = m * Math.pow(10, e); if (v >= lo * 0.999 && v <= hi * 1.001) o.push(v); }); return o; };
  GS.modul({
    key: 'blasenzeit', gruppe: 'verteilung', name: 'Bewegte Blasen über die Zeit', symbol: 'kennzahl',
    kurz: 'Blasen nach zwei Merkmalen und Größe, die mit dem Zeitregler von Periode zu Periode wandern (nach Rosling). Große Jahreszahl im Hintergrund, ein Objekt hinterlässt seine Spur über alle bisherigen Perioden, die Veränderung seit der ersten Periode wird berechnet.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'periode', label: 'Jahr', typ: 'periode' }, { k: 'x', label: 'X-Wert', typ: 'zahl' }, { k: 'y', label: 'Y-Wert', typ: 'zahl' }, { k: 'groesse', label: 'Größe', typ: 'zahl' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }], pflicht: ['x', 'y'] },
    felder: [{ k: 'xTitel', typ: 'text', label: 'Titel der waagerechten Achse', std: '' }, { k: 'yTitel', typ: 'text', label: 'Titel der senkrechten Achse', std: '' }, { k: 'xEinheit', typ: 'text', label: 'Einheit X', std: '' }, { k: 'yEinheit', typ: 'text', label: 'Einheit Y', std: '' },
      { k: 'xLog', typ: 'bool', label: 'Waagerechte Achse logarithmisch', std: false }, { k: 'hebe', typ: 'text', label: 'Objekt mit Spur', std: '', hilfe: 'leer = Objekt mit dem weitesten Weg' }, { k: 'jahr', typ: 'bool', label: 'Periode groß im Hintergrund', std: true }],
    plaene: [['std', 'Blasen, dann Spur'], ['alles', 'Alles auf einmal']],
    perioden: true, filter: 'gruppe',
    beispiel: {
      titel: 'China hat sein Einkommen pro Kopf seit 2000 versechsfacht und holt bei der Lebenserwartung auf', untertitel: 'Wirtschaftsleistung pro Kopf und Lebenserwartung, Größe nach Bevölkerung', quelle: 'Gerundete Näherungswerte, Beispieldaten', perioden: true,
      felder: { xTitel: 'BIP pro Kopf in Tsd. US-Dollar (Kaufkraft, logarithmisch)', yTitel: 'Lebenserwartung in Jahren', xEinheit: 'Tsd. US-Dollar', yEinheit: 'Jahre', xLog: true, hebe: 'China' },
      daten: { spalten: [{ k: 'name', label: 'Land', typ: 'text' }, { k: 'periode', label: 'Jahr', typ: 'periode' }, { k: 'x', label: 'BIP pro Kopf', typ: 'zahl' }, { k: 'y', label: 'Lebenserwartung', typ: 'zahl' }, { k: 'groesse', label: 'Bevölkerung in Mio.', typ: 'zahl' }, { k: 'gruppe', label: 'Region', typ: 'text' }], zeilen: blZeilen }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', st = (k) => (plan ? k : 0);
      const all = B.zeilen({ alle: true, ungefiltert: true }).filter((r) => !leer(r.name)); if (!all.length) return B.warnung('Keine Daten.');
      const pk = B.periodenSpalte(), P = pk ? GS.perioden(g) : [''], cur = pk ? (B.ctx.periode != null ? String(B.ctx.periode) : P[P.length - 1]) : '', pi = Math.max(0, P.indexOf(cur));
      const perVon = (r) => (pk ? String(r[pk]) : '');
      const rows = B.zeilen().filter((r) => !leer(r.name));
      const grp = []; all.forEach((r) => { const q = String(r.gruppe || ''); if (q && !grp.includes(q)) grp.push(q); });
      const gcol = (q) => (grp.length ? B.ser(Math.max(0, grp.indexOf(q))) : T.c.primary);
      const namen = []; all.forEach((r) => { const nm = String(r.name); if (!namen.includes(nm)) namen.push(nm); });
      const X = all.map((r) => GS.num(r.x)), Y = all.map((r) => GS.num(r.y)), Sz = all.map((r) => Math.max(0, GS.num(r.groesse))), smax = GS.max(Sz) || 0;
      /* Größe ist freigestellt; ist sie nur bei einzelnen Objekten leer, stehen diese als Ring ohne Größe */
      const ohneS = (r) => smax > 0 && D.fehlt(r.groesse); B.luecke(rows.filter(ohneS).length);
      const xLog = B.fb('xLog', false) && GS.min(X) > 0, xe = B.f('xEinheit', ''), ye = B.f('yEinheit', ''), xK = spLabel(B, 'x', 'X'), yK = spLabel(B, 'y', 'Y');
      const dX = D.dec(B, X) || (GS.max(X.map(Math.abs)) < 100 ? 1 : 0), dY = GS.max(Y.map(Math.abs)) < 100 ? 1 : 0;
      /* Objekt mit Spur: Feld oder weitester Weg (relativ zur Achsspanne) */
      const pos = (nm, j) => all.find((r) => String(r.name) === nm && perVon(r) === P[j]);
      let hebe = String(B.f('hebe', '') || '');
      if (hebe && !namen.includes(hebe)) { B.warnung('Objekt „{o}“ kommt in den Daten nicht vor.', { o: hebe }); hebe = ''; }
      const xn = (v) => (xLog ? Math.log10(v) : v), sx = (xn(GS.max(X)) - xn(GS.min(X))) || 1, sy = (GS.max(Y) - GS.min(Y)) || 1;
      if (!hebe && P.length > 1) { let best = -1; namen.forEach((nm) => { const a = pos(nm, 0), b = pos(nm, P.length - 1); if (!a || !b) return; const d = Math.hypot((xn(GS.num(b.x)) - xn(GS.num(a.x))) / sx, (GS.num(b.y) - GS.num(a.y)) / sy); if (d > best) { best = d; hebe = nm; } }); }
      if (plan) { B.schritt(1, B.t('Alle Objekte {p}', { p: cur })); if (hebe) B.schritt(2, B.t('Weg von {n}', { n: hebe })); }
      /* Kernsatz zum hervorgehobenen Objekt */
      const h0 = hebe ? P.map((p, j) => pos(hebe, j)).find((r, j) => r && j <= pi) : null, h1 = hebe ? pos(hebe, pi) : null;
      if (h0 && h1) {
        const a = GS.num(h0.x), b = GS.num(h1.x), ya = GS.num(h0.y), yb = GS.num(h1.y), faktor = a > 0 && b > 0, p0 = perVon(h0);
        const zahl = faktor ? { wert: b / a, dec: 1, praefix: '×' } : { wert: b - a, dec: dX, vorzeichen: true };
        const erst = p0 === cur;
        kopf(B, { zahlText: erst ? GS.fmt(b, dX) : faktor ? '×' + GS.fmt(b / a, 1) : GS.fmtS(b - a, dX), zahl: erst ? { wert: b, dec: dX } : zahl, st: st(2),
          text: erst ? B.t('{x} in {n} {p}, {y} {w}.', { x: (xe ? xe + ' ' : '') + xK, n: hebe, p: cur, y: kleinEn(yK), w: GS.mitEinheit(GS.fmt(yb, dY), ye) }) : B.t('{n} seit {p}: {x} von {a} auf {b}, {y} von {c} auf {d}.', { n: hebe, p: p0, x: xK, a: vonWert(a, dX, xe), b: GS.mitEinheit(GS.fmt(b, dX), xe), y: kleinEn(yK), c: vonWert(ya, dY, ye), d: GS.mitEinheit(GS.fmt(yb, dY), ye) }) });
      }
      const legI = grp.length > 1 ? grp.map((q) => ({ name: q, color: gcol(q), grp: q, marker: 'kreis' })) : null;
      if (legI && !legendeZeile(B, legI, B.box.x + GS.textW(B.f('yTitel', '') || yK, sm, 400, T) + 40, B.box.x + B.box.w, B.box.y)) B.legende(legI, { rechts: true });
      const box = B.box;
      /* Achsen über alle Perioden fest */
      let xl, xh, xt; if (xLog) { xl = GS.min(X) * 0.8; xh = GS.max(X) * 1.25; xt = logTicks(xl, xh); } else { [xl, xh] = GS.nice(Math.min(0, GS.min(X)), GS.max(X), 6); xt = GS.ticks(xl, xh, 6); }
      const yp = (GS.max(Y) - GS.min(Y)) * 0.08 || 1, [yl, yh] = GS.nice(GS.min(Y) - yp, GS.max(Y) + yp, 5), yt = GS.ticks(yl, yh, 5), fy = (v) => GS.fmt(v, GS.decFor(yt)), fx = (v) => GS.fmt(v, v < 10 && v % 1 ? 1 : 0);
      const xT = B.f('xTitel', '') || xK, yT = B.f('yTitel', '') || yK, tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w - 16, top = box.y + sm * 1.9, bot = box.y + box.h - sm * 1.7 - sm * 1.6;
      const xs = xLog ? GS.logS(xl, xh, x0, x1) : GS.lin(xl, xh, x0, x1), ys = GS.lin(yl, yh, bot, top);
      GS.achsTitel(B, yT, box.x, box.y, { id: 'ytitel' });
      GS.achsTitel(B, xT, x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
      yRaster(B, ys, x0, x1, yt, fy);
      xt.forEach((t, i) => B.line({ id: 'gx:' + i, role: 'achse', x1: xs(t), y1: top, x2: xs(t), y2: bot, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
      GS.xWertAchse(B, xs, bot, xt, { fmt: fx });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      /* Jahreszahl im Hintergrund: feste Kennung, damit sie beim Periodenwechsel hinter den Blasen bleibt */
      if (pk && B.fb('jahr', true)) { const js = Math.round(Math.min((bot - top) * 0.62, 340)); B.text({ id: 'jahr', x: (x0 + x1) / 2, y: (top + bot) / 2, anchor: 'middle', vAnchor: 'middle', text: cur, size: js, weight: 700, color: GS.mix(T.c.text, T.c.bg, T.dark ? 0.84 : 0.9), st: 0, dim: false, ef: 'einblenden', role: 'referenz' }); }
      const rmax = Math.min(x1 - x0, bot - top) * 0.085, rad = (v) => (smax > 0 ? Math.max(7, Math.sqrt(Math.max(0, v) / smax) * rmax) : 14);
      const radR = (r) => (ohneS(r) ? 14 : rad(GS.num(r.groesse)));
      const P2 = (r) => [xs(GS.num(r.x)), ys(GS.num(r.y))];
      let spur = null;
      /* Spur: immer so viele Punkte wie Perioden, künftige liegen auf dem aktuellen Punkt (sauberer Übergang) */
      if (hebe && h1 && P.length > 1) {
        const hc = GS.textFarbe(gcol(String(h1.gruppe || '')), T), pts = []; let last = null;
        P.forEach((p, j) => { const r = j <= pi ? pos(hebe, j) : null; if (r) last = P2(r); pts.push(last); });
        const first = pts.find((q) => q) || P2(h1); const full = pts.map((q) => q || first);
        spur = full;
        B.path({ id: 'spur', segs: full.map((q, j) => [j ? 'L' : 'M', q[0], q[1]]), fill: null, stroke: hc, sw: 3, st: st(2), ord: 0, ef: 'zeichnen', cap: 'round', dim: false });
        P.forEach((p, j) => { if (j >= pi) return; const r = pos(hebe, j); if (!r) return; const q = P2(r); B.circle({ id: 'sd:' + p, cx: q[0], cy: q[1], r: 6, fill: 'bg', stroke: hc, sw: 2.5, st: st(2), ord: 1, dl: 0.05 * j, ef: 'wachsen', wvon: 0, tip: GS.tip(hebe + ' ' + p, [xK + ': ' + GS.mitEinheit(GS.fmt(GS.num(r.x), dX), xe), yK + ': ' + GS.mitEinheit(GS.fmt(GS.num(r.y), dY), ye)]) }); });
      }
      /* Blasen, große zuerst (liegen unten) */
      const ordn = rows.slice().sort((a, b) => GS.num(b.groesse) - GS.num(a.groesse)), belegt = [], bereich = { x: x0, y: top, w: x1 - x0, h: bot - top };
      ordn.forEach((r) => { const q = P2(r), rr = radR(r); belegt.push({ x: q[0] - rr, y: q[1] - rr, w: 2 * rr, h: 2 * rr }); });
      const spurBelegt = []; if (spur) for (let j = 1; j < spur.length; j++) { const a = spur[j - 1], b = spur[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 10)); for (let u = 0; u <= m; u++) { const x = GS.lerp(a[0], b[0], u / m), y = GS.lerp(a[1], b[1], u / m); spurBelegt.push({ x: x - 5, y: y - 5, w: 10, h: 10 }); } }
      ordn.forEach((r, i) => {
        const nm = String(r.name), q = P2(r), rr = radR(r), gq = String(r.gruppe || ''), hl = nm === hebe;
        B.circle({ id: 'b:' + nm, cx: q[0], cy: q[1], r: rr, fill: ohneS(r) ? 'bg' : gcol(gq), op: hl ? 0.95 : 0.78, stroke: ohneS(r) ? gcol(gq) : hl ? 'text' : 'bg', sw: hl || ohneS(r) ? 3 : 2, st: st(1), ord: 0, dl: 0.04 * i, ef: 'wachsen', wvon: 0, grp: gq, kat: gq, filt: gq ? { feld: 'gruppe', wert: gq } : null, bind: D.cellBind(r, B, 'x'),
          tip: GS.tip(nm + (cur ? ' ' + cur : ''), [xK + ': ' + GS.mitEinheit(GS.fmt(GS.num(r.x), dX), xe), yK + ': ' + GS.mitEinheit(GS.fmt(GS.num(r.y), dY), ye), smax > 0 && !ohneS(r) ? spLabel(B, 'groesse', B.t('Größe')) + ': ' + GS.fmt(GS.num(r.groesse)) : null, gq || null]) });
      });
      ordn.slice().sort((a, b) => (String(b.name) === hebe) - (String(a.name) === hebe) || GS.num(b.groesse) - GS.num(a.groesse)).forEach((r) => {
        const nm = String(r.name), q = P2(r), rr = radR(r), hl = nm === hebe, tw = GS.textW(nm, lab, hl ? 700 : 400, T) + 4, th = lab * 1.2;
        const ich = belegt.find((b) => Math.abs(b.x + b.w / 2 - q[0]) < 0.01 && Math.abs(b.y + b.h / 2 - q[1]) < 0.01), andere = belegt.filter((b) => b !== ich).concat(spurBelegt);
        const kand = S.umMarke(q[0], q[1], rr, tw, th, ['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu']).filter((b) => b.x >= x0 && b.y >= top && b.x + b.w <= x1 && b.y + b.h <= bot);
        let k = kand.find((b) => S.frei(andere, b)), fuehr = null;
        /* kein Platz direkt an der Blase: etwas weiter weg mit kurzer gerader Führungslinie */
        if (!k) for (const d of [20, 38]) {
          const ring = S.umMarke(q[0], q[1], rr + d, tw, th, ['o', 'u', 'r', 'l']).slice(0, 4), seiten = ['o', 'u', 'r', 'l'];
          for (let j = 0; j < 4 && !k; j++) {
            const b = ring[j]; if (b.x < x0 || b.y < top || b.x + b.w > x1 || b.y + b.h > bot) continue;
            const sd = seiten[j], f = sd === 'o' ? [q[0], q[1] - rr - 3, q[0], b.y + b.h + 2] : sd === 'u' ? [q[0], q[1] + rr + 3, q[0], b.y - 2] : sd === 'r' ? [q[0] + rr + 3, q[1], b.x - 3, q[1]] : [q[0] - rr - 3, q[1], b.x + b.w + 3, q[1]];
            const fb = { x: Math.min(f[0], f[2]) - 1, y: Math.min(f[1], f[3]) - 1, w: Math.abs(f[2] - f[0]) + 2, h: Math.abs(f[3] - f[1]) + 2 };
            if (S.frei(andere, b) && S.frei(andere, fb)) { k = b; fuehr = f; belegt.push(fb); }
          }
          if (k) break;
        }
        if (!k) k = kand.find((b) => S.frei(andere.slice(0, andere.length - spurBelegt.length), b));
        if (!k) return; belegt.push(k);
        if (fuehr) B.line({ id: 'bll:' + nm, role: 'connector', x1: fuehr[0], y1: fuehr[1], x2: fuehr[2], y2: fuehr[3], stroke: 'lineStrong', sw: 1.5, st: st(1), ord: 1, dl: 0.3, grp: String(r.gruppe || ''), ef: 'einblenden' });
        B.text({ id: 'bl:' + nm, x: k.x + 2, y: k.y, text: nm, size: lab, weight: hl ? 700 : 400, color: 'text', st: st(1), ord: 1, dl: 0.3, grp: String(r.gruppe || ''), ef: 'einblenden' });
      });
      if (hebe && plan) B.hebe(2, ['b:' + hebe, 'bl:' + hebe, 'spur', 'sd', 'kern']);
      /* Jahreszahlen an der Spur */
      if (hebe && h1 && P.length > 1) P.forEach((p, j) => { if (j >= pi) return; const r = pos(hebe, j); if (!r) return; const q = P2(r), tw = GS.textW(p, sm, 400, T) + 2, th = sm * 1.2;
        const k = S.umMarke(q[0], q[1], 6, tw, th, ['u', 'o', 'l', 'r', 'lu', 'ru']).find((b) => b.x >= x0 && b.y >= top && b.x + b.w <= x1 && b.y + b.h <= bot && S.frei(belegt.concat(spurBelegt), b));
        if (k) { belegt.push(k); B.text({ id: 'sj:' + p, x: k.x + 1, y: k.y, text: p, size: sm, color: 'muted', st: st(2), ord: 2, dl: 0.05 * j, ef: 'einblenden', dim: false }); } });
    }
  });

  /* ================================================================ Unterwasserkurve */
  const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const uwZeilen = (() => {
    const ereig = { '2018-1': 3, '2018-9': -1, '2018-10': -6.5, '2018-11': 0.5, '2018-12': -7.5, '2019-1': 6, '2019-2': 3, '2020-0': 0.5, '2020-1': -9.5, '2020-2': -18, '2020-3': 11, '2020-4': 6, '2020-5': 4.5, '2020-6': 5.5, '2020-7': 4, '2021-12': 3,
      '2022-1': -5.5, '2022-2': -2.5, '2022-3': 2, '2022-4': -7, '2022-5': -1, '2022-6': -6, '2022-7': 6.5, '2022-8': -3.5, '2022-9': -6.5, '2022-10': 5.5, '2022-11': 5, '2022-12': -4.5, '2023-1': 4.5, '2023-2': -1.5, '2023-3': 1, '2023-8': -2.5, '2023-9': -3, '2023-10': -2.5, '2023-11': 7, '2023-12': 4 };
    const r = gauss(zufall(20260)), o = []; let w = 100;
    for (let y = 2018; y <= 2025; y++) for (let m = 0; m < 12; m++) { const e = ereig[y + '-' + m], ret = e != null ? e + r() * 0.4 : 0.75 + r() * 1.6; if (o.length) w *= 1 + ret / 100; o.push([MON[m] + ' ' + y, Math.round(w * 10) / 10]); }
    return o;
  })();
  GS.modul({
    key: 'unterwasser', gruppe: 'risiko', name: 'Wertverluste vom Höchststand (Unterwasserkurve)', symbol: 'kennzahl',
    kurz: 'Oben der Verlauf eines Kurses oder Werts mit dem laufenden Höchststand, unten der Abstand zum Höchststand in Prozent (Drawdown). Berechnet den größten Verlust, die Dauer bis zur Erholung und die längste Phase unter dem Höchststand.',
    daten: { spalten: [{ k: 'datum', label: 'Zeitpunkt', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }] },
    felder: [{ k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel Euro, Punkte' }, F.dec, { k: 'zeitEinheit', typ: 'text', label: 'Abstand der Zeitpunkte', std: 'Monate', hilfe: 'zum Beispiel Tage, Wochen, Monate' }],
    plaene: [['std', 'Verlauf, größter Verlust, Dauer'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Einbruch 2020 war tiefer, das Tal ab 2022 dauerte aber sechsmal so lang', untertitel: 'Aktienindex zum Monatsende, Anfang 2018 = 100', quelle: 'Marktdaten, Beispieldaten',
      felder: { zeitEinheit: 'Monate' },
      daten: { spalten: [{ k: 'datum', label: 'Monat', typ: 'text' }, { k: 'wert', label: 'Indexstand', typ: 'zahl' }], zeilen: uwZeilen }
    },
    build(g, B) {
      const T = B.T, ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', st = (k) => (plan ? k : 0), ze = String(B.f('zeitEinheit', B.t('Monate')) || B.t('Zeitpunkte'));
      const alle = B.zeilen(), rows = alle.filter((r) => GS.num(r.wert) > 0), n = rows.length, offen = alle.filter((r) => D.fehlt(r.wert)).length, weg = alle.length - n - offen; B.luecke(offen);
      if (weg) B.warnung('Werte bis null sind ausgelassen: Ein Abstand zum Höchststand braucht Werte über null.');
      /* Lage auf der Zeitachse: Ein ausgelassener Zeitpunkt behält seinen Platz und zählt bei der Dauer mit */
      const Z0 = rows.map((r) => alle.indexOf(r)), Zp = Z0.map((z) => z - Z0[0]); if (n < 3) return B.warnung('Mindestens drei Werte nötig.');
      const W = rows.map((r) => GS.num(r.wert)), L = rows.map((r) => String(r.datum == null ? '' : r.datum)), dec = D.dec(B, W);
      const M = [], DD = [], pkI = []; let m = -Infinity, mi = 0;
      W.forEach((w, i) => { if (w >= m) { m = w; mi = i; } M.push(m); pkI.push(mi); DD.push(w / m - 1); });
      let t = 0; DD.forEach((d, i) => { if (d < DD[t]) t = i; });
      const p = pkI[t]; let rec = -1; for (let i = t + 1; i < n; i++) if (W[i] >= W[p]) { rec = i; break; }
      /* Phasen unter dem Höchststand: vom Höchststand bis zum ersten neuen Höchststand */
      const phasen = []; let a = -1;
      for (let i = 0; i <= n; i++) { const unter = i < n && DD[i] < 0; if (unter && a < 0) a = i; if (!unter && a >= 0) { phasen.push({ a: a - 1, b: i < n ? i : n - 1, offen: i >= n }); a = -1; } }
      phasen.forEach((q) => { q.L = Zp[q.b] - Zp[q.a]; });
      const lang = phasen.slice().sort((x, y) => y.L - x.L)[0], gross = phasen.find((q) => q.a <= t && q.b >= t), eins = lang && gross && lang.a === gross.a;
      if (plan) ['Verlauf und Abstand zum Höchststand', 'Größter Verlust', 'Dauer bis zur Erholung'].forEach((x, i) => B.schritt(i + 1, B.t(x)));
      const mdd = DD[t] * 100;
      if (DD[t] < 0) {
        const erh = rec >= 0 ? B.t('{d} nach dem Tiefpunkt war der alte Höchststand im {m} wieder erreicht', { d: einheitZahl(Zp[rec] - Zp[t], ze), m: L[rec] }) : B.t('Der alte Höchststand ist noch nicht wieder erreicht');
        const lg = lang && !eins ? B.t(lang.offen ? '; die längste Phase darunter dauerte {d} und hält an' : '; die längste Phase darunter dauerte {d}', { d: einheitZahl(lang.L, ze) }) : '';
        kopf(B, { zahlText: GS.mitEinheit(GS.fmt(mdd, 1), '%'), zahl: { wert: mdd, dec: 1, suffix: GS.einheitSuffix('%') }, st: st(2), farbe: 'negText', text: B.t('größter Verlust vom Höchststand ({a} bis {b}).', { a: L[p], b: L[t] }) + ' ' + erh + lg + '.' });
      } else kopf(B, { zahlText: GS.mitEinheit('0', '%'), st: st(2), text: B.t('Der Wert lag nie unter einem früheren Höchststand.') });
      const box = B.box;
      const yt1 = GS.ticks(...GS.nice(GS.min(W) * 0.97, GS.max(W) * 1.01, 5), 5), [u0, u1] = [yt1[0], yt1[yt1.length - 1]];
      const [d0] = GS.nice(Math.min(-1, mdd * 1.08), 0, 4), yt2 = GS.ticks(d0, 0, 4), f1 = (v) => GS.fmt(v, GS.decFor(yt1)), f2 = (v) => GS.fmt(v, GS.decFor(yt2));
      const tickW = Math.max(GS.max(yt1.map((v) => GS.textW(f1(v), sm, 400, T))), GS.max(yt2.map((v) => GS.textW(f2(v), sm, 400, T)))) + 24;
      const rightW = Math.max(GS.textW(B.t('Höchststand'), sm, 700, T), GS.textW(B.t('Wert'), sm, 700, T)) + 24;
      const zeilen = lang && !eins ? 2 : (lang ? 1 : 0), rowH = sm * 1.3 + 22, stripH = zeilen * rowH + 6;
      const x0 = box.x + tickW, x1 = box.x + box.w - rightW, xp = (i) => x0 + Zp[i] * (x1 - x0) / Zp[n - 1];
      const avail = box.h - sm * 1.7 - sm * 1.9 * 2 - stripH - 16, hU = avail * 0.56, hL = avail - hU;
      const uTop = box.y + sm * 1.9, uBot = uTop + hU, sTop = uBot + 12, lTitel = sTop + stripH, lTop = lTitel + sm * 1.9, lBot = lTop + hL;
      const uy = GS.lin(u0, u1, uBot, uTop), ly = GS.lin(d0, 0, lBot, lTop);
      GS.achsTitel(B, ein ? B.t('{w} in {e} und laufender Höchststand', { w: spLabel(B, 'wert', B.t('Wert')), e: ein }) : B.t('{w} und laufender Höchststand', { w: spLabel(B, 'wert', B.t('Wert')) }), box.x, box.y, { id: 'ytitel1' });
      GS.achsTitel(B, B.t('Abstand zum Höchststand in %'), box.x, lTitel, { id: 'ytitel2' });
      yRaster(B, uy, x0, x1, yt1, f1, 'g1');
      yRaster(B, ly, x0, x1, yt2, f2, 'g2');
      /* Zeitachse: Jahre, wenn die Zeitpunkte eine Jahreszahl tragen */
      const jahr = L.map((x) => { const q = /(19|20)\d\d/.exec(x); return q ? q[0] : null; });
      if (jahr.every((j) => j) && new Set(jahr).size > 1 && new Set(jahr).size < n) {
        const erste = []; jahr.forEach((j, i) => { if (!i || j !== jahr[i - 1]) erste.push(i); });
        const every = Math.max(1, Math.ceil(erste.length / Math.floor((x1 - x0) / 80)));
        erste.forEach((i, k) => { if (k % every) return; B.line({ id: 'jm:' + i, role: 'achse', x1: xp(i), y1: lBot, x2: xp(i), y2: lBot + 8, stroke: 'achse', sw: 1.5, st: 0, dim: false, ef: 'einblenden' }); B.text({ id: 'jl:' + i, role: 'achse', x: xp(i) + 6, y: lBot + 8, text: jahr[i], size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' }); });
      } else zeitLabels(B, L, xp, lBot + 8, x1 - x0);
      B.line({ id: 'basis2', role: 'achse', x1: x0, y1: lBot, x2: x1, y2: lBot, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' });
      /* Schritt 1: alles läuft gemeinsam von links nach rechts */
      const s1 = { st: st(1), ord: 0, ef: 'aufdecken', ori: 'links' }, negF = GS.mix(T.c.neg, T.c.bg, T.dark ? 0.55 : 0.62);
      const luecke = W.map((w, i) => [xp(i), uy(M[i])]).concat(W.map((w, i) => [xp(n - 1 - i), uy(W[n - 1 - i])]).map((q) => q));
      B.path(Object.assign({ id: 'luecke', segs: luecke.map((q, i) => [i ? 'L' : 'M', q[0], q[1]]).concat([['Z']]), fill: GS.mix(T.c.neg, T.c.bg, 0.84), stroke: null }, s1));
      B.poly(Object.assign({ id: 'hoch', pts: M.map((v, i) => [xp(i), uy(v)]), stroke: 'muted', sw: 2, dash: 'fein' }, s1));
      B.poly(Object.assign({ id: 'wert', pts: W.map((v, i) => [xp(i), uy(v)]), stroke: 'primary', sw: 3.5 }, s1));
      const dSeg = [['M', xp(0), ly(0)]].concat(DD.map((d, i) => ['L', xp(i), ly(d * 100)])).concat([['L', xp(n - 1), ly(0)], ['Z']]);
      B.path(Object.assign({ id: 'tal', segs: dSeg, fill: negF, stroke: null }, s1));
      B.poly(Object.assign({ id: 'talrand', pts: DD.map((d, i) => [xp(i), ly(d * 100)]), stroke: 'neg', sw: 2 }, s1));
      B.line({ id: 'null', role: 'achse', x1: x0, y1: ly(0), x2: x1, y2: ly(0), stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      rows.forEach((r, i) => { const w = (x1 - x0) / (n - 1); B.rect({ id: 'hit:' + i, x: xp(i) - w / 2, y: uTop, w, h: lBot - uTop, hit: true, st: st(1), bind: D.cellBind(r, B, 'wert'), tip: GS.tip(L[i], [spLabel(B, 'wert', B.t('Wert')) + ': ' + fz(W[i], dec, ein), B.t('Höchststand: {v}', { v: fz(M[i], dec, ein) }), B.t('Abstand: {v}', { v: DD[i] < 0 ? GS.mitEinheit(GS.fmt(DD[i] * 100, 1), '%') : B.t('auf Höchststand') })]) }); });
      /* Beschriftung rechts oben */
      const ends = [{ id: 'el:hoch', text: B.t('Höchststand'), y: uy(M[n - 1]), color: 'muted', h: sm * 1.3 }, { id: 'el:wert', text: spLabel(B, 'wert', B.t('Wert')), y: uy(W[n - 1]), color: GS.textFarbe(T.c.primary, T), h: sm * 1.3 }];
      if (ends[1].y - ends[0].y < sm * 1.3) { ends[0].y = Math.min(ends[0].y, ends[1].y - sm * 1.3); }
      GS.entzerren(ends, uTop - sm * 0.6, uBot);
      ends.forEach((e) => B.text({ id: e.id, x: x1 + 12, y: e.y, vAnchor: 'middle', text: e.text, size: sm, weight: 700, color: e.color, st: st(1), ord: 1, dl: 1.0, ef: 'einblenden', maxW: rightW - 12 }));
      if (DD[t] >= 0) return;
      /* Schritt 2: größter Verlust */
      const s2 = { st: st(2), dim: false }, tx = xp(t), tyL = ly(mdd);
      B.line(Object.assign({ id: 'fall', x1: tx, y1: uy(M[t]), x2: tx, y2: uy(W[t]), stroke: 'negText', sw: 2.5, ord: 1, ef: 'wachsen', ori: 'oben' }, s2));
      B.circle(Object.assign({ id: 'gipfel', cx: xp(p), cy: uy(W[p]), r: 8, fill: 'bg', stroke: 'text', sw: 3, ord: 0, ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('Höchststand {m}', { m: L[p] }), [fz(W[p], dec, ein)]) }, s2));
      B.circle(Object.assign({ id: 'boden', cx: tx, cy: uy(W[t]), r: 8, fill: 'neg', stroke: 'bg', sw: 2.5, ord: 1, ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('Tiefpunkt {m}', { m: L[t] }), [fz(W[t], dec, ein), B.t('{p} vom Höchststand', { p: GS.mitEinheit(GS.fmt(mdd, 1), '%') })]) }, s2));
      B.circle(Object.assign({ id: 'boden2', cx: tx, cy: tyL, r: 9, fill: 'neg', stroke: 'bg', sw: 2.5, ord: 1, ef: 'wachsen', wvon: 0 }, s2));
      const t1 = GS.mitEinheit(GS.fmt(mdd, 1), '%'), t2 = L[t], bw = Math.max(GS.textW(t1, lab, 700, T), GS.textW(t2, sm, 400, T)), rechts = tx + 16 + bw < x1, lx = rechts ? tx + 16 : tx - 16, lyy = GS.clamp(tyL - lab * 0.55, lTop + 4, lBot - lab * 1.2 - sm * 1.25);
      B.text(Object.assign({ id: 'bt:1', x: lx, y: lyy, anchor: rechts ? 'start' : 'end', text: t1, size: lab, weight: 700, color: 'negText', ord: 2, ef: 'einblenden', dl: 0.2 }, s2));
      B.text(Object.assign({ id: 'bt:2', x: lx, y: lyy + lab * 1.2, anchor: rechts ? 'start' : 'end', text: t2, size: sm, color: 'muted', ord: 2, ef: 'einblenden', dl: 0.25 }, s2));
      /* Schritt 3: Dauer als Balken zwischen den Feldern */
      const balken = [];
      if (gross) balken.push({ id: 'ph:gross', q: gross, fill: 'neg', text: B.t(gross.offen ? 'Größter Verlust: {d} unter Höchststand ({a} bis {b}, hält an)' : 'Größter Verlust: {d} unter Höchststand ({a} bis {b})', { d: einheitZahl(gross.L, ze), a: L[gross.a], b: L[gross.b] }) });
      if (lang && !eins) balken.push({ id: 'ph:lang', q: lang, fill: 'muted', text: B.t(lang.offen ? 'Längste Phase unter Höchststand: {d} ({a} bis {b}, hält an)' : 'Längste Phase unter Höchststand: {d} ({a} bis {b})', { d: einheitZahl(lang.L, ze), a: L[lang.a], b: L[lang.b] }) });
      balken.forEach((b, k) => {
        const y = sTop + k * rowH, xa = xp(b.q.a), xb = xp(b.q.b), tw = GS.textW(b.text, sm, 400, T), txx = GS.clamp(xa, x0, x1 + rightW - tw);
        B.text({ id: b.id + ':t', x: txx, y, text: b.text, size: sm, color: 'text', st: st(3), ord: k, dl: 0.2, ef: 'einblenden', dim: false });
        B.rect({ id: b.id, x: xa, y: y + sm * 1.3 + 4, w: Math.max(4, xb - xa), h: 9, fill: b.fill, st: st(3), ord: k, ef: 'wachsen', ori: 'links', dim: false, tip: GS.tip(b.text, [B.t('{a} bis {b}', { a: L[b.q.a], b: L[b.q.b] })]) });
        [b.q.a, b.q.b].forEach((i, e) => B.line({ id: b.id + ':e' + e, x1: xp(i), y1: y + sm * 1.3, x2: xp(i), y2: y + sm * 1.3 + 17, stroke: b.fill, sw: 2, st: st(3), ord: k, dl: e ? 0.6 : 0, ef: 'einblenden', dim: false }));
      });
      if (rec >= 0) B.circle({ id: 'erholt', cx: xp(rec), cy: uy(W[rec]), r: 8, fill: 'pos', stroke: 'bg', sw: 2.5, st: st(3), ord: 0, dl: 0.6, ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('Alter Höchststand wieder erreicht'), [L[rec], fz(W[rec], dec, ein)]) });
    }
  });

  /* ================================================================ Ereignisstudie */
  const evZeilen = (() => {
    const rr = gauss(zufall(2024)), ab = { '-3': -0.3, '-2': -0.5, '-1': -0.7, '0': -7.4, '1': -2.1, '2': -0.9, '3': -0.4, '4': -0.2 }, o = [];
    for (let d = -110; d <= 10; d++) { const m = 0.04 + rr() * 0.95, e = rr() * 1.05; o.push([d, Math.round((0.02 + 1.12 * m + e + (ab[d] || 0)) * 100) / 100, Math.round(m * 100) / 100]); }
    return o;
  })();
  GS.modul({
    key: 'eventstudie', gruppe: 'zahlen', name: 'Wirkung eines Ereignisses (Ereignisstudie)', symbol: 'kennzahl',
    kurz: 'Tagesrenditen eines Titels und des Markts relativ zu einem Ereignis. Die erwartete Rendite kommt aus einer Regression im Schätzfenster (Marktmodell), daraus folgen abnormale und kumulierte abnormale Renditen im Ereignisfenster samt t-Wert.',
    daten: { spalten: [{ k: 'tag', label: 'Tag relativ zum Ereignis', typ: 'zahl' }, { k: 'rendite', label: 'Rendite des Titels in %', typ: 'zahl' }, { k: 'markt', label: 'Rendite des Markts in %', typ: 'zahl' }], pflicht: ['tag', 'rendite', 'markt'] },
    felder: [{ k: 'ereignis', typ: 'text', label: 'Ereignis', std: 'Ereignis' }, { k: 'schaetzVon', typ: 'zahl', label: 'Schätzfenster ab Tag', std: '', hilfe: 'leer = erster Tag' }, { k: 'schaetzBis', typ: 'zahl', label: 'Schätzfenster bis Tag', std: -11 },
      { k: 'fensterVon', typ: 'zahl', label: 'Ereignisfenster ab Tag', std: -5 }, { k: 'fensterBis', typ: 'zahl', label: 'Ereignisfenster bis Tag', std: 5 }],
    plaene: [['std', 'Schätzfenster, Ereignisfenster, Kurve, Signifikanz'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Gewinnwarnung kostete die Aktie rund 15 % mehr als den Markt', untertitel: 'Tagesrenditen in % relativ zum Tag der Gewinnwarnung, Markt = Aktienindex', quelle: 'Kursdaten, Beispieldaten',
      felder: { ereignis: 'Gewinnwarnung', schaetzBis: -11, fensterVon: -5, fensterBis: 5 },
      daten: { spalten: [{ k: 'tag', label: 'Tag', typ: 'zahl' }, { k: 'rendite', label: 'Aktie', typ: 'zahl' }, { k: 'markt', label: 'Markt', typ: 'zahl' }], zeilen: evZeilen }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', st = (k) => (plan ? k : 0);
      const rows = B.zeilen().map((r) => ({ r, d: GS.num(r.tag), R: GS.num(r.rendite), m: GS.num(r.markt) })).sort((a, b) => a.d - b.d);
      const sv = leer(B.f('schaetzVon', '')) ? -Infinity : B.fn('schaetzVon', 0), sb = B.fn('schaetzBis', -11), fv = B.fn('fensterVon', -5), fb = B.fn('fensterBis', 5), ereig = String(B.f('ereignis', B.t('Ereignis')) || B.t('Ereignis'));
      if (sb >= fv) B.warnung('Das Schätzfenster sollte vor dem Ereignisfenster enden (bis Tag {t}).', { t: GS.fmt(fv - 1) });
      const est = rows.filter((x) => x.d >= sv && x.d <= sb); if (est.length < 10) return B.warnung('Im Schätzfenster sind mindestens zehn Tage nötig.');
      const ne = est.length, mx = GS.sum(est.map((x) => x.m)) / ne, my = GS.sum(est.map((x) => x.R)) / ne;
      let sxy = 0, sxx = 0, syy = 0; est.forEach((x) => { sxy += (x.m - mx) * (x.R - my); sxx += (x.m - mx) * (x.m - mx); syy += (x.R - my) * (x.R - my); });
      const beta = sxx > 0 ? sxy / sxx : 0, alpha = my - beta * mx, erw = (m) => alpha + beta * m;
      const sse = GS.sum(est.map((x) => Math.pow(x.R - erw(x.m), 2))), s = Math.sqrt(sse / Math.max(1, ne - 2)), r2 = syy > 0 ? 1 - sse / syy : 0;
      if (!(s > 0)) B.warnung('Im Schätzfenster streuen die Renditen nicht um das Marktmodell; ein t-Wert ist nicht bestimmbar.');
      const zeig = rows.filter((x) => x.d > sb); zeig.forEach((x) => { x.ar = x.R - erw(x.m); });
      const ev = zeig.filter((x) => x.d >= fv && x.d <= fb); if (!ev.length) return B.warnung('Im Ereignisfenster liegen keine Tage.');
      let c = 0; ev.forEach((x, i) => { c += x.ar; x.car = c; x.k = i + 1; });
      const car = c, tw = s > 0 ? car / (s * Math.sqrt(ev.length)) : 0, sig = Math.abs(tw) >= 1.96, d0 = zeig.find((x) => x.d === 0);
      const fT = (d) => (d > 0 ? '+' : '') + GS.fmt(d), tName = spLabel(B, 'rendite', B.t('Titel')), mName = spLabel(B, 'markt', B.t('Markt'));
      if (plan) ['Schätzfenster: Marktmodell', 'Ereignisfenster öffnet sich', 'Kumulierte abnormale Rendite', 'Signifikanz'].forEach((x, i) => B.schritt(i + 1, B.t(x)));
      kopf(B, { zahlText: GS.mitEinheit(GS.fmtS(car, 1), '%'), zahl: { wert: car, dec: 1, suffix: GS.einheitSuffix('%'), vorzeichen: true }, st: st(4), farbe: car < 0 ? 'negText' : 'title',
        text: B.t('kumulierte abnormale Rendite von Tag {a} bis {b} ({e}).', { a: fT(ev[0].d), b: fT(ev[ev.length - 1].d), e: ereig }) + ' ' + (!(s > 0) ? B.t('Ohne Streuung im Schätzfenster ist kein t-Wert bestimmbar.') : B.t(sig ? 't-Wert {t}: statistisch signifikant (Schwelle {s}).' : 't-Wert {t}: vom Zufall nicht zu unterscheiden (Schwelle {s}).', { t: GS.fmt(tw, 1), s: GS.fmt(1.96, 2) })) });
      const box = B.box, gap = 72, lw = Math.round(box.w * 0.33), rx0 = box.x + lw + gap;
      /* ---- links: Schätzfenster als Streuung mit Regressionsgerade */
      const pk = est.concat(d0 ? [d0] : []), Xs = pk.map((x) => x.m), Ys = pk.map((x) => x.R);
      const [ax0, ax1] = GS.nice(GS.min(Xs), GS.max(Xs), 5), [ay0, ay1] = GS.nice(GS.min(Ys), GS.max(Ys), 6), xt = GS.ticks(ax0, ax1, 5), yt = GS.ticks(ay0, ay1, 6), fx = (v) => GS.fmt(v, GS.decFor(xt)), fy = (v) => GS.fmt(v, GS.decFor(yt));
      const tickW = GS.max(yt.map((v) => GS.textW(fy(v), sm, 400, T))) + 24, top = box.y + sm * 1.4 + sm * 1.9, bot = box.y + box.h - sm * 1.7 - sm * 1.6;
      const lx0 = box.x + tickW, lx1 = box.x + lw, xs = GS.lin(ax0, ax1, lx0, lx1), ys = GS.lin(ay0, ay1, bot, top);
      B.text({ id: 'kopfL', x: box.x, y: box.y, w: lw, text: B.t('Schätzfenster: Tag {a} bis {b}', { a: fT(est[0].d), b: fT(est[ne - 1].d) }), size: sm, weight: 700, color: 'text', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
      GS.achsTitel(B, B.t('{t} in %', { t: tName }), box.x, box.y + sm * 1.6, { id: 'lyt' });
      GS.achsTitel(B, B.t('{t} in %', { t: mName }), lx1, bot + sm * 1.75, { id: 'lxt', anchor: 'end' });
      yRaster(B, ys, lx0, lx1, yt, fy, 'lg');
      GS.xWertAchse(B, xs, bot, xt, { fmt: fx, id: 'lxa' });
      B.line({ id: 'lbasis', role: 'achse', x1: lx0, y1: bot, x2: lx1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      est.forEach((x, i) => B.circle({ id: 'sp:' + i, cx: xs(x.m), cy: ys(x.R), r: 5, fill: 'muted', op: 0.42, st: st(1), ord: 0, dl: 0.004 * i, ef: 'einblenden', bind: D.cellBind(x.r, B, 'rendite'), tip: GS.tip(B.t('Tag {d}', { d: fT(x.d) }), [tName + ': ' + GS.mitEinheit(GS.fmtS(x.R, 2), '%'), mName + ': ' + GS.mitEinheit(GS.fmtS(x.m, 2), '%')]) }));
      const clipY = (xa) => GS.clamp(erw(xa), ay0, ay1), xa0 = beta ? GS.clamp((clipY(ax0) - alpha) / beta, ax0, ax1) : ax0, xa1 = beta ? GS.clamp((clipY(ax1) - alpha) / beta, ax0, ax1) : ax1;
      B.line({ id: 'reg', x1: xs(xa0), y1: ys(erw(xa0)), x2: xs(xa1), y2: ys(erw(xa1)), stroke: 'primary', sw: 4, st: st(1), ord: 1, dl: 0.4, ef: 'zeichnen', cap: 'round', tip: GS.tip(B.t('Marktmodell'), [B.t('erwartet = {a} + {b} × {m}', { a: GS.fmt(alpha, 2), b: GS.fmt(beta, 2), m: mName }), 'R² ' + GS.fmt(r2, 2), B.t('Streuung der Reste {v}', { v: GS.mitEinheit(GS.fmt(s, 2), '%') })]) });
      const mm = B.text({ id: 'mm:1', x: beta >= 0 ? lx0 + 14 : lx1 - 14, y: top + 6, anchor: beta >= 0 ? 'start' : 'end', text: B.t('Marktmodell (Regression)'), size: sm, weight: 700, color: GS.textFarbe(T.c.primary, T), st: st(1), ord: 2, dl: 0.5, ef: 'einblenden' });
      B.text({ id: 'mm:2', x: beta >= 0 ? lx0 + 14 : lx1 - 14, y: mm.y + sm * 1.3, anchor: beta >= 0 ? 'start' : 'end', text: 'Beta ' + GS.fmt(beta, 2) + ', R² ' + GS.fmt(r2, 2), size: sm, color: 'text', st: st(1), ord: 2, dl: 0.55, ef: 'einblenden' });
      if (d0) {
        const px = xs(d0.m), pe = ys(GS.clamp(erw(d0.m), ay0, ay1)), pr = ys(d0.R), base = { st: st(2), ord: 3, dl: 0.5 };
        B.line(Object.assign({ id: 'ar0:l', x1: px, y1: pe, x2: px, y2: pr, stroke: GS.textFarbe(T.c.accent, T), sw: 2.5, dash: 'fein', ef: 'aufdecken', ori: d0.ar < 0 ? 'oben' : 'unten' }, base));
        B.circle(Object.assign({ id: 'ar0:p', cx: px, cy: pr, r: 8, fill: 'accent', stroke: 'bg', sw: 2.5, ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('Tag {d}', { d: fT(0) }), [tName + ': ' + GS.mitEinheit(GS.fmtS(d0.R, 2), '%'), B.t('erwartet: {v}', { v: GS.mitEinheit(GS.fmtS(erw(d0.m), 2), '%') }), B.t('abnormal: {v}', { v: GS.mitEinheit(GS.fmtS(d0.ar, 2), '%') })]) }, base));
        const t0 = B.t('Tag 0: {v} abnormal', { v: GS.mitEinheit(GS.fmtS(d0.ar, 1), '%') }), w0 = GS.textW(t0, sm, 700, T), re = px + 14 + w0 <= lx1;
        B.text(Object.assign({ id: 'ar0:t', x: re ? px + 14 : Math.max(lx0, px - 14 - w0), y: GS.clamp(pr - sm * 0.6, top, bot - sm * 1.3), text: t0, size: sm, weight: 700, color: GS.textFarbe(T.c.accent, T), ef: 'einblenden' }, base));
      }
      /* ---- rechts: Ereignisfenster */
      const dmin = zeig[0].d, dmax = zeig[zeig.length - 1].d, band = ev.map((x) => 1.96 * s * Math.sqrt(x.k));
      const werte = zeig.map((x) => x.ar).concat(ev.map((x) => x.car), band, band.map((b) => -b), [0]);
      const [ry0, ry1] = GS.nice(GS.min(werte), GS.max(werte), 6), ryt = GS.ticks(ry0, ry1, 6), fr = (v) => GS.fmt(v, GS.decFor(ryt));
      const rTick = GS.max(ryt.map((v) => GS.textW(fr(v), sm, 400, T))) + 24, carT = GS.mitEinheit(GS.fmtS(car, 1), '%');
      const rEnd = Math.max(GS.textW(B.t('kumuliert'), sm, 700, T), GS.textW(carT, lab, 700, T), GS.textW(B.t('Zufallsbereich'), sm, 400, T)) + 22;
      const rx1 = box.x + box.w - rEnd, rxa = rx0 + rTick, xd = GS.lin(dmin - 0.6, dmax + 0.6, rxa, rx1), yd = GS.lin(ry0, ry1, bot, top), bwd = Math.max(3, (xd(1) - xd(0)) * 0.62);
      B.text({ id: 'kopfR', x: rx0, y: box.y, w: rx1 - rx0, text: B.t('Ereignisfenster: Tag {a} bis {b}', { a: fT(ev[0].d), b: fT(ev[ev.length - 1].d) }), size: sm, weight: 700, color: 'text', st: st(2), dim: false, ef: 'einblenden', maxLines: 1 });
      GS.achsTitel(B, B.t('Abnormale Rendite in %'), rx0, box.y + sm * 1.6, { id: 'ryt' });
      GS.achsTitel(B, B.t('Tag relativ zum Ereignis'), rx1, bot + sm * 1.75, { id: 'rxt', anchor: 'end' });
      const fx0 = xd(fv - 0.5), fx1 = xd(fb + 0.5);
      B.rect({ id: 'fenster', x: plan ? xd(0) : fx0, y: top, w: plan ? 0 : fx1 - fx0, h: bot - top, fill: 'panel2', st: st(2), ord: 0, ef: 'einblenden', dim: false, zv: plan ? { 2: { x: fx0, w: fx1 - fx0 } } : undefined });
      yRaster(B, yd, rxa, rx1, ryt, fr, 'rg');
      const dt = [], ds = GS.schrittweite(dmax - dmin, 5); for (let d = Math.ceil(dmin / ds) * ds; d <= dmax; d += ds) dt.push(d);
      GS.xWertAchse(B, xd, bot, dt, { fmt: fT, id: 'rxa' });
      /* Zufallsbereich ohne Ereigniswirkung */
      const anker = xd(ev[0].d - 1 >= dmin - 0.6 ? ev[0].d - 1 : ev[0].d - 0.5);
      const bandSeg = [['M', anker, yd(0)]].concat(ev.map((x, i) => ['L', xd(x.d), yd(band[i])])).concat(ev.slice().reverse().map((x, i) => ['L', xd(x.d), yd(-band[ev.length - 1 - i])])).concat([['Z']]);
      B.path({ id: 'band', segs: bandSeg, fill: GS.mix(T.c.primary, T.c.bg, T.dark ? 0.78 : 0.86), stroke: null, st: st(3), ord: 0, ef: 'aufdecken', ori: 'links', tip: GS.tip(B.t('Zufallsbereich'), [B.t('95 % der kumulierten Werte ohne Ereigniswirkung'), B.t('aus der Streuung im Schätzfenster')]) });
      zeig.forEach((x) => {
        const im = x.d >= fv && x.d <= fb, y0 = yd(0), y1 = yd(x.ar);
        B.rect({ id: 'ar:' + x.d, x: xd(x.d) - bwd / 2, y: Math.min(y0, y1), w: bwd, h: Math.max(1, Math.abs(y1 - y0)), fill: im ? GS.mix(T.c.text, T.c.bg, 0.5) : 'compare', st: st(2), ord: Math.abs(x.d), dl: 0.3, ef: 'wachsen', ori: x.ar < 0 ? 'oben' : 'unten', bind: D.cellBind(x.r, B, 'rendite'),
          tip: GS.tip(B.t('Tag {d}', { d: fT(x.d) }), [tName + ': ' + GS.mitEinheit(GS.fmtS(x.R, 2), '%'), B.t('erwartet: {v}', { v: GS.mitEinheit(GS.fmtS(erw(x.m), 2), '%') }), B.t('abnormal: {v}', { v: GS.mitEinheit(GS.fmtS(x.ar, 2), '%') })].concat(im ? [B.t('kumuliert: {v}', { v: GS.mitEinheit(GS.fmtS(x.car, 2), '%') })] : [])) });
      });
      B.line({ id: 'rnull', role: 'achse', x1: rxa, y1: yd(0), x2: rx1, y2: yd(0), stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      B.line({ id: 'tag0', role: 'referenz', x1: xd(0), y1: top - 4, x2: xd(0), y2: bot, stroke: 'text', sw: 2, dash: 'fein', st: 0, dim: false, ef: 'einblenden' });
      const et = GS.textW(ereig, sm, 700, T), ex = GS.clamp(xd(0) + 8, rxa, rx1 - et);
      B.text({ id: 'tag0:t', x: ex, y: top - 2, text: ereig, size: sm, weight: 700, color: 'text', st: 0, dim: false, ef: 'einblenden' });
      const cpts = [[anker, yd(0)]].concat(ev.map((x) => [xd(x.d), yd(x.car)]));
      B.poly({ id: 'car', pts: cpts, stroke: 'primary', sw: 4.5, st: st(3), ord: 1, dl: 0.3, ef: 'zeichnen', cap: 'round' });
      const le = cpts[cpts.length - 1];
      B.circle({ id: 'car:e', cx: le[0], cy: le[1], r: 8, fill: 'primary', stroke: 'bg', sw: 2.5, st: st(3), ord: 2, dl: 0.4, ef: 'wachsen', wvon: 0 });
      const rl = [{ id: 'cl', y: le[1], h: sm * 1.3 + lab * 1.25 }, { id: 'bl', y: yd(band[band.length - 1]) - sm * 0.6, h: sm * 2.6 }];
      GS.entzerren(rl, top, bot);
      B.text({ id: 'cl:1', x: rx1 + 14, y: rl[0].y - (sm * 1.3 + lab * 1.25) / 2, text: B.t('kumuliert'), size: sm, weight: 700, color: GS.textFarbe(T.c.primary, T), st: st(3), ord: 2, dl: 0.5, ef: 'einblenden' });
      B.text({ id: 'cl:2', x: rx1 + 14, y: rl[0].y - (sm * 1.3 + lab * 1.25) / 2 + sm * 1.3, text: carT, size: lab, weight: 700, color: GS.textFarbe(T.c.primary, T), st: st(3), ord: 2, dl: 0.55, ef: 'einblenden' });
      B.text({ id: 'bl:1', x: rx1 + 14, y: rl[1].y - sm * 1.3, text: B.t('Zufallsbereich'), size: sm, color: 'muted', st: st(3), ord: 1, dl: 0.2, ef: 'einblenden' });
      B.text({ id: 'bl:2', x: rx1 + 14, y: rl[1].y, text: GS.mitEinheit('95', '%'), size: sm, color: 'muted', st: st(3), ord: 1, dl: 0.2, ef: 'einblenden' });
      /* Signifikanz: t-Wert direkt an der Kurve */
      B.text({ id: 'tw', x: rx1 + 14, y: Math.min(bot - sm * 1.3, rl[0].y + (sm * 1.3 + lab * 1.25) / 2 + 4), text: s > 0 ? B.t('t-Wert {t}', { t: GS.fmt(tw, 1) }) : B.t('t-Wert offen'), size: sm, weight: sig ? 700 : 400, color: sig ? 'text' : 'muted', st: st(4), ord: 3, ef: 'einblenden', dim: false });
    }
  });
})();
