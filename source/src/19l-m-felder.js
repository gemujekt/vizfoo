/* vizfoo · Bausteine für die Themenfelder Betrieb und Nachhaltigkeit */
'use strict';

(() => {
  const E = GS.E, X = GS.TF = {};
  X.F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  X.fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  X.fs = (v, dec, ein) => GS.mitEinheit(GS.fmtS(v, dec), ein);
  /* Einstieg: Größen und Schritte; st(k) ist beim Plan „Alles auf einmal“ immer 0 */
  X.an = (B) => {
    const alles = B.plan === 'alles';
    return { T: B.T, lab: B.fs('label'), sm: B.fs('klein'), gr: B.fs('text'), alles, st: (k) => (alles ? 0 : k), schritte: (...t) => { if (!alles) t.forEach((x, i) => B.schritt(i + 1, B.t(x))); } };
  };
  /* Kernsatz unten; gibt die verbleibende Fläche zurück */
  X.kern = (B, text, st) => { const b = B.box, h = E.kernH(B, text, b.w); E.kern(B, 'kern', b.x, b.y + b.h - h, b.w, text, { st, dim: false }); return { x: b.x, y: b.y, w: b.w, h: b.h - h - 28 }; };
  X.tx = (B, id, x, y, text, o) => B.text(Object.assign({ id, x, y, text: String(text), size: B.fs('klein'), ef: 'einblenden', maxLines: 1 }, o || {}));
  /* Beschriftungen an einer Achse ausdünnen, bis sie sich nicht mehr berühren: liefert die Nummern, die Platz haben.
     Jede zweite, jede dritte … bleibt; o.letzte hält den letzten Eintrag, etwa den aktuellen Monat */
  X.duenn = (B, xs, texte, size, o) => {
    o = o || {}; const n = xs.length, br = texte.map((t) => GS.textW(String(t), size, o.weight || 400, B.T) + (o.luft != null ? o.luft : size * 0.5));
    for (let k = 1; k <= n; k++) { const L = []; for (let i = o.letzte ? (n - 1) % k : 0; i < n; i += k) L.push(i); if (L.every((i, j) => !j || Math.abs(xs[i] - xs[L[j - 1]]) >= (br[i] + br[L[j - 1]]) / 2)) return new Set(L); }
    return new Set(n ? [0] : []);
  };
  /* waagerechtes Raster mit Beschriftung links */
  X.raster = (B, Y, ticks, x0, x1, o) => {
    o = o || {}; const id = o.id || 'g', dec = o.dec != null ? o.dec : GS.decFor(ticks), eng = ticks.length > 1 ? Math.abs(Y(ticks[1]) - Y(ticks[0])) : 1e9, jede = Math.max(1, Math.ceil(B.fs('klein') * 1.15 / Math.max(1, eng)));
    ticks.forEach((t, i) => {
      if (i % jede) return;
      B.line({ id: id + 'l:' + i, x1: x0, y1: Y(t), x2: x1, y2: Y(t), stroke: Math.abs(t) < 1e-12 && o.null !== false ? 'lineStrong' : 'line', sw: Math.abs(t) < 1e-12 && o.null !== false ? 2 : 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
      X.tx(B, id + 't:' + i, x0 - 12, Y(t), o.fmt ? o.fmt(t) : GS.fmt(t, dec), { anchor: 'end', vAnchor: 'middle', color: 'muted', role: 'achse', dim: false });
    });
    if (o.titel) X.tx(B, id + 'titel', o.tx != null ? o.tx : x0, Y(ticks[ticks.length - 1]) - B.fs('klein') * 1.9, o.titel, { color: 'muted', role: 'achse', dim: false });
  };
  /* senkrechtes Raster mit Beschriftung unten */
  X.rasterX = (B, XS, ticks, y0, y1, o) => {
    o = o || {}; const id = o.id || 'v', dec = o.dec != null ? o.dec : GS.decFor(ticks), txt = ticks.map((t) => (o.fmt ? o.fmt(t) : GS.fmt(t, dec))), da = X.duenn(B, ticks.map(XS), txt, B.fs('klein'));
    ticks.forEach((t, i) => {
      if (o.linie !== false) B.line({ id: id + 'l:' + i, x1: XS(t), y1: y0, x2: XS(t), y2: y1, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
      if (da.has(i)) X.tx(B, id + 't:' + i, XS(t), y1 + 8, txt[i], { anchor: 'middle', color: 'muted', role: 'achse', dim: false });
    });
    if (o.titel) X.tx(B, id + 'titel', Math.min(B.box.x + B.box.w, Math.max(XS(ticks[ticks.length - 1]), B.box.x + GS.textW(o.titel, B.fs('klein'), 400, B.T) + 4)), y1 + 8 + B.fs('klein') * 1.4, o.titel, { anchor: 'end', color: 'muted', role: 'achse', dim: false });
  };
  /* schraffiertes Rechteck: Rahmen plus Schrägstriche in einem Pfad (Vorschau, gebunden, geschätzt) */
  X.schraff = (B, id, x, y, w, h, col, base, o) => {
    o = o || {}; if (w < 0.5 || h < 0.5) return; const s = o.abstand || 11, segs = [];
    B.rect(Object.assign({ id: id + ':r', x, y, w, h, fill: o.grund === undefined ? 'bg' : o.grund, stroke: col, sw: 2, ef: 'einblenden' }, base));
    for (let c = -h + s / 2; c < w; c += s) { const xa = Math.max(0, c), xb = Math.min(w, c + h); if (xb - xa < 1.5) continue; segs.push(['M', x + xa, y + h - (xa - c)], ['L', x + xb, y + h - (xb - c)]); }
    if (segs.length) B.path(Object.assign({ id: id + ':s', segs, fill: null, stroke: col, sw: o.sw || 2.2, ef: 'einblenden' }, base));
  };
  /* Klammer mit Pfeil und Wert zwischen zwei Säulen (Wachstum) */
  X.klammer = (B, id, x0, y0, x1, y1, yo, text, base) => {
    const lab = B.fs('label'), w = GS.textW(text, lab, 700, B.T) + 40, h = lab * 1.75;
    B.poly(Object.assign({ id: id + ':l', pts: [[x0, y0], [x0, yo], [x1, yo], [x1, y1]], stroke: 'text', fill: null, sw: 2, arrow: 'end', ef: 'zeichnen', role: 'connector' }, base));
    B.rect(Object.assign({ id: id + ':f', x: (x0 + x1) / 2 - w / 2, y: yo - h / 2, w, h, rx: h / 2, fill: 'bg', stroke: 'text', sw: 2, ef: 'einblenden', dl: 0.4 }, base));
    B.text(Object.assign({ id: id + ':t', x: (x0 + x1) / 2 - w / 2, y: yo - h / 2, w, h, text, size: lab, weight: 700, color: 'title', align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden', dl: 0.4 }, base));
  };
  /* flächentreuer Radius */
  X.radius = (v, max, r) => Math.sqrt(Math.max(0, v) / (max || 1)) * r;
  X.kopf = (B, id, x, y, text, o) => X.tx(B, id, x, y, text, Object.assign({ weight: 700, color: 'muted', dim: false }, o || {}));
  /* Zahl aus Text wie „Januar bis August“ vermeiden: Aufzählung mit „und“ */
  X.und = (B, L) => (L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' ' + B.t('und') + ' ' + L[L.length - 1]);
  X.regression = (P) => { const n = P.length, mx = GS.sum(P.map((p) => p[0])) / n, my = GS.sum(P.map((p) => p[1])) / n, sxx = GS.sum(P.map((p) => (p[0] - mx) ** 2)), sxy = GS.sum(P.map((p) => (p[0] - mx) * (p[1] - my))), b = sxx ? sxy / sxx : 0; return { b, a: my - b * mx }; };
})();
