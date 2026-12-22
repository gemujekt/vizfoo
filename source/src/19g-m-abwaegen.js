/* vizfoo · Module: Entscheidungsvorlagen, Teil 2 (Abwägen und Absichern)
   Annahmen nach Sicherheit und Tragweite, Kipppunkte der Empfehlung, Risiken je Option, Kosten und Nutzen je Option, Optionen über Szenarien. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, E = GS.E, leer = E.leer, fz = E.fz, ohneTrenn = E.ohneTrenn;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel Mio. Euro, Tsd. Euro, Punkte' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const liste = (a, B) => (a.length <= 1 ? a.join('') : B.t('{a} und {b}', { a: a.slice(0, -1).join(', '), b: a[a.length - 1] }));

  /* ================================================================ 225 Annahmen nach Sicherheit und Tragweite */
  GS.modul({
    key: 'annahmen', gruppe: 'entscheidung', name: 'Annahmen nach Sicherheit und Tragweite', symbol: 'pruefung',
    kurz: 'Die Annahmen hinter einer Empfehlung als Liste mit Belegung (wie sicher) und Tragweite (was, wenn falsch), daneben die Einordnung im Raster; schwach belegte Annahmen mit hoher Tragweite sind als kritisch markiert und stehen oben. Zeigt, was vor dem Beschluss noch zu prüfen ist.',
    daten: { spalten: [{ k: 'annahme', label: 'Annahme', typ: 'text' }, { k: 'sicherheit', label: 'Belegung 1 bis 5', typ: 'zahl' }, { k: 'tragweite', label: 'Tragweite 1 bis 5', typ: 'zahl' }, { k: 'pruefung', label: 'Prüfung', typ: 'text' }], pflicht: ['sicherheit', 'tragweite'] },
    felder: [
      { k: 'sortieren', typ: 'bool', label: 'Kritische Annahmen zuerst', std: true },
      { k: 'abTragweite', typ: 'zahl', label: 'Kritisch ab Tragweite', std: 4, hilfe: '1 = gering, 5 = entscheidend für die Empfehlung' },
      { k: 'bisSicherheit', typ: 'zahl', label: 'Kritisch bis Belegung', std: 2, hilfe: '1 = Vermutung, 5 = gemessen oder vertraglich gesichert' },
      { k: 'zone', typ: 'text', label: 'Wort im kritischen Feld', std: 'zuerst prüfen' }],
    plaene: [['std', 'Annahmen, Einordnung, kritische Annahmen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei der sechs Annahmen sind kritisch: der stabile Preis und der Umschalttest', untertitel: 'Annahmen hinter der Empfehlung; Belegung 1 (Vermutung) bis 5 (gesichert), Tragweite 1 (gering) bis 5 (entscheidend)', quelle: 'Bewertungsteam, Beispieldaten',
      daten: { spalten: [{ k: 'annahme', label: 'Annahme', typ: 'text' }, { k: 'sicherheit', label: 'Belegung', typ: 'zahl' }, { k: 'tragweite', label: 'Tragweite', typ: 'zahl' }, { k: 'pruefung', label: 'Prüfung', typ: 'text' }],
        zeilen: [['Die Aufsicht erkennt die Cloud-Region an', 4, 5, 'Bestätigung liegt vor'], ['Der Anbieter hält den Preis fünf Jahre', 2, 5, 'Preisbindung bis Januar'], ['Das Kernteam ist neun Monate frei', 3, 3, 'Kapazitätsplan im Dezember'],
          ['Der Umschalttest gelingt ohne Pause', 2, 4, 'Probelauf im März 2027'], ['Die Datenmenge wächst bis 10 % je Jahr', 4, 2, 'Messung je Halbjahr'], ['Die Schnittstellen bleiben gleich', 5, 2, 'Keine Prüfung nötig']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', gT = GS.clamp(B.fn('abTragweite', 4), 1, 5), gS = GS.clamp(B.fn('bisSicherheit', 2), 1, 5), sp = B.spalten();
      const lbl = (k, std) => ohneTrenn((sp.find((s) => s.k === k) || {}).label || std);
      GS.D.meldeSkala(B, rows, ['sicherheit', 'tragweite'], 1, 5);
      let A = rows.map((r) => ({ r, name: String(r.annahme || ''), s: GS.clamp(Math.round(GS.num(r.sicherheit)) || 1, 1, 5), t: GS.clamp(Math.round(GS.num(r.tragweite)) || 1, 1, 5), p: String(r.pruefung || '') }));
      A.forEach((x) => { x.krit = x.t >= gT && x.s <= gS; x.wert = x.t * (6 - x.s); });
      if (B.fb('sortieren', true)) A = A.map((x, i) => [x, i]).sort((a, b) => (b[0].krit - a[0].krit) || (b[0].wert - a[0].wert) || (a[1] - b[1])).map((q) => q[0]);
      A.forEach((x, i) => { x.nr = i + 1; });
      const n = A.length, K = A.filter((x) => x.krit), akz = T.c.accent, akzT = GS.textFarbe(akz, T);
      const kw = { k: K.length, n, t: gT, s: gS, l: liste(K.map((x) => x.nr), B) };
      const kern = K.length ? (K.length === 1 ? B.t('Eine von {n} Annahmen ist kritisch (Tragweite ab {t}, Belegung bis {s}): Nr. {l} vor dem Beschluss prüfen.', kw) : B.t('{k} von {n} Annahmen sind kritisch (Tragweite ab {t}, Belegung bis {s}): Nr. {l} vor dem Beschluss prüfen.', kw)) : B.t('Keine der {n} Annahmen ist kritisch: Wo die Tragweite hoch ist, ist die Annahme gut belegt.', kw);
      const kH = E.kernH(B, kern, box.w) + 24, s1 = plan ? 1 : 0, s2 = plan ? 2 : 0, s3 = plan ? 3 : 0;
      if (plan) { B.schritt(1, B.t('Annahmen mit Belegung und Tragweite')); B.schritt(2, B.t('Einordnung im Raster')); B.schritt(3, B.t('Kritische Annahmen')); }
      const hA = box.h - kH, mW = Math.min(box.w * 0.31, hA - sm * 3.2 + 44), gap = 52, tW = box.w - mW - gap, kopfH = sm * 1.5 + 14;
      /* Tabelle */
      const q = 17, skW = 5 * (q + 4) + 26, cN = 54, cP = Math.min(tW * 0.27, GS.max(A.map((x) => GS.textW(x.p, sm, 700, T))) + 20), cA = tW - cN - 2 * skW - cP, y0 = box.y + kopfH, rh = Math.min(94, (hA - kopfH) / n);
      const xA = box.x + cN, xS = xA + cA, xT = xS + skW, xP = xT + skW;
      E.kopf(B, 'k:a', xA, box.y, cA - 16, lbl('annahme', B.t('Annahme')), { st: s1, dim: false }, { maxLines: 1 });
      E.kopf(B, 'k:s', xS, box.y, skW - 8, lbl('sicherheit', B.t('Belegung')), { st: s1, dim: false }, { maxLines: 1 });
      E.kopf(B, 'k:t', xT, box.y, skW - 8, lbl('tragweite', B.t('Tragweite')), { st: s1, dim: false }, { maxLines: 1 });
      E.kopf(B, 'k:p', xP, box.y, cP, lbl('pruefung', B.t('Prüfung')), { st: s3, dim: false }, { maxLines: 1 });
      B.line({ id: 'kopf:l', x1: box.x, y1: y0 - 6, x2: box.x + tW, y2: y0 - 6, stroke: 'achse', sw: 2, st: s1, dim: false, role: 'tabelle' });
      A.forEach((x, i) => {
        const y = y0 + i * rh, cy = y + rh / 2, base = { st: s1, ord: i, dl: 0.06 * i, grp: 'a' + x.nr, kat: x.krit ? B.t('kritisch') : B.t('unkritisch'), tip: GS.tip(B.t('Annahme {n}: {a}', { n: x.nr, a: x.name }), [B.t('Belegung {v} von 5 ({w})', { v: x.s, w: B.t(S.STAERKE[x.s - 1]) }), B.t('Tragweite {v} von 5 ({w})', { v: x.t, w: B.t(S.STAERKE[x.t - 1]) }), x.p ? B.t('Prüfung: {p}', { p: x.p }) : null, x.krit ? B.t('kritisch') : null]) };
        if (x.krit) B.rect({ id: 'a:' + i + ':f', x: box.x, y: y + 3, w: tW, h: rh - 6, fill: GS.mix(akz, T.c.bg, 0.86), rx: 4, st: s3, ord: -1, dim: false, ef: 'einblenden', grp: 'a' + x.nr });
        S.nummer(B, 'a:' + i, box.x + 6, cy - 19, x.nr, base, { s: 38, fill: 'lineStrong' });
        if (x.krit) S.nummer(B, 'a:' + i + ':k', box.x + 6, cy - 19, x.nr, { st: s3, ord: i, grp: 'a' + x.nr, dim: false }, { s: 38, fill: 'accent' });
        B.text(Object.assign({}, base, { id: 'a:' + i + ':t', x: xA, y: y + 5, w: cA - 20, h: rh - 10, text: x.name, size: lab, weight: x.krit ? 700 : 400, color: 'text', va: 'middle', maxLines: 2, bind: D.cellBind(x.r, B, 'annahme') }));
        S.skala5(B, 'a:' + i + ':s', xS, cy - q / 2, x.s, Object.assign({}, base, { bind: D.cellBind(x.r, B, 'sicherheit') }), { s: q, wort: false });
        S.skala5(B, 'a:' + i + ':w', xT, cy - q / 2, x.t, Object.assign({}, base, { bind: D.cellBind(x.r, B, 'tragweite') }), { s: q, wort: false, fill: 'text' });
        if (x.p) B.text({ id: 'a:' + i + ':p', x: xP, y: y + 5, w: cP, h: rh - 10, text: x.p, size: sm, weight: x.krit ? 700 : 400, color: x.krit ? 'text' : 'muted', va: 'middle', maxLines: 3, st: s3, ord: i, dl: 0.06 * i, grp: 'a' + x.nr, bind: D.cellBind(x.r, B, 'pruefung') });
        B.line({ id: 'a:' + i + ':l', x1: box.x, y1: y + rh, x2: box.x + tW, y2: y + rh, stroke: 'line', sw: 1.5, st: s1, dim: false, role: 'tabelle' });
      });
      /* Raster: Belegung nach rechts, Tragweite nach oben */
      const ms = Math.min(mW - 44, hA - sm * 3.2 - kopfH), gx = box.x + box.w - ms, gy = y0, cs = ms / 5, mb = { st: s2, dim: false, role: 'raster' };
      E.kopf(B, 'm:ky', gx - 44, box.y, ms + 44, B.t('{t} (nach oben höher)', { t: lbl('tragweite', B.t('Tragweite')) }), mb, { maxLines: 1 });
      B.rect(Object.assign({}, mb, { id: 'm:f', x: gx, y: gy, w: ms, h: ms, fill: 'panel3', ef: 'einblenden' }));
      const zw = gS * cs, zh = (6 - gT) * cs;
      B.rect({ id: 'm:z', x: gx, y: gy, w: zw, h: zh, fill: GS.mix(akz, T.c.bg, 0.8), st: s3, ord: 0, dim: false, ef: 'einblenden', tip: GS.tip(B.f('zone', B.t('zuerst prüfen')), [B.t('Tragweite ab {t}, Belegung bis {s}', { t: gT, s: gS })]) });
      B.rect({ id: 'm:zr', x: gx + 1.5, y: gy + 1.5, w: zw - 3, h: zh - 3, fill: null, stroke: 'accent', sw: 3, dash: 'dash', st: s3, ord: 0, dim: false, ef: 'zeichnen' });
      GS.range(6).forEach((i) => {
        B.line(Object.assign({}, mb, { id: 'm:v' + i, x1: gx + i * cs, y1: gy, x2: gx + i * cs, y2: gy + ms, stroke: i % 5 ? 'line' : 'lineStrong', sw: i % 5 ? 1.5 : 2 }));
        B.line(Object.assign({}, mb, { id: 'm:h' + i, x1: gx, y1: gy + i * cs, x2: gx + ms, y2: gy + i * cs, stroke: i % 5 ? 'line' : 'lineStrong', sw: i % 5 ? 1.5 : 2 }));
      });
      GS.range(5).forEach((i) => {
        B.text(Object.assign({}, mb, { id: 'm:x' + i, x: gx + (i + 0.5) * cs, y: gy + ms + 8, anchor: 'middle', text: String(i + 1), size: sm, color: 'muted', role: 'achse' }));
        B.text(Object.assign({}, mb, { id: 'm:y' + i, x: gx - 14, y: gy + (4.5 - i) * cs, anchor: 'end', vAnchor: 'middle', text: String(i + 1), size: sm, color: 'muted', role: 'achse' }));
      });
      B.text(Object.assign({}, mb, { id: 'm:kx', x: gx, y: gy + ms + 8 + sm * 1.4, w: ms, text: B.t('{s} (nach rechts besser)', { s: lbl('sicherheit', B.t('Belegung')) }), size: sm, weight: 700, color: 'muted', align: 'right', maxLines: 1, role: 'achse' }));
      const zellen = {}; A.forEach((x) => { const k = x.s + ':' + x.t; (zellen[k] = zellen[k] || []).push(x); });
      Object.keys(zellen).forEach((k) => {
        const Z = zellen[k], m = Z.length, r = Math.min(20, cs * 0.3, (cs - 8) / (2 * Math.min(m, 2)) - 1), proZ = Math.min(m, 2), zr = Math.ceil(m / proZ);
        Z.forEach((x, j) => {
          const cx = gx + (x.s - 0.5) * cs + ((j % proZ) - (proZ - 1) / 2) * (2 * r + 3), cy = gy + (5.5 - x.t) * cs + (Math.floor(j / proZ) - (zr - 1) / 2) * (2 * r + 3), col = x.krit ? akz : T.c.primary;
          const b = { st: s2, ord: x.nr, dl: 0.08 * x.nr, grp: 'a' + x.nr, kat: x.krit ? B.t('kritisch') : B.t('unkritisch'), tip: GS.tip(B.t('Annahme {n}: {a}', { n: x.nr, a: x.name }), [B.t('Belegung {s}, Tragweite {t}', { s: x.s, t: x.t }), x.krit ? B.t('kritisch') : null]) };
          B.circle(Object.assign({}, b, { id: 'p:' + x.nr, cx, cy, r, fill: plan && x.krit ? T.c.primary : col, stroke: T.c.bg, sw: 2, ef: 'wachsen', wvon: 0, zv: plan && x.krit ? { 3: { fill: akz } } : undefined }));
          B.text(Object.assign({}, b, { id: 'p:' + x.nr + ':t', x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, text: String(x.nr), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', maxLines: 1, dl: b.dl + 0.1 }));
        });
      });
      E.pille(B, 'm:zt', gx + 10, gy - Math.round(sm * 0.8), B.f('zone', B.t('zuerst prüfen')), { st: s3, ord: n + 1, dim: false, bind: 'felder.zone' }, { fill: 'bg', stroke: 'accent', color: akzT, h: Math.round(sm * 1.6), pad: 24 });
      E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: s3, ord: n + 2, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 226 Kipppunkte der Empfehlung */
  const URTEIL = { knapp: ['knapp', 'kritisch'], beachten: ['beachten', 'warnung'], robust: ['robust', 'gut'] };
  GS.modul({
    key: 'kipppunkt', gruppe: 'entscheidung', name: 'Kipppunkte der Empfehlung (Schwellenwerte)', symbol: 'umkehr',
    kurz: 'Je Annahme die Spanne von niedrig bis hoch, der Basiswert und der Wert, ab dem eine andere Option besser wäre; der Puffer bis zum Kipppunkt wird in Prozent des Basiswerts berechnet und als knapp, beachten oder robust eingestuft. Beantwortet die Frage: Wie falsch dürfen wir liegen?',
    daten: { spalten: [{ k: 'annahme', label: 'Annahme', typ: 'text' }, { k: 'einheit', label: 'Einheit', typ: 'text' }, { k: 'min', label: 'Niedrig', typ: 'zahl' }, { k: 'basis', label: 'Basiswert', typ: 'zahl' }, { k: 'max', label: 'Hoch', typ: 'zahl' }, { k: 'kipp', label: 'Kipppunkt', typ: 'zahl' }], pflicht: ['min', 'basis', 'max'] },
    felder: [
      { k: 'knapp', typ: 'zahl', label: 'Knapp unter (Puffer in %)', std: 15, hilfe: 'Liegt der Kipppunkt näher am Basiswert, gilt die Annahme als knapp. Beim Basiswert 0 zählt der Anteil an der Spanne.' },
      { k: 'robust', typ: 'zahl', label: 'Robust ab (Puffer in %)', std: 40, hilfe: 'Auch robust: Kipppunkt außerhalb der Spanne oder leer' },
      { k: 'sortieren', typ: 'bool', label: 'Knappste Annahme zuerst', std: true },
      { k: 'zone', typ: 'text', label: 'Beschriftung des Kippbereichs', std: 'Empfehlung kippt' }],
    plaene: [['std', 'Spannen und Basiswerte, Kipppunkte, Urteil'], ['zeile', 'Annahme für Annahme'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Empfehlung kippt erst, wenn der Anbieter die Preise um mehr als 4,5 % je Jahr erhöht', untertitel: 'Spanne, Basiswert und Kipppunkt je Annahme für den zweiten Cloud-Standort', quelle: 'Sensitivitätsrechnung zum Business Case, Beispieldaten', kennzeichnung: 'annahme',
      daten: { spalten: [{ k: 'annahme', label: 'Annahme', typ: 'text' }, { k: 'einheit', label: 'Einheit', typ: 'text' }, { k: 'min', label: 'Niedrig', typ: 'zahl' }, { k: 'basis', label: 'Basiswert', typ: 'zahl' }, { k: 'max', label: 'Hoch', typ: 'zahl' }, { k: 'kipp', label: 'Kipppunkt', typ: 'zahl' }],
        zeilen: [['Laufende Kosten', 'Mio. Euro je Jahr', 1.0, 1.2, 1.8, 1.6], ['Preissteigerung des Anbieters', '% je Jahr', 2, 4, 12, 4.5], ['Aufbauzeit', 'Monate', 7, 9, 14, 12], ['Schaden je Ausfalltag', 'Mio. Euro', 0.4, 0.9, 1.5, 0.5], ['Ausfälle in zehn Jahren', 'Anzahl', 1, 2, 4, 0.3]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, gK = B.fn('knapp', 15), gR = Math.max(gK, B.fn('robust', 40)), zoneT = B.f('zone', B.t('Empfehlung kippt'));
      const daneben = rows.filter((r) => { const [a, b, v] = [r.min, r.max, r.basis].map(GS.num); return v < Math.min(a, b) || v > Math.max(a, b); });
      if (daneben.length) B.warnung('Der Basiswert von „{a}“ liegt außerhalb der Spanne und ist am Rand gezeigt.', { a: daneben.map((r) => String(r.annahme || '')).slice(0, 3).join('“, „') });
      let X = rows.map((r) => {
        const a = GS.num(r.min), b = GS.num(r.max), lo = Math.min(a, b), hi = Math.max(a, b), basis = GS.clamp(GS.num(r.basis), lo, hi), kipp = GS.zahlLesen(r.kipp);
        /* Puffer in Prozent des Basiswerts; ist er 0 (Wachstum, Abweichung), in Prozent der Spanne */
        const inn = kipp != null && kipp >= lo && kipp <= hi && hi > lo, null0 = Math.abs(basis) <= 1e-12, puffer = !inn ? null : Math.abs(kipp - basis) / (null0 ? hi - lo : Math.abs(basis)) * 100;
        const u = !inn || puffer == null ? 'robust' : puffer < gK ? 'knapp' : puffer < gR ? 'beachten' : 'robust', dec = GS.decFor([a, b, basis].concat(kipp == null ? [] : [kipp]));
        return { r, name: String(r.annahme || ''), ein: String(r.einheit || ''), lo, hi, basis, kipp, inn, null0, puffer, u, dec, rang: inn && puffer != null ? puffer : 1e9 };
      });
      if (B.fb('sortieren', true)) X = X.map((x, i) => [x, i]).sort((a, b) => (a[0].rang - b[0].rang) || (a[1] - b[1])).map((q) => q[0]);
      const n = X.length, eng = X.filter((x) => x.inn && x.puffer != null).sort((a, b) => a.puffer - b.puffer)[0], nRob = X.filter((x) => x.u === 'robust').length;
      const kritC = T.status.kritisch, zoneC = GS.mix(kritC, T.c.bg, 0.62), akz = T.c.accent;
      B.legende([{ name: B.t('Basiswert'), color: T.c.primary, marker: 'kreis' }, { name: B.t('Kipppunkt'), color: akz, marker: 'linie' }, { name: zoneT, color: zoneC }, { name: B.t('Spanne von niedrig bis hoch'), color: T.c.flaeche }]);
      const box = B.box;
      const kw = eng ? { a: eng.name, k: fz(eng.kipp, eng.dec, eng.ein), p: GS.fmt(eng.puffer, eng.puffer < 10 ? 1 : 0), r: nRob, n } : { n };
      const kern = eng && eng.null0 ? (eng.kipp > eng.basis ? B.t('Am knappsten ist „{a}“: Die Empfehlung kippt ab {k}, das sind {p} % der Spanne über dem Basiswert. {r} von {n} Annahmen sind robust.', kw) : B.t('Am knappsten ist „{a}“: Die Empfehlung kippt ab {k}, das sind {p} % der Spanne unter dem Basiswert. {r} von {n} Annahmen sind robust.', kw))
        : eng ? (eng.kipp > eng.basis ? B.t('Am knappsten ist „{a}“: Die Empfehlung kippt ab {k}, das sind {p} % über dem Basiswert. {r} von {n} Annahmen sind robust.', kw) : B.t('Am knappsten ist „{a}“: Die Empfehlung kippt ab {k}, das sind {p} % unter dem Basiswert. {r} von {n} Annahmen sind robust.', kw)) : B.t('Keine Annahme hat einen Kipppunkt innerhalb ihrer Spanne: Die Empfehlung ist gegen alle {n} Annahmen robust.', kw);
      const kH = E.kernH(B, kern, box.w) + 22, uW = Math.min(330, box.w * 0.2), nameW = Math.min(box.w * 0.27, GS.max(X.map((x) => Math.max(GS.textW(x.name, lab, 700, T), GS.textW(x.ein, sm, 400, T)))) + 36);
      const endW = GS.max(X.map((x) => Math.max(GS.textW(GS.fmt(x.lo, x.dec), sm, 400, T), GS.textW(GS.fmt(x.hi, x.dec), sm, 400, T)))) + 22, x0 = box.x + nameW + endW, x1 = box.x + box.w - uW - endW - 30;
      const rh = Math.min(128, (box.h - kH) / n), th = 14;
      const s1 = plan === 'std' ? 1 : 0, s2 = plan === 'std' ? 2 : 0, s3 = plan === 'std' ? 3 : 0;
      if (plan === 'std') { B.schritt(1, B.t('Spannen und Basiswerte')); B.schritt(2, B.t('Kipppunkte')); B.schritt(3, B.t('Puffer und Urteil')); }
      X.forEach((x, i) => {
        const y = box.y + i * rh, cy = y + rh / 2, xs = GS.lin(x.lo, x.hi, x0, x1), zs = plan === 'zeile' ? i + 1 : null, st = (s) => (zs != null ? zs : s); if (plan === 'zeile') B.schritt(i + 1, x.name);
        const pufferT = (p) => (x.null0 ? B.t('Puffer {p} der Spanne', { p }) : B.t('Puffer {p}', { p })), f = (v) => GS.fmt(v, x.dec), pt = x.puffer == null ? null : E.pc(x.puffer, x.puffer < 10 ? 1 : 0);
        const tip = GS.tip(x.name, [B.t('Spanne {a} bis {b}', { a: E.von(x.lo, x.dec, x.ein), b: fz(x.hi, x.dec, x.ein) }), B.t('Basiswert {v}', { v: fz(x.basis, x.dec, x.ein) }), x.kipp == null ? B.t('kein Kipppunkt') : x.inn ? B.t('Kipppunkt {v}', { v: fz(x.kipp, x.dec, x.ein) }) : B.t('Kipppunkt {v} (außerhalb der Spanne)', { v: fz(x.kipp, x.dec, x.ein) }), x.inn && pt ? pufferT(pt) : null, B.t(URTEIL[x.u][0])]);
        const base = { ord: i, grp: 'a' + i, kat: B.t(URTEIL[x.u][0]), tip };
        if (i) B.line({ id: 'r:' + i + ':l', x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
        const tn = B.text(Object.assign({}, base, { id: 'r:' + i + ':t', x: box.x, y: cy - (x.ein ? sm * 0.7 : 0), vAnchor: 'middle', w: nameW - 24, text: x.name, size: lab, weight: 700, color: 'text', maxLines: 2, st: st(s1), bind: D.cellBind(x.r, B, 'annahme') }));
        if (x.ein) B.text(Object.assign({}, base, { id: 'r:' + i + ':e', x: box.x, y: tn.y + tn.h + 2, w: nameW - 24, text: x.ein, size: sm, color: 'muted', maxLines: 1, st: st(s1), bind: D.cellBind(x.r, B, 'einheit') }));
        B.rect(Object.assign({}, base, { id: 'r:' + i + ':s', x: x0, y: cy - th / 2, w: x1 - x0, h: th, rx: th / 2, fill: 'flaeche', st: st(s1), ef: 'aufdecken', ori: 'links' }));
        B.text(Object.assign({}, base, { id: 'r:' + i + ':lo', x: x0 - 12, y: cy, anchor: 'end', vAnchor: 'middle', text: f(x.lo), size: sm, color: 'muted', st: st(s1), bind: D.cellBind(x.r, B, 'min') }));
        B.text(Object.assign({}, base, { id: 'r:' + i + ':hi', x: x1 + 12, y: cy, vAnchor: 'middle', text: f(x.hi), size: sm, color: 'muted', st: st(s1), bind: D.cellBind(x.r, B, 'max') }));
        if (x.inn) {
          const xk = xs(x.kipp), nachR = x.kipp >= x.basis, zx = nachR ? xk : x0, zw = nachR ? x1 - xk : xk - x0;
          B.rect(Object.assign({}, base, { id: 'r:' + i + ':z', x: zx, y: cy - th / 2, w: Math.max(th, zw), h: th, rx: th / 2, fill: zoneC, st: st(s2), ef: 'aufdecken', ori: nachR ? 'rechts' : 'links', ord: i + 0.1 }));
          B.line(Object.assign({}, base, { id: 'r:' + i + ':k', x1: xk, y1: cy - 24, x2: xk, y2: cy + 24, stroke: 'accent', sw: 5, cap: 'round', st: st(s2), ef: 'zeichnen', ord: i + 0.2, bind: D.cellBind(x.r, B, 'kipp') }));
          const kw = GS.textW(f(x.kipp), sm, 700, T);
          B.text(Object.assign({}, base, { id: 'r:' + i + ':kt', x: GS.clamp(xk - kw / 2, x0, x1 - kw), y: cy + 28, text: f(x.kipp), size: sm, weight: 700, color: GS.textFarbe(akz, T), st: st(s2), ord: i + 0.3, dl: 0.2 }));
          const xb = xs(x.basis);
          if (Math.abs(xk - xb) > 64) B.line(Object.assign({}, base, { id: 'r:' + i + ':p', x1: xb + (nachR ? 15 : -15), y1: cy - 22, x2: xk + (nachR ? -6 : 6), y2: cy - 22, stroke: 'text', sw: 2, arrow: 'both', st: st(s3), ord: i + 0.4, ef: 'zeichnen', role: 'referenz' }));
        }
        const xb = xs(x.basis), bw = GS.textW(f(x.basis), sm, 700, T);
        B.circle(Object.assign({}, base, { id: 'r:' + i + ':b', cx: xb, cy, r: 12, fill: 'primary', stroke: T.c.bg, sw: 3, st: st(s1), ef: 'wachsen', wvon: 0, dl: 0.3, ord: i + 0.5, bind: D.cellBind(x.r, B, 'basis') }));
        B.text(Object.assign({}, base, { id: 'r:' + i + ':bt', x: GS.clamp(xb - bw / 2, x0, x1 - bw), y: cy - 28 - sm * 1.2 - (x.inn && Math.abs(xs(x.kipp) - xb) > 64 ? 4 : 0), text: f(x.basis), size: sm, weight: 700, color: GS.textFarbe(T.c.primary, T), st: st(s1), dl: 0.4, ord: i + 0.5 }));
        const ux = box.x + box.w - uW, ub = Object.assign({}, base, { st: st(s3), ord: i + 0.6, dl: 0.1 * i, dim: false });
        GS.statusMarke(B, 'r:' + i + ':u', ux + 14, cy - (sm * 0.7), URTEIL[x.u][1], ub, 12);
        B.text(Object.assign({}, ub, { id: 'r:' + i + ':ut', x: ux + 40, y: cy - sm * 0.7, vAnchor: 'middle', text: B.t(URTEIL[x.u][0]), size: lab, weight: 700, color: 'text' }));
        B.text(Object.assign({}, ub, { id: 'r:' + i + ':up', x: ux + 40, y: cy - sm * 0.7 + lab * 0.75, w: uW - 40, text: x.kipp == null ? B.t('kein Kipppunkt') : x.inn ? pufferT(pt) : B.t('kippt nicht in der Spanne'), size: sm, color: 'muted', maxLines: 2 }));
      });
      E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: plan === 'std' ? 3 : plan === 'zeile' ? n : 0, ord: n + 2, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 227 Risiken je Option */
  GS.modul({
    key: 'optionsrisiken', gruppe: 'risiko', name: 'Risiken je Option im Vergleich', symbol: 'risiko',
    kurz: 'Dieselben Risiken für jede Option in Stufen von kein bis sehr hoch, als Feld mit Farbe und Wort; darunter die Risikolast je Option als Summe mit Balken und der Zahl hoher Risiken. Macht sichtbar, welche Option welches Risiko einkauft.',
    daten: { spalten: [{ k: 'risiko', label: 'Risiko', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [
      { k: 'empfehlung', typ: 'text', label: 'Empfohlene Option (Spaltenname)', std: '' },
      { k: 'stufen', typ: 'strs', label: 'Wörter der Stufen 0 bis 4 (; getrennt)', std: 'kein;gering;mittel;hoch;sehr hoch', hilfe: 'Die Zellen enthalten Zahlen von 0 bis 4' },
      { k: 'abHoch', typ: 'zahl', label: 'Als hoch zählt ab Stufe', std: 3 },
      { k: 'last', typ: 'text', label: 'Beschriftung der Summenzeile', std: 'Risikolast' }],
    plaene: [['option', 'Option für Option, dann die Risikolast'], ['risiko', 'Risiko für Risiko, dann die Risikolast'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der zweite Cloud-Standort trägt die geringste Risikolast und nur ein hohes Risiko', untertitel: 'Fünf Risiken je Option, Stufe 0 (kein) bis 4 (sehr hoch) nach Eintritt und Auswirkung', quelle: 'Risikoworkshop mit Fachbereich und IT, Beispieldaten',
      felder: { empfehlung: 'Zweiter Cloud-Standort' },
      daten: { spalten: [{ k: 'risiko', label: 'Risiko', typ: 'text' }, { k: 'a', label: 'Eigenes Rechenzentrum', typ: 'zahl' }, { k: 'b', label: 'Zweiter Cloud-Standort', typ: 'zahl' }, { k: 'c', label: 'Dienstleister im Notfall', typ: 'zahl' }],
        zeilen: [['Frist der Aufsicht wird verfehlt', 4, 1, 3], ['Kosten laufen aus dem Ruder', 3, 2, 1], ['Abhängigkeit vom Anbieter', 0, 3, 3], ['Umschaltung misslingt im Ernstfall', 1, 1, 4], ['Kernteam ist überlastet', 3, 2, 1]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), O = B.reihen(); if (!rows.length || !O.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan, m = O.length, n = rows.length, ST = GS.strs(B.f('stufen', B.t('kein;gering;mittel;hoch;sehr hoch'))), abH = B.fn('abHoch', 3), lastT = B.f('last', B.t('Risikolast'));
      const name = (o) => ohneTrenn(o.label || o.k), emp = ohneTrenn(B.f('empfehlung', '')), ei = emp ? O.findIndex((o) => name(o) === emp) : -1; if (emp && ei < 0) B.warnung('Empfohlene Option „{o}“ kommt in den Spalten nicht vor.', { o: emp });
      GS.D.meldeSkala(B, rows, [...O.map((o) => o.k)], 0, 4);
      const V = rows.map((r) => O.map((o) => { const v = GS.zahlLesen(r[o.k]); return v == null ? null : GS.clamp(Math.round(v), 0, 4); })), sum = O.map((o, j) => GS.sum(V.map((v) => v[j]))), hoch = O.map((o, j) => V.filter((v) => v[j] != null && v[j] >= abH).length);
      /* Risikolast nur aus bewerteten Risiken: Bei einer Lücke sinkt auch die höchstmögliche Last, verglichen wird der Anteil daran */
      const maxJ = O.map((o, j) => 4 * V.filter((v) => v[j] != null).length), last = sum.map((s, j) => (maxJ[j] ? s / maxJ[j] : 0)), da = GS.range(m).filter((j) => maxJ[j]); B.luecke(n * m - GS.sum(maxJ) / 4); if (!da.length) return B.warnung('Keine Daten.');
      const bi = da.reduce((a, j) => (last[j] < last[a] ? j : a), da[0]), wi = da.reduce((a, j) => (last[j] > last[a] ? j : a), da[0]), wort = (s) => ST[s] || String(s);
      const kw1 = { a: name(O[bi]), s: sum[bi], m: maxJ[bi], h: hoch[bi] }, kw2 = { b: name(O[wi]), t: sum[wi], h: hoch[wi] };
      const kern = (hoch[bi] === 0 ? B.t('„{a}“ trägt die geringste Risikolast ({s} von {m}) mit keinem hohen Risiko', kw1) : hoch[bi] === 1 ? B.t('„{a}“ trägt die geringste Risikolast ({s} von {m}) mit einem hohen Risiko', kw1) : B.t('„{a}“ trägt die geringste Risikolast ({s} von {m}) mit {h} hohen Risiken', kw1))
        + (m > 1 && wi !== bi ? (hoch[wi] === 1 ? B.t('; „{b}“ kommt auf {t} und ein hohes Risiko', kw2) : B.t('; „{b}“ kommt auf {t} und {h} hohe Risiken', kw2)) : '') + '.';
      const kH = E.kernH(B, kern, box.w) + 22, gap = 14, nameW = Math.min(box.w * 0.3, GS.max(rows.map((r) => GS.textW(String(r.risiko || ''), lab, 400, T))) + 40), cw = (box.w - nameW - gap * (m - 1)) / m;
      const top = box.y + (ei >= 0 ? sm * 0.85 + 4 : 0), kopfH = Math.max(72, Math.max(...O.map((o) => B.mass(o.label || o.k, lab, 700, cw - 90).h)) + 30), sumH = Math.round(14 + Math.max(B.fs(40) * 1.2, sm * 2.5) + 14 + 10 + 16);
      const y0 = top + kopfH + 8, rh = Math.min(86, (box.y + box.h - kH - y0 - sumH - 10) / n), yS = y0 + n * rh + 6, yEnd = yS + sumH;
      const stO = (j) => (plan === 'option' ? j + 1 : 0), stR = (i) => (plan === 'risiko' ? i + 1 : 0), stE = plan === 'option' ? m + 1 : plan === 'risiko' ? n + 1 : 0;
      if (plan === 'option') { B.schritt(0, B.t('Risiken')); O.forEach((o, j) => B.schritt(j + 1, name(o))); }
      if (plan === 'risiko') { B.schritt(0, B.t('Optionen')); rows.forEach((r, i) => B.schritt(i + 1, String(r.risiko || ''))); }
      if (plan !== 'alles') B.schritt(stE, lastT);
      const farbe = (s) => (s <= 0 ? T.c.panel2 : T.risk[Math.min(T.risk.length - 1, s - 1)]);
      O.forEach((o, j) => {
        const x = box.x + nameW + j * (cw + gap), base = { st: stO(j), ord: j, grp: o.k, kat: name(o) }, bu = String.fromCharCode(65 + j);
        B.rect(Object.assign({}, base, { id: 'o:' + j + ':k', x, y: top, w: cw, h: kopfH, fill: j === ei ? 'primary' : 'flaeche', rx: 6 }));
        S.nummer(B, 'o:' + j, x + 16, top + (kopfH - 40) / 2, bu, base, { s: 40, fill: j === ei ? 'bg' : 'lineStrong' });
        B.text(Object.assign({}, base, { id: 'o:' + j + ':t', x: x + 70, y: top, w: cw - 86, h: kopfH, text: o.label || o.k, size: lab, weight: 700, color: j === ei ? T.c.onPrimary : 'title', va: 'middle', maxLines: 2, dl: 0.1 }));
        /* Risikolast */
        const sb = { st: stE, ord: j, dl: 0.1 * j, grp: o.k, kat: name(o), dim: false, tip: GS.tip(name(o), [B.t('{l} {s} von {m}', { l: lastT, s: sum[j], m: maxJ[j] }), B.t('{h} ab Stufe „{w}“', { h: hoch[j], w: wort(abH) })]) };
        B.rect(Object.assign({}, sb, { id: 's:' + j + ':f', x, y: yS, w: cw, h: sumH, fill: 'panel2', rx: 6 }));
        const zt = B.text(Object.assign({}, sb, { id: 's:' + j, x: x + 20, y: yS + 12, text: String(sum[j]), size: B.fs(40), weight: 700, color: 'title', ef: 'zaehlen', zahl: { wert: sum[j], dec: 0 } }));
        const zx = x + 20 + GS.textW(String(4 * n), B.fs(40), 700, T) + 16, zw = x + cw - 16 - zx;
        B.text(Object.assign({}, sb, { id: 's:' + j + ':v', x: zx, y: yS + 14, w: zw, text: j === bi && m > 1 ? B.t('von {m}, geringste Last', { m: maxJ[j] }) : B.t('von {m}', { m: maxJ[j] }), size: sm, weight: j === bi && m > 1 ? 700 : 400, color: j === bi && m > 1 ? 'text' : 'muted', maxLines: 1 }));
        B.text(Object.assign({}, sb, { id: 's:' + j + ':h', x: zx, y: yS + 14 + sm * 1.25, w: zw, text: abH < 4 ? B.t('{h} × {w} oder höher', { h: hoch[j], w: wort(abH) }) : hoch[j] + ' × ' + wort(abH), size: sm, color: 'muted', maxLines: 1 }));
        const bx0 = x + 20, bwM = cw - 40, by = yS + sumH - 20;
        B.rect(Object.assign({}, sb, { id: 's:' + j + ':g', x: bx0, y: by, w: bwM, h: 10, rx: 5, fill: 'flaeche' }));
        B.rect(Object.assign({}, sb, { id: 's:' + j + ':b', x: bx0, y: by, w: Math.max(10, bwM * sum[j] / (maxJ[j] || 1)), h: 10, rx: 5, fill: j === bi ? 'primary' : 'lineStrong', ef: 'wachsen', ori: 'links', dl: sb.dl + 0.2 }));
        if (j === ei) {
          B.rect({ id: 'e:r', x, y: top, w: cw, h: yEnd - top, fill: null, stroke: 'primary', sw: 4, rx: 6, st: stE, ord: m + 1, ef: 'zeichnen', dim: false });
          E.pille(B, 'e:m', x + cw - 18, top - sm * 0.85, B.t('Empfehlung'), { st: stE, ord: m + 2, dl: 0.4, dim: false }, { rechts: true, fill: 'bg', stroke: 'primary', color: GS.textFarbe(T.c.primary, T) });
        }
      });
      B.text({ id: 's:t', x: box.x, y: yS, w: nameW - 20, h: sumH, text: lastT, size: lab, weight: 700, color: 'text', va: 'middle', maxLines: 2, st: stE, dim: false, bind: 'felder.last' });
      rows.forEach((r, i) => {
        const y = y0 + i * rh, rn = String(r.risiko || '');
        B.text({ id: 'r:' + i, x: box.x, y: y + 4, w: nameW - 20, h: rh - 8, text: rn, size: lab, color: 'text', va: 'middle', maxLines: 2, st: stR(i), ord: i, kat: rn, bind: D.cellBind(r, B, 'risiko') });
        O.forEach((o, j) => {
          const x = box.x + nameW + j * (cw + gap), s = V[i][j], st = plan === 'option' ? stO(j) : stR(i);
          if (s == null) { B.text({ id: 'c:' + i + ':' + j + ':t', x, y: y + 4, w: cw, h: rh - 8, text: '–', size: lab, color: 'muted', align: 'center', va: 'middle', st, grp: o.k, bind: D.cellBind(r, B, o.k) }); return; }
          const c = farbe(s);
          const base = { st, ord: i + j * 0.1, dl: 0.05 * i, grp: o.k, kat: wort(s), tip: GS.tip(rn, [B.t('{o}: {w} (Stufe {s} von 4)', { o: name(o), w: wort(s), s })]), bind: D.cellBind(r, B, o.k) };
          B.rect(Object.assign({}, base, { id: 'c:' + i + ':' + j, x, y: y + 4, w: cw, h: rh - 8, rx: 5, fill: c, ef: 'einblenden' }));
          GS.range(4).forEach((q) => B.rect(Object.assign({}, base, { id: 'c:' + i + ':' + j + ':p' + q, x: x + 18 + q * 15, y: y + rh / 2 - 9, w: 10, h: 18, rx: 2, fill: q < s ? GS.auf(c, T) : null, stroke: q < s ? null : GS.auf(c, T), sw: q < s ? 0 : 1.5, op: q < s ? 1 : 0.45, bind: undefined, dl: base.dl + 0.1 })));
          B.text(Object.assign({}, base, { id: 'c:' + i + ':' + j + ':t', x: x + 92, y: y + 4, w: cw - 104, h: rh - 8, text: wort(s), size: lab, weight: s >= abH ? 700 : 400, color: GS.auf(c, T), va: 'middle', maxLines: 1, bind: undefined, dl: base.dl + 0.1 }));
        });
      });
      E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: stE, ord: m + 3, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 228 Kosten und Nutzen je Option */
  GS.modul({
    key: 'kostennutzen', gruppe: 'entscheidung', name: 'Kosten und Nutzen je Option', symbol: 'geld',
    kurz: 'Je Option die Kosten über die Laufzeit (einmalig und laufend) nach links und der Nutzen nach rechts auf derselben Skala; dazu berechnet: Überschuss, Nutzen je Euro Kosten und Amortisationsdauer. Für den wirtschaftlichen Vergleich mehrerer Optionen auf einer Folie.',
    daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }, { k: 'einmalig', label: 'Einmalige Kosten', typ: 'zahl' }, { k: 'laufend', label: 'Laufende Kosten je Jahr', typ: 'zahl' }, { k: 'nutzen', label: 'Nutzen je Jahr', typ: 'zahl' }], pflicht: ['einmalig', 'laufend', 'nutzen'] },
    felder: [{ k: 'jahre', typ: 'zahl', label: 'Laufzeit in Jahren', std: 5, hilfe: 'Laufende Kosten und Nutzen werden mit der Laufzeit multipliziert' }, F.einheit, F.dec,
      { k: 'empfehlung', typ: 'text', label: 'Empfohlene Option', std: '' }, { k: 'sortieren', typ: 'bool', label: 'Nach Überschuss sortieren', std: false }],
    plaene: [['std', 'Kosten, Nutzen, Überschuss'], ['zeile', 'Option für Option'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der zweite Cloud-Standort bringt über fünf Jahre den höchsten Überschuss', untertitel: 'Kosten und vermiedener Schaden je Option über fünf Jahre in Mio. Euro', quelle: 'Business Case Ausweichbetrieb, Beispieldaten', kennzeichnung: 'annahme',
      felder: { jahre: 5, einheit: 'Mio. Euro', dec: 1, empfehlung: 'Zweiter Cloud-Standort' },
      daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }, { k: 'einmalig', label: 'Einmalige Kosten', typ: 'zahl' }, { k: 'laufend', label: 'Laufende Kosten', typ: 'zahl' }, { k: 'nutzen', label: 'Vermiedener Schaden', typ: 'zahl' }],
        zeilen: [['Eigenes Rechenzentrum', 4.8, 0.9, 2.2], ['Zweiter Cloud-Standort', 0.6, 1.2, 2.2], ['Dienstleister im Notfall', 0.2, 0.7, 1.2], ['Kaltes Ersatzsystem', 1.5, 0.4, 0.6]] }
    },
    build(g, B) {
      const T = B.T, rows = GS.D.ohneNegative(B, B.zeilen(), 'nutzen'); if (!rows.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan, J = Math.max(1, B.fn('jahre', 5) || 5), ein = B.f('einheit', ''), sp = B.spalten();
      const lbl = (k, std) => ohneTrenn((sp.find((s) => s.k === k) || {}).label || std);
      let O = rows.map((r) => { const e = Math.abs(GS.num(r.einmalig)), l = Math.abs(GS.num(r.laufend)) * J, nu = Math.max(0, GS.num(r.nutzen)) * J, k = e + l, jn = (nu - l) / J; return { r, name: String(r.option || ''), e, l, k, nu, netto: nu - k, verh: k > 0 ? nu / k : null, amort: jn > 0 ? e / jn : null }; });
      const dec = B.f('dec', '') === '' ? GS.decFor([].concat(O.map((o) => o.e), O.map((o) => o.l), O.map((o) => o.nu))) : B.fn('dec', 1), f = (v) => GS.fmt(v, dec);
      if (B.fb('sortieren', false)) O = O.map((o, i) => [o, i]).sort((a, b) => (b[0].netto - a[0].netto) || (a[1] - b[1])).map((q) => q[0]);
      const emp = GS.D.hebeTreffer(B, B.f('empfehlung', ''), O.map((o) => o.name)), n = O.length, best = O.slice().sort((a, b) => b.netto - a.netto)[0], neg = O.filter((o) => o.netto < 0);
      B.legende([{ name: lbl('einmalig', B.t('Einmalige Kosten')), color: T.c.lineStrong, grp: 'einmalig' }, { name: B.t('{l} über {j} Jahre', { l: lbl('laufend', B.t('Laufende Kosten')), j: GS.fmt(J) }), color: T.c.compare, grp: 'laufend' }, { name: B.t('{l} über {j} Jahre', { l: lbl('nutzen', B.t('Nutzen')), j: GS.fmt(J) }), color: T.c.primary, grp: 'nutzen' }]);
      const box = B.box;
      const kern = B.t('„{a}“ bringt über {j} Jahre den höchsten Überschuss: {u}', { a: best.name, j: GS.fmt(J), u: GS.mitEinheit(GS.fmtS(best.netto, dec).replace('-', '−'), ein) })
        + (best.verh != null ? B.t(', {v} Euro Nutzen je Euro Kosten', { v: GS.fmt(best.verh, 2) }) : '') + (best.amort != null ? B.t(', bezahlt nach {a} Jahren', { a: GS.fmt(best.amort, 1) }) : '') + '.'
        + (neg.length ? ' ' + (neg.length === 1 ? B.t('„{a}“ rechnet sich nicht.', { a: neg[0].name }) : B.t('{n} Optionen rechnen sich nicht.', { n: neg.length })) : '');
      const kH = E.kernH(B, kern, box.w) + 22, kopfH = sm * 1.5 + 12, nameW = Math.min(box.w * 0.25, GS.max(O.map((o) => GS.textW(o.name, lab, 700, T))) + 44), cN = GS.textW('+000,0', txt, 700, T) + 40, cV = Math.max(150, GS.textW(B.t('Nutzen je Euro'), sm, 700, T) + 24);
      const valW = GS.max(O.map((o) => Math.max(GS.textW(f(o.k), sm, 700, T), GS.textW(f(o.nu), sm, 700, T)))) + 18, x0 = box.x + nameW + valW, x1 = box.x + box.w - cN - cV - valW - 16;
      const mK = GS.max(O.map((o) => o.k)) || 1, mN = GS.max(O.map((o) => o.nu)) || 1, sc = (x1 - x0) / (mK + mN), xz = x0 + mK * sc, y0 = box.y + kopfH, rh = Math.min(132, (box.h - kopfH - kH) / n), bh = Math.min(44, rh * 0.42);
      const s1 = plan === 'std' ? 1 : 0, s2 = plan === 'std' ? 2 : 0, s3 = plan === 'std' ? 3 : 0;
      if (plan === 'std') { B.schritt(1, B.t('Kosten über {j} Jahre', { j: GS.fmt(J) })); B.schritt(2, B.t('Nutzen über {j} Jahre', { j: GS.fmt(J) })); B.schritt(3, B.t('Überschuss und Verhältnis')); }
      E.kopf(B, 'k:k', x0, box.y, xz - x0 - 14, B.t('Kosten'), { st: 0, dim: false }, { align: 'right', maxLines: 1 });
      E.kopf(B, 'k:n', xz + 14, box.y, x1 - xz - 14, B.t('Nutzen'), { st: 0, dim: false }, { maxLines: 1 });
      E.kopf(B, 'k:u', box.x + box.w - cN - cV, box.y, cN - 10, B.t('Überschuss'), { st: 0, dim: false }, { align: 'right', maxLines: 1 });
      E.kopf(B, 'k:v', box.x + box.w - cV, box.y, cV, B.t('Nutzen je Euro'), { st: 0, dim: false }, { align: 'right', maxLines: 1 });
      O.forEach((o, i) => {
        const y = y0 + i * rh, cy = y + rh / 2, zs = plan === 'zeile' ? i + 1 : null, st = (s) => (zs != null ? zs : s), hl = emp && emp === o.name; if (plan === 'zeile') B.schritt(i + 1, o.name);
        const tip = GS.tip(o.name, [lbl('einmalig', B.t('Einmalige Kosten')) + ': ' + fz(o.e, dec, ein), B.t('{l} über {j} Jahre: {v}', { l: lbl('laufend', B.t('Laufende Kosten')), j: GS.fmt(J), v: fz(o.l, dec, ein) }), B.t('{l} über {j} Jahre: {v}', { l: lbl('nutzen', B.t('Nutzen')), j: GS.fmt(J), v: fz(o.nu, dec, ein) }), B.t('Überschuss: {v}', { v: GS.mitEinheit(GS.fmtS(o.netto, dec), ein) }), o.amort != null ? B.t('Bezahlt nach {a} Jahren', { a: GS.fmt(o.amort, 1) }) : B.t('Bezahlt sich nicht')]);
        const base = { ord: i, grp: 'o' + i, kat: o.name, tip };
        if (hl) { B.rect({ id: 'o:' + i + ':f', x: box.x, y: y + 4, w: box.w, h: rh - 8, fill: 'panel2', stroke: 'primary', sw: 2, rx: 4, st: 0, ord: -1, dim: false }); }
        else if (i && !(emp && O[i - 1].name === emp)) B.line({ id: 'o:' + i + ':l', x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
        const spaet = o.amort != null && o.amort > J, sub = o.amort == null ? B.t('bezahlt sich nicht') : spaet ? B.t('bezahlt erst nach {a} Jahren', { a: GS.fmt(o.amort, 1) }) : B.t('bezahlt nach {a} Jahren', { a: GS.fmt(o.amort, 1) }), tn = B.text(Object.assign({}, base, { id: 'o:' + i + ':t', x: box.x + 20, y: cy - sm * 0.7, vAnchor: 'middle', w: nameW - 36, text: o.name, size: lab, weight: 700, color: 'text', maxLines: 2, st: st(0), bind: D.cellBind(o.r, B, 'option') }));
        B.text(Object.assign({}, base, { id: 'o:' + i + ':s', x: box.x + 20, y: tn.y + tn.h + 2, w: nameW - 36, text: sub, size: sm, color: o.amort != null && !spaet ? 'muted' : 'negText', maxLines: 1, st: st(s3) }));
        const wl = o.l * sc, we = o.e * sc, wn = o.nu * sc;
        if (wl > 0.5) B.rect(Object.assign({}, base, { id: 'l:' + i, x: xz - wl, y: cy - bh / 2, w: wl, h: bh, fill: 'compare', st: st(s1), ef: 'wachsen', ori: 'rechts', ankerX: xz, grp: 'laufend', bind: D.cellBind(o.r, B, 'laufend') }));
        if (we > 0.5) B.rect(Object.assign({}, base, { id: 'e:' + i, x: xz - wl - we, y: cy - bh / 2, w: we, h: bh, fill: 'lineStrong', st: st(s1), ef: 'wachsen', ori: 'rechts', ankerX: xz - wl, dl: 0.25, grp: 'einmalig', bind: D.cellBind(o.r, B, 'einmalig') }));
        B.text(Object.assign({}, base, { id: 'k:' + i, x: xz - wl - we - 10, y: cy, anchor: 'end', vAnchor: 'middle', text: '−' + f(o.k), size: sm, weight: 700, color: 'text', st: st(s1), dl: 0.5 }));
        if (wn > 0.5) B.rect(Object.assign({}, base, { id: 'n:' + i, x: xz, y: cy - bh / 2, w: wn, h: bh, fill: 'primary', st: st(s2), ef: 'wachsen', ori: 'links', ankerX: xz, grp: 'nutzen', bind: D.cellBind(o.r, B, 'nutzen') }));
        B.text(Object.assign({}, base, { id: 'n:' + i + ':t', x: xz + wn + 10, y: cy, vAnchor: 'middle', text: '+' + f(o.nu), size: sm, weight: 700, color: 'text', st: st(s2), dl: 0.4 }));
        B.text(Object.assign({}, base, { id: 'u:' + i, x: box.x + box.w - cV - 10, y: cy, anchor: 'end', vAnchor: 'middle', text: GS.fmtS(o.netto, dec), size: txt, weight: 700, color: o.netto < 0 ? 'negText' : o === best ? 'posText' : 'text', st: st(s3), ef: 'zaehlen', zahl: { wert: o.netto, dec, vorzeichen: true }, dl: 0.1 * i }));
        B.text(Object.assign({}, base, { id: 'v:' + i, x: box.x + box.w - 14, y: cy, anchor: 'end', vAnchor: 'middle', text: o.verh == null ? B.t('ohne Kosten') : GS.fmt(o.verh, 2), size: lab, color: o.verh != null && o.verh < 1 ? 'negText' : 'text', st: st(s3), dl: 0.1 * i + 0.1 }));
      });
      B.line({ id: 'null', x1: xz, y1: y0, x2: xz, y2: y0 + n * rh, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      B.line({ id: 'kopf:l', x1: box.x, y1: y0 - 4, x2: box.x + box.w, y2: y0 - 4, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: plan === 'std' ? 3 : plan === 'zeile' ? n : 0, ord: n + 2, dim: false }, { unten: true });
    }
  });

  /* ================================================================ 229 Optionen über Szenarien */
  GS.modul({
    key: 'robustheit', gruppe: 'entscheidung', name: 'Optionen über Szenarien (Robustheit)', symbol: 'resilienz',
    kurz: 'Ergebnis jeder Option in jedem Szenario mit Abstand zum jeweils Besten; daraus berechnet: Erwartungswert, schlechtester Fall und größtes Bedauern (Minimax-Regret), jeweils mit der besten Option. Zeigt, welche Option auch dann trägt, wenn es anders kommt als gedacht.',
    daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [
      { k: 'wahrscheinlichkeiten', typ: 'strs', label: 'Wahrscheinlichkeit je Szenario in % (; getrennt)', std: '', hilfe: 'In der Reihenfolge der Spalten; leer = alle gleich wahrscheinlich' }, F.einheit, F.dec,
      { k: 'niedrig', typ: 'bool', label: 'Niedrige Werte sind besser', std: false, hilfe: 'einschalten, wenn die Zellen Kosten oder Schäden enthalten' }],
    plaene: [['szenario', 'Szenario für Szenario, dann die Auswertung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der stufenweise Ausbau trägt in jedem Szenario, das große Werk nur bei guter Nachfrage', untertitel: 'Kapitalwert je Option und Nachfrageszenario in Mio. Euro, mit Abstand zum jeweils Besten', quelle: 'Szenariorechnung Kapazitätsausbau, Beispieldaten', kennzeichnung: 'annahme',
      felder: { wahrscheinlichkeiten: '25;50;25', einheit: 'Mio. Euro', dec: 1 },
      daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }, { k: 's1', label: 'Schwache Nachfrage', typ: 'zahl' }, { k: 's2', label: 'Erwartete Nachfrage', typ: 'zahl' }, { k: 's3', label: 'Starke Nachfrage', typ: 'zahl' }],
        zeilen: [['Großes Werk sofort', -4, 7, 15], ['Stufenweiser Ausbau', 2, 5.5, 10], ['Kleine Erweiterung', 1.5, 3, 4]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), SZ = B.reihen(); if (!rows.length || !SZ.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), plan = B.plan === 'szenario', k = SZ.length, n = rows.length, ein = B.f('einheit', ''), nied = B.fb('niedrig', false), vz = nied ? -1 : 1;
      let P = GS.nums(B.f('wahrscheinlichkeiten', '')); const mitP = P.length === k && GS.sum(P) > 0; if (!mitP) { if (B.f('wahrscheinlichkeiten', '')) B.warnung('Wahrscheinlichkeiten passen nicht zu den Szenarien; alle gleich gewichtet.'); P = SZ.map(() => 1); }
      const ps = GS.sum(P), W = P.map((p) => p / ps), V = rows.map((r) => SZ.map((s) => GS.zahlLesen(r[s.k]))), dec = B.f('dec', '') === '' ? GS.decFor([].concat(...V)) : B.fn('dec', 1), f = (v) => (v == null ? '–' : GS.fmt(v, dec)), fz0 = (v) => (v == null ? '–' : fz(v, dec, ein));
      /* Die drei Regeln vergleichen ganze Zeilen: Eine Option ohne Wert in einem Szenario bleibt sichtbar, bekommt aber keine Auswertung und gewinnt keine Regel */
      B.luecke(GS.sum(V.map((v) => v.filter((x) => x == null).length))); if (!V.some((v) => !v.includes(null))) return B.warnung('Keine Option hat in allen Szenarien einen Wert.');
      const bestJ = SZ.map((s, j) => Math.max(...V.filter((v) => v[j] != null).map((v) => vz * v[j])) * vz), O = rows.map((r, i) => { const reg = V[i].map((v, j) => (v == null ? null : Math.abs(bestJ[j] - v))), voll = !V[i].includes(null); if (!voll) return { r, i, name: String(r.option || ''), v: V[i], reg, ew: null, worst: null, mreg: null }; return { r, i, name: String(r.option || ''), v: V[i], reg, ew: GS.sum(V[i].map((v, j) => v * W[j])), worst: Math.min(...V[i].map((v) => vz * v)) * vz, mreg: Math.max(...reg) }; });
      const arg = (fn) => O.filter((o) => o.ew != null).sort((a, b) => fn(b) - fn(a))[0], bE = arg((o) => vz * o.ew), bW = arg((o) => vz * o.worst), bR = arg((o) => -o.mreg), rob = bW === bR ? bW : bR, einig = bE === bW && bW === bR;
      const kw = { a: rob.name, e: f(rob.ew), w: f(rob.worst), r: f(rob.mreg) }, kwE = { b: bE.name, e: f(bE.ew), w: f(bE.worst) }, kwW = { c: bW.name, w: f(bW.worst) };
      const kern = einig ? B.t('„{a}“ führt nach allen drei Regeln: höchster Erwartungswert ({e}), bester schlechtester Fall ({w}) und geringstes Bedauern ({r}).', kw)
        : [bW === rob ? B.t('„{a}“ ist die robuste Wahl: bester schlechtester Fall ({w}) und geringstes Bedauern ({r}).', kw) : B.t('„{a}“ ist die robuste Wahl: geringstes Bedauern ({r}).', kw),
          bE !== rob ? (nied ? B.t('Den niedrigsten Erwartungswert hat „{b}“ ({e}), im schlechtesten Fall aber {w}.', kwE) : B.t('Den höchsten Erwartungswert hat „{b}“ ({e}), im schlechtesten Fall aber {w}.', kwE)) : '',
          bW !== rob ? B.t('Im schlechtesten Fall liegt „{c}“ vorn ({w}).', kwW) : ''].filter(Boolean).join(' ');
      const kH = E.kernH(B, kern, box.w) + 22, nameW = Math.min(box.w * 0.23, GS.max(O.map((o) => GS.textW(o.name, lab, 700, T))) + 44), aW = Math.min(196, box.w * 0.115), sep = 40, cw = (box.w - nameW - 3 * aW - sep) / k, gap = 10;
      const KA = [[B.t('Erwartungswert'), mitP ? B.t('gewichtet') : B.t('Mittelwert'), (o) => o.ew, bE], [B.t('Schlechtester Fall'), nied ? B.t('höchster Wert') : B.t('niedrigster Wert'), (o) => o.worst, bW], [B.t('Größtes Bedauern'), B.t('größter Abstand'), (o) => o.mreg, bR]];
      const kopfH = Math.max(...SZ.map((s) => B.mass(s.label || s.k, lab, 700, cw - 24).h), ...KA.map((a) => B.mass(a[0], lab, 700, aW - 16).h)) + sm * 1.5 + 22, y0 = box.y + kopfH, rh = Math.min(150, (box.h - kopfH - kH) / n), yU = y0 - 20 - sm * 1.3;
      const stS = (j) => (plan ? j + 1 : 0), stA = plan ? k + 1 : 0, xA = box.x + nameW + k * cw + sep;
      if (plan) { B.schritt(0, B.t('Optionen')); SZ.forEach((s, j) => B.schritt(j + 1, ohneTrenn(s.label || s.k))); B.schritt(stA, B.t('Auswertung nach drei Regeln')); }
      SZ.forEach((s, j) => {
        const x = box.x + nameW + j * cw, b = { st: stS(j), ord: 0, grp: s.k, kat: ohneTrenn(s.label || s.k) };
        B.text(Object.assign({}, b, { id: 'k:' + j, x: x + 12, y: box.y, w: cw - 24, h: yU - 2 - box.y, text: s.label || s.k, size: lab, weight: 700, color: 'title', align: 'center', va: 'bottom', maxLines: 3 }));
        B.text(Object.assign({}, b, { id: 'k:' + j + ':p', x: x + 12, y: yU, w: cw - 24, text: B.t('Wahrscheinlichkeit {p}', { p: E.pc(W[j] * 100, 0) }), size: sm, color: 'muted', align: 'center', maxLines: 1 }));
      });
      KA.forEach((a, q) => {
        const x = xA + q * aW, b = { st: stA, ord: q, dim: false };
        B.text(Object.assign({}, b, { id: 'ka:' + q, x: x + 8, y: box.y, w: aW - 16, h: yU - 2 - box.y, text: a[0], size: lab, weight: 700, color: 'title', align: 'center', va: 'bottom', maxLines: 3 }));
        B.text(Object.assign({}, b, { id: 'ka:' + q + ':s', x: x + 4, y: yU, w: aW - 8, text: a[1], size: sm, color: 'muted', align: 'center', maxLines: 1 }));
      });
      B.line({ id: 'kopf:l', x1: box.x, y1: y0 - 6, x2: box.x + box.w, y2: y0 - 6, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      O.forEach((o, i) => {
        const y = y0 + i * rh, cy = y + rh / 2, istRob = o === rob, ch = rh - 2 * gap;
        const tipO = GS.tip(o.name, SZ.map((s, j) => ohneTrenn(s.label || s.k) + ': ' + fz0(o.v[j])).concat([B.t('Erwartungswert: {v}', { v: fz0(o.ew) }), B.t('Schlechtester Fall: {v}', { v: fz0(o.worst) }), B.t('Größtes Bedauern: {v}', { v: fz0(o.mreg) })]));
        if (istRob) { B.rect({ id: 'o:' + i + ':f', x: box.x, y: y + 3, w: box.w, h: rh - 6, fill: 'panel2', stroke: 'primary', sw: 2, rx: 4, st: stA, ord: -1, dim: false, ef: 'einblenden' }); }
        if (i) B.line({ id: 'o:' + i + ':l', x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'tabelle' });
        B.text({ id: 'o:' + i + ':t', x: box.x + 20, y: y + 4, w: nameW - 36, h: rh - 8, text: o.name, size: lab, weight: 700, color: 'text', va: 'middle', maxLines: 2, st: 0, ord: i, kat: o.name, tip: tipO, bind: D.cellBind(o.r, B, 'option') });
        SZ.forEach((s, j) => {
          const x = box.x + nameW + j * cw; if (o.v[j] == null) { B.text({ id: 'c:' + i + ':' + j + ':t', x: x + gap, y: cy, vAnchor: 'middle', w: cw - 2 * gap, text: '–', size: txt, color: 'muted', align: 'center', st: stS(j), ord: i + 1, grp: s.k, kat: o.name, bind: D.cellBind(o.r, B, s.k) }); return; }
          const top = Math.abs(o.v[j] - bestJ[j]) < 1e-9, b = { st: stS(j), ord: i + 1, dl: 0.08 * i, grp: s.k, kat: o.name, tip: GS.tip(o.name + ', ' + ohneTrenn(s.label || s.k), [fz(o.v[j], dec, ein), top ? B.t('Bestwert im Szenario') : B.t('{v} hinter dem Besten', { v: fz(o.reg[j], dec, ein) })]) };
          B.rect(Object.assign({}, b, { id: 'c:' + i + ':' + j, x: x + gap / 2, y: y + gap, w: cw - gap, h: ch, rx: 5, fill: top ? GS.mix(T.c.primary, T.c.bg, 0.82) : 'panel3', stroke: top ? 'primary' : null, sw: top ? 2.5 : 0, ef: 'einblenden', bind: D.cellBind(o.r, B, s.k) }));
          B.text(Object.assign({}, b, { id: 'c:' + i + ':' + j + ':t', x: x + gap, y: cy - sm * 0.75, vAnchor: 'middle', w: cw - 2 * gap, text: f(o.v[j]), size: txt, weight: 700, color: !nied && o.v[j] < 0 ? 'negText' : 'text', align: 'center', maxLines: 1, dl: b.dl + 0.1 }));
          B.text(Object.assign({}, b, { id: 'c:' + i + ':' + j + ':r', x: x + gap, y: cy + txt * 0.42, w: cw - 2 * gap, text: top ? B.t('Bestwert') : B.t('{v} dahinter', { v: f(o.reg[j]) }), size: sm, weight: top ? 700 : 400, color: top ? 'text' : 'muted', align: 'center', maxLines: 1, dl: b.dl + 0.15 }));
        });
        KA.forEach((a, q) => {
          const x = xA + q * aW, sieg = a[3] === o, v = a[2](o), b = { st: stA, ord: i + 1 + q * 0.2, dl: 0.1 * i + 0.15 * q, kat: o.name, dim: false, tip: GS.tip(o.name, [a[0] + ': ' + fz0(v), sieg ? B.t('beste Option nach dieser Regel') : null]) };
          const pw = Math.min(aW - 14, GS.textW(f(v), txt, 700, T) + 44), ph = Math.round(txt * 1.7);
          if (sieg) B.rect(Object.assign({}, b, { id: 'a:' + i + ':' + q + ':f', x: x + aW / 2 - pw / 2, y: cy - ph / 2, w: pw, h: ph, rx: ph / 2, fill: 'primary', ef: 'wachsen', ori: 'mitte', wvon: 0.6 }));
          B.text(Object.assign({}, b, { id: 'a:' + i + ':' + q, x: x + 4, y: cy - ph / 2, w: aW - 8, h: ph, text: f(v), size: txt, weight: 700, color: sieg ? T.c.onPrimary : (v != null && q < 2 && !nied && v < 0 ? 'negText' : 'text'), align: 'center', va: 'middle', maxLines: 1, dl: b.dl + 0.1 }));
        });
      });
      B.line({ id: 'sep', x1: xA - sep / 2, y1: box.y, x2: xA - sep / 2, y2: y0 + n * rh, stroke: 'lineStrong', sw: 2, st: stA, dim: false, role: 'tabelle', ef: 'aufdecken', ori: 'oben' });
      E.kern(B, 'kern', box.x, box.y + box.h, box.w, kern, { st: stA, ord: n + 3, dim: false }, { unten: true });
    }
  });
})();
