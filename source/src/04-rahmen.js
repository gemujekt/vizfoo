/* vizfoo · Rahmen (Titel, Untertitel, Quelle) und gemeinsame Diagrammhilfen */
'use strict';

/* Rahmenarten; die Bezeichnungen werden beim Anzeigen übersetzt (GS.t) */
GS.RAHMEN = [['voll', 'Mit Titel, Untertitel und Quelle'], ['schlicht', 'Nur Grafik und Quelle'], ['ohne', 'Nur Grafik']];

/* ---------------------------------------------------------------- Freizuhaltende Flächen
   Bereiche der Folie, die vizfoo nicht belegt, weil dort eine fremde Vorlage schreibt (Logo, Fußzeile, Seitenzahl) oder weil sie
   frei bleiben müssen. Angaben in Pixeln einer Folie mit 1080 Pixeln Höhe: Randstreifen (oben, unten, links, rechts), Rechtecke in den
   Ecken ({ b, h }) und Angaben, die die Vorlage selbst schreibt (ohne: quelle, kennzeichnung, vermerk).
   Quelle der Angabe: die Grafik (g.sperre: Objekt oder 'keine'), sonst das Projekt je Design (meta.sperren[Design]), sonst das Design (T.sperre). */
GS.ECKEN = [['oben-links', 'Oben links'], ['oben-rechts', 'Oben rechts'], ['unten-links', 'Unten links'], ['unten-rechts', 'Unten rechts']];
GS.SPERRE_OHNE = [['quelle', 'Quelle'], ['kennzeichnung', 'Kennzeichnung'], ['vermerk', 'Klassifizierung']];
GS.sperreNorm = (x) => {
  if (!x || typeof x !== 'object') return null;
  const n = (v, max) => GS.clamp(Math.round(+v || 0), 0, max), o = { oben: n(x.oben, 400), unten: n(x.unten, 400), links: n(x.links, 700), rechts: n(x.rechts, 700), ecken: {}, ohne: [] };
  GS.ECKEN.forEach((k) => { const e = x.ecken && x.ecken[k[0]]; if (e && +e.b > 0 && +e.h > 0) o.ecken[k[0]] = { b: n(e.b, 900), h: n(e.h, 500) }; });
  o.ohne = GS.SPERRE_OHNE.map((k) => k[0]).filter((k) => Array.isArray(x.ohne) && x.ohne.includes(k));
  return o;
};
GS.sperreLeer = (o) => !o || !(o.oben || o.unten || o.links || o.rechts || Object.keys(o.ecken || {}).length || (o.ohne || []).length);
/* Angabe des Designs im Projekt, sonst die des Designs selbst */
GS.sperreDesign = (T, projekt) => { const m = projekt && projekt.meta && projekt.meta.sperren, p = m && T ? m[T.id] : null; return p === 'keine' ? null : GS.sperreNorm(p || (T && T.sperre)); };
GS.sperreVon = (g, T, projekt) => {
  const f = GS.FORMATE[g && g.format]; if (f && f.folie) return null;   /* Folienanteile liegen innerhalb einer fremden Folie */
  if (g && g.sperre === 'keine') return null;
  const o = g && g.sperre && typeof g.sperre === 'object' ? GS.sperreNorm(g.sperre) : GS.sperreDesign(T, projekt);
  return GS.sperreLeer(o) ? null : o;
};
/* Rechtecke der freizuhaltenden Flächen in Szenenkoordinaten */
GS.sperreFlaechen = (o, W, H) => {
  if (!o) return [];
  const s = Math.min(W, H) / 1080, v = (x) => Math.round(x * s), r = [];
  if (o.oben) r.push({ x: 0, y: 0, w: W, h: v(o.oben) }); if (o.unten) r.push({ x: 0, y: H - v(o.unten), w: W, h: v(o.unten) });
  if (o.links) r.push({ x: 0, y: 0, w: v(o.links), h: H }); if (o.rechts) r.push({ x: W - v(o.rechts), y: 0, w: v(o.rechts), h: H });
  Object.keys(o.ecken).forEach((k) => { const e = o.ecken[k], b = v(e.b), h = v(e.h); r.push({ x: /rechts/.test(k) ? W - b : 0, y: /unten/.test(k) ? H - h : 0, w: b, h }); });
  return r;
};

GS.rahmen = (g, B, m) => {
  const T = B.T, W = B.W, H = B.H, s = Math.min(W, H) / 1080;
  const art = g.rahmen || 'voll';
  const proj = B.ctx.projekt || {};
  const mx = Math.round((art === 'ohne' ? 40 : (art === 'schlicht' ? 64 : 96)) * Math.max(0.7, s));
  /* freizuhaltende Flächen: Ränder rücken ein, Titel und Fußzeile weichen den Ecken aus */
  const sp = GS.sperreVon(g, T, proj), sv = (x) => Math.round((x || 0) * s), P = Math.round(24 * s), ohne = (k) => !!(sp && sp.ohne.includes(k));
  const ecke = (k) => (sp && sp.ecken[k] ? { b: sv(sp.ecken[k].b), h: sv(sp.ecken[k].h) } : { b: 0, h: 0 });
  const eOL = ecke('oben-links'), eOR = ecke('oben-rechts'), eUL = ecke('unten-links'), eUR = ecke('unten-rechts');
  const xl = Math.max(mx, sp && sp.links ? sv(sp.links) + P : 0), xr = Math.max(mx, sp && sp.rechts ? sv(sp.rechts) + P : 0), su = sp ? sv(sp.unten) : 0;
  B.sperrFl = GS.sperreFlaechen(sp, W, H);
  let top = art === 'ohne' ? 40 : (art === 'schlicht' ? 56 : 64);
  if (sp && sp.oben) top = Math.max(top, sv(sp.oben) + P);
  const uMax = H - (su ? su + P : 0);
  let bottom = Math.min(H - (art === 'ohne' ? 40 : 52), uMax);
  const base = { st: 0, ef: 'einblenden', dim: false, ord: 0 };
  /* Zeile auf Höhe y: links und rechts an den oberen Ecken vorbei */
  const zeile = (y) => { const l = y < eOL.h + P / 2 ? Math.max(xl, eOL.b + P) : xl, r = y < eOR.h + P / 2 ? Math.max(xr, eOR.b + P) : xr; return { x: l, w: Math.max(200, W - l - r) }; };
  if (art === 'voll') {
    if (g.titel) {
      const z = zeile(top);
      const t = B.text(Object.assign({}, base, { id: 'titel', role: 'titel', bind: 'titel', x: z.x, y: top, w: z.w, text: g.titel, size: GS.FS.titel, min: 40, weight: 700, color: 'title', maxLines: W < 1200 ? 3 : 2 }));   /* schmale Flächen (halbe Folie, 1:1, hochkant): drei Zeilen */
      top = t.y + t.h + 10;
    }
    if (g.untertitel) {
      const z = zeile(top);
      const u = B.text(Object.assign({}, base, { id: 'untertitel', role: 'untertitel', bind: 'untertitel', x: z.x, y: top, w: z.w, text: g.untertitel, size: GS.FS.untertitel, min: 24, color: 'muted', maxLines: 2, ord: 1 }));
      top = u.y + u.h;
    }
    top += g.titel || g.untertitel ? 40 : 0;
  }
  if (Math.max(eOL.h, eOR.h)) top = Math.max(top, Math.max(eOL.h, eOR.h) + P);
  if (art !== 'ohne') {
    const fy = H - Math.max(52, su ? su + 44 : 0);
    /* Fußzeile: an den unteren Ecken vorbei, wenn sie auf deren Höhe liegt */
    const fl = fy + 30 > H - eUL.h ? Math.max(xl, eUL.b + P) : xl, fr = fy + 30 > H - eUR.h ? Math.max(xr, eUR.b + P) : xr;
    const parts = [];
    /* Fußzeile in der Sprache der Grafiken; ein vorangestelltes „Quelle:“ oder „Source:“ wird nicht verdoppelt */
    if (g.quelle && !ohne('quelle')) parts.push(GS.tg('Quelle: {q}', { q: String(g.quelle).replace(/^\s*(quelle|source):\s*/i, '') }));
    const kz = ohne('kennzeichnung') ? '' : GS.kennzLabel(g.kennzeichnung);
    const vermerk = !ohne('vermerk') && proj.meta && proj.meta.vermerk && proj.meta.klassifizierung ? GS.tg('Klassifizierung: {k}', { k: GS.tg(String(proj.meta.klassifizierung)) }) : '';
    let rechtsW = 0;
    if (vermerk) { const v = B.text(Object.assign({}, base, { id: 'vermerk', role: 'vermerk', x: W - fr, y: fy, text: vermerk, size: GS.FS.klein, color: 'muted', anchor: 'end', ord: 2 })); rechtsW += v.w + 24; }
    if (kz) {
      const cw = GS.textW(kz, GS.FS.klein, 400, T) + 24, cx = W - fr - rechtsW - cw;
      B.rect(Object.assign({}, base, { id: 'kennz:f', role: 'kennz', x: cx, y: fy - 4, w: cw, h: 32, rx: 16, fill: T.dark ? 'panel2' : 'hinweis', ord: 2 }));
      B.text(Object.assign({}, base, { id: 'kennz', role: 'kennz', x: cx, y: fy - 4, w: cw, h: 32, text: kz, size: GS.FS.klein, color: T.dark ? 'text' : T.grau.g1000, align: 'center', va: 'middle', ord: 2 }));
      rechtsW += cw + 24;
    }
    if (parts.length) B.text(Object.assign({}, base, { id: 'quelle', role: 'quelle', bind: 'quelle', x: fl, y: fy, w: W - fl - fr - rechtsW, text: parts.join('  ·  '), size: GS.FS.klein, color: 'muted', maxLines: 1, ord: 2 }));
    if (g.fussnote) {
      const fh = B.mass(g.fussnote, GS.FS.klein, 400, W - fl - fr);
      B.text(Object.assign({}, base, { id: 'fussnote', role: 'fussnote', bind: 'fussnote', x: fl, y: fy - 12 - fh.h, w: W - fl - fr, text: g.fussnote, size: GS.FS.klein, color: 'muted', maxLines: 2, ord: 2 }));
      bottom = fy - 12 - fh.h - 28;
    } else bottom = (parts.length || kz || vermerk) ? fy - 36 : Math.min(H - 52, uMax);
  }
  if (Math.max(eUL.h, eUR.h)) bottom = Math.min(bottom, H - Math.max(eUL.h, eUR.h) - P);
  return { x: xl, y: top, w: W - xl - xr, h: Math.max(80, bottom - top) };
};

/* ---------------------------------------------------------------- Skalen */
GS.nice = (lo, hi, n) => {
  if (lo === hi) { if (lo === 0) return [0, 1]; lo = Math.min(0, lo); hi = Math.max(0, hi) || 1; }
  if (window.d3 && d3.nice) { const r = d3.nice(lo, hi, n || 5); return [r[0], r[1]]; }
  const span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / (n || 5))));
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step];
};
GS.ticks = (lo, hi, n) => {
  if (window.d3 && d3.ticks) return d3.ticks(lo, hi, n || 5);
  const step = (hi - lo) / (n || 5); return GS.range((n || 5) + 1).map((i) => lo + i * step);
};
/* Skalenstufen 1, 2, 3 bis hi, etwa Ringe einer Spinne; über 100 Stufen genügen runde Werte, sonst zeichnet eine große Zahl Millionen Linien */
GS.stufen = (hi) => (hi <= 100 ? GS.range(hi).map((i) => i + 1) : GS.ticks(0, hi, 8).filter((v) => v > 0));
/* Schrittweite einer Schleife über einen Bereich: s, solange höchstens 400 Schritte entstehen, sonst das nötige Zehnfache */
GS.schrittweite = (spanne, s) => { while (spanne / s > 400) s *= 10; return s; };
GS.lin = (d0, d1, r0, r1) => { const f = (v) => (d1 === d0 ? (r0 + r1) / 2 : r0 + (v - d0) / (d1 - d0) * (r1 - r0)); f.d = [d0, d1]; f.r = [r0, r1]; f.inv = (p) => d0 + (p - r0) / (r1 - r0) * (d1 - d0); return f; };
GS.logS = (d0, d1, r0, r1) => { const a = Math.log10(d0), b = Math.log10(d1); const f = (v) => r0 + (Math.log10(Math.max(v, 1e-12)) - a) / (b - a) * (r1 - r0); f.d = [d0, d1]; return f; };
GS.band = (n, r0, r1, padIn, padOut) => {
  padIn = padIn == null ? 0.3 : padIn; padOut = padOut == null ? padIn / 2 : padOut;
  const step = (r1 - r0) / Math.max(1, n - padIn + 2 * padOut);
  const bw = step * (1 - padIn);
  return { bw, step, pos: (i) => r0 + step * padOut + i * step, mitte: (i) => r0 + step * padOut + i * step + bw / 2 };
};
/* Dezimalstellen für eine Reihe von Werten: ganze Zahlen ohne, sonst eine. Kleine Werte (unter 10) behalten bis zu zwei eingetragene Stellen,
   Werte unter 1 so viele, dass der größte zwei geltende Ziffern zeigt: 0,125 darf nicht als 0,1 erscheinen */
GS.decFor = (vals) => {
  const v = vals.map((x) => Math.abs(+x || 0)), stellen = (x) => { for (let d = 0; d <= 3; d++) if (Math.abs(x - GS.round(x, d)) < 1e-9) return d; return 9; };
  const noetig = GS.max(v.map(stellen)), m = GS.max(v);
  if (noetig <= 1) return noetig;
  if (m >= 10) return 1;
  if (m >= 1) return noetig <= 3 ? 2 : 1;
  return noetig <= 3 ? noetig : GS.clamp(1 - Math.floor(Math.log10(m)), 2, 6);
};

/* Beschriftungen entzerren: items [{y, h}] (Mittelpunkte), min Abstand */
GS.entzerren = (items, lo, hi) => {
  const a = items.slice().sort((p, q) => p.y - q.y);
  for (let it = 0; it < 30; it++) {
    let moved = false;
    for (let i = 1; i < a.length; i++) {
      const need = (a[i - 1].h + a[i].h) / 2 + 4, d = a[i].y - a[i - 1].y;
      if (d < need) { const sh = (need - d) / 2; a[i - 1].y -= sh; a[i].y += sh; moved = true; }
    }
    a.forEach((p) => { p.y = GS.clamp(p.y, lo + p.h / 2, hi - p.h / 2); });
    if (!moved) break;
  }
  return items;
};

/* ---------------------------------------------------------------- Diagrammachsen */
/* Kategorien unter einer Grundlinie; gibt benötigte Höhe zurück */
GS.katHoehe = (B, kats, bw, maxLines) => {
  const size = B.fs('label');
  let lines = 1; kats.forEach((k) => { const m = B.mass(String(k), size, 400, Math.max(40, bw)); lines = Math.max(lines, Math.min(maxLines || 2, m.lines)); });
  return lines * size * B.T.font.lh + 14;
};
GS.katAchse = (B, kats, band, y, opt) => {
  opt = opt || {};
  const size = B.fs('label');
  kats.forEach((k, i) => {
    const w = Math.max(band.bw + band.step * 0.25, 40);
    B.text({ id: (opt.id || 'kat') + ':' + i, role: 'achse', x: band.mitte(i) - w / 2, y: y + 12, w, text: String(k), size, color: opt.hebe === k ? 'text' : 'muted', weight: opt.hebe === k ? 700 : 400, align: 'center', maxLines: opt.maxLines || 2, st: opt.st || 0, ord: opt.ord ? opt.ord(i) : i, ef: 'einblenden', kat: String(k), bind: opt.bind ? opt.bind(i) : undefined });
  });
};
GS.wertAchse = (B, sk, x, ticks, opt) => {
  opt = Object.assign({}, opt || {}); if (opt.dec == null) opt.dec = GS.decFor(ticks);
  const size = B.fs('klein');
  ticks.forEach((t, i) => {
    B.text({ id: (opt.id || 'yt') + ':' + i, role: 'achse', x: x - 12, y: sk(t), vAnchor: 'middle', anchor: 'end', text: opt.fmt ? opt.fmt(t) : GS.fmt(t, opt.dec), size, color: 'muted', st: 0, ef: 'einblenden', dim: false });
    if (opt.marke !== false) B.line({ id: (opt.id || 'yt') + ':m' + i, role: 'achse', x1: x - 6, y1: sk(t), x2: x, y2: sk(t), stroke: 'line', sw: 2, st: 0, ef: 'einblenden', dim: false });
  });
};
GS.xWertAchse = (B, sk, y, ticks, opt) => {
  opt = Object.assign({}, opt || {}); if (opt.dec == null) opt.dec = GS.decFor(ticks);
  const size = B.fs('klein');
  ticks.forEach((t, i) => {
    B.text({ id: (opt.id || 'xt') + ':' + i, role: 'achse', x: sk(t), y: y + 10, anchor: 'middle', text: opt.fmt ? opt.fmt(t) : GS.fmt(t, opt.dec), size, color: 'muted', st: 0, ef: 'einblenden', dim: false });
    B.line({ id: (opt.id || 'xt') + ':m' + i, role: 'achse', x1: sk(t), y1: y, x2: sk(t), y2: y + 6, stroke: 'line', sw: 2, st: 0, ef: 'einblenden', dim: false });
  });
};
GS.achsTitel = (B, text, x, y, opt) => {
  if (!text) return;
  opt = opt || {};
  B.text(Object.assign({ id: opt.id || 'achstitel', role: 'achse', x, y, text, size: B.fs('klein'), color: 'muted', st: 0, ef: 'einblenden', dim: false }, opt));
};

/* Hinweis (Tooltip) für Werte */
/* Hinweis eines Elements; mehr als 100 Zeilen passen auf keinen Bildschirm, und bei vielen Elementen füllen sie den Speicher */
GS.tip = (titel, zeilen) => { const z = (zeilen || []).filter((x) => x != null && x !== ''); return { titel: String(titel == null ? '' : titel), zeilen: z.length > 100 ? z.slice(0, 100).concat('…') : z }; };

/* Schritt-Zuordnung je Plan: liefert für Index i den Schritt */
GS.planStep = (plan, i, n, opt) => {
  if (plan === 'alles') return 0;
  return i + (opt && opt.offset != null ? opt.offset : 1);
};

/* Symbol mit Kreis (Badge) */
GS.badge = (B, o) => {
  const r = o.r || 30;
  B.circle(Object.assign({}, o.base || {}, { id: o.id + ':k', cx: o.cx, cy: o.cy, r, fill: o.fill || 'panel2', stroke: o.stroke || null, sw: o.stroke ? 2 : 0, ef: o.ef || 'wachsen', ori: 'mitte' }));
  if (o.ref) B.icon(Object.assign({}, o.base || {}, { id: o.id + ':i', x: o.cx - r * 0.62, y: o.cy - r * 0.62, s: r * 1.24, ref: o.ref, color: o.color || null, ef: 'einblenden', dl: 0.1 }));
  else if (o.text != null) B.text(Object.assign({}, o.base || {}, { id: o.id + ':t', x: o.cx - r, y: o.cy - r, w: 2 * r, h: 2 * r, text: String(o.text), size: o.size || B.fs('label'), weight: 700, color: o.textColor || GS.auf(GS.farbe(B.T, o.fill || 'panel2'), B.T), align: 'center', va: 'middle', ef: 'einblenden', dl: 0.1 }));
};

/* Karte (Box mit Titel und Text) */
GS.karte = (B, o) => {
  const pad = o.pad != null ? o.pad : 20, T = B.T;
  const base = Object.assign({ st: o.st || 0, ord: o.ord || 0, grp: o.grp, kat: o.kat, tip: o.tip }, o.base || {});
  B.rect(Object.assign({}, base, { id: o.id + ':f', x: o.x, y: o.y, w: o.w, h: o.h, fill: o.fill || 'panel2', stroke: o.stroke || o.akzent || null, sw: o.stroke ? (o.sw || 2) : o.akzent ? 2 : 0, rx: o.rx != null ? o.rx : 4, dash: o.dash, ef: o.ef || 'einblenden', sem: o.sem, nb: o.nb }));
  let y = o.y + pad; let x = o.x + pad, w = o.w - 2 * pad;
  /* o.akzent: Rahmen in der Akzentfarbe (kein Balken am linken Rand) */
  if (o.icon) { const is = o.iconSize || 44; if (B.icon(Object.assign({}, base, { id: o.id + ':i', x, y, s: is, ref: o.icon, color: o.iconColor, ef: 'einblenden', dl: 0.08 }))) { if (o.iconLinks) { x += is + 16; w -= is + 16; } else y += is + 12; } }
  const fillHex = GS.farbe(T, o.fill || 'panel2');
  if (o.titel) {
    const t = B.text(Object.assign({}, base, { id: o.id + ':t', x, y, w, h: o.titelH, text: o.titel, size: o.titelSize || B.fs('text'), weight: 700, color: o.titelColor || (GS.kontrast(fillHex, T.c.title) >= 4.5 ? 'title' : GS.auf(fillHex, T)), maxLines: o.titelLines || 3, ef: 'einblenden', dl: 0.08, bind: o.bindTitel, align: o.align || 'left' }));
    y = t.y + t.h + 8;
  }
  if (o.text) {
    const hh = o.y + o.h - pad - y;
    B.text(Object.assign({}, base, { id: o.id + ':x', x, y, w, h: Math.max(10, hh), text: o.text, size: o.textSize || B.fs('label'), color: o.textColor || (GS.kontrast(fillHex, T.c.text) >= 4.5 ? 'text' : GS.auf(fillHex, T)), ef: 'einblenden', dl: 0.14, bind: o.bindText, align: o.align || 'left' }));
  }
};
/* benötigte Höhe einer Karte */
GS.karteH = (B, o) => {
  const pad = o.pad != null ? o.pad : 20; let h = 2 * pad; const w = o.w - 2 * pad - (o.icon && o.iconLinks ? (o.iconSize || 44) + 16 : 0);
  if (o.icon && !o.iconLinks) h += (o.iconSize || 44) + 12;
  if (o.titel) h += B.mass(o.titel, o.titelSize || B.fs('text'), 700, w).h + 8;
  if (o.text) h += B.mass(o.text, o.textSize || B.fs('label'), 400, w).h;
  if (o.icon && o.iconLinks) h = Math.max(h, (o.iconSize || 44) + 2 * pad);
  return Math.ceil(h);
};
