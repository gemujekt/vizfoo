/* vizfoo · Animation: deterministische Zeitfunktion für Schritte, Perioden und Übergänge
   Jeder Zeitpunkt t ist exakt berechenbar; darauf beruhen Abspielen, Video, GIF, PPTX und Scroll-Steuerung. */
'use strict';

GS.ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2));
GS.easeOut = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
GS.TEMPO = { ruhig: 1.35, normal: 1, zuegig: 0.65 };
/* Effekte; die Bezeichnungen werden beim Anzeigen übersetzt (GS.t) */
GS.EFFEKTE = [
  ['auto', 'Automatisch'], ['einblenden', 'Einblenden'], ['wachsen', 'Wachsen'], ['zeichnen', 'Linie zeichnen'], ['gleiten', 'Hereingleiten'],
  ['aufdecken', 'Aufdecken'], ['zaehlen', 'Zählen'], ['pfad', 'Pfad entlanglaufen'], ['sofort', 'Sofort']
];
GS.EFF_DAUER = { einblenden: 0.55, wachsen: 0.75, zeichnen: 0.9, gleiten: 0.6, aufdecken: 1.1, zaehlen: 1.1, pfad: 1.6, sofort: 0.01 };
GS.reduziert = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };

GS.effektVon = (e) => {
  let ef = e.ef && e.ef !== 'auto' ? e.ef : null;
  if (!ef) {
    if (e.t === 'line' || (e.t === 'poly' && !e.fill) || (e.t === 'path' && !e.fill)) ef = 'zeichnen';
    else ef = 'einblenden';
  }
  if (ef === 'zeichnen' && (e.dash || (e.t !== 'line' && e.t !== 'poly' && e.t !== 'path' && !(e.t === 'rect' && !e.fill && e.stroke) && !(e.t === 'circle' && !e.fill && e.stroke)) || (e.t === 'path' && e.fill) || (e.t === 'poly' && e.fill))) ef = e.dash ? 'aufdecken' : 'einblenden';
  if (ef === 'zaehlen' && !e.zahl) ef = 'einblenden';
  if (ef === 'pfad' && !(e.pfad && e.pfad.length > 1)) ef = 'einblenden';
  return ef;
};

/* Geometrie-Interpolation zweier Elementzustände gleicher Kennung */
GS.NUMF = {
  rect: ['x', 'y', 'w', 'h', 'rx', 'sw'], circle: ['cx', 'cy', 'r', 'sw'], ellipse: ['cx', 'cy', 'rx', 'ry', 'sw'], line: ['x1', 'y1', 'x2', 'y2', 'sw'],
  text: ['x', 'y', 'w', 'h', 'size'], icon: ['x', 'y', 's'], image: ['x', 'y', 'w', 'h'], poly: ['sw'], path: ['sw']
};
GS.resample = (pts, n) => { if (pts.length === n) return pts; const L = GS.polyLaenge(pts); if (!L) return GS.range(n).map(() => pts[0]); return GS.range(n).map((i) => GS.polyPunkt(pts, i / (n - 1))); };
GS.lerpCol = (a, b, f) => (a && b && GS.isHex(a) && GS.isHex(b) ? (f <= 0 ? a : f >= 1 ? b : GS.mix(a, b, f)) : (f < 0.5 ? a : b));
GS.lerpEl = (a, b, f) => {
  if (f <= 0) return a; if (f >= 1) return b;
  if (a.t !== b.t) return f < 0.5 ? a : b;
  const o = Object.assign({}, f < 0.5 ? a : b); delete o._sig; o._morph = true;
  (GS.NUMF[a.t] || []).forEach((k) => { if (typeof a[k] === 'number' && typeof b[k] === 'number') o[k] = GS.lerp(a[k], b[k], f); });
  ['fill', 'stroke', 'color'].forEach((k) => { o[k] = GS.lerpCol(a[k], b[k], f); });
  o.op = GS.lerp(a.op == null ? 1 : a.op, b.op == null ? 1 : b.op, f);
  if (a.t === 'poly') { const n = Math.max(a.pts.length, b.pts.length); const pa = GS.resample(a.pts, n), pb = GS.resample(b.pts, n); o.pts = pa.map((p, i) => [GS.lerp(p[0], pb[i][0], f), GS.lerp(p[1], pb[i][1], f)]); }
  if (a.t === 'path') {
    const same = a.segs.length === b.segs.length && a.segs.every((s, i) => s[0] === b.segs[i][0] && s.length === b.segs[i].length);
    if (same) o.segs = a.segs.map((s, i) => s.map((v, j) => (j === 0 ? v : GS.lerp(v, b.segs[i][j], f))));
  }
  if (a.t === 'text' && a.zahl && b.zahl) o._num = GS.lerp(a.zahl.wert, b.zahl.wert, f);
  return o;
};
/* Varianten (zv) bis Schritt k aufsummieren */
GS.mitVarianten = (e, k) => {
  if (!e.zv) return e;
  let o = e; Object.keys(e.zv).map(Number).sort((a, b) => a - b).forEach((j) => { if (j <= k) { o = Object.assign({}, o, e.zv[j]); delete o._sig; o._morph = true; } });
  return o;
};

GS.Zeitplan = class {
  constructor(sz, opt) {
    opt = opt || {};
    this.sz = sz; this.opt = opt;
    const red = opt.reduziert != null ? opt.reduziert : GS.reduziert(); this.red = red;
    const tf = GS.TEMPO[opt.tempo] || 1; this.tf = tf;
    this.halten = opt.halten != null ? opt.halten : 2;
    const N = Math.max(1, sz.steps.length); this.N = N;
    const per = GS.range(N).map(() => []);
    this.info = new Map();
    sz.els.forEach((e) => {
      const st = GS.clamp(e.st | 0, 0, N - 1);
      let ef = GS.effektVon(e);
      if (red && ef !== 'sofort' && ef !== 'pfad') ef = 'einblenden';
      const d = red ? 0.25 : (GS.EFF_DAUER[ef] || 0.6) * tf;
      const inf = { st, ef, dur: d, delay: 0 };
      this.info.set(e.id, inf); per[st].push([e, inf]);
    });
    /* Elemente mit Ausblendung oder Varianten einmal nach Schritten ordnen, statt in jedem Schritt alle Elemente zu durchlaufen */
    const wechsel = GS.range(N).map(() => []), vor = (k, d) => { if (wechsel[k]) wechsel[k].push(d); };
    sz.els.forEach((e) => { if (e.aus != null) vor(e.aus, 0.5 * tf); if (e.zv) Object.keys(e.zv).forEach((k) => { if (e.zv[k]) vor(k, (red ? 0.25 : 0.95 * tf) + (e.zvdl || 0) * tf); }); });
    this.D = per.map((list, k) => {
      const ords = Array.from(new Set(list.map((x) => (x[0].ord == null ? 0 : x[0].ord)))).sort((a, b) => a - b);
      const rank = new Map(ords.map((o, i) => [o, i]));
      const gap = red ? 0 : Math.min(0.11 * tf, (1.5 * tf) / Math.max(1, ords.length - 1));
      let mx = 0.35;
      list.forEach(([e, inf]) => { inf.delay = (rank.get(e.ord == null ? 0 : e.ord) || 0) * gap + (red ? 0 : (e.dl || 0) * tf); mx = Math.max(mx, inf.delay + inf.dur); });
      /* Ausblenden, Varianten, Hervorhebung, Kamera in diesem Schritt */
      wechsel[k].forEach((d) => { mx = Math.max(mx, d); });
      const s = sz.steps[k] || {};
      if (s.kamera) mx = Math.max(mx, red ? 0.3 : 1.3 * tf);
      Object.keys(sz.clips || {}).forEach((c) => { const cl = sz.clips[c]; if (cl.zv && cl.zv[k]) mx = Math.max(mx, red ? 0.3 : 1.2 * tf); });
      return mx;
    });
    this.T = []; let t = 0;
    for (let k = 0; k < N; k++) {
      this.T.push(t);
      const h = (sz.steps[k] && sz.steps[k].halten != null) ? sz.steps[k].halten : this.halten;
      t += this.D[k] + (k < N - 1 ? h : 0);
    }
    this.dauer = this.T[N - 1] + this.D[N - 1];
    /* Hervorhebung je Schritt. Gemeint sind das Element selbst, seine Unterelemente („z:1“ trifft „z:1:t“ und „z:1/t“) und seine Gruppe;
       ein Verzeichnis nach Namensanfang spart den Durchlauf aller Elemente je Schritt und Kennung */
    let nachAnfang = null, nachGruppe = null;
    const eintragen = (m, k, id) => { const l = m.get(k); if (l) l.push(id); else m.set(k, [id]); };
    const verzeichnis = () => {
      nachAnfang = new Map(); nachGruppe = new Map();
      sz.els.forEach((e) => {
        eintragen(nachAnfang, e.id, e.id);
        for (let i = 0; i < e.id.length; i++) { const c = e.id[i]; if (c === ':' || c === '/') eintragen(nachAnfang, e.id.slice(0, i), e.id); }
        if (e.hgrp != null) eintragen(nachAnfang, String(e.hgrp), e.id);
        if (e.grp != null) eintragen(nachGruppe, String(e.grp), e.id);
      });
    };
    this.hebeSet = GS.range(N).map((k) => {
      const s = sz.steps[k] || {}; if (!s.hebe || !s.hebe.length) return null;
      if (!nachAnfang) verzeichnis();
      const set = new Set();
      s.hebe.forEach((h) => {
        const name = String(h);
        ((name.indexOf('grp:') === 0 ? nachGruppe.get(name.slice(4)) : nachAnfang.get(name)) || []).forEach((id) => set.add(id));
      });
      return { set, dimm: s.dimm !== false };
    });
  }
  endeVon(k) { k = GS.clamp(k, 0, this.N - 1); return this.T[k] + this.D[k]; }
  startVon(k) { return this.T[GS.clamp(k, 0, this.N - 1)]; }
  schrittBei(t) { let k = 0; for (let i = 0; i < this.N; i++) if (t >= this.T[i] - 1e-6) k = i; return k; }
  /* Zustand aller Elemente zum Zeitpunkt t */
  bei(t) {
    const sz = this.sz, k = t < 0 ? -1 : this.schrittBei(t);
    const tk = k < 0 ? 0 : this.T[k], lt = t - tk, tf = this.tf, red = this.red;
    const vdur = red ? 0.25 : 0.95 * tf;
    const items = [];
    const hlDur = red ? 0.2 : 0.45 * tf;
    const hNow = k >= 0 ? this.hebeSet[k] : null, hPrev = k > 0 ? this.hebeSet[k - 1] : null;
    const hp = GS.ease(lt / hlDur);
    for (const e0 of sz.els) {
      const inf = this.info.get(e0.id);
      if (k < 0 || inf.st > k) continue;
      let pa = inf.st < k ? 1 : (inf.dur > 0 ? GS.clamp((lt - inf.delay) / inf.dur, 0, 1) : 1);
      if (inf.st === k && lt < inf.delay) continue;
      let vis = 1;
      if (e0.aus != null) { if (e0.aus < k) continue; if (e0.aus === k) { vis = 1 - GS.ease(lt / (0.5 * tf)); if (vis <= 0) continue; } }
      /* Varianten */
      let e = e0;
      if (e0.zv) {
        const prev = GS.mitVarianten(e0, k - 1), cur = GS.mitVarianten(e0, k);
        if (e0.zv[k]) e = GS.lerpEl(prev, cur, GS.ease((lt - (e0.zvdl || 0) * tf) / vdur)); else e = cur;
      }
      const s = { op: (e.op == null ? 1 : e.op) * vis, tx: 0, ty: 0, sx: 1, sy: 1, draw: null, clip: null, num: null, hl: 0 };
      const p = GS.ease(pa);
      switch (inf.ef) {
        case 'einblenden': s.op *= p; break;
        case 'sofort': break;
        case 'wachsen': {
          s.op *= Math.min(1, pa * 4);
          const ori = e.ori || 'mitte'; const bb = GS.bboxEl(e);
          const q = GS.easeOut(pa);
          if (ori === 'unten') { s.sy = q; s.ax = bb.x; s.ay = bb.y + bb.h; }
          else if (ori === 'oben') { s.sy = q; s.ax = bb.x; s.ay = bb.y; }
          else if (ori === 'links') { s.sx = q; s.ax = bb.x; s.ay = bb.y; }
          else if (ori === 'rechts') { s.sx = q; s.ax = bb.x + bb.w; s.ay = bb.y; }
          else { const v0 = e.wvon != null ? e.wvon : 0.4; s.sx = s.sy = v0 + (1 - v0) * q; s.ax = bb.x + bb.w / 2; s.ay = bb.y + bb.h / 2; }
          if (e.ankerX != null) s.ax = e.ankerX; if (e.ankerY != null) s.ay = e.ankerY;
          break;
        }
        case 'zeichnen': if (pa < 1) s.draw = p; if (pa <= 0) s.op = 0; break;
        case 'gleiten': s.op *= p; s.ty = (e.ori === 'oben' ? -1 : 1) * 28 * (1 - p); if (e.ori === 'links') { s.ty = 0; s.tx = -36 * (1 - p); } if (e.ori === 'rechts') { s.ty = 0; s.tx = 36 * (1 - p); } break;
        case 'aufdecken': if (pa < 1) s.clip = { f: p, ori: e.ori || 'links' }; if (pa <= 0) s.op = 0; break;
        case 'zaehlen': s.op *= Math.min(1, pa * 5); if (e.zahl) s.num = (e.zahl.von || 0) + (e.zahl.wert - (e.zahl.von || 0)) * GS.easeOut(pa); break;
        case 'pfad': { const pt = GS.polyPunkt(e.pfad, red ? 1 : p), p0 = e.pfad[0]; s.tx = pt[0] - p0[0]; s.ty = pt[1] - p0[1]; s.op *= Math.min(1, pa * 6); break; }
      }
      if (e._num != null && s.num == null) s.num = e._num;
      /* Hervorhebung */
      if (hNow || hPrev) {
        const inNow = hNow && hNow.set.has(e.id), inPrev = hPrev && hPrev.set.has(e.id);
        const dNow = hNow && hNow.dimm && !inNow && e.dim !== false ? 1 : 0, dPrev = hPrev && hPrev.dimm && !inPrev && e.dim !== false ? 1 : 0;
        const dim = GS.lerp(dPrev, dNow, hp); s.hl = GS.lerp(inPrev ? 1 : 0, inNow ? 1 : 0, hp);
        s.op *= 1 - 0.72 * dim;
      }
      if (s.op <= 0.001) continue;
      items.push({ e, s });
    }
    return { W: sz.W, H: sz.H, bg: sz.bg, items, kamera: this.kameraBei(k, lt), clips: this.clipsBei(k, lt), k, t };
  }
  kameraBei(k, lt) {
    const sz = this.sz; if (k < 0) return null;
    const camAt = (j) => { for (let i = j; i >= 0; i--) { const s = sz.steps[i]; if (s && s.kamera) return s.kamera === 'voll' ? null : s.kamera; } return null; };
    const cur = camAt(k), prev = camAt(k - 1);
    if (!cur && !prev) return null;
    const full = { x: 0, y: 0, w: sz.W, h: sz.H };
    const a = prev || full, b = cur || full;
    const f = (sz.steps[k] && sz.steps[k].kamera) ? GS.ease(lt / (this.red ? 0.3 : 1.3 * this.tf)) : 1;
    return { x: GS.lerp(a.x, b.x, f), y: GS.lerp(a.y, b.y, f), w: GS.lerp(a.w, b.w, f), h: GS.lerp(a.h, b.h, f) };
  }
  clipsBei(k, lt) {
    const sz = this.sz, out = {};
    Object.keys(sz.clips || {}).forEach((name) => {
      const c = sz.clips[name];
      const at = (j) => { let o = { x: c.x, y: c.y, w: c.w, h: c.h }; Object.keys(c.zv || {}).map(Number).sort((a, b) => a - b).forEach((i) => { if (i <= j) o = Object.assign({}, o, c.zv[i]); }); return o; };
      const a = at(k - 1), b = at(k);
      const f = c.zv && c.zv[k] ? GS.ease(lt / (this.red ? 0.3 : 1.2 * this.tf)) : 1;
      out[name] = { x: GS.lerp(a.x, b.x, f), y: GS.lerp(a.y, b.y, f), w: GS.lerp(a.w, b.w, f), h: GS.lerp(a.h, b.h, f) };
      if (this.clipOverride && this.clipOverride[name]) Object.assign(out[name], this.clipOverride[name]);
    });
    return out;
  }
};

/* Endzustand einer Szene (alles sichtbar, letzter Schritt) */
GS.endFrame = (sz, opt) => { const z = new GS.Zeitplan(sz, Object.assign({ reduziert: true }, opt || {})); return z.bei(z.dauer + 1); };
GS.schrittFrame = (sz, k, opt) => { const z = new GS.Zeitplan(sz, Object.assign({ reduziert: true }, opt || {})); return z.bei(z.endeVon(k) + 0.001); };

/* Übergang zwischen zwei Szenen (Perioden, Datenänderung, Filter) */
GS.morph = (fa, sb, f) => {
  /* fa: Frame (items mit Zustand), sb: Frame */
  const A = new Map(fa.items.map((it) => [it.e.id, it]));
  const B = new Map(sb.items.map((it) => [it.e.id, it]));
  const items = [];
  sb.items.forEach((bi) => {
    const ai = A.get(bi.e.id);
    if (ai) {
      const e = GS.lerpEl(ai.e, bi.e, f);
      const s = Object.assign({}, bi.s, { op: GS.lerp(ai.s.op, bi.s.op, f) });
      if (ai.e.zahl && bi.e.zahl) s.num = GS.lerp(ai.s.num != null ? ai.s.num : ai.e.zahl.wert, bi.s.num != null ? bi.s.num : bi.e.zahl.wert, f);
      items.push({ e, s });
    } else items.push({ e: bi.e, s: Object.assign({}, bi.s, { op: bi.s.op * f }) });
  });
  fa.items.forEach((ai) => { if (!B.has(ai.e.id)) items.push({ e: ai.e, s: Object.assign({}, ai.s, { op: ai.s.op * (1 - f) }) }); });
  const ka = fa.kamera, kb = sb.kamera;
  let kamera = null;
  if (ka || kb) { const full = { x: 0, y: 0, w: sb.W, h: sb.H }; const a = ka || full, b = kb || full; kamera = { x: GS.lerp(a.x, b.x, f), y: GS.lerp(a.y, b.y, f), w: GS.lerp(a.w, b.w, f), h: GS.lerp(a.h, b.h, f) }; }
  return { W: sb.W, H: sb.H, bg: sb.bg, items, kamera, clips: sb.clips, k: sb.k };
};

/* Zeitplan für Perioden: Zustände nacheinander, weich überblendet */
GS.PeriodenPlan = class {
  constructor(perioden, opt) {
    opt = opt || {};
    this.P = perioden; this.tf = GS.TEMPO[opt.tempo] || 1;
    this.M = (opt.reduziert || GS.reduziert() ? 0.25 : 1.0 * this.tf); this.H = opt.halten != null ? opt.halten : 1.2;
    this.frames = perioden.map((p) => GS.endFrame(p.szene));
    this.N = perioden.length;
    this.dauer = Math.max(0, (this.N - 1) * (this.M + this.H) + this.H);
  }
  zeitVon(i) { return i * (this.M + this.H); }
  indexBei(t) { return GS.clamp(Math.floor(t / (this.M + this.H)), 0, this.N - 1); }
  bei(t) {
    const i = this.indexBei(t), lt = t - i * (this.M + this.H);
    if (i >= this.N - 1 || lt < this.H) return Object.assign({}, this.frames[i], { periode: this.P[i].periode, pi: i, pf: 0 });
    const f = GS.ease((lt - this.H) / this.M);
    return Object.assign(GS.morph(this.frames[i], this.frames[i + 1], f), { periode: f < 0.5 ? this.P[i].periode : this.P[i + 1].periode, pi: i, pf: f });
  }
};
