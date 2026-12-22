/* vizfoo · Module: Produktpräsentation (5)
   Leistungskurve im Vergleich, Verbreitung als S-Kurve mit Phasen nach Rogers, Kano-Modell mit Koeffizienten nach Berger,
   Gewinnschwelle (Break-even) mit Sicherheitsabstand, Sensitivitätsspinne mit Elastizitäten. */
'use strict';

(() => {
  const D = GS.D, S = GS.S;
  const leer = (v) => v === '' || v == null;
  /* leere oder nicht lesbare Zellen gelten als fehlend (GS.num würde sie still zu 0 machen) */
  const fehlt = (v) => leer(v) || !GS.isNum(v), lueckig = (B, rows, ...k) => B.luecke(rows.filter((r) => k.some((q) => fehlt(r[q]))).length);
  const ZAHLWORT = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const ZAHLWORT_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  /* Wort im englischen Satz klein, nur wenn das erste Wort schlicht großgeschrieben ist (nicht bei Abkürzungen oder Namen wie „X200“) */
  const kleinEn = (s) => (GS.inhalt === 'en' && /^[A-Z][a-z]+$/.test(String(s).split(/\s/)[0]) ? String(s).charAt(0).toLowerCase() + String(s).slice(1) : s);
  const zahlWort = (n) => (GS.inhalt === 'en' ? ZAHLWORT_EN : ZAHLWORT)[n] || GS.fmt(n, 0);
  const F = {
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Punkte' }
  };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  /* Zählanimation mit Vor- und Nachsatz der Einheit (Vorsatz nur, wenn es einen gibt: EUR 1,450) */
  const zahlEin = (z, ein) => { const t = GS.einheitTeile(ein); if (t.praefix) z.praefix = t.praefix; z.suffix = t.suffix; return z; };
  const pz = (f, d) => GS.mitEinheit(GS.fmt(f * 100, d != null ? d : (Math.abs(f * 100) < 10 && f !== 0 ? 1 : 0)), '%');
  /* Jahreszahlen ohne Tausenderpunkt */
  const jahrFmt = (v) => (Math.abs(v - Math.round(v)) < 1e-9 && v >= 1000 && v < 3000 ? String(Math.round(v)) : GS.fmt(v));

  /* Rahmen mit zwei Wertachsen in einer Teilfläche */
  const rahmen = (B, bx, xl, xh, yl, yh, opt) => {
    opt = opt || {}; const T = B.T, sm = B.fs('klein');
    let yt = GS.ticks(yl, yh, opt.yn || 5), xt = GS.ticks(xl, xh, opt.xn || 6); if (opt.xGanz) xt = xt.filter((t) => Math.abs(t - Math.round(t)) < 1e-9);
    const fy = opt.fy || ((v) => GS.fmt(v, GS.decFor(yt))), fx = opt.fx || ((v) => GS.fmt(v, GS.decFor(xt)));
    const tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
    const x0 = bx.x + tickW, x1 = bx.x + bx.w - (opt.rechts || 24), top = bx.y + (opt.yTitel ? sm * 1.9 : 10) + (opt.oben || 0), bot = bx.y + bx.h - sm * 1.7 - (opt.xTitel ? sm * 1.6 : 0);
    const xsk = GS.lin(xl, xh, x0, x1), ysk = GS.lin(yl, yh, bot, top), p = opt.id || '';
    if (opt.yTitel) GS.achsTitel(B, opt.yTitel, bx.x, bx.y, { id: p + 'ytitel' });
    if (opt.xTitel) GS.achsTitel(B, opt.xTitel, x1, bot + sm * 1.75, { id: p + 'xtitel', anchor: 'end' });
    yt.forEach((t, i) => B.line({ id: p + 'gr:' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
    const n0 = B.root.els.length; GS.wertAchse(B, ysk, x0, yt, { fmt: fy, marke: false, id: p + 'yt' });
    /* unterste Zahl der senkrechten Achse über die Grundlinie heben, damit sie die erste Zahl der waagerechten nicht berührt */
    B.root.els.slice(n0).forEach((e) => { if (e.t === 'text' && Math.abs(e.y + e.h / 2 - bot) < 1) e.y = bot - e.h + 4; });
    B.line({ id: p + 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
    GS.xWertAchse(B, xsk, bot, xt, { fmt: fx, id: p + 'xt' });
    return { x0, x1, top, bot, xsk, ysk, xt, yt };
  };
  /* Kennzahl als große Zahl mit Zeile und Satz darunter; liefert die Unterkante */
  const zahlBlock = (B, o) => {
    const lab = B.fs('label'), base = { st: o.st, dim: false };
    const t1 = B.text(Object.assign({ id: o.id + ':z', x: o.x, y: o.y, w: o.w, text: o.text, size: o.size || B.fs('gross'), weight: 700, color: o.farbe || 'title', ord: o.ord, ef: o.zahl ? 'zaehlen' : 'einblenden', zahl: o.zahl, maxLines: 1, min: 40, tip: o.tip }, base));
    let y = t1.y + t1.h;
    if (o.zeile) { const t2 = B.text(Object.assign({ id: o.id + ':l', x: o.x, y: y + 2, w: o.w, text: o.zeile, size: lab, weight: 700, color: 'text', ord: o.ord + 0.2, ef: 'einblenden', dl: 0.15, maxLines: 2 }, base)); y = t2.y + t2.h; }
    if (o.satz) { const t3 = B.text(Object.assign({ id: o.id + ':s', x: o.x, y: y + 6, w: o.w, text: o.satz, size: B.fs('klein'), color: 'muted', ord: o.ord + 0.4, ef: 'einblenden', dl: 0.3, maxLines: 3 }, base)); y = t3.y + t3.h; }
    return y;
  };
  /* Kernsatz über der Grafik (Platz bleibt von Anfang an reserviert) */
  const kernsatz = (B, text, st, ord) => {
    const box = B.box, lab = B.fs('text'), m = B.mass(text, lab, 700, box.w), h = Math.min(2, m.lines) * lab * B.T.font.lh;
    B.text({ id: 'kern', x: box.x, y: box.y, w: box.w, text, size: lab, weight: 700, color: 'title', st, ord: ord || 0, ef: 'einblenden', dim: false, maxLines: 2 });
    B.box = { x: box.x, y: box.y + h + 28, w: box.w, h: box.h - h - 28 };
  };
  /* Monotone kubische Interpolation (Fritsch und Carlson): keine Überschwinger zwischen den Messpunkten */
  const monoton = (X, Y) => {
    const n = X.length; if (n === 1) return () => Y[0];
    const d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) d[i] = (Y[i + 1] - Y[i]) / ((X[i + 1] - X[i]) || 1e-9);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return (x) => {
      if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
      let i = 0; while (i < n - 2 && x > X[i + 1]) i++;
      const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  };
  /* erste Stelle in [a, b], an der f den Zielwert erreicht (steigend), sonst null */
  const umkehr = (f, ziel, a, b) => {
    const n = 240; let lo = null;
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; if (f(x) >= ziel) { lo = i ? a + (b - a) * (i - 1) / n : x; if (!i) return x; break; } }
    if (lo == null) return null;
    let p = lo, q = lo + (b - a) / n; for (let k = 0; k < 40; k++) { const m = (p + q) / 2; if (f(m) >= ziel) q = m; else p = m; }
    return (p + q) / 2;
  };
  const kurvePts = (f, a, b, xsk, ysk, n) => GS.range((n || 72) + 1).map((i) => { const x = a + (b - a) * i / (n || 72); return [xsk(x), ysk(f(x))]; });
  /* Beschriftungen ohne Überlappung stapeln */
  const stapeln = (items, lo, hi) => {
    const a = items.slice().sort((p, q) => p.y - q.y);
    a.forEach((p, i) => { p.y = Math.max(p.y, i ? a[i - 1].y + (a[i - 1].h + p.h) / 2 : lo + p.h / 2); });
    for (let i = a.length - 1; i >= 0; i--) a[i].y = Math.min(a[i].y, i === a.length - 1 ? hi - a[i].h / 2 : a[i + 1].y - (a[i + 1].h + a[i].h) / 2);
    return items;
  };
  /* Geldbeträge mit passender Größenordnung */
  const geldSkala = (max) => (max >= 2e6 ? { f: 1e6, ein: 'Mio.' } : max >= 2e4 ? { f: 1e3, ein: 'Tsd.' } : { f: 1, ein: '' });
  const geld = (v, wae) => {
    const a = Math.abs(v), mio = a >= 1e6, z = mio ? GS.fmt(v / 1e6, a >= 1e7 ? 1 : 2) : GS.fmt(v, a >= 100 || Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 2);
    /* im Englischen steht die Währung vor der Zahl (EUR 1.05m, EUR 450,000), sonst dahinter (1,05 Mio. Euro) */
    const t = GS.einheitTeile(mio ? wae + ' m' : wae); if (t.praefix) return t.praefix + z + t.suffix;
    return mio ? GS.tmg('gewinnschwelle', '{v} Mio. {w}', { v: z, w: wae }) : z + ' ' + wae;
  };

  /* ================================================================ Leistungskurve */
  GS.modul({
    key: 'leistungskurve', gruppe: 'vergleich', name: 'Leistung je Energie im Vergleich (Leistungskurve)', symbol: 'kennzahl',
    kurz: 'Leistung über der Leistungsaufnahme für zwei bis drei Produkte, monoton interpoliert. Berechnet, bei wie viel weniger Energie das neue Produkt die Spitzenleistung des bisherigen erreicht und wie viel mehr Leistung es bei gleicher Energie bringt; Hilfslinien und große Zahlen wie in einer Produktvorstellung.',
    daten: { spalten: [{ k: 'produkt', label: 'Produkt', typ: 'text' }, { k: 'energie', label: 'Leistungsaufnahme', typ: 'zahl' }, { k: 'leistung', label: 'Leistung', typ: 'zahl' }] },
    felder: [
      { k: 'alt', typ: 'text', label: 'Bisheriges Produkt (Vergleich)', std: '', hilfe: 'leer = erstes Produkt' },
      { k: 'neu', typ: 'text', label: 'Neues Produkt', std: '', hilfe: 'leer = zweites Produkt' },
      { k: 'xTitel', typ: 'text', label: 'Titel der waagerechten Achse', std: 'Leistungsaufnahme in Watt' },
      { k: 'yTitel', typ: 'text', label: 'Titel der senkrechten Achse', std: 'Leistung' },
      { k: 'xEinheit', typ: 'text', label: 'Einheit der Energie', std: 'W' }, { k: 'yEinheit', typ: 'text', label: 'Einheit der Leistung', std: '' }, F.dec
    ],
    plaene: [['std', 'Bisher, neu, gleiche Leistung, gleiche Energie'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der neue Chip schafft die Spitzenleistung des Vorgängers mit 41 % weniger Energie', untertitel: 'Ergebnis im Rechentest in Punkten nach Leistungsaufnahme des Prozessors in Watt', quelle: 'Labormessung, Beispieldaten',
      felder: { alt: 'Vorgänger', neu: 'Neuer Chip', xTitel: 'Leistungsaufnahme in Watt', yTitel: 'Rechentest in Punkten', xEinheit: 'W', yEinheit: 'Punkte' },
      daten: { spalten: [{ k: 'produkt', label: 'Produkt', typ: 'text' }, { k: 'energie', label: 'Leistungsaufnahme in W', typ: 'zahl' }, { k: 'leistung', label: 'Punkte', typ: 'zahl' }],
        zeilen: [['Vorgänger', 5, 1800], ['Vorgänger', 10, 3100], ['Vorgänger', 15, 4000], ['Vorgänger', 20, 4600], ['Vorgänger', 25, 5000], ['Vorgänger', 30, 5200],
          ['Neuer Chip', 5, 2150], ['Neuer Chip', 10, 3650], ['Neuer Chip', 15, 4700], ['Neuer Chip', 20, 5550], ['Neuer Chip', 25, 6200], ['Neuer Chip', 30, 6650],
          ['Wettbewerb', 6, 1400], ['Wettbewerb', 12, 2600], ['Wettbewerb', 18, 3500], ['Wettbewerb', 24, 4100], ['Wettbewerb', 30, 4500]] }
    },
    build(g, B) {
      const T = B.T, alle = B.zeilen(), rows = alle.filter((r) => !fehlt(r.energie) && !fehlt(r.leistung)), lab = B.fs('label'), sm = B.fs('klein');
      const namen = []; rows.forEach((r) => { const k = String(leer(r.produkt) ? B.t('Produkt') : r.produkt); if (!namen.includes(k)) namen.push(k); });
      if (namen.length < 2) return B.warnung('Mindestens zwei Produkte mit Kurvenpunkten nötig.');
      if (namen.length > 4) B.warnung('Mehr als vier Produkte machen die Kurven unübersichtlich.');
      if (rows.length < alle.filter((r) => !leer(r.energie) || !leer(r.leistung)).length) B.warnung('Zeilen ohne lesbare Zahl für Leistungsaufnahme oder Leistung werden übergangen.');
      if (rows.some((r) => GS.num(r.energie) < 0 || GS.num(r.leistung) < 0)) B.warnung('Negative Werte für Energie oder Leistung sind physikalisch nicht sinnvoll: Die Prozentaussagen gelten nur für positive Werte.');
      let ai = namen.indexOf(String(B.f('alt', ''))), ni = namen.indexOf(String(B.f('neu', '')));
      if (ai < 0) ai = 0; if (ni < 0 || ni === ai) ni = ai === 0 ? 1 : 0;
      const G = namen.map((nm, j) => {
        const P = rows.filter((r) => String(leer(r.produkt) ? B.t('Produkt') : r.produkt) === nm).map((r) => ({ x: GS.num(r.energie), y: GS.num(r.leistung), r })).sort((a, b) => a.x - b.x);
        /* mehrere Messungen bei gleicher Energie: Mittelwert */
        const X = [], Y = [], Nn = []; P.forEach((p) => { const k = X.length - 1; if (k >= 0 && Math.abs(X[k] - p.x) < 1e-9) { Nn[k]++; Y[k] += (p.y - Y[k]) / Nn[k]; } else { X.push(p.x); Y.push(p.y); Nn.push(1); } });
        const rolle = j === ni ? 'neu' : j === ai ? 'alt' : 'andere';
        const color = rolle === 'neu' ? T.c.primary : rolle === 'alt' ? T.c.muted : B.ser(2 + (j % 4));
        return { nm, j, P, X, Y, f: monoton(X, Y), xmin: X[0], xmax: X[X.length - 1], ymax: GS.max(Y), rolle, color };
      });
      const A = G[ai], N = G[ni], ein = B.f('xEinheit', 'W'), alleY = [].concat(...G.map((q) => q.Y)), dec = D.dec(B, alleY), plan = B.plan === 'std';
      /* Auswertung: Spitze des bisherigen Produkts und gleiche Energie */
      const pk = A.P.reduce((b, p) => (p.y > b.y ? p : b), A.P[0]), Ea = pk.x, Pa = pk.y;
      const En = N.ymax >= Pa ? umkehr(N.f, Pa, N.xmin, N.xmax) : null, spar = En != null && Ea > 0 ? 1 - En / Ea : null;
      const Er = GS.clamp(Ea, N.xmin, N.xmax), Pn = N.f(Er), Pr = A.f(GS.clamp(Er, A.xmin, A.xmax)), plus = Pr > 0 ? Pn / Pr - 1 : null;
      const decE = null, yEin = B.f('yEinheit', '');
      /* Aufteilung: Kurven links, Kennzahlen rechts */
      const box = B.box, pw = GS.clamp(box.w * 0.27, 360, 520), gap = 64;
      const endW = GS.max(G.map((q) => GS.textW(q.nm, lab, 700, T))) + 36;
      const xmax = GS.max(G.map((q) => q.xmax)), [, xh] = GS.nice(0, xmax, 6), [, yh] = GS.nice(0, GS.max(alleY) * 1.06, 5);
      const Z = rahmen(B, { x: box.x, y: box.y, w: box.w - pw - gap, h: box.h }, 0, xh, 0, yh, { yTitel: B.f('yTitel', B.t('Leistung')), xTitel: B.f('xTitel', ''), rechts: endW });
      if (plan) { B.schritt(1, B.t('Bisher: {n}', { n: A.nm })); B.schritt(2, B.t('Neu: {n}', { n: N.nm })); B.schritt(3, B.t('Gleiche Leistung mit weniger Energie')); B.schritt(4, B.t('Mehr Leistung bei gleicher Energie')); }
      /* Kurven: erst das bisherige Produkt, dann das neue und weitere */
      const reihe = [A].concat(G.filter((q) => q !== A && q !== N), [N]), ends = [];
      reihe.forEach((q, k) => {
        const st = plan ? (q === A ? 1 : 2) : 0, ord = q === A ? 0 : k, base = { st, grp: q.nm, kat: q.nm };
        const pts = kurvePts(q.f, q.xmin, q.xmax, Z.xsk, Z.ysk), sw = q.rolle === 'neu' ? 6 : q.rolle === 'alt' ? 5 : 3.5;
        B.poly(Object.assign({ id: 'k:' + q.j, pts, stroke: q.color, sw, cap: 'round', ef: 'zeichnen', ord, dl: q === N ? 0.1 : 0, tip: GS.tip(q.nm, [B.t('Spitze: {a} bei {b}', { a: fz(q.ymax, dec, ''), b: fz(q.X[q.Y.indexOf(q.ymax)], decE, ein) })]) }, base));
        q.P.forEach((p, i) => {
          const r = q.rolle === 'andere' ? 5 : 7;
          B.circle(Object.assign({ id: 'p:' + q.j + ':' + i, cx: Z.xsk(p.x), cy: Z.ysk(p.y), r, fill: q.rolle === 'alt' ? 'bg' : q.color, stroke: q.color, sw: q.rolle === 'alt' ? 3 : 0, ord: ord + 0.5, ef: 'wachsen', wvon: 0, dl: 0.5 + i * 0.04,
            tip: GS.tip(q.nm, [fz(p.x, decE, ein) + ': ' + fz(p.y, dec, '')]), bind: D.cellBind(p.r, B, 'leistung') }, base));
        });
        ends.push({ q, st, ord, x: Z.xsk(q.xmax), cy: Z.ysk(q.f(q.xmax)), y: Z.ysk(q.f(q.xmax)), h: lab * 1.35 });
      });
      stapeln(ends, Z.top, Z.bot - 4);
      ends.forEach((e) => B.text({ id: 'kn:' + e.q.j, x: e.x + 24, y: e.y, vAnchor: 'middle', text: e.q.nm, size: lab, weight: 700, color: GS.textFarbe(e.q.color, T), st: e.st, ord: e.ord + 0.6, grp: e.q.nm, ef: 'einblenden', dl: 0.6, maxLines: 1 }));
      /* Hilfslinie 1: gleiche Spitzenleistung */
      const px = box.x + box.w - pw, nTxt = GS.textFarbe(T.c.primary, T), st3 = plan ? 3 : 0, st4 = plan ? 4 : 0;
      let py = Z.top;
      if (En != null && spar > 0.005) {
        const xA = Z.xsk(Ea), xN = Z.xsk(En), yP = Z.ysk(Pa), base = { st: st3, dim: false };
        B.circle(Object.assign({ id: 'h1:a', cx: xA, cy: yP, r: 13, fill: null, stroke: T.c.muted, sw: 3, ord: 0, ef: 'wachsen', wvon: 0.3 }, base));
        /* Punkt gleitet auf der neuen Kurve bis zur Höhe der alten Spitze und rastet dort ein */
        const pf = kurvePts(N.f, Er, En, Z.xsk, Z.ysk, 36);
        B.circle(Object.assign({ id: 'h1:lauf', cx: pf[0][0], cy: pf[0][1], r: 10, fill: T.c.primary, stroke: T.c.bg, sw: 3, ord: 1, ef: 'pfad', pfad: pf }, base));
        B.line(Object.assign({ id: 'h1:h', x1: xA - 14, y1: yP, x2: xN, y2: yP, stroke: T.c.text, sw: 2.5, dash: 'fein', ord: 2, ef: 'zeichnen', role: 'referenz' }, base));
        B.line(Object.assign({ id: 'h1:v', x1: xN, y1: yP + 12, x2: xN, y2: Z.bot, stroke: T.c.text, sw: 2, dash: 'fein', ord: 3, ef: 'zeichnen', role: 'referenz' }, base));
        B.text(Object.assign({ id: 'h1:e', x: xN - 8, y: Z.bot - sm * 1.5, anchor: 'end', text: fz(En, decE, ein), size: sm, weight: 700, color: nTxt, fill: T.c.bg, ord: 3.5, ef: 'einblenden', tip: GS.tip(B.t('Energie für {v}', { v: fz(Pa, dec, '') }), [N.nm + ': ' + fz(En, decE, ein), A.nm + ': ' + fz(Ea, decE, ein)]) }, base));
        /* links vom Einrastpunkt ist frei: alle Kurven liegen dort unter der alten Spitze */
        B.text(Object.assign({ id: 'h1:t', x: xN - 16, y: yP - 10, anchor: 'end', vAnchor: 'bottom', text: B.t('{p} Energie', { p: '−' + pz(spar, 0) }), size: lab, weight: 700, color: nTxt, ord: 4, ef: 'einblenden', maxW: Math.max(80, xN - Z.x0 - 30) }, base));
        py = zahlBlock(B, { id: 'z1', x: px, y: py, w: pw, st: st3, ord: 2, text: pz(spar, 0), zahl: { wert: spar * 100, dec: 0, suffix: GS.einheitSuffix('%') }, farbe: nTxt, zeile: B.t('weniger Energie'), satz: B.t('Gleiche Spitzenleistung wie {a} mit {b} statt {c}.', { a: kleinEn(A.nm), b: fz(En, decE, ein), c: fz(Ea, decE, ein) }) }) + 56;
      } else {
        py = zahlBlock(B, { id: 'z1', x: px, y: py, w: pw, st: st3, ord: 2, text: fz(N.ymax, dec, ''), farbe: nTxt, zeile: B.t('Spitzenleistung {n}', { n: N.nm }), satz: B.t(N.ymax >= Pa ? '{n} erreicht die Spitze von {a} ({p}) nicht mit weniger Energie.' : '{n} erreicht die Spitze von {a} ({p}) nicht.', { n: N.nm, a: A.nm, p: fz(Pa, dec, '') }) }) + 56;
      }
      /* Hilfslinie 2: gleiche Energie */
      if (plus != null) {
        const xR = Z.xsk(Er), y0 = Z.ysk(Pr), y1 = Z.ysk(Pn), base = { st: st4, dim: false };
        B.line(Object.assign({ id: 'h2:v', x1: xR, y1: y0, x2: xR, y2: y1 + (y1 < y0 ? 12 : -12), stroke: T.c.text, sw: 2.5, ord: 0, ef: 'zeichnen', role: 'referenz', arrow: Math.abs(y0 - y1) > 40 ? 'end' : null }, base));
        B.circle(Object.assign({ id: 'h2:p', cx: xR, cy: y1, r: 11, fill: T.c.primary, stroke: T.c.bg, sw: 3, ord: 1, ef: 'wachsen', wvon: 0 }, base));
        /* über dem oberen Punkt ist frei: dort liegt keine Kurve höher */
        const lt = B.t('{p} Leistung', { p: (plus >= 0 ? '+' : '−') + pz(Math.abs(plus), 0) }), lw = GS.textW(lt, lab, 700, T);
        B.text(Object.assign({ id: 'h2:t', x: GS.clamp(xR - lw / 2, Z.x0, Z.x1 + endW - lw - 4), y: Math.max(Z.top - lab * 0.6, Math.min(y0, y1) - 22 - lab * 1.25), text: lt, size: lab, weight: 700, color: nTxt, ord: 2, ef: 'einblenden' }, base));
        zahlBlock(B, { id: 'z2', x: px, y: py, w: pw, st: st4, ord: 3, text: (plus >= 0 ? '+' : '') + pz(plus, 0), zahl: { wert: plus * 100, dec: 0, suffix: GS.einheitSuffix('%'), vorzeichen: true }, farbe: nTxt, zeile: plus >= 0 ? B.t('mehr Leistung') : B.t('weniger Leistung'), satz: B.t('bei gleicher Energie von {e}: {a} statt {b}.', { e: fz(Er, decE, ein), a: fz(Pn, dec, ''), b: fz(Pr, dec, yEin) }) });
      }
    }
  });

  /* ================================================================ S-Kurve */
  const ROGERS = [['Innovatoren', 0.025], ['Frühe Anwender', 0.135], ['Frühe Mehrheit', 0.34], ['Späte Mehrheit', 0.34], ['Nachzügler', 0.16]];
  /* Anpassung per Gittersuche mit schrittweiser Verfeinerung; die Sättigung ergibt sich je Gitterpunkt geschlossen (kleinste Quadrate) */
  const sFit = (Tt, Y, form, Kfix, Kmax) => {
    const tmin = Tt[0], tmax = Tt[Tt.length - 1], Sp = Math.max(1e-6, tmax - tmin), maxY = GS.max(Y);
    const diffs = Tt.slice(1).map((t, i) => t - Tt[i]).sort((a, b) => a - b), step = diffs.length ? diffs[Math.floor(diffs.length / 2)] || Sp : 1, ts = tmin - step;
    const form1 = form === 'bass'
      ? (a, b) => (t) => { const tau = Math.max(0, t - ts), e = Math.exp(-(a + b) * tau); return (1 - e) / (1 + (b / a) * e); }
      : (a, b) => (t) => 1 / (1 + Math.exp(-a * (t - b)));
    const guete = (a, b) => {
      const f = form1(a, b), G = Tt.map(f); let K;
      if (Kfix) K = Kfix; else { let nu = 0, de = 0; G.forEach((v, i) => { nu += v * Y[i]; de += v * v; }); K = de > 0 ? nu / de : maxY; K = GS.clamp(K, maxY, Kmax || Infinity); }
      let s = 0; G.forEach((v, i) => { const d = K * v - Y[i]; s += d * d; }); return { s, K, a, b };
    };
    /* Parameterräume: a logarithmisch, b je nach Modell */
    let ra = form === 'bass' ? [Math.log(1e-4 / step), Math.log(0.5 / step)] : [Math.log(0.3 / Sp), Math.log(40 / Sp)];
    let rb = form === 'bass' ? [Math.log(0.01 / step), Math.log(3 / step)] : [tmin - Sp, tmax + 2 * Sp];
    const bLog = form === 'bass';
    let best = null;
    for (let runde = 0; runde < 6; runde++) {
      const n = 36;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const a = Math.exp(ra[0] + (ra[1] - ra[0]) * i / n), bb = rb[0] + (rb[1] - rb[0]) * j / n, b = bLog ? Math.exp(bb) : bb;
        const r = guete(a, b); if (!best || r.s < best.s) best = r;
      }
      const la = Math.log(best.a), wa = (ra[1] - ra[0]) / 6, lb = bLog ? Math.log(best.b) : best.b, wb = (rb[1] - rb[0]) / 6;
      ra = [la - wa, la + wa]; rb = [lb - wb, lb + wb];
    }
    const f1 = form1(best.a, best.b), K = best.K, f = (t) => K * f1(t);
    const my = GS.sum(Y) / Y.length, sst = GS.sum(Y.map((y) => (y - my) * (y - my))) || 1;
    const wende = form === 'bass' ? (best.b > best.a ? ts + Math.log(best.b / best.a) / (best.a + best.b) : ts) : best.b;
    return { f, K, a: best.a, b: best.b, r2: 1 - best.s / sst, wende, step, ts };
  };
  GS.modul({
    key: 'skurve', gruppe: 'zahlen', name: 'Verbreitung über die Zeit (S-Kurve)', symbol: 'lebenszyklus',
    kurz: 'Beobachtete kumulierte Verbreitung je Zeitpunkt mit angepasster S-Kurve (logistisch oder nach Bass). Berechnet Sättigung, Wendepunkt und Prognose (gestrichelt) und zeigt die Phasen der Übernahme nach Rogers als Bänder: Innovatoren, frühe Anwender, frühe und späte Mehrheit, Nachzügler.',
    daten: { spalten: [{ k: 'zeit', label: 'Zeitpunkt (Zahl, zum Beispiel Jahr)', typ: 'zahl' }, { k: 'wert', label: 'Verbreitung kumuliert', typ: 'zahl' }] },
    felder: [
      { k: 'modell', typ: 'auswahl', label: 'Modell', std: 'logistisch', opt: [['logistisch', 'Logistisch (symmetrisch)'], ['bass', 'Bass (Innovation und Nachahmung)']] },
      F.einheit, { k: 'saettigung', typ: 'zahl', label: 'Sättigung fest vorgeben', std: '', hilfe: 'leer = aus den Daten schätzen' },
      { k: 'obergrenze', typ: 'zahl', label: 'Obergrenze der Sättigung', std: '', hilfe: 'leer = 100 bei %, sonst offen' },
      { k: 'bis', typ: 'zahl', label: 'Prognose bis', std: '', hilfe: 'leer = automatisch' },
      { k: 'phasen', typ: 'bool', label: 'Phasen nach Rogers zeigen', std: true }, { k: 'zeitTitel', typ: 'text', label: 'Titel der Zeitachse', std: '' }, F.dec
    ],
    plaene: [['std', 'Daten, Kurve, Sättigung und Prognose, Phasen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Mobiles Bezahlen hat den Wendepunkt hinter sich, die Sättigung liegt bei rund 80 %', untertitel: 'Anteil der Befragten, die im Geschäft mit dem Smartphone bezahlen, in %', quelle: 'Jährliche Befragung, Beispieldaten',
      felder: { einheit: '%', modell: 'logistisch', bis: 2030 },
      daten: { spalten: [{ k: 'zeit', label: 'Jahr', typ: 'zahl' }, { k: 'wert', label: 'Anteil in %', typ: 'zahl' }],
        zeilen: [[2014, 1.5], [2015, 3.1], [2016, 4.6], [2017, 8.4], [2018, 12.2], [2019, 20.8], [2020, 28.6], [2021, 39.1], [2022, 51.5], [2023, 59.2], [2024, 67.6], [2025, 71.4]] }
    },
    build(g, B) {
      const T = B.T, alle = B.zeilen(); lueckig(B, alle, 'zeit', 'wert');
      const rows = alle.filter((r) => !fehlt(r.zeit) && !fehlt(r.wert)).map((r) => ({ t: GS.num(r.zeit), y: GS.num(r.wert), r })).sort((a, b) => a.t - b.t);
      if (new Set(rows.map((r) => r.t)).size < 4) return B.warnung('Für die Anpassung sind mindestens vier verschiedene Zeitpunkte nötig.');
      if (!(GS.max(rows.map((r) => r.y)) > 0)) return B.warnung('Die kumulierte Verbreitung muss positive Werte enthalten.');
      if (rows.some((r) => r.y < 0)) B.warnung('Negative Werte sind bei kumulierter Verbreitung nicht möglich: Daten prüfen.');
      else if (rows.some((r, i) => i && r.y < rows[i - 1].y - 0.05 * GS.max(rows.map((q) => q.y)))) B.warnung('Die Werte sinken zwischendurch deutlich: Die S-Kurve erwartet kumulierte Werte.');
      const lab = B.fs('label'), sm = B.fs('klein'), ein = D.einheit(B), plan = B.plan === 'std', Tt = rows.map((r) => r.t), Y = rows.map((r) => r.y);
      const ganz = Tt.every((t) => Math.abs(t - Math.round(t)) < 1e-9), fx = ganz ? jahrFmt : (v) => GS.fmt(v), jahre = ganz && Tt.every((t) => t >= 1000 && t < 3000);
      const Kfix = B.fn('saettigung', 0) > 0 ? B.fn('saettigung', 0) : null, Kmax = B.fn('obergrenze', 0) > 0 ? B.fn('obergrenze', 0) : (ein === '%' ? 100 : null);
      const M = sFit(Tt, Y, B.f('modell', 'logistisch'), Kfix, Kmax), K = M.K, tmin = Tt[0], tmax = Tt[Tt.length - 1], dec = D.dec(B, Y);
      if (M.wende > tmax) B.warnung('Der Wendepunkt liegt nach der letzten Beobachtung: Sättigung und Prognose sind unsicher.');
      if (!Kfix && Kmax && K >= Kmax * 0.999) B.warnung('Die geschätzte Sättigung stößt an die Obergrenze von {k}: Mehr Beobachtungen oder eine feste Sättigung angeben.', { k: GS.fmt(Kmax) });
      if (M.r2 < 0.9) B.warnung('Die S-Kurve passt nur mäßig zu den Daten (Bestimmtheitsmaß {r}).', { r: GS.fmt(M.r2, 2) });
      const tAn = (frac) => umkehr(M.f, frac * K, tmin - 6 * (tmax - tmin), tmax + 12 * (tmax - tmin) + 1);
      const t95 = tAn(0.95);
      /* Achse beginnt früh genug, dass die Innovatoren (bis 2,5 %) sichtbar werden: Rückrechnung gestrichelt */
      const t1 = tAn(0.008), tA = t1 != null && t1 < tmin ? Math.max(ganz ? Math.floor(t1) : t1, tmin - 0.35 * (tmax - tmin)) : tmin;
      let tEnd = B.fn('bis', 0) > tmax ? B.fn('bis', 0) : GS.clamp(t95 != null ? Math.ceil(t95) : tmax + M.step * 3, tmax + M.step, tmax + (tmax - tmin));
      const box = B.box, pw = GS.clamp(box.w * 0.26, 340, 480), gap = 64, [, yh] = GS.nice(0, Math.max(K, GS.max(Y)) * 1.14, 5);
      const yTop = Kmax && ein === '%' ? Math.min(yh, 100 * 1.0001) : yh, mitPh = B.fb('phasen', true), phH = mitPh ? sm * 2.7 + 10 : 0;
      const i0 = B.root.els.length;
      const Z = rahmen(B, { x: box.x, y: box.y, w: box.w - pw - gap, h: box.h }, tA, tEnd, 0, Math.max(yTop, K * 1.06), { yTitel: ein ? B.t('Verbreitung in {e}', { e: ein }) : B.t('Verbreitung'), xTitel: B.f('zeitTitel', ''), fx, xGanz: ganz, oben: phH, rechts: 30 });
      if (plan) { B.schritt(1, B.t('Beobachtete Verbreitung')); B.schritt(2, B.t('Angepasste S-Kurve und Wendepunkt')); B.schritt(3, B.t('Sättigung und Prognose')); if (mitPh) B.schritt(4, B.t('Phasen der Übernahme nach Rogers')); }
      const s1 = plan ? 1 : 0, s2 = plan ? 2 : 0, s3 = plan ? 3 : 0, s4 = plan ? 4 : 0;
      /* Phasen nach Rogers als Bänder (zuerst, damit sie hinten liegen) */
      if (mitPh) {
        let acc = 0; const grenzen = [tA].concat(ROGERS.slice(0, 4).map((p) => { acc += p[1]; const t = tAn(acc); return t == null ? tEnd : t; }), [tEnd]);
        let prevEnd = -1e9; const labs = [], nB0 = B.root.els.length;
        ROGERS.forEach((p, i) => {
          const a = GS.clamp(grenzen[i], tA, tEnd), b = GS.clamp(grenzen[i + 1], tA, tEnd), xa = Z.xsk(a), xb = Z.xsk(b); if (xb - xa < 1) return;
          const zeitr = i === 0 ? B.t('bis {b}', { b: fx(Math.round(b)) }) : B.t('{a} bis {b}', { a: fx(Math.round(a)), b: fx(Math.round(b)) });
          const base = { st: s4, ord: i, dim: false, tip: GS.tip(B.t(p[0]) + ' (' + GS.mitEinheit(GS.fmt(p[1] * 100, 1), '%') + ')', [B.t('Zeitraum: {z}', { z: zeitr }), B.t('Anteil an der Sättigung: {p}', { p: GS.mitEinheit(GS.fmt(p[1] * 100, 1), '%') })]) };
          B.rect(Object.assign({ id: 'ph:' + i, x: xa, y: Z.top - phH, w: xb - xa, h: Z.bot - Z.top + phH, fill: i % 2 ? T.c.panel3 : T.c.panel2, ef: 'wachsen', ori: 'links', dl: i * 0.08, role: 'raster' }, base));
          if (i) B.line(Object.assign({ id: 'phl:' + i, x1: xa, y1: Z.top - phH, x2: xa, y2: Z.bot, stroke: 'line', sw: 1.5, ef: 'zeichnen', dl: i * 0.08 }, base));
          labs.push({ p, i, xa, xb, base });
        });
        /* Bänder hinter das Raster legen */
        B.root.els.splice(i0, 0, ...B.root.els.splice(nB0));
        labs.forEach(({ p, i, xa, xb, base }) => {
          const n1 = B.t(p[0]), n2 = GS.mitEinheit(GS.fmt(p[1] * 100, 1).replace(/[.,]0$/, ''), '%'), w1 = Math.max(GS.textW(n1, sm, 700, T), GS.textW(n2, sm, 400, T)) + 6;
          const x = GS.clamp((xa + xb) / 2 - w1 / 2, Math.max(Z.x0 + 4, prevEnd + 16), Z.x1 - w1); if (x < prevEnd + 8) return; prevEnd = x + w1;
          B.text(Object.assign({ id: 'pht:' + i, x, y: Z.top - phH + 6, w: w1, text: n1, size: sm, weight: 700, color: 'text', align: 'center', ef: 'einblenden', dl: 0.3 + i * 0.08, maxLines: 1 }, base));
          B.text(Object.assign({ id: 'phs:' + i, x, y: Z.top - phH + 6 + sm * 1.25, w: w1, text: n2, size: sm, color: 'muted', align: 'center', ef: 'einblenden', dl: 0.35 + i * 0.08, maxLines: 1 }, base));
        });
      }
      /* Beobachtungen */
      rows.forEach((p, i) => B.circle({ id: 'b:' + i, cx: Z.xsk(p.t), cy: Z.ysk(p.y), r: 8, fill: T.c.bg, stroke: T.c.text, sw: 3, st: s1, ord: i, ef: 'wachsen', wvon: 0, tip: GS.tip(fx(p.t), [B.t('Beobachtet: {v}', { v: fz(p.y, dec, ein) }), B.t('Kurve: {v}', { v: fz(M.f(p.t), dec, ein) })]), bind: D.cellBind(p.r, B, 'wert') }));
      /* angepasste Kurve und Prognose */
      const pc = T.c.primary, pTxt = GS.textFarbe(pc, T);
      B.poly({ id: 'fit', pts: kurvePts(M.f, tmin, tmax, Z.xsk, Z.ysk, 80), stroke: pc, sw: 5, cap: 'round', st: s2, ord: 0, ef: 'zeichnen', tip: GS.tip(B.t('Angepasste S-Kurve'), [B.t('Bestimmtheitsmaß (R²): {v}', { v: GS.fmt(M.r2, 3) }), B.t('Sättigung: {v}', { v: fz(K, dec, ein) })]) });
      const tw = M.wende;
      if (tA < tmin) B.poly({ id: 'rueck', pts: kurvePts(M.f, tA, tmin, Z.xsk, Z.ysk, 20), stroke: pc, sw: 3, dash: true, st: s2, ord: 0, ef: 'aufdecken', ori: 'rechts', tip: GS.tip(B.t('Rückrechnung'), [B.t('Verlauf vor der ersten Beobachtung aus der angepassten Kurve')]) });
      if (tw > tA && tw < tEnd) {
        const wx = Z.xsk(tw), wy = Z.ysk(M.f(tw)), wt = B.t('Wendepunkt {t}', { t: ganz ? jahrFmt(Math.round(tw)) : GS.fmt(tw, 1) }), ww = GS.textW(wt, lab, 700, T);
        B.circle({ id: 'wp', cx: wx, cy: wy, r: 11, fill: pc, stroke: T.c.bg, sw: 3, st: s2, ord: 1, dl: 0.6, ef: 'wachsen', wvon: 0, dim: false });
        B.text({ id: 'wp:t', x: wx + 20 + ww > Z.x1 ? wx - 20 : wx + 20, anchor: wx + 20 + ww > Z.x1 ? 'end' : 'start', y: wy + 6, text: wt, size: lab, weight: 700, color: pTxt, fill: T.c.bg, st: s2, ord: 1, dl: 0.75, ef: 'einblenden', dim: false });
      }
      B.poly({ id: 'prog', pts: kurvePts(M.f, tmax, tEnd, Z.xsk, Z.ysk, 40), stroke: pc, sw: 4, dash: true, st: s3, ord: 1, ef: 'aufdecken', ori: 'links', tip: GS.tip(B.t('Prognose'), [fx(tEnd) + ': ' + fz(M.f(tEnd), dec, ein)]) });
      B.line({ id: 'sat', x1: Z.x0, y1: Z.ysk(K), x2: Z.x1, y2: Z.ysk(K), stroke: T.c.text, sw: 2, dash: 'fein', st: s3, ord: 0, ef: 'aufdecken', ori: 'links', role: 'referenz', dim: false });
      const decK = K >= 20 ? 0 : 1, satT = B.t('Sättigung {v}', { v: fz(K, decK, ein) });
      B.text({ id: 'sat:t', x: Z.x0 + 12, y: Z.ysk(K) - lab * 1.45, text: satT, size: lab, weight: 700, color: 'text', fill: T.c.bg, st: s3, ord: 0.5, dl: 0.3, ef: 'einblenden', dim: false });
      B.text({ id: 'prog:t', x: Z.xsk(tEnd) - 4, anchor: 'end', y: Z.ysk(M.f(tEnd)) + 14, text: B.t('Prognose'), size: sm, color: pTxt, fill: T.c.bg, st: s3, ord: 2, dl: 0.4, ef: 'einblenden' });
      /* Kennzahlen rechts */
      const px = box.x + box.w - pw, heute = Y[Y.length - 1] / K;
      const yW = zahlBlock(B, { id: 'z1', x: px, y: box.y, w: pw, st: s2, ord: 2, text: ganz ? jahrFmt(Math.round(tw)) : GS.fmt(tw, 1), farbe: pTxt, zeile: B.t('Wendepunkt'), satz: B.t('Bis hier beschleunigt sich die Verbreitung, danach wächst sie langsamer.') }) + 52;
      const ziel = t95 != null && t95 > tmax ? (jahre ? B.t('Rund 95 % davon sind {j} erreicht.', { j: jahrFmt(Math.ceil(t95)) }) : B.t('Rund 95 % davon sind zum Zeitpunkt {j} erreicht.', { j: ganz ? GS.fmt(Math.ceil(t95), 0) : GS.fmt(t95, 1) })) : B.t('Die Sättigung ist nahezu erreicht.');
      zahlBlock(B, { id: 'z2', x: px, y: yW, w: pw, st: s3, ord: 3, text: fz(K, 0, ein), zahl: zahlEin({ wert: K, dec: 0 }, ein), farbe: 'title', zeile: B.t('Sättigung (Marktpotenzial)'), satz: B.t('Heute ist {p} davon erreicht.', { p: pz(heute, 0) }) + ' ' + ziel });
    }
  });

  /* ================================================================ Kano-Modell */
  const KANO = {
    A: { n: 'Begeisterung', lang: 'Begeisterungsmerkmal', farbe: (B) => B.ser(1) },
    O: { n: 'Leistung', lang: 'Leistungsmerkmal', farbe: (B) => B.ser(0) },
    M: { n: 'Basis', lang: 'Basismerkmal', farbe: (B) => B.ser(2) },
    I: { n: 'Gleichgültig', lang: 'Gleichgültiges Merkmal', farbe: (B) => B.T.c.muted },
    R: { n: 'Rückweisend', lang: 'Rückweisendes Merkmal', farbe: (B) => B.T.c.neg },
    Q: { n: 'Fraglich', lang: 'Fragliche Antworten', farbe: (B) => B.T.c.lineStrong }
  };
  const kanoKat = (v) => {
    const s = String(v || '').trim().toLowerCase(); if (!s) return null;
    const m = { a: 'A', attraktiv: 'A', begeisterung: 'A', begeisterungsmerkmal: 'A', o: 'O', eindimensional: 'O', leistung: 'O', leistungsmerkmal: 'O', m: 'M', muss: 'M', basis: 'M', basismerkmal: 'M', i: 'I', indifferent: 'I', 'gleichgültig': 'I', r: 'R', 'rückweisend': 'R', q: 'Q', fraglich: 'Q',
      /* englische Bezeichnungen */
      attractive: 'A', delighter: 'A', excitement: 'A', 'one-dimensional': 'O', performance: 'O', 'must-be': 'M', must: 'M', basic: 'M', reverse: 'R', questionable: 'Q' };
    return m[s] || null;
  };
  /* typische Lage je Kategorie, wenn nur die Kategorie bekannt ist */
  const KANO_LAGE = { A: [0.72, 0.22], O: [0.7, 0.7], M: [0.24, 0.76], I: [0.2, 0.2], R: [0.12, 0.1], Q: [0.1, 0.1] };
  GS.modul({
    key: 'kano', gruppe: 'entscheidung', name: 'Merkmale nach Wirkung auf Zufriedenheit (Kano-Modell)', symbol: 'mensch',
    kurz: 'Ordnet Produktmerkmale aus einer Kano-Befragung ein (Basis, Leistung, Begeisterung, gleichgültig, rückweisend) und berechnet je Merkmal den Zufriedenheits- und Unzufriedenheitskoeffizienten nach Berger. Links die drei Kano-Kurven, rechts das Koeffizientenfeld; die Merkmale wandern von ihrer Kurve auf ihre Position.',
    daten: { spalten: [{ k: 'merkmal', label: 'Merkmal', typ: 'text' }, { k: 'a', label: 'Attraktiv (A)', typ: 'zahl' }, { k: 'o', label: 'Eindimensional (O)', typ: 'zahl' }, { k: 'm', label: 'Muss (M)', typ: 'zahl' }, { k: 'i', label: 'Indifferent (I)', typ: 'zahl' }, { k: 'r', label: 'Rückweisend (R)', typ: 'zahl' }, { k: 'q', label: 'Fraglich (Q)', typ: 'zahl' }, { k: 'kategorie', label: 'Kategorie direkt (A, O, M, I, R)', typ: 'text' }] },
    felder: [{ k: 'hebe', typ: 'text', label: 'Merkmal hervorheben', std: '', hilfe: 'leer = stärkstes Basis- und Begeisterungsmerkmal' }, { k: 'kurven', typ: 'bool', label: 'Kano-Kurven links zeigen', std: true }],
    plaene: [['std', 'Kurven, Merkmale, Koeffizienten, Empfehlung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Echtzeit-Kontostand ist Pflicht, die Ausgabenanalyse begeistert am meisten', untertitel: 'Merkmale einer Banking-App nach Kano-Befragung, Antworten von 240 Nutzerinnen und Nutzern', quelle: 'Kundenbefragung, Beispieldaten',
      felder: {},
      daten: { spalten: [{ k: 'merkmal', label: 'Merkmal', typ: 'text' }, { k: 'a', label: 'A', typ: 'zahl' }, { k: 'o', label: 'O', typ: 'zahl' }, { k: 'm', label: 'M', typ: 'zahl' }, { k: 'i', label: 'I', typ: 'zahl' }, { k: 'r', label: 'R', typ: 'zahl' }, { k: 'q', label: 'Q', typ: 'zahl' }, { k: 'kategorie', label: 'Kategorie', typ: 'text' }],
        zeilen: [['Kontostand in Echtzeit', 14, 52, 148, 22, 2, 2, ''], ['Zwei-Faktor-Anmeldung', 10, 38, 131, 55, 4, 2, ''], ['Sofortüberweisung', 34, 118, 56, 28, 2, 2, ''], ['Push bei Abbuchung', 48, 96, 30, 60, 4, 2, ''],
          ['Ausgabenanalyse', 142, 46, 8, 40, 2, 2, ''], ['Spartipps', 118, 30, 6, 80, 4, 2, ''], ['Fotoüberweisung', 96, 34, 10, 96, 2, 2, ''], ['Dunkler Modus', 38, 12, 6, 178, 4, 2, '']] }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const rows = B.zeilen().filter((r) => !leer(r.merkmal)); if (!rows.length) return B.warnung('Keine Merkmale.');
      let negativ = false; const ohneAngabe = [], ZS = ['a', 'o', 'm', 'i', 'r', 'q'];
      /* einzelne leere Antwortklasse neben gefüllten: zählt als niemand, aber nicht stillschweigend */
      const teils = rows.filter((r) => ZS.some((s) => D.fehlt(r[s])) && ZS.some((s) => !D.fehlt(r[s]))); if (teils.length) B.warnung(teils.length > 3 ? 'Leere Antwortzahlen sind als 0 gezählt: {l} und weitere.' : 'Leere Antwortzahlen sind als 0 gezählt: {l}.', { l: teils.slice(0, 3).map((r) => String(r.merkmal)).join(', ') });
      const M = rows.map((r, i) => {
        const z = {}; [['A', 'a'], ['O', 'o'], ['M', 'm'], ['I', 'i'], ['R', 'r'], ['Q', 'q']].forEach(([k, s]) => { const v = GS.num(r[s]); if (v < 0) negativ = true; z[k] = Math.max(0, v); });
        const summe = z.A + z.O + z.M + z.I + z.R + z.Q, basis = z.A + z.O + z.M + z.I, direkt = kanoKat(r.kategorie);
        /* häufigste Antwort; bei Gleichstand gilt M vor O vor A vor I */
        let kat = direkt; if (!kat && summe > 0) { kat = 'M'; ['M', 'O', 'A', 'I', 'R', 'Q'].forEach((k) => { if (z[k] > z[kat]) kat = k; }); }
        if (!kat) { kat = 'I'; ohneAngabe.push(String(r.merkmal)); }
        const mitZahlen = basis > 0, cs = mitZahlen ? (z.A + z.O) / basis : KANO_LAGE[kat][0], ds = mitZahlen ? (z.O + z.M) / basis : KANO_LAGE[kat][1];
        return { r, i, nm: String(r.merkmal), z, summe, kat, cs, ds, mitZahlen };
      });
      /* direkte Kategorien ohne Zahlen um ihre typische Lage auf einem Kreis verteilen (deterministisch, ohne Überdeckung) */
      const ohneZ = {}; M.forEach((x) => { if (!x.mitZahlen) (ohneZ[x.kat] = ohneZ[x.kat] || []).push(x); });
      Object.keys(ohneZ).forEach((k) => { const L = ohneZ[k], n = L.length, rad = n === 1 ? 0 : Math.min(0.17, 0.07 + 0.025 * n);
        L.forEach((x, j) => { const w = -Math.PI / 2 + j * 2 * Math.PI / n; x.ds = GS.clamp(x.ds + rad * Math.cos(w), 0.03, 0.97); x.cs = GS.clamp(x.cs + rad * Math.sin(w), 0.03, 0.97); }); });
      const farbe = (k) => KANO[k].farbe(B), basisM = M.filter((x) => x.kat === 'M').sort((a, b) => b.ds - a.ds), begM = M.filter((x) => x.kat === 'A').sort((a, b) => b.cs - a.cs);
      const zwei = (v) => GS.fmt(v, 2), gemessen = M.every((x) => x.mitZahlen);
      if (negativ) B.warnung('Negative Antwortzahlen werden als 0 gezählt.');
      if (ohneAngabe.length) B.warnung(ohneAngabe.length > 3 ? 'Ohne Antworten und ohne Kategorie, daher als gleichgültig gezeigt: {l} und weitere.' : 'Ohne Antworten und ohne Kategorie, daher als gleichgültig gezeigt: {l}.', { l: ohneAngabe.slice(0, 3).join(', ') });
      const maxCs = GS.max(M.map((x) => x.cs)), maxDs = GS.max(M.map((x) => x.ds));
      const basisTxt = (x) => B.t(x.ds >= maxDs - 1e-9 ? 'Fehlt „{n}“, sinkt die Zufriedenheit am stärksten ({v})' : 'Unter den Basismerkmalen wiegt das Fehlen von „{n}“ am schwersten ({v})', { n: x.nm, v: zwei(-x.ds) });
      const begTxt = (x) => B.t(x.cs >= maxCs - 1e-9 ? 'Am meisten begeistert „{n}“ (+{v})' : 'Unter den Begeisterungsmerkmalen wirkt „{n}“ am stärksten (+{v})', { n: x.nm, v: zwei(x.cs) });
      const nBasis = basisM.length === 1 ? B.t('das Basismerkmal') : B.t('die {z} Basismerkmale', { z: zahlWort(basisM.length) });
      if (!gemessen) B.warnung('Ohne Antworthäufigkeiten zeigt das Koeffizientenfeld nur typische Lagen der Kategorien.');
      /* Kernsatz aus der Auswertung */
      let satz = '';
      if (!gemessen) satz = basisM.length ? (begM.length ? B.t('Zuerst {b} sichern, dann mit {g} abheben.', { b: nBasis, g: begM.length === 1 ? B.t('einem Begeisterungsmerkmal') : B.t('{z} Begeisterungsmerkmalen', { z: zahlWort(begM.length) }) }) : B.t('Zuerst {b} sichern.', { b: nBasis })) : B.tn(M.length, 'Ein Merkmal nach Kategorie eingeordnet.', '{n} Merkmale nach Kategorie eingeordnet.');
      else if (basisM.length && begM.length) satz = B.t('Zuerst {b} sichern: {x}. {y}.', { b: nBasis, x: basisTxt(basisM[0]), y: begTxt(begM[0]) });
      else if (begM.length) satz = B.t('{x}, gemessen als Zufriedenheit bei Erfüllung.', { x: begTxt(begM[0]) });
      else if (basisM.length) satz = basisTxt(basisM[0]) + '.';
      else { const o = M.slice().sort((a, b) => b.cs + b.ds - a.cs - a.ds)[0]; satz = B.t('Den größten Hebel hat „{n}“: Zufriedenheit +{a}, Unzufriedenheit bei Fehlen {b}.', { n: o.nm, a: zwei(o.cs), b: zwei(-o.ds) }); }
      const sK = plan ? 4 : 0; kernsatz(B, satz, sK, 0);
      if (plan) { B.schritt(1, B.t('Drei Arten von Merkmalen')); B.schritt(2, B.t('Merkmale nach Befragung')); B.schritt(3, B.t('Koeffizienten nach Berger')); B.schritt(4, B.t('Was zuerst zählt')); }
      const box = B.box, mitK = B.fb('kurven', true), gap = 80;
      const lw = mitK ? Math.min(box.h * 1.02, box.w * 0.4) : 0, rx = box.x + (mitK ? lw + gap : 0), rw = box.x + box.w - rx;
      const s1 = plan ? 1 : 0, s2 = plan ? 2 : 0, s3 = plan ? 3 : 0;
      /* ---------- links: Kano-Kurven */
      const kurve = { A: (x) => 1.05 * Math.exp(1.5 * (x - 1)), O: (x) => 0.88 * x, M: (x) => -1.05 * Math.exp(-1.5 * (x + 1)), I: () => 0, R: (x) => -0.6 * x };
      const L = mitK ? (() => {
        const top = box.y + sm * 1.6, bot = box.y + box.h - sm * 1.7, x0 = box.x + 8, x1 = box.x + lw - GS.textW(B.t('Begeisterung'), lab, 700, T) - 22;
        const xs = GS.lin(-1, 1, x0, x1), ys = GS.lin(-1.1, 1.1, bot, top);
        B.line({ id: 'ka:x', role: 'achse', x1: x0, y1: ys(0), x2: x1 + 8, y2: ys(0), stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, ef: 'einblenden' });
        B.line({ id: 'ka:y', role: 'achse', x1: xs(0), y1: bot, x2: xs(0), y2: top - 6, stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'ka:yt', role: 'achse', x: xs(0) + 12, y: box.y, text: B.t('zufrieden'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'ka:yu', role: 'achse', x: xs(0) + 12, y: bot - sm * 1.2, text: B.t('unzufrieden'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'ka:xl', role: 'achse', x: x0, y: bot + 8, text: B.t('nicht erfüllt'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'ka:xr', role: 'achse', x: x1 + 8, y: bot + 8, anchor: 'end', text: B.t('voll erfüllt'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
        const kats = ['M', 'O', 'A'].concat(M.some((x) => x.kat === 'R') ? ['R'] : []), ends = [];
        kats.forEach((k, j) => {
          const c = farbe(k), pts = kurvePts(kurve[k], -1, 1, xs, ys, 60);
          B.poly({ id: 'kk:' + k, pts, stroke: c, sw: 5, cap: 'round', st: s1, ord: j, ef: 'zeichnen', grp: k, tip: GS.tip(B.t(KANO[k].lang), [B.t(k === 'M' ? 'Fehlen verärgert, Erfüllung wird erwartet' : k === 'O' ? 'Je besser erfüllt, desto zufriedener' : k === 'A' ? 'Fehlen stört nicht, Erfüllung begeistert' : 'Erfüllung verärgert')]) });
          ends.push({ k, c, x: xs(1), y: ys(kurve[k](1)), h: lab * 1.3, j });
        });
        stapeln(ends, top, bot);
        ends.forEach((e) => B.text({ id: 'kk:' + e.k + ':t', x: e.x + 14, y: e.y, vAnchor: 'middle', text: B.t(KANO[e.k].n), size: lab, weight: 700, color: GS.textFarbe(e.c, T), st: s1, ord: e.j + 0.5, dl: 0.5, ef: 'einblenden', grp: e.k }));
        return { xs, ys };
      })() : null;
      /* ---------- rechts: Koeffizientenfeld */
      const tickW = GS.textW('0,75', sm, 400, T) + 22, fx0 = rx + tickW, fy0 = box.y + sm * 1.9, fy1 = box.y + box.h - sm * 3.4, fw = Math.min(rw - tickW - 10, (fy1 - fy0) * 1.6), fh = fy1 - fy0, fx1 = fx0 + fw;
      const cx = GS.lin(0, 1, fx0, fx1), cy = GS.lin(0, 1, fy0 + fh, fy0), st3 = s3;
      GS.achsTitel(B, B.t('Zufriedenheit bei Erfüllung (nach Berger)'), rx, box.y, { id: 'kf:yt', st: st3 });
      GS.achsTitel(B, B.t('Unzufriedenheit bei Fehlen (nach Berger)'), fx1, fy0 + fh + sm * 1.6, { id: 'kf:xt', anchor: 'end', st: st3 });
      const Q = [['A', 0, 0.5], ['O', 0.5, 0.5], ['I', 0, 0], ['M', 0.5, 0]];
      Q.forEach((q, i) => {
        const c = farbe(q[0]), x = cx(q[1]), y = cy(q[2] + 0.5), w = fw / 2, h = fh / 2;
        B.rect({ id: 'kq:' + q[0], x, y, w, h, fill: GS.mix(c, T.c.bg, T.dark ? 0.82 : 0.9), st: st3, ord: 0, dl: i * 0.06, ef: 'einblenden', dim: false, role: 'raster' });
        B.text({ id: 'kq:' + q[0] + ':t', x: q[1] ? x + w - 14 : x + 14, anchor: q[1] ? 'end' : 'start', y: q[2] ? y + 12 : y + h - lab * 1.4, text: B.t(KANO[q[0]].n), size: lab, weight: 700, color: GS.textFarbe(c, T), st: st3, ord: 0.5, dl: 0.2 + i * 0.06, ef: 'einblenden', dim: false });
      });
      [0, 0.25, 0.5, 0.75, 1].forEach((t, i) => {
        B.text({ id: 'kf:ty:' + i, role: 'achse', x: fx0 - 10, y: cy(t), anchor: 'end', vAnchor: 'middle', text: GS.fmt(t, 2).replace(/[.,]00$/, ''), size: sm, color: 'muted', st: st3, dim: false, ef: 'einblenden' });
        B.text({ id: 'kf:tx:' + i, role: 'achse', x: cx(t), y: fy0 + fh + 8, anchor: i === 4 ? 'end' : i === 0 ? 'start' : 'middle', text: GS.fmt(t, 2).replace(/[.,]00$/, ''), size: sm, color: 'muted', st: st3, dim: false, ef: 'einblenden' });
      });
      B.line({ id: 'kf:m1', role: 'achse', x1: cx(0.5), y1: fy0, x2: cx(0.5), y2: fy0 + fh, stroke: 'lineStrong', sw: 1.5, st: st3, dim: false, ef: 'einblenden' });
      B.line({ id: 'kf:m2', role: 'achse', x1: fx0, y1: cy(0.5), x2: fx1, y2: cy(0.5), stroke: 'lineStrong', sw: 1.5, st: st3, dim: false, ef: 'einblenden' });
      B.rect({ id: 'kf:r', role: 'achse', x: fx0, y: fy0, w: fw, h: fh, fill: null, stroke: 'achse', sw: 2, st: st3, dim: false, ef: 'einblenden' });
      /* ---------- Merkmale: erst auf der Kurve, dann im Feld */
      const proKat = {}; M.forEach((x) => { (proKat[x.kat] = proKat[x.kat] || []).push(x); });
      const kurvenPos = (x) => {
        const liste = proKat[x.kat].slice().sort((a, b) => a.cs - b.cs), j = liste.indexOf(x), n = liste.length;
        /* nicht bis ans Kurvenende, dort stehen die Namen der Kurven */
        const sp = x.kat === 'A' ? [0.1, 0.78] : x.kat === 'M' ? [-0.9, -0.3] : x.kat === 'O' ? [0.1, 0.72] : [0.3, 0.8];
        const u = n === 1 ? (sp[0] + sp[1]) / 2 : sp[0] + (sp[1] - sp[0]) * j / (n - 1), k = kurve[x.kat] ? x.kat : 'I';
        return [L.xs(u), L.ys(kurve[k](u))];
      };
      const hebeN = String(B.f('hebe', '')), hebe = hebeN ? D.hebeTreffer(B, hebeN, M.map((x) => x.nm)) : '';
      const zielIds = [], belegt = M.map((x) => ({ x: cx(x.ds) - 13, y: cy(x.cs) - 13, w: 26, h: 26 })), bereich = { x: fx0 + 4, y: fy0 + 4, w: fw - 8, h: fh - 8 };
      Q.forEach((q) => { const w = GS.textW(B.t(KANO[q[0]].n), lab, 700, T) + 28; belegt.push({ x: q[1] ? cx(1) - w : cx(0), y: q[2] ? fy0 : cy(0) - lab * 1.6, w, h: lab * 1.6 }); });
      M.forEach((x, i) => {
        const c = farbe(x.kat), ex = cx(x.ds), ey = cy(x.cs), zahlen = x.mitZahlen ? [B.t('Antworten: {n} ({d})', { n: x.summe, d: 'A ' + x.z.A + ', O ' + x.z.O + ', M ' + x.z.M + ', I ' + x.z.I + ', R ' + x.z.R + ', Q ' + x.z.Q })] : [B.t('Kategorie direkt angegeben, Lage typisch')];
        const tip = GS.tip(x.nm, [B.t(KANO[x.kat].lang), B.t('Zufriedenheit bei Erfüllung: +{v}', { v: zwei(x.cs) }), B.t('Unzufriedenheit bei Fehlen: {v}', { v: zwei(-x.ds) })].concat(zahlen));
        const start = mitK && plan ? kurvenPos(x) : [ex, ey], bind = D.cellBind(x.r, B, x.mitZahlen ? ({ A: 'a', O: 'o', M: 'm', I: 'i', R: 'r', Q: 'q' })[x.kat] : 'kategorie');
        B.circle({ id: 'km:' + i, cx: start[0], cy: start[1], r: 12, fill: c, stroke: T.c.bg, sw: 3, st: mitK && plan ? s2 : s3, ord: i, dl: 0, ef: 'wachsen', wvon: 0, grp: x.kat, kat: x.nm, tip, bind,
          zv: mitK && plan ? { [s3]: { cx: ex, cy: ey } } : undefined, zvdl: 0.3 + i * 0.05 });
        const tw = GS.textW(x.nm, sm, 700, T) + 6, th = sm * 1.3, kand = S.umMarke(ex, ey, 12, tw, th, ['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu']);
        /* Beschriftung bevorzugt im eigenen Quadranten, sonst irgendwo frei im Feld */
        const qx0 = x.ds >= 0.5 ? cx(0.5) : fx0, qy0 = x.cs >= 0.5 ? fy0 : cy(0.5), quad = { x: qx0 + 4, y: qy0 + 4, w: fw / 2 - 8, h: fh / 2 - 8 };
        const drin = (b, r) => b.x >= r.x && b.y >= r.y && b.x + b.w <= r.x + r.w && b.y + b.h <= r.y + r.h;
        const kpos = kand.find((b) => drin(b, quad) && S.frei(belegt, b)) || kand.find((b) => drin(b, bereich) && S.frei(belegt, b)) || kand.find((b) => drin(b, bereich)) || kand[0]; belegt.push(kpos);
        B.text({ id: 'km:' + i + ':t', x: kpos.x + 3, y: kpos.y, text: x.nm, size: sm, weight: 700, color: GS.textFarbe(c, T), st: s3, ord: i, dl: 0.9 + i * 0.05, ef: 'einblenden', grp: x.kat, kat: x.nm, tip, bind: D.cellBind(x.r, B, 'merkmal') });
        if ((hebe && x.nm === hebe) || (!hebe && (x === basisM[0] || x === begM[0]))) zielIds.push('km:' + i);
      });
      if (plan && zielIds.length) B.hebe(sK, zielIds.concat(zielIds.map((d) => d + ':t'), ['kern']));
      if (M.some((x) => x.kat === 'Q')) B.warnung('Mindestens ein Merkmal hat überwiegend fragliche Antworten: Frage prüfen.');
    }
  });

  /* ================================================================ Gewinnschwelle */
  GS.modul({
    key: 'gewinnschwelle', gruppe: 'entscheidung', name: 'Gewinnschwelle (Break-even)', symbol: 'geld',
    kurz: 'Kosten- und Erlösgerade über der Menge: Fixkosten als Fläche, Schnittpunkt als Gewinnschwelle, Verlust- und Gewinnzone, Deckungsbeitrag je Stück und Sicherheitsabstand der geplanten Menge. Fixe und variable Kosten kommen aus der Kostentabelle, optional ein Szenario mit anderem Preis.',
    daten: { spalten: [{ k: 'position', label: 'Kostenposition', typ: 'text' }, { k: 'art', label: 'Art (fix oder variabel)', typ: 'text' }, { k: 'betrag', label: 'Betrag (fix gesamt, variabel je Stück)', typ: 'zahl' }] },
    felder: [
      { k: 'preis', typ: 'zahl', label: 'Preis je Stück', std: 49 }, { k: 'menge', typ: 'zahl', label: 'Geplante Menge', std: 30000 },
      { k: 'preis2', typ: 'zahl', label: 'Szenario: anderer Preis', std: '', hilfe: 'leer = kein Szenario' },
      { k: 'fix', typ: 'zahl', label: 'Fixkosten (ohne Tabelle)', std: '', hilfe: 'nur wenn die Tabelle leer ist' }, { k: 'var', typ: 'zahl', label: 'Variable Kosten je Stück (ohne Tabelle)', std: '' },
      { k: 'stueck', typ: 'text', label: 'Mengeneinheit', std: 'Stück' }, { k: 'waehrung', typ: 'text', label: 'Währung', std: 'Euro' }
    ],
    plaene: [['std', 'Fixkosten, Kosten, Erlöse, Schwelle, Planmenge, Szenario'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ab rund 21.400 verkauften Thermostaten verdient das Produkt Geld', untertitel: 'Kosten und Erlöse im ersten Verkaufsjahr nach Absatzmenge', quelle: 'Produktkalkulation, Beispieldaten',
      felder: { preis: 49, menge: 30000, preis2: 44, stueck: 'Stück', waehrung: 'Euro' },
      daten: { spalten: [{ k: 'position', label: 'Kostenposition', typ: 'text' }, { k: 'art', label: 'Art', typ: 'text' }, { k: 'betrag', label: 'Betrag in Euro', typ: 'zahl' }],
        zeilen: [['Entwicklung und Zulassung', 'fix', 180000], ['Werkzeuge', 'fix', 60000], ['Marketing zum Start', 'fix', 90000], ['Vertrieb', 'fix', 120000],
          ['Material', 'variabel', 14.5], ['Fertigung', 'variabel', 6.2], ['Verpackung und Versand', 'variabel', 2.8], ['Gebühren im Handel', 'variabel', 4.5]] }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', wae = B.f('waehrung', B.t('Euro')), stk = B.f('stueck', B.t('Stück'));
      const alle = B.zeilen(), rows = alle.filter((r) => !fehlt(r.betrag)); lueckig(B, alle, 'betrag');
      const istFix = (r) => !/^v/i.test(String(r.art || 'fix').trim());
      const fixR = rows.filter(istFix), varR = rows.filter((r) => !istFix(r));
      let Fk = rows.length ? GS.sum(fixR.map((r) => GS.num(r.betrag))) : B.fn('fix', 0), v = rows.length ? GS.sum(varR.map((r) => GS.num(r.betrag))) : B.fn('var', 0);
      if (Fk < 0) { B.warnung('Die Fixkosten sind in Summe negativ und werden als 0 gerechnet.'); Fk = 0; }
      if (v < 0) { B.warnung('Die variablen Kosten je Stück sind in Summe negativ und werden als 0 gerechnet.'); v = 0; }
      const p = B.fn('preis', 0), q = Math.max(0, B.fn('menge', 0)), p2 = B.fn('preis2', 0), db = p - v;
      if (!(p > 0)) return B.warnung('Preis je Stück fehlt.');
      if (db <= 0) B.warnung('Der Preis deckt die variablen Kosten nicht: Es gibt keine Gewinnschwelle.');
      const be = db > 0 ? Fk / db : null, db2 = p2 > 0 ? p2 - v : null, be2 = db2 > 0 ? Fk / db2 : null, sicher = be != null && q > 0 ? (q - be) / q : null, gewinn = db * q - Fk;
      const stR = (k) => (plan ? Math.max(1, k - 1) : 0), mitSz = p2 > 0 && Math.abs(p2 - p) > 1e-9;
      if (plan) ['Kosten: fix und je Stück', 'Erlöse', 'Gewinnschwelle', 'Geplante Menge'].map((t) => B.t(t)).concat(mitSz ? [B.t('Szenario: Preis {p}', { p: geld(p2, wae) })] : []).forEach((t, i) => B.schritt(i + 1, t));
      /* Kennzahlen als Leiste oben */
      const box = B.box, kh = B.fs('zahl') * 1.2 + lab * 1.25 + sm * 2.6 + 18, kg = 40, kw = (box.w - 3 * kg) / 4;
      const mg = (x) => GS.fmt(x, 0) + ' ' + stk;
      const K4 = [
        { id: 'k1', st: stR(4), text: be != null ? GS.fmt(Math.round(be), 0) : B.t('keine'), zahl: be != null ? { wert: Math.round(be), dec: 0 } : null, zeile: B.t('Gewinnschwelle in {s}', { s: stk }), satz: be != null ? (Fk > 0 ? B.t('Ab hier decken Erlöse von {v} alle Kosten.', { v: geld(p * be, wae) }) : B.t('Ohne Fixkosten trägt jedes Stück zum Gewinn bei.')) : B.t('Der Preis deckt die variablen Kosten nicht.'), farbe: 'title' },
        { id: 'k2', st: stR(4), text: geld(db, wae), zeile: B.t('Deckungsbeitrag je {s}', { s: stk }), satz: B.t('Preis {p} minus variable Kosten {v}.', { p: geld(p, wae), v: geld(v, wae) }), farbe: 'title' },
        { id: 'k3', st: stR(5), text: sicher != null ? pz(sicher, 0) : B.t('offen'), zahl: sicher != null ? { wert: sicher * 100, dec: 0, suffix: GS.einheitSuffix('%') } : null, zeile: B.t('Sicherheitsabstand'), satz: sicher != null ? (sicher >= 0 ? B.t('So weit darf der Absatz unter den Plan fallen.') : B.t('Der Plan liegt unter der Gewinnschwelle.')) : B.t('Keine Planmenge angegeben.'), farbe: sicher != null && sicher < 0 ? 'negText' : 'title' },
        q > 0 ? { id: 'k4', st: stR(5), text: (gewinn >= 0 ? '+' : '') + geld(gewinn, wae), zeile: B.t(gewinn >= 0 ? 'Gewinn bei Plan' : 'Verlust bei Plan'), satz: B.t('bei {m} und {p} je {s}.', { m: mg(q), p: geld(p, wae), s: stk }), farbe: gewinn >= 0 ? 'posText' : 'negText' }
          : { id: 'k4', st: stR(5), text: B.t('offen'), zeile: B.t('Gewinn bei Plan'), satz: B.t('Keine Planmenge angegeben.'), farbe: 'title' }
      ];
      K4.forEach((k, i) => zahlBlock(B, Object.assign({ x: box.x + i * (kw + kg), y: box.y, w: kw, ord: i, size: B.fs('zahl') }, k)));
      const cb = { x: box.x, y: box.y + kh + 20, w: box.w, h: box.h - kh - 20 };
      /* Achsen */
      const xMax = Math.max(q || 0, be || 0, be2 || 0, 1) * 1.3, [, xh] = GS.nice(0, xMax, 6), yMax = Math.max(p * xh, Fk + v * xh, p2 > 0 ? p2 * xh : 0), sk = geldSkala(yMax);
      const [, yh] = GS.nice(0, yMax / sk.f, 5), endW = Math.max(GS.textW(B.t('Gesamtkosten'), lab, 700, T), GS.textW(B.t('Erlöse'), lab, 700, T), mitSz ? Math.max(GS.textW(B.t('Bei {p}:', { p: geld(p2, wae) }), sm, 700, T), GS.textW(B.t('Schwelle {m}', { m: GS.fmt(Math.round(be2 || 0), 0) + ' ' + stk }), sm, 700, T)) : 0) + 24;
      const geldEin = sk.ein ? B.t(sk.ein === 'Mio.' ? 'Mio. {w}' : 'Tsd. {w}', { w: wae }) : wae;
      const Z = rahmen(B, cb, 0, xh, 0, yh, { yTitel: B.t('Kosten und Erlöse in {e}', { e: geldEin }), xTitel: B.t('Menge in {s}', { s: stk }), rechts: endW });
      const X = Z.xsk, Yv = (e) => Z.ysk(e / sk.f), kos = (x) => Fk + v * x, erl = (x) => p * x;
      /* Fixkosten als Fläche */
      const fF = T.dark ? T.c.flaeche : T.c.context;
      B.rect({ id: 'fix', x: X(0), y: Yv(Fk), w: X(xh) - X(0), h: Z.bot - Yv(Fk), fill: fF, st: stR(1), ord: 0, ef: 'wachsen', ori: 'unten', role: 'raster', tip: GS.tip(B.t('Fixkosten {v}', { v: geld(Fk, wae) }), fixR.map((r) => r.position + ': ' + geld(GS.num(r.betrag), wae))) });
      const fixT = B.t('Fixkosten {v}', { v: geld(Fk, wae) }), fixW = GS.textW(fixT, lab, 700, T);
      B.text({ id: 'fix:t', x: X(xh) - 16 - fixW, y: Z.bot - lab * 1.6, text: fixT, size: lab, weight: 700, color: GS.auf(fF, T), st: stR(1), ord: 1, dl: 0.4, ef: 'einblenden', bind: fixR.length ? D.cellBind(fixR[0], B, 'betrag') : undefined });
      /* Verlust- und Gewinnzone zwischen den Geraden, durchscheinend über den Fixkosten */
      if (be != null && be < xh) {
        const zo = T.dark ? 0.3 : 0.2;
        B.path({ id: 'zone:v', segs: GS.P.fromPts([[X(0), Yv(kos(0))], [X(be), Yv(erl(be))], [X(0), Yv(0)]], true), fill: T.c.neg, fillOp: zo, st: stR(4), ord: 2, dl: 0.2, ef: 'einblenden', tip: GS.tip(B.t('Verlustzone'), [B.t('unter {m}', { m: mg(Math.round(be)) })]) });
        B.path({ id: 'zone:g', segs: GS.P.fromPts([[X(be), Yv(erl(be))], [X(xh), Yv(erl(xh))], [X(xh), Yv(kos(xh))]], true), fill: T.c.pos, fillOp: zo, st: stR(4), ord: 2, dl: 0.3, ef: 'einblenden', tip: GS.tip(B.t('Gewinnzone'), [B.t('ab {m}', { m: mg(Math.round(be)) })]) });
        const vx = (X(0) * 2 + X(be)) / 3, vy = (Yv(kos(0)) + Yv(erl(be)) + Yv(0)) / 3, gx = (X(be) + 2 * X(xh)) / 3, gy = (Yv(erl(be)) + Yv(erl(xh)) + Yv(kos(xh))) / 3;
        if (X(be) - X(0) > 220) B.text({ id: 'zone:vt', x: vx, y: vy, anchor: 'middle', vAnchor: 'middle', text: B.t('Verlustzone'), size: lab, weight: 700, color: 'negText', st: stR(4), ord: 3, dl: 0.4, ef: 'einblenden' });
        /* die Gewinnzone verliert ihr Wort, sobald der Gewinn bei Plan beschriftet ist */
        if (X(xh) - X(be) > 260 && (plan || !(q > 0 && q <= xh))) B.text({ id: 'zone:gt', x: gx, y: gy, anchor: 'middle', vAnchor: 'middle', text: B.t('Gewinnzone'), size: lab, weight: 700, color: 'posText', st: stR(4), ord: 3, dl: 0.5, ef: 'einblenden', aus: q > 0 && q <= xh ? stR(5) : undefined });
      }
      /* Geraden */
      const kc = T.c.text, ec = T.c.primary;
      B.line({ id: 'kosten', x1: X(0), y1: Yv(kos(0)), x2: X(xh), y2: Yv(kos(xh)), stroke: kc, sw: 5, cap: 'round', st: stR(2), ord: 2, ef: 'zeichnen', tip: GS.tip(B.t('Gesamtkosten'), [B.t('Fixkosten {v}', { v: geld(Fk, wae) }), B.t('plus {v} je {s}', { v: geld(v, wae), s: stk })].concat(varR.map((r) => r.position + ': ' + geld(GS.num(r.betrag), wae)))), bind: varR.length ? D.cellBind(varR[0], B, 'betrag') : undefined });
      B.line({ id: 'erloese', x1: X(0), y1: Yv(0), x2: X(xh), y2: Yv(erl(xh)), stroke: ec, sw: 6, cap: 'round', st: stR(3), ord: 0, ef: 'zeichnen', tip: GS.tip(B.t('Erlöse'), [B.t('{v} je {s}', { v: geld(p, wae), s: stk })]) });
      const ends = [{ id: 'kosten:t', t: B.t('Gesamtkosten'), c: GS.textFarbe(kc, T), y: Yv(kos(xh)), h: lab * 1.3, st: stR(2) }, { id: 'erloese:t', t: B.t('Erlöse'), c: GS.textFarbe(ec, T), y: Yv(erl(xh)), h: lab * 1.3, st: stR(3) }];
      const szT = mitSz ? B.t('Bei {p}:', { p: geld(p2, wae) }) + '\n' + (be2 != null ? B.t('Schwelle {m}', { m: mg(Math.round(be2)) }) : B.t('keine Schwelle')) : '';
      if (mitSz) ends.push({ id: 'sz:t', t: szT, c: GS.textFarbe(ec, T), y: Yv(p2 * xh), h: sm * 2.5, st: stR(6), s: sm });
      stapeln(ends, Z.top, Z.bot);
      ends.forEach((e) => B.text({ id: e.id, x: Z.x1 + 12, y: e.y, vAnchor: 'middle', text: e.t, size: e.s || lab, weight: 700, color: e.c, st: e.st, ord: 3, dl: 0.7, ef: 'einblenden', maxLines: 2 }));
      /* Gewinnschwelle */
      if (be != null && be < xh) {
        const bx = X(be), by = Yv(erl(be)), base = { st: stR(4), dim: false };
        B.line(Object.assign({ id: 'be:v', x1: bx, y1: by + 14, x2: bx, y2: Z.bot, stroke: T.c.text, sw: 2, dash: 'fein', ord: 1, ef: 'zeichnen', role: 'referenz' }, base));
        B.circle(Object.assign({ id: 'be:p', cx: bx, cy: by, r: 12, fill: T.c.bg, stroke: T.c.text, sw: 4, ord: 0, ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('Gewinnschwelle'), [mg(Math.round(be)), B.t('Umsatz {v}', { v: geld(erl(be), wae) })]) }, base));
        const bt = B.t('Gewinnschwelle {m}', { m: mg(Math.round(be)) }), bw = GS.textW(bt, lab, 700, T);
        B.text(Object.assign({ id: 'be:t', x: bx - 22 - bw < Z.x0 ? bx + 22 : bx - 22, anchor: bx - 22 - bw < Z.x0 ? 'start' : 'end', y: by - lab * 1.5, text: bt, size: lab, weight: 700, color: 'text', fill: T.c.bg, ord: 1, dl: 0.2, ef: 'einblenden' }, base));
      }
      /* Planmenge mit Sicherheitsabstand und Gewinn */
      if (q > 0 && q <= xh) {
        const qx = X(q), base = { st: stR(5), dim: false }, yE = Yv(erl(q)), yK = Yv(kos(q));
        const pt = B.t('Plan {m}', { m: mg(q) }), ptw = GS.textW(pt, lab, 700, T);
        B.line(Object.assign({ id: 'plan:v', x1: qx, y1: Z.bot, x2: qx, y2: Z.top + lab * 1.3 + 6, stroke: T.c.accent, sw: 3.5, ord: 0, ef: 'zeichnen', role: 'referenz' }, base));
        B.text(Object.assign({ id: 'plan:t', x: GS.clamp(qx - ptw / 2, Z.x0, Z.x1 - ptw), y: Z.top - 2, text: pt, size: lab, weight: 700, color: GS.textFarbe(T.c.accent, T), ord: 0.5, dl: 0.3, ef: 'einblenden', bind: 'felder.menge' }, base));
        if (Math.abs(yE - yK) > 30) {
          B.line(Object.assign({ id: 'plan:g', x1: qx - 10, y1: yE, x2: qx - 10, y2: yK, stroke: gewinn >= 0 ? T.c.pos : T.c.neg, sw: 6, ord: 1, ef: 'wachsen', ori: 'unten' }, base));
          /* links über der Erlösgeraden ist frei, weil sie nach links fällt */
          const gt = B.t(gewinn >= 0 ? 'Gewinn {v}' : 'Verlust {v}', { v: geld(Math.abs(gewinn), wae) });
          B.text(Object.assign({ id: 'plan:gt', x: qx - 22, anchor: 'end', y: Math.min(yE, yK) - sm * 1.3 - 10, text: gt, size: sm, weight: 700, color: gewinn >= 0 ? 'posText' : 'negText', ord: 1.5, dl: 0.3, ef: 'einblenden' }, base));
        }
        if (be != null && be < q && qx - X(be) > 60) {
          const ay = Z.bot - lab * 3.2, ab = B.t('Sicherheitsabstand {p}', { p: pz(sicher, 0) }), aw = GS.textW(ab, sm, 700, T);
          B.poly(Object.assign({ id: 'plan:ab', pts: [[qx - 4, ay], [X(be) + 6, ay]], stroke: T.c.text, sw: 2.5, arrow: 'end', ord: 2, ef: 'zeichnen' }, base));
          if (aw + 16 < qx - X(be)) B.text(Object.assign({ id: 'plan:abt', x: (qx + X(be)) / 2, y: ay - sm * 1.45, anchor: 'middle', text: ab, size: sm, weight: 700, color: 'text', fill: T.c.bg, ord: 2.5, dl: 0.3, ef: 'einblenden' }, base));
        }
      }
      /* Szenario mit anderem Preis */
      if (mitSz) {
        const base = { st: stR(6), dim: false };
        B.line(Object.assign({ id: 'sz', x1: X(0), y1: Yv(0), x2: X(xh), y2: Yv(p2 * xh), stroke: ec, sw: 3.5, dash: true, ord: 0, ef: 'aufdecken', ori: 'links', tip: GS.tip(B.t('Szenario'), [B.t('{v} je {s}', { v: geld(p2, wae), s: stk }), be2 != null ? B.t('Gewinnschwelle {m}', { m: mg(Math.round(be2)) }) : B.t('keine Gewinnschwelle')]), bind: 'felder.preis2' }, base));
        if (be2 != null && be2 < xh) {
          const sx = X(be2), sy = Yv(p2 * be2);
          B.circle(Object.assign({ id: 'sz:p', cx: sx, cy: sy, r: 10, fill: T.c.bg, stroke: ec, sw: 4, ord: 1, ef: 'wachsen', wvon: 0, dl: 0.5 }, base));
        }
      }
    }
  });

  /* ================================================================ Sensitivitätsspinne */
  const SENS_X = [['m20', -20], ['m10', -10], ['basis', 0], ['p10', 10], ['p20', 20]];
  GS.modul({
    key: 'sensitivitaet', gruppe: 'entscheidung', name: 'Einfluss der Annahmen (Sensitivitätsspinne)', symbol: 'abwaegung',
    kurz: 'Je Treiber eine Linie durch den Basisfall: Ergebnis, wenn die Annahme um 20 und 10 % sinkt oder steigt. Berechnet die Elastizität im Basispunkt, ordnet die Treiber nach Hebel und hebt den stärksten hervor. Anders als der Tornado zeigt die Spinne Richtung, Krümmung und Asymmetrie über den ganzen Bereich.',
    daten: { spalten: [{ k: 'treiber', label: 'Treiber (Annahme)', typ: 'text' }, { k: 'm20', label: 'Ergebnis bei −20 %', typ: 'zahl' }, { k: 'm10', label: 'Ergebnis bei −10 %', typ: 'zahl' }, { k: 'basis', label: 'Ergebnis im Basisfall', typ: 'zahl' }, { k: 'p10', label: 'Ergebnis bei +10 %', typ: 'zahl' }, { k: 'p20', label: 'Ergebnis bei +20 %', typ: 'zahl' }] },
    felder: [{ k: 'ergebnis', typ: 'text', label: 'Name der Ergebnisgröße', std: 'Ergebnis' }, F.einheit, F.dec, { k: 'hebe', typ: 'text', label: 'Treiber hervorheben', std: '', hilfe: 'leer = stärkster Hebel' },
      { k: 'achse', typ: 'auswahl', label: 'Senkrechte Achse', std: 'absolut', opt: [['absolut', 'Ergebnis'], ['relativ', 'Veränderung des Ergebnisses in %']] }],
    plaene: [['std', 'Basisfall, Linien, Rangfolge, stärkster Hebel'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Preis bewegt den Barwert am stärksten, die Anlaufkosten kaum', untertitel: 'Barwert des Projekts in Mio. Euro, wenn sich je eine Annahme ändert', quelle: 'Investitionsrechnung, Beispieldaten',
      felder: { ergebnis: 'Barwert', einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'treiber', label: 'Treiber', typ: 'text' }, { k: 'm20', label: '−20 %', typ: 'zahl' }, { k: 'm10', label: '−10 %', typ: 'zahl' }, { k: 'basis', label: 'Basisfall', typ: 'zahl' }, { k: 'p10', label: '+10 %', typ: 'zahl' }, { k: 'p20', label: '+20 %', typ: 'zahl' }],
        zeilen: [['Absatzpreis', 4.9, 8.7, 12.4, 16.0, 19.5], ['Materialkosten', 17.0, 14.7, 12.4, 10.1, 7.8], ['Absatzmenge', 8.3, 10.4, 12.4, 14.3, 16.1], ['Personalkosten', 14.6, 13.5, 12.4, 11.3, 10.2], ['Zinssatz', 13.9, 13.1, 12.4, 11.7, 11.1], ['Anlaufkosten', 13.0, 12.7, 12.4, 12.1, 11.8]] }
    },
    build(g, B) {
      const T = B.T, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', ein = D.einheit(B), erg = B.f('ergebnis', B.t('Ergebnis')), rel = B.f('achse', 'absolut') === 'relativ';
      const alle = B.zeilen().filter((r) => !leer(r.treiber)), rows = alle.filter((r) => !fehlt(r.basis));
      B.luecke(alle.length - rows.length + GS.sum(rows.map((r) => SENS_X.filter((s) => fehlt(r[s[0]])).length))); if (!rows.length) return B.warnung('Keine Treiber mit Ergebnis im Basisfall.');
      const basen = rows.map((r) => GS.num(r.basis)), y0 = GS.sum(basen) / basen.length;
      if (GS.max(basen) - GS.min(basen) > Math.abs(y0) * 0.005 + 1e-9) B.warnung('Die Basiswerte der Treiber weichen voneinander ab; verwendet wird ihr Mittel.');
      const null0 = Math.abs(y0) < 1e-12;
      if (null0) B.warnung('Der Basisfall ist null: Elastizitäten und Prozentänderungen sind nicht definiert.');
      /* Veränderung gegenüber dem Basisfall in % des Betrags, damit die Richtung auch bei negativem Basisfall stimmt */
      const relP = (y) => (null0 ? 0 : (y - y0) / Math.abs(y0) * 100);
      const R = rows.map((r, i) => {
        const P = SENS_X.filter((s) => !fehlt(r[s[0]])).map((s) => ({ x: s[1], y: s[0] === 'basis' ? y0 : GS.num(r[s[0]]), k: s[0] }));
        const at = (x) => { const p = P.find((q) => q.x === x); return p ? p.y : null; };
        /* Mittendifferenz über die engsten vorhandenen Punkte; fehlt eine Seite, einseitig gegen den Basisfall */
        const lo = at(-10) != null ? -10 : at(-20) != null ? -20 : 0, hi = at(10) != null ? 10 : at(20) != null ? 20 : 0, ylo = lo ? at(lo) : y0, yhi = hi ? at(hi) : y0;
        const el = !null0 && hi > lo ? ((yhi - ylo) / Math.abs(y0)) / ((hi - lo) / 100) : 0;
        const dmax = GS.max(P.map((q) => Math.abs(q.y - y0)));
        return { r, i, nm: String(r.treiber), P, el, at, dmax, hebel: null0 ? dmax : Math.abs(el) };
      });
      const rang = R.slice().sort((a, b) => b.hebel - a.hebel), top = rang[0], hebeN = String(B.f('hebe', '')), hebe = hebeN ? D.hebeTreffer(B, hebeN, R.map((x) => x.nm)) : '', H = hebe ? R.find((x) => x.nm === hebe) : top;
      const relA = rel && !null0, alleY = [].concat(...R.map((x) => x.P.map((p) => p.y))), dec = D.dec(B, alleY), wert = (y) => (relA ? relP(y) : y);
      if (rel && null0) B.warnung('Bei einem Basisfall von null zeigt die senkrechte Achse das Ergebnis statt der Veränderung in %.');
      /* Kernsatz aus der Auswertung: bevorzugt +10 %, sonst +20 %, sonst die Minusseite */
      const wahl = [10, 20, -10, -20].find((x) => H.at(x) != null);
      let satz;
      if (top.hebel < 1e-9 && wahl != null && Math.abs(H.at(wahl) - y0) < 1e-9) satz = B.t('Keine der Annahmen verändert das Ergebnis ({e}) im geprüften Bereich.', { e: erg });
      else if (wahl == null) satz = B.t('Für {n} liegen nur der Basisfall und keine Abweichungen vor.', { n: H.nm });
      else {
        const yv = H.at(wahl), dy = yv - y0, auf = dy >= 0;
        const wirk = wahl > 0 ? (auf ? 'Steigt diese Annahme um {w}, steigt das Ergebnis ({e}) von {a} auf {b}' : 'Steigt diese Annahme um {w}, sinkt das Ergebnis ({e}) von {a} auf {b}') : (auf ? 'Sinkt diese Annahme um {w}, steigt das Ergebnis ({e}) von {a} auf {b}' : 'Sinkt diese Annahme um {w}, sinkt das Ergebnis ({e}) von {a} auf {b}');
        satz = B.t(H !== top ? 'Hervorgehoben: {n}.' : null0 ? 'Größte Wirkung: {n}.' : 'Stärkster Hebel: {n}.', { n: H.nm }) + ' ' + B.t(wirk, { w: GS.mitEinheit(String(Math.abs(wahl)), '%'), e: erg, a: fz(y0, dec, ''), b: fz(yv, dec, ein) })
          + (null0 ? '.' : ' (' + (auf ? '+' : '−') + pz(Math.abs(dy) / Math.abs(y0), 0) + ').');
      }
      const sK = plan ? 4 : 0; kernsatz(B, satz, sK, 0);
      if (plan) { B.schritt(1, B.t('Basisfall')); B.schritt(2, B.t('Wirkung jeder Annahme')); B.schritt(3, B.t('Rangfolge der Hebel')); B.schritt(4, B.t('Stärkster Hebel')); }
      const s1 = plan ? 1 : 0, s2 = plan ? 2 : 0, s3 = plan ? 3 : 0;
      /* Aufteilung: Spinne links, Rangfolge rechts */
      const box = B.box, pw = GS.clamp(box.w * 0.3, 380, 560), gap = 72, endW = GS.max(R.map((x) => GS.textW(x.nm, sm, 700, T))) + 26;
      const W = alleY.map(wert), [yl, yh] = GS.nice(Math.min(GS.min(W), relA ? 0 : GS.min(W)), GS.max(W), 5);
      const fy = relA ? (v) => GS.mitEinheit(GS.fmtS(v, 0), '%') : (v) => GS.fmt(v, GS.decFor(GS.ticks(yl, yh, 5)));
      const Z = rahmen(B, { x: box.x, y: box.y, w: box.w - pw - gap, h: box.h }, -20, 20, yl, yh, { yTitel: relA ? B.t('Veränderung {e} in %', { e: erg }) : (ein ? B.t('{e} in {u}', { e: erg, u: ein }) : erg), xTitel: B.t('Änderung der Annahme in %'), fx: (v) => GS.mitEinheit((v > 0 ? '+' : '') + GS.fmt(v, 0), '%'), xn: 4, rechts: endW, fy });
      const bx = Z.xsk(0), by = Z.ysk(wert(y0));
      /* Basisfall */
      B.line({ id: 'b:v', x1: bx, y1: Z.top, x2: bx, y2: Z.bot, stroke: 'lineStrong', sw: 1.5, dash: 'fein', st: s1, ord: 0, ef: 'aufdecken', ori: 'oben', role: 'referenz', dim: false });
      B.line({ id: 'b:h', x1: Z.x0, y1: by, x2: Z.x1, y2: by, stroke: 'lineStrong', sw: 1.5, dash: 'fein', st: s1, ord: 0, ef: 'aufdecken', ori: 'links', role: 'referenz', dim: false });
      const bt = B.t('Basisfall {v}', { v: fz(y0, dec, ein) });
      /* unten an der senkrechten Basislinie ist Platz: die Linien laufen durch den Basispunkt in der Mitte */
      B.text({ id: 'b:t', x: bx + 12, y: Z.bot - lab * 1.5, text: bt, size: lab, weight: 700, color: 'text', fill: T.c.bg, st: s1, ord: 1, dl: 0.3, ef: 'einblenden', dim: false, maxW: Z.x1 - bx - 20 });
      /* Linien je Treiber: erst flach im Basispunkt, dann aufgefächert */
      const ends = [];
      rang.slice().reverse().forEach((x) => {
        /* der stärkste Hebel färbt sich erst im letzten Schritt ein (Varianten mit Hex-Farben) */
        const k = rang.indexOf(x), stark = x === H, grau = T.dark ? T.c.lineStrong : T.grau.g400, c = stark && !plan ? T.c.primary : grau, sw = stark && !plan ? 6 : 3.5;
        const pts = x.P.map((p) => [Z.xsk(p.x), Z.ysk(wert(p.y))]), flach = x.P.map((p) => [Z.xsk(p.x), by]), mz = plan, sK4 = stark && plan ? { [sK]: { stroke: T.c.primary, sw: 6 } } : {};
        /* alle Linien erscheinen flach im Basispunkt, dann fächern sie sich auf, der stärkste Hebel zuletzt */
        const base = { st: s2, ord: 0, grp: x.nm, kat: x.nm }, zd = 0.5 + (rang.length - 1 - k) * 0.14;
        const tip = GS.tip(x.nm, [B.t('Elastizität im Basisfall: {v}', { v: GS.fmtS(x.el, 2) })].concat(x.P.filter((p) => p.x).map((p) => GS.mitEinheit((p.x > 0 ? '+' : '−') + Math.abs(p.x), '%') + ': ' + fz(p.y, dec, ein) + (null0 ? '' : ' (' + GS.mitEinheit(GS.fmtS(relP(p.y), 0), '%') + ')'))));
        B.poly(Object.assign({ id: 'l:' + x.i, pts: mz ? flach : pts, stroke: c, sw, cap: 'round', ef: 'einblenden', tip, zv: mz ? Object.assign({ [s2]: { pts } }, sK4) : undefined, zvdl: zd }, base));
        x.P.forEach((p, j) => { if (!p.x) return; const q = [Z.xsk(p.x), Z.ysk(wert(p.y))];
          B.circle(Object.assign({ id: 'l:' + x.i + ':' + j, cx: q[0], cy: mz ? by : q[1], r: stark && !plan ? 8 : 6, fill: c, stroke: T.c.bg, sw: 2, ef: 'einblenden', tip, bind: D.cellBind(x.r, B, p.k), zv: mz ? Object.assign({ [s2]: { cy: q[1] } }, stark ? { [sK]: { fill: T.c.primary, r: 8 } } : {}) : undefined, zvdl: zd }, base)); });
        const last = x.P[x.P.length - 1];
        ends.push({ x, c: T.c.primary, st: s2, y: Z.ysk(wert(last.y)), h: sm * 1.3, lx: Z.xsk(last.x), stark });
      });
      stapeln(ends, Z.top, Z.bot);
      ends.forEach((e) => B.text({ id: 'l:' + e.x.i + ':t', x: e.lx + 14, y: e.y, vAnchor: 'middle', text: e.x.nm, size: sm, weight: 700, color: e.stark && !plan ? GS.textFarbe(e.c, T) : 'muted', zv: e.stark && plan ? { [sK]: { color: GS.textFarbe(e.c, T) } } : undefined, st: e.st, ord: 1, dl: 0.5 + rang.length * 0.14 + 0.6, ef: 'einblenden', grp: e.x.nm, kat: e.x.nm, maxLines: 1, bind: D.cellBind(e.x.r, B, 'treiber') }));
      B.circle({ id: 'b:p', cx: bx, cy: by, r: 12, fill: T.c.text, stroke: T.c.bg, sw: 3, st: s1, ord: 0, ef: 'wachsen', wvon: 0, dim: false, tip: GS.tip(B.t('Basisfall'), [fz(y0, dec, ein)]) });
      /* Rangfolge rechts */
      const px = box.x + box.w - pw;
      B.text({ id: 'r:k', x: px, y: box.y, w: pw, text: null0 ? B.t('Größte Abweichung vom Basisfall') : B.t('Elastizität im Basisfall'), size: lab, weight: 700, color: 'text', st: s3, ord: 0, ef: 'einblenden', dim: false, maxLines: 1 });
      const ek = B.text({ id: 'r:e', x: px, y: box.y + lab * 1.35, w: pw, text: null0 ? B.t('{e}, weil Prozente bei einem Basisfall von 0 nicht definiert sind', { e: ein ? B.t('{e} in {u}', { e: erg, u: ein }) : erg }) : B.t('Änderung des Ergebnisses ({e}) in % je 1 % Änderung der Annahme', { e: erg }), size: sm, color: 'muted', st: s3, ord: 0, ef: 'einblenden', dim: false, maxLines: 2 });
      const ry = ek.y + ek.h + 22, rh = GS.clamp((box.y + box.h - ry) / rang.length, sm * 2.6, lab * 3.4), nrW = GS.textW('9', lab, 700, T) + 18, wTxt = (x) => (null0 ? fz(x.dmax, dec, '') : GS.fmtS(x.el, 1)), vW = GS.max(rang.map((x) => GS.textW(wTxt(x), sm, 700, T))) + 12;
      const barMax = pw - nrW - vW - 8, emax = top.hebel || 1;
      rang.forEach((x, k) => {
        const y = ry + k * rh, stark = x === H, grau = T.dark ? T.c.lineStrong : T.grau.g400, c = stark && !plan ? T.c.primary : grau, pc = GS.textFarbe(T.c.primary, T), base = { st: s3, ord: k + 1, grp: x.nm, kat: x.nm };
        B.text(Object.assign({ id: 'r:' + x.i + ':n', x: px, y, text: String(k + 1), size: lab, weight: 700, color: stark && !plan ? pc : 'muted', zv: stark && plan ? { [sK]: { color: pc } } : undefined, ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'r:' + x.i + ':t', x: px + nrW, y, w: pw - nrW, text: x.nm + (x.el < 0 ? ' ' + B.t('(gegenläufig)') : ''), size: sm, weight: 700, color: 'text', ef: 'einblenden', maxLines: 1, bind: D.cellBind(x.r, B, 'treiber') }, base));
        const bw = Math.max(3, barMax * x.hebel / emax), yb = y + sm * 1.35;
        B.rect(Object.assign({ id: 'r:' + x.i + ':b', x: px + nrW, y: yb, w: bw, h: Math.min(18, rh * 0.32), fill: c, zv: stark && plan ? { [sK]: { fill: T.c.primary } } : undefined, ef: 'wachsen', ori: 'links', dl: 0.1, tip: GS.tip(x.nm, [B.t('Elastizität: {v}', { v: GS.fmtS(x.el, 2) })]) }, base));
        B.text(Object.assign({ id: 'r:' + x.i + ':v', x: px + nrW + bw + 8, y: yb + Math.min(18, rh * 0.32) / 2, vAnchor: 'middle', text: wTxt(x), size: sm, weight: 700, color: stark && !plan ? pc : 'muted', zv: stark && plan ? { [sK]: { color: pc } } : undefined, ef: 'einblenden', dl: 0.3 }, base));
      });
      if (plan) B.hebe(sK, ['l:' + H.i, 'r:' + H.i, 'kern', 'b:p', 'b:t']);
    }
  });
})();
