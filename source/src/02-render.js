/* vizfoo · Zeichnen: SVG (Ansicht und Export) und Canvas (Bild, Video, GIF) aus derselben Geometrie */
'use strict';

/* Ober- und Unterlänge der Schrift (Anteil der Schriftgröße) für die Grundlinie */
GS.metrik = (T) => T.font.metrik;
GS.baseline = (T, size, lh) => { const m = GS.metrik(T); return (lh * size - (m.asc + m.desc) * size) / 2 + m.asc * size; };
GS.nbsp = (s) => String(s).replace(/ {2,}/g, (m) => ' '.repeat(m.length));
GS.zahlText = (e, num) => { const z = e.zahl, n = (z.vorzeichen && num > 0 ? '+' : '') + GS.fmt(num, z.dec != null ? z.dec : 0), v = GS.waehrungVorsatz(z.praefix) ? /^[+−-]/.exec(n) : null; return v ? v[0] + z.praefix + n.slice(1) + (z.suffix || '') : (z.praefix || '') + n + (z.suffix || ''); };
/* PDF-Standardschriften kennen nur WinAnsi: Zeichen außerhalb werden ersetzt */
GS.PDF_ERSATZ = { '\u2212': '-', '\u2013': '\u2013', '\u25B2': '+', '\u25BC': '-', '\u2191': '', '\u2193': '', '\u2192': '', '\u2190': '', '\u202F': '\u00A0', '\u2009': ' ', '\u2011': '-', '\u00AD': '' };
GS.pdfText = (t) => String(t).replace(/[^\u0000-\u00FF\u20AC\u201A\u201E\u2026\u2020\u2021\u2030\u2039\u203A\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u2122\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC]/g, (c) => (GS.PDF_ERSATZ[c] != null ? GS.PDF_ERSATZ[c] : '')).replace(/^\+ (?=[+\-\d])|^- (?=[+\-\d])/, '');
GS.textLines = (e, s) => (s && s.num != null && e.zahl ? [GS.zahlText(e, s.num)] : e.lines);

/* Pfeilspitze am Ende eines Linienzugs */
GS.pfeil = (a, b, sw) => {
  const L = Math.max(12, (sw || 2) * 5), W = L * 0.8;
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const bx = b[0] - ux * L, by = b[1] - uy * L;
  return { tip: b, pts: [[b[0], b[1]], [bx - uy * W / 2, by + ux * W / 2], [bx + uy * W / 2, by - ux * W / 2]], kuerzen: L * 0.7 };
};
/* Linienzug bis Anteil f abschneiden */
GS.polyCut = (pts, f) => {
  if (f >= 1) return pts.slice();
  const L = GS.polyLaenge(pts) * Math.max(0, f); let acc = 0; const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L) { const t = d ? (L - acc) / d : 0; out.push([GS.lerp(pts[i - 1][0], pts[i][0], t), GS.lerp(pts[i - 1][1], pts[i][1], t)]); return out; }
    out.push(pts[i]); acc += d;
  }
  return out;
};
GS.linienPunkte = (e) => (e.t === 'line' ? [[e.x1, e.y1], [e.x2, e.y2]] : e.t === 'rect' ? [[e.x, e.y], [e.x + e.w, e.y], [e.x + e.w, e.y + e.h], [e.x, e.y + e.h], [e.x, e.y]] : e.pts.concat(e.closed ? [e.pts[0]] : []));
/* Pfeile vorbereiten: Linie kürzen, Spitzen berechnen */
GS.pfeilGeo = (pts, arrow, sw) => {
  let p = pts.map((q) => q.slice()); const heads = [];
  if (p.length < 2) return { p, heads };
  const n = p.length;
  if (arrow === 'end' || arrow === 'both') { const h = GS.pfeil(p[n - 2], p[n - 1], sw); heads.push(h.pts); const a = p[n - 2], b = p[n - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > h.kuerzen) { p[n - 1] = [b[0] - (b[0] - a[0]) / d * h.kuerzen, b[1] - (b[1] - a[1]) / d * h.kuerzen]; } }
  if (arrow === 'start' || arrow === 'both') { const h = GS.pfeil(p[1], p[0], sw); heads.push(h.pts); const a = p[1], b = p[0], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > h.kuerzen) p[0] = [b[0] - (b[0] - a[0]) / d * h.kuerzen, b[1] - (b[1] - a[1]) / d * h.kuerzen]; }
  return { p, heads };
};
GS.dashArr = (e, sw) => (e.dash === 'dot' ? [Math.max(2, sw), sw * 2.5] : e.dash === 'fein' ? [sw * 2, sw * 2] : e.dash ? [sw * 4, sw * 3] : null);

/* ---------------------------------------------------------------- SVG */
GS.SVG = {
  attrs(o) { let s = ''; for (const k in o) { const v = o[k]; if (v == null || v === false) continue; s += ' ' + k + '="' + (typeof v === 'number' ? GS.round(v, 2) : GS.esc(v)) + '"'; } return s; },
  stroke(e, s, T) {
    let sw = e.sw || 0, col = e.stroke;
    if (s && s.hl > 0 && col) { sw = sw * (1 + 0.6 * s.hl); }
    if (!col || !sw) return { stroke: 'none' };
    const da = GS.dashArr(e, sw);
    return { stroke: col, 'stroke-width': sw, 'stroke-dasharray': da ? da.map((v) => GS.round(v, 1)).join(' ') : null, 'stroke-linecap': e.cap || (e.dash === 'dot' ? 'round' : 'butt'), 'stroke-linejoin': 'round' };
  },
  inner(e, s, T, opt) {
    const A = GS.SVG.attrs;
    let out = '';
    if (e.hit) {
      if (!(opt && opt.view)) return '';
      const bb = GS.bboxEl(e);
      return e.t === 'circle' ? '<circle' + A({ cx: e.cx, cy: e.cy, r: e.r, fill: 'transparent' }) + '/>' : '<rect' + A({ x: bb.x, y: bb.y, width: bb.w, height: bb.h, fill: 'transparent' }) + '/>';
    }
    const hlRing = (bb) => (s && s.hl > 0.01 && !e.stroke && (e.t === 'rect' || e.t === 'circle') ? '<rect' + A({ x: bb.x - 5, y: bb.y - 5, width: bb.w + 10, height: bb.h + 10, rx: (e.rx || 0) + 4, fill: 'none', stroke: T.c.focus, 'stroke-width': 4, opacity: s.hl }) + '/>' : '');
    switch (e.t) {
      case 'rect': {
        if (s && s.draw != null && e.stroke && !e.fill) { const pts = GS.polyCut(GS.linienPunkte(e), s.draw); out = '<polyline' + A(Object.assign({ points: pts.map((p) => GS.round(p[0], 1) + ',' + GS.round(p[1], 1)).join(' '), fill: 'none' }, GS.SVG.stroke(e, s, T))) + '/>'; break; }
        out = '<rect' + A(Object.assign({ x: e.x, y: e.y, width: Math.max(0, e.w), height: Math.max(0, e.h), rx: e.rx || null, fill: e.fill || 'none' }, GS.SVG.stroke(e, s, T))) + '/>' + hlRing(e);
        break;
      }
      case 'circle': {
        const st = GS.SVG.stroke(e, s, T);
        if (s && s.draw != null && e.stroke && !e.fill) { out = '<path' + A(Object.assign({ d: GS.P.d(GS.P.arc(e.cx, e.cy, e.r, 0, 360 * s.draw)), fill: 'none' }, st)) + '/>'; break; }
        out = '<circle' + A(Object.assign({ cx: e.cx, cy: e.cy, r: Math.max(0, e.r), fill: e.fill || 'none' }, st)) + '/>' + hlRing({ x: e.cx - e.r, y: e.cy - e.r, w: 2 * e.r, h: 2 * e.r });
        break;
      }
      case 'ellipse': out = '<ellipse' + A(Object.assign({ cx: e.cx, cy: e.cy, rx: e.rx, ry: e.ry, fill: e.fill || 'none' }, GS.SVG.stroke(e, s, T))) + '/>'; break;
      case 'line': case 'poly': {
        let pts = e.t === 'line' ? [[e.x1, e.y1], [e.x2, e.y2]] : e.pts.concat(e.closed && !e.fill ? [e.pts[0]] : []);
        if (e.t === 'poly' && e.fill) { out = '<polygon' + A(Object.assign({ points: e.pts.map((p) => GS.round(p[0], 1) + ',' + GS.round(p[1], 1)).join(' '), fill: e.fill }, GS.SVG.stroke(e, s, T))) + '/>'; break; }
        if (s && s.draw != null) pts = GS.polyCut(pts, s.draw);
        const g = GS.pfeilGeo(pts, e.arrow, e.sw);
        const sw = GS.SVG.stroke(e, s, T);
        out = '<polyline' + A(Object.assign({ points: g.p.map((p) => GS.round(p[0], 1) + ',' + GS.round(p[1], 1)).join(' '), fill: 'none' }, sw)) + '/>';
        g.heads.forEach((h) => { out += '<polygon' + A({ points: h.map((p) => GS.round(p[0], 1) + ',' + GS.round(p[1], 1)).join(' '), fill: e.stroke }) + '/>'; });
        break;
      }
      case 'path': {
        const st = GS.SVG.stroke(e, s, T);
        const extra = s && s.draw != null && e.stroke && !e.fill ? { pathLength: 1, 'stroke-dasharray': GS.round(s.draw, 4) + ' 1' } : {};
        out = '<path' + A(Object.assign({ d: GS.P.d(e.segs), fill: e.fill || 'none', 'fill-opacity': e.fillOp != null ? e.fillOp : null, 'fill-rule': e.fr || null }, st, extra)) + '/>';
        break;
      }
      case 'text': {
        if (e.fill) out += '<rect' + A({ x: e.x, y: e.y, width: e.w, height: e.h, rx: e.rx || null, fill: e.fill }) + '/>';
        const lines = GS.textLines(e, s), lh = e.size * e.lh;
        const oy = e.va === 'middle' ? (e.h - lines.length * lh) / 2 : e.va === 'bottom' ? e.h - lines.length * lh : 0;
        const tx = e.align === 'center' ? e.x + e.w / 2 : e.align === 'right' ? e.x + e.w : e.x;
        const anchor = e.align === 'center' ? 'middle' : e.align === 'right' ? 'end' : null;
        const ff = opt && opt.pdf ? (opt.pdfFont || T.font.pdf) : T.font.css;
        const fw = opt && opt.pdf ? (T.font.bold(e.weight) || e.weight >= 600 ? 'bold' : 'normal') : T.font.w(e.weight);
        let t = '<text' + A({ 'font-family': ff, 'font-size': e.size, 'font-weight': fw, 'font-style': e.italic ? 'italic' : null, fill: e.color, 'text-anchor': anchor }) + '>';
        const b = GS.baseline(T, e.size, e.lh);
        lines.forEach((l, i) => { const tt = opt && opt.pdf && !opt.pdfFont ? GS.pdfText(GS.nbsp(l)) : GS.nbsp(l); t += '<tspan' + A({ x: tx, y: e.y + oy + b + i * lh }) + '>' + GS.esc(tt) + '</tspan>'; });
        out += t + '</text>';
        break;
      }
      case 'icon': {
        const p = GS.iconParts(e.ref, T, e.color, e.akzent); if (!p) break;
        const vb = p.vb.split(/[\s,]+/).map(Number), k = e.s / (vb[2] || 72);
        out = '<g' + A({ transform: 'translate(' + GS.round(e.x - vb[0] * k, 2) + ' ' + GS.round(e.y - vb[1] * k, 2) + ') scale(' + GS.round(k, 5) + ')' }) + p.rootAttr + '>' + p.inner + '</g>';
        break;
      }
      case 'image': out = '<image' + A({ href: e.src, x: e.x, y: e.y, width: e.w, height: e.h, preserveAspectRatio: 'xMidYMid meet' }) + '/>'; break;
    }
    return out;
  },
  transform(s) {
    let tr = '';
    if (s.tx || s.ty) tr += 'translate(' + GS.round(s.tx, 2) + ' ' + GS.round(s.ty, 2) + ')';
    if (s.sx !== 1 || s.sy !== 1) tr += ' translate(' + GS.round(s.ax, 2) + ' ' + GS.round(s.ay, 2) + ') scale(' + GS.round(Math.max(0.0001, s.sx), 4) + ' ' + GS.round(Math.max(0.0001, s.sy), 4) + ') translate(' + GS.round(-s.ax, 2) + ' ' + GS.round(-s.ay, 2) + ')';
    return tr.trim() || null;
  },
  clipRect(e, c) {
    const bb = GS.bboxEl(e), m = (e.sw || 0) + 14;
    const x = bb.x - m, y = bb.y - m, w = bb.w + 2 * m, h = bb.h + 2 * m;
    if (c.ori === 'unten') return { x, y: y + h * (1 - c.f), w, h: h * c.f };
    if (c.ori === 'oben') return { x, y, w, h: h * c.f };
    if (c.ori === 'rechts') return { x: x + w * (1 - c.f), y, w: w * c.f, h };
    return { x, y, w: w * c.f, h };
  },
  /* vollständiges SVG als Zeichenkette (Export); opt.sprache setzt die Sprache des Dokuments (xml:lang) */
  string(fr, T, opt) {
    opt = opt || {};
    const A = GS.SVG.attrs, W = fr.W, H = fr.H;
    const vb = fr.kamera && opt.kamera !== false ? fr.kamera : { x: 0, y: 0, w: W, h: H };
    let defs = '', body = '';
    Object.keys(fr.clips || {}).forEach((n) => { const c = fr.clips[n]; defs += '<clipPath id="sc-' + GS.esc(n) + '"><rect' + A({ x: c.x, y: c.y, width: Math.max(0, c.w), height: Math.max(0, c.h) }) + '/></clipPath>'; });
    fr.items.forEach((it, i) => {
      const e = it.e, s = it.s;
      let inner = GS.SVG.inner(e, s, T, opt); if (!inner) return;
      if (s.clip) { const r = GS.SVG.clipRect(e, s.clip); defs += '<clipPath id="wc' + i + '"><rect' + A({ x: r.x, y: r.y, width: Math.max(0, r.w), height: Math.max(0, r.h) }) + '/></clipPath>'; inner = '<g clip-path="url(#wc' + i + ')">' + inner + '</g>'; }
      if (e.clip && fr.clips && fr.clips[e.clip]) inner = '<g clip-path="url(#sc-' + GS.esc(e.clip) + ')">' + inner + '</g>';
      const at = { transform: GS.SVG.transform(s), opacity: s.op < 0.999 ? GS.round(s.op, 3) : null };
      if (opt.ids) at['data-id'] = e.id;
      if (opt.aria && e.role === 'titel') at['aria-hidden'] = 'true';
      body += '<g' + A(at) + '>' + inner + '</g>';
    });
    const bg = opt.transparent ? '' : '<rect' + A({ x: vb.x - 2, y: vb.y - 2, width: vb.w + 4, height: vb.h + 4, fill: fr.bg }) + '/>';
    const title = opt.titel ? '<title>' + GS.esc(opt.titel) + '</title>' : '';
    const desc = opt.alt ? '<desc>' + GS.esc(opt.alt) + '</desc>' : '';
    return '<svg xmlns="http://www.w3.org/2000/svg"' + A({ width: opt.w || W, height: opt.h || H, viewBox: [vb.x, vb.y, vb.w, vb.h].map((v) => GS.round(v, 2)).join(' '), role: 'img', 'aria-label': opt.titel || null, 'xml:lang': opt.sprache || null }) + '>' + title + desc + (defs ? '<defs>' + defs + '</defs>' : '') + bg + body + '</svg>';
  }
};

/* Ansicht im Dokument: hält einen Knoten je Element und aktualisiert nur, was sich ändert */
GS.Ansicht = class {
  constructor(host, opt) {
    this.host = host; this.opt = opt || {};
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('class', 'gs-svg'); this.svg.setAttribute('role', 'img');
    this.defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); this.svg.appendChild(this.defs);
    this.bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); this.svg.appendChild(this.bg);
    this.layer = document.createElementNS('http://www.w3.org/2000/svg', 'g'); this.svg.appendChild(this.layer);
    this.over = document.createElementNS('http://www.w3.org/2000/svg', 'g'); this.over.setAttribute('class', 'gs-over'); this.svg.appendChild(this.over);
    host.appendChild(this.svg);
    this.nodes = new Map(); this.sig = new Map();
  }
  zeichne(fr, T, opt) {
    opt = opt || {};
    this.T = T; this.fr = fr;
    const vb = fr.kamera || { x: 0, y: 0, w: fr.W, h: fr.H };
    this.svg.setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map((v) => GS.round(v, 2)).join(' '));
    this.bg.setAttribute('x', vb.x - 4); this.bg.setAttribute('y', vb.y - 4); this.bg.setAttribute('width', vb.w + 8); this.bg.setAttribute('height', vb.h + 8); this.bg.setAttribute('fill', fr.bg);
    /* Szenen-Clips */
    let dh = '';
    Object.keys(fr.clips || {}).forEach((n) => { const c = fr.clips[n]; dh += '<clipPath id="' + this.cid('sc-' + n) + '"><rect x="' + c.x + '" y="' + c.y + '" width="' + Math.max(0, c.w) + '" height="' + Math.max(0, c.h) + '"/></clipPath>'; });
    const seen = new Set(); let prev = null; let wc = 0;
    fr.items.forEach((it) => {
      const e = it.e, s = it.s; seen.add(e.id);
      let n = this.nodes.get(e.id);
      if (!n) {
        n = document.createElementNS('http://www.w3.org/2000/svg', 'g'); n.setAttribute('data-id', e.id); this.nodes.set(e.id, n);
        if (e.tip || e.link || e.filt || e.legende || e.nb) { n.classList.add('ia'); n.setAttribute('tabindex', '0'); n.setAttribute('focusable', 'true'); n.setAttribute('role', e.link || e.legende || e.filt ? 'button' : 'img'); }
        if (e.bind) n.classList.add('bind');
      }
      const sig = (s.draw != null ? GS.round(s.draw, 3) : '') + '|' + (s.num != null ? GS.round(s.num, 3) : '') + '|' + GS.round(s.hl, 2) + '|' + (e._morph ? Math.random() : (e._sig || (e._sig = GS.hash(JSON.stringify(e)))));
      if (this.sig.get(e.id) !== sig || e.zv || e._morph) {
        n.innerHTML = GS.SVG.inner(e, s, T, { view: true });
        this.sig.set(e.id, sig);
        /* Name für Vorleseprogramme: Hinweis des Elements, sonst sein Text */
        if (n.classList.contains('ia')) n.setAttribute('aria-label', (e.tip ? [e.tip.titel].concat(e.tip.zeilen || []) : [e.text]).filter(Boolean).join(', ') || String(e.kat || e.grp || GS.t('Element')));
      }
      const tr = GS.SVG.transform(s);
      if (tr) n.setAttribute('transform', tr); else n.removeAttribute('transform');
      if (s.op < 0.999) n.setAttribute('opacity', GS.round(s.op, 3)); else n.removeAttribute('opacity');
      if (s.clip) { const r = GS.SVG.clipRect(e, s.clip); const id = this.cid('wc' + (wc++)); dh += '<clipPath id="' + id + '"><rect x="' + r.x + '" y="' + r.y + '" width="' + Math.max(0, r.w) + '" height="' + Math.max(0, r.h) + '"/></clipPath>'; n.setAttribute('clip-path', 'url(#' + id + ')'); }
      else if (e.clip && fr.clips && fr.clips[e.clip]) n.setAttribute('clip-path', 'url(#' + this.cid('sc-' + e.clip) + ')');
      else n.removeAttribute('clip-path');
      if (e.tip && e.tip.titel) n.setAttribute('aria-label', e.tip.titel + (e.tip.zeilen && e.tip.zeilen.length ? ': ' + e.tip.zeilen.join(', ') : ''));
      const want = prev ? prev.nextSibling : this.layer.firstChild;
      if (want !== n) this.layer.insertBefore(n, want);
      prev = n;
    });
    this.defs.innerHTML = dh;
    this.nodes.forEach((n, id) => { if (!seen.has(id)) { n.remove(); this.nodes.delete(id); this.sig.delete(id); } });
  }
  cid(x) { if (!this._p) this._p = 'v' + Math.random().toString(36).slice(2, 6); return this._p + '-' + String(x).replace(/[^a-zA-Z0-9_-]/g, '_'); }
  leeren() { this.nodes.forEach((n) => n.remove()); this.nodes.clear(); this.sig.clear(); }
};

/* ---------------------------------------------------------------- Canvas */
GS.iconBilder = async (frames, T, scale) => {
  const need = new Map();
  frames.forEach((fr) => fr.items.forEach((it) => {
    const e = it.e; if (e.t !== 'icon') return;
    const px = Math.min(1024, Math.ceil(e.s * (scale || 1) / 32) * 32 + 32);
    const key = e.ref + '|' + e.color + '|' + (e.akzent || '') + '|' + px;
    if (!need.has(key)) need.set(key, { e, px });
  }));
  const out = new Map();
  await Promise.all(Array.from(need.entries()).map(([key, v]) => new Promise((res) => {
    const uri = GS.iconDataUri(v.e.ref, T, v.e.color, v.px); if (!uri) return res();
    const img = new Image(); img.onload = () => { out.set(key, img); res(); }; img.onerror = () => res(); img.src = uri;
  })));
  out.scale = scale || 1;
  return out;
};
GS.bildBilder = async (frames) => {
  const out = new Map();
  const list = []; frames.forEach((fr) => fr.items.forEach((it) => { if (it.e.t === 'image' && it.e.src && !out.has(it.e.src)) { out.set(it.e.src, null); list.push(it.e.src); } }));
  await Promise.all(list.map((src) => new Promise((res) => { const img = new Image(); img.onload = () => { out.set(src, img); res(); }; img.onerror = () => res(); img.src = src; })));
  return out;
};
GS.canvasFrame = (cx, fr, T, opt) => {
  opt = opt || {};
  const sc = opt.scale || 1, W = fr.W, H = fr.H;
  cx.setTransform(1, 0, 0, 1, 0, 0);
  const vb = fr.kamera || { x: 0, y: 0, w: W, h: H };
  const k = (W / vb.w) * sc;
  cx.clearRect(0, 0, cx.canvas.width, cx.canvas.height);
  if (!opt.transparent) { cx.fillStyle = fr.bg; cx.fillRect(0, 0, cx.canvas.width, cx.canvas.height); }
  cx.setTransform(k, 0, 0, k, -vb.x * k, -vb.y * k);
  const icons = opt.icons || new Map(), bilder = opt.bilder || new Map();
  const strokeSet = (e, s) => {
    let sw = e.sw || 0; if (s.hl > 0) sw *= 1 + 0.6 * s.hl;
    cx.lineWidth = sw; cx.strokeStyle = e.stroke; cx.lineJoin = 'round'; cx.lineCap = e.cap || (e.dash === 'dot' ? 'round' : 'butt');
    const da = GS.dashArr(e, sw); cx.setLineDash(da || []);
    return sw > 0 && !!e.stroke;
  };
  const poly = (pts, close) => { cx.beginPath(); pts.forEach((p, i) => (i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]))); if (close) cx.closePath(); };
  const segs = (sg) => { cx.beginPath(); sg.forEach((s) => { if (s[0] === 'M') cx.moveTo(s[1], s[2]); else if (s[0] === 'L') cx.lineTo(s[1], s[2]); else if (s[0] === 'C') cx.bezierCurveTo(s[1], s[2], s[3], s[4], s[5], s[6]); else if (s[0] === 'Q') cx.quadraticCurveTo(s[1], s[2], s[3], s[4]); else if (s[0] === 'Z') cx.closePath(); }); };
  const rr = (x, y, w, h, r) => { cx.beginPath(); if (r > 0 && cx.roundRect) cx.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); else cx.rect(x, y, w, h); };
  const ring = (e, s, bb) => { if (s.hl > 0.01 && !e.stroke && (e.t === 'rect' || e.t === 'circle')) { cx.save(); cx.globalAlpha *= s.hl; cx.setLineDash([]); cx.lineWidth = 4; cx.strokeStyle = T.c.focus; rr(bb.x - 5, bb.y - 5, bb.w + 10, bb.h + 10, (e.rx || 0) + 4); cx.stroke(); cx.restore(); } };
  fr.items.forEach((it) => {
    const e = it.e, s = it.s;
    if (e.hit) return;
    cx.save();
    cx.globalAlpha = GS.clamp(s.op, 0, 1);
    if (e.clip && fr.clips && fr.clips[e.clip]) { const c = fr.clips[e.clip]; cx.beginPath(); cx.rect(c.x, c.y, Math.max(0, c.w), Math.max(0, c.h)); cx.clip(); }
    if (s.clip) { const r = GS.SVG.clipRect(e, s.clip); cx.beginPath(); cx.rect(r.x, r.y, Math.max(0, r.w), Math.max(0, r.h)); cx.clip(); }
    if (s.tx || s.ty) cx.translate(s.tx, s.ty);
    if (s.sx !== 1 || s.sy !== 1) { cx.translate(s.ax, s.ay); cx.scale(Math.max(0.0001, s.sx), Math.max(0.0001, s.sy)); cx.translate(-s.ax, -s.ay); }
    switch (e.t) {
      case 'rect': {
        if (s.draw != null && e.stroke && !e.fill) { if (strokeSet(e, s)) { poly(GS.polyCut(GS.linienPunkte(e), s.draw)); cx.stroke(); } break; }
        rr(e.x, e.y, e.w, e.h, e.rx || 0);
        if (e.fill) { cx.fillStyle = e.fill; cx.fill(); }
        if (strokeSet(e, s)) cx.stroke();
        ring(e, s, e); break;
      }
      case 'circle': {
        cx.beginPath();
        if (s.draw != null && e.stroke && !e.fill) { if (strokeSet(e, s)) { cx.arc(e.cx, e.cy, e.r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * s.draw); cx.stroke(); } break; }
        cx.arc(e.cx, e.cy, Math.max(0, e.r), 0, Math.PI * 2);
        if (e.fill) { cx.fillStyle = e.fill; cx.fill(); }
        if (strokeSet(e, s)) cx.stroke();
        ring(e, s, { x: e.cx - e.r, y: e.cy - e.r, w: 2 * e.r, h: 2 * e.r }); break;
      }
      case 'ellipse': cx.beginPath(); cx.ellipse(e.cx, e.cy, e.rx, e.ry, 0, 0, Math.PI * 2); if (e.fill) { cx.fillStyle = e.fill; cx.fill(); } if (strokeSet(e, s)) cx.stroke(); break;
      case 'line': case 'poly': {
        if (e.t === 'poly' && e.fill) { poly(e.pts, true); cx.fillStyle = e.fill; cx.fill(); if (strokeSet(e, s)) cx.stroke(); break; }
        let pts = e.t === 'line' ? [[e.x1, e.y1], [e.x2, e.y2]] : e.pts.concat(e.closed ? [e.pts[0]] : []);
        if (s.draw != null) pts = GS.polyCut(pts, s.draw);
        const g = GS.pfeilGeo(pts, e.arrow, e.sw);
        if (strokeSet(e, s)) { poly(g.p); cx.stroke(); }
        cx.setLineDash([]);
        g.heads.forEach((h) => { poly(h, true); cx.fillStyle = e.stroke; cx.fill(); });
        break;
      }
      case 'path': {
        segs(e.segs);
        if (e.fill) { cx.save(); if (e.fillOp != null) cx.globalAlpha *= e.fillOp; cx.fillStyle = e.fill; if (e.fr === 'evenodd') cx.fill('evenodd'); else cx.fill(); cx.restore(); }
        if (strokeSet(e, s)) { if (s.draw != null && !e.fill) { const L = GS.P.laenge(e.segs); cx.setLineDash([L * s.draw, L + 10]); } cx.stroke(); }
        break;
      }
      case 'text': {
        if (e.fill) { rr(e.x, e.y, e.w, e.h, e.rx || 0); cx.fillStyle = e.fill; cx.fill(); }
        const lines = GS.textLines(e, s), lh = e.size * e.lh;
        const oy = e.va === 'middle' ? (e.h - lines.length * lh) / 2 : e.va === 'bottom' ? e.h - lines.length * lh : 0;
        cx.font = (e.italic ? 'italic ' : '') + GS.fontCss(T, e.weight, e.size);
        cx.fillStyle = e.color; cx.textBaseline = 'alphabetic';
        cx.textAlign = e.align === 'center' ? 'center' : e.align === 'right' ? 'right' : 'left';
        const tx = e.align === 'center' ? e.x + e.w / 2 : e.align === 'right' ? e.x + e.w : e.x;
        const b = GS.baseline(T, e.size, e.lh);
        lines.forEach((l, i) => cx.fillText(l, tx, e.y + oy + b + i * lh));
        break;
      }
      case 'icon': {
        const px = Math.min(1024, Math.ceil(e.s * (icons.scale || sc) / 32) * 32 + 32);
        const img = icons.get(e.ref + '|' + e.color + '|' + (e.akzent || '') + '|' + px) || Array.from(icons.entries()).find(([k2]) => k2.indexOf(e.ref + '|' + e.color + '|') === 0)?.[1];
        if (img) cx.drawImage(img, e.x, e.y, e.s, e.s);
        break;
      }
      case 'image': { const img = bilder.get(e.src); if (img) { const r = Math.min(e.w / img.width, e.h / img.height); const w = img.width * r, h = img.height * r; cx.drawImage(img, e.x + (e.w - w) / 2, e.y + (e.h - h) / 2, w, h); } break; }
    }
    cx.restore();
  });
};
