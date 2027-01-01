/* vizfoo · Module: Anteile, Verläufe und Befragungen in besonderen Formen (13)
   Ruhige Darstellungen mit wenig Tinte: Sparklines, Waffel, Piktogramme, annotierte Verläufe, Streifen, Rangverlauf u. a. */
'use strict';

(() => {
  const S = GS.S;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  const dec = (B, vals) => (B.f('dec', '') === '' || B.f('dec', '') == null ? GS.decFor(vals) : B.fn('dec', 0));

  /* ================================================================ 87 Tabelle mit Sparklines */
  GS.modul({
    key: 'sparktabelle', gruppe: 'zahlen', name: 'Tabelle mit Verlaufslinien (Sparklines)', symbol: 'kennzahl',
    kurz: 'Je Zeile ein kleiner Verlauf ohne Achsen, dazu aktueller Wert, Veränderung und Spanne: viel Information auf wenig Fläche.',
    daten: { spalten: [{ k: 'name', label: 'Kennzahl', typ: 'text' }, { k: 'einheit', label: 'Einheit', typ: 'text' }, { k: 'gut', label: 'Gut ist', typ: 'auswahl', opt: [['hoch', 'hoch'], ['niedrig', 'niedrig']] }], frei: 'zahl', min: 2 },
    felder: [F.dec, { k: 'verlaufTitel', typ: 'text', label: 'Überschrift Verlauf', std: 'Verlauf' }, { k: 'vergleichText', typ: 'text', label: 'Überschrift Veränderung', std: 'Veränderung' }],
    plaene: [['zeile', 'Zeile für Zeile'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier von sechs Kennzahlen entwickeln sich seit Jahresbeginn in die richtige Richtung', untertitel: 'Monatswerte Januar bis September 2026', quelle: 'Kennzahlensystem Informationssicherheit, Beispieldaten', felder: { verlaufTitel: 'Januar bis September' },
      daten: { spalten: [{ k: 'name', label: 'Kennzahl', typ: 'text' }, { k: 'einheit', label: 'Einheit', typ: 'text' }, { k: 'gut', label: 'Gut ist', typ: 'auswahl' }].concat(['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep'].map((m, i) => ({ k: 'm' + i, label: m, typ: 'zahl' }))),
        zeilen: [['Zeit bis zur Erkennung', 'min', 'niedrig', 52, 47, 44, 39, 33, 30, 24, 21, 18], ['Patchquote kritisch', '%', 'hoch', 81, 84, 83, 88, 91, 93, 94, 95, 96], ['Phishing-Klickrate', '%', 'niedrig', 6.2, 5.8, 6.4, 5.1, 4.6, 4.2, 3.9, 3.4, 3.1], ['Offene Prüfungsfeststellungen', '', 'niedrig', 9, 9, 8, 8, 10, 11, 11, 12, 12], ['Konten mit Passkey', '%', 'hoch', 12, 18, 25, 33, 41, 52, 60, 71, 79], ['Fehlalarme je Tag', '', 'niedrig', 140, 132, 151, 149, 160, 158, 171, 166, 174]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), R = B.reihen(); if (!rows.length || R.length < 2) return B.warnung('Mindestens zwei Zahlenspalten nötig.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), kopfH = lab * 1.9;
      const nameW = Math.min(box.w * 0.3, GS.max(rows.map((r) => GS.textW(String(r.name), txt, 400, T))) + 30), spW = box.w * 0.32, aktW = 190, chW = 240;
      const xS = box.x + nameW, xA = xS + spW + 40, xC = xA + aktW, xR = xC + chW, rh = Math.min(96, (box.h - kopfH) / rows.length);
      [[B.t('Kennzahl'), box.x], [B.f('verlaufTitel', B.t('Verlauf')), xS], [B.t('Aktuell'), xA], [B.f('vergleichText', B.t('Veränderung')), xC], [B.t('Spanne'), xR]].forEach((h, i) => B.text({ id: 'h:' + i, x: h[1], y: box.y, w: i === 3 ? chW - 10 : undefined, text: h[0], size: sm, weight: 700, color: 'muted', maxLines: 1, st: 0, dim: false }));
      B.line({ id: 'h:l', x1: box.x, y1: box.y + kopfH - 8, x2: box.x + box.w, y2: box.y + kopfH - 8, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      B.luecke(GS.sum(rows.map((r) => R.filter((s) => GS.zahlLesen(r[s.k]) == null).length)));
      rows.forEach((r, i) => {
        /* fehlende Werte auslassen; ohne letzten Wert gibt es weder „Aktuell“ noch „Veränderung“ */
        const vals = R.map((s) => GS.zahlLesen(r[s.k])), da = vals.filter((v) => v != null), akt = vals[vals.length - 1], ein = r.einheit || '', d = dec(B, vals), n = vals.length, y = box.y + kopfH + i * rh, cy = y + rh / 2;
        const st = B.plan === 'zeile' ? i + 1 : 0, name = String(r.name); if (B.plan === 'zeile') B.schritt(i + 1, name);
        const lo = GS.min(da), hi = GS.max(da), ys = GS.lin(lo, hi === lo ? lo + 1 : hi, y + rh * 0.78, y + rh * 0.22), xs = (j) => xS + j * spW / (n - 1);
        const ch = akt - da[0], gut = r.gut === 'niedrig' ? ch <= 0 : ch >= 0, fz = (v) => (v == null ? '–' : GS.mitEinheit(GS.fmt(v, d), ein));
        const base = { st, ord: i, kat: name, tip: GS.tip(name, R.map((s, j) => s.label + ': ' + fz(vals[j]))) };
        B.text(Object.assign({}, base, { id: 'n:' + i, x: box.x, y: cy, vAnchor: 'middle', w: nameW - 24, text: name, size: txt, maxLines: 2, bind: GS.D.cellBind(r, B, 'name') }));
        if (da.length > 1) B.poly(Object.assign({}, base, { id: 's:' + i, pts: vals.map((v, j) => (v == null ? null : [xs(j), ys(v)])).filter(Boolean), stroke: 'text', sw: 2.5, ef: 'zeichnen', cap: 'round' }));
        const jmin = vals.indexOf(lo), jmax = vals.indexOf(hi);
        if (da.length) [jmin, jmax].forEach((j, q) => { if (j !== n - 1) B.circle(Object.assign({}, base, { id: 's:' + i + (q ? ':max' : ':min'), cx: xs(j), cy: ys(vals[j]), r: 5, fill: 'bg', stroke: 'lineStrong', sw: 2, dl: 0.6, ef: 'wachsen', wvon: 0 })); });
        if (akt != null) B.circle(Object.assign({}, base, { id: 's:' + i + ':e', cx: xs(n - 1), cy: ys(vals[n - 1]), r: 7, fill: 'primary', dl: 0.8, ef: 'wachsen', wvon: 0 }));
        B.text(Object.assign({}, base, { id: 'a:' + i, x: xA, y: cy, vAnchor: 'middle', w: aktW - 20, text: fz(akt), size: txt, weight: 700, maxLines: 1, ef: akt == null ? 'einblenden' : 'zaehlen', zahl: akt == null ? undefined : GS.D.zahl(akt, d, ein), dl: 0.4, bind: GS.D.cellBind(r, B, R[n - 1].k) }));
        B.text(Object.assign({}, base, { id: 'c:' + i, x: xC, y: cy, vAnchor: 'middle', w: chW - 20, text: akt == null ? '–' : (ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : '■ ') + GS.mitEinheit(GS.fmtS(ch, d), ein === '%' ? B.t('Pkt.') : ein), size: lab, weight: 700, color: akt == null || ch === 0 ? 'muted' : gut ? 'posText' : 'negText', maxLines: 1, dl: 0.5 }));
        B.text(Object.assign({}, base, { id: 'r:' + i, x: xR, y: cy, vAnchor: 'middle', w: box.x + box.w - xR, text: da.length ? B.t('{a} bis {b}', { a: GS.fmt(lo, d), b: GS.fmt(hi, d) }) : '–', size: sm, color: 'muted', maxLines: 1, dl: 0.5 }));
        B.line({ id: 'l:' + i, x1: box.x, y1: y + rh, x2: box.x + box.w, y2: y + rh, stroke: 'line', sw: 1, st: 0, dim: false, role: 'tabelle' });
      });
    }
  });

  /* ================================================================ 88 Waffel */
  GS.modul({
    key: 'waffel', gruppe: 'anteile', name: 'Anteile in hundert Feldern (Waffel)', symbol: 'kennzahl',
    kurz: 'Anteile als gefüllte Felder eines Zehn-mal-zehn-Rasters; mehrere Raster nebeneinander machen Anteile unmittelbar vergleichbar.',
    felder: [{ k: 'anteile', typ: 'liste', label: 'Anteile', sub: [{ k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'wert', typ: 'zahl', label: 'Anteil in %' }, { k: 'erlaeuterung', typ: 'text', label: 'Erläuterung' }] }, { k: 'basis', typ: 'text', label: 'Bezugsgröße', std: 'von 100' }],
    plaene: [['einzeln', 'Raster für Raster'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Nur jeder fünfte KI-Agent hat heute einen benannten Eigentümer', untertitel: 'Anteil der erfassten KI-Agenten mit dem jeweiligen Merkmal, Oktober 2026', quelle: 'KI-Inventar, Beispieldaten', felder: { basis: 'von 100 Agenten',
        anteile: [{ text: 'mit Eigentümer', wert: 21, erlaeuterung: 'verantwortliche Person benannt' }, { text: 'mit eigener Identität', wert: 38, erlaeuterung: 'kein geteiltes Dienstkonto' }, { text: 'mit Protokollierung', wert: 64, erlaeuterung: 'Aktionen nachvollziehbar' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, an = B.liste('anteile'); if (!an.length) return B.warnung('Keine Anteile.');
      const n = an.length, lab = B.fs('label'), sm = B.fs('klein'), big = B.fs(64), gapX = 80;
      const textH = big * 1.25 + lab * 1.3 + sm * 2.7 + 20, cs = Math.min((box.w - gapX * (n - 1)) / n, box.h - textH) / 10, gap = Math.max(3, cs * 0.12), s = cs - gap;
      const gw = 10 * cs - gap, tot = n * gw + (n - 1) * gapX, x0 = box.x + (box.w - tot) / 2, y0 = box.y + (box.h - (10 * cs + textH)) / 2;
      an.forEach((a, i) => {
        const v = GS.clamp(Math.round(GS.num(a.wert)), 0, 100), gx = x0 + i * (gw + gapX), st = B.plan === 'einzeln' ? i : 0; if (B.plan === 'einzeln') B.schritt(i, a.text);
        const base = { st, grp: 'a' + i, tip: GS.tip(a.text, [GS.fmt(GS.num(a.wert)) + ' ' + B.f('basis', B.t('von 100')), a.erlaeuterung]) };
        GS.range(100).forEach((q) => {
          const r = 9 - Math.floor(q / 10), c = q % 10, voll = q < v;
          B.rect(Object.assign({}, base, { id: 'w:' + i + ':' + q, x: gx + c * cs, y: y0 + r * cs, w: s, h: s, rx: Math.min(3, s * 0.15), fill: voll ? 'primary' : 'panel2', ord: voll ? q : 100, ef: voll ? 'wachsen' : 'einblenden', ori: 'mitte', wvon: 0.2 }));
        });
        const ty = y0 + 10 * cs + 14;
        const zt = B.text(Object.assign({}, base, { id: 'w:' + i + ':v', x: gx, y: ty, text: GS.fmt(GS.num(a.wert)) + GS.einheitSuffix('%'), size: big, weight: 700, color: 'primary', ord: 101, ef: 'zaehlen', zahl: { wert: GS.num(a.wert), dec: GS.decFor([GS.num(a.wert)]), suffix: GS.einheitSuffix('%') }, bind: 'felder.anteile.' + i + '.wert' }));
        const t = B.text(Object.assign({}, base, { id: 'w:' + i + ':t', x: gx, y: zt.y + zt.h, w: gw, text: a.text || '', size: lab, weight: 700, maxLines: 1, ord: 101, bind: 'felder.anteile.' + i + '.text' }));
        if (a.erlaeuterung) B.text(Object.assign({}, base, { id: 'w:' + i + ':e', x: gx, y: t.y + t.h + 2, w: gw, text: a.erlaeuterung, size: sm, color: 'muted', maxLines: 2, ord: 101, bind: 'felder.anteile.' + i + '.erlaeuterung' }));
      });
    }
  });

  /* ================================================================ 89 Piktogramme (Isotype) */
  GS.modul({
    key: 'isotype', gruppe: 'anteile', name: 'Mengen als Piktogramme (Isotype)', symbol: 'gruppe',
    kurz: 'Mengen als Reihen gleicher Symbole: ein Symbol steht für eine feste Menge, der Rest bis zur Gesamtzahl bleibt grau.',
    felder: [{ k: 'zeilen', typ: 'liste', label: 'Reihen', sub: [{ k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'wert', typ: 'zahl', label: 'Menge' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] }, { k: 'jeSymbol', typ: 'zahl', label: 'Menge je Symbol', std: 1 }, { k: 'gesamt', typ: 'zahl', label: 'Gesamtzahl (graue Symbole)', std: '' }, { k: 'symbol', typ: 'symbol', label: 'Standardsymbol', std: 'mensch' }, { k: 'einheit', typ: 'text', label: 'Einheit', std: '' }],
    plaene: [['zeile', 'Reihe für Reihe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Von 20 Beschäftigten erkennen 17 eine Phishing-Mail, drei klicken noch', untertitel: 'Ergebnis der Phishing-Simulation September 2026, je 20 Beschäftigte', quelle: 'Phishing-Simulation, Beispieldaten',
      felder: { jeSymbol: 1, gesamt: 20, zeilen: [{ text: 'melden die Mail', wert: 11 }, { text: 'ignorieren die Mail', wert: 6 }, { text: 'klicken auf den Link', wert: 2.4 }, { text: 'geben Daten ein', wert: 0.6 }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, zl = B.liste('zeilen'); if (!zl.length) return B.warnung('Keine Reihen.');
      const lab = B.fs('label'), txt = B.fs('text'), je = Math.max(1e-9, B.fn('jeSymbol', 1)), ges = B.f('gesamt', '') === '' ? null : B.fn('gesamt', 0), sym0 = B.f('symbol', 'mensch'), ein = B.f('einheit', '');
      const nMax = Math.ceil(Math.max(ges != null ? ges / je : 0, GS.max(zl.map((z) => GS.num(z.wert) / je)))), labW = Math.min(box.w * 0.28, GS.max(zl.map((z) => GS.textW(z.text || '', txt, 700, T))) + 40), valW = 170;
      const rh = Math.min(110, box.h / zl.length), s = Math.min(rh * 0.7, (box.w - labW - valW) / Math.max(1, nMax) * 0.92), step = (box.w - labW - valW) / Math.max(1, nMax);
      if (je !== 1 || ein) B.text({ id: 'leg', x: box.x + box.w, y: box.y - lab * 1.6, anchor: 'end', text: B.t('1 Symbol = {v}', { v: GS.mitEinheit(GS.fmt(je), ein) }), size: B.fs('klein'), color: 'muted', st: 0, dim: false });
      zl.forEach((z, i) => {
        const v = GS.num(z.wert), k = Math.ceil(v / je - 1e-9), cy = box.y + (box.h - zl.length * rh) / 2 + i * rh + rh / 2, st = B.plan === 'zeile' ? i + 1 : 0; if (B.plan === 'zeile') B.schritt(i + 1, z.text);
        const base = { st, grp: 'z' + i, tip: GS.tip(z.text, [GS.mitEinheit(GS.fmt(v), ein)]) };
        B.text(Object.assign({}, base, { id: 'z:' + i, x: box.x, y: cy, vAnchor: 'middle', w: labW - 24, text: z.text || '', size: txt, weight: 700, maxLines: 2, ord: 0, bind: 'felder.zeilen.' + i + '.text' }));
        const voll = Math.floor(v / je + 1e-9), rest = v / je - voll, gesamt = ges != null ? Math.max(Math.ceil(ges / je - 1e-9), Math.ceil(v / je - 1e-9)) : Math.ceil(v / je - 1e-9);
        GS.range(gesamt).forEach((q) => {
          const x = box.x + labW + q * step, farbig = q < voll, teil = q === voll && rest > 0.04;
          if (!farbig) B.icon(Object.assign({}, base, { id: 'z:' + i + ':' + q + ':g', x, y: cy - s / 2, s, ref: z.symbol || sym0, color: T.c.context, ord: voll, ef: 'einblenden' }));
          if (farbig || teil) {
            if (teil) B.clips['iso' + i] = { x, y: cy - s / 2 - 2, w: s * rest, h: s + 4 };
            B.icon(Object.assign({}, base, { id: 'z:' + i + ':' + q, x, y: cy - s / 2, s, ref: z.symbol || sym0, ord: q, ef: 'wachsen', ori: 'mitte', wvon: 0.5, clip: teil ? 'iso' + i : undefined }));
          }
        });
        B.text(Object.assign({}, base, { id: 'z:' + i + ':v', x: box.x + box.w - valW + 20, y: cy, vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(v), ein), size: txt, weight: 700, color: 'primary', ord: k + 1, ef: 'zaehlen', zahl: GS.D.zahl(v, GS.decFor([v]), ein), bind: 'felder.zeilen.' + i + '.wert' }));
      });
    }
  });

  /* ================================================================ 90 Verlauf mit Ereignissen */
  GS.modul({
    key: 'ereignisse', gruppe: 'zahlen', name: 'Verlauf mit Ereignissen und Phasen', symbol: 'frist',
    kurz: 'Eine Kennzahl über die Zeit, kommentiert: Ereignisse mit Text direkt am Verlauf, Phasen als ruhige Hintergrundbänder.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'ereignisse', typ: 'liste', label: 'Ereignisse', sub: [{ k: 'bei', typ: 'text', label: 'Zeitpunkt (wie in den Daten)' }, { k: 'text', typ: 'text', label: 'Ereignis' }] },
      { k: 'phasen', typ: 'liste', label: 'Phasen', sub: [{ k: 'von', typ: 'text', label: 'Von (Zeitpunkt)' }, { k: 'bis', typ: 'text', label: 'Bis (Zeitpunkt)' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }] }, F.einheit, F.dec, { k: 'null', typ: 'bool', label: 'Achse bei null beginnen', std: true }],
    plaene: [['std', 'Verlauf, dann Ereignis für Ereignis'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Ereignisse erklären fast den ganzen Anstieg der gemeldeten Phishing-Mails', untertitel: 'Von Beschäftigten gemeldete Phishing-Mails je Woche, Kalenderwoche 1 bis 39 2026', quelle: 'Meldeknopf im Mailprogramm, Beispieldaten',
      felder: { ereignisse: [{ bei: 'KW 9', text: 'Meldeknopf eingeführt' }, { bei: 'KW 17', text: 'Welle mit falschen Rechnungen' }, { bei: 'KW 30', text: 'Schulung aller Führungskräfte' }],
        phasen: [{ von: 'KW 15', bis: 'KW 21', text: 'Angriffswelle' }] },
      daten: { spalten: [{ k: 'x', label: 'Woche', typ: 'text' }, { k: 'wert', label: 'Meldungen', typ: 'zahl' }],
        zeilen: [12, 14, 11, 13, 15, 12, 14, 13, 31, 38, 42, 40, 44, 41, 56, 71, 96, 88, 79, 64, 58, 52, 50, 49, 53, 51, 50, 54, 52, 61, 74, 79, 81, 78, 80, 83, 79, 82, 84].map((v, i) => ['KW ' + (i + 1), v]) }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (rows.length < 2) return B.warnung('Mindestens zwei Zeitpunkte nötig.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), xs0 = rows.map((r) => String(r.x)), vals = rows.map((r) => GS.num(r.wert)), d = dec(B, vals), n = rows.length;
      const ev = B.liste('ereignisse').map((e, i) => ({ e, i, j: xs0.indexOf(String(e.bei)) })).filter((x) => { if (x.j < 0) B.warnung('Ereignis „{e}“: Zeitpunkt „{z}“ kommt in den Daten nicht vor.', { e: x.e.text || '', z: x.e.bei }); return x.j >= 0; });
      const ph = B.liste('phasen');
      let lo = GS.min(vals), hi = GS.max(vals); if (B.fb('null', true)) lo = Math.min(0, lo); [lo, hi] = GS.nice(lo, hi, 4);
      const box = B.box, ebenen = 3, annH = ev.length ? ebenen * (sm * 1.35 + 10) + 20 : 0, tickW = GS.max(GS.ticks(lo, hi, 4).map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24;
      const x0 = box.x + tickW, x1 = box.x + box.w - 160, top = box.y + annH + lab * 1.2, bot = box.y + box.h - lab * 1.9, ys = GS.lin(lo, hi, bot, top), xp = (i) => x0 + i * (x1 - x0) / (n - 1), stp = (x1 - x0) / (n - 1);
      ph.forEach((p, i) => { const a = xs0.indexOf(String(p.von)), b = xs0.indexOf(String(p.bis)); if (a < 0 || b < 0) return B.warnung('Phase „{p}“: Zeitpunkt fehlt in den Daten.', { p: p.text || '' });
        B.rect({ id: 'ph:' + i, x: xp(a) - stp / 2, y: top - lab * 1.3, w: xp(b) - xp(a) + stp, h: bot - top + lab * 1.3, fill: 'panel3', st: 0, dim: false, ord: -1, role: 'raster' });
        B.text({ id: 'ph:' + i + ':t', x: xp(a) - stp / 2 + 10, y: top - lab * 1.2, w: Math.max(80, xp(b) - xp(a) + stp - 20), text: p.text || '', size: sm, weight: 700, color: 'muted', maxLines: 1, st: 0, dim: false, bind: 'felder.phasen.' + i + '.text' }); });
      GS.wertAchse(B, ys, x0 - 10, GS.ticks(lo, hi, 4), { dec: GS.decFor(GS.ticks(lo, hi, 4)) });
      B.line({ id: 'basis', x1: x0 - 10, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((x1 - x0) / (GS.max(xs0.map((x) => GS.textW(x, lab, 400, T))) + 30)))));
      xs0.forEach((x, i) => { if (i % every === 0 || i === n - 1) B.text({ id: 'xl:' + i, x: xp(i), y: bot + 12, anchor: 'middle', text: x, size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      const pts = vals.map((v, i) => [xp(i), ys(v)]);
      B.poly({ id: 'fl', pts: pts.concat([[xp(n - 1), bot], [xp(0), bot]]), fill: T.c.panel2, stroke: null, st: 0, ord: 0, ef: 'aufdecken', ori: 'links', dim: false });
      B.poly({ id: 'l', pts, stroke: 'primary', sw: 4, st: 0, ord: 1, ef: 'zeichnen', cap: 'round', tip: GS.tip(B.spalten()[1] ? B.spalten()[1].label : B.t('Wert'), []) });
      B.circle({ id: 'end', cx: pts[n - 1][0], cy: pts[n - 1][1], r: 8, fill: 'primary', st: 0, ord: 2, dl: 1.2, ef: 'wachsen', wvon: 0 });
      B.text({ id: 'end:t', x: pts[n - 1][0] + 16, y: pts[n - 1][1] - lab * 0.65, text: GS.mitEinheit(GS.fmt(vals[n - 1], d), ein), size: lab, weight: 700, color: 'primary', st: 0, ord: 2, dl: 1.25 });
      rows.forEach((r, i) => B.circle({ id: 'hit:' + i, cx: pts[i][0], cy: pts[i][1], r: Math.max(8, stp / 2), hit: true, st: 0, tip: GS.tip(xs0[i], [GS.mitEinheit(GS.fmt(vals[i], d), ein)]), bind: GS.D.cellBind(r, B, 'wert') }));
      const belegt = []; ev.sort((a, b) => a.j - b.j);
      ev.forEach((x, k) => {
        const st = B.plan === 'std' ? k + 1 : 0; if (B.plan === 'std') B.schritt(k + 1, x.e.text);
        const px = pts[x.j][0], py = pts[x.j][1], tw = Math.min(GS.textW(x.e.text || '', sm, 700, T) + 6, (x1 - x0) * 0.4);
        let lv = 0; while (lv < ebenen - 1 && belegt.some((b) => b.lv === lv && !(px + 8 + tw < b.x0 || px > b.x1 + 16))) lv++;
        let tx = px + 8; if (tx + tw > box.x + box.w) tx = px - 8 - tw;
        belegt.push({ lv, x0: tx, x1: tx + tw });
        const ly = box.y + lv * (sm * 1.35 + 10), base = { st, ord: 0, grp: 'ev' + k, tip: GS.tip(x.e.text, [x.e.bei, GS.mitEinheit(GS.fmt(vals[x.j], d), ein)]) };
        B.line(Object.assign({}, base, { id: 'ev:' + k + ':l', x1: px, y1: ly + 2, x2: px, y2: py - 10, stroke: 'text', sw: 1.5, ef: 'aufdecken', ori: 'unten' }));
        B.circle(Object.assign({}, base, { id: 'ev:' + k + ':p', cx: px, cy: py, r: 8, fill: 'bg', stroke: 'text', sw: 3, ef: 'wachsen', wvon: 0 }));
        B.text(Object.assign({}, base, { id: 'ev:' + k, x: tx, y: ly, w: tw, text: x.e.text || '', size: sm, weight: 700, maxLines: 1, dl: 0.2, bind: 'felder.ereignisse.' + x.i + '.text' }));
      });
    }
  });

  /* ================================================================ 91 Anteilsband */
  GS.modul({
    key: 'anteil', gruppe: 'anteile', name: 'Anteile je Zeile auf 100 %', symbol: 'kennzahl',
    kurz: 'Zusammensetzung mehrerer Gruppen als gleich lange Bänder; Beschriftung direkt an den Segmenten statt Legende.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: 0 }, { k: 'hebe', typ: 'text', label: 'Kategorie hervorheben (Spaltenname)', std: '' }],
    plaene: [['zeile', 'Gruppe für Gruppe'], ['reihe', 'Kategorie für Kategorie'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Anteil der Cloud-Anwendungen hat sich seit 2022 mehr als verdoppelt', untertitel: 'Anwendungen nach Betriebsart, Anteil in %', quelle: 'Anwendungsverzeichnis, Beispieldaten', felder: { hebe: 'Cloud' },
      daten: { spalten: [{ k: 'gruppe', label: 'Jahr', typ: 'text' }, { k: 'rz', label: 'Eigenes Rechenzentrum', typ: 'zahl' }, { k: 'dl', label: 'Dienstleister', typ: 'zahl' }, { k: 'cloud', label: 'Cloud', typ: 'zahl' }],
        zeilen: [['2022', 58, 26, 16], ['2024', 46, 25, 29], ['2026', 34, 23, 43]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), R = GS.D.reihen(B); if (!rows.length || R.length < 2) return B.warnung('Mindestens zwei Kategorien nötig.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), d = B.fn('dec', 0), hebe = B.f('hebe', ''), hk = hebe ? (R.find((r) => r.label === hebe) || {}).k : null;
      if (hebe && !hk) B.warnung('Kategorie „{k}“ kommt in den Spalten nicht vor.', { k: hebe });
      const farbe = (j) => (hk ? (R[j].k === hk ? T.c.primary : GS.mix(T.c.compare, T.c.bg, 0.2 + 0.5 * (j / Math.max(1, R.length - 1)))) : R[j].color);
      const labW = Math.min(box.w * 0.22, GS.max(rows.map((r) => GS.textW(String(r.gruppe), txt, 700, T))) + 40), x0 = box.x + labW, x1 = box.x + box.w, kopf = lab * 2.6;
      const rh = Math.min(170, (box.h - kopf) / rows.length), bh = Math.min(rh * 0.58, 92), plan = B.plan;
      if (plan === 'zeile') rows.forEach((r, i) => B.schritt(i + 1, String(r.gruppe)));
      if (plan === 'reihe') R.forEach((s, j) => B.schritt(j + 1, s.label));
      const Mg = GS.D.mengen(B, rows, R.map((s) => s.k)); let rund = false;
      rows.forEach((r, i) => {
        const v = Mg.map((m) => m[i]), tot = GS.sum(v) || 1, y = box.y + kopf + i * rh + (rh - bh) / 2, gname = String(r.gruppe);
        B.text({ id: 'g:' + i, x: box.x, y: y + bh / 2, vAnchor: 'middle', w: labW - 24, text: gname, size: txt, weight: 700, maxLines: 1, st: plan === 'zeile' ? i + 1 : 0, ord: i, bind: GS.D.cellBind(r, B, 'gruppe') });
        if (GS.sum(v) > 0 && Math.abs(GS.sum(v.map((q) => +((q || 0) / tot * 100).toFixed(GS.clamp(d, 0, 10)))) - 100) > 1e-6) rund = true;
        let x = x0;
        R.forEach((s, j) => {
          const w = (x1 - x0) * v[j] / tot, p = v[j] / tot * 100, col = farbe(j), st = plan === 'zeile' ? i + 1 : plan === 'reihe' ? j + 1 : 0;
          const base = { st, ord: i + j * 0.1, grp: s.k, kat: gname, tip: GS.tip(gname + ': ' + s.label, [GS.fmt(p, d) + GS.einheitSuffix('%')]) };
          if (v[j] != null) B.rect(Object.assign({}, base, { id: 'b:' + i + ':' + s.k, x: x + 1, y, w: Math.max(0, w - 2), h: bh, fill: col, ef: 'wachsen', ori: 'links', bind: GS.D.cellBind(r, B, s.k) }));
          const pt = GS.fmt(p, d) + GS.einheitSuffix('%');
          if (v[j] != null && GS.textW(pt, lab, 700, T) < w - 14) B.text(Object.assign({}, base, { id: 'b:' + i + ':' + s.k + ':t', x, y, w, h: bh, text: pt, size: lab, weight: s.k === hk ? 700 : 400, color: GS.auf(col, T), align: 'center', va: 'middle', dl: 0.3 }));
          if (i === 0) B.text({ id: 'k:' + s.k, x: x + 2, y: box.y, w: Math.max(60, w - 4), text: s.label, size: sm, weight: s.k === hk ? 700 : 400, color: s.k === hk ? 'primary' : GS.textFarbe(col, T), maxLines: 2, st: plan === 'reihe' ? j + 1 : 0, grp: s.k, role: 'legende' });
          x += w;
        });
      });
      /* gerundete Anteile ergeben manchmal 99 oder 101 %: darauf hinweisen, wenn unter den Balken Platz ist */
      const ry = box.y + kopf + rows.length * rh - (rh - bh) / 2 + 8; if (rund && ry + sm * 1.25 <= box.y + box.h) B.text({ id: 'rund', x: x0, y: ry, w: x1 - x0, text: B.t('Die Anteile sind gerundet und ergeben deshalb nicht immer genau 100 %.'), size: sm, color: 'muted', maxLines: 1, st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 92 Große Zahl mit Einordnung */
  GS.modul({
    key: 'grosszahl', gruppe: 'zahlen', name: 'Große Zahl mit Einordnung', symbol: 'kennzahl',
    kurz: 'Eine einzige Zahl groß, ihre Aussage in einem Satz und daneben die Vergleichswerte, die sie einordnen.',
    felder: [{ k: 'zahl', typ: 'zahl', label: 'Zahl', std: 0 }, { k: 'einheit', typ: 'text', label: 'Einheit', std: '' }, { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '' }, { k: 'aussage', typ: 'area', label: 'Aussage', std: '' },
      { k: 'vergleichTitel', typ: 'text', label: 'Überschrift Einordnung', std: 'Zum Vergleich' }, { k: 'vergleiche', typ: 'liste', label: 'Vergleichswerte', sub: [{ k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'wert', typ: 'zahl', label: 'Wert' }] }, { k: 'zahlText', typ: 'text', label: 'Bezeichnung der Zahl im Vergleich', std: 'heute' }],
    plaene: [['std', 'Zahl, Aussage, Einordnung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein Angriff wird heute in 18 Minuten erkannt, fast dreimal so schnell wie vor einem Jahr', untertitel: 'Mittlere Zeit bis zur Erkennung, September 2026', quelle: 'SOC-Kennzahlen, Beispieldaten',
      felder: { zahl: 18, einheit: 'min', aussage: 'So lange dauert es im Mittel, bis das SOC einen echten Angriff erkennt. Ziel für 2027 sind 15 Minuten.', zahlText: 'September 2026', vergleiche: [{ text: 'September 2025', wert: 52 }, { text: 'Median der Branche', wert: 54 }, { text: 'Ziel 2027', wert: 15 }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, z = B.fn('zahl', 0), ein = B.f('einheit', ''), d = B.f('dec', '') === '' ? GS.decFor([z]) : B.fn('dec', 0), vg = B.liste('vergleiche');
      const lab = B.fs('label'), txt = B.fs('text'), sm = B.fs('klein'), lw = vg.length ? box.w * 0.52 : box.w, big = Math.min(B.fs(220), box.h * 0.42);
      const s1 = B.plan === 'std' ? 1 : 0, s2 = B.plan === 'std' ? 2 : 0; if (B.plan === 'std') { B.schritt(0, B.t('Zahl')); B.schritt(1, B.t('Aussage')); if (vg.length) B.schritt(2, B.f('vergleichTitel', B.t('Zum Vergleich'))); }
      /* Einheit klein neben der Zahl; im Englischen steht eine Währung davor (EUR 1.2m) */
      const et = GS.einheitTeile(ein), eS = B.fs(60), px = et.praefix ? GS.textW(et.praefix.trim(), eS, 700, T) + 16 : 0;
      if (et.praefix) B.text({ id: 'z:p', x: box.x, y: box.y + box.h * 0.08 + big * 0.55, text: et.praefix.trim(), size: eS, weight: 700, color: 'primary', st: 0, dl: 0.6 });
      const zt = B.text({ id: 'z', x: box.x + px, y: box.y + box.h * 0.08, text: GS.fmt(z, d), size: big, weight: 700, color: 'primary', st: 0, ef: 'zaehlen', zahl: { wert: z, dec: d }, bind: 'felder.zahl' });
      if (et.suffix.trim()) B.text({ id: 'z:e', x: box.x + px + GS.textW(GS.fmt(z, d), big, 700, T) + (et.praefix ? 8 : 20), y: zt.y + big * 0.55, text: et.suffix.trim(), size: eS, weight: 700, color: 'primary', st: 0, dl: 0.6 });
      const a = B.f('aussage', ''); if (a) B.text({ id: 'a', x: box.x, y: zt.y + zt.h + 20, w: lw - 60, h: box.y + box.h - (zt.y + zt.h + 20), text: a, size: B.fs(34), color: 'text', st: s1, dl: 0.1, bind: 'felder.aussage' });
      if (vg.length) {
        const vx = box.x + lw + 40, vw = box.x + box.w - vx, all = vg.map((v) => GS.num(v.wert)).concat([z]), mx = GS.max(all) || 1, items = [{ text: B.f('zahlText', B.t('heute')), wert: z, eigen: true }].concat(vg.map((v, i) => ({ text: v.text, wert: GS.num(v.wert), i })));
        B.line({ id: 'v:l', x1: vx - 40, y1: box.y + box.h * 0.1, x2: vx - 40, y2: box.y + box.h * 0.9, stroke: 'line', sw: 2, st: s2, dim: false });
        const kt = B.text({ id: 'v:t', x: vx, y: box.y + box.h * 0.1, w: vw, text: B.f('vergleichTitel', B.t('Zum Vergleich')), size: lab, weight: 700, color: 'muted', st: s2, bind: 'felder.vergleichTitel' });
        const rh = Math.min(110, (box.y + box.h * 0.9 - kt.y - kt.h - 20) / items.length);
        items.forEach((it, k) => {
          const y = kt.y + kt.h + 24 + k * rh, w = (vw - 150) * it.wert / mx, base = { st: s2, ord: k, tip: GS.tip(it.text, [GS.mitEinheit(GS.fmt(it.wert, d), ein)]) };
          B.text(Object.assign({}, base, { id: 'v:' + k + ':t', x: vx, y, w: vw, text: it.text || '', size: lab, weight: it.eigen ? 700 : 400, maxLines: 1, bind: it.eigen ? 'felder.zahlText' : 'felder.vergleiche.' + it.i + '.text' }));
          B.rect(Object.assign({}, base, { id: 'v:' + k, x: vx, y: y + lab * 1.4, w: Math.max(3, w), h: rh * 0.24, fill: it.eigen ? 'primary' : 'compare', ef: 'wachsen', ori: 'links' }));
          B.text(Object.assign({}, base, { id: 'v:' + k + ':v', x: vx + Math.max(3, w) + 12, y: y + lab * 1.4 + rh * 0.12, vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(it.wert, d), ein), size: lab, weight: it.eigen ? 700 : 400, color: it.eigen ? 'primary' : 'text', dl: 0.3 }));
        });
      }
    }
  });

  /* ================================================================ 93 Streifen */
  GS.modul({
    key: 'streifen', gruppe: 'zahlen', name: 'Verlauf als Farbband (Streifen)', symbol: 'kennzahl',
    kurz: 'Jeder Zeitpunkt ein senkrechter Streifen, die Farbe zeigt den Wert: Muster über lange Zeiträume auf einen Blick.',
    daten: { spalten: [{ k: 'x', label: 'Zeitpunkt', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'mitte', typ: 'zahl', label: 'Bezugswert (zweiseitige Farbskala)', std: '' }, { k: 'mehrIstSchlecht', typ: 'bool', label: 'Hohe Werte sind schlecht', std: true }, { k: 'linie', typ: 'bool', label: 'Verlauf zusätzlich als Linie', std: false }],
    plaene: [['zeit', 'Streifen nacheinander'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Seit 2024 liegt die Zahl der Angriffe fast jeden Monat über dem langjährigen Mittel', untertitel: 'Abgewehrte Angriffe je Monat als Index, Mittel 2020 bis 2023 = 100', quelle: 'Firewall und E-Mail-Schutz, Beispieldaten',
      felder: { mitte: 100, mehrIstSchlecht: true },
      daten: { spalten: [{ k: 'x', label: 'Monat', typ: 'text' }, { k: 'wert', label: 'Angriffe (Index)', typ: 'zahl' }],
        zeilen: GS.range(84).map((i) => { const rnd = GS.rng(i + 3)(), w = 95 + 32 / (1 + Math.exp(-(i - 50) / 4)) + 9 * Math.sin(i * 0.52) + 14 * (rnd - 0.5); return [['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][i % 12] + ' ' + (2020 + Math.floor(i / 12)), Math.round(w)]; }) }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(); if (rows.length < 2) return B.warnung('Mindestens zwei Zeitpunkte nötig.');
      const vals = rows.map((r) => GS.num(r.wert)), n = vals.length, lo = GS.min(vals), hi = GS.max(vals), ein = B.f('einheit', ''), d = dec(B, vals), lab = B.fs('label'), sm = B.fs('klein');
      const mitte = B.f('mitte', '') === '' ? null : B.fn('mitte', 0), schlecht = B.fb('mehrIstSchlecht', true);
      const pal = mitte != null ? (schlecht ? T.div.slice().reverse() : T.div) : T.seq;
      const farbe = (v) => { let f; if (mitte != null) { const m = Math.max(mitte - lo, hi - mitte) || 1; f = GS.clamp((v - mitte) / m / 2 + 0.5, 0, 1); } else f = (v - lo) / ((hi - lo) || 1); const p = f * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(p)); return GS.mix(pal[i], pal[i + 1], p - i); };
      const legH = lab * 3.4, sh = box.h - legH - lab * 1.6, sw = box.w / n, plan = B.plan;
      if (plan === 'zeit') B.schritt(0, B.t('Verlauf'));
      vals.forEach((v, i) => B.rect({ id: 's:' + i, x: box.x + i * sw, y: box.y, w: sw + 0.6, h: sh, fill: farbe(v), st: 0, ord: plan === 'zeit' ? i : 0, ef: 'einblenden', tip: GS.tip(String(rows[i].x), [GS.mitEinheit(GS.fmt(v, d), ein)]), bind: GS.D.cellBind(rows[i], B, 'wert') }));
      const marks = [0, Math.floor(n / 2), n - 1]; const jahre = []; rows.forEach((r, i) => { const m = /(19|20)\d{2}/.exec(String(r.x)); if (m && !jahre.some((j) => j[0] === m[0])) jahre.push([m[0], i]); });
      if (B.fb('linie')) { const ys = GS.lin(lo, hi === lo ? lo + 1 : hi, box.y + sh - 12, box.y + 12); B.poly({ id: 'linie', pts: vals.map((v, i) => [box.x + (i + 0.5) * sw, ys(v)]), stroke: 'text', sw: 2.5, st: plan === 'zeit' ? 0 : 0, ord: n + 1, ef: 'zeichnen', dim: false }); }
      (jahre.length > 2 ? jahre.map((j) => [j[1], j[0]]) : marks.map((i) => [i, String(rows[i].x)])).forEach(([i, t], q) => { B.line({ id: 'xm:' + q, x1: box.x + i * sw, y1: box.y + sh, x2: box.x + i * sw, y2: box.y + sh + 10, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' }); B.text({ id: 'xl:' + q, x: box.x + i * sw + 4, y: box.y + sh + 12, text: t, size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      /* Farbskala */
      const ly = box.y + box.h - lab * 2.2, lw = Math.min(520, box.w * 0.34), lx = box.x + box.w - lw;
      GS.range(24).forEach((i) => { const v = mitte != null ? (mitte - Math.max(mitte - lo, hi - mitte)) + i / 23 * 2 * Math.max(mitte - lo, hi - mitte) : lo + i / 23 * (hi - lo); B.rect({ id: 'sk:' + i, x: lx + i * lw / 24, y: ly, w: lw / 24 + 0.6, h: 22, fill: farbe(v), st: 0, dim: false, role: 'legende' }); });
      const vmin = mitte != null ? mitte - Math.max(mitte - lo, hi - mitte) : lo, vmax = mitte != null ? mitte + Math.max(mitte - lo, hi - mitte) : hi;
      B.text({ id: 'sk:a', x: lx, y: ly + 28, text: GS.fmt(vmin, d), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
      B.text({ id: 'sk:b', x: lx + lw, y: ly + 28, anchor: 'end', text: GS.mitEinheit(GS.fmt(vmax, d), ein), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
      if (mitte != null) B.text({ id: 'sk:m', x: lx + lw / 2, y: ly + 28, anchor: 'middle', text: B.t('Bezug {v}', { v: GS.fmt(mitte, d) }), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
      B.text({ id: 'sk:t', x: lx - 20, y: ly + 11, vAnchor: 'middle', anchor: 'end', text: B.spalten()[1] ? B.spalten()[1].label : B.t('Wert'), size: sm, weight: 700, color: 'muted', st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 94 Rangverlauf */
  GS.modul({
    key: 'rangverlauf', gruppe: 'vergleich', name: 'Rangverlauf über mehrere Zeitpunkte', symbol: 'kennzahl',
    kurz: 'Wie sich die Rangfolge über die Zeit verschiebt; eine Linie je Name, der hervorgehobene Verlauf in der Leitfarbe.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'hebe', typ: 'text', label: 'Name hervorheben', std: '' }, { k: 'niedrigBesser', typ: 'bool', label: 'Niedrige Werte sind besser (oder Werte sind Ränge)', std: false }],
    plaene: [['reihe', 'Name für Name'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Kundenportal ist vom größten zum kleinsten Risiko geworden', untertitel: 'Rang der Anwendungen nach offenen kritischen Schwachstellen, Quartalsende', quelle: 'Schwachstellenscanner, Beispieldaten', felder: { hebe: 'Kundenportal' },
      daten: { spalten: [{ k: 'name', label: 'Anwendung', typ: 'text' }, { k: 'q1', label: 'Q1 2026', typ: 'zahl' }, { k: 'q2', label: 'Q2 2026', typ: 'zahl' }, { k: 'q3', label: 'Q3 2026', typ: 'zahl' }, { k: 'q4', label: 'Q4 2026', typ: 'zahl' }],
        zeilen: [['Kundenportal', 61, 44, 22, 9], ['Datenplattform', 40, 46, 38, 29], ['Altsystem Archiv', 33, 31, 30, 24], ['Lagersystem', 25, 28, 35, 31], ['Personalsystem', 12, 20, 18, 21], ['CRM', 18, 9, 11, 12]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rows = B.zeilen(), P = B.reihen(); if (!rows.length || P.length < 2) return B.warnung('Mindestens zwei Zeitpunkte nötig.');
      const lab = B.fs('label'), sm = B.fs('klein'), nb = B.fb('niedrigBesser'), hebe = B.f('hebe', ''), n = rows.length;
      if (hebe && !rows.some((r) => String(r.name) === hebe)) B.warnung('Name „{n}“ kommt in den Daten nicht vor.', { n: hebe });
      /* Rang nur unter den vorhandenen Werten; wer keinen hat, bekommt zu diesem Zeitpunkt keinen Rang */
      B.luecke(GS.sum(P.map((p) => rows.filter((r) => GS.zahlLesen(r[p.k]) == null).length)));
      const rang = P.map((p) => { const o = rows.map((r, i) => [i, GS.zahlLesen(r[p.k])]).filter((x) => x[1] != null).sort((a, b) => (nb ? a[1] - b[1] : b[1] - a[1])); const m = new Map(); o.forEach(([i], q) => m.set(i, q + 1)); return m; });
      const nameW = Math.min(box.w * 0.2, GS.max(rows.map((r) => GS.textW(String(r.name), lab, 700, T))) + 40), x0 = box.x + nameW, x1 = box.x + box.w - nameW, kopf = lab * 1.8;
      const xp = (j) => x0 + j * (x1 - x0) / (P.length - 1), yp = (rk) => box.y + kopf + (rk - 0.5) * (box.h - kopf) / n, r0 = Math.min(22, (box.h - kopf) / n * 0.32);
      P.forEach((p, j) => B.text({ id: 'p:' + j, x: xp(j), y: box.y, anchor: 'middle', text: p.label, size: lab, weight: 700, color: 'muted', st: 0, dim: false, role: 'achse' }));
      const order = rows.map((r, i) => i).sort((a, b) => (String(rows[a].name) === hebe) - (String(rows[b].name) === hebe));
      order.forEach((i) => {
        const r = rows[i], name = String(r.name), eigen = hebe ? name === hebe : false, col = hebe ? (eigen ? T.c.primary : T.c.compare) : B.ser(i), st = B.plan === 'reihe' ? i + 1 : 0; if (B.plan === 'reihe') B.schritt(i + 1, name);
        const da = GS.range(P.length).filter((j) => rang[j].has(i)); if (!da.length) return;
        const pts = da.map((j) => [xp(j), yp(rang[j].get(i))]), base = { st, ord: 0, grp: 'r' + i, kat: name, tip: GS.tip(name, da.map((j) => B.t('{p}: Rang {r} ({v})', { p: P[j].label, r: rang[j].get(i), v: GS.fmt(GS.num(r[P[j].k])) }))) };
        B.poly(Object.assign({}, base, { id: 'l:' + i, pts, stroke: col, sw: eigen ? 6 : 3, ef: 'zeichnen', cap: 'round' }));
        pts.forEach((pt, q) => { const j = da[q]; B.circle(Object.assign({}, base, { id: 'l:' + i + ':' + j, cx: pt[0], cy: pt[1], r: r0, fill: col, stroke: 'bg', sw: 3, ord: 1 + j * 0.01, dl: 0.4 + 0.08 * j, ef: 'wachsen', wvon: 0, bind: GS.D.cellBind(r, B, P[j].k) })); B.text(Object.assign({}, base, { id: 'l:' + i + ':' + j + ':t', x: pt[0] - r0, y: pt[1] - r0, w: 2 * r0, h: 2 * r0, text: String(rang[j].get(i)), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', ord: 1 + j * 0.01, dl: 0.45 + 0.08 * j })); });
        B.text(Object.assign({}, base, { id: 'n:' + i + ':a', x: box.x, y: pts[0][1], vAnchor: 'middle', w: nameW - r0 - 14, text: name, size: lab, weight: eigen ? 700 : 400, color: eigen ? 'primary' : 'muted', align: 'right', maxLines: 1, bind: GS.D.cellBind(r, B, 'name') }));
        B.text(Object.assign({}, base, { id: 'n:' + i + ':b', x: x1 + r0 + 14, y: pts[pts.length - 1][1], vAnchor: 'middle', w: nameW - r0 - 14, text: name, size: lab, weight: eigen ? 700 : 400, color: eigen ? 'primary' : 'muted', maxLines: 1, dl: 0.8 }));
      });
    }
  });

  /* ================================================================ 95 Befragung (Likert) */
  const LIKERT = ['nein', 'eher_nein', 'neutral', 'eher_ja', 'ja'];
  GS.modul({
    key: 'likert', gruppe: 'anteile', name: 'Befragung mit Zustimmungsskala', symbol: 'gruppe',
    kurz: 'Antworten auf einer Fünferskala als zur Mitte ausgerichtete Bänder: Zustimmung rechts, Ablehnung links, Saldo am Rand.',
    daten: { spalten: [{ k: 'aussage', label: 'Aussage', typ: 'text' }].concat(LIKERT.map((k, i) => ({ k, label: ['stimme nicht zu', 'stimme eher nicht zu', 'teils, teils', 'stimme eher zu', 'stimme zu'][i], typ: 'zahl' }))) },
    felder: [{ k: 'sortieren', typ: 'bool', label: 'Nach Zustimmung sortieren', std: true }, { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: 0 }],
    plaene: [['zeile', 'Aussage für Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Beschäftigten erkennen Angriffe, zweifeln aber, dass Melden etwas bewirkt', untertitel: 'Zustimmung zu Aussagen der Sicherheitsbefragung 2026 in % der Antworten, 1.240 Teilnehmende', quelle: 'Mitarbeitendenbefragung, Beispieldaten',
      daten: { spalten: [{ k: 'aussage', label: 'Aussage', typ: 'text' }].concat(LIKERT.map((k, i) => ({ k, label: ['stimme nicht zu', 'stimme eher nicht zu', 'teils, teils', 'stimme eher zu', 'stimme zu'][i], typ: 'zahl' }))),
        zeilen: [['Ich erkenne eine Phishing-Mail', 3, 7, 18, 44, 28], ['Ich weiß, wie ich einen Vorfall melde', 9, 17, 22, 33, 19], ['Melden lohnt sich, es passiert etwas', 14, 23, 29, 22, 12], ['KI-Werkzeuge nutze ich nur freigegeben', 6, 10, 21, 35, 28], ['Sicherheit bremst meine Arbeit', 21, 30, 25, 16, 8]] }
    },
    build(g, B) {
      const T = B.T; let rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), d = B.fn('dec', 0), sp = B.spalten();
      const pal = T.div.slice(), farben = [pal[0], pal[1], T.c.context, pal[3], pal[4]];
      B.legende(LIKERT.map((k, i) => ({ name: (sp.find((s) => s.k === k) || {}).label || k, color: farben[i], grp: k })));
      const Mg = GS.D.mengen(B, rows, LIKERT); if (!GS.sum(Mg.map(GS.sum))) return B.warnung('Keine Daten.');
      rows = rows.map((r, i) => { const v = Mg.map((m) => m[i]), t = GS.sum(v) || 1; const p = v.map((x) => x / t * 100); return { r, v, a: String(r.aussage), p, saldo: p[3] + p[4] - p[0] - p[1] }; });
      if (B.fb('sortieren', true)) rows.sort((a, b) => b.saldo - a.saldo);
      const box = B.box, aW = Math.min(box.w * 0.3, GS.max(rows.map((x) => GS.textW(x.a, txt, 400, T))) + 40), sW = 160, x0 = box.x + aW, x1 = box.x + box.w - sW;
      const links = GS.max(rows.map((x) => x.p[0] + x.p[1] + x.p[2] / 2)), rechts = GS.max(rows.map((x) => x.p[4] + x.p[3] + x.p[2] / 2));
      const sk = (x1 - x0) / (links + rechts), xm = x0 + links * sk, kopf = sm * 1.6, rh = Math.min(100, (box.h - kopf) / rows.length), bh = rh * 0.56;
      B.text({ id: 'k:s', x: box.x + box.w - sW + 20, y: box.y, text: B.t('Saldo'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.line({ id: 'mitte', x1: xm, y1: box.y + kopf - 4, x2: xm, y2: box.y + kopf + rows.length * rh, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      rows.forEach((x, i) => {
        const y = box.y + kopf + i * rh + (rh - bh) / 2, st = B.plan === 'zeile' ? i + 1 : 0; if (B.plan === 'zeile') B.schritt(i + 1, x.a);
        const base = { st, ord: i, kat: x.a, tip: GS.tip(x.a, LIKERT.map((k, j) => ((sp.find((s) => s.k === k) || {}).label || k) + ': ' + GS.fmt(x.p[j], d) + GS.einheitSuffix('%')).concat([B.t('Saldo: {v}', { v: GS.fmtS(x.saldo, 0) })])) };
        B.text(Object.assign({}, base, { id: 'a:' + i, x: box.x, y: y + bh / 2, vAnchor: 'middle', w: aW - 24, text: x.a, size: txt, maxLines: 2, bind: GS.D.cellBind(x.r, B, 'aussage') }));
        let xa = xm - (x.p[0] + x.p[1] + x.p[2] / 2) * sk;
        LIKERT.forEach((k, j) => {
          const w = x.p[j] * sk, col = farben[j], ori = j < 2 ? 'rechts' : j > 2 ? 'links' : 'mitte';
          if (x.v[j] != null) B.rect(Object.assign({}, base, { id: 'b:' + i + ':' + k, x: xa + 0.5, y, w: Math.max(0, w - 1), h: bh, fill: col, grp: k, ef: 'wachsen', ori, ankerX: xm, bind: GS.D.cellBind(x.r, B, k) }));
          const t = GS.fmt(x.p[j], d); if (GS.textW(t, sm, 400, T) < w - 8 && x.p[j] >= 6) B.text(Object.assign({}, base, { id: 'b:' + i + ':' + k + ':t', x: xa, y, w, h: bh, text: t, size: sm, color: GS.auf(col, T), align: 'center', va: 'middle', grp: k, dl: 0.3 }));
          xa += w;
        });
        B.text(Object.assign({}, base, { id: 's:' + i, x: box.x + box.w - sW + 20, y: y + bh / 2, vAnchor: 'middle', text: GS.fmtS(x.saldo, 0), size: txt, weight: 700, color: x.saldo >= 0 ? 'posText' : 'negText', ef: 'zaehlen', zahl: { wert: x.saldo, dec: 0, vorzeichen: true }, dl: 0.4 }));
      });
    }
  });

  /* ================================================================ 96 Schnittmengen */
  GS.modul({
    key: 'venn', gruppe: 'anteile', name: 'Schnittmengen aus zwei oder drei Bereichen', symbol: 'integration',
    kurz: 'Zwei oder drei sich überlappende Bereiche mit Bezeichnung; die gemeinsame Mitte trägt die Kernaussage.',
    felder: [{ k: 'mengen', typ: 'liste', label: 'Bereiche (zwei oder drei)', sub: [{ k: 'titel', typ: 'text', label: 'Bereich' }, { k: 'text', typ: 'text', label: 'Beschreibung' }] }, { k: 'mitte', typ: 'text', label: 'Gemeinsame Mitte', std: '' },
      { k: 'ab', typ: 'text', label: 'Überschneidung 1 und 2', std: '' }, { k: 'ac', typ: 'text', label: 'Überschneidung 1 und 3', std: '' }, { k: 'bc', typ: 'text', label: 'Überschneidung 2 und 3', std: '' }],
    plaene: [['einzeln', 'Bereich für Bereich, dann die Mitte'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Gute KI-Anwendungsfälle liegen dort, wo Nutzen, Daten und Beherrschbarkeit zusammenkommen', untertitel: 'Auswahlkriterien für die ersten KI-Anwendungsfälle', quelle: 'KI-Strategie, Beispielinhalte', kennzeichnung: 'einordnung',
      felder: { mitte: 'Zuerst umsetzen', ab: 'Pilot mit Datenpflege', ac: 'Nutzen ohne Grundlage', bc: 'Sicher, aber wenig Wirkung',
        mengen: [{ titel: 'Spürbarer Nutzen', text: 'messbare Zeit- oder Qualitätsgewinne' }, { titel: 'Verfügbare Daten', text: 'freigegeben, aktuell, geprüft' }, { titel: 'Beherrschbares Risiko', text: 'Mensch prüft, Fehler sind umkehrbar' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, mg = B.liste('mengen').slice(0, 3); if (mg.length < 2) return B.warnung('Mindestens zwei Bereiche nötig.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), drei = mg.length === 3, farben = [B.ser(0), B.ser(2), B.ser(3)];
      const labW = Math.min(380, box.w * 0.22);
      const r = drei ? Math.min((box.h - 8) / 3.46, (box.w - 2 * labW - 60) / 3.24) : Math.min(box.h / 2.1, (box.w - 2 * labW - 60) / 3.1);
      const cx = box.x + box.w / 2, cy = drei ? box.y + 4 + r * 1.38 : box.y + box.h / 2;
      const C = drei ? [[cx - r * 0.62, cy], [cx + r * 0.62, cy], [cx, cy + r * 1.08]] : [[cx - r * 0.55, cy], [cx + r * 0.55, cy]];
      const plan = B.plan, stM = plan === 'einzeln' ? mg.length : 0;
      mg.forEach((m, i) => {
        const st = plan === 'einzeln' ? i : 0; if (plan === 'einzeln') B.schritt(i, m.titel);
        const col = farben[i], base = { st, ord: 0, grp: 'm' + i, tip: GS.tip(m.titel, [m.text]) }, tc = GS.textFarbe(col, T);
        B.circle(Object.assign({}, base, { id: 'm:' + i + ':f', cx: C[i][0], cy: C[i][1], r, fill: col, op: 0.14, ef: 'wachsen', wvon: 0.6 }));
        B.circle(Object.assign({}, base, { id: 'm:' + i + ':r', cx: C[i][0], cy: C[i][1], r, fill: null, stroke: col, sw: 3, ef: 'zeichnen', dl: 0.1 }));
        /* Beschriftung außen: links, rechts, beim dritten Bereich rechts unten */
        const links = i === 0, ax = links ? C[i][0] - r - 24 - labW : C[i][0] + r + 24, ay = drei && i === 2 ? C[i][1] : drei ? C[i][1] - r * 0.55 : cy - lab;
        const t = B.text(Object.assign({}, base, { id: 'm:' + i + ':t', x: ax, y: ay, w: labW, text: m.titel || '', size: txt, weight: 700, color: tc, align: links ? 'right' : 'left', maxLines: 2, dl: 0.2, bind: 'felder.mengen.' + i + '.titel' }));
        if (m.text) B.text(Object.assign({}, base, { id: 'm:' + i + ':x', x: ax, y: t.y + t.h + 4, w: labW, text: m.text, size: sm, color: 'muted', align: links ? 'right' : 'left', maxLines: 3, dl: 0.25, bind: 'felder.mengen.' + i + '.text' }));
      });
      const schnitt = (k, x, y, w) => { const text = B.f(k, ''); if (text) B.text({ id: 's:' + k, x: x - w / 2, y: y - sm * 1.95, w, h: sm * 3.9, text, size: sm, color: 'text', align: 'center', va: 'middle', maxLines: 3, st: stM, ord: 1, dl: 0.2, bind: 'felder.' + k }); };
      if (drei) { schnitt('ab', cx, cy - r * 0.5, r * 0.7); schnitt('ac', cx - r * 0.7, cy + r * 0.72, r * 0.7); schnitt('bc', cx + r * 0.7, cy + r * 0.72, r * 0.7); }
      else schnitt('ab', cx, cy + r * 0.45, r * 0.7);
      const mt = B.f('mitte', ''); if (mt) {
        const mw = drei ? r * 0.72 : r * 0.78, my = drei ? cy + r * 0.38 : cy;
        B.text({ id: 'mitte', x: cx - mw / 2, y: my - lab * 1.4, w: mw, h: lab * 2.8, text: mt, size: lab, weight: 700, color: T.c.onPrimary, fill: 'primary', rx: 4, align: 'center', va: 'middle', maxLines: 2, st: stM, ord: 2, dl: 0.3, bind: 'felder.mitte' });
        if (plan !== 'alles') B.schritt(stM, mt);
      }
    }
  });

  /* ================================================================ 97 Fortschrittsringe */
  GS.modul({
    key: 'ringe', gruppe: 'anteile', name: 'Fortschritt als Ringe', symbol: 'ziel',
    kurz: 'Fortschritt mehrerer Ziele als konzentrische Ringe mit Zielmarke; Beschriftung am Ringanfang.',
    felder: [{ k: 'ringe', typ: 'liste', label: 'Ringe von außen nach innen', sub: [{ k: 'text', typ: 'text', label: 'Ziel' }, { k: 'wert', typ: 'zahl', label: 'Erreicht in %' }, { k: 'ziel', typ: 'zahl', label: 'Zielmarke in %' }] }],
    plaene: [['einzeln', 'Ring für Ring'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Passkeys und EDR sind fast flächendeckend, die Wiederanlauftests hängen hinterher', untertitel: 'Umsetzungsstand der Jahresziele 2026 in %, Stand September', quelle: 'Programmbericht, Beispieldaten',
      felder: { ringe: [{ text: 'Server mit EDR', wert: 98, ziel: 100 }, { text: 'Konten mit Passkey', wert: 85, ziel: 75 }, { text: 'Anwendungen hinter Proxy', wert: 68, ziel: 75 }, { text: 'Wiederanläufe getestet', wert: 33, ziel: 75 }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, rg = B.liste('ringe'); if (!rg.length) return B.warnung('Keine Ringe.');
      const lab = B.fs('label'), sm = B.fs('klein'), n = rg.length, R = Math.min(box.h / 2 - 6, box.w * 0.27), cx = box.x + box.w * 0.5, cy = box.y + box.h / 2;
      const abst = Math.min(R / (n + 1.2), 74), dick = Math.min(abst * 0.68, 46), GRAD = 270;
      rg.forEach((x, i) => {
        const r = R - dick / 2 - i * abst, v = GS.clamp(GS.num(x.wert), 0, 100), z = x.ziel === '' || x.ziel == null ? null : GS.clamp(GS.num(x.ziel), 0, 100), st = B.plan === 'einzeln' ? i + 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, x.text);
        const unter = z != null && v < z, pv = GS.fmt(v) + GS.einheitSuffix('%'), pz = z != null ? GS.fmt(z) + GS.einheitSuffix('%') : '';
        const base = { st, ord: i, grp: 'r' + i, tip: GS.tip(x.text, [B.t('{v} erreicht', { v: pv }), z != null ? B.t('Zielmarke {v}', { v: pz }) : null]) };
        B.path(Object.assign({}, base, { id: 'r:' + i + ':b', segs: GS.P.arc(cx, cy, r, 0, GRAD), stroke: 'panel2', sw: dick, ef: 'einblenden', dim: false }));
        if (v > 0.3) B.path(Object.assign({}, base, { id: 'r:' + i, segs: GS.P.arc(cx, cy, r, 0, GRAD * v / 100), stroke: 'primary', sw: dick, ef: 'zeichnen', rad: true, dl: 0.1 }));
        if (z != null) { const a = (GRAD * z / 100 - 90) * Math.PI / 180; B.line(Object.assign({}, base, { id: 'r:' + i + ':z', x1: cx + (r - dick / 2 - 5) * Math.cos(a), y1: cy + (r - dick / 2 - 5) * Math.sin(a), x2: cx + (r + dick / 2 + 5) * Math.cos(a), y2: cy + (r + dick / 2 + 5) * Math.sin(a), stroke: 'text', sw: 3, dl: 0.6 })); }
        B.text(Object.assign({}, base, { id: 'r:' + i + ':t', x: box.x, y: cy - r, vAnchor: 'middle', w: cx - box.x - 16, text: unter ? B.t('{t}  {v}  (Ziel {z})', { t: x.text || '', v: pv, z: pz }) : (x.text || '') + '  ' + pv, size: lab, weight: 700, color: unter ? 'text' : 'primary', align: 'right', maxLines: 1, dl: 0.2, bind: 'felder.ringe.' + i + '.text' }));
      });
      B.line({ id: 'leg:m', x1: cx + R + 40, y1: cy + R - sm * 0.7, x2: cx + R + 40, y2: cy + R - sm * 0.7 - 24, stroke: 'text', sw: 3, st: 0, dim: false, role: 'legende' });
      B.text({ id: 'leg', x: cx + R + 56, y: cy + R - sm * 1.35, w: box.x + box.w - cx - R - 56, text: B.t('Zielmarke'), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 98 Verteilungen im Vergleich (Ridgeline) */
  GS.modul({
    key: 'kamm', gruppe: 'verteilung', name: 'Verteilungen im Vergleich (Kammlinien)', symbol: 'kennzahl',
    kurz: 'Geglättete Verteilungen mehrerer Gruppen übereinander mit Median; zeigt Lage, Streuung und Ausreißer zugleich.',
    daten: { spalten: [{ k: 'gruppe', label: 'Gruppe', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec, { k: 'glaettung', typ: 'zahl', label: 'Glättung (Bandbreite)', std: '' }],
    plaene: [['zeile', 'Gruppe für Gruppe'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Externe Anwendungen werden schneller und gleichmäßiger gepatcht als interne', untertitel: 'Tage bis zum Schließen kritischer Schwachstellen je Anwendungsgruppe, 2026', quelle: 'Schwachstellenmanagement, Beispieldaten', felder: { einheit: 'Tage' },
      daten: { spalten: [{ k: 'gruppe', label: 'Anwendungsgruppe', typ: 'text' }, { k: 'wert', label: 'Tage', typ: 'zahl' }],
        zeilen: [].concat(...[['Internet-nah', 6, 5], ['Kernsysteme', 14, 4], ['Interne Anwendungen', 19, 6], ['Arbeitsplätze', 9, 3]].map(([gname, m, s], gi) => { const rnd = GS.rng(gi + 7); return GS.range(28).map(() => { let z = 0; for (let k = 0; k < 6; k++) z += rnd(); z = (z - 3) / 0.71; return [gname, Math.max(1, Math.round(m + s * z + (rnd() < 0.08 ? s * 3 : 0)))]; }); })) }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const ein = B.f('einheit', ''), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      const grp = []; rows.forEach((r) => { const gname = String(r.gruppe); if (!grp.includes(gname)) grp.push(gname); });
      const V = grp.map((gname) => rows.filter((r) => String(r.gruppe) === gname).map((r) => GS.num(r.wert)).sort((a, b) => a - b));
      const all = [].concat(...V), lo0 = GS.min(all), hi0 = GS.max(all), span = (hi0 - lo0) || 1, d = dec(B, all);
      const [lo, hi] = GS.nice(lo0 >= 0 ? Math.max(0, lo0 - span * 0.08) : lo0 - span * 0.08, hi0 + span * 0.08, 6);
      const box = B.box, labW = Math.min(box.w * 0.24, GS.max(grp.map((x) => GS.textW(x, txt, 700, T))) + 40), x0 = box.x + labW, x1 = box.x + box.w - 30, bot = box.y + box.h - lab * 1.9;
      const xs = GS.lin(lo, hi, x0, x1), n = grp.length, step = (bot - box.y) / (n + 0.25), hoch = step * 1.12;
      GS.xWertAchse(B, xs, bot, GS.ticks(lo, hi, 6), { fmt: (t) => GS.fmt(t, GS.decFor(GS.ticks(lo, hi, 6))) });
      B.line({ id: 'basis', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'achse' });
      if (ein) B.text({ id: 'ein', x: x1, y: bot + 12 + sm * 1.3, anchor: 'end', text: ein, size: sm, color: 'muted', st: 0, dim: false, role: 'achse' });
      const dichte = V.map((v) => { const sd = Math.sqrt(GS.sum(v.map((x) => (x - GS.sum(v) / v.length) ** 2)) / Math.max(1, v.length - 1)) || span / 10; const h = B.f('glaettung', '') !== '' ? B.fn('glaettung', 1) : 1.06 * sd * Math.pow(v.length, -0.2); return GS.range(80).map((k) => { const x = lo + (hi - lo) * k / 79; return [x, GS.sum(v.map((y) => Math.exp(-0.5 * ((x - y) / h) ** 2))) / (v.length * h * Math.sqrt(2 * Math.PI))]; }); });
      const dmax = GS.max([].concat(...dichte.map((dd) => dd.map((p) => p[1])))) || 1;
      grp.forEach((gname, i) => {
        const yb = box.y + step * (i + 1.1), st = B.plan === 'zeile' ? i + 1 : 0; if (B.plan === 'zeile') B.schritt(i + 1, gname);
        const v = V[i], med = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2, base = { st, ord: i, grp: 'g' + i, tip: GS.tip(gname, [B.t('Median: {v}', { v: GS.mitEinheit(GS.fmt(med, d), ein) }), B.t('Anzahl: {n}', { n: v.length }), B.t('Spanne: {a} bis {b}', { a: GS.fmt(v[0], d), b: GS.fmt(v[v.length - 1], d) })]) };
        const pts = dichte[i].map(([x, y]) => [xs(x), yb - y / dmax * hoch]);
        B.poly(Object.assign({}, base, { id: 'k:' + i + ':f', pts: pts.concat([[x1, yb], [x0, yb]]), fill: GS.mix(T.c.primary, T.c.bg, 0.78), stroke: null, ef: 'aufdecken', ori: 'unten' }));
        B.poly(Object.assign({}, base, { id: 'k:' + i, pts, stroke: 'primary', sw: 3, ef: 'zeichnen' }));
        B.line(Object.assign({}, base, { id: 'k:' + i + ':b', x1: x0, y1: yb, x2: x1, y2: yb, stroke: 'line', sw: 1.5, dim: false }));
        const ym = yb - GS.max(dichte[i].filter((p) => Math.abs(p[0] - med) <= (hi - lo) / 79).map((p) => p[1]).concat([0])) / dmax * hoch;
        B.line(Object.assign({}, base, { id: 'k:' + i + ':m', x1: xs(med), y1: yb, x2: xs(med), y2: Math.min(yb - 6, ym), stroke: 'text', sw: 3, dl: 0.5 }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':mt', x: xs(med) + 8, y: yb - sm * 1.35, text: B.t('Median {v}', { v: GS.fmt(med, d) }), size: sm, weight: 700, dl: 0.55 }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':t', x: box.x, y: yb - txt * 0.7, w: labW - 24, text: gname, size: txt, weight: 700, maxLines: 1 }));
      });
    }
  });

  /* ================================================================ 99 Zitat mit Belegen */
  GS.modul({
    key: 'zitat', gruppe: 'strategie', name: 'Zitat mit Belegen', symbol: 'merksatz',
    kurz: 'Eine Stimme aus Interview, Befragung oder Gremium groß gesetzt, mit Urheber und zwei bis drei Zahlen, die sie belegen.',
    felder: [{ k: 'zitat', typ: 'area', label: 'Zitat', std: '' }, { k: 'person', typ: 'text', label: 'Urheber (Rolle, nicht der Name, wenn vertraulich)', std: '' }, { k: 'kontext', typ: 'text', label: 'Kontext', std: '' },
      { k: 'belege', typ: 'liste', label: 'Belege', sub: [{ k: 'wert', typ: 'text', label: 'Zahl' }, { k: 'text', typ: 'text', label: 'Bedeutung' }] }],
    plaene: [['std', 'Zitat, dann Belege'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Fachbereiche wollen KI nutzen, scheuen aber die Verantwortung für die Ergebnisse', untertitel: 'Stimmen aus den Interviews zur KI-Strategie, September 2026', quelle: 'Interviews mit 24 Führungskräften, Beispiel', kennzeichnung: 'beispiel',
      felder: { zitat: 'Ich würde den Assistenten sofort einsetzen. Aber wer unterschreibt am Ende, dass die Antwort an den Kunden stimmt?', person: 'Bereichsleitung Vertrieb', kontext: 'Interview zur KI-Strategie',
        belege: [{ wert: '19 von 24', text: 'Führungskräften wollen KI im eigenen Bereich einsetzen' }, { wert: '15 von 24', text: 'nennen ungeklärte Verantwortung als größte Hürde' }, { wert: '3 von 24', text: 'kennen die Freigaberegeln für KI-Anwendungen' }] }
    },
    build(g, B) {
      const T = B.T, box = B.box, bl = B.liste('belege'), lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text');
      const s1 = B.plan === 'std' ? 1 : 0; if (B.plan === 'std') { B.schritt(0, B.t('Zitat')); if (bl.length) B.schritt(1, B.t('Belege')); }
      const qs = B.fs(48), qtxt = B.t('„{z}“', { z: String(B.f('zitat', '')).replace(/^[„"“]|[“"”]$/g, '') }), qm = B.mass(qtxt, qs, 700, box.w - 240);
      const belH = bl.length ? Math.min(200, box.h * 0.3) : 0, gesamtH = Math.min(box.h, qm.h + lab * 3.6 + (bl.length ? 70 + belH : 0)), oy = box.y + Math.max(0, (box.h - gesamtH) / 2) * 0.8;
      const qh = gesamtH - belH - (bl.length ? 70 : 0);
      B.icon({ id: 'q:i', x: box.x, y: oy, s: 84, ref: 'merksatz', st: 0, ord: 0 });
      const q = B.text({ id: 'q', x: box.x + 120, y: oy + 6, w: box.w - 240, h: qh - lab * 3.6, text: qtxt, size: qs, weight: 700, color: 'title', st: 0, ord: 1, dl: 0.1, ef: 'aufdecken', ori: 'links', bind: 'felder.zitat' });
      const pz = B.f('person', ''), kt = B.f('kontext', '');
      if (pz || kt) { B.line({ id: 'q:l', x1: box.x + 120, y1: q.y + Math.min(q.h, q.lines.length * q.size * q.lh) + 28, x2: box.x + 180, y2: q.y + Math.min(q.h, q.lines.length * q.size * q.lh) + 28, stroke: 'accent', sw: 4, st: 0, ord: 2, dl: 0.5 });
        B.text({ id: 'q:p', x: box.x + 196, y: q.y + Math.min(q.h, q.lines.length * q.size * q.lh) + 28 - lab * 0.65, w: box.w - 316, text: [pz, kt].filter(Boolean).join(', '), size: lab, color: 'muted', maxLines: 1, st: 0, ord: 2, dl: 0.55, bind: 'felder.person' }); }
      if (bl.length) {
        const y = oy + gesamtH - belH, gap = 40, cw = (box.w - 120 - gap * (bl.length - 1)) / bl.length;
        B.line({ id: 'b:l', x1: box.x + 120, y1: y - 20, x2: box.x + box.w, y2: y - 20, stroke: 'line', sw: 2, st: s1, dim: false });
        bl.forEach((b, i) => { const x = box.x + 120 + i * (cw + gap), base = { st: s1, ord: i, grp: 'b' + i, tip: GS.tip(b.wert, [b.text]) };
          const v = B.text(Object.assign({}, base, { id: 'b:' + i, x, y, w: cw, text: b.wert || '', size: B.fs(54), weight: 700, color: 'primary', maxLines: 1, bind: 'felder.belege.' + i + '.wert' }));
          B.text(Object.assign({}, base, { id: 'b:' + i + ':t', x, y: v.y + v.h + 4, w: cw, h: y + belH - (v.y + v.h + 4), text: b.text || '', size: lab, dl: 0.15, bind: 'felder.belege.' + i + '.text' })); });
      }
    }
  });
})();
