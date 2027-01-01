/* vizfoo · Szene: Baukasten (Builder), Pfade, Verbinder, Auflösung einer Grafik zur Szene */
'use strict';

/* ---------------------------------------------------------------- Pfade */
GS.P = {
  d(segs) {
    return segs.map((s) => s[0] + (s.length > 1 ? s.slice(1).map((v) => GS.round(v, 2)).join(' ') : '')).join(' ');
  },
  pts(segs) { const o = []; segs.forEach((s) => { for (let i = 1; i + 1 < s.length; i += 2) o.push([s[i], s[i + 1]]); }); return o; },
  bbox(segs) {
    const p = GS.P.pts(segs); if (!p.length) return { x: 0, y: 0, w: 0, h: 0 };
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    const x = GS.min(xs), y = GS.min(ys); return { x, y, w: GS.max(xs) - x, h: GS.max(ys) - y };
  },
  /* Bogen als kubische Bézier-Segmente (Winkel in Grad, 0 = oben, im Uhrzeigersinn) */
  arc(cx, cy, r, a0, a1, first) {
    const segs = []; const rad = (a) => (a - 90) * Math.PI / 180;
    const n = Math.min(64, Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90)));   /* ein Kreis braucht vier; die Grenze fängt riesige Winkel ab */
    const step = (a1 - a0) / n;
    const P = (a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
    const p0 = P(a0); if (first !== false) segs.push(['M', p0[0], p0[1]]); else segs.push(['L', p0[0], p0[1]]);
    for (let i = 0; i < n; i++) {
      const s = a0 + i * step, e = s + step, k = 4 / 3 * Math.tan((e - s) * Math.PI / 720) * r;
      const ps = P(s), pe = P(e), ts = rad(s), te = rad(e);
      segs.push(['C', ps[0] - k * Math.sin(ts), ps[1] + k * Math.cos(ts), pe[0] + k * Math.sin(te), pe[1] - k * Math.cos(te), pe[0], pe[1]]);
    }
    return segs;
  },
  sektor(cx, cy, r, ri, a0, a1) {
    let s = GS.P.arc(cx, cy, r, a0, a1, true);
    if (ri > 0) s = s.concat(GS.P.arc(cx, cy, ri, a1, a0, false)); else s.push(['L', cx, cy]);
    s.push(['Z']); return s;
  },
  laenge(segs) {
    let L = 0, x = 0, y = 0, sx = 0, sy = 0;
    segs.forEach((s) => {
      if (s[0] === 'M') { x = sx = s[1]; y = sy = s[2]; }
      else if (s[0] === 'L') { L += Math.hypot(s[1] - x, s[2] - y); x = s[1]; y = s[2]; }
      else if (s[0] === 'C') { let px = x, py = y; for (let t = 0.1; t <= 1.0001; t += 0.1) { const u = 1 - t; const qx = u * u * u * x + 3 * u * u * t * s[1] + 3 * u * t * t * s[3] + t * t * t * s[5]; const qy = u * u * u * y + 3 * u * u * t * s[2] + 3 * u * t * t * s[4] + t * t * t * s[6]; L += Math.hypot(qx - px, qy - py); px = qx; py = qy; } x = s[5]; y = s[6]; }
      else if (s[0] === 'Z') { L += Math.hypot(sx - x, sy - y); x = sx; y = sy; }
    });
    return L;
  },
  rect(x, y, w, h) { return [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']]; },
  fromPts(pts, closed) { const s = pts.map((p, i) => [i ? 'L' : 'M', p[0], p[1]]); if (closed) s.push(['Z']); return s; },
  /* Sankey-Band zwischen zwei Kanten (waagerecht) */
  band(x0, y0a, y0b, x1, y1a, y1b) {
    const xm = (x0 + x1) / 2;
    return [['M', x0, y0a], ['C', xm, y0a, xm, y1a, x1, y1a], ['L', x1, y1b], ['C', xm, y1b, xm, y0b, x0, y0b], ['Z']];
  }
};
GS.polyLaenge = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
GS.polyPunkt = (pts, f) => {
  const L = GS.polyLaenge(pts) * GS.clamp(f, 0, 1); let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d >= L - 1e-9) { const t = d ? (L - acc) / d : 0; return [GS.lerp(pts[i - 1][0], pts[i][0], t), GS.lerp(pts[i - 1][1], pts[i][1], t)]; }
    acc += d;
  }
  return pts[pts.length - 1] || [0, 0];
};
GS.bboxEl = (e) => {
  switch (e.t) {
    case 'rect': case 'text': case 'image': return { x: e.x, y: e.y, w: e.w, h: e.h };
    case 'icon': return { x: e.x, y: e.y, w: e.s, h: e.s };
    case 'circle': return { x: e.cx - e.r, y: e.cy - e.r, w: 2 * e.r, h: 2 * e.r };
    case 'ellipse': return { x: e.cx - e.rx, y: e.cy - e.ry, w: 2 * e.rx, h: 2 * e.ry };
    case 'line': return { x: Math.min(e.x1, e.x2), y: Math.min(e.y1, e.y2), w: Math.abs(e.x2 - e.x1), h: Math.abs(e.y2 - e.y1) };
    case 'poly': { const xs = e.pts.map((p) => p[0]), ys = e.pts.map((p) => p[1]); const x = GS.min(xs), y = GS.min(ys); return { x, y, w: GS.max(xs) - x, h: GS.max(ys) - y }; }
    case 'path': return GS.P.bbox(e.segs);
  }
  return { x: 0, y: 0, w: 0, h: 0 };
};

/* ---------------------------------------------------------------- Verbinder (nur gerade oder rechtwinklig) */
GS.seite = (b, s) => {
  switch (s) {
    case 'r': return [b.x + b.w, b.y + b.h / 2]; case 'l': return [b.x, b.y + b.h / 2];
    case 'o': return [b.x + b.w / 2, b.y]; case 'u': return [b.x + b.w / 2, b.y + b.h];
  }
  return [b.x + b.w / 2, b.y + b.h / 2];
};
GS.route = (a, b, opt) => {
  opt = opt || {};
  const acx = a.x + a.w / 2, acy = a.y + a.h / 2, bcx = b.x + b.w / 2, bcy = b.y + b.h / 2;
  const ovY0 = Math.max(a.y, b.y), ovY1 = Math.min(a.y + a.h, b.y + b.h);
  const ovX0 = Math.max(a.x, b.x), ovX1 = Math.min(a.x + a.w, b.x + b.w);
  const hgap = b.x >= a.x + a.w ? 1 : (a.x >= b.x + b.w ? -1 : 0);
  const vgap = b.y >= a.y + a.h ? 1 : (a.y >= b.y + b.h ? -1 : 0);
  const mode = opt.mode || 'auto';
  if (mode !== 'v' && hgap && ovY1 - ovY0 > 8) {
    const y = opt.y != null ? GS.clamp(opt.y, ovY0 + 4, ovY1 - 4) : (ovY0 + ovY1) / 2;
    return hgap > 0 ? [[a.x + a.w, y], [b.x, y]] : [[a.x, y], [b.x + b.w, y]];
  }
  if (mode !== 'h' && vgap && ovX1 - ovX0 > 8) {
    const x = opt.x != null ? GS.clamp(opt.x, ovX0 + 4, ovX1 - 4) : (ovX0 + ovX1) / 2;
    return vgap > 0 ? [[x, a.y + a.h], [x, b.y]] : [[x, a.y], [x, b.y + b.h]];
  }
  const horiz = mode === 'h' || (mode !== 'v' && (hgap !== 0 && (Math.abs(bcx - acx) >= Math.abs(bcy - acy) || !vgap)));
  if (horiz && hgap) {
    const p0 = GS.seite(a, hgap > 0 ? 'r' : 'l'), p1 = GS.seite(b, hgap > 0 ? 'l' : 'r');
    const mx = opt.mx != null ? opt.mx : (p0[0] + p1[0]) / 2;
    return [p0, [mx, p0[1]], [mx, p1[1]], p1];
  }
  if (vgap) {
    const p0 = GS.seite(a, vgap > 0 ? 'u' : 'o'), p1 = GS.seite(b, vgap > 0 ? 'o' : 'u');
    const my = opt.my != null ? opt.my : (p0[1] + p1[1]) / 2;
    return [p0, [p0[0], my], [p1[0], my], p1];
  }
  /* überlappend: Winkel über rechts */
  const p0 = GS.seite(a, 'r'), p1 = GS.seite(b, 'r'); const mx = Math.max(a.x + a.w, b.x + b.w) + 30;
  return [p0, [mx, p0[1]], [mx, p1[1]], p1];
};
/* doppelte Punkte und kollineare Mittelpunkte entfernen */
GS.cleanPts = (pts) => {
  const o = [];
  pts.forEach((p) => { const l = o[o.length - 1]; if (!l || Math.abs(l[0] - p[0]) > 0.01 || Math.abs(l[1] - p[1]) > 0.01) o.push([p[0], p[1]]); });
  for (let i = o.length - 2; i > 0; i--) {
    const a = o[i - 1], b = o[i], c = o[i + 1];
    if ((Math.abs(a[0] - b[0]) < 0.01 && Math.abs(b[0] - c[0]) < 0.01) || (Math.abs(a[1] - b[1]) < 0.01 && Math.abs(b[1] - c[1]) < 0.01)) o.splice(i, 1);
  }
  return o;
};

/* ---------------------------------------------------------------- Baukasten */
/* mehr Elemente legt keine Grafik an; die größten Beispiele kommen auf wenige tausend */
GS.ELEMENTE_MAX = 40000;
GS.B = class {
  constructor(o) {
    this.g = o.g; this.T = o.T; this.W = o.W; this.H = o.H; this.ctx = o.ctx || {};
    this.prefix = o.prefix || ''; this.k = o.k || 1;
    this.els = []; this.ids = new Set(); this.n = 0; this.box = o.box || { x: 0, y: 0, w: o.W, h: o.H };
    this.stepTitles = o.stepTitles || []; this.stepHebe = o.stepHebe || {}; this.stepKamera = {};
    this.clips = o.clips || {}; this.warn = o.warn || []; this.legende0 = null; this.plan = o.plan || 'std';
    this.tempo = 1; this.root = o.root || this;
  }
  /* Schriftgrößen (skaliert für kleine Flächen, nie unter 20 px) */
  fs(key) { const v = typeof key === 'number' ? key : (GS.FS[key] || GS.FS.text); return Math.max(GS.FS.klein, Math.round(v * this.k)); }
  c(r, fb) { return GS.farbe(this.T, r, fb); }
  ser(i) { return this.T.series[((i % this.T.series.length) + this.T.series.length) % this.T.series.length]; }
  f(k, std) { const v = this.g.felder ? this.g.felder[k] : undefined; return v === undefined || v === null || v === '' ? std : v; }
  fb(k, std) { const v = this.f(k, std); return v === true || v === 'true' || v === 'ja' || v === 1; }
  fn(k, std) { const v = this.f(k, std); return v === '' || v == null ? std : GS.num(v); }
  liste(k) { const v = this.g.felder ? this.g.felder[k] : null; return Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []; }
  /* Datentabelle als Objekte; filtert nach Periode, wenn gesetzt */
  zeilen(opt) {
    const d = this.g.daten || { spalten: [], zeilen: [] };
    const sp = d.spalten || [];
    let rows = (d.zeilen || []).map((z, zi) => { const o = {}; sp.forEach((s, i) => { o[s.k] = z[i]; }); o._z = z; o._i = zi; return o; });
    const pk = this.periodenSpalte();
    /* ohne gewählte Periode gilt die letzte (Endstand), damit Export, Vorschau und Prüfung nicht alle Perioden übereinanderlegen */
    let per = this.ctx.periode; if (pk && per == null) { const ps = GS.perioden(this.g); per = ps.length ? ps[ps.length - 1] : null; }
    if (pk && per != null && !(opt && opt.alle)) rows = rows.filter((r) => String(r[pk]) === String(per));
    if (this.ctx.filter && this.ctx.filter.feld && !(opt && opt.ungefiltert)) {
      const f = this.ctx.filter; if (sp.some((s) => s.k === f.feld)) rows = rows.filter((r) => String(r[f.feld]) === String(f.wert));
    }
    rows = rows.filter((r) => sp.some((s) => r[s.k] !== '' && r[s.k] != null));
    /* Pflichtspalten (daten.pflicht im Modul oder opt.pflicht): eine Zeile ohne diesen Wert ist eine Lücke, keine 0 */
    const m = GS.MODULE[this.g.modul], pf = (opt && opt.pflicht) || (m && m.daten && m.daten.pflicht);
    return pf && pf.length ? this.ohneLuecken(rows, pf) : rows;
  }
  /* Zeilen mit Lücken in den genannten Spalten auslassen und einmal je Grafik melden */
  ohneLuecken(rows, spalten) {
    const gut = rows.filter((r) => spalten.every((k) => GS.zahlLesen(r[k]) != null));
    this.luecke(rows.length - gut.length);
    return gut;
  }
  /* Lücken melden (GS.LUECKENTEXTE: Wortlaut der Meldungen, sie sprechen nicht gegen eine Darstellung): eine Meldung je Grafik mit der größten genannten Zahl (Module lesen ihre Zeilen oft mehrmals) */
  luecke(n) {
    if (!(n > 0)) return;
    const id = this.prefix || '', w = this.root._luecken || (this.root._luecken = {}), alt = w[id];
    if (alt && alt.n >= n) return;
    const text = GS.tm(this.g && this.g.modul, n === 1 ? 'Ein Wert fehlt und ist nicht dargestellt.' : '{n} Werte fehlen und sind nicht dargestellt.', { n: GS.fmt(n, 0) });
    GS.LUECKENTEXTE.add(text);
    if (alt) this.root.warn[alt.i] = text; else this.root.warn.push(text);
    w[id] = { n, i: alt ? alt.i : this.root.warn.length - 1 };
  }
  spalten() { return ((this.g.daten || {}).spalten || []); }
  periodenSpalte() { const sp = this.spalten(); const p = sp.find((s) => s.typ === 'periode' || s.k === 'periode'); return p ? p.k : null; }
  /* Zahlenspalten (Reihen) */
  reihen(ausser) { return this.spalten().filter((s) => (s.typ === 'zahl') && !(ausser || []).includes(s.k)); }
  schritt(n, titel) { if (titel && !this.root.stepTitles[n]) this.root.stepTitles[n] = titel; return n; }
  hebe(n, ids) { (this.root.stepHebe[n] = this.root.stepHebe[n] || []).push(...ids); }
  /* Element hinzufügen */
  add(e) {
    /* Schutz vor Schleifen, die über eine riesige Zahl laufen: abbrechen, statt das Fenster anzuhalten (siehe 20d-zeichenschutz.js) */
    if (this.root.els.length >= GS.ELEMENTE_MAX) throw new Error(GS.t('zu viele Elemente; bitte die Zahlen und die Menge der Daten prüfen'));
    let id = this.prefix + (e.id != null ? e.id : ('e' + (this.n++)));
    if (this.root.ids.has(id)) { let i = 2; while (this.root.ids.has(id + '~' + i)) i++; id = id + '~' + i; }
    this.root.ids.add(id); e.id = id;
    if (e.st == null) e.st = 0;
    if (e.op == null) e.op = 1;
    this.root.els.push(e);
    return e;
  }
  rect(o) { return this.add(Object.assign({ t: 'rect', rx: 0, sw: 0 }, o, { fill: this._col(o.fill), stroke: this._col(o.stroke) })); }
  circle(o) { return this.add(Object.assign({ t: 'circle', sw: 0 }, o, { fill: this._col(o.fill), stroke: this._col(o.stroke) })); }
  ellipse(o) { return this.add(Object.assign({ t: 'ellipse', sw: 0 }, o, { fill: this._col(o.fill), stroke: this._col(o.stroke) })); }
  line(o) { return this.add(Object.assign({ t: 'line', sw: 2 }, o, { stroke: this._col(o.stroke == null ? 'lineStrong' : o.stroke) })); }
  poly(o) { return this.add(Object.assign({ t: 'poly', sw: 2 }, o, { pts: GS.cleanPts(o.pts), fill: this._col(o.fill), stroke: this._col(o.stroke === undefined ? (o.fill ? null : 'lineStrong') : o.stroke) })); }
  path(o) { return this.add(Object.assign({ t: 'path', sw: 0 }, o, { fill: this._col(o.fill), stroke: this._col(o.stroke) })); }
  image(o) { return this.add(Object.assign({ t: 'image' }, o)); }
  icon(o) {
    if (!o.ref || !GS.iconRef(o.ref, this.T)) return null;
    return this.add(Object.assign({ t: 'icon' }, o, { color: this._col(o.color) || (this.T.dark ? this.T.c.text : this.T.c.primary), akzent: this._col(o.akzent) }));
  }
  _col(r) { return r == null ? null : GS.farbe(this.T, r, null); }
  /* Text: o.text, o.x, o.y, o.w (optional), o.h (optional), o.size, o.weight, o.color, o.align, o.va */
  text(o) {
    const T = this.T, size = typeof o.size === 'number' ? o.size : this.fs(o.size || 'text');
    const weight = o.weight || 400, txt = String(o.text == null ? '' : o.text);
    let w = o.w;
    if (w == null) {
      w = Math.max.apply(null, txt.split('\n').map((l) => GS.measure(l, size, weight, T))) + 1;
      if (o.maxW) w = Math.min(w, o.maxW);
      if (o.anchor === 'middle') o.x -= w / 2; else if (o.anchor === 'end') o.x -= w;
      if (o.align == null) o.align = o.anchor === 'middle' ? 'center' : (o.anchor === 'end' ? 'right' : 'left');
    }
    const r = GS.fit({ text: txt, size, weight, w, h: o.h, min: o.min, maxLines: o.maxLines, ellipsis: o.ellipsis !== false, noshrink: o.noshrink, lh: o.lh }, T);
    let h = o.h != null ? o.h : r.h;
    let y = o.y;
    if (o.h == null && o.vAnchor === 'middle') y -= h / 2; else if (o.h == null && o.vAnchor === 'bottom') y -= h;
    const e = Object.assign({}, o, {
      t: 'text', x: o.x, y, w, h, lines: r.lines, size: r.size, size0: r.size0, weight, lh: r.lh, lw: r.w,
      color: this._col(o.color) || T.c.text, align: o.align || 'left', va: o.va || 'top', overflow: r.overflow, hart: r.hart || undefined,
      fill: this._col(o.fill), text: txt
    });
    delete e.anchor; delete e.vAnchor; delete e.maxW; delete e.min; delete e.ellipsis; delete e.noshrink;
    if (e.fill && GS.kontrast(e.fill, e.color) < 4.5) e.color = GS.auf(e.fill, T);
    return this.add(e);
  }
  /* Textmaß ohne Hinzufügen */
  mass(text, size, weight, w) {
    const s = typeof size === 'number' ? size : this.fs(size || 'text');
    if (w == null) return { w: GS.textW(text, s, weight, this.T), h: s * this.T.font.lh, size: s };
    const r = GS.fit({ text, size: s, weight, w, noshrink: true }, this.T);
    return { w: r.w, h: r.h, lines: r.lines.length, size: s };
  }
  /* Verbinder rechtwinklig zwischen Boxen */
  verbinder(a, b, o) {
    o = o || {};
    const pts = o.pts || GS.route(a, b, o);
    return this.poly(Object.assign({ pts, stroke: o.stroke || 'lineStrong', sw: o.sw || 2, arrow: o.arrow === undefined ? 'end' : o.arrow, role: 'connector', ef: 'zeichnen' }, o, { pts }));
  }
  /* Legende oben im Inhaltsbereich (reserviert Platz) */
  legende(items, opt) {
    opt = opt || {};
    if (!items || !items.length) return;
    const T = this.T, size = this.fs('label'), gap = 36, mk = Math.round(size * 0.8);
    let x = this.box.x, y = this.box.y; const row = Math.round(size * 1.5);
    const widths = items.map((it) => mk + 10 + GS.textW(it.name, size, 400, T));
    const total = GS.sum(widths) + gap * (items.length - 1);
    if (opt.rechts && total < this.box.w) x = this.box.x + this.box.w - total;
    let lines = 1;
    items.forEach((it, i) => {
      if (x + widths[i] > this.box.x + this.box.w && x > this.box.x) { x = this.box.x; y += row; lines++; }
      const cy = y + row / 2;
      const base = { st: 0, role: 'legende', grp: it.grp, legende: it.grp, ord: 0, dim: false, tip: it.tip };
      if (it.marker === 'linie') this.line(Object.assign({ id: 'leg:' + i + ':m', x1: x, y1: cy, x2: x + mk, y2: cy, stroke: it.color, sw: 4, dash: it.dash, ef: 'einblenden' }, base));
      else if (it.marker === 'kreis') this.circle(Object.assign({ id: 'leg:' + i + ':m', cx: x + mk / 2, cy, r: mk / 2.2, fill: it.color, ef: 'einblenden' }, base));
      else if (it.marker === 'ring') this.circle(Object.assign({ id: 'leg:' + i + ':m', cx: x + mk / 2, cy, r: mk / 2.4, fill: 'bg', stroke: it.color, sw: 3, ef: 'einblenden' }, base));
      else if (it.marker === 'rahmen') this.rect(Object.assign({ id: 'leg:' + i + ':m', x: x + 1, y: cy - mk / 2 + 1, w: mk - 2, h: mk - 2, fill: 'bg', stroke: it.color, sw: 2, ef: 'einblenden' }, base));
      else this.rect(Object.assign({ id: 'leg:' + i + ':m', x, y: cy - mk / 2, w: mk, h: mk, fill: it.color, stroke: it.stroke, sw: it.stroke ? 2 : 0, ef: 'einblenden' }, base));
      this.text(Object.assign({ id: 'leg:' + i + ':t', x: x + mk + 10, y: cy, vAnchor: 'middle', text: it.name, size, color: 'muted', ef: 'einblenden' }, base));
      x += widths[i] + gap;
    });
    const used = lines * row + 24;
    this.box = { x: this.box.x, y: this.box.y + used, w: this.box.w, h: this.box.h - used };
    this.legende0 = items;
  }
  /* Texte im Aufbau: B.t für Beschriftungen in der Grafik (Inhaltssprache), Warnungen in der Sprache der Oberfläche.
     warnung('Text mit {platzhalter}', { platzhalter: wert }) übersetzt die Vorlage und setzt die Werte ein. */
  t(s, p) { return GS.tmg(this.g && this.g.modul, s, p); }
  tn(n, eins, mehr, p) { return this.t(n === 1 ? eins : mehr, Object.assign({ n: GS.fmt(n, 0) }, p || {})); }
  warnung(msg, p) { this.root.warn.push(GS.tm(this.g && this.g.modul, msg, p)); }
  /* Unter-Baukasten für eine Teilfläche (Lagebild, Diagramm in Szene) */
  sub(box, prefix, g, k) {
    const b = new GS.B({ g: g || this.g, T: this.T, W: this.W, H: this.H, ctx: this.ctx, prefix: this.prefix + prefix, k: k || this.k, box, root: this.root, plan: this.plan });
    return b;
  }
};

/* ---------------------------------------------------------------- Modulregister */
GS.MODULE = GS.nachschlagewerk();
/* Form einer Grafik; unbekannte Formen (Datei aus einer neueren Fassung) ergeben eine leere Beschreibung statt undefined */
GS.UNBEKANNT = { key: '', name: 'Unbekannte Form', kurz: '', gruppe: '', felder: [], plaene: [], daten: null, beispiel: null };
GS.modulVon = (key) => GS.MODULE[key] || GS.UNBEKANNT;
GS.MODUL_ORDER = [];
GS.GRUPPEN = [
  /* nach Zweck: was soll die Grafik zeigen? */
  ['zahlen', 'Zahlen und Verläufe'],
  ['vergleich', 'Vergleiche und Rangfolgen'],
  ['anteile', 'Anteile und Zusammensetzung'],
  ['verteilung', 'Verteilungen und Zusammenhänge'],
  ['struktur', 'Strukturen und Architekturen'],
  ['ablauf', 'Abläufe und Erklärungen'],
  ['plan', 'Pläne und Projekte'],
  ['risiko', 'Risiko und Kontrolle'],
  ['entscheidung', 'Entscheiden und Priorisieren'],
  ['strategie', 'Strategie und Argumentation'],
  ['betrieb', 'Betrieb und Lieferkette'],
  ['nachhaltigkeit', 'Nachhaltigkeit und Energie'],
  ['frei', 'Zusammenstellen und frei gestalten']
];
GS.modul = (m) => {
  m.felder = m.felder || []; m.plaene = m.plaene || [['std', 'Aufbau Schritt für Schritt'], ['alles', 'Alles auf einmal']];
  m.planStd = m.planStd || m.plaene[0][0];
  GS.MODULE[m.key] = m; GS.MODUL_ORDER.push(m.key);
};
/* Standardwerte eines Moduls anlegen */
GS.neueGrafik = (key, mitBeispiel) => {
  const m = GS.MODULE[key]; if (!m) throw new Error('Unbekanntes Modul ' + key);
  /* Beispiel und Vorgaben in der Inhaltssprache des Projekts */
  const lang = GS.inhalt;
  const mitB = mitBeispiel !== false && !!m.beispiel, b = mitB ? GS.clone(GS.beispielVon(key, lang)) : {};
  const g = {
    id: GS.uid('g'), modul: key, titel: b.titel || '', untertitel: b.untertitel || '', quelle: b.quelle || '', fussnote: b.fussnote || '',
    alt: '', kennzeichnung: !mitB ? '' : b.kennzeichnung != null ? b.kennzeichnung : 'beispiel', format: b.format || '16:9', rahmen: 'voll',
    felder: b.felder || {}, daten: b.daten ? GS.clone(b.daten) : (m.daten ? { spalten: GS.clone(m.daten.spalten || []), zeilen: [] } : null),
    szene: b.szene || null, schrittplan: m.planStd, schritte: [], anim: { tempo: 'normal', halten: 2 },
    perioden: { an: !!b.perioden }, anpassungen: {}, extras: [], interaktion: { hinweise: true, legende: true, hervorheben: true }
  };
  const sf = {};
  m.felder.forEach((f) => { if (g.felder[f.k] === undefined && f.std !== undefined) g.felder[f.k] = sf[f.k] = GS.clone(f.std); });
  if (lang !== 'de') {
    const tr = (x) => { const v = GS.I18N.roh(lang, x, key, true); return v === x ? GS.I18N.zahlText(x, lang) : v; };
    GS.I18N.texte(key, { felder: sf }, tr); Object.assign(g.felder, sf);
    if (!b.daten && g.daten) GS.I18N.texte(key, { daten: g.daten }, tr);
  }
  return g;
};

/* ---------------------------------------------------------------- Auflösen */
/* opt: { theme, ctx: {periode, filter, aus:{grp:true}}, projekt } → Promise<Szene>
   Jede Zeichnung läuft hier durch (Bühne, Vorschaubilder, Präsentation, Prüfung, Exporte). Statt eines Fehlers kommt ein Platzhalter
   zurück; Szenen mit `platzhalter` zeigen nicht die Grafik selbst (siehe 20d-zeichenschutz.js). */
GS.resolve = async (g, opt) => {
  opt = opt || {};
  /* Teil einer Folie: Die Szene zeigt die ganze Folie; der Teil behält Kennungen, Bindungen und Schritte, die Nachbarn stehen fertig daneben */
  const folie = opt.projekt && GS.folieVon && g && g.modul !== 'folie' ? GS.folieVon(opt.projekt, g.id) : null;
  if (folie) { const sz = await GS.resolve(folie, Object.assign({}, opt, { ctx: Object.assign({}, opt.ctx || {}, { teilAktiv: g.id }) })); sz.gid = g.id; sz.folie = folie.id; return sz; }
  const Z = GS.Zeichenschutz, ph = { theme: opt.theme, projekt: opt.projekt };
  if (!GS.MODULE[g.modul]) return Z.platzhalter(g, Object.assign(ph, { art: 'unbekannt', zusatz: g.modul ? GS.tg('Form: {m}', { m: String(g.modul).slice(0, 60) }) : '' }));
  if (Z.gesperrt(g)) return Z.platzhalter(g, Object.assign(ph, { art: 'gesperrt' }));
  try {
    const f = Z.begrenze(g), sz = await GS.aufbauen(f.g, opt);
    Z.meldungen(f.n).forEach((x) => sz.warn.push(x));
    return sz;
  } catch (e) { console.error(e); return Z.platzhalter(g, Object.assign(ph, { art: 'fehler', zusatz: String((e && e.message) || e).slice(0, 200) })); }
};
GS.aufbauen = async (g, opt) => {
  const tA = g.modul === 'folie' && opt.ctx && opt.ctx.teilAktiv ? GS.teile(g).find((t) => t.id === opt.ctx.teilAktiv) || null : null;
  const T = GS.theme(opt.theme), dim = GS.formatGr(g);
  const B = new GS.B({ g, T, W: dim.w, H: dim.h, ctx: Object.assign({ projekt: opt.projekt }, opt.ctx || {}) });
  const m = GS.MODULE[g.modul];
  B.plan = g.schrittplan || (m && m.planStd) || 'std';
  /* Folie: Quellen der Teile stehen gesammelt in der Fußzeile der Folie */
  let gR = g;
  if (g.modul === 'folie') { const q = [g.quelle].concat(GS.teile(g).map((t) => t.quelle)).map((x) => String(x || '').trim()).filter((x, i, a) => x && a.indexOf(x) === i); if (q.length > 1 || (q.length && !g.quelle)) gR = Object.assign({}, g, { quelle: q.join('; ') }); }
  const box = GS.rahmen(gR, B, m);
  if (tA) { B.els.forEach((e) => { B.ids.delete(e.id); e.id = 'f:' + e.id; B.ids.add(e.id); delete e.bind; e.teil = g.id; e.kontext = true; }); B.plan = 'std'; }
  B.box = box; B.inhalt = box;
  {
    const i0 = B.els.length;
    try { await m.build(g, B); }
    catch (e) {
      /* Bruchstücke wegwerfen: Der Satz steht allein, und ein Abbruch wegen zu vieler Elemente darf sie nicht doch zeichnen */
      console.error(e); B.els.splice(i0).forEach((x) => B.ids.delete(x.id)); B.clips = {}; B.stepTitles = []; B.stepHebe = {}; B.stepKamera = {}; B.warnung('Fehler beim Aufbau: {f}', { f: e.message }); B.text({ id: 'fehler', x: box.x, y: box.y, w: box.w, text: GS.tg('Diese Grafik konnte nicht aufgebaut werden: {f}', { f: e.message }), color: 'neg' }); }
  }
  if (!tA) { GS.extrasBauen(g, B); GS.anpassungenAnwenden(g, B); }
  if (B.plan === 'alles') B.els.forEach((e) => { if (e.role !== 'extra' || e.st == null) e.st = 0; });
  let maxSt = 0; B.els.forEach((e) => { if (e.st > maxSt) maxSt = e.st; if (e.aus != null && e.aus > maxSt) maxSt = e.aus; if (e.zv) Object.keys(e.zv).forEach((k) => { if (+k > maxSt) maxSt = +k; }); });
  Object.keys(B.clips || {}).forEach((c) => Object.keys(B.clips[c].zv || {}).forEach((k) => { if (+k > maxSt) maxSt = +k; }));
  Object.keys(B.stepKamera || {}).forEach((k) => { if (+k > maxSt) maxSt = +k; });
  if (B.plan === 'alles') maxSt = Math.min(maxSt, Math.max(0, ...B.els.map((e) => e.st || 0)));
  const schr = (tA || g).schritte || [];
  schr.forEach((s, i) => { if (s && s.zusatz && i > maxSt) maxSt = i; });
  const steps = GS.range(maxSt + 1).map((i) => {
    const s = schr[i] || {};
    return {
      titel: s.titel || B.stepTitles[i] || (i === 0 ? GS.tg('Ausgangslage') : GS.tg('Schritt {n}', { n: i + 1 })), text: s.text || (B.stepText && B.stepText[i]) || '', notiz: s.notiz || '',
      halten: s.halten != null ? +s.halten : null, hebe: s.hebe || B.stepHebe[i] || null, dimm: s.dimm != null ? s.dimm : !!(s.hebe || B.stepHebe[i]),
      kamera: s.kamera || B.stepKamera[i] || null
    };
  });
  if (steps.length > 1 && steps[steps.length - 1].hebe && !(schr[steps.length] && schr[steps.length].weg)) {
    const s = schr[steps.length] || {};
    steps.push({ titel: s.titel || GS.tg('Gesamtbild'), text: s.text || '', notiz: s.notiz || '', halten: s.halten != null ? +s.halten : null, hebe: null, dimm: false, kamera: null, auto: true });
  }
  return { W: dim.w, H: dim.h, bg: T.c.bg, theme: T.id, els: B.els, steps, clips: B.clips, warn: B.warn, legende: B.legende0, inhalt: box, gid: g.id, sperre: B.sperrFl && B.sperrFl.length ? B.sperrFl : undefined };
};
/* Elemente gleichmäßig skalieren und verschieben (Einpassen großer Schaubilder) */
GS.skaliereEl = (e, s, ox, oy, dx, dy) => {
  const X = (x) => ox + (x - ox) * s + dx, Y = (y) => oy + (y - oy) * s + dy;
  switch (e.t) {
    case 'rect': case 'text': case 'image': e.x = X(e.x); e.y = Y(e.y); e.w *= s; e.h *= s; if (e.rx) e.rx *= s; break;
    case 'icon': e.x = X(e.x); e.y = Y(e.y); e.s *= s; break;
    case 'circle': e.cx = X(e.cx); e.cy = Y(e.cy); e.r *= s; break;
    case 'ellipse': e.cx = X(e.cx); e.cy = Y(e.cy); e.rx *= s; e.ry *= s; break;
    case 'line': e.x1 = X(e.x1); e.x2 = X(e.x2); e.y1 = Y(e.y1); e.y2 = Y(e.y2); break;
    case 'poly': e.pts = e.pts.map((p) => [X(p[0]), Y(p[1])]); break;
    case 'path': e.segs = e.segs.map((sg) => sg.map((v, i) => (i === 0 ? v : (i % 2 ? X(v) : Y(v))))); break;
  }
  if (e.t === 'text') e.size *= s;
  if (e.pfad) e.pfad = e.pfad.map((p) => [X(p[0]), Y(p[1])]);
  if (e.ankerX != null) e.ankerX = X(e.ankerX); if (e.ankerY != null) e.ankerY = Y(e.ankerY);
  if (e.zv) Object.keys(e.zv).forEach((k) => { const v = e.zv[k]; ['x', 'cx', 'x1', 'x2'].forEach((q) => { if (v[q] != null) v[q] = X(v[q]); }); ['y', 'cy', 'y1', 'y2'].forEach((q) => { if (v[q] != null) v[q] = Y(v[q]); }); ['w', 'h', 'r', 's'].forEach((q) => { if (v[q] != null) v[q] *= s; }); });
};
/* Elemente ab Index i0 in die Box einpassen (nur verkleinern), zentrieren */
GS.einpassenEls = (B, i0, box, opt) => {
  opt = opt || {};
  const els = B.root.els.slice(i0); if (!els.length) return 1;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  els.forEach((e) => { const b = GS.bboxEl(e); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
  const w = x1 - x0, h = y1 - y0;
  const s = Math.min(1, box.w / Math.max(1, w), box.h / Math.max(1, h));
  const dx = box.x + (box.w - w * s) / 2 - x0, dy = (opt.oben ? box.y : box.y + (box.h - h * s) / 2) - y0;
  if (s > 0.999 && Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return 1;
  els.forEach((e) => GS.skaliereEl(e, s, x0, y0, dx, dy));
  if (s < 0.7) B.warnung('Das Schaubild wurde auf {p} % verkleinert: Inhalte kürzen oder Format wechseln.', { p: Math.round(s * 100) });
  return s;
};

/* Perioden (Zeitregler): Liste der Werte in Reihenfolge des Auftretens */
GS.perioden = (g) => {
  const d = g.daten; if (!d) return [];
  const i = (d.spalten || []).findIndex((s) => s.typ === 'periode' || s.k === 'periode'); if (i < 0) return [];
  const out = []; (d.zeilen || []).forEach((z) => { const v = z[i]; if (v != null && v !== '' && !out.includes(String(v))) out.push(String(v)); });
  return out;
};
/* so viele Perioden spielt der Zeitregler höchstens ab, bei mehr die letzten */
GS.PERIODEN_MAX = 400;
GS.resolvePerioden = async (g, opt) => {
  const ps = GS.perioden(g); const out = [];
  let t = performance.now();
  for (const p of ps.slice(-GS.PERIODEN_MAX)) {
    out.push({ periode: p, szene: await GS.resolve(g, Object.assign({}, opt, { ctx: Object.assign({}, opt.ctx || {}, { periode: p }) })) });
    /* viele Perioden: zwischendurch dem Fenster Luft lassen, damit es bedienbar bleibt */
    if (performance.now() - t > 200) { await new Promise((w) => setTimeout(w, 0)); t = performance.now(); }
  }
  return out;
};

/* Zusatzelemente aus der Bearbeitung */
GS.EXTRA_TYPEN = [['text', 'Text'], ['hinweisfeld', 'Hinweisfeld'], ['rechteck', 'Rechteck'], ['markierung', 'Markierung (Rahmen)'], ['kreis', 'Kreis'], ['linie', 'Linie'], ['pfeil', 'Pfeil'], ['symbol', 'Symbol']];
GS.extrasBauen = (g, B) => {
  (g.extras || []).forEach((x) => {
    const base = { id: 'x:' + x.id, st: x.schritt || 0, ef: x.effekt || undefined, role: 'extra', extra: x.id, tip: x.hinweis ? { titel: x.hinweis } : undefined };
    const T = B.T;
    switch (x.typ) {
      case 'text': B.text(Object.assign(base, { x: x.x, y: x.y, w: x.w, h: x.h, text: x.text || 'Text', size: x.groesse || 'text', weight: x.fett ? 700 : 400, color: x.farbe || 'text', align: x.ausrichtung || 'left', bind: 'extras.' + x.id + '.text' })); break;
      case 'hinweisfeld': {
        B.rect(Object.assign({}, base, { id: base.id + ':f', x: x.x, y: x.y, w: x.w, h: x.h, fill: x.farbe || 'hinweis', rx: 4 }));
        B.text(Object.assign(base, { x: x.x + 18, y: x.y + 14, w: x.w - 36, h: x.h - 28, text: x.text || 'Hinweis', size: x.groesse || 'label', color: GS.auf(GS.farbe(T, x.farbe || 'hinweis'), T), bind: 'extras.' + x.id + '.text' }));
        break;
      }
      case 'rechteck': B.rect(Object.assign(base, { x: x.x, y: x.y, w: x.w, h: x.h, fill: x.farbe || 'flaeche', rx: 4 })); break;
      case 'markierung': B.rect(Object.assign(base, { x: x.x, y: x.y, w: x.w, h: x.h, fill: null, stroke: x.farbe || 'focus', sw: 4, rx: 6, ef: x.effekt || 'zeichnen' })); break;
      case 'kreis': B.circle(Object.assign(base, { cx: x.x + x.w / 2, cy: x.y + x.h / 2, r: Math.min(x.w, x.h) / 2, fill: x.farbe || 'flaeche' })); break;
      case 'linie': case 'pfeil': B.line(Object.assign(base, { x1: x.x, y1: x.y, x2: x.x + x.w, y2: x.y + x.h, stroke: x.farbe || 'lineStrong', sw: 3, arrow: x.typ === 'pfeil' ? 'end' : null, role: 'extra-linie', ef: x.effekt || 'zeichnen' })); break;
      case 'symbol': B.icon(Object.assign(base, { x: x.x, y: x.y, s: Math.min(x.w, x.h), ref: x.symbol || 'ziel', color: x.farbe || null })); break;
    }
  });
};
GS.anpassungenAnwenden = (g, B) => {
  const A = g.anpassungen || {}; const keys = Object.keys(A); if (!keys.length) return;
  keys.forEach((id) => {
    const a = A[id]; if (!a) return;
    const list = B.els.filter((e) => e.id === id || e.id.indexOf(id + ':') === 0 || e.id.indexOf(id + '/') === 0);
    if (!list.length) return;
    list.forEach((e) => {
      const self = e.id === id;
      if (a.aus) { e._weg = true; return; }
      if (a.dx || a.dy) GS.verschieben(e, a.dx || 0, a.dy || 0);
      if (a.schritt != null && a.schritt !== '') e.st = +a.schritt;
      if (a.effekt && self) e.ef = a.effekt;
      if (!self) return;
      if (a.farbe) {
        const c = GS.farbe(B.T, a.farbe);
        if (e.t === 'text') e.color = c || e.color; else if (e.t === 'icon') e.color = c || e.color;
        else if (e.fill) e.fill = c; else if (e.stroke) e.stroke = c;
      }
      if (a.hinweis) e.tip = { titel: a.hinweis, zeilen: [] };
    });
  });
  B.root.els = B.els.filter((e) => !e._weg);
};
GS.verschieben = (e, dx, dy) => {
  switch (e.t) {
    case 'rect': case 'text': case 'image': case 'icon': e.x += dx; e.y += dy; break;
    case 'circle': case 'ellipse': e.cx += dx; e.cy += dy; break;
    case 'line': e.x1 += dx; e.x2 += dx; e.y1 += dy; e.y2 += dy; break;
    case 'poly': e.pts = e.pts.map((p) => [p[0] + dx, p[1] + dy]); break;
    case 'path': e.segs = e.segs.map((s) => s.map((v, i) => (i === 0 ? v : v + (i % 2 ? dx : dy)))); break;
  }
  if (e.pfad) e.pfad = e.pfad.map((p) => [p[0] + dx, p[1] + dy]);
};
