/* vizfoo · Module: Muster im Kreis und im System (2)
   Mengen im Kreis nach Monat oder Richtung (Nightingale-Rose): gestapelte Keile mit flächentreuem Radius, Kreisstatistik mit
   mittlerer Richtung und Resultantenlänge R, stärkste Sektoren in Folge.
   Einflussmatrix nach Vester (Papiercomputer): Aktiv- und Passivsumme, Quotient Q und Produkt P, Rollen der Faktoren im Feld aus
   Strahlen gleichen Quotienten und Hyperbeln gleichen Produkts. Keine Zufallszahlen: gleiche Eingaben, gleiche Grafik. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, E = GS.E, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const pc = (f, dec) => GS.mitEinheit(GS.fmt(f * 100, dec == null ? 0 : dec), '%');
  const median = (a) => { const s = a.slice().sort((x, y) => x - y), h = s.length / 2; return !s.length ? 0 : s.length % 2 ? s[Math.floor(h)] : (s[h - 1] + s[h]) / 2; };
  /* Text auf eine Zeile der Breite w kürzen; der volle Text bleibt im Tooltip */
  const passe = (t, size, weight, w, T) => { t = String(t); if (GS.textW(t, size, weight, T) <= w - 1) return t; let s = t; while (s.length > 1 && GS.textW(s + ' …', size, weight, T) > w - 1) s = s.slice(0, -1); return s.replace(/\s+$/, '') + ' …'; };
  /* Zelle ohne Zahl (Text wie „hoch“): wird als null gezählt und gemeldet */
  const keineZahl = (v) => !leer(v) && typeof v !== 'number' && !/\d/.test(String(v));
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel Fälle, MWh, Stunden' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };

  /* ---------------------------------------------------------------- Geometrie im Kreis (Winkel in Grad, 0 = oben, im Uhrzeigersinn) */
  const pol = (cx, cy, r, a) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
  /* Bogen aus einer festen Zahl kubischer Segmente: Jeder Keil hat dieselbe Pfadstruktur, gleich welcher Radius und Winkel,
     deshalb morphen Keile per zv (nebeneinander zu gestapelt) */
  const bogen = (cx, cy, r, a0, a1, n, segs, erst) => {
    const rad = (a) => (a - 90) * Math.PI / 180, P = (a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
    const p0 = P(a0); segs.push([erst ? 'M' : 'L', p0[0], p0[1]]);
    const st = (a1 - a0) / n;
    for (let i = 0; i < n; i++) {
      const s = a0 + i * st, e = s + st, k = 4 / 3 * Math.tan((e - s) * Math.PI / 720) * r, ps = P(s), pe = P(e), ts = rad(s), te = rad(e);
      segs.push(['C', ps[0] - k * Math.sin(ts), ps[1] + k * Math.cos(ts), pe[0] + k * Math.sin(te), pe[1] - k * Math.cos(te), pe[0], pe[1]]);
    }
  };
  const keil = (cx, cy, ro, ri, a0, a1, n) => { const s = []; bogen(cx, cy, ro, a0, a1, n, s, true); bogen(cx, cy, ri, a1, a0, n, s, false); s.push(['Z']); return s; };

  /* Monate und Himmelsrichtungen erkennen (deutsch und englisch, kurz und lang) */
  const MON_KEYS = [['jan', 'januar', 'january', 'jän', 'jänner'], ['feb', 'februar', 'february'], ['mär', 'mrz', 'märz', 'mar', 'march'], ['apr', 'april'], ['mai', 'may'], ['jun', 'juni', 'june'],
    ['jul', 'juli', 'july'], ['aug', 'august'], ['sep', 'sept', 'september'], ['okt', 'oktober', 'oct', 'october'], ['nov', 'november'], ['dez', 'dezember', 'dec', 'december']];
  const MON_NAMEN = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const monatVon = (s) => { const m = /^([a-zäöü]+)/.exec(String(s).trim().toLowerCase()); return m ? MON_KEYS.findIndex((L) => L.includes(m[1])) : -1; };
  const KOMPASS = { n: 0, nord: 0, north: 0, nno: 22.5, nne: 22.5, no: 45, ne: 45, nordost: 45, northeast: 45, ono: 67.5, ene: 67.5, o: 90, e: 90, ost: 90, east: 90, oso: 112.5, ese: 112.5,
    so: 135, se: 135, südost: 135, southeast: 135, sso: 157.5, sse: 157.5, s: 180, süd: 180, south: 180, ssw: 202.5, sw: 225, südwest: 225, southwest: 225, wsw: 247.5,
    w: 270, west: 270, wnw: 292.5, nw: 315, nordwest: 315, northwest: 315, nnw: 337.5 };
  const KOMPASS8 = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
  const sektorArt = (namen) => {
    const n = namen.length, mo = namen.map(monatVon);
    if (n === 12 && mo[0] >= 0 && mo.every((m, i) => m === (mo[0] + i) % 12)) return { typ: 'monat', m0: mo[0] };
    const kb = namen.map((s) => { const k = String(s).trim().toLowerCase().replace(/[-\s.]/g, ''); return Object.prototype.hasOwnProperty.call(KOMPASS, k) ? KOMPASS[k] : null; });
    if ([4, 8, 16].includes(n) && kb.every((b) => b != null)) {
      const span = 360 / n, d = ((kb[1] - kb[0] + 540) % 360) - 180 > 0 ? 1 : -1;
      if (kb.every((b, i) => Math.abs((((b - (kb[0] + d * i * span)) % 360) + 540) % 360 - 180) < 1)) return { typ: 'kompass', b0: kb[0], d };
    }
    return { typ: 'frei' };
  };

  /* ================================================================ 241 Mengen im Kreis nach Monat oder Richtung (Nightingale-Rose) */
  GS.modul({
    key: 'rose', gruppe: 'anteile', name: 'Mengen im Kreis nach Monat oder Richtung (Nightingale-Rose)', symbol: 'lebenszyklus', schraegErlaubt: true,
    kurz: 'Gleich breite Sektoren für Monate, Stunden oder Himmelsrichtungen, je Sektor gestapelte Keile nach Kategorie mit flächentreuem Radius. Die Kreisstatistik nennt den Schwerpunkt (mittlere Richtung) und die Konzentration (Resultantenlänge R), dazu die stärksten Sektoren in Folge und je Kategorie die Saisonalität. Zeigt Zusammensetzung und Saison oder Richtung zugleich, als Windrose auch Richtung mal Stärke.',
    daten: { spalten: [{ k: 'sektor', label: 'Sektor (Monat, Stunde, Richtung)', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [
      { k: 'massstab', typ: 'auswahl', label: 'Maßstab des Radius', std: 'flaeche', opt: [['flaeche', 'Flächentreu (Radius nach der Wurzel der Summe)'], ['linear', 'Radius linear (überzeichnet große Werte)']] },
      { k: 'winkel', typ: 'zahl', label: 'Drehung in Grad', std: 0, hilfe: '0 = erster Sektor mittig oben; Himmelsrichtungen richten sich selbst nach Norden aus' },
      { k: 'richtung', typ: 'auswahl', label: 'Richtung', std: 'uhr', opt: [['uhr', 'Im Uhrzeigersinn'], ['gegen', 'Gegen den Uhrzeigersinn']] },
      { k: 'mittel', typ: 'bool', label: 'Ring für den Mittelwert je Sektor', std: true },
      { k: 'fenster', typ: 'zahl', label: 'Stärkste Sektoren in Folge', std: 3, hilfe: 'Zahl der aufeinanderfolgenden Sektoren für die Spitzenzeit, zum Beispiel 3 Monate' },
      { k: 'hebe', typ: 'text', label: 'Kategorie hervorheben', std: '', hilfe: 'Name einer Zahlenspalte; sie liegt dann innen, damit ihre Form direkt lesbar ist' },
      F.einheit, F.dec],
    plaene: [['std', 'Ringe, Kategorien nebeneinander, gestapelt, Spitze, Schwerpunkt'], ['kategorie', 'Kategorie für Kategorie gestapelt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Mehr als ein Drittel der IT-Störungen fällt in die drei Sommermonate, Hitze und Unwetter treiben die Spitze im Juli', untertitel: 'Gemeldete IT-Störungen je Monat nach Ursache, 2026', quelle: 'Servicedesk, Beispieldaten',
      felder: { fenster: 3 },
      daten: { spalten: [{ k: 'sektor', label: 'Monat', typ: 'text' }, { k: 'software', label: 'Software und Updates', typ: 'zahl' }, { k: 'bedienung', label: 'Bedienung und Zugänge', typ: 'zahl' }, { k: 'hitze', label: 'Hitze und Kühlung', typ: 'zahl' }, { k: 'unwetter', label: 'Unwetter und Strom', typ: 'zahl' }],
        zeilen: [['Jan', 24, 19, 6, 3], ['Feb', 18, 12, 5, 4], ['Mär', 17, 11, 6, 3], ['Apr', 19, 12, 8, 5], ['Mai', 16, 11, 12, 10], ['Jun', 15, 10, 22, 18],
          ['Jul', 14, 13, 31, 24], ['Aug', 13, 14, 28, 19], ['Sep', 19, 16, 15, 7], ['Okt', 21, 11, 8, 4], ['Nov', 18, 10, 6, 3], ['Dez', 16, 9, 6, 3]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), ein = D.einheit(B), plan = B.plan;
      let R = D.alleReihen(B); if (!R.length) return B.warnung('Mindestens eine Zahlenspalte nötig: je Kategorie eine Spalte mit Mengen.');
      if (R.length > 8) { B.warnung('Gezeigt werden die ersten acht Kategorien; {n} weitere bleiben unberücksichtigt.', { n: R.length - 8 }); R = R.slice(0, 8); }
      let rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      if (rows.length < 3) return B.warnung('Mindestens drei Sektoren nötig, zum Beispiel zwölf Monate oder acht Himmelsrichtungen.');
      if (rows.length > 36) { B.warnung('Gezeigt werden die ersten 36 Sektoren; {n} weitere bleiben unberücksichtigt.', { n: rows.length - 36 }); rows = rows.slice(0, 36); }
      const n = rows.length, K = R.length, namen = rows.map((r, i) => (leer(r.sektor) ? B.t('Sektor {n}', { n: i + 1 }) : String(r.sektor)));
      let neg = 0, fehl = 0, luecken = 0;
      const V = rows.map((r) => R.map((c) => { const x = r[c.k]; if (GS.fehlt(x)) { luecken++; return 0; } if (keineZahl(x)) { fehl++; return 0; } const v = GS.num(x); if (v < 0) { neg++; return 0; } return v; }));
      /* fehlende Mengen zählen in keiner Summe mit und werden gemeldet */
      B.luecke(luecken);
      if (neg) B.warnung('{n} negative Werte zählen als null: Eine Rose zeigt nur Mengen.', { n: neg });
      if (fehl) B.warnung('{n} Zellen enthalten keine Zahl und zählen als null.', { n: fehl });
      const Ssum = V.map((v) => GS.sum(v)), summe = GS.sum(Ssum);
      if (!(summe > 0)) return B.warnung('Alle Werte sind null: Die Rose bleibt leer.');
      const labels = R.map((c) => String(c.label)), hebe = D.hebeTreffer(B, B.f('hebe', ''), labels), jH = hebe ? labels.indexOf(hebe) : -1;
      /* Stapelreihenfolge von innen nach außen; eine hervorgehobene Kategorie liegt innen */
      const ord = jH >= 0 ? [jH].concat(GS.range(K).filter((j) => j !== jH)) : GS.range(K);
      const farbe = (j) => (jH < 0 || j === jH ? B.ser(R[j].i) : GS.mix(B.ser(R[j].i), T.c.bg, 0.6));
      const dec = D.dec(B, [].concat(...V)), mittel = summe / n;

      /* ---------------- Auswertung */
      let iMax = 0, iMin = 0; Ssum.forEach((v, i) => { if (v > Ssum[iMax]) iMax = i; if (v < Ssum[iMin]) iMin = i; });
      const w = GS.clamp(Math.round(B.fn('fenster', 3)) || 1, 1, n - 1);
      let wBest = -1, w0 = 0; for (let i = 0; i < n; i++) { let s = 0; for (let q = 0; q < w; q++) s += Ssum[(i + q) % n]; if (s > wBest + 1e-9) { wBest = s; w0 = i; } }
      const wAnteil = wBest / summe, wIdx = GS.range(w).map((q) => (w0 + q) % n);
      /* Kreisstatistik: Sektor i liegt bei 2πi/n; Schwerpunkt m in Sektoren (gebrochen), R = Länge des mittleren Vektors */
      const kreis = (v) => { let c = 0, s = 0; const t = GS.sum(v); v.forEach((x, i) => { const th = 2 * Math.PI * i / n; c += x * Math.cos(th); s += x * Math.sin(th); }); if (!(t > 0)) return { R: 0, m: 0, t: 0 }; let m = Math.atan2(s, c) / (2 * Math.PI) * n; if (m < 0) m += n; return { R: Math.hypot(c, s) / t, m, t }; };
      const G = kreis(Ssum), CK = R.map((c, j) => kreis(V.map((v) => v[j])));
      let jS = -1; CK.forEach((c, j) => { if (c.t > 0 && (jS < 0 || c.R > CK[jS].R)) jS = j; });
      const art = sektorArt(namen), mon = art.typ === 'monat', kom = art.typ === 'kompass', span = 360 / n;
      const dir = kom ? art.d : (B.f('richtung', 'uhr') === 'gegen' ? -1 : 1), rot = (kom ? art.b0 : 0) + B.fn('winkel', 0);
      const aS = (s) => rot + dir * s * span;
      const langName = (i) => (mon ? B.t(MON_NAMEN[(art.m0 + i) % 12]) : namen[i]);
      const ort = (m) => {
        const i = Math.round(m) % n, f = m - Math.round(m);
        if (mon) return B.t(f < -1 / 6 ? 'Anfang {m}' : f > 1 / 6 ? 'Ende {m}' : 'Mitte {m}', { m: langName(i) });
        if (kom) { const b = (((art.b0 + art.d * m * span) % 360) + 360) % 360; return B.t('{r} ({g}°)', { r: B.t(KOMPASS8[Math.round(b / 45) % 8]), g: GS.fmt(Math.round(b) % 360, 0) }); }
        if (Math.abs(f) <= 0.25) return B.t('bei {s}', { s: namen[i] });
        const a = f > 0 ? i : (i - 1 + n) % n; return B.t('zwischen {a} und {b}', { a: namen[a], b: namen[(a + 1) % n] });
      };
      const ortT = ort(G.m), wText = w > 1 ? B.t('{a} bis {b}', { a: langName(w0), b: langName((w0 + w - 1) % n) }) : langName(w0);
      const konz = (r) => B.t(r < 0.1 ? 'fast gleichmäßig' : r < 0.3 ? 'mäßig konzentriert' : r < 0.5 ? 'deutlich konzentriert' : 'stark konzentriert');
      const spitze = mittel > 0 ? Ssum[iMax] / mittel : 0;

      /* ---------------- Schritte */
      const std = plan === 'std', kat = plan === 'kategorie', mehr = K > 1, neben = std && mehr;
      let stNeben = 0, stStapel = 0, stSpitze = 0, stMitte = 0;
      if (std) { if (mehr) { stNeben = 1; stStapel = 2; stSpitze = 3; stMitte = 4; } else { stNeben = stStapel = 1; stSpitze = 2; stMitte = 3; } }
      else if (kat) { stStapel = K; stSpitze = K + 1; stMitte = K + 2; }
      const stKat = (q) => (kat ? q + 1 : stStapel), stLeg = (q) => (kat ? q + 1 : stNeben);
      if (std || kat) {
        B.schritt(0, B.t('Ringe und Sektoren'));
        if (std && mehr) { B.schritt(1, B.t('Kategorien nebeneinander')); B.schritt(2, B.t('Gestapelt zur Summe je Sektor')); }
        else if (std) B.schritt(1, B.t('Werte je Sektor'));
        else ord.forEach((j, q) => B.schritt(q + 1, labels[j]));
        B.schritt(stSpitze, w > 1 ? B.t('Stärkste {n} in Folge: {a}', { n: w, a: wText }) : B.t('Stärkster Sektor: {a}', { a: wText }));
        B.schritt(stMitte, B.t('Schwerpunkt und Konzentration'));
      }

      /* ---------------- Aufteilung: Rose links, Kennzahlen rechts (schmale Flächen: Kennzahlen darunter) */
      const lstep = n > 24 ? Math.ceil(n / 12) : 1, mitWert = lstep === 1;
      const valT = Ssum.map((v) => fz(v, dec, ein)), nameW = GS.max(namen.filter((t, s) => s % lstep === 0).map((t) => GS.textW(t, lab, 700, T))), valW = mitWert ? GS.max(valT.map((t) => GS.textW(t, sm, 700, T))) : 0;
      const blkW = Math.min(Math.max(nameW, valW) + 6, 230), blkH = Math.ceil(lab * 1.25 + (mitWert ? sm * 1.3 : 0)), off = 12, quer = box.w >= box.h * 1.4;
      const kernH0 = lab * 4.2 + 50;
      let Rm, cx, cy, P;
      if (quer) {
        Rm = Math.min((box.h - 2 * (blkH + off)) / 2, (box.w * 0.58 - 2 * (blkW + off)) / 2);
        const rW = 2 * (Rm + off + blkW), gap = 56, pw = GS.clamp(box.w - rW - gap, 360, 700), ges = rW + gap + pw, x0 = box.x + Math.max(0, (box.w - ges) / 2);
        cx = x0 + rW / 2; cy = box.y + box.h / 2; P = { x: x0 + rW + gap, y: box.y, w: Math.min(pw, box.x + box.w - (x0 + rW + gap)), h: box.h };
      } else {
        const legK = Math.ceil(K / 2) * lab * 1.55 + sm * 1.6, ph = legK + 24 + kernH0;
        Rm = Math.min((box.w - 2 * (blkW + off)) / 2, (box.h - ph - 30 - 2 * (blkH + off)) / 2);
        cx = box.x + box.w / 2; cy = box.y + blkH + off + Math.max(Rm, 60);
        const py = cy + Math.max(Rm, 60) + off + blkH + 30; P = { x: box.x, y: py, w: box.w, h: box.y + box.h - py };
      }
      Rm = Math.max(Rm, 60);
      if (Rm < 110) B.warnung('Wenig Platz: Die Rose ist sehr klein. Weniger Sektoren, kürzere Namen oder ein größeres Format wählen.');
      const Vmax = GS.max(Ssum), lin = B.f('massstab', 'flaeche') === 'linear';
      const rv = (v) => (Vmax > 0 ? (lin ? Rm * Math.max(0, v) / Vmax : Rm * Math.sqrt(Math.max(0, v) / Vmax)) : 0);
      if (lin) B.warnung('Radius linear: Große Werte wirken überproportional groß, weil die Fläche mit dem Quadrat des Radius wächst. Für faire Vergleiche „Flächentreu“ wählen.');
      /* Ringe: runde Werte, von außen nach innen ausgedünnt, damit die Beschriftungen nicht kollidieren */
      let tk = GS.ticks(0, Vmax, 4).filter((t) => t > 1e-9 && t <= Vmax * 1.0001); const tkS = [];
      tk.slice().reverse().forEach((t) => { if (!tkS.length || rv(tkS[tkS.length - 1]) - rv(t) >= sm * 1.5) tkS.push(t); }); tk = tkS.reverse();
      const tdec = GS.decFor(tk);
      /* Beschriftung der Ringe auf der Grenze mit den schwächsten Nachbarn */
      let gi = 0, gv = Infinity; for (let s = 0; s < n; s++) { const v = Math.max(Ssum[s], Ssum[(s + 1) % n]); if (v < gv - 1e-9) { gv = v; gi = s; } }
      const aGap = aS(gi + 0.5), nseg = Math.max(1, Math.ceil(span / 90)), wq = span / K;

      /* ---------------- Raster */
      for (let s = 0; s < n; s++) { const p = pol(cx, cy, Rm, aS(s - 0.5)); B.line({ id: 'sp:' + s, x1: cx, y1: cy, x2: p[0], y2: p[1], stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster', ef: 'einblenden' }); }
      tk.forEach((t, i) => B.circle({ id: 'ring:' + i, cx, cy, r: rv(t), fill: null, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' }));

      /* ---------------- Keile: nebeneinander (std, Schritt 1) und gestapelt (zv), je Sektor im Uhrzeigersinn */
      const idsS = GS.range(n).map(() => []), lage = GS.range(n).map(() => ({}));
      for (let s = 0; s < n; s++) {
        const a0 = aS(s) - span / 2, a1 = aS(s) + span / 2; let cum = 0;
        ord.forEach((j, q) => {
          const v = V[s][j], c0 = cum, c1 = cum + v; cum = c1; lage[s][j] = [c0, c1];
          const segS = keil(cx, cy, rv(c1), rv(c0), a0, a1, nseg), qa = dir > 0 ? q : K - 1 - q, id = 'k:' + s + ':' + j;
          const tip = GS.tip(B.t('{s}: {k}', { s: namen[s], k: labels[j] }), [fz(v, dec, ein), Ssum[s] > 0 ? B.t('{p} des Sektors', { p: pc(v / Ssum[s]) }) : null, CK[j].t > 0 ? B.t('{p} der Kategorie über alle Sektoren', { p: pc(v / CK[j].t) }) : null]);
          B.path({ id, segs: neben ? keil(cx, cy, rv(v), 0, a0 + qa * wq, a0 + (qa + 1) * wq, nseg) : segS, fill: farbe(j), stroke: T.c.bg, sw: n > 24 ? 1 : 1.5,
            st: neben ? stNeben : stKat(q), ord: s, ef: 'wachsen', ori: 'mitte', wvon: 0, ankerX: cx, ankerY: cy, zv: neben ? { [stStapel]: { segs: segS } } : undefined, zvdl: neben ? s * 0.03 : undefined,
            grp: 'k' + j, kat: labels[j], tip, bind: D.cellBind(rows[s], B, R[j].k) });
          idsS[s].push(id);
        });
      }
      /* Ringe über den Keilen in Hintergrundfarbe: Werte lassen sich auch innerhalb der Keile ablesen */
      tk.forEach((t, i) => B.circle({ id: 'ringh:' + i, cx, cy, r: rv(t), fill: null, stroke: 'bg', sw: 1.2, op: 0.6, st: 0, dim: false, role: 'raster', ef: 'einblenden' }));
      /* Nummer der Kategorie im größten Keil (zusätzlich zur Farbe) */
      ord.forEach((j, q) => {
        let sb = -1, best = 0;
        for (let s = 0; s < n; s++) { const [c0, c1] = lage[s][j], d = rv(c1) - rv(c0), mid = (rv(c0) + rv(c1)) / 2, bo = mid * span * Math.PI / 180, sc = Math.min(d, bo); if (sc > best) { best = sc; sb = s; } }
        if (sb < 0 || best < sm * 1.35) return;
        const [c0, c1] = lage[sb][j], p = pol(cx, cy, (rv(c0) + rv(c1)) / 2, aS(sb));
        B.text({ id: 'kn:' + j, x: p[0] - 22, y: p[1] - sm * 0.7, w: 44, h: sm * 1.4, text: String(q + 1), size: sm, weight: 700, color: GS.auf(farbe(j), T), align: 'center', va: 'middle', st: stKat(q), ord: n + 3, ef: 'einblenden', dl: 0.2, grp: 'k' + j, kat: labels[j] });
      });
      /* Beschriftung der Ringe; ein Ringwert dicht am Mittelwert weicht dessen Beschriftung */
      const rMit = rv(mittel), mitAn = B.fb('mittel', true), mT = B.t('Mittel {v}', { v: GS.fmt(mittel, dec) }), mW = GS.textW(mT, sm, 700, T) + 12, mP = pol(cx, cy, rMit, aGap);
      const mBox = { x: mP[0] - mW / 2 - 3, y: mP[1] - sm * 0.65 - 3, w: mW + 6, h: sm * 1.3 + 6 };
      tk.forEach((t, i) => {
        const p = pol(cx, cy, rv(t), aGap), tt = fz(t, tdec, ''), tw = GS.textW(tt, sm, 400, T) + 12;
        const nah = mitAn && !S.frei([mBox], { x: p[0] - tw / 2, y: p[1] - sm * 0.65, w: tw, h: sm * 1.3 }); if (nah && plan === 'alles') return;
        B.text({ id: 'ring:' + i + ':t', x: p[0] - tw / 2, y: p[1] - sm * 0.65, w: tw, h: sm * 1.3, text: tt, size: sm, color: 'muted', fill: T.c.bg, rx: 3, align: 'center', va: 'middle', st: 0, dim: false, role: 'achse', ef: 'einblenden', aus: nah ? stStapel : undefined });
      });
      if (mitAn) {
        const tipM = GS.tip(B.t('Mittelwert je Sektor'), [fz(mittel, dec + 1, ein), B.t('Sektoren außerhalb des Rings liegen über dem Mittel.')]);
        B.circle({ id: 'mittel', cx, cy, r: rMit, fill: null, stroke: 'text', sw: 2, dash: 'dash', st: stStapel, ord: n + 1, dim: false, role: 'referenz', ef: 'einblenden', tip: tipM });
        B.text({ id: 'mittel:t', x: mP[0] - mW / 2, y: mP[1] - sm * 0.65, w: mW, h: sm * 1.3, text: mT, size: sm, weight: 700, color: 'text', fill: T.c.bg, rx: 3, align: 'center', va: 'middle', st: stStapel, ord: n + 2, dim: false, role: 'referenz', ef: 'einblenden', tip: tipM });
      }

      /* ---------------- Sektornamen außen, Summen darunter */
      for (let s = 0; s < n; s++) {
        if (s % lstep) continue;
        const a = aS(s), [px, py] = pol(cx, cy, Rm + off, a), si = Math.sin(a * Math.PI / 180), co = Math.cos(a * Math.PI / 180);
        const al = Math.abs(si) < 0.3 ? 'center' : si > 0 ? 'left' : 'right', x = al === 'center' ? px - blkW / 2 : al === 'left' ? px : px - blkW;
        const y = py - blkH / 2 - (blkH / 2 + 2) * GS.clamp(co / 0.6, -1, 1), hl = s === iMax || wIdx.includes(s), rang = Ssum.filter((v) => v > Ssum[s]).length + 1;
        const tip = GS.tip(namen[s], [B.t('Summe {v}', { v: valT[s] }), B.t('{p} der Gesamtsumme', { p: pc(Ssum[s] / summe, 1) }), B.t('Rang {r} von {n}', { r: rang, n })]);
        B.text({ id: 'sn:' + s, x, y, w: blkW, h: lab * 1.25, text: passe(namen[s], lab, hl ? 700 : 400, blkW, T), size: lab, weight: hl ? 700 : 400, color: hl ? 'text' : 'muted', align: al, va: 'middle', maxLines: 1, st: 0, ord: s, ef: 'einblenden', kat: namen[s], tip, bind: D.cellBind(rows[s], B, 'sektor') });
        if (mitWert) B.text({ id: 'sv:' + s, x, y: y + lab * 1.25, w: blkW, h: sm * 1.3, text: valT[s], size: sm, weight: s === iMax ? 700 : 400, color: s === iMax ? 'text' : 'muted', align: al, va: 'middle', maxLines: 1, st: stStapel, ord: n + 2, ef: 'zaehlen', zahl: D.zahl(Ssum[s], dec, ein), dl: 0.3, tip });
      }

      /* ---------------- Spitzenzeit: Umriss der stärksten Sektoren in Folge */
      const fs = [['M', cx, cy]]; wIdx.forEach((s) => bogen(cx, cy, rv(Ssum[s]), aS(s) - dir * span / 2, aS(s) + dir * span / 2, nseg, fs, false)); fs.push(['Z']);
      B.path({ id: 'fenster', segs: fs, fill: null, stroke: 'text', sw: 4, st: stSpitze, ord: 0, ef: 'zeichnen', dim: false, role: 'referenz',
        tip: GS.tip(wText, [B.t('Summe {v}', { v: fz(wBest, dec, ein) }), B.t('{p} der Gesamtsumme', { p: pc(wAnteil, 1) })]) });
      if (std || kat) B.hebe(stSpitze, ['fenster'].concat(...wIdx.map((s) => idsS[s]), wIdx.map((s) => 'sn:' + s), wIdx.map((s) => 'sv:' + s)));

      /* ---------------- Schwerpunkt: Pfeil der mittleren Richtung, Länge nach R */
      const aM = aS(G.m), L = G.R * Rm;
      const tipP = GS.tip(B.t('Schwerpunkt: {m}', { m: ortT }), [B.t('Resultantenlänge R = {r}, {w}', { r: GS.fmt(G.R, 2), w: konz(G.R) }), B.t('Pfeillänge: R mal Radius (Rand = 1)')]);
      if (L > 16) {
        const q = pol(cx, cy, L, aM), qr = pol(cx, cy, Rm + off * 0.5, aM);
        B.line({ id: 'pfeil:r', x1: cx, y1: cy, x2: qr[0], y2: qr[1], stroke: 'text', sw: 2, dash: 'dash', st: stMitte, ord: 0, ef: 'zeichnen', dim: false, role: 'referenz', tip: tipP });
        B.line({ id: 'pfeil:h', x1: cx, y1: cy, x2: q[0], y2: q[1], stroke: 'bg', sw: 11, arrow: 'end', st: stMitte, ord: 0, ef: 'zeichnen', dim: false });
        B.line({ id: 'pfeil', x1: cx, y1: cy, x2: q[0], y2: q[1], stroke: 'text', sw: 6, arrow: 'end', st: stMitte, ord: 0, ef: 'zeichnen', dim: false, tip: tipP });
        const tt = B.t('Schwerpunkt'), tw = GS.textW(tt, sm, 700, T) + 12, th = sm * 1.3, q2 = pol(cx, cy, L + 14, aM), si = Math.sin(aM * Math.PI / 180), co = Math.cos(aM * Math.PI / 180);
        const lx = q2[0] - tw / 2 + (tw / 2 + 4) * GS.clamp(si / 0.5, -1, 1), ly = q2[1] - th / 2 - (th / 2 + 4) * GS.clamp(co / 0.5, -1, 1);
        B.text({ id: 'pfeil:t', x: lx, y: ly, w: tw, h: th, text: tt, size: sm, weight: 700, color: 'text', fill: T.c.bg, rx: 3, align: 'center', va: 'middle', st: stMitte, ord: 1, ef: 'einblenden', dl: 0.5, dim: false, tip: tipP });
      }
      B.circle({ id: 'zentrum', cx, cy, r: 8, fill: 'text', stroke: 'bg', sw: 2, st: stMitte, ord: 0, ef: 'wachsen', wvon: 0, dim: false, tip: tipP });

      /* ---------------- Kennzahlen: Legende mit Nummern, Kennzahlen, Kernsatz */
      const base = { dim: false, ef: 'einblenden' }, sw0 = Math.round(lab * 1.15), rowH = Math.round(lab * 1.55);
      const kernZahl = pc(wAnteil), big = B.fs(GS.FS.zahl);
      const kernText0 = !mehr ? B.t(mon ? 'der Jahressumme fallen in {a}. Schwerpunkt {m}, Konzentration R = {r}.' : 'der Summe entfallen auf {a}. Schwerpunkt {m}, Konzentration R = {r}.', { a: wText, m: ortT, r: GS.fmt(G.R, 2) })
        : B.t(mon ? 'der Jahressumme fallen in {a}. Schwerpunkt {m}, am stärksten saisonal: {k} (R = {r}).' : 'der Summe entfallen auf {a}. Schwerpunkt {m}, am stärksten gebündelt: {k} (R = {r}).', { a: wText, m: ortT, k: labels[jS], r: GS.fmt(CK[jS].R, 2) })
      const kernText = kernText0.replace(/R = /g, 'R\u00A0=\u00A0');
      const kern = (x, y, wK, unten) => {
        const pad = 22, zw = GS.textW(kernZahl, big, 700, T) + 4, tw = wK - 2 * pad - zw - 20, th = B.mass(kernText, lab, 700, tw).h, h = Math.max(big * 1.25, th) + 2 * pad, yy = unten ? y - h : y;
        const b = Object.assign({}, base, { st: stMitte });
        B.rect(Object.assign({}, b, { id: 'kern:f', x, y: yy, w: wK, h, fill: 'panel2', stroke: 'primary', sw: 2, rx: 4 }));
        B.text(Object.assign({}, b, { id: 'kern:z', x: x + pad, y: yy + h / 2 - big * 0.62, w: zw, h: big * 1.24, text: kernZahl, size: big, weight: 700, color: 'title', va: 'middle', maxLines: 1, ef: 'zaehlen', zahl: { wert: wAnteil * 100, dec: 0, suffix: GS.einheitSuffix('%') }, ord: 1,
          tip: GS.tip(wText, [B.t('{a} von {b}', { a: fz(wBest, dec, ein), b: fz(summe, dec, ein) })]) }));
        B.text(Object.assign({}, b, { id: 'kern', x: x + pad + zw + 20, y: yy + pad, w: tw, h: h - 2 * pad, text: kernText, size: lab, weight: 700, color: 'text', va: 'middle', ord: 2, dl: 0.15 }));
        return h;
      };
      const kopfR = 'R', sumW = Math.max(GS.textW(B.t('Summe'), sm, 700, T), GS.max(ord.map((j) => GS.textW(fz(CK[j].t, dec, ein), lab, 700, T)))) + 8, rW = GS.max(ord.map((j) => GS.textW(GS.fmt(CK[j].R, 2), sm, 700, T))) + 8;
      const legende = (x, y, wL, spalten) => {
        const cw = (wL - (spalten - 1) * 36) / spalten, proS = Math.ceil(K / spalten);
        B.text(Object.assign({}, base, { id: 'lg:h', x, y, w: wL - (spalten === 1 ? sumW + rW + 30 : 0), text: B.t('Kategorien von innen nach außen'), size: sm, weight: 700, color: 'muted', maxLines: 1, st: stLeg(0), role: 'legende' }));
        if (spalten === 1) {
          B.text(Object.assign({}, base, { id: 'lg:hs', x: x + wL - rW - 22 - sumW, y, w: sumW, text: B.t('Summe'), size: sm, weight: 700, color: 'muted', align: 'right', maxLines: 1, st: stLeg(0), role: 'legende' }));
          B.text(Object.assign({}, base, { id: 'lg:hr', x: x + wL - rW, y, w: rW, text: kopfR, size: sm, weight: 700, color: 'muted', align: 'right', maxLines: 1, st: stLeg(0), role: 'legende', tip: GS.tip(B.t('Resultantenlänge R'), [B.t('0 = gleichmäßig über alle Sektoren, 1 = alles in einem Sektor')]) }));
        }
        const y0 = y + sm * 1.6;
        ord.forEach((j, rr) => {
          const q = rr, sp = Math.floor(rr / proS), zl = rr % proS, xx = x + sp * (cw + 36), cyy = y0 + zl * rowH + rowH / 2, hl = j === jH, sai = j === jS && mehr;
          const b = Object.assign({}, base, { st: stLeg(q), role: 'legende', grp: 'k' + j, legende: 'k' + j, ord: rr,
            tip: GS.tip(labels[j], [B.t('Summe {v}', { v: fz(CK[j].t, dec, ein) }), B.t('{p} der Gesamtsumme', { p: pc(CK[j].t / summe, 1) }), B.t('Schwerpunkt {m}', { m: ort(CK[j].m) }), B.t('Resultantenlänge R = {r}, {w}', { r: GS.fmt(CK[j].R, 2), w: konz(CK[j].R) })]) });
          B.rect(Object.assign({}, b, { id: 'lg:' + j + ':m', x: xx, y: cyy - sw0 / 2, w: sw0, h: sw0, rx: 3, fill: farbe(j) }));
          B.text(Object.assign({}, b, { id: 'lg:' + j + ':n', x: xx, y: cyy - sw0 / 2, w: sw0, h: sw0, text: String(q + 1), size: sm, weight: 700, color: GS.auf(farbe(j), T), align: 'center', va: 'middle', maxLines: 1 }));
          const tx = xx + sw0 + 14, tEnd = spalten === 1 ? x + wL - rW - 22 - sumW - 14 : xx + cw;
          B.text(Object.assign({}, b, { id: 'lg:' + j + ':t', x: tx, y: cyy - lab * 0.62, w: tEnd - tx, h: lab * 1.24, text: passe(labels[j], lab, hl || sai ? 700 : 400, tEnd - tx, T), size: lab, weight: hl || sai ? 700 : 400, color: 'text', va: 'middle', maxLines: 1 }));
          if (spalten === 1) {
            B.text(Object.assign({}, b, { id: 'lg:' + j + ':s', x: x + wL - rW - 22 - sumW, y: cyy - lab * 0.62, w: sumW, h: lab * 1.24, text: fz(CK[j].t, dec, ein), size: lab, weight: 700, color: 'text', align: 'right', va: 'middle', maxLines: 1, ef: 'zaehlen', zahl: D.zahl(CK[j].t, dec, ein) }));
            B.text(Object.assign({}, b, { id: 'lg:' + j + ':r', x: x + wL - rW, y: cyy - sm * 0.65, w: rW, h: sm * 1.3, text: GS.fmt(CK[j].R, 2), size: sm, weight: sai ? 700 : 400, color: sai ? 'text' : 'muted', align: 'right', va: 'middle', maxLines: 1 }));
          }
        });
        return sm * 1.6 + proS * rowH;
      };
      if (quer) {
        const hL = legende(P.x, P.y, P.w, 1);
        let yy = P.y + hL + 8;
        B.text(Object.assign({}, base, { id: 'lg:r', x: P.x, y: yy, w: P.w, text: B.t('R: Konzentration im Kreis, 0 = gleichmäßig, 1 = alles in einem Sektor'), size: sm, color: 'muted', maxLines: 2, st: stLeg(0), role: 'legende' }));
        yy += B.mass(B.t('R: Konzentration im Kreis, 0 = gleichmäßig, 1 = alles in einem Sektor'), sm, 400, P.w).h + 30;
        const kernHoehe = Math.max(big * 1.25, B.mass(kernText, lab, 700, P.w - 44 - GS.textW(kernZahl, big, 700, T) - 24).h) + 44;
        const zeilen = [
          [B.t('Spitze'), B.t('{s} mit {v}, das {f}-Fache des Mittels', { s: namen[iMax], v: valT[iMax], f: GS.fmt(spitze, 1) }), stSpitze],
          [B.t('Tief'), B.t('{s} mit {v}', { s: namen[iMin], v: valT[iMin] }), stSpitze],
          [w > 1 ? B.t('{n} in Folge', { n: w }) : B.t('Stärkster Sektor'), B.t('{a} mit {p} der Summe', { a: wText, p: pc(wAnteil) }), stSpitze],
          [B.t('Schwerpunkt'), ortT, stMitte],
          [B.t('Konzentration'), B.t('R = {r}, {w}', { r: GS.fmt(G.R, 2), w: konz(G.R) }), stMitte]];
        if (lin) zeilen.push([B.t('Maßstab'), B.t('Radius linear: große Werte wirken überproportional'), 0]);
        const lw = GS.max(zeilen.map((z) => GS.textW(z[0], sm, 400, T))) + 22, vw = P.w - lw;
        let hZ = zeilen.map((z) => Math.max(lab * 1.3, B.mass(z[1], lab, 700, vw).h) + 12); const platz = P.y + P.h - kernHoehe - 26 - yy;
        if (GS.sum(hZ) <= platz) {
          const extra = Math.min(18, (platz - GS.sum(hZ)) / zeilen.length * 0.7); hZ = hZ.map((h) => h + extra);
          zeilen.forEach((z, i) => {
            const b = Object.assign({}, base, { st: z[2], ord: i, role: 'legende' });
            if (i) B.line(Object.assign({}, b, { id: 'kz:' + i + ':l', x1: P.x, y1: yy - 6, x2: P.x + P.w, y2: yy - 6, stroke: 'line', sw: 1, role: 'tabelle' }));
            B.text(Object.assign({}, b, { id: 'kz:' + i + ':k', x: P.x, y: yy + 3, w: lw - 12, text: z[0], size: sm, color: 'muted', maxLines: 1 }));
            B.text(Object.assign({}, b, { id: 'kz:' + i, x: P.x + lw, y: yy, w: vw, text: z[1], size: lab, weight: 700, color: 'text', maxLines: 2 }));
            yy += hZ[i];
          });
        }
        kern(P.x, P.y + P.h, P.w, true);
      } else {
        legende(P.x, P.y, P.w, K > 1 ? 2 : 1);
        kern(P.x, P.y + P.h, P.w, true);
      }
    }
  });

  /* ================================================================ 242 Einflussmatrix mit Rollen der Faktoren (Papiercomputer nach Vester) */
  const ROLLEN = ['aktiv', 'kritisch', 'reaktiv', 'puffernd', 'neutral'];
  const ROLLE_SINN = { aktiv: 'Hebel: wirkt stark, wird wenig beeinflusst', kritisch: 'Beschleuniger: wirkt stark und wird stark beeinflusst', reaktiv: 'Indikator: wird beeinflusst, wirkt wenig', puffernd: 'Träge: schwach eingebunden', neutral: 'Ausgeglichen: mittlere Werte' };
  const rolleFarbe = (T, r) => (r === 'aktiv' ? T.status.gut : r === 'kritisch' ? T.status.kritisch : r === 'reaktiv' ? (T.status.info || T.c.primary) : r === 'puffernd' ? T.c.lineStrong : T.c.muted);
  /* Polygon an einem Rechteck abschneiden (Sutherland-Hodgman) */
  const kappen = (pts, x0, y0, x1, y1) => {
    const kante = (p, inn, schn) => { const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = inn(a), ib = inn(b); if (ia) out.push(a); if (ia !== ib) out.push(schn(a, b)); } return out; };
    const sx = (x) => (a, b) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])], sy = (y) => (a, b) => [a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y];
    let p = pts; p = kante(p, (q) => q[0] >= x0, sx(x0)); if (p.length) p = kante(p, (q) => q[0] <= x1, sx(x1)); if (p.length) p = kante(p, (q) => q[1] >= y0, sy(y0)); if (p.length) p = kante(p, (q) => q[1] <= y1, sy(y1));
    return p;
  };
  GS.modul({
    key: 'einflussmatrix', gruppe: 'strategie', name: 'Einflussmatrix mit Rollen der Faktoren (Papiercomputer nach Vester)', symbol: 'integration', schraegErlaubt: true,
    kurz: 'Jeder Faktor wird danach bewertet, wie stark er jeden anderen beeinflusst (0 bis 3). Aktivsumme (Zeile) und Passivsumme (Spalte) ergeben Quotient Q und Produkt P und damit die Rolle: aktive Hebel, kritische Beschleuniger, reaktive Indikatoren, puffernde Faktoren. Das Rollenfeld zeigt Strahlen gleichen Quotienten und Hyperbeln gleichen Produkts; der Kernsatz nennt Hebel, kritischen Faktor und Indikator.',
    daten: { spalten: [{ k: 'faktor', label: 'Faktor (wirkt auf die Spalten)', typ: 'text' }], frei: 'zahl', min: 3 },
    felder: [
      { k: 'skalaMax', typ: 'zahl', label: 'Höchste Bewertung', std: 3, hilfe: '0 = keine Wirkung bis zu diesem Wert (starke Wirkung)' },
      { k: 'darstellung', typ: 'auswahl', label: 'Darstellung', std: 'beides', opt: [['beides', 'Matrix und Rollen'], ['matrix', 'Nur Matrix'], ['rollen', 'Nur Rollen']] },
      { k: 'schwelle', typ: 'auswahl', label: 'Schwellen der Rollen', std: 'median', opt: [['median', 'Median der Faktoren'], ['fest', 'Fest: Q = 1, P aus den mittleren Summen']] },
      { k: 'hebe', typ: 'text', label: 'Faktor hervorheben', std: '', hilfe: 'Name eines Faktors' }],
    plaene: [['std', 'Matrix, Summen, Rollen, Hebel, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Führung ist der stärkste Hebel der digitalen Verwaltung, Prozesse und Arbeitslast sind kritisch vernetzt', untertitel: 'Wirkung jedes Faktors (Zeile) auf jeden anderen (Spalte), 0 = keine bis 3 = starke Wirkung', quelle: 'Workshop 2026, Beispieldaten',
      felder: { skalaMax: 3 },
      daten: (() => {
        const F = ['Führung', 'IT-Fachkräfte', 'Budget', 'Infrastruktur', 'Prozesse', 'Kompetenzen', 'Akzeptanz', 'Arbeitslast', 'Bürgerzufriedenheit'];
        const K = ['fuehrung', 'fachkraefte', 'budget', 'infrastruktur', 'prozesse', 'kompetenzen', 'akzeptanz', 'arbeitslast', 'buerger'];
        const M = [[0, 2, 3, 1, 3, 2, 3, 2, 1], [1, 0, 0, 3, 2, 2, 1, 2, 1], [1, 3, 0, 3, 1, 2, 0, 1, 0], [0, 1, 0, 0, 1, 1, 1, 1, 2], [1, 1, 1, 1, 0, 1, 2, 3, 3],
          [0, 1, 0, 1, 2, 0, 3, 2, 1], [1, 0, 0, 0, 2, 2, 0, 2, 1], [1, 2, 0, 0, 2, 1, 3, 0, 2], [1, 0, 1, 0, 1, 0, 1, 1, 0]];
        return { spalten: [{ k: 'faktor', label: 'Faktor', typ: 'text' }].concat(F.map((f, i) => ({ k: K[i], label: f, typ: 'zahl' }))), zeilen: F.map((f, i) => [f].concat(M[i].map((v, j) => (i === j ? '' : v)))) };
      })()
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std';
      const C = B.reihen(); let rows = B.zeilen().filter((r) => !leer(r.faktor));
      if (rows.length < 3 || C.length < 3) return B.warnung('Mindestens drei Faktoren nötig: je Faktor eine Zeile und eine Zahlenspalte in derselben Reihenfolge.');
      if (rows.length !== C.length) B.warnung('Die Matrix ist nicht quadratisch: {z} Faktoren in den Zeilen, {s} Zahlenspalten. Ausgewertet werden die ersten {n}.', { z: rows.length, s: C.length, n: Math.min(rows.length, C.length) });
      let n = Math.min(rows.length, C.length);
      if (n > 15) { B.warnung('Gezeigt werden die ersten 15 Faktoren; {n} weitere bleiben unberücksichtigt.', { n: n - 15 }); n = 15; }
      rows = rows.slice(0, n);
      const namen = rows.map((r) => String(r.faktor).trim()), norm = (s) => String(s || '').trim().toLowerCase();
      const ab = GS.range(n).find((i) => norm(C[i].label) !== norm(namen[i]));
      if (ab != null) B.warnung('Spalte {i} heißt „{s}“, Zeile {i} „{z}“: Zeilen und Spalten sollten dieselben Faktoren in derselben Reihenfolge enthalten.', { i: ab + 1, s: C[ab].label, z: namen[ab] });
      const mx = GS.clamp(Math.round(B.fn('skalaMax', 3)) || 3, 1, 10);
      let raus = 0, fehl = 0, luecken = 0;
      const M = rows.map((r, i) => C.slice(0, n).map((c, j) => { if (i === j) return 0; const x = r[c.k]; if (GS.fehlt(x)) { luecken++; return 0; } if (keineZahl(x)) { fehl++; return 0; } const v = GS.num(x); if (v < 0 || v > mx) raus++; return GS.clamp(v, 0, mx); }));
      /* Die Diagonale bleibt leer; außerhalb davon ist eine leere Zelle eine nicht bewertete Wirkung und wird gemeldet */
      B.luecke(luecken);
      if (raus) B.warnung('{n} Bewertungen liegen außerhalb von 0 bis {m} und werden begrenzt.', { n: raus, m: mx });
      if (fehl) B.warnung('{n} Zellen enthalten keine Zahl und zählen als 0.', { n: fehl });

      /* ---------------- Auswertung: Aktivsumme, Passivsumme, Quotient, Produkt, Rollen */
      const AS = M.map((r) => GS.sum(r)), PS = GS.range(n).map((j) => GS.sum(M.map((r) => r[j]))), ges = GS.sum(AS);
      if (!(ges > 0)) return B.warnung('Alle Bewertungen sind 0: Es gibt keine Wirkungen auszuwerten.');
      const quot = (a, p) => (p > 0 ? a / p : a > 0 ? Infinity : 1), Q = AS.map((a, i) => quot(a, PS[i])), P = AS.map((a, i) => a * PS[i]);
      const fest = B.f('schwelle', 'median') === 'fest', mA = ges / n;
      let Qm = fest ? 1 : median(Q); if (!isFinite(Qm) || !(Qm > 0)) Qm = 1;
      let Pm = fest ? mA * mA : median(P); if (!(Pm > 0)) Pm = Math.max(1, mA * mA);
      const KB = 1.25, qHi = Qm * KB, qLo = Qm / KB, pHi = Pm * KB, pLo = Pm / KB;
      const rolle = (a, p) => { const q = quot(a, p), pr = a * p; return q >= qHi - 1e-9 ? 'aktiv' : q <= qLo + 1e-9 ? 'reaktiv' : pr >= pHi - 1e-9 ? 'kritisch' : pr <= pLo + 1e-9 ? 'puffernd' : 'neutral'; };
      const ro = AS.map((a, i) => rolle(a, PS[i]));
      const medAS = median(AS), rel = GS.range(n).filter((i) => AS[i] >= medAS && AS[i] > 0);
      const iH = rel.reduce((b, i) => (b < 0 || Q[i] > Q[b] ? i : b), -1), iK = P.reduce((b, v, i) => (v > P[b] ? i : b), 0);
      const mitPS = GS.range(n).filter((i) => PS[i] > 0), iI = mitPS.length ? mitPS.reduce((b, i) => (Q[i] < Q[b] ? i : b), mitPS[0]) : -1;
      const hebel = iH >= 0 && Q[iH] > 1.0001, hebeF = String(B.f('hebe', '')).trim(), iF = hebeF ? namen.findIndex((x) => norm(x) === norm(hebeF)) : -1;
      if (hebeF && iF < 0) B.warnung('Faktor „{f}“ kommt in den Daten nicht vor und wird nicht hervorgehoben.', { f: hebeF });
      const fq = (q) => (isFinite(q) ? GS.fmt(q, q >= 10 ? 0 : q >= 0.095 ? 1 : 2) : '∞'), qT = (i) => B.t('Q {q}', { q: fq(Q[i]) }), pT = (i) => B.t('P {p}', { p: GS.fmt(P[i], 0) });
      const rWort = (r) => B.t(r), rSinn = (r) => B.t(ROLLE_SINN[r]), rCol = (r) => rolleFarbe(T, r);
      const tipF = (i) => GS.tip(namen[i], [B.t('Aktivsumme {a}, Passivsumme {p}', { a: GS.fmt(AS[i], 0), p: GS.fmt(PS[i], 0) }), B.t('Quotient Q = {q}, Produkt P = {p}', { q: fq(Q[i]), p: GS.fmt(P[i], 0) }), B.t('Rolle: {r}', { r: rWort(ro[i]) })]);
      /* Kernsatz */
      const satz1 = !hebel ? B.t('Kein Faktor wirkt deutlich stärker, als er beeinflusst wird: Das System hat keinen klaren Hebel.')
        : !isFinite(Q[iH]) ? B.t('Hebel: {f} wirkt auf das System, ohne selbst beeinflusst zu werden (AS {a}, PS 0).', { f: namen[iH], a: GS.fmt(AS[iH], 0) })
          : B.t('Hebel: {f} wirkt {x}-mal so stark auf das System, wie das System auf diesen Faktor zurückwirkt (AS {a}, PS {p}).', { f: namen[iH], x: fq(Q[iH]), a: GS.fmt(AS[iH], 0), p: GS.fmt(PS[iH], 0) });
      const satz2 = iI >= 0 && iI !== iK ? B.t('Am stärksten vernetzt ist {k} (P {p}), als Indikator taugt {i} (Q {q}).', { k: namen[iK], p: GS.fmt(P[iK], 0), i: namen[iI], q: fq(Q[iI]) })
        : B.t('Am stärksten vernetzt ist {k} (P {p}).', { k: namen[iK], p: GS.fmt(P[iK], 0) });
      const kernText = (satz1 + ' ' + satz2).replace(/\b(AS|PS|P|Q) (?=[\d∞])/g, '$1\u00A0');
      const marke = (i) => (i === iH && hebel ? B.t('Hebel') : i === iK ? B.t('kritisch') : i === iI ? B.t('Indikator') : '');

      /* ---------------- Aufteilung */
      const darst = B.f('darstellung', 'beides'), quer = box.w >= box.h * 1.45, base = { dim: false, ef: 'einblenden' };
      const mitMatrix = darst !== 'rollen', mitRollen = darst !== 'matrix', folge = plan && darst === 'beides';
      /* Schritte je Darstellung */
      let stM = 0, stS = 0, stR = 0, stP = 0, stH = 0, stK = 0;
      if (plan) {
        if (darst === 'beides') { stS = 1; stR = stP = 2; stH = 3; stK = 4; }
        else if (darst === 'matrix') { stS = 1; stH = 2; stK = 3; }
        else { stP = 1; stH = 2; stK = 3; }
        if (mitMatrix) B.schritt(stM, B.t('Bewertung: wer wirkt auf wen'));
        if (mitMatrix) B.schritt(stS, B.t('Aktiv- und Passivsummen'));
        if (mitRollen) { B.schritt(stR, B.t('Rollen aus Quotient und Produkt')); if (stP !== stR) B.schritt(stP, B.t('Faktoren nach Aktiv- und Passivsumme')); }
        B.schritt(stH, B.t('Hebel, kritischer Faktor, Indikator')); B.schritt(stK, B.t('Aussage'));
      }
      /* Karten der Rollen: Inhalt und Höhe je Spaltenbreite; kompakt ohne Erläuterungssatz (der steht dann im Tooltip) */
      const sortiert = (r) => GS.range(n).filter((i) => ro[i] === r).sort((a, b) => (r === 'aktiv' ? Q[b] - Q[a] : r === 'reaktiv' ? Q[a] - Q[b] : r === 'kritisch' ? P[b] - P[a] : r === 'puffernd' ? P[a] - P[b] : AS[b] - AS[a]));
      const karten = (cw, kompakt) => {
        const ohneUmbruch = (t) => (GS.textW(t, lab, 400, T) <= cw - 44 ? t.replace(/ /g, '\u00A0') : t);
        const liste = (r) => sortiert(r).map((i) => ohneUmbruch(r === 'aktiv' || r === 'reaktiv' ? B.t('{f} ({k})', { f: namen[i], k: qT(i).replace(/ /g, '\u00A0') }) : r === 'kritisch' || r === 'puffernd' ? B.t('{f} ({k})', { f: namen[i], k: pT(i).replace(/ /g, '\u00A0') }) : namen[i])).join(', ');
        return ROLLEN.filter((r) => sortiert(r).length).map((r) => {
          const c = { r, kopf: rWort(r), sinn: rSinn(r), liste: liste(r) };
          c.kopfW = GS.textW(c.kopf, lab, 700, T) + 14; c.eine = !kompakt && GS.textW(c.sinn, sm, 400, T) <= cw - 34 - c.kopfW;
          c.sinnH = kompakt || c.eine ? 0 : B.mass(c.sinn, sm, 400, cw - 34).h + 2; c.listeH = Math.min(B.mass(c.liste, lab, 400, cw - 34).h, lab * T.font.lh * 3);
          c.h = lab * 1.3 + c.sinnH + c.listeH + (kompakt ? 8 : 14); return c;
        });
      };
      /* Verteilung auf eine oder zwei Spalten: liefert Lage je Karte und die nötige Höhe */
      const verteile = (K, zwei) => {
        const ges = GS.sum(K.map((c) => c.h)); let y = 0, sp = 0, hoch = 0;
        const lage = K.map((c, k) => { if (zwei && sp === 0 && y + c.h > ges / 2 + 10 && k) { sp = 1; y = 0; } const l = { sp, y }; y += c.h; hoch = Math.max(hoch, y); return l; });
        return { lage, hoch };
      };
      /* Bereiche: Matrix oder Rollenfeld links, Erläuterung rechts (schmale Flächen: untereinander) */
      const kernHv = (w) => E.kernH(B, kernText, w);
      let Lr, Pr, Mr = null, kernBox = null, ohneKarten = false;
      if (!plan && darst === 'beides') {
        const kh = kernHv(box.w);
        if (quer) { const mw = box.w * 0.43; Mr = { x: box.x, y: box.y, w: mw, h: box.h - kh - 26 }; Lr = { x: box.x + mw + 48, y: box.y, w: box.w - mw - 48, h: box.h - kh - 26 }; }
        else { const mh = (box.h - kh - 26) * 0.44; Mr = { x: box.x, y: box.y, w: box.w, h: mh }; Lr = { x: box.x, y: box.y + mh + 30, w: box.w, h: box.h - kh - 26 - mh - 30 }; }
        kernBox = { x: box.x, y: box.y + box.h, w: box.w };
      } else if (darst === 'matrix') {
        const kh = kernHv(box.w); Mr = { x: box.x, y: box.y, w: box.w, h: box.h - kh - 26 }; kernBox = { x: box.x, y: box.y + box.h, w: box.w };
      } else {
        if (quer) { const lw = box.w * 0.6; Lr = { x: box.x, y: box.y, w: lw, h: box.h }; Pr = { x: box.x + lw + 56, y: box.y, w: box.w - lw - 56, h: box.h }; }
        else {
          const kh = kernHv(box.w), zwei = box.w > 700, cw = zwei ? (box.w - 40) / 2 : box.w, LhMin = box.h * 0.5;
          let ph = sm * 1.7 + verteile(karten(cw, false), zwei).hoch + kh + 40;
          if (box.h - ph - 30 < LhMin) ph = sm * 1.7 + verteile(karten(cw, true), zwei).hoch + kh + 36;
          /* reicht der Platz nicht, entfallen die Karten: Die Rollen stehen im Feld, das Feld behält seine Größe */
          if (box.h - ph - 30 < LhMin) { ohneKarten = true; ph = kh + 4; }
          Lr = { x: box.x, y: box.y, w: box.w, h: box.h - ph - 30 }; Pr = { x: box.x, y: box.y + box.h - ph, w: box.w, h: ph };
        }
        if (folge) Mr = Lr;
        kernBox = { x: Pr.x, y: Pr.y + Pr.h, w: Pr.w };
      }
      const qpSpalten = darst === 'matrix';

      /* ---------------- Matrix */
      const nameEl = [], punktStart = [];
      if (mitMatrix) {
        const Rg = Mr, aus = folge ? stR : undefined, numW = GS.textW(String(n), sm, 700, T) + 18;
        let nameW = Math.min(Rg.w * (qpSpalten ? 0.24 : 0.36), GS.max(namen.map((t) => GS.textW(t, lab, 400, T))) + 14);
        const asT = AS.map((v) => GS.fmt(v, 0)), asW = Math.max(GS.textW('AS', sm, 700, T), GS.max(asT.map((t) => GS.textW(t, lab, 700, T)))) + 26;
        let qpW = qpSpalten ? [Math.max(GS.textW('Q', sm, 700, T), GS.max(GS.range(n).map((i) => GS.textW(fq(Q[i]), lab, 400, T)))) + 26, Math.max(GS.textW('P', sm, 700, T), GS.max(P.map((v) => GS.textW(GS.fmt(v, 0), lab, 400, T)))) + 26, GS.max(ROLLEN.map((r) => GS.textW(rWort(r), lab, 700, T))) + 52] : [];
        const punktW = folge ? 34 : 0, headH = sm * 1.7, gapS = 10;
        const csMin = Math.ceil(sm * T.font.lh) + 6, breit = () => (Rg.w - nameW - numW - gapS - asW - GS.sum(qpW) - punktW) / n;
        let mitQP = qpSpalten;
        if (breit() < csMin && qpSpalten) { qpW = [0, 0, qpW[2]]; mitQP = false; }
        if (breit() < csMin) nameW = Math.max(Math.min(nameW, Rg.w * 0.18), Rg.w * 0.12);
        const cs = Math.max(csMin, Math.min(86, (Rg.h - headH - gapS) / (n + 1), breit()));
        if (breit() < csMin || (Rg.h - headH - gapS) / (n + 1) < csMin) B.warnung('Wenig Platz: Die Zellen der Matrix sind sehr klein. Weniger Faktoren oder ein größeres Format wählen.');
        /* nur Matrix: Tabelle waagerecht mittig */
        const tabW = nameW + numW + n * cs + gapS + asW + GS.sum(qpW) + punktW, mX = darst === 'matrix' ? Rg.x + Math.max(0, (Rg.w - tabW) / 2) : Rg.x;
        const gx = mX + nameW + numW, gy = Rg.y + headH, cell = cs - 3, zs = cs >= lab * 1.5 ? lab : sm;
        /* nur Matrix: beim Hervorheben treten die übrigen Zeilen zurück */
        const bM = Object.assign({}, base, { aus, dim: qpSpalten ? undefined : false });
        /* Spaltenköpfe: Nummern der Faktoren */
        GS.range(n).forEach((j) => B.text(Object.assign({}, bM, { id: 'm:ck:' + j, x: gx + j * cs, y: Rg.y, w: cell, h: headH - 4, text: String(j + 1), size: sm, weight: 700, color: 'muted', align: 'center', va: 'middle', st: stM, role: 'achse', tip: GS.tip(B.t('Spalte {n}: {f}', { n: j + 1, f: namen[j] }), [B.t('wird beeinflusst, Passivsumme {p}', { p: GS.fmt(PS[j], 0) })]) })));
        namen.forEach((nm, i) => {
          const y = gy + i * cs, b = Object.assign({}, bM, { st: stM, ord: i });
          B.text(Object.assign({}, b, { id: 'm:rn:' + i, x: mX + nameW, y, w: numW - 10, h: cell, text: String(i + 1), size: sm, weight: 700, color: 'muted', align: 'right', va: 'middle', role: 'achse' }));
          nameEl[i] = { id: 'nm:' + i, x: mX, y, w: nameW - 10, h: cell, text: passe(nm, lab, i === iF ? 700 : 400, nameW - 10, T), size: lab, weight: i === iF ? 700 : 400, color: 'text', align: 'right', va: 'middle', maxLines: 1, st: stM, ord: i, ef: 'einblenden', kat: nm, tip: tipF(i), bind: D.cellBind(rows[i], B, 'faktor') };
          if (!folge) B.text(nameEl[i]);
          M[i].forEach((v, j) => {
            const x = gx + j * cs, diag = i === j, fill = diag ? T.c.compare : v > 0 ? stufe(T.seq, 0.15 + 0.85 * v / mx) : T.c.panel3;
            const tip = diag ? GS.tip(nm, [B.t('Diagonale: Wirkung auf sich selbst zählt nicht')]) : GS.tip(B.t('{a} wirkt auf {b}', { a: nm, b: namen[j] }), [B.t('Bewertung {v} von {m}', { v: GS.fmt(v, 0), m: mx })]);
            B.rect(Object.assign({}, b, { id: 'm:z:' + i + ':' + j, x, y, w: cell, h: cell, rx: 2, fill, ord: i + j * 0.01, tip, role: 'tabelle', bind: diag ? undefined : D.cellBind(rows[i], B, C[j].k) }));
            if (!diag && v > 0) B.text(Object.assign({}, b, { id: 'm:v:' + i + ':' + j, x, y, w: cell, h: cell, text: GS.fmt(v, Math.abs(v % 1) > 1e-9 ? 1 : 0), size: zs, weight: 700, color: GS.auf(fill, T), align: 'center', va: 'middle', maxLines: 1, ord: i + j * 0.01, tip }));
          });
        });
        /* Aktivsumme rechts, Passivsumme unten */
        const ax = gx + n * cs + gapS, py = gy + n * cs + gapS, bS = Object.assign({}, bM, { st: stS });
        const tAS = GS.tip(B.t('Aktivsumme AS'), [B.t('Zeilensumme: wie stark ein Faktor auf alle anderen wirkt')]), tPS = GS.tip(B.t('Passivsumme PS'), [B.t('Spaltensumme: wie stark ein Faktor von allen anderen beeinflusst wird')]);
        B.text(Object.assign({}, bS, { id: 'm:as:h', x: ax, y: Rg.y, w: asW - 4, h: headH - 4, text: 'AS', size: sm, weight: 700, color: 'text', align: 'center', va: 'middle', tip: tAS }));
        B.text(Object.assign({}, bS, { id: 'm:ps:h', x: mX, y: py, w: nameW + numW - 10, h: cell, text: GS.textW(B.t('Passivsumme PS'), sm, 700, T) <= nameW + numW - 12 ? B.t('Passivsumme PS') : 'PS', size: sm, weight: 700, color: 'text', align: 'right', va: 'middle', maxLines: 1, tip: tPS }));
        const amax = GS.max(AS), pmax = GS.max(PS);
        GS.range(n).forEach((i) => {
          const y = gy + i * cs;
          B.rect(Object.assign({}, bS, { id: 'm:as:' + i + ':f', x: ax, y, w: asW - 4, h: cell, rx: 2, fill: 'panel2', ord: i, role: 'tabelle', tip: tipF(i) }));
          B.text(Object.assign({}, bS, { id: 'm:as:' + i, x: ax, y, w: asW - 4, h: cell, text: asT[i], size: zs, weight: 700, color: AS[i] === amax ? 'title' : 'text', align: 'center', va: 'middle', maxLines: 1, ord: i, ef: 'zaehlen', zahl: { wert: AS[i], dec: 0 }, tip: tipF(i) }));
          const x = gx + i * cs;
          B.rect(Object.assign({}, bS, { id: 'm:ps:' + i + ':f', x, y: py, w: cell, h: cell, rx: 2, fill: 'panel2', ord: i, role: 'tabelle', tip: tipF(i) }));
          B.text(Object.assign({}, bS, { id: 'm:ps:' + i, x, y: py, w: cell, h: cell, text: GS.fmt(PS[i], 0), size: zs, weight: 700, color: PS[i] === pmax ? 'title' : 'text', align: 'center', va: 'middle', maxLines: 1, ord: i, ef: 'zaehlen', zahl: { wert: PS[i], dec: 0 }, tip: tipF(i) }));
          if (folge) punktStart[i] = [ax + asW + 14, y + cell / 2];
        });
        B.text(Object.assign({}, bS, { id: 'm:sum', x: ax, y: py, w: asW - 4, h: cell, text: GS.fmt(ges, 0), size: sm, color: 'muted', align: 'center', va: 'middle', maxLines: 1, tip: GS.tip(B.t('Summe aller Bewertungen'), [B.t('Summe der Aktivsummen = Summe der Passivsummen')]) }));
        /* nur Matrix: Quotient, Produkt und Rolle als weitere Spalten */
        if (qpSpalten) {
          let x = ax + asW + 6; const kp = !mitQP ? [] : [['Q', (i) => fq(Q[i]), B.t('Quotient Q = AS / PS: Hebelwirkung')], ['P', (i) => GS.fmt(P[i], 0), B.t('Produkt P = AS · PS: Vernetzung')]];
          kp.forEach(([k, f, t], c) => {
            B.text(Object.assign({}, bS, { id: 'm:' + k + ':h', x, y: Rg.y, w: qpW[c] - 6, h: headH - 4, text: k, size: sm, weight: 700, color: 'text', align: 'center', va: 'middle', tip: GS.tip(t, []) }));
            GS.range(n).forEach((i) => B.text(Object.assign({}, bS, { id: 'm:' + k + ':' + i, x, y: gy + i * cs, w: qpW[c] - 6, h: cell, text: f(i), size: zs, color: 'text', align: 'center', va: 'middle', maxLines: 1, ord: i, tip: tipF(i) })));
            x += qpW[c];
          });
          B.text(Object.assign({}, bS, { id: 'm:rolle:h', x: x + 8, y: Rg.y, w: qpW[2] - 8, h: headH - 4, text: B.t('Rolle'), size: sm, weight: 700, color: 'text', va: 'middle', maxLines: 1 }));
          GS.range(n).forEach((i) => {
            const y = gy + i * cs + cell / 2, c = rCol(ro[i]);
            B.circle(Object.assign({}, bS, { id: 'm:rolle:' + i + ':m', cx: x + 20, cy: y, r: Math.min(10, cell * 0.22), fill: c, stroke: 'bg', sw: 1, ord: i, ef: 'wachsen', wvon: 0 }));
            B.text(Object.assign({}, bS, { id: 'm:rolle:' + i, x: x + 38, y: y - cell / 2, w: qpW[2] - 40, h: cell, text: rWort(ro[i]), size: zs, weight: 700, color: GS.textFarbe(c, T), va: 'middle', maxLines: 1, ord: i, tip: GS.tip(rWort(ro[i]), [rSinn(ro[i])]) }));
          });
        }
        if (stH && qpSpalten) B.hebe(stH, [iH, iK, iI].filter((i, k, a) => i >= 0 && a.indexOf(i) === k && (i !== iH || hebel)).map((i) => ['nm:' + i, 'm:rolle:' + i, 'm:Q:' + i, 'm:P:' + i, 'm:as:' + i, 'm:rn:' + i]).flat());
        /* Lesehilfe neben der Matrix (Folge: verschwindet mit der Matrix) */
        if (folge && Pr) {
          let y = Pr.y; const bL = Object.assign({}, base, { aus: stR, role: 'legende' });
          B.text(Object.assign({}, bL, { id: 'lh:k', x: Pr.x, y, w: Pr.w, text: B.t('So lesen Sie die Matrix'), size: sm, weight: 700, color: 'muted', st: stM, maxLines: 1 })); y += sm * 1.6;
          const t1 = B.t('Jede Zeile bewertet, wie stark der Faktor auf die Faktoren der Spalten wirkt. Die Spaltennummern entsprechen den Zeilen.');
          B.text(Object.assign({}, bL, { id: 'lh:1', x: Pr.x, y, w: Pr.w, text: t1, size: lab, color: 'text', st: stM, maxLines: 4 })); y += B.mass(t1, lab, 400, Pr.w).h + 22;
          const worte = mx === 3 ? ['keine', 'schwach', 'mittel', 'stark'] : null, sq = Math.round(lab * 1.3);
          GS.range(mx + 1).forEach((v) => {
            if (mx > 4 && v % Math.ceil(mx / 4) !== 0 && v !== mx) return;
            const fill = v > 0 ? stufe(T.seq, 0.15 + 0.85 * v / mx) : T.c.panel3, b = Object.assign({}, bL, { st: stM, ord: v });
            B.rect(Object.assign({}, b, { id: 'lh:s:' + v, x: Pr.x, y, w: sq, h: sq, rx: 2, fill, stroke: v ? null : 'line', sw: v ? 0 : 1 }));
            B.text(Object.assign({}, b, { id: 'lh:s:' + v + ':t', x: Pr.x + sq + 14, y, w: Pr.w - sq - 14, h: sq, text: worte ? B.t('{v} {w}', { v, w: B.t(worte[v]) }) : String(v), size: lab, color: 'text', va: 'middle', maxLines: 1 }));
            y += sq + 8;
          });
          y += 18;
          const t2 = B.t('AS: Aktivsumme, Summe der Zeile. PS: Passivsumme, Summe der Spalte.'), t3 = B.t('Daraus folgen die Rollen: Q = AS / PS misst die Hebelwirkung, P = AS · PS die Vernetzung.');
          B.text(Object.assign({}, bL, { id: 'lh:2', x: Pr.x, y, w: Pr.w, text: t2, size: lab, weight: 700, color: 'text', st: stS, maxLines: 3 })); y += B.mass(t2, lab, 700, Pr.w).h + 14;
          B.text(Object.assign({}, bL, { id: 'lh:3', x: Pr.x, y, w: Pr.w, text: t3, size: lab, color: 'text', st: stS, maxLines: 4 }));
        }
      }

      /* ---------------- Rollenfeld: x = Passivsumme, y = Aktivsumme */
      if (mitRollen) {
        const Rg = Lr, Mx0 = Math.max(GS.max(AS), GS.max(PS)) * 1.08 || 1, nice = GS.nice(0, Mx0, 5), Mw = nice[1], tks = GS.ticks(0, Mw, 5);
        const tkW = GS.max(tks.map((t) => GS.textW(GS.fmt(t, 0), sm, 400, T))) + 14;
        const X0 = Rg.x + tkW + 8, X1 = Rg.x + Rg.w - 8, Y0 = Rg.y + sm * 1.7, Y1 = Rg.y + Rg.h - sm * 3.2;
        const xs = GS.lin(0, Mw, X0, X1), ys = GS.lin(0, Mw, Y1, Y0), px = (p) => [xs(p[0]), ys(p[1])];
        const stF = plan ? stR : 0, bF = Object.assign({}, base, { st: stF });
        /* Felder der Rollen aus Strahlen (Q) und Hyperbeln (P) */
        const gross = Mw * 60, hyp = (p, q0, q1, k) => GS.range(k + 1).map((t) => { const q = q0 * Math.pow(q1 / q0, t / k); return [Math.sqrt(p / q), Math.sqrt(p * q)]; });
        const felder = { aktiv: [[0, 0], [gross, gross * qHi], [0, gross * qHi]], reaktiv: [[0, 0], [gross, 0], [gross, gross * qLo]], puffernd: [[0, 0]].concat(hyp(pLo, qLo, qHi, 48)),
          neutral: hyp(pLo, qLo, qHi, 48).concat(hyp(pHi, qHi, qLo, 48)), kritisch: hyp(pHi, qLo, qHi, 48).concat([[gross, gross * qHi], [gross, gross * qLo]]) };
        const tint = (r) => (r === 'neutral' ? T.c.bg : GS.mix(rCol(r), T.c.bg, T.dark ? 0.78 : 0.86));
        ROLLEN.forEach((r, k) => { const p = kappen(felder[r], 0, 0, Mw, Mw); if (p.length >= 3) B.poly(Object.assign({}, bF, { id: 'f:' + r, pts: p.map(px), closed: true, fill: tint(r), stroke: null, ord: k, role: 'raster', tip: GS.tip(rWort(r), [rSinn(r)]) })); });
        /* Achsen und Raster */
        tks.forEach((t, i) => { if (t <= 0) return; B.line(Object.assign({}, bF, { id: 'ra:x:' + i, x1: xs(t), y1: Y0, x2: xs(t), y2: Y1, stroke: 'line', sw: 1, op: 0.7, role: 'raster' })); B.line(Object.assign({}, bF, { id: 'ra:y:' + i, x1: X0, y1: ys(t), x2: X1, y2: ys(t), stroke: 'line', sw: 1, op: 0.7, role: 'raster' })); });
        B.line(Object.assign({}, bF, { id: 'ax:x', x1: X0, y1: Y1, x2: X1, y2: Y1, stroke: 'achse', sw: 2, role: 'achse' }));
        B.line(Object.assign({}, bF, { id: 'ax:y', x1: X0, y1: Y1, x2: X0, y2: Y0, stroke: 'achse', sw: 2, role: 'achse' }));
        tks.forEach((t, i) => {
          B.text(Object.assign({}, bF, { id: 'ax:xt:' + i, x: xs(t) - 30, y: Y1 + 8, w: 60, text: GS.fmt(t, 0), size: sm, color: 'muted', align: 'center', role: 'achse' }));
          if (t > 0) B.text(Object.assign({}, bF, { id: 'ax:yt:' + i, x: X0 - tkW - 4, y: ys(t) - sm * 0.65, w: tkW - 6, h: sm * 1.3, text: GS.fmt(t, 0), size: sm, color: 'muted', align: 'right', va: 'middle', role: 'achse' }));
        });
        const xT = B.t('Passivsumme PS: wird beeinflusst'), yT = B.t('Aktivsumme AS: wirkt');
        B.text(Object.assign({}, bF, { id: 'ax:xtitel', x: X1 - 600, y: Y1 + sm * 1.6, w: 600, text: xT, size: sm, weight: 700, color: 'muted', align: 'right', maxLines: 1, role: 'achse' }));
        B.text(Object.assign({}, bF, { id: 'ax:ytitel2', x: X0 + 4, y: Rg.y, w: Math.min(600, X1 - X0 - 120), text: yT, size: sm, weight: 700, color: 'muted', maxLines: 1, role: 'achse' }));
        /* Grenzlinien: Strahlen gleichen Quotienten, Hyperbeln gleichen Produkts */
        const belegt = [];
        const strahl = (q, id) => { const xe = Math.min(Mw, Mw / q), ye = q * xe, e = px([xe, ye]); B.line(Object.assign({}, bF, { id, x1: X0, y1: Y1, x2: e[0], y2: e[1], stroke: 'lineStrong', sw: 1.5, ord: 6, role: 'referenz' })); return e; };
        const hyLinie = (p, id) => { const pts = hyp(p, qLo, qHi, 90).filter((d) => d[0] <= Mw + 1e-9 && d[1] <= Mw + 1e-9).map(px); if (pts.length >= 2) B.poly(Object.assign({}, bF, { id, pts, stroke: 'lineStrong', sw: 1.5, dash: 'fein', fill: null, ord: 6, role: 'referenz' })); return pts; };
        const eHi = strahl(qHi, 'g:qhi'), eLo = strahl(qLo, 'g:qlo'), hLo = hyLinie(pLo, 'g:plo'), hHi = hyLinie(pHi, 'g:phi');
        /* Grenzlinien als Strecken: Beschriftungen kreuzen sie möglichst nicht */
        const strecken = [[X0, Y1, eHi[0], eHi[1]], [X0, Y1, eLo[0], eLo[1]]];
        [hLo, hHi].forEach((h) => { for (let j = 1; j < h.length; j++) strecken.push([h[j - 1][0], h[j - 1][1], h[j][0], h[j][1]]); });
        const kreuzt = (b) => strecken.some(([x1, y1, x2, y2]) => {
          if (Math.max(x1, x2) < b.x || Math.min(x1, x2) > b.x + b.w || Math.max(y1, y2) < b.y || Math.min(y1, y2) > b.y + b.h) return false;
          const sg = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([X, Y]) => Math.sign((x2 - x1) * (Y - y1) - (y2 - y1) * (X - x1)));
          return sg.some((v) => v !== sg[0]);
        });
        /* Rolle des Feldes an einem Bildpunkt: Beschriftungen, die eine Grenzlinie kreuzen müssen, bekommen dessen Farbe als Grund */
        const feldAn = (X, Y) => rolle((Y1 - Y) / (Y1 - Y0) * Mw, (X - X0) / (X1 - X0) * Mw);
        /* Punkte der Faktoren (zuerst, damit Beschriftungen ausweichen) */
        const pr = Math.max(8, Math.min(12, (X1 - X0) / 70)), pos = GS.range(n).map((i) => px([PS[i], AS[i]]));
        pos.forEach((p, i) => { const r0 = (marke(i) || i === iF ? pr + 10 : pr + 3); belegt.push({ x: p[0] - r0, y: p[1] - r0, w: 2 * r0, h: 2 * r0 }); });
        /* Beschriftung der Grenzlinien am Ende */
        const gl = (id, e, t, seite) => {
          const tw = GS.textW(t, sm, 400, T) + 10, th = sm * 1.3; let k = seite === 'oben' ? { x: e[0] + 6, y: e[1] + 4, w: tw, h: th } : { x: e[0] - tw - 4, y: e[1] - th - 4, w: tw, h: th };
          k.x = GS.clamp(k.x, X0 + 4, X1 - tw); k.y = GS.clamp(k.y, Y0, Y1 - th);
          const kd = [k, { x: k.x, y: k.y + th + 2, w: tw, h: th }, { x: k.x - tw / 2, y: k.y, w: tw, h: th }, { x: k.x, y: k.y - th - 2, w: tw, h: th }].map((b) => Object.assign(b, { x: GS.clamp(b.x, X0 + 4, X1 - tw), y: GS.clamp(b.y, Y0, Y1 - th) }));
          const b = S.platziere(belegt, kd, { x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0 });
          B.text(Object.assign({}, bF, { id, x: b.x, y: b.y, w: tw, h: th, text: t, size: sm, color: 'muted', align: 'center', va: 'middle', maxLines: 1, ord: 7, role: 'referenz', fill: T.c.bg, rx: 3 }));
        };
        gl('g:qhi:t', eHi, B.t('Q {q}', { q: fq(qHi) }), eHi[1] <= Y0 + 2 ? 'oben' : 'rechts');
        gl('g:qlo:t', eLo, B.t('Q {q}', { q: fq(qLo) }), eLo[1] <= Y0 + 2 ? 'oben' : 'rechts');
        if (hLo.length >= 2) gl('g:plo:t', hLo[hLo.length - 1], B.t('P {p}', { p: GS.fmt(pLo, 0) }), 'oben');
        if (hHi.length >= 2) gl('g:phi:t', hHi[hHi.length - 1], B.t('P {p}', { p: GS.fmt(pHi, 0) }), 'oben');
        /* Punkte und Namen; Namen wandern aus der Matrix an ihre Punkte */
        const stPt = plan ? stP : 0, hebeIds = [];
        const reihenfolge = GS.range(n).sort((a, b) => (b === iF) - (a === iF) || (marke(b) ? 1 : 0) - (marke(a) ? 1 : 0) || P[b] - P[a]);
        reihenfolge.forEach((i) => {
          const p = pos[i], c = rCol(ro[i]), key = marke(i), langT = key ? B.t('{f}: {m}', { f: namen[i], m: key }) : namen[i], fett = i === iF || !!key;
          const twK = Math.min(GS.textW(namen[i], lab, fett ? 700 : 400, T) + 4, X1 - X0 - 10), twL = Math.min(GS.textW(langT, lab, 700, T) + 4, X1 - X0 - 10), th = lab * 1.25;
          const rr = key || i === iF ? pr + 9 : pr, kand = S.umMarke(p[0], p[1], rr, twL, th, ['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu']).filter((b) => b.x >= X0 + 2 && b.y >= Y0 && b.x + b.w <= X1 && b.y + b.h <= Y1);
          let k = kand.find((b) => S.frei(belegt, b) && !kreuzt(b)) || kand.find((b) => S.frei(belegt, b)), fuehr = null;
          if (!k) for (const d of [22, 44]) {
            const ring = S.umMarke(p[0], p[1], rr + d, twL, th, ['o', 'u', 'r', 'l']).slice(0, 4), seiten = ['o', 'u', 'r', 'l'];
            for (let j = 0; j < 4 && !k; j++) {
              const bb = ring[j]; if (bb.x < X0 + 2 || bb.y < Y0 || bb.x + bb.w > X1 || bb.y + bb.h > Y1) continue;
              const sd = seiten[j], f = sd === 'o' ? [p[0], p[1] - rr - 3, p[0], bb.y + bb.h + 2] : sd === 'u' ? [p[0], p[1] + rr + 3, p[0], bb.y - 2] : sd === 'r' ? [p[0] + rr + 3, p[1], bb.x - 3, p[1]] : [p[0] - rr - 3, p[1], bb.x + bb.w + 3, p[1]];
              const fb = { x: Math.min(f[0], f[2]) - 1, y: Math.min(f[1], f[3]) - 1, w: Math.abs(f[2] - f[0]) + 2, h: Math.abs(f[3] - f[1]) + 2 };
              if (S.frei(belegt, bb) && S.frei(belegt, fb)) { k = bb; fuehr = f; belegt.push(fb); }
            }
            if (k) break;
          }
          if (!k) {
            /* kein freier Platz: geringste Überdeckung mit Punkten und Beschriftungen */
            const deck = (b) => GS.sum(belegt.map((q) => Math.max(0, Math.min(b.x + b.w, q.x + q.w) - Math.max(b.x, q.x)) * Math.max(0, Math.min(b.y + b.h, q.y + q.h) - Math.max(b.y, q.y))));
            k = kand.length ? kand.reduce((a, b) => (deck(b) < deck(a) - 1 ? b : a), kand[0]) : { x: GS.clamp(p[0] + pr + 8, X0, X1 - twL), y: GS.clamp(p[1] - th / 2, Y0, Y1 - th), w: twL, h: th };
          }
          belegt.push(k);
          const grund = kreuzt(k) ? { fill: tint(feldAn(k.x + k.w / 2, k.y + k.h / 2)), rx: 3 } : {};
          const links = k.x + k.w <= p[0] - rr + 1, xK = links ? k.x + k.w - twK : k.x, kurzLines = GS.fit({ text: namen[i], size: lab, weight: fett ? 700 : 400, w: twK, maxLines: 1, ellipsis: true }, T).lines;
          const langLines = GS.fit({ text: langT, size: lab, weight: 700, w: twL, maxLines: 1, ellipsis: true }, T).lines, xL = links ? k.x + k.w - twL : k.x;
          if (fuehr) B.line(Object.assign({}, base, { id: 'fl:' + i, x1: fuehr[0], y1: fuehr[1], x2: fuehr[2], y2: fuehr[3], stroke: 'lineStrong', sw: 1.5, st: stPt, ord: 2, dl: 0.3, role: 'connector', ef: 'einblenden', dim: undefined }));
          const tipI = tipF(i), zielK = Object.assign({ x: xK, y: k.y, w: twK, h: th, size: lab, weight: fett ? 700 : 400, lines: kurzLines, text: namen[i], align: links ? 'right' : 'left' }, grund);
          const zielL = Object.assign({ x: xL, y: k.y, w: twL, h: th, weight: 700, lines: langLines, text: langT, align: links ? 'right' : 'left' }, grund);
          if (folge && nameEl[i]) {
            /* echter Übergang: Name der Matrixzeile wandert an den Punkt, beim Hervorheben kommt die Rolle dazu */
            B.text(Object.assign({}, nameEl[i], { grp: 'f' + i, zvdl: 0.04 * i, zv: Object.assign({ [stR]: zielK }, key && stH ? { [stH]: zielL } : {}) }));
          } else {
            const z0 = plan && key && stH ? zielK : zielL, txt0 = plan && key && stH ? namen[i] : (key ? langT : namen[i]);
            B.text(Object.assign({ id: 'lb:' + i, color: 'text', va: 'middle', maxLines: 1, st: stPt, ord: 2, dl: 0.25, ef: 'einblenden', kat: namen[i], grp: 'f' + i, tip: tipI, bind: D.cellBind(rows[i], B, 'faktor') }, z0, { text: txt0, lines: txt0 === langT ? langLines : kurzLines, w: txt0 === langT ? twL : twK, x: txt0 === langT ? xL : xK, weight: txt0 === langT ? 700 : (fett ? 700 : 400),
              zv: plan && key && stH ? { [stH]: zielL } : undefined }));
          }
          const start = folge && punktStart[i];
          B.circle({ id: 'pt:' + i, cx: start ? start[0] : p[0], cy: start ? start[1] : p[1], r: start ? Math.min(pr, 9) : pr, fill: start ? B.c('muted') : c, stroke: 'bg', sw: 2, st: start ? stS : stPt, ord: start ? i : 1, ef: 'wachsen', wvon: 0, grp: 'f' + i, kat: namen[i], tip: tipI,
            zv: start ? { [stR]: { cx: p[0], cy: p[1], r: pr, fill: c } } : undefined, zvdl: start ? 0.04 * i : undefined });
          if (key || i === iF) {
            B.circle({ id: 'pt:' + i + ':ring', cx: p[0], cy: p[1], r: pr + 7, fill: null, stroke: i === iF ? 'accent' : 'text', sw: 3, st: plan ? stH : 0, ord: 0, ef: 'wachsen', wvon: 0, dim: false, grp: 'f' + i, tip: tipI });
            hebeIds.push('pt:' + i, 'nm:' + i, 'lb:' + i, 'fl:' + i);
          }
        });
        /* Wort der Rolle im eigenen Feld, dort wo kein Punkt liegt */
        const inv = (X, Y) => [(X - X0) / (X1 - X0) * Mw, (Y1 - Y) / (Y1 - Y0) * Mw];
        const imFeld = (b, r) => [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].every(([X, Y]) => { const d = inv(X, Y); return d[0] >= 0 && d[1] >= 0 && rolle(d[1], d[0]) === r; });
        ROLLEN.forEach((r, k) => {
          const t = rWort(r); let gr = lab, tw = 0, th = 0, ok = [];
          for (const [g0, ab] of [[lab, pr + 26], [sm, pr + 26], [sm, pr + 8]]) {
            gr = g0; tw = GS.textW(t, gr, 700, T) + 8; th = gr * 1.3; const kand = [];
            for (let a = 0; a <= 24; a++) for (let c = 0; c <= 24; c++) kand.push({ x: X0 + 8 + (X1 - X0 - tw - 16) * c / 24, y: Y0 + 8 + (Y1 - Y0 - th - 16) * a / 24, w: tw, h: th });
            const fern = (b) => pos.every((q) => Math.hypot(GS.clamp(q[0], b.x, b.x + b.w) - q[0], GS.clamp(q[1], b.y, b.y + b.h) - q[1]) >= ab);
            ok = kand.filter((b) => imFeld(b, r) && S.frei(belegt, b) && fern(b)); if (ok.length) break;
          }
          if (!ok.length) return;
          /* möglichst weit weg von Punkten, bei Gleichstand nahe der Ecke der Rolle */
          const ecke = r === 'aktiv' ? [X0, Y0] : r === 'kritisch' ? [X1, Y0] : r === 'reaktiv' ? [X1, Y1] : null;
          const sc = (b) => { const m = [b.x + b.w / 2, b.y + b.h / 2], d = Math.min(...pos.map((p) => Math.hypot(p[0] - m[0], p[1] - m[1]))); return Math.min(d, 160) - (ecke ? Math.hypot(ecke[0] - m[0], ecke[1] - m[1]) * 0.15 : 0); };
          const b = ok.reduce((x, y) => (sc(y) > sc(x) ? y : x), ok[0]); belegt.push(b);
          B.text(Object.assign({}, bF, { id: 'f:' + r + ':t', x: b.x, y: b.y, w: tw, h: th, text: t, size: gr, weight: 700, color: GS.textFarbe(rCol(r), T, tint(r)), align: 'center', va: 'middle', maxLines: 1, ord: 8 + k, role: 'legende', tip: GS.tip(t, [rSinn(r)]) }));
        });
        if (plan && stH) B.hebe(stH, hebeIds);
      }

      /* ---------------- nur Rollen, schrittweise: Lesehilfe für das leere Feld, weicht den Karten der Rollen */
      if (Pr && plan && darst === 'rollen' && !ohneKarten) {
        let y = Pr.y; const bL = Object.assign({}, base, { st: 0, aus: stP, role: 'legende' });
        const t1 = B.t('Nach rechts wächst die Passivsumme PS: Der Faktor wird stark beeinflusst. Nach oben wächst die Aktivsumme AS: Der Faktor wirkt stark.');
        const t2 = B.t('Strahlen trennen nach dem Quotienten Q = AS / PS (Hebelwirkung), Hyperbeln nach dem Produkt P = AS · PS (Vernetzung).');
        B.text(Object.assign({}, bL, { id: 'lr:k', x: Pr.x, y, w: Pr.w, text: B.t('So lesen Sie das Rollenfeld'), size: sm, weight: 700, color: 'muted', maxLines: 1 })); y += sm * 1.7;
        B.text(Object.assign({}, bL, { id: 'lr:1', x: Pr.x, y, w: Pr.w, text: t1, size: lab, color: 'text', maxLines: 5 })); y += B.mass(t1, lab, 400, Pr.w).h + 18;
        B.text(Object.assign({}, bL, { id: 'lr:2', x: Pr.x, y, w: Pr.w, text: t2, size: lab, color: 'text', maxLines: 5 }));
      }
      /* ---------------- Rollen im Überblick (rechts oder unten) und Kernsatz */
      if (Pr && mitRollen && ohneKarten) B.warnung('Wenig Platz: Die Übersicht der Rollen entfällt, die Rollen stehen im Feld. Ein größeres Format zeigt sie zusätzlich als Liste.');
      if (Pr && mitRollen && !ohneKarten) {
        const stC = plan ? stP : 0, bC = Object.assign({}, base, { st: stC, role: 'legende' }), kh = kernHv(Pr.w), verf = Pr.h - kh - 30 - sm * 1.7;
        const zwei = !quer && Pr.w > 700, cw = zwei ? (Pr.w - 40) / 2 : Pr.w, mr = 11;
        let K = karten(cw, false), V = verteile(K, zwei);
        if (V.hoch > verf) { K = karten(cw, true); V = verteile(K, zwei); }
        if (V.hoch > verf + 1) B.warnung('Wenig Platz: Die Übersicht der Rollen ist gekürzt. Ein größeres Format oder „Nur Rollen“ wählen.');
        B.text(Object.assign({}, bC, { id: 'rk:k', x: Pr.x, y: Pr.y, w: Pr.w, text: B.t('Rollen der Faktoren'), size: sm, weight: 700, color: 'muted', maxLines: 1 }));
        const y0 = Pr.y + sm * 1.7;
        K.forEach((c, k) => {
          const L = V.lage[k]; if (L.y + c.h > verf + 1) return;
          const x = Pr.x + L.sp * (cw + 40), y = y0 + L.y, col = rCol(c.r), b = Object.assign({}, bC, { ord: k, tip: GS.tip(c.kopf, [c.sinn]) });
          B.circle(Object.assign({}, b, { id: 'rk:' + c.r + ':m', cx: x + mr, cy: y + lab * 0.62, r: mr, fill: col, ef: 'wachsen', wvon: 0 }));
          B.text(Object.assign({}, b, { id: 'rk:' + c.r + ':t', x: x + 34, y, w: c.kopfW, text: c.kopf, size: lab, weight: 700, color: GS.textFarbe(col, T), maxLines: 1 }));
          let yy = y + lab * 1.3;
          if (c.eine) B.text(Object.assign({}, b, { id: 'rk:' + c.r + ':s', x: x + 34 + c.kopfW, y: y + (lab - sm) * 0.55, w: cw - 34 - c.kopfW, text: c.sinn, size: sm, color: 'muted', maxLines: 1 }));
          else if (c.sinnH) { B.text(Object.assign({}, b, { id: 'rk:' + c.r + ':s', x: x + 34, y: yy, w: cw - 34, text: c.sinn, size: sm, color: 'muted', maxLines: 2 })); yy += c.sinnH; }
          B.text(Object.assign({}, b, { id: 'rk:' + c.r + ':l', x: x + 34, y: yy, w: cw - 34, h: c.listeH + 2, text: c.liste, size: lab, color: 'text', maxLines: 3 }));
        });
      }
      if (kernBox) E.kern(B, 'kern', kernBox.x, kernBox.y, kernBox.w, kernText, Object.assign({}, base, { st: plan ? stK : 0, tip: GS.tip(B.t('Schwellen der Rollen'), [B.t('Q zwischen {a} und {b} gilt als ausgeglichen', { a: fq(qLo), b: fq(qHi) }), B.t('P zwischen {a} und {b} gilt als mittel', { a: GS.fmt(pLo, 0), b: GS.fmt(pHi, 0) }), fest ? B.t('feste Schwellen: Q = 1, P aus den mittleren Summen') : B.t('Schwellen aus dem Median der Faktoren')]) }), { unten: true });
    }
  });
})();
