/* vizfoo · Module: Einblicke mit Finesse, Teil 2 (6)
   Kachelkarte, Ursache-Wirkungs-Diagramm (Fischgräte), Wertstrom, Durchlaufzeiten als Punktwolke, Fehlerbaum, Wardley-Karte. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' },
    hebe: { k: 'hebe', typ: 'text', label: 'Hervorheben', std: '' }
  };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  /* Dauer: bei genau 1 die Einzahl der Zeiteinheit („1 Tag“, „1 day“); im Dativ („nach 23 Tagen“, „in höchstens 6 Tagen“) im Deutschen mit -n */
  const EINS = { Tage: 'Tag', Arbeitstage: 'Arbeitstag', Wochen: 'Woche', Monate: 'Monat', Jahre: 'Jahr', Quartale: 'Quartal', Stunden: 'Stunde', Minuten: 'Minute', days: 'day', 'working days': 'working day', weeks: 'week', months: 'month', years: 'year', quarters: 'quarter', hours: 'hour', minutes: 'minute' };
  const dauer = (v, dec, ein) => (ein && Math.abs(v - 1) < 1e-9 && EINS[ein] ? GS.fmt(v, dec) + ' ' + EINS[ein] : fz(v, dec, ein));
  const einDativ = (ein) => (ein && GS.inhalt === 'de' && /[a-zäöü]e$/.test(ein) ? ein + 'n' : ein);
  const dauerDativ = (v, dec, ein) => (ein && !(Math.abs(v - 1) < 1e-9 && EINS[ein]) ? GS.fmt(v, dec) + ' ' + einDativ(ein) : dauer(v, dec, ein));
  const pz = (f, d) => GS.fmt(f * 100, d != null ? d : (f * 100 < 10 && f > 0 ? 1 : 0)) + GS.einheitSuffix('%');
  const pc = (v, dec) => GS.fmt(v, dec) + GS.einheitSuffix('%');
  const stapeln = (items, lo, hi) => {
    const a = items.slice().sort((p, q) => p.y - q.y);
    a.forEach((p, i) => { p.y = Math.max(p.y, i ? a[i - 1].y + (a[i - 1].h + p.h) / 2 : lo + p.h / 2); });
    for (let i = a.length - 1; i >= 0; i--) a[i].y = Math.min(a[i].y, i === a.length - 1 ? hi - a[i].h / 2 : a[i + 1].y - (a[i + 1].h + a[i].h) / 2);
    return items;
  };

  /* ================================================================ 184 Kachelkarte */
  /* Kacheln in grober geografischer Anordnung: [Kürzel, Spalte, Zeile, Name] */
  const KARTEN = {
    de: { name: 'Deutschland nach Bundesländern', sp: 5, ze: 5, k: [['SH', 2, 0, 'Schleswig-Holstein'], ['HB', 1, 1, 'Bremen'], ['HH', 2, 1, 'Hamburg'], ['MV', 3, 1, 'Mecklenburg-Vorpommern'], ['NW', 0, 2, 'Nordrhein-Westfalen'], ['NI', 1, 2, 'Niedersachsen'], ['ST', 2, 2, 'Sachsen-Anhalt'], ['BB', 3, 2, 'Brandenburg'], ['BE', 4, 2, 'Berlin'],
      ['RP', 0, 3, 'Rheinland-Pfalz'], ['HE', 1, 3, 'Hessen'], ['TH', 2, 3, 'Thüringen'], ['SN', 3, 3, 'Sachsen'], ['SL', 0, 4, 'Saarland'], ['BW', 1, 4, 'Baden-Württemberg'], ['BY', 2, 4, 'Bayern']] },
    eu: { name: 'Europäische Union nach Ländern', sp: 8, ze: 7, k: [['SE', 4, 0, 'Schweden'], ['FI', 5, 0, 'Finnland'], ['IE', 0, 1, 'Irland'], ['DK', 3, 1, 'Dänemark'], ['EE', 5, 1, 'Estland'], ['NL', 2, 2, 'Niederlande'], ['DE', 3, 2, 'Deutschland'], ['PL', 4, 2, 'Polen'], ['LV', 5, 2, 'Lettland'], ['LT', 6, 2, 'Litauen'],
      ['BE', 2, 3, 'Belgien'], ['LU', 3, 3, 'Luxemburg'], ['CZ', 4, 3, 'Tschechien'], ['SK', 5, 3, 'Slowakei'], ['FR', 2, 4, 'Frankreich'], ['AT', 4, 4, 'Österreich'], ['HU', 5, 4, 'Ungarn'], ['RO', 6, 4, 'Rumänien'],
      ['PT', 0, 5, 'Portugal'], ['ES', 1, 5, 'Spanien'], ['IT', 3, 5, 'Italien'], ['SI', 4, 5, 'Slowenien'], ['HR', 5, 5, 'Kroatien'], ['BG', 6, 5, 'Bulgarien'], ['MT', 3, 6, 'Malta'], ['GR', 6, 6, 'Griechenland'], ['CY', 7, 6, 'Zypern']] }
  };
  GS.modul({
    key: 'kachelkarte', gruppe: 'struktur', name: 'Werte je Region als Kachelkarte', symbol: 'netz',
    kurz: 'Gleich große Kacheln in geografischer Anordnung für die Bundesländer oder die Länder der Europäischen Union. Kleine Regionen gehen nicht unter, die Karte braucht keine Geodaten und funktioniert ohne Netz. Daneben die höchsten und niedrigsten Werte.',
    daten: { spalten: [{ k: 'region', label: 'Region (Kürzel oder Name)', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'karte', typ: 'auswahl', label: 'Karte', std: 'de', opt: [['de', 'Deutschland: Bundesländer'], ['eu', 'Europäische Union: Länder']] }, F.einheit, F.dec, { k: 'hebe', typ: 'text', label: 'Region hervorheben', std: '' }, { k: 'rangliste', typ: 'bool', label: 'Höchste und niedrigste Werte auflisten', std: true }],
    plaene: [['std', 'Karte, höchste Werte, niedrigste Werte'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im Süden und in den Stadtstaaten nutzen die meisten Kunden das Onlinedepot', untertitel: 'Anteil der Kundinnen und Kunden mit Onlinedepot je Bundesland in %', quelle: 'Kundenbestand, Beispieldaten',
      felder: { karte: 'de', einheit: '%' },
      daten: { spalten: [{ k: 'region', label: 'Bundesland', typ: 'text' }, { k: 'wert', label: 'Anteil', typ: 'zahl' }],
        zeilen: [['SH', 41], ['HH', 63], ['HB', 55], ['MV', 29], ['NI', 44], ['NW', 49], ['ST', 27], ['BB', 33], ['BE', 66], ['HE', 57], ['TH', 31], ['SN', 36], ['RP', 43], ['SL', 38], ['BW', 61], ['BY', 64]] }
    },
    build(g, B) {
      const T = B.T, K = KARTEN[B.f('karte', 'de')] || KARTEN.de, ein = D.einheit(B), box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const norm = (s) => String(s || '').trim().toLowerCase(), finde = (s) => K.k.find((k) => norm(k[0]) === norm(s) || norm(k[3]) === norm(s) || norm(B.t(k[3])) === norm(s));
      const W = {}, Rw = {}, fremd = []; B.zeilen().forEach((r) => { const k = finde(r.region); if (k) { W[k[0]] = GS.num(r.wert); Rw[k[0]] = r; } else if (!leer(r.region)) fremd.push(String(r.region)); });
      const codes = Object.keys(W); if (!codes.length) return B.warnung('Keine Region erkannt. Erwartet werden Kürzel wie {k} oder die Namen.', { k: K.k.slice(0, 3).map((k) => k[0]).join(', ') });
      if (fremd.length) B.warnung('Nicht erkannt und nicht gezeigt: {r}.', { r: fremd.slice(0, 5).join(', ') });
      const vals = codes.map((c) => W[c]), lo = GS.min(vals), hi = GS.max(vals), dec = D.dec(B, vals), mitL = B.fb('rangliste', true), hk = finde(B.f('hebe', '')), plan = B.plan === 'std';
      const listW = Math.min(mitL ? 470 : 300, box.w * 0.3), s = Math.min((box.w - listW - 40) / K.sp, box.h / K.ze), mx = box.x + (box.w - listW - 40 - s * K.sp) / 2, my = box.y + (box.h - s * K.ze) / 2;
      const sortiert = codes.slice().sort((a, b) => W[b] - W[a]), nTop = Math.min(3, Math.floor(codes.length / 2)), top = sortiert.slice(0, nTop), flop = sortiert.slice(-nTop).reverse();
      if (plan) [B.t('Alle Regionen')].concat(mitL && nTop ? [B.t('Höchste Werte'), B.t('Niedrigste Werte')] : []).forEach((t, i) => B.schritt(i + 1, t));
      const gross = s >= 96, cs = gross ? lab : sm;
      K.k.forEach((k, i) => {
        const hat = W[k[0]] != null, v = W[k[0]], f = hi > lo ? (v - lo) / (hi - lo) : 0.6, fill = hat ? stufe(T.seq, 0.08 + f * 0.92) : T.c.context, x = mx + k[1] * s, y = my + k[2] * s, hl = hk && hk[0] === k[0];
        const base = { st: plan ? 1 : 0, ord: k[2] + k[1] * 0.1, kat: B.t(k[3]), tip: GS.tip(B.t(k[3]), hat ? [fz(v, dec, ein), B.t('Rang {r} von {n}', { r: sortiert.indexOf(k[0]) + 1, n: codes.length })] : [B.t('kein Wert')]) };
        B.rect(Object.assign({ id: 'k:' + k[0], x: x + 3, y: y + 3, w: s - 6, h: s - 6, rx: 4, fill, stroke: hl ? 'text' : null, sw: hl ? 4 : 0, ef: 'einblenden', dl: 0.03 * i, bind: hat ? D.cellBind(Rw[k[0]], B, 'wert') : undefined }, base));
        const col = hat ? GS.auf(fill, T) : T.c.muted;
        if (s >= cs * 2.7 + 12 && hat) {
          B.text(Object.assign({ id: 'kc:' + k[0], x, y: y + s / 2 - cs * 1.25, w: s, text: k[0], size: cs, weight: 700, color: col, align: 'center', ef: 'einblenden', dl: 0.03 * i + 0.1, maxLines: 1 }, base));
          B.text(Object.assign({ id: 'kv:' + k[0], x, y: y + s / 2 + 2, w: s, text: GS.fmt(v, dec), size: sm, color: col, align: 'center', ef: 'einblenden', dl: 0.03 * i + 0.15, maxLines: 1 }, base));
        } else B.text(Object.assign({ id: 'kc:' + k[0], x, y, w: s, h: s, text: k[0], size: sm, weight: 700, color: col, align: 'center', va: 'middle', ef: 'einblenden', dl: 0.03 * i + 0.1, maxLines: 1 }, base));
      });
      /* rechte Spalte: Ranglisten und Farbskala */
      const lx = box.x + box.w - listW; let y = box.y + 4;
      const liste = (titel, L, st, farbe) => {
        B.text({ id: 'lt:' + st, x: lx, y, w: listW, text: titel, size: sm, weight: 700, color: 'muted', st, ord: 0, ef: 'einblenden', maxLines: 1 }); y += sm * 1.7;
        L.forEach((c, i) => { const k = finde(c), vt = fz(W[c], dec, ein), vw = GS.textW(vt, lab, 700, T);
          B.text({ id: 'ln:' + st + ':' + i, x: lx, y, w: listW - vw - 16, text: B.t(k[3]), size: lab, color: 'text', st, ord: i + 1, kat: B.t(k[3]), ef: 'einblenden', dl: 0.08 * i, maxLines: 1 });
          B.text({ id: 'lv:' + st + ':' + i, x: lx + listW, y, anchor: 'end', text: vt, size: lab, weight: 700, color: farbe, st, ord: i + 1, kat: B.t(k[3]), ef: 'zaehlen', zahl: D.zahl(W[c], dec, ein), dl: 0.08 * i + 0.1 });
          B.line({ id: 'll:' + st + ':' + i, x1: lx, y1: y + lab * 1.45, x2: lx + listW, y2: y + lab * 1.45, stroke: 'line', sw: 1, st, ord: i + 1, ef: 'einblenden', role: 'tabelle' }); y += lab * 1.75; });
        if (plan) B.hebe(st, L.map((c) => 'k:' + c).concat(L.map((c) => 'kc:' + c), L.map((c) => 'kv:' + c)));
        y += 22;
      };
      if (mitL && nTop) { liste(B.t('Höchste Werte'), top, plan ? 2 : 0, 'title'); liste(B.t('Niedrigste Werte'), flop, plan ? 3 : 0, 'text'); }
      const sy = Math.max(y + 6, box.y + box.h - sm * 3.2), ns = 7, sw0 = Math.min(44, listW / ns);
      GS.range(ns).forEach((i) => B.rect({ id: 'sk:' + i, x: lx + i * sw0, y: sy, w: sw0 - 1, h: 16, fill: stufe(T.seq, 0.08 + 0.92 * i / (ns - 1)), st: 0, dim: false, ef: 'einblenden' }));
      B.text({ id: 'skl', x: lx, y: sy + 22, text: fz(lo, dec, ein), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      B.text({ id: 'skh', x: lx + ns * sw0, y: sy + 22, anchor: 'end', text: fz(hi, dec, ein), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
    }
  });

  /* ================================================================ 185 Ursache-Wirkungs-Diagramm (Fischgräte) */
  GS.modul({
    key: 'fischgraete', gruppe: 'ablauf', name: 'Ursachen eines Problems (Fischgräte)', symbol: 'pruefung',
    kurz: 'Ursachen eines Problems nach Bereichen geordnet an einer Mittelachse (Ishikawa). Die Gräten ordnen sich selbst an, Hauptursachen werden hervorgehoben, das Bild baut sich Bereich für Bereich auf.',
    felder: [{ k: 'problem', typ: 'text', label: 'Problem (rechts im Kopf)', std: '' },
      { k: 'aeste', typ: 'liste', label: 'Bereiche', sub: [{ k: 'text', typ: 'text', label: 'Bereich' }, { k: 'ursachen', typ: 'area', label: 'Ursachen, eine je Zeile (! davor = Hauptursache)' }] }],
    plaene: [['std', 'Problem, Bereich für Bereich, Hauptursachen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Hauptursachen erklären, warum Freigaben im Mittel neun Tage dauern', untertitel: 'Ursachenanalyse für lange Durchlaufzeiten bei Berechtigungsanträgen', quelle: 'Workshop mit Fachbereich und Betrieb, Beispielinhalte',
      felder: { problem: 'Freigaben dauern im Mittel neun Tage',
        aeste: [{ text: 'Menschen', ursachen: '!Freigeber oft abwesend\nVertretung ungeregelt\nRollen unklar' }, { text: 'Prozess', ursachen: '!Vier Freigabestufen\nRückfragen per E-Mail\nKeine Fristen' },
          { text: 'Werkzeug', ursachen: 'Antrag ohne Pflichtfelder\n!Kein Status sichtbar\nMedienbruch zum Zielsystem' }, { text: 'Regeln', ursachen: 'Kriterien uneinheitlich\nAusnahmen häufig' },
          { text: 'Daten', ursachen: 'Stammdaten veraltet\nRollenmodell lückenhaft' }, { text: 'Umfeld', ursachen: 'Prüfungen binden Kapazität\nUmbau der Organisation' }] }
    },
    build(g, B) {
      const T = B.T, A = B.liste('aeste').filter((a) => a.text || a.ursachen).slice(0, 8), n = A.length; if (!n) return B.warnung('Mindestens ein Bereich nötig.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', lh = sm * T.font.lh;
      const hw = Math.min(330, box.w * 0.2), hh = Math.min(210, box.h * 0.36), sy = box.y + box.h / 2, hx = box.x + box.w - hw, x0 = box.x + 4, paare = Math.ceil(n / 2), seg = (hx - x0 + 4) / (paare + 0.36), dx = seg * 0.36, catH = lab * 1.75;
      if (plan) B.schritt(1, B.t('Problem'));
      B.poly({ id: 'achse', pts: [[x0, sy], [hx - 6, sy]], stroke: 'text', sw: 5, arrow: 'end', st: plan ? 1 : 0, ord: 0, ef: 'zeichnen', dim: false, role: 'connector' });
      B.rect({ id: 'kopf', x: hx, y: sy - hh / 2, w: hw, h: hh, rx: 4, fill: 'primary', st: plan ? 1 : 0, ord: 1, ef: 'einblenden', dim: false });
      B.text({ id: 'kopft', x: hx + 16, y: sy - hh / 2 + 12, w: hw - 32, h: hh - 24, text: B.f('problem', '') || g.titel || '', size: lab, weight: 700, color: T.c.onPrimary, align: 'center', va: 'middle', st: plan ? 1 : 0, ord: 2, ef: 'einblenden', dim: false, bind: 'felder.problem' });
      const haupt = [];
      A.forEach((a, i) => {
        const oben = i % 2 === 0, p = Math.floor(i / 2), xa = hx - 40 - (paare - 1 - p) * seg, yEnd = oben ? box.y + catH : box.y + box.h - catH, xEnd = xa - dx, st = plan ? i + 2 : 0, base = { st, ord: 0, grp: 'a' + i, kat: String(a.text || '') }; if (plan) B.schritt(i + 2, String(a.text || B.t('Bereich {n}', { n: i + 1 })));
        B.line(Object.assign({ id: 'gr:' + i, x1: xa, y1: sy, x2: xEnd, y2: yEnd, stroke: 'lineStrong', sw: 3.5, ef: 'zeichnen', role: 'connector' }, base));
        const cw = Math.min(seg - 16, GS.textW(String(a.text || ''), lab, 700, T) + 36), cx = GS.clamp(xEnd - cw / 2, x0, hx - cw - 10);
        B.rect(Object.assign({ id: 'cat:' + i, x: cx, y: oben ? box.y : box.y + box.h - catH, w: cw, h: catH, rx: 3, fill: 'panel2', stroke: 'primary', sw: 2, ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'catt:' + i, x: cx, y: oben ? box.y : box.y + box.h - catH, w: cw, h: catH, text: String(a.text || ''), size: lab, weight: 700, color: 'title', align: 'center', va: 'middle', ef: 'einblenden', maxLines: 1, bind: 'felder.aeste.' + B.liste('aeste').indexOf(a) + '.text' }, base));
        const U = GS.strs(a.ursachen), m = U.length; if (!m) return;
        const yA = oben ? box.y + catH + 12 : sy + 18, yB = oben ? sy - 18 : box.y + box.h - catH - 12, sp = Math.min((yB - yA) / m, lh * 2 + 30), zeilen = sp >= lh * 2 + 12 ? 2 : 1, tw = seg - 44;
        U.forEach((u, k) => {
          const hauptU = /^\s*!/.test(u), txt = u.replace(/^\s*!\s*/, ''), ty = yA + (k + 1) * sp - 4, bx = xa - dx * Math.abs(ty - sy) / Math.abs(yEnd - sy), idb = 'u:' + i + ':' + k, b2 = Object.assign({}, base, { ord: k + 1, dl: 0.15 + 0.1 * k });
          B.line(Object.assign({ id: idb + ':l', x1: bx, y1: ty, x2: bx - tw, y2: ty, stroke: hauptU ? 'primary' : 'line', sw: hauptU ? 3 : 2, ef: 'zeichnen', role: 'connector' }, b2));
          if (hauptU) { B.circle(Object.assign({ id: idb + ':p', cx: bx, cy: ty, r: 7, fill: 'primary', ef: 'wachsen', wvon: 0 }, b2)); haupt.push(idb + ':l', idb + ':p', idb + ':t'); }
          const hT = B.mass(txt, sm, hauptU ? 700 : 400, tw - 14), nL = Math.min(zeilen, hT.lines);
          B.text(Object.assign({ id: idb + ':t', x: bx - tw, y: ty - 5 - nL * lh, w: tw - 14, text: txt, size: sm, weight: hauptU ? 700 : 400, color: hauptU ? 'title' : 'text', align: 'right', ef: 'einblenden', maxLines: zeilen }, b2));
        });
      });
      if (plan && haupt.length) { B.schritt(n + 2, B.t('Hauptursachen')); B.hebe(n + 2, haupt.concat(['kopf', 'kopft'])); }
    }
  });

  /* ================================================================ 186 Wertstrom */
  GS.modul({
    key: 'wertstrom', gruppe: 'ablauf', name: 'Wertstrom mit Bearbeitungs- und Liegezeiten', symbol: 'prozess',
    kurz: 'Prozessschritte mit Bearbeitungszeit und der Liegezeit dazwischen. Die Zeitleiste zeigt beides, der Balken darunter die wahren Anteile; Durchlaufzeit und Anteil wertschöpfender Zeit werden berechnet, der größte Engpass markiert.',
    daten: { spalten: [{ k: 'schritt', label: 'Schritt', typ: 'text' }, { k: 'bearbeitung', label: 'Bearbeitungszeit', typ: 'zahl' }, { k: 'warten', label: 'Liegezeit danach', typ: 'zahl' }] },
    felder: [{ k: 'einheit', typ: 'text', label: 'Zeiteinheit', std: 'Tage' }, F.dec, { k: 'engpass', typ: 'bool', label: 'Größte Liegezeit markieren', std: true }],
    plaene: [['schritt', 'Schritt für Schritt, dann Bilanz'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Von 23 Tagen Durchlaufzeit sind nur zwei Tage Arbeit, der Rest ist Liegezeit', untertitel: 'Kreditantrag für Geschäftskunden vom Eingang bis zur Auszahlung', quelle: 'Prozessaufnahme, Beispieldaten',
      felder: { einheit: 'Tage' },
      daten: { spalten: [{ k: 'schritt', label: 'Schritt', typ: 'text' }, { k: 'bearbeitung', label: 'Bearbeitung', typ: 'zahl' }, { k: 'warten', label: 'Liegezeit danach', typ: 'zahl' }],
        zeilen: [['Antrag erfassen', 0.2, 2], ['Unterlagen prüfen', 0.5, 4], ['Bonität bewerten', 0.4, 3], ['Im Gremium entscheiden', 0.3, 9], ['Vertrag erstellen', 0.4, 3], ['Auszahlen', 0.2, '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen().filter((r) => !leer(r.schritt)), n = rows.length, ein = B.f('einheit', B.t('Tage')), box = B.box, lab = B.fs('label'), sm = B.fs('klein'); if (n < 2) return B.warnung('Mindestens zwei Schritte nötig.');
      /* die Liegezeit nach dem letzten Schritt gibt es nicht; jede andere leere Zeit ist eine Lücke, zählt in keiner Summe mit und erscheint als Strich */
      const zP = rows.map((r) => GS.zahlLesen(r.bearbeitung)), zW = rows.map((r, i) => (i === n - 1 ? 0 : GS.zahlLesen(r.warten))), zAll = zP.concat(zW), hatP = zP.map((v) => v != null && v >= 0), hatW = zW.map((v) => v != null && v >= 0);
      B.luecke(zAll.filter((v) => v == null).length); D.meldeNegative(B, zAll.filter((v) => v < 0).length);
      const P = rows.map((r) => Math.max(0, GS.num(r.bearbeitung))), Wt = rows.map((r, i) => (i === n - 1 ? 0 : Math.max(0, GS.num(r.warten)))), sumP = GS.sum(P), sumW = GS.sum(Wt), tot = sumP + sumW || 1, dec = D.dec(B, P.concat(Wt));
      const wi = B.fb('engpass', true) && sumW > 0 ? Wt.indexOf(GS.max(Wt)) : -1, plan = B.plan === 'schritt', stB = plan ? n + 1 : 0;
      const sw = Math.min(390, box.w * 0.24), fw = box.w - sw - 36, cell = fw / n, bw = Math.min(cell * 0.7, 250), bxh = Math.min(190, box.h * 0.29), by = box.y + 6, barH = 44, barY = box.y + box.h - barH - sm * 1.7, tL = Math.min(by + bxh + (barY - by - bxh) * 0.52, barY - sm * 4.6), tH = tL - 50;
      const fv = (v) => dauer(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : dec, ein), fvD = (v) => dauerDativ(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : dec, ein);
      const xc = (i) => box.x + cell * (i + 0.5), pts = [];
      rows.forEach((r, i) => {
        const st = plan ? i + 1 : 0, x = xc(i) - bw / 2, nm = String(r.schritt), base = { st, ord: 0, kat: nm, tip: GS.tip(nm, [B.t('Bearbeitung: {v}', { v: hatP[i] ? fv(P[i]) : '–' })].concat(i < n - 1 ? [B.t('Liegezeit danach: {v}', { v: hatW[i] ? fv(Wt[i]) : '–' })] : [])) }; if (plan) B.schritt(i + 1, nm);
        B.rect(Object.assign({ id: 'b:' + i, x, y: by, w: bw, h: bxh, rx: 4, fill: 'panel2', stroke: 'primary', sw: 2, ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'bn:' + i, x: x + 10, y: by + 8, w: bw - 20, h: bxh - 16, text: nm, size: lab, weight: 700, color: 'title', align: 'center', va: 'middle', ef: 'einblenden', maxLines: 3, bind: D.cellBind(r, B, 'schritt') }, base));
        /* Zeitleiste: Bearbeitung unten, Liegezeit oben */
        B.line(Object.assign({ id: 'tp:' + i, x1: x, y1: tL, x2: x + bw, y2: tL, stroke: 'primary', sw: 5, ef: 'aufdecken', ori: 'links', dl: 0.2 }, base));
        B.text(Object.assign({ id: 'tpv:' + i, x: xc(i), y: tL + 10, anchor: 'middle', text: hatP[i] ? fv(P[i]) : '–', size: sm, weight: 700, color: GS.textFarbe(T.c.primary, T), ef: 'einblenden', dl: 0.3, bind: D.cellBind(r, B, 'bearbeitung') }, base));
        if (i < n - 1) {
          const eng = i === wi, gx0 = x + bw, gx1 = xc(i + 1) - bw / 2, gm = (gx0 + gx1) / 2, b2 = Object.assign({}, base, { ord: 1, dl: 0.35 });
          B.poly(Object.assign({ id: 'pf:' + i, pts: [[gx0 + 6, by + bxh / 2], [gx1 - 6, by + bxh / 2]], stroke: 'lineStrong', sw: 3, arrow: 'end', ef: 'zeichnen', role: 'connector' }, b2));
          B.poly(Object.assign({ id: 'lg:' + i, pts: [[gm, by + bxh / 2 - 44], [gm + 16, by + bxh / 2 - 14], [gm - 16, by + bxh / 2 - 14]], fill: eng ? T.c.neg : T.c.compare, stroke: null, ef: 'einblenden' }, b2));
          B.poly(Object.assign({ id: 'tv:' + i, pts: [[x + bw, tL], [x + bw, tH], [gx1, tH], [gx1, tL]], stroke: eng ? T.c.neg : 'lineStrong', sw: eng ? 5 : 3, ef: 'zeichnen' }, b2));
          B.text(Object.assign({ id: 'twv:' + i, x: gm, y: tH - sm * 1.5, anchor: 'middle', text: hatW[i] ? fv(Wt[i]) : '–', size: sm, weight: eng ? 700 : 400, color: eng ? 'negText' : 'muted', ef: 'einblenden', dl: 0.45, bind: D.cellBind(r, B, 'warten') }, b2));
          if (eng) B.text(Object.assign({ id: 'eng', x: gm, y: tH - sm * 2.9, anchor: 'middle', text: B.t('Engpass'), size: sm, weight: 700, color: 'negText', ef: 'einblenden', dl: 0.5 }, b2));
          void pts;
        }
      });
      /* maßstäblicher Balken */
      B.text({ id: 'mt', x: box.x, y: barY - sm * 1.6, text: B.t('Zeitanteile maßstäblich: Bearbeitung und Liegezeit'), size: sm, color: 'muted', st: stB, ord: 0, ef: 'einblenden' });
      let x = box.x;
      rows.forEach((r, i) => { [[P[i], 'p', T.c.primary, B.t('Bearbeitung {s}', { s: String(r.schritt) })], [Wt[i], 'w', i === wi ? T.c.neg : T.c.compare, B.t('Liegezeit nach {s}', { s: String(r.schritt) })]].forEach(([v, k, col, nm]) => { if (v <= 0) return; const w = fw * v / tot;
        B.rect({ id: 'm' + k + ':' + i, x, y: barY, w: Math.max(1.5, w - 1), h: barH, fill: col, st: stB, ord: i + 1, ef: 'wachsen', ori: 'links', dl: 0.05 * i, tip: GS.tip(nm, [fv(v), B.t('{p} der Durchlaufzeit', { p: pz(v / tot) })]) }); x += w; }); });
      B.text({ id: 'm0', x: box.x, y: barY + barH + 6, text: B.t('Eingang'), size: sm, color: 'muted', st: stB, ord: 0, ef: 'einblenden' });
      B.text({ id: 'm1', x: box.x + fw, y: barY + barH + 6, anchor: 'end', text: B.t('nach {v}', { v: fvD(tot) }), size: sm, color: 'muted', st: stB, ord: 0, ef: 'einblenden' });
      /* Bilanz rechts (letzter Schritt im Plan „Schritt für Schritt, dann Bilanz“) */
      if (plan) B.schritt(stB, B.t('Bilanz'));
      const kx = box.x + box.w - sw, big = B.fs(GS.FS.zahl); let ky = box.y + 6;
      [[B.t('Durchlaufzeit'), fv(tot), 'title', undefined], [B.t('davon Bearbeitung'), fv(sumP), 'title', undefined], [B.t('Anteil wertschöpfender Zeit'), pz(sumP / tot), sumP / tot < 0.25 ? 'negText' : 'posText', { wert: sumP / tot * 100, dec: sumP / tot < 0.1 ? 1 : 0, suffix: GS.einheitSuffix('%') }]].forEach((q, i) => {
        B.text({ id: 'kt:' + i, x: kx, y: ky, w: sw, text: q[0], size: sm, color: 'muted', st: stB, ord: i, ef: 'einblenden', maxLines: 1 }); ky += sm * 1.4;
        const t = B.text({ id: 'kv:' + i, x: kx, y: ky, w: sw, text: q[1], size: big, weight: 700, color: q[2], st: stB, ord: i, ef: q[3] ? 'zaehlen' : 'einblenden', zahl: q[3], maxLines: 1, min: 34 }); ky = t.y + t.h + 20; });
      B.line({ id: 'kl', x1: kx - 18, y1: box.y, x2: kx - 18, y2: ky - 14, stroke: 'line', sw: 1.5, st: stB, ord: 0, ef: 'einblenden', role: 'tabelle' });
    }
  });

  /* ================================================================ 187 Durchlaufzeiten als Punktwolke */
  GS.modul({
    key: 'durchlaufzeit', gruppe: 'plan', name: 'Durchlaufzeiten einzelner Vorgänge (Punktwolke)', symbol: 'frist',
    kurz: 'Jeder abgeschlossene Vorgang als Punkt nach Abschlusszeitraum und Dauer. Die Linien bei 50, 85 und 95 Prozent ergeben belastbare Zusagen („85 % sind in 12 Tagen fertig“), benannte Vorgänge über der zweithöchsten Linie werden als Ausreißer beschriftet.',
    daten: { spalten: [{ k: 'zeitraum', label: 'Abschluss (Zeitraum)', typ: 'text' }, { k: 'dauer', label: 'Dauer', typ: 'zahl' }, { k: 'name', label: 'Bezeichnung (optional)', typ: 'text' }], pflicht: ['dauer'] },
    felder: [{ k: 'einheit', typ: 'text', label: 'Einheit der Dauer', std: 'Tage' }, { k: 'perzentile', typ: 'text', label: 'Linien bei Prozent', std: '50;85;95' }, { k: 'ausreisser', typ: 'bool', label: 'Ausreißer beschriften', std: true }],
    plaene: [['std', 'Vorgänge, Zusagen, Ausreißer'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Wir können 85 % der Anfragen in zehn Tagen zusagen, drei Ausreißer brauchen Klärung', untertitel: 'Dauer abgeschlossener Änderungsanfragen je Kalenderwoche in Tagen', quelle: 'Ticketsystem, Beispieldaten',
      felder: { einheit: 'Tage' },
      daten: { spalten: [{ k: 'zeitraum', label: 'Woche', typ: 'text' }, { k: 'dauer', label: 'Dauer in Tagen', typ: 'zahl' }, { k: 'name', label: 'Bezeichnung', typ: 'text' }],
        zeilen: [['Woche 36', 3, ''], ['Woche 36', 6, ''], ['Woche 36', 4, ''], ['Woche 36', 9, ''], ['Woche 36', 2, ''], ['Woche 37', 5, ''], ['Woche 37', 7, ''], ['Woche 37', 21, 'Schnittstelle Meldewesen'], ['Woche 37', 4, ''], ['Woche 37', 3, ''], ['Woche 37', 8, ''],
          ['Woche 38', 6, ''], ['Woche 38', 2, ''], ['Woche 38', 10, ''], ['Woche 38', 5, ''], ['Woche 38', 4, ''], ['Woche 39', 7, ''], ['Woche 39', 3, ''], ['Woche 39', 11, ''], ['Woche 39', 5, ''], ['Woche 39', 26, 'Umbau Rollenmodell'], ['Woche 39', 6, ''],
          ['Woche 40', 4, ''], ['Woche 40', 8, ''], ['Woche 40', 3, ''], ['Woche 40', 6, ''], ['Woche 40', 9, ''], ['Woche 41', 5, ''], ['Woche 41', 2, ''], ['Woche 41', 7, ''], ['Woche 41', 18, 'Neuer Dienstleister'], ['Woche 41', 4, ''], ['Woche 41', 6, ''],
          ['Woche 42', 3, ''], ['Woche 42', 5, ''], ['Woche 42', 8, ''], ['Woche 42', 4, ''], ['Woche 42', 11, ''], ['Woche 42', 6, '']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), n = rows.length, ein = B.f('einheit', B.t('Tage')), box = B.box, lab = B.fs('label'), sm = B.fs('klein'); if (n < 3) return B.warnung('Mindestens drei Vorgänge nötig.');
      const V = rows.map((r) => GS.num(r.dauer)), sortiert = V.slice().sort((a, b) => a - b), per = (p) => sortiert[GS.clamp(Math.ceil(p / 100 * n) - 1, 0, n - 1)];
      const PZ = GS.nums(B.f('perzentile', '50;85;95')).filter((p) => p > 0 && p < 100).sort((a, b) => a - b).slice(0, 4), grenz = PZ.map(per), pMax = PZ.length ? grenz[grenz.length - 1] : Infinity, p85 = PZ.length > 1 ? grenz[grenz.length - 2] : pMax;
      const kats = []; rows.forEach((r) => { const k = String(r.zeitraum == null ? '' : r.zeitraum); if (!kats.includes(k)) kats.push(k); });
      const [, hi] = GS.nice(0, GS.max(V) * 1.06, 6), ticks = GS.ticks(0, hi, 6), tickW = GS.max(ticks.map((t) => GS.textW(GS.fmt(t), sm, 400, T))) + 24, plan = B.plan === 'std';
      const endW = PZ.length ? Math.min(box.w * 0.27, GS.max(PZ.map((p, i) => GS.textW(B.t('{p} % in höchstens {v}', { p: GS.fmt(p), v: dauerDativ(grenz[i], 0, ein) }), sm, 700, T))) + 28) : 20;
      const x0 = box.x + tickW, x1 = box.x + box.w - endW, top = box.y + sm * 1.9, bot = box.y + box.h - lab * 2, ysk = GS.lin(0, hi, bot, top), band = GS.band(kats.length, x0, x1, 0.12, 0.06);
      if (plan) [B.t('Abgeschlossene Vorgänge')].concat(PZ.length ? [B.t('Zusagen'), B.t('Ausreißer')] : []).forEach((t, i) => B.schritt(i + 1, t));
      GS.achsTitel(B, B.t('Dauer in {e}', { e: einDativ(ein) }), box.x, box.y, { id: 'ytitel' });
      ticks.forEach((t, i) => B.line({ id: 'gr:' + i, role: 'achse', x1: x0, y1: ysk(t), x2: x1, y2: ysk(t), stroke: 'line', sw: 1, st: 0, dim: false, ef: 'einblenden' }));
      GS.wertAchse(B, ysk, x0, ticks, { marke: false });
      B.line({ id: 'basis', role: 'achse', x1: x0, y1: bot, x2: x1, y2: bot, stroke: 'achse', sw: 2, st: 0, dim: false, ef: 'einblenden' });
      GS.katAchse(B, kats, band, bot, { maxLines: 1 });
      const je = {}, belegt = [];
      rows.forEach((r, i) => {
        const k = kats.indexOf(String(r.zeitraum == null ? '' : r.zeitraum)), j = je[k] = (je[k] || 0) + 1, anz = rows.filter((q) => String(q.zeitraum == null ? '' : q.zeitraum) === kats[k]).length;
        const px = band.pos(k) + band.bw * (anz > 1 ? 0.12 + 0.76 * (j - 1) / (anz - 1) : 0.5), py = ysk(V[i]), aus = V[i] > pMax, hoch = V[i] > p85, nm = String(r.name || '');
        const base = { st: plan ? 1 : 0, ord: k + j * 0.01, kat: kats[k], tip: GS.tip(nm || B.t('Vorgang {n}', { n: i + 1 }), [kats[k], fz(V[i], null, ein), aus ? B.t('über der höchsten Linie') : '']) };
        B.circle(Object.assign({ id: 'p:' + i, cx: px, cy: py, r: aus ? 11 : 8, fill: aus ? T.c.neg : hoch ? T.series[1] : T.c.primary, stroke: 'bg', sw: 2, ef: 'wachsen', wvon: 0, dl: 0.5 * i / n, bind: D.cellBind(r, B, 'dauer') }, base));
        belegt.push({ x: px - 12, y: py - 12, w: 24, h: 24 });
      });
      const ends = [];
      PZ.forEach((p, i) => { const y = ysk(grenz[i]), st = plan ? 2 : 0;
        B.line({ id: 'pl:' + i, x1: x0, y1: y, x2: x1 + 6, y2: y, stroke: 'text', sw: i === PZ.length - 2 || PZ.length === 1 ? 3 : 2, dash: 'fein', st, ord: i, ef: 'zeichnen', dim: false });
        ends.push({ p, v: grenz[i], y, cy: y, h: sm * 1.4, i, st }); });
      stapeln(ends, top, bot);
      ends.forEach((e) => B.text({ id: 'pt:' + e.i, x: x1 + 14, y: e.y, vAnchor: 'middle', w: endW - 14, text: B.t('{p} % in höchstens {v}', { p: GS.fmt(e.p), v: dauerDativ(e.v, 0, ein) }), size: sm, weight: e.i === PZ.length - 2 || PZ.length === 1 ? 700 : 400, color: 'text', st: e.st, ord: e.i, ef: 'einblenden', dl: 0.3, dim: false, maxLines: 2, tip: GS.tip(B.t('{p}. Perzentil', { p: GS.fmt(e.p) }), [B.t('{p} % der Vorgänge dauerten höchstens {v}', { p: GS.fmt(e.p), v: dauer(e.v, 0, ein) })]) }));
      if (B.fb('ausreisser', true) && PZ.length) rows.forEach((r, i) => { if (V[i] <= p85 || !r.name) return; const el = belegt[i], px = el.x + 12, py = el.y + 12, tw = GS.textW(String(r.name), sm, 700, T) + 4, kd = S.platziere(belegt, S.umMarke(px, py, 11, tw, sm * 1.25, ['r', 'l', 'o', 'u']), { x: x0, y: top - sm, w: x1 - x0, h: bot - top + sm });
        B.text({ id: 'at:' + i, x: kd.x, y: kd.y, text: String(r.name), size: sm, weight: 700, color: V[i] > pMax ? 'negText' : 'text', fill: 'bg', st: plan ? 3 : 0, ord: i, ef: 'einblenden', bind: D.cellBind(r, B, 'name') }); });
      void lab;
    }
  });

  /* ================================================================ 188 Fehlerbaum */
  GS.modul({
    key: 'fehlerbaum', gruppe: 'risiko', name: 'Fehlerbaum mit UND- und ODER-Verknüpfung', symbol: 'risiko',
    kurz: 'Wie Einzelursachen über UND und ODER zum unerwünschten Ereignis führen. Die Wahrscheinlichkeiten der Basisereignisse werden nach oben durchgerechnet, der stärkste Treiber wird hervorgehoben.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Ereignisse', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Ereignis' }, { k: 'eltern', typ: 'text', label: 'Führt zu (Kennung, leer = oberstes Ereignis)' },
      { k: 'art', typ: 'auswahl', label: 'Verknüpfung der Ursachen', opt: [['oder', 'ODER: eine Ursache genügt'], ['und', 'UND: alle Ursachen nötig'], ['basis', 'Basisereignis ohne Ursachen']] }, { k: 'p', typ: 'zahl', label: 'Wahrscheinlichkeit pro Jahr in % (nur Basisereignis)' }] },
      { k: 'treiber', typ: 'bool', label: 'Stärksten Treiber hervorheben', std: true }],
    plaene: [['std', 'Ebene für Ebene, dann stärkster Treiber'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Ausfall des Zahlungsverkehrs hängt vor allem an der Stromversorgung des Rechenzentrums', untertitel: 'Fehlerbaum mit Wahrscheinlichkeit pro Jahr, aus den Basisereignissen berechnet', quelle: 'Risikoanalyse Betrieb, Beispieldaten',
      felder: { knoten: [{ id: 'T', text: 'Zahlungsverkehr fällt länger als vier Stunden aus', eltern: '', art: 'oder' },
        { id: 'A', text: 'Beide Rechenzentren nicht verfügbar', eltern: 'T', art: 'und' }, { id: 'B', text: 'Kernanwendung gestört', eltern: 'T', art: 'oder' },
        { id: 'A1', text: 'Hauptstandort ohne Strom', eltern: 'A', art: 'basis', p: 6 }, { id: 'A2', text: 'Umschaltung scheitert', eltern: 'A', art: 'basis', p: 12 },
        { id: 'B1', text: 'Fehlerhafte Softwareänderung', eltern: 'B', art: 'basis', p: 0.4 }, { id: 'B2', text: 'Datenbank beschädigt und Rücksicherung scheitert', eltern: 'B', art: 'und' },
        { id: 'B21', text: 'Datenbank beschädigt', eltern: 'B2', art: 'basis', p: 3 }, { id: 'B22', text: 'Rücksicherung unbrauchbar', eltern: 'B2', art: 'basis', p: 5 }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('knoten').filter((k) => k.id && k.text), box = B.box, sm = B.fs('klein'), lh = sm * T.font.lh; if (!L.length) return B.warnung('Mindestens ein Ereignis nötig.');
      const N = {}; L.forEach((k, i) => { N[String(k.id)] = { k, i, id: String(k.id), kinder: [] }; });
      const wurzeln = []; Object.values(N).forEach((nd) => { const e = String(nd.k.eltern || ''); if (e && N[e] && e !== nd.id) N[e].kinder.push(nd); else wurzeln.push(nd); });
      const root = wurzeln[0]; if (wurzeln.length > 1) B.warnung('Mehrere Ereignisse ohne „Führt zu“: gezeigt wird der Baum unter „{t}“.', { t: root.k.text });
      let blatt = 0, tief = 0; const besucht = new Set();
      const setze = (nd, d) => { if (besucht.has(nd.id)) { nd.kinder = []; } besucht.add(nd.id); nd.d = d; tief = Math.max(tief, d); if (!nd.kinder.length) { nd.sx = blatt++; nd.p = GS.clamp(GS.num(nd.k.p) / 100, 0, 1); nd.basis = true; return; }
        nd.kinder.forEach((c) => setze(c, d + 1)); nd.sx = GS.sum(nd.kinder.map((c) => c.sx)) / nd.kinder.length; nd.und = String(nd.k.art) === 'und';
        nd.p = nd.und ? nd.kinder.reduce((a, c) => a * c.p, 1) : 1 - nd.kinder.reduce((a, c) => a * (1 - c.p), 1); };
      setze(root, 0);
      const pf = (p) => (p <= 0 ? pc(0, 0) : p >= 0.1 ? pc(p * 100, 0) : p >= 0.01 ? pc(Math.round(p * 1000) / 10) : p >= 0.001 ? pc(p * 100, 2) : B.t('1 zu {n}', { n: GS.fmt(Math.round(1 / p), 0) }));
      const fussH = sm * 2, slot = box.w / blatt, bw = Math.min(290, slot - 18), gh = 54, gw = 62, ebenen = tief + 1, hoehe = (z) => lh * z + lh * 1.25 + 22, platz = (z) => (box.h - fussH - ebenen * hoehe(z) - tief * gh) / Math.max(1, tief);
      const zeilen = platz(3) >= 22 ? 3 : 2, bh = hoehe(zeilen), gap = GS.clamp(platz(zeilen), 10, 90), y0 = box.y + Math.max(0, (box.h - fussH - ebenen * bh - tief * (gh + gap)) / 2);
      const X = (nd) => box.x + slot * (nd.sx + 0.5), Y = (nd) => y0 + nd.d * (bh + gh + gap), plan = B.plan === 'std';
      /* stärkster Treiber: bei ODER die wahrscheinlichste Ursache, bei UND alle */
      const krit = new Set(); const folge = (nd) => { krit.add(nd.id); if (!nd.kinder.length) return; if (nd.und) nd.kinder.forEach(folge); else folge(nd.kinder.slice().sort((a, b) => b.p - a.p)[0]); };
      const mitT = B.fb('treiber', true); if (mitT) folge(root);
      if (plan) { GS.range(ebenen).forEach((d) => B.schritt(d + 1, d === 0 ? B.t('Unerwünschtes Ereignis') : B.t('Ursachen, Ebene {n}', { n: d }))); if (mitT) B.schritt(ebenen + 1, B.t('Stärkster Treiber')); }
      const hebeIds = [];
      const zeichne = (nd) => {
        const x = X(nd), y = Y(nd), st = plan ? nd.d + 1 : 0, kr = krit.has(nd.id), base = { st, ord: nd.sx, kat: String(nd.k.text), tip: GS.tip(String(nd.k.text), [B.t('Wahrscheinlichkeit pro Jahr: {p}', { p: pf(nd.p) }), nd.basis ? B.t('Basisereignis') : nd.und ? B.t('UND: alle {n} Ursachen müssen eintreten', { n: nd.kinder.length }) : B.t('ODER: eine von {n} Ursachen genügt', { n: nd.kinder.length })].concat(kr ? [B.t('auf dem Pfad des stärksten Treibers')] : [])) };
        B.rect(Object.assign({ id: 'n:' + nd.id, x: x - bw / 2, y, w: bw, h: bh, rx: nd.basis ? bh / 2 : 3, fill: nd.d === 0 ? 'primary' : 'panel2', stroke: nd.d === 0 ? null : (nd.basis ? 'lineStrong' : 'primary'), sw: 2, ef: 'einblenden' }, base));
        const tc = nd.d === 0 ? T.c.onPrimary : T.c.text, pad = nd.basis ? Math.min(34, bw * 0.12) : 12;
        B.text(Object.assign({ id: 'nt:' + nd.id, x: x - bw / 2 + pad, y: y + 8, w: bw - 2 * pad, h: lh * zeilen, text: String(nd.k.text), size: sm, color: tc, align: 'center', va: 'middle', ef: 'einblenden', maxLines: zeilen, bind: 'felder.knoten.' + B.liste('knoten').indexOf(nd.k) + '.text' }, base));
        B.text(Object.assign({ id: 'np:' + nd.id, x: x - bw / 2 + pad, y: y + 10 + lh * zeilen, w: bw - 2 * pad, text: pf(nd.p), size: sm, weight: 700, color: nd.d === 0 ? T.c.onPrimary : (nd.basis ? 'text' : 'title'), align: 'center', ef: 'einblenden', dl: 0.2, maxLines: 1 }, base));
        if (kr) hebeIds.push('n:' + nd.id, 'nt:' + nd.id, 'np:' + nd.id);
        if (!nd.kinder.length) return;
        const gy = y + bh + 4, gb = gy + gh - 8, l = x - gw / 2, r = x + gw / 2, b1 = Object.assign({}, base, { ord: nd.sx + 0.1, dl: 0.25 });
        const segs = nd.und ? [['M', l, gb], ['L', l, gy + gh * 0.42], ['C', l, gy - 2, r, gy - 2, r, gy + gh * 0.42], ['L', r, gb], ['Z']]
          : [['M', l, gb], ['C', l, gy + gh * 0.3, x - gw * 0.2, gy + 4, x, gy], ['C', x + gw * 0.2, gy + 4, r, gy + gh * 0.3, r, gb], ['C', x + gw * 0.22, gb - 11, x - gw * 0.22, gb - 11, l, gb], ['Z']];
        B.path(Object.assign({ id: 'g:' + nd.id, segs, fill: 'bg', stroke: 'text', sw: 2.5, ef: 'einblenden' }, b1));
        B.text(Object.assign({ id: 'gt:' + nd.id, x: l, y: gy + (nd.und ? 8 : 13), w: gw, h: gh - 22, text: nd.und ? '&' : '≥1', size: sm, weight: 700, color: 'text', align: 'center', va: 'middle', ef: 'einblenden', maxLines: 1 }, b1));
        if (kr) hebeIds.push('g:' + nd.id, 'gt:' + nd.id);
        nd.kinder.forEach((c) => { const cx = X(c), cy = Y(c), my = gb + (cy - gb) / 2, ck = kr && krit.has(c.id);
          B.poly({ id: 'e:' + c.id, pts: [[x, gb - (nd.und ? 0 : 7)], [x, my], [cx, my], [cx, cy]], stroke: 'lineStrong', sw: 2.5, st: plan ? c.d + 1 : 0, ord: c.sx - 0.1, ef: 'zeichnen', role: 'connector' });
          if (ck) { B.poly({ id: 'ek:' + c.id, pts: [[x, gb - (nd.und ? 0 : 7)], [x, my], [cx, my], [cx, cy]], stroke: T.c.neg, sw: 5, st: plan ? ebenen + 1 : 0, ord: c.sx, ef: 'zeichnen', role: 'connector' }); hebeIds.push('ek:' + c.id); }
          zeichne(c); });
      };
      zeichne(root);
      if (plan && mitT) B.hebe(ebenen + 1, hebeIds);
      B.text({ id: 'fuss', x: box.x, y: box.y + box.h - sm * 1.3, w: box.w, text: mitT ? B.t('& = alle Ursachen müssen eintreten  ·  ≥1 = eine Ursache genügt  ·  abgerundet = Basisereignis  ·  rot = stärkster Treiber') : B.t('& = alle Ursachen müssen eintreten  ·  ≥1 = eine Ursache genügt  ·  abgerundet = Basisereignis'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden', maxLines: 1 });
    }
  });

  /* ================================================================ 189 Wardley-Karte */
  const PHASEN = ['Neuland', 'Maßanfertigung', 'Produkt', 'Massenware'];
  GS.modul({
    key: 'wardley', gruppe: 'strategie', name: 'Wertkette nach Reifegrad (Wardley-Karte)', symbol: 'strategie',
    kurz: 'Bausteine der Wertschöpfung nach Sichtbarkeit für den Kunden und Reifegrad von Neuland bis Massenware. Abhängigkeiten als Linien, erwartete Entwicklung als Pfeil: zeigt, was selbst zu bauen, zu kaufen oder auszulagern ist.',
    felder: [{ k: 'komponenten', typ: 'liste', label: 'Bausteine', sub: [{ k: 'name', typ: 'text', label: 'Baustein' }, { k: 'sichtbarkeit', typ: 'zahl', label: 'Sichtbarkeit für den Kunden (0 bis 100)' }, { k: 'reife', typ: 'zahl', label: 'Reifegrad (0 Neuland bis 100 Massenware)' }, { k: 'nach', typ: 'zahl', label: 'Erwarteter Reifegrad (optional)' }, { k: 'braucht', typ: 'text', label: 'Braucht (Bausteine mit ; getrennt)' }] },
      { k: 'hebe', typ: 'text', label: 'Baustein hervorheben', std: '' }, { k: 'yOben', typ: 'text', label: 'Beschriftung oben', std: 'sichtbar für den Kunden' }, { k: 'yUnten', typ: 'text', label: 'Beschriftung unten', std: 'unsichtbar' }],
    plaene: [['std', 'Wertkette, dann Bewegung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Beratungslogik bleibt unser Unterschied, Rechenleistung und Identität kaufen wir zu', untertitel: 'Wertkette der digitalen Anlageberatung nach Sichtbarkeit und Reifegrad', quelle: 'Strategieworkshop, Beispielinhalte',
      felder: { hebe: 'Beratungslogik', komponenten: [{ name: 'Anlageberatung online', sichtbarkeit: 96, reife: 58, braucht: 'Beratungslogik; Kundenportal' }, { name: 'Kundenportal', sichtbarkeit: 78, reife: 66, braucht: 'Identitätsprüfung; Depotführung' },
        { name: 'Beratungslogik', sichtbarkeit: 70, reife: 22, nach: 42, braucht: 'Kundendaten; Marktdaten' }, { name: 'Identitätsprüfung', sichtbarkeit: 52, reife: 70, nach: 90, braucht: '' }, { name: 'Depotführung', sichtbarkeit: 46, reife: 80, braucht: 'Rechenleistung' },
        { name: 'Kundendaten', sichtbarkeit: 34, reife: 40, nach: 58, braucht: 'Rechenleistung' }, { name: 'Marktdaten', sichtbarkeit: 26, reife: 84, braucht: '' }, { name: 'Rechenleistung', sichtbarkeit: 8, reife: 94, braucht: '' }] }
    },
    build(g, B) {
      const T = B.T, K = B.liste('komponenten').filter((k) => k.name), box = B.box, lab = B.fs('label'), sm = B.fs('klein'); if (!K.length) return B.warnung('Mindestens ein Baustein nötig.');
      const yw = Math.min(190, box.w * 0.11), x0 = box.x + yw, x1 = box.x + box.w - 16, top = box.y + 10, bot = box.y + box.h - lab * 1.9 - sm * 1.5, xsk = GS.lin(0, 100, x0 + 24, x1 - 24), ysk = GS.lin(0, 100, bot - 22, top + 22), plan = B.plan === 'std';
      if (plan) { B.schritt(1, B.t('Wertkette')); if (K.some((k) => !leer(k.nach))) B.schritt(2, B.t('Erwartete Entwicklung')); }
      B.poly({ id: 'ya', role: 'achse', pts: [[x0, bot], [x0, top]], stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, ef: 'einblenden' });
      B.poly({ id: 'xa', role: 'achse', pts: [[x0, bot], [x1, bot]], stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, ef: 'einblenden' });
      B.text({ id: 'yo', role: 'achse', x: box.x, y: top, w: yw - 14, text: B.f('yOben', B.t('sichtbar für den Kunden')), size: sm, color: 'muted', align: 'right', st: 0, dim: false, ef: 'einblenden', maxLines: 3 });
      const tu = B.mass(B.f('yUnten', B.t('unsichtbar')), sm, 400, yw - 14);
      B.text({ id: 'yu', role: 'achse', x: box.x, y: bot - tu.h, w: yw - 14, text: B.f('yUnten', B.t('unsichtbar')), size: sm, color: 'muted', align: 'right', st: 0, dim: false, ef: 'einblenden', maxLines: 3 });
      PHASEN.forEach((p, i) => { const xa = x0 + (x1 - x0) * i / 4, xb = x0 + (x1 - x0) * (i + 1) / 4;
        if (i) B.line({ id: 'ph:' + i, role: 'achse', x1: xa, y1: top, x2: xa, y2: bot, stroke: 'line', sw: 2, dash: 'fein', st: 0, dim: false, ef: 'einblenden' });
        B.text({ id: 'pht:' + i, role: 'achse', x: xa, y: bot + 12, w: xb - xa, text: B.t(p), size: lab, weight: 700, color: 'muted', align: 'center', st: 0, dim: false, ef: 'einblenden', maxLines: 1 }); });
      B.text({ id: 'xt', role: 'achse', x: x1, y: bot + 12 + lab * 1.5, anchor: 'end', text: B.t('Reifegrad: je weiter rechts, desto austauschbarer'), size: sm, color: 'muted', st: 0, dim: false, ef: 'einblenden' });
      const P = {}; K.forEach((k, i) => { P[String(k.name)] = { k, i, x: xsk(GS.clamp(GS.num(k.reife), 0, 100)), y: ysk(GS.clamp(GS.num(k.sichtbarkeit), 0, 100)) }; });
      const hebe = P[String(B.f('hebe', ''))] ? String(B.f('hebe', '')) : '', r = 12, st1 = plan ? 1 : 0, st2 = plan ? 2 : 0;
      K.forEach((k, i) => GS.strs(k.braucht).forEach((nm, j) => { const a = P[String(k.name)], b = P[nm]; if (!b) return B.warnung('„{a}“ braucht „{b}“, den Baustein gibt es nicht.', { a: k.name, b: nm });
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d;
        B.line({ id: 'd:' + i + ':' + j, x1: a.x + ux * r, y1: a.y + uy * r, x2: b.x - ux * r, y2: b.y - uy * r, stroke: 'lineStrong', sw: 2, st: st1, ord: i, ef: 'zeichnen', dl: 0.3, role: 'connector' }); }));
      const belegt = K.map((k) => { const p = P[String(k.name)]; return { x: p.x - r - 3, y: p.y - r - 3, w: 2 * r + 6, h: 2 * r + 6 }; }), bereich = { x: x0 + 4, y: top, w: x1 - x0 - 4, h: bot - top - 4 };
      K.forEach((k, i) => { if (leer(k.nach)) return; const p = P[String(k.name)], zx = xsk(GS.clamp(GS.num(k.nach), 0, 100)); if (Math.abs(zx - p.x) < r * 2.5) return; const dir = Math.sign(zx - p.x);
        belegt.push({ x: Math.min(p.x, zx), y: p.y - r - 3, w: Math.abs(zx - p.x) + r, h: 2 * r + 6 });
        B.poly({ id: 'bw:' + i, pts: [[p.x + dir * (r + 4), p.y], [zx - dir * (r + 2), p.y]], stroke: T.c.neg, sw: 3, dash: 'fein', arrow: 'end', st: st2, ord: i, ef: 'zeichnen', role: 'connector' });
        B.circle({ id: 'bz:' + i, cx: zx, cy: p.y, r, fill: 'bg', stroke: T.c.neg, sw: 2.5, dash: 'fein', st: st2, ord: i + 0.1, ef: 'einblenden', dl: 0.4, tip: GS.tip(String(k.name), [B.t('erwartet: {p}', { p: B.t(PHASEN[GS.clamp(Math.floor(GS.num(k.nach) / 25), 0, 3)]) })]) }); });
      K.forEach((k, i) => {
        const p = P[String(k.name)], nm = String(k.name), hl = hebe === nm, base = { st: st1, ord: i, kat: nm, tip: GS.tip(nm, [B.t('Reifegrad: {p}', { p: B.t(PHASEN[GS.clamp(Math.floor(GS.num(k.reife) / 25), 0, 3)]) }), B.t('Sichtbarkeit: {v} von 100', { v: GS.fmt(GS.num(k.sichtbarkeit), 0) })].concat(GS.strs(k.braucht).length ? [B.t('braucht: {b}', { b: GS.strs(k.braucht).join(', ') })] : [])) };
        B.circle(Object.assign({ id: 'k:' + i, cx: p.x, cy: p.y, r: hl ? r + 3 : r, fill: hl ? 'primary' : 'bg', stroke: hl ? 'primary' : 'text', sw: 3, ef: 'wachsen', wvon: 0, dl: 0.06 * i }, base));
        const tw = GS.textW(nm, sm, hl ? 700 : 400, T) + 4, kd = S.platziere(belegt, S.umMarke(p.x, p.y, r + 2, tw, sm * 1.25, ['r', 'o', 'l', 'u']), bereich);
        B.text(Object.assign({ id: 'kt:' + i, x: kd.x, y: kd.y, text: nm, size: sm, weight: hl ? 700 : 400, color: hl ? 'title' : 'text', ef: 'einblenden', dl: 0.06 * i + 0.1, bind: 'felder.komponenten.' + B.liste('komponenten').indexOf(k) + '.name' }, base));
      });
    }
  });
})();
