/* vizfoo · Module: Entscheidungsvorlagen, Teil 1 (Herleitung und Auswahl)
   Herleitung in Stufen, Optionen im Steckbrief, Muss-Kriterien, Kriterien und Gewichtung, Empfehlung mit Gründen.
   Gemeinsame Bausteine für Entscheidungsfolien liegen in GS.E (Pille, Kernsatz, Haken, Kreuz). */
'use strict';

(() => {
  const D = GS.D, S = GS.S;
  const E = GS.E = {};
  E.leer = (v) => v === '' || v == null;
  /* Einheit mit Zusatz: im Englischen Währung und Größenordnung wie GS.einheitTeile, der Zusatz dahinter
     („EUR m per year“ → „EUR 1.2m per year“); sonst GS.einheitTeile */
  E.einTeile = (ein) => {
    const t = GS.einheitTeile(ein), m = GS.inhalt === 'en' && !t.praefix && /^ /.test(t.suffix) && /^((?:EUR|USD|GBP|CHF|€|\$|£)(?:\s?(?:k|m|bn|tn))?|k|m|bn|tn)\s+(\S.*)$/.exec(String(ein).trim());
    if (!m) return Object.assign({ kurz: t.suffix }, t); const k = GS.einheitTeile(m[1]); return { praefix: k.praefix, suffix: k.suffix + ' ' + m[2], kurz: k.suffix };
  };
  E.mitE = (txt, ein) => { if (!ein) return txt; const t = E.einTeile(ein); return t.praefix + txt + t.suffix; };
  E.fz = (v, dec, ein) => E.mitE(GS.fmt(v, dec), ein);
  /* Ausgangswert einer Spanne: steht die Einheit vor der Zahl (englische Währung), bekommt auch er sie, ohne Zusatz („EUR 1.0m to EUR 1.8m per year“) */
  E.von = (v, dec, ein) => { const t = E.einTeile(ein); return t.praefix ? t.praefix + GS.fmt(v, dec) + t.kurz : GS.fmt(v, dec); };
  /* Prozentangabe in der Inhaltssprache (12 % oder 12%) */
  E.pc = (v, dec) => GS.fmt(v, dec) + GS.einheitSuffix('%');
  /* Pille mit Wort (zum Beispiel „Empfehlung“); opt.rechts: x ist die rechte Kante */
  E.pilleW = (B, text, opt) => { opt = opt || {}; return Math.ceil(GS.textW(text, opt.size || B.fs('klein'), 700, B.T)) + (opt.pad || 32); };
  E.pille = (B, id, x, y, text, base, opt) => {
    opt = opt || {}; const size = opt.size || B.fs('klein'), h = opt.h || Math.round(size * 1.7), w = E.pilleW(B, text, opt), fill = opt.fill === undefined ? 'primary' : opt.fill, xx = opt.rechts ? x - w : (opt.mitte ? x - w / 2 : x);
    B.rect(Object.assign({}, base, { id: id + ':f', x: xx, y, w, h, rx: h / 2, fill: fill || 'bg', stroke: opt.stroke || null, sw: opt.stroke ? 2 : 0, ef: 'einblenden' }));
    B.text(Object.assign({}, base, { id, x: xx, y, w, h, text, size, weight: 700, color: opt.color || (fill ? GS.auf(GS.farbe(B.T, fill), B.T) : 'text'), align: 'center', va: 'middle', maxLines: 1, ef: 'einblenden' }));
    return w;
  };
  /* Kernsatz: berechnete Aussage in einem Feld mit Rahmen in der Leitfarbe (kein Balken am linken Rand); gibt die Höhe zurück. opt.unten: y ist die Unterkante */
  E.kernH = (B, text, w, opt) => { opt = opt || {}; return Math.ceil(B.mass(text, opt.size || B.fs('label'), 700, w - 46).h + 30); };
  E.kern = (B, id, x, y, w, text, base, opt) => {
    opt = opt || {}; const size = opt.size || B.fs('label'), h = E.kernH(B, text, w, opt), yy = opt.unten ? y - h : y;
    B.rect(Object.assign({}, base, { id: id + ':f', x, y: yy, w, h, fill: 'panel2', stroke: 'primary', sw: 2, rx: 4, ef: 'einblenden' }));
    B.text(Object.assign({}, base, { id, x: x + 26, y: yy, w: w - 46, h, text, size, weight: 700, color: 'text', va: 'middle', ef: 'einblenden', dl: (base && base.dl || 0) + 0.15 }));
    return h;
  };
  /* Haken und Kreuz als Linienzug (Form zusätzlich zur Farbe) */
  E.haken = (B, id, cx, cy, r, col, base) => B.poly(Object.assign({}, base, { id, pts: [[cx - r * 0.46, cy + r * 0.04], [cx - r * 0.12, cy + r * 0.38], [cx + r * 0.5, cy - r * 0.34]], stroke: col, fill: null, sw: Math.max(2.5, r * 0.2), cap: 'round', ef: 'zeichnen' }));
  E.kreuz = (B, id, cx, cy, r, col, base) => {
    const d = r * 0.38, sw = Math.max(2.5, r * 0.2);
    B.line(Object.assign({}, base, { id: id + ':a', x1: cx - d, y1: cy - d, x2: cx + d, y2: cy + d, stroke: col, sw, cap: 'round', ef: 'zeichnen' }));
    B.line(Object.assign({}, base, { id: id + ':b', x1: cx + d, y1: cy - d, x2: cx - d, y2: cy + d, stroke: col, sw, cap: 'round', ef: 'zeichnen' }));
  };
  /* Spaltenüberschrift klein und gedämpft */
  E.kopf = (B, id, x, y, w, text, base, opt) => B.text(Object.assign({}, base, { id, x, y, w, text, size: B.fs('klein'), weight: 700, color: 'muted', maxLines: 2 }, opt || {}));
  const ohneTrenn = (s) => String(s == null ? '' : s).replace(/­/g, '');
  E.ohneTrenn = ohneTrenn;

  /* ================================================================ 220 Herleitung der Empfehlung in Stufen */
  GS.modul({
    key: 'herleitung', gruppe: 'strategie', name: 'Herleitung der Empfehlung in Stufen', symbol: 'entscheidung',
    kurz: 'Von der Entscheidungsfrage über Ausgangslage, Problem, Ziel, Optionen und Bewertung zur Empfehlung: je Stufe eine Aussage mit Beleg, am Ende laufen alle Stufen in der Empfehlung zusammen. Für den roten Faden einer Entscheidungsvorlage.',
    felder: [
      { k: 'frage', typ: 'text', label: 'Entscheidungsfrage', std: '', hilfe: 'Die Frage, die das Gremium beantworten soll, als ganzer Satz' },
      { k: 'stufen', typ: 'liste', label: 'Stufen der Herleitung', hilfe: 'Drei bis sechs Stufen; jede Aussage baut auf der vorigen auf', sub: [{ k: 'titel', typ: 'text', label: 'Stufe' }, { k: 'aussage', typ: 'area', label: 'Aussage als Satz' }, { k: 'beleg', typ: 'text', label: 'Beleg oder Kennzahl' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] },
      { k: 'empfehlung', typ: 'area', label: 'Empfehlung', std: '', hilfe: 'Ein Satz, der aus den Stufen folgt' },
      { k: 'empfehlungTitel', typ: 'text', label: 'Beschriftung der Empfehlung', std: 'Empfehlung' },
      { k: 'belegTitel', typ: 'text', label: 'Beschriftung der Belege', std: 'Beleg' }],
    plaene: [['std', 'Stufe für Stufe, dann die Empfehlung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Aus Lage, Ziel und Bewertung folgt der zweite Cloud-Standort als Ausweichbetrieb', untertitel: 'Herleitung der Empfehlung für den Ausweichbetrieb der Auftragsabwicklung', quelle: 'Vorlage für die Vorstandssitzung, Beispielinhalte', kennzeichnung: 'vorschlag',
      felder: { frage: 'Wie läuft die Auftragsabwicklung weiter, wenn das Rechenzentrum ausfällt?',
        stufen: [
          { titel: 'Ausgangslage', aussage: 'Die Auftragsabwicklung läuft in einem einzigen Rechenzentrum.', beleg: '1 Standort, kein Umschalttest', symbol: 'server' },
          { titel: 'Problem', aussage: 'Ein Ausfall stoppt die Auslieferung aller Bestellungen.', beleg: '0,9 Mio. Euro Schaden je Tag', symbol: 'vorfall' },
          { titel: 'Ziel', aussage: 'Nach vier Stunden läuft der Betrieb an einem zweiten Standort.', beleg: 'Interne Frist: Mitte 2027', symbol: 'ziel' },
          { titel: 'Optionen', aussage: 'Drei von fünf Wegen erfüllen alle Muss-Kriterien.', beleg: '5 geprüft, 3 zulässig', symbol: 'filter' },
          { titel: 'Bewertung', aussage: 'Der zweite Cloud-Standort ist am schnellsten bereit und bleibt im Budget.', beleg: 'Nutzwert 7,8 von 10', symbol: 'abwaegung' }],
        empfehlung: 'Ausweichbetrieb an einem zweiten Cloud-Standort aufbauen und 1,2 Mio. Euro jährlich freigeben.' }
    },
    build(g, B) {
      const T = B.T, box = B.box, L = B.liste('stufen'); if (!L.length) return B.warnung('Keine Stufen.');
      const n = L.length, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan === 'std';
      const frage = B.f('frage', ''), emp = B.f('empfehlung', ''), empT = B.f('empfehlungTitel', B.t('Empfehlung')), belT = B.f('belegTitel', B.t('Beleg'));
      const stE = plan ? n + 1 : 0, on = T.c.onPrimary;
      if (plan) { L.forEach((s, i) => B.schritt(i + 1, String(s.titel || B.t('Stufe {n}', { n: i + 1 })))); if (emp) B.schritt(n + 1, empT); }
      let y = box.y;
      if (frage) {
        const fh = Math.max(68, B.mass(frage, txt, 700, box.w - 116).h + 30);
        B.rect({ id: 'frage:f', x: box.x, y, w: box.w, h: fh, fill: 'flaeche', rx: 4, st: 0, dim: false });
        B.icon({ id: 'frage:i', x: box.x + 22, y: y + (fh - 42) / 2, s: 42, ref: 'entscheidung', st: 0, dim: false });
        B.text({ id: 'frage', x: box.x + 86, y, w: box.w - 116, h: fh, text: frage, size: txt, weight: 700, color: 'title', va: 'middle', st: 0, dim: false, bind: 'felder.frage' });
        y += fh + 22;
      }
      const big = B.fs(34), empH = emp ? Math.ceil(24 + sm * 1.4 + B.mass(emp, big, 700, box.w - 150).h + 26) : 0, busH = emp ? 58 : 0;
      const gap = 12, step = (box.w + gap) / n, cw = step - gap, sp = 20, kw = cw, pad = 20, chevH = 64;
      const aS = n <= 4 ? txt : lab, hatSym = L.some((s) => s.symbol && GS.iconRef(s.symbol, T)), symH = hatSym ? 62 : 0;
      const bH = Math.max(0, ...L.map((s) => (s.beleg ? sm * 1.4 + B.mass(String(s.beleg), lab, 700, kw - 2 * pad).h + 30 : 0)));
      const need = Math.max(...L.map((s) => pad + symH + B.mass(String(s.aussage || ''), aS, 400, kw - 2 * pad).h + 22 + bH));
      const avail = box.y + box.h - y - chevH - 8 - busH - empH, cardH = Math.max(140, Math.min(avail, need + 18)), cy0 = y + chevH + 8, busY = cy0 + cardH + 22;
      L.forEach((s, i) => {
        const x = box.x + i * step, st = plan ? i + 1 : 0, titel = String(s.titel || ''), base = { st, ord: i, grp: 's' + i, kat: titel, tip: GS.tip(titel, [s.aussage, s.beleg ? belT + ': ' + s.beleg : null]) };
        B.poly(Object.assign({}, base, { id: 's:' + i + ':c', pts: S.chevron(x, y, cw, chevH, sp, i === 0), closed: true, fill: 'primary', ef: 'aufdecken', ori: 'links' }));
        B.text(Object.assign({}, base, { id: 's:' + i + ':n', x: x + (i ? sp : 0) + 14, y, w: 34, h: chevH, text: String(i + 1), size: txt, weight: 700, color: on, va: 'middle', dl: 0.15 }));
        B.text(Object.assign({}, base, { id: 's:' + i + ':t', x: x + (i ? sp : 0) + 50, y, w: cw - sp - (i ? sp : 0) - 58, h: chevH, text: titel, size: lab, weight: 700, color: on, va: 'middle', maxLines: 2, dl: 0.15, bind: 'felder.stufen.' + i + '.titel' }));
        B.rect(Object.assign({}, base, { id: 's:' + i + ':f', x, y: cy0, w: kw, h: cardH, fill: 'panel2', rx: 4, dl: 0.2 }));
        if (hatSym && s.symbol) B.icon(Object.assign({}, base, { id: 's:' + i + ':i', x: x + pad, y: cy0 + pad, s: 44, ref: s.symbol, dl: 0.3 }));
        B.text(Object.assign({}, base, { id: 's:' + i + ':a', x: x + pad, y: cy0 + pad + symH, w: kw - 2 * pad, h: cardH - pad - symH - bH - 8, text: String(s.aussage || ''), size: aS, color: 'text', dl: 0.3, bind: 'felder.stufen.' + i + '.aussage' }));
        if (s.beleg) {
          const by = cy0 + cardH - bH;
          B.line(Object.assign({}, base, { id: 's:' + i + ':bl', x1: x + pad, y1: by, x2: x + kw - pad, y2: by, stroke: 'lineStrong', sw: 1.5, dl: 0.4, role: 'tabelle' }));
          B.text(Object.assign({}, base, { id: 's:' + i + ':bk', x: x + pad, y: by + 10, w: kw - 2 * pad, text: belT, size: sm, color: 'muted', maxLines: 1, dl: 0.4 }));
          B.text(Object.assign({}, base, { id: 's:' + i + ':b', x: x + pad, y: by + 10 + sm * 1.4, w: kw - 2 * pad, h: bH - 10 - sm * 1.4 - 8, text: String(s.beleg), size: lab, weight: 700, color: 'title', dl: 0.45, bind: 'felder.stufen.' + i + '.beleg' }));
        }
        if (emp) B.line({ id: 's:' + i + ':v', x1: x + kw / 2, y1: cy0 + cardH, x2: x + kw / 2, y2: busY, stroke: 'lineStrong', sw: 2, st: stE, ord: 0, role: 'connector', ef: 'zeichnen', dl: 0.04 * i });
      });
      if (emp) {
        const ey = busY + busH - 22, mx = box.x + box.w / 2;
        if (n > 1) B.line({ id: 'bus', x1: box.x + kw / 2, y1: busY, x2: box.x + (n - 1) * step + kw / 2, y2: busY, stroke: 'lineStrong', sw: 2, st: stE, ord: 1, role: 'connector', ef: 'aufdecken', ori: 'links', dl: 0.2 });
        B.line({ id: 'bus:z', x1: mx, y1: busY, x2: mx, y2: ey, stroke: 'lineStrong', sw: 2, arrow: 'end', st: stE, ord: 2, role: 'connector', ef: 'zeichnen', dl: 0.4 });
        B.rect({ id: 'emp:f', x: box.x, y: ey, w: box.w, h: empH, fill: 'primary', rx: 4, st: stE, ord: 3, ef: 'aufdecken', ori: 'links', dl: 0.5, dim: false, tip: GS.tip(empT, [emp]) });
        B.icon({ id: 'emp:i', x: box.x + 30, y: ey + (empH - 56) / 2, s: 56, ref: 'erfuellt', color: on, st: stE, ord: 4, dl: 0.7, dim: false });
        B.text({ id: 'emp:k', x: box.x + 116, y: ey + 22, w: box.w - 150, text: empT, size: sm, weight: 700, color: on, maxLines: 1, st: stE, ord: 4, dl: 0.7, dim: false, bind: 'felder.empfehlungTitel' });
        B.text({ id: 'emp', x: box.x + 116, y: ey + 22 + sm * 1.4, w: box.w - 150, h: empH - 22 - sm * 1.4 - 18, text: emp, size: big, weight: 700, color: on, st: stE, ord: 5, dl: 0.8, dim: false, bind: 'felder.empfehlung' });
      }
    }
  });

  /* ================================================================ 221 Optionen im Steckbrief */
  GS.modul({
    key: 'optionssteckbrief', gruppe: 'entscheidung', name: 'Optionen im Steckbrief nebeneinander', symbol: 'abwaegung',
    kurz: 'Zwei bis vier Optionen als Spalten mit denselben Merkmalen in Worten und Zahlen (Lösung, Kosten, Dauer, Vorteil, Risiko); die empfohlene Option ist gerahmt und benannt. Für den sachlichen Vergleich vor der Bewertung.',
    daten: { spalten: [{ k: 'merkmal', label: 'Merkmal', typ: 'text' }], frei: 'beliebig', min: 1 },
    felder: [
      { k: 'empfehlung', typ: 'text', label: 'Empfohlene Option (Spaltenname)', std: '', hilfe: 'Diese Spalte wird gerahmt und als Empfehlung markiert' },
      { k: 'betont', typ: 'strs', label: 'Merkmale mit Kennzahlen (; getrennt)', std: '', hilfe: 'Zeilen, deren Werte groß und fett erscheinen, zum Beispiel Kosten und Dauer' },
      { k: 'marke', typ: 'text', label: 'Wort an der empfohlenen Option', std: 'Empfehlung' }],
    plaene: [['option', 'Option für Option, dann die Empfehlung'], ['merkmal', 'Merkmal für Merkmal, dann die Empfehlung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Nur der zweite Cloud-Standort ist vor der Frist bereit und jährlich testbar', untertitel: 'Drei Optionen für den Ausweichbetrieb der Auftragsabwicklung im Steckbrief', quelle: 'Angebote und eigene Schätzung, Beispieldaten', kennzeichnung: 'vorschlag',
      felder: { empfehlung: 'Zweiter Cloud-Standort', betont: 'Einmalige Kosten;Kosten je Jahr;Bereit ab' },
      daten: { spalten: [{ k: 'merkmal', label: 'Merkmal', typ: 'text' }, { k: 'a', label: 'Eigenes Rechenzentrum', typ: 'text' }, { k: 'b', label: 'Zweiter Cloud-Standort', typ: 'text' }, { k: 'c', label: 'Dienstleister im Notfall', typ: 'text' }],
        zeilen: [['Lösung', 'Zweites Rechenzentrum in eigener Hand', 'Ausweichbetrieb in einer zweiten Cloud-Region', 'Dienstleister hält ein Ersatzsystem vor'],
          ['Einmalige Kosten', '4,8 Mio. Euro', '0,6 Mio. Euro', '0,2 Mio. Euro'], ['Kosten je Jahr', '0,9 Mio. Euro', '1,2 Mio. Euro', '0,7 Mio. Euro'], ['Bereit ab', 'Ende 2028', 'Mai 2027', 'Anfang 2028'],
          ['Größter Vorteil', 'Volle Kontrolle über Technik und Daten', 'Schnell bereit und jährlich testbar', 'Geringste Kosten'],
          ['Größtes Risiko', 'Aufbau dauert länger als die Frist', 'Bindung an einen Anbieter', 'Kein Umschalttest vor 2028']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), O = B.spalten().filter((s) => s.k !== 'merkmal'); if (!rows.length || !O.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), m = O.length, nR = rows.length, plan = B.plan;
      const name = (o) => ohneTrenn(o.label || o.k), emp = ohneTrenn(B.f('empfehlung', '')), ei = emp ? O.findIndex((o) => name(o) === emp) : -1, marke = B.f('marke', B.t('Empfehlung'));
      if (emp && ei < 0) B.warnung('Empfohlene Option „{o}“ kommt in den Spalten nicht vor.', { o: emp });
      const betont = GS.strs(B.f('betont', '')), gap = 16, mW = Math.min(box.w * 0.2, GS.max(rows.map((r) => GS.textW(String(r.merkmal || ''), lab, 700, T))) + 40), cw = (box.w - mW - gap * (m - 1)) / m;
      const top = box.y + (ei >= 0 ? sm * 0.85 + 4 : 0), kopfH = Math.max(76, Math.max(...O.map((o) => B.mass(o.label || o.k, txt, 700, cw - 96).h)) + 32);
      const y0 = top + kopfH, rh = Math.min(128, (box.y + box.h - y0 - 6) / nR), yEnd = y0 + nR * rh + 6;
      const stO = (j) => (plan === 'option' ? j + 1 : 0), stR = (i) => (plan === 'merkmal' ? i + 1 : 0), stE = plan === 'option' ? m + 1 : plan === 'merkmal' ? nR + 1 : 0;
      if (plan === 'option') { B.schritt(0, B.t('Merkmale')); O.forEach((o, j) => B.schritt(j + 1, name(o))); }
      if (plan === 'merkmal') { B.schritt(0, B.t('Optionen')); rows.forEach((r, i) => B.schritt(i + 1, String(r.merkmal || ''))); }
      if (plan !== 'alles' && ei >= 0) B.schritt(stE, marke);
      O.forEach((o, j) => {
        const x = box.x + mW + j * (cw + gap), base = { st: stO(j), ord: j, grp: o.k, kat: name(o) }, bu = String.fromCharCode(65 + j);
        B.rect(Object.assign({}, base, { id: 'o:' + j + ':f', x, y: top, w: cw, h: yEnd - top, fill: 'panel3', rx: 6 }));
        B.rect(Object.assign({}, base, { id: 'o:' + j + ':k', x, y: top, w: cw, h: kopfH, fill: 'flaeche', rx: 6 }));
        S.nummer(B, 'o:' + j, x + 18, top + (kopfH - 44) / 2, bu, base, { s: 44, fill: 'lineStrong' });
        B.text(Object.assign({}, base, { id: 'o:' + j + ':t', x: x + 78, y: top, w: cw - 96, h: kopfH, text: o.label || o.k, size: txt, weight: 700, color: 'title', va: 'middle', maxLines: 2, dl: 0.1 }));
        if (j === ei) {
          const be = { st: stE, grp: o.k, kat: name(o), dim: false };
          B.rect(Object.assign({}, be, { id: 'e:k', x, y: top, w: cw, h: kopfH, fill: 'primary', rx: 6, ord: 0, ef: 'einblenden' }));
          S.nummer(B, 'e', x + 18, top + (kopfH - 44) / 2, bu, Object.assign({ ord: 1 }, be), { s: 44, fill: 'bg' });
          B.text(Object.assign({}, be, { id: 'e:t', x: x + 78, y: top, w: cw - 96, h: kopfH, text: o.label || o.k, size: txt, weight: 700, color: T.c.onPrimary, va: 'middle', maxLines: 2, ord: 1 }));
          B.rect(Object.assign({}, be, { id: 'e:r', x, y: top, w: cw, h: yEnd - top, fill: null, stroke: 'primary', sw: 4, rx: 6, ord: 2, ef: 'zeichnen' }));
          E.pille(B, 'e:m', x + cw - 18, top - sm * 0.85, marke, Object.assign({ ord: 3, dl: 0.5 }, be), { rechts: true, fill: 'bg', stroke: 'primary', color: GS.textFarbe(T.c.primary, T) });
        }
      });
      rows.forEach((r, i) => {
        const y = y0 + i * rh, mk = String(r.merkmal || ''), fett = betont.includes(mk), st = stR(i);
        B.text({ id: 'm:' + i, x: box.x, y: y + 6, w: mW - 20, h: rh - 6, text: mk, size: lab, weight: 700, color: 'muted', va: 'middle', maxLines: 2, st, ord: i, kat: mk, bind: D.cellBind(r, B, 'merkmal') });
        if (i) B.line({ id: 'm:' + i + ':l', x1: box.x, y1: y + 3, x2: box.x + box.w, y2: y + 3, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
        O.forEach((o, j) => {
          const x = box.x + mW + j * (cw + gap), v = String(r[o.k] == null ? '' : r[o.k]); if (!v) return;
          B.text({ id: 'z:' + i + ':' + j, x: x + 22, y: y + 6, w: cw - 44, h: rh - 6, text: v, size: fett ? txt : lab, weight: fett ? 700 : 400, color: fett ? 'title' : 'text', va: 'middle', st: plan === 'option' ? stO(j) : st, ord: i + j * 0.1, dl: 0.15 + 0.04 * i, grp: o.k, kat: mk, tip: GS.tip(name(o), [mk + ': ' + v]), bind: D.cellBind(r, B, o.k) });
        });
      });
    }
  });

  /* ================================================================ 222 Muss-Kriterien je Option */
  const KO = { ja: ['erfüllt', 'gut'], nein: ['nicht erfüllt', 'kritisch'], offen: ['offen', 'offen'] };
  const koWert = (v) => { const s = String(v == null ? '' : v).trim().toLowerCase(); if (/^(ja|j|x|1|erfüllt|wahr|true|✓|yes|y|met|pass)$/.test(s)) return 'ja'; if (/^(nein|n|0|-|−|nicht erfüllt|falsch|false|no|not met|fail)$/.test(s)) return 'nein'; return 'offen'; };
  const koMarke = (B, id, cx, cy, r, w, base) => {
    const T = B.T, c = T.status[KO[w][1]];
    if (w === 'ja') { B.circle(Object.assign({}, base, { id, cx, cy, r, fill: c, ef: 'wachsen', wvon: 0.2 })); E.haken(B, id + ':h', cx, cy, r, GS.auf(c, T), Object.assign({}, base, { dl: (base.dl || 0) + 0.15, bind: undefined })); }
    else if (w === 'nein') { B.rect(Object.assign({}, base, { id, x: cx - r * 0.92, y: cy - r * 0.92, w: r * 1.84, h: r * 1.84, rx: 3, fill: c, ef: 'wachsen', wvon: 0.2 })); E.kreuz(B, id + ':k', cx, cy, r, GS.auf(c, T), Object.assign({}, base, { dl: (base.dl || 0) + 0.15, bind: undefined })); }
    else { B.circle(Object.assign({}, base, { id, cx, cy, r: r - 2, fill: 'bg', stroke: c, sw: 3, dash: 'fein', ef: 'einblenden' })); if (r >= 15) B.text(Object.assign({}, base, { id: id + ':q', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, text: '?', size: B.fs('klein'), weight: 700, color: 'muted', align: 'center', va: 'middle', bind: undefined })); }
  };
  GS.modul({
    key: 'kokriterien', gruppe: 'entscheidung', name: 'Muss-Kriterien je Option (Vorauswahl)', symbol: 'filter',
    kurz: 'Optionen gegen harte Muss-Kriterien: erfüllt, nicht erfüllt oder offen in Form und Farbe; wer ein Kriterium verfehlt, scheidet mit Grund aus, der Rest geht in die Bewertung. Zeigt, warum Optionen gar nicht erst bewertet werden.',
    daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }], frei: 'beliebig', min: 1 },
    felder: [
      { k: 'weiter', typ: 'text', label: 'Wort für zulässige Optionen', std: 'weiter', hilfe: 'Erscheint rechts bei allen Optionen, die jedes Muss-Kriterium erfüllen' },
      { k: 'klaeren', typ: 'text', label: 'Wort für Optionen mit offenen Punkten', std: 'zu klären' },
      { k: 'legende', typ: 'bool', label: 'Zeichen erklären', std: true }],
    plaene: [['kriterium', 'Kriterium für Kriterium, dann das Ergebnis'], ['option', 'Option für Option'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Nur eine von fünf Optionen erfüllt alle Muss-Kriterien, eine zweite ist noch zu klären', untertitel: 'Vorauswahl für den Ausweichbetrieb: Zellen mit ja, nein oder offen', quelle: 'Anforderungen der Aufsicht und des Fachbereichs, Beispieldaten',
      daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }, { k: 'k1', label: 'Wiederanlauf in vier Stunden', typ: 'text' }, { k: 'k2', label: 'Bereit bis Mitte 2028', typ: 'text' }, { k: 'k3', label: 'Daten bleiben in der EU', typ: 'text' }, { k: 'k4', label: 'Jährlich testbar', typ: 'text' }],
        zeilen: [['Eigenes Rechenzentrum', 'ja', 'nein', 'ja', 'ja'], ['Zweiter Cloud-Standort', 'ja', 'ja', 'ja', 'ja'], ['Dienstleister im Notfall', 'ja', 'ja', 'ja', 'offen'], ['Kaltes Ersatzsystem', 'nein', 'ja', 'ja', 'ja'], ['Nichts ändern', 'nein', 'ja', 'ja', 'nein']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), K = B.spalten().filter((s) => s.k !== 'option'); if (!rows.length || !K.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan, n = rows.length, k = K.length, leg = B.fb('legende', true);
      const wW = B.f('weiter', B.t('weiter')), wK = B.f('klaeren', B.t('zu klären'));
      const R = rows.map((r) => { const w = K.map((c) => koWert(r[c.k])), aus = w.indexOf('nein'); return { r, name: String(r.option || ''), w, aus, offen: w.includes('offen'), nein: K.filter((c, j) => w[j] === 'nein') }; });
      const ok = R.filter((x) => x.aus < 0 && !x.offen).length, kl = R.filter((x) => x.aus < 0 && x.offen).length, weg = n - ok - kl;
      const zahl = K.map((c, j) => R.filter((x) => x.w[j] === 'nein').length), hart = zahl.indexOf(Math.max(...zahl));
      const kHart = zahl[hart] ? ohneTrenn(K[hart].label || K[hart].k) : '';
      const kern = (ok === 1 ? B.t('1 von {n} Optionen erfüllt alle Muss-Kriterien', { n }) : B.t('{a} von {n} Optionen erfüllen alle Muss-Kriterien', { a: ok, n })) + (kl ? (kl === 1 ? B.t(', eine ist noch zu klären') : B.t(', {k} sind noch zu klären', { k: kl })) : '')
        + (weg ? (kHart ? (weg === 1 ? B.t('; eine scheidet aus, am häufigsten an „{k}“', { k: kHart }) : B.t('; {w} scheiden aus, am häufigsten an „{k}“', { w: weg, k: kHart })) : (weg === 1 ? B.t('; eine scheidet aus') : B.t('; {w} scheiden aus', { w: weg }))) : '') + '.';
      const kH = E.kernH(B, kern, box.w), legH = leg ? sm * 2.5 : 0;
      const nameW = Math.min(box.w * 0.27, GS.max(R.map((x) => GS.textW(x.name, txt, 700, T))) + 76), ergW = Math.min(360, box.w * 0.21), cw = (box.w - nameW - ergW) / k;
      const kopfH = Math.max(...K.map((c) => B.mass(c.label || c.k, lab, 700, cw - 20).h)) + sm * 1.5 + 22, y0 = box.y + kopfH;
      const rh = Math.min(100, (box.y + box.h - y0 - legH - kH - 22) / n), mr = Math.min(rh * 0.27, 23);
      const stK = (j) => (plan === 'kriterium' ? j + 1 : 0), stO = (i) => (plan === 'option' ? i + 1 : 0), stE = plan === 'kriterium' ? k + 1 : plan === 'option' ? n + 1 : 0;
      if (plan === 'kriterium') { B.schritt(0, B.t('Optionen')); K.forEach((c, j) => B.schritt(j + 1, ohneTrenn(c.label || c.k))); }
      if (plan === 'option') { B.schritt(0, B.t('Muss-Kriterien')); R.forEach((x, i) => B.schritt(i + 1, x.name)); }
      if (plan !== 'alles') B.schritt(stE, B.t('Ergebnis der Vorauswahl'));
      E.kopf(B, 'kk', box.x + nameW, box.y, box.w - nameW - ergW, B.t('Muss-Kriterien'), { st: 0, dim: false }, { align: 'center' });
      E.kopf(B, 'ke', box.x + box.w - ergW + 24, box.y, ergW - 24, B.t('Ergebnis'), { st: stE, dim: false });
      K.forEach((c, j) => B.text({ id: 'k:' + j, x: box.x + nameW + j * cw + 10, y: box.y + sm * 1.5, w: cw - 20, h: kopfH - sm * 1.5 - 16, text: c.label || c.k, size: lab, weight: 700, color: 'title', align: 'center', va: 'bottom', maxLines: 3, st: stK(j), grp: c.k, kat: ohneTrenn(c.label || c.k), tip: GS.tip(ohneTrenn(c.label || c.k), [zahl[j] ? B.t('{a} von {n} Optionen scheitern hier', { a: zahl[j], n }) : B.t('Alle Optionen bestehen')]) }));
      B.line({ id: 'kopf:l', x1: box.x, y1: y0 - 6, x2: box.x + box.w, y2: y0 - 6, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      R.forEach((x, i) => {
        const y = y0 + i * rh, cy = y + rh / 2, raus = x.aus >= 0, stN = stO(i);
        const tipO = GS.tip(x.name, K.map((c, j) => ohneTrenn(c.label || c.k) + ': ' + B.t(KO[x.w[j]][0])));
        if (!raus) B.rect({ id: 'o:' + i + ':f', x: box.x, y: y + 3, w: box.w, h: rh - 6, fill: 'panel3', rx: 4, st: stE, ord: -1, dim: false, ef: 'einblenden' });
        S.nummer(B, 'o:' + i, box.x + 12, cy - 20, String.fromCharCode(65 + i), { st: stN, ord: i, kat: x.name, tip: tipO }, { s: 40, fill: 'lineStrong' });
        const t = B.text({ id: 'o:' + i + ':t', x: box.x + 68, y: cy, vAnchor: 'middle', w: nameW - 84, text: x.name, size: txt, weight: 700, color: 'text', maxLines: 2, st: stN, ord: i, kat: x.name, tip: tipO, zv: raus && plan !== 'alles' ? { [stE]: { color: T.c.muted } } : undefined, bind: D.cellBind(x.r, B, 'option') });
        if (raus && plan === 'alles') t.color = T.c.muted;
        /* ausgeschiedene Option durchgestrichen, jede Zeile des Namens (ein Element, gleich in allen Sprachen) */
        if (raus) { const zh = t.size * t.lh; B.path({ id: 'o:' + i + ':s', segs: [].concat(...t.lines.map((l, q) => { const yy = t.y + (q + 0.5) * zh + 2; return [['M', box.x + 64, yy], ['L', box.x + 72 + GS.textW(l, t.size, 700, T), yy]]; })), fill: null, stroke: 'muted', sw: 2, st: stE, ord: i, ef: 'zeichnen', dim: false }); }
        K.forEach((c, j) => koMarke(B, 'c:' + i + ':' + j, box.x + nameW + j * cw + cw / 2, cy, mr, x.w[j], { st: plan === 'kriterium' ? stK(j) : stN, ord: i + j * 0.1, dl: 0.05 * i, grp: c.k, kat: B.t(KO[x.w[j]][0]), tip: GS.tip(x.name, [ohneTrenn(c.label || c.k) + ': ' + B.t(KO[x.w[j]][0])]), bind: D.cellBind(x.r, B, c.k) }));
        const ex = box.x + box.w - ergW + 24, eb = { st: stE, ord: i, dl: 0.1 * i, kat: x.name, dim: false };
        if (raus) B.text(Object.assign({}, eb, { id: 'e:' + i, x: ex, y: y + 6, w: ergW - 36, h: rh - 12, text: B.t('scheidet aus: {k}', { k: x.nein.map((c) => ohneTrenn(c.label || c.k)).join(', ') }), size: sm, color: 'muted', va: 'middle', maxLines: 3 }));
        else if (x.offen) E.pille(B, 'e:' + i, ex, cy - sm * 0.95, wK, eb, { fill: null, stroke: 'lineStrong', h: Math.round(sm * 1.9) });
        else E.pille(B, 'e:' + i, ex, cy - sm * 0.95, wW, eb, { h: Math.round(sm * 1.9) });
        if (i) B.line({ id: 'o:' + i + ':l', x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
      });
      const yT = y0 + n * rh;
      B.line({ id: 'fuss:l', x1: box.x, y1: yT, x2: box.x + box.w, y2: yT, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
      if (leg) {
        let lx = box.x + nameW; const ly = yT + sm * 1.25, r = sm * 0.6;
        ['ja', 'nein', 'offen'].forEach((w) => { koMarke(B, 'leg:' + w, lx + r, ly, r, w, { st: 0, dim: false, role: 'legende' }); const t = B.text({ id: 'leg:' + w + ':t', x: lx + 2 * r + 10, y: ly, vAnchor: 'middle', text: B.t(KO[w][0]), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); lx += 2 * r + 10 + t.w + 36; });
      }
      E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: stE, ord: n + 1, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 223 Kriterien und Gewichtung */
  GS.modul({
    key: 'kriteriengewichte', gruppe: 'entscheidung', name: 'Kriterien und Gewichtung (Kriterienbaum)', symbol: 'abwaegung',
    kurz: 'Bewertungskriterien in Gruppen mit Gewicht: links die Gruppen als Anteile von 100 %, rechts jedes Kriterium mit Gewicht als Balken und der Angabe, woran es gemessen wird. Legt offen, womit bewertet wird, bevor Optionen Punkte erhalten.',
    felder: [
      { k: 'kriterien', typ: 'liste', label: 'Kriterien', hilfe: 'Gewichte in Punkten oder Prozent; die Summe wird auf 100 % umgerechnet', sub: [{ k: 'gruppe', typ: 'text', label: 'Gruppe' }, { k: 'kriterium', typ: 'text', label: 'Kriterium' }, { k: 'gewicht', typ: 'zahl', label: 'Gewicht' }, { k: 'messung', typ: 'text', label: 'Gemessen an' }] },
      { k: 'kopfMessung', typ: 'text', label: 'Überschrift der Messgröße', std: 'Gemessen an' },
      { k: 'kernsatz', typ: 'bool', label: 'Kernsatz zeigen', std: true }],
    plaene: [['gruppe', 'Gruppe für Gruppe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Sicherheit und Aufsicht entscheiden zu 40 %, die Kosten wiegen so schwer wie der Wiederanlauf', untertitel: 'Kriterien und Gewichte für die Bewertung der Optionen zum Ausweichbetrieb', quelle: 'Bewertungsteam, abgestimmt mit Fachbereich und Risikomanagement', kennzeichnung: 'vorschlag',
      felder: { kriterien: [
        { gruppe: 'Sicherheit und Aufsicht', kriterium: 'Wiederanlaufzeit', gewicht: 20, messung: 'Stunden bis zum Betrieb' }, { gruppe: 'Sicherheit und Aufsicht', kriterium: 'Testbarkeit', gewicht: 10, messung: 'Umschalttests je Jahr' }, { gruppe: 'Sicherheit und Aufsicht', kriterium: 'Datenstandort', gewicht: 10, messung: 'Region der Datenhaltung' },
        { gruppe: 'Wirtschaftlichkeit', kriterium: 'Kosten über fünf Jahre', gewicht: 20, messung: 'Barwert in Mio. Euro' }, { gruppe: 'Wirtschaftlichkeit', kriterium: 'Bindung an Anbieter', gewicht: 10, messung: 'Monate bis zum Ausstieg' },
        { gruppe: 'Umsetzung', kriterium: 'Zeit bis zum Betrieb', gewicht: 15, messung: 'Monate ab Beschluss' }, { gruppe: 'Umsetzung', kriterium: 'Belastung des Kernteams', gewicht: 10, messung: 'Personentage' }, { gruppe: 'Umsetzung', kriterium: 'Erfahrung im Haus', gewicht: 5, messung: 'Zahl der Referenzen' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan === 'gruppe';
      const L = B.liste('kriterien').map((c, i) => ({ c, i, g: String(c.gruppe || B.t('Kriterien')), w: Math.max(0, GS.num(c.gewicht) || 0) })), sum = GS.sum(L.map((x) => x.w));
      if (!L.length || !sum) return B.warnung('Keine Kriterien mit Gewicht.');
      const G = []; L.forEach((x) => { let gr = G.find((q) => q.name === x.g); if (!gr) G.push(gr = { name: x.g, items: [], w: 0 }); gr.items.push(x); gr.w += x.w; x.p = x.w / sum; });
      const n = L.length, top3 = L.slice().sort((a, b) => b.w - a.w).slice(0, Math.min(3, n)), gMax = G.slice().sort((a, b) => b.w - a.w)[0];
      const umg = Math.abs(sum - 100) > 0.01, kw = { g: gMax.name, p: GS.fmt(gMax.w / sum * 100, 0) };
      const kern = n > 3 ? (Object.assign(kw, { k: top3.map((x) => String(x.c.kriterium || '')).join(', '), q: GS.fmt(GS.sum(top3.map((x) => x.p)) * 100, 0) }), umg ? B.t('„{g}“ trägt {p} % des Gewichts; die drei schwersten Kriterien ({k}) zusammen {q} % (Gewichte auf 100 % umgerechnet).', kw) : B.t('„{g}“ trägt {p} % des Gewichts; die drei schwersten Kriterien ({k}) zusammen {q} %.', kw))
        : (Object.assign(kw, { k: String(top3[0].c.kriterium || ''), q: GS.fmt(top3[0].p * 100, 0) }), umg ? B.t('„{g}“ trägt {p} % des Gewichts; das schwerste Kriterium ist {k} mit {q} % (Gewichte auf 100 % umgerechnet).', kw) : B.t('„{g}“ trägt {p} % des Gewichts; das schwerste Kriterium ist {k} mit {q} %.', kw));
      const mitK = B.fb('kernsatz', true), kH = mitK ? E.kernH(B, kern, box.w) + 22 : 0, kopfH = sm * 1.9, gg = 14;
      const y0 = box.y + kopfH, rowH = Math.min(78, (box.h - kopfH - kH - gg * (G.length - 1)) / n), Ht = n * rowH + gg * (G.length - 1);
      const barW = 60, bandW = 64, bx = box.x + barW + bandW, big = B.fs(38), pW = GS.textW(E.pc(100, 0), big, 700, T) + 20, gW = Math.min(360, pW + 20 + GS.max(G.map((q) => GS.textW(q.name, lab, 700, T))) / 1.6 + 30);
      const rx = bx + gW, restW = box.x + box.w - rx, nW = Math.min(restW * 0.34, GS.max(L.map((x) => GS.textW(String(x.c.kriterium || ''), lab, 700, T))) + 30), mW = Math.min(restW * 0.3, GS.max(L.map((x) => GS.textW(String(x.c.messung || ''), sm, 400, T))) + 24);
      const vW = GS.textW(E.pc(100, 0), lab, 700, T) + 16, zx = rx + nW, zW = restW - nW - mW - vW - 30, pMax = GS.max(L.map((x) => x.p)), xs = (p) => zW * p / pMax;
      E.kopf(B, 'kg', bx + 18, box.y, gW - 18, B.t('Gruppe mit Anteil'), { st: 0, dim: false }, { maxLines: 1 });
      E.kopf(B, 'kn', rx, box.y, nW + zW, B.t('Kriterium mit Gewicht'), { st: 0, dim: false }, { maxLines: 1 });
      E.kopf(B, 'km', box.x + box.w - mW, box.y, mW, B.f('kopfMessung', B.t('Gemessen an')), { st: 0, dim: false }, { maxLines: 1, bind: 'felder.kopfMessung' });
      if (plan) G.forEach((q, gi) => B.schritt(gi + 1, q.name));
      let yb = y0, ys = y0, ri = 0;
      G.forEach((q, gi) => {
        const col = B.ser(gi), st = plan ? gi + 1 : 0, bh = q.items.length * rowH, sh = (Ht - 3 * (G.length - 1)) * q.w / sum, pt = E.pc(q.w / sum * 100, 0);
        const base = { st, ord: gi, grp: 'g' + gi, kat: q.name, tip: GS.tip(q.name, [B.t('{p} des Gewichts', { p: pt }), B.tn(q.items.length, '1 Kriterium', '{n} Kriterien')]) };
        B.rect(Object.assign({}, base, { id: 'g:' + gi + ':s', x: box.x, y: ys, w: barW, h: sh, fill: col, ef: 'wachsen', ori: 'oben', ankerY: ys }));
        B.poly(Object.assign({}, base, { id: 'g:' + gi + ':b', pts: [[box.x + barW, ys], [bx, yb], [bx, yb + bh], [box.x + barW, ys + sh]], closed: true, fill: GS.mix(col, T.c.bg, 0.8), ef: 'aufdecken', ori: 'links', dl: 0.2 }));
        B.rect(Object.assign({}, base, { id: 'g:' + gi + ':f', x: bx, y: yb, w: box.x + box.w - bx, h: bh, fill: 'panel3', stroke: col, sw: 2, rx: 4, ef: 'einblenden', dl: 0.25 }));
        B.text(Object.assign({}, base, { id: 'g:' + gi + ':p', x: bx + 22, y: yb, w: pW, h: bh, text: pt, size: big, weight: 700, color: GS.textFarbe(col, T, T.c.panel3), va: 'middle', maxLines: 1, dl: 0.35, ef: 'zaehlen', zahl: { wert: q.w / sum * 100, dec: 0, suffix: GS.einheitSuffix('%') } }));
        B.text(Object.assign({}, base, { id: 'g:' + gi + ':t', x: bx + 22 + pW, y: yb + 4, w: gW - pW - 36, h: bh - 8, text: q.name, size: lab, weight: 700, color: 'text', va: 'middle', maxLines: Math.max(1, Math.floor((bh - 8) / (lab * T.font.lh))), dl: 0.35, bind: 'felder.kriterien.' + q.items[0].i + '.gruppe' }));
        q.items.forEach((x, j) => {
          const y = yb + j * rowH, cy = y + rowH / 2, kn = String(x.c.kriterium || ''), w = Math.max(3, xs(x.p)), bhh = Math.min(26, rowH * 0.36), vd = x.p * 100 % 1 > 0.05 && x.p * 100 % 1 < 0.95 ? 1 : 0, vt = E.pc(x.p * 100, vd);
          const b2 = { st, ord: gi + (j + 1) * 0.1, dl: 0.4 + 0.08 * j, grp: 'g' + gi, kat: kn, tip: GS.tip(kn, [B.t('Gewicht {p}', { p: vt }), B.t('Rang {r} von {n}', { r: L.slice().sort((a, b) => b.w - a.w).indexOf(x) + 1, n }), x.c.messung ? B.f('kopfMessung', B.t('Gemessen an')) + ': ' + x.c.messung : null]) };
          if (j) B.line(Object.assign({}, b2, { id: 'c:' + x.i + ':l', x1: rx, y1: y, x2: box.x + box.w - 14, y2: y, stroke: 'line', sw: 1.5, role: 'tabelle' }));
          B.text(Object.assign({}, b2, { id: 'c:' + x.i + ':t', x: rx, y: y + 4, w: nW - 16, h: rowH - 8, text: kn, size: lab, weight: 700, color: 'text', va: 'middle', maxLines: 2, bind: 'felder.kriterien.' + x.i + '.kriterium' }));
          B.rect(Object.assign({}, b2, { id: 'c:' + x.i, x: zx, y: cy - bhh / 2, w, h: bhh, fill: col, rx: 2, ef: 'wachsen', ori: 'links', bind: 'felder.kriterien.' + x.i + '.gewicht' }));
          B.text(Object.assign({}, b2, { id: 'c:' + x.i + ':v', x: zx + w + 12, y: cy, vAnchor: 'middle', text: vt, size: lab, weight: 700, color: 'text', dl: b2.dl + 0.2, ef: 'zaehlen', zahl: { wert: x.p * 100, dec: vd, suffix: GS.einheitSuffix('%') } }));
          if (x.c.messung) B.text(Object.assign({}, b2, { id: 'c:' + x.i + ':m', x: box.x + box.w - mW, y: y + 4, w: mW - 14, h: rowH - 8, text: String(x.c.messung), size: sm, color: 'muted', va: 'middle', maxLines: 2, dl: b2.dl + 0.2, bind: 'felder.kriterien.' + x.i + '.messung' }));
          ri++;
        });
        yb += bh + gg; ys += sh + 3;
      });
      if (mitK) E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: plan ? G.length : 0, ord: 9, dl: 0.6, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 224 Empfehlung mit Gründen */
  GS.modul({
    key: 'empfehlung', gruppe: 'entscheidung', name: 'Empfehlung mit Gründen, Bedingungen und Alternativen', symbol: 'entscheidung',
    kurz: 'Die Empfehlung als Satz mit ihren Eckwerten, darunter die tragenden Gründe mit Beleg; rechts die Bedingungen, unter denen sie gilt, und die geprüften, aber verworfenen Alternativen mit Grund. Beantwortet die Fragen eines Gremiums in ihrer üblichen Reihenfolge.',
    felder: [
      { k: 'empfehlung', typ: 'area', label: 'Empfehlung', std: '', hilfe: 'Ein Satz: was soll beschlossen werden' },
      { k: 'eckwerte', typ: 'liste', label: 'Eckwerte der Empfehlung', hilfe: 'Zwei bis vier Zahlen, zum Beispiel Kosten, Dauer, Wirkung', sub: [{ k: 'wert', typ: 'text', label: 'Wert' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }] },
      { k: 'gruende', typ: 'liste', label: 'Gründe', sub: [{ k: 'titel', typ: 'text', label: 'Grund als Satz' }, { k: 'beleg', typ: 'text', label: 'Beleg' }] },
      { k: 'bedingungen', typ: 'strs', label: 'Bedingungen (; getrennt)', std: '', hilfe: 'Auflagen oder Voraussetzungen, unter denen die Empfehlung gilt' },
      { k: 'verworfen', typ: 'liste', label: 'Verworfene Alternativen', sub: [{ k: 'option', typ: 'text', label: 'Alternative' }, { k: 'grund', typ: 'text', label: 'Warum verworfen' }] },
      { k: 'kopf', typ: 'text', label: 'Zeile über der Empfehlung', std: 'Wir empfehlen' },
      { k: 'titelGruende', typ: 'text', label: 'Überschrift der Gründe', std: 'Warum diese Option' }, { k: 'titelBedingungen', typ: 'text', label: 'Überschrift der Bedingungen', std: 'Unter diesen Bedingungen' }, { k: 'titelVerworfen', typ: 'text', label: 'Überschrift der Alternativen', std: 'Geprüft und verworfen' }],
    plaene: [['std', 'Empfehlung, Gründe, Bedingungen, Alternativen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der zweite Cloud-Standort sichert den Betrieb vor der Frist und bleibt im Budget', untertitel: 'Empfehlung an den Vorstand zum Ausweichbetrieb der Auftragsabwicklung', quelle: 'Vorlage für die Vorstandssitzung, Beispielinhalte', kennzeichnung: 'vorschlag',
      felder: { empfehlung: 'Ausweichbetrieb an einem zweiten Cloud-Standort aufbauen und im Mai 2027 in Betrieb nehmen.',
        eckwerte: [{ wert: '1,2 Mio. Euro', text: 'Kosten je Jahr' }, { wert: '9 Monate', text: 'bis zum Betrieb' }, { wert: '4 Stunden', text: 'Wiederanlauf' }],
        gruende: [{ titel: 'Als einzige Option vor der internen Frist bereit', beleg: 'Betrieb ab Mai 2027, Frist Mitte 2027' }, { titel: 'Höchster Nutzwert bei mittleren Kosten', beleg: '7,8 von 10 Punkten, 6,6 Mio. Euro in fünf Jahren' }, { titel: 'Der Ernstfall lässt sich jedes Jahr üben', beleg: 'Umschalttest ohne Betriebsunterbrechung' }],
        bedingungen: 'Ausstieg in zwölf Monaten vertraglich gesichert;Datenhaltung nur in der EU;Erster Umschalttest vor der Abnahme',
        verworfen: [{ option: 'Eigenes Rechenzentrum', grund: 'Erst Ende 2028 bereit, 4,8 Mio. Euro Investition' }, { option: 'Dienstleister im Notfall', grund: 'Kein Umschalttest vor 2028 möglich' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan === 'std', on = T.c.onPrimary;
      const emp = B.f('empfehlung', ''), EW = B.liste('eckwerte').slice(0, 4), GR = B.liste('gruende'), BD = GS.strs(B.f('bedingungen', '')), VW = B.liste('verworfen');
      if (!emp && !GR.length) return B.warnung('Keine Empfehlung.');
      const rechts = BD.length || VW.length, gap = 48, wL = rechts ? Math.round(box.w * 0.6) : box.w, xR = box.x + wL + gap, wR = box.w - wL - gap;
      const s1 = plan ? 1 : 0, s2 = plan ? 2 : 0, s3 = plan ? (BD.length ? 3 : 2) : 0;
      if (plan) { B.schritt(0, B.t('Empfehlung')); if (GR.length) B.schritt(1, B.f('titelGruende', B.t('Warum diese Option'))); if (BD.length) B.schritt(2, B.f('titelBedingungen', B.t('Unter diesen Bedingungen'))); if (VW.length) B.schritt(s3, B.f('titelVerworfen', B.t('Geprüft und verworfen'))); }
      /* Empfehlung als Fläche in der Leitfarbe mit Eckwerten */
      const big = B.fs(36), kz = B.fs(40), pad = 30, eh = B.mass(emp, big, 700, wL - 2 * pad).h, ew = EW.length ? (wL - 2 * pad) / EW.length : 0;
      const ewH = EW.length ? kz * 1.25 + Math.max(...EW.map((e) => B.mass(String(e.text || ''), sm, 400, ew - 20).h)) : 0, heroH = Math.ceil(pad - 4 + sm * 1.5 + eh + (EW.length ? 26 + 22 + ewH : 0) + pad - 6);
      let y = box.y;
      B.rect({ id: 'emp:f', x: box.x, y, w: wL, h: heroH, fill: 'primary', rx: 6, st: 0, dim: false, ef: 'aufdecken', ori: 'links', tip: GS.tip(B.f('kopf', B.t('Wir empfehlen')), [emp]) });
      B.text({ id: 'emp:k', x: box.x + pad, y: y + pad - 4, w: wL - 2 * pad, text: B.f('kopf', B.t('Wir empfehlen')), size: sm, weight: 700, color: on, maxLines: 1, st: 0, dim: false, dl: 0.3, bind: 'felder.kopf' });
      B.text({ id: 'emp', x: box.x + pad, y: y + pad - 4 + sm * 1.5, w: wL - 2 * pad, h: eh + 4, text: emp, size: big, weight: 700, color: on, st: 0, dim: false, dl: 0.4, bind: 'felder.empfehlung' });
      if (EW.length) {
        const ly = y + pad - 4 + sm * 1.5 + eh + 26;
        B.line({ id: 'emp:l', x1: box.x + pad, y1: ly, x2: box.x + wL - pad, y2: ly, stroke: on, sw: 1.5, op: 0.5, st: 0, dim: false, dl: 0.5, ef: 'aufdecken', ori: 'links' });
        EW.forEach((e, i) => {
          const ex = box.x + pad + i * ew, b = { st: 0, dim: false, ord: i, dl: 0.6 + 0.1 * i, tip: GS.tip(String(e.text || ''), [String(e.wert || '')]) };
          B.text(Object.assign({}, b, { id: 'ew:' + i, x: ex, y: ly + 22, w: ew - 20, text: String(e.wert || ''), size: kz, weight: 700, color: on, maxLines: 1, bind: 'felder.eckwerte.' + i + '.wert' }));
          B.text(Object.assign({}, b, { id: 'ew:' + i + ':t', x: ex, y: ly + 22 + kz * 1.25, w: ew - 20, text: String(e.text || ''), size: sm, color: on, bind: 'felder.eckwerte.' + i + '.text' }));
        });
      }
      y += heroH + 34;
      if (GR.length) {
        const yk = S.kopf(B, 'kg', box.x, y, wL, B.f('titelGruende', B.t('Warum diese Option')), { st: s1 }, { bind: 'felder.titelGruende' }) + 10;
        const zh = Math.min(132, (box.y + box.h - yk) / GR.length);
        GR.forEach((r, i) => {
          const zy = yk + i * zh, b = { st: s1, ord: i + 1, dl: 0.12 * i, grp: 'gr' + i, tip: GS.tip(String(r.titel || ''), [r.beleg]) }, th = B.mass(String(r.titel || ''), txt, 700, wL - 70).h, bh = r.beleg ? B.mass(String(r.beleg), lab, 400, wL - 70).h : 0, oy = zy + Math.max(8, (zh - th - bh - 4) / 2);
          if (i) B.line(Object.assign({}, b, { id: 'gr:' + i + ':l', x1: box.x, y1: zy, x2: box.x + wL, y2: zy, stroke: 'line', sw: 1.5, role: 'tabelle' }));
          S.nummer(B, 'gr:' + i, box.x, oy + 2, i + 1, b, { s: 44 });
          B.text(Object.assign({}, b, { id: 'gr:' + i + ':t', x: box.x + 66, y: oy, w: wL - 70, text: String(r.titel || ''), size: txt, weight: 700, color: 'title', bind: 'felder.gruende.' + i + '.titel' }));
          if (r.beleg) B.text(Object.assign({}, b, { id: 'gr:' + i + ':b', x: box.x + 66, y: oy + th + 4, w: wL - 70, text: String(r.beleg), size: lab, color: 'muted', bind: 'felder.gruende.' + i + '.beleg' }));
        });
      }
      if (!rechts) return;
      let yr = box.y;
      B.line({ id: 'trenn', x1: xR - gap / 2, y1: box.y, x2: xR - gap / 2, y2: box.y + box.h, stroke: 'line', sw: 1.5, st: plan ? Math.min(s2, s3) : 0, dim: false, role: 'tabelle' });
      if (BD.length) {
        yr = S.kopf(B, 'kb', xR, yr, wR, B.f('titelBedingungen', B.t('Unter diesen Bedingungen')), { st: s2 }, { bind: 'felder.titelBedingungen' }) + 18;
        BD.forEach((t, i) => {
          const h = B.mass(t, lab, 400, wR - 48).h, b = { st: s2, ord: i + 1, dl: 0.1 * i, tip: GS.tip(B.t('Bedingung {n}', { n: i + 1 }), [t]) }, ks = 26;
          B.rect(Object.assign({}, b, { id: 'bd:' + i + ':k', x: xR, y: yr + 2, w: ks, h: ks, rx: 4, fill: 'bg', stroke: 'primary', sw: 2.5 }));
          E.haken(B, 'bd:' + i + ':h', xR + ks / 2, yr + 2 + ks / 2, ks / 2, T.c.primary, Object.assign({}, b, { dl: b.dl + 0.2 }));
          B.text(Object.assign({}, b, { id: 'bd:' + i, x: xR + 44, y: yr, w: wR - 48, text: t, size: lab, color: 'text' }));
          yr += h + 18;
        });
        yr += 22;
      }
      if (VW.length) {
        yr = S.kopf(B, 'kv', xR, yr, wR, B.f('titelVerworfen', B.t('Geprüft und verworfen')), { st: s3 }, { linie: 'lineStrong', bind: 'felder.titelVerworfen' }) + 18;
        VW.forEach((v, i) => {
          const b = { st: s3, ord: i + 1, dl: 0.1 * i, tip: GS.tip(String(v.option || ''), [v.grund]) };
          E.kreuz(B, 'vw:' + i + ':x', xR + 13, yr + lab * 0.62, 17, T.c.muted, b);
          const t = B.text(Object.assign({}, b, { id: 'vw:' + i, x: xR + 44, y: yr, w: wR - 48, text: String(v.option || ''), size: lab, weight: 700, color: 'text', bind: 'felder.verworfen.' + i + '.option' }));
          yr += t.h + 2;
          if (v.grund) { const u = B.text(Object.assign({}, b, { id: 'vw:' + i + ':g', x: xR + 44, y: yr, w: wR - 48, text: String(v.grund), size: sm, color: 'muted', bind: 'felder.verworfen.' + i + '.grund' })); yr += u.h; }
          yr += 18;
        });
      }
    }
  });
})();
