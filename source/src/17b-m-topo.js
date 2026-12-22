/* vizfoo · Module: Datenlandschaften und Verteilungsformen (8)
   Topo (Höhenlinien), Wabenraster, Violine, Bienenschwarm, Lorenzkurve, Streumatrix, Ternärdiagramm, Regression.
   Alle Module rechnen aus Rohwerten: Kernglättung, Marching Squares, Kerndichte, Gini, kleinste Quadrate. */
'use strict';

(() => {
  const S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const dez = (B, vals) => (leer(B.f('dec', '')) ? GS.decFor(vals) : B.fn('dec', 0));
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    xTitel: { k: 'xTitel', typ: 'text', label: 'Titel X-Achse', std: '' }, yTitel: { k: 'yTitel', typ: 'text', label: 'Titel Y-Achse', std: '' },
    xEinheit: { k: 'xEinheit', typ: 'text', label: 'Einheit X', std: '' }, yEinheit: { k: 'yEinheit', typ: 'text', label: 'Einheit Y', std: '' }
  };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  /* Zählanimation mit Vor- und Nachsatz der Einheit (Vorsatz nur, wenn es einen gibt: EUR 1,450) */
  const zahlEin = (z, ein) => { const t = GS.einheitTeile(ein); if (t.praefix) z.praefix = t.praefix; z.suffix = t.suffix; return z; };
  const quantil = (sorted, q) => { if (!sorted.length) return 0; const p = (sorted.length - 1) * q, i = Math.floor(p); return i + 1 < sorted.length ? sorted[i] + (sorted[i + 1] - sorted[i]) * (p - i) : sorted[i]; };
  const mittel = (a) => (a.length ? GS.sum(a) / a.length : 0);
  /* Wort im englischen Satz klein (Achsentitel wie „Click rate“ mitten im Satz), nur wenn das erste Wort schlicht großgeschrieben ist */
  const kleinEn = (s) => (GS.inhalt === 'en' && /^[A-Z][a-z]+$/.test(String(s).split(/\s/)[0]) ? String(s).charAt(0).toLowerCase() + String(s).slice(1) : s);
  /* Achsentitel ohne Einheitenzusatz („Klickrate in %“ → „Klickrate“) für Sätze */
  const ohneEinheit = (s) => String(s).replace(/\s+in\s+.*$/, '');
  /* feste Achsengrenzen: Schritt so wählen, dass beide Enden Striche bekommen (0 bis 24 → alle 4) */
  const festeTicks = (lo, hi) => {
    const span = hi - lo, p = Math.pow(10, Math.floor(Math.log10(span / 5))); let best = null;
    [1, 2, 2.5, 3, 4, 5, 6, 10, 12, 15, 20, 25, 30, 40, 50].forEach((f) => { const st = f * p, n = span / st; if (Math.abs(n - Math.round(n)) < 1e-9 && n >= 3 && n <= 8 && (!best || Math.abs(n - 5) < Math.abs(best.n - 5))) best = { st, n: Math.round(n) }; });
    return best ? GS.range(best.n + 1).map((i) => lo + i * best.st) : GS.ticks(lo, hi, 5);
  };
  /* Bezeichnung am Zeilenanfang: im Englischen groß beginnen (deutsche Substantive sind es schon) */
  const gross = (s) => (GS.inhalt === 'en' ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : s);
  const stdabw = (a) => { const m = mittel(a); return a.length > 1 ? Math.sqrt(GS.sum(a.map((v) => (v - m) * (v - m))) / (a.length - 1)) : 0; };

  /* Achsenkreuz für x-y-Darstellungen: Skalen, Striche, Titel; gibt Skalen und Zeichenbereich zurück */
  const achsen = (B, X, Y, opt) => {
    opt = opt || {}; const T = B.T, box = B.box, sm = B.fs('klein');
    const xT = B.f('xTitel', ''), yT = B.f('yTitel', '');
    let [xlo, xhi] = opt.xFest ? opt.xFest : GS.nice(opt.xlo != null ? opt.xlo : GS.min(X), opt.xhi != null ? opt.xhi : GS.max(X), 5), [ylo, yhi] = GS.nice(opt.ylo != null ? opt.ylo : GS.min(Y), opt.yhi != null ? opt.yhi : GS.max(Y), 5);
    const tickW = GS.max(GS.ticks(ylo, yhi, 5).map((t) => GS.textW(GS.fmt(t, GS.decFor(GS.ticks(ylo, yhi, 5))), sm, 400, T))) + 24;
    const x0 = box.x + tickW, x1 = box.x + box.w - (opt.rechts || 20), top = box.y + (yT ? sm * 2 : 10), bot = box.y + box.h - sm * 1.6 - (xT ? sm * 1.8 : 0) - 10 - (opt.unten || 0);
    const xs = GS.lin(xlo, xhi, x0, x1), ys = GS.lin(ylo, yhi, bot, top);
    GS.wertAchse(B, ys, x0 - 8, GS.ticks(ylo, yhi, 5), {});
    GS.xWertAchse(B, xs, bot + 8, opt.xFest ? festeTicks(xlo, xhi) : GS.ticks(xlo, xhi, 5), {});
    B.line({ id: 'ax', role: 'achse', x1: x0 - 8, y1: bot + 8, x2: x1, y2: bot + 8, stroke: 'achse', sw: 2, st: 0, dim: false });
    B.line({ id: 'ay', role: 'achse', x1: x0 - 8, y1: top, x2: x0 - 8, y2: bot + 8, stroke: 'achse', sw: 2, st: 0, dim: false });
    if (yT) GS.achsTitel(B, yT, box.x, box.y, { id: 'ytitel' });
    if (xT) GS.achsTitel(B, xT, x1, box.y + box.h - sm * 1.3 - (opt.unten || 0), { id: 'xtitel', anchor: 'end' });
    return { xs, ys, x0, x1, top, bot, xlo, xhi, ylo, yhi };
  };

  /* Marching Squares: Ringe der Fläche „Wert ≥ t“ über einem Raster (werte[zeile][spalte]); px/py liefern Pixel je Rasterindex.
     Das Raster wird mit einem Rand unterhalb aller Werte gepolstert, damit jede Fläche geschlossen ist; Löcher entstehen als eigene Ringe (Füllregel evenodd). */
  const konturen = (werte, nx, ny, t, px, py) => {
    const tief = -1e30, V = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? tief : werte[j][i]);
    const PX = (i) => px(GS.clamp(i, 0, nx - 1)), PY = (j) => py(GS.clamp(j, 0, ny - 1));
    const key = (p) => p[0].toFixed(3) + ',' + p[1].toFixed(3);
    /* Schnittpunkt auf der Kante zwischen zwei Ecken, stets in kanonischer Reihenfolge berechnet */
    const schnitt = (i0, j0, i1, j1) => {
      if (i1 < i0 || (i1 === i0 && j1 < j0)) { const ti = i0, tj = j0; i0 = i1; j0 = j1; i1 = ti; j1 = tj; }
      const a = V(i0, j0), b = V(i1, j1), f = a === b ? 0.5 : GS.clamp((t - a) / (b - a), 0, 1);
      return [PX(i0) + (PX(i1) - PX(i0)) * f, PY(j0) + (PY(j1) - PY(j0)) * f];
    };
    const segs = [], start = new Map();
    for (let j = -1; j < ny; j++) for (let i = -1; i < nx; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];              /* oben links, oben rechts, unten rechts, unten links */
      const ab = c.map((p) => V(p[0], p[1]) >= t); const n = ab.filter(Boolean).length;
      if (n === 0 || n === 4) continue;
      const kante = (k) => schnitt(c[k][0], c[k][1], c[(k + 1) % 4][0], c[(k + 1) % 4][1]);  /* Kante k verbindet Ecke k und k+1 */
      const kreuz = ab.map((v, k) => v !== ab[(k + 1) % 4]).map((x, k) => (x ? k : -1)).filter((k) => k >= 0);
      const seg = (ka, kb, ecke, obenRechts) => {
        /* Richtung so, dass die Fläche über t rechts der Laufrichtung liegt (Kreuzprodukt mit der Ecke) */
        let p = kante(ka), q = kante(kb); const e = [PX(c[ecke][0]), PY(c[ecke][1])];
        const cr = (q[0] - p[0]) * (e[1] - p[1]) - (q[1] - p[1]) * (e[0] - p[0]);
        if ((cr < 0) !== !!obenRechts) { const z = p; p = q; q = z; }
        segs.push([p, q]);
      };
      if (kreuz.length === 2) { const ecke = n === 1 ? ab.indexOf(true) : ab.indexOf(false); seg(kreuz[0], kreuz[1], ecke, n === 1); }
      else { /* Sattel: Mittelwert entscheidet, welche Ecken verbunden sind */
        const m = (V(i, j) + V(i + 1, j) + V(i + 1, j + 1) + V(i, j + 1)) / 4 >= t;
        const oben = ab[0];        /* Ecken 0 und 2 über t, 1 und 3 darunter, oder umgekehrt */
        if (m) { /* Fläche über t hängt in der Mitte zusammen: Segmente um die beiden Ecken darunter */
          const unten = oben ? [1, 3] : [0, 2]; unten.forEach((e) => seg((e + 3) % 4, e, e, false));
        } else { const drueber = oben ? [0, 2] : [1, 3]; drueber.forEach((e) => seg((e + 3) % 4, e, e, true)); }
      }
    }
    segs.forEach((s) => { const k = key(s[0]); if (!start.has(k)) start.set(k, []); start.get(k).push(s); });
    const ringe = [], benutzt = new Set();
    segs.forEach((s, si) => {
      if (benutzt.has(si)) return;
      const ring = [s[0]]; let cur = s; benutzt.add(si);
      for (let guard = 0; guard < segs.length; guard++) {
        const k = key(cur[1]); const nxt = (start.get(k) || []).find((x) => !benutzt.has(segs.indexOf(x)));
        if (!nxt) break; benutzt.add(segs.indexOf(nxt)); ring.push(nxt[0]); cur = nxt;
        if (key(cur[1]) === key(ring[0])) break;
      }
      if (ring.length > 2) ringe.push(ring);
    });
    return ringe;
  };
  const ringeSegs = (ringe) => { const out = []; ringe.forEach((r) => { r.forEach((p, i) => out.push([i ? 'L' : 'M', p[0], p[1]])); out.push(['Z']); }); return out; };
  GS.A.konturen = konturen;

  /* ================================================================ 140 Datenlandschaft mit Höhenlinien (Topo) */
  GS.modul({
    key: 'topo', gruppe: 'verteilung', name: 'Datenlandschaft mit Höhenlinien (Topo)', symbol: 'sicht',
    kurz: 'Aus verstreuten Messpunkten (x, y, Wert) entsteht eine Landschaft: Kernglättung auf ein Raster, gefüllte Höhenstufen und Isolinien, Aufbau Stufe für Stufe, dann die Punkte mit Namen.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'x', label: 'X-Wert', typ: 'zahl' }, { k: 'y', label: 'Y-Wert', typ: 'zahl' }, { k: 'wert', label: 'Höhe (Wert)', typ: 'zahl' }], pflicht: ['x', 'y'] },
    felder: [F.xTitel, F.yTitel, F.xEinheit, F.yEinheit, F.einheit, F.dec,
      { k: 'modus', typ: 'auswahl', label: 'Landschaft aus', std: 'mittel', opt: [['mittel', 'Höhe: Wert zwischen den Punkten interpoliert'], ['dichte', 'Dichte: Werte summiert, Ballungen werden Gipfel']] },
      { k: 'stufen', typ: 'zahl', label: 'Höhenstufen', std: 6 }, { k: 'glaettung', typ: 'zahl', label: 'Glättung in % der Fläche', std: 16, hilfe: 'Reichweite eines Punkts; größer = weichere Landschaft' },
      { k: 'punkte', typ: 'bool', label: 'Messpunkte zeigen', std: true }, { k: 'beschriften', typ: 'bool', label: 'Punkte beschriften', std: true }, { k: 'hebe', typ: 'text', label: 'Punkt hervorheben', std: '' }],
    plaene: [['stufe', 'Höhenstufe für Höhenstufe, dann Punkte'], ['std', 'Landschaft, dann Punkte'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Je größer Angriffsfläche und Kritikalität, desto höher das Risiko: Kundenportal und Depotverwaltung liegen ganz oben', untertitel: 'Anwendungen nach Angriffsfläche und Kritikalität; Höhe = Risikowert aus Bewertung 2026', quelle: 'Anwendungsinventar und Risikobewertung, Beispieldaten',
      felder: { xTitel: 'Angriffsfläche (Punkte)', yTitel: 'Kritikalität (Punkte)', modus: 'mittel', stufen: 6, glaettung: 16, hebe: 'Kundenportal' },
      daten: { spalten: [{ k: 'name', label: 'Anwendung', typ: 'text' }, { k: 'x', label: 'Angriffsfläche', typ: 'zahl' }, { k: 'y', label: 'Kritikalität', typ: 'zahl' }, { k: 'wert', label: 'Risikowert', typ: 'zahl' }],
        zeilen: [['Kundenportal', 86, 74, 92], ['Depotverwaltung', 72, 90, 88], ['Handelssystem', 44, 93, 61], ['Datenplattform', 63, 57, 58], ['Personalsystem', 34, 62, 37], ['Wiki', 58, 22, 24], ['Reisekosten', 28, 18, 12], ['Archiv', 16, 46, 21], ['CRM', 70, 48, 55], ['Zahlungsverkehr', 52, 82, 70], ['Intranet', 40, 30, 18], ['Berichtswesen', 24, 66, 30], ['E-Mail-Gateway', 90, 40, 64], ['Testumgebung', 78, 14, 33]] }
    },
    build(g, B) {
      const T = B.T; let rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      /* ganz ohne Höhen zählt jeder Punkt 1 (reine Punktdichte); fehlt nur bei einzelnen Punkten die Höhe, bleiben sie weg */
      const mitH = rows.some((r) => GS.zahlLesen(r.wert) != null); if (mitH) rows = B.ohneLuecken(rows, ['wert']);
      const P = rows.map((r) => ({ r, n: String(r.name || ''), x: GS.num(r.x), y: GS.num(r.y), v: mitH ? GS.num(r.wert) : 1 }));
      const ein = B.f('einheit', ''), xe = B.f('xEinheit', ''), ye = B.f('yEinheit', ''), modus = B.f('modus', 'mittel'), nSt = GS.clamp(Math.round(B.fn('stufen', 6)), 2, 10);
      const lab = B.fs('label'), sm = B.fs('klein'), box = B.box, plan = B.plan;
      const legW = sm * 1.4 + GS.textW('00.000,0', sm, 400, T) + 30;
      /* Hinweis zur Berechnung: steht rechts neben dem Titel der x-Achse; reicht der Platz nicht (etwa im Format 1:1), bekommt er eine eigene Zeile darunter */
      const hinweisText = (a, b) => B.t(modus === 'dichte' ? 'Dichte: Summe der Werte in der Umgebung, {n} Stufen von {a} bis {b}.' : 'Höhe: Werte zwischen den Punkten gewichtet nach Nähe, {n} Stufen von {a} bis {b}.', { n: nSt, a, b });
      const vMax = GS.max(P.map((p) => Math.abs(p.v))) * (modus === 'dichte' ? P.length : 1), muster = fz(vMax, dez(B, P.map((p) => p.v)), '');
      const pwSchaetzung = box.w - legW - 24 - GS.textW(muster, sm, 400, T) - 24;
      const eigeneZeile = GS.textW(hinweisText(muster, muster), sm, 400, T) + (B.f('xTitel', '') ? GS.textW(B.f('xTitel', ''), sm, 400, T) + 32 : 0) > pwSchaetzung;
      const A = achsen(B, P.map((p) => p.x), P.map((p) => p.y), { rechts: legW + 24, unten: eigeneZeile ? sm * 1.5 : 0, xlo: Math.min(0, GS.min(P.map((p) => p.x))), ylo: Math.min(0, GS.min(P.map((p) => p.y))) });
      const pw = A.x1 - A.x0, ph = A.bot - A.top, nx = 72, ny = Math.max(12, Math.round(nx * ph / pw));
      const px = (i) => A.x0 + (i / (nx - 1)) * pw, py = (j) => A.bot - (j / (ny - 1)) * ph;
      const rad = Math.max(0.03, B.fn('glaettung', 16) / 100) * Math.hypot(pw, ph);
      const pp = P.map((p) => [A.xs(p.x), A.ys(p.y), p.v]);
      const W = []; let vmin = Infinity, vmax = -Infinity;
      for (let j = 0; j < ny; j++) { const row = []; for (let i = 0; i < nx; i++) {
        const gx = px(i), gy = py(j); let sw = 0, sv = 0;
        pp.forEach((q) => { const d = Math.hypot(q[0] - gx, q[1] - gy) / rad, w = Math.exp(-d * d); sw += w; sv += w * q[2]; });
        const v = modus === 'dichte' ? sv : (sw > 1e-12 ? sv / sw : 0); row.push(v); if (v < vmin) vmin = v; if (v > vmax) vmax = v; } W.push(row); }
      if (vmax - vmin < 1e-9) vmax = vmin + 1;
      const dec = modus === 'dichte' ? 1 : dez(B, P.map((p) => p.v));
      const schwellen = GS.range(nSt - 1).map((k) => vmin + (vmax - vmin) * (k + 1) / nSt);
      const farbe = (k) => stufe(T.seq, k / (nSt - 1));
      const hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), P.map((p) => p.n));
      const stB = (k) => (plan === 'stufe' ? k + 1 : 0), stP = plan === 'alles' ? 0 : (plan === 'stufe' ? nSt + 1 : 1);
      if (plan === 'stufe') GS.range(nSt).forEach((k) => B.schritt(k + 1, k ? B.t('Höhenstufe ab {v}', { v: fz(schwellen[k - 1], dec, modus === 'dichte' ? '' : ein) }) : B.t('Grundfläche')));
      if (plan !== 'alles') B.schritt(stP, B.t('Messpunkte'));
      B.rect({ id: 'topo:0', x: A.x0, y: A.top, w: pw, h: ph, fill: farbe(0), st: stB(0), dim: false, role: 'raster', ef: 'einblenden', tip: GS.tip(B.t('Grundfläche'), [B.t('unter {v}', { v: fz(schwellen[0], dec, modus === 'dichte' ? '' : ein) })]) });
      schwellen.forEach((t, k) => {
        const ringe = konturen(W, nx, ny, t, px, py); if (!ringe.length) return;
        const von = fz(t, dec, modus === 'dichte' ? '' : ein), bereich = k + 1 < schwellen.length ? B.t('ab {a} bis {b}', { a: von, b: fz(schwellen[k + 1], dec, modus === 'dichte' ? '' : ein) }) : B.t('ab {a} und darüber', { a: von });
        B.path({ id: 'topo:' + (k + 1), segs: ringeSegs(ringe), fill: farbe(k + 1), fr: 'evenodd', stroke: T.c.bg, sw: 1.5, st: stB(k + 1), ord: k, dim: false, ef: 'einblenden', tip: GS.tip(B.t('Höhenstufe {n}', { n: k + 1 }), [bereich]) });
      });
      /* Skala rechts */
      const lx = A.x1 + 24, lh = Math.min(ph, 52 * nSt), ly = A.top + (ph - lh) / 2, cell = lh / nSt;
      GS.range(nSt).forEach((k) => {
        B.rect({ id: 'sk:' + k, x: lx, y: ly + lh - (k + 1) * cell, w: sm * 1.1, h: cell - 2, fill: farbe(k), st: stB(k), dim: false, role: 'legende', ef: 'einblenden' });
        if (k < nSt - 1) B.text({ id: 'sk:' + k + ':t', x: lx + sm * 1.1 + 8, y: ly + lh - (k + 1) * cell, vAnchor: 'middle', text: fz(schwellen[k], dec, ''), size: sm, color: 'muted', st: stB(k + 1), dim: false, role: 'legende' });
      });
      B.text({ id: 'sk:titel', x: lx, y: ly - sm * 1.6, w: legW + 10, text: modus === 'dichte' ? B.t('Dichte') : (ein ? B.t('Höhe in {e}', { e: ein }) : B.t('Höhe')), size: sm, color: 'muted', st: 0, dim: false, role: 'legende', maxLines: 1 });
      /* Messpunkte */
      if (B.fb('punkte', true)) {
        const belegt = [{ x: lx - 10, y: A.top, w: legW + 40, h: ph }];
        P.slice().sort((a, b) => b.v - a.v).forEach((p, i) => {
          const cx = A.xs(p.x), cy = A.ys(p.y), hl = hebe ? hebe === p.n : true, r = hl ? 9 : 7;
          const tip = GS.tip(p.n, [(B.f('xTitel', '') || 'X') + ': ' + fz(p.x, GS.decFor([p.x]), xe), (B.f('yTitel', '') || 'Y') + ': ' + fz(p.y, GS.decFor([p.y]), ye), B.t('Wert: {v}', { v: fz(p.v, dec, ein) })]);
          const base = { st: stP, ord: i, kat: p.n, grp: 'p' + i, tip, bind: GS.D.cellBind(p.r, B, 'name') };
          B.circle(Object.assign({ id: 'pt:' + p.n, cx, cy, r, fill: hl ? (T.dark ? T.c.text : T.c.title) : 'muted', stroke: 'bg', sw: 2, ef: 'wachsen', wvon: 0 }, base));
          if (B.fb('beschriften', true) && (hl || P.length <= 20)) {
            const w = GS.textW(p.n, sm, hl && hebe ? 700 : 400, T) + 8, h = sm * 1.25;
            const kand = S.umMarke(cx, cy, r + 2, w, h, ['r', 'o', 'u', 'l']), b = S.platziere(belegt, kand, { x: A.x0 - 8, y: A.top - h, w: pw + 16, h: ph + 2 * h });
            B.text(Object.assign({ id: 'ptl:' + p.n, x: b.x, y: b.y, w, text: p.n, size: sm, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', fill: T.c.bg, rx: 2, align: 'center', ef: 'einblenden', dl: 0.2 }, base, { bind: undefined }));
          }
        });
      }
      B.text({ id: 'hinweis', x: A.x0, y: box.y + box.h - sm * 1.3, w: eigeneZeile ? box.x + box.w - A.x0 : pw, text: hinweisText(fz(vmin, dec, ''), fz(vmax, dec, '')), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1, ef: 'einblenden' });
    }
  });

  /* ================================================================ 141 Punktdichte als Wabenraster */
  const RNG = GS.rng(GS.FRUEHER + '-dichte');
  const normal = (rng) => { const u = Math.max(1e-9, rng()), v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const HEXBEISPIEL = (() => { const z = []; const cl = [[9.5, 32, 1.6, 14], [14.5, 48, 1.4, 20], [16.5, 95, 1.2, 35], [21, 130, 2.2, 40]];
    cl.forEach((c, ci) => GS.range([30, 36, 18, 12][ci]).forEach(() => z.push([GS.round(GS.clamp(c[0] + normal(RNG) * c[2], 0, 23.9), 1), GS.round(Math.max(2, c[1] + normal(RNG) * c[3]), 0)]))); return z; })();
  GS.modul({
    key: 'hexbin', gruppe: 'verteilung', name: 'Punktdichte als Wabenraster', symbol: 'daten',
    kurz: 'Viele Punkte werden in Sechsecke gezählt; Farbe nach Dichte, Zahl in dichten Waben. Zeigt Ballungen, wo einzelne Punkte sich überdecken würden.',
    daten: { spalten: [{ k: 'x', label: 'X-Wert', typ: 'zahl' }, { k: 'y', label: 'Y-Wert', typ: 'zahl' }], pflicht: ['x', 'y'] },
    felder: [F.xTitel, F.yTitel, { k: 'xMin', typ: 'zahl', label: 'X-Achse von', std: '', hilfe: 'leer = automatisch, zum Beispiel 0 bei Uhrzeiten' }, { k: 'xMax', typ: 'zahl', label: 'X-Achse bis', std: '', hilfe: 'leer = automatisch, zum Beispiel 24 bei Uhrzeiten' }, { k: 'spalten', typ: 'zahl', label: 'Waben nebeneinander', std: 18 }, { k: 'zahlen', typ: 'bool', label: 'Anzahl in den Waben', std: true }],
    plaene: [['dichte', 'Von dünn zu dicht in drei Schritten'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Meldungen ballen sich am späten Nachmittag, und genau dort dauert die Bearbeitung am längsten', untertitel: 'Sicherheitsmeldungen 2026 nach Uhrzeit des Eingangs und Bearbeitungsdauer in Minuten, je Wabe die Anzahl', quelle: 'Ticketsystem SOC, Beispieldaten (96 Meldungen)',
      felder: { xTitel: 'Uhrzeit des Eingangs (Stunde)', yTitel: 'Bearbeitungsdauer in Minuten', xMin: 0, xMax: 24, spalten: 18 },
      daten: { spalten: [{ k: 'x', label: 'Stunde', typ: 'zahl' }, { k: 'y', label: 'Dauer', typ: 'zahl' }], zeilen: HEXBEISPIEL }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const X = rows.map((r) => GS.num(r.x)), Y = rows.map((r) => GS.num(r.y)), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      const legW = 170;
      const xr = GS.max(X) - GS.min(X) || 1, yr = GS.max(Y) - GS.min(Y) || 1;
      /* feste Grenzen nur, wenn sie alle Werte einschließen (sonst automatisch) */
      const fMin = leer(B.f('xMin', '')) ? null : B.fn('xMin', 0), fMax = leer(B.f('xMax', '')) ? null : B.fn('xMax', 0);
      const xFest = (fMin != null || fMax != null) && (fMin == null || fMin <= GS.min(X)) && (fMax == null || fMax >= GS.max(X)) ? [fMin != null ? fMin : GS.nice(GS.min(X) - xr * 0.05, GS.max(X), 5)[0], fMax != null ? fMax : GS.nice(GS.min(X), GS.max(X) + xr * 0.08, 5)[1]] : null;
      const A = achsen(B, X, Y, { rechts: legW + 24, xlo: GS.min(X) - xr * 0.05, xhi: GS.max(X) + xr * 0.08, xFest: xFest && xFest[1] > xFest[0] ? xFest : null, ylo: Math.max(0, GS.min(Y) - yr * 0.05), yhi: GS.max(Y) + yr * 0.1 });
      const cols = GS.clamp(Math.round(B.fn('spalten', 18)), 6, 40), r = (A.x1 - A.x0) / (cols * 1.5 + 0.5) / 1.0;
      const dx = r * 1.5, dy = r * Math.sqrt(3), bins = new Map();
      rows.forEach((row, i) => {
        const x = A.xs(X[i]) - A.x0, y = A.bot - A.ys(Y[i]);
        /* Wabe mit dem nächsten Mittelpunkt (zwei versetzte Rasterkandidaten) */
        let best = null;
        [0, 1].forEach((o) => { const ci = Math.round((x - o * dx) / (2 * dx)), cj = Math.round((y - o * dy / 2) / dy); const cx = ci * 2 * dx + o * dx, cy = cj * dy + o * dy / 2; const d = Math.hypot(cx - x, cy - y); if (!best || d < best.d) best = { d, cx, cy, k: o + ':' + ci + ':' + cj }; });
        if (!bins.has(best.k)) bins.set(best.k, { cx: best.cx, cy: best.cy, n: 0 });
        bins.get(best.k).n++;
      });
      const liste = Array.from(bins.values()).sort((a, b) => a.n - b.n), nmax = GS.max(liste.map((b) => b.n));
      const hex = (cx, cy, rr) => GS.range(6).map((k) => { const a = Math.PI / 3 * k; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });
      const klasse = (n) => (n <= nmax / 3 ? 0 : n <= 2 * nmax / 3 ? 1 : 2);
      if (B.plan === 'dichte') { B.schritt(1, B.t('Dünn besetzt')); B.schritt(2, B.t('Mittlere Dichte')); B.schritt(3, B.t('Ballungen')); }
      liste.forEach((b, i) => {
        const cx = A.x0 + b.cx, cy = A.bot - b.cy, f = stufe(T.seq.slice(1), (b.n - 1) / Math.max(1, nmax - 1)), st = B.plan === 'dichte' ? klasse(b.n) + 1 : 0;
        const base = { st, ord: i, kat: ['dünn', 'mittel', 'dicht'][klasse(b.n)], tip: GS.tip(B.tn(b.n, '1 Punkt', '{n} Punkte'), [B.t('{a} um {v}', { a: B.f('xTitel', '') || 'X', v: GS.fmt(A.xs.inv(cx), 1) }), B.t('{a} um {v}', { a: B.f('yTitel', '') || 'Y', v: GS.fmt(A.ys.inv(cy), 0) })]) };
        B.poly(Object.assign({ id: 'hx:' + i, pts: hex(cx, cy, r - 1), closed: true, fill: f, stroke: 'bg', sw: 1.5, ef: 'wachsen', ori: 'mitte', wvon: 0.3 }, base));
        if (B.fb('zahlen', true) && r >= sm * 0.9 && b.n >= Math.max(2, nmax / 3)) B.text(Object.assign({ id: 'hx:' + i + ':n', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, text: String(b.n), size: sm, weight: 700, color: GS.auf(f, T), align: 'center', va: 'middle', ef: 'einblenden', dl: 0.2 }, base));
      });
      /* Skala rechts */
      const lx = A.x1 + 30, stufen = 5, lh = Math.min(A.bot - A.top, 44 * stufen), ly = A.top + 10;
      B.text({ id: 'sk:titel', x: lx, y: ly - sm * 1.5, text: B.t('Punkte je Wabe'), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
      GS.range(stufen).forEach((k) => { const n0 = Math.max(1, Math.round(1 + (nmax - 1) * k / stufen)), n1 = Math.round(1 + (nmax - 1) * (k + 1) / stufen);
        B.poly({ id: 'sk:' + k, pts: hex(lx + 16, ly + lh - (k + 0.5) * (lh / stufen), 14), closed: true, fill: stufe(T.seq.slice(1), (k + 0.5) / stufen), stroke: 'bg', sw: 1, st: 0, dim: false, role: 'legende' });
        B.text({ id: 'sk:' + k + ':t', x: lx + 40, y: ly + lh - (k + 0.5) * (lh / stufen), vAnchor: 'middle', text: n0 === n1 || k === stufen - 1 && n0 >= n1 ? String(n1) : B.t('{a} bis {b}', { a: n0, b: n1 }), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); });
      B.text({ id: 'summe', x: lx, y: ly + lh + sm, w: legW, text: B.t('{n} Punkte in {w} Waben', { n: rows.length, w: liste.length }), size: sm, color: 'muted', st: 0, dim: false, role: 'legende', maxLines: 2 });
    }
  });

  /* ================================================================ 142 Verteilungsform je Gruppe (Violine) */
  const VRNG = GS.rng(GS.FRUEHER + '-violine');
  const VBEISPIEL = (() => { const z = []; [['Rechenzentrum', 6.2, 1.1, 26], ['Private Cloud', 7.4, 1.6, 24], ['Public Cloud', 9.1, 3.1, 28], ['Dienstleister', 11.8, 2.4, 22]].forEach((gr) => GS.range(gr[3]).forEach(() => z.push([gr[0], GS.round(Math.max(0.5, gr[1] + normal(VRNG) * gr[2] + (gr[0] === 'Public Cloud' && VRNG() < 0.25 ? 6 : 0)), 1)]))); return z; })();
  GS.modul({
    key: 'violine', gruppe: 'verteilung', name: 'Verteilungsform je Gruppe (Violine)', symbol: 'kennzahl',
    kurz: 'Kerndichteschätzung aus Rohwerten je Gruppe, gespiegelt gezeichnet; innen Median und Quartile. Zeigt Schiefe und Mehrgipfligkeit, die ein Boxplot verbirgt.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'yTitel', typ: 'text', label: 'Achsentitel', std: '' }, { k: 'punkte', typ: 'bool', label: 'Einzelwerte als Striche', std: false }],
    plaene: [['gruppe', 'Je Gruppe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In der Public Cloud streut die Behebungsdauer doppelt so stark und hat einen zweiten Gipfel bei zwei Wochen', untertitel: 'Behebungsdauer kritischer Schwachstellen in Tagen je Betriebsmodell, 2026', quelle: 'Schwachstellenmanagement, Beispieldaten (100 Schwachstellen)',
      felder: { einheit: 'Tage', yTitel: 'Behebungsdauer in Tagen' },
      daten: { spalten: [{ k: 'gruppe', label: 'Betriebsmodell', typ: 'text' }, { k: 'wert', label: 'Dauer', typ: 'zahl' }], zeilen: VBEISPIEL }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const grp = []; rows.forEach((r) => { const k = String(r.gruppe || ''); if (!grp.includes(k)) grp.push(k); });
      const G = grp.map((k, i) => { const v = rows.filter((r) => String(r.gruppe || '') === k).map((r) => GS.num(r.wert)).sort((a, b) => a - b); return { k, i, v, color: B.ser(i) }; });
      const alle = [].concat(...G.map((x) => x.v)), ein = B.f('einheit', ''), dec = dez(B, alle), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      let [lo, hi] = GS.nice(Math.min(0, GS.min(alle)), GS.max(alle) * 1.05, 5);
      const yT = B.f('yTitel', ''), tickW = GS.max(GS.ticks(lo, hi, 5).map((t) => GS.textW(GS.fmt(t, GS.decFor(GS.ticks(lo, hi, 5))), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w, top = box.y + (yT ? sm * 2 : 10), bot = box.y + box.h - lab * 2.2 - sm * 2.6;
      const ys = GS.lin(lo, hi, bot, top), band = GS.band(G.length, x0, x1, 0.25);
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {}); if (yT) GS.achsTitel(B, yT, box.x, box.y, { id: 'ytitel' });
      B.line({ id: 'basis', role: 'achse', x1: x0 - 8, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false });
      const nS = 60, ygrid = GS.range(nS + 1).map((i) => lo + (hi - lo) * i / nS);
      G.forEach((gr) => {
        const n = gr.v.length, sd = stdabw(gr.v), iqr = quantil(gr.v, 0.75) - quantil(gr.v, 0.25);
        const h = n > 1 ? 0.9 * Math.min(sd || iqr / 1.34 || 1, (iqr / 1.34) || sd || 1) * Math.pow(n, -0.2) : 1;   /* Silverman */
        gr.d = ygrid.map((y) => GS.sum(gr.v.map((v) => Math.exp(-0.5 * Math.pow((y - v) / h, 2)))) / (n * h * Math.sqrt(2 * Math.PI)));
      });
      const dmax = GS.max([].concat(...G.map((x) => x.d))) || 1, halb = band.bw / 2;
      G.forEach((gr) => {
        const cx = band.mitte(gr.i), st = B.plan === 'gruppe' ? gr.i + 1 : 0; if (B.plan === 'gruppe') B.schritt(gr.i + 1, gr.k);
        const med = quantil(gr.v, 0.5), q1 = quantil(gr.v, 0.25), q3 = quantil(gr.v, 0.75);
        const base = { st, ord: gr.i, grp: gr.k, kat: gr.k, filt: { feld: 'gruppe', wert: gr.k }, tip: GS.tip(gr.k, [B.tn(gr.v.length, '1 Wert', '{n} Werte'), B.t('Median {v}', { v: fz(med, dec, ein) }), B.t('Quartile {a} bis {b}', { a: fz(q1, dec, ein), b: fz(q3, dec, ein) }), B.t('Spanne {a} bis {b}', { a: fz(gr.v[0], dec, ein), b: fz(gr.v[gr.v.length - 1], dec, ein) })]) };
        const r = ygrid.map((y, i) => [cx + gr.d[i] / dmax * halb, ys(y)]).filter((p, i) => ygrid[i] >= gr.v[0] - 0.0001 * (hi - lo) * 50 && ygrid[i] <= gr.v[gr.v.length - 1] + 0.0001 * (hi - lo) * 50);
        const l = r.slice().reverse().map((p) => [2 * cx - p[0], p[1]]);
        const pts = [[cx, ys(Math.max(lo, gr.v[0] - (hi - lo) * 0.02))]].concat(r, [[cx, ys(Math.min(hi, gr.v[gr.v.length - 1] + (hi - lo) * 0.02))]], l);
        B.poly(Object.assign({ id: 'v:' + gr.k, pts, closed: true, fill: GS.mix(gr.color, T.c.bg, 0.35), stroke: gr.color, sw: 2, ef: 'wachsen', ori: 'mitte', wvon: 0 }, base));
        B.rect(Object.assign({ id: 'v:' + gr.k + ':q', x: cx - 7, y: ys(q3), w: 14, h: Math.max(2, ys(q1) - ys(q3)), fill: gr.color, rx: 3, ef: 'wachsen', ori: 'mitte', dl: 0.3 }, base));
        B.line(Object.assign({ id: 'v:' + gr.k + ':m', x1: cx - 16, y1: ys(med), x2: cx + 16, y2: ys(med), stroke: 'bg', sw: 3, ef: 'einblenden', dl: 0.45 }, base));
        const bMed = gr.d[Math.round(GS.clamp((med - lo) / (hi - lo), 0, 1) * nS)] / dmax * halb;
        B.text(Object.assign({ id: 'v:' + gr.k + ':mt', x: cx + bMed + 10, y: ys(med), vAnchor: 'middle', text: fz(med, dec, ein), size: sm, weight: 700, color: GS.textFarbe(gr.color, T), ef: 'zaehlen', zahl: zahlEin({ wert: med, dec }, ein), dl: 0.5 }, base));
        if (B.fb('punkte')) gr.v.forEach((v, j) => B.line(Object.assign({ id: 'v:' + gr.k + ':p' + j, x1: cx - 4, y1: ys(v), x2: cx + 4, y2: ys(v), stroke: T.c.text, sw: 1, op: 0.5, ef: 'einblenden', dl: 0.2 }, base)));
        B.text(Object.assign({ id: 'v:' + gr.k + ':k', x: cx - band.bw / 2, y: bot + 12, w: band.bw, text: gr.k, size: lab, weight: 700, align: 'center', maxLines: 2, ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'v:' + gr.k + ':n', x: cx - band.bw / 2, y: bot + 12 + lab * 1.3 * Math.min(2, B.mass(gr.k, lab, 700, band.bw).lines) + 2, w: band.bw, text: B.tn(gr.v.length, '1 Wert, Median {m}', '{n} Werte, Median {m}', { m: fz(med, dec, ein) }), size: sm, color: 'muted', align: 'center', maxLines: 1, ef: 'einblenden', dl: 0.2 }, base));
      });
    }
  });

  /* ================================================================ 143 Einzelwerte je Gruppe (Bienenschwarm) */
  const SRNG = GS.rng(GS.FRUEHER + '-schwarm');
  const SBEISPIEL = (() => { const z = []; let n = 1; [['Kernbank', 96, 2.2, 10], ['Vertrieb', 91, 4.5, 12], ['Zentrale Dienste', 88, 6, 11], ['Tochtergesellschaften', 79, 9, 9]].forEach((gr) => GS.range(gr[3]).forEach(() => { z.push([gr[0], 'System ' + String(n++).padStart(2, '0'), GS.round(GS.clamp(gr[1] + normal(SRNG) * gr[2], 40, 100), 1)]); })); z[z.length - 3][1] = 'Altsystem Kredit'; z[z.length - 3][2] = 48.5; return z; })();
  GS.modul({
    key: 'schwarm', gruppe: 'verteilung', name: 'Einzelwerte je Gruppe (Bienenschwarm)', symbol: 'gruppe',
    kurz: 'Jeder Wert ein Punkt, ohne Überdeckung gestreut; Median als Linie, ein Fall hervorgehoben. Macht Ausreißer und Lücken sichtbar, die Mittelwerte verstecken.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'yTitel', typ: 'text', label: 'Achsentitel', std: '' }, { k: 'ziel', typ: 'zahl', label: 'Zielwert', std: '' }, { k: 'hebe', typ: 'text', label: 'Fall hervorheben (Name)', std: '' }],
    plaene: [['gruppe', 'Je Gruppe ein Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein Altsystem im Kreditbereich zieht die Patchquote der Tochtergesellschaften unter die Zielmarke', untertitel: 'Patchquote je System in %, Oktober 2026, gruppiert nach Bereich; Linie = Median der Gruppe', quelle: 'Patchmanagement, Beispieldaten (42 Systeme)',
      felder: { einheit: '%', yTitel: 'Patchquote in %', ziel: 90, hebe: 'Altsystem Kredit' },
      daten: { spalten: [{ k: 'gruppe', label: 'Bereich', typ: 'text' }, { k: 'name', label: 'System', typ: 'text' }, { k: 'wert', label: 'Patchquote', typ: 'zahl' }], zeilen: SBEISPIEL }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const grp = []; rows.forEach((r) => { const k = String(r.gruppe || ''); if (!grp.includes(k)) grp.push(k); });
      const alle = rows.map((r) => GS.num(r.wert)), ein = B.f('einheit', ''), dec = dez(B, alle), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      const ziel = leer(B.f('ziel', '')) ? null : B.fn('ziel', 0), hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), rows.map((r) => String(r.name || '')));
      let [lo, hi] = GS.nice(GS.min(alle.concat(ziel != null ? [ziel] : [])), GS.max(alle.concat(ziel != null ? [ziel] : [])), 5);
      const yT = B.f('yTitel', ''), tickW = GS.max(GS.ticks(lo, hi, 5).map((t) => GS.textW(GS.fmt(t, GS.decFor(GS.ticks(lo, hi, 5))), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w, top = box.y + (yT ? sm * 2 : 14), bot = box.y + box.h - lab * 2.2 - sm * 2.8;
      const ys = GS.lin(lo, hi, bot, top), band = GS.band(grp.length, x0, x1, 0.2), r = GS.clamp(Math.min(band.bw, bot - top) / Math.sqrt(rows.length) * 0.55, 6, 13);
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {}); if (yT) GS.achsTitel(B, yT, box.x, box.y, { id: 'ytitel' });
      B.line({ id: 'basis', role: 'achse', x1: x0 - 8, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false });
      if (ziel != null) { B.line({ id: 'ziel', x1: x0, y1: ys(ziel), x2: x1, y2: ys(ziel), stroke: 'text', sw: 2, dash: 'dash', st: 0, dim: false, role: 'referenz', ef: 'aufdecken' }); B.text({ id: 'ziel:t', x: x1, y: ys(ziel) - sm * 1.35, anchor: 'end', text: B.t('Ziel {v}', { v: fz(ziel, dec, ein) }), size: sm, color: 'text', st: 0, dim: false, role: 'referenz' }); }
      grp.forEach((k, gi) => {
        const cx = band.mitte(gi), st = B.plan === 'gruppe' ? gi + 1 : 0, col = B.ser(gi); if (B.plan === 'gruppe') B.schritt(gi + 1, k);
        const items = rows.filter((row) => String(row.gruppe || '') === k).map((row) => ({ row, n: String(row.name || ''), v: GS.num(row.wert), y: ys(GS.num(row.wert)) })).sort((a, b) => a.y - b.y);
        const sorted = items.map((x) => x.v).sort((a, b) => a - b), med = quantil(sorted, 0.5);
        /* Platzierung: nach Wert sortiert, kleinster freier Versatz links oder rechts der Mitte */
        const placed = [];
        items.forEach((it) => { let dx = 0, k2 = 0; for (;;) { const cand = k2 === 0 ? 0 : (k2 % 2 ? 1 : -1) * Math.ceil(k2 / 2) * (r * 2.1); if (!placed.some((p) => Math.hypot(p.x - cand, p.y - it.y) < r * 2.05)) { dx = cand; break; } k2++; if (k2 > 60) { dx = cand; break; } } it.x = dx; placed.push({ x: dx, y: it.y }); });
        const base = { st, ord: gi, grp: k, kat: k, filt: { feld: 'gruppe', wert: k } };
        B.line(Object.assign({ id: 's:' + k + ':m', x1: cx - band.bw / 2 + 10, y1: ys(med), x2: cx + band.bw / 2 - 10, y2: ys(med), stroke: col, sw: 3, ef: 'aufdecken', ori: 'links', dl: 0.5, tip: GS.tip(k, [B.t('Median {v}', { v: fz(med, dec, ein) }), B.tn(items.length, '1 Wert', '{n} Werte')]) }, base));
        items.forEach((it, j) => {
          const hl = hebe === it.n, unter = ziel != null && it.v < ziel;
          B.circle(Object.assign({ id: 'p:' + it.n, cx: cx + it.x, cy: it.y, r: hl ? r * 1.35 : r, fill: hl ? T.c.accent : (unter ? 'bg' : col), stroke: hl ? T.c.text : col, sw: hl ? 3 : 2, ef: 'wachsen', wvon: 0, dl: j * 0.02, tip: GS.tip(it.n, [k, unter ? B.t('{v}, unter Ziel', { v: fz(it.v, dec, ein) }) : fz(it.v, dec, ein)]), bind: GS.D.cellBind(it.row, B, 'wert') }, base, { ord: gi + j * 0.001 }));
          if (hl) { const w = GS.textW(it.n, sm, 700, T) + 8, lx = cx + it.x + r * 1.35 + 10 + w > x1 ? cx + it.x - r * 1.35 - 10 - w : cx + it.x + r * 1.35 + 10;
            B.text(Object.assign({ id: 'p:' + it.n + ':t', x: lx, y: it.y - sm * 0.65, w, text: it.n, size: sm, weight: 700, color: 'text', fill: T.c.bg, align: 'center', ef: 'einblenden', dl: 0.5 }, base)); }
        });
        B.text(Object.assign({ id: 's:' + k + ':k', x: cx - band.bw / 2, y: bot + 12, w: band.bw, text: k, size: lab, weight: 700, align: 'center', maxLines: 2, ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 's:' + k + ':n', x: cx - band.bw / 2, y: bot + 12 + lab * 1.3 * Math.min(2, B.mass(k, lab, 700, band.bw).lines) + 2, w: band.bw, text: ziel != null ? B.tn(items.length, '1 Wert, Median {m}, {u} unter Ziel', '{n} Werte, Median {m}, {u} unter Ziel', { m: fz(med, dec, ein), u: items.filter((x) => x.v < ziel).length }) : B.tn(items.length, '1 Wert, Median {m}', '{n} Werte, Median {m}', { m: fz(med, dec, ein) }), size: sm, color: 'muted', align: 'center', maxLines: 2, ef: 'einblenden', dl: 0.2 }, base));
      });
    }
  });

  /* ================================================================ 144 Konzentration (Lorenzkurve mit Gini) */
  GS.modul({
    key: 'lorenz', gruppe: 'verteilung', name: 'Konzentration (Lorenzkurve mit Gini)', symbol: 'kennzahl',
    kurz: 'Kumulierter Anteil der Menge gegen den kumulierten Anteil der Einheiten, verglichen mit der Gleichverteilung; Gini-Koeffizient und Aussage „die obersten 20 % tragen x %“.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'einheiten', typ: 'text', label: 'Bezeichnung der Einheiten', std: 'Einheiten' }, { k: 'menge', typ: 'text', label: 'Bezeichnung der Menge', std: 'Menge' }, { k: 'top', typ: 'zahl', label: 'Oberste x % hervorheben', std: 20 }, F.einheit],
    plaene: [['std', 'Gleichverteilung, Kurve, Konzentration'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die obersten 20 % der Dienstleister erhalten 79 % des Volumens und tragen damit das Konzentrationsrisiko', untertitel: 'IT-Dienstleister nach Auftragsvolumen 2026, kumuliert; Gini-Koeffizient als Maß der Konzentration', quelle: 'Einkauf, Beispieldaten',
      felder: { einheiten: 'Dienstleister', menge: 'Auftragsvolumen', top: 20, einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'name', label: 'Dienstleister', typ: 'text' }, { k: 'wert', label: 'Volumen', typ: 'zahl' }],
        zeilen: [['Cloud-Hyperscaler', 48.2], ['Rechenzentrumsbetrieb', 31.5], ['Netzbetreiber', 12.4], ['Softwarewartung Kernbank', 9.8], ['Beratung Sicherheit', 4.1], ['Endgeräteservice', 3.6], ['Druck und Versand', 2.2], ['Schulungen', 1.4], ['Lizenzhändler', 1.1], ['Telefonie', 0.9], ['Archivdienst', 0.6], ['Übersetzungen', 0.3], ['Kurierdienst', 0.2], ['Wartung Gebäudetechnik IT', 0.2], ['Sonstige', 0.5]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, n: String(r.name || ''), v: Math.max(0, GS.num(r.wert)) })).sort((a, b) => a.v - b.v); if (!rows.length) return B.warnung('Keine Daten.');
      const n = rows.length, tot = GS.sum(rows.map((x) => x.v)) || 1, sm = B.fs('klein'), lab = B.fs('label'), txt = B.fs('text'), box = B.box, ein = B.f('einheit', '');
      const E = B.f('einheiten', B.t('Einheiten')), M = B.f('menge', B.t('Menge')), wunsch = GS.clamp(B.fn('top', 20), 1, 99);
      const pts = [[0, 0]]; let acc = 0; rows.forEach((x, i) => { acc += x.v; pts.push([(i + 1) / n, acc / tot]); });
      /* Gini als Fläche zwischen Diagonale und Kurve (Trapezregel), mal n/(n−1): So ergibt eine Einheit, die alles trägt, auch bei wenigen Einheiten 1 */
      let fl = 0; for (let i = 1; i < pts.length; i++) fl += (pts[i][0] - pts[i - 1][0]) * (pts[i][1] + pts[i - 1][1]) / 2; const gini = n > 1 ? GS.clamp((1 - 2 * fl) * n / (n - 1), 0, 1) : 0;
      /* Nur ganze Einheiten lassen sich hervorheben; genannt wird deshalb ihr tatsächlicher Anteil (1 von 4 sind 25 %, nicht 20 %) */
      const kTop = Math.max(1, Math.round(n * wunsch / 100)), top = Math.round(kTop / n * 100), topAnteil = GS.sum(rows.slice(n - kTop).map((x) => x.v)) / tot;
      const rechtsW = Math.min(box.w * 0.36, 520), x0 = box.x + GS.textW('100 %', sm, 400, T) + 26, x1 = box.x + box.w - rechtsW - 30, topY = box.y + 10, bot = box.y + box.h - sm * 3.2;
      const sz = Math.min(x1 - x0, bot - topY), xs = GS.lin(0, 1, x0, x0 + sz), ys = GS.lin(0, 1, bot, bot - sz);
      const pz = (v) => GS.mitEinheit(GS.fmt(v * 100, 0), '%');
      GS.wertAchse(B, ys, x0 - 8, [0, 0.25, 0.5, 0.75, 1], { fmt: pz }); GS.xWertAchse(B, xs, bot + 8, [0, 0.25, 0.5, 0.75, 1], { fmt: pz });
      B.line({ id: 'ax', role: 'achse', x1: x0 - 8, y1: bot + 8, x2: xs(1), y2: bot + 8, stroke: 'achse', sw: 2, st: 0, dim: false }); B.line({ id: 'ay', role: 'achse', x1: x0 - 8, y1: ys(1), x2: x0 - 8, y2: bot + 8, stroke: 'achse', sw: 2, st: 0, dim: false });
      GS.achsTitel(B, B.t('Anteil der {e} (aufsteigend sortiert)', { e: E }), xs(1), box.y + box.h - sm * 1.3, { id: 'xtitel', anchor: 'end' });
      const plan = B.plan === 'std';
      if (plan) { B.schritt(1, B.t('Gleichverteilung')); B.schritt(2, B.t('Lorenzkurve')); B.schritt(3, B.t('Konzentration')); }
      const kurve = pts.map((p) => [xs(p[0]), ys(p[1])]);
      /* Oberste x %: Fläche zuerst, damit Kurve und Gleichverteilung darüber sichtbar bleiben */
      const xa = xs(1 - kTop / n), ya = ys(1 - topAnteil);
      B.rect({ id: 'top:f', x: xa, y: ys(1), w: xs(1) - xa, h: ya - ys(1), fill: GS.mix(T.c.accent, T.c.bg, 0.85), st: plan ? 3 : 0, ef: 'einblenden', dl: 0.2, tip: GS.tip(B.t('Oberste {p}', { p: GS.mitEinheit(GS.fmt(top), '%') }), [kTop + ' ' + E, B.t('{p} der {m}', { p: pz(topAnteil), m: M })]) });
      B.path({ id: 'flaeche', segs: GS.P.fromPts([[xs(0), ys(0)]].concat(kurve, [[xs(1), ys(1)]]), true), fill: GS.mix(T.c.primary, T.c.bg, 0.78), st: plan ? 3 : 0, ef: 'einblenden', tip: GS.tip(B.t('Konzentration'), ['Gini ' + GS.fmt(gini, 2)]) });
      B.line({ id: 'gleich', x1: xs(0), y1: ys(0), x2: xs(1), y2: ys(1), stroke: 'lineStrong', sw: 2, dash: 'dash', st: plan ? 1 : 0, role: 'referenz', ef: 'zeichnen', tip: GS.tip(B.t('Gleichverteilung'), [B.t('Jede Einheit trägt gleich viel')]) });
      B.text({ id: 'gleich:t', x: xs(0.5) + 10, y: ys(0.5) - sm * 1.5, text: B.t('Gleichverteilung'), size: sm, color: 'muted', st: plan ? 1 : 0, role: 'referenz' });
      B.poly({ id: 'kurve', pts: kurve, stroke: 'primary', sw: 5, st: plan ? 2 : 0, ef: 'zeichnen', cap: 'round', tip: GS.tip(B.t('Lorenzkurve'), [B.t('{m} kumuliert', { m: M })]) });
      rows.forEach((x, i) => B.circle({ id: 'hit:' + i, cx: kurve[i + 1][0], cy: kurve[i + 1][1], r: 14, hit: true, st: plan ? 2 : 0, tip: GS.tip(x.n, [fz(x.v, GS.decFor([x.v]), ein) + ' (' + pz(x.v / tot) + ')', B.t('bis hier {p} der {m}', { p: pz(pts[i + 1][1]), m: M })]), bind: GS.D.cellBind(x.r, B, 'wert') }));
      /* Oberste x %: Beschriftung und Hilfslinien */
      B.text({ id: 'top:t', x: xa - 8, y: ya - sm * 2.8, anchor: 'end', text: B.t('oberste {p} der {e}:\n{a} von {h} {m}', { p: GS.mitEinheit(GS.fmt(top), '%'), e: E, a: pz(topAnteil), h: GS.mitEinheit(GS.fmt(100, 0), '%'), m: M }), size: sm, weight: 700, color: 'accentText', align: 'right', st: plan ? 3 : 0, role: 'referenz', dl: 0.3 });
      B.line({ id: 'top:x', x1: xa, y1: ys(0), x2: xa, y2: ys(1), stroke: 'accent', sw: 2, dash: 'fein', st: plan ? 3 : 0, role: 'referenz', dl: 0.2 });
      B.line({ id: 'top:y', x1: xs(0), y1: ya, x2: xs(1), y2: ya, stroke: 'accent', sw: 2, dash: 'fein', st: plan ? 3 : 0, role: 'referenz', dl: 0.2 });
      /* Kennzahlen rechts */
      const rx = x1 + 60, rw = box.x + box.w - rx, big = B.fs('zahl');
      B.text({ id: 'gini:l', x: rx, y: topY, w: rw, text: B.t('Gini-Koeffizient'), size: lab, color: 'muted', st: plan ? 3 : 0 });
      B.text({ id: 'gini:v', x: rx, y: topY + lab * 1.4, w: rw, text: GS.fmt(gini, 2), size: big, weight: 700, color: 'primary', st: plan ? 3 : 0, ef: 'zaehlen', zahl: { wert: gini, dec: 2 }, dl: 0.2 });
      B.text({ id: 'gini:e', x: rx, y: topY + lab * 1.4 + big * 1.25, w: rw, text: B.t('0 = alle gleich, 1 = eine Einheit trägt alles.') + ' ' + (gini >= 0.6 ? B.t('Stark konzentriert.') : gini >= 0.35 ? B.t('Mittel konzentriert.') : B.t('Gleichmäßig verteilt.')), size: sm, color: 'muted', st: plan ? 3 : 0, maxLines: 3, dl: 0.3 });
      const y2 = topY + lab * 1.4 + big * 1.25 + sm * 3.9 + 20, topL = B.t('Oberste {p} der {e} ({k} von {n})', { p: GS.mitEinheit(GS.fmt(top), '%'), e: E, k: kTop, n });
      B.text({ id: 'top:l', x: rx, y: y2, w: rw, text: topL, size: lab, color: 'muted', st: plan ? 3 : 0, maxLines: 2, dl: 0.3 });
      B.text({ id: 'top:v', x: rx, y: y2 + lab * 1.4 * Math.min(2, B.mass(topL, lab, 400, rw).lines), w: rw, text: gross(M) + ': ' + pz(topAnteil), size: txt, weight: 700, st: plan ? 3 : 0, ef: 'zaehlen', zahl: { wert: topAnteil * 100, dec: 0, praefix: gross(M) + ': ', suffix: GS.einheitSuffix('%') }, dl: 0.4, maxLines: 2 });
      const y3 = y2 + lab * 2.8 + txt * 2.6 + 14;
      B.text({ id: 'rest:v', x: rx, y: y3, w: rw, text: B.t('Die übrigen {p} der {e} tragen {a}.', { p: GS.mitEinheit(GS.fmt(100 - top), '%'), e: E, a: pz(1 - topAnteil) }), size: sm, color: 'text', st: plan ? 3 : 0, maxLines: 2, dl: 0.5 });
      B.text({ id: 'sum', x: rx, y: Math.min(bot - sm * 1.3, y3 + sm * 3), w: rw, text: B.t('Summe {s} über {n} {e}', { s: fz(tot, GS.decFor([tot]), ein), n, e: E }), size: sm, color: 'muted', st: 0, maxLines: 2 });
    }
  });

  /* ================================================================ 145 Paarweise Zusammenhänge (Streumatrix) */
  const pearson = (a, b) => { const n = Math.min(a.length, b.length); if (n < 2) return 0; const ma = mittel(a), mb = mittel(b); let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (a[i] - ma) * (b[i] - mb); sx += (a[i] - ma) * (a[i] - ma); sy += (b[i] - mb) * (b[i] - mb); } return sx && sy ? sxy / Math.sqrt(sx * sy) : 0; };
  GS.modul({
    key: 'streumatrix', gruppe: 'verteilung', name: 'Paarweise Zusammenhänge (Streumatrix)', symbol: 'daten',
    kurz: 'Bis zu vier Merkmale gegeneinander: unten links Streudiagramme je Paar, oben rechts der Korrelationskoeffizient in Farbe und Zahl, auf der Diagonalen das Merkmal mit Spanne.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'hebe', typ: 'text', label: 'Fall hervorheben (Name)', std: '' }],
    plaene: [['std', 'Merkmale, Streuung, Koeffizienten'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Angriffsfläche hängt eng mit den Vorfällen zusammen, alle anderen Paare nur mäßig', untertitel: 'Zwölf Anwendungen mit vier Merkmalen; r = Korrelationskoeffizient nach Pearson', quelle: 'Anwendungsinventar und Vorfallregister, Beispieldaten',
      felder: { hebe: 'Kundenportal' },
      daten: { spalten: [{ k: 'name', label: 'Anwendung', typ: 'text' }, { k: 'alter', label: 'Alter in Jahren', typ: 'zahl' }, { k: 'flaeche', label: 'Angriffsfläche', typ: 'zahl' }, { k: 'nutzer', label: 'Nutzer in Tsd.', typ: 'zahl' }, { k: 'vorfaelle', label: 'Vorfälle 2026', typ: 'zahl' }],
        zeilen: [['Kundenportal', 4, 86, 9.0, 14], ['Depotverwaltung', 14, 72, 2.4, 11], ['Handelssystem', 11, 44, 0.3, 6], ['Datenplattform', 3, 63, 0.6, 7], ['Personalsystem', 9, 34, 1.8, 2], ['Wiki', 6, 58, 3.0, 4], ['Reisekosten', 8, 28, 2.6, 1], ['Archiv', 19, 16, 0.2, 1], ['CRM', 7, 70, 1.5, 9], ['Zahlungsverkehr', 16, 52, 0.4, 8], ['Intranet', 5, 40, 4.1, 3], ['E-Mail-Gateway', 2, 90, 9.6, 12]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = B.reihen().slice(0, 4); if (!rows.length || R.length < 2) return B.warnung('Mindestens zwei Zahlenspalten nötig.');
      const k = R.length, V = R.map((s) => rows.map((r) => GS.zahlLesen(r[s.k]))), da = V.map((v) => v.filter((x) => x != null)), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      const hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), rows.map((r) => String(r.name || '')));
      const sz = Math.min(box.w, box.h - sm * 1.8), gap = 10, cell = (sz - gap * (k - 1)) / k, ox = box.x + (box.w - sz) / 2, oy = box.y;
      const plan = B.plan === 'std'; if (plan) { B.schritt(1, B.t('Merkmale')); B.schritt(2, B.t('Streuung je Paar')); B.schritt(3, B.t('Korrelationen')); }
      B.luecke(GS.sum(da.map((d) => rows.length - d.length)));
      /* je Paar zählen nur Zeilen mit beiden Werten; unter drei gibt es keine Aussage (null) */
      const paar = (i, j) => { const q = GS.range(rows.length).filter((z) => V[i][z] != null && V[j][z] != null); return q.length < 3 && q.length < rows.length ? null : pearson(q.map((z) => V[i][z]), q.map((z) => V[j][z])); };
      const sk = da.map((v) => { const [lo, hi] = GS.nice(GS.min(v), GS.max(v), 4); return { lo, hi }; });
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
        const x = ox + j * (cell + gap), y = oy + i * (cell + gap);
        if (i === j) {
          const base = { st: plan ? 1 : 0, ord: i, grp: 'm' + i };
          B.rect(Object.assign({ id: 'd:' + i, x, y, w: cell, h: cell, fill: 'panel2', rx: 4 }, base));
          B.text(Object.assign({ id: 'd:' + i + ':t', x: x + 12, y: y + 12, w: cell - 24, h: cell * 0.6, text: R[i].label, size: lab, weight: 700, color: 'title', va: 'middle', align: 'center', maxLines: 3 }, base));
          B.text(Object.assign({ id: 'd:' + i + ':s', x: x + 12, y: y + cell - sm * 2.7, w: cell - 24, text: B.t('{a} bis {b}', { a: da[i].length ? GS.fmt(GS.min(da[i]), GS.decFor(da[i])) : '–', b: da[i].length ? GS.fmt(GS.max(da[i]), GS.decFor(da[i])) : '–' }), size: sm, color: 'muted', align: 'center', maxLines: 2, dl: 0.2 }, base));
        } else if (i > j) {
          /* Streudiagramm: x = Merkmal j, y = Merkmal i */
          const base = { st: plan ? 2 : 0, ord: i * k + j, grp: 'p' + i + j, tip: GS.tip(B.t('{a} gegen {b}', { a: R[j].label, b: R[i].label }), ['r = ' + (paar(j, i) == null ? '–' : GS.fmt(paar(j, i), 2))]) };
          B.rect(Object.assign({ id: 's:' + i + j, x, y, w: cell, h: cell, fill: 'bg', stroke: 'line', sw: 1.5, rx: 4 }, base));
          const xs = GS.lin(sk[j].lo, sk[j].hi, x + 14, x + cell - 14), ys = GS.lin(sk[i].lo, sk[i].hi, y + cell - 14, y + 14);
          rows.forEach((r, ri) => { if (V[j][ri] == null || V[i][ri] == null) return; const hl = hebe && String(r.name) === hebe; B.circle(Object.assign({ id: 's:' + i + j + ':' + ri, cx: xs(V[j][ri]), cy: ys(V[i][ri]), r: hl ? 9 : 6, fill: hl ? T.c.accent : (hebe ? GS.mix(T.c.primary, T.c.bg, 0.4) : T.c.primary), stroke: hl ? T.c.text : null, sw: hl ? 2 : 0, ef: 'wachsen', wvon: 0, dl: ri * 0.02, tip: GS.tip(String(r.name || ''), [R[j].label + ': ' + GS.fmt(V[j][ri]), R[i].label + ': ' + GS.fmt(V[i][ri])]) }, base)); });
        } else {
          const r = paar(j, i);
          if (r == null) { B.rect({ id: 'r:' + i + j, x, y, w: cell, h: cell, fill: 'panel2', rx: 4, st: plan ? 3 : 0 }); B.text({ id: 'r:' + i + j + ':v', x, y, w: cell, h: cell, text: 'r = –', size: lab, color: 'muted', align: 'center', va: 'middle', st: plan ? 3 : 0 }); continue; }
          const f = Math.abs(r), col = r >= 0 ? GS.mix(T.c.bg, T.c.primary, 0.15 + 0.85 * f) : GS.mix(T.c.bg, T.c.neg, 0.15 + 0.85 * f);
          const base = { st: plan ? 3 : 0, ord: i * k + j, grp: 'p' + j + i, kat: GS.korrStaerke(r), tip: GS.tip(B.t('{a} und {b}', { a: R[i].label, b: R[j].label }), ['r = ' + GS.fmt(r, 2), B.t({ stark: 'starker Zusammenhang', mittel: 'mittlerer Zusammenhang', schwach: 'schwacher Zusammenhang' }[GS.korrStaerke(r)])]) };
          B.rect(Object.assign({ id: 'r:' + i + j, x, y, w: cell, h: cell, fill: col, rx: 4, ef: 'wachsen', ori: 'mitte', wvon: 0.4 }, base));
          B.text(Object.assign({ id: 'r:' + i + j + ':v', x, y: y + cell * 0.18, w: cell, h: cell * 0.4, text: 'r = ' + GS.fmt(r, 2), size: B.fs(Math.min(44, cell * 0.2)), weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', ef: 'zaehlen', zahl: { wert: r, dec: 2, praefix: 'r = ' }, dl: 0.2 }, base));
          B.text(Object.assign({ id: 'r:' + i + j + ':w', x: x + 10, y: y + cell * 0.62, w: cell - 20, text: r < 0 ? B.t('{s}, gegenläufig', { s: B.t(GS.korrStaerke(r)) }) : B.t(GS.korrStaerke(r)), size: sm, color: GS.auf(col, T), align: 'center', maxLines: 2, dl: 0.3 }, base));
        }
      }
      B.text({ id: 'hinweis', x: box.x, y: box.y + box.h - sm * 1.3, w: box.w, text: (hebe ? B.t('Hervorgehoben: {h}.', { h: hebe }) + ' ' : '') + B.t('Unten links Streudiagramme, oben rechts Korrelation r von −1 bis 1.'), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1, align: 'center' });
    }
  });

  /* ================================================================ 146 Drei Anteile im Dreieck (Ternär) */
  GS.modul({
    key: 'dreieck', gruppe: 'verteilung', name: 'Drei Anteile im Dreieck (Ternärdiagramm)', symbol: 'abwaegung',
    kurz: 'Zusammensetzungen aus drei Teilen, die zusammen 100 % ergeben, als Punkte im Dreieck; Ecken sind die reinen Formen, Rasterlinien je 20 %. Zeigt Mischungen und Ausreißer.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'a', label: 'Anteil A', typ: 'zahl' }, { k: 'b', label: 'Anteil B', typ: 'zahl' }, { k: 'c', label: 'Anteil C', typ: 'zahl' }], pflicht: ['a', 'b', 'c'] },
    felder: [{ k: 'hebe', typ: 'text', label: 'Fall hervorheben (Name)', std: '' }, { k: 'ziel', typ: 'strs', label: 'Zielmischung (A;B;C in %)', std: '' }, { k: 'groesse', typ: 'bool', label: 'Punktgröße nach Summe', std: true }],
    plaene: [['std', 'Dreieck, Punkte, Ziel'], ['einzeln', 'Ein Fall je Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier Bereiche investieren fast nur in Prävention, Reaktion bleibt überall unter einem Fünftel', untertitel: 'Sicherheitsbudget je Bereich 2026 nach Prävention, Erkennung und Reaktion in %; Größe = Budget in Mio. Euro', quelle: 'Budgetplanung, Beispieldaten',
      felder: { hebe: 'Kundenportal', ziel: '50;30;20' },
      daten: { spalten: [{ k: 'name', label: 'Bereich', typ: 'text' }, { k: 'a', label: 'Prävention', typ: 'zahl' }, { k: 'b', label: 'Erkennung', typ: 'zahl' }, { k: 'c', label: 'Reaktion', typ: 'zahl' }],
        zeilen: [['Kundenportal', 3.1, 2.4, 1.2], ['Kernbank', 6.8, 1.2, 0.9], ['Zahlungsverkehr', 4.0, 1.8, 1.1], ['Vertrieb', 2.2, 1.1, 0.3], ['Zentrale Dienste', 1.9, 0.4, 0.7], ['Datenplattform', 1.4, 1.9, 0.4], ['Tochtergesellschaften', 2.6, 0.3, 0.2], ['Personal', 0.9, 0.5, 0.5]] }
    },
    build(g, B) {
      const T = B.T, sp = B.spalten(), alle = B.zeilen(), rows = alle.filter((r) => !['a', 'b', 'c'].some((k) => GS.num(r[k]) < 0)); GS.D.meldeNegative(B, GS.sum(alle.map((r) => ['a', 'b', 'c'].filter((k) => GS.num(r[k]) < 0).length))); if (!rows.length) return B.warnung('Keine Daten.');
      const L = ['a', 'b', 'c'].map((k) => (sp.find((s) => s.k === k) || { label: k.toUpperCase() }).label), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      const P = rows.map((r) => { const a = Math.max(0, GS.num(r.a)), b = Math.max(0, GS.num(r.b)), c = Math.max(0, GS.num(r.c)), s = a + b + c || 1; return { r, n: String(r.name || ''), a: a / s, b: b / s, c: c / s, s: a + b + c }; });
      const hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), P.map((p) => p.n));
      const H = Math.min(box.h - lab * 5.8, (box.w - 2 * lab * 8) * Math.sqrt(3) / 2), side = H / (Math.sqrt(3) / 2), cx = box.x + box.w / 2, yb = box.y + lab * 2.9 + H, yt = yb - H;
      const A = [cx, yt], Bp = [cx - side / 2, yb], C = [cx + side / 2, yb];     /* A oben, B unten links, C unten rechts */
      const pos = (a, b, c) => [a * A[0] + b * Bp[0] + c * C[0], a * A[1] + b * Bp[1] + c * C[1]];
      const plan = B.plan === 'std'; if (plan) { B.schritt(1, B.t('Positionen')); B.schritt(2, B.t('Zielmischung')); }
      B.poly({ id: 'dreieck', pts: [A, Bp, C], closed: true, fill: 'panel3', stroke: 'lineStrong', sw: 2, st: 0, dim: false, role: 'raster' });
      [0.2, 0.4, 0.6, 0.8].forEach((f, i) => { /* Linien konstanten Anteils je Ecke */
        B.line({ id: 'ga:' + i, x1: pos(f, 1 - f, 0)[0], y1: pos(f, 1 - f, 0)[1], x2: pos(f, 0, 1 - f)[0], y2: pos(f, 0, 1 - f)[1], stroke: 'bg', sw: 2, st: 0, dim: false, role: 'raster' });
        B.line({ id: 'gb:' + i, x1: pos(1 - f, f, 0)[0], y1: pos(1 - f, f, 0)[1], x2: pos(0, f, 1 - f)[0], y2: pos(0, f, 1 - f)[1], stroke: 'bg', sw: 2, st: 0, dim: false, role: 'raster' });
        B.line({ id: 'gc:' + i, x1: pos(1 - f, 0, f)[0], y1: pos(1 - f, 0, f)[1], x2: pos(0, 1 - f, f)[0], y2: pos(0, 1 - f, f)[1], stroke: 'bg', sw: 2, st: 0, dim: false, role: 'raster' });
        B.text({ id: 'gat:' + i, x: pos(f, 1 - f, 0)[0] - 10, y: pos(f, 1 - f, 0)[1], anchor: 'end', vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(f * 100, 0), '%'), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' });
      });
      const eckW = lab * 9, hundert = '\n' + GS.mitEinheit(GS.fmt(100, 0), '%');
      B.text({ id: 'eck:a', x: A[0] - eckW / 2, y: yt - lab * 2.8, w: eckW, text: L[0] + hundert, size: lab, weight: 700, align: 'center', st: 0, dim: false, maxLines: 2 });
      B.text({ id: 'eck:b', x: Bp[0] - eckW * 0.7, y: yb + 10, w: eckW, text: L[1] + hundert, size: lab, weight: 700, align: 'center', st: 0, dim: false, maxLines: 2 });
      B.text({ id: 'eck:c', x: C[0] - eckW * 0.3, y: yb + 10, w: eckW, text: L[2] + hundert, size: lab, weight: 700, align: 'center', st: 0, dim: false, maxLines: 2 });
      const sums = P.map((p) => p.s), smax = GS.max(sums) || 1, gr = B.fb('groesse', true) && GS.max(sums) > GS.min(sums) * 1.05;
      const rad = (p) => (gr ? Math.max(8, Math.sqrt(p.s / smax) * Math.min(side * 0.07, 44)) : 11);
      const belegt = [0.2, 0.4, 0.6, 0.8].map((f) => { const q = pos(f, 1 - f, 0); return { x: q[0] - 70, y: q[1] - sm * 0.7, w: 70, h: sm * 1.4 }; });
      const zl = GS.nums(B.f('ziel', '')); if (zl.length === 3 && GS.sum(zl) > 0) { const q = pos(zl[0] / GS.sum(zl), zl[1] / GS.sum(zl), zl[2] / GS.sum(zl)); belegt.push({ x: q[0] - 18, y: q[1] - 18, w: 36 + GS.textW(B.t('Ziel {z}', { z: '00 / 00 / 00' }), sm, 700, T) + 10, h: 36 }); }
      /* erster freier Platz; ist keiner frei, der mit der kleinsten Überdeckung (statt still über der Zielbeschriftung) */
      const ueber = (b) => GS.sum(belegt.map((p) => Math.max(0, Math.min(b.x + b.w, p.x + p.w) - Math.max(b.x, p.x)) * Math.max(0, Math.min(b.y + b.h, p.y + p.h) - Math.max(b.y, p.y))));
      const platz = (kand) => { const imBild = kand.filter((b) => b.x >= box.x && b.y >= box.y && b.x + b.w <= box.x + box.w && b.y + b.h <= box.y + box.h), k = imBild.find((b) => S.frei(belegt, b)) || imBild.slice().sort((a, b) => ueber(a) - ueber(b))[0] || kand[0]; belegt.push(k); return k; };
      P.slice().sort((a, b) => b.s - a.s).forEach((p, i) => {
        const q = pos(p.a, p.b, p.c), hl = hebe ? hebe === p.n : true, r = rad(p), st = B.plan === 'einzeln' ? i + 1 : (plan ? 1 : 0); if (B.plan === 'einzeln') B.schritt(i + 1, p.n);
        const base = { st, ord: i, kat: p.n, grp: 'p' + i, tip: GS.tip(p.n, [L[0] + ' ' + GS.mitEinheit(GS.fmt(p.a * 100, 0), '%'), L[1] + ' ' + GS.mitEinheit(GS.fmt(p.b * 100, 0), '%'), L[2] + ' ' + GS.mitEinheit(GS.fmt(p.c * 100, 0), '%'), gr ? B.t('Summe {s}', { s: GS.fmt(p.s, GS.decFor([p.s])) }) : null]), bind: GS.D.cellBind(p.r, B, 'name') };
        B.circle(Object.assign({ id: 'pt:' + p.n, cx: q[0], cy: q[1], r, fill: hl ? (hebe ? T.c.accent : T.c.primary) : GS.mix(T.c.primary, T.c.bg, 0.45), op: 0.9, stroke: 'bg', sw: 2, ef: 'wachsen', wvon: 0 }, base));
        const w = GS.textW(p.n, sm, hl && hebe ? 700 : 400, T) + 8, h = sm * 1.25, k = S.umMarke(q[0], q[1], r + 2, w, h, ['r', 'l', 'o', 'u']), bb = platz(k);
        B.text(Object.assign({ id: 'ptl:' + p.n, x: bb.x, y: bb.y, w, text: p.n, size: sm, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', align: 'center', ef: 'einblenden', dl: 0.2 }, base, { bind: undefined }));
      });
      const z = GS.nums(B.f('ziel', '')); if (z.length === 3 && GS.sum(z) > 0) {
        const s = GS.sum(z), q = pos(z[0] / s, z[1] / s, z[2] / s), st = plan ? 2 : 0;
        B.poly({ id: 'ziel', pts: [[q[0], q[1] - 16], [q[0] + 16, q[1]], [q[0], q[1] + 16], [q[0] - 16, q[1]]], closed: true, fill: 'bg', stroke: 'text', sw: 3, st, role: 'referenz', ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('Zielmischung'), z.map((v, i) => L[i] + ' ' + GS.mitEinheit(GS.fmt(v / s * 100, 0), '%'))) });
        B.text({ id: 'ziel:t', x: q[0] + 22, y: q[1] - sm * 0.65, text: B.t('Ziel {z}', { z: z.map((v) => GS.fmt(v / s * 100, 0)).join(' / ') }), size: sm, weight: 700, color: 'text', fill: T.c.bg, st, role: 'referenz', dl: 0.2 });
      }
    }
  });

  /* ================================================================ 147 Zusammenhang mit Trendlinie und Residuen */
  GS.modul({
    key: 'regression', gruppe: 'verteilung', name: 'Zusammenhang mit Trendlinie und Residuen', symbol: 'kennzahl',
    kurz: 'Streuung zweier Größen mit Ausgleichsgerade nach kleinsten Quadraten, Geradengleichung, Bestimmtheitsmaß, Residuen als Striche und Band der Streuung. Zeigt, wie viel ein Zusammenhang erklärt.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'x', label: 'X-Wert', typ: 'zahl' }, { k: 'y', label: 'Y-Wert', typ: 'zahl' }], pflicht: ['x', 'y'] },
    felder: [F.xTitel, F.yTitel, F.xEinheit, F.yEinheit, { k: 'residuen', typ: 'bool', label: 'Residuen zeigen', std: true }, { k: 'band', typ: 'bool', label: 'Streuband (± eine Standardabweichung)', std: true }, { k: 'beschriften', typ: 'bool', label: 'Punkte beschriften', std: true }],
    plaene: [['std', 'Punkte, Trend, Residuen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Jede zehn Prozentpunkte mehr Schulungsquote senken die Klickrate um gut zwei Punkte', untertitel: 'Bereiche nach Schulungsquote und Klickrate in Phishing-Übungen 2026, in %; Gerade nach kleinsten Quadraten', quelle: 'Awareness-Programm, Beispieldaten',
      felder: { xTitel: 'Schulungsquote in %', yTitel: 'Klickrate in %', xEinheit: '%', yEinheit: '%' },
      daten: { spalten: [{ k: 'name', label: 'Bereich', typ: 'text' }, { k: 'x', label: 'Schulungsquote', typ: 'zahl' }, { k: 'y', label: 'Klickrate', typ: 'zahl' }],
        zeilen: [['Kundenportal', 92, 4.1], ['Kernbank', 88, 6.2], ['Zahlungsverkehr', 81, 7.0], ['Vertrieb', 64, 12.8], ['Zentrale Dienste', 71, 9.4], ['Datenplattform', 95, 5.5], ['Tochter Nord', 52, 15.1], ['Tochter Süd', 58, 11.9], ['Personal', 77, 10.8], ['Marketing', 46, 17.6], ['Einkauf', 69, 8.1], ['Revision', 98, 3.0]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (rows.length < 3) return B.warnung('Mindestens drei Punkte nötig.');
      const P = rows.map((r) => ({ r, n: String(r.name || ''), x: GS.num(r.x), y: GS.num(r.y) })), X = P.map((p) => p.x), Y = P.map((p) => p.y), sm = B.fs('klein'), lab = B.fs('label'), box = B.box;
      const xe = B.f('xEinheit', ''), ye = B.f('yEinheit', ''), mx = mittel(X), my = mittel(Y);
      let sxy = 0, sxx = 0; P.forEach((p) => { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) * (p.x - mx); });
      const b1 = sxx ? sxy / sxx : 0, b0 = my - b1 * mx, fit = (x) => b0 + b1 * x;
      const res = P.map((p) => p.y - fit(p.x)), sse = GS.sum(res.map((e) => e * e)), sst = GS.sum(Y.map((y) => (y - my) * (y - my))), r2 = sst ? GS.clamp(1 - sse / sst, 0, 1) : 0, se = Math.sqrt(sse / Math.max(1, P.length - 2));
      const infoW = Math.min(box.w * 0.3, 440);
      const xr = GS.max(X) - GS.min(X) || 1, yAll = Y.concat(Y.map((y, i) => fit(X[i]) + se), Y.map((y, i) => fit(X[i]) - se)), yr = GS.max(yAll) - GS.min(yAll) || 1;
      const A = achsen(B, X, yAll, { rechts: infoW + 30, xlo: GS.min(X) >= 0 ? Math.max(0, GS.min(X) - xr * 0.12) : GS.min(X) - xr * 0.12, xhi: GS.max(X) + xr * 0.08, ylo: GS.min(yAll) >= 0 ? Math.max(0, GS.min(yAll) - yr * 0.1) : GS.min(yAll) - yr * 0.1, yhi: GS.max(yAll) + yr * 0.08 });
      const plan = B.plan === 'std'; if (plan) { B.schritt(1, B.t('Punkte')); B.schritt(2, B.t('Trendlinie')); B.schritt(3, B.t('Residuen und Streuung')); }
      /* Gerade auf den Zeichenbereich beschneiden */
      const clip = (off) => { let xa = A.xlo, xb = A.xhi; const yv = (x) => fit(x) + off; const bnd = (x) => { const y = yv(x); return y < A.ylo ? (A.ylo - b0 - off) / (b1 || 1e-9) : y > A.yhi ? (A.yhi - b0 - off) / (b1 || 1e-9) : x; }; if (b1) { xa = GS.clamp(bnd(xa), A.xlo, A.xhi); xb = GS.clamp(bnd(xb), A.xlo, A.xhi); } return [xa, xb]; };
      const [xa, xb] = clip(0), [xo0, xo1] = clip(se), [xu0, xu1] = clip(-se);
      const cy = (x, off) => A.ys(GS.clamp(fit(x) + off, A.ylo, A.yhi));
      if (B.fb('band', true)) B.path({ id: 'band', segs: GS.P.fromPts([[A.xs(xo0), cy(xo0, se)], [A.xs(xo1), cy(xo1, se)], [A.xs(xu1), cy(xu1, -se)], [A.xs(xu0), cy(xu0, -se)]], true), fill: GS.mix(T.c.primary, T.c.bg, 0.82), st: plan ? 3 : 0, ef: 'einblenden', tip: GS.tip(B.t('Streuband'), [B.t('± {v} um die Gerade', { v: ye === '%' ? B.t('{v} Pkt.', { v: GS.fmt(se, GS.decFor([se])) }) : fz(se, GS.decFor([se]), ye) })]) });
      const belegt = [];
      P.forEach((p, i) => {
        const cx = A.xs(p.x), cy = A.ys(p.y), base = { st: plan ? 1 : 0, ord: i, kat: p.n, grp: 'p' + i, tip: GS.tip(p.n, [(B.f('xTitel', '') || 'X') + ': ' + fz(p.x, GS.decFor([p.x]), xe), (B.f('yTitel', '') || 'Y') + ': ' + fz(p.y, GS.decFor([p.y]), ye), B.t('Residuum {v}', { v: GS.fmtS(res[i], 1) })]), bind: GS.D.cellBind(p.r, B, 'name') };
        if (B.fb('residuen', true)) B.line(Object.assign({ id: 'res:' + i, x1: cx, y1: cy, x2: cx, y2: A.ys(fit(p.x)), stroke: Math.abs(res[i]) > se ? 'neg' : 'muted', sw: 2, dash: 'fein', ef: 'zeichnen', dl: 0.1 * i }, base, { st: plan ? 3 : 0 }));
        B.circle(Object.assign({ id: 'pt:' + p.n, cx, cy, r: 9, fill: 'primary', stroke: 'bg', sw: 2, ef: 'wachsen', wvon: 0, dl: i * 0.04 }, base));
        if (B.fb('beschriften', true) && P.length <= 24) { const w = GS.textW(p.n, sm, 400, T) + 6, h = sm * 1.25, bb = S.platziere(belegt, S.umMarke(cx, cy, 11, w, h, ['r', 'l', 'o', 'u']), { x: A.x0, y: A.top - h, w: A.x1 - A.x0, h: A.bot - A.top + 2 * h });
          B.text(Object.assign({ id: 'ptl:' + p.n, x: bb.x, y: bb.y, w, text: p.n, size: sm, color: 'text', align: 'center', ef: 'einblenden', dl: 0.3 }, base, { bind: undefined })); }
      });
      B.line({ id: 'trend', x1: A.xs(xa), y1: A.ys(fit(xa)), x2: A.xs(xb), y2: A.ys(fit(xb)), stroke: 'accent', sw: 4, st: plan ? 2 : 0, ef: 'zeichnen', tip: GS.tip(B.t('Trendlinie'), ['y = ' + GS.fmt(b0, 2) + (b1 < 0 ? ' − ' : ' + ') + GS.fmt(Math.abs(b1), 3) + ' · x', 'R² = ' + GS.fmt(r2, 2)]) });
      /* Kennzahlen rechts */
      const ix = A.x1 + 30, iw = box.x + box.w - ix, big = B.fs('zahl'); let y = A.top;
      B.text({ id: 'r2:l', x: ix, y, w: iw, text: B.t('Bestimmtheitsmaß R²'), size: lab, color: 'muted', st: plan ? 2 : 0 }); y += lab * 1.4;
      B.text({ id: 'r2:v', x: ix, y, w: iw, text: GS.fmt(r2, 2), size: big, weight: 700, color: 'primary', st: plan ? 2 : 0, ef: 'zaehlen', zahl: { wert: r2, dec: 2 }, dl: 0.2 }); y += big * 1.25;
      /* Bezeichnungen im Satz ohne „in %“; im Englischen klein, am Satzanfang groß */
      const xN = ohneEinheit(B.f('xTitel', '') || 'X'), yN = ohneEinheit(B.f('yTitel', '') || 'Y');
      B.text({ id: 'r2:e', x: ix, y, w: iw, text: B.t('{p} der Streuung von {y} erklärt der Zusammenhang mit {x}.', { p: GS.mitEinheit(GS.fmt(r2 * 100, 0), '%'), y: kleinEn(yN), x: kleinEn(xN), X: gross(xN) }), size: sm, color: 'muted', st: plan ? 2 : 0, maxLines: 3, dl: 0.3 }); y += sm * 3.9 + 16;
      B.text({ id: 'gl:l', x: ix, y, w: iw, text: B.t('Gerade'), size: lab, color: 'muted', st: plan ? 2 : 0 }); y += lab * 1.4;
      B.text({ id: 'gl:v', x: ix, y, w: iw, text: 'y = ' + GS.fmt(b0, 2) + (b1 < 0 ? ' − ' : ' + ') + GS.fmt(Math.abs(b1), 3) + ' · x', size: lab, weight: 700, st: plan ? 2 : 0, maxLines: 2, dl: 0.3 }); y += lab * 1.4 + 6;
      /* Prozent gegen Prozent: die Steigung ist eine Änderung in Prozentpunkten, keine relative Änderung */
      const gv = ye === '%' ? B.t('{v} Prozentpunkte', { v: GS.fmtS(b1, 2) }) : GS.mitEinheit(GS.fmtS(b1, 2), ye), gw = { x: kleinEn(xN), y: kleinEn(yN), v: gv };
      B.text({ id: 'gl:e', x: ix, y, w: iw, text: xe === '%' ? B.t('{y}: {v} je Prozentpunkt {x}.', Object.assign({ Y: gross(yN) }, gw)) : B.t('Je Einheit {x} ändert sich {y} um {v}.', gw), size: sm, color: 'text', st: plan ? 2 : 0, maxLines: 3, dl: 0.4 }); y += sm * 3.9 + 16;
      B.text({ id: 'se:l', x: ix, y, w: iw, text: B.t('Streuung um die Gerade'), size: lab, color: 'muted', st: plan ? 3 : 0 }); y += lab * 1.4;
      B.text({ id: 'se:v', x: ix, y, w: iw, text: B.t('± {v}, {a} von {n} außerhalb', { v: ye === '%' ? B.t('{v} Pkt.', { v: GS.fmt(se, GS.decFor([se]) || 1) }) : fz(se, GS.decFor([se]) || 1, ye), a: res.filter((e) => Math.abs(e) > se).length, n: P.length }), size: lab, weight: 700, st: plan ? 3 : 0, maxLines: 2, dl: 0.3 });
    }
  });
})();
