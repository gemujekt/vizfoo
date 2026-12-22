/* vizfoo · Module: Erklären und Enthüllen (5)
   Dieselben Werte in vier Formen (gestaffelter Formwandel), Größenordnungen als ineinander liegende Quadrate,
   Zerlegung einer Zeitreihe in Trend, Saison und Rest, Abweichung nach Preis, Menge und Mix,
   Skalierungsgesetz im doppelt logarithmischen Netz. */
'use strict';

(() => {
  const D = GS.D, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, GWh' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  /* Einheit mit Zusatz: im Englischen Währung und Größenordnung wie GS.einheitTeile, der Zusatz dahinter
     („EUR per unit“ → „EUR 5.27 per unit“, „k units“ → „800k units“); sonst GS.einheitTeile */
  const einTeile = (ein) => {
    const t = GS.einheitTeile(ein), m = GS.inhalt === 'en' && !t.praefix && /^ /.test(t.suffix) && /^((?:EUR|USD|GBP|CHF|€|\$|£)(?:\s?(?:k|m|bn|tn))?|k|m|bn|tn)\s+(\S.*)$/.exec(String(ein).trim());
    if (!m) return Object.assign({ kurz: t.suffix }, t); const k = GS.einheitTeile(m[1]); return { praefix: k.praefix, suffix: k.suffix + ' ' + m[2], kurz: k.suffix };
  };
  const mitE = (txt, ein) => { if (!ein) return txt; const t = einTeile(ein); return t.praefix + txt + t.suffix; };
  /* Ausgangswert „a → b“: Währung und Größenordnung auch am ersten Wert, wenn sie an der Zahl stehen („EUR 4.20 → EUR 4.40 per unit“, „520k → 500k units“) */
  const von = (v, dec, ein) => { const t = einTeile(ein); return ein && (t.praefix || (t.kurz && t.kurz[0] !== ' ')) ? t.praefix + GS.fmt(v, dec) + t.kurz : GS.fmt(v, dec); };
  /* Zählanimation mit Vor- und Nachsatz der Einheit (Vorsatz nur, wenn es einen gibt) */
  const zahlEin = (z, ein) => { const t = einTeile(ein); if (t.praefix) z.praefix = t.praefix; z.suffix = t.suffix; return z; };
  const fz = (v, dec, ein) => mitE(GS.fmt(v, dec), ein);
  const fzS = (v, dec, ein) => mitE(GS.fmtS(v, dec), ein);
  const pz = (f, d) => GS.fmt(f * 100, d != null ? d : (Math.abs(f * 100) < 10 && f !== 0 ? 1 : 0)) + GS.einheitSuffix('%');
  /* Wort im englischen Satz klein (Bezeichnungen wie „Volume effect“ mitten im Satz), nur wenn das erste Wort schlicht großgeschrieben ist
     (nicht bei Abkürzungen oder Namen wie „PayPal“); im Deutschen unverändert */
  const kleinEn = (s) => (GS.inhalt === 'en' && /^[A-Z][a-z]+$/.test(String(s).split(/\s/)[0]) ? String(s).charAt(0).toLowerCase() + String(s).slice(1) : s);
  const pzS = (f, d) => (f > 0 ? '+' : '') + pz(f, d);
  /* große Zahlen kurz: 12 Mio., 503 Mrd.; mit B im Wörterbuch des Moduls (Englisch 12m, 503bn) */
  const kurzT = (v, B) => {
    const a = Math.abs(v), st = [[1e12, 'Bio.'], [1e9, 'Mrd.'], [1e6, 'Mio.']].find((s) => a >= s[0] * 0.9995);
    const x = st ? v / st[0] : v, d = Math.abs(x) >= 100 || Math.abs(x - Math.round(x)) < 0.05 ? 0 : (Math.abs(x) < 10 ? 1 : 0);
    if (!st && a < 1 && a > 0) { const t = GS.fmt(v, Math.min(6, Math.max(1, -Math.floor(Math.log10(a)) + 1))); return { z: GS.inhalt === 'en' ? t.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : t.replace(/(,\d*?)0+$/, '$1').replace(/,$/, ''), g: '' }; }
    return { z: GS.fmt(x, d), g: st ? (B ? B.t(st[1]) : st[1]) : '' };
  };
  const kurz = (v, B) => { const k = kurzT(v, B); return k.g ? k.z + (GS.inhalt === 'en' ? '' : ' ') + k.g : k.z; };
  /* mit Einheit: deutsch „85 Mio. Euro“; englisch Währung voran und Größenordnung direkt an der Zahl („EUR 85m“, „EUR 3.5“, „85m GWh“) */
  const kurzE = (v, ein, B) => {
    const k = kurzT(v, B); if (!ein) return kurz(v, B);
    if (GS.inhalt !== 'en') return kurz(v, B) + ' ' + ein;
    const t = GS.einheitTeile(k.g ? ein + ' ' + k.g : ein);
    return t.praefix ? t.praefix + k.z + t.suffix : kurz(v, B) + ' ' + ein;
  };
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const mittel = (a) => (a.length ? sum(a) / a.length : 0);
  const varianz = (a) => { const m = mittel(a); return a.length > 1 ? sum(a.map((v) => (v - m) * (v - m))) / (a.length - 1) : 0; };
  /* Punkte auf Kanten und Bögen (gleiche Punktzahl für weiche Übergänge) */
  const kante = (p0, p1, m) => GS.range(m).map((i) => [GS.lerp(p0[0], p1[0], i / (m - 1)), GS.lerp(p0[1], p1[1], i / (m - 1))]);
  const bogen = (cx, cy, r, a0, a1, m) => GS.range(m).map((i) => { const a = (a0 + (a1 - a0) * i / (m - 1) - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const stapeln = (items, lo, hi) => {
    const a = items.slice().sort((p, q) => p.y - q.y);
    a.forEach((p, i) => { p.y = Math.max(p.y, i ? a[i - 1].y + (a[i - 1].h + p.h) / 2 : lo + p.h / 2); });
    for (let i = a.length - 1; i >= 0; i--) a[i].y = Math.min(a[i].y, i === a.length - 1 ? hi - a[i].h / 2 : a[i + 1].y - (a[i + 1].h + a[i].h) / 2);
    return items;
  };
  /* Polygon direkt setzen (ohne Bereinigung, damit die Punktzahl für den Übergang erhalten bleibt) */
  const polyRoh = (B, o) => { const e = B.poly(o); if (e) e.pts = o.pts.map((p) => [p[0], p[1]]); return e; };

  /* ================================================================ 190 Formwandel */
  const FW_N = 100, FW_M = 18;
  const FORMEN = [
    { k: 'balken', name: 'Balken', hilfe: 'Längen auf gemeinsamer Grundlinie: Werte lassen sich am genauesten vergleichen und ordnen.' },
    { k: 'waffel', name: 'Einheitsquadrate (Waffel)', hilfe: 'Jedes Quadrat steht für ein Prozent: Anteile lassen sich abzählen und sind leicht zu erklären.' },
    { k: 'ring', name: 'Ringsegmente (Ring)', hilfe: 'Der Teil vom Ganzen auf einen Blick. Winkel sind schwer zu vergleichen, kleine Unterschiede gehen verloren.' },
    { k: 'kreise', name: 'Kreise nach Fläche', hilfe: 'Zeigt Größenordnungen. Flächen werden unterschätzt, für genaue Vergleiche taugt die Form nicht.' }
  ];
  GS.modul({
    key: 'formwandel', gruppe: 'ablauf', name: 'Dieselben Werte in vier Formen (Formwandel)', symbol: 'sicht',
    kurz: 'Dieselben Anteile wandern Schritt für Schritt von Balken über Einheitsquadrate und Ringsegmente zu Kreisen nach Fläche. Jede Form sagt, wofür sie taugt; die gestaffelten Übergänge zeigen, dass es dieselben Werte bleiben.',
    daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'sortieren', typ: 'bool', label: 'Nach Größe sortieren', std: true }],
    plaene: [['std', 'Eine Form je Schritt'], ['alles', 'Alle vier Formen nebeneinander']],
    beispiel: {
      titel: 'Mehr als die Hälfte des Stroms im Rechenzentrum verbrauchen die Server selbst', untertitel: 'Stromverbrauch des Rechenzentrums 2025 nach Bereich, in GWh', quelle: 'Energiemonitoring, Beispieldaten',
      felder: { einheit: 'GWh' },
      daten: { spalten: [{ k: 'kategorie', label: 'Bereich', typ: 'text' }, { k: 'wert', label: 'Verbrauch', typ: 'zahl' }],
        zeilen: [['Server', 41.6], ['Kühlung', 19.2], ['Netz und Speicher', 9.6], ['Stromversorgung', 6.4], ['Beleuchtung', 3.2]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan === 'std';
      const roh = B.zeilen().filter((r) => !leer(r.kategorie)).map((r) => ({ r, name: String(r.kategorie), v: GS.num(r.wert) }));
      if (roh.some((x) => x.v < 0)) B.warnung('Negative Werte lassen sich nicht als Anteil zeigen und sind ausgelassen.');
      let K = roh.filter((x) => x.v > 0);
      if (K.length < 2) return B.warnung('Mindestens zwei Kategorien mit positivem Wert nötig.');
      if (B.fb('sortieren', true)) K.sort((a, b) => b.v - a.v);
      if (K.length > 7) { B.warnung('Höchstens sieben Kategorien, die übrigen sind zusammengefasst.'); const r = K.slice(6); K = K.slice(0, 6).concat([{ r: r[0].r, name: B.t('Übrige'), v: sum(r.map((x) => x.v)) }]); }
      const n = K.length, S = sum(K.map((k) => k.v)), vmax = Math.max(...K.map((k) => k.v)), dec = D.dec(B, K.map((k) => k.v));
      K.forEach((k, i) => { k.i = i; k.p = k.v / S; k.col = B.ser(i); k.tc = GS.textFarbe(k.col, T); k.pt = pz(k.p, k.p < 0.01 ? 1 : 0); k.vt = fz(k.v, dec, ein); });
      /* 100 Einheiten nach größtem Rest, jede Kategorie mindestens eine */
      const anz = K.map((k) => Math.floor(k.p * FW_N)); let rest = FW_N - sum(anz);
      K.map((k, i) => ({ i, r: k.p * FW_N - anz[i] })).sort((a, b) => b.r - a.r).forEach((x) => { if (rest > 0) { anz[x.i]++; rest--; } });
      K.forEach((k, i) => { if (!anz[i]) { anz[i] = 1; const j = anz.indexOf(Math.max(...anz)); anz[j]--; } });
      let s0 = 0; K.forEach((k, i) => { k.n = anz[i]; k.s = s0; s0 += k.n; });
      const tip = (k) => GS.tip(k.name, [k.vt, B.t('{p} der Summe von {s}', { p: k.pt, s: fz(S, dec, ein) })]);

      /* Formen: je 100 Polygone (obere Kante links nach rechts, untere zurück) und Beschriftungen */
      const geo = {
        balken(A) {
          const nameW = Math.min(A.w * 0.34, Math.max(...K.map((k) => GS.textW(k.name, lab, 400, T))) + 18), valW = Math.max(...K.map((k) => GS.textW(k.vt + ' (' + k.pt + ')', lab, 700, T))) + 16;
          const bx = A.x + nameW, bw = A.w - nameW - valW, rowH = Math.min(A.h / n, lab * 3.4), barH = rowH * 0.62, y0 = A.y + (A.h - rowH * n) / 2, P = [], L = [], Dk = [];
          K.forEach((k, i) => {
            const len = bw * k.v / vmax, uw = len / k.n, y = y0 + i * rowH + (rowH - barH) / 2;
            Dk.push({ t: 'rect', k, x: bx, y, w: len, h: barH }); GS.range(k.n).forEach((u) => { const x = bx + u * uw; P.push(kante([x, y], [x + uw, y], FW_M).concat(kante([x + uw, y + barH], [x, y + barH], FW_M))); });
            L.push({ id: 'n:' + i, x: bx - 12, y: y + barH / 2, anchor: 'end', vAnchor: 'middle', text: k.name, size: lab, color: 'text', kat: k.name });
            L.push({ id: 'v:' + i, x: bx + len + 10, y: y + barH / 2, vAnchor: 'middle', text: k.vt + ' (' + k.pt + ')', size: lab, weight: 700, color: k.tc, kat: k.name, bind: D.cellBind(k.r, B, 'wert') });
          });
          L.push({ id: 'gl', line: true, x1: bx, y1: y0, x2: bx, y2: y0 + rowH * n });
          return { P, L, Dk, anker: bx };
        },
        waffel(A) {
          const pctW = Math.max(...K.map((k) => GS.textW(k.pt, lab, 700, T))), labW = pctW + 12 + Math.max(...K.map((k) => GS.textW(k.name, lab, 400, T))), fussH = sm * 1.6;
          const cell = Math.min((A.h - fussH) / 10, (A.w - labW - 32) / 10), gw = cell * 10, gx = A.x + (A.w - gw - 32 - labW) / 2, gy = A.y + (A.h - fussH - gw) / 2, gap = Math.max(2, cell * 0.12), P = [], L = [];
          GS.range(FW_N).forEach((j) => { const r = Math.floor(j / 10), c = j % 10, x = gx + c * cell + gap / 2, y = gy + r * cell + gap / 2, w = cell - gap; P.push(kante([x, y], [x + w, y], FW_M).concat(kante([x + w, y + w], [x, y + w], FW_M))); });
          const lx = gx + gw + 32, items = K.map((k) => { const r0 = Math.floor(k.s / 10), r1 = Math.floor((k.s + k.n - 1) / 10); return { k, y: gy + ((r0 + r1) / 2 + 0.5) * cell, h: lab * 1.3 }; });
          stapeln(items, gy, gy + gw);
          items.forEach((it) => {
            const k = it.k;
            L.push({ id: 'p:' + k.i, x: lx + pctW, y: it.y, anchor: 'end', vAnchor: 'middle', text: k.pt, size: lab, weight: 700, color: k.tc, kat: k.name, bind: D.cellBind(k.r, B, 'wert') });
            L.push({ id: 'n:' + k.i, x: lx + pctW + 12, y: it.y, vAnchor: 'middle', text: k.name, size: lab, color: 'text', kat: k.name });
          });
          L.push({ id: 'fuss', x: gx, y: gy + gw + 10, text: B.t('Ein Quadrat steht für 1 % der Summe'), size: sm, color: 'muted' });
          return { P, L };
        },
        ring(A) {
          const labW = Math.max(...K.map((k) => GS.textW(k.name + ' ' + k.pt, lab, 400, T))) + 24, R = Math.max(60, Math.min(A.h / 2 - lab, (A.w - 2 * labW) / 2)), ri = R * 0.6, cx = A.x + A.w / 2, cy = A.y + A.h / 2, gapD = 1.4, P = [], L = [], Dk = [], seiten = { l: [], r: [] };
          let a = 0;
          K.forEach((k) => {
            const span = k.p * 360, a0 = a + gapD / 2, a1 = a + span - gapD / 2, du = (a1 - a0) / k.n; Dk.push({ t: 'path', k, segs: GS.P.sektor(cx, cy, R, ri, a0, a1) });
            GS.range(k.n).forEach((u) => P.push(bogen(cx, cy, R, a0 + u * du, a0 + (u + 1) * du, FW_M).concat(bogen(cx, cy, ri, a0 + (u + 1) * du, a0 + u * du, FW_M))));
            const am = (a + span / 2) * Math.PI / 180, rechts = Math.sin(am) >= -1e-6, y = cy - (R + lab * 0.7) * Math.cos(am);
            seiten[rechts ? 'r' : 'l'].push({ k, am, y, h: lab * 1.3, rechts });
            a += span;
          });
          ['l', 'r'].forEach((s) => { stapeln(seiten[s], A.y, A.y + A.h); seiten[s].forEach((it) => {
            const dy = GS.clamp((it.y - cy) / (R + lab), -1, 1), x = cx + (it.rechts ? 1 : -1) * (Math.sqrt(1 - dy * dy) * (R + 14) + 16), k = it.k;
            L.push({ id: 'n:' + k.i, x, y: it.y, anchor: it.rechts ? 'start' : 'end', vAnchor: 'middle', text: it.rechts ? k.pt + '  ' + k.name : k.name + '  ' + k.pt, size: lab, color: k.tc, weight: 700, kat: k.name, bind: D.cellBind(k.r, B, 'wert') });
          }); });
          if (2 * ri >= GS.textW(fz(S, dec, ein), txt, 700, T) + 24 && ri > txt * 1.6) L.push({ id: 'sum', x: cx, y: cy - lab * 0.15, anchor: 'middle', vAnchor: 'bottom', text: fz(S, dec, ein), size: txt, weight: 700, color: 'title' });
          if (2 * ri >= GS.textW(fz(S, dec, ein), txt, 700, T) + 24 && ri > txt * 1.6) L.push({ id: 'sumt', x: cx, y: cy + 4, anchor: 'middle', text: B.t('zusammen'), size: sm, color: 'muted' });
          return { P, L, Dk };
        },
        kreise(A) {
          let labH = lab * 1.3 + sm * 1.3 + 14, by = A.y + A.h - labH, gapX = 28, lw = K.map((k) => Math.max(GS.textW(k.name, sm, 400, T), GS.textW(k.pt, lab, 700, T)) + 8), sq = K.map((k) => Math.sqrt(k.v / vmax));
          const breite = (Rm) => sum(K.map((k, i) => Math.max(2 * Rm * sq[i], lw[i]))) + gapX * (n - 1);
          let lo = 4, hi = Math.max(8, (by - A.y - 8) / 2); for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (breite(m) <= A.w) lo = m; else hi = m; }
          const Rm = lo, P = [], L = [], Dk = []; let x = A.x + (A.w - breite(Rm)) / 2;
          by = Math.min(by, A.y + (A.h - 2 * Rm - 6 - labH) / 2 + 2 * Rm + 6);
          K.forEach((k, i) => {
            const r = Rm * sq[i], slot = Math.max(2 * r, lw[i]), cx = x + slot / 2, cy = by - r - 6, du = 360 / k.n; Dk.push({ t: 'circle', k, cx, cy, r });
            GS.range(k.n).forEach((u) => P.push(bogen(cx, cy, r, u * du, (u + 1) * du, FW_M).concat(GS.range(FW_M).map(() => [cx, cy]))));
            L.push({ id: 'p:' + i, x: cx, y: by + 4, anchor: 'middle', text: k.pt, size: lab, weight: 700, color: k.tc, kat: k.name, bind: D.cellBind(k.r, B, 'wert') });
            L.push({ id: 'n:' + i, x: cx, y: by + 6 + lab * 1.3, anchor: 'middle', text: k.name, size: sm, color: 'text', kat: k.name });
            x += slot + gapX;
          });
          return { P, L, Dk };
        }
      };
      /* Kernsatz aus den Werten */
      const KS = K.slice().sort((a, b) => b.v - a.v), k1 = KS[0], k2 = KS[1], vh = k1.v / k2.v, top2 = (k1.v + k2.v) / S;
      const satz = (vh >= 1.15 ? B.t('der Summe entfallen auf {a}, {f}-mal so viel wie auf {b}.', { a: kleinEn(k1.name), f: GS.fmt(vh, 1), b: kleinEn(k2.name) }) : vh > 1.005 ? B.t('der Summe entfallen auf {a}, etwas mehr als auf {b}.', { a: kleinEn(k1.name), b: kleinEn(k2.name) }) : B.t('der Summe entfallen auf {a}, genauso viel wie auf {b}.', { a: kleinEn(k1.name), b: kleinEn(k2.name) }))
        + (n > 2 ? ' ' + B.t('Die zwei größten Posten zusammen: {p}.', { p: pz(top2, 0) }) : '');
      const zeichneL = (Ls, pre, base) => Ls.forEach((l, j) => {
        const o = Object.assign({}, base, { ord: (base.ord || 0) + 1, dl: (base.dl || 0) + 0.02 * j });
        if (l.line) B.line(Object.assign(o, { id: pre + l.id, x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, stroke: 'achse', sw: 2, role: 'achse', ef: 'einblenden' }));
        else B.text(Object.assign(o, l, { id: pre + l.id, ef: 'einblenden', maxLines: 1, tip: l.kat ? tip(K.find((k) => k.name === l.kat)) : undefined }));
      });
      /* Deckflächen: ruhige Endform ohne Nahtlinien zwischen den Einheiten */
      const decken = (Dk, pre, base) => (Dk || []).forEach((d, j) => { const o = Object.assign({ id: pre + j, fill: d.k.col, kat: d.k.name, grp: 'k' + d.k.i, tip: tip(d.k), bind: D.cellBind(d.k.r, B, 'wert'), ef: 'einblenden' }, base);
        if (d.t === 'rect') B.rect(Object.assign(o, { x: d.x, y: d.y, w: d.w, h: d.h })); else if (d.t === 'circle') B.circle(Object.assign(o, { cx: d.cx, cy: d.cy, r: d.r })); else B.path(Object.assign(o, { segs: d.segs })); });
      const einheiten = (P, pre, base, zvs) => K.forEach((k) => GS.range(k.n).forEach((u) => {
        const j = k.s + u, z = zvs ? zvs(j) : null;
        polyRoh(B, Object.assign({ id: pre + j, pts: P[j], fill: k.col, stroke: k.col, sw: 1.5, kat: k.name, grp: 'k' + k.i, tip: tip(k), bind: D.cellBind(k.r, B, 'wert'), zv: z || undefined, zvdl: z ? 0.5 * j / FW_N : undefined }, base));
      }));
      if (plan) {
        const rw = Math.min(520, box.w * 0.29), A = { x: box.x, y: box.y + 6, w: box.w - rw - 64, h: box.h - 12 }, G = FORMEN.map((f) => geo[f.k](A)), rx = box.x + box.w - rw;
        FORMEN.forEach((f, i) => B.schritt(i + 1, B.t(f.name)));
        einheiten(G[0].P, 'u:', { st: 1, ord: 0, ef: 'wachsen', ori: 'links', ankerX: G[0].anker }, (j) => ({ 2: { pts: G[1].P[j], sw: 0.5 }, 3: { pts: G[2].P[j], sw: 1.2 }, 4: { pts: G[3].P[j], sw: 2 } }));
        G.forEach((Gf, i) => decken(Gf.Dk, 'd' + i + ':', { st: i + 1, aus: i < 3 ? i + 2 : undefined, ord: 1, dl: i ? 1.1 : 0.8 }));
        G.forEach((Gf, i) => zeichneL(Gf.L, 'l' + i + ':', { st: i + 1, aus: i < 3 ? i + 2 : undefined, ord: 2, dl: i ? 0.75 : 0.35 }));
        /* rechte Spalte: Kernsatz, dann die Lesehilfe der aktuellen Form */
        B.line({ id: 'trenn', x1: rx - 32, y1: box.y, x2: rx - 32, y2: box.y + box.h, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' });
        const big = B.fs(GS.FS.zahl), t1 = B.text({ id: 'aus:z', x: rx, y: box.y, text: k1.pt, size: big, weight: 700, color: 'title', st: 1, ord: 3, dl: 0.5, ef: 'zaehlen', zahl: { wert: Math.round(k1.p * 100), dec: 0, suffix: GS.einheitSuffix('%') }, dim: false, maxLines: 1 });
        const t2 = B.text({ id: 'aus:t', x: rx, y: t1.y + t1.h + 4, w: rw, text: satz, size: lab, color: 'text', st: 1, ord: 3, dl: 0.6, ef: 'einblenden', dim: false, maxLines: 5 });
        const fy = Math.max(t2.y + t2.h + 40, box.y + box.h * 0.48);
        B.line({ id: 'trenn2', x1: rx, y1: fy - 20, x2: rx + rw, y2: fy - 20, stroke: 'line', sw: 1, st: 1, dim: false, role: 'raster', ef: 'einblenden' });
        FORMEN.forEach((f, i) => {
          const base = { st: i + 1, aus: i < 3 ? i + 2 : undefined, dim: false, ef: 'einblenden', dl: i ? 0.7 : 0.4 };
          const a = B.text(Object.assign({ id: 'fn:' + i, x: rx, y: fy, text: B.t('Form {n} von 4', { n: i + 1 }), size: sm, color: 'muted', ord: 4 }, base));
          const b = B.text(Object.assign({ id: 'ft:' + i, x: rx, y: a.y + a.h + 4, w: rw, text: B.t(f.name), size: txt, weight: 700, color: 'title', ord: 5, maxLines: 1 }, base));
          B.text(Object.assign({ id: 'fh:' + i, x: rx, y: b.y + b.h + 8, w: rw, text: B.t(f.hilfe), size: lab, color: 'text', ord: 6, maxLines: 5 }, base));
        });
      } else {
        const kz = B.text({ id: 'aus:t', x: box.x, y: box.y, w: box.w, text: k1.pt + ' ' + satz, size: lab, weight: 700, color: 'title', st: 0, dim: false, maxLines: 1 });
        const y0 = kz.y + kz.h + 22, gx = 64, gy = 30, pw = (box.w - gx) / 2, ph = (box.y + box.h - y0 - gy) / 2;
        FORMEN.forEach((f, i) => {
          const px = box.x + (i % 2) * (pw + gx), py = y0 + Math.floor(i / 2) * (ph + gy);
          const h1 = B.text({ id: 'ft:' + i, x: px, y: py, text: B.t(f.name), size: lab, weight: 700, color: 'title', st: 0, dim: false, maxLines: 1 });
          const h2 = B.text({ id: 'fh:' + i, x: px, y: h1.y + h1.h + 2, w: pw, text: B.t(f.hilfe), size: sm, color: 'muted', st: 0, dim: false, maxLines: 2 });
          const A = { x: px, y: h2.y + h2.h + 12, w: pw, h: py + ph - (h2.y + h2.h + 12) }, Gf = geo[f.k](A);
          einheiten(Gf.P, 'u' + i + ':', { st: 0, ord: 0, ef: 'einblenden', sw: [1.5, 0.5, 1.2, 2][i] }, null);
          decken(Gf.Dk, 'd' + i + ':', { st: 0, ord: 0 });
          zeichneL(Gf.L, 'l' + i + ':', { st: 0, ord: 1 });
        });
      }
    }
  });

  /* ================================================================ 191 Größenordnungen (Zehnerpotenzen) */
  GS.modul({
    key: 'massstab', gruppe: 'ablauf', name: 'Größenordnungen im Vergleich (Zehnerpotenzen)', symbol: 'tiefe',
    kurz: 'Sehr unterschiedliche Größen gleicher Einheit als Quadrate, deren Fläche dem Wert entspricht, ineinander verankert. Schritt für Schritt zoomt die Ansicht eine Ebene heraus, der Faktor zur vorigen Ebene steht daneben; rechts die Leiter der Zehnerpotenzen.',
    daten: { spalten: [{ k: 'name', label: 'Bezeichnung', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit],
    plaene: [['std', 'Eine Ebene je Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwischen einer Tasse Kaffee und dem Bundeshaushalt liegen elf Zehnerpotenzen', untertitel: 'Ausgewählte Beträge in Euro, Fläche der Quadrate entspricht dem Betrag', quelle: 'Gerundete Richtwerte, Beispieldaten',
      felder: { einheit: 'Euro' },
      daten: { spalten: [{ k: 'name', label: 'Bezeichnung', typ: 'text' }, { k: 'wert', label: 'Betrag', typ: 'zahl' }],
        zeilen: [['Tasse Kaffee', 3.5], ['Monatsmiete', 1250], ['Jahresgehalt', 52000], ['Einfamilienhaus', 640000], ['Autobahnbrücke', 85000000], ['Bundeshaushalt', 503000000000]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', kz = (v) => kurz(v, B);
      if (B.zeilen().some((r) => !leer(r.name) && GS.num(r.wert) <= 0)) B.warnung('Größen ohne positiven Wert sind ausgelassen (Flächen brauchen Werte über null).');
      let K = B.zeilen().filter((r) => !leer(r.name) && GS.num(r.wert) > 0).map((r) => ({ r, name: String(r.name), v: GS.num(r.wert) })).sort((a, b) => a.v - b.v);
      if (K.length < 2) return B.warnung('Mindestens zwei positive Größen nötig.');
      if (K.length > 8) { B.warnung('Höchstens acht Größen, die größten acht werden gezeigt.'); K = K.slice(-8); }
      const n = K.length, last = n - 1, lv = (j) => (plan ? j : last), stv = (j) => (plan ? j + 1 : 0);
      K.forEach((k, i) => { k.i = i; k.vt = kurzE(k.v, ein, B); k.f = i ? k.v / K[i - 1].v : null; });
      const L = Math.min(box.h - 4, box.w * 0.44), x0 = box.x, yb = box.y + box.h, rx = x0 + L + 90, rw = box.x + box.w - rx;
      const side = (i, j) => L * Math.sqrt(K[i].v / K[j].v);
      const fill = (i) => stufe(T.seq, n > 1 ? 0.88 - 0.72 * i / (n - 1) : 0.5);
      if (plan) K.forEach((k, j) => B.schritt(j + 1, j ? B.t('{n}, {f}-mal so viel', { n: k.name, f: kz(k.f) }) : k.name));
      const tipK = (k) => GS.tip(k.name, [k.vt].concat(k.f ? [B.t('{f}-mal so viel wie {b}', { f: kz(k.f), b: K[k.i - 1].name })] : []).concat(k.i < last ? [B.t('1 / {f} von {b}', { f: kz(K[last].v / k.v), b: K[last].name })] : []));
      /* Quadrate: die größten zuerst, damit die kleinen darüber liegen */
      for (let i = last; i >= 0; i--) {
        const k = K[i], s0 = side(i, lv(i)), zv = {};
        if (plan) for (let j = i + 1; j <= last; j++) { const s = side(i, j); zv[j + 1] = { x: x0, y: yb - s, w: s, h: s }; }
        B.rect({ id: 'q:' + i, x: x0, y: yb - s0, w: s0, h: s0, fill: fill(i), stroke: T.c.bg, sw: 2, st: stv(i), ord: 0, dl: plan && i ? 0.3 : 0, ef: 'einblenden', zv: plan && i < last ? zv : undefined, kat: k.name, tip: tipK(k), bind: D.cellBind(k.r, B, 'wert') });
      }
      /* Beschriftung je Quadrat, solange sie hineinpasst */
      K.forEach((k, i) => {
        const nw = GS.textW(k.name, lab, 700, T), vw = GS.textW(k.vt, sm, 400, T), tw = Math.max(nw, vw), th = lab * 1.25 + sm * 1.25;
        const pos = (j) => {
          const s = side(i, j), si = i ? side(i - 1, j) : 0, yTop = yb - s + 12;
          if (s < tw + 28 || s < th + 24) return null;
          if (yTop + th + 12 <= yb - si) return { x: x0 + 14, y: yTop };
          if (s - si >= tw + 28) return { x: x0 + si + 14, y: yTop };
          return null;
        };
        const p0 = pos(lv(i)); if (!p0) return;
        let aus, zvN = {}, zvV = {};
        if (plan) for (let j = i + 1; j <= last; j++) { const p = pos(j); if (!p) { aus = j + 1; break; } zvN[j + 1] = { x: p.x, y: p.y }; zvV[j + 1] = { x: p.x, y: p.y + lab * 1.25 }; }
        const c = GS.auf(fill(i), T), base = { st: stv(i), ord: 1, dl: plan ? 0.6 : 0, ef: 'einblenden', aus, kat: k.name, tip: tipK(k) };
        B.text(Object.assign({ id: 'qn:' + i, x: p0.x, y: p0.y, text: k.name, size: lab, weight: 700, color: c, zv: plan && Object.keys(zvN).length ? zvN : undefined, maxLines: 1, bind: D.cellBind(k.r, B, 'name') }, base));
        B.text(Object.assign({ id: 'qv:' + i, x: p0.x, y: p0.y + lab * 1.25, text: k.vt, size: sm, color: c, zv: plan && Object.keys(zvV).length ? zvV : undefined, maxLines: 1, bind: D.cellBind(k.r, B, 'wert') }, base));
      });
      /* Faktor zur vorigen Ebene an der Ecke des inneren Quadrats */
      K.forEach((k, j) => {
        if (!j || (!plan && j !== last)) return;
        const si = side(j - 1, j), klein = si < 40, t = '× ' + kz(k.f), t2 = klein ? B.t('gegenüber {b} in der Ecke', { b: K[j - 1].name }) : B.t('gegenüber {b}', { b: K[j - 1].name }), c = GS.auf(fill(j), T);
        const tw = Math.max(GS.textW(t, lab, 700, T), GS.textW(t2, sm, 400, T)), th = lab * 1.25 + sm * 1.25, inLabel = yb - L + 12 + th + 8, rr = Math.max(16, si * 0.72), base = { st: stv(j), aus: plan && j < last ? j + 2 : undefined, ord: 2, dl: plan ? 0.8 : 0, ef: 'einblenden', dim: false, tip: GS.tip(B.t('{n} im Vergleich', { n: K[j].name }), [B.t('{f}-mal so viel wie {b}', { f: kz(k.f), b: K[j - 1].name })]) };
        let x = x0 + (klein ? si / 2 + rr : si) + 14, y = yb - (klein ? si / 2 + rr : si) - th - 4;
        if (y < inLabel) y = Math.max(inLabel, yb - si + 6);
        if (x + tw > x0 + L - 8) x = x0 + L - 8 - tw;
        if (klein) B.circle(Object.assign({ id: 'fr:' + j, cx: x0 + si / 2, cy: yb - si / 2, r: rr, fill: null, stroke: 'accent', sw: 3 }, base));
        B.text(Object.assign({ id: 'fk:' + j, x, y, text: t, size: lab, weight: 700, color: c, maxLines: 1 }, base));
        B.text(Object.assign({ id: 'fk2:' + j, x, y: y + lab * 1.25, text: t2, size: sm, color: c, maxLines: 1 }, base));
      });
      /* rechte Spalte: Kernsatz und Leiter der Zehnerpotenzen */
      const dek = Math.log10(K[last].v / K[0].v), big = B.fs(GS.FS.zahl), stK = plan ? n : 0;
      const zt = B.text({ id: 'aus:z', x: rx, y: box.y, text: GS.fmt(dek, dek < 3 ? 1 : 0), size: big, weight: 700, color: 'title', st: stK, ord: 4, ef: 'zaehlen', zahl: { wert: dek, dec: dek < 3 ? 1 : 0 }, dim: false, maxLines: 1 });
      const st1 = B.text({ id: 'aus:t', x: rx + zt.w + 16, y: box.y + 4, w: rw - zt.w - 16, text: B.t('Zehnerpotenzen liegen zwischen {a} und {b}.', { a: K[0].name, b: K[last].name }), size: lab, color: 'text', st: stK, ord: 5, ef: 'einblenden', dim: false, maxLines: 3 });
      const st2 = B.text({ id: 'aus:f', x: rx, y: Math.max(zt.y + zt.h, st1.y + st1.h) + 6, w: rw, text: B.t('Faktor {f}, im Mittel {m}-mal je Ebene', { f: kz(K[last].v / K[0].v), m: GS.fmt(Math.pow(K[last].v / K[0].v, 1 / last), 0) }), size: sm, color: 'muted', st: stK, ord: 6, ef: 'einblenden', dim: false, maxLines: 2 });
      const d0 = Math.floor(Math.log10(K[0].v)), d1 = Math.ceil(Math.log10(K[last].v)), ly0 = st2.y + st2.h + 36, ly1 = yb - sm, nd = Math.max(1, d1 - d0);
      const ly = (v) => ly1 - (Math.log10(v) - d0) / nd * (ly1 - ly0), tickW = Math.max(...GS.range(nd + 1).map((i) => GS.textW(kz(Math.pow(10, d0 + i)), sm, 400, T))), ax = rx + tickW + 16, jede = Math.max(1, Math.ceil(sm * 1.4 / ((ly1 - ly0) / nd)));
      B.line({ id: 'lei', x1: ax, y1: ly0, x2: ax, y2: ly1, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
      GS.range(nd + 1).forEach((i) => { if (i % jede && i !== nd) return; const y = ly(Math.pow(10, d0 + i));
        B.line({ id: 'lt:' + i, x1: ax - 6, y1: y, x2: ax, y2: y, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
        B.text({ id: 'ltt:' + i, x: ax - 12, y, anchor: 'end', vAnchor: 'middle', text: kz(Math.pow(10, d0 + i)), size: sm, color: 'muted', st: 0, dim: false, role: 'achse', ef: 'einblenden' }); });
      const spanZ = {}; if (plan) K.forEach((k, j) => { if (j) spanZ[j + 1] = { y1: ly(k.v) }; });
      B.line({ id: 'span', x1: ax, y1: ly(K[lv(0)].v), x2: ax, y2: ly(K[0].v), stroke: 'primary', sw: 6, st: plan ? 1 : 0, ord: 1, ef: 'einblenden', zv: plan ? spanZ : undefined, dim: false });
      const lp = K.map((k) => ({ k, y: ly(k.v), h: sm * 1.3 })); stapeln(lp, ly0 - sm, ly1 + sm * 0.6);
      lp.forEach((p) => { const k = p.k, base = { st: stv(k.i), ord: 3, dl: plan ? 0.5 : 0, kat: k.name, tip: tipK(k) }, nw = GS.textW(k.name, sm, 700, T);
        B.circle(Object.assign({ id: 'lp:' + k.i, cx: ax, cy: ly(k.v), r: 8, fill: fill(k.i), stroke: 'text', sw: 2, ef: 'wachsen', wvon: 0 }, base));
        B.text(Object.assign({ id: 'lpn:' + k.i, x: ax + 22, y: p.y, vAnchor: 'middle', text: k.name, size: sm, weight: 700, color: 'text', ef: 'einblenden', maxLines: 1 }, base));
        B.text(Object.assign({ id: 'lpv:' + k.i, x: ax + 22 + nw + 12, y: p.y, vAnchor: 'middle', w: rx + rw - ax - 34 - nw, text: k.vt + (k.f ? ', ' + B.t('{f}-mal so viel wie {b}', { f: kz(k.f), b: K[k.i - 1].name }) : ''), size: sm, color: 'muted', ef: 'einblenden', maxLines: 1, bind: D.cellBind(k.r, B, 'wert') }, base)); });
    }
  });

  /* ================================================================ 192 Zerlegung einer Zeitreihe */
  const zerlegeBeispiel = (() => {
    const rnd = GS.rng(4711), mon = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], sai = [9.5, 6, 2.5, -1, -4, -6.5, -8, -6, -2.5, 0.5, 4, 6.5];
    return GS.range(48).map((i) => [mon[i % 12] + ' ' + (22 + Math.floor(i / 12)), Math.round((38 + 0.3 * i + sai[i % 12] + (rnd() - 0.5) * 3.4) * 10) / 10]);
  })();
  GS.modul({
    key: 'zerlegung', gruppe: 'zahlen', name: 'Zeitreihe in Trend, Saison und Rest zerlegen', symbol: 'kennzahl',
    kurz: 'Klassische Zerlegung einer Zeitreihe: Trend als zentrierter gleitender Durchschnitt über eine Saisonlänge, Saison als Mittel je Phase, Rest als das, was übrig bleibt. Die Reihe teilt sich in drei Spuren mit gemeinsamer Zeitachse; Trend- und Saisonstärke werden als Anteil der Varianz berechnet.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }] },
    felder: [{ k: 'saison', typ: 'zahl', label: 'Saisonlänge (Werte je Zyklus)', std: 12, hilfe: '12 bei Monaten, 4 bei Quartalen, 7 bei Tagen' }, F.einheit, F.dec, { k: 'massstab', typ: 'bool', label: 'Maßstabsbalken zeigen', std: true }],
    plaene: [['std', 'Reihe, Trend, Saison, Rest, Stärke'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Nachfrage im Kundenservice wächst stetig, der Winter bringt jedes Jahr die Spitze', untertitel: 'Anrufe im Kundenservice je Monat, in Tausend, Januar 2022 bis Dezember 2025', quelle: 'Telefonanlage, Beispieldaten',
      felder: { saison: 12, einheit: 'Tsd.' },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'wert', label: 'Anrufe in Tsd.', typ: 'zahl' }], zeilen: zerlegeBeispiel }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      let rows = B.zeilen().filter((r) => !D.fehlt(r.wert) || !leer(r.x));
      const ia = rows.findIndex((r) => !D.fehlt(r.wert)), ie = rows.length - 1 - rows.slice().reverse().findIndex((r) => !D.fehlt(r.wert));
      rows = ia < 0 ? [] : rows.slice(ia, ie + 1);
      const n = rows.length, Lz = Math.max(2, Math.round(B.fn('saison', 12))), luecken = rows.filter((r) => D.fehlt(r.wert)).length;
      if (n < 2 * Lz + 1) return B.warnung('Für die Zerlegung sind mindestens zwei volle Zyklen nötig ({n} Werte bei Saisonlänge {l}).', { n: 2 * Lz + 1, l: Lz });
      /* unter drei Zyklen gibt es je Phase nur ein oder zwei Werte ohne Trend: Auch reiner Zufall sieht dann nach Saison aus */
      const kurzR = n < 3 * Lz; if (kurzR) B.warnung('Die Reihe umfasst weniger als drei volle Zyklen ({n} Werte bei Saisonlänge {l}): Saison und Rest lassen sich kaum trennen.', { n, l: Lz });
      if (luecken > n / 4) return B.warnung('Zu viele fehlende Werte ({a} von {n}) für eine Zerlegung.', { a: luecken, n });
      const xs = rows.map((r) => String(r.x == null ? '' : r.x)), y = rows.map((r) => GS.zahlLesen(r.wert));
      /* fehlende Werte linear überbrücken, damit die Phasen ihren Platz behalten */
      if (luecken) { if (luecken > 1) B.warnung('{n} fehlende Werte sind linear ergänzt.', { n: luecken }); else B.warnung('{n} fehlender Wert ist linear ergänzt.', { n: luecken }); y.forEach((v, i) => { if (v != null) return; let a = i - 1, b = i + 1; while (y[b] == null) b++; y[i] = y[a] + (y[b] - y[a]) / (b - a); }); }
      const dec = D.dec(B, y), dd = Math.max(1, dec);
      /* Trend: zentrierter gleitender Durchschnitt (bei gerader Länge 2 × L) */
      const h = Math.floor(Lz / 2), tr = y.map((v, i) => {
        if (i < h || i > n - 1 - h) return null;
        if (Lz % 2) return mittel(y.slice(i - h, i + h + 1));
        let s = (y[i - h] + y[i + h]) / 2; for (let j = i - h + 1; j <= i + h - 1; j++) s += y[j]; return s / Lz;
      });
      const def = GS.range(n).filter((i) => tr[i] != null), i0 = def[0], i1 = def[def.length - 1];
      const ph = GS.range(Lz).map((p) => mittel(def.filter((i) => i % Lz === p).map((i) => y[i] - tr[i]))), pm = mittel(ph), sa = ph.map((v) => v - pm), S = y.map((v, i) => sa[i % Lz]);
      const R = y.map((v, i) => (tr[i] == null ? null : v - tr[i] - S[i]));
      const vR = varianz(def.map((i) => R[i])), staerke = (v) => (v > 1e-12 ? Math.max(0, 1 - vR / v) : 0), fT = staerke(varianz(def.map((i) => tr[i] + R[i]))), fS = staerke(varianz(def.map((i) => S[i] + R[i])));
      const tAnf = tr[i0], tEnd = tr[i1], relOk = tAnf > 0 && tEnd >= 0, tVer = relOk ? (tEnd - tAnf) / tAnf : 0, tDiff = tEnd - tAnf, pHoch = sa.indexOf(Math.max(...sa)), pTief = sa.indexOf(Math.min(...sa)), sdR = Math.sqrt(vR);
      /* Monatskürzel deutsch und englisch, Ausgabe über das Wörterbuch in der Inhaltssprache */
      const MON = { jan: 'Januar', feb: 'Februar', mär: 'März', mrz: 'März', mar: 'März', apr: 'April', mai: 'Mai', may: 'Mai', jun: 'Juni', jul: 'Juli', aug: 'August', sep: 'September', sept: 'September', okt: 'Oktober', oct: 'Oktober', nov: 'November', dez: 'Dezember', dec: 'Dezember' };
      const phName = (p) => { const i = GS.range(n).find((q) => q % Lz === p); const t = xs[i] || '', o = t.replace(/\s*['’]?\d{2,4}\s*$/, '').trim() || t; const m = MON[o.toLowerCase().replace(/\.$/, '')]; return m ? B.t(m) : o; };
      /* Spuren */
      const kernH = lab * 1.3 * 2 + 18, axH = sm * 1.7, rw = Math.min(340, box.w * 0.2), tickW = 86, x0 = box.x + tickW, x1 = box.x + box.w - rw - 28, top = box.y + kernH, bot = box.y + box.h - axH, xp = (i) => x0 + i * (x1 - x0) / (n - 1);
      const gapL = 18, kopf = sm * 1.35, laneH = (bot - top - 3 * gapL) / 4;
      const spur = (k) => { const a = top + k * (laneH + gapL); return { kopf: a, y0: a + kopf + 4, y1: a + laneH }; };
      const scale = (vals, Z, mitNull) => { let lo = Math.min(...vals), hi = Math.max(...vals); if (mitNull) { const m = Math.max(Math.abs(lo), Math.abs(hi)) || 1; lo = -m; hi = m; } if (hi - lo < 1e-9) { hi += 1; lo -= 1; } const p = (hi - lo) * 0.08; return { lo: lo - p, hi: hi + p, f: GS.lin(lo - p, hi + p, Z.y1, Z.y0) }; };
      const KOMP = [
        { k: 'org', name: B.t('Reihe'), lang: B.t('Gemessene Reihe'), idx: GS.range(n), v: y, col: T.c.text, mitNull: false },
        { k: 'tr', name: B.t('Trend'), lang: B.t('Trend (gleitender Durchschnitt über {n} Werte)', { n: Lz }), idx: def, v: tr, col: T.c.primary, mitNull: false },
        { k: 'sa', name: B.t('Saison'), lang: B.t('Saison (Mittel je Phase)'), idx: GS.range(n), v: S, col: B.ser(1), mitNull: true },
        { k: 're', name: B.t('Rest'), lang: B.t('Rest (Reihe minus Trend und Saison)'), idx: def, v: R, col: T.c.muted, mitNull: true }
      ];
      KOMP.forEach((c, k) => { c.Z = spur(k); c.sc = scale(c.idx.map((i) => c.v[i]), c.Z, c.mitNull); c.pts = c.idx.map((i) => [xp(i), c.sc.f(c.v[i])]); c.st = plan ? k + 1 : 0; });
      const voll = { y0: top + kopf + 4, y1: bot }, scV = scale(y, voll, false), ptsVoll = y.map((v, i) => [xp(i), scV.f(v)]);
      const ptsOrgSpur = KOMP[0].pts, auswahl = (P, idx) => idx.map((i) => P[i]);
      if (plan) [B.t('Gemessene Reihe'), B.t('Trend'), B.t('Saison'), B.t('Rest'), B.t('Stärke von Trend und Saison')].forEach((t, i) => B.schritt(i + 1, t));
      /* Zeitachse und Zyklusgrenzen */
      const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((x1 - x0) / (Math.max(...xs.map((x) => GS.textW(x, sm, 400, T))) + 28)))));
      const tick = Lz * Math.max(1, Math.round(every / Lz)) || every;
      GS.range(n).forEach((i) => { if (i % tick) return;
        B.line({ id: 'zg:' + i, x1: xp(i), y1: top, x2: xp(i), y2: bot, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
        B.text({ id: 'xl:' + i, x: xp(i), y: bot + 8, anchor: i === 0 ? 'start' : 'middle', text: xs[i], size: sm, color: 'muted', st: 0, dim: false, role: 'achse', ef: 'einblenden' }); });
      B.line({ id: 'basis', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
      /* Achsenwerte je Spur (und für die volle Fläche im ersten Schritt) */
      const achse = (pre, sc, Z, base) => { const t = GS.ticks(sc.lo, sc.hi, Z.y1 - Z.y0 > 160 ? 4 : 3).filter((v) => sc.f(v) >= Z.y0 - 1 && sc.f(v) <= Z.y1 + 1).filter((v, j, a) => a.length <= 3 || Math.abs(v / ((a[1] - a[0]) * 2) - Math.round(v / ((a[1] - a[0]) * 2))) < 1e-6), dT = GS.decFor(t);
        t.forEach((v, j) => { B.text(Object.assign({ id: pre + 't:' + j, x: x0 - 12, y: sc.f(v), anchor: 'end', vAnchor: 'middle', text: GS.fmt(v, dT), size: sm, color: 'muted', role: 'achse', ef: 'einblenden', dim: false }, base));
          B.line(Object.assign({ id: pre + 'g:' + j, x1: x0, y1: sc.f(v), x2: x1, y2: sc.f(v), stroke: Math.abs(v) < 1e-9 ? 'lineStrong' : 'line', sw: 1, role: 'raster', ef: 'einblenden', dim: false }, base)); }); };
      if (plan) achse('av:', scV, voll, { st: 1, aus: 2 });
      KOMP.forEach((c, k) => {
        achse('a' + k + ':', c.sc, c.Z, { st: plan ? Math.max(2, c.st) : 0, ord: 0, dl: plan && k ? 0.6 : 0 });
        B.text({ id: 'sn:' + k, x: x0, y: c.Z.kopf, w: x1 - x0, text: c.lang, size: sm, weight: 700, color: GS.textFarbe(c.col, T), st: plan ? Math.max(2, c.st) : 0, ord: 1, dl: plan ? 0.7 : 0, ef: 'einblenden', dim: false, maxLines: 1 });
      });
      if (plan) B.text({ id: 'sn:voll', x: x0, y: KOMP[0].Z.kopf, w: x1 - x0, text: ein ? B.t('Gemessene Reihe in {e}', { e: ein }) : B.t('Gemessene Reihe'), size: sm, weight: 700, color: 'text', st: 1, aus: 2, dim: false, ef: 'einblenden', maxLines: 1 });
      /* Linien: die Reihe zeichnet sich, rückt nach oben, Kopien wandern in die Spuren */
      const tipI = (i) => GS.tip(xs[i], [fz(y[i], dec, ein)].concat(tr[i] != null ? [B.t('Trend {v}', { v: GS.fmt(tr[i], dd) }), B.t('Saison {v}', { v: GS.fmtS(S[i], dd) }), B.t('Rest {v}', { v: GS.fmtS(R[i], dd) })] : [B.t('Saison {v}', { v: GS.fmtS(S[i], dd) }), B.t('Trend am Rand nicht definiert')]));
      B.poly({ id: 'k:org', pts: plan ? ptsVoll : ptsOrgSpur, stroke: T.c.text, sw: 3, st: plan ? 1 : 0, ord: 2, ef: 'zeichnen', zv: plan ? { 2: { pts: ptsOrgSpur, sw: 2.5 } } : undefined, tip: GS.tip(B.t('Gemessene Reihe'), [B.t('{n} Werte', { n })]) });
      KOMP.slice(1).forEach((c, k) => {
        const von = c.k === 'tr' ? auswahl(ptsVoll, c.idx) : auswahl(ptsOrgSpur, c.idx);
        B.poly({ id: 'k:' + c.k, pts: plan ? von : c.pts, stroke: plan ? T.c.text : c.col, sw: plan ? (c.k === 'tr' ? 3 : 2.5) : 3, st: c.st, ord: 2, ef: plan ? 'sofort' : 'zeichnen', zv: plan ? { [c.st]: { pts: c.pts, stroke: c.col, sw: 3 } } : undefined, zvdl: plan ? 0.1 : undefined, tip: GS.tip(c.name, []) });
        void k;
      });
      /* Treffer je Zeitpunkt mit Bearbeitung der Zelle */
      GS.range(n).forEach((i) => { const w = (x1 - x0) / (n - 1); B.rect({ id: 'hit:' + i, x: xp(i) - w / 2, y: top, w, h: bot - top, hit: true, st: 0, tip: tipI(i), bind: D.cellBind(rows[i], B, 'wert') }); });
      /* rechte Spalte: Kennzahlen je Spur und Maßstabsbalken */
      const rx = x1 + 28 + 16, stE = plan ? 5 : 0, amt = (() => { const r = (KOMP[3].sc.hi - KOMP[3].sc.lo) * 0.5, p = Math.pow(10, Math.floor(Math.log10(r || 1))); return [1, 2, 5, 10].map((m) => m * p).filter((v) => v <= r).pop() || p; })();
      const info = [
        null,
        [B.t('Trendstärke {p}', { p: pz(fT, 0) }), B.t('Von {a} auf {b} ({d})', { a: GS.fmt(tAnf, dd), b: fz(tEnd, dd, ein), d: relOk ? pzS(tVer, 0) : fzS(tDiff, dd, '') })],
        [kurzR ? B.t('Saisonstärke {p}, unsicher', { p: pz(fS, 0) }) : B.t('Saisonstärke {p}', { p: pz(fS, 0) }), B.t('Hoch {a} {va}, tief {b} {vb}', { a: phName(pHoch), va: GS.fmtS(sa[pHoch], dd), b: phName(pTief), vb: GS.fmtS(sa[pTief], dd) })],
        [B.t('Streuung ±{v}', { v: fz(sdR, dd, ein) }), B.t('Standardabweichung des Rests')]
      ];
      KOMP.forEach((c, k) => {
        const Z = c.Z, mitM = B.fb('massstab', true), bh = Math.abs(c.sc.f(0) - c.sc.f(amt)), base = { st: k === 0 ? (plan ? 2 : 0) : stE, dim: false, ef: 'einblenden', ord: 3 + k };
        if (mitM && bh <= Z.y1 - Z.y0) B.rect(Object.assign({ id: 'mb:' + k, x: x1 + 16, y: (Z.y0 + Z.y1) / 2 - bh / 2, w: 10, h: Math.max(2, bh), fill: 'lineStrong', tip: GS.tip(B.t('Maßstab'), [B.t('{v} in dieser Spur', { v: fz(amt, null, ein) })]) }, base, { st: stE }));
        if (k === 0) return;
        const a = B.text(Object.assign({ id: 'in:' + k, x: rx, y: Z.y0, w: box.x + box.w - rx, text: info[k][0], size: sm, weight: 700, color: GS.textFarbe(c.col, T), maxLines: 1 }, base));
        B.text(Object.assign({ id: 'in2:' + k, x: rx, y: a.y + a.h + 2, w: box.x + box.w - rx, text: info[k][1], size: sm, color: 'muted', maxLines: 2 }, base));
      });
      if (B.fb('massstab', true)) B.text({ id: 'mbt', x: rx, y: KOMP[0].Z.y0, w: box.x + box.w - rx, text: B.t('Graue Balken: je {v}, gleicher Maßstab', { v: fz(amt, null, ein) }), size: sm, color: 'muted', st: stE, ord: 2, dim: false, ef: 'einblenden', maxLines: 2 });
      /* Kernsatz */
      const nur = fT >= 0.6 && fS >= 0.6, wr = { d: relOk ? pz(Math.abs(tVer), 0) : fz(Math.abs(tDiff), dd, ein), r: fz(sdR, dd, ein) };
      const satzT = Math.abs(tDiff) < 1e-9 ? (nur ? B.t('Der Trend bleibt gleich, der Rest streut nur um ±{r}', wr) : B.t('Der Trend bleibt gleich, der Rest streut um ±{r}', wr))
        : tDiff > 0 ? (nur ? B.t('Der Trend steigt um {d}, der Rest streut nur um ±{r}', wr) : B.t('Der Trend steigt um {d}, der Rest streut um ±{r}', wr))
        : (nur ? B.t('Der Trend fällt um {d}, der Rest streut nur um ±{r}', wr) : B.t('Der Trend fällt um {d}, der Rest streut um ±{r}', wr));
      const satz = kurzR ? B.t('Die Reihe umfasst weniger als drei volle Zyklen: Die rechnerische Saisonstärke von {p} ist nicht belastbar.', { p: pz(fS, 0) }) + ' ' + (Math.abs(tDiff) < 1e-9 ? B.t('Der Trend bleibt gleich.') : (tDiff > 0 ? B.t('Der Trend steigt um {d}', wr) : B.t('Der Trend fällt um {d}', wr)) + (/\.$/.test(ein) && !relOk ? '' : '.'))
        : B.t('Die Saison erklärt {p} der Schwankung ohne Trend (Saisonstärke), mit Spitze im {m}.', { p: pz(fS, 0), m: phName(pHoch) }) + ' ' + satzT + (/\.$/.test(ein) ? '' : '.');
      B.text({ id: 'aus:t', x: box.x, y: box.y, w: box.w, text: satz, size: lab, weight: 700, color: 'title', st: stE, ord: 1, ef: 'einblenden', dim: false, maxLines: 2 });
    }
  });

  /* ================================================================ 193 Preis, Menge und Mix */
  GS.modul({
    key: 'pvm', gruppe: 'vergleich', name: 'Abweichung nach Preis, Menge und Mix', symbol: 'geld',
    kurz: 'Zerlegt die Umsatzveränderung in Mengen-, Mix- und Preiseffekt: Menge = Mengenänderung mal alter Durchschnittspreis, Mix = neue Mengen zu alten Preisen minus neue Gesamtmenge zum alten Durchschnittspreis, Preis = neue Mengen mal Preisänderung. Das Flächenbild zeigt Menge mal Durchschnittspreis, die Brücke die Summe.',
    daten: { spalten: [{ k: 'produkt', label: 'Produkt', typ: 'text' }, { k: 'menge0', label: 'Menge Vorperiode', typ: 'zahl' }, { k: 'preis0', label: 'Preis Vorperiode', typ: 'zahl' }, { k: 'menge1', label: 'Menge aktuell', typ: 'zahl' }, { k: 'preis1', label: 'Preis aktuell', typ: 'zahl' }] },
    felder: [{ k: 'einheit', typ: 'text', label: 'Einheit des Umsatzes', std: 'Tsd. Euro' }, { k: 'mengeEinheit', typ: 'text', label: 'Einheit der Menge', std: 'Tsd. Stück' }, { k: 'preisEinheit', typ: 'text', label: 'Einheit des Preises', std: 'Euro je Stück' }, F.dec],
    plaene: [['std', 'Vorher, nachher, Menge, Mix, Preis'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Hälfte des Umsatzplus kommt aus mehr Menge, der Rest aus Mix und Preis', untertitel: 'Umsatz dreier Produktlinien, Vorjahr und laufendes Jahr, in Tsd. Euro', quelle: 'Vertriebscontrolling, Beispieldaten',
      felder: { einheit: 'Tsd. Euro', mengeEinheit: 'Tsd. Stück', preisEinheit: 'Euro je Stück' },
      daten: { spalten: [{ k: 'produkt', label: 'Produktlinie', typ: 'text' }, { k: 'menge0', label: 'Menge Vorjahr', typ: 'zahl' }, { k: 'preis0', label: 'Preis Vorjahr', typ: 'zahl' }, { k: 'menge1', label: 'Menge aktuell', typ: 'zahl' }, { k: 'preis1', label: 'Preis aktuell', typ: 'zahl' }],
        zeilen: [['Klassik', 520, 4.2, 500, 4.4], ['Premium', 180, 7.9, 240, 8.2], ['Bio', 100, 6.1, 140, 6.3]] }
    },
    build(g, B) {
      const T = B.T, ein = B.f('einheit', ''), mein = B.f('mengeEinheit', ''), pein = B.f('preisEinheit', ''), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      /* Menge und Preis einer Periode beide leer: Das Produkt gab es da nicht (neu oder eingestellt); fehlt nur eins davon, lässt sich kein Umsatz rechnen */
      const alle = B.zeilen().filter((r) => !leer(r.produkt)), leerP = (r, i) => D.fehlt(r['menge' + i]) && D.fehlt(r['preis' + i]), halb = (r, i) => !leerP(r, i) && (D.fehlt(r['menge' + i]) || (D.fehlt(r['preis' + i]) && GS.num(r['menge' + i]) !== 0));
      const gut = alle.filter((r) => !halb(r, 0) && !halb(r, 1) && !(leerP(r, 0) && leerP(r, 1))); B.luecke(alle.length - gut.length);
      const P = gut.map((r) => ({ r, name: String(r.produkt), q0: Math.max(0, GS.num(r.menge0)), p0: Math.max(0, GS.num(r.preis0)), q1: Math.max(0, GS.num(r.menge1)), p1: Math.max(0, GS.num(r.preis1)) }));
      if (B.zeilen().some((r) => GS.num(r.menge0) < 0 || GS.num(r.menge1) < 0 || GS.num(r.preis0) < 0 || GS.num(r.preis1) < 0)) B.warnung('Negative Mengen oder Preise sind als null gerechnet.');
      /* neue Produkte ohne Vorjahrespreis und eingestellte ohne aktuellen Preis: fehlenden Preis gleichsetzen, damit kein Scheineffekt beim Preis entsteht */
      P.forEach((x) => { x.neu = x.q0 === 0 && x.q1 > 0; x.weg = x.q1 === 0 && x.q0 > 0; if (x.neu && !x.p0) x.p0 = x.p1; if (x.weg && !x.p1) x.p1 = x.p0; });
      const Q0 = sum(P.map((x) => x.q0)), Q1 = sum(P.map((x) => x.q1));
      if (!P.length || Q0 <= 0 || Q1 <= 0) return B.warnung('Mindestens ein Produkt mit Menge in beiden Perioden nötig.');
      const R0 = sum(P.map((x) => x.q0 * x.p0)), R1 = sum(P.map((x) => x.q1 * x.p1)), Rm = sum(P.map((x) => x.q1 * x.p0)), pb0 = R0 / Q0, pbm = Rm / Q1, pb1 = R1 / Q1;
      const E = [{ k: 'menge', name: B.t('Mengeneffekt'), kurzN: B.t('Menge'), v: (Q1 - Q0) * pb0, col: B.ser(0) }, { k: 'mix', name: B.t('Mixeffekt'), kurzN: B.t('Mix'), v: Rm - Q1 * pb0, col: B.ser(1) }, { k: 'preis', name: B.t('Preiseffekt'), kurzN: B.t('Preis'), v: R1 - Rm, col: B.ser(2) }];
      const dR = R1 - R0, dec = leer(B.f('dec', '')) ? (Math.max(Math.abs(R0), Math.abs(R1)) >= 100 ? 0 : 1) : B.fn('dec', 0);
      E.forEach((e, i) => { e.st = plan ? i + 3 : 0; e.tc = GS.textFarbe(e.col, T); e.anteil = dR ? e.v / dR : 0; });
      if (plan) [B.t('Vorperiode'), B.t('Aktuelle Periode'), B.t('Mengeneffekt'), B.t('Mixeffekt'), B.t('Preiseffekt')].forEach((t, i) => B.schritt(i + 1, t));
      const pdec = Math.max(...[pb0, pb1].map((v) => (Math.abs(v) < 100 ? 2 : 0)));
      /* Aufteilung: links Flächenbild, rechts Kernsatz, Brücke und Tabelle */
      const lw = box.w * 0.5, rx = box.x + lw + 70, rw = box.x + box.w - rx;
      const labW = Math.max(...E.map((e) => GS.textW(e.kurzN + ' ' + fzS(e.v, dec, ''), lab, 700, T))) + 46;
      const yMax = GS.nice(0, Math.max(pb0, pb1, pbm) * 1.12, 5)[1], xMax = Math.max(Q0, Q1), yt = GS.ticks(0, yMax, 5), xt = GS.ticks(0, xMax, 5), tickW = Math.max(...yt.map((t) => GS.textW(GS.fmt(t, GS.decFor(yt)), sm, 400, T))) + 22;
      const ax0 = box.x + tickW, ax1 = box.x + lw - labW, atop = box.y + sm * 1.9, abot = box.y + box.h - sm * 3.4;
      const xs = GS.lin(0, xMax, ax0, ax1), ys = GS.lin(0, yMax, abot, atop);
      GS.achsTitel(B, B.t('Durchschnittspreis in {e}', { e: pein }), box.x, box.y, { id: 'ytitel' });
      GS.achsTitel(B, B.t('Menge in {e}', { e: mein }), ax1, abot + sm * 1.7, { id: 'xtitel', anchor: 'end' });
      yt.forEach((t, i) => B.line({ id: 'gr:' + i, x1: ax0, y1: ys(t), x2: ax1, y2: ys(t), stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster', ef: 'einblenden' }));
      GS.wertAchse(B, ys, ax0, yt, { fmt: (v) => GS.fmt(v, GS.decFor(yt)), marke: false });
      GS.xWertAchse(B, xs, abot, xt, {});
      B.line({ id: 'basis', x1: ax0, y1: abot, x2: ax1, y2: abot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
      const rq = (qa, qb, pa, pb) => ({ x: xs(Math.min(qa, qb)), y: ys(Math.max(pa, pb)), w: Math.abs(xs(qb) - xs(qa)), h: Math.abs(ys(pa) - ys(pb)) });
      const vor = rq(0, Q0, 0, pb0), ctx = T.c.context, zu = GS.mix(T.c.context, T.c.lineStrong, 0.45);
      B.rect({ id: 'f:vor', x: vor.x, y: vor.y, w: vor.w, h: vor.h, fill: 'context', st: plan ? 1 : 0, ord: 0, ef: 'wachsen', ori: 'unten', tip: GS.tip(B.t('Umsatz Vorperiode'), [fz(R0, dec, ein), B.t('{q} zu je {p}', { q: fz(Q0, null, mein), p: fz(pb0, pdec, pein) })]) });
      const vorT = B.text({ id: 'f:vort', x: vor.x + 16, y: vor.y + 14, w: vor.w - 32, text: B.t('Umsatz Vorperiode'), size: lab, weight: 700, color: GS.auf(ctx, T), st: plan ? 1 : 0, ord: 1, ef: 'einblenden', maxLines: 1 });
      B.text({ id: 'f:vorv', x: vor.x + 16, y: vorT.y + vorT.h, w: vor.w - 32, text: fz(R0, dec, ein), size: lab, color: GS.auf(ctx, T), st: plan ? 1 : 0, ord: 1, ef: 'zaehlen', zahl: zahlEin({ wert: R0, dec }, ein), maxLines: 1 });
      /* Effektflächen: Menge rechts (bis zum alten Preis), Mix und Preis als Streifen über der neuen Menge */
      const flaechen = [rq(Q0, Q1, 0, pb0), rq(0, Q1, pb0, pbm), rq(0, Q1, pbm, pb1)], seit = [];
      E.forEach((e, i) => {
        const f = flaechen[i], neg = e.v < 0, null0 = i === 0 ? { x: xs(Q0), y: f.y, w: 0, h: f.h } : { x: f.x, y: ys(i === 1 ? pb0 : pbm), w: f.w, h: 0 };
        const tipE = GS.tip(e.name, [fzS(e.v, dec, ein), dR ? B.t('{p} der Veränderung', { p: pz(e.anteil, 0) }) : '']);
        const zv = plan ? { 2: Object.assign({}, f, { fill: neg ? T.c.bg : zu }), [e.st]: { fill: neg ? GS.mix(e.col, T.c.bg, 0.7) : e.col } } : undefined;
        if (f.w * f.h > 0.5 || plan) B.rect({ id: 'f:' + e.k, x: plan ? null0.x : f.x, y: plan ? null0.y : f.y, w: plan ? null0.w : f.w, h: plan ? null0.h : f.h, fill: plan ? (neg ? T.c.bg : zu) : (neg ? GS.mix(e.col, T.c.bg, 0.7) : e.col), stroke: neg ? e.col : T.c.bg, sw: neg ? 2 : 1, dash: neg ? 'fein' : undefined, st: plan ? 2 : 0, ord: 1 + i, ef: 'sofort', zv, zvdl: plan ? 0.12 * i : undefined, tip: tipE, grp: e.k });
        seit.push({ e, f, y: f.y + f.h / 2, h: lab * 1.3 });
      });
      B.rect({ id: 'f:nach', x: xs(0), y: ys(pb1), w: xs(Q1) - xs(0), h: ys(0) - ys(pb1), fill: null, stroke: 'text', sw: 2.5, st: plan ? 2 : 0, ord: 4, dl: 0.5, ef: 'zeichnen', dim: false, tip: GS.tip(B.t('Umsatz aktuell'), [fz(R1, dec, ein), B.t('{q} zu je {p}', { q: fz(Q1, null, mein), p: fz(pb1, pdec, pein) })]) });
      /* Beschriftung der Effekte rechts neben der Fläche, rechtwinklig angebunden */
      stapeln(seit, atop, abot - 4);
      const lx = Math.max(xs(Q0), xs(Q1)) + 30;
      seit.forEach((s) => {
        const e = s.e, base = { st: e.st, ord: 6, dl: plan ? 0.35 : 0, dim: false, grp: e.k };
        const xa = s.f.x + s.f.w, ya = s.f.y + s.f.h / 2;
        B.poly(Object.assign({ id: 'fl:' + e.k, pts: [[xa + 4, ya], [lx - 14, ya], [lx - 14, s.y], [lx - 4, s.y]], stroke: e.tc, sw: 2, ef: 'zeichnen', role: 'connector' }, base));
        B.text(Object.assign({ id: 'ft:' + e.k, x: lx, y: s.y, vAnchor: 'middle', text: e.kurzN + ' ' + fzS(e.v, dec, ''), size: lab, weight: 700, color: e.tc, maxLines: 1 }, base));
      });
      B.text({ id: 'f:nacht', x: xs(0), y: ys(pb1) - lab * 1.35, text: B.t('Umsatz aktuell {v}', { v: fz(R1, dec, ein) }), size: lab, weight: 700, color: 'title', st: plan ? 2 : 0, ord: 5, dl: 0.6, ef: 'einblenden', dim: false, maxLines: 1 });
      /* Kernsatz */
      const big = B.fs(GS.FS.zahl), stK = plan ? 5 : 0, top = E.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
      const eT = einTeile(ein), eVorn = !!(eT.praefix || (eT.suffix && eT.suffix[0] !== ' '));
      const zt = B.text({ id: 'aus:z', x: rx, y: box.y, text: eVorn ? fzS(dR, dec, ein) : fzS(dR, dec, ''), size: big, weight: 700, color: dR >= 0 ? 'title' : 'negText', st: plan ? 2 : 0, ord: 6, dl: 0.4, ef: 'zaehlen', zahl: eVorn ? { wert: dR, dec, vorzeichen: true, praefix: eT.praefix, suffix: eT.suffix } : { wert: dR, dec, vorzeichen: true }, dim: false, maxLines: 1 });
      B.text({ id: 'aus:e', x: rx + zt.w + 14, y: box.y + big * 0.32, w: rw - zt.w - 14, text: (eVorn ? '' : ein + ' ') + '(' + pzS(R0 ? dR / R0 : 0, 1) + ')', size: lab, color: 'text', st: plan ? 2 : 0, ord: 7, dl: 0.5, ef: 'einblenden', dim: false, maxLines: 1 });
      const negE = E.filter((e) => e.v < 0), posE = E.filter((e) => e.v > 0), tol = Math.max(1e-9, Math.abs(R0) * 1e-6), aufz = (a) => a.map((e, i) => (i ? kleinEn(e.name) : e.name)).join(', ').replace(/, ([^,]*)$/, ' ' + B.t('und') + ' $1');
      const kost = { l: aufz(negE), v: fz(Math.abs(sum(negE.map((e) => e.v))), dec, ein) };
      const satz = Math.abs(top.v) < tol ? B.t('Menge, Mix und Preis sind unverändert, es gibt keine Abweichung.')
        : (dR && top.v * dR > 0 && Math.abs(top.anteil) <= 1.0001 ? B.t('Größter Treiber ist der {e} mit {v} ({p} der Veränderung).', { e: kleinEn(top.name), v: fzS(top.v, dec, ein), p: pz(Math.abs(top.anteil), 0) }) : B.t('Größter Treiber ist der {e} mit {v}.', { e: kleinEn(top.name), v: fzS(top.v, dec, ein) }))
          + (negE.length === 3 ? ' ' + B.t('Alle drei Effekte senken den Umsatz.') : negE.length && posE.length ? ' ' + (negE.length > 1 ? B.t('{l} kosten {v}.', kost) : B.t('{l} kostet {v}.', kost)) : posE.length === 3 ? ' ' + B.t('Alle drei Effekte erhöhen den Umsatz.') : '');
      const kt = B.text({ id: 'aus:t', x: rx, y: zt.y + zt.h + 4, w: rw, text: satz, size: lab, color: 'text', st: stK, ord: 8, dl: 0.6, ef: 'einblenden', dim: false, maxLines: 3 });
      /* Brücke */
      const tabH = sm * 1.55 * (P.length + 1) + 8, by0 = kt.y + kt.h + 34, by1 = box.y + box.h - tabH - 34 - sm * 1.4 * 2, stufen = [R0, R0 + E[0].v, R0 + E[0].v + E[1].v, R1];
      const mn = Math.min(...stufen), mx = Math.max(...stufen), lo0 = mn - (mx - mn) * 1.4, ab = lo0 > 0 ? GS.nice(lo0, mx, 5)[0] : 0, bsk = GS.lin(ab, mx + (mx - ab) * 0.14, by1, by0);
      const band = GS.band(5, rx, rx + rw, 0.36), spalten = [{ n: B.t('Vorperiode'), a: ab, b: R0, col: ctx, st: plan ? 1 : 0, s: fz(R0, dec, '') }].concat(E.map((e, i) => ({ n: e.kurzN, a: stufen[i], b: stufen[i + 1], col: e.col, st: e.st, s: fzS(e.v, dec, ''), e }))).concat([{ n: B.t('Aktuell'), a: ab, b: R1, col: ctx, st: plan ? 2 : 0, s: fz(R1, dec, '') }]);
      B.line({ id: 'br:basis', x1: rx, y1: by1, x2: rx + rw, y2: by1, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
      spalten.forEach((c, i) => {
        const ya = bsk(Math.max(c.a, c.b)), yb2 = bsk(Math.min(c.a, c.b)), x = band.pos(i), base = { st: c.st, dim: false, grp: c.e ? c.e.k : undefined, tip: GS.tip(c.n, [c.e ? fzS(c.e.v, dec, ein) : fz(c.b, dec, ein)]) };
        B.rect(Object.assign({ id: 'br:' + i, x, y: ya, w: band.bw, h: Math.max(2, yb2 - ya), fill: c.col, stroke: c.e && c.e.v < 0 ? T.c.text : null, sw: c.e && c.e.v < 0 ? 2 : 0, ord: 1, ef: 'wachsen', ori: c.e ? (c.e.v >= 0 ? 'unten' : 'oben') : 'unten', ankerY: c.e ? bsk(c.a) : undefined }, base));
        B.text(Object.assign({ id: 'brv:' + i, x: x + band.bw / 2, y: ya - 6, anchor: 'middle', vAnchor: 'bottom', text: c.s, size: sm, weight: 700, color: c.e ? c.e.tc : 'text', ord: 2, dl: 0.3, ef: 'einblenden', maxLines: 1 }, base));
        B.text(Object.assign({ id: 'brn:' + i, x: x + band.bw / 2, y: by1 + 8, anchor: 'middle', text: c.n, size: sm, color: 'muted', ord: 2, ef: 'einblenden', maxLines: 1, role: 'achse' }, base));
        if (i < spalten.length - 1 && c.e) void 0;
        if (i > 0) { const yv = bsk(c.e ? c.a : c.b); B.line(Object.assign({ id: 'brc:' + i, x1: band.pos(i - 1) + band.bw, y1: bsk(spalten[i - 1].e ? spalten[i - 1].b : spalten[i - 1].b), x2: x, y2: yv, stroke: 'lineStrong', sw: 1.5, dash: 'fein', role: 'connector', ord: 0, ef: 'einblenden' }, base)); }
      });
      if (ab > 0) B.text({ id: 'br:ab', x: rx, y: by1 + sm * 1.4 + 12, text: B.t('Achse beginnt bei {v}', { v: fz(ab, 0, ein) }), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
      /* Tabelle je Produkt: Veränderung von Menge und Preis, Anteil an der Menge */
      const ty0 = box.y + box.h - tabH, cw = [rw * 0.34, rw * 0.22, rw * 0.22, rw * 0.22], cx = [rx, rx + cw[0], rx + cw[0] + cw[1], rx + cw[0] + cw[1] + cw[2]];
      [B.t('Produkt'), B.t('Menge'), B.t('Preis'), B.t('Mengenanteil')].forEach((t, j) => B.text({ id: 'th:' + j, x: j ? cx[j] + cw[j] : cx[j], y: ty0, anchor: j ? 'end' : 'start', text: t, size: sm, weight: 700, color: 'muted', st: 0, dim: false, role: 'tabelle', ef: 'einblenden', maxLines: 1 }));
      B.line({ id: 'tl', x1: rx, y1: ty0 + sm * 1.45, x2: rx + rw, y2: ty0 + sm * 1.45, stroke: 'line', sw: 1, st: 0, dim: false, role: 'tabelle', ef: 'einblenden' });
      P.forEach((x, i) => {
        const yy = ty0 + sm * 1.55 * (i + 1) + 6, dq = x.q0 ? x.q1 / x.q0 - 1 : 0, dp = x.p0 ? x.p1 / x.p0 - 1 : 0, base = { st: 0, dim: false, role: 'tabelle', ef: 'einblenden', maxLines: 1, tip: GS.tip(x.name, [B.t('Menge {a} → {b}', { a: von(x.q0, null, mein), b: fz(x.q1, null, mein) }), B.t('Preis {a} → {b}', { a: von(x.p0, 2, pein), b: fz(x.p1, 2, pein) }), B.t('Umsatz {a} → {b}', { a: fz(x.q0 * x.p0, dec, ein), b: fz(x.q1 * x.p1, dec, ein) })]) };
        B.text(Object.assign({ id: 'tn:' + i, x: cx[0], y: yy, w: cw[0] - 8, text: x.name, size: sm, color: 'text', bind: D.cellBind(x.r, B, 'produkt') }, base));
        B.text(Object.assign({ id: 'tq:' + i, x: cx[1] + cw[1], y: yy, anchor: 'end', text: x.neu ? B.t('neu') : x.weg ? B.t('entfällt') : pzS(dq, 0), size: sm, weight: 700, color: dq >= 0 ? 'text' : 'negText', bind: D.cellBind(x.r, B, 'menge1') }, base));
        B.text(Object.assign({ id: 'tp:' + i, x: cx[2] + cw[2], y: yy, anchor: 'end', text: pzS(dp, 1), size: sm, weight: 700, color: dp >= 0 ? 'text' : 'negText', bind: D.cellBind(x.r, B, 'preis1') }, base));
        B.text(Object.assign({ id: 'ts:' + i, x: cx[3] + cw[3], y: yy, anchor: 'end', text: GS.fmt(x.q0 / Q0 * 100, 0) + ' → ' + GS.fmt(x.q1 / Q1 * 100, 0) + GS.einheitSuffix('%'), size: sm, color: 'text', bind: D.cellBind(x.r, B, 'menge0') }, base));
      });
    }
  });

  /* ================================================================ 194 Skalierungsgesetz */
  const tQuantil = (df) => { const t = [12.71, 4.30, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.20, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.10, 2.09, 2.09]; return df < 1 ? 12.71 : df <= 20 ? t[df - 1] : df <= 30 ? 2.05 : 1.98; };
  const logTicks = (lo, hi) => {
    const a = Math.floor(Math.log10(lo) + 1e-9), b = Math.ceil(Math.log10(hi) - 1e-9);
    if (b - a >= 2) return { haupt: GS.range(b - a + 1).map((i) => Math.pow(10, a + i)), neben: [].concat(...GS.range(b - a).map((i) => [2, 3, 4, 5, 6, 7, 8, 9].map((m) => m * Math.pow(10, a + i)))) };
    for (const ms of [[1, 1.2, 1.4, 1.6, 1.8, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9], [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 5], [1]]) {
      const t = []; for (let d = a - 1; d <= b; d++) ms.forEach((m) => { const v = m * Math.pow(10, d); if (v >= lo * 0.999 && v <= hi * 1.001) t.push(v); });
      if (t.length <= 7) return { haupt: t, neben: [] };
    }
    return { haupt: [lo, hi], neben: [] };
  };
  GS.modul({
    key: 'skalierung', gruppe: 'verteilung', name: 'Skalierungsgesetz im doppelt logarithmischen Netz', symbol: 'kennzahl',
    kurz: 'Messpunkte im doppelt logarithmischen Netz mit Potenzgesetz y = a · x hoch b, geschätzt per Regression der Logarithmen. Exponent, Bestimmtheitsmaß und die Veränderung je Verzehnfachung stehen in der Grafik; die Fortschreibung bis zu einem Zielwert erscheint gestrichelt mit Band aus dem Standardfehler, eine Grenze wird optional geschnitten.',
    daten: { spalten: [{ k: 'name', label: 'Bezeichnung (optional)', typ: 'text' }, { k: 'x', label: 'Einflussgröße x', typ: 'zahl' }, { k: 'y', label: 'Ergebnis y', typ: 'zahl' }] },
    felder: [{ k: 'xTitel', typ: 'text', label: 'Bezeichnung x', std: 'x' }, { k: 'yTitel', typ: 'text', label: 'Bezeichnung y', std: 'y' }, { k: 'ziel', typ: 'zahl', label: 'Fortschreiben bis x', std: '' }, { k: 'grenze', typ: 'zahl', label: 'Grenze für y (optional)', std: '' }, { k: 'grenzeText', typ: 'text', label: 'Bezeichnung der Grenze', std: 'Zielwert' }, F.dec],
    plaene: [['std', 'Punkte, Gesetz, Fortschreibung, Grenze'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Jede Verzehnfachung des Rechenaufwands senkt den Testfehler um gut zehn Prozent', untertitel: 'Testfehler von Sprachmodellen nach Rechenaufwand fürs Training, beide Achsen logarithmisch', quelle: 'Trainingsläufe, Beispieldaten',
      felder: { xTitel: 'Rechenaufwand in Petaflop-Tagen', yTitel: 'Testfehler (Verlust)', ziel: 10000, grenze: 2, grenzeText: 'Zielwert' },
      daten: { spalten: [{ k: 'name', label: 'Lauf', typ: 'text' }, { k: 'x', label: 'Petaflop-Tage', typ: 'zahl' }, { k: 'y', label: 'Testfehler', typ: 'zahl' }],
        zeilen: [['Lauf 1', 0.01, 3.63], ['Lauf 2', 0.03, 3.41], ['Lauf 3', 0.1, 3.25], ['Lauf 4', 0.3, 3.06], ['Lauf 5', 1, 2.92], ['Lauf 6', 3, 2.74], ['Lauf 7', 10, 2.6], ['Lauf 8', 30, 2.45], ['Lauf 9', 100, 2.33], ['Lauf 10', 300, 2.21]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', kz = (v) => kurz(v, B);
      const rows = B.zeilen().filter((r) => GS.num(r.x) > 0 && GS.num(r.y) > 0), n = rows.length, wegS = B.zeilen().filter((r) => (!leer(r.x) || !leer(r.y)) && !(GS.num(r.x) > 0 && GS.num(r.y) > 0)).length;
      if (wegS && n >= 3) { if (wegS > 1) B.warnung('{n} Punkte sind ausgelassen: Im logarithmischen Netz braucht es x und y über null.', { n: wegS }); else B.warnung('{n} Punkt ist ausgelassen: Im logarithmischen Netz braucht es x und y über null.', { n: wegS }); }
      if (n < 3) return B.warnung('Mindestens drei Punkte mit positiven Werten für x und y nötig.');
      const X = rows.map((r) => GS.num(r.x)), Y = rows.map((r) => GS.num(r.y)), U = X.map(Math.log10), W = Y.map(Math.log10), uq = mittel(U), wq = mittel(W);
      const Sxx = sum(U.map((u) => (u - uq) * (u - uq))); if (Sxx <= 0) return B.warnung('Die Werte für x müssen sich unterscheiden.');
      const b = sum(U.map((u, i) => (u - uq) * (W[i] - wq))) / Sxx, c = wq - b * uq, a = Math.pow(10, c), fit = (x) => a * Math.pow(x, b);
      const SSE = sum(W.map((w, i) => Math.pow(w - (c + b * U[i]), 2))), SST = sum(W.map((w) => (w - wq) * (w - wq))), R2 = SST > 0 ? 1 - SSE / SST : 1, s = Math.sqrt(SSE / Math.max(1, n - 2)), tq = tQuantil(n - 2);
      const se = (u) => s * Math.sqrt(1 / n + (u - uq) * (u - uq) / Sxx), band = (x) => { const u = Math.log10(x), w = c + b * u, d = tq * se(u); return [Math.pow(10, w - d), Math.pow(10, w + d)]; };
      const xmin = Math.min(...X), xmax = Math.max(...X), zielF = B.fn('ziel', 0), ziel = zielF > xmax ? zielF : null, hatG = !leer(B.f('grenze', '')) && B.fn('grenze', 0) > 0, gr = hatG ? B.fn('grenze', 0) : null, gText = B.f('grenzeText', B.t('Zielwert'));
      const xEnd = ziel || xmax, xg = hatG && b !== 0 ? Math.pow(gr / a, 1 / b) : null, xgOk = xg != null && xg > 0 && xg <= xEnd * 10 && xg >= xmin / 10;
      const fac = Math.pow(10, b) - 1, dec = leer(B.f('dec', '')) ? Math.max(1, ...Y.map((v) => (v < 10 ? 2 : v < 100 ? 1 : 0))) : B.fn('dec', 2);
      const ydec = (v) => (leer(B.f('dec', '')) ? (v < 10 ? 2 : v < 100 ? 1 : 0) : dec);
      /* Wertebereiche */
      const bz = ziel ? band(ziel) : null, yAll = Y.concat(ziel ? [fit(ziel), bz[0], bz[1]] : []).concat(hatG ? [gr] : []), xAll = X.concat(ziel ? [ziel] : []).concat(xgOk ? [xg] : []);
      const ylo = Math.min(...yAll) / 1.06, yhi = Math.max(...yAll) * 1.06, xlo = Math.pow(10, Math.log10(Math.min(...xAll)) - 0.22), xhi = Math.pow(10, Math.log10(Math.max(...xAll)) + 0.12);
      const yTk = logTicks(ylo, yhi), xTk = logTicks(xlo, xhi), fy = (v) => kz(v), fx = (v) => kz(v);
      if (plan) [B.t('Messpunkte'), B.t('Potenzgesetz'), B.t('Fortschreibung')].concat(hatG ? [gText] : []).forEach((t, i) => B.schritt(i + 1, t));
      /* Kernsatz oben */
      const big = B.fs(GS.FS.zahl), kopfH = big * 1.15 + sm * 1.4 + 18, st2 = plan ? 2 : 0, st3 = plan ? 3 : 0, st4 = plan ? 4 : 0;
      const zt = B.text({ id: 'aus:z', x: box.x, y: box.y, text: pzS(fac, Math.abs(fac) < 0.2 ? 1 : 0), size: big, weight: 700, color: 'title', st: st2, ord: 5, dl: 0.6, ef: 'zaehlen', zahl: { wert: fac * 100, dec: Math.abs(fac) < 0.2 ? 1 : 0, suffix: GS.einheitSuffix('%'), vorzeichen: true }, dim: false, maxLines: 1 });
      const yN = B.f('yTitel', 'y'), xN = B.f('xTitel', 'x');
      B.text({ id: 'aus:t', x: zt.x + zt.w + 18, y: box.y + 2, w: box.w - zt.w - 18, text: B.t('{y} je Verzehnfachung von {x}', { y: yN, x: kleinEn(xN.replace(/\s+in\s+.*$/, '')) }), size: lab, weight: 700, color: 'text', st: st2, ord: 6, dl: 0.65, ef: 'einblenden', dim: false, maxLines: 1 });
      B.text({ id: 'aus:s', x: zt.x + zt.w + 18, y: box.y + 2 + lab * 1.3, w: box.w - zt.w - 18, text: B.t('Exponent {b}, Bestimmtheitsmaß (R²) {r}, {n} Punkte', { b: GS.fmt(b, 3), r: GS.fmt(R2, 3).replace(/0+$/, '').replace(/[,.]$/, ''), n }), size: sm, color: 'muted', st: st2, ord: 7, dl: 0.7, ef: 'einblenden', dim: false, maxLines: 1 });
      /* Achsen */
      const tickW = Math.max(...yTk.haupt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24, x0 = box.x + tickW, x1 = box.x + box.w - 30, top = box.y + kopfH + sm * 1.7, bot = box.y + box.h - sm * 3.4;
      const xs = GS.logS(xlo, xhi, x0, x1), ys = GS.logS(ylo, yhi, bot, top);
      GS.achsTitel(B, yN, box.x, top - sm * 1.6, { id: 'ytitel' });
      GS.achsTitel(B, xN, x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
      yTk.neben.forEach((t, i) => { if (t > ylo && t < yhi) B.line({ id: 'yn:' + i, x1: x0, y1: ys(t), x2: x1, y2: ys(t), stroke: 'line', sw: 0.75, op: 0.55, st: 0, dim: false, role: 'raster', ef: 'einblenden' }); });
      xTk.neben.forEach((t, i) => { if (t > xlo && t < xhi) B.line({ id: 'xn:' + i, x1: xs(t), y1: top, x2: xs(t), y2: bot, stroke: 'line', sw: 0.75, op: 0.55, st: 0, dim: false, role: 'raster', ef: 'einblenden' }); });
      yTk.haupt.forEach((t, i) => B.line({ id: 'yg:' + i, x1: x0, y1: ys(t), x2: x1, y2: ys(t), stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' }));
      xTk.haupt.forEach((t, i) => B.line({ id: 'xg:' + i, x1: xs(t), y1: top, x2: xs(t), y2: bot, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' }));
      GS.wertAchse(B, ys, x0, yTk.haupt, { fmt: fy, marke: false });
      GS.xWertAchse(B, xs, bot, xTk.haupt, { fmt: fx });
      B.line({ id: 'basis', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
      B.line({ id: 'yachse', x1: x0, y1: top, x2: x0, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse', ef: 'einblenden' });
      /* Fortschreibung mit Band (unter den Punkten) */
      if (ziel) {
        const m = 24, us = GS.range(m + 1).map((i) => Math.pow(10, Math.log10(xmin) + (Math.log10(ziel) - Math.log10(xmin)) * i / m)), ob = us.map((x) => [xs(x), ys(band(x)[1])]), un = us.map((x) => [xs(x), ys(band(x)[0])]).reverse();
        B.poly({ id: 'band', pts: ob.concat(un), fill: GS.mix(T.c.primary, T.c.bg, 0.82), stroke: null, st: st3, ord: 0, ef: 'aufdecken', ori: 'links', tip: GS.tip(B.t('Band'), [B.t('± {t} Standardfehler der geschätzten Geraden', { t: GS.fmt(tq, 2) }), B.t('bei {x}: {a} bis {b}', { x: fx(ziel), a: GS.fmt(bz[0], ydec(bz[0])), b: GS.fmt(bz[1], ydec(bz[1])) })]) });
        B.line({ id: 'fort', x1: xs(xmax), y1: ys(fit(xmax)), x2: xs(ziel), y2: ys(fit(ziel)), stroke: 'primary', sw: 4, dash: 'fein', st: st3, ord: 1, dl: 0.3, ef: 'aufdecken', ori: 'links' });
        const zx = xs(ziel), zy = ys(fit(ziel)), yz = fit(ziel);
        B.circle({ id: 'zp', cx: zx, cy: zy, r: 11, fill: 'bg', stroke: 'primary', sw: 4, st: st3, ord: 2, dl: 0.9, ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('Fortgeschrieben bis {x}', { x: fx(ziel) }), [B.t('{v} erwartet', { v: GS.fmt(yz, ydec(yz)) }), B.t('Band {a} bis {b}', { a: GS.fmt(bz[0], ydec(bz[0])), b: GS.fmt(bz[1], ydec(bz[1])) })]) });
        const steigt = b > 0, zlY = steigt ? bot - lab * 2.5 - 16 : top + 8, zlX = Math.min(zx + 11, x1);
        B.line({ id: 'zpl', x1: zx, y1: steigt ? zlY - 8 : zlY + lab * 2.5 + 8, x2: zx, y2: steigt ? zy + 15 : zy - 15, stroke: 'lineStrong', sw: 1.5, st: st3, ord: 3, dl: 0.95, ef: 'zeichnen', role: 'connector', dim: false });
        const zt1 = B.text({ id: 'zpt', x: zlX, y: zlY, anchor: 'end', text: B.t('bei {x}: {v}', { x: fx(ziel), v: GS.fmt(yz, ydec(yz)) }), size: lab, weight: 700, color: 'title', st: st3, ord: 3, dl: 1, ef: 'einblenden', dim: false, maxLines: 1 });
        B.text({ id: 'zpb', x: zlX, y: zt1.y + zt1.h, anchor: 'end', text: B.t('95-%-Band der Geraden {a} bis {b}', { a: GS.fmt(bz[0], ydec(bz[0])), b: GS.fmt(bz[1], ydec(bz[1])) }), size: sm, color: 'muted', st: st3, ord: 3, dl: 1.05, ef: 'einblenden', dim: false, maxLines: 1 });
      }
      /* Grenze */
      if (hatG) {
        const gy = ys(gr);
        B.line({ id: 'gr', x1: x0, y1: gy, x2: x1, y2: gy, stroke: 'accent', sw: 3, dash: 'dash', st: st4, ord: 0, ef: 'aufdecken', ori: 'links', dim: false });
        B.text({ id: 'grt', x: x0 + 12, y: gy + 8, text: gText + ' ' + kz(gr), size: sm, weight: 700, color: 'accentText', st: st4, ord: 1, dl: 0.3, ef: 'einblenden', dim: false, maxLines: 1 });
        if (xgOk && xg >= xlo && xg <= xhi) {
          B.line({ id: 'grx', x1: xs(xg), y1: gy, x2: xs(xg), y2: bot, stroke: 'accent', sw: 2, dash: 'fein', st: st4, ord: 2, dl: 0.5, ef: 'zeichnen', dim: false });
          B.circle({ id: 'grp', cx: xs(xg), cy: gy, r: 9, fill: 'accent', st: st4, ord: 3, dl: 0.6, ef: 'wachsen', wvon: 0, tip: GS.tip(B.t('{g} erreicht', { g: gText }), [B.t('bei rund {x}', { x: fx(xg) })]) });
        }
        const xEin = (/\sin\s+(.+)$/.exec(xN) || [])[1] || '', gW = { g: kleinEn(gText), w: kz(gr), x: xgOk ? kz(Number(xg.toPrecision(2))) + (xEin ? ' ' + xEin : '') : '', f: xgOk ? GS.fmt(xg / xmax, xg / xmax < 10 ? 1 : 0) : '' };
        const gSatz = !xgOk ? B.t('{g} {w} liegt außerhalb der Fortschreibung.', gW) : xg > xmax ? B.t('{g} {w} wird nach dem Gesetz bei rund {x} erreicht, dem {f}-Fachen des größten Messpunkts.', gW) : B.t('{g} {w} wird nach dem Gesetz bei rund {x} erreicht.', gW);
        B.text({ id: 'aus:g', x: zt.x + zt.w + 18, y: box.y + 2 + lab * 1.3 + sm * 1.35, w: box.w - zt.w - 18, text: gSatz, size: sm, weight: 700, color: 'accentText', st: st4, ord: 4, dl: 0.7, ef: 'einblenden', dim: false, maxLines: 1 });
      }
      /* Gerade über den Messbereich */
      B.line({ id: 'fit', x1: xs(xmin), y1: ys(fit(xmin)), x2: xs(xmax), y2: ys(fit(xmax)), stroke: 'primary', sw: 4, st: st2, ord: 0, ef: 'zeichnen', tip: GS.tip(B.t('Potenzgesetz'), [B.t('y = {a} · x hoch {b}', { a: GS.fmt(a, 3), b: GS.fmt(b, 3) }), 'R² ' + GS.fmt(R2, 3)]) });
      /* Punkte */
      rows.forEach((r, i) => {
        B.circle({ id: 'p:' + i, cx: xs(X[i]), cy: ys(Y[i]), r: 9, fill: 'text', stroke: 'bg', sw: 2.5, st: plan ? 1 : 0, ord: 0, dl: 0.5 * (U[i] - Math.log10(xmin)) / Math.max(1e-9, Math.log10(xmax / xmin)), ef: 'wachsen', wvon: 0, kat: String(r.name || ''), tip: GS.tip(r.name || B.t('Punkt {n}', { n: i + 1 }), [xN + ': ' + fx(X[i]), yN + ': ' + GS.fmt(Y[i], ydec(Y[i])), B.t('Gesetz: {v}', { v: GS.fmt(fit(X[i]), ydec(Y[i])) }), B.t('Abweichung: {v}', { v: pzS(Y[i] / fit(X[i]) - 1, 1) })]), bind: D.cellBind(r, B, 'y') });
      });
      /* erste und letzte Messung benennen */
      [X.indexOf(xmin), X.indexOf(xmax)].forEach((i, j) => { if (i < 0 || leer(rows[i].name)) return;
        B.text({ id: 'pn:' + j, x: xs(X[i]) + (j ? -14 : 14), y: ys(Y[i]) + (j ? 14 : -14 - sm * 1.2), anchor: j ? 'end' : 'start', text: String(rows[i].name), size: sm, color: 'muted', st: plan ? 1 : 0, ord: 1, dl: 0.6, ef: 'einblenden', dim: false, maxLines: 1, bind: D.cellBind(rows[i], B, 'name') }); });
      void s;
    }
  });
})();
