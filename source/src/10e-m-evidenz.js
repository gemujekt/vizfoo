/* vizfoo · Module: Unsicherheit und Evidenz (5)
   Mögliche Ergebnisse nacheinander (Hypothetical Outcome Plots), Unterschied zweier Gruppen mit Schätzintervall (Gardner-Altman),
   Studien im Überblick (Forest-Plot nach DerSimonian-Laird), simulierte Pfade mit Schwelle (Monte-Carlo), Treffsicherheit von Prognosen (Kalibrierung).
   Alle Zufallszahlen stammen aus einem eigenen Pseudozufall mit festem Startwert: gleiche Eingaben, gleiche Grafik. */
'use strict';

(() => {
  const D = GS.D;
  const leer = (v) => v === '' || v == null;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    startwert: (std) => ({ k: 'startwert', typ: 'zahl', label: 'Startwert des Zufalls', std, hilfe: 'gleicher Startwert, gleiche Ziehungen' })
  };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const fzS = (v, dec, ein) => GS.mitEinheit(GS.fmtS(v, dec), ein);
  const pz = (f, d) => GS.mitEinheit(GS.fmt(f * 100, d != null ? d : (f * 100 < 10 && f > 0 ? 1 : 0)), '%');

  /* ---------------------------------------------------------------- Rechnen */
  /* Pseudozufall (mulberry32) mit festem Startwert */
  const zufall = (seed) => {
    let a = ((Math.round(+seed || 0) >>> 0) ^ 0x9E3779B9) >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  /* Standardnormalverteilte Zahlen (Box-Muller) aus dem Pseudozufall */
  const normal = (rnd) => {
    let rest = null;
    return () => {
      if (rest != null) { const v = rest; rest = null; return v; }
      let u = rnd(); while (u <= 1e-12) u = rnd();
      const v = rnd(), r = Math.sqrt(-2 * Math.log(u));
      rest = r * Math.sin(2 * Math.PI * v); return r * Math.cos(2 * Math.PI * v);
    };
  };
  const mittel = (a) => (a.length ? GS.sum(a) / a.length : 0);
  const sdev = (a) => { if (a.length < 2) return 0; const m = mittel(a); return Math.sqrt(GS.sum(a.map((x) => (x - m) * (x - m))) / (a.length - 1)); };
  /* Quantil einer sortierten Liste (lineare Interpolation) */
  const quantil = (s, p) => { if (!s.length) return 0; const pos = GS.clamp(p, 0, 1) * (s.length - 1), i = Math.floor(pos); return s[i] + ((s[Math.min(s.length - 1, i + 1)] - s[i]) * (pos - i)); };
  /* Verteilungsfunktion der Normalverteilung (Abramowitz und Stegun 7.1.26) */
  const Phi = (z) => { const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y); };
  /* Nachkommastellen nach Spannweite */
  const decSpanne = (B, span) => (leer(B.f('dec', '')) ? (span < 0.8 ? 2 : span < 12 ? 1 : 0) : B.fn('dec', 0));
  /* Achsenmarken ausdünnen, bis die Beschriftungen nicht kollidieren */
  const duennen = (ticks, xp, fmt, size, T, pflicht) => {
    const out = []; let last = -1e9;
    ticks.forEach((t) => { const w = GS.textW(fmt(t), size, 400, T), x = xp(t); if (x - w / 2 >= last + 16 || (pflicht != null && Math.abs(t - pflicht) < 1e-9)) { if (pflicht != null && Math.abs(t - pflicht) < 1e-9 && out.length && x - w / 2 < last + 16) out.pop(); out.push(t); last = x + w / 2; } });
    return out;
  };

  /* ---------------------------------------------------------------- Kernsatz: große Zahl, Satz daneben, Zusatz darunter */
  const kernHoehe = (B, mitSub) => B.fs(GS.FS.zahl) * 1.2 + (mitSub ? B.fs('klein') * 1.45 : 0) + 22;
  const kernsatz = (B, o) => {
    const big = B.fs(GS.FS.zahl), lab = B.fs('label'), sm = B.fs('klein'), box = B.box, x = o.x != null ? o.x : box.x, y = o.y != null ? o.y : box.y, w = o.w != null ? o.w : box.w;
    const base = { st: o.st || 0, dim: false };
    const t1 = B.text(Object.assign({ id: 'ks:z', x, y, text: o.zahl, size: big, weight: 700, color: o.farbe || 'title', ord: (o.ord || 0), ef: o.zahlEl ? 'zaehlen' : 'einblenden', zahl: o.zahlEl, maxLines: 1, tip: o.tip }, base));
    const tx = t1.x + t1.w + 22;
    B.text(Object.assign({ id: 'ks:t', x: tx, y: y + big * 0.6, vAnchor: 'middle', w: x + w - tx, text: o.text, size: lab, weight: 700, color: 'text', ord: (o.ord || 0) + 1, ef: 'einblenden', maxLines: 2 }, base));
    if (o.sub) B.text(Object.assign({ id: 'ks:s', x, y: y + big * 1.2 + 2, w, text: o.sub, size: sm, color: 'muted', ord: (o.ord || 0) + 2, ef: 'einblenden', maxLines: 1 }, base));
  };

  /* ================================================================ 190 Mögliche Ergebnisse nacheinander (HOPs) */
  GS.modul({
    key: 'hops', gruppe: 'verteilung', name: 'Mögliche Ergebnisse nacheinander (Hypothetical Outcome Plots)', symbol: 'abwaegung',
    kurz: 'Unsichere Schätzungen als Folge gleich wahrscheinlicher Ziehungen: Jedes Bild zeigt einen möglichen Ausgang, frühere bleiben als blasse Spuren stehen. Ausgezählt wird, wie oft A vor B liegt; das ist leichter zu erfassen als zwei Fehlerbalken.',
    daten: { spalten: [{ k: 'name', label: 'Größe', typ: 'text' }, { k: 'mittel', label: 'Mittelwert', typ: 'zahl' }, { k: 'streuung', label: 'Streuung (Standardabweichung)', typ: 'zahl' }, { k: 'unten', label: '10-%-Quantil (statt Streuung)', typ: 'zahl' }, { k: 'oben', label: '90-%-Quantil (statt Streuung)', typ: 'zahl' }] },
    felder: [{ k: 'a', typ: 'text', label: 'Vergleich: Größe A', std: '', hilfe: 'leer = erste Zeile' }, { k: 'b', typ: 'text', label: 'Vergleich: Größe B', std: '', hilfe: 'leer = zweite Zeile' },
      { k: 'besser', typ: 'auswahl', label: 'Vorn liegt', std: 'hoch', opt: [['hoch', 'der höhere Wert'], ['niedrig', 'der niedrigere Wert']] },
      { k: 'einzeln', typ: 'zahl', label: 'Einzelne Ziehungen nacheinander', std: 3, hilfe: '1 bis 8 Schritte' }, { k: 'spuren', typ: 'zahl', label: 'Ziehungen im Gesamtbild', std: 60, hilfe: 'höchstens 200' },
      { k: 'form', typ: 'auswahl', label: 'Darstellung', std: 'strich', opt: [['strich', 'Strich je Ziehung'], ['balken', 'Balken ab null']] }, F.startwert(7), F.einheit, F.dec],
    plaene: [['std', 'Ziehung für Ziehung, dann alle'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die neue Startseite liegt in vier von fünf möglichen Ausgängen vorn', untertitel: 'Geschätzte Abschlussquote je Variante in %, Mittelwert und Streuung aus dem Testlauf', quelle: 'Webanalyse, Beispieldaten',
      felder: { einheit: '%', a: 'Neue Startseite', b: 'Bisherige Startseite', startwert: 27 },
      daten: { spalten: [{ k: 'name', label: 'Variante', typ: 'text' }, { k: 'mittel', label: 'Mittelwert', typ: 'zahl' }, { k: 'streuung', label: 'Streuung', typ: 'zahl' }, { k: 'unten', label: '10-%-Quantil', typ: 'zahl' }, { k: 'oben', label: '90-%-Quantil', typ: 'zahl' }],
        zeilen: [['Neue Startseite', 4.6, 0.45, '', ''], ['Bisherige Startseite', 4.1, 0.35, '', ''], ['Kurzformular', 4.3, '', 3.5, 5.1]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const alleG = B.zeilen().filter((r) => !leer(r.name)).map((r) => {
        const hatQ = !D.fehlt(r.unten) && !D.fehlt(r.oben) && GS.num(r.oben) > GS.num(r.unten), lo = GS.num(r.unten), hi = GS.num(r.oben);
        const mu = !D.fehlt(r.mittel) ? GS.num(r.mittel) : hatQ ? (lo + hi) / 2 : NaN;
        const sd = !D.fehlt(r.streuung) && GS.num(r.streuung) > 0 ? GS.num(r.streuung) : hatQ ? (hi - lo) / (2 * 1.2815516) : NaN;
        return { r, nm: String(r.name), mu, sd, hatQ: hatQ && D.fehlt(r.streuung), offen: !hatQ && (D.fehlt(r.mittel) || D.fehlt(r.streuung)) };
      }), G = alleG.filter((q) => isFinite(q.mu) && isFinite(q.sd)).slice(0, 4);
      /* Mittelwert und Streuung oder beide Quantile: Fehlt beides, lässt sich nichts ziehen */
      B.luecke(alleG.filter((q) => q.offen).length);
      if (G.length < 2) return B.warnung('Mindestens zwei Größen mit Mittelwert und Streuung (oder 10-%- und 90-%-Quantil) nötig.');
      const J = G.length, namen = G.map((q) => q.nm);
      let iA = namen.indexOf(String(B.f('a', ''))), iB = namen.indexOf(String(B.f('b', '')));
      if (B.f('a', '') && iA < 0) B.warnung('Größe A „{a}“ kommt in den Daten nicht vor; verglichen wird die erste Zeile.', { a: B.f('a', '') });
      if (B.f('b', '') && iB < 0) B.warnung('Größe B „{b}“ kommt in den Daten nicht vor; verglichen wird eine andere Zeile.', { b: B.f('b', '') });
      if (iA < 0) iA = 0; if (iB < 0 || iB === iA) iB = iA === 0 ? 1 : 0;
      const hoch = B.f('besser', 'hoch') !== 'niedrig', E = GS.clamp(Math.round(B.fn('einzeln', 3)), 1, 8), S = GS.clamp(Math.round(B.fn('spuren', 60)), E, 200), M = 4000;
      /* Ziehungen: gleiche Folge für Bild und Auszählung */
      const z = normal(zufall(B.fn('startwert', 7))), V = GS.range(M).map(() => G.map((q) => q.mu + q.sd * z()));
      const vorn = (i) => (hoch ? V[i][iA] > V[i][iB] : V[i][iA] < V[i][iB]);
      let treffer = 0; for (let i = 0; i < M; i++) if (vorn(i)) treffer++;
      const anteil = treffer / M, dz = (G[iA].mu - G[iB].mu) / Math.sqrt(G[iA].sd * G[iA].sd + G[iB].sd * G[iB].sd), erwartet = Phi(hoch ? dz : -dz);
      const form = B.f('form', 'strich');
      let lo = GS.min(G.map((q) => q.mu - 2.6 * q.sd)), hi = GS.max(G.map((q) => q.mu + 2.6 * q.sd));
      for (let i = 0; i < S; i++) G.forEach((q, j) => { lo = Math.min(lo, V[i][j]); hi = Math.max(hi, V[i][j]); });
      if (form === 'balken') lo = Math.min(0, lo);
      const nice = GS.nice(lo, hi, 6); lo = nice[0]; hi = nice[1];
      const dec = decSpanne(B, GS.max(G.map((q) => q.sd)) * 4);
      /* Satz je Größe: Mittel und 80-%-Bereich */
      const summe = G.map((q) => [B.t('Mittel {v}', { v: fz(q.mu, dec, ein) }), B.t('80 % zwischen {a} und {b}', { a: GS.fmt(q.mu - 1.2815516 * q.sd, dec), b: GS.fmt(q.mu + 1.2815516 * q.sd, dec) })]);
      const nameW = Math.min(box.w * 0.22, GS.max(namen.map((s) => GS.textW(s, lab, 700, T))) + 28);
      const sumW = GS.clamp(GS.max(summe.map((s) => Math.max(GS.textW(s[0], lab, 700, T), GS.textW(s[1], sm, 400, T)))) + 36, 200, box.w * 0.28);
      const ksH = kernHoehe(B, true), x0 = box.x + nameW, x1 = box.x + box.w - sumW, top = box.y + ksH, bot = box.y + box.h - sm * 1.7 - sm * 1.8, rh = (bot - top) / J, mh = Math.min(rh * 0.6, 96);
      const xsk = GS.lin(lo, hi, x0, x1), basis = xsk(GS.clamp(0, lo, hi));
      const geo = (v, j, dick) => { const cy = top + (j + 0.5) * rh, x = xsk(v), w = dick || 7; return form === 'balken' && !dick ? { x: Math.min(basis, x), y: cy - mh / 2, w: Math.max(2, Math.abs(x - basis)), h: mh } : { x: x - w / 2, y: cy - mh / 2, w, h: mh }; };
      if (plan) { B.schritt(0, B.t('Die Schätzungen')); GS.range(E).forEach((k) => B.schritt(k + 1, B.t('Ziehung {n}', { n: k + 1 }))); B.schritt(E + 1, B.t('Alle Ziehungen')); }
      /* Achse und Raster */
      const tk = GS.ticks(lo, hi, 6), fx = (t) => GS.fmt(t, GS.decFor(tk));
      tk.forEach((t, i) => B.line({ id: 'gr:' + i, role: 'achse', x1: xsk(t), y1: top - 6, x2: xsk(t), y2: bot, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      GS.xWertAchse(B, xsk, bot, tk, { fmt: fx });
      const inEin = B.t('in {e}', { e: ein });
      if (ein) GS.achsTitel(B, inEin, x1, bot + sm * 1.8, { id: 'xtitel', anchor: 'end' });
      B.text({ id: 'hinweis', x: box.x, y: bot + sm * 1.8, w: Math.max(200, x1 - box.x - (ein ? GS.textW(inEin, sm, 400, T) + 30 : 0)), text: form === 'balken' ? B.t('Jeder Balken ist eine gleich wahrscheinliche Ziehung aus Mittelwert und Streuung.') : B.t('Jeder Strich ist eine gleich wahrscheinliche Ziehung aus Mittelwert und Streuung.'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
      G.forEach((q, j) => {
        const cy = top + (j + 0.5) * rh, col = B.ser(j), wichtig = j === iA || j === iB;
        B.line({ id: 'zl:' + j, role: 'achse', x1: x0, y1: cy + mh / 2 + 4, x2: x1, y2: cy + mh / 2 + 4, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'gn:' + j, x: box.x, y: cy, vAnchor: 'middle', maxW: nameW - 18, text: q.nm, size: lab, weight: wichtig ? 700 : 400, color: wichtig ? 'text' : 'muted', st: 0, ord: j, ef: 'einblenden', maxLines: 1, kat: q.nm, bind: D.cellBind(q.r, B, 'name'),
          tip: GS.tip(q.nm, [B.t('Mittelwert: {v}', { v: fz(q.mu, dec, ein) }), B.t(q.hatQ ? 'Streuung: {v} (aus den Quantilen)' : 'Streuung: {v}', { v: GS.fmt(q.sd, dec + 1) })]) });
        /* Spuren: Ziehung i bleibt blass stehen, sobald die nächste kommt */
        for (let i = 0; i < S; i++) {
          const st = plan ? (i < E - 1 ? i + 2 : E + 1) : 0, ord = plan && i >= E - 1 ? i - E + 2 : 0, gg = geo(V[i][j], j, 3);
          B.rect({ id: 'sp:' + i + ':' + j, x: gg.x, y: gg.y, w: gg.w, h: gg.h, fill: col, op: 0.32, st, ord, grp: q.nm, ef: 'einblenden', tip: GS.tip(B.t('Ziehung {n}', { n: i + 1 }), [q.nm + ': ' + fz(V[i][j], dec, ein)]) });
        }
      });
      /* Aktuelle Ziehung: ein Element je Größe, das von Ziehung zu Ziehung wandert */
      if (plan) {
        G.forEach((q, j) => {
          const col = B.ser(j), g0 = geo(V[0][j], j), zv = {}, tv = {}, texte = GS.range(E).map((k) => fz(V[k][j], dec, ein)), tw = GS.max(texte.map((t) => GS.textW(t, lab, 700, T))) + 4;
          const lx = (k) => { const gk = geo(V[k][j], j), r = gk.x + gk.w + 12; return r + tw <= x1 + sumW - 20 ? r : gk.x - 12 - tw; };
          for (let k = 1; k < E; k++) { const gk = geo(V[k][j], j); zv[k + 1] = { x: gk.x, w: gk.w }; tv[k + 1] = { x: lx(k), text: texte[k], lines: [texte[k]] }; }
          B.rect({ id: 'cur:' + j, x: g0.x, y: g0.y, w: g0.w, h: g0.h, fill: col, st: 1, ord: j, ef: 'einblenden', zv, zvdl: j * 0.06, aus: E + 1, grp: q.nm, tip: GS.tip(q.nm, [B.t('eine mögliche Ziehung')]) });
          B.text({ id: 'cv:' + j, x: lx(0), y: top + (j + 0.5) * rh, vAnchor: 'middle', w: tw, text: texte[0], size: lab, weight: 700, color: GS.textFarbe(col, T), st: 1, ord: j, ef: 'einblenden', zv: tv, zvdl: j * 0.06, aus: E + 1, maxLines: 1 });
        });
        /* Urteil je Ziehung mit laufender Zählung */
        let bisher = 0; const urteil = GS.range(E).map((k) => { if (vorn(k)) bisher++; return B.t(k ? 'Ziehung {n}: {v} vorn. Bisher liegt {a} in {b} von {n} Ziehungen vorn.' : 'Ziehung {n}: {v} vorn.', { n: k + 1, v: vorn(k) ? namen[iA] : namen[iB], a: namen[iA], b: bisher }); });
        const uv = {}; for (let k = 1; k < E; k++) uv[k + 1] = { text: urteil[k], lines: [urteil[k]] };
        B.text({ id: 'urteil', x: box.x, y: box.y + B.fs(GS.FS.zahl) * 0.6, vAnchor: 'middle', w: box.w, text: urteil[0], size: B.fs('text'), weight: 700, color: 'text', st: 1, ord: 2, dim: false, ef: 'einblenden', zv: uv, aus: E + 1, maxLines: 1 });
      }
      /* Gesamtbild */
      const stE = plan ? E + 1 : 0;
      G.forEach((q, j) => {
        const cy = top + (j + 0.5) * rh, col = B.ser(j);
        B.line({ id: 'mw:' + j, x1: xsk(q.mu), y1: cy - mh / 2 - 6, x2: xsk(q.mu), y2: cy + mh / 2 + 6, stroke: 'text', sw: 3, st: stE, ord: S + 2, ef: 'zeichnen', dl: 0.1 * j, grp: q.nm, tip: GS.tip(q.nm, summe[j]) });
        B.text({ id: 'sm:' + j + ':a', x: x1 + 26, y: cy - lab * 0.62, vAnchor: 'middle', w: sumW - 30, text: summe[j][0], size: lab, weight: 700, color: GS.textFarbe(col, T), st: 0, ord: j, ef: 'einblenden', maxLines: 1, bind: D.cellBind(q.r, B, 'mittel') });
        B.text({ id: 'sm:' + j + ':b', x: x1 + 26, y: cy + lab * 0.62, vAnchor: 'middle', w: sumW - 30, text: summe[j][1], size: sm, color: 'muted', st: 0, ord: j, ef: 'einblenden', maxLines: 1 });
      });
      kernsatz(B, { st: stE, ord: S + 4, zahl: pz(anteil, 0), zahlEl: { wert: anteil * 100, dec: 0, suffix: GS.einheitSuffix('%') }, text: B.t('der Ziehungen zeigen „{a}“ vor „{b}“', { a: namen[iA], b: namen[iB] }),
        sub: B.t('Ausgezählt aus {m} Ziehungen mit Startwert {s}, gezeigt sind {n}. Rechnerisch erwartet: {e}.', { m: GS.fmt(M), s: GS.fmt(B.fn('startwert', 7)), n: S, e: pz(erwartet, 0) }),
        tip: GS.tip(B.t('Anteil der Ziehungen'), [B.t('{a} von {b}', { a: GS.fmt(treffer), b: GS.fmt(M) }), B.t('Normalverteilung, Größen unabhängig')]) });
    }
  });

  /* ================================================================ 191 Unterschied zweier Gruppen mit Schätzintervall (Gardner-Altman) */
  GS.modul({
    key: 'schaetzplot', gruppe: 'verteilung', name: 'Unterschied zweier Gruppen mit Schätzintervall (Gardner-Altman)', symbol: 'kennzahl',
    kurz: 'Alle Einzelwerte zweier oder mehrerer Gruppen als Punktschwarm, daneben eine eigene Achse für den Unterschied: Mittelwertdifferenz mit Bootstrap-Konfidenzintervall und der Verteilung der nachgezogenen Differenzen. Zeigt Größe und Unsicherheit eines Effekts statt nur eines p-Werts.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'referenz', typ: 'text', label: 'Vergleichsgruppe', std: '', hilfe: 'leer = erste Gruppe' }, { k: 'konfidenz', typ: 'auswahl', label: 'Konfidenzniveau', std: '95', opt: [['90', '90 %'], ['95', '95 %'], ['99', '99 %']] },
      { k: 'wiederholungen', typ: 'zahl', label: 'Bootstrap-Wiederholungen', std: 2000, hilfe: '200 bis 10.000' }, F.startwert(1), F.einheit, F.dec],
    plaene: [['std', 'Rohwerte, Mittel, Differenz, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Lernplattform verkürzt die Einarbeitung um rund sechs Tage', untertitel: 'Einarbeitungszeit bis zur ersten eigenständigen Bearbeitung in Arbeitstagen, je Person', quelle: 'Personalentwicklung, Beispieldaten',
      felder: { einheit: 'Tage', referenz: 'Klassisch' },
      daten: { spalten: [{ k: 'gruppe', label: 'Einarbeitung', typ: 'text' }, { k: 'wert', label: 'Arbeitstage', typ: 'zahl' }],
        zeilen: [['Klassisch', 41], ['Klassisch', 38], ['Klassisch', 47], ['Klassisch', 44], ['Klassisch', 36], ['Klassisch', 42], ['Klassisch', 50], ['Klassisch', 39], ['Klassisch', 45], ['Klassisch', 43], ['Klassisch', 33], ['Klassisch', 48], ['Klassisch', 40], ['Klassisch', 46], ['Klassisch', 37], ['Klassisch', 44], ['Klassisch', 52], ['Klassisch', 41], ['Klassisch', 35], ['Klassisch', 43],
          ['Lernplattform', 35], ['Lernplattform', 39], ['Lernplattform', 31], ['Lernplattform', 37], ['Lernplattform', 42], ['Lernplattform', 34], ['Lernplattform', 29], ['Lernplattform', 38], ['Lernplattform', 36], ['Lernplattform', 40], ['Lernplattform', 33], ['Lernplattform', 45], ['Lernplattform', 37], ['Lernplattform', 32], ['Lernplattform', 39], ['Lernplattform', 36], ['Lernplattform', 30], ['Lernplattform', 41], ['Lernplattform', 35], ['Lernplattform', 38]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const rows = B.zeilen(), namen = [], ohne = B.t('Ohne Gruppe');
      rows.forEach((r) => { const k = leer(r.gruppe) ? ohne : String(r.gruppe); if (!namen.includes(k)) namen.push(k); });
      const G = namen.map((nm) => { const L = rows.filter((r) => (leer(r.gruppe) ? ohne : String(r.gruppe)) === nm), v = L.map((r) => GS.num(r.wert)); return { nm, L, v, n: v.length, mu: mittel(v), sd: sdev(v) }; }).filter((q) => q.n >= 2);
      if (G.length < 2) return B.warnung('Mindestens zwei Gruppen mit je zwei Werten nötig.');
      if (G.length > 4) { B.warnung('Gezeigt werden die ersten vier Gruppen; {n} weitere bleiben unberücksichtigt.', { n: G.length - 4 }); G.length = 4; }
      G.forEach((q, j) => { q.j = j; q.col = B.ser(j); });
      let ri = G.findIndex((q) => q.nm === String(B.f('referenz', '')));
      if (ri < 0) { if (B.f('referenz', '')) B.warnung('Vergleichsgruppe „{r}“ kommt in den Daten nicht vor; verglichen wird mit der ersten Gruppe.', { r: B.f('referenz', '') }); ri = 0; }
      const ref = G[ri], tests = G.filter((q) => q !== ref);
      const nb = GS.clamp(Math.round(B.fn('wiederholungen', 2000)), 200, 10000), konf = GS.clamp(B.fn('konfidenz', 95), 50, 99.9), alpha = (1 - konf / 100) / 2, kText = B.t('{k}-%-Konfidenzintervall', { k: GS.fmt(konf) });
      /* Bootstrap: beide Gruppen mit Zurücklegen neu ziehen, Differenz der Mittel */
      const rnd = zufall(B.fn('startwert', 1)), zieh = (v) => { let s = 0; for (let i = 0; i < v.length; i++) s += v[Math.floor(rnd() * v.length)]; return s / v.length; };
      tests.forEach((q) => {
        const d = new Array(nb); for (let b = 0; b < nb; b++) d[b] = zieh(q.v) - zieh(ref.v); d.sort((a, b) => a - b);
        q.diff = q.mu - ref.mu; q.lo = quantil(d, alpha); q.hi = quantil(d, 1 - alpha); q.nullIn = q.lo <= 0 && q.hi >= 0;
        const sdB = sdev(d) || 1e-9, h = 1.06 * sdB * Math.pow(nb, -0.2), a = quantil(d, 0.002) - h, e = quantil(d, 0.998) + h, ng = 48, step = Math.max(1, Math.floor(nb / 1500));
        q.dichte = GS.range(ng + 1).map((i) => { const x = a + (e - a) * i / ng; let s = 0, c = 0; for (let b = 0; b < nb; b += step) { const u = (x - d[b]) / h; s += Math.exp(-0.5 * u * u); c++; } return [x, s / c]; });
      });
      const alle = [].concat(...G.map((q) => q.v)), decW = D.dec(B, alle), dec = leer(B.f('dec', '')) ? Math.max(1, decW) : decW;
      let ylo = GS.min(alle), yhi = GS.max(alle); tests.forEach((q) => { ylo = Math.min(ylo, ref.mu + q.lo, q.dichte[0][0] + ref.mu); yhi = Math.max(yhi, ref.mu + q.hi, q.dichte[q.dichte.length - 1][0] + ref.mu); });
      const pad = (yhi - ylo) * 0.06, nice = GS.nice(ylo - pad, yhi + pad, 6); ylo = nice[0]; yhi = nice[1];
      /* Aufteilung */
      const big = B.fs(GS.FS.zahl), ksH = kernHoehe(B, true), yt = GS.ticks(ylo, yhi, 6), fy = (t) => GS.fmt(t, GS.decFor(yt)), tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
      const top = box.y + ksH + sm * 1.8, bot = box.y + box.h - lab * 1.3 - sm * 1.35 - 18, ysk = GS.lin(ylo, yhi, bot, top), xL = box.x + tickW;
      const dlo0 = Math.min(0, GS.min(tests.map((q) => q.lo))), dhi0 = Math.max(0, GS.max(tests.map((q) => q.hi))), dsp = (dhi0 - dlo0) || 1;
      let dt = GS.ticks(dlo0 - dsp * 0.3, dhi0 + dsp * 0.3, 4).filter((t) => ref.mu + t >= ylo && ref.mu + t <= yhi); if (!dt.some((t) => Math.abs(t) < 1e-9)) dt = dt.concat([0]).sort((a, b) => a - b);
      const fd = (t) => (Math.abs(t) < 1e-9 ? '0' : GS.fmtS(t, GS.decFor(dt))), aw = GS.max(dt.map((t) => GS.textW(fd(t), sm, 400, T))) + 22;
      /* Gruppen links, Differenz direkt daneben, rechts davon die Erläuterung (nur bei einem Vergleich) */
      const notW0 = tests.length === 1 ? Math.min(400, box.w * 0.24) : 0, diffW = Math.min(300, box.w * 0.17);
      const colW = Math.min(400, (box.x + box.w - notW0 - aw - tests.length * diffW - 70 - xL - 20) / G.length), rawR = xL + 20 + G.length * colW;
      const xD0 = rawR + 70, xR = xD0 + tests.length * diffW, notX = xR + aw + 24, notW = box.x + box.w - notX, rawX = (j) => xL + 20 + (j + 0.5) * colW;
      /* Punktschwarm: Werte bleiben auf ihrer Höhe, Punkte weichen seitlich aus */
      const schwarm = (q, r) => {
        const ord = q.v.map((v, i) => [ysk(v), i]).sort((a, b) => a[0] - b[0]), pl = [], dx = new Array(q.n);
        ord.forEach(([y, i]) => {
          const nah = pl.filter((p) => Math.abs(p.y - y) < 2 * r + 1), kand = [0];
          nah.forEach((p) => { const o = Math.sqrt(Math.max(0, (2 * r + 1) * (2 * r + 1) - (p.y - y) * (p.y - y))); kand.push(p.dx + o, p.dx - o); });
          kand.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
          const ok = kand.find((c) => nah.every((p) => Math.hypot(p.dx - c, p.y - y) >= 2 * r + 0.5)); const v = ok != null ? ok : 0;
          pl.push({ y, dx: v }); dx[i] = v;
        });
        return dx;
      };
      let r = 11, DX; for (;;) { DX = G.map((q) => schwarm(q, r)); if (GS.max(DX.map((a) => GS.max(a.map(Math.abs)))) + r <= colW * 0.44 || r <= 4) break; r -= 1; }
      if (plan) B.schritt(0, B.t('Achse und Gruppen'));
      if (plan) ['Rohwerte', 'Mittelwerte', 'Differenzachse', 'Unsicherheit der Differenz', 'Aussage'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const st = (k) => (plan ? k : 0);
      /* Achse links */
      yt.forEach((t, i) => B.line({ id: 'gr:' + i, role: 'achse', x1: xL, y1: ysk(t), x2: rawR + 30, y2: ysk(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
      GS.wertAchse(B, ysk, xL, yt, { fmt: fy, marke: false });
      GS.achsTitel(B, ein || B.t('Wert'), box.x, top - sm * 1.8, { id: 'ytitel' });
      const spread = GS.max(DX.map((a) => GS.max(a.map(Math.abs)))) + r, mh = Math.min(colW * 0.42, Math.max(48, spread + 2 * r + 12));
      /* Hilfslinien enden vor der Zahl an der Differenz, damit sie nicht durch die Beschriftung laufen */
      const hlEnde = (q) => { if (q === ref) return xR; const ti = tests.indexOf(q); return xD0 + (ti + 0.35) * diffW - 20 - GS.textW(GS.fmtS(q.diff, dec), lab, 700, T) - 12; };
      G.forEach((q) => {
        const cx = rawX(q.j);
        B.text({ id: 'gn:' + q.j, x: cx, y: bot + 14, anchor: 'middle', maxW: colW - 10, text: q.nm, size: lab, weight: 700, color: GS.textFarbe(q.col, T), st: 0, ord: q.j, ef: 'einblenden', maxLines: 1, kat: q.nm });
        B.text({ id: 'gs:' + q.j, x: cx, y: bot + 14 + lab * 1.3, anchor: 'middle', maxW: colW - 10, text: GS.textW(B.t('n = {n}, Mittel {m}', { n: q.n, m: GS.fmt(q.mu, dec) }), sm, 400, T) <= colW - 10 ? B.t('n = {n}, Mittel {m}', { n: q.n, m: GS.fmt(q.mu, dec) }) : B.t('Mittel {m}', { m: GS.fmt(q.mu, dec) }), size: sm, color: 'muted', st: st(2), ord: q.j, ef: 'einblenden', maxLines: 1 });
        /* Rohwerte fallen ein */
        q.v.forEach((v, i) => B.circle({ id: 'p:' + q.j + ':' + i, cx: cx + DX[q.j][i], cy: ysk(v), r, fill: q.col, stroke: 'bg', sw: 1.5, op: 0.9, st: st(1), ord: i * G.length + q.j, ef: 'gleiten', ori: 'oben', grp: q.nm, kat: q.nm, bind: D.cellBind(q.L[i], B, 'wert'), tip: GS.tip(q.nm, [fz(v, decW, ein)]) }));
        B.line({ id: 'mw:' + q.j, x1: cx - mh, y1: ysk(q.mu), x2: cx + mh, y2: ysk(q.mu), stroke: 'text', sw: 4, st: st(2), ord: q.j, ef: 'zeichnen', grp: q.nm, tip: GS.tip(B.t('Mittelwert {g}', { g: q.nm }), [fz(q.mu, dec, ein), B.t('Streuung {v}', { v: GS.fmt(q.sd, dec) }), 'n = ' + q.n]) });
        /* Hilfslinien zur Differenzachse */
        B.line({ id: 'hl:' + q.j, role: 'referenz', x1: cx + mh + 6, y1: ysk(q.mu), x2: Math.max(cx + mh + 12, hlEnde(q)), y2: ysk(q.mu), stroke: q === ref ? 'text' : 'lineStrong', sw: q === ref ? 2 : 1.5, dash: 'fein', st: st(3), ord: 1 + q.j, ef: 'zeichnen', dim: false });
      });
      /* Differenzachse: Null liegt auf dem Mittel der Vergleichsgruppe */
      const ya = ysk(ref.mu + dt[0]), yb = ysk(ref.mu + dt[dt.length - 1]), glt = { st: st(3), ord: 0, ef: 'gleiten', ori: 'rechts', dim: false };
      B.line(Object.assign({ id: 'da', role: 'achse', x1: xR, y1: ya, x2: xR, y2: yb, stroke: 'achse', sw: 2 }, glt));
      dt.forEach((t, i) => { const y = ysk(ref.mu + t);
        B.line(Object.assign({ id: 'dm:' + i, role: 'achse', x1: xR, y1: y, x2: xR + 6, y2: y, stroke: 'achse', sw: 2 }, glt));
        B.text(Object.assign({ id: 'dl:' + i, role: 'achse', x: xR + 12, y, vAnchor: 'middle', text: fd(t), size: sm, weight: Math.abs(t) < 1e-9 ? 700 : 400, color: Math.abs(t) < 1e-9 ? 'text' : 'muted' }, glt)); });
      const dTitel = B.t(ein ? 'Differenz zu {r} ({e})' : 'Differenz zu {r}', { r: ref.nm, e: ein });
      B.text(Object.assign({ id: 'dtitel', role: 'achse', x: xR + aw, y: top - sm * 1.8, anchor: 'end', maxW: xR + aw - rawR, text: dTitel, size: sm, color: 'muted', maxLines: 1 }, glt));
      tests.forEach((q, ti) => {
        const cx = xD0 + (ti + 0.35) * diffW, yv = (d) => ysk(ref.mu + d), mx = GS.max(q.dichte.map((p) => p[1])) || 1, dw = diffW * 0.5, base = { st: st(4), grp: q.nm, kat: q.nm };
        const segs = [['M', cx, yv(q.dichte[0][0])]].concat(q.dichte.map((p) => ['L', cx + dw * p[1] / mx, yv(p[0])])).concat([['L', cx, yv(q.dichte[q.dichte.length - 1][0])], ['Z']]);
        const tipp = GS.tip(B.t('{a} gegenüber {b}', { a: q.nm, b: ref.nm }), [B.t('Differenz der Mittel: {v}', { v: fzS(q.diff, dec, ein) }), B.t('{k}: {a} bis {b}', { k: kText, a: GS.fmt(q.lo, dec), b: GS.fmt(q.hi, dec) }), B.t('Bootstrap: {n} Wiederholungen', { n: GS.fmt(nb) })]);
        B.path(Object.assign({ id: 'dn:' + q.j, segs, fill: GS.mix(q.col, T.c.bg, 0.55), ord: 0, ef: 'wachsen', ori: 'links', tip: tipp }, base));
        B.line(Object.assign({ id: 'ci:' + q.j, x1: cx, y1: yv(q.lo), x2: cx, y2: yv(q.hi), stroke: 'text', sw: 5, ord: 1, ef: 'zeichnen', dl: 0.3, tip: tipp }, base));
        B.circle(Object.assign({ id: 'dp:' + q.j, cx, cy: yv(q.diff), r: 12, fill: 'text', stroke: 'bg', sw: 3, ord: 2, ef: 'wachsen', wvon: 0, dl: 0.4, tip: tipp }, base));
        B.text(Object.assign({ id: 'dv:' + q.j, x: cx - 20, y: yv(q.diff), anchor: 'end', vAnchor: 'middle', text: GS.fmtS(q.diff, dec), size: lab, weight: 700, color: 'text', ord: 3, ef: 'zaehlen', zahl: { wert: q.diff, dec, vorzeichen: true }, dl: 0.5 }, base));
        /* Erläuterung direkt an Punkt, Strich und Fläche */
        if (tests.length === 1 && notW >= 200) {
          const pk = q.dichte.reduce((a, p) => (p[1] > a[1] ? p : a), q.dichte[0]);
          const no = [[B.t('Differenz der Mittelwerte'), yv(q.diff), 'text', 700], [B.t('{k} von {a} bis {b}', { k: kText, a: GS.fmt(q.lo, dec), b: GS.fmt(q.hi, dec) }), yv(q.diff > 0 ? q.hi : q.lo), 'muted', 400], [B.t('Verteilung aus {n} Bootstrap-Ziehungen', { n: GS.fmt(nb) }), yv(pk[0]), 'muted', 400]]
            .map((n, i) => ({ t: n[0], y: n[1], cy: n[1], c: n[2], w8: n[3], i, h: B.mass(n[0], sm, n[3], notW).h + 6 }));
          if (Math.abs(no[2].y - no[0].y) < no[0].h) no[2].y = no[0].y + (q.diff > 0 ? 1 : -1) * no[0].h * 1.4;
          GS.entzerren(no, top, bot);
          no.forEach((n) => B.text(Object.assign({ id: 'no:' + n.i, x: notX, y: n.y, vAnchor: 'middle', w: notW, text: n.t, size: sm, weight: n.w8, color: n.c, ord: 4, ef: 'einblenden', dl: 0.7 + n.i * 0.1, maxLines: 2 }, base)));
        }
        if (tests.length > 1) B.text(Object.assign({ id: 'dn:' + q.j + ':t', x: cx - 20, y: yv(q.diff) + lab * 0.75, anchor: 'end', maxW: diffW + 40, text: q.nm, size: sm, color: GS.textFarbe(q.col, T), ord: 3, ef: 'einblenden', dl: 0.5, maxLines: 1 }, base));
      });
      /* Aussage zur Gruppe mit dem größten Unterschied */
      const h = tests.slice().sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))[0];
      kernsatz(B, { st: st(5), zahl: fzS(h.diff, dec, ein), zahlEl: GS.D.zahl(h.diff, dec, ein, true), farbe: 'title',
        text: B.t('{a} gegenüber {b}, {k} von {lo} bis {hi}', { a: h.nm, b: ref.nm, k: kText, lo: GS.fmt(h.lo, dec), hi: GS.fmt(h.hi, dec) }),
        /* unter zehn Werten je Gruppe unterschätzt der Bootstrap die Unsicherheit: kein Urteil „belastbar“ */
        sub: !h.nullIn && Math.min(h.n, ref.n) < 10 ? B.t('Die Null liegt außerhalb des Intervalls, doch die Gruppen sind klein (n = {a} und {b}): Das ist ein Hinweis, kein Beleg. Bootstrap mit {n} Wiederholungen.', { a: h.n, b: ref.n, n: GS.fmt(nb) })
          : B.t(h.nullIn ? 'Die Null liegt im Intervall: Ein Unterschied ist mit diesen Daten nicht belegt. Bootstrap mit {n} Wiederholungen.' : 'Die Null liegt außerhalb des Intervalls: Der Unterschied ist belastbar. Bootstrap mit {n} Wiederholungen.', { n: GS.fmt(nb) }) });
    }
  });

  /* ================================================================ 192 Studien im Überblick (Forest-Plot) */
  GS.modul({
    key: 'forest', gruppe: 'verteilung', name: 'Studien im Überblick (Forest-Plot)', symbol: 'kennzahl',
    kurz: 'Effekt und Konfidenzintervall je Studie, Quadrate nach Gewicht (inverse Varianz), darunter der gepoolte Effekt als Raute mit festen oder zufälligen Effekten nach DerSimonian-Laird. I² und τ² beschreiben, wie stark die Studien voneinander abweichen.',
    daten: { spalten: [{ k: 'studie', label: 'Studie', typ: 'text' }, { k: 'effekt', label: 'Effekt', typ: 'zahl' }, { k: 'unten', label: 'Untere Grenze (95 %)', typ: 'zahl' }, { k: 'oben', label: 'Obere Grenze (95 %)', typ: 'zahl' }] },
    felder: [{ k: 'skala', typ: 'auswahl', label: 'Art des Effekts', std: 'differenz', opt: [['differenz', 'Differenz (kein Effekt bei 0)'], ['verhaeltnis', 'Verhältnis (kein Effekt bei 1, logarithmisch)']] },
      { k: 'modell', typ: 'auswahl', label: 'Modell', std: 'zufall', opt: [['zufall', 'Zufällige Effekte (DerSimonian-Laird)'], ['fest', 'Feste Effekte']] },
      { k: 'links', typ: 'text', label: 'Beschriftung links der Nulllinie', std: '' }, { k: 'rechts', typ: 'text', label: 'Beschriftung rechts der Nulllinie', std: '' }, F.einheit, F.dec],
    plaene: [['std', 'Studien, gepoolter Effekt, Heterogenität'], ['zeile', 'Studie für Studie'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Phishing-Trainings senken das Klickrisiko im Mittel um ein Viertel', untertitel: 'Risikoverhältnis für Klicks auf simulierte Phishing-Mails mit gegenüber ohne Training, sieben Studien', quelle: 'Eigene Zusammenstellung, Beispieldaten',
      felder: { skala: 'verhaeltnis', modell: 'zufall', links: 'weniger Klicks mit Training', rechts: 'mehr Klicks mit Training' },
      daten: { spalten: [{ k: 'studie', label: 'Studie', typ: 'text' }, { k: 'effekt', label: 'Risikoverhältnis', typ: 'zahl' }, { k: 'unten', label: 'Untere Grenze', typ: 'zahl' }, { k: 'oben', label: 'Obere Grenze', typ: 'zahl' }],
        zeilen: [['Bank Nord 2021', 0.68, 0.52, 0.89], ['Versicherer 2022', 0.81, 0.66, 0.99], ['Hochschule 2022', 0.59, 0.41, 0.85], ['Behörde 2023', 0.92, 0.74, 1.14], ['Konzern 2023', 0.71, 0.60, 0.84], ['Klinikverbund 2024', 0.64, 0.44, 0.93], ['Handel 2025', 0.77, 0.63, 0.94]] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), ratio = B.f('skala', 'differenz') === 'verhaeltnis', fest = B.f('modell', 'zufall') === 'fest';
      const tr = ratio ? Math.log : (v) => v, inv = ratio ? Math.exp : (v) => v, nullv = ratio ? 1 : 0, z = 1.959964;
      const alle = B.zeilen(), rows = alle.filter((r) => !D.fehlt(r.effekt) && !D.fehlt(r.unten) && !D.fehlt(r.oben)); B.luecke(alle.length - rows.length);
      const S = rows.map((r) => ({ r, nm: leer(r.studie) ? B.t('Studie') : String(r.studie), e: GS.num(r.effekt), lo: GS.num(r.unten), hi: GS.num(r.oben) })).filter((s) => s.hi > s.lo && s.e >= s.lo - 1e-9 && s.e <= s.hi + 1e-9 && (!ratio || s.lo > 0));
      if (S.length < rows.length) B.warnung(ratio ? '{n} Zeilen ohne gültiges Intervall (untere Grenze ≤ Effekt ≤ obere Grenze, alle Werte über 0) werden nicht berücksichtigt.' : '{n} Zeilen ohne gültiges Intervall (untere Grenze ≤ Effekt ≤ obere Grenze) werden nicht berücksichtigt.', { n: rows.length - S.length });
      if (S.length < 2) return B.warnung('Mindestens zwei Studien mit Effekt und Intervall nötig.');
      /* Inverse-Varianz-Gewichte, feste und zufällige Effekte (DerSimonian-Laird) */
      S.forEach((s) => { s.t = tr(s.e); s.se = (tr(s.hi) - tr(s.lo)) / (2 * z); s.w = 1 / (s.se * s.se); });
      const k = S.length, sw = GS.sum(S.map((s) => s.w)), tF = GS.sum(S.map((s) => s.w * s.t)) / sw, Q = GS.sum(S.map((s) => s.w * (s.t - tF) * (s.t - tF))), df = k - 1;
      const C = sw - GS.sum(S.map((s) => s.w * s.w)) / sw, tau2 = C > 0 ? Math.max(0, (Q - df) / C) : 0, I2 = Q > 0 ? Math.max(0, (Q - df) / Q) : 0;
      S.forEach((s) => { s.wr = 1 / (s.se * s.se + tau2); });
      const swr = GS.sum(S.map((s) => s.wr)), tR = GS.sum(S.map((s) => s.wr * s.t)) / swr;
      const tP = fest ? tF : tR, seP = fest ? 1 / Math.sqrt(sw) : 1 / Math.sqrt(swr), P = inv(tP), Plo = inv(tP - z * seP), Phi_ = inv(tP + z * seP), wsum = fest ? sw : swr;
      S.forEach((s) => { s.anteil = (fest ? s.w : s.wr) / wsum; });
      const decA = leer(B.f('dec', '')) ? (ratio ? 2 : Math.max(1, GS.decFor(S.map((s) => s.e)))) : B.fn('dec', 1);
      const etext = (e, l, h) => GS.fmt(e, decA) + ' [' + GS.fmt(l, decA) + '; ' + GS.fmt(h, decA) + ']';
      const hetWort = B.t(I2 < 0.25 ? 'gering' : I2 < 0.5 ? 'mäßig' : I2 < 0.75 ? 'deutlich' : 'hoch'), modellName = B.t(fest ? 'feste Effekte' : 'zufällige Effekte'), pName = B.t('Gepoolt ({m})', { m: modellName });
      /* Spalten */
      const nameW = Math.min(box.w * 0.27, GS.max(S.map((s) => GS.textW(s.nm, lab, 400, T)).concat([GS.textW(pName, lab, 700, T)])) + 28);
      const eW = GS.max(S.map((s) => GS.textW(etext(s.e, s.lo, s.hi), lab, 400, T)).concat([GS.textW(etext(P, Plo, Phi_), lab, 700, T), GS.textW(B.t('Effekt (95-%-KI)'), sm, 400, T)])) + 30, wW = Math.max(GS.textW(B.t('Gewicht'), sm, 400, T), GS.textW(GS.mitEinheit(GS.fmt(100, 1), '%'), lab, 700, T)) + 8;
      const px0 = box.x + nameW, px1 = box.x + box.w - eW - wW - 34, ex = px1 + 34, wx = box.x + box.w;
      /* Wertebereich und Achsenmarken */
      let vlo = Math.min(nullv, Plo, GS.min(S.map((s) => s.lo))), vhi = Math.max(nullv, Phi_, GS.max(S.map((s) => s.hi))), ticks;
      if (ratio) {
        const KAND = [0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 10, 20];
        vlo /= 1.1; vhi *= 1.1; ticks = KAND.filter((c) => c >= vlo - 1e-9 && c <= vhi + 1e-9);
        if (ticks.length < 3) ticks = [vlo, nullv, vhi].sort((a, b) => a - b).filter((t, i, a) => !i || t > a[i - 1] * 1.05);
      } else { const n2 = GS.nice(vlo - (vhi - vlo) * 0.05, vhi + (vhi - vlo) * 0.05, 6); vlo = n2[0]; vhi = n2[1]; ticks = GS.ticks(vlo, vhi, 6); }
      const xs = (v) => px0 + (tr(GS.clamp(v, vlo, vhi)) - tr(vlo)) / (tr(vhi) - tr(vlo)) * (px1 - px0), ft = (t) => GS.fmt(t, ratio ? (Math.abs(t - Math.round(t)) < 1e-9 ? 0 : Math.abs(t * 10 - Math.round(t * 10)) < 1e-9 ? 1 : 2) : GS.decFor(ticks));
      ticks = duennen(ticks, xs, ft, sm, T, nullv);
      /* Zeilen */
      const ksH = kernHoehe(B, true), hy = box.y + ksH, ry0 = hy + sm * 1.5 + 12, richtung = !!(B.f('links', '') || B.f('rechts', '')), unten = sm * 1.7 + (richtung ? sm * 1.5 : 0) + 8;
      const rh = Math.min(66, (box.y + box.h - unten - ry0) / (k + 1.7)), yD = ry0 + k * rh + rh * 0.85, dh = Math.min(rh * 0.38, 22), axY = yD + dh + rh * 0.45;
      const qmax = Math.min(rh * 0.78, 44), wmax = GS.max(S.map((s) => s.anteil)), seite = (s) => Math.max(9, qmax * Math.sqrt(s.anteil / wmax));
      const plan = B.plan, std = plan === 'std', zeile = plan === 'zeile', stS = (i) => (std ? 1 : zeile ? i + 1 : 0), stP = std ? 2 : zeile ? k + 1 : 0, stH = std ? 3 : zeile ? k + 2 : 0;
      if (std) ['Studien', 'Gepoolter Effekt', 'Heterogenität'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      if (zeile) { S.forEach((s, i) => B.schritt(i + 1, s.nm)); B.schritt(k + 1, B.t('Gepoolter Effekt')); B.schritt(k + 2, B.t('Heterogenität')); }
      B.schritt(0, B.t('Achse und Nulllinie'));
      /* Kopfzeile, Achse, Nulllinie */
      [['Studie', box.x, 'start'], ['Effekt (95-%-KI)', wx - wW - 14, 'end'], ['Gewicht', wx, 'end']].forEach((h, i) => B.text({ id: 'kopf:' + i, role: 'achse', x: h[1], y: hy, anchor: h[2], text: B.t(h[0]), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' }));
      B.line({ id: 'kopfl', role: 'achse', x1: box.x, y1: hy + sm * 1.5, x2: wx, y2: hy + sm * 1.5, stroke: 'lineStrong', sw: 1.5, st: 0, dim: false, ef: 'einblenden' });
      /* Band des gepoolten Intervalls (liegt unter den Studien) */
      B.rect({ id: 'pband', x: xs(Plo), y: ry0, w: Math.max(2, xs(Phi_) - xs(Plo)), h: yD - ry0 - dh, fill: GS.mix(T.c.primary, T.c.bg, 0.86), st: stH, ord: 0, ef: 'einblenden', dim: false, tip: GS.tip(B.t('Intervall des gepoolten Effekts'), [B.t('{a} bis {b}', { a: GS.fmt(Plo, decA), b: GS.fmt(Phi_, decA) })]) });
      B.line({ id: 'basis', role: 'achse', x1: px0, y1: axY, x2: px1, y2: axY, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      ticks.forEach((t, i) => { B.line({ id: 'xt:m' + i, role: 'achse', x1: xs(t), y1: axY, x2: xs(t), y2: axY + 6, stroke: 'line', sw: 2, st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'xt:' + i, role: 'achse', x: xs(t), y: axY + 10, anchor: 'middle', text: ft(t), size: sm, weight: Math.abs(t - nullv) < 1e-9 ? 700 : 400, color: Math.abs(t - nullv) < 1e-9 ? 'text' : 'muted', st: 0, dim: false, ef: 'einblenden' }); });
      B.line({ id: 'null', role: 'referenz', x1: xs(nullv), y1: ry0 - 4, x2: xs(nullv), y2: axY, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'zeichnen' });
      if (richtung) {
        const yR = axY + sm * 1.7, xn = xs(nullv);
        if (B.f('links', '')) B.text({ id: 'ri:l', x: xn - 12, y: yR, anchor: 'end', maxW: xn - px0 + nameW - 12, text: B.f('links', ''), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
        if (B.f('rechts', '')) B.text({ id: 'ri:r', x: xn + 12, y: yR, maxW: wx - xn - 12, text: B.f('rechts', ''), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
      }
      if (ein) GS.achsTitel(B, ein, px1, axY + 10, { id: 'xtitel', anchor: 'end' });
      /* Studien */
      S.forEach((s, i) => {
        const cy = ry0 + i * rh + rh / 2, q = seite(s), base = { st: stS(i), ord: zeile ? 0 : i, kat: s.nm, grp: 's' + i };
        const tipp = GS.tip(s.nm, [B.t('Effekt: {v}', { v: fz(s.e, decA, ein) }), B.t('95-%-KI: {a} bis {b}', { a: GS.fmt(s.lo, decA), b: GS.fmt(s.hi, decA) }), B.t('Gewicht: {w} ({m})', { w: pz(s.anteil, 1), m: modellName })]);
        B.text(Object.assign({ id: 'sn:' + i, x: box.x, y: cy, vAnchor: 'middle', maxW: nameW - 18, text: s.nm, size: lab, color: 'text', ef: 'einblenden', maxLines: 1, bind: D.cellBind(s.r, B, 'studie') }, base));
        B.line(Object.assign({ id: 'ci:' + i, x1: xs(s.lo), y1: cy, x2: xs(s.hi), y2: cy, stroke: 'text', sw: 2.5, ef: 'zeichnen', dl: 0.1, tip: tipp }, base));
        B.rect(Object.assign({ id: 'q:' + i, x: xs(s.e) - q / 2, y: cy - q / 2, w: q, h: q, fill: 'primary', ef: 'wachsen', wvon: 0, dl: 0.3, tip: tipp, bind: D.cellBind(s.r, B, 'effekt') }, base));
        B.text(Object.assign({ id: 'se:' + i, x: wx - wW - 14, y: cy, anchor: 'end', vAnchor: 'middle', text: etext(s.e, s.lo, s.hi), size: lab, color: 'text', ef: 'einblenden', dl: 0.35 }, base));
        B.text(Object.assign({ id: 'sw:' + i, x: wx, y: cy, anchor: 'end', vAnchor: 'middle', text: pz(s.anteil, 1), size: lab, color: 'muted', ef: 'einblenden', dl: 0.35 }, base));
      });
      /* Gepoolter Effekt: die Quadrate ziehen sich zur Raute zusammen */
      const raute = [[xs(Plo), yD], [xs(P), yD - dh], [xs(Phi_), yD], [xs(P), yD + dh]];
      const ptip = GS.tip(pName, [B.t('Effekt: {v}', { v: fz(P, decA, ein) }), B.t('95-%-KI: {a} bis {b}', { a: GS.fmt(Plo, decA), b: GS.fmt(Phi_, decA) }), 'I² = ' + pz(I2, 0) + ', τ² = ' + GS.fmt(tau2, 3), B.t('Q = {q} bei {d} Freiheitsgraden', { q: GS.fmt(Q, 2), d: df })]);
      B.line({ id: 'trenn', role: 'achse', x1: box.x, y1: yD - rh * 0.62, x2: wx, y2: yD - rh * 0.62, stroke: 'lineStrong', sw: 1.5, st: stP, ord: 0, ef: 'einblenden', dim: false });
      if (plan === 'alles') B.poly({ id: 'raute', pts: raute, fill: 'text', stroke: null, st: 0, tip: ptip });
      else S.forEach((s, i) => { const cy = ry0 + i * rh + rh / 2, q = seite(s), x = xs(s.e);
        B.poly({ id: 'rz:' + i, pts: [[x - q / 2, cy - q / 2], [x + q / 2, cy - q / 2], [x + q / 2, cy + q / 2], [x - q / 2, cy + q / 2]], fill: T.c.primary, stroke: null, st: stP, ord: 0, ef: 'sofort', zv: { [stP]: { pts: raute, fill: T.c.text } }, zvdl: 0.1 + i * 0.07, tip: ptip, dim: false }); });
      const pd = 0.95 + k * 0.07;
      B.line({ id: 'pl', role: 'referenz', x1: xs(P), y1: ry0, x2: xs(P), y2: yD - dh, stroke: 'primary', sw: 2, dash: 'fein', st: stP, ord: 1, ef: 'zeichnen', dl: pd, dim: false });
      B.text({ id: 'pn', x: box.x, y: yD, vAnchor: 'middle', maxW: nameW - 18, text: pName, size: lab, weight: 700, color: 'text', st: stP, ord: 1, ef: 'einblenden', dl: pd - 0.4, maxLines: 1 });
      B.text({ id: 'pe', x: wx - wW - 14, y: yD, anchor: 'end', vAnchor: 'middle', text: etext(P, Plo, Phi_), size: lab, weight: 700, color: 'text', st: stP, ord: 1, ef: 'einblenden', dl: pd });
      B.text({ id: 'pw', x: wx, y: yD, anchor: 'end', vAnchor: 'middle', text: GS.mitEinheit('100', '%'), size: lab, weight: 700, color: 'text', st: stP, ord: 1, ef: 'einblenden', dl: pd });
      /* Aussage */
      const nullIn = Plo <= nullv && Phi_ >= nullv, nGleich = S.filter((s) => (P < nullv ? s.e < nullv : s.e > nullv)).length;
      const wirkung = ratio ? B.t(P < 1 ? 'im Mittel {p} weniger' : 'im Mittel {p} mehr', { p: GS.mitEinheit(GS.fmt(Math.abs(1 - P) * 100, 0), '%') }) : B.t('im Mittel {p}', { p: fzS(P, decA, ein) });
      kernsatz(B, { st: stH, ord: 1, zahl: GS.fmt(P, decA), tip: ptip,
        text: B.t(nullIn ? '{art}, {w}; 95-%-KI {a} bis {b}, schließt {n} (kein Effekt) ein' : '{art}, {w}; 95-%-KI {a} bis {b}, schließt {n} (kein Effekt) aus', { art: B.t(ratio ? 'gepooltes Verhältnis' : 'gepoolter Effekt'), w: wirkung, a: GS.fmt(Plo, decA), b: GS.fmt(Phi_, decA), n: GS.fmt(nullv) }),
        sub: B.t('Heterogenität {h}: I² = {i}, τ² = {t}. {g} von {k} Studien zeigen in dieselbe Richtung; {m}', { h: hetWort, i: pz(I2, 0), t: GS.fmt(tau2, tau2 < 0.01 ? 4 : 3), g: nGleich, k, m: B.t(fest ? 'Modell mit festen Effekten.' : 'Modell mit zufälligen Effekten nach DerSimonian-Laird.') }) });
    }
  });

  /* ================================================================ 193 Simulierte Pfade mit Schwelle (Monte-Carlo) */
  GS.modul({
    key: 'pfadbuendel', gruppe: 'verteilung', name: 'Simulierte Pfade mit Schwelle (Monte-Carlo)', symbol: 'abwaegung',
    kurz: 'Viele simulierte Verläufe aus Startwert, Trend und Schwankung, dazu das Band, in dem 80 % der Pfade liegen. Gezählt wird, wie viele Pfade eine Schwelle reißen und wann; anders als der Szenariofächer zeigt es Einzelpfade und eine Wahrscheinlichkeit.',
    daten: { spalten: [{ k: 'pfad', label: 'Pfad (optional, eigene Pfade)', typ: 'text' }, { k: 'zeit', label: 'Zeitpunkt', typ: 'zahl' }, { k: 'wert', label: 'Wert', typ: 'zahl' }] },
    felder: [{ k: 'start', typ: 'zahl', label: 'Startwert', std: 100 }, { k: 'drift', typ: 'zahl', label: 'Trend je Periode in %', std: 0.5 }, { k: 'vola', typ: 'zahl', label: 'Schwankung je Periode in % (Volatilität)', std: 5 },
      { k: 'perioden', typ: 'zahl', label: 'Anzahl der Perioden', std: 24 }, { k: 'anzahl', typ: 'auswahl', label: 'Anzahl der Pfade', std: '100', opt: [['50', '50 Pfade'], ['100', '100 Pfade'], ['200', '200 Pfade']] },
      { k: 'schwelle', typ: 'zahl', label: 'Schwelle', std: '' }, { k: 'richtung', typ: 'auswahl', label: 'Kritisch ist', std: 'unter', opt: [['unter', 'ein Wert unter der Schwelle'], ['ueber', 'ein Wert über der Schwelle']] },
      { k: 'zeitEinheit', typ: 'text', label: 'Zeiteinheit', std: 'Monate' }, F.startwert(11), F.einheit, F.dec],
    plaene: [['std', 'Start, Pfade, Band, Treffer, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Jeder fünfte simulierte Verlauf fällt binnen zwei Jahren unter 90 %', untertitel: 'Simulierte Deckungsquote des Pensionsvermögens in % über 24 Monate, 100 Pfade', quelle: 'Eigene Simulation mit Trend 0,4 % und Schwankung 3 % je Monat, Beispieldaten',
      felder: { start: 104, drift: 0.4, vola: 3, perioden: 24, anzahl: '100', schwelle: 90, richtung: 'unter', zeitEinheit: 'Monate', einheit: '%', startwert: 60 },
      daten: { spalten: [{ k: 'pfad', label: 'Pfad (optional)', typ: 'text' }, { k: 'zeit', label: 'Monat', typ: 'zahl' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], zeilen: [] }
    },
    build(g, B) {
      const T = B.T, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', ze = String(B.f('zeitEinheit', B.t('Monate'))), zeD = GS.inhalt === 'de' && /e$/.test(ze) ? ze + 'n' : ze;
      /* Eigene Pfade oder Simulation */
      const rows = B.zeilen({ pflicht: ['zeit', 'wert'] }), eigNamen = [];
      rows.forEach((r) => { const k = leer(r.pfad) ? '1' : String(r.pfad); if (!eigNamen.includes(k)) eigNamen.push(k); });
      let X, Pf, s0, eigen = false;
      if (eigNamen.length >= 2) {
        X = Array.from(new Set(rows.map((r) => GS.num(r.zeit)))).sort((a, b) => a - b);
        Pf = eigNamen.slice(0, 300).map((nm) => { const m = new Map(rows.filter((r) => (leer(r.pfad) ? '1' : String(r.pfad)) === nm).map((r) => [GS.num(r.zeit), GS.num(r.wert)])); let last = null; return X.map((x) => { if (m.has(x)) last = m.get(x); return last; }); }).filter((p) => p.every((v) => v != null));
        if (Pf.length < 2) return B.warnung('Eigene Pfade brauchen Werte zu allen Zeitpunkten, beginnend beim ersten.');
        s0 = mittel(Pf.map((p) => p[0])); eigen = true;
      } else {
        if (rows.length) B.warnung('Eigene Pfade brauchen mindestens zwei Pfadnamen in der Spalte „Pfad“; gezeigt wird die Simulation.');
        if (!(B.fn('start', 100) > 0)) return B.warnung('Der Startwert muss über 0 liegen: Die Simulation rechnet mit prozentualen Veränderungen.');
        const n = GS.clamp(Math.round(B.fn('perioden', 24)), 2, 240), N = GS.clamp(+B.f('anzahl', '100') || 100, 10, 300), mu = B.fn('drift', 0.5) / 100, sig = Math.abs(B.fn('vola', 5)) / 100, z = normal(zufall(B.fn('startwert', 11)));
        s0 = B.fn('start', 100); X = GS.range(n + 1);
        Pf = GS.range(N).map(() => { let v = s0; const p = [v]; for (let t = 1; t <= n; t++) { v *= Math.exp(mu - sig * sig / 2 + sig * z()); p.push(v); } return p; });
      }
      const N = Pf.length, nT = X.length, hatS = !leer(B.f('schwelle', '')), sw = B.fn('schwelle', 0), unter = B.f('richtung', 'unter') !== 'ueber', krit = (v) => (unter ? v < sw : v > sw);
      /* Quantilband 10/50/90 je Zeitpunkt */
      const Qt = X.map((x, t) => { const s = Pf.map((p) => p[t]).sort((a, b) => a - b); return [quantil(s, 0.1), quantil(s, 0.5), quantil(s, 0.9)]; });
      /* Erster Schwellentreffer je Pfad, linear zwischen den Zeitpunkten eingepasst */
      Pf.forEach((p, i) => { p.i = i; p.hit = null; if (!hatS || krit(p[0])) { if (hatS && krit(p[0])) p.hit = { t: X[0], v: p[0] }; return; }
        for (let t = 1; t < nT; t++) if (krit(p[t])) { const f = (p[t - 1] - sw) / ((p[t - 1] - p[t]) || 1e-9); p.hit = { t: X[t - 1] + (X[t] - X[t - 1]) * GS.clamp(f, 0, 1), v: sw }; break; } });
      const hits = Pf.filter((p) => p.hit), tMed = hits.length ? quantil(hits.map((p) => p.hit.t).sort((a, b) => a - b), 0.5) : null, endKrit = hatS ? Pf.filter((p) => krit(p[nT - 1])).length / N : 0;
      let ylo = GS.min(Pf.map((p) => GS.min(p))), yhi = GS.max(Pf.map((p) => GS.max(p))); if (hatS) { ylo = Math.min(ylo, sw); yhi = Math.max(yhi, sw); }
      const nice = GS.nice(ylo, yhi, 6); ylo = nice[0]; yhi = nice[1];
      const dec = decSpanne(B, yhi - ylo), qe = Qt[nT - 1];
      /* Aufteilung */
      const ksH = kernHoehe(B, true), yt = GS.ticks(ylo, yhi, 6), fy = (t) => GS.fmt(t, GS.decFor(yt)), tickW = GS.max(yt.map((t) => GS.textW(fy(t), sm, 400, T))) + 24;
      const bandLab = [[B.t('90-%-Quantil'), qe[2]], [B.t('Median'), qe[1]], [B.t('10-%-Quantil'), qe[0]]], rechts = Math.max(GS.max(bandLab.map((b) => GS.textW(b[0] + ' ' + fz(b[1], dec, ein), lab, 700, T))), hatS ? Math.max(GS.textW(B.t('{n} Pfade reißen sie', { n: hits.length }), sm, 700, T), GS.textW(B.t('Schwelle {v}', { v: fz(sw, dec, ein) }), sm, 700, T)) : 0) + 34;
      const x0 = box.x + tickW, x1 = box.x + box.w - rechts, top = box.y + ksH + sm * 1.8, bot = box.y + box.h - sm * 1.7 - sm * 1.6, xsk = GS.lin(X[0], X[nT - 1], x0, x1), ysk = GS.lin(ylo, yhi, bot, top);
      if (plan) B.schritt(0, B.t('Achsen'));
      if (plan) ['Start und Schwelle', 'Simulierte Pfade', 'Band der mittleren 80 %', 'Schwellentreffer', 'Aussage'].forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const st = (k) => (plan ? k : 0);
      yt.forEach((t, i) => B.line({ id: 'gr:' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
      GS.wertAchse(B, ysk, x0, yt, { fmt: fy, marke: false });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      const xt = GS.ticks(X[0], X[nT - 1], 8).filter((t) => t % 1 === 0 || eigen);
      GS.xWertAchse(B, xsk, bot, xt, {});
      GS.achsTitel(B, ein ? B.t('Wert in {e}', { e: ein }) : B.t('Wert'), box.x, top - sm * 1.8, { id: 'ytitel' });
      GS.achsTitel(B, B.t('Zeit in {z}', { z: zeD }), x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
      /* Band (unter den Pfaden) */
      const bandPts = X.map((x, t) => [xsk(x), ysk(Qt[t][2])]).concat(X.map((x, t) => [xsk(x), ysk(Qt[t][0])]).reverse());
      B.poly({ id: 'band', pts: bandPts, fill: GS.mix(T.c.primary, T.c.bg, 0.74), stroke: null, st: st(3), ord: 0, ef: 'aufdecken', ori: 'links', tip: GS.tip(B.t('Mittlere 80 % der Pfade'), [B.t('am Ende zwischen {a} und {b}', { a: fz(qe[0], dec, ein), b: fz(qe[2], dec, ein) })]) });
      /* Pfade: zeichnen sich gestaffelt, treten beim Band zurück, Treffer färben sich */
      const grund = GS.mix(T.c.primary, T.c.bg, 0.35), opA = N > 120 ? 0.4 : 0.55, opB = N > 120 ? 0.14 : 0.2, hitF = T.c.neg;
      Pf.slice().sort((a, b) => (a.hit ? 1 : 0) - (b.hit ? 1 : 0)).forEach((p) => {
        const pts = X.map((x, t) => [xsk(x), ysk(p[t])]), tipp = GS.tip(B.t('Pfad {n}', { n: p.i + 1 }), [B.t('Ende: {v}', { v: fz(p[nT - 1], dec, ein) })].concat(p.hit ? [B.t('Schwelle gerissen nach {t} {z}', { t: GS.fmt(p.hit.t, 1), z: zeD })] : []));
        if (plan) B.poly({ id: 'p:' + p.i, pts, stroke: grund, sw: 1.6, op: opA, st: 2, ord: p.i, ef: 'zeichnen', zv: Object.assign({ 3: { op: opB } }, p.hit ? { 4: { stroke: hitF, op: 0.75, sw: 2.2 } } : {}), zvdl: p.hit ? (p.hit.t - X[0]) / (X[nT - 1] - X[0] || 1) * 0.6 : 0, grp: p.hit ? 'treffer' : 'ohne', tip: tipp });
        else B.poly({ id: 'p:' + p.i, pts, stroke: p.hit ? hitF : grund, sw: p.hit ? 2.2 : 1.6, op: p.hit ? 0.75 : opB, st: 0, grp: p.hit ? 'treffer' : 'ohne', tip: tipp });
      });
      /* Median und Bandgrenzen */
      B.poly({ id: 'q50', pts: X.map((x, t) => [xsk(x), ysk(Qt[t][1])]), stroke: 'primaryDark', sw: 4.5, st: st(3), ord: 1, ef: 'zeichnen', dl: 0.3, cap: 'round', tip: GS.tip(B.t('Median der Pfade'), [B.t('Ende: {v}', { v: fz(qe[1], dec, ein) })]) });
      [0, 2].forEach((q) => B.poly({ id: 'q' + (q ? 90 : 10), pts: X.map((x, t) => [xsk(x), ysk(Qt[t][q])]), stroke: 'primary', sw: 1.5, st: st(3), ord: 1, ef: 'zeichnen', dl: 0.3 }));
      /* Beschriftung rechts: Band und Schwelle, ohne Überlappung */
      const ends = bandLab.map((b, i) => ({ y: ysk(b[1]), h: (i === 1 ? lab : sm) * 1.3, b, i }));
      if (hatS) ends.push({ y: ysk(sw) + sm * 0.65, h: sm * 2.6 + 4, i: 's' });
      GS.entzerren(ends, top, bot + sm);
      ends.filter((e) => e.i !== 's').forEach((e) => B.text({ id: 'bl:' + e.i, x: x1 + 14, y: e.y, vAnchor: 'middle', text: e.b[0] + ' ' + fz(e.b[1], dec, ein), size: e.i === 1 ? lab : sm, weight: e.i === 1 ? 700 : 400, color: e.i === 1 ? 'primaryDark' : 'muted', st: st(3), ord: 2, ef: 'einblenden', dl: 0.6, dim: false }));
      /* Start und Schwelle */
      B.circle({ id: 'start', cx: xsk(X[0]), cy: ysk(s0), r: 9, fill: 'text', stroke: 'bg', sw: 3, st: st(1), ord: 0, ef: 'wachsen', wvon: 0, dim: false, tip: GS.tip(B.t('Startwert'), [fz(s0, dec, ein)]) });
      /* Beschriftung des Starts über dem Bündel: freier Platz oberhalb aller Pfade im Bereich der Beschriftung, senkrechter Verbinder */
      const stTxt = B.t(eigen ? 'Start im Mittel {v}' : 'Start {v}', { v: fz(s0, dec, ein) }), stW = GS.textW(stTxt, sm, 700, T) + 14;
      let vmax = -Infinity; X.forEach((x, t) => { if (xsk(x) <= x0 + stW + 16) Pf.forEach((p) => { vmax = Math.max(vmax, p[t]); }); });
      const stY = GS.clamp(Math.min(ysk(vmax) - 12, ysk(s0) - 28), top - sm * 0.6, ysk(s0) - 28);
      B.line({ id: 'startv', role: 'connector', x1: xsk(X[0]), y1: ysk(s0) - 10, x2: xsk(X[0]), y2: stY, stroke: 'text', sw: 1.5, st: st(1), ord: 0, ef: 'zeichnen', dim: false });
      B.text({ id: 'startt', x: xsk(X[0]) + 8, y: stY, vAnchor: 'middle', text: stTxt, size: sm, weight: 700, color: 'text', st: st(1), ord: 0, ef: 'einblenden', dim: false });
      if (hatS) {
        const sy = ysk(sw), e = ends.find((q) => q.i === 's'), ly = e.y - e.h / 2 + 2;
        B.line({ id: 'sl', role: 'referenz', x1: x0, y1: sy, x2: x1 + 8, y2: sy, stroke: 'text', sw: 3, dash: 'fein', st: st(1), ord: 1, ef: 'zeichnen', dim: false });
        B.text({ id: 'slt', x: x1 + 14, y: ly, text: B.t('Schwelle {v}', { v: fz(sw, dec, ein) }), size: sm, weight: 700, color: 'text', st: st(1), ord: 2, ef: 'einblenden', dim: false });
        B.text({ id: 'slh', x: x1 + 14, y: ly + sm * 1.3, text: B.tn(hits.length, '1 Pfad reißt sie', '{n} Pfade reißen sie'), size: sm, weight: 700, color: 'negText', st: st(4), ord: 0, ef: 'einblenden', dl: 0.3, dim: false });
        hits.slice().sort((a, b) => a.hit.t - b.hit.t).forEach((p, k) => B.circle({ id: 'h:' + p.i, cx: xsk(p.hit.t), cy: ysk(p.hit.v), r: 7, fill: hitF, stroke: 'bg', sw: 2, st: st(4), ord: k, ef: 'wachsen', wvon: 0, dl: 0.4, grp: 'treffer', tip: GS.tip(B.t('Pfad {n}', { n: p.i + 1 }), [B.t('reißt die Schwelle nach {t} {z}', { t: GS.fmt(p.hit.t, 1), z: zeD })]) }));
        if (tMed != null) {
          const mx = xsk(tMed), mt = B.t('Treffer im Median nach {t} {z}', { t: GS.fmt(tMed, 0), z: zeD }), mw = GS.textW(mt, sm, 700, T) + 4, rechtsVon = mx + 10 + mw <= x1;
          B.line({ id: 'tmed', role: 'referenz', x1: mx, y1: sy, x2: mx, y2: bot, stroke: 'negText', sw: 2, dash: 'fein', st: st(5), ord: 0, ef: 'zeichnen', dim: false });
          B.text({ id: 'tmedt', x: rechtsVon ? mx + 10 : mx - 10 - mw, y: bot - sm * 1.5, w: mw, align: rechtsVon ? 'left' : 'right', text: mt, size: sm, weight: 700, color: 'negText', st: st(5), ord: 1, ef: 'einblenden', dim: false, maxLines: 1 });
        }
      }
      /* Aussage */
      const bereich = B.t('80 % zwischen {a} und {b}', { a: GS.fmt(qe[0], dec), b: GS.fmt(qe[2], dec) }), zs = GS.fmt(B.fn('startwert', 11));
      if (hatS) kernsatz(B, { st: st(5), ord: 2, zahl: B.t('{a} von {b}', { a: hits.length, b: N }), farbe: hits.length ? 'negText' : 'posText',
        text: B.t(tMed != null ? (unter ? 'Pfaden fallen mindestens einmal unter {s}, im Median nach {t} {z}' : 'Pfaden steigen mindestens einmal über {s}, im Median nach {t} {z}') : (unter ? 'Pfaden fallen mindestens einmal unter {s}' : 'Pfaden steigen mindestens einmal über {s}'), { s: fz(sw, dec, ein), t: tMed != null ? GS.fmt(tMed, 0) : '', z: zeD }),
        sub: B.t(unter ? 'Am Ende liegen {p} darunter. Median am Ende {m}, {b}.' : 'Am Ende liegen {p} darüber. Median am Ende {m}, {b}.', { p: pz(endKrit, 0), m: fz(qe[1], dec, ein), b: bereich }) + (eigen ? '' : ' ' + B.t('Startwert des Zufalls {s}.', { s: zs })) });
      else kernsatz(B, { st: st(5), ord: 2, zahl: fz(qe[1], dec, ein), text: B.t('mittlerer Wert nach {d} {z}, {b}', { d: GS.fmt(X[nT - 1] - X[0]), z: zeD, b: bereich }), sub: B.t(eigen ? '{n} Pfade. Eine Schwelle macht Treffer zählbar.' : '{n} Pfade mit Startwert des Zufalls {s}. Eine Schwelle macht Treffer zählbar.', { n: N, s: zs }) });
    }
  });

  /* ================================================================ 194 Treffsicherheit von Prognosen (Kalibrierung) */
  GS.modul({
    key: 'kalibrierung', gruppe: 'verteilung', name: 'Treffsicherheit von Prognosen (Kalibrierung)', symbol: 'ziel',
    kurz: 'Prognostizierte Wahrscheinlichkeit gegen beobachtete Häufigkeit je Klasse, die Diagonale steht für perfekte Kalibrierung, Punkte nach Fallzahl. Brier-Wert mit Zerlegung in Zuverlässigkeit, Auflösung und Unsicherheit zeigt, ob ein Modell über- oder unterschätzt.',
    daten: { spalten: [{ k: 'klasse', label: 'Klasse', typ: 'text' }, { k: 'prognose', label: 'Prognose in %', typ: 'zahl' }, { k: 'beobachtet', label: 'Eingetreten in %', typ: 'zahl' }, { k: 'anzahl', label: 'Anzahl Fälle', typ: 'zahl' }] },
    felder: [{ k: 'ereignis', typ: 'text', label: 'Ereignis im Satz', std: 'das Ereignis', hilfe: 'zum Beispiel: die Kündigung' }, { k: 'zerlegung', typ: 'bool', label: 'Brier-Zerlegung zeigen', std: true }],
    plaene: [['std', 'Diagonale, Klassen, Abweichung, Brier, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Kündigungsmodell überschätzt hohe Risiken deutlich', untertitel: 'Vorhergesagte Kündigungswahrscheinlichkeit und tatsächliche Kündigungsquote je Klasse, Kundenverträge 2025', quelle: 'Kundenanalyse, Beispieldaten',
      felder: { ereignis: 'die Kündigung' },
      daten: { spalten: [{ k: 'klasse', label: 'Klasse', typ: 'text' }, { k: 'prognose', label: 'Prognose in %', typ: 'zahl' }, { k: 'beobachtet', label: 'Gekündigt in %', typ: 'zahl' }, { k: 'anzahl', label: 'Verträge', typ: 'zahl' }],
        zeilen: [['0 bis 10 %', 5, 4, 1850], ['10 bis 20 %', 15, 14, 1420], ['20 bis 30 %', 25, 23, 1080], ['30 bis 40 %', 35, 33, 820], ['40 bis 50 %', 45, 41, 610], ['50 bis 60 %', 55, 49, 450], ['60 bis 70 %', 65, 56, 330], ['70 bis 80 %', 75, 63, 240], ['80 bis 90 %', 85, 71, 160], ['90 bis 100 %', 95, 79, 90]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', ereignis = B.f('ereignis', B.t('das Ereignis')), mitZ = B.fb('zerlegung', true);
      const alle = B.zeilen(), mitN = alle.some((r) => !D.fehlt(r.anzahl)); /* ohne Fallzahlen zählt jede Klasse gleich; fehlt nur eine, ist ihr Gewicht unbekannt */
      let K = alle.filter((r) => !D.fehlt(r.prognose) && !D.fehlt(r.beobachtet) && !(mitN && D.fehlt(r.anzahl))); B.luecke(alle.length - K.length); K = K.map((r) => ({ r, nm: leer(r.klasse) ? '' : String(r.klasse), f: GS.num(r.prognose), o: GS.num(r.beobachtet), n: !mitN ? 1 : Math.max(0, GS.num(r.anzahl)) })).filter((k) => k.n > 0);
      if (K.length < 2) return B.warnung('Mindestens zwei Klassen mit Prognose und beobachteter Häufigkeit nötig.');
      if (GS.max(K.map((k) => Math.max(k.f, k.o))) <= 1) K.forEach((k) => { k.f *= 100; k.o *= 100; });
      K.forEach((k) => { k.f = GS.clamp(k.f, 0, 100) / 100; k.o = GS.clamp(k.o, 0, 100) / 100; });
      K.sort((a, b) => a.f - b.f);
      /* Brier-Wert und Zerlegung nach Murphy (Prognosen je Klasse als gleich angenommen) */
      const N = GS.sum(K.map((k) => k.n)), ob = GS.sum(K.map((k) => k.n * k.o)) / N;
      const REL = GS.sum(K.map((k) => k.n * (k.f - k.o) * (k.f - k.o))) / N, RES = GS.sum(K.map((k) => k.n * (k.o - ob) * (k.o - ob))) / N, UNC = ob * (1 - ob), BS = REL - RES + UNC, BSS = UNC > 0 ? 1 - BS / UNC : 0;
      const dbar = GS.sum(K.map((k) => k.n * (k.f - k.o))) / N, kx = K.slice().sort((a, b) => Math.abs(b.f - b.o) * Math.sqrt(b.n) - Math.abs(a.f - a.o) * Math.sqrt(a.n))[0], maxAbw = Math.abs(kx.f - kx.o) * 100;
      const gut = maxAbw < 3, ueber = kx.f > kx.o, nmax = GS.max(K.map((k) => k.n)), pp = (v) => GS.mitEinheit(GS.fmt(v * 100, 0), '%');
      /* Aufteilung: quadratisches Feld links, Brier rechts */
      const ksH = kernHoehe(B, true), tick = [0, 20, 40, 60, 80, 100], tickW = GS.textW(GS.mitEinheit('100', '%'), sm, 400, T) + 22;
      const top = box.y + ksH + sm * 1.8, maxS = box.y + box.h - top - sm * 1.7 - sm * 1.6, side = Math.min(maxS, mitZ ? box.w * 0.5 : box.w - tickW - 20), x0 = box.x + tickW, x1 = x0 + side, bot = top + side;
      const xs = GS.lin(0, 1, x0, x1), ys = GS.lin(0, 1, bot, top), rmax = Math.max(14, side * 0.046), rad = (k) => Math.max(6, rmax * Math.sqrt(k.n / nmax));
      if (plan) B.schritt(0, B.t('Achsen'));
      if (plan) ['Ideale Kalibrierung', 'Klassen nach Prognose', 'Beobachtete Häufigkeit'].concat(mitZ ? ['Brier-Zerlegung'] : []).concat(['Aussage']).forEach((t, i) => B.schritt(i + 1, B.t(t)));
      const st = (k) => (plan ? k : 0), stA = plan ? (mitZ ? 5 : 4) : 0;
      tick.forEach((t, i) => { const v = t / 100;
        B.line({ id: 'gx:' + i, role: 'achse', x1: xs(v), y1: top, x2: xs(v), y2: bot, stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' });
        B.line({ id: 'gy:' + i, role: 'achse', x1: x0, y1: ys(v), x2: x1, y2: ys(v), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'yl:' + i, role: 'achse', x: x0 - 12, y: ys(v), anchor: 'end', vAnchor: 'middle', text: GS.mitEinheit(String(t), '%'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'xl:' + i, role: 'achse', x: xs(v), y: bot + 10, anchor: i === 0 ? 'start' : i === tick.length - 1 ? 'end' : 'middle', text: GS.mitEinheit(String(t), '%'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' }); });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      GS.achsTitel(B, B.t('Eingetreten in % der Fälle'), box.x, top - sm * 1.8, { id: 'ytitel' });
      GS.achsTitel(B, B.t('Prognostizierte Wahrscheinlichkeit'), x1, bot + sm * 1.75, { id: 'xtitel', anchor: 'end' });
      /* Diagonale und Bereiche */
      B.line({ id: 'diag', role: 'referenz', x1: xs(0), y1: ys(0), x2: xs(1), y2: ys(1), stroke: 'text', sw: 2.5, dash: 'fein', st: st(1), ord: 0, ef: 'zeichnen', dim: false, tip: GS.tip(B.t('Ideale Kalibrierung'), [B.t('Prognose und Häufigkeit stimmen überein')]) });
      const belegt = K.map((k) => ({ x: xs(k.f) - rad(k), y: Math.min(ys(k.o), ys(k.f)) - rad(k), w: 2 * rad(k), h: Math.abs(ys(k.o) - ys(k.f)) + 2 * rad(k) }));
      const dtw = GS.textW(B.t('Ideale Kalibrierung'), sm, 700, T) + 4, dth = sm * 1.25, frei = (b) => belegt.every((q) => b.x > q.x + q.w || b.x + b.w < q.x || b.y > q.y + q.h || b.y + b.h < q.y);
      let dpos = null; [0.62, 0.7, 0.54, 0.78, 0.46, 0.86, 0.38].some((t) => { const b = { x: xs(t) - 8 - dtw, y: ys(t) - 8 - dth, w: dtw, h: dth }; if (b.x > x0 + 6 && frei(b)) { dpos = b; return true; } return false; });
      if (!dpos) dpos = { x: xs(0.62) - 8 - dtw, y: ys(0.62) - 8 - dth };
      B.text({ id: 'diagt', x: dpos.x, y: dpos.y, text: B.t('Ideale Kalibrierung'), size: sm, weight: 700, color: 'text', st: st(1), ord: 1, ef: 'einblenden', dl: 0.5, dim: false });
      /* Bereiche beidseits der Diagonale benennen: Wort statt Farbe */
      const rw = side * 0.46, regU = ['Unterschätzt:', 'häufiger eingetreten', 'als vorhergesagt'].map((t) => B.t(t)), regO = ['Überschätzt:', 'seltener eingetreten', 'als vorhergesagt'].map((t) => B.t(t));
      B.text({ id: 'reg:u', x: xs(0) + 14, y: ys(1) + 10, w: rw, text: regU.join('\n'), size: sm, color: 'muted', st: st(1), ord: 2, ef: 'einblenden', dl: 0.6, dim: false, maxLines: 3 });
      B.text({ id: 'reg:o', x: xs(1) - 14 - rw, y: ys(0) - 10 - sm * T.font.lh * 3, w: rw, align: 'right', text: regO.join('\n'), size: sm, color: 'muted', st: st(1), ord: 2, ef: 'einblenden', dl: 0.6, dim: false, maxLines: 3 });
      /* Abweichungsstriche und Verbindungslinie liegen unter den Punkten */
      K.forEach((k, i) => B.line({ id: 'd:' + i, x1: xs(k.f), y1: ys(k.f), x2: xs(k.f), y2: ys(k.o), stroke: k === kx && !gut ? 'text' : 'lineStrong', sw: k === kx && !gut ? 4 : 3, st: st(3), ord: i, ef: 'zeichnen', dl: 0.05, kat: k.nm }));
      B.poly({ id: 'kl', pts: K.map((k) => [xs(k.f), ys(k.o)]), stroke: 'primary', sw: 3, st: st(3), ord: K.length, ef: 'zeichnen', dl: 0.6 });
      K.forEach((k, i) => {
        const tipp = GS.tip(k.nm || B.t('Klasse {n}', { n: i + 1 }), [B.t('Prognose: {v}', { v: GS.mitEinheit(GS.fmt(k.f * 100, 1), '%') }), B.t('Eingetreten: {v}', { v: GS.mitEinheit(GS.fmt(k.o * 100, 1), '%') }), B.t('Abweichung: {v} Prozentpunkte', { v: GS.fmtS((k.o - k.f) * 100, 1) }), B.tn(k.n, '1 Fall', '{n} Fälle', { n: GS.fmt(k.n) })]);
        B.circle({ id: 'k:' + i, cx: xs(k.f), cy: plan ? ys(k.f) : ys(k.o), r: rad(k), fill: 'primary', stroke: 'bg', sw: 2, op: 0.92, st: st(2), ord: i, ef: 'wachsen', wvon: 0, zv: plan ? { 3: { cy: ys(k.o) } } : undefined, zvdl: i * 0.05, kat: k.nm, tip: tipp, bind: D.cellBind(k.r, B, 'beobachtet') });
      });
      /* Die auffälligste Klasse wird umringt; ihre Zahlen stehen im Kernsatz */
      if (!gut) B.circle({ id: 'ring', cx: xs(kx.f), cy: ys(kx.o), r: rad(kx) + 7, fill: null, stroke: ueber ? 'negText' : 'text', sw: 3, st: stA, ord: 0, ef: 'zeichnen', dim: false, kat: kx.nm });
      /* Brier-Zerlegung */
      if (mitZ) {
        const px = x1 + 90, pw = Math.min(box.x + box.w - px, 760), s4 = st(4);
        if (pw >= 320) {
          let y = top - sm * 1.8;
          const t0 = B.text({ id: 'bs:k', x: px, y, w: pw, text: B.t('Brier-Wert (Brier-Score), 0 wäre perfekt'), size: sm, color: 'muted', st: s4, ord: 0, ef: 'einblenden', dim: false, maxLines: 1 }); y = t0.y + t0.h + 2;
          const t1 = B.text({ id: 'bs:v', x: px, y, text: GS.fmt(BS, 3), size: B.fs('titel'), weight: 700, color: 'title', st: s4, ord: 0, ef: 'zaehlen', zahl: { wert: BS, dec: 3 }, dim: false, tip: GS.tip(B.t('Brier-Wert'), [B.t('mittlere quadratische Abweichung von Prognose und Ausgang'), B.t('aus den Klassen berechnet')]) });
          B.text({ id: 'bs:s', x: t1.x + t1.w + 16, y: t1.y + t1.h / 2, vAnchor: 'middle', w: px + pw - t1.x - t1.w - 16, text: B.t('Verbesserung gegenüber der Basisrate {p} (Skill Score)', { p: pz(Math.max(0, BSS), 0) }), size: sm, color: 'muted', st: s4, ord: 0, ef: 'einblenden', dim: false, maxLines: 2 });
          y = t1.y + t1.h + 22;
          const Z = [[B.t('Zuverlässigkeit (Reliability)'), REL, B.t('Abstand zur Diagonale, kleiner ist besser'), T.c.neg, '+'], [B.t('Auflösung (Resolution)'), RES, B.t('Trennschärfe gegenüber der Basisrate, größer ist besser'), T.c.primary, '−'], [B.t('Unsicherheit (Uncertainty)'), UNC, B.t('Basisrate {p}, vom Modell unabhängig', { p: pz(ob, 0) }), T.c.compare, '+']];
          const vw = GS.textW('+ ' + GS.fmt(0, 3), lab, 700, T) + 12, bwM = pw - vw - 10, vmax = GS.max(Z.map((q) => q[1])) || 1, zh = (bot - y - sm * 1.6) / 3;
          Z.forEach((q, i) => {
            const yy = y + i * zh, base = { st: s4, ord: i + 1, dim: false };
            B.text(Object.assign({ id: 'bz:' + i + ':n', x: px, y: yy, w: pw, text: q[0], size: lab, weight: 700, color: 'text', ef: 'einblenden', maxLines: 1 }, base));
            B.text(Object.assign({ id: 'bz:' + i + ':h', x: px, y: yy + lab * 1.3, w: pw, text: q[2], size: sm, color: 'muted', ef: 'einblenden', maxLines: 1 }, base));
            const by = yy + lab * 1.3 + sm * 1.4 + 6, bh = Math.min(26, zh - lab * 1.3 - sm * 1.4 - 16);
            B.rect(Object.assign({ id: 'bz:' + i + ':b', x: px + vw, y: by, w: Math.max(3, bwM * q[1] / vmax), h: Math.max(8, bh), fill: q[3], ef: 'wachsen', ori: 'links', dl: 0.15 }, base));
            B.text(Object.assign({ id: 'bz:' + i + ':v', x: px, y: by + Math.max(8, bh) / 2, vAnchor: 'middle', w: vw - 10, text: q[4] + ' ' + GS.fmt(q[1], 3), size: lab, weight: 700, color: 'text', ef: 'einblenden', dl: 0.2, maxLines: 1 }, base));
          });
          B.text({ id: 'bz:f', x: px, y: bot - sm * 1.25, w: pw, text: B.t('= Brier-Wert {b} (Zuverlässigkeit − Auflösung + Unsicherheit)', { b: GS.fmt(BS, 3) }), size: sm, color: 'muted', st: s4, ord: 4, ef: 'einblenden', dim: false, maxLines: 1 });
        }
      }
      /* Aussage */
      const mittelSatz = B.t(dbar >= 0 ? 'Im Mittel liegen die Prognosen {d} Prozentpunkte über der beobachteten Häufigkeit, {n} Fälle in {k} Klassen.' : 'Im Mittel liegen die Prognosen {d} Prozentpunkte unter der beobachteten Häufigkeit, {n} Fälle in {k} Klassen.', { d: GS.fmt(Math.abs(dbar) * 100, 1), n: GS.fmt(N), k: K.length });
      if (gut) kernsatz(B, { st: stA, zahl: B.t('{v} Prozentpunkte', { v: GS.fmt(maxAbw, 1) }), farbe: 'posText', text: B.t('beträgt die größte Abweichung einer Klasse von der Diagonale: Die Prognosen sind gut kalibriert'), sub: mittelSatz });
      else kernsatz(B, { st: stA, zahl: pp(kx.o), zahlEl: { wert: kx.o * 100, dec: 0, suffix: GS.einheitSuffix('%') }, farbe: ueber ? 'negText' : 'title',
        text: B.t(kx.f >= 0.5 ? (ueber ? 'beobachtet, wo das Modell für {e} {p} vorhersagte: Hohe Wahrscheinlichkeiten werden überschätzt' : 'beobachtet, wo das Modell für {e} {p} vorhersagte: Hohe Wahrscheinlichkeiten werden unterschätzt') : (ueber ? 'beobachtet, wo das Modell für {e} {p} vorhersagte: Niedrige Wahrscheinlichkeiten werden überschätzt' : 'beobachtet, wo das Modell für {e} {p} vorhersagte: Niedrige Wahrscheinlichkeiten werden unterschätzt'), { e: ereignis, p: pp(kx.f) }), sub: mittelSatz });
    }
  });
})();
