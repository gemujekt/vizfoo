/* vizfoo · Module: Vorlagen für Strategie und Architektur (Teil 1)
   Problembaum, Strategiekaskade, Drei Horizonte, Profit Pool, Maßnahmenkostenkurve, Wachstumsmatrix, Priorisierung, Wertrampe. */
'use strict';

(() => {
  const S = GS.S, stufe = GS.A.stufe, marke = GS.A.marke;
  const leer = (v) => v === '' || v == null;
  /* Prozentangabe in der Inhaltssprache (12 % oder 12%) */
  const pc = (v, dec) => GS.fmt(v, dec) + GS.einheitSuffix('%');
  /* Stufen hoch, mittel, niedrig auch auf Englisch erkennen */
  const sichWort = (v) => { const s = String(v || '').trim().toLowerCase(); return { high: 'hoch', medium: 'mittel', mid: 'mittel', low: 'niedrig' }[s] || s; };
  const dez = (B, vals) => (leer(B.f('dec', '')) ? GS.decFor(vals) : B.fn('dec', 0));
  const F = { einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '' }, dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' } };
  /* Quadrantenmatrix: Rahmen, Kreuz, Beschriftung der Felder */
  const quadranten = (B, x0, y0, x1, y1, xm, ym, namen, st, opt) => {
    opt = opt || {}; const sm = B.fs('klein');
    [[x0, y0, xm, ym], [xm, y0, x1, ym], [x0, ym, xm, y1], [xm, ym, x1, y1]].forEach(([a, b, c, d], q) => {
      B.rect({ id: 'qf:' + q, x: a, y: b, w: c - a, h: d - b, fill: opt.hebe === q ? 'panel2' : 'panel3', st, dim: false, role: 'raster' });
      if (namen[q]) B.text({ id: 'qn:' + q, x: q % 2 ? c - 12 : a + 12, y: q < 2 ? b + 10 : d - sm * 1.45, anchor: q % 2 ? 'end' : 'start', text: namen[q], size: sm, weight: 700, color: opt.hebe === q ? 'title' : 'muted', st, dim: false });
    });
    B.line({ id: 'qx', x1: x0, y1: ym, x2: x1, y2: ym, stroke: 'bg', sw: 4, st, dim: false, role: 'raster' }); B.line({ id: 'qy', x1: xm, y1: y0, x2: xm, y2: y1, stroke: 'bg', sw: 4, st, dim: false, role: 'raster' });
  };
  GS.A.quadranten = quadranten;

  /* ================================================================ 125 Problembaum mit Hypothesen */
  const HST = { bestaetigt: ['bestätigt', 'primary'], offen: ['offen', 'lineStrong'], widerlegt: ['widerlegt', 'muted'] };
  GS.modul({
    key: 'issuetree', gruppe: 'strategie', name: 'Problembaum mit Hypothesen', symbol: 'entscheidung',
    kurz: 'Leitfrage links, darunter überschneidungsfreie Teilfragen bis zu den prüfbaren Hypothesen; jede Hypothese mit Status in Form und Wort und dem Beleg dazu.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Knoten', sub: [{ k: 'id', typ: 'text', label: 'Kürzel' }, { k: 'text', typ: 'text', label: 'Frage oder Hypothese' }, { k: 'eltern', typ: 'text', label: 'Übergeordnetes Kürzel (leer = Leitfrage)' }, { k: 'status', typ: 'auswahl', label: 'Status (nur Hypothesen)', opt: [['', 'keiner'], ['bestaetigt', 'bestätigt'], ['offen', 'offen'], ['widerlegt', 'widerlegt']] }, { k: 'beleg', typ: 'text', label: 'Beleg oder nächster Schritt' }] }],
    plaene: [['ebene', 'Ebene für Ebene, dann Befund'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Erkennungszeit sinkt vor allem durch bessere Daten, nicht durch mehr Personal', untertitel: 'Problembaum zur Leitfrage, Stand der Hypothesenprüfung nach vier Wochen', quelle: 'Diagnose SOC, Beispielinhalte',
      felder: { knoten: [
        { id: 'L', text: 'Wie halbieren wir die Zeit bis zur Erkennung bis Ende 2027?', eltern: '' },
        { id: 'A', text: 'Sehen wir die Angriffe überhaupt?', eltern: 'L' }, { id: 'B', text: 'Erkennen wir sie schnell genug?', eltern: 'L' }, { id: 'C', text: 'Handeln wir sofort?', eltern: 'L' },
        { id: 'A1', text: 'Ein Drittel der Cloud-Protokolle fehlt', eltern: 'A', status: 'bestaetigt', beleg: '34 % der Konten ohne Protokoll' }, { id: 'A2', text: 'Endgeräte sind vollständig abgedeckt', eltern: 'A', status: 'bestaetigt', beleg: '99 % mit EDR' },
        { id: 'B1', text: 'Regeln erzeugen zu viele Fehlalarme', eltern: 'B', status: 'bestaetigt', beleg: '71 % Fehlalarme im Juli' }, { id: 'B2', text: 'Dem Team fehlen Analysten', eltern: 'B', status: 'widerlegt', beleg: 'Auslastung 68 %' },
        { id: 'C1', text: 'Abläufe sind kaum automatisiert', eltern: 'C', status: 'offen', beleg: 'Messung bis 15. November' }, { id: 'C2', text: 'Freigaben dauern zu lange', eltern: 'C', status: 'offen', beleg: 'Interviews mit Fachbereichen' }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('knoten'); if (!L.length) return B.warnung('Keine Knoten.');
      const ids = GS.listeIds(L, 'K'), N = L.map((k, i) => ({ k, i, id: ids[i], kinder: [] })), by = new Map(N.map((n) => [n.id, n]));
      const wurzeln = N.filter((n) => !n.k.eltern || !by.has(String(n.k.eltern).trim())); N.forEach((n) => { const e = by.get(String(n.k.eltern || '').trim()); if (e && e !== n) e.kinder.push(n); });
      if (wurzeln.length > 1) B.warnung('{n} Knoten ohne übergeordneten Knoten; der erste gilt als Leitfrage.', { n: wurzeln.length });
      const tiefe = (n, d, seen) => { if (seen.has(n.id)) return; seen.add(n.id); n.d = d; n.kinder.forEach((c) => tiefe(c, d + 1, seen)); }; tiefe(wurzeln[0], 0, new Set());
      const im = N.filter((n) => n.d != null), D = GS.max(im.map((n) => n.d)) + 1, blaetter = []; const dfs = (n) => { if (!n.kinder.length) blaetter.push(n); n.kinder.forEach(dfs); }; dfs(wurzeln[0]);
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan === 'ebene', belegW = Math.min(360, box.w * 0.24), fussH = sm * 2.2, gx = 56;
      const cw = (box.w - belegW - gx * (D - 1) - 30) / D, rh = (box.h - fussH) / blaetter.length, nh = Math.min(rh - 12, lab * 3.4);
      blaetter.forEach((n, i) => { n.y = box.y + (i + 0.5) * rh; }); const ymid = (n) => (n.kinder.length ? (n.y = GS.sum(n.kinder.map(ymid)) / n.kinder.length) : n.y); ymid(wurzeln[0]);
      if (plan) { GS.range(D).forEach((d) => B.schritt(d, d ? B.t('Ebene {n}', { n: d + 1 }) : B.t('Leitfrage'))); B.schritt(D, B.t('Befund der Hypothesen')); }
      const xOf = (d) => box.x + d * (cw + gx), zahl = { bestaetigt: 0, offen: 0, widerlegt: 0 };
      im.forEach((n) => {
        const x = xOf(n.d), st = plan ? n.d : 0, s = n.k.status && HST[n.k.status] ? n.k.status : null, wurzel = n.d === 0, base = { st, ord: n.y / 1000, grp: n.id, kat: s ? B.t(HST[s][0]) : B.t('Frage') };
        B.rect(Object.assign({}, base, { id: 'n:' + n.id, x, y: n.y - nh / 2, w: cw, h: nh, fill: wurzel ? 'primary' : s ? 'bg' : 'panel2', stroke: wurzel ? null : s ? 'lineStrong' : null, sw: 1.5, rx: 3, dash: s === 'offen' ? 'dash' : null }));
        B.text(Object.assign({}, base, { id: 'n:' + n.id + ':t', x: x + 14, y: n.y - nh / 2, w: cw - 28, h: nh, text: String(n.k.text || ''), size: wurzel ? lab : sm, weight: wurzel || !s ? 700 : 400, color: wurzel ? GS.auf(T.c.primary, T) : s === 'widerlegt' ? 'muted' : 'text', va: 'middle', maxLines: 3, bind: 'felder.knoten.' + n.i + '.text' }));
        if (n.kinder.length) { const xb = x + cw + gx / 2, ys = n.kinder.map((c) => c.y), stK = plan ? n.d + 1 : 0;
          B.line({ id: 'v:' + n.id + ':a', x1: x + cw, y1: n.y, x2: xb, y2: n.y, stroke: 'lineStrong', sw: 2, st: stK, role: 'connector', dim: false });
          B.line({ id: 'v:' + n.id + ':b', x1: xb, y1: Math.min(...ys, n.y), x2: xb, y2: Math.max(...ys, n.y), stroke: 'lineStrong', sw: 2, st: stK, role: 'connector', dim: false, ef: 'zeichnen' });
          n.kinder.forEach((c) => B.line({ id: 'v:' + c.id, x1: xb, y1: c.y, x2: xOf(c.d), y2: c.y, stroke: 'lineStrong', sw: 2, st: stK, role: 'connector', dim: false })); }
        if (s) { zahl[s]++; const sB = plan ? D : 0, xs = xOf(D - 1) + cw + 22, b2 = { st: sB, ord: n.y / 1000, grp: n.id, kat: B.t(HST[s][0]) };
          if (s === 'bestaetigt') B.circle(Object.assign({}, b2, { id: 's:' + n.id, cx: xs + 10, cy: n.y - sm * 0.7, r: 10, fill: 'primary', ef: 'wachsen', wvon: 0 }));
          else if (s === 'offen') B.circle(Object.assign({}, b2, { id: 's:' + n.id, cx: xs + 10, cy: n.y - sm * 0.7, r: 9, fill: 'bg', stroke: 'lineStrong', sw: 3, ef: 'wachsen', wvon: 0 }));
          else B.rect(Object.assign({}, b2, { id: 's:' + n.id, x: xs + 1, y: n.y - sm * 0.7 - 9, w: 18, h: 18, fill: 'bg', stroke: 'muted', sw: 3, ef: 'wachsen', wvon: 0 }));
          B.text(Object.assign({}, b2, { id: 's:' + n.id + ':t', x: xs + 30, y: n.y - sm * 0.7, vAnchor: 'middle', text: B.t(HST[s][0]), size: sm, weight: 700, color: s === 'bestaetigt' ? 'title' : 'muted', dl: 0.1, bind: 'felder.knoten.' + n.i + '.status' }));
          if (n.k.beleg) B.text(Object.assign({}, b2, { id: 's:' + n.id + ':b', x: xs, y: n.y + 2, w: box.x + box.w - xs, text: String(n.k.beleg), size: sm, color: 'text', maxLines: 2, dl: 0.2, bind: 'felder.knoten.' + n.i + '.beleg' })); }
      });
      if (plan) B.hebe(D, im.filter((n) => n.k.status === 'bestaetigt').map((n) => 'n:' + n.id).concat(im.filter((n) => n.k.status === 'bestaetigt').map((n) => 's:' + n.id)));
      B.text({ id: 'fuss', x: box.x, y: box.y + box.h - sm * 1.4, w: box.w, text: B.t('{b} Hypothesen bestätigt, {w} widerlegt, {o} offen. Teilfragen je Ebene überschneidungsfrei und zusammen vollständig.', { b: zahl.bestaetigt, w: zahl.widerlegt, o: zahl.offen }), size: sm, color: 'muted', maxLines: 1, st: plan ? D : 0, dim: false });
    }
  });

  /* ================================================================ 126 Strategiekaskade */
  GS.modul({
    key: 'strategiekaskade', gruppe: 'strategie', name: 'Strategiekaskade (wo spielen, wie gewinnen)', symbol: 'strategie',
    kurz: 'Fünf aufeinander aufbauende Wahlentscheidungen von der Ambition über Spielfeld und Gewinnlogik bis zu Fähigkeiten und Steuerung, jede mit Antwort, Konkretisierung und Messgröße.',
    felder: [{ k: 'stufen', typ: 'liste', label: 'Stufen (von oben nach unten)', sub: [{ k: 'frage', typ: 'text', label: 'Frage' }, { k: 'antwort', typ: 'text', label: 'Antwort' }, { k: 'punkte', typ: 'area', label: 'Konkretisierung (je Zeile)' }, { k: 'kennzahl', typ: 'text', label: 'Messgröße' }] }],
    plaene: [['stufe', 'Stufe für Stufe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Sicherheitsstrategie setzt auf Identität als Spielfeld und Geschwindigkeit als Gewinnlogik', untertitel: 'Strategische Wahlentscheidungen der Informationssicherheit 2027 bis 2030 nach dem Muster „Playing to Win“', quelle: 'Strategieklausur, Beispielinhalte',
      felder: { stufen: [
        { frage: 'Was ist unsere Ambition?', antwort: 'Kein Angriff wird zum Geschäftsrisiko', punkte: 'Schaden je Jahr unter 2 Mio. Euro\nKeine Feststellung der Aufsicht', kennzahl: 'erwarteter Schaden' },
        { frage: 'Wo spielen wir?', antwort: 'Identität, Daten und Lieferkette', punkte: 'Alle Konten mit starker Anmeldung\nKritische Daten klassifiziert\nTop-50-Lieferanten geprüft', kennzahl: 'Abdeckung je Feld' },
        { frage: 'Wie gewinnen wir?', antwort: 'Schneller erkennen als Angreifer sich ausbreiten', punkte: 'Erkennung in unter 15 Minuten\nEindämmung automatisch', kennzahl: 'Zeit bis Eindämmung' },
        { frage: 'Welche Fähigkeiten brauchen wir?', antwort: 'Erkennung als Code, Identitätsplattform, Krisenroutine', punkte: 'Eigenes Detection Engineering\nÜbungen viermal im Jahr', kennzahl: 'Reifegrad je Fähigkeit' },
        { frage: 'Wie steuern wir?', antwort: 'Quartalsweise Lage mit Risikoappetit', punkte: 'Kennzahlen an Vorstand und Aufsichtsrat\nBudget nach Risikominderung', kennzahl: 'Kennzahlen im Appetit' }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('stufen'); if (!L.length) return B.warnung('Keine Stufen.');
      const sm = B.fs('klein'), lab = B.fs('label'), txt = B.fs('text'), box = B.box, n = L.length, plan = B.plan === 'stufe', gap = 14, einzug = Math.min(36, box.w * 0.025);
      const kW = Math.min(300, box.w * 0.2), rh = (box.h - gap * (n - 1)) / n, fW = Math.min(300, box.w * 0.2);
      L.forEach((z, i) => {
        const y = box.y + i * (rh + gap), x = box.x + i * einzug, st = plan ? i + 1 : 0, base = { st, grp: 's' + i, kat: String(z.frage || '') }; if (plan) B.schritt(st, String(z.frage || B.t('Stufe {n}', { n: i + 1 })));
        const w = box.w - kW - 20 - i * einzug, pW = Math.min(440, w * 0.42);
        B.rect(Object.assign({}, base, { id: 's:' + i, x, y, w, h: rh, fill: i === 0 ? 'primary' : 'panel2', rx: 4 }));
        const col = i === 0 ? GS.auf(T.c.primary, T) : null;
        S.nummer(B, 's:' + i, x + 14, y + (rh - 40) / 2, i + 1, base, { s: 40, fill: i === 0 ? 'bg' : 'primary' });
        B.text(Object.assign({}, base, { id: 's:' + i + ':f', x: x + 70, y: y + 8, w: fW - 20, h: rh - 16, text: String(z.frage || ''), size: sm, weight: 700, color: col || 'muted', va: 'middle', maxLines: 3, bind: 'felder.stufen.' + i + '.frage' }));
        B.text(Object.assign({}, base, { id: 's:' + i + ':a', x: x + 70 + fW, y: y + 8, w: w - 70 - fW - pW - 24, h: rh - 16, text: String(z.antwort || ''), size: i === 0 ? txt : lab, weight: 700, color: col || 'title', va: 'middle', maxLines: 3, dl: 0.1, bind: 'felder.stufen.' + i + '.antwort' }));
        B.line(Object.assign({}, base, { id: 's:' + i + ':l', x1: x + w - pW - 12, y1: y + 12, x2: x + w - pW - 12, y2: y + rh - 12, stroke: i === 0 ? 'bg' : 'line', sw: 1.5 }));
        B.text(Object.assign({}, base, { id: 's:' + i + ':p', x: x + w - pW, y: y + 8, w: pW - 14, h: rh - 16, text: S.punkte(z.punkte), size: sm, color: col || 'text', va: 'middle', dl: 0.2, bind: 'felder.stufen.' + i + '.punkte' }));
        const kx = box.x + box.w - kW;
        B.rect(Object.assign({}, base, { id: 'k:' + i, x: kx, y, w: kW, h: rh, fill: 'bg', stroke: 'line', sw: 1.5, rx: 4, dl: 0.25 }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':h', x: kx + 14, y: y + 10, w: kW - 28, text: B.t('Messgröße'), size: sm, color: 'muted', dl: 0.25 }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':t', x: kx + 14, y: y + 10 + sm * 1.3, w: kW - 28, h: rh - 20 - sm * 1.3, text: String(z.kennzahl || ''), size: sm, weight: 700, maxLines: 2, dl: 0.3, bind: 'felder.stufen.' + i + '.kennzahl' }));
        B.line(Object.assign({}, base, { id: 'k:' + i + ':v', x1: x + w, y1: y + rh / 2, x2: kx, y2: y + rh / 2, stroke: 'lineStrong', sw: 2, role: 'connector', dl: 0.25 }));
        if (i) B.line({ id: 'p:' + i, x1: x - einzug + 34, y1: y - gap, x2: x - einzug + 34, y2: y, stroke: 'primary', sw: 3, arrow: 'end', role: 'connector', st, dim: false });
      });
    }
  });

  /* ================================================================ 127 Drei Horizonte */
  GS.modul({
    key: 'horizonte', gruppe: 'plan', name: 'Drei Horizonte des Wachstums', symbol: 'roadmap',
    kurz: 'Kerngeschäft verteidigen, neue Felder ausbauen, Optionen säen: drei Verlaufskurven über die Zeit, darunter die Initiativen je Horizont und die Budgetverteilung heute gegen Ziel.',
    daten: { spalten: [{ k: 'horizont', label: 'Horizont 1 bis 3', typ: 'zahl' }, { k: 'initiative', label: 'Initiative', typ: 'text' }, { k: 'budget', label: 'Budget', typ: 'zahl' }], pflicht: ['horizont'] },
    felder: [{ k: 'namen', typ: 'strs', label: 'Namen der Horizonte', std: 'Kern verteidigen\nNeues ausbauen\nOptionen säen' }, { k: 'zeiten', typ: 'strs', label: 'Zeitrahmen', std: 'bis 12 Monate\n1 bis 3 Jahre\n3 bis 5 Jahre' }, { k: 'ziel', typ: 'text', label: 'Zielverteilung Budget in % (H1;H2;H3)', std: '70;20;10' }, F.einheit],
    plaene: [['horizont', 'Horizont für Horizont'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Mehr als vier von fünf Euro fließen in den Betrieb, neuen Feldern fehlt ein Drittel des Zielbudgets', untertitel: 'Initiativen der Informationssicherheit nach Horizont und Budget 2027 in Mio. Euro', quelle: 'Budgetplanung 2027, Beispieldaten', felder: { einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'horizont', label: 'Horizont', typ: 'zahl' }, { k: 'initiative', label: 'Initiative', typ: 'text' }, { k: 'budget', label: 'Mio. Euro', typ: 'zahl' }],
        zeilen: [[1, 'SOC-Betrieb', 4.1], [1, 'Schwachstellenmanagement', 1.8], [1, 'Identitätsverwaltung', 1.6], [1, 'Prüfungen und Nachweise', 1.2], [2, 'Passkeys für alle', 0.6], [2, 'Erkennung als Code', 0.4], [2, 'Lieferantensteuerung', 0.3], [3, 'KI-Assistenz im SOC', 0.2], [3, 'Quantensichere Verfahren', 0.1]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Initiativen.');
      /* Budget ab null; fehlende und negative Beträge zählen in keiner Summe mit und werden gemeldet */
      const Bg = GS.D.mengen(B, rows, ['budget'])[0], bud = (r) => Bg[rows.indexOf(r)];
      GS.D.meldeSkala(B, rows, ['horizont'], 1, 3, true);
      const nm = GS.strs(B.f('namen', '')), zt = GS.strs(B.f('zeiten', '')), ziel = GS.nums(B.f('ziel', '70;20;10')), ein = B.f('einheit', ''), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan === 'horizont';
      const H = [1, 2, 3].map((h) => ({ h, r: rows.filter((r) => Math.round(GS.num(r.horizont)) === h) })); H.forEach((x) => { x.b = GS.sum(x.r.map(bud)); }); const tot = GS.sum(H.map((x) => x.b)) || 1, d = dez(B, Bg);
      const kH = box.h * 0.4, x0 = box.x + 40, x1 = box.x + box.w, y0 = box.y + 10, y1 = box.y + kH;
      B.line({ id: 'ax', x1: x0, y1, x2: x1, y2: y1, stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, role: 'achse' }); B.line({ id: 'ay', x1: x0, y1, x2: x0, y2: y0, stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, role: 'achse' });
      B.text({ id: 'ax:t', x: x1, y: y1 + 8, anchor: 'end', text: B.t('Zeit'), size: sm, color: 'muted', st: 0, dim: false }); B.text({ id: 'ay:t', x: x0 + 12, y: y0, text: B.t('Wert'), size: sm, color: 'muted', st: 0, dim: false });
      const kurve = [(t) => 0.55 + 0.35 * Math.sin(Math.min(1, t / 0.45) * Math.PI / 2) - 0.45 * Math.max(0, t - 0.45) ** 1.5, (t) => 0.78 / (1 + Math.exp(-(t - 0.5) * 11)), (t) => 0.95 / (1 + Math.exp(-(t - 0.85) * 10))];
      const cols = [T.c.primary, B.ser(2), B.ser(4)], dashes = [null, 'dash', 'dot'];
      /* Anteil gegen Ziel: Platz rechts vom Balken nach der längsten Beschriftung (im Englischen länger), damit sie in der Spalte bleibt */
      const aTxt = H.map((x, i) => B.t('{a} % (Ziel {z} %)', { a: GS.fmt(x.b / tot * 100, 0), z: ziel[i] != null ? GS.fmt(ziel[i], 0) : '–' })), aRes = Math.max(150, GS.max(aTxt.map((t) => GS.textW(t, sm, 700, T))) + 16);
      H.forEach((x, i) => {
        const st = plan ? i + 1 : 0; if (plan) B.schritt(st, B.t('Horizont {h}: {name}', { h: x.h, name: nm[i] || '' }));
        const pts = GS.range(41).map((q) => { const t = q / 40; return [x0 + 10 + t * (x1 - x0 - 30), y1 - 8 - kurve[i](t) * (kH - 30)]; });
        B.poly({ id: 'k:' + i, pts, stroke: cols[i], sw: 4, dash: dashes[i], st, ef: 'zeichnen', grp: 'h' + i });
        const lp = pts[[5, 22, 33][i]]; B.text({ id: 'k:' + i + ':t', x: lp[0] + (i ? 14 : 0), y: i ? lp[1] + 10 : lp[1] - sm * 1.9, anchor: 'start', text: B.t('Horizont {h}', { h: x.h }), size: sm, weight: 700, color: GS.kontrast(cols[i], T.c.bg) >= 4.5 ? cols[i] : 'text', st, fill: 'bg', grp: 'h' + i });
        /* Spalte darunter */
        const cw = (box.w - 2 * 24) / 3, cx = box.x + i * (cw + 24), cy = y1 + 30, base = { st, grp: 'h' + i, kat: nm[i] };
        B.rect(Object.assign({}, base, { id: 'c:' + i, x: cx, y: cy, w: cw, h: 6, fill: cols[i] }));
        B.text(Object.assign({}, base, { id: 'c:' + i + ':t', x: cx, y: cy + 14, w: cw - 120, text: 'H' + x.h + '  ' + (nm[i] || ''), size: lab, weight: 700, color: 'title', maxLines: 1 }));
        B.text(Object.assign({}, base, { id: 'c:' + i + ':z', x: cx, y: cy + 14 + lab * 1.3, w: cw, text: zt[i] || '', size: sm, color: 'muted' }));
        B.text(Object.assign({}, base, { id: 'c:' + i + ':b', x: cx + cw, y: cy + 14, anchor: 'end', text: GS.mitEinheit(GS.fmt(x.b, d), ein), size: lab, weight: 700 }));
        const ly = cy + 14 + lab * 1.3 + sm * 1.6, yEnd = box.y + box.h - sm * 4.4, zh = Math.min(sm * 1.5, (yEnd - ly) / Math.max(1, x.r.length)), bmax = GS.max(Bg) || 1;
        x.r.sort((a, b) => (bud(b) || 0) - (bud(a) || 0)).forEach((r, q) => { const yy = ly + q * zh, bw = (cw * 0.3) * (bud(r) || 0) / bmax;
          B.text(Object.assign({}, base, { id: 'i:' + i + ':' + q, x: cx, y: yy, w: cw * 0.62, h: zh, text: String(r.initiative), size: sm, va: 'middle', maxLines: 1, ord: q * 0.01, bind: GS.D.cellBind(r, B, 'initiative') }));
          const hatB = bud(r) != null; if (hatB) B.rect(Object.assign({}, base, { id: 'i:' + i + ':' + q + ':b', x: cx + cw * 0.64, y: yy + zh / 2 - 6, w: Math.max(2, bw), h: 12, fill: cols[i], ord: q * 0.01, ef: 'wachsen', ori: 'links' }));
          B.text(Object.assign({}, base, { id: 'i:' + i + ':' + q + ':v', x: cx + cw * 0.64 + Math.max(2, bw) + 8, y: yy + zh / 2, vAnchor: 'middle', text: hatB ? GS.fmt(bud(r), d) : '–', size: sm, ord: q * 0.01, bind: GS.D.cellBind(r, B, 'budget') })); });
        /* Anteil heute gegen Ziel */
        const ay = box.y + box.h - sm * 3.6, ant = x.b / tot * 100, zl = ziel[i] != null ? ziel[i] : null, bw = cw - aRes;
        B.rect(Object.assign({}, base, { id: 'a:' + i + ':g', x: cx, y: ay, w: bw, h: 16, fill: 'panel2', dim: false }));
        B.rect(Object.assign({}, base, { id: 'a:' + i, x: cx, y: ay, w: bw * Math.min(100, ant) / 100, h: 16, fill: cols[i], ef: 'wachsen', ori: 'links' }));
        if (zl != null) B.line(Object.assign({}, base, { id: 'a:' + i + ':z', x1: cx + bw * zl / 100, y1: ay - 6, x2: cx + bw * zl / 100, y2: ay + 22, stroke: 'text', sw: 3 }));
        const luecke = zl != null ? ant - zl : 0;
        B.text(Object.assign({}, base, { id: 'a:' + i + ':t', x: cx + bw + 12, y: ay + 8, vAnchor: 'middle', text: aTxt[i], size: sm, weight: 700, color: zl != null && Math.abs(luecke) >= 5 ? 'negText' : 'text' }));
      });
      B.text({ id: 'lg', x: box.x, y: box.y + box.h - sm * 1.4, w: box.w, text: B.t('Balken: Anteil am Budget heute; senkrechter Strich: Zielanteil.'), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 128 Profit Pool */
  GS.modul({
    key: 'profitpool', gruppe: 'anteile', name: 'Gewinnverteilung entlang der Wertschöpfung (Profit Pool)', symbol: 'geld',
    kurz: 'Jede Stufe als Fläche: Breite nach Umsatz, Höhe nach Marge; die Fläche ist der Gewinn. Zeigt, wo das Geld verdient wird und wo nur Umsatz entsteht.',
    daten: { spalten: [{ k: 'stufe', label: 'Stufe', typ: 'text' }, { k: 'umsatz', label: 'Umsatz', typ: 'zahl' }, { k: 'marge', label: 'Marge in %', typ: 'zahl' }], pflicht: ['umsatz', 'marge'] },
    felder: [{ k: 'hebe', typ: 'text', label: 'Hervorgehobene Stufe', std: '' }, F.einheit, F.dec],
    plaene: [['std', 'Umsatz, Marge, Gewinnanteil'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Beratung bringt ein Zwölftel des Umsatzes, aber ein Fünftel des Gewinns im Sicherheitsmarkt', untertitel: 'Markt für Cybersicherheit in Deutschland 2026 nach Stufe, Umsatz in Mrd. Euro und operative Marge', quelle: 'Marktmodell, Beispieldaten', kennzeichnung: 'annahme', felder: { hebe: 'Beratung', einheit: 'Mrd. Euro' },
      daten: { spalten: [{ k: 'stufe', label: 'Stufe', typ: 'text' }, { k: 'umsatz', label: 'Umsatz', typ: 'zahl' }, { k: 'marge', label: 'Marge in %', typ: 'zahl' }],
        zeilen: [['Hardware', 2.4, 6], ['Software und Lizenzen', 4.8, 18], ['Beratung', 1.3, 31], ['Integration', 2.9, 9], ['Betrieb als Dienst', 3.6, 12], ['Schulung', 0.7, -4]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'umsatz'); if (!rows.length) return B.warnung('Keine Stufen.');
      const it = rows.map((r) => ({ r, k: String(r.stufe), u: Math.max(0, GS.num(r.umsatz)), m: GS.num(r.marge) })); it.forEach((x) => { x.g = x.u * x.m / 100; });
      const U = GS.sum(it.map((x) => x.u)) || 1, G = GS.sum(it.map((x) => Math.max(0, x.g))) || 1, mAvg = GS.sum(it.map((x) => x.g)) / U * 100, hebe = B.f('hebe', ''), ein = B.f('einheit', ''), d = dez(B, it.map((x) => x.u));
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, panelW = 320, x0 = box.x + 70, x1 = box.x + box.w - panelW - 30, top = box.y + lab * 2.6, katH = sm * 2.8 + lab * 1.4, bot = box.y + box.h - katH;
      const [lo, hi] = GS.nice(Math.min(0, GS.min(it.map((x) => x.m))), GS.max(it.map((x) => x.m)), 5), ys = GS.lin(lo, hi, bot, top), y0 = ys(0), xs = GS.lin(0, U, x0, x1);
      const plan = B.plan === 'std', s = (k) => (plan ? k : 0); if (plan) { B.schritt(0, B.t('Umsatz je Stufe')); B.schritt(1, B.t('Marge je Stufe')); B.schritt(2, B.t('Anteil am Gewinn')); }
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), { fmt: (t) => pc(t) });
      B.text({ id: 'ay:t', x: x0, y: box.y + lab * 0.6, text: B.t('Operative Marge'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      let acc = 0;
      it.forEach((x, i) => {
        const xa = xs(acc), xb = xs(acc + x.u), eigen = x.k === hebe, neg = x.m < 0, col = eigen ? T.c.primary : neg ? T.c.neg : GS.mix(T.c.primary, T.c.bg, 0.55), base = { grp: 's' + i, kat: x.k, tip: GS.tip(x.k, [B.t('Umsatz {u} ({p})', { u: GS.mitEinheit(GS.fmt(x.u, d), ein), p: pc(x.u / U * 100, 0) }), B.t('Marge {m}', { m: GS.fmtS(x.m, 0) + GS.einheitSuffix('%') }), B.t('Gewinn {g} ({p} des Pools)', { g: GS.mitEinheit(GS.fmt(x.g, 2), ein), p: pc(Math.max(0, x.g) / G * 100, 0) })]), bind: GS.D.cellBind(x.r, B, 'marge') };
        B.rect(Object.assign({}, base, { id: 'u:' + i, x: xa + 1, y: y0 - 4, w: Math.max(0, xb - xa - 2), h: 8, fill: 'lineStrong', st: 0, dim: false }));
        B.rect(Object.assign({}, base, { id: 'p:' + i, x: xa + 1, y: Math.min(ys(x.m), y0), w: Math.max(0, xb - xa - 2), h: Math.abs(ys(x.m) - y0), fill: col, stroke: 'bg', sw: 2, st: s(1), ord: i, ef: 'wachsen', ori: neg ? 'oben' : 'unten', ankerY: y0 }));
        const mw = xb - xa, eng = mw < 100, lw = eng ? 170 : mw - 8, lxk = eng ? (xa + xb) / 2 - lw / 2 : xa + 4, kt = B.text(Object.assign({}, base, { id: 'k:' + i, x: lxk, y: bot + 10, w: lw, text: x.k, size: sm, weight: eigen ? 700 : 400, color: eigen ? 'title' : 'text', align: 'center', maxLines: 2, st: 0, dim: false, bind: GS.D.cellBind(x.r, B, 'stufe') }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':u', x: lxk, y: bot + 10 + sm * 2.6, w: lw, text: GS.fmt(x.u, d), size: sm, color: 'muted', align: 'center', maxLines: 1, st: 0, dim: false }));
        B.text(Object.assign({}, base, { id: 'p:' + i + ':t', x: Math.min(xa, (xa + xb) / 2 - 40), y: neg ? ys(x.m) + 6 : ys(x.m) - sm * 1.45, w: Math.max(mw, 80), text: GS.fmtS(x.m, 0) + GS.einheitSuffix('%'), size: sm, weight: 700, color: neg ? 'negText' : 'text', align: 'center', maxLines: 1, st: s(1), ord: i, dl: 0.3 }));
        if (mw > 70 && Math.abs(ys(x.m) - y0) > sm * 1.6 && !neg) B.text(Object.assign({}, base, { id: 'p:' + i + ':g', x: xa, y: (ys(x.m) + y0) / 2 - sm * 0.7, w: mw, h: sm * 1.4, text: pc(Math.max(0, x.g) / G * 100, 0), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', st: s(2), ord: i }));
        acc += x.u;
      });
      B.line({ id: 'avg', x1: x0, y1: ys(mAvg), x2: x1, y2: ys(mAvg), stroke: 'text', sw: 2, dash: 'dash', st: s(1), dim: false, role: 'referenz' });
      B.text({ id: 'avg:t', x: x0 + 8, y: ys(mAvg) - sm * 1.45, fill: 'bg', text: B.t('Mittel {m}', { m: pc(mAvg, 1) }), size: sm, weight: 700, st: s(1), dim: false });
      B.line({ id: 'null', x1: x0, y1: y0, x2: x1, y2: y0, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      B.text({ id: 'ux', x: x1, y: box.y + lab * 0.6, anchor: 'end', text: B.t('Breite: Umsatz, zusammen {s}', { s: GS.mitEinheit(GS.fmt(U, d), ein) }), size: sm, color: 'muted', st: 0, dim: false });
      /* Panel: Anteil Umsatz gegen Anteil Gewinn */
      const px = box.x + box.w - panelW + 20, pw = panelW - 20; let py = top;
      B.text({ id: 'pn:t', x: px, y: box.y + lab * 0.6, w: pw, text: B.t('Anteil Umsatz · Gewinn'), size: sm, weight: 700, color: 'muted', st: s(2), dim: false });
      const zh = Math.min(64, (bot - top) / it.length);
      it.forEach((x, i) => { const eigen = x.k === hebe, bw = pw - 70, au = x.u / U, ag = Math.max(0, x.g) / G, st = s(2);
        B.text({ id: 'pn:' + i, x: px, y: py, w: pw, text: x.k, size: sm, weight: eigen ? 700 : 400, maxLines: 1, st, grp: 's' + i });
        B.rect({ id: 'pn:' + i + ':u', x: px, y: py + sm * 1.3, w: Math.max(1, bw * au), h: 9, fill: 'lineStrong', st, grp: 's' + i, ef: 'wachsen', ori: 'links' });
        B.rect({ id: 'pn:' + i + ':g', x: px, y: py + sm * 1.3 + 12, w: Math.max(1, bw * ag), h: 9, fill: eigen ? 'primary' : GS.mix(T.c.primary, T.c.bg, 0.4), st, grp: 's' + i, ef: 'wachsen', ori: 'links' });
        B.text({ id: 'pn:' + i + ':v', x: px + pw, y: py + sm * 1.3 + 10, anchor: 'end', vAnchor: 'middle', text: GS.fmt(au * 100, 0) + ' · ' + pc(ag * 100, 0), size: sm, weight: eigen ? 700 : 400, st, grp: 's' + i });
        py += zh; });
      B.text({ id: 'pn:l', x: px, y: py + 4, w: pw, text: B.t('grau: Umsatz, blau: Gewinn'), size: sm, color: 'muted', st: s(2), dim: false, role: 'legende' });
      if (plan && hebe) B.hebe(2, it.map((x, i) => (x.k === hebe ? 'p:' + i : null)).filter(Boolean));
    }
  });

  /* ================================================================ 129 Maßnahmenkostenkurve */
  GS.modul({
    key: 'kostenkurve', gruppe: 'entscheidung', name: 'Maßnahmenkostenkurve', symbol: 'abwaegung',
    kurz: 'Maßnahmen aufsteigend nach Kosten je Einheit Wirkung; Breite nach Wirkung, Höhe nach Kosten je Einheit. Unterhalb der Schwelle lohnend, links der Null sogar Einsparung.',
    daten: { spalten: [{ k: 'massnahme', label: 'Maßnahme', typ: 'text' }, { k: 'wirkung', label: 'Wirkung', typ: 'zahl' }, { k: 'kosten', label: 'Kosten je Einheit Wirkung', typ: 'zahl' }], pflicht: ['wirkung', 'kosten'] },
    felder: [{ k: 'schwelle', typ: 'zahl', label: 'Schwelle (Zahlungsbereitschaft)', std: 1 }, { k: 'xTitel', typ: 'text', label: 'Beschriftung Wirkung', std: 'Wirkung' }, { k: 'yTitel', typ: 'text', label: 'Beschriftung Kosten je Einheit', std: 'Kosten je Einheit' }, F.dec],
    plaene: [['std', 'Kurve, Schwelle, lohnende Summe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Acht Maßnahmen mindern zusammen 5,9 Mio. Euro Risiko für weniger als einen Euro je Euro', untertitel: 'Maßnahmen nach Kosten je Euro Risikominderung, Breite nach Minderung des erwarteten Schadens in Mio. Euro je Jahr', quelle: 'Risikomodell nach FAIR, Beispieldaten', kennzeichnung: 'annahme',
      felder: { schwelle: 1, xTitel: 'Risikominderung in Mio. Euro je Jahr, kumuliert', yTitel: 'Euro Kosten je Euro Risikominderung', dec: 2 },
      daten: { spalten: [{ k: 'massnahme', label: 'Maßnahme', typ: 'text' }, { k: 'wirkung', label: 'Minderung', typ: 'zahl' }, { k: 'kosten', label: 'Kosten je Euro', typ: 'zahl' }],
        zeilen: [['Altlizenzen abschalten', 0.4, -0.6], ['Passkeys', 1.5, 0.12], ['Mailfilter nachschärfen', 0.6, 0.18], ['Privilegierte Konten im Tresor', 1.1, 0.35], ['Patchrhythmus 14 Tage', 0.9, 0.48], ['Segmentierung Kernnetz', 0.7, 0.72], ['Backup unveränderlich', 0.5, 0.81], ['Lieferanten prüfen', 0.2, 0.95], ['Neues SIEM', 0.8, 1.6], ['Externer SOC rund um die Uhr', 0.6, 2.3], ['Täuschungssysteme', 0.2, 3.1]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'wirkung').map((r) => ({ r, k: String(r.massnahme), w: Math.max(0, GS.num(r.wirkung)), c: GS.num(r.kosten) })).filter((x) => x.w > 0).sort((a, b) => a.c - b.c); if (!rows.length) return B.warnung('Keine Maßnahmen.');
      const sw = B.fn('schwelle', 1), d = dez(B, rows.map((x) => x.c)), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, listW = Math.min(420, box.w * 0.28);
      const W = GS.sum(rows.map((x) => x.w)), x0 = box.x + 80, x1 = box.x + box.w - listW - 30, top = box.y + lab * 1.6, bot = box.y + box.h - sm * 3.4;
      const [lo, hi] = GS.nice(Math.min(0, GS.min(rows.map((x) => x.c))), Math.max(sw, GS.max(rows.map((x) => x.c))), 5), ys = GS.lin(lo, hi, bot, top), xs = GS.lin(0, W, x0, x1), y0 = ys(0);
      const plan = B.plan === 'std', s = (k) => (plan ? k : 0); if (plan) { B.schritt(0, B.t('Maßnahmen nach Kosten je Einheit')); B.schritt(1, B.t('Schwelle')); B.schritt(2, B.t('Lohnende Maßnahmen')); }
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {}); GS.xWertAchse(B, xs, bot, GS.ticks(0, W, 6), {});
      B.text({ id: 'ay:t', x: x0 + 10, y: box.y, text: B.f('yTitel', ''), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'ax:t', x: x1, y: bot + sm * 1.6 + 8, anchor: 'end', text: B.f('xTitel', ''), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.line({ id: 'null', x1: x0, y1: y0, x2: x1, y2: y0, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      let acc = 0, gut = 0, nGut = 0; const lohn = [];
      rows.forEach((x, i) => {
        const xa = xs(acc), xb = xs(acc + x.w), ok = x.c <= sw, col = x.c < 0 ? T.c.primary : ok ? GS.mix(T.c.primary, T.c.bg, 0.35) : T.c.compare, base = { st: 0, ord: i, kat: ok ? B.t('lohnend') : B.t('über Schwelle'), tip: GS.tip((i + 1) + '  ' + x.k, [B.t('Wirkung {w}', { w: GS.fmt(x.w, 1) }), B.t('Kosten je Einheit {k}', { k: GS.fmtS(x.c, d) }), ok ? B.t('unter der Schwelle') : B.t('über der Schwelle')]), bind: GS.D.cellBind(x.r, B, 'kosten') };
        if (ok) { gut += x.w; nGut++; lohn.push('b:' + i); }
        B.rect(Object.assign({}, base, { id: 'b:' + i, x: xa + 1, y: Math.min(ys(x.c), y0), w: Math.max(1, xb - xa - 2), h: Math.max(1, Math.abs(ys(x.c) - y0)), fill: col, ef: 'wachsen', ori: x.c < 0 ? 'oben' : 'unten', ankerY: y0, zv: plan && !ok ? { 2: { fill: GS.mix(T.c.compare, T.c.bg, 0.4) } } : undefined }));
        B.text(Object.assign({}, base, { id: 'b:' + i + ':n', x: xa, y: x.c < 0 ? ys(x.c) + 6 : ys(x.c) - sm * 1.4, w: xb - xa, text: String(i + 1), size: sm, weight: 700, align: 'center', dl: 0.2 }));
        acc += x.w;
      });
      B.line({ id: 'sw', x1: x0, y1: ys(sw), x2: x1, y2: ys(sw), stroke: 'grenze', sw: 2.5, dash: 'dash', st: s(1), role: 'referenz', ef: 'aufdecken', ori: 'links' });
      B.text({ id: 'sw:t', x: x1, y: ys(sw) - sm * 1.5, anchor: 'end', text: B.t('Schwelle {s}', { s: GS.fmt(sw, d) }), size: sm, weight: 700, color: 'negText', st: s(1), fill: 'bg' });
      const xg = xs(gut); B.line({ id: 'g', x1: xg, y1: top, x2: xg, y2: bot, stroke: 'text', sw: 2, dash: 'fein', st: s(2), dim: false });
      B.text({ id: 'g:t', x: xg - 10, y: top, anchor: 'end', text: B.tn(nGut, '1 Maßnahme, Wirkung {w}', '{n} Maßnahmen, Wirkung {w}', { w: GS.fmt(gut, 1) }), size: lab, weight: 700, color: 'title', st: s(2), fill: 'bg' });
      if (plan) B.hebe(2, lohn.concat(['g', 'g:t']));
      const lx = box.x + box.w - listW, zh = Math.min(sm * 1.5, (box.h - sm * 1.6) / rows.length);
      B.text({ id: 'l:t', x: lx, y: box.y, text: B.t('Maßnahmen'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      rows.forEach((x, i) => { const ok = x.c <= sw;
        B.text({ id: 'l:' + i, x: lx, y: box.y + sm * 1.6 + i * zh, w: listW - 70, h: zh, text: (i + 1) + '  ' + x.k, size: sm, weight: ok ? 700 : 400, color: ok ? 'text' : 'muted', va: 'middle', maxLines: 1, st: 0, ord: i, bind: GS.D.cellBind(x.r, B, 'massnahme') });
        B.text({ id: 'l:' + i + ':v', x: box.x + box.w, y: box.y + sm * 1.6 + i * zh + zh / 2, anchor: 'end', vAnchor: 'middle', text: GS.fmtS(x.c, d), size: sm, color: ok ? 'text' : 'muted', st: 0, ord: i }); });
    }
  });

  /* ================================================================ 130 Wachstumsmatrix */
  GS.modul({
    key: 'wachstumsmatrix', gruppe: 'entscheidung', name: 'Wachstumsmatrix mit Bewegung', symbol: 'strategie',
    kurz: 'Geschäfte nach relativem Marktanteil (logarithmisch) und Marktwachstum, Kreisgröße nach Umsatz; Pfeile zeigen die Bewegung seit der Vorperiode.',
    daten: { spalten: [{ k: 'geschaeft', label: 'Geschäft', typ: 'text' }, { k: 'anteil', label: 'Relativer Marktanteil', typ: 'zahl' }, { k: 'wachstum', label: 'Marktwachstum in %', typ: 'zahl' }, { k: 'umsatz', label: 'Umsatz', typ: 'zahl' }, { k: 'anteilVorher', label: 'Anteil vorher', typ: 'zahl' }, { k: 'wachstumVorher', label: 'Wachstum vorher', typ: 'zahl' }], pflicht: ['anteil', 'wachstum'] },
    felder: [{ k: 'grenzeWachstum', typ: 'zahl', label: 'Trennlinie Wachstum in %', std: 10 }, { k: 'felder', typ: 'strs', label: 'Feldnamen (oben links, oben rechts, unten links, unten rechts)', std: 'Stars\nFragezeichen\nErtragsbringer\nProblemfälle' }, F.einheit],
    plaene: [['std', 'Felder, Geschäfte, Bewegung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Managed Detection wird zum Star, das Lizenzgeschäft verliert Anteil in einem stagnierenden Markt', untertitel: 'Geschäftsfelder eines Sicherheitsdienstleisters 2026 gegen 2024, Kreisgröße nach Umsatz in Mio. Euro', quelle: 'Strategieanalyse, Beispieldaten', kennzeichnung: 'annahme', felder: { einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'geschaeft', label: 'Geschäft', typ: 'text' }, { k: 'anteil', label: 'Rel. Anteil', typ: 'zahl' }, { k: 'wachstum', label: 'Wachstum', typ: 'zahl' }, { k: 'umsatz', label: 'Umsatz', typ: 'zahl' }, { k: 'anteilVorher', label: 'Anteil 2024', typ: 'zahl' }, { k: 'wachstumVorher', label: 'Wachstum 2024', typ: 'zahl' }],
        zeilen: [['Managed Detection', 1.4, 18, 42, 0.7, 21], ['Penetrationstests', 2.2, 6, 28, 2.0, 7], ['Lizenzhandel', 0.6, 2, 35, 0.9, 4], ['Cloud-Sicherheit', 0.45, 24, 12, 0.3, 26], ['Schulungen', 0.35, 3, 6, 0.4, 3], ['Krisenberatung', 1.1, 14, 15, 1.0, 12]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'anteil'); if (!rows.length) return B.warnung('Keine Geschäfte.');
      const gw = B.fn('grenzeWachstum', 10), fn = GS.strs(B.f('felder', '')), ein = B.f('einheit', ''), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, listW = Math.min(360, box.w * 0.24);
      const it = rows.map((r) => ({ r, k: String(r.geschaeft), a: Math.max(0.05, GS.num(r.anteil)), w: GS.num(r.wachstum), hatU: GS.zahlLesen(r.umsatz) != null && GS.num(r.umsatz) >= 0, u: Math.max(0, GS.num(r.umsatz)), av: GS.zahlLesen(r.anteilVorher) == null || GS.num(r.anteilVorher) < 0 ? null : Math.max(0.05, GS.num(r.anteilVorher)), wv: GS.zahlLesen(r.wachstumVorher) }));
      /* Umsatz bestimmt nur die Kreisgröße: ohne ihn kleiner Kreis und Strich, gemeldet, wenn andere Geschäfte einen haben */
      GS.D.meldeNegative(B, rows.filter((r) => GS.num(r.umsatz) < 0).length + rows.filter((r) => GS.num(r.anteilVorher) < 0).length);
      const ohneU = it.filter((x) => GS.zahlLesen(x.r.umsatz) == null).length; if (ohneU < it.length) B.luecke(ohneU);
      const amax = Math.max(4, ...it.map((x) => Math.max(x.a, x.av || 0)) ) * 1.3, amin = Math.min(0.2, ...it.map((x) => Math.min(x.a, x.av || 9))) / 1.3;
      const [wlo, whi] = GS.nice(Math.min(0, ...it.map((x) => Math.min(x.w, x.wv != null ? x.wv : x.w))), Math.max(gw * 2, ...it.map((x) => Math.max(x.w, x.wv || 0))), 5);
      const x0 = box.x + 70, x1 = box.x + box.w - listW - 30, y0 = box.y + 10, y1 = box.y + box.h - sm * 3.4;
      const lx = (a) => x0 + (Math.log(amax) - Math.log(a)) / (Math.log(amax) - Math.log(amin)) * (x1 - x0), ys = GS.lin(wlo, whi, y1, y0), xm = lx(1), ym = ys(gw);
      const plan = B.plan === 'std', s = (k) => (plan ? k : 0); if (plan) { B.schritt(0, B.t('Felder')); B.schritt(1, B.t('Geschäfte heute')); B.schritt(2, B.t('Bewegung seit der Vorperiode')); }
      quadranten(B, x0, y0, x1, y1, xm, ym, [fn[0], fn[1], fn[2], fn[3]], 0);
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(wlo, whi, 5), { fmt: (t) => pc(t) });
      [0.25, 0.5, 1, 2, 4].filter((a) => a > amin && a < amax).forEach((a, q) => B.text({ id: 'xt:' + q, x: lx(a), y: y1 + 8, anchor: 'middle', text: GS.fmt(a, a < 1 ? 2 : 0).replace(/,?0+$/, '') + '×', size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }));
      B.text({ id: 'ax:t', x: (x0 + x1) / 2, y: y1 + sm * 1.6 + 8, anchor: 'middle', text: B.t('← relativer Marktanteil (logarithmisch), 1× = gleich groß wie der größte Wettbewerber'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      const umax = GS.max(it.map((x) => x.u)) || 1, rmax = Math.min(58, (x1 - x0) * 0.07);
      it.slice().sort((a, b) => b.u - a.u).forEach((x) => {
        const i = it.indexOf(x), cx = lx(x.a), cy = ys(x.w), r = Math.max(10, rmax * Math.sqrt(x.u / umax)), base = { grp: 'g' + i, kat: x.k, tip: GS.tip(x.k, [B.t('relativer Anteil {a}×', { a: GS.fmt(x.a, 2) }), B.t('Wachstum {w}', { w: GS.fmtS(x.w, 0) + GS.einheitSuffix('%') }), x.hatU ? B.t('Umsatz {u}', { u: GS.mitEinheit(GS.fmt(x.u), ein) }) : null, x.av != null && x.wv != null ? B.t('vorher {a}× und {w}', { a: GS.fmt(x.av, 2), w: GS.fmtS(x.wv, 0) + GS.einheitSuffix('%') }) : null]), bind: GS.D.cellBind(x.r, B, 'anteil') };
        if (x.av != null && x.wv != null) { const px = lx(x.av), py = ys(x.wv), dx = cx - px, dy = cy - py, L = Math.hypot(dx, dy);
          B.circle(Object.assign({}, base, { id: 'v:' + i, cx: px, cy: py, r: 7, fill: 'bg', stroke: 'lineStrong', sw: 2.5, st: s(2) }));
          if (L > r + 14) B.line(Object.assign({}, base, { id: 'm:' + i, x1: px + dx / L * 8, y1: py + dy / L * 8, x2: cx - dx / L * (r + 3), y2: cy - dy / L * (r + 3), stroke: 'text', sw: 2.5, arrow: 'end', st: s(2), ef: 'zeichnen' })); }
        B.circle(Object.assign({}, base, { id: 'g:' + i, cx, cy, r, fill: GS.mix(T.c.primary, T.c.bg, 0.15), stroke: 'bg', sw: 2.5, st: s(1), ord: i, ef: 'wachsen', wvon: 0 }));
        B.text(Object.assign({}, base, { id: 'g:' + i + ':n', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, text: String(i + 1), size: sm, weight: 700, color: GS.auf(T.c.primary, T), align: 'center', va: 'middle', st: s(1), ord: i, dl: 0.1, noshrink: true }));
      });
      const lxp = box.x + box.w - listW, zh = Math.min(lab * 2.6, (box.h - sm * 2) / it.length);
      B.text({ id: 'l:t', x: lxp, y: box.y, text: B.t('Geschäft  ·  Umsatz'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      it.forEach((x, i) => { const y = box.y + sm * 1.8 + i * zh, q = (x.w >= gw ? 0 : 2) + (x.a >= 1 ? 0 : 1);
        B.text({ id: 'l:' + i, x: lxp, y, w: listW, text: (i + 1) + '  ' + x.k, size: sm, weight: 700, maxLines: 1, st: s(1), grp: 'g' + i, bind: GS.D.cellBind(x.r, B, 'geschaeft') });
        B.text({ id: 'l:' + i + ':s', x: lxp + 22, y: y + sm * 1.25, w: listW - 22, text: (fn[q] || '') + '  ·  ' + (x.hatU ? GS.mitEinheit(GS.fmt(x.u), ein) : '–'), size: sm, color: 'muted', maxLines: 1, st: s(1), grp: 'g' + i }); });
      B.text({ id: 'l:lg', x: lxp, y: box.y + box.h - sm * 2.7, w: listW, text: B.t('Ring: Lage in der Vorperiode, Pfeil: Bewegung.'), size: sm, color: 'muted', maxLines: 2, st: s(2), dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 131 Priorisierung Nutzen und Umsetzbarkeit */
  GS.modul({
    key: 'priorisierung', gruppe: 'entscheidung', name: 'Priorisierung nach Nutzen und Umsetzbarkeit', symbol: 'ziel',
    kurz: 'Vorhaben nach Nutzen und Umsetzbarkeit in vier Feldern, Kreisgröße nach Aufwand; daneben die Rangfolge nach Punktwert mit Zuordnung zum Feld.',
    daten: { spalten: [{ k: 'vorhaben', label: 'Vorhaben', typ: 'text' }, { k: 'nutzen', label: 'Nutzen 1 bis 10', typ: 'zahl' }, { k: 'umsetzbar', label: 'Umsetzbarkeit 1 bis 10', typ: 'zahl' }, { k: 'aufwand', label: 'Aufwand', typ: 'zahl' }], pflicht: ['nutzen', 'umsetzbar'] },
    felder: [{ k: 'felder', typ: 'strs', label: 'Feldnamen (oben links, oben rechts, unten links, unten rechts)', std: 'Strategisch planen\nSofort umsetzen\nZurückstellen\nNebenbei mitnehmen' }, { k: 'aufwandText', typ: 'text', label: 'Beschriftung Aufwand', std: 'Personentage' }],
    plaene: [['std', 'Felder, Vorhaben, Rangfolge'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier Vorhaben lassen sich sofort umsetzen und bringen fast die Hälfte der Nutzenpunkte', untertitel: 'Vorhaben des Sicherheitsprogramms 2027 nach Bewertung im Lenkungskreis, Kreisgröße nach Aufwand in Personentagen', quelle: 'Bewertungsworkshop, Beispieldaten',
      daten: { spalten: [{ k: 'vorhaben', label: 'Vorhaben', typ: 'text' }, { k: 'nutzen', label: 'Nutzen', typ: 'zahl' }, { k: 'umsetzbar', label: 'Umsetzbarkeit', typ: 'zahl' }, { k: 'aufwand', label: 'Aufwand', typ: 'zahl' }],
        zeilen: [['Passkeys für alle', 9, 8, 120], ['Mailfilter nachschärfen', 6, 9, 20], ['Tresor für Adminkonten', 8, 7, 90], ['Notfallhandbuch digital', 6, 8, 30], ['Mikrosegmentierung', 9, 3, 400], ['SIEM-Wechsel', 7, 4, 350], ['Datenklassifizierung', 7, 5, 200], ['Neues Intranet-Banner', 2, 9, 5], ['Täuschungssysteme', 3, 4, 80], ['Eigene Bedrohungsdatenbank', 4, 2, 260]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Vorhaben.');
      const fn = GS.strs(B.f('felder', '')), sm = B.fs('klein'), lab = B.fs('label'), box = B.box, listW = Math.min(440, box.w * 0.3);
      const it = rows.map((r, i) => ({ r, i, k: String(r.vorhaben), n: GS.clamp(GS.num(r.nutzen), 0, 10), u: GS.clamp(GS.num(r.umsetzbar), 0, 10), hatA: GS.zahlLesen(r.aufwand) != null && GS.num(r.aufwand) >= 0, a: Math.max(0, GS.num(r.aufwand)) })); it.forEach((x) => { x.p = x.n * x.u; x.q = (x.n >= 5.5 ? 0 : 2) + (x.u >= 5.5 ? 1 : 0); });
      /* Aufwand bestimmt nur die Kreisgröße: ohne ihn kleiner Kreis, gemeldet, wenn andere Vorhaben einen haben */
      GS.D.meldeNegative(B, rows.filter((r) => GS.num(r.aufwand) < 0).length); GS.D.meldeSkala(B, rows, ['nutzen', 'umsetzbar'], 0, 10);
      const ohneA = it.filter((x) => GS.zahlLesen(x.r.aufwand) == null).length; if (ohneA < it.length) B.luecke(ohneA);
      const x0 = box.x + 60, x1 = box.x + box.w - listW - 30, y0 = box.y + 10, y1 = box.y + box.h - sm * 3.2, xs = GS.lin(0, 10, x0, x1), ys = GS.lin(0, 10, y1, y0);
      const plan = B.plan === 'std', s = (k) => (plan ? k : 0); if (plan) { B.schritt(0, B.t('Felder')); B.schritt(1, B.t('Vorhaben')); B.schritt(2, B.t('Rangfolge')); }
      quadranten(B, x0, y0, x1, y1, xs(5.5), ys(5.5), fn, 0, { hebe: 1 });
      [0, 5, 10].forEach((v) => { B.text({ id: 'xt' + v, x: xs(v), y: y1 + 8, anchor: 'middle', text: String(v), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); if (v < 10) B.text({ id: 'yt' + v, x: x0 - 10, y: ys(v), anchor: 'end', vAnchor: 'middle', text: String(v), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      B.text({ id: 'ax:t', x: x1, y: y1 + sm * 1.5 + 8, anchor: 'end', text: B.t('Umsetzbarkeit →'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'ay:t', x: x0 - 10, y: y0, anchor: 'end', text: B.t('Nutzen ↑'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      const amax = GS.max(it.map((x) => x.a)) || 1, rmax = Math.min(48, (x1 - x0) * 0.055), rang = it.slice().sort((a, b) => b.p - a.p);
      it.slice().sort((a, b) => b.a - a.a).forEach((x) => { const nr = rang.indexOf(x) + 1, r = Math.max(13, rmax * Math.sqrt(x.a / amax)), cx = xs(x.u), cy = ys(x.n), sofort = x.q === 1;
        const base = { st: s(1), ord: nr * 0.01, grp: 'v' + x.i, kat: fn[x.q] || '', tip: GS.tip(nr + '  ' + x.k, [B.t('Nutzen {v}', { v: GS.fmt(x.n) }), B.t('Umsetzbarkeit {v}', { v: GS.fmt(x.u) }), !x.hatA ? null : B.t('Aufwand {v} {e}', { v: GS.fmt(x.a), e: B.f('aufwandText', '') }), B.t('Punktwert {v}', { v: GS.fmt(x.p) })]), bind: GS.D.cellBind(x.r, B, 'nutzen') };
        B.circle(Object.assign({}, base, { id: 'v:' + x.i, cx, cy, r, fill: sofort ? 'primary' : GS.mix(T.c.primary, T.c.bg, 0.5), stroke: 'bg', sw: 2.5, ef: 'wachsen', wvon: 0 }));
        B.text(Object.assign({}, base, { id: 'v:' + x.i + ':n', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, text: String(nr), size: sm, weight: 700, color: GS.auf(sofort ? T.c.primary : GS.mix(T.c.primary, T.c.bg, 0.5), T), align: 'center', va: 'middle', noshrink: true, dl: 0.1 })); });
      const lx = box.x + box.w - listW, zh = Math.min(lab * 1.6, (box.h - sm * 4) / it.length), pmax = rang[0].p || 1;
      B.text({ id: 'l:t', x: lx, y: box.y, w: listW, text: B.t('Rangfolge nach Nutzen × Umsetzbarkeit'), size: sm, weight: 700, color: 'muted', st: s(2), dim: false });
      let summeSofort = 0; const ntot = GS.sum(it.map((x) => x.n)) || 1;
      rang.forEach((x, q) => { const y = box.y + sm * 1.8 + q * zh, sofort = x.q === 1; if (sofort) summeSofort += x.n;
        B.text({ id: 'l:' + q, x: lx, y, w: listW - 110, h: zh, text: (q + 1) + '  ' + x.k, size: sm, weight: sofort ? 700 : 400, va: 'middle', maxLines: 1, st: s(2), ord: q * 0.01, grp: 'v' + x.i, bind: GS.D.cellBind(x.r, B, 'vorhaben') });
        B.rect({ id: 'l:' + q + ':b', x: box.x + box.w - 100, y: y + zh / 2 - 6, w: 70 * x.p / pmax, h: 12, fill: sofort ? 'primary' : 'compare', st: s(2), ord: q * 0.01, grp: 'v' + x.i, ef: 'wachsen', ori: 'links' });
        B.text({ id: 'l:' + q + ':v', x: box.x + box.w, y: y + zh / 2, anchor: 'end', vAnchor: 'middle', text: GS.fmt(x.p), size: sm, st: s(2), ord: q * 0.01, grp: 'v' + x.i }); });
      B.text({ id: 'l:s', x: lx, y: box.y + box.h - sm * 2.7, w: listW, text: B.tn(it.filter((x) => x.q === 1).length, 'Feld „{f}“: 1 Vorhaben, {p} % der Nutzenpunkte. Kreisgröße: Aufwand.', 'Feld „{f}“: {n} Vorhaben, {p} % der Nutzenpunkte. Kreisgröße: Aufwand.', { f: fn[1] || '', p: GS.fmt(summeSofort / ntot * 100, 0) }), size: sm, weight: 700, maxLines: 2, st: s(2), dim: false });
    }
  });

  /* ================================================================ 132 Wertrampe je Hebel */
  GS.modul({
    key: 'hebelrampe', gruppe: 'plan', name: 'Wertrampe je Hebel bis zum Ziel', symbol: 'kennzahl',
    kurz: 'Jährlich wirksamer Wert je Hebel gestapelt über die Jahre, Ziellinie und verbleibende Lücke; rechts der Endwert je Hebel mit Anteil und Sicherheit der Umsetzung.',
    daten: { spalten: [{ k: 'hebel', label: 'Hebel', typ: 'text' }, { k: 'sicherheit', label: 'Sicherheit (hoch, mittel, niedrig)', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'ziel', typ: 'zahl', label: 'Zielwert', std: '' }, F.einheit, F.dec],
    plaene: [['jahr', 'Jahr für Jahr'], ['hebel', 'Hebel für Hebel'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Bis 2029 bringen die Hebel 7,8 Mio. Euro jährlich, die Lücke zum Ziel liegt bei den unsicheren Hebeln', untertitel: 'Jährlich wirksame Entlastung je Hebel des Programms Sicherheitsbetrieb in Mio. Euro (Wirkung im laufenden Jahr)', quelle: 'Programmplanung, Beispieldaten', kennzeichnung: 'annahme', felder: { ziel: 9, einheit: 'Mio. Euro' },
      daten: { spalten: [{ k: 'hebel', label: 'Hebel', typ: 'text' }, { k: 'sicherheit', label: 'Sicherheit', typ: 'text' }, { k: 'j2026', label: '2026', typ: 'zahl' }, { k: 'j2027', label: '2027', typ: 'zahl' }, { k: 'j2028', label: '2028', typ: 'zahl' }, { k: 'j2029', label: '2029', typ: 'zahl' }],
        zeilen: [['Automatisierung im SOC', 'hoch', 0.4, 1.3, 2.2, 2.8], ['Werkzeuge bündeln', 'hoch', 0.6, 1.4, 1.8, 1.9], ['Lizenzen nach Bedarf', 'mittel', 0.3, 0.7, 1.0, 1.2], ['Prüfnachweise automatisch', 'mittel', 0.1, 0.4, 0.8, 1.1], ['Dienstleister neu verhandeln', 'niedrig', 0, 0.2, 0.5, 0.8]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), J = B.reihen(); if (!rows.length || J.length < 2) return B.warnung('Mindestens zwei Jahre nötig.');
      const Mg = GS.D.mengen(B, rows, J.map((j) => j.k)), V = rows.map((r, i) => Mg.map((m) => m[i])), sum = J.map((_, q) => GS.sum(V.map((v) => v[q]))), ziel = leer(B.f('ziel', '')) ? null : B.fn('ziel', 0), ein = B.f('einheit', ''), d = dez(B, [].concat(...V));
      const hat = (r, j) => V[rows.indexOf(r)][J.indexOf(j)] != null;
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, tabW = Math.min(480, box.w * 0.34), x0 = box.x + 60, x1 = box.x + box.w - tabW - 60, top = box.y + lab * 1.6, bot = box.y + box.h - lab * 1.8;
      const [lo, hi] = GS.nice(0, Math.max(GS.max(sum), ziel || 0), 5), ys = GS.lin(lo, hi, bot, top), band = GS.band(J.length, x0, x1, 0.35), sich = { hoch: 0, mittel: 0.35, niedrig: 0.62 };
      const col = (r) => GS.mix(T.c.primary, T.c.bg, sich[sichWort(r.sicherheit || 'mittel')] != null ? sich[sichWort(r.sicherheit || 'mittel')] : 0.35), plan = B.plan;
      if (plan === 'jahr') J.forEach((j, q) => B.schritt(q + 1, j.label)); if (plan === 'hebel') rows.forEach((r, i) => B.schritt(i + 1, String(r.hebel)));
      GS.wertAchse(B, ys, x0 - 8, GS.ticks(lo, hi, 5), {});
      B.line({ id: 'basis', x1: x0 - 8, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      J.forEach((j, q) => { let acc = 0; const stJ = plan === 'jahr' ? q + 1 : 0;
        B.text({ id: 'x:' + q, x: band.mitte(q), y: bot + 10, anchor: 'middle', text: j.label, size: lab, color: 'muted', st: 0, dim: false, role: 'achse' });
        rows.forEach((r, i) => { if (!hat(r, j)) return; const v = V[i][q], c = col(r), st = plan === 'hebel' ? i + 1 : stJ;
          B.rect({ id: 'b:' + q + ':' + i, x: band.pos(q), y: ys(acc + v), w: band.bw, h: ys(acc) - ys(acc + v), fill: c, stroke: 'bg', sw: 1.5, st, ord: q + i * 0.01, grp: 'h' + i, ef: 'wachsen', ori: 'unten', ankerY: bot, tip: GS.tip(r.hebel + ', ' + j.label, [GS.mitEinheit(GS.fmt(v, d), ein), B.t('Sicherheit {s}', { s: r.sicherheit || '' })]), bind: GS.D.cellBind(r, B, j.k) }); acc += v; });
        B.text({ id: 's:' + q, x: band.mitte(q), y: ys(sum[q]) - lab * 1.4, anchor: 'middle', text: GS.fmt(sum[q], d), size: lab, weight: 700, st: plan === 'jahr' ? q + 1 : plan === 'hebel' ? rows.length : 0, dim: false }); });
      for (let q = 1; q < J.length; q++) B.line({ id: 'c:' + q, x1: band.pos(q - 1) + band.bw, y1: ys(sum[q - 1]), x2: band.pos(q), y2: ys(sum[q - 1]), stroke: 'lineStrong', sw: 1.5, dash: 'fein', st: plan === 'jahr' ? q + 1 : 0, dim: false, role: 'connector' });
      const stEnd = plan === 'jahr' ? J.length : plan === 'hebel' ? rows.length : 0;
      if (ziel != null) { B.line({ id: 'z', x1: x0, y1: ys(ziel), x2: x1 + 20, y2: ys(ziel), stroke: 'grenze', sw: 2.5, dash: 'dash', st: 0, dim: false, role: 'referenz' }); B.text({ id: 'z:t', x: x0 + 8, y: ys(ziel) - sm * 1.45, text: B.t('Ziel {z}', { z: GS.mitEinheit(GS.fmt(ziel, d), ein) }), size: sm, weight: 700, color: 'negText', st: 0, dim: false, fill: 'bg' });
        const l = ziel - sum[J.length - 1]; if (l > 0) { const xk = band.pos(J.length - 1) + band.bw + 14; B.line({ id: 'l', x1: xk, y1: ys(ziel), x2: xk, y2: ys(sum[J.length - 1]), stroke: 'grenze', sw: 3, st: stEnd }); [ziel, sum[J.length - 1]].forEach((v, q) => B.line({ id: 'l:' + q, x1: xk - 6, y1: ys(v), x2: xk + 6, y2: ys(v), stroke: 'grenze', sw: 3, st: stEnd }));
          B.text({ id: 'l:t', x: xk + 12, y: (ys(ziel) + ys(sum[J.length - 1])) / 2, vAnchor: 'middle', text: B.t('Lücke {l}', { l: GS.fmt(l, d) }), size: sm, weight: 700, color: 'negText', st: stEnd }); } }
      /* Tabelle rechts */
      const tx = box.x + box.w - tabW, rh = Math.min(lab * 2.4, (box.h - lab * 3) / (rows.length + 1)), last = J.length - 1, tot = sum[last] || 1;
      [[B.t('Hebel'), tx, 'start'], [J[last].label, tx + tabW - 200, 'end'], [B.t('Anteil'), tx + tabW - 120, 'end'], [B.t('Sicherheit'), tx + tabW, 'end']].forEach(([t, x, a], q) => B.text({ id: 't:h' + q, x, y: box.y, anchor: a, text: t, size: sm, weight: 700, color: 'muted', st: 0, dim: false }));
      rows.forEach((r, i) => { const y = box.y + sm * 1.8 + i * rh, st = plan === 'hebel' ? i + 1 : stEnd, sw = sichWort(r.sicherheit);
        B.rect({ id: 't:' + i + ':m', x: tx, y: y + rh / 2 - 8, w: 16, h: 16, fill: col(r), st, grp: 'h' + i, role: 'legende' });
        B.text({ id: 't:' + i, x: tx + 26, y, w: tabW - 280, h: rh, text: String(r.hebel), size: sm, va: 'middle', maxLines: 2, st, grp: 'h' + i, bind: GS.D.cellBind(r, B, 'hebel') });
        B.text({ id: 't:' + i + ':v', x: tx + tabW - 200, y: y + rh / 2, anchor: 'end', vAnchor: 'middle', text: hat(r, J[last]) ? GS.fmt(V[i][last], d) : '–', size: sm, weight: 700, st, grp: 'h' + i });
        B.text({ id: 't:' + i + ':a', x: tx + tabW - 120, y: y + rh / 2, anchor: 'end', vAnchor: 'middle', text: hat(r, J[last]) ? pc(V[i][last] / tot * 100, 0) : '–', size: sm, st, grp: 'h' + i });
        S.harvey(B, 't:' + i + ':s', tx + tabW - 40, y + rh / 2, 10, { hoch: 4, mittel: 2, niedrig: 1 }[sw] != null ? { hoch: 4, mittel: 2, niedrig: 1 }[sw] : 2, 4, { st, grp: 'h' + i, tip: GS.tip(String(r.hebel), [B.t('Sicherheit {s}', { s: String(r.sicherheit || '').toLowerCase() })]) }); });
      B.text({ id: 't:lg', x: tx, y: box.y + sm * 1.8 + rows.length * rh + 10, w: tabW, text: B.t('Farbtiefe und Harvey Ball: Sicherheit der Umsetzung (voll = hoch).'), size: sm, color: 'muted', maxLines: 2, st: 0, dim: false, role: 'legende' });
    }
  });
})();
