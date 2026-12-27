/* vizfoo · Module: Länder und Kontinente (6)
   Werte je Land als Flächenkarte, Mengen als Kreise auf der Karte, Anteile je Land als Ringe, Verläufe je Land, Umrisse im Größenvergleich, Länderprofil mit Regionen.
   Jede Form gilt für die Welt, jeden Kontinent, jede Teilregion, Ländergruppen und jedes einzelne Land (dann mit seinen Regionen): Feld „Gebiet“.
   Karten, Ausschnitte und Namenserkennung liefert GS.GEO (09-geo.js); alle Projektionen sind flächentreu. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, E = GS.GEO, stufe = GS.A.stufe;
  const F = {
    gebiet: { k: 'gebiet', typ: 'text', vorschlag: 'gebiet', label: 'Gebiet', std: 'Welt', hilfe: 'Welt, Kontinent, Ländergruppe oder einzelnes Land: zum Beispiel Afrika, EU, Südostasien, Kenia. Bei einem Land zeigt die Karte seine Regionen.' },
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    hebe: { k: 'hebe', typ: 'text', label: 'Land oder Region hervorheben', std: '' },
    rangliste: { k: 'rangliste', typ: 'bool', label: 'Rangliste zeigen', std: true }
  };
  const LAND = { k: 'land', label: 'Land oder Region', typ: 'text' };
  const pz = (v, d) => D.pz(v * 100, d == null ? 0 : d);
  /* Text auf eine Zeile kürzen */
  const kurz = (B, t, w, size, weight) => { t = String(t); if (GS.textW(t, size, weight, B.T) <= w) return t; let n = t.length; while (n > 1 && GS.textW(t.slice(0, n).trimEnd() + '…', size, weight, B.T) > w) n--; return t.slice(0, n).trimEnd() + '…'; };
  const median = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

  /* ================================================================ Gemeinsame Bausteine */
  /* Gebiet und Zeilen lesen: erkannte Namen, Warnungen mit Vorschlag, Orte außerhalb des Gebiets */
  const lesen = (B, std) => {
    const roh = B.f('gebiet', std || 'Welt'); let g = E.gebiet(roh);
    if (!g) { B.warnung('Gebiet „{g}“ nicht gefunden, gezeigt wird die Welt. Möglich sind Welt, Kontinente, Teilregionen, Ländergruppen und Länder.', { g: roh }); g = E.gebiet('Welt'); }
    const finde = E.finder(g), drin = new Set(E.mitglieder(g)), M = new Map(), fremd = [], aussen = [];
    B.zeilen().forEach((r) => { const n = String(r.land == null ? '' : r.land).trim(); if (!n) return; const o = finde(n); if (!o) { const v = finde.vorschlag(n); fremd.push(v ? B.t('{n} (gemeint: {v}?)', { n, v: E.name(v) }) : n); return; } if (!drin.has(o)) { aussen.push(E.name(o)); return; } if (!M.has(o)) M.set(o, r); });
    if (fremd.length) B.warnung('Nicht erkannt und nicht gezeigt: {l}.', { l: fremd.slice(0, 4).join(', ') + (fremd.length > 4 ? ' …' : '') });
    if (aussen.length) B.warnung(aussen.length === 1 ? '{l} liegt außerhalb von „{g}“ und ist nicht gezeigt.' : '{n} Einträge liegen außerhalb von „{g}“ und sind nicht gezeigt: {l}.', { n: aussen.length, g: E.name(g), l: aussen.slice(0, 3).join(', ') + (aussen.length > 3 ? ' …' : '') });
    const h = B.f('hebe', ''), hebe = h ? finde(h) : null; if (h && !hebe) B.warnung('Hervorhebung „{h}“ nicht gefunden.', { h });
    return { g, M, finde, hebe: hebe && drin.has(hebe) ? hebe : null, land: g.art === 'land', n1: g.art === 'land' && g.land.regionen ? 'Region' : 'Land', nm: g.art === 'land' && g.land.regionen ? 'Regionen' : 'Länder' };
  };
  /* Fläche aufteilen: Karte links, Spalte rechts; schmale Flächen: Spalte unter der Karte; sehr kleine: nur Karte */
  const aufteilen = (B, mitPanel, breit, schmal) => { // schmal: für breite Gebiete eine schmale Spalte, damit die Karte größer wird
    const X = B.box; if (!mitPanel) return { map: X, pan: null, eng: false };
    if (X.w >= 1150) { const pW = schmal ? GS.clamp(X.w * 0.19, 290, 340) : GS.clamp(X.w * (breit || 0.26), 340, 520), ab = schmal ? 32 : 56; return { map: { x: X.x, y: X.y, w: X.w - pW - ab, h: X.h }, pan: { x: X.x + X.w - pW, y: X.y, w: pW, h: X.h }, eng: false }; }
    const pH = Math.min(X.h * 0.42, 380); if (X.h - pH < 240) return { map: X, pan: null, eng: true };
    return { map: { x: X.x, y: X.y, w: X.w, h: X.h - pH - 24 }, pan: { x: X.x, y: X.y + X.h - pH, w: X.w, h: pH }, eng: true };
  };
  const NEUTRAL = (T) => T.c.flaeche, UMGEBUNG = (T) => GS.mix(T.c.flaeche, T.c.bg, 0.55);
  /* Grundkarte: Umgebung, Mitglieder als neutrale Fläche, Rahmen und Namen der Nebenkarten */
  const grund = (B, K, opt) => {
    opt = opt || {}; const T = B.T, sm = B.fs('klein'), sw = K.g.art === 'welt' ? 0.8 : 1.4;
    /* eine Form je Land: in PowerPoint einzeln anfassbar, und Programme, die von zusammengesetzten Freiformen nur die erste Teilfläche zeichnen, zeigen trotzdem jedes Land */
    const base = { stroke: 'bg', sw, st: 0, dim: false, role: 'raster', ef: 'einblenden' };
    K.kontext.forEach((k) => B.path(Object.assign({ id: 'um:' + k.id, segs: k.segs, fill: UMGEBUNG(T) }, base)));
    K.F.forEach((f) => B.path(Object.assign({ id: 'gr:' + f.o.id, segs: f.segs, fill: opt.farbe || NEUTRAL(T) }, base)));
    K.neben.forEach((f, i) => { const k = f.neben;
      B.rect({ id: 'nk:' + i, x: k.x, y: k.y, w: k.w, h: k.h, rx: 4, fill: null, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
      B.text({ id: 'nk:' + i + ':t', x: k.x + 6, y: k.y + k.h - sm * 1.35, w: k.w - 12, text: kurz(B, f.name, k.w - 14, sm, 400), size: sm, color: 'muted', align: 'center', maxLines: 1, st: 0, dim: false, role: 'raster', ef: 'einblenden' }); });
    return sw;
  };
  const klein = (f) => Math.max(f.bb[2] - f.bb[0], f.bb[3] - f.bb[1]) < 9;
  /* Fläche eines Landes; sehr kleine Länder bekommen zusätzlich einen Punkt, damit sie sichtbar bleiben */
  const fl = (B, K, f, o, sw) => {
    B.path(Object.assign({ id: 'l:' + f.o.id, segs: f.segs, stroke: 'bg', sw, ef: 'einblenden', grp: 'l' + f.o.id }, o));
    if (klein(f)) B.circle(Object.assign({ id: 'lp:' + f.o.id, cx: f.x, cy: f.y, r: 6, stroke: 'bg', sw: 1.5, ef: 'einblenden', grp: 'l' + f.o.id }, o));
  };
  const rahmenUm = (B, K, o, st) => { const f = o && K.F.find((x) => x.o === o); if (!f) return; B.path({ id: 'hebe', segs: f.segs, fill: null, stroke: 'accent', sw: 4, st, ef: 'zeichnen', dim: false }); if (klein(f)) B.circle({ id: 'hebe:p', cx: f.x, cy: f.y, r: 11, fill: null, stroke: 'accent', sw: 3, st, ef: 'einblenden', dim: false }); };
  /* passt ein Textblock (w × h) um den Mittelpunkt in die Fläche? */
  const inRing = (x, y, r) => { let t = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) t = !t; return t; };
  const RAND = [[-1, -1], [1, 1], [1, -1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0], [-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1], [-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]];
  const passt = (f, w, h) => {
    const da = (x, y) => RAND.every(([a, b]) => inRing(x + a * w / 2, y + b * h / 2, f.haupt)) && !(f.loch || []).some((l) => inRing(x, y, l) || l.some((p) => Math.abs(p[0] - x) < w / 2 && Math.abs(p[1] - y) < h / 2)); if (da(f.x, f.y)) return [f.x, f.y]; const b = f.bb;
    if (f.r < 5 || b[2] - b[0] < w || b[3] - b[1] < h) return null; let best = null; /* sonst nächstgelegene freie Stelle im Umriss */
    for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const x = b[0] + (b[2] - b[0]) * i / 16, y = b[1] + (b[3] - b[1]) * j / 16, d = Math.hypot(x - f.x, y - f.y); if ((!best || d < best[2]) && da(x, y)) best = [x, y, d]; }
    return best;
  };
  const kuerzel = (o) => (o.art === 'region' ? (/^[A-Z]{1,3}$/.test(o.code) ? o.code : '') : o.iso);
  /* Beschriftung einheitlich je Karte: volle Namen, wenn sie in mindestens sieben von zehn beschriftbaren Flächen passen, sonst überall Kürzel. L: [[Fläche, Wert]] */
  const stilVon = (B, L) => {
    const T = B.T, sm = B.fs('klein'), h = sm * 2.09; let k = 0, n = 0, ohne = 0;
    L.forEach(([f, wert]) => { const c = kuerzel(f.o), w = GS.textW(wert, sm, 400, T), da = (t) => t && passt(f, Math.max(GS.textW(t, sm, 700, T), w) + 5, h); if (!c) ohne++; const N = da(f.name); if (N || da(c)) k++; if (N) n++; });
    return ohne > L.length * 0.3 || (k && n / k >= 0.7) ? 'name' : 'code';
  };
  const titelVon = (o, stil) => (stil === 'code' && kuerzel(o)) || E.name(o);
  /* Beschriftung in der Fläche; was nicht passt, bekommt ein Schild am Rand (schilder) oder steht im Hinweis und in der Rangliste */
  const schild = (B, f, wert, stil, farbe, belegt, o) => {
    const T = B.T, n = titelVon(f.o, stil);
    for (const g of [B.fs('label'), B.fs('klein')]) {
      const z = [[n, g, 700]].concat(wert ? [[wert, g, 400]] : []), w = GS.max(z.map((q) => GS.textW(q[0], q[1], q[2], T))) + 5, h = z.length * g * 1.16, m = passt(f, w, h * 0.9); if (!m) continue;
      let y = m[1] - h / 2; belegt.push({ x: m[0] - w / 2, y, w, h });
      z.forEach((q, i) => { B.text(Object.assign({ id: 's:' + f.o.id + ':' + i, x: m[0] - w / 2 - 4, y: y - q[1] * 0.05, w: w + 8, h: q[1] * 1.26, text: q[0], size: q[1], weight: q[2], color: GS.auf(farbe, T), align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden', grp: 'l' + f.o.id }, o)); y += q[1] * 1.16; });
      return true;
    }
    return false;
  };
  /* Raster der Mitgliedsflächen (8 Bildpunkte): sagt, ob ein Rechteck frei von Land des Gebiets ist */
  const raster = (K) => {
    const g = 8, M = K.kart, nx = Math.ceil(M.w / g) + 1, ny = Math.ceil(M.h / g) + 1, Z = new Uint8Array(nx * ny), setz = (x, y) => { const i = Math.floor((x - M.x) / g), j = Math.floor((y - M.y) / g); if (i >= 0 && j >= 0 && i < nx && j < ny) Z[j * nx + i] = 1; };
    K.F.forEach((f) => { if (f.neben) return; const R = []; let r = []; f.segs.forEach((s) => { if (s[0] === 'Z') { R.push(r); r = []; } else { r.push([s[1], s[2]]); setz(s[1], s[2]); } });
      for (let j = Math.max(0, Math.floor((f.bb[1] - M.y) / g)); j < ny && M.y + j * g <= f.bb[3]; j++) { const y = M.y + (j + 0.5) * g, xs = []; R.forEach((q) => { for (let a = 0, b = q.length - 1; a < q.length; b = a++) if ((q[a][1] > y) !== (q[b][1] > y)) xs.push(q[a][0] + (q[b][0] - q[a][0]) * (y - q[a][1]) / (q[b][1] - q[a][1])); }); xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = xs[k]; x <= xs[k + 1] + g / 2; x += g) setz(Math.min(x, xs[k + 1]), y); } });
    return (b) => { if (b.x < M.x || b.y < M.y || b.x + b.w > M.x + M.w || b.y + b.h > M.y + M.h) return false; for (let y = b.y; y <= b.y + b.h + g; y += g) for (let x = b.x; x <= b.x + b.w + g; x += g) { const i = Math.floor((Math.min(x, b.x + b.w) - M.x) / g), j = Math.floor((Math.min(y, b.y + b.h) - M.y) / g); if (Z[j * nx + i]) return false; } return true; };
  };
  /* Schilder am Rand: für Flächen, in die keine Schrift passt; nächster freier Platz außerhalb des Gebiets, verbunden durch eine Linie, die weder Schrift noch andere Linien kreuzt.
     L: [{ f, t (Text), weit (größter Abstand), o (Schritt, Hinweis …) }] in der Reihenfolge der Wichtigkeit */
  const RICHTUNG = [0, 180, 15, 345, 165, 195, 30, 330, 150, 210, 45, 315, 135, 225, 60, 300, 120, 240, 75, 285, 105, 255, 90, 270];
  const schilder = (B, K, L, belegt) => {
    const T = B.T, sm = B.fs('klein'), leer = raster(K), Li = [], ids = []; K.neben.forEach((f) => belegt.push(f.neben));
    const kreuzt = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    const imWeg = (p, q) => { const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 5); for (let i = 1; i < n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, y = p[1] + (q[1] - p[1]) * i / n; if (belegt.some((b) => x > b.x - 2 && x < b.x + b.w + 2 && y > b.y - 2 && y < b.y + b.h + 2)) return true; } return Li.some((l) => kreuzt(p, q, l[0], l[1])); };
    L.forEach((s) => { const f = s.f, tw = Math.ceil(GS.textW(s.t, sm, 700, T)) + 12, th = Math.ceil(sm * 1.4), p = [f.x, f.y]; let best = null;
      for (let d = 16; d <= s.weit && !best; d += 10) for (const w of RICHTUNG) { const c = Math.cos(w * Math.PI / 180), n = Math.sin(w * Math.PI / 180), q = [f.x + c * d, f.y + n * d], b = { x: Math.abs(c) < 0.35 ? q[0] - tw / 2 : c > 0 ? q[0] : q[0] - tw, y: Math.abs(c) < 0.35 ? (n > 0 ? q[1] : q[1] - th) : q[1] - th / 2, w: tw, h: th };
        if (leer(b) && S.frei(belegt, { x: b.x - 4, y: b.y - 3, w: b.w + 8, h: b.h + 6 }) && !imWeg(p, q)) { best = { b, q }; break; } }
      if (!best) return; belegt.push(best.b); Li.push([p, best.q]); const id = f.o.id, base = Object.assign({ grp: 'l' + id, ef: 'einblenden' }, s.o);
      B.line(Object.assign({ id: 'r:h' + id, x1: p[0], y1: p[1], x2: best.q[0], y2: best.q[1], stroke: 'bg', sw: 5 }, base)); B.line(Object.assign({ id: 'r:l' + id, x1: p[0], y1: p[1], x2: best.q[0], y2: best.q[1], stroke: 'text', sw: 1.6 }, base));
      B.circle(Object.assign({ id: 'r:p' + id, cx: p[0], cy: p[1], r: 4.5, fill: 'text', stroke: 'bg', sw: 1.5 }, base));
      B.text(Object.assign({ id: 'r:t' + id, x: best.b.x, y: best.b.y, w: tw, h: th, text: s.t, size: sm, weight: 700, color: 'text', fill: T.c.bg, rx: 3, align: 'center', va: 'middle', maxLines: 1 }, base)); ids.push('r:h' + id, 'r:l' + id, 'r:p' + id, 'r:t' + id); });
    return ids;
  };
  /* Rangliste: Name und Wert in einer Zeile, darunter ein schmaler Balken; bei Platzmangel die höchsten und niedrigsten */
  const rang = (B, box, L, o) => {
    const T = B.T, sm = B.fs('klein'), zh = Math.round(sm * 1.3 + 8 + 14), kopf = Math.round(sm * 1.3 + 12); if (box.h < kopf + zh * 2) return [];
    B.text({ id: 'rl:k', x: box.x, y: box.y, w: box.w, text: kurz(B, o.titel, box.w - 2, sm, 700), size: sm, weight: 700, color: 'muted', maxLines: 1, st: o.st, ef: 'einblenden', dim: false });
    const n = Math.floor((box.h - kopf + 14) / zh), alle = L.length <= n, oben = alle ? L.length : Math.max(1, o.nurOben ? n : Math.ceil((n - 1) * 0.62)), unten = alle || o.nurOben ? 0 : n - 1 - oben;
    const Z = L.slice(0, oben).map((r, i) => [r, i, o.st]).concat(unten > 0 ? [[null, oben, o.st2]] : [], unten > 0 ? L.slice(-unten).map((r, i) => [r, oben + 1 + i, o.st2]) : []);
    const lo = Math.min(0, ...L.map((r) => r.v)), hi = Math.max(0, ...L.map((r) => r.v)), X = GS.lin(lo, hi > lo ? hi : lo + 1, box.x, box.x + box.w), ids = [];
    Z.forEach(([r, i, st]) => {
      const y = box.y + kopf + i * zh; if (!r) { B.text({ id: 'rl:l', x: box.x, y: y + 6, w: box.w, text: B.tn(L.length - oben - unten, 'ein weiterer Eintrag dazwischen', '{n} weitere dazwischen'), size: sm, color: 'subtle', maxLines: 1, st, dim: false, ef: 'einblenden' }); return; }
      const w = GS.textW(r.t, sm, 700, T) + 4, h = o.hebe === r.o, id = r.o.id, base = { st, ord: i * 0.6, dim: false, grp: 'l' + id, tip: r.tip, bind: r.bind };
      B.text(Object.assign({ id: 'rl:n:' + id, x: box.x, y, w: box.w - w - 12, text: (() => { const n = (o.nr ? L.indexOf(r) + 1 + '  ' : '') + r.name, k = o.kz && kuerzel(r.o) ? n + ' (' + kuerzel(r.o) + ')' : n, b = box.w - w - 14; return GS.textW(k, sm, h ? 700 : 400, T) <= b ? k : kurz(B, n, b, sm, h ? 700 : 400); })(), size: sm, weight: h ? 700 : 400, color: h ? 'accentText' : 'text', maxLines: 1, ef: 'einblenden' }, base));
      B.text(Object.assign({ id: 'rl:w:' + id, x: box.x + box.w, y, anchor: 'end', text: r.t, size: sm, weight: 700, color: 'text', ef: 'einblenden' }, base));
      const a = X(Math.min(0, r.v)), b = X(Math.max(0, r.v)), by = y + sm * 1.3 + 2;
      B.rect({ id: 'rl:g:' + id, x: box.x, y: by, w: box.w, h: 8, rx: 4, fill: UMGEBUNG(T), st, ef: 'einblenden', dim: false, role: 'raster' });
      B.rect(Object.assign({ id: 'rl:b:' + id, x: a, y: by, w: Math.max(3, b - a), h: 8, rx: 4, fill: r.f, ef: 'wachsen', ori: 'links' }, base)); ids.push('rl:n:' + id, 'rl:w:' + id, 'rl:b:' + id);
    });
    return ids;
  };
  /* rundeste Zahl in (a, b]: Klassengrenze zwischen zwei Nachbarwerten */
  const runde = (a, b, st) => { if (!(b > a)) return b; for (let e = Math.floor(Math.log10(Math.max(Math.abs(a), Math.abs(b), 1e-9))) + 1; e > -8; e--) for (const m of [5, 2.5, 2, 1]) { const s = m * Math.pow(10, e), c = Math.ceil(a / s + 1e-9) * s; if (c > a && c <= b + 1e-12 && (st == null || Math.abs(c - +c.toFixed(st)) < 1e-9)) return +c.toPrecision(10); } return b; };
  /* Klassen bilden: gleich viele Werte, gleiche Abstände, eigene Grenzen */
  const klassen = (B, W, art, k, eigen, dec) => {
    const s = W.slice().sort((a, b) => a - b); let g = [];
    if (art === 'eigene') { g = String(eigen || '').split(/[;|]/).map((x) => GS.zahlLesen(x)).filter((x) => x != null).sort((a, b) => a - b).slice(0, 8); if (!g.length) { B.warnung('Keine eigenen Grenzen lesbar: Zahlen mit Strichpunkt trennen, zum Beispiel 10; 20; 30.'); art = 'quantil'; } }
    if (art === 'gleich') { const lo = s[0], hi = s[s.length - 1], q = (hi - lo) / k, z = Math.pow(10, Math.floor(Math.log10(q || 1))), st = [1, 2, 2.5, 5, 10].map((m) => m * z).find((x) => x >= q * 0.999) || q; for (let v = (Math.floor(lo / st) + 1) * st; v < hi && g.length < 8; v += st) g.push(+v.toPrecision(10)); }
    if (art === 'quantil' || (!g.length && art !== 'eigene')) { g = []; for (let i = 1; i < k; i++) { const j0 = Math.round(i * s.length / k); let j = 0; /* bei gleichen Werten die nächste Stelle, an der sich der Wert ändert */ for (let d = 0; d < s.length && !j; d++) { for (const q of [j0 + d, j0 - d]) if (q > 0 && q < s.length && s[q] > s[q - 1]) { j = q; break; } } if (j) { const v = runde(s[j - 1], s[j], dec); if (!g.includes(v)) g.push(v); } } g.sort((a, b) => a - b); }
    return g;
  };
  /* Kleine Säulen je Klasse als Zeichenerklärung: Farbe, Grenzen und Zahl der Länder in einem Bild */
  const legendeKlassen = (B, box, G, farben, zahl, o) => {
    const T = B.T, sm = B.fs('klein'), n = farben.length, w = box.w / n, mx = Math.max(1, ...zahl), hH = 46, y0 = box.y + Math.round(sm * 1.5) + sm * 1.2;
    B.text({ id: 'lk:t', x: box.x, y: box.y, w: box.w, text: o.titel, size: sm, weight: 700, color: 'muted', maxLines: 1, st: o.st, dim: false, role: 'legende', ef: 'einblenden' });
    farben.forEach((f, i) => { const h = hH * zahl[i] / mx, x = box.x + i * w, tip = GS.tip(o.bereich(i), [GS.fmt(zahl[i], 0) + ' ' + B.t(zahl[i] === 1 ? o.n1 : o.nm)]);
      if (h > 0) B.rect({ id: 'lk:h' + i, x: x + w * 0.2, y: y0 + hH - h, w: w * 0.6, h, fill: GS.mix(f, T.c.bg, 0.35), st: o.st, ord: i, ef: 'wachsen', ori: 'unten', dim: false, role: 'legende', tip });
      B.text({ id: 'lk:n' + i, x, y: y0 + hH - h - sm * 1.25, w, text: String(zahl[i]), size: sm, color: 'muted', align: 'center', st: o.st, dim: false, role: 'legende', ef: 'einblenden' });
      B.rect({ id: 'lk:f' + i, x: x + 1, y: y0 + hH, w: w - 2, h: 16, fill: f, st: o.st, dim: false, role: 'legende', ef: 'einblenden', tip }); });
    const yl = y0 + hH + 20; let bis = -1e9; G.forEach((v, i) => { const t = GS.fmt(v, o.dec), tw = GS.textW(t, sm, 400, T), x = GS.clamp(box.x + (i + 1) * w - tw / 2, box.x, box.x + box.w - tw); if (x < bis + 8) return; bis = x + tw; B.text({ id: 'lk:g' + i, x, y: yl, text: t, size: sm, color: 'muted', st: o.st, dim: false, role: 'legende', ef: 'einblenden' }); });
    let y = yl + sm * 1.4; if (o.ohne) { B.rect({ id: 'lk:o', x: box.x, y: y + 5, w: 22, h: 14, fill: NEUTRAL(T), stroke: 'lineStrong', sw: 1, st: o.st, dim: false, role: 'legende', ef: 'einblenden' }); B.text({ id: 'lk:ot', x: box.x + 32, y, text: B.t('kein Wert ({n})', { n: o.ohne }), size: sm, color: 'muted', st: o.st, dim: false, role: 'legende', ef: 'einblenden' }); y += sm * 1.4; }
    return y - box.y;
  };
  const LK_H = (B, ohne) => B.fs('klein') * (1.5 + 1.2 + 1.4 + (ohne ? 1.4 : 0)) + 46 + 20;

  /* ================================================================ 257 Werte je Land als Flächenkarte */
  GS.modul({
    key: 'flaechenkarte', gruppe: 'verteilung', name: 'Werte je Land als Flächenkarte', symbol: 'netz', schraegErlaubt: true,
    kurz: 'Verhältniswerte je Land oder Region als eingefärbte Karte: Welt, Kontinente, Ländergruppen oder ein einzelnes Land mit seinen Regionen. Klassen nach gleicher Zahl, gleichen Abständen oder eigenen Grenzen, auch um einen Mittelwert; absolute Werte lassen sich je Einwohner oder je Quadratkilometer umrechnen. Dazu die Verteilung auf die Klassen und eine Rangliste.',
    daten: { spalten: [LAND, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'], orte: 'land' },
    felder: [F.gebiet, F.einheit, F.dec,
      { k: 'bezug', typ: 'auswahl', label: 'Umrechnen', std: 'wert', opt: [['wert', 'nein, Werte wie eingegeben'], ['einwohner', 'je 1.000 Einwohner (Stand 2019)'], ['flaeche', 'je Quadratkilometer']] },
      { k: 'einteilung', typ: 'auswahl', label: 'Einteilung der Klassen', std: 'quantil', opt: [['quantil', 'gleich viele Länder je Klasse'], ['gleich', 'gleiche Abstände'], ['eigene', 'eigene Grenzen']] },
      { k: 'klassen', typ: 'zahl', label: 'Zahl der Klassen', std: 5, hilfe: '3 bis 7' },
      { k: 'grenzen', typ: 'text', label: 'Eigene Grenzen', std: '', hilfe: 'mit Strichpunkt getrennt, zum Beispiel 10; 20; 30' },
      { k: 'mitte', typ: 'zahl', label: 'Mittelwert für zweiseitige Farben', std: '', hilfe: 'leer = eine Farbrichtung; 0 trennt Zuwachs und Rückgang' },
      { k: 'beschriftung', typ: 'auswahl', label: 'Beschriftung in der Karte', std: 'werte', opt: [['werte', 'Name oder Kürzel mit Wert'], ['namen', 'nur Name oder Kürzel'], ['keine', 'keine']] },
      F.hebe, F.rangliste],
    perioden: true,
    plaene: [['std', 'Karte, Klassen, höchste und niedrigste Werte'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In Westeuropa und im Norden ist die Wirtschaftsleistung je Einwohner am höchsten', untertitel: 'Bruttoinlandsprodukt je Einwohner 2019 in Tsd. US-Dollar', quelle: 'Natural Earth, Schätzungen für 2019', kennzeichnung: '',
      felder: { gebiet: 'Europa', einheit: 'Tsd. US-Dollar', dec: 1, einteilung: 'eigene', grenzen: '10; 20; 35; 50' },
      daten: { spalten: [{ k: 'land', label: 'Land', typ: 'text' }, { k: 'wert', label: 'Tsd. US-Dollar je Einwohner', typ: 'zahl' }],
        zeilen: [['Luxemburg', 114.7], ['Schweiz', 82], ['Irland', 78.7], ['Norwegen', 75.4], ['Island', 67], ['Dänemark', 60.2], ['Niederlande', 52.3], ['Schweden', 51.6], ['Österreich', 50.1], ['Finnland', 48.8], ['Deutschland', 46.4], ['Belgien', 46.4], ['Vereinigtes Königreich', 42.3], ['Frankreich', 40.5], ['Italien', 33.2], ['Malta', 29.8], ['Spanien', 29.6], ['Slowenien', 25.9], ['Estland', 23.7], ['Tschechien', 23.5], ['Portugal', 23.3], ['Zypern', 20.8], ['Litauen', 19.6], ['Griechenland', 19.6], ['Slowakei', 19.3], ['Lettland', 17.8], ['Ungarn', 16.7], ['Polen', 15.7], ['Kroatien', 14.9], ['Rumänien', 12.9], ['Russland', 11.8], ['Bulgarien', 9.8], ['Montenegro', 8.9], ['Serbien', 7.4], ['Belarus', 6.7], ['Bosnien und Herzegowina', 6.1], ['Nordmazedonien', 6], ['Albanien', 5.4], ['Moldau', 4.5], ['Kosovo', 4.4], ['Ukraine', 3.5]] }
    },
    build(g, B) {
      const T = B.T, q = lesen(B, 'Europa'), bez = B.f('bezug', 'wert'), std = B.plan === 'std'; let ein = D.einheit(B);
      let L = Array.from(q.M, ([o, r]) => ({ o, r, v: GS.num(r.wert), name: E.name(o) }));
      if (bez !== 'wert') { if (bez === 'einwohner' && q.n1 === 'Region') B.warnung('Einwohnerzahlen liegen nur je Land vor, nicht je Region: Die Werte sind nicht umgerechnet.'); else { L = L.filter((r) => (bez === 'einwohner' ? r.o.pop > 0 : (r.o.km2 || r.o.land) > 0)); L.forEach((r) => { r.roh = r.v; r.v = bez === 'einwohner' ? r.v / r.o.pop * 1000 : r.v / r.o.km2; }); ein = (ein ? ein + ' ' : '') + B.t(bez === 'einwohner' ? 'je 1.000 Einwohner' : 'je km²'); } }
      if (!L.length) { const K0 = E.karte(q.g, B.box); grund(B, K0); return B.warnung('Für „{g}“ stehen keine Werte in der Tabelle. Im Reiter Daten trägt „Länder eintragen“ die passenden Namen ein.', { g: E.name(q.g) }); }
      L.sort((a, b) => b.v - a.v); const dec = D.dec(B, L.map((r) => r.v)), W = L.map((r) => r.v), k = GS.clamp(Math.round(B.fn('klassen', 5)), 3, 7);
      const G = klassen(B, W, B.f('einteilung', 'quantil'), k, B.f('grenzen', ''), dec), m = B.f('mitte', ''), zwei = m !== '' && GS.isNum(m), mi = GS.num(m), nK = G.length + 1;
      const kl = (v) => { let i = 0; while (i < G.length && v >= G[i]) i++; return i; };
      const farbK = GS.range(nK).map((i) => { const u = T.dark ? 0.42 : 0.24; if (!zwei) return stufe(T.seq, nK === 1 ? 0.8 : u + (1 - u) * i / (nK - 1)); const unter = G.filter((x) => x <= mi).length, lo = i < unter, n = lo ? unter : nK - unter, j = lo ? unter - i : i - unter + 1; return stufe(T.div, 0.5 + (lo ? -1 : 1) * (0.12 + 0.38 * (n ? j / n : 0))); });
      const fz = (v) => D.ztext(v, dec, ein), bereich = (i) => (!G.length ? B.t('alle Werte') : i === 0 ? B.t('unter {b}', { b: fz(G[0]) }) : i === nK - 1 ? B.t('ab {a}', { a: fz(G[G.length - 1]) }) : B.t('{a} bis unter {b}', { a: GS.fmt(G[i - 1], dec), b: fz(G[i]) }));
      const s1 = std ? 1 : 0, mitR = B.fb('rangliste', true), A = aufteilen(B, true), nHoch = Math.min(5, Math.ceil(L.length / 4)), s2 = std && mitR ? 2 : s1;
      const K = E.karte(q.g, A.map), sw = grund(B, K), ohne = K.F.length - L.filter((r) => K.F.some((f) => f.o === r.o)).length;
      if (std) { B.schritt(0, E.name(q.g)); B.schritt(1, B.t('Werte in {n} Klassen', { n: nK })); if (mitR && A.pan) B.schritt(2, B.t('Höchste und niedrigste Werte')); }
      const wo = new Map(K.F.map((f) => [f.o, f])), art = B.f('beschriftung', 'werte');
      const einK = ein.length > 4; L.forEach((r, i) => { r.k = kl(r.v); r.f = farbK[r.k]; r.t = einK ? GS.fmt(r.v, dec) : fz(r.v); r.bind = D.cellBind(r.r, B, 'wert'); r.tip = GS.tip(r.name, [fz(r.v), r.roh != null ? B.t('eingegeben: {v}', { v: D.ztext(r.roh, GS.decFor([r.roh]), D.einheit(B)) }) : null, B.t('Rang {r} von {n}', { r: i + 1, n: L.length }), bereich(r.k)]); });
      L.slice().sort((a, b) => b.v - a.v).forEach((r) => { const f = wo.get(r.o); if (!f) return; const base = { st: s1, ord: (nK - 1 - r.k) * 3, tip: r.tip, bind: r.bind }; fl(B, K, f, Object.assign({ fill: r.f }, base), sw); });
      const belegt = [], wT = (r) => (art === 'werte' ? GS.mitEinheit(GS.fmt(r.v, dec), /^[%‰°]/.test(ein) ? ein : '') : ''), mitF = L.filter((r) => wo.get(r.o) && !wo.get(r.o).neben), stil = art === 'keine' ? 'name' : stilVon(B, mitF.map((r) => [wo.get(r.o), wT(r)]));
      if (art !== 'keine') {
        const ohneS = []; mitF.forEach((r) => { const f = wo.get(r.o), o = { st: s1, ord: (nK - 1 - r.k) * 3 + 1, tip: r.tip, bind: r.bind }; if (!schild(B, f, wT(r), stil, r.f, belegt, o)) ohneS.push([r, f, o]); });
        /* am Rand: Hervorhebung und die drei höchsten Werte immer, größere Flächen nur, wenn direkt daneben Platz ist */
        const wichtig = (r) => r.o === q.hebe || L.indexOf(r) < 3, S1 = ohneS.filter(([r, f]) => wichtig(r) || f.px2 > 700).sort((a, b) => wichtig(b[0]) - wichtig(a[0]) || b[1].px2 - a[1].px2).slice(0, 14);
        schilder(B, K, S1.map(([r, f, o]) => ({ f, t: (titelVon(r.o, stil) + ' ' + wT(r)).trim(), weit: wichtig(r) ? 430 : S1.length <= 4 ? 240 : 130, o })), belegt);
      }
      rahmenUm(B, K, q.hebe, std ? s2 : 0);
      if (!A.pan) return;
      const halb = A.eng && A.pan.w > 700, lb = { x: A.pan.x, y: A.pan.y, w: halb ? A.pan.w * 0.42 : Math.min(A.pan.w, 520) };
      const zahl = farbK.map((_, i) => L.filter((r) => r.k === i).length);
      const lh = legendeKlassen(B, lb, G, farbK, zahl, { titel: ein ? ein.charAt(0).toUpperCase() + ein.slice(1) : B.t('Wert'), st: s1, dec: B.f('dec', '') === '' ? GS.decFor(G) : GS.decFor(G), bereich, n1: q.n1, nm: q.nm, ohne });
      if (mitR) { const rb = halb ? { x: A.pan.x + A.pan.w * 0.48, y: A.pan.y, w: A.pan.w * 0.52, h: A.pan.h } : { x: A.pan.x, y: A.pan.y + lh + 26, w: A.pan.w, h: A.pan.h - lh - 26 };
        const ids = rang(B, rb, L, { titel: B.t('Median {m}, {n} {N}', { m: einK ? GS.fmt(median(W), dec) : fz(median(W)), n: L.length, N: B.t(L.length === 1 ? q.n1 : q.nm) }), st: s2, st2: s2, hebe: q.hebe, kz: stil === 'code' });
        if (std && ids.length) { const H = L.slice(0, nHoch).concat(L.slice(-nHoch)); B.hebe(2, [].concat(H.flatMap((r) => ['l:' + r.o.id, 'lp:' + r.o.id, 's:' + r.o.id + ':0', 's:' + r.o.id + ':1', 'r:h' + r.o.id, 'r:l' + r.o.id, 'r:p' + r.o.id, 'r:t' + r.o.id]), ['hebe', 'hebe:p'])); } }
    }
  });

  /* ================================================================ 258 Mengen je Land als Kreise */
  GS.modul({
    key: 'mengenkarte', gruppe: 'vergleich', name: 'Mengen je Land als Kreise auf der Karte', symbol: 'standort',
    kurz: 'Absolute Mengen je Land oder Region als flächentreue Kreise an ihrem Ort auf der echten Karte: Welt, Kontinente, Ländergruppen oder ein Land mit seinen Regionen. Große Länder ohne große Menge täuschen so nicht. Dazu die Rangliste mit Anteilen, der Anteil der größten an der Summe und optional die Veränderung zum Vorjahr als Farbe und Zeichen.',
    daten: { spalten: [LAND, { k: 'wert', label: 'Menge', typ: 'zahl' }, { k: 'vorjahr', label: 'Vorjahr (optional)', typ: 'zahl' }], pflicht: ['wert'], orte: 'land' },
    felder: [F.gebiet, F.einheit, F.dec,
      { k: 'gesamt', typ: 'zahl', label: 'Gesamtsumme für Anteile', std: '', hilfe: 'leer = Summe der Tabelle; nötig, wenn die Tabelle nur die größten Länder enthält' },
      { k: 'top', typ: 'zahl', label: 'Größte hervorheben', std: 5 },
      { k: 'groesse', typ: 'zahl', label: 'Kreisgröße in %', std: 100, hilfe: '50 bis 200' },
      F.hebe, F.rangliste],
    perioden: true,
    plaene: [['std', 'Karte, Kreise nach Größe, die größten'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Fast die Hälfte der Menschheit lebt in fünf Ländern', untertitel: 'Einwohnerinnen und Einwohner 2019 in Mio., die 40 bevölkerungsreichsten Länder', quelle: 'Natural Earth, Schätzungen für 2019', kennzeichnung: '',
      felder: { gebiet: 'Welt', einheit: 'Mio.', gesamt: 7672, top: 5 },
      daten: { spalten: [{ k: 'land', label: 'Land', typ: 'text' }, { k: 'wert', label: 'Einwohner in Mio.', typ: 'zahl' }, { k: 'vorjahr', label: 'Vorjahr (optional)', typ: 'zahl' }],
        zeilen: [['China', 1398, ''], ['Indien', 1366, ''], ['Vereinigte Staaten', 328, ''], ['Indonesien', 271, ''], ['Pakistan', 217, ''], ['Brasilien', 211, ''], ['Nigeria', 201, ''], ['Bangladesch', 163, ''], ['Russland', 144, ''], ['Mexiko', 128, ''], ['Japan', 126, ''], ['Äthiopien', 112, ''], ['Philippinen', 108, ''], ['Ägypten', 100, ''], ['Vietnam', 96, ''], ['DR Kongo', 87, ''], ['Türkei', 83, ''], ['Deutschland', 83, ''], ['Iran', 83, ''], ['Thailand', 70, ''], ['Frankreich', 67, ''], ['Vereinigtes Königreich', 67, ''], ['Italien', 60, ''], ['Südafrika', 59, ''], ['Tansania', 58, ''], ['Myanmar', 54, ''], ['Kenia', 53, ''], ['Südkorea', 52, ''], ['Kolumbien', 50, ''], ['Spanien', 47, ''], ['Argentinien', 45, ''], ['Ukraine', 44, ''], ['Uganda', 44, ''], ['Algerien', 43, ''], ['Sudan', 43, ''], ['Irak', 39, ''], ['Afghanistan', 38, ''], ['Polen', 38, ''], ['Kanada', 38, ''], ['Marokko', 36, '']] }
    },
    build(g, B) {
      const T = B.T, q = lesen(B, 'Welt'), std = B.plan === 'std', ein = D.einheit(B), sm = B.fs('klein'), lab = B.fs('label');
      let L = Array.from(q.M, ([o, r]) => ({ o, r, v: GS.num(r.wert), p: GS.zahlLesen(r.vorjahr), name: E.name(o) })); const neg = L.filter((r) => r.v < 0).length; D.meldeNegative(B, neg); L = L.filter((r) => r.v > 0).sort((a, b) => b.v - a.v);
      const mitR = B.fb('rangliste', true); let A = aufteilen(B, mitR), K = E.karte(q.g, A.map); if (A.pan && !A.eng && K.innen.w / K.innen.h > 1.9) { A = aufteilen(B, mitR, 0, true); K = E.karte(q.g, A.map); }
      const wo = new Map(K.F.map((f) => [f.o, f])); grund(B, K);
      if (!L.length) return B.warnung('Für „{g}“ stehen keine Werte in der Tabelle. Im Reiter Daten trägt „Länder eintragen“ die passenden Namen ein.', { g: E.name(q.g) });
      const sum = GS.sum(L.map((r) => r.v)), ges0 = B.f('gesamt', ''), ges = ges0 !== '' && GS.num(ges0) > 0 ? GS.num(ges0) : sum; if (ges < sum * 0.999) B.warnung('Die Gesamtsumme ist kleiner als die Summe der Tabelle: Anteile sind zu hoch.');
      const dec = D.dec(B, L.map((r) => r.v)), fz = (v) => D.ztext(v, dec, ein), nTop = GS.clamp(Math.round(B.fn('top', 5)), 0, Math.min(12, L.length)), s1 = std ? 1 : 0, s2 = std && nTop ? 2 : s1;
      const mitP = L.some((r) => r.p != null); L.forEach((r, i) => { r.i = i; r.d = r.p > 0 ? r.v / r.p - 1 : null; r.a = r.v / ges; });
      /* Kreisgröße: Summe der Flächen höchstens etwa ein Achtel der Karte, größter Kreis begrenzt */
      const fk = GS.clamp(B.fn('groesse', 100), 50, 200) / 100, M = K.kart, vmax = L[0].v, rm = Math.min(Math.sqrt(0.13 * K.innen.w * K.innen.h / Math.PI / (sum / vmax)), Math.min(M.w, M.h) * 0.13) * Math.sqrt(fk);
      const R = (v) => Math.max(3.5, rm * Math.sqrt(v / vmax)), P = L.map((r) => { const f = wo.get(r.o); return f ? { r, f, x: f.x, y: f.y, ax: f.x, ay: f.y, rad: R(r.v) } : null; }).filter(Boolean);
      /* nur so weit auseinanderschieben, dass kleine Kreise nicht verschwinden */
      if (P.length > 1) { const sim = d3.forceSimulation(P).alpha(1).alphaDecay(1 - Math.pow(0.001, 1 / 90)).velocityDecay(0.4).force('x', d3.forceX((a) => a.ax).strength(0.35)).force('y', d3.forceY((a) => a.ay).strength(0.35)).force('k', d3.forceCollide((a) => a.rad * 0.94 + 1).strength(0.7).iterations(2)).stop(); for (let i = 0; i < 90; i++) sim.tick(); P.forEach((a) => { if (a.f.neben) { a.x = a.ax; a.y = a.ay; } a.x = GS.clamp(a.x, M.x + a.rad, M.x + M.w - a.rad); a.y = GS.clamp(a.y, M.y + a.rad, M.y + M.h - a.rad); }); }
      if (std) { B.schritt(0, E.name(q.g)); B.schritt(1, B.t('Kreisfläche nach Menge')); if (nTop) B.schritt(2, B.tn(nTop, 'Die größte Menge', 'Die {n} größten Mengen')); }
      const farbe = (r) => (mitP ? (r.d == null && r.p !== 0 ? T.c.compare : r.d == null || r.d >= 0 ? T.c.primary : T.c.neg) : T.c.primary), zeichen = (r) => (r.d == null ? (r.p === 0 ? '▲ ' + B.t('neu') : '') : (r.d > 0.0005 ? '▲ ' : r.d < -0.0005 ? '▼ ' : '■ ') + pz(Math.abs(r.d), Math.abs(r.d) < 0.0995 ? 1 : 0));
      const aus = [], schrift = [], belegt = P.map((a) => ({ x: a.x - a.rad * 0.9, y: a.y - a.rad * 0.9, w: a.rad * 1.8, h: a.rad * 1.8 }));
      P.forEach((a) => { const r = a.r, c = farbe(r); r.f = c; r.t = fz(r.v); r.tip = GS.tip(r.name, [r.t, B.t('Anteil: {p}', { p: pz(r.a, 1) }), B.t('Rang {r} von {n}', { r: r.i + 1, n: L.length }), zeichen(r) ? B.t('zum Vorjahr: {d}', { d: zeichen(r) }) : null]); r.bind = D.cellBind(r.r, B, 'wert');
        const top = r.i < nTop || r.o === q.hebe, base = { st: s1, ord: r.i * 0.35, grp: 'l' + r.o.id, tip: r.tip, bind: r.bind };
        B.circle(Object.assign({ id: 'k:' + r.o.id, cx: a.x, cy: a.y, r: a.rad, fill: top || !nTop ? c : GS.mix(c, T.c.bg, 0.32), stroke: r.o === q.hebe ? 'accent' : 'bg', sw: r.o === q.hebe ? 4 : 1.5, ef: 'wachsen', wvon: 0 }, base));
        /* Schild: im Kreis Name und Wert; die größten sonst daneben */
        const col = GS.auf(top || !nTop ? c : GS.mix(c, T.c.bg, 0.32), T), kz = kuerzel(r.o), wT = GS.fmt(r.v, dec), pass = (z) => { const w = GS.max(z.map((s) => GS.textW(s[0], s[1], s[2], T))) + 6, h = z.length * z[0][1] * 1.14; return (w / 2) ** 2 + (h / 2) ** 2 <= (a.rad * 0.98) ** 2 ? { w, h } : null; };
        const setze = (z, m) => { schrift.push(kasten(m)); z.forEach((s, i) => B.text(Object.assign({ id: 's:' + r.o.id + ':' + i, x: a.x - a.rad, y: a.y - m.h / 2 + i * s[1] * 1.14, w: 2 * a.rad, h: s[1] * 1.2, text: s[0], size: s[1], weight: s[2], color: col, align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden', dl: 0.3 }, base))); };
        const kasten = (m) => ({ x: a.x - (m.w || 20) / 2, y: a.y - m.h / 2, w: m.w || 20, h: m.h });
        const versuch = (V) => { for (const z of V) { const m = z[0][0] && pass(z); if (m && S.frei(schrift, kasten(m))) { setze(z, m); return true; } } return false; };
        if (versuch([[[r.name, lab, 700], [wT, lab, 400]], [[r.name, sm, 700], [wT, sm, 400]]])) return;
        /* die größten: Name daneben und Wert im Kreis, wenn dort Platz ist; sonst Kürzel und Wert im Kreis */
        if ((r.i < nTop || r.o === q.hebe) && !a.f.neben) { const wIn = pass([[wT, sm, 700]]), t = wIn ? r.name : r.name + ' ' + r.t, tw = GS.textW(t, sm, 700, T) + 10, th = sm * 1.32, frei = S.umMarke(a.x, a.y, a.rad, tw, th, ['o', 'r', 'l', 'u']).find((b) => b.x >= M.x && b.y >= M.y && b.x + b.w <= M.x + M.w && b.y + b.h <= M.y + M.h && S.frei(belegt, b));
          if (frei) { belegt.push(frei); aus.push('n:' + r.o.id); B.text({ id: 'n:' + r.o.id, x: frei.x, y: frei.y, w: tw, text: t, size: sm, weight: 700, color: 'text', fill: T.c.bg, rx: 3, align: 'center', maxLines: 1, st: s2, ord: r.i, ef: 'einblenden', grp: 'l' + r.o.id, tip: r.tip }); if (wIn) setze([[wT, sm, 700]], wIn); return; } }
        if (versuch([[[kz, sm, 700], [wT, sm, 400]]])) return;
        const w = kz ? GS.textW(kz, sm, 700, T) + 2 : 1e9; if (w / 2 < a.rad * 0.86 && S.frei(schrift, kasten({ w, h: sm * 1.2 }))) setze([[kz, sm, 700]], { w, h: sm * 1.2 });
      });
      if (A.pan) {
        const anteil = GS.sum(L.slice(0, nTop).map((r) => r.v)) / ges; let y = A.pan.y, h = A.pan.h;
        if (nTop && L.length > nTop) { const gr = B.fs('titel'), z = pz(anteil, 0); B.text({ id: 'kern', x: A.pan.x, y, w: A.pan.w, text: z, size: gr, weight: 700, color: 'primary', maxLines: 1, st: s2, ef: 'zaehlen', zahl: D.zahl(Math.round(anteil * 100), 0, '%'), dim: false }); const t = B.tn(nTop, ges === sum ? 'der Summe entfallen auf {o}.' : 'der Gesamtsumme entfallen auf {o}.', ges === sum ? 'der Summe entfallen auf die {n}\u00a0größten.' : 'der Gesamtsumme entfallen auf die {n}\u00a0größten.', { o: L[0].name }), zb0 = GS.textW(z, gr, 700, T) + 18, neben = A.pan.y > A.map.y + A.map.h * 0.7 && zb0 + GS.textW(t, lab, 400, T) <= A.pan.w - 4, zb = neben ? zb0 : 0, e = B.text({ id: 'kern:t', x: A.pan.x + zb, y: y + (neben ? gr * 0.62 - lab * 0.6 : gr * 1.2), w: A.pan.w - zb, text: t, size: lab, color: 'text', maxLines: neben ? 1 : 3, st: s2, ef: 'einblenden', dim: false }), u = neben ? gr * 1.2 + 10 : gr * 1.2 + e.h + 28; y += u; h -= u; } /* unter der Karte stehen Zahl und Satz nebeneinander, damit die Liste Platz behält */
        L.forEach((r) => { r.t = B.t('{v} ({p})', { v: GS.fmt(r.v, dec), p: pz(r.a, r.a < 0.0095 ? 1 : 0) }) + (zeichen(r) ? '  ' + zeichen(r) : ''); r.f = r.f || farbe(r); });
        rang(B, { x: A.pan.x, y, w: A.pan.w, h }, L, { titel: ein ? B.t('{e} und Anteil', { e: ein }) : B.t('Menge und Anteil'), st: s2, st2: s2, hebe: q.hebe, nurOben: true, nr: true });
        if (std && nTop) B.hebe(2, [].concat(aus, L.slice(0, nTop).flatMap((r) => ['k:' + r.o.id, 's:' + r.o.id + ':0', 's:' + r.o.id + ':1'])));
      }
      /* Größenvergleich: drei runde Werte als ineinanderliegende Kreise, in einer freien unteren Ecke der Karte */
      const lv = [vmax, vmax / 4, vmax / 16].map((v) => runde(v * 0.7, v)).filter((v, i, a) => a.indexOf(v) === i && (i === 0 || R(a[i - 1]) - R(v) > sm * 0.55)), R1 = R(lv[0]), tw = GS.max(lv.map((v) => GS.textW(fz(v), sm, 400, T))), bw = 2 * R1 + 14 + tw, bh = 2 * R1 + sm * 0.7;
      if (R1 > 12) { const ecke = [[M.x, M.y + M.h - bh], [M.x + M.w - bw, M.y + M.h - bh], [M.x, M.y + sm * 0.7]].map((p) => ({ x: p[0], y: p[1], w: bw, h: bh })).find((b) => S.frei(belegt, b) && !K.neben.some((f) => !(b.x >= f.neben.x + f.neben.w || b.x + b.w <= f.neben.x || b.y >= f.neben.y + f.neben.h || b.y + b.h <= f.neben.y)));
        if (ecke) lv.forEach((v, i) => { const r = R(v), cy = ecke.y + bh - r - 2, cx = ecke.x + R1; B.circle({ id: 'gl:' + i, cx, cy, r, fill: null, stroke: 'lineStrong', sw: 1.5, st: s1, dim: false, role: 'legende', ef: 'einblenden' }); B.line({ id: 'gl:l' + i, x1: cx, y1: cy - r, x2: cx + R1 + 8, y2: cy - r, stroke: 'lineStrong', sw: 1, st: s1, dim: false, role: 'legende', ef: 'einblenden' }); B.text({ id: 'gl:t' + i, x: cx + R1 + 12, y: cy - r - sm * 0.62, text: fz(v), size: sm, color: 'muted', st: s1, dim: false, role: 'legende', ef: 'einblenden' }); }); }
    }
  });

  /* ================================================================ 259 Anteile je Land als Ringe */
  GS.modul({
    key: 'anteilkarte', gruppe: 'anteile', name: 'Anteile je Land als Ringe auf der Karte', symbol: 'anteil', schraegErlaubt: true,
    kurz: 'Zusammensetzung je Land oder Region, zum Beispiel Vertriebswege, Energieträger oder Altersgruppen: Ringe an ihrem Ort auf der Karte, Größe nach Summe, auf Wunsch die Fläche des Landes in der Farbe des größten Anteils. Daneben dieselben Anteile als Balken zum genauen Ablesen. Für Welt, Kontinente, Ländergruppen und einzelne Länder.',
    daten: { spalten: [LAND], frei: 'zahl', min: 2, orte: 'land' },
    felder: [F.gebiet, F.einheit, F.dec,
      { k: 'ringe', typ: 'auswahl', label: 'Größe der Ringe', std: 'summe', opt: [['summe', 'nach der Summe'], ['gleich', 'alle gleich groß']] },
      { k: 'tint', typ: 'bool', label: 'Länder nach größtem Anteil einfärben', std: false },
      { k: 'sortieren', typ: 'auswahl', label: 'Balken sortieren', std: 'summe', opt: [['summe', 'nach Summe'], ['erste', 'nach Anteil der ersten Reihe'], ['tabelle', 'wie in der Tabelle']] }, F.rangliste],
    plaene: [['std', 'Karte, Ringe, Balken'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im Süden des Kontinents führt der Onlineverkauf, in Brasilien und Kolumbien tragen Partner das Geschäft', untertitel: 'Umsatz nach Vertriebsweg 2026 in Mio. Euro', quelle: 'Vertriebscontrolling, Beispieldaten',
      felder: { gebiet: 'Südamerika', einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'land', label: 'Land', typ: 'text' }, { k: 'online', label: 'Online', typ: 'zahl' }, { k: 'partner', label: 'Partner', typ: 'zahl' }, { k: 'direkt', label: 'Direktvertrieb', typ: 'zahl' }],
        zeilen: [['Brasilien', 62, 118, 41], ['Argentinien', 58, 27, 19], ['Kolumbien', 21, 46, 15], ['Chile', 44, 16, 12], ['Peru', 14, 17, 24], ['Ecuador', 6, 13, 9], ['Bolivien', 3, 5, 11], ['Paraguay', 7, 4, 3], ['Uruguay', 15, 6, 4], ['Venezuela', 2, 7, 5]] }
    },
    build(g, B) {
      const T = B.T, q = lesen(B, 'Welt'), std = B.plan === 'std', ein = D.einheit(B), sm = B.fs('klein'), lab = B.fs('label'), RE = D.reihen(B);
      if (!RE.length) return B.warnung('Mindestens eine Zahlenspalte ist nötig.');
      D.legendeReihen(B, RE); const vals = D.mengen(B, Array.from(q.M.values()), RE.map((r) => r.k)); let L = Array.from(q.M, ([o, r], j) => { const w = RE.map((_, i) => vals[i][j] || 0), s = GS.sum(w); return { o, r, w, s, name: E.name(o), m: w.indexOf(Math.max(...w)) }; }).filter((r) => r.s > 0);
      const mitR = B.fb('rangliste', true), A = aufteilen(B, mitR, 0.32), K = E.karte(q.g, A.map), sw = grund(B, K), wo = new Map(K.F.map((f) => [f.o, f]));
      if (!L.length) return B.warnung('Für „{g}“ stehen keine Werte in der Tabelle. Im Reiter Daten trägt „Länder eintragen“ die passenden Namen ein.', { g: E.name(q.g) });
      const dec = D.dec(B, L.flatMap((r) => r.w)), fz = (v) => D.ztext(v, dec, ein), s1 = std ? 1 : 0, tint = B.fb('tint', false), s2 = std ? (tint ? 2 : 1) : 0, s3 = std ? s2 + 1 : 0, M = K.kart, sort = B.f('sortieren', 'summe');
      const nachS = L.slice().sort((a, b) => b.s - a.s), smax = nachS[0].s, gleich = B.f('ringe', 'summe') === 'gleich', eng = K.innen.w < M.w * 0.75, /* neben schmalen Gebieten ist Platz: größere Ringe, die ausweichen dürfen */ rm = Math.min(Math.sqrt((eng ? 0.3 : 0.22) * K.innen.w * K.innen.h / Math.PI / (gleich ? L.length : GS.sum(L.map((r) => r.s)) / smax)), Math.min(M.w, M.h) * 0.15, 112);
      const P = nachS.map((r) => { const f = wo.get(r.o); return f ? { r, f, x: f.x, y: f.y, ax: f.x, ay: f.y, rad: gleich ? Math.min(rm, 64) : Math.max(eng ? 24 : 18, rm * Math.sqrt(r.s / smax)) } : null; }).filter(Boolean);
      if (P.length > 1) { const sim = d3.forceSimulation(P).alpha(1).alphaDecay(1 - Math.pow(0.001, 1 / 120)).velocityDecay(0.4).force('x', d3.forceX((a) => a.ax).strength(0.25)).force('y', d3.forceY((a) => a.ay).strength(0.25)).force('k', d3.forceCollide((a) => a.rad + (eng ? 15 : 4)).strength(0.8).iterations(3)).stop(); for (let i = 0; i < 120; i++) sim.tick(); P.forEach((a) => { a.x = GS.clamp(a.x, M.x + a.rad, M.x + M.w - a.rad); a.y = GS.clamp(a.y, M.y + a.rad, M.y + M.h - a.rad); }); }
      if (std) { B.schritt(0, E.name(q.g)); B.schritt(1, B.t('Anteile je {N}', { N: B.t(q.n1) })); if (tint) B.schritt(2, B.t('Größter Anteil je {N}', { N: B.t(q.n1) })); if (A.pan) B.schritt(s3, B.t('Anteile im Vergleich')); }
      const tip = (r) => GS.tip(r.name, RE.map((e, i) => e.label + ': ' + pz(r.w[i] / r.s) + ' (' + fz(r.w[i]) + ')').concat([B.t('Summe: {v}', { v: fz(r.s) })])), hell = (i) => GS.mix(RE[i].color, T.c.bg, T.dark ? 0.7 : 0.8);
      if (tint) P.forEach((a, i) => fl(B, K, a.f, { fill: hell(a.r.m), st: s2, ord: i * 0.4, tip: tip(a.r) }, sw));
      const belegt = P.map((a) => ({ x: a.x - a.rad, y: a.y - a.rad, w: 2 * a.rad, h: 2 * a.rad }));
      /* ausgewichene Ringe: Linie zum Land */
      P.forEach((a, j) => { const d = Math.hypot(a.x - a.ax, a.y - a.ay); if (d < a.rad * 0.75) return; const b = { st: s1, ord: j * 0.5, ef: 'einblenden' }; B.line(Object.assign({ id: 'v:' + a.r.o.id, x1: a.ax, y1: a.ay, x2: a.x, y2: a.y, stroke: 'text', sw: 1.6 }, b)); B.circle(Object.assign({ id: 'vp:' + a.r.o.id, cx: a.ax, cy: a.ay, r: 4.5, fill: 'text', stroke: 'bg', sw: 1.5 }, b)); });
      const mitK = new Set(), schrift = [];
      P.forEach((a, j) => { const r = a.r; let w0 = 0; const ri = a.rad * 0.56, base = { st: s1, ord: j * 0.5, tip: tip(r) };
        B.circle(Object.assign({ id: 'i:' + r.o.id, cx: a.x, cy: a.y, r: a.rad + 2.5, fill: 'bg', ef: 'einblenden' }, base));
        RE.forEach((e, i) => { const w1 = w0 + r.w[i] / r.s * 360; if (r.w[i] > 0) B.path(Object.assign({ id: 'a:' + r.o.id + ':' + e.k, segs: w1 - w0 > 359.9 ? GS.P.arc(a.x, a.y, a.rad, 0, 360, true).concat([['Z']], GS.P.arc(a.x, a.y, ri, 360, 0, true), [['Z']]) : GS.P.sektor(a.x, a.y, a.rad, ri, w0, w1), fill: e.color, stroke: 'bg', sw: 1.5, ef: 'einblenden', grp: e.k, bind: D.cellBind(r.r, B, e.k) }, base)); w0 = w1; });
        const t = pz(r.w[r.m] / r.s), tw = GS.textW(t, sm, 700, T), zk = { x: a.x - tw / 2, y: a.y - sm * 0.5, w: tw, h: sm }; if (tw < ri * 1.86 && S.frei(schrift, zk) && schrift.push(zk)) B.text(Object.assign({ id: 'z:' + r.o.id, x: a.x - ri, y: a.y - sm * 0.62, w: 2 * ri, h: sm * 1.24, text: t, size: sm, weight: 700, color: 'text', align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden', dl: 0.3 }, base));
        /* Name am Ring, bei Platzmangel das Kürzel */
        for (const nt of [r.name, kuerzel(r.o)]) { if (!nt) continue; const nw = GS.textW(nt, sm, 400, T) + 10, nh = sm * 1.28, b = S.umMarke(a.x, a.y, a.rad - 2, nw, nh, ['u', 'r', 'l', 'o']).concat(S.umMarke(a.x, a.y, a.rad + 12, nw, nh, ['r', 'l', 'ru', 'lu'])).find((q) => q.x >= M.x && q.y >= M.y && q.x + q.w <= M.x + M.w && q.y + q.h <= M.y + M.h && S.frei(belegt, q)); if (!b) continue;
          belegt.push(b); if (nt !== r.name) mitK.add(r.o); B.text(Object.assign({ id: 'n:' + r.o.id, x: b.x, y: b.y, w: nw, text: nt, size: sm, color: 'text', fill: GS.mix(T.c.bg, tint ? hell(r.m) : NEUTRAL(T), 0.15), rx: 3, align: 'center', maxLines: 1, ef: 'einblenden', dl: 0.3 }, base)); break; } });
      { const t = B.t('Zahl im Ring: größter Anteil'), tw = GS.textW(t, sm, 400, T) + 4, b = { x: M.x, y: M.y + M.h - sm * 1.3, w: tw, h: sm * 1.3 }; if (S.frei(belegt, b)) B.text({ id: 'zi', x: b.x, y: b.y, w: tw, text: t, size: sm, color: 'muted', maxLines: 1, st: s1, dim: false, role: 'legende', ef: 'einblenden' }); }
      if (!A.pan) return;
      if (sort === 'summe') L = nachS; else if (sort === 'erste') L = L.slice().sort((a, b) => b.w[0] / b.s - a.w[0] / a.s);
      const zh = GS.clamp((A.pan.h - sm * 1.8) / L.length, 42, 74), n = Math.min(L.length, Math.floor((A.pan.h - sm * 1.8) / zh)), hB = Math.min(28, zh * 0.42), px = A.pan.x, pw = A.pan.w; if (n < L.length) B.warnung('{n} Einträge passen nicht in die Balkenliste; ihre Anteile stehen in der Karte.', { n: L.length - n });
      B.text({ id: 'b:k', x: px, y: A.pan.y, w: pw, text: ein ? B.t('Anteile und Summe in {e}', { e: ein }) : B.t('Anteile und Summe'), size: sm, weight: 700, color: 'muted', maxLines: 1, st: s3, ef: 'einblenden', dim: false });
      L.slice(0, n).forEach((r, j) => { const y = A.pan.y + sm * 1.8 + j * zh, base = { st: s3, ord: j * 0.6, tip: tip(r) }, t = GS.fmt(r.s, dec), tw = GS.textW(t, sm, 700, T) + 4; let x = px;
        B.text(Object.assign({ id: 'b:n:' + r.o.id, x: px, y, w: pw - tw - 10, text: kurz(B, r.name + (mitK.has(r.o) ? ' (' + kuerzel(r.o) + ')' : ''), pw - tw - 12, sm, 400), size: sm, color: 'text', maxLines: 1, ef: 'einblenden' }, base)); B.text(Object.assign({ id: 'b:s:' + r.o.id, x: px + pw, y, anchor: 'end', text: t, size: sm, weight: 700, color: 'text', ef: 'einblenden' }, base));
        RE.forEach((e, i) => { const w = pw * r.w[i] / r.s; if (!(w > 0)) return; B.rect(Object.assign({ id: 'b:' + r.o.id + ':' + e.k, x, y: y + sm * 1.3, w: Math.max(1, w - 2), h: hB, fill: e.color, ef: 'wachsen', ori: 'links', grp: e.k, bind: D.cellBind(r.r, B, e.k) }, base)); const p = pz(r.w[i] / r.s); if (hB >= sm * 1.25 && GS.textW(p, sm, 700, T) + 14 < w) B.text(Object.assign({ id: 'b:p:' + r.o.id + ':' + e.k, x: x + 6, y: y + sm * 1.3, w: w - 12, h: hB, text: p, size: sm, weight: 700, color: GS.auf(e.color, T), va: 'middle', maxLines: 1, ef: 'einblenden', dl: 0.3, grp: e.k }, base)); x += w; }); });
    }
  });

  /* ================================================================ 260 Verläufe je Land */
  GS.modul({
    key: 'verlaufkarte', gruppe: 'zahlen', name: 'Verläufe je Land mit Karte', symbol: 'trend', schraegErlaubt: true,
    kurz: 'Entwicklung je Land oder Region über mehrere Zeitpunkte: kleine Liniendiagramme links und rechts der Karte, jedes mit seinem Land verbunden, die Karte eingefärbt nach der Veränderung vom ersten zum letzten Zeitpunkt. Für Welt, Kontinente, Ländergruppen und einzelne Länder mit ihren Regionen.',
    daten: { spalten: [LAND], frei: 'zahl', min: 2, orte: 'land' },
    felder: [F.gebiet, F.einheit, F.dec,
      { k: 'anzahl', typ: 'zahl', label: 'Zahl der Diagramme', std: 8, hilfe: '2 bis 12; alle weiteren Länder zeigt die Karte als Farbe' },
      { k: 'auswahl', typ: 'auswahl', label: 'Welche Länder', std: 'groesste', opt: [['groesste', 'die mit den höchsten letzten Werten'], ['veraenderung', 'die mit der stärksten Veränderung'], ['tabelle', 'die ersten der Tabelle']] },
      { k: 'skala', typ: 'auswahl', label: 'Skala der Linien', std: 'eigene', opt: [['eigene', 'je Land eigene Skala: zeigt die Form des Verlaufs'], ['gemeinsam', 'gemeinsame Skala: zeigt die Höhe']] }],
    plaene: [['std', 'Karte, Verläufe, Veränderung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In Kenia hat sich die Nutzung seit 2020 mehr als vervierfacht, in Südafrika geht sie seit 2023 zurück', untertitel: 'Aktive Nutzerinnen und Nutzer der Service-App je Land, in Tsd., 2020 bis 2026', quelle: 'Nutzungsstatistik der App, Beispieldaten',
      felder: { gebiet: 'Afrika', einheit: 'Tsd.', anzahl: 8, dec: 0 },
      daten: { spalten: [{ k: 'land', label: 'Land', typ: 'text' }].concat([2020, 2021, 2022, 2023, 2024, 2025, 2026].map((j) => ({ k: 'j' + j, label: String(j), typ: 'zahl' }))),
        zeilen: [['Nigeria', 210, 246, 301, 352, 398, 441, 472], ['Kenia', 74, 98, 142, 198, 251, 296, 334], ['Südafrika', 265, 281, 290, 302, 298, 291, 287], ['Ägypten', 160, 188, 205, 231, 262, 284, 309], ['Marokko', 92, 101, 118, 121, 134, 149, 158], ['Ghana', 48, 57, 71, 92, 104, 121, 133], ['Äthiopien', 31, 40, 38, 52, 69, 88, 109], ['Ruanda', 12, 19, 27, 36, 44, 52, 61], ['Tansania', 39, 45, 56, 63, 78, 90, 97], ['Senegal', 26, 31, 35, 41, 46, 50, 55], ['Tunesien', 57, 59, 55, 52, 49, 47, 45], ['Uganda', 22, 27, 34, 43, 51, 60, 68]] }
    },
    build(g, B) {
      const T = B.T, q = lesen(B, 'Welt'), std = B.plan === 'std', ein = D.einheit(B), sm = B.fs('klein'), lab = B.fs('label'), RE = B.reihen(), X = B.box;
      if (RE.length < 2) return B.warnung('Mindestens zwei Zeitpunkte als Zahlenspalten sind nötig.');
      const L = Array.from(q.M, ([o, r]) => { const w = RE.map((e) => GS.zahlLesen(r[e.k])), da = w.map((v, i) => (v == null ? null : i)).filter((i) => i != null), a = da[0], z = da[da.length - 1]; return { o, r, w, a, z, name: E.name(o), last: w[z], d: da.length > 1 && w[a] > 0 ? w[z] / w[a] - 1 : null }; }).filter((r) => r.last != null);
      B.luecke(GS.sum(L.map((r) => D.innen(r.w))));
      if (!L.length) { grund(B, E.karte(q.g, X)); return B.warnung('Für „{g}“ stehen keine Werte in der Tabelle. Im Reiter Daten trägt „Länder eintragen“ die passenden Namen ein.', { g: E.name(q.g) }); }
      const art = B.f('auswahl', 'groesste'), breit = X.w >= 1150, kMin = lab * 1.5 + sm * 1.4 + 58, zeilenMax = Math.max(1, Math.floor(((breit ? X.h : X.h * 0.52) + 22) / (kMin + 22))), nMax = Math.min(breit ? 12 : X.w >= 800 ? 6 : 4, 2 * zeilenMax), wunsch = Math.min(L.length, GS.clamp(Math.round(B.fn('anzahl', 8)), 2, 12)), n = Math.min(nMax, wunsch), W = (art === 'tabelle' ? L.slice() : L.slice().sort(art === 'veraenderung' ? (a, b) => Math.abs(b.d || 0) - Math.abs(a.d || 0) : (a, b) => b.last - a.last)).slice(0, n);
      if (n < wunsch) B.warnung('In dieses Format passen {n} Diagramme; die übrigen Länder zeigt die Karte als Farbe.', { n });
      const dec = D.dec(B, L.flatMap((r) => r.w.filter((v) => v != null))), fz = (v) => D.ztext(v, dec, ein), dT = (d) => (d == null ? '' : (d > 0.0005 ? '▲ ' : d < -0.0005 ? '▼ ' : '■ ') + pz(Math.abs(d), Math.abs(d) < 0.0995 ? 1 : 0)), s1 = std ? 1 : 0, s2 = std ? 2 : 0;
      const gemS = B.f('skala', 'eigene') === 'gemeinsam';
      /* Karte in der Mitte, Diagramme links und rechts; schmale Flächen: Diagramme in zwei Spalten unter der Karte */
      const cW = breit ? GS.clamp(X.w * 0.2, 250, 350) : (X.w - 40) / 2, legH = sm * (gemS ? 3.3 : 4.6), unten = breit ? 0 : Math.min(X.h * 0.52, Math.ceil(n / 2) * 150);
      const map = breit ? { x: X.x + cW + 40, y: X.y, w: X.w - 2 * cW - 80, h: X.h - legH - 8 } : { x: X.x, y: X.y, w: X.w, h: X.h - unten - legH - 20 }, K = E.karte(q.g, map), sw = grund(B, K), wo = new Map(K.F.map((f) => [f.o, f]));
      const ds = L.filter((r) => r.d != null).map((r) => r.d), dm = Math.max(0.01, ...ds.map(Math.abs)), beide = ds.some((d) => d < 0), farbe = (d) => (d == null ? NEUTRAL(T) : beide ? stufe(T.div, 0.5 + 0.5 * Math.sign(d) * (0.2 + 0.8 * Math.sqrt(Math.abs(d) / dm))) : stufe(T.seq, 0.24 + 0.76 * d / dm));
      if (std) { B.schritt(0, E.name(q.g)); B.schritt(1, B.t('Verlauf je {N}', { N: B.t(q.n1) })); B.schritt(2, B.t('Veränderung {a} bis {b}', { a: RE[0].label, b: RE[RE.length - 1].label })); }
      const tip = (r) => GS.tip(r.name, RE.map((e, i) => (r.w[i] == null ? null : e.label + ': ' + fz(r.w[i]))).filter(Boolean).slice(-7).concat([r.d != null ? B.t('Veränderung: {d}', { d: dT(r.d) }) : null]));
      L.forEach((r, i) => { const f = wo.get(r.o); if (f) fl(B, K, f, { fill: farbe(r.d), st: s2, ord: i * 0.3, tip: tip(r) }, sw); });
      /* Seiten: nach der Lage von West nach Ost teilen, je Seite von Nord nach Süd */
      const mitF = W.filter((r) => wo.get(r.o)).sort((a, b) => wo.get(a.o).x - wo.get(b.o).x), nl = Math.ceil(mitF.length / 2), nachY = (a) => a.sort((p, r) => wo.get(p.o).y - wo.get(r.o).y), li = nachY(mitF.slice(0, nl)), re = nachY(mitF.slice(nl));
      const alleV = W.flatMap((r) => r.w.filter((v) => v != null)), gem = B.f('skala', 'eigene') === 'gemeinsam', gy = [Math.min(0, ...alleV), GS.max(alleV)];
      const schmal = mitF.map((r) => ({ x: wo.get(r.o).x - 7, y: wo.get(r.o).y - 7, w: 14, h: 14 }));
      const karte = (r, b, seite, j) => {
        const f = wo.get(r.o), base = { st: s1, ord: j * 0.8, grp: 'l' + r.o.id, tip: tip(r) }, wt = fz(r.last), ww = GS.textW(wt, lab, 700, T) + 4, val = r.w.filter((v) => v != null), lo = gem ? gy[0] : GS.min(val), hi = gem ? gy[1] : GS.max(val);
        B.text(Object.assign({ id: 'v:n:' + r.o.id, x: b.x, y: b.y, w: b.w - ww - 12, text: kurz(B, r.name, b.w - ww - 14, lab, 700), size: lab, weight: 700, color: 'text', maxLines: 1, ef: 'einblenden' }, base)); B.text(Object.assign({ id: 'v:w:' + r.o.id, x: b.x + b.w, y: b.y, anchor: 'end', text: wt, size: lab, weight: 700, color: 'primary', ef: 'einblenden', bind: D.cellBind(r.r, B, RE[r.z].k) }, base));
        const y0 = b.y + lab * 1.5 + 6, y1 = b.y + b.h - sm * 1.4, xs = GS.lin(0, RE.length - 1, b.x + 4, b.x + b.w - 8), ys = GS.lin(lo, hi > lo ? hi : lo + 1, y1 - 4, y0 + sm * 0.95);
        B.line(Object.assign({ id: 'v:a:' + r.o.id, x1: b.x, y1: y1, x2: b.x + b.w, y2: y1, stroke: 'line', sw: 1.5, role: 'achse', ef: 'einblenden' }, base));
        const ab = D.abschnitte(r.w); ab.forEach(([a, z], i) => { if (z > a) B.path(Object.assign({ id: 'v:f:' + r.o.id + ':' + i, segs: GS.P.fromPts([[xs(a), y1]].concat(GS.range(z - a + 1).map((k) => [xs(a + k), ys(r.w[a + k])]), [[xs(z), y1]]), true), fill: 'primary', fillOp: 0.1, ef: 'einblenden', dl: 0.4 }, base)); });
        D.linienzug(B, Object.assign({ id: 'v:l:' + r.o.id, stroke: 'primary', sw: 3.5, ef: 'zeichnen' }, base), r.w.map((v, i) => (v == null ? null : [xs(i), ys(v)])));
        /* Anfangswert über dem Linienanfang, frei von der Linie; der Endwert steht oben rechts */
        if (r.a !== r.z) { const t = GS.fmt(r.w[r.a], dec), tw = GS.textW(t, sm, 700, T) + 4, x = xs(r.a) - 4; let y = ys(r.w[r.a]); for (let i = r.a + 1; i < r.w.length; i++) { if (r.w[i] == null) continue; const v = r.w[i - 1] == null ? r.w[i] : r.w[i - 1], q = GS.clamp((x + tw - xs(i - 1)) / (xs(i) - xs(i - 1)), 0, 1); y = Math.min(y, ys(v + (r.w[i] - v) * q)); if (xs(i) >= x + tw) break; } B.text(Object.assign({ id: 'v:s:' + r.o.id, x, y: Math.max(y0 - sm * 0.4, y - sm * 1.34), w: tw, text: t, size: sm, weight: 700, color: 'muted', maxLines: 1, ef: 'einblenden', bind: D.cellBind(r.r, B, RE[r.a].k) }, base)); }
        B.circle(Object.assign({ id: 'v:p:' + r.o.id, cx: xs(r.z), cy: ys(r.last), r: 6, fill: 'primary', stroke: 'bg', sw: 2, ef: 'einblenden', dl: 0.6 }, base));
        B.text(Object.assign({ id: 'v:j:' + r.o.id, x: b.x, y: y1 + 3, text: RE[0].label, size: sm, color: 'subtle', ef: 'einblenden' }, base)); B.text(Object.assign({ id: 'v:k:' + r.o.id, x: b.x + b.w, y: y1 + 3, anchor: 'end', text: RE[RE.length - 1].label, size: sm, color: 'subtle', ef: 'einblenden' }, base));
        if (r.d != null) B.text(Object.assign({ id: 'v:d:' + r.o.id, x: b.x + b.w * 0.25, y: y1 + 3, w: b.w * 0.5, text: dT(r.d), size: sm, weight: 700, color: r.d < 0 ? 'negText' : 'posText', align: 'center', maxLines: 1, ef: 'einblenden' }, base, { st: s2 }));
        if (breit) { const x0 = seite < 0 ? b.x + b.w + 10 : b.x - 10, ym = b.y + lab * 0.7; B.poly({ id: 'v:v:' + r.o.id, pts: [[x0, ym], [seite < 0 ? map.x : map.x + map.w, ym], [f.x, f.y]], stroke: 'lineStrong', sw: 1.5, st: s1, ord: j * 0.8, grp: 'l' + r.o.id, ef: 'zeichnen', role: 'connector' }); }
        B.circle(Object.assign({ id: 'v:m:' + r.o.id, cx: f.x, cy: f.y, r: 7, fill: 'text', stroke: 'bg', sw: 2.5, ef: 'einblenden' }, base));
        if (!breit) { const t = kuerzel(r.o) || r.name, tw = GS.textW(t, sm, 700, T) + 6, p = S.platziere(schmal, S.umMarke(f.x, f.y, 2, tw, sm * 1.24, ['r', 'l', 'o', 'u']), map); B.text(Object.assign({ id: 'v:o:' + r.o.id, x: p.x, y: p.y, w: tw, text: t, size: sm, weight: 700, color: 'text', fill: 'bg', rx: 3, align: 'center', maxLines: 1, ef: 'einblenden' }, base)); }
      };
      if (breit) [[li, X.x, -1], [re, X.x + X.w - cW, 1]].forEach(([A, x, s]) => { const lue = 22, h = Math.min(230, (X.h - lue * (A.length - 1)) / Math.max(1, A.length)), rest = Math.max(0, X.h - h * A.length) / Math.max(1, A.length - 1), sp = A.length > 1 ? Math.min(rest, 90) : 0, y0 = X.y + (X.h - A.length * h - (A.length - 1) * sp) / 2; A.forEach((r, j) => karte(r, { x, y: y0 + j * (h + sp), w: cW, h }, s, j + (s > 0 ? nl : 0))); });
      else { const h = unten / Math.ceil(mitF.length / 2) - 18; nachY(mitF.slice()).forEach((r, j) => karte(r, { x: X.x + (j % 2) * (cW + 40), y: X.y + X.h - unten + Math.floor(j / 2) * (h + 18), w: cW, h }, 0, j)); }
      /* Zeichenerklärung unter der Karte: Farbskala der Veränderung */
      const lw = Math.min(360, map.w * 0.6), lx = map.x + (map.w - lw) / 2, ly = map.y + map.h + 8, dn = Math.min(0, ...ds), dp = Math.max(0, ...ds), nn = GS.clamp(Math.round(6 * -dn / Math.max(1e-9, dp - dn)), 1, dp > 0 ? 5 : 6), st5 = beide ? GS.range(nn).map((i) => dn * (nn - i) / nn).concat(GS.range(6 - nn).map((i) => dp * (i + 1) / (6 - nn))) : [0, 0.25, 0.5, 0.75, 1].map((v) => v * dp), nz = st5.length, fw = lw / nz, yz = ly + sm * 1.4;
      B.text({ id: 'lg:t', x: map.x, y: ly, w: map.w, text: B.t('Veränderung {a} bis {b}', { a: RE[0].label, b: RE[RE.length - 1].label }), size: sm, color: 'muted', align: 'center', maxLines: 1, st: s2, dim: false, role: 'legende', ef: 'einblenden' });
      st5.forEach((v, i) => B.rect({ id: 'lg:' + i, x: lx + i * fw + 1, y: yz, w: fw - 2, h: 14, fill: farbe(v), st: s2, dim: false, role: 'legende', ef: 'einblenden' }));
      B.text({ id: 'lg:a', x: lx - 8, y: yz + 7, vAnchor: 'middle', anchor: 'end', text: beide ? '−' + pz(-dn) : pz(0), size: sm, color: 'muted', st: s2, dim: false, role: 'legende', ef: 'einblenden' }); B.text({ id: 'lg:b', x: lx + lw + 8, y: yz + 7, vAnchor: 'middle', text: dp > 0 ? '+' + pz(dp) : pz(0), size: sm, color: 'muted', st: s2, dim: false, role: 'legende', ef: 'einblenden' });
      if (!gemS) B.text({ id: 'lg:s', x: map.x, y: yz + 14 + sm * 0.4, w: map.w, text: B.t('Jede Linie hat ihre eigene Skala.'), size: sm, color: 'subtle', align: 'center', maxLines: 1, st: s1, dim: false, role: 'legende', ef: 'einblenden' });
    }
  });

  /* ================================================================ 261 Umrisse im Größenvergleich */
  GS.modul({
    key: 'umrisse', gruppe: 'vergleich', name: 'Kontinente und Länder im Vergleich (Umrisse)', symbol: 'waage',
    kurz: 'Umrisse von Kontinenten, Ländergruppen oder Ländern im gleichen Maßstab nebeneinander, darunter mehrere Verhältniswerte als Balken auf gemeinsamer Skala. Zeigt echte Größen ohne die Verzerrung üblicher Weltkarten und stellt Fläche, Bevölkerung, Umsatz oder andere Anteile gegenüber.',
    daten: { spalten: [{ k: 'land', label: 'Gebiet', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'massstab', typ: 'auswahl', label: 'Maßstab der Umrisse', std: 'gleich', opt: [['gleich', 'gleich: echter Größenvergleich'], ['fuellend', 'jeder Umriss füllt sein Feld']] },
      { k: 'russland', typ: 'auswahl', label: 'Umrisse von Europa und Asien', std: 'ganz', opt: [['ganz', 'Russland ganz bei Europa'], ['ural', 'getrennt am Ural']], hilfe: 'ändert nur die Umrisse, nicht die Zahlen der Tabelle' }, F.einheit, F.dec,
      { k: 'hoechste', typ: 'bool', label: 'Höchsten Wert je Zeile hervorheben', std: true }],
    plaene: [['std', 'Umrisse, dann Zeile für Zeile'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'In Asien leben sechs von zehn Menschen, in Afrika entstehen nur 3 % der Wirtschaftsleistung', untertitel: 'Anteil der Kontinente an Landfläche, Bevölkerung und Wirtschaftsleistung 2019 in %, ohne Antarktis', quelle: 'Natural Earth 2019; in den Zahlen zählt Russland ganz zu Europa', kennzeichnung: '',
      felder: { massstab: 'gleich', russland: 'ural', einheit: '%', dec: 0 },
      daten: { spalten: [{ k: 'land', label: 'Kontinent', typ: 'text' }, { k: 'flaeche', label: 'Landfläche', typ: 'zahl' }, { k: 'einwohner', label: 'Bevölkerung', typ: 'zahl' }, { k: 'bip', label: 'Wirtschaftsleistung', typ: 'zahl' }],
        zeilen: [['Asien', 23.2, 59.5, 38], ['Afrika', 22.3, 17, 2.8], ['Nordamerika', 18, 7.6, 28.4], ['Europa', 17, 9.7, 24.5], ['Südamerika', 13.1, 5.6, 4.4], ['Ozeanien', 6.3, 0.6, 1.9]] }
    },
    build(g, B) {
      const T = B.T, X = B.box, std = B.plan === 'std', ein = D.einheit(B), sm = B.fs('klein'), lab = B.fs('label'), RE = B.reihen(), fremd = [], ural = B.f('russland', 'ganz') === 'ural';
      const L = B.zeilen().map((r) => { const o = E.gebiet(String(r.land || '').trim() || '?'); if (!o) { if (String(r.land || '').trim()) fremd.push(r.land); return null; } return { o, r, name: E.name(o), u: E.umriss(o, ural) }; }).filter(Boolean).slice(0, 8);
      if (fremd.length) B.warnung('Nicht erkannt und nicht gezeigt: {l}.', { l: fremd.slice(0, 4).join(', ') }); if (!L.length) return B.warnung('Keine Daten.');
      const n = L.length, gleich = B.f('massstab', 'gleich') === 'gleich', nameH = lab * 1.6, mH = sm * 1.9;
      let zh = RE.length ? GS.clamp(X.h * 0.13, sm * 1.4 + 38, 104) : 0, unten = RE.length * zh + (RE.length ? 10 : 0), aH = X.h - unten - nameH - mH - 16; const knapp = RE.length > 0 && aH < 150;
      /* niedrige Fläche: Zeilennamen in einer Spalte links, damit die Umrisse Platz behalten */
      const zw = knapp ? Math.min(X.w * 0.22, GS.max(RE.map((e) => GS.textW(e.label, sm, 700, T))) + 28) : 0, XL = X.x + zw, XW = X.w - zw, lue = knapp ? 18 : 28, minW = Math.min(230, (XW - lue * (n - 1)) / n);
      if (knapp) { zh = Math.min(sm * 1.7, Math.max(sm * 1.35, (X.h - nameH - mH - 90) / RE.length)); unten = RE.length * zh + 6; aH = X.h - unten - nameH - mH - 12; }
      if (aH < 40) return B.warnung('Zu wenig Höhe für die Umrisse: weniger Zeilen oder ein höheres Format wählen.');
      const bw = (l) => l.u.b[2] - l.u.b[0], bh = (l) => l.u.b[3] - l.u.b[1]; let s = null, W;
      if (gleich) { /* größter gemeinsamer Maßstab, bei dem alle Felder nebeneinander passen */ let a = 0, b = Math.min(...L.map((l) => aH / bh(l))); const br = (q) => GS.sum(L.map((l) => Math.max(minW, bw(l) * q))) + lue * (n - 1); if (br(b) > XW) { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (br(m) > XW) b = m; else a = m; } s = a; } else s = b; W = L.map((l) => Math.max(minW, bw(l) * s)); } else W = L.map(() => (XW - lue * (n - 1)) / n);
      const frei = XW - GS.sum(W) - lue * (n - 1); W = W.map((w) => w + Math.max(0, frei) / n); let x = XL; L.forEach((l, i) => { l.x = x; l.w = W[i]; x += W[i] + lue; });
      const werte = RE.map((e) => L.map((l) => GS.zahlLesen(l.r[e.k]))), alle = werte.flat().filter((v) => v != null), dec = D.dec(B, alle), vmax = Math.max(1e-9, ...alle), fz = (v) => D.ztext(v, dec, ein); B.luecke(werte.flat().filter((v) => v == null).length);
      if (std) { B.schritt(0, B.t('Umrisse')); RE.forEach((e, i) => B.schritt(i + 1, e.label)); }
      /* Hinweis zum Maßstab und zur Trennung am Ural, in der längsten Fassung, die in die Zeile passt */
      const hinweis = (s) => {
        const amUral = ural && L.some((l) => /^k-(EU|AS)$/.test(l.o.id)), y1 = X.y + 8, km = gleich ? [5000, 2000, 1000, 500, 200, 100, 50, 20, 10].find((k) => k * s <= 190) || 10 : 0, xt = gleich ? X.x + km * s + 12 : X.x, kmT = B.t('{n} km', { n: GS.fmt(km, 0) }), U1 = B.t('Umrisse von Europa und Asien am Ural getrennt'), U2 = B.t('Europa und Asien am Ural getrennt'), M1 = gleich ? kmT + ', ' + B.t('gleicher Maßstab für alle') : B.t('Umrisse nicht im gleichen Maßstab');
        const hin = (amUral ? [M1 + '; ' + U1, M1 + '; ' + U2, (gleich ? kmT + '; ' : '') + U2] : [M1, gleich ? kmT : M1]).find((t) => xt + GS.textW(t, sm, 400, T) <= X.x + X.w) || (gleich ? kmT : '');
        if (gleich) B.line({ id: 'ms', x1: X.x, y1, x2: X.x + km * s, y2: y1, stroke: 'lineStrong', sw: 3, st: 0, dim: false, role: 'legende', ef: 'einblenden' });
        if (hin) B.text({ id: 'ms:t', x: xt, y: y1 - sm * 0.62, text: hin, size: sm, color: 'muted', st: 0, dim: false, role: 'legende', ef: 'einblenden' });
      };
      /* schmale Fläche, auf der Namen nebeneinander abgeschnitten würden: je Gebiet eine Zeile, die Werte als Spalten daneben */
      const kopfH = RE.length ? sm * 2.7 : 0, rh = (X.h - mH - kopfH) / n;
      if (n > 1 && !knapp && rh >= 56 && L.some((l) => GS.textW(l.name, sm, 700, T) > l.w - 2)) {
        const nw = Math.min(X.w * 0.28, GS.max(L.map((l) => GS.textW(l.name, lab, 700, T))) + 8), ub = Math.min(X.w * 0.19, rh * 1.5), wv = GS.max(alle.map((v) => GS.textW(fz(v), lab, 700, T)).concat([0])) + 10, R2 = RE.slice(0, Math.max(1, Math.floor((X.w - ub - nw - 32) / (wv + 46)))), x0 = X.x + ub + 16 + nw + 16, frei = X.x + X.w - x0,
          /* Spaltenbreite nach dem längsten Wort der Überschrift, damit es nicht getrennt wird, wenn der Platz reicht */
          wort = R2.map((e) => GS.max(String(e.label).split(/\s+/).map((t) => GS.textW(t, sm, 700, T))) + 16), rest = (frei - GS.sum(wort)) / Math.max(1, R2.length), cb = rest >= 0 ? wort.map((w) => w + rest) : wort.map(() => frei / R2.length), cx = cb.map((_, j) => x0 + GS.sum(cb.slice(0, j))), bm = Math.max(20, Math.min(...cb) - wv - 14), y0 = X.y + mH + kopfH, hB = Math.min(28, rh * 0.38);
        if (R2.length < RE.length) B.warnung('Auf dieser Breite sind {n} von {m} Spalten zu sehen.', { n: R2.length, m: RE.length });
        const q = Math.min(...L.map((l) => Math.min(ub / bw(l), (rh - 14) / bh(l)))); hinweis(gleich ? q : null);
        L.forEach((l, i) => { const m = y0 + rh * (i + 0.5), h = gleich ? bh(l) * q : rh - 14, w = gleich ? bw(l) * q : ub, tip = GS.tip(l.name, RE.map((e, j) => (werte[j][i] == null ? null : e.label + ': ' + fz(werte[j][i])))), U = E.umrissSegs(l.o, { x: X.x + (gleich ? (ub - w) / 2 : 0), y: m - h / 2, w, h }, gleich ? q : null, ural);
          B.line({ id: 'zl:' + i, x1: X.x, y1: y0 + rh * i, x2: X.x + X.w, y2: y0 + rh * i, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
          B.path({ id: 'u:' + i, segs: U.segs, fill: 'primary', stroke: 'primary', sw: 1, st: 0, ord: i, ef: 'einblenden', tip, grp: 'u' + i });
          B.text({ id: 'u:n' + i, x: X.x + ub + 16, y: m, vAnchor: 'middle', w: nw, text: kurz(B, l.name, nw, lab, 700), size: lab, weight: 700, color: 'text', maxLines: 1, st: 0, ord: i, ef: 'einblenden', grp: 'u' + i, tip }); });
        R2.forEach((e, j) => { const x = cx[j], st = std ? j + 1 : 0, mx = Math.max(...werte[j].filter((v) => v != null));
          B.text({ id: 'z:t' + j, x, y: y0 - 8 - sm * 2.5, w: cb[j] - 8, h: sm * 2.5, va: 'bottom', text: e.label, size: sm, weight: 700, color: 'muted', maxLines: 2, st, dim: false, ef: 'einblenden' });
          L.forEach((l, i) => { const v = werte[j][i]; if (v == null) return; const w = Math.max(2, Math.max(0, v) / vmax * bm), top = B.fb('hoechste', true) && v === mx, m = y0 + rh * (i + 0.5), tip = GS.tip(l.name, [e.label + ': ' + fz(v)]), bind = D.cellBind(l.r, B, e.k);
            B.rect({ id: 'z:b' + j + ':' + i, x, y: m - hB / 2, w, h: hB, fill: top || !B.fb('hoechste', true) ? T.c.primary : GS.mix(T.c.primary, T.c.bg, 0.5), st, ord: i, ef: 'wachsen', ori: 'links', tip, bind, grp: 'u' + i });
            B.text({ id: 'z:w' + j + ':' + i, x: x + w + 8, y: m, vAnchor: 'middle', text: fz(v), size: lab, weight: top ? 700 : 400, color: 'text', st, ord: i, dl: 0.3, ef: 'zaehlen', zahl: D.zahl(v, dec, ein), tip, bind, grp: 'u' + i }); }); });
        return;
      }
      const boden = X.y + mH + aH;
      L.forEach((l, i) => { const h = gleich ? bh(l) * s : aH, U = E.umrissSegs(l.o, { x: l.x, y: gleich ? boden - h : X.y + mH, w: gleich ? bw(l) * s : l.w, h }, gleich ? s : null, ural), tip = GS.tip(l.name, RE.map((e, j) => (werte[j][i] == null ? null : e.label + ': ' + fz(werte[j][i]))));
        B.path({ id: 'u:' + i, segs: U.segs, fill: 'primary', stroke: 'primary', sw: 1, st: 0, ord: i, ef: 'einblenden', tip, grp: 'u' + i });
        const ng = GS.textW(l.name, lab, 700, T) <= l.w - 2 ? lab : sm;
        B.text({ id: 'u:n' + i, x: l.x, y: boden + 14, w: l.w, text: kurz(B, l.name, l.w - 2, ng, 700), size: ng, weight: 700, color: 'text', align: gleich ? 'left' : 'center', maxLines: 1, st: 0, ord: i, ef: 'einblenden', grp: 'u' + i, tip }); });
      hinweis(s);
      const y0 = X.y + X.h - RE.length * zh, vt = GS.max(alle.map((v) => GS.textW(fz(v), lab, 700, T))) + 12, bMax = Math.max(40, Math.min(...W) - vt);
      RE.forEach((e, j) => { const y = y0 + j * zh, st = std ? j + 1 : 0, mx = Math.max(...werte[j].filter((v) => v != null));
        B.line({ id: 'z:l' + j, x1: X.x, y1: y, x2: X.x + X.w, y2: y, stroke: 'line', sw: 1.5, st, dim: false, role: 'raster', ef: 'einblenden' });
        B.text({ id: 'z:t' + j, x: X.x, y: knapp ? y + (zh - sm * 1.25) / 2 : y + 7, w: knapp ? zw - 12 : X.w, text: knapp ? kurz(B, e.label, zw - 14, sm, 700) : e.label, size: sm, weight: 700, color: 'muted', maxLines: 1, st, dim: false, ef: 'einblenden' });
        const by = knapp ? y + zh * 0.2 : y + 7 + sm * 1.35, hB = knapp ? zh * 0.6 : Math.min(30, zh - sm * 1.35 - 18); L.forEach((l, i) => { const v = werte[j][i]; if (v == null) return; const w = Math.max(2, Math.max(0, v) / vmax * bMax), top = B.fb('hoechste', true) && v === mx, f = top || !B.fb('hoechste', true) ? T.c.primary : GS.mix(T.c.primary, T.c.bg, 0.5), tip = GS.tip(l.name, [e.label + ': ' + fz(v)]), bind = D.cellBind(l.r, B, e.k);
          B.rect({ id: 'z:b' + j + ':' + i, x: l.x, y: by, w, h: hB, fill: f, st, ord: i, ef: 'wachsen', ori: 'links', tip, bind, grp: 'u' + i });
          B.text({ id: 'z:w' + j + ':' + i, x: l.x + w + 9, y: by + hB / 2, vAnchor: 'middle', text: fz(v), size: lab, weight: top ? 700 : 400, color: 'text', st, ord: i, dl: 0.3, ef: 'zaehlen', zahl: D.zahl(v, dec, ein), tip, bind, grp: 'u' + i }); }); });
    }
  });

  /* ================================================================ 262 Länderprofil */
  GS.modul({
    key: 'landprofil', gruppe: 'zahlen', name: 'Länderprofil mit Regionen', symbol: 'dokument', schraegErlaubt: true,
    kurz: 'Ein Land auf einen Blick: Lage auf dem Globus, Einwohner, Fläche und Wirtschaftsleistung aus den eingebauten Daten, eigene Kennzahlen, die Karte mit Werten je Region und die Rangliste der Regionen mit Veränderung zum Vorjahr. Für jedes Land der Erde.',
    daten: { spalten: [{ k: 'land', label: 'Region', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }, { k: 'vorjahr', label: 'Vorjahr (optional)', typ: 'zahl' }], pflicht: ['wert'], orte: 'land' },
    felder: [Object.assign({}, F.gebiet, { label: 'Land', std: 'Deutschland', hilfe: 'jedes Land, zum Beispiel Deutschland, Kenia, Japan' }), F.einheit, F.dec,
      { k: 'was', typ: 'text', label: 'Was die Werte zeigen', std: '', hilfe: 'zum Beispiel Wartungsverträge; Überschrift der Rangliste' },
      { k: 'steckbrief', typ: 'bool', label: 'Einwohner, Fläche und Wirtschaftsleistung zeigen', std: true },
      { k: 'kennzahlen', typ: 'liste', label: 'Eigene Kennzahlen', sub: [{ k: 'name', typ: 'text', label: 'Bezeichnung' }, { k: 'wert', typ: 'text', label: 'Wert' }] }, F.hebe],
    plaene: [['std', 'Lage und Steckbrief, Regionen, Rangliste'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Bundesländer tragen die Hälfte der Wartungsverträge, am stärksten wächst Sachsen', untertitel: 'Laufende Wartungsverträge je Bundesland, Ende 2026', quelle: 'Beispieldaten; Steckbrief: Natural Earth 2019',
      felder: { gebiet: 'Deutschland', was: 'Wartungsverträge', kennzahlen: [{ name: 'Standorte', wert: '14' }, { name: 'Servicepartner', wert: '86' }] },
      daten: { spalten: [{ k: 'land', label: 'Bundesland', typ: 'text' }, { k: 'wert', label: '2026', typ: 'zahl' }, { k: 'vorjahr', label: '2025', typ: 'zahl' }],
        zeilen: [['Nordrhein-Westfalen', 4820, 4610], ['Bayern', 4370, 4050], ['Baden-Württemberg', 3940, 3880], ['Niedersachsen', 2150, 2060], ['Hessen', 2080, 2110], ['Sachsen', 1460, 1220], ['Rheinland-Pfalz', 1190, 1150], ['Berlin', 1120, 1010], ['Schleswig-Holstein', 890, 870], ['Hamburg', 860, 900], ['Brandenburg', 740, 650], ['Thüringen', 610, 590], ['Sachsen-Anhalt', 560, 570], ['Mecklenburg-Vorpommern', 430, 400], ['Saarland', 340, 350], ['Bremen', 260, 250]] }
    },
    build(g, B) {
      const T = B.T, X = B.box, std = B.plan === 'std', ein = D.einheit(B), sm = B.fs('klein'), lab = B.fs('label'), roh = E.gebiet(B.f('gebiet', 'Deutschland'));
      if (roh && roh.art !== 'land') B.warnung('Das Länderprofil zeigt ein einzelnes Land: Im Feld „Land“ steht „{g}“.', { g: E.name(roh) });
      const q = lesen(B, 'Deutschland'), l = q.g.land, s1 = std ? 1 : 0, s2 = std ? 2 : 0;
      const L = Array.from(q.M, ([o, r]) => ({ o, r, v: GS.num(r.wert), p: GS.zahlLesen(r.vorjahr), name: E.name(o) })).sort((a, b) => b.v - a.v), dec = D.dec(B, L.map((r) => r.v)), fz = (v) => D.ztext(v, dec, ein);
      const breit = X.w >= 1400, mW = breit ? X.w * 0.19 : 0, A = aufteilen(Object.assign(Object.create(B), { box: { x: X.x + (mW ? mW + 48 : 0), y: X.y, w: X.w - (mW ? mW + 48 : 0), h: X.h } }), L.length > 1, 0.31);
      const K = E.karte(q.g, A.map), sw = grund(B, K), wo = new Map(K.F.map((f) => [f.o, f]));
      if (std) { B.schritt(0, B.t('Lage und Steckbrief')); if (L.length) B.schritt(1, B.t('Werte je Region')); if (A.pan) B.schritt(2, B.t('Rangliste der Regionen')); }
      if (breit) {
        const Z = []; if (l && B.fb('steckbrief', true)) { const gr = (v) => (v >= 1e6 ? D.ztext(v / 1e6, v < 1e8 ? 1 : 0, B.t('Mio.')) : GS.fmt(v, 0)); Z.push([B.t('Einwohner {j}', { j: l.popJ }), gr(l.pop)], [B.t('Fläche'), D.ztext(l.km2 >= 1e6 ? l.km2 / 1e6 : Math.round(l.km2 / 100) * 100 || l.km2, l.km2 >= 1e6 ? 1 : 0, l.km2 >= 1e6 ? B.t('Mio. km²') : 'km²')]); if (l.bip > 0 && l.pop > 0) Z.push([B.t('Wirtschaftsleistung je Einwohner {j}', { j: l.bipJ }), D.ztext(Math.round(l.bip * 1e6 / l.pop / 100) * 100, 0, B.t('US-Dollar'))]); }
        B.liste('kennzahlen').forEach((k) => { if (k.name || k.wert) Z.push([String(k.name || ''), String(k.wert || '')]); });
        const fsW = B.fs('untertitel'), hZ = GS.sum(Z.map((z) => B.mass(z[0], sm, 400, mW).h + fsW * 1.3 + 14)), r = GS.clamp((X.h - hZ - 34) / 2, 64, Math.min(mW / 2 - 4, 150)), cx = X.x + r + 2, cy = X.y + r + 2, G = E.globus(q.g, cx, cy, r);
        B.circle({ id: 'gl', cx, cy, r, fill: UMGEBUNG(T), stroke: 'lineStrong', sw: 1.5, st: 0, dim: false, ef: 'einblenden' }); G.land.forEach((x) => B.path({ id: 'gl:' + x.id, segs: x.segs, fill: T.c.compare, stroke: T.c.compare, sw: 0.8, st: 0, dim: false, role: 'raster', ef: 'einblenden' })); B.path({ id: 'gl:z', segs: G.ziel, fill: 'accent', stroke: 'accent', sw: 1.5, st: 0, dim: false, ef: 'einblenden', tip: GS.tip(E.name(q.g), []) });
        if (l && l.km2 < 60000) B.circle({ id: 'gl:p', cx: G.p[0], cy: G.p[1], r: 12, fill: null, stroke: 'accent', sw: 3, st: 0, dim: false, ef: 'einblenden' });
        let y = X.y + 2 * r + 34;
        Z.forEach((z, i) => { const h = B.mass(z[0], sm, 400, mW).h; if (y + h + fsW * 1.3 > X.y + X.h) return; B.text({ id: 'f:n' + i, x: X.x, y, w: mW, text: z[0], size: sm, color: 'muted', maxLines: 2, st: 0, ord: i, dim: false, ef: 'einblenden' }); B.text({ id: 'f:w' + i, x: X.x, y: y + h, w: mW, text: z[1], size: fsW, weight: 700, color: 'text', maxLines: 1, st: 0, ord: i, dim: false, ef: 'einblenden' }); y += h + fsW * 1.3 + 14; });
      }
      if (!L.length) return B.warnung('Für „{g}“ stehen keine Werte in der Tabelle. Im Reiter Daten trägt „Länder eintragen“ die passenden Namen ein.', { g: E.name(q.g) });
      const lo = Math.min(0, ...L.map((r) => r.v)), hi = GS.max(L.map((r) => r.v)), farbe = (v) => stufe(T.seq, (T.dark ? 0.4 : 0.2) + (T.dark ? 0.6 : 0.8) * Math.sqrt(GS.clamp((v - lo) / Math.max(1e-9, hi - lo), 0, 1))), sum = GS.sum(L.map((r) => r.v));
      L.forEach((r, i) => { r.d = r.p > 0 ? r.v / r.p - 1 : null; r.f = farbe(r.v); r.bind = D.cellBind(r.r, B, 'wert'); const dT = r.d == null ? (r.p === 0 && r.v > 0 ? '▲ ' + B.t('neu') : '') : (r.d > 0.0005 ? '▲ ' : r.d < -0.0005 ? '▼ ' : '■ ') + pz(Math.abs(r.d), 1); r.tip = GS.tip(r.name, [fz(r.v), sum > 0 ? B.t('Anteil: {p}', { p: pz(r.v / sum, 1) }) : null, dT ? B.t('zum Vorjahr: {d}', { d: dT }) : null, B.t('Rang {r} von {n}', { r: i + 1, n: L.length })]); r.t = fz(r.v) + (dT ? '  ' + dT : ''); const f = wo.get(r.o); if (!f) return; const o = { st: s1, ord: i * 0.6, tip: r.tip, bind: r.bind }; fl(B, K, f, Object.assign({ fill: r.f }, o), sw); });
      const mitF = L.filter((r) => wo.get(r.o) && !wo.get(r.o).neben), stil = stilVon(B, mitF.map((r) => [wo.get(r.o), GS.fmt(r.v, dec)])), belegt = [], ohneS = [];
      mitF.forEach((r) => { const f = wo.get(r.o), o = { st: s1, ord: L.indexOf(r) * 0.6 + 1, tip: r.tip, bind: r.bind }; if (!schild(B, f, GS.fmt(r.v, dec), stil, r.f, belegt, o)) ohneS.push({ f, t: titelVon(r.o, stil) + ' ' + GS.fmt(r.v, dec), weit: 430, o }); });
      /* unbeschriftete Regionen am Kartenrand: alle, wenn es wenige sind, sonst die größten Werte */
      schilder(B, K, ohneS.slice(0, ohneS.length <= 8 ? 8 : 5), belegt);
      rahmenUm(B, K, q.hebe, s2);
      if (A.pan) { const w = B.f('was', '') || B.t('Wert'), mV = L.some((r) => r.p != null), t = mV ? [w + ', ' + B.t('Veränderung zum Vorjahr'), w + ', ' + B.t('▲▼ zum Vorjahr'), w].find((x) => GS.textW(x, sm, 700, T) < A.pan.w) || w : w; rang(B, A.pan, L, { titel: t, st: s2, st2: s2, hebe: q.hebe, kz: stil === 'code' }); }
    }
  });
})();
